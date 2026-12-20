# Sahod — motion-critic log

## Pass 1 (v1 proofs: sheet-v1 + strips) — FAIL 10/20
Scores: Acting 2 · Toon 2 · Framing 2 · Grounding 1 · Typography 3

### P0
1. Floating props, no visible grip: envelope f432–566, phone f242/318, cup/card/wallet float.
   Every held prop must be parented to a hand grip (fingers front, thumb behind, follows hand):
   envelope, phone, wallet, coin, cup, card. Use engine heldProp/gripHand properly (cf. Pringles);
   if grip is not rendering, diagnose the rig cause.
   - Diagnosis (fix pass 2): the engine GripFingers wrap an imaginary vertical cylinder of
     `gripRadius`; Pringles passes gripRadius ≈ tube radius (0.147) so fingers span the prop.
     Sahod passed 0.045–0.085 for wide flat props (envelope 0.40 wide, phone 0.21×0.42), so the
     finger stack shrank to a few px at the prop centre and the prop read as floating. Also
     `marites` palette ignores `hairGrey`, so Nanay's grey hair never rendered.
2. Hero frozen in worried pose through 4.5s of expenses. Animate per sub-beat:
   extend envelope → recipient takes with two hands → hero recoil/shoulder drop. Envelope leaves
   with the recipient, never persists into tuition, never covers Nanay's face.
3. Character overlap/pop: f484 landlord+kapatid stacked, Nanay edge-sliced f566. Clean
   entrances/exits or cuts; faces inside margins.
4. Final hold static, no hand-on-chest. Hand on chest, breathing/blink/head micro-motion,
   family secondary motion unsynced, roof apex in frame.

### P1
5. Lighting arc: shots 9, 10, 15 need a real dark grade (dim ambient, phone-glow key, bulb off);
   shot 17 light return must be a visible change.
6. Reframe: crop dead floor band; hook true ECU on hands/coins; close-ups for doubt-hold,
   jar release (hand over jar mouth), final; vary scale. Edge clipping: clock/pictures at top,
   roof, store sliver in ATM shot (remove). Scale jumps at cuts 416/1325 matched or motivated.
7. Missing verbs: family seated eating with food/steam (18), mirror + empty chair (21),
   coffee sip to mouth (25), ATM crack + smaller card (26), bag strap slides off shoulder (15),
   hug faces not overlapping.
8. Cast: Nanay grey hair; landlord distinct face/hair.
9. Captions synced to shot boundaries, complete phrases, no orphan fragments (rechunk, verbatim).
10. Coin halos shrink, coins off faces; kapatid/hero scale consistency.
- Also: default palms-forward pose reused in shots 13, 18, 21, 22, 24, 27 — vary acting per verb.

## Fix pass 2 (v2 proofs)
See sheet-v2 + strips v2 in ~/workspace/clipshort/sahod-qa/. Fixes applied per item above;
remaining weaknesses recorded in the pass-2 report / next critic pass.

### Pass 2 fixes applied (verified on sheet-v2/strips v2, self-inspected)
- Grip radius matched to prop width (phone .092, envelope .095/take .10, wallet .09,
  cup .10, card .08, coin .075, parcels both-hands); fingers front, thumb behind.
- Expenses: extend -> two-hand take -> recoil/shoulder drop -> recipient exits with
  envelope; bulb dim until kuryente, faucet on tubig; hero points bulb then faucet.
- Dark grade overlay shots 9/10/15 (bulb off, phone/moon glow key); shot 17 grade
  lifts + bulb returns. Hook ECU, doubt/jar close-ups, closer reframing throughout.
- Seated family eating (food/steam/tablecloth), mirror + empty chair, sip to mouth,
  ATM crack + smaller card + store sliver removed, bag strap slide, hug faces clear.
- Nanay grey hair (engine marites palette now honours hairGrey), landlord = tatay
  archetype + mustache. Captions rechunked to complete phrases, verbatim-verified.
- Coin halos shrunk, coin columns clear of faces, cast scale fixed 1.68/1.5/1.32.
Remaining weaknesses for pass 3: grip fingers still long on phone/envelope (engine
cylinder-wrap on flat props); family-table front slab plain, steam faint; ATM crack
subtle behind hero; exits briefly cross frame edge (walking exit, ~0.5s).

