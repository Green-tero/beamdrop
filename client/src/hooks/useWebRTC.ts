import { useRef, useCallback, useState, useEffect } from 'react';
import type {
  FileTransferProgress,
  Peer,
  PeerConnectionInfo,
  TextShareMessage
} from '../types';
import { PeerSession, type SignalPayload } from '../webrtc/PeerSession';
import { TransferEngine } from '../webrtc/TransferEngine';

interface WebRTCOptions {
  self: Peer | null;
  peers: Peer[];
  sendSignal: (target: string, payload: unknown) => void;
  onTextReceived?: (msg: TextShareMessage) => void;
}

const DEFAULT_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:global.stun.twilio.com:3478' }
];

export function useWebRTC({ self, peers, sendSignal, onTextReceived }: WebRTCOptions) {
  const [transfers, setTransfers] = useState<FileTransferProgress[]>([]);
  const [peerStates, setPeerStates] = useState<Record<string, PeerConnectionInfo>>({});
  const [incomingText, setIncomingText] = useState<TextShareMessage | null>(null);

  const iceServersRef = useRef<RTCIceServer[]>(DEFAULT_ICE_SERVERS);
  const sessionsRef = useRef<Map<string, PeerSession>>(new Map());
  const peersMapRef = useRef<Map<string, Peer>>(new Map());
  const selfRef = useRef<Peer | null>(self);
  const sendSignalRef = useRef(sendSignal);
  const onTextReceivedRef = useRef(onTextReceived);

  useEffect(() => {
    selfRef.current = self;
  }, [self]);

  useEffect(() => {
    sendSignalRef.current = sendSignal;
  }, [sendSignal]);

  useEffect(() => {
    onTextReceivedRef.current = onTextReceived;
  }, [onTextReceived]);

  useEffect(() => {
    let active = true;
    fetch('/api/ice-servers')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { iceServers?: RTCIceServer[] } | null) => {
        if (active && data?.iceServers && data.iceServers.length > 0) {
          iceServersRef.current = data.iceServers;
        }
      })
      .catch(() => {
        // Keep default STUN list if endpoint is unreachable
      });

    return () => {
      active = false;
    };
  }, []);

  const engineRef = useRef<TransferEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new TransferEngine({
      onTransfersChange: (list) => setTransfers(list),
      onTextReceived: (msg) => {
        setIncomingText(msg);
        onTextReceivedRef.current?.(msg);
      }
    });
  }

  const removeSession = useCallback((peerId: string) => {
    const existing = sessionsRef.current.get(peerId);
    if (existing) {
      existing.close();
      sessionsRef.current.delete(peerId);
    }
    engineRef.current?.handlePeerDisconnected(peerId);
    setPeerStates((prev) => {
      if (!(peerId in prev)) return prev;
      const next = { ...prev };
      delete next[peerId];
      return next;
    });
  }, []);

  const getOrCreateSession = useCallback((remotePeerId: string): PeerSession => {
    const existing = sessionsRef.current.get(remotePeerId);
    if (existing) return existing;

    const selfId = selfRef.current?.id || '';
    const session = new PeerSession(selfId, remotePeerId, iceServersRef.current, {
      onSignal: (target, payload) => {
        sendSignalRef.current(target, payload);
      },
      onControlMessage: (peerId, msg) => {
        const peerName = peersMapRef.current.get(peerId)?.name || 'Peer';
        engineRef.current?.handleControlMessage(peerId, peerName, msg, session);
      },
      onBinaryMessage: (peerId, data) => {
        engineRef.current?.handleBinaryMessage(peerId, data);
      },
      onChannelClosed: (peerId) => {
        engineRef.current?.handlePeerDisconnected(peerId);
      },
      onStateChange: (peerId, state) => {
        setPeerStates((prev) => ({
          ...prev,
          [peerId]: state
        }));
      }
    });

    sessionsRef.current.set(remotePeerId, session);
    return session;
  }, []);

  // Tear down all sessions when our own peer ID changes (WebSocket reconnect / room switch)
  useEffect(() => {
    return () => {
      for (const id of Array.from(sessionsRef.current.keys())) {
        removeSession(id);
      }
    };
  }, [self?.id, removeSession]);

  // Prune sessions for peers that left the room
  useEffect(() => {
    const map = new Map<string, Peer>();
    for (const p of peers) {
      map.set(p.id, p);
    }
    peersMapRef.current = map;

    for (const id of Array.from(sessionsRef.current.keys())) {
      if (!map.has(id)) {
        removeSession(id);
      }
    }
  }, [peers, removeSession]);

  const handleSignal = useCallback(async (senderId: string, rawPayload: unknown) => {
    if (!selfRef.current) return;
    const session = getOrCreateSession(senderId);
    try {
      await session.handleSignal(rawPayload as SignalPayload);
    } catch {
      // Malformed or stale SDP/ICE payload from remote peer
    }
  }, [getOrCreateSession]);

  const sendFile = useCallback(async (targetPeer: Peer, file: File) => {
    const session = getOrCreateSession(targetPeer.id);
    await engineRef.current?.sendFile(
      targetPeer,
      file,
      session,
      selfRef.current?.name || 'Peer'
    );
  }, [getOrCreateSession]);

  const sendText = useCallback(async (targetPeer: Peer, text: string) => {
    const session = getOrCreateSession(targetPeer.id);
    if (!engineRef.current) {
      throw new Error('Transfer engine not initialized');
    }
    await engineRef.current.sendText(
      targetPeer,
      text,
      session,
      selfRef.current?.name || 'Peer'
    );
  }, [getOrCreateSession]);

  const cancelTransfer = useCallback((transferId: string) => {
    engineRef.current?.cancelTransfer(transferId);
  }, []);

  const dismissTransfer = useCallback((transferId: string) => {
    engineRef.current?.dismissTransfer(transferId);
  }, []);

  const dismissText = useCallback(() => {
    setIncomingText(null);
  }, []);

  useEffect(() => {
    const sessions = sessionsRef.current;
    const engine = engineRef.current;
    return () => {
      sessions.forEach((s) => s.close());
      sessions.clear();
      engine?.clearAll();
    };
  }, []);

  return {
    transfers,
    peerStates,
    incomingText,
    handleSignal,
    sendFile,
    sendText,
    cancelTransfer,
    dismissTransfer,
    dismissText
  };
}
