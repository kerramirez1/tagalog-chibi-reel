# Reference analysis — kCjTlghXWCc (technique only)

Source: https://youtube.com/shorts/kCjTlghXWCc — downloaded 2026-12-20 to
`~/workspace/clipshort/reference-kCjTlghXWCc/ref.mp4`, frame sheets
`sheet1.jpg` / `sheet2.jpg` in the same folder (48 frames, one every ~0.22s,
timestamp-labelled). Style/technique study only: do not copy its story,
character design, set, mask device, music, or any asset. No watermark in ours.

Download note (honest): the plain yt-dlp call failed — webpage timeouts, then
"YouTube: Sign in to confirm you're not a bot." It succeeded with
`--js-runtimes node --extractor-args "youtube:player_client=android,web_embedded,tv"`
and format 95 (the best actually offered; higher formats were SABR/DRM-blocked
in this session). So the analysis copy is 720x1280, not 1080x1920. That is
plenty for technique; fine texture detail may be slightly understated.

## Measured facts

- Duration 10.75s (video stream 10.63s), 720x1280, 30fps, H.264 + AAC stereo.
- Audio: mean -16.7 dB, peak -0.9 dB; no silence gap >0.15s at -35 dB.
  Per-2s means stay -15.0 to -18.1 dB — one continuous music bed, no narration,
  no dialogue, no caption track. The story is told muted-readable.
- Hard cuts (ffmpeg scene detect; nothing above 0.3 threshold, four hits at
  0.2, each confirmed by a frame-diff spike of 23-27 vs a mean diff of 3.8):
  **2.43s, 5.23s, 7.03s, 9.03s**. That is 5 shots in 10.6s:
  2.43 / 2.80 / 1.80 / 2.00 / 1.60s — mean shot length ~2.1s.
- Frame-diff (10fps, mean abs luma change) by phase: action peaks at the
  opening (0.2s: 26.4), the door closing (1.7-1.9s: ~7.2), the reveal
  (4.0-4.4s: 4.5-7.4) and the sink to the floor (5.4-6.0s: 4.5-6.9).
  The "still" emotional holds sit at diff 0.4-1.6 — near-static, only tears,
  tiny head/body sway, and a falling tear drop move. The last 0.5s is a
  fade to black (diff climbs 7.0 -> 13.6 -> 8.7).

## What actually happens, beat by beat (timestamps from the sheets)

1. **0.00-0.22s — black, then contrast.** First frame is black; by 0.22s a
   grinning character stands in a warm orange doorway inside a dark indigo
   room. Hook = light-vs-dark contrast plus a too-big smile. No title, no text.
2. **0.22-1.34s — public self.** Door swings wider, warm light spills in a
   trapezoid across the floor, character moves right into the room, still
   grinning, eyes closed in the classic happy arcs. A phone appears in hand
   (~1.34s).
3. **1.57-2.24s — the threshold closes.** He turns back, one arm stretches to
   the door, door shuts, warm spill dies, room goes fully dark blue. The
   single lighting change does the storytelling: outside/public -> alone.
4. **2.43s CUT to medium close-up.** Door now fills the background, character
   ~2x larger. **2.47-3.36s he just holds the grin** (~0.9s, diff 0.5-0.7).
   The hold is the setup — the audience starts doubting the smile.
5. **3.59-4.26s — the reveal.** Hand rises to the cheek edge (3.59-3.81s),
   the smiling face peels away as a mask (4.03s, second face visible behind
   it), and by 4.26s the real face is worried/sad while the mask in his hand
   keeps grinning. One prop carries both emotions in the same frame.
6. **4.48-5.15s — tears.** Twin tear streams, mask lowered and rotated at his
   side, still smiling. No camera move; expression + tears only.
7. **5.23s CUT wider.** Full body small again against the door.
   **5.38-6.05s he sinks down the door to sitting**, knees up, mask set on
   the floor beside him. Body height = emotional state; the sink is slow
   (~0.7s) and continuous, not a pose swap.
