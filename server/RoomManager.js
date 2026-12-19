import {
  GAME_MODES,
  TEAMS,
  MATCH_CONFIG,
  WEAPON_CONFIG,
  PLAYER_CONFIG,
} from '../shared/constants.js';
import { SKATING_SPAWN_POINTS, TEAM_SPAWNS } from '../shared/mapData.js';
import {
  isPointInObstacle,
  clampPlayerPosition,
  checkSnowballHitPlayer,
  pickSafeSpawn,
} from './physics.js';
import { saveMatchResult } from './db.js';

const BOT_NAMES = [
  'FrostBot',
  'YukiAI',
  'BlizzardX',
  'Glacier9',
  'SoraBot',
  'IceNinja',
  'SnowFox',
  'KoriAI',
];
const VARIANTS = ['yuki', 'sora', 'ren', 'hana'];

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export class RoomManager {
  constructor(io) {
    this.io = io;
    this.rooms = new Map(); // code -> Room
    this.socketToRoom = new Map(); // socketId -> code
    this.queues = {
      '1v1': [],
      '2v2': [],
      '4v4': [],
    };
    this.disconnectedSessions = new Map(); // sessionId -> { roomCode, playerId, expiresAt }
    this.projectileSeq = 1;

    // 30 Hz authoritative simulation loop
    this.tickInterval = setInterval(() => this.tick(), 33);
  }

  createRoom({ hostSocket, playerName, mode, variant, isPrivate = true, sessionId }) {
    const modeCfg = GAME_MODES[mode];
    if (!modeCfg) return { error: 'Invalid game mode' };

    let code = generateRoomCode();
    while (this.rooms.has(code)) code = generateRoomCode();

    const room = {
      code,
      mode,
      isPrivate,
      hostId: hostSocket.id,
      status: 'lobby', // 'lobby' | 'playing' | 'ended'
      players: new Map(), // id -> playerObj
      projectiles: [],
      scores: { blue: 0, red: 0 },
      killFeed: [],
      timeRemainingSec: MATCH_CONFIG.MATCH_DURATION_SEC,
      startedAt: null,
      lastTickAt: Date.now(),
      powerup: {
        active: false,
        id: null,
        x: 0,
        y: 0.5,
        z: 0,
        respawnAt: 0,
        lastSpotId: null,
      },
      botSeq: 1,
    };

    this.rooms.set(code, room);
    this.addPlayerToRoom(room, {
      id: hostSocket.id,
      socketId: hostSocket.id,
      sessionId,
      name: playerName,
      variant,
      isBot: false,
    });
    hostSocket.join(code);
    this.socketToRoom.set(hostSocket.id, code);
    this.emitRoomUpdate(room);

    return { room };
  }

  joinRoom({ socket, code, playerName, variant, sessionId }) {
    const room = this.rooms.get(code);
    if (!room) return { error: 'Room not found' };

    // Check if reconnecting
    if (sessionId && this.disconnectedSessions.has(sessionId)) {
      const sess = this.disconnectedSessions.get(sessionId);
      if (sess.roomCode === code && room.players.has(sess.playerId)) {
        const existing = room.players.get(sess.playerId);
        room.players.delete(sess.playerId);
        existing.id = socket.id;
        existing.socketId = socket.id;
        existing.disconnected = false;
        room.players.set(socket.id, existing);
        this.disconnectedSessions.delete(sessionId);
        socket.join(code);
        this.socketToRoom.set(socket.id, code);
        this.emitRoomUpdate(room);
        if (room.status === 'playing') {
          socket.emit('match_started', this.serializeRoomState(room));
        }
        return { room, reconnected: true };
      }
    }

    const maxPlayers = GAME_MODES[room.mode].maxPlayers;
    if (room.players.size >= maxPlayers) {
      return { error: 'Room is full' };
    }
    if (room.status !== 'lobby') {
      return { error: 'Match already in progress' };
    }

    this.addPlayerToRoom(room, {
      id: socket.id,
      socketId: socket.id,
      sessionId,
      name: playerName,
      variant,
      isBot: false,
    });
    socket.join(code);
    this.socketToRoom.set(socket.id, code);
    this.emitRoomUpdate(room);

    // Auto-start if public matchmaking room is now full
    if (!room.isPrivate && room.players.size === maxPlayers) {
      this.startMatch(room);
    }

    return { room };
  }

  joinQueue({ socket, playerName, mode, variant, sessionId }) {
    if (!GAME_MODES[mode]) return { error: 'Invalid mode' };
    this.leaveQueue(socket.id);

    const queue = this.queues[mode];
    queue.push({ socket, playerName, variant, sessionId });
    socket.emit('queue_joined', { mode, position: queue.length, needed: GAME_MODES[mode].maxPlayers });

    const maxPlayers = GAME_MODES[mode].maxPlayers;
    if (queue.length >= maxPlayers) {
      const batch = queue.splice(0, maxPlayers);
      const first = batch[0];
      const { room } = this.createRoom({
        hostSocket: first.socket,
        playerName: first.playerName,
        mode,
        variant: first.variant,
        isPrivate: false,
        sessionId: first.sessionId,
      });

      for (let i = 1; i < batch.length; i++) {
        const entry = batch[i];
        this.addPlayerToRoom(room, {
          id: entry.socket.id,
          socketId: entry.socket.id,
          sessionId: entry.sessionId,
          name: entry.playerName,
          variant: entry.variant,
          isBot: false,
        });
        entry.socket.join(room.code);
        this.socketToRoom.set(entry.socket.id, room.code);
      }
      this.emitRoomUpdate(room);
      this.startMatch(room);
    }
    return { ok: true };
  }

  leaveQueue(socketId) {
    for (const mode of Object.keys(this.queues)) {
      const idx = this.queues[mode].findIndex((q) => q.socket.id === socketId);
      if (idx !== -1) {
        this.queues[mode].splice(idx, 1);
      }
    }
  }

  addPlayerToRoom(room, { id, socketId, sessionId, name, variant, isBot }) {
    let blueCount = 0;
    let redCount = 0;
    for (const p of room.players.values()) {
      if (p.team === TEAMS.BLUE) blueCount++;
      else redCount++;
    }
    const team = blueCount <= redCount ? TEAMS.BLUE : TEAMS.RED;
    const spawns = TEAM_SPAWNS[team];
    const sp = spawns[(team === TEAMS.BLUE ? blueCount : redCount) % spawns.length];

    room.players.set(id, {
      id,
      socketId,
      sessionId,
      name,
      variant: variant || 'yuki',
      team,
      isBot,
      x: sp.x,
      y: isBot ? 0 : sp.y,
      z: sp.z,
      yaw: sp.yaw,
      pitch: 0,
      isMoving: false,
      isSprinting: false,
      isGrounded: true,
      isAiming: false,
      moveForward: 0,
      moveRight: 0,
      throwSeq: 0,
      health: MATCH_CONFIG.MAX_HEALTH,
      ammo: MATCH_CONFIG.MAX_SNOWBALLS,
      alive: true,
      kills: 0,
      deaths: 0,
      respawnAt: 0,
      spawnProtectedUntil: 0,
      skatingUntil: 0,
      lastThrowAt: 0,
      disconnected: false,
      // Bot AI state
      botTargetX: sp.x,
      botTargetZ: sp.z,
      botNextThinkAt: 0,
    });
  }

  fillWithBots(roomCode, requesterId) {
    const room = this.rooms.get(roomCode);
    if (!room || room.hostId !== requesterId || room.status !== 'lobby') return;
    if (process.env.DEV_TEST_MODE !== 'true') return;

    const maxPlayers = GAME_MODES[room.mode].maxPlayers;
    while (room.players.size < maxPlayers) {
      const idx = room.botSeq++;
      const botId = `bot_${room.code}_${idx}`;
      this.addPlayerToRoom(room, {
        id: botId,
        socketId: null,
        sessionId: null,
        name: `${BOT_NAMES[idx % BOT_NAMES.length]}`,
        variant: VARIANTS[idx % VARIANTS.length],
        isBot: true,
      });
    }
    this.emitRoomUpdate(room);
  }

  startMatchRequest(roomCode, requesterId) {
    const room = this.rooms.get(roomCode);
    if (!room || room.hostId !== requesterId || room.status !== 'lobby') return { error: 'Cannot start' };

    const maxPlayers = GAME_MODES[room.mode].maxPlayers;
    const isDev = process.env.DEV_TEST_MODE === 'true';
    if (!isDev && room.players.size < maxPlayers) {
      return { error: `Waiting for ${maxPlayers - room.players.size} more player(s)` };
    }
    if (isDev && room.players.size < maxPlayers) {
      this.fillWithBots(roomCode, requesterId);
    }

    this.startMatch(room);
    return { ok: true };
  }

  startMatch(room) {
    room.status = 'playing';
    room.scores = { blue: 0, red: 0 };
    room.killFeed = [];
    room.projectiles = [];
    room.timeRemainingSec = MATCH_CONFIG.MATCH_DURATION_SEC;
    room.startedAt = Date.now();
    room.lastTickAt = Date.now();

    let bIdx = 0;
    let rIdx = 0;
    for (const p of room.players.values()) {
      const spList = TEAM_SPAWNS[p.team];
      const sp = p.team === TEAMS.BLUE ? spList[bIdx++ % spList.length] : spList[rIdx++ % spList.length];
      p.x = sp.x;
      p.y = p.isBot ? 0 : sp.y;
      p.z = sp.z;
      p.yaw = sp.yaw;
      p.health = MATCH_CONFIG.MAX_HEALTH;
      p.ammo = MATCH_CONFIG.MAX_SNOWBALLS;
      p.alive = true;
      p.kills = 0;
      p.deaths = 0;
      p.respawnAt = 0;
      p.spawnProtectedUntil = Date.now() + MATCH_CONFIG.SPAWN_PROTECTION_MS;
      p.skatingUntil = 0;
    }

    this.spawnPowerup(room);
    this.io.to(room.code).emit('match_started', this.serializeRoomState(room));
  }

  rematchRequest(roomCode, requesterId) {
    const room = this.rooms.get(roomCode);
    if (!room || room.hostId !== requesterId) return;
    if (room.status === 'ended') {
      this.startMatch(room);
    }
  }

  spawnPowerup(room) {
    const candidates = SKATING_SPAWN_POINTS.filter((pt) => pt.id !== room.powerup.lastSpotId);
    const chosen = candidates[Math.floor(Math.random() * candidates.length)] || SKATING_SPAWN_POINTS[0];
    room.powerup = {
      active: true,
      id: chosen.id,
      x: chosen.x,
      y: chosen.y,
      z: chosen.z,
      respawnAt: 0,
      lastSpotId: chosen.id,
    };
  }

  updatePlayerState(socketId, data) {
    const code = this.socketToRoom.get(socketId);
    if (!code) return;
    const room = this.rooms.get(code);
    if (!room || room.status !== 'playing') return;
    const player = room.players.get(socketId);
    if (!player || !player.alive) return;

    const clamped = clampPlayerPosition(data.x, data.y, data.z);
    player.x = clamped.x;
    player.y = clamped.y;
    player.z = clamped.z;
    player.yaw = Number.isFinite(data.yaw) ? data.yaw : player.yaw;
    player.pitch = Number.isFinite(data.pitch) ? data.pitch : player.pitch;
    player.isMoving = !!data.isMoving;
    player.isSprinting = !!data.isSprinting;
    player.isGrounded = data.isGrounded !== false;
    player.isAiming = !!data.isAiming;
    player.moveForward = Number.isFinite(data.moveForward) ? data.moveForward : 0;
    player.moveRight = Number.isFinite(data.moveRight) ? data.moveRight : 0;
  }

  updatePlayerVariant(socketId, variant) {
    const code = this.socketToRoom.get(socketId);
    if (!code) return;
    const room = this.rooms.get(code);
    if (!room) return;
    const player = room.players.get(socketId);
    if (player) {
      player.variant = variant;
      this.emitRoomUpdate(room);
    }
  }

  handleThrowSnowball(socketId, origin, dir) {
    const code = this.socketToRoom.get(socketId);
    if (!code) return;
    const room = this.rooms.get(code);
    if (!room || room.status !== 'playing') return;
    const player = room.players.get(socketId);
    if (!player || !player.alive) return;

    const now = Date.now();
    if (player.ammo <= 0) return;
    if (now - player.lastThrowAt < WEAPON_CONFIG.SNOWBALL_COOLDOWN_MS - 40) return;

    // Normalize direction
    const len = Math.hypot(dir.x, dir.y, dir.z);
    if (!len || !Number.isFinite(len)) return;
    const nx = dir.x / len;
    const ny = dir.y / len;
    const nz = dir.z / len;

    // Validate origin near player's right hand (max 1.8m from player center to prevent spoofing)
    let ox = player.x + nx * 0.7;
    let oy = player.y + 1.5 + ny * 0.3;
    let oz = player.z + nz * 0.7;
    if (
      origin &&
      Number.isFinite(origin.x) &&
      Number.isFinite(origin.y) &&
      Number.isFinite(origin.z)
    ) {
      const d = Math.hypot(origin.x - player.x, origin.y - (player.y + 1.35), origin.z - player.z);
      if (d <= 2.2) {
        ox = origin.x;
        oy = origin.y;
        oz = origin.z;
      }
    }

    player.lastThrowAt = now;
    player.throwSeq = (player.throwSeq || 0) + 1;
    player.ammo = Math.max(0, player.ammo - 1);
    const sb = {
      id: `sb_${this.projectileSeq++}`,
      ownerId: player.id,
      ownerName: player.name,
      team: player.team,
      x: ox,
      y: oy,
      z: oz,
      vx: nx * WEAPON_CONFIG.SNOWBALL_SPEED,
      vy: ny * WEAPON_CONFIG.SNOWBALL_SPEED,
      vz: nz * WEAPON_CONFIG.SNOWBALL_SPEED,
      createdAt: now,
    };
    room.projectiles.push(sb);

    this.io.to(room.code).emit('snowball_spawned', sb);
  }

  handlePickupPowerup(socketId) {
    const code = this.socketToRoom.get(socketId);
    if (!code) return;
    const room = this.rooms.get(code);
    if (!room || room.status !== 'playing' || !room.powerup.active) return;

    const player = room.players.get(socketId);
    if (!player || !player.alive) return;

    const dist = Math.hypot(player.x - room.powerup.x, player.z - room.powerup.z);
    if (dist <= MATCH_CONFIG.SKATING_PICKUP_RADIUS) {
      this.collectPowerup(room, player);
    }
  }

  collectPowerup(room, player) {
    if (!room.powerup.active) return;
    room.powerup.active = false;
    room.powerup.respawnAt = Date.now() + MATCH_CONFIG.SKATING_RESPAWN_MS;
    player.skatingUntil = Date.now() + MATCH_CONFIG.SKATING_DURATION_MS;

    this.io.to(room.code).emit('powerup_collected', {
      playerId: player.id,
      playerName: player.name,
      skatingUntil: player.skatingUntil,
    });
  }

  tick() {
    const now = Date.now();
    for (const room of this.rooms.values()) {
      if (room.status !== 'playing') continue;
      const dt = Math.min(0.1, (now - room.lastTickAt) / 1000);
      room.lastTickAt = now;

      // 1. Match timer
      room.timeRemainingSec = Math.max(0, room.timeRemainingSec - dt);
      if (room.timeRemainingSec <= 0) {
        const winner =
          room.scores.blue > room.scores.red
            ? TEAMS.BLUE
            : room.scores.red > room.scores.blue
            ? TEAMS.RED
            : 'draw';
        this.endMatch(room, winner);
        continue;
      }

      // 2. Power-up respawn
      if (!room.powerup.active && room.powerup.respawnAt > 0 && now >= room.powerup.respawnAt) {
        this.spawnPowerup(room);
      }

      // 3. Player respawns
      for (const p of room.players.values()) {
        if (!p.alive && p.respawnAt > 0 && now >= p.respawnAt) {
          const sp = pickSafeSpawn(p.team, room.players);
          p.x = sp.x;
          p.y = p.isBot ? 0 : sp.y;
          p.z = sp.z;
          p.yaw = sp.yaw;
          p.health = MATCH_CONFIG.MAX_HEALTH;
          p.ammo = MATCH_CONFIG.MAX_SNOWBALLS;
          p.alive = true;
          p.respawnAt = 0;
          p.spawnProtectedUntil = now + MATCH_CONFIG.SPAWN_PROTECTION_MS;
          p.skatingUntil = 0;
          if (!p.isBot && p.socketId) {
            this.io.to(p.socketId).emit('player_respawned', {
              x: sp.x,
              y: sp.y,
              z: sp.z,
              yaw: sp.yaw,
              ammo: p.ammo,
            });
          }
        }
      }

      // 4. Bot AI updates (only for dev-mode bots)
      for (const p of room.players.values()) {
        if (p.isBot && p.alive) {
          this.updateBotAI(room, p, dt, now);
        }
      }

      // 5. Authoritative Snowball simulation & hit validation
      for (let i = room.projectiles.length - 1; i >= 0; i--) {
        const sb = room.projectiles[i];
        if (now - sb.createdAt > WEAPON_CONFIG.SNOWBALL_MAX_LIFETIME_MS) {
          room.projectiles.splice(i, 1);
          continue;
        }

        const p0 = { x: sb.x, y: sb.y, z: sb.z };
        sb.vy -= WEAPON_CONFIG.SNOWBALL_GRAVITY * dt;
        sb.x += sb.vx * dt;
        sb.y += sb.vy * dt;
        sb.z += sb.vz * dt;
        const p1 = { x: sb.x, y: sb.y, z: sb.z };

        // Check enemy players first
        let hitHandled = false;
        for (const target of room.players.values()) {
          if (!target.alive || target.team === sb.team) continue;
          if (now < target.spawnProtectedUntil) continue;

          const hitZone = checkSnowballHitPlayer(p0, p1, target, WEAPON_CONFIG.SNOWBALL_RADIUS);
          if (hitZone) {
            const isHeadshot = hitZone === 'head';
            const damage =
              hitZone === 'head'
                ? MATCH_CONFIG.HEADSHOT_DAMAGE
                : hitZone === 'leg'
                ? MATCH_CONFIG.LEG_DAMAGE
                : MATCH_CONFIG.BODY_DAMAGE;
            target.health = Math.max(0, Math.round((target.health - damage) * 100) / 100);
            if (target.health <= 0.05) {
              target.health = 0;
            }

            this.io.to(room.code).emit('snowball_hit', {
              x: p1.x,
              y: p1.y,
              z: p1.z,
              targetId: target.id,
              attackerId: sb.ownerId,
              hitZone,
              isHeadshot,
              damage,
              remainingHealth: target.health,
            });

            if (target.health <= 0) {
              this.handleElimination(room, sb.ownerId, sb.ownerName, sb.team, target, isHeadshot, now);
            }

            room.projectiles.splice(i, 1);
            hitHandled = true;
            break;
          }
        }
        if (hitHandled) continue;

        // Check obstacle / ground / wall hit
        if (isPointInObstacle(sb.x, sb.y, sb.z, WEAPON_CONFIG.SNOWBALL_RADIUS)) {
          room.projectiles.splice(i, 1);
        }
      }

      if (room.status === 'playing') {
        this.io.to(room.code).emit('match_state', this.serializeRoomState(room));
      }
    }
  }

  updateBotAI(room, bot, dt, now) {
    // Pick nearest living enemy
    let nearestEnemy = null;
    let nearestDist = Infinity;
    for (const other of room.players.values()) {
      if (other.team !== bot.team && other.alive) {
        const d = Math.hypot(other.x - bot.x, other.z - bot.z);
        if (d < nearestDist) {
          nearestDist = d;
          nearestEnemy = other;
        }
      }
    }

    if (now >= bot.botNextThinkAt) {
      bot.botNextThinkAt = now + 1200 + Math.random() * 1000;
      if (room.powerup.active && Math.hypot(room.powerup.x - bot.x, room.powerup.z - bot.z) < 12) {
        bot.botTargetX = room.powerup.x;
        bot.botTargetZ = room.powerup.z;
      } else if (nearestEnemy) {
        const angle = Math.atan2(nearestEnemy.z - bot.z, nearestEnemy.x - bot.x) + (Math.random() - 0.5) * 1.1;
        const step = 6 + Math.random() * 6;
        bot.botTargetX = bot.x + Math.cos(angle) * step;
        bot.botTargetZ = bot.z + Math.sin(angle) * step;
      }
    }

    // Always keep bots grounded on the snow/ice surface (never floating!)
    bot.y = 0;
    bot.isGrounded = true;

    const dx = bot.botTargetX - bot.x;
    const dz = bot.botTargetZ - bot.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.6) {
      const chasingPowerup =
        room.powerup.active &&
        Math.hypot(room.powerup.x - bot.botTargetX, room.powerup.z - bot.botTargetZ) < 1.0;
      const speed =
        now < bot.skatingUntil
          ? PLAYER_CONFIG.SKATE_SPEED
          : chasingPowerup
          ? PLAYER_CONFIG.SPRINT_SPEED * 0.85
          : PLAYER_CONFIG.WALK_SPEED * 0.75;
      const nx = bot.x + (dx / dist) * speed * dt;
      const nz = bot.z + (dz / dist) * speed * dt;
      if (!isPointInObstacle(nx, 1.0, nz, PLAYER_CONFIG.RADIUS)) {
        const clamped = clampPlayerPosition(nx, 0, nz);
        bot.x = clamped.x;
        bot.y = 0;
        bot.z = clamped.z;
        bot.isMoving = true;
        bot.isSprinting = chasingPowerup;
        bot.moveForward = 1;
        bot.moveRight = 0;
      } else {
        bot.botNextThinkAt = 0; // re-pick direction
        bot.isMoving = false;
        bot.isSprinting = false;
        bot.moveForward = 0;
      }
      // Smooth human turning instead of instant yaw snapping
      const targetYaw = Math.atan2(dx, dz);
      let yawDiff = targetYaw - bot.yaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      bot.yaw += yawDiff * Math.min(1, dt * 8);
    } else {
      bot.isMoving = false;
      bot.isSprinting = false;
      bot.moveForward = 0;
    }

    // Check bot powerup pickup
    if (room.powerup.active && Math.hypot(bot.x - room.powerup.x, bot.z - room.powerup.z) <= MATCH_CONFIG.SKATING_PICKUP_RADIUS) {
      this.collectPowerup(room, bot);
    }

    // Throw snowball at enemy if within range & cooldown ready
    if (nearestEnemy && nearestDist < 28 && now - bot.lastThrowAt > 1100 + Math.random() * 600) {
      const aimDx = nearestEnemy.x - bot.x;
      const aimDz = nearestEnemy.z - bot.z;
      const aimDy = (nearestEnemy.y + 1.1) - (bot.y + 1.35) + nearestDist * 0.045;
      bot.yaw = Math.atan2(aimDx, aimDz);
      this.handleThrowSnowball(bot.id, { x: bot.x, y: bot.y, z: bot.z }, { x: aimDx, y: aimDy, z: aimDz });
    }
  }

  handleElimination(room, attackerId, attackerName, attackerTeam, victim, isHeadshot, now) {
    victim.alive = false;
    victim.deaths += 1;
    victim.respawnAt = now + MATCH_CONFIG.RESPAWN_TIME_MS;
    victim.skatingUntil = 0;

    const attacker = room.players.get(attackerId);
    if (attacker) {
      attacker.kills += 1;
    }
    room.scores[attackerTeam] += 1;

    const killEvent = {
      id: `kill_${now}_${Math.random().toString(36).slice(2, 6)}`,
      attackerId,
      attackerName,
      attackerTeam,
      victimId: victim.id,
      victimName: victim.name,
      victimTeam: victim.team,
      isHeadshot,
      timestamp: now,
    };

    room.killFeed.unshift(killEvent);
    if (room.killFeed.length > 6) room.killFeed.pop();

    this.io.to(room.code).emit('player_eliminated', killEvent);

    if (room.scores[attackerTeam] >= MATCH_CONFIG.WIN_SCORE) {
      this.endMatch(room, attackerTeam);
    }
  }

  async endMatch(room, winner) {
    room.status = 'ended';
    const durationSec = Math.round((Date.now() - (room.startedAt || Date.now())) / 1000);
    const playersSummary = Array.from(room.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      team: p.team,
      kills: p.kills,
      deaths: p.deaths,
      isBot: p.isBot,
    }));

    const payload = {
      winner,
      scores: room.scores,
      durationSec,
      players: playersSummary,
    };

    this.io.to(room.code).emit('match_ended', payload);

    await saveMatchResult({
      roomCode: room.code,
      mode: room.mode,
      winner,
      blueScore: room.scores.blue,
      redScore: room.scores.red,
      durationSec,
      players: playersSummary,
    });
  }

  handleDisconnect(socketId) {
    this.leaveQueue(socketId);
    const code = this.socketToRoom.get(socketId);
    if (!code) return;
    this.socketToRoom.delete(socketId);

    const room = this.rooms.get(code);
    if (!room) return;
    const player = room.players.get(socketId);
    if (!player) return;

    if (room.status === 'playing' && player.sessionId) {
      player.disconnected = true;
      this.disconnectedSessions.set(player.sessionId, {
        roomCode: code,
        playerId: socketId,
        expiresAt: Date.now() + 30000,
      });
    } else {
      room.players.delete(socketId);
    }

    // Reassign host or clean up empty room
    const humanPlayers = Array.from(room.players.values()).filter((p) => !p.isBot && !p.disconnected);
    if (humanPlayers.length === 0 && room.status !== 'playing') {
      this.rooms.delete(code);
      return;
    }
    if (room.hostId === socketId && humanPlayers.length > 0) {
      room.hostId = humanPlayers[0].id;
    }

    this.emitRoomUpdate(room);
  }

  leaveRoom(socket) {
    const code = this.socketToRoom.get(socket.id);
    if (!code) return;
    socket.leave(code);
    this.socketToRoom.delete(socket.id);
    const room = this.rooms.get(code);
    if (!room) return;
    room.players.delete(socket.id);

    const humanPlayers = Array.from(room.players.values()).filter((p) => !p.isBot);
    if (humanPlayers.length === 0) {
      this.rooms.delete(code);
      return;
    }
    if (room.hostId === socket.id) {
      room.hostId = humanPlayers[0].id;
    }
    this.emitRoomUpdate(room);
  }

  emitRoomUpdate(room) {
    this.io.to(room.code).emit('room_updated', {
      code: room.code,
      mode: room.mode,
      isPrivate: room.isPrivate,
      hostId: room.hostId,
      status: room.status,
      players: Array.from(room.players.values()).map((p) => ({
        id: p.id,
        name: p.name,
        team: p.team,
        variant: p.variant,
        isBot: p.isBot,
      })),
    });
  }

  serializeRoomState(room) {
    const now = Date.now();
    return {
      code: room.code,
      mode: room.mode,
      status: room.status,
      scores: room.scores,
      timeRemainingSec: Math.ceil(room.timeRemainingSec),
      killFeed: room.killFeed,
      powerup: room.powerup.active
        ? { active: true, id: room.powerup.id, x: room.powerup.x, y: room.powerup.y, z: room.powerup.z }
        : { active: false },
      players: Array.from(room.players.values()).map((p) => ({
        id: p.id,
        name: p.name,
        team: p.team,
        variant: p.variant,
        isBot: p.isBot,
        x: p.x,
        y: p.y,
        z: p.z,
        yaw: p.yaw,
        isMoving: p.isMoving,
        isSprinting: p.isSprinting,
        isGrounded: p.isGrounded,
        isAiming: p.isAiming,
        moveForward: p.moveForward,
        moveRight: p.moveRight,
        pitch: p.pitch,
        throwSeq: p.throwSeq || 0,
        health: p.health,
        ammo: p.ammo,
        alive: p.alive,
        kills: p.kills,
        deaths: p.deaths,
        respawnInMs: p.alive ? 0 : Math.max(0, p.respawnAt - now),
        spawnProtected: now < p.spawnProtectedUntil,
        isSkating: now < p.skatingUntil,
        skatingRemainingMs: Math.max(0, p.skatingUntil - now),
      })),
    };
  }
}
