import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import * as THREE from 'three';
import { getPBRTextures } from './pbrTextures.js';
import AnimeCharacter from './AnimeCharacter.jsx';

const FEMALE_URL = '/models/female_pack/female-mannequin-pack.glb';
const FEMALE_THROW_URL = '/models/female_pack/female-mannequin-overhand-throw.glb';

// Shared module-level cache so all players/bots share one download & parse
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

const UPPER_BODY_RE = /(spine|neck|head|clavicle|upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)/i;

function makeUpperBodyClip(clip, newName) {
  const cloned = clip.clone();
  cloned.name = newName;
  cloned.tracks = cloned.tracks.filter((t) => UPPER_BODY_RE.test(t.name));
  return cloned;
}

function loadFemaleAssets() {
  if (femalePromise) return femalePromise;

  const loader = new GLTFLoader();
  femalePromise = Promise.all([
    loader.loadAsync(FEMALE_URL),
    loader.loadAsync(FEMALE_THROW_URL).catch(() => null),
  ]).then(([gltf, throwGltf]) => {
    const scene = gltf.scene;
    const box = new THREE.Box3().setFromObject(scene);
    const size = new THREE.Vector3();
    box.getSize(size);

    const targetHeight = 1.78;
    const scale = size.y > 0.01 ? targetHeight / size.y : 1;
    const offsetY = -box.min.y * scale;

    const clips = {};
    for (const raw of gltf.animations || []) {
      clips[raw.name] = stripPelvisXZ(raw);
    }
    if (throwGltf?.animations?.length) {
      const throwRaw =
        throwGltf.animations.find((a) => /throw/i.test(a.name)) || throwGltf.animations[0];
      clips['Overhand throw'] = stripPelvisXZ(throwRaw);
    }
    if (clips['Overhand throw']) {
      clips['Overhand throw upper'] = makeUpperBodyClip(clips['Overhand throw'], 'Overhand throw upper');
    }

    return { template: scene, scale, offsetY, clips };
  });

  return femalePromise;
}

function findBone(root, name) {
  let found = null;
  const target = name.toLowerCase();
  root.traverse((obj) => {
    if (found || !obj.isBone) return;
    if ((obj.name || '').toLowerCase() === target) {
      found = obj;
    }
  });
  return found;
}

