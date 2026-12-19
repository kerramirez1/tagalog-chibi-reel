import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useCurrentFrame } from 'remotion';
import {
  getAgedWoodTexture,
  getCapizWindowTexture,
  getContactShadowTexture,
  getDustPuffTexture,
  getNipaThatchTexture,
  getPalmFrondTexture,
  getPlasterTexture,
  getRizalSkyTexture,
  getSparkleTexture,
  getSunbeamTexture,
  RizalSkyVariant,
} from '../rizalTextures';
import { clamp01, easeOutCubic, hash01, squashStretch } from '../motion';

export const RizalSkyDome: React.FC<{ variant: RizalSkyVariant }> = ({ variant }) => {
  const tex = useMemo(() => getRizalSkyTexture(variant), [variant]);
  return (
    <mesh position={[0, 0, 0]} scale={[-1, 1, 1]}>
      <sphereGeometry args={[95, 18, 12]} />
      <meshBasicMaterial map={tex} side={THREE.BackSide} fog={false} />
    </mesh>
  );
};

export const ContactBlob: React.FC<{
  position: [number, number, number];
  scale?: [number, number];
  opacity?: number;
}> = ({ position, scale = [1.2, 1.2], opacity = 0.52 }) => {
  const tex = useMemo(() => getContactShadowTexture(), []);
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[scale[0], scale[1]]} />
      <meshBasicMaterial map={tex} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
};

export const PalmTree: React.FC<{
  position: [number, number, number];
  scale?: number;
  seed?: number;
  tint?: string;
}> = ({ position, scale = 1, seed = 1, tint = '#ffffff' }) => {
  const frame = useCurrentFrame();
  const barkTex = useMemo(() => getAgedWoodTexture('palm_bark', '#7d5a3b', '#4b331d', 1, 3), []);
  const frondTex = useMemo(() => getPalmFrondTexture(), []);
  const sway = Math.sin(frame * 0.045 + seed * 1.8) * 0.055;
  const lagSway = Math.sin(Math.max(0, frame - 4) * 0.045 + seed * 1.8) * 0.065;

  return (
    <group position={position} scale={[scale, scale, scale]}>
      <ContactBlob position={[0, 0.02, 0]} scale={[1.6, 1.2]} opacity={0.44} />
      {/* Slightly curved 2-segment trunk */}
      <mesh position={[0.04, 1.0, 0]} rotation={[0, 0, -0.06 + sway * 0.25]}>
        <cylinderGeometry args={[0.13, 0.2, 2.05, 8]} />
        <meshLambertMaterial map={barkTex} color={tint} />
      </mesh>
      <group position={[0.1, 1.98, 0]} rotation={[0, 0, -0.04 + sway * 0.45]}>
        <mesh position={[0.02, 0.9, 0]}>
          <cylinderGeometry args={[0.09, 0.13, 1.85, 8]} />
          <meshLambertMaterial map={barkTex} color={tint} />
        </mesh>
        {/* Frond crown with delayed sway follow-through */}
        <group position={[0.02, 1.82, 0]} rotation={[lagSway * 0.6, seed * 0.9, lagSway]}>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const ang = (i / 6) * Math.PI * 2;
            const droop = 1.92 + Math.sin(frame * 0.06 + seed + i) * 0.06;
            return (
              <group key={i} rotation={[0, ang, 0]}>
                <mesh position={[0, 0.02, 0.88]} rotation={[droop, 0, 0]}>
                  <planeGeometry args={[0.92, 2.05]} />
                  <meshLambertMaterial
                    map={frondTex}
                    color={tint}
                    alphaTest={0.35}
                    side={THREE.DoubleSide}
                  />
                </mesh>
              </group>
            );
          })}
        </group>
      </group>
    </group>
  );
};

