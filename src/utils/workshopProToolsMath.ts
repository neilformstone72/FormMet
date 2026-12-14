import type { EngineeringAssumptionRow } from '../types/engineering';

export type WorkshopProToolId =
  | 'shop-alignment-stringbox'
  | 'turbo-forced-induction'
  | 'iva-coatings-guide';

// --- 1. Shop Alignment, String-Box & Caster Sweep ---
export interface ShopAlignmentInput {
  rimDiameterIn: number;
  frontLipDistanceMm: number; // String to front rim lip (or front-of-tire track gauge)
  rearLipDistanceMm: number;  // String to rear rim lip
  targetTotalToeDeg: number;  // Negative = toe-out, positive = toe-in
  tieRodPitchMm: number;      // e.g. 1.5 mm (M14x1.5) or 1.27 mm (1/2"-20)
  steeringArmLengthMm: number;
  sweepAngleDeg: number;      // Usually 20° each way
  camberTurnedInDeg: number;  // Outer wheel camber at +20°
  camberTurnedOutDeg: number; // Inner wheel camber at -20°
  frontTrackMm: number;
  rearTrackMm: number;
  stringBarWidthMm: number;   // Distance between LH & RH strings
  wheelbaseMm: number;
  innerLockAngleDeg: number;
  outerLockAngleDeg: number;
  uprightBalljointSpanMm: number;
  targetCamberChangeDeg: number;
}

export interface ShopAlignmentResult {
  rimDiaMm: number;
  toePerSideMm: number; // + = toe-in, - = toe-out
  toePerSideDeg: number;
  totalToeMm: number;
  totalToeIn: number;
  totalToeDeg: number;
  toeLabel: string;
  tieRodDeltaMmPerSide: number;
  tieRodTurnsPerSide: number;
  tieRodHexFlatsPerSide: number;
  casterAngleDeg: number;
  frontHubStringClearanceMm: number;
  rearHubStringClearanceMm: number;
  hubCenterOffsetDiffMm: number;
  idealOuterAngleDeg: number;
  ackermannPct: number;
  camberShimThicknessMm: number;
  warnings: string[];
}

export function createDefaultShopAlignmentInput(): ShopAlignmentInput {
  return {
    rimDiameterIn: 15,
    frontLipDistanceMm: 62.0,
    rearLipDistanceMm: 61.0, // Front lip further from string by 1.0 mm -> 1.0 mm toe-in per side
    targetTotalToeDeg: -0.1, // Slight front toe-out for turn-in
    tieRodPitchMm: 1.5,
    steeringArmLengthMm: 125,
    sweepAngleDeg: 20,
    camberTurnedInDeg: -3.4,
    camberTurnedOutDeg: 0.4,
    frontTrackMm: 1380,
    rearTrackMm: 1350,
    stringBarWidthMm: 1520,
    wheelbaseMm: 2408,
    innerLockAngleDeg: 32,
    outerLockAngleDeg: 26.5,
    uprightBalljointSpanMm: 245,
    targetCamberChangeDeg: 0.5,
  };
}

