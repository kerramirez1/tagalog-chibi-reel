export interface WordTimecode {
  word: string;
  startFrame: number;
  endFrame: number;
}

export interface SubtitleItem {
  id?: number;
  fromFrame: number;
  toFrame: number;
  durationInFrames?: number;
  textEn?: string;
  textEs?: string;
  text?: string;
  words?: WordTimecode[];
}

export interface MainCompositionProps {
  title: string;
  subtitle: string;
  accentColor: string;
  backgroundColor: string;
  speakerName?: string;
  subtitles?: WordTimecode[];
}
