import type { ConnectionPath, PeerConnectionInfo } from '../types';
import {
  BUFFER_LOW_THRESHOLD,
  BUFFER_THRESHOLD,
  computeVerificationCode,
  parseControlMessage,
  type ControlMessage
} from './protocol';

export interface SignalPayload {
  description?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
}

export interface PeerSessionCallbacks {
  onSignal: (targetPeerId: string, payload: SignalPayload) => void;
  onControlMessage: (peerId: string, msg: ControlMessage) => void;
  onBinaryMessage: (peerId: string, data: ArrayBuffer) => void;
  onChannelClosed: (peerId: string) => void;
  onStateChange: (peerId: string, state: PeerConnectionInfo) => void;
}

export class PeerSession {
  readonly remotePeerId: string;
  private readonly isPolite: boolean;
  private pc: RTCPeerConnection;
  private channel: RTCDataChannel | null = null;
  private pendingCandidates: RTCIceCandidateInit[] = [];
  private makingOffer = false;
  private ignoreOffer = false;
  private closed = false;
  private relayActive = false;
  private channelWaiters: Array<{
    resolve: (ch: RTCDataChannel) => void;
    reject: (err: Error) => void;
  }> = [];
  private state: PeerConnectionInfo = {
    connected: false,
    path: 'unknown',
    verificationCode: null
  };

  constructor(
    selfId: string,
    remotePeerId: string,
    iceServers: RTCIceServer[],
    private readonly callbacks: PeerSessionCallbacks
  ) {
    this.remotePeerId = remotePeerId;
    this.isPolite = selfId < remotePeerId;
    this.pc = new RTCPeerConnection({ iceServers });
    this.bindPeerConnectionEvents();
  }

  private emitState(partial: Partial<PeerConnectionInfo>): void {
    const next: PeerConnectionInfo = { ...this.state, ...partial };
    if (
      next.connected === this.state.connected &&
      next.path === this.state.path &&
      next.verificationCode === this.state.verificationCode
    ) {
      return;
    }
    this.state = next;
    this.callbacks.onStateChange(this.remotePeerId, next);
  }

  private bindPeerConnectionEvents(): void {
    this.pc.onicecandidate = (event) => {
      if (event.candidate && !this.closed) {
        this.callbacks.onSignal(this.remotePeerId, {
          candidate: event.candidate.toJSON()
        });
      }
    };

    this.pc.ondatachannel = (event) => {
      this.attachChannel(event.channel);
    };

    this.pc.onconnectionstatechange = () => {
      if (this.closed) return;
      const connState = this.pc.connectionState;
      if (connState === 'connected') {
        this.refreshConnectionMetadata();
      } else if (connState === 'disconnected' || connState === 'failed' || connState === 'closed') {
        this.emitState({ connected: false, path: 'unknown' });
        this.callbacks.onChannelClosed(this.remotePeerId);
      }
    };

    this.pc.oniceconnectionstatechange = () => {
      if (this.closed) return;
      if (
        this.pc.iceConnectionState === 'connected' ||
        this.pc.iceConnectionState === 'completed'
      ) {
        this.refreshConnectionMetadata();
      }
    };
  }

  private async refreshConnectionMetadata(): Promise<void> {
    if (this.closed) return;
    const verificationCode = computeVerificationCode(
      this.pc.localDescription?.sdp,
      this.pc.remoteDescription?.sdp
    );

    let path: ConnectionPath = 'unknown';
    try {
      const stats = await this.pc.getStats();
      const candidates = new Map<string, { candidateType?: string }>();
      const candidatePairs = new Map<
        string,
        {
          state?: string;
          nominated?: boolean;
          selected?: boolean;
          localCandidateId?: string;
          remoteCandidateId?: string;
        }
      >();
      let selectedPairId: string | undefined;
      let fallbackPair: { localCandidateId?: string; remoteCandidateId?: string } | null = null;

      stats.forEach((report) => {
        if (report.type === 'local-candidate' || report.type === 'remote-candidate') {
          candidates.set(report.id, report as { candidateType?: string });
        } else if (report.type === 'transport') {
          const transport = report as { selectedCandidatePairId?: string };
          if (transport.selectedCandidatePairId) {
            selectedPairId = transport.selectedCandidatePairId;
          }
        } else if (report.type === 'candidate-pair') {
          const pair = report as {
            state?: string;
            nominated?: boolean;
            selected?: boolean;
            localCandidateId?: string;
            remoteCandidateId?: string;
          };
          candidatePairs.set(report.id, pair);
          if (pair.selected || (pair.nominated && pair.state === 'succeeded')) {
            fallbackPair = pair;
          } else if (!fallbackPair && pair.state === 'succeeded') {
            fallbackPair = pair;
          }
        }
      });

      const activePair = (selectedPairId ? candidatePairs.get(selectedPairId) : undefined) ?? fallbackPair;

      if (activePair) {
        const pairRef = activePair as { localCandidateId?: string; remoteCandidateId?: string };
        const local = pairRef.localCandidateId ? candidates.get(pairRef.localCandidateId) : undefined;
        const remote = pairRef.remoteCandidateId ? candidates.get(pairRef.remoteCandidateId) : undefined;
        if (local?.candidateType === 'relay' || remote?.candidateType === 'relay') {
          path = 'relay';
        } else if (local?.candidateType || remote?.candidateType) {
          path = 'direct';
        }
      }
    } catch {
      // getStats can throw if connection closes mid-query
    }

    this.emitState({
      connected: this.channel?.readyState === 'open' || this.pc.connectionState === 'connected',
      path,
      verificationCode: verificationCode ?? this.state.verificationCode
    });
  }

