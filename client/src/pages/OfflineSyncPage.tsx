import React, { useEffect, useState } from 'react';
import {
  Wifi,
  WifiOff,
  UploadCloud,
  RefreshCw,
  CheckCircle2,
  Database,
  AlertCircle,
  Clock,
  ShieldCheck,
  Trash2,
  AlertTriangle
} from 'lucide-react';
import { offlineQueue, OfflineQueuedRecord } from '../utils/offlineQueue';
import { api } from '../services/api';
import { Incident } from '../types';

interface OfflineSyncPageProps {
  isOnline: boolean;
  onToggleOnline: () => void;
  onNavigate: (page: string) => void;
  onIncidentSynced?: (incident: Incident) => void;
  onQueueChanged?: () => void;
}

export const OfflineSyncPage: React.FC<OfflineSyncPageProps> = ({
  isOnline,
  onToggleOnline,
  onNavigate,
  onIncidentSynced,
  onQueueChanged
}) => {
  const [queueList, setQueueList] = useState<OfflineQueuedRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const loadQueue = async () => {
    setIsLoading(true);
    try {
      const items = await offlineQueue.list();
      setQueueList(items);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadQueue();
  }, []);

  const syncSingle = async (item: OfflineQueuedRecord): Promise<'synced' | 'conflict' | 'failed'> => {
    await offlineQueue.update(item.localId, { syncStatus: 'syncing', lastError: undefined });
    try {
      const created = await api.createIncident({
        ...item.payload,
        title: item.payload.title || `Field Report (${item.location})`,
        location: item.location,
        severity: item.severity as any
      });
      await offlineQueue.update(item.localId, {
        syncStatus: 'synced',
        retryCount: item.retryCount + 1,
        lastError: undefined
      });
      if (onIncidentSynced) onIncidentSynced(created);
      return 'synced';
    } catch (err: any) {
      const msg = err?.message || 'Sync request failed';
      const isConflictOrAuth = msg.includes('409') || msg.includes('401') || msg.includes('403') || msg.toLowerCase().includes('duplicate');
      await offlineQueue.update(item.localId, {
        syncStatus: isConflictOrAuth ? 'conflict' : 'failed',
        retryCount: item.retryCount + 1,
        lastError: msg
      });
      return isConflictOrAuth ? 'conflict' : 'failed';
    }
  };

  const handleSyncAll = async () => {
    if (!isOnline) {
      setSyncError('Cannot push queued records while client transport is toggled to Offline Mode.');
      return;
    }
    const pendingItems = queueList.filter(i => i.syncStatus !== 'synced');
    if (pendingItems.length === 0) return;

    setIsSyncing(true);
    setSyncError(null);
    setSyncMessage(null);

    let okCount = 0;
    let errCount = 0;
    for (const item of pendingItems) {
      const outcome = await syncSingle(item);
      if (outcome === 'synced') okCount++;
      else errCount++;
    }

    await loadQueue();
    if (onQueueChanged) onQueueChanged();
    setIsSyncing(false);

    if (okCount > 0 && errCount === 0) {
      setSyncMessage(`Synchronized ${okCount} queued record(s) to the backend API.`);
    } else if (okCount > 0 || errCount > 0) {
      setSyncError(`Completed sync batch: ${okCount} succeeded, ${errCount} require attention (sign in or resolve duplicate/conflict).`);
    }
  };

  const handleRetryItem = async (item: OfflineQueuedRecord) => {
    if (!isOnline) {
      setSyncError('Switch transport toggle back to Online before retrying a queued item.');
      return;
    }
    setSyncError(null);
    setSyncMessage(null);
    const outcome = await syncSingle(item);
    await loadQueue();
    if (onQueueChanged) onQueueChanged();
    if (outcome === 'synced') {
      setSyncMessage(`Record ${item.localId} synced to server.`);
    }
  };

  const handleDeleteItem = async (localId: string) => {
    await offlineQueue.remove(localId);
    await loadQueue();
    if (onQueueChanged) onQueueChanged();
  };

  const handleClearSynced = async () => {
    const synced = queueList.filter(i => i.syncStatus === 'synced');
    for (const item of synced) {
      await offlineQueue.remove(item.localId);
    }
    await loadQueue();
    if (onQueueChanged) onQueueChanged();
  };

  const handleSeedSampleQueue = async () => {
    const sampleId = `LOCAL-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const payload = {
      title: 'Offline Field Slope Inspection (Sample Record)',
      location: 'Sela Ridge Marker Km 179',
      district: 'Tawang',
      state: 'Arunachal Pradesh',
      latitude: 27.515,
      longitude: 91.951,
      severity: 'Moderate',
      issue_type: 'Land Cracks',
      description: 'Sample offline queue test record captured in disconnected field mode.',
      road_status: 'Unknown',
      people_affected: 0,
      reported_by: 'Field Queue Tester',
      reporter_role: 'Field Official'
    };
    const payloadStr = JSON.stringify(payload);
    await offlineQueue.enqueue({
      localId: sampleId,
      entityType: 'incident',
      payload,
      location: `${payload.location}, ${payload.district}`,
      severity: payload.severity,
      queuedAt: new Date().toISOString(),
      syncStatus: 'pending',
      retryCount: 0,
      payloadSizeBytes: payloadStr.length
    });
    await loadQueue();
    if (onQueueChanged) onQueueChanged();
    setSyncMessage(`Added test record ${sampleId} to local IndexedDB queue.`);
  };

  const pendingCount = queueList.filter(i => i.syncStatus !== 'synced').length;
  const totalBytes = queueList.reduce((acc, item) => acc + (item.payloadSizeBytes || 0), 0);

  return (
    <div className="p-4 sm:p-6 space-y-6 bg-[#F5F8FC] min-h-full">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14243A] font-display flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-white border border-[#DCE5EF] text-[#2563EB] shadow-sm">
              <Database className="w-5 h-5" />
            </span>
            Offline Resilient Sync &amp; Local Queue
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Browser IndexedDB persistence for non-sensitive field incident drafts during hill-corridor network outages.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={onToggleOnline}
            className={`px-3.5 py-2 rounded-xl font-medium text-xs flex items-center gap-2 transition-colors border shadow-sm ${
              isOnline
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                : 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100'
            }`}
          >
            {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
            {isOnline ? 'Client Online (Toggle Offline Sim)' : 'Offline Mode Active (Go Online)'}
          </button>

          <button
            onClick={handleSyncAll}
            disabled={!isOnline || pendingCount === 0 || isSyncing}
            className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white font-semibold text-xs flex items-center gap-2 transition-colors disabled:opacity-50 shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Syncing Queue...' : `Sync Queued (${pendingCount})`}
          </button>
        </div>
      </div>

      {!isOnline && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
          <WifiOff className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900">
            <strong className="font-semibold">Simulated Disconnected Mode Active:</strong> New submissions on{' '}
            <button onClick={() => onNavigate('report')} className="underline font-semibold text-amber-800">
              Field Incident Reporting
            </button>{' '}
            are stored directly in browser IndexedDB without failing, and will sync when connectivity returns.
          </div>
        </div>
      )}

      {syncMessage && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{syncMessage}</span>
        </div>
      )}

      {syncError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{syncError}</span>
        </div>
      )}

      {/* Summary Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-sm">
          <p className="text-xs text-[#64748B] uppercase tracking-wider font-semibold">Pending Queue Size</p>
          <p className="text-3xl font-bold text-[#14243A] font-mono mt-1">{pendingCount} items</p>
          <p className="text-xs text-[#089DAD] mt-2 flex items-center gap-1.5 font-medium">
            <ShieldCheck className="w-4 h-4" /> Stored locally in browser IndexedDB
          </p>
        </div>

        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-sm">
          <p className="text-xs text-[#64748B] uppercase tracking-wider font-semibold">Estimated Payload Size</p>
          <p className="text-3xl font-bold text-[#2563EB] font-mono mt-1">
            {(totalBytes / 1024).toFixed(2)} KB
          </p>
          <p className="text-xs text-[#64748B] mt-2">Non-sensitive JSON incident metadata only</p>
        </div>

        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <p className="text-xs text-[#64748B] uppercase tracking-wider font-semibold">Last Checked</p>
            <p className="text-lg font-bold text-[#14243A] font-mono mt-1">{new Date().toLocaleTimeString()}</p>
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            <button
              onClick={() => onNavigate('report')}
              className="text-xs text-[#2563EB] hover:underline font-semibold"
            >
              Submit Report →
            </button>
            <button
              onClick={handleSeedSampleQueue}
              className="text-xs text-[#64748B] hover:text-[#14243A] underline font-medium ml-auto"
            >
              + Enqueue Test Draft
            </button>
          </div>
        </div>
      </div>

      {/* Queue List Table */}
      <div className="bg-white border border-[#DCE5EF] rounded-2xl overflow-hidden shadow-sm">
        <div className="p-4 sm:p-5 border-b border-[#DCE5EF] flex flex-wrap justify-between items-center gap-2 bg-[#EEF4FA]/60">
          <h3 className="font-semibold text-[#14243A] text-sm font-display">
            Local Store-and-Forward Queue ({queueList.length} records)
          </h3>
          <div className="flex items-center gap-3">
            {queueList.some(i => i.syncStatus === 'synced') && (
              <button
                onClick={handleClearSynced}
                className="text-xs text-[#64748B] hover:text-[#14243A] font-medium"
              >
                Clear Synced
              </button>
            )}
            <span className="text-[11px] font-mono text-[#64748B]">DB: terravion_offline_db</span>
          </div>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-sm text-[#64748B]">Reading local IndexedDB store...</div>
        ) : queueList.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
            <p className="text-sm font-semibold text-[#14243A]">Offline Queue Is Empty</p>
            <p className="text-xs text-[#64748B] max-w-md mx-auto">
              Switch to Offline Mode and file an incident draft on Field Reporting, or click “+ Enqueue Test Draft” above to test retry and conflict sync states.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#DCE5EF]">
            {queueList.map(item => (
              <div key={item.localId} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F5F8FC]">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono font-bold text-[#2563EB]">{item.localId}</span>
                    <span className="text-xs px-2 py-0.5 rounded-md bg-[#EEF4FA] border border-[#DCE5EF] text-[#14243A] font-medium">
                      Incident Draft
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                        item.severity === 'Critical'
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : item.severity === 'High'
                          ? 'bg-orange-50 text-orange-700 border-orange-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {item.severity}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[#14243A] truncate">{item.location}</p>
                  <p className="text-[11px] text-[#64748B] font-mono">
                    Queued: {new Date(item.queuedAt).toLocaleString()} · Retries: {item.retryCount} · {item.payloadSizeBytes} B
                  </p>
                  {item.lastError && (
                    <p className="text-xs text-red-600 flex items-center gap-1 mt-1">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      {item.lastError}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {item.syncStatus === 'synced' ? (
                    <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Synced
                    </span>
                  ) : item.syncStatus === 'syncing' ? (
                    <span className="text-xs font-semibold text-[#2563EB] flex items-center gap-1 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Syncing
                    </span>
                  ) : item.syncStatus === 'conflict' || item.syncStatus === 'failed' ? (
                    <button
                      onClick={() => handleRetryItem(item)}
                      className="text-xs font-semibold text-red-700 hover:bg-red-100 flex items-center gap-1 bg-red-50 px-2.5 py-1 rounded-full border border-red-200"
                    >
                      <UploadCloud className="w-3.5 h-3.5" /> Retry ({item.syncStatus})
                    </button>
                  ) : (
                    <button
                      onClick={() => handleRetryItem(item)}
                      className="text-xs font-semibold text-amber-700 hover:bg-amber-100 flex items-center gap-1 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200"
                    >
                      <Clock className="w-3.5 h-3.5" /> Pending · Push
                    </button>
                  )}

                  <button
                    onClick={() => handleDeleteItem(item.localId)}
                    title="Discard local draft"
                    className="p-1.5 rounded-lg text-[#64748B] hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Resilience Architecture Callout */}
      <div className="bg-[#EEF4FA] border border-[#DCE5EF] rounded-2xl p-5 flex items-start gap-4">
        <AlertCircle className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" />
        <div className="text-xs text-[#64748B] space-y-1">
          <h4 className="font-semibold text-[#14243A] text-sm">Offline Integrity &amp; Security Policy</h4>
          <p className="leading-relaxed">
            TERRAVION AI stores only non-sensitive queued incident draft payloads in browser IndexedDB (never cryptographic keys or elevated tokens). Syncing queued submissions still enforces live server-side authentication and duplicate-check validation.
          </p>
        </div>
      </div>
    </div>
  );
};
