import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Map,
  Cpu,
  CloudRain,
  Activity,
  FilePlus2,
  ListTodo,
  Truck,
  Bell,
  LifeBuoy,
  BarChart3,
  Users,
  Network,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Database,
  Server,
  X
} from 'lucide-react';

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  activeAlertsCount: number;
  pendingIncidentsCount: number;
  offlineCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen = false,
  onCloseMobile,
  activeAlertsCount,
  pendingIncidentsCount,
  offlineCount = 0
}) => {
  const { t } = useLanguage();
  const { user } = useAuth();

  const navItems = [
    { id: 'dashboard', label: t('dashboard'), icon: LayoutDashboard, badge: null },
    { id: 'live-map', label: t('liveMap'), icon: Map, badge: '2D/3D' },
    { id: 'ai-predictions', label: t('aiPredictions'), icon: Cpu, badge: 'SIM' },
    { id: 'weather', label: t('rainfallWeather'), icon: CloudRain, badge: null },
    { id: 'sensors', label: t('sensorMonitoring'), icon: Activity, badge: 'LAB' },
    { id: 'incident-report', label: t('landslideReports'), icon: FilePlus2, badge: null },
    {
      id: 'incident-management',
      label: t('incidentManagement'),
      icon: ListTodo,
      badge: pendingIncidentsCount > 0 ? String(pendingIncidentsCount) : null
    },
    { id: 'alerts', label: t('alerts'), icon: Bell, badge: activeAlertsCount > 0 ? String(activeAlertsCount) : null, isAlert: true },
    { id: 'emergency-response', label: t('emergencyResponse'), icon: LifeBuoy, badge: null },
    { id: 'road-connectivity', label: t('roadConnectivity'), icon: Truck, badge: null },
    { id: 'data-integration', label: t('dataIntegration'), icon: Network, badge: null },
    { id: 'offline-sync', label: t('offlineSync'), icon: Database, badge: offlineCount > 0 ? String(offlineCount) : null },
    { id: 'analytics', label: t('analytics'), icon: BarChart3, badge: null },
    { id: 'api-health', label: t('apiHealth'), icon: Server, badge: null },
    { id: 'architecture', label: t('architecture'), icon: ShieldCheck, badge: null },
    ...(user?.role === 'Super Admin' || user?.role === 'District Administration'
      ? [{ id: 'user-management', label: t('userManagement'), icon: Users, badge: null }]
      : [])
  ];

  const handleSelect = (id: string) => {
    onNavigate(id);
    onCloseMobile?.();
  };

  const navContent = (isMobileDrawer: boolean) => (
    <div className="flex flex-col h-full bg-white text-[#14243A]">
      {isMobileDrawer && (
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#DCE5EF]">
          <span className="font-['Space_Grotesk'] font-bold text-sm text-[#14243A]">
            TERRAVION AI Navigation
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1.5 rounded-lg bg-[#F5F8FC] border border-[#DCE5EF] text-[#64748B] hover:text-[#14243A]"
            aria-label="Close Navigation Drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="flex-1 py-4 px-2.5 space-y-1 overflow-y-auto">
        {(!collapsed || isMobileDrawer) && (
          <div className="px-3 pb-1.5 text-[10px] font-bold tracking-wider uppercase text-[#64748B]">
            Platform Modules
          </div>
        )}

        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              title={collapsed && !isMobileDrawer ? item.label : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all relative ${
                isActive
                  ? 'bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE] shadow-2xs'
                  : 'text-[#475569] hover:text-[#14243A] hover:bg-[#F5F8FC] border border-transparent'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#2563EB]' : 'text-[#64748B]'}`}
                aria-hidden="true"
              />
              {(!collapsed || isMobileDrawer) && (
                <span className="truncate flex-1 text-left">{item.label}</span>
              )}
              {(!collapsed || isMobileDrawer) && item.badge && (
                <span
                  className={`text-[10px] font-bold font-mono-num px-1.5 py-0.5 rounded-full ${
                    item.isAlert
                      ? 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]'
                      : isActive
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-[#EEF4FA] text-[#475569] border border-[#DCE5EF]'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {(!collapsed || isMobileDrawer) && (
        <div className="p-3 m-2.5 rounded-xl bg-[#EEF4FA] border border-[#DCE5EF] space-y-1.5 text-[11px]">
          <div className="flex items-center justify-between font-semibold">
            <span className="text-[#14243A] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#089DAD]" />
              Heuristic Engine v2.0
            </span>
            <span className="text-[#089DAD] font-mono-num text-[10px]">READY</span>
          </div>
          <p className="text-[10px] text-[#64748B] leading-snug">
            Research prototype covering 8 North Eastern States. Not an official government warning service.
          </p>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (hidden on mobile < md to prevent horizontal overflow) */}
      <aside
        className={`hidden md:flex relative z-30 flex-col bg-white border-r border-[#DCE5EF] transition-all duration-200 shrink-0 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <button
          type="button"
          onClick={onToggleCollapse}
          className="flex absolute right-2.5 top-2.5 w-6 h-6 rounded-lg bg-[#F5F8FC] border border-[#DCE5EF] text-[#64748B] hover:text-[#14243A] hover:bg-[#EEF4FA] items-center justify-center z-30"
          title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          aria-label={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>
        {navContent(false)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 flex bg-[#14243A]/40 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation Menu"
          onClick={onCloseMobile}
        >
          <div
            className="w-72 max-w-[85vw] h-full shadow-2xl border-r border-[#DCE5EF]"
            onClick={e => e.stopPropagation()}
          >
            {navContent(true)}
          </div>
        </div>
      )}
    </>
  );
};
