import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { TIMELINE } from '../timelineData';
import { HorrorChibi } from '../components/HorrorCharacters';
import {
  BaleteTreeHero,
  CandleAndRedShoeCloseUp,
  EyebrowScarCloseUp,
  FlashlightDirtCloseUp,
  LaundryBasinProp,
  RedShoeProp,
  WristPulseCloseUp,
} from '../components/HorrorProps';
import {
  BaleteNightBg,
  BurolLamayBg,
  CreepingMist,
  QuezonBarrioBg,
  SceneCamera,
  UnderTablePovBg,
} from '../components/HorrorScenes';

export interface SceneProps {
  durationFrames: number;
  startFrame: number;
}

export const useIsSpeakingAt = (speaker: string | undefined, sceneStartFrame: number): boolean => {
  const localFrame = useCurrentFrame();
  const globalFrame = sceneStartFrame + localFrame;
  return TIMELINE.wordTimecodes.some(
    (w) => (!speaker || w.speaker === speaker) && globalFrame >= w.startFrame && globalFrame <= w.endFrame
  );
};

export const Scene01BurolWide: React.FC<SceneProps> = ({ durationFrames, startFrame }) => {
  const frame = useCurrentFrame();
  const kuyaSpeaking = useIsSpeakingAt('kuya', startFrame);
  const tugX = interpolate(frame, [65, 85, 105, 125], [0, -14, -4, -14], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const handReach = interpolate(frame, [55, 82], [-80, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <SceneCamera durationFrames={durationFrames} zoomFrom={1.0} zoomTo={1.07}>
      <BurolLamayBg withCoffin />
      {/* Wake table on left */}
      <rect x={0} y={960} width={450} height={240} fill="#E2E8F0" stroke="#1B141A" strokeWidth={6} />
      <rect x={0} y={950} width={460} height={30} fill="#F8FAFC" stroke="#1B141A" strokeWidth={5} />

      {/* Little hand reaching from under wake tablecloth */}
      <g transform={`translate(${455 + handReach + tugX}, 1110)`}>
        <line x1={-75} y1={12} x2={0} y2={0} stroke="#1B141A" strokeWidth={13} strokeLinecap="round" />
        <circle cx={6} cy={0} r={16} fill="#F2C9AE" stroke="#1B141A" strokeWidth={5} />
      </g>

      <HorrorChibi
        role="kuya"
        expression={frame > 75 ? 'worried' : 'sad'}
        isSpeaking={kuyaSpeaking}
        leftArm={frame > 75 ? 'chest' : 'down'}
        rightArm="down"
        x={650 + tugX * 0.4}
        y={1045}
        scale={1.08}
        seed={1}
      />
    </SceneCamera>
  );
};

export const Scene02UnderTable: React.FC<SceneProps> = ({ durationFrames, startFrame }) => {
  const nicoSpeaking = useIsSpeakingAt('nico', startFrame);
  return (
    <SceneCamera durationFrames={durationFrames} zoomFrom={1.03} zoomTo={1.12} lightningFrame={112}>
      <UnderTablePovBg />
      <HorrorChibi
        role="nico"
        expression="neutral"
        isSpeaking={nicoSpeaking}
        leftArm="reach"
        rightArm="point"
        x={540}
        y={995}
        scale={1.22}
        seed={2}
      />
    </SceneCamera>
  );
};

export const Scene03KuyaShock: React.FC<SceneProps> = ({ durationFrames, startFrame }) => {
  const frame = useCurrentFrame();
  const kuyaSpeaking = useIsSpeakingAt('kuya', startFrame);
  const chilled = frame > 72;
  return (
    <SceneCamera
      durationFrames={durationFrames}
      zoomFrom={1.0}
      zoomTo={1.14}
      shake={chilled ? 3.2 : 0}
      coldTint={chilled}
      lightningFrame={74}
    >
      <BurolLamayBg withCoffin={false} />
      <HorrorChibi
        role="kuya"
        expression={chilled ? 'terrified' : 'shocked'}
        isSpeaking={kuyaSpeaking}
        leftArm={chilled ? 'tremble' : 'chest'}
        rightArm={chilled ? 'tremble' : 'chest'}
        x={540}
        y={1085}
        scale={1.32}
        tremble={chilled}
        coldChill={chilled}
        seed={3}
      />
    </SceneCamera>
  );
};

export const Scene04NicoReveal: React.FC<SceneProps> = ({ durationFrames, startFrame }) => {
  const frame = useCurrentFrame();
  const kuyaSpeaking = useIsSpeakingAt('kuya', startFrame);
  const dramatic = frame > 210;
  return (
    <SceneCamera
      durationFrames={durationFrames}
      zoomFrom={1.0}
      zoomTo={1.12}
      coldTint={dramatic}
      lightningFrame={235}
    >
      <BurolLamayBg withCoffin />
      <HorrorChibi
        role="kuya"
        expression="shocked"
        isSpeaking={kuyaSpeaking}
        leftArm="chest"
        rightArm="down"
        x={335}
        y={1055}
        scale={1.04}
        seed={4}
      />
      <HorrorChibi
        role="nico"
        expression="neutral"
        leftArm="down"
        rightArm="down"
        x={735}
        y={1080}
        scale={1.02}
        ghostly={dramatic}
        seed={5}
      />
    </SceneCamera>
  );
};

export const Scene05Quezon2004: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const bounce = Math.abs(Math.sin(frame * 0.14)) * 12;
  return (
    <SceneCamera durationFrames={durationFrames} zoomFrom={1.02} zoomTo={1.08}>
      <QuezonBarrioBg twilight={false} />
      <HorrorChibi
        role="youngKuya"
        expression="smile"
        leftArm="raised"
        rightArm="down"
        x={330}
        y={1085 - bounce * 0.5}
        scale={0.96}
        seed={6}
      />
      <HorrorChibi
        role="nico"
        expression="smile"
        leftArm="down"
        rightArm="raised"
        x={565}
        y={1105 - bounce}
        scale={0.9}
        seed={7}
      />
    </SceneCamera>
  );
};

export const Scene06BaleteTree: React.FC<SceneProps> = ({ durationFrames }) => (
  <SceneCamera durationFrames={durationFrames} zoomFrom={1.0} zoomTo={1.09}>
    <QuezonBarrioBg twilight />
    <HorrorChibi
      role="nanay"
      expression="worried"
      leftArm="point"
      rightArm="chest"
      x={330}
      y={1055}
      scale={1.05}
      seed={8}
    />
    <HorrorChibi
      role="youngKuya"
      expression="worried"
      x={630}
      y={1100}
      scale={0.92}
      seed={9}
    />
    <HorrorChibi
      role="nico"
      expression="neutral"
      x={820}
      y={1115}
      scale={0.86}
      seed={10}
    />
  </SceneCamera>
);

export const Scene07LaundryTaguan: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const waveY = Math.sin(frame * 0.15) * 8;
  return (
    <SceneCamera durationFrames={durationFrames} zoomFrom={1.04} zoomTo={1.0}>
      <QuezonBarrioBg twilight={false} />
      <HorrorChibi
        role="nanay"
        expression="neutral"
        leftArm="reach"
        rightArm="reach"
        x={275}
        y={1060}
        scale={1.0}
        seed={11}
      />
      <LaundryBasinProp x={275} y={1175} />
      <HorrorChibi
        role="youngKuya"
        expression="smile"
        x={585}
        y={1095}
        scale={0.94}
        seed={12}
      />
      <HorrorChibi
        role="nico"
        expression="smile"
        leftArm="raised"
        rightArm="reach"
        x={815}
        y={1110 + waveY * 0.4}
        scale={0.9}
        seed={13}
      />
    </SceneCamera>
  );
};

