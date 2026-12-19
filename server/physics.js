import { ARENA_CONFIG, PLAYER_CONFIG } from '../shared/constants.js';
import { MAP_OBSTACLES, TEAM_SPAWNS } from '../shared/mapData.js';

export function isPointInObstacle(x, y, z, radius = 0.14) {
  if (y <= radius) return true;
  const half = ARENA_CONFIG.HALF_SIZE;
  if (x < -half + radius || x > half - radius || z < -half + radius || z > half - radius) {
    return true;
  }
  for (const obs of MAP_OBSTACLES) {
    const hw = obs.w / 2 + radius;
    const hh = obs.h / 2 + radius;
    const hd = obs.d / 2 + radius;
    if (
      x >= obs.x - hw &&
      x <= obs.x + hw &&
      y >= obs.y - hh &&
      y <= obs.y + hh &&
      z >= obs.z - hd &&
      z <= obs.z + hd
    ) {
      return true;
    }
  }
  return false;
}

export function clampPlayerPosition(x, y, z) {
  const half = ARENA_CONFIG.HALF_SIZE - PLAYER_CONFIG.RADIUS;
  return {
    x: Math.max(-half, Math.min(half, Number.isFinite(x) ? x : 0)),
    y: Math.max(0, Math.min(12, Number.isFinite(y) ? y : 1)),
    z: Math.max(-half, Math.min(half, Number.isFinite(z) ? z : 0)),
  };
}

function distSqPointToSegment(px, py, pz, ax, ay, az, bx, by, bz) {
  const abx = bx - ax;
  const aby = by - ay;
  const abz = bz - az;
  const lenSq = abx * abx + aby * aby + abz * abz;
  if (lenSq < 1e-8) {
    const dx = px - ax;
    const dy = py - ay;
    const dz = pz - az;
    return dx * dx + dy * dy + dz * dz;
  }
  let t = ((px - ax) * abx + (py - ay) * aby + (pz - az) * abz) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * abx;
  const cy = ay + t * aby;
  const cz = az + t * abz;
  const dx = px - cx;
  const dy = py - cy;
  const dz = pz - cz;
  return dx * dx + dy * dy + dz * dz;
}

// Returns 'head' | 'body' | 'leg' | null
export function checkSnowballHitPlayer(p0, p1, target, snowballRadius = 0.16) {
  // 1. Head sphere check (instant finish)
  const headY = target.y + PLAYER_CONFIG.HEAD_OFFSET_Y;
  const headR = PLAYER_CONFIG.HEAD_RADIUS + snowballRadius;
  const headDistSq = distSqPointToSegment(
    target.x,
    headY,
    target.z,
    p0.x,
    p0.y,
    p0.z,
    p1.x,
    p1.y,
    p1.z
  );
  if (headDistSq <= headR * headR) {
    return 'head';
  }

  // 2. Torso/body sphere check (50 damage)
  const torsoY = target.y + (PLAYER_CONFIG.TORSO_OFFSET_Y ?? 0.96);
  const torsoR = (PLAYER_CONFIG.TORSO_RADIUS ?? 0.38) + snowballRadius;
  const torsoDistSq = distSqPointToSegment(
    target.x,
    torsoY,
    target.z,
    p0.x,
    p0.y,
    p0.z,
    p1.x,
    p1.y,
    p1.z
  );
  if (torsoDistSq <= torsoR * torsoR) {
    return 'body';
  }

  // 3. Leg sphere check (33.33 damage)
  const legY = target.y + (PLAYER_CONFIG.LEG_OFFSET_Y ?? 0.35);
  const legR = (PLAYER_CONFIG.LEG_RADIUS ?? 0.34) + snowballRadius;
  const legDistSq = distSqPointToSegment(
    target.x,
    legY,
    target.z,
    p0.x,
    p0.y,
    p0.z,
    p1.x,
    p1.y,
    p1.z
  );
  if (legDistSq <= legR * legR) {
    return 'leg';
  }

  return null;
}

export function pickSafeSpawn(team, playersMap) {
  const candidates = TEAM_SPAWNS[team] || TEAM_SPAWNS.blue;
  const enemies = Array.from(playersMap.values()).filter(
    (p) => p.team !== team && p.alive
  );

  if (enemies.length === 0) {
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  let bestSpawn = candidates[0];
  let bestMinDist = -1;

  for (const sp of candidates) {
    let minDist = Infinity;
    for (const enemy of enemies) {
      const d = Math.hypot(sp.x - enemy.x, sp.z - enemy.z);
      if (d < minDist) minDist = d;
    }
    if (minDist > bestMinDist) {
      bestMinDist = minDist;
      bestSpawn = sp;
    }
  }

  return bestSpawn;
}
