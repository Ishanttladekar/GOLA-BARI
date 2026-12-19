import React, { useMemo } from 'react';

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

function SakuraTree({ x, z, scale = 1, rot = 0, tex }) {
  return (
    <group position={[x, 0, z]} scale={scale} rotation={[0, rot, 0]}>
      <mesh position={[0, 1.55, 0]}>
        <cylinderGeometry args={[0.18, 0.34, 3.1, 7]} />
        <meshStandardMaterial
          map={tex.barkMap}
          bumpMap={tex.barkBump}
          bumpScale={0.06}
          color="#5c4033"
          roughness={0.95}
        />
      </mesh>
      <mesh position={[0, 3.25, 0]}>
        <dodecahedronGeometry args={[1.6, 1]} />
        <meshStandardMaterial color="#d88fa8" roughness={0.88} />
      </mesh>
      <mesh position={[-1.0, 2.85, 0.52]}>
        <dodecahedronGeometry args={[1.08, 1]} />
        <meshStandardMaterial color="#e5a6bc" roughness={0.88} />
      </mesh>
      <mesh position={[0.95, 2.95, -0.45]}>
        <dodecahedronGeometry args={[1.15, 1]} />
        <meshStandardMaterial color="#ecc0cf" roughness={0.88} />
      </mesh>
      <mesh position={[0.18, 3.92, 0.2]}>
        <dodecahedronGeometry args={[0.92, 1]} />
        <meshStandardMaterial color="#f2d3de" roughness={0.9} />
      </mesh>
    </group>
  );
}

function VillageHouse({ x, z, rot = 0, scale = 1, roofColor = '#3a424d', tex }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]} scale={scale}>
      <mesh position={[0, 1.2, 0]}>
        <boxGeometry args={[3.4, 2.4, 2.8]} />
        <meshStandardMaterial color="#e4dccb" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[3.5, 0.9, 2.9]} />
        <meshStandardMaterial
          map={tex.logMap}
          bumpMap={tex.logBump}
          bumpScale={0.08}
          color="#78583e"
          roughness={0.9}
        />
      </mesh>
      <mesh position={[0, 3.1, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[2.95, 1.8, 4]} />
        <meshStandardMaterial
          map={tex.roofMap}
          bumpMap={tex.roofBump}
          bumpScale={0.08}
          color={roofColor}
          roughness={0.82}
        />
      </mesh>
      <mesh position={[0, 1.35, 1.43]}>
        <boxGeometry args={[1.15, 0.72, 0.08]} />
        <meshStandardMaterial
          color="#ffe3a3"
          emissive="#d97706"
          emissiveIntensity={0.7}
          roughness={0.25}
        />
      </mesh>
      <mesh position={[0, 1.35, -1.43]}>
        <boxGeometry args={[0.98, 0.68, 0.08]} />
        <meshStandardMaterial
          color="#ffe3a3"
          emissive="#d97706"
          emissiveIntensity={0.6}
          roughness={0.25}
        />
      </mesh>
    </group>
  );
}

function GreenValleyTree({ x, z, scale = 1, tex }) {
  return (
    <group position={[x, 0, z]} scale={scale}>
      <mesh position={[0, 1.15, 0]}>
        <cylinderGeometry args={[0.18, 0.3, 2.3, 6]} />
        <meshStandardMaterial map={tex.barkMap} roughness={0.95} />
      </mesh>
      <mesh position={[0, 2.5, 0]}>
        <coneGeometry args={[1.65, 2.5, 7]} />
        <meshStandardMaterial color="#1f422b" roughness={0.92} />
      </mesh>
      <mesh position={[0, 3.7, 0]}>
        <coneGeometry args={[1.2, 2.0, 7]} />
        <meshStandardMaterial color="#275235" roughness={0.92} />
      </mesh>
      <mesh position={[0, 4.7, 0]}>
        <coneGeometry args={[0.75, 1.4, 7]} />
        <meshStandardMaterial color="#316642" roughness={0.92} />
      </mesh>
    </group>
  );
}

function CumulusCloud({ x, y, z, scale = 1, rot = 0 }) {
  return (
    <group position={[x, y, z]} scale={scale} rotation={[0, rot, 0]}>
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[5.5, 10, 8]} />
        <meshStandardMaterial color="#f8f9fb" roughness={1} metalness={0} />
      </mesh>
      <mesh position={[-5.2, -1.2, 0.8]}>
        <sphereGeometry args={[4.0, 10, 8]} />
        <meshStandardMaterial color="#eef3f8" roughness={1} metalness={0} />
      </mesh>
      <mesh position={[5.4, -1.0, -0.5]}>
        <sphereGeometry args={[4.4, 10, 8]} />
        <meshStandardMaterial color="#f6f7f9" roughness={1} metalness={0} />
      </mesh>
      <mesh position={[1.8, 3.2, -0.4]}>
        <sphereGeometry args={[3.8, 10, 8]} />
        <meshStandardMaterial color="#ffffff" roughness={1} metalness={0} />
      </mesh>
      <mesh position={[-2.2, -2.1, 0]}>
        <sphereGeometry args={[3.6, 10, 8]} />
        <meshStandardMaterial color="#d2dfec" roughness={1} metalness={0} />
      </mesh>
    </group>
  );
}

