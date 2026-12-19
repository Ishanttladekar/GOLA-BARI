import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import * as THREE from 'three';
import { getPBRTextures } from './pbrTextures.js';
import AnimeCharacter from './AnimeCharacter.jsx';

const BASE = '/models/mixamo/';

const CORE_CLIPS = {
  idle: 'Breathing_Idle.fbx',
  run: 'Running.fbx',
  walk: 'Walking.fbx',
  throw: 'Goalie_Throw.fbx',
};

const EXTRA_CLIPS = {
  standingIdle: 'Standing_Idle.fbx',
  sprint: 'Sprint.fbx',
  walkBack: 'Happy_Walk_Backward.fbx',
  jump: 'Jump.fbx',
  crouchIdle: 'Crouching_Idle.fbx',
  crouchWalk: 'Crouched_Walking.fbx',
  crawl: 'Crawling.fbx',
  strafeLeft: 'Left_Strafe.fbx',
  strafeRight: 'Right_Strafe.fbx',
  jogStrafeLeft: 'Jog_Strafe_Left.fbx',
  jogStrafeRight: 'Jog_Strafe_Right.fbx',
};

// Shared module-level cache so all players/bots share one download & parse
let coreAssetsPromise = null;
const extraClipsCache = {};
let extraLoadStarted = false;