export function calculateShopAlignment(input: ShopAlignmentInput): ShopAlignmentResult {
  const rimDiaMm = Math.max(250, input.rimDiameterIn * 25.4);
  // String-to-lip convention: if front rim lip is FURTHER from string than rear rim lip, front of wheel points INWARD (toe-in)
  const toePerSideMm = Number((input.frontLipDistanceMm - input.rearLipDistanceMm).toFixed(2));
  const toePerSideDeg = Number(
    ((Math.asin(Math.max(-0.5, Math.min(0.5, toePerSideMm / rimDiaMm))) * 180) / Math.PI).toFixed(3)
  );
  const totalToeMm = Number((toePerSideMm * 2).toFixed(2));
  const totalToeIn = Number((totalToeMm / 25.4).toFixed(3));
  const totalToeDeg = Number((toePerSideDeg * 2).toFixed(3));
  const toeLabel =
    Math.abs(totalToeMm) < 0.1
      ? 'Zero Toe (Parallel)'
      : totalToeMm > 0
        ? `Toe-In (+${totalToeMm} mm / +${totalToeDeg}°)`
        : `Toe-Out (${totalToeMm} mm / ${totalToeDeg}°)`;

  // Tie rod adjustment to move from current totalToeDeg to targetTotalToeDeg
  const deltaPerSideDeg = (input.targetTotalToeDeg - totalToeDeg) * 0.5;
  const tieRodDeltaMmPerSide = Number(
    (Math.tan((deltaPerSideDeg * Math.PI) / 180) * Math.max(60, input.steeringArmLengthMm)).toFixed(2)
  );
  const tieRodTurnsPerSide = Number(
    (tieRodDeltaMmPerSide / Math.max(0.5, input.tieRodPitchMm)).toFixed(2)
  );
  const tieRodHexFlatsPerSide = Number((tieRodTurnsPerSide * 6).toFixed(1));

  // Caster from steering sweep: Caster ≈ (Camber_out - Camber_in) / (2 * sin(sweepAngle))
  // With standard sign convention (negative camber at top tilted inward):
  // Turning wheel OUT (+steer on outer, -steer on inner) adds positive camber; turning IN adds negative camber.
  const sweepRad = (Math.max(10, Math.min(35, input.sweepAngleDeg)) * Math.PI) / 180;
  const casterAngleDeg = Number(
    (Math.abs(input.camberTurnedOutDeg - input.camberTurnedInDeg) / (2 * Math.sin(sweepRad))).toFixed(2)
  );

  // String-box parallel offsets relative to vehicle centerline
  const barW = Math.max(input.frontTrackMm + 40, input.rearTrackMm + 40, input.stringBarWidthMm);
  const frontHubStringClearanceMm = Number(((barW - input.frontTrackMm) * 0.5).toFixed(1));
  const rearHubStringClearanceMm = Number(((barW - input.rearTrackMm) * 0.5).toFixed(1));
  const hubCenterOffsetDiffMm = Number(((input.frontTrackMm - input.rearTrackMm) * 0.5).toFixed(1));

  // Ackermann geometry check
  const innerRad = (Math.max(5, input.innerLockAngleDeg) * Math.PI) / 180;
  const cotOuterIdeal = 1 / Math.tan(innerRad) + input.frontTrackMm / Math.max(1200, input.wheelbaseMm);
  const idealOuterAngleDeg = Number(((Math.atan(1 / cotOuterIdeal) * 180) / Math.PI).toFixed(2));
  const idealDiff = Math.max(0.1, input.innerLockAngleDeg - idealOuterAngleDeg);
  const actualDiff = input.innerLockAngleDeg - input.outerLockAngleDeg;
  const ackermannPct = Number(((actualDiff / idealDiff) * 100).toFixed(0));

  // Camber shim pack thickness
  const camberShimThicknessMm = Number(
    (Math.tan((Math.abs(input.targetCamberChangeDeg) * Math.PI) / 180) * Math.max(100, input.uprightBalljointSpanMm)).toFixed(2)
  );

  const warnings: string[] = [];
  if (Math.abs(totalToeDeg) > 0.5) {
    warnings.push(
      `Total toe (${totalToeDeg}°) exceeds typical ±0.35° road/track range — verify tire scrub and re-center rack before locking jam nuts.`
    );
  }
  if (casterAngleDeg < 2.5) {
    warnings.push(
      `Measured caster (${casterAngleDeg}°) is low for stable high-speed self-centering — target 4.0°–6.5° for road/track or 3.5°–5.0° for manual rack.`
    );
  } else if (casterAngleDeg > 9.0) {
    warnings.push(
      `Measured caster (${casterAngleDeg}°) is very high — expect heavy steering effort on non-assisted racks.`
    );
  }
  if (input.stringBarWidthMm < Math.max(input.frontTrackMm, input.rearTrackMm) + 40) {
    warnings.push(
      'String bar width is narrower than vehicle track + clearance — widen front/rear string poles so strings clear tire sidewalls by ≥30 mm.'
    );
  }

  return {
    rimDiaMm: Number(rimDiaMm.toFixed(1)),
    toePerSideMm,
    toePerSideDeg,
    totalToeMm,
    totalToeIn,
    totalToeDeg,
    toeLabel,
    tieRodDeltaMmPerSide,
    tieRodTurnsPerSide,
    tieRodHexFlatsPerSide,
    casterAngleDeg,
    frontHubStringClearanceMm,
    rearHubStringClearanceMm,
    hubCenterOffsetDiffMm,
    idealOuterAngleDeg,
    ackermannPct,
    camberShimThicknessMm,
    warnings,
  };
}

export const ISO_2533_R_AIR_J_KG_K = 287.058;
export const ISO_2533_GAMMA_AIR = 1.4;
export const ISO_2533_STD_PRESSURE_KPA = 101.325;
export const PSI_TO_KPA = 6.894757293;
export const KG_S_TO_LB_MIN = 132.2773573;
export const KW_TO_HP = 1.34102209;

// --- 2. Forced Induction (Turbo / Supercharger) Sizing & Plumbing (Strict SI) ---
export type ChargePipeMaterialId = '6061-t6' | '304-ss' | 'ti-gr2';