function RainbowArc() {
  const bands = [
    { r: 74, color: '#e57373' },
    { r: 72.4, color: '#ffd54f' },
    { r: 70.8, color: '#81c784' },
    { r: 69.2, color: '#64b5f6' },
    { r: 67.6, color: '#9575cd' },
  ];
  return (
    <group position={[25, 2, -98]} rotation={[0, -0.25, 0]}>
      {bands.map((b, i) => (
        <mesh key={i}>
          <torusGeometry args={[b.r, 0.78, 6, 42, Math.PI]} />
          <meshBasicMaterial color={b.color} transparent opacity={0.2} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

function AnimeScenery({ tex }) {
  const layout = useMemo(() => {
    const rand = mulberry32(20261219);

    const mountains = [];
    const mCount = 22;
    for (let i = 0; i < mCount; i++) {
      const angle = (i / mCount) * Math.PI * 2;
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
        baseColor: i % 2 === 0 ? '#5c6b7a' : '#4f5d6b',
      });
    }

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

    const roofColors = ['#464f59', '#6e493a', '#633232', '#35485e'];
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
      {/* Distant reflective alpine lakes */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-62, -0.04, -28]}>
        <circleGeometry args={[20, 24]} />
        <meshStandardMaterial color="#3b7ca6" roughness={0.18} metalness={0.28} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[64, -0.04, 32]}>
        <circleGeometry args={[22, 24]} />
        <meshStandardMaterial color="#336e96" roughness={0.18} metalness={0.28} />
      </mesh>

      {/* Natural alpine meadow foothills */}
      {layout.hills.map((h, i) => (
        <mesh key={`h_${i}`} position={[h.x, -0.8, h.z]} scale={[h.rx, h.ry, h.rz]}>
          <sphereGeometry args={[1, 12, 8]} />
          <meshStandardMaterial color={i % 2 === 0 ? '#4a6b44' : '#3d5c3a'} roughness={0.95} />
        </mesh>
      ))}

      {/* Realistic snow-capped Mt. Fuji */}
      <group position={[-12, -2, -128]}>
        <mesh position={[0, 34, 0]}>
          <coneGeometry args={[62, 68, 20]} />
          <meshStandardMaterial
            map={tex.rockMap}
            bumpMap={tex.rockBump}
            bumpScale={0.18}
            color="#5a6d87"
            roughness={0.95}
          />
        </mesh>
        <mesh position={[0, 52.5, 0]}>
          <coneGeometry args={[29, 32, 20]} />
          <meshStandardMaterial color="#eef3f8" roughness={0.88} />
        </mesh>
        <mesh position={[0, 67.5, 0]}>
          <cylinderGeometry args={[6.5, 8.2, 2.2, 14]} />
          <meshStandardMaterial color="#e6edf4" roughness={0.9} />
        </mesh>
      </group>

      {/* Subtle natural rainbow arc */}
      <RainbowArc />

      {/* Realistic alpine granite mountain ring */}
      {layout.mountains.map((m, i) => (
        <group key={`m_${i}`} position={[m.x, m.height / 2 - 2, m.z]} rotation={[0, m.rot, 0]}>
          <mesh>
            <coneGeometry args={[m.radius, m.height, 8]} />
            <meshStandardMaterial
              map={tex.rockMap}
              bumpMap={tex.rockBump}
              bumpScale={0.14}
              color={m.baseColor}
              roughness={0.95}
            />
          </mesh>
          {m.hasSnow && (
            <mesh position={[0, m.height * 0.24, 0]}>
              <coneGeometry args={[m.radius * 0.54, m.height * 0.52, 8]} />
              <meshStandardMaterial color="#e8eff5" roughness={0.88} />
            </mesh>
          )}
        </group>
      ))}

      {/* Natural cherry blossom trees */}
      {layout.sakuras.map((s, i) => (
        <SakuraTree key={`sk_${i}`} {...s} tex={tex} />
      ))}

      {/* Dark evergreen valley pines */}
      {layout.greenTrees.map((t, i) => (
        <GreenValleyTree key={`gt_${i}`} {...t} tex={tex} />
      ))}

      {/* Realistic wooden alpine cottages */}
      {layout.houses.map((hs, i) => (
        <VillageHouse key={`hs_${i}`} {...hs} tex={tex} />
      ))}

      {/* Soft sunlit winter cumulus clouds */}
      {layout.clouds.map((c, i) => (
        <CumulusCloud key={`cl_${i}`} {...c} />
      ))}
    </group>
  );
}

export default React.memo(AnimeScenery);
