import crypto from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import type { ExtendedWebSocket, Peer, ServerMessage } from './types.js';
import { validateRoomCode } from './utils/validation.js';

export interface RoomExtractionOptions {
  trustProxy?: boolean;
  isProduction?: boolean;
}

export class RoomManager {
  private peers = new Map<string, Peer>();
  private sockets = new Map<string, ExtendedWebSocket>();
  private rooms = new Map<string, Set<string>>();

  extractRoomId(req: IncomingMessage, options?: RoomExtractionOptions): string | null {
    const trustProxy = options?.trustProxy ?? process.env.TRUST_PROXY === 'true';
    const isProduction = options?.isProduction ?? process.env.NODE_ENV === 'production';

    const parsedUrl = new URL(req.url || '/', 'http://localhost');
    const roomParam = parsedUrl.searchParams.get('room');
    if (roomParam !== null) {
      const trimmed = roomParam.trim();
      if (!validateRoomCode(trimmed)) {
        return null;
      }
      return `code:${trimmed}`;
    }

    let ip = '';
    if (trustProxy) {
      const forwarded = req.headers['x-forwarded-for'];
      if (typeof forwarded === 'string') {
        ip = forwarded.split(',')[0].trim();
      } else if (Array.isArray(forwarded) && forwarded.length > 0) {
        ip = forwarded[0].trim();
      }
    }

    if (!ip) {
      ip = req.socket?.remoteAddress || '';
    }

    if (ip.startsWith('::ffff:')) {
      ip = ip.substring(7);
    }

    if (!ip) {
      return isProduction ? null : 'net:local-dev';
    }

    if (ip === '::1' || ip === '127.0.0.1' || ip === 'localhost') {
      if (!isProduction) {
        return 'net:local-dev';
      }
      ip = '127.0.0.1';
    }

    const hash = crypto.createHash('sha256').update(ip).digest('hex').slice(0, 16);
    return `net:${hash}`;
  }

  addPeer(ws: ExtendedWebSocket, peer: Peer): void {
    this.peers.set(peer.id, peer);
    this.sockets.set(peer.id, ws);
    ws.peerId = peer.id;

    if (!this.rooms.has(peer.room)) {
      this.rooms.set(peer.room, new Set());
    }
    this.rooms.get(peer.room)!.add(peer.id);
  }

  removePeer(peerId: string): Peer | null {
    const peer = this.peers.get(peerId);
    if (!peer) return null;

    this.peers.delete(peerId);
    this.sockets.delete(peerId);

    const roomSet = this.rooms.get(peer.room);
    if (roomSet) {
      roomSet.delete(peerId);
      if (roomSet.size === 0) {
        this.rooms.delete(peer.room);
      }
    }

    return peer;
  }

  getPeer(peerId: string): Peer | undefined {
    return this.peers.get(peerId);
  }

  getSocket(peerId: string): ExtendedWebSocket | undefined {
    return this.sockets.get(peerId);
  }

  getPeersInRoom(roomId: string, excludeId?: string): Peer[] {
    const ids = this.rooms.get(roomId);
    if (!ids) return [];

    const list: Peer[] = [];
    for (const id of ids) {
      if (id === excludeId) continue;
      const p = this.peers.get(id);
      if (p) list.push(p);
    }
    return list;
  }

  broadcastToRoom(roomId: string, message: ServerMessage, excludeId?: string): void {
    const ids = this.rooms.get(roomId);
    if (!ids) return;

    const data = JSON.stringify(message);
    for (const id of ids) {
      if (id === excludeId) continue;
      const ws = this.sockets.get(id);
      if (ws && ws.readyState === ws.OPEN) {
        ws.send(data);
      }
    }
  }

  forwardSignal(senderId: string, targetId: string, payload: Record<string, unknown>): boolean {
    const sender = this.peers.get(senderId);
    const target = this.peers.get(targetId);
    if (!sender || !target || sender.room !== target.room) {
      return false;
    }

    return this.send(targetId, {
      type: 'signal',
      sender: senderId,
      payload
    });
  }

  send(peerId: string, message: ServerMessage): boolean {
    const ws = this.sockets.get(peerId);
    if (ws && ws.readyState === ws.OPEN) {
      ws.send(JSON.stringify(message));
      return true;
    }
    return false;
  }
}
