import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import MixamoCharacter from './MixamoCharacter.jsx';
import FemaleMannequinCharacter from './FemaleMannequinCharacter.jsx';
import { SkateSnowTrail } from './SkatingShoesPickup.jsx';

export default function RemotePlayer({ player, isEnemy = false }) {
  const groupRef = useRef();
  const targetY = player.isBot ? 0 : Math.max(0, player.y || 0);
  const posRef = useRef({ x: player.x, y: targetY, z: player.z, yaw: player.yaw || 0 });
  const lastThrowSeqRef = useRef(player.throwSeq || 0);
  const [throwAnimTime, setThrowAnimTime] = useState(0);

  // Trigger full right-hand throw animation when remote player or bot throws!
  useEffect(() => {
    if ((player.throwSeq || 0) > lastThrowSeqRef.current) {
      lastThrowSeqRef.current = player.throwSeq;
      setThrowAnimTime(performance.now());
    }
  }, [player.throwSeq]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const t = Math.min(1, delta * 14);
    posRef.current.x += (player.x - posRef.current.x) * t;
    posRef.current.y += ((player.isBot ? 0 : Math.max(0, player.y || 0)) - posRef.current.y) * t;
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
      <group ref={groupRef} position={[player.x, targetY, player.z]}>
        {player.variant === 'hana' || player.variant === 'sora' ? (
          <FemaleMannequinCharacter
            team={player.team}
            variant={player.variant}
            isMoving={player.isMoving}
            isSprinting={player.isSprinting}
            isSkating={player.isSkating}
            isGrounded={player.isGrounded}
            isAiming={!!player.isAiming}
            moveForward={player.moveForward || 0}
            moveRight={player.moveRight || 0}
            aimPitch={player.pitch || 0}
            throwAnimTime={throwAnimTime}
            spawnProtected={player.spawnProtected}
            alive={player.alive}
            name={player.name}
            health={player.health}
            showOverhead={!isEnemy}
          />
        ) : (
          <MixamoCharacter
            team={player.team}
            variant={player.variant}
            isMoving={player.isMoving}
            isSprinting={player.isSprinting}
            isSkating={player.isSkating}
            isGrounded={player.isGrounded}
            isAiming={!!player.isAiming}
            moveForward={player.moveForward || 0}
            moveRight={player.moveRight || 0}
            aimPitch={player.pitch || 0}
            throwAnimTime={throwAnimTime}
            spawnProtected={player.spawnProtected}
            alive={player.alive}
            name={player.name}
            health={player.health}
            showOverhead={!isEnemy}
          />
        )}
      </group>
      <SkateSnowTrail position={player} active={player.alive && player.isSkating && player.isMoving} />
    </group>
  );
}
