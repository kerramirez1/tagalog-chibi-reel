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

const textureCache = new Map<string, THREE.Texture>();

function getOrCreate(key: string, builder: () => THREE.Texture): THREE.Texture {
  const existing = textureCache.get(key);
  if (existing) return existing;
  const tex = builder();
  textureCache.set(key, tex);
  return tex;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finishColorTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeatX !== 1 || repeatY !== 1) tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

export function getToonGradient(): THREE.DataTexture {
  return getOrCreate('toon_grad', () => {
    const steps = new Uint8Array([105, 185, 255]);
    const tex = new THREE.DataTexture(steps, 3, 1, THREE.RedFormat);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.needsUpdate = true;
    return tex;
  }) as THREE.DataTexture;
}

export function getContactShadowTexture(): THREE.CanvasTexture {
  return getOrCreate('contact_shadow', () => {
    const size = 128;
    const [c, ctx] = makeCanvas(size, size);
    const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(18, 12, 10, 0.58)');
    g.addColorStop(0.55, 'rgba(18, 12, 10, 0.28)');
    g.addColorStop(1, 'rgba(18, 12, 10, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return finishColorTex(c);
  }) as THREE.CanvasTexture;
}

export function getSkyTexture(variant: 'morning' | 'night' | 'colonial' | 'festive'): THREE.CanvasTexture {
  return getOrCreate(`sky_${variant}`, () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rng = mulberry32(variant === 'night' ? 901 : variant === 'colonial' ? 1844 : 303);
    const grad = ctx.createLinearGradient(0, 0, 0, 512);

    if (variant === 'night') {
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(0.55, '#1e2c4a');
      grad.addColorStop(1, '#3b4e73');
    } else if (variant === 'colonial') {
      grad.addColorStop(0, '#5a6b8c');
      grad.addColorStop(0.5, '#d9a773');
      grad.addColorStop(1, '#fbe2b4');
    } else if (variant === 'festive') {
      grad.addColorStop(0, '#1d64d8');
      grad.addColorStop(0.58, '#8cc8ff');
      grad.addColorStop(1, '#fff0cc');
    } else {
      grad.addColorStop(0, '#2a68d4');
      grad.addColorStop(0.56, '#87beee');
      grad.addColorStop(1, '#fbe2ba');
    }

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    if (variant === 'night') {
      // Painted stars + glowing crescent moon
      ctx.fillStyle = '#fff9d6';
      for (let i = 0; i < 65; i++) {
        const x = rng() * 512;
        const y = rng() * 260;
        const r = 0.8 + rng() * 1.8;
        ctx.globalAlpha = 0.4 + rng() * 0.6;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // Soft moonlight halo
      const halo = ctx.createRadialGradient(340, 125, 10, 340, 125, 78);
      halo.addColorStop(0, 'rgba(255, 248, 210, 0.55)');
      halo.addColorStop(1, 'rgba(255, 248, 210, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(340, 125, 78, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft gouache cloud puffs
    const cloudCount = variant === 'night' ? 14 : 26;
    for (let i = 0; i < cloudCount; i++) {
      const cx = rng() * 512;
      const cy = 90 + rng() * 170;
      const rx = 28 + rng() * 55;
      const ry = 10 + rng() * 18;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((rng() - 0.5) * 0.16);
      ctx.fillStyle =
        variant === 'night'
          ? 'rgba(130, 152, 190, 0.18)'
          : variant === 'colonial'
          ? 'rgba(255, 244, 214, 0.42)'
          : 'rgba(255, 252, 244, 0.58)';
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    return finishColorTex(c);
  }) as THREE.CanvasTexture;
}

export function getCobbleTexture(repeatX = 6, repeatY = 6): THREE.CanvasTexture {
  return getOrCreate(`cobble_${repeatX}_${repeatY}`, () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rng = mulberry32(41844);
    ctx.fillStyle = '#7b634e';
    ctx.fillRect(0, 0, 512, 512);

    // Warm dust washes
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(165, 130, 95, 0.12)' : 'rgba(65, 48, 36, 0.14)';
      ctx.beginPath();
      ctx.ellipse(rng() * 512, rng() * 512, 18 + rng() * 45, 12 + rng() * 30, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    // Painted cobblestones
    const rows = 8;
    const cols = 6;
    const cellW = 512 / cols;
    const cellH = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cellW * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * cellW + offset + (rng() - 0.5) * 6;
        const y = r * cellH + (rng() - 0.5) * 4;
        const w = cellW - 9;
        const h = cellH - 8;
        const shade = Math.floor(135 + (rng() - 0.5) * 42);
        ctx.fillStyle = `rgb(${shade + 14}, ${shade - 4}, ${shade - 20})`;
        ctx.strokeStyle = '#3f2f23';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(x + 4, y + 4, w, h, 10);
        ctx.fill();
        ctx.stroke();

        // Top highlight dab
        ctx.fillStyle = 'rgba(255, 240, 215, 0.18)';
        ctx.beginPath();
        ctx.roundRect(x + 8, y + 7, w * 0.65, h * 0.28, 6);
        ctx.fill();
      }
    }
    return finishColorTex(c, repeatX, repeatY);
  }) as THREE.CanvasTexture;
}

export function getWoodPlankTexture(key = 'warm', baseHex = '#9c683d', darkHex = '#59371d', repeatX = 2, repeatY = 2): THREE.CanvasTexture {
  return getOrCreate(`wood_${key}_${repeatX}_${repeatY}`, () => {
    const [c, ctx] = makeCanvas(256, 256);
    const rng = mulberry32(991 + key.length * 31);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    const planks = 4;
    const ph = 256 / planks;
    for (let p = 0; p < planks; p++) {
      const y = p * ph;
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255, 225, 185, 0.08)' : 'rgba(30, 15, 5, 0.12)';
      ctx.fillRect(0, y, 256, ph);

      // Grain streaks
      ctx.strokeStyle = darkHex;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 2;
      for (let g = 0; g < 6; g++) {
        const gy = y + 6 + g * (ph / 6.5);
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(85, gy + (rng() - 0.5) * 8, 170, gy + (rng() - 0.5) * 8, 256, gy);
        ctx.stroke();
      }

      // Plank border & separate nail heads (avoid connecting arcs into triangles)
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 3;
      ctx.strokeRect(0, y, 256, ph);
      ctx.fillStyle = '#2e1d12';
      for (const [nx, ny] of [
        [16, y + 12],
        [16, y + ph - 12],
        [240, y + 12],
        [240, y + ph - 12],
      ]) {
        ctx.beginPath();
        ctx.arc(nx, ny, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    return finishColorTex(c, repeatX, repeatY);
  }) as THREE.CanvasTexture;
}

export function getPlasterWallTexture(key = 'cream', baseHex = '#e6d3b3', accentHex = '#c5a57a'): THREE.CanvasTexture {
  return getOrCreate(`plaster_${key}`, () => {
    const [c, ctx] = makeCanvas(256, 256);
    const rng = mulberry32(202 + key.length * 17);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 140; i++) {
      ctx.fillStyle = accentHex;
      ctx.globalAlpha = 0.08 + rng() * 0.12;
      ctx.beginPath();
      ctx.ellipse(rng() * 256, rng() * 256, 12 + rng() * 34, 8 + rng() * 22, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    // Coral stone block lines
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = '#6f553c';
    ctx.lineWidth = 2;
    for (let y = 32; y < 256; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    return finishColorTex(c, 2, 2);
  }) as THREE.CanvasTexture;
}

export function getSawaliTexture(repeatX = 3, repeatY = 2): THREE.CanvasTexture {
  return getOrCreate(`sawali_${repeatX}_${repeatY}`, () => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#bd9259';
    ctx.fillRect(0, 0, 256, 256);
    const step = 32;
    for (let y = 0; y < 256; y += step) {
      for (let x = 0; x < 256; x += step) {
        const alt = ((x / step + y / step) % 2) === 0;
        ctx.fillStyle = alt ? '#cf9f63' : '#9c713b';
        ctx.strokeStyle = '#5a3d1e';
        ctx.lineWidth = 2;
        ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
        ctx.strokeRect(x + 2, y + 2, step - 4, step - 4);
      }
    }
    return finishColorTex(c, repeatX, repeatY);
  }) as THREE.CanvasTexture;
}

export function getBurlapSackTexture(withLabel = true): THREE.CanvasTexture {
  return getOrCreate(`burlap_${withLabel}`, () => {
    const [c, ctx] = makeCanvas(256, 256);
    const rng = mulberry32(771);
    ctx.fillStyle = '#c8a16b';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#8b6537';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 256; i += 8) {
      ctx.globalAlpha = 0.24 + rng() * 0.14;
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (withLabel) {
      ctx.strokeStyle = '#6f291c';
      ctx.lineWidth = 5;
      ctx.strokeRect(56, 86, 144, 84);
      ctx.fillStyle = '#6f291c';
      ctx.font = '900 34px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('BIGAS', 128, 128);
    }
    return finishColorTex(c);
  }) as THREE.CanvasTexture;
}

export function getCalendarPageTexture(
  dayName: string,
  month: string,
  dayNum: string,
  year: string,
  opts?: { crossedRed?: boolean; burado?: boolean; festive?: boolean }
): THREE.CanvasTexture {
  const key = `cal_${dayName}_${month}_${dayNum}_${year}_${Boolean(opts?.crossedRed)}_${Boolean(opts?.burado)}_${Boolean(opts?.festive)}`;
  return getOrCreate(key, () => {
    const [c, ctx] = makeCanvas(512, 640);
    ctx.fillStyle = '#fcf6e8';
    ctx.fillRect(0, 0, 512, 640);

    // Header band
    ctx.fillStyle = opts?.festive ? '#b91c1c' : opts?.crossedRed ? '#7f1d1d' : '#1e3a5f';
    ctx.fillRect(0, 0, 512, 138);

    // Ring binding holes
    ctx.fillStyle = '#231814';
    for (const hx of [96, 256, 416]) {
      ctx.beginPath();
      ctx.arc(hx, 30, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Month + Year
    ctx.fillStyle = '#fff9eb';
    ctx.font = '900 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${month} ${year}`, 256, 104);

    // Day of week
    ctx.fillStyle = '#2c221e';
    ctx.font = '800 42px sans-serif';
    ctx.fillText(dayName, 256, 212);

    // Big day number
    ctx.fillStyle = opts?.festive ? '#b91c1c' : '#1d1815';
    ctx.font = '900 235px Georgia, serif';
    ctx.fillText(dayNum, 256, 470);

    // Border
    ctx.strokeStyle = '#231814';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 498, 626);

    if (opts?.festive) {
      ctx.fillStyle = '#eab308';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText('★ BAGONG TAON! ★', 256, 578);
    }

    if (opts?.crossedRed) {
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 28;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(85, 210);
      ctx.lineTo(427, 550);
      ctx.moveTo(427, 210);
      ctx.lineTo(85, 550);
      ctx.stroke();
    }

    if (opts?.burado) {
      ctx.save();
      ctx.translate(256, 390);
      ctx.rotate(-0.22);
      ctx.strokeStyle = '#b91c1c';
      ctx.lineWidth = 12;
      ctx.strokeRect(-185, -52, 370, 104);
      ctx.fillStyle = 'rgba(255,245,245,0.86)';
      ctx.fillRect(-179, -46, 358, 92);
      ctx.fillStyle = '#b91c1c';
      ctx.font = '900 68px sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText('BURADO!', 0, 2);
      ctx.restore();
    }

    return finishColorTex(c);
  }) as THREE.CanvasTexture;
}

export function getLedgerTexture(highlightUtang = false): THREE.CanvasTexture {
  return getOrCreate(`ledger_${highlightUtang}`, () => {
    const [c, ctx] = makeCanvas(512, 640);
    ctx.fillStyle = '#f9eed5';
    ctx.fillRect(0, 0, 512, 640);

    // Notebook lines
    ctx.strokeStyle = '#9bb6cf';
    ctx.lineWidth = 2;
    for (let y = 130; y < 600; y += 48) {
      ctx.beginPath();
      ctx.moveTo(32, y);
      ctx.lineTo(480, y);
      ctx.stroke();
    }
    // Margin red line
    ctx.strokeStyle = '#d97777';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(78, 0);
    ctx.lineTo(78, 640);
    ctx.stroke();

    ctx.fillStyle = '#231814';
    ctx.font = '900 32px Georgia, serif';
    ctx.fillText('LISTAHAN NG UTANG', 92, 86);

    ctx.font = 'bold 23px Georgia, serif';
    ctx.fillStyle = '#52443c';
    ctx.fillText('• Mang Tomas - 2 Sako (Bayad)', 92, 170);
    ctx.fillText('• Aling Nena - 1 Ganta (Bayad)', 92, 218);

    // Pedro's row
    ctx.fillStyle = '#991b1b';
    ctx.font = '900 25px Georgia, serif';
    ctx.fillText('• PEDRO - 1 SAKONG BIGAS', 92, 314);
    ctx.font = 'bold 23px Georgia, serif';
    ctx.fillText('  Bayaran: Disyembre 31', 92, 362);

    if (highlightUtang) {
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.ellipse(278, 310, 186, 40, -0.04, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#dc2626';
      ctx.font = '900 40px sans-serif';
      ctx.fillText('UTANG PA RIN!!', 112, 468);
    }

    ctx.strokeStyle = '#2b1d17';
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, 500, 628);
    return finishColorTex(c);
  }) as THREE.CanvasTexture;
}

export function getColonialMapTexture(): THREE.CanvasTexture {
  return getOrCreate('colonial_map', () => {
    const [c, ctx] = makeCanvas(1024, 512);
    const rng = mulberry32(184401);

    // Aged parchment ocean
    const g = ctx.createRadialGradient(512, 256, 40, 512, 256, 560);
    g.addColorStop(0, '#edd9ae');
    g.addColorStop(1, '#c8a673');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 512);

    // Faint grid / rhumb lines
    ctx.strokeStyle = 'rgba(110, 75, 42, 0.25)';
    ctx.lineWidth = 2;
    for (let x = 0; x < 1024; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y < 512; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }

    // Stylized landmasses
    const drawLand = (pts: [number, number][], fill: string, stroke = '#593b21') => {
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 4;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };

    // Mainland Asia / China
    drawLand(
      [
        [30, 20],
        [430, 20],
        [460, 130],
        [400, 230],
        [290, 260],
        [210, 340],
        [140, 300],
        [40, 240],
      ],
      '#b89968'
    );
    // Japan
    drawLand(
      [
        [540, 80],
        [590, 70],
        [615, 135],
        [575, 195],
        [535, 170],
      ],
      '#b89968'
    );
    // Philippines Archipelago (highlighted!)
    drawLand(
      [
        [495, 245],
        [535, 240],
        [548, 300],
        [515, 325],
        [488, 290],
      ],
      '#d9534f',
      '#7f1d1d'
    );
    drawLand(
      [
        [515, 340],
        [558, 342],
        [562, 392],
        [520, 398],
      ],
      '#d9534f',
      '#7f1d1d'
    );
    // Borneo / Islands south
    drawLand(
      [
        [330, 385],
        [435, 395],
        [445, 470],
        [325, 475],
      ],
      '#b89968'
    );

    // International Date Line dashed arc
    ctx.save();
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 6;
    ctx.setLineDash([18, 12]);
    ctx.beginPath();
    ctx.moveTo(670, 20);
    ctx.bezierCurveTo(645, 180, 695, 340, 660, 492);
    ctx.stroke();
    ctx.restore();

    // Labels
    ctx.fillStyle = '#3b2413';
    ctx.font = '900 32px Georgia, serif';
    ctx.fillText('TSINA / ASYA', 150, 145);
    ctx.fillText('HAPON', 540, 56);

    ctx.fillStyle = '#7f1d1d';
    ctx.font = '900 34px Georgia, serif';
    ctx.fillText('PILIPINAS (-1 ARAW)', 365, 232);

    ctx.fillStyle = '#b91c1c';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('DATE LINE', 690, 260);

    // Compass Rose
    ctx.save();
    ctx.translate(880, 405);
    ctx.strokeStyle = '#4a311d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -44);
      ctx.lineTo(10, 0);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.fillStyle = i === 0 ? '#991b1b' : '#4a311d';
      ctx.fill();
    }
    ctx.restore();

    // Ink grain speckles
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = 'rgba(70, 45, 20, 0.1)';
      ctx.fillRect(rng() * 1024, rng() * 512, 3, 3);
    }

    ctx.strokeStyle = '#3e2715';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 1014, 502);
    return finishColorTex(c);
  }) as THREE.CanvasTexture;
}

export function getDecreeTexture(stamped = false): THREE.CanvasTexture {
  return getOrCreate(`decree_${stamped}`, () => {
    const [c, ctx] = makeCanvas(512, 640);
    ctx.fillStyle = '#f4e3be';
    ctx.fillRect(0, 0, 512, 640);

    ctx.strokeStyle = '#6c4927';
    ctx.lineWidth = 8;
    ctx.strokeRect(20, 20, 472, 600);

    ctx.fillStyle = '#2d1c10';
    ctx.textAlign = 'center';
    ctx.font = '900 34px Georgia, serif';
    ctx.fillText('DEKRETO • 1844', 256, 90);
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('Gobernador-Heneral', 256, 134);

    // Handwritten lines
    ctx.strokeStyle = '#57412f';
    ctx.lineWidth = 4;
    for (let y = 195; y <= 375; y += 44) {
      ctx.beginPath();
      ctx.moveTo(64, y);
      ctx.lineTo(448, y);
      ctx.stroke();
    }

    // Gold wax seal
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.arc(385, 515, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 6;
    ctx.stroke();

    if (stamped) {
      ctx.save();
      ctx.translate(215, 345);
      ctx.rotate(-0.14);
      ctx.strokeStyle = '#b91c1c';
      ctx.lineWidth = 9;
      ctx.strokeRect(-165, -52, 330, 104);
      ctx.fillStyle = 'rgba(255, 240, 240, 0.9)';
      ctx.fillRect(-159, -46, 318, 92);
      ctx.fillStyle = '#b91c1c';
      ctx.font = '900 34px sans-serif';
      ctx.fillText('BURADO:', 0, -14);
      ctx.font = '900 31px sans-serif';
      ctx.fillText('DISYEMBRE 31', 0, 28);
      ctx.restore();
    }

    return finishColorTex(c);
  }) as THREE.CanvasTexture;
}
