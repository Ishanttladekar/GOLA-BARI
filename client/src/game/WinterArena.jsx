import React, { useMemo } from 'react';
import { RigidBody, CuboidCollider } from '@react-three/rapier';
import {
  MAP_OBSTACLES,
  FROZEN_PONDS,
  SNOW_HILLS,
  TEAM_SPAWNS,
} from '@shared/mapData.js';
import { ARENA_CONFIG } from '@shared/constants.js';

function SnowPineTree({ x, y, z }) {
  return (
    <group position={[x, 0, z]}>
      {/* Trunk */}
      <mesh position={[0, 1.3, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.32, 0.45, 2.6, 8]} />
        <meshStandardMaterial color="#5c3a21" roughness={0.9} />
      </mesh>
      {/* Foliage tiers + snow caps */}
      {[
        { cy: 2.8, r: 2.1, h: 2.4 },
        { cy: 4.1, r: 1.65, h: 2.1 },
        { cy: 5.2, r: 1.1, h: 1.7 },
      ].map((tier, idx) => (
        <group key={idx}>
          <mesh position={[0, tier.cy, 0]} castShadow receiveShadow>
            <coneGeometry args={[tier.r, tier.h, 8]} />
            <meshStandardMaterial color="#1b4d3e" roughness={0.85} />
          </mesh>
          <mesh position={[0, tier.cy + 0.18, 0]} castShadow>
            <coneGeometry args={[tier.r * 0.84, tier.h * 0.65, 8]} />
            <meshStandardMaterial color="#eef6ff" roughness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function WoodenCabin({ x, y, z, w, h, d }) {
  return (
    <group position={[x, 0, z]}>
      {/* Main cabin body */}
      <mesh position={[0, h / 2 - 0.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h - 0.6, d]} />
        <meshStandardMaterial color="#7c4a2d" roughness={0.85} />
      </mesh>
      {/* Log trim */}
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[w + 0.2, 0.7, d + 0.2]} />
        <meshStandardMaterial color="#4e2e1b" roughness={0.9} />
      </mesh>
      {/* Pitched snow roof */}
      <mesh position={[0, h + 0.45, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
        <coneGeometry args={[Math.max(w, d) * 0.78, 2.2, 4]} />
        <meshStandardMaterial color="#f0f7ff" roughness={0.45} />
      </mesh>
      {/* Warm glowing window */}
      <mesh position={[x < 0 ? w / 2 + 0.02 : -w / 2 - 0.02, 2.0, 0]}>
        <boxGeometry args={[0.08, 1.0, 1.2]} />
        <meshStandardMaterial
          color="#ffd27d"
          emissive="#ffaa33"
          emissiveIntensity={1.2}
        />
      </mesh>
    </group>
  );
}

function IceBlock({ x, y, z, w, h, d }) {
  return (
    <mesh position={[x, y, z]} castShadow receiveShadow>
      <boxGeometry args={[w, h, d]} />
      <meshPhysicalMaterial
        color="#a5e3ff"
        roughness={0.15}
        metalness={0.05}
        transmission={0.35}
        transparent
        opacity={0.88}
      />
    </mesh>
  );
}

function WoodenBarricade({ x, y, z, w, h, d }) {
  return (
    <group position={[x, y, z]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color="#8b5a2b" roughness={0.85} />
      </mesh>
      {/* Snow cap on top */}
      <mesh position={[0, h / 2 + 0.06, 0]} receiveShadow>
        <boxGeometry args={[w * 0.96, 0.14, d * 0.96]} />
        <meshStandardMaterial color="#f2f8ff" roughness={0.5} />
      </mesh>
    </group>
  );
}

function WoodenCrate({ x, y, z, w, h, d }) {
  return (
    <group position={[x, y, z]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color="#a66e38" roughness={0.8} />
      </mesh>
      <mesh position={[0, h / 2 + 0.04, 0]} receiveShadow>
        <boxGeometry args={[w * 0.9, 0.1, d * 0.9]} />
        <meshStandardMaterial color="#f0f7ff" roughness={0.5} />
      </mesh>
    </group>
  );
}

function LargeRock({ x, y, z, w, h, d }) {
  return (
    <group position={[x, y * 0.75, z]}>
      <mesh castShadow receiveShadow scale={[w * 0.55, h * 0.55, d * 0.55]}>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#64748b" roughness={0.92} flatShading />
      </mesh>
      <mesh position={[0, h * 0.35, 0]} scale={[w * 0.38, h * 0.16, d * 0.38]}>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.6} flatShading />
      </mesh>
    </group>
  );
}

function DistantMountains() {
  const peaks = useMemo(() => {
    const arr = [];
    const count = 24;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const dist = 85 + (i % 3) * 14;
      const height = 28 + (i % 4) * 11;
      const radius = 18 + (i % 3) * 6;
      arr.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        height,
        radius,
        rot: angle,
      });
    }
    return arr;
  }, []);

  return (
    <group>
      {peaks.map((p, idx) => (
        <group key={idx} position={[p.x, p.height / 2 - 1, p.z]} rotation={[0, p.rot, 0]}>
          <mesh>
            <coneGeometry args={[p.radius, p.height, 6]} />
            <meshStandardMaterial color="#475569" roughness={0.95} flatShading />
          </mesh>
          <mesh position={[0, p.height * 0.22, 0]}>
            <coneGeometry args={[p.radius * 0.58, p.height * 0.56, 6]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.65} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export default function WinterArena() {
  const half = ARENA_CONFIG.HALF_SIZE;
  const wallH = ARENA_CONFIG.WALL_HEIGHT;
  const wallT = ARENA_CONFIG.WALL_THICKNESS;

  return (
    <group>
      {/* Snow-covered ground */}
      <RigidBody type="fixed" friction={1.0} restitution={0}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <planeGeometry args={[220, 220]} />
          <meshStandardMaterial color="#e6f1fc" roughness={0.82} />
        </mesh>
        <CuboidCollider args={[110, 0.5, 110]} position={[0, -0.5, 0]} />
      </RigidBody>

      {/* Frozen water areas */}
      {FROZEN_PONDS.map((pond) => (
        <mesh
          key={pond.id}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[pond.x, 0.02, pond.z]}
          receiveShadow
        >
          <circleGeometry args={[pond.radius, 32]} />
          <meshStandardMaterial
            color="#7dd3fc"
            roughness={0.12}
            metalness={0.18}
          />
        </mesh>
      ))}

      {/* Small snow hills (gentle visual + walkable) */}
      {SNOW_HILLS.map((hill) => (
        <mesh
          key={hill.id}
          position={[hill.x, -hill.height * 0.35, hill.z]}
          scale={[hill.radius, hill.height, hill.radius]}
          receiveShadow
        >
          <sphereGeometry args={[1, 20, 12]} />
          <meshStandardMaterial color="#eef6ff" roughness={0.75} />
        </mesh>
      ))}

      {/* Team spawn pads (subtle glowing team markers) */}
      {TEAM_SPAWNS.blue.map((sp, i) => (
        <mesh key={`b_${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[sp.x, 0.03, sp.z]}>
          <ringGeometry args={[0.9, 1.25, 24]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.55} />
        </mesh>
      ))}
      {TEAM_SPAWNS.red.map((sp, i) => (
        <mesh key={`r_${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[sp.x, 0.03, sp.z]}>
          <ringGeometry args={[0.9, 1.25, 24]} />
          <meshBasicMaterial color="#f87171" transparent opacity={0.55} />
        </mesh>
      ))}

      {/* Solid obstacles with Rapier colliders */}
      {MAP_OBSTACLES.map((obs) => (
        <RigidBody key={obs.id} type="fixed" colliders={false}>
          <CuboidCollider
            args={[obs.w / 2, obs.h / 2, obs.d / 2]}
            position={[obs.x, obs.y, obs.z]}
          />
          {obs.type === 'cabin' && <WoodenCabin {...obs} />}
          {obs.type === 'ice_block' && <IceBlock {...obs} />}
          {obs.type === 'barricade' && <WoodenBarricade {...obs} />}
          {obs.type === 'crate' && <WoodenCrate {...obs} />}
          {obs.type === 'rock' && <LargeRock {...obs} />}
          {obs.type === 'pine_tree' && <SnowPineTree {...obs} />}
        </RigidBody>
      ))}

      {/* Arena perimeter walls (visible low snow/ice barrier + invisible high collider) */}
      <RigidBody type="fixed" colliders={false}>
        {/* North, South, West, East */}
        <CuboidCollider args={[half + wallT, wallH, wallT / 2]} position={[0, wallH / 2, -half - wallT / 2]} />
        <CuboidCollider args={[half + wallT, wallH, wallT / 2]} position={[0, wallH / 2, half + wallT / 2]} />
        <CuboidCollider args={[wallT / 2, wallH, half + wallT]} position={[-half - wallT / 2, wallH / 2, 0]} />
        <CuboidCollider args={[wallT / 2, wallH, half + wallT]} position={[half + wallT / 2, wallH / 2, 0]} />

        {/* Visible icy boundary walls */}
        <mesh position={[0, 1.1, -half - 0.5]} receiveShadow castShadow>
          <boxGeometry args={[half * 2 + 2, 2.2, 1]} />
          <meshStandardMaterial color="#bae6fd" roughness={0.35} />
        </mesh>
        <mesh position={[0, 1.1, half + 0.5]} receiveShadow castShadow>
          <boxGeometry args={[half * 2 + 2, 2.2, 1]} />
          <meshStandardMaterial color="#bae6fd" roughness={0.35} />
        </mesh>
        <mesh position={[-half - 0.5, 1.1, 0]} receiveShadow castShadow>
          <boxGeometry args={[1, 2.2, half * 2 + 2]} />
          <meshStandardMaterial color="#bae6fd" roughness={0.35} />
        </mesh>
        <mesh position={[half + 0.5, 1.1, 0]} receiveShadow castShadow>
          <boxGeometry args={[1, 2.2, half * 2 + 2]} />
          <meshStandardMaterial color="#bae6fd" roughness={0.35} />
        </mesh>
      </RigidBody>

      {/* Background Snow Mountains */}
      <DistantMountains />
    </group>
  );
}
