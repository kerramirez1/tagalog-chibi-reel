'use strict';
/* Renderer + caption HUD + deterministic frame API.
   window.renderFrame(frame) renders the global frame at 60fps
   (time = frame/60), pure function of frame — seek-safe, chunk-safe.
   Render mode (?render) hides all UI: no watermark, no HUD baked in,
   captions only (white bold, black outline, per-world caption Y from
   the world registry). window.__sampleChecks(frame) poses the frame
   and returns projected Hugh face/hand NDC + contact error for QA. */
(() => {
  const q = new URLSearchParams(location.search);
  const W = +(q.get('width') || 1080), H = +(q.get('height') || 1920);
  const canvas = document.getElementById('stage');
  canvas.width = W; canvas.height = H;
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: q.get('aa') !== '0', preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setSize(W, H, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = q.get('shadow') !== '0';
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.autoClear = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x63c3f2);
  const camera = new THREE.PerspectiveCamera(44, W / H, 0.05, 160);
  const world = Timeline.build(scene, camera);

  // caption HUD (orthographic overlay, redrawn only on change)
  const hudScene = new THREE.Scene();
  const hudCam = new THREE.OrthographicCamera(0, 1080, 1920, 0, -10, 10);
  const capCanvas = document.createElement('canvas');
  capCanvas.width = 1080; capCanvas.height = 340;
  const capCtx = capCanvas.getContext('2d');
  const capTex = new THREE.CanvasTexture(capCanvas);
  capTex.colorSpace = THREE.SRGBColorSpace;
  const capPlane = new THREE.Mesh(new THREE.PlaneGeometry(1080, 340),
    new THREE.MeshBasicMaterial({ map: capTex, transparent: true,
      depthWrite: false, depthTest: false }));
  capPlane.renderOrder = 50;
  hudScene.add(capPlane);

  let lastCaption = null;
  function drawCaption(text, captionYFromTop) {
    // per-world caption Y (fraction of frame height from the top)
    capPlane.position.set(540, 1920 * (1 - captionYFromTop), 0);
    if (text === lastCaption) return;
    lastCaption = text;
    capCtx.clearRect(0, 0, 1080, 340);
    if (text) {
      capCtx.font = '800 66px Arial, Helvetica, sans-serif';
      capCtx.textAlign = 'center';
      capCtx.textBaseline = 'middle';
      capCtx.lineJoin = 'round';
      capCtx.shadowColor = 'rgba(0,0,0,.55)';
      capCtx.shadowBlur = 10; capCtx.shadowOffsetY = 4;
      capCtx.lineWidth = 15;
      capCtx.strokeStyle = '#0b0e1a';
      capCtx.strokeText(text, 540, 170);
      capCtx.shadowBlur = 0; capCtx.shadowOffsetY = 0;
      capCtx.fillStyle = '#ffffff';
      capCtx.fillText(text, 540, 170);
    }
    capTex.needsUpdate = true;
  }
  function drawAt(t, showText = true) {
    if (!Number.isFinite(t)) throw new Error('drawAt: non-finite time');
    const { captionY } = world.update(t);
    drawCaption(showText ? world.captionAt(t) : '', captionY);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.clearDepth();
    renderer.render(hudScene, hudCam);
  }
  window.renderFrame = frame => drawAt(frame / 60, true);
  // In-page margin/contact check (GPT checks.test.mjs, in-browser):
  // pose the frame, project Hugh's face + hands, report contact error.
  window.__sampleChecks = frame => {
    const t = frame / 60;
    const { beat } = world.update(t);
    camera.updateMatrixWorld();
    const c = world.checks();
    return {
      frame, t, beat: beat.id, world: beat.world,
      face: c.face, hands: c.hands,
      contactError: c.contactError, plant: c.plant,
      caption: world.captionAt(t),
    };
  };
  window.app = {
    drawAt, renderer, scene, camera, world,
    sample: {
      start: Timeline.SAMPLE_START, end: Timeline.SAMPLE_END,
      startFrame: Math.round(Timeline.SAMPLE_START * 60),
      endFrame: Math.round(Timeline.SAMPLE_END * 60),
    },
    ready: Promise.resolve(true),
    title: 'Hugh Glass — Full Production (v12)',
  };

  if (!q.has('render')) {
    const btn = document.getElementById('play');
    const slider = document.getElementById('scrub');
    const clock = document.getElementById('clock');
    slider.min = Timeline.FULL_START; slider.max = Timeline.FULL_END;
    slider.step = 1 / 60; slider.value = Timeline.FULL_START;
    let playing = false, anchor = 0, time = Timeline.FULL_START;
    const paint = s => {
      time = Math.max(Timeline.FULL_START,
        Math.min(Timeline.FULL_END, s));
      drawAt(time, true);
      clock.value = time.toFixed(2) + 's / frame ' + Math.round(time * 60);
      slider.value = time;
    };
    const tick = now => {
      if (!playing) return;
      paint(Timeline.FULL_START + (now - anchor) / 1000);
      if (time >= Timeline.FULL_END) {
        playing = false; btn.textContent = 'Play'; return;
      }
      requestAnimationFrame(tick);
    };
    btn.onclick = () => {
      if (playing) { playing = false; btn.textContent = 'Play'; return; }
      if (time >= Timeline.FULL_END - 0.01) time = Timeline.FULL_START;
      anchor = performance.now() - (time - Timeline.FULL_START) * 1000;
      playing = true; btn.textContent = 'Pause';
      requestAnimationFrame(tick);
    };
    slider.oninput = () => {
      playing = false; btn.textContent = 'Play sample'; paint(+slider.value);
    };
    paint(Timeline.FULL_START);
  } else {
    document.getElementById('ui').hidden = true;
    canvas.style.maxHeight = '100dvh';
    canvas.style.width = '100vw'; canvas.style.height = '100dvh';
    drawAt(q.has('t') ? +q.get('t') : Timeline.FULL_START, true);
  }
})();
