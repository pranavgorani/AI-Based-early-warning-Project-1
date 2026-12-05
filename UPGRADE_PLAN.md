# TERRAVION AI — UPGRADE_PLAN.md

**Version:** 2.0 Upgrade Plan  
**Repository:** `https://github.com/pranavgorani/AI-Based-early-warning-Project-1`  
**Previous Name:** NER-WATCH AI  
**New Name:** TERRAVION AI — *Predict Earlier. Protect Better.*  
**Category:** Independent Research Prototype — Geospatial AI & Disaster Intelligence Platform (North Eastern Region Focus)

---

## 1. Phase Zero Audit Summary

### 1.1 Baseline Build & Runtime Metrics (Observed)
- **Git Status:** Clean working tree on `main`, synced with `origin/main`.
- **Client Lint (`oxlint`):** 0 errors, 194 warnings (unused imports/variables, React Compiler purity warnings).
- **Client Build (`tsc -b && vite build`):** Passed in 4.89s, single monolith chunk `dist/assets/index-BGZOZHJc.js` (`1,227.09 kB` / `328.14 kB` gzip) — no route or 3D code splitting.
- **Server Build (`tsc`):** Passed (`strict: false` in `server/tsconfig.json`).
- **Live Vercel Deployment (`https://ai-based-early-warning-project-1.vercel.app/api/health`):** Returns HTTP 200 `text/html` (`index.html`) instead of JSON. Root `vercel.json` rewrites `/(.*)` to `/index.html` and never exposes the Express backend.

### 1.2 Critical Bugs, Security Vulnerabilities & Integrity Gaps Found
1. **Critical Authentication Bypass (`server/index.ts` & `client/src/services/api.ts`):**
   - `POST /api/auth/login` creates a `fallbackUser` and returns a valid-looking `mock-jwt-token` for **any** unknown email or wrong password (verified in Playwright with `hacker@evil.com` / `wrongpassword123` → redirected to `/dashboard` as `Super Admin`).
   - `client/src/services/api.ts` catches network errors or non-OK responses and fabricates a local session token instead of surfacing authentication failures.
   - `AuthContext.tsx` exposes `switchRole(role)` allowing arbitrary client-side privilege escalation to `Super Admin`.
2. **Missing Server-Side Authorization & Password Hashing:**
   - All mutation endpoints (`/api/sensors`, `/api/incidents/:id`, `/api/alerts`, `/api/roads/:id`, `/api/emergency-teams/:id`, `/api/risk/thresholds`, `/api/admin/*`) lack token verification and RBAC enforcement.
   - Seed passwords are stored in plaintext in `server/data/seedData.ts`.
3. **Vite Proxy Route Collision (`/api-health`):**
   - `client/vite.config.ts` proxies `'/api'` to `http://localhost:5000`, causing browser navigation to `/api-health` to hit Express and return `404 Not Found`.
4. **Broken Map Basemap & Mobile Layout Overflow:**
   - Default CartoDB Dark basemap tiles render `"API KEY REQUIRED"` watermarks across the map viewport.
   - Mobile viewport (`390x844`) exhibits `437px` horizontal overflow across `/dashboard`, `/live-map`, and `/incident-report` because the sidebar remains persistently rendered inline on mobile.
5. **Scientific & AI Misrepresentations:**
   - `server/services/riskPredictionService.ts` labels manual `if/else` thresholds as `Random Forest` and `XGBoost`, fabricates `confidence` (`91–97%`), and fabricates failure probabilities.
   - `AIPredictionsPage.tsx` displays fabricated `Model Precision (AUC): 0.962` and `1,248` scans; `CommandCenter.tsx` multiplies `sensors.length * 150` and hardcodes `84%` and `94.2%`; `ExplainabilityModal.tsx` hardcodes `CONFIDENCE 94.2%` and `Next 3–6 Hours`.
   - `App.tsx` mutates sensor values randomly every 4s and labels them live telemetry.
   - `AICopilotModal.tsx` (`geminiService.askDisasterCopilot`) ignores the user's question and always calls `/api/ai/explain-risk` with generic parameters.
   - `IncidentReportingPage.tsx` preloads an Unsplash stock photo as citizen-submitted evidence.
   - `routesService.ts` returns a hardcoded Guwahati→Tawang detour regardless of origin/destination.
6. **Design & Branding Gaps:**
   - Hardcoded dark theme (`#071324`, `#0B192C`, `html.dark`) across all pages instead of the scientific light theme (`#F5F8FC`).
   - Old `NER-WATCH AI` branding and implied `Government of India / MDoNER` official header instead of independent research prototype framing for `TERRAVION AI`.

---

## 2. Prioritized Upgrade Plan & Acceptance Criteria

