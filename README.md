# TERRAVION AI — Predict Earlier. Protect Better.

**Geospatial AI & Disaster Intelligence Platform (Independent Research Prototype)**  
**Regional Focus:** North Eastern Region (NER) of India — Arunachal Pradesh, Assam, Manipur, Meghalaya, Mizoram, Nagaland, Sikkim, and Tripura.

> **Research Prototype Notice:** TERRAVION AI is an independent personal research and engineering project exploring landslide risk visualization, geotechnical heuristics, and situational awareness. It is **not** affiliated with or endorsed by any government authority and should not be used as a sole operational life-safety dispatch system.

---

## Core Capabilities

1. **Interactive 3D Terrain Hero & 3D Digital Twin (`Three.js` / `React Three Fiber`)**
   - Procedural topographic terrain mesh blended with NER corridor elevations, contour overlays, animated scan line, rainfall particle effects, terrain exaggeration slider, layer toggles, and time-horizon playback (`T-24h` to `T+24h`).
   - Built-in WebGL availability detection and `prefers-reduced-motion` static SVG fallback.
2. **9-Layer 2D GIS Command Map (`Leaflet.js`)**
   - Clean open-access **OpenStreetMap**, **OpenTopoMap**, and **Esri World Imagery** basemaps (no watermarked third-party API-key tiles).
   - Toggle between 2D GIS and 3D Digital Twin modes seamlessly.
3. **Transparent Experimental Heuristic Risk Engine (`terravion-heuristic-v2.0`)**
   - Auditable weighted model separating **Physical Hazard Index** (`80%`) and **Exposure & Recurrence Index** (`20%`).
   - Input clamping with units, missing-input tracking (`missingInputs`, `dataReliability`), per-factor attribution breakdown in `ExplainabilityModal`, and zero fabricated ML metrics or occurrence times.
4. **AI What-If Simulation Lab & Grounded Copilot**
   - Interactive 10-parameter hydrological/geotechnical stress simulator with 5 scenario presets and JSON export.
   - Grounded Copilot (`POST /api/ai/copilot`) answering questions directly from active dashboard datasets (with optional Gemini API key or deterministic grounded analyzer).
5. **Live Open-Meteo Weather Adapter + Virtual Sensor Simulation Lab**
   - Live meteorological queries cached via `node` backend (`5m` current / `30m` forecast) paired with an explicitly labeled synthetic Virtual Sensor Lab (never misrepresented as live field hardware).
6. **Hardened Auth, RBAC, Offline IndexedDB Queue & Officer Approval Gate**
   - `scrypt` password hashing, HMAC-SHA256 Bearer tokens, strict `401/403` enforcement, isolated demo sandbox profiles (`DEMO_MODE`), IndexedDB store-and-forward queue (`terravion_offline_db`), and officer approval workflow for simulation alerts.

---

## Real vs. Simulated Capabilities Matrix

| Capability | Classification | Source / Behavior |
| :--- | :--- | :--- |
| Meteorological Observations & Forecasts | **Live External API** | Open-Meteo Forecast API via `/api/weather/*` (cached) |
| Risk Scoring (`terravion-heuristic-v2.0`) | **Deterministic Heuristic** | Weighted mathematical scoring; no trained ML claims |
| Copilot Explanations | **Grounded Analyzer / Optional Gemini** | Grounded in active locations, sensors, weather, incidents |
| IoT Piezometer / Tilt / Rain Gauges | **Simulated Lab** | Virtual Sensor Lab (`is_virtual_lab: true`), manually testable |
| 3D Elevation Relief Mesh | **Procedural + Seed Anchors** | Illustrative elevation relief anchored to corridor elevations |
| Satellite Surface Change & Historical Archive | **Demo Baseline Dataset** | Illustrative NER case examples for UI/UX workflows |
| Alert Dispatch & Emergency Routing | **Simulation / Advisory Only** | Officer-reviewed workflow; `"Route availability unknown"` fallback |

---

## Quick Start (Local Development)

### Prerequisites
- Node.js `v18+` (verified on `v26.8.1`) and `npm`

### 1. Install Dependencies
```bash
npm install
npm --prefix client install
npm --prefix server install
```

### 2. Configure Environment (Optional)
Copy `.env.example` and `client/.env.example` if overriding defaults:
- `DEMO_MODE=true` (enables isolated sandbox profiles on `/login`)
- `GEMINI_API_KEY` (optional; deterministic grounded copilot runs without it)
- `AUTH_SECRET` (required in strict production mode when `DEMO_MODE=false`)

### 3. Start Backend & Frontend
```bash
# Terminal 1 — Express API Server (port 5000)
npm --prefix server run dev

# Terminal 2 — Vite React Client (port 3000)
npm --prefix client run dev
```

### 4. Verify Build & Security Suite
```bash
npm --prefix client run lint
npm --prefix client run build
npm --prefix server run build
node server/tests/security-and-risk.test.mjs
```

---

## Documentation Index

- [ARCHITECTURE.md](ARCHITECTURE.md) — Frontend, Backend, Vercel Serverless, and Offline Queue design
- [AI_MODEL_DOCUMENTATION.md](AI_MODEL_DOCUMENTATION.md) — `terravion-heuristic-v2.0` equations, bounds, and limitations
- [DATA_SOURCES.md](DATA_SOURCES.md) — Live vs. simulated dataset provenance and caching policy
- [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) — Local & Vercel deployment configuration (`api/[...path].ts` + `vercel.json`)
- [TEST_REPORT.md](TEST_REPORT.md) — Verified backend unit tests, build metrics, and multi-viewport Playwright QA results
- [CHANGELOG.md](CHANGELOG.md) — Complete TERRAVION AI v2.0 upgrade log
