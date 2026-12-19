export const GAME_MODES = {
  '1v1': { label: '1v1', teamSize: 1, maxPlayers: 2 },
  '2v2': { label: '2v2', teamSize: 2, maxPlayers: 4 },
  '4v4': { label: '4v4', teamSize: 4, maxPlayers: 8 },
};

export const TEAMS = {
  BLUE: 'blue',
  RED: 'red',
};

export const MATCH_CONFIG = {
  WIN_SCORE: 30,
  MATCH_DURATION_SEC: 600, // 10 minutes
  MAX_HEALTH: 100,
  BODY_DAMAGE: 25,
  HEADSHOT_DAMAGE: 100,
  RESPAWN_TIME_MS: 3000,
  SPAWN_PROTECTION_MS: 2000,
  SKATING_DURATION_MS: 10000,
  SKATING_RESPAWN_MS: 12000,
  SKATING_PICKUP_RADIUS: 2.4,
};

export const PLAYER_CONFIG = {
  WALK_SPEED: 6.5,
  SPRINT_SPEED: 9.5,
  SKATE_SPEED: 14.5,
  JUMP_VELOCITY: 8.2,
  GRAVITY: 20.0,
  RADIUS: 0.45,
  HEIGHT: 1.75,
  HEAD_OFFSET_Y: 1.48,
  HEAD_RADIUS: 0.28,
  BODY_OFFSET_Y: 0.78,
  BODY_RADIUS: 0.42,
};

export const WEAPON_CONFIG = {
  SNOWBALL_SPEED: 38,
  SNOWBALL_GRAVITY: 9.8,
  SNOWBALL_COOLDOWN_MS: 420,
  SNOWBALL_RADIUS: 0.16,
  SNOWBALL_MAX_LIFETIME_MS: 3000,
};

export const ARENA_CONFIG = {
  HALF_SIZE: 38,
  WALL_HEIGHT: 6,
  WALL_THICKNESS: 2,
};
