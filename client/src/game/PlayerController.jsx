import React, { useRef, useEffect, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { RigidBody, CapsuleCollider } from '@react-three/rapier';
import * as THREE from 'three';
import AnimeCharacter from './AnimeCharacter.jsx';
import { PLAYER_CONFIG, WEAPON_CONFIG } from '@shared/constants.js';

export default function PlayerController({
  spawnPos = { x: 0, y: 1, z: -32, yaw: 0 },
  team = 'blue',
  variant = 'yuki',
  alive = true,
  isSkating = false,
  spawnProtected = false,
  isPaused = false,
  onThrowSnowball,
  onPositionUpdate,
  onInteractPickup,
  touchInputRef,
  onAimChange,
}) {
  const rbRef = useRef();
  const modelGroupRef = useRef();
  const { camera, gl } = useThree();

  const keys = useRef({});
  const yaw = useRef(spawnPos.yaw || 0);
  const pitch = useRef(0.22);
  const isAiming = useRef(false);
  const lastThrowTime = useRef(0);
  const lastFootstepTime = useRef(0);
  const charYaw = useRef(spawnPos.yaw || 0);

  const [animState, setAnimState] = useState({
    isMoving: false,
    isSprinting: false,
    isGrounded: true,
    throwAnimTime: 0,
  });

  // Reset position on respawn
  useEffect(() => {
    if (rbRef.current && alive) {
      rbRef.current.setTranslation({ x: spawnPos.x, y: spawnPos.y, z: spawnPos.z }, true);
      rbRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
      yaw.current = spawnPos.yaw || 0;
      charYaw.current = spawnPos.yaw || 0;
    }
  }, [spawnPos.x, spawnPos.y, spawnPos.z, spawnPos.yaw, alive]);

  // Keyboard & Mouse listeners
  useEffect(() => {
    const onKeyDown = (e) => {
      keys.current[e.code] = true;
      if (e.code === 'KeyE' && !isPaused && alive) {
        onInteractPickup?.();
      }
    };
    const onKeyUp = (e) => {
      keys.current[e.code] = false;
    };

    const onMouseMove = (e) => {
      if (document.pointerLockElement !== gl.domElement || isPaused) return;
      const sens = isAiming.current ? 0.0014 : 0.0022;
      yaw.current -= e.movementX * sens;
      pitch.current = THREE.MathUtils.clamp(
        pitch.current + e.movementY * sens,
        -0.45,
        0.95
      );
    };

    const onMouseDown = (e) => {
      if (isPaused || !alive) return;
      if (document.pointerLockElement !== gl.domElement) {
        // Request pointer lock on canvas click
        if (e.target === gl.domElement) {
          gl.domElement.requestPointerLock?.();
        }
        return;
      }
      if (e.button === 0) {
        // Left click: Throw snowball
        triggerThrow();
      } else if (e.button === 2) {
        isAiming.current = true;
        onAimChange?.(true);
      }
    };

    const onMouseUp = (e) => {
      if (e.button === 2) {
        isAiming.current = false;
        onAimChange?.(false);
      }
    };

    const onContextMenu = (e) => e.preventDefault();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('contextmenu', onContextMenu);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('contextmenu', onContextMenu);
    };
  }, [gl.domElement, isPaused, alive, onInteractPickup, onAimChange]);

  const triggerThrow = () => {
    const now = performance.now();
    if (now - lastThrowTime.current < WEAPON_CONFIG.SNOWBALL_COOLDOWN_MS) return;
    if (!rbRef.current || !alive) return;

    lastThrowTime.current = now;
    setAnimState((prev) => ({ ...prev, throwAnimTime: now }));

    // Face camera direction when throwing
    charYaw.current = yaw.current;

    const pos = rbRef.current.translation();
    // Compute forward direction from camera yaw & pitch
    const dir = new THREE.Vector3(0, 0, 1);
    const euler = new THREE.Euler(-pitch.current * 0.85, yaw.current, 0, 'YXZ');
    dir.applyEuler(euler).normalize();

    const origin = {
      x: pos.x + dir.x * 0.7,
      y: pos.y + 1.35 + dir.y * 0.4,
      z: pos.z + dir.z * 0.7,
    };

    onThrowSnowball?.(origin, { x: dir.x, y: dir.y, z: dir.z });
  };

  // Expose throw trigger for mobile touch button
  useEffect(() => {
    if (touchInputRef) {
      touchInputRef.current.triggerThrow = triggerThrow;
    }
  });

  useFrame((_, delta) => {
    if (!rbRef.current) return;
    const pos = rbRef.current.translation();
    const vel = rbRef.current.linvel();

    // Apply touch look deltas if present
    if (touchInputRef?.current) {
      const ti = touchInputRef.current;
      if (ti.lookDeltaX || ti.lookDeltaY) {
        yaw.current -= ti.lookDeltaX * 0.004;
        pitch.current = THREE.MathUtils.clamp(pitch.current + ti.lookDeltaY * 0.004, -0.45, 0.95);
        ti.lookDeltaX = 0;
        ti.lookDeltaY = 0;
      }
    }

    const isGrounded = Math.abs(vel.y) < 0.35 && pos.y < 2.5;
    let moveX = 0;
    let moveZ = 0;

    if (alive && !isPaused) {
      if (keys.current['KeyW'] || keys.current['ArrowUp']) moveZ += 1;
      if (keys.current['KeyS'] || keys.current['ArrowDown']) moveZ -= 1;
      if (keys.current['KeyA'] || keys.current['ArrowLeft']) moveX += 1;
      if (keys.current['KeyD'] || keys.current['ArrowRight']) moveX -= 1;

      if (touchInputRef?.current) {
        moveX -= touchInputRef.current.moveX || 0;
        moveZ += touchInputRef.current.moveY || 0;
      }
    }

    const hasInput = Math.hypot(moveX, moveZ) > 0.05;
    const sprinting = !!(keys.current['ShiftLeft'] || keys.current['ShiftRight'] || touchInputRef?.current?.sprint);

    let speed = PLAYER_CONFIG.WALK_SPEED;
    if (isSkating) speed = PLAYER_CONFIG.SKATE_SPEED;
    else if (sprinting) speed = PLAYER_CONFIG.SPRINT_SPEED;

    if (hasInput && alive && !isPaused) {
      const forward = new THREE.Vector3(Math.sin(yaw.current), 0, Math.cos(yaw.current));
      const right = new THREE.Vector3(Math.cos(yaw.current), 0, -Math.sin(yaw.current));
      const moveVec = new THREE.Vector3()
        .addScaledVector(forward, moveZ)
        .addScaledVector(right, moveX)
        .normalize()
        .multiplyScalar(speed);

      rbRef.current.setLinvel({ x: moveVec.x, y: vel.y, z: moveVec.z }, true);

      // Smoothly rotate character toward movement or aim direction
      const targetYaw = isAiming.current ? yaw.current : Math.atan2(moveVec.x, moveVec.z);
      let diff = targetYaw - charYaw.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      charYaw.current += diff * Math.min(1, delta * 12);
    } else {
      rbRef.current.setLinvel({ x: vel.x * 0.75, y: vel.y, z: vel.z * 0.75 }, true);
      if (isAiming.current) {
        charYaw.current = yaw.current;
      }
    }

    // Jump
    const wantJump = keys.current['Space'] || touchInputRef?.current?.jump;
    if (wantJump && isGrounded && alive && !isPaused) {
      rbRef.current.setLinvel({ x: vel.x, y: PLAYER_CONFIG.JUMP_VELOCITY, z: vel.z }, true);
      if (touchInputRef?.current) touchInputRef.current.jump = false;
    }

    // Rotate visual character group
    if (modelGroupRef.current) {
      modelGroupRef.current.rotation.y = charYaw.current;
    }

    // Update animation state only when changed
    if (
      animState.isMoving !== hasInput ||
      animState.isSprinting !== sprinting ||
      animState.isGrounded !== isGrounded
    ) {
      setAnimState((prev) => ({
        ...prev,
        isMoving: hasInput,
        isSprinting: sprinting,
        isGrounded,
      }));
    }

    // Smooth third-person camera behind & slightly right-shoulder
    const camDist = isAiming.current ? 3.2 : 5.2;
    const shoulderOffset = isAiming.current ? 0.65 : 0.45;
    const targetFov = isAiming.current ? 46 : 60;
    if (Math.abs(camera.fov - targetFov) > 0.2) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, delta * 10);
      camera.updateProjectionMatrix();
    }

    const camForward = new THREE.Vector3(
      Math.sin(yaw.current) * Math.cos(pitch.current),
      -Math.sin(pitch.current),
      Math.cos(yaw.current) * Math.cos(pitch.current)
    );
    const camRight = new THREE.Vector3(Math.cos(yaw.current), 0, -Math.sin(yaw.current));

    const focusPoint = new THREE.Vector3(pos.x, pos.y + 1.45, pos.z).addScaledVector(
      camRight,
      -shoulderOffset
    );
    const desiredCamPos = focusPoint.clone().addScaledVector(camForward, -camDist);
    desiredCamPos.y = Math.max(0.5, desiredCamPos.y);

    camera.position.lerp(desiredCamPos, Math.min(1, delta * 16));
    camera.lookAt(focusPoint.clone().addScaledVector(camForward, 8));

    // Report state to parent / network
    onPositionUpdate?.({
      x: pos.x,
      y: pos.y,
      z: pos.z,
      yaw: charYaw.current,
      pitch: pitch.current,
      isMoving: hasInput,
      isSprinting: sprinting,
      isGrounded,
      now: performance.now(),
      lastFootstepTime,
    });
  });

  return (
    <RigidBody
      ref={rbRef}
      colliders={false}
      mass={1}
      type="dynamic"
      position={[spawnPos.x, spawnPos.y, spawnPos.z]}
      enabledRotations={[false, false, false]}
      linearDamping={0.4}
    >
      <CapsuleCollider args={[0.45, 0.42]} position={[0, 0.9, 0]} />
      <group ref={modelGroupRef}>
        <AnimeCharacter
          team={team}
          variant={variant}
          isMoving={animState.isMoving}
          isSprinting={animState.isSprinting}
          isSkating={isSkating}
          isGrounded={animState.isGrounded}
          throwAnimTime={animState.throwAnimTime}
          spawnProtected={spawnProtected}
          alive={alive}
        />
      </group>
    </RigidBody>
  );
}
