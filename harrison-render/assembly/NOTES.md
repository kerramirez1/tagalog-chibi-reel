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
