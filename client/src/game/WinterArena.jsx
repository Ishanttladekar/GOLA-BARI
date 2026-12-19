import React, { useMemo } from 'react';
import * as THREE from 'three';
import { RigidBody, CuboidCollider } from '@react-three/rapier';
import {
  MAP_OBSTACLES,
  FROZEN_PONDS,
  SNOW_HILLS,
  TEAM_SPAWNS,
} from '@shared/mapData.js';
import { ARENA_CONFIG } from '@shared/constants.js';
import { getToonGradient, ANIME_OUTLINE_COLOR } from './toonMaterial.js';
import AnimeScenery from './AnimeScenery.jsx';

function SnowPineTree({ x, y, z, gradient }) {
  return (
    <group position={[x, 0, z]}>
      {/* Trunk */}
      <mesh position={[0, 1.3, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.32, 0.45, 2.6, 8]} />
        <meshToonMaterial color="#7c4a21" gradientMap={gradient} />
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
            <meshToonMaterial color="#1f6f54" gradientMap={gradient} />
          </mesh>
          <mesh position={[0, tier.cy, 0]} scale={[1.05, 1.04, 1.05]}>
            <coneGeometry args={[tier.r, tier.h, 8]} />
            <meshBasicMaterial color={ANIME_OUTLINE_COLOR} side={THREE.BackSide} />
          </mesh>
          <mesh position={[0, tier.cy + 0.18, 0]}>
            <coneGeometry args={[tier.r * 0.84, tier.h * 0.65, 8]} />
            <meshToonMaterial color="#f5fbff" gradientMap={gradient} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function WoodenCabin({ x, y, z, w, h, d, gradient }) {
  return (
    <group position={[x, 0, z]}>
      {/* Main cabin body */}
      <mesh position={[0, h / 2 - 0.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h - 0.6, d]} />
        <meshToonMaterial color="#9c5a34" gradientMap={gradient} />
      </mesh>
      <mesh position={[0, h / 2 - 0.3, 0]} scale={[1.03, 1.03, 1.03]}>
        <boxGeometry args={[w, h - 0.6, d]} />
        <meshBasicMaterial color={ANIME_OUTLINE_COLOR} side={THREE.BackSide} />
      </mesh>
      {/* Log trim */}
      <mesh position={[0, 0.35, 0]} receiveShadow>
        <boxGeometry args={[w + 0.2, 0.7, d + 0.2]} />
        <meshToonMaterial color="#5c341d" gradientMap={gradient} />
      </mesh>
      {/* Pitched snow roof */}
      <mesh position={[0, h + 0.45, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
        <coneGeometry args={[Math.max(w, d) * 0.78, 2.2, 4]} />
        <meshToonMaterial color="#f4f9ff" gradientMap={gradient} />
      </mesh>
      <mesh position={[0, h + 0.45, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1.04, 1.04, 1.04]}>
        <coneGeometry args={[Math.max(w, d) * 0.78, 2.2, 4]} />
        <meshBasicMaterial color={ANIME_OUTLINE_COLOR} side={THREE.BackSide} />
      </mesh>
      {/* Warm glowing window */}
      <mesh position={[x < 0 ? w / 2 + 0.02 : -w / 2 - 0.02, 2.0, 0]}>
        <boxGeometry args={[0.08, 1.0, 1.2]} />
        <meshBasicMaterial color="#ffd97d" />
      </mesh>
    </group>
  );
}

function IceBlock({ x, y, z, w, h, d, gradient }) {
  return (
    <group position={[x, y, z]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshToonMaterial
          color="#7dd3fc"
          gradientMap={gradient}
          transparent
          opacity={0.86}
        />
      </mesh>
      <mesh scale={[1.04, 1.04, 1.04]}>
        <boxGeometry args={[w, h, d]} />
        <meshBasicMaterial color="#0c4a6e" side={THREE.BackSide} />
      </mesh>
    </group>
  );
}

function WoodenBarricade({ x, y, z, w, h, d, gradient }) {
  return (
    <group position={[x, y, z]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshToonMaterial color="#a66936" gradientMap={gradient} />
      </mesh>
      <mesh scale={[1.03, 1.04, 1.05]}>
        <boxGeometry args={[w, h, d]} />
        <meshBasicMaterial color={ANIME_OUTLINE_COLOR} side={THREE.BackSide} />
      </mesh>
      {/* Snow cap on top */}
      <mesh position={[0, h / 2 + 0.06, 0]} receiveShadow>
        <boxGeometry args={[w * 0.96, 0.14, d * 0.96]} />
        <meshToonMaterial color="#f5fbff" gradientMap={gradient} />
      </mesh>
    </group>
  );
}

function WoodenCrate({ x, y, z, w, h, d, gradient }) {
  return (
    <group position={[x, y, z]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshToonMaterial color="#c48241" gradientMap={gradient} />
      </mesh>
      <mesh scale={[1.05, 1.05, 1.05]}>
        <boxGeometry args={[w, h, d]} />
        <meshBasicMaterial color={ANIME_OUTLINE_COLOR} side={THREE.BackSide} />
      </mesh>
      <mesh position={[0, h / 2 + 0.04, 0]} receiveShadow>
        <boxGeometry args={[w * 0.9, 0.1, d * 0.9]} />
        <meshToonMaterial color="#f5fbff" gradientMap={gradient} />
      </mesh>
    </group>
  );
}

function LargeRock({ x, y, z, w, h, d, gradient }) {
  return (
    <group position={[x, y * 0.75, z]}>
      <mesh castShadow receiveShadow scale={[w * 0.55, h * 0.55, d * 0.55]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshToonMaterial color="#7085a3" gradientMap={gradient} />
      </mesh>
      <mesh scale={[w * 0.58, h * 0.58, d * 0.58]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color={ANIME_OUTLINE_COLOR} side={THREE.BackSide} />
      </mesh>
      <mesh position={[0, h * 0.35, 0]} scale={[w * 0.38, h * 0.16, d * 0.38]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshToonMaterial color="#f8fbff" gradientMap={gradient} />
      </mesh>
    </group>
  );
}

function DistantMountains({ gradient }) {
  const peaks = useMemo(() => {
    const arr = [];
    const count = 20;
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
            <meshToonMaterial color="#6482a8" gradientMap={gradient} />
          </mesh>
          <mesh position={[0, p.height * 0.22, 0]}>
            <coneGeometry args={[p.radius * 0.58, p.height * 0.56, 6]} />
            <meshToonMaterial color="#f8fcff" gradientMap={gradient} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function WinterArena() {
  const half = ARENA_CONFIG.HALF_SIZE;
  const wallH = ARENA_CONFIG.WALL_HEIGHT;
  const wallT = ARENA_CONFIG.WALL_THICKNESS;
  const toonGradient = useMemo(() => getToonGradient(), []);

  return (
    <group>
      {/* Snow-covered ground */}
      <RigidBody type="fixed" friction={1.0} restitution={0}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <planeGeometry args={[220, 220]} />
          <meshToonMaterial color="#eef6ff" gradientMap={toonGradient} />
        </mesh>
        <CuboidCollider args={[110, 0.5, 110]} position={[0, -0.5, 0]} />
      </RigidBody>

      {/* Frozen water areas with crisp anime ice rim */}
      {FROZEN_PONDS.map((pond) => (
        <group key={pond.id} position={[pond.x, 0.02, pond.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[pond.radius, 28]} />
            <meshToonMaterial color="#5bc0f8" gradientMap={toonGradient} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
            <ringGeometry args={[pond.radius - 0.35, pond.radius + 0.15, 28]} />
            <meshBasicMaterial color="#e0f2fe" transparent opacity={0.85} />
          </mesh>
        </group>
      ))}

      {/* Small snow hills (gentle visual + walkable) */}
      {SNOW_HILLS.map((hill) => (
        <mesh
          key={hill.id}
          position={[hill.x, -hill.height * 0.35, hill.z]}
          scale={[hill.radius, hill.height, hill.radius]}
          receiveShadow
        >
          <sphereGeometry args={[1, 14, 10]} />
          <meshToonMaterial color="#f4f9ff" gradientMap={toonGradient} />
        </mesh>
      ))}

      {/* Team spawn pads (subtle glowing team markers) */}
      {TEAM_SPAWNS.blue.map((sp, i) => (
        <mesh key={`b_${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[sp.x, 0.03, sp.z]}>
          <ringGeometry args={[0.9, 1.25, 24]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.65} />
        </mesh>
      ))}
      {TEAM_SPAWNS.red.map((sp, i) => (
        <mesh key={`r_${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[sp.x, 0.03, sp.z]}>
          <ringGeometry args={[0.9, 1.25, 24]} />
          <meshBasicMaterial color="#fb7185" transparent opacity={0.65} />
        </mesh>
      ))}

      {/* Solid obstacles with Rapier colliders */}
      {MAP_OBSTACLES.map((obs) => (
        <RigidBody key={obs.id} type="fixed" colliders={false}>
          <CuboidCollider
            args={[obs.w / 2, obs.h / 2, obs.d / 2]}
            position={[obs.x, obs.y, obs.z]}
          />
          {obs.type === 'cabin' && <WoodenCabin {...obs} gradient={toonGradient} />}
          {obs.type === 'ice_block' && <IceBlock {...obs} gradient={toonGradient} />}
          {obs.type === 'barricade' && <WoodenBarricade {...obs} gradient={toonGradient} />}
          {obs.type === 'crate' && <WoodenCrate {...obs} gradient={toonGradient} />}
          {obs.type === 'rock' && <LargeRock {...obs} gradient={toonGradient} />}
          {obs.type === 'pine_tree' && <SnowPineTree {...obs} gradient={toonGradient} />}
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
        <mesh position={[0, 1.1, -half - 0.5]} receiveShadow>
          <boxGeometry args={[half * 2 + 2, 2.2, 1]} />
          <meshToonMaterial color="#bae6fd" gradientMap={toonGradient} />
        </mesh>
        <mesh position={[0, 1.1, half + 0.5]} receiveShadow>
          <boxGeometry args={[half * 2 + 2, 2.2, 1]} />
          <meshToonMaterial color="#bae6fd" gradientMap={toonGradient} />
        </mesh>
        <mesh position={[-half - 0.5, 1.1, 0]} receiveShadow>
          <boxGeometry args={[1, 2.2, half * 2 + 2]} />
          <meshToonMaterial color="#bae6fd" gradientMap={toonGradient} />
        </mesh>
        <mesh position={[half + 0.5, 1.1, 0]} receiveShadow>
          <boxGeometry args={[1, 2.2, half * 2 + 2]} />
          <meshToonMaterial color="#bae6fd" gradientMap={toonGradient} />
        </mesh>
      </RigidBody>

      {/* Beautiful Anime Scenery (Mt. Fuji, Sakura, Village, Rainbow, Clouds) */}
      <AnimeScenery gradient={toonGradient} />
    </group>
  );
}

export default React.memo(WinterArena);
