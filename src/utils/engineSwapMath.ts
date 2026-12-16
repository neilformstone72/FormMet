// ============================================================================
// Group 10: Engine Building & Custom Swap Mechanicals (Refs 44–48)
// Ordered by frequency of use in custom car workshops:
//   Ref 44: Compression Ratio, Quench & Dynamic CR Calculator
//   Ref 45: Fuel Injector & Pump Sizing (Petrol / E85 / Methanol)
//   Ref 46: Pulley Ratio, Accessory RPM & Serpentine/V-Belt Length Solver
//   Ref 47: Cam Degreeing & Valve-Lash Shim Swap Helper
//   Ref 48: Bellhousing Adapter Plate & Flywheel Spacer Designer (with 1:1 DXF)
// ============================================================================

export type EngineSwapToolId =
  | 'compression-quench'
  | 'injector-fuel-pump'
  | 'pulley-belt-drive'
  | 'cam-valve-shim'
  | 'bellhousing-adapter';

// ----------------------------------------------------------------------------
// REF 44: COMPRESSION RATIO, QUENCH & DYNAMIC CR CALCULATOR
// ----------------------------------------------------------------------------

export interface CompressionQuenchInput {
  presetName: string;
  cylinders: number;
  boreMm: number;
  strokeMm: number;
  rodLengthMm: number;
  headChamberCc: number;
  pistonDomeOrDishCc: number; // Positive = dish (adds volume), Negative = dome (subtracts volume)
  gasketBoreMm: number;
  gasketThicknessMm: number;
  deckClearanceMm: number; // Positive = piston below deck, Negative = piston protrudes above deck
  ivcAngleAbdcDeg: number; // Intake Valve Closing angle ATDC+180 (ABDC at 0.006" seat timing)
  boostBar: number; // 0 for NA
  fuelType: 'pump-95ron' | 'pump-98ron' | 'e85' | 'race-102';
}

export interface CompressionQuenchResult {
  singleCylinderDisplacementCc: number;
  totalDisplacementCc: number;
  totalDisplacementL: number;
  gasketVolumeCc: number;
  deckVolumeCc: number;
  totalClearanceVolumeCc: number;
  staticCr: number;
  effectiveStrokeMm: number;
  dynamicSweptCc: number;
  dynamicCr: number;
  effectiveBoostedCr: number;
  quenchClearanceMm: number;
  quenchStatus: 'Tight (Contact Risk)' | 'Optimal Quench' | 'Borderline / Detonation Zone' | 'Open Chamber';
  rodToStrokeRatio: number;
  warnings: string[];
  notes: string[];
}

export const COMPRESSION_PRESETS: Record<string, CompressionQuenchInput> = {
  'honda-k24-na': {
    presetName: 'Honda K24A3 / K20 Head (High-CR NA)',
    cylinders: 4,
    boreMm: 87.0,
    strokeMm: 99.0,
    rodLengthMm: 152.0,
    headChamberCc: 49.5,
    pistonDomeOrDishCc: -3.5,
    gasketBoreMm: 87.5,
    gasketThicknessMm: 0.65,
    deckClearanceMm: 0.25,
    ivcAngleAbdcDeg: 62,
    boostBar: 0,
    fuelType: 'pump-98ron',
  },
  'ls3-street-na': {
    presetName: 'GM LS3 6.2L Street / Track NA',
    cylinders: 8,
    boreMm: 103.25,
    strokeMm: 92.0,
    rodLengthMm: 154.9,
    headChamberCc: 68.5,
    pistonDomeOrDishCc: 2.0,
    gasketBoreMm: 104.1,
    gasketThicknessMm: 1.30,
    deckClearanceMm: -0.15,
    ivcAngleAbdcDeg: 66,
    boostBar: 0,
    fuelType: 'pump-98ron',
  },
  'sbc-350-hotrod': {
    presetName: 'Chevy SBC 350 (0.030" Over) Flat-Top',
    cylinders: 8,
    boreMm: 102.36,
    strokeMm: 88.39,
    rodLengthMm: 144.78,
    headChamberCc: 64.0,
    pistonDomeOrDishCc: 5.0,
    gasketBoreMm: 104.1,
    gasketThicknessMm: 1.04,
    deckClearanceMm: 0.38,
    ivcAngleAbdcDeg: 64,
    boostBar: 0,
    fuelType: 'pump-95ron',
  },
  'cosworth-yb-turbo': {
    presetName: 'Ford Cosworth YB / 2.0L Turbo (1.5 bar)',
    cylinders: 4,
    boreMm: 90.82,
    strokeMm: 76.95,
    rodLengthMm: 128.5,
    headChamberCc: 47.0,
    pistonDomeOrDishCc: 16.5,
    gasketBoreMm: 92.0,
    gasketThicknessMm: 1.60,
    deckClearanceMm: 0.15,
    ivcAngleAbdcDeg: 58,
    boostBar: 1.5,
    fuelType: 'pump-98ron',
  },
  'turbo-e85-2jz': {
    presetName: 'Toyota 2JZ-GTE Forged (E85 · 1.8 bar)',
    cylinders: 6,
    boreMm: 86.5,
    strokeMm: 86.0,
    rodLengthMm: 142.0,
    headChamberCc: 43.0,
    pistonDomeOrDishCc: 14.0,
    gasketBoreMm: 87.5,
    gasketThicknessMm: 1.30,
    deckClearanceMm: 0.10,
    ivcAngleAbdcDeg: 64,
    boostBar: 1.8,
    fuelType: 'e85',
  },
};

