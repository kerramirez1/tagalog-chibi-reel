import React from 'react';
import { Composition } from 'remotion';
import { MainComposition } from './MainComposition';
import { TIMELINE } from './timelineData';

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
    </>
  );
};
