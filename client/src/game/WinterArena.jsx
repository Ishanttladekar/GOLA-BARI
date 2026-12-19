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
      <mesh position={[0, 1.35, 0]}>
        <cylinderGeometry args={[0.26, 0.42, 2.7, 7]} />
        <meshLambertMaterial map={tex.barkMap} />
      </mesh>
      <mesh position={[0, 0.08, 0]} scale={[1.3, 0.24, 1.3]}>
        <sphereGeometry args={[1, 8, 5]} />
        <meshLambertMaterial color="#e8eef4" />
      </mesh>
      {[
        { cy: 2.35, r: 2.15, h: 2.0, col: '#1a3829', rot: 0.1 },
        { cy: 3.5, r: 1.72, h: 1.85, col: '#204532', rot: 0.5 },
        { cy: 4.55, r: 1.25, h: 1.65, col: '#27543d', rot: 1.0 },
      ].map((tier, idx) => (
        <group key={idx} rotation={[0, tier.rot, 0]}>
          <mesh position={[0, tier.cy, 0]}>
            <coneGeometry args={[tier.r, tier.h, 7]} />
            <meshLambertMaterial color={tier.col} />
          </mesh>
          <mesh position={[0, tier.cy + 0.16, 0]}>
            <coneGeometry args={[tier.r * 0.85, tier.h * 0.6, 7]} />
            <meshLambertMaterial color="#edf3f8" />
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
        <meshLambertMaterial map={tex.rockMap} />
      </mesh>
      {/* Weathered horizontal log walls */}
      <mesh position={[0, h / 2 + 0.15, 0]}>
        <boxGeometry args={[w, h - 0.3, d]} />
        <meshLambertMaterial map={tex.logMap} />
      </mesh>
      {/* Corner log posts */}
      {[
        [-w / 2, -d / 2],
        [w / 2, -d / 2],
        [-w / 2, d / 2],
        [w / 2, d / 2],
      ].map(([cx, cz], i) => (
        <mesh key={i} position={[cx, h / 2 + 0.15, cz]}>
          <cylinderGeometry args={[0.24, 0.26, h - 0.2, 6]} />
          <meshLambertMaterial map={tex.barkMap} />
        </mesh>
      ))}
      {/* Overhanging shingled roof + snow blanket */}
      <mesh position={[0, h + 0.9, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[Math.max(w, d) * 0.84, 2.3, 4]} />
        <meshLambertMaterial map={tex.roofMap} />
      </mesh>
      <mesh position={[0, h + 1.04, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[Math.max(w, d) * 0.78, 2.08, 4]} />
        <meshLambertMaterial map={tex.snowballMap} color="#eff5fa" />
      </mesh>
      {/* Stone chimney */}
      <group position={[w * 0.26, h + 1.35, -d * 0.2]}>
        <mesh>
          <boxGeometry args={[0.72, 1.8, 0.72]} />
          <meshLambertMaterial map={tex.rockMap} />
        </mesh>
        <mesh position={[0, 0.92, 0]}>
          <boxGeometry args={[0.84, 0.14, 0.84]} />
          <meshLambertMaterial color="#eef4f9" />
        </mesh>
      </group>
      {/* Timber door + brass handle */}
      <group position={[winSide, 1.25, d * 0.24]} rotation={[0, winRot, 0]}>
        <mesh>
          <boxGeometry args={[1.05, 1.95, 0.12]} />
          <meshLambertMaterial color="#3c2618" />
        </mesh>
        <mesh position={[0, 0, 0.04]}>
          <boxGeometry args={[0.86, 1.78, 0.08]} />
          <meshLambertMaterial map={tex.plankMap} color="#5c3b24" />
        </mesh>
        <mesh position={[0.28, -0.05, 0.11]}>
          <sphereGeometry args={[0.06, 6, 6]} />
          <meshStandardMaterial color="#c9a24b" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
      {/* Mullioned warm glowing cabin window */}
      <group position={[winSide, 2.1, -d * 0.18]} rotation={[0, winRot, 0]}>
        <mesh>
          <boxGeometry args={[1.28, 1.08, 0.12]} />
          <meshLambertMaterial color="#3b2619" />
        </mesh>
        <mesh position={[0, 0, 0.04]}>
          <planeGeometry args={[1.04, 0.84]} />
          <meshBasicMaterial color="#ffd580" />
        </mesh>
        <mesh position={[0, 0, 0.06]}>
          <boxGeometry args={[1.06, 0.06, 0.04]} />
          <meshLambertMaterial color="#3b2619" />
        </mesh>
        <mesh position={[0, 0, 0.06]}>
          <boxGeometry args={[0.06, 0.86, 0.04]} />
          <meshLambertMaterial color="#3b2619" />
        </mesh>
      </group>
    </group>
  );
}

function IceBlock({ x, y, z, w, h, d, tex }) {
  return (
    <group position={[x, y, z]}>
      {/* Specular glacial ice block (fast — zero bumpMap / zero transmission pass!) */}
      <mesh>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial
          map={tex.iceMap}
          color="#a8d8f0"
          roughness={0.16}
          metalness={0.12}
          transparent
          opacity={0.88}
        />
      </mesh>
      <mesh position={[0, h / 2 + 0.03, 0]}>
        <boxGeometry args={[w * 0.96, 0.08, d * 0.96]} />
        <meshLambertMaterial color="#e9f2f8" />
      </mesh>
      <mesh position={[0, -h / 2 + 0.06, 0]}>
        <boxGeometry args={[w + 0.25, 0.14, d + 0.25]} />
        <meshLambertMaterial color="#e4edf5" />
      </mesh>
    </group>
  );
}

function WoodenBarricade({ x, y, z, w, h, d, tex }) {
  return (
    <group position={[x, y, z]}>
      <mesh>
        <boxGeometry args={[w, h, d]} />
        <meshLambertMaterial map={tex.plankMap} />
      </mesh>
      <mesh position={[0, h * 0.25, 0]}>
        <boxGeometry args={[w + 0.04, 0.1, d + 0.04]} />
        <meshLambertMaterial color="#383e47" />
      </mesh>
      {[-w * 0.44, w * 0.44].map((px, i) => (
        <mesh key={i} position={[px, 0.06, 0]}>
          <boxGeometry args={[0.24, h + 0.18, d + 0.14]} />
          <meshLambertMaterial color="#4a311f" />
        </mesh>
      ))}
      <mesh position={[0, h / 2 + 0.07, 0]}>
        <boxGeometry args={[w * 0.94, 0.14, d * 0.96]} />
        <meshLambertMaterial color="#edf4f9" />
      </mesh>
    </group>
  );
}

function WoodenCrate({ x, y, z, w, h, d, tex }) {
  return (
    <group position={[x, y, z]}>
      <mesh>
        <boxGeometry args={[w, h, d]} />
        <meshLambertMaterial map={tex.plankMap} />
      </mesh>
      <mesh position={[0, h / 2 - 0.06, 0]}>
        <boxGeometry args={[w + 0.06, 0.12, d + 0.06]} />
        <meshLambertMaterial color="#593a22" />
      </mesh>
      <mesh position={[0, h / 2 + 0.04, 0]}>
        <boxGeometry args={[w * 0.92, 0.09, d * 0.92]} />
        <meshLambertMaterial color="#ecf3f8" />
      </mesh>
    </group>
  );
}

function LargeRock({ x, y, z, w, h, d, tex }) {
  return (
    <group position={[x, y * 0.72, z]}>
      <mesh scale={[w * 0.56, h * 0.56, d * 0.56]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshLambertMaterial map={tex.rockMap} />
      </mesh>
      <mesh position={[0, h * 0.34, 0]} scale={[w * 0.4, h * 0.17, d * 0.4]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshLambertMaterial color="#edf4f9" />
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
      {/* Realistic wind-blown snow ground (fast Lambert + color map) */}
      <RigidBody type="fixed" friction={1.0} restitution={0}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[240, 240]} />
          <meshLambertMaterial map={tex.snowMap} />
        </mesh>
        <CuboidCollider args={[120, 0.5, 120]} position={[0, -0.5, 0]} />
      </RigidBody>

      {/* Frozen sapphire ice ponds */}
      {FROZEN_PONDS.map((pond) => (
        <group key={pond.id} position={[pond.x, 0.02, pond.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[pond.radius, 22]} />
            <meshStandardMaterial
              map={tex.pondIceMap}
              color="#7ec4e6"
              roughness={0.14}
              metalness={0.15}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
            <ringGeometry args={[pond.radius - 0.45, pond.radius + 0.3, 22]} />
            <meshLambertMaterial color="#dce8f2" transparent opacity={0.8} />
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
          <sphereGeometry args={[1, 12, 8]} />
          <meshLambertMaterial map={tex.snowballMap} color="#e9f1f8" />
        </mesh>
      ))}

      {/* Team spawn pads */}
      {TEAM_SPAWNS.blue.map((sp, i) => (
        <mesh key={`b_${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[sp.x, 0.03, sp.z]}>
          <ringGeometry args={[0.9, 1.2, 20]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.45} />
        </mesh>
      ))}
      {TEAM_SPAWNS.red.map((sp, i) => (
        <mesh key={`r_${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[sp.x, 0.03, sp.z]}>
          <ringGeometry args={[0.9, 1.2, 20]} />
          <meshBasicMaterial color="#f87171" transparent opacity={0.45} />
        </mesh>
      ))}

      {/* Solid obstacles */}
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

      {/* Stone & snow-topped perimeter walls */}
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
              <meshLambertMaterial map={tex.rockMap} color="#9aa7b5" />
            </mesh>
            <mesh position={[0, 1.12, 0]}>
              <boxGeometry args={wall.cap} />
              <meshLambertMaterial map={tex.snowballMap} color="#edf4f9" />
            </mesh>
          </group>
        ))}
      </RigidBody>

      {/* Lightweight realistic mountain valley scenery */}
      <AnimeScenery tex={tex} />
    </group>
  );
}

export default React.memo(WinterArena);
