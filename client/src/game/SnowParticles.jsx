import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';

export function Snowfall({ count = 320 }) {
  const meshRef = useRef();

  const { positions, speeds, drifts } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const spd = new Float32Array(count);
    const drf = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 85;
      pos[i * 3 + 1] = Math.random() * 26 + 1;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 85;
      spd[i] = 2.0 + Math.random() * 2.2;
      drf[i] = (Math.random() - 0.5) * 0.8;
    }
    return { positions: pos, speeds: spd, drifts: drf };
  }, [count]);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    const dt = Math.min(delta, 0.05);
    const posAttr = meshRef.current.geometry.attributes.position;
    const arr = posAttr.array;
    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      arr[idx + 1] -= speeds[i] * dt;
      arr[idx] += drifts[i] * dt;
      if (arr[idx + 1] < 0) {
        arr[idx + 1] = 26;
        arr[idx] = (Math.random() - 0.5) * 85;
        arr[idx + 2] = (Math.random() - 0.5) * 85;
      }
    }
    posAttr.needsUpdate = true;
  });

  return (
    <points ref={meshRef}>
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
        transparent
        opacity={0.9}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}
