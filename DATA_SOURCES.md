# TERRAVION AI — Data Sources & Provenance

TERRAVION AI separates live external feeds from isolated demonstration datasets across the API, dashboard badges, and diagnostic views.

## 1. Source Inventory

| Dataset / Service | Type | Endpoint(s) | Provenance & Caching |
| :--- | :--- | :--- | :--- |
| **Open-Meteo Weather & Forecast** | **Live External API** | `GET /api/weather/current`, `/hourly`, `/daily` | Live queries to `api.open-meteo.com/v1/forecast` with `5 min` current & `30 min` forecast TTL cache (`weatherService.ts`). Falls back cleanly with warning metadata if offline. |
| **Risk Scoring Engine** | **Deterministic Heuristic** | `POST /api/risk/predict`, `POST /api/predictions` | Server-side calculation (`terravion-heuristic-v2.0`) returning full factor attribution and missing-input lists. |
| **NER Corridor & Road Seed Baseline** | **Demo Seed Dataset** | `GET /api/locations`, `/roads`, `/emergency-teams` | Curated reference coordinates across 8 NER states. Roads include `data_verified: false` flag when live highway sensors are unavailable. |
| **Virtual Sensor Simulation Lab** | **Synthetic Lab Telemetry** | `GET /api/sensors`, `/api/sensors/telemetry`, `POST /api/sensors/telemetry` | Synthetic piezometer, tilt, rain gauge, and vibration telemetry (`is_virtual_lab: true`) for testing threshold alerts without random background mutations. |
| **Satellite Surface Change Adapter** | **Demonstration Dataset** | `GET /api/satellite/changes` | Illustrative Sentinel-style backscatter / NDVI change records labeled as synthetic demonstration data. |
| **Historical Landslide Inventory** | **Reference Examples** | `GET /api/incidents/historical` | Illustrative NER monsoon case records (`HIST-LS-*`) for contextual UI display. |
| **Procedural 3D Terrain Mesh** | **Procedural Relief** | `TerrainHero3D.tsx`, `Terrain3DViewer.tsx` | Procedural elevation surface blended with seed station elevations; explicitly labeled `"Procedural Illustration / Relief"`. |
| **Basemap Tiles** | **Live Open Tile Providers** | Leaflet 2D GIS | OpenStreetMap (`tile.openstreetmap.org`), OpenTopoMap (`tile.opentopomap.org`), and Esri World Imagery (`server.arcgisonline.com`). |

## 2. Mode Indicators
- `LIVE`: Database persistence configured (`DATABASE_URL` present) and live external adapters reachable.
- `DEMO`: In-memory research store active (`DEMO_MODE !== 'false'`), paired with live Open-Meteo weather queries when online.
- `OFFLINE`: Browser offline mode or unreachable backend; field drafts persist in IndexedDB (`terravion_offline_db`) until manual sync.
