import React, { useMemo } from 'react';
import { RigidBody, CuboidCollider } from '@react-three/rapier';
import {
  MAP_OBSTACLES,
  FROZEN_PONDS,
  SNOW_HILLS,
  TEAM_SPAWNS,
} from '@shared/mapData.js';
import { ARENA_CONFIG } from '@shared/constants.js';
import { getPBRTextures } from './pbrTextures.js';
import AnimeScenery from './AnimeScenery.jsx';

function SnowPineTree({ x, z, tex }) {
  return (
    <group position={[x, 0, z]}>
      {/* Ridged bark trunk */}
      <mesh position={[0, 1.35, 0]}>
        <cylinderGeometry args={[0.26, 0.42, 2.7, 9]} />
        <meshStandardMaterial
          map={tex.barkMap}
          bumpMap={tex.barkBump}
          bumpScale={0.08}
          roughness={0.95}
        />
      </mesh>
      {/* Natural snow mound around tree base */}
      <mesh position={[0, 0.08, 0]} scale={[1.3, 0.24, 1.3]}>
        <sphereGeometry args={[1, 10, 6]} />
        <meshStandardMaterial color="#e8eef4" roughness={0.92} />
      </mesh>
      {/* 4 layered evergreen spruce tiers with frosted snow caps */}
      {[
        { cy: 2.35, r: 2.15, h: 2.0, col: '#1a3829', rot: 0.1 },
        { cy: 3.45, r: 1.78, h: 1.85, col: '#1f4230', rot: 0.5 },
        { cy: 4.45, r: 1.35, h: 1.65, col: '#244d38', rot: 0.9 },
        { cy: 5.3, r: 0.9, h: 1.4, col: '#2b5941', rot: 1.4 },
      ].map((tier, idx) => (
        <group key={idx} rotation={[0, tier.rot, 0]}>
          <mesh position={[0, tier.cy, 0]}>
            <coneGeometry args={[tier.r, tier.h, 9]} />
            <meshStandardMaterial color={tier.col} roughness={0.9} />
          </mesh>
          <mesh position={[0, tier.cy + 0.16, 0]}>
            <coneGeometry args={[tier.r * 0.86, tier.h * 0.62, 9]} />
            <meshStandardMaterial color="#edf3f8" roughness={0.85} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function WoodenCabin({ x, z, w, h, d, tex }) {
  const winSide = x < 0 ? w / 2 + 0.02 : -w / 2 - 0.02;
  const winRot = x < 0 ? Math.PI / 2 : -Math.PI / 2;

  return (
    <group position={[x, 0, z]}>
      {/* Stone foundation plinth */}
      <mesh position={[0, 0.25, 0]}>
        <boxGeometry args={[w + 0.28, 0.5, d + 0.28]} />
        <meshStandardMaterial
          map={tex.rockMap}
          bumpMap={tex.rockBump}
          bumpScale={0.08}
          roughness={0.92}
        />
      </mesh>
      {/* Main weathered horizontal log cabin body */}
      <mesh position={[0, h / 2 + 0.15, 0]}>
        <boxGeometry args={[w, h - 0.3, d]} />
        <meshStandardMaterial
          map={tex.logMap}
          bumpMap={tex.logBump}
          bumpScale={0.12}
          roughness={0.88}
        />
      </mesh>
      {/* Corner log posts */}
      {[
        [-w / 2, -d / 2],
        [w / 2, -d / 2],
        [-w / 2, d / 2],
        [w / 2, d / 2],
      ].map(([cx, cz], i) => (
        <mesh key={i} position={[cx, h / 2 + 0.15, cz]}>
          <cylinderGeometry args={[0.24, 0.26, h - 0.2, 8]} />
          <meshStandardMaterial
            map={tex.barkMap}
            bumpMap={tex.barkBump}
            bumpScale={0.06}
            roughness={0.9}
          />
        </mesh>
      ))}
      {/* Overhanging shingled pitched roof */}
      <mesh position={[0, h + 0.9, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[Math.max(w, d) * 0.84, 2.3, 4]} />
        <meshStandardMaterial
          map={tex.roofMap}
          bumpMap={tex.roofBump}
          bumpScale={0.09}
          roughness={0.82}
        />
      </mesh>
      {/* Thick natural snow blanket on roof */}
      <mesh position={[0, h + 1.04, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[Math.max(w, d) * 0.78, 2.08, 4]} />
        <meshStandardMaterial
          map={tex.snowballMap}
          bumpMap={tex.snowBump}
          bumpScale={0.04}
          color="#eff5fa"
          roughness={0.86}
        />
      </mesh>
      {/* Stone chimney with snow rim */}
      <group position={[w * 0.26, h + 1.35, -d * 0.2]}>
        <mesh>
          <boxGeometry args={[0.72, 1.8, 0.72]} />
          <meshStandardMaterial
            map={tex.rockMap}
            bumpMap={tex.rockBump}
            bumpScale={0.08}
            roughness={0.94}
          />
        </mesh>
        <mesh position={[0, 0.92, 0]}>
          <boxGeometry args={[0.84, 0.14, 0.84]} />
          <meshStandardMaterial color="#eef4f9" roughness={0.88} />
        </mesh>
      </group>
      {/* Timber door + brass handle */}
      <group position={[winSide, 1.25, d * 0.24]} rotation={[0, winRot, 0]}>
        <mesh>
          <boxGeometry args={[1.05, 1.95, 0.12]} />
          <meshStandardMaterial color="#3c2618" roughness={0.86} />
        </mesh>
        <mesh position={[0, 0, 0.04]}>
          <boxGeometry args={[0.86, 1.78, 0.08]} />
          <meshStandardMaterial
            map={tex.plankMap}
            bumpMap={tex.plankBump}
            bumpScale={0.04}
            color="#5c3b24"
            roughness={0.85}
          />
        </mesh>
        <mesh position={[0.28, -0.05, 0.11]}>
          <sphereGeometry args={[0.06, 8, 8]} />
          <meshStandardMaterial color="#c9a24b" metalness={0.82} roughness={0.28} />
        </mesh>
      </group>
      {/* Mullioned warm glowing cabin window */}
      <group position={[winSide, 2.1, -d * 0.18]} rotation={[0, winRot, 0]}>
        <mesh>
          <boxGeometry args={[1.28, 1.08, 0.12]} />
          <meshStandardMaterial color="#3b2619" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0, 0.04]}>
          <planeGeometry args={[1.04, 0.84]} />
          <meshStandardMaterial
            color="#ffe4a8"
            emissive="#f59e0b"
            emissiveIntensity={0.85}
            roughness={0.2}
          />
        </mesh>
        <mesh position={[0, 0, 0.06]}>
          <boxGeometry args={[1.06, 0.06, 0.04]} />
          <meshStandardMaterial color="#3b2619" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0, 0.06]}>
          <boxGeometry args={[0.06, 0.86, 0.04]} />
          <meshStandardMaterial color="#3b2619" roughness={0.88} />
        </mesh>
      </group>
    </group>
  );
}

function IceBlock({ x, y, z, w, h, d, tex }) {
  return (
    <group position={[x, y, z]}>
      {/* Main glacial translucent ice block (no expensive transmission pass!) */}
      <mesh>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial
          map={tex.iceMap}
          bumpMap={tex.iceBump}
          bumpScale={0.12}
          color="#a8d8f0"
          roughness={0.14}
          metalness={0.1}
          transparent
          opacity={0.88}
        />
      </mesh>
      {/* Frosted snow crust on top */}
      <mesh position={[0, h / 2 + 0.03, 0]}>
        <boxGeometry args={[w * 0.96, 0.08, d * 0.96]} />
        <meshStandardMaterial color="#e9f2f8" roughness={0.86} />
      </mesh>
      {/* Subtle ground snow drift */}
      <mesh position={[0, -h / 2 + 0.06, 0]}>
        <boxGeometry args={[w + 0.25, 0.14, d + 0.25]} />
        <meshStandardMaterial color="#e4edf5" roughness={0.92} />
      </mesh>
    </group>
  );
}

function WoodenBarricade({ x, y, z, w, h, d, tex }) {
  return (
    <group position={[x, y, z]}>
      {/* Planked timber barrier */}
      <mesh>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial
          map={tex.plankMap}
          bumpMap={tex.plankBump}
          bumpScale={0.1}
          roughness={0.88}
        />
      </mesh>
      {/* Iron reinforcement bands */}
      <mesh position={[0, -h * 0.22, 0]}>
        <boxGeometry args={[w + 0.04, 0.1, d + 0.04]} />
        <meshStandardMaterial color="#383e47" metalness={0.7} roughness={0.42} />
      </mesh>
      <mesh position={[0, h * 0.25, 0]}>
        <boxGeometry args={[w + 0.04, 0.1, d + 0.04]} />
        <meshStandardMaterial color="#383e47" metalness={0.7} roughness={0.42} />
      </mesh>
      {/* End support timber posts */}
      {[-w * 0.44, w * 0.44].map((px, i) => (
        <mesh key={i} position={[px, 0.06, 0]}>
          <boxGeometry args={[0.24, h + 0.18, d + 0.14]} />
          <meshStandardMaterial color="#4a311f" roughness={0.9} />
        </mesh>
      ))}
      {/* Natural snow drift on top */}
      <mesh position={[0, h / 2 + 0.07, 0]}>
        <boxGeometry args={[w * 0.94, 0.14, d * 0.96]} />
        <meshStandardMaterial color="#edf4f9" roughness={0.9} />
      </mesh>
    </group>
  );
}

function WoodenCrate({ x, y, z, w, h, d, tex }) {
  return (
    <group position={[x, y, z]}>
      {/* Inner recessed crate core */}
      <mesh>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial
          map={tex.plankMap}
          bumpMap={tex.plankBump}
          bumpScale={0.09}
          roughness={0.85}
        />
      </mesh>
      {/* Corner dark wood trim framing */}
      <mesh position={[0, h / 2 - 0.06, 0]}>
        <boxGeometry args={[w + 0.06, 0.12, d + 0.06]} />
        <meshStandardMaterial color="#593a22" roughness={0.88} />
      </mesh>
      <mesh position={[0, -h / 2 + 0.06, 0]}>
        <boxGeometry args={[w + 0.06, 0.12, d + 0.06]} />
        <meshStandardMaterial color="#593a22" roughness={0.88} />
      </mesh>
      {/* Light snow dusting on top */}
      <mesh position={[0, h / 2 + 0.04, 0]}>
        <boxGeometry args={[w * 0.92, 0.09, d * 0.92]} />
        <meshStandardMaterial color="#ecf3f8" roughness={0.9} />
      </mesh>
    </group>
  );
}

function LargeRock({ x, y, z, w, h, d, tex }) {
  return (
    <group position={[x, y * 0.72, z]}>
      <mesh scale={[w * 0.56, h * 0.56, d * 0.56]}>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial
          map={tex.rockMap}
          bumpMap={tex.rockBump}
          bumpScale={0.14}
          roughness={0.93}
          metalness={0.04}
        />
      </mesh>
      {/* Snow cap seated on upper ridge */}
      <mesh position={[0, h * 0.34, 0]} scale={[w * 0.4, h * 0.17, d * 0.4]}>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#edf4f9" roughness={0.9} />
      </mesh>
    </group>
  );
}

function WinterArena() {
  const half = ARENA_CONFIG.HALF_SIZE;
  const wallH = ARENA_CONFIG.WALL_HEIGHT;
  const wallT = ARENA_CONFIG.WALL_THICKNESS;
  const tex = useMemo(() => getPBRTextures(), []);

  return (
    <group>
      {/* Realistic wind-blown snow ground */}
      <RigidBody type="fixed" friction={1.0} restitution={0}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[240, 240]} />
          <meshStandardMaterial
            map={tex.snowMap}
            bumpMap={tex.snowBump}
            bumpScale={0.08}
            roughness={0.9}
            metalness={0.02}
          />
        </mesh>
        <CuboidCollider args={[120, 0.5, 120]} position={[0, -0.5, 0]} />
      </RigidBody>

      {/* Frozen sapphire ice ponds with natural snow-bank rim */}
      {FROZEN_PONDS.map((pond) => (
        <group key={pond.id} position={[pond.x, 0.02, pond.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[pond.radius, 28]} />
            <meshStandardMaterial
              map={tex.pondIceMap}
              bumpMap={tex.iceBump}
              bumpScale={0.05}
              color="#7ec4e6"
              roughness={0.14}
              metalness={0.14}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
            <ringGeometry args={[pond.radius - 0.45, pond.radius + 0.3, 28]} />
            <meshStandardMaterial color="#dce8f2" roughness={0.92} transparent opacity={0.8} />
          </mesh>
        </group>
      ))}

      {/* Gentle natural snow drifts */}
      {SNOW_HILLS.map((hill) => (
        <mesh
          key={hill.id}
          position={[hill.x, -hill.height * 0.36, hill.z]}
          scale={[hill.radius, hill.height, hill.radius]}
        >
          <sphereGeometry args={[1, 16, 10]} />
          <meshStandardMaterial
            map={tex.snowballMap}
            bumpMap={tex.snowBump}
            bumpScale={0.05}
            color="#e9f1f8"
            roughness={0.9}
          />
        </mesh>
      ))}

      {/* Team spawn pads */}
      {TEAM_SPAWNS.blue.map((sp, i) => (
        <mesh key={`b_${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[sp.x, 0.03, sp.z]}>
          <ringGeometry args={[0.9, 1.2, 24]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.45} />
        </mesh>
      ))}
      {TEAM_SPAWNS.red.map((sp, i) => (
        <mesh key={`r_${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[sp.x, 0.03, sp.z]}>
          <ringGeometry args={[0.9, 1.2, 24]} />
          <meshBasicMaterial color="#f87171" transparent opacity={0.45} />
        </mesh>
      ))}

      {/* Solid obstacles with Rapier colliders */}
      {MAP_OBSTACLES.map((obs) => (
        <RigidBody key={obs.id} type="fixed" colliders={false}>
          <CuboidCollider
            args={[obs.w / 2, obs.h / 2, obs.d / 2]}
            position={[obs.x, obs.y, obs.z]}
          />
          {obs.type === 'cabin' && <WoodenCabin {...obs} tex={tex} />}
          {obs.type === 'ice_block' && <IceBlock {...obs} tex={tex} />}
          {obs.type === 'barricade' && <WoodenBarricade {...obs} tex={tex} />}
          {obs.type === 'crate' && <WoodenCrate {...obs} tex={tex} />}
          {obs.type === 'rock' && <LargeRock {...obs} tex={tex} />}
          {obs.type === 'pine_tree' && <SnowPineTree {...obs} tex={tex} />}
        </RigidBody>
      ))}

      {/* Realistic stone & snow-topped perimeter walls */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[half + wallT, wallH, wallT / 2]} position={[0, wallH / 2, -half - wallT / 2]} />
        <CuboidCollider args={[half + wallT, wallH, wallT / 2]} position={[0, wallH / 2, half + wallT / 2]} />
        <CuboidCollider args={[wallT / 2, wallH, half + wallT]} position={[-half - wallT / 2, wallH / 2, 0]} />
        <CuboidCollider args={[wallT / 2, wallH, half + wallT]} position={[half + wallT / 2, wallH / 2, 0]} />

        {[
          { pos: [0, 1.05, -half - 0.5], size: [half * 2 + 2, 2.1, 1.1], cap: [half * 2 + 2.2, 0.28, 1.28] },
          { pos: [0, 1.05, half + 0.5], size: [half * 2 + 2, 2.1, 1.1], cap: [half * 2 + 2.2, 0.28, 1.28] },
          { pos: [-half - 0.5, 1.05, 0], size: [1.1, 2.1, half * 2 + 2], cap: [1.28, 0.28, half * 2 + 2.2] },
          { pos: [half + 0.5, 1.05, 0], size: [1.1, 2.1, half * 2 + 2], cap: [1.28, 0.28, half * 2 + 2.2] },
        ].map((wall, i) => (
          <group key={i} position={wall.pos}>
            <mesh>
              <boxGeometry args={wall.size} />
              <meshStandardMaterial
                map={tex.rockMap}
                bumpMap={tex.rockBump}
                bumpScale={0.12}
                color="#8c99a8"
                roughness={0.92}
              />
            </mesh>
            <mesh position={[0, 1.12, 0]}>
              <boxGeometry args={wall.cap} />
              <meshStandardMaterial
                map={tex.snowballMap}
                bumpMap={tex.snowBump}
                bumpScale={0.05}
                color="#edf4f9"
                roughness={0.9}
              />
            </mesh>
          </group>
        ))}
      </RigidBody>

      {/* Realistic mountain valley scenery beyond boundary */}
      <AnimeScenery tex={tex} />
    </group>
  );
}

export default React.memo(WinterArena);
