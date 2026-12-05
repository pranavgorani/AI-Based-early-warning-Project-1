import React, { useState, useEffect, useMemo } from 'react';
import { LocationData, SensorData } from '../types';
import { Search, X, MapPin, Activity, ArrowRight, Compass } from 'lucide-react';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  locations: LocationData[];
  sensors: SensorData[];
  onNavigate: (page: string) => void;
  onSelectLocation: (loc: LocationData) => void;
}

const MODULES = [
  { id: 'dashboard', label: 'Command Center 2.0', category: 'Workspace' },
  { id: 'live-map', label: 'TERRAVION 3D & 2D GIS Digital Twin', category: 'Geospatial' },
  { id: 'ai-predictions', label: 'AI What-If Simulation Lab', category: 'Modeling' },
  { id: 'weather', label: 'Weather & Open-Meteo Intelligence', category: 'Meteorology' },
  { id: 'sensors', label: 'Virtual Sensor Lab & Telemetry', category: 'Hardware' },
  { id: 'incident-report', label: 'Field & Citizen Incident Reporting', category: 'Reporting' },
  { id: 'incident-management', label: 'Incident Review Queue', category: 'Workflow' },
  { id: 'alerts', label: 'Alerts & Officer Approval Center', category: 'Workflow' },
  { id: 'emergency-response', label: 'Emergency Coordination & Routing', category: 'Operations' },
  { id: 'road-connectivity', label: 'Roads & Critical Infrastructure', category: 'Operations' },
  { id: 'data-integration', label: 'Data Sources & Integration Status', category: 'Architecture' },
  { id: 'offline-sync', label: 'IndexedDB Offline Sync Queue', category: 'Resilience' },
  { id: 'analytics', label: 'Geospatial Analytics & Exports', category: 'Research' },
  { id: 'api-health', label: 'System Health & Data Modes', category: 'Diagnostics' }
];

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  locations,
  sensors,
  onNavigate,
  onSelectLocation
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) setQuery('');
  }, [isOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedModules = MODULES.filter(
      m => !q || m.label.toLowerCase().includes(q) || m.category.toLowerCase().includes(q)
    ).slice(0, 5);

    const matchedLocations = locations
      .filter(
        l =>
          !q ||
          l.name.toLowerCase().includes(q) ||
          l.district.toLowerCase().includes(q) ||
          l.state.toLowerCase().includes(q)
      )
      .slice(0, 5);

    const matchedSensors = sensors
      .filter(
        s =>
          !q ||
          s.id.toLowerCase().includes(q) ||
          s.location_name.toLowerCase().includes(q) ||
          s.sensor_type.toLowerCase().includes(q)
      )
      .slice(0, 4);

    return { matchedModules, matchedLocations, matchedSensors };
  }, [query, locations, sensors]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-[#14243A]/35 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="TERRAVION Command Palette"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white border border-[#DCE5EF] rounded-2xl shadow-2xl overflow-hidden animate-fadeIn"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[#DCE5EF] bg-[#F5F8FC]">
          <Search className="w-4 h-4 text-[#2563EB] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Jump to module, NER district, sector, or sensor node..."
            className="flex-1 bg-transparent text-sm text-[#14243A] placeholder-[#64748B] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-[#64748B] hover:text-[#14243A] hover:bg-[#EEF4FA]"
            aria-label="Close command palette"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-3 space-y-4">
          {results.matchedModules.length > 0 && (
            <div>
              <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                Modules
              </p>
              <div className="space-y-1">
                {results.matchedModules.map(m => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      onNavigate(m.id);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#EEF4FA] text-left transition-colors"
                  >
                    <span className="flex items-center gap-2 text-xs font-semibold text-[#14243A]">
                      <Compass className="w-3.5 h-3.5 text-[#2563EB]" />
                      {m.label}
                    </span>
                    <span className="text-[10px] text-[#64748B] font-mono-num">{m.category}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.matchedLocations.length > 0 && (
            <div>
              <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                Monitored Sectors
              </p>
              <div className="space-y-1">
                {results.matchedLocations.map(l => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => {
                      onSelectLocation(l);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#EEF4FA] text-left transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <MapPin className="w-3.5 h-3.5 text-[#089DAD] shrink-0" />
                      <div className="truncate">
                        <span className="text-xs font-semibold text-[#14243A] block truncate">{l.name}</span>
                        <span className="text-[10px] text-[#64748B]">{l.district}, {l.state}</span>
                      </div>
                    </div>
                    <span className="text-xs font-bold font-mono-num text-[#2563EB] flex items-center gap-1 shrink-0">
                      Score {l.risk_score} <ArrowRight className="w-3 h-3" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.matchedSensors.length > 0 && (
            <div>
              <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                Telemetry Nodes
              </p>
              <div className="space-y-1">
                {results.matchedSensors.map(s => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      onNavigate('sensors');
                      onClose();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#EEF4FA] text-left transition-colors"
                  >
                    <span className="flex items-center gap-2 text-xs text-[#14243A]">
                      <Activity className="w-3.5 h-3.5 text-[#089DAD]" />
                      <strong className="font-mono-num">{s.id}</strong>
                      <span className="text-[#64748B] truncate">{s.location_name}</span>
                    </span>
                    <span className="text-[11px] font-mono-num font-semibold text-[#14243A]">
                      {s.current_reading} {s.unit}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