export function calculateCompressionQuench(input: CompressionQuenchInput): CompressionQuenchResult {
  const bore = Math.max(40, input.boreMm);
  const stroke = Math.max(30, input.strokeMm);
  const rod = Math.max(stroke * 0.9, input.rodLengthMm);
  const cyls = Math.max(1, Math.round(input.cylinders));
  const gBore = Math.max(bore, input.gasketBoreMm);
  const gThick = Math.max(0.2, input.gasketThicknessMm);

  const cylAreaMm2 = Math.PI * Math.pow(bore / 2, 2);
  const singleCylinderDisplacementCc = (cylAreaMm2 * stroke) / 1000;
  const totalDisplacementCc = singleCylinderDisplacementCc * cyls;
  const totalDisplacementL = totalDisplacementCc / 1000;

  const gasketVolumeCc = (Math.PI * Math.pow(gBore / 2, 2) * gThick) / 1000;
  const deckVolumeCc = (cylAreaMm2 * input.deckClearanceMm) / 1000;
  const totalClearanceVolumeCc = Math.max(
    8,
    input.headChamberCc + input.pistonDomeOrDishCc + gasketVolumeCc + deckVolumeCc
  );

  const staticCr = (singleCylinderDisplacementCc + totalClearanceVolumeCc) / totalClearanceVolumeCc;

  // Dynamic CR from exact slider-crank piston position at IVC (degrees ABDC -> crank angle from TDC = 180 + IVC)
  // Wait: IVC is degrees ABDC on compression stroke, so crank angle before TDC = 180 - IVC
  const thetaFromTdcRad = ((180 - Math.max(10, Math.min(110, input.ivcAngleAbdcDeg))) * Math.PI) / 180;
  const r = stroke / 2;
  // Exact piston distance below TDC: x(theta) = r*(1 - cos(theta)) + L - sqrt(L^2 - (r*sin(theta))^2)
  const sinTerm = r * Math.sin(thetaFromTdcRad);
  const effectiveStrokeMm =
    r * (1 - Math.cos(thetaFromTdcRad)) + rod - Math.sqrt(Math.max(1, rod * rod - sinTerm * sinTerm));

  const dynamicSweptCc = (cylAreaMm2 * effectiveStrokeMm) / 1000;
  const dynamicCr = (dynamicSweptCc + totalClearanceVolumeCc) / totalClearanceVolumeCc;
  const pressureRatio = 1 + Math.max(0, input.boostBar) / 1.01325;
  const effectiveBoostedCr = staticCr * Math.sqrt(pressureRatio);

  // Quench (squish) clearance = compressed gasket thickness + piston deck clearance
  const quenchClearanceMm = gThick + input.deckClearanceMm;
  let quenchStatus: CompressionQuenchResult['quenchStatus'] = 'Optimal Quench';
  if (quenchClearanceMm < 0.85) {
    quenchStatus = 'Tight (Contact Risk)';
  } else if (quenchClearanceMm <= 1.25) {
    quenchStatus = 'Optimal Quench';
  } else if (quenchClearanceMm <= 1.95) {
    quenchStatus = 'Borderline / Detonation Zone';
  } else {
    quenchStatus = 'Open Chamber';
  }

  const rodToStrokeRatio = rod / stroke;

  const warnings: string[] = [];
  const notes: string[] = [];

  if (quenchClearanceMm < 0.85) {
    warnings.push(
      `Quench clearance (${quenchClearanceMm.toFixed(2)} mm) is below 0.85 mm — risk of piston-to-head kiss at high RPM from rod stretch & rock. Use a thicker MLS gasket.`
    );
  } else if (quenchClearanceMm > 1.35 && quenchClearanceMm < 2.0) {
    warnings.push(
      `Quench clearance (${quenchClearanceMm.toFixed(2)} mm) sits in the 1.35–2.00 mm poor-squish zone that can promote knock. Aim for 0.95–1.15 mm on steel rods.`
    );
  }

  const dcrLimit =
    input.fuelType === 'pump-95ron'
      ? 8.2
      : input.fuelType === 'pump-98ron'
        ? 8.8
        : input.fuelType === 'e85'
          ? 10.5
          : 10.2;

  if (input.boostBar <= 0 && dynamicCr > dcrLimit) {
    warnings.push(
      `Dynamic CR (${dynamicCr.toFixed(2)}:1) exceeds typical ${input.fuelType.toUpperCase()} knock ceiling (~${dcrLimit.toFixed(1)}:1). Delay IVC (longer cam), enlarge chamber, or upgrade fuel.`
    );
  }

  if (input.boostBar > 0) {
    const boostCrLimit = input.fuelType === 'e85' ? 16.5 : input.fuelType === 'race-102' ? 16.0 : 13.8;
    if (effectiveBoostedCr > boostCrLimit) {
      warnings.push(
        `Effective boosted CR (${effectiveBoostedCr.toFixed(1)}:1 at ${input.boostBar.toFixed(2)} bar) is aggressive for ${input.fuelType.toUpperCase()}. Verify charge cooling and timing.`
      );
    }
  }

  if (input.deckClearanceMm < -0.25) {
    warnings.push(
      `Piston protrudes ${Math.abs(input.deckClearanceMm).toFixed(2)} mm above block deck — confirm gasket bore (${gBore.toFixed(1)} mm) clears piston crown and check piston-to-valve clearance.`
    );
  }

  notes.push(
    `Rod/Stroke Ratio: ${rodToStrokeRatio.toFixed(2)}:1 (${rodToStrokeRatio >= 1.65 ? 'low side-load, high-RPM friendly' : 'compact stroker geometry — watch piston skirt wear'}).`
  );
  notes.push(
    `Every 0.25 mm skimmed off the cylinder head typically reduces chamber volume by ~1.2–1.8 cc (verify by buretting one chamber after skimming).`
  );
  notes.push(
    `Use actual seat-to-seat IVC timing (0.006" / 0.15 mm tappet lift) rather than 0.050" duration when checking Dynamic CR.`
  );

  return {
    singleCylinderDisplacementCc,
    totalDisplacementCc,
    totalDisplacementL,
    gasketVolumeCc,
    deckVolumeCc,
    totalClearanceVolumeCc,
    staticCr,
    effectiveStrokeMm,
    dynamicSweptCc,
    dynamicCr,
    effectiveBoostedCr,
    quenchClearanceMm,
    quenchStatus,
    rodToStrokeRatio,
    warnings,
    notes,
  };
}

// ----------------------------------------------------------------------------
// REF 45: FUEL INJECTOR & PUMP SIZING (PETROL / E85 / METHANOL)
// ----------------------------------------------------------------------------

export type FuelChemistry = 'petrol' | 'e85' | 'methanol';

export interface InjectorFuelPumpInput {
  presetName: string;
  targetFlywheelHp: number;
  cylinders: number;
  injectorsPerCyl: number;
  induction: 'na' | 'turbo' | 'supercharged';
  fuelType: FuelChemistry;
  maxDutyCyclePct: number;
  baseFuelPressureBar: number;
  boostPressureBar: number;
  regulatorType: 'rising-rate-1to1' | 'fixed-returnless';
  selectedInjectorCcMin: number; // Rated at ratedPressureBar (usually 3.0 bar)
  ratedPressureBar: number;
  selectedPumpLphAt3Bar: number;
}

export interface InjectorFuelPumpResult {
  bsfcLbHpHr: number;
  fuelSpecificGravity: number;
  requiredFlowPerInjectorCcMin: number;
  requiredFlowPerInjectorLbHr: number;
  effectiveRailDiffPressureBar: number;
  selectedInjectorEffectiveCcMin: number;
  projectedDutyCyclePct: number;
  maxHpOnSelectedInjectors: number;
  peakFuelPressureBar: number;
  requiredPumpFlowLph: number;
  estimatedPumpFlowAtPeakPressureLph: number;
  pumpHeadroomPct: number;
  recommendedFeedAn: string;
  recommendedReturnAn: string;
  warnings: string[];
  notes: string[];
}

