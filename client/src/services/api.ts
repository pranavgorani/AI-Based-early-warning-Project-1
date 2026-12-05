import {
  User,
  LocationData,
  SensorData,
  Incident,
  Alert,
  Road,
  EmergencyTeam,
  RiskPrediction,
  AnalyticsSummary,
  DataMode,
  HeuristicEngineResult
} from '../types';
import {
  initialLocations,
  initialSensors,
  initialIncidents,
  initialAlerts,
  initialRoads,
  initialEmergencyTeams,
  initialPredictions
} from '../data/seedData';

const BASE_URL = '/api';

const getStorage = <T>(key: string, defaultVal: T): T => {
  try {
    const saved = localStorage.getItem(`terravion_${key}`);
    return saved ? JSON.parse(saved) : defaultVal;
  } catch {
    return defaultVal;
  }
};

const setStorage = <T>(key: string, val: T): void => {
  try {
    localStorage.setItem(`terravion_${key}`, JSON.stringify(val));
  } catch (e) {
    console.warn('LocalStorage save failed', e);
  }
};

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('terravion_token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(extra || {})
  };
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`Unexpected response format (${res.status}). Backend API may be unreachable.`);
  }
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export const api = {
  // Health & Application Mode Detection
  getHealth: async (): Promise<{
    status: string;
    dataMode: DataMode;
    demoMode: boolean;
    databaseConfigured: boolean;
    timestamp: string;
  }> => {
    const res = await fetch(`${BASE_URL}/health`);
    return parseJsonOrThrow(res);
  },

  // Strict Authentication — NEVER bypasses failures or creates fallback users
  login: async (email: string, password: string): Promise<{ token: string; user: User; isDemoSession?: boolean }> => {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return parseJsonOrThrow(res);
  },

  demoLogin: async (profileId: string): Promise<{ token: string; user: User; isDemoSession: boolean }> => {
    const res = await fetch(`${BASE_URL}/auth/demo-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profileId })
    });
    return parseJsonOrThrow(res);
  },

  register: async (params: {
    name: string;
    email: string;
    password: string;
    district: string;
    state: string;
  }): Promise<{ token: string; user: User }> => {
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params)
    });
    return parseJsonOrThrow(res);
  },

  verifySession: async (token: string): Promise<User | null> => {
    try {
      const res = await fetch(`${BASE_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.status === 401 || res.status === 403) return null;
      if (!res.ok) return getStorage<User | null>('user', null);
      const data = await parseJsonOrThrow<{ user: User }>(res);
      return data.user;
    } catch {
      // Network unreachable: retain cached read-only view if offline
      return getStorage<User | null>('user', null);
    }
  },

  getUsers: async (): Promise<User[]> => {
    const res = await fetch(`${BASE_URL}/users`, { headers: authHeaders() });
    return parseJsonOrThrow(res);
  },

  // Locations (read with offline cache fallback)
  getLocations: async (state?: string, district?: string): Promise<LocationData[]> => {
    try {
      const params = new URLSearchParams();
      if (state && state !== 'All States') params.append('state', state);
      if (district && district !== 'All Districts') params.append('district', district);
      const res = await fetch(`${BASE_URL}/locations?${params.toString()}`);
      const data = await parseJsonOrThrow<LocationData[]>(res);
      if (!state && !district) setStorage('locations', data);
      return data;
    } catch {
      let list = getStorage<LocationData[]>('locations', initialLocations);
      if (state && state !== 'All States') list = list.filter(l => l.state.toLowerCase() === state.toLowerCase());
      if (district && district !== 'All Districts') list = list.filter(l => l.district.toLowerCase() === district.toLowerCase());
      return list;
    }
  },

  // Sensors
  getSensors: async (): Promise<SensorData[]> => {
    try {
      const res = await fetch(`${BASE_URL}/sensors`);
      const data = await parseJsonOrThrow<SensorData[]>(res);
      setStorage('sensors', data);
      return data;
    } catch {
      return getStorage<SensorData[]>('sensors', initialSensors);
    }
  },

  createSensor: async (sensor: Partial<SensorData>): Promise<SensorData> => {
    const res = await fetch(`${BASE_URL}/sensors`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(sensor)
    });
    return parseJsonOrThrow(res);
  },

  updateSensor: async (id: string, updates: Partial<SensorData>): Promise<SensorData> => {
    const res = await fetch(`${BASE_URL}/sensors/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(updates)
    });
    return parseJsonOrThrow(res);
  },

  // Incidents
  getIncidents: async (): Promise<Incident[]> => {
    try {
      const res = await fetch(`${BASE_URL}/incidents`);
      const data = await parseJsonOrThrow<Incident[]>(res);
      setStorage('incidents', data);
      return data;
    } catch {
      return getStorage<Incident[]>('incidents', initialIncidents);
    }
  },

  createIncident: async (incident: Partial<Incident>): Promise<Incident> => {
    const res = await fetch(`${BASE_URL}/incidents`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(incident)
    });
    return parseJsonOrThrow(res);
  },

  updateIncident: async (id: string, updates: Partial<Incident>): Promise<Incident> => {
    const res = await fetch(`${BASE_URL}/incidents/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(updates)
    });
    return parseJsonOrThrow(res);
  },

  // Alerts (Protected officer workflow)
  getAlerts: async (): Promise<Alert[]> => {
    try {
      const res = await fetch(`${BASE_URL}/alerts`);
      const data = await parseJsonOrThrow<Alert[]>(res);
      setStorage('alerts', data);
      return data;
    } catch {
      return getStorage<Alert[]>('alerts', initialAlerts);
    }
  },

  broadcastAlert: async (alert: Partial<Alert> & { force?: boolean }): Promise<Alert> => {
    const res = await fetch(`${BASE_URL}/alerts`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(alert)
    });
    return parseJsonOrThrow(res);
  },

  updateAlert: async (id: string, updates: Partial<Alert> & { notes?: string }): Promise<Alert> => {
    const res = await fetch(`${BASE_URL}/alerts/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(updates)
    });
    return parseJsonOrThrow(res);
  },

  // Roads
  getRoads: async (): Promise<Road[]> => {
    try {
      const res = await fetch(`${BASE_URL}/roads`);
      const data = await parseJsonOrThrow<Road[]>(res);
      setStorage('roads', data);
      return data;
    } catch {
      return getStorage<Road[]>('roads', initialRoads);
    }
  },

  updateRoad: async (id: string, updates: Partial<Road>): Promise<Road> => {
    const res = await fetch(`${BASE_URL}/roads/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(updates)
    });
    return parseJsonOrThrow(res);
  },

  // Emergency Teams
  getEmergencyTeams: async (): Promise<EmergencyTeam[]> => {
    try {
      const res = await fetch(`${BASE_URL}/emergency-teams`);
      const data = await parseJsonOrThrow<EmergencyTeam[]>(res);
      setStorage('emergencyTeams', data);
      return data;
    } catch {
      return getStorage<EmergencyTeam[]>('emergencyTeams', initialEmergencyTeams);
    }
  },

  updateEmergencyTeam: async (id: string, updates: Partial<EmergencyTeam>): Promise<EmergencyTeam> => {
    const res = await fetch(`${BASE_URL}/emergency-teams/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(updates)
    });
    return parseJsonOrThrow(res);
  },

  // Risk Engine & Predictions
  getPredictions: async (): Promise<RiskPrediction[]> => {
    try {
      const res = await fetch(`${BASE_URL}/predictions`);
      const data = await parseJsonOrThrow<RiskPrediction[]>(res);
      setStorage('predictions', data);
      return data;
    } catch {
      return getStorage<RiskPrediction[]>('predictions', initialPredictions);
    }
  },

  runPrediction: async (params: Record<string, any>): Promise<RiskPrediction> => {
    const res = await fetch(`${BASE_URL}/predictions`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(params)
    });
    return parseJsonOrThrow(res);
  },

  predictRisk: async (features: Record<string, any>): Promise<HeuristicEngineResult> => {
    const res = await fetch(`${BASE_URL}/risk/predict`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(features)
    });
    return parseJsonOrThrow(res);
  },

  getRiskThresholds: async () => {
    const res = await fetch(`${BASE_URL}/risk/thresholds`);
    return parseJsonOrThrow(res);
  },

  updateRiskThresholds: async (thresholds: Record<string, number>) => {
    const res = await fetch(`${BASE_URL}/risk/thresholds`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(thresholds)
    });
    return parseJsonOrThrow(res);
  },

  // Analytics Summary
  getAnalyticsSummary: async (): Promise<AnalyticsSummary> => {
    try {
      const res = await fetch(`${BASE_URL}/analytics/summary`);
      const data = await parseJsonOrThrow<AnalyticsSummary>(res);
      setStorage('analytics', data);
      return data;
    } catch {
      return getStorage<AnalyticsSummary>('analytics', {
        dataMode: 'OFFLINE',
        kpis: {
          activeHighRiskZones: initialLocations.filter(l => l.risk_score >= 51).length,
          criticalAlerts: initialAlerts.filter(a => a.status === 'Active').length,
          monitoredSensors: initialSensors.length,
          affectedRoads: initialRoads.filter(r => r.status === 'Blocked' || r.status === 'Critical').length,
          rainfallRiskIndex: 55
        },
        stateRiskDistribution: [],
        monthlyIncidents: [],
        rainfallVsLandslideCorrelation: [],
        sensorBreakdown: {
          total: initialSensors.length,
          online: initialSensors.filter(s => s.status === 'Online').length,
          warning: initialSensors.filter(s => s.status === 'Warning').length,
          offline: initialSensors.filter(s => s.status === 'Offline').length
        }
      });
    }
  },

  // Weather Intelligence
  getCurrentWeather: async (lat = 26.2, lng = 92.9) => {
    const res = await fetch(`${BASE_URL}/weather/current?lat=${lat}&lng=${lng}`);
    return parseJsonOrThrow<any>(res);
  },

  getWeatherCurrent: async (lat = 26.2, lng = 92.9) => {
    const res = await fetch(`${BASE_URL}/weather/current?lat=${lat}&lng=${lng}`);
    return parseJsonOrThrow<any>(res);
  },

  getHourlyForecast: async (lat = 26.2, lng = 92.9) => {
    const res = await fetch(`${BASE_URL}/weather/hourly?lat=${lat}&lng=${lng}`);
    return parseJsonOrThrow<any>(res);
  },

  getDailyForecast: async (lat = 26.2, lng = 92.9) => {
    const res = await fetch(`${BASE_URL}/weather/daily?lat=${lat}&lng=${lng}`);
    return parseJsonOrThrow<any>(res);
  },

  // Virtual Sensor Lab & Satellite Demo
  getSensorsTelemetry: async () => {
    const res = await fetch(`${BASE_URL}/sensors/telemetry`);
    return parseJsonOrThrow<any[]>(res);
  },

  recordVirtualSensorReading: async (reading: Record<string, any>) => {
    const res = await fetch(`${BASE_URL}/sensors/telemetry`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(reading)
    });
    return parseJsonOrThrow<any>(res);
  },

  getSatelliteChanges: async () => {
    const res = await fetch(`${BASE_URL}/satellite/changes`);
    return parseJsonOrThrow<any[]>(res);
  },

  getHistoricalIncidents: async () => {
    const res = await fetch(`${BASE_URL}/incidents/historical`);
    return parseJsonOrThrow<any[]>(res);
  },

  // Admin Health & Costs
  getAdminHealth: async () => {
    const res = await fetch(`${BASE_URL}/admin/health`);
    return parseJsonOrThrow<any>(res);
  },

  getAdminCosts: async () => {
    const res = await fetch(`${BASE_URL}/admin/costs`);
    return parseJsonOrThrow<any>(res);
  },

  // Vision AI & Grounded Copilot
  verifyReport: async (payload: { title?: string; description?: string; location?: string; imageData?: string }) => {
    const res = await fetch(`${BASE_URL}/ai/verify-report`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload)
    });
    return parseJsonOrThrow<any>(res);
  },

  getExecutiveSummary: async () => {
    const res = await fetch(`${BASE_URL}/ai/executive-summary`, {
      method: 'POST',
      headers: authHeaders()
    });
    return parseJsonOrThrow<any>(res);
  },

  getEmergencyRoute: async (origin: string, destination: string, avoidHighRisk = true) => {
    const res = await fetch(`${BASE_URL}/routes/emergency`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ origin, destination, avoidHighRisk })
    });
    return parseJsonOrThrow<any>(res);
  },

  triggerDemoScenario: async () => {
    const res = await fetch(`${BASE_URL}/admin/demo-trigger`, {
      method: 'POST',
      headers: authHeaders()
    });
    return parseJsonOrThrow<any>(res);
  }
};
