import React, { useEffect, useState } from 'react';
import {
  Activity,
  Server,
  ShieldCheck,
  Database,
  DollarSign,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Zap,
  CloudSun,
  Radio,
  Sparkles,
  Info
} from 'lucide-react';
import { api } from '../services/api';

interface ServiceHealth {
  name: string;
  status: 'CONNECTED' | 'DEGRADED' | 'ERROR' | 'NOT CONFIGURED';
  latencyMs: number;
  lastSuccess: string | null;
  lastError: string | null;
  errorCount: number;
  totalRequests: number;
}

interface CostMetric {
  service: string;
  unit: string;
  dailyRequests: number;
  monthlyRequests: number;
  freeTierLimit: number;
  unitCostUSD: number;
  estimatedDailyUSD: number;
  estimatedMonthlyUSD: number;
  costProjectionUSD: number;
}

interface SystemHealthReport {
  timestamp: string;
  overallStatus: 'OPERATIONAL' | 'DEGRADED' | 'MAINTENANCE';
  services: Record<string, ServiceHealth>;
  cacheMetrics: {
    weatherHits: number;
    weatherMisses: number;
    weatherHitRatePct: number;
    aiHits: number;
    aiMisses: number;
  };
  limits: {
    maxWeatherRequests: number;
    currentWeatherRequests: number;
    maxGeminiRequests: number;
    currentGeminiRequests: number;
    maxRouteRequests: number;
    currentRouteRequests: number;
  };
  costs: {
    dailyTotalUSD: number;
    monthlyTotalUSD: number;
    projectedTotalUSD: number;
    currency: 'USD';
    disclaimer: string;
    breakdown: CostMetric[];
  };
  demoMode: boolean;
  databaseConfigured: boolean;
}

interface ApiHealthPageProps {
  onNavigate?: (page: string) => void;
}

