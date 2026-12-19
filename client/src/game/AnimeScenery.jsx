import React, { useMemo } from 'react';
import * as THREE from 'three';

// Seeded pseudo-random so scenery looks handcrafted & consistent across players
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function SakuraTree({ x, z, scale = 1, rot = 0, gradient }) {
  return (
    <group position={[x, 0, z]} scale={scale} rotation={[0, rot, 0]}>
      {/* Trunk */}
      <mesh position={[0, 1.5, 0]}>
        <cylinderGeometry args={[0.2, 0.35, 3.0, 6]} />
        <meshToonMaterial color="#5c3a2a" gradientMap={gradient} />
      </mesh>
      {/* Layered pink cherry blossom canopy */}
      <mesh position={[0, 3.2, 0]}>
        <dodecahedronGeometry args={[1.65, 0]} />
        <meshToonMaterial color="#f472b6" gradientMap={gradient} />
      </mesh>
      <mesh position={[-1.0, 2.85, 0.55]}>
        <dodecahedronGeometry args={[1.1, 0]} />
        <meshToonMaterial color="#f9a8d4" gradientMap={gradient} />
      </mesh>
      <mesh position={[0.95, 2.95, -0.45]}>
        <dodecahedronGeometry args={[1.18, 0]} />
        <meshToonMaterial color="#fbcfe8" gradientMap={gradient} />
      </mesh>
      <mesh position={[0.2, 3.9, 0.2]}>
        <dodecahedronGeometry args={[0.95, 0]} />
        <meshToonMaterial color="#fce7f3" gradientMap={gradient} />
      </mesh>
    </group>
  );
}

function VillageHouse({ x, z, rot = 0, scale = 1, roofColor = '#334155', gradient }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]} scale={scale}>
      {/* Wooden/plaster walls */}
      <mesh position={[0, 1.2, 0]}>
        <boxGeometry args={[3.4, 2.4, 2.8]} />
        <meshToonMaterial color="#fef3c7" gradientMap={gradient} />
      </mesh>
      {/* Lower timber band */}
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[3.5, 0.9, 2.9]} />
        <meshToonMaterial color="#6b4226" gradientMap={gradient} />
      </mesh>
      {/* Pitched anime roof */}
      <mesh position={[0, 3.1, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[2.95, 1.8, 4]} />
        <meshToonMaterial color={roofColor} gradientMap={gradient} />
      </mesh>
      {/* Warm glowing windows */}
      <mesh position={[0, 1.35, 1.43]}>
        <boxGeometry args={[1.2, 0.75, 0.08]} />
        <meshBasicMaterial color="#fde68a" />
      </mesh>
      <mesh position={[0, 1.35, -1.43]}>
        <boxGeometry args={[1.0, 0.7, 0.08]} />
        <meshBasicMaterial color="#fcd34d" />
      </mesh>
    </group>
  );
}

function GreenValleyTree({ x, z, scale = 1, gradient }) {
  return (
    <group position={[x, 0, z]} scale={scale}>
      <mesh position={[0, 1.1, 0]}>
        <cylinderGeometry args={[0.2, 0.32, 2.2, 5]} />
        <meshToonMaterial color="#5c3a21" gradientMap={gradient} />
      </mesh>
      <mesh position={[0, 2.5, 0]}>
        <coneGeometry args={[1.65, 2.5, 6]} />
        <meshToonMaterial color="#16a34a" gradientMap={gradient} />
      </mesh>
      <mesh position={[0, 3.7, 0]}>
        <coneGeometry args={[1.2, 2.0, 6]} />
        <meshToonMaterial color="#22c55e" gradientMap={gradient} />
      </mesh>
      <mesh position={[0, 4.7, 0]}>
        <coneGeometry args={[0.75, 1.4, 6]} />
        <meshToonMaterial color="#4ade80" gradientMap={gradient} />
      </mesh>
    </group>
  );
}

function CumulusCloud({ x, y, z, scale = 1, rot = 0 }) {
  return (
    <group position={[x, y, z]} scale={scale} rotation={[0, rot, 0]}>
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[5.5, 8, 6]} />
        <meshBasicMaterial color="#fffdf7" />
      </mesh>
      <mesh position={[-5.2, -1.2, 0.8]}>
        <sphereGeometry args={[4.0, 8, 6]} />
        <meshBasicMaterial color="#f8fbff" />
      </mesh>
      <mesh position={[5.4, -1.0, -0.5]}>
        <sphereGeometry args={[4.4, 8, 6]} />
        <meshBasicMaterial color="#fffaf0" />
      </mesh>
      <mesh position={[1.8, 3.2, -0.4]}>
        <sphereGeometry args={[3.8, 8, 6]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[-2.2, -2.1, 0]}>
        <sphereGeometry args={[3.6, 8, 6]} />
        <meshBasicMaterial color="#dbeafe" />
      </mesh>
    </group>
  );
}

