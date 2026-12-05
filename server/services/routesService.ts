// Emergency Route Planning Service
// Clearly distinguishes verified demo corridor records from unverified corridors ("Route availability unknown").
import { healthCostService } from './healthCostService';
import { Road } from '../types';

export interface RouteCoordinate {
  lat: number;
  lng: number;
  name?: string;
  isHazardZone?: boolean;
}

export interface RouteOption {
  routeType: 'Standard Shortest Route' | 'Risk-Aware Emergency Detour';
  distanceKm: number;
  durationMinutes: number;
  riskExposureIndex: number;
  hazardExposureSeverity: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL' | 'UNKNOWN';
  blockedRoadSectionsDetected: string[];
  waypoints: RouteCoordinate[];
  advisory: string;
}

export interface EmergencyRoutePlan {
  origin: string;
  destination: string;
  avoidRiskZones: boolean;
  availabilityStatus: 'DEMO_CORRIDOR_AVAILABLE' | 'UNKNOWN';
  isSimulation: boolean;
  normalRoute: RouteOption | null;
  riskAwareRoute: RouteOption | null;
  blockedRoadsIdentified: Array<{ roadName: string; location: string; status: string; reason: string }>;
  recommendedRoute: string;
  timestamp: string;
  dataSource: string;
  disclaimer: string;
}

class RoutesService {
  async calculateEmergencyRoute(params: {
    origin: string;
    destination: string;
    avoidRiskZones?: boolean;
    roads?: Road[];
  }): Promise<EmergencyRoutePlan> {
    healthCostService.recordRouteRequest();

    const originName = (params.origin || '').trim();
    const destName = (params.destination || '').trim();
    const avoid = params.avoidRiskZones !== false;

    const currentRoads = params.roads || [];
    const blockedRoads = currentRoads
      .filter(r => r.status === 'Blocked' || r.status === 'Critical' || r.status === 'Partially Blocked')
      .map(r => ({
        roadName: `${r.road_name} (${r.highway_no})`,
        location: `${r.district}, ${r.state}`,
        status: r.status,
        reason: r.blockage_cause || 'Reported obstruction in sample dataset'
      }));

    // Check if the query targets our documented Tawang/Guwahati demo corridor
    const combined = `${originName} ${destName}`.toLowerCase();
    const isTawangDemoCorridor =
      combined.includes('tawang') || combined.includes('sela') || combined.includes('guwahati');

    if (!originName || !destName || !isTawangDemoCorridor) {
      return {
        origin: originName || 'Unspecified Origin',
        destination: destName || 'Unspecified Destination',
        avoidRiskZones: avoid,
        availabilityStatus: 'UNKNOWN',
        isSimulation: true,
        normalRoute: null,
        riskAwareRoute: null,
        blockedRoadsIdentified: blockedRoads,
        recommendedRoute: 'Route availability unknown',
        timestamp: new Date().toISOString(),
        dataSource: 'No live road-routing provider connected',
        disclaimer:
          'Route availability unknown: Live highway status and turn-by-turn routing telemetry are not connected for this corridor. Verify road status with local authorities before travel.'
      };
    }

    const normalWaypoints: RouteCoordinate[] = [
      { lat: 26.18, lng: 91.74, name: 'Guwahati Hub' },
      { lat: 26.71, lng: 92.12, name: 'Mangaldai Transit' },
      { lat: 27.2, lng: 92.42, name: 'Bhalukpong Gate' },
      { lat: 27.36, lng: 92.24, name: 'Bomdila Ridge' },
      { lat: 27.5, lng: 92.1, name: 'Sela Pass (Sample Hazard Zone)', isHazardZone: true },
      { lat: 27.58, lng: 91.86, name: 'Tawang Sector' }
    ];

    const riskAwareWaypoints: RouteCoordinate[] = [
      { lat: 26.18, lng: 91.74, name: 'Guwahati Hub' },
      { lat: 26.71, lng: 92.12, name: 'Mangaldai Transit' },
      { lat: 27.15, lng: 92.05, name: 'Kalaktang Corridor (Illustrative Bypass)' },
      { lat: 27.32, lng: 92.0, name: 'Rupa Low-Gradient Sector' },
      { lat: 27.45, lng: 91.95, name: 'Dirang Valley Sector' },
      { lat: 27.58, lng: 91.86, name: 'Tawang Sector' }
    ];

    const normalRoute: RouteOption = {
      routeType: 'Standard Shortest Route',
      distanceKm: 442,
      durationMinutes: 620,
      riskExposureIndex: 86,
      hazardExposureSeverity: 'CRITICAL',
      blockedRoadSectionsDetected: blockedRoads.slice(0, 2).map(b => `${b.roadName}: ${b.reason}`),
      waypoints: normalWaypoints,
      advisory: 'Demo Scenario Warning: Primary shortest path intersects simulated slope hazard sections.'
    };

    const riskAwareRoute: RouteOption = {
      routeType: 'Risk-Aware Emergency Detour',
      distanceKm: 486,
      durationMinutes: 570,
      riskExposureIndex: 28,
      hazardExposureSeverity: 'LOW',
      blockedRoadSectionsDetected: [],
      waypoints: riskAwareWaypoints,
      advisory:
        'Illustrative Demo Detour only — live road clearance is NOT verified. Confirm physical accessibility with local road authorities.'
    };

    return {
      origin: originName,
      destination: destName,
      avoidRiskZones: avoid,
      availabilityStatus: 'DEMO_CORRIDOR_AVAILABLE',
      isSimulation: true,
      normalRoute,
      riskAwareRoute,
      blockedRoadsIdentified: blockedRoads,
      recommendedRoute: 'Risk-Aware Emergency Detour (Demo Scenario)',
      timestamp: new Date().toISOString(),
      dataSource: 'TERRAVION Topological Demo Corridor Graph (Unverified Live Status)',
      disclaimer:
        'Simulation / Demo Corridor: Road safety status is illustrative and cannot be verified in real time without an authorized live traffic/BRO feed.'
    };
  }
}

export const routesService = new RoutesService();
