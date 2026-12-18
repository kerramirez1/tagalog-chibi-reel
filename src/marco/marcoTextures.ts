import * as THREE from 'three';
import { mulberry32 } from '../pedro/textures';

const marcoTexCache = new Map<string, THREE.Texture>();

function getOrCreateMarcoTex(key: string, builder: () => THREE.Texture): THREE.Texture {
  const existing = marcoTexCache.get(key);
  if (existing) return existing;
  const tex = builder();
  marcoTexCache.set(key, tex);
  return tex;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeSRGB(c: HTMLCanvasElement, rx = 1, ry = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = rx > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = ry > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (rx !== 1 || ry !== 1) tex.repeat.set(rx, ry);
  tex.needsUpdate = true;
  return tex;
}

export function getWetTileFloorTexture(repeatX = 5, repeatY = 5): THREE.CanvasTexture {
  return getOrCreateMarcoTex(`wet_tile_${repeatX}_${repeatY}`, () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rng = mulberry32(8842);
    ctx.fillStyle = '#4f5d6b';
    ctx.fillRect(0, 0, 512, 512);

    const grid = 4;
    const cell = 512 / grid;
    for (let row = 0; row < grid; row++) {
      for (let col = 0; col < grid; col++) {
        const x = col * cell;
        const y = row * cell;
        const v = Math.floor(82 + (rng() - 0.5) * 20);
        ctx.fillStyle = `rgb(${v - 4}, ${v + 4}, ${v + 12})`;
        ctx.fillRect(x + 3, y + 3, cell - 6, cell - 6);
        // Subtle worn brush dabs
        for (let d = 0; d < 6; d++) {
          ctx.fillStyle = rng() > 0.5 ? 'rgba(200,220,240,0.08)' : 'rgba(20,30,45,0.12)';
          ctx.beginPath();
          ctx.ellipse(
            x + 16 + rng() * (cell - 32),
            y + 16 + rng() * (cell - 32),
            12 + rng() * 24,
            8 + rng() * 14,
            rng() * Math.PI,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
      }
    }

    // Wet sheen puddles (painterly reflection hint)
    for (let p = 0; p < 5; p++) {
      const px = 70 + rng() * 370;
      const py = 70 + rng() * 370;
      const g = ctx.createRadialGradient(px, py, 4, px, py, 54);
      g.addColorStop(0, 'rgba(195, 228, 255, 0.34)');
      g.addColorStop(0.65, 'rgba(140, 185, 225, 0.16)');
      g.addColorStop(1, 'rgba(70, 95, 120, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(px, py, 64, 40, rng() * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }

    return finalizeSRGB(c, repeatX, repeatY);
  }) as THREE.CanvasTexture;
}

export function getFishSignTexture(): THREE.CanvasTexture {
  return getOrCreateMarcoTex('fish_sign', () => {
    const [c, ctx] = makeCanvas(512, 224);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(0, 0, 512, 224);
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 204);

    ctx.fillStyle = '#1e3a8a';
    ctx.font = '900 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ISDA • PRESKO', 256, 98);
    ctx.fillStyle = '#9a3412';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('BANGUS  •  TILAPIA', 256, 158);
    return finalizeSRGB(c);
  }) as THREE.CanvasTexture;
}

export function getFishTrayTexture(): THREE.CanvasTexture {
  return getOrCreateMarcoTex('fish_tray', () => {
    const [c, ctx] = makeCanvas(512, 256);
    const rng = mulberry32(409);
    // Crushed ice bed
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = rng() > 0.4 ? 'rgba(255,255,255,0.72)' : 'rgba(148,163,184,0.45)';
      ctx.fillRect(rng() * 500, rng() * 240, 10 + rng() * 14, 10 + rng() * 12);
    }
    // 5 painted silver fish arranged in ice
    for (let f = 0; f < 5; f++) {
      const fx = 66 + f * 92;
      const fy = 128 + (f % 2 === 0 ? -12 : 14);
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(-0.32 + (f % 2) * 0.16);

      const fg = ctx.createLinearGradient(0, -32, 0, 32);
      fg.addColorStop(0, '#475569');
      fg.addColorStop(0.45, '#e2e8f0');
      fg.addColorStop(1, '#f8fafc');
      ctx.fillStyle = fg;
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 4;

      ctx.beginPath();
      ctx.ellipse(0, 0, 58, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tail fin
      ctx.beginPath();
      ctx.moveTo(52, 0);
      ctx.lineTo(78, -18);
      ctx.lineTo(72, 0);
      ctx.lineTo(78, 18);
      ctx.closePath();
      ctx.fillStyle = '#64748b';
      ctx.fill();
      ctx.stroke();

      // Eye
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-36, -4, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-37, -4, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return finalizeSRGB(c);
  }) as THREE.CanvasTexture;
}

export function getInvitationTexture(highlightHeader = false): THREE.CanvasTexture {
  return getOrCreateMarcoTex(`invitation_${highlightHeader}`, () => {
    const [c, ctx] = makeCanvas(512, 640);
    ctx.fillStyle = '#fffdf5';
    ctx.fillRect(0, 0, 512, 640);

    // Subtle paper grain
    const rng = mulberry32(1999);
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = 'rgba(180, 150, 110, 0.08)';
      ctx.fillRect(rng() * 512, rng() * 640, 4, 4);
    }

    // Gold double border
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 8;
    ctx.strokeRect(18, 18, 476, 604);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 3;
    ctx.strokeRect(30, 30, 452, 580);

    // School emblem circle
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.arc(256, 102, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.font = '900 32px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('M', 256, 113);

    ctx.fillStyle = highlightHeader ? '#991b1b' : '#1e293b';
    ctx.font = '900 34px Georgia, serif';
    ctx.fillText('PAANYAYA', 256, 188);
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillStyle = '#b45309';
    ctx.fillText('ARAW NG PAGTATAPOS', 256, 224);

    // Printed invitation body lines
    ctx.fillStyle = '#1f2937';
    ctx.font = '600 22px Georgia, serif';
    const lines = [
      'Malugod po naming',
      'inaanyayahan ang',
      'mga magulang na',
      'samahan ang kanilang',
      'mga anak sa entablado',
      'sa araw ng kanilang',
      'pagtatapos.',
    ];
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, 256, 290 + idx * 38);
    });

    // Gold seal signature line
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(130, 562);
    ctx.lineTo(382, 562);
    ctx.stroke();

    return finalizeSRGB(c);
  }) as THREE.CanvasTexture;
}

