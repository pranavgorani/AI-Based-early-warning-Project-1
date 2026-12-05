// API Health Monitoring, Diagnostics, and Cost Optimization Tracking Service

export type ServiceStatus = 'CONNECTED' | 'DEGRADED' | 'ERROR' | 'NOT CONFIGURED';

export interface ServiceHealth {
  name: string;
  status: ServiceStatus;
  latencyMs: number;
  lastSuccess: string | null;
  lastError: string | null;
  errorCount: number;
  totalRequests: number;
}

export interface CostMetric {
  service: string;
  unit: string;
  dailyRequests: number;
  monthlyRequests: number;
  freeTierLimit: number;
  unitCostUSD: number;
  estimatedDailyUSD: number;
  estimatedMonthlyUSD: number;
  costProjectionUSD: number;
}

export interface SystemHealthReport {
  timestamp: string;
  overallStatus: 'OPERATIONAL' | 'DEGRADED' | 'MAINTENANCE';
  services: Record<string, ServiceHealth>;
  cacheMetrics: {
    weatherHits: number;
    weatherMisses: number;
    weatherHitRatePct: number;
    aiHits: number;
    aiMisses: number;
  };
  limits: {
    maxWeatherRequests: number;
    currentWeatherRequests: number;
    maxGeminiRequests: number;
    currentGeminiRequests: number;
    maxRouteRequests: number;
    currentRouteRequests: number;
  };
  costs: {
    dailyTotalUSD: number;
    monthlyTotalUSD: number;
    projectedTotalUSD: number;
    currency: 'USD';
    disclaimer: string;
    breakdown: CostMetric[];
  };
  demoMode: boolean;
  databaseConfigured: boolean;
}

class HealthCostService {
  private services: Record<string, ServiceHealth> = {
    'Open-Meteo Weather API': {
      name: 'Open-Meteo Weather API',
      status: 'CONNECTED',
      latencyMs: 0,
      lastSuccess: null,
      lastError: null,
      errorCount: 0,
      totalRequests: 0
    },
    'Gemini AI API': {
      name: 'Gemini AI API',
      status: 'NOT CONFIGURED',
      latencyMs: 0,
      lastSuccess: null,
      lastError: null,
      errorCount: 0,
      totalRequests: 0
    },
    'Copernicus / Sentinel Demo Adapter': {
      name: 'Copernicus / Sentinel Demo Adapter',
      status: 'NOT CONFIGURED',
      latencyMs: 0,
      lastSuccess: null,
      lastError: 'Using isolated research demonstration dataset',
      errorCount: 0,
      totalRequests: 0
    },
    'Virtual Sensor Laboratory': {
      name: 'Virtual Sensor Laboratory',
      status: 'CONNECTED',
      latencyMs: 4,
      lastSuccess: new Date().toISOString(),
      lastError: null,
      errorCount: 0,
      totalRequests: 0
    },
    'PostgreSQL Persistence': {
      name: 'PostgreSQL Persistence',
      status: 'NOT CONFIGURED',
      latencyMs: 0,
      lastSuccess: null,
      lastError: 'No DATABASE_URL configured; running isolated in-memory demo store',
      errorCount: 0,
      totalRequests: 0
    }
  };

  private weatherCacheHits = 0;
  private weatherCacheMisses = 0;
  private aiCacheHits = 0;
  private aiCacheMisses = 0;

  private weatherRequestsToday = 0;
  private geminiRequestsToday = 0;
  private routesRequestsToday = 0;

  private maxWeather = Number(process.env.MAX_WEATHER_REQUESTS) || 1000;
  private maxGemini = Number(process.env.MAX_GEMINI_REQUESTS) || 200;
  private maxRoutes = Number(process.env.MAX_ROUTE_REQUESTS) || 500;

  constructor() {
    const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    if (geminiKey) {
      this.services['Gemini AI API'].status = 'CONNECTED';
      this.services['Gemini AI API'].lastSuccess = new Date().toISOString();
    } else {
      this.services['Gemini AI API'].lastError = 'No GEMINI_API_KEY configured; deterministic grounded analyzer active';
    }

    if (process.env.DATABASE_URL) {
      this.services['PostgreSQL Persistence'].status = 'CONNECTED';
      this.services['PostgreSQL Persistence'].lastError = null;
    }
  }