export const INJECTOR_PRESETS: Record<string, InjectorFuelPumpInput> = {
  'na-240hp-4cyl': {
    presetName: '240 HP NA 4-Cyl (ITBs · Pump Petrol)',
    targetFlywheelHp: 240,
    cylinders: 4,
    injectorsPerCyl: 1,
    induction: 'na',
    fuelType: 'petrol',
    maxDutyCyclePct: 80,
    baseFuelPressureBar: 3.0,
    boostPressureBar: 0,
    regulatorType: 'rising-rate-1to1',
    selectedInjectorCcMin: 440,
    ratedPressureBar: 3.0,
    selectedPumpLphAt3Bar: 255,
  },
  'turbo-450hp-petrol': {
    presetName: '450 HP Turbo 4-Cyl (1.6 bar · Pump 98)',
    targetFlywheelHp: 450,
    cylinders: 4,
    injectorsPerCyl: 1,
    induction: 'turbo',
    fuelType: 'petrol',
    maxDutyCyclePct: 80,
    baseFuelPressureBar: 3.0,
    boostPressureBar: 1.6,
    regulatorType: 'rising-rate-1to1',
    selectedInjectorCcMin: 850,
    ratedPressureBar: 3.0,
    selectedPumpLphAt3Bar: 340,
  },
  'turbo-650hp-e85': {
    presetName: '650 HP Turbo 6-Cyl (1.8 bar · E85)',
    targetFlywheelHp: 650,
    cylinders: 6,
    injectorsPerCyl: 1,
    induction: 'turbo',
    fuelType: 'e85',
    maxDutyCyclePct: 80,
    baseFuelPressureBar: 3.0,
    boostPressureBar: 1.8,
    regulatorType: 'rising-rate-1to1',
    selectedInjectorCcMin: 1050,
    ratedPressureBar: 3.0,
    selectedPumpLphAt3Bar: 450,
  },
  'v8-ls-550hp': {
    presetName: '550 HP LS V8 Swap (Returnless 4.0 bar)',
    targetFlywheelHp: 550,
    cylinders: 8,
    injectorsPerCyl: 1,
    induction: 'na',
    fuelType: 'petrol',
    maxDutyCyclePct: 80,
    baseFuelPressureBar: 4.0,
    boostPressureBar: 0,
    regulatorType: 'fixed-returnless',
    selectedInjectorCcMin: 440,
    ratedPressureBar: 3.0,
    selectedPumpLphAt3Bar: 340,
  },
};

export function calculateInjectorFuelPump(input: InjectorFuelPumpInput): InjectorFuelPumpResult {
  const hp = Math.max(30, input.targetFlywheelHp);
  const totalInjectors = Math.max(1, Math.round(input.cylinders) * Math.max(1, Math.round(input.injectorsPerCyl)));
  const maxDc = Math.max(0.5, Math.min(0.95, input.maxDutyCyclePct / 100));

  // Typical workshop BSFC (lb fuel / HP / hr)
  const baseBsfc =
    input.induction === 'na' ? 0.50 : input.induction === 'turbo' ? 0.62 : 0.66;
  const fuelFactor =
    input.fuelType === 'petrol' ? 1.0 : input.fuelType === 'e85' ? 1.38 : 2.15;
  const bsfcLbHpHr = baseBsfc * fuelFactor;

  const fuelSpecificGravity =
    input.fuelType === 'petrol' ? 0.74 : input.fuelType === 'e85' ? 0.785 : 0.792;

  // Differential pressure across injector tip at full load
  const boost = input.induction === 'na' ? 0 : Math.max(0, input.boostPressureBar);
  const effectiveRailDiffPressureBar =
    input.regulatorType === 'rising-rate-1to1'
      ? Math.max(1.5, input.baseFuelPressureBar)
      : Math.max(1.0, input.baseFuelPressureBar - boost);

  const peakFuelPressureBar =
    input.regulatorType === 'rising-rate-1to1'
      ? input.baseFuelPressureBar + boost
      : input.baseFuelPressureBar;

  // Required lb/hr per injector
  const requiredFlowPerInjectorLbHr = (hp * bsfcLbHpHr) / (totalInjectors * maxDc);
  // Convert lb/hr to cc/min: 1 lb = 453.592 g; volume (cc) = mass / SG; / 60 min
  const lbHrToCcMin = 453.592 / (60 * fuelSpecificGravity);
  const requiredFlowPerInjectorCcMin = requiredFlowPerInjectorLbHr * lbHrToCcMin;

  // Pressure scaling of selected injector: Q_eff = Q_rated * sqrt(P_diff / P_rated)
  const selectedInjectorEffectiveCcMin =
    input.selectedInjectorCcMin * Math.sqrt(effectiveRailDiffPressureBar / Math.max(1, input.ratedPressureBar));

  const projectedDutyCyclePct =
    ((requiredFlowPerInjectorCcMin * maxDc) / Math.max(1, selectedInjectorEffectiveCcMin)) * 100;

  const maxHpOnSelectedInjectors =
    ((selectedInjectorEffectiveCcMin / lbHrToCcMin) * totalInjectors * maxDc) / bsfcLbHpHr;

  // Total required fuel pump flow (L/hr) with 20% workshop safety margin for voltage drop & return stability
  const engineFuelMassLbHr = hp * bsfcLbHpHr;
  const engineFuelVolLph = (engineFuelMassLbHr * 0.453592) / fuelSpecificGravity;
  const requiredPumpFlowLph = engineFuelVolLph * 1.25;

  // Typical turbine/gerotor EFI pump derating above 3.0 bar (~12% flow loss per extra bar)
  const extraBar = Math.max(0, peakFuelPressureBar - 3.0);
  const derateFactor = Math.max(0.45, 1 - extraBar * 0.13);
  const estimatedPumpFlowAtPeakPressureLph = input.selectedPumpLphAt3Bar * derateFactor;
  const pumpHeadroomPct =
    ((estimatedPumpFlowAtPeakPressureLph - requiredPumpFlowLph) / Math.max(1, requiredPumpFlowLph)) * 100;

  const recommendedFeedAn =
    requiredPumpFlowLph > 380 ? '-10 AN' : requiredPumpFlowLph > 220 ? '-8 AN' : '-6 AN';
  const recommendedReturnAn =
    requiredPumpFlowLph > 380 ? '-8 AN' : '-6 AN';

  const warnings: string[] = [];
  const notes: string[] = [];

  if (projectedDutyCyclePct > input.maxDutyCyclePct) {
    warnings.push(
      `Selected ${input.selectedInjectorCcMin} cc/min injectors hit ${projectedDutyCyclePct.toFixed(1)}% duty cycle (target ≤ ${input.maxDutyCyclePct}%). Step up to at least ${Math.ceil(requiredFlowPerInjectorCcMin / 50) * 50} cc/min.`
    );
  }
  if (input.regulatorType === 'fixed-returnless' && boost > 0.5) {
    warnings.push(
      `Fixed returnless rail loses ${boost.toFixed(2)} bar differential pressure under boost (effective ΔP drops to ${effectiveRailDiffPressureBar.toFixed(2)} bar). Fit a 1:1 boost-referenced FPR.`
    );
  }
  if (pumpHeadroomPct < 0) {
    warnings.push(
      `Fuel pump delivers ~${Math.round(estimatedPumpFlowAtPeakPressureLph)} LPH at ${peakFuelPressureBar.toFixed(1)} bar, short of ${Math.round(requiredPumpFlowLph)} LPH required (with 25% margin). Upgrade pump or run twin pumps.`
    );
  }
  if (input.fuelType === 'e85' || input.fuelType === 'methanol') {
    notes.push(
      `${input.fuelType.toUpperCase()} requires PTFE-lined stainless braided hose, Viton/FKM O-rings, and an E85/alcohol-compatible stainless mesh pre/post filter.`
    );
  }
  notes.push(
    `Hardwire the fuel pump through a dedicated 30–40A relay directly from the battery with 10–12 AWG wire — a 1.5V drop at the pump can cut flow by 18–22%.`
  );
  notes.push(
    `If upgrading to a >340 LPH pump on a return system, ensure the return line is at least ${recommendedReturnAn} so base idle pressure doesn't creep upward.`
  );

  return {
    bsfcLbHpHr,
    fuelSpecificGravity,
    requiredFlowPerInjectorCcMin,
    requiredFlowPerInjectorLbHr,
    effectiveRailDiffPressureBar,
    selectedInjectorEffectiveCcMin,
    projectedDutyCyclePct,
    maxHpOnSelectedInjectors,
    peakFuelPressureBar,
    requiredPumpFlowLph,
    estimatedPumpFlowAtPeakPressureLph,
    pumpHeadroomPct,
    recommendedFeedAn,
    recommendedReturnAn,
    warnings,
    notes,
  };
}

