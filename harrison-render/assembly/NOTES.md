# Harrison assembly notes

## User rule (2026-12-23) — characters and the vehicle exterior

"dapat hindi ka nag lalagay ng mga character na sa labas ng sasakyan kase
kahit sa totong buhay hindi yan nangyayari na nakiktita ang character sa
loob kung nasa labas ang camera"

Applied throughout `main.mjs`:

- Exterior wide shots show hull/wreck only. No interior character is
  visible through or on the hull; nobody stands, clings, or rides on the
  outside of the ship/wreck.
- Harrison appears only in interior shots or the deliberate cutaway
  framing (hull-plate cutaway frame with rivets around the air-pocket
  set, same for the corridor), where the interior is legible as a cutaway.
- The 12-crew count (lines 2-3) happens on the OPEN dawn deck as a
  flashback framing, not standing on the wreck deck underwater. The
  searchlight sweep and silhouette dimming happen there; line 4 then
  brightens into the dawn reveal (deviation from blueprint order, forced
  by this rule).
- Sinking exterior (line 8) and depth-ruler exterior (line 9) carry no
  characters at all; the ruler shot keeps only the porthole glow.
- Divers swim in open water with a clear gap from the hull (descent
  line 21, ascent line 29), fins/torch visible, never attached to the
  hull; otherwise they are inside corridor/interior shots.
- Crew on the open deck is fine; nobody outside the hull or in the
  waterline exterior.

Every test frame in `test-frames/` was checked for this defect.

## Contract

- `index.html` 1080x1920, importmap `three` -> `../vendor/three.module.js`,
  loads `./main.mjs`. DOM `#caption` (1-3 words, bold white, thick black
  outline, lower third) and `#fade` (line-19 dissolve only).
- `main.mjs` exposes `window.__ready = true` after the first render and
  `window.__setTime(tSeconds)`: deterministic, frame-pure (all state is a
  function of t; visibility/materials/transforms reset every call),
  renders one frame, updates the caption from
  `../assembly-data/captions.mjs` (`CAPTIONS`), imported defensively so
  an empty/missing file cannot break the timeline. `?t=` sets the
  initial frame.
- Strict no canvas art: WebGL surface + DOM caption/fade only. In-world
  numbers are seven-segment geometry (`props.mjs`).
- Toon look reuses `world/stills.mjs` `stylizeWorld()`: 4-step cel
  gradient, HSL saturation boost, inverted-hull ink outlines including
  FX (bubbles, breath fog, foam), excluding sky/beams/glow and the cast
  (which carries its own ink line). Hand props are attached after
  stylizing so they keep outlines.

## Mechanism state

- `airLevel` drives pocket water height (named water/foam meshes),
  gauge marker, Harrison's seated height/breath rate, bubble-leak rate.
- Bottle fill level full -> 0.82 (sip) -> 0.68 (day 1) -> ~0.3 (day 2+),
  cap twists during the sip beat.
- Day flip tiles (ARAW 1/2) in the pocket; all three flip past during
  the ascent. Crew counter flips to 12; recovered counter 1-2-3-4;
  depth readout counts 0->100 then 100->0 on ascent, with TALAMPAKAN
  unit tile (segmented letter geometry).
- Grip state: hand rests on door post (24), diver holds it (26),
  fingers squeeze back via grip blend (27), held through rescue (28).

## Known shortfalls

- Cast has 10 rigs; the 12-crew row repeats two rigs at different
  scale, separated in the row.
- Interiors are front-facing relief sets; the hook pull-back ends on
  the cutaway room with the wreck below rather than a true through-hull
  camera move.
- Line 4 is a dawn brighten/reveal from the deck count instead of a
  rise through the water column (consequence of the exterior rule).
- Sound/Foley is out of scope here (render harness owns audio).

## Grain (user: "add more grain", 2026-12-23)

Reusable setting: crisp animated film grain as a camera-locked shader
overlay plane in `main.mjs` (`grainMat`, amount 0.17, 2px cells plus a
fine 1px layer, black/white hash). Seed is `floor(t * 60)`, a pure
function of t, so `__setTime` stays deterministic. No canvas art, no
soft blur. The DOM caption layer sits above the WebGL surface, so
captions stay clean; faces keep full detail under the grain. Toon
outlines/saturation unchanged. Tune via `uAmount` only.

## Framing rules verified on test frames

- No cropped/hidden faces in any beat; faces inside safe margins
  (hook macro, bottle macro, hand/grip, rescue checked specifically).
- Props never cover the face: newspaper lowered below the chin,
  blanket below the chin, breath fog small and below the mouth line,
  slate beside the diver's wrist facing camera.
- In-world text readable, not mirrored, not cropped: TALAMPAKAN unit
  tile, seven-segment counters (off-segments hidden so digits read
  clean), ruler digits, day tiles. Bottle label is a plain band.

## Render speed (2026-12-23, SwiftShader, 1080x1920)

Final render is GitHub Actions, 20 parallel chunks (~101 frames each),
so per-frame cost is a wall-clock budget per chunk, not a local block.
Measured quiet-VM baseline: 15.4s/frame (900-904), 14.5 (300-304),
10.6 (540-544); `__setTime` itself is ~80ms — raster/composite/JPEG
dominates. Frame 900 stats: 1553 draw calls, 285k triangles, 1828
visible meshes (3496 ink outlines scene-wide).