## Pass 2 (v2 proofs) — FAIL 12/20
Scores: Acting 2 · Toon 2 · Framing 3 · Grounding 2 · Typography 3
P0: (1) hook f38 doubled mouth ring + hand sliced behind coin + lamp disc on
head; (2) phone fingers splay across screen f242/318/714/797; (3) envelope
handoff pop f423–429 (palm flat, teleport to chest); (4) cast teleport in
expenses f444–512; (5) bag f1213 clips torso, strap slices.
P1: final static; edge slicing lahat/mahal/hook; family-table torsos sliced;
hero face static through expenses; cast faces identical; light transitions
abrupt; bokeh bubbles; roof apex bowtie; vertical torso seam; classroom
board text clipped; caption fragments / final caption ends early.

## User requirements (binding, 2026-12-20)
- "yung mga daliri is gawin mo lang bilog" → superseded same day by:
- "yung bilog lang sana ang buong kamao" — the WHOLE fist/hand is ONE simple
  circle (classic stickman ball hand), no fingertips/bumps/fingers at all.
  Applied engine-level: GripFingers = one ball overlapping the prop edge
  (all held props, incl. Pringles tube), drawCartoonHand = one circle for
  every free-hand style. Sample: sahod-qa/sample-round-fist.jpg.
- Audio: sahod_master.mp3 re-mixed by parent with sfx_gain +6dB
  (mix.py 2.0 -7 6 -3.45), -13.76 LUFS / -1.18 dBTP, 75.56s. Do not
  overwrite; any re-mix keeps sfx +6.

## Fix pass 3 (v3 proofs)
- Hook: HOOK_FACE (no teeth/tongue bands = no mouth ring), hands/coins
  pulled inside margins, bulb moved left+raised in the room set and dimmed
  in hook so no lamp disc sits on the head.
- Phone/envelope/wallet/card/coin: edge grip (engine gripFingerOffsetX /
  gripReach / gripThumbBehind, additive) + one-circle ball fist on the edge;
  screen and envelope label readable.
- Envelope handoff = continuous transfer (all three): recipient walks in,
  hands contact the envelope at the hero's extension point, gripOffset
  eases it to the recipient's chest over ~0.6s while the hero releases and
  recoils; recipient walks out with it. Dense strip 2f spacing.
- Expenses cast walks in/out (landlord, Nanay, kapatid), camera pans with
  entrances/exits; positions consistent per sub-beat, no pop under caption.
- Bag smaller, beside the body; strap recomputed shoulder→bag-top every
  frame, slides down the arm, bag drops to the floor.
- Final animated: unsynced breathing/blink (seed/phase), hero head turns +
  pupil glances, hand-to-chest staggered (hero→Nanay→kapatid), sibling wave
  bursts, Nanay nod pulses. Dense final strip shows change.
- lahat/mahal cast pulled in + camera back; family table: front slab
  lowered to a cloth hem, cast seated higher, torsos visible.
- Hero counting face through expenses: wary→wince (kuryente)→disappointed
  (tubig)→nervous (padala)→wince (tuition), pupils glance at each recipient.
- Cast face variants: Nanay soft half-lids/kind brows/small mouth, kapatid
  big eyes/high brows, landlord heavy lids/flat brows over mustache.
- Light transitions gradual: grade ramps (staring, gabing pagod, walang
  mabili, bahay ilaw, makakapagpatuloy dusk→day, tao ka rin sunrise) +
  scene background colours interpolated in SahodWorld.
- Bokeh removed: Dust motes deleted, halo discs shrunk/dimmed, RisingGlow
  reduced to tiny motes.
- Roof apex bowtie fixed (slabs meet at ridge, no crossing); torso seam
  fixed in engine (cel shadow is now a gradient, all archetypes);
  classroom board text clean/readable and inside frame.
- Captions: fragments merged into complete phrases; final caption runs to
  75.57s (end of composition).
