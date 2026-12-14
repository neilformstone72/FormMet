// ============================================================================
// CUSTOM CAR WORKSHOP ENGINEERING MATH — PART A (REFS 35–38)
// Ref 35: Universal Propshaft & Driveline Swap Calculator
// Ref 36: Radiator, Intercooler & Oil Cooler Sizing
// Ref 37: Intake Plenum, Velocity Stack & Runner Length
// Ref 38: Pedal Box & Hydraulic Clutch Sizing
// ============================================================================

import type { EngineeringAssumptionRow } from '../types/engineering';

export type CustomWorkshopToolIdA =
  | 'propshaft-driveline-swap'
  | 'cooling-intercooler-sizing'
  | 'intake-plenum-runner'
  | 'pedal-box-clutch';

// ============================================================================
// REF 35: UNIVERSAL PROPSHAFT & DRIVELINE SWAP CALCULATOR
// ============================================================================

export type PropshaftTubeMaterialId =
  | 'dom-1020'
  | 'chromoly-4130'
  | 'alloy-6061-t6'
  | 'carbon-composite';

export type UJointSeriesId =
  | 'english-1100'
  | 'spicer-1310'
  | 'spicer-1330'
  | 'spicer-1350'
  | 'spicer-1410';

export interface PropshaftSwapInput {
  presetName: string;
  flangeToFlangeMm: number; // Horizontal distance from gearbox output seal/flange to diff pinion flange
  verticalDropMm: number; // Vertical height difference (gearbox higher than diff = positive)
  lateralOffsetMm: number; // Side-to-side offset between gearbox & diff centerlines
  gearboxSlopeDeg: number; // Gearbox tailshaft angle pointing DOWN towards rear (+ = nose up / tail down)
  pinionSlopeDeg: number; // Diff pinion nose pointing UP towards front (+ = nose up)
  suspensionSquatDeg: number; // Pinion nose climb under full-throttle wrap-up (deg)
  slipYokeAllowanceMm: number; // Front yoke + weld yoke + rear flange yoke deduction (mm)
  tubeOdMm: number;
  tubeWallMm: number;
  materialId: PropshaftTubeMaterialId;
  uJointSeries: UJointSeriesId;
  maxEngineRpm: number;
  topGearRatio: number; // Overdrive ratio (e.g. 0.74 or 0.82) for peak shaft RPM
  firstGearRatio: number; // Lowest gear ratio for peak torque load
  peakEngineTorqueNm: number;
}

export interface PropshaftSwapResult {
  centerToCenterLengthMm: number;
  tubeCutLengthMm: number;
  shaftSlopeDeg: number;
  frontJointAngleDeg: number;
  rearJointAngleDeg: number;
  rearJointUnderLoadDeg: number;
  phaseCancellationErrorDeg: number;
  loadedCancellationErrorDeg: number;
  recommendedPinionSlopeDeg: number;
  pinionShimCorrectionDeg: number;
  peakPropshaftRpm: number;
  criticalWhirlRpm: number;
  safeOperatingRpm: number; // 80% of critical speed
  whirlSafetyFactor: number;
  peakPropshaftTorqueNm: number;
  tubeYieldTorqueNm: number;
  tubeTorqueSafetyFactor: number;
  uJointContinuousLimitNm: number;
  uJointPeakLimitNm: number;
  uJointOk: boolean;
  shaftMassKg: number;
  status: 'safe' | 'caution' | 'critical';
  warnings: string[];
  notes: string[];
}

export const PROPSHAFT_MATERIALS: Record<
  PropshaftTubeMaterialId,
  {
    name: string;
    eGpa: number;
    densityKgM3: number;
    shearYieldMpa: number;
  }
> = {
  'dom-1020': {
    name: '1020 DOM Steel Tube',
    eGpa: 205,
    densityKgM3: 7850,
    shearYieldMpa: 290,
  },
  'chromoly-4130': {
    name: '4130 Chromoly (Normalized)',
    eGpa: 205,
    densityKgM3: 7850,
    shearYieldMpa: 390,
  },
  'alloy-6061-t6': {
    name: '6061-T6 Seamless Aluminum',
    eGpa: 69,
    densityKgM3: 2700,
    shearYieldMpa: 185,
  },
  'carbon-composite': {
    name: 'Filament-Wound Carbon Fiber',
    eGpa: 130,
    densityKgM3: 1580,
    shearYieldMpa: 340,
  },
};

export const UJOINT_SERIES_SPECS: Record<
  UJointSeriesId,
  {
    name: string;
    capDiaMm: number;
    spanMm: number;
    continuousNm: number;
    peakYieldNm: number;
    maxWorkingDeg: number;
    yokeDeductionMm: number;
  }
> = {
  'english-1100': {
    name: 'Hardy Spicer 1100 / Ford English',
    capDiaMm: 23.8,
    spanMm: 61.3,
    continuousNm: 450,
    peakYieldNm: 1450,
    maxWorkingDeg: 3.0,
    yokeDeductionMm: 148,
  },
  'spicer-1310': {
    name: 'Spicer 1310 Series (Classic / Type 9)',
    capDiaMm: 27.0,
    spanMm: 81.8,
    continuousNm: 760,
    peakYieldNm: 2170,
    maxWorkingDeg: 3.5,
    yokeDeductionMm: 162,
  },
  'spicer-1330': {
    name: 'Spicer 1330 Series (Mid-Power)',
    capDiaMm: 27.0,
    spanMm: 92.1,
    continuousNm: 980,
    peakYieldNm: 2650,
    maxWorkingDeg: 3.5,
    yokeDeductionMm: 168,
  },
  'spicer-1350': {
    name: 'Spicer 1350 Series (V8 / Rally / Drift)',
    capDiaMm: 30.2,
    spanMm: 92.1,
    continuousNm: 1380,
    peakYieldNm: 3800,
    maxWorkingDeg: 3.0,
    yokeDeductionMm: 178,
  },
  'spicer-1410': {
    name: 'Spicer 1410 Series (High-Angle / 800+ HP)',
    capDiaMm: 30.2,
    spanMm: 106.4,
    continuousNm: 1620,
    peakYieldNm: 4650,
    maxWorkingDeg: 4.5,
    yokeDeductionMm: 186,
  },
};

export interface PropshaftSwapPreset {
  id: string;
  label: string;
  input: PropshaftSwapInput;
}

