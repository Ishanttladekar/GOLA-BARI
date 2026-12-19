import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import * as THREE from 'three';
import { getToonGradient } from './toonMaterial.js';
import AnimeCharacter from './AnimeCharacter.jsx';

const FEMALE_URL = '/models/female_pack/female-mannequin-pack.glb';

// Shared module-level cache so all players/bots share one 2.45 MB download & parse
let femalePromise = null;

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

function loadFemaleAssets() {
  if (femalePromise) return femalePromise;

  const loader = new GLTFLoader();
  femalePromise = loader.loadAsync(FEMALE_URL).then((gltf) => {
    const scene = gltf.scene;
    const box = new THREE.Box3().setFromObject(scene);
    const size = new THREE.Vector3();
    box.getSize(size);

    const targetHeight = 1.76;
    const scale = size.y > 0.01 ? targetHeight / size.y : 1;
    const offsetY = -box.min.y * scale;

    const clips = {};
    for (const raw of gltf.animations || []) {
      clips[raw.name] = stripPelvisXZ(raw);
    }

    return { template: scene, scale, offsetY, clips };
  });

  return femalePromise;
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

const ONE_SHOT_CLIPS = new Set(['Overhand throw', 'Death', 'Jump takeoff', 'Hit']);

export default function FemaleMannequinCharacter({
  team = 'blue',
  variant = 'hana',
  isMoving = false,
  isSprinting = false,
  isSkating = false,
  isGrounded = true,
  isAiming = false,
  isCrouching = false,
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
  const isHitRef = useRef(false);
  const isDeadRef = useRef(false);
  const wasGroundedRef = useRef(true);
  const prevHealthRef = useRef(health);
  const lastThrowTimeRef = useRef(0);
  const lastReleaseTimeRef = useRef(0);
  const rightHandRef = useRef(null);
  const snowballRef = useRef(null);
  const tmpWorldPos = useRef(new THREE.Vector3());

  const toonGradient = useMemo(() => getToonGradient(), []);
  const teamColor = team === 'blue' ? '#2563eb' : '#e11d48';
  const accentColor = team === 'blue' ? '#38bdf8' : '#fb7185';

  useEffect(() => {
    let active = true;
    loadFemaleAssets()
      .then((res) => {
        if (active) setAssets(res);
      })
      .catch((err) => {
        console.warn('[FemaleMannequinCharacter] Load failed:', err);
        if (active) setLoadFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Clone skeleton & apply vibrant 2D-anime cel-shaded team materials
  const model = useMemo(() => {
    if (!assets) return null;
    const cloned = cloneSkeleton(assets.template);
    cloned.scale.setScalar(assets.scale);
    cloned.position.set(0, assets.offsetY, 0);

    const bodyMat = new THREE.MeshToonMaterial({
      color: teamColor,
      gradientMap: toonGradient,
    });
    const jointMat = new THREE.MeshToonMaterial({
      color: '#1e293b',
      gradientMap: toonGradient,
    });

    let meshIndex = 0;
    cloned.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
        obj.frustumCulled = false;
        const lower = (obj.name || '').toLowerCase();
        if (lower.includes('joint') || meshIndex === 1) {
          obj.material = jointMat;
        } else {
          obj.material = bodyMat;
        }
        meshIndex += 1;
      }
    });

    return cloned;
  }, [assets, teamColor, toonGradient]);

  // Setup AnimationMixer for all 11 clips + real `hand_r` snowball attachment
  useEffect(() => {
    if (!model || !assets) return;

    const mixer = new THREE.AnimationMixer(model);
    mixerRef.current = mixer;

    const actions = {};
    for (const [clipName, clip] of Object.entries(assets.clips)) {
      const action = mixer.clipAction(clip);
      if (ONE_SHOT_CLIPS.has(clipName)) {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      } else {
        action.setLoop(THREE.LoopRepeat, Infinity);
      }
      actions[clipName] = action;
    }
    actionsRef.current = actions;

    if (actions['Idle']) {
      actions['Idle'].play();
      currentStateRef.current = 'Idle';
    }

    const onFinished = (e) => {
      if (e.action === actions['Overhand throw']) {
        isThrowingRef.current = false;
        actions['Overhand throw']?.fadeOut(0.14);
        const resumeKey =
          currentStateRef.current && !ONE_SHOT_CLIPS.has(currentStateRef.current)
            ? currentStateRef.current
            : 'Idle';
        actions[resumeKey]?.reset().fadeIn(0.14).play();
      } else if (e.action === actions['Hit']) {
        isHitRef.current = false;
        actions['Hit']?.fadeOut(0.14);
        const resumeKey =
          currentStateRef.current && !ONE_SHOT_CLIPS.has(currentStateRef.current)
            ? currentStateRef.current
            : 'Idle';
        actions[resumeKey]?.reset().fadeIn(0.14).play();
      }
    };
    mixer.addEventListener('finished', onFinished);

    // Attach snowball directly to real `hand_r` bone
    const handBone = findRightHandBone(model);
    rightHandRef.current = handBone;
    const sb = snowballRef.current;
    if (handBone && sb) {
      handBone.add(sb);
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

  // Trigger real `Overhand throw` animation
  useEffect(() => {
    if (!alive || !throwAnimTime || throwAnimTime === lastThrowTimeRef.current) return;
    lastThrowTimeRef.current = throwAnimTime;

    const actions = actionsRef.current;
    const throwAction = actions['Overhand throw'];
    if (!throwAction) return;

    isThrowingRef.current = true;
    isHitRef.current = false;
    Object.entries(actions).forEach(([k, act]) => {
      if (k !== 'Overhand throw' && k !== 'Death') act.fadeOut(0.08);
    });
    throwAction.reset();
    throwAction.setEffectiveWeight(1);
    throwAction.timeScale = 1.85; // crisp, snappy PUBG-style throw
    throwAction.fadeIn(0.08).play();
  }, [throwAnimTime, alive]);

  // Trigger real `Hit` reaction when health drops (without interrupting Death or Throw)
  useEffect(() => {
    const prev = prevHealthRef.current;
    prevHealthRef.current = health;
    if (alive && health < prev && health > 0 && !isThrowingRef.current) {
      const hitAction = actionsRef.current['Hit'];
      if (hitAction) {
        isHitRef.current = true;
        Object.entries(actionsRef.current).forEach(([k, act]) => {
          if (k !== 'Hit' && k !== 'Death') act.fadeOut(0.06);
        });
        hitAction.reset();
        hitAction.timeScale = 1.5;
        hitAction.fadeIn(0.06).play();
      }
    }
  }, [health, alive]);

  // Trigger real `Death` animation on elimination & recover on respawn
  useEffect(() => {
    const actions = actionsRef.current;
    const deathAction = actions['Death'];
    if (!alive && !isDeadRef.current) {
      isDeadRef.current = true;
      isThrowingRef.current = false;
      isHitRef.current = false;
      Object.entries(actions).forEach(([k, act]) => {
        if (k !== 'Death') act.fadeOut(0.12);
      });
      if (deathAction) {
        deathAction.reset();
        deathAction.timeScale = 1.25;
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

    if (alive && !isThrowingRef.current && !isHitRef.current) {
      const isStrafing = Math.abs(moveRight) > 0.35 && Math.abs(moveForward) < 0.35;
      let desired = 'Idle';

      if (!isGrounded && actions['Jump takeoff']) {
        desired = 'Jump takeoff';
      } else if ((isAiming || isCrouching) && actions['Crouch walk']) {
        desired = 'Crouch walk';
      } else if (isMoving) {
        if (isStrafing) {
          desired = moveRight > 0 ? 'Running strafe right' : 'Running strafe left';
        } else if (isSprinting || isSkating) {
          desired = 'Sprint';
        } else if (moveForward < -0.15) {
          desired = 'Walk';
        } else {
          desired = 'Jog';
        }
      }

      const justTookOff = wasGroundedRef.current && !isGrounded;
      wasGroundedRef.current = isGrounded;

      if (actions[desired] && (desired !== currentStateRef.current || justTookOff)) {
        const prev = currentStateRef.current ? actions[currentStateRef.current] : null;
        if (prev && prev !== actions[desired]) prev.fadeOut(0.15);
        actions[desired].reset().fadeIn(0.15).play();
        currentStateRef.current = desired;
      }

      const active = actions[currentStateRef.current];
      if (active) {
        if ((isAiming || isCrouching) && !isMoving && currentStateRef.current === 'Crouch walk') {
          active.timeScale = 0.04;
        } else if (currentStateRef.current === 'Walk' && moveForward < -0.15) {
          active.timeScale = -1.1;
        } else if (currentStateRef.current === 'Sprint') {
          active.timeScale = isSkating ? 1.25 : 1.05;
        } else if (currentStateRef.current === 'Jump takeoff') {
          active.timeScale = 1.25;
        } else {
          active.timeScale = 1.0;
        }
      }
    }

    mixer.update(delta);

    // Exact snowball release event from real `hand_r` bone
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
      {/* Overhead Name & Health Bar */}
      {showOverhead && name && alive && (
        <Html position={[0, 2.2, 0]} center distanceFactor={14} occlude={false}>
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

      {/* Team ring under feet */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]}>
        <ringGeometry args={[0.42, 0.54, 24]} />
        <meshBasicMaterial color={accentColor} transparent opacity={0.75} depthWrite={false} />
      </mesh>

      {/* Lightweight contact shadow disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <circleGeometry args={[0.46, 16]} />
        <meshBasicMaterial color="#0f172a" transparent opacity={0.28} depthWrite={false} />
      </mesh>

      {/* Spawn protection aura */}
      {spawnProtected && alive && (
        <mesh position={[0, 0.95, 0]}>
          <sphereGeometry args={[1.0, 14, 14]} />
          <meshBasicMaterial color={accentColor} transparent opacity={0.22} wireframe />
        </mesh>
      )}

      {/* Complete 11-Animation Female Mannequin Model */}
      <primitive object={model} />

      {/* Snowball attached directly to real `hand_r` bone */}
      <mesh ref={snowballRef}>
        <sphereGeometry args={[0.11, 8, 8]} />
        <meshToonMaterial color="#ffffff" gradientMap={toonGradient} />
      </mesh>
    </group>
  );
}
