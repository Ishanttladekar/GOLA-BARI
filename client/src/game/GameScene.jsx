import React, { Suspense, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import WinterArena from './WinterArena.jsx';
import PlayerController from './PlayerController.jsx';
import RemotePlayer from './RemotePlayer.jsx';
import SnowballSystem from './SnowballSystem.jsx';
import { SkatingShoesModel, SkateSnowTrail } from './SkatingShoesPickup.jsx';
import { Snowfall } from './SnowParticles.jsx';
import { getPBRTextures } from './pbrTextures.js';

function SkyDome() {
  const skyTex = useMemo(() => getPBRTextures().skyMap, []);
  return (
    <mesh>
      <sphereGeometry args={[230, 20, 14]} />
      <meshBasicMaterial map={skyTex} side={THREE.BackSide} depthWrite={false} fog={false} />
    </mesh>
  );
}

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
  const remotePlayersRef = useRef(remotePlayers);
  remotePlayersRef.current = remotePlayers;

  const handlePos = (data) => {
    localPosRef.current = { x: data.x, y: data.y, z: data.z };
    onPositionUpdate?.(data);
  };

  return (
    <Canvas
      dpr={0.85}
      gl={{
        antialias: false,
        powerPreference: 'high-performance',
        toneMapping: THREE.NoToneMapping,
        stencil: false,
        preserveDrawingBuffer: false,
      }}
      camera={{ position: [0, 8, 12], fov: 58, near: 0.3, far: 220 }}
    >
      <color attach="background" args={['#cfe2f2']} />
      <fog attach="fog" args={['#d6e7f4', 56, 195]} />
      <SkyDome />

      <ambientLight intensity={0.78} color="#eef5fc" />
      <directionalLight
        position={[42, 52, -32]}
        intensity={1.15}
        color="#fff6e5"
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
              remotePlayersRef={remotePlayersRef}
            />
          )}
        </Physics>

        {localPlayer?.alive && localPlayer?.isSkating && localPlayer?.isMoving && (
          <SkateSnowTrail position={localPosRef.current} active />
        )}

        {remotePlayers.map((rp) => (
          <RemotePlayer
            key={rp.id}
            player={rp}
            isEnemy={localPlayer ? rp.team !== localPlayer.team : false}
          />
        ))}

        {powerup?.active && <SkatingShoesModel position={powerup} />}

        <SnowballSystem
          projectilesRef={projectilesRef}
          impacts={impacts}
          onAddImpact={onAddImpact}
        />

        <Snowfall count={90} />
      </Suspense>
    </Canvas>
  );
}
