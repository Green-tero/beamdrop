import { describe, expect, it } from 'vitest';
import {
  BUFFER_THRESHOLD,
  CHUNK_SIZE,
  computeVerificationCode,
  createFileMetadata,
  decodeBinaryFrame,
  encodeBinaryFrame,
  formatBytes,
  formatSpeed,
  parseControlMessage
} from '../protocol';

describe('WebRTC binary framing & protocol', () => {
  it('uses 64KB chunk size and 512KB buffer threshold', () => {
    expect(CHUNK_SIZE).toBe(65536);
    expect(BUFFER_THRESHOLD).toBe(524288);
  });

  it('encodes and decodes binary chunk frames including >4GB offsets', () => {
    const payload = new Uint8Array([10, 20, 30, 40, 50]);
    const largeOffset = 5_000_000_000;
    const frame = encodeBinaryFrame('transfer-uuid-123', 42, largeOffset, payload);
    const decoded = decodeBinaryFrame(frame);

    expect(decoded.transferId).toBe('transfer-uuid-123');
    expect(decoded.chunkIndex).toBe(42);
    expect(decoded.offset).toBe(largeOffset);
    expect(Array.from(decoded.payload)).toEqual([10, 20, 30, 40, 50]);
  });

  it('throws on truncated or invalid version binary frames', () => {
    expect(() => decodeBinaryFrame(new ArrayBuffer(4))).toThrow();
    const bad = new Uint8Array(20);
    bad[0] = 99;
    expect(() => decodeBinaryFrame(bad.buffer)).toThrow(/version/i);
  });

  it('parses valid control messages and rejects malformed ones', () => {
    expect(parseControlMessage('invalid')).toBeNull();
    expect(parseControlMessage('{"type":"unknown"}')).toBeNull();

    const textMsg = parseControlMessage(
      JSON.stringify({
        type: 'text',
        id: 'm1',
        text: 'hello',
        senderName: 'Amber Fox',
        timestamp: 1234
      })
    );
    expect(textMsg).toEqual({
      type: 'text',
      id: 'm1',
      text: 'hello',
      senderName: 'Amber Fox',
      timestamp: 1234
    });

    const cancelMsg = parseControlMessage(
      JSON.stringify({ type: 'cancel-transfer', transferId: 't1' })
    );
    expect(cancelMsg).toEqual({ type: 'cancel-transfer', transferId: 't1' });
  });

  it('formats bytes, speeds, and metadata consistently', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatSpeed(1048576)).toBe('1 MB/s');

    const meta = createFileMetadata({ name: 'clip.mp4', size: 131072, type: 'video/mp4' }, 'id-1');
    expect(meta).toEqual({
      transferId: 'id-1',
      name: 'clip.mp4',
      size: 131072,
      mimeType: 'video/mp4',
      totalChunks: 2
    });
  });

  it('produces symmetric DTLS verification codes regardless of SDP order', () => {
    const sdpA = 'v=0\r\na=fingerprint:sha-256 AA:BB:CC:DD:11:22\r\n';
    const sdpB = 'v=0\r\na=fingerprint:sha-256 99:88:77:66:55:44\r\n';

    const code1 = computeVerificationCode(sdpA, sdpB);
    const code2 = computeVerificationCode(sdpB, sdpA);
    expect(code1).toMatch(/^[0-9A-F]{4}$/);
    expect(code1).toBe(code2);
    expect(computeVerificationCode(sdpA, 'v=0\r\n')).toBeNull();
  });
});