export const PROPSHAFT_SWAP_PRESETS: PropshaftSwapPreset[] = [
  {
    id: 'escort-type9-atlas',
    label: 'Escort Mk2 · Duratec / Type-9 → Atlas',
    input: {
      presetName: 'Escort Mk2 Duratec / Type-9 → Atlas',
      flangeToFlangeMm: 1215,
      verticalDropMm: 52,
      lateralOffsetMm: 8,
      gearboxSlopeDeg: 3.0,
      pinionSlopeDeg: 2.0,
      suspensionSquatDeg: 1.2,
      slipYokeAllowanceMm: 162,
      tubeOdMm: 63.5,
      tubeWallMm: 2.0,
      materialId: 'dom-1020',
      uJointSeries: 'spicer-1310',
      maxEngineRpm: 7800,
      topGearRatio: 0.82,
      firstGearRatio: 2.98,
      peakEngineTorqueNm: 255,
    },
  },
  {
    id: 'e36-ls-t56',
    label: 'BMW E36 / E46 · LS3 / T56 → 210 Diff',
    input: {
      presetName: 'BMW E36 LS3 / T56 → 210 Diff',
      flangeToFlangeMm: 1340,
      verticalDropMm: 38,
      lateralOffsetMm: 12,
      gearboxSlopeDeg: 2.5,
      pinionSlopeDeg: 2.2,
      suspensionSquatDeg: 0.4,
      slipYokeAllowanceMm: 178,
      tubeOdMm: 88.9,
      tubeWallMm: 3.18,
      materialId: 'alloy-6061-t6',
      uJointSeries: 'spicer-1350',
      maxEngineRpm: 6800,
      topGearRatio: 0.50,
      firstGearRatio: 2.66,
      peakEngineTorqueNm: 575,
    },
  },
  {
    id: 'muscle-ls-ford9',
    label: 'Classic Muscle · LS / T56 → Ford 9" Leaf',
    input: {
      presetName: 'Classic Muscle LS / T56 → Ford 9"',
      flangeToFlangeMm: 1410,
      verticalDropMm: 64,
      lateralOffsetMm: 10,
      gearboxSlopeDeg: 3.2,
      pinionSlopeDeg: 1.5,
      suspensionSquatDeg: 2.0,
      slipYokeAllowanceMm: 178,
      tubeOdMm: 76.2,
      tubeWallMm: 2.1,
      materialId: 'chromoly-4130',
      uJointSeries: 'spicer-1350',
      maxEngineRpm: 6600,
      topGearRatio: 0.74,
      firstGearRatio: 2.97,
      peakEngineTorqueNm: 610,
    },
  },
  {
    id: 's14-2jz-cd009',
    label: 'S14 / Drift · 2JZ / CD009 → R200 Diff',
    input: {
      presetName: 'S14 2JZ / CD009 → R200 Diff',
      flangeToFlangeMm: 1185,
      verticalDropMm: 30,
      lateralOffsetMm: 6,
      gearboxSlopeDeg: 2.0,
      pinionSlopeDeg: 1.8,
      suspensionSquatDeg: 0.3,
      slipYokeAllowanceMm: 178,
      tubeOdMm: 88.9,
      tubeWallMm: 3.18,
      materialId: 'alloy-6061-t6',
      uJointSeries: 'spicer-1350',
      maxEngineRpm: 8000,
      topGearRatio: 0.79,
      firstGearRatio: 3.79,
      peakEngineTorqueNm: 740,
    },
  },
];

export function createDefaultPropshaftSwapInput(): PropshaftSwapInput {
  return { ...PROPSHAFT_SWAP_PRESETS[0].input };
}

