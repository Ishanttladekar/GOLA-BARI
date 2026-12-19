import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import * as THREE from 'three';
import { getToonGradient } from './toonMaterial.js';
import AnimeCharacter from './AnimeCharacter.jsx';

const MARCUS_URL = '/models/marcus-pack.glb';
const MARCUS_WALK_URL = '/models/marcus-walk.glb';
const MARCUS_RUN_URL = '/models/marcus-running.glb';

// Shared module-level cache so all players/bots reuse one download & parse
let marcusPromise = null;

function stripPelvisXZ(clip) {
  const cloned = clip.clone();
  cloned.tracks = cloned.tracks.map((track) => {
    if (/pelvis\.position$/i.test(track.name)) {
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

function loadMarcusAssets() {
  if (marcusPromise) return marcusPromise;

  const loader = new GLTFLoader();
  marcusPromise = Promise.all([
    loader.loadAsync(MARCUS_URL),
    loader.loadAsync(MARCUS_WALK_URL).catch(() => null),
    loader.loadAsync(MARCUS_RUN_URL).catch(() => null),
  ]).then(([gltf, walkGltf, runGltf]) => {
    const scene = gltf.scene;
    const box = new THREE.Box3().setFromObject(scene);
    const size = new THREE.Vector3();
    box.getSize(size);

    const targetHeight = 1.82;
    const scale = size.y > 0.01 ? targetHeight / size.y : 1;
    const offsetY = -box.min.y * scale;

    const clips = {};
    for (const raw of gltf.animations || []) {
      clips[raw.name] = stripPelvisXZ(raw);
    }
    if (walkGltf?.animations?.length) {
      const walkRaw = walkGltf.animations.find((a) => /walk/i.test(a.name)) || walkGltf.animations[0];
      clips['Walk'] = stripPelvisXZ(walkRaw);
    }
    if (runGltf?.animations?.length) {
      const runRaw = runGltf.animations.find((a) => /run/i.test(a.name)) || runGltf.animations[0];
      clips['Running'] = stripPelvisXZ(runRaw);
    }

    return {
      template: scene,
      scale,
      offsetY,
      clips,
    };
  });

  return marcusPromise;
}

function findRightHandBone(root) {
  let found = null;
  root.traverse((obj) => {
    if (found || !obj.isBone) return;
    if (obj.name.toLowerCase() === 'hand_r') {
      found = obj;
    }
  });
  return found;
}

export default function MarcusCharacter({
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
  const actionsRef = useRef({});
  const currentStateRef = useRef(null);
  const isThrowingRef = useRef(false);
  const isDeadRef = useRef(false);
  const lastThrowTimeRef = useRef(0);
  const lastReleaseTimeRef = useRef(0);
  const rightHandRef = useRef(null);
  const snowballRef = useRef(null);
  const tmpWorldPos = useRef(new THREE.Vector3());

  const toonGradient = useMemo(() => getToonGradient(), []);
  const teamColor = team === 'blue' ? '#38bdf8' : '#fb7185';

  useEffect(() => {
    let active = true;
    loadMarcusAssets()
      .then((res) => {
        if (active) setAssets(res);
      })
      .catch((err) => {
        console.warn('[MarcusCharacter] Failed to load marcus-pack.glb:', err);
        if (active) setLoadFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Clone skeleton per player while preserving all original embedded textures!
  const model = useMemo(() => {
    if (!assets) return null;
    const cloned = cloneSkeleton(assets.template);
    cloned.scale.setScalar(assets.scale);
    cloned.position.set(0, assets.offsetY, 0);

    cloned.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
        obj.frustumCulled = false;
      }
    });

    return cloned;
  }, [assets]);

  // Setup AnimationMixer for all 6 embedded clips + attach snowball to real `hand_r` bone
  useEffect(() => {
    if (!model || !assets) return;

    const mixer = new THREE.AnimationMixer(model);
    mixerRef.current = mixer;

    const actions = {};
    for (const [clipName, clip] of Object.entries(assets.clips)) {
      const action = mixer.clipAction(clip);
      if (clipName === 'Overhand throw' || clipName === 'Death') {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      } else {
        action.setLoop(THREE.LoopRepeat, Infinity);
      }
      actions[clipName] = action;
    }
    actionsRef.current = actions;

    // Start in Idle immediately
    if (actions['Idle']) {
      actions['Idle'].play();
      currentStateRef.current = 'Idle';
    }

    const onFinished = (e) => {
      if (e.action === actions['Overhand throw']) {
        isThrowingRef.current = false;
        actions['Overhand throw']?.fadeOut(0.14);
        const resumeKey = currentStateRef.current || 'Idle';
        if (resumeKey !== 'Overhand throw' && resumeKey !== 'Death' && actions[resumeKey]) {
          actions[resumeKey].reset().fadeIn(0.14).play();
        } else if (actions['Idle']) {
          actions['Idle'].reset().fadeIn(0.14).play();
          currentStateRef.current = 'Idle';
        }
      }
    };
    mixer.addEventListener('finished', onFinished);

    // Attach snowball directly to the real `hand_r` bone
    const handBone = findRightHandBone(model);
    rightHandRef.current = handBone;
    const sb = snowballRef.current;
    if (handBone && sb) {
      handBone.add(sb);
      // Compensate for model scale so snowball is ~0.11m world radius
      const worldScale = new THREE.Vector3();
      model.updateWorldMatrix(true, true);
      handBone.getWorldScale(worldScale);
      const s = Math.max(0.01, worldScale.x);
      sb.scale.setScalar(1 / s);
      sb.position.set(0, 0.06 / s, 0.04 / s);
    }

    return () => {
      mixer.removeEventListener('finished', onFinished);
      if (handBone && sb) handBone.remove(sb);
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
      mixerRef.current = null;
      actionsRef.current = {};
    };
  }, [model, assets]);

  // Trigger real `Overhand throw` animation on click
  useEffect(() => {
    if (!alive || !throwAnimTime || throwAnimTime === lastThrowTimeRef.current) return;
    lastThrowTimeRef.current = throwAnimTime;

    const actions = actionsRef.current;
    const throwAction = actions['Overhand throw'];
    if (!throwAction) return;

    isThrowingRef.current = true;
    Object.entries(actions).forEach(([k, act]) => {
      if (k !== 'Overhand throw' && k !== 'Death') act.fadeOut(0.08);
    });
    throwAction.reset();
    throwAction.setEffectiveWeight(1);
    throwAction.timeScale = 1.85; // crisp, snappy normal throw (~0.72s)
    throwAction.fadeIn(0.08).play();
  }, [throwAnimTime, alive]);

  // Play real `Death` animation on elimination & recover cleanly on respawn
  useEffect(() => {
    const actions = actionsRef.current;
    const deathAction = actions['Death'];
    if (!alive && !isDeadRef.current) {
      isDeadRef.current = true;
      isThrowingRef.current = false;
      Object.entries(actions).forEach(([k, act]) => {
        if (k !== 'Death') act.fadeOut(0.12);
      });
      if (deathAction) {
        deathAction.reset();
        deathAction.timeScale = 1.2;
        deathAction.fadeIn(0.12).play();
      }
      currentStateRef.current = 'Death';
    } else if (alive && isDeadRef.current) {
      isDeadRef.current = false;
      deathAction?.fadeOut(0.15);
      if (actions['Idle']) {
        actions['Idle'].reset().fadeIn(0.15).play();
        currentStateRef.current = 'Idle';
      }
    }
  }, [alive]);

  useFrame((_, rawDelta) => {
    const mixer = mixerRef.current;
    if (!mixer) return;
    const delta = Math.min(rawDelta, 0.05);
    const actions = actionsRef.current;

    // Crossfade locomotion states when alive & not mid-throw
    if (alive && !isThrowingRef.current) {
      let desired = 'Idle';
      if (isAiming && isMoving) desired = 'Crouch walk';
      else if (isAiming) desired = 'Crouch';
      else if (isMoving) {
        desired =
          (isSprinting || isSkating) && moveForward >= 0 && actions['Running']
            ? 'Running'
            : 'Walk';
      }

      if (desired !== currentStateRef.current && actions[desired]) {
        const prev = currentStateRef.current ? actions[currentStateRef.current] : null;
        prev?.fadeOut(0.16);
        actions[desired].reset().fadeIn(0.16).play();
        currentStateRef.current = desired;
      }

      // Smooth PUBG-style speed scaling on Running / Walk / Crouch walk
      const active = actions[currentStateRef.current];
      if (active && currentStateRef.current === 'Running') {
        active.timeScale = isSkating ? 1.25 : 1.08;
      } else if (active && currentStateRef.current === 'Walk') {
        active.timeScale = moveForward < -0.15 ? -1.0 : 1.15;
      } else if (active && currentStateRef.current === 'Crouch walk') {
        active.timeScale = moveForward < -0.15 ? -1.0 : 1.15;
      } else if (active) {
        active.timeScale = 1.0;
      }
    }

    mixer.update(delta);

    // Fire exact snowball release event from `hand_r` bone during `Overhand throw`
    const throwAction = actions['Overhand throw'];
    if (alive && isThrowingRef.current && throwAction && throwAction.getClip()) {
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
      snowballRef.current.visible = alive;
    }
  });

  if (loadFailed || !model) {
    if (!alive) return null;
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
      {showOverhead && name && alive && (
        <Html position={[0, 2.25, 0]} center distanceFactor={14} occlude={false}>
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.82)',
              padding: '3px 8px',
              borderRadius: 6,
              border: `1.5px solid ${teamColor}`,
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

      {/* Team indicator ring under feet (keeps Marcus's real textures intact!) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]}>
        <ringGeometry args={[0.42, 0.54, 24]} />
        <meshBasicMaterial color={teamColor} transparent opacity={0.72} depthWrite={false} />
      </mesh>

      {/* Lightweight contact shadow disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <circleGeometry args={[0.46, 16]} />
        <meshBasicMaterial color="#0f172a" transparent opacity={0.3} depthWrite={false} />
      </mesh>

      {/* Spawn protection aura */}
      {spawnProtected && alive && (
        <mesh position={[0, 0.95, 0]}>
          <sphereGeometry args={[1.0, 14, 14]} />
          <meshBasicMaterial color={teamColor} transparent opacity={0.22} wireframe />
        </mesh>
      )}

      {/* Real Textured Marcus 3D Human Character */}
      <primitive object={model} />

      {/* Snowball attached directly to real `hand_r` bone */}
      <mesh ref={snowballRef}>
        <sphereGeometry args={[0.11, 8, 8]} />
        <meshToonMaterial color="#ffffff" gradientMap={toonGradient} />
      </mesh>
    </group>
  );
}
