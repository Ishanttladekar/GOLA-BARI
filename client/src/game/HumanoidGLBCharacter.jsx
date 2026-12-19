import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, useAnimations } from '@react-three/drei';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import * as THREE from 'three';

const RIGHT_HAND_BONE_CANDIDATES = [
  'mixamorigRightHand',
  'mixamorig:RightHand',
  'RightHand',
  'hand_r',
  'Hand_R',
  'right_hand',
  'Bip01 R Hand',
];

const CLIP_ALIASES = {
  idle: ['idle', 'standing', 'breathing'],
  walk: ['walk', 'walking', 'walk_forward'],
  walkBackward: ['walkbackward', 'walk_backward', 'backward'],
  run: ['run', 'running'],
  sprint: ['sprint', 'fast_run', 'fast run'],
  strafeLeft: ['strafeleft', 'strafe_left', 'left strafe'],
  strafeRight: ['straferight', 'strafe_right', 'right strafe'],
  jump: ['jump', 'jumping'],
  fall: ['fall', 'falling', 'air'],
  land: ['land', 'landing'],
  aim: ['aim', 'aimidle', 'aim_idle'],
  throw: ['throw', 'grenade', 'toss', 'throw_snowball'],
};

function findClipName(actions, stateKey) {
  const keys = Object.keys(actions || {});
  if (keys.length === 0) return null;
  const aliases = CLIP_ALIASES[stateKey] || [stateKey];
  for (const alias of aliases) {
    const exact = keys.find((k) => k.toLowerCase() === alias);
    if (exact) return exact;
  }
  for (const alias of aliases) {
    const partial = keys.find((k) => k.toLowerCase().includes(alias));
    if (partial) return partial;
  }
  return null;
}

export function HumanoidGLBCharacter({
  modelUrl = '/models/character.glb',
  isMoving = false,
  isSprinting = false,
  isGrounded = true,
  isAiming = false,
  moveForward = 0,
  moveRight = 0,
  throwAnimTime = 0,
  onThrowRelease,
  alive = true,
}) {
  const groupRef = useRef();
  const snowballRef = useRef();
  const rightHandBoneRef = useRef(null);
  const currentActionRef = useRef(null);
  const lastReleaseTimeRef = useRef(0);
  const tmpWorldPos = useRef(new THREE.Vector3());

  const gltf = useGLTF(modelUrl);

  // Clone skeleton per player so multiple players/bots don't share bones
  const clonedScene = useMemo(() => {
    const clone = cloneSkeleton(gltf.scene);
    clone.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
      if (!rightHandBoneRef.current && obj.isBone) {
        const lower = obj.name.toLowerCase();
        if (RIGHT_HAND_BONE_CANDIDATES.some((n) => n.toLowerCase() === lower)) {
          rightHandBoneRef.current = obj;
        }
      }
    });
    return clone;
  }, [gltf.scene]);

  const { actions } = useAnimations(gltf.animations, groupRef);

  // Attach snowball directly to the real right-hand bone!
  useEffect(() => {
    const bone = rightHandBoneRef.current;
    const sb = snowballRef.current;
    if (bone && sb) {
      bone.add(sb);
      sb.position.set(0, 0.08, 0.05);
      return () => {
        bone.remove(sb);
      };
    }
  }, [clonedScene]);

  useFrame(() => {
    if (!alive || !actions) return;

    const now = performance.now();
    const THROW_MS = 560;
    const RELEASE_AT = 0.44;
    const elapsedThrow = now - throwAnimTime;
    const isThrowing = throwAnimTime > 0 && elapsedThrow >= 0 && elapsedThrow < THROW_MS;
    const throwProgress = isThrowing ? elapsedThrow / THROW_MS : 0;

    // Pick target animation state
    let targetState = 'idle';
    if (isThrowing) {
      targetState = 'throw';
    } else if (!isGrounded) {
      targetState = 'jump';
    } else if (isAiming && !isMoving) {
      targetState = 'aim';
    } else if (isMoving) {
      if (isSprinting && moveForward >= 0) targetState = 'sprint';
      else if (Math.abs(moveRight) > 0.35 && Math.abs(moveForward) < 0.35) {
        targetState = moveRight > 0 ? 'strafeRight' : 'strafeLeft';
      } else if (moveForward < -0.15) targetState = 'walkBackward';
      else if (isAiming) targetState = 'walk';
      else targetState = 'run';
    }

    const clipName =
      findClipName(actions, targetState) ||
      findClipName(actions, 'run') ||
      findClipName(actions, 'walk') ||
      findClipName(actions, 'idle');

    if (clipName && actions[clipName]) {
      const nextAction = actions[clipName];
      if (currentActionRef.current !== nextAction) {
        nextAction.reset();
        if (targetState === 'throw') {
          nextAction.setLoop(THREE.LoopOnce, 1);
          nextAction.clampWhenFinished = true;
          nextAction.fadeIn(0.1).play();
        } else {
          nextAction.setLoop(THREE.LoopRepeat, Infinity);
          nextAction.fadeIn(0.18).play();
        }
        currentActionRef.current?.fadeOut(0.18);
        currentActionRef.current = nextAction;
      }
    }

    // Fire exact release event from the real right-hand bone!
    if (isThrowing && throwProgress >= RELEASE_AT && lastReleaseTimeRef.current !== throwAnimTime) {
      lastReleaseTimeRef.current = throwAnimTime;
      const bone = rightHandBoneRef.current;
      if (onThrowRelease && bone) {
        bone.updateWorldMatrix(true, false);
        bone.getWorldPosition(tmpWorldPos.current);
        onThrowRelease({
          x: tmpWorldPos.current.x,
          y: tmpWorldPos.current.y,
          z: tmpWorldPos.current.z,
        });
      }
    }

    if (snowballRef.current) {
      snowballRef.current.visible = !isThrowing || throwProgress < RELEASE_AT || throwProgress > 0.9;
    }
  });

  if (!alive) return null;

  return (
    <group ref={groupRef}>
      <primitive object={clonedScene} />
      <mesh ref={snowballRef}>
        <sphereGeometry args={[0.11, 10, 10]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.35} />
      </mesh>
    </group>
  );
}
