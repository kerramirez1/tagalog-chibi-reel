# Motion-Critic Log — PringlesCanBurial

Pass threshold: >=17/20 AND zero P0, scored against Otis + heart-forest reference quality.

## Pass 1 (v1 proofs) — FAIL 6.0/20, multiple P0
Acting 1, Toon/Lighting 1.5, Framing 1, Grounding 0.5, Typography 2.
P0: table/desk slicing faces systemically; characters 15-20% frame height, no close-ups;
tube never held (levitates in debate/chose/placed, no hug contact hook); edge clipping
(stack/protected/family); static bodies in strips; identical family framing ~6s.
P1: aisle shelf overflow, giant disc-like bags, locked camera strips, no mechanism ECU,
synchronized crowd, truncated label "RISP/GOLDEN STAC", captions covering contact,
repeated kitchen set, no contact shadows, fake light shaft, torso eye-circles.
Fixes: characters x1.34 height, z+0.45 foreground, camera z x0.88, held tubes scaled
0.72->0.48, bags shrunk, positions pulled inward.

## Pass 2 (v3 proofs) — FAIL 9/20, multiple P0
Acting 2, Toon/Lighting 2, Framing 1, Grounding 1, Typography 3.
P0: table still slicing at chin/mouth (enlarging without depth change worsened it);
cut-off faces at edges (stack half-face, family, worked, laugh, flavor, final);
held tubes floating with no hand contact (debate/flavor/chose/placed/hook).
P1: no contact shadows, belly-eye hands, synchronized expressions, stack beat no
mechanism build, aisle overflow, duplicate tube through desk, dead headroom.
Fixes: kitchen table + desk pushed back in world (front edge behind characters);
held tubes repositioned to raised hands (debate/flavor/chose/placed), hook Frederick
moved to tube; label fonts narrowed so CRISPS/GOLDEN STACK read; contact shadows
enabled in chr helper; laugh crowd + family + worked crowd pulled inward; stack
Frederick smaller/inward, camera orbit gentler; laugh Frederick animated shrug->point.

## Pass 3 (v5 proofs) — pending

## Pass 3 (v5 proofs) — FAIL 11/20
Acting 2, Toon 2, Framing 2, Grounding 1, Typography 3.
Table slicing resolved; label readable. P0: held tubes floating over faces, no grip;
placed tube piercing daughter face; edge clipping; dark trapezoid mouth artifact.
Fixes: tubes to empirical hand positions beside bodies + shrunk, blob contact shadows
under every character, family inward, laugh expression softened.

## Pass 4 (v7 proofs) — FAIL 12/20 — STOP, DO NOT PUSH
Acting 2, Toon 3, Framing 2, Grounding 2, Typography 3.
P0: (1) no gripping hand on any held tube (debate/flavor/chose/placed) — rig has no
visible grip pose; (2) cut-off faces on push-ins (worldwide, ashes, joking, walgreens,
chose, final); (3) floating tube over face in chose/flavor.
P1: trapezoid mouth on one crowd variant (laugh+worked), stack lid clipped, synchronized
crowd, inconsistent blob shadows, walgreens beat shows aisle not journey, target-circle
idle hands.
Root causes are rig-level: grip hands, mouth mesh on one variant, camera safe margins.
Score progression 6 -> 9 -> 11 -> 12. Per strict loop: report, do not render.

## Rig-fix round Pass 1 (v8 proofs) — FAIL 12.5/20, multiple P0
Acting 2, Toon 3, Framing 2.5, Grounding 1.5, Typography 3.5.
Improved: faces inside margins, mouth artifact gone, textured sets, crowd unsync, hook finger contact.
P0: held tubes not readable in hand debate/flavor/chose (too small, blend into shelf, fingers invisible at size); placed tube floats on torso no fingers; static Frederick stack->protected ~4.5s; bowl/table slicing crowd heads worked/laugh; grip/chose strips near-static.
P1: third character merged behind daughter in grip strip; stack not ECU, chips clip tube, label CRI; target-circle idle hands still; aisle overflow edges; kitchen repeated; dead headroom; tube clipped right edge in tube shot; walgreens mid-frame cemetery.
Fixes next: bigger held tubes + closer debate/chose framing, animated acting amplitude, remove bowl from crowd, stack ECU + chip build, framing variety.

## Rig-fix Pass 2 (v9) — FAIL 14/20, 2 P0
Acting 3, Toon 2.5, Framing 3, Grounding 2, Typography 3.
P0: desk plane slices faces tube/proudOld; held-prop hands detached white slabs (grip/chose/worked/placed) no thumb/arm connection, cover label/torso.
P1: static supermarket expression, stack/laugh crop feet, desk tube clipped right + floor tube confusion, crowd heads merge, caption on torso stack/laugh, hand color inconsistent white/black.

## Rig-fix Pass 3 (v10) — FAIL 16/20, 3 P0
Acting 3, Toon 3, Framing 3, Grounding 3, Typography 4.
P0: placed f1816 detached white finger-stacks, body hidden behind tombstone; crowd cut-off/hidden faces f725/f808; kitchen table slices face f414.
P1: floating bag f234, lamp arm into head f511/f986, chose can clipped left f1690, chip clips can wall f595, extra hands crowd, worldwide can clipped f901.

## Rig-fix Pass 4 (v11) — PASS 17/20, zero P0
Acting 3, Toon 3, Framing 3, Grounding 4, Typography 4. All v10 P0s fixed (placed grip/body, crowd faces, table slice). P2: oversized grip hands, transient can-over-face chose raise, table tangent chin, stack point loop. Cleared for cloud render.
Score progression rig-fix: 12.5 -> 14 -> 16 -> 17.