export function calculatePropshaftSwap(input: PropshaftSwapInput): PropshaftSwapResult {
  const mat = PROPSHAFT_MATERIALS[input.materialId];
  const uj = UJOINT_SERIES_SPECS[input.uJointSeries];

  const Lh = Math.max(300, input.flangeToFlangeMm);
  const dz = input.verticalDropMm;
  const dy = input.lateralOffsetMm;
  const centerToCenterLengthMm = Math.hypot(Lh, dz, dy);
  const tubeCutLengthMm = Math.max(120, centerToCenterLengthMm - input.slipYokeAllowanceMm);

  const vertSlopeDeg = (Math.atan2(dz, Lh) * 180) / Math.PI;
  const latSlopeDeg = (Math.atan2(dy, Lh) * 180) / Math.PI;
  const shaftSlopeDeg = (Math.atan2(Math.hypot(dz, dy), Lh) * 180) / Math.PI;

  // Compound U-joint working angles (Z-layout: gearbox points down +, diff points up +)
  // Vertical angle difference at front: |shaftVertSlope - gearboxSlope|
  // Vertical angle difference at rear:  |shaftVertSlope - pinionSlope|
  const frontVert = vertSlopeDeg - input.gearboxSlopeDeg;
  const rearVertStatic = vertSlopeDeg - input.pinionSlopeDeg;
  const rearVertLoaded = vertSlopeDeg - (input.pinionSlopeDeg + input.suspensionSquatDeg);

  const frontJointAngleDeg = Math.hypot(frontVert, latSlopeDeg);
  const rearJointAngleDeg = Math.hypot(rearVertStatic, latSlopeDeg);
  const rearJointUnderLoadDeg = Math.hypot(rearVertLoaded, latSlopeDeg);

  const phaseCancellationErrorDeg = Math.abs(frontJointAngleDeg - rearJointAngleDeg);
  const loadedCancellationErrorDeg = Math.abs(frontJointAngleDeg - rearJointUnderLoadDeg);

  // Ideal static pinion nose-up angle = gearboxSlopeDeg - suspensionSquatDeg
  // so under load, pinionSlope + squat == gearboxSlope (parallel axes -> equal angles!)
  const recommendedPinionSlopeDeg = input.gearboxSlopeDeg - input.suspensionSquatDeg;
  const pinionShimCorrectionDeg = recommendedPinionSlopeDeg - input.pinionSlopeDeg;

  // Critical whirling speed (simply supported hollow circular tube):
  // N_cr = (30 / pi) * (pi / L)^2 * sqrt((E * I) / (rho * A))
  // Since I / A = (OD^2 + ID^2) / 16:
  const odM = Math.max(0.03, input.tubeOdMm / 1000);
  const idM = Math.max(0.01, (input.tubeOdMm - 2 * input.tubeWallMm) / 1000);
  const L_m = Math.max(0.3, centerToCenterLengthMm / 1000);
  const E_Pa = mat.eGpa * 1e9;
  const rGyrationM = Math.sqrt((odM * odM + idM * idM) / 16);
  const criticalWhirlRpm =
    (30 / Math.PI) * Math.pow(Math.PI / L_m, 2) * rGyrationM * Math.sqrt(E_Pa / mat.densityKgM3);
  const safeOperatingRpm = criticalWhirlRpm * 0.8;

  const topRatio = Math.max(0.35, input.topGearRatio);
  const peakPropshaftRpm = input.maxEngineRpm / topRatio;
  const whirlSafetyFactor = criticalWhirlRpm / Math.max(1, peakPropshaftRpm);

  // Peak torque in 1st gear
  const peakPropshaftTorqueNm = input.peakEngineTorqueNm * Math.max(1, input.firstGearRatio);
  const J_m4 = (Math.PI / 32) * (Math.pow(odM, 4) - Math.pow(idM, 4));
  const tubeYieldTorqueNm = (mat.shearYieldMpa * 1e6 * J_m4) / (odM / 2);
  const tubeTorqueSafetyFactor = tubeYieldTorqueNm / Math.max(1, peakPropshaftTorqueNm);
  const uJointOk = peakPropshaftTorqueNm <= uj.peakYieldNm;

  const areaM2 = (Math.PI / 4) * (odM * odM - idM * idM);
  const tubeMassKg = areaM2 * (tubeCutLengthMm / 1000) * mat.densityKgM3;
  const yokeAndJointMassKg = 2.1; // Typical slip yoke + weld yokes + 2x U-joints
  const shaftMassKg = tubeMassKg + yokeAndJointMassKg;

  const warnings: string[] = [];
  const notes: string[] = [];

  if (whirlSafetyFactor < 1.25) {
    warnings.push(
      `Critical speed margin too low (${whirlSafetyFactor.toFixed(2)}×). Increase tube OD, switch to 6061-T6/Carbon, or use a 2-piece center-bearing shaft.`
    );
  }
  if (loadedCancellationErrorDeg > 1.0) {
    warnings.push(
      `Loaded U-joint angle mismatch is ${loadedCancellationErrorDeg.toFixed(1)}° (limit ≤ 1.0°). Expect high-speed driveline booming/vibration — shim pinion ${pinionShimCorrectionDeg >= 0 ? 'nose UP' : 'nose DOWN'} by ${Math.abs(pinionShimCorrectionDeg).toFixed(1)}°.`
    );
  }
  if (frontJointAngleDeg > uj.maxWorkingDeg || rearJointUnderLoadDeg > uj.maxWorkingDeg) {
    warnings.push(
      `Operating U-joint angle exceeds ${uj.maxWorkingDeg.toFixed(1)}° continuous high-RPM limit for ${uj.name}.`
    );
  }
  if (frontJointAngleDeg < 0.5 || rearJointAngleDeg < 0.5) {
    notes.push(
      'Joint angle < 0.5°: ensure at least 0.5°–1.0° offset so needle rollers rotate and do not brinell races.'
    );
  }
  if (!uJointOk) {
    warnings.push(
      `1st-gear shock torque (${Math.round(peakPropshaftTorqueNm)} Nm) exceeds ${uj.name} peak rating (${uj.peakYieldNm} Nm). Step up U-joint series.`
    );
  }
  if (tubeTorqueSafetyFactor < 1.5) {
    warnings.push(
      `Tube torsional safety factor (${tubeTorqueSafetyFactor.toFixed(2)}×) is below 1.5× for clutch-kick / launch loads.`
    );
  }

  notes.push(
    `Confirm 20–25 mm slip-yoke plunge clearance at ride height so suspension compression cannot bottom the gearbox output shaft.`
  );
  notes.push(
    `Keep front and rear weld yokes clocked strictly in-phase (0° twist) on the tube before TIG/MIG welding.`
  );

  const status: PropshaftSwapResult['status'] =
    whirlSafetyFactor < 1.15 || !uJointOk || tubeTorqueSafetyFactor < 1.2 || loadedCancellationErrorDeg > 2.0
      ? 'critical'
      : warnings.length > 0
      ? 'caution'
      : 'safe';

  return {
    centerToCenterLengthMm,
    tubeCutLengthMm,
    shaftSlopeDeg,
    frontJointAngleDeg,
    rearJointAngleDeg,
    rearJointUnderLoadDeg,
    phaseCancellationErrorDeg,
    loadedCancellationErrorDeg,
    recommendedPinionSlopeDeg,
    pinionShimCorrectionDeg,
    peakPropshaftRpm,
    criticalWhirlRpm,
    safeOperatingRpm,
    whirlSafetyFactor,
    peakPropshaftTorqueNm,
    tubeYieldTorqueNm,
    tubeTorqueSafetyFactor,
    uJointContinuousLimitNm: uj.continuousNm,
    uJointPeakLimitNm: uj.peakYieldNm,
    uJointOk,
    shaftMassKg,
    status,
    warnings,
    notes,
  };
}

// ============================================================================
// REF 36: RADIATOR, INTERCOOLER & OIL COOLER SIZING
// ============================================================================

export type InductionFuelType =
  | 'na-gas'
  | 'turbo-gas'
  | 'supercharged-gas'
  | 'e85-turbo';

export type CoolingDutyCycle =
  | 'fast-road'
  | 'track-day'
  | 'endurance-race'
  | 'rally-drift';

export type IntercoolerCoreType = 'bar-plate' | 'tube-fin' | 'water-to-air';

export interface CoolingSizingInput {
  targetHp: number;
  inductionType: InductionFuelType;
  dutyCycle: CoolingDutyCycle;
  boostBar: number; // Gauge boost pressure (bar); ignored if NA
  ambientTempC: number;
  ambientPressureKpa?: number; // ISO 2533 default 101.325 kPa
  compressorEfficiencyPct?: number; // SAE J1723 default 72% turbo / 64% SC
  coolantDeltaTK?: number; // SAE J1393 default 7.5 K
  radCoreWidthMm: number;
  radCoreHeightMm: number;
  radCoreThickMm: number;
  radRows: 1 | 2 | 3;
  fanCfm: number;
  icCoreWidthMm: number;
  icCoreHeightMm: number;
  icCoreThickMm: number;
  icCoreType: IntercoolerCoreType;
  oilCoolerWidthMm: number;
  oilCoolerRows: number;
  verifiedParameters?: boolean;
}

export interface CoolingSizingResult {
  engineShaftKw: number;
  ambientPressureKpa: number;
  coolantHeatRejectKw: number;
  coolantHeatRejectBtuHr: number;
  oilHeatRejectKw: number;
  radFrontalAreaCm2: number;
  radRequiredAreaCm2: number;
  radCapacityMarginPct: number;
  recommendedPumpLpm: number;
  recommendedFanM3S: number;
  recommendedFanCfm: number;
  fanMarginPct: number;
  radHeaderInletMm: number;
  isBoosted: boolean;
  compressorOutletTempC: number;
  icOutletTempC: number;
  icThermalEfficiencyPct: number;
  icCoreVolumeL: number;
  icRequiredVolumeL: number;
  icPressureDropBar: number;
  icMarginPct: number;
  oilCoolerAreaCm2: number;
  oilRequiredRows: number;
  recommendedOilAnSize: string;
  oilMarginPct: number;
  parameterAssumptions: EngineeringAssumptionRow[];
  warnings: string[];
  recommendations: string[];
}