export function getAbakadaTexture(): THREE.CanvasTexture {
  return getOrCreateMarcoTex('abakada_book', () => {
    const [c, ctx] = makeCanvas(512, 384);
    // Open ruled notebook spread
    ctx.fillStyle = '#fef9ef';
    ctx.fillRect(0, 0, 512, 384);

    // Spine shadow
    const sg = ctx.createLinearGradient(236, 0, 276, 0);
    sg.addColorStop(0, 'rgba(0,0,0,0)');
    sg.addColorStop(0.5, 'rgba(60,40,20,0.28)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(236, 0, 40, 384);

    // Blue notebook lines
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 2;
    for (let y = 56; y < 360; y += 34) {
      ctx.beginPath();
      ctx.moveTo(18, y);
      ctx.lineTo(240, y);
      ctx.moveTo(272, y);
      ctx.lineTo(494, y);
      ctx.stroke();
    }

    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText('A B A K A D A', 34, 48);
    ctx.font = '24px Georgia, serif';
    ctx.fillStyle = '#334155';
    ctx.fillText('Ba - Be - Bi - Bo - Bu', 30, 88);
    ctx.fillText('Ma - Me - Mi - Mo - Mu', 30, 122);
    ctx.fillText('Na - Ne - Ni - No - Nu', 30, 156);
    ctx.fillText('Ma - hal  ko  si  Ma', 30, 224);

    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'italic 23px Georgia, serif';
    ctx.fillText('A-nak... Mar-co...', 284, 88);
    ctx.fillText('Gra-du-a-tion...', 284, 156);
    ctx.fillText('Mag-a-ral gabi-gabi', 284, 224);

    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 376);
    return finalizeSRGB(c);
  }) as THREE.CanvasTexture;
}

export function getGradBannerTexture(): THREE.CanvasTexture {
  return getOrCreateMarcoTex('grad_banner', () => {
    const [c, ctx] = makeCanvas(768, 256);
    const g = ctx.createLinearGradient(0, 0, 768, 256);
    g.addColorStop(0, '#7f1d1d');
    g.addColorStop(0.5, '#991b1b');
    g.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 768, 256);

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, 744, 232);

    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'center';
    ctx.font = '900 54px Georgia, serif';
    ctx.fillText('CONGRATULATIONS', 384, 108);
    ctx.fillStyle = '#fcd34d';
    ctx.font = '900 36px sans-serif';
    ctx.fillText('ARAW NG PAGTATAPOS', 384, 174);
    return finalizeSRGB(c);
  }) as THREE.CanvasTexture;
}

