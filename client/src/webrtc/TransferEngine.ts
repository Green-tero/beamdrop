import type { FileMetadata, FileTransferProgress, Peer, TextShareMessage } from '../types';
import { playCompleteSound, playMessageSound } from '../utils/sound';
import {
  CHUNK_SIZE,
  createFileMetadata,
  decodeBinaryFrame,
  encodeBinaryFrame,
  generateId,
  type ControlMessage
} from './protocol';
import type { PeerSession } from './PeerSession';
import { createReceiveWriter, type ReceiveWriter } from './storage';

interface SendEntry {
  progress: FileTransferProgress;
  aborted: boolean;
  session: PeerSession;
}

interface ReceiveEntry {
  metadata: FileMetadata;
  progress: FileTransferProgress;
  session: PeerSession;
  bytesReceived: number;
  lastTickTime: number;
  lastTickBytes: number;
  aborted: boolean;
  finalizing: boolean;
  writer: ReceiveWriter | null;
  writeQueue: Promise<void>;
}

export interface TransferEngineCallbacks {
  onTransfersChange: (transfers: FileTransferProgress[]) => void;
  onTextReceived: (msg: TextShareMessage) => void;
}

export class TransferEngine {
  private sends = new Map<string, SendEntry>();
  private receives = new Map<string, ReceiveEntry>();
  private historyOrder: string[] = [];

  constructor(private readonly callbacks: TransferEngineCallbacks) {}

  private emitTransfers(): void {
    const list: FileTransferProgress[] = [];
    for (const id of this.historyOrder) {
      const send = this.sends.get(id);
      if (send) {
        list.push({ ...send.progress });
        continue;
      }
      const recv = this.receives.get(id);
      if (recv) {
        list.push({ ...recv.progress });
      }
    }
    this.callbacks.onTransfersChange(list);
  }

  private trackId(transferId: string): void {
    if (!this.historyOrder.includes(transferId)) {
      this.historyOrder.push(transferId);
    }
  }

  async sendFile(targetPeer: Peer, file: File, session: PeerSession, selfName: string): Promise<void> {
    const metadata = createFileMetadata(file);
    const entry: SendEntry = {
      session,
      aborted: false,
      progress: {
        transferId: metadata.transferId,
        fileName: metadata.name,
        fileSize: metadata.size,
        direction: 'send',
        peerId: targetPeer.id,
        peerName: targetPeer.name,
        bytesTransferred: 0,
        percentage: 0,
        status: 'pending',
        speed: 0
      }
    };

    this.sends.set(metadata.transferId, entry);
    this.trackId(metadata.transferId);
    this.emitTransfers();

    try {
      await session.ensureDataChannel();

      if (entry.aborted) {
        entry.progress.status = 'cancelled';
        this.emitTransfers();
        return;
      }

      session.sendControl({
        type: 'file-start',
        metadata,
        senderName: selfName
      });

      entry.progress.status = 'transferring';
      this.emitTransfers();

      let offset = 0;
      let chunkIndex = 0;
      let lastTickTime = performance.now();
      let lastTickBytes = 0;

      while (offset < file.size) {
        if (entry.aborted) {
          entry.progress.status = 'cancelled';
          this.emitTransfers();
          return;
        }

        const slice = file.slice(offset, offset + CHUNK_SIZE);
        const rawChunk = await slice.arrayBuffer();
        const frame = encodeBinaryFrame(metadata.transferId, chunkIndex, offset, rawChunk);

        await session.sendBinaryWithBackpressure(frame);

        offset += rawChunk.byteLength;
        chunkIndex += 1;

        const now = performance.now();
        const elapsedSec = (now - lastTickTime) / 1000;
        let speed = entry.progress.speed;
        if (elapsedSec >= 0.25) {
          speed = (offset - lastTickBytes) / elapsedSec;
          lastTickTime = now;
          lastTickBytes = offset;
        }

        entry.progress.bytesTransferred = offset;
        entry.progress.percentage = file.size === 0 ? 100 : Math.min(100, Math.round((offset / file.size) * 100));
        entry.progress.speed = speed;
        this.emitTransfers();
      }

      if (entry.aborted) {
        entry.progress.status = 'cancelled';
        this.emitTransfers();
        return;
      }

      entry.progress.bytesTransferred = file.size;
      entry.progress.percentage = 100;
      entry.progress.status = 'completed';
      playCompleteSound();
      this.emitTransfers();
    } catch (err: unknown) {
      if (entry.aborted) {
        entry.progress.status = 'cancelled';
      } else {
        entry.progress.status = 'error';
        entry.progress.errorMessage = err instanceof Error ? err.message : 'Transfer failed';
      }
      this.emitTransfers();
    }
  }

