import React, { useState } from 'react';
import { Incident, EmergencyTeam } from '../types';
import { api } from '../services/api';
import { RiskBadge } from '../components/RiskBadge';
import { LifeBuoy, Send, Phone, Navigation, Compass, Sparkles, X, AlertTriangle, Info } from 'lucide-react';

interface EmergencyResponsePageProps {
  incidents: Incident[];
  emergencyTeams: EmergencyTeam[];
  onTeamUpdated: (team: EmergencyTeam) => void;
  onOpenBroadcast: () => void;
}

export const EmergencyResponsePage: React.FC<EmergencyResponsePageProps> = ({
  incidents,
  emergencyTeams,
  onTeamUpdated,
  onOpenBroadcast
}) => {
  const [dispatchModalTeam, setDispatchModalTeam] = useState<EmergencyTeam | null>(null);
  const [targetIncidentId, setTargetIncidentId] = useState<string>(incidents[0]?.id || '');
  const [error, setError] = useState<string | null>(null);

  const [situationSummary, setSituationSummary] = useState<any>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);

  const [routePlan, setRoutePlan] = useState<any>(null);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [routeOrigin, setRouteOrigin] = useState('Guwahati');
  const [routeDest, setRouteDest] = useState('Tawang');

  const rankedIncidents = [...incidents].sort((a, b) => {
    const sevWeight = (s: string) => (s === 'Critical' ? 100 : s === 'High' ? 70 : s === 'Moderate' ? 40 : 20);
    const roadWeight = (r: string) => (r === 'Blocked' ? 100 : r === 'Critical' ? 90 : r === 'Partially Blocked' ? 50 : 10);
    const scoreA = a.people_affected * 0.05 + sevWeight(a.severity) * 0.5 + roadWeight(a.road_status) * 0.45;
    const scoreB = b.people_affected * 0.05 + sevWeight(b.severity) * 0.5 + roadWeight(b.road_status) * 0.45;
    return scoreB - scoreA;
  });

  const handleGenerateSituationSummary = async () => {
    setLoadingSummary(true);
    setError(null);
    try {
      const summary = await api.getExecutiveSummary();
      setSituationSummary(summary);
    } catch (err: any) {
      setError(err?.message || 'Unable to generate summary.');
    } finally {
      setLoadingSummary(false);
    }
  };

  const handleComputeEmergencyRoute = async () => {
    setLoadingRoute(true);
    setError(null);
    try {
      const plan = await api.getEmergencyRoute(routeOrigin, routeDest, true);
      setRoutePlan(plan);
    } catch (err: any) {
      setError(err?.message || 'Unable to evaluate route.');
    } finally {
      setLoadingRoute(false);
    }
  };

  const handleDispatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispatchModalTeam) return;
    setError(null);
    try {
      const updated = await api.updateEmergencyTeam(dispatchModalTeam.id, {
        status: 'Deployed',
        assigned_incident_id: targetIncidentId
      });
      onTeamUpdated(updated);
      setDispatchModalTeam(null);
    } catch (err: any) {
      setError(err?.message || 'Sign in as an authorized officer to update simulated unit status.');
    }
  };

  return (
    <div className="space-y-6 pb-14">
      <div className="p-3.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-xs text-[#1E3A8A] flex items-center gap-2">
        <Info className="w-4 h-4 text-[#2563EB] shrink-0" />
        <span>
          <strong>Research Coordination Module:</strong> Resource units, road corridors, and dispatch statuses reflect demonstration records in simulation mode.
        </span>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#DCE5EF] pb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#14243A]">
            Emergency Coordination &amp; Route Assessment
          </h2>
          <p className="text-xs text-[#64748B] mt-1">
            Incident prioritization queue, resource directory, and transparent corridor availability checks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleGenerateSituationSummary}
            disabled={loadingSummary}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#ECFEFF] border border-[#A5F3FC] text-[#0E7490] text-xs font-semibold"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{loadingSummary ? 'Summarizing...' : 'Situation Briefing'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenBroadcast}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold"
          >
            <span>Draft Advisory</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs">{error}</div>
      )}

      {situationSummary && (
        <div className="tv-card rounded-2xl p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-[#EEF4FA] pb-2">
            <h3 className="font-bold text-[#14243A]">Research Telemetry Summary</h3>
            <span className="font-mono-num text-[11px] text-[#089DAD]">{situationSummary.dataConfidence}</span>
          </div>
          <p className="text-[#14243A] leading-relaxed">{situationSummary.currentSituation}</p>
          <p className="text-[#64748B]">{situationSummary.recommendedResponse}</p>
        </div>
      )}

      {/* Corridor Route Checker */}
      <div className="tv-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EEF4FA] pb-3">
          <div className="flex items-center gap-2">
            <Navigation className="w-4 h-4 text-[#2563EB]" />
            <div>
              <h3 className="text-sm font-bold text-[#14243A]">Corridor Route Availability Check</h3>
              <p className="text-[11px] text-[#64748B]">
                Returns illustrative demo detour for documented Tawang corridor; displays &ldquo;Route availability unknown&rdquo; when unverified.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleComputeEmergencyRoute}
            disabled={loadingRoute}
            className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 self-start sm:self-auto"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>{loadingRoute ? 'Checking...' : 'Check Corridor'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <input
            type="text"
            value={routeOrigin}
            onChange={e => setRouteOrigin(e.target.value)}
            placeholder="Origin (e.g., Guwahati or Imphal)"
            className="px-3 py-2 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl text-[#14243A]"
          />
          <input
            type="text"
            value={routeDest}
            onChange={e => setRouteDest(e.target.value)}
            placeholder="Destination (e.g., Tawang or Aizawl)"
            className="px-3 py-2 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl text-[#14243A]"
          />
        </div>

        {routePlan && (
          <div className="p-4 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF] space-y-2.5 text-xs">
            {routePlan.availabilityStatus === 'UNKNOWN' ? (
              <div className="flex items-start gap-2 text-[#B45309]">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong className="block">Route availability unknown</strong>
                  <p className="text-[#475569] mt-0.5">{routePlan.disclaimer}</p>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#14243A]">
                    {routePlan.origin} → {routePlan.destination} ({routePlan.recommendedRoute})
                  </span>
                  <span className="font-mono-num text-[11px] px-2 py-0.5 rounded bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]">
                    SIMULATION CORRIDOR
                  </span>
                </div>
                <p className="text-[#64748B]">
                  Demo Distance: <strong className="text-[#14243A]">{routePlan.distanceKm} km</strong> · Demo ETA:{' '}
                  <strong className="text-[#14243A]">{Math.floor(routePlan.durationMinutes / 60)}h {routePlan.durationMinutes % 60}m</strong>
                </p>
                <p className="text-[#475569]">{routePlan.disclaimer}</p>
              </>
            )}
          </div>
        )}
      </div>

      {/* Priority Queue */}
      <div className="tv-card rounded-2xl p-5 space-y-3">
        <h3 className="text-sm font-bold text-[#14243A]">Incident Prioritization Queue</h3>
        <div className="space-y-2.5">
          {rankedIncidents.slice(0, 4).map((inc, idx) => (
            <div key={inc.id} className="p-3.5 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-num font-bold text-[#2563EB]">#{idx + 1} · {inc.id}</span>
                  <RiskBadge level={inc.severity} size="sm" />
                </div>
                <p className="font-bold text-[#14243A] mt-1">{inc.title}</p>
                <p className="text-[#64748B]">{inc.location} ({inc.district}, {inc.state}) · Road: {inc.road_status}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTargetIncidentId(inc.id);
                  setDispatchModalTeam(emergencyTeams[0] || null);
                }}
                className="px-3.5 py-2 rounded-xl bg-white border border-[#DCE5EF] hover:border-[#2563EB] text-[#2563EB] font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Assign Unit (Sim)</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Resource Directory */}
      <div className="tv-card rounded-2xl p-5 space-y-3">
        <h3 className="text-sm font-bold text-[#14243A] flex items-center gap-2">
          <LifeBuoy className="w-4 h-4 text-[#089DAD]" />
          Sample Response Resource Directory
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {emergencyTeams.map(team => (
            <div key={team.id} className="p-4 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF] space-y-2 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono-num text-[10px] text-[#2563EB]">{team.id}</span>
                  <h4 className="font-bold text-[#14243A]">{team.name}</h4>
                  <p className="text-[11px] text-[#64748B]">{team.base_location} ({team.state})</p>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white border border-[#DCE5EF]">
                  {team.status}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[#DCE5EF] text-[11px]">
                <span className="text-[#64748B] inline-flex items-center gap-1 font-mono-num">
                  <Phone className="w-3 h-3 text-[#089DAD]" /> {team.contact_number}
                </span>
                <button
                  type="button"
                  onClick={() => setDispatchModalTeam(team)}
                  className="text-[#2563EB] font-semibold hover:underline"
                >
                  Update (Sim)
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {dispatchModalTeam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14243A]/45 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white border border-[#DCE5EF] rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EEF4FA] pb-2">
              <h3 className="text-sm font-bold text-[#14243A]">Simulate Unit Assignment</h3>
              <button type="button" onClick={() => setDispatchModalTeam(null)} aria-label="Close">
                <X className="w-4 h-4 text-[#64748B]" />
              </button>
            </div>
            <form onSubmit={handleDispatchSubmit} className="space-y-3 text-xs">
              <p className="text-[#64748B]">Unit: <strong className="text-[#14243A]">{dispatchModalTeam.name}</strong></p>
              <select
                value={targetIncidentId}
                onChange={e => setTargetIncidentId(e.target.value)}
                className="w-full px-3 py-2 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl"
              >
                {incidents.map(i => (
                  <option key={i.id} value={i.id}>[{i.severity}] {i.title}</option>
                ))}
              </select>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setDispatchModalTeam(null)} className="px-4 py-2 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF]">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-[#2563EB] text-white font-semibold">
                  Confirm (Simulation)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