export interface TurboSizingInput {
  displacementL: number;
  maxRpm: number;
  targetBoostPsi: number; // Retained for backward compatibility; converted to kPa at boundary
  volumetricEfficiencyPct: number;
  intercoolerEfficiencyPct: number;
  ambientTempC: number;
  ambientPressureKpa?: number; // ISO 2533 default 101.325 kPa
  intakeDropKpa?: number; // SAE J1723 default 3.45 kPa
  icDropKpa?: number; // SAE J1723 default 8.27 kPa
  compressorEfficiencyPct?: number; // SAE J1723 default 72%
  fuelType: 'pump-98' | 'e85' | 'race-102';
  bearingType: 'ball-bearing' | 'journal-bearing';
  turboCount: 1 | 2;
  targetChargePipeOdMm: number;
  chargePipeWallMm?: number; // EN 755 default 1.6 mm
  chargePipeMaterial?: ChargePipeMaterialId; // Default EN AW-6061-T6
  chargePipeClrRatio?: number; // DIN 2605 / SAE J524 default 1.5D
  verifiedParameters?: boolean; // Explicit user confirmation guardrail
}

export interface TurboSizingResult {
  // Strict SI Thermodynamic Outputs
  ambientPressureKpa: number;
  ambientTempK: number;
  targetBoostKpa: number;
  manifoldAbsPressureKpa: number;
  pressureRatio: number;
  compressorOutletTempK: number;
  compressorOutletTempC: number;
  postIntercoolerTempK: number;
  postIntercoolerTempC: number;
  chargeAirDensityKgM3: number;
  volumetricFlowM3S: number;
  totalAirflowKgS: number;
  airflowPerTurboKgS: number;
  estimatedCrankKw: number;
  // Secondary Workshop Display Equivalents
  totalAirflowLbMin: number;
  airflowPerTurboLbMin: number;
  estimatedCrankHp: number;
  // Plumbing & Fabrication
  recommendedFrameClass: string;
  recommendedTurbineAR: string;
  chargePipeWallMm: number;
  chargePipeIdMm: number;
  chargePipeClrMm: number;
  chargeAirVelocityMs: number;
  recommendedChargePipeOdMm: number;
  wastegateDiaMm: number;
  oilFeedSpec: string;
  oilDrainSpec: string;
  parameterAssumptions: EngineeringAssumptionRow[];
  warnings: string[];
}

export function createDefaultTurboSizingInput(): TurboSizingInput {
  return {
    displacementL: 2.0,
    maxRpm: 7200,
    targetBoostPsi: Number((100 / PSI_TO_KPA).toFixed(4)), // 1.00 bar (100.0 kPa) gauge default
    volumetricEfficiencyPct: 92,
    intercoolerEfficiencyPct: 78,
    ambientTempC: 25,
    ambientPressureKpa: ISO_2533_STD_PRESSURE_KPA,
    intakeDropKpa: 3.45,
    icDropKpa: 8.27,
    compressorEfficiencyPct: 72,
    fuelType: 'pump-98',
    bearingType: 'ball-bearing',
    turboCount: 1,
    targetChargePipeOdMm: 63.5,
    chargePipeWallMm: 1.6,
    chargePipeMaterial: '6061-t6',
    chargePipeClrRatio: 1.5,
    verifiedParameters: false,
  };
}

