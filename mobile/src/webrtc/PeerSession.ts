import {
  RTCPeerConnection,
  RTCIceCandidate,
  RTCSessionDescription
} from 'react-native-webrtc';
import type { ConnectionPath, PeerConnectionInfo } from '../types';
import {
  BUFFER_LOW_THRESHOLD,
  BUFFER_THRESHOLD,
  computeVerificationCode,
  parseControlMessage,
  type ControlMessage
} from './protocol';

type RNDataChannel = ReturnType<RTCPeerConnection['createDataChannel']>;

export interface IceServerEntry {
  urls: string | string[];
  username?: string;
  credential?: string;
}

export interface SessionDescriptionData {
  sdp?: string;
  type: string | null;
}

export interface IceCandidateData {
  candidate?: string;
  sdpMLineIndex?: number | null;
  sdpMid?: string | null;
}

export interface SignalPayload {
  description?: SessionDescriptionData;
  candidate?: IceCandidateData;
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
  private channel: RNDataChannel | null = null;
  private pendingCandidates: IceCandidateData[] = [];
  private makingOffer = false;
  private ignoreOffer = false;
  private closed = false;
  private channelWaiters: Array<{
    resolve: (ch: RNDataChannel) => void;
    reject: (err: Error) => void;
  }> = [];
  private stableWaiters: Array<{
    resolve: () => void;
    reject: (err: Error) => void;
  }> = [];
  private bufferDrainWaiters: Array<{
    resolve: () => void;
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
    iceServers: IceServerEntry[],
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
    this.pc.onicecandidate = (event: unknown) => {
      const candidateEvent = event as { candidate?: RTCIceCandidate | null };
      if (candidateEvent.candidate && !this.closed) {
        this.callbacks.onSignal(this.remotePeerId, {
          candidate: candidateEvent.candidate.toJSON()
        });
      }
    };

    this.pc.ondatachannel = (event: unknown) => {
      const dcEvent = event as { channel?: RNDataChannel };
      if (dcEvent.channel) {
        this.attachChannel(dcEvent.channel);
      }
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

    this.pc.onsignalingstatechange = () => {
      if (this.closed) {
        this.rejectStableWaiters('Peer session closed');
        return;
      }
      if (this.pc.signalingState === 'stable') {
        const waiters = this.stableWaiters.splice(0);
        for (const w of waiters) w.resolve();
      }
    };
  }

  private rejectStableWaiters(reason: string): void {
    const waiters = this.stableWaiters.splice(0);
    for (const w of waiters) {
      w.reject(new Error(reason));
    }
  }

  private async refreshConnectionMetadata(): Promise<void> {
    if (this.closed) return;
    const verificationCode = computeVerificationCode(
      this.pc.localDescription?.sdp,
      this.pc.remoteDescription?.sdp
    );

    let path: ConnectionPath = 'unknown';
    try {
      const statsResult: unknown = await this.pc.getStats();
      if (statsResult && typeof (statsResult as Map<string, unknown>).forEach === 'function') {
        const candidates = new Map<string, { candidateType?: string }>();
        const candidatePairs = new Map<
          string,
          { localCandidateId?: string; remoteCandidateId?: string }
        >();
        let selectedPairId: string | undefined;
        let fallbackPair: { localCandidateId?: string; remoteCandidateId?: string } | null = null;

        (statsResult as Map<string, Record<string, unknown>>).forEach((report, id) => {
          if (report.type === 'local-candidate' || report.type === 'remote-candidate') {
            candidates.set(id, {
              candidateType: typeof report.candidateType === 'string' ? report.candidateType : undefined
            });
          } else if (report.type === 'transport') {
            if (typeof report.selectedCandidatePairId === 'string') {
              selectedPairId = report.selectedCandidatePairId;
            }
          } else if (report.type === 'candidate-pair') {
            const state = report.state;
            const nominated = report.nominated === true;
            const selected = report.selected === true;
            const pair = {
              localCandidateId:
                typeof report.localCandidateId === 'string' ? report.localCandidateId : undefined,
              remoteCandidateId:
                typeof report.remoteCandidateId === 'string' ? report.remoteCandidateId : undefined
            };
            candidatePairs.set(id, pair);
            if (selected || (nominated && state === 'succeeded')) {
              fallbackPair = pair;
            } else if (!fallbackPair && state === 'succeeded') {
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
      }
    } catch {
      // Ignore stats errors on teardown
    }

    this.emitState({
      connected: this.channel?.readyState === 'open' || this.pc.connectionState === 'connected',
      path,
      verificationCode: verificationCode ?? this.state.verificationCode
    });
  }

  private rejectDrainWaiters(reason: string): void {
    const waiters = this.bufferDrainWaiters.splice(0);
    for (const w of waiters) {
      w.reject(new Error(reason));
    }
  }

  private attachChannel(channel: RNDataChannel): void {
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

    channel.onmessage = (event: unknown) => {
      if (this.closed) return;
      const msgEvent = event as { data?: unknown };
      if (typeof msgEvent.data === 'string') {
        const msg = parseControlMessage(msgEvent.data);
        if (msg) {
          this.callbacks.onControlMessage(this.remotePeerId, msg);
        }
        return;
      }

      if (msgEvent.data instanceof ArrayBuffer) {
        this.callbacks.onBinaryMessage(this.remotePeerId, msgEvent.data);
      } else if (ArrayBuffer.isView(msgEvent.data)) {
        const view = msgEvent.data;
        const sliced = view.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength);
        if (sliced instanceof ArrayBuffer) {
          this.callbacks.onBinaryMessage(this.remotePeerId, sliced);
        } else {
          const copy = new Uint8Array(view.byteLength);
          copy.set(new Uint8Array(view.buffer, view.byteOffset, view.byteLength));
          this.callbacks.onBinaryMessage(this.remotePeerId, copy.buffer);
        }
      }
    };

    channel.onbufferedamountlow = () => {
      const waiters = this.bufferDrainWaiters.splice(0);
      for (const w of waiters) w.resolve();
    };

    channel.onclose = () => {
      if (this.channel === channel) {
        this.channel = null;
      }
      this.emitState({ connected: false });
      this.rejectDrainWaiters('Data channel closed during transfer');
      this.callbacks.onChannelClosed(this.remotePeerId);
    };

    channel.onerror = () => {
      this.rejectDrainWaiters('Data channel error during transfer');
      this.callbacks.onChannelClosed(this.remotePeerId);
    };
  }

  async handleSignal(payload: SignalPayload): Promise<void> {
    if (this.closed) return;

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
        await this.pc.setLocalDescription({ type: 'rollback', sdp: '' });
      }

      await this.pc.setRemoteDescription(
        new RTCSessionDescription({
          type: description.type,
          sdp: description.sdp || ''
        })
      );

      while (this.pendingCandidates.length > 0) {
        const cand = this.pendingCandidates.shift()!;
        try {
          await this.pc.addIceCandidate(new RTCIceCandidate(cand));
        } catch {
          // Ignore stale candidates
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
          // Ignore late candidates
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
      const timer = setTimeout(() => {
        const idx = this.stableWaiters.indexOf(waiter);
        if (idx !== -1) this.stableWaiters.splice(idx, 1);
        reject(new Error('Signaling negotiation timed out'));
      }, timeoutMs);

      const waiter = {
        resolve: () => {
          clearTimeout(timer);
          resolve();
        },
        reject: (err: Error) => {
          clearTimeout(timer);
          reject(err);
        }
      };

      this.stableWaiters.push(waiter);
    });
  }

  async ensureDataChannel(): Promise<RNDataChannel> {
    if (this.closed) {
      throw new Error('Peer session closed');
    }

    if (this.channel && this.channel.readyState === 'open') {
      return this.channel;
    }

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

    const active = this.channel;
    if (active && active.readyState === 'open') {
      return active;
    }

    return new Promise<RNDataChannel>((resolve, reject) => {
      const timeout = setTimeout(() => {
        const idx = this.channelWaiters.indexOf(waiter);
        if (idx !== -1) this.channelWaiters.splice(idx, 1);
        reject(new Error('Connection timed out while opening data channel'));
      }, 12_000);

      const waiter = {
        resolve: (ch: RNDataChannel) => {
          clearTimeout(timeout);
          resolve(ch);
        },
        reject: (err: Error) => {
          clearTimeout(timeout);
          reject(err);
        }
      };

      this.channelWaiters.push(waiter);
    });
  }

  sendControl(msg: ControlMessage): boolean {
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

    if (ch.bufferedAmount > BUFFER_THRESHOLD) {
      await new Promise<void>((resolve, reject) => {
        this.bufferDrainWaiters.push({ resolve, reject });
      });
    }

    if (!this.channel || this.channel.readyState !== 'open') {
      throw new Error('Data channel closed before sending chunk');
    }
    this.channel.send(buffer);
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.pendingCandidates = [];

    const waiters = this.channelWaiters.splice(0);
    for (const w of waiters) w.reject(new Error('Peer session closed'));
    this.rejectStableWaiters('Peer session closed');
    this.rejectDrainWaiters('Peer session closed');

    if (this.channel) {
      this.channel.close();
      this.channel = null;
    }

    this.pc.close();
  }
}
