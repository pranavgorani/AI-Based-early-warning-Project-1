// Weather Intelligence Adapter: Real Open-Meteo API with Multi-Tier Caching & Honest Fallback
import { healthCostService } from './healthCostService';
import { DataMode } from '../types';

export interface NormalizedWeather {
  temperature: number; // Celsius
  feels_like: number;
  humidity: number; // %
  wind_speed: number; // km/h
  wind_direction: string;
  precipitation: number; // 24h mm
  rain_probability: number; // %
  rainfall_intensity: number; // current hour mm/hr
  cloud_cover: number; // %
  visibility: number; // km
  weather_condition: string;
  station_name: string;
  district: string;
  state: string;
  source: string;
  dataMode: DataMode;
  is_simulated: boolean;
}

export interface HourlyForecastItem {
  time: string;
  temperature: number;
  rainfall: number;
  rain_probability: number;
  condition: string;
}

export interface DailyForecastItem {
  day: string;
  date: string;
  max_temp: number;
  min_temp: number;
  rainfall_expected: number;
  risk_level: 'Low' | 'Moderate' | 'High' | 'Critical';
  condition: string;
}

export interface CachedWeatherEntry<T> {
  latitude: number;
  longitude: number;
  timestamp: string;
  source: string;
  dataMode: DataMode;
  isStale: boolean;
  response: T;
  expirationTime: string;
  expiresAtMs: number;
}

const currentWeatherCache = new Map<string, CachedWeatherEntry<NormalizedWeather>>();
const hourlyForecastCache = new Map<string, CachedWeatherEntry<HourlyForecastItem[]>>();
const dailyForecastCache = new Map<string, CachedWeatherEntry<DailyForecastItem[]>>();

const TTL_CURRENT_MS = 10 * 60 * 1000; // 10 minutes
const TTL_HOURLY_MS = 30 * 60 * 1000; // 30 minutes
const TTL_DAILY_MS = 2 * 60 * 60 * 1000; // 2 hours

const getCacheKey = (lat: number, lng: number): string => `${lat.toFixed(2)}_${lng.toFixed(2)}`;

const NER_STATIONS = [
  { name: 'Cherrapunji (Sohra) Station', district: 'East Khasi Hills', state: 'Meghalaya', lat: 25.27, lng: 91.73, baseRain: 14.2, total24h: 92.0, temp: 19, hum: 92 },
  { name: 'Tawang Pass Station', district: 'Tawang', state: 'Arunachal Pradesh', lat: 27.58, lng: 91.86, baseRain: 8.5, total24h: 64.5, temp: 10, hum: 88 },
  { name: 'Gangtok 9th Mile Station', district: 'Gangtok', state: 'Sikkim', lat: 27.33, lng: 88.61, baseRain: 7.2, total24h: 52.4, temp: 16, hum: 85 },
  { name: 'Haflong Hills Station', district: 'Dima Hasao', state: 'Assam', lat: 25.17, lng: 93.02, baseRain: 11.0, total24h: 74.0, temp: 23, hum: 89 },
  { name: 'Aizawl Ridge Station', district: 'Aizawl', state: 'Mizoram', lat: 23.73, lng: 92.71, baseRain: 6.5, total24h: 48.2, temp: 22, hum: 83 },
  { name: 'Kohima Bypass Station', district: 'Kohima', state: 'Nagaland', lat: 25.67, lng: 94.11, baseRain: 4.0, total24h: 32.0, temp: 20, hum: 78 },
  { name: 'Guwahati Basin Station', district: 'Kamrup', state: 'Assam', lat: 26.18, lng: 91.74, baseRain: 5.4, total24h: 38.0, temp: 27, hum: 82 },
  { name: 'Agartala Station', district: 'West Tripura', state: 'Tripura', lat: 23.83, lng: 91.28, baseRain: 3.0, total24h: 22.0, temp: 29, hum: 76 }
];

function findNearestStation(lat: number, lng: number) {
  let closest = NER_STATIONS[0];
  let minDistance = Infinity;
  for (const st of NER_STATIONS) {
    const dist = Math.hypot(st.lat - lat, st.lng - lng);
    if (dist < minDistance) {
      minDistance = dist;
      closest = st;
    }
  }
  return closest;
}

function compassFromDegrees(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(((deg % 360) / 45)) % 8];
}

