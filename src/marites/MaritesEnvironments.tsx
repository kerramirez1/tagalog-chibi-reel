// MaritesEnvironments: Cozy Filipino bedroom at night (warm bedside lamps vs cool blue night shadows),
// shoe rack w/ size-8 gold slippers, handbag wardrobe, wedding photo, spinning stand fan (freezes!),
// cozy kitchen water-break counter, and motorcycle garage!
// Follows STYLE_BIBLE figure-ground separation: #181527 ink strictly on hero props; outline-free soft background!

import React, { useMemo } from 'react';
import * as THREE from 'three';
import {
  ContactShadow,
  FloatingMotes,
  OutlineMesh,
  VolumetricBeam,
  getToonMat,
  getWoodPlanksTex,
} from '../engine/ToonEnvironment';

/** Cozy Filipino patterned blanket CanvasTexture */
function getBlanketTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3b6ea5';
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#5f94cc';
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(0, y, 512, 22);
  }
  ctx.fillStyle = 'rgba(255, 240, 210, 0.25)';
  for (let x = 32; x < 512; x += 64) {
    for (let y = 32; y < 512; y += 64) {
      ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Folded white top sheet lip
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 512, 44);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 44, 512, 10);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Framed Wedding Photo CanvasTexture on bedroom wall */
function getWeddingPhotoTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fde68a'; ctx.fillRect(0, 0, 256, 192);
  ctx.fillStyle = '#fef3c7'; ctx.fillRect(16, 16, 224, 160);
  // Cute tiny bride & groom silhouettes
  ctx.fillStyle = '#181527';
  ctx.beginPath(); ctx.arc(96, 82, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(72, 108, 48, 60);
  ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#181527'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(160, 86, 23, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(136, 168); ctx.lineTo(150, 110); ctx.lineTo(170, 110); ctx.lineTo(184, 168); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fb7185'; ctx.font = 'bold 28px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('♥', 128, 52);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Shared Electric Stand Fan (freezes cleanly when `frozen = true`!) */
const StandFan: React.FC<{ position: [number, number, number]; frame: number; frozen?: boolean }> = ({
  position,
  frame,
  frozen = false,
}) => {
  const spin = frozen ? 0.35 : frame * 0.65;
  const headOsc = frozen ? 0 : Math.sin(frame * 0.04) * 0.25;
  return (
    <group position={position}>
      <ContactShadow position={[0, 0, 0]} size={[1.1, 0.8]} opacity={0.5} />
      <mesh position={[0, 0.08, 0]} material={getToonMat('#334155')}><cylinderGeometry args={[0.38, 0.44, 0.14, 14]} /></mesh>
      <mesh position={[0, 0.95, 0]} material={getToonMat('#94a3b8')}><cylinderGeometry args={[0.05, 0.07, 1.75, 10]} /></mesh>
      <group position={[0, 1.82, 0]} rotation={[0, headOsc, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={getToonMat('#475569')}><cylinderGeometry args={[0.14, 0.16, 0.24, 10]} /></mesh>
        {/* Fan cage ring */}
        <mesh position={[0, 0, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.42, 0.025, 8, 24]} />
          <meshToonMaterial color="#cbd5e1" />
        </mesh>
        {/* Spinning blades */}
        <group position={[0, 0, 0.12]} rotation={[0, 0, spin]}>
          {[0, 1, 2].map((bi) => (
            <mesh key={bi} rotation={[0, 0, (bi * Math.PI * 2) / 3]} position={[0, 0, 0]}>
              <boxGeometry args={[0.14, 0.68, 0.025]} />
              <meshToonMaterial color="#38bdf8" />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
};

/** ENV 1: Cozy Filipino Couple's Bedroom at Night */
export const FilipinoBedroomEnv: React.FC<{
  frame: number;
  frozen?: boolean; // stops fan + dims room for dramatic spotlight freeze!
  blanketLevel?: number; // 0 normal waist, 1 pulled up to Nestor's chin/head!
  showShoeRack?: boolean;
}> = ({ frame, frozen = false, blanketLevel = 0, showShoeRack = true }) => {
  const floorTex = useMemo(() => getWoodPlanksTex('#7d5a3b', '#422c1b', 8), []);
  const blanketTex = useMemo(() => getBlanketTex(), []);
  const weddingTex = useMemo(() => getWeddingPhotoTex(), []);
  const bedGeo = useMemo(() => new THREE.BoxGeometry(3.8, 0.56, 2.2), []);
  const headGeo = useMemo(() => new THREE.BoxGeometry(4.0, 1.55, 0.24), []);

  return (
    <group>
      {/* Cool blue night background vs warm golden bedside lamp key light */}
      <color attach="background" args={[frozen ? '#141a2b' : '#1f2b45']} />
      <fog attach="fog" args={[frozen ? '#141a2b' : '#263452', 14, 34]} />
      <hemisphereLight args={[frozen ? '#6078a8' : '#8ea8d4', '#3a2b36', frozen ? 0.45 : 0.92]} />
      <directionalLight position={[4.5, 6.5, 6]} color={frozen ? '#bfdfff' : '#ffdca8'} intensity={frozen ? 0.85 : 1.72} />
      <pointLight position={[-2.6, 2.2, 0.2]} color="#ffb966" intensity={frozen ? 3 : 22} distance={10} decay={2} />
      <pointLight position={[2.6, 2.2, 0.2]} color="#ffb966" intensity={frozen ? 3 : 22} distance={10} decay={2} />

      {/* Plank floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} material={getToonMat('#ffffff', { map: floorTex })}>
        <planeGeometry args={[18, 18]} />
      </mesh>
      {/* Back pastel blue-slate plaster wall (outline-free so characters pop!) */}
      <mesh position={[0, 4.0, -3.6]} material={getToonMat(frozen ? '#2f3d57' : '#4a5f82')}>
        <planeGeometry args={[18, 9]} />
      </mesh>
      {/* Baseboard */}
      <mesh position={[0, 0.14, -3.52]} material={getToonMat('#3d291b')}><boxGeometry args={[18, 0.28, 0.1]} /></mesh>

      {/* Moonlit bedroom window left + soft curtains */}
      <group position={[-3.3, 3.2, -3.5]}>
        <mesh><planeGeometry args={[2.0, 2.4]} /><meshBasicMaterial color={frozen ? '#233452' : '#4c73a8'} /></mesh>
        <mesh position={[0.45, 0.65, 0.02]}><circleGeometry args={[0.26, 16]} /><meshBasicMaterial color="#fef9c3" /></mesh>
        <mesh position={[0, 0, 0.04]} material={getToonMat('#3b281a')}><boxGeometry args={[0.08, 2.44, 0.08]} /></mesh>
        <mesh position={[0, 0, 0.04]} material={getToonMat('#3b281a')}><boxGeometry args={[2.04, 0.08, 0.08]} /></mesh>
        {/* Curtains */}
        <mesh position={[-1.08, -0.1, 0.12]} material={getToonMat('#b36d7c')}><boxGeometry args={[0.46, 2.7, 0.12]} /></mesh>
        <mesh position={[1.08, -0.1, 0.12]} material={getToonMat('#b36d7c')}><boxGeometry args={[0.46, 2.7, 0.12]} /></mesh>
      </group>

      {/* Framed wedding photograph centered above headboard */}
      <group position={[0, 3.25, -3.48]}>
        <mesh material={getToonMat('#6b4426')}><boxGeometry args={[1.65, 1.25, 0.1]} /></mesh>
        <mesh position={[0, 0, 0.06]}><planeGeometry args={[1.42, 1.04]} /><meshBasicMaterial map={weddingTex} /></mesh>
      </group>

      {/* Wardrobe & handbag shelf right wall background */}
      <group position={[3.35, 1.9, -3.0]}>
        <mesh material={getToonMat('#6e482c')}><boxGeometry args={[1.7, 3.8, 0.9]} /></mesh>
        <mesh position={[-0.4, 0.4, 0.46]} material={getToonMat('#52351f')}><boxGeometry args={[0.72, 1.6, 0.04]} /></mesh>
        <mesh position={[0.4, 0.4, 0.46]} material={getToonMat('#52351f')}><boxGeometry args={[0.72, 1.6, 0.04]} /></mesh>
        {/* Handbags on top shelf */}
        <mesh position={[-0.42, 2.15, 0.08]} material={getToonMat('#ec4899')}><boxGeometry args={[0.38, 0.34, 0.24]} /></mesh>
        <mesh position={[0.04, 2.15, 0.08]} material={getToonMat('#f59e0b')}><boxGeometry args={[0.36, 0.32, 0.24]} /></mesh>
        <mesh position={[0.48, 2.15, 0.08]} material={getToonMat('#8b5cf6')}><boxGeometry args={[0.34, 0.3, 0.24]} /></mesh>
      </group>

      {/* Double Bed + Headboard + Two Plump Pillows */}
      <ContactShadow position={[0, 0, -1.6]} size={[4.8, 2.8]} opacity={0.62} />
      <OutlineMesh geometry={headGeo} material={getToonMat('#6b4426')} position={[0, 1.62, -2.75]} outlineScale={1.028} />
      <OutlineMesh geometry={bedGeo} material={getToonMat('#f8fafc')} position={[0, 0.72, -1.6]} outlineScale={1.022} />
      {/* Two pillows */}
      <mesh position={[-0.9, 1.15, -2.2]} scale={[1.3, 0.42, 0.85]} material={getToonMat('#f1f5f9')}><sphereGeometry args={[0.55, 12, 10]} /></mesh>
      <mesh position={[0.9, 1.15, -2.2]} scale={[1.3, 0.42, 0.85]} material={getToonMat('#f1f5f9')}><sphereGeometry args={[0.55, 12, 10]} /></mesh>

      {/* Twin bedside tables & glowing lamps */}
      {[-2.55, 2.55].map((tx) => (
        <group key={tx} position={[tx, 0, -2.35]}>
          <mesh position={[0, 0.55, 0]} material={getToonMat('#744b2c')}><boxGeometry args={[0.9, 1.1, 0.85]} /></mesh>
          <mesh position={[0, 1.28, 0]} material={getToonMat('#cbd5e1')}><cylinderGeometry args={[0.07, 0.14, 0.36, 10]} /></mesh>
          <mesh position={[0, 1.65, 0]} material={getToonMat('#fde68a', { emissive: '#fbbf24', emissiveIntensity: frozen ? 0.12 : 0.65 })}>
            <coneGeometry args={[0.38, 0.48, 12]} />
          </mesh>
        </group>
      ))}

      {/* Electric Stand Fan (stops spinning during freezes!) */}
      <StandFan position={[-2.95, 0, -0.45]} frame={frame} frozen={frozen} />

      {/* Shoe rack corner displaying Marites's gold Size-8 slippers */}
      {showShoeRack && (
        <group position={[2.25, 0, 0.35]}>
          <mesh position={[0, 0.24, 0]} material={getToonMat('#734c2e')}><boxGeometry args={[1.15, 0.08, 0.6]} /></mesh>
          <mesh position={[-0.48, 0.12, 0]} material={getToonMat('#5c3c22')}><boxGeometry args={[0.08, 0.24, 0.56]} /></mesh>
          <mesh position={[0.48, 0.12, 0]} material={getToonMat('#5c3c22')}><boxGeometry args={[0.08, 0.24, 0.56]} /></mesh>
          {/* Pair of gold Size-8 slippers */}
          <mesh position={[-0.18, 0.34, 0]} scale={[1.0, 0.5, 1.8]} material={getToonMat('#eab308')}><sphereGeometry args={[0.14, 10, 10]} /></mesh>
          <mesh position={[0.18, 0.34, 0]} scale={[1.0, 0.5, 1.8]} material={getToonMat('#eab308')}><sphereGeometry args={[0.14, 10, 10]} /></mesh>
        </group>
      )}

      {/* Dramatic freeze spotlight cone */}
      {frozen && (
        <VolumetricBeam position={[0.4, 3.6, -0.2]} rotation={[0, 0, -0.08]} size={[4.2, 8.8]} opacity={0.55} colorRgb="255,245,195" />
      )}
      <FloatingMotes frame={frame} mode="dust" count={frozen ? 8 : 22} bounds={[7, 5, 4]} center={[0, 2.2, -1]} />
    </group>
  );
};

/** Separate foreground blanket mesh placed cleanly IN FRONT of couple sitting/lying in bed! */
export const BedBlanketOverlay: React.FC<{ pullUpRight?: number }> = ({ pullUpRight = 0 }) => {
  const blanketTex = useMemo(() => getBlanketTex(), []);
  return (
    <group>
      {/* Separate foreground blanket mesh cleanly covering waists/legs (top edge y=1.18 normal!) */}
      <mesh position={[-0.95, 0.84, -0.82]} material={getToonMat('#ffffff', { map: blanketTex })}>
        <boxGeometry args={[2.12, 0.68, 0.22]} />
      </mesh>
      <mesh
        position={[0.98, 0.84 + pullUpRight * 0.42, -0.8]}
        material={getToonMat('#ffffff', { map: blanketTex })}
      >
        <boxGeometry args={[2.12, 0.68 + pullUpRight * 0.84, 0.22]} />
      </mesh>
    </group>
  );
};

/** ENV 2: Cozy Filipino Kitchen Water Break (Shot 06) */
export const FilipinoKitchenEnv: React.FC<{ frame: number }> = ({ frame }) => {
  const floorTex = useMemo(() => getWoodPlanksTex('#b8a58e', '#7d6b56', 8), []);
  return (
    <group>
      <color attach="background" args={['#2b3648']} />
      <hemisphereLight args={['#ffecd2', '#5c4b3f', 1.1]} />
      <directionalLight position={[4, 7, 6]} color="#ffe5be" intensity={1.8} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} material={getToonMat('#e2d4c2', { map: floorTex })}>
        <planeGeometry args={[16, 16]} />
      </mesh>
      <mesh position={[0, 3.8, -3.4]} material={getToonMat('#d6d0c0')}>
        <planeGeometry args={[16, 8]} />
      </mesh>
      {/* Mint retro refrigerator */}
      <OutlineMesh
        geometry={useMemo(() => new THREE.BoxGeometry(1.5, 3.1, 1.2), [])}
        material={getToonMat('#74b5a6')}
        position={[-2.1, 1.55, -2.5]}
        outlineScale={1.03}
      />
      {/* Kitchen counter + water pitcher */}
      <OutlineMesh
        geometry={useMemo(() => new THREE.BoxGeometry(3.2, 1.15, 1.15), [])}
        material={getToonMat('#9a6b43')}
        position={[1.0, 0.58, -2.4]}
        outlineScale={1.025}
      />
      <mesh position={[1.0, 1.2, -2.4]} material={getToonMat('#e2e8f0')}><boxGeometry args={[3.3, 0.1, 1.25]} /></mesh>
      <mesh position={[0.45, 1.55, -2.2]} material={getToonMat('#bae6fd')}><cylinderGeometry args={[0.16, 0.22, 0.6, 12]} /></mesh>
      {/* Pendant lamp */}
      <mesh position={[0, 4.9, -1.0]} material={getToonMat('#fef08a')}><sphereGeometry args={[0.28, 10, 10]} /></mesh>
      <VolumetricBeam position={[0, 2.7, -1.0]} rotation={[0, 0, 0]} size={[3.6, 5.5]} opacity={0.32} colorRgb="255,235,180" />
      <FloatingMotes frame={frame} mode="dust" count={16} bounds={[6, 4.5, 3]} center={[0, 2.2, -1]} />
    </group>
  );
};

/** ENV 3: Garage with Motorcycle (Stage B showcase) */
export const GarageEnv: React.FC<{ frame: number }> = ({ frame }) => {
  return (
    <group>
      <color attach="background" args={['#2b3446']} />
      <hemisphereLight args={['#dcebff', '#404554', 1.15]} />
      <directionalLight position={[5, 8, 6]} color="#fff1d6" intensity={1.7} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} material={getToonMat('#6b7280')}>
        <planeGeometry args={[16, 16]} />
      </mesh>
      <mesh position={[0, 3.8, -3.5]} material={getToonMat('#4b5563')}>
        <planeGeometry args={[16, 8]} />
      </mesh>
      {/* Roll-up metal garage door grooves */}
      {[1.0, 1.6, 2.2, 2.8, 3.4].map((gy) => (
        <mesh key={gy} position={[0, gy, -3.42]} material={getToonMat('#9ca3af')}><boxGeometry args={[6.4, 0.08, 0.06]} /></mesh>
      ))}
      <FloatingMotes frame={frame} mode="dust" count={14} bounds={[6, 4, 3]} center={[0, 2, -1]} />
    </group>
  );
};
