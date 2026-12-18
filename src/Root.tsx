import React from 'react';
import { Composition } from 'remotion';
import { MainComposition } from './MainComposition';
import { TIMELINE } from './timelineData';
import { Pedro1844Composition } from './Pedro1844Composition';
import { PEDRO_TIMELINE } from './pedro/pedroTimeline';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MainComposition"
        component={MainComposition}
        durationInFrames={TIMELINE.totalFrames}
        fps={TIMELINE.fps}
        width={1080}
        height={1920}
      />
      <Composition
        id="Pedro1844"
        component={Pedro1844Composition}
        durationInFrames={PEDRO_TIMELINE.totalFrames}
        fps={PEDRO_TIMELINE.fps}
        width={1080}
        height={1920}
      />
    </>
  );
};