function describeWmoCode(code: number): string {
  if (code >= 95) return 'Thunderstorm / Heavy Rain';
  if (code >= 80) return 'Rain Showers';
  if (code >= 61) return 'Continuous Rain';
  if (code >= 51) return 'Light Drizzle';
  if (code >= 45) return 'Mountain Fog';
  if (code >= 2) return 'Partly / Mostly Cloudy';
  return 'Clear Sky';
}

export const weatherService = {
  async getCurrentWeather(lat = 26.2, lng = 92.9): Promise<CachedWeatherEntry<NormalizedWeather>> {
    const key = getCacheKey(lat, lng);
    const now = Date.now();
    const cached = currentWeatherCache.get(key);
    if (cached && cached.expiresAtMs > now) {
      healthCostService.recordWeatherCacheHit();
      return { ...cached, isStale: false };
    }

    healthCostService.recordWeatherCacheMiss();
    healthCostService.recordWeatherRequest();

    const station = findNearestStation(lat, lng);

    // 1. Live Open-Meteo integration (open access, CC-BY 4.0, no API key required)
    if (process.env.FORCE_DEMO_WEATHER !== 'true') {
      try {
        const start = Date.now();
        const url =
          `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}` +
          `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m` +
          `&daily=precipitation_sum&forecast_days=1&timezone=Asia%2FKolkata`;
        const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
        const latency = Date.now() - start;

        if (res.ok) {
          const json: any = await res.json();
          const cur = json.current || {};
          const dailyRain = Array.isArray(json.daily?.precipitation_sum) ? Number(json.daily.precipitation_sum[0] ?? 0) : 0;
          const currentRain = Number(cur.precipitation ?? cur.rain ?? 0);

          healthCostService.updateServiceStatus('Open-Meteo Weather API', 'CONNECTED', latency);

          const weatherData: NormalizedWeather = {
            temperature: Number((cur.temperature_2m ?? station.temp).toFixed(1)),
            feels_like: Number((cur.apparent_temperature ?? cur.temperature_2m ?? station.temp).toFixed(1)),
            humidity: Math.round(cur.relative_humidity_2m ?? station.hum),
            wind_speed: Math.round(cur.wind_speed_10m ?? 12),
            wind_direction: compassFromDegrees(Number(cur.wind_direction_10m ?? 225)),
            precipitation: Number(dailyRain.toFixed(1)),
            rain_probability: currentRain > 5 ? 90 : currentRain > 0.5 ? 65 : 25,
            rainfall_intensity: Number(currentRain.toFixed(1)),
            cloud_cover: Math.round(cur.cloud_cover ?? 50),
            visibility: currentRain > 15 ? 4.0 : 10.0,
            weather_condition: describeWmoCode(Number(cur.weather_code ?? 3)),
            station_name: `${station.name} (Open-Meteo Grid)`,
            district: station.district,
            state: station.state,
            source: 'Open-Meteo Meteorological Forecast API',
            dataMode: 'LIVE',
            is_simulated: false
          };

          const entry: CachedWeatherEntry<NormalizedWeather> = {
            latitude: lat,
            longitude: lng,
            timestamp: new Date().toISOString(),
            source: weatherData.source,
            dataMode: 'LIVE',
            isStale: false,
            response: weatherData,
            expirationTime: new Date(now + TTL_CURRENT_MS).toISOString(),
            expiresAtMs: now + TTL_CURRENT_MS
          };
          currentWeatherCache.set(key, entry);
          return entry;
        }
        healthCostService.updateServiceStatus('Open-Meteo Weather API', 'DEGRADED', latency, `HTTP ${res.status}`);
      } catch (err: any) {
        healthCostService.updateServiceStatus('Open-Meteo Weather API', 'DEGRADED', 0, err.message);
      }
    }

    // Return stale cached data if available before falling back to deterministic demo sample
    if (cached) {
      return { ...cached, isStale: true, dataMode: 'OFFLINE' };
    }

    // 2. Deterministic Demo Dataset Fallback (explicitly labelled simulated)
    const fallbackData: NormalizedWeather = {
      temperature: station.temp,
      feels_like: station.temp + 1,
      humidity: station.hum,
      wind_speed: 14,
      wind_direction: 'SW',
      precipitation: station.total24h,
      rain_probability: 75,
      rainfall_intensity: station.baseRain,
      cloud_cover: 82,
      visibility: 6.0,
      weather_condition: 'Monsoon Sample Condition (Demo Baseline)',
      station_name: `${station.name} (Demo Sample)`,
      district: station.district,
      state: station.state,
      source: 'TERRAVION Demo Weather Sample (Offline Fallback)',
      dataMode: 'DEMO',
      is_simulated: true
    };

    const entry: CachedWeatherEntry<NormalizedWeather> = {
      latitude: lat,
      longitude: lng,
      timestamp: new Date().toISOString(),
      source: fallbackData.source,
      dataMode: 'DEMO',
      isStale: true,
      response: fallbackData,
      expirationTime: new Date(now + TTL_CURRENT_MS).toISOString(),
      expiresAtMs: now + TTL_CURRENT_MS
    };
    currentWeatherCache.set(key, entry);
    return entry;
  },

  async getHourlyForecast(lat = 26.2, lng = 92.9): Promise<CachedWeatherEntry<HourlyForecastItem[]>> {
    const key = `hourly_${getCacheKey(lat, lng)}`;
    const now = Date.now();
    const cached = hourlyForecastCache.get(key);
    if (cached && cached.expiresAtMs > now) {
      healthCostService.recordWeatherCacheHit();
      return cached;
    }

    healthCostService.recordWeatherCacheMiss();
    healthCostService.recordWeatherRequest();

    if (process.env.FORCE_DEMO_WEATHER !== 'true') {
      try {
        const url =
          `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}` +
          `&hourly=temperature_2m,precipitation,precipitation_probability,weather_code&forecast_days=1&timezone=Asia%2FKolkata`;
        const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
        if (res.ok) {
          const json: any = await res.json();
          const times: string[] = json.hourly?.time || [];
          const temps: number[] = json.hourly?.temperature_2m || [];
          const rains: number[] = json.hourly?.precipitation || [];
          const probs: number[] = json.hourly?.precipitation_probability || [];
          const codes: number[] = json.hourly?.weather_code || [];

          const forecast: HourlyForecastItem[] = times
            .filter((_, idx) => idx % 3 === 0)
            .slice(0, 8)
            .map((t, i) => {
              const idx = i * 3;
              return {
                time: t.slice(11, 16),
                temperature: Math.round(temps[idx] ?? 20),
                rainfall: Number((rains[idx] ?? 0).toFixed(1)),
                rain_probability: Math.round(probs[idx] ?? 0),
                condition: describeWmoCode(codes[idx] ?? 3)
              };
            });

          const entry: CachedWeatherEntry<HourlyForecastItem[]> = {
            latitude: lat,
            longitude: lng,
            timestamp: new Date().toISOString(),
            source: 'Open-Meteo Hourly Forecast API',
            dataMode: 'LIVE',
            isStale: false,
            response: forecast,
            expirationTime: new Date(now + TTL_HOURLY_MS).toISOString(),
            expiresAtMs: now + TTL_HOURLY_MS
          };
          hourlyForecastCache.set(key, entry);
          return entry;
        }
      } catch {
        // fallback below
      }
    }

    const station = findNearestStation(lat, lng);
    const hours = ['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00'];
    const multipliers = [0.5, 0.7, 0.9, 1.1, 1.3, 1.2, 0.9, 0.6];
    const forecast: HourlyForecastItem[] = hours.map((time, idx) => {
      const r = Number((station.baseRain * multipliers[idx]).toFixed(1));
      return {
        time,
        temperature: Math.round(station.temp - (idx > 4 ? 2 : 0)),
        rainfall: r,
        rain_probability: Math.min(95, Math.round(r * 3 + 25)),
        condition: r > 15 ? 'Heavy Rain (Demo Sample)' : 'Showers (Demo Sample)'
      };
    });

    const entry: CachedWeatherEntry<HourlyForecastItem[]> = {
      latitude: lat,
      longitude: lng,
      timestamp: new Date().toISOString(),
      source: 'TERRAVION Demo Hourly Baseline',
      dataMode: 'DEMO',
      isStale: true,
      response: forecast,
      expirationTime: new Date(now + TTL_HOURLY_MS).toISOString(),
      expiresAtMs: now + TTL_HOURLY_MS
    };
    hourlyForecastCache.set(key, entry);
    return entry;
  },

  async getDailyForecast(lat = 26.2, lng = 92.9): Promise<CachedWeatherEntry<DailyForecastItem[]>> {
    const key = `daily_${getCacheKey(lat, lng)}`;
    const now = Date.now();
    const cached = dailyForecastCache.get(key);
    if (cached && cached.expiresAtMs > now) {
      healthCostService.recordWeatherCacheHit();
      return cached;
    }

    healthCostService.recordWeatherCacheMiss();
    healthCostService.recordWeatherRequest();

    if (process.env.FORCE_DEMO_WEATHER !== 'true') {
      try {
        const url =
          `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}` +
          `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&forecast_days=7&timezone=Asia%2FKolkata`;
        const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
        if (res.ok) {
          const json: any = await res.json();
          const dates: string[] = json.daily?.time || [];
          const maxT: number[] = json.daily?.temperature_2m_max || [];
          const minT: number[] = json.daily?.temperature_2m_min || [];
          const rainSums: number[] = json.daily?.precipitation_sum || [];
          const codes: number[] = json.daily?.weather_code || [];

          const forecast: DailyForecastItem[] = dates.map((dateStr, i) => {
            const rainExpected = Number((rainSums[i] ?? 0).toFixed(1));
            const risk: 'Low' | 'Moderate' | 'High' | 'Critical' =
              rainExpected > 120 ? 'Critical' : rainExpected > 70 ? 'High' : rainExpected > 30 ? 'Moderate' : 'Low';
            const d = new Date(dateStr);
            return {
              day: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'short' }),
              date: dateStr,
              max_temp: Math.round(maxT[i] ?? 24),
              min_temp: Math.round(minT[i] ?? 16),
              rainfall_expected: rainExpected,
              risk_level: risk,
              condition: describeWmoCode(codes[i] ?? 3)
            };
          });

          const entry: CachedWeatherEntry<DailyForecastItem[]> = {
            latitude: lat,
            longitude: lng,
            timestamp: new Date().toISOString(),
            source: 'Open-Meteo 7-Day Forecast API',
            dataMode: 'LIVE',
            isStale: false,
            response: forecast,
            expirationTime: new Date(now + TTL_DAILY_MS).toISOString(),
            expiresAtMs: now + TTL_DAILY_MS
          };
          dailyForecastCache.set(key, entry);
          return entry;
        }
      } catch {
        // fallback below
      }
    }

    const station = findNearestStation(lat, lng);
    const multipliers = [0.9, 1.1, 1.2, 1.0, 0.8, 0.6, 0.5];
    const forecast: DailyForecastItem[] = multipliers.map((mult, i) => {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const rainExpected = Math.round(station.total24h * mult);
      const risk: 'Low' | 'Moderate' | 'High' | 'Critical' =
        rainExpected > 120 ? 'Critical' : rainExpected > 70 ? 'High' : rainExpected > 30 ? 'Moderate' : 'Low';
      return {
        day: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'short' }),
        date: d.toISOString().split('T')[0],
        max_temp: station.temp + 4,
        min_temp: station.temp - 3,
        rainfall_expected: rainExpected,
        risk_level: risk,
        condition: rainExpected > 80 ? 'Heavy Monsoon Sample' : 'Moderate Showers Sample'
      };
    });

    const entry: CachedWeatherEntry<DailyForecastItem[]> = {
      latitude: lat,
      longitude: lng,
      timestamp: new Date().toISOString(),
      source: 'TERRAVION Demo 7-Day Baseline',
      dataMode: 'DEMO',
      isStale: true,
      response: forecast,
      expirationTime: new Date(now + TTL_DAILY_MS).toISOString(),
      expiresAtMs: now + TTL_DAILY_MS
    };
    dailyForecastCache.set(key, entry);
    return entry;
  },

  async getWeatherRisk(lat = 26.2, lng = 92.9) {
    const current = await this.getCurrentWeather(lat, lng);
    const rainIntensity = current.response.rainfall_intensity;
    const totalRain = current.response.precipitation;
    const weatherRiskScore = Math.min(100, Math.round((totalRain / 160) * 60 + (rainIntensity / 40) * 40));

    return {
      latitude: lat,
      longitude: lng,
      weatherRiskScore,
      rainfallIntensity: rainIntensity,
      cumulativeRainfall24h: totalRain,
      saturationIndex: Math.min(100, Math.round(current.response.humidity * 0.92)),
      alertLevel:
        weatherRiskScore > 75
          ? 'Critical'
          : weatherRiskScore > 50
          ? 'High'
          : weatherRiskScore > 25
          ? 'Moderate'
          : 'Low',
      source: current.source,
      dataMode: current.dataMode,
      isStale: current.isStale,
      timestamp: current.timestamp
    };
  }
};