function stripRootMotionXZ(clip, newName) {
  const cloned = clip.clone();
  cloned.name = newName;
  cloned.tracks = cloned.tracks.map((track) => {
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

const UPPER_BODY_RE = /(spine|neck|head|shoulder|arm|hand|thumb|index|middle|ring|pinky)/i;

function makeUpperBodyClip(clip, newName) {
  const cloned = clip.clone();
  cloned.name = newName;
  cloned.tracks = cloned.tracks.filter((t) => UPPER_BODY_RE.test(t.name));
  return cloned;
}

function pickBestClip(fbx) {
  const anims = fbx?.animations || [];
  // Skip empty 'Take 001 (0 tracks)' clips — Breathing_Idle.fbx puts Take 001 at index 0!
  return (
    anims.find((a) => /mixamo/i.test(a.name) && a.tracks.length > 0 && a.duration > 0) ||
    anims
      .filter((a) => a.tracks.length > 0 && a.duration > 0)
      .sort((a, b) => b.tracks.length - a.tracks.length)[0] ||
    null
  );
}

function loadCoreAssets() {
  if (coreAssetsPromise) return coreAssetsPromise;

  const loader = new FBXLoader();
  coreAssetsPromise = Promise.all(
    Object.entries(CORE_CLIPS).map(async ([key, file]) => {
      const fbx = await loader.loadAsync(BASE + file);
      return [key, fbx];
    })
  ).then((entries) => {
    const map = Object.fromEntries(entries);
    const template = map.idle || map.run;

    const box = new THREE.Box3().setFromObject(template);
    const size = new THREE.Vector3();
    box.getSize(size);
    const targetHeight = 1.82;
    const scale = size.y > 0.01 ? targetHeight / size.y : 0.01;
    const offsetY = -box.min.y * scale;

    const clips = {};
    for (const [key, fbx] of entries) {
      const raw = pickBestClip(fbx);
      if (raw) clips[key] = stripRootMotionXZ(raw, key);
    }
    if (clips.throw) {
      clips.throwUpper = makeUpperBodyClip(clips.throw, 'throwUpper');
    }

    return { template, scale, offsetY, clips };
  });

  return coreAssetsPromise;
}

function preloadExtraClips(onClipReady) {
  if (extraLoadStarted) {
    Object.entries(extraClipsCache).forEach(([k, c]) => onClipReady(k, c));
    return;
  }
  extraLoadStarted = true;
  const loader = new FBXLoader();
  Object.entries(EXTRA_CLIPS).forEach(([key, file]) => {
    loader
      .loadAsync(BASE + file)
      .then((fbx) => {
        const raw = pickBestClip(fbx);
        if (!raw) return;
        const clip = stripRootMotionXZ(raw, key);
        extraClipsCache[key] = clip;
        onClipReady(key, clip);
      })
      .catch(() => {});
  });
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
  isCrouching = false,
  isProne = false,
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

  const mixerRef = useRef(null);
  const actionsRef = useRef({});
  const currentStateRef = useRef(null);
  const isThrowingRef = useRef(false);
  const activeThrowActionRef = useRef(null);
  const wasGroundedRef = useRef(true);
  const rightHandRef = useRef(null);
  const snowballRef = useRef(null);
  const lastThrowTimeRef = useRef(0);
  const lastReleaseTimeRef = useRef(0);
  const tmpWorldPos = useRef(new THREE.Vector3());

  const tex = useMemo(() => getPBRTextures(), []);
  const teamColor = team === 'blue' ? '#3668a8' : '#c81e32';
  const secondaryColor = team === 'blue' ? '#1f242d' : '#1b5e6b';
  const accentColor = team === 'blue' ? '#38bdf8' : '#fb7185';

  useEffect(() => {
    let active = true;
    loadCoreAssets()
      .then((res) => {
        if (active) setAssets(res);
      })
      .catch((err) => {
        console.warn('[MixamoCharacter] Core FBX load failed:', err);
        if (active) setLoadFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Clone skeleton per player & apply crisp anime cel-shaded team materials (no shadow double-skinning!)
  const model = useMemo(() => {
    if (!assets) return null;
    const cloned = cloneSkeleton(assets.template);
    cloned.scale.setScalar(assets.scale);
    cloned.position.set(0, assets.offsetY, 0);

    const primaryMat = new THREE.MeshLambertMaterial({
      color: teamColor,
    });
    const darkMat = new THREE.MeshLambertMaterial({
      color: secondaryColor,
    });

    cloned.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
        obj.frustumCulled = false;
        const lower = (obj.name || '').toLowerCase();
        if (lower.includes('joint') || lower.includes('pants') || lower.includes('shoe')) {
          obj.material = darkMat;
        } else {
          obj.material = primaryMat;
        }
      }
    });

    return cloned;
  }, [assets, teamColor, secondaryColor]);

  // Setup AnimationMixer + core clips + lazy-load remaining 8 directional clips + RightHand snowball
  useEffect(() => {
    if (!model || !assets) return;

    const mixer = new THREE.AnimationMixer(model);
    mixerRef.current = mixer;
    const actions = {};

    const registerClip = (key, clip) => {
      if (!clip || actions[key]) return;
      const action = mixer.clipAction(clip);
      if (key === 'throw' || key === 'throwUpper' || key === 'jump') {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      } else {
        action.setLoop(THREE.LoopRepeat, Infinity);
      }
      actions[key] = action;
    };

    Object.entries(assets.clips).forEach(([k, c]) => registerClip(k, c));
    Object.entries(extraClipsCache).forEach(([k, c]) => registerClip(k, c));
    actionsRef.current = actions;

    // Start in Standing Idle & evaluate immediately BEFORE revealing mesh (zero rest-pose flash!)
    if (actions.idle) {
      actions.idle.reset().setEffectiveWeight(1).play();
      mixer.update(0.05);
      currentStateRef.current = 'idle';
    } else if (actions.run) {
      actions.run.reset().setEffectiveWeight(1).play();
      mixer.update(0.05);
      currentStateRef.current = 'run';
    }
    setPoseReady(true);

    // Lazily stream remaining 8 directional clips in background
    preloadExtraClips((key, clip) => {
      if (mixerRef.current === mixer) {
        registerClip(key, clip);
      }
    });

    const onFinished = (e) => {
      if (e.action === activeThrowActionRef.current) {
        const wasUpper = e.action === actions.throwUpper;
        isThrowingRef.current = false;
        activeThrowActionRef.current = null;
        if (wasUpper) {
          e.action.fadeOut(0.08);
        } else {
          const resumeKey = currentStateRef.current && currentStateRef.current !== 'throw'
            ? currentStateRef.current
            : 'idle';
          const resume = actions[resumeKey] || actions.idle;
          if (resume) {
            resume.reset().setEffectiveWeight(1).play();
            e.action.crossFadeTo(resume, 0.08, false);
          }
        }
      }
    };
    mixer.addEventListener('finished', onFinished);

    // Attach snowball directly to the real Mixamo RightHand bone
    const handBone = findRightHandBone(model);
    rightHandRef.current = handBone;
    const sb = snowballRef.current;
    if (handBone && sb) {
      handBone.add(sb);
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
      actionsRef.current = {};
    };
  }, [model, assets]);

  // Trigger Goalie_Throw.fbx immediately on throw click
  useEffect(() => {
    if (!alive || !throwAnimTime || throwAnimTime === lastThrowTimeRef.current) return;
    lastThrowTimeRef.current = throwAnimTime;

    const actions = actionsRef.current;
    // Keep legs running smoothly by layering upper-body throw clip when moving!
    const useUpper = isMoving && actions.throwUpper;
    const throwAction = useUpper ? actions.throwUpper : actions.throw;
    if (!throwAction) return;

    isThrowingRef.current = true;
    activeThrowActionRef.current = throwAction;
    if (!useUpper) {
      Object.entries(actions).forEach(([k, act]) => {
        if (k !== 'throw' && k !== 'throwUpper') act.fadeOut(0.08);
      });
    }
    throwAction.reset();
    throwAction.enabled = true;
    throwAction.setEffectiveWeight(1);
    throwAction.timeScale = 4.2; // crisp ~0.9s throw on 3.83s Goalie_Throw.fbx
    throwAction.fadeIn(0.05).play();
  }, [throwAnimTime, alive]);

  useFrame((_, rawDelta) => {
    const mixer = mixerRef.current;
    if (!alive || !mixer) return;
    const delta = Math.min(rawDelta, 0.05);
    const actions = actionsRef.current;

    // Pick best matching clip across all 12+ Mixamo animations!
    // Keeps lower-body running/sprinting during upper-body throw!
    const isFullBodyThrow = isThrowingRef.current && activeThrowActionRef.current === actions.throw;
    if (!isFullBodyThrow) {
      let desired = 'idle';
      const isStrafing = Math.abs(moveRight) > 0.35 && Math.abs(moveForward) < 0.35;

      if (!isGrounded && actions.jump) {
        desired = 'jump';
      } else if (isProne && actions.crawl) {
        desired = 'crawl';
      } else if ((isAiming || isCrouching) && isMoving) {
        desired = actions.crouchWalk ? 'crouchWalk' : 'walk';
      } else if (isAiming || isCrouching) {
        desired = actions.crouchIdle ? 'crouchIdle' : actions.crouchWalk ? 'crouchWalk' : 'idle';
      } else if (isMoving) {
        if (isStrafing) {
          if (moveRight > 0) {
            desired =
              (isSprinting && actions.jogStrafeRight) || actions.strafeRight
                ? isSprinting && actions.jogStrafeRight
                  ? 'jogStrafeRight'
                  : 'strafeRight'
                : 'walk';
          } else {
            desired =
              (isSprinting && actions.jogStrafeLeft) || actions.strafeLeft
                ? isSprinting && actions.jogStrafeLeft
                  ? 'jogStrafeLeft'
                  : 'strafeLeft'
                : 'walk';
          }
        } else if (moveForward < -0.15) {
          desired = actions.walkBack ? 'walkBack' : 'walk';
        } else if (isSprinting || isSkating) {
          desired = actions.sprint ? 'sprint' : 'run';
        } else {
          desired = actions.run ? 'run' : 'walk';
        }
      }

      const justTookOff = wasGroundedRef.current && !isGrounded;
      wasGroundedRef.current = isGrounded;

      if (actions[desired] && (desired !== currentStateRef.current || justTookOff)) {
        const prev = currentStateRef.current ? actions[currentStateRef.current] : null;
        const next = actions[desired];
        next.reset().setEffectiveWeight(1).play();
        if (prev && prev !== next) {
          prev.crossFadeTo(next, 0.08, false);
        }
        currentStateRef.current = desired;
      }

      // Fine-tune speed (snappy, fast PUBG-style responsiveness)
      const active = actions[currentStateRef.current];
      if (active) {
        if (currentStateRef.current === 'crawl') {
          active.timeScale = isMoving ? (moveForward < -0.15 ? -1.25 : 1.35) : 0.04;
        } else if ((isAiming || isCrouching) && !isMoving && currentStateRef.current === 'crouchWalk') {
          active.timeScale = 0.04;
        } else if (currentStateRef.current === 'sprint') {
          active.timeScale = isSkating ? 1.6 : 1.42;
        } else if (currentStateRef.current === 'jump') {
          active.timeScale = 1.6;
        } else if (currentStateRef.current === 'idle') {
          active.timeScale = 1.1;
        } else {
          active.timeScale = 1.35;
        }
      }
    }

    mixer.update(delta);

    // Exact animation release event from Mixamo RightHand bone with fresh world matrix
    const throwAction = activeThrowActionRef.current || actions.throw;
    if (isThrowingRef.current && throwAction && throwAction.getClip()) {
      const duration = Math.max(0.01, throwAction.getClip().duration);
      const progress = throwAction.time / duration;
      const RELEASE_AT = 0.44;

      if (progress >= RELEASE_AT && lastReleaseTimeRef.current !== throwAnimTime) {
        lastReleaseTimeRef.current = throwAnimTime;
        const handBone = rightHandRef.current;
        if (onThrowRelease && handBone) {
          model?.updateMatrixWorld(true);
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
      {/* Overhead Name & Health Bar */}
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

      {/* Team ring under feet */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]}>
        <ringGeometry args={[0.42, 0.54, 24]} />
        <meshBasicMaterial color={accentColor} transparent opacity={0.75} depthWrite={false} />
      </mesh>

      {/* Contact shadow disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <circleGeometry args={[0.48, 16]} />
        <meshBasicMaterial color="#0f172a" transparent opacity={0.28} depthWrite={false} />
      </mesh>

      {/* Spawn protection aura */}
      {spawnProtected && (
        <mesh position={[0, 0.95, 0]}>
          <sphereGeometry args={[1.0, 14, 14]} />
          <meshBasicMaterial color={accentColor} transparent opacity={0.22} wireframe />
        </mesh>
      )}

      {/* Full 12+ Animation Mixamo Human Model (hidden until Idle pose is evaluated) */}
      <primitive object={model} visible={poseReady} />

      {/* Snowball attached directly to real Mixamo RightHand bone */}
      <mesh ref={snowballRef}>
        <sphereGeometry args={[0.115, 8, 8]} />
        <meshLambertMaterial map={tex.snowballMap} color="#f2f6fa" />
      </mesh>
    </group>
  );
}
