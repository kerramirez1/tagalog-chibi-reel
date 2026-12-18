import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { HorrorChibi } from '../components/HorrorCharacters';
import {
  AparadorShoeCloseUp,
  BaleteTreeHero,
  RustyToyCarProp,
  SixPMClockAndLatchProp,
  UnderBedShadowFinale,
  VintagePhotoAlbumProp,
} from '../components/HorrorProps';
import {
  BaleteNightBg,
  BedroomNightBg,
  BurolLamayBg,
  CreepingMist,
  KitchenWindowNightBg,
  QuezonBarrioBg,
  SceneCamera,
} from '../components/HorrorScenes';
import { SceneProps, useIsSpeakingAt } from './HorrorActsPart1';

export const Scene19NicoStory: React.FC<SceneProps> = ({ durationFrames, startFrame }) => {
  const kuyaSpeaking = useIsSpeakingAt('kuya', startFrame);
  const nicoSpeaking = useIsSpeakingAt('nico', startFrame);
  return (
    <SceneCamera durationFrames={durationFrames} zoomFrom={1.0} zoomTo={1.08}>
      <BurolLamayBg withCoffin />
      <HorrorChibi
        role="kuya"
        expression="worried"
        isSpeaking={kuyaSpeaking}
        leftArm="chest"
        x={345}
        y={1055}
        scale={1.05}
        seed={27}
      />
      <HorrorChibi
        role="nico"
        expression="neutral"
        isSpeaking={nicoSpeaking}
        rightArm="point"
        x={710}
        y={1085}
        scale={0.98}
        seed={28}
      />
    </SceneCamera>
  );
};

export const Scene20OldWomanFlash: React.FC<SceneProps> = ({ durationFrames, startFrame }) => {
  const nicoSpeaking = useIsSpeakingAt('nico', startFrame);
  return (
    <SceneCamera durationFrames={durationFrames} zoomFrom={1.02} zoomTo={1.12} coldTint lightningFrame={190}>
      <BaleteNightBg eerieEyes mist={0.46} />
      <HorrorChibi role="ghostKid" expression="sad" x={230} y={1105} scale={0.82} ghostly seed={29} />
      <HorrorChibi role="ghostKid" expression="worried" x={845} y={1105} scale={0.84} ghostly seed={30} />
      <HorrorChibi
        role="oldWoman"
        expression="eerieSmile"
        leftArm="reach"
        rightArm="reach"
        x={540}
        y={975}
        scale={1.22}
        seed={31}
      />
      <HorrorChibi
        role="nico"
        expression="worried"
        isSpeaking={nicoSpeaking}
        x={540}
        y={1145}
        scale={0.86}
        seed={32}
      />
    </SceneCamera>
  );
};

export const Scene21Goosebumps: React.FC<SceneProps> = ({ durationFrames, startFrame }) => {
  const frame = useCurrentFrame();
  const nicoSpeaking = useIsSpeakingAt('nico', startFrame);
  const chill = frame > 15;
  return (
    <SceneCamera
      durationFrames={durationFrames}
      zoomFrom={1.0}
      zoomTo={1.11}
      coldTint={chill}
      shake={frame > 180 ? 3.5 : 0}
    >
      <BurolLamayBg withCoffin />
      <HorrorChibi
        role="kuya"
        expression="terrified"
        leftArm="tremble"
        rightArm="tremble"
        x={345}
        y={1055}
        scale={1.05}
        coldChill={chill}
        tremble={chill}
        seed={33}
      />
      <HorrorChibi
        role="nico"
        expression="smile"
        isSpeaking={nicoSpeaking}
        leftArm="down"
        rightArm="raised"
        x={730}
        y={1085}
        scale={0.98}
        seed={34}
      />
    </SceneCamera>
  );
};

export const Scene22Blackout: React.FC<SceneProps> = ({ durationFrames, startFrame }) => {
  const frame = useCurrentFrame();
  const lightsOff = frame >= 16;
  const shake = frame >= 16 && frame <= 32 ? 6.5 : 0;
  const nanaySpeaking = useIsSpeakingAt('nanay', startFrame);
  const pulse = nanaySpeaking ? 0.25 + 0.15 * Math.sin(frame * 0.4) : 0;

  return (
    <SceneCamera
      durationFrames={durationFrames}
      zoomFrom={1.0}
      zoomTo={1.12}
      shake={shake}
      lightningFrame={18}
    >
      <KitchenWindowNightBg lightsOff={lightsOff} />
      <HorrorChibi
        role="kuya"
        expression="terrified"
        leftArm="tremble"
        rightArm="chest"
        x={440}
        y={1095}
        scale={1.06}
        tremble={lightsOff}
        seed={35}
      />
      {pulse > 0 && (
        <rect width={1080} height={1920} fill="#7F1D1D" opacity={pulse} />
      )}
    </SceneCamera>
  );
};

