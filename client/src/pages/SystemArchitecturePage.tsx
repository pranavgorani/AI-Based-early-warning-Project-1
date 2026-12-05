import React from 'react';
import {
  Layers,
  Server,
  Cpu,
  ShieldCheck,
  Database,
  Globe,
  Radio,
  WifiOff,
  Compass
} from 'lucide-react';

export const SystemArchitecturePage: React.FC = () => {
  return (
    <div className="p-4 sm:p-6 space-y-6 bg-[#F5F8FC] min-h-full">
      <div>
        <h1 className="text-2xl font-bold text-[#14243A] font-display flex items-center gap-2.5">
          <span className="p-2 rounded-xl bg-white border border-[#DCE5EF] text-[#2563EB] shadow-sm">
            <Layers className="w-5 h-5" />
          </span>
          TERRAVION AI Platform Architecture
        </h1>
        <p className="text-sm text-[#64748B] mt-1">
          Full-stack geospatial disaster intelligence research prototype linking 3D/2D WebGL mapping, Open-Meteo weather feeds, and an auditable heuristic risk engine.
        </p>
      </div>

      {/* 3-Tier Architecture Flow */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 space-y-3 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-[#2563EB]">
            <Globe className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-[#14243A] text-base font-display">1. Visualization &amp; Offline Edge</h3>
          <ul className="text-xs text-[#64748B] space-y-1.5 leading-relaxed">
            <li>• React 19 + TypeScript + Tailwind Light Design System</li>
            <li>• Three.js / React Three Fiber 3D Terrain Twin + WebGL fallbacks</li>
            <li>• Leaflet 2D GIS with OpenStreetMap, OpenTopoMap &amp; Esri tiles</li>
            <li>• IndexedDB Offline Store-and-Forward Queue for field drafts</li>
          </ul>
        </div>

        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 space-y-3 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-cyan-50 border border-cyan-200 flex items-center justify-center text-[#089DAD]">
            <Server className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-[#14243A] text-base font-display">2. API Gateway &amp; Security Layer</h3>
          <ul className="text-xs text-[#64748B] space-y-1.5 leading-relaxed">
            <li>• Node.js + Express REST API mounted via Vercel Serverless (`api/[...path].ts`)</li>
            <li>• Scrypt salted password hashing + HMAC-SHA256 signed Bearer tokens</li>
            <li>• Server-side Role-Based Access Control (5 distinct operational tiers)</li>
            <li>• Rate-guarded Open-Meteo adapter with in-memory TTL caching</li>
          </ul>
        </div>

        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 space-y-3 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
            <Cpu className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-[#14243A] text-base font-display">3. Heuristic Risk &amp; Grounded AI</h3>
          <ul className="text-xs text-[#64748B] space-y-1.5 leading-relaxed">
            <li>• Deterministic `terravion-heuristic-v2.0` weighted scoring engine</li>
            <li>• Separate hazard vs. population-exposure indices &amp; missing-input flags</li>
            <li>• Transparent factor attribution modal (zero fabricated ML metrics)</li>
            <li>• Grounded Copilot with optional Gemini integration &amp; deterministic fallback</li>
          </ul>
        </div>
      </div>

      {/* Capability Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            icon: Compass,
            title: '2D / 3D Dual GIS',
            desc: 'Instant toggle between Leaflet tactical overlays and interactive R3F 3D elevation terrain.'
          },
          {
            icon: Radio,
            title: 'Virtual Sensor Lab',
            desc: 'Isolated sandbox for threshold & stress-testing without misrepresenting live hardware.'
          },
          {
            icon: WifiOff,
            title: 'Offline Resilience',
            desc: 'IndexedDB persistence queue with manual conflict resolution and server auth enforcement.'
          },
          {
            icon: ShieldCheck,
            title: 'Officer Approval Gate',
            desc: 'Simulated dispatch workflow requiring explicit officer review before alert activation.'
          }
        ].map(card => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="bg-white border border-[#DCE5EF] rounded-2xl p-4 space-y-2 shadow-sm">
              <div className="flex items-center gap-2 text-[#2563EB] font-semibold text-xs">
                <Icon className="w-4 h-4" />
                <span className="text-[#14243A]">{card.title}</span>
              </div>
              <p className="text-xs text-[#64748B] leading-relaxed">{card.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Research Scope Statement */}
      <div className="bg-[#EEF4FA] border border-[#DCE5EF] rounded-2xl p-5 flex items-start gap-3">
        <Database className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" />
        <div className="text-xs text-[#64748B] space-y-1">
          <h4 className="font-semibold text-[#14243A] text-sm">Independent Research Prototype Scope</h4>
          <p className="leading-relaxed">
            TERRAVION AI is an independent personal research and engineering prototype focused on landslide risk visualization and disaster situational awareness across North East India. It is not affiliated with any government agency or deployed operational warning authority.
          </p>
        </div>
      </div>
    </div>
  );
};
