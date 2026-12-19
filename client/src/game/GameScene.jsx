import React, { Suspense, useRef } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import WinterArena from './WinterArena.jsx';
import PlayerController from './PlayerController.jsx';
import RemotePlayer from './RemotePlayer.jsx';
import SnowballSystem from './SnowballSystem.jsx';
import { SkatingShoesModel, SkateSnowTrail } from './SkatingShoesPickup.jsx';
import { Snowfall } from './SnowParticles.jsx';

export default function GameScene({
  localPlayer,
  remotePlayers,
  spawnPos,
  powerup,
  projectilesRef,
  impacts,
  onAddImpact,
  isPaused,
  onThrowSnowball,
  onPositionUpdate,
  onInteractPickup,
  touchInputRef,
  onAimChange,
}) {
  const localPosRef = useRef({ x: spawnPos.x, y: spawnPos.y, z: spawnPos.z });

  const handlePos = (data) => {
    localPosRef.current = { x: data.x, y: data.y, z: data.z };
    onPositionUpdate?.(data);
  };

  return (
    <Canvas
      dpr={1}
      gl={{
        antialias: false,
        powerPreference: 'high-performance',
        toneMapping: THREE.NoToneMapping,
        stencil: false,
      }}
      camera={{ position: [0, 8, 12], fov: 58, near: 0.1, far: 260 }}
    >
      <color attach="background" args={['#4fa8f7']} />
      <fog attach="fog" args={['#cfe9ff', 58, 195]} />

      <ambientLight intensity={0.85} color="#f0f7ff" />
      <hemisphereLight args={['#f0f9ff', '#93c5fd', 0.65]} />
      <directionalLight
        position={[35, 45, -25]}
        intensity={1.35}
        color="#fffbeb"
      />

      <Suspense fallback={null}>
        <Physics gravity={[0, -20, 0]}>
          <WinterArena />
          {localPlayer && (
            <PlayerController
              spawnPos={spawnPos}
              team={localPlayer.team}
              variant={localPlayer.variant}
              alive={localPlayer.alive}
              health={localPlayer.health ?? 100}
              ammo={localPlayer.ammo ?? 40}
              isSkating={localPlayer.isSkating}
              spawnProtected={localPlayer.spawnProtected}
              isPaused={isPaused}
              onThrowSnowball={onThrowSnowball}
              onPositionUpdate={handlePos}
              onInteractPickup={onInteractPickup}
              touchInputRef={touchInputRef}
              onAimChange={onAimChange}
            />
          )}
        </Physics>

        {localPlayer?.alive && localPlayer?.isSkating && localPlayer?.isMoving && (
          <SkateSnowTrail position={localPosRef.current} active />
        )}

        {remotePlayers.map((rp) => (
          <RemotePlayer key={rp.id} player={rp} />
        ))}

        {powerup?.active && <SkatingShoesModel position={powerup} />}

        <SnowballSystem
          projectilesRef={projectilesRef}
          impacts={impacts}
          onAddImpact={onAddImpact}
        />

        <Snowfall count={180} />
      </Suspense>
    </Canvas>
  );
}