8. **6.27-6.95s — sobbing.** Mouth opens, arm comes up to wipe an eye, head
   drops. The most "acted" seconds in the piece, still one locked framing.
9. **7.03s CUT to close sitting shot.** Phone in both hands, screen glow on
   the shirt, generic chat bubbles appear on the phone ~7.84s, tears keep
   running. Held to 8.96s (~1.9s) — grief plus the phone = waiting for /
   reading something that hurts. (Mask is gone in this shot — see glitches.)
10. **9.03s CUT wider, final pose.** Knees hugged to chest, eyes closed,
    phone and mask both gone, one tear falls ~9.64s, breathing-level motion
    only, fade to black 10.2-10.63s. Ends on stillness, not a punchline.

## Technique breakdown

### Character acting
- One character, oversized round white head (about 1/3 of body height in wide
  shots, dominating close-ups), flat teal shirt / navy pants, stick arms with
  dot hands, oval feet, no neck. Emotion is 100% graphic: brow angle, eye
  shape (closed arcs -> worried dots -> streaming tears), mouth shape, head
  tilt, and whole-body posture (standing tall -> sinking -> knees hugged).
- Acting beats are few but each is a full verb with a beginning and end:
  enter, close door, hold smile, peel mask, lower mask, sink, sob/wipe,
  hold phone, hug knees. Between verbs he is nearly frozen — this reference
  gets away with it because stillness *is* the emotion, but it is below our
  bar (see comparison): our holds need breathing, blink, tear, and micro-sway
  layers so no frame is literally dead.
- Foreshadowing in the design: the mask's strap lines are visible at the
  sides of the head from the first frame (clear at 0.9s). The reveal is
  planted, not invented at 4.03s. Steal the principle, not the device.

### Camera and reframing cadence
- Almost no camera movement inside shots. Shot 1 has a slight rightward
  tracking feel as he crosses; shots 2-5 are locked. All reframing is done
  by the 4 hard cuts, each changing scale decisively: wide -> medium close
  (2.43s) -> wide (5.23s) -> close (7.03s) -> wide (9.03s). The alternation
  wide/close/wide/close/wide is the rhythm: context, feeling, collapse,
  feeling, aftermath.
- Cadence: a new framing every 1.6-2.8s even in a "slow" emotional piece.
  Slowness comes from what happens *inside* the shot, not from longer shots.

### Set, texture, layers
- Flat 2D vector, not 3D: indigo vertically-striped wallpaper, brown
  panelled door, moon-and-stars window, small framed picture, dark plank
  floor in one-point perspective. Fills are flat with soft gradient shading
  on door/floor; outlines thin and dark. No grain, no photographic texture.
- Layer stack that sells depth anyway: (1) wall + window/picture, (2) door
  and its warm light rectangle, (3) light-spill trapezoid + sheen on the
  floor, (4) character, (5) dark foreground floor/vignette. The warm spill
  is a separate translucent shape — when the door closes it simply vanishes
  and the whole mood flips. One lighting state change, zero camera work.
- Palette discipline: dark blue room vs one warm orange accent vs white
  head. The eye always knows where to look. Phone glow (7.03s+) repeats the
  trick at small scale: a second, colder light source for the second half.

### Captions / text
- **None.** No captions, no title card, no watermark, no readable text
  anywhere (phone shows abstract chat bubbles only). It works because there
  is no narration and the metaphor is universal. Our sahod story has Tagalog
  narration, so we keep the style-guide captions (below) — but borrow the
  restraint: let at least the reveal and final hold play with minimal text
  competition, and keep any phone/envelope text abstract or oversized-simple.

### Pacing, hook, emotional structure
- Structure is a 5-beat arc in 10.6s: perform happiness (0-2.4s) -> doubt
  the smile (2.4-3.6s) -> reveal (3.6-5.2s) -> collapse (5.2-7.0s) ->
  quiet aftermath (7.0-10.6s). Roughly: 23% setup, 12% doubt, 15% reveal,
  17% collapse, 33% aftermath. The aftermath is the longest part — the piece
  trusts the viewer to sit in it.
