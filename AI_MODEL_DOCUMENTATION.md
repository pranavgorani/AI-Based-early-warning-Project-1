# TERRAVION AI — Heuristic Risk Model Documentation

**Model Identifier:** `terravion-heuristic-v2.0`  
**Model Type:** Transparent Weighted Geotechnical & Meteorological Heuristic (Experimental)  
**Source File:** [server/services/riskPredictionService.ts](server/services/riskPredictionService.ts)

---

## 1. Scientific Integrity Disclosure
`terravion-heuristic-v2.0` is a **deterministic, weighted scoring formula**, **not** a trained machine-learning classifier (Random Forest / XGBoost). It does **not** claim validated AUC/precision/recall scores, calibrated failure probabilities, or exact landslide occurrence timestamps. It is intended for comparative susceptibility exploration and research prototyping.

---

## 2. Validated Input Ranges & Defaults (`VALID_BOUNDS`)

| Parameter | Valid Bounds | Unit | Fallback Default (if missing) |
| :--- | :--- | :--- | :--- |
| `rainfallIntensity` | `0 – 150` | `mm/hr` | `12` |
| `cumulativeRainfall` | `0 – 600` | `mm` | `45` |
| `forecastRainfall` | `0 – 300` | `mm` | `25` |
| `soilMoisture` | `0 – 100` | `%` | `55` |
| `slope` | `0 – 75` | `°` | `28` |
| `elevation` | `0 – 6000` | `m` | `1000` |
| `historicalIncidents` | `0 – 100` | `events` | `4` |
| `geologicalRisk` | `0 – 100` | `idx` | `50` |
| `satelliteChange` | `0 – 100` | `idx` | `15` |
| `populationExposure` | `0 – 500000` | `residents` | `5000` |
| `roadProximityMeters` | `0 – 10000` | `m` | `150` |
| `sensorAnomalies` | `0 – 50` | `nodes` | `0` |

Missing or non-finite inputs are recorded in `missingInputs[]` and lower `dataReliability` (`HIGH` if 0 missing, `MODERATE` if 1–3 missing, `LOW` if >3 missing).

---

## 3. Scoring Equations

### Physical Hazard Index (`hazardScore`, 0–100)
Normalized sub-scores (`0–100`):
- `nRainInt = min(100, (rainfallIntensity / 50) * 100)` — weight `0.18`
- `nRainCum = min(100, (cumulativeRainfall / 200) * 100)` — weight `0.24`
- `nRainFcst = min(100, (forecastRainfall / 150) * 100)` — weight `0.08`
- `nMoisture = soilMoisture` — weight `0.20`
- `nSlope = min(100, (slope / 48) * 100)` — weight `0.16`
- `nGeo = geologicalRisk` — weight `0.08`
- `nSat = satelliteChange` — weight `0.06`

Plus explicit bounded non-linear coupling bonus when `soilMoisture > 78%` AND `slope > 32°` (max `+8` points):
`couplingBonus = min(8, ((soilMoisture - 78) / 22) * 4 + ((slope - 32) / 16) * 4)`

### Exposure & Recurrence Index (`exposureScore`, 0–100)
- `nHist = min(100, (historicalIncidents / 25) * 100)` — weight `0.40`
- `nPop = min(100, (populationExposure / 35000) * 100)` — weight `0.25`
- `nRoad = min(100, max(0, (1 - roadProximityMeters / 500) * 100))` — weight `0.20`
- `nAnomaly = min(100, sensorAnomalies * 25)` — weight `0.15`

### Composite Heuristic Score (`riskScore`, 0–100)
$$\text{riskScore} = \text{round}(\text{clamp}_{0..100}(0.80 \times \text{hazardScore} + 0.20 \times \text{exposureScore}))$$

### Default Classification Thresholds (Configurable by Super Admin)
- `0 – 25`: `LOW` (*Baseline Stability*)
- `26 – 50`: `MODERATE` (*Moderate Heuristic Susceptibility*)
- `51 – 75`: `HIGH` (*Elevated Heuristic Susceptibility*)
- `76 – 100`: `CRITICAL` (*Severe Heuristic Susceptibility*)

---

## 4. Known Limitations
1. Heuristic weights are domain-inspired baselines rather than coefficients fitted to a labeled NER landslide inventory.
2. Spatial slope geometry, lithological bedding planes, pore-water drainage time lags, and vegetation root cohesion are only coarsely proxied.
3. All outputs should be interpreted alongside local geotechnical field inspections before making public-safety decisions.
