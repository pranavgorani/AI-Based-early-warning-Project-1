import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { TerravionLogo } from '../components/TerravionLogo';
import { Lock, Mail, ArrowRight, ChevronLeft, KeyRound, AlertTriangle, UserPlus, ShieldCheck } from 'lucide-react';

interface LoginPageProps {
  onSuccess: () => void;
  onBackToHome: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onSuccess, onBackToHome }) => {
  const { login, loginDemoProfile, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [district, setDistrict] = useState('Kamrup');
  const [stateName, setStateName] = useState('Assam');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const demoSandboxProfiles = [
    {
      id: 'demo-admin',
      role: 'Super Admin',
      label: 'Super Admin (Sandbox)',
      desc: 'Thresholds, diagnostics, alert approvals, user access'
    },
    {
      id: 'demo-officer',
      role: 'District Administration',
      label: 'District Officer (Sandbox)',
      desc: 'Review incidents, approve advisory drafts, coordinate teams'
    },
    {
      id: 'demo-field',
      role: 'Field Official',
      label: 'Field Inspector (Sandbox)',
      desc: 'Verify reports, update road status & virtual sensors'
    },
    {
      id: 'demo-citizen',
      role: 'Citizen',
      label: 'Citizen Observer (Sandbox)',
      desc: 'Submit field hazard reports & explore public risk maps'
    }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register({ name, email, password, district, state: stateName });
      }
      onSuccess();
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleSandboxLogin = async (profileId: string) => {
    setLoading(true);
    setError(null);
    try {
      await loginDemoProfile(profileId);
      onSuccess();
    } catch (err: any) {
      setError(err?.message || 'Sandbox login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F8FC] flex flex-col justify-center items-center px-4 py-12 relative text-[#14243A]">
      <button
        type="button"
        onClick={onBackToHome}
        className="absolute top-5 left-5 flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#14243A] bg-white border border-[#DCE5EF] px-3 py-1.5 rounded-xl shadow-2xs"
      >
        <ChevronLeft className="w-4 h-4" />
        <span>Back to TERRAVION Home</span>
      </button>

      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <TerravionLogo size={46} subtitle="Predict Earlier. Protect Better." />
          <p className="text-xs text-[#64748B]">
            Server-verified session authentication &amp; isolated research sandbox
          </p>
        </div>

        <div className="tv-card rounded-2xl p-6 space-y-5">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#EEF4FA] border border-[#DCE5EF] text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-2 rounded-lg transition-colors ${
                mode === 'login' ? 'bg-white text-[#2563EB] shadow-2xs' : 'text-[#64748B]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`py-2 rounded-lg transition-colors ${
                mode === 'register' ? 'bg-white text-[#2563EB] shadow-2xs' : 'text-[#64748B]'
              }`}
            >
              Register (Citizen)
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs font-medium flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
            {mode === 'register' && (
              <div>
                <label className="block font-semibold text-[#14243A] mb-1">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  required
                  placeholder="Your name"
                  className="w-full px-3.5 py-2.5 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl text-[#14243A]"
                />
              </div>
            )}

            <div>
              <label className="block font-semibold text-[#14243A] mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  placeholder="name@example.com"
                  className="w-full pl-9 pr-3 py-2.5 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl text-[#14243A] focus:outline-none focus:border-[#2563EB]"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[#14243A] mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  minLength={mode === 'register' ? 8 : 1}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2.5 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl text-[#14243A] focus:outline-none focus:border-[#2563EB]"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#14243A] mb-1">State</label>
                  <input
                    type="text"
                    value={stateName}
                    onChange={e => setStateName(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl text-[#14243A]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#14243A] mb-1">District</label>
                  <input
                    type="text"
                    value={district}
                    onChange={e => setDistrict(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl text-[#14243A]"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 disabled:opacity-50 text-white font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              {mode === 'login' ? (
                <>
                  <span>{loading ? 'Verifying...' : 'Sign In'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>{loading ? 'Creating Account...' : 'Create Citizen Account'}</span>
                </>
              )}
            </button>
          </form>

          {/* Isolated Demo Sandbox Accounts */}
          <div className="pt-4 border-t border-[#DCE5EF] space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#14243A] flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-[#089DAD]" />
                Isolated Demo Sandbox Profiles
              </span>
              <span className="text-[10px] font-mono-num text-[#64748B]">DEMO_MODE</span>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              {demoSandboxProfiles.map(acc => (
                <button
                  key={acc.id}
                  type="button"
                  disabled={loading}
                  onClick={() => handleSandboxLogin(acc.id)}
                  className="w-full text-left p-2.5 rounded-xl border border-[#DCE5EF] bg-[#F5F8FC] hover:bg-[#EFF6FF] hover:border-[#93C5FD] transition-colors flex items-center justify-between gap-2"
                >
                  <div>
                    <span className="font-bold text-xs text-[#14243A] block">{acc.label}</span>
                    <span className="text-[10px] text-[#64748B]">{acc.desc}</span>
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-1 rounded-lg bg-white border border-[#DCE5EF] text-[#2563EB] shrink-0">
                    Enter Sandbox
                  </span>
                </button>
              ))}
            </div>

            <p className="text-[10px] text-[#64748B] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
              <span>Sandbox accounts use isolated server-signed demo tokens and cannot bypass production auth checks.</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
