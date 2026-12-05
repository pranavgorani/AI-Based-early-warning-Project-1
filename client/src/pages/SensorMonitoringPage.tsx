import React, { useState } from 'react';
import { SensorData, SensorType } from '../types';
import { api } from '../services/api';
import {
  Plus,
  Battery,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Search,
  X,
  Download,
  Info
} from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';

interface SensorMonitoringPageProps {
  sensors: SensorData[];
  onSensorUpdated: (sensor: SensorData) => void;
  onSensorAdded: (sensor: SensorData) => void;
}

export const SensorMonitoringPage: React.FC<SensorMonitoringPageProps> = ({
  sensors,
  onSensorUpdated,
  onSensorAdded
}) => {
  const [selectedType, setSelectedType] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingSensor, setEditingSensor] = useState<SensorData | null>(null);

  const [newType, setNewType] = useState<SensorType>('Soil Moisture Sensor');
  const [newLocation, setNewLocation] = useState('Sela Tunnel Virtual Node');
  const [newDistrict, setNewDistrict] = useState('Tawang');
  const [newState, setNewState] = useState('Arunachal Pradesh');
  const [newReading, setNewReading] = useState(48);
  const [newThreshold, setNewThreshold] = useState(75);

  const filteredSensors = sensors.filter(s => {
    const matchesType = selectedType === 'All' || s.sensor_type === selectedType;
    const matchesStatus = selectedStatus === 'All' || s.status === selectedStatus;
    const matchesSearch =
      !search ||
      s.id.toLowerCase().includes(search.toLowerCase()) ||
      s.location_name.toLowerCase().includes(search.toLowerCase()) ||
      s.district.toLowerCase().includes(search.toLowerCase());
    return matchesType && matchesStatus && matchesSearch;
  });

  const onlineCount = sensors.filter(s => s.status === 'Online').length;
  const warningCount = sensors.filter(s => s.status === 'Warning').length;
  const offlineCount = sensors.filter(s => s.status === 'Offline').length;

  const healthData = [
    { name: 'Online', value: onlineCount, color: '#16A34A' },
    { name: 'Threshold Warning', value: warningCount, color: '#F59E0B' },
    { name: 'Offline / Missing', value: offlineCount, color: '#DC2626' }
  ];

  const handleExportCSV = () => {
    const header = 'ID,Type,Location,District,State,Status,Reading,Unit,Threshold,BatteryPct,LastUpdated\n';
    const rows = filteredSensors
      .map(
        s =>
          `${s.id},"${s.sensor_type}","${s.location_name}",${s.district},${s.state},${s.status},${s.current_reading},${s.unit},${s.alert_threshold},${s.battery_level},"${s.last_updated}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'TERRAVION_Virtual_Sensors_Export.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleAddSensor = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const unitMap: Record<SensorType, string> = {
        'Soil Moisture Sensor': '%',
        'Rain Gauge': 'mm/hr',
        'Ground Movement Sensor': 'mm/day',
        'Tilt Sensor': '° tilt',
        'Vibration Sensor': 'mm/s'
      };
      const created = await api.createSensor({
        sensor_type: newType,
        location_name: newLocation,
        district: newDistrict,
        state: newState,
        current_reading: newReading,
        unit: unitMap[newType],
        alert_threshold: newThreshold
      });
      onSensorAdded(created);
      setIsAddModalOpen(false);
    } catch (err: any) {
      setError(err?.message || 'Sign in as Field Official, District Officer, or Super Admin to register virtual nodes.');
    }
  };

  const handleSaveConfig = async () => {
    if (!editingSensor) return;
    setError(null);
    try {
      const updated = await api.updateSensor(editingSensor.id, {
        alert_threshold: editingSensor.alert_threshold,
        current_reading: editingSensor.current_reading
      });
      onSensorUpdated(updated);
      setEditingSensor(null);
    } catch (err: any) {
      setError(err?.message || 'Sign in with official permissions to modify sensor thresholds.');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Isolated Virtual Sensor Laboratory Banner */}
      <div className="p-3.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-xs text-[#1E3A8A] flex items-center gap-2">
        <Info className="w-4 h-4 text-[#2563EB] shrink-0" />
        <span>
          <strong>Virtual Sensor Laboratory:</strong> No physical field hardware is connected in this environment. Nodes below represent isolated research telemetry samples.
        </span>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#DCE5EF] pb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#14243A]">
            Sensor Intelligence &amp; Diagnostics
          </h2>
          <p className="text-xs text-[#64748B] mt-1">
            Monitor virtual node health, battery levels, missing telemetry, configurable anomaly thresholds, and export CSV logs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#DCE5EF] hover:bg-[#EEF4FA] text-xs font-semibold text-[#14243A]"
          >
            <Download className="w-3.5 h-3.5 text-[#089DAD]" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>Add Virtual Node</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs">{error}</div>
      )}

      {/* Diagnostics Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-8 grid grid-cols-3 gap-3">
          <div className="tv-card p-4 rounded-xl">
            <div className="flex items-center justify-between text-xs text-[#64748B]">
              <span>Online</span>
              <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
            </div>
            <p className="text-2xl font-bold font-mono-num text-[#16A34A] mt-1">{onlineCount}</p>
          </div>
          <div className="tv-card p-4 rounded-xl">
            <div className="flex items-center justify-between text-xs text-[#64748B]">
              <span>Threshold Alert</span>
              <AlertTriangle className="w-4 h-4 text-[#F59E0B]" />
            </div>
            <p className="text-2xl font-bold font-mono-num text-[#D97706] mt-1">{warningCount}</p>
          </div>
          <div className="tv-card p-4 rounded-xl">
            <div className="flex items-center justify-between text-xs text-[#64748B]">
              <span>Offline / Missing</span>
              <XCircle className="w-4 h-4 text-[#DC2626]" />
            </div>
            <p className="text-2xl font-bold font-mono-num text-[#DC2626] mt-1">{offlineCount}</p>
          </div>
        </div>

        <div className="lg:col-span-4 tv-card p-3 rounded-xl flex items-center justify-between">
          <div className="w-24 h-20">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={healthData} dataKey="value" innerRadius={20} outerRadius={34} paddingAngle={3}>
                  {healthData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="text-[11px] space-y-1 text-[#475569]">
            <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#16A34A]" /> Online ({onlineCount})</div>
            <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#F59E0B]" /> Warning ({warningCount})</div>
            <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#DC2626]" /> Offline ({offlineCount})</div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="tv-card rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by sensor type"
            value={selectedType}
            onChange={e => setSelectedType(e.target.value)}
            className="bg-[#F5F8FC] border border-[#DCE5EF] rounded-lg px-3 py-1.5 font-medium text-[#14243A]"
          >
            <option value="All">All Sensor Types</option>
            <option value="Soil Moisture Sensor">Soil Moisture Sensor</option>
            <option value="Rain Gauge">Rain Gauge</option>
            <option value="Ground Movement Sensor">Ground Movement Sensor</option>
            <option value="Tilt Sensor">Tilt Sensor</option>
            <option value="Vibration Sensor">Vibration Sensor</option>
          </select>

          <select
            aria-label="Filter by status"
            value={selectedStatus}
            onChange={e => setSelectedStatus(e.target.value)}
            className="bg-[#F5F8FC] border border-[#DCE5EF] rounded-lg px-3 py-1.5 font-medium text-[#14243A]"
          >
            <option value="All">All Statuses</option>
            <option value="Online">Online</option>
            <option value="Warning">Warning</option>
            <option value="Offline">Offline</option>
          </select>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search node ID or zone..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-8 pr-3 py-1.5 bg-[#F5F8FC] border border-[#DCE5EF] rounded-lg text-xs text-[#14243A] w-48"
          />
        </div>
      </div>

      {/* Sensor Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {filteredSensors.map(sensor => {
          const isBreached = sensor.current_reading >= sensor.alert_threshold;
          return (
            <div
              key={sensor.id}
              className={`tv-card rounded-2xl p-4 space-y-3 ${
                isBreached ? 'border-[#FECACA]' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-mono-num text-xs font-bold text-[#2563EB]">{sensor.id}</span>
                  <h4 className="text-xs font-bold text-[#14243A] truncate">{sensor.sensor_type}</h4>
                  <p className="text-[11px] text-[#64748B] truncate">{sensor.location_name}</p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    sensor.status === 'Online'
                      ? 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]'
                      : sensor.status === 'Warning'
                      ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                      : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                  }`}
                >
                  {sensor.status}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF] flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-[#64748B] block">Reading</span>
                  <span className={`text-xl font-bold font-mono-num ${isBreached ? 'text-[#DC2626]' : 'text-[#14243A]'}`}>
                    {sensor.current_reading} <span className="text-xs font-normal text-[#64748B]">{sensor.unit}</span>
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-[#64748B] block">Threshold</span>
                  <span className="text-xs font-bold font-mono-num text-[#089DAD]">
                    {sensor.alert_threshold} {sensor.unit}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                <span className="flex items-center gap-1 font-mono-num">
                  <Battery className="w-3.5 h-3.5 text-[#16A34A]" />
                  {sensor.battery_level}%
                </span>
                <span>{sensor.last_updated}</span>
              </div>

              <button
                type="button"
                onClick={() => setEditingSensor(sensor)}
                className="w-full py-1.5 rounded-lg bg-[#EEF4FA] hover:bg-[#DCE5EF] text-[#14243A] text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Sliders className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>Configure / Simulate</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Add Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14243A]/45 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white border border-[#DCE5EF] rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EEF4FA] pb-3">
              <h3 className="text-sm font-bold text-[#14243A]">Add Virtual Sensor Node</h3>
              <button type="button" onClick={() => setIsAddModalOpen(false)} aria-label="Close">
                <X className="w-4 h-4 text-[#64748B]" />
              </button>
            </div>
            <form onSubmit={handleAddSensor} className="space-y-3 text-xs">
              <select
                value={newType}
                onChange={e => setNewType(e.target.value as SensorType)}
                className="w-full px-3 py-2 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl"
              >
                <option>Soil Moisture Sensor</option>
                <option>Rain Gauge</option>
                <option>Ground Movement Sensor</option>
                <option>Tilt Sensor</option>
                <option>Vibration Sensor</option>
              </select>
              <input
                type="text"
                value={newLocation}
                onChange={e => setNewLocation(e.target.value)}
                required
                placeholder="Location Name"
                className="w-full px-3 py-2 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newState}
                  onChange={e => setNewState(e.target.value)}
                  required
                  placeholder="State"
                  className="px-3 py-2 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl"
                />
                <input
                  type="text"
                  value={newDistrict}
                  onChange={e => setNewDistrict(e.target.value)}
                  required
                  placeholder="District"
                  className="px-3 py-2 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={newReading}
                  onChange={e => setNewReading(Number(e.target.value))}
                  required
                  aria-label="Initial Reading"
                  className="px-3 py-2 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl font-mono-num"
                />
                <input
                  type="number"
                  value={newThreshold}
                  onChange={e => setNewThreshold(Number(e.target.value))}
                  required
                  aria-label="Threshold"
                  className="px-3 py-2 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl font-mono-num"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF]">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-[#2563EB] text-white font-semibold">
                  Register Node
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingSensor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14243A]/45 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white border border-[#DCE5EF] rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EEF4FA] pb-2">
              <h3 className="text-sm font-bold text-[#14243A]">Configure {editingSensor.id}</h3>
              <button type="button" onClick={() => setEditingSensor(null)} aria-label="Close">
                <X className="w-4 h-4 text-[#64748B]" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#64748B] mb-1">Simulated Reading ({editingSensor.unit})</label>
                <input
                  type="number"
                  value={editingSensor.current_reading}
                  onChange={e => setEditingSensor({ ...editingSensor, current_reading: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl font-mono-num"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#64748B] mb-1">Anomaly Threshold ({editingSensor.unit})</label>
                <input
                  type="number"
                  value={editingSensor.alert_threshold}
                  onChange={e => setEditingSensor({ ...editingSensor, alert_threshold: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl font-mono-num"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditingSensor(null)} className="px-4 py-2 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF]">
                  Cancel
                </button>
                <button type="button" onClick={handleSaveConfig} className="px-4 py-2 rounded-xl bg-[#2563EB] text-white font-semibold">
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