  updateServiceStatus(name: string, status: ServiceStatus, latencyMs = 0, errorMsg?: string) {
    if (!this.services[name]) {
      this.services[name] = {
        name,
        status,
        latencyMs,
        lastSuccess: status === 'CONNECTED' ? new Date().toISOString() : null,
        lastError: errorMsg || null,
        errorCount: status === 'ERROR' ? 1 : 0,
        totalRequests: 1
      };
      return;
    }

    const s = this.services[name];
    s.status = status;
    s.latencyMs = latencyMs;
    s.totalRequests += 1;
    if (status === 'CONNECTED') {
      s.lastSuccess = new Date().toISOString();
      s.lastError = null;
    } else if (status === 'ERROR' || status === 'DEGRADED') {
      if (errorMsg) s.lastError = errorMsg;
      if (status === 'ERROR') s.errorCount += 1;
    }
  }

  recordWeatherRequest(): boolean {
    if (this.weatherRequestsToday >= this.maxWeather) return false;
    this.weatherRequestsToday++;
    return true;
  }

  recordGeminiRequest(): boolean {
    if (this.geminiRequestsToday >= this.maxGemini) return false;
    this.geminiRequestsToday++;
    return true;
  }

  recordRouteRequest(): boolean {
    if (this.routesRequestsToday >= this.maxRoutes) return false;
    this.routesRequestsToday++;
    return true;
  }

  recordWeatherCacheHit() { this.weatherCacheHits++; }
  recordWeatherCacheMiss() { this.weatherCacheMisses++; }
  recordAiCacheHit() { this.aiCacheHits++; }
  recordAiCacheMiss() { this.aiCacheMisses++; }

  getHealthReport(): SystemHealthReport {
    const totalWeather = this.weatherCacheHits + this.weatherCacheMisses;
    const hitRate = totalWeather > 0 ? Number(((this.weatherCacheHits / totalWeather) * 100).toFixed(1)) : 0;

    const costBreakdown: CostMetric[] = [
      {
        service: 'Open-Meteo Meteorological API',
        unit: 'Calls',
        dailyRequests: this.weatherRequestsToday,
        monthlyRequests: this.weatherRequestsToday * 30,
        freeTierLimit: 10000,
        unitCostUSD: 0,
        estimatedDailyUSD: 0,
        estimatedMonthlyUSD: 0,
        costProjectionUSD: 0
      },
      {
        service: 'Gemini 2.5 Flash AI Inference',
        unit: 'Invocations',
        dailyRequests: this.geminiRequestsToday,
        monthlyRequests: this.geminiRequestsToday * 30,
        freeTierLimit: 1500,
        unitCostUSD: 0.0004,
        estimatedDailyUSD: Number((this.geminiRequestsToday * 0.0004).toFixed(4)),
        estimatedMonthlyUSD: Number((this.geminiRequestsToday * 30 * 0.0004).toFixed(2)),
        costProjectionUSD: 0
      }
    ];

    const dailyTotal = costBreakdown.reduce((acc, c) => acc + c.estimatedDailyUSD, 0);
    const monthlyTotal = costBreakdown.reduce((acc, c) => acc + c.estimatedMonthlyUSD, 0);

    return {
      timestamp: new Date().toISOString(),
      overallStatus: Object.values(this.services).some(s => s.status === 'ERROR') ? 'DEGRADED' : 'OPERATIONAL',
      services: this.services,
      cacheMetrics: {
        weatherHits: this.weatherCacheHits,
        weatherMisses: this.weatherCacheMisses,
        weatherHitRatePct: hitRate,
        aiHits: this.aiCacheHits,
        aiMisses: this.aiCacheMisses
      },
      limits: {
        maxWeatherRequests: this.maxWeather,
        currentWeatherRequests: this.weatherRequestsToday,
        maxGeminiRequests: this.maxGemini,
        currentGeminiRequests: this.geminiRequestsToday,
        maxRouteRequests: this.maxRoutes,
        currentRouteRequests: this.routesRequestsToday
      },
      costs: {
        dailyTotalUSD: Number(dailyTotal.toFixed(4)),
        monthlyTotalUSD: Number(monthlyTotal.toFixed(2)),
        projectedTotalUSD: 0,
        currency: 'USD',
        disclaimer: 'Estimated usage counters in current process — verify against provider billing.',
        breakdown: costBreakdown
      },
      demoMode: process.env.DEMO_MODE !== 'false',
      databaseConfigured: Boolean(process.env.DATABASE_URL)
    };
  }
}

export const healthCostService = new HealthCostService();