export const Scene08Counting100: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const sneakX = interpolate(frame, [20, durationFrames], [740, 960], { extrapolateRight: 'clamp' });
  const sneakOp = interpolate(frame, [durationFrames - 30, durationFrames], [1, 0.2], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const countVal = Math.min(100, Math.max(1, Math.floor(interpolate(frame, [20, durationFrames - 10], [1, 100]))));

  return (
    <SceneCamera durationFrames={durationFrames} zoomFrom={1.0} zoomTo={1.08}>
      <QuezonBarrioBg twilight />
      {/* Nico sneaking toward the Balete tree */}
      <HorrorChibi
        role="nico"
        expression="smile"
        x={sneakX}
        y={1060}
        scale={0.82}
        opacity={sneakOp}
        seed={14}
      />
      {/* Young Kuya covering eyes counting */}
      <HorrorChibi
        role="youngKuya"
        expression="closedEyes"
        leftArm="coverEyes"
        rightArm="coverEyes"
        x={390}
        y={1075}
        scale={1.12}
        seed={15}
      />
      {/* Floating count cue */}
      <text
        x={390}
        y={690}
        textAnchor="middle"
        fontSize={96}
        fontWeight={900}
        fill="#FEF08A"
        stroke="#1B141A"
        strokeWidth={12}
        paintOrder="stroke"
        fontFamily="Montserrat, Arial Black, sans-serif"
      >
        {countVal}...
      </text>
    </SceneCamera>
  );
};

export const Scene09NicoGone: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const shocked = frame > 25;
  return (
    <SceneCamera
      durationFrames={durationFrames}
      zoomFrom={1.0}
      zoomTo={1.14}
      shake={shocked ? 4.5 : 0}
      lightningFrame={28}
      coldTint={shocked}
    >
      <BaleteNightBg eerieEyes mist={0.36} />
      <HorrorChibi
        role="youngKuya"
        expression="terrified"
        leftArm="tremble"
        rightArm="tremble"
        x={320}
        y={1100}
        scale={0.98}
        tremble={shocked}
        seed={16}
      />
    </SceneCamera>
  );
};