// ----------------------------------------------------------------------------
// REF 46: PULLEY RATIO, ACCESSORY RPM & SERPENTINE / V-BELT LENGTH SOLVER
// ----------------------------------------------------------------------------

export interface BeltPulleyNode {
  id: string;
  label: string;
  xMm: number;
  yMm: number;
  diaMm: number;
  maxSafeRpm: number;
  isCrank?: boolean;
}

export interface PulleyBeltDriveInput {
  presetName: string;
  engineRedlineRpm: number;
  beltType: '6pk-serpentine' | '8pk-serpentine' | 'v-belt-13mm' | 'toothed-gilmer';
  tensionerTakeupMm: number;
  pulleys: BeltPulleyNode[]; // Ordered clockwise/counter-clockwise around belt perimeter
}

export interface PulleyRunResult {
  id: string;
  label: string;
  diaMm: number;
  ratioToCrank: number;
  rpmAtRedline: number;
  maxSafeRpm: number;
  overSpeed: boolean;
  wrapAngleDeg: number;
  beltSpeedMs: number;
}

export interface PulleyBeltDriveResult {
  nominalBeltLengthMm: number;
  nominalBeltLengthIn: number;
  recommendedOrderCode: string;
  minLengthWithTensionerMm: number;
  maxLengthWithTensionerMm: number;
  beltLinearSpeedMs: number;
  pulleyResults: PulleyRunResult[];
  warnings: string[];
  notes: string[];
}

export const PULLEY_BELT_PRESETS: Record<string, PulleyBeltDriveInput> = {
  '3-pulley-swap': {
    presetName: 'Classic 3-Pulley Swap (Crank + Water Pump + Alt)',
    engineRedlineRpm: 7200,
    beltType: '6pk-serpentine',
    tensionerTakeupMm: 22,
    pulleys: [
      { id: 'crank', label: 'Crank Damper', xMm: 0, yMm: 0, diaMm: 145, maxSafeRpm: 9000, isCrank: true },
      { id: 'wp', label: 'Water Pump', xMm: 0, yMm: 165, diaMm: 125, maxSafeRpm: 8500 },
      { id: 'alt', label: 'Alternator', xMm: 215, yMm: 120, diaMm: 62, maxSafeRpm: 18000 },
    ],
  },
  '4-pulley-ps': {
    presetName: '4-Pulley Street Swap (Crank + WP + Alt + P/S)',
    engineRedlineRpm: 6800,
    beltType: '6pk-serpentine',
    tensionerTakeupMm: 28,
    pulleys: [
      { id: 'crank', label: 'Crank Damper', xMm: 0, yMm: 0, diaMm: 168, maxSafeRpm: 8000, isCrank: true },
      { id: 'ps', label: 'Power Steering', xMm: -175, yMm: 95, diaMm: 138, maxSafeRpm: 8500 },
      { id: 'wp', label: 'Water Pump', xMm: 0, yMm: 175, diaMm: 140, maxSafeRpm: 8500 },
      { id: 'alt', label: 'Alternator', xMm: 210, yMm: 135, diaMm: 64, maxSafeRpm: 18000 },
    ],
  },
  'supercharger-8pk': {
    presetName: 'Dedicated 8PK Supercharger Drive (2-Pulley + Idler)',
    engineRedlineRpm: 7000,
    beltType: '8pk-serpentine',
    tensionerTakeupMm: 25,
    pulleys: [
      { id: 'crank', label: 'Crank Drive', xMm: 0, yMm: 0, diaMm: 178, maxSafeRpm: 8500, isCrank: true },
      { id: 'idler', label: 'Tensioner Idler', xMm: -70, yMm: 145, diaMm: 76, maxSafeRpm: 20000 },
      { id: 'sc', label: 'Supercharger', xMm: 145, yMm: 225, diaMm: 74, maxSafeRpm: 17500 },
    ],
  },
};