export function createDefaultCoolingSizingInput(): CoolingSizingInput {
  return {
    targetHp: 380,
    inductionType: 'turbo-gas',
    dutyCycle: 'track-day',
    boostBar: 1.0,
    ambientTempC: 25,
    ambientPressureKpa: 101.325,
    compressorEfficiencyPct: 72,
    coolantDeltaTK: 7.5,
    radCoreWidthMm: 620,
    radCoreHeightMm: 380,
    radCoreThickMm: 52,
    radRows: 2,
    fanCfm: 2200,
    icCoreWidthMm: 600,
    icCoreHeightMm: 300,
    icCoreThickMm: 76,
    icCoreType: 'bar-plate',
    oilCoolerWidthMm: 330,
    oilCoolerRows: 19,
    verifiedParameters: false,
  };
}

export function calculateCoolingSizing(input: CoolingSizingInput): CoolingSizingResult {
  const hp = Math.max(40, input.targetHp);
  const engineKw = hp * 0.745699872;
  const ambientPressureKpa = Math.max(60, Math.min(115, input.ambientPressureKpa ?? 101.325));
  const coolantDeltaTK = Math.max(4.0, Math.min(15.0, input.coolantDeltaTK ?? 7.5));
  const defaultCompEffPct = input.inductionType === 'supercharged-gas' ? 64 : 72;
  const compEffPct = Math.max(50, Math.min(86, input.compressorEfficiencyPct ?? defaultCompEffPct));
  const compEff = compEffPct / 100;

  // Heat rejection fraction of shaft power into coolant & oil
  const coolantRejectRatio: Record<InductionFuelType, number> = {
    'na-gas': 0.68,
    'turbo-gas': 0.80,
    'supercharged-gas': 0.84,
    'e85-turbo': 0.71, // Latent heat of vaporization cools chamber
  };
  const oilRejectRatio: Record<InductionFuelType, number> = {
    'na-gas': 0.14,
    'turbo-gas': 0.20,
    'supercharged-gas': 0.18,
    'e85-turbo': 0.18,
  };
  const dutyMult: Record<CoolingDutyCycle, number> = {
    'fast-road': 0.85,
    'track-day': 1.05,
    'endurance-race': 1.22,
    'rally-drift': 1.28, // High power at lower forward airflow speed
  };

  // Ambient temperature + air-density altitude derate (ISO 2533)
  const tAmbK = input.ambientTempC + 273.15;
  const densityRatio = (ambientPressureKpa / 101.325) * (298.15 / tAmbK);
  const altitudeDerate = 1 / Math.max(0.7, Math.min(1.15, densityRatio));
  const ambientFactor =
    (1 + Math.max(-0.15, (input.ambientTempC - 25) * 0.015)) * Math.sqrt(altitudeDerate);
  const coolantHeatRejectKw = engineKw * coolantRejectRatio[input.inductionType] * dutyMult[input.dutyCycle] * ambientFactor;
  const coolantHeatRejectBtuHr = coolantHeatRejectKw * 3412.14;
  const oilHeatRejectKw = engineKw * oilRejectRatio[input.inductionType] * dutyMult[input.dutyCycle] * ambientFactor;

  // Radiator core heat transfer capability (W/cm² frontal area scaled by thickness & rows)
  const radFrontalAreaCm2 = (input.radCoreWidthMm * input.radCoreHeightMm) / 100;
  const thickFactor = Math.min(1.42, 0.72 + (input.radCoreThickMm / 50) * 0.34);
  const rowFactor = input.radRows === 1 ? 0.92 : input.radRows === 2 ? 1.08 : 1.15;
  const specificFluxKwPerCm2 = 0.088 * thickFactor * rowFactor;
  const radRequiredAreaCm2 = coolantHeatRejectKw / specificFluxKwPerCm2;
  const radCapacityMarginPct = ((radFrontalAreaCm2 - radRequiredAreaCm2) / Math.max(1, radRequiredAreaCm2)) * 100;

  // Coolant flow rate for target ΔT across radiator (cp = 3.80 kJ/kg·K for 70/30 water/glycol, ASTM D3306)
  const recommendedPumpLpm = (coolantHeatRejectKw / (3.8 * coolantDeltaTK)) * 60;

  // Electric fan volumetric airflow requirement (SI m³/s + CFM display)
  const fanCfmBase = coolantHeatRejectKw * (input.dutyCycle === 'rally-drift' ? 11.5 : 8.5);
  const recommendedFanCfm = Math.round(fanCfmBase / 50) * 50;
  const recommendedFanM3S = Number((recommendedFanCfm * 0.0004719474).toFixed(3));
  const fanMarginPct = ((input.fanCfm - recommendedFanCfm) / Math.max(1, recommendedFanCfm)) * 100;

  const radHeaderInletMm = hp < 200 ? 32 : hp < 400 ? 38 : 45;

  // Intercooler sizing (strict SI ambient pressure bar = ambientPressureKpa / 100)
  const isBoosted = input.inductionType !== 'na-gas';
  const pAmbBar = ambientPressureKpa / 100;
  const pressureRatio = isBoosted ? (pAmbBar + Math.max(0.1, input.boostBar)) / pAmbBar : 1;
  const gamma = 1.4;
  const compOutK =
    tAmbK * (1 + (Math.pow(pressureRatio, (gamma - 1) / gamma) - 1) / compEff);
  const compressorOutletTempC = compOutK - 273.15;

  const icCoreVolumeL =
    (input.icCoreWidthMm * input.icCoreHeightMm * input.icCoreThickMm) / 1e6;
  const hpPerLiterCore =
    input.icCoreType === 'water-to-air' ? 68 : input.icCoreType === 'bar-plate' ? 30 : 25;
  const icRequiredVolumeL = isBoosted ? (hp / hpPerLiterCore) * dutyMult[input.dutyCycle] : 0;
  const icMarginPct = isBoosted
    ? ((icCoreVolumeL - icRequiredVolumeL) / Math.max(0.1, icRequiredVolumeL)) * 100
    : 100;

  const baseEff =
    input.icCoreType === 'water-to-air' ? 0.84 : input.icCoreType === 'bar-plate' ? 0.78 : 0.74;
  const sizeAdj = isBoosted ? Math.max(0.75, Math.min(1.08, Math.pow(icCoreVolumeL / Math.max(0.1, icRequiredVolumeL), 0.25))) : 1;
  const icThermalEfficiencyPct = isBoosted ? Math.min(92, baseEff * sizeAdj * 100) : 0;
  const icOutletTempC = isBoosted
    ? compressorOutletTempC - (compressorOutletTempC - input.ambientTempC) * (icThermalEfficiencyPct / 100)
    : input.ambientTempC;

  // Approximate core pressure drop (bar)
  const chargeFlowAreaCm2 = (input.icCoreHeightMm * input.icCoreThickMm) / 100;
  const icPressureDropBar = isBoosted
    ? Math.max(0.02, Math.min(0.35, (hp / Math.max(60, chargeFlowAreaCm2)) * (input.icCoreType === 'bar-plate' ? 0.042 : 0.032)))
    : 0;

  // Oil cooler sizing (Setrab / Mocal matrix ~ 7.6 mm pitch per row)
  const oilCoreHeightMm = input.oilCoolerRows * 7.6 + 14;
  const oilCoolerAreaCm2 = (input.oilCoolerWidthMm * oilCoreHeightMm) / 100;
  const requiredOilAreaCm2 = oilHeatRejectKw / 0.062;
  const oilRequiredRows = Math.max(
    7,
    Math.ceil(((requiredOilAreaCm2 * 100) / Math.max(150, input.oilCoolerWidthMm) - 14) / 7.6)
  );
  const oilMarginPct = ((oilCoolerAreaCm2 - requiredOilAreaCm2) / Math.max(1, requiredOilAreaCm2)) * 100;
  const recommendedOilAnSize = hp < 220 ? 'AN-8' : hp < 500 ? 'AN-10' : 'AN-12';

  const statusTag: 'verified' | 'assumed' = input.verifiedParameters ? 'verified' : 'assumed';
  const parameterAssumptions: EngineeringAssumptionRow[] = [
    { parameter: 'Engine Shaft Power', symbol: 'P_shaft', value: `${engineKw.toFixed(1)} (${hp} hp)`, siUnit: 'kW', standard: 'ISO 1585 / SAE J1349', source: 'verified' },
    { parameter: 'Ambient Barometric Pressure', symbol: 'P_amb', value: ambientPressureKpa.toFixed(3), siUnit: 'kPa', standard: 'ISO 2533 (ISA)', source: statusTag },
    { parameter: 'Ambient Air Temperature', symbol: 'T_amb', value: `${tAmbK.toFixed(2)} (${input.ambientTempC} °C)`, siUnit: 'K', standard: 'ISO 2533', source: statusTag },
    { parameter: 'Coolant Specific Heat (70/30)', symbol: 'c_p,cool', value: '3.80', siUnit: 'kJ/(kg·K)', standard: 'ASTM D3306 / SAE J1034', source: 'constant' },
    { parameter: 'Radiator Target ΔT', symbol: 'ΔT_rad', value: coolantDeltaTK.toFixed(1), siUnit: 'K', standard: 'SAE J1393', source: statusTag },
    { parameter: 'Compressor Adiabatic Efficiency', symbol: 'η_c', value: isBoosted ? `${compEff.toFixed(2)} (${compEffPct}%)` : 'N/A', siUnit: '—', standard: 'SAE J1723', source: statusTag },
  ];

  const warnings: string[] = [];
  const recommendations: string[] = [];

  if (!input.verifiedParameters) {
    warnings.push(
      `Using ISA default ambient pressure (${ambientPressureKpa.toFixed(1)} kPa) and ${coolantDeltaTK.toFixed(1)} K radiator ΔT — verify for high-altitude or tropical track duty.`
    );
  }
  if (radCapacityMarginPct < 0) {
    warnings.push(
      `Radiator frontal area is ${Math.abs(radCapacityMarginPct).toFixed(0)}% undersized for ${input.dutyCycle} duty at ${input.ambientTempC}°C ambient.`
    );
  }
  if (fanMarginPct < -10) {
    warnings.push(
      `Electric fan airflow (${input.fanCfm} CFM) is below ${recommendedFanCfm} CFM (${recommendedFanM3S} m³/s) target — fit a sealed full-core aluminum shroud with high-static-pressure SPAL/Maradyne fans.`
    );
  }
  if (isBoosted && icMarginPct < 0) {
    warnings.push(
      `Intercooler core volume (${icCoreVolumeL.toFixed(1)} L) is undersized for ${hp} HP; expect heat soak and elevated IAT (${icOutletTempC.toFixed(0)}°C).`
    );
  }
  if (isBoosted && icPressureDropBar > 0.14) {
    warnings.push(
      `High intercooler pressure drop (${icPressureDropBar.toFixed(2)} bar). Increase core height or thickness to open charge-side flow area.`
    );
  }
  if (oilMarginPct < 0) {
    warnings.push(
      `Oil cooler (${input.oilCoolerRows}-row) is undersized; step up to at least a ${oilRequiredRows}-row ${input.oilCoolerWidthMm} mm wide core with an 80–85°C thermostat.`
    );
  }

  recommendations.push(
    `Seal perimeter gaps around radiator & intercooler with alloy ducting — unsealed gaps bypass up to 40% of core airflow.`
  );
  recommendations.push(
    `Target bonnet/wheel-arch heat extraction outlet area ≥ 1.1–1.3× front bumper grille inlet area to lower under-bonnet pressure.`
  );
  if (input.radCoreThickMm >= 56 && input.dutyCycle === 'rally-drift') {
    recommendations.push(
      `Cores over 56 mm thick need high static-pressure fans and a tight shroud to pull air at low vehicle speeds.`
    );
  }

  return {
    engineShaftKw: Number(engineKw.toFixed(1)),
    ambientPressureKpa,
    coolantHeatRejectKw,
    coolantHeatRejectBtuHr,
    oilHeatRejectKw,
    radFrontalAreaCm2,
    radRequiredAreaCm2,
    radCapacityMarginPct,
    recommendedPumpLpm,
    recommendedFanM3S,
    recommendedFanCfm,
    fanMarginPct,
    radHeaderInletMm,
    isBoosted,
    compressorOutletTempC,
    icOutletTempC,
    icThermalEfficiencyPct,
    icCoreVolumeL,
    icRequiredVolumeL,
    icPressureDropBar,
    icMarginPct,
    oilCoolerAreaCm2,
    oilRequiredRows,
    recommendedOilAnSize,
    oilMarginPct,
    parameterAssumptions,
    warnings,
    recommendations,
  };
}

