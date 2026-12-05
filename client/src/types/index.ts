export type UserRole =
  | 'Super Admin'
  | 'District Administration'
  | 'Disaster Management Officer'
  | 'Field Official'
  | 'Citizen';

export type DataMode = 'LIVE' | 'DEMO' | 'OFFLINE';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  district: string;
  state: string;
  designation?: string;
  phone?: string;
  isDemoAccount?: boolean;
  created_at: string;
}

export type RiskLevel = 'Low Risk' | 'Moderate Risk' | 'High Risk' | 'Critical Risk';

export interface LocationData {
  id: string;
  name: string;
  district: string;
  state: string;
  latitude: number;
  longitude: number;
  elevation: number;
  slope_angle: number;
  soil_type: string;
  risk_level: RiskLevel;
  risk_score: number;
  rainfall_24h: number;
  soil_moisture_pct: number;
  population_at_risk: number;
  historical_incidents: number;
  last_updated: string;
  data_source?: string;
  why_at_risk?: string[];
  recommended_action?: string;
}

export type SensorType =
  | 'Soil Moisture Sensor'
  | 'Rain Gauge'
  | 'Ground Movement Sensor'
  | 'Tilt Sensor'
  | 'Vibration Sensor';

export interface SensorData {
  id: string;
  sensor_type: SensorType;
  location_id: string;
  location_name: string;
  district: string;
  state: string;
  latitude: number;
  longitude: number;
  status: 'Online' | 'Offline' | 'Warning';
  battery_level: number;
  current_reading: number;
  unit: string;
  alert_threshold: number;
  last_updated: string;
  last_seen_iso?: string;
  is_virtual_lab?: boolean;
  history?: Array<{ timestamp: string; value: number }>;
}

export interface FactorAttribution {
  factor: string;
  rawInput: string;
  weight: number;
  normalizedScore: number;
  weightedPoints: number;
  sharePct: number;
  isDefaulted: boolean;
}

export interface HeuristicEngineResult {
  riskScore: number;
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  hazardScore: number;
  exposureScore: number;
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

export interface RiskPrediction {
  id: string;
  location_id: string;
  location_name: string;
  district: string;
  state: string;
  risk_score: number;
  risk_category: RiskLevel;
  hazard_score?: number;
  exposure_score?: number;
  model_version?: string;
  data_reliability?: 'HIGH' | 'MODERATE' | 'LOW';
  missing_inputs?: string[];
  rainfall_intensity: number;
  cumulative_rainfall_24h: number;
  soil_moisture: number;
  slope_angle: number;
  elevation: number;
  contributing_factors: string[];
  recommended_action: string;
  time_window: string;
  created_at: string;
  engineResult?: HeuristicEngineResult;
}

export type IncidentSeverity = 'Low' | 'Moderate' | 'High' | 'Critical';
export type IncidentStatus =
  | 'Pending Verification'
  | 'Verified'
  | 'Under Investigation'
  | 'Response Initiated'
  | 'Resolved'
  | 'Rejected';
export type IssueType =
  | 'Land Cracks'
  | 'Slope Movement'
  | 'Landslide'
  | 'Blocked Road'
  | 'Flash Flood'
  | 'Infrastructure Damage';

export interface Incident {
  id: string;
  title: string;
  location: string;
  district: string;
  state: string;
  latitude: number;
  longitude: number;
  severity: IncidentSeverity;
  issue_type: IssueType;
  description: string;
  images: string[];
  reported_by: string;
  reporter_role: string;
  status: IncidentStatus;
  assigned_officer?: string;
  road_status: 'Open' | 'Partially Blocked' | 'Blocked' | 'Critical' | 'Unknown';
  people_affected: number;
  ai_preliminary_features?: string[];
  requires_expert_verification?: boolean;
  duplicate_warning?: string;
  created_at: string;
}

export type AlertSeverity = 'Information' | 'Advisory' | 'Warning' | 'Emergency';
export type AlertType =
  | 'Landslide Risk Alert'
  | 'Heavy Rainfall Warning'
  | 'Road Blockage Alert'
  | 'Sensor Failure'
  | 'Evacuation Advisory';
export type AlertWorkflowStatus =
  | 'Draft'
  | 'Pending Review'
  | 'Approved'
  | 'Rejected'
  | 'Active'
  | 'Acknowledged'
  | 'Resolved';

export interface Alert {
  id: string;
  title: string;
  message: string;
  severity: AlertSeverity;
  alert_type: AlertType;
  location: string;
  district: string;
  state: string;
  target_users: string;
  channels: ('SMS' | 'Mobile Push' | 'Email' | 'WhatsApp' | 'Local Siren')[];
  status: AlertWorkflowStatus;
  recommended_action: string;
  is_simulation?: boolean;
  reviewed_by?: string;
  reviewed_at?: string;
  expires_at?: string;
  audit_log?: Array<{ action: string; actor: string; timestamp: string; notes?: string }>;
  created_at: string;
}

export interface Road {
  id: string;
  road_name: string;
  highway_no: string;
  district: string;
  state: string;
  start_point: string;
  end_point: string;
  status: 'Open' | 'Partially Blocked' | 'Blocked' | 'Critical' | 'Unknown';
  risk_level: RiskLevel;
  blockage_cause?: string;
  estimated_clearance_time?: string;
  alternate_route?: string;
  last_inspection: string;
  data_verified?: boolean;
}

export interface EmergencyTeam {
  id: string;
  name: string;
  type: 'NDRF Battalion' | 'SDRF Unit' | 'QRT Medical' | 'Heavy Earthmovers' | 'Helicopter Air Wing';
  base_location: string;
  district: string;
  state: string;
  status: 'Available' | 'Deployed' | 'Standby' | 'En Route';
  personnel_count: number;
  vehicles: string;
  assigned_incident_id?: string;
  eta_minutes: number;
  contact_number: string;
}

export interface AnalyticsSummary {
  dataMode?: DataMode;
  timestamp?: string;
  kpis: {
    activeHighRiskZones: number;
    criticalAlerts: number;
    monitoredSensors: number;
    affectedRoads: number;
    rainfallRiskIndex: number;
    averageRiskScore?: number;
  };
  stateRiskDistribution: {
    state: string;
    low: number;
    moderate: number;
    high: number;
    critical: number;
  }[];
  monthlyIncidents: {
    month: string;
    incidents: number;
    rainfall_avg: number;
  }[];
  rainfallVsLandslideCorrelation: {
    rainfall: number;
    incidents: number;
    soil_moisture: number;
  }[];
  sensorBreakdown: {
    total: number;
    online: number;
    warning: number;
    offline: number;
  };
}