export function getBestidaFloralTexture(): THREE.CanvasTexture {
  return getOrCreateMarcoTex('bestida_floral_v2', () => {
    const [c, ctx] = makeCanvas(256, 256);
    const rng = mulberry32(552);
    const g = ctx.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, '#fcd34d');
    g.addColorStop(0.55, '#f59e0b');
    g.addColorStop(1, '#d97706');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    const petalColors = ['#e11d48', '#be123c', '#f43f5e', '#ea580c'];
    for (let i = 0; i < 28; i++) {
      const fx = 20 + rng() * 216;
      const fy = 20 + rng() * 216;
      const col = petalColors[i % petalColors.length];
      ctx.fillStyle = col;
      for (let p = 0; p < 5; p++) {
        const ang = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(ang) * 9, fy + Math.sin(ang) * 9, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return finalizeSRGB(c);
  }) as THREE.CanvasTexture;
}

export function getClock5AMTexture(): THREE.CanvasTexture {
  return getOrCreateMarcoTex('clock_5am', () => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.clearRect(0, 0, 256, 256);
    ctx.fillStyle = '#fffbeb';
    ctx.strokeStyle = '#3e2715';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(128, 128, 114, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.font = '900 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let h = 1; h <= 12; h++) {
      const ang = ((h - 3) * Math.PI) / 6;
      ctx.fillText(String(h), 128 + Math.cos(ang) * 84, 128 + Math.sin(ang) * 84);
    }

    // Hour hand pointing cleanly to 5, minute hand pointing cleanly to 12
    ctx.strokeStyle = '#0f172a';
    ctx.lineCap = 'round';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos(Math.PI / 3) * 56, 128 + Math.sin(Math.PI / 3) * 56);
    ctx.stroke();

    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128, 48);
    ctx.stroke();

    ctx.fillStyle = '#b91c1c';
    ctx.font = '900 18px sans-serif';
    ctx.fillText('5:00 AM', 128, 174);
    return finalizeSRGB(c);
  }) as THREE.CanvasTexture;
}

export function getWarmHomePlasterTexture(): THREE.CanvasTexture {
  return getOrCreateMarcoTex('warm_home_plaster_v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rng = mulberry32(3141);
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#efe1c9');
    g.addColorStop(0.62, '#e2cdb0');
    g.addColorStop(1, '#d3ba98');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle gouache brushwork clouds (warm lived-in painted wall, zero harsh grid!)
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = rng() > 0.45 ? 'rgba(255,248,235,0.14)' : 'rgba(130,92,58,0.08)';
      ctx.beginPath();
      ctx.ellipse(
        rng() * 512,
        rng() * 512,
        24 + rng() * 64,
        14 + rng() * 34,
        rng() * Math.PI,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    // Subtle vertical plaster seam highlight lines
    ctx.strokeStyle = 'rgba(120, 82, 48, 0.12)';
    ctx.lineWidth = 3;
    for (const sx of [128, 256, 384]) {
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, 512);
      ctx.stroke();
    }
    return finalizeSRGB(c, 2, 1);
  }) as THREE.CanvasTexture;
}

export function getBedroomPlasterTexture(): THREE.CanvasTexture {
  return getOrCreateMarcoTex('bedroom_plaster_v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rng = mulberry32(7219);
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#d8e0e8');
    g.addColorStop(0.65, '#c5d0dc');
    g.addColorStop(1, '#adbac7');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 140; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.13)' : 'rgba(51,65,85,0.09)';
      ctx.beginPath();
      ctx.ellipse(rng() * 512, rng() * 512, 22 + rng() * 58, 12 + rng() * 32, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    return finalizeSRGB(c, 2, 1);
  }) as THREE.CanvasTexture;
}

export function getStudyWallTexture(): THREE.CanvasTexture {
  return getOrCreateMarcoTex('study_wall_v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rng = mulberry32(9902);
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#1e293b');
    g.addColorStop(0.6, '#283548');
    g.addColorStop(1, '#1e2532');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(148,163,184,0.06)' : 'rgba(15,23,42,0.15)';
      ctx.beginPath();
      ctx.ellipse(rng() * 512, rng() * 512, 28 + rng() * 60, 14 + rng() * 30, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    return finalizeSRGB(c, 2, 1);
  }) as THREE.CanvasTexture;
}

export function getSparkleGlowTexture(): THREE.CanvasTexture {
  return getOrCreateMarcoTex('sparkle_glow', () => {
    const [c, ctx] = makeCanvas(64, 64);
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255, 248, 210, 1)');
    g.addColorStop(0.4, 'rgba(253, 224, 120, 0.55)');
    g.addColorStop(1, 'rgba(253, 224, 120, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return finalizeSRGB(c);
  }) as THREE.CanvasTexture;
}
