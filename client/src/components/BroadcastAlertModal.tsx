import React, { useState } from 'react';
import { Alert, LocationData } from '../types';
import { api } from '../services/api';
import { geminiService } from '../services/geminiService';
import {
  X,
  Radio,
  Send,
  MessageSquare,
  Smartphone,
  Volume2,
  CheckCircle2,
  Sparkles,
  Globe,
  AlertTriangle
} from 'lucide-react';

interface BroadcastAlertModalProps {
  location?: LocationData | null;
  onClose: () => void;
  onAlertBroadcasted: (alert: Alert) => void;
}

export const BroadcastAlertModal: React.FC<BroadcastAlertModalProps> = ({
  location,
  onClose,
  onAlertBroadcasted
}) => {
  const [title, setTitle] = useState(
    location
      ? `ADVISORY DRAFT: Elevated Landslide Susceptibility — ${location.name}`
      : 'ADVISORY DRAFT: Elevated Slope Instability Sector'
  );
  const [severity, setSeverity] = useState<'Information' | 'Advisory' | 'Warning' | 'Emergency'>('Warning');
  const [message, setMessage] = useState(
    location
      ? `Heuristic monitoring notes elevated rainfall (${location.rainfall_24h} mm/24h) and soil moisture (${location.soil_moisture_pct}%) at ${location.name}, ${location.district} (${location.state}). Subject to authorized officer review.`
      : 'Elevated precipitation and slope moisture detected in monitored corridors. Subject to authorized officer verification.'
  );
  const [recommendedAction, setRecommendedAction] = useState(
    location?.recommended_action || 'Conduct field verification and review travel advisories prior to publication.'
  );
  const [hindiTranslation, setHindiTranslation] = useState(
    'मसौदा चेतावनी: संवेदनशील पहाड़ी मार्गों पर संभावित भूस्खलन जोखिम। अधिकारी समीक्षा आवश्यक।'
  );
  const [channels, setChannels] = useState<string[]>(['SMS', 'Mobile Push']);
  const [targetGroup, setTargetGroup] = useState('Reviewing Officers & District Control (Simulation Queue)');
  const [expiryHours, setExpiryHours] = useState(12);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const toggleChannel = (ch: string) => {
    setChannels(prev => (prev.includes(ch) ? prev.filter(c => c !== ch) : [...prev, ch]));
  };

  const handleGenerateWithAI = async () => {
    setIsGeneratingAI(true);
    setError(null);
    try {
      const res = await geminiService.generateAdvisoryBulletin({
        location: location ? location.name : 'Northeast Hill Corridor',
        district: location ? location.district : 'Monitored District',
        state: location ? location.state : 'NER',
        severity,
        risk_score: location ? location.risk_score : 75,
        target_audience: targetGroup
      });
      if (res.english) setMessage(res.english);
      if (res.regional) setHindiTranslation(res.regional);
    } catch (err: any) {
      setError(err?.message || 'Unable to generate AI draft.');
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const handleSubmitDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      const expiresAt = new Date(Date.now() + expiryHours * 3600 * 1000).toISOString();
      const created = await api.broadcastAlert({
        title,
        message: `${message}\n[Hindi Draft — Officer Review Required]: ${hindiTranslation}`,
        severity,
        alert_type: 'Landslide Risk Alert',
        location: location ? location.name : 'NER Corridor',
        district: location ? location.district : 'All Districts',
        state: location ? location.state : 'North East Region',
        target_users: targetGroup,
        channels: channels as any,
        status: 'Pending Review',
        expires_at: expiresAt,
        recommended_action: recommendedAction
      });
      setSuccess(true);
      setTimeout(() => {
        onAlertBroadcasted(created);
        onClose();
      }, 900);
    } catch (err: any) {
      setError(err?.message || 'Submission denied. Sign in as an authorized officer to submit advisory drafts.');
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14243A]/45 backdrop-blur-xs animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-label="Draft Simulated Advisory for Officer Review"
    >
      <div className="relative w-full max-w-xl bg-white border border-[#DCE5EF] rounded-2xl shadow-2xl overflow-hidden text-[#14243A]">
        <div className="flex items-center justify-between p-5 border-b border-[#DCE5EF] bg-[#F5F8FC]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]">
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#14243A]">Advisory Draft & Approval Queue</h3>
              <p className="text-xs text-[#64748B]">
                Simulation Mode — Submissions enter Pending Review; no real SMS/sirens are triggered.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#64748B] hover:text-[#14243A] rounded-lg hover:bg-[#EEF4FA]"
            aria-label="Close Advisory Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {success ? (
          <div className="p-10 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-[#F0FDF4] text-[#16A34A] border border-[#BBF7D0] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="text-base font-bold text-[#14243A]">Advisory Draft Queued for Officer Review</h4>
            <p className="text-xs text-[#64748B] max-w-md mx-auto">
              Recorded in the Alerts Center audit log in simulation mode.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmitDraft} className="p-5 sm:p-6 space-y-4 max-h-[76vh] overflow-y-auto text-xs">
            {error && (
              <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="font-semibold text-[#14243A] uppercase tracking-wider text-[11px]">
                  Severity Classification
                </label>
                <button
                  type="button"
                  onClick={handleGenerateWithAI}
                  disabled={isGeneratingAI}
                  className="text-[#2563EB] hover:underline font-semibold text-[11px] flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isGeneratingAI ? 'Drafting...' : 'Generate AI Draft'}</span>
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {(['Information', 'Advisory', 'Warning', 'Emergency'] as const).map(lvl => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSeverity(lvl)}
                    className={`py-2 text-xs font-semibold rounded-xl border transition-colors ${
                      severity === lvl
                        ? 'bg-[#2563EB] text-white border-[#2563EB]'
                        : 'bg-[#F5F8FC] border-[#DCE5EF] text-[#475569] hover:bg-[#EEF4FA]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[#14243A] uppercase tracking-wider text-[11px] mb-1">
                Advisory Title
              </label>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                required
                className="w-full px-3.5 py-2 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl text-xs text-[#14243A] focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#14243A] uppercase tracking-wider text-[11px] mb-1">
                English Draft (Requires Officer Review)
              </label>
              <textarea
                value={message}
                onChange={e => setMessage(e.target.value)}
                rows={3}
                required
                className="w-full px-3.5 py-2 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl text-xs text-[#14243A] focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#14243A] uppercase tracking-wider text-[11px] mb-1 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#089DAD]" />
                Hindi Draft (Verified Translation Required Before Live Use)
              </label>
              <textarea
                value={hindiTranslation}
                onChange={e => setHindiTranslation(e.target.value)}
                rows={2}
                className="w-full px-3.5 py-2 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl text-xs text-[#14243A] focus:outline-none focus:border-[#089DAD]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[#14243A] uppercase tracking-wider text-[11px] mb-1">
                  Recommended Action
                </label>
                <input
                  type="text"
                  value={recommendedAction}
                  onChange={e => setRecommendedAction(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl text-xs text-[#14243A]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#14243A] uppercase tracking-wider text-[11px] mb-1">
                  Expiration Window (Hours)
                </label>
                <select
                  value={expiryHours}
                  onChange={e => setExpiryHours(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl text-xs text-[#14243A]"
                >
                  <option value={6}>6 Hours</option>
                  <option value={12}>12 Hours</option>
                  <option value={24}>24 Hours</option>
                  <option value={48}>48 Hours</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[#14243A] uppercase tracking-wider text-[11px] mb-1.5">
                Simulated Channels
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { name: 'SMS', icon: Smartphone },
                  { name: 'Mobile Push', icon: Send },
                  { name: 'WhatsApp', icon: MessageSquare },
                  { name: 'Local Siren', icon: Volume2 }
                ].map(({ name, icon: Icon }) => {
                  const active = channels.includes(name);
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => toggleChannel(name)}
                      className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border text-xs font-semibold ${
                        active
                          ? 'bg-[#EFF6FF] text-[#2563EB] border-[#2563EB]'
                          : 'bg-[#F5F8FC] text-[#64748B] border-[#DCE5EF]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 flex items-center justify-end gap-2 border-t border-[#DCE5EF]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-[#14243A] bg-[#F5F8FC] border border-[#DCE5EF] hover:bg-[#EEF4FA] rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || channels.length === 0}
                className="flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-700 disabled:opacity-50 rounded-xl"
              >
                <Radio className="w-4 h-4" />
                <span>{isSubmitting ? 'Queueing Draft...' : 'Submit Draft for Officer Review'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
