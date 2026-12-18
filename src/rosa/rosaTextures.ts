import * as THREE from 'three';
import { mulberry32 } from '../pedro/textures';

const rosaTexCache = new Map<string, THREE.Texture>();

function getOrCreateRosaTex(key: string, builder: () => THREE.Texture): THREE.Texture {
  const existing = rosaTexCache.get(key);
  if (existing) return existing;
  const tex = builder();
  rosaTexCache.set(key, tex);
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

export function getKusinaTileTexture(repeatX = 4, repeatY = 2): THREE.CanvasTexture {
  return getOrCreateRosaTex(`kusina_tile_${repeatX}_${repeatY}`, () => {
    const [c, ctx] = makeCanvas(256, 256);
    const rng = mulberry32(601);
    ctx.fillStyle = '#e7dfd3';
    ctx.fillRect(0, 0, 256, 256);
    const step = 64;
    for (let y = 0; y < 256; y += step) {
      for (let x = 0; x < 256; x += step) {
        const warm = rng() > 0.65;
        ctx.fillStyle = warm ? '#d6c3a5' : '#f1ebe1';
        ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      }
    }
    return finalizeSRGB(c, repeatX, repeatY);
  }) as THREE.CanvasTexture;
}

export function getParolTexture(): THREE.CanvasTexture {
  return getOrCreateRosaTex('parol_star', () => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.clearRect(0, 0, 256, 256);
    const cx = 128;
    const cy = 128;
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 8;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 112 : 44;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner bright lantern core
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(cx, cy, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 5;
    ctx.stroke();
    return finalizeSRGB(c);
  }) as THREE.CanvasTexture;
}

export function getManaChatCardTexture(
  variant: 'invite' | 'seen_list' | 'full_messages'
): THREE.CanvasTexture {
  return getOrCreateRosaTex(`chat_card_${variant}`, () => {
    const [c, ctx] = makeCanvas(512, 640);
    // Phone / chat dark frosted card
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 640);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 620);

    // Header
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(15, 15, 482, 82);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAMILYA GROUP CHAT (7)', 256, 66);

    ctx.textAlign = 'left';
    if (variant === 'invite') {
      // Old ignored msg small at top
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(36, 130, 340, 74, 18);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('May uuwi ba ngayon?  (Seen)', 56, 174);

      // Highlighted big golden bubble
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.roundRect(42, 236, 428, 128, 22);
      ctx.fill();
      ctx.fillStyle = '#1e1b4b';
      ctx.font = '900 23px sans-serif';
      ctx.fillText('Aling Rosa:', 62, 278);
      ctx.font = '900 25px sans-serif';
      ctx.fillText('"Hahatiin ko na ang mana."', 62, 326);

      // Replies flooding in
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.roundRect(140, 400, 330, 62, 18);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('Ricardo: On the way Ma!!', 162, 439);

      ctx.fillStyle = '#059669';
      ctx.beginPath();
      ctx.roundRect(120, 482, 350, 62, 18);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText('Lorna & Mario: Uuwi kami!', 144, 521);
    } else if (variant === 'seen_list') {
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.roundRect(40, 145, 420, 140, 22);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('Mga anak, may uuwi ba?', 64, 198);
      ctx.fillText('Dadagdagan ko ba sinaing?', 64, 244);

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('Seen by Ricardo, Lorna, Mario +4', 46, 328);

      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(40, 385, 432, 130, 20);
      ctx.fill();
      ctx.fillStyle = '#64748b';
      ctx.font = 'italic 26px sans-serif';
      ctx.fillText('... Walang sumagot ...', 120, 458);
    } else {
      const msgs = [
        'Dadagdagan ko ba ang sinaing?',
        'May uuwi ba ngayong gabi?',
        'Nagluto ako paboritong adobo.',
        'Anak, kahit sino sa inyo, daan kayo.',
      ];
      msgs.forEach((m, idx) => {
        ctx.fillStyle = '#1d4ed8';
        ctx.beginPath();
        ctx.roundRect(36, 122 + idx * 88, 438, 68, 16);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText(m, 54, 164 + idx * 88);
      });
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.roundRect(36, 492, 438, 92, 18);
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.font = '900 22px sans-serif';
      ctx.fillText('"Hahatiin ko na ang mana." ✓✓', 50, 548);
    }

    return finalizeSRGB(c);
  }) as THREE.CanvasTexture;
}

export function getSardinasTinTexture(): THREE.CanvasTexture {
  return getOrCreateRosaTex('sardinas_label', () => {
    const [c, ctx] = makeCanvas(256, 128);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(0, 14, 256, 14);
    ctx.fillRect(0, 100, 256, 14);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 32px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SARDINAS', 128, 72);
    return finalizeSRGB(c);
  }) as THREE.CanvasTexture;
}

export function getManilaEnvelopeTexture(): THREE.CanvasTexture {
  return getOrCreateRosaTex('brown_envelope', () => {
    const [c, ctx] = makeCanvas(384, 512);
    ctx.fillStyle = '#c4955a';
    ctx.fillRect(0, 0, 384, 512);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 368, 496);
    // Red wax seal string button
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.arc(192, 150, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#29170a';
    ctx.font = '900 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('HULING MANA', 192, 285);
    return finalizeSRGB(c);
  }) as THREE.CanvasTexture;
}

export function getManaCalendarTexture(namesCount: 0 | 1 | 2 | 3): THREE.CanvasTexture {
  return getOrCreateRosaTex(`mana_calendar_${namesCount}`, () => {
    const [c, ctx] = makeCanvas(512, 384);
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(0, 0, 512, 384);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 368);

    // Header
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(16, 16, 480, 58);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 32px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KALENDARYO NG PAMANA', 256, 56);

    const days = [
      ['LUNES', namesCount >= 1 ? 'Ricardo' : ''],
      ['MARTES', namesCount >= 2 ? 'Lorna' : ''],
      ['MIYERKULES', namesCount >= 3 ? 'Mario' : ''],
      ['HUWEBES', ''],
      ['BIYERNES', ''],
      ['SABADO', ''],
      ['LINGGO', ''],
    ];

    const cols = 4;
    const cellW = 114;
    const cellH = 132;
    days.forEach(([d, name], idx) => {
      const r = Math.floor(idx / cols);
      const col = idx % cols;
      const x = 22 + col * (cellW + 4);
      const y = 90 + r * (cellH + 8);
      ctx.fillStyle = name ? '#fef3c7' : '#ffffff';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.fillRect(x, y, cellW, cellH);
      ctx.strokeRect(x, y, cellW, cellH);

      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(d, x + cellW / 2, y + 28);

      if (name) {
        ctx.fillStyle = '#1d4ed8';
        ctx.font = 'italic 900 22px Georgia, serif';
        ctx.fillText(name, x + cellW / 2, y + 86);
      }
    });

    return finalizeSRGB(c);
  }) as THREE.CanvasTexture;
}
