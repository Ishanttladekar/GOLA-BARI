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
        <cylinderGeometry args={[0.18, 0.34, 3.1, 6]} />
        <meshLambertMaterial map={tex.barkMap} color="#6b4e3d" />
      </mesh>
      <mesh position={[0, 3.25, 0]}>
        <dodecahedronGeometry args={[1.65, 0]} />
        <meshLambertMaterial color="#d88fa8" />
      </mesh>
      <mesh position={[-1.0, 2.9, 0.52]}>
        <dodecahedronGeometry args={[1.15, 0]} />
        <meshLambertMaterial color="#e8aec2" />
      </mesh>
      <mesh position={[0.95, 3.0, -0.45]}>
        <dodecahedronGeometry args={[1.2, 0]} />
        <meshLambertMaterial color="#f0c8d6" />
      </mesh>
    </group>
  );
}

function VillageHouse({ x, z, rot = 0, scale = 1, roofColor = '#464f59', tex }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]} scale={scale}>
      <mesh position={[0, 1.2, 0]}>
        <boxGeometry args={[3.4, 2.4, 2.8]} />
        <meshLambertMaterial color="#e4dccb" />
      </mesh>
      <mesh position={[0, 3.1, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[2.95, 1.8, 4]} />
        <meshLambertMaterial map={tex.roofMap} color={roofColor} />
      </mesh>
      <mesh position={[0, 1.35, 1.43]}>
        <boxGeometry args={[1.15, 0.72, 0.08]} />
        <meshBasicMaterial color="#ffd98a" />
      </mesh>
    </group>
  );
}

function GreenValleyTree({ x, z, scale = 1, tex }) {
  return (
    <group position={[x, 0, z]} scale={scale}>
      <mesh position={[0, 1.15, 0]}>
        <cylinderGeometry args={[0.18, 0.3, 2.3, 5]} />
        <meshLambertMaterial map={tex.barkMap} />
      </mesh>
      <mesh position={[0, 2.6, 0]}>
        <coneGeometry args={[1.7, 2.7, 6]} />
        <meshLambertMaterial color="#1f422b" />
      </mesh>
      <mesh position={[0, 3.9, 0]}>
        <coneGeometry args={[1.2, 2.2, 6]} />
        <meshLambertMaterial color="#2c5c3c" />
      </mesh>
    </group>
  );
}

function CumulusCloud({ x, y, z, scale = 1, rot = 0 }) {
  return (
    <group position={[x, y, z]} scale={scale} rotation={[0, rot, 0]}>
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[5.8, 7, 5]} />
        <meshBasicMaterial color="#f9fafc" fog={false} />
      </mesh>
      <mesh position={[-5.2, -1.2, 0.6]}>
        <sphereGeometry args={[4.2, 7, 5]} />
        <meshBasicMaterial color="#eef4fa" fog={false} />
      </mesh>
      <mesh position={[5.4, -1.0, -0.5]}>
        <sphereGeometry args={[4.5, 7, 5]} />
        <meshBasicMaterial color="#f5f8fc" fog={false} />
      </mesh>
      <mesh position={[1.5, 3.0, -0.4]}>
        <sphereGeometry args={[3.9, 7, 5]} />
        <meshBasicMaterial color="#ffffff" fog={false} />
      </mesh>
    </group>
  );
}