- Hook lands by 0.22s with contrast + an expression that is slightly too
  much. Nothing is explained; the question "why is he smiling like that in
  the dark?" carries the first 2 seconds.
- Transitions: hard cuts on emotional state changes, one fade-out at the
  very end, one lighting transition (door closing) instead of a cut. No
  wipes, zooms-as-transitions, or effects.

## Glitches / weaknesses to avoid in our build

- **Glide walk:** legs stay straight and together while he crosses the room
  (0.45-1.34s); feet overlap into one blob. He slides, he does not step.
  Our walk needs alternating leg swings and foot plants, or keep him seated/
  standing and move the world instead.
- **Stretch arm:** the arm reaching back to the door (1.57-1.79s) elongates
  far beyond body proportion, and the turned head becomes a blank circle
  with a single line — the face simply disappears in profile.
- **Prop continuity breaks at cuts:** the mask is on the floor at 6.95s and
  gone at 7.03s; the phone vanishes between 8.96s and 9.19s. In a 10s loop
  viewers forgive it; in a narrated 45-60s story they will not. Track every
  prop across every cut.
- **Scale/position jumps:** door knob changes size and height between shots;
  window is cropped differently shot to shot; character scale jumps are
  partly the intended reframing, partly inconsistent set geometry.
- **Rigid tears:** tear streams are stiff blue ribbons with hard ends; they
  read fine at phone size but never drip, pool, or wet the shirt (two static
  droplets on the shirt at 7.17s+ are painted on).
- **Black first frame + fade ending** weaken the loop point; a Short that
  loops should end on a frame that can cut back to the opening image.
- **Dead holds:** 2.47-3.36s and 9.19-10.08s are within a hair of static
  (diff <0.7). Intentional here, but it is exactly the "stickman barely
  moved" failure the user rejected in our Marco build. Holds must breathe.

## Comparison to the Otis bar (style guide, 2026-12-19)

The Otis reference and this one are opposite poles of the same format:

| Dimension | Otis bar (guide) | This reference |
|---|---|---|
| World | Textured 3D set, glass/wood/brick, reflective floors | Flat 2D vector room, gradient fills |
| Camera | Continuous moves, reframing every 1-2s, one persistent world, rare hard cuts | Locked shots, 4 hard cuts, reframing every 1.6-2.8s by scale jump |
| Cast | Crowd as reacting chorus + hero | One character, alone |
| Acting | Verb-by-verb, mechanism close-ups, physical comedy | Few verbs, long holds, posture/expression only |
| Captions | 1-3 words, bold white, yellow key-word, ~75-80% height | None at all |
| Sound | Narration-driven, beats on spoken words | Music only, no narration |
| Payoff | Gag hold (red-faced collapse) | Stillness + fade |

What this reference does **better** than a pure Otis approach for an
emotional story: emotional clarity with almost no elements; one lighting
change as the turning point; the doubt-hold before the reveal; aftermath
given the most time; a single prop holding two emotions at once.

What we must **not** take from it, because the Otis bar and the user's
corrections still govern: flat untextured set, locked camera as default,
near-static holds, glide movement, prop disappearances, no captions under
narration. Our version should be Otis-grade craft (textured layered set,
alive character, reframing on narration phrases, captions) running this
reference's emotional *structure* at a slower cadence.

## Applying it to the sahod (breadwinner salary) story

Borrow the arc and the techniques; invent our own device. Do not use a
literal smiling mask. The sahod equivalent of "public self / private self"
is already in the material: the cheerful "okay lang ako" for family vs the
quiet arithmetic alone. Candidate planted prop (pick one, plant it in frame
one like the mask strap): the pay envelope / phone banking app that he
smiles at in company and stares at alone, or a calculator/list where the
amount keeps shrinking. The prop must be in his hand or pocket from the
first shot so the reveal is planted, not introduced.

