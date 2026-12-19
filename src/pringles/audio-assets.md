# Pringles Story — Audio Assets

Deliverable: `public/audio/pringles_master.mp3` — stereo 48kHz, 192kbps,
exactly 66.91s (same as narration; tail trimmed to length only, voice never cut).
Scratch/build scripts: `~/workspace/clipshort/pringles-audio/`
(`make_bgm.py`, `mix.py`, `bgm.wav`, `master.wav`, `raw/mixkit-*.mp3`).

## Narration timing
Phrase pauses (silencedetect -32dB/0.18s): 4.95, 6.99, 13.64, 16.82, 18.60,
23.43, 26.30, 27.90, 31.87, 34.59, 37.08, 41.35, 42.67, 44.18, 46.88,
50.39, 54.38, 56.91, 58.61, 62.07, 64.72, 65.74s. Placements were first
synced to these pauses, then re-synced to the coordinator's word-level
Captions.srt (e.g. "People laughed" 23.82s, "He was not." 43.08-44.14s,
"stopped at Walgreens" 49.10-50.40s, final line from 62.48s). Coordinator
can nudge any single placement in `mix.py` (SFX table) and re-run.

## BGM (original, synthesized locally)
Python/numpy additive synthesis, no samples. Instruments: marimba (inharmonic
partials), pizzicato strings, clarinet-ish (odd harmonics + vibrato),
piano-ish, soft detuned pad, brass-ish (triumph), brushed-noise ticks.
Dynamic arc, not a loop:
- 0-5s curiosity: sparse marimba question motif over soft pad, faint birds.
- 5-7s lift into the era (rising marimba).
- 7-11s playful 1960s: bouncy clarinet melody, pizzicato chords, walking
  bass, brush ticks (~116bpm).
- 11-14s stale sag: clarinet line droops down, texture thins.
- 14-23.7s design/build: rising marimba arpeggios, pizz pulse, clarinet motif.
- 23.8-26.5s laughed at: thin comic descending pizz plucks under real laughter.
- 26.6-34.7s triumph: brass-ish chords C-F-G-C, marimba sparkle line.
- 34.9-42.6s warm/emotional: slow piano Am-F-C-G, pad, long clarinet notes.
- 42.7-44.5s intentional near-silence around "He was not." (43.08s): one soft
  piano decay only (BGM RMS about -34 dBFS before ducking in this window).
- 44.6-50.4s somber/respectful piano + clarinet (died 2008 / Walgreens).
- 50.6-58.6s store aisle: light pizzicato alternating left/right (flavor debate).
- 58.7-62.2s warm resolve build; 62.15-62.55s near-silence before final line.
- 62.55-66.91s final warm chord, opening marimba motif reprised, gentle tail.

## SFX placements (all Mixkit Free License, see CREDITS.md)
Times are start of the trimmed effect in the master, synced to caption words.
Gains sit below the narration.

