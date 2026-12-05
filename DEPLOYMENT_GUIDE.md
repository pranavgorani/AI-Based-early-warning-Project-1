# TERRAVION AI — Deployment Guide

## 1. Local Development

### Install Dependencies
```bash
npm install
npm --prefix client install
npm --prefix server install
```

### Environment Variables
Root / Server `.env.local` (optional for local demo mode, see `.env.example`):
- `PORT=5000`
- `DEMO_MODE=true` (`false` disables `/api/auth/demo-login`)
- `AUTH_SECRET=<random-hex-secret>` (required for multi-instance production stability)
- `GEMINI_API_KEY=<optional-key>` (grounded deterministic copilot remains active without it)
- `DATABASE_URL=<optional-postgres-url>`
- `MAX_WEATHER_REQUESTS=1000`
- `MAX_GEMINI_REQUESTS=200`
- `MAX_ROUTE_REQUESTS=500`

### Start Servers
```bash
npm --prefix server run dev   # Express API on http://localhost:5000
npm --prefix client run dev   # Vite React Client on http://localhost:3000
```
`client/vite.config.ts` proxies `/api/*` (trailing slash!) to `http://localhost:5000` so frontend SPA routes like `/api-health` resolve directly through Vite.

---

## 2. Vercel Full-Stack Deployment

### Architecture
Vercel builds the static SPA from `client/dist` AND compiles Express as a Vercel Serverless Function via `api/[...path].ts`:
- `api/[...path].ts` imports `createApp()` from `../server/app`.
- Root `vercel.json` defines:
  - `buildCommand`: `cd client && npm install && npm run build`
  - `outputDirectory`: `client/dist`
  - `functions["api/[...path].ts"].includeFiles`: `"server/**"`
  - `rewrites`:
    1. `/api/(.*)` → `/api/[...path]`
    2. `/((?!api/).*)` → `/index.html`

### Required Root Dependencies
Ensure root `package.json` includes runtime dependencies imported by `server/app.ts` (`express`, `cors`, `dotenv`) so Vercel's root Node.js function build bundles `api/[...path].ts` cleanly.

### Vercel Project Settings
1. Root Directory: `.` (repository root).
2. Configure environment variables in Vercel Project Settings (`AUTH_SECRET`, `DEMO_MODE`, and optional `GEMINI_API_KEY`).
3. Verify post-deploy:
   - `GET /api/health` returns JSON (`Content-Type: application/json`, `status: "OK"`), not HTML.
   - `/dashboard`, `/map`, `/api-health` render the SPA without 404s.
