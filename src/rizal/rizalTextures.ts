import * as THREE from 'three';

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const texCache = new Map<string, THREE.CanvasTexture>();

function getOrCreate(key: string, make: () => THREE.CanvasTexture): THREE.CanvasTexture {
  const hit = texCache.get(key);
  if (hit) return hit;
  const tex = make();
  texCache.set(key, tex);
  return tex;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finishColorTex(c: HTMLCanvasElement, rx = 1, ry = 1, clamp = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  if (clamp) {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  } else {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
  }
  tex.needsUpdate = true;
  return tex;
}

export type RizalSkyVariant =
  | 'morning'
  | 'noon'
  | 'golden'
  | 'ocean'
  | 'bagumbayan'
  | 'shrine';

export function getRizalSkyTexture(variant: RizalSkyVariant): THREE.CanvasTexture {
  return getOrCreate(`rz_sky_${variant}`, () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rng = mulberry32(189201 + variant.length * 73);
    const g = ctx.createLinearGradient(0, 0, 0, 512);

    if (variant === 'morning') {
      g.addColorStop(0, '#3e77b3');
      g.addColorStop(0.42, '#7cb4e0');
      g.addColorStop(0.76, '#f2d9b4');
      g.addColorStop(1, '#f7e6c4');
    } else if (variant === 'noon') {
      g.addColorStop(0, '#2e6db0');
      g.addColorStop(0.48, '#6eb0e4');
      g.addColorStop(0.84, '#d9eefc');
      g.addColorStop(1, '#f2f0e4');
    } else if (variant === 'golden') {
      g.addColorStop(0, '#36588c');
      g.addColorStop(0.36, '#947888');
      g.addColorStop(0.68, '#e39e5c');
      g.addColorStop(0.92, '#fbd78b');
      g.addColorStop(1, '#fff1c9');
    } else if (variant === 'ocean') {
      g.addColorStop(0, '#2c66a6');
      g.addColorStop(0.46, '#62a4d6');
      g.addColorStop(0.82, '#cae4f4');
      g.addColorStop(1, '#e8f3fa');
    } else if (variant === 'bagumbayan') {
      g.addColorStop(0, '#2d2626');
      g.addColorStop(0.35, '#594741');
      g.addColorStop(0.65, '#9d765c');
      g.addColorStop(0.88, '#dfb07e');
      g.addColorStop(1, '#f7d9a8');
    } else {
      // shrine radiant sunrise/golden
      g.addColorStop(0, '#356ba6');
      g.addColorStop(0.38, '#7aa4cb');
      g.addColorStop(0.72, '#f0bf78');
      g.addColorStop(1, '#fff3cf');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    // Painted soft sun glow
    const sunX = variant === 'bagumbayan' ? 256 : variant === 'golden' || variant === 'shrine' ? 320 : 370;
    const sunY = variant === 'bagumbayan' ? 330 : variant === 'noon' ? 120 : 280;
    const sg = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 170);
    sg.addColorStop(0, variant === 'bagumbayan' ? 'rgba(255,232,190,0.85)' : 'rgba(255,248,215,0.92)');
    sg.addColorStop(0.35, variant === 'bagumbayan' ? 'rgba(235,172,108,0.38)' : 'rgba(255,220,145,0.35)');
    sg.addColorStop(1, 'rgba(255,220,145,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, 512, 512);

    // Painterly layered cloud brush strokes
    const cloudCount = variant === 'bagumbayan' ? 12 : 20;
    for (let i = 0; i < cloudCount; i++) {
      const cx = rng() * 512;
      const cy = 65 + rng() * 240;
      const rw = 42 + rng() * 90;
      const rh = 10 + rng() * 24;
      ctx.fillStyle =
        variant === 'bagumbayan'
          ? 'rgba(240, 198, 152, 0.22)'
          : variant === 'golden' || variant === 'shrine'
          ? 'rgba(255, 232, 188, 0.36)'
          : 'rgba(255, 252, 245, 0.42)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rw, rh, (rng() - 0.5) * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant horizon mist veil
    const mg = ctx.createLinearGradient(0, 340, 0, 512);
    mg.addColorStop(0, 'rgba(255,244,224,0)');
    mg.addColorStop(
      1,
      variant === 'bagumbayan'
        ? 'rgba(130, 96, 72, 0.48)'
        : variant === 'ocean'
        ? 'rgba(182, 218, 236, 0.45)'
        : 'rgba(245, 224, 184, 0.35)'
    );
    ctx.fillStyle = mg;
    ctx.fillRect(0, 340, 512, 172);

    return finishColorTex(c, 1, 1, true);
  });
}

export function getContactShadowTexture(): THREE.CanvasTexture {
  return getOrCreate('rz_contact_shadow', () => {
    const [c, ctx] = makeCanvas(128, 128);
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 58);
    g.addColorStop(0, 'rgba(22, 14, 10, 0.62)');
    g.addColorStop(0.55, 'rgba(22, 14, 10, 0.28)');
    g.addColorStop(1, 'rgba(22, 14, 10, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return finishColorTex(c, 1, 1, true);
  });
}

export function getPlasterTexture(
  key = 'warm',
  baseHex = '#efe2c7',
  accentHex = '#ccb38d',
  rx = 2,
  ry = 2
): THREE.CanvasTexture {
  return getOrCreate(`rz_plaster_${key}_${rx}_${ry}`, () => {
    const [c, ctx] = makeCanvas(256, 256);
    const rng = mulberry32(410 + key.length * 41);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = rng() > 0.35 ? accentHex : '#fff8eb';
      ctx.globalAlpha = 0.06 + rng() * 0.1;
      ctx.beginPath();
      ctx.ellipse(
        rng() * 256,
        rng() * 256,
        14 + rng() * 38,
        9 + rng() * 22,
        rng() * Math.PI,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    // Fine aged masonry stone washes (subtle, organic, NOT waffle grid)
    ctx.globalAlpha = 0.14;
    ctx.strokeStyle = '#6f5539';
    ctx.lineWidth = 1.5;
    for (let y = 42; y < 256; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(85, y + (rng() - 0.5) * 4, 170, y + (rng() - 0.5) * 4, 256, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    return finishColorTex(c, rx, ry);
  });
}

export function getAgedWoodTexture(
  key = 'narra',
  baseHex = '#8d5b36',
  darkHex = '#4f2f17',
  rx = 2,
  ry = 2
): THREE.CanvasTexture {
  return getOrCreate(`rz_wood_${key}_${rx}_${ry}`, () => {
    const [c, ctx] = makeCanvas(256, 256);
    const rng = mulberry32(821 + key.length * 57);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    const planks = 4;
    const ph = 256 / planks;
    for (let p = 0; p < planks; p++) {
      const y = p * ph;
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,228,188,0.09)' : 'rgba(28,14,6,0.12)';
      ctx.fillRect(0, y, 256, ph);

      ctx.strokeStyle = darkHex;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 1.8;
      for (let g = 0; g < 6; g++) {
        const gy = y + 6 + g * (ph / 6.3);
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(
          84,
          gy + (rng() - 0.5) * 8,
          172,
          gy + (rng() - 0.5) * 8,
          256,
          gy
        );
        ctx.stroke();
      }

      // Clean plank seam
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(0, y, 256, ph);

      // Separate beginPath per nail (zero triangle bowtie artifact!)
      ctx.fillStyle = '#2d1c10';
      for (const [nx, ny] of [
        [16, y + 12],
        [16, y + ph - 12],
        [240, y + 12],
        [240, y + ph - 12],
      ]) {
        ctx.beginPath();
        ctx.arc(nx, ny, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    return finishColorTex(c, rx, ry);
  });
}

export function getNipaThatchTexture(rx = 2, ry = 2): THREE.CanvasTexture {
  return getOrCreate(`rz_nipa_${rx}_${ry}`, () => {
    const [c, ctx] = makeCanvas(256, 256);
    const rng = mulberry32(18923);
    ctx.fillStyle = '#a07e4a';
    ctx.fillRect(0, 0, 256, 256);

    for (let row = 0; row < 8; row++) {
      const yBase = row * 32;
      // Row overlap shadow
      ctx.fillStyle = 'rgba(46, 32, 14, 0.28)';
      ctx.fillRect(0, yBase + 26, 256, 6);
      // Individual layered palm strands
      for (let i = 0; i < 65; i++) {
        const x = rng() * 256;
        const len = 24 + rng() * 14;
        ctx.strokeStyle = rng() > 0.45 ? '#c6a468' : '#735730';
        ctx.lineWidth = 2 + rng() * 2;
        ctx.beginPath();
        ctx.moveTo(x, yBase);
        ctx.lineTo(x + (rng() - 0.5) * 6, yBase + len);
        ctx.stroke();
      }
    }
    return finishColorTex(c, rx, ry);
  });
}

export function getGrassHillTexture(rx = 4, ry = 4): THREE.CanvasTexture {
  return getOrCreate(`rz_grass_${rx}_${ry}`, () => {
    const [c, ctx] = makeCanvas(256, 256);
    const rng = mulberry32(5512);
    ctx.fillStyle = '#6c914e';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = rng() > 0.45 ? '#80a85b' : '#53733b';
      ctx.globalAlpha = 0.2 + rng() * 0.25;
      ctx.beginPath();
      ctx.ellipse(rng() * 256, rng() * 256, 12 + rng() * 28, 8 + rng() * 16, rng() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.4;
    for (let i = 0; i < 140; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      ctx.strokeStyle = rng() > 0.5 ? '#9fc46c' : '#3d592b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rng() - 0.5) * 6, y - 6 - rng() * 6);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    return finishColorTex(c, rx, ry);
  });
}

export function getCoastalSandTexture(rx = 3, ry = 3): THREE.CanvasTexture {
  return getOrCreate(`rz_sand_${rx}_${ry}`, () => {
    const [c, ctx] = makeCanvas(256, 256);
    const rng = mulberry32(9911);
    ctx.fillStyle = '#e5cfa0';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = rng() > 0.5 ? '#f2e0ba' : '#c9ae7a';
      ctx.globalAlpha = 0.16;
      ctx.beginPath();
      ctx.ellipse(rng() * 256, rng() * 256, 18 + rng() * 34, 6 + rng() * 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.3;
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = '#a88f62';
      ctx.beginPath();
      ctx.arc(rng() * 256, rng() * 256, 1.2 + rng() * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    return finishColorTex(c, rx, ry);
  });
}

export function getOceanWaveTexture(rx = 3, ry = 3): THREE.CanvasTexture {
  return getOrCreate(`rz_ocean_${rx}_${ry}`, () => {
    const [c, ctx] = makeCanvas(256, 256);
    const rng = mulberry32(18928);
    ctx.fillStyle = '#296e96';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 100; i++) {
      ctx.fillStyle = rng() > 0.4 ? '#3588b3' : '#1e5478';
      ctx.globalAlpha = 0.25 + rng() * 0.2;
      ctx.beginPath();
      ctx.ellipse(rng() * 256, rng() * 256, 22 + rng() * 44, 5 + rng() * 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Painted sea-foam streaks
    ctx.strokeStyle = '#d7f0fb';
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.38;
    for (let i = 0; i < 36; i++) {
      const x = rng() * 230;
      const y = rng() * 256;
      const w = 22 + rng() * 38;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + w / 2, y - 5, x + w, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    return finishColorTex(c, rx, ry);
  });
}

export function getCapizWindowTexture(): THREE.CanvasTexture {
  return getOrCreate('rz_capiz', () => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#f6eed7';
    ctx.fillRect(0, 0, 256, 256);

    const rng = mulberry32(3311);
    const step = 42.66;
    for (let r = 0; r < 6; r++) {
      for (let col = 0; col < 6; col++) {
        ctx.fillStyle = rng() > 0.5 ? '#fbf6e7' : '#e6dac0';
        ctx.fillRect(col * step + 3, r * step + 3, step - 6, step - 6);
        ctx.strokeStyle = '#4f331d';
        ctx.lineWidth = 4;
        ctx.strokeRect(col * step, r * step, step, step);
      }
    }
    ctx.strokeStyle = '#361f0e';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 246, 246);
    return finishColorTex(c, 1, 1, true);
  });
}

export function getPalmFrondTexture(): THREE.CanvasTexture {
  return getOrCreate('rz_palm_frond', () => {
    const [c, ctx] = makeCanvas(256, 512);
    ctx.clearRect(0, 0, 256, 512);
    const rng = mulberry32(7712);

    // Central spine
    ctx.strokeStyle = '#3d6326';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(128, 495);
    ctx.quadraticCurveTo(132, 260, 128, 22);
    ctx.stroke();

    // Feathered leaflets
    for (let i = 0; i < 24; i++) {
      const t = i / 23;
      const y = 468 - t * 425;
      const span = Math.sin(Math.pow(t, 0.72) * Math.PI) * 112 + 12;
      for (const side of [-1, 1]) {
        ctx.fillStyle = rng() > 0.4 ? '#4d7a2d' : '#659638';
        ctx.beginPath();
        ctx.moveTo(128, y);
        ctx.quadraticCurveTo(128 + side * span * 0.55, y - 24, 128 + side * span, y + 14);
        ctx.quadraticCurveTo(128 + side * span * 0.5, y + 6, 128, y + 10);
        ctx.closePath();
        ctx.fill();
      }
    }
    return finishColorTex(c, 1, 1, true);
  });
}

export function getLotteryTicketTexture(opts?: {
  digitsShown?: number;
  stamped?: boolean;
  glowGold?: boolean;
}): THREE.CanvasTexture {
  const ds = opts?.digitsShown ?? 4;
  const st = Boolean(opts?.stamped);
  const gg = Boolean(opts?.glowGold);
  return getOrCreate(`rz_ticket_${ds}_${st}_${gg}`, () => {
    const [c, ctx] = makeCanvas(768, 448);

    // Aged ornate parchment
    const bg = ctx.createLinearGradient(0, 0, 768, 448);
    bg.addColorStop(0, gg ? '#fff6d6' : '#f7ebd0');
    bg.addColorStop(1, gg ? '#ebd18a' : '#dfcaa0');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 768, 448);

    // Fine ink speckling
    const rng = mulberry32(9736);
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = 'rgba(110, 74, 34, 0.1)';
      ctx.fillRect(rng() * 768, rng() * 448, 3, 3);
    }

    // Ornate double border
    ctx.strokeStyle = '#5d3419';
    ctx.lineWidth = 10;
    ctx.strokeRect(16, 16, 736, 416);
    ctx.strokeStyle = '#9a6e31';
    ctx.lineWidth = 4;
    ctx.strokeRect(30, 30, 708, 388);

    // Corner filigree discs
    for (const [cx, cy] of [
      [42, 42],
      [726, 42],
      [42, 406],
      [726, 406],
    ]) {
      ctx.fillStyle = '#9a6e31';
      ctx.beginPath();
      ctx.arc(cx, cy, 11, 0, Math.PI * 2);
      ctx.fill();
    }

    // Header
    ctx.fillStyle = '#3b2110';
    ctx.textAlign = 'center';
    ctx.font = '900 40px Georgia, serif';
    ctx.fillText('LOTERIA DE MANILA', 384, 88);
    ctx.fillStyle = '#7c2d12';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('SORTEO DE 1892  •  BILLETE OFICIAL', 384, 128);

    // Horizontal rule
    ctx.strokeStyle = '#8b5e2e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(86, 148);
    ctx.lineTo(682, 148);
    ctx.stroke();

    // Ticket Number Boxes: 9 - 7 - 3 - 6
    const digits = ['9', '7', '3', '6'];
    const startX = 128;
    const boxW = 114;
    const gap = 20;
    for (let i = 0; i < 4; i++) {
      const bx = startX + i * (boxW + gap);
      const by = 180;
      ctx.fillStyle = i < ds ? (gg ? '#fff9e6' : '#fffbf0') : '#e5d4b0';
      ctx.fillRect(bx, by, boxW, 138);
      ctx.strokeStyle = i < ds && gg ? '#b45309' : '#4a2c16';
      ctx.lineWidth = i < ds && gg ? 6 : 4;
      ctx.strokeRect(bx, by, boxW, 138);
      if (i < ds) {
        ctx.fillStyle = gg ? '#92400e' : '#1f140d';
        ctx.font = '900 96px Georgia, serif';
        ctx.textBaseline = 'middle';
        ctx.fillText(digits[i], bx + boxW / 2, by + 72);
      }
    }
    ctx.textBaseline = 'alphabetic';

    // Footer text
    ctx.fillStyle = '#4f3520';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('FRANCISCO EQUILOR & DR. JOSE RIZAL', 384, 372);

    if (st) {
      ctx.save();
      ctx.translate(384, 248);
      ctx.rotate(-0.14);
      ctx.strokeStyle = '#b91c1c';
      ctx.lineWidth = 10;
      ctx.strokeRect(-236, -62, 472, 124);
      ctx.fillStyle = 'rgba(255, 244, 224, 0.9)';
      ctx.fillRect(-228, -54, 456, 108);
      ctx.fillStyle = '#b91c1c';
      ctx.font = '900 44px sans-serif';
      ctx.fillText('2ND PRIZE: ₱6,000!', 0, 14);
      ctx.restore();
    }

    return finishColorTex(c, 1, 1, true);
  });
}

export function getLetterTexture(
  title: string,
  subtitle: string,
  bodyLines: string[],
  highlight?: string
): THREE.CanvasTexture {
  const key = `rz_letter_${title}_${subtitle}_${highlight ?? ''}`;
  return getOrCreate(key, () => {
    const [c, ctx] = makeCanvas(512, 640);
    ctx.fillStyle = '#f6ebd2';
    ctx.fillRect(0, 0, 512, 640);

    ctx.strokeStyle = '#6c4927';
    ctx.lineWidth = 8;
    ctx.strokeRect(18, 18, 476, 604);

    ctx.fillStyle = '#332014';
    ctx.textAlign = 'center';
    ctx.font = '900 34px Georgia, serif';
    ctx.fillText(title, 256, 92);
    ctx.fillStyle = '#7c2d12';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText(subtitle, 256, 134);

    ctx.strokeStyle = '#9c7848';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(64, 158);
    ctx.lineTo(448, 158);
    ctx.stroke();

    ctx.fillStyle = '#3d2a1b';
    ctx.font = 'italic 26px Georgia, serif';
    bodyLines.forEach((line, idx) => {
      ctx.fillText(line, 256, 224 + idx * 54);
    });

    if (highlight) {
      ctx.fillStyle = '#991b1b';
      ctx.font = '900 38px Georgia, serif';
      ctx.fillText(highlight, 256, 478);
    }

    // Wax seal
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.arc(386, 542, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.font = '900 26px Georgia, serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('JR', 386, 542);

    return finishColorTex(c, 1, 1, true);
  });
}

export function getNewsBannerTexture(text = 'LOTTO SA MAYNILA'): THREE.CanvasTexture {
  return getOrCreate(`rz_banner_${text}`, () => {
    const [c, ctx] = makeCanvas(512, 160);
    ctx.fillStyle = '#f8ecd0';
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = '#4e2f16';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 144);
    ctx.fillStyle = '#7c2d12';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 34px Georgia, serif';
    ctx.fillText('BALITA • 1892', 256, 54);
    ctx.fillStyle = '#241710';
    ctx.font = '900 38px Georgia, serif';
    ctx.fillText(text, 256, 108);
    return finishColorTex(c, 1, 1, true);
  });
}

export function getScaleLabelTexture(topText: string, bottomText: string, gold = false): THREE.CanvasTexture {
  return getOrCreate(`rz_scale_${topText}_${bottomText}_${gold}`, () => {
    const [c, ctx] = makeCanvas(512, 220);
    ctx.fillStyle = gold ? '#fff4cc' : '#f7ebd2';
    ctx.fillRect(0, 0, 512, 220);
    ctx.strokeStyle = gold ? '#b45309' : '#4a2e18';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 496, 204);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = gold ? '#92400e' : '#321f13';
    ctx.font = '900 62px Georgia, serif';
    ctx.fillText(topText, 256, 86);
    ctx.fillStyle = gold ? '#b45309' : '#6b4728';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(bottomText, 256, 158);
    return finishColorTex(c, 1, 1, true);
  });
}

export function getShrinePlaqueTexture(): THREE.CanvasTexture {
  return getOrCreate('rz_shrine_plaque', () => {
    const [c, ctx] = makeCanvas(512, 192);
    ctx.fillStyle = '#3c2b1e';
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = '#d4a34c';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 172);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8dea0';
    ctx.font = '900 28px Georgia, serif';
    ctx.fillText('PAMBANSANG DAMBANA', 256, 68);
    ctx.fillStyle = '#ebd194';
    ctx.font = 'bold 25px Georgia, serif';
    ctx.fillText('DAPITAN • RIZAL SHRINE', 256, 128);
    return finishColorTex(c, 1, 1, true);
  });
}

export function getSunbeamTexture(): THREE.CanvasTexture {
  return getOrCreate('rz_sunbeam', () => {
    const [c, ctx] = makeCanvas(128, 256);
    const g = ctx.createLinearGradient(64, 0, 64, 256);
    g.addColorStop(0, 'rgba(255, 240, 185, 0.36)');
    g.addColorStop(0.6, 'rgba(255, 224, 148, 0.14)');
    g.addColorStop(1, 'rgba(255, 224, 148, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(42, 0);
    ctx.lineTo(86, 0);
    ctx.lineTo(126, 256);
    ctx.lineTo(2, 256);
    ctx.closePath();
    ctx.fill();
    return finishColorTex(c, 1, 1, true);
  });
}

export function getSparkleTexture(): THREE.CanvasTexture {
  return getOrCreate('rz_sparkle', () => {
    const [c, ctx] = makeCanvas(64, 64);
    ctx.clearRect(0, 0, 64, 64);
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 28);
    g.addColorStop(0, 'rgba(255, 250, 210, 1)');
    g.addColorStop(0.4, 'rgba(250, 204, 80, 0.65)');
    g.addColorStop(1, 'rgba(250, 204, 80, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.fill();
    return finishColorTex(c, 1, 1, true);
  });
}

export function getDustPuffTexture(): THREE.CanvasTexture {
  return getOrCreate('rz_dust_puff', () => {
    const [c, ctx] = makeCanvas(64, 64);
    const g = ctx.createRadialGradient(32, 32, 3, 32, 32, 28);
    g.addColorStop(0, 'rgba(242, 228, 198, 0.72)');
    g.addColorStop(0.65, 'rgba(214, 192, 152, 0.25)');
    g.addColorStop(1, 'rgba(214, 192, 152, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.fill();
    return finishColorTex(c, 1, 1, true);
  });
}
