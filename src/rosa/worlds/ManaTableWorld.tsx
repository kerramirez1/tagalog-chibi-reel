import React, { useMemo } from 'react';
import { useCurrentFrame } from 'remotion';
import { getWarmHomePlasterTexture } from '../../marco/marcoTextures';
import { getWoodPlankTexture } from '../../pedro/textures';
import {
  getManaCalendarTexture,
  getManaChatCardTexture,
  getManilaEnvelopeTexture,
} from '../rosaTextures';
import { RosaShot } from '../rosaTimeline';
import { RosaRole, RosaStickmanRig } from '../RosaStickmanRig';
import { PaintedHomeBackdrop, RosaDiningTable, RosaWoodenChair } from './RosaProps';

interface WorldProps {
  shot: RosaShot;
  camPos: [number, number, number];
}

export const ManaTableWorld: React.FC<WorldProps> = ({ shot, camPos }) => {
  const floorTex = useMemo(() => getWoodPlankTexture('mana_floor', '#6e4526', '#382010', 4, 4), []);
  const wallTex = useMemo(() => getWarmHomePlasterTexture(), []);
  const envTex = useMemo(() => getManilaEnvelopeTexture(), []);
  const cal0 = useMemo(() => getManaCalendarTexture(0), []);
  const cal1 = useMemo(() => getManaCalendarTexture(1), []);
  const cal2 = useMemo(() => getManaCalendarTexture(2), []);
  const cal3 = useMemo(() => getManaCalendarTexture(3), []);
  const chatFullTex = useMemo(() => getManaChatCardTexture('full_messages'), []);
  const chatInviteTex = useMemo(() => getManaChatCardTexture('invite'), []);

  const frame = useCurrentFrame();
  const sid = shot.id;
  const isSilenceOrTear =
    sid === 'r21_house_silence' || sid === 'r23_bunso_cries' || sid === 'r28_heads_bowed';
  const isPhoneView =
    sid === 'r25_old_phone_chat' || sid === 'r26_chat_scroll' || sid === 'r27_only_one_reply';

  // Progressively write Ricardo -> Lorna -> Mario onto the calendar during r17_write_days
  let calTex = cal0;
  if (sid === 'r17_write_days') {
    if (frame >= 3233) calTex = cal3;
    else if (frame >= 3152) calTex = cal2;
    else if (frame >= 3067) calTex = cal1;
  } else if (
    sid === 'r18_siblings_confused' ||
    sid === 'r19_ito_na_nga' ||
    sid === 'r20_remove_glasses' ||
    sid === 'r21_house_silence' ||
    sid === 'r22_just_dinner' ||
    sid === 'r23_bunso_cries' ||
    sid === 'r24_wipes_tears' ||
    sid === 'r28_heads_bowed'
  ) {
    calTex = cal3;
  }

  // Siblings sit on real wooden chairs around left, center-left, center-right, right
  const leftCrowd: Array<{ role: RosaRole; x: number }> = [
    { role: 'mario', x: -1.38 },
    { role: 'sib_blue', x: -0.78 },
  ];
  const rightCrowd: Array<{ role: RosaRole; x: number }> = [
    { role: 'sib_green', x: 0.72 },
    { role: 'ricardo', x: 1.32 },
  ];

  const rosaGlasses =
    sid === 'r15_brown_envelope' ||
    sid === 'r16_old_calendar' ||
    sid === 'r17_write_days' ||
    sid === 'r18_siblings_confused' ||
    sid === 'r19_ito_na_nga';

  return (
    <group>
      <PaintedHomeBackdrop
        wallTex={wallTex}
        floorTex={floorTex}
        wallColor={isSilenceOrTear ? '#94a3b8' : isPhoneView ? '#64748b' : '#ffffff'}
        wainscotColor={isSilenceOrTear || isPhoneView ? '#1e293b' : '#4a2c17'}
        windowColor={isSilenceOrTear || isPhoneView ? '#1e3a8a' : '#fef3c7'}
      />

      {/* Long Ancestral Inheritance Table */}
      <RosaDiningTable position={[0, 0, -0.1]} width={3.2} depth={1.2} />

      {/* Manila Envelope Prop (r15) */}
      {sid === 'r15_brown_envelope' && (
        <mesh position={[-0.05, 0.88, 0.14]} rotation={[-Math.PI / 2, 0, 0.12]}>
          <planeGeometry args={[0.52, 0.68]} />
          <meshBasicMaterial map={envTex} />
        </mesh>
      )}

      {/* Open Calendar Prop on Center Table (r16 - r28) */}
      {sid !== 'r15_brown_envelope' && !isPhoneView && (
        <mesh position={[0.02, 0.88, 0.14]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.78, 0.58]} />
          <meshBasicMaterial map={calTex} />
        </mesh>
      )}

      {/* Tiny Resting Reading Glasses on Table after r20_remove_glasses */}
      {!rosaGlasses && !isPhoneView && sid !== 'r15_brown_envelope' && (
        <mesh position={[-0.45, 0.89, 0.2]}>
          <boxGeometry args={[0.2, 0.03, 0.08]} />
          <meshLambertMaterial color="#78350f" />
        </mesh>
      )}

      {/* Background Dining Chairs + Characters at Floor y=0 */}
      <RosaWoodenChair position={[-0.05, 0, -1.04]} />
      {leftCrowd.map((c) => (
        <RosaWoodenChair key={`ch_${c.role}`} position={[c.x, 0, -0.96]} />
      ))}
      {rightCrowd.map((c) => (
        <RosaWoodenChair key={`ch_${c.role}`} position={[c.x, 0, -0.96]} />
      ))}

      {/* Aling Rosa Seated Center Behind Table */}
      <RosaStickmanRig
        role="rosa"
        position={[-0.05, 0, -0.98]}
        camPos={camPos}
        scale={0.95}
        sitting
        glasses={rosaGlasses}
        expression={
          sid === 'r15_brown_envelope' || sid === 'r16_old_calendar' || sid === 'r17_write_days'
            ? 'warm_smile'
            : sid === 'r24_wipes_tears' || sid === 'r25_old_phone_chat' || sid === 'r26_chat_scroll'
            ? 'warm_smile'
            : sid === 'r22_just_dinner' || sid === 'r20_remove_glasses'
            ? 'sad'
            : 'plead'
        }
        leftArm={sid === 'r24_wipes_tears' ? 'wipe_tears' : 'down'}
        rightArm={
          isPhoneView
            ? 'hold_phone'
            : sid === 'r17_write_days'
            ? 'write'
            : sid === 'r20_remove_glasses' || sid === 'r22_just_dinner'
            ? 'plead'
            : 'down'
        }
        heldProp={isPhoneView ? 'phone' : sid === 'r17_write_days' ? 'pen' : null}
        tears={
          sid === 'r20_remove_glasses' ||
          sid === 'r22_just_dinner' ||
          sid === 'r24_wipes_tears' ||
          sid === 'r26_chat_scroll'
        }
        speakingRole={shot.speaker === 'rosa' ? 'rosa' : undefined}
        seed={7}
      />

      {/* Seated Siblings Left (Mario bunso + Sibling) */}
      {!isPhoneView &&
        leftCrowd.map((c, idx) => (
          <RosaStickmanRig
            key={c.role}
            role={c.role}
            position={[c.x, 0, -0.92]}
            camPos={camPos}
            scale={0.9}
            sitting
            expression={
              sid === 'r23_bunso_cries' && c.role === 'mario'
                ? 'crying'
                : sid === 'r28_heads_bowed' || sid === 'r21_house_silence' || sid === 'r22_just_dinner'
                ? 'guilty'
                : sid === 'r15_brown_envelope'
                ? 'greedy'
                : 'neutral'
            }
            tears={
              (c.role === 'mario' &&
                (sid === 'r23_bunso_cries' || sid === 'r28_heads_bowed')) ||
              sid === 'r28_heads_bowed'
            }
            leftArm="down"
            rightArm={sid === 'r23_bunso_cries' && c.role === 'mario' ? 'wipe_tears' : 'down'}
            speakingRole={c.role === 'mario' && shot.speaker === 'mario' ? 'mario' : undefined}
            seed={30 + idx}
          />
        ))}

      {/* Seated Siblings Right (Lorna/Sibling + Ricardo panganay) */}
      {!isPhoneView &&
        rightCrowd.map((c, idx) => (
          <RosaStickmanRig
            key={c.role}
            role={c.role}
            position={[c.x, 0, -0.92]}
            camPos={camPos}
            scale={c.role === 'ricardo' ? 0.94 : 0.9}
            sitting
            glasses={c.role === 'ricardo'}
            expression={
              sid === 'r28_heads_bowed' || sid === 'r21_house_silence' || sid === 'r22_just_dinner'
                ? 'guilty'
                : sid === 'r18_siblings_confused'
                ? 'shocked'
                : sid === 'r15_brown_envelope'
                ? 'greedy'
                : 'neutral'
            }
            tears={sid === 'r28_heads_bowed'}
            leftArm="down"
            rightArm={sid === 'r18_siblings_confused' && c.role === 'ricardo' ? 'point' : 'down'}
            speakingRole={c.role === 'ricardo' && shot.speaker === 'ricardo' ? 'ricardo' : undefined}
            seed={40 + idx}
          />
        ))}

      {/* Huge Clear Phone Group Chat Thread Display during r25 - r27 */}
      {isPhoneView && (
        <mesh position={[0.65, 1.62, -0.35]}>
          <planeGeometry args={[1.08, 1.35]} />
          <meshBasicMaterial
            map={sid === 'r27_only_one_reply' ? chatInviteTex : chatFullTex}
          />
        </mesh>
      )}
    </group>
  );
};
