import React, { useMemo, useRef, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

interface TerrainHero3DProps {
  reducedMotion?: boolean;
}

function terrainHeight(x: number, z: number): number {
  const ridge1 = Math.sin(x * 0.48 + 0.4) * Math.cos(z * 0.42 - 0.3) * 1.35;
  const ridge2 = Math.sin(x * 0.95 - z * 0.7) * 0.65;
  const peak = Math.exp(-((x - 1.1) ** 2 + (z + 0.5) ** 2) * 0.25) * 2.1;
  const peak2 = Math.exp(-((x + 1.8) ** 2 + (z - 1.1) ** 2) * 0.3) * 1.45;
  const detail = Math.cos(x * 2.1) * Math.sin(z * 2.2) * 0.14;
  return Math.max(-0.4, ridge1 + ridge2 + peak + peak2 + detail);
}

const MountainTerrainMesh: React.FC<{ paused: boolean }> = ({ paused }) => {
  const scanRef = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);

  const { geometry, contourGeometry } = useMemo(() => {
    const segs = 72;
    const size = 10;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cLow = new THREE.Color('#D8E8F8');
    const cMid = new THREE.Color('#7FA8D6');
    const cHigh = new THREE.Color('#2563EB');
    const cPeak = new THREE.Color('#14243A');

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = terrainHeight(x, z);
      pos.setY(i, y);

      const t = Math.min(1, Math.max(0, (y + 0.4) / 3.2));
      const color = new THREE.Color();
      if (t < 0.38) {
        color.lerpColors(cLow, cMid, t / 0.38);
      } else if (t < 0.75) {
        color.lerpColors(cMid, cHigh, (t - 0.38) / 0.37);
      } else {
        color.lerpColors(cHigh, cPeak, (t - 0.75) / 0.25);
      }
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    // Wireframe topographic contour overlay slightly offset above terrain
    const wire = new THREE.PlaneGeometry(size, size, 32, 32);
    wire.rotateX(-Math.PI / 2);
    const wPos = wire.attributes.position;
    for (let i = 0; i < wPos.count; i++) {
      const x = wPos.getX(i);
      const z = wPos.getZ(i);
      wPos.setY(i, terrainHeight(x, z) + 0.025);
    }

    return { geometry: geo, contourGeometry: wire };
  }, []);

  useFrame(({ clock, pointer }) => {
    if (paused) return;
    const t = clock.getElapsedTime();
    if (scanRef.current) {
      scanRef.current.position.z = Math.sin(t * 0.65) * 4.2;
    }
    if (groupRef.current) {
      // Subtle controlled mouse parallax
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, pointer.x * 0.14 - 0.35, 0.04);
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, pointer.y * 0.06 + 0.04, 0.04);
    }
  });

  const sensors = useMemo(
    () => [
      { id: 'TW-01', label: 'Tawang Ridge · 3,048m', pos: [1.1, terrainHeight(1.1, -0.5) + 0.22, -0.5] as [number, number, number], color: '#DC2626' },
      { id: 'SH-02', label: 'Sohra Scarp · 1,484m', pos: [-1.8, terrainHeight(-1.8, 1.1) + 0.22, 1.1] as [number, number, number], color: '#EA580C' },
      { id: 'GT-03', label: 'Gangtok Cut · 1,650m', pos: [-0.2, terrainHeight(-0.2, -1.6) + 0.22, -1.6] as [number, number, number], color: '#089DAD' }
    ],
    []
  );

  return (
    <group ref={groupRef} position={[0, -0.5, 0]}>
      <mesh geometry={geometry} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.78} metalness={0.08} flatShading />
      </mesh>

      <mesh geometry={contourGeometry}>
        <meshBasicMaterial color="#089DAD" wireframe transparent opacity={0.22} />
      </mesh>

      {/* Animated terrain scan line */}
      <mesh ref={scanRef} position={[0, 1.1, 0]} rotation={[0, 0, 0]}>
        <boxGeometry args={[10.2, 2.8, 0.035]} />
        <meshBasicMaterial color="#089DAD" transparent opacity={0.14} />
      </mesh>

      {/* Sensor Beacons (pure WebGL geometry without nested createRoot portals) */}
      {sensors.map(s => (
        <group key={s.id} position={s.pos}>
          <mesh>
            <sphereGeometry args={[0.12, 16, 16]} />
            <meshBasicMaterial color={s.color} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]}>
            <ringGeometry args={[0.18, 0.25, 24]} />
            <meshBasicMaterial color={s.color} transparent opacity={0.5} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

const RainParticles: React.FC<{ paused: boolean }> = ({ paused }) => {
  const pointsRef = useRef<THREE.Points>(null);
  const count = 260;

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (((i * 73) % 100) / 100 - 0.5) * 11;
      arr[i * 3 + 1] = ((i * 37) % 100) / 100 * 5 + 0.5;
      arr[i * 3 + 2] = (((i * 91) % 100) / 100 - 0.5) * 11;
    }
    return arr;
  }, []);

  useFrame((_, delta) => {
    if (paused || !pointsRef.current) return;
    const pos = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      let y = pos.getY(i) - delta * 2.4;
      if (y < 0.1) y = 5.2;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#2563EB" size={0.045} transparent opacity={0.42} />
    </points>
  );
};

