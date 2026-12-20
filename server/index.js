import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server } from 'socket.io';
import { connectDB, getRecentMatches } from './db.js';
import { RoomManager } from './RoomManager.js';
import {
  sanitizeName,
  sanitizeRoomCode,
  isValidMode,
  sanitizeVariant,
  createRateLimiter,
} from './validation.js';

const PORT = Number(process.env.PORT) || 3001;
const RAW_ORIGINS = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);
const IS_DEV = process.env.DEV_TEST_MODE === 'true';
const CORS_ORIGIN = IS_DEV ? true : RAW_ORIGINS;

const app = express();
app.use(cors({ origin: CORS_ORIGIN, credentials: true }));
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ ok: true, devTestMode: IS_DEV });
});

app.get('/api/matches', async (_req, res) => {
  const matches = await getRecentMatches(10);
  res.json({ matches });
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: CORS_ORIGIN,
    methods: ['GET', 'POST'],
  },
});

const roomManager = new RoomManager(io);
const allowRate = createRateLimiter();

io.on('connection', (socket) => {
  socket.on('create_room', (payload, cb) => {
    const mode = payload?.mode;
    if (!isValidMode(mode)) return cb?.({ error: 'Invalid mode' });
    const res = roomManager.createRoom({
      hostSocket: socket,
      playerName: sanitizeName(payload?.playerName),
      mode,
      variant: sanitizeVariant(payload?.variant),
      isPrivate: true,
      sessionId: payload?.sessionId,
    });
    cb?.(res.error ? { error: res.error } : { code: res.room.code });
  });

  socket.on('join_room', (payload, cb) => {
    const code = sanitizeRoomCode(payload?.code);
    if (!code) return cb?.({ error: 'Invalid room code' });
    const res = roomManager.joinRoom({
      socket,
      code,
      playerName: sanitizeName(payload?.playerName),
      variant: sanitizeVariant(payload?.variant),
      sessionId: payload?.sessionId,
    });
    cb?.(res.error ? { error: res.error } : { code: res.room.code, reconnected: !!res.reconnected });
  });

  socket.on('join_queue', (payload, cb) => {
    const mode = payload?.mode;
    if (!isValidMode(mode)) return cb?.({ error: 'Invalid mode' });
    const res = roomManager.joinQueue({
      socket,
      playerName: sanitizeName(payload?.playerName),
      mode,
      variant: sanitizeVariant(payload?.variant),
      sessionId: payload?.sessionId,
    });
    cb?.(res);
  });

  socket.on('leave_queue', () => {
    roomManager.leaveQueue(socket.id);
  });

  socket.on('leave_room', () => {
    roomManager.leaveRoom(socket);
  });

  socket.on('update_variant', (variant) => {
    roomManager.updatePlayerVariant(socket.id, sanitizeVariant(variant));
  });

  socket.on('dev_fill_bots', (code) => {
    roomManager.fillWithBots(sanitizeRoomCode(code), socket.id);
  });

  socket.on('start_match', (code, cb) => {
    const res = roomManager.startMatchRequest(sanitizeRoomCode(code), socket.id);
    cb?.(res);
  });

  socket.on('rematch', (code) => {
    roomManager.rematchRequest(sanitizeRoomCode(code), socket.id);
  });

  socket.on('player_state', (data) => {
    if (!allowRate(socket.id, 'state', 45)) return;
    if (!data || typeof data !== 'object') return;
    roomManager.updatePlayerState(socket.id, data);
  });

  socket.on('throw_snowball', (data) => {
    if (!allowRate(socket.id, 'throw', 4)) return;
    if (!data?.origin || !data?.dir) return;
    roomManager.handleThrowSnowball(socket.id, data.origin, data.dir);
  });

  socket.on('pickup_powerup', () => {
    if (!allowRate(socket.id, 'pickup', 6)) return;
    roomManager.handlePickupPowerup(socket.id);
  });

  socket.on('disconnect', () => {
    roomManager.handleDisconnect(socket.id);
  });
});

connectDB().then(() => {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] GOLA BAARI running on http://localhost:${PORT} (LAN enabled)`);
  });
});
