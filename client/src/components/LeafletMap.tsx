import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { LocationData, SensorData, Incident, Road } from '../types';
import { Layers, Maximize2, Minimize2, RotateCcw } from 'lucide-react';

interface LeafletMapProps {
  locations: LocationData[];
  sensors?: SensorData[];
  incidents?: Incident[];
  roads?: Road[];
  selectedLocation?: LocationData | null;
  onSelectLocation?: (loc: LocationData) => void;
  onOpenExplainability?: (loc: LocationData) => void;
  onOpenBroadcast?: (loc: LocationData) => void;
  height?: string;
}

export const LeafletMap: React.FC<LeafletMapProps> = ({
  locations,
  sensors = [],
  incidents = [],
  roads = [],
  selectedLocation,
  onSelectLocation,
  onOpenExplainability,
  onOpenBroadcast,
  height = '580px'
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  const layerGroupsRef = useRef<{
    heatLayer: L.LayerGroup;
    locationsLayer: L.LayerGroup;
    rainfallLayer: L.LayerGroup;
    sensorsLayer: L.LayerGroup;
    roadsLayer: L.LayerGroup;
    villagesLayer: L.LayerGroup;
    infrastructureLayer: L.LayerGroup;
    historyLayer: L.LayerGroup;
    citizenLayer: L.LayerGroup;
    sheltersLayer: L.LayerGroup;
  } | null>(null);

  // Use clean open-access basemaps without Carto API-key watermarks
  const [mapTile, setMapTile] = useState<'osm' | 'topo' | 'satellite'>('osm');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showRainfall, setShowRainfall] = useState(true);
  const [showSensors, setShowSensors] = useState(true);
  const [showRoads, setShowRoads] = useState(true);
  const [showVillages, setShowVillages] = useState(true);
  const [showInfrastructure, setShowInfrastructure] = useState(true);
  const [showHistory, setShowHistory] = useState(true);
  const [showCitizenReports, setShowCitizenReports] = useState(true);
  const [showShelters, setShowShelters] = useState(true);
  const [isLayerMenuOpen, setIsLayerMenuOpen] = useState(false);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [26.2, 92.6],
      zoom: 7,
      zoomControl: false,
      attributionControl: true
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    layerGroupsRef.current = {
      heatLayer: L.layerGroup().addTo(map),
      locationsLayer: L.layerGroup().addTo(map),
      rainfallLayer: L.layerGroup().addTo(map),
      sensorsLayer: L.layerGroup().addTo(map),
      roadsLayer: L.layerGroup().addTo(map),
      villagesLayer: L.layerGroup().addTo(map),
      infrastructureLayer: L.layerGroup().addTo(map),
      historyLayer: L.layerGroup().addTo(map),
      citizenLayer: L.layerGroup().addTo(map),
      sheltersLayer: L.layerGroup().addTo(map)
    };

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    map.eachLayer((l: any) => {
      if (l instanceof L.TileLayer) {
        map.removeLayer(l);
      }
    });

    let tileUrl = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
    let attribution = '&copy; OpenStreetMap contributors';
    if (mapTile === 'satellite') {
      tileUrl = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
      attribution = '&copy; Esri World Imagery';
    } else if (mapTile === 'topo') {
      tileUrl = 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png';
      attribution = '&copy; OpenTopoMap (CC-BY-SA)';
    }

    L.tileLayer(tileUrl, {
      maxZoom: 18,
      attribution
    }).addTo(map);
  }, [mapTile]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const layers = layerGroupsRef.current;
    if (!map || !layers) return;

    Object.values(layers).forEach(lg => lg.clearLayers());

    locations.forEach(loc => {
      const isCritical = loc.risk_score >= 76;
      const isHigh = loc.risk_score >= 51 && loc.risk_score < 76;
      const isMod = loc.risk_score >= 26 && loc.risk_score < 51;

      const fillColor = isCritical ? '#DC2626' : isHigh ? '#EA580C' : isMod ? '#F59E0B' : '#16A34A';

      if (showHeatmap) {
        const circleRadius = isCritical ? 24000 : isHigh ? 18000 : 12000;
        L.circle([loc.latitude, loc.longitude], {
          radius: circleRadius,
          color: fillColor,
          fillColor,
          fillOpacity: isCritical ? 0.22 : 0.14,
          weight: 1.5,
          dashArray: isCritical ? '4, 4' : undefined
        }).addTo(layers.heatLayer);
      }

      if (showRainfall) {
        const rainRadius = Math.max(10000, loc.rainfall_24h * 140);
        L.circle([loc.latitude, loc.longitude], {
          radius: rainRadius,
          color: '#089DAD',
          fillColor: '#089DAD',
          fillOpacity: 0.09,
          weight: 1,
          dashArray: '3, 6'
        }).addTo(layers.rainfallLayer);
      }

      const markerHtml = `
        <div class="relative flex items-center justify-center cursor-pointer">
          <div class="w-7 h-7 rounded-full flex items-center justify-center text-white shadow-md border-2 border-white font-bold text-[10px]" style="background-color: ${fillColor}">
            ${loc.risk_score}
          </div>
        </div>
      `;

      const customIcon = L.divIcon({
        html: markerHtml,
        className: 'custom-location-marker',
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });

      const marker = L.marker([loc.latitude, loc.longitude], { icon: customIcon });

      const popupHtml = `
        <div class="p-3.5 text-xs text-[#14243A] font-sans max-w-[280px]">
          <div class="flex items-center justify-between gap-2 mb-1">
            <span class="font-bold text-sm text-[#14243A]">${loc.name}</span>
            <span class="px-2 py-0.5 rounded text-[10px] font-bold" style="background:${fillColor}18; color:${fillColor}; border:1px solid ${fillColor}55;">
              ${loc.risk_level}
            </span>
          </div>
          <p class="text-[11px] text-[#64748B] mb-2">${loc.district}, ${loc.state}</p>
          <div class="grid grid-cols-2 gap-2 py-2 border-t border-b border-[#DCE5EF] my-2 font-mono">
            <div><span class="text-[#64748B] block text-[9px] font-sans">24h Rainfall</span><strong class="text-[#2563EB]">${loc.rainfall_24h} mm</strong></div>
            <div><span class="text-[#64748B] block text-[9px] font-sans">Soil Moisture</span><strong class="text-[#089DAD]">${loc.soil_moisture_pct}%</strong></div>
            <div><span class="text-[#64748B] block text-[9px] font-sans">Slope Angle</span><strong>${loc.slope_angle}°</strong></div>
            <div><span class="text-[#64748B] block text-[9px] font-sans">Heuristic Score</span><strong style="color:${fillColor}">${loc.risk_score}/100</strong></div>
          </div>
          <p class="text-[10px] text-[#64748B] mb-2.5">Illustrative susceptibility zone (Research Demo). Not an official hazard boundary.</p>
          <div class="grid grid-cols-2 gap-1.5">
            <button id="btn-explain-${loc.id}" class="py-1.5 px-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white font-semibold text-[10px]">
              Risk Breakdown
            </button>
            <button id="btn-broadcast-${loc.id}" class="py-1.5 px-2 rounded-lg bg-[#EEF4FA] hover:bg-[#DCE5EF] text-[#14243A] font-semibold text-[10px] border border-[#DCE5EF]">
              Draft Advisory
            </button>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('popupopen', () => {
        const btnExplain = document.getElementById(`btn-explain-${loc.id}`);
        if (btnExplain && onOpenExplainability) btnExplain.onclick = () => onOpenExplainability(loc);
        const btnBroadcast = document.getElementById(`btn-broadcast-${loc.id}`);
        if (btnBroadcast && onOpenBroadcast) btnBroadcast.onclick = () => onOpenBroadcast(loc);
      });
      marker.on('click', () => onSelectLocation?.(loc));
      marker.addTo(layers.locationsLayer);
    });

    if (showSensors) {
      sensors.forEach(s => {
        const isOnline = s.status === 'Online';
        const sensorHtml = `
          <div class="w-5 h-5 rounded-full bg-white border-2 border-[#089DAD] flex items-center justify-center shadow">
            <span class="w-2 h-2 rounded-full ${isOnline ? 'bg-[#089DAD]' : 'bg-[#DC2626]'}"></span>
          </div>
        `;
        const icon = L.divIcon({ html: sensorHtml, className: 'sensor-marker', iconSize: [20, 20], iconAnchor: [10, 10] });
        const m = L.marker([s.latitude, s.longitude], { icon });
        m.bindPopup(`
          <div class="p-3 text-xs text-[#14243A] font-sans">
            <div class="font-bold text-[#089DAD]">${s.id} (Virtual Lab Node)</div>
            <div class="text-[11px] font-medium">${s.sensor_type}</div>
            <div class="text-[10px] text-[#64748B]">${s.location_name}</div>
            <div class="mt-1.5 font-mono font-bold">Reading: ${s.current_reading} ${s.unit}</div>
            <div class="text-[10px] text-[#64748B]">Battery: ${s.battery_level}% | Status: ${s.status}</div>
          </div>
        `);
        m.addTo(layers.sensorsLayer);
      });
    }

    if (showRoads) {
      const roadCoordinates: Record<string, [number, number][]> = {
        'rd-1': [[27.0, 92.5], [27.3, 92.2], [27.58, 91.86]],
        'rd-2': [[26.8, 88.4], [27.1, 88.5], [27.33, 88.6]],
        'rd-3': [[25.57, 91.88], [25.4, 91.7], [25.29, 91.58]],
        'rd-4': [[25.5, 93.1], [25.2, 93.0], [25.0, 92.8]]
      };
      roads.forEach(r => {
        const coords = roadCoordinates[r.id];
        if (!coords) return;
        const color = r.status === 'Blocked' || r.status === 'Critical' ? '#DC2626' : '#F59E0B';
        const line = L.polyline(coords, {
          color,
          weight: 4,
          opacity: 0.85,
          dashArray: r.status === 'Blocked' ? '6, 6' : undefined
        });
        line.bindPopup(`
          <div class="p-2.5 text-xs text-[#14243A] font-sans">
            <strong>${r.road_name} (${r.highway_no})</strong>
            <div class="text-[11px] font-bold mt-1" style="color:${color}">Demo Status: ${r.status}</div>
            <div class="text-[10px] text-[#64748B] mt-1">${r.blockage_cause || 'Sample corridor'}</div>
          </div>
        `);
        line.addTo(layers.roadsLayer);
      });
    }

    if (showVillages) {
      const villages = [
        { name: 'Khandro Village', lat: 27.6, lng: 91.9, pop: 1200 },
        { name: 'Nongriat Hamlet', lat: 25.25, lng: 91.67, pop: 640 },
        { name: 'Dikchu Basti', lat: 27.42, lng: 88.55, pop: 1800 },
        { name: 'Mahur Hill Village', lat: 25.17, lng: 93.12, pop: 2200 }
      ];
      villages.forEach(v => {
        const icon = L.divIcon({
          html: `<div class="w-4 h-4 rounded-full bg-[#2563EB] border border-white flex items-center justify-center text-[8px] text-white font-bold shadow">V</div>`,
          className: 'village-marker',
          iconSize: [16, 16],
          iconAnchor: [8, 8]
        });
        L.marker([v.lat, v.lng], { icon })
          .bindPopup(`<div class="p-2 text-xs text-[#14243A]"><strong>${v.name}</strong><p class="text-[10px] text-[#64748B]">Sample settlement · Pop ~${v.pop}</p></div>`)
          .addTo(layers.villagesLayer);
      });
    }

    if (showInfrastructure) {
      const infra = [
        { name: 'Sela Corridor Tunnel', lat: 27.5, lng: 92.1, type: 'Strategic Tunnel' },
        { name: 'Teesta Stage-V Dam', lat: 27.18, lng: 88.51, type: 'Hydro Infrastructure' },
        { name: 'Umiam Substation', lat: 25.65, lng: 91.9, type: 'Power Grid' }
      ];
      infra.forEach(inf => {
        const icon = L.divIcon({
          html: `<div class="w-5 h-5 rounded bg-[#14243A] border border-white flex items-center justify-center text-[9px] text-white font-bold shadow">I</div>`,
          className: 'infra-marker',
          iconSize: [20, 20],
          iconAnchor: [10, 10]
        });
        L.marker([inf.lat, inf.lng], { icon })
          .bindPopup(`<div class="p-2 text-xs text-[#14243A]"><strong>${inf.name}</strong><p class="text-[10px] text-[#64748B]">${inf.type}</p></div>`)
          .addTo(layers.infrastructureLayer);
      });
    }

    if (showHistory) {
      const pastSlides = [
        { name: '2020 Sela Debris Flow', lat: 27.52, lng: 92.05, year: '2020' },
        { name: '2022 Haflong Rail Subsidence', lat: 25.18, lng: 93.01, year: '2022' },
        { name: '2023 Chungthang Event', lat: 27.6, lng: 88.65, year: '2023' }
      ];
      pastSlides.forEach(p => {
        const icon = L.divIcon({
          html: `<div class="w-4 h-4 rounded-full bg-[#FFFBEB] border border-[#F59E0B] flex items-center justify-center text-[8px] text-[#B45309] font-bold shadow">H</div>`,
          className: 'hist-marker',
          iconSize: [16, 16],
          iconAnchor: [8, 8]
        });
        L.marker([p.lat, p.lng], { icon })
          .bindPopup(`<div class="p-2 text-xs text-[#14243A]"><strong>${p.name}</strong><p class="text-[10px] text-[#64748B]">Historical Archive (${p.year})</p></div>`)
          .addTo(layers.historyLayer);
      });
    }

    if (showCitizenReports) {
      incidents.forEach(inc => {
        const isVerified = inc.status === 'Verified' || inc.status === 'Response Initiated';
        const icon = L.divIcon({
          html: `<div class="w-5 h-5 rounded-md ${isVerified ? 'bg-[#DC2626]' : 'bg-[#EA580C]'} text-white flex items-center justify-center shadow font-bold text-[10px] border border-white">!</div>`,
          className: 'incident-marker',
          iconSize: [20, 20],
          iconAnchor: [10, 10]
        });
        L.marker([inc.latitude, inc.longitude], { icon })
          .bindPopup(`<div class="p-2.5 text-xs text-[#14243A]"><strong>${inc.title}</strong><p class="text-[10px] text-[#64748B]">${inc.location} · ${inc.status}</p></div>`)
          .addTo(layers.citizenLayer);
      });
    }

    if (showShelters) {
      const shelters = [
        { name: 'Tawang Hospital & Relief Hub', lat: 27.59, lng: 91.87 },
        { name: 'Sohra Community Shelter', lat: 25.3, lng: 91.59 },
        { name: 'STNM Hospital Gangtok', lat: 27.34, lng: 88.61 },
        { name: 'Haflong Relief Camp', lat: 25.18, lng: 93.02 }
      ];
      shelters.forEach(sh => {
        const icon = L.divIcon({
          html: `<div class="w-5 h-5 rounded bg-[#16A34A] border border-white text-white flex items-center justify-center text-[11px] font-bold shadow">+</div>`,
          className: 'shelter-marker',
          iconSize: [20, 20],
          iconAnchor: [10, 10]
        });
        L.marker([sh.lat, sh.lng], { icon })
          .bindPopup(`<div class="p-2 text-xs text-[#14243A]"><strong class="text-[#16A34A]">${sh.name}</strong><p class="text-[10px] text-[#64748B]">Sample Relief Location</p></div>`)
          .addTo(layers.sheltersLayer);
      });
    }
  }, [
    locations,
    sensors,
    incidents,
    roads,
    showHeatmap,
    showRainfall,
    showSensors,
    showRoads,
    showVillages,
    showInfrastructure,
    showHistory,
    showCitizenReports,
    showShelters,
    onOpenExplainability,
    onOpenBroadcast,
    onSelectLocation
  ]);

  useEffect(() => {
    if (selectedLocation && mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([selectedLocation.latitude, selectedLocation.longitude], 9, { duration: 1.2 });
    }
  }, [selectedLocation]);

  const handleResetView = () => {
    mapInstanceRef.current?.flyTo([26.2, 92.6], 7, { duration: 1.0 });
  };

  return (
    <div
      className={`relative w-full rounded-2xl overflow-hidden border border-[#DCE5EF] shadow-sm bg-[#EEF4FA] ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none h-screen' : ''
      }`}
      style={{ height: isFullscreen ? '100vh' : height }}
    >
      <div ref={mapContainerRef} className="w-full h-full" />

      {/* Top Left Status Pill */}
      <div className="absolute top-3 left-3 z-[400] flex items-center gap-2">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/95 border border-[#DCE5EF] text-xs text-[#14243A] shadow-xs">
          <span className="w-2 h-2 rounded-full bg-[#089DAD]" />
          <span className="font-bold">NER 2D GIS Layers</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#EEF4FA] text-[#2563EB] font-mono-num font-semibold">
            9 LAYERS
          </span>
        </div>
      </div>

      {/* Top Right Controls */}
      <div className="absolute top-3 right-3 z-[400] flex items-center gap-1.5 sm:gap-2">
        <div className="flex items-center bg-white/95 border border-[#DCE5EF] rounded-xl p-1 shadow-xs text-xs">
          {(
            [
              ['osm', 'Street'],
              ['topo', 'Topo'],
              ['satellite', 'Satellite']
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMapTile(id)}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-colors ${
                mapTile === id ? 'bg-[#2563EB] text-white' : 'text-[#64748B] hover:text-[#14243A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setIsLayerMenuOpen(!isLayerMenuOpen)}
            className="px-2.5 py-2 rounded-xl bg-white/95 border border-[#DCE5EF] text-[#14243A] hover:border-[#2563EB] shadow-xs flex items-center gap-1.5 text-xs font-semibold"
          >
            <Layers className="w-3.5 h-3.5 text-[#089DAD]" />
            <span className="hidden sm:inline">Layers</span>
          </button>

          {isLayerMenuOpen && (
            <div className="absolute right-0 mt-2 w-60 bg-white border border-[#DCE5EF] rounded-xl shadow-xl p-3 z-30 space-y-2 text-xs max-h-96 overflow-y-auto">
              <div className="font-bold text-[#14243A] border-b border-[#EEF4FA] pb-1.5">
                9 GIS Overlay Layers
              </div>
              {[
                ['1. Illustrative Risk Zones', showHeatmap, setShowHeatmap],
                ['2. Rainfall Extent Rings', showRainfall, setShowRainfall],
                ['3. Virtual Sensor Nodes', showSensors, setShowSensors],
                ['4. Disrupted Road Corridors', showRoads, setShowRoads],
                ['5. Sample Settlements', showVillages, setShowVillages],
                ['6. Infrastructure Assets', showInfrastructure, setShowInfrastructure],
                ['7. Historical Landslides', showHistory, setShowHistory],
                ['8. Field & Citizen Reports', showCitizenReports, setShowCitizenReports],
                ['9. Relief Shelters', showShelters, setShowShelters]
              ].map(([label, checked, setter]: any) => (
                <label key={label} className="flex items-center gap-2 cursor-pointer text-[#14243A]">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={e => setter(e.target.checked)}
                    className="accent-[#2563EB]"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleResetView}
          className="p-2 rounded-xl bg-white/95 border border-[#DCE5EF] text-[#14243A] hover:border-[#2563EB] shadow-xs"
          title="Reset Map View"
          aria-label="Reset Map View"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => setIsFullscreen(!isFullscreen)}
          className="p-2 rounded-xl bg-white/95 border border-[#DCE5EF] text-[#14243A] hover:border-[#2563EB] shadow-xs"
          title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Map'}
          aria-label="Toggle Fullscreen Map"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Bottom Left Legend */}
      <div className="absolute bottom-3 left-3 z-[400] bg-white/95 border border-[#DCE5EF] rounded-xl p-3 shadow-xs text-[11px] space-y-1 hidden sm:block">
        <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
          Heuristic Risk Scale (Illustrative)
        </div>
        <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" /> Critical (76–100)</div>
        <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#EA580C]" /> High (51–75)</div>
        <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" /> Moderate (26–50)</div>
        <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" /> Low (0–25)</div>
      </div>
    </div>
  );
};
