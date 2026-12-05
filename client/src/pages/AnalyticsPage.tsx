import React, { useMemo } from 'react';
import { AnalyticsSummary } from '../types';
import {
  BarChart3,
  Download,
  TrendingUp,
  Layers,
  AlertTriangle,
  Info
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  Legend
} from 'recharts';

interface AnalyticsPageProps {
  analytics: AnalyticsSummary | null;
}

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({ analytics }) => {
  const stateData = useMemo(
    () =>
      analytics?.stateRiskDistribution?.length
        ? analytics.stateRiskDistribution
        : [
            { state: 'Arunachal Pradesh', low: 0, moderate: 1, high: 1, critical: 1 },
            { state: 'Meghalaya', low: 0, moderate: 1, high: 1, critical: 1 },
            { state: 'Sikkim', low: 0, moderate: 0, high: 2, critical: 0 },
            { state: 'Assam', low: 1, moderate: 1, high: 1, critical: 0 },
            { state: 'Nagaland', low: 1, moderate: 1, high: 1, critical: 0 },
            { state: 'Mizoram', low: 0, moderate: 1, high: 1, critical: 0 }
          ],
    [analytics]
  );

  const monthlyData = useMemo(
    () =>
      analytics?.monthlyIncidents?.length
        ? analytics.monthlyIncidents
        : [
            { month: 'Apr', incidents: 4, rainfall_avg: 120 },
            { month: 'May', incidents: 14, rainfall_avg: 260 },
            { month: 'Jun', incidents: 29, rainfall_avg: 410 },
            { month: 'Jul', incidents: 43, rainfall_avg: 495 },
            { month: 'Aug', incidents: 38, rainfall_avg: 440 },
            { month: 'Sep', incidents: 24, rainfall_avg: 310 }
          ],
    [analytics]
  );

  const handleExportCSV = () => {
    const csvRows = [
      ['TERRAVION AI - Regional Heuristic Risk & Incident Summary (Research Prototype)'],
      ['Generated', new Date().toISOString()],
      [''],
      ['State/Corridor', 'Low', 'Moderate', 'High', 'Critical'],
      ...stateData.map(s => [s.state, s.low, s.moderate, s.high, s.critical]),
      [''],
      ['Month', 'Recorded Historical Incidents (Demo Baseline)', 'Avg Rainfall (mm)'],
      ...monthlyData.map(m => [m.month, m.incidents, m.rainfall_avg])
    ];
    const csvContent = 'data:text/csv;charset=utf-8,' + csvRows.map(e => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'TERRAVION_AI_Analytics_Report_2026.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalElevatedZones = stateData.reduce((acc, s) => acc + s.high + s.critical, 0);

  return (
    <div className="p-4 sm:p-6 space-y-6 bg-[#F5F8FC] min-h-full">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14243A] font-display flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-white border border-[#DCE5EF] text-[#2563EB] shadow-sm">
              <BarChart3 className="w-5 h-5" />
            </span>
            Analytics &amp; Historical Vulnerability Trends
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Regional heuristic risk distributions across NER states and illustrative seasonal monsoon baselines.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="px-4 py-2 rounded-xl bg-white hover:bg-[#EEF4FA] text-[#14243A] border border-[#DCE5EF] text-xs font-semibold flex items-center gap-2 transition-colors shadow-sm"
        >
          <Download className="w-4 h-4 text-[#2563EB]" /> Export Research Report (CSV)
        </button>
      </div>

      {/* Honest Data Provenance Banner */}
      <div className="bg-[#EEF4FA] border border-[#DCE5EF] rounded-2xl p-3.5 flex items-center gap-3 text-xs text-[#64748B]">
        <Info className="w-4 h-4 text-[#2563EB] shrink-0" />
        <span>
          <strong className="text-[#14243A]">Data Notice:</strong> State-wise zone counts derive from active platform evaluations; monthly monsoon trend counts reflect illustrative NER historical patterns rather than an official government census feed.
        </span>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-sm">
          <p className="text-xs text-[#64748B] uppercase tracking-wider font-semibold">High / Critical Corridors</p>
          <p className="text-3xl font-bold text-[#14243A] font-mono mt-1">
            {analytics?.kpis?.activeHighRiskZones ?? totalElevatedZones}
          </p>
          <p className="text-xs text-[#64748B] mt-1.5">Evaluated by terravion-heuristic-v2.0</p>
        </div>

        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-sm">
          <p className="text-xs text-[#64748B] uppercase tracking-wider font-semibold">Sensor Telemetry Coverage</p>
          <p className="text-3xl font-bold text-[#089DAD] font-mono mt-1">
            {analytics?.sensorBreakdown?.online ?? 0}/{analytics?.sensorBreakdown?.total ?? 0}
          </p>
          <p className="text-xs text-[#64748B] mt-1.5">Virtual Telemetry Lab nodes reporting normally</p>
        </div>

        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-sm">
          <p className="text-xs text-[#64748B] uppercase tracking-wider font-semibold">Peak Seasonal Window</p>
          <p className="text-3xl font-bold text-[#EA580C] font-mono mt-1">Jun – Sep</p>
          <p className="text-xs text-[#64748B] mt-1.5">Southwest Monsoon rainfall concentration period</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 space-y-4 shadow-sm">
          <h3 className="text-sm font-semibold text-[#14243A] font-display flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#2563EB]" /> State-wise Risk Band Zone Count
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stateData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="state" tick={{ fill: '#64748B', fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#64748B', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#DCE5EF',
                    borderRadius: '12px',
                    color: '#14243A',
                    fontSize: '12px'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="low" stackId="a" fill="#16A34A" name="Low" />
                <Bar dataKey="moderate" stackId="a" fill="#F59E0B" name="Moderate" />
                <Bar dataKey="high" stackId="a" fill="#EA580C" name="High" />
                <Bar dataKey="critical" stackId="a" fill="#DC2626" name="Critical" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 space-y-4 shadow-sm">
          <h3 className="text-sm font-semibold text-[#14243A] font-display flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#089DAD]" /> Seasonal Landslide &amp; Rainfall Baseline (Illustrative)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="monsoonGradLight" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#089DAD" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#089DAD" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 11 }} />
                <YAxis tick={{ fill: '#64748B', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#DCE5EF',
                    borderRadius: '12px',
                    color: '#14243A',
                    fontSize: '12px'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Area
                  type="monotone"
                  dataKey="incidents"
                  stroke="#089DAD"
                  fill="url(#monsoonGradLight)"
                  strokeWidth={2.5}
                  name="Recorded Events"
                />
                <Area
                  type="monotone"
                  dataKey="rainfall_avg"
                  stroke="#2563EB"
                  fillOpacity={0}
                  strokeWidth={2}
                  name="Mean Rain (mm)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Vulnerability Overview Table */}
      <div className="bg-white border border-[#DCE5EF] rounded-2xl overflow-hidden shadow-sm">
        <div className="p-4 sm:p-5 border-b border-[#DCE5EF] bg-[#EEF4FA]/60 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-[#EA580C]" />
          <h3 className="font-semibold text-[#14243A] text-sm font-display">NER State Risk Distribution Matrix</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F5F8FC] text-[#64748B] border-b border-[#DCE5EF]">
              <tr>
                <th className="py-3 px-4 font-semibold">State</th>
                <th className="py-3 px-4 font-semibold">Critical</th>
                <th className="py-3 px-4 font-semibold">High</th>
                <th className="py-3 px-4 font-semibold">Moderate</th>
                <th className="py-3 px-4 font-semibold">Low</th>
                <th className="py-3 px-4 font-semibold">Band Focus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE5EF] text-[#14243A]">
              {stateData.map(row => (
                <tr key={row.state} className="hover:bg-[#F5F8FC]">
                  <td className="py-3 px-4 font-semibold">{row.state}</td>
                  <td className="py-3 px-4 font-mono font-bold text-[#DC2626]">{row.critical}</td>
                  <td className="py-3 px-4 font-mono font-bold text-[#EA580C]">{row.high}</td>
                  <td className="py-3 px-4 font-mono font-semibold text-[#F59E0B]">{row.moderate}</td>
                  <td className="py-3 px-4 font-mono text-[#16A34A]">{row.low}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                        row.critical > 0
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : row.high > 0
                          ? 'bg-orange-50 text-orange-700 border-orange-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {row.critical > 0 ? 'Critical Focus' : row.high > 0 ? 'Elevated Watch' : 'Routine Watch'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
