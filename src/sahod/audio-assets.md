# Ang Sahod na Dumadaan Lang — Audio Assets

Deliverable: `public/audio/sahod_master.mp3` — stereo 48kHz, 192kbps,
exactly 75.56s (same as narration; voice never cut).
Scratch/build scripts: `~/workspace/clipshort/sahod-audio/`
(`make_bgm.py`, `mix.py`, `bgm.wav`, `master.wav`, `raw/mixkit-*.mp3`).
Re-run: `python3 make_bgm.py && python3 mix.py 2.0 -7 0 -3.45 master.wav`,
then encode MP3 192kbps. Coordinator can nudge any placement in `mix.py`
(SFX table) and re-run.

## Narration timing
Placements synced to `src/sahod/narration-timing.json` word times (the file
landed during the build; SFX table was re-synced to actual words):
cellphone 8.22 / pumasok na pera 9.70-10.24, Renta 13.88, kuryente 14.76,
tubig 15.74, padala kay nanay 16.52, tuition 17.47, natitirang numero
23.70, mga gabing pagod 39.88-40.36, Pakinggan mo ito 44.18, may ilaw
52.10, Kasama ka rin 59.52, bukas 69.72, Tao ka rin 72.14 (final chord).

## BGM (original, synthesized locally)
Python/numpy additive synthesis, no samples. Piano-like (inharmonic partials +
hammer noise), strings-like pad (detuned, dark harmonic rolloff, vibrato),
cello-like low strings, soft bass, synthetic exponential-noise stereo reverb.
Dynamic arc, not a loop (section RMS before ducking in brackets):
- 0-15s quiet hopeful [-34.3 dBFS]: C-G-Am-F, sparse piano arpeggio + gentle
  melody, soft strings.
- 15-25s tightening [-30.9]: Am-F-C-G, denser arpeggio, strings grow.
- 25-45s night exhaustion [-34.0]: Am-F-Dm-E, sparse low piano, cello long
  notes, low strings, lone high piano notes; deliberately quieter/sparser.
- 45-55s turn [-28.6]: F-G-Am-G, arpeggio and strings swell back.
- 55-70s warm resolution [-27.6]: C-G-Am-F fuller reprise of opening melody.
- 70-72.1s settle on G; 72.14s gentle final Cmaj9 chord (piano + strings +
  cello) decaying to 75.56s under the final line.

## SFX placements (all Mixkit Free License, see CREDITS.md)
Times are start of the trimmed effect in the master. Gains sit below narration.

| Time | ID | Effect | Beat |
|---|---|---|---|
| 0.25s | 17 | morning birds, faint (4.2s) | opening hook |
| 8.84s | 951 | phone notification | "cellphone mo" pause / payday |
| 10.28s | 1993 | clinking coins | "pumasok na pera" |
| 13.92s | 1530 | paper slide (envelope) | "Renta" |
| 14.82s | 2579 | light switch click | "kuryente" |
| 15.80s | 1318 | water flow (1.7s) | "tubig" |
| 16.58s | 2354 | message pop | "padala kay nanay" |
| 17.52s | 2385 | paper crinkle | "tuition ng kapatid" |
| 19.30s | 2706 | bus pass, lowpassed, low (3.4s) | jeepney street, "wala pang isang oras" |
| 23.78s | 2003 | faint coins | "natitirang numero sa screen" |
| 25.15s | 1489 | soft whoosh, lowpassed | screen -> "Minsan, naiisip mo" |
| 39.35s | 1789 | night crickets bed (9.5s, faded) | "mga gabing pagod ka na" |
| 42.10s | 2379 | papers, faint | "wala kang mabili" |
| 43.68s | 1490 | soft whoosh, lowpassed | turn: "Pakinggan mo ito" |
| 52.05s | 2579 | light switch click | "bahay na may ilaw" |
| 52.22s | 2132 | bulb hum, faint, lowpassed (4.2s) | "ilaw dahil sayo" |
| 59.55s | 17 | birds (4.2s) | "Kasama ka rin" |
| 65.30s | 1212 | birds | "hindi pagiging makasarili" |
| 69.85s | 17 | sunrise birds tail (5.2s) | "makakapagpatuloy bukas / Tao ka rin" |

No synthesized fallback SFX. Closest matches: jeepney = "Bus passing by in a
city" lowpassed/kept low; envelope = paper slide + papers wrinkling.

## Mix / master chain
- Narration: resample 24kHz mono -> 48kHz stereo, +2.0 dB gain only
  (voice otherwise untouched), split for sidechain key.
- BGM: -4.5 dB EQ dip at 2kHz (width 1.2 octaves, inside the 1.5-2.5kHz
  vocal band), -7 dB base gain, `sidechaincompress` ducking under narration
  (threshold 0.018, ratio 6, attack 15ms, release 380ms).
- SFX: trimmed/faded/EQ'd per effect, below narration; ambiences much lower.
- Master: sum (no normalize), -3.45 dB trim, `alimiter` at 0.82, trimmed to
  exactly 75.56s, MP3 192kbps.
- Measured on the delivered MP3 with ffmpeg `loudnorm` analysis:
  **-14.02 LUFS integrated, -1.41 dBTP true peak, LRA 3.5 LU.**
  (Trim chosen so the MP3 itself
  lands on target.)

## Limitations
- BGM instruments are synthesized approximations, intentionally under the voice.
- Jeepney/envelope are closest genuine Mixkit recordings (see CREDITS.md).

## Update 2026-12-20: SFX +6dB per user request
Re-mixed `mix.py 2.0 -7 6 -3.45`; sahod_master.mp3 verified -13.76 LUFS / -1.18 dBTP, 75.56s. Keep sfx_gain +6 on any re-mix.