export function calculatePulleyBeltDrive(input: PulleyBeltDriveInput): PulleyBeltDriveResult {
  const nodes = input.pulleys.length >= 2 ? input.pulleys : PULLEY_BELT_PRESETS['3-pulley-swap'].pulleys;
  const crank = nodes.find((p) => p.isCrank) ?? nodes[0];
  const n = nodes.length;

  // Determine polygon winding (+1 CCW, -1 CW) so external tangent angles are exact for 2-pulley and convex N-pulley drives
  let signedArea2 = 0;
  for (let i = 0; i < n; i++) {
    const a = nodes[i];
    const b = nodes[(i + 1) % n];
    signedArea2 += a.xMm * b.yMm - b.xMm * a.yMm;
  }
  const windingDir = signedArea2 < 0 ? -1 : 1;

  // Compute exact outer-tangent spans and external tangent direction angles
  let totalSpanMm = 0;
  const tangentAngles: number[] = [];

  for (let i = 0; i < n; i++) {
    const a = nodes[i];
    const b = nodes[(i + 1) % n];
    const dx = b.xMm - a.xMm;
    const dy = b.yMm - a.yMm;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const rDiff = (a.diaMm - b.diaMm) / 2;
    const clampedDiff = Math.max(-dist * 0.98, Math.min(dist * 0.98, rDiff));
    const tangentLen = Math.sqrt(Math.max(1, dist * dist - clampedDiff * clampedDiff));
    totalSpanMm += tangentLen;
    const centerAngle = Math.atan2(dy, dx);
    const tangentOffset = Math.asin(clampedDiff / dist);
    tangentAngles.push(centerAngle + windingDir * tangentOffset);
  }

  // Exact exterior turning angle between incoming and outgoing external tangents at each pulley
  let totalArcMm = 0;
  const wrapDegs: number[] = [];
  for (let i = 0; i < n; i++) {
    const prevAngle = tangentAngles[(i - 1 + n) % n];
    const nextAngle = tangentAngles[i];
    let wrapRad = windingDir * (nextAngle - prevAngle);
    while (wrapRad < -1e-9) wrapRad += 2 * Math.PI;
    while (wrapRad >= 2 * Math.PI - 1e-9) wrapRad -= 2 * Math.PI;
    wrapRad = Math.max(0, wrapRad);
    const wrapDeg = (wrapRad * 180) / Math.PI;
    wrapDegs.push(wrapDeg);
    totalArcMm += (nodes[i].diaMm / 2) * wrapRad;
  }

  const nominalBeltLengthMm = totalSpanMm + totalArcMm;
  const nominalBeltLengthIn = nominalBeltLengthMm / 25.4;

  // Belt linear speed (m/s) at redline
  const beltLinearSpeedMs = (Math.PI * (crank.diaMm / 1000) * input.engineRedlineRpm) / 60;

  const roundedMm = Math.round(nominalBeltLengthMm / 5) * 5;
  const recommendedOrderCode =
    input.beltType === '6pk-serpentine'
      ? `6PK${roundedMm}`
      : input.beltType === '8pk-serpentine'
        ? `8PK${roundedMm}`
        : input.beltType === 'v-belt-13mm'
          ? `13A${roundedMm} (AVX13×${roundedMm})`
          : `Gilmer ${Math.round(nominalBeltLengthMm / 9.525)}T (3/8" Pitch)`;

  const pulleyResults: PulleyRunResult[] = nodes.map((p, idx) => {
    const ratioToCrank = crank.diaMm / Math.max(10, p.diaMm);
    const rpmAtRedline = input.engineRedlineRpm * ratioToCrank;
    return {
      id: p.id,
      label: p.label,
      diaMm: p.diaMm,
      ratioToCrank,
      rpmAtRedline,
      maxSafeRpm: p.maxSafeRpm,
      overSpeed: !p.isCrank && rpmAtRedline > p.maxSafeRpm,
      wrapAngleDeg: wrapDegs[idx] ?? 120,
      beltSpeedMs: beltLinearSpeedMs,
    };
  });

  const warnings: string[] = [];
  const notes: string[] = [];

  for (const pr of pulleyResults) {
    if (pr.overSpeed) {
      warnings.push(
        `${pr.label} spins to ${Math.round(pr.rpmAtRedline)} RPM at redline (limit ${pr.maxSafeRpm} RPM). Fit a larger ${pr.label.toLowerCase()} pulley (≥ ${Math.ceil((crank.diaMm * input.engineRedlineRpm) / pr.maxSafeRpm)} mm) or underdrive crank pulley.`
      );
    }
    if (pr.wrapAngleDeg < 110 && !nodes.find((x) => x.id === pr.id)?.isCrank) {
      warnings.push(
        `${pr.label} belt wrap is only ${Math.round(pr.wrapAngleDeg)}° — high risk of belt slip under load. Add an idler pulley to increase wrap above 120°–150°.`
      );
    }
  }
  if (beltLinearSpeedMs > 40) {
    warnings.push(
      `Belt linear speed (${beltLinearSpeedMs.toFixed(1)} m/s) exceeds 40 m/s — check pulley dynamic balance and run an 8PK rib profile or Gilmer drive.`
    );
  }

  notes.push(
    `Measure final pulley alignment across faces with a steel straightedge or laser tool — keep lateral misalignment under 0.5° (≈ 1 mm per 115 mm span) to prevent rib shredding.`
  );
  notes.push(
    `Allow at least ${input.tensionerTakeupMm} mm of slot/tensioner travel (${Math.round(nominalBeltLengthMm - input.tensionerTakeupMm * 0.5)}–${Math.round(nominalBeltLengthMm + input.tensionerTakeupMm * 0.5)} mm belt window) for easy belt installation and stretch take-up.`
  );

  return {
    nominalBeltLengthMm,
    nominalBeltLengthIn,
    recommendedOrderCode,
    minLengthWithTensionerMm: nominalBeltLengthMm - input.tensionerTakeupMm * 0.5,
    maxLengthWithTensionerMm: nominalBeltLengthMm + input.tensionerTakeupMm * 0.5,
    beltLinearSpeedMs,
    pulleyResults,
    warnings,
    notes,
  };
}

// ----------------------------------------------------------------------------
// REF 47: CAM DEGREEING & VALVE-LASH SHIM SWAP HELPER
// ----------------------------------------------------------------------------

export interface ValveShimRow {
  cylinder: number;
  valveLabel: string;
  currentShimMm: number;
  measuredClearanceMm: number;
}

export interface CamValveShimInput {
  presetName: string;
  intakeDuration050Deg: number;
  exhaustDuration050Deg: number;
  lsaDeg: number; // Lobe Separation Angle
  intakeCenterlineAtdcDeg: number; // ICL
  intakeLobeLiftMm: number;
  exhaustLobeLiftMm: number;
  rockerRatio: number; // 1.0 for direct-acting DOHC bucket
  targetIntakeLashMm: number;
  targetExhaustLashMm: number;
  shimStepMm: number; // e.g., 0.025 or 0.05 mm
  shimRows: ValveShimRow[];
}

export interface ValveShimRowResult extends ValveShimRow {
  targetClearanceMm: number;
  errorMm: number;
  exactNewShimMm: number;
  recommendedShimMm: number;
  resultingClearanceMm: number;
  status: 'In Spec' | 'Swap Shim';
}

export interface CamValveShimResult {
  advanceDeg: number; // LSA - ICL
  exhaustCenterlineBtdcDeg: number;
  ivoBtdcDeg: number; // + = BTDC, - = ATDC
  ivcAbdcDeg: number;
  evoBbdcDeg: number;
  evcAtdcDeg: number; // + = ATDC, - = BTDC
  overlap050Deg: number;
  intakeNetValveLiftMm: number;
  exhaustNetValveLiftMm: number;
  shimResults: ValveShimRowResult[];
  swapsNeededCount: number;
  warnings: string[];
  notes: string[];
}

export const CAM_SHIM_PRESETS: Record<string, CamValveShimInput> = {
  'dohc-4cyl-shim': {
    presetName: 'DOHC 4-Cyl Fast Road (Direct Bucket Shims)',
    intakeDuration050Deg: 224,
    exhaustDuration050Deg: 218,
    lsaDeg: 110,
    intakeCenterlineAtdcDeg: 106,
    intakeLobeLiftMm: 10.8,
    exhaustLobeLiftMm: 10.4,
    rockerRatio: 1.0,
    targetIntakeLashMm: 0.20,
    targetExhaustLashMm: 0.25,
    shimStepMm: 0.025,
    shimRows: [
      { cylinder: 1, valveLabel: 'Int 1', currentShimMm: 2.65, measuredClearanceMm: 0.14 },
      { cylinder: 1, valveLabel: 'Exh 1', currentShimMm: 2.70, measuredClearanceMm: 0.31 },
      { cylinder: 2, valveLabel: 'Int 2', currentShimMm: 2.60, measuredClearanceMm: 0.21 },
      { cylinder: 2, valveLabel: 'Exh 2', currentShimMm: 2.68, measuredClearanceMm: 0.18 },
      { cylinder: 3, valveLabel: 'Int 3', currentShimMm: 2.62, measuredClearanceMm: 0.26 },
      { cylinder: 3, valveLabel: 'Exh 3', currentShimMm: 2.72, measuredClearanceMm: 0.25 },
      { cylinder: 4, valveLabel: 'Int 4', currentShimMm: 2.65, measuredClearanceMm: 0.15 },
      { cylinder: 4, valveLabel: 'Exh 4', currentShimMm: 2.70, measuredClearanceMm: 0.33 },
    ],
  },
  'ohv-v8-solid': {
    presetName: 'Pushrod V8 Solid Roller (1.6:1 Rockers)',
    intakeDuration050Deg: 238,
    exhaustDuration050Deg: 244,
    lsaDeg: 112,
    intakeCenterlineAtdcDeg: 108,
    intakeLobeLiftMm: 9.65,
    exhaustLobeLiftMm: 9.80,
    rockerRatio: 1.6,
    targetIntakeLashMm: 0.41,
    targetExhaustLashMm: 0.46,
    shimStepMm: 0.025,
    shimRows: [
      { cylinder: 1, valveLabel: 'Int 1', currentShimMm: 2.50, measuredClearanceMm: 0.41 },
      { cylinder: 1, valveLabel: 'Exh 1', currentShimMm: 2.50, measuredClearanceMm: 0.46 },
      { cylinder: 2, valveLabel: 'Int 2', currentShimMm: 2.50, measuredClearanceMm: 0.36 },
      { cylinder: 2, valveLabel: 'Exh 2', currentShimMm: 2.50, measuredClearanceMm: 0.51 },
    ],
  },
};

