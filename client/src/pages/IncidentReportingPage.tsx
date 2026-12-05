import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Incident, IssueType, IncidentSeverity } from '../types';
import { api } from '../services/api';
import { geminiService, AITriageResult } from '../services/geminiService';
import { offlineQueue } from '../utils/offlineQueue';
import {
  FilePlus2,
  Camera,
  CheckCircle2,
  Upload,
  Smartphone,
  Shield,
  Send,
  Navigation,
  Sparkles,
  AlertTriangle,
  Trash2
} from 'lucide-react';

interface IncidentReportingPageProps {
  onIncidentSubmitted: (inc: Incident) => void;
  onNavigateToManagement: () => void;
  isOnlineMode?: boolean;
  onQueueChanged?: () => void;
}

export const IncidentReportingPage: React.FC<IncidentReportingPageProps> = ({
  onIncidentSubmitted,
  onNavigateToManagement,
  isOnlineMode = true,
  onQueueChanged
}) => {
  const { user } = useAuth();
  const [reportType, setReportType] = useState<'citizen' | 'field'>(
    user && user.role !== 'Citizen' ? 'field' : 'citizen'
  );

  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [district, setDistrict] = useState('Tawang');
  const [state, setState] = useState('Arunachal Pradesh');
  const [latitude, setLatitude] = useState<number>(27.5861);
  const [longitude, setLongitude] = useState<number>(91.8594);
  const [issueType, setIssueType] = useState<IssueType>('Land Cracks');
  const [severity, setSeverity] = useState<IncidentSeverity>('Moderate');
  const [description, setDescription] = useState('');
  const [roadStatus, setRoadStatus] = useState<'Open' | 'Partially Blocked' | 'Blocked' | 'Unknown'>('Unknown');
  const [peopleAffected, setPeopleAffected] = useState(0);

  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [submittedIncident, setSubmittedIncident] = useState<Incident | null>(null);
  const [queuedOfflineNotice, setQueuedOfflineNotice] = useState<string | null>(null);

  const [aiTriage, setAiTriage] = useState<AITriageResult | null>(null);
  const [isAnalyzingTriage, setIsAnalyzingTriage] = useState(false);

  const issueTypes: IssueType[] = [
    'Land Cracks',
    'Slope Movement',
    'Landslide',
    'Blocked Road',
    'Flash Flood',
    'Infrastructure Damage'
  ];

  const handleAutoGPS = () => {
    setIsGettingLocation(true);
    setGpsStatus('Requesting browser geolocation permission...');
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        pos => {
          setLatitude(Number(pos.coords.latitude.toFixed(4)));
          setLongitude(Number(pos.coords.longitude.toFixed(4)));
          setGpsStatus('GPS coordinates acquired from device.');
          setIsGettingLocation(false);
        },
        () => {
          setGpsStatus('GPS access denied or unavailable. Enter coordinates manually.');
          setIsGettingLocation(false);
        }
      );
    } else {
      setGpsStatus('Browser geolocation unavailable.');
      setIsGettingLocation(false);
    }
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Only PNG, JPEG, or WebP images are permitted.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Uploaded image exceeds the 5 MB size limit.');
      return;
    }
    setImageName(file.name);
    const reader = new FileReader();
    reader.onload = ev => {
      if (typeof ev.target?.result === 'string') {
        setUploadedImage(ev.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRunAiTriage = async () => {
    if (!location.trim() || description.trim().length < 10) {
      setError('Please enter location and a description (min 10 characters) before running preliminary triage.');
      return;
    }
    setError(null);
    setIsAnalyzingTriage(true);
    try {
      const res = await geminiService.analyzeIncidentTriage({
        title: title || `${issueType} near ${location}`,
        description,
        location,
        district,
        state,
        reportedSeverity: severity,
        imageBase64: uploadedImage || undefined
      });
      setAiTriage(res);
    } catch (err: any) {
      setError(err?.message || 'Preliminary AI triage failed.');
    } finally {
      setIsAnalyzingTriage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!location.trim()) {
      setError('Location or landmark is required.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Please provide at least 10 characters describing the observed hazard.');
      return;
    }

    const payload: Partial<Incident> = {
      title: title.trim() || `${issueType} Observed at ${location}`,
      location: location.trim(),
      district,
      state,
      latitude,
      longitude,
      severity,
      issue_type: issueType,
      description: description.trim(),
      images: uploadedImage ? [uploadedImage] : [],
      reported_by: user ? user.name : 'Community Observer',
      reporter_role: user ? user.role : reportType === 'citizen' ? 'Citizen' : 'Field Official',
      road_status: roadStatus,
      people_affected: Math.max(0, peopleAffected)
    };

    setIsSubmitting(true);
    setUploadProgress(35);

    if (!isOnlineMode || !navigator.onLine) {
      const localId = `LOCAL-${Date.now()}`;
      await offlineQueue.enqueue({
        localId,
        entityType: 'incident',
        payload,
        location: `${payload.location}, ${district}`,
        severity,
        queuedAt: new Date().toISOString(),
        syncStatus: 'pending',
        retryCount: 0,
        payloadSizeBytes: JSON.stringify(payload).length
      });
      onQueueChanged?.();
      setUploadProgress(100);
      setIsSubmitting(false);
      setQueuedOfflineNotice(`Offline mode active: Report queued in IndexedDB (${localId}) for synchronization.`);
      return;
    }

    try {
      setUploadProgress(70);
      const created = await api.createIncident(payload);
      setUploadProgress(100);
      setSubmittedIncident(created);
      onIncidentSubmitted(created);
    } catch (err: any) {
      setError(err?.message || 'Failed to submit report to server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-14 max-w-4xl mx-auto">
      <div className="border-b border-[#DCE5EF] pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <FilePlus2 className="w-5 h-5 text-[#2563EB]" />
          <h2 className="text-xl sm:text-2xl font-bold text-[#14243A]">
            Incident Reporting &amp; Visual Triage
          </h2>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]">
            HUMAN REVIEW REQUIRED
          </span>
        </div>
        <p className="text-xs text-[#64748B] mt-1">
          Submit hazard observations with optional photo evidence and GPS coordinates. All submissions enter the verification queue.
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#EEF4FA] border border-[#DCE5EF]">
        <button
          type="button"
          onClick={() => setReportType('citizen')}
          className={`py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
            reportType === 'citizen' ? 'bg-white text-[#2563EB] shadow-2xs' : 'text-[#64748B]'
          }`}
        >
          <Smartphone className="w-4 h-4" />
          <span>Citizen Quick Report</span>
        </button>
        <button
          type="button"
          onClick={() => setReportType('field')}
          className={`py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
            reportType === 'field' ? 'bg-white text-[#2563EB] shadow-2xs' : 'text-[#64748B]'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>Field Observation Mode</span>
        </button>
      </div>

      {queuedOfflineNotice && (
        <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-xs font-semibold space-y-2">
          <p>{queuedOfflineNotice}</p>
          <button
            type="button"
            onClick={() => {
              setQueuedOfflineNotice(null);
              setDescription('');
              setLocation('');
            }}
            className="px-3 py-1 rounded-lg bg-white border border-[#FDE68A]"
          >
            Queue Another Report
          </button>
        </div>
      )}

      {submittedIncident ? (
        <div className="tv-card rounded-2xl p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-[#F0FDF4] text-[#16A34A] border border-[#BBF7D0] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#16A34A]">
              Report Queued for Verification
            </span>
            <h3 className="text-xl font-bold font-mono-num text-[#14243A] mt-1">{submittedIncident.id}</h3>
            {submittedIncident.duplicate_warning && (
              <p className="mt-2 inline-block px-3 py-1 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] text-xs">
                {submittedIncident.duplicate_warning}
              </p>
            )}
          </div>

          <div className="max-w-md mx-auto p-4 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF] text-left text-xs space-y-1.5">
            <div className="flex justify-between"><span className="text-[#64748B]">Location:</span><strong>{submittedIncident.location}</strong></div>
            <div className="flex justify-between"><span className="text-[#64748B]">Hazard Type:</span><strong>{submittedIncident.issue_type}</strong></div>
            <div className="flex justify-between"><span className="text-[#64748B]">Status:</span><strong className="text-[#2563EB]">{submittedIncident.status}</strong></div>
          </div>

          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setSubmittedIncident(null);
                setTitle('');
                setLocation('');
                setDescription('');
                setUploadedImage(null);
                setAiTriage(null);
              }}
              className="px-4 py-2 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF] text-xs font-semibold text-[#14243A]"
            >
              Submit Another
            </button>
            <button
              type="button"
              onClick={onNavigateToManagement}
              className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-semibold"
            >
              View Review Queue
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="tv-card rounded-2xl p-6 space-y-5 text-xs">
          {error && (
            <div role="alert" className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Hazard Type */}
          <div>
            <label className="block font-bold uppercase tracking-wider text-[11px] text-[#14243A] mb-2">
              Observed Hazard Category
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {issueTypes.map(it => (
                <button
                  key={it}
                  type="button"
                  onClick={() => setIssueType(it)}
                  className={`p-2.5 rounded-xl border font-semibold text-left transition-colors ${
                    issueType === it
                      ? 'bg-[#EFF6FF] text-[#2563EB] border-[#2563EB]'
                      : 'bg-[#F5F8FC] text-[#475569] border-[#DCE5EF] hover:bg-[#EEF4FA]'
                  }`}
                >
                  {it}
                </button>
              ))}
            </div>
          </div>

          {reportType === 'field' && (
            <div>
              <label className="block font-bold uppercase tracking-wider text-[11px] text-[#14243A] mb-1">
                Report Title
              </label>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g., Tension crack along NH-13 shoulder"
                className="w-full px-3.5 py-2.5 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl text-[#14243A]"
              />
            </div>
          )}

          {/* Photo Upload (No preloaded stock photos) */}
          <div className="space-y-2">
            <label className="block font-bold uppercase tracking-wider text-[11px] text-[#14243A] flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5 text-[#089DAD]" />
              Photo Evidence (Optional — PNG/JPEG/WebP up to 5 MB)
            </label>
            <div className="p-4 rounded-xl bg-[#F5F8FC] border border-dashed border-[#CBD5E1] text-center space-y-3">
              {uploadedImage ? (
                <div className="space-y-2">
                  <img
                    src={uploadedImage}
                    alt="User uploaded hazard preview"
                    className="max-h-48 mx-auto rounded-lg border border-[#DCE5EF] object-contain"
                  />
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-[11px] text-[#64748B] font-mono-num">{imageName}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setUploadedImage(null);
                        setImageName(null);
                      }}
                      className="text-[#DC2626] hover:underline inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" /> Remove
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-[#64748B]">No photograph attached. Upload your own site photo if safe to capture.</p>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2">
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#DCE5EF] hover:border-[#2563EB] font-semibold text-[#14243A]">
                  <Upload className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>{uploadedImage ? 'Replace Photo' : 'Upload Photo'}</span>
                  <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImageFileChange} className="hidden" />
                </label>

                <button
                  type="button"
                  onClick={handleRunAiTriage}
                  disabled={isAnalyzingTriage}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#ECFEFF] border border-[#A5F3FC] text-[#0E7490] font-semibold"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isAnalyzingTriage ? 'Analyzing...' : 'Preliminary AI Feature Triage'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Preliminary AI Feature Triage Output */}
          {aiTriage && (
            <div className="p-4 rounded-xl bg-[#ECFEFF] border border-[#A5F3FC] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[#0E7490]">{aiTriage.verificationStatus}</span>
                <span className="font-mono-num text-[11px] text-[#14243A]">
                  Suggested Severity: <strong>{aiTriage.assessedSeverity}</strong>
                </span>
              </div>
              <p className="text-[11px] text-[#14243A]">
                <strong>Potential Visual Flags:</strong> {aiTriage.detectedFeatures.join(', ')}
              </p>
              <p className="text-[11px] text-[#64748B]">{aiTriage.disclaimer}</p>
            </div>
          )}

          {/* Location & GPS */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="font-bold uppercase tracking-wider text-[11px] text-[#14243A]">
                Location &amp; Coordinates
              </label>
              <button
                type="button"
                onClick={handleAutoGPS}
                disabled={isGettingLocation}
                className="font-semibold text-[#2563EB] hover:underline flex items-center gap-1"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>{isGettingLocation ? 'Requesting GPS...' : 'Use Device GPS'}</span>
              </button>
            </div>
            {gpsStatus && <p className="text-[11px] text-[#64748B]">{gpsStatus}</p>}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={location}
                onChange={e => setLocation(e.target.value)}
                placeholder="Landmark / Highway Km Marker *"
                required
                className="sm:col-span-2 px-3.5 py-2.5 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl text-[#14243A]"
              />
              <input
                type="text"
                value={district}
                onChange={e => setDistrict(e.target.value)}
                placeholder="District *"
                required
                className="px-3.5 py-2.5 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl text-[#14243A]"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <input
                type="text"
                value={state}
                onChange={e => setState(e.target.value)}
                placeholder="State"
                className="px-3 py-2 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl text-[#14243A]"
              />
              <input
                type="number"
                step="0.0001"
                value={latitude}
                onChange={e => setLatitude(Number(e.target.value))}
                aria-label="Latitude"
                className="px-3 py-2 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl font-mono-num text-[#14243A]"
              />
              <input
                type="number"
                step="0.0001"
                value={longitude}
                onChange={e => setLongitude(Number(e.target.value))}
                aria-label="Longitude"
                className="px-3 py-2 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl font-mono-num text-[#14243A]"
              />
            </div>
          </div>

          {/* Severity & Road Status */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold uppercase tracking-wider text-[11px] text-[#14243A] mb-1">
                Reported Severity
              </label>
              <select
                value={severity}
                onChange={e => setSeverity(e.target.value as IncidentSeverity)}
                className="w-full px-3 py-2 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl text-[#14243A]"
              >
                <option value="Low">Low</option>
                <option value="Moderate">Moderate</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="block font-bold uppercase tracking-wider text-[11px] text-[#14243A] mb-1">
                Road Status
              </label>
              <select
                value={roadStatus}
                onChange={e => setRoadStatus(e.target.value as any)}
                className="w-full px-3 py-2 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl text-[#14243A]"
              >
                <option value="Unknown">Unknown / Unverified</option>
                <option value="Open">Open</option>
                <option value="Partially Blocked">Partially Blocked</option>
                <option value="Blocked">Blocked</option>
              </select>
            </div>
            <div>
              <label className="block font-bold uppercase tracking-wider text-[11px] text-[#14243A] mb-1">
                Est. People Affected
              </label>
              <input
                type="number"
                min={0}
                value={peopleAffected}
                onChange={e => setPeopleAffected(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl font-mono-num text-[#14243A]"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold uppercase tracking-wider text-[11px] text-[#14243A] mb-1">
              Observation Details * (minimum 10 characters)
            </label>
            <textarea
              rows={3}
              required
              minLength={10}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Describe visible cracks, water seepage, debris, or road damage..."
              className="w-full px-3.5 py-2.5 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl text-[#14243A]"
            />
          </div>

          {isSubmitting && (
            <div className="w-full h-1.5 rounded-full bg-[#EEF4FA] overflow-hidden">
              <div className="h-full bg-[#2563EB] transition-all" style={{ width: `${uploadProgress}%` }} />
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 disabled:opacity-50 text-white font-semibold flex items-center justify-center gap-2"
          >
            <Send className="w-4 h-4" />
            <span>{isSubmitting ? 'Submitting Report...' : 'Submit Report to Verification Queue'}</span>
          </button>
        </form>
      )}
    </div>
  );
};
