// Frame-locked timeline for VasaWarship ("The Warship That Sank Itself")
// Audio: Generated_Audio_December_19__2026_-_11_02PM.wav (58.01s -> 1741 frames @ 30fps)
// Beat times from faster-whisper word alignment + ffmpeg silence detection (narration-timing.json).

export const VASA_TIMELINE = {
  fps: 30,
  totalFrames: 1741,
  width: 1080,
  height: 1920,
};

export const BEATS = {
  open: 0.0,        // "In 1628,"
  built: 1.88,      // Sweden built
  powerful: 2.7,    // most powerful warship
  massive: 5.44,    // It was massive
  covered: 6.72,    // covered in gold carvings
  packed: 8.54,     // packed with 64 heavy bronze cannons
  cannons: 11.1,
  tinyIssue: 12.94, // one tiny issue
  topHeavy: 15.5,   // too top-heavy
  testing: 16.98,   // During testing
  ran: 18.68,       // 30 sailors ran back and forth
  upright: 21.8,    // stay upright
  tilted: 23.34,    // ship tilted so badly
  stopTest: 25.62,  // stop the test
  unsafe: 27.26,    // Everyone knew it was unsafe
  tellKing: 30.38,  // tell the king
  demanded: 32.76,  // king demanded even more cannons
  topDeck: 34.98,
  launch: 35.94,    // On launch day
  gathered: 38.0,   // gathered on shore to cheer
  fired: 40.12,     // ship fired a salute
  breeze: 42.04,    // single light breeze
  tipped: 44.48,    // slowly tipped right onto its side
  side: 46.2,
  poured: 47.48,    // Water poured straight into the open gun ports
  minutes: 50.62,   // less than 20 minutes
  sank: 52.98,      // sank in calm harbor water
  without: 54.96,   // Without firing a single shot in battle
  end: 58.01,
};

/** Zero-gap shot list: shots[i].endFrame === shots[i+1].startFrame (verified in composition). */
export const SHOTS = [
  { id: 'build', startFrame: 0, endFrame: 163 },        // 0.00-5.44 builders hammering, ship reveal
  { id: 'gold', startFrame: 163, endFrame: 252 },       // 5.44-8.40 massive, gold carvings polished
  { id: 'cannons', startFrame: 252, endFrame: 376 },    // 8.40-12.53 cannons packed/loaded
  { id: 'topheavy', startFrame: 376, endFrame: 506 },   // 12.53-16.87 tiny issue, wobble, plumb line
  { id: 'runtest', startFrame: 506, endFrame: 675 },    // 16.87-22.49 sailors run side to side
  { id: 'tiltstop', startFrame: 675, endFrame: 794 },   // 22.49-26.48 tilted badly, stop the test
  { id: 'tellking', startFrame: 794, endFrame: 936 },   // 26.48-31.19 nobody brave enough
  { id: 'demand', startFrame: 936, endFrame: 1061 },    // 31.19-35.38 king demands more cannons
  { id: 'launch', startFrame: 1061, endFrame: 1184 },   // 35.38-39.46 crowd gathered, cheering
  { id: 'salute', startFrame: 1184, endFrame: 1303 },   // 39.46-43.44 salute fired, light breeze
  { id: 'tip', startFrame: 1303, endFrame: 1412 },      // 43.44-47.07 slowly tipped onto side
  { id: 'pour', startFrame: 1412, endFrame: 1487 },     // 47.07-49.57 water poured into gun ports
  { id: 'sink', startFrame: 1487, endFrame: 1654 },     // 49.57-55.14 sank in calm harbor water
  { id: 'final', startFrame: 1654, endFrame: 1741 },    // 55.14-58.01 without firing a single shot
];