- Round fist APPROVED by user, one change: "okay na pero gawin mo lang itim"
  — circle hands are BLACK (#181527), grip + free, with a subtle pale rim
  so they read on dark scenes. Fill stays black.
- Black circle hand must NOT penetrate held objects: tangent contact on the
  prop edge, correct z-order (in front of near edge only), checked on every
  held prop (phone, envelope, wallet, coin, cup, card, jar hover) in dense
  grip strips across the full hold incl. movement. Penetration = P0.

## Pass 3 (v3 proofs) — FAIL 12/20
User req verified pass: one black circle fist, reads on dark. FAIL: tangent/no-penetration.
P0: (1) Envelope vanishes f427->429-433 gone->435 back. Handoff continuity:
envelope visible EVERY frame, smooth path giver->recipient. (2) Recipient fists
detached stamped on envelope face, no arms (f438/522) — recipient arms must
connect shoulder->ball fist tangent at envelope SIDE edges (not face), balls
outside envelope silhouette touching edge. Giver fist gap f438: tangent contact
until release frame. (3) Card f2139 no hand — ball fist tangent card edge, arm
connected. (4) PADALA vanish during hug f512-518 — keep envelope visible (Nanay
holds at side during hug or sets on table visibly). (5) SAHOD pop-in f1056-1059
— raise/pull-out motion.
P1: phone/cup/jar shift fist outward to true tangent (no overlap); coin gripped
frame + no coin over eye f530; child edge slice entry f522/540 pull in;
expenses cast swaps smooth walk/pan; table slicing familyTable/gabingPagod
(raise characters/lower table/show legs connected); bag readable not blob;
light ramps smooth continuous (sky/store); final more acted (step forward, look
at family, sunrise gesture); remove remaining bokeh.

### Pass 3 root-cause diagnosis (fix pass 4)
- `chr()` declared `gripBallSpread` in opts but NEVER passed it to
  StickmanCharacter, so two-hand balls fell back to `radius*1.02` (~0.06 from
  prop centre) = stamped on the envelope face. Envelope half-width is 0.189.
- Ball was displaced from the IK hand end by gripOffset+gripFingerOffsetX
  (up to 0.22 world, card) while the wrist bridge was a fixed ~0.13 stub in a
  fixed direction: arm ended at the hand target, ball floated at the prop.
- Recipient take offset (-0.42) stacked on takeReach+flip anchor put the
  envelope behind the hero plane at swap (vanish f429-433), then settle
  dragged it back into view. Swap positions never matched giver vs recipient.
- Tangent math was eyeballed: phone ball 0.132 vs true tangent 0.154,
  envelope giver -0.224 vs -0.245, parcel spread 0.17 vs 0.189, wallet
  -0.137 vs -0.148, cup 0.135 vs handle tangent 0.218, card +0.192 vs
  left-edge -0.164 (wrong side for flip -1, hence detached).
Fix: ball = IK hand end by construction (pose hand targets AT the tangent
point, gripOffset = prop centre - ball), ball radius matched to canvas fist
(23px), spread passed through, handoff staging solved so giver/recipient
prop centres coincide at swap, wrist bridge drawn ball->actual wrist.

## USER OVERRIDE (2026-12-20) — render NOW, accepts 12/20 state
User ordered render immediately, accepting the pass-3 12/20 state. Fix pass 4
work stopped mid-loop: NO v4 proofs inspected, NO motion-critic pass 4, no
commit/push/render by the fix agent — coordinator ships. Pass-4 changes below
are IN THE TREE (tsc-clean at stop) but UNVERIFIED visually:
- Engine: gripBallRadius (ball = canvas fist size) + wrist bridge to real IK
  hand end (legacy Pringles path unchanged when gripBallRadius omitted).
- chr() now passes gripBallSpread (root cause of face-stamped fists).
- Ball = IK hand end by construction; exact tangent offsets phone/envelope/
  parcel/wallet(bottom)/coin(left)/cup(handle)/card(left, flip -1).
- Handoffs restaged so giver/recipient prop centres coincide at swap
  (RENTA/PADALA/SAHOD), recipients walk door<->hero in frame, kapatid in
  frame from expenses2 start, SAHOD visible low at side then raised,
  Nanay clutches SAHOD envelope at waist through the hug.
- Continuous grade + world light/bulb/food/sun tracks; sky crossfades;
  store glow ramp; bokeh removed (RisingGlow/halo discs/trails, steam wisps).
- Readable BagProp backpack; family table raised + legs down + cloth hem;
  gabingPagod foreground path; acted final (step forward, look at family,
  sunrise arm raise, camera push-in).