  async sendText(targetPeer: Peer, text: string, session: PeerSession, selfName: string): Promise<void> {
    await session.ensureDataChannel();
    const sent = session.sendControl({
      type: 'text',
      id: generateId(),
      text,
      senderName: selfName,
      timestamp: Date.now()
    });
    if (!sent) {
      throw new Error(`Unable to deliver text to ${targetPeer.name}: data channel closed`);
    }
  }

  handleControlMessage(peerId: string, peerName: string, msg: ControlMessage, session: PeerSession): void {
    switch (msg.type) {
      case 'file-start': {
        const meta = msg.metadata;
        const senderName = msg.senderName || peerName;
        const entry: ReceiveEntry = {
          metadata: meta,
          session,
          bytesReceived: 0,
          lastTickTime: performance.now(),
          lastTickBytes: 0,
          aborted: false,
          finalizing: false,
          writer: null,
          writeQueue: Promise.resolve(),
          progress: {
            transferId: meta.transferId,
            fileName: meta.name,
            fileSize: meta.size,
            direction: 'receive',
            peerId,
            peerName: senderName,
            bytesTransferred: 0,
            percentage: meta.size === 0 ? 100 : 0,
            status: 'transferring',
            speed: 0
          }
        };

        entry.writeQueue = createReceiveWriter(meta)
          .then((writer) => {
            if (entry.aborted) {
              return writer.abort();
            }
            entry.writer = writer;
          })
          .catch((err: unknown) => {
            entry.aborted = true;
            entry.progress.status = err instanceof DOMException && err.name === 'AbortError' ? 'cancelled' : 'error';
            entry.progress.errorMessage = err instanceof Error ? err.message : 'Failed to open save stream';
            session.sendControl({ type: 'cancel-transfer', transferId: meta.transferId });
            this.emitTransfers();
          });

        this.receives.set(meta.transferId, entry);
        this.trackId(meta.transferId);
        this.emitTransfers();

        if (meta.size === 0) {
          this.finalizeReceive(entry);
        }
        break;
      }

      case 'cancel-transfer': {
        const send = this.sends.get(msg.transferId);
        if (send && send.progress.peerId === peerId) {
          send.aborted = true;
          send.progress.status = 'cancelled';
          this.emitTransfers();
          return;
        }

        const recv = this.receives.get(msg.transferId);
        if (recv && recv.progress.peerId === peerId && !recv.aborted) {
          recv.aborted = true;
          recv.progress.status = 'cancelled';
          recv.writeQueue = recv.writeQueue.then(() => recv.writer?.abort());
          this.emitTransfers();
        }
        break;
      }

      case 'file-ack': {
        const send = this.sends.get(msg.transferId);
        if (send && send.progress.peerId === peerId && msg.status === 'error') {
          send.aborted = true;
          send.progress.status = 'error';
          send.progress.errorMessage = msg.error || 'Receiver failed to save file';
          this.emitTransfers();
        }
        break;
      }

      case 'text': {
        playMessageSound();
        this.callbacks.onTextReceived({
          id: msg.id,
          text: msg.text,
          peerId,
          peerName: msg.senderName || peerName,
          timestamp: msg.timestamp
        });
        break;
      }
    }
  }

