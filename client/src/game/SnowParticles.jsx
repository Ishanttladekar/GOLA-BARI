import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';

// Ultra-fast zero-buffer-upload snow: animates transform only (0 GPU upload per frame!)
export function Snowfall({ count = 90 }) {
  const groupRef = useRef();

  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 76;
      pos[i * 3 + 1] = Math.random() * 22;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 76;
    }
    return pos;
  }, [count]);

  useFrame((_, delta) => {
    const g = groupRef.current;
    if (!g) return;
    g.position.y -= delta * 2.4;
    if (g.position.y < -12) g.position.y = 10;
    g.rotation.y += delta * 0.04;
  });

  return (
    <points ref={groupRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        color="#ffffff"
        size={0.22}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}
