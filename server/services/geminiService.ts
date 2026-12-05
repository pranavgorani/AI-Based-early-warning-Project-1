// Backend Gemini AI Service with Grounded Context Copilot, Strict Guardrails & Server-Side Keys
import { healthCostService } from './healthCostService';
import { LocationData, SensorData, Incident, Alert, Road } from '../types';

export interface ImageAnalysisResult {
  isLandslideRelated: boolean;
  confidence: number;
  severity: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  detectedFeatures: string[];
  recommendedAction: string;
  requiresHumanReview: boolean;
  aiVerified: boolean;
  verificationStatus: 'Preliminary Visual Flags — Requires Expert Verification' | 'Inconclusive — Manual Review Required';
  disclaimer: string;
}

export interface MultilingualAlertResult {
  english: string;
  hindi: string;
  assamese?: string;
  severity: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  location: string;
  riskScore: number;
  requiresOfficerReview: boolean;
  timestamp: string;
}

export interface ExecutiveSummaryResult {
  currentSituation: string;
  riskAssessment: string;
  affectedLocations: string[];
  majorContributingFactors: string[];
  recommendedResponse: string;
  dataConfidence: string;
  lastUpdated: string;
}

export interface RiskExplanationResult {
  riskScore: number;
  riskLevel: string;
  primaryTriggers: string;
  geotechnicalInstability: string;
  contributingFactorsBreakdown: Array<{ factor: string; contribution: number }>;
  recommendedMitigation: string;
  scientificValidationNote: string;
}

export interface CopilotContextSnapshot {
  dataMode: 'LIVE' | 'DEMO' | 'OFFLINE';
  selectedState?: string;
  locations: LocationData[];
  sensors: SensorData[];
  incidents: Incident[];
  alerts: Alert[];
  roads: Road[];
  weatherSummary?: {
    stationName?: string;
    rainfallRate?: number;
    precipitation24h?: number;
    temperature?: number;
    source?: string;
  };
}

export interface CopilotResponse {
  answer: string;
  groundedSources: string[];
  modelUsed: string;
  isGroundedDeterministicFallback: boolean;
  limitationsNotice: string;
  timestamp: string;
}

const aiResponseCache = new Map<string, { timestamp: number; data: any }>();
const AI_CACHE_TTL_MS = 10 * 60 * 1000;

class GeminiService {
  private getApiKey(): string | undefined {
    return process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  }

