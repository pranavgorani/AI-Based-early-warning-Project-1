import React, { useMemo, useRef, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { LocationData, SensorData, Incident } from '../types';
import { RotateCcw, Maximize2, Minimize2, Play, Pause, Layers, Mountain, Info } from 'lucide-react';

interface Terrain3DViewerProps {
  locations: LocationData[];
  sensors?: SensorData[];
  incidents?: Incident[];
  selectedLocation?: LocationData | null;
  onSelectLocation?: (loc: LocationData) => void;
  height?: string;
  compact?: boolean;
}

// Map NER geographic bounds (lat 22.8..28.2, lng 88.2..96.5) into 3D scene [-5..5]
function projectCoord(lat: number, lng: number): [number, number] {
  const x = ((lng - 92.35) / 4.2) * 5.2;
  const z = -((lat - 25.5) / 2.7) * 4.4;
  return [Math.max(-4.8, Math.min(4.8, x)), Math.max(-4.2, Math.min(4.2, z))];
}

function proceduralElevation(x: number, z: number, locations: LocationData[], exaggeration: number): number {
  let h = 0.25 + Math.sin(x * 0.7) * Math.cos(z * 0.8) * 0.22 + Math.sin(x * 1.4 + z) * 0.1;
  // Blend real station elevations smoothly into procedural terrain relief
  for (const loc of locations) {
    const [lx, lz] = projectCoord(loc.latitude, loc.longitude);
    const d2 = (x - lx) ** 2 + (z - lz) ** 2;
    const normElev = Math.min(2.2, (loc.elevation / 3200) * 2.0);
    h += Math.exp(-d2 * 0.9) * normElev;
  }
  return h * exaggeration;
}

const DigitalTwinScene: React.FC<{
  locations: LocationData[];
  sensors: SensorData[];
  incidents: Incident[];
  selectedLocation?: LocationData | null;
  onSelectLocation?: (loc: LocationData) => void;
  exaggeration: number;
  timeOffsetHours: number;
  layers: {
    contours: boolean;
    rainfall: boolean;
    sensors: boolean;
    incidents: boolean;
    shelters: boolean;
  };
  controlsRef: React.MutableRefObject<any>;
}> = ({
  locations,
  sensors,
  incidents,
  selectedLocation,
  onSelectLocation,
  exaggeration,
  timeOffsetHours,
  layers,
  controlsRef
}) => {
  const scanRingRef = useRef<THREE.Mesh>(null);

  const { terrainGeo, contourGeo } = useMemo(() => {
    const segs = 68;
    const width = 10.5;
    const depth = 9.0;
    const geo = new THREE.PlaneGeometry(width, depth, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cValley = new THREE.Color('#E2EEF9');
    const cMid = new THREE.Color('#93C5FD');
    const cRidge = new THREE.Color('#3B82F6');
    const cAlpine = new THREE.Color('#1E3A8A');

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = proceduralElevation(x, z, locations, exaggeration);
      pos.setY(i, y);

      const t = Math.min(1, Math.max(0, y / (2.6 * exaggeration)));
      const col = new THREE.Color();
      if (t < 0.35) col.lerpColors(cValley, cMid, t / 0.35);
      else if (t < 0.72) col.lerpColors(cMid, cRidge, (t - 0.35) / 0.37);
      else col.lerpColors(cRidge, cAlpine, (t - 0.72) / 0.28);
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const wire = new THREE.PlaneGeometry(width, depth, 28, 24);
    wire.rotateX(-Math.PI / 2);
    const wPos = wire.attributes.position;
    for (let i = 0; i < wPos.count; i++) {
      const x = wPos.getX(i);
      const z = wPos.getZ(i);
      wPos.setY(i, proceduralElevation(x, z, locations, exaggeration) + 0.02);
    }

    return { terrainGeo: geo, contourGeo: wire };
  }, [locations, exaggeration]);

  useFrame(({ clock }) => {
    if (scanRingRef.current) {
      const s = 1 + ((clock.getElapsedTime() * 0.4) % 1) * 0.5;
      scanRingRef.current.scale.set(s, s, 1);
    }
  });

  const shelters = useMemo(
    () => [
      { name: 'Tawang Relief Hub', lat: 27.59, lng: 91.87 },
      { name: 'Sohra Shelter', lat: 25.3, lng: 91.59 },
      { name: 'Gangtok Medical', lat: 27.34, lng: 88.61 }
    ],
    []
  );

  // Playback multiplier shifts risk score display based on temporal playback offset
  const timeDeltaFactor = Math.sin((timeOffsetHours / 24) * Math.PI * 0.5) * 8;

  return (
    <>
      <ambientLight intensity={0.9} />
      <directionalLight position={[6, 10, 5]} intensity={1.1} color="#FFFFFF" />
      <directionalLight position={[-6, 4, -5]} intensity={0.4} color="#BFDBFE" />

      <mesh geometry={terrainGeo}>
        <meshStandardMaterial vertexColors roughness={0.8} metalness={0.05} flatShading />
      </mesh>

      {layers.contours && (
        <mesh geometry={contourGeo}>
          <meshBasicMaterial color="#089DAD" wireframe transparent opacity={0.2} />
        </mesh>
      )}

      {/* Location Risk Beacons & Rainfall Columns */}
      {locations.map(loc => {
        const [x, z] = projectCoord(loc.latitude, loc.longitude);
        const y = proceduralElevation(x, z, locations, exaggeration);
        const adjustedScore = Math.min(100, Math.max(0, Math.round(loc.risk_score + timeDeltaFactor)));
        const color =
          adjustedScore >= 76
            ? '#DC2626'
            : adjustedScore >= 51
            ? '#EA580C'
            : adjustedScore >= 26
            ? '#F59E0B'
            : '#16A34A';
        const isSelected = selectedLocation?.id === loc.id;
        const rainHeight = Math.max(0.2, (loc.rainfall_24h / 200) * 1.4);

        return (
          <group key={loc.id} position={[x, y, z]}>
            {/* Rainfall Column Overlay */}
            {layers.rainfall && (
              <mesh position={[0, rainHeight / 2 + 0.05, 0]}>
                <cylinderGeometry args={[0.14, 0.14, rainHeight, 12]} />
                <meshStandardMaterial color="#089DAD" transparent opacity={0.28} />
              </mesh>
            )}

            {/* Risk Marker Sphere */}
            <mesh
              position={[0, 0.24, 0]}
              onClick={e => {
                e.stopPropagation();
                onSelectLocation?.(loc);
              }}
            >
              <sphereGeometry args={[isSelected ? 0.18 : 0.13, 18, 18]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={isSelected ? 0.5 : 0.2} />
            </mesh>

            {isSelected && (
              <mesh ref={scanRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
                <ringGeometry args={[0.25, 0.34, 24]} />
                <meshBasicMaterial color={color} transparent opacity={0.55} side={THREE.DoubleSide} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Sensor Markers */}
      {layers.sensors &&
        sensors.map(s => {
          const [x, z] = projectCoord(s.latitude, s.longitude);
          const y = proceduralElevation(x, z, locations, exaggeration);
          const col = s.status === 'Online' ? '#089DAD' : s.status === 'Warning' ? '#F59E0B' : '#DC2626';
          return (
            <mesh key={s.id} position={[x + 0.14, y + 0.12, z + 0.14]}>
              <boxGeometry args={[0.09, 0.09, 0.09]} />
              <meshStandardMaterial color={col} />
            </mesh>
          );
        })}

      {/* Incident Markers */}
      {layers.incidents &&
        incidents.map(inc => {
          const [x, z] = projectCoord(inc.latitude, inc.longitude);
          const y = proceduralElevation(x, z, locations, exaggeration);
          return (
            <mesh key={inc.id} position={[x - 0.12, y + 0.16, z - 0.12]}>
              <coneGeometry args={[0.09, 0.22, 6]} />
              <meshStandardMaterial color="#DC2626" />
            </mesh>
          );
        })}

      {/* Relief Shelters */}
      {layers.shelters &&
        shelters.map(sh => {
          const [x, z] = projectCoord(sh.lat, sh.lng);
          const y = proceduralElevation(x, z, locations, exaggeration);
          return (
            <mesh key={sh.name} position={[x + 0.16, y + 0.12, z - 0.16]}>
              <octahedronGeometry args={[0.09]} />
              <meshStandardMaterial color="#16A34A" />
            </mesh>
          );
        })}

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.08}
        maxPolarAngle={Math.PI / 2.15}
        minDistance={3.5}
        maxDistance={15}
      />
    </>
  );
};

export const Terrain3DViewer: React.FC<Terrain3DViewerProps> = ({
  locations,
  sensors = [],
  incidents = [],
  selectedLocation,
  onSelectLocation,
  height = '560px',
  compact = false
}) => {
  const controlsRef = useRef<any>(null);
  const [exaggeration, setExaggeration] = useState(1.25);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [timeOffsetHours, setTimeOffsetHours] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showLayerMenu, setShowLayerMenu] = useState(false);
  const [layers, setLayers] = useState({
    contours: true,
    rainfall: true,
    sensors: true,
    incidents: true,
    shelters: true
  });

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setTimeOffsetHours(prev => (prev >= 24 ? -24 : prev + 6));
    }, 1400);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const handleResetCamera = () => {
    controlsRef.current?.reset();
  };

  return (
    <div
      className={`relative w-full rounded-2xl overflow-hidden border border-[#DCE5EF] bg-[#EEF4FA] shadow-sm ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none h-screen' : ''
      }`}
      style={{ height: isFullscreen ? '100vh' : height }}
    >
      <Canvas camera={{ position: [0, 6.2, 8.2], fov: 44 }} dpr={[1, 1.5]}>
        <color attach="background" args={['#EEF4FA']} />
        <DigitalTwinScene
          locations={locations}
          sensors={sensors}
          incidents={incidents}
          selectedLocation={selectedLocation}
          onSelectLocation={onSelectLocation}
          exaggeration={exaggeration}
          timeOffsetHours={timeOffsetHours}
          layers={layers}
          controlsRef={controlsRef}
        />
      </Canvas>

      {/* Top Controls & Provenance Header (flex-wrap prevents collisions) */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto px-3 py-1.5 rounded-xl bg-white/95 border border-[#DCE5EF] shadow-xs flex items-center gap-2 text-xs">
          <Mountain className="w-3.5 h-3.5 text-[#2563EB]" />
          <span className="font-bold text-[#14243A]">TERRAVION 3D Twin</span>
          <span className="hidden xl:inline text-[10px] font-['JetBrains_Mono'] px-1.5 py-0.5 rounded bg-[#EEF4FA] text-[#64748B] border border-[#DCE5EF]">
            Procedural Relief + {locations.length} Sectors
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
        {!compact && (
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/95 border border-[#DCE5EF] text-xs shadow-xs">
            <span className="text-[#64748B] font-medium">Exaggeration</span>
            <input
              type="range"
              min={0.6}
              max={2.4}
              step={0.1}
              value={exaggeration}
              onChange={e => setExaggeration(Number(e.target.value))}
              aria-label="Terrain Exaggeration"
              className="w-20 accent-[#2563EB]"
            />
            <span className="font-['JetBrains_Mono'] text-[#14243A] font-semibold w-8">{exaggeration.toFixed(1)}x</span>
          </div>
        )}

        <div className="relative">
          <button
            type="button"
            onClick={() => setShowLayerMenu(!showLayerMenu)}
            className="px-2.5 py-1.5 rounded-xl bg-white/95 border border-[#DCE5EF] text-xs font-semibold text-[#14243A] hover:border-[#2563EB] flex items-center gap-1.5 shadow-xs"
          >
            <Layers className="w-3.5 h-3.5 text-[#089DAD]" />
            <span>Layers</span>
          </button>

          {showLayerMenu && (
            <div className="absolute right-0 mt-2 w-52 bg-white border border-[#DCE5EF] rounded-xl shadow-lg p-3 space-y-2 text-xs z-20">
              <div className="font-bold text-[#14243A] border-b border-[#DCE5EF] pb-1">3D Twin Layers</div>
              {(
                [
                  ['contours', 'Topographic Grid'],
                  ['rainfall', 'Rainfall Columns'],
                  ['sensors', 'Virtual Sensor Nodes'],
                  ['incidents', 'Incident Cones'],
                  ['shelters', 'Relief Shelters']
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer text-[#14243A]">
                  <input
                    type="checkbox"
                    checked={layers[key]}
                    onChange={e => setLayers(prev => ({ ...prev, [key]: e.target.checked }))}
                    className="accent-[#2563EB]"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleResetCamera}
          className="p-1.5 rounded-xl bg-white/95 border border-[#DCE5EF] text-[#14243A] hover:border-[#2563EB] shadow-xs"
          title="Reset Camera"
          aria-label="Reset 3D Camera"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        {!compact && (
          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 rounded-xl bg-white/95 border border-[#DCE5EF] text-[#14243A] hover:border-[#2563EB] shadow-xs"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen 3D Twin'}
            aria-label="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        )}
        </div>
      </div>

      {/* Bottom Time-Based Playback & Scientific Disclaimer */}
      <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="px-3 py-1.5 rounded-xl bg-white/95 border border-[#DCE5EF] text-[11px] flex items-center gap-2.5 shadow-xs">
          <button
            type="button"
            onClick={() => setIsPlaying(!isPlaying)}
            className="p-1 rounded-lg bg-[#2563EB] text-white hover:bg-blue-700"
            aria-label={isPlaying ? 'Pause time playback' : 'Play time playback'}
          >
            {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          </button>
          <span className="text-[#64748B] font-medium">Scenario Horizon:</span>
          <input
            type="range"
            min={-24}
            max={24}
            step={6}
            value={timeOffsetHours}
            onChange={e => setTimeOffsetHours(Number(e.target.value))}
            aria-label="Time playback offset hours"
            className="w-24 accent-[#089DAD]"
          />
          <span className="font-['JetBrains_Mono'] font-bold text-[#14243A]">
            {timeOffsetHours === 0 ? 'T+0h (Current)' : timeOffsetHours > 0 ? `T+${timeOffsetHours}h` : `T${timeOffsetHours}h`}
          </span>
        </div>

        <div className="px-2.5 py-1 rounded-xl bg-white/95 border border-[#DCE5EF] text-[10px] text-[#64748B] flex items-center gap-1.5">
          <Info className="w-3 h-3 text-[#089DAD]" />
          <span>Procedural terrain relief for research visualization; markers show sample/demo coordinates.</span>
        </div>
      </div>
    </div>
  );
};

export default Terrain3DViewer;
