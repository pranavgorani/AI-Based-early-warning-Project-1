import React, { Component, ErrorInfo, ReactNode, Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { api } from './services/api';
import { offlineQueue } from './utils/offlineQueue';
import {
  LocationData,
  SensorData,
  Incident,
  Alert,
  Road,
  EmergencyTeam,
  RiskPrediction,
  AnalyticsSummary,
  DataMode
} from './types';

import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { ExplainabilityModal } from './components/ExplainabilityModal';
import { BroadcastAlertModal } from './components/BroadcastAlertModal';
import { AICopilotModal } from './components/AICopilotModal';
import { CommandPalette } from './components/CommandPalette';
import { TerravionLogo } from './components/TerravionLogo';

import { CommandCenter } from './pages/CommandCenter';
import { LoginPage } from './pages/LoginPage';

// Route-based code splitting for heavy visualization & secondary modules
const LandingPage = lazy(() => import('./pages/LandingPage').then(m => ({ default: m.LandingPage })));
const LiveRiskMapPage = lazy(() => import('./pages/LiveRiskMapPage').then(m => ({ default: m.LiveRiskMapPage })));
const AIPredictionsPage = lazy(() => import('./pages/AIPredictionsPage').then(m => ({ default: m.AIPredictionsPage })));
const IncidentReportingPage = lazy(() => import('./pages/IncidentReportingPage').then(m => ({ default: m.IncidentReportingPage })));
const IncidentManagementPage = lazy(() => import('./pages/IncidentManagementPage').then(m => ({ default: m.IncidentManagementPage })));
const RainfallWeatherPage = lazy(() => import('./pages/RainfallWeatherPage').then(m => ({ default: m.RainfallWeatherPage })));
const SensorMonitoringPage = lazy(() => import('./pages/SensorMonitoringPage').then(m => ({ default: m.SensorMonitoringPage })));
const AlertsCenterPage = lazy(() => import('./pages/AlertsCenterPage').then(m => ({ default: m.AlertsCenterPage })));
const RoadConnectivityPage = lazy(() => import('./pages/RoadConnectivityPage').then(m => ({ default: m.RoadConnectivityPage })));
const EmergencyResponsePage = lazy(() => import('./pages/EmergencyResponsePage').then(m => ({ default: m.EmergencyResponsePage })));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage').then(m => ({ default: m.AnalyticsPage })));
const OfflineSyncPage = lazy(() => import('./pages/OfflineSyncPage').then(m => ({ default: m.OfflineSyncPage })));
const UserManagementPage = lazy(() => import('./pages/UserManagementPage').then(m => ({ default: m.UserManagementPage })));
const SystemArchitecturePage = lazy(() => import('./pages/SystemArchitecturePage').then(m => ({ default: m.SystemArchitecturePage })));
const ApiHealthPage = lazy(() => import('./pages/ApiHealthPage').then(m => ({ default: m.ApiHealthPage })));
const DataIntegrationPage = lazy(() => import('./pages/DataIntegrationPage').then(m => ({ default: m.DataIntegrationPage })));

// Error Boundary so client runtime issues render an actionable recovery view
interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends Component<{ children: ReactNode; onRecover: () => void }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Unexpected rendering failure' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('TERRAVION UI ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F8FC] text-[#14243A] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#DCE5EF] rounded-2xl p-6 shadow-sm space-y-4 text-center">
            <TerravionLogo size={40} showText={false} className="justify-center" />
            <h2 className="text-lg font-bold font-display">View Encountered an Error</h2>
            <p className="text-xs text-[#64748B] font-mono break-words">{this.state.message}</p>
            <button
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                this.props.onRecover();
              }}
              className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-semibold hover:bg-blue-700"
            >
              Return to Command Center
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const PageLoader: React.FC = () => (
  <div className="p-8 flex flex-col items-center justify-center min-h-[320px] text-center space-y-3 bg-[#F5F8FC]">
    <div className="w-9 h-9 rounded-xl border-2 border-[#DCE5EF] border-t-[#2563EB] animate-spin" />
    <p className="text-xs font-medium text-[#64748B]">Loading TERRAVION AI module...</p>
  </div>
);

