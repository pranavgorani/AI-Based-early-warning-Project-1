import React, { useState, useEffect } from 'react';
import {
  Database,
  CloudRain,
  Cpu,
  Satellite,
  Mountain,
  History,
  Users,
  RefreshCw,
  CheckCircle2,
  FlaskConical,
  Info,
  AlertTriangle
} from 'lucide-react';
import { api } from '../services/api';

interface DataIntegrationPageProps {
  onNavigate?: (page: string) => void;
}

export const DataIntegrationPage: React.FC<DataIntegrationPageProps> = ({ onNavigate }) => {
  const [activeTab, setActiveTab] = useState<'all' | 'weather' | 'iot' | 'satellite' | 'dem' | 'history' | 'crowdsource'>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [weatherData, setWeatherData] = useState<any>(null);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [iotNodes, setIotNodes] = useState<any[]>([]);
  const [satelliteChanges, setSatelliteChanges] = useState<any[]>([]);
  const [historicalEvents, setHistoricalEvents] = useState<any[]>([]);
  const [incidents, setIncidents] = useState<any[]>([]);

  const [simSoilMoisture, setSimSoilMoisture] = useState(72);
  const [simTiltDeg, setSimTiltDeg] = useState(1.1);
  const [simStatusMsg, setSimStatusMsg] = useState<string | null>(null);

  const fetchAllData = async () => {
    setRefreshing(true);
    setWeatherError(null);
    try {
      const [wRes, iotRes, satRes, histRes, incRes] = await Promise.all([
        api.getWeatherCurrent(27.586, 91.859).catch(err => {
          setWeatherError(err?.message || 'Open-Meteo weather query unavailable.');
          return null;
        }),
        api.getSensorsTelemetry().catch(() => []),
        api.getSatelliteChanges().catch(() => []),
        api.getHistoricalIncidents().catch(() => []),
        api.getIncidents().catch(() => [])
      ]);
      setWeatherData(wRes);
      setIotNodes(Array.isArray(iotRes) ? iotRes : []);
      setSatelliteChanges(Array.isArray(satRes) ? satRes : []);
      setHistoricalEvents(Array.isArray(histRes) ? histRes : []);
      setIncidents(Array.isArray(incRes) ? incRes : []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const handleRecordVirtualReading = async () => {
    setSimStatusMsg(null);
    try {
      const saved = await api.recordVirtualSensorReading({
        location_id: 'loc-1',
        sensor_type: 'Soil Moisture Sensor',
        value: simSoilMoisture,
        tilt_deg: simTiltDeg
      });
      setSimStatusMsg(`Recorded isolated virtual lab telemetry reading (ID: ${saved?.id || 'virtual-sample'}).`);
      await fetchAllData();
    } catch (err: any) {
      setSimStatusMsg(err?.message || 'Sign in to persist custom virtual lab readings to the backend.');
    }
  };

  const tabs = [
    { id: 'all', label: 'All Data Sources', icon: Database },
    { id: 'weather', label: 'Open-Meteo (Live)', icon: CloudRain },
    { id: 'iot', label: 'Virtual Sensor Lab', icon: Cpu },
    { id: 'satellite', label: 'Satellite (Demo)', icon: Satellite },
    { id: 'dem', label: 'Terrain & Slope', icon: Mountain },
    { id: 'history', label: 'Historical Catalog', icon: History },
    { id: 'crowdsource', label: 'Field Reports', icon: Users }
  ] as const;

  return (
    <div className="p-4 sm:p-6 space-y-6 bg-[#F5F8FC] min-h-full">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14243A] font-display flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-white border border-[#DCE5EF] text-[#2563EB] shadow-sm">
              <Database className="w-5 h-5" />
            </span>
            Multi-Source Data Provenance &amp; Integration Hub
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Transparent separation between live external meteorological feeds and isolated demonstration datasets.
          </p>
        </div>

        <button
          onClick={fetchAllData}
          disabled={refreshing}
          className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-2 transition-colors disabled:opacity-50 shadow-sm"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh All Feeds
        </button>
      </div>

      {/* Provenance Truth Matrix */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#14243A]">Open-Meteo API</span>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              LIVE ADAPTER
            </span>
          </div>
          <p className="text-xs text-[#64748B] mt-1.5">Real-time hourly &amp; daily precipitation forecasts cached via Express.</p>
        </div>

        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#14243A]">Virtual Sensor Lab</span>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
              SIMULATED LAB
            </span>
          </div>
          <p className="text-xs text-[#64748B] mt-1.5">Deterministic stress-testing nodes; never claimed as physical field hardware.</p>
        </div>

        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#14243A]">SAR / Optical Changes</span>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-[#2563EB] border border-blue-200">
              DEMO DATASET
            </span>
          </div>
          <p className="text-xs text-[#64748B] mt-1.5">Illustrative Copernicus/ISRO-style change examples for UI demonstration.</p>
        </div>

        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#14243A]">Field Crowdsource</span>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-800 border border-cyan-200">
              USER SUBMITTED
            </span>
          </div>
          <p className="text-xs text-[#64748B] mt-1.5">Operator &amp; citizen reports stored with human-verification flags.</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {tabs.map(t => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap flex items-center gap-1.5 border transition-all ${
                active
                  ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-sm'
                  : 'bg-white text-[#64748B] hover:text-[#14243A] border-[#DCE5EF]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-8 text-center text-sm text-[#64748B]">
          Loading integrated datasets...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Open-Meteo Weather */}
          {(activeTab === 'all' || activeTab === 'weather') && (
            <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-[#14243A] text-sm font-display flex items-center gap-2">
                  <CloudRain className="w-4 h-4 text-[#089DAD]" /> Open-Meteo Live Weather Feed (Tawang Ref)
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {weatherData?.source || 'Open-Meteo'}
                </span>
              </div>

              {weatherError ? (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{weatherError}</span>
                </div>
              ) : weatherData ? (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF]">
                    <p className="text-[#64748B]">Current Temp</p>
                    <p className="text-lg font-bold font-mono text-[#14243A]">
                      {weatherData.current?.temperature_2m ?? weatherData.temperature ?? '--'} °C
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF]">
                    <p className="text-[#64748B]">Precipitation</p>
                    <p className="text-lg font-bold font-mono text-[#2563EB]">
                      {weatherData.current?.precipitation ?? weatherData.precipitation ?? 0} mm
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF]">
                    <p className="text-[#64748B]">Relative Humidity</p>
                    <p className="text-lg font-bold font-mono text-[#14243A]">
                      {weatherData.current?.relative_humidity_2m ?? weatherData.humidity ?? '--'} %
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF]">
                    <p className="text-[#64748B]">Wind Speed</p>
                    <p className="text-lg font-bold font-mono text-[#089DAD]">
                      {weatherData.current?.wind_speed_10m ?? weatherData.windSpeed ?? '--'} km/h
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#64748B]">No weather payload available.</p>
              )}
            </div>
          )}

          {/* Virtual Sensor Lab */}
          {(activeTab === 'all' || activeTab === 'iot') && (
            <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-[#14243A] text-sm font-display flex items-center gap-2">
                  <FlaskConical className="w-4 h-4 text-[#2563EB]" /> Virtual Sensor Simulation Lab
                </h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                  Isolated Synthetic Lab
                </span>
              </div>

              <div className="bg-[#EEF4FA] border border-[#DCE5EF] rounded-xl p-3.5 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[#64748B] font-medium mb-1">
                      Test Soil Saturation ({simSoilMoisture}%)
                    </label>
                    <input
                      type="range"
                      min={15}
                      max={100}
                      value={simSoilMoisture}
                      onChange={e => setSimSoilMoisture(Number(e.target.value))}
                      className="w-full accent-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#64748B] font-medium mb-1">
                      Test Tilt Angle ({simTiltDeg.toFixed(1)}°)
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={5}
                      step={0.1}
                      value={simTiltDeg}
                      onChange={e => setSimTiltDeg(Number(e.target.value))}
                      className="w-full accent-[#089DAD]"
                    />
                  </div>
                </div>
                <button
                  onClick={handleRecordVirtualReading}
                  className="px-3.5 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white font-semibold text-xs transition-colors"
                >
                  Inject Synthetic Lab Sample
                </button>
                {simStatusMsg && <p className="text-[11px] text-[#14243A] font-medium">{simStatusMsg}</p>}
              </div>

              <p className="text-xs text-[#64748B]">
                Active virtual nodes tracked: <strong className="font-mono text-[#14243A]">{iotNodes.length}</strong>.{' '}
                {onNavigate && (
                  <button onClick={() => onNavigate('sensors')} className="text-[#2563EB] font-semibold hover:underline">
                    Open Virtual Sensor Telemetry &rarr;
                  </button>
                )}
              </p>
            </div>
          )}

          {/* Satellite Demo */}
          {(activeTab === 'all' || activeTab === 'satellite') && (
            <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-[#14243A] text-sm font-display flex items-center gap-2">
                  <Satellite className="w-4 h-4 text-[#2563EB]" /> Satellite Change Detection (Demo Baseline)
                </h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-[#2563EB] border border-blue-200">
                  Synthetic / Illustrative
                </span>
              </div>

              <div className="space-y-2">
                {satelliteChanges.slice(0, 4).map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="p-3 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF] flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#14243A]">{item.region || item.location || `Corridor ${idx + 1}`}</p>
                      <p className="text-[11px] text-[#64748B]">
                        {item.sensor || 'Sentinel-1 SAR Demo'} · {item.indicator || item.anomaly || 'Backscatter shift'}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] text-[#089DAD] font-semibold">
                      {item.status || 'Illustrative'}
                    </span>
                  </div>
                ))}
                {satelliteChanges.length === 0 && (
                  <p className="text-xs text-[#64748B]">No satellite demonstration records loaded.</p>
                )}
              </div>
            </div>
          )}

          {/* Terrain / DEM & Historical */}
          {(activeTab === 'all' || activeTab === 'dem' || activeTab === 'history' || activeTab === 'crowdsource') && (
            <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-[#14243A] text-sm font-display flex items-center gap-2">
                  <History className="w-4 h-4 text-[#EA580C]" /> Historical Reference &amp; Field Reports
                </h3>
                <span className="text-[11px] font-mono text-[#64748B]">
                  {historicalEvents.length} historical · {incidents.length} field
                </span>
              </div>

              <div className="space-y-2">
                {historicalEvents.slice(0, 3).map((ev, i) => (
                  <div key={ev.id || i} className="p-3 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF] text-xs">
                    <div className="flex justify-between font-semibold text-[#14243A]">
                      <span>{ev.location || ev.title}</span>
                      <span className="font-mono text-[#64748B]">{ev.year || ev.date}</span>
                    </div>
                    <p className="text-[11px] text-[#64748B] mt-0.5">{ev.trigger || ev.notes || ev.state}</p>
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-xl bg-[#EEF4FA] border border-[#DCE5EF] flex items-start gap-2 text-[11px] text-[#64748B]">
                <Info className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                <span>
                  3D landing/twin elevation meshes combine documented NER ridge anchor elevations with procedural interpolation—clearly marked as illustrative terrain geometry.
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