// ============================================================================
// REF 37: INTAKE PLENUM, VELOCITY STACK & RUNNER LENGTH CALCULATOR
// ============================================================================

export type IntakeArchitecture =
  | 'na-itb'
  | 'na-plenum'
  | 'turbo-plenum'
  | 'supercharged-plenum';

export interface IntakePlenumInput {
  cylinders: number;
  displacementCc: number;
  architecture: IntakeArchitecture;
  targetPeakPowerRpm: number;
  targetPeakTorqueRpm: number;
  harmonicOrder: 2 | 3 | 4;
  intakeValvesPerCyl: 1 | 2;
  intakeValveDiaMm: number;
  headPortLengthMm: number;
  camAdvertisedDurationDeg: number;
  intakeAirTempC: number;
  plenumVolumeRatio: number; // e.g., 1.25× displacement for NA, 0.75–1.0× for turbo
}

export interface IntakeHarmonicRow {
  harmonic: number;
  totalLengthMm: number;
  externalRunnerMm: number;
  tunedRpm: number;
  note: string;
}

export interface IntakePlenumResult {
  cylinderDisplacementCc: number;
  speedOfSoundMs: number;
  totalTunedLengthMm: number;
  externalRunnerLengthMm: number;
  recommendedRunnerIdMm: number;
  runnerCrossSectionMm2: number;
  meanGasVelocityMs: number;
  velocityStackFlareRadiusMm: number;
  velocityStackLipOdMm: number;
  velocityStackClearanceToWallMm: number;
  recommendedPlenumVolumeL: number;
  recommendedPlenumVolumeCuIn: number;
  recommendedThrottleBodyMm: number;
  harmonicTable: IntakeHarmonicRow[];
  warnings: string[];
  notes: string[];
}

