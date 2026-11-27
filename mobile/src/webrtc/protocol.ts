import type { FileMetadata } from '../types';

export const CHUNK_SIZE = 64 * 1024;
export const BUFFER_THRESHOLD = 512 * 1024;
export const BUFFER_LOW_THRESHOLD = 256 * 1024;

const FRAME_VERSION = 1;

export interface BinaryChunkFrame {
  transferId: string;
  chunkIndex: number;
  offset: number;
  payload: Uint8Array;
}

export type ControlMessage =
  | {
      type: 'file-start';
      metadata: FileMetadata;
      senderName: string;
    }
  | {
      type: 'file-ack';
      transferId: string;
      status: 'completed' | 'error';
      error?: string;
    }
  | {
      type: 'cancel-transfer';
      transferId: string;
    }
  | {
      type: 'text';
      id: string;
      text: string;
      senderName: string;
      timestamp: number;
    };

export function generateId(): string {
  const gCrypto = typeof globalThis !== 'undefined' ? (globalThis as { crypto?: { randomUUID?: () => string } }).crypto : undefined;
  if (gCrypto && typeof gCrypto.randomUUID === 'function') {
    return gCrypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function encodeAsciiOrUtf8(str: string): Uint8Array {
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    }
  }
  return new Uint8Array(bytes);
}

function decodeAsciiOrUtf8(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; ) {
    const b0 = bytes[i++];
    if (b0 < 0x80) {
      out += String.fromCharCode(b0);
    } else if ((b0 & 0xe0) === 0xc0 && i < bytes.length) {
      const b1 = bytes[i++];
      out += String.fromCharCode(((b0 & 0x1f) << 6) | (b1 & 0x3f));
    } else if (i + 1 < bytes.length) {
      const b1 = bytes[i++];
      const b2 = bytes[i++];
      out += String.fromCharCode(((b0 & 0x0f) << 12) | ((b1 & 0x3f) << 6) | (b2 & 0x3f));
    }
  }
  return out;
}

export function encodeBinaryFrame(
  transferId: string,
  chunkIndex: number,
  offset: number,
  payload: ArrayBuffer | Uint8Array
): ArrayBuffer {
  const idBytes = encodeAsciiOrUtf8(transferId);
  if (idBytes.length === 0 || idBytes.length > 255) {
    throw new Error('Invalid transferId length for binary frame');
  }

  const payloadBytes = payload instanceof Uint8Array ? payload : new Uint8Array(payload);
  const headerSize = 2 + idBytes.length + 12;
  const out = new Uint8Array(headerSize + payloadBytes.byteLength);
  const view = new DataView(out.buffer);

  out[0] = FRAME_VERSION;
  out[1] = idBytes.length;
  out.set(idBytes, 2);

  const metaOffset = 2 + idBytes.length;
  view.setUint32(metaOffset, chunkIndex >>> 0, false);
  view.setFloat64(metaOffset + 4, offset, false);

  out.set(payloadBytes, headerSize);
  return out.buffer;
}

export function decodeBinaryFrame(buffer: ArrayBuffer): BinaryChunkFrame {
  if (buffer.byteLength < 15) {
    throw new Error('Malformed binary frame: buffer too short');
  }

  const bytes = new Uint8Array(buffer);
  if (bytes[0] !== FRAME_VERSION) {
    throw new Error(`Unsupported binary frame version: ${bytes[0]}`);
  }

  const idLen = bytes[1];
  const headerSize = 2 + idLen + 12;
  if (idLen === 0 || buffer.byteLength < headerSize) {
    throw new Error('Malformed binary frame: invalid header length');
  }

  const transferId = decodeAsciiOrUtf8(bytes.subarray(2, 2 + idLen));
  const view = new DataView(buffer);
  const metaOffset = 2 + idLen;
  const chunkIndex = view.getUint32(metaOffset, false);
  const offset = view.getFloat64(metaOffset + 4, false);
  const payload = bytes.subarray(headerSize);

  return { transferId, chunkIndex, offset, payload };
}

export function parseControlMessage(raw: string): ControlMessage | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return null;
  }

  const obj = parsed as Record<string, unknown>;
  switch (obj.type) {
    case 'file-start': {
      const meta = obj.metadata;
      if (typeof meta !== 'object' || meta === null) return null;
      const m = meta as Record<string, unknown>;
      if (
        typeof m.transferId !== 'string' ||
        typeof m.name !== 'string' ||
        typeof m.size !== 'number' ||
        typeof m.mimeType !== 'string' ||
        typeof m.totalChunks !== 'number'
      ) {
        return null;
      }
      return {
        type: 'file-start',
        metadata: {
          transferId: m.transferId,
          name: m.name,
          size: m.size,
          mimeType: m.mimeType,
          totalChunks: m.totalChunks
        },
        senderName: typeof obj.senderName === 'string' ? obj.senderName : 'Peer'
      };
    }

    case 'file-ack': {
      if (typeof obj.transferId !== 'string') return null;
      if (obj.status !== 'completed' && obj.status !== 'error') return null;
      return {
        type: 'file-ack',
        transferId: obj.transferId,
        status: obj.status,
        error: typeof obj.error === 'string' ? obj.error : undefined
      };
    }

    case 'cancel-transfer': {
      if (typeof obj.transferId !== 'string') return null;
      return {
        type: 'cancel-transfer',
        transferId: obj.transferId
      };
    }

    case 'text': {
      if (typeof obj.text !== 'string') return null;
      return {
        type: 'text',
        id: typeof obj.id === 'string' ? obj.id : generateId(),
        text: obj.text,
        senderName: typeof obj.senderName === 'string' ? obj.senderName : 'Peer',
        timestamp: typeof obj.timestamp === 'number' ? obj.timestamp : Date.now()
      };
    }

    default:
      return null;
  }
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes <= 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

export function formatSpeed(bytesPerSec: number): string {
  return `${formatBytes(bytesPerSec)}/s`;
}

export function createFileMetadata(
  file: { name: string; size: number; mimeType?: string },
  transferId = generateId()
): FileMetadata {
  return {
    transferId,
    name: file.name,
    size: file.size,
    mimeType: file.mimeType || 'application/octet-stream',
    totalChunks: Math.ceil(file.size / CHUNK_SIZE) || 1
  };
}

export function extractDtlsFingerprint(sdp?: string): string | null {
  if (!sdp) return null;
  const match = sdp.match(/a=fingerprint:[^\s]+\s+([A-Fa-f0-9:]+)/);
  return match ? match[1].toUpperCase() : null;
}

export function computeVerificationCode(localSdp?: string, remoteSdp?: string): string | null {
  const localFp = extractDtlsFingerprint(localSdp);
  const remoteFp = extractDtlsFingerprint(remoteSdp);
  if (!localFp || !remoteFp) return null;

  const combined = [localFp, remoteFp].sort().join('|');
  let hash = 0x811c9dc5;
  for (let i = 0; i < combined.length; i++) {
    hash ^= combined.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 4);
}
