// Harrison connected world — shared measurements (Phase 5 sample backgrounds).
// One world space, vertical axis: seabed -> wreck/interiors -> surface.
// Units: character scale. Round Windows character ~2.7 units tall, feet at
// root y=0 local. +Y up, +X ship length, +Z toward camera (front/three-quarter).
export const LAYOUT = Object.freeze({
  characterHeight: 2.7,
  doorWidth: 1.5,
  doorHeight: 3.3,
  seabedY: 0,
  wreckKeelY: 0.4,
  wreckDeckY: 6.5,
  airPocketFloorY: 8,
  airPocketWaterY: 10.1,
  corridorFloorY: 14,
  bathroomFloorY: 20,
  seaY: 30,
  tugDeckY: 32.2,
  rescueDeckY: 31.4,
  shipLength: 17,
  rescueLength: 9,
  rulerX: 7.5,
  depthFeet: 100,
});

// Module zones along the vertical axis (sample stills toggle state groups;
// full assembly flies the camera between these in one continuous world).
export const ZONES = Object.freeze([
  { id: 'seabed-wreck', yMin: 0, yMax: 8, entry: 'hatch', exit: 'water-column' },
  { id: 'air-pocket', yMin: 8, yMax: 13, entry: 'jammed-door', exit: 'corridor' },
  { id: 'corridor', yMin: 14, yMax: 19, entry: 'hatch', exit: 'air-pocket-door' },
  { id: 'bathroom-galley', yMin: 20, yMax: 25, entry: 'door', exit: 'deck-hatch' },
  { id: 'surface', yMin: 30, yMax: 38, entry: 'sea', exit: 'water-column' },
]);

// Clearance checks used by world/test.mjs. Each returns {ok, detail}.
export function checkClearances(anchors) {
  const checks = [];
  const add = (name, ok, detail) => checks.push({ name, ok, detail });
  add('door fits character height', LAYOUT.doorHeight > LAYOUT.characterHeight,
    `door ${LAYOUT.doorHeight} > character ${LAYOUT.characterHeight}`);
  add('door fits character width', LAYOUT.doorWidth > 1.2,
    `door width ${LAYOUT.doorWidth} > shoulder ~1.2`);
  add('air pocket head clearance above water',
    LAYOUT.airPocketWaterY - LAYOUT.airPocketFloorY > 1.8,
    `water depth in room ${(LAYOUT.airPocketWaterY - LAYOUT.airPocketFloorY).toFixed(2)}`);
  add('zones ordered by height',
    ZONES.every((z, i) => i === 0 || z.yMin >= ZONES[i - 1].yMin),
    ZONES.map((z) => z.id).join(' < '));
  if (anchors) {
    for (const [k, v] of Object.entries(anchors)) {
      if (Array.isArray(v)) {
        add(`anchor ${k} finite`, v.every(Number.isFinite), v.join(','));
      }
    }
  }
  return checks;
}
