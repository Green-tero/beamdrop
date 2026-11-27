import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Peer } from '../types';

const SERVER_URL_KEY = 'beamdrop_mobile_server_url';
const ROOM_CODE_REGEX = /^[a-zA-Z0-9_-]{4,24}$/;
export const DEFAULT_SERVER_URL = 'http://192.168.1.10:3000';

interface ServerMessage {
  type: string;
  peer?: Peer;
  peers?: Peer[];
  peerId?: string;
  sender?: string;
  payload?: unknown;
}

export function toWebSocketUrl(httpUrl: string, roomCode: string | null): string {
  const trimmed = httpUrl.trim().replace(/\/+$/, '');
  const wsBase = trimmed.replace(/^https:\/\//i, 'wss://').replace(/^http:\/\//i, 'ws://');
  const query = roomCode ? `?room=${encodeURIComponent(roomCode)}` : '';
  return `${wsBase}/ws${query}`;
}

export function useSignaling(onSignalReceived?: (sender: string, payload: unknown) => void) {
  const [serverUrl, setServerUrlState] = useState<string>(DEFAULT_SERVER_URL);
  const [urlLoaded, setUrlLoaded] = useState(false);
  const [roomCode, setRoomCodeState] = useState<string | null>(null);
  const [self, setSelf] = useState<Peer | null>(null);
  const [peers, setPeers] = useState<Peer[]>([]);
  const [connected, setConnected] = useState(false);

  const socketRef = useRef<WebSocket | null>(null);
  const signalCallbackRef = useRef(onSignalReceived);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const backoffRef = useRef(0);
  const manualCloseRef = useRef(false);

  useEffect(() => {
    signalCallbackRef.current = onSignalReceived;
  }, [onSignalReceived]);

  useEffect(() => {
    AsyncStorage.getItem(SERVER_URL_KEY)
      .then((saved) => {
        if (saved && /^https?:\/\//i.test(saved)) {
          setServerUrlState(saved);
        }
      })
      .catch(() => {})
      .finally(() => setUrlLoaded(true));
  }, []);

  const clearTimers = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = null;
    }
  }, []);

  const connect = useCallback(
    (targetUrl: string, activeRoom: string | null) => {
      if (
        socketRef.current &&
        (socketRef.current.readyState === WebSocket.OPEN ||
          socketRef.current.readyState === WebSocket.CONNECTING)
      ) {
        return;
      }

      manualCloseRef.current = false;
      const ws = new WebSocket(toWebSocketUrl(targetUrl, activeRoom));
      socketRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        backoffRef.current = 0;

        pingIntervalRef.current = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          }
        }, 20_000);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as ServerMessage;
          switch (msg.type) {
            case 'init':
              if (msg.peer) setSelf(msg.peer);
              setPeers(msg.peers ?? []);
              break;

            case 'peer-joined':
              if (msg.peer) {
                const joined = msg.peer;
                setPeers((prev) =>
                  prev.some((p) => p.id === joined.id) ? prev : [...prev, joined]
                );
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

        const delay = Math.min(15_000, 1000 * Math.pow(2, backoffRef.current));
        backoffRef.current += 1;
        reconnectTimerRef.current = setTimeout(() => {
          connect(targetUrl, activeRoom);
        }, delay);
      };

      ws.onerror = () => {
        ws.close();
      };
    },
    [clearTimers]
  );

  useEffect(() => {
    if (!urlLoaded) return;
    connect(serverUrl, roomCode);

    return () => {
      manualCloseRef.current = true;
      clearTimers();
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, [urlLoaded, serverUrl, roomCode, connect, clearTimers]);

  const updateConnectionSettings = useCallback(
    (nextServerUrl: string, nextRoomCode: string | null): boolean => {
      const cleanedUrl = nextServerUrl.trim().replace(/\/+$/, '');
      if (!/^https?:\/\/.+/i.test(cleanedUrl)) {
        return false;
      }

      const cleanedRoom = nextRoomCode?.trim() || null;
      if (cleanedRoom && !ROOM_CODE_REGEX.test(cleanedRoom)) {
        return false;
      }

      backoffRef.current = 0;
      setPeers([]);
      setSelf(null);
      setServerUrlState(cleanedUrl);
      setRoomCodeState(cleanedRoom);
      AsyncStorage.setItem(SERVER_URL_KEY, cleanedUrl).catch(() => {});
      return true;
    },
    []
  );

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
    serverUrl,
    roomCode,
    self,
    peers,
    connected,
    updateConnectionSettings,
    sendSignal,
    updateName
  };
}