  private async callGemini(prompt: string, imageBase64?: string, jsonMode = true): Promise<string> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY not configured in server environment.');
    }

    if (!healthCostService.recordGeminiRequest()) {
      throw new Error('MAX_GEMINI_REQUESTS cost ceiling reached.');
    }

    const start = Date.now();
    const model = 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const parts: any[] = [{ text: prompt }];
    if (imageBase64) {
      const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');
      const mimeMatch = imageBase64.match(/^data:(image\/\w+);base64,/);
      parts.push({
        inlineData: {
          mimeType: mimeMatch ? mimeMatch[1] : 'image/jpeg',
          data: cleanBase64
        }
      });
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 1024,
          ...(jsonMode ? { responseMimeType: 'application/json' } : {})
        }
      }),
      signal: AbortSignal.timeout(12000)
    });

    const latency = Date.now() - start;
    if (!response.ok) {
      const errText = await response.text();
      healthCostService.updateServiceStatus('Gemini AI API', 'DEGRADED', latency, `HTTP ${response.status}`);
      throw new Error(`Gemini API error ${response.status}: ${errText}`);
    }

    healthCostService.updateServiceStatus('Gemini AI API', 'CONNECTED', latency);
    const json: any = await response.json();
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error('Empty response payload from Gemini API.');
    }
    return text;
  }

  /**
   * Context-Aware TERRAVION AI Copilot
   * Uses authorized application state. Never invents readings or triggers alerts.
   */
  async answerCopilotQuery(userQuery: string, ctx: CopilotContextSnapshot): Promise<CopilotResponse> {
    const cleanQuery = userQuery.trim();
    const topLocations = [...ctx.locations]
      .sort((a, b) => b.risk_score - a.risk_score)
      .slice(0, 8);
    const unresolvedIncidents = ctx.incidents.filter(i => i.status !== 'Resolved' && i.status !== 'Rejected');
    const anomalousSensors = ctx.sensors.filter(s => s.status !== 'Online' || s.current_reading >= s.alert_threshold);
    const activeAlerts = ctx.alerts.filter(a => a.status === 'Active' || a.status === 'Pending Review');
    const disruptedRoads = ctx.roads.filter(r => r.status !== 'Open');

    const compactSnapshot = {
      dataMode: ctx.dataMode,
      selectedState: ctx.selectedState || 'All States',
      topRiskZones: topLocations.map(l => ({
        name: l.name,
        district: l.district,
        state: l.state,
        riskScore: l.risk_score,
        riskLevel: l.risk_level,
        rainfall24hMm: l.rainfall_24h,
        soilMoisturePct: l.soil_moisture_pct,
        slopeDeg: l.slope_angle,
        historicalIncidents: l.historical_incidents,
        whyAtRisk: l.why_at_risk
      })),
      anomalousSensors: anomalousSensors.map(s => ({
        id: s.id,
        type: s.sensor_type,
        location: s.location_name,
        reading: `${s.current_reading} ${s.unit}`,
        threshold: `${s.alert_threshold} ${s.unit}`,
        status: s.status
      })),
      unresolvedIncidents: unresolvedIncidents.map(i => ({
        id: i.id,
        title: i.title,
        district: i.district,
        state: i.state,
        severity: i.severity,
        status: i.status,
        roadStatus: i.road_status
      })),
      disruptedRoads: disruptedRoads.map(r => ({
        name: r.road_name,
        highway: r.highway_no,
        district: r.district,
        status: r.status
      })),
      activeAdvisoriesCount: activeAlerts.length,
      weatherSummary: ctx.weatherSummary || null
    };

    try {
      const prompt = `You are TERRAVION AI Copilot, an analytical research assistant for landslide risk and geospatial disaster intelligence in India's North Eastern Region.
STRICT RULES:
1. Answer ONLY using the authorized JSON telemetry snapshot provided below.
2. NEVER invent sensor readings, rainfall measurements, incidents, official government advisories, or emergency instructions not present in the snapshot.
3. If the requested evidence is not in the snapshot, explicitly state what is unavailable.
4. You cannot publish alerts or dispatch emergency units; any drafted advisory must be marked for human officer review.
5. Keep your answer concise, structured with clear bullet points, and cite exact numbers/IDs from the snapshot.

Authorized Data Snapshot (Mode: ${ctx.dataMode}):
${JSON.stringify(compactSnapshot)}

User Question: "${cleanQuery}"`;

      const answer = await this.callGemini(prompt, undefined, false);
      return {
        answer: answer.trim(),
        groundedSources: [
          `${ctx.locations.length} monitored sectors (${ctx.dataMode})`,
          `${ctx.sensors.length} telemetry nodes`,
          `${unresolvedIncidents.length} unresolved incidents`
        ],
        modelUsed: 'Gemini 2.5 Flash (Grounded)',
        isGroundedDeterministicFallback: false,
        limitationsNotice: 'Research Copilot output is informational only and cannot publish official alerts.',
        timestamp: new Date().toISOString()
      };
    } catch {
      // Grounded deterministic analyzer over the exact authorized snapshot
      const qLower = cleanQuery.toLowerCase();
      const matchedLoc = topLocations.find(
        l =>
          qLower.includes(l.district.toLowerCase()) ||
          qLower.includes(l.name.toLowerCase().split(' ')[0]) ||
          qLower.includes(l.state.toLowerCase())
      );

      let answer = '';
      if (matchedLoc) {
        answer =
          `**Grounded Analysis for ${matchedLoc.name} (${matchedLoc.district}, ${matchedLoc.state})** [${ctx.dataMode} Dataset]:\n\n` +
          `• **Composite Heuristic Score:** ${matchedLoc.risk_score}/100 (${matchedLoc.risk_level})\n` +
          `• **Observed Inputs:** 24h Rainfall ${matchedLoc.rainfall_24h} mm | Soil Moisture ${matchedLoc.soil_moisture_pct}% | Slope ${matchedLoc.slope_angle}° | Historical Events: ${matchedLoc.historical_incidents}\n` +
          `• **Primary Drivers:** ${(matchedLoc.why_at_risk || []).join('; ') || 'No specific drivers recorded.'}\n\n` +
          `*Note: Draft actions require authorized officer verification before operational dispatch.*`;
      } else if (qLower.includes('rain') || qLower.includes('weather') || qLower.includes('highest')) {
        const byRain = [...ctx.locations].sort((a, b) => b.rainfall_24h - a.rainfall_24h).slice(0, 4);
        answer =
          `**Highest 24h Rainfall Districts in Current Dataset (${ctx.dataMode}):**\n\n` +
          byRain
            .map(
              (l, idx) =>
                `${idx + 1}. **${l.district}, ${l.state}** (${l.name}): **${l.rainfall_24h} mm** — Risk Score ${l.risk_score}/100 (${l.risk_level})`
            )
            .join('\n') +
          (ctx.weatherSummary?.stationName
            ? `\n\n• **Latest Weather Feed (${ctx.weatherSummary.source || 'Weather Adapter'}):** ${ctx.weatherSummary.stationName}, ${ctx.weatherSummary.rainfallRate ?? 'N/A'} mm/hr, ${ctx.weatherSummary.temperature ?? 'N/A'}°C.`
            : '');
      } else if (qLower.includes('incident') || qLower.includes('unresolved') || qLower.includes('pending')) {
        answer =
          unresolvedIncidents.length > 0
            ? `**Unresolved Incident Reports (${unresolvedIncidents.length} active in ${ctx.dataMode} dataset):**\n\n` +
              unresolvedIncidents
                .slice(0, 5)
                .map(
                  i =>
                    `• **${i.id}** — ${i.title} (${i.district}, ${i.state}) | Severity: **${i.severity}** | Status: ${i.status} | Road: ${i.road_status}`
                )
                .join('\n')
            : 'No unresolved incident reports are currently present in the authorized dataset.';
      } else if (qLower.includes('sensor') || qLower.includes('anomal') || qLower.includes('offline')) {
        answer =
          anomalousSensors.length > 0
            ? `**Sensor Anomaly & Health Summary (${anomalousSensors.length} flagged out of ${ctx.sensors.length}):**\n\n` +
              anomalousSensors
                .map(
                  s =>
                    `• **${s.id}** (${s.sensor_type} — ${s.location_name}): ${s.current_reading} ${s.unit} (Threshold: ${s.alert_threshold} ${s.unit}) | Status: **${s.status}** | Battery: ${s.battery_level}%`
                )
                .join('\n')
            : `All ${ctx.sensors.length} monitored telemetry nodes are currently within configured thresholds.`;
      } else if (qLower.includes('draft') || qLower.includes('alert')) {
        const target = topLocations[0];
        answer = target
          ? `**Draft Advisory for Officer Review (NOT PUBLISHED):**\n\n` +
            `• **Target Sector:** ${target.name} (${target.district}, ${target.state})\n` +
            `• **Observed Heuristic Score:** ${target.risk_score}/100 (${target.risk_level})\n` +
            `• **Draft Message (EN):** Elevated landslide susceptibility observed in ${target.district} (${target.rainfall_24h} mm/24h rainfall, ${target.soil_moisture_pct}% soil moisture). Pending officer verification.\n\n` +
            `*AI Copilot cannot publish alerts. Submit via Alerts & Draft Review for authorized approval.*`
          : 'No sector data available to draft an advisory.';
      } else {
        const top = topLocations.slice(0, 3);
        answer =
          `**TERRAVION AI Grounded Summary (${ctx.dataMode} Mode):**\n\n` +
          `• **Top Elevated Sectors:** ${top.map(t => `${t.name} (${t.risk_score}/100)`).join(', ') || 'None'}\n` +
          `• **Unresolved Incidents:** ${unresolvedIncidents.length} | **Flagged Sensors:** ${anomalousSensors.length}/${ctx.sensors.length} | **Disrupted Corridors:** ${disruptedRoads.length}\n\n` +
          `Ask about a specific district (e.g., *Tawang*, *Cherrapunji*, *Gangtok*), rainfall rankings, sensor anomalies, or unresolved incidents.`;
      }

      return {
        answer,
        groundedSources: [
          `${ctx.locations.length} sectors`,
          `${ctx.sensors.length} sensors`,
          `${unresolvedIncidents.length} unresolved incidents`
        ],
        modelUsed: 'Grounded Deterministic State Analyzer (Gemini Key Not Configured)',
        isGroundedDeterministicFallback: true,
        limitationsNotice:
          'Using grounded local state analyzer because Gemini API is not configured or unavailable. No readings were invented.',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Multimodal Image Feature Triage (Always flagged for expert human review)
   */
  async verifyReport(params: {
    title: string;
    description: string;
    location: string;
    imageBase64?: string;
  }): Promise<ImageAnalysisResult> {
    const cacheKey = `img_${params.title}_${params.location}_${Boolean(params.imageBase64)}`;
    const cached = aiResponseCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < AI_CACHE_TTL_MS) {
      healthCostService.recordAiCacheHit();
      return cached.data;
    }
    healthCostService.recordAiCacheMiss();

    try {
      const prompt = `You are assisting a geotechnical triage queue. Analyze the submitted report text and optional image for potential visual features (e.g., tension cracks, debris accumulation, slope slumping, road obstruction).
IMPORTANT: Never classify AI visual analysis as confirmed geological evidence. Always set requiresHumanReview to true.
Title: "${params.title}"
Location: "${params.location}"
Description: "${params.description}"

Return ONLY JSON:
{
  "isLandslideRelated": boolean,
  "confidence": number (0.0 to 1.0),
  "severity": "LOW" | "MODERATE" | "HIGH" | "CRITICAL",
  "detectedFeatures": string[],
  "recommendedAction": string,
  "requiresHumanReview": true
}`;

      const raw = await this.callGemini(prompt, params.imageBase64);
      const parsed = JSON.parse(raw);
      const result: ImageAnalysisResult = {
        isLandslideRelated: Boolean(parsed.isLandslideRelated),
        confidence: Number(Math.min(1, Math.max(0, Number(parsed.confidence ?? 0.5))).toFixed(2)),
        severity: parsed.severity || 'MODERATE',
        detectedFeatures: Array.isArray(parsed.detectedFeatures) ? parsed.detectedFeatures : ['Potential slope anomaly flagged for review'],
        recommendedAction: parsed.recommendedAction || 'Queue for qualified geotechnical field verification.',
        requiresHumanReview: true,
        aiVerified: false, // Never auto-confirmed without expert review
        verificationStatus: 'Preliminary Visual Flags — Requires Expert Verification',
        disclaimer: 'AI visual feature detection is preliminary only and does NOT constitute confirmed geological evidence.'
      };

      aiResponseCache.set(cacheKey, { timestamp: Date.now(), data: result });
      return result;
    } catch {
      return {
        isLandslideRelated: true,
        confidence: 0,
        severity: 'MODERATE',
        detectedFeatures: ['Visual AI offline — manual inspection of uploaded photo required'],
        recommendedAction: 'Assign report to human verification queue for field officer inspection.',
        requiresHumanReview: true,
        aiVerified: false,
        verificationStatus: 'Inconclusive — Manual Review Required',
        disclaimer: 'Multimodal Gemini Vision is unconfigured or unavailable. Human review is mandatory.'
      };
    }
  }

  async generateMultilingualAlert(params: {
    location: string;
    severity: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
    riskScore: number;
    targetAudience?: string;
  }): Promise<MultilingualAlertResult> {
    const cacheKey = `alert_${params.location}_${params.severity}_${params.riskScore}`;
    const cached = aiResponseCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < AI_CACHE_TTL_MS) {
      healthCostService.recordAiCacheHit();
      return cached.data;
    }
    healthCostService.recordAiCacheMiss();

    try {
      const prompt = `Draft a clear, non-sensational research-prototype landslide advisory for officer review:
Location: "${params.location}"
Severity: "${params.severity}"
Heuristic Risk Index: ${params.riskScore}/100
Audience: "${params.targetAudience || 'District Officials and Commuters'}"

Provide accurate translations in English, Hindi, and Assamese.
Format as ONLY JSON:
{
  "english": "...",
  "hindi": "...",
  "assamese": "..."
}`;

      const raw = await this.callGemini(prompt);
      const parsed = JSON.parse(raw);
      const result: MultilingualAlertResult = {
        english: parsed.english || `ADVISORY DRAFT (${params.severity}): Elevated slope susceptibility noted near ${params.location} (Index: ${params.riskScore}/100). Subject to official officer verification.`,
        hindi: parsed.hindi || `सलाह मसौदा (${params.severity}): ${params.location} के पास संभावित भूस्खलन जोखिम (सूचकांक: ${params.riskScore}/100)। अधिकारी समीक्षा के अधीन।`,
        assamese: parsed.assamese || `সতৰ্কতা খচৰা: ${params.location} অঞ্চলত ভূমিস্খলনৰ সম্ভাৱ্য আশংকা (সূচকাংক: ${params.riskScore}/100)। বিষয়াৰ পৰ্যালোচনাৰ পাছত প্ৰযোজ্য।`,
        severity: params.severity,
        location: params.location,
        riskScore: params.riskScore,
        requiresOfficerReview: true,
        timestamp: new Date().toISOString()
      };
      aiResponseCache.set(cacheKey, { timestamp: Date.now(), data: result });
      return result;
    } catch {
      return {
        english: `[DRAFT — REQUIRES OFFICER REVIEW] Elevated landslide susceptibility near ${params.location} (Heuristic Index: ${params.riskScore}/100). Exercise caution on steep hill corridors.`,
        hindi: `[मसौदा — अधिकारी समीक्षा आवश्यक] ${params.location} के पास भूस्खलन जोखिम सूचकांक ${params.riskScore}/100 दर्ज किया गया है। ढलान वाले मार्गों पर सावधानी बरतें।`,
        assamese: `[খচৰা — বিষয়াৰ অনুমোদন আৱশ্যক] ${params.location} অঞ্চলত ভূমিস্খলনৰ সম্ভাৱনা (সূচকাংক: ${params.riskScore}/100)।`,
        severity: params.severity,
        location: params.location,
        riskScore: params.riskScore,
        requiresOfficerReview: true,
        timestamp: new Date().toISOString()
      };
    }
  }

  async generateExecutiveSummary(context: {
    criticalZonesCount: number;
    highRiskZonesCount: number;
    activeIncidentsCount: number;
    blockedRoadsCount: number;
    topRiskLocations: string[];
  }): Promise<ExecutiveSummaryResult> {
    try {
      const prompt = `Summarize the current telemetry counts honestly for research review:
- Critical Heuristic Zones: ${context.criticalZonesCount}
- High Risk Zones: ${context.highRiskZonesCount}
- Unresolved Incidents: ${context.activeIncidentsCount}
- Disrupted Corridors: ${context.blockedRoadsCount}
- Top Sectors: ${context.topRiskLocations.join(', ')}

Return ONLY JSON:
{
  "currentSituation": "...",
  "riskAssessment": "...",
  "affectedLocations": string[],
  "majorContributingFactors": string[],
  "recommendedResponse": "..."
}`;
      const raw = await this.callGemini(prompt);
      const parsed = JSON.parse(raw);
      return {
        currentSituation:
          parsed.currentSituation ||
          `Current state tracks ${context.criticalZonesCount} critical and ${context.highRiskZonesCount} high-risk heuristic sectors with ${context.activeIncidentsCount} unresolved incidents.`,
        riskAssessment:
          parsed.riskAssessment ||
          'Saturated slopes and steep road cuts warrant prioritized field verification by local teams.',
        affectedLocations: parsed.affectedLocations || context.topRiskLocations,
        majorContributingFactors: parsed.majorContributingFactors || [
          'Elevated 24h precipitation in high-relief sectors',
          'High soil saturation readings in virtual/demo sensors'
        ],
        recommendedResponse:
          parsed.recommendedResponse || 'Prioritize field inspection of top-ranked incidents and verify road status before issuing advisories.',
        dataConfidence: 'Research Telemetry Summary (Requires Officer Verification)',
        lastUpdated: new Date().toISOString()
      };
    } catch {
      return {
        currentSituation: `Tracking ${context.criticalZonesCount} critical and ${context.highRiskZonesCount} high-risk heuristic sectors, ${context.activeIncidentsCount} unresolved incidents, and ${context.blockedRoadsCount} disrupted corridors.`,
        riskAssessment: 'Elevated susceptibility concentrated along steep hill corridors with high 24h precipitation.',
        affectedLocations: context.topRiskLocations,
        majorContributingFactors: [
          'Cumulative 24h rainfall and soil saturation indicators',
          'Steep slope angles in fragile geological zones',
          'Unresolved field incident reports'
        ],
        recommendedResponse: 'Conduct human officer review of queued incidents and confirm road conditions on-site.',
        dataConfidence: 'Deterministic Summary (Gemini Key Not Configured)',
        lastUpdated: new Date().toISOString()
      };
    }
  }

  async explainRisk(metrics: {
    locationName: string;
    district: string;
    state: string;
    riskScore: number;
    rainfallIntensity: number;
    cumulativeRainfall24h: number;
    soilMoisture: number;
    slopeAngle: number;
    elevation: number;
    historicalIncidents: number;
    satelliteChange?: number;
  }): Promise<RiskExplanationResult> {
    const cacheKey = `xai_${metrics.locationName}_${metrics.riskScore}_${metrics.cumulativeRainfall24h}`;
    const cached = aiResponseCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < AI_CACHE_TTL_MS) {
      healthCostService.recordAiCacheHit();
      return cached.data;
    }
    healthCostService.recordAiCacheMiss();

    const rainContrib = Math.round(Math.min(35, (metrics.cumulativeRainfall24h / 200) * 22 + (metrics.rainfallIntensity / 50) * 13));
    const moistureContrib = Math.round(Math.min(20, (metrics.soilMoisture / 100) * 20));
    const slopeContrib = Math.round(Math.min(18, (metrics.slopeAngle / 48) * 18));
    const histContrib = Math.round(Math.min(12, (metrics.historicalIncidents / 25) * 12));
    const satContrib = Math.round(Math.min(8, ((metrics.satelliteChange || 15) / 100) * 8));

    try {
      const prompt = `Explain the heuristic risk score for ${metrics.locationName}, ${metrics.district}, ${metrics.state} based strictly on these inputs:
- Heuristic Score: ${metrics.riskScore}/100
- 24h Cumulative Rain: ${metrics.cumulativeRainfall24h} mm
- Rainfall Intensity: ${metrics.rainfallIntensity} mm/hr
- Soil Moisture: ${metrics.soilMoisture}%
- Slope Angle: ${metrics.slopeAngle}°
- Historical Incidents: ${metrics.historicalIncidents}

Return ONLY JSON:
{
  "primaryTriggers": "2 concise scientific sentences based only on the inputs",
  "geotechnicalInstability": "2 concise sentences on slope shear and pore pressure mechanics",
  "recommendedMitigation": "Specific verification and drainage mitigation steps"
}`;

      const raw = await this.callGemini(prompt);
      const parsed = JSON.parse(raw);

      const result: RiskExplanationResult = {
        riskScore: metrics.riskScore,
        riskLevel: metrics.riskScore > 75 ? 'CRITICAL' : metrics.riskScore > 50 ? 'HIGH' : metrics.riskScore > 25 ? 'MODERATE' : 'LOW',
        primaryTriggers:
          parsed.primaryTriggers ||
          `24h rainfall of ${metrics.cumulativeRainfall24h} mm (${metrics.rainfallIntensity} mm/hr) and ${metrics.soilMoisture}% soil moisture drive the hydrological trigger.`,
        geotechnicalInstability:
          parsed.geotechnicalInstability ||
          `A ${metrics.slopeAngle}° slope combined with elevated pore-water pressure reduces effective normal stress along potential slip planes.`,
        contributingFactorsBreakdown: [
          { factor: 'Rainfall Intensity & 24h Volume', contribution: rainContrib },
          { factor: 'Soil Moisture Saturation', contribution: moistureContrib },
          { factor: 'Slope Geometry', contribution: slopeContrib },
          { factor: 'Historical Recurrence', contribution: histContrib },
          { factor: 'Satellite Surface Change', contribution: satContrib }
        ],
        recommendedMitigation:
          parsed.recommendedMitigation || 'Verify slope drainage channels and inspect tension cracks on-site before issuing advisories.',
        scientificValidationNote:
          'Experimental Heuristic Breakdown (terravion-heuristic-v2.0). Factor points reflect configured model weights, not SHAP values.'
      };

      aiResponseCache.set(cacheKey, { timestamp: Date.now(), data: result });
      return result;
    } catch {
      return {
        riskScore: metrics.riskScore,
        riskLevel: metrics.riskScore > 75 ? 'CRITICAL' : metrics.riskScore > 50 ? 'HIGH' : metrics.riskScore > 25 ? 'MODERATE' : 'LOW',
        primaryTriggers: `24h cumulative rainfall (${metrics.cumulativeRainfall24h} mm) and soil moisture (${metrics.soilMoisture}%) account for the primary hydrological loading.`,
        geotechnicalInstability: `Slope angle of ${metrics.slopeAngle}° with ${metrics.historicalIncidents} historical events increases shear susceptibility under wet conditions.`,
        contributingFactorsBreakdown: [
          { factor: 'Rainfall Intensity & 24h Volume', contribution: rainContrib },
          { factor: 'Soil Moisture Saturation', contribution: moistureContrib },
          { factor: 'Slope Geometry', contribution: slopeContrib },
          { factor: 'Historical Recurrence', contribution: histContrib },
          { factor: 'Satellite Surface Change', contribution: satContrib }
        ],
        recommendedMitigation: 'Conduct on-site drainage inspection and verify local road/slope telemetry.',
        scientificValidationNote:
          'Experimental Heuristic Breakdown (terravion-heuristic-v2.0). Factor points reflect configured model weights, not SHAP values.'
      };
    }
  }
}

export const geminiService = new GeminiService();
