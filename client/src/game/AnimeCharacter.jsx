import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';

export const CHARACTER_VARIANTS = [
  { id: 'yuki', name: 'Yuki', title: 'Snow Ninja', hairColor: '#1e293b', accessory: 'hood' },
  { id: 'sora', name: 'Sora', title: 'Frost Striker', hairColor: '#e2e8f0', accessory: 'beanie' },
  { id: 'ren', name: 'Ren', title: 'Alpine Scout', hairColor: '#92400e', accessory: 'goggles' },
  { id: 'hana', name: 'Hana', title: 'Blizzard Ace', hairColor: '#f472b6', accessory: 'earmuffs' },
];

export default function AnimeCharacter({
  team = 'blue',
  variant = 'yuki',
  isMoving = false,
  isSprinting = false,
  isSkating = false,
  isGrounded = true,
  throwAnimTime = 0,
  spawnProtected = false,
  alive = true,
  name = '',
  health = 100,
  showOverhead = false,
}) {
  const rootRef = useRef();
  const leftLegRef = useRef();
  const rightLegRef = useRef();
  const leftArmRef = useRef();
  const rightArmRef = useRef();
  const scarfRef = useRef();
  const bodyRef = useRef();

  const charInfo = CHARACTER_VARIANTS.find((c) => c.id === variant) || CHARACTER_VARIANTS[0];
  const primaryColor = team === 'blue' ? '#2563eb' : '#dc2626';
  const accentColor = team === 'blue' ? '#38bdf8' : '#f87171';
  const trimColor = '#f8fafc';

  useFrame((state) => {
    if (!alive) return;
    const t = state.clock.elapsedTime;
    const now = performance.now();
    const throwing = now - throwAnimTime < 280;

    // Leg & arm animation
    if (!isGrounded) {
      if (leftLegRef.current) leftLegRef.current.rotation.x = 0.35;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -0.35;
      if (leftArmRef.current) leftArmRef.current.rotation.x = -0.5;
    } else if (isSkating && isMoving) {
      // Gliding skating stride
      const glide = Math.sin(t * 7);
      if (leftLegRef.current) {
        leftLegRef.current.rotation.x = glide * 0.45;
        leftLegRef.current.rotation.z = 0.14;
      }
      if (rightLegRef.current) {
        rightLegRef.current.rotation.x = -glide * 0.45;
        rightLegRef.current.rotation.z = -0.14;
      }
      if (bodyRef.current) {
        bodyRef.current.rotation.z = glide * 0.08;
        bodyRef.current.position.y = Math.abs(Math.cos(t * 7)) * 0.05;
      }
      if (leftArmRef.current) leftArmRef.current.rotation.x = -glide * 0.55;
    } else if (isMoving) {
      const freq = isSprinting ? 14 : 9;
      const amp = isSprinting ? 0.72 : 0.48;
      const swing = Math.sin(t * freq) * amp;
      if (leftLegRef.current) {
        leftLegRef.current.rotation.x = swing;
        leftLegRef.current.rotation.z = 0;
      }
      if (rightLegRef.current) {
        rightLegRef.current.rotation.x = -swing;
        rightLegRef.current.rotation.z = 0;
      }
      if (bodyRef.current) {
        bodyRef.current.rotation.z = 0;
        bodyRef.current.position.y = Math.abs(Math.sin(t * freq)) * 0.06;
      }
      if (leftArmRef.current) leftArmRef.current.rotation.x = -swing * 0.7;
    } else {
      // Idle breathing
      if (leftLegRef.current) {
        leftLegRef.current.rotation.x = 0;
        leftLegRef.current.rotation.z = 0;
      }
      if (rightLegRef.current) {
        rightLegRef.current.rotation.x = 0;
        rightLegRef.current.rotation.z = 0;
      }
      if (bodyRef.current) {
        bodyRef.current.rotation.z = 0;
        bodyRef.current.position.y = Math.sin(t * 2.5) * 0.025;
      }
      if (leftArmRef.current) leftArmRef.current.rotation.x = Math.sin(t * 2.5) * 0.05;
    }

    // Right arm throwing animation
    if (rightArmRef.current) {
      if (throwing) {
        const progress = (now - throwAnimTime) / 280;
        rightArmRef.current.rotation.x = -1.8 + progress * 2.6;
      } else if (isMoving) {
        const freq = isSkating ? 7 : isSprinting ? 14 : 9;
        const amp = isSkating ? 0.5 : isSprinting ? 0.7 : 0.45;
        rightArmRef.current.rotation.x = Math.sin(t * freq) * amp;
      } else {
        rightArmRef.current.rotation.x = -0.15;
      }
    }

    // Scarf flutter
    if (scarfRef.current) {
      const flutter = isSkating ? 0.45 : isMoving ? 0.25 : 0.06;
      scarfRef.current.rotation.x = 0.25 + Math.sin(t * 10) * flutter;
    }
  });

  if (!alive) return null;

  return (
    <group ref={rootRef}>
      {/* Overhead Name & Health Bar for other players */}
      {showOverhead && name && (
        <Html position={[0, 2.15, 0]} center distanceFactor={14} occlude={false}>
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.78)',
              padding: '3px 8px',
              borderRadius: 6,
              border: `1px solid ${accentColor}`,
              textAlign: 'center',
              minWidth: 74,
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
          <sphereGeometry args={[0.95, 16, 16]} />
          <meshBasicMaterial color={accentColor} transparent opacity={0.22} wireframe />
        </mesh>
      )}

      <group ref={bodyRef}>
        {/* Torso / Winter Parka */}
        <mesh position={[0, 0.92, 0]} castShadow>
          <capsuleGeometry args={[0.26, 0.36, 6, 12]} />
          <meshStandardMaterial color={primaryColor} roughness={0.6} />
        </mesh>
        {/* Parka white fur trim */}
        <mesh position={[0, 0.68, 0]} castShadow>
          <cylinderGeometry args={[0.29, 0.31, 0.1, 12]} />
          <meshStandardMaterial color={trimColor} roughness={0.8} />
        </mesh>

        {/* Scarf */}
        <mesh position={[0, 1.2, 0]} castShadow>
          <torusGeometry args={[0.2, 0.065, 8, 16]} />
          <meshStandardMaterial color={accentColor} roughness={0.7} />
        </mesh>
        <group ref={scarfRef} position={[0, 1.18, -0.2]}>
          <mesh position={[0, -0.18, -0.05]} castShadow>
            <boxGeometry args={[0.14, 0.38, 0.05]} />
            <meshStandardMaterial color={accentColor} roughness={0.7} />
          </mesh>
        </group>

        {/* Head (Anime proportions) */}
        <group position={[0, 1.48, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.25, 16, 16]} />
            <meshStandardMaterial color="#fde2c8" roughness={0.65} />
          </mesh>

          {/* Anime Eyes (facing +Z local forward) */}
          <mesh position={[-0.085, 0.02, 0.215]}>
            <sphereGeometry args={[0.036, 8, 8]} />
            <meshBasicMaterial color="#0f172a" />
          </mesh>
          <mesh position={[0.085, 0.02, 0.215]}>
            <sphereGeometry args={[0.036, 8, 8]} />
            <meshBasicMaterial color="#0f172a" />
          </mesh>
          {/* Eye highlights */}
          <mesh position={[-0.075, 0.035, 0.245]}>
            <sphereGeometry args={[0.012, 6, 6]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0.095, 0.035, 0.245]}>
            <sphereGeometry args={[0.012, 6, 6]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>

          {/* Hair */}
          <mesh position={[0, 0.07, -0.04]} castShadow>
            <sphereGeometry args={[0.26, 14, 14]} />
            <meshStandardMaterial color={charInfo.hairColor} roughness={0.7} />
          </mesh>

          {/* Character-specific headwear */}
          {charInfo.accessory === 'beanie' && (
            <group position={[0, 0.16, 0]}>
              <mesh castShadow>
                <sphereGeometry args={[0.24, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
                <meshStandardMaterial color={primaryColor} roughness={0.75} />
              </mesh>
              <mesh position={[0, 0.24, 0]}>
                <sphereGeometry args={[0.07, 8, 8]} />
                <meshStandardMaterial color="#ffffff" />
              </mesh>
            </group>
          )}
          {charInfo.accessory === 'goggles' && (
            <mesh position={[0, 0.15, 0.16]} rotation={[0.15, 0, 0]}>
              <boxGeometry args={[0.34, 0.1, 0.14]} />
              <meshStandardMaterial color="#38bdf8" metalness={0.5} roughness={0.2} />
            </mesh>
          )}
          {charInfo.accessory === 'earmuffs' && (
            <group>
              <mesh position={[-0.25, 0.02, 0]}>
                <sphereGeometry args={[0.08, 8, 8]} />
                <meshStandardMaterial color="#ffffff" />
              </mesh>
              <mesh position={[0.25, 0.02, 0]}>
                <sphereGeometry args={[0.08, 8, 8]} />
                <meshStandardMaterial color="#ffffff" />
              </mesh>
            </group>
          )}
        </group>

        {/* Left Arm */}
        <group ref={leftArmRef} position={[-0.33, 1.08, 0]}>
          <mesh position={[0, -0.18, 0]} castShadow>
            <capsuleGeometry args={[0.08, 0.28, 6, 8]} />
            <meshStandardMaterial color={primaryColor} roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.36, 0]}>
            <sphereGeometry args={[0.085, 8, 8]} />
            <meshStandardMaterial color={trimColor} />
          </mesh>
        </group>

        {/* Right Arm (Throwing hand with snowball) */}
        <group ref={rightArmRef} position={[0.33, 1.08, 0]}>
          <mesh position={[0, -0.18, 0]} castShadow>
            <capsuleGeometry args={[0.08, 0.28, 6, 8]} />
            <meshStandardMaterial color={primaryColor} roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.36, 0]}>
            <sphereGeometry args={[0.085, 8, 8]} />
            <meshStandardMaterial color={trimColor} />
          </mesh>
          {/* Held snowball */}
          <mesh position={[0, -0.42, 0.1]}>
            <sphereGeometry args={[0.1, 8, 8]} />
            <meshStandardMaterial color="#ffffff" roughness={0.4} />
          </mesh>
        </group>

        {/* Left Leg */}
        <group ref={leftLegRef} position={[-0.13, 0.58, 0]}>
          <mesh position={[0, -0.25, 0]} castShadow>
            <capsuleGeometry args={[0.095, 0.34, 6, 8]} />
            <meshStandardMaterial color="#1e293b" roughness={0.8} />
          </mesh>
          {/* Boot or Ice Skate */}
          <mesh position={[0, -0.5, 0.05]} castShadow>
            <boxGeometry args={[0.15, 0.14, 0.26]} />
            <meshStandardMaterial color={isSkating ? '#38bdf8' : '#334155'} roughness={0.5} />
          </mesh>
          {isSkating && (
            <mesh position={[0, -0.58, 0.05]}>
              <boxGeometry args={[0.03, 0.05, 0.32]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.15} />
            </mesh>
          )}
        </group>

        {/* Right Leg */}
        <group ref={rightLegRef} position={[0.13, 0.58, 0]}>
          <mesh position={[0, -0.25, 0]} castShadow>
            <capsuleGeometry args={[0.095, 0.34, 6, 8]} />
            <meshStandardMaterial color="#1e293b" roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.5, 0.05]} castShadow>
            <boxGeometry args={[0.15, 0.14, 0.26]} />
            <meshStandardMaterial color={isSkating ? '#38bdf8' : '#334155'} roughness={0.5} />
          </mesh>
          {isSkating && (
            <mesh position={[0, -0.58, 0.05]}>
              <boxGeometry args={[0.03, 0.05, 0.32]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.15} />
            </mesh>
          )}
        </group>
      </group>
    </group>
  );
}