function RainbowArc() {
  const bands = [
    { r: 74, color: '#e57373' },
    { r: 72.2, color: '#ffd54f' },
    { r: 70.4, color: '#81c784' },
    { r: 68.6, color: '#64b5f6' },
  ];
  return (
    <group position={[25, 2, -98]} rotation={[0, -0.25, 0]}>
      {bands.map((b, i) => (
        <mesh key={i}>
          <torusGeometry args={[b.r, 0.9, 5, 30, Math.PI]} />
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
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2;
      const dist = 94 + rand() * 18;
      const height = 28 + rand() * 26;
      const radius = 22 + rand() * 11;
      mountains.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        height,
        radius,
        rot: rand() * Math.PI,
        hasSnow: height > 33,
        baseColor: i % 2 === 0 ? '#5c6b7a' : '#4f5d6b',
      });
    }

    const hills = [];
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2 + 0.15;
      const dist = 62 + rand() * 14;
      hills.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        rx: 15 + rand() * 9,
        ry: 4.5 + rand() * 4,
        rz: 12 + rand() * 8,
      });
    }

    const sakuras = [];
    for (let i = 0; i < 14; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = 46 + rand() * 20;
      sakuras.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        scale: 1.05 + rand() * 0.75,
        rot: rand() * Math.PI * 2,
      });
    }

    const greenTrees = [];
    for (let i = 0; i < 12; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = 49 + rand() * 26;
      greenTrees.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        scale: 1.0 + rand() * 0.85,
      });
    }

    const roofColors = ['#464f59', '#6e493a', '#633232', '#35485e'];
    const houses = [];
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + (rand() - 0.5) * 0.22;
      const dist = 54 + rand() * 14;
      houses.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        rot: -angle + Math.PI / 2,
        scale: 0.95 + rand() * 0.4,
        roofColor: roofColors[i % roofColors.length],
      });
    }

    const clouds = [];
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + (rand() - 0.5) * 0.2;
      const dist = 108 + rand() * 24;
      clouds.push({
        x: Math.cos(angle) * dist,
        y: 30 + rand() * 20,
        z: Math.sin(angle) * dist,
        scale: 1.15 + rand() * 0.8,
        rot: -angle,
      });
    }

    return { mountains, hills, sakuras, greenTrees, houses, clouds };
  }, []);

  return (
    <group>
      {/* Distant alpine lakes */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-62, -0.04, -28]}>
        <circleGeometry args={[20, 18]} />
        <meshBasicMaterial color="#4286b3" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[64, -0.04, 32]}>
        <circleGeometry args={[22, 18]} />
        <meshBasicMaterial color="#3877a3" />
      </mesh>

      {/* Rolling green alpine foothills */}
      {layout.hills.map((h, i) => (
        <mesh key={`h_${i}`} position={[h.x, -0.8, h.z]} scale={[h.rx, h.ry, h.rz]}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshLambertMaterial color={i % 2 === 0 ? '#4a6b44' : '#3d5c3a'} />
        </mesh>
      ))}

      {/* Snow-capped Mt. Fuji */}
      <group position={[-12, -2, -128]}>
        <mesh position={[0, 34, 0]}>
          <coneGeometry args={[62, 68, 14]} />
          <meshLambertMaterial map={tex.rockMap} color="#5a6d87" />
        </mesh>
        <mesh position={[0, 52.5, 0]}>
          <coneGeometry args={[29, 32, 14]} />
          <meshLambertMaterial color="#eef3f8" />
        </mesh>
        <mesh position={[0, 67.5, 0]}>
          <cylinderGeometry args={[6.5, 8.2, 2.2, 10]} />
          <meshLambertMaterial color="#e6edf4" />
        </mesh>
      </group>

      {/* Subtle rainbow arc */}
      <RainbowArc />

      {/* Alpine granite mountain ring */}
      {layout.mountains.map((m, i) => (
        <group key={`m_${i}`} position={[m.x, m.height / 2 - 2, m.z]} rotation={[0, m.rot, 0]}>
          <mesh>
            <coneGeometry args={[m.radius, m.height, 7]} />
            <meshLambertMaterial map={tex.rockMap} color={m.baseColor} />
          </mesh>
          {m.hasSnow && (
            <mesh position={[0, m.height * 0.24, 0]}>
              <coneGeometry args={[m.radius * 0.54, m.height * 0.52, 7]} />
              <meshLambertMaterial color="#e8eff5" />
            </mesh>
          )}
        </group>
      ))}

      {layout.sakuras.map((s, i) => (
        <SakuraTree key={`sk_${i}`} {...s} tex={tex} />
      ))}
      {layout.greenTrees.map((t, i) => (
        <GreenValleyTree key={`gt_${i}`} {...t} tex={tex} />
      ))}
      {layout.houses.map((hs, i) => (
        <VillageHouse key={`hs_${i}`} {...hs} tex={tex} />
      ))}
      {layout.clouds.map((c, i) => (
        <CumulusCloud key={`cl_${i}`} {...c} />
      ))}
    </group>
  );
}

export default React.memo(AnimeScenery);
