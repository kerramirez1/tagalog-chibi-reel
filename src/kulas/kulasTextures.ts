import * as THREE from 'three';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const cache = new Map<string, THREE.CanvasTexture>();
function getOrCreate(key: string, fn: () => THREE.CanvasTexture): THREE.CanvasTexture {
  const hit = cache.get(key);
  if (hit) return hit;
  const tex = fn();
  cache.set(key, tex);
  return tex;
}

function finish(c: HTMLCanvasElement, rx = 1, ry = 1, clamp = false): THREE.CanvasTexture {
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

export function getTropicalSkyTexture(): THREE.CanvasTexture {
  return getOrCreate('kl_sky', () => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#1da1f2');
    g.addColorStop(0.45, '#59ccff');
    g.addColorStop(0.82, '#c8f5ff');
    g.addColorStop(1, '#fff6cc');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    // Cheerful crisp sun glow (leaves vibrant blue sky visible!)
    const sg = ctx.createRadialGradient(415, 92, 10, 415, 92, 76);
    sg.addColorStop(0, 'rgba(255,250,195,0.95)');
    sg.addColorStop(0.45, 'rgba(255,235,130,0.32)');
    sg.addColorStop(1, 'rgba(255,235,130,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, 512, 512);

    // Bold cartoon puffy clouds
    const clouds = [
      [110, 120, 48],
      [280, 92, 36],
      [420, 210, 42],
      [75, 250, 34],
    ];
    for (const [cx, cy, r] of clouds) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.arc(cx - r * 0.72, cy + r * 0.16, r * 0.68, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.76, cy + r * 0.18, r * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
    return finish(c, 1, 1, true);
  });
}

export function getPondWaterTexture(rx = 4, ry = 4): THREE.CanvasTexture {
  return getOrCreate(`kl_pond_${rx}_${ry}`, () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const rng = mulberry32(4501);
    ctx.fillStyle = '#18a8c7';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = rng() > 0.45 ? '#35cae6' : '#1089a6';
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.ellipse(rng() * 256, rng() * 256, 18 + rng() * 34, 6 + rng() * 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.7;
    ctx.strokeStyle = '#d7fbff';
    ctx.lineWidth = 3;
    for (let i = 0; i < 24; i++) {
      const x = rng() * 220;
      const y = rng() * 256;
      const w = 18 + rng() * 28;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + w / 2, y - 5, x + w, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    return finish(c, rx, ry);
  });
}

export function getTropicalGrassTexture(rx = 5, ry = 5): THREE.CanvasTexture {
  return getOrCreate(`kl_grass_${rx}_${ry}`, () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const rng = mulberry32(9123);
    ctx.fillStyle = '#4fb842';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = rng() > 0.45 ? '#6ad455' : '#3a9132';
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.ellipse(rng() * 256, rng() * 256, 14 + rng() * 26, 8 + rng() * 14, rng() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.65;
    for (let i = 0; i < 70; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      ctx.strokeStyle = '#8ef05d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rng() - 0.5) * 8, y - 10 - rng() * 8);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    return finish(c, rx, ry);
  });
}

export function getCartoonWoodTexture(key = 'bridge', base = '#a86b3c', dark = '#643818', rx = 2, ry = 2): THREE.CanvasTexture {
  return getOrCreate(`kl_wood_${key}_${rx}_${ry}`, () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const rng = mulberry32(3141 + key.length * 19);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    const ph = 64;
    for (let p = 0; p < 4; p++) {
      const y = p * ph;
      ctx.fillStyle = p % 2 === 0 ? 'rgba(255,235,195,0.12)' : 'rgba(40,18,5,0.1)';
      ctx.fillRect(0, y, 256, ph);
      ctx.strokeStyle = dark;
      ctx.lineWidth = 4;
      ctx.strokeRect(0, y, 256, ph);
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.3;
      ctx.beginPath();
      ctx.moveTo(10, y + 22);
      ctx.bezierCurveTo(85, y + 14 + rng() * 16, 175, y + 18 + rng() * 12, 246, y + 28);
      ctx.stroke();
      ctx.globalAlpha = 1;
      // Separate beginPath per nail (zero bowtie bug!)
      ctx.fillStyle = '#331c0d';
      for (const [nx, ny] of [[16, y + 14], [16, y + ph - 14], [240, y + 14], [240, y + ph - 14]]) {
        ctx.beginPath();
        ctx.arc(nx, ny, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return finish(c, rx, ry);
  });
}

export function getNipaTexture(): THREE.CanvasTexture {
  return getOrCreate('kl_nipa', () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const rng = mulberry32(4411);
    ctx.fillStyle = '#cfa34a';
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 6; row++) {
      const y = row * 42.6;
      ctx.fillStyle = 'rgba(70,45,12,0.28)';
      ctx.fillRect(0, y + 34, 256, 8);
      for (let i = 0; i < 42; i++) {
        ctx.strokeStyle = rng() > 0.4 ? '#e8c468' : '#966d26';
        ctx.lineWidth = 4;
        ctx.beginPath();
        const x = rng() * 256;
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rng() - 0.5) * 10, y + 38);
        ctx.stroke();
      }
    }
    return finish(c, 2, 2);
  });
}

export function getBambooWallTexture(): THREE.CanvasTexture {
  return getOrCreate('kl_bamboo', () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#a89250';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 24) {
      ctx.fillStyle = x % 48 === 0 ? '#c4af66' : '#988142';
      ctx.fillRect(x + 2, 0, 20, 256);
      ctx.strokeStyle = '#5c4b22';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, 0, 24, 256);
    }
    return finish(c, 2, 1);
  });
}

