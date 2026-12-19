import { GAME_MODES } from '../shared/constants.js';

const VALID_VARIANTS = new Set(['yuki', 'sora', 'ren', 'hana']);

export function sanitizeName(raw) {
  if (typeof raw !== 'string') return 'Player';
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9 _-]/g, '').slice(0, 16);
  return cleaned || 'Player';
}

export function sanitizeRoomCode(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export function isValidMode(mode) {
  return Object.prototype.hasOwnProperty.call(GAME_MODES, mode);
}

export function sanitizeVariant(variant) {
  return VALID_VARIANTS.has(variant) ? variant : 'yuki';
}

export function createRateLimiter() {
  const buckets = new Map();

  return function allow(socketId, key, maxPerSec) {
    const now = Date.now();
    const mapKey = `${socketId}:${key}`;
    let entry = buckets.get(mapKey);
    if (!entry || now - entry.windowStart >= 1000) {
      entry = { windowStart: now, count: 0 };
      buckets.set(mapKey, entry);
    }
    entry.count += 1;
    return entry.count <= maxPerSec;
  };
}