export function calculateTurboSizing(input: TurboSizingInput): TurboSizingResult {
  // Strict SI boundary parameters (ISO 2533 / SAE J1723 / SAE J1349)
  const ambientPressureKpa = Math.max(60, Math.min(115, input.ambientPressureKpa ?? ISO_2533_STD_PRESSURE_KPA));
  const intakeDropKpa = Math.max(0, Math.min(20, input.intakeDropKpa ?? 3.45));
  const icDropKpa = Math.max(0, Math.min(35, input.icDropKpa ?? 8.27));
  const compEffPct = Math.max(50, Math.min(86, input.compressorEfficiencyPct ?? 72));
  const compEff = compEffPct / 100;
  const ve = Math.max(0.6, Math.min(1.15, input.volumetricEfficiencyPct / 100));
  const icEff = Math.max(0.4, Math.min(0.95, input.intercoolerEfficiencyPct / 100));
  const wallMm = Math.max(0.9, Math.min(3.5, input.chargePipeWallMm ?? 1.6));
  const pipeMat: ChargePipeMaterialId = input.chargePipeMaterial ?? '6061-t6';
  const clrRatio = Math.max(1.0, Math.min(3.0, input.chargePipeClrRatio ?? 1.5));

  const targetBoostKpa = Math.max(0, input.targetBoostPsi) * PSI_TO_KPA;
  const compInletKpa = Math.max(50, ambientPressureKpa - intakeDropKpa);
  const compOutletKpa = ambientPressureKpa + targetBoostKpa + icDropKpa;
  const pressureRatio = Number((compOutletKpa / compInletKpa).toFixed(3));

  // Isentropic compressor discharge temperature in Kelvin (strict SI)
  const ambientTempK = input.ambientTempC + 273.15;
  const isentropicExp = (ISO_2533_GAMMA_AIR - 1) / ISO_2533_GAMMA_AIR; // 0.285714...
  const idealTempRiseK = ambientTempK * (Math.pow(pressureRatio, isentropicExp) - 1);
  const compressorOutletTempK = ambientTempK + idealTempRiseK / compEff;
  const compressorOutletTempC = Number((compressorOutletTempK - 273.15).toFixed(1));

  // Post-intercooler manifold air temperature in Kelvin
  const postIntercoolerTempK =
    compressorOutletTempK - (compressorOutletTempK - ambientTempK) * icEff;
  const postIntercoolerTempC = Number((postIntercoolerTempK - 273.15).toFixed(1));

  // Manifold absolute pressure (Pa) & ideal gas air density (kg/m³)
  const manifoldAbsPressureKpa = ambientPressureKpa + targetBoostKpa;
  const chargeAirDensityKgM3 =
    (manifoldAbsPressureKpa * 1000) / (ISO_2533_R_AIR_J_KG_K * postIntercoolerTempK);

  // 4-stroke swept volumetric flow rate (m³/s) & mass airflow (kg/s)
  const dispM3 = Math.max(0.0005, input.displacementL * 1e-3);
  const intakeCyclesPerSec = Math.max(500, input.maxRpm) / 120; // 4-stroke: 1 intake stroke per 2 rev
  const volumetricFlowM3S = dispM3 * intakeCyclesPerSec * ve;
  const totalAirflowKgS = volumetricFlowM3S * chargeAirDensityKgM3;
  const airflowPerTurboKgS = totalAirflowKgS / input.turboCount;

  // Derived workshop equivalents
  const totalAirflowLbMin = Number((totalAirflowKgS * KG_S_TO_LB_MIN).toFixed(1));
  const airflowPerTurboLbMin = Number((airflowPerTurboKgS * KG_S_TO_LB_MIN).toFixed(1));

  // Brake output estimate (kW per kg/s air mass: ~966 kW/(kg/s) pump 98, ~1045 E85, ~1015 race 102)
  const kwPerKgS = input.fuelType === 'e85' ? 1045 : input.fuelType === 'race-102' ? 1015 : 966;
  const estimatedCrankKw = Math.round(totalAirflowKgS * kwPerKgS);
  const estimatedCrankHp = Math.round(estimatedCrankKw * KW_TO_HP);

  // Frame class recommendation per turbo (indexed in kg/s)
  const aKgS = airflowPerTurboKgS;
  const recommendedFrameClass =
    aKgS < 0.21
      ? 'Garrett G25-550 / GT2860R (48 mm inducer class)'
      : aKgS < 0.33
        ? 'Garrett G25-660 / EFR 6758 (54 mm inducer class)'
        : aKgS < 0.47
          ? 'Garrett G30-660 / G30-770 / EFR 7163 (55–58 mm inducer)'
          : aKgS < 0.62
            ? 'Garrett G35-900 / Pulsar 6262 / EFR 8374 (62 mm inducer)'
            : 'Garrett G35-1050 / G42-1200 (68–73 mm inducer)';

  const recommendedTurbineAR =
    input.displacementL / input.turboCount <= 1.6
      ? '0.64 – 0.72 A/R (Quick Spool / Street-Rally)'
      : input.displacementL / input.turboCount <= 2.4
        ? '0.72 – 0.83 A/R (Balanced Track / Fast Road)'
        : '0.83 – 1.06 A/R (High-RPM Top-End / Twin-Scroll)';

  // Charge pipe velocity at intercooler exit density (strict SI)
  const pipeIdMm = Math.max(25, input.targetChargePipeOdMm - 2 * wallMm);
  const pipeAreaM2 = Math.PI * ((pipeIdMm * 1e-3) * 0.5) ** 2;
  const chargeAirVelocityMs = Number((volumetricFlowM3S / pipeAreaM2).toFixed(1));
  const chargePipeClrMm = Number((input.targetChargePipeOdMm * clrRatio).toFixed(1));

  // Target ~75 m/s optimal charge pipe velocity
  const idealAreaM2 = volumetricFlowM3S / 75;
  const idealIdMm = 2 * Math.sqrt(idealAreaM2 / Math.PI) * 1000;
  const standardOds = [50.8, 57.15, 63.5, 70.0, 76.2, 88.9];
  const recommendedChargePipeOdMm =
    standardOds.find((od) => od - 2 * wallMm >= idealIdMm) ?? 88.9;

  // Wastegate sizing (low boost on large displacement needs larger gate to prevent creep)
  const wgFactor =
    (input.displacementL / input.turboCount) * (138 / Math.max(48, targetBoostKpa));
  const wastegateDiaMm = wgFactor > 3.2 ? 50 : wgFactor > 2.2 ? 44 : 38;

  const oilFeedSpec =
    input.bearingType === 'ball-bearing'
      ? 'AN-3 PTFE Hose + 0.9 mm Oil Restrictor Fitting (275–310 kPa / 40–45 psi max)'
      : 'AN-4 PTFE Hose (No restrictor unless hot oil pressure > 520 kPa / 75 psi)';
  const oilDrainSpec =
    'AN-10 (≥14 mm ID) or AN-12 (≥17 mm ID) · Straight ≥30° downward fall into sump ABOVE oil level';

  const matLabel =
    pipeMat === '304-ss'
      ? 'EN 1.4301 / AISI 304 Stainless'
      : pipeMat === 'ti-gr2'
        ? 'ASTM B338 Titanium Gr.2'
        : 'EN AW-6061-T6 Aluminum';

  const statusTag: 'verified' | 'assumed' = input.verifiedParameters ? 'verified' : 'assumed';
  const parameterAssumptions: EngineeringAssumptionRow[] = [
    { parameter: 'Ambient Barometric Pressure', symbol: 'P_amb', value: ambientPressureKpa.toFixed(3), siUnit: 'kPa', standard: 'ISO 2533 (ISA)', source: statusTag },
    { parameter: 'Ambient Air Temperature', symbol: 'T_amb', value: `${ambientTempK.toFixed(2)} (${input.ambientTempC.toFixed(1)} °C)`, siUnit: 'K', standard: 'ISO 2533 / SAE J1349', source: statusTag },
    { parameter: 'Dry Air Gas Constant / Ratio', symbol: 'R_air / γ', value: `${ISO_2533_R_AIR_J_KG_K} / ${ISO_2533_GAMMA_AIR.toFixed(2)}`, siUnit: 'J/(kg·K) / —', standard: 'ISO 2533', source: 'constant' },
    { parameter: 'Target Gauge Boost', symbol: 'P_boost', value: `${targetBoostKpa.toFixed(1)} (${(targetBoostKpa / 100).toFixed(2)} bar)`, siUnit: 'kPa', standard: 'SAE J1723', source: 'verified' },
    { parameter: 'Intake / Intercooler ΔP', symbol: 'ΔP_in / ΔP_ic', value: `${intakeDropKpa.toFixed(2)} / ${icDropKpa.toFixed(2)}`, siUnit: 'kPa', standard: 'SAE J1723', source: statusTag },
    { parameter: 'Compressor Adiabatic Efficiency', symbol: 'η_c', value: `${compEff.toFixed(2)} (${compEffPct}%)`, siUnit: '—', standard: 'SAE J1723', source: statusTag },
    { parameter: 'Intercooler Effectiveness', symbol: 'ε_ic', value: `${icEff.toFixed(2)} (${input.intercoolerEfficiencyPct}%)`, siUnit: '—', standard: 'SAE J1723', source: statusTag },
    { parameter: 'Charge-Pipe Alloy & Wall', symbol: 'Mat / t_pipe', value: `${matLabel} · ${wallMm.toFixed(1)}`, siUnit: 'mm', standard: 'EN 755 / ASTM B210', source: statusTag },
    { parameter: 'Charge-Pipe Bend Radius (CLR)', symbol: 'R_CLR', value: `${chargePipeClrMm.toFixed(1)} (${clrRatio.toFixed(1)}D)`, siUnit: 'mm', standard: 'DIN 2605 / SAE J524', source: statusTag },
  ];

  const warnings: string[] = [];
  if (!input.verifiedParameters) {
    warnings.push(
      'Ambient pressure (101.325 kPa ISA), pressure drops, compressor efficiency, and charge-pipe wall/CLR are running on default assumptions — review & click "Confirm Parameters" once verified for your build.'
    );
  }
  if (chargeAirVelocityMs > 105) {
    warnings.push(
      `Charge-pipe velocity (${chargeAirVelocityMs} m/s) exceeds 105 m/s choke threshold — step up to Ø${recommendedChargePipeOdMm} mm (${(recommendedChargePipeOdMm / 25.4).toFixed(2)}") ${matLabel} piping.`
    );
  } else if (chargeAirVelocityMs < 35) {
    warnings.push(
      `Charge-pipe velocity (${chargeAirVelocityMs} m/s) is low — oversized piping increases transient boost lag; Ø${recommendedChargePipeOdMm} mm is plenty.`
    );
  }
  if (targetBoostKpa > 138 && input.fuelType === 'pump-98') {
    warnings.push(
      `Running ${targetBoostKpa.toFixed(0)} kPa (${(targetBoostKpa / 100).toFixed(2)} bar) on 98 RON pump fuel requires conservative ignition timing, ≤9.0:1 CR, and high-efficiency intercooling (post-IC ${postIntercoolerTempC}°C).`
    );
  }
  if (pressureRatio > 2.8) {
    warnings.push(
      `Pressure ratio ${pressureRatio} is pushing single-stage compressor efficiency limits — verify surge/choke island on the exact compressor map.`
    );
  }
  if (clrRatio < 1.25 && pipeMat === '6061-t6') {
    warnings.push(
      `Tight bend ratio (${clrRatio.toFixed(2)}D = ${chargePipeClrMm} mm CLR) on 6061-T6 risks outer-wall cracking — use 1.5D mandrel bends or annealed 6061-O / 3003 before T6 heat treat.`
    );
  }

  return {
    ambientPressureKpa,
    ambientTempK: Number(ambientTempK.toFixed(2)),
    targetBoostKpa: Number(targetBoostKpa.toFixed(1)),
    manifoldAbsPressureKpa: Number(manifoldAbsPressureKpa.toFixed(1)),
    pressureRatio,
    compressorOutletTempK: Number(compressorOutletTempK.toFixed(1)),
    compressorOutletTempC,
    postIntercoolerTempK: Number(postIntercoolerTempK.toFixed(1)),
    postIntercoolerTempC,
    chargeAirDensityKgM3: Number(chargeAirDensityKgM3.toFixed(3)),
    volumetricFlowM3S: Number(volumetricFlowM3S.toFixed(4)),
    totalAirflowKgS: Number(totalAirflowKgS.toFixed(4)),
    airflowPerTurboKgS: Number(airflowPerTurboKgS.toFixed(4)),
    estimatedCrankKw,
    totalAirflowLbMin,
    airflowPerTurboLbMin,
    estimatedCrankHp,
    recommendedFrameClass,
    recommendedTurbineAR,
    chargePipeWallMm: wallMm,
    chargePipeIdMm: Number(pipeIdMm.toFixed(1)),
    chargePipeClrMm,
    chargeAirVelocityMs,
    recommendedChargePipeOdMm,
    wastegateDiaMm,
    oilFeedSpec,
    oilDrainSpec,
    parameterAssumptions,
    warnings,
  };
}