export const Scene23WindowNanay: React.FC<SceneProps> = ({ durationFrames }) => (
  <SceneCamera durationFrames={durationFrames} zoomFrom={1.0} zoomTo={1.13} coldTint lightningFrame={165}>
    <defs>
      <clipPath id="kitchenWinClip">
        <rect x={190} y={210} width={700} height={680} />
      </clipPath>
    </defs>
    <KitchenWindowNightBg lightsOff showBaleteOutside={false} />
    {/* Exterior view clipped cleanly inside window opening (x=190..890, y=210..890) */}
    <g clipPath="url(#kitchenWinClip)">
      <rect x={190} y={210} width={700} height={680} fill="#131C30" />
      <circle cx={330} cy={330} r={74} fill="#E2E8F0" opacity={0.35} />
      <g transform="translate(540, 560) scale(0.62) translate(-540, -760)">
        <BaleteTreeHero x={540} y={760} scale={1.0} eerieEyes />
        <HorrorChibi
          role="nanayBurial"
          expression="closedEyes"
          facing="back"
          x={540}
          y={1045}
          scale={1.0}
          ghostly
          seed={36}
        />
      </g>
    </g>
    {/* Re-stroke window mullions on top of distant tree */}
    <rect x={190} y={210} width={700} height={680} fill="none" stroke="#1B141A" strokeWidth={10} />
    <line x1={540} y1={210} x2={540} y2={890} stroke="#1B141A" strokeWidth={8} />
    <line x1={190} y1={550} x2={890} y2={550} stroke="#1B141A" strokeWidth={8} />
    {/* Kuya horrified at the window */}
    <HorrorChibi
      role="kuya"
      expression="terrified"
      facing="left"
      leftArm="chest"
      rightArm="reach"
      x={815}
      y={1145}
      scale={1.12}
      seed={37}
    />
  </SceneCamera>
);

