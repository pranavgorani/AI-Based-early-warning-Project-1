// Virtual Sensor Laboratory & Telemetry Abstraction Layer
// Note: No physical IoT hardware bus is connected; nodes represent isolated virtual telemetry samples.

export type SensorType =
  | 'soil_moisture'
  | 'rain_gauge'
  | 'tilt_sensor'
  | 'vibration_sensor'
  | 'temperature'
  | 'humidity';

export type SensorHealthStatus = 'NORMAL' | 'WARNING' | 'CRITICAL' | 'OFFLINE';

export interface NormalizedSensor {
  sensorId: string;
  type: SensorType;
  latitude: number;
  longitude: number;
  value: number;
  unit: string;
  threshold: number;
  status: SensorHealthStatus;
  batteryPct: number;
  locationName: string;
  district: string;
  state: string;
  timestamp: string;
  anomalyDetected: boolean;
  isVirtualLab: boolean;
  history: Array<{ timestamp: string; value: number }>;
}

const nowMinusMinutes = (mins: number) => new Date(Date.now() - mins * 60000).toISOString();

class IoTService {
  private sensors: NormalizedSensor[] = [
    {
      sensorId: 'IOT-SM-01',
      type: 'soil_moisture',
      latitude: 25.27,
      longitude: 91.73,
      value: 88,
      unit: '%',
      threshold: 80,
      status: 'CRITICAL',
      batteryPct: 92,
      locationName: 'Cherrapunji Escarpment',
      district: 'East Khasi Hills',
      state: 'Meghalaya',
      timestamp: nowMinusMinutes(3),
      anomalyDetected: true,
      isVirtualLab: true,
      history: [
        { timestamp: nowMinusMinutes(60), value: 79 },
        { timestamp: nowMinusMinutes(45), value: 82 },
        { timestamp: nowMinusMinutes(30), value: 85 },
        { timestamp: nowMinusMinutes(15), value: 87 },
        { timestamp: nowMinusMinutes(3), value: 88 }
      ]
    },
    {
      sensorId: 'IOT-TL-02',
      type: 'tilt_sensor',
      latitude: 27.58,
      longitude: 91.86,
      value: 1.42,
      unit: '°',
      threshold: 1.2,
      status: 'WARNING',
      batteryPct: 88,
      locationName: 'Tawang Sela Ridge',
      district: 'Tawang',
      state: 'Arunachal Pradesh',
      timestamp: nowMinusMinutes(5),
      anomalyDetected: true,
      isVirtualLab: true,
      history: [
        { timestamp: nowMinusMinutes(60), value: 1.05 },
        { timestamp: nowMinusMinutes(45), value: 1.12 },
        { timestamp: nowMinusMinutes(30), value: 1.24 },
        { timestamp: nowMinusMinutes(15), value: 1.35 },
        { timestamp: nowMinusMinutes(5), value: 1.42 }
      ]
    },
    {
      sensorId: 'IOT-RG-03',
      type: 'rain_gauge',
      latitude: 27.33,
      longitude: 88.61,
      value: 28.4,
      unit: 'mm/hr',
      threshold: 25,
      status: 'WARNING',
      batteryPct: 95,
      locationName: 'Gangtok 9th Mile Cut',
      district: 'Gangtok',
      state: 'Sikkim',
      timestamp: nowMinusMinutes(2),
      anomalyDetected: true,
      isVirtualLab: true,
      history: [
        { timestamp: nowMinusMinutes(60), value: 14.0 },
        { timestamp: nowMinusMinutes(45), value: 18.2 },
        { timestamp: nowMinusMinutes(30), value: 22.1 },
        { timestamp: nowMinusMinutes(15), value: 26.8 },
        { timestamp: nowMinusMinutes(2), value: 28.4 }
      ]
    },
    {
      sensorId: 'IOT-VB-04',
      type: 'vibration_sensor',
      latitude: 25.17,
      longitude: 93.02,
      value: 4.8,
      unit: 'mm/s',
      threshold: 4.0,
      status: 'CRITICAL',
      batteryPct: 79,
      locationName: 'Haflong Rail Pass',
      district: 'Dima Hasao',
      state: 'Assam',
      timestamp: nowMinusMinutes(6),
      anomalyDetected: true,
      isVirtualLab: true,
      history: [
        { timestamp: nowMinusMinutes(60), value: 2.1 },
        { timestamp: nowMinusMinutes(45), value: 2.9 },
        { timestamp: nowMinusMinutes(30), value: 3.4 },
        { timestamp: nowMinusMinutes(15), value: 4.2 },
        { timestamp: nowMinusMinutes(6), value: 4.8 }
      ]
    },
    {
      sensorId: 'IOT-SM-05',
      type: 'soil_moisture',
      latitude: 23.73,
      longitude: 92.71,
      value: 68,
      unit: '%',
      threshold: 80,
      status: 'NORMAL',
      batteryPct: 84,
      locationName: 'Aizawl Laipuitlang',
      district: 'Aizawl',
      state: 'Mizoram',
      timestamp: nowMinusMinutes(4),
      anomalyDetected: false,
      isVirtualLab: true,
      history: [
        { timestamp: nowMinusMinutes(60), value: 64 },
        { timestamp: nowMinusMinutes(45), value: 65 },
        { timestamp: nowMinusMinutes(30), value: 66 },
        { timestamp: nowMinusMinutes(15), value: 67 },
        { timestamp: nowMinusMinutes(4), value: 68 }
      ]
    },
    {
      sensorId: 'IOT-SM-06',
      type: 'soil_moisture',
      latitude: 25.67,
      longitude: 94.11,
      value: 0,
      unit: '%',
      threshold: 75,
      status: 'OFFLINE',
      batteryPct: 4,
      locationName: 'Kohima Bypass Curve',
      district: 'Kohima',
      state: 'Nagaland',
      timestamp: nowMinusMinutes(380),
      anomalyDetected: false,
      isVirtualLab: true,
      history: [
        { timestamp: nowMinusMinutes(440), value: 61 },
        { timestamp: nowMinusMinutes(420), value: 61 },
        { timestamp: nowMinusMinutes(400), value: 60 },
        { timestamp: nowMinusMinutes(380), value: 0 }
      ]
    }
  ];