### Phase 1: Rebranding, Design System & Layout Repair (P0)
- **Tasks:**
  - Create original minimal geometric SVG logo (`TerravionLogo.tsx`) combining mountain peaks, contour lines, shield geometry, signal waves, and AI node symbolism, plus updated `favicon.svg` and `manifest.webmanifest`.
  - Rebrand all UI copy, page titles, metadata, Open Graph tags, exported report filenames/headers, package names, and add automatic `localStorage` migration from `nerwatch_*` to `terravion_*` keys.
  - Replace hardcoded dark theme with TERRAVION AI Light Theme tokens (`#F5F8FC` background, `#FFFFFF` primary surface, `#EEF4FA` secondary surface, `#14243A` text, `#64748B` secondary text, `#2563EB` primary blue, `#089DAD` AI teal, `#DCE5EF` border, semantic risk colors).
  - Load `Space Grotesk`, `Inter`, and `JetBrains Mono` fonts cleanly.
  - Refactor `Navbar`, `Sidebar` (responsive mobile slide-over drawer + desktop collapsible sidebar), `KPICard`, `RiskBadge`, and all 17+ pages/modals to the light scientific theme with zero horizontal overflow at `390px`, `768px`, `1440px`, and `1920px`.
  - Fix `vite.config.ts` proxy (`'/api/'`) so `/api-health` never collides with `/api/*`.
- **Acceptance Criteria:** Zero `NER-WATCH` branding remaining in user-facing UI; default light theme across all routes; zero mobile horizontal overflow; `/api-health` loads cleanly.

### Phase 2: Security, Authentication & Persistence Architecture (P0)
- **Tasks:**
  - Implement HMAC-SHA256 signed session tokens (using Node `crypto` with secret from env or ephemeral dev secret), `scrypt` password hashing with per-user salts, and strict credential verification in `server/index.ts`.
  - Remove `fallbackUser` auto-login on failed auth; return HTTP `401 Unauthorized` on invalid credentials.
  - Separate isolated Demo Sandbox login (`POST /api/auth/demo-login` or explicit sandbox accounts) from production authentication; disable client-side `switchRole` escalation for non-demo sessions and verify roles server-side via auth middleware on protected endpoints.
  - Add input validation, payload size/type checks for image uploads, HTML/string sanitization, and per-IP rate limiting on auth & AI endpoints.
  - Implement explicit Application Data Mode (`LIVE` | `DEMO` | `OFFLINE`) with clear indicators, timestamps, and an IndexedDB-backed offline queue (`client/src/utils/offlineQueue.ts`) with sync states, retry, and duplicate prevention.
  - Repair `client/src/services/api.ts` so auth errors throw and surface to the UI instead of silently succeeding.
- **Acceptance Criteria:** Invalid login returns 401 and displays an error; protected endpoints return 401/403 when unauthenticated or under-privileged; automated auth/RBAC test suite passes.

### Phase 3: Futuristic 3D Landing Page & 3D Digital Twin (P1)
- **Tasks:**
  - Install `three`, `@types/three`, `@react-three/fiber`, `@react-three/drei` (verified compatible with React 19 or using clean Three.js + React wrapper if peer deps require).
  - Redesign `LandingPage.tsx` with an interactive 3D procedural Himalayan/NER mountain terrain hero (contour lines, animated scan ring, glowing sensor beacons, subtle rainfall particles, floating scientific telemetry labels, parallax/orbit controls, WebGL + `prefers-reduced-motion` static SVG/canvas fallback, paused rendering when off-screen).
  - Add all required landing sections: Hero (`TERRAVION AI — Predict Earlier. Protect Better.`), Capabilities, 3D Digital Twin Preview, AI Prediction Workflow, North Eastern Region Coverage, Weather & Sensor Intelligence, Explainable Risk Analysis, Emergency Coordination, Scientific Methodology, Interactive Research Demo, Data Sources & Limitations.
  - Upgrade `LeafletMap.tsx` & `RiskMap.tsx` with working light/topo/satellite basemaps (no API-key watermarked Carto tiles!) and build a dedicated **TERRAVION 3D Digital Twin** view (`Terrain3DViewer.tsx` + 2D/3D toggle on `LiveRiskMapPage.tsx` and preview on `CommandCenter.tsx`) with terrain exaggeration slider, layer visibility, reset camera, fullscreen, time-based risk playback, and clear distinction between illustrative procedural terrain and real/demo geospatial markers.
- **Acceptance Criteria:** 3D hero and 3D Digital Twin render smoothly without WebGL console errors, pause off-screen, and gracefully fall back when reduced-motion or no-WebGL is active.

