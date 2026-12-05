/**
 * TERRAVION AI — Transparent Experimental Heuristic Geotechnical Risk Engine
 *
 * IMPORTANT SCIENTIFIC INTEGRITY DISCLOSURE:
 * This service implements a deterministic, weighted multi-factor heuristic model
 * (`terravion-heuristic-v2.0`) with separate Hazard and Exposure indicators.
 * It is NOT a trained machine-learning classifier (Random Forest / XGBoost) and
 * does NOT claim validated accuracy, AUC, or exact landslide occurrence times.
 */

export interface RiskInputFeatures {
  rainfallIntensity?: number; // mm/hr (0 - 150)
  cumulativeRainfall?: number; // mm in 24h-72h (0 - 600)
  forecastRainfall?: number; // mm predicted next 24h (0 - 300)
  soilMoisture?: number; // % volumetric saturation (0 - 100)
  slope?: number; // degrees (0 - 75)
  elevation?: number; // meters (0 - 6000)
  historicalIncidents?: number; // documented event count (0 - 100)
  geologicalRisk?: number; // 0 - 100 lithology/weathering index
  satelliteChange?: number; // 0 - 100 deformation/NDVI loss index
  populationExposure?: number; // exposed residents count
  roadProximityMeters?: number; // distance to road cut (meters)
  sensorAnomalies?: number; // count of anomalous sensors nearby
}

export interface RiskThresholds {
  low: number; // upper bound for LOW (default 25)
  moderate: number; // upper bound for MODERATE (default 50)
  high: number; // upper bound for HIGH (default 75)
  critical: number; // upper bound for CRITICAL (default 100)
}

export interface FactorAttribution {
  factor: string;
  rawInput: string;
  weight: number;
  normalizedScore: number; // 0-100
  weightedPoints: number;
  sharePct: number; // sums to 100
  isDefaulted: boolean;
}

export interface RiskPredictionResult {
  riskScore: number; // 0-100 composite susceptibility index
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  hazardScore: number; // 0-100 physical hazard trigger & terrain susceptibility
  exposureScore: number; // 0-100 population, infrastructure & recurrence exposure
  susceptibilityLabel: string;
  contributingFactors: string[];
  factorAttribution: FactorAttribution[];
  recommendedAction: string;
  advisoryHorizon: string;
  modelVersion: string;
  modelType: string;
  provenance: string;
  dataReliability: 'HIGH' | 'MODERATE' | 'LOW';
  missingInputs: string[];
  limitations: string[];
  timestamp: string;
}

const VALID_BOUNDS = {
  rainfallIntensity: { min: 0, max: 150, defaultVal: 12, unit: 'mm/hr', label: 'Rainfall Intensity' },
  cumulativeRainfall: { min: 0, max: 600, defaultVal: 45, unit: 'mm', label: '24h Cumulative Rainfall' },
  forecastRainfall: { min: 0, max: 300, defaultVal: 25, unit: 'mm', label: '24h Forecast Rainfall' },
  soilMoisture: { min: 0, max: 100, defaultVal: 55, unit: '%', label: 'Soil Moisture Saturation' },
  slope: { min: 0, max: 75, defaultVal: 28, unit: '°', label: 'Terrain Slope Angle' },
  elevation: { min: 0, max: 6000, defaultVal: 1000, unit: 'm', label: 'Elevation' },
  historicalIncidents: { min: 0, max: 100, defaultVal: 4, unit: 'events', label: 'Historical Incidents' },
  geologicalRisk: { min: 0, max: 100, defaultVal: 50, unit: 'idx', label: 'Geological Friability' },
  satelliteChange: { min: 0, max: 100, defaultVal: 15, unit: 'idx', label: 'Satellite Surface Change' },
  populationExposure: { min: 0, max: 500000, defaultVal: 5000, unit: 'residents', label: 'Population Exposure' },
  roadProximityMeters: { min: 0, max: 10000, defaultVal: 150, unit: 'm', label: 'Road Cut Proximity' },
  sensorAnomalies: { min: 0, max: 50, defaultVal: 0, unit: 'nodes', label: 'Sensor Anomalies' }
} as const;

