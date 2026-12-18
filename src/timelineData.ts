import timelineJson from './timeline.json';

export interface WordTimecode {
  word: string;
  startTimeInSeconds: number;
  endTimeInSeconds: number;
  startFrame: number;
  endFrame: number;
  speaker?: string;
  sceneId?: string;
}

export interface SceneBeat {
  id: string;
  speaker: string;
  text: string;
  startSec: number;
  endSec: number;
  startFrame: number;
  endFrame: number;
}

export interface TimelineData {
  fps: number;
  durationSeconds: number;
  totalFrames: number;
  audioFile: string;
  scenes: SceneBeat[];
  wordTimecodes: WordTimecode[];
}

export const TIMELINE: TimelineData = timelineJson as TimelineData;
