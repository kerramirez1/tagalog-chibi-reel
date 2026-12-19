import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useCurrentFrame } from 'remotion';
import { RizalShot } from '../rizalTimeline';
import {
  getAgedWoodTexture,
  getCapizWindowTexture,
  getLetterTexture,
  getLotteryTicketTexture,
  getPlasterTexture,
  getScaleLabelTexture,
  getSparkleTexture,
} from '../rizalTextures';
import {
  anticipateOvershoot,
  arcVec3,
  clamp01,
  dampedSpring,
  easeOutCubic,
  hash01,
  impactPulse,
  squashStretch,
} from '../motion';
import { RizalStickmanRig } from '../RizalStickmanRig';
import { ContactBlob, DustMotes, RizalSkyDome, SunbeamShaft } from './RizalCommonProps';

export const DeskWorld: React.FC<{
  shot: RizalShot;
  camPos: [number, number, number];
}> = ({ shot, camPos }) => {
  const frame = useCurrentFrame();
  const localF = Math.max(0, frame - shot.startFrame);

  const deskTex = useMemo(() => getAgedWoodTexture('desk_mahogany', '#693c1e', '#3a1d0b', 3, 2), []);
  const wallTex = useMemo(() => getPlasterTexture('desk_wall', '#e6d3b2', '#bfa179', 3, 2), []);
  const capizTex = useMemo(() => getCapizWindowTexture(), []);
  const sparkleTex = useMemo(() => getSparkleTexture(), []);

  // Ticket textures (cached per state)
  const ticketPlain4 = useMemo(() => getLotteryTicketTexture({ digitsShown: 4, stamped: false, glowGold: false }), []);
  const ticketGold4 = useMemo(() => getLotteryTicketTexture({ digitsShown: 4, stamped: false, glowGold: true }), []);
  const ticketStamped = useMemo(() => getLotteryTicketTexture({ digitsShown: 4, stamped: true, glowGold: true }), []);
  const ticketD0 = useMemo(() => getLotteryTicketTexture({ digitsShown: 0 }), []);
  const ticketD1 = useMemo(() => getLotteryTicketTexture({ digitsShown: 1 }), []);
  const ticketD2 = useMemo(() => getLotteryTicketTexture({ digitsShown: 2 }), []);
  const ticketD3 = useMemo(() => getLotteryTicketTexture({ digitsShown: 3 }), []);

  const label6000 = useMemo(() => getScaleLabelTexture('₱6,000', 'PREMYO • 1892', false), []);
  const labelMillions = useMemo(() => getScaleLabelTexture('MILYON!', 'HALAGA NGAYON', true), []);
  const letterAma = useMemo(
    () =>
      getLetterTexture(
        'PARA KAY AMA',
        'Dapitan • 1892',
        ['Mahal kong Tatay,', 'Bahagi ng aking', 'napanalunan sa', 'lotto para sa inyo.'],
        '— Jose'
      ),
    []
  );

  // Shot 6 (rs06_ticket_9736): Equilor slides ticket in on curved arc + staggered 9-7-3-6 reveal (f1272..f1310)
  let eqDigits = 4;
  let ticketPos: [number, number, number] = [0, 1.07, 0.25];
  let ticketRot: [number, number, number] = [-1.08, 0, -0.04];
  let ticketMap = ticketGold4;
  let ticketScale = 1.0;

  if (shot.id === 'rs01_hook_ticket') {
    const pulse = 1 + Math.sin(localF * 0.08) * 0.025;
    ticketPos = [0, 1.18 + Math.sin(localF * 0.06) * 0.03, 0.3];
    ticketRot = [-0.62, Math.sin(localF * 0.04) * 0.06, -0.04];
    ticketMap = ticketGold4;
    ticketScale = 1.08 * pulse;
  } else if (shot.id === 'rs06_ticket_9736') {
    const slideT = anticipateOvershoot(Math.max(0, localF - 32), {
      anticipationFrames: 6,
      actionFrames: 16,
      anticipationAmt: 0.06,
      overshootAmt: 0.08,
    });
    const clampedSlide = Math.max(0, Math.min(1.12, slideT));
    ticketPos = arcVec3([-1.2, 1.56, 0.25], [0, 1.48, 0.36], Math.min(1, clampedSlide), 0.16);
    if (clampedSlide > 1) ticketPos[0] += (clampedSlide - 1) * 0.45;
    ticketRot = [-0.22, 0, -0.06 + 0.05 * clamp01(slideT)];

    // Exact digits synced to "9736" spoken at f1272..f1310 (localF = 215..253)
    if (frame < 1272) {
      eqDigits = 0;
      ticketMap = ticketD0;
    } else if (frame < 1281) {
      eqDigits = 1;
      ticketMap = ticketD1;
    } else if (frame < 1290) {
      eqDigits = 2;
      ticketMap = ticketD2;
    } else if (frame < 1299) {
      eqDigits = 3;
      ticketMap = ticketD3;
    } else {
      eqDigits = 4;
      ticketMap = ticketGold4;
    }
    const popDigit =
      frame >= 1272 && frame <= 1320
        ? Math.max(
            0,
            ...[1272, 1281, 1290, 1299].map((df) =>
              frame >= df && frame < df + 8 ? Math.sin(((frame - df) / 8) * Math.PI) * 0.09 : 0
            )
          )
        : 0;
    ticketScale = 0.96 + popDigit;
    void eqDigits;
  } else if (shot.id === 'rs07_win_result') {
    // Win stamp hit at f1430 ("Nanalo sila!", localF = 105)
    const impactF = 1430;
    const squashAmt = impactPulse(frame, impactF, 0.14, 0.28);
    ticketMap = frame >= impactF ? ticketStamped : ticketPlain4;
    ticketPos = [0, 1.48, 0.36];
    ticketRot = [-0.22, 0, -0.02];
    ticketScale = 0.98 * (1 - squashAmt * 0.45);
  }

  // Stamp animation in Shot 7 (rs07_win_result)
  const stampHitF = 1430;
  const stampDrop =
    shot.id === 'rs07_win_result'
      ? frame < stampHitF - 14
        ? 2.8
        : frame < stampHitF
        ? 2.8 - 1.6 * easeOutCubic((frame - (stampHitF - 14)) / 14) + Math.sin(clamp01((frame - (stampHitF - 20)) / 6) * Math.PI) * 0.32
        : 1.24 + (frame >= stampHitF + 26 ? easeOutCubic(Math.min(1, (frame - (stampHitF + 26)) / 18)) * 0.75 : 0)
      : 2.8;

  // Sparkle burst after stamp impact
  const burstProgress = shot.id === 'rs07_win_result' ? clamp01((frame - stampHitF) / 38) : 0;

  return (
    <group>
      <RizalSkyDome variant={shot.mood === 'desk_gold' ? 'golden' : 'morning'} />

      {/* Warm plaster study wall */}
      <mesh position={[0, 2.3, -2.5]}>
        <boxGeometry args={[12, 6.2, 0.25]} />
        <meshLambertMaterial map={wallTex} />
      </mesh>

      {/* Subtle Capiz Window light panel on upper right wall */}
      <group position={[1.45, 2.75, -2.32]}>
        <mesh>
          <planeGeometry args={[1.6, 2.0]} />
          <meshBasicMaterial map={capizTex} />
        </mesh>
      </group>

      {/* Diagonal golden sunlight shaft across desk */}
      <SunbeamShaft position={[0.45, 2.55, -0.9]} rotationZ={0.34} width={2.8} height={6.2} opacity={0.36} />

      {/* Mahogany Writing Desk */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.45, 0.2]}>
          <boxGeometry args={[6.2, 0.9, 3.2]} />
          <meshLambertMaterial map={deskTex} />
        </mesh>
        <mesh position={[0, 0.92, 0.2]}>
          <boxGeometry args={[6.4, 0.08, 3.4]} />
          <meshLambertMaterial color="#42230f" />
        </mesh>
      </group>

      {/* Antique Brass Inkwell + Quill Pen (on desk edge) */}
      <group position={[1.05, 0.96, -0.45]}>
        <ContactBlob position={[0, 0.01, 0]} scale={[0.55, 0.55]} opacity={0.5} />
        <mesh position={[0, 0.12, 0]}>
          <cylinderGeometry args={[0.12, 0.16, 0.24, 12]} />
          <meshPhongMaterial color="#b4832c" shininess={70} />
        </mesh>
        {/* Angled quill feather with gentle breeze sway */}
        <group position={[0, 0.24, 0]} rotation={[0.12, 0, -0.32 + Math.sin(frame * 0.05) * 0.04]}>
          <mesh position={[0, 0.28, 0]}>
            <cylinderGeometry args={[0.01, 0.016, 0.58, 6]} />
            <meshLambertMaterial color="#e8dfc5" />
          </mesh>
          <mesh position={[0.03, 0.42, 0]} rotation={[0, 0, -0.1]}>
            <planeGeometry args={[0.16, 0.42]} />
            <meshBasicMaterial color="#fbf6eb" side={THREE.DoubleSide} />
          </mesh>
        </group>
      </group>

      {/* Shot 1: Hook — Glowing Rizal silhouette standee + Lottery Ticket 9736 */}
      {shot.id === 'rs01_hook_ticket' && (
        <group>
          <RizalStickmanRig
            role="rizal_suit"
            position={[-0.78, 0.96, -0.82]}
            camPos={camPos}
            scale={0.82}
            expression="gentle_smile"
            leftArm="behind_back"
            rightArm="hold_ticket"
            popSymbol="?"
            seed={1}
          />
          <group position={[0.04, 1.52 + Math.sin(localF * 0.06) * 0.03, 0.32]} rotation={[-0.2, -0.04, -0.03]} scale={[ticketScale * 0.82, ticketScale * 0.82, 1]}>
            <ContactBlob position={[0, -0.52, -0.08]} scale={[1.8, 0.8]} opacity={0.35} />
            <mesh>
              <planeGeometry args={[1.68, 0.98]} />
              <meshBasicMaterial map={ticketMap} toneMapped={false} />
            </mesh>
          </group>
        </group>
      )}

      {/* Shot 6: Francisco Equilor sliding ticket 9736 */}
      {shot.id === 'rs06_ticket_9736' && (
        <group>
          <RizalStickmanRig
            role="equilor"
            position={[-0.75, 0.96, -0.92]}
            camPos={camPos}
            scale={0.86}
            expression="happy"
            leftArm="down"
            rightArm="give"
            seed={2}
          />
          <group position={ticketPos} rotation={ticketRot} scale={[ticketScale, ticketScale, 1]}>
            <mesh>
              <planeGeometry args={[1.72, 1.0]} />
              <meshBasicMaterial map={ticketMap} toneMapped={false} />
            </mesh>
          </group>
        </group>
      )}

      {/* Shot 7: Win Result — 2ND PRIZE ₱6,000 stamp hit-stop */}
      {shot.id === 'rs07_win_result' && (
        <group>
          <RizalStickmanRig
            role="rizal_suit"
            position={[0.0, 0.96, -1.15]}
            camPos={camPos}
            scale={0.84}
            expression={frame >= stampHitF ? 'surprised' : 'calm'}
            leftArm={frame >= stampHitF ? 'raise_hand' : 'down'}
            rightArm={frame >= stampHitF ? 'raise_hand' : 'down'}
            squash={impactPulse(frame, stampHitF, 0.14, 0.25)}
            seed={3}
          />
          <group position={ticketPos} rotation={ticketRot} scale={[ticketScale, ticketScale, 1]}>
            <mesh>
              <planeGeometry args={[1.78, 1.04]} />
              <meshBasicMaterial map={ticketMap} toneMapped={false} />
            </mesh>
          </group>

          {/* Descending vintage wooden/brass WIN stamp lifted right of text */}
          {frame >= stampHitF - 22 && frame < stampHitF + 48 && (
            <group position={[0.62, stampDrop + 0.35, 0.62]}>
              <mesh position={[0, 0.16, 0]}>
                <cylinderGeometry args={[0.08, 0.1, 0.3, 10]} />
                <meshLambertMaterial color="#7f1d1d" />
              </mesh>
              <mesh>
                <boxGeometry args={[0.34, 0.08, 0.24]} />
                <meshPhongMaterial color="#d4a34c" shininess={70} />
              </mesh>
            </group>
          )}

          {/* Radiant gold sparkle burst on win impact */}
          {burstProgress > 0 && burstProgress < 1 && (
            <group position={[0, 1.25, 0.55]}>
              {Array.from({ length: 14 }).map((_, i) => {
                const ang = (i / 14) * Math.PI * 2;
                const rad = easeOutCubic(burstProgress) * (1.2 + hash01(i * 5) * 0.55);
                return (
                  <mesh
                    key={i}
                    position={[Math.cos(ang) * rad, Math.sin(ang) * rad * 0.85, 0]}
                    scale={[0.26, 0.26, 1]}
                  >
                    <planeGeometry args={[1, 1]} />
                    <meshBasicMaterial
                      map={sparkleTex}
                      color="#ffe57a"
                      transparent
                      opacity={(1 - burstProgress) * 0.95}
                      depthWrite={false}
                      blending={THREE.AdditiveBlending}
                    />
                  </mesh>
                );
              })}
            </group>
          )}
        </group>
      )}

      {/* Shot 8: Scale Comparison — Vintage peso coin stacks rising smoothly -> Millions today */}
      {shot.id === 'rs08_scale_millions' && (
        <group>
          {/* Left stack: ₱6,000 (1892) */}
          <group position={[-0.68, 0.96, 0.05]}>
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const p = dampedSpring(Math.max(0, localF - i * 4), { stiffness: 250, damping: 14 });
              const { sx, sy } = squashStretch((p - 1) * 0.6);
              return (
                <mesh
                  key={i}
                  position={[0, 0.06 + i * 0.12 * Math.max(0, p), 0]}
                  scale={[sx, sy, 1]}
                >
                  <cylinderGeometry args={[0.26, 0.26, 0.1, 14]} />
                  <meshPhongMaterial color="#d4a34c" shininess={80} />
                </mesh>
              );
            })}
            <mesh position={[0, 1.28, 0.05]} scale={[dampedSpring(localF - 10, { stiffness: 220, damping: 15 }), dampedSpring(localF - 10, { stiffness: 220, damping: 15 }), 1]}>
              <planeGeometry args={[1.18, 0.5]} />
              <meshBasicMaterial map={label6000} toneMapped={false} />
            </mesh>
          </group>

          {/* Right towering glowing stack: Millions Today */}
          <group position={[0.68, 0.96, 0.05]}>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => {
              const start = 58 + i * 3;
              const p = dampedSpring(Math.max(0, localF - start), { stiffness: 260, damping: 13 });
              if (p <= 0.01) return null;
              return (
                <mesh key={i} position={[0, 0.06 + i * 0.12 * p, 0]}>
                  <cylinderGeometry args={[0.28, 0.28, 0.1, 14]} />
                  <meshPhongMaterial color="#facc15" emissive="#b45309" emissiveIntensity={0.28} shininess={90} />
                </mesh>
              );
            })}
            {localF >= 68 && (
              <mesh position={[0, 1.92, 0.05]} scale={[dampedSpring(localF - 68, { stiffness: 240, damping: 13 }), dampedSpring(localF - 68, { stiffness: 240, damping: 13 }), 1]}>
                <planeGeometry args={[1.22, 0.52]} />
                <meshBasicMaterial map={labelMillions} toneMapped={false} />
              </mesh>
            )}
          </group>
        </group>
      )}

      {/* Shot 11a: Letter "Para kay Ama" (before wipe to Dapitan villagers) */}
      {shot.id === 'rs11_give_father_town' && (
        <group>
          <RizalStickmanRig
            role="rizal_dapitan"
            position={[-0.7, 0.96, -0.9]}
            camPos={camPos}
            scale={0.84}
            expression="gentle_smile"
            leftArm="down"
            rightArm="give"
            seed={11}
          />
          <group
            position={arcVec3([0.55, 2.02, 0.3], [0.1, 1.72, 0.36], easeOutCubic(Math.min(1, localF / 24)), 0.18)}
            rotation={[-0.14, 0, -0.04 + (1 - easeOutCubic(Math.min(1, localF / 24))) * 0.12]}
          >
            <mesh>
              <planeGeometry args={[1.08, 1.35]} />
              <meshBasicMaterial map={letterAma} toneMapped={false} />
            </mesh>
          </group>
        </group>
      )}

      <DustMotes count={14} spread={[4.5, 2.8, 2.5]} origin={[0, 1.8, -0.3]} color="#fff1c4" seed={18} />
    </group>
  );
};