// --- 3. UK IVA / Road-Legal Compliance, Coatings & Metal-Finishing Reference ---
export interface CoatingAllowanceSpec {
  id: string;
  process: string;
  thicknessPerFaceUm: [number, number];
  typicalPerFaceMm: number;
  boreShrinkMm: number;
  shaftGrowthMm: number;
  bakeTempC: string;
  threadAndFitRule: string;
  alloyCaution: string;
}

export const COATING_ALLOWANCE_DATABASE: CoatingAllowanceSpec[] = [
  {
    id: 'powder-coat',
    process: 'Electrostatic Powder Coat (Polyester / Epoxy)',
    thicknessPerFaceUm: [65, 115],
    typicalPerFaceMm: 0.09,
    boreShrinkMm: 0.18,
    shaftGrowthMm: 0.18,
    bakeTempC: '180 – 200 °C (15–20 min)',
    threadAndFitRule: 'Silicone-plug ALL tapped holes & bearing bores; mask mating flange faces on uprights/subframes.',
    alloyCaution: 'Caution on 7075-T6 / 6061-T6: keep bake ≤175 °C (low-temp powder) to avoid over-aging T6 temper.',
  },
  {
    id: 'anodize-type2',
    process: 'Sulfuric Anodizing (Type II — Clear / Color)',
    thicknessPerFaceUm: [8, 18],
    typicalPerFaceMm: 0.012,
    boreShrinkMm: 0.012,
    shaftGrowthMm: 0.012,
    bakeTempC: 'Cold bath + 96 °C hot seal',
    threadAndFitRule: '50% penetrates into aluminum, 50% builds outward (~0.006 mm net/face); standard threads usually fit.',
    alloyCaution: 'Best on 6061-T6 & 7075-T6; removes steel helicoils/dowels before tanking (acid dissolves steel!).',
  },
  {
    id: 'anodize-type3',
    process: 'Hard Anodizing (Type III — Brake Bells / Pistons)',
    thicknessPerFaceUm: [35, 55],
    typicalPerFaceMm: 0.045,
    boreShrinkMm: 0.045,
    shaftGrowthMm: 0.045,
    bakeTempC: '0 °C chilled bath',
    threadAndFitRule: '50% inward / 50% outward (~0.023 mm net/face). Oversize bearing/bobbin bores by +0.045 mm before anodize.',
    alloyCaution: 'Reduces aluminum fatigue life ~10–15% on sharp corners; always blend radii ≥R1.5 mm before anodizing.',
  },
  {
    id: 'zinc-passivate',
    process: 'Zinc Electroplate + Clear/Yellow Passivate (BZP)',
    thicknessPerFaceUm: [8, 15],
    typicalPerFaceMm: 0.012,
    boreShrinkMm: 0.024,
    shaftGrowthMm: 0.024,
    bakeTempC: '200 °C de-embrittlement bake (4–8 hr)',
    threadAndFitRule: 'Standard 6g/6H threads clear up to 12 µm; chase fine threads only if build exceeds 15 µm.',
    alloyCaution: 'MANDATORY hydrogen de-embrittlement bake within 4 hrs for Grade 10.9 / 12.9 bolts & 4130/T45 parts!',
  },
  {
    id: 'cerakote-c',
    process: 'Cerakote C-Series (High-Temp Exhaust / Calipers)',
    thicknessPerFaceUm: [18, 30],
    typicalPerFaceMm: 0.025,
    boreShrinkMm: 0.05,
    shaftGrowthMm: 0.05,
    bakeTempC: 'Air-cure (24 hr tack / 5 day full)',
    threadAndFitRule: 'Thin ceramic film; mask piston bores, bleed nipples, and V-band clamp sealing faces.',
    alloyCaution: 'Safe for 7075-T6, magnesium, and Ti-6Al-4V (zero oven heat). Rated up to 980 °C on headers.',
  },
  {
    id: 'electroless-nickel',
    process: 'Electroless Nickel (ENP — Wishbones / Rose-Joint Pins)',
    thicknessPerFaceUm: [12, 25],
    typicalPerFaceMm: 0.018,
    boreShrinkMm: 0.036,
    shaftGrowthMm: 0.036,
    bakeTempC: '190 °C bake optional',
    threadAndFitRule: 'Ultra-uniform even inside deep bores and splines (unlike electroplating).',
    alloyCaution: 'Ideal corrosion protection for T45 / 4130 wishbones where chrome plating would cause embrittlement.',
  },
  {
    id: 'epoxy-2k-paint',
    process: '2K Epoxy Primer + Basecoat + Clear (Bodywork)',
    thicknessPerFaceUm: [110, 180],
    typicalPerFaceMm: 0.14,
    boreShrinkMm: 0.28,
    shaftGrowthMm: 0.28,
    bakeTempC: '60 °C booth bake',
    threadAndFitRule: 'Account for ~0.3 mm gap closure across two painted door/wing edges when setting bare-metal shut gaps.',
    alloyCaution: 'Direct-to-metal 2K Epoxy seals bare steel & 3003/5052 aluminum cleanly; body filler CAN go over cured 2K epoxy (never over acid etch!).',
  },
];

