import React, { useState } from 'react';
import { Road } from '../types';
import { api } from '../services/api';
import { RiskBadge } from '../components/RiskBadge';
import { Truck, Search, Navigation, Info } from 'lucide-react';

interface RoadConnectivityPageProps {
  roads: Road[];
  onRoadUpdated: (road: Road) => void;
}

export const RoadConnectivityPage: React.FC<RoadConnectivityPageProps> = ({ roads, onRoadUpdated }) => {
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedRoad, setSelectedRoad] = useState<Road | null>(roads[0] || null);
  const [error, setError] = useState<string | null>(null);

  const filteredRoads = roads.filter(r => {
    const matchesStatus = selectedStatus === 'All' || r.status === selectedStatus;
    const matchesSearch =
      !search ||
      r.road_name.toLowerCase().includes(search.toLowerCase()) ||
      r.highway_no.toLowerCase().includes(search.toLowerCase()) ||
      r.district.toLowerCase().includes(search.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const handleStatusChange = async (road: Road, newStatus: Road['status']) => {
    setError(null);
    try {
      const updated = await api.updateRoad(road.id, { status: newStatus });
      onRoadUpdated(updated);
      if (selectedRoad?.id === road.id) setSelectedRoad(updated);
    } catch (err: any) {
      setError(err?.message || 'Official authorization required to update road corridor records.');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="p-3.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] flex items-center gap-2">
        <Info className="w-4 h-4 text-[#D97706] shrink-0" />
        <span>
          <strong>Unverified Road Dataset:</strong> Corridor statuses below are demonstration samples. Live highway clearance is not connected; treat unverified routes as <em>Route availability unknown</em>.
        </span>
      </div>

      <div className="border-b border-[#DCE5EF] pb-4">
        <h2 className="text-xl sm:text-2xl font-bold text-[#14243A] flex items-center gap-2">
          <Truck className="w-5 h-5 text-[#2563EB]" />
          <span>Road Arteries &amp; Corridor Status</span>
        </h2>
        <p className="text-xs text-[#64748B] mt-1">
          Sample North Eastern highway corridors and illustrative diversion notes.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs">{error}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          <div className="tv-card rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <select
              aria-label="Filter by road status"
              value={selectedStatus}
              onChange={e => setSelectedStatus(e.target.value)}
              className="bg-[#F5F8FC] border border-[#DCE5EF] rounded-lg px-3 py-1.5 font-medium"
            >
              <option value="All">All Statuses</option>
              <option value="Blocked">Blocked</option>
              <option value="Partially Blocked">Partially Blocked</option>
              <option value="Critical">Critical</option>
              <option value="Open">Open</option>
            </select>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search highway or district..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-8 pr-3 py-1.5 bg-[#F5F8FC] border border-[#DCE5EF] rounded-lg w-48"
              />
            </div>
          </div>

          <div className="tv-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F5F8FC] text-[10px] uppercase tracking-wider text-[#64748B] border-b border-[#DCE5EF]">
                  <tr>
                    <th className="py-3 px-4">Highway</th>
                    <th className="py-3 px-4">District</th>
                    <th className="py-3 px-4">Sample Status</th>
                    <th className="py-3 px-4">Risk</th>
                    <th className="py-3 px-4 text-right">Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF4FA]">
                  {filteredRoads.map(r => (
                    <tr
                      key={r.id}
                      onClick={() => setSelectedRoad(r)}
                      className={`cursor-pointer ${selectedRoad?.id === r.id ? 'bg-[#EFF6FF]' : 'hover:bg-[#F5F8FC]'}`}
                    >
                      <td className="py-3 px-4 font-semibold text-[#14243A]">
                        <div>{r.road_name}</div>
                        <span className="font-mono-num text-[10px] text-[#2563EB]">{r.highway_no}</span>
                      </td>
                      <td className="py-3 px-4 text-[#64748B]">{r.district}, {r.state}</td>
                      <td className="py-3 px-4 font-semibold">{r.status}</td>
                      <td className="py-3 px-4"><RiskBadge level={r.risk_level} size="sm" /></td>
                      <td className="py-3 px-4 text-right">
                        <select
                          aria-label={`Update status for ${r.road_name}`}
                          value={r.status}
                          onChange={e => handleStatusChange(r, e.target.value as any)}
                          onClick={e => e.stopPropagation()}
                          className="bg-white border border-[#DCE5EF] rounded-lg px-2 py-1 text-[11px] font-semibold"
                        >
                          <option value="Blocked">Blocked</option>
                          <option value="Partially Blocked">Partially Blocked</option>
                          <option value="Critical">Critical</option>
                          <option value="Open">Open</option>
                          <option value="Unknown">Unknown</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4">
          {selectedRoad ? (
            <div className="tv-card rounded-2xl p-5 space-y-3 text-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#089DAD]">Corridor Notes</span>
              <h3 className="text-base font-bold text-[#14243A]">{selectedRoad.road_name}</h3>
              <p className="text-[#64748B] font-mono-num">{selectedRoad.highway_no} · {selectedRoad.district}</p>
              <div className="p-3 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF] space-y-1.5">
                <div className="flex justify-between"><span className="text-[#64748B]">Demo Status:</span><strong>{selectedRoad.status}</strong></div>
                <div className="flex justify-between"><span className="text-[#64748B]">Condition:</span><span className="text-right">{selectedRoad.blockage_cause || '—'}</span></div>
              </div>
              <div className="p-3 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] space-y-1">
                <div className="font-bold text-[#2563EB] flex items-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5" /> Alternate Route Note (Unverified)
                </div>
                <p className="text-[#14243A]">{selectedRoad.alternate_route || 'Route availability unknown — confirm locally.'}</p>
              </div>
            </div>
          ) : (
            <div className="tv-card rounded-2xl p-5 text-center text-xs text-[#64748B]">
              Select a corridor to inspect details.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
