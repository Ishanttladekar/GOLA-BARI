// Symmetric competitive TDM winter arena (76m x 76m, -38 to +38)
// Shared between client (Three.js + Rapier) and server (authoritative collision & spawn validation)

export const TEAM_SPAWNS = {
  blue: [
    { x: -14, y: 1.0, z: -32, yaw: 0 },
    { x: -5, y: 1.0, z: -33, yaw: 0 },
    { x: 5, y: 1.0, z: -33, yaw: 0 },
    { x: 14, y: 1.0, z: -32, yaw: 0 },
  ],
  red: [
    { x: -14, y: 1.0, z: 32, yaw: Math.PI },
    { x: -5, y: 1.0, z: 33, yaw: Math.PI },
    { x: 5, y: 1.0, z: 33, yaw: Math.PI },
    { x: 14, y: 1.0, z: 32, yaw: Math.PI },
  ],
};

export const SKATING_SPAWN_POINTS = [
  { id: 'skate_center', x: 0, y: 0.5, z: 0, label: 'Frozen Pond Center' },
  { id: 'skate_west', x: -24, y: 0.5, z: 0, label: 'West Cabin Flank' },
  { id: 'skate_east', x: 24, y: 0.5, z: 0, label: 'East Ridge Flank' },
  { id: 'skate_north', x: 0, y: 0.5, z: -17, label: 'Blue Courtyard' },
  { id: 'skate_south', x: 0, y: 0.5, z: 17, label: 'Red Courtyard' },
];

// Frozen water patches (visual + low-friction zones, walkable)
export const FROZEN_PONDS = [
  { id: 'pond_center', x: 0, z: 0, radius: 9.5 },
  { id: 'pond_west', x: -28, z: -16, radius: 4.5 },
  { id: 'pond_east', x: 28, z: 16, radius: 4.5 },
];

// Small snow hills (gentle walkable mounds)
export const SNOW_HILLS = [
  { id: 'hill_nw', x: -18, z: -22, radius: 5.5, height: 1.1 },
  { id: 'hill_se', x: 18, z: 22, radius: 5.5, height: 1.1 },
  { id: 'hill_ne', x: 20, z: -18, radius: 4.5, height: 0.9 },
  { id: 'hill_sw', x: -20, z: 18, radius: 4.5, height: 0.9 },
];

