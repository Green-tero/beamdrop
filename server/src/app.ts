import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import type { ExtendedWebSocket, IceServerConfig, Peer } from './types.js';
import { RoomManager } from './rooms.js';
import { generateAlias } from './utils/names.js';
import { parseUserAgent } from './utils/ua.js';
import { parseClientMessage, RateLimiter } from './utils/validation.js';

const baseDir =
  typeof __dirname !== 'undefined'
    ? __dirname
    : path.dirname(fileURLToPath(import.meta.url));

export function getIceServers(env: NodeJS.ProcessEnv = process.env): IceServerConfig[] {
  const iceServers: IceServerConfig[] = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:global.stun.twilio.com:3478' }
  ];

  const turnUrl = env.TURN_URL?.trim();
  if (turnUrl) {
    const entry: IceServerConfig = { urls: turnUrl };
    if (env.TURN_USERNAME?.trim()) entry.username = env.TURN_USERNAME.trim();
    if (env.TURN_CREDENTIAL?.trim()) entry.credential = env.TURN_CREDENTIAL.trim();
    iceServers.push(entry);
  }

  return iceServers;
}

export function createSignalingServer() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const roomManager = new RoomManager();

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', uptime: process.uptime() });
  });

  app.get('/api/ice-servers', (_req, res) => {
    res.json({ iceServers: getIceServers() });
  });

  const clientDistPath = process.env.BEAMDROP_CLIENT_DIST
    ? path.resolve(process.env.BEAMDROP_CLIENT_DIST)
    : path.resolve(baseDir, '../../client/dist');
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path === '/ws') {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    res.sendFile(path.join(clientDistPath, 'index.html'), (err) => {
      if (err) next();
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({
    server,
    path: '/ws',
    maxPayload: 256 * 1024
  });

  wss.on('connection', (ws: ExtendedWebSocket, req) => {
    const roomId = roomManager.extractRoomId(req);
    if (!roomId) {
      ws.close(1008, 'Invalid room or client address');
      return;
    }

    const peerId = crypto.randomUUID();
    const device = parseUserAgent(req.headers['user-agent']);
    const name = generateAlias();
    const limiter = new RateLimiter();

    const peer: Peer = {
      id: peerId,
      name,
      device,
      room: roomId,
      joinedAt: Date.now()
    };

    ws.isAlive = true;
    roomManager.addPeer(ws, peer);

    const existingPeers = roomManager.getPeersInRoom(roomId, peerId);
    ws.send(JSON.stringify({
      type: 'init',
      peer,
      peers: existingPeers
    }));

    roomManager.broadcastToRoom(roomId, {
      type: 'peer-joined',
      peer
    }, peerId);

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', (raw) => {
      if (!limiter.allow()) {
        ws.send(JSON.stringify({ type: 'error', message: 'Rate limit exceeded' }));
        return;
      }

      const msg = parseClientMessage(raw.toString());
      if (!msg) return;

      if (msg.type === 'ping') {
        ws.send(JSON.stringify({ type: 'pong' }));
        return;
      }

      if (msg.type === 'rename') {
        if (msg.name !== peer.name) {
          peer.name = msg.name;
          roomManager.broadcastToRoom(roomId, {
            type: 'peer-updated',
            peer
          });
        }
        return;
      }

      if (msg.type === 'signal') {
        roomManager.forwardSignal(peerId, msg.target, msg.payload);
      }
    });

    ws.on('close', () => {
      const removed = roomManager.removePeer(peerId);
      if (removed) {
        roomManager.broadcastToRoom(roomId, {
          type: 'peer-left',
          peerId
        });
      }
    });

    ws.on('error', () => {
      ws.close();
    });
  });

  const interval = setInterval(() => {
    wss.clients.forEach((client) => {
      const extWs = client as ExtendedWebSocket;
      if (extWs.isAlive === false) {
        extWs.terminate();
        return;
      }
      extWs.isAlive = false;
      extWs.ping();
    });
  }, 30000);

  wss.on('close', () => {
    clearInterval(interval);
  });

  return { app, server, wss, roomManager };
}