export const ApiHealthPage: React.FC<ApiHealthPageProps> = ({ onNavigate }) => {
  const [report, setReport] = useState<SystemHealthReport | null>(null);
  const [basicHealth, setBasicHealth] = useState<{
    status: string;
    dataMode: string;
    demoMode: boolean;
    databaseConfigured: boolean;
    timestamp: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchHealth = async () => {
    setRefreshing(true);
    setError(null);
    try {
      const [hBasic, hAdmin] = await Promise.all([
        api.getHealth(),
        api.getAdminHealth()
      ]);
      setBasicHealth(hBasic);
      setReport(hAdmin);
    } catch (err: any) {
      setError(err?.message || 'Unable to reach /api/health or /api/admin/health.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchHealth();
    const timer = setInterval(fetchHealth, 30000);
    return () => clearInterval(timer);
  }, []);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'CONNECTED':
      case 'OPERATIONAL':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" /> {status}
          </span>
        );
      case 'DEGRADED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <AlertTriangle className="w-3.5 h-3.5" /> {status}
          </span>
        );
      case 'ERROR':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 text-red-700 border border-red-200">
            <XCircle className="w-3.5 h-3.5" /> {status}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#EEF4FA] text-[#64748B] border border-[#DCE5EF]">
            <Info className="w-3.5 h-3.5" /> {status}
          </span>
        );
    }
  };

  if (loading) {
    return (
      <div className="p-6 bg-[#F5F8FC] min-h-full">
        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-8 flex items-center gap-3 text-sm text-[#64748B] shadow-sm">
          <RefreshCw className="w-5 h-5 animate-spin text-[#2563EB]" />
          <span>Querying backend diagnostics (`/api/health` &amp; `/api/admin/health`)...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-6 bg-[#F5F8FC] min-h-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14243A] font-display flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-white border border-[#DCE5EF] text-[#2563EB] shadow-sm">
              <Activity className="w-5 h-5" />
            </span>
            API Health, Quotas &amp; Telemetry Diagnostics
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Live status checks for Express/Vercel API routes, Open-Meteo adapter, Gemini key presence, cache hit ratios, and free-tier budgets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {basicHealth && (
            <span className="px-3 py-1.5 rounded-xl bg-white border border-[#DCE5EF] text-xs font-mono text-[#14243A] shadow-sm">
              Mode: <strong>{basicHealth.dataMode}</strong>
            </span>
          )}
          <button
            onClick={fetchHealth}
            disabled={refreshing}
            className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-2 transition-colors disabled:opacity-50 shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh Telemetry
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-xs text-red-700 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            onClick={fetchHealth}
            className="px-3 py-1.5 rounded-lg bg-white border border-red-200 font-semibold hover:bg-red-100"
          >
            Retry
          </button>
        </div>
      )}

      {report && (
        <>
          {/* Summary KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#64748B] uppercase">Overall Status</p>
                <Server className="w-4 h-4 text-[#2563EB]" />
              </div>
              <div className="mt-2">{getStatusBadge(report.overallStatus)}</div>
              <p className="text-[11px] font-mono text-[#64748B] mt-2">
                {new Date(report.timestamp).toLocaleTimeString()}
              </p>
            </div>

            <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#64748B] uppercase">Weather Cache Hit Rate</p>
                <Zap className="w-4 h-4 text-[#089DAD]" />
              </div>
              <p className="text-2xl font-bold text-[#14243A] font-mono mt-1.5">
                {report.cacheMetrics.weatherHitRatePct}%
              </p>
              <p className="text-xs text-[#64748B] mt-1">
                {report.cacheMetrics.weatherHits} hits / {report.cacheMetrics.weatherMisses} misses
              </p>
            </div>

            <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#64748B] uppercase">Database Mode</p>
                <Database className="w-4 h-4 text-[#2563EB]" />
              </div>
              <p className="text-lg font-bold text-[#14243A] mt-1.5">
                {report.databaseConfigured ? 'PostgreSQL Configured' : 'In-Memory Demo Store'}
              </p>
              <p className="text-xs text-[#64748B] mt-1">
                DEMO_MODE flag: {report.demoMode ? 'true' : 'false'}
              </p>
            </div>

            <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#64748B] uppercase">Projected API Spend</p>
                <DollarSign className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-2xl font-bold text-emerald-600 font-mono mt-1.5">
                ${report.costs.projectedTotalUSD.toFixed(4)}
              </p>
              <p className="text-xs text-[#64748B] mt-1">Est. monthly projection (USD)</p>
            </div>
          </div>

          {/* Service Matrix */}
          <div className="bg-white border border-[#DCE5EF] rounded-2xl overflow-hidden shadow-sm">
            <div className="p-4 sm:p-5 border-b border-[#DCE5EF] bg-[#EEF4FA]/60 flex items-center justify-between">
              <h3 className="font-semibold text-[#14243A] text-sm font-display flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#2563EB]" /> Downstream Adapter &amp; Service Matrix
              </h3>
              <span className="text-[11px] font-mono text-[#64748B]">GET /api/admin/health</span>
            </div>
            <div className="divide-y divide-[#DCE5EF]">
              {Object.values(report.services).map(svc => (
                <div
                  key={svc.name}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F5F8FC]"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      {svc.name.includes('Weather') ? (
                        <CloudSun className="w-4 h-4 text-[#089DAD]" />
                      ) : svc.name.includes('Sensor') ? (
                        <Radio className="w-4 h-4 text-[#2563EB]" />
                      ) : svc.name.includes('Gemini') ? (
                        <Sparkles className="w-4 h-4 text-[#2563EB]" />
                      ) : (
                        <Database className="w-4 h-4 text-[#64748B]" />
                      )}
                      <span className="text-sm font-semibold text-[#14243A]">{svc.name}</span>
                      {getStatusBadge(svc.status)}
                    </div>
                    {svc.lastError && (
                      <p className="text-xs text-[#64748B] pl-6">{svc.lastError}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-5 text-xs font-mono text-[#64748B] pl-6 sm:pl-0">
                    <span>Latency: <strong className="text-[#14243A]">{svc.latencyMs} ms</strong></span>
                    <span>Requests: <strong className="text-[#14243A]">{svc.totalRequests}</strong></span>
                    <span>Errors: <strong className={svc.errorCount > 0 ? 'text-red-600' : 'text-emerald-600'}>{svc.errorCount}</strong></span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quotas & Cost Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 space-y-4 shadow-sm">
              <h3 className="font-semibold text-[#14243A] text-sm font-display">Daily Rate-Guard Utilization</h3>
              <div className="space-y-3 text-xs">
                {[
                  {
                    label: 'Open-Meteo Weather Requests',
                    used: report.limits.currentWeatherRequests,
                    max: report.limits.maxWeatherRequests
                  },
                  {
                    label: 'Gemini Copilot Requests',
                    used: report.limits.currentGeminiRequests,
                    max: report.limits.maxGeminiRequests
                  },
                  {
                    label: 'Route Advisory Requests',
                    used: report.limits.currentRouteRequests,
                    max: report.limits.maxRouteRequests
                  }
                ].map(item => {
                  const pct = item.max > 0 ? Math.min(100, Math.round((item.used / item.max) * 100)) : 0;
                  return (
                    <div key={item.label} className="space-y-1.5">
                      <div className="flex justify-between font-medium text-[#14243A]">
                        <span>{item.label}</span>
                        <span className="font-mono text-[#64748B]">
                          {item.used} / {item.max} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 bg-[#EEF4FA] rounded-full overflow-hidden border border-[#DCE5EF]">
                        <div
                          className="h-full bg-[#2563EB] rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              {onNavigate && (
                <button
                  onClick={() => onNavigate('data')}
                  className="text-xs font-semibold text-[#2563EB] hover:underline pt-1"
                >
                  Inspect Data Sources &amp; Provenance &rarr;
                </button>
              )}
            </div>

            <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 space-y-4 shadow-sm">
              <h3 className="font-semibold text-[#14243A] text-sm font-display">Service Cost Estimates</h3>
              <div className="space-y-2.5">
                {report.costs.breakdown.map(row => (
                  <div
                    key={row.service}
                    className="p-3 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF] flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#14243A]">{row.service}</p>
                      <p className="text-[11px] text-[#64748B] font-mono">
                        {row.dailyRequests} {row.unit}/day · Free tier: {row.freeTierLimit.toLocaleString()}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-[#14243A]">
                      ${row.estimatedMonthlyUSD.toFixed(4)}/mo
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-[#64748B] leading-relaxed">{report.costs.disclaimer}</p>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