export function createDefaultIntakePlenumInput(): IntakePlenumInput {
  return {
    cylinders: 4,
    displacementCc: 1998,
    architecture: 'na-itb',
    targetPeakPowerRpm: 7600,
    targetPeakTorqueRpm: 6000,
    harmonicOrder: 3,
    intakeValvesPerCyl: 2,
    intakeValveDiaMm: 35.0,
    headPortLengthMm: 108,
    camAdvertisedDurationDeg: 284,
    intakeAirTempC: 30,
    plenumVolumeRatio: 1.35,
  };
}

export function calculateIntakePlenum(input: IntakePlenumInput): IntakePlenumResult {
  const cyls = Math.max(1, Math.round(input.cylinders));
  const dispCc = Math.max(250, input.displacementCc);
  const cylinderDisplacementCc = dispCc / cyls;

  // Speed of sound in air: c = sqrt(gamma * R * T)
  const tempK = input.intakeAirTempC + 273.15;
  const speedOfSoundMs = Math.sqrt(1.4 * 287.05 * tempK);

  // Effective acoustic reflective wave tuning (Blair / Vizard reflective organ-pipe equation):
  // Effective valve-closed reflection window theta_eff ≈ 720 - camDuration_deg (approx 360-480 deg)
  // Using standard reflective wave timing:
  // L_eff (m) = (theta_pulse_deg * c) / (12 * N_rpm * harmonicOrder)
  // where theta_pulse_deg accounts for effective intake event (720 - 0.5 * camDur - 90 ≈ 485°)
  const effectivePulseDeg = Math.max(320, Math.min(540, 620 - input.camAdvertisedDurationDeg * 0.48));
  const rpmPower = Math.max(2500, input.targetPeakPowerRpm);

  const calcLenForHarmonic = (h: number, rpm: number) => {
    const lMeters = (effectivePulseDeg * speedOfSoundMs) / (12 * rpm * h);
    return lMeters * 1000;
  };

  const totalTunedLengthMm = calcLenForHarmonic(input.harmonicOrder, rpmPower);
  // End-correction (~0.5 * runnerDia) is baked into effective acoustic length
  const externalRunnerLengthMm = Math.max(30, totalTunedLengthMm - input.headPortLengthMm);

  // Runner ID sizing for optimal peak-power mean gas velocity (target ~95 m/s NA, ~75 m/s boosted)
  const isBoosted =
    input.architecture === 'turbo-plenum' || input.architecture === 'supercharged-plenum';
  const targetVelocityMs = isBoosted ? 76 : 96;
  // Volume flow per cylinder during intake stroke (~180° crank = 0.5 rev -> time = 30 / RPM)
  // Peak mean induction flow rate Q = (V_cyl * VE) / (30 / RPM)
  const ve = isBoosted ? 0.96 : 1.06;
  const volFlowM3s = ((cylinderDisplacementCc * 1e-6) * ve) / (30 / rpmPower);
  const areaM2 = volFlowM3s / targetVelocityMs;
  const idealRunnerIdMm = Math.sqrt((4 * areaM2) / Math.PI) * 1000;

  // Cross-check against intake valve curtain area (typically runner area ≈ 80–90% of valve head area)
  const valveAreaMm2 = input.intakeValvesPerCyl * Math.PI * Math.pow(input.intakeValveDiaMm / 2, 2);
  const valveMatchedDiaMm = Math.sqrt((4 * valveAreaMm2 * 0.82) / Math.PI);
  const recommendedRunnerIdMm = Number(((idealRunnerIdMm * 0.65 + valveMatchedDiaMm * 0.35)).toFixed(1));
  const runnerCrossSectionMm2 = Math.PI * Math.pow(recommendedRunnerIdMm / 2, 2);
  const meanGasVelocityMs = volFlowM3s / (runnerCrossSectionMm2 * 1e-6);

  // Bellmouth velocity stack geometry (Blair elliptical full-radius lip: R ≈ 0.25 * ID, OD ≈ 1.50 * ID)
  const velocityStackFlareRadiusMm = Number((recommendedRunnerIdMm * 0.25).toFixed(1));
  const velocityStackLipOdMm = Number((recommendedRunnerIdMm + 2 * velocityStackFlareRadiusMm).toFixed(1));
  // Minimum wall/roof clearance above bellmouth lip ≈ 0.75 * runner ID (never < 25 mm)
  const velocityStackClearanceToWallMm = Math.max(25, Number((recommendedRunnerIdMm * 0.75).toFixed(0)));

  // Plenum volume
  const effectivePlenumRatio =
    input.architecture === 'na-itb' ? Math.max(1.5, input.plenumVolumeRatio) : input.plenumVolumeRatio;
  const recommendedPlenumVolumeL = (dispCc / 1000) * effectivePlenumRatio;
  const recommendedPlenumVolumeCuIn = recommendedPlenumVolumeL * 61.0237;

  // Throttle body diameter
  let recommendedThrottleBodyMm: number;
  if (input.architecture === 'na-itb') {
    // Individual throttle butterfly ≈ 1.04–1.08 × runner ID
    recommendedThrottleBodyMm = Math.round(recommendedRunnerIdMm * 1.05);
  } else {
    // Single plenum TB sized for ~1.18–1.35× single runner area (4 cyl) up to ~2.1× (V8)
    const cylScale = Math.sqrt(Math.max(1.2, cyls * 0.42));
    recommendedThrottleBodyMm = Math.round(recommendedRunnerIdMm * cylScale * (isBoosted ? 0.92 : 1.02));
  }

  const harmonicTable: IntakeHarmonicRow[] = [2, 3, 4].map((h) => {
    const tot = calcLenForHarmonic(h, rpmPower);
    return {
      harmonic: h,
      totalLengthMm: tot,
      externalRunnerMm: Math.max(0, tot - input.headPortLengthMm),
      tunedRpm: rpmPower,
      note:
        h === 2
          ? 'Strongest ram pulse — long runner (check bonnet/chassis clearance)'
          : h === 3
          ? 'Best all-round motorsport packaging & strong top-end ram wave'
          : 'Compact high-RPM / turbo manifold runner — weaker low-end wave',
    };
  });

  const warnings: string[] = [];
  const notes: string[] = [];

  if (externalRunnerLengthMm < 55) {
    warnings.push(
      `External runner length (${externalRunnerLengthMm.toFixed(0)} mm) is very short for 4th/high harmonic — consider stepping to 2nd or 3rd harmonic.`
    );
  }
  if (totalTunedLengthMm > 480) {
    warnings.push(
      `Total tuned length (${totalTunedLengthMm.toFixed(0)} mm) is long for tight engine bays — check strut-tower / brake-servo clearance or step up one harmonic order.`
    );
  }
  if (meanGasVelocityMs > 112) {
    warnings.push(
      `Calculated mean port velocity (${meanGasVelocityMs.toFixed(0)} m/s) approaches sonic choke limit (>115 m/s) — enlarge runner taper or valve diameter.`
    );
  }
  if (isBoosted && input.plenumVolumeRatio > 1.3) {
    notes.push(
      'Large boosted plenum volume (>1.3× displacement) smooths cylinder distribution but slightly increases off-boost throttle lag.'
    );
  }

  notes.push(
    `Include a 1.5°–3.0° gentle runner taper from velocity stack bellmouth down to cylinder head port entry for ~4–6% flow gain.`
  );
  notes.push(
    `Keep at least ${velocityStackClearanceToWallMm} mm clearance between velocity stack bellmouth lip and airbox/plenum wall.`
  );

  return {
    cylinderDisplacementCc,
    speedOfSoundMs,
    totalTunedLengthMm,
    externalRunnerLengthMm,
    recommendedRunnerIdMm,
    runnerCrossSectionMm2,
    meanGasVelocityMs,
    velocityStackFlareRadiusMm,
    velocityStackLipOdMm,
    velocityStackClearanceToWallMm,
    recommendedPlenumVolumeL,
    recommendedPlenumVolumeCuIn,
    recommendedThrottleBodyMm,
    harmonicTable,
    warnings,
    notes,
  };
}

