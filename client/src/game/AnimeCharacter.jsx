import React, { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { getToonGradient, ANIME_OUTLINE_COLOR } from './toonMaterial.js';

export const CHARACTER_VARIANTS = [
  { id: 'yuki', name: 'Yuki', title: 'Snow Ninja', hairColor: '#b59a84', accessory: 'none' },
  { id: 'sora', name: 'Sora', title: 'Frost Striker', hairColor: '#cbd5e1', accessory: 'beanie' },
  { id: 'ren', name: 'Ren', title: 'Alpine Scout', hairColor: '#8d6748', accessory: 'goggles' },
  { id: 'hana', name: 'Hana', title: 'Blizzard Ace', hairColor: '#d48ca8', accessory: 'earmuffs' },
];

const damp = THREE.MathUtils.damp;

function OutlineMesh({ geometry, scale = 1.06, position = [0, 0, 0], rotation = [0, 0, 0] }) {
  return (
    <mesh position={position} rotation={rotation} scale={scale}>
      {geometry}
      <meshBasicMaterial color={ANIME_OUTLINE_COLOR} side={THREE.BackSide} />
    </mesh>
  );
}

// Sculpted palm + thumb + 4 fingers for realistic human hands
function HumanHand({ skinColor, toonGradient, isRight = true, children }) {
  const thumbX = isRight ? 0.042 : -0.042;
  const fingerDir = isRight ? 1 : -1;
  return (
    <group>
      {/* Palm */}
      <mesh position={[0, -0.032, 0]} castShadow>
        <boxGeometry args={[0.072, 0.07, 0.038]} />
        <meshToonMaterial color={skinColor} gradientMap={toonGradient} />
      </mesh>
      {/* Thumb */}
      <mesh position={[thumbX, -0.025, 0.015]} rotation={[0.25, 0, -0.55 * fingerDir]}>
        <capsuleGeometry args={[0.012, 0.036, 3, 6]} />
        <meshToonMaterial color={skinColor} gradientMap={toonGradient} />
      </mesh>
      {/* 4 Fingers */}
      {[-0.025, -0.008, 0.009, 0.025].map((fx, i) => (
        <mesh
          key={i}
          position={[fx, -0.082, 0.004]}
          rotation={[0.18, 0, 0]}
        >
          <capsuleGeometry args={[0.009, i === 1 || i === 2 ? 0.042 : 0.034, 3, 6]} />
          <meshToonMaterial color={skinColor} gradientMap={toonGradient} />
        </mesh>
      ))}
      {children}
    </group>
  );
}

export default function AnimeCharacter({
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
  // Full hierarchical humanoid skeleton refs
  const rootRef = useRef();
  const hipsRef = useRef();
  const spineRef = useRef();
  const chestRef = useRef();
  const headRef = useRef();

  // Right arm (character's TRUE right = -X side when facing +Z)
  const rightShoulderRef = useRef();
  const rightElbowRef = useRef();
  const rightWristRef = useRef();
  const rightHandSocketRef = useRef();
  const heldSnowballRef = useRef();

  // Left arm (character's TRUE left = +X side when facing +Z)
  const leftShoulderRef = useRef();
  const leftElbowRef = useRef();
  const leftWristRef = useRef();

  // Legs (hip -> knee -> ankle)
  const rightHipRef = useRef();
  const rightKneeRef = useRef();
  const rightAnkleRef = useRef();
  const leftHipRef = useRef();
  const leftKneeRef = useRef();
  const leftAnkleRef = useRef();

  // Animation state machine & blending memory
  const animRef = useRef({
    phase: 0,
    wasGrounded: true,
    landTimer: 0,
    lastReleaseThrowTime: 0,
    tmpWorldPos: new THREE.Vector3(),
  });

  const toonGradient = useMemo(() => getToonGradient(), []);
  const charInfo = CHARACTER_VARIANTS.find((c) => c.id === variant) || CHARACTER_VARIANTS[0];

  const jacketColor = team === 'blue' ? '#3d6394' : '#b83c48';
  const jacketDark = team === 'blue' ? '#274469' : '#852530';
  const accentColor = team === 'blue' ? '#38bdf8' : '#fb7185';
  const skinColor = '#fbd9c0';
  const shirtColor = '#f8fafc';
  const pantsColor = '#2e3440';
  const hairColor = charInfo.hairColor;
  const shoeColor = '#e2e8f0';

  useFrame((_, rawDelta) => {
    if (!alive) return;
    const delta = Math.min(rawDelta, 0.05);
    const st = animRef.current;
    const now = performance.now();

    // Detect landing event for smooth landing crouch blend
    if (!st.wasGrounded && isGrounded) {
      st.landTimer = 0.22;
    }
    st.wasGrounded = isGrounded;
    if (st.landTimer > 0) st.landTimer = Math.max(0, st.landTimer - delta);

    // Advance locomotion cycle proportionally to state
    const cycleRate = isSkating ? 6.5 : isSprinting && isMoving ? 13.5 : isMoving ? (isAiming ? 6.5 : 9.2) : 2.3;
    st.phase += delta * cycleRate;
    const ph = st.phase;

    // Determine throw timeline (0..1 over 540ms)
    const THROW_MS = 540;
    const RELEASE_AT = 0.44;
    const elapsedThrow = now - throwAnimTime;
    const throwing = throwAnimTime > 0 && elapsedThrow >= 0 && elapsedThrow < THROW_MS;
    const p = throwing ? elapsedThrow / THROW_MS : 0;

    // Direction multipliers (forward vs backward vs strafe)
    const fwdSign = moveForward < -0.15 ? -1 : 1;
    const strafeAmt = THREE.MathUtils.clamp(moveRight, -1, 1);
    const isStrafing = isMoving && Math.abs(strafeAmt) > 0.35 && Math.abs(moveForward) < 0.35;

    // Target pose variables (damped smoothly every frame — zero snapping!)
    let hipsY = 0;
    let hipsRx = 0;
    let hipsRy = 0;
    let hipsRz = 0;

    let spineRx = 0;
    let spineRy = 0;
    let chestRx = 0;
    let chestRy = 0;

    let headRx = THREE.MathUtils.clamp(aimPitch * 0.45, -0.35, 0.35);
    let headRy = 0;

    let rShRx = -0.18, rShRy = 0, rShRz = -0.1, rElRx = -0.45, rWrRx = 0;
    let lShRx = 0.04, lShRy = 0, lShRz = 0.09, lElRx = -0.22, lWrRx = 0;

    let rHipRx = 0, rHipRz = -0.02, rKneeRx = 0.04, rAnkRx = 0;
    let lHipRx = 0, lHipRz = 0.02, lKneeRx = 0.04, lAnkRx = 0;

    // 1. LOWER BODY & LOCOMOTION LAYER
    if (!isGrounded) {
      // Airborne jump pose
      hipsY = 0.04;
      rHipRx = -0.42;
      rKneeRx = 0.72;
      rAnkRx = -0.25;
      lHipRx = 0.28;
      lKneeRx = 0.45;
      lAnkRx = -0.15;
      spineRx = 0.1;
      rShRx = -0.55;
      rShRz = -0.3;
      lShRx = -0.45;
      lShRz = 0.3;
    } else if (isSkating && isMoving) {
      const glide = Math.sin(ph);
      hipsY = -0.04 + Math.abs(Math.cos(ph)) * 0.04;
      hipsRz = glide * 0.08;
      spineRx = 0.2;
      rHipRx = -glide * 0.46;
      rHipRz = -0.14;
      rKneeRx = 0.18 + Math.max(0, glide) * 0.42;
      lHipRx = glide * 0.46;
      lHipRz = 0.14;
      lKneeRx = 0.18 + Math.max(0, -glide) * 0.42;
      rShRx = glide * 0.48;
      lShRx = -glide * 0.48;
    } else if (isMoving) {
      const stride = Math.sin(ph) * fwdSign;
      const opp = -stride;
      const amp = isSprinting && !isAiming ? 0.72 : isAiming ? 0.36 : 0.48;

      hipsY = Math.abs(Math.sin(ph)) * (isSprinting ? 0.065 : 0.038) - (isAiming ? 0.03 : 0);
      hipsRy = -stride * 0.1;

      if (isStrafing) {
        // Side-stepping strafe pose
        hipsRz = -strafeAmt * 0.06;
        rHipRz = -0.12 - Math.sin(ph) * 0.16;
        lHipRz = 0.12 + Math.sin(ph) * 0.16;
        rHipRx = Math.cos(ph) * 0.18;
        lHipRx = -Math.cos(ph) * 0.18;
        rKneeRx = 0.14 + Math.max(0, -Math.sin(ph)) * 0.35;
        lKneeRx = 0.14 + Math.max(0, Math.sin(ph)) * 0.35;
      } else {
        rHipRx = stride * amp;
        lHipRx = opp * amp;
        rKneeRx = Math.max(0, -Math.cos(ph) * fwdSign) * (isSprinting ? 0.92 : 0.62) + 0.05;
        lKneeRx = Math.max(0, Math.cos(ph) * fwdSign) * (isSprinting ? 0.92 : 0.62) + 0.05;
        rAnkRx = -rKneeRx * 0.35 + (stride > 0 ? -0.18 : 0.12);
        lAnkRx = -lKneeRx * 0.35 + (opp > 0 ? -0.18 : 0.12);
      }

      spineRx = isSprinting && !isAiming ? 0.2 : fwdSign < 0 ? -0.06 : 0.06;
      chestRy = stride * 0.12;

      // Coordinated opposite arm swing
      rShRx = opp * amp * 0.85;
      rElRx = -0.35 - Math.max(0, -opp) * 0.45;
      lShRx = stride * amp * 0.85;
      lElRx = -0.35 - Math.max(0, -stride) * 0.45;
    } else {
      // Natural idle breathing & subtle weight shift
      hipsY = Math.sin(ph) * 0.014;
      hipsRz = Math.sin(ph * 0.5) * 0.012;
      spineRx = Math.sin(ph) * 0.015;
      rShRx = -0.18 + Math.sin(ph) * 0.025;
      lShRx = Math.sin(ph) * 0.025;
    }

    // Blend landing crouch recovery
    if (st.landTimer > 0) {
      const k = Math.sin((st.landTimer / 0.22) * Math.PI);
      hipsY -= k * 0.14;
      rKneeRx += k * 0.48;
      lKneeRx += k * 0.48;
      rHipRx -= k * 0.24;
      lHipRx -= k * 0.24;
      spineRx += k * 0.18;
    }

    // 2. FULL-BODY AIMING LAYER (when right-click scope/aim is held)
    if (isAiming && !throwing) {
      hipsY -= 0.05;
      spineRx += 0.08 + THREE.MathUtils.clamp(aimPitch * 0.25, -0.15, 0.2);
      chestRy += 0.22; // slight tactical right shoulder back
      headRy -= 0.22; // eyes locked forward on crosshair
      headRx = THREE.MathUtils.clamp(aimPitch * 0.55, -0.4, 0.4);

      // Right arm raised ready with snowball (cocked near right shoulder)
      rShRx = 2.05;
      rShRz = -0.38;
      rElRx = -1.35;
      rWrRx = -0.15;

      // Left arm extended forward for PUBG aiming balance
      lShRx = -1.15;
      lShRz = 0.22;
      lElRx = -0.25;
    }

    // 3. PUBG GRENADE OVERHAND RIGHT-HAND THROW LAYER (overrides upper body cleanly!)
    if (throwing) {
      if (p < 0.34) {
        // Wind-up: pull right arm high behind right ear, bend elbow, left arm aims straight forward
        const k = p / 0.34;
        const ease = 1 - Math.pow(1 - k, 2);
        rShRx = THREE.MathUtils.lerp(isAiming ? 2.05 : -0.18, 2.7, ease);
        rShRz = THREE.MathUtils.lerp(-0.1, -0.52, ease);
        rShRy = ease * 0.24;
        rElRx = THREE.MathUtils.lerp(-0.45, -1.48, ease);
        rWrRx = ease * 0.35;

        lShRx = THREE.MathUtils.lerp(isAiming ? -1.15 : 0, -1.38, ease);
        lShRz = 0.18;
        lElRx = -0.18;

        spineRx = -ease * 0.18;
        chestRy = ease * 0.55; // twist right shoulder (-X) back
        hipsRy = ease * 0.2;
        headRy = -ease * 0.5; // keep eyes locked on enemy
        hipsY -= ease * 0.04;
      } else if (p < 0.6) {
        // Explosive forward whip & EXACT release event at p >= RELEASE_AT
        const k = (p - 0.34) / 0.26;
        const snap = 1 - Math.pow(1 - k, 3);
        rShRx = 2.7 + snap * 2.55; // sweeps through overhead (3.14) to forward whip (5.25)!
        rShRz = -0.52 + snap * 0.8;
        rShRy = 0.24 - snap * 0.38;
        rElRx = -1.48 * (1 - snap) - 0.06 * snap; // snaps straight!
        rWrRx = 0.35 - snap * 0.65;

        lShRx = -1.38 + snap * 1.92; // pulls down hard for torque
        lShRz = 0.18 + snap * 0.2;
        lElRx = -0.18 - snap * 0.65;

        spineRx = -0.18 + snap * 0.44;
        chestRy = 0.55 - snap * 1.05;
        hipsRy = 0.2 - snap * 0.38;
        headRy = -0.5 + snap * 0.94;
        hipsY -= 0.04 - snap * 0.02;
      } else {
        // Follow-through & smooth recovery
        const k = (p - 0.6) / 0.4;
        const ease = 1 - Math.pow(1 - k, 2);
        rShRx = 5.25 + ease * (Math.PI * 2 - 5.25);
        rShRz = 0.28 * (1 - ease) - 0.1 * ease;
        rShRy = -0.14 * (1 - ease);
        rElRx = -0.06 * (1 - ease) - 0.4 * ease;
        rWrRx = -0.3 * (1 - ease);

        lShRx = 0.54 * (1 - ease);
        lShRz = 0.38 * (1 - ease) + 0.09 * ease;
        lElRx = -0.83 * (1 - ease) - 0.22 * ease;

        spineRx = 0.26 * (1 - ease);
        chestRy = -0.5 * (1 - ease);
        hipsRy = -0.18 * (1 - ease);
        headRy = 0.44 * (1 - ease);
      }

      // Fire exact world-space right-hand release callback ONCE per throw!
      if (p >= RELEASE_AT && st.lastReleaseThrowTime !== throwAnimTime) {
        st.lastReleaseThrowTime = throwAnimTime;
        if (onThrowRelease && rightHandSocketRef.current) {
          rightHandSocketRef.current.updateWorldMatrix(true, false);
          rightHandSocketRef.current.getWorldPosition(st.tmpWorldPos);
          onThrowRelease({
            x: st.tmpWorldPos.x,
            y: st.tmpWorldPos.y,
            z: st.tmpWorldPos.z,
          });
        }
      }
    }

    // Toggle held snowball visibility synchronized with release frame
    if (heldSnowballRef.current) {
      heldSnowballRef.current.visible = !throwing || p < RELEASE_AT || p > 0.9;
    }

    // 4. APPLY SMOOTH DAMPED TRANSFORMS (snappier during throw whip, silky during blending)
    const armRate = throwing ? 32 : 14;
    const bodyRate = throwing ? 24 : 13;
    const legRate = 15;

    if (hipsRef.current) {
      hipsRef.current.position.y = damp(hipsRef.current.position.y, hipsY, bodyRate, delta);
      hipsRef.current.rotation.x = damp(hipsRef.current.rotation.x, hipsRx, bodyRate, delta);
      hipsRef.current.rotation.y = damp(hipsRef.current.rotation.y, hipsRy, bodyRate, delta);
      hipsRef.current.rotation.z = damp(hipsRef.current.rotation.z, hipsRz, bodyRate, delta);
    }
    if (spineRef.current) {
      spineRef.current.rotation.x = damp(spineRef.current.rotation.x, spineRx, bodyRate, delta);
      spineRef.current.rotation.y = damp(spineRef.current.rotation.y, spineRy, bodyRate, delta);
    }
    if (chestRef.current) {
      chestRef.current.rotation.x = damp(chestRef.current.rotation.x, chestRx, bodyRate, delta);
      chestRef.current.rotation.y = damp(chestRef.current.rotation.y, chestRy, bodyRate, delta);
    }
    if (headRef.current) {
      headRef.current.rotation.x = damp(headRef.current.rotation.x, headRx, 16, delta);
      headRef.current.rotation.y = damp(headRef.current.rotation.y, headRy, 16, delta);
    }

    // Right arm (direct crisp angle during throw whip to preserve exact overhead arc > PI!)
    if (rightShoulderRef.current) {
      if (throwing) {
        rightShoulderRef.current.rotation.x = rShRx;
        rightShoulderRef.current.rotation.y = rShRy;
        rightShoulderRef.current.rotation.z = rShRz;
      } else {
        rightShoulderRef.current.rotation.x = damp(rightShoulderRef.current.rotation.x, rShRx, armRate, delta);
        rightShoulderRef.current.rotation.y = damp(rightShoulderRef.current.rotation.y, rShRy, armRate, delta);
        rightShoulderRef.current.rotation.z = damp(rightShoulderRef.current.rotation.z, rShRz, armRate, delta);
      }
    }
    if (rightElbowRef.current) {
      rightElbowRef.current.rotation.x = throwing
        ? rElRx
        : damp(rightElbowRef.current.rotation.x, rElRx, armRate, delta);
    }
    if (rightWristRef.current) {
      rightWristRef.current.rotation.x = damp(rightWristRef.current.rotation.x, rWrRx, armRate, delta);
    }

    // Left arm
    if (leftShoulderRef.current) {
      leftShoulderRef.current.rotation.x = damp(leftShoulderRef.current.rotation.x, lShRx, armRate, delta);
      leftShoulderRef.current.rotation.y = damp(leftShoulderRef.current.rotation.y, lShRy, armRate, delta);
      leftShoulderRef.current.rotation.z = damp(leftShoulderRef.current.rotation.z, lShRz, armRate, delta);
    }
    if (leftElbowRef.current) {
      leftElbowRef.current.rotation.x = damp(leftElbowRef.current.rotation.x, lElRx, armRate, delta);
    }
    if (leftWristRef.current) {
      leftWristRef.current.rotation.x = damp(leftWristRef.current.rotation.x, lWrRx, armRate, delta);
    }

    // Legs
    if (rightHipRef.current) {
      rightHipRef.current.rotation.x = damp(rightHipRef.current.rotation.x, rHipRx, legRate, delta);
      rightHipRef.current.rotation.z = damp(rightHipRef.current.rotation.z, rHipRz, legRate, delta);
    }
    if (rightKneeRef.current) {
      rightKneeRef.current.rotation.x = damp(rightKneeRef.current.rotation.x, rKneeRx, legRate, delta);
    }
    if (rightAnkleRef.current) {
      rightAnkleRef.current.rotation.x = damp(rightAnkleRef.current.rotation.x, rAnkRx, legRate, delta);
    }
    if (leftHipRef.current) {
      leftHipRef.current.rotation.x = damp(leftHipRef.current.rotation.x, lHipRx, legRate, delta);
      leftHipRef.current.rotation.z = damp(leftHipRef.current.rotation.z, lHipRz, legRate, delta);
    }
    if (leftKneeRef.current) {
      leftKneeRef.current.rotation.x = damp(leftKneeRef.current.rotation.x, lKneeRx, legRate, delta);
    }
    if (leftAnkleRef.current) {
      leftAnkleRef.current.rotation.x = damp(leftAnkleRef.current.rotation.x, lAnkRx, legRate, delta);
    }
  });

  if (!alive) return null;

  return (
    <group ref={rootRef}>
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

      {/* ===== HIPS (pelvis root) ===== */}
      <group ref={hipsRef}>
        <mesh position={[0, 0.84, 0]}>
          <boxGeometry args={[0.36, 0.14, 0.22]} />
          <meshToonMaterial color={pantsColor} gradientMap={toonGradient} />
        </mesh>

        {/* ===== SPINE ===== */}
        <group ref={spineRef} position={[0, 0.9, 0]}>
          {/* Lower torso / white shirt waist */}
          <mesh position={[0, 0.1, 0.01]} castShadow>
            <boxGeometry args={[0.32, 0.22, 0.19]} />
            <meshToonMaterial color={shirtColor} gradientMap={toonGradient} />
          </mesh>

          {/* ===== CHEST (rotates/twists independently on aim & throw) ===== */}
          <group ref={chestRef} position={[0, 0.18, 0]}>
            {/* White T-shirt chest */}
            <mesh position={[0, 0.14, 0.016]} castShadow>
              <boxGeometry args={[0.33, 0.36, 0.19]} />
              <meshToonMaterial color={shirtColor} gradientMap={toonGradient} />
            </mesh>

            {/* Open Winter Jacket — Left Panel */}
            <mesh position={[0.125, 0.06, 0.01]} castShadow>
              <boxGeometry args={[0.14, 0.54, 0.23]} />
              <meshToonMaterial color={jacketColor} gradientMap={toonGradient} />
            </mesh>
            <OutlineMesh
              position={[0.125, 0.06, 0.01]}
              scale={[1.09, 1.04, 1.07]}
              geometry={<boxGeometry args={[0.14, 0.54, 0.23]} />}
            />

            {/* Open Winter Jacket — Right Panel */}
            <mesh position={[-0.125, 0.06, 0.01]} castShadow>
              <boxGeometry args={[0.14, 0.54, 0.23]} />
              <meshToonMaterial color={jacketColor} gradientMap={toonGradient} />
            </mesh>
            <OutlineMesh
              position={[-0.125, 0.06, 0.01]}
              scale={[1.09, 1.04, 1.07]}
              geometry={<boxGeometry args={[0.14, 0.54, 0.23]} />}
            />

            {/* Jacket Back Panel */}
            <mesh position={[0, 0.07, -0.045]} castShadow>
              <boxGeometry args={[0.39, 0.55, 0.14]} />
              <meshToonMaterial color={jacketColor} gradientMap={toonGradient} />
            </mesh>
            <OutlineMesh
              position={[0, 0.07, -0.045]}
              scale={[1.06, 1.04, 1.1]}
              geometry={<boxGeometry args={[0.39, 0.55, 0.14]} />}
            />

            {/* Jacket Zipper Trim */}
            <mesh position={[0.115, 0.1, 0.128]} rotation={[0, 0, 0.2]}>
              <boxGeometry args={[0.022, 0.2, 0.01]} />
              <meshBasicMaterial color="#e2e8f0" />
            </mesh>
            <mesh position={[-0.115, 0.1, 0.128]} rotation={[0, 0, -0.2]}>
              <boxGeometry args={[0.022, 0.2, 0.01]} />
              <meshBasicMaterial color="#e2e8f0" />
            </mesh>

            {/* Standing Collar */}
            <mesh position={[0, 0.36, -0.02]}>
              <cylinderGeometry args={[0.14, 0.17, 0.1, 10, 1, true, Math.PI * 0.22, Math.PI * 1.56]} />
              <meshToonMaterial color={jacketDark} gradientMap={toonGradient} side={THREE.DoubleSide} />
            </mesh>

            {/* Neck */}
            <mesh position={[0, 0.4, 0]}>
              <cylinderGeometry args={[0.068, 0.075, 0.16, 10]} />
              <meshToonMaterial color={skinColor} gradientMap={toonGradient} />
            </mesh>

            {/* ===== HEAD ===== */}
            <group ref={headRef} position={[0, 0.59, 0.01]}>
              <mesh castShadow>
                <sphereGeometry args={[0.195, 16, 14]} />
                <meshToonMaterial color={skinColor} gradientMap={toonGradient} />
              </mesh>
              <OutlineMesh scale={1.06} geometry={<sphereGeometry args={[0.195, 12, 12]} />} />
              <mesh position={[0, -0.1, 0.04]} scale={[0.85, 0.75, 0.8]}>
                <sphereGeometry args={[0.12, 10, 8]} />
                <meshToonMaterial color={skinColor} gradientMap={toonGradient} />
              </mesh>
              {/* Ears */}
              <mesh position={[-0.19, -0.01, -0.01]}>
                <sphereGeometry args={[0.042, 8, 8]} />
                <meshToonMaterial color={skinColor} gradientMap={toonGradient} />
              </mesh>
              <mesh position={[0.19, -0.01, -0.01]}>
                <sphereGeometry args={[0.042, 8, 8]} />
                <meshToonMaterial color={skinColor} gradientMap={toonGradient} />
              </mesh>
              {/* Eyes */}
              {[-0.07, 0.07].map((ex, i) => (
                <group key={i} position={[ex, -0.01, 0.17]}>
                  <mesh scale={[1.05, 1.15, 0.5]}>
                    <sphereGeometry args={[0.036, 8, 8]} />
                    <meshBasicMaterial color="#ffffff" />
                  </mesh>
                  <mesh position={[0, -0.002, 0.012]} scale={[0.92, 1.05, 0.5]}>
                    <sphereGeometry args={[0.025, 8, 8]} />
                    <meshBasicMaterial color="#4e342e" />
                  </mesh>
                  <mesh position={[0, -0.002, 0.02]}>
                    <sphereGeometry args={[0.013, 6, 6]} />
                    <meshBasicMaterial color="#0f172a" />
                  </mesh>
                  <mesh position={[i === 0 ? 0.01 : -0.01, 0.014, 0.024]}>
                    <sphereGeometry args={[0.008, 6, 6]} />
                    <meshBasicMaterial color="#ffffff" />
                  </mesh>
                  <mesh position={[0, 0.038, 0.012]}>
                    <boxGeometry args={[0.078, 0.014, 0.016]} />
                    <meshBasicMaterial color="#1e293b" />
                  </mesh>
                  <mesh position={[0, 0.068, 0.01]} rotation={[0, 0, i === 0 ? 0.08 : -0.08]}>
                    <boxGeometry args={[0.068, 0.01, 0.01]} />
                    <meshBasicMaterial color="#5d4037" />
                  </mesh>
                </group>
              ))}
              {/* Nose & Mouth */}
              <mesh position={[0, -0.048, 0.185]}>
                <sphereGeometry args={[0.014, 6, 6]} />
                <meshToonMaterial color="#e8baa0" gradientMap={toonGradient} />
              </mesh>
              <mesh position={[0, -0.105, 0.168]}>
                <boxGeometry args={[0.04, 0.008, 0.008]} />
                <meshBasicMaterial color="#c98a74" />
              </mesh>
              {/* Layered Messy Hair */}
              <mesh position={[0, 0.055, -0.03]} castShadow>
                <sphereGeometry args={[0.215, 14, 12]} />
                <meshToonMaterial color={hairColor} gradientMap={toonGradient} />
              </mesh>
              <OutlineMesh
                position={[0, 0.055, -0.03]}
                scale={1.06}
                geometry={<sphereGeometry args={[0.215, 12, 10]} />}
              />
              {[
                { x: -0.1, y: 0.11, z: 0.16, rz: 0.28 },
                { x: -0.03, y: 0.115, z: 0.175, rz: 0.08 },
                { x: 0.045, y: 0.11, z: 0.172, rz: -0.12 },
                { x: 0.11, y: 0.105, z: 0.15, rz: -0.32 },
              ].map((b, i) => (
                <mesh key={i} position={[b.x, b.y, b.z]} rotation={[Math.PI * 0.88, 0, b.rz]}>
                  <coneGeometry args={[0.055, 0.14, 5]} />
                  <meshToonMaterial color={hairColor} gradientMap={toonGradient} />
                </mesh>
              ))}
              {[
                { x: -0.17, y: 0.04, z: 0.08, rz: 0.35, rx: 0.2 },
                { x: 0.17, y: 0.04, z: 0.08, rz: -0.35, rx: 0.2 },
                { x: -0.08, y: 0.25, z: -0.02, rz: 0.45, rx: -0.25 },
                { x: 0.09, y: 0.25, z: -0.01, rz: -0.5, rx: -0.2 },
                { x: 0, y: 0.24, z: -0.12, rz: 0.1, rx: -0.65 },
              ].map((s, i) => (
                <mesh key={i} position={[s.x, s.y, s.z]} rotation={[s.rx, 0, s.rz]}>
                  <coneGeometry args={[0.065, 0.14, 5]} />
                  <meshToonMaterial color={hairColor} gradientMap={toonGradient} />
                </mesh>
              ))}
              {charInfo.accessory === 'beanie' && (
                <group position={[0, 0.13, -0.01]}>
                  <mesh>
                    <sphereGeometry args={[0.205, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
                    <meshToonMaterial color={jacketColor} gradientMap={toonGradient} />
                  </mesh>
                  <mesh position={[0, 0.21, 0]}>
                    <sphereGeometry args={[0.055, 8, 8]} />
                    <meshToonMaterial color="#ffffff" gradientMap={toonGradient} />
                  </mesh>
                </group>
              )}
              {charInfo.accessory === 'goggles' && (
                <mesh position={[0, 0.13, 0.14]} rotation={[0.15, 0, 0]}>
                  <boxGeometry args={[0.28, 0.08, 0.1]} />
                  <meshToonMaterial color="#38bdf8" gradientMap={toonGradient} />
                </mesh>
              )}
              {charInfo.accessory === 'earmuffs' && (
                <group>
                  <mesh position={[-0.215, 0.0, 0]}>
                    <sphereGeometry args={[0.065, 8, 8]} />
                    <meshToonMaterial color="#ffffff" gradientMap={toonGradient} />
                  </mesh>
                  <mesh position={[0.215, 0.0, 0]}>
                    <sphereGeometry args={[0.065, 8, 8]} />
                    <meshToonMaterial color="#ffffff" gradientMap={toonGradient} />
                  </mesh>
                </group>
              )}
            </group>

            {/* ===== LEFT ARM (+X side: Aim/balance arm with watch + fingers) ===== */}
            <group ref={leftShoulderRef} position={[0.255, 0.27, 0]}>
              <mesh position={[0, -0.15, 0]} castShadow>
                <capsuleGeometry args={[0.068, 0.2, 4, 8]} />
                <meshToonMaterial color={jacketColor} gradientMap={toonGradient} />
              </mesh>
              <OutlineMesh
                position={[0, -0.15, 0]}
                scale={1.12}
                geometry={<capsuleGeometry args={[0.068, 0.2, 4, 8]} />}
              />
              <group ref={leftElbowRef} position={[0, -0.3, 0]}>
                <mesh position={[0, -0.02, 0]}>
                  <cylinderGeometry args={[0.072, 0.066, 0.07, 8]} />
                  <meshToonMaterial color={jacketDark} gradientMap={toonGradient} />
                </mesh>
                <mesh position={[0, -0.14, 0]} castShadow>
                  <capsuleGeometry args={[0.048, 0.17, 4, 8]} />
                  <meshToonMaterial color={skinColor} gradientMap={toonGradient} />
                </mesh>
                {/* Wristwatch */}
                <mesh position={[0, -0.22, 0]}>
                  <cylinderGeometry args={[0.054, 0.054, 0.032, 8]} />
                  <meshToonMaterial color="#334155" gradientMap={toonGradient} />
                </mesh>
                <group ref={leftWristRef} position={[0, -0.26, 0]}>
                  <HumanHand skinColor={skinColor} toonGradient={toonGradient} isRight={false} />
                </group>
              </group>
            </group>

            {/* ===== RIGHT ARM (-X side: TRUE THROWING ARM + fingers + snowball socket) ===== */}
            <group ref={rightShoulderRef} position={[-0.255, 0.27, 0]}>
              <mesh position={[0, -0.15, 0]} castShadow>
                <capsuleGeometry args={[0.068, 0.2, 4, 8]} />
                <meshToonMaterial color={jacketColor} gradientMap={toonGradient} />
              </mesh>
              <OutlineMesh
                position={[0, -0.15, 0]}
                scale={1.12}
                geometry={<capsuleGeometry args={[0.068, 0.2, 4, 8]} />}
              />
              <group ref={rightElbowRef} position={[0, -0.3, 0]}>
                <mesh position={[0, -0.02, 0]}>
                  <cylinderGeometry args={[0.072, 0.066, 0.07, 8]} />
                  <meshToonMaterial color={jacketDark} gradientMap={toonGradient} />
                </mesh>
                <mesh position={[0, -0.14, 0]} castShadow>
                  <capsuleGeometry args={[0.048, 0.17, 4, 8]} />
                  <meshToonMaterial color={skinColor} gradientMap={toonGradient} />
                </mesh>
                <group ref={rightWristRef} position={[0, -0.26, 0]}>
                  <HumanHand skinColor={skinColor} toonGradient={toonGradient} isRight>
                    {/* World-space release socket attached directly to right hand! */}
                    <group ref={rightHandSocketRef} position={[0, -0.05, 0.075]}>
                      <group ref={heldSnowballRef}>
                        <mesh>
                          <sphereGeometry args={[0.115, 8, 8]} />
                          <meshToonMaterial color="#ffffff" gradientMap={toonGradient} />
                        </mesh>
                        <OutlineMesh scale={1.14} geometry={<sphereGeometry args={[0.115, 8, 8]} />} />
                      </group>
                    </group>
                  </HumanHand>
                </group>
              </group>
            </group>
          </group>
        </group>

        {/* ===== LEFT LEG (+X side: hip -> knee -> ankle -> foot) ===== */}
        <group ref={leftHipRef} position={[0.105, 0.78, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.078, 0.26, 4, 8]} />
            <meshToonMaterial color={pantsColor} gradientMap={toonGradient} />
          </mesh>
          <OutlineMesh
            position={[0, -0.2, 0]}
            scale={1.09}
            geometry={<capsuleGeometry args={[0.078, 0.26, 4, 8]} />}
          />
          <group ref={leftKneeRef} position={[0, -0.38, 0]}>
            <mesh position={[0, -0.18, 0]} castShadow>
              <capsuleGeometry args={[0.068, 0.24, 4, 8]} />
              <meshToonMaterial color={pantsColor} gradientMap={toonGradient} />
            </mesh>
            <OutlineMesh
              position={[0, -0.18, 0]}
              scale={1.09}
              geometry={<capsuleGeometry args={[0.068, 0.24, 4, 8]} />}
            />
            <group ref={leftAnkleRef} position={[0, -0.34, 0]}>
              <mesh position={[0, -0.02, 0.05]} castShadow>
                <boxGeometry args={[0.13, 0.11, 0.24]} />
                <meshToonMaterial color={isSkating ? '#38bdf8' : shoeColor} gradientMap={toonGradient} />
              </mesh>
              <mesh position={[0, -0.06, 0.05]}>
                <boxGeometry args={[0.135, 0.035, 0.25]} />
                <meshBasicMaterial color={accentColor} />
              </mesh>
              {isSkating && (
                <mesh position={[0, -0.1, 0.05]}>
                  <boxGeometry args={[0.025, 0.045, 0.3]} />
                  <meshToonMaterial color="#e0f2fe" gradientMap={toonGradient} />
                </mesh>
              )}
            </group>
          </group>
        </group>

        {/* ===== RIGHT LEG (-X side: hip -> knee -> ankle -> foot) ===== */}
        <group ref={rightHipRef} position={[-0.105, 0.78, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.078, 0.26, 4, 8]} />
            <meshToonMaterial color={pantsColor} gradientMap={toonGradient} />
          </mesh>
          <OutlineMesh
            position={[0, -0.2, 0]}
            scale={1.09}
            geometry={<capsuleGeometry args={[0.078, 0.26, 4, 8]} />}
          />
          <group ref={rightKneeRef} position={[0, -0.38, 0]}>
            <mesh position={[0, -0.18, 0]} castShadow>
              <capsuleGeometry args={[0.068, 0.24, 4, 8]} />
              <meshToonMaterial color={pantsColor} gradientMap={toonGradient} />
            </mesh>
            <OutlineMesh
              position={[0, -0.18, 0]}
              scale={1.09}
              geometry={<capsuleGeometry args={[0.068, 0.24, 4, 8]} />}
            />
            <group ref={rightAnkleRef} position={[0, -0.34, 0]}>
              <mesh position={[0, -0.02, 0.05]} castShadow>
                <boxGeometry args={[0.13, 0.11, 0.24]} />
                <meshToonMaterial color={isSkating ? '#38bdf8' : shoeColor} gradientMap={toonGradient} />
              </mesh>
              <mesh position={[0, -0.06, 0.05]}>
                <boxGeometry args={[0.135, 0.035, 0.25]} />
                <meshBasicMaterial color={accentColor} />
              </mesh>
              {isSkating && (
                <mesh position={[0, -0.1, 0.05]}>
                  <boxGeometry args={[0.025, 0.045, 0.3]} />
                  <meshToonMaterial color="#e0f2fe" gradientMap={toonGradient} />
                </mesh>
              )}
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
