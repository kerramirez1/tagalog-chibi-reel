// Pringles hook — 15s CSS/SVG test scene timing.
// Word times aligned from src/pringles/narration-timing.json (voiceover
// Generated_Audio_December_19__2026_-_11_53PM.wav). Narration runs to
// "air." (ends 13.52s); the next sentence ("So Fredric designed…", 14.0s)
// is cut from the test master, and BGM/visual hold to 15.0s.
// Audio: public/audio/pringles_css_test_master.mp3 (exactly 15.0s).

import type { CaptionChunk } from '../engine/AnimatedCaption';

export const CSS_TEST = {
  fps: 30,
  totalFrames: 450,
  width: 1080,
  height: 1920,
  durationSec: 15,
};

export const BEATS = {
  open: 0,
  proud: 1.18,
  buried: 3.58,
  name: 5.42,
  sixties: 7.38,
  bags: 9.32,
  broke: 10.14,
  stale: 11.22,
  halfAir: 12.26,
  airEnd: 13.52,
  hold: 13.9,
};

// 1–3 word chunks, verbatim from the narration up to "air.".
// Spelling corrected to Fredric Baur (audio alignment reads Frederick Bauer).
// endSec = next chunk start, or word end + small hold across sentence gaps.
export const CAPTIONS: CaptionChunk[] = [
  { text: 'This man was', startSec: 0.0, endSec: 0.8 },
  { text: 'so proud', startSec: 0.8, endSec: 1.6, highlight: true },
  { text: 'of a', startSec: 1.6, endSec: 1.92 },
  { text: 'snack can', startSec: 1.92, endSec: 2.52 },
  { text: 'that he asked', startSec: 2.52, endSec: 3.26 },
  { text: 'to be', startSec: 3.26, endSec: 3.58 },
  { text: 'buried inside', startSec: 3.58, endSec: 4.48, highlight: true },
  { text: 'one.', startSec: 4.48, endSec: 5.1 },
  { text: 'His name was', startSec: 5.28, endSec: 5.86 },
  { text: 'Fredric Baur.', startSec: 5.86, endSec: 7.0, highlight: true },
  { text: 'In the 1960s,', startSec: 7.18, endSec: 8.2, highlight: true },
  { text: 'potato chips', startSec: 8.2, endSec: 8.84 },
  { text: 'came in bags.', startSec: 8.84, endSec: 9.9, highlight: true },
  { text: 'They broke,', startSec: 10.04, endSec: 10.98, highlight: true },
  { text: 'they went stale,', startSec: 10.98, endSec: 11.9, highlight: true },
  { text: 'and half the', startSec: 12.0, endSec: 12.6 },
  { text: 'bag was just', startSec: 12.6, endSec: 13.2 },
  { text: 'air.', startSec: 13.2, endSec: 14.2, highlight: true },
];