export const ColonialBuilding: React.FC<{
  kind: 'bahay' | 'school' | 'hospital';
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  popProgress?: number; // 0..1+ spring value (overshoots cleanly!)
  impactDust?: number; // 0..1 dust puff intensity on landing
}> = ({ kind, position, rotationY = 0, scale = 1, popProgress = 1, impactDust = 0 }) => {
  const plasterTex = useMemo(
    () =>
      getPlasterTexture(
        kind === 'hospital' ? 'hosp' : 'bahay',
        kind === 'hospital' ? '#f5efe1' : '#eadbc0',
        '#c7ad87',
        2,
        1
      ),
    [kind]
  );
  const woodTex = useMemo(() => getAgedWoodTexture('bldg_wood', '#7d4f2d', '#452813', 2, 1), []);
  const nipaTex = useMemo(() => getNipaThatchTexture(3, 2), []);
  const capizTex = useMemo(() => getCapizWindowTexture(), []);
  const dustTex = useMemo(() => getDustPuffTexture(), []);

  if (popProgress <= 0.005) return null;

  const stretch = Math.max(-0.22, Math.min(0.28, (popProgress - 1) * 0.9));
  const { sx, sy } = squashStretch(stretch);
  const visScale = Math.max(0.01, popProgress);

  const w = kind === 'school' ? 2.55 : kind === 'hospital' ? 2.35 : 2.1;
  const h = kind === 'bahay' ? 1.85 : 1.55;
  const d = 1.65;

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
      <ContactBlob position={[0, 0.02, 0]} scale={[w * 1.38, d * 1.4]} opacity={0.48 * clamp01(visScale)} />

      {/* Grounded pop-up building body */}
      <group scale={[sx * visScale, sy * visScale, visScale]}>
        {/* Stone/plaster base */}
        <mesh position={[0, h * 0.25, 0]}>
          <boxGeometry args={[w, h * 0.5, d]} />
          <meshLambertMaterial map={plasterTex} />
        </mesh>
        {/* Warm aged wood upper story */}
        <mesh position={[0, h * 0.75, 0]}>
          <boxGeometry args={[w * 1.04, h * 0.52, d * 1.04]} />
          <meshLambertMaterial map={woodTex} />
        </mesh>
        {/* Doorway */}
        <mesh position={[0, 0.42, d * 0.51]}>
          <planeGeometry args={[0.52, 0.84]} />
          <meshBasicMaterial color="#3b2210" />
        </mesh>
        {/* Authentic Capiz Windows */}
        {[-w * 0.3, w * 0.3].map((wx, idx) => (
          <mesh key={idx} position={[wx, h * 0.76, d * 0.53]}>
            <planeGeometry args={[0.46, 0.52]} />
            <meshBasicMaterial map={capizTex} />
          </mesh>
        ))}
        {/* Layered Nipa Thatch Pitched Roof */}
        <mesh position={[0, h + 0.55, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[Math.max(w, d) * 0.82, 1.15, 4]} />
          <meshLambertMaterial map={nipaTex} />
        </mesh>

        {/* Hospital Red Cross Emblem */}
        {kind === 'hospital' && (
          <group position={[0, h * 0.76, d * 0.54]}>
            <mesh>
              <planeGeometry args={[0.46, 0.46]} />
              <meshBasicMaterial color="#fff9f0" />
            </mesh>
            <mesh position={[0, 0, 0.01]}>
              <boxGeometry args={[0.28, 0.09, 0.01]} />
              <meshBasicMaterial color="#b91c1c" />
            </mesh>
            <mesh position={[0, 0, 0.01]}>
              <boxGeometry args={[0.09, 0.28, 0.01]} />
              <meshBasicMaterial color="#b91c1c" />
            </mesh>
          </group>
        )}

        {/* School tiny wooden flagpole */}
        {kind === 'school' && (
          <group position={[w * 0.55, 0, d * 0.45]}>
            <mesh position={[0, 1.3, 0]}>
              <cylinderGeometry args={[0.03, 0.04, 2.6, 6]} />
              <meshLambertMaterial color="#4a2e16" />
            </mesh>
            <mesh position={[0.22, 2.35, 0]}>
              <planeGeometry args={[0.44, 0.28]} />
              <meshBasicMaterial color="#f5e6c4" side={THREE.DoubleSide} />
            </mesh>
          </group>
        )}
      </group>

      {/* Landing Dust Puffs */}
      {impactDust > 0.01 &&
        [-0.9, -0.3, 0.3, 0.9].map((dx, i) => {
          const p = easeOutCubic(1 - impactDust);
          return (
            <mesh
              key={i}
              position={[dx * (1 + p * 0.55), 0.16 + p * 0.38, d * 0.55]}
              scale={[0.45 + p * 0.7, 0.38 + p * 0.5, 1]}
            >
              <planeGeometry args={[1, 1]} />
              <meshBasicMaterial
                map={dustTex}
                transparent
                opacity={impactDust * 0.68}
                depthWrite={false}
              />
            </mesh>
          );
        })}
    </group>
  );
};

export const DustMotes: React.FC<{
  count?: number;
  spread?: [number, number, number];
  origin?: [number, number, number];
  color?: string;
  seed?: number;
}> = ({ count = 16, spread = [4.5, 3.2, 3.5], origin = [0, 1.8, 0.4], color = '#fff2c2', seed = 1 }) => {
  const frame = useCurrentFrame();
  const tex = useMemo(() => getSparkleTexture(), []);
  return (
    <group>
      {Array.from({ length: count }).map((_, i) => {
        const bx = (hash01(i * 3.1 + seed) - 0.5) * spread[0] + origin[0];
        const by = (hash01(i * 5.7 + seed) - 0.5) * spread[1] + origin[1];
        const bz = (hash01(i * 7.3 + seed) - 0.5) * spread[2] + origin[2];
        const driftX = Math.sin(frame * 0.025 + i * 1.3 + seed) * 0.28;
        const driftY = ((frame * 0.008 + hash01(i * 2.1 + seed)) % 1) * 0.9 - 0.45;
        const pulse = 0.45 + 0.55 * Math.abs(Math.sin(frame * 0.06 + i * 2.7));
        const sz = 0.07 + hash01(i * 9.1 + seed) * 0.08;
        return (
          <mesh key={i} position={[bx + driftX, by + driftY, bz]}>
            <planeGeometry args={[sz, sz]} />
            <meshBasicMaterial
              map={tex}
              color={color}
              transparent
              opacity={pulse * 0.68}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        );
      })}
    </group>
  );
};

export const SunbeamShaft: React.FC<{
  position: [number, number, number];
  rotationZ?: number;
  width?: number;
  height?: number;
  opacity?: number;
}> = ({ position, rotationZ = -0.35, width = 2.4, height = 6.5, opacity = 0.42 }) => {
  const tex = useMemo(() => getSunbeamTexture(), []);
  return (
    <mesh position={position} rotation={[0, 0, rotationZ]}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial
        map={tex}
        transparent
        opacity={opacity}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
};