| Time | ID | Effect | Beat |
|---|---|---|---|
| 0.15s | 17 | cemetery birds, faint (4.6s, faded) | hook |
| 0.32s | 2364 | soft lid/can tap | hook |
| 8.30s | 2385+2379 | bag crinkle (layered) | chips came in bags |
| 10.08s | 2996 | bag crush/crumple | they broke |
| 11.05s | 131 | potato-chip bite/crunch | they went stale |
| 11.95s | 122 | second stale crunch | stale |
| 12.55s | 2924 | slow deflate/air release, lowpassed, quiet | half the bag was air |
| 13.55s | 2385 | weak crinkle | transition |
| 14.20s | 3194 | pencil sketching | Frederick designed |
| 15.95s | 2369 | pencil scribble | something different |
| 17.30s | 2369 | pencil, quieter | a tall tube |
| 18.20s | 2376 | short pencil writing | inside it |
| 19.85-21.16s | 1117/1124 | five chip-stack clicks, alternating | curved chips stacked |
| 22.45s | 2358 | lid pop | protected from crushing |
| 23.95s | 424 | genuine crowd laughter (2.85s, faded) | people laughed / chips in a can? |
| 26.70s | 871 | success sparkle | design worked |
| 27.95s | 2015 | winning chimes, low under triumph | became Pringles |
| 30.20s | 871 | soft sparkle | most recognizable |
| 39.95s | 1124 | gentle can tap | ashes in a Pringles can |
| 40.80s | 2427 | faint breeze/leaves (3.4s) | warm beat |
| 42.78s | 2358 | tiny pop, then near-silence | was joking / He was not. |
| 44.65s | 2427 | wind/leaves (4.6s) | In 2008 |
| 48.55s | 1626 | vehicle stopping, lowpassed, quiet | stopped at Walgreens |
| 50.45s | 1564 | car door slam, soft | arrived |
| 50.85s | 934 | store door bell | entering store |
| 50.90s | 434 | store/mall ambience bed (7.7s, very low) | snack aisle |
| 51.30s | 542 | footsteps on hard floor (4.2s, lowpassed) | aisle walk |
| 52.60/54.90/55.90s | 1124/1117 | can pickups | flavor debate |
| 57.00s | 2358 | soft lid pop | they chose original |
| 57.15s | 871 | soft sparkle | chose original |
| 59.20s | 2427 | wind/leaves (3.0s) | cemetery |
| 59.30s | 17 | cemetery birds (3.2s) | placed inside |
| 60.85s | 1916 | shovel earth thud | buried with him |
| 61.55s | 1917 | shovel earth thud | buried |
| 62.85s | 1915 | final soft earth settle, quiet | final line |
| 63.20s | 2427 | faint wind tail | resolve |
| 63.30s | 17 | faint birds tail | resolve |

No synthesized fallback SFX were needed. Closest-match notes: bag crinkle is
paper crinkle/wrinkling layered and highpassed (Mixkit has no plastic-bag
crinkle in its free set); vehicle stop is "Stopping truck" lowpassed and kept
quiet so it reads as a car pulling in; aisle footsteps are heels on pavement
lowpassed under the store ambience bed.

## Mix / master chain
- Narration: resample 24kHz mono -> 48kHz stereo, +4.5 dB gain only
  (voice otherwise untouched), split for sidechain key.
- BGM: -4.5 dB EQ dip at 2kHz (width 1.2 octaves, inside the 1.5-2.5kHz
  vocal band), -9 dB base gain, `sidechaincompress` ducking under narration
  (threshold 0.018, ratio 6, attack 15ms, release 380ms).
- SFX: trimmed/faded/EQ'd per effect, gains set so peaks sit roughly
  15-25 dB below narration peaks; ambiences much lower.
- Master: sum (no normalize), -0.25 dB trim, `alimiter` at 0.82
  (about -1.7 dBFS sample peak), trimmed to exactly 66.91s, MP3 192kbps.
- Measured on the delivered MP3 with ffmpeg `loudnorm` analysis:
  **-14.13 LUFS integrated, -1.40 dBTP true peak, LRA 2.9 LU.**
  (Pre-encode WAV measured -14.03 LUFS / -1.12 dBTP at the previous trim;
  final trim chosen so the MP3 itself lands on target. Note the render
  workflow re-applies loudnorm I=-14 TP=-1, per the Vasa lesson.)

## Limitations
- Placements follow the coordinator's Captions.srt word times; if captions
  are re-timed, nudge the matching rows in `mix.py` and BGM section times in
  `make_bgm.py`, then re-run both.
- Mixkit preview MP3s are the free downloads; a few are close matches rather
  than literal recordings (see notes above). Crowd laughter, chip crunch,
  pencil, digging, birds, and store ambience are literal recordings.
- BGM instruments are synthesized approximations (clarinet/pizz/marimba via
  additive harmonics), intentionally kept under the voice.