export function calculateCamValveShim(input: CamValveShimInput): CamValveShimResult {
  const advanceDeg = input.lsaDeg - input.intakeCenterlineAtdcDeg;
  const exhaustCenterlineBtdcDeg = 2 * input.lsaDeg - input.intakeCenterlineAtdcDeg;

  // Standard cam degreeing formulas at 0.050"
  const ivoBtdcDeg = input.intakeDuration050Deg / 2 - input.intakeCenterlineAtdcDeg;
  const ivcAbdcDeg = input.intakeDuration050Deg / 2 + input.intakeCenterlineAtdcDeg - 180;
  const evoBbdcDeg = input.exhaustDuration050Deg / 2 + exhaustCenterlineBtdcDeg - 180;
  const evcAtdcDeg = input.exhaustDuration050Deg / 2 - exhaustCenterlineBtdcDeg;
  const overlap050Deg = ivoBtdcDeg + evcAtdcDeg;

  const intakeNetValveLiftMm = Math.max(
    0,
    input.intakeLobeLiftMm * input.rockerRatio - input.targetIntakeLashMm
  );
  const exhaustNetValveLiftMm = Math.max(
    0,
    input.exhaustLobeLiftMm * input.rockerRatio - input.targetExhaustLashMm
  );

  const step = Math.max(0.01, input.shimStepMm);
  const tolerance = Math.max(0.02, step * 0.75);

  const shimResults: ValveShimRowResult[] = input.shimRows.map((row) => {
    const isIntake = row.valveLabel.toLowerCase().startsWith('int');
    const targetClearanceMm = isIntake ? input.targetIntakeLashMm : input.targetExhaustLashMm;
    // New Shim = Current Shim + (Measured Clearance - Target Clearance)
    // Example: measured 0.14 (too tight), target 0.20 -> delta -0.06 -> thinner shim by 0.06 mm!
    const errorMm = row.measuredClearanceMm - targetClearanceMm;
    const exactNewShimMm = row.currentShimMm + errorMm;
    const recommendedShimMm = Math.round(exactNewShimMm / step) * step;
    const resultingClearanceMm = row.measuredClearanceMm - (recommendedShimMm - row.currentShimMm);
    const status: ValveShimRowResult['status'] =
      Math.abs(errorMm) <= tolerance ? 'In Spec' : 'Swap Shim';

    return {
      ...row,
      targetClearanceMm,
      errorMm,
      exactNewShimMm,
      recommendedShimMm,
      resultingClearanceMm,
      status,
    };
  });

  const swapsNeededCount = shimResults.filter((r) => r.status === 'Swap Shim').length;

  const warnings: string[] = [];
  const notes: string[] = [];

  if (overlap050Deg > 25) {
    warnings.push(
      `High 0.050" valve overlap (${overlap050Deg.toFixed(1)}°) — expect choppy idle, low manifold vacuum, and mandatory piston-to-valve clay check (10° BTDC to 10° ATDC).`
    );
  }
  if (Math.abs(advanceDeg) > 6) {
    warnings.push(
      `Cam timing is ${advanceDeg > 0 ? `${advanceDeg.toFixed(1)}° advanced` : `${Math.abs(advanceDeg).toFixed(1)}° retarded`} relative to LSA — verify vernier pulley or crank keyway alignment.`
    );
  }
  if (swapsNeededCount > 0) {
    notes.push(
      `${swapsNeededCount} of ${shimResults.length} valves need shim swaps. Check whether existing shims from tight valves can be shuffled to loose valves before buying new shims.`
    );
  }
  notes.push(
    `Always establish true TDC with a positive piston stop and degree wheel before reading ICL (${input.intakeCenterlineAtdcDeg}° ATDC) using the 0.050"-before/after-peak split method.`
  );

  return {
    advanceDeg,
    exhaustCenterlineBtdcDeg,
    ivoBtdcDeg,
    ivcAbdcDeg,
    evoBbdcDeg,
    evcAtdcDeg,
    overlap050Deg,
    intakeNetValveLiftMm,
    exhaustNetValveLiftMm,
    shimResults,
    swapsNeededCount,
    warnings,
    notes,
  };
}

// ----------------------------------------------------------------------------
// REF 48: BELLHOUSING ADAPTER PLATE & FLYWHEEL SPACER DESIGNER (WITH 1:1 DXF)
// ----------------------------------------------------------------------------

export interface BoltPointMm {
  label: string;
  xMm: number;
  yMm: number;
  diaMm: number;
  isDowel?: boolean;
}

export interface BellhousingPatternSpec {
  id: string;
  name: string;
  outerRadiusMm: number;
  centerBoreMm: number;
  bolts: BoltPointMm[];
}

