/**
 * REAL BIKE SIMULATOR — Procedural Texture Factory
 * Generates crisp HTML5 CanvasTextures for asphalt, lane markings, city facades,
 * terrain, carbon fiber, tire treads, contact shadows, gantry signs, and live TFT dash.
 */

import * as THREE from 'three';
import { ROAD_CONFIG } from './config.js';

function configureTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true, maxAniso = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Generates high-detail asphalt albedo + roughness/bump maps with crisp lane lines,
 * tire wear tracks, rumble strips, and shoulder edges.
 */
export function createHighwayTextures(maxAniso = 8) {
  const w = 1024;
  const h = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rctx = roughCanvas.getContext('2d');

  const rand = seededRand(4207);

  // Base asphalt tones
  ctx.fillStyle = '#2d3138';
  ctx.fillRect(0, 0, w, h);
  rctx.fillStyle = '#c8c8c8';
  rctx.fillRect(0, 0, w, h);

  // Shoulder strips (slightly lighter warm concrete-asphalt aggregate)
  const totalWidth = ROAD_CONFIG.totalHalfWidth * 2;
  const toPxX = (worldX) => ((worldX + ROAD_CONFIG.totalHalfWidth) / totalWidth) * w;

  const leftShoulderEnd = toPxX(-ROAD_CONFIG.medianWidth * 0.5 - ROAD_CONFIG.carriagewayWidth);
  const rightShoulderStart = toPxX(ROAD_CONFIG.medianWidth * 0.5 + ROAD_CONFIG.carriagewayWidth);
  ctx.fillStyle = '#363b42';
  ctx.fillRect(0, 0, leftShoulderEnd, h);
  ctx.fillRect(rightShoulderStart, 0, w - rightShoulderStart, h);

  // Median paved deck
  const medianLeft = toPxX(-ROAD_CONFIG.medianWidth * 0.5);
  const medianRight = toPxX(ROAD_CONFIG.medianWidth * 0.5);
  ctx.fillStyle = '#40454d';
  ctx.fillRect(medianLeft, 0, medianRight - medianLeft, h);

  // Asphalt micro-aggregate grain (optimized for fast mobile startup)
  for (let i = 0; i < 18000; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const sz = 1.2 + rand() * 2.4;
    const shade = 34 + Math.floor(rand() * 28);
    ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
    ctx.fillRect(x, y, sz, sz);

    const rShade = 175 + Math.floor(rand() * 60);
    rctx.fillStyle = `rgb(${rShade},${rShade},${rShade})`;
    rctx.fillRect(x, y, sz, sz);
  }

  // Subtle longitudinal tire wear bands (darker & slightly glossier)
  for (const laneCenter of ROAD_CONFIG.laneCenters) {
    for (const trackOffset of [-0.72, 0.72]) {
      const tx = toPxX(laneCenter + trackOffset);
      const grad = ctx.createLinearGradient(tx - 18, 0, tx + 18, 0);
      grad.addColorStop(0, 'rgba(18,20,24,0)');
      grad.addColorStop(0.5, 'rgba(16,18,22,0.34)');
      grad.addColorStop(1, 'rgba(18,20,24,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(tx - 18, 0, 36, h);

      const rGrad = rctx.createLinearGradient(tx - 16, 0, tx + 16, 0);
      rGrad.addColorStop(0, 'rgba(120,120,120,0)');
      rGrad.addColorStop(0.5, 'rgba(105,105,105,0.45)');
      rGrad.addColorStop(1, 'rgba(120,120,120,0)');
      rctx.fillStyle = rGrad;
      rctx.fillRect(tx - 16, 0, 32, h);
    }
  }

  // Rumble strips near outer shoulders
  const drawRumble = (worldX) => {
    const rx = toPxX(worldX);
    for (let y = 0; y < h; y += 28) {
      ctx.fillStyle = 'rgba(20, 22, 26, 0.55)';
      ctx.fillRect(rx - 8, y, 16, 10);
      ctx.fillStyle = 'rgba(80, 86, 94, 0.25)';
      ctx.fillRect(rx - 8, y + 10, 16, 4);
    }
  };
  drawRumble(-(ROAD_CONFIG.medianWidth * 0.5 + ROAD_CONFIG.carriagewayWidth + 0.55));
  drawRumble(ROAD_CONFIG.medianWidth * 0.5 + ROAD_CONFIG.carriagewayWidth + 0.55);

  // Subtle asphalt seam cracks
  ctx.strokeStyle = 'rgba(15, 17, 21, 0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    let sx = leftShoulderEnd + rand() * (rightShoulderStart - leftShoulderEnd);
    let sy = rand() * h;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    for (let s = 0; s < 10; s++) {
      sx += (rand() - 0.5) * 28;
      sy += 12 + rand() * 18;
      ctx.lineTo(sx, sy);
    }
    ctx.stroke();
  }

  // Solid amber/yellow median edge lines
  const linePx = Math.max(4, Math.round((0.18 / totalWidth) * w));
  const paintLine = (worldX, color, widthPx, dashed = false) => {
    const px = toPxX(worldX);
    ctx.fillStyle = color;
    if (!dashed) {
      ctx.fillRect(px - widthPx * 0.5, 0, widthPx, h);
    } else {
      const dashLen = 112;
      const gapLen = 144;
      for (let y = 0; y < h; y += dashLen + gapLen) {
        ctx.fillRect(px - widthPx * 0.5, y, widthPx, dashLen);
      }
    }
    rctx.fillStyle = '#909090';
    if (!dashed) {
      rctx.fillRect(px - widthPx * 0.5, 0, widthPx, h);
    }
  };

  paintLine(-ROAD_CONFIG.medianWidth * 0.5 - 0.18, '#e3a735', linePx);
  paintLine(ROAD_CONFIG.medianWidth * 0.5 + 0.18, '#e3a735', linePx);

  // Solid crisp white outer edge lines
  paintLine(-(ROAD_CONFIG.medianWidth * 0.5 + ROAD_CONFIG.carriagewayWidth), '#e8edf2', linePx * 1.15);
  paintLine(ROAD_CONFIG.medianWidth * 0.5 + ROAD_CONFIG.carriagewayWidth, '#e8edf2', linePx * 1.15);

  // Dashed white lane dividers for all 3 lanes per carriageway
  for (let l = 1; l < ROAD_CONFIG.lanesPerSide; l++) {
    const dx = ROAD_CONFIG.medianWidth * 0.5 + l * ROAD_CONFIG.laneWidth;
    paintLine(-dx, '#dfe5ec', linePx, true);
    paintLine(dx, '#dfe5ec', linePx, true);
  }

  // Painted directional highway arrows (subtle, realistic)
  const drawArrow = (worldX, py, pointingUp) => {
    const px = toPxX(worldX);
    ctx.save();
    ctx.translate(px, py);
    if (!pointingUp) ctx.scale(1, -1);
    ctx.fillStyle = 'rgba(228, 234, 240, 0.42)';
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.lineTo(18, -14);
    ctx.lineTo(7, -14);
    ctx.lineTo(7, 42);
    ctx.lineTo(-7, 42);
    ctx.lineTo(-7, -14);
    ctx.lineTo(-18, -14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  for (let li = 0; li < ROAD_CONFIG.laneCenters.length; li++) {
    const laneX = ROAD_CONFIG.laneCenters[li];
    const isForward = li >= ROAD_CONFIG.lanesPerSide;
    drawArrow(laneX, h * 0.25, isForward);
    drawArrow(laneX, h * 0.75, isForward);
  }

  // Cat-eye reflectors along all lane dividers
  for (let y = 40; y < h; y += 256) {
    for (let l = 1; l < ROAD_CONFIG.lanesPerSide; l++) {
      const dx = ROAD_CONFIG.medianWidth * 0.5 + l * ROAD_CONFIG.laneWidth;
      for (const side of [-dx, dx]) {
        const px = toPxX(side);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(px - 2, y, 4, 8);
      }
    }
  }

  const map = configureTexture(colorCanvas, { repeatX: 1, repeatY: 6, srgb: true, maxAniso });
  const roughnessMap = configureTexture(roughCanvas, { repeatX: 1, repeatY: 6, srgb: false, maxAniso });

  return { map, roughnessMap };
}

/**
 * Generates seamless shimmering river/bay water texture for beneath suspension bridges.
 */
export function createWaterTexture(maxAniso = 8) {
  const s = 512;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  const rand = seededRand(7741);

  ctx.fillStyle = '#143c5c';
  ctx.fillRect(0, 0, s, s);

  for (let i = 0; i < 650; i++) {
    const x = rand() * s;
    const y = rand() * s;
    const rw = 18 + rand() * 58;
    const rh = 2 + rand() * 4;
    const alpha = 0.08 + rand() * 0.16;
    ctx.fillStyle = rand() > 0.35 ? `rgba(92, 168, 212, ${alpha})` : `rgba(8, 30, 52, ${alpha})`;
    ctx.fillRect(x, y, rw, rh);
  }

  return configureTexture(canvas, { repeatX: 10, repeatY: 6, srgb: true, maxAniso });
}

/**
 * Generates striated alpine cliff rock texture for Mountain Pass embankments.
 */
export function createRockTexture(maxAniso = 8) {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  const rand = seededRand(6123);

  ctx.fillStyle = '#53585e';
  ctx.fillRect(0, 0, s, s);

  for (let y = 0; y < s; y += 6) {
    const shade = 66 + Math.floor(rand() * 34);
    ctx.fillStyle = `rgb(${shade},${shade - 2},${shade - 5})`;
    ctx.fillRect(0, y, s, 4 + rand() * 6);
  }

  for (let i = 0; i < 2400; i++) {
    const v = 50 + Math.floor(rand() * 55);
    ctx.fillStyle = `rgba(${v},${v},${v - 4},0.45)`;
    ctx.fillRect(rand() * s, rand() * s, 3 + rand() * 8, 2 + rand() * 4);
  }

  return configureTexture(canvas, { repeatX: 4, repeatY: 2, srgb: true, maxAniso });
}

/**
 * Generates procedural architectural building facade textures (albedo + emissive window mask).
 */
export function createBuildingFacadeSet(variant = 0, maxAniso = 8) {
  const w = 256;
  const h = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d');

  const emitCanvas = document.createElement('canvas');
  emitCanvas.width = w;
  emitCanvas.height = h;
  const ectx = emitCanvas.getContext('2d');

  const rand = seededRand(1000 + variant * 733);

  const palettes = [
    { wall: '#3c4552', mullion: '#2a313b', glass: '#5f7e9c', glassAlt: '#48627d' },
    { wall: '#6c6862', mullion: '#4c4945', glass: '#4f6478', glassAlt: '#3b4b5c' },
    { wall: '#2e3b4e', mullion: '#1e2836', glass: '#7093b5', glassAlt: '#516d88' },
    { wall: '#787e85', mullion: '#53585e', glass: '#43586d', glassAlt: '#324252' },
    { wall: '#4d4642', mullion: '#36302d', glass: '#5b6f80', glassAlt: '#41515e' },
  ];
  const pal = palettes[variant % palettes.length];

  ctx.fillStyle = pal.wall;
  ctx.fillRect(0, 0, w, h);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  // Subtle horizontal concrete bands / mullions
  const cols = variant % 2 === 0 ? 8 : 6;
  const rows = variant % 3 === 0 ? 18 : 14;
  const padX = variant % 2 === 0 ? 5 : 8;
  const padY = variant % 3 === 0 ? 6 : 9;
  const cellW = w / cols;
  const cellH = h / rows;

  // Vertical pilasters
  ctx.fillStyle = pal.mullion;
  for (let c = 0; c <= cols; c++) {
    ctx.fillRect(c * cellW - 1, 0, 2, h);
  }

  for (let r = 0; r < rows; r++) {
    // Spandrel horizontal band
    ctx.fillStyle = pal.mullion;
    ctx.fillRect(0, r * cellH, w, 3);

    for (let c = 0; c < cols; c++) {
      const wx = c * cellW + padX;
      const wy = r * cellH + padY;
      const ww = cellW - padX * 2;
      const wh = cellH - padY * 2;

      // Glass window pane with gradient sky reflection
      const g = ctx.createLinearGradient(wx, wy, wx, wy + wh);
      g.addColorStop(0, rand() > 0.35 ? pal.glass : pal.glassAlt);
      g.addColorStop(1, '#263342');
      ctx.fillStyle = g;
      ctx.fillRect(wx, wy, ww, wh);

      // Subtle interior curtain/reflection diagonal
      if (rand() > 0.5) {
        ctx.fillStyle = 'rgba(220, 238, 255, 0.14)';
        ctx.fillRect(wx + 1, wy + 1, ww * 0.45, wh * 0.35);
      }

      // Emissive warm/cool interior lighting for dusk & night
      const litChance = r < 2 ? 0.55 : 0.38;
      if (rand() < litChance) {
        const warm = rand() > 0.25;
        const bright = 0.55 + rand() * 0.45;
        if (warm) {
          ectx.fillStyle = `rgba(255, ${Math.round(195 + rand() * 40)}, ${Math.round(125 + rand() * 45)}, ${bright})`;
        } else {
          ectx.fillStyle = `rgba(${Math.round(180 + rand() * 40)}, ${Math.round(215 + rand() * 35)}, 255, ${bright * 0.85})`;
        }
        ectx.fillRect(wx + 1, wy + 1, ww - 2, wh - 2);
      }
    }
  }

  return {
    map: configureTexture(colorCanvas, { repeatX: 1, repeatY: 1, srgb: true, maxAniso }),
    emissiveMap: configureTexture(emitCanvas, { repeatX: 1, repeatY: 1, srgb: true, maxAniso }),
  };
}

/**
 * Generates woven carbon-fiber texture for motorcycle accents, fender, exhaust shield.
 */
export function createCarbonTexture(maxAniso = 8) {
  const s = 128;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#181b20';
  ctx.fillRect(0, 0, s, s);

  const cell = 8;
  for (let y = 0; y < s; y += cell) {
    for (let x = 0; x < s; x += cell) {
      const alt = ((x / cell) + (y / cell)) % 2 === 0;
      const g = ctx.createLinearGradient(x, y, x + cell, y + cell);
      if (alt) {
        g.addColorStop(0, '#2c313a');
        g.addColorStop(0.5, '#191d24');
        g.addColorStop(1, '#252a32');
      } else {
        g.addColorStop(0, '#14171c');
        g.addColorStop(0.5, '#2b303a');
        g.addColorStop(1, '#12151a');
      }
      ctx.fillStyle = g;
      ctx.fillRect(x, y, cell, cell);
    }
  }

  return configureTexture(canvas, { repeatX: 3, repeatY: 3, srgb: true, maxAniso });
}

/**
 * Generates sport motorcycle tire tread bump texture.
 */
export function createTireTreadTexture(maxAniso = 8) {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#d4d4d4';
  ctx.fillRect(0, 0, w, h);

  // Subtle rubber noise
  const rand = seededRand(8812);
  for (let i = 0; i < 6000; i++) {
    const v = 195 + Math.floor(rand() * 35);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(rand() * w, rand() * h, 2, 2);
  }

  // Swept diagonal sport sipes
  ctx.strokeStyle = '#383838';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (let y = -64; y < h + 64; y += 64) {
    ctx.beginPath();
    ctx.moveTo(w * 0.45, y);
    ctx.quadraticCurveTo(w * 0.28, y + 18, w * 0.14, y + 40);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(w * 0.55, y + 32);
    ctx.quadraticCurveTo(w * 0.72, y + 50, w * 0.86, y + 72);
    ctx.stroke();
  }

  return configureTexture(canvas, { repeatX: 1, repeatY: 3, srgb: false, maxAniso });
}

/**
 * Generates natural grass / verge ground texture.
 */
export function createGroundTexture(maxAniso = 8) {
  const s = 512;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  const rand = seededRand(3341);

  ctx.fillStyle = '#4c5e3f';
  ctx.fillRect(0, 0, s, s);

  for (let i = 0; i < 18000; i++) {
    const x = rand() * s;
    const y = rand() * s;
    const g = 74 + Math.floor(rand() * 44);
    const r = Math.floor(g * 0.78 + rand() * 14);
    const b = Math.floor(g * 0.62 + rand() * 10);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(x, y, 2 + rand() * 4, 2 + rand() * 4);
  }

  // Subtle dry patches
  for (let i = 0; i < 24; i++) {
    const px = rand() * s;
    const py = rand() * s;
    const rad = 20 + rand() * 55;
    const grad = ctx.createRadialGradient(px, py, 0, px, py, rad);
    grad.addColorStop(0, 'rgba(116, 108, 72, 0.25)');
    grad.addColorStop(1, 'rgba(116, 108, 72, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  return configureTexture(canvas, { repeatX: 18, repeatY: 22, srgb: true, maxAniso });
}

/**
 * Generates soft radial contact shadow texture for grounding vehicles and hero bike.
 */
export function createContactShadowTexture() {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(0.85, 1.85);
  const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, 118);
  grad.addColorStop(0, 'rgba(0,0,0,0.82)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0.45)');
  grad.addColorStop(0.82, 'rgba(0,0,0,0.12)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 118, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates highway overhead green gantry sign texture.
 */
export function createHighwaySignTexture(primaryText, subText, distanceText, maxAniso = 8) {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Highway green background
  ctx.fillStyle = '#0e5a3b';
  ctx.fillRect(0, 0, w, h);

  // Subtle metallic gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(255,255,255,0.08)');
  grad.addColorStop(1, 'rgba(0,0,0,0.14)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // White reflective border
  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  // Route shield badge
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(46, 52, 130, 86);
  ctx.fillStyle = '#0e5a3b';
  ctx.font = '700 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('M1', 111, 96);

  // Main destination
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.font = '700 66px sans-serif';
  ctx.fillText(primaryText, 212, 92);

  // Subtext
  ctx.fillStyle = '#d1fae5';
  ctx.font = '600 36px sans-serif';
  ctx.fillText(subText, 212, 166);

  // Distance right-aligned
  ctx.fillStyle = '#fde68a';
  ctx.textAlign = 'right';
  ctx.font = '700 54px sans-serif';
  ctx.fillText(distanceText, w - 58, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

/**
 * Generates perforated dark leather texture for seat and rider suit accents.
 */
export function createLeatherTexture(maxAniso = 8) {
  const s = 128;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1b1e24';
  ctx.fillRect(0, 0, s, s);

  const step = 12;
  for (let y = 0; y < s; y += step) {
    for (let x = 0; x < s; x += step) {
      const ox = (y / step) % 2 === 0 ? 0 : step * 0.5;
      ctx.fillStyle = '#0e1014';
      ctx.beginPath();
      ctx.arc((x + ox) % s, y + step * 0.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return configureTexture(canvas, { repeatX: 4, repeatY: 4, srgb: true, maxAniso });
}

/**
 * Generates a subtle radial glow sprite for headlights / taillights / sun glare.
 */
export function createGlowTexture(innerRgba = 'rgba(255,250,235,0.95)', outerRgba = 'rgba(255,230,180,0)') {
  const s = 128;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, innerRgba);
  g.addColorStop(0.32, innerRgba.replace(/[\d.]+\)$/, '0.45)'));
  g.addColorStop(1, outerRgba);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a live updatable TFT dashboard screen mounted inside the bike cockpit.
 */
export function createDashboardDisplay() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  let lastUpdateKey = '';

  function update({ speedKmh = 0, rpm = 1400, maxRpm = 14500, redlineRpm = 13200, gear = 1, unit = 'kmh', headlightsOn = false }) {
    const dispSpeed = Math.round(unit === 'mph' ? speedKmh * 0.621371 : speedKmh);
    const rpmBucket = Math.round(rpm / 120);
    const key = `${dispSpeed}|${rpmBucket}|${gear}|${unit}|${headlightsOn ? 1 : 0}`;
    if (key === lastUpdateKey) return;
    lastUpdateKey = key;

    // Deep obsidian TFT backdrop
    ctx.fillStyle = '#090c12';
    ctx.fillRect(0, 0, 512, 256);

    // Outer subtle bezel border
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 240);

    // Top RPM segmented bar
    const bars = 26;
    const ratio = Math.max(0, Math.min(1, rpm / maxRpm));
    const lit = Math.round(ratio * bars);
    for (let i = 0; i < bars; i++) {
      const bx = 28 + i * 17.6;
      const t = i / (bars - 1);
      const bh = 22 + Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.5) * 20;
      const by = 68 - bh;
      if (i < lit) {
        if (rpm >= redlineRpm && i > bars - 6) {
          ctx.fillStyle = '#ef4444';
        } else if (t > 0.78) {
          ctx.fillStyle = '#f59e0b';
        } else if (t > 0.55) {
          ctx.fillStyle = '#eab308';
        } else {
          ctx.fillStyle = '#e5e7eb';
        }
      } else {
        ctx.fillStyle = '#1c222e';
      }
      ctx.fillRect(bx, by, 13, bh);
    }

    // Main Speed
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 112px sans-serif';
    ctx.fillText(String(dispSpeed).padStart(3, ' '), 32, 154);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 28px sans-serif';
    ctx.fillText(unit === 'mph' ? 'MPH' : 'KM/H', 42, 214);

    // Gear Indicator
    ctx.fillStyle = '#151b26';
    ctx.fillRect(348, 92, 128, 128);
    ctx.strokeStyle = rpm >= redlineRpm ? '#ef4444' : '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(348, 92, 128, 128);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GEAR', 412, 114);

    ctx.fillStyle = rpm >= redlineRpm ? '#f87171' : '#f59e0b';
    ctx.font = '700 84px sans-serif';
    ctx.fillText(gear === 0 ? 'N' : String(gear), 412, 174);

    // Headlight indicator icon
    ctx.fillStyle = headlightsOn ? '#38bdf8' : '#263041';
    ctx.font = '700 22px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('LIGHT', 324, 214);

    // Numeric RPM
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 24px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${Math.round(rpm)} RPM`, 144, 214);

    texture.needsUpdate = true;
  }

  update({ speedKmh: 0, rpm: 1400, gear: 1 });
  return { texture, update };
}

/**
 * Generates radial showroom grid disc texture for Garage/Start spotlight base.
 */
export function createShowroomPlatformTexture(maxAniso = 8) {
  const s = 512;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, s, s);

  const cx = s / 2;
  const cy = s / 2;

  const baseGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 240);
  baseGrad.addColorStop(0, 'rgba(38, 44, 54, 0.92)');
  baseGrad.addColorStop(0.75, 'rgba(22, 26, 34, 0.85)');
  baseGrad.addColorStop(1, 'rgba(12, 15, 20, 0.0)');
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 240, 0, Math.PI * 2);
  ctx.fill();

  // Concentric technical dial lines
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.16)';
  ctx.lineWidth = 2;
  [120, 178, 218].forEach((r) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Radial degree ticks
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const inner = i % 3 === 0 ? 198 : 208;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * 218, cy + Math.sin(a) * 218);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}
  return { texture, update };
}

export function createShowroomPlatformTexture(maxAniso = 8) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1b2028';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= size; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  tex.needsUpdate = true;
  return tex;
}
  return { texture, update };
}

export function createShowroomPlatformTexture(maxAniso = 8) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1b2028';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= size; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  tex.needsUpdate = true;
  return tex;
}
