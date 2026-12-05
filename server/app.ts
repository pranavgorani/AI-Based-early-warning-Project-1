import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config({ path: path.resolve(__dirname, '../.env.local') });
dotenv.config({ path: path.resolve(__dirname, '.env.local') });
dotenv.config();

import { initialUsers, initialLocations, initialSensors, initialIncidents, initialAlerts, initialRoads, initialEmergencyTeams, initialPredictions, DEMO_ACCOUNTS } from './data/seedData';
import { Incident, SensorData, Alert, RiskPrediction, LandslideIncident } from './types';
import { weatherService } from './services/weatherService';
import { geminiService } from './services/geminiService';
import { riskPredictionService } from './services/riskPredictionService';
import { routesService } from './services/routesService';
import { iotService } from './services/iotService';
import { satelliteService } from './services/satelliteService';
import { healthCostService } from './services/healthCostService';
import {
  AuthenticatedRequest,
  hashPassword,
  verifyPassword,
  signToken,
  requireAuth,
  requireRole,
  rateLimit,
  sanitizeText,
  validateImagePayload,
  isProductionAuthConfigured
} from './services/authService';

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '8mb' }));

  // Isolated in-memory demo/research store (for persistent production, wire PostgreSQL via DATABASE_URL)
  const users = [...initialUsers];
  const locations = [...initialLocations];
  const sensors: SensorData[] = initialSensors.map(s => ({ ...s, is_virtual_lab: true }));
  const incidents: Incident[] = [...initialIncidents];
  const alerts: Alert[] = initialAlerts.map(a => ({
    ...a,
    is_simulation: true,
    expires_at: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
    audit_log: [{ action: 'Initialized', actor: 'Research Seed', timestamp: a.created_at }]
  }));
  const roads = initialRoads.map(r => ({ ...r, data_verified: false }));
  const emergencyTeams = [...initialEmergencyTeams];
  const predictions: RiskPrediction[] = [...initialPredictions];

  const historicalLandslides: LandslideIncident[] = [
    {
      id: 'HIST-LS-2022-01',
      location: 'Dima Hasao Rail Corridor Km 54',
      latitude: 25.17,
      longitude: 93.02,
      date: '2022-05-15',
      severity: 'Critical',
      cause: 'Continuous 48h extreme monsoon downpour causing rapid debris torrent',
      rainfall: 342.0,
      damage: 'Railway embankment washout and bridge approach damage documented in public reports',
      source: 'GSI Landslide Inventory',
      verified: true,
      images: [],
      createdAt: '2022-05-16T10:00:00Z'
    },
    {
      id: 'HIST-LS-2023-02',
      location: 'Cherrapunji South Escarpment',
      latitude: 25.27,
      longitude: 91.73,
      date: '2023-06-18',
      severity: 'High',
      cause: 'Karst limestone undercutting and elevated pore-water pressure',
      rainfall: 412.5,
      damage: 'Structural road cracking along SH-5 corridor',
      source: 'NDMA Historical Archive',
      verified: true,
      images: [],
      createdAt: '2023-06-19T08:30:00Z'
    },
    {
      id: 'HIST-LS-2024-03',
      location: 'Gangtok 9th Mile National Highway',
      latitude: 27.33,
      longitude: 88.61,
      date: '2024-07-09',
      severity: 'High',
      cause: 'Steep hill cut failure triggered by cloudburst spell',
      rainfall: 184.2,
      damage: 'NH-10 corridor disruption and slope debris accumulation',
      source: 'State SEOC Record',
      verified: true,
      images: [],
      createdAt: '2024-07-10T14:15:00Z'
    }
  ];

  // 1. Health & Mode Check
  app.get('/api/health', (_req: Request, res: Response) => {
    const demoMode = process.env.DEMO_MODE !== 'false';
    const hasDatabase = Boolean(process.env.DATABASE_URL);
    res.json({
      status: 'OK',
      state: 'online',
      service: 'TERRAVION AI Core API',
      tagline: 'Predict Earlier. Protect Better.',
      projectType: 'Independent Research Prototype',
      version: '2.0.0',
      dataMode: hasDatabase ? 'LIVE' : 'DEMO',
      demoMode,
      databaseConfigured: hasDatabase,
      productionAuthConfigured: isProductionAuthConfigured(),
      active_risk_zones: locations.filter(l => l.risk_score >= 51).length,
      total_sensors: sensors.length,
      timestamp: new Date().toISOString()
    });
  });

  // 2. Authentication & RBAC APIs
  app.post('/api/auth/login', rateLimit(20, 60_000), (req: Request, res: Response) => {
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = users.find(u => u.email.toLowerCase() === email);
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password. Authentication denied.' });
      return;
    }

    const { password: _p, passwordHash: _ph, ...safeUser } = user;
    const token = signToken(safeUser, Boolean(user.isDemoAccount));
    res.json({
      token,
      user: safeUser,
      isDemoSession: Boolean(user.isDemoAccount)
    });
  });

  app.post('/api/auth/demo-login', rateLimit(30, 60_000), (req: Request, res: Response) => {
    if (process.env.DEMO_MODE === 'false') {
      res.status(403).json({ error: 'Demo sandbox login is disabled in production mode.' });
      return;
    }
    const profileId = sanitizeText(req.body?.profileId, 60);
    const demoUser = users.find(u => u.isDemoAccount && (u.id === profileId || u.role === profileId));
    if (!demoUser) {
      res.status(404).json({
        error: 'Demo profile not found.',
        availableProfiles: DEMO_ACCOUNTS.map(a => ({ id: a.id, role: a.role, email: a.email }))
      });
      return;
    }
    const { password: _p, passwordHash: _ph, ...safeUser } = demoUser;
    const token = signToken(safeUser, true);
    res.json({
      token,
      user: safeUser,
      isDemoSession: true
    });
  });

  app.post('/api/auth/register', rateLimit(10, 60_000), (req: Request, res: Response) => {
    const name = sanitizeText(req.body?.name, 100);
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const district = sanitizeText(req.body?.district, 80) || 'Kamrup';
    const state = sanitizeText(req.body?.state, 80) || 'Assam';

    if (!name || !email || !email.includes('@')) {
      res.status(400).json({ error: 'Valid name and email address are required.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }
    if (users.some(u => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const newUser = {
      id: `usr-${Date.now()}`,
      name,
      email,
      passwordHash: hashPassword(password),
      role: 'Citizen' as const, // Never trust client-provided role on self-registration
      district,
      state,
      designation: 'Registered Community Observer',
      isDemoAccount: false,
      created_at: new Date().toISOString()
    };

    users.push(newUser);
    const { passwordHash: _ph, ...safeUser } = newUser;
    const token = signToken(safeUser, false);
    res.status(201).json({ token, user: safeUser, isDemoSession: false });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.authUser });
  });

  app.get(
    '/api/users',
    requireRole(['Super Admin', 'District Administration']),
    (_req: AuthenticatedRequest, res: Response) => {
      res.json(
        users.map(({ password: _p, passwordHash: _ph, ...safe }) => safe)
      );
    }
  );

  // 3. Locations & GIS APIs
  app.get('/api/locations', (req: Request, res: Response) => {
    const { state, district, risk_level } = req.query;
    let filtered = [...locations];
    if (state && state !== 'All States') {
      filtered = filtered.filter(l => l.state.toLowerCase() === String(state).toLowerCase());
    }
    if (district && district !== 'All Districts') {
      filtered = filtered.filter(l => l.district.toLowerCase() === String(district).toLowerCase());
    }
    if (risk_level && risk_level !== 'All') {
      filtered = filtered.filter(l => l.risk_level === risk_level);
    }
    res.json(filtered);
  });

  app.get('/api/locations/:id', (req: Request, res: Response) => {
    const location = locations.find(l => l.id === req.params.id);
    if (!location) {
      res.status(404).json({ error: 'Location not found' });
      return;
    }
    res.json(location);
  });

  // 4. Sensors APIs
  app.get('/api/sensors', (req: Request, res: Response) => {
    const { type, status, state } = req.query;
    let result = [...sensors];
    if (type && type !== 'All') result = result.filter(s => s.sensor_type === type);
    if (status && status !== 'All') result = result.filter(s => s.status === status);
    if (state && state !== 'All') result = result.filter(s => s.state === state);
    res.json(result);
  });

  app.post(
    '/api/sensors',
    requireRole(['Super Admin', 'District Administration', 'Field Official']),
    (req: AuthenticatedRequest, res: Response) => {
      const reading = Number(req.body?.current_reading ?? 45);
      const threshold = Number(req.body?.alert_threshold ?? 75);
      if (!Number.isFinite(reading) || !Number.isFinite(threshold)) {
        res.status(400).json({ error: 'Numeric reading and alert_threshold are required.' });
        return;
      }

      const newSensor: SensorData = {
        id: `VLAB-${Date.now().toString().slice(-4)}`,
        sensor_type: req.body?.sensor_type || 'Soil Moisture Sensor',
        location_id: sanitizeText(req.body?.location_id, 60) || 'loc-1',
        location_name: sanitizeText(req.body?.location_name, 120) || 'Virtual Lab Sector',
        district: sanitizeText(req.body?.district, 80) || 'Kamrup',
        state: sanitizeText(req.body?.state, 80) || 'Assam',
        latitude: Number(req.body?.latitude) || 26.2,
        longitude: Number(req.body?.longitude) || 92.9,
        status: reading >= threshold ? 'Warning' : 'Online',
        battery_level: 100,
        current_reading: reading,
        unit: sanitizeText(req.body?.unit, 16) || '%',
        alert_threshold: threshold,
        last_updated: 'Just now',
        last_seen_iso: new Date().toISOString(),
        is_virtual_lab: true
      };
      sensors.unshift(newSensor);
      res.status(201).json(newSensor);
    }
  );

  app.put(
    '/api/sensors/:id',
    requireRole(['Super Admin', 'District Administration', 'Field Official']),
    (req: AuthenticatedRequest, res: Response) => {
      const index = sensors.findIndex(s => s.id === req.params.id);
      if (index === -1) {
        res.status(404).json({ error: 'Sensor not found' });
        return;
      }
      const nextThreshold =
        req.body?.alert_threshold !== undefined ? Number(req.body.alert_threshold) : sensors[index].alert_threshold;
      const nextReading =
        req.body?.current_reading !== undefined ? Number(req.body.current_reading) : sensors[index].current_reading;
      const nextStatus =
        req.body?.status ||
        (sensors[index].status === 'Offline' ? 'Offline' : nextReading >= nextThreshold ? 'Warning' : 'Online');

      sensors[index] = {
        ...sensors[index],
        alert_threshold: Number.isFinite(nextThreshold) ? nextThreshold : sensors[index].alert_threshold,
        current_reading: Number.isFinite(nextReading) ? nextReading : sensors[index].current_reading,
        status: nextStatus,
        last_updated: 'Just now',
        last_seen_iso: new Date().toISOString()
      };
      res.json(sensors[index]);
    }
  );

  // 5. Predictions & Transparent Experimental Heuristic Risk Engine
  app.get('/api/predictions', (_req: Request, res: Response) => {
    res.json(predictions);
  });

  app.post('/api/predictions', (req: Request, res: Response) => {
    const {
      location_id,
      location_name,
      district,
      state,
      rainfall_intensity,
      cumulative_rainfall_24h,
      forecast_rainfall_24h,
      soil_moisture,
      slope_angle,
      elevation,
      historical_incidents,
      geological_risk,
      satellite_change,
      sensor_anomalies
    } = req.body || {};

    const result = riskPredictionService.predict({
      rainfallIntensity: rainfall_intensity !== undefined ? Number(rainfall_intensity) : undefined,
      cumulativeRainfall: cumulative_rainfall_24h !== undefined ? Number(cumulative_rainfall_24h) : undefined,
      forecastRainfall: forecast_rainfall_24h !== undefined ? Number(forecast_rainfall_24h) : undefined,
      soilMoisture: soil_moisture !== undefined ? Number(soil_moisture) : undefined,
      slope: slope_angle !== undefined ? Number(slope_angle) : undefined,
      elevation: elevation !== undefined ? Number(elevation) : undefined,
      historicalIncidents: historical_incidents !== undefined ? Number(historical_incidents) : undefined,
      geologicalRisk: geological_risk !== undefined ? Number(geological_risk) : undefined,
      satelliteChange: satellite_change !== undefined ? Number(satellite_change) : undefined,
      sensorAnomalies: sensor_anomalies !== undefined ? Number(sensor_anomalies) : undefined
    });

    const categoryMap: Record<typeof result.riskLevel, RiskPrediction['risk_category']> = {
      LOW: 'Low Risk',
      MODERATE: 'Moderate Risk',
      HIGH: 'High Risk',
      CRITICAL: 'Critical Risk'
    };

    const newPrediction: RiskPrediction = {
      id: `prd-${Date.now()}`,
      location_id: sanitizeText(location_id, 60) || `loc-sim-${Date.now()}`,
      location_name: sanitizeText(location_name, 120) || `${sanitizeText(district, 60) || 'Hill Ridge'}, ${sanitizeText(state, 60) || 'NER'}`,
      district: sanitizeText(district, 80) || 'Research Sector',
      state: sanitizeText(state, 80) || 'Assam',
      risk_score: result.riskScore,
      risk_category: categoryMap[result.riskLevel],
      hazard_score: result.hazardScore,
      exposure_score: result.exposureScore,
      model_version: result.modelVersion,
      data_reliability: result.dataReliability,
      missing_inputs: result.missingInputs,
      rainfall_intensity: Number(rainfall_intensity ?? 12),
      cumulative_rainfall_24h: Number(cumulative_rainfall_24h ?? 45),
      soil_moisture: Number(soil_moisture ?? 55),
      slope_angle: Number(slope_angle ?? 28),
      elevation: Number(elevation ?? 1000),
      contributing_factors: result.contributingFactors,
      recommended_action: result.recommendedAction,
      time_window: result.advisoryHorizon,
      created_at: result.timestamp
    };

    predictions.unshift(newPrediction);
    res.status(201).json({ ...newPrediction, engineResult: result });
  });

  app.post('/api/risk/predict', (req: Request, res: Response) => {
    const result = riskPredictionService.predict(req.body || {});
    res.json(result);
  });

  app.get('/api/risk/thresholds', (_req: Request, res: Response) => {
    res.json(riskPredictionService.getThresholds());
  });

  app.put(
    '/api/risk/thresholds',
    requireRole(['Super Admin']),
    (req: AuthenticatedRequest, res: Response) => {
      const updated = riskPredictionService.updateThresholds(req.body || {});
      res.json(updated);
    }
  );

  // 6. Incidents APIs (No fake stock photos; duplicate detection & human review queue)
  app.get('/api/incidents', (req: Request, res: Response) => {
    const { status, severity, district, state } = req.query;
    let list = [...incidents];
    if (status && status !== 'All') list = list.filter(i => i.status === status);
    if (severity && severity !== 'All') list = list.filter(i => i.severity === severity);
    if (district && district !== 'All') list = list.filter(i => i.district.toLowerCase() === String(district).toLowerCase());
    if (state && state !== 'All') list = list.filter(i => i.state.toLowerCase() === String(state).toLowerCase());
    res.json(list);
  });

  app.post('/api/incidents', rateLimit(20, 60_000), (req: Request, res: Response) => {
    const title = sanitizeText(req.body?.title, 160);
    const location = sanitizeText(req.body?.location, 160);
    const district = sanitizeText(req.body?.district, 80) || 'Tawang';
    const state = sanitizeText(req.body?.state, 80) || 'Arunachal Pradesh';
    const description = sanitizeText(req.body?.description, 1500);
    const lat = Number(req.body?.latitude ?? 27.58);
    const lng = Number(req.body?.longitude ?? 91.86);

    if (!location || description.length < 10) {
      res.status(400).json({ error: 'Location and a detailed description (minimum 10 characters) are required.' });
      return;
    }

    const rawImages = Array.isArray(req.body?.images) ? req.body.images : [];
    const validatedImages: string[] = [];
    for (const img of rawImages.slice(0, 3)) {
      if (typeof img === 'string' && img.startsWith('data:image/')) {
        const check = validateImagePayload(img);
        if (!check.valid) {
          res.status(400).json({ error: check.reason });
          return;
        }
        validatedImages.push(img);
      }
    }

    // Duplicate detection within ~2 km & 2 hours
    const twoHoursAgo = Date.now() - 2 * 3600 * 1000;
    const duplicate = incidents.find(existing => {
      const dist = Math.hypot(existing.latitude - lat, existing.longitude - lng);
      const createdMs = new Date(existing.created_at).getTime();
      return dist < 0.02 && createdMs > twoHoursAgo && existing.issue_type === (req.body?.issue_type || 'Landslide');
    });

    const newIncident: Incident = {
      id: `TVN-INC-2026-${Math.floor(10000 + Math.random() * 90000)}`,
      title: title || `${sanitizeText(req.body?.issue_type, 60) || 'Slope Hazard'} at ${location}`,
      location,
      district,
      state,
      latitude: Number.isFinite(lat) ? lat : 27.58,
      longitude: Number.isFinite(lng) ? lng : 91.86,
      severity: req.body?.severity || 'Moderate',
      issue_type: req.body?.issue_type || 'Landslide',
      description,
      images: validatedImages, // Never insert stock photos as citizen evidence
      reported_by: sanitizeText(req.body?.reported_by, 80) || 'Community Reporter',
      reporter_role: sanitizeText(req.body?.reporter_role, 50) || 'Citizen',
      status: 'Pending Verification', // Always requires human review
      assigned_officer: 'Unassigned',
      road_status: req.body?.road_status || 'Unknown',
      people_affected: Math.max(0, Number(req.body?.people_affected) || 0),
      requires_expert_verification: true,
      duplicate_warning: duplicate ? `Possible duplicate of ${duplicate.id} (${duplicate.location})` : undefined,
      created_at: new Date().toISOString()
    };

    incidents.unshift(newIncident);

    // Queue an unapproved advisory draft for officer review (never auto-publish)
    if (newIncident.severity === 'Critical' || newIncident.severity === 'High') {
      alerts.unshift({
        id: `ALT-DRAFT-${Date.now().toString().slice(-4)}`,
        title: `[PENDING OFFICER REVIEW] Incident ${newIncident.id}: ${newIncident.title}`,
        message: `Unverified field report at ${newIncident.location} (${newIncident.district}, ${newIncident.state}). Requires authorized officer review prior to any public advisory.`,
        severity: newIncident.severity === 'Critical' ? 'Emergency' : 'Warning',
        alert_type: 'Landslide Risk Alert',
        location: newIncident.location,
        district: newIncident.district,
        state: newIncident.state,
        target_users: 'Reviewing Officer Queue',
        channels: ['Mobile Push'],
        status: 'Pending Review',
        recommended_action: 'Verify field evidence and approve/reject advisory draft.',
        is_simulation: true,
        expires_at: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
        audit_log: [{ action: 'Draft Auto-Queued from Incident', actor: 'Triage Queue', timestamp: new Date().toISOString() }],
        created_at: new Date().toISOString()
      });
    }

    res.status(201).json(newIncident);
  });

  app.put(
    '/api/incidents/:id',
    requireRole(['Super Admin', 'District Administration', 'Disaster Management Officer', 'Field Official']),
    (req: AuthenticatedRequest, res: Response) => {
      const index = incidents.findIndex(i => i.id === req.params.id);
      if (index === -1) {
        res.status(404).json({ error: 'Incident not found' });
        return;
      }
      const { id: _id, created_at: _c, ...safeUpdates } = req.body || {};
      incidents[index] = {
        ...incidents[index],
        ...safeUpdates,
        assigned_officer:
          safeUpdates.assigned_officer !== undefined
            ? sanitizeText(safeUpdates.assigned_officer, 100)
            : incidents[index].assigned_officer
      };
      res.json(incidents[index]);
    }
  );

  // 7. Alerts & Officer Approval Workflow APIs (Simulation-safe)
  app.get('/api/alerts', (req: Request, res: Response) => {
    const { severity, status } = req.query;
    let list = [...alerts];
    if (severity && severity !== 'All') list = list.filter(a => a.severity === severity);
    if (status && status !== 'All') list = list.filter(a => a.status === status);
    res.json(list);
  });

  app.post(
    '/api/alerts',
    requireRole(['Super Admin', 'District Administration', 'Disaster Management Officer']),
    (req: AuthenticatedRequest, res: Response) => {
      const title = sanitizeText(req.body?.title, 180);
      const message = sanitizeText(req.body?.message, 1500);
      const location = sanitizeText(req.body?.location, 120) || 'Regional Zone';

      if (!title || !message) {
        res.status(400).json({ error: 'Alert title and message are required.' });
        return;
      }

      // Duplicate prevention within 15 minutes
      const fifteenMinAgo = Date.now() - 15 * 60_000;
      const dup = alerts.find(
        a =>
          a.title.toLowerCase() === title.toLowerCase() &&
          a.location.toLowerCase() === location.toLowerCase() &&
          new Date(a.created_at).getTime() > fifteenMinAgo &&
          a.status !== 'Rejected'
      );
      if (dup && !req.body?.force) {
        res.status(409).json({
          error: `Duplicate alert prevented: "${dup.title}" was already logged in the last 15 minutes (${dup.id}).`
        });
        return;
      }

      const requestedStatus = req.body?.status === 'Draft' || req.body?.status === 'Pending Review' ? req.body.status : 'Pending Review';
      const nowIso = new Date().toISOString();
      const actor = req.authUser?.name || 'Authorized Officer';

      const newAlert: Alert = {
        id: `ALT-${Date.now().toString().slice(-5)}`,
        title,
        message,
        severity: req.body?.severity || 'Warning',
        alert_type: req.body?.alert_type || 'Landslide Risk Alert',
        location,
        district: sanitizeText(req.body?.district, 80) || 'All Districts',
        state: sanitizeText(req.body?.state, 80) || 'NER',
        target_users: sanitizeText(req.body?.target_users, 120) || 'Reviewing Officers (Simulation Mode)',
        channels: Array.isArray(req.body?.channels) ? req.body.channels : ['Mobile Push'],
        status: requestedStatus,
        recommended_action: sanitizeText(req.body?.recommended_action, 500) || 'Pending officer approval before simulated dispatch.',
        is_simulation: true, // Always simulation mode unless an authorized real gateway is configured
        expires_at: req.body?.expires_at || new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
        audit_log: [{ action: `Created (${requestedStatus})`, actor, timestamp: nowIso }],
        created_at: nowIso
      };
      alerts.unshift(newAlert);
      res.status(201).json(newAlert);
    }
  );

  app.put(
    '/api/alerts/:id',
    requireRole(['Super Admin', 'District Administration', 'Disaster Management Officer']),
    (req: AuthenticatedRequest, res: Response) => {
      const index = alerts.findIndex(a => a.id === req.params.id);
      if (index === -1) {
        res.status(404).json({ error: 'Alert not found' });
        return;
      }
      const nextStatus = req.body?.status || alerts[index].status;
      const actor = req.authUser?.name || 'Authorized Officer';
      const nowIso = new Date().toISOString();
      const prevLog = alerts[index].audit_log || [];

      alerts[index] = {
        ...alerts[index],
        status: nextStatus,
        reviewed_by: actor,
        reviewed_at: nowIso,
        audit_log: [
          ...prevLog,
          {
            action: `Status -> ${nextStatus}`,
            actor,
            timestamp: nowIso,
            notes: sanitizeText(req.body?.notes, 200) || undefined
          }
        ]
      };
      res.json(alerts[index]);
    }
  );

  // 8. Roads APIs
  app.get('/api/roads', (req: Request, res: Response) => {
    const { status, state, district } = req.query;
    let list = [...roads];
    if (status && status !== 'All') list = list.filter(r => r.status === status);
    if (state && state !== 'All') list = list.filter(r => r.state === state);
    if (district && district !== 'All') list = list.filter(r => r.district.toLowerCase() === String(district).toLowerCase());
    res.json(list);
  });

  app.put(
    '/api/roads/:id',
    requireRole(['Super Admin', 'District Administration', 'Field Official']),
    (req: AuthenticatedRequest, res: Response) => {
      const index = roads.findIndex(r => r.id === req.params.id);
      if (index === -1) {
        res.status(404).json({ error: 'Road not found' });
        return;
      }
      roads[index] = {
        ...roads[index],
        status: req.body?.status || roads[index].status,
        blockage_cause: req.body?.blockage_cause ? sanitizeText(req.body.blockage_cause, 200) : roads[index].blockage_cause,
        last_inspection: 'Updated in session'
      };
      res.json(roads[index]);
    }
  );

  // 9. Emergency Response Teams APIs
  app.get('/api/emergency-teams', (_req: Request, res: Response) => {
    res.json(emergencyTeams);
  });

  app.put(
    '/api/emergency-teams/:id',
    requireRole(['Super Admin', 'District Administration', 'Disaster Management Officer']),
    (req: AuthenticatedRequest, res: Response) => {
      const index = emergencyTeams.findIndex(t => t.id === req.params.id);
      if (index === -1) {
        res.status(404).json({ error: 'Team not found' });
        return;
      }
      emergencyTeams[index] = {
        ...emergencyTeams[index],
        status: req.body?.status || emergencyTeams[index].status,
        assigned_incident_id: req.body?.assigned_incident_id ?? emergencyTeams[index].assigned_incident_id
      };
      res.json(emergencyTeams[index]);
    }
  );

  // 10. Analytics Summary API (Derived strictly from actual state arrays)
  app.get('/api/analytics/summary', (_req: Request, res: Response) => {
    const criticalZones = locations.filter(l => l.risk_score >= 76).length;
    const highRiskZones = locations.filter(l => l.risk_score >= 51 && l.risk_score < 76).length;
    const activeAlerts = alerts.filter(a => a.status === 'Active' || a.status === 'Approved').length;
    const blockedRoads = roads.filter(r => r.status === 'Blocked' || r.status === 'Critical').length;
    const onlineSensors = sensors.filter(s => s.status === 'Online').length;
    const avgRain = locations.length
      ? Math.round(locations.reduce((acc, l) => acc + l.rainfall_24h, 0) / locations.length)
      : 0;

    // Group monitored locations dynamically by state
    const statesMap = new Map<string, { state: string; low: number; moderate: number; high: number; critical: number }>();
    for (const loc of locations) {
      if (!statesMap.has(loc.state)) {
        statesMap.set(loc.state, { state: loc.state, low: 0, moderate: 0, high: 0, critical: 0 });
      }
      const row = statesMap.get(loc.state)!;
      if (loc.risk_score >= 76) row.critical += 1;
      else if (loc.risk_score >= 51) row.high += 1;
      else if (loc.risk_score >= 26) row.moderate += 1;
      else row.low += 1;
    }

    const monthlyIncidents = [
      { month: 'Apr (Sample)', incidents: 14, rainfall_avg: 120 },
      { month: 'May (Sample)', incidents: 28, rainfall_avg: 210 },
      { month: 'Jun (Sample)', incidents: 84, rainfall_avg: 480 },
      { month: 'Jul (Sample)', incidents: 132, rainfall_avg: 640 },
      { month: 'Aug (Sample)', incidents: 110, rainfall_avg: 590 },
      { month: 'Current Dataset', incidents: incidents.length, rainfall_avg: avgRain }
    ];

    const rainfallVsLandslideCorrelation = locations.map(l => ({
      rainfall: Math.round(l.rainfall_24h),
      incidents: l.historical_incidents,
      soil_moisture: l.soil_moisture_pct
    }));

    res.json({
      dataMode: process.env.DATABASE_URL ? 'LIVE' : 'DEMO',
      timestamp: new Date().toISOString(),
      kpis: {
        activeHighRiskZones: criticalZones + highRiskZones,
        criticalAlerts: activeAlerts,
        monitoredSensors: sensors.length,
        affectedRoads: blockedRoads,
        rainfallRiskIndex: Math.min(100, Math.round((avgRain / 150) * 100)),
        averageRiskScore: locations.length
          ? Math.round(locations.reduce((acc, l) => acc + l.risk_score, 0) / locations.length)
          : 0
      },
      stateRiskDistribution: Array.from(statesMap.values()),
      monthlyIncidents,
      rainfallVsLandslideCorrelation,
      sensorBreakdown: {
        total: sensors.length,
        online: onlineSensors,
        warning: sensors.filter(s => s.status === 'Warning').length,
        offline: sensors.filter(s => s.status === 'Offline').length
      }
    });
  });

  // 11. Real Open-Meteo Weather APIs
  app.get('/api/weather/current', async (req: Request, res: Response) => {
    try {
      const lat = req.query.lat ? parseFloat(String(req.query.lat)) : 26.2;
      const lng = req.query.lng ? parseFloat(String(req.query.lng)) : 92.9;
      const entry = await weatherService.getCurrentWeather(lat, lng);
      res.json({
        ...entry.response,
        response: entry.response,
        source: entry.source,
        dataSource: entry.source,
        dataMode: entry.dataMode,
        isStale: entry.isStale,
        timestamp: entry.timestamp,
        expirationTime: entry.expirationTime,
        precipitationRate: entry.response.rainfall_intensity,
        condition: entry.response.weather_condition,
        cached: Date.now() < entry.expiresAtMs
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/weather/hourly', async (req: Request, res: Response) => {
    try {
      const lat = req.query.lat ? parseFloat(String(req.query.lat)) : 26.2;
      const lng = req.query.lng ? parseFloat(String(req.query.lng)) : 92.9;
      const data = await weatherService.getHourlyForecast(lat, lng);
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/weather/daily', async (req: Request, res: Response) => {
    try {
      const lat = req.query.lat ? parseFloat(String(req.query.lat)) : 26.2;
      const lng = req.query.lng ? parseFloat(String(req.query.lng)) : 92.9;
      const data = await weatherService.getDailyForecast(lat, lng);
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/weather/risk', async (req: Request, res: Response) => {
    try {
      const lat = req.query.lat ? parseFloat(String(req.query.lat)) : 26.2;
      const lng = req.query.lng ? parseFloat(String(req.query.lng)) : 92.9;
      const data = await weatherService.getWeatherRisk(lat, lng);
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // 12. AI Copilot & Gemini Intelligence APIs (Rate-limited, input-validated, server-side key)
  app.post('/api/ai/copilot', rateLimit(25, 60_000), async (req: Request, res: Response) => {
    try {
      const query = sanitizeText(req.body?.query, 600);
      if (!query) {
        res.status(400).json({ error: 'A question is required for TERRAVION AI Copilot.' });
        return;
      }

      const selectedState = sanitizeText(req.body?.selectedState, 80) || 'All States';
      const scopedLocations =
        selectedState !== 'All States'
          ? locations.filter(l => l.state.toLowerCase() === selectedState.toLowerCase())
          : locations;

      let weatherSummary: any;
      try {
        const w = await weatherService.getCurrentWeather(26.2, 92.9);
        weatherSummary = {
          stationName: w.response.station_name,
          rainfallRate: w.response.rainfall_intensity,
          precipitation24h: w.response.precipitation,
          temperature: w.response.temperature,
          source: w.source
        };
      } catch {
        weatherSummary = undefined;
      }

      const response = await geminiService.answerCopilotQuery(query, {
        dataMode: process.env.DATABASE_URL ? 'LIVE' : 'DEMO',
        selectedState,
        locations: scopedLocations,
        sensors,
        incidents,
        alerts,
        roads,
        weatherSummary
      });

      res.json(response);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post(['/api/ai/verify-report', '/api/ai/analyze-image'], rateLimit(15, 60_000), async (req: Request, res: Response) => {
    try {
      const title = sanitizeText(req.body?.title, 160);
      const description = sanitizeText(req.body?.description, 1000);
      const location = sanitizeText(req.body?.location, 160);
      const img = req.body?.imageBase64 || req.body?.imageData;

      if (typeof img === 'string' && img.startsWith('data:image/')) {
        const check = validateImagePayload(img);
        if (!check.valid) {
          res.status(400).json({ error: check.reason });
          return;
        }
      }

      const analysis = await geminiService.verifyReport({
        title,
        description,
        location,
        imageBase64: typeof img === 'string' && img.startsWith('data:image/') ? img : undefined
      });

      res.json({
        verified: false,
        confidence: Math.round(analysis.confidence <= 1 ? analysis.confidence * 100 : analysis.confidence),
        severity: analysis.severity,
        damageType: analysis.detectedFeatures.join(', '),
        description: analysis.recommendedAction,
        requiresHumanReview: true,
        ...analysis
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post(['/api/ai/generate-alert', '/api/ai/multilingual-alert'], rateLimit(20, 60_000), async (req: Request, res: Response) => {
    try {
      const body = req.body?.incidentData || req.body || {};
      const location = sanitizeText(body.location, 120) || 'NER Corridor';
      const severity = body.severity || 'HIGH';
      const riskScore = Math.min(100, Math.max(0, Number(body.riskScore ?? 75)));
      const targetAudience = sanitizeText(body.targetAudience, 120);

      const alert = await geminiService.generateMultilingualAlert({
        location,
        severity,
        riskScore,
        targetAudience
      });

      res.json({
        en: alert.english,
        hi: alert.hindi,
        as: alert.assamese,
        ...alert
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/ai/executive-summary', rateLimit(15, 60_000), async (_req: Request, res: Response) => {
    try {
      const criticalZones = locations.filter(l => l.risk_score >= 76).length;
      const highRiskZones = locations.filter(l => l.risk_score >= 51 && l.risk_score < 76).length;
      const activeInc = incidents.filter(i => i.status !== 'Resolved' && i.status !== 'Rejected').length;
      const blockedRds = roads.filter(r => r.status === 'Blocked' || r.status === 'Critical').length;
      const topRisk = [...locations]
        .sort((a, b) => b.risk_score - a.risk_score)
        .slice(0, 4)
        .map(l => `${l.name} (${l.district})`);

      const summary = await geminiService.generateExecutiveSummary({
        criticalZonesCount: criticalZones,
        highRiskZonesCount: highRiskZones,
        activeIncidentsCount: activeInc,
        blockedRoadsCount: blockedRds,
        topRiskLocations: topRisk
      });

      res.json({
        overallThreatLevel: criticalZones > 0 ? 'CRITICAL' : 'HIGH',
        executiveBrief: summary.currentSituation,
        activeHighRiskZones: criticalZones + highRiskZones,
        ...summary
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/ai/explain-risk', rateLimit(25, 60_000), async (req: Request, res: Response) => {
    try {
      const b = req.body || {};
      const explanation = await geminiService.explainRisk({
        locationName: sanitizeText(b.locationName, 120) || 'Hill Ridge',
        district: sanitizeText(b.district, 80) || 'East District',
        state: sanitizeText(b.state, 80) || 'Assam',
        riskScore: Number(b.riskScore ?? 70),
        rainfallIntensity: Number(b.rainfallIntensity ?? 20),
        cumulativeRainfall24h: Number(b.cumulativeRainfall24h ?? 90),
        soilMoisture: Number(b.soilMoisture ?? 75),
        slopeAngle: Number(b.slopeAngle ?? 34),
        elevation: Number(b.elevation ?? 1200),
        historicalIncidents: Number(b.historicalIncidents ?? 8),
        satelliteChange: Number(b.satelliteChange ?? 20)
      });
      res.json(explanation);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // 13. Emergency Route Planning API
  app.post('/api/routes/emergency', async (req: Request, res: Response) => {
    try {
      const origin = sanitizeText(req.body?.origin, 120);
      const destination = sanitizeText(req.body?.destination, 120);
      const avoidRiskZones = req.body?.avoidRiskZones ?? req.body?.avoidHighRisk ?? true;

      const routePlan = await routesService.calculateEmergencyRoute({
        origin,
        destination,
        avoidRiskZones,
        roads
      });

      res.json({
        distanceKm: routePlan.riskAwareRoute?.distanceKm ?? null,
        durationMinutes: routePlan.riskAwareRoute?.durationMinutes ?? null,
        status: routePlan.availabilityStatus,
        riskExposureScore: routePlan.riskAwareRoute?.riskExposureIndex ?? null,
        hazardAvoided: Boolean(routePlan.riskAwareRoute),
        hazardSegmentsAvoided: routePlan.normalRoute?.blockedRoadSectionsDetected ?? [],
        waypoints: routePlan.riskAwareRoute?.waypoints ?? [],
        routingEngine: routePlan.dataSource,
        safetyAdvisory: routePlan.disclaimer,
        ...routePlan
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // 14. Virtual Sensor Lab & Satellite Demo APIs
  app.get('/api/sensors/telemetry', (_req: Request, res: Response) => {
    res.json(iotService.getAllSensors());
  });

  app.get('/api/sensors/anomalies', (_req: Request, res: Response) => {
    res.json(iotService.getAnomalies());
  });

  app.post(
    '/api/sensors/telemetry',
    requireRole(['Super Admin', 'District Administration', 'Field Official']),
    (req: AuthenticatedRequest, res: Response) => {
      const updated = iotService.recordReading(req.body || {});
      res.status(201).json(updated);
    }
  );

  app.get('/api/satellite/changes', (_req: Request, res: Response) => {
    res.json(satelliteService.getIndicators());
  });

  app.get('/api/incidents/historical', (_req: Request, res: Response) => {
    res.json(historicalLandslides);
  });

  // 15. Admin Health & Sandbox Simulation Trigger
  app.get('/api/admin/health', (_req: Request, res: Response) => {
    res.json(healthCostService.getHealthReport());
  });

  app.get('/api/admin/costs', (_req: Request, res: Response) => {
    res.json(healthCostService.getHealthReport().costs);
  });

  app.post(
    '/api/admin/demo-trigger',
    requireRole(['Super Admin', 'District Administration', 'Disaster Management Officer']),
    async (req: AuthenticatedRequest, res: Response) => {
      if (process.env.DEMO_MODE === 'false') {
        res.status(403).json({ error: 'Demo trigger is disabled outside DEMO_MODE.' });
        return;
      }

      const targetLoc = locations.find(l => l.district === 'Tawang') || locations[0];
      const engineResult = riskPredictionService.predict({
        rainfallIntensity: 42,
        cumulativeRainfall: 168.5,
        forecastRainfall: 65,
        soilMoisture: 94,
        slope: targetLoc.slope_angle,
        elevation: targetLoc.elevation,
        historicalIncidents: targetLoc.historical_incidents,
        geologicalRisk: 82,
        satelliteChange: 45,
        populationExposure: targetLoc.population_at_risk,
        roadProximityMeters: 40,
        sensorAnomalies: 2
      });

      const aiAlert = await geminiService.generateMultilingualAlert({
        location: targetLoc.name,
        severity: 'CRITICAL',
        riskScore: engineResult.riskScore,
        targetAudience: 'Reviewing Officers (Sandbox Simulation)'
      });

      const demoDraft: Alert = {
        id: `ALT-SIM-${Date.now().toString().slice(-4)}`,
        title: `[RESEARCH SIMULATION DRAFT] Elevated Susceptibility: ${targetLoc.name}`,
        message: `${aiAlert.english}\n[Hindi]: ${aiAlert.hindi}`,
        severity: 'Emergency',
        alert_type: 'Evacuation Advisory',
        location: targetLoc.name,
        district: targetLoc.district,
        state: targetLoc.state,
        target_users: 'Sandbox Officer Review Queue (Not Broadcasted)',
        channels: ['SMS', 'Mobile Push'],
        status: 'Pending Review',
        recommended_action: 'Sandbox simulation draft — requires officer approval. No real messages sent.',
        is_simulation: true,
        expires_at: new Date(Date.now() + 6 * 3600 * 1000).toISOString(),
        audit_log: [
          {
            action: 'Simulation Triggered',
            actor: req.authUser?.name || 'Sandbox User',
            timestamp: new Date().toISOString()
          }
        ],
        created_at: new Date().toISOString()
      };

      alerts.unshift(demoDraft);

      res.json({
        status: 'success',
        isSimulation: true,
        scenario: 'Simulated Heavy Rainfall -> Heuristic Score -> Draft Advisory for Review',
        affectedLocation: { ...targetLoc, risk_score: engineResult.riskScore },
        engineResult,
        alertCreated: demoDraft,
        timestamp: new Date().toISOString()
      });
    }
  );

  // Catch-all JSON 404 for unknown /api/* routes (never return HTML!)
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  return app;
}

export default createApp;