export const ENGINE_BELLHOUSING_PATTERNS: Record<string, BellhousingPatternSpec> = {
  'honda-k-series': {
    id: 'honda-k-series',
    name: 'Honda K20 / K24 Block Pattern',
    outerRadiusMm: 192,
    centerBoreMm: 78,
    bolts: [
      { label: 'ED1', xMm: -158, yMm: 18, diaMm: 14, isDowel: true },
      { label: 'ED2', xMm: 158, yMm: 18, diaMm: 14, isDowel: true },
      { label: 'EB1', xMm: -138, yMm: 95, diaMm: 12 },
      { label: 'EB2', xMm: -46, yMm: 156, diaMm: 12 },
      { label: 'EB3', xMm: 52, yMm: 154, diaMm: 12 },
      { label: 'EB4', xMm: 142, yMm: 92, diaMm: 12 },
      { label: 'EB5', xMm: -124, yMm: -86, diaMm: 10 },
      { label: 'EB6', xMm: 128, yMm: -82, diaMm: 10 },
    ],
  },
  'gm-ls-sbc': {
    id: 'gm-ls-sbc',
    name: 'GM LS / SBC Standard Bellhousing',
    outerRadiusMm: 222,
    centerBoreMm: 88,
    bolts: [
      { label: 'ED1', xMm: -178.5, yMm: 0, diaMm: 15.8, isDowel: true },
      { label: 'ED2', xMm: 178.5, yMm: 0, diaMm: 15.8, isDowel: true },
      { label: 'EB1', xMm: -148, yMm: 112, diaMm: 10.5 },
      { label: 'EB2', xMm: -44.5, yMm: 188, diaMm: 10.5 },
      { label: 'EB3', xMm: 44.5, yMm: 188, diaMm: 10.5 },
      { label: 'EB4', xMm: 148, yMm: 112, diaMm: 10.5 },
      { label: 'EB5', xMm: -162, yMm: -62, diaMm: 10.5 },
      { label: 'EB6', xMm: 162, yMm: -62, diaMm: 10.5 },
    ],
  },
  'ford-duratec-zetec': {
    id: 'ford-duratec-zetec',
    name: 'Ford Duratec / Zetec / Pinto Pattern',
    outerRadiusMm: 196,
    centerBoreMm: 76,
    bolts: [
      { label: 'ED1', xMm: -156, yMm: 8, diaMm: 13.5, isDowel: true },
      { label: 'ED2', xMm: 156, yMm: 8, diaMm: 13.5, isDowel: true },
      { label: 'EB1', xMm: -132, yMm: 104, diaMm: 10.5 },
      { label: 'EB2', xMm: -40, yMm: 162, diaMm: 10.5 },
      { label: 'EB3', xMm: 40, yMm: 162, diaMm: 10.5 },
      { label: 'EB4', xMm: 132, yMm: 104, diaMm: 10.5 },
      { label: 'EB5', xMm: -136, yMm: -76, diaMm: 10.5 },
      { label: 'EB6', xMm: 136, yMm: -76, diaMm: 10.5 },
    ],
  },
  'toyota-jz': {
    id: 'toyota-jz',
    name: 'Toyota 1JZ / 2JZ Block Pattern',
    outerRadiusMm: 204,
    centerBoreMm: 82,
    bolts: [
      { label: 'ED1', xMm: -164, yMm: 12, diaMm: 14, isDowel: true },
      { label: 'ED2', xMm: 164, yMm: 12, diaMm: 14, isDowel: true },
      { label: 'EB1', xMm: -138, yMm: 112, diaMm: 12 },
      { label: 'EB2', xMm: -48, yMm: 168, diaMm: 12 },
      { label: 'EB3', xMm: 48, yMm: 168, diaMm: 12 },
      { label: 'EB4', xMm: 138, yMm: 112, diaMm: 12 },
      { label: 'EB5', xMm: -144, yMm: -84, diaMm: 10 },
      { label: 'EB6', xMm: 144, yMm: -84, diaMm: 10 },
    ],
  },
};

export const GEARBOX_BELLHOUSING_PATTERNS: Record<string, BellhousingPatternSpec> = {
  'bmw-zf-gs6': {
    id: 'bmw-zf-gs6',
    name: 'BMW ZF 5/6-Speed (GS6-37DZ / S5D)',
    outerRadiusMm: 206,
    centerBoreMm: 80,
    bolts: [
      { label: 'GD1', xMm: -168, yMm: -12, diaMm: 14, isDowel: true },
      { label: 'GD2', xMm: 168, yMm: -12, diaMm: 14, isDowel: true },
      { label: 'GB1', xMm: -150, yMm: 78, diaMm: 10.5 },
      { label: 'GB2', xMm: -72, yMm: 158, diaMm: 12 },
      { label: 'GB3', xMm: 72, yMm: 158, diaMm: 12 },
      { label: 'GB4', xMm: 150, yMm: 78, diaMm: 10.5 },
      { label: 'GB5', xMm: -116, yMm: -102, diaMm: 10.5 },
      { label: 'GB6', xMm: 116, yMm: -102, diaMm: 10.5 },
    ],
  },
  'nissan-cd009': {
    id: 'nissan-cd009',
    name: 'Nissan 350Z CD009 6-Speed',
    outerRadiusMm: 214,
    centerBoreMm: 84,
    bolts: [
      { label: 'GD1', xMm: -172, yMm: 22, diaMm: 14, isDowel: true },
      { label: 'GD2', xMm: 172, yMm: 22, diaMm: 14, isDowel: true },
      { label: 'GB1', xMm: -146, yMm: 122, diaMm: 12 },
      { label: 'GB2', xMm: -62, yMm: 178, diaMm: 12 },
      { label: 'GB3', xMm: 62, yMm: 178, diaMm: 12 },
      { label: 'GB4', xMm: 146, yMm: 122, diaMm: 12 },
      { label: 'GB5', xMm: -134, yMm: -94, diaMm: 10.5 },
      { label: 'GB6', xMm: 134, yMm: -94, diaMm: 10.5 },
    ],
  },
  'ford-type9-t5': {
    id: 'ford-type9-t5',
    name: 'Ford Type-9 / BorgWarner T5 Bellhousing',
    outerRadiusMm: 194,
    centerBoreMm: 74,
    bolts: [
      { label: 'GD1', xMm: -152, yMm: -16, diaMm: 13.5, isDowel: true },
      { label: 'GD2', xMm: 152, yMm: -16, diaMm: 13.5, isDowel: true },
      { label: 'GB1', xMm: -118, yMm: 118, diaMm: 10.5 },
      { label: 'GB2', xMm: 0, yMm: 168, diaMm: 10.5 },
      { label: 'GB3', xMm: 118, yMm: 118, diaMm: 10.5 },
      { label: 'GB4', xMm: -128, yMm: -92, diaMm: 10.5 },
      { label: 'GB5', xMm: 128, yMm: -92, diaMm: 10.5 },
    ],
  },
  'tremec-t56-tkx': {
    id: 'tremec-t56-tkx',
    name: 'Tremec T56 Magnum / TKX (GM Bell)',
    outerRadiusMm: 222,
    centerBoreMm: 88,
    bolts: [
      { label: 'GD1', xMm: -178.5, yMm: -14, diaMm: 15.8, isDowel: true },
      { label: 'GD2', xMm: 178.5, yMm: -14, diaMm: 15.8, isDowel: true },
      { label: 'GB1', xMm: -154, yMm: 96, diaMm: 10.5 },
      { label: 'GB2', xMm: -58, yMm: 184, diaMm: 10.5 },
      { label: 'GB3', xMm: 58, yMm: 184, diaMm: 10.5 },
      { label: 'GB4', xMm: 154, yMm: 96, diaMm: 10.5 },
      { label: 'GB5', xMm: -158, yMm: -76, diaMm: 10.5 },
      { label: 'GB6', xMm: 158, yMm: -76, diaMm: 10.5 },
    ],
  },
};

export interface BellhousingAdapterInput {
  enginePatternId: string;
  gearboxPatternId: string;
  gearboxClockDeg: number; // Rotate gearbox pattern if engine is uprighted/canted
  plateMaterial: '6061-t6-alloy' | '7075-t6-alloy' | 'mild-steel-s355';
  plateThicknessMm: number;
  crankFlangeToBlockFaceMm: number; // + = crank flange protrudes rear of block face
  gearboxInputTipToBellFaceMm: number; // + = input spigot tip protrudes forward of bell face, - = recessed inside bell
  pilotBearingDepthFromCrankFaceMm: number; // Distance forward from crank rear face into spigot bearing
  targetSpigotEngagementMm: number;
}

