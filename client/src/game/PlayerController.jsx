import React, { useRef, useEffect, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { RigidBody, CapsuleCollider } from '@react-three/rapier';
import * as THREE from 'three';
import MixamoCharacter from './MixamoCharacter.jsx';
import FemaleMannequinCharacter from './FemaleMannequinCharacter.jsx';
import { PLAYER_CONFIG, WEAPON_CONFIG, MATCH_CONFIG, ARENA_CONFIG } from '@shared/constants.js';
import { MAP_OBSTACLES } from '@shared/mapData.js';

// Fast obstacle/wall check so the over-the-shoulder camera never clips inside cover
function resolveCameraWallCollision(origin, desired, out) {
  out.copy(desired);
  const steps = 6;
  const pad = 0.45;
  const half = ARENA_CONFIG.HALF_SIZE - 0.35;

  for (let i = 1; i <= steps; i++) {
    const frac = i / steps;
    const tx = origin.x + (desired.x - origin.x) * frac;
    const ty = origin.y + (desired.y - origin.y) * frac;
    const tz = origin.z + (desired.z - origin.z) * frac;

    let blocked = Math.abs(tx) > half || Math.abs(tz) > half;
    if (!blocked) {
      for (let j = 0; j < MAP_OBSTACLES.length; j++) {
        const obs = MAP_OBSTACLES[j];
        if (
          tx >= obs.x - obs.w / 2 - pad &&
          tx <= obs.x + obs.w / 2 + pad &&
          ty >= obs.y - obs.h / 2 - pad &&
          ty <= obs.y + obs.h / 2 + pad &&
          tz >= obs.z - obs.d / 2 - pad &&
          tz <= obs.z + obs.d / 2 + pad
        ) {
          blocked = true;
          break;
        }
      }
    }

    if (blocked) {
      const safeFrac = Math.max(0.28, (i - 1) / steps);
      out.set(
        origin.x + (desired.x - origin.x) * safeFrac,
        Math.max(0.6, origin.y + (desired.y - origin.y) * safeFrac),
        origin.z + (desired.z - origin.z) * safeFrac
      );
      return out;
    }
  }

  out.y = Math.max(0.6, out.y);
  return out;
}

export default function PlayerController({
  spawnPos = { x: 0, y: 1, z: -32, yaw: 0 },
  team = 'blue',
  variant = 'yuki',
  alive = true,
  health = 100,
  ammo = MATCH_CONFIG.MAX_SNOWBALLS,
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
  const pitch = useRef(0.06);
  const isAiming = useRef(false);
  const isCrouching = useRef(false);
  const isProne = useRef(false);
  const lastThrowTime = useRef(0);
  const lastFootstepTime = useRef(0);
  const charYaw = useRef(spawnPos.yaw || 0);
  const pendingAimTargetRef = useRef(null);
  const ammoRef = useRef(ammo);
  ammoRef.current = ammo;

  // Reusable math objects (zero per-frame allocations in useFrame)
  const vecs = useRef({
    forward: new THREE.Vector3(),
    right: new THREE.Vector3(),
    move: new THREE.Vector3(),
    camForward: new THREE.Vector3(),
    camRight: new THREE.Vector3(),
    focus: new THREE.Vector3(),
    desiredCam: new THREE.Vector3(),
    safeCam: new THREE.Vector3(),
    lookTarget: new THREE.Vector3(),
  });

  const [animState, setAnimState] = useState({
    isMoving: false,
    isSprinting: false,
    isGrounded: true,
    isAiming: false,
    isCrouching: false,
    isProne: false,
    moveForward: 0,
    moveRight: 0,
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
      } else if (e.code === 'KeyC' && !e.repeat && !isPaused && alive) {
        isCrouching.current = !isCrouching.current;
        if (isCrouching.current) isProne.current = false;
        setAnimState((prev) => ({
          ...prev,
          isCrouching: isCrouching.current,
          isProne: isProne.current,
        }));
      } else if (e.code === 'KeyZ' && !e.repeat && !isPaused && alive) {
        isProne.current = !isProne.current;
        if (isProne.current) isCrouching.current = false;
        setAnimState((prev) => ({
          ...prev,
          isCrouching: isCrouching.current,
          isProne: isProne.current,
        }));
      }
    };
    const onKeyUp = (e) => {
      keys.current[e.code] = false;
    };

    const onMouseMove = (e) => {
      if (document.pointerLockElement !== gl.domElement || isPaused) return;
      const sens = isAiming.current ? 0.0009 : 0.0022;
      yaw.current -= e.movementX * sens;
      pitch.current = THREE.MathUtils.clamp(
        pitch.current + e.movementY * sens,
        -0.45,
        0.95
      );
    };

    const onMouseDown = (e) => {
      if (isPaused || !alive) return;
      // Ignore clicks on UI buttons
      if (e.target && e.target.closest?.('button')) return;

      if (e.button === 0) {
        // Lock pointer on canvas click if not locked yet, AND still throw immediately!
        if (document.pointerLockElement !== gl.domElement && e.target === gl.domElement) {
          gl.domElement.requestPointerLock?.();
        }
        triggerThrow();
      } else if (e.button === 2) {
        if (document.pointerLockElement !== gl.domElement && e.target === gl.domElement) {
          gl.domElement.requestPointerLock?.();
        }
        isAiming.current = true;
        setAnimState((prev) => (prev.isAiming ? prev : { ...prev, isAiming: true }));
        onAimChange?.(true);
      }
    };

    const onMouseUp = (e) => {
      if (e.button === 2) {
        isAiming.current = false;
        setAnimState((prev) => (!prev.isAiming ? prev : { ...prev, isAiming: false }));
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
    if (now - lastThrowTime.current < Math.max(WEAPON_CONFIG.SNOWBALL_COOLDOWN_MS, 480)) return;
    if (!rbRef.current || !alive) return;
    if (ammoRef.current <= 0) return;

    lastThrowTime.current = now;
    setAnimState((prev) => ({ ...prev, throwAnimTime: now }));

    // Snap character toward camera aim direction for authentic PUBG throw
    charYaw.current = yaw.current;

    // Lock crosshair target point at click moment; snowball releases on animation event!
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir).normalize();
    const targetPoint = camera.position.clone().addScaledVector(camDir, 38);
    pendingAimTargetRef.current = targetPoint;
  };

  // Called by AnimeCharacter at the EXACT frame the snowball leaves the RIGHT hand!
  const handleThrowRelease = (handWorldPos) => {
    if (!alive) return;
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir).normalize();
    const targetPoint =
      pendingAimTargetRef.current || camera.position.clone().addScaledVector(camDir, 38);
    pendingAimTargetRef.current = null;

    const originVec = new THREE.Vector3(handWorldPos.x, handWorldPos.y, handWorldPos.z);
    const dirVec = targetPoint.clone().sub(originVec).normalize();

    onThrowSnowball?.(
      { x: originVec.x, y: originVec.y, z: originVec.z },
      { x: dirVec.x, y: dirVec.y, z: dirVec.z }
    );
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
    if (isProne.current) speed = 2.0;
    else if (isAiming.current || isCrouching.current) speed = PLAYER_CONFIG.AIM_WALK_SPEED;
    else if (isSkating) speed = PLAYER_CONFIG.SKATE_SPEED;
    else if (sprinting) {
      speed = PLAYER_CONFIG.SPRINT_SPEED;
    }

    const v = vecs.current;
    if (hasInput && alive && !isPaused) {
      v.forward.set(Math.sin(yaw.current), 0, Math.cos(yaw.current));
      v.right.set(Math.cos(yaw.current), 0, -Math.sin(yaw.current));
      v.move
        .set(0, 0, 0)
        .addScaledVector(v.forward, moveZ)
        .addScaledVector(v.right, moveX)
        .normalize()
        .multiplyScalar(speed);

      // Smooth acceleration (responsive yet natural, with lighter air control)
      const accel = isGrounded ? 14 : 6;
      const vx = THREE.MathUtils.damp(vel.x, v.move.x, accel, delta);
      const vz = THREE.MathUtils.damp(vel.z, v.move.z, accel, delta);
      rbRef.current.setLinvel({ x: vx, y: vel.y, z: vz }, true);

      // Smoothly rotate character toward movement or aim direction
      const throwingNow = performance.now() - animState.throwAnimTime < 540;
      const targetYaw = isAiming.current || throwingNow ? yaw.current : Math.atan2(v.move.x, v.move.z);
      let diff = targetYaw - charYaw.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      charYaw.current += diff * Math.min(1, delta * (isAiming.current || throwingNow ? 18 : 11));
    } else {
      // Smooth deceleration
      const decel = isGrounded ? 12 : 2.5;
      const vx = THREE.MathUtils.damp(vel.x, 0, decel, delta);
      const vz = THREE.MathUtils.damp(vel.z, 0, decel, delta);
      rbRef.current.setLinvel({ x: vx, y: vel.y, z: vz }, true);
      const throwingNow = performance.now() - animState.throwAnimTime < 540;
      if (isAiming.current || throwingNow) {
        let diff = yaw.current - charYaw.current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        charYaw.current += diff * Math.min(1, delta * 18);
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
    const normFwd = hasInput ? Math.sign(moveZ) : 0;
    const normRight = hasInput ? -Math.sign(moveX) : 0;
    if (
      animState.isMoving !== hasInput ||
      animState.isSprinting !== sprinting ||
      animState.isGrounded !== isGrounded ||
      animState.isAiming !== isAiming.current ||
      animState.moveForward !== normFwd ||
      animState.moveRight !== normRight
    ) {
      setAnimState((prev) => ({
        ...prev,
        isMoving: hasInput,
        isSprinting: sprinting,
        isGrounded,
        isAiming: isAiming.current,
        moveForward: normFwd,
        moveRight: normRight,
      }));
    }

    // Exact PUBG Mobile TPP over-the-shoulder camera:
    // Character sits in the lower-left third; crosshair floats cleanly ABOVE & RIGHT of head!
    const stanceDrop = isProne.current ? 0.95 : isCrouching.current || isAiming.current ? 0.35 : 0;
    const camDist = isAiming.current ? 2.25 : 3.7;
    const shoulderOffset = isAiming.current ? 0.78 : 0.85;
    const targetFov = isAiming.current ? 38 : 58;
    if (Math.abs(camera.fov - targetFov) > 0.2) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, delta * 10);
      camera.updateProjectionMatrix();
    }

    v.camForward.set(
      Math.sin(yaw.current) * Math.cos(pitch.current),
      -Math.sin(pitch.current),
      Math.cos(yaw.current) * Math.cos(pitch.current)
    );
    v.camRight.set(Math.cos(yaw.current), 0, -Math.sin(yaw.current));

    const focusY = pos.y + (isAiming.current ? 1.85 : 1.98) - stanceDrop;
    v.focus
      .set(pos.x, focusY, pos.z)
      .addScaledVector(v.camRight, -shoulderOffset);
    v.desiredCam.copy(v.focus).addScaledVector(v.camForward, -camDist);

    // Prevent camera from clipping through cabins, rocks, ice blocks, or arena walls
    resolveCameraWallCollision(v.focus, v.desiredCam, v.safeCam);

    camera.position.lerp(v.safeCam, Math.min(1, delta * 16));
    v.lookTarget.copy(v.focus).addScaledVector(v.camForward, 14);
    camera.lookAt(v.lookTarget);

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
      isAiming: isAiming.current,
      moveForward: normFwd,
      moveRight: normRight,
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
        {variant === 'hana' || variant === 'sora' ? (
          <FemaleMannequinCharacter
            team={team}
            variant={variant}
            isMoving={animState.isMoving}
            isSprinting={animState.isSprinting}
            isSkating={isSkating}
            isGrounded={animState.isGrounded}
            isAiming={animState.isAiming}
            isCrouching={animState.isCrouching}
            moveForward={animState.moveForward}
            moveRight={animState.moveRight}
            aimPitch={pitch.current}
            throwAnimTime={animState.throwAnimTime}
            onThrowRelease={handleThrowRelease}
            spawnProtected={spawnProtected}
            alive={alive}
            health={health}
          />
        ) : (
          <MixamoCharacter
            team={team}
            variant={variant}
            isMoving={animState.isMoving}
            isSprinting={animState.isSprinting}
            isSkating={isSkating}
            isGrounded={animState.isGrounded}
            isAiming={animState.isAiming}
            isCrouching={animState.isCrouching}
            isProne={animState.isProne}
            moveForward={animState.moveForward}
            moveRight={animState.moveRight}
            aimPitch={pitch.current}
            throwAnimTime={animState.throwAnimTime}
            onThrowRelease={handleThrowRelease}
            spawnProtected={spawnProtected}
            alive={alive}
          />
        )}
      </group>
    </RigidBody>
  );
}
