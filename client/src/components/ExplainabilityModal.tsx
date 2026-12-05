import React, { useEffect, useState } from 'react';
import { LocationData, HeuristicEngineResult } from '../types';
import { RiskBadge } from './RiskBadge';
import { api } from '../services/api';
import {
  X,
  AlertTriangle,
  Droplets,
  Mountain,
  Compass,
  History,
  Send,
  Radio,
  Info,
  CheckCircle2,
  ShieldAlert
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, CartesianGrid } from 'recharts';

interface ExplainabilityModalProps {
  location: LocationData | null;
  onClose: () => void;
  onBroadcastAlert?: (loc: LocationData) => void;
  onDispatchTeam?: (loc: LocationData) => void;
}

export const ExplainabilityModal: React.FC<ExplainabilityModalProps> = ({
  location,
  onClose,
  onBroadcastAlert,
  onDispatchTeam
}) => {
  const [engineData, setEngineData] = useState<HeuristicEngineResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!location) return;
    let active = true;
    setLoading(true);
    api
      .predictRisk({
        rainfallIntensity: Math.round(location.rainfall_24h / 5),
        cumulativeRainfall: location.rainfall_24h,
        soilMoisture: location.soil_moisture_pct,
        slope: location.slope_angle,
        elevation: location.elevation,
        historicalIncidents: location.historical_incidents,
        populationExposure: location.population_at_risk
      })
      .then(res => {
        if (active) setEngineData(res);
      })
      .catch(() => {
        if (active) setEngineData(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [location]);

  if (!location) return null;

  const attributionChart = (engineData?.factorAttribution || []).map(f => ({
    name: f.factor.replace('Terrain ', '').replace('Historical Landslide ', 'Historical '),
    points: f.weightedPoints,
    share: f.sharePct,
    isDefaulted: f.isDefaulted
  }));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14243A]/45 backdrop-blur-xs animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-label="Explainable Risk Interpretation Panel"
    >
      <div className="relative w-full max-w-3xl bg-white border border-[#DCE5EF] rounded-2xl shadow-2xl overflow-hidden text-[#14243A]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[#DCE5EF] bg-[#F5F8FC]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE] shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-[#14243A] truncate">
                  Explainable Risk Interpretation
                </h3>
                <span className="text-[10px] font-bold font-mono-num px-2 py-0.5 rounded bg-[#ECFEFF] text-[#0E7490] border border-[#A5F3FC]">
                  {engineData?.modelVersion || 'terravion-heuristic-v2.0'}
                </span>
              </div>
              <p className="text-xs text-[#64748B] truncate">
                Auditable factor attribution for <strong className="text-[#14243A]">{location.name}</strong> ({location.district}, {location.state})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#64748B] hover:text-[#14243A] rounded-lg hover:bg-[#EEF4FA]"
            aria-label="Close Explainability Panel"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5 max-h-[76vh] overflow-y-auto">
          {/* Score & Hazard/Exposure Separation */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF]">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">Composite Index</p>
              <p className="text-3xl font-bold text-[#14243A] font-mono-num mt-1">
                {engineData?.riskScore ?? location.risk_score}
                <span className="text-xs text-[#64748B]">/100</span>
              </p>
              <div className="mt-1.5">
                <RiskBadge level={location.risk_level} size="sm" />
              </div>
            </div>

            <div className="sm:border-l border-[#DCE5EF] sm:pl-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">Physical Hazard</p>
              <p className="text-2xl font-bold text-[#2563EB] font-mono-num mt-1">
                {engineData?.hazardScore ?? '—'}
                <span className="text-xs text-[#64748B]">/100</span>
              </p>
              <p className="text-[11px] text-[#64748B] mt-1">Rain, saturation & slope</p>
            </div>

            <div className="sm:border-l border-[#DCE5EF] sm:pl-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">Exposure Index</p>
              <p className="text-2xl font-bold text-[#089DAD] font-mono-num mt-1">
                {engineData?.exposureScore ?? '—'}
                <span className="text-xs text-[#64748B]">/100</span>
              </p>
              <p className="text-[11px] text-[#64748B] mt-1">Pop. ~{location.population_at_risk.toLocaleString()}</p>
            </div>

            <div className="sm:border-l border-[#DCE5EF] sm:pl-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">Data Reliability</p>
              <p className="text-sm font-bold text-[#14243A] mt-1 font-mono-num">
                {engineData?.dataReliability || 'EVALUATING'}
              </p>
              <p className="text-[10px] text-[#64748B] mt-1">
                {engineData?.missingInputs?.length
                  ? `${engineData.missingInputs.length} inputs defaulted`
                  : 'Primary telemetry supplied'}
              </p>
            </div>
          </div>

          {/* Input Telemetry Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-white border border-[#DCE5EF]">
              <div className="flex items-center gap-1.5 text-[11px] text-[#64748B] mb-1">
                <Droplets className="w-3.5 h-3.5 text-[#2563EB]" /> 24h Rainfall
              </div>
              <p className="text-base font-bold font-mono-num text-[#14243A]">{location.rainfall_24h} mm</p>
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#DCE5EF]">
              <div className="flex items-center gap-1.5 text-[11px] text-[#64748B] mb-1">
                <Droplets className="w-3.5 h-3.5 text-[#089DAD]" /> Soil Moisture
              </div>
              <p className="text-base font-bold font-mono-num text-[#14243A]">{location.soil_moisture_pct}%</p>
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#DCE5EF]">
              <div className="flex items-center gap-1.5 text-[11px] text-[#64748B] mb-1">
                <Mountain className="w-3.5 h-3.5 text-[#EA580C]" /> Slope Angle
              </div>
              <p className="text-base font-bold font-mono-num text-[#14243A]">{location.slope_angle}°</p>
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#DCE5EF]">
              <div className="flex items-center gap-1.5 text-[11px] text-[#64748B] mb-1">
                <History className="w-3.5 h-3.5 text-[#F59E0B]" /> Past Records
              </div>
              <p className="text-base font-bold font-mono-num text-[#14243A]">{location.historical_incidents} events</p>
            </div>
          </div>

          {/* Computed Factor Contribution Chart */}
          <div className="p-4 rounded-xl bg-white border border-[#DCE5EF] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#14243A] flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-[#2563EB]" />
                Computed Factor Contributions (Weighted Points)
              </h4>
              <span className="text-[10px] text-[#64748B] font-mono-num">
                Heuristic attribution (not SHAP)
              </span>
            </div>

            {loading ? (
              <div className="h-44 flex items-center justify-center text-xs text-[#64748B]">
                Calculating factor attribution...
              </div>
            ) : (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={attributionChart} layout="vertical" margin={{ top: 4, right: 20, left: 30, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                    <XAxis type="number" stroke="#64748B" fontSize={10} />
                    <YAxis type="category" dataKey="name" stroke="#14243A" fontSize={10} width={150} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#DCE5EF',
                        borderRadius: '10px',
                        fontSize: '11px',
                        color: '#14243A'
                      }}
                    />
                    <Bar dataKey="points" name="Weighted Points" radius={[0, 4, 4, 0]}>
                      {attributionChart.map((entry, idx) => (
                        <Cell key={idx} fill={entry.isDefaulted ? '#94A3B8' : idx < 3 ? '#2563EB' : '#089DAD'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {engineData?.missingInputs && engineData.missingInputs.length > 0 && (
              <div className="p-2.5 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-[11px] text-[#B45309]">
                <strong>Defaulted / Missing Inputs:</strong> {engineData.missingInputs.join(', ')} (grey bars use baseline defaults).
              </div>
            )}
          </div>

          {/* Observed Factors & Limitations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#B91C1C] flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                Observed Trigger Factors
              </h4>
              <ul className="space-y-1.5 text-xs text-[#14243A]">
                {(engineData?.contributingFactors || location.why_at_risk || []).map((reason, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626] mt-1.5 shrink-0" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-[#EEF4FA] border border-[#DCE5EF] space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#14243A] flex items-center gap-1.5">
                <Info className="w-4 h-4 text-[#089DAD]" />
                Model Provenance & Limitations
              </h4>
              <p className="text-[11px] text-[#475569] leading-relaxed">
                {engineData?.modelType || 'Experimental Heuristic Geotechnical Model'} · Horizon:{' '}
                <strong>{engineData?.advisoryHorizon || 'Research Observation'}</strong>
              </p>
              <ul className="space-y-1 text-[11px] text-[#64748B]">
                {(engineData?.limitations || []).map((lim, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span>•</span>
                    <span>{lim}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Recommended Next Step */}
          <div className="p-4 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] space-y-1">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#2563EB] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Research & Field Verification Guidance
            </h4>
            <p className="text-xs text-[#14243A] leading-relaxed">
              {engineData?.recommendedAction || location.recommended_action}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-t border-[#DCE5EF] bg-[#F5F8FC]">
          <span className="text-[11px] text-[#64748B] font-mono-num">
            Computed: {engineData?.timestamp ? new Date(engineData.timestamp).toLocaleString() : location.last_updated}
          </span>
          <div className="flex items-center gap-2">
            {onBroadcastAlert && (
              <button
                type="button"
                onClick={() => onBroadcastAlert(location)}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-[#FFF7ED] hover:bg-orange-100 text-[#C2410C] border border-[#FED7AA]"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>Draft Advisory</span>
              </button>
            )}
            {onDispatchTeam && (
              <button
                type="button"
                onClick={() => onDispatchTeam(location)}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Coordination View</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-white border border-[#DCE5EF] hover:bg-[#EEF4FA] text-[#14243A]"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
