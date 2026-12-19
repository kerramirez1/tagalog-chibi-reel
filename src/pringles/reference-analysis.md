# PringlesCanBurial — Reference Analysis (Otis + Heart-Forest)

Analyzed 2026-12-20 for technique only. Do NOT copy either reference's story,
script, character designs, voice, music, or assets.

## Method / honesty note

- Otis (`youtube.com/shorts/dF-Jw3yex0k`, 61.07s): read the existing guide
  `~/workspace/clipshort/ricksclips-reference-animation-style-guide.md` and
  visually inspected `reference-dFJw3yex0k/sheet1.jpg` + `sheet2.jpg`
  (1fps tiles; sheet2 overlaps sheet1's second half). Otis timestamps below
  are ±1s, reconstructed from tile order + guide.
- NEW (`youtube.com/shorts/JlaaMdSalp4`): ffprobe on the downloaded file =
  63.85s, 608×1080, 30fps AV1 + Opus stereo 48kHz, 7.7MB. Extracted 1fps
  tiles (2 sheets, 8×4, row-major = seconds 0–31 and 32–63) and viewed them;
  scene-cut detection `select='gt(scene,0.35)'`; volumedetect mean −17.3 dB,
  max −1.5 dB. Extracted 5fps consecutive strips (10 frames ≈ 2s each) at
  0.0s (hook), 17.5s (planting handoff), 45.0s (balloon reaction), 57.5s
  (bench sit) and viewed them.
- NOT inspected: I did not listen to either audio track, so narration voice,
  music, and SFX claims below are inferred from captions/beat sync and
  loudness only. No transcript was generated (no whisper available); the new
  reference's story is reconstructed from its burned-in one-word captions,
  which makes the plot reliable but exact narration wording unknown.

---

## Reference 2 (NEW): the heart-shaped forest — what it actually is

Story, from captions: a farmer named Winston planted 6,000 oaks in the
middle of his 112 acres (0:00–0:07). He was married 33 years; his wife died
suddenly at only fifty (0:08–0:14). A week(?) later, with his son's little
help, he filled the middle field with baby oaks (0:15–0:20) — thousands of
them, row after row (0:20–0:23). He left a gap in the hedge, put a bench in
the middle among daffodils (0:24–0:30). The oaks grew past him (0:32–0:35);
from the road/ground you could see nothing — a red car passes (0:36–0:37),
a cyclist peers over the stone wall (0:38–0:39), just trees from the ground
(0:40–0:41). In 2012 a hot-air balloon pilot looked down, couldn't believe
his eyes (0:42–0:47): a perfect heart (0:47–0:48), outlined in yellow, its
tip/arrow pointing straight to where the daffodils grew (0:49–0:55). Every
spring Winston walks up, sits down in the middle, in her spot (0:56–1:02).
Final beat: silent top-down aerial of the heart, no caption (1:03).

This is the emotional/slow counterpart to Otis's comedy/mechanism energy.
Same production family, opposite register — useful for Pringles because our
ending (a grave) needs exactly this gear-shift.

### Character design / acting
- Same rig family as Otis: oversized round white head (~1/3 body height),
  thick black outline, capsule torso with printed clothing (green/brown
  farmer jacket, flat cap), thin stick limbs, round hands (0:00, 0:08).
- Identity by one silhouette item each: Winston = tan flat cap; wife = red
  curly hair + red top (0:08–0:10); son = blue bowl helmet/hat + orange top
  (0:15–0:23, 0:42 balloon pilot reads as same design family); cyclist =
  dark clothes + mustache, shocked open mouth at the wall (0:38–0:39).
- Acting is smaller and sadder than Otis: slumped shoulders and flat,
  downturned mouth on the bench after the wife vanishes (0:11–0:14 — same
  bench, same framing, wife simply gone, light slightly greyer); head bowed
  fully down while planting (0:19, 0:28); hands-on-hips proud stance as
  trees pass him (0:32–0:34); grief face = wavy downturned mouth + heavy
  lids held for seconds, not a flash gag (0:58–1:02).
- Aging/time is shown by props and scale, not redesign: saplings → hedge →
  mature oak wall around the same bench (0:28 vs 0:56); Winston shrinks in
  frame as trees grow (0:34–0:35).

### Body mechanics / anticipation (from 5fps strips)
- Hook strip (0.0–1.8s): Winston starts already bent double, hands in the
  soil, cap hiding his face; holds the bend ~0.8s across "THIS FARMER
  PLANTED", then rises with a small smile exactly on "SIX" as saplings pop
  in around him and the camera pulls back/up — by "THOUSAND" he walks toward
  camera and exits bottom of frame while rows multiply behind him. Lesson:
  anticipation = a held effort pose; payoff = rise + environment reacting.
- Planting strip (17.5–19.3s): son leans in and hands over a sapling
  (both lean toward each other, arms extended), Winston takes it, then bends
  progressively deeper over ~1s (head sinks below cap line) while the son
  straightens and watches. No snap; the bend is a slow ease-in, readable
  because the other character stays still as contrast.
- Balloon strip (45.0–46.8s): pilot smiles at camera, head drops to look
  down and HOLDS ~0.8s ("LOOKED DOWN… AND"), then head snaps up, eyes go
  round, hands fly to cheeks, mouth opens on "BELIEVE" — and the balloon
  burner flares yellow in the same frames. Classic anticipation hold →
  overshoot reaction + an environmental accent (burner) on the same beat.
- Bench strip (57.5–59.3s): wide shot, Winston tiny walking up the
  daffodil path; cut to medium, he stands a beat beside the bench, sits
  slowly (knees bend, torso settles, ~0.6s), then the camera arcs behind
  him so we end on the back of his cap looking at the tree wall. The sit is
  deliberately unhurried — the pause IS the emotion.

### Camera / editing rhythm
- Scene detection (>0.35) found 21 hard cuts in 63.9s: 5.9, 7.8, 14.7,
  17.0, 21.6, 27.6, 29.1, 30.3, 31.7, 36.2, 38.2, 41.6, 44.6, 47.2, 49.9,
  54.2, 55.6, 58.0, 59.1, 60.3, 61.5. So cuts exist but are sparse early
  (long continuous moves 0–14s) and cluster at the reveal/ending. Between
  cuts the camera is almost always travelling: pull-back reveals (0:01–0:03
  rows of saplings; 0:06–0:07 cottage), slow push-ins (bench 0:08–0:14),
  lateral tracking along hedge/wall (0:25–0:27, 0:38–0:41), crane-up to
  aerial (0:41–0:48), top-down orbit over the heart (0:49–0:54).
- Reframing pace is slower than Otis: a new framing roughly every 2–4s in
  the emotional first half, tightening to ~1–1.5s around the reveal
  (0:47–0:55) and final sit. Holds are allowed when the feeling is the
  point (wife-gone bench, final aerial with no caption at all).
- Scale cheating as storytelling: extreme wide where Winston is a speck in
  112 acres (0:02–0:03), then medium two-shot on the bench (0:08); the
  heart only reads from directly above, so the camera earns the top-down
  angle by first proving ground level shows nothing (car 0:36, cyclist
  0:38, tree wall 0:40).

### Environment / texture / lighting
- Fully textured 3D countryside behind flat characters: grass with visible
  blade texture and mowing variation, rolling patchwork hills, hedgerows,
  stone cottage with slate roof and climbing roses (0:06–0:14), dry-stone
  wall, woven balloon basket, daffodil field (instanced flowers, 0:29+).
- One persistent geography reused: field → cottage bench → field → bench in
  clearing → aerial of same field. The bench is the visual anchor that
  returns three times (wife, planting plan, final sit).
- Lighting: bright warm daylight throughout, soft shadows under characters
  (contact grounding), blue sky with puffy white clouds; the grief beat
  (0:11–0:14) is subtly desaturated/greyer than the married beat — a cheap,
  effective mood shift. No night scene; emotion comes from framing, not
  darkness.
- Graphic overlays on the 3D world: yellow in-world labels ("6,000 OAKS"
  0:01, "112 ACRES" 0:06, "33 YEARS" 0:10, "2012" 0:42) and a hand-drawn
  yellow outline tracing the heart + arrow (0:49–0:54). Numbers are shown,
  not just spoken.

### Captions
- ONE word at a time, ALL CAPS, bold white sans with heavy black outline,
  centered, ~78–82% down the frame (lower than Otis's 65–75%).
- Key words/numbers turn yellow ("THOUSAND", "NOTHING", "THOUSANDS",
  "GROUND", "HEART", "ARROW") — roughly one yellow word per sentence, the
  word the picture is proving.
- Caption changes land on the spoken word; the final aerial drops captions
  entirely for the last ~1s, letting the image finish the sentence.

### Hook / punchlines / sound (inferred)
- Hook (0:00–0:03): action already in progress (digging) + an absurd number
  ("six thousand") + visual multiplication of saplings. Curiosity gap:
  why would one farmer plant 6,000 oaks in the middle of nothing?
- Mid "punchlines" are gentle: "from the ground, just trees" (car/cyclist
  see nothing), then the balloon reveal flips the meaning of everything
  planted before. The heart outline + arrow is the diagram beat.
- Ending is an emotional button, not a gag: sit in her spot, back-view,
  silent aerial. Sound not listened to; mix is loud/consistent
  (mean −17.3 dB, peak −1.5 dB) like Otis, so narration-dominant with
  music under is a safe inference, nothing more specific.

---

## Reference 1: Otis elevator (quality bar) — condensed

From guide + sheets (timestamps ±1s):
- Hook: man already standing on a high platform ordering the rope cut,
  crowd below (0:00–0:05) — danger first, explanation later. Axe-man
  hesitates, sweats, swings (0:24–0:31); platform drops inches and locks;
  Otis removes hat, bows, "gentlemen!" (0:32–0:38).
- Mechanism close-up: camera pushes past characters into the rope/hook/
  ratchet engaging tooth-by-tooth (0:39–0:46) — the explanation is a
  physical close-up, not a diagram.
- Era montage: cross-section building labeled 1857 / 1889 / 1931 / TODAY,
  skyline growing around it (0:47–0:52).
- Crowd as chorus: rows of top-hatted stickmen gasp, clutch faces, argue
  (0:19–0:23, 0:28); synchronized reaction sells scale of the stunt.
- Final gag hold: a man climbs to floor 10, face flushing redder each
  flight, collapses by the elevator doors as a fresh passenger steps out
  (0:53–1:01) — physical-comedy payoff held several seconds.
- Design: glass-dome exhibition hall, reflective wood floor, brick, green
  ironwork; flat outlined stickmen with costume-printed torsos, hats/
  mustaches as identity; huge expressions incl. red flushed-face gag.
- Camera: reframing every ~1–2s, wide geography → medium interaction →
  extreme mechanism/face close-up, mostly one persistent world, few hard
  cuts. Captions: small bold white 1–3 words, yellow key word, ~75–80%
  height, black outline.

## Side-by-side: what each reference teaches

| Aspect | Otis | Heart-forest |
|---|---|---|
| Register | Comedy + mechanism | Emotion + reveal |
| Reframe pace | ~1–2s | ~2–4s, ~1s at reveal |
| Captions | 1–3 words, sentence case | 1 word, ALL CAPS, lower |
| Crowd | Chorus of reactors | 1–2 characters, intimacy |
| Reveal device | Mechanism extreme close-up | Aerial pull-back + yellow outline |
| Time passage | Labeled era cross-section | Same bench, trees grow, wife gone |
| Ending | Gag hold (collapse) | Silent image hold (aerial) |
| Shared DNA | Flat stickmen in textured 3D set, persistent world, camera always travelling, yellow key-word captions, in-world number labels, hook = action + absurd claim in 3s, every verb animated | same |

---

## Techniques to apply to PringlesCanBurial

1. **Hook (both refs):** open mid-action on the absurd claim, no title.
   E.g. Baur already cradling an oversized can / family staring at a can on
   the funeral table while caption lands the burial wish inside 3s — the
   heart-forest "digging + 6,000" formula: effort pose held ~0.8s, then
   rise/reveal as the environment reacts (cans multiplying on a shelf,
   factory line starting). Yellow the number/keyword the picture proves.
2. **Bag-crush close-up (Otis mechanism beat):** treat the crushed-chip bag
   like the ratchet — extreme close-up, hands squeeze, chips audibly/
   visibly shatter into crumbs, Baur's face reflected/leaning in with
   gritted teeth. Anticipation hold before the crush (balloon-strip
   pattern), overshoot flinch + crumb burst on the spoken word. This is the
   problem the can solves, shown physically.
3. **Chip-stack cross-section (Otis era cross-section + heart outline):**
   cutaway can showing saddle chips stacked in a neat column vs loose chips
   rattling in a bag; use the yellow hand-drawn outline/arrow overlay to
   trace the stack and point at the air gap. If showing years (1966 design
   → today), borrow the labeled cross-section (year tags in-world, yellow)
   rather than cutting to unrelated scenes.
4. **Laughing crowd chorus (Otis):** coworkers/family as synchronized
   reactors — heads thrown back, hands on bellies, one wiping tears — when
   Baur announces the burial wish; then cut to Baur's flat, unbothered
   stare (contrast stillness, planting-strip lesson: one character still
   while others move). Chorus returns smaller/quieter at the grave.
5. **Flavor-debate comedy (Otis gag + heart-forest intimacy):** family
   debating which flavor can to bury him in — rapid 1–2s reframes between
   debaters each brandishing a different colored can (identity by can
   color, like hats in refs), escalating gestures, Baur's portrait/empty
   chair as the still center. End the debate on a held beat (one can chosen,
   everyone nods) before the tone drops.
6. **Grave punchline (heart-forest ending):** slow down hard. Long push-in
   or arc behind the family at the grave (bench-strip camera), can lowered
   in slowly (~0.6s+ settle, no snap), desaturate slightly like the
   wife-gone beat, then a final silent hold — top-down or slow pull-back
   from the grave with the can visible, captions dropped for the last ~1s.
   If a last laugh is wanted, put it BEFORE the silent hold (flavor-debate
   callback), not after; the heart-forest proves the quiet image is the
   stronger button.
7. **General craft rules carried over:** one persistent textured 3D set per
   era (factory / home / cemetery as connected geography where possible);
   flat outlined stickmen with one identity item each; every narration verb
   gets a visible beat synced to its word; camera travelling between sparse
   hard cuts; in-world yellow labels for numbers/years; captions bold white
   + black outline + one yellow keyword (pick Otis 1–3 words OR heart-forest
   1-word ALL CAPS and stay consistent — do not mix); contact shadows so
   characters sit in the set; prop discipline (fewer, larger, purposeful —
   standing correction from the Marco render: character animation primary,
   camera secondary, no overflow).

## What NOT to copy

- Either story, script, narration wording, or voice; the heart/forest,
  bench, balloon, elevator stunt, ratchet, era building, stair gag.
- Exact character designs (flat cap farmer, red-haired wife, blue-helmet
  son, top-hat Otis, axe-man), costume prints, or face sets — build Baur/
  family/crowd from our own rig with different silhouettes.
- Assets/textures/environments (cottage, exhibition hall, daffodil field),
  the yellow outline tracing a heart (outline technique yes, heart no),
  music/SFX, and any watermark/logo treatment (final: no watermark).
- Brand assets beyond fair reference: draw a generic-but-readable chip can;
  do not lift Pringles label art/logo files from the references (neither
  reference contains any) or from the web.