const StaticTerrainFallback: React.FC = () => (
  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#EEF4FA] via-[#FFFFFF] to-[#E2EEF9] p-6 text-center">
    <svg viewBox="0 0 420 220" className="w-full max-w-md h-48" role="img" aria-label="Illustrative Topographic Terrain Preview">
      <defs>
        <linearGradient id="staticHill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2563EB" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#089DAD" stopOpacity="0.04" />
        </linearGradient>
      </defs>
      <path d="M10 185 L95 95 L165 135 L250 55 L325 115 L410 185 Z" fill="url(#staticHill)" stroke="#2563EB" strokeWidth="2" />
      <path d="M30 175 Q140 120 220 145 T390 165" fill="none" stroke="#089DAD" strokeWidth="1.2" strokeDasharray="4 4" />
      <path d="M55 160 Q170 100 265 125 T375 148" fill="none" stroke="#64748B" strokeWidth="1" strokeOpacity="0.5" />
      <circle cx="250" cy="55" r="5" fill="#DC2626" />
      <circle cx="95" cy="95" r="4.5" fill="#EA580C" />
      <circle cx="325" cy="115" r="4.5" fill="#089DAD" />
    </svg>
    <p className="text-xs font-medium text-[#64748B] mt-2">
      Static Topographic View (WebGL paused or reduced-motion active)
    </p>
  </div>
);

export const TerrainHero3D: React.FC<TerrainHero3DProps> = ({ reducedMotion = false }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const [webglSupported, setWebglSupported] = useState(true);

  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) setWebglSupported(false);
    } catch {
      setWebglSupported(false);
    }
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      entries => {
        setInView(entries[0]?.isIntersecting ?? true);
      },
      { threshold: 0.1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const paused = reducedMotion || !inView;

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[380px] sm:h-[440px] rounded-2xl overflow-hidden border border-[#DCE5EF] bg-gradient-to-b from-[#EEF4FA] to-[#FFFFFF] shadow-sm"
    >
      {!webglSupported || reducedMotion ? (
        <StaticTerrainFallback />
      ) : (
        <Canvas
          camera={{ position: [5.4, 4.1, 6.2], fov: 42 }}
          dpr={[1, 1.5]}
          frameloop={inView ? 'always' : 'demand'}
          gl={{ antialias: true, alpha: true }}
        >
          <color attach="background" args={['#F1F6FC']} />
          <fog attach="fog" args={['#F1F6FC', 9, 18]} />
          <ambientLight intensity={0.95} />
          <directionalLight position={[6, 9, 5]} intensity={1.15} color="#FFFFFF" />
          <directionalLight position={[-5, 4, -4]} intensity={0.45} color="#BAE6FD" />
          <MountainTerrainMesh paused={paused} />
          <RainParticles paused={paused} />
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            maxPolarAngle={Math.PI / 2.25}
            minPolarAngle={Math.PI / 5}
            autoRotate={!paused}
            autoRotateSpeed={0.35}
          />
        </Canvas>
      )}

      {/* Top HUD Bar */}
      <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <span className="px-2.5 py-1 rounded-lg bg-white/90 border border-[#DCE5EF] text-[10px] font-['JetBrains_Mono'] font-semibold text-[#14243A] shadow-xs">
          TERRAIN DIGITAL TWIN · PROCEDURAL ILLUSTRATION
        </span>
        <span className="px-2.5 py-1 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-[10px] font-['JetBrains_Mono'] font-semibold text-[#2563EB]">
          NER ELEVATION MODEL
        </span>
      </div>

      {/* Floating Scientific Data Overlay Labels */}
      <div className="hidden sm:flex absolute top-14 left-3 flex-col gap-1.5 pointer-events-none">
        {[
          { label: 'Tawang Ridge · 3,048m', color: '#DC2626' },
          { label: 'Sohra Scarp · 1,484m', color: '#EA580C' },
          { label: 'Gangtok Cut · 1,650m', color: '#089DAD' }
        ].map(badge => (
          <div
            key={badge.label}
            className="px-2 py-1 rounded-lg bg-white/90 backdrop-blur-xs border border-[#DCE5EF] shadow-xs text-[10px] font-['JetBrains_Mono'] font-semibold text-[#14243A] flex items-center gap-1.5 w-fit"
          >
            <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: badge.color }} />
            <span>{badge.label}</span>
          </div>
        ))}
      </div>

      {/* Bottom Legend */}
      <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="px-2.5 py-1 rounded-lg bg-white/90 border border-[#DCE5EF] text-[10px] text-[#64748B] flex items-center gap-3">
          <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#DC2626]" /> Critical Susceptibility</span>
          <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#EA580C]" /> High</span>
          <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#089DAD]" /> Telemetry Scan</span>
        </div>
        <span className="px-2.5 py-1 rounded-lg bg-white/90 border border-[#DCE5EF] text-[10px] font-['JetBrains_Mono'] text-[#64748B]">
          Drag to orbit · Illustrative relief
        </span>
      </div>
    </div>
  );
};

export default TerrainHero3D;
