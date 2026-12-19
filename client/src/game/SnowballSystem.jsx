import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { WEAPON_CONFIG, ARENA_CONFIG } from '@shared/constants.js';
import { MAP_OBSTACLES } from '@shared/mapData.js';
import { getToonGradient, ANIME_OUTLINE_COLOR } from './toonMaterial.js';

function ImpactBurst({ position, color = '#ffffff' }) {
  const groupRef = useRef();
  const particles = useMemo(() => {
    return Array.from({ length: 12 }, () => ({
      vx: (Math.random() - 0.5) * 6,
      vy: Math.random() * 4 + 1.5,
      vz: (Math.random() - 0.5) * 6,
      size: 0.06 + Math.random() * 0.08,
    }));
  }, []);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.children.forEach((child, i) => {
      const p = particles[i];
      child.position.x += p.vx * delta;
      child.position.y += p.vy * delta;
      child.position.z += p.vz * delta;
      p.vy -= 12 * delta;
      child.scale.multiplyScalar(Math.max(0.01, 1 - delta * 2.8));
    });
  });

  return (
    <group ref={groupRef} position={[position.x, position.y, position.z]}>
      {particles.map((p, i) => (
        <mesh key={i}>
          <sphereGeometry args={[p.size, 6, 6]} />
          <meshBasicMaterial color={color} />
        </mesh>
      ))}
    </group>
  );
}

function checkObstacleHit(x, y, z) {
  if (y <= 0.12) return true;
  if (Math.abs(x) > ARENA_CONFIG.HALF_SIZE || Math.abs(z) > ARENA_CONFIG.HALF_SIZE) {
    return true;
  }
  for (const obs of MAP_OBSTACLES) {
    const hw = obs.w / 2 + 0.12;
    const hh = obs.h / 2 + 0.12;
    const hd = obs.d / 2 + 0.12;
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

export default function SnowballSystem({ projectilesRef, impacts, onAddImpact }) {
  const meshMapRef = useRef({});
  const toonGradient = useMemo(() => getToonGradient(), []);

  useFrame((_, delta) => {
    const list = projectilesRef.current;
    const now = performance.now();

    for (let i = list.length - 1; i >= 0; i--) {
      const sb = list[i];
      if (now - sb.createdAt > WEAPON_CONFIG.SNOWBALL_MAX_LIFETIME_MS) {
        list.splice(i, 1);
        continue;
      }

      // Advance parabolic trajectory
      sb.vy -= WEAPON_CONFIG.SNOWBALL_GRAVITY * delta;
      sb.x += sb.vx * delta;
      sb.y += sb.vy * delta;
      sb.z += sb.vz * delta;

      const mesh = meshMapRef.current[sb.id];
      if (mesh) {
        mesh.position.set(sb.x, sb.y, sb.z);
      }

      if (checkObstacleHit(sb.x, sb.y, sb.z)) {
        onAddImpact?.({ x: sb.x, y: Math.max(0.15, sb.y), z: sb.z }, '#e0f2fe');
        list.splice(i, 1);
      }
    }
  });

  return (
    <group>
      {projectilesRef.current.map((sb) => (
        <group
          key={sb.id}
          ref={(el) => {
            if (el) meshMapRef.current[sb.id] = el;
            else delete meshMapRef.current[sb.id];
          }}
          position={[sb.x, sb.y, sb.z]}
        >
          <mesh>
            <sphereGeometry args={[WEAPON_CONFIG.SNOWBALL_RADIUS, 8, 8]} />
            <meshToonMaterial
              color={sb.team === 'blue' ? '#e0f2fe' : '#ffe4e6'}
              emissive={sb.team === 'blue' ? '#38bdf8' : '#fb7185'}
              emissiveIntensity={0.45}
              gradientMap={toonGradient}
            />
          </mesh>
          <mesh scale={1.18}>
            <sphereGeometry args={[WEAPON_CONFIG.SNOWBALL_RADIUS, 8, 8]} />
            <meshBasicMaterial color={ANIME_OUTLINE_COLOR} side={THREE.BackSide} />
          </mesh>
        </group>
      ))}

      {impacts.map((imp) => (
        <ImpactBurst key={imp.id} position={imp.position} color={imp.color} />
      ))}
    </group>
  );
}
