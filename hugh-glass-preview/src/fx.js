'use strict';
/* Fx — frame-pure painted-canvas effects for every Hugh Glass world.
   PAINTED-CANVAS LOCK: every visible mark here is a canvas-painted
   sprite or panel texture (Paint.sheet / Paint.artist / Paint.panel,
   CanvasTexture, alphaTest) placed inside the real 3D set. There is
   no 3D-modeled detail and no style switch. Era 1823, no watermark.
   Every system is an analytic function of global time t: gravity
   arcs, exp decay, cyclic ages from fract(). No Date, no
   Math.random — particle seeds come from Paint.random at build time
   only, so any frame renders identically in any chunk order.
   Pools are preallocated at build; update() mutates sprite position,
   scale, rotation and opacity in place and allocates nothing in the
   hot path (dayLight is the one exception: it returns fresh Colors
   the caller may keep).
   API: Fx.build(root, kind) with kind in hook/hunt/attack/rescue/
   alone/crawl/river/fort returns { root, update(t, beat) } where
   beat = { id, world, start, end, s, u, t }. Fx.dayLight(t) returns
   { sunColor, sunIntensity, fogColor, bgColor } for the alone/crawl
   day-cycle time passage. Staging assumes the shared diorama layout
   of the other worlds: Hugh near the origin, camera toward +z,
   ground near y=0, treeline toward -z. */
