// Frame-locked timeline for PringlesCan ("Buried in a Pringles Can")
// Audio: Generated_Audio_December_19__2026_-_11_53PM.wav (66.91s -> 2008 frames @ 30fps)
// Beat times from faster-whisper (small, local) word alignment + ffmpeg silence detection (narration-timing.json).

export const PRINGLES_TIMELINE = {
  fps: 30,
  totalFrames: 2008,
  width: 1080,
  height: 1920,
};

export const BEATS = {
  open: 0.0, // "This man was so proud..."
  proud: 1.18, // proud of a snack can
  buriedInside: 3.58, // buried inside one
  name: 5.42, // His name was Frederick Bauer
  sixties: 7.38, // In the 1960s
  bags: 9.32, // chips came in bags
  broke: 10.14, // They broke
  stale: 11.22, // went stale
  halfAir: 12.26, // half the bag was just air
  designed: 14.56, // Frederick designed something completely different
  tallTube: 17.22, // A tall tube
  inside: 18.96, // Inside it
  curved: 19.68, // curved chips
  stacked: 20.38, // stacked neatly
  protected: 22.34, // protected from crushing
  laughed: 24.04, // People laughed at the idea
  chipsInCan: 25.28, // Chips in a can?
  worked: 27.32, // the design worked
  became: 28.24, // It became Pringles
  recognizable: 30.04, // most recognizable snacks on earth
  neverStopped: 32.58, // never stopped being proud of that tube
  yearsLater: 34.92, // Years later
  toldFamily: 35.64, // told his family something strange
  whenDied: 37.38, // When he died
  ashes: 39.18, // part of his ashes buried in a Pringles can
  joking: 42.32, // They thought he was joking
  wasNot: 43.08, // He was not
  died2008: 44.54, // In 2008, Frederick died at 89
  funeralHome: 47.76, // way to the funeral home
  stoppedWalgreens: 49.1, // children stopped at Walgreens
  snackAisle: 51.36, // stood in the snack aisle
  debated: 52.16, // debated the most important question of the day
  whichFlavor: 54.76, // Which flavor should hold dad?
  choseOriginal: 57.34, // They chose original
  placedInside: 59.94, // placed inside the can
  buriedWith: 61.34, // buried with him
  youSee: 62.48, // You see, most inventors
  leaveBehind: 63.46, // leave their work behind
  tookWithHim: 65.66, // Frederick Bauer took his with him
  end: 66.91,
};

/** Zero-gap shot list: shots[i].endFrame === shots[i+1].startFrame (verified programmatically). */
export const SHOTS = [
  { id: 'hook', startFrame: 0, endFrame: 98 }, // 0.00-3.27s proud of a snack can, asked to be
  { id: 'buriedName', startFrame: 98, endFrame: 188 }, // 3.27-6.27s buried inside one; His name was Frederick
  { id: 'sixties', startFrame: 188, endFrame: 280 }, // 6.27-9.33s Bauer; In the 1960s, potato chips came in
  { id: 'brokeStale', startFrame: 280, endFrame: 368 }, // 9.33-12.27s bags; They broke, they went stale, and
  { id: 'halfAir', startFrame: 368, endFrame: 461 }, // 12.27-15.37s half the bag was just air; So Frederick designed
  { id: 'tube', startFrame: 461, endFrame: 561 }, // 15.37-18.70s something completely different; A tall tube
  { id: 'stack', startFrame: 561, endFrame: 661 }, // 18.70-22.03s Inside it, curved chips stacked neatly on top of each
  { id: 'protectedLaughed', startFrame: 661, endFrame: 758 }, // 22.03-25.27s other, protected from crushing; People laughed at the idea,
  { id: 'worked', startFrame: 758, endFrame: 859 }, // 25.27-28.63s Chips in a can? But the design worked; It became
  { id: 'worldwide', startFrame: 859, endFrame: 944 }, // 28.63-31.47s Pringles, one of the most recognizable snacks on
  { id: 'proudOld', startFrame: 944, endFrame: 1028 }, // 31.47-34.27s earth; Frederick never stopped being proud of that
  { id: 'toldFamily', startFrame: 1028, endFrame: 1115 }, // 34.27-37.17s tube; Years later, he told his family something strange
  { id: 'ashes', startFrame: 1115, endFrame: 1209 }, // 37.17-40.30s When he died, he wanted part of his ashes buried in
  { id: 'joking', startFrame: 1209, endFrame: 1309 }, // 40.30-43.63s a Pringles can; They thought he was joking; He was
  { id: 'died', startFrame: 1309, endFrame: 1407 }, // 43.63-46.90s not; In 2008, Frederick died at 89
  { id: 'walgreens', startFrame: 1407, endFrame: 1491 }, // 46.90-49.70s On their way to the funeral home, his children stopped at
  { id: 'debate', startFrame: 1491, endFrame: 1585 }, // 49.70-52.83s Walgreens; They stood in the snack aisle and debated the most
  { id: 'whichFlavor', startFrame: 1585, endFrame: 1668 }, // 52.83-55.60s important question of the day; Which flavor
  { id: 'chose', startFrame: 1668, endFrame: 1764 }, // 55.60-58.80s should hold dad? They chose original
  { id: 'placed', startFrame: 1764, endFrame: 1868 }, // 58.80-62.27s Part of Frederick was placed inside the can and buried with him
  { id: 'youSee', startFrame: 1868, endFrame: 1948 }, // 62.27-64.93s You see, most inventors leave their work behind
  { id: 'final', startFrame: 1948, endFrame: 2008 }, // 64.93-66.93s Frederick Bauer took his with him
];