function sanitizeInput(
  raw: number | undefined,
  key: keyof typeof VALID_BOUNDS,
  missingInputs: string[]
): { value: number; isDefaulted: boolean } {
  const spec = VALID_BOUNDS[key];
  if (raw === undefined || raw === null || !Number.isFinite(Number(raw))) {
    missingInputs.push(spec.label);
    return { value: spec.defaultVal, isDefaulted: true };
  }
  const clamped = Math.min(spec.max, Math.max(spec.min, Number(raw)));
  return { value: clamped, isDefaulted: false };
}

class RiskPredictionService {
  private thresholds: RiskThresholds = {
    low: 25,
    moderate: 50,
    high: 75,
    critical: 100
  };

  getThresholds(): RiskThresholds {
    return { ...this.thresholds };
  }

  updateThresholds(newThresholds: Partial<RiskThresholds>): RiskThresholds {
    const candidate = {
      low: Number.isFinite(Number(newThresholds.low)) ? Math.min(40, Math.max(10, Number(newThresholds.low))) : this.thresholds.low,
      moderate: Number.isFinite(Number(newThresholds.moderate)) ? Math.min(65, Math.max(25, Number(newThresholds.moderate))) : this.thresholds.moderate,
      high: Number.isFinite(Number(newThresholds.high)) ? Math.min(90, Math.max(50, Number(newThresholds.high))) : this.thresholds.high,
      critical: 100
    };
    if (candidate.low < candidate.moderate && candidate.moderate < candidate.high) {
      this.thresholds = candidate;
    }
    return { ...this.thresholds };
  }

