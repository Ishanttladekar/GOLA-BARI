import React, { Suspense, useRef } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { Sky } from '@react-three/drei';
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
      shadows
      dpr={[1, 1.25]}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.NoToneMapping,
      }}
      camera={{ position: [0, 8, 12], fov: 60, near: 0.1, far: 250 }}
    >
      <color attach="background" args={['#9ad4ff']} />
      <fog attach="fog" args={['#d8f0ff', 40, 135]} />

      <Sky sunPosition={[40, 35, -30]} turbidity={0.8} rayleigh={0.5} />
      <ambientLight intensity={0.78} color="#eef6ff" />
      <hemisphereLight args={['#f0f9ff', '#93c5fd', 0.65]} />
      <directionalLight
        position={[35, 45, -25]}
        intensity={1.35}
        color="#fffbeb"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={125}
        shadow-camera-left={-42}
        shadow-camera-right={42}
        shadow-camera-top={42}
        shadow-camera-bottom={-42}
        shadow-bias={-0.0005}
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

        <Snowfall count={320} />
      </Suspense>
    </Canvas>
  );
}
