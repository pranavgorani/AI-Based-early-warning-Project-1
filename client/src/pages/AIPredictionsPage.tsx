import React, { useState, useEffect } from 'react';
import { RiskPrediction, HeuristicEngineResult } from '../types';
import { api } from '../services/api';
import { RiskBadge } from '../components/RiskBadge';
import {
  Cpu,
  Sliders,
  RotateCcw,
  Download,
  AlertTriangle,
  Droplets,
  Mountain,
  CheckCircle2,
  Info
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
  Legend
} from 'recharts';

interface AIPredictionsPageProps {
  predictions: RiskPrediction[];
  onPredictionAdded: (pred: RiskPrediction) => void;
}

interface SimParams {
  state: string;
  district: string;
  locationName: string;
  rainfallIntensity: number;
  cumulativeRainfall: number;
  forecastRainfall: number;
  soilMoisture: number;
  slope: number;
  elevation: number;
  historicalIncidents: number;
  geologicalRisk: number;
  sensorAnomalies: number;
  satelliteChange: number;
}

const BASELINE_PARAMS: SimParams = {
  state: 'Arunachal Pradesh',
  district: 'Tawang',
  locationName: 'Tawang Sela Research Corridor',
  rainfallIntensity: 14,
  cumulativeRainfall: 58,
  forecastRainfall: 32,
  soilMoisture: 62,
  slope: 34,
  elevation: 3048,
  historicalIncidents: 12,
  geologicalRisk: 68,
  sensorAnomalies: 0,
  satelliteChange: 18
};

const SCENARIOS: Record<string, { label: string; patch: Partial<SimParams> }> = {
  normal: { label: 'Normal Monitoring', patch: BASELINE_PARAMS },
  monsoon: {
    label: 'Heavy Monsoon',
    patch: { rainfallIntensity: 28, cumulativeRainfall: 135, forecastRainfall: 75, soilMoisture: 80, sensorAnomalies: 1 }
  },
  saturated: {
    label: 'Saturated Soil',
    patch: { rainfallIntensity: 18, cumulativeRainfall: 110, forecastRainfall: 45, soilMoisture: 93, sensorAnomalies: 2 }
  },
  extreme: {
    label: 'Extreme Rainfall',
    patch: { rainfallIntensity: 48, cumulativeRainfall: 225, forecastRainfall: 120, soilMoisture: 95, slope: 42, sensorAnomalies: 3, satelliteChange: 46 }
  },
  sensorLoss: {
    label: 'Sensor Disruption',
    patch: { rainfallIntensity: 22, cumulativeRainfall: 95, soilMoisture: 74, sensorAnomalies: 4, satelliteChange: 35 }
  }
};

