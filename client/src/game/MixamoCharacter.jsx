import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import * as THREE from 'three';
import { getToonGradient } from './toonMaterial.js';
import AnimeCharacter from './AnimeCharacter.jsx';

const IDLE_URL = '/models/Standing_Idle.fbx';
const RUNNING_URL = '/models/Running.fbx';
const THROW_URL = '/models/Goalie_Throw.fbx';

// Shared module-level cache so all players/bots share one download & parse
let assetsPromise = null;

function stripRootMotionXZ(clip, newName) {
  const cloned = clip.clone();
  cloned.name = newName;
  cloned.tracks = cloned.tracks.map((track) => {
    // Keep vertical hip bob (Y), lock horizontal X/Z so Rapier physics controls world position
    if (/Hips\.position$/i.test(track.name)) {
      const vals = Float32Array.from(track.values);
      if (vals.length >= 3) {
        const baseX = vals[0];
        const baseZ = vals[2];
        for (let i = 0; i < vals.length; i += 3) {
          vals[i] = baseX;
          vals[i + 2] = baseZ;
        }
      }
      return new THREE.VectorKeyframeTrack(track.name, track.times, vals);
    }
    return track;
  });
  return cloned;
}

function loadMixamoAssets() {
  if (assetsPromise) return assetsPromise;

  const loader = new FBXLoader();
  assetsPromise = Promise.all([
    loader.loadAsync(IDLE_URL),
    loader.loadAsync(RUNNING_URL),
    loader.loadAsync(THROW_URL),
  ]).then(([idleFbx, runningFbx, throwFbx]) => {
    // Normalize scale so character stands exactly ~1.82m tall with feet on y = 0
    const box = new THREE.Box3().setFromObject(runningFbx);
    const size = new THREE.Vector3();
    box.getSize(size);
    const targetHeight = 1.82;
    const scale = size.y > 0.01 ? targetHeight / size.y : 0.01;
    const minY = box.min.y * scale;

    const rawIdleClip = idleFbx.animations?.[0];
    const rawRunClip = runningFbx.animations?.[0];
    const rawThrowClip = throwFbx.animations?.[0];

    const idleClip = rawIdleClip ? stripRootMotionXZ(rawIdleClip, 'idle') : null;
    const runClip = rawRunClip ? stripRootMotionXZ(rawRunClip, 'run') : null;
    const throwClip = rawThrowClip ? stripRootMotionXZ(rawThrowClip, 'throw') : null;

    return {
      template: runningFbx,
      scale,
      offsetY: -minY,
      idleClip,
      runClip,
      throwClip,
    };
  });

  return assetsPromise;
}

function findRightHandBone(root) {
  let found = null;
  root.traverse((obj) => {
    if (found || !obj.isBone) return;
    const n = obj.name.toLowerCase();
    if (
      n === 'mixamorig:righthand' ||
      n === 'mixamorigrighthand' ||
      n === 'righthand' ||
      n.endsWith(':righthand')
    ) {
      found = obj;
    }
  });
  return found;
}

