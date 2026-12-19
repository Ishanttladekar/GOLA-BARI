import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import AnimeCharacter from './AnimeCharacter.jsx';
import { SkateSnowTrail } from './SkatingShoesPickup.jsx';

export default function RemotePlayer({ player }) {
  const groupRef = useRef();
  const posRef = useRef({ x: player.x, y: player.y, z: player.z, yaw: player.yaw || 0 });

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const t = Math.min(1, delta * 14);
    posRef.current.x += (player.x - posRef.current.x) * t;
    posRef.current.y += (player.y - posRef.current.y) * t;
    posRef.current.z += (player.z - posRef.current.z) * t;

    let diff = (player.yaw || 0) - posRef.current.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    posRef.current.yaw += diff * t;

    groupRef.current.position.set(posRef.current.x, posRef.current.y, posRef.current.z);
    groupRef.current.rotation.y = posRef.current.yaw;
  });

  return (
    <group>
      <group ref={groupRef} position={[player.x, player.y, player.z]}>
        <AnimeCharacter
          team={player.team}
          variant={player.variant}
          isMoving={player.isMoving}
          isSprinting={player.isSprinting}
          isSkating={player.isSkating}
          isGrounded={player.isGrounded}
          spawnProtected={player.spawnProtected}
          alive={player.alive}
          name={player.name}
          health={player.health}
          showOverhead
        />
      </group>
      <SkateSnowTrail position={player} active={player.alive && player.isSkating && player.isMoving} />
    </group>
  );
}