// ============================================================================
// REF 38: PEDAL BOX & HYDRAULIC CLUTCH SIZING
// ============================================================================

export type ClutchSlaveArchitecture = 'external-fork' | 'concentric-csc';

export interface PedalBoxClutchInput {
  pedalRatio: number; // Mechanical ratio (e.g. 5.5 to 6.5)
  maxPedalTravelMm: number; // Footpad full stroke (typically 125–145 mm)
  masterBoreIn: number; // Standard Girling/Wilwood/AP bores: 0.625, 0.700, 0.750, 0.8125, 0.875
  masterMaxStrokeMm: number; // Internal master piston stroke limit (usually 28–32 mm)
  slaveType: ClutchSlaveArchitecture;
  slaveBoreMm: number; // External slave bore (e.g. 22.2 mm = 7/8")
  cscAnnularAreaMm2: number; // Concentric slave effective area (e.g. 580–820 mm²)
  forkLeverRatio: number; // External release fork ratio (slave arm / bearing arm, typically 1.3–1.6)
  bearingLoadN: number; // Diaphragm finger peak release load (typical 1800–3600 N)
  requiredBearingTravelMm: number; // Required release bearing stroke for clean disengagement (8–12 mm)
  freePlayMm: number; // Air gap / take-up clearance before fingers contact (1.0–2.5 mm)
  maxOverstrokeMm: number; // Max safe bearing travel before diaphragm fingers hit disc hub
}

export interface MasterBoreComparisonRow {
  boreIn: number;
  boreMm: number;
  bearingStrokeMm: number;
  pedalForceN: number;
  linePressureBar: number;
  verdict: string;
}

export interface PedalBoxClutchResult {
  masterBoreMm: number;
  masterAreaMm2: number;
  masterStrokeUsedMm: number;
  slaveAreaMm2: number;
  hydraulicRatio: number;
  totalMechanicalAdvantage: number;
  slaveStrokeMm: number;
  bearingStrokeMm: number;
  effectiveReleaseTravelMm: number; // After subtracting free play
  disengagesCleanly: boolean;
  overstrokesClutch: boolean;
  pedalStopTravelMm: number; // Recommended pedal stop-bolt stroke to prevent over-stroking
  pedalForceN: number;
  pedalForceLbf: number;
  linePressureBar: number;
  linePressurePsi: number;
  fluidDisplacedCc: number;
  recommendedBoreIn: number;
  boreComparison: MasterBoreComparisonRow[];
  warnings: string[];
  notes: string[];
}

export const STANDARD_CLUTCH_MASTER_BORES_IN = [0.625, 0.70, 0.75, 0.8125, 0.875];

export function createDefaultPedalBoxClutchInput(): PedalBoxClutchInput {
  return {
    pedalRatio: 6.0,
    maxPedalTravelMm: 135,
    masterBoreIn: 0.70,
    masterMaxStrokeMm: 30,
    slaveType: 'concentric-csc',
    slaveBoreMm: 22.2,
    cscAnnularAreaMm2: 645,
    forkLeverRatio: 1.45,
    bearingLoadN: 2400,
    requiredBearingTravelMm: 9.5,
    freePlayMm: 1.5,
    maxOverstrokeMm: 13.0,
  };
}

