import type { ClientMessage } from '../types.js';

export const ROOM_CODE_REGEX = /^[a-zA-Z0-9_-]{4,24}$/;

export function validateRoomCode(code: string): boolean {
  return ROOM_CODE_REGEX.test(code);
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

export function parseClientMessage(raw: string): ClientMessage | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!isPlainObject(parsed) || typeof parsed.type !== 'string') {
    return null;
  }

  switch (parsed.type) {
    case 'ping':
      return { type: 'ping' };

    case 'rename': {
      if (typeof parsed.name !== 'string') return null;
      const trimmed = parsed.name.trim().slice(0, 32);
      if (!trimmed) return null;
      return { type: 'rename', name: trimmed };
    }

    case 'signal': {
      if (typeof parsed.target !== 'string') return null;
      const target = parsed.target.trim();
      if (!target || target.length > 128) return null;
      if (!isPlainObject(parsed.payload)) return null;
      return {
        type: 'signal',
        target,
        payload: parsed.payload
      };
    }

    default:
      return null;
  }
}

export class RateLimiter {
  private timestamps: number[] = [];

  constructor(
    private readonly maxRequests = 120,
    private readonly windowMs = 10_000
  ) {}

  allow(now = Date.now()): boolean {
    const cutoff = now - this.windowMs;
    while (this.timestamps.length > 0 && this.timestamps[0] <= cutoff) {
      this.timestamps.shift();
    }
    if (this.timestamps.length >= this.maxRequests) {
      return false;
    }
    this.timestamps.push(now);
    return true;
  }
}
