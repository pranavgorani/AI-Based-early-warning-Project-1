import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { createApp } = require('../dist/app.js');

const app = createApp();
const server = http.createServer(app);

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;

async function req(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: res.status, json, headers: res.headers };
}

try {
  // 1. Health check
  const health = await req('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.json.service, 'TERRAVION AI Core API');

  // 2. Auth bypass regression test: wrong password or unknown email MUST return 401
  const badLogin1 = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'hacker@evil.com', password: 'wrongpassword', role: 'Super Admin' })
  });
  assert.equal(badLogin1.status, 401, 'Unknown email must fail with 401');
  assert.equal(badLogin1.json.token, undefined, 'No token may be issued on failed login');

  const badLogin2 = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@terravion.research', password: 'wrongpassword' })
  });
  assert.equal(badLogin2.status, 401, 'Wrong password must fail with 401');

  // 3. Registration must force Citizen role regardless of client payload
  const reg = await req('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Test Observer',
      email: 'observer@example.com',
      password: 'StrongPassword123!',
      role: 'Super Admin'
    })
  });
  assert.equal(reg.status, 201);
  assert.equal(reg.json.user.role, 'Citizen', 'Self-registration must never grant Super Admin');
  const citizenToken = reg.json.token;

  // 4. Unauthenticated & unauthorized access checks
  const unauthThreshold = await req('/api/risk/thresholds', {
    method: 'PUT',
    body: JSON.stringify({ low: 20 })
  });
  assert.equal(unauthThreshold.status, 401);

  const citizenThreshold = await req('/api/risk/thresholds', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${citizenToken}` },
    body: JSON.stringify({ low: 20 })
  });
  assert.equal(citizenThreshold.status, 403, 'Citizen must receive 403 on Super Admin threshold route');

  const citizenAlert = await req('/api/alerts', {
    method: 'POST',
    headers: { Authorization: `Bearer ${citizenToken}` },
    body: JSON.stringify({ title: 'Test', message: 'Test message' })
  });
  assert.equal(citizenAlert.status, 403, 'Citizen must not be able to create official alerts');

  // 5. Demo sandbox login & officer workflow
  const demoAdmin = await req('/api/auth/demo-login', {
    method: 'POST',
    body: JSON.stringify({ profileId: 'demo-admin' })
  });
  assert.equal(demoAdmin.status, 200);
  assert.equal(demoAdmin.json.isDemoSession, true);
  assert.equal(demoAdmin.json.user.role, 'Super Admin');

  const adminToken = demoAdmin.json.token;
  const createDraft = await req('/api/alerts', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      title: 'Tawang Test Advisory Draft',
      message: 'Simulated draft alert for automated test verification.',
      location: 'Tawang Pass',
      severity: 'Warning'
    })
  });
  assert.equal(createDraft.status, 201);
  assert.equal(createDraft.json.status, 'Pending Review');
  assert.equal(createDraft.json.is_simulation, true);

  // Duplicate alert prevention
  const dupDraft = await req('/api/alerts', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      title: 'Tawang Test Advisory Draft',
      message: 'Duplicate message.',
      location: 'Tawang Pass',
      severity: 'Warning'
    })
  });
  assert.equal(dupDraft.status, 409);

  // 6. Transparent Heuristic Risk Engine check
  const risk = await req('/api/risk/predict', {
    method: 'POST',
    body: JSON.stringify({
      rainfallIntensity: 35,
      cumulativeRainfall: 140,
      soilMoisture: 85,
      slope: 40,
      historicalIncidents: 12
    })
  });
  assert.equal(risk.status, 200);
  assert.equal(risk.json.modelVersion, 'terravion-heuristic-v2.0');
  assert.ok(typeof risk.json.hazardScore === 'number');
  assert.ok(typeof risk.json.exposureScore === 'number');
  assert.ok(Array.isArray(risk.json.missingInputs) && risk.json.missingInputs.length > 0);
  assert.ok(Array.isArray(risk.json.limitations) && risk.json.limitations.length > 0);

  // 7. Copilot grounded check
  const copilot = await req('/api/ai/copilot', {
    method: 'POST',
    body: JSON.stringify({ query: 'Which monitored districts have the highest rainfall?' })
  });
  assert.equal(copilot.status, 200);
  assert.ok(copilot.json.answer.includes('Cherrapunji') || copilot.json.answer.includes('East Khasi Hills'));

  // 8. Emergency Route unknown corridor honesty check
  const unknownRoute = await req('/api/routes/emergency', {
    method: 'POST',
    body: JSON.stringify({ origin: 'Imphal', destination: 'Aizawl' })
  });
  assert.equal(unknownRoute.status, 200);
  assert.equal(unknownRoute.json.availabilityStatus, 'UNKNOWN');
  assert.ok(unknownRoute.json.recommendedRoute.includes('Route availability unknown'));

  // 9. Unknown API endpoint returns JSON 404
  const notFound = await req('/api/nonexistent-endpoint');
  assert.equal(notFound.status, 404);
  assert.equal(notFound.json.error, 'API endpoint not found.');

  console.log('ALL BACKEND SECURITY, RBAC, RISK ENGINE & API TESTS PASSED (9/9)');
} finally {
  server.close();
}
