'use strict';
/* Paint — painted-card toolkit (technique adapted from the GPT Alkemade
   study: paint.mjs sheet/artist/panel, rig.mjs bend/limb, actor.mjs
   blink/frameCamera). Reimplemented readably for Hugh Glass; no GPT
   story, scenes, or art. Everything here is deterministic: seeded RNG
   only, pose helpers are pure functions of time. */
const Paint = (() => {
  const INK = '#1d1825';
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const mix = (a, b, t) => a + (b - a) * t;
  // Smoothstep between a and b (slow start, soft stop) — GPT paint.mjs ease().
  function ease(a, b, t) {
    const u = clamp((t - a) / (b - a));
    return u * u * (3 - 2 * u);
  }
  // Keyframe track: keys(t, t0, v0, t1, v1, ...) piecewise smoothstep.
  // Anticipation/overshoot are baked into the values by the caller.
  function keys(t, ...pairs) {
    for (let i = 2; i < pairs.length; i += 2) {
      if (t <= pairs[i]) {
        return mix(pairs[i - 1], pairs[i + 1], ease(pairs[i - 2], pairs[i], t));
      }
    }
    return pairs[pairs.length - 1];
  }
  // Blink amount 0..1 from explicit time marks (actor.mjs blink()).
  function blink(t, ...marks) {
    let b = 0;
    for (const m of marks) b = Math.max(b, 1 - ease(0.008, 0.076, Math.abs(t - m)));
    return b;
  }
  // Seeded LCG so every scatter/texture is identical on every render.
  function random(seed) {
    let s = seed >>> 0 || 1;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

  /* Canvas sheet: texture + 2D context scaled so drawing coordinates are
     in "units" (e.g. sheet(1024, 1024, 1000) draws in a 1000x1000 space). */
  function sheet(w, h = w, units = w) {
    const el = document.createElement('canvas');
    el.width = w; el.height = h;
    const ctx = el.getContext('2d');
    ctx.scale(w / units, w / units);
    ctx.lineCap = ctx.lineJoin = 'round';
    const map = new THREE.CanvasTexture(el);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return { el, ctx, map, units, unitsH: units * h / w };
  }
  // Small Path2D drawing vocabulary over a sheet context (artist()).
  function artist(c) {
    function path(d, fill, stroke, width = 1) {
      const p = typeof d === 'string' ? new Path2D(d) : d;
      if (fill) { c.fillStyle = fill; c.fill(p); }
      if (stroke && width > 0) {
        c.lineWidth = width; c.strokeStyle = stroke; c.stroke(p);
      }
      return p;
    }
    function oval(x, y, rx, ry, fill, line, w, rot = 0) {
      const p = new Path2D();
      p.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
      return path(p, fill, line, w);
    }
    function rect(x, y, w, h, r, fill, line, l) {
      const p = new Path2D();
      p.roundRect(x, y, w, h, r);
      return path(p, fill, line, l);
    }
    function grad(g, colors) {
      colors.forEach((v, i) => Array.isArray(v)
        ? g.addColorStop(v[0], v[1])
        : g.addColorStop(i / (colors.length - 1), v));
      return g;
    }
    const linear = (a, b, x, y, ...colors) =>
      grad(c.createLinearGradient(a, b, x, y), colors);
    const radial = (x, y, r, ...colors) =>
      grad(c.createRadialGradient(x, y, 0, x, y, r), colors);
    const line = (d, s, w) => path(d, null, s, w);
    function seam(d, width = 3, s = '#ecd4a1', step = 10) {
      c.setLineDash([step, step * 0.67]);
      line(d, s, width);
      c.setLineDash([]);
    }
    function within(p, paintFn) {
      c.save(); c.clip(p); paintFn(); c.restore();
    }
    return { path, oval, rect, linear, radial, line, seam, within };
  }
  /* Flat painted card in the 3D world. alphaTest keeps edges clean;
     customDepthMaterial makes the card cast a correctly shaped shadow
     instead of a rectangle (paint.mjs panel()). Callers set renderOrder
     and depthWrite for painter's-algorithm layering. */
  function panel(map, w, h, group, x = 0, y = 0, z = 0, shadow = false) {
    const material = new THREE.MeshBasicMaterial({
      map, side: THREE.DoubleSide, transparent: true,
      alphaTest: 0.04, fog: false,
    });
    const obj = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    obj.position.set(x, y, z);
    obj.castShadow = shadow;
    if (shadow) {
      obj.customDepthMaterial = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking, map,
        alphaTest: 0.55, side: THREE.DoubleSide,
      });
    }
    group.add(obj);
    return obj;
  }
  function bundle(parent, x = 0, y = 0, z = 0, name = '') {
    const obj = new THREE.Group();
    obj.position.set(x, y, z);
    obj.name = name;
    parent.add(obj);
    return obj;
  }
  // Speckled pigment grain clipped to a path (leather/fur tooth).
  function pigment(c, p, x, y, w, h, n, seed = 232,
                   dark = 'rgba(28,11,18,.15)', light = 'rgba(255,224,185,.17)') {
    const r = random(seed);
    c.save(); c.clip(p);
    for (let i = 0; i < n; i++) {
      c.fillStyle = r() < 0.48 ? dark : light;
      c.fillRect(x + r() * w, y + r() * h, 0.5 + r() * 2, 1 + r() * 3);
    }
    c.restore();
  }
  // Short directional fur strokes clipped to a path.
  function furStrokes(c, p, x, y, w, h, n, seed, colors, len = 26, angle = 1.25) {
    const r = random(seed);
    c.save(); c.clip(p);
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a = x + r() * w, b = y + r() * h;
      const l = len * (0.5 + r());
      const th = angle + (r() - 0.5) * 0.7;
      c.strokeStyle = colors[(r() * colors.length) | 0];
      c.lineWidth = 2 + r() * 3.5;
      c.beginPath();
      c.moveTo(a, b);
      c.lineTo(a + Math.cos(th) * l, b + Math.sin(th) * l);
      c.stroke();
    }
    c.restore();
  }

  /* Two-bone IK (rig.mjs bend()): given root a, target b, total limb
     length and a pole direction, return the elbow/knee point. Pose code
     only supplies hand/foot targets + pole; joints solve themselves. */
  function bend(a, b, length, pole) {
    const d = b.clone().sub(a);
    const mid = d.clone().multiplyScalar(0.5).add(a);
    const lift = Math.sqrt(Math.max(0.0004, length * length - d.lengthSq() / 4));
    d.normalize();
    const perp = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
    return mid.addScaledVector(perp, lift);
  }
  /* Ink stick limb: two cylinders + joint sphere, repositioned per frame
     between root -> joint -> target. Opaque ink in the transparent pass
     (renderOrder 1.5, depthWrite off) so coat/hands cover the bone ends. */
  function limb(parent, radius) {
    const mat = new THREE.MeshBasicMaterial({
      color: INK, transparent: true, depthWrite: false,
    });
    const rod = new THREE.CylinderGeometry(radius, radius, 1, 14);
    const ball = new THREE.SphereGeometry(radius, 14, 10);
    const parts = [rod, ball, rod].map(geo => {
      const m = new THREE.Mesh(geo, mat);
      m.renderOrder = 1.5;
      m.castShadow = true;
      parent.add(m);
      return m;
    });
    const up = V(0, 1, 0);
    function join(part, a, b) {
      part.position.copy(a).lerp(b, 0.5);
      part.scale.set(1, Math.max(a.distanceTo(b), 0.001), 1);
      part.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
    }
    return (a, m, b) => {
      join(parts[0], a, m);
      parts[1].position.copy(m);
      join(parts[2], m, b);
    };
  }
  /* Conforming blob shadow (forest.mjs cover()): a radial-gradient plane
     whose vertices resample ground(x,z), so the shadow hugs the terrain.
     Returns move(x, z, factor) — opacity fades as the contact lifts. */
  function blobShadow(parent, ground, w, d, strength = 0.8) {
    const { ctx: c, map } = sheet(192);
    const { oval, radial } = artist(c);
    oval(96, 96, 96, 96,
      radial(96, 96, 96, 'rgba(16,34,14,.85)', 'rgba(16,34,14,.45)',
             'rgba(16,34,14,.14)', 'rgba(16,34,14,0)'));
    const geo = new THREE.PlaneGeometry(w, d, 12, 12);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      map, transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1,
    }));
    mesh.renderOrder = -1;
    parent.add(mesh);
    const pos = geo.attributes.position;
    return (x, z, factor = 1) => {
      mesh.position.set(x, 0, z);
      for (let i = 0; i < pos.count; i++) {
        pos.setY(i, ground(x + pos.getX(i), z + pos.getZ(i)) + 0.011);
      }
      pos.needsUpdate = true;
      mesh.material.opacity = strength * factor;
      mesh.visible = factor > 0.01;
    };
  }
  // Explicit camera: lookAt target + position + fov + optional bank
  // (actor.mjs frameCamera()). Narrow fov = telephoto diorama, flat
  // cards distort less.
  function frameCamera(cam, at, pos, fov = 44, bank = 0) {
    cam.position.copy(pos);
    cam.up.set(0, 1, 0);
    cam.fov = fov;
    cam.near = 0.05;
    cam.far = 160;
    cam.lookAt(at);
    if (bank) cam.rotateZ(bank);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  return {
    INK, clamp, mix, ease, keys, blink, random, V,
    sheet, artist, panel, bundle, pigment, furStrokes,
    bend, limb, blobShadow, frameCamera,
  };
})();