export const Scene24KidsRunning: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const run1 = interpolate(frame, [60, durationFrames], [480, 1180], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const run2 = interpolate(frame, [115, durationFrames], [520, -140], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const run3 = interpolate(frame, [175, durationFrames], [540, 1140], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const bounce = Math.abs(Math.sin(frame * 0.28)) * 16;

  return (
    <SceneCamera durationFrames={durationFrames} zoomFrom={1.05} zoomTo={1.0} coldTint>
      <BaleteNightBg eerieEyes={false} mist={0.4} />
      {/* Nanay counting facing tree */}
      <HorrorChibi role="nanayBurial" expression="closedEyes" facing="back" x={270} y={1045} scale={0.96} seed={38} />
      {/* Fleeing ghost children */}
      <HorrorChibi role="ghostKid" expression="smile" x={run1} y={1120 - bounce} scale={0.86} ghostly seed={39} />
      <HorrorChibi role="ghostKid" expression="smile" x={run2} y={1135 - bounce * 0.8} scale={0.84} facing="left" ghostly seed={40} />
      <g transform={`translate(${run3}, ${1125 - bounce * 0.6})`}>
        <HorrorChibi role="ghostKid" expression="smile" x={0} y={0} scale={0.88} ghostly seed={41} />
        <RustyToyCarProp x={110} y={15} scale={0.78} />
      </g>
    </SceneCamera>
  );
};

export const Scene25ElenaEnters: React.FC<SceneProps> = ({ durationFrames, startFrame }) => {
  const frame = useCurrentFrame();
  const elenaSpeaking = useIsSpeakingAt('elena', startFrame);
  const stepX = interpolate(frame, [0, 48], [920, 690], { extrapolateRight: 'clamp' });

  return (
    <SceneCamera durationFrames={durationFrames} zoomFrom={1.0} zoomTo={1.09}>
      <BurolLamayBg withCoffin={false} />
      <HorrorChibi
        role="kuya"
        expression="shocked"
        leftArm="chest"
        x={330}
        y={1055}
        scale={1.06}
        seed={42}
      />
      <HorrorChibi
        role="elena"
        expression="sad"
        isSpeaking={elenaSpeaking}
        leftArm="reach"
        x={stepX}
        y={1095}
        scale={0.96}
        hasBothShoes={false}
        ghostly
        seed={43}
      />
    </SceneCamera>
  );
};

export const Scene26CabinetShoe: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const showFitting = frame > durationFrames * 0.56;
  return (
    <SceneCamera durationFrames={durationFrames} zoomFrom={1.0} zoomTo={1.09}>
      <BurolLamayBg withCoffin={false} />
      {!showFitting ? (
        <AparadorShoeCloseUp />
      ) : (
        <HorrorChibi
          role="elena"
          expression="smile"
          leftArm="raised"
          rightArm="raised"
          x={540}
          y={1060}
          scale={1.15}
          hasBothShoes
          ghostly
          seed={44}
        />
      )}
    </SceneCamera>
  );
};

export const Scene27AuntDropsBag: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const dropY = interpolate(frame, [130, 165], [1085, 1215], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const dropped = frame > 130;

  return (
    <SceneCamera durationFrames={durationFrames} zoomFrom={1.0} zoomTo={1.08} shake={dropped && frame < 150 ? 4 : 0}>
      <BurolLamayBg withCoffin />
      <HorrorChibi
        role="lolaSister"
        expression={dropped ? 'shocked' : 'sad'}
        leftArm={dropped ? 'raised' : 'down'}
        rightArm={dropped ? 'raised' : 'down'}
        x={350}
        y={1055}
        scale={1.05}
        tremble={dropped}
        seed={45}
      />
      {/* Dropped handbag */}
      <g transform={`translate(245, ${dropY})`}>
        <path d="M -22 -24 Q 0 -52 22 -24" fill="none" stroke="#1B141A" strokeWidth={6} />
        <rect x={-38} y={-24} width={76} height={58} rx={12} fill="#78350F" stroke="#1B141A" strokeWidth={5} />
      </g>
      <HorrorChibi
        role="elena"
        expression="neutral"
        x={760}
        y={1095}
        scale={0.94}
        hasBothShoes
        ghostly
        seed={46}
      />
    </SceneCamera>
  );
};

export const Scene28PhotoAlbum: React.FC<SceneProps> = ({ durationFrames }) => (
  <SceneCamera durationFrames={durationFrames} zoomFrom={1.0} zoomTo={1.12}>
    <rect width={1080} height={1920} fill="#160F0D" />
    <circle cx={540} cy={830} r={460} fill="rgba(245, 158, 11, 0.14)" />
    <VintagePhotoAlbumProp />
  </SceneCamera>
);

export const Scene29ElenaReveal: React.FC<SceneProps> = ({ durationFrames, startFrame }) => {
  const auntSpeaking = useIsSpeakingAt('lolaSister', startFrame);
  return (
    <SceneCamera durationFrames={durationFrames} zoomFrom={1.04} zoomTo={1.0}>
      <BurolLamayBg withCoffin />
      <HorrorChibi
        role="lolaSister"
        expression="crying"
        isSpeaking={auntSpeaking}
        leftArm="chest"
        rightArm="reach"
        x={300}
        y={1060}
        scale={1.04}
        seed={47}
      />
      <HorrorChibi role="kuya" expression="shocked" x={555} y={1055} scale={1.04} seed={48} />
      <HorrorChibi role="elena" expression="sad" x={815} y={1095} scale={0.94} hasBothShoes ghostly seed={49} />
    </SceneCamera>
  );
};

export const Scene30Realization: React.FC<SceneProps> = ({ durationFrames }) => (
  <SceneCamera durationFrames={durationFrames} zoomFrom={1.0} zoomTo={1.07}>
    <BaleteNightBg eerieEyes={false} mist={0.22} />
    {/* Soft bittersweet spiritual memory glow */}
    <circle cx={540} cy={960} r={340} fill="rgba(251, 191, 36, 0.14)" />
    <HorrorChibi role="nico" expression="smile" x={305} y={1100} scale={0.92} ghostly seed={50} />
    <HorrorChibi role="nanay" expression="smile" leftArm="reach" rightArm="reach" x={540} y={1050} scale={1.08} ghostly seed={51} />
    <HorrorChibi role="elena" expression="smile" x={775} y={1100} scale={0.92} hasBothShoes ghostly seed={52} />
  </SceneCamera>
);

export const Scene31NicoStudying: React.FC<SceneProps> = ({ durationFrames }) => (
  <SceneCamera durationFrames={durationFrames} zoomFrom={1.03} zoomTo={1.0}>
    <QuezonBarrioBg twilight={false} />
    <HorrorChibi
      role="nico8"
      expression="smile"
      leftArm="reach"
      rightArm="reach"
      x={540}
      y={1055}
      scale={1.12}
      seed={53}
    />
    {/* Wooden study desk & open notebook */}
    <rect x={230} y={1145} width={620} height={80} rx={12} fill="#7C4A33" stroke="#1B141A" strokeWidth={6} />
    <polygon points="445,1145 540,1115 635,1145 540,1175" fill="#FFFFFF" stroke="#1B141A" strokeWidth={4.5} />
    <line x1={540} y1={1115} x2={540} y2={1175} stroke="#94A3B8" strokeWidth={3} />
  </SceneCamera>
);

export const Scene32SixPmWindows: React.FC<SceneProps> = ({ durationFrames }) => (
  <SceneCamera durationFrames={durationFrames} zoomFrom={1.0} zoomTo={1.09}>
    <BedroomNightBg windowLocked />
    <SixPMClockAndLatchProp />
    <HorrorChibi
      role="kuya"
      expression="worried"
      rightArm="reach"
      x={330}
      y={1085}
      scale={1.05}
      seed={54}
    />
  </SceneCamera>
);

export const Scene33LastNight100: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const cold = frame > 55;
  return (
    <SceneCamera
      durationFrames={durationFrames}
      zoomFrom={1.0}
      zoomTo={1.16}
      coldTint={cold}
      shake={cold ? 2.5 : 0}
    >
      <BedroomNightBg windowLocked />
      <HorrorChibi
        role="kuya"
        expression={cold ? 'terrified' : 'worried'}
        leftArm="tremble"
        rightArm="tremble"
        x={390}
        y={1085}
        scale={1.1}
        coldChill={cold}
        tremble={cold}
        seed={55}
      />
      <CreepingMist opacity={0.32} />
    </SceneCamera>
  );
};

