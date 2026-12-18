import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { TIMELINE } from './timelineData';
import { SubtitleOverlay } from './components/SubtitleOverlay';
import {
  Scene01BurolWide,
  Scene02UnderTable,
  Scene03KuyaShock,
  Scene04NicoReveal,
  Scene05Quezon2004,
  Scene06BaleteTree,
  Scene07LaundryTaguan,
  Scene08Counting100,
  Scene09NicoGone,
  Scene10SearchNight,
  Scene11NoSlippers,
  Scene12Albularyo,
  Scene13NanayRitual,
  Scene14RedShoeCloseUp,
  Scene15NanayDialogue,
  Scene16YearsPass22,
  Scene17TouchNico,
  Scene18ScarCloseUp,
  SceneProps,
} from './scenes/HorrorActsPart1';
import {
  Scene19NicoStory,
  Scene20OldWomanFlash,
  Scene21Goosebumps,
  Scene22Blackout,
  Scene23WindowNanay,
  Scene24KidsRunning,
  Scene25ElenaEnters,
  Scene26CabinetShoe,
  Scene27AuntDropsBag,
  Scene28PhotoAlbum,
  Scene29ElenaReveal,
  Scene30Realization,
  Scene31NicoStudying,
  Scene32SixPmWindows,
  Scene33LastNight100,
  Scene34OldWomanWindow,
  Scene35UnderBedEnding,
} from './scenes/HorrorActsPart2';

const SCENE_REGISTRY: Record<string, React.FC<SceneProps>> = {
  s01_burol_wide: Scene01BurolWide,
  s02_under_table: Scene02UnderTable,
  s03_kuya_shock: Scene03KuyaShock,
  s04_nico_reveal: Scene04NicoReveal,
  s05_quezon_2004: Scene05Quezon2004,
  s06_balete_tree: Scene06BaleteTree,
  s07_laundry_taguan: Scene07LaundryTaguan,
  s08_counting_100: Scene08Counting100,
  s09_nico_gone: Scene09NicoGone,
  s10_search_night: Scene10SearchNight,
  s11_no_slippers: Scene11NoSlippers,
  s12_albularyo: Scene12Albularyo,
  s13_nanay_ritual: Scene13NanayRitual,
  s14_red_shoe_closeup: Scene14RedShoeCloseUp,
  s15_nanay_dialogue: Scene15NanayDialogue,
  s16_22_years_pass: Scene16YearsPass22,
  s17_touch_nico: Scene17TouchNico,
  s18_scar_closeup: Scene18ScarCloseUp,
  s19_nico_story: Scene19NicoStory,
  s20_old_woman_flash: Scene20OldWomanFlash,
  s21_goosebumps: Scene21Goosebumps,
  s22_blackout: Scene22Blackout,
  s23_window_nanay: Scene23WindowNanay,
  s24_kids_running: Scene24KidsRunning,
  s25_elena_enters: Scene25ElenaEnters,
  s26_cabinet_shoe: Scene26CabinetShoe,
  s27_aunt_drops_bag: Scene27AuntDropsBag,
  s28_photo_album: Scene28PhotoAlbum,
  s29_elena_reveal: Scene29ElenaReveal,
  s30_realization: Scene30Realization,
  s31_nico_studying: Scene31NicoStudying,
  s32_six_pm_windows: Scene32SixPmWindows,
  s33_last_night_100: Scene33LastNight100,
  s34_old_woman_window: Scene34OldWomanWindow,
  s35_under_bed_ending: Scene35UnderBedEnding,
};

export const MainComposition: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#05060B' }}>
      <Audio src={staticFile(TIMELINE.audioFile)} />

      {TIMELINE.scenes.map((scene) => {
        const SceneComponent = SCENE_REGISTRY[scene.id];
        const durationFrames = Math.max(1, scene.endFrame - scene.startFrame);
        if (!SceneComponent) {
          return null;
        }
        return (
          <Sequence key={scene.id} from={scene.startFrame} durationInFrames={durationFrames}>
            <SceneComponent durationFrames={durationFrames} startFrame={scene.startFrame} />
          </Sequence>
        );
      })}

      <SubtitleOverlay
        wordTimecodes={TIMELINE.wordTimecodes}
        scenes={TIMELINE.scenes}
        positionBottom={320}
      />
    </AbsoluteFill>
  );
};