const PATH_TO_PAGE: Record<string, string> = {
  '/': 'landing',
  '/login': 'login',
  '/dashboard': 'dashboard',
  '/map': 'live-map',
  '/live-map': 'live-map',
  '/predictions': 'ai-predictions',
  '/ai-predictions': 'ai-predictions',
  '/weather': 'weather',
  '/sensors': 'sensors',
  '/report': 'incident-report',
  '/incident-report': 'incident-report',
  '/incidents': 'incident-management',
  '/incident-management': 'incident-management',
  '/alerts': 'alerts',
  '/emergency': 'emergency-response',
  '/emergency-response': 'emergency-response',
  '/roads': 'road-connectivity',
  '/road-connectivity': 'road-connectivity',
  '/analytics': 'analytics',
  '/offline': 'offline-sync',
  '/offline-sync': 'offline-sync',
  '/data': 'data-integration',
  '/data-integration': 'data-integration',
  '/users': 'user-management',
  '/user-management': 'user-management',
  '/architecture': 'architecture',
  '/api-health': 'api-health'
};

const PAGE_ALIAS: Record<string, string> = {
  map: 'live-map',
  predictions: 'ai-predictions',
  report: 'incident-report',
  incidents: 'incident-management',
  emergency: 'emergency-response',
  roads: 'road-connectivity',
  data: 'data-integration',
  offline: 'offline-sync',
  users: 'user-management'
};

const PAGE_TO_PATH: Record<string, string> = {
  landing: '/',
  login: '/login',
  dashboard: '/dashboard',
  'live-map': '/map',
  'ai-predictions': '/predictions',
  weather: '/weather',
  sensors: '/sensors',
  'incident-report': '/report',
  'incident-management': '/incidents',
  alerts: '/alerts',
  'emergency-response': '/emergency',
  'road-connectivity': '/roads',
  analytics: '/analytics',
  'offline-sync': '/offline',
  'data-integration': '/data',
  'user-management': '/users',
  architecture: '/architecture',
  'api-health': '/api-health'
};

const resolveInitialPage = (): string => {
  if (typeof window === 'undefined') return 'landing';
  return PATH_TO_PAGE[window.location.pathname] || 'landing';
};

