// AI Service delegating strictly to secure backend endpoints (/api/ai/*)
// API keys never enter the client bundle.

export interface AIExplanationRequest {
  location_name: string;
  district: string;
  state: string;
  risk_score: number;
  rainfall_intensity: number;
  cumulative_rainfall_24h: number;
  soil_moisture: number;
  slope_angle: number;
  elevation: number;
  historical_incidents: number;
  satellite_change?: number;
}

export interface AIAdvisoryRequest {
  location: string;
  district: string;
  state: string;
  severity: 'Information' | 'Advisory' | 'Warning' | 'Emergency';
  risk_score: number;
  target_audience: string;
}

export interface AITriageRequest {
  title: string;
  description: string;
  location: string;
  district: string;
  state: string;
  reportedSeverity: string;
  imageBase64?: string;
}

export interface AITriageResult {
  assessedSeverity: 'Low' | 'Moderate' | 'High' | 'Critical';
  confidenceScore: number;
  immediateActions: string[];
  publicAdvisory: string;
  technicalAnalysis: string;
  isLandslideRelated: boolean;
  detectedFeatures: string[];
  requiresHumanReview: boolean;
  verificationStatus: string;
  disclaimer: string;
}

export interface CopilotReply {
  answer: string;
  groundedSources: string[];
  modelUsed: string;
  isGroundedDeterministicFallback: boolean;
  limitationsNotice: string;
  timestamp: string;
}

const BASE_URL = '/api/ai';

export const geminiService = {
  async generateRiskExplanation(params: AIExplanationRequest): Promise<string> {
    const res = await fetch(`${BASE_URL}/explain-risk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        locationName: params.location_name,
        district: params.district,
        state: params.state,
        riskScore: params.risk_score,
        rainfallIntensity: params.rainfall_intensity,
        cumulativeRainfall24h: params.cumulative_rainfall_24h,
        soilMoisture: params.soil_moisture,
        slopeAngle: params.slope_angle,
        elevation: params.elevation,
        historicalIncidents: params.historical_incidents,
        satelliteChange: params.satellite_change
      })
    });
    if (!res.ok) {
      throw new Error('Failed to fetch risk explanation from backend.');
    }
    const data = await res.json();
    return `${data.primaryTriggers} ${data.geotechnicalInstability} Recommended next step: ${data.recommendedMitigation}`;
  },

  async generateAdvisoryBulletin(params: AIAdvisoryRequest): Promise<{ english: string; regional: string; assamese?: string }> {
    const sevMap: Record<string, 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL'> = {
      Information: 'LOW',
      Advisory: 'MODERATE',
      Warning: 'HIGH',
      Emergency: 'CRITICAL'
    };

    const res = await fetch(`${BASE_URL}/generate-alert`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        location: `${params.location}, ${params.district}`,
        severity: sevMap[params.severity] || 'HIGH',
        riskScore: params.risk_score,
        targetAudience: params.target_audience
      })
    });

    if (!res.ok) {
      throw new Error('Advisory draft service unavailable.');
    }
    const data = await res.json();
    return {
      english: data.english,
      regional: data.hindi,
      assamese: data.assamese
    };
  },

  async analyzeIncidentTriage(params: AITriageRequest): Promise<AITriageResult> {
    const res = await fetch(`${BASE_URL}/verify-report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: params.title,
        description: params.description,
        location: `${params.location}, ${params.district}, ${params.state}`,
        imageBase64: params.imageBase64
      })
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData?.error || 'Triage analysis unavailable.');
    }
    const data = await res.json();
    const sevUpper = data.severity || 'MODERATE';
    const assessedSeverity: AITriageResult['assessedSeverity'] =
      sevUpper === 'CRITICAL' ? 'Critical' : sevUpper === 'HIGH' ? 'High' : sevUpper === 'MODERATE' ? 'Moderate' : 'Low';

    return {
      assessedSeverity,
      confidenceScore: Number(data.confidence ?? 0),
      immediateActions: [
        data.recommendedAction || 'Assign to human review queue for qualified geological inspection.'
      ],
      publicAdvisory: `Preliminary triage flagged potential features (${(data.detectedFeatures || []).join(', ')}). Awaiting expert field verification.`,
      technicalAnalysis: data.disclaimer || 'Preliminary AI visual flagging only — requires expert verification.',
      isLandslideRelated: Boolean(data.isLandslideRelated),
      detectedFeatures: data.detectedFeatures || [],
      requiresHumanReview: true,
      verificationStatus: data.verificationStatus || 'Preliminary Visual Flags — Requires Expert Verification',
      disclaimer: data.disclaimer || 'AI visual flags do not constitute confirmed geological evidence.'
    };
  },

  async askDisasterCopilot(
    userQuery: string,
    context?: { selectedState?: string }
  ): Promise<CopilotReply> {
    const res = await fetch(`${BASE_URL}/copilot`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: userQuery,
        selectedState: context?.selectedState || 'All States'
      })
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData?.error || 'Copilot service unavailable.');
    }
    return await res.json();
  }
};
