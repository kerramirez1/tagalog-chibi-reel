import React from 'react';
import { Composition } from 'remotion';
import { MainComposition } from './MainComposition';
import { TIMELINE } from './timelineData';
import { Pedro1844Composition } from './Pedro1844Composition';
import { PEDRO_TIMELINE } from './pedro/pedroTimeline';
import { MarcoComposition } from './MarcoComposition';
import { MARCO_TIMELINE } from './marco/marcoTimeline';
import { RosaComposition } from './RosaComposition';
import { ROSA_TIMELINE } from './rosa/rosaTimeline';
import { RizalLotto1892Composition } from './RizalLotto1892Composition';
import { RIZAL_TIMELINE } from './rizal/rizalTimeline';
import { KulasFishingFailComposition } from './KulasFishingFailComposition';
import { KULAS_TIMELINE } from './kulas/kulasTimeline';
import { StruckSevenTimesComposition } from './roy/StruckSevenTimesComposition';
import { ROY_TIMELINE } from './roy/royTimeline';
import { MaritesComposition } from './marites/MaritesComposition';
import { MARITES_TIMELINE } from './marites/maritesTimeline';
import { MarcoRestobarComposition } from './marcorestobar/MarcoRestobarComposition';
import { MARCO_RESTOBAR_TIMELINE } from './marcorestobar/marcoRestobarTimeline';
import { NapagiiwananComposition } from './napagiiwanan/NapagiiwananComposition';
import { NAPAGIIWANAN_TIMELINE } from './napagiiwanan/napagiiwananTimeline';
import { VasaComposition } from './vasa/VasaComposition';
import { VASA_TIMELINE } from './vasa/vasaTimeline';
import { PringlesComposition } from './pringles/PringlesComposition';
import { PringlesCssComposition } from './pringles-css/PringlesCssComposition';
import { CSS_TEST } from './pringles-css/timing';
import { PRINGLES_TIMELINE } from './pringles/pringlesTimeline';
import { SahodComposition } from './sahod/SahodComposition';
import { SAHOD_TIMELINE } from './sahod/sahodTimeline';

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
      <Composition
        id="MarcoGraduation"
        component={MarcoComposition}
        durationInFrames={MARCO_TIMELINE.totalFrames}
        fps={MARCO_TIMELINE.fps}
        width={1080}
        height={1920}
      />
      <Composition
        id="AlingRosaMana"
        component={RosaComposition}
        durationInFrames={ROSA_TIMELINE.totalFrames}
        fps={ROSA_TIMELINE.fps}
        width={1080}
        height={1920}
      />
      <Composition
        id="RizalLotto1892"
        component={RizalLotto1892Composition}
        durationInFrames={RIZAL_TIMELINE.totalFrames}
        fps={RIZAL_TIMELINE.fps}
        width={1080}
        height={1920}
      />
      <Composition
        id="KulasFishingFail"
        component={KulasFishingFailComposition}
        durationInFrames={KULAS_TIMELINE.totalFrames}
        fps={KULAS_TIMELINE.fps}
        width={1080}
        height={1920}
      />
      <Composition
        id="StruckSevenTimes"
        component={StruckSevenTimesComposition}
        durationInFrames={ROY_TIMELINE.totalFrames}
        fps={ROY_TIMELINE.fps}
        width={1080}
        height={1920}
      />
      <Composition
        id="MarcoRestobar"
        component={MarcoRestobarComposition}
        durationInFrames={MARCO_RESTOBAR_TIMELINE.totalFrames}
        fps={MARCO_RESTOBAR_TIMELINE.fps}
        width={1080}
        height={1920}
      />
      <Composition
        id="Napagiiwanan"
        component={NapagiiwananComposition}
        durationInFrames={NAPAGIIWANAN_TIMELINE.totalFrames}
        fps={NAPAGIIWANAN_TIMELINE.fps}
        width={1080}
        height={1920}
      />
      <Composition
        id="VasaWarship"
        component={VasaComposition}
        durationInFrames={VASA_TIMELINE.totalFrames}
        fps={VASA_TIMELINE.fps}
        width={1080}
        height={1920}
      />
      <Composition
        id="PringlesCanBurial"
        component={PringlesComposition}
        durationInFrames={PRINGLES_TIMELINE.totalFrames}
        fps={PRINGLES_TIMELINE.fps}
        width={1080}
        height={1920}
      />
      <Composition
        id="PringlesCssTest"
        component={PringlesCssComposition}
        durationInFrames={CSS_TEST.totalFrames}
        fps={CSS_TEST.fps}
        width={1080}
        height={1920}
      />
      <Composition
        id="SahodDumadaanLang"
        component={SahodComposition}
        durationInFrames={SAHOD_TIMELINE.totalFrames}
        fps={SAHOD_TIMELINE.fps}
        width={1080}
        height={1920}
      />
      <Composition
        id="MaritesAtAngTsinelas"
        component={MaritesComposition}
        durationInFrames={MARITES_TIMELINE.totalFrames}
        fps={MARITES_TIMELINE.fps}
        width={1080}
        height={1920}
      />
    </>
  );
};