### Phase 4: Transparent Risk Engine, Explainable AI, Simulation Lab & Context-Aware Copilot (P1)
- **Tasks:**
  - Refactor `server/services/riskPredictionService.ts` into a transparent, deterministic **Experimental Heuristic Geotechnical Risk Model (`terravion-heuristic-v2.0`)** with validated input bounds, correct physical units, missing-data handling (`missingInputs` + `dataReliability`), separate `hazardScore` and `exposureScore`, auditable per-factor point contributions, and explicit `limitations` & `provenance`. Remove fake `Random Forest` / `XGBoost` / `0.962 AUC` / `94.2% confidence` claims.
  - Upgrade `ExplainabilityModal.tsx` with real computed factor contribution bars / waterfall breakdown tied to the actual risk engine, missing input indicators, reliability status, and model limitations (no fake SHAP labels).
  - Upgrade `AIPredictionsPage.tsx` into the **AI What-If Simulation Lab** with rainfall intensity, cumulative rainfall, forecast rainfall, soil moisture, slope angle, elevation, historical incidents, geological vulnerability, sensor anomalies, and satellite deformation sliders; predefined scenarios (Normal, Heavy Monsoon, Saturated Soil, Extreme Rainfall, Sensor Disruption); baseline vs simulated comparison; trend chart; reset & JSON/CSV export; and permanent `"Research Simulation — Not an Official Warning"` banner.
  - Upgrade `AICopilotModal.tsx` and add `POST /api/ai/copilot` on backend so user queries are answered using live authorized application state (locations, sensors, incidents, alerts, roads, weather), with server-side Gemini integration (when configured) and grounded deterministic fallback when unconfigured, rate limiting, timeouts, and strict anti-hallucination guardrails (never invents readings or triggers alerts). Add optional Web Speech API voice input / TTS toggle where supported.
- **Acceptance Criteria:** Risk scores are deterministic and auditable; Copilot accurately answers questions about dashboard districts/rainfall/incidents; Simulation Lab shows live baseline vs simulated deltas.

### Phase 5: Real Weather Integration, Virtual Sensor Lab, Vision Reporting, Emergency Workflows & Multilingual Accessibility (P1)
- **Tasks:**
  - Integrate real **Open-Meteo** live weather & 7-day forecast adapter (`server/services/weatherService.ts`) with unit normalization, 5m/30m caching, source attribution, timestamps, and stale-data warnings; clearly label IMD/Satellite/IoT demo layers as simulated/demonstration adapters when live feeds are absent.
  - Upgrade `CommandCenter.tsx` (Command Center 2.0) with global state/district filter, Command Palette (`Ctrl+K`), source connectivity indicators, data freshness timestamps, real API-derived KPIs (no `sensors.length * 150`!), loading/error/retry states, and 3D map preview.
  - Upgrade `SensorMonitoringPage.tsx` with virtual sensor laboratory controls (labelled explicitly), health diagnostics, battery monitoring, reading history sparkline, configurable anomaly detection, status filtering, and CSV export.
  - Upgrade `IncidentReportingPage.tsx` to remove prefilled stock photos, add real file validation, duplicate detection, user-approved GPS, multimodal AI preliminary feature analysis (always flagged `Requires Expert Verification`), and human review queue integration.
  - Upgrade `AlertsCenterPage.tsx`, `EmergencyResponsePage.tsx`, `RoadConnectivityPage.tsx`, and `BroadcastAlertModal.tsx` with alert draft -> officer approval/rejection -> simulated dispatch workflow, expiration timestamps, duplicate prevention, audit history, and honest `"Route availability unknown"` messaging when live routing cannot be verified.
  - Update `LanguageContext.tsx` to fully support English and Hindi across UI strings and mark Assamese, Bengali, Khasi, Mizo, Manipuri, and Nepali coverage honestly (partial UI + officer-reviewed warning notice).
  - Ensure WCAG 2.2 AA contrast, focus-visible rings, keyboard navigation, aria-labels, and reduced-motion support.
- **Acceptance Criteria:** Open-Meteo real weather data fetches and caches cleanly; no fake random sensor mutations; no stock photos prefilled in citizen reports; all alerts clearly marked as simulation unless provider configured.

### Phase 6: Performance, Vercel Serverless Backend Repair, Testing & Documentation (P0)
- **Tasks:**
  - Implement route-based `React.lazy` + `Suspense` code splitting and Vite chunking for Three.js, Leaflet, and Recharts.
  - Create Vercel-compatible serverless API entrypoint (`api/[...path].ts` or `api/index.ts` importing shared `server/app.ts`) and update root `vercel.json` so `/api/(.*)` routes to the serverless function while SPA routes rewrite to `/index.html`.
  - Add automated backend unit/integration test suite (auth, RBAC, risk engine, weather adapter, routes, copilot) and Playwright multi-viewport QA script (`390px`, `768px`, `1440px`, `1920px`).
  - Update `README.md` and create `ARCHITECTURE.md`, `AI_MODEL_DOCUMENTATION.md`, `DATA_SOURCES.md`, `TEST_REPORT.md`, `DEPLOYMENT_GUIDE.md`, and `CHANGELOG.md`.
- **Acceptance Criteria:** `npm run lint`, `tsc`, `build:client`, `build:server`, unit tests, and Playwright E2E checks all pass; after-upgrade screenshots captured and visually verified; changes committed on `feature/terravion-ai-v2`, pushed, PR created, and Vercel deployment verified.

---

## 3. Execution Status (Updated 2026-12-05)
- **Phases 1–6 Implementation:** Completed on branch `feature/terravion-ai-v2`.
- **Verification:** `9/9` backend security/risk tests passed, `client` lint (`0` errors) and build (`168.92 kB` main chunk) passed, `server` TypeScript build passed, and `37/37` Playwright E2E & multi-viewport (`390px`, `768px`, `1440px`, `1920px`) checks passed with `0` console/page errors. See `TEST_REPORT.md` for details.