// Solid obstacles with AABB bounds for both Rapier colliders and server raycast/collision
// Each box has center (x, y, z) and full dimensions (w, h, d)
export const MAP_OBSTACLES = [
  // --- Snow-covered Wooden Cabins (West & East Flanks) ---
  { id: 'cabin_west_1', type: 'cabin', x: -24, y: 2.2, z: -10, w: 5.5, h: 4.4, d: 6.5 },
  { id: 'cabin_west_2', type: 'cabin', x: -24, y: 2.2, z: 10, w: 5.5, h: 4.4, d: 6.5 },
  { id: 'cabin_east_1', type: 'cabin', x: 24, y: 2.2, z: -10, w: 5.5, h: 4.4, d: 6.5 },
  { id: 'cabin_east_2', type: 'cabin', x: 24, y: 2.2, z: 10, w: 5.5, h: 4.4, d: 6.5 },

  // --- Central Ice Blocks (Cover around the frozen pond) ---
  { id: 'ice_c_n', type: 'ice_block', x: 0, y: 1.0, z: -7.5, w: 3.6, h: 2.0, d: 1.4 },
  { id: 'ice_c_s', type: 'ice_block', x: 0, y: 1.0, z: 7.5, w: 3.6, h: 2.0, d: 1.4 },
  { id: 'ice_c_w', type: 'ice_block', x: -7.5, y: 1.0, z: 0, w: 1.4, h: 2.0, d: 3.6 },
  { id: 'ice_c_e', type: 'ice_block', x: 7.5, y: 1.0, z: 0, w: 1.4, h: 2.0, d: 3.6 },

  // --- Wooden Barricades (Mid-lane & Spawn cover) ---
  { id: 'bar_b_l', type: 'barricade', x: -10, y: 0.75, z: -24, w: 4.2, h: 1.5, d: 0.8 },
  { id: 'bar_b_r', type: 'barricade', x: 10, y: 0.75, z: -24, w: 4.2, h: 1.5, d: 0.8 },
  { id: 'bar_b_c', type: 'barricade', x: 0, y: 0.75, z: -21, w: 4.8, h: 1.5, d: 0.8 },

  { id: 'bar_r_l', type: 'barricade', x: -10, y: 0.75, z: 24, w: 4.2, h: 1.5, d: 0.8 },
  { id: 'bar_r_r', type: 'barricade', x: 10, y: 0.75, z: 24, w: 4.2, h: 1.5, d: 0.8 },
  { id: 'bar_r_c', type: 'barricade', x: 0, y: 0.75, z: 21, w: 4.8, h: 1.5, d: 0.8 },

  { id: 'bar_mid_nw', type: 'barricade', x: -13, y: 0.75, z: -12, w: 3.6, h: 1.5, d: 0.8 },
  { id: 'bar_mid_ne', type: 'barricade', x: 13, y: 0.75, z: -12, w: 3.6, h: 1.5, d: 0.8 },
  { id: 'bar_mid_sw', type: 'barricade', x: -13, y: 0.75, z: 12, w: 3.6, h: 1.5, d: 0.8 },
  { id: 'bar_mid_se', type: 'barricade', x: 13, y: 0.75, z: 12, w: 3.6, h: 1.5, d: 0.8 },

  // --- Wooden Crates (Clusters for tactical peeking) ---
  { id: 'crate_1', type: 'crate', x: -6, y: 0.65, z: -15, w: 1.3, h: 1.3, d: 1.3 },
  { id: 'crate_2', type: 'crate', x: -4.6, y: 0.65, z: -15.3, w: 1.3, h: 1.3, d: 1.3 },
  { id: 'crate_3', type: 'crate', x: 6, y: 0.65, z: -15, w: 1.3, h: 1.3, d: 1.3 },
  { id: 'crate_4', type: 'crate', x: 4.6, y: 0.65, z: -15.3, w: 1.3, h: 1.3, d: 1.3 },

  { id: 'crate_5', type: 'crate', x: -6, y: 0.65, z: 15, w: 1.3, h: 1.3, d: 1.3 },
  { id: 'crate_6', type: 'crate', x: -4.6, y: 0.65, z: 15.3, w: 1.3, h: 1.3, d: 1.3 },
  { id: 'crate_7', type: 'crate', x: 6, y: 0.65, z: 15, w: 1.3, h: 1.3, d: 1.3 },
  { id: 'crate_8', type: 'crate', x: 4.6, y: 0.65, z: 15.3, w: 1.3, h: 1.3, d: 1.3 },

  { id: 'crate_w_1', type: 'crate', x: -19, y: 0.65, z: 0, w: 1.5, h: 1.3, d: 1.5 },
  { id: 'crate_e_1', type: 'crate', x: 19, y: 0.65, z: 0, w: 1.5, h: 1.3, d: 1.5 },

  // --- Large Rocks ---
  { id: 'rock_1', type: 'rock', x: -15, y: 1.2, z: -3, w: 2.8, h: 2.4, d: 2.6 },
  { id: 'rock_2', type: 'rock', x: 15, y: 1.2, z: 3, w: 2.8, h: 2.4, d: 2.6 },
  { id: 'rock_3', type: 'rock', x: -30, y: 1.4, z: 0, w: 3.4, h: 2.8, d: 3.2 },
  { id: 'rock_4', type: 'rock', x: 30, y: 1.4, z: 0, w: 3.4, h: 2.8, d: 3.2 },
  { id: 'rock_5', type: 'rock', x: -17, y: 1.1, z: -28, w: 2.6, h: 2.2, d: 2.4 },
  { id: 'rock_6', type: 'rock', x: 17, y: 1.1, z: 28, w: 2.6, h: 2.2, d: 2.4 },
  { id: 'rock_7', type: 'rock', x: 17, y: 1.1, z: -28, w: 2.6, h: 2.2, d: 2.4 },
  { id: 'rock_8', type: 'rock', x: -17, y: 1.1, z: 28, w: 2.6, h: 2.2, d: 2.4 },

  // --- Snow-covered Pine Trees (trunk collision + visual canopy) ---
  { id: 'tree_1', type: 'pine_tree', x: -31, y: 2.5, z: -24, w: 1.2, h: 5.0, d: 1.2 },
  { id: 'tree_2', type: 'pine_tree', x: -33, y: 2.5, z: -12, w: 1.2, h: 5.0, d: 1.2 },
  { id: 'tree_3', type: 'pine_tree', x: -33, y: 2.5, z: 12, w: 1.2, h: 5.0, d: 1.2 },
  { id: 'tree_4', type: 'pine_tree', x: -31, y: 2.5, z: 24, w: 1.2, h: 5.0, d: 1.2 },
  { id: 'tree_5', type: 'pine_tree', x: 31, y: 2.5, z: -24, w: 1.2, h: 5.0, d: 1.2 },
  { id: 'tree_6', type: 'pine_tree', x: 33, y: 2.5, z: -12, w: 1.2, h: 5.0, d: 1.2 },
  { id: 'tree_7', type: 'pine_tree', x: 33, y: 2.5, z: 12, w: 1.2, h: 5.0, d: 1.2 },
  { id: 'tree_8', type: 'pine_tree', x: 31, y: 2.5, z: 24, w: 1.2, h: 5.0, d: 1.2 },
  { id: 'tree_9', type: 'pine_tree', x: -16, y: 2.5, z: 4, w: 1.1, h: 5.0, d: 1.1 },
  { id: 'tree_10', type: 'pine_tree', x: 16, y: 2.5, z: -4, w: 1.1, h: 5.0, d: 1.1 },
  { id: 'tree_11', type: 'pine_tree', x: -9, y: 2.5, z: -30, w: 1.1, h: 5.0, d: 1.1 },
  { id: 'tree_12', type: 'pine_tree', x: 9, y: 2.5, z: 30, w: 1.1, h: 5.0, d: 1.1 },
];
