'use strict';
/* Timeline — shot board + captions as data (full production).
   Board rows are [startSec, world, id, cameraNote, actionNote]; each
   shot ends where the next begins. Captions come from CaptionsData
   (generated from captions.json, 75 groups <=3 words, timed from the
   recorded voiceover). Everything is a pure function of global
   time/frame — seek-safe, chunk-safe. World-per-place isolation:
   only the beat's world root is visible; scene background/fog are
   reset to daylight defaults before each pose so a world's light
   cycle can never leak into the next world on seek. */
const Timeline = (() => {
  const FULL_START_SEC = 0;
  const FULL_END_SEC = 69.329;
  const SAMPLE_START_SEC = 15.50;
  const SAMPLE_END_SEC = 23.20;
  const FPS = 60;

  const BOARD = [
    [0.00, 'hook', 'hook',
     'Slow push-in on battered Hugh, companions exit',
     'Mauled; broken leg, torn throat, ribs; left to die'],
    [11.35, 'hunt', 'hunt',
     'Tracking reframe alongside, smooth zoom',
     'August 1823, Hugh hunts the wilderness, undamaged'],
    [15.50, 'attack', 'hunt',
     'Slow dolly-in, Hugh left, treeline right',
     'Hugh walks with rifle, hears something, fear rises'],
    [16.76, 'attack', 'charge',
     'Dolly continues, gentle push-in on contact',
     'Mother grizzly charges in from the right, cubs behind her'],
    [18.25, 'attack', 'bite',
     'Hold two-shot, Hugh seated facing camera',
     'Bear bites at his shoulder, rifle drops, Hugh knocked seated'],
    [19.33, 'attack', 'claw',
     'Push-in as bear rears',
     'Hugh scrambles up, bear rears and claws, slash arcs by shoulder'],
    [20.46, 'attack', 'knockdown',
     'Soft-stop dolly, exp-decay shake on hits',
     'Knocked down again and again, seated, hands planted'],
    [23.20, 'rescue', 'rescue',
     'Reframe per beat, end wide on Hugh alone',
     'Companions kill bear, check breath, take rifle and gear, leave'],
    [31.52, 'alone', 'alone',
     'Push-in on waking, pull-back to vast landscape',
     'Wakes alone, no food, no weapon, fort 200 miles away'],
    [38.09, 'crawl', 'crawl',
     'Low tracking beside him, surface changes pass under',
     'Crawls day after day, berries, wolf meat, splint, drag, limp'],
    [54.93, 'river', 'river',
     'Pan with current, fort reveal downstream',
     'Builds raft, climbs aboard, floats to Fort Kiowa, alive'],
    [62.58, 'fort', 'fort',
     'Push-in on shock, reframe to Hugh upright, hold',
     'Companions shocked; man left for dead crawled back to life'],
  ].map(([start, world, id, camera, action]) =>
    ({ start, world, id, camera, action }));
  BOARD.forEach((shot, i) => {
    shot.end = BOARD[i + 1] ? BOARD[i + 1].start : FULL_END_SEC;
  });

  const CAPTIONS = CaptionsData.captions;

  function beatAt(t) {
    const clamped = Math.max(FULL_START_SEC,
                             Math.min(FULL_END_SEC, t));
    let shot = BOARD[0];
    for (const s of BOARD) if (clamped >= s.start) shot = s;
    return {
      ...shot, t: clamped,
      u: (clamped - shot.start) / (shot.end - shot.start),
      s: clamped - shot.start,
    };
  }
  function captionAt(t) {
    for (const [a, b, text] of CAPTIONS) {
      if (t >= a && t < b) return text;
    }
    return '';
  }

  function build(scene, camera) {
    const worlds = {};
    for (const shot of BOARD) {
      if (!worlds[shot.world]) {
        worlds[shot.world] = Worlds.build(shot.world, scene);
      }
    }
    // Polish systems wired per world (painted-canvas lock): flora
    // dressing, frame-pure FX, wildlife. Built once, updated only
    // for the visible world; windows inside each system self-hide.
    const WILDLIFE = {
      hunt: ['deer', 'birds'], alone: ['birds'],
      crawl: ['wolves', 'birds'], river: ['fish', 'beaver'],
      fort: ['horse', 'birds'],
    };
    // Lazy: building all 8 worlds' flora/fx/wildlife up front made
    // page load time out in headless render; build a world's layer
    // on its first pose instead (still frame-pure thereafter).
    const layers = {};
    function layerFor(name) {
      if (!layers[name]) {
        const world = worlds[name];
        layers[name] = {
          flora: Flora.build(world.root, name),
          fx: Fx.build(world.root, name),
          wildlife: (WILDLIFE[name] || []).map(
            kind => Wildlife.build(world.root, kind)),
        };
      }
      return layers[name];
    }
    let current = null;
    function update(globalT) {
      const beat = beatAt(globalT);
      for (const [name, world] of Object.entries(worlds)) {
        world.root.visible = name === beat.world;
      }
      // Day-cycle light for alone/crawl; daylight elsewhere, reset
      // every pose so night tint can never leak across worlds.
      const dl = Fx.dayLight(beat.t);
      scene.background = dl.bgColor;
      scene.fog = new THREE.Fog(dl.fogColor, 9.5, 31);
      current = worlds[beat.world];
      const captionY = current.pose(beat, camera);
      const layer = layerFor(beat.world);
      layer.flora.update(beat.t, beat);
      layer.fx.update(beat.t, beat);
      for (const w of layer.wildlife) w.update(beat.t);
      return { beat, captionY };
    }
    update(FULL_START_SEC);
    return {
      update, worlds,
      checks: () => current.checks(camera),
      captionAt,
    };
  }
  return {
    build, beatAt, captionAt, BOARD, CAPTIONS, FPS,
    FULL_START: FULL_START_SEC, FULL_END: FULL_END_SEC,
    SAMPLE_START: SAMPLE_START_SEC, SAMPLE_END: SAMPLE_END_SEC,
  };
})();
