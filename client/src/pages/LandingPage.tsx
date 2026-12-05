import React, { Suspense, lazy, useState, useMemo } from 'react';
import { useTheme } from '../context/ThemeContext';
import { TerravionLogo } from '../components/TerravionLogo';
import {
  Shield,
  MapPin,
  Cpu,
  AlertTriangle,
  Layers,
  Radio,
  CloudRain,
  Activity,
  Compass,
  ArrowRight,
  Users,
  WifiOff,
  Globe,
  Sliders,
  Box,
  CheckCircle2,
  BookOpen,
  Info
} from 'lucide-react';

const TerrainHero3D = lazy(() => import('../components/TerrainHero3D'));

interface LandingPageProps {
  onLaunchDashboard: () => void;
  onExploreMap: () => void;
  onRunSimulation: () => void;
  onLoginClick: () => void;
  onReportIncident: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onLaunchDashboard,
  onExploreMap,
  onRunSimulation,
  onLoginClick,
  onReportIncident
}) => {
  const { reducedMotion } = useTheme();

  // Interactive Research Demo mini-widget on landing page
  const [demoRain, setDemoRain] = useState(110);
  const [demoMoisture, setDemoMoisture] = useState(78);
  const [demoSlope, setDemoSlope] = useState(36);

  const demoScore = useMemo(() => {
    const r = Math.min(100, (demoRain / 200) * 100);
    const m = Math.min(100, demoMoisture);
    const s = Math.min(100, (demoSlope / 48) * 100);
    return Math.round(r * 0.38 + m * 0.34 + s * 0.28);
  }, [demoRain, demoMoisture, demoSlope]);

  const demoTier =
    demoScore >= 76 ? 'Critical' : demoScore >= 51 ? 'High' : demoScore >= 26 ? 'Moderate' : 'Low';
  const demoColor =
    demoScore >= 76
      ? 'text-[#DC2626] bg-[#FEF2F2] border-[#FECACA]'
      : demoScore >= 51
      ? 'text-[#EA580C] bg-[#FFF7ED] border-[#FED7AA]'
      : demoScore >= 26
      ? 'text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]'
      : 'text-[#16A34A] bg-[#F0FDF4] border-[#BBF7D0]';

  const nerStates = [
    'Arunachal Pradesh',
    'Assam',
    'Manipur',
    'Meghalaya',
    'Mizoram',
    'Nagaland',
    'Sikkim',
    'Tripura'
  ];

  return (
    <div className="min-h-screen bg-[#F5F8FC] text-[#14243A] overflow-x-hidden">
      {/* Top Research Prototype Notice & Header */}
      <div className="bg-[#EEF4FA] border-b border-[#DCE5EF] px-4 sm:px-6 py-1.5 text-[11px] text-[#64748B] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#089DAD]" />
          <span className="font-semibold text-[#14243A]">Independent Research Prototype</span>
          <span className="hidden sm:inline">· Landslide Susceptibility & Geospatial Intelligence (North Eastern Region)</span>
        </div>
        <div className="flex items-center gap-4">
          <a href="#methodology" className="hover:text-[#2563EB] font-medium">
            Methodology & Limitations
          </a>
          <button type="button" onClick={onLoginClick} className="text-[#2563EB] font-semibold hover:underline">
            Sign In / Sandbox →
          </button>
        </div>
      </div>

      {/* Main Top Navigation */}
      <nav className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-[#DCE5EF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <TerravionLogo size={38} subtitle="Predict Earlier. Protect Better." />

          <div className="hidden lg:flex items-center gap-6 text-xs font-semibold text-[#475569]">
            <a href="#capabilities" className="hover:text-[#2563EB]">Capabilities</a>
            <a href="#digital-twin" className="hover:text-[#2563EB]">3D Digital Twin</a>
            <a href="#workflow" className="hover:text-[#2563EB]">AI Workflow</a>
            <a href="#demo" className="hover:text-[#2563EB]">Interactive Demo</a>
            <a href="#methodology" className="hover:text-[#2563EB]">Data Sources</a>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onReportIncident}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DCE5EF] bg-white hover:bg-[#EEF4FA] text-xs font-semibold text-[#14243A]"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-[#EA580C]" />
              <span>Report Hazard</span>
            </button>
            <button
              type="button"
              onClick={onLaunchDashboard}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors"
            >
              <span>Launch Command Center</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden py-12 lg:py-20 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB] text-xs font-semibold">
              <Compass className="w-3.5 h-3.5 text-[#089DAD]" />
              <span>GEOSPATIAL AI &amp; DISASTER INTELLIGENCE PLATFORM</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-[#14243A] leading-[1.08]">
                TERRAVION AI
              </h1>
              <p className="text-xl sm:text-2xl font-semibold text-[#2563EB] font-['Space_Grotesk']">
                Predict Earlier. Protect Better.
              </p>
            </div>

            <p className="text-sm sm:text-base text-[#475569] leading-relaxed max-w-xl">
              &ldquo;Intelligent terrain monitoring, predictive risk analysis and geospatial awareness for a more resilient world.&rdquo;
            </p>

            <p className="text-xs text-[#64748B] leading-relaxed max-w-xl">
              Built as an independent geospatial research prototype focused on landslide susceptibility across the 8 states of India&apos;s North Eastern Region—uniting live Open-Meteo precipitation, virtual geotechnical telemetry, 2D/3D terrain visualization, and transparent heuristic risk scoring.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onLaunchDashboard}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white font-semibold text-sm shadow-sm transition-colors"
              >
                <span>Launch Command Center</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onExploreMap}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-[#EEF4FA] text-[#14243A] border border-[#DCE5EF] font-semibold text-sm transition-colors"
              >
                <Compass className="w-4 h-4 text-[#089DAD]" />
                <span>Explore Risk Map</span>
              </button>

              <button
                type="button"
                onClick={onRunSimulation}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#ECFEFF] hover:bg-[#CFFAFE] text-[#0E7490] border border-[#A5F3FC] font-semibold text-sm transition-colors"
              >
                <Sliders className="w-4 h-4" />
                <span>Run Interactive Simulation</span>
              </button>
            </div>
          </div>

          {/* Right 3D Interactive Mountain Terrain Hero */}
          <div className="lg:col-span-6">
            <Suspense
              fallback={
                <div className="w-full h-[380px] sm:h-[440px] rounded-2xl border border-[#DCE5EF] bg-[#EEF4FA] flex items-center justify-center text-xs text-[#64748B]">
                  Initializing interactive 3D terrain visualization...
                </div>
              }
            >
              <TerrainHero3D reducedMotion={reducedMotion} />
            </Suspense>
          </div>
        </div>
      </section>

      {/* Regional Scope & Honest Research Summary Strip */}
      <section className="border-y border-[#DCE5EF] bg-white py-8 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF]">
            <p className="text-2xl font-bold font-mono-num text-[#2563EB]">8 States</p>
            <p className="text-xs text-[#64748B] mt-1">North Eastern Region geographic scope</p>
          </div>
          <div className="p-4 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF]">
            <p className="text-2xl font-bold font-mono-num text-[#089DAD]">9 Layers</p>
            <p className="text-xs text-[#64748B] mt-1">2D Leaflet GIS + 3D Digital Twin view</p>
          </div>
          <div className="p-4 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF]">
            <p className="text-2xl font-bold font-mono-num text-[#14243A]">Open-Meteo</p>
            <p className="text-xs text-[#64748B] mt-1">Live meteorological adapter + caching</p>
          </div>
          <div className="p-4 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF]">
            <p className="text-2xl font-bold font-mono-num text-[#16A34A]">v2.0 Heuristic</p>
            <p className="text-xs text-[#64748B] mt-1">Auditable hazard &amp; exposure scoring</p>
          </div>
        </div>
      </section>

      {/* Platform Capabilities */}
      <section id="capabilities" className="py-16 px-4 sm:px-6 max-w-7xl mx-auto space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-[#089DAD]">Platform Capabilities</p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#14243A]">
            Integrated Geospatial &amp; Geotechnical Research Suite
          </h2>
          <p className="text-sm text-[#64748B]">
            Designed for terrain analysis, situational awareness, and multi-channel research workflows across steep mountain corridors.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { title: '3D Digital Twin & 2D GIS', desc: 'Interactive Three.js terrain relief paired with 9-layer Leaflet spatial overlays and elevation exaggeration.', icon: Box },
            { title: 'Transparent Heuristic Engine', desc: 'Deterministic factor weighting separating physical hazard triggers from population and road exposure.', icon: Cpu },
            { title: 'Explainable Factor Breakdown', desc: 'Inspect individual rainfall, soil moisture, slope, and historical contributions plus missing-input flags.', icon: Layers },
            { title: 'Open-Meteo Live Weather', desc: 'Normalized current conditions, 24h hourly curves, and 7-day precipitation outlooks with cache timestamps.', icon: CloudRain },
            { title: 'Virtual Sensor Laboratory', desc: 'Battery health, anomaly thresholds, and reading history inspection with explicit virtual-lab labelling.', icon: Activity },
            { title: 'Grounded AI Copilot', desc: 'Context-aware assistant anchored strictly to active dashboard telemetry without inventing readings.', icon: Compass },
            { title: 'Field & Citizen Reporting', desc: 'GPS-assisted reporting with duplicate checks, image validation, and mandatory human verification queue.', icon: Users },
            { title: 'Offline IndexedDB Queue', desc: 'Store-and-forward report resilience for intermittent hill-corridor connectivity with retry tracking.', icon: WifiOff }
          ].map((item, i) => {
            const Icon = item.icon;
            return (
              <div key={i} className="tv-card rounded-xl p-5 space-y-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB] flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-[#14243A]">{item.title}</h3>
                <p className="text-xs text-[#64748B] leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* AI Prediction Workflow & Explainable Risk + Emergency Coordination */}
      <section id="workflow" className="py-16 px-4 sm:px-6 bg-white border-y border-[#DCE5EF]">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">AI Prediction Workflow</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#14243A]">
              From Observation to Officer-Reviewed Coordination
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            {[
              { step: '01', title: 'Weather & Sensor Ingestion', desc: 'Normalize Open-Meteo rainfall feeds, virtual sensor telemetry, and elevation parameters.', icon: Radio },
              { step: '02', title: 'Heuristic Risk Scoring', desc: 'Compute transparent Hazard (80%) and Exposure (20%) indices with data reliability checks.', icon: Cpu },
              { step: '03', title: 'Explainable Attribution', desc: 'Surface exact weighted point contributions, defaulted parameters, and model limitations.', icon: BookOpen },
              { step: '04', title: 'Human-Gated Advisories', desc: 'Route drafts through officer approval, audit trails, and simulation-safe coordination workflows.', icon: Shield }
            ].map(w => {
              const Icon = w.icon;
              return (
                <div key={w.step} className="p-5 rounded-xl bg-[#F5F8FC] border border-[#DCE5EF] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-num text-lg font-bold text-[#2563EB]">{w.step}</span>
                    <Icon className="w-4 h-4 text-[#089DAD]" />
                  </div>
                  <h3 className="text-sm font-bold text-[#14243A]">{w.title}</h3>
                  <p className="text-xs text-[#64748B] leading-relaxed">{w.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3D Digital Twin & NER Coverage */}
      <section id="digital-twin" className="py-16 px-4 sm:px-6 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 space-y-4">
          <p className="text-xs font-bold uppercase tracking-widest text-[#089DAD]">North Eastern Region Coverage</p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#14243A]">
            Focused on High-Relief Monsoon Corridors
          </h2>
          <p className="text-sm text-[#475569] leading-relaxed">
            Steep Himalayan and Patkai hill slopes combined with intense orographic rainfall make North East India uniquely sensitive to translational slides, debris flows, and highway disruptions.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {nerStates.map(st => (
              <span
                key={st}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#DCE5EF] text-xs font-medium text-[#14243A]"
              >
                <MapPin className="w-3 h-3 text-[#2563EB]" />
                {st}
              </span>
            ))}
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={onExploreMap}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#14243A] hover:bg-slate-800 text-white text-xs font-semibold"
            >
              <Box className="w-4 h-4 text-[#089DAD]" />
              <span>Open 3D Digital Twin &amp; 2D GIS</span>
            </button>
          </div>
        </div>

        {/* Interactive Research Demo Widget */}
        <div id="demo" className="lg:col-span-6 tv-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#EEF4FA] pb-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#089DAD]">
                Interactive Research Demo
              </span>
              <h3 className="text-base font-bold text-[#14243A]">Quick What-If Susceptibility Preview</h3>
            </div>
            <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${demoColor}`}>
              {demoTier} ({demoScore}/100)
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between font-medium mb-1">
                <span>24h Cumulative Rainfall</span>
                <span className="font-mono-num font-bold text-[#2563EB]">{demoRain} mm</span>
              </div>
              <input
                type="range"
                min={0}
                max={250}
                value={demoRain}
                onChange={e => setDemoRain(Number(e.target.value))}
                aria-label="Demo 24h cumulative rainfall"
                className="w-full accent-[#2563EB]"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1">
                <span>Soil Moisture Saturation</span>
                <span className="font-mono-num font-bold text-[#089DAD]">{demoMoisture}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={demoMoisture}
                onChange={e => setDemoMoisture(Number(e.target.value))}
                aria-label="Demo soil moisture saturation"
                className="w-full accent-[#089DAD]"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1">
                <span>Slope Angle</span>
                <span className="font-mono-num font-bold text-[#EA580C]">{demoSlope}°</span>
              </div>
              <input
                type="range"
                min={5}
                max={60}
                value={demoSlope}
                onChange={e => setDemoSlope(Number(e.target.value))}
                aria-label="Demo slope angle"
                className="w-full accent-[#EA580C]"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#EEF4FA] border border-[#DCE5EF] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#475569]">
            <span>Illustrative simulation only — not an official warning.</span>
            <button
              type="button"
              onClick={onRunSimulation}
              className="font-semibold text-[#2563EB] hover:underline"
            >
              Open Full 10-Factor Simulation Lab →
            </button>
          </div>
        </div>
      </section>

      {/* Scientific Methodology, Data Sources & Limitations */}
      <section id="methodology" className="py-16 px-4 sm:px-6 bg-white border-t border-[#DCE5EF]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-[#F5F8FC] border border-[#DCE5EF] space-y-3">
            <h3 className="text-base font-bold text-[#14243A] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2563EB]" />
              Scientific Methodology &amp; Data Sources
            </h3>
            <ul className="space-y-2 text-xs text-[#475569] leading-relaxed">
              <li><strong>Meteorology (Live):</strong> Real-time Open-Meteo grid forecasts and 7-day precipitation outlooks with TTL caching and stale-data warnings.</li>
              <li><strong>Risk Model (Experimental Heuristic):</strong> Transparent weighted scoring (`terravion-heuristic-v2.0`) separating physical Hazard (80%) and Exposure (20%).</li>
              <li><strong>Geospatial Layers (Demo / Open):</strong> OpenStreetMap, OpenTopoMap, Esri Imagery, and illustrative NER monitoring coordinates.</li>
              <li><strong>Sensor &amp; Satellite Modules (Virtual Lab / Demo):</strong> Explicitly labelled demonstration datasets when physical IoT hardware or Copernicus feeds are unconfigured.</li>
            </ul>
          </div>

          <div className="p-6 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] space-y-3">
            <h3 className="text-base font-bold text-[#92400E] flex items-center gap-2">
              <Info className="w-4 h-4 text-[#D97706]" />
              Research Scope &amp; Safety Limitations
            </h3>
            <ul className="space-y-2 text-xs text-[#78350F] leading-relaxed">
              <li>• TERRAVION AI is an independent personal research and engineering prototype—not an officially certified or government-deployed early warning authority.</li>
              <li>• The heuristic risk score is not a trained ML classifier and does not predict exact landslide occurrence times or calibrated failure probabilities.</li>
              <li>• Alert dissemination, SMS/WhatsApp/siren controls, and road detours run in simulation mode unless authorized external providers are configured.</li>
              <li>• Multilingual emergency phrasing and AI image triage flags always require human expert verification before operational use.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#DCE5EF] bg-[#EEF4FA] py-8 px-4 sm:px-6 text-xs text-[#64748B]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <TerravionLogo size={30} subtitle="Independent Research Prototype" />
          </div>
          <div className="flex flex-wrap items-center gap-5 font-medium">
            <button type="button" onClick={onLaunchDashboard} className="hover:text-[#2563EB]">Command Center</button>
            <button type="button" onClick={onExploreMap} className="hover:text-[#2563EB]">3D &amp; 2D Risk Map</button>
            <button type="button" onClick={onRunSimulation} className="hover:text-[#2563EB]">Simulation Lab</button>
            <button type="button" onClick={onLoginClick} className="hover:text-[#2563EB]">Sign In</button>
          </div>
          <p className="font-mono-num text-[11px]">TERRAVION AI v2.0</p>
        </div>
      </footer>
    </div>
  );
};