export interface ComplianceRuleItem {
  id: string;
  section: 'Exterior & Body' | 'Steering & Brakes' | 'Safety & Restraints' | 'Lighting & Noise';
  standard: string;
  requirement: string;
  workshopSpec: string;
}

export const UK_IVA_COMPLIANCE_RULES: ComplianceRuleItem[] = [
  {
    id: 'iva-proj',
    section: 'Exterior & Body',
    standard: 'UK IVA Sec. 16 (Exterior Projections)',
    requirement: 'All contactable exterior edges above floor line (100 mm sphere test)',
    workshopSpec: 'Minimum edge radius ≥ 2.5 mm (or folded hem / rubber U-trim bonded permanently). No exposed sharp hex bolt heads.',
  },
  {
    id: 'iva-int',
    section: 'Exterior & Body',
    standard: 'UK IVA Sec. 12 (Interior Fittings)',
    requirement: 'Dash & toggle switches in head-impact zone (165 mm sphere test)',
    workshopSpec: 'Edges ≥ 3.2 mm radius; lower dash lip ≥ 19 mm radius; recess switches or fit IVA compliant domed toggle covers.',
  },
  {
    id: 'iva-steer',
    section: 'Steering & Brakes',
    standard: 'UK IVA Sec. 05 / 14 (Steering)',
    requirement: 'Collapsible column + zero self-centering bind',
    workshopSpec: 'Must include collapsible shaft/boss; U-joint phasing ≤ 30° per joint; steering must self-center smoothly from lock.',
  },
  {
    id: 'iva-brake',
    section: 'Steering & Brakes',
    standard: 'UK IVA Sec. 09 (Braking)',
    requirement: 'Dual-circuit split + mechanical parking brake + low-fluid warning',
    workshopSpec: 'Front locks before rear (bias bar must be lock-wired/pinned for IVA); service ≥58% eff, handbrake ≥16% eff; reservoir warning lamp.',
  },
  {
    id: 'iva-belts',
    section: 'Safety & Restraints',
    standard: 'UK IVA Sec. 19 / 31 (Seat Belts)',
    requirement: 'Upper & lower belt anchorage geometry & pull strength',
    workshopSpec: '7/16"-20 UNF captive boss welded into ≥3 mm spreader plate (≥65×65 mm); upper mount ≥450 mm above seat H-point; harness angle 0°–20° below horizontal.',
  },
  {
    id: 'iva-chassis',
    section: 'Safety & Restraints',
    standard: 'UK IVA Sec. 18 (VIN & Structure)',
    requirement: '17-character VIN stamped permanently + continuous structural welds',
    workshopSpec: 'Stamp VIN ≥4 mm high on RH main chassis rail/turret (non-removable); full penetration welds with zero undercut on suspension pickups.',
  },
  {
    id: 'iva-lights',
    section: 'Lighting & Noise',
    standard: 'UK IVA Sec. 20–30 (Lighting & Fog)',
    requirement: 'E-marked lamps, height & geometric visibility',
    workshopSpec: 'Headlamps 500–1200 mm high; rear fog 250–1000 mm (≥100 mm from brake lamp); side repeaters visible 5°–60° rearward; hazard switch illuminated.',
  },
  {
    id: 'iva-noise',
    section: 'Lighting & Noise',
    standard: 'UK IVA Sec. 01 / 17 (Noise & Speedo)',
    requirement: 'Static exhaust dB(A) + speedometer accuracy',
    workshopSpec: 'Exhaust ≤ 99 dB(A) @ 0.5 m / 45° at 3/4 max-power RPM. Speedo must NEVER under-read; allowed over-read up to +10% + 6.25 mph.',
  },
];

