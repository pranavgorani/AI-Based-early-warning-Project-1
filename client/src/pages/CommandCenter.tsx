import React, { useState, useMemo, useEffect } from 'react';
import { LocationData, SensorData, Incident, Alert, Road, AnalyticsSummary, DataMode } from '../types';
import { KPICard } from '../components/KPICard';
import { RiskMap } from '../components/RiskMap';
import { RiskBadge } from '../components/RiskBadge';
import { api } from '../services/api';
import {
  AlertTriangle,
  Radio,
  Activity,
  Truck,
  Droplets,
  Cpu,
  ArrowUpRight,
  ShieldAlert,
  Clock,
  Sparkles,
  MapPin,
  RefreshCw,
  CheckCircle2,
  Database
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

interface CommandCenterProps {
  locations: LocationData[];
  sensors: SensorData[];
  incidents: Incident[];
  alerts: Alert[];
  roads: Road[];
  analytics: AnalyticsSummary | null;
  dataMode: DataMode;
  lastSyncedAt: string | null;
  isLoadingData?: boolean;
  dataError?: string | null;
  onRetryData?: () => void;
  onOpenExplainability: (loc: LocationData) => void;
  onOpenBroadcast: (loc?: LocationData) => void;
  onNavigate: (page: string) => void;
  onOpenCopilot?: () => void;
}

export const CommandCenter: React.FC<CommandCenterProps> = ({
  locations,
  sensors,
  incidents,
  alerts,
  roads,
  analytics,
  dataMode,
  lastSyncedAt,
  isLoadingData = false,
  dataError = null,
  onRetryData,
  onOpenExplainability,
  onOpenBroadcast,
  onNavigate,
  onOpenCopilot
}) => {
  const [selectedLoc, setSelectedLoc] = useState<LocationData | null>(null);
  const [liveWeather, setLiveWeather] = useState<any>(null);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [hourlyForecast, setHourlyForecast] = useState<any[]>([]);
  const [briefing, setBriefing] = useState<any>(null);
  const [loadingBriefing, setLoadingBriefing] = useState(false);

  const loadWeather = () => {
    setWeatherError(null);
    api
      .getCurrentWeather(26.2, 92.9)
      .then(w => setLiveWeather(w))
      .catch(err => setWeatherError(err?.message || 'Weather feed unreachable'));

    api
      .getHourlyForecast(26.2, 92.9)
      .then(h => {
        if (Array.isArray(h?.response)) setHourlyForecast(h.response);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadWeather();
  }, []);

  const handleLoadBriefing = async () => {
    setLoadingBriefing(true);
    try {
      const res = await api.getExecutiveSummary();
      setBriefing(res);
    } catch {
      // ignore
    } finally {
      setLoadingBriefing(false);
    }
  };

  const zoneBreakdown = useMemo(() => {
    const critical = locations.filter(l => l.risk_score >= 76);
    const high = locations.filter(l => l.risk_score >= 51 && l.risk_score < 76);
    const moderate = locations.filter(l => l.risk_score >= 26 && l.risk_score < 51);
    const low = locations.filter(l => l.risk_score < 26);
    return { critical, high, moderate, low };
  }, [locations]);

  const roadBreakdown = useMemo(() => {
    const blocked = roads.filter(r => r.status === 'Blocked' || r.status === 'Critical');
    const partial = roads.filter(r => r.status === 'Partially Blocked');
    const open = roads.filter(r => r.status === 'Open');
    return { blocked, partial, open };
  }, [roads]);

  const sensorStats = useMemo(() => {
    const online = sensors.filter(s => s.status === 'Online').length;
    const warning = sensors.filter(s => s.status === 'Warning').length;
    const offline = sensors.filter(s => s.status === 'Offline').length;
    return { total: sensors.length, online, warning, offline };
  }, [sensors]);

  const rainfallTrendChart = useMemo(() => {
    if (hourlyForecast.length > 0) {
      return hourlyForecast.map(item => ({
        time: item.time,
        rainfall: item.rainfall,
        probability: item.rain_probability
      }));
    }
    return locations.slice(0, 6).map(l => ({
      time: l.district,
      rainfall: l.rainfall_24h,
      probability: l.soil_moisture_pct
    }));
  }, [hourlyForecast, locations]);

  return (
    <div className="space-y-6 pb-14">
      {/* Page Title & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#DCE5EF] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-[#14243A] tracking-tight">
              TERRAVION Command Center 2.0
            </h2>
            <span className="text-[10px] font-bold font-mono-num px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]">
              {dataMode} DATASET
            </span>
          </div>
          <p className="text-xs text-[#64748B] mt-1">
            Geospatial landslide research intelligence across India&apos;s North Eastern Region · Last synced:{' '}
            <span className="font-mono-num text-[#14243A]">
              {lastSyncedAt ? new Date(lastSyncedAt).toLocaleTimeString() : 'Initializing'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onRetryData && (
            <button
              type="button"
              onClick={onRetryData}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-[#EEF4FA] text-[#14243A] border border-[#DCE5EF] text-xs font-semibold"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingData ? 'animate-spin' : ''}`} />
              <span>Sync</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('ai-predictions')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#ECFEFF] hover:bg-[#CFFAFE] text-[#0E7490] border border-[#A5F3FC] text-xs font-semibold"
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>What-If Lab</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenBroadcast()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFF7ED] hover:bg-orange-100 text-[#C2410C] border border-[#FED7AA] text-xs font-semibold"
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Draft Advisory</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('incident-report')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold"
          >
            <span>+ Report Hazard</span>
          </button>
        </div>
      </div>

      {/* Error Banner with Retry */}
      {dataError && (
        <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs flex items-center justify-between gap-3">
          <span>{dataError}</span>
          {onRetryData && (
            <button type="button" onClick={onRetryData} className="px-3 py-1 rounded-lg bg-white border border-[#FECACA] font-semibold">
              Retry
            </button>
          )}
        </div>
      )}

      {/* Source Connectivity & Live Weather Freshness Strip */}
      <div className="tv-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]">
            <Droplets className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-[#14243A]">
                {liveWeather?.response?.station_name || 'Regional Meteorological Feed'}
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#ECFEFF] text-[#0E7490] border border-[#A5F3FC]">
                {liveWeather?.source || (weatherError ? 'Weather Offline' : 'Connecting...')}
              </span>
              {liveWeather?.isStale && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]">
                  STALE / FALLBACK
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#64748B] mt-0.5">
              {weatherError
                ? weatherError
                : `${liveWeather?.response?.weather_condition || 'Loading...'} · Temp: ${
                    liveWeather?.response?.temperature ?? '—'
                  }°C · Rain Rate: ${liveWeather?.response?.rainfall_intensity ?? '—'} mm/hr · 24h Rain: ${
                    liveWeather?.response?.precipitation ?? '—'
                  } mm · Humidity: ${liveWeather?.response?.humidity ?? '—'}%`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadWeather}
            className="px-3 py-1.5 rounded-xl bg-[#F5F8FC] hover:bg-[#EEF4FA] border border-[#DCE5EF] text-[#14243A] font-semibold"
          >
            Refresh Weather
          </button>
          <button
            type="button"
            onClick={() => onNavigate('weather')}
            className="px-3 py-1.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white font-semibold"
          >
            Weather Matrix →
          </button>
        </div>
      </div>

      {/* KPI Cards (Derived strictly from actual API/dataset arrays — no multipliers or fabricated confidence) */}
      {isLoadingData ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="tv-card rounded-xl p-5 h-28 animate-pulse bg-[#EEF4FA]" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <KPICard
            title="Elevated Sectors"
            value={zoneBreakdown.critical.length + zoneBreakdown.high.length}
            subtitle={`${zoneBreakdown.critical.length} Critical · ${zoneBreakdown.high.length} High`}
            icon={AlertTriangle}
            accentColor="red"
            change="Heuristic"
            changeType={zoneBreakdown.critical.length > 0 ? 'negative' : 'neutral'}
            onClick={() => onNavigate('live-map')}
          />
          <KPICard
            title="Advisories & Drafts"
            value={alerts.length}
            subtitle={`${alerts.filter(a => a.status === 'Pending Review').length} Pending Review`}
            icon={ShieldAlert}
            accentColor="orange"
            change="Sim Mode"
            changeType="warning"
            onClick={() => onNavigate('alerts')}
          />
          <KPICard
            title="Virtual Sensors"
            value={sensorStats.total}
            subtitle={`${sensorStats.online} Online · ${sensorStats.offline} Offline`}
            icon={Activity}
            accentColor="cyan"
            change={`${sensorStats.warning} Alert`}
            changeType={sensorStats.warning > 0 ? 'warning' : 'positive'}
            onClick={() => onNavigate('sensors')}
          />
          <KPICard
            title="Tracked Roads"
            value={roads.length}
            subtitle={`${roadBreakdown.blocked.length} Blocked (Demo)`}
            icon={Truck}
            accentColor="amber"
            change={`${roadBreakdown.partial.length} Partial`}
            changeType="neutral"
            onClick={() => onNavigate('road-connectivity')}
          />
          <KPICard
            title="Rainfall Index"
            value={`${analytics?.kpis?.rainfallRiskIndex ?? 0}/100`}
            subtitle="Dataset mean index"
            icon={Droplets}
            accentColor="blue"
            change="24h"
            changeType="neutral"
            onClick={() => onNavigate('weather')}
          />
          <KPICard
            title="Mean Sector Score"
            value={`${analytics?.kpis?.averageRiskScore ?? 0}/100`}
            subtitle="Heuristic v2.0"
            icon={Cpu}
            accentColor="emerald"
            change="Auditable"
            changeType="positive"
            onClick={() => onNavigate('ai-predictions')}
          />
        </div>
      )}

      {/* Map Preview + AI Intelligence Briefing */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#14243A] uppercase tracking-wider">
              Geospatial Twin &amp; Risk Map Preview
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('live-map')}
              className="text-xs text-[#2563EB] hover:underline font-semibold flex items-center gap-1"
            >
              <span>Open Full 3D/2D Workspace</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <RiskMap
            locations={locations}
            sensors={sensors}
            incidents={incidents}
            roads={roads}
            selectedLocation={selectedLoc}
            onSelectLocation={setSelectedLoc}
            onOpenExplainability={onOpenExplainability}
            onOpenBroadcast={onOpenBroadcast}
            height="430px"
          />
        </div>

        {/* Right Intelligence Column */}
        <div className="lg:col-span-4 space-y-4">
          {/* AI Intelligence Briefing */}
          <div className="tv-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[#EEF4FA] pb-2.5">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#089DAD]" />
                <h3 className="text-sm font-bold text-[#14243A]">AI Intelligence Briefing</h3>
              </div>
              <button
                type="button"
                onClick={handleLoadBriefing}
                disabled={loadingBriefing}
                className="text-[11px] font-semibold text-[#2563EB] hover:underline"
              >
                {loadingBriefing ? 'Summarizing...' : briefing ? 'Refresh' : 'Generate'}
              </button>
            </div>

            {briefing ? (
              <div className="space-y-2.5 text-xs">
                <p className="text-[#14243A] leading-relaxed">{briefing.currentSituation}</p>
                <p className="text-[#64748B] text-[11px]">{briefing.recommendedResponse}</p>
                <span className="inline-block text-[10px] font-mono-num px-2 py-0.5 rounded bg-[#EEF4FA] text-[#475569]">
                  {briefing.dataConfidence}
                </span>
              </div>
            ) : (
              <div className="text-xs text-[#64748B] space-y-2">
                <p>
                  Tracking <strong>{locations.length}</strong> monitored sectors and{' '}
                  <strong>{incidents.filter(i => i.status !== 'Resolved').length}</strong> unresolved incidents.
                </p>
                {onOpenCopilot && (
                  <button
                    type="button"
                    onClick={onOpenCopilot}
                    className="w-full py-2 rounded-xl bg-[#EFF6FF] hover:bg-blue-100 text-[#2563EB] font-semibold border border-[#BFDBFE]"
                  >
                    Ask TERRAVION Copilot
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Risk Classification Breakdown */}
          <div className="tv-card rounded-2xl p-5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
              Sector Risk Distribution
            </h3>
            <div className="space-y-2 text-xs">
              {[
                { label: 'Critical (76–100)', count: zoneBreakdown.critical.length, color: 'bg-[#DC2626]' },
                { label: 'High (51–75)', count: zoneBreakdown.high.length, color: 'bg-[#EA580C]' },
                { label: 'Moderate (26–50)', count: zoneBreakdown.moderate.length, color: 'bg-[#F59E0B]' },
                { label: 'Low (0–25)', count: zoneBreakdown.low.length, color: 'bg-[#16A34A]' }
              ].map(row => (
                <div key={row.label} className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[#14243A] font-medium">{row.label}</span>
                    <span className="font-mono-num font-bold text-[#14243A]">{row.count}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#EEF4FA] overflow-hidden">
                    <div
                      className={`h-full ${row.color}`}
                      style={{ width: `${locations.length ? (row.count / locations.length) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* System Health Quick Card */}
          <div className="tv-card rounded-2xl p-4 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2.5">
              <Database className="w-4 h-4 text-[#089DAD]" />
              <div>
                <p className="font-bold text-[#14243A]">Data &amp; API Diagnostics</p>
                <p className="text-[11px] text-[#64748B]">Mode: {dataMode} · Check adapters</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('api-health')}
              className="px-3 py-1.5 rounded-lg bg-[#F5F8FC] border border-[#DCE5EF] font-semibold text-[#2563EB] hover:bg-[#EFF6FF]"
            >
              Inspect
            </button>
          </div>
        </div>
      </div>

      {/* Rainfall Trend Chart + Recent Incident Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 tv-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-[#EEF4FA] pb-2.5">
            <div>
              <h3 className="text-sm font-bold text-[#14243A]">
                {hourlyForecast.length > 0 ? '24h Open-Meteo Precipitation Forecast' : 'Sector 24h Rainfall Comparison'}
              </h3>
              <p className="text-xs text-[#64748B]">
                {hourlyForecast.length > 0 ? 'Live hourly forecast (mm)' : 'Monitored sector rainfall (mm)'}
              </p>
            </div>
            <Clock className="w-4 h-4 text-[#2563EB]" />
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={rainfallTrendChart} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="time" stroke="#64748B" fontSize={10} />
                <YAxis stroke="#64748B" fontSize={10} />
                <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#DCE5EF', borderRadius: '10px', fontSize: '11px' }} />
                <Area type="monotone" dataKey="rainfall" stroke="#2563EB" fill="#DBEAFE" strokeWidth={2} name="Rainfall (mm)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 tv-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-[#EEF4FA] pb-2.5">
            <h3 className="text-sm font-bold text-[#14243A]">Recent Incident Timeline</h3>
            <button
              type="button"
              onClick={() => onNavigate('incident-management')}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Review Queue →
            </button>
          </div>

          {incidents.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#64748B]">
              <CheckCircle2 className="w-6 h-6 text-[#16A34A] mx-auto mb-1" />
              No incidents recorded in this filter.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {incidents.slice(0, 5).map(inc => (
                <div key={inc.id} className="p-3 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF] space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-[10px] font-bold text-[#2563EB]">{inc.id}</span>
                    <RiskBadge level={inc.severity} size="sm" />
                  </div>
                  <p className="font-semibold text-[#14243A] truncate">{inc.title}</p>
                  <p className="text-[11px] text-[#64748B] flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#089DAD]" />
                    {inc.district}, {inc.state} · Status: {inc.status}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Road Disruption Overview Table */}
      <div className="tv-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between border-b border-[#EEF4FA] pb-2.5">
          <div>
            <h3 className="text-sm font-bold text-[#14243A]">Road Connectivity Overview (Sample Dataset)</h3>
            <p className="text-xs text-[#64748B]">Demo corridor inventory — verify live conditions with local authorities</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('road-connectivity')}
            className="text-xs font-semibold text-[#2563EB] hover:underline"
          >
            All Corridors →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F5F8FC] text-[10px] uppercase tracking-wider text-[#64748B] border-b border-[#DCE5EF]">
              <tr>
                <th className="py-2.5 px-3">Highway</th>
                <th className="py-2.5 px-3">District / State</th>
                <th className="py-2.5 px-3">Demo Status</th>
                <th className="py-2.5 px-3">Risk</th>
                <th className="py-2.5 px-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF4FA]">
              {roads.map(r => (
                <tr key={r.id} className="hover:bg-[#F5F8FC]">
                  <td className="py-2.5 px-3 font-semibold text-[#14243A]">
                    {r.road_name} <span className="font-mono-num text-[#2563EB]">({r.highway_no})</span>
                  </td>
                  <td className="py-2.5 px-3 text-[#64748B]">{r.district}, {r.state}</td>
                  <td className="py-2.5 px-3 font-semibold text-[#14243A]">{r.status}</td>
                  <td className="py-2.5 px-3"><RiskBadge level={r.risk_level} size="sm" /></td>
                  <td className="py-2.5 px-3 text-[#64748B] max-w-xs truncate">{r.blockage_cause || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
