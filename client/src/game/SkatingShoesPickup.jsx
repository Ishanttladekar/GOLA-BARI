import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { getPBRTextures } from './pbrTextures.js';

export function SkatingShoesModel({ position }) {
  const groupRef = useRef();
  const tex = useMemo(() => getPBRTextures(), []);

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    groupRef.current.rotation.y = t * 1.8;
    groupRef.current.position.y = position.y + 0.45 + Math.sin(t * 3.2) * 0.14;
  });

  return (
    <group position={[position.x, 0, position.z]}>
      {/* Glowing frost pad on ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <ringGeometry args={[0.65, 0.95, 24]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.8} />
      </mesh>

      {/* Floating pair of skating shoes */}
      <group ref={groupRef} position={[0, position.y + 0.45, 0]}>
        {[-0.22, 0.22].map((xOff, idx) => (
          <group key={idx} position={[xOff, 0, 0]} rotation={[0.1, idx === 0 ? 0.15 : -0.15, 0]}>
            {/* Boot */}
            <mesh>
              <boxGeometry args={[0.18, 0.26, 0.34]} />
              <meshStandardMaterial
                color="#0c6e9e"
                emissive="#0ea5e9"
                emissiveIntensity={0.22}
                roughness={0.4}
                metalness={0.18}
              />
            </mesh>
            {/* Fur cuff */}
            <mesh position={[0, 0.15, -0.02]}>
              <boxGeometry args={[0.2, 0.08, 0.22]} />
              <meshStandardMaterial
                map={tex.snowballMap}
                color="#eef3f8"
                roughness={0.92}
              />
            </mesh>
            {/* Brushed steel skate blade */}
            <mesh position={[0, -0.17, 0.02]}>
              <boxGeometry args={[0.035, 0.07, 0.42]} />
              <meshStandardMaterial color="#d8e0e8" metalness={0.92} roughness={0.16} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

export function SkateSnowTrail({ position, active }) {
  const trailRef = useRef();

  useFrame((state) => {
    if (!trailRef.current || !active) return;
    const t = state.clock.elapsedTime;
    trailRef.current.children.forEach((p, idx) => {
      p.position.y = 0.08 + Math.abs(Math.sin(t * 8 + idx)) * 0.12;
      p.scale.setScalar(0.7 + Math.sin(t * 10 + idx) * 0.3);
    });
  });

  if (!active) return null;

  return (
    <group ref={trailRef} position={[position.x, 0, position.z]}>
      {[-0.25, 0, 0.25].map((off, idx) => (
        <mesh key={idx} position={[off, 0.1, (idx - 1) * 0.18]}>
          <sphereGeometry args={[0.11, 6, 6]} />
          <meshBasicMaterial color="#bae6fd" transparent opacity={0.75} />
        </mesh>
      ))}
    </group>
  );
}