export const METAL_FINISHING_GUIDES = [
  {
    topic: 'Bare-Metal Panel Gaps (Before Paint)',
    spec: 'Doors: 4.0–4.5 mm · Bonnet/Hood: 3.5–4.0 mm · Boot/Trunk: 4.0–4.5 mm',
    detail: 'Allow ~0.30 mm closure for 2K epoxy + high-build primer + base + clear across two opposing edges. Always set gaps with weatherstrips & latches fitted.',
  },
  {
    topic: 'Butt-Weld Distortion Control (18–20 ga Steel / 3003 Alu)',
    spec: 'Zero-gap tight butt · Alternating 15 mm skip-tacks · Planish every 30 mm',
    detail: 'Weld metal shrinks lengthwise & transversely as it cools. Hammer-on-dolly (planish) the cooled weld bead gently to stretch the shrunk HAZ back to flat BEFORE grinding flush.',
  },
  {
    topic: 'Bare Metal Primer Rule (2K Epoxy vs Acid Etch)',
    spec: '2K Epoxy DTM direct over DA-80/120 steel or DA-180 aluminum',
    detail: '2K Epoxy is waterproof and compatible with polyester body filler directly over cured epoxy. NEVER apply body filler over acid-etch primer (phosphoric acid prevents catalyst cure & causes delamination).',
  },
  {
    topic: 'Post-Weld Stress Relief & Pre-Heat (4130 vs T45 vs CDS)',
    spec: 'CDS E355 / CR4: No preheat · T45: ER80S-D2/A18, air cool · 4130 (>3 mm): 150 °C preheat',
    detail: 'Thin-wall 4130 cage/wishbone tubing (≤2.4 mm) TIG-welded with ER70S-2 does not require furnace normalizing; never quench-cool with compressed air or wet rags (causes brittle martensite).',
  },
];