Production defaults now: AA on (aa=0 saves ~20% but steps diagonal
rigging; switch exists via `?aa=0`), shadow map 1024 (pixel-equal to
2048 at this ortho span, mean abs diff 0.24), spotlights invisible
except in beats that use them (identical pixels when off), tiny
meshes (radius < 0.08) dropped from the shadow pass, stencil off.
Rejected: outline removal / higher outline threshold (ink is the
look; threshold 0.16 only cut 86 calls), cheaper grain hash (weakens
grain), toDataURL capture (loses DOM caption, no gain),
optimizeForSpeed screenshot (identical bytes, no gain), JPEG q85
(grain detail). Estimated chunk wall time at ~11-12s/frame: ~20 min.

## Defect rule: objects must belong to the place (user, 2026-12-23)
"dapat sa defects kasama diyan ang mga object na hindi naaayun sa lugar" —
misplaced objects are defects. Every prop/set dressing must belong to that
location and story beat (deck, bathroom/CR, galley, air pocket, corridor,
seabed, rescue boat). Example spotted by user at t13: stove/kettle/pot/food
crate inside the CR — cooking props belong in the galley only; CR contains
bathroom objects only (sink, mirror, toiletries, pipes, tiles). QA every
proof frame for this category, log by timecode, fix, re-render affected.

## Proof-frame defect fixes (run 51292582232, 2026-12-23)

Verified on local test frames (`assembly/test-frames/fix-t*.png`,
`fix-sheetD/E/F.jpg`) at the affected timecodes unless noted.

- 3.0-3.3 grey blank / 11.4 hull closeup / 20.4 tiny frame / 38.4-38.7
  white dissolve / 42.9, 45.3, 47.4, 50.2, 60.6, 63.0 transition frames:
  hard cuts (0.01s camera keys) at every scene switch; dissolve is now a
  brief 0.5-opacity foam flash with the rescue boat visible throughout.
- 3.6-6.9 crew count: row moved to the deck walkway in front of the cabin
  (was hidden behind it), camera wide enough for all 12 faces, counter
  sign pole-mounted on the cabin roof instead of floating/following camera.
- 11.7-15.9 CR cooking props (user: "kahit nasa cr merong lutuan"):
  galley counter, stove rings, pot+steam, kettle, chopping board/knife/
  vegetables, jars, hanging utensils and produce crate REMOVED from
  `world/interior.mjs`. CR now bathroom only: toilet, sink, mirror,
  toiletries, pipes, tiles, towels, laundry basket, plunger, toilet
  brush, step stool, bucket/mop. Cooking props remain only in the deck
  cook beat (soup pot/ladle/pot lid, t>8.9).
- 13.8-15.9 Harrison disappearing in tilt/flood: removing the foreground
  counter unblocks him; camera reframed on him; grab rail now rolls with
  the room (pivotized). Face readable gripping through the flood.
- 16.8-17.7 duplicate ship: seabed wreck/floor/ruler hidden while the
  dawn ship sinks; wreck swaps in only on landing (sink>0.94). One ship.
- 18.0-20.1 depth readout dark/TALAMPAKAN tiny: readout+unit tile moved
  toward camera out of the fog, enlarged, digit emissive raised.
  Ruler labels fixed in `world/seabed.mjs`: depth increases DOWNWARD
  (0 at buoy, 100 at seabed; was inverted), labels left of the tape so
  they stay in frame and read left-to-right (descent/ascent too).
- 22.8, 27.9, 31.2, 52.2 face cropped; 26.7-27.6 pan to empty crates:
  camera keys reframed (look/pos/z) so Harrison's face stays in safe
  margins; crates beat keeps Harrison in frame with crates at right.
- 28.2-29.7 Madilim/Malamig bright+smiling: exposure/face-fill dip in
  the dark beat, frown+surprise up, visible shiver (x+y jitter) when cold.
- 33-35.7 day tiles: single wall-mounted tile for the current day only
  (ARAW 1 then 2), upper-left; built-in "017" counter removed from the
  air pocket. NOTE: tile not clearly visible in t33.5 test frame; moved
  forward (z-1.12, scale 0.62) after that frame, unverified at wrap-up.
- 47.7-50.1 corridor: life ring, table+stool and crate fruit removed
  (misplaced); diver raised to swim clear above the fallen locker, fins
  clear, torch beam opacity up. Bunks/lockers/hatch/extinguisher stay.
- 50.4-51.9 hand-in-dark + 54.6-58.5 grip: stacked supply crate moved
  to back-right (was blocking centre), door post shifted right, gloom +
  torch pool on the hand, hands aligned to centre meet point, explicit
  hand/clasp prop (black-circle hand, diver palm+fingers, squeeze pulse)
  at the meet point, slate shrunk to 0.4 and moved beside the diver
  (was giant "5" blocking). Hand/clasp prop added after last test frame;
  syntax-checked, not frame-verified at wrap-up (user ordered GitHub now).
- 60.9-63.0 ascent: surface sky/sea no longer shown underwater (black
  band gone), sand/wreck hidden above y14.5 (descent y15), depth readout
  in frame, day tiles pass one at a time in the foreground.
- 63.3-66.9 rescue: blanket rebuilt as shoulder drape (yoke below chin,
  angled front halves, side/back panels, folds, hem+fringe; no cone),
  bottle enlarged beside him at the bench front, group pulled inward and
  final camera widened so side faces stay in frame.
- Also removed: buoy ball in air pocket (misplaced). Crate stacks in the
  air pocket kept as storage per coordinator note.

Remaining shortfalls at wrap-up: day tile visibility and hand/clasp prop
not frame-verified (edits landed after their test frames); blanket front
still fairly rectangular; crew counter digits small at wide framing;
52.2 diver still enters from frame edge during the reaction move.