const MainAppContent: React.FC = () => {
  const { user, token } = useAuth();
  const isAuthenticated = Boolean(user && token);
  const [currentPage, setCurrentPage] = useState<string>(resolveInitialPage);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Global Operational Filters
  const [selectedState, setSelectedState] = useState('All States');
  const [selectedDistrict, setSelectedDistrict] = useState('All Districts');
  const [searchQuery, setSearchQuery] = useState('');
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  // Operational State & Provenance
  const [locations, setLocations] = useState<LocationData[]>([]);
  const [sensors, setSensors] = useState<SensorData[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [roads, setRoads] = useState<Road[]>([]);
  const [emergencyTeams, setEmergencyTeams] = useState<EmergencyTeam[]>([]);
  const [predictions, setPredictions] = useState<RiskPrediction[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [offlineCount, setOfflineCount] = useState(0);

  const [dataMode, setDataMode] = useState<DataMode>('DEMO');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  // Modals & Palettes
  const [explainabilityLoc, setExplainabilityLoc] = useState<LocationData | null>(null);
  const [broadcastModalLoc, setBroadcastModalLoc] = useState<LocationData | null | undefined>(undefined);
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  const refreshOfflineCount = useCallback(async () => {
    try {
      const queued = await offlineQueue.list();
      setOfflineCount(queued.filter(q => q.syncStatus !== 'synced').length);
    } catch {
      setOfflineCount(0);
    }
  }, []);

  const loadAllData = useCallback(async () => {
    setIsLoadingData(true);
    setDataError(null);
    try {
      const [healthRes, locs, sens, incs, alrs, rds, teams, preds, anls] = await Promise.all([
        api.getHealth().catch(() => null),
        api.getLocations(),
        api.getSensors(),
        api.getIncidents(),
        api.getAlerts(),
        api.getRoads(),
        api.getEmergencyTeams(),
        api.getPredictions(),
        api.getAnalyticsSummary()
      ]);

      setLocations(locs);
      setSensors(sens);
      setIncidents(incs);
      setAlerts(alrs);
      setRoads(rds);
      setEmergencyTeams(teams);
      setPredictions(preds);
      setAnalytics(anls);

      if (!isOnline) {
        setDataMode('OFFLINE');
      } else if (healthRes?.dataMode) {
        setDataMode(healthRes.dataMode);
      } else if (anls?.dataMode) {
        setDataMode(anls.dataMode);
      } else {
        setDataMode('DEMO');
      }
      setLastSyncedAt(new Date().toISOString());
    } catch (err: any) {
      setDataError(err?.message || 'Unable to synchronize telemetry from backend API.');
      setDataMode('OFFLINE');
    } finally {
      setIsLoadingData(false);
    }
  }, [isOnline]);

  useEffect(() => {
    loadAllData();
    refreshOfflineCount();
  }, [loadAllData, refreshOfflineCount]);

  // Listen to browser online/offline changes
  useEffect(() => {
    const goOnline = () => {
      setIsOnline(true);
      loadAllData();
    };
    const goOffline = () => {
      setIsOnline(false);
      setDataMode('OFFLINE');
    };
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, [loadAllData]);

  // Global Cmd+K / Ctrl+K listener for Command Palette
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Browser back/forward navigation support
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPage(resolveInitialPage());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((page: string) => {
    const canonicalPage = PAGE_ALIAS[page] || page;
    setCurrentPage(canonicalPage);
    setMobileSidebarOpen(false);
    const nextPath = PAGE_TO_PATH[canonicalPage] || '/dashboard';
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Reset district filter if state changes
  const handleSelectState = (state: string) => {
    setSelectedState(state);
    setSelectedDistrict('All Districts');
  };

  const availableDistricts = useMemo(() => {
    const set = new Set<string>();
    locations
      .filter(l => selectedState === 'All States' || l.state.toLowerCase() === selectedState.toLowerCase())
      .forEach(l => set.add(l.district));
    return Array.from(set).sort();
  }, [locations, selectedState]);

  // Filtered datasets driven by topbar state, district, and search query
  const filteredLocations = useMemo(() => {
    return locations.filter(l => {
      const matchState = selectedState === 'All States' || l.state.toLowerCase() === selectedState.toLowerCase();
      const matchDistrict =
        selectedDistrict === 'All Districts' || l.district.toLowerCase() === selectedDistrict.toLowerCase();
      const matchSearch =
        !searchQuery ||
        l.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        l.district.toLowerCase().includes(searchQuery.toLowerCase()) ||
        l.state.toLowerCase().includes(searchQuery.toLowerCase());
      return matchState && matchDistrict && matchSearch;
    });
  }, [locations, selectedState, selectedDistrict, searchQuery]);

  const filteredSensors = useMemo(() => {
    return sensors.filter(s => {
      const matchState = selectedState === 'All States' || s.state.toLowerCase() === selectedState.toLowerCase();
      const matchDistrict =
        selectedDistrict === 'All Districts' || s.district.toLowerCase() === selectedDistrict.toLowerCase();
      const matchSearch =
        !searchQuery ||
        s.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.location_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.district.toLowerCase().includes(searchQuery.toLowerCase());
      return matchState && matchDistrict && matchSearch;
    });
  }, [sensors, selectedState, selectedDistrict, searchQuery]);

  const filteredIncidents = useMemo(() => {
    return incidents.filter(i => {
      const matchState = selectedState === 'All States' || i.state.toLowerCase() === selectedState.toLowerCase();
      const matchDistrict =
        selectedDistrict === 'All Districts' || i.district.toLowerCase() === selectedDistrict.toLowerCase();
      const matchSearch =
        !searchQuery ||
        i.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        i.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
        i.district.toLowerCase().includes(searchQuery.toLowerCase());
      return matchState && matchDistrict && matchSearch;
    });
  }, [incidents, selectedState, selectedDistrict, searchQuery]);

  const filteredRoads = useMemo(() => {
    return roads.filter(r => {
      const matchState = selectedState === 'All States' || r.state.toLowerCase() === selectedState.toLowerCase();
      const matchDistrict =
        selectedDistrict === 'All Districts' || r.district.toLowerCase() === selectedDistrict.toLowerCase();
      return matchState && matchDistrict;
    });
  }, [roads, selectedState, selectedDistrict]);

  const activeAlertsCount = alerts.filter(a => a.status === 'Active' || a.status === 'Pending Review').length;
  const pendingIncidentsCount = incidents.filter(
    i => i.status === 'Pending Verification' || i.status === 'Under Investigation'
  ).length;

  // Standalone full-screen views
  if (currentPage === 'landing') {
    return (
      <AppErrorBoundary onRecover={() => navigate('dashboard')}>
        <Suspense fallback={<PageLoader />}>
          <LandingPage
            onLaunchDashboard={() => navigate('dashboard')}
            onExploreMap={() => navigate('map')}
            onRunSimulation={() => navigate('predictions')}
            onLoginClick={() => navigate(isAuthenticated ? 'dashboard' : 'login')}
            onReportIncident={() => navigate('report')}
          />
        </Suspense>
      </AppErrorBoundary>
    );
  }

  if (currentPage === 'login') {
    return (
      <AppErrorBoundary onRecover={() => navigate('landing')}>
        <LoginPage
          onSuccess={() => navigate('dashboard')}
          onBackToHome={() => navigate('landing')}
        />
      </AppErrorBoundary>
    );
  }

  return (
    <AppErrorBoundary onRecover={() => navigate('dashboard')}>
      <div className="min-h-screen flex flex-col bg-[#F5F8FC] text-[#14243A] font-sans overflow-x-hidden">
        <Navbar
          selectedState={selectedState}
          onSelectState={handleSelectState}
          selectedDistrict={selectedDistrict}
          onSelectDistrict={setSelectedDistrict}
          availableDistricts={availableDistricts}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          alerts={alerts}
          dataMode={isOnline ? dataMode : 'OFFLINE'}
          onOpenAlerts={() => navigate('alerts')}
          onNavigate={navigate}
          isOnline={isOnline}
          onToggleOnline={() => {
            const next = !isOnline;
            setIsOnline(next);
            setDataMode(next ? 'DEMO' : 'OFFLINE');
          }}
          offlineCount={offlineCount}
          onOpenCopilot={() => setIsCopilotOpen(true)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onToggleMobileMenu={() => setMobileSidebarOpen(prev => !prev)}
        />

        <div className="flex flex-1 min-h-0">
          <Sidebar
            currentPage={currentPage}
            onNavigate={navigate}
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed(prev => !prev)}
            mobileOpen={mobileSidebarOpen}
            onCloseMobile={() => setMobileSidebarOpen(false)}
            activeAlertsCount={activeAlertsCount}
            pendingIncidentsCount={pendingIncidentsCount}
            offlineCount={offlineCount}
          />

          <main className="flex-1 min-w-0 overflow-x-hidden bg-[#F5F8FC]">
            <Suspense fallback={<PageLoader />}>
              {currentPage === 'dashboard' && (
                <CommandCenter
                  locations={filteredLocations}
                  sensors={filteredSensors}
                  incidents={filteredIncidents}
                  alerts={alerts}
                  roads={filteredRoads}
                  analytics={analytics}
                  dataMode={isOnline ? dataMode : 'OFFLINE'}
                  lastSyncedAt={lastSyncedAt}
                  isLoadingData={isLoadingData}
                  dataError={dataError}
                  onRetryData={loadAllData}
                  onOpenExplainability={loc => setExplainabilityLoc(loc)}
                  onOpenBroadcast={loc => setBroadcastModalLoc(loc || null)}
                  onNavigate={navigate}
                  onOpenCopilot={() => setIsCopilotOpen(true)}
                />
              )}

              {currentPage === 'live-map' && (
                <LiveRiskMapPage
                  locations={filteredLocations}
                  sensors={filteredSensors}
                  incidents={filteredIncidents}
                  roads={filteredRoads}
                  onOpenExplainability={loc => setExplainabilityLoc(loc)}
                  onOpenBroadcast={loc => setBroadcastModalLoc(loc || null)}
                />
              )}

              {currentPage === 'ai-predictions' && (
                <AIPredictionsPage
                  predictions={predictions}
                  onPredictionAdded={newPred => setPredictions(prev => [newPred, ...prev])}
                />
              )}

              {currentPage === 'incident-report' && (
                <IncidentReportingPage
                  onIncidentSubmitted={inc => {
                    setIncidents(prev => [inc, ...prev]);
                    refreshOfflineCount();
                  }}
                  onNavigateToManagement={() => navigate('incident-management')}
                  isOnlineMode={isOnline}
                  onQueueChanged={refreshOfflineCount}
                />
              )}

              {currentPage === 'incident-management' && (
                <IncidentManagementPage
                  incidents={filteredIncidents}
                  onIncidentUpdated={updated =>
                    setIncidents(prev => prev.map(item => (item.id === updated.id ? updated : item)))
                  }
                  onOpenEmergencyResponse={() => navigate('emergency-response')}
                />
              )}

              {currentPage === 'weather' && <RainfallWeatherPage />}

              {currentPage === 'sensors' && (
                <SensorMonitoringPage
                  sensors={filteredSensors}
                  onSensorUpdated={updated =>
                    setSensors(prev => prev.map(item => (item.id === updated.id ? updated : item)))
                  }
                  onSensorAdded={newSens => setSensors(prev => [newSens, ...prev])}
                />
              )}

              {currentPage === 'alerts' && (
                <AlertsCenterPage
                  alerts={alerts}
                  onAlertUpdated={updated =>
                    setAlerts(prev => prev.map(item => (item.id === updated.id ? updated : item)))
                  }
                  onOpenBroadcast={() => setBroadcastModalLoc(null)}
                />
              )}

              {currentPage === 'road-connectivity' && (
                <RoadConnectivityPage
                  roads={filteredRoads}
                  onRoadUpdated={updated =>
                    setRoads(prev => prev.map(item => (item.id === updated.id ? updated : item)))
                  }
                />
              )}

              {currentPage === 'emergency-response' && (
                <EmergencyResponsePage
                  incidents={filteredIncidents}
                  emergencyTeams={emergencyTeams}
                  onTeamUpdated={updated =>
                    setEmergencyTeams(prev => prev.map(item => (item.id === updated.id ? updated : item)))
                  }
                  onOpenBroadcast={() => setBroadcastModalLoc(null)}
                />
              )}

              {currentPage === 'analytics' && <AnalyticsPage analytics={analytics} />}

              {currentPage === 'offline-sync' && (
                <OfflineSyncPage
                  isOnline={isOnline}
                  onToggleOnline={() => {
                    const next = !isOnline;
                    setIsOnline(next);
                    setDataMode(next ? 'DEMO' : 'OFFLINE');
                  }}
                  onNavigate={navigate}
                  onIncidentSynced={inc => {
                    setIncidents(prev => [inc, ...prev]);
                    refreshOfflineCount();
                  }}
                  onQueueChanged={refreshOfflineCount}
                />
              )}

              {currentPage === 'user-management' && <UserManagementPage />}
              {currentPage === 'architecture' && <SystemArchitecturePage />}
              {currentPage === 'api-health' && <ApiHealthPage onNavigate={navigate} />}
              {currentPage === 'data-integration' && <DataIntegrationPage onNavigate={navigate} />}
            </Suspense>
          </main>
        </div>

        {/* Modals & Palettes */}
        <ExplainabilityModal
          location={explainabilityLoc}
          onClose={() => setExplainabilityLoc(null)}
          onBroadcastAlert={loc => {
            setExplainabilityLoc(null);
            setBroadcastModalLoc(loc);
          }}
          onDispatchTeam={() => {
            setExplainabilityLoc(null);
            navigate('emergency');
          }}
        />

        {broadcastModalLoc !== undefined && (
          <BroadcastAlertModal
            location={broadcastModalLoc}
            onClose={() => setBroadcastModalLoc(undefined)}
            onAlertBroadcasted={newAlert => setAlerts(prev => [newAlert, ...prev])}
          />
        )}

        <AICopilotModal
          isOpen={isCopilotOpen}
          onClose={() => setIsCopilotOpen(false)}
          selectedState={selectedState}
        />

        <CommandPalette
          isOpen={isCommandPaletteOpen}
          onClose={() => setIsCommandPaletteOpen(false)}
          locations={locations}
          sensors={sensors}
          onNavigate={navigate}
          onSelectLocation={loc => {
            setExplainabilityLoc(loc);
          }}
        />

        {/* Subtle Research Footer */}
        <footer className="bg-white border-t border-[#DCE5EF] px-4 py-2 text-[11px] text-[#64748B] flex flex-wrap items-center justify-between gap-2">
          <span>
            TERRAVION AI — Independent Geospatial Disaster Intelligence Research Prototype · User:{' '}
            <strong className="text-[#14243A]">{user ? `${user.name} (${user.role})` : 'Guest Observer'}</strong>
          </span>
          <span className="font-mono">
            Mode: {isOnline ? dataMode : 'OFFLINE'} · Heuristic v2.0 · Ctrl+K Quick Search
          </span>
        </footer>
      </div>
    </AppErrorBoundary>
  );
};

export function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <MainAppContent />
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;