const ONE_SHOT_CLIPS = new Set(['Overhand throw', 'Overhand throw upper', 'Death', 'Jump takeoff', 'Hit']);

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
  const [poseReady, setPoseReady] = useState(false);

  const rootGroupRef = useRef(null);
  const mixerRef = useRef(null);
  const actionsRef = useRef({});
  const currentStateRef = useRef(null);
  const isThrowingRef = useRef(false);
  const activeThrowActionRef = useRef(null);
  const isHitRef = useRef(false);
  const isDeadRef = useRef(false);
  const wasGroundedRef = useRef(true);
  const prevHealthRef = useRef(health);
  const lastThrowTimeRef = useRef(0);
  const lastReleaseTimeRef = useRef(0);
  const rightHandRef = useRef(null);
  const snowballRef = useRef(null);

  const tmpHandWorld = useRef(new THREE.Vector3());
  const tmpHandLocal = useRef(new THREE.Vector3());

  const tex = useMemo(() => getPBRTextures(), []);
  const teamColor = team === 'blue' ? '#3668a8' : '#c81e32';
  const secondaryColor = team === 'blue' ? '#1f242d' : '#1b5e6b';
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

  // Clone skeleton cleanly & apply crisp anime cel-shaded battle-suit materials
  const model = useMemo(() => {
    if (!assets) return null;
    const cloned = cloneSkeleton(assets.template);
    cloned.scale.setScalar(assets.scale);
    cloned.position.set(0, assets.offsetY, 0);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: teamColor,
      roughness: 0.52,
      metalness: 0.14,
    });
    const jointMat = new THREE.MeshStandardMaterial({
      color: secondaryColor,
      roughness: 0.38,
      metalness: 0.38,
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
  }, [assets, teamColor, secondaryColor]);

  // Setup AnimationMixer & immediately evaluate Idle pose so she NEVER flashes T-pose!
  useEffect(() => {
    if (!model || !assets) return;

    const animRoot = findBone(model, 'root')?.parent || model;
    const mixer = new THREE.AnimationMixer(animRoot);
    mixerRef.current = mixer;

    const actions = {};
    for (const [clipName, clip] of Object.entries(assets.clips)) {
      const action = mixer.clipAction(clip, animRoot);
      if (ONE_SHOT_CLIPS.has(clipName)) {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      } else {
        action.setLoop(THREE.LoopRepeat, Infinity);
      }
      actions[clipName] = action;
    }
    actionsRef.current = actions;

    // Immediately activate Idle and step mixer once BEFORE revealing mesh (ZERO rest-pose flash!)
    const idleAction = actions['Idle'] || actions['Walk'] || Object.values(actions)[0];
    if (idleAction) {
      idleAction.reset();
      idleAction.enabled = true;
      idleAction.setEffectiveWeight(1);
      idleAction.setEffectiveTimeScale(1);
      idleAction.play();
      mixer.update(0.05);
      currentStateRef.current = idleAction.getClip()?.name || 'Idle';
    }
    setPoseReady(true);

    rightHandRef.current = findBone(model, 'hand_r');

    const onFinished = (e) => {
      if (e.action === activeThrowActionRef.current) {
        const wasUpper = e.action === actions['Overhand throw upper'];
        isThrowingRef.current = false;
        activeThrowActionRef.current = null;
        if (wasUpper) {
          e.action.fadeOut(0.08);
        } else {
          const resumeKey =
            currentStateRef.current && !ONE_SHOT_CLIPS.has(currentStateRef.current)
              ? currentStateRef.current
              : 'Idle';
          const resume = actions[resumeKey] || actions['Idle'];
          if (resume) {
            resume.reset().setEffectiveWeight(1).play();
            e.action.crossFadeTo(resume, 0.08, false);
          }
        }
      } else if (e.action === actions['Hit']) {
        isHitRef.current = false;
        const resumeKey =
          currentStateRef.current && !ONE_SHOT_CLIPS.has(currentStateRef.current)
            ? currentStateRef.current
            : 'Idle';
        const resume = actions[resumeKey] || actions['Idle'];
        if (resume) {
          resume.reset().setEffectiveWeight(1).play();
          e.action.crossFadeTo(resume, 0.08, false);
        }
      }
    };
    mixer.addEventListener('finished', onFinished);

    return () => {
      mixer.removeEventListener('finished', onFinished);
      mixer.stopAllAction();
      mixer.uncacheRoot(animRoot);
      mixerRef.current = null;
      actionsRef.current = {};
      rightHandRef.current = null;
      setPoseReady(false);
    };
  }, [model, assets]);

  // Trigger real `Overhand throw` animation
  useEffect(() => {
    if (!alive || !throwAnimTime || throwAnimTime === lastThrowTimeRef.current) return;
    lastThrowTimeRef.current = throwAnimTime;

    const actions = actionsRef.current;
    // Keep legs running/jogging/strafing smoothly by layering upper-body throw when moving!
    const useUpper = isMoving && actions['Overhand throw upper'];
    const throwAction = useUpper ? actions['Overhand throw upper'] : actions['Overhand throw'];
    if (!throwAction) return;

    isThrowingRef.current = true;
    activeThrowActionRef.current = throwAction;
    isHitRef.current = false;
    if (!useUpper) {
      Object.entries(actions).forEach(([k, act]) => {
        if (k !== 'Overhand throw' && k !== 'Overhand throw upper' && k !== 'Death') act.fadeOut(0.08);
      });
    }
    throwAction.reset();
    throwAction.enabled = true;
    throwAction.setEffectiveWeight(1);
    throwAction.timeScale = 2.4; // crisp 0.34s total throw — fast AND readable!
    throwAction.fadeIn(0.05).play();
  }, [throwAnimTime, alive]);

  // Trigger real `Hit` reaction when health drops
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
        hitAction.enabled = true;
        hitAction.setEffectiveWeight(1);
        hitAction.timeScale = 1.9;
        hitAction.fadeIn(0.05).play();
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
        deathAction.enabled = true;
        deathAction.setEffectiveWeight(1);
        deathAction.timeScale = 1.6;
        deathAction.fadeIn(0.08).play();
      }
      currentStateRef.current = 'Death';
    } else if (alive && isDeadRef.current) {
      isDeadRef.current = false;
      deathAction?.fadeOut(0.15);
      if (actions['Idle']) {
        actions['Idle'].reset().setEffectiveWeight(1).fadeIn(0.15).play();
        currentStateRef.current = 'Idle';
      }
    }
  }, [alive]);

  useFrame((_, rawDelta) => {
    const mixer = mixerRef.current;
    if (!mixer) return;
    const delta = Math.min(rawDelta, 0.05);
    const actions = actionsRef.current;

    const isFullBodyThrow = isThrowingRef.current && activeThrowActionRef.current === actions['Overhand throw'];
    if (alive && !isFullBodyThrow && !isHitRef.current) {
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
        const next = actions[desired];
        next.reset();
        next.enabled = true;
        next.setEffectiveWeight(1);
        next.play();
        if (prev && prev !== next) {
          prev.crossFadeTo(next, 0.08, false);
        }
        currentStateRef.current = desired;
      }

      const active = actions[currentStateRef.current];
      if (active) {
        if ((isAiming || isCrouching) && !isMoving && currentStateRef.current === 'Crouch walk') {
          active.timeScale = 0.04;
        } else if (currentStateRef.current === 'Walk' && moveForward < -0.15) {
          active.timeScale = -1.45;
        } else if (currentStateRef.current === 'Sprint') {
          active.timeScale = isSkating ? 1.6 : 1.42;
        } else if (currentStateRef.current === 'Jump takeoff') {
          active.timeScale = 1.6;
        } else if (currentStateRef.current === 'Idle') {
          active.timeScale = 1.1;
        } else {
          active.timeScale = 1.35;
        }
      }
    }

    mixer.update(delta);

    // Update full skeleton world matrices so `hand_r` is 100% current for this frame!
    const root = rootGroupRef.current;
    if (root) {
      root.updateMatrixWorld(true);
    }

    // Track right-hand bone position cleanly in local space (React StrictMode safe!)
    const handBone = rightHandRef.current;
    const sb = snowballRef.current;
    if (handBone && sb && root) {
      handBone.getWorldPosition(tmpHandWorld.current);
      tmpHandLocal.current.copy(tmpHandWorld.current);
      root.worldToLocal(tmpHandLocal.current);
      sb.position.copy(tmpHandLocal.current);
    }

    // Exact snowball release event at the REAL forward-whip peak of `female-mannequin-overhand-throw.glb`!
    // Data verified: 0-30% wind-up back, 60-72% forward snap release -> RELEASE_AT = 0.62 (~210ms at 2.4x)
    const throwAction = activeThrowActionRef.current || actions['Overhand throw'];
    if (alive && isThrowingRef.current && throwAction && throwAction.getClip()) {
      const duration = Math.max(0.01, throwAction.getClip().duration);
      const progress = throwAction.time / duration;
      const RELEASE_AT = 0.62;

      if (progress >= RELEASE_AT && lastReleaseTimeRef.current !== throwAnimTime) {
        lastReleaseTimeRef.current = throwAnimTime;
        if (onThrowRelease && handBone) {
          handBone.getWorldPosition(tmpHandWorld.current);
          onThrowRelease({
            x: tmpHandWorld.current.x,
            y: tmpHandWorld.current.y,
            z: tmpHandWorld.current.z,
          });
        }
      }

      if (sb) {
        sb.visible = progress < RELEASE_AT || progress > 0.88;
      }
    } else if (sb) {
      sb.visible = alive;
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
    <group ref={rootGroupRef}>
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
        <ringGeometry args={[0.4, 0.52, 24]} />
        <meshBasicMaterial color={accentColor} transparent opacity={0.75} depthWrite={false} />
      </mesh>

      {/* Lightweight contact shadow disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <circleGeometry args={[0.44, 16]} />
        <meshBasicMaterial color="#0f172a" transparent opacity={0.3} depthWrite={false} />
      </mesh>

      {/* Spawn protection aura */}
      {spawnProtected && alive && (
        <mesh position={[0, 0.95, 0]}>
          <sphereGeometry args={[1.0, 14, 14]} />
          <meshBasicMaterial color={accentColor} transparent opacity={0.22} wireframe />
        </mesh>
      )}

      {/* Complete 11-Animation Female Mannequin Model (hidden until Idle pose is evaluated) */}
      <primitive object={model} visible={poseReady} />

      {/* Properly sized palm snowball following `hand_r` smoothly in useFrame */}
      <mesh ref={snowballRef} position={[0, 1, 0]}>
        <sphereGeometry args={[0.09, 10, 10]} />
        <meshStandardMaterial
          map={tex.snowballMap}
          bumpMap={tex.snowBump}
          bumpScale={0.04}
          color="#f2f6fa"
          roughness={0.86}
        />
      </mesh>
    </group>
  );
}