export default function MixamoCharacter({
  team = 'blue',
  variant = 'yuki',
  isMoving = false,
  isSprinting = false,
  isSkating = false,
  isGrounded = true,
  isAiming = false,
  moveForward = 0,
  moveRight = 0,
  aimPitch = 0,
  throwAnimTime = 0,
  onThrowRelease,
  spawnProtected = false,
  alive = true,
  name = '',
  health = 100,
  showOverhead = false,
}) {
  const [assets, setAssets] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);

  const mixerRef = useRef(null);
  const idleActionRef = useRef(null);
  const runActionRef = useRef(null);
  const throwActionRef = useRef(null);
  const activeLocomotionRef = useRef(null); // 'idle' | 'run'
  const rightHandRef = useRef(null);
  const snowballRef = useRef(null);

  const lastThrowTimeRef = useRef(0);
  const lastReleaseTimeRef = useRef(0);
  const isThrowingRef = useRef(false);
  const tmpWorldPos = useRef(new THREE.Vector3());

  const toonGradient = useMemo(() => getToonGradient(), []);
  const teamColor = team === 'blue' ? '#2563eb' : '#dc2626';
  const accentColor = team === 'blue' ? '#38bdf8' : '#fb7185';

  useEffect(() => {
    let active = true;
    loadMixamoAssets()
      .then((res) => {
        if (active) setAssets(res);
      })
      .catch((err) => {
        console.warn('[MixamoCharacter] Failed to load FBX animations, falling back:', err);
        if (active) setLoadFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Clone skeleton & apply vibrant anime cel-shaded team material per character
  const model = useMemo(() => {
    if (!assets) return null;
    const cloned = cloneSkeleton(assets.template);
    cloned.scale.setScalar(assets.scale);
    cloned.position.set(0, assets.offsetY, 0);

    const primaryMat = new THREE.MeshToonMaterial({
      color: teamColor,
      gradientMap: toonGradient,
    });
    const secondaryMat = new THREE.MeshToonMaterial({
      color: '#1e293b',
      gradientMap: toonGradient,
    });

    cloned.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
        const lower = (obj.name || '').toLowerCase();
        // Give joints/secondary parts dark contrast if present, main body team color
        if (lower.includes('joint') || lower.includes('pants') || lower.includes('shoe')) {
          obj.material = secondaryMat;
        } else {
          obj.material = primaryMat;
        }
      }
    });

    return cloned;
  }, [assets, teamColor, toonGradient]);

  // Setup AnimationMixer + actions + right-hand snowball attachment
  useEffect(() => {
    if (!model || !assets) return;

    const mixer = new THREE.AnimationMixer(model);
    mixerRef.current = mixer;

    if (assets.idleClip) {
      const idleAction = mixer.clipAction(assets.idleClip);
      idleAction.setLoop(THREE.LoopRepeat, Infinity);
      idleAction.play();
      idleActionRef.current = idleAction;
      activeLocomotionRef.current = 'idle';
    }

    if (assets.runClip) {
      const runAction = mixer.clipAction(assets.runClip);
      runAction.setLoop(THREE.LoopRepeat, Infinity);
      if (!idleActionRef.current) {
        runAction.play();
        activeLocomotionRef.current = 'run';
      }
      runActionRef.current = runAction;
    }

    if (assets.throwClip) {
      const throwAction = mixer.clipAction(assets.throwClip);
      throwAction.setLoop(THREE.LoopOnce, 1);
      throwAction.clampWhenFinished = true;
      throwActionRef.current = throwAction;
    }

    const onFinished = (e) => {
      if (e.action === throwActionRef.current) {
        isThrowingRef.current = false;
        throwActionRef.current?.fadeOut(0.15);
        const resume =
          activeLocomotionRef.current === 'run' && runActionRef.current
            ? runActionRef.current
            : idleActionRef.current || runActionRef.current;
        if (resume) {
          resume.reset().fadeIn(0.15).play();
        }
      }
    };
    mixer.addEventListener('finished', onFinished);

    // Attach snowball socket to real Mixamo RightHand bone
    const handBone = findRightHandBone(model);
    rightHandRef.current = handBone;
    const sb = snowballRef.current;
    if (handBone && sb) {
      handBone.add(sb);
      // Scale inversely so the snowball stays ~0.12m radius in world space
      const inv = 1 / Math.max(0.001, assets.scale);
      sb.scale.setScalar(inv);
      sb.position.set(0, 8, 6);
    }

    return () => {
      mixer.removeEventListener('finished', onFinished);
      if (handBone && sb) handBone.remove(sb);
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
      mixerRef.current = null;
      idleActionRef.current = null;
      runActionRef.current = null;
      throwActionRef.current = null;
      activeLocomotionRef.current = null;
    };
  }, [model, assets]);

  // Trigger Goalie_Throw.fbx immediately when throwAnimTime updates
  useEffect(() => {
    if (!throwAnimTime || throwAnimTime === lastThrowTimeRef.current) return;
    lastThrowTimeRef.current = throwAnimTime;

    const throwAction = throwActionRef.current;
    const idleAction = idleActionRef.current;
    const runAction = runActionRef.current;
    if (!throwAction) return;

    isThrowingRef.current = true;
    throwAction.reset();
    throwAction.setEffectiveWeight(1);
    throwAction.timeScale = 1.85; // crisp, snappy normal throw speed
    throwAction.fadeIn(0.08).play();
    idleAction?.fadeOut(0.08);
    runAction?.fadeOut(0.08);
  }, [throwAnimTime]);

  useFrame((_, rawDelta) => {
    if (!alive || !mixerRef.current) return;
    const delta = Math.min(rawDelta, 0.05);
    const mixer = mixerRef.current;
    const idleAction = idleActionRef.current;
    const runAction = runActionRef.current;
    const throwAction = throwActionRef.current;

    // Smooth crossfade between Standing_Idle.fbx and Running.fbx
    const wantRun = isMoving && isGrounded;
    const nextLoco = wantRun ? 'run' : 'idle';
    if (!isThrowingRef.current && nextLoco !== activeLocomotionRef.current) {
      activeLocomotionRef.current = nextLoco;
      if (nextLoco === 'run' && runAction) {
        runAction.reset().fadeIn(0.16).play();
        idleAction?.fadeOut(0.16);
      } else if (nextLoco === 'idle' && idleAction) {
        idleAction.reset().fadeIn(0.18).play();
        runAction?.fadeOut(0.18);
      }
    }

    // Scale Running.fbx playback speed cleanly for PUBG-like feel
    if (runAction && !isThrowingRef.current && activeLocomotionRef.current === 'run') {
      if (isSkating) {
        runAction.timeScale = 0.82;
      } else if (isAiming) {
        runAction.timeScale = moveForward < -0.15 ? -0.62 : 0.62;
      } else if (isSprinting) {
        runAction.timeScale = 1.28;
      } else if (moveForward < -0.15) {
        runAction.timeScale = -0.82;
      } else {
        runAction.timeScale = 1.0;
      }
    }

    mixer.update(delta);

    // Exact animation release event from Mixamo RightHand bone during Goalie_Throw
    if (isThrowingRef.current && throwAction && throwAction.getClip()) {
      const duration = Math.max(0.01, throwAction.getClip().duration);
      const progress = throwAction.time / duration;
      const RELEASE_AT = 0.42;

      if (progress >= RELEASE_AT && lastReleaseTimeRef.current !== throwAnimTime) {
        lastReleaseTimeRef.current = throwAnimTime;
        const handBone = rightHandRef.current;
        if (onThrowRelease && handBone) {
          handBone.updateWorldMatrix(true, false);
          handBone.getWorldPosition(tmpWorldPos.current);
          onThrowRelease({
            x: tmpWorldPos.current.x,
            y: tmpWorldPos.current.y,
            z: tmpWorldPos.current.z,
          });
        }
      }

      if (snowballRef.current) {
        snowballRef.current.visible = progress < RELEASE_AT || progress > 0.88;
      }
    } else if (snowballRef.current) {
      snowballRef.current.visible = true;
    }
  });

  if (!alive) return null;

  // Automatic fallback while FBX loads or if unavailable
  if (loadFailed || !model) {
    return (
      <AnimeCharacter
        team={team}
        variant={variant}
        isMoving={isMoving}
        isSprinting={isSprinting}
        isSkating={isSkating}
        isGrounded={isGrounded}
        isAiming={isAiming}
        moveForward={moveForward}
        moveRight={moveRight}
        aimPitch={aimPitch}
        throwAnimTime={throwAnimTime}
        onThrowRelease={onThrowRelease}
        spawnProtected={spawnProtected}
        alive={alive}
        name={name}
        health={health}
        showOverhead={showOverhead}
      />
    );
  }

  return (
    <group>
      {/* Overhead Name & Health Bar for remote players */}
      {showOverhead && name && (
        <Html position={[0, 2.25, 0]} center distanceFactor={14} occlude={false}>
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.82)',
              padding: '3px 8px',
              borderRadius: 6,
              border: `1.5px solid ${accentColor}`,
              textAlign: 'center',
              minWidth: 76,
              pointerEvents: 'none',
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 700, color: '#f8fafc', whiteSpace: 'nowrap' }}>
              {name}
            </div>
            <div
              style={{
                width: '100%',
                height: 4,
                background: '#1e293b',
                borderRadius: 2,
                marginTop: 2,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${Math.max(0, Math.min(100, health))}%`,
                  height: '100%',
                  background: health > 50 ? '#38bdf8' : health > 25 ? '#fbbf24' : '#ef4444',
                }}
              />
            </div>
          </div>
        </Html>
      )}

      {/* Spawn protection aura */}
      {spawnProtected && (
        <mesh position={[0, 0.95, 0]}>
          <sphereGeometry args={[1.0, 14, 14]} />
          <meshBasicMaterial color={accentColor} transparent opacity={0.22} wireframe />
        </mesh>
      )}

      {/* Fast contact shadow disc (zero GPU shadow-map cost!) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <circleGeometry args={[0.52, 16]} />
        <meshBasicMaterial color="#0f172a" transparent opacity={0.28} depthWrite={false} />
      </mesh>

      {/* Real Mixamo Skinned Human Model */}
      <primitive object={model} />

      {/* Snowball attached directly to Mixamo RightHand bone via useEffect */}
      <mesh ref={snowballRef}>
        <sphereGeometry args={[0.115, 8, 8]} />
        <meshToonMaterial color="#ffffff" gradientMap={toonGradient} />
      </mesh>
    </group>
  );
}
