import React from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { TIMELINE } from './timelineData';
import {
  ChibiCharacter,
  GiftBagProp,
  PesoCoinProp,
  TuyoMealProp,
} from './components/ChibiCharacters';
import {
  BahayKuboMorningBg,
  RainyNightBackdrop,
  RainyNightTableForeground,
  SceneCamera,
  SchoolGateMorningBg,
  WoodenKitchenBg,
} from './components/ChibiScenes';
import { SubtitleOverlay } from './components/SubtitleOverlay';

const useIsSpeaking = (speaker?: string): boolean => {
  const frame = useCurrentFrame();
  return TIMELINE.wordTimecodes.some(
    (w) => (!speaker || w.speaker === speaker) && frame >= w.startFrame && frame <= w.endFrame
  );
};

const Scene1CurmudgeonPorch: React.FC<{ durationFrames: number }> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const enterOffset = interpolate(frame, [0, 14], [24, 0], { extrapolateRight: 'clamp' });

  return (
    <SceneCamera durationFrames={durationFrames} zoomFrom={1.0} zoomTo={1.06}>
      <BahayKuboMorningBg />
      <g transform={`translate(0, ${enterOffset})`}>
        <ChibiCharacter
          role="tatay"
          expression="worried"
          leftArm="chest"
          rightArm="reach"
          x={355}
          y={1075}
          scale={1.12}
          seed={1}
        />
        <PesoCoinProp x={505} y={1070} scale={0.82} />
        <ChibiCharacter
          role="anak"
          expression="sad"
          leftArm="down"
          rightArm="down"
          x={745}
          y={1125}
          scale={0.94}
          seed={4}
        />
      </g>
    </SceneCamera>
  );
};

const Scene2SchoolWalk: React.FC<{ durationFrames: number }> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const coinFloat = Math.sin(frame * 0.14) * 8;

  return (
    <SceneCamera durationFrames={durationFrames} zoomFrom={1.04} zoomTo={1.0}>
      <SchoolGateMorningBg />
      <ChibiCharacter
        role="tatay"
        expression="smile"
        leftArm="down"
        rightArm="reach"
        x={335}
        y={1080}
        scale={1.12}
        seed={2}
      />
      <ChibiCharacter
        role="anak"
        expression="worried"
        leftArm="reach"
        rightArm="down"
        x={735}
        y={1125}
        scale={0.95}
        seed={6}
      />
      <PesoCoinProp x={535} y={1055 + coinFloat} scale={0.98} />
    </SceneCamera>
  );
};

const Scene3TataySpeaking: React.FC<{ durationFrames: number }> = ({ durationFrames }) => {
  const tataySpeaking = useIsSpeaking('tatay');

  return (
    <SceneCamera durationFrames={durationFrames} zoomFrom={1.0} zoomTo={1.08}>
      <WoodenKitchenBg />
      <ChibiCharacter
        role="tatay"
        expression="worried"
        isSpeaking={tataySpeaking}
        leftArm="chest"
        rightArm="reach"
        x={375}
        y={1055}
        scale={1.18}
        seed={3}
      />
      <ChibiCharacter
        role="anak"
        expression="sad"
        leftArm="down"
        rightArm="down"
        x={770}
        y={1110}
        scale={0.96}
        seed={7}
      />
      <PesoCoinProp x={575} y={1145} scale={0.92} />
    </SceneCamera>
  );
};

const Scene4RainyNightSacrifice: React.FC<{ durationFrames: number }> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const peekOpacity = interpolate(frame, [18, 38], [0, 1], { extrapolateRight: 'clamp' });

  return (
    <SceneCamera durationFrames={durationFrames} zoomFrom={1.0} zoomTo={1.05}>
      <RainyNightBackdrop />
      {/* Tatay seated behind the dining table */}
      <ChibiCharacter
        role="tatay"
        expression="sad"
        leftArm="down"
        rightArm="down"
        x={420}
        y={1045}
        scale={1.15}
        seed={5}
      />
      {/* Anak peeking from doorway behind the foreground table line */}
      <g opacity={peekOpacity}>
        <ChibiCharacter
          role="anak"
          expression="crying"
          leftArm="chest"
          rightArm="chest"
          x={875}
          y={1085}
          scale={0.86}
          seed={9}
        />
      </g>
      <RainyNightTableForeground />
      {/* Tuyo & rice resting on top of the dining table */}
      <TuyoMealProp x={425} y={1175} />
    </SceneCamera>
  );
};

const Scene5PaybackSunset: React.FC<{ durationFrames: number }> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const rise = interpolate(frame, [0, 18], [28, 0], { extrapolateRight: 'clamp' });

  return (
    <SceneCamera durationFrames={durationFrames} zoomFrom={1.03} zoomTo={1.0}>
      <BahayKuboMorningBg sunset />
      <g transform={`translate(0, ${rise})`}>
        <ChibiCharacter
          role="mama"
          expression="smile"
          leftArm="down"
          rightArm="raised"
          x={225}
          y={1085}
          scale={0.98}
          seed={10}
        />
        <ChibiCharacter
          role="tatay"
          expression="smile"
          leftArm="raised"
          rightArm="down"
          x={525}
          y={1075}
          scale={1.06}
          seed={11}
        />
        <ChibiCharacter
          role="grownAnak"
          expression="proud"
          leftArm="reach"
          rightArm="raised"
          x={835}
          y={1075}
          scale={1.06}
          seed={12}
        />
        <GiftBagProp x={685} y={1148} />
      </g>
    </SceneCamera>
  );
};

export const MainComposition: React.FC = () => {
  const [s1, s2, s3, s4, s5] = TIMELINE.scenes;

  return (
    <AbsoluteFill style={{ backgroundColor: '#160C0A' }}>
      <Audio src={staticFile('audio/final_mix.mp3')} />

      <Sequence from={s1.startFrame} durationInFrames={s1.endFrame - s1.startFrame}>
        <Scene1CurmudgeonPorch durationFrames={s1.endFrame - s1.startFrame} />
      </Sequence>

      <Sequence from={s2.startFrame} durationInFrames={s2.endFrame - s2.startFrame}>
        <Scene2SchoolWalk durationFrames={s2.endFrame - s2.startFrame} />
      </Sequence>

      <Sequence from={s3.startFrame} durationInFrames={s3.endFrame - s3.startFrame}>
        <Scene3TataySpeaking durationFrames={s3.endFrame - s3.startFrame} />
      </Sequence>

      <Sequence from={s4.startFrame} durationInFrames={s4.endFrame - s4.startFrame}>
        <Scene4RainyNightSacrifice durationFrames={s4.endFrame - s4.startFrame} />
      </Sequence>

      <Sequence from={s5.startFrame} durationInFrames={s5.endFrame - s5.startFrame}>
        <Scene5PaybackSunset durationFrames={s5.endFrame - s5.startFrame} />
      </Sequence>

      <SubtitleOverlay
        wordTimecodes={TIMELINE.wordTimecodes}
        scenes={TIMELINE.scenes}
        positionBottom={330}
      />
    </AbsoluteFill>
  );
};
