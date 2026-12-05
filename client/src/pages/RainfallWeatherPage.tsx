import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { CloudRain, Droplets, Thermometer, AlertTriangle, Radio, RefreshCw } from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

export const RainfallWeatherPage: React.FC = () => {
  const [selectedStation, setSelectedStation] = useState('Cherrapunji (Sohra)');
  const [liveWeather, setLiveWeather] = useState<any>(null);
  const [hourly, setHourly] = useState<any[]>([]);
  const [daily, setDaily] = useState<any[]>([]);
  const [loadingWeather, setLoadingWeather] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stations = [
    { name: 'Cherrapunji (Sohra)', state: 'Meghalaya', lat: 25.2986, lng: 91.7329 },
    { name: 'Tawang Pass', state: 'Arunachal Pradesh', lat: 27.5861, lng: 91.8594 },
    { name: 'Gangtok 9th Mile', state: 'Sikkim', lat: 27.3389, lng: 88.6065 },
    { name: 'Haflong Hills', state: 'Assam', lat: 25.1764, lng: 93.0189 },
    { name: 'Aizawl Ridge', state: 'Mizoram', lat: 23.7271, lng: 92.7176 },
    { name: 'Kohima Bypass', state: 'Nagaland', lat: 25.6751, lng: 94.1086 }
  ];

  const currentStation = stations.find(s => s.name === selectedStation) || stations[0];

  const fetchAllWeather = async () => {
    setLoadingWeather(true);
    setError(null);
    try {
      const [cur, hr, dy] = await Promise.all([
        api.getCurrentWeather(currentStation.lat, currentStation.lng),
        api.getHourlyForecast(currentStation.lat, currentStation.lng),
        api.getDailyForecast(currentStation.lat, currentStation.lng)
      ]);
      setLiveWeather(cur);
      setHourly(Array.isArray(hr?.response) ? hr.response : []);
      setDaily(Array.isArray(dy?.response) ? dy.response : []);
    } catch (err: any) {
      setError(err?.message || 'Unable to load meteorological feed.');
    } finally {
      setLoadingWeather(false);
    }
  };

  useEffect(() => {
    fetchAllWeather();
  }, [selectedStation]);

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#DCE5EF] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-[#14243A]">
              Weather &amp; Precipitation Intelligence
            </h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#ECFEFF] text-[#0E7490] border border-[#A5F3FC]">
              OPEN-METEO ADAPTER
            </span>
          </div>
          <p className="text-xs text-[#64748B] mt-1">
            Normalized hourly and 7-day precipitation forecasts for North Eastern Region grid coordinates with explicit source attribution.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Select monitoring coordinate"
            value={selectedStation}
            onChange={e => setSelectedStation(e.target.value)}
            className="bg-white border border-[#DCE5EF] rounded-xl px-3 py-2 text-xs font-semibold text-[#14243A]"
          >
            {stations.map(s => (
              <option key={s.name} value={s.name}>
                {s.name} ({s.state})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={fetchAllWeather}
            disabled={loadingWeather}
            className="p-2 rounded-xl bg-white border border-[#DCE5EF] hover:border-[#2563EB] text-[#14243A]"
            aria-label="Refresh weather data"
          >
            <RefreshCw className={`w-4 h-4 ${loadingWeather ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs">{error}</div>
      )}

      {/* Attribution & Freshness Banner */}
      <div className="tv-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <Radio className="w-5 h-5 text-[#089DAD]" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-[#14243A]">{selectedStation}</span>
              <span className="text-[10px] font-mono-num px-2 py-0.5 rounded bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]">
                {liveWeather?.source || 'Loading...'}
              </span>
              {liveWeather?.isStale && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]">
                  STALE / FALLBACK DATA
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#64748B] mt-0.5">
              {currentStation.lat.toFixed(4)}°N, {currentStation.lng.toFixed(4)}°E · Condition:{' '}
              <strong>{liveWeather?.response?.weather_condition || '—'}</strong> · Updated:{' '}
              <span className="font-mono-num">
                {liveWeather?.timestamp ? new Date(liveWeather.timestamp).toLocaleString() : '—'}
              </span>
            </p>
          </div>
        </div>
        <span className="text-[11px] font-mono-num text-[#64748B]">
          Mode: {liveWeather?.dataMode || '—'} {liveWeather?.cached ? '(Cached)' : '(Fresh)'}
        </span>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="tv-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Current Rain Rate</span>
            <CloudRain className="w-4 h-4 text-[#2563EB]" />
          </div>
          <p className="text-2xl font-bold font-mono-num text-[#14243A] mt-2">
            {liveWeather?.response?.rainfall_intensity ?? '—'} mm/hr
          </p>
        </div>

        <div className="tv-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>24h Precipitation Sum</span>
            <Droplets className="w-4 h-4 text-[#089DAD]" />
          </div>
          <p className="text-2xl font-bold font-mono-num text-[#2563EB] mt-2">
            {liveWeather?.response?.precipitation ?? '—'} mm
          </p>
        </div>

        <div className="tv-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Temperature / Humidity</span>
            <Thermometer className="w-4 h-4 text-[#F59E0B]" />
          </div>
          <p className="text-2xl font-bold font-mono-num text-[#14243A] mt-2">
            {liveWeather?.response?.temperature ?? '—'}°C · {liveWeather?.response?.humidity ?? '—'}%
          </p>
        </div>

        <div className="tv-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Wind &amp; Cloud Cover</span>
            <AlertTriangle className="w-4 h-4 text-[#EA580C]" />
          </div>
          <p className="text-2xl font-bold font-mono-num text-[#14243A] mt-2">
            {liveWeather?.response?.wind_speed ?? '—'} km/h · {liveWeather?.response?.cloud_cover ?? '—'}%
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 tv-card rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#14243A]">24-Hour Precipitation Forecast (mm)</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourly} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="time" stroke="#64748B" fontSize={10} />
                <YAxis stroke="#64748B" fontSize={10} />
                <Tooltip />
                <Area type="monotone" dataKey="rainfall" stroke="#2563EB" fill="#DBEAFE" strokeWidth={2} name="Rain (mm)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 tv-card rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#14243A]">7-Day Expected Daily Rainfall (mm)</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={daily} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="day" stroke="#64748B" fontSize={10} />
                <YAxis stroke="#64748B" fontSize={10} />
                <Tooltip />
                <Bar dataKey="rainfall_expected" fill="#089DAD" radius={[4, 4, 0, 0]} name="Expected Rain (mm)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
