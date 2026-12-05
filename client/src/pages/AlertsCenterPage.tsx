import React, { useState } from 'react';
import { Alert } from '../types';
import { api } from '../services/api';
import { RiskBadge } from '../components/RiskBadge';
import { Radio, CheckCircle2, XCircle, Clock, Search, Info, History } from 'lucide-react';

interface AlertsCenterPageProps {
  alerts: Alert[];
  onAlertUpdated: (alert: Alert) => void;
  onOpenBroadcast: () => void;
}

export const AlertsCenterPage: React.FC<AlertsCenterPageProps> = ({
  alerts,
  onAlertUpdated,
  onOpenBroadcast
}) => {
  const [selectedSeverity, setSelectedSeverity] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);

  const filteredAlerts = alerts.filter(a => {
    const matchesSev = selectedSeverity === 'All' || a.severity === selectedSeverity;
    const matchesStatus = selectedStatus === 'All' || a.status === selectedStatus;
    const matchesSearch =
      !search ||
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.location.toLowerCase().includes(search.toLowerCase()) ||
      a.message.toLowerCase().includes(search.toLowerCase());
    return matchesSev && matchesStatus && matchesSearch;
  });

  const handleTransition = async (alt: Alert, nextStatus: Alert['status']) => {
    setError(null);
    try {
      const updated = await api.updateAlert(alt.id, { status: nextStatus });
      onAlertUpdated(updated);
    } catch (err: any) {
      setError(err?.message || 'Officer authorization required to approve, reject, or acknowledge advisories.');
    }
  };

  return (
    <div className="space-y-6 pb-14">
      <div className="p-3.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] flex items-center gap-2">
        <Info className="w-4 h-4 text-[#D97706] shrink-0" />
        <span>
          <strong>Simulation Mode Active:</strong> SMS, WhatsApp, push, and siren channels are simulated. No live public notifications are transmitted.
        </span>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#DCE5EF] pb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#14243A] flex items-center gap-2">
            <Radio className="w-5 h-5 text-[#DC2626]" />
            <span>Advisory Drafts &amp; Officer Approval Center</span>
          </h2>
          <p className="text-xs text-[#64748B] mt-1">
            Review drafted advisories, track expiration timestamps, inspect audit logs, and approve/reject simulated dispatches.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenBroadcast}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold self-start md:self-auto"
        >
          <Radio className="w-3.5 h-3.5" />
          <span>New Advisory Draft</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs">{error}</div>
      )}

      {/* Filter Bar */}
      <div className="tv-card rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by severity"
            value={selectedSeverity}
            onChange={e => setSelectedSeverity(e.target.value)}
            className="bg-[#F5F8FC] border border-[#DCE5EF] rounded-lg px-3 py-1.5 font-medium"
          >
            <option value="All">All Severities</option>
            <option value="Emergency">Emergency</option>
            <option value="Warning">Warning</option>
            <option value="Advisory">Advisory</option>
            <option value="Information">Information</option>
          </select>

          <select
            aria-label="Filter by workflow status"
            value={selectedStatus}
            onChange={e => setSelectedStatus(e.target.value)}
            className="bg-[#F5F8FC] border border-[#DCE5EF] rounded-lg px-3 py-1.5 font-medium"
          >
            <option value="All">All Workflow States</option>
            <option value="Pending Review">Pending Review</option>
            <option value="Approved">Approved</option>
            <option value="Active">Active</option>
            <option value="Acknowledged">Acknowledged</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search advisory title or sector..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-8 pr-3 py-1.5 bg-[#F5F8FC] border border-[#DCE5EF] rounded-lg w-56"
          />
        </div>
      </div>

      {/* Alert Cards */}
      <div className="space-y-3.5">
        {filteredAlerts.map(alt => (
          <div key={alt.id} className="tv-card rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF4FA] pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-num text-xs font-bold text-[#2563EB]">{alt.id}</span>
                <RiskBadge level={alt.severity} size="sm" />
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EEF4FA] text-[#14243A] border border-[#DCE5EF]">
                  {alt.status}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]">
                  SIMULATION
                </span>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-[#64748B] font-mono-num">
                <Clock className="w-3.5 h-3.5" />
                <span>Created {new Date(alt.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                {alt.expires_at && <span>· Expires {new Date(alt.expires_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-[#14243A]">{alt.title}</h3>
              <p className="text-xs text-[#475569] mt-1 whitespace-pre-line leading-relaxed">{alt.message}</p>
            </div>

            <div className="p-3 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF] text-xs flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong className="text-[#14243A]">Action:</strong> <span className="text-[#475569]">{alt.recommended_action}</span>
              </span>
              <div className="flex items-center gap-2">
                {(alt.status === 'Pending Review' || alt.status === 'Draft') && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleTransition(alt, 'Approved')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F0FDF4] hover:bg-emerald-100 text-[#15803D] border border-[#BBF7D0] font-semibold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve (Sim)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTransition(alt, 'Rejected')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FEF2F2] hover:bg-red-100 text-[#B91C1C] border border-[#FECACA] font-semibold"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </>
                )}
                {alt.status === 'Active' && (
                  <button
                    type="button"
                    onClick={() => handleTransition(alt, 'Acknowledged')}
                    className="px-3 py-1 rounded-lg bg-white border border-[#DCE5EF] hover:border-[#2563EB] text-[#2563EB] font-semibold"
                  >
                    Acknowledge
                  </button>
                )}
              </div>
            </div>

            {alt.audit_log && alt.audit_log.length > 0 && (
              <div className="text-[11px] text-[#64748B] flex flex-wrap items-center gap-3 pt-1">
                <span className="inline-flex items-center gap-1 font-semibold text-[#14243A]">
                  <History className="w-3 h-3 text-[#089DAD]" /> Audit:
                </span>
                {alt.audit_log.map((entry, idx) => (
                  <span key={idx} className="font-mono-num">
                    {entry.action} by {entry.actor}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
