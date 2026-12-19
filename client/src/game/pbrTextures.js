import * as THREE from 'three';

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

function makeCanvas(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d') };
}

function configureTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

let cached = null;

export function getPBRTextures() {
  if (cached) return cached;

  // 1. Snow ground (soft drifts, crystalline sparkle, cool crevices + bump)
  const snowColor = makeCanvas(256);
  const snowBump = makeCanvas(256);
  {
    const rand = mulberry32(101);
    const { ctx } = snowColor;
    const { ctx: bctx } = snowBump;
    ctx.fillStyle = '#e7eef5';
    ctx.fillRect(0, 0, 256, 256);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 256, 256);

    // Wind-blown snow drift undulations
    for (let i = 0; i < 65; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const rx = 28 + rand() * 54;
      const ry = 10 + rand() * 20;
      const bright = rand() > 0.45;
      const grad = ctx.createRadialGradient(x, y, 2, x, y, rx);
      grad.addColorStop(0, bright ? 'rgba(255,255,255,0.45)' : 'rgba(186,204,224,0.28)');
      grad.addColorStop(1, 'rgba(231,238,245,0)');
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, ry / rx);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const bg = bctx.createRadialGradient(x, y, 2, x, y, rx);
      bg.addColorStop(0, bright ? 'rgba(235,235,235,0.4)' : 'rgba(40,40,40,0.35)');
      bg.addColorStop(1, 'rgba(128,128,128,0)');
      bctx.save();
      bctx.translate(x, y);
      bctx.scale(1, ry / rx);
      bctx.fillStyle = bg;
      bctx.beginPath();
      bctx.arc(0, 0, rx, 0, Math.PI * 2);
      bctx.fill();
      bctx.restore();
    }
    // Fine icy grain / crystalline flecks
    for (let i = 0; i < 1400; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.65)' : 'rgba(176,196,220,0.28)';
      ctx.fillRect(x, y, 1.5, 1.5);
      bctx.fillStyle = rand() > 0.5 ? 'rgba(210,210,210,0.35)' : 'rgba(90,90,90,0.3)';
      bctx.fillRect(x, y, 2, 2);
    }
  }

  // 2. Cabin weathered horizontal timber logs + bump
  const logColor = makeCanvas(256);
  const logBump = makeCanvas(256);
  {
    const rand = mulberry32(202);
    const { ctx } = logColor;
    const { ctx: bctx } = logBump;
    const rows = 8;
    const rowH = 256 / rows;
    for (let r = 0; r < rows; r++) {
      const y0 = r * rowH;
      const shade = 0.86 + rand() * 0.24;
      const g = ctx.createLinearGradient(0, y0, 0, y0 + rowH);
      g.addColorStop(0, `rgb(${Math.round(78 * shade)},${Math.round(48 * shade)},${Math.round(28 * shade)})`);
      g.addColorStop(0.28, `rgb(${Math.round(118 * shade)},${Math.round(74 * shade)},${Math.round(42 * shade)})`);
      g.addColorStop(0.75, `rgb(${Math.round(98 * shade)},${Math.round(60 * shade)},${Math.round(34 * shade)})`);
      g.addColorStop(1, `rgb(${Math.round(44 * shade)},${Math.round(26 * shade)},${Math.round(14 * shade)})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, y0, 256, rowH);

      const bg = bctx.createLinearGradient(0, y0, 0, y0 + rowH);
      bg.addColorStop(0, '#1e1e1e');
      bg.addColorStop(0.4, '#e6e6e6');
      bg.addColorStop(0.85, '#999999');
      bg.addColorStop(1, '#101010');
      bctx.fillStyle = bg;
      bctx.fillRect(0, y0, 256, rowH);

      // Wood grain fibers
      for (let f = 0; f < 18; f++) {
        const fy = y0 + 2 + rand() * (rowH - 4);
        ctx.strokeStyle = rand() > 0.5 ? 'rgba(42,24,12,0.32)' : 'rgba(155,105,65,0.2)';
        ctx.lineWidth = 0.8 + rand() * 1.2;
        ctx.beginPath();
        ctx.moveTo(0, fy);
        ctx.bezierCurveTo(85, fy + (rand() - 0.5) * 3, 170, fy + (rand() - 0.5) * 3, 256, fy);
        ctx.stroke();

        bctx.strokeStyle = rand() > 0.5 ? 'rgba(40,40,40,0.35)' : 'rgba(220,220,220,0.25)';
        bctx.lineWidth = 1;
        bctx.beginPath();
        bctx.moveTo(0, fy);
        bctx.lineTo(256, fy);
        bctx.stroke();
      }
      // Occasional knot
      if (rand() > 0.45) {
        const kx = 24 + rand() * 208;
        const ky = y0 + rowH * (0.35 + rand() * 0.3);
        ctx.fillStyle = 'rgba(38,22,10,0.55)';
        ctx.beginPath();
        ctx.ellipse(kx, ky, 5, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 3. Wooden crate / barricade planks + nail heads + bump
  const plankColor = makeCanvas(256);
  const plankBump = makeCanvas(256);
  {
    const rand = mulberry32(303);
    const { ctx } = plankColor;
    const { ctx: bctx } = plankBump;
    const cols = 6;
    const colW = 256 / cols;
    for (let c = 0; c < cols; c++) {
      const x0 = c * colW;
      const s = 0.88 + rand() * 0.24;
      ctx.fillStyle = `rgb(${Math.round(142 * s)},${Math.round(98 * s)},${Math.round(58 * s)})`;
      ctx.fillRect(x0, 0, colW, 256);
      bctx.fillStyle = '#c8c8c8';
      bctx.fillRect(x0, 0, colW, 256);

      // Seam between planks
      ctx.fillStyle = '#3d2514';
      ctx.fillRect(x0, 0, 2.5, 256);
      bctx.fillStyle = '#181818';
      bctx.fillRect(x0, 0, 3, 256);

      // Vertical wood grain lines
      for (let f = 0; f < 16; f++) {
        const fx = x0 + 3 + rand() * (colW - 6);
        ctx.strokeStyle = rand() > 0.5 ? 'rgba(65,38,18,0.26)' : 'rgba(195,145,95,0.2)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(fx, 0);
        ctx.lineTo(fx + (rand() - 0.5) * 3, 256);
        ctx.stroke();
      }

      // Iron nail heads near top/bottom
      ctx.fillStyle = '#2d3138';
      bctx.fillStyle = '#ffffff';
      for (const ny of [16, 240]) {
        ctx.beginPath();
        ctx.arc(x0 + 10, ny, 2.2, 0, Math.PI * 2);
        ctx.arc(x0 + colW - 8, ny, 2.2, 0, Math.PI * 2);
        ctx.fill();
        bctx.beginPath();
        bctx.arc(x0 + 10, ny, 2.2, 0, Math.PI * 2);
        bctx.arc(x0 + colW - 8, ny, 2.2, 0, Math.PI * 2);
        bctx.fill();
      }
    }
  }

  // 4. Granite rock + bump
  const rockColor = makeCanvas(256);
  const rockBump = makeCanvas(256);
  {
    const rand = mulberry32(404);
    const { ctx } = rockColor;
    const { ctx: bctx } = rockBump;
    ctx.fillStyle = '#68707a';
    ctx.fillRect(0, 0, 256, 256);
    bctx.fillStyle = '#7c7c7c';
    bctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 160; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const r = 8 + rand() * 28;
      const tone = 72 + Math.floor(rand() * 78);
      ctx.fillStyle = `rgba(${tone},${tone + 4},${tone + 10},0.35)`;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * (0.45 + rand() * 0.55), rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();

      const bt = 30 + Math.floor(rand() * 195);
      bctx.fillStyle = `rgba(${bt},${bt},${bt},0.42)`;
      bctx.beginPath();
      bctx.ellipse(x, y, r, r * 0.6, rand() * Math.PI, 0, Math.PI * 2);
      bctx.fill();
    }
    // Mineral speckles
    for (let i = 0; i < 1800; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const light = rand() > 0.5;
      ctx.fillStyle = light ? 'rgba(215,222,230,0.35)' : 'rgba(32,36,42,0.4)';
      ctx.fillRect(x, y, 2, 2);
    }
    // Cracks
    ctx.strokeStyle = 'rgba(28,32,38,0.5)';
    bctx.strokeStyle = 'rgba(15,15,15,0.75)';
    for (let i = 0; i < 12; i++) {
      let cx = rand() * 256;
      let cy = rand() * 256;
      ctx.lineWidth = 1 + rand() * 1.4;
      bctx.lineWidth = 2;
      ctx.beginPath();
      bctx.beginPath();
      ctx.moveTo(cx, cy);
      bctx.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += (rand() - 0.5) * 44;
        cy += (rand() - 0.5) * 44;
        ctx.lineTo(cx, cy);
        bctx.lineTo(cx, cy);
      }
      ctx.stroke();
      bctx.stroke();
    }
  }

  // 5. Glacial ice block (deep translucent frost veins + fractures)
  const iceColor = makeCanvas(256);
  const iceBump = makeCanvas(256);
  {
    const rand = mulberry32(505);
    const { ctx } = iceColor;
    const { ctx: bctx } = iceBump;
    const g = ctx.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, '#bfe6f7');
    g.addColorStop(0.45, '#7bc4e6');
    g.addColorStop(1, '#4ea0cc');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    bctx.fillStyle = '#909090';
    bctx.fillRect(0, 0, 256, 256);

    // Sub-surface frost clouds
    for (let i = 0; i < 36; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const r = 18 + rand() * 44;
      const rg = ctx.createRadialGradient(x, y, 2, x, y, r);
      rg.addColorStop(0, rand() > 0.4 ? 'rgba(240,250,255,0.45)' : 'rgba(56,125,172,0.32)');
      rg.addColorStop(1, 'rgba(123,196,230,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Sharp crystalline fracture lines
    for (let i = 0; i < 20; i++) {
      let x = rand() * 256;
      let y = rand() * 256;
      ctx.strokeStyle = rand() > 0.35 ? 'rgba(255,255,255,0.72)' : 'rgba(25,75,112,0.45)';
      ctx.lineWidth = 0.8 + rand() * 1.4;
      bctx.strokeStyle = 'rgba(245,245,245,0.8)';
      bctx.lineWidth = 1.6;
      ctx.beginPath();
      bctx.beginPath();
      ctx.moveTo(x, y);
      bctx.moveTo(x, y);
      for (let s = 0; s < 4; s++) {
        x += (rand() - 0.5) * 65;
        y += (rand() - 0.5) * 65;
        ctx.lineTo(x, cyClamp(y));
        bctx.lineTo(x, cyClamp(y));
      }
      ctx.stroke();
      bctx.stroke();
    }
  }

  // 6. Pine bark (rough vertical ridges)
  const barkColor = makeCanvas(128);
  const barkBump = makeCanvas(128);
  {
    const rand = mulberry32(606);
    const { ctx } = barkColor;
    const { ctx: bctx } = barkBump;
    ctx.fillStyle = '#4a3323';
    ctx.fillRect(0, 0, 128, 128);
    bctx.fillStyle = '#707070';
    bctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 80; i++) {
      const x = rand() * 128;
      const w = 2 + rand() * 5;
      const d = rand() > 0.45;
      ctx.fillStyle = d ? 'rgba(42,26,16,0.55)' : 'rgba(104,74,52,0.45)';
      ctx.fillRect(x, 0, w, 128);
      bctx.fillStyle = d ? 'rgba(30,30,30,0.6)' : 'rgba(215,215,215,0.5)';
      bctx.fillRect(x, 0, w, 128);
    }
  }

  // 7. Roof shingles
  const roofColor = makeCanvas(256);
  const roofBump = makeCanvas(256);
  {
    const rand = mulberry32(707);
    const { ctx } = roofColor;
    const { ctx: bctx } = roofBump;
    ctx.fillStyle = '#2c333c';
    ctx.fillRect(0, 0, 256, 256);
    bctx.fillStyle = '#404040';
    bctx.fillRect(0, 0, 256, 256);
    const rows = 10;
    const cols = 8;
    const rh = 256 / rows;
    const cw = 256 / cols;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 === 0 ? 0 : cw / 2;
      for (let c = -1; c <= cols; c++) {
        const s = 0.82 + rand() * 0.34;
        ctx.fillStyle = `rgb(${Math.round(52 * s)},${Math.round(58 * s)},${Math.round(68 * s)})`;
        ctx.fillRect(c * cw + off + 1, r * rh + 1, cw - 2, rh - 2);
        bctx.fillStyle = `rgb(${Math.round(160 * s)},${Math.round(160 * s)},${Math.round(160 * s)})`;
        bctx.fillRect(c * cw + off + 1, r * rh + 1, cw - 2, rh - 2);
      }
    }
  }

  // 8. Realistic sky dome gradient texture (deep winter cobalt -> crisp blue -> hazy icy horizon)
  const skyCanvas = makeCanvas(256);
  {
    const { ctx } = skyCanvas;
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, '#1e4e8c');
    g.addColorStop(0.28, '#3f7ec0');
    g.addColorStop(0.46, '#8abce3');
    g.addColorStop(0.55, '#d6e7f4');
    g.addColorStop(0.65, '#e2edf5');
    g.addColorStop(1.0, '#d2dfe9');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }

  const skyTex = new THREE.CanvasTexture(skyCanvas.canvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  skyTex.needsUpdate = true;

  cached = {
    snowMap: configureTexture(snowColor.canvas, { repeatX: 28, repeatY: 28 }),
    snowBump: configureTexture(snowBump.canvas, { repeatX: 28, repeatY: 28, srgb: false }),
    snowballMap: configureTexture(snowColor.canvas, { repeatX: 2, repeatY: 2 }),
    logMap: configureTexture(logColor.canvas, { repeatX: 1, repeatY: 1 }),
    logBump: configureTexture(logBump.canvas, { repeatX: 1, repeatY: 1, srgb: false }),
    plankMap: configureTexture(plankColor.canvas, { repeatX: 1, repeatY: 1 }),
    plankBump: configureTexture(plankBump.canvas, { repeatX: 1, repeatY: 1, srgb: false }),
    rockMap: configureTexture(rockColor.canvas, { repeatX: 2, repeatY: 2 }),
    rockBump: configureTexture(rockBump.canvas, { repeatX: 2, repeatY: 2, srgb: false }),
    iceMap: configureTexture(iceColor.canvas, { repeatX: 1, repeatY: 1 }),
    iceBump: configureTexture(iceBump.canvas, { repeatX: 1, repeatY: 1, srgb: false }),
    pondIceMap: configureTexture(iceColor.canvas, { repeatX: 2, repeatY: 2 }),
    barkMap: configureTexture(barkColor.canvas, { repeatX: 1, repeatY: 2 }),
    barkBump: configureTexture(barkBump.canvas, { repeatX: 1, repeatY: 2, srgb: false }),
    roofMap: configureTexture(roofColor.canvas, { repeatX: 2, repeatY: 2 }),
    roofBump: configureTexture(roofBump.canvas, { repeatX: 2, repeatY: 2, srgb: false }),
    skyMap: skyTex,
  };

  return cached;
}

function cyClamp(v) {
  return Math.max(0, Math.min(256, v));
}
