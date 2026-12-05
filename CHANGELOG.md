# Changelog — TERRAVION AI v2.0

## [2.0.0] — Complete Upgrade from NER-WATCH AI to TERRAVION AI

### Rebranding & Scientific Framing
- Rebranded platform to **TERRAVION AI** (*"Predict Earlier. Protect Better."*) as an independent geospatial research prototype covering India's 8 North Eastern States.
- Created original minimal geometric SVG emblem (`TerravionLogo.tsx`), updated `favicon.svg`, `manifest.webmanifest`, HTML metadata, CSV report filenames (`TERRAVION_AI_Analytics_Report_2026.csv`), and package metadata.
- Implemented automatic non-auth `localStorage` key migration (`nerwatch_*` → `terravion_*` in `storageMigration.ts`).

### Security & Authentication Fixes
- Fixed critical authentication bypass in `server/app.ts` and `client/src/services/api.ts`: removed `fallbackUser` auto-login and now strictly enforce HTTP `401` on invalid credentials.
- Implemented `scrypt` salted password hashing, HMAC-SHA256 signed tokens (`authService.ts`), per-IP rate limiting, string sanitization, and image upload payload limits.
- Removed client-side `switchRole` privilege escalation and isolated Demo Sandbox login (`POST /api/auth/demo-login`, disabled when `DEMO_MODE=false`).
- Protected admin, triage, alert approval, road status, team dispatch, and threshold endpoints with server-side RBAC middleware (`requireAuth`, `requireRole`).

### Design System, Landing 3D & Digital Twin
- Replaced hardcoded dark UI across all 18+ pages and modals with the TERRAVION AI Scientific Light Theme (`#F5F8FC`, `#FFFFFF`, `#EEF4FA`, `#14243A`, `#2563EB`, `#089DAD`) and `Space Grotesk` / `Inter` / `JetBrains Mono` typography.
- Built 3D procedural mountain terrain hero (`TerrainHero3D.tsx`) with contour wireframe, scan plane, rainfall particles, WebGL/reduced-motion static fallback, and off-screen pause.
- Built **TERRAVION 3D Digital Twin** (`Terrain3DViewer.tsx`) with 2D/3D mode toggle (`RiskMap.tsx`), terrain exaggeration control, layer toggles, reset camera, fullscreen, and horizon playback (`T-24h` to `T+24h`).
- Replaced watermarked Carto dark basemaps in `LeafletMap.tsx` with OpenStreetMap, OpenTopoMap, and Esri World Imagery.
- Eliminated `437px` mobile horizontal overflow via slide-over mobile drawer (`Sidebar.tsx`) and responsive mobile navbar.

### Transparent AI, Simulation Lab, Weather & Workflows
- Refactored `riskPredictionService.ts` into `terravion-heuristic-v2.0` with input validation, missing-input reliability tracking, separate hazard/exposure indices, and honest limitations (removed fake ML AUC/Random Forest/XGBoost claims).
- Added grounded `POST /api/ai/copilot` assistant and upgraded `ExplainabilityModal.tsx` and `AIPredictionsPage.tsx` (10-parameter What-If Simulation Lab).
- Integrated live Open-Meteo weather fetching + TTL caching (`weatherService.ts`) and removed random 4-second client sensor mutations.
- Removed prefilled Unsplash stock photos from `IncidentReportingPage.tsx`; wired IndexedDB `offlineQueue.ts` to `OfflineSyncPage.tsx`; added officer approval workflow (`AlertsCenterPage.tsx`) and honest `"Route availability unknown"` fallbacks (`routesService.ts`).

### Performance, Routing & Vercel Serverless Repair
- Added `api/[...path].ts` and updated `vercel.json` + `client/vercel.json` so `/api/*` executes Express serverless handlers instead of returning SPA HTML.
- Fixed `/api-health` Vite proxy collision (`'/api/'` in `client/vite.config.ts`) and added route-based code splitting (`1,227.09 kB` → `168.92 kB` main bundle).
- Fixed sidebar-to-router canonical key alignment in `App.tsx` and `AICopilotModal` Escape handling.