export function getBananaLeafTexture(): THREE.CanvasTexture {
  return getOrCreate('kl_banana_leaf', () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 512);
    ctx.fillStyle = '#48b836';
    ctx.strokeStyle = '#1f4d18';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(128, 495);
    ctx.quadraticCurveTo(18, 300, 32, 115);
    ctx.quadraticCurveTo(64, 22, 128, 12);
    ctx.quadraticCurveTo(192, 22, 224, 115);
    ctx.quadraticCurveTo(238, 300, 128, 495);
    ctx.fill();
    ctx.stroke();
    // Bright central rib + cartoon side veins
    ctx.strokeStyle = '#a3e635';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(128, 488);
    ctx.lineTo(128, 28);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#2d7a22';
    for (let y = 90; y < 440; y += 52) {
      ctx.beginPath();
      ctx.moveTo(128, y);
      ctx.lineTo(52, y - 16);
      ctx.moveTo(128, y);
      ctx.lineTo(204, y - 16);
      ctx.stroke();
    }
    return finish(c, 1, 1, true);
  });
}

export function getContactShadowTexture(): THREE.CanvasTexture {
  return getOrCreate('kl_shadow', () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 58);
    g.addColorStop(0, 'rgba(18, 28, 16, 0.55)');
    g.addColorStop(0.6, 'rgba(18, 28, 16, 0.25)');
    g.addColorStop(1, 'rgba(18, 28, 16, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return finish(c, 1, 1, true);
  });
}

export function getDustCloudTexture(): THREE.CanvasTexture {
  return getOrCreate('kl_dust', () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 58);
    g.addColorStop(0, 'rgba(255,250,235,0.92)');
    g.addColorStop(0.65, 'rgba(232,216,184,0.48)');
    g.addColorStop(1, 'rgba(232,216,184,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return finish(c, 1, 1, true);
  });
}

export function getSplashTexture(): THREE.CanvasTexture {
  return getOrCreate('kl_splash', () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 256);
    ctx.fillStyle = '#e0f7ff';
    ctx.strokeStyle = '#0c7fa6';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(28, 232);
    ctx.quadraticCurveTo(22, 130, 56, 62);
    ctx.quadraticCurveTo(86, 152, 108, 42);
    ctx.quadraticCurveTo(128, 120, 146, 36);
    ctx.quadraticCurveTo(172, 146, 200, 68);
    ctx.quadraticCurveTo(234, 140, 228, 232);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return finish(c, 1, 1, true);
  });
}

export function getSmearBurstTexture(): THREE.CanvasTexture {
  return getOrCreate('kl_smear', () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 256);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a0 = i * (Math.PI / 3);
      ctx.beginPath();
      ctx.arc(128, 128, 86 + (i % 2) * 18, a0, a0 + 0.55);
      ctx.stroke();
    }
    return finish(c, 1, 1, true);
  });
}

export function getPantsPropTexture(): THREE.CanvasTexture {
  return getOrCreate('kl_flying_pants', () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 256);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // Cartoon brown trousers with belt + gold buckle!
    ctx.fillStyle = '#7c4a24';
    ctx.strokeStyle = '#1d1412';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(46, 44);
    ctx.lineTo(210, 44);
    ctx.lineTo(222, 224);
    ctx.lineTo(150, 224);
    ctx.lineTo(128, 118);
    ctx.lineTo(106, 224);
    ctx.lineTo(34, 224);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Leather belt + buckle
    ctx.fillStyle = '#3b2010';
    ctx.fillRect(46, 44, 164, 24);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 7;
    ctx.strokeRect(110, 46, 36, 20);
    return finish(c, 1, 1, true);
  });
}

export function getComicPopTexture(label: string, fill = '#facc15'): THREE.CanvasTexture {
  return getOrCreate(`kl_pop_${label}_${fill}`, () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 160;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 160);
    ctx.font = '900 72px "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 18;
    ctx.strokeStyle = '#181010';
    ctx.strokeText(label, 128, 84);
    ctx.fillStyle = fill;
    ctx.fillText(label, 128, 84);
    return finish(c, 1, 1, true);
  });
}
