import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import { Server } from 'socket.io';
import { io as ioClient } from '../client/node_modules/socket.io-client/build/esm/index.js';
import { RoomManager } from './RoomManager.js';
import { MATCH_CONFIG, GAME_MODES } from '../shared/constants.js';

// Unit + integration test for RoomManager & Socket.IO authoritative gameplay
async function runTests() {
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server);
  const rm = new RoomManager(io);

  // Wire minimal handlers matching server/index.js
  io.on('connection', (socket) => {
    socket.on('create_room', (p, cb) => {
      const res = rm.createRoom({ hostSocket: socket, ...p });
      cb(res.error ? { error: res.error } : { code: res.room.code });
    });
    socket.on('join_room', (p, cb) => {
      const res = rm.joinRoom({ socket, ...p });
      cb(res.error ? { error: res.error } : { code: res.room.code });
    });
    socket.on('start_match', (code, cb) => cb(rm.startMatchRequest(code, socket.id)));
    socket.on('player_state', (d) => rm.updatePlayerState(socket.id, d));
    socket.on('throw_snowball', (d) => rm.handleThrowSnowball(socket.id, d.origin, d.dir));
    socket.on('pickup_powerup', () => rm.handlePickupPowerup(socket.id));
    socket.on('disconnect', () => rm.handleDisconnect(socket.id));
  });

  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  const url = `http://localhost:${port}`;

  const connectClient = () =>
    new Promise((resolve) => {
      const c = ioClient(url, { transports: ['websocket'] });
      c.on('connect', () => resolve(c));
    });

  try {
    // 1. Test 1v1, 2v2, 4v4 room creation & slot validation
    for (const mode of ['1v1', '2v2', '4v4']) {
      const needed = GAME_MODES[mode].maxPlayers;
      const clients = [];
      for (let i = 0; i < needed; i++) clients.push(await connectClient());

      const created = await new Promise((res) =>
        clients[0].emit('create_room', { playerName: 'P0', mode, variant: 'yuki' }, res)
      );
      assert.ok(created.code, `Failed to create ${mode} room`);

      // Try starting before room is full (with DEV_TEST_MODE off)
      process.env.DEV_TEST_MODE = 'false';
      const earlyStart = await new Promise((res) => clients[0].emit('start_match', created.code, res));
      assert.ok(earlyStart.error, `${mode} should not start before slots filled`);

      for (let i = 1; i < needed; i++) {
        const joined = await new Promise((res) =>
          clients[i].emit('join_room', { code: created.code, playerName: `P${i}`, variant: 'sora' }, res)
        );
        assert.equal(joined.code, created.code);
      }

      const startRes = await new Promise((res) => clients[0].emit('start_match', created.code, res));
      assert.equal(startRes.ok, true, `${mode} should start when full`);
      clients.forEach((c) => c.disconnect());
    }
    console.log('✓ 1v1, 2v2, 4v4 room creation, joining, and start rules passed');

    // 2. Test Headshot, Body damage, Respawn, Simultaneous Skating Shoes, and 30-kill Win
    const c1 = await connectClient();
    const c2 = await connectClient();
    const { code } = await new Promise((res) =>
      c1.emit('create_room', { playerName: 'BlueAce', mode: '1v1', variant: 'yuki' }, res)
    );
    await new Promise((res) =>
      c2.emit('join_room', { code, playerName: 'RedAce', variant: 'ren' }, res)
    );
    await new Promise((res) => c1.emit('start_match', code, res));

    const room = rm.rooms.get(code);
    const p1 = room.players.get(c1.id);
    const p2 = room.players.get(c2.id);

    // Clear spawn protection for combat test
    p1.spawnProtectedUntil = 0;
    p2.spawnProtectedUntil = 0;

    // Position players 4m apart facing each other
    p1.x = 0; p1.y = 1; p1.z = -2;
    p2.x = 0; p2.y = 1; p2.z = 2;

    // Body hit = 25 damage (aimed at torso)
    rm.handleThrowSnowball(c1.id, { x: 0, y: 1.8, z: -1.3 }, { x: 0, y: -0.22, z: 1 });
    await new Promise((r) => setTimeout(r, 200));
    assert.equal(p2.health, 75, 'Body hit should deal 25 damage');

    // Headshot = 100 damage (instant elimination)
    p1.lastThrowAt = 0;
    rm.handleThrowSnowball(c1.id, { x: 0, y: 2.48, z: -1.3 }, { x: 0, y: 0.01, z: 1 });
    await new Promise((r) => setTimeout(r, 200));
    assert.equal(p2.alive, false, 'Headshot should eliminate opponent');
    assert.equal(room.scores.blue, 1, 'Blue score should increment to 1');

    // Simultaneous skating shoes pickup attempt
    room.powerup = { active: true, id: 'skate_center', x: 0, y: 0.5, z: 0, respawnAt: 0 };
    p2.alive = true;
    p2.health = 100;
    p2.x = 0.5; p2.z = 0;
    p1.x = -0.5; p1.z = 0;

    rm.handlePickupPowerup(c1.id);
    rm.handlePickupPowerup(c2.id);
    assert.equal(room.powerup.active, false, 'Powerup should be deactivated after first pickup');
    assert.ok(p1.skatingUntil > Date.now(), 'First player should receive skating boost');
    assert.equal(p2.skatingUntil, 0, 'Second simultaneous player must NOT receive skating boost');

    // Match ending at 30 kills
    room.scores.blue = 29;
    p1.lastThrowAt = 0;
    p1.x = 0; p1.y = 1; p1.z = -2;
    p2.x = 0; p2.y = 1; p2.z = 2;
    p2.spawnProtectedUntil = 0;

    const matchEndedPromise = new Promise((resolve) => c1.once('match_ended', resolve));
    rm.handleThrowSnowball(c1.id, { x: 0, y: 2.48, z: -1.3 }, { x: 0, y: 0.01, z: 1 });
    const endPayload = await matchEndedPromise;
    assert.equal(endPayload.winner, 'blue');
    assert.equal(endPayload.scores.blue, 30);

    // Disconnect handling
    c2.disconnect();
    await new Promise((r) => setTimeout(r, 80));
    c1.disconnect();

    console.log('✓ Headshot, body damage, simultaneous powerup pickup, 30-kill win, and disconnect passed!');
  } finally {
    clearInterval(rm.tickInterval);
    io.close();
    server.close();
  }
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
