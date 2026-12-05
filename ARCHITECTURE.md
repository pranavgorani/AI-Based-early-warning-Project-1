# TERRAVION AI — System Architecture

## 1. Overview
TERRAVION AI uses a decoupled TypeScript full-stack architecture optimized for both local development (Vite proxy → Express) and Vercel serverless deployment (`api/[...path].ts` + static Vite `client/dist`).

```text
Browser Client (React 19 + TypeScript + Tailwind + R3F + Leaflet + IndexedDB)
        │
        ├──► /api/* (Vite Dev Proxy / Vercel Rewrite → api/[...path].ts)
        │         │
        │         ▼
        │    Express App (server/app.ts)
        │      ├── authService (scrypt + HMAC-SHA256 + RBAC + Rate Limit)
        │      ├── riskPredictionService (terravion-heuristic-v2.0)
        │      ├── weatherService (Open-Meteo Live Adapter + TTL Cache)
        │      ├── geminiService (Grounded Copilot + Optional Gemini)
        │      ├── iotService / routesService / satelliteService
        │      └── healthCostService (Quotas & Adapter Telemetry)
        │
        └──► Browser IndexedDB (terravion_offline_db)
               └── Non-sensitive offline incident drafts + manual sync/retry
```

## 2. Frontend Architecture (`client/`)
- **Entry & Routing (`client/src/App.tsx`):**
  - Canonical page routing supporting both clean URLs (`/`, `/dashboard`, `/map`, `/predictions`, `/api-health`, etc.) and internal alias normalization (`map` / `live-map`).
  - Route-based `React.lazy` + `Suspense` splitting with manual Rollup/Vite vendor chunks (`react-vendor`, `three-vendor`, `leaflet-vendor`, `charts-vendor`), shrinking initial entry JS from `1,227.09 kB` down to `168.92 kB` (`46.03 kB` gzip).
  - Top-level `AppErrorBoundary` for graceful UI recovery.
- **Design System (`client/src/index.css` & `ThemeContext.tsx`):**
  - Default Light Theme (`#F5F8FC` canvas, `#FFFFFF` card surfaces, `#EEF4FA` secondary, `#14243A` text, `#64748B` muted text, `#2563EB` primary blue, `#089DAD` AI teal, `#DCE5EF` borders).
  - Typography: `Space Grotesk` headings, `Inter` body, `JetBrains Mono` numerical telemetry.
- **3D & 2D Geospatial Layers:**
  - `TerrainHero3D.tsx`: Procedural relief mesh, wireframe contour grid, animated scan plane, sensor beacons, rainfall particles, WebGL/reduced-motion static fallback, and `IntersectionObserver` off-screen pause.
  - `Terrain3DViewer.tsx`: Interactive 3D Digital Twin with exaggeration slider (`0.6x–2.4x`), layer toggles, reset camera, fullscreen, and horizon playback (`T-24h` to `T+24h`). Note: Uses pure WebGL geometry + React overlay controls rather than `@react-three/drei` `<Html>` portals to avoid React 19 nested-root unmount collisions.
  - `LeafletMap.tsx`: 9-layer 2D GIS map with OpenStreetMap, OpenTopoMap, and Esri World Imagery basemaps.

## 3. Backend & Serverless API (`server/` + `api/[...path].ts`)
- **`server/app.ts`:** Exports `createApp()` returning the configured Express instance without binding a TCP port directly.
- **`server/index.ts`:** Local Node entrypoint calling `createApp().listen(PORT)`.
- **`api/[...path].ts`:** Vercel Serverless Function entrypoint importing `createApp()`.
- **`vercel.json`:** Rewrites `/api/(.*)` to `/api/[...path]` (with `includeFiles: "server/**"`) and `/((?!api/).*)` to `/index.html`, ensuring `/api/*` endpoints return JSON instead of SPA HTML.

## 4. Security & Storage Boundaries
- **Authentication:** `scrypt` salted hashes (`salt:hash`) + HMAC-SHA256 signed tokens with 12-hour TTL (`AUTH_EXP_SECONDS`). Invalid credentials return HTTP `401`.
- **RBAC:** `requireAuth` and `requireRole(...)` protect user directories, threshold updates, incident triage updates, alert drafting/approval, road status edits, team dispatch, and virtual sensor creation.
- **Demo Sandbox Isolation:** `POST /api/auth/demo-login` is enabled only when `DEMO_MODE !== 'false'` and issues explicitly marked `isDemoSession: true` tokens. Client-side role switching (`switchRole`) has been removed.
- **Local Storage & Migration:** `storageMigration.ts` migrates safe non-auth `nerwatch_*` preferences to `terravion_*` while intentionally dropping legacy unverified session keys. Offline drafts use `terravion_offline_db` (IndexedDB).