const Fx = (() => {
  const { clamp, mix, ease, keys, random, bundle } = Paint;

  // Narration beat starts (timeline.js board), seconds.
  const T = {
    hook: 0, hunt: 11.35, attack: 15.50, charge: 16.76, bite: 18.25,
    claw: 19.33, knockdown: 20.46, rescue: 23.20, alone: 31.52,
    crawl: 38.09, river: 54.93, fort: 62.58, end: 69.329,
  };
  const KINDS = ['hook', 'hunt', 'attack', 'rescue',
                 'alone', 'crawl', 'river', 'fort'];

  /* ---------- analytic helpers (pure functions of t) ---------- */

  // Fractional part, always in [0,1) even for negative input.
  function fract(x) {
    return x - Math.floor(x);
  }
  // Triangular pulse: ease up a->peak, ease down peak->b.
  function pulse(t, a, peak, b) {
    if (t <= a || t >= b) return 0;
    return t < peak ? ease(a, peak, t) : 1 - ease(peak, b, t);
  }
  // Soft window: 0 outside [a,b], 1 inside, eased edges of width w.
  function windowEnv(t, a, b, w) {
    return ease(a, a + w, t) * (1 - ease(b - w, b, t));
  }
  // Exp decay after an event time; 0 before it. Seek-safe recoil.
  function decay(t, t0, rate) {
    const dt = t - t0;
    return dt < 0 ? 0 : Math.exp(-rate * dt);
  }
  // Cyclic age in [0,1): particle phase ph over period p at time t.
  function cycleAge(t, ph, p) {
    return fract(t / p + ph);
  }
  // Smooth in/out envelope over a cyclic age (0 at both ends).
  function ageEnv(u, rise) {
    return ease(0, rise, u) * (1 - ease(1 - rise, 1, u));
  }
  // Ground height when the wilderness set is present; flat otherwise
  // (river/fort sets sit on their own boards near y=0).
  function groundAt(x, z) {
    if (typeof Wilderness !== 'undefined' && Wilderness.ground) {
      return Wilderness.ground(x, z);
    }
    return 0;
  }
  // Deterministic per-index hash in [0,1) for build-time variety
  // that must not consume the shared seeded stream.
  function hash01(i, salt) {
    let h = (Math.imul(i + 1, 2654435761) ^ Math.imul(salt, 40503)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  /* ---------- painted sprite / panel textures ----------
     One shared texture set for all worlds, painted lazily on first
     build. Each painter draws a distinct mark: soft dust puff, gritty
     grain, grass blades, leaf, pollen dot, mud blob/splat, foam
     ring/patch, droplet, mist band, smoke curl, muzzle flash star,
     claw slash arc, sweat drop, pain spark, firefly glow, breath
     vapor, drag smear, wake chevron, debris chip, insect. */
  let TEX = null;

  function paintPuff() {
    const sh = Paint.sheet(128);
    const { oval, radial } = Paint.artist(sh.ctx);
    oval(64, 64, 62, 62, radial(64, 64, 62,
      'rgba(255,255,255,.95)', 'rgba(255,255,255,.55)',
      'rgba(255,255,255,.18)', 'rgba(255,255,255,0)'));
    const r = random(101);
    for (let i = 0; i < 26; i++) {
      const a = r() * Math.PI * 2;
      const d = 14 + r() * 34;
      const x = 64 + Math.cos(a) * d;
      const y = 64 + Math.sin(a) * d * 0.82;
      oval(x, y, 7 + r() * 13, 5 + r() * 9,
        'rgba(255,255,255,' + (0.10 + r() * 0.16).toFixed(3) + ')');
    }
    return sh.map;
  }
  function paintGrain() {
    const sh = Paint.sheet(96);
    const { oval } = Paint.artist(sh.ctx);
    const r = random(202);
    for (let i = 0; i < 44; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.pow(r(), 0.6) * 38;
      const x = 48 + Math.cos(a) * d;
      const y = 48 + Math.sin(a) * d;
      const s = 1.6 + r() * 4.6 * (1 - d / 52);
      oval(x, y, s, s * (0.6 + r() * 0.5),
        'rgba(255,255,255,' + (0.35 + r() * 0.6).toFixed(3) + ')');
    }
    oval(48, 48, 9, 7, 'rgba(255,255,255,.9)');
    return sh.map;
  }
  function paintGrassBlades() {
    const sh = Paint.sheet(128);
    const c = sh.ctx;
    const r = random(303);
    c.lineCap = 'round';
    for (let i = 0; i < 17; i++) {
      const bx = 34 + r() * 60;
      const lean = (r() - 0.5) * 74;
      const hgt = 52 + r() * 62;
      const shade = 0.55 + r() * 0.45;
      c.strokeStyle = 'rgba(255,255,255,' + shade.toFixed(3) + ')';
      c.lineWidth = 3.4 + r() * 3.2;
      c.beginPath();
      c.moveTo(bx, 126);
      c.quadraticCurveTo(bx + lean * 0.25, 126 - hgt * 0.62,
                         bx + lean, 126 - hgt);
      c.stroke();
      if (r() < 0.4) {
        c.fillStyle = 'rgba(255,255,255,.85)';
        c.beginPath();
        c.ellipse(bx + lean, 124 - hgt, 3.2, 6.5, lean * 0.012, 0,
                  Math.PI * 2);
        c.fill();
      }
    }
    return sh.map;
  }
  function paintLeaf() {
    const sh = Paint.sheet(96);
    const c = sh.ctx;
    const { path, line } = Paint.artist(c);
    path('M48 6 C78 26 84 58 48 90 C12 58 18 26 48 6 Z',
         'rgba(255,255,255,.96)');
    line('M48 12 C47 38 47 62 48 86', 'rgba(60,40,20,.45)', 3);
    const r = random(404);
    for (let i = 0; i < 7; i++) {
      const y = 24 + r() * 52;
      const reach = 12 + r() * 16;
      const side = i % 2 ? 1 : -1;
      line('M48 ' + y.toFixed(1) + ' L' + (48 + side * reach).toFixed(1)
           + ' ' + (y - 9).toFixed(1), 'rgba(60,40,20,.30)', 2);
    }
    line('M48 88 C48 93 47 95 45 96', 'rgba(255,255,255,.9)', 3.4);
    return sh.map;
  }
  function paintPollen() {
    const sh = Paint.sheet(64);
    const { oval, radial } = Paint.artist(sh.ctx);
    oval(32, 32, 30, 30, radial(32, 32, 30,
      'rgba(255,255,255,.55)', 'rgba(255,255,255,.14)',
      'rgba(255,255,255,0)'));
    oval(32, 32, 6.5, 6.5, 'rgba(255,255,255,1)');
    const r = random(505);
    for (let i = 0; i < 8; i++) {
      const a = r() * Math.PI * 2;
      oval(32 + Math.cos(a) * 13, 32 + Math.sin(a) * 13, 2.2, 2.2,
           'rgba(255,255,255,.8)');
    }
    return sh.map;
  }
  function paintMudBlob() {
    const sh = Paint.sheet(128);
    const c = sh.ctx;
    const { oval } = Paint.artist(c);
    const r = random(606);
    for (let i = 0; i < 15; i++) {
      const a = r() * Math.PI * 2;
      const d = r() * 30;
      oval(64 + Math.cos(a) * d, 64 + Math.sin(a) * d * 0.8,
           13 + r() * 22, 9 + r() * 15,
           'rgba(255,255,255,' + (0.5 + r() * 0.5).toFixed(3) + ')');
    }
    for (let i = 0; i < 30; i++) {
      const a = r() * Math.PI * 2;
      const d = 34 + r() * 26;
      oval(64 + Math.cos(a) * d, 64 + Math.sin(a) * d * 0.8,
           1.8 + r() * 4.4, 1.4 + r() * 3.2, 'rgba(255,255,255,.85)');
    }
    oval(52, 50, 17, 8, 'rgba(255,255,255,.35)');
    return sh.map;
  }
  function paintMudSplat() {
    const sh = Paint.sheet(160);
    const c = sh.ctx;
    const { oval } = Paint.artist(c);
    const r = random(707);
    oval(80, 80, 34, 26, 'rgba(255,255,255,.95)');
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * Math.PI * 2 + r() * 0.4;
      const len = 30 + r() * 42;
      c.strokeStyle = 'rgba(255,255,255,.9)';
      c.lineWidth = 3 + r() * 6;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(80 + Math.cos(a) * 16, 80 + Math.sin(a) * 12);
      c.lineTo(80 + Math.cos(a) * len, 80 + Math.sin(a) * len * 0.78);
      c.stroke();
      oval(80 + Math.cos(a) * (len + 6), 80 + Math.sin(a) * (len + 6) * 0.78,
           3 + r() * 6, 2.4 + r() * 4.4, 'rgba(255,255,255,.9)');
    }
    for (let i = 0; i < 22; i++) {
      const a = r() * Math.PI * 2;
      const d = 44 + r() * 32;
      oval(80 + Math.cos(a) * d, 80 + Math.sin(a) * d * 0.78,
           1.6 + r() * 3.6, 1.3 + r() * 2.8, 'rgba(255,255,255,.8)');
    }
    return sh.map;
  }
  function paintFoamRing() {
    const sh = Paint.sheet(160);
    const c = sh.ctx;
    const { oval } = Paint.artist(c);
    const r = random(808);
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * Math.PI * 2 + (r() - 0.5) * 0.22;
      const rad = 58 + (r() - 0.5) * 17;
      const s = 5 + r() * 10;
      oval(80 + Math.cos(a) * rad, 80 + Math.sin(a) * rad * 0.62,
           s, s * 0.66, 'rgba(255,255,255,' + (0.45 + r() * 0.55).toFixed(3) + ')');
    }
    for (let i = 0; i < 26; i++) {
      const a = r() * Math.PI * 2;
      const rad = 22 + r() * 30;
      oval(80 + Math.cos(a) * rad, 80 + Math.sin(a) * rad * 0.62,
           3 + r() * 7, 2.2 + r() * 4.6, 'rgba(255,255,255,.75)');
    }
    return sh.map;
  }
  function paintFoamPatch() {
    const sh = Paint.sheet(192, 128);
    const c = sh.ctx;
    const { oval } = Paint.artist(c);
    const r = random(909);
    for (let i = 0; i < 58; i++) {
      const x = 16 + r() * 160;
      const y = 30 + r() * 68;
      const edge = 1 - Math.abs(x - 96) / 110;
      const s = (4 + r() * 11) * Math.max(0.35, edge);
      oval(x, y, s * 1.5, s * 0.62,
           'rgba(255,255,255,' + (0.35 + r() * 0.6).toFixed(3) + ')');
    }
    c.strokeStyle = 'rgba(255,255,255,.5)';
    for (let i = 0; i < 7; i++) {
      const y = 26 + r() * 76;
      c.lineWidth = 2 + r() * 3;
      c.beginPath();
      c.moveTo(14 + r() * 30, y);
      c.quadraticCurveTo(96, y + (r() - 0.5) * 16, 150 + r() * 30, y);
      c.stroke();
    }
    return sh.map;
  }
  function paintDroplet() {
    const sh = Paint.sheet(64);
    const c = sh.ctx;
    const { path, oval } = Paint.artist(c);
    path('M32 4 C40 22 50 34 50 45 A18 15 0 1 1 14 45 C14 34 24 22 32 4 Z',
         'rgba(255,255,255,.92)');
    oval(25, 42, 5.5, 8.5, 'rgba(255,255,255,.95)');
    oval(38, 50, 3, 4.4, 'rgba(255,255,255,.55)');
    c.strokeStyle = 'rgba(255,255,255,.5)';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(32, 10);
    c.quadraticCurveTo(38, 26, 44, 40);
    c.stroke();
    return sh.map;
  }
  function paintMistBand() {
    const sh = Paint.sheet(256, 96);
    const c = sh.ctx;
    const { oval, linear } = Paint.artist(c);
    oval(128, 48, 126, 34, linear(0, 48, 256, 48,
      'rgba(255,255,255,0)', 'rgba(255,255,255,.5)',
      'rgba(255,255,255,.72)', 'rgba(255,255,255,.5)',
      'rgba(255,255,255,0)'));
    const r = random(1111);
    for (let i = 0; i < 22; i++) {
      const x = 24 + r() * 208;
      const y = 26 + r() * 44;
      oval(x, y, 22 + r() * 44, 6 + r() * 11,
           'rgba(255,255,255,' + (0.10 + r() * 0.22).toFixed(3) + ')');
    }
    for (let i = 0; i < 10; i++) {
      const y = 22 + r() * 52;
      c.strokeStyle = 'rgba(255,255,255,.28)';
      c.lineWidth = 2.6 + r() * 3.4;
      c.beginPath();
      c.moveTo(18 + r() * 40, y);
      c.bezierCurveTo(90, y - 7 + r() * 14, 166, y - 7 + r() * 14,
                      214 + r() * 28, y);
      c.stroke();
    }
    return sh.map;
  }
  function paintSmokeCurl() {
    const sh = Paint.sheet(160);
    const c = sh.ctx;
    const { oval } = Paint.artist(c);
    const r = random(1212);
    for (let i = 0; i < 19; i++) {
      const u = i / 18;
      const a = u * Math.PI * 2.6 + 0.6;
      const rad = 8 + u * 40;
      const x = 80 + Math.cos(a) * rad * 0.8;
      const y = 88 - u * 46 + Math.sin(a) * rad * 0.42;
      const s = 13 + u * 24;
      oval(x, y, s, s * 0.74,
           'rgba(255,255,255,' + (0.62 - u * 0.34).toFixed(3) + ')');
    }
    for (let i = 0; i < 24; i++) {
      const a = r() * Math.PI * 2;
      const d = 12 + r() * 46;
      oval(80 + Math.cos(a) * d, 74 + Math.sin(a) * d * 0.72,
           6 + r() * 13, 4.4 + r() * 9,
           'rgba(255,255,255,' + (0.12 + r() * 0.25).toFixed(3) + ')');
    }
    oval(72, 96, 26, 17, 'rgba(255,255,255,.55)');
    return sh.map;
  }
  function paintFlashStar() {
    const sh = Paint.sheet(192);
    const c = sh.ctx;
    const { oval, radial } = Paint.artist(c);
    const spikes = [1, 0.42, 0.78, 0.36, 0.92, 0.4, 0.7, 0.34];
    c.fillStyle = 'rgba(255,255,255,.96)';
    c.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const len = i % 2 === 0 ? 88 * spikes[i / 2] : 17;
      const x = 96 + Math.cos(a) * len;
      const y = 96 + Math.sin(a) * len;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath();
    c.fill();
    oval(96, 96, 58, 58, radial(96, 96, 58,
      'rgba(255,255,255,1)', 'rgba(255,255,255,.55)',
      'rgba(255,255,255,0)'));
    oval(96, 96, 21, 21, 'rgba(255,255,255,1)');
    return sh.map;
  }
  function paintSlashArc() {
    const sh = Paint.sheet(192);
    const c = sh.ctx;
    c.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      const rad = 52 + k * 21;
      const a0 = Math.PI * (0.62 - k * 0.05);
      const a1 = Math.PI * (1.52 + k * 0.04);
      for (let seg = 0; seg < 22; seg++) {
        const u = seg / 22;
        const a = mix(a0, a1, u);
        const taper = Math.sin(Math.PI * clamp(u * 1.06));
        c.strokeStyle = 'rgba(255,255,255,' + (0.25 + taper * 0.75).toFixed(3) + ')';
        c.lineWidth = 2.2 + taper * (8.5 - k * 1.4);
        c.beginPath();
        c.arc(96, 96, rad, a, a + (a1 - a0) / 22 + 0.012);
        c.stroke();
      }
    }
    const r = random(1313);
    for (let i = 0; i < 16; i++) {
      const a = mix(Math.PI * 0.66, Math.PI * 1.5, r());
      const rad = 48 + r() * 52;
      c.fillStyle = 'rgba(255,255,255,.85)';
      c.beginPath();
      c.ellipse(96 + Math.cos(a) * rad, 96 + Math.sin(a) * rad,
                2 + r() * 3.6, 1.4 + r() * 2.4, a, 0, Math.PI * 2);
      c.fill();
    }
    return sh.map;
  }
  function paintSweatDrop() {
    const sh = Paint.sheet(64);
    const { path, oval } = Paint.artist(sh.ctx);
    path('M32 3 C41 20 52 33 52 45 A20 16 0 1 1 12 45 C12 33 23 20 32 3 Z',
         'rgba(255,255,255,.88)');
    oval(24, 41, 6, 9.5, 'rgba(255,255,255,1)');
    oval(39, 51, 3.4, 4.8, 'rgba(255,255,255,.6)');
    oval(32, 30, 3.2, 6.4, 'rgba(255,255,255,.45)');
    return sh.map;
  }
  function paintSparkStar() {
    const sh = Paint.sheet(96);
    const c = sh.ctx;
    const { oval } = Paint.artist(c);
    c.fillStyle = 'rgba(255,255,255,.97)';
    c.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.26;
      const len = i % 2 === 0 ? 42 : 11;
      const x = 48 + Math.cos(a) * len;
      const y = 48 + Math.sin(a) * len;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath();
    c.fill();
    oval(48, 48, 12, 12, 'rgba(255,255,255,1)');
    oval(48, 48, 5.4, 5.4, 'rgba(255,255,255,1)');
    return sh.map;
  }
  function paintFirefly() {
    const sh = Paint.sheet(96);
    const { oval, radial } = Paint.artist(sh.ctx);
    oval(48, 48, 46, 46, radial(48, 48, 46,
      'rgba(255,255,255,.95)', 'rgba(255,255,255,.42)',
      'rgba(255,255,255,.10)', 'rgba(255,255,255,0)'));
    oval(48, 48, 8.5, 8.5, 'rgba(255,255,255,1)');
    oval(48, 48, 3.6, 3.6, 'rgba(255,255,255,1)');
    return sh.map;
  }
  function paintBreath() {
    const sh = Paint.sheet(160, 112);
    const c = sh.ctx;
    const { oval } = Paint.artist(c);
    const r = random(1414);
    for (let i = 0; i < 16; i++) {
      const u = i / 15;
      const x = 26 + u * 108;
      const y = 56 + Math.sin(u * 5.2) * 9 + (r() - 0.5) * 12;
      const s = 9 + u * 27;
      oval(x, y, s, s * 0.62,
           'rgba(255,255,255,' + (0.72 - u * 0.44).toFixed(3) + ')');
    }
    for (let i = 0; i < 18; i++) {
      const x = 34 + r() * 104;
      const y = 34 + r() * 46;
      oval(x, y, 6 + r() * 13, 4 + r() * 8,
           'rgba(255,255,255,' + (0.10 + r() * 0.2).toFixed(3) + ')');
    }
    oval(30, 56, 13, 9, 'rgba(255,255,255,.8)');
    return sh.map;
  }
  function paintDragSmear() {
    const sh = Paint.sheet(192, 96);
    const c = sh.ctx;
    const { oval, linear } = Paint.artist(c);
    oval(96, 48, 92, 30, linear(0, 48, 192, 48,
      'rgba(255,255,255,0)', 'rgba(255,255,255,.62)',
      'rgba(255,255,255,.88)', 'rgba(255,255,255,.4)',
      'rgba(255,255,255,0)'));
    const r = random(1515);
    for (let i = 0; i < 9; i++) {
      const y = 26 + r() * 44;
      c.strokeStyle = 'rgba(255,255,255,' + (0.3 + r() * 0.45).toFixed(3) + ')';
      c.lineWidth = 2.4 + r() * 4.6;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(16 + r() * 26, y);
      c.quadraticCurveTo(96, y + (r() - 0.5) * 13, 158 + r() * 24, y);
      c.stroke();
    }
    for (let i = 0; i < 26; i++) {
      const x = 22 + r() * 148;
      const y = 24 + r() * 48;
      oval(x, y, 2.4 + r() * 6.4, 1.6 + r() * 3.8,
           'rgba(255,255,255,' + (0.35 + r() * 0.55).toFixed(3) + ')');
    }
    return sh.map;
  }
  function paintWakeChevron() {
    const sh = Paint.sheet(192, 128);
    const c = sh.ctx;
    const { oval } = Paint.artist(c);
    c.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      const inset = k * 17;
      c.strokeStyle = 'rgba(255,255,255,' + (0.92 - k * 0.24).toFixed(3) + ')';
      c.lineWidth = 8.5 - k * 1.8;
      c.beginPath();
      c.moveTo(26 + inset, 18 + inset * 0.62);
      c.quadraticCurveTo(96, 58 + inset * 0.4, 166 - inset, 18 + inset * 0.62);
      c.stroke();
    }
    const r = random(1616);
    for (let i = 0; i < 34; i++) {
      const u = r();
      const x = mix(30, 162, u);
      const y = 24 + Math.sin(u * Math.PI) * 34 + (r() - 0.5) * 22;
      oval(x, y, 3 + r() * 7.5, 2 + r() * 4.4,
           'rgba(255,255,255,' + (0.4 + r() * 0.55).toFixed(3) + ')');
    }
    return sh.map;
  }
  function paintDebrisChip() {
    const sh = Paint.sheet(64);
    const c = sh.ctx;
    const { path, line } = Paint.artist(c);
    path('M10 40 L26 14 L44 20 L54 42 L38 54 L16 52 Z',
         'rgba(255,255,255,.96)');
    line('M26 14 L34 34 L54 42', 'rgba(50,32,16,.4)', 2.6);
    line('M34 34 L38 54', 'rgba(50,32,16,.32)', 2.2);
    line('M10 40 L34 34', 'rgba(50,32,16,.28)', 2);
    path('M26 14 L44 20 L34 34 Z', 'rgba(255,255,255,.55)');
    return sh.map;
  }
  function paintInsect() {
    const sh = Paint.sheet(64);
    const c = sh.ctx;
    const { oval } = Paint.artist(c);
    oval(32, 36, 7.5, 13, 'rgba(255,255,255,.96)');
    oval(32, 20, 6.4, 6.4, 'rgba(255,255,255,.96)');
    oval(17, 28, 15, 6.4, 'rgba(255,255,255,.42)', null, 0, -0.62);
    oval(47, 28, 15, 6.4, 'rgba(255,255,255,.42)', null, 0, 0.62);
    c.strokeStyle = 'rgba(255,255,255,.9)';
    c.lineWidth = 2.2;
    for (let i = 0; i < 3; i++) {
      const y = 32 + i * 7;
      c.beginPath();
      c.moveTo(27, y);
      c.lineTo(13, y + 8);
      c.moveTo(37, y);
      c.lineTo(51, y + 8);
      c.stroke();
    }
    return sh.map;
  }
  function textures() {
    if (TEX) return TEX;
    TEX = {
      puff: paintPuff(), grain: paintGrain(), grass: paintGrassBlades(),
      leaf: paintLeaf(), pollen: paintPollen(), mud: paintMudBlob(),
      splat: paintMudSplat(), foamRing: paintFoamRing(),
      foamPatch: paintFoamPatch(), droplet: paintDroplet(),
      mist: paintMistBand(), smoke: paintSmokeCurl(),
      flash: paintFlashStar(), slash: paintSlashArc(),
      sweat: paintSweatDrop(), spark: paintSparkStar(),
      firefly: paintFirefly(), breath: paintBreath(),
      smear: paintDragSmear(), wake: paintWakeChevron(),
      chip: paintDebrisChip(), insect: paintInsect(),
    };
    return TEX;
  }

  /* ---------- preallocated pools ----------
     Every particle is a sprite (or flat painted panel for ground /
     water marks) created once at build with its seeded constants.
     update() only writes position / scale / rotation / opacity. */
  function spritePool(root, tex, n, color, order, seed) {
    const r = random(seed);
    const pool = new Array(n);
    for (let i = 0; i < n; i++) {
      const mat = new THREE.SpriteMaterial({
        map: tex, color, transparent: true, opacity: 0, depthWrite: false,
      });
      const m = new THREE.Sprite(mat);
      m.renderOrder = order;
      m.visible = false;
      root.add(m);
      pool[i] = {
        m, mat, a: r() * Math.PI * 2, v: 0.3 + r() * 0.9,
        up: 0.35 + r() * 0.95, sz: 0.55 + r() * 0.9, ph: r(),
        spin: (r() - 0.5) * 3.4, lane: r() * 2 - 1, ev: 0,
        x0: 0, y0: 0, z0: 0, tint: 0.82 + r() * 0.3,
      };
    }
    return pool;
  }
  // Flat painted panels lying on ground/water (geometry pre-rotated
  // so mesh.rotation.y is the in-plane heading).
  function flatPool(root, tex, n, color, order, seed, w, h) {
    const r = random(seed);
    const pool = new Array(n);
    for (let i = 0; i < n; i++) {
      const m = Paint.panel(tex, w, h, root, 0, 0, 0, false);
      m.geometry.rotateX(-Math.PI / 2);
      m.material.color.set(color);
      m.material.depthWrite = false;
      m.material.opacity = 0;
      m.renderOrder = order;
      m.visible = false;
      pool[i] = {
        m, mat: m.material, a: r() * Math.PI * 2, v: 0.3 + r() * 0.9,
        up: 0.35 + r() * 0.95, sz: 0.55 + r() * 0.9, ph: r(),
        spin: (r() - 0.5) * 0.9, lane: r() * 2 - 1, ev: 0,
        x0: 0, y0: 0, z0: 0, tint: 0.82 + r() * 0.3,
      };
    }
    return pool;
  }
  // Upright painted panels (mist bands, slash arcs, muzzle flash).
  function cardPool(root, tex, n, color, order, seed, w, h) {
    const r = random(seed);
    const pool = new Array(n);
    for (let i = 0; i < n; i++) {
      const m = Paint.panel(tex, w, h, root, 0, 0, 0, false);
      m.material.color.set(color);
      m.material.depthWrite = false;
      m.material.opacity = 0;
      m.renderOrder = order;
      m.visible = false;
      pool[i] = {
        m, mat: m.material, a: r() * Math.PI * 2, v: 0.3 + r() * 0.9,
        up: 0.35 + r() * 0.95, sz: 0.55 + r() * 0.9, ph: r(),
        spin: (r() - 0.5) * 1.6, lane: r() * 2 - 1, ev: 0,
        x0: 0, y0: 0, z0: 0, tint: 0.82 + r() * 0.3,
      };
    }
    return pool;
  }
  function hidePool(pool) {
    for (let i = 0; i < pool.length; i++) pool[i].m.visible = false;
  }
  // Burst pool: perEvent particles bound to each event; event color
  // is baked into the sprite material at build.
  function burstPool(root, tex, events, perEvent, order, seed) {
    const pool = spritePool(root, tex, events.length * perEvent,
                            0xffffff, order, seed);
    for (let i = 0; i < pool.length; i++) {
      const ev = events[(i / perEvent) | 0];
      pool[i].ev = (i / perEvent) | 0;
      pool[i].mat.color.set(ev.col);
    }
    return pool;
  }

  /* ---------- burst-family updaters ----------
     cfg events: { t0, x, y, z, col, sp, up, life, size, grav }.
     Position is the closed-form gravity arc with horizontal drag;
     size grows and opacity decays exponentially with age. */
  function updateBurst(pool, events, t, amp) {
    if (amp <= 0.003) { hidePool(pool); return; }
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      const ev = events[p.ev];
      const dt = t - ev.t0;
      if (dt < 0 || dt > ev.life) { p.m.visible = false; continue; }
      const u = dt / ev.life;
      const drag = 1 - Math.exp(-2.1 * dt);
      const dist = ev.sp * p.v * drag * 0.62;
      p.m.visible = true;
      p.m.position.set(
        ev.x + Math.cos(p.a) * dist,
        ev.y + ev.up * p.up * dt - ev.grav * dt * dt,
        ev.z + Math.sin(p.a) * dist * 0.42);
      const sc = ev.size * p.sz * (0.45 + u * 1.65);
      p.m.scale.set(sc, sc * 0.86, 1);
      p.mat.rotation = p.a + p.spin * dt * 0.4;
      p.mat.opacity = amp * 0.78 * Math.exp(-2.3 * u) * ease(0, 0.1, u);
    }
  }
  // Grass kick: blades fly, tumble, land and settle flat-ish before
  // fading — the landing clamp is what sells a footfall / fall.
  function updateGrassKick(pool, events, t, amp) {
    if (amp <= 0.003) { hidePool(pool); return; }
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      const ev = events[p.ev];
      const dt = t - ev.t0;
      if (dt < 0 || dt > ev.life) { p.m.visible = false; continue; }
      const u = dt / ev.life;
      const vx = Math.cos(p.a) * ev.sp * p.v;
      const vz = Math.sin(p.a) * ev.sp * p.v * 0.4;
      const x = ev.x + vx * dt * Math.exp(-0.7 * dt);
      const z = ev.z + vz * dt;
      const floorY = groundAt(x, z) + 0.045;
      const arcY = ev.y + ev.up * p.up * dt - ev.grav * dt * dt;
      const landed = arcY <= floorY && dt > 0.08;
      p.m.visible = true;
      p.m.position.set(x, landed ? floorY : arcY, z);
      const sc = ev.size * p.sz;
      p.m.scale.set(sc, sc * (landed ? 0.42 : 1), 1);
      p.mat.rotation = landed ? p.lane * 1.35
                              : p.a + p.spin * dt * 2.6;
      p.mat.opacity = amp * Math.exp(-1.7 * u) * ease(0, 0.06, u);
    }
  }
  // Debris chips: hard tumble with one damped bounce off the ground.
  function updateDebris(pool, events, t, amp) {
    if (amp <= 0.003) { hidePool(pool); return; }
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      const ev = events[p.ev];
      const dt = t - ev.t0;
      if (dt < 0 || dt > ev.life) { p.m.visible = false; continue; }
      const u = dt / ev.life;
      const x = ev.x + Math.cos(p.a) * ev.sp * p.v * dt;
      const z = ev.z + Math.sin(p.a) * ev.sp * p.v * 0.45 * dt;
      const floorY = groundAt(x, z) + 0.03;
      const rise = ev.up * p.up;
      const tHit = rise / ev.grav;
      let y;
      if (dt < tHit * 2) {
        y = ev.y + rise * dt - ev.grav * dt * dt;
      } else {
        const dt2 = dt - tHit * 2;
        y = floorY + rise * 0.34 * dt2 - ev.grav * dt2 * dt2;
        if (y < floorY) y = floorY;
      }
      p.m.visible = true;
      p.m.position.set(x, Math.max(y, floorY), z);
      const sc = ev.size * p.sz * (1 - u * 0.25);
      p.m.scale.set(sc, sc, 1);
      p.mat.rotation = p.a + p.spin * dt * 4.2;
      p.mat.opacity = amp * (1 - ease(0.72, 1, u)) * ease(0, 0.05, u);
    }
  }
  // Mud splatter: wet clods arc out, stick where they land, flatten,
  // and stay readable a beat longer than dry dust.
  function updateMud(pool, events, t, amp) {
    if (amp <= 0.003) { hidePool(pool); return; }
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      const ev = events[p.ev];
      const dt = t - ev.t0;
      if (dt < 0 || dt > ev.life) { p.m.visible = false; continue; }
      const u = dt / ev.life;
      const rise = ev.up * p.up;
      const tLand = Math.max(0.05, rise / ev.grav);
      const flight = Math.min(dt, tLand);
      const x = ev.x + Math.cos(p.a) * ev.sp * p.v * flight;
      const z = ev.z + Math.sin(p.a) * ev.sp * p.v * 0.45 * flight;
      const floorY = groundAt(x, z) + 0.035;
      const arcY = ev.y + rise * flight - ev.grav * flight * flight;
      const stuck = dt >= tLand;
      p.m.visible = true;
      p.m.position.set(x, stuck ? floorY : Math.max(arcY, floorY), z);
      const sc = ev.size * p.sz * (stuck ? 1.3 : 0.8);
      p.m.scale.set(sc, sc * (stuck ? 0.38 : 0.9), 1);
      p.mat.rotation = stuck ? p.lane * 0.5 : p.a + p.spin * dt;
      p.mat.opacity = amp * 0.92 * (1 - ease(0.8, 1, u))
        * ease(0, 0.05, u);
    }
  }
  // Pain / impact sparks: tiny star pops at a contact point, scale
  // overshoots then collapses, rotation snaps to the seeded angle.
  function updateSparks(pool, events, t, amp) {
    if (amp <= 0.003) { hidePool(pool); return; }
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      const ev = events[p.ev];
      const dt = t - ev.t0;
      if (dt < 0 || dt > ev.life) { p.m.visible = false; continue; }
      const u = dt / ev.life;
      const dist = ev.sp * p.v * dt * Math.exp(-3.2 * dt);
      p.m.visible = true;
      p.m.position.set(
        ev.x + Math.cos(p.a) * dist,
        ev.y + Math.sin(p.a) * dist * 0.8 + ev.up * dt * 0.3,
        ev.z + p.lane * 0.05);
      const pop = Math.sin(Math.PI * Math.min(1, u * 1.15));
      const sc = ev.size * p.sz * (0.3 + pop * 1.15);
      p.m.scale.set(sc, sc, 1);
      p.mat.rotation = p.a + dt * p.spin * 1.8;
      p.mat.opacity = amp * Math.exp(-3.4 * u) * ease(0, 0.08, u);
    }
  }

  /* ---------- ambient cyclic updaters ---------- */

  // Breath vapor: puffs leave the mouth on a breathing period, drift
  // with the facing direction, rise as they cool and expand.
  // cfg: { x, y, z, dx, dz, period, size, drift }
  function updateBreath(pool, cfg, t, amp) {
    if (amp <= 0.003) { hidePool(pool); return; }
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      const u = cycleAge(t, p.ph, cfg.period);
      const spread = Math.sin(p.a + u * 4.4) * 0.055 * u;
      p.m.visible = true;
      p.m.position.set(
        cfg.x + cfg.dx * cfg.drift * u + spread,
        cfg.y + 0.16 * u * u - 0.03 * u,
        cfg.z + cfg.dz * cfg.drift * u + p.lane * 0.05 * u);
      const sc = cfg.size * p.sz * (0.4 + u * 1.7);
      p.m.scale.set(sc * 1.35, sc * 0.8, 1);
      p.mat.rotation = p.lane * 0.35 + u * p.spin * 0.22;
      p.mat.opacity = amp * 0.62 * ageEnv(u, 0.22);
    }
  }
  // Falling leaves: loop from canopy height to the ground with sway,
  // tumble and a wind drift; fade at both ends of the loop.
  // cfg: { cx, cz, spreadX, spreadZ, top, fall, wind }
  function updateLeaves(pool, cfg, t, amp) {
    if (amp <= 0.003) { hidePool(pool); return; }
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      const u = cycleAge(t, p.ph, cfg.fall * (0.75 + p.v * 0.5));
      const sway = Math.sin(t * (1.1 + p.v) + p.a * 3) * 0.24;
      const x = cfg.cx + p.lane * cfg.spreadX + sway
        + cfg.wind * u + Math.sin(p.a) * 0.3;
      const z = cfg.cz + Math.cos(p.a * 2.3) * cfg.spreadZ
        + Math.cos(t * 0.8 + p.a) * 0.1;
      const y = cfg.top * (1 - u) + groundAt(x, z) * u + 0.04;
      p.m.visible = true;
      p.m.position.set(x, y, z);
      const sc = 0.085 * p.sz * (0.8 + 0.35 * Math.sin(t * 2.6 + p.a * 5));
      p.m.scale.set(sc, sc * 1.18, 1);
      p.mat.rotation = p.a + t * p.spin * 0.9;
      p.mat.opacity = amp * 0.95 * ageEnv(u, 0.1);
    }
  }
  // Pollen / seed drift: near-weightless motes on lissajous paths,
  // twinkling as they turn in the light.
  // cfg: { cx, cy, cz, spreadX, spreadY, spreadZ, size }
  function updatePollen(pool, cfg, t, amp) {
    if (amp <= 0.003) { hidePool(pool); return; }
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      const w1 = 0.24 + p.v * 0.3;
      const w2 = 0.17 + p.up * 0.22;
      p.m.visible = true;
      p.m.position.set(
        cfg.cx + p.lane * cfg.spreadX
          + Math.sin(t * w1 + p.a * 4) * 0.42
          + Math.sin(t * 0.07 + p.ph * 9) * 0.3,
        cfg.cy + Math.sin(p.a * 3) * cfg.spreadY
          + Math.sin(t * w2 + p.ph * 12) * 0.17,
        cfg.cz + Math.cos(p.a * 2) * cfg.spreadZ
          + Math.cos(t * w1 * 0.8 + p.a) * 0.2);
      const tw = 0.45 + 0.55 * Math.pow(
        Math.max(0, Math.sin(t * (1.4 + p.v) + p.a * 7)), 2);
      const sc = cfg.size * p.sz * tw;
      p.m.scale.set(sc, sc, 1);
      p.mat.rotation = t * p.spin * 0.3;
      p.mat.opacity = amp * 0.8 * tw;
    }
  }
  // Insects: small dark bodies orbiting scrub points with a fast
  // wing-jitter bob; never a straight line.
  // cfg: { cx, cy, cz, spreadX, spreadZ }
  function updateInsects(pool, cfg, t, amp) {
    if (amp <= 0.003) { hidePool(pool); return; }
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      const orbit = t * (0.9 + p.v * 1.3) + p.a * 6;
      const rad = 0.16 + p.up * 0.3;
      p.m.visible = true;
      p.m.position.set(
        cfg.cx + p.lane * cfg.spreadX + Math.cos(orbit) * rad
          + Math.sin(t * 7.3 + p.a * 9) * 0.02,
        cfg.cy + Math.sin(p.a * 4) * 0.22
          + Math.sin(orbit * 1.7) * 0.11
          + Math.abs(Math.sin(t * 11 + p.ph * 20)) * 0.035,
        cfg.cz + Math.cos(p.a * 2.6) * cfg.spreadZ
          + Math.sin(orbit) * rad * 0.55);
      const sc = 0.05 * p.sz;
      p.m.scale.set(sc, sc, 1);
      p.mat.rotation = Math.sin(orbit) * 0.7 + p.lane * 0.4;
      p.mat.opacity = amp * 0.85;
    }
  }
  // Fireflies: slow wander, blink as a sharp pow() pulse so most of
  // the cycle is dark and the flash reads at reel size.
  // cfg: { cx, cy, cz, spreadX, spreadZ, size }
  function updateFireflies(pool, cfg, t, amp) {
    if (amp <= 0.003) { hidePool(pool); return; }
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      const blink = Math.pow(Math.max(0,
        Math.sin(t * (0.55 + p.v * 0.7) + p.a * 8)), 7);
      p.m.visible = blink > 0.02;
      if (!p.m.visible) continue;
      p.m.position.set(
        cfg.cx + p.lane * cfg.spreadX
          + Math.sin(t * 0.21 + p.a * 5) * 0.55,
        cfg.cy + Math.sin(p.a * 3.1) * 0.3
          + Math.sin(t * 0.34 + p.ph * 14) * 0.16,
        cfg.cz + Math.cos(p.a * 2.2) * cfg.spreadZ
          + Math.cos(t * 0.18 + p.a) * 0.3);
      const sc = cfg.size * p.sz * (0.55 + blink * 0.9);
      p.m.scale.set(sc, sc, 1);
      p.mat.opacity = amp * blink;
    }
  }
  // Sweat: droplets flung off the head on a short cycle, arcing out
  // and down; amp is the danger envelope from the builder.
  // cfg: { x, y, z, period }
  function updateSweat(pool, cfg, t, amp) {
    if (amp <= 0.003) { hidePool(pool); return; }
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      const u = cycleAge(t, p.ph, cfg.period);
      const side = p.lane >= 0 ? 1 : -1;
      const dt = u * cfg.period;
      p.m.visible = true;
      p.m.position.set(
        cfg.x + side * (0.2 + u * 0.42 * p.v),
        cfg.y + 0.14 * dt - 1.15 * dt * dt,
        cfg.z + Math.cos(p.a) * 0.08);
      const sc = 0.055 * p.sz * (1 - u * 0.3);
      p.m.scale.set(sc * 0.8, sc * 1.25, 1);
      p.mat.rotation = side * (0.3 + u * 0.8);
      p.mat.opacity = amp * 0.9 * ageEnv(u, 0.16);
    }
  }
  // Wind-blown dust streaks: elongated puffs streaming sideways
  // across the clearing, wrapping over a fixed span.
  // cfg: { cy, cz, span, speed, size }
  function updateWindDust(pool, cfg, t, amp) {
    if (amp <= 0.003) { hidePool(pool); return; }
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      const u = fract(p.ph + t * cfg.speed * (0.6 + p.v * 0.7) / cfg.span);
      const x = (u - 0.5) * cfg.span;
      const edge = Math.sin(Math.PI * u);
      p.m.visible = true;
      p.m.position.set(
        x,
        cfg.cy + Math.sin(p.a * 3) * 0.34
          + Math.sin(t * 1.3 + p.a * 6) * 0.07,
        cfg.cz + p.lane * 0.9);
      const sc = cfg.size * p.sz * (0.7 + edge * 0.6);
      p.m.scale.set(sc * 2.6, sc * 0.55, 1);
      p.mat.rotation = p.lane * 0.08;
      p.mat.opacity = amp * 0.4 * edge;
    }
  }

  /* ---------- river / mist / smoke updaters ---------- */

  // Rapids foam: flat painted patches carried downstream (+x),
  // wrapping over the visible reach, swelling as they pass rocks.
  // cfg: { y, cz, span, speed, laneSpread }
  function updateFoam(pool, cfg, t, amp) {
    if (amp <= 0.003) { hidePool(pool); return; }
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      const u = fract(p.ph + t * cfg.speed * (0.7 + p.v * 0.6) / cfg.span);
      const x = (u - 0.5) * cfg.span;
      const bob = Math.sin(t * 3.1 + p.a * 7 + x * 1.4) * 0.016;
      p.m.visible = true;
      p.m.position.set(x, cfg.y + bob,
                       cfg.cz + p.lane * cfg.laneSpread
                         + Math.sin(x * 0.9 + p.a) * 0.12);
      const swell = 0.75 + 0.45 * Math.sin(t * 2.2 + p.a * 5);
      const sc = p.sz * swell;
      p.m.scale.set(sc * 1.5, 1, sc);
      p.m.rotation.y = p.lane * 0.5 + Math.sin(t * 0.7 + p.a) * 0.22;
      p.mat.opacity = amp * 0.85 * Math.sin(Math.PI * clamp(u, 0.02, 0.98));
    }
  }
  // Splash droplets: cyclic fountain arcs at fixed churn points
  // (rocks, raft corners), gravity-shaped, droplet texture.
  // cfg: { points: [{x,y,z}], period, size, reach }
  function updateSplash(pool, cfg, t, amp) {
    if (amp <= 0.003) { hidePool(pool); return; }
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      const pt = cfg.points[i % cfg.points.length];
      const u = cycleAge(t, p.ph, cfg.period * (0.8 + p.v * 0.45));
      const dt = u * cfg.period;
      const out = cfg.reach * p.v * dt;
      p.m.visible = true;
      p.m.position.set(
        pt.x + Math.cos(p.a) * out + dt * 0.32,
        pt.y + (0.85 + p.up * 0.9) * dt - 2.6 * dt * dt,
        pt.z + Math.sin(p.a) * out * 0.55);
      const sc = cfg.size * p.sz * (0.7 + u * 0.7);
      p.m.scale.set(sc * 0.75, sc * 1.3, 1);
      p.mat.rotation = p.lane * 0.5;
      p.mat.opacity = amp * 0.92 * ageEnv(u, 0.14);
    }
  }
  // Raft wake: chevron panels shed behind the raft, expanding and
  // fading on a cycle; the raft itself is staged near the origin
  // drifting +x, so the wake trails toward -x.
  // cfg: { x, y, z, period, drift }
  function updateWake(pool, cfg, t, amp) {
    if (amp <= 0.003) { hidePool(pool); return; }
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      const u = cycleAge(t, p.ph, cfg.period);
      p.m.visible = true;
      p.m.position.set(
        cfg.x - u * cfg.drift,
        cfg.y + Math.sin(t * 2.4 + p.a * 6) * 0.012,
        cfg.z + p.lane * 0.14 * u);
      const sc = p.sz * (0.5 + u * 1.9);
      p.m.scale.set(sc, 1, sc * (0.6 + u * 0.5));
      p.m.rotation.y = Math.PI / 2 + p.lane * 0.16;
      p.mat.opacity = amp * 0.8 * (1 - u) * ease(0, 0.12, u);
    }
  }
  // Bow spray: sheet of droplets kicked up at the raft's leading
  // edge, biased forward and outward, faster cycle than the wake.
  // cfg: { x, y, z, period, size }
  function updateBowSpray(pool, cfg, t, amp) {
    if (amp <= 0.003) { hidePool(pool); return; }
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      const u = cycleAge(t, p.ph, cfg.period * (0.75 + p.v * 0.5));
      const dt = u * cfg.period;
      const side = p.lane >= 0 ? 1 : -1;
      p.m.visible = true;
      p.m.position.set(
        cfg.x + 0.34 * dt * p.v + Math.cos(p.a) * 0.1 * dt,
        cfg.y + (0.7 + p.up * 1.1) * dt - 2.9 * dt * dt,
        cfg.z + side * (0.3 + dt * 0.55 * p.v));
      const sc = cfg.size * p.sz * (0.6 + u);
      p.m.scale.set(sc, sc * 1.2, 1);
      p.mat.rotation = side * 0.45 + p.spin * dt;
      p.mat.opacity = amp * 0.9 * ageEnv(u, 0.18);
    }
  }
  // River mist bands: wide painted streak cards in the background,
  // drifting slowly across and breathing in opacity; depthWrite off
  // so they layer behind the raft without sorting artifacts.
  // cfg: { span, speed }
  function updateMist(pool, cfg, t, amp) {
    if (amp <= 0.003) { hidePool(pool); return; }
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      const u = fract(p.ph + t * cfg.speed * (0.5 + p.v * 0.6) / cfg.span);
      const x = (u - 0.5) * cfg.span;
      p.m.visible = true;
      p.m.position.set(x, p.y0 + Math.sin(t * 0.24 + p.a * 4) * 0.07,
                       p.z0);
      const sc = p.sz * (1.5 + p.up);
      p.m.scale.set(sc, 0.55 + p.v * 0.5, 1);
      p.m.rotation.z = p.lane * 0.03;
      const breathe = 0.65 + 0.35 * Math.sin(t * 0.31 + p.a * 6);
      p.mat.opacity = amp * 0.5 * breathe
        * Math.sin(Math.PI * clamp(u, 0.03, 0.97));
    }
  }
  // Chimney smoke: puffs rise from a fixed flue point, curl with a
  // seeded sway, lean downwind as they climb, expand and thin out.
  // cfg: { x, y, z, period, rise, wind, size }
  function updateChimneySmoke(pool, cfg, t, amp) {
    if (amp <= 0.003) { hidePool(pool); return; }
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      const u = cycleAge(t, p.ph, cfg.period);
      const curl = Math.sin(u * 9 + p.a * 3) * 0.13 * u;
      p.m.visible = true;
      p.m.position.set(
        cfg.x + cfg.wind * u * u + curl + p.lane * 0.06,
        cfg.y + cfg.rise * u,
        cfg.z + Math.cos(u * 7 + p.a) * 0.05 * u);
      const sc = cfg.size * p.sz * (0.35 + u * 1.9);
      p.m.scale.set(sc, sc * 0.92, 1);
      p.mat.rotation = p.a + u * p.spin * 1.4;
      p.mat.opacity = amp * 0.58 * ageEnv(u, 0.16);
    }
  }
  // Muzzle smoke: one shot's powder cloud — fast forward jet that
  // decelerates, then a slow buoyant rise as it expands and thins.
  // cfg: { t0, x, y, z, dx, dy, life, size }
  function updateMuzzleSmoke(pool, cfg, t, amp) {
    const dt = t - cfg.t0;
    if (amp <= 0.003 || dt < 0 || dt > cfg.life) {
      hidePool(pool);
      return;
    }
    const u = dt / cfg.life;
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      const jet = (1 - Math.exp(-3.4 * dt)) * (0.55 + p.v * 0.85);
      const rise = 0.22 * dt * dt * (0.5 + p.up);
      p.m.visible = true;
      p.m.position.set(
        cfg.x + cfg.dx * jet + Math.cos(p.a) * 0.14 * dt * p.v,
        cfg.y + cfg.dy * jet + rise
          + Math.sin(p.a) * 0.1 * dt,
        cfg.z + p.lane * 0.12 * dt);
      const sc = cfg.size * p.sz * (0.4 + u * 2.1);
      p.m.scale.set(sc, sc * 0.88, 1);
      p.mat.rotation = p.a + dt * p.spin * 0.55;
      p.mat.opacity = amp * 0.72 * Math.exp(-1.9 * u)
        * ease(0, 0.04, u);
    }
  }
  // Muzzle flash: painted star card that pops at the shot instant
  // and decays within a few frames; slight seeded rotation per shot.
  // cfg: { t0, x, y, z, size, rot }
  function updateMuzzleFlash(card, cfg, t, amp) {
    const dt = t - cfg.t0;
    const life = 0.16;
    if (amp <= 0.003 || dt < 0 || dt > life) {
      card.m.visible = false;
      return;
    }
    const u = dt / life;
    card.m.visible = true;
    card.m.position.set(cfg.x, cfg.y, cfg.z);
    const pop = 1 - Math.pow(1 - Math.min(1, u * 3), 2);
    const sc = cfg.size * (0.45 + pop * 0.85) * (1 - u * 0.3);
    card.m.scale.set(sc, sc, 1);
    card.m.rotation.z = cfg.rot + u * 0.22;
    card.mat.opacity = amp * Math.exp(-4.6 * u);
  }
  // Claw slash trails: three painted arc cards beside Hugh's
  // shoulder sweeping down-left with the paw; amp is the swipe
  // pulse, sweep is the 0..1 paw travel from the builder.
  // cfg: { x, y, z, size }
  function updateSlash(pool, cfg, sweep, amp) {
    if (amp <= 0.01) { hidePool(pool); return; }
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      p.m.visible = true;
      p.m.position.set(
        cfg.x - 0.2 * sweep + i * 0.035,
        cfg.y - 0.22 * sweep + i * 0.028,
        cfg.z + i * 0.012);
      const sc = cfg.size * (0.82 + i * 0.17) * (0.7 + sweep * 0.45);
      p.m.scale.set(sc, sc, 1);
      p.m.rotation.z = 0.5 - sweep * 1.05 - i * 0.07;
      p.mat.opacity = amp * (1 - i * 0.16);
    }
  }
  // Drag trail: hand/knee smear panels laid along the crawl path,
  // revealed progressively as beat progress passes each mark's
  // threshold, then held (the trail stays behind him).
  // Marks carry x0/z0/lane/ph precomputed by the builder.
  function updateDragTrail(pool, progress, amp) {
    if (amp <= 0.003) { hidePool(pool); return; }
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      const reveal = ease(p.ph, p.ph + 0.035, progress);
      p.m.visible = reveal > 0.01;
      if (!p.m.visible) continue;
      p.m.position.set(p.x0, groundAt(p.x0, p.z0) + 0.018, p.z0);
      const sc = p.sz * (0.75 + reveal * 0.4);
      p.m.scale.set(sc, 1, sc * (0.7 + Math.abs(p.lane) * 0.4));
      p.m.rotation.y = p.lane * 0.55 + p.spin * 0.2;
      p.mat.opacity = amp * 0.82 * reveal;
    }
  }

  /* ---------- day-cycle light helper ----------
     alone (31.52-38.09) plays one long day into dusk/night as he
     wakes and understands; crawl (38.09-54.93) cycles roughly three
     days. Outside those beats the helper returns plain daylight so
     a caller can apply it unconditionally without leaking a night
     tint into the next world on seek. */
  const DAY_STOPS = [
    // phase, sun, intensity, fog, background
    [0.00, 0x2c3a5e, 0.32, 0x27324e, 0x1d2742],
    [0.16, 0xffb37a, 0.85, 0xd9a37e, 0xf2b183],
    [0.30, 0xffe3b0, 1.25, 0xa9d2e8, 0x63c3f2],
    [0.50, 0xfff3d6, 1.45, 0xb5d9ec, 0x63c3f2],
    [0.68, 0xffdfae, 1.2, 0xaecfe4, 0x6db9e8],
    [0.82, 0xff9a5c, 0.8, 0xc98a6d, 0xe8906a],
    [0.93, 0x5a4a72, 0.42, 0x4a4266, 0x37304f],
    [1.00, 0x2c3a5e, 0.32, 0x27324e, 0x1d2742],
  ].map(row => ({
    phase: row[0], sun: new THREE.Color(row[1]), intensity: row[2],
    fog: new THREE.Color(row[3]), bg: new THREE.Color(row[4]),
  }));
  function dayPhase(t) {
    if (t >= T.alone && t < T.crawl) {
      const u = (t - T.alone) / (T.crawl - T.alone);
      return mix(0.2, 0.97, ease(0, 1, u));
    }
    if (t >= T.crawl && t < T.river) {
      const u = (t - T.crawl) / (T.river - T.crawl);
      return fract(0.24 + u * 3);
    }
    if (t >= T.river && t < T.fort) return 0.42;
    if (t >= T.fort) return 0.36;
    return 0.4;
  }
  function dayLight(t) {
    const phase = dayPhase(t);
    let a = DAY_STOPS[0];
    let b = DAY_STOPS[DAY_STOPS.length - 1];
    for (let i = 1; i < DAY_STOPS.length; i++) {
      if (phase <= DAY_STOPS[i].phase) {
        a = DAY_STOPS[i - 1];
        b = DAY_STOPS[i];
        break;
      }
    }
    const span = Math.max(0.0001, b.phase - a.phase);
    const u = ease(0, 1, clamp((phase - a.phase) / span));
    return {
      sunColor: new THREE.Color().lerpColors(a.sun, b.sun, u),
      sunIntensity: mix(a.intensity, b.intensity, u),
      fogColor: new THREE.Color().lerpColors(a.fog, b.fog, u),
      bgColor: new THREE.Color().lerpColors(a.bg, b.bg, u),
    };
  }
  // Darkness 0..1 from the same phase, for firefly/breath envelopes
  // inside builders without allocating Colors per frame.
  function darknessAt(t) {
    const phase = dayPhase(t);
    return clamp(keys(phase, 0, 1, 0.14, 0.55, 0.3, 0, 0.7, 0,
                      0.84, 0.6, 0.95, 1, 1, 1));
  }

  /* ---------- per-world builders ----------
     Each builder preallocates its pools under its own bundle and
     returns update(t, beat). Envelopes key off global t for story
     events (bite, claw, shot) and beat s/u for local staging. */
  function beatLocal(t, beat, kind) {
    const start = beat && beat.start !== undefined ? beat.start : T[kind];
    const end = beat && beat.end !== undefined
      ? beat.end : T.end;
    const s = beat && beat.s !== undefined ? beat.s : t - start;
    const u = beat && beat.u !== undefined
      ? beat.u : clamp((t - start) / Math.max(0.001, end - start));
    return { s, u };
  }

  function buildHook(root) {
    const tex = textures();
    const g = bundle(root, 0, 0, 0, 'fx-hook');
    // Settling dust from the mauling, still hanging in the air.
    const settleEvents = [
      { t0: 0.1, x: -0.35, y: 0.22, z: 0.05, col: 0xd8b57e,
        sp: 0.5, up: 0.55, life: 3.4, size: 0.5, grav: 0.32 },
      { t0: 1.6, x: 0.25, y: 0.3, z: -0.5, col: 0xcbb083,
        sp: 0.42, up: 0.45, life: 3.8, size: 0.46, grav: 0.3 },
      { t0: 4.2, x: -0.5, y: 0.18, z: -0.2, col: 0xd8b57e,
        sp: 0.36, up: 0.4, life: 3.2, size: 0.4, grav: 0.3 },
    ];
    const settle = burstPool(g, tex.puff, settleEvents, 22, 18, 2101);
    const grainEvents = [
      { t0: 0.15, x: -0.3, y: 0.12, z: 0.12, col: 0xb08d57,
        sp: 0.7, up: 0.8, life: 1.5, size: 0.16, grav: 1.7 },
      { t0: 2.3, x: -0.45, y: 0.1, z: 0.0, col: 0x9a7a48,
        sp: 0.55, up: 0.65, life: 1.3, size: 0.14, grav: 1.7 },
    ];
    const grain = burstPool(g, tex.grain, grainEvents, 26, 19, 2102);
    // Torn-throat breath: slow, shallow, visible in the cold air.
    const breath = spritePool(g, tex.breath, 14, 0xeaf4ff, 22, 2103);
    const breathCfg = { x: -0.28, y: 0.72, z: 0.16, dx: 0.55, dz: 0.5,
                        period: 3.4, size: 0.3, drift: 0.42 };
    const leaves = spritePool(g, tex.leaf, 26, 0x7fae4a, 17, 2104);
    const leafCfg = { cx: 0, cz: -0.7, spreadX: 2.1, spreadZ: 0.9,
                      top: 2.9, fall: 6.5, wind: 0.55 };
    const pollen = spritePool(g, tex.pollen, 30, 0xffe9a8, 17, 2105);
    const pollenCfg = { cx: 0.1, cy: 0.95, cz: -0.5, spreadX: 1.9,
                        spreadY: 0.55, spreadZ: 0.8, size: 0.055 };
    const insects = spritePool(g, tex.insect, 9, 0x3a2c1c, 18, 2106);
    const insectCfg = { cx: 0.7, cy: 0.62, cz: -0.4,
                        spreadX: 1.1, spreadZ: 0.6 };
    // Pain accents at the injury beats of the hook narration.
    const painEvents = [
      { t0: 2.1, x: -0.18, y: 0.78, z: 0.2, col: 0xffd76a,
        sp: 0.5, up: 0.4, life: 0.55, size: 0.14, grav: 0 },
      { t0: 4.6, x: -0.42, y: 0.42, z: 0.18, col: 0xffb84d,
        sp: 0.45, up: 0.35, life: 0.55, size: 0.13, grav: 0 },
      { t0: 6.9, x: -0.1, y: 0.62, z: 0.2, col: 0xffd76a,
        sp: 0.45, up: 0.35, life: 0.55, size: 0.13, grav: 0 },
    ];
    const pain = burstPool(g, tex.spark, painEvents, 9, 23, 2107);
    const sweat = spritePool(g, tex.sweat, 10, 0x9fdcff, 22, 2108);
    const sweatCfg = { x: -0.32, y: 0.86, z: 0.18, period: 1.15 };
    function update(t, beat) {
      const { s } = beatLocal(t, beat, 'hook');
      updateBurst(settle, settleEvents, t, 0.85);
      updateBurst(grain, grainEvents, t, 0.9);
      const breathAmp = 0.55 + 0.45 * pulse(s, 0.4, 2.4, 5.2)
        + 0.3 * pulse(s, 7.6, 9.2, 11.2);
      updateBreath(breath, breathCfg, t, clamp(breathAmp));
      updateLeaves(leaves, leafCfg, t, 0.8);
      updatePollen(pollen, pollenCfg, t, 0.55);
      updateInsects(insects, insectCfg, t,
                    0.35 + 0.65 * ease(3.5, 7, s));
      updateSparks(pain, painEvents, t, 0.9);
      updateSweat(sweat, sweatCfg, t,
                  0.5 * windowEnv(s, 1.2, 8.6, 1.4));
    }
    return { root: g, update };
  }

  function buildHunt(root) {
    const tex = textures();
    const g = bundle(root, 0, 0, 0, 'fx-hunt');
    // Footfall dust + kicked grass along his walking line; events
    // alternate feet and drift with the tracking staging.
    const dustEvents = [];
    const grassEvents = [];
    for (let i = 0; i < 7; i++) {
      const t0 = T.hunt + 0.35 + i * 0.56;
      const fx = -0.55 + i * 0.17;
      const fz = i % 2 ? 0.14 : -0.1;
      dustEvents.push({ t0, x: fx, y: 0.09, z: fz, col: 0xd8b57e,
        sp: 0.55, up: 0.75, life: 0.8, size: 0.24, grav: 2.1 });
      grassEvents.push({ t0: t0 + 0.03, x: fx, y: 0.07, z: fz,
        col: i % 2 ? 0x63d84a : 0x4fae38, sp: 0.75, up: 2.3,
        life: 0.75, size: 0.17, grav: 3.4 });
    }
    const footDust = burstPool(g, tex.puff, dustEvents, 13, 18, 2201);
    const footGrass = burstPool(g, tex.grass, grassEvents, 11, 19, 2202);
    const breath = spritePool(g, tex.breath, 10, 0xeaf4ff, 21, 2203);
    const breathCfg = { x: -0.15, y: 1.52, z: 0.12, dx: 0.8, dz: 0.3,
                        period: 2.1, size: 0.24, drift: 0.4 };
    const leaves = spritePool(g, tex.leaf, 30, 0x86b84e, 17, 2204);
    const leafCfg = { cx: 0.2, cz: -0.9, spreadX: 2.3, spreadZ: 1,
                      top: 3.1, fall: 5.8, wind: 0.7 };
    const pollen = spritePool(g, tex.pollen, 44, 0xfff0b0, 17, 2205);
    const pollenCfg = { cx: 0, cy: 1.1, cz: -0.4, spreadX: 2.2,
                        spreadY: 0.7, spreadZ: 0.9, size: 0.06 };
    const insects = spritePool(g, tex.insect, 12, 0x40301e, 18, 2206);
    const insectCfg = { cx: -0.4, cy: 0.8, cz: -0.6,
                        spreadX: 1.6, spreadZ: 0.7 };
    const wind = spritePool(g, tex.puff, 16, 0xe8d9ae, 16, 2207);
    const windCfg = { cy: 0.55, cz: -0.8, span: 7.5, speed: 0.55,
                      size: 0.34 };
    function update(t, beat) {
      const { s, u } = beatLocal(t, beat, 'hunt');
      updateBurst(footDust, dustEvents, t, 0.85);
      updateGrassKick(footGrass, grassEvents, t, 0.95);
      updateBreath(breath, breathCfg, t, 0.38 + 0.3 * u);
      updateLeaves(leaves, leafCfg, t, 0.9);
      updatePollen(pollen, pollenCfg, t, 0.85);
      updateInsects(insects, insectCfg, t, 0.75);
      updateWindDust(wind, windCfg, t, 0.5 * ease(0.2, 1.2, s));
    }
    return { root: g, update };
  }

  function buildAttack(root) {
    const tex = textures();
    const g = bundle(root, 0, 0, 0, 'fx-attack');
    // Charge footfalls (bear, right side), then knockdown dust at
    // the bite, claw and repeated-knockdown contacts. Times are the
    // global narration beats, not the warped local choreography.
    const dustEvents = [
      { t0: 16.95, x: 0.95, y: 0.12, z: -1.25, col: 0xcbb083,
        sp: 0.85, up: 1.5, life: 0.65, size: 0.26, grav: 2.4 },
      { t0: 17.45, x: 0.78, y: 0.12, z: -1.05, col: 0xcbb083,
        sp: 0.9, up: 1.6, life: 0.65, size: 0.28, grav: 2.4 },
      { t0: 17.95, x: 0.66, y: 0.12, z: -0.85, col: 0xd8b57e,
        sp: 0.95, up: 1.7, life: 0.7, size: 0.3, grav: 2.4 },
      { t0: 18.62, x: -0.6, y: 0.16, z: 0.16, col: 0xd8b57e,
        sp: 1.2, up: 2.1, life: 0.9, size: 0.34, grav: 2.4 },
      { t0: 19.98, x: -0.64, y: 0.16, z: 0.16, col: 0xd8b57e,
        sp: 1.3, up: 2.25, life: 0.92, size: 0.36, grav: 2.4 },
      { t0: 21.42, x: -0.64, y: 0.16, z: 0.16, col: 0xd8b57e,
        sp: 1.25, up: 2.15, life: 0.9, size: 0.34, grav: 2.4 },
      { t0: 22.55, x: -0.2, y: 0.14, z: -0.6, col: 0xcbb083,
        sp: 0.8, up: 1.4, life: 0.8, size: 0.28, grav: 2.4 },
    ];
    const dust = burstPool(g, tex.puff, dustEvents, 24, 20, 2301);
    const grassEvents = [
      { t0: 18.58, x: -0.42, y: 0.08, z: 0.1, col: 0x63d84a,
        sp: 0.85, up: 3, life: 0.72, size: 0.15, grav: 3.6 },
      { t0: 19.94, x: -0.4, y: 0.08, z: 0.08, col: 0x63d84a,
        sp: 0.9, up: 3.1, life: 0.74, size: 0.16, grav: 3.6 },
      { t0: 21.38, x: -0.44, y: 0.08, z: 0.12, col: 0x54c23e,
        sp: 0.85, up: 2.9, life: 0.72, size: 0.15, grav: 3.6 },
      { t0: 17.5, x: 0.8, y: 0.08, z: -1.1, col: 0x4fae38,
        sp: 0.8, up: 2.6, life: 0.68, size: 0.14, grav: 3.6 },
    ];
    const grass = burstPool(g, tex.grass, grassEvents, 15, 20, 2302);
    const debrisEvents = [
      { t0: 18.6, x: -0.5, y: 0.14, z: 0.14, col: 0x8a6a42,
        sp: 0.95, up: 1.9, life: 0.95, size: 0.09, grav: 3.1 },
      { t0: 19.96, x: -0.52, y: 0.14, z: 0.12, col: 0x75562f,
        sp: 1, up: 2, life: 0.95, size: 0.09, grav: 3.1 },
      { t0: 21.4, x: -0.5, y: 0.14, z: 0.14, col: 0x8a6a42,
        sp: 0.95, up: 1.9, life: 0.95, size: 0.085, grav: 3.1 },
    ];
    const debris = burstPool(g, tex.chip, debrisEvents, 13, 20, 2303);
    // Claw slash arcs beside the right shoulder, never over the face.
    const slash = cardPool(g, tex.slash, 3, 0xffffff, 24, 2304, 1, 1);
    const slashCfg = { x: -0.22, y: 1.02, z: 0.3, size: 0.62 };
    const painEvents = [
      { t0: 18.55, x: -0.16, y: 1.02, z: 0.26, col: 0xffd76a,
        sp: 0.65, up: 0.5, life: 0.5, size: 0.16, grav: 0 },
      { t0: 19.92, x: -0.14, y: 0.98, z: 0.28, col: 0xffc14d,
        sp: 0.7, up: 0.5, life: 0.5, size: 0.17, grav: 0 },
      { t0: 21.36, x: -0.16, y: 0.9, z: 0.28, col: 0xffd76a,
        sp: 0.65, up: 0.45, life: 0.5, size: 0.16, grav: 0 },
    ];
    const pain = burstPool(g, tex.spark, painEvents, 11, 24, 2305);
    const sweat = spritePool(g, tex.sweat, 14, 0x9fdcff, 23, 2306);
    const sweatCfg = { x: -0.55, y: 1.42, z: 0.2, period: 0.85 };
    const breath = spritePool(g, tex.breath, 12, 0xeaf4ff, 22, 2307);
    const breathCfg = { x: -0.48, y: 1.34, z: 0.18, dx: 0.5, dz: 0.55,
                        period: 1.15, size: 0.26, drift: 0.38 };
    const leaves = spritePool(g, tex.leaf, 24, 0x7fae4a, 17, 2308);
    const leafCfg = { cx: 0.3, cz: -1, spreadX: 2.2, spreadZ: 0.9,
                      top: 3, fall: 5.4, wind: 0.85 };
    function update(t, beat) {
      const { s } = beatLocal(t, beat, 'attack');
      updateBurst(dust, dustEvents, t, 1);
      updateGrassKick(grass, grassEvents, t, 1);
      updateDebris(debris, debrisEvents, t, 0.95);
      const slashAmp = Math.max(pulse(t, 19.55, 19.95, 20.4),
                                pulse(t, 20.95, 21.38, 21.85));
      const sweep = t < 20.6 ? ease(19.55, 20.02, t)
                             : ease(20.95, 21.44, t);
      updateSlash(slash, slashCfg, sweep, slashAmp);
      updateSparks(pain, painEvents, t, 1);
      const danger = windowEnv(t, T.charge - 0.3, T.rescue, 0.7);
      updateSweat(sweat, sweatCfg, t, danger);
      updateBreath(breath, breathCfg, t, 0.3 + 0.55 * danger);
      const shaken = 0.55 + 0.45 * pulse(t, T.charge, 17.9, 19.4);
      updateLeaves(leaves, leafCfg, t, shaken);
      void s;
    }
    return { root: g, update };
  }

  function buildRescue(root) {
    const tex = textures();
    const g = bundle(root, 0, 0, 0, 'fx-rescue');
    // The killing shot: flash card, powder smoke jet, spark flecks.
    const shotT = T.rescue + 1.2;
    const flash = cardPool(g, tex.flash, 1, 0xffd98a, 25, 2401, 1, 1)[0];
    const flashCfg = { t0: shotT, x: 0.92, y: 1.34, z: -0.35,
                       size: 0.72, rot: 0.4 };
    const powder = spritePool(g, tex.smoke, 30, 0xf2ead8, 23, 2402);
    const powderCfg = { t0: shotT, x: 0.92, y: 1.34, z: -0.35,
                        dx: -0.85, dy: -0.12, life: 3.6, size: 0.42 };
    const fleckEvents = [
      { t0: shotT, x: 0.92, y: 1.34, z: -0.3, col: 0xffc14d,
        sp: 1.5, up: 0.6, life: 0.42, size: 0.11, grav: 0 },
    ];
    const flecks = burstPool(g, tex.spark, fleckEvents, 16, 24, 2403);
    // Bear body thumps down; companions' boots churn the clearing.
    const dustEvents = [
      { t0: shotT + 0.28, x: 0.62, y: 0.18, z: -0.7, col: 0xd8b57e,
        sp: 1.05, up: 1.8, life: 1, size: 0.38, grav: 2.3 },
      { t0: T.rescue + 3.1, x: -0.15, y: 0.1, z: 0.25, col: 0xcbb083,
        sp: 0.55, up: 0.8, life: 0.75, size: 0.24, grav: 2.2 },
      { t0: T.rescue + 4.4, x: 0.3, y: 0.1, z: 0.1, col: 0xd8b57e,
        sp: 0.5, up: 0.75, life: 0.75, size: 0.23, grav: 2.2 },
      { t0: T.rescue + 6.2, x: 0.85, y: 0.1, z: -0.25, col: 0xcbb083,
        sp: 0.6, up: 0.85, life: 0.8, size: 0.25, grav: 2.2 },
      { t0: T.rescue + 7.3, x: 1.25, y: 0.1, z: -0.45, col: 0xd8b57e,
        sp: 0.6, up: 0.85, life: 0.8, size: 0.25, grav: 2.2 },
    ];
    const dust = burstPool(g, tex.puff, dustEvents, 18, 19, 2404);
    const grassEvents = [
      { t0: shotT + 0.3, x: 0.55, y: 0.08, z: -0.55, col: 0x63d84a,
        sp: 0.85, up: 2.8, life: 0.72, size: 0.15, grav: 3.6 },
      { t0: T.rescue + 6.25, x: 0.9, y: 0.08, z: -0.2, col: 0x54c23e,
        sp: 0.7, up: 2.4, life: 0.68, size: 0.14, grav: 3.6 },
    ];
    const grass = burstPool(g, tex.grass, grassEvents, 14, 19, 2405);
    // Breath check: Hugh's faint vapor, companion leaning close.
    const hughBreath = spritePool(g, tex.breath, 12, 0xeaf4ff, 22, 2406);
    const hughBreathCfg = { x: -0.42, y: 0.66, z: 0.18, dx: 0.45,
                            dz: 0.55, period: 3.8, size: 0.26,
                            drift: 0.34 };
    const compBreath = spritePool(g, tex.breath, 10, 0xdcecf8, 22, 2407);
    const compBreathCfg = { x: 0.05, y: 1.05, z: 0.05, dx: -0.55,
                            dz: 0.35, period: 2.4, size: 0.24,
                            drift: 0.36 };
    const leaves = spritePool(g, tex.leaf, 24, 0x86b84e, 17, 2408);
    const leafCfg = { cx: 0.1, cz: -0.9, spreadX: 2.2, spreadZ: 0.95,
                      top: 3, fall: 6.2, wind: 0.6 };
    const insects = spritePool(g, tex.insect, 10, 0x3a2c1c, 18, 2409);
    const insectCfg = { cx: 0.8, cy: 0.55, cz: -0.7,
                        spreadX: 1, spreadZ: 0.55 };
    const sweat = spritePool(g, tex.sweat, 10, 0x9fdcff, 22, 2410);
    const sweatCfg = { x: -0.46, y: 0.8, z: 0.2, period: 1.3 };
    function update(t, beat) {
      const { s } = beatLocal(t, beat, 'rescue');
      updateMuzzleFlash(flash, flashCfg, t, 1);
      updateMuzzleSmoke(powder, powderCfg, t, 0.95);
      updateSparks(flecks, fleckEvents, t, 1);
      updateBurst(dust, dustEvents, t, 0.95);
      updateGrassKick(grass, grassEvents, t, 0.95);
      const check = pulse(s, 2.6, 3.8, 5.6);
      updateBreath(hughBreath, hughBreathCfg, t, 0.45 + 0.55 * check);
      updateBreath(compBreath, compBreathCfg, t,
                   windowEnv(s, 2.2, 6.4, 0.9));
      updateLeaves(leaves, leafCfg, t, 0.75);
      updateInsects(insects, insectCfg, t, 0.4 + 0.5 * ease(4, 7, s));
      updateSweat(sweat, sweatCfg, t, 0.45 * (1 - ease(5, 8, s)));
    }
    return { root: g, update };
  }

  function buildAlone(root) {
    const tex = textures();
    const g = bundle(root, 0, 0, 0, 'fx-alone');
    // Cold breath is the loudest thing in this beat; it strengthens
    // as the day-cycle light dies toward the end of the beat.
    const breath = spritePool(g, tex.breath, 16, 0xeaf4ff, 22, 2501);
    const breathCfg = { x: -0.3, y: 0.78, z: 0.16, dx: 0.6, dz: 0.45,
                        period: 3.1, size: 0.34, drift: 0.48 };
    const leaves = spritePool(g, tex.leaf, 34, 0x9ab54e, 17, 2502);
    const leafCfg = { cx: 0, cz: -1, spreadX: 2.6, spreadZ: 1.1,
                      top: 3.2, fall: 7.2, wind: 0.95 };
    const pollen = spritePool(g, tex.pollen, 36, 0xffe9a8, 17, 2503);
    const pollenCfg = { cx: 0, cy: 1, cz: -0.6, spreadX: 2.4,
                        spreadY: 0.65, spreadZ: 0.95, size: 0.058 };
    const insects = spritePool(g, tex.insect, 11, 0x40301e, 18, 2504);
    const insectCfg = { cx: -0.7, cy: 0.7, cz: -0.5,
                        spreadX: 1.3, spreadZ: 0.65 };
    const fireflies = spritePool(g, tex.firefly, 30, 0xd8f79a, 21, 2505);
    const fireflyCfg = { cx: 0, cy: 0.75, cz: -0.9, spreadX: 2.3,
                         spreadZ: 0.9, size: 0.16 };
    const wind = spritePool(g, tex.puff, 20, 0xe2d2a8, 16, 2506);
    const windCfg = { cy: 0.42, cz: -0.6, span: 8.5, speed: 0.7,
                      size: 0.4 };
    // Small dust sighs as he shifts / tries to sit up.
    const shiftEvents = [
      { t0: T.alone + 1.1, x: -0.4, y: 0.14, z: 0.1, col: 0xd8b57e,
        sp: 0.45, up: 0.6, life: 1.6, size: 0.32, grav: 0.9 },
      { t0: T.alone + 3.4, x: -0.32, y: 0.16, z: 0.05, col: 0xcbb083,
        sp: 0.4, up: 0.55, life: 1.8, size: 0.3, grav: 0.85 },
      { t0: T.alone + 5.3, x: -0.2, y: 0.15, z: 0.0, col: 0xd8b57e,
        sp: 0.42, up: 0.58, life: 1.7, size: 0.31, grav: 0.88 },
    ];
    const shiftDust = burstPool(g, tex.puff, shiftEvents, 16, 18, 2507);
    const sweat = spritePool(g, tex.sweat, 10, 0x9fdcff, 22, 2508);
    const sweatCfg = { x: -0.34, y: 0.92, z: 0.18, period: 1.25 };
    function update(t, beat) {
      const { s, u } = beatLocal(t, beat, 'alone');
      const dark = darknessAt(t);
      updateBreath(breath, breathCfg, t, 0.55 + 0.45 * dark);
      updateLeaves(leaves, leafCfg, t, 0.9 - 0.35 * dark);
      updatePollen(pollen, pollenCfg, t, 0.8 * (1 - dark));
      updateInsects(insects, insectCfg, t, 0.75 * (1 - dark));
      updateFireflies(fireflies, fireflyCfg, t, dark);
      updateWindDust(wind, windCfg, t, 0.35 + 0.45 * u);
      updateBurst(shiftDust, shiftEvents, t, 0.85);
      updateSweat(sweat, sweatCfg, t,
                  0.55 * windowEnv(s, 0.8, 4.6, 1.1));
    }
    return { root: g, update };
  }

  function buildCrawl(root) {
    const tex = textures();
    const g = bundle(root, 0, 0, 0, 'fx-crawl');
    // Mud splatter at each hand-plant / drag heave along the crawl.
    const mudEvents = [];
    const grassEvents = [];
    for (let i = 0; i < 12; i++) {
      const t0 = T.crawl + 0.7 + i * 1.32;
      const hx = -0.95 + (i % 4) * 0.55;
      const hz = i % 2 ? 0.22 : -0.12;
      mudEvents.push({ t0, x: hx, y: 0.09, z: hz, col: 0x6b4a2a,
        sp: 0.62, up: 1.35, life: 1.15, size: 0.17, grav: 3.2 });
      grassEvents.push({ t0: t0 + 0.05, x: hx - 0.12, y: 0.07, z: hz,
        col: i % 3 ? 0x63d84a : 0x8aa844, sp: 0.7, up: 2.5,
        life: 0.7, size: 0.15, grav: 3.6 });
    }
    const mud = burstPool(g, tex.mud, mudEvents, 14, 20, 2601);
    const splatEvents = [
      { t0: T.crawl + 2.1, x: -0.5, y: 0.1, z: 0.28, col: 0x5d3f22,
        sp: 0.5, up: 1.1, life: 1.3, size: 0.22, grav: 3 },
      { t0: T.crawl + 6.8, x: 0.1, y: 0.1, z: -0.2, col: 0x6b4a2a,
        sp: 0.55, up: 1.2, life: 1.3, size: 0.23, grav: 3 },
      { t0: T.crawl + 11.4, x: 0.55, y: 0.1, z: 0.24, col: 0x5d3f22,
        sp: 0.5, up: 1.15, life: 1.3, size: 0.22, grav: 3 },
    ];
    const splats = burstPool(g, tex.splat, splatEvents, 12, 20, 2602);
    const grass = burstPool(g, tex.grass, grassEvents, 11, 19, 2603);
    // Drag trail: alternating hand smears, knee smears and a center
    // body-drag line, revealed by beat progress and then held.
    const trail = flatPool(g, tex.smear, 42, 0x5a4026, 12, 2604, 0.62, 0.3);
    for (let i = 0; i < trail.length; i++) {
      const p = trail[i];
      const laneKind = i % 3;
      p.ph = i / trail.length;
      p.x0 = mix(-1.85, 1.35, p.ph) + (hash01(i, 77) - 0.5) * 0.14;
      p.z0 = laneKind === 0 ? 0.3 : laneKind === 1 ? -0.28
        : (hash01(i, 78) - 0.5) * 0.16;
      p.sz = laneKind === 2 ? 1.25 : 0.72 + hash01(i, 79) * 0.35;
      p.lane = laneKind === 0 ? 0.7 : laneKind === 1 ? -0.7 : 0.05;
    }
    const dustEvents = [
      { t0: T.crawl + 1.4, x: -0.7, y: 0.13, z: 0.05, col: 0xd8b57e,
        sp: 0.55, up: 0.8, life: 1.1, size: 0.3, grav: 1.4 },
      { t0: T.crawl + 5.6, x: -0.1, y: 0.13, z: 0.0, col: 0xcbb083,
        sp: 0.5, up: 0.75, life: 1.1, size: 0.29, grav: 1.4 },
      { t0: T.crawl + 9.9, x: 0.45, y: 0.13, z: 0.08, col: 0xd8b57e,
        sp: 0.52, up: 0.78, life: 1.1, size: 0.3, grav: 1.4 },
      { t0: T.crawl + 14.2, x: 0.8, y: 0.13, z: -0.05, col: 0xcbb083,
        sp: 0.5, up: 0.75, life: 1.1, size: 0.29, grav: 1.4 },
    ];
    const dust = burstPool(g, tex.puff, dustEvents, 15, 18, 2605);
    const breath = spritePool(g, tex.breath, 15, 0xeaf4ff, 22, 2606);
    const breathCfg = { x: -0.25, y: 0.62, z: 0.16, dx: 0.65, dz: 0.4,
                        period: 2.2, size: 0.31, drift: 0.44 };
    const leaves = spritePool(g, tex.leaf, 32, 0xa8a84a, 17, 2607);
    const leafCfg = { cx: 0, cz: -1, spreadX: 2.6, spreadZ: 1.1,
                      top: 3.1, fall: 6.8, wind: 0.8 };
    const pollen = spritePool(g, tex.pollen, 34, 0xffe9a8, 17, 2608);
    const pollenCfg = { cx: 0, cy: 0.85, cz: -0.6, spreadX: 2.4,
                        spreadY: 0.55, spreadZ: 0.95, size: 0.056 };
    const insects = spritePool(g, tex.insect, 12, 0x40301e, 18, 2609);
    const insectCfg = { cx: 0.5, cy: 0.55, cz: -0.5,
                        spreadX: 1.5, spreadZ: 0.7 };
    const fireflies = spritePool(g, tex.firefly, 34, 0xd8f79a, 21, 2610);
    const fireflyCfg = { cx: 0, cy: 0.68, cz: -0.95, spreadX: 2.5,
                         spreadZ: 0.95, size: 0.16 };
    const sweat = spritePool(g, tex.sweat, 14, 0x9fdcff, 22, 2611);
    const sweatCfg = { x: -0.28, y: 0.76, z: 0.18, period: 0.95 };
    const painEvents = [
      { t0: T.crawl + 3.2, x: -0.05, y: 0.55, z: 0.22, col: 0xffd76a,
        sp: 0.45, up: 0.35, life: 0.5, size: 0.13, grav: 0 },
      { t0: T.crawl + 8.6, x: 0.3, y: 0.5, z: 0.2, col: 0xffb84d,
        sp: 0.45, up: 0.35, life: 0.5, size: 0.13, grav: 0 },
      { t0: T.crawl + 13.5, x: 0.62, y: 0.55, z: 0.22, col: 0xffd76a,
        sp: 0.45, up: 0.35, life: 0.5, size: 0.13, grav: 0 },
    ];
    const pain = burstPool(g, tex.spark, painEvents, 9, 23, 2612);
    function update(t, beat) {
      const { u } = beatLocal(t, beat, 'crawl');
      const dark = darknessAt(t);
      updateMud(mud, mudEvents, t, 0.95);
      updateMud(splats, splatEvents, t, 0.9);
      updateGrassKick(grass, grassEvents, t, 0.9);
      updateDragTrail(trail, u, 0.9);
      updateBurst(dust, dustEvents, t, 0.8);
      updateBreath(breath, breathCfg, t, 0.5 + 0.5 * dark);
      updateLeaves(leaves, leafCfg, t, 0.88 - 0.3 * dark);
      updatePollen(pollen, pollenCfg, t, 0.78 * (1 - dark));
      updateInsects(insects, insectCfg, t, 0.72 * (1 - dark));
      updateFireflies(fireflies, fireflyCfg, t, dark);
      updateSweat(sweat, sweatCfg, t, 0.75 * (1 - dark * 0.6));
      updateSparks(pain, painEvents, t, 0.85);
    }
    return { root: g, update };
  }

  function buildRiver(root) {
    const tex = textures();
    const g = bundle(root, 0, 0, 0, 'fx-river');
    // Rapids foam: two layers — broad patches and tight rings
    // around churn points — carried downstream at different speeds.
    const foamPatches = flatPool(g, tex.foamPatch, 34, 0xffffff, 13,
                                 2701, 0.85, 0.5);
    const foamPatchCfg = { y: 0.045, cz: -0.35, span: 9, speed: 1.05,
                           laneSpread: 1.15 };
    const foamRings = flatPool(g, tex.foamRing, 22, 0xeaf6ff, 14,
                               2702, 0.7, 0.46);
    const foamRingCfg = { y: 0.06, cz: -0.2, span: 8.2, speed: 1.35,
                          laneSpread: 0.95 };
    const splash = spritePool(g, tex.droplet, 64, 0xd8f2ff, 20, 2703);
    const splashCfg = {
      points: [
        { x: -1.15, y: 0.1, z: -0.55 }, { x: -0.35, y: 0.12, z: 0.42 },
        { x: 0.55, y: 0.1, z: -0.7 }, { x: 1.3, y: 0.12, z: 0.3 },
        { x: 0.05, y: 0.14, z: -0.15 },
      ],
      period: 0.62, size: 0.085, reach: 0.34,
    };
    const wake = flatPool(g, tex.wake, 16, 0xffffff, 14, 2704, 0.9, 0.6);
    const wakeCfg = { x: -0.55, y: 0.055, z: 0.05, period: 1.7,
                      drift: 1.9 };
    const bow = spritePool(g, tex.droplet, 42, 0xe6f6ff, 21, 2705);
    const bowCfg = { x: 0.62, y: 0.16, z: 0.05, period: 0.55,
                     size: 0.09 };
    // Mist bands stacked in depth behind the raft.
    const mist = cardPool(g, tex.mist, 9, 0xe8f2f8, 11, 2706, 3.4, 1.05);
    for (let i = 0; i < mist.length; i++) {
      mist[i].y0 = 0.42 + (i % 3) * 0.34 + hash01(i, 91) * 0.12;
      mist[i].z0 = -1.7 - (i % 3) * 0.85;
      mist[i].ph = hash01(i, 92);
    }
    const mistCfg = { span: 11, speed: 0.34 };
    const breath = spritePool(g, tex.breath, 12, 0xeaf4ff, 22, 2707);
    const breathCfg = { x: -0.05, y: 1.02, z: 0.14, dx: 0.55, dz: 0.4,
                        period: 2.5, size: 0.28, drift: 0.4 };
    const leaves = spritePool(g, tex.leaf, 22, 0x86b84e, 17, 2708);
    const leafCfg = { cx: 0.2, cz: -1.1, spreadX: 2.5, spreadZ: 0.9,
                      top: 3, fall: 6.4, wind: 1 };
    const pollen = spritePool(g, tex.pollen, 30, 0xfff0b0, 17, 2709);
    const pollenCfg = { cx: 0, cy: 1.05, cz: -0.7, spreadX: 2.4,
                        spreadY: 0.6, spreadZ: 0.9, size: 0.057 };
    // Launch splash as the raft pushes off, plus a paddle drip
    // burst mid-float.
    const launchEvents = [
      { t0: T.river + 0.55, x: 0.35, y: 0.16, z: 0.3, col: 0xd8f2ff,
        sp: 0.9, up: 1.9, life: 0.8, size: 0.15, grav: 3.4 },
      { t0: T.river + 3.6, x: -0.5, y: 0.2, z: 0.45, col: 0xe6f6ff,
        sp: 0.6, up: 1.3, life: 0.65, size: 0.12, grav: 3.4 },
    ];
    const launch = burstPool(g, tex.droplet, launchEvents, 24, 21, 2710);
    function update(t, beat) {
      const { s, u } = beatLocal(t, beat, 'river');
      const flow = 0.55 + 0.45 * ease(0.3, 1.6, s);
      updateFoam(foamPatches, foamPatchCfg, t, flow);
      updateFoam(foamRings, foamRingCfg, t, flow * 0.92);
      updateSplash(splash, splashCfg, t, 0.85 * flow);
      updateWake(wake, wakeCfg, t, ease(0.7, 1.8, s));
      updateBowSpray(bow, bowCfg, t, 0.9 * ease(0.9, 2, s));
      updateMist(mist, mistCfg, t, 0.75 + 0.25 * Math.sin(u * 9));
      updateBreath(breath, breathCfg, t, 0.5);
      updateLeaves(leaves, leafCfg, t, 0.8);
      updatePollen(pollen, pollenCfg, t, 0.7);
      updateBurst(launch, launchEvents, t, 0.95);
    }
    return { root: g, update };
  }

  function buildFort(root) {
    const tex = textures();
    const g = bundle(root, 0, 0, 0, 'fx-fort');
    // Chimney smoke from the fort roofline, background left.
    const chimney = spritePool(g, tex.smoke, 34, 0xd9d4cc, 15, 2801);
    const chimneyCfg = { x: -1.85, y: 2.35, z: -3.1, period: 5.2,
                         rise: 1.9, wind: 0.85, size: 0.52 };
    const chimney2 = spritePool(g, tex.smoke, 24, 0xcac2b8, 15, 2802);
    const chimney2Cfg = { x: 1.95, y: 2.1, z: -3.6, period: 6.4,
                          rise: 1.6, wind: 0.7, size: 0.44 };
    // Finale breath: upright at last, slow and steady.
    const breath = spritePool(g, tex.breath, 14, 0xeaf4ff, 22, 2803);
    const breathCfg = { x: -0.08, y: 1.56, z: 0.14, dx: 0.62, dz: 0.42,
                        period: 2.9, size: 0.3, drift: 0.44 };
    const compBreath = spritePool(g, tex.breath, 10, 0xdcecf8, 22, 2804);
    const compBreathCfg = { x: 0.72, y: 1.5, z: -0.15, dx: -0.5,
                            dz: 0.4, period: 2.3, size: 0.25,
                            drift: 0.36 };
    // Arrival footfall dust on the fort yard.
    const dustEvents = [];
    for (let i = 0; i < 6; i++) {
      dustEvents.push({
        t0: T.fort + 0.4 + i * 0.72, x: -0.85 + i * 0.24,
        y: 0.09, z: i % 2 ? 0.18 : -0.06, col: 0xd8b57e,
        sp: 0.5, up: 0.7, life: 0.85, size: 0.25, grav: 2.1,
      });
    }
    const dust = burstPool(g, tex.puff, dustEvents, 14, 18, 2805);
    const grassEvents = [
      { t0: T.fort + 1.2, x: -0.45, y: 0.07, z: 0.15, col: 0x63d84a,
        sp: 0.65, up: 2.2, life: 0.68, size: 0.14, grav: 3.6 },
      { t0: T.fort + 2.7, x: 0.05, y: 0.07, z: -0.05, col: 0x54c23e,
        sp: 0.65, up: 2.2, life: 0.68, size: 0.14, grav: 3.6 },
    ];
    const grass = burstPool(g, tex.grass, grassEvents, 12, 19, 2806);
    const leaves = spritePool(g, tex.leaf, 28, 0x9ab54e, 17, 2807);
    const leafCfg = { cx: 0, cz: -0.9, spreadX: 2.5, spreadZ: 1,
                      top: 3.1, fall: 6.6, wind: 0.75 };
    const pollen = spritePool(g, tex.pollen, 42, 0xfff0b0, 17, 2808);
    const pollenCfg = { cx: 0, cy: 1.15, cz: -0.5, spreadX: 2.4,
                        spreadY: 0.7, spreadZ: 0.9, size: 0.062 };
    const insects = spritePool(g, tex.insect, 10, 0x40301e, 18, 2809);
    const insectCfg = { cx: -1.1, cy: 0.75, cz: -0.6,
                        spreadX: 1.1, spreadZ: 0.6 };
    // Relief accents: soft golden sparks at the recognition beat,
    // kept subtle — a held breath released, not fireworks.
    const reliefEvents = [
      { t0: T.fort + 2.05, x: 0.35, y: 1.45, z: 0.1, col: 0xffe29a,
        sp: 0.55, up: 0.55, life: 0.9, size: 0.15, grav: 0 },
      { t0: T.fort + 3.4, x: -0.05, y: 1.6, z: 0.14, col: 0xffd76a,
        sp: 0.5, up: 0.5, life: 0.9, size: 0.14, grav: 0 },
    ];
    const relief = burstPool(g, tex.spark, reliefEvents, 12, 23, 2810);
    const sweat = spritePool(g, tex.sweat, 9, 0x9fdcff, 22, 2811);
    const sweatCfg = { x: -0.12, y: 1.68, z: 0.16, period: 1.4 };
    function update(t, beat) {
      const { s, u } = beatLocal(t, beat, 'fort');
      updateChimneySmoke(chimney, chimneyCfg, t, 0.95);
      updateChimneySmoke(chimney2, chimney2Cfg, t, 0.8);
      updateBreath(breath, breathCfg, t, 0.62);
      updateBreath(compBreath, compBreathCfg, t,
                   0.3 + 0.5 * pulse(s, 1.4, 2.6, 4.4));
      updateBurst(dust, dustEvents, t, 0.9);
      updateGrassKick(grass, grassEvents, t, 0.9);
      updateLeaves(leaves, leafCfg, t, 0.85);
      updatePollen(pollen, pollenCfg, t, 0.55 + 0.45 * u);
      updateInsects(insects, insectCfg, t, 0.65);
      updateSparks(relief, reliefEvents, t, 0.8);
      updateSweat(sweat, sweatCfg, t, 0.5 * (1 - ease(1.5, 4.5, s)));
    }
    return { root: g, update };
  }

  /* ---------- dispatch ---------- */
  const BUILDERS = {
    hook: buildHook, hunt: buildHunt, attack: buildAttack,
    rescue: buildRescue, alone: buildAlone, crawl: buildCrawl,
    river: buildRiver, fort: buildFort,
  };
  function build(root, kind) {
    if (!BUILDERS[kind]) throw new Error('unknown fx kind "' + kind + '"');
    const parent = root || new THREE.Group();
    const built = BUILDERS[kind](parent);
    built.update(T[kind], {
      id: kind, world: kind, start: T[kind],
      end: kind === 'fort' ? T.end : T[KINDS[KINDS.indexOf(kind) + 1]]
        || T.end,
      s: 0, u: 0, t: T[kind],
    });
    return built;
  }
  return { build, dayLight, dayPhase, darknessAt, KINDS, T };
})();