export const Scene34OldWomanWindow: React.FC<SceneProps> = ({ durationFrames, startFrame }) => {
  const oldSpeaking = useIsSpeakingAt('oldWoman', startFrame);
  return (
    <SceneCamera durationFrames={durationFrames} zoomFrom={1.02} zoomTo={1.13} coldTint lightningFrame={115}>
      <BedroomNightBg windowLocked eerieShadowOutside />
      {/* Creepy old woman close at the bedroom window */}
      <HorrorChibi
        role="oldWoman"
        expression="eerieSmile"
        isSpeaking={oldSpeaking}
        leftArm="reach"
        rightArm="reach"
        x={750}
        y={590}
        scale={0.84}
        ghostly
        seed={56}
      />
      <HorrorChibi
        role="kuya"
        expression="terrified"
        leftArm="tremble"
        rightArm="tremble"
        x={300}
        y={1090}
        scale={1.08}
        coldChill
        tremble
        seed={57}
      />
    </SceneCamera>
  );
};

export const Scene35UnderBedEnding: React.FC<SceneProps> = ({ durationFrames, startFrame }) => {
  const frame = useCurrentFrame();
  // "Nasa likod mo siya." starts at 307.436s -> ~199 frames into this scene
  const finalJump = frame >= 198;
  const blackoutEnd = frame >= durationFrames - 22;

  if (blackoutEnd) {
    return (
      <SceneCamera durationFrames={durationFrames} zoomFrom={1.0} zoomTo={1.0}>
        <rect width={1080} height={1920} fill="#020204" />
      </SceneCamera>
    );
  }

  return (
    <SceneCamera
      durationFrames={durationFrames}
      zoomFrom={1.0}
      zoomTo={finalJump ? 1.18 : 1.09}
      shake={finalJump ? 7.5 : 1.8}
      lightningFrame={finalJump ? 200 : undefined}
      coldTint
    >
      {!finalJump ? (
        <>
          <BedroomNightBg windowLocked eerieShadowOutside />
          {/* Eerie pale eyes peeking from under the bed */}
          <circle cx={230} cy={1172} r={8} fill="#EF4444" />
          <circle cx={268} cy={1172} r={8} fill="#EF4444" />
          <HorrorChibi
            role="kuya"
            expression="terrified"
            leftArm="tremble"
            rightArm="tremble"
            x={700}
            y={1080}
            scale={1.12}
            coldChill
            tremble
            seed={58}
          />
        </>
      ) : (
        <>
          <UnderBedShadowFinale />
          <HorrorChibi
            role="kuya"
            expression="terrified"
            leftArm="tremble"
            rightArm="tremble"
            x={540}
            y={1145}
            scale={1.25}
            coldChill
            tremble
            seed={59}
          />
        </>
      )}
    </SceneCamera>
  );
};