  predict(rawFeatures: RiskInputFeatures): RiskPredictionResult {
    const missingInputs: string[] = [];

    const rainInt = sanitizeInput(rawFeatures.rainfallIntensity, 'rainfallIntensity', missingInputs);
    const rainCum = sanitizeInput(rawFeatures.cumulativeRainfall, 'cumulativeRainfall', missingInputs);
    const rainFcst = sanitizeInput(rawFeatures.forecastRainfall, 'forecastRainfall', missingInputs);
    const moisture = sanitizeInput(rawFeatures.soilMoisture, 'soilMoisture', missingInputs);
    const slope = sanitizeInput(rawFeatures.slope, 'slope', missingInputs);
    const hist = sanitizeInput(rawFeatures.historicalIncidents, 'historicalIncidents', missingInputs);
    const geo = sanitizeInput(rawFeatures.geologicalRisk, 'geologicalRisk', missingInputs);
    const sat = sanitizeInput(rawFeatures.satelliteChange, 'satelliteChange', missingInputs);
    const pop = sanitizeInput(rawFeatures.populationExposure, 'populationExposure', missingInputs);
    const roadDist = sanitizeInput(rawFeatures.roadProximityMeters, 'roadProximityMeters', missingInputs);
    const anomalies = sanitizeInput(rawFeatures.sensorAnomalies, 'sensorAnomalies', missingInputs);

    // Normalized 0-100 sub-scores using deterministic physical reference scales
    const nRainInt = Math.min(100, (rainInt.value / 50) * 100);
    const nRainCum = Math.min(100, (rainCum.value / 200) * 100);
    const nRainFcst = Math.min(100, (rainFcst.value / 150) * 100);
    const nMoisture = moisture.value; // already 0-100%
    const nSlope = Math.min(100, (slope.value / 48) * 100);
    const nGeo = geo.value;
    const nSat = sat.value;

    // Non-linear saturation-slope coupling term (kept explicit and bounded)
    const couplingBonus = moisture.value > 78 && slope.value > 32 ? Math.min(8, ((moisture.value - 78) / 22) * 4 + ((slope.value - 32) / 16) * 4) : 0;

    // Hazard Index (weights sum to 1.00)
    const hazardWeighted =
      nRainInt * 0.18 +
      nRainCum * 0.24 +
      nRainFcst * 0.08 +
      nMoisture * 0.20 +
      nSlope * 0.16 +
      nGeo * 0.08 +
      nSat * 0.06;
    const hazardScore = Math.round(Math.min(100, Math.max(0, hazardWeighted + couplingBonus)));

    // Exposure & Recurrence Index (weights sum to 1.00)
    const nHist = Math.min(100, (hist.value / 25) * 100);
    const nPop = Math.min(100, (pop.value / 35000) * 100);
    const nRoad = Math.min(100, Math.max(0, (1 - roadDist.value / 500) * 100));
    const nAnomaly = Math.min(100, anomalies.value * 25);

    const exposureScore = Math.round(
      Math.min(100, Math.max(0, nHist * 0.40 + nPop * 0.25 + nRoad * 0.20 + nAnomaly * 0.15))
    );

    // Composite Heuristic Risk Score: 80% Physical Hazard + 20% Exposure
    const riskScore = Math.round(Math.min(100, Math.max(0, hazardScore * 0.8 + exposureScore * 0.2)));

    let riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL' = 'LOW';
    let susceptibilityLabel = 'Baseline Stability';
    let advisoryHorizon = 'Routine Observation Window';

    if (riskScore > this.thresholds.high) {
      riskLevel = 'CRITICAL';
      susceptibilityLabel = 'Severe Heuristic Susceptibility';
      advisoryHorizon = 'Immediate Field Verification Window';
    } else if (riskScore > this.thresholds.moderate) {
      riskLevel = 'HIGH';
      susceptibilityLabel = 'Elevated Heuristic Susceptibility';
      advisoryHorizon = '12–24h Elevated Vigilance Window';
    } else if (riskScore > this.thresholds.low) {
      riskLevel = 'MODERATE';
      susceptibilityLabel = 'Moderate Heuristic Susceptibility';
      advisoryHorizon = '24–48h Monitoring Window';
    }

    // Auditable Factor Attribution (sums to 100% of contributed points)
    const rawAttribution = [
      {
        factor: '24h Cumulative Rainfall',
        rawInput: `${rainCum.value} mm`,
        weight: 0.192,
        normalizedScore: Math.round(nRainCum),
        weightedPoints: Number((nRainCum * 0.192).toFixed(2)),
        isDefaulted: rainCum.isDefaulted
      },
      {
        factor: 'Soil Moisture Saturation',
        rawInput: `${moisture.value}%`,
        weight: 0.16,
        normalizedScore: Math.round(nMoisture),
        weightedPoints: Number((nMoisture * 0.16).toFixed(2)),
        isDefaulted: moisture.isDefaulted
      },
      {
        factor: 'Rainfall Intensity',
        rawInput: `${rainInt.value} mm/hr`,
        weight: 0.144,
        normalizedScore: Math.round(nRainInt),
        weightedPoints: Number((nRainInt * 0.144).toFixed(2)),
        isDefaulted: rainInt.isDefaulted
      },
      {
        factor: 'Terrain Slope Angle',
        rawInput: `${slope.value}°`,
        weight: 0.128,
        normalizedScore: Math.round(nSlope),
        weightedPoints: Number((nSlope * 0.128).toFixed(2)),
        isDefaulted: slope.isDefaulted
      },
      {
        factor: 'Historical Landslide Recurrence',
        rawInput: `${hist.value} events`,
        weight: 0.08,
        normalizedScore: Math.round(nHist),
        weightedPoints: Number((nHist * 0.08).toFixed(2)),
        isDefaulted: hist.isDefaulted
      },
      {
        factor: 'Geological Friability Index',
        rawInput: `${geo.value}/100`,
        weight: 0.064,
        normalizedScore: Math.round(nGeo),
        weightedPoints: Number((nGeo * 0.064).toFixed(2)),
        isDefaulted: geo.isDefaulted
      },
      {
        factor: '24h Forecast Rainfall',
        rawInput: `${rainFcst.value} mm`,
        weight: 0.064,
        normalizedScore: Math.round(nRainFcst),
        weightedPoints: Number((nRainFcst * 0.064).toFixed(2)),
        isDefaulted: rainFcst.isDefaulted
      },
      {
        factor: 'Population & Road Exposure',
        rawInput: `${pop.value.toLocaleString()} / ${roadDist.value}m`,
        weight: 0.12,
        normalizedScore: Math.round((nPop * 0.55 + nRoad * 0.45)),
        weightedPoints: Number(((nPop * 0.55 + nRoad * 0.45) * 0.12).toFixed(2)),
        isDefaulted: pop.isDefaulted && roadDist.isDefaulted
      },
      {
        factor: 'Satellite Deformation / Sensor Anomalies',
        rawInput: `Sat ${sat.value} / ${anomalies.value} anom`,
        weight: 0.048,
        normalizedScore: Math.round(Math.min(100, nSat * 0.65 + nAnomaly * 0.35)),
        weightedPoints: Number((Math.min(100, nSat * 0.65 + nAnomaly * 0.35) * 0.048).toFixed(2)),
        isDefaulted: sat.isDefaulted && anomalies.isDefaulted
      }
    ];

    const totalPoints = rawAttribution.reduce((acc, item) => acc + item.weightedPoints, 0) || 1;
    const factorAttribution: FactorAttribution[] = rawAttribution.map(item => ({
      ...item,
      sharePct: Math.round((item.weightedPoints / totalPoints) * 100)
    }));

    const contributingFactors: string[] = [];
    if (rainCum.value >= 100) contributingFactors.push(`Elevated 24h cumulative rainfall (${rainCum.value} mm)`);
    if (rainInt.value >= 25) contributingFactors.push(`High short-term rainfall rate (${rainInt.value} mm/hr)`);
    if (moisture.value >= 75) contributingFactors.push(`High soil saturation (${moisture.value}%) increasing pore pressure`);
    if (slope.value >= 30) contributingFactors.push(`Steep slope geometry (${slope.value}°)`);
    if (hist.value >= 8) contributingFactors.push(`Recurring historical slip corridor (${hist.value} recorded events)`);
    if (anomalies.value > 0) contributingFactors.push(`${anomalies.value} active telemetry sensor anomalies flagged`);
    if (contributingFactors.length === 0) {
      contributingFactors.push('Hydrological and geotechnical inputs remain within baseline bounds.');
    }

    let recommendedAction = 'Continue routine automated monitoring; no elevated research trigger.';
    if (riskLevel === 'CRITICAL') {
      recommendedAction = 'Research Priority Critical: Recommend immediate geotechnical field verification and officer review before issuing any public advisory.';
    } else if (riskLevel === 'HIGH') {
      recommendedAction = 'Research Priority High: Increase monitoring cadence, inspect slope drainage, and prepare officer review draft.';
    } else if (riskLevel === 'MODERATE') {
      recommendedAction = 'Moderate Vigilance: Track 24h precipitation trends and verify local sensor health.';
    }

    const dataReliability: 'HIGH' | 'MODERATE' | 'LOW' =
      missingInputs.length === 0 ? 'HIGH' : missingInputs.length <= 4 ? 'MODERATE' : 'LOW';

    return {
      riskScore,
      riskLevel,
      hazardScore,
      exposureScore,
      susceptibilityLabel,
      contributingFactors,
      factorAttribution,
      recommendedAction,
      advisoryHorizon,
      modelVersion: 'terravion-heuristic-v2.0',
      modelType: 'Experimental Heuristic Geotechnical Model (Research Prototype)',
      provenance: 'Deterministic weighted physical-heuristic scoring (80% Hazard + 20% Exposure).',
      dataReliability,
      missingInputs,
      limitations: [
        'Heuristic weights are expert-defined research baselines, not learned from a cross-validated regional failure dataset.',
        'Outputs represent relative susceptibility scores (0-100), not calibrated failure probabilities or exact failure timestamps.',
        'Site-specific lithology, pore-water drainage, and anthropogenic slope cuts require field inspection by qualified geologists.'
      ],
      timestamp: new Date().toISOString()
    };
  }
}

export const riskPredictionService = new RiskPredictionService();
