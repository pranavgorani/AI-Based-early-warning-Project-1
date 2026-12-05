import React, { useState } from 'react';
import { Incident, IncidentStatus } from '../types';
import {
  FileText,
  CheckCircle2,
  Clock,
  Truck,
  MapPin,
  Search,
  AlertTriangle,
  Users,
  XCircle,
  ShieldAlert
} from 'lucide-react';
import { api } from '../services/api';

interface IncidentManagementPageProps {
  incidents: Incident[];
  onIncidentUpdated: (incident: Incident) => void;
  onOpenEmergencyResponse?: () => void;
}

const STATUS_BADGE: Record<IncidentStatus, string> = {
  'Pending Verification': 'bg-amber-50 text-amber-700 border-amber-200',
  Verified: 'bg-blue-50 text-blue-700 border-blue-200',
  'Under Investigation': 'bg-cyan-50 text-cyan-800 border-cyan-200',
  'Response Initiated': 'bg-orange-50 text-orange-700 border-orange-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-slate-100 text-slate-600 border-slate-300'
};

export const IncidentManagementPage: React.FC<IncidentManagementPageProps> = ({
  incidents,
  onIncidentUpdated,
  onOpenEmergencyResponse
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(incidents[0] || null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);

  const filtered = incidents.filter(inc => {
    const matchSearch =
      inc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inc.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inc.district.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inc.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchStatus = statusFilter === 'All' || inc.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const handleStatusChange = async (id: string, newStatus: IncidentStatus) => {
    setUpdatingId(id);
    setUpdateError(null);
    try {
      const updated = await api.updateIncident(id, { status: newStatus });
      onIncidentUpdated(updated);
      if (selectedIncident?.id === id) setSelectedIncident(updated);
    } catch (err: any) {
      setUpdateError(
        err?.message ||
          'Sign in as an authorized Field Official, Disaster Officer, District Admin, or Super Admin to update workflow status.'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 bg-[#F5F8FC] min-h-full">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14243A] font-display flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-white border border-[#DCE5EF] text-[#2563EB] shadow-sm">
              <FileText className="w-5 h-5" />
            </span>
            Incident Triage &amp; Verification Queue
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Review field reports, inspect heuristic triage flags, detect potential duplicates, and update workflow state.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search ID, location, district..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="bg-white border border-[#DCE5EF] rounded-xl py-2 pl-9 pr-3 text-xs text-[#14243A] placeholder-[#64748B] focus:outline-none focus:border-[#2563EB] w-60 shadow-sm"
            />
          </div>
        </div>
      </div>

      {updateError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 text-xs text-red-700 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
          <span>{updateError}</span>
        </div>
      )}

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {['All', 'Pending Verification', 'Verified', 'Under Investigation', 'Response Initiated', 'Resolved', 'Rejected'].map(status => (
          <button
            key={status}
            onClick={() => setStatusFilter(status)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all border ${
              statusFilter === status
                ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-sm'
                : 'bg-white text-[#64748B] hover:text-[#14243A] border-[#DCE5EF]'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Incident List */}
        <div className="lg:col-span-5 space-y-3">
          {filtered.map(inc => (
            <div
              key={inc.id}
              onClick={() => setSelectedIncident(inc)}
              className={`p-4 rounded-2xl border cursor-pointer transition-all shadow-sm ${
                selectedIncident?.id === inc.id
                  ? 'bg-white border-[#2563EB] ring-2 ring-[#2563EB]/15'
                  : 'bg-white border-[#DCE5EF] hover:border-[#2563EB]/50'
              }`}
            >
              <div className="flex justify-between items-start gap-2">
                <span className="text-[11px] font-mono text-[#2563EB] font-bold">{inc.id}</span>
                <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${STATUS_BADGE[inc.status] || STATUS_BADGE['Pending Verification']}`}>
                  {inc.status}
                </span>
              </div>

              <h3 className="font-semibold text-[#14243A] text-sm mt-1.5 line-clamp-1">{inc.title}</h3>
              <p className="text-xs text-[#64748B] flex items-center gap-1 mt-1">
                <MapPin className="w-3.5 h-3.5 text-[#089DAD] shrink-0" />
                {inc.location} ({inc.district}, {inc.state})
              </p>

              <div className="flex items-center justify-between text-[11px] text-[#64748B] mt-3 pt-2.5 border-t border-[#DCE5EF]">
                <span
                  className={`font-semibold ${
                    inc.severity === 'Critical'
                      ? 'text-red-600'
                      : inc.severity === 'High'
                      ? 'text-orange-600'
                      : inc.severity === 'Moderate'
                      ? 'text-amber-600'
                      : 'text-emerald-600'
                  }`}
                >
                  Severity: {inc.severity}
                </span>
                <span className="font-mono">{new Date(inc.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="bg-white border border-[#DCE5EF] rounded-2xl p-8 text-center text-sm text-[#64748B]">
              No incident records match this filter criteria.
            </div>
          )}
        </div>

        {/* Right Detail View */}
        <div className="lg:col-span-7">
          {selectedIncident ? (
            <div className="bg-white border border-[#DCE5EF] rounded-2xl p-6 space-y-5 shadow-sm">
              <div className="flex justify-between items-start gap-4 pb-4 border-b border-[#DCE5EF]">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono text-[#2563EB] font-bold">{selectedIncident.id}</span>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                        STATUS_BADGE[selectedIncident.status] || STATUS_BADGE['Pending Verification']
                      }`}
                    >
                      {selectedIncident.status}
                    </span>
                    {selectedIncident.requires_expert_verification && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                        Human Review Required
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl font-bold text-[#14243A] font-display mt-1.5">{selectedIncident.title}</h2>
                  <p className="text-xs text-[#64748B] mt-1">
                    Reported by <strong className="text-[#14243A]">{selectedIncident.reported_by}</strong> ({selectedIncident.reporter_role}) ·{' '}
                    <span className="font-mono">{new Date(selectedIncident.created_at).toLocaleString()}</span>
                  </p>
                </div>

                {onOpenEmergencyResponse && (
                  <button
                    onClick={onOpenEmergencyResponse}
                    className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#2563EB] border border-blue-200 text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0"
                  >
                    <Truck className="w-4 h-4" /> Coordination Board
                  </button>
                )}
              </div>

              {selectedIncident.duplicate_warning && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-semibold">Potential Duplicate Flag:</strong> {selectedIncident.duplicate_warning}
                  </div>
                </div>
              )}

              {/* Evidence Photos if user attached any */}
              {selectedIncident.images && selectedIncident.images.length > 0 && (
                <div className="rounded-xl overflow-hidden border border-[#DCE5EF] bg-[#EEF4FA] max-h-56 flex items-center justify-center">
                  <img
                    src={selectedIncident.images[0]}
                    alt={selectedIncident.title}
                    className="w-full h-full object-cover max-h-56"
                  />
                </div>
              )}

              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-[#64748B] uppercase tracking-wider">Field Observation Summary</h4>
                <p className="text-sm text-[#14243A] leading-relaxed bg-[#F5F8FC] border border-[#DCE5EF] p-4 rounded-xl">
                  {selectedIncident.description}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-[#EEF4FA] border border-[#DCE5EF] p-3 rounded-xl">
                  <p className="text-[#64748B] text-[10px] uppercase font-semibold">Category</p>
                  <p className="font-semibold text-[#14243A] mt-0.5">{selectedIncident.issue_type}</p>
                </div>
                <div className="bg-[#EEF4FA] border border-[#DCE5EF] p-3 rounded-xl">
                  <p className="text-[#64748B] text-[10px] uppercase font-semibold">Road Corridor</p>
                  <p
                    className={`font-semibold mt-0.5 ${
                      selectedIncident.road_status === 'Blocked' || selectedIncident.road_status === 'Critical'
                        ? 'text-red-600'
                        : 'text-[#14243A]'
                    }`}
                  >
                    {selectedIncident.road_status}
                  </p>
                </div>
                <div className="bg-[#EEF4FA] border border-[#DCE5EF] p-3 rounded-xl">
                  <p className="text-[#64748B] text-[10px] uppercase font-semibold">Est. Affected</p>
                  <p className="font-semibold text-[#14243A] font-mono mt-0.5 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[#2563EB]" /> {selectedIncident.people_affected}
                  </p>
                </div>
                <div className="bg-[#EEF4FA] border border-[#DCE5EF] p-3 rounded-xl">
                  <p className="text-[#64748B] text-[10px] uppercase font-semibold">Coordinates</p>
                  <p className="font-semibold text-[#089DAD] font-mono mt-0.5">
                    {selectedIncident.latitude.toFixed(3)}, {selectedIncident.longitude.toFixed(3)}
                  </p>
                </div>
              </div>

              {selectedIncident.ai_preliminary_features && selectedIncident.ai_preliminary_features.length > 0 && (
                <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-3.5 space-y-1.5">
                  <p className="text-xs font-semibold text-[#2563EB]">Heuristic Text Feature Triage (Unverified Note)</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedIncident.ai_preliminary_features.map((feat, idx) => (
                      <span
                        key={idx}
                        className="text-[11px] bg-white border border-blue-200 text-[#14243A] px-2 py-0.5 rounded-md"
                      >
                        {feat}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Controls */}
              <div className="pt-4 border-t border-[#DCE5EF]">
                <h4 className="text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-3">
                  Verification &amp; Triage Workflow Controls (Officer / Admin Protected)
                </h4>
                <div className="flex flex-wrap gap-2">
                  {selectedIncident.status !== 'Verified' && (
                    <button
                      onClick={() => handleStatusChange(selectedIncident.id, 'Verified')}
                      disabled={updatingId === selectedIncident.id}
                      className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#2563EB] border border-blue-200 text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Mark Verified
                    </button>
                  )}

                  {selectedIncident.status !== 'Under Investigation' && (
                    <button
                      onClick={() => handleStatusChange(selectedIncident.id, 'Under Investigation')}
                      disabled={updatingId === selectedIncident.id}
                      className="px-3.5 py-2 rounded-xl bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border border-cyan-200 text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <Clock className="w-4 h-4" /> Under Investigation
                    </button>
                  )}

                  {selectedIncident.status !== 'Response Initiated' && (
                    <button
                      onClick={() => handleStatusChange(selectedIncident.id, 'Response Initiated')}
                      disabled={updatingId === selectedIncident.id}
                      className="px-3.5 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <AlertTriangle className="w-4 h-4" /> Initiate Response
                    </button>
                  )}

                  {selectedIncident.status !== 'Resolved' && (
                    <button
                      onClick={() => handleStatusChange(selectedIncident.id, 'Resolved')}
                      disabled={updatingId === selectedIncident.id}
                      className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Mark Resolved
                    </button>
                  )}

                  {selectedIncident.status !== 'Rejected' && (
                    <button
                      onClick={() => handleStatusChange(selectedIncident.id, 'Rejected')}
                      disabled={updatingId === selectedIncident.id}
                      className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4" /> Reject / Duplicate
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-[#DCE5EF] rounded-2xl p-12 text-center text-sm text-[#64748B]">
              Select an incident from the queue to inspect details and update workflow state.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