export const Scene10SearchNight: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const beamSweep = Math.sin(frame * 0.08) * 110;
  return (
    <SceneCamera durationFrames={durationFrames} zoomFrom={1.04} zoomTo={1.0}>
      <BaleteNightBg eerieEyes={false} mist={0.38} />
      {/* Flashlight beams */}
      <polygon points={`220,1030 ${460 + beamSweep},760 ${560 + beamSweep},860`} fill="rgba(254, 240, 138, 0.22)" />
      <polygon points={`860,1030 ${560 - beamSweep},760 ${660 - beamSweep},860`} fill="rgba(254, 240, 138, 0.2)" />
      <HorrorChibi role="tanod" expression="worried" rightArm="point" x={210} y={1080} scale={0.95} seed={17} />
      <HorrorChibi role="nanay" expression="crying" leftArm="chest" rightArm="reach" x={515} y={1065} scale={1.04} seed={18} />
      <HorrorChibi role="tanod" expression="worried" leftArm="point" x={850} y={1080} scale={0.95} facing="left" seed={19} />
    </SceneCamera>
  );
};

export const Scene11NoSlippers: React.FC<SceneProps> = ({ durationFrames }) => (
  <SceneCamera durationFrames={durationFrames} zoomFrom={1.0} zoomTo={1.09}>
    <FlashlightDirtCloseUp />
  </SceneCamera>
);

export const Scene12Albularyo: React.FC<SceneProps> = ({ durationFrames }) => (
  <SceneCamera durationFrames={durationFrames} zoomFrom={1.0} zoomTo={1.08}>
    <BaleteNightBg eerieEyes={false} mist={0.32} />
    <HorrorChibi
      role="albularyo"
      expression="worried"
      leftArm="down"
      rightArm="reach"
      x={380}
      y={1065}
      scale={1.08}
      seed={20}
    />
    <HorrorChibi
      role="nanay"
      expression="sad"
      leftArm="chest"
      rightArm="down"
      x={710}
      y={1065}
      scale={1.04}
      seed={21}
    />
  </SceneCamera>
);

export const Scene13NanayRitual: React.FC<SceneProps> = ({ durationFrames }) => (
  <SceneCamera durationFrames={durationFrames} zoomFrom={1.05} zoomTo={1.0}>
    <BaleteNightBg eerieEyes mist={0.44} />
    {/* Lonely glowing vigil aura */}
    <circle cx={540} cy={1035} r={145} fill="rgba(251, 191, 36, 0.16)" />
    <HorrorChibi
      role="nanay"
      expression="closedEyes"
      facing="back"
      x={540}
      y={1085}
      scale={0.98}
      seed={22}
    />
  </SceneCamera>
);

export const Scene14RedShoeCloseUp: React.FC<SceneProps> = ({ durationFrames }) => (
  <SceneCamera durationFrames={durationFrames} zoomFrom={1.0} zoomTo={1.11}>
    <BaleteNightBg eerieEyes={false} mist={0.28} />
    <CandleAndRedShoeCloseUp />
  </SceneCamera>
);

export const Scene15NanayDialogue: React.FC<SceneProps> = ({ durationFrames, startFrame }) => {
  const nanaySpeaking = useIsSpeakingAt('nanay', startFrame);
  return (
    <SceneCamera durationFrames={durationFrames} zoomFrom={1.0} zoomTo={1.07}>
      <BaleteNightBg eerieEyes={false} mist={0.3} />
      <HorrorChibi
        role="youngKuya"
        expression="worried"
        leftArm="down"
        rightArm="reach"
        x={350}
        y={1095}
        scale={0.95}
        seed={23}
      />
      <HorrorChibi
        role="nanay"
        expression="sad"
        isSpeaking={nanaySpeaking}
        leftArm="chest"
        rightArm="down"
        x={710}
        y={1060}
        scale={1.06}
        seed={24}
      />
      <RedShoeProp x={555} y={1145} scale={0.78} glow />
    </SceneCamera>
  );
};

export const Scene16YearsPass22: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [20, durationFrames - 30], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <SceneCamera durationFrames={durationFrames} zoomFrom={1.0} zoomTo={1.08}>
      <g opacity={1 - fade}>
        <QuezonBarrioBg twilight />
      </g>
      <g opacity={fade}>
        <BurolLamayBg withCoffin />
      </g>
      <CreepingMist opacity={0.25} />
    </SceneCamera>
  );
};

export const Scene17TouchNico: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const showPulse = frame > durationFrames * 0.48;
  return (
    <SceneCamera durationFrames={durationFrames} zoomFrom={1.0} zoomTo={1.09}>
      <BurolLamayBg withCoffin={false} />
      {!showPulse ? (
        <>
          <HorrorChibi
            role="kuya"
            expression="worried"
            rightArm="reach"
            x={375}
            y={1060}
            scale={1.06}
            seed={25}
          />
          <HorrorChibi
            role="nico"
            expression="neutral"
            x={695}
            y={1085}
            scale={0.98}
            seed={26}
          />
        </>
      ) : (
        <WristPulseCloseUp />
      )}
    </SceneCamera>
  );
};

export const Scene18ScarCloseUp: React.FC<SceneProps> = ({ durationFrames }) => (
  <SceneCamera durationFrames={durationFrames} zoomFrom={1.0} zoomTo={1.12}>
    <BurolLamayBg withCoffin={false} />
    <EyebrowScarCloseUp />
  </SceneCamera>
);
