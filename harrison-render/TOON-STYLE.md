# Reusable Toon Color & Visual Style

Standing style for Harrison and future story-reel builds. Goal: a vibrant,
cohesive 2D-illustrated toon look across all 3D environments, props, and FX
so they blend seamlessly with the 2D characters (Round Windows cast).
Backgrounds only until approved; no full assembly under this style pass.

## 1. Vibrant toon colour palette

- High-saturation, punchy, expressive colours with strong contrast.
  Avoid muted, muddy, or desaturated PBR tones.
- Warm, lively lighting with clean ambient bounce (warm hemisphere sky,
  warm sun). Palette adapts to time of day without losing colour pop:
  - **Dawn:** gold/apricot sky into blue, cyan-to-cobalt sea, warm cream
    cabin, teal hull, vibrant red flag/roof/life ring, amber wood.
  - **Morning rescue:** bright warm daylight, amber wood boat, vibrant
    orange stripe, cyan-cobalt sea, bold white foam.
  - **Ship interior:** warm cream/sage/teal tiles, golden wood, checker
    floor, vibrant accents, warm practical + porthole daylight.
  - **Air pocket:** amber lantern/wood against teal-cobalt water; moody
    relative to surface shots but face always readable.
  - **Seabed wreck:** bright cyan-cobalt water, rich teal wreck, warm
    torch/porthole accents, textured sand/rock/seaweed.
  - **Diver corridor:** saturated teal/emerald steel, warm orange torch
    pool against cobalt-teal darks.
- Implementation: `NeutralToneMapping` (keeps saturation; ACES dulls it),
  exposure ~1.22 surface / ~1.02 corridor / ~0.92 air pocket, plus an HSL
  saturation boost (×1.18 + 0.03) when converting world materials to toon
  in `world/stills.mjs`. Characters are never recoloured.

## 2. Crisp cel / toon shading

- Stepped cel-shading only: distinct hard-edged light, midtone, and shadow
  bands. No smooth realistic gradients on environment/props.
- Implementation: world `MeshStandardMaterial`s convert to
  `MeshToonMaterial` with a 4-step `DataTexture` gradient map
  (`[64, 132, 196, 255]`, `NearestFilter`) in `stylizeWorld()`
  (`world/stills.mjs`). Procedural texture injection from the world modules
  is preserved through the conversion.
- Shadows are hard-edged comic shadows: `PCFShadowMap`, not soft/blurred.

## 3. Consistent black ink outlines — everything included

- Uniform medium-thick black ink outlines on **all** 3D geometry and props
  **and volumetric FX**: clouds, smoke, steam, foam, splashes, bubbles.
  Line weight matches the 2D characters.
- Implementation: inverted-hull outline meshes displaced along normals,
  thickness `clamp(radius × 0.013, 0.013, 0.026)` world units, colour
  `0x14100e`, `BackSide`. Instanced meshes get instanced outlines.
- Excluded only: sky dome, light beams/god-ray shafts, glow/halo/glitter
  (light itself, not objects), tiny detail under radius 0.055 (avoids
  outline explosion), and very transparent material under opacity 0.55.
  FX that must be outlined therefore uses opacity ≥ 0.55, preferably
  near-opaque stepped alpha (see §5), and clear mesh names
  (`cloud*`, `smoke*`, `steam*`, `foam*`, `splash*`, `bubble*`).
- Characters are excluded; they already carry their own ink line.

## 4. Clean hand-painted textures

- Stylized procedural/hand-painted textures: crisp panel seams, wood
  grain, plank seams, subtle brush-stroke gradients. No flat matte
  surfaces, no noisy realistic textures.
- Weathering/wear is **subtle and cleanly aligned to edges or seams**:
  rust weeps under fittings and along plate seams/rivet lines, algae and
  salt bands hug the waterline, grime gathers at floor/wall joins.
  **Avoid messy scattered blotches** anywhere on hull, wreck, or walls.
- **No-canvas substitution (standing rule):** strict no-canvas. No
  `CanvasTexture`, no 2D canvas painting. The hand-painted look is
  procedural GLSL shader texture (noise/brush-stroke mottling, wood
  grain, seam-aligned rust/algae, speckle), vertex colours, and geometry
  seams/detail, injected via `onBeforeCompile` in `world/ship.mjs`,
  `world/interior.mjs`, `world/seabed.mjs`.

## 5. Sharp, hard-edged comic FX

- Water foam, highlights, particles, smoke, steam, splashes, bubbles, and
  god rays use crisp hard-edged comic shapes: stepped alpha cutouts and
  toon thresholds. **Zero soft blur, zero stretched noise.**
- Foam: opaque white hard blobs/crests/collars with ink outlines; shader
  foam speckle thresholded with `step`, not wide `smoothstep`.
- Smoke/steam: near-opaque flat-shaded puff clusters with hard silhouettes
  and ink outlines, not transparent soft sprites.
- Particles/plankton/bubbles: small hard shapes (low-poly spheres or
  threshold-discarded points), readable as comic dots/rings.
- God rays / torch beams: hard-edged translucent bands with stepped alpha
  edges; beams themselves carry no outline (they are light).
- Water: broad painterly cyan and deep-blue colour bands, bold comic
  white foam streaks, stylized wave crests, crisp splashes at the hull.

## Verification checklist (every style pass)

- [ ] Outlines visible on clouds, smoke/steam, foam/splashes at phone size
- [ ] Weathering clean and edge/seam/waterline-aligned; no scattered blotches
- [ ] FX hard-edged; no soft smoke puffs, blurry foam, or stretched noise
- [ ] Saturation punchy in every shot; no muddy/desaturated surfaces
- [ ] Faces readable, including air pocket and corridor mood shots
- [ ] Canvas grep zero (`CanvasTexture`, canvas creation, 2D context)
- [ ] Characters untouched; sent cast/guide source untouched

## Character placement rule (user correction, 2026-12-23)
- Exterior wide shots show hull/wreck only: no interior character visible
  through/on the hull, nobody standing, clinging, or riding on the outside
  of the ship/wreck. In real life a character inside cannot be seen when
  the camera is outside.
- A diver may swim in open water beside the wreck with a clear water gap,
  fins and torch visible, never attached to the hull; otherwise divers
  appear in corridor/interior shots only.
- Harrison appears only in interior/air-pocket shots or deliberate cutaway
  framing that makes the interior legible, never in a pure exterior shot.
- Crew on an open deck is fine; nobody outside the hull or at the exterior
  waterline.