  handleBinaryMessage(peerId: string, data: ArrayBuffer): void {
    let frame;
    try {
      frame = decodeBinaryFrame(data);
    } catch {
      return;
    }

    const entry = this.receives.get(frame.transferId);
    if (!entry || entry.progress.peerId !== peerId || entry.aborted || entry.finalizing) {
      return;
    }

    const payloadCopy = new Uint8Array(frame.payload.byteLength);
    payloadCopy.set(frame.payload);

    entry.bytesReceived += payloadCopy.byteLength;

    const now = performance.now();
    const timeDiff = (now - entry.lastTickTime) / 1000;
    let speed = entry.progress.speed;
    if (timeDiff >= 0.25) {
      speed = (entry.bytesReceived - entry.lastTickBytes) / timeDiff;
      entry.lastTickTime = now;
      entry.lastTickBytes = entry.bytesReceived;
    }

    entry.progress.bytesTransferred = entry.bytesReceived;
    entry.progress.percentage =
      entry.metadata.size === 0
        ? 100
        : Math.min(100, Math.round((entry.bytesReceived / entry.metadata.size) * 100));
    entry.progress.speed = speed;

    entry.writeQueue = entry.writeQueue.then(async () => {
      if (entry.aborted || !entry.writer) return;
      try {
        await entry.writer.write(frame.offset, payloadCopy);
      } catch (err: unknown) {
        entry.aborted = true;
        entry.progress.status = 'error';
        entry.progress.errorMessage = err instanceof Error ? err.message : 'Disk write error';
        entry.session.sendControl({
          type: 'file-ack',
          transferId: entry.metadata.transferId,
          status: 'error',
          error: entry.progress.errorMessage
        });
        await entry.writer.abort().catch(() => {});
        this.emitTransfers();
      }
    });

    this.emitTransfers();

    if (entry.bytesReceived >= entry.metadata.size && !entry.finalizing) {
      this.finalizeReceive(entry);
    }
  }

  private finalizeReceive(entry: ReceiveEntry): void {
    if (entry.finalizing) return;
    entry.finalizing = true;
    entry.writeQueue = entry.writeQueue.then(async () => {
      if (entry.aborted || !entry.writer) return;
      try {
        await entry.writer.close();
        entry.progress.bytesTransferred = entry.metadata.size;
        entry.progress.percentage = 100;
        entry.progress.status = 'completed';
        entry.session.sendControl({
          type: 'file-ack',
          transferId: entry.metadata.transferId,
          status: 'completed'
        });
        playCompleteSound();
      } catch (err: unknown) {
        entry.progress.status = 'error';
        entry.progress.errorMessage = err instanceof Error ? err.message : 'Failed to finalize download';
        entry.session.sendControl({
          type: 'file-ack',
          transferId: entry.metadata.transferId,
          status: 'error',
          error: entry.progress.errorMessage
        });
      }
      this.emitTransfers();
    });
  }

  cancelTransfer(transferId: string): void {
    const send = this.sends.get(transferId);
    if (send && (send.progress.status === 'pending' || send.progress.status === 'transferring')) {
      send.aborted = true;
      send.progress.status = 'cancelled';
      send.session.sendControl({ type: 'cancel-transfer', transferId });
      this.emitTransfers();
      return;
    }

    const recv = this.receives.get(transferId);
    if (recv && (recv.progress.status === 'pending' || recv.progress.status === 'transferring')) {
      recv.aborted = true;
      recv.progress.status = 'cancelled';
      recv.session.sendControl({ type: 'cancel-transfer', transferId });
      recv.writeQueue = recv.writeQueue.then(() => recv.writer?.abort());
      this.emitTransfers();
    }
  }

  dismissTransfer(transferId: string): void {
    this.sends.delete(transferId);
    this.receives.delete(transferId);
    this.historyOrder = this.historyOrder.filter((id) => id !== transferId);
    this.emitTransfers();
  }

  handlePeerDisconnected(peerId: string): void {
    let changed = false;

    for (const send of this.sends.values()) {
      if (
        send.progress.peerId === peerId &&
        (send.progress.status === 'pending' || send.progress.status === 'transferring')
      ) {
        send.aborted = true;
        send.progress.status = 'error';
        send.progress.errorMessage = 'Peer disconnected';
        changed = true;
      }
    }

    for (const recv of this.receives.values()) {
      if (
        recv.progress.peerId === peerId &&
        (recv.progress.status === 'pending' || recv.progress.status === 'transferring')
      ) {
        recv.aborted = true;
        recv.progress.status = 'error';
        recv.progress.errorMessage = 'Peer disconnected';
        recv.writeQueue = recv.writeQueue.then(() => recv.writer?.abort());
        changed = true;
      }
    }

    if (changed) {
      this.emitTransfers();
    }
  }

  clearAll(): void {
    for (const send of this.sends.values()) {
      send.aborted = true;
    }
    for (const recv of this.receives.values()) {
      recv.aborted = true;
      recv.writeQueue = recv.writeQueue.then(() => recv.writer?.abort());
    }
    this.sends.clear();
    this.receives.clear();
    this.historyOrder = [];
    this.emitTransfers();
  }
}
