# VasaWarship — Audio Assets

## BGM (original, synthesized locally)
- Composed/synthesized with Python (numpy) for this video: D-major proud brass/string
  build -> uneasy minor -> triumphant launch -> near-silence breeze -> sinking dread.
  No samples, no third-party music. Royalty-free by construction.
- Mix: -4.5 dB vocal EQ dip at 2 kHz, sidechaincompress ducking under narration,
  mastered ~-14 LUFS / -1 dBTP (workflow stitch re-applies loudnorm I=-14 TP=-1).

## SFX (downloaded, Mixkit Free License)
Source: Mixkit free sound effects (https://mixkit.co/free-sound-effects/) — royalty-free,
commercial use allowed, no attribution required under the Mixkit License. Preview MP3s
downloaded 2026-12-19, trimmed/cleaned/placed with ffmpeg:
| File ID | Search category | Used for | Placement |
|---|---|---|---|
| 1678 | cannon | salute boom | 40.12s |
| 457 | crowd-cheering | genuine crowd cheer | 35.9-39.5s |
| 759 | hammer | shipwright hammering | 0.2-4.5s repeated |
| 1180 | water-splash | water pouring/sinking | 47.25s, 49.6s |
| 1153 | wind | light breeze + harbor ambience bed | 41.8s, 50.5s |
| 337 | wood-creak | hull creak/groan | 14.9/19.5/23.3/33.6/44.5s |
| 1232 | footsteps-running | sailors running test | 17.95-22.25s |
URLs: https://assets.mixkit.co/active_storage/sfx/<id>/<id>-preview.mp3

## SFX (procedural fallback layer, synthesized locally)
Quiet supporting layer only where exact downloads were impractical: cannon loading thuds,
polishing squeaks, bubble gurgles, low sinking groan, extra creak harmonics. No oscillator
beeps used as human sounds; crowd reaction is the genuine Mixkit recording above.