function RainbowArc() {
  const bands = [
    { r: 74, color: '#f87171' },
    { r: 72.4, color: '#fbbf24' },
    { r: 70.8, color: '#4ade80' },
    { r: 69.2, color: '#38bdf8' },
    { r: 67.6, color: '#a78bfa' },
  ];
  return (
    <group position={[25, 2, -98]} rotation={[0, -0.25, 0]}>
      {bands.map((b, i) => (
        <mesh key={i}>
          <torusGeometry args={[b.r, 0.85, 6, 42, Math.PI]} />
          <meshBasicMaterial color={b.color} transparent opacity={0.34} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

function AnimeScenery({ gradient }) {
  const layout = useMemo(() => {
    const rand = mulberry32(20261219);

    // 1. Lush alpine mountain ring (deep blue + green foothills + crisp snow caps)
    const mountains = [];
    const mCount = 22;
    for (let i = 0; i < mCount; i++) {
      const angle = (i / mCount) * Math.PI * 2;
      // Leave a nice clear sightline for Mt. Fuji on North-West
      const dist = 94 + rand() * 18;
      const height = 28 + rand() * 26;
      const radius = 19 + rand() * 11;
      mountains.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        height,
        radius,
        rot: rand() * Math.PI,
        hasSnow: height > 34,
        baseColor: i % 2 === 0 ? '#3b6ea5' : '#2e5d8c',
      });
    }

    // 2. Green rolling foothills right outside arena walls
    const hills = [];
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2 + 0.15;
      const dist = 62 + rand() * 14;
      hills.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        rx: 12 + rand() * 8,
        ry: 4.5 + rand() * 4,
        rz: 10 + rand() * 7,
      });
    }

    // 3. Pink Sakura (cherry blossom) trees outside boundary
    const sakuras = [];
    for (let i = 0; i < 28; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = 45 + rand() * 22;
      sakuras.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        scale: 0.95 + rand() * 0.75,
        rot: rand() * Math.PI * 2,
      });
    }

    // 4. Vibrant green valley pine trees
    const greenTrees = [];
    for (let i = 0; i < 24; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = 48 + rand() * 28;
      greenTrees.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        scale: 0.9 + rand() * 0.85,
      });
    }

    // 5. Cozy Japanese village houses on distant foothills
    const roofColors = ['#334155', '#b45309', '#991b1b', '#1e3a8a'];
    const houses = [];
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2 + (rand() - 0.5) * 0.22;
      const dist = 54 + rand() * 14;
      houses.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        rot: -angle + Math.PI / 2,
        scale: 0.9 + rand() * 0.4,
        roofColor: roofColors[i % roofColors.length],
      });
    }

    // 6. Fluffy anime cumulus clouds encircling the horizon
    const clouds = [];
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2 + (rand() - 0.5) * 0.2;
      const dist = 105 + rand() * 28;
      clouds.push({
        x: Math.cos(angle) * dist,
        y: 28 + rand() * 22,
        z: Math.sin(angle) * dist,
        scale: 1.0 + rand() * 0.85,
        rot: -angle,
      });
    }

    return { mountains, hills, sakuras, greenTrees, houses, clouds };
  }, []);

  return (
    <group>
      {/* Distant sparkling alpine water lakes outside the walls */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-62, -0.05, -28]}>
        <circleGeometry args={[20, 24]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[64, -0.05, 32]}>
        <circleGeometry args={[22, 24]} />
        <meshBasicMaterial color="#2ea8e6" />
      </mesh>

      {/* Lush green valley foothills outside boundary */}
      {layout.hills.map((h, i) => (
        <mesh key={`h_${i}`} position={[h.x, -0.8, h.z]} scale={[h.rx, h.ry, h.rz]}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshToonMaterial color={i % 2 === 0 ? '#4ade80' : '#22c55e'} gradientMap={gradient} />
        </mesh>
      ))}

      {/* Iconic snow-capped Mt. Fuji towering on the far horizon */}
      <group position={[-12, -2, -128]}>
        <mesh position={[0, 34, 0]}>
          <coneGeometry args={[62, 68, 16]} />
          <meshToonMaterial color="#2b5d9e" gradientMap={gradient} />
        </mesh>
        {/* Crisp white snow peak */}
        <mesh position={[0, 52.5, 0]}>
          <coneGeometry args={[29, 32, 16]} />
          <meshToonMaterial color="#f8fcff" gradientMap={gradient} />
        </mesh>
        {/* Flat crater top */}
        <mesh position={[0, 67.5, 0]}>
          <cylinderGeometry args={[6.5, 8.2, 2.2, 12]} />
          <meshToonMaterial color="#f0f9ff" gradientMap={gradient} />
        </mesh>
      </group>

      {/* Delicate pastel anime rainbow arc */}
      <RainbowArc />

      {/* Snowy alpine mountain ring */}
      {layout.mountains.map((m, i) => (
        <group key={`m_${i}`} position={[m.x, m.height / 2 - 2, m.z]} rotation={[0, m.rot, 0]}>
          <mesh>
            <coneGeometry args={[m.radius, m.height, 6]} />
            <meshToonMaterial color={m.baseColor} gradientMap={gradient} />
          </mesh>
          {m.hasSnow && (
            <mesh position={[0, m.height * 0.24, 0]}>
              <coneGeometry args={[m.radius * 0.54, m.height * 0.52, 6]} />
              <meshToonMaterial color="#f8fcff" gradientMap={gradient} />
            </mesh>
          )}
        </group>
      ))}

      {/* Pink Sakura cherry blossom trees */}
      {layout.sakuras.map((s, i) => (
        <SakuraTree key={`sk_${i}`} {...s} gradient={gradient} />
      ))}

      {/* Green valley pines */}
      {layout.greenTrees.map((t, i) => (
        <GreenValleyTree key={`gt_${i}`} {...t} gradient={gradient} />
      ))}

      {/* Cozy Japanese village cottages with glowing windows */}
      {layout.houses.map((hs, i) => (
        <VillageHouse key={`hs_${i}`} {...hs} gradient={gradient} />
      ))}

      {/* Towering fluffy anime cumulus clouds */}
      {layout.clouds.map((c, i) => (
        <CumulusCloud key={`cl_${i}`} {...c} />
      ))}
    </group>
  );
}

export default React.memo(AnimeScenery);