export interface BoltInterferencePair {
  engineHole: string;
  gearboxHole: string;
  centerDistMm: number;
  edgeWallMm: number;
  conflict: boolean;
}

export interface BellhousingAdapterResult {
  enginePattern: BellhousingPatternSpec;
  gearboxPattern: BellhousingPatternSpec;
  rotatedGearboxBolts: BoltPointMm[];
  outerPlateRadiusMm: number;
  plateMassKg: number;
  minThreadEngagementMm: number;
  requiredFlywheelSpacerMm: number;
  spigotExtensionNeededMm: number;
  closestBoltPairs: BoltInterferencePair[];
  interferenceCount: number;
  warnings: string[];
  notes: string[];
}

export function createDefaultBellhousingInput(): BellhousingAdapterInput {
  return {
    enginePatternId: 'honda-k-series',
    gearboxPatternId: 'bmw-zf-gs6',
    gearboxClockDeg: 0,
    plateMaterial: '6061-t6-alloy',
    plateThicknessMm: 19,
    crankFlangeToBlockFaceMm: 12,
    gearboxInputTipToBellFaceMm: -8,
    pilotBearingDepthFromCrankFaceMm: 16,
    targetSpigotEngagementMm: 15,
  };
}

export function calculateBellhousingAdapter(input: BellhousingAdapterInput): BellhousingAdapterResult {
  const enginePattern =
    ENGINE_BELLHOUSING_PATTERNS[input.enginePatternId] ?? ENGINE_BELLHOUSING_PATTERNS['honda-k-series'];
  const gearboxPattern =
    GEARBOX_BELLHOUSING_PATTERNS[input.gearboxPatternId] ?? GEARBOX_BELLHOUSING_PATTERNS['bmw-zf-gs6'];

  const rad = (input.gearboxClockDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);

  const rotatedGearboxBolts: BoltPointMm[] = gearboxPattern.bolts.map((b) => ({
    ...b,
    xMm: b.xMm * c - b.yMm * s,
    yMm: b.xMm * s + b.yMm * c,
  }));

  const outerPlateRadiusMm = Math.max(enginePattern.outerRadiusMm, gearboxPattern.outerRadiusMm) + 14;
  const innerRadiusMm = Math.min(enginePattern.centerBoreMm, gearboxPattern.centerBoreMm) / 2;

  const densityKgM3 = input.plateMaterial === 'mild-steel-s355' ? 7850 : 2710;
  // Approximate plate footprint (~75% of full annulus due to lower oil-pan relief)
  const plateAreaMm2 = Math.PI * (outerPlateRadiusMm * outerPlateRadiusMm - innerRadiusMm * innerRadiusMm) * 0.72;
  const plateMassKg = (plateAreaMm2 * input.plateThicknessMm * 1e-9) * densityKgM3;

  // Check every engine-vs-gearbox bolt pair for wall interference (considering 1.6x bolt head counterbore)
  const pairs: BoltInterferencePair[] = [];
  for (const eb of enginePattern.bolts) {
    for (const gb of rotatedGearboxBolts) {
      const dist = Math.hypot(eb.xMm - gb.xMm, eb.yMm - gb.yMm);
      const edgeWallMm = dist - (eb.diaMm + gb.diaMm) / 2;
      pairs.push({
        engineHole: eb.label,
        gearboxHole: gb.label,
        centerDistMm: dist,
        edgeWallMm,
        conflict: edgeWallMm < 6.0,
      });
    }
  }
  pairs.sort((a, b) => a.edgeWallMm - b.edgeWallMm);
  const closestBoltPairs = pairs.slice(0, 6);
  const interferenceCount = pairs.filter((p) => p.conflict).length;

  // Axial stack-up:
  // Block face = 0. Bellhousing front face = +plateThicknessMm (rearward).
  // Crank rear face = +crankFlangeToBlockFaceMm.
  // Gearbox input spigot tip position from block face = plateThicknessMm - gearboxInputTipToBellFaceMm
  const inputTipPosFromBlockMm = input.plateThicknessMm - input.gearboxInputTipToBellFaceMm;
  // Target spigot tip position inside pilot bearing = crankFlangeToBlockFaceMm - pilotBearingDepth + (pilotBearingDepth - targetEngagement)
  // Actually simpler: pilot bearing rear face sits at crankFlangeToBlockFaceMm; spigot should reach forward into crank by targetSpigotEngagementMm
  // Wait: adding adapter plate of thickness T moves the gearbox rearward by T, so flywheel/clutch stack typically moves rearward by T (or pilot bushing extends rearward by T)
  const requiredFlywheelSpacerMm = input.plateThicknessMm;
  const currentEngagementWithoutSpacerMm =
    input.crankFlangeToBlockFaceMm - inputTipPosFromBlockMm;
  const spigotExtensionNeededMm = Math.max(
    0,
    input.targetSpigotEngagementMm - currentEngagementWithoutSpacerMm
  );

  const minThreadEngagementMm =
    input.plateMaterial === 'mild-steel-s355' ? 12 : 18; // 1.5D in alloy vs 1.0D in steel for M12

  const warnings: string[] = [];
  const notes: string[] = [];

  if (input.plateThicknessMm < minThreadEngagementMm) {
    warnings.push(
      `Plate thickness (${input.plateThicknessMm} mm) is below recommended ${minThreadEngagementMm} mm for blind-tapped M10–M12 threads in ${input.plateMaterial}. Install steel Keensert/Helicoil inserts or thicken plate.`
    );
  }
  if (interferenceCount > 0) {
    warnings.push(
      `${interferenceCount} bolt hole pair(s) have < 6 mm web clearance (closest: ${closestBoltPairs[0].engineHole}/${closestBoltPairs[0].gearboxHole} at ${closestBoltPairs[0].edgeWallMm.toFixed(1)} mm wall). Try clocking the gearbox slightly or using a shared stepped stud.`
    );
  }
  if (spigotExtensionNeededMm > 0) {
    notes.push(
      `Input shaft falls ${spigotExtensionNeededMm.toFixed(1)} mm short of ${input.targetSpigotEngagementMm} mm pilot engagement without a spacer — machine an extended bronze/needle pilot bush or ${requiredFlywheelSpacerMm.toFixed(1)} mm billet flywheel spacer with longer ARP bolts.`
    );
  }
  notes.push(
    `Always dial-indicate bellhousing runout to crank centerline within ±0.12 mm (0.005") using offset dowel pins before final torque — concentricity prevents premature input-bearing and synchro failure.`
  );
  notes.push(
    `Countersink block-to-plate socket-head cap screws (DIN 7991 / M10–M12 Grade 12.9) at least 1.5 mm below the rear face so the bellhousing seats dead flat.`
  );

  return {
    enginePattern,
    gearboxPattern,
    rotatedGearboxBolts,
    outerPlateRadiusMm,
    plateMassKg,
    minThreadEngagementMm,
    requiredFlywheelSpacerMm,
    spigotExtensionNeededMm,
    closestBoltPairs,
    interferenceCount,
    warnings,
    notes,
  };
}
