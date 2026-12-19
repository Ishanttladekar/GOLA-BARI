import React, { Suspense, useRef } from 'react';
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
      dpr={[1, 1.75]}
      camera={{ position: [0, 8, 12], fov: 60, near: 0.1, far: 250 }}
    >
      <color attach="background" args={['#b8dcff']} />
      <fog attach="fog" args={['#cce6ff', 35, 130]} />

      <Sky sunPosition={[40, 35, -30]} turbidity={1.2} rayleigh={0.8} />
      <ambientLight intensity={0.65} color="#dbeafe" />
      <hemisphereLight args={['#e0f2fe', '#94a3b8', 0.6]} />
      <directionalLight
        position={[35, 45, -25]}
        intensity={1.5}
        color="#fff7ed"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={130}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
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

        <Snowfall count={750} />
      </Suspense>
    </Canvas>
  );
}