  private attachChannel(channel: RTCDataChannel): void {
    this.channel = channel;
    channel.binaryType = 'arraybuffer';
    channel.bufferedAmountLowThreshold = BUFFER_LOW_THRESHOLD;

    channel.onopen = () => {
      if (this.closed) return;
      this.emitState({ connected: true });
      this.refreshConnectionMetadata();
      const waiters = this.channelWaiters.splice(0);
      for (const w of waiters) w.resolve(channel);
    };

    channel.onmessage = (event) => {
      if (this.closed) return;
      if (typeof event.data === 'string') {
        const msg = parseControlMessage(event.data);
        if (msg) {
          this.callbacks.onControlMessage(this.remotePeerId, msg);
        }
        return;
      }

      if (event.data instanceof ArrayBuffer) {
        this.callbacks.onBinaryMessage(this.remotePeerId, event.data);
      } else if (event.data instanceof Blob) {
        event.data.arrayBuffer().then((buf) => {
          if (!this.closed) {
            this.callbacks.onBinaryMessage(this.remotePeerId, buf);
          }
        }).catch(() => {});
      }
    };

    channel.onclose = () => {
      if (this.channel === channel) {
        this.channel = null;
      }
      this.emitState({ connected: false });
      this.callbacks.onChannelClosed(this.remotePeerId);
    };

    channel.onerror = () => {
      this.callbacks.onChannelClosed(this.remotePeerId);
    };
  }

