import React, { Suspense, lazy, useState } from 'react';
import { LocationData, SensorData, Incident, Road } from '../types';
import { LeafletMap } from './LeafletMap';
import { Map, Box } from 'lucide-react';

const Terrain3DViewer = lazy(() => import('./Terrain3DViewer'));

interface RiskMapProps {
  locations: LocationData[];
  sensors?: SensorData[];
  incidents?: Incident[];
  roads?: Road[];
  selectedLocation?: LocationData | null;
  onSelectLocation?: (loc: LocationData) => void;
  onOpenExplainability?: (loc: LocationData) => void;
  onOpenBroadcast?: (loc: LocationData) => void;
  height?: string;
  defaultMode?: '2d' | '3d';
}

export const RiskMap: React.FC<RiskMapProps> = ({
  locations,
  sensors = [],
  incidents = [],
  roads = [],
  selectedLocation,
  onSelectLocation,
  onOpenExplainability,
  onOpenBroadcast,
  height = '540px',
  defaultMode = '2d'
}) => {
  const [viewMode, setViewMode] = useState<'2d' | '3d'>(defaultMode);

  return (
    <div className="tv-card rounded-2xl overflow-hidden">
      <div className="px-4 py-2.5 bg-[#EEF4FA] border-b border-[#DCE5EF] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#089DAD]" />
          <span className="font-bold text-[#14243A]">
            {viewMode === '3d' ? 'TERRAVION 3D Digital Twin' : '2D Geospatial Command Map'}
          </span>
          <span className="hidden sm:inline text-[11px] text-[#64748B]">
            ({locations.length} sectors · {sensors.length} virtual sensors · {incidents.length} incidents)
          </span>
        </div>

        <div className="inline-flex rounded-xl bg-white p-0.5 border border-[#DCE5EF] text-xs">
          <button
            type="button"
            aria-label="Switch to 2D GIS View"
            onClick={() => setViewMode('2d')}
            className={`px-3 py-1 rounded-lg font-semibold flex items-center gap-1.5 transition-colors ${
              viewMode === '2d' ? 'bg-[#2563EB] text-white' : 'text-[#64748B] hover:text-[#14243A]'
            }`}
          >
            <Map className="w-3.5 h-3.5" />
            <span>2D GIS</span>
          </button>
          <button
            type="button"
            aria-label="Switch to 3D Digital Twin View"
            onClick={() => setViewMode('3d')}
            className={`px-3 py-1 rounded-lg font-semibold flex items-center gap-1.5 transition-colors ${
              viewMode === '3d' ? 'bg-[#089DAD] text-white' : 'text-[#64748B] hover:text-[#14243A]'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            <span>3D Digital Twin</span>
          </button>
        </div>
      </div>

      {viewMode === '3d' ? (
        <Suspense
          fallback={
            <div className="flex items-center justify-center bg-[#EEF4FA] text-xs text-[#64748B]" style={{ height }}>
              Loading 3D Digital Twin terrain engine...
            </div>
          }
        >
          <Terrain3DViewer
            locations={locations}
            sensors={sensors}
            incidents={incidents}
            selectedLocation={selectedLocation}
            onSelectLocation={onSelectLocation}
            height={height}
          />
        </Suspense>
      ) : (
        <LeafletMap
          locations={locations}
          sensors={sensors}
          incidents={incidents}
          roads={roads}
          selectedLocation={selectedLocation}
          onSelectLocation={onSelectLocation}
          onOpenExplainability={onOpenExplainability}
          onOpenBroadcast={onOpenBroadcast}
          height={height}
        />
      )}
    </div>
  );
};
