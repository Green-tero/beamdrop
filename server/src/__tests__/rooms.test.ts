import type { IncomingMessage } from 'node:http';
import { describe, expect, it, vi } from 'vitest';
import { RoomManager } from '../rooms.js';
import type { ExtendedWebSocket, Peer } from '../types.js';
import { getIceServers } from '../app.js';
import { parseClientMessage, RateLimiter, validateRoomCode } from '../utils/validation.js';

function makeMockRequest(opts: {
  url?: string;
  remoteAddress?: string;
  forwardedFor?: string;
}): IncomingMessage {
  return {
    url: opts.url ?? '/ws',
    headers: opts.forwardedFor ? { 'x-forwarded-for': opts.forwardedFor } : {},
    socket: { remoteAddress: opts.remoteAddress ?? '' }
  } as unknown as IncomingMessage;
}

function makeMockSocket(open = true): ExtendedWebSocket {
  return {
    OPEN: 1,
    readyState: open ? 1 : 3,
    send: vi.fn()
  } as unknown as ExtendedWebSocket;
}

function makePeer(id: string, room: string): Peer {
  return {
    id,
    name: `Peer-${id}`,
    device: { os: 'Linux', type: 'desktop', browser: 'Chrome' },
    room,
    joinedAt: Date.now()
  };
}

describe('RoomManager & security isolation', () => {
  it('ignores x-forwarded-for unless trustProxy is enabled', () => {
    const manager = new RoomManager();
    const reqA = makeMockRequest({
      remoteAddress: '10.0.0.5',
      forwardedFor: '203.0.113.99'
    });
    const reqB = makeMockRequest({
      remoteAddress: '10.0.0.5',
      forwardedFor: '198.51.100.42'
    });

    const roomA = manager.extractRoomId(reqA, { trustProxy: false, isProduction: true });
    const roomB = manager.extractRoomId(reqB, { trustProxy: false, isProduction: true });
    expect(roomA).toBe(roomB);
    expect(roomA).toMatch(/^net:[a-f0-9]{16}$/);

    const trustedA = manager.extractRoomId(reqA, { trustProxy: true, isProduction: true });
    const trustedB = manager.extractRoomId(reqB, { trustProxy: true, isProduction: true });
    expect(trustedA).not.toBe(trustedB);
  });

  it('normalizes ::ffff: IPv4-mapped IPv6 addresses', () => {
    const manager = new RoomManager();
    const ipv4 = manager.extractRoomId(makeMockRequest({ remoteAddress: '192.168.1.40' }), {
      trustProxy: false,
      isProduction: true
    });
    const mapped = manager.extractRoomId(
      makeMockRequest({ remoteAddress: '::ffff:192.168.1.40' }),
      { trustProxy: false, isProduction: true }
    );
    expect(ipv4).toBe(mapped);
  });

  it('rejects empty client IP in production instead of falling back to local-dev', () => {
    const manager = new RoomManager();
    const prodRoom = manager.extractRoomId(makeMockRequest({ remoteAddress: '' }), {
      trustProxy: false,
      isProduction: true
    });
    expect(prodRoom).toBeNull();

    const devRoom = manager.extractRoomId(makeMockRequest({ remoteAddress: '' }), {
      trustProxy: false,
      isProduction: false
    });
    expect(devRoom).toBe('net:local-dev');
  });

  it('validates explicit room codes and isolates them from network rooms', () => {
    const manager = new RoomManager();
    expect(validateRoomCode('TEAM42')).toBe(true);
    expect(validateRoomCode('ab')).toBe(false);
    expect(validateRoomCode('../hack')).toBe(false);

    const validCodeRoom = manager.extractRoomId(makeMockRequest({ url: '/ws?room=K9P4M2' }), {
      isProduction: true
    });
    expect(validCodeRoom).toBe('code:K9P4M2');

    const invalidCodeRoom = manager.extractRoomId(makeMockRequest({ url: '/ws?room=bad!' }), {
      isProduction: true
    });
    expect(invalidCodeRoom).toBeNull();
  });

  it('blocks cross-room signaling injection and allows same-room signaling', () => {
    const manager = new RoomManager();
    const wsA = makeMockSocket();
    const wsB = makeMockSocket();
    const wsC = makeMockSocket();

    manager.addPeer(wsA, makePeer('peer-a', 'net:room1'));
    manager.addPeer(wsB, makePeer('peer-b', 'net:room1'));
    manager.addPeer(wsC, makePeer('peer-c', 'net:room2'));

    const sameRoomOk = manager.forwardSignal('peer-a', 'peer-b', { description: { type: 'offer' } });
    expect(sameRoomOk).toBe(true);
    expect(wsB.send).toHaveBeenCalledTimes(1);

    const crossRoomOk = manager.forwardSignal('peer-a', 'peer-c', { description: { type: 'offer' } });
    expect(crossRoomOk).toBe(false);
    expect(wsC.send).not.toHaveBeenCalled();
  });
});

describe('validation and ICE configuration', () => {
  it('validates client JSON schemas strictly', () => {
    expect(parseClientMessage('not-json')).toBeNull();
    expect(parseClientMessage('{"type":"ping"}')).toEqual({ type: 'ping' });
    expect(parseClientMessage('{"type":"rename","name":"   "}')).toBeNull();
    expect(parseClientMessage('{"type":"rename","name":"  Cobalt Fox  "}')).toEqual({
      type: 'rename',
      name: 'Cobalt Fox'
    });
    expect(parseClientMessage('{"type":"signal","target":"p2","payload":[1,2]}')).toBeNull();
    expect(
      parseClientMessage('{"type":"signal","target":"p2","payload":{"candidate":{}}}')
    ).toEqual({
      type: 'signal',
      target: 'p2',
      payload: { candidate: {} }
    });
  });

  it('enforces per-connection rate limit', () => {
    const limiter = new RateLimiter(2, 1000);
    expect(limiter.allow(100)).toBe(true);
    expect(limiter.allow(200)).toBe(true);
    expect(limiter.allow(300)).toBe(false);
    expect(limiter.allow(1200)).toBe(true);
  });

  it('includes optional TURN credentials in iceServers when configured', () => {
    const defaultIce = getIceServers({});
    expect(defaultIce).toHaveLength(2);

    const withTurn = getIceServers({
      TURN_URL: 'turn:turn.example.com:3478',
      TURN_USERNAME: 'beam',
      TURN_CREDENTIAL: 'secret'
    });
    expect(withTurn).toHaveLength(3);
    expect(withTurn[2]).toEqual({
      urls: 'turn:turn.example.com:3478',
      username: 'beam',
      credential: 'secret'
    });
  });
});