  async handleSignal(payload: SignalPayload): Promise<void> {
    if (this.closed) return;

    const relay = payload as SignalPayload & { relayControl?: ControlMessage; relayBinary?: string };
    if (relay.relayControl) {
      this.relayActive = true;
      this.callbacks.onControlMessage(this.remotePeerId, relay.relayControl);
      return;
    }
    if (relay.relayBinary) {
      this.relayActive = true;
      const bin = atob(relay.relayBinary);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      this.callbacks.onBinaryMessage(this.remotePeerId, bytes.buffer);
      return;
    }

    if (payload.description) {
      const { description } = payload;
      const offerCollision =
        description.type === 'offer' &&
        (this.makingOffer || this.pc.signalingState !== 'stable');

      this.ignoreOffer = !this.isPolite && offerCollision;
      if (this.ignoreOffer) {
        return;
      }

      if (offerCollision && this.pc.signalingState === 'have-local-offer') {
        await this.pc.setLocalDescription({ type: 'rollback' });
      }

      await this.pc.setRemoteDescription(new RTCSessionDescription(description));

      while (this.pendingCandidates.length > 0) {
        const candidate = this.pendingCandidates.shift()!;
        try {
          await this.pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch {
          // Ignore stale ICE candidates from superseded offers
        }
      }

      if (description.type === 'offer') {
        const answer = await this.pc.createAnswer();
        await this.pc.setLocalDescription(answer);
        if (this.pc.localDescription) {
          this.callbacks.onSignal(this.remotePeerId, {
            description: this.pc.localDescription.toJSON()
          });
        }
      }

      const code = computeVerificationCode(
        this.pc.localDescription?.sdp,
        this.pc.remoteDescription?.sdp
      );
      if (code) {
        this.emitState({ verificationCode: code });
      }
    } else if (payload.candidate) {
      if (this.pc.remoteDescription && this.pc.remoteDescription.type) {
        try {
          await this.pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
        } catch {
          if (!this.ignoreOffer) {
            // Ignore late candidates after connection teardown
          }
        }
      } else {
        this.pendingCandidates.push(payload.candidate);
      }
    }
  }

  private waitForStableSignaling(timeoutMs = 10_000): Promise<void> {
    if (this.pc.signalingState === 'stable') {
      return Promise.resolve();
    }

    return new Promise<void>((resolve, reject) => {
      const cleanup = () => {
        window.clearTimeout(timer);
        this.pc.removeEventListener('signalingstatechange', onStateChange);
      };

      const onStateChange = () => {
        if (this.closed) {
          cleanup();
          reject(new Error('Peer session closed'));
          return;
        }
        if (this.pc.signalingState === 'stable') {
          cleanup();
          resolve();
        }
      };

      const timer = window.setTimeout(() => {
        cleanup();
        reject(new Error('Signaling negotiation timed out'));
      }, timeoutMs);

      this.pc.addEventListener('signalingstatechange', onStateChange);
    });
  }

  private createRelayChannel(): RTCDataChannel {
    const relayChannel = {
      readyState: 'open',
      bufferedAmount: 0,
      bufferedAmountLowThreshold: 0,
      onbufferedamountlow: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      send: (data: string | ArrayBuffer) => {
        if (typeof data === 'string') {
          const parsed = JSON.parse(data) as ControlMessage;
          this.callbacks.onSignal(this.remotePeerId, { relayControl: parsed } as unknown as SignalPayload);
          return;
        }
        const bytes = new Uint8Array(data);
        let bin = '';
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        this.callbacks.onSignal(this.remotePeerId, { relayBinary: btoa(bin) } as unknown as SignalPayload);
      }
    };
    return relayChannel as unknown as RTCDataChannel;
  }

  async ensureDataChannel(): Promise<RTCDataChannel> {
    if (this.closed) {
      throw new Error('Peer session closed');
    }

    if (this.channel && this.channel.readyState === 'open') {
      return this.channel;
    }

    if (this.relayActive) {
      return this.createRelayChannel();
    }

    try {
      return await this.openWebRtcDataChannel();
    } catch {
      if (this.closed) {
        throw new Error('Peer session closed');
      }
      this.relayActive = true;
      this.callbacks.onStateChange(this.remotePeerId, {
        connected: true,
        path: 'relay',
        verificationCode: 'WS'
      });
      return this.createRelayChannel();
    }
  }

  private async openWebRtcDataChannel(): Promise<RTCDataChannel> {

    if (this.pc.signalingState !== 'stable') {
      await this.waitForStableSignaling();
      if (this.closed) {
        throw new Error('Peer session closed');
      }
      if (this.channel && this.channel.readyState === 'open') {
        return this.channel;
      }
    }

    const channel = this.channel;
    if (!channel || channel.readyState === 'closing' || channel.readyState === 'closed') {
      if (this.pc.signalingState !== 'stable') {
        await this.waitForStableSignaling();
      }
      if (!this.channel || this.channel.readyState === 'closing' || this.channel.readyState === 'closed') {
        const created = this.pc.createDataChannel('beamdrop-data', { ordered: true });
        this.attachChannel(created);

        this.makingOffer = true;
        try {
          const offer = await this.pc.createOffer();
          if (this.pc.signalingState === 'stable') {
            await this.pc.setLocalDescription(offer);
            if (this.pc.localDescription) {
              this.callbacks.onSignal(this.remotePeerId, {
                description: this.pc.localDescription.toJSON()
              });
            }
          }
        } finally {
          this.makingOffer = false;
        }
      }
    }

    const activeChannel = this.channel;
    if (activeChannel && activeChannel.readyState === 'open') {
      return activeChannel;
    }

    return new Promise<RTCDataChannel>((resolve, reject) => {
      const waiter = {
        resolve: (ch: RTCDataChannel) => {
          window.clearTimeout(timeout);
          resolve(ch);
        },
        reject: (err: Error) => {
          window.clearTimeout(timeout);
          reject(err);
        }
      };

      const timeout = window.setTimeout(() => {
        const idx = this.channelWaiters.indexOf(waiter);
        if (idx !== -1) this.channelWaiters.splice(idx, 1);
        reject(new Error('Connection timed out while opening data channel'));
      }, 4_000);

      this.channelWaiters.push(waiter);
    });
  }

  sendControl(msg: ControlMessage): boolean {
    if (this.relayActive) {
      this.callbacks.onSignal(this.remotePeerId, { relayControl: msg } as unknown as SignalPayload);
      return true;
    }
    if (!this.channel || this.channel.readyState !== 'open') {
      return false;
    }
    this.channel.send(JSON.stringify(msg));
    return true;
  }

  async sendBinaryWithBackpressure(buffer: ArrayBuffer): Promise<void> {
    const ch = this.channel;
    if (!ch || ch.readyState !== 'open') {
      throw new Error('Data channel is not open');
    }

    // Pause before exceeding SCTP send queue budget; wake on drain or fail immediately on close/error
    if (ch.bufferedAmount > BUFFER_THRESHOLD) {
      await new Promise<void>((resolve, reject) => {
        const cleanup = () => {
          ch.removeEventListener('bufferedamountlow', onLow);
          ch.removeEventListener('close', onDrop);
          ch.removeEventListener('error', onDrop);
        };

        const onLow = () => {
          cleanup();
          resolve();
        };

        const onDrop = () => {
          cleanup();
          reject(new Error('Data channel closed during transfer'));
        };

        ch.addEventListener('bufferedamountlow', onLow);
        ch.addEventListener('close', onDrop);
        ch.addEventListener('error', onDrop);
      });
    }

    if (ch.readyState !== 'open') {
      throw new Error('Data channel closed before sending chunk');
    }
    ch.send(buffer);
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.pendingCandidates = [];

    const waiters = this.channelWaiters.splice(0);
    for (const w of waiters) w.reject(new Error('Peer session closed'));

    if (this.channel) {
      this.channel.onopen = null;
      this.channel.onmessage = null;
      this.channel.onclose = null;
      this.channel.onerror = null;
      this.channel.close();
      this.channel = null;
    }

    this.pc.onicecandidate = null;
    this.pc.ondatachannel = null;
    this.pc.onconnectionstatechange = null;
    this.pc.oniceconnectionstatechange = null;
    this.pc.close();
  }
}
