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
        <cylinderGeometry args={[0.18, 0.32, 3.1, 5]} />
        <meshLambertMaterial map={tex.barkMap} color="#6b4e3d" />
      </mesh>
      <mesh position={[0, 3.3, 0]}>
        <dodecahedronGeometry args={[1.9, 0]} />
        <meshLambertMaterial color="#e09bb3" />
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
      <mesh position={[0, 2.9, 0]}>
        <coneGeometry args={[1.8, 3.6, 5]} />
        <meshLambertMaterial color="#21472f" />
      </mesh>
    </group>
  );
}

function CumulusCloud({ x, y, z, scale = 1, rot = 0 }) {
  return (
    <group position={[x, y, z]} scale={scale} rotation={[0, rot, 0]}>
      <mesh>
        <sphereGeometry args={[6.2, 6, 4]} />
        <meshBasicMaterial color="#f8fbff" fog={false} />
      </mesh>
      <mesh position={[5.6, -1.0, 0]}>
        <sphereGeometry args={[4.6, 6, 4]} />
        <meshBasicMaterial color="#eef4fa" fog={false} />
      </mesh>
    </group>
  );
}

function RainbowArc() {
  const bands = [
    { r: 74, color: '#e57373' },
    { r: 71.8, color: '#ffd54f' },
    { r: 69.6, color: '#64b5f6' },
  ];
  return (
    <group position={[25, 2, -98]} rotation={[0, -0.25, 0]}>
      {bands.map((b, i) => (
        <mesh key={i}>
          <torusGeometry args={[b.r, 1.1, 4, 22, Math.PI]} />
          <meshBasicMaterial color={b.color} transparent opacity={0.18} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

function AnimeScenery({ tex }) {
  const layout = useMemo(() => {
    const rand = mulberry32(20261219);

    const mountains = [];
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2;
      const dist = 96 + rand() * 14;
      const height = 28 + rand() * 24;
      const radius = 25 + rand() * 10;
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

    const sakuras = [];
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + 0.2;
      const dist = 47 + rand() * 14;
      sakuras.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        scale: 1.2 + rand() * 0.55,
        rot: rand() * Math.PI * 2,
      });
    }

    const greenTrees = [];
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + 0.5;
      const dist = 51 + rand() * 16;
      greenTrees.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        scale: 1.2 + rand() * 0.6,
      });
    }

    const roofColors = ['#464f59', '#6e493a', '#633232', '#35485e'];
    const houses = [];
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2 + 0.1;
      const dist = 55 + rand() * 10;
      houses.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        rot: -angle + Math.PI / 2,
        scale: 1.05 + rand() * 0.25,
        roofColor: roofColors[i % roofColors.length],
      });
    }

    const clouds = [];
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      clouds.push({
        x: Math.cos(angle) * 112,
        y: 34 + rand() * 14,
        z: Math.sin(angle) * 112,
        scale: 1.3 + rand() * 0.6,
        rot: -angle,
      });
    }

    return { mountains, sakuras, greenTrees, houses, clouds };
  }, []);

  return (
    <group>
      {/* Distant alpine lakes */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-62, -0.04, -28]}>
        <circleGeometry args={[20, 14]} />
        <meshBasicMaterial color="#4286b3" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[64, -0.04, 32]}>
        <circleGeometry args={[22, 14]} />
        <meshBasicMaterial color="#3877a3" />
      </mesh>

      {/* Snow-capped Mt. Fuji */}
      <group position={[-12, -2, -128]}>
        <mesh position={[0, 34, 0]}>
          <coneGeometry args={[62, 68, 12]} />
          <meshLambertMaterial map={tex.rockMap} color="#5a6d87" />
        </mesh>
        <mesh position={[0, 52.5, 0]}>
          <coneGeometry args={[29, 32, 12]} />
          <meshLambertMaterial color="#eef3f8" />
        </mesh>
      </group>

      <RainbowArc />

      {layout.mountains.map((m, i) => (
        <group key={`m_${i}`} position={[m.x, m.height / 2 - 2, m.z]} rotation={[0, m.rot, 0]}>
          <mesh>
            <coneGeometry args={[m.radius, m.height, 5]} />
            <meshLambertMaterial map={tex.rockMap} color={m.baseColor} />
          </mesh>
          {m.hasSnow && (
            <mesh position={[0, m.height * 0.24, 0]}>
              <coneGeometry args={[m.radius * 0.54, m.height * 0.52, 5]} />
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
