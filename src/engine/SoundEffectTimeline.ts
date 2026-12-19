// Declarative frame-synced SFX event timeline for Roy Sullivan / StruckSevenTimes
// Mirrors exact frame numbers so FFmpeg Foley mastering places every recorded SFX on frame.

export type SfxKind =
  | 'thunder_1'
  | 'thunder_2'
  | 'thunder_3'
  | 'thunder_4'
  | 'thunder_5'
  | 'thunder_6'
  | 'thunder_7'
  | 'thunder_distant'
  | 'zap_crackle'
  | 'rain_loop'
  | 'wind_gust'
  | 'birds_ambience'
  | 'fire_crackle'
  | 'truck_engine'
  | 'truck_brake'
  | 'water_slosh'
  | 'water_pour'
  | 'fishing_splash'
  | 'footsteps_gravel'
  | 'bear_sniff'
  | 'coworker_laugh'
  | 'cartoon_pop'
  | 'toenail_ping'
  | 'shoe_pop'
  | 'whoosh'
  | 'record_clang';

export interface SfxEvent {
  frame: number;
  kind: SfxKind;
  gainDb: number;
  durationFrames?: number;
  pan?: number; // -1..1
  note?: string;
}

export function buildSfxTimeSeconds(events: SfxEvent[], fps = 30) {
  return events.map((e) => ({
    ...e,
    startSec: Number((e.frame / fps).toFixed(4)),
    durSec: e.durationFrames ? Number((e.durationFrames / fps).toFixed(4)) : undefined,
  }));
}