export function calculatePedalBoxClutch(input: PedalBoxClutchInput): PedalBoxClutchResult {
  const pedalRatio = Math.max(3.5, input.pedalRatio);
  const slaveAreaMm2 =
    input.slaveType === 'concentric-csc'
      ? Math.max(200, input.cscAnnularAreaMm2)
      : Math.PI * Math.pow(Math.max(12, input.slaveBoreMm) / 2, 2);
  const forkRatio = input.slaveType === 'concentric-csc' ? 1.0 : Math.max(0.8, input.forkLeverRatio);

  const evalForBore = (boreIn: number) => {
    const boreMm = boreIn * 25.4;
    const masterAreaMm2 = Math.PI * Math.pow(boreMm / 2, 2);
    const rawMasterStrokeMm = input.maxPedalTravelMm / pedalRatio;
    const masterStrokeUsedMm = Math.min(input.masterMaxStrokeMm, rawMasterStrokeMm);
    const hydraulicRatio = slaveAreaMm2 / masterAreaMm2;
    // Slave stroke = masterStroke / hydraulicRatio; bearing stroke = slaveStroke / forkRatio
    const slaveStrokeMm = masterStrokeUsedMm / hydraulicRatio;
    const bearingStrokeMm = slaveStrokeMm / forkRatio;
    const effectiveReleaseTravelMm = Math.max(0, bearingStrokeMm - input.freePlayMm);
    // Force: bearingLoad / forkRatio = slaveForce; masterForce = slaveForce / hydraulicRatio; pedalForce = masterForce / pedalRatio
    // Account for ~92% hydraulic seal + pivot efficiency
    const slaveForceN = input.bearingLoadN / forkRatio;
    const linePressureMpa = slaveForceN / slaveAreaMm2; // N/mm² = MPa
    const linePressureBar = linePressureMpa * 10;
    const pedalForceN = slaveForceN / (hydraulicRatio * pedalRatio * 0.92);
    return {
      boreMm,
      masterAreaMm2,
      rawMasterStrokeMm,
      masterStrokeUsedMm,
      hydraulicRatio,
      slaveStrokeMm,
      bearingStrokeMm,
      effectiveReleaseTravelMm,
      linePressureBar,
      pedalForceN,
    };
  };

  const cur = evalForBore(input.masterBoreIn);
  const totalMechanicalAdvantage = pedalRatio * cur.hydraulicRatio * forkRatio;
  const disengagesCleanly = cur.effectiveReleaseTravelMm >= input.requiredBearingTravelMm;
  const overstrokesClutch = cur.bearingStrokeMm > input.maxOverstrokeMm;

  // Recommended pedal stop stroke to cap bearing travel at required + freePlay + 1.0 mm safety margin (without exceeding maxOverstroke)
  const targetBearingTotalMm = Math.min(
    input.maxOverstrokeMm - 0.5,
    input.requiredBearingTravelMm + input.freePlayMm + 1.0
  );
  const pedalStopTravelMm = Math.min(
    input.maxPedalTravelMm,
    targetBearingTotalMm * forkRatio * cur.hydraulicRatio * pedalRatio
  );

  const fluidDisplacedCc = (cur.masterAreaMm2 * cur.masterStrokeUsedMm) / 1000;

  let recommendedBoreIn = input.masterBoreIn;
  let bestScore = Infinity;
  const boreComparison: MasterBoreComparisonRow[] = STANDARD_CLUTCH_MASTER_BORES_IN.map((b) => {
    const r = evalForBore(b);
    const enoughTravel = r.effectiveReleaseTravelMm >= input.requiredBearingTravelMm;
    const over = r.bearingStrokeMm > input.maxOverstrokeMm;
    let verdict = 'Balanced';
    if (!enoughTravel) verdict = 'Short Travel (Drag Risk)';
    else if (over) verdict = 'Needs Pedal Stop';
    else if (r.pedalForceN > 280) verdict = 'Heavy Pedal';
    else verdict = 'Optimal Match';

    const score =
      (enoughTravel ? 0 : 1000) +
      Math.abs(r.pedalForceN - 175) +
      (over ? 60 : 0);
    if (score < bestScore) {
      bestScore = score;
      recommendedBoreIn = b;
    }

    return {
      boreIn: b,
      boreMm: r.boreMm,
      bearingStrokeMm: r.bearingStrokeMm,
      pedalForceN: r.pedalForceN,
      linePressureBar: r.linePressureBar,
      verdict,
    };
  });

  const warnings: string[] = [];
  const notes: string[] = [];

  if (!disengagesCleanly) {
    warnings.push(
      `Effective bearing travel (${cur.effectiveReleaseTravelMm.toFixed(1)} mm) is LESS than required ${input.requiredBearingTravelMm.toFixed(1)} mm — clutch will drag in gear. Step up to a ${recommendedBoreIn.toFixed(3)}" master bore.`
    );
  }
  if (overstrokesClutch) {
    warnings.push(
      `Full pedal stroke (${cur.bearingStrokeMm.toFixed(1)} mm) exceeds clutch over-stroke limit (${input.maxOverstrokeMm.toFixed(1)} mm) — fit a mechanical pedal stop bolt at ${pedalStopTravelMm.toFixed(0)} mm pad travel!`
    );
  }
  if (cur.rawMasterStrokeMm > input.masterMaxStrokeMm) {
    warnings.push(
      `Pedal geometry demands ${cur.rawMasterStrokeMm.toFixed(1)} mm master pushrod stroke, bottoming the ${input.masterMaxStrokeMm} mm cylinder internally.`
    );
  }
  if (cur.pedalForceN > 270) {
    warnings.push(
      `High pedal effort (${cur.pedalForceN.toFixed(0)} N / ${(cur.pedalForceN * 0.2248).toFixed(0)} lbf). Reduce master bore one size or raise pedal ratio.`
    );
  }

  notes.push(
    `Always fit a positive mechanical clutch pedal stop — especially with Tilton/AP/QuarterMaster multi-plate clutches and concentric slave cylinders.`
  );
  notes.push(
    `Use braided PTFE AN-3 or AN-4 hose with a remote bleed line routed to the engine bay bulkhead for rapid air bleeding.`
  );

  return {
    masterBoreMm: cur.boreMm,
    masterAreaMm2: cur.masterAreaMm2,
    masterStrokeUsedMm: cur.masterStrokeUsedMm,
    slaveAreaMm2,
    hydraulicRatio: cur.hydraulicRatio,
    totalMechanicalAdvantage,
    slaveStrokeMm: cur.slaveStrokeMm,
    bearingStrokeMm: cur.bearingStrokeMm,
    effectiveReleaseTravelMm: cur.effectiveReleaseTravelMm,
    disengagesCleanly,
    overstrokesClutch,
    pedalStopTravelMm,
    pedalForceN: cur.pedalForceN,
    pedalForceLbf: cur.pedalForceN * 0.224809,
    linePressureBar: cur.linePressureBar,
    linePressurePsi: cur.linePressureBar * 14.5038,
    fluidDisplacedCc,
    recommendedBoreIn,
    boreComparison,
    warnings,
    notes,
  };
}
