import { useState, useEffect, useRef, useCallback } from 'react';
import type { Peer } from '../types';

interface ServerMessage {
  type: string;
  peer?: Peer;
  peers?: Peer[];
  peerId?: string;
  sender?: string;
  payload?: unknown;
  message?: string;
}

const ROOM_CODE_REGEX = /^[a-zA-Z0-9_-]{4,24}$/;

function getInitialRoomCode(): string | null {
  if (typeof window === 'undefined') return null;
  const param = new URLSearchParams(window.location.search).get('room')?.trim();
  if (param && ROOM_CODE_REGEX.test(param)) {
    return param;
  }
  return null;
}

export function useSignaling(onSignalReceived?: (sender: string, payload: unknown) => void) {
  const [self, setSelf] = useState<Peer | null>(null);
  const [peers, setPeers] = useState<Peer[]>([]);
  const [connected, setConnected] = useState<boolean>(false);
  const [roomCode, setRoomCodeState] = useState<string | null>(getInitialRoomCode);

  const socketRef = useRef<WebSocket | null>(null);
  const signalCallbackRef = useRef(onSignalReceived);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const pingIntervalRef = useRef<number | null>(null);
  const backoffAttemptRef = useRef<number>(0);
  const manualCloseRef = useRef<boolean>(false);

  useEffect(() => {
    signalCallbackRef.current = onSignalReceived;
  }, [onSignalReceived]);

  const clearTimers = useCallback(() => {
    if (reconnectTimeoutRef.current !== null) {
      window.clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (pingIntervalRef.current !== null) {
      window.clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = null;
    }
  }, []);

  const connect = useCallback((activeRoom: string | null) => {
    if (
      socketRef.current &&
      (socketRef.current.readyState === WebSocket.OPEN ||
        socketRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    manualCloseRef.current = false;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const query = activeRoom ? `?room=${encodeURIComponent(activeRoom)}` : '';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws${query}`);
    socketRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      backoffAttemptRef.current = 0;

      pingIntervalRef.current = window.setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'ping' }));
        }
      }, 20_000);
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as ServerMessage;

        switch (msg.type) {
          case 'init':
            if (msg.peer) setSelf(msg.peer);
            setPeers(msg.peers ?? []);
            break;

          case 'peer-joined':
            if (msg.peer) {
              const joined = msg.peer;
              setPeers((prev) => {
                const exists = prev.some((p) => p.id === joined.id);
                return exists ? prev : [...prev, joined];
              });
            }
            break;

          case 'peer-left':
            if (msg.peerId) {
              setPeers((prev) => prev.filter((p) => p.id !== msg.peerId));
            }
            break;

          case 'peer-updated':
            if (msg.peer) {
              const updated = msg.peer;
              setPeers((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
            }
            break;

          case 'signal':
            if (msg.sender && msg.payload && signalCallbackRef.current) {
              signalCallbackRef.current(msg.sender, msg.payload);
            }
            break;

          default:
            break;
        }
      } catch {
        // Discard malformed signaling frames
      }
    };

    ws.onclose = () => {
      setConnected(false);
      clearTimers();
      socketRef.current = null;

      if (manualCloseRef.current) return;

      const delay = Math.min(15_000, 1000 * Math.pow(2, backoffAttemptRef.current));
      backoffAttemptRef.current += 1;
      reconnectTimeoutRef.current = window.setTimeout(() => {
        connect(activeRoom);
      }, delay);
    };

    ws.onerror = () => {
      ws.close();
    };
  }, [clearTimers]);

  useEffect(() => {
    connect(roomCode);

    return () => {
      manualCloseRef.current = true;
      clearTimers();
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, [connect, roomCode, clearTimers]);

  const setRoomCode = useCallback((nextCode: string | null) => {
    const normalized = nextCode?.trim() || null;
    if (normalized && !ROOM_CODE_REGEX.test(normalized)) {
      return false;
    }

    const url = new URL(window.location.href);
    if (normalized) {
      url.searchParams.set('room', normalized);
    } else {
      url.searchParams.delete('room');
    }
    window.history.replaceState({}, '', url.toString());

    backoffAttemptRef.current = 0;
    setPeers([]);
    setSelf(null);
    setRoomCodeState(normalized);
    return true;
  }, []);

  const sendSignal = useCallback((target: string, payload: unknown) => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: 'signal',
          target,
          payload
        })
      );
    }
  }, []);

  const updateName = useCallback((newName: string) => {
    const trimmed = newName.trim().slice(0, 32);
    if (!trimmed) return;
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: 'rename',
          name: trimmed
        })
      );
      setSelf((prev) => (prev ? { ...prev, name: trimmed } : null));
    }
  }, []);

  return {
    self,
    peers,
    connected,
    roomCode,
    setRoomCode,
    sendSignal,
    updateName
  };
}
