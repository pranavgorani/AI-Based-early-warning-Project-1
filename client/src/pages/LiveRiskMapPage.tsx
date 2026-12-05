import React, { useState } from 'react';
import { LocationData, SensorData, Incident, Road } from '../types';
import { RiskMap } from '../components/RiskMap';
import { RiskBadge } from '../components/RiskBadge';
import { Search, Compass, Radio } from 'lucide-react';

interface LiveRiskMapPageProps {
  locations: LocationData[];
  sensors: SensorData[];
  incidents: Incident[];
  roads: Road[];
  onOpenExplainability: (loc: LocationData) => void;
  onOpenBroadcast: (loc?: LocationData) => void;
}

export const LiveRiskMapPage: React.FC<LiveRiskMapPageProps> = ({
  locations,
  sensors,
  incidents,
  roads,
  onOpenExplainability,
  onOpenBroadcast
}) => {
  const [selectedState, setSelectedState] = useState('All States');
  const [selectedRisk, setSelectedRisk] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedLoc, setSelectedLoc] = useState<LocationData | null>(null);

  const states = [
    'All States',
    'Arunachal Pradesh',
    'Assam',
    'Manipur',
    'Meghalaya',
    'Mizoram',
    'Nagaland',
    'Sikkim',
    'Tripura'
  ];

  const filteredLocations = locations.filter(loc => {
    const matchesState = selectedState === 'All States' || loc.state.toLowerCase() === selectedState.toLowerCase();
    const matchesRisk = selectedRisk === 'All' || loc.risk_level === selectedRisk;
    const matchesSearch =
      !search ||
      loc.name.toLowerCase().includes(search.toLowerCase()) ||
      loc.district.toLowerCase().includes(search.toLowerCase());
    return matchesState && matchesRisk && matchesSearch;
  });

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#DCE5EF] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-[#14243A]">
              TERRAVION 3D Digital Twin &amp; 2D GIS Map
            </h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#ECFEFF] text-[#0E7490] border border-[#A5F3FC]">
              2D / 3D GEOSPATIAL
            </span>
          </div>
          <p className="text-xs text-[#64748B] mt-1">
            Toggle between the 9-layer Leaflet GIS map and interactive 3D terrain relief across all 8 North Eastern States.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter map by state"
            value={selectedState}
            onChange={e => setSelectedState(e.target.value)}
            className="bg-white border border-[#DCE5EF] rounded-xl px-3 py-2 text-xs font-semibold text-[#14243A]"
          >
            {states.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            aria-label="Filter map by risk level"
            value={selectedRisk}
            onChange={e => setSelectedRisk(e.target.value)}
            className="bg-white border border-[#DCE5EF] rounded-xl px-3 py-2 text-xs font-semibold text-[#14243A]"
          >
            <option value="All">All Risk Levels</option>
            <option value="Critical Risk">Critical Risk</option>
            <option value="High Risk">High Risk</option>
            <option value="Moderate Risk">Moderate Risk</option>
            <option value="Low Risk">Low Risk</option>
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search zone or district..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-8 pr-3 py-2 bg-white border border-[#DCE5EF] rounded-xl text-xs text-[#14243A] placeholder-[#64748B] w-44"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <RiskMap
            locations={filteredLocations}
            sensors={sensors}
            incidents={incidents}
            roads={roads}
            selectedLocation={selectedLoc}
            onSelectLocation={setSelectedLoc}
            onOpenExplainability={onOpenExplainability}
            onOpenBroadcast={onOpenBroadcast}
            height="580px"
            defaultMode="3d"
          />
        </div>

        <div className="lg:col-span-4 space-y-4">
          {selectedLoc ? (
            <div className="tv-card rounded-2xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold text-[#089DAD] uppercase tracking-wider">Selected Sector</span>
                  <h3 className="text-base font-bold text-[#14243A] mt-0.5">{selectedLoc.name}</h3>
                  <p className="text-xs text-[#64748B]">{selectedLoc.district}, {selectedLoc.state}</p>
                </div>
                <RiskBadge level={selectedLoc.risk_level} size="sm" />
              </div>

              <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF] text-xs">
                <div>
                  <span className="text-[10px] text-[#64748B]">Heuristic Score</span>
                  <p className="text-lg font-bold font-mono-num text-[#14243A]">{selectedLoc.risk_score}/100</p>
                </div>
                <div>
                  <span className="text-[10px] text-[#64748B]">24h Rainfall</span>
                  <p className="text-lg font-bold font-mono-num text-[#2563EB]">{selectedLoc.rainfall_24h} mm</p>
                </div>
                <div>
                  <span className="text-[10px] text-[#64748B]">Soil Moisture</span>
                  <p className="text-base font-bold font-mono-num text-[#089DAD]">{selectedLoc.soil_moisture_pct}%</p>
                </div>
                <div>
                  <span className="text-[10px] text-[#64748B]">Slope / Elev</span>
                  <p className="text-base font-bold font-mono-num text-[#14243A]">{selectedLoc.slope_angle}° · {selectedLoc.elevation}m</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenExplainability(selectedLoc)}
                  className="flex-1 py-2 px-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white font-semibold text-xs"
                >
                  Inspect Attribution
                </button>
                <button
                  type="button"
                  onClick={() => onOpenBroadcast(selectedLoc)}
                  className="py-2 px-3 rounded-xl bg-[#FFF7ED] hover:bg-orange-100 text-[#C2410C] border border-[#FED7AA] font-semibold text-xs flex items-center gap-1"
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>Draft</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="tv-card rounded-2xl p-5 text-center space-y-2">
              <Compass className="w-7 h-7 text-[#2563EB] mx-auto" />
              <h4 className="text-xs font-bold text-[#14243A] uppercase tracking-wider">Select a Sector</h4>
              <p className="text-xs text-[#64748B]">
                Click any marker on the 3D Digital Twin or 2D GIS map to inspect telemetry and factor attribution.
              </p>
            </div>
          )}

          <div className="tv-card rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-[#14243A] uppercase tracking-wider">
                Monitored Sectors ({filteredLocations.length})
              </h4>
              <span className="text-[10px] text-[#64748B]">Sample Dataset</span>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {filteredLocations.map(loc => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => setSelectedLoc(loc)}
                  className={`w-full text-left p-2.5 rounded-xl border transition-colors flex items-center justify-between gap-2 ${
                    selectedLoc?.id === loc.id
                      ? 'bg-[#EFF6FF] border-[#2563EB]'
                      : 'bg-[#F5F8FC] border-[#DCE5EF] hover:bg-[#EEF4FA]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-xs text-[#14243A] truncate">{loc.name}</p>
                    <p className="text-[10px] text-[#64748B]">{loc.district}, {loc.state}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-bold font-mono-num text-xs text-[#14243A]">{loc.risk_score}</span>
                    <RiskBadge level={loc.risk_level} size="sm" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