export const AIPredictionsPage: React.FC<AIPredictionsPageProps> = ({ onPredictionAdded }) => {
  const [params, setParams] = useState<SimParams>(BASELINE_PARAMS);
  const [baselineResult, setBaselineResult] = useState<HeuristicEngineResult | null>(null);
  const [simResult, setSimResult] = useState<HeuristicEngineResult | null>(null);
  const [isComputing, setIsComputing] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Fetch baseline score once
  useEffect(() => {
    api
      .predictRisk({
        rainfallIntensity: BASELINE_PARAMS.rainfallIntensity,
        cumulativeRainfall: BASELINE_PARAMS.cumulativeRainfall,
        forecastRainfall: BASELINE_PARAMS.forecastRainfall,
        soilMoisture: BASELINE_PARAMS.soilMoisture,
        slope: BASELINE_PARAMS.slope,
        elevation: BASELINE_PARAMS.elevation,
        historicalIncidents: BASELINE_PARAMS.historicalIncidents,
        geologicalRisk: BASELINE_PARAMS.geologicalRisk,
        sensorAnomalies: BASELINE_PARAMS.sensorAnomalies,
        satelliteChange: BASELINE_PARAMS.satelliteChange
      })
      .then(setBaselineResult)
      .catch(() => {});
  }, []);

  // Recompute simulated conditions via actual backend risk engine
  useEffect(() => {
    let active = true;
    setIsComputing(true);
    const timer = window.setTimeout(() => {
      api
        .predictRisk({
          rainfallIntensity: params.rainfallIntensity,
          cumulativeRainfall: params.cumulativeRainfall,
          forecastRainfall: params.forecastRainfall,
          soilMoisture: params.soilMoisture,
          slope: params.slope,
          elevation: params.elevation,
          historicalIncidents: params.historicalIncidents,
          geologicalRisk: params.geologicalRisk,
          sensorAnomalies: params.sensorAnomalies,
          satelliteChange: params.satelliteChange
        })
        .then(res => {
          if (active) setSimResult(res);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setIsComputing(false);
        });
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [params]);

  const handleSaveSimulation = async () => {
    try {
      const saved = await api.runPrediction({
        location_name: params.locationName,
        district: params.district,
        state: params.state,
        rainfall_intensity: params.rainfallIntensity,
        cumulative_rainfall_24h: params.cumulativeRainfall,
        forecast_rainfall_24h: params.forecastRainfall,
        soil_moisture: params.soilMoisture,
        slope_angle: params.slope,
        elevation: params.elevation,
        historical_incidents: params.historicalIncidents,
        geological_risk: params.geologicalRisk,
        sensor_anomalies: params.sensorAnomalies,
        satellite_change: params.satelliteChange
      });
      onPredictionAdded(saved);
      setSaveNotice(`Simulation logged (${saved.id}) with score ${saved.risk_score}/100 (${saved.risk_category}).`);
      setTimeout(() => setSaveNotice(null), 5000);
    } catch {
      setSaveNotice('Unable to save simulation while backend is unreachable.');
    }
  };

  const handleExportSimulation = () => {
    const payload = {
      disclaimer: 'Research Simulation — Not an Official Warning',
      exportedAt: new Date().toISOString(),
      inputs: params,
      baseline: baselineResult,
      simulated: simResult
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TERRAVION_Simulation_${params.district.replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const deltaScore = simResult && baselineResult ? simResult.riskScore - baselineResult.riskScore : 0;

  const comparisonChart = [
    {
      metric: 'Composite',
      Baseline: baselineResult?.riskScore ?? 0,
      Simulated: simResult?.riskScore ?? 0
    },
    {
      metric: 'Hazard',
      Baseline: baselineResult?.hazardScore ?? 0,
      Simulated: simResult?.hazardScore ?? 0
    },
    {
      metric: 'Exposure',
      Baseline: baselineResult?.exposureScore ?? 0,
      Simulated: simResult?.exposureScore ?? 0
    }
  ];

  // Trend projection across hypothetical forecast persistence (explicitly labelled illustrative)
  const trendData = [
    { step: 'Baseline', score: baselineResult?.riskScore ?? 45 },
    { step: 'Current Sim', score: simResult?.riskScore ?? 55 },
    { step: '+6h (If Rain Persists)', score: Math.min(100, (simResult?.riskScore ?? 55) + Math.round(params.forecastRainfall / 25)) },
    { step: '+12h (Projected)', score: Math.min(100, (simResult?.riskScore ?? 55) + Math.round(params.forecastRainfall / 18)) },
    { step: '+24h (Drainage)', score: Math.max(10, (simResult?.riskScore ?? 55) - 6) }
  ];

  // SVG slope profile cross-section driven by slope & moisture
  const slopeRad = (Math.min(60, Math.max(5, params.slope)) * Math.PI) / 180;
  const xEnd = 220;
  const yDrop = Math.min(115, Math.tan(slopeRad) * 95);

  return (
    <div className="space-y-6 pb-14">
      {/* Permanent Mandatory Simulation Banner */}
      <div
        role="status"
        className="p-3.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-xs font-bold flex flex-wrap items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" />
          <span>Research Simulation — Not an Official Warning</span>
        </div>
        <span className="font-mono-num text-[11px] font-medium">
          Engine: {simResult?.modelVersion || 'terravion-heuristic-v2.0'}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#DCE5EF] pb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#14243A] flex items-center gap-2">
            <Cpu className="w-5 h-5 text-[#2563EB]" />
            <span>AI What-If Simulation Lab</span>
          </h2>
          <p className="text-xs text-[#64748B] mt-1">
            Modify 10 hydrological, geotechnical, and sensor parameters to test heuristic risk sensitivity against baseline conditions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setParams(BASELINE_PARAMS)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#DCE5EF] hover:bg-[#EEF4FA] text-xs font-semibold text-[#14243A]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Baseline</span>
          </button>
          <button
            type="button"
            onClick={handleExportSimulation}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#DCE5EF] hover:bg-[#EEF4FA] text-xs font-semibold text-[#14243A]"
          >
            <Download className="w-3.5 h-3.5 text-[#089DAD]" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={handleSaveSimulation}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Log Run</span>
          </button>
        </div>
      </div>

      {saveNotice && (
        <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] text-xs font-semibold">
          {saveNotice}
        </div>
      )}

      {/* Predefined Scenarios */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-[#64748B] mr-1">Scenarios:</span>
        {Object.entries(SCENARIOS).map(([key, sc]) => (
          <button
            key={key}
            type="button"
            onClick={() => setParams(prev => ({ ...prev, ...sc.patch }))}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#EFF6FF] border border-[#DCE5EF] hover:border-[#2563EB] text-xs font-semibold text-[#14243A] transition-colors"
          >
            {sc.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: 10 Parameter Controls */}
        <div className="lg:col-span-5 tv-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#EEF4FA] pb-2.5">
            <h3 className="text-sm font-bold text-[#14243A] flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#2563EB]" />
              Simulation Parameters
            </h3>
            <span className="text-[11px] font-mono-num text-[#089DAD]">
              {isComputing ? 'Computing...' : 'Synced'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div>
              <label className="block font-semibold text-[#64748B] mb-1">State</label>
              <input
                type="text"
                value={params.state}
                onChange={e => setParams({ ...params, state: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#F5F8FC] border border-[#DCE5EF] text-[#14243A]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#64748B] mb-1">District</label>
              <input
                type="text"
                value={params.district}
                onChange={e => setParams({ ...params, district: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#F5F8FC] border border-[#DCE5EF] text-[#14243A]"
              />
            </div>
          </div>

          {(
            [
              ['rainfallIntensity', 'Rainfall Intensity', 0, 100, 'mm/hr'],
              ['cumulativeRainfall', '24h Cumulative Rainfall', 0, 350, 'mm'],
              ['forecastRainfall', '24h Forecast Rainfall', 0, 200, 'mm'],
              ['soilMoisture', 'Soil Moisture Saturation', 0, 100, '%'],
              ['slope', 'Terrain Slope Angle', 0, 65, '°'],
              ['elevation', 'Elevation', 100, 4500, 'm'],
              ['historicalIncidents', 'Historical Incidents', 0, 40, 'events'],
              ['geologicalRisk', 'Geological Vulnerability', 0, 100, 'idx'],
              ['sensorAnomalies', 'Sensor Anomalies', 0, 10, 'nodes'],
              ['satelliteChange', 'Satellite Deformation Index', 0, 100, 'idx']
            ] as const
          ).map(([key, label, min, max, unit]) => (
            <div key={key} className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="font-medium text-[#14243A]">{label}</span>
                <span className="font-mono-num font-bold text-[#2563EB]">
                  {params[key]} {unit}
                </span>
              </div>
              <input
                type="range"
                min={min}
                max={max}
                value={params[key]}
                onChange={e => setParams(prev => ({ ...prev, [key]: Number(e.target.value) }))}
                aria-label={label}
                className="w-full accent-[#2563EB]"
              />
            </div>
          ))}
        </div>

        {/* Right: Simulated vs Baseline Outputs */}
        <div className="lg:col-span-7 space-y-5">
          {/* Score Comparison Summary */}
          <div className="tv-card rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF4FA] pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#089DAD]">
                  Simulated Result vs Baseline
                </span>
                <h3 className="text-base font-bold text-[#14243A]">{params.locationName}</h3>
              </div>
              {simResult && <RiskBadge level={simResult.riskLevel} size="lg" />}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF]">
                <span className="text-[10px] text-[#64748B] uppercase font-bold">Simulated Score</span>
                <p className="text-2xl font-bold font-mono-num text-[#14243A] mt-1">
                  {simResult?.riskScore ?? '—'}
                  <span className="text-xs text-[#64748B]">/100</span>
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF]">
                <span className="text-[10px] text-[#64748B] uppercase font-bold">Delta vs Baseline</span>
                <p className={`text-2xl font-bold font-mono-num mt-1 ${deltaScore > 0 ? 'text-[#DC2626]' : deltaScore < 0 ? 'text-[#16A34A]' : 'text-[#64748B]'}`}>
                  {deltaScore > 0 ? `+${deltaScore}` : deltaScore}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF]">
                <span className="text-[10px] text-[#64748B] uppercase font-bold">Hazard Index</span>
                <p className="text-2xl font-bold font-mono-num text-[#2563EB] mt-1">
                  {simResult?.hazardScore ?? '—'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF]">
                <span className="text-[10px] text-[#64748B] uppercase font-bold">Exposure Index</span>
                <p className="text-2xl font-bold font-mono-num text-[#089DAD] mt-1">
                  {simResult?.exposureScore ?? '—'}
                </p>
              </div>
            </div>

            {/* Interactive Slope Cross-Section Preview */}
            <div className="p-4 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF] grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-5 space-y-1 text-xs">
                <span className="font-bold text-[#14243A] flex items-center gap-1.5">
                  <Mountain className="w-4 h-4 text-[#EA580C]" />
                  Dynamic Slope Profile
                </span>
                <p className="text-[11px] text-[#64748B]">
                  Slope: <strong>{params.slope}°</strong> · Saturation: <strong>{params.soilMoisture}%</strong> · Elevation:{' '}
                  <strong>{params.elevation}m</strong>
                </p>
              </div>
              <div className="sm:col-span-7">
                <svg viewBox="0 0 260 130" className="w-full h-28 bg-white rounded-lg border border-[#DCE5EF]">
                  <polygon
                    points={`20,${120 - yDrop} ${xEnd},120 20,120`}
                    fill={params.soilMoisture > 78 ? '#FEE2E2' : '#DBEAFE'}
                    stroke="#2563EB"
                    strokeWidth="2"
                  />
                  <line x1="20" y1={120 - yDrop} x2={xEnd} y2="120" stroke="#14243A" strokeWidth="2.5" />
                  <text x="145" y="25" fontSize="10" fill="#475569" fontFamily="JetBrains Mono">
                    {params.slope}° scarp · {params.soilMoisture}% H2O
                  </text>
                </svg>
              </div>
            </div>
          </div>

          {/* Baseline vs Simulated Bar Chart & Trend Chart */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="tv-card rounded-2xl p-4 space-y-2">
              <h4 className="text-xs font-bold text-[#14243A] uppercase tracking-wider">
                Baseline vs Simulated Indices
              </h4>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="metric" stroke="#64748B" fontSize={10} />
                    <YAxis domain={[0, 100]} stroke="#64748B" fontSize={10} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '10px' }} />
                    <Bar dataKey="Baseline" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Simulated" fill="#2563EB" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="tv-card rounded-2xl p-4 space-y-2">
              <h4 className="text-xs font-bold text-[#14243A] uppercase tracking-wider">
                Simulated Horizon Trend (Illustrative)
              </h4>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="step" stroke="#64748B" fontSize={9} />
                    <YAxis domain={[0, 100]} stroke="#64748B" fontSize={10} />
                    <Tooltip />
                    <Line type="monotone" dataKey="score" stroke="#089DAD" strokeWidth={2.5} name="Heuristic Score" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Factor Attribution & Explanation */}
          {simResult && (
            <div className="tv-card rounded-2xl p-5 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#14243A] flex items-center gap-1.5">
                <Info className="w-4 h-4 text-[#2563EB]" />
                Explanation of Resulting Changes
              </h4>
              <ul className="space-y-1 text-xs text-[#475569]">
                {simResult.contributingFactors.map((f, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Droplets className="w-3.5 h-3.5 text-[#089DAD] mt-0.5 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-[#14243A] bg-[#EEF4FA] border border-[#DCE5EF] rounded-xl p-3">
                <strong>Guidance:</strong> {simResult.recommendedAction}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
