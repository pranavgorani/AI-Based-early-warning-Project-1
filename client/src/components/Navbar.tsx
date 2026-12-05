import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage, SUPPORTED_LANGUAGES } from '../context/LanguageContext';
import { Alert, DataMode } from '../types';
import { TerravionLogo } from './TerravionLogo';
import {
  Search,
  Globe,
  Bell,
  Wifi,
  WifiOff,
  LogOut,
  LogIn,
  ChevronDown,
  Sparkles,
  Menu,
  Database,
  ShieldCheck
} from 'lucide-react';

interface NavbarProps {
  selectedState: string;
  onSelectState: (state: string) => void;
  selectedDistrict?: string;
  onSelectDistrict?: (district: string) => void;
  availableDistricts?: string[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  alerts: Alert[];
  dataMode: DataMode;
  onOpenAlerts: () => void;
  onNavigate: (page: string) => void;
  isOnline?: boolean;
  onToggleOnline?: () => void;
  offlineCount?: number;
  onOpenCopilot?: () => void;
  onOpenCommandPalette?: () => void;
  onToggleMobileMenu?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  selectedState,
  onSelectState,
  selectedDistrict = 'All Districts',
  onSelectDistrict,
  availableDistricts = [],
  searchQuery,
  onSearchChange,
  alerts,
  dataMode,
  onOpenAlerts,
  onNavigate,
  isOnline = true,
  onToggleOnline,
  offlineCount = 0,
  onOpenCopilot,
  onOpenCommandPalette,
  onToggleMobileMenu
}) => {
  const { user, logout, isDemoSession } = useAuth();
  const { language, languageInfo, setLanguage, t } = useLanguage();

  const [isLangOpen, setIsLangOpen] = useState(false);
  const [isUserOpen, setIsUserOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  const activeAlertsCount = alerts.filter(a => a.status === 'Active' || a.status === 'Pending Review').length;

  const states = [
    'All States',
    'Arunachal Pradesh',
    'Assam',
    'Manipur',
    'Meghalaya',
    'Mizoram',
    'Nagaland',
    'Sikkim',
    'Tripura'
  ];

  const modeBadgeClass =
    dataMode === 'LIVE'
      ? 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]'
      : dataMode === 'DEMO'
      ? 'bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]'
      : 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]';

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-[#DCE5EF] text-[#14243A]">
      {/* Independent Research Prototype & Data Mode Top Strip */}
      <div className="bg-[#EEF4FA] border-b border-[#DCE5EF] px-4 py-1 text-[11px] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`px-2 py-0.5 rounded-full border font-mono-num text-[10px] font-bold shrink-0 ${modeBadgeClass}`}>
            {dataMode} MODE
          </span>
          <span className="truncate text-[#64748B] font-medium">
            {languageInfo.coverage === 'partial' ? t('partialLangNotice') : t('alertBanner')}
          </span>
        </div>
        <div className="hidden lg:flex items-center gap-3 shrink-0 text-[10px] text-[#64748B] font-mono-num">
          <span>INDEPENDENT RESEARCH PROTOTYPE</span>
          <span>•</span>
          <span>NER GEOSPATIAL RISK MONITORING</span>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2 sm:gap-3">
        {/* Left: Mobile Menu + Brand Identity */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {onToggleMobileMenu && (
            <button
              type="button"
              onClick={onToggleMobileMenu}
              className="md:hidden p-2 rounded-xl border border-[#DCE5EF] bg-[#F5F8FC] text-[#14243A] hover:bg-[#EEF4FA]"
              aria-label="Toggle Navigation Drawer"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="text-left focus-visible:outline-2 shrink-0"
            aria-label="TERRAVION AI Dashboard Home"
          >
            <div className="sm:hidden">
              <TerravionLogo size={32} showText={false} />
            </div>
            <div className="hidden sm:block">
              <TerravionLogo size={36} subtitle="Predict Earlier. Protect Better." />
            </div>
          </button>
        </div>

        {/* Center: Global State, District & Search/Command Palette */}
        <div className="hidden lg:flex items-center gap-2 flex-1 max-w-2xl mx-3">
          <div className="relative">
            <select
              aria-label="Filter by North Eastern State"
              value={selectedState}
              onChange={e => onSelectState(e.target.value)}
              className="appearance-none bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl px-3 py-1.5 pr-7 text-xs font-semibold text-[#14243A] focus:outline-none focus:border-[#2563EB] cursor-pointer"
            >
              {states.map(s => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#64748B] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {onSelectDistrict && (
            <div className="relative">
              <select
                aria-label="Filter by District"
                value={selectedDistrict}
                onChange={e => onSelectDistrict(e.target.value)}
                className="appearance-none bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl px-3 py-1.5 pr-7 text-xs font-semibold text-[#14243A] focus:outline-none focus:border-[#2563EB] cursor-pointer max-w-[150px]"
              >
                <option value="All Districts">All Districts</option>
                {availableDistricts.map(d => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[#64748B] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          )}

          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={t('searchPlaceholder')}
              value={searchQuery}
              onChange={e => onSearchChange(e.target.value)}
              onFocus={() => onOpenCommandPalette?.()}
              className="w-full bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl pl-9 pr-14 py-1.5 text-xs text-[#14243A] placeholder-[#64748B] focus:outline-none focus:border-[#2563EB]"
            />
            {onOpenCommandPalette && (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                className="absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-white border border-[#DCE5EF] text-[10px] font-mono-num text-[#64748B] hover:text-[#14243A]"
              >
                Ctrl+K
              </button>
            )}
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Online / Offline Cache Simulation Toggle */}
          {onToggleOnline && (
            <button
              type="button"
              onClick={onToggleOnline}
              title={isOnline ? 'Connected — click to simulate offline cache mode' : 'Offline mode active — click to reconnect'}
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition-colors ${
                isOnline
                  ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D] hover:bg-emerald-100'
                  : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C] hover:bg-red-100'
              }`}
            >
              {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              <span>{isOnline ? 'ONLINE' : 'OFFLINE'}</span>
              {offlineCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#F59E0B] text-white font-mono-num text-[10px]">
                  {offlineCount}
                </span>
              )}
            </button>
          )}

          {/* AI Copilot Trigger */}
          {onOpenCopilot && (
            <button
              type="button"
              onClick={onOpenCopilot}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#ECFEFF] border border-[#A5F3FC] text-[#0E7490] hover:bg-[#CFFAFE] transition-colors"
              title="Open TERRAVION AI Copilot"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#089DAD]" />
              <span className="hidden md:inline">AI Copilot</span>
            </button>
          )}

          {/* Language Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsLangOpen(!isLangOpen)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF] hover:border-[#93C5FD] text-xs font-semibold text-[#14243A]"
              aria-label="Select Language"
            >
              <Globe className="w-3.5 h-3.5 text-[#2563EB]" />
              <span className="hidden sm:inline uppercase font-mono-num">{language}</span>
              <ChevronDown className="w-3 h-3 text-[#64748B]" />
            </button>

            {isLangOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white border border-[#DCE5EF] rounded-xl shadow-xl p-1.5 z-50">
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B] border-b border-[#EEF4FA] mb-1">
                  Language Coverage
                </div>
                {SUPPORTED_LANGUAGES.map(lang => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => {
                      setLanguage(lang.code);
                      setIsLangOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 text-xs rounded-lg flex items-center justify-between transition-colors ${
                      language === lang.code ? 'bg-[#EFF6FF] text-[#2563EB] font-bold' : 'text-[#14243A] hover:bg-[#F5F8FC]'
                    }`}
                  >
                    <span>
                      {lang.label} <span className="text-[10px] text-[#64748B]">({lang.nativeLabel})</span>
                    </span>
                    <span
                      className={`text-[9px] font-mono-num px-1.5 py-0.5 rounded ${
                        lang.coverage === 'full' ? 'bg-[#F0FDF4] text-[#15803D]' : 'bg-[#FFFBEB] text-[#B45309]'
                      }`}
                    >
                      {lang.coverage === 'full' ? 'FULL' : 'PARTIAL'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Alerts Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsNotifOpen(!isNotifOpen)}
              className="relative p-2 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF] hover:border-[#93C5FD] text-[#14243A]"
              aria-label="Open Alert Queue"
            >
              <Bell className="w-4 h-4" />
              {activeAlertsCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#DC2626] text-[9px] font-bold text-white font-mono-num">
                  {activeAlertsCount}
                </span>
              )}
            </button>

            {isNotifOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-white border border-[#DCE5EF] rounded-xl shadow-xl p-3 z-50 space-y-2">
                <div className="flex items-center justify-between border-b border-[#EEF4FA] pb-2">
                  <span className="font-bold text-xs text-[#14243A]">Advisories & Drafts ({activeAlertsCount})</span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsNotifOpen(false);
                      onOpenAlerts();
                    }}
                    className="text-[11px] font-semibold text-[#2563EB] hover:underline"
                  >
                    Open Alerts Center
                  </button>
                </div>
                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                  {alerts.slice(0, 4).map(a => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => {
                        setIsNotifOpen(false);
                        onOpenAlerts();
                      }}
                      className="w-full text-left p-2 rounded-lg bg-[#F5F8FC] hover:bg-[#EEF4FA] border border-[#DCE5EF] text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#DC2626] text-[10px]">{a.severity} · {a.status}</span>
                        <span className="text-[10px] text-[#64748B]">{a.district}</span>
                      </div>
                      <p className="text-[#14243A] text-[11px] line-clamp-2 font-medium">{a.title}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* User Profile / Sign In */}
          <div className="relative">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => setIsUserOpen(!isUserOpen)}
                  className="flex items-center gap-2 p-1 sm:px-2.5 sm:py-1.5 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF] hover:border-[#93C5FD] text-xs text-[#14243A]"
                >
                  <div className="w-6 h-6 rounded-lg bg-[#2563EB] text-white flex items-center justify-center font-bold text-xs">
                    {user.name[0]}
                  </div>
                  <div className="hidden sm:block text-left">
                    <p className="font-bold text-[11px] text-[#14243A] leading-tight truncate max-w-[110px]">
                      {user.name}
                    </p>
                    <p className="text-[10px] text-[#089DAD] font-medium leading-tight">
                      {user.role}{isDemoSession ? ' (Sandbox)' : ''}
                    </p>
                  </div>
                  <ChevronDown className="w-3 h-3 text-[#64748B]" />
                </button>

                {isUserOpen && (
                  <div className="absolute right-0 mt-2 w-60 bg-white border border-[#DCE5EF] rounded-xl shadow-xl p-2.5 z-50 space-y-2">
                    <div className="p-2 border-b border-[#EEF4FA]">
                      <p className="font-bold text-xs text-[#14243A]">{user.name}</p>
                      <p className="text-[10px] text-[#64748B] truncate">{user.email}</p>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <span className="px-2 py-0.5 rounded bg-[#EFF6FF] text-[#2563EB] text-[10px] font-bold border border-[#BFDBFE]">
                          {user.role}
                        </span>
                        {isDemoSession && (
                          <span className="px-1.5 py-0.5 rounded bg-[#FFFBEB] text-[#B45309] text-[9px] font-bold border border-[#FDE68A]">
                            SANDBOX
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="px-2 text-[10px] text-[#64748B] flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-[#16A34A]" />
                      Roles are verified server-side.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setIsUserOpen(false);
                        onNavigate('login');
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-[#DC2626] hover:bg-[#FEF2F2] flex items-center gap-2 font-semibold"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{t('logout')}</span>
                    </button>
                  </div>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold shadow-xs"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{t('login')}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