  getAllSensors(): NormalizedSensor[] {
    return [...this.sensors];
  }

  getAnomalies(): NormalizedSensor[] {
    return this.sensors.filter(
      s => s.status === 'CRITICAL' || s.status === 'WARNING' || s.status === 'OFFLINE' || s.anomalyDetected
    );
  }

  recordReading(reading: Partial<NormalizedSensor>): NormalizedSensor {
    const existingIndex = this.sensors.findIndex(s => s.sensorId === reading.sensorId);
    const nowIso = new Date().toISOString();
    if (existingIndex >= 0) {
      const prev = this.sensors[existingIndex];
      const nextVal = reading.value !== undefined ? Number(reading.value) : prev.value;
      const nextThresh = reading.threshold !== undefined ? Number(reading.threshold) : prev.threshold;
      const breached = nextVal >= nextThresh;
      const nextStatus: SensorHealthStatus =
        reading.status || (breached ? 'CRITICAL' : nextVal >= nextThresh * 0.85 ? 'WARNING' : 'NORMAL');

      const nextHistory = [...prev.history, { timestamp: nowIso, value: nextVal }].slice(-12);

      this.sensors[existingIndex] = {
        ...prev,
        ...reading,
        value: nextVal,
        threshold: nextThresh,
        status: nextStatus,
        anomalyDetected: breached,
        timestamp: nowIso,
        history: nextHistory
      };
      return this.sensors[existingIndex];
    }

    const val = Number(reading.value ?? 50);
    const threshold = Number(reading.threshold ?? 75);
    const created: NormalizedSensor = {
      sensorId: reading.sensorId || `IOT-LAB-${Date.now().toString().slice(-4)}`,
      type: reading.type || 'soil_moisture',
      latitude: Number(reading.latitude ?? 26.2),
      longitude: Number(reading.longitude ?? 92.9),
      value: val,
      unit: reading.unit || '%',
      threshold,
      status: reading.status || (val >= threshold ? 'CRITICAL' : 'NORMAL'),
      batteryPct: Number(reading.batteryPct ?? 100),
      locationName: reading.locationName || 'Virtual Sensor Lab Node',
      district: reading.district || 'Kamrup',
      state: reading.state || 'Assam',
      timestamp: nowIso,
      anomalyDetected: val >= threshold,
      isVirtualLab: true,
      history: [{ timestamp: nowIso, value: val }]
    };

    this.sensors.unshift(created);
    return created;
  }
}

export const iotService = new IoTService();