Beat map, scaled to a ~50s narration (scale proportions, not seconds, if
the final audio differs). Reframe every narration phrase, ~2-3s — slower
than Otis's 1-2s, faster than this reference's locked holds:

1. **Hook (0-3s):** action already in progress, one strong contrast —
   e.g. bright workplace/payday light, big grin receiving the sahod,
   envelope raised like a trophy. Question planted: why does the grin look
   performed? Caption chunk on the first spoken words, lower-middle,
   1-3 words, yellow key-word per guide.
2. **Public self (~3-12s):** he acts the provider — hands money over /
   sends it via phone, waves off concern, laughs. Camera: medium shots,
   gentle push-ins following his gestures; family/other characters react
   (Otis chorus principle, kept small: 2-3 people max, no prop overflow).
   Every verb animated on its spoken word: count, hand over, tap send,
   wave, laugh. Walk cycles must step, never glide.
3. **Threshold (~12-16s):** the door-closing equivalent — one lighting
   change, not a cut: he comes home / sits alone, warm light dies to a
   single cold phone glow or bare bulb. Keep the same persistent set if
   possible and let light do the transition, as at 1.57-2.24s here.
4. **Doubt-hold (~16-20s):** medium close-up, grin held a beat too long
   after the narration turns, then it drains — brow, mouth, shoulders in
   that order. This is the 2.47-3.81s hold, but alive: breathing slows,
   blink rate drops, smile trembles once. No caption competition on the
   exact frame the smile drops if the narration allows a breath there.
5. **Reveal / arithmetic (~20-32s):** the planted prop opens — envelope
   counted bill by bill, or phone list: rent, kuryente, padala, utang —
   each deduction a visible beat (bill slides away, line crosses out,
   pile visibly shrinks). This is our mechanism close-up, Otis-style:
   extreme close on hands/envelope/phone, then back to his face for the
   reaction. Numbers abstract or oversized; no tiny readable text.
6. **Collapse (~32-40s):** posture does it, like the sink at 5.38-6.05s —
   he slides down to sit on the floor/bed edge, envelope or phone lowered,
   head in hands or eye-wipe. Slow continuous sink (~1s), knees up.
   Tear: one falling drop beats rigid streams; wet the cheek, not ribbons.
7. **Aftermath (~40-50s):** the longest-feeling beat, per this reference's
   33% aftermath. Phone glow, a message from family he answers with a
   typed "okay lang" while crying (our version of the two-emotions prop —
   the sent text smiles, he does not), then knees hugged, eyes closed,
   breathing. End on a hold that can loop or hold for comments — not a
   fade to black, and not a motivational line. Final caption chunk lands,
   then let the last 1-2s play clean under music.

Craft rules carried over from both references:
- One persistent, textured, layered set (Otis) with this reference's
  palette discipline: one warm accent vs dark room vs white head; phone
  glow as the cold second source.
- Character alive in every hold: breath, blink, sway, tear, finger tap —
  camera secondary, slower and shorter moves than Otis, following his
  gestures rather than touring the set.
- Reframing alternates wide/close on emotional state changes (context ->
  feeling), every ~2-3s, cuts or push-ins landing on narration phrases.
- Prop continuity sheet: envelope/phone position tracked across every cut;
  nothing vanishes (the 7.03s/9.03s mask-and-phone disappearances are the
  anti-pattern).
- Captions per guide: bold white, black outline, 1-3 words, yellow
  key-word, ~70-78% height, clear of face and hands; abstract text on
  phone/envelope.
- Sound: narration dominant; music bed continuous and low (this reference
  sits at mean -16.7 dB with no gaps — our mix keeps narration above a
  quieter bed); small effects on action frames only (envelope tear, bill
  count, phone tap, door/light switch).
- QA stills before render: check glide-walk, arm stretch, face-in-profile,
  prop continuity, caption overlap, and that no hold is frame-static.
