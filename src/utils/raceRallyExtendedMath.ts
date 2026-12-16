import { UnitSystem } from '../types/engineering';
import { fmtLen } from './engineeringRefMath';
import { fmtMass, fmtSpeed } from './raceRallyRefMath';

export type ExtendedRaceRallyToolId =
  | 'cone-transition'
  | 'shafts-splines'
  | 'wheel-offset-scrub'
  | 'aero-balance';

// ============================================================================
// 13. SHEET METAL CONES & EXHAUST MEGAPHONE TRANSITION (FLAT PATTERN)
// ============================================================================

export interface ConePreset {
  id: string;
  name: string;
  bigDiaMm: number;
  smallDiaMm: number;
  heightMm: number;
  thicknessMm: number;
  notes: string;
}

export const CONE_PRESETS: ConePreset[] = [
  {
    id: 'exhaust-merge-megaphone',
    name: '4-into-1 Exhaust Merge Megaphone',
    bigDiaMm: 76.2, // 3.0"
    smallDiaMm: 50.8, // 2.0"
    heightMm: 160,
    thicknessMm: 1.5,
    notes: '7° taper cone for racing exhaust collector expansion',
  },
  {
    id: 'turbo-intake-transition',
    name: 'Turbo Inlet Transition (3" to 4")',
    bigDiaMm: 101.6, // 4.0"
    smallDiaMm: 76.2, // 3.0"
    heightMm: 90,
    thicknessMm: 2.0,
    notes: 'Smooth intake bellmouth / intercooler reducer transition',
  },
  {
    id: 'twostroke-diffuser',
    name: '2-Stroke Expansion Chamber Diffuser',
    bigDiaMm: 110.0,
    smallDiaMm: 38.0,
    heightMm: 280,
    thicknessMm: 0.9,
    notes: 'Tuned expansion diffuser cone (7.3° half-angle)',
  },
  {
    id: 'velocity-stack-cone',
    name: 'Weber / ITB Air Horn Trumpet Cone',
    bigDiaMm: 70.0,
    smallDiaMm: 45.0,
    heightMm: 65,
    thicknessMm: 1.2,
    notes: 'High-velocity induction trumpet transition',
  },
  {
    id: 'funnel-hopper',
    name: 'Shop Pouring Funnel / Hopper',
    bigDiaMm: 150.0,
    smallDiaMm: 25.0,
    heightMm: 120,
    thicknessMm: 1.0,
    notes: 'General sheet metal workshop funnel',
  },
];

export interface ConeInput {
  presetId: string;
  bigDiaMm: number; // D1 (base OD or ID)
  smallDiaMm: number; // D2 (top OD or ID)
  heightMm: number; // H (axial vertical height)
  thicknessMm: number; // T
  weldSeamAllowanceMm: number; // overlap or weld root gap offset
  materialDensityKgM3: number; // 7850 steel, 2700 alu, 8000 stainless
}

export interface ConeResult {
  bigDiaMm: number;
  smallDiaMm: number;
  heightMm: number;
  halfAngleDeg: number;
  includedAngleDeg: number;
  slantHeightMm: number;
  apexLargeRadiusMm: number; // R1
  apexSmallRadiusMm: number; // R2
  sectorAngleDeg: number; // theta
  flatChordLargeMm: number;
  flatChordSmallMm: number;
  flatBoundingWidthMm: number;
  flatBoundingHeightMm: number;
  blankAreaMm2: number;
  massKg: number;
  internalVolumeLiters: number;
  cutArcOuterPoints: Array<[number, number]>;
  cutArcInnerPoints: Array<[number, number]>;
}

export function calculateConeTransition(input: ConeInput): ConeResult {
  const d1 = Math.max(10, input.bigDiaMm || 80);
  const d2 = Math.max(5, Math.min(d1 - 1, input.smallDiaMm || 40));
  const h = Math.max(5, input.heightMm || 100);
  const t = Math.max(0.5, input.thicknessMm || 1.5);
  const density = Math.max(1000, input.materialDensityKgM3 || 7850);

  // Mean neutral diameters for bending
  const dm1 = d1 - t;
  const dm2 = d2 - t;
  const rDiff = (dm1 - dm2) / 2;

  // Slant height s
  const slantHeightMm = Math.hypot(h, rDiff);
  const halfAngleRad = Math.atan2(rDiff, h);
  const halfAngleDeg = (halfAngleRad * 180) / Math.PI;
  const includedAngleDeg = halfAngleDeg * 2;

  // Apex radii on flat pattern
  const apexLargeRadiusMm = (dm1 * slantHeightMm) / Math.max(0.001, dm1 - dm2);
  const apexSmallRadiusMm = apexLargeRadiusMm - slantHeightMm;

  // Developed sector angle theta = 360° * (dm1 / (2 * R1))
  const sectorAngleDeg = Math.min(359.5, (360 * dm1) / (2 * apexLargeRadiusMm));
  const sectorAngleRad = (sectorAngleDeg * Math.PI) / 180;

  // Chords
  const flatChordLargeMm = 2 * apexLargeRadiusMm * Math.sin(sectorAngleRad / 2);
  const flatChordSmallMm = 2 * apexSmallRadiusMm * Math.sin(sectorAngleRad / 2);

  // Bounding box of developed flat blank: for theta <= 180 deg, Y spans [R2*cos(theta/2), R1] => height = R1 - R2*cos(theta/2)
  let flatBoundingWidthMm = flatChordLargeMm;
  let flatBoundingHeightMm = apexLargeRadiusMm - apexSmallRadiusMm * Math.cos(sectorAngleRad / 2);
  if (sectorAngleDeg > 180) {
    flatBoundingWidthMm = 2 * apexLargeRadiusMm;
    flatBoundingHeightMm = apexLargeRadiusMm + apexLargeRadiusMm * Math.sin((sectorAngleRad - Math.PI) / 2);
  }

  // Flat pattern area = 0.5 * theta_rad * (R1^2 - R2^2)
  const blankAreaMm2 = 0.5 * sectorAngleRad * (apexLargeRadiusMm * apexLargeRadiusMm - apexSmallRadiusMm * apexSmallRadiusMm);
  const massKg = (blankAreaMm2 / 1_000_000) * (t / 1000) * density;

  // Internal truncated cone volume V = (pi * h / 12) * (D1^2 + D1*D2 + D2^2)
  const volMm3 = (Math.PI * h / 12) * (d1 * d1 + d1 * d2 + d2 * d2);
  const internalVolumeLiters = volMm3 / 1_000_000;

  // Generate 2D profile points for SVG / DXF (centered about vertical Y axis)
  const segs = 36;
  const cutArcOuterPoints: Array<[number, number]> = [];
  const cutArcInnerPoints: Array<[number, number]> = [];

  const startAng = -sectorAngleRad / 2;
  for (let i = 0; i <= segs; i++) {
    const a = startAng + (i / segs) * sectorAngleRad;
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);
    cutArcOuterPoints.push([apexLargeRadiusMm * sinA, apexLargeRadiusMm * cosA]);
    cutArcInnerPoints.push([apexSmallRadiusMm * sinA, apexSmallRadiusMm * cosA]);
  }

  return {
    bigDiaMm: d1,
    smallDiaMm: d2,
    heightMm: h,
    halfAngleDeg,
    includedAngleDeg,
    slantHeightMm,
    apexLargeRadiusMm,
    apexSmallRadiusMm,
    sectorAngleDeg,
    flatChordLargeMm,
    flatChordSmallMm,
    flatBoundingWidthMm,
    flatBoundingHeightMm,
    blankAreaMm2,
    massKg,
    internalVolumeLiters,
    cutArcOuterPoints,
    cutArcInnerPoints,
  };
}

// ============================================================================
// 14. HALFSHAFTS, DRIVESHAFT WHIRLING & MOTORSPORT SPLINE REFERENCE
// ============================================================================

export interface SplineSpec {
  id: string;
  family: string;
  name: string;
  teeth: number;
  majorDiaMm: number;
  pitchDiaMm: number;
  minorDiaMm: number;
  pressureAngleDeg: number;
  standardType: string;
  torqueCapacityNm: number;
  typicalApplication: string;
}

export const MOTORSPORT_SPLINES: SplineSpec[] = [
  {
    id: 'ford-english-16',
    family: 'Ford English Axle',
    name: 'Ford English 16-Spline',
    teeth: 16,
    majorDiaMm: 23.9,
    pitchDiaMm: 22.2,
    minorDiaMm: 20.6,
    pressureAngleDeg: 45,
    standardType: 'Involute 45°',
    torqueCapacityNm: 1350,
    typicalApplication: 'Escort Mk1/Mk2 English axle (prone to snapping at wheel bearing on tarmac with sticky slicks)',
  },
  {
    id: 'ford-atlas-16',
    family: 'Ford Atlas Axle',
    name: 'Ford Atlas 16-Spline (Capri 3.0)',
    teeth: 16,
    majorDiaMm: 27.8,
    pitchDiaMm: 26.0,
    minorDiaMm: 24.2,
    pressureAngleDeg: 45,
    standardType: 'Involute 45°',
    torqueCapacityNm: 2200,
    typicalApplication: 'Standard Ford Atlas Capri 3.0 / Cortina Mk3 live axle',
  },
  {
    id: 'ford-atlas-18-grp4',
    family: 'Ford Atlas Axle',
    name: 'Ford Atlas 18-Spline Grp 4 (ZF)',
    teeth: 18,
    majorDiaMm: 31.0,
    pitchDiaMm: 29.2,
    minorDiaMm: 27.5,
    pressureAngleDeg: 45,
    standardType: 'Involute 45° Gr.4',
    torqueCapacityNm: 3600,
    typicalApplication: 'Works Escort Mk2 Group 4 rally floating halfshafts & ZF LSD differential side gears',
  },
  {
    id: 'ford-9in-28',
    family: 'Ford 9-Inch / 8.8',
    name: 'Ford 28-Spline (9" / 8.8")',
    teeth: 28,
    majorDiaMm: 30.7,
    pitchDiaMm: 29.5,
    minorDiaMm: 27.9,
    pressureAngleDeg: 30,
    standardType: 'SAE Involute 30°',
    torqueCapacityNm: 3900,
    typicalApplication: 'Standard Ford 9-inch passenger car & light truck axles, Cobra replicas',
  },
  {
    id: 'ford-9in-31',
    family: 'Ford 9-Inch / 8.8',
    name: 'Ford 31-Spline (9" Drag/NASCAR)',
    teeth: 31,
    majorDiaMm: 33.7,
    pitchDiaMm: 32.5,
    minorDiaMm: 30.8,
    pressureAngleDeg: 30,
    standardType: 'SAE Involute 30°',
    torqueCapacityNm: 5800,
    typicalApplication: 'Heavy drag race, drift & NASCAR live axles',
  },
  {
    id: 'porsche-930-28',
    family: 'Porsche / VW CV',
    name: 'Porsche 930 CV (28-Spline / 108mm)',
    teeth: 28,
    majorDiaMm: 28.6,
    pitchDiaMm: 27.4,
    minorDiaMm: 26.0,
    pressureAngleDeg: 45,
    standardType: 'DIN Involute 45°',
    torqueCapacityNm: 3400,
    typicalApplication: 'Universal off-road buggy, mid-engine kit car & GT race independent halfshaft CVs',
  },
  {
    id: 'dana-44-30',
    family: 'Dana Spicer',
    name: 'Dana 44 30-Spline',
    teeth: 30,
    majorDiaMm: 33.3,
    pitchDiaMm: 32.0,
    minorDiaMm: 30.5,
    pressureAngleDeg: 30,
    standardType: 'SAE Involute 30°',
    torqueCapacityNm: 4400,
    typicalApplication: '4x4 competition, rally-raid & heavy sports car live axles',
  },
  {
    id: 'toyota-8in-30',
    family: 'Toyota Hilux/Supra',
    name: 'Toyota 8" 30-Spline',
    teeth: 30,
    majorDiaMm: 33.0,
    pitchDiaMm: 31.8,
    minorDiaMm: 30.2,
    pressureAngleDeg: 30,
    standardType: 'JIS Involute 30°',
    torqueCapacityNm: 4500,
    typicalApplication: 'Hilux drift rear ends, AE86 heavy axle conversions',
  },
];

export interface ShaftSplineInput {
  engineTorqueNm: number;
  firstGearRatio: number;
  finalDriveRatio: number;
  shockLoadFactor: number; // 1.2 smooth to 2.2 launch/drag clutch drop
  shaftDiameterMm: number; // solid halfshaft waist diameter
  shaftLengthMm: number; // active spring length of halfshaft
  shaftMaterialYieldMPa: number; // 4340=1150, 300M=1500, EN24T=850, 1045=450
  selectedSplineId: string;
  // Driveshaft (Propshaft)
  propshaftLengthMm: number; // U-joint center to center
  propshaftOdMm: number;
  propshaftWallMm: number;
  propshaftMaterial: 'steel' | 'aluminum' | 'carbon';
  maxEngineRpm: number;
  overdriveRatio: number; // e.g. 0.82 or 1.0
}

export interface ShaftSplineResult {
  wheelTorquePeakNm: number;
  halfshaftTorquePerSideNm: number;
  torsionalShearStressMPa: number;
  halfshaftSafetyFactor: number;
  halfshaftTwistDeg: number;
  halfshaftVerdict: string;
  // Spline check
  selectedSpline: SplineSpec;
  splineSafetyFactor: number;
  splineVerdict: string;
  // Propshaft Whirling
  propshaftMaxRpm: number;
  criticalWhirlingRpm: number;
  safeContinuousRpm: number; // 85% of critical
  whirlingSafetyFactor: number;
  propshaftVerdict: string;
  propshaftWeightKg: number;
  warnings: string[];
}

export function calculateShaftsAndSplines(input: ShaftSplineInput): ShaftSplineResult {
  const tEng = Math.max(50, input.engineTorqueNm || 220);
  const g1 = Math.max(1.0, input.firstGearRatio || 2.45);
  const diff = Math.max(2.0, input.finalDriveRatio || 4.44);
  const shock = Math.max(1.0, Math.min(3.0, input.shockLoadFactor || 1.6));
  const dShaft = Math.max(12, input.shaftDiameterMm || 28);
  const lShaft = Math.max(100, input.shaftLengthMm || 650);
  const sYield = Math.max(300, input.shaftMaterialYieldMPa || 1100);

  // Peak torque entering differential
  const diffTorqueNm = tEng * g1 * diff * shock;
  // Split between 2 driven halfshafts (with spool or locked diff worst-case up to 70% to one side during corner exit)
  const halfshaftTorquePerSideNm = diffTorqueNm * 0.6; // 60% bias worst-case
  const wheelTorquePeakNm = diffTorqueNm;

  // Polar section modulus Z_p = (pi * d^3) / 16 (in mm³)
  const zPolarMm3 = (Math.PI * Math.pow(dShaft, 3)) / 16;
  // Torsional shear stress tau = T / Z_p (MPa = N/mm²)
  const torsionalShearStressMPa = (halfshaftTorquePerSideNm * 1000) / zPolarMm3;
  // Von Mises torsional yield limit = 0.577 * TensileYield
  const shearYieldLimitMPa = sYield * 0.577;
  const halfshaftSafetyFactor = shearYieldLimitMPa / Math.max(1, torsionalShearStressMPa);

  // Torsional windup angle theta = (32 * T * L) / (pi * G * d^4) * (180 / pi)
  const G_MPa = 79300; // Steel shear modulus
  const jMm4 = (Math.PI * Math.pow(dShaft, 4)) / 32;
  const halfshaftTwistDeg = ((halfshaftTorquePerSideNm * 1000 * lShaft) / (G_MPa * jMm4)) * (180 / Math.PI);

  let halfshaftVerdict = 'Adequate / Competition Safe';
  if (halfshaftSafetyFactor < 1.0) halfshaftVerdict = 'FAIL — Shaft Will Plastic Yield / Twist!';
  else if (halfshaftSafetyFactor < 1.3) halfshaftVerdict = 'Marginal — Risk of Fatigue Snapping at Spline Root';

  // Spline check
  const selectedSpline =
    MOTORSPORT_SPLINES.find((s) => s.id === input.selectedSplineId) ??
    MOTORSPORT_SPLINES[2]; // Atlas 18
  const splineSafetyFactor = selectedSpline.torqueCapacityNm / Math.max(1, halfshaftTorquePerSideNm);
  let splineVerdict = 'Spline Safe for Full Traction';
  if (splineSafetyFactor < 1.0) splineVerdict = 'OVERLOAD — Spline Strip / Root Shear Risk!';
  else if (splineSafetyFactor < 1.25) splineVerdict = 'Marginal Spline Capacity Under Launch Shock';

  // Driveshaft (Propshaft) Critical Whirling Speed
  const lProp = Math.max(400, input.propshaftLengthMm || 1200);
  const dPropOut = Math.max(30, input.propshaftOdMm || 76.2); // 3.0" typical
  const tProp = Math.max(1.0, Math.min(dPropOut * 0.4, input.propshaftWallMm || 1.65));
  const dPropIn = dPropOut - 2 * tProp;

  // Material constant C_w (Imperial/Metric Machinery's Handbook formula for single-piece pinned-end tubular shaft)
  // Nc (RPM) = C_m * sqrt(D^2 + d^2) / L^2
  // Steel: C_m = 1.22e8; Aluminum 6061-T6: 1.20e8; Carbon Composite: 2.15e8
  const cmMap = {
    steel: 1.22e8,
    aluminum: 1.20e8,
    carbon: 2.15e8,
  };
  const cm = cmMap[input.propshaftMaterial || 'steel'];
  const criticalWhirlingRpm = Math.round(
    (cm * Math.sqrt(dPropOut * dPropOut + dPropIn * dPropIn)) / (lProp * lProp)
  );
  const safeContinuousRpm = Math.round(criticalWhirlingRpm * 0.85);

  const topGearRatio = Math.max(0.5, Math.min(1.5, input.overdriveRatio || 1.0));
  const propshaftMaxRpm = Math.round((input.maxEngineRpm || 7500) / topGearRatio);
  const whirlingSafetyFactor = criticalWhirlingRpm / Math.max(1, propshaftMaxRpm);

  let propshaftVerdict = 'Whirling Safe (>15% Margin Above Max RPM)';
  const warnings: string[] = [];
  if (whirlingSafetyFactor < 1.0) {
    propshaftVerdict = 'CRITICAL DANGER: Shaft Whirling Speed Reached In Gear!';
    warnings.push(
      `Propshaft critical whirling RPM (${criticalWhirlingRpm} RPM) is BELOW max operational propshaft speed (${propshaftMaxRpm} RPM)! Increase tube OD, shorten length via 2-piece center bearing, or switch to carbon fiber.`
    );
  } else if (whirlingSafetyFactor < 1.15) {
    propshaftVerdict = 'Caution: Less than recommended 15% safety margin to whirling vibration';
    warnings.push('Propshaft operates close to resonant whirling frequency. Consider larger diameter tube.');
  }

  // Propshaft tube weight
  const densityKgM3 = input.propshaftMaterial === 'aluminum' ? 2700 : input.propshaftMaterial === 'carbon' ? 1550 : 7850;
  const areaMm2 = (Math.PI / 4) * (dPropOut * dPropOut - dPropIn * dPropIn);
  const propshaftWeightKg = (areaMm2 / 1_000_000) * (lProp / 1000) * densityKgM3;

  return {
    wheelTorquePeakNm,
    halfshaftTorquePerSideNm,
    torsionalShearStressMPa,
    halfshaftSafetyFactor,
    halfshaftTwistDeg,
    halfshaftVerdict,
    selectedSpline,
    splineSafetyFactor,
    splineVerdict,
    propshaftMaxRpm,
    criticalWhirlingRpm,
    safeContinuousRpm,
    whirlingSafetyFactor,
    propshaftVerdict,
    propshaftWeightKg,
    warnings,
  };
}

// ============================================================================
// 15. WHEEL OFFSET (ET), BACKSPACING, SPACERS & SCRUB RADIUS
// ============================================================================

export interface WheelSetupSpec {
  rimWidthIn: number; // e.g. 7.0"
  rimDiaIn: number; // e.g. 13"
  offsetEtMm: number; // ET in mm (+ = inboard, - = outboard poke)
  spacerMm: number; // slip-on or bolt-on spacer thickness
  tireWidthMm: number; // e.g. 205
  tireAspectPct: number; // e.g. 60
}

export interface WheelOffsetInput {
  stockWheel: WheelSetupSpec;
  newWheel: WheelSetupSpec;
  kingpinAngleDeg: number; // KPI / Steering Axis Inclination (typically 9° to 13°)
  kingpinGroundXOffsetMm: number; // lateral distance from hub face to kingpin ground contact line
}

export interface WheelGeometryMetrics {
  totalWidthIn: number;
  totalWidthMm: number;
  effectiveEtMm: number;
  backspacingMm: number;
  backspacingIn: number;
  frontspacingMm: number; // poke
  frontspacingIn: number;
  tireRadiusMm: number;
  scrubRadiusMm: number;
  scrubClassification: 'Positive Scrub' | 'Zero Scrub' | 'Negative Scrub';
}

export interface WheelOffsetResult {
  stock: WheelGeometryMetrics;
  modified: WheelGeometryMetrics;
  innerStrutClearanceDeltaMm: number; // negative = closer to strut, positive = more clearance
  outerFenderPokeDeltaMm: number; // positive = pokes further out toward arch lip
  scrubRadiusDeltaMm: number;
  speedometerErrorPct: number;
  handlingNote: string;
}

function calculateSingleWheel(
  w: WheelSetupSpec,
  kpiDeg: number,
  kpiGroundOffsetMm: number
): WheelGeometryMetrics {
  // Physical rim total width includes outer flange lip ~1.0" total (0.5" per side)
  const totalWidthIn = w.rimWidthIn + 1.0;
  const totalWidthMm = totalWidthIn * 25.4;
  const effectiveEtMm = w.offsetEtMm - w.spacerMm;

  // Backspacing = (TotalWidth / 2) + EffectiveET
  const backspacingMm = totalWidthMm / 2 + effectiveEtMm;
  const backspacingIn = backspacingMm / 25.4;

  // Frontspacing (outer poke from hub face) = (TotalWidth / 2) - EffectiveET
  const frontspacingMm = totalWidthMm / 2 - effectiveEtMm;
  const frontspacingIn = frontspacingMm / 25.4;

  // Tire radius
  const sidewallMm = w.tireWidthMm * (w.tireAspectPct / 100);
  const tireRadiusMm = (w.rimDiaIn * 25.4) / 2 + sidewallMm;

  // Scrub radius = EffectiveET - KPI_ground_point
  // Note: center of tire contact patch is at x = -effectiveEtMm from hub face.
  // Kingpin projects to ground at x = -kpiGroundOffsetMm.
  // Scrub radius SR = (Tire Center - Kingpin Ground Intersection)
  const scrubRadiusMm = kpiGroundOffsetMm - effectiveEtMm;

  let scrubClassification: WheelGeometryMetrics['scrubClassification'] = 'Positive Scrub';
  if (Math.abs(scrubRadiusMm) < 2.5) scrubClassification = 'Zero Scrub';
  else if (scrubRadiusMm < 0) scrubClassification = 'Negative Scrub';

  return {
    totalWidthIn,
    totalWidthMm,
    effectiveEtMm,
    backspacingMm,
    backspacingIn,
    frontspacingMm,
    frontspacingIn,
    tireRadiusMm,
    scrubRadiusMm,
    scrubClassification,
  };
}

export function calculateWheelOffsetAndScrub(input: WheelOffsetInput): WheelOffsetResult {
  const kpi = Math.max(4, Math.min(22, input.kingpinAngleDeg || 11.5));
  const groundOffset = input.kingpinGroundXOffsetMm || 42; // typical MacPherson ground offset

  const stock = calculateSingleWheel(input.stockWheel, kpi, groundOffset);
  const modified = calculateSingleWheel(input.newWheel, kpi, groundOffset);

  // Inner strut clearance: difference in backspacing (positive delta means less backspacing = MORE clearance)
  const innerStrutClearanceDeltaMm = stock.backspacingMm - modified.backspacingMm;
  // Outer poke: difference in frontspacing (positive delta means pokes further out)
  const outerFenderPokeDeltaMm = modified.frontspacingMm - stock.frontspacingMm;
  // Scrub radius change
  const scrubRadiusDeltaMm = modified.scrubRadiusMm - stock.scrubRadiusMm;

  // Speedometer error from tire circumference change
  const circStock = 2 * Math.PI * stock.tireRadiusMm;
  const circMod = 2 * Math.PI * modified.tireRadiusMm;
  const speedometerErrorPct = ((circMod - circStock) / circStock) * 100;

  let handlingNote = 'Moderate Scrub Radius — Standard steering feedback.';
  if (modified.scrubRadiusMm > 50) {
    handlingNote =
      'Large Positive Scrub Radius (>50 mm): Steering wheel will kick and tug violently over one-wheel road bumps and braking ruts. May require steering damper or reducing spacer.';
  } else if (modified.scrubRadiusMm < -15) {
    handlingNote =
      'Significant Negative Scrub Radius (typical for modern FWD / ABS cars). Very stable under split-μ braking, but steering may feel dead or artificial in RWD rally setups.';
  } else if (Math.abs(modified.scrubRadiusMm) <= 8) {
    handlingNote = 'Near-Zero Scrub: Light steering effort at speed, but low self-centering feedback.';
  }

  return {
    stock,
    modified,
    innerStrutClearanceDeltaMm,
    outerFenderPokeDeltaMm,
    scrubRadiusDeltaMm,
    speedometerErrorPct,
    handlingNote,
  };
}

// ============================================================================
// 16. BASIC AERODYNAMIC DOWNFORCE, DRAG & AERO BALANCE (COP)
// ============================================================================

export interface AeroInput {
  speedKmh: number; // test road speed
  wheelbaseMm: number;
  airDensityKgM3: number; // default 1.225 kg/m³
  // Front Aero (Splitter / Air Dam)
  splitterWidthMm: number;
  splitterProtrusionMm: number; // extension ahead of bumper
  splitterHeightMm: number; // ground clearance
  airDamAngleDeg: number; // 90° plumb
  hasEndplates: boolean;
  // Rear Wing
  rearWingSpanMm: number;
  rearWingChordMm: number;
  wingAngleOfAttackDeg: number; // AoA (0° to 18°)
  wingCamber: 'low-drag-reflex' | 'medium-camber' | 'high-downforce-gt';
  wingOverhangPastAxleMm: number; // distance wing is mounted behind rear axle
  wingHeightAboveRoofMm: number;
}

export interface AeroResult {
  speedMps: number;
  speedMph: number;
  dynamicPressurePa: number;
  frontDownforceN: number;
  frontDownforceKg: number;
  rearDownforceN: number;
  rearDownforceKg: number;
  totalDownforceN: number;
  totalDownforceKg: number;
  frontAeroBalancePct: number;
  copFromFrontAxleMm: number;
  frontDragN: number;
  rearDragN: number;
  totalAeroDragN: number;
  totalAeroDragLbf: number;
  hpRequiredToOvercomeAeroDrag: number;
  aeroEfficiencyLOverD: number; // Lift-to-Drag ratio
  balanceVerdict: string;
}

export function calculateAeroBalance(input: AeroInput): AeroResult {
  const vKmh = Math.max(30, input.speedKmh || 160);
  const vMps = vKmh / 3.6;
  const vMph = vKmh * 0.621371;
  const rho = Math.max(1.0, input.airDensityKgM3 || 1.225);
  const qPa = 0.5 * rho * vMps * vMps; // Dynamic pressure q = 0.5 * rho * V^2

  const wb = Math.max(1500, input.wheelbaseMm || 2408);

  // Front Splitter aerodynamics
  const splitW = Math.max(800, input.splitterWidthMm || 1650) / 1000;
  const splitExt = Math.max(20, input.splitterProtrusionMm || 100) / 1000;
  const splitAreaM2 = splitW * splitExt;
  const groundH = Math.max(25, input.splitterHeightMm || 80);

  // Ground effect amplification factor (lower = higher suction up to ~45mm stall)
  let groundFactor = 1.0;
  if (groundH < 120 && groundH >= 45) {
    groundFactor = 1.0 + (120 - groundH) / 60; // up to ~2.25x ground effect suction
  } else if (groundH < 45) {
    groundFactor = 1.8; // partial leakage / flow choke
  }

  const endplateMultiplier = input.hasEndplates ? 1.18 : 1.0;
  const clFrontBase = 0.45 * groundFactor * endplateMultiplier;
  const frontDownforceN = clFrontBase * qPa * splitAreaM2;
  const frontDownforceKg = frontDownforceN / 9.81;
  const frontDragN = (0.09 * groundFactor + 0.05) * qPa * splitAreaM2;

  // Rear Wing aerodynamics
  const span = Math.max(600, input.rearWingSpanMm || 1400) / 1000;
  const chord = Math.max(150, input.rearWingChordMm || 280) / 1000;
  const wingAreaM2 = span * chord;
  const aoa = Math.max(-2, Math.min(22, input.wingAngleOfAttackDeg || 8));

  // Cl and Cd based on camber & AoA
  const camberBaseCl =
    input.wingCamber === 'high-downforce-gt'
      ? 0.72
      : input.wingCamber === 'medium-camber'
        ? 0.52
        : 0.32;
  const camberBaseCd =
    input.wingCamber === 'high-downforce-gt'
      ? 0.075
      : input.wingCamber === 'medium-camber'
        ? 0.045
        : 0.025;

  // Linear lift slope dCl/dDeg ~ 0.085 per degree up to 14° stall
  const effAoA = Math.min(14, aoa);
  const stallPenalty = aoa > 14 ? (aoa - 14) * 0.08 : 0;
  const clWing = Math.max(0.05, camberBaseCl + effAoA * 0.085 - stallPenalty);

  // Induced drag Cd_i = Cl^2 / (pi * AR * e)
  const aspectRatio = (span * span) / wingAreaM2;
  const oswaldEff = 0.82;
  const cdi = (clWing * clWing) / (Math.PI * aspectRatio * oswaldEff);
  const cdWing = camberBaseCd + (aoa > 0 ? (aoa / 12) * 0.04 : 0) + cdi + (aoa > 14 ? (aoa - 14) * 0.06 : 0);

  const rearDownforceN = clWing * qPa * wingAreaM2;
  const rearDownforceKg = rearDownforceN / 9.81;
  const rearDragN = cdWing * qPa * wingAreaM2;

  // Total forces
  const totalDownforceN = frontDownforceN + rearDownforceN;
  const totalDownforceKg = totalDownforceN / 9.81;
  const totalAeroDragN = frontDragN + rearDragN;
  const totalAeroDragLbf = totalAeroDragN * 0.224809;

  // Center of Pressure (CoP) relative to front axle
  // Front splitter force acts at front bumper ~0.4m ahead of front axle (-400mm).
  // Rear wing force acts at rear axle + overhang (wb + overhang).
  const xFrontM = -0.4;
  const xRearM = (wb + (input.wingOverhangPastAxleMm || 250)) / 1000;
  const copM =
    totalDownforceN > 1
      ? (frontDownforceN * xFrontM + rearDownforceN * xRearM) / totalDownforceN
      : wb * 0.5 / 1000;
  const copFromFrontAxleMm = copM * 1000;

  const frontAeroBalancePct =
    totalDownforceN > 1 ? (frontDownforceN / totalDownforceN) * 100 : 50;

  // Engine HP consumed solely by aero drag
  const hpRequiredToOvercomeAeroDrag = (totalAeroDragN * vMps) / 745.7;
  const aeroEfficiencyLOverD =
    totalAeroDragN > 0.1 ? totalDownforceN / totalAeroDragN : 0;

  let balanceVerdict = 'Well Balanced (35%–45% Front Aero)';
  if (frontAeroBalancePct < 30) {
    balanceVerdict = 'Rear-Heavy Aero (Heavy High-Speed Understeer) — Add Splitter Extension or Dive Planes';
  } else if (frontAeroBalancePct > 55) {
    balanceVerdict = 'Front-Heavy Aero (High-Speed Oversteer / Loose Tail) — Add Rear Wing Angle!';
  }

  return {
    speedMps: vMps,
    speedMph: vMph,
    dynamicPressurePa: Math.round(qPa),
    frontDownforceN: Math.round(frontDownforceN),
    frontDownforceKg: Number(frontDownforceKg.toFixed(1)),
    rearDownforceN: Math.round(rearDownforceN),
    rearDownforceKg: Number(rearDownforceKg.toFixed(1)),
    totalDownforceN: Math.round(totalDownforceN),
    totalDownforceKg: Number(totalDownforceKg.toFixed(1)),
    frontAeroBalancePct: Number(frontAeroBalancePct.toFixed(1)),
    copFromFrontAxleMm: Math.round(copFromFrontAxleMm),
    frontDragN: Math.round(frontDragN),
    rearDragN: Math.round(rearDragN),
    totalAeroDragN: Math.round(totalAeroDragN),
    totalAeroDragLbf: Number(totalAeroDragLbf.toFixed(1)),
    hpRequiredToOvercomeAeroDrag: Number(hpRequiredToOvercomeAeroDrag.toFixed(1)),
    aeroEfficiencyLOverD: Number(aeroEfficiencyLOverD.toFixed(2)),
    balanceVerdict,
  };
}

// ============================================================================
// WORKSPACE STATE & DEFAULTS
// ============================================================================

export interface ExtendedRaceRallyState {
  cone: ConeInput;
  shafts: ShaftSplineInput;
  wheelOffset: WheelOffsetInput;
  aero: AeroInput;
}

export function createDefaultExtendedRaceRallyState(): ExtendedRaceRallyState {
  return {
    cone: {
      presetId: 'exhaust-merge-megaphone',
      bigDiaMm: 76.2,
      smallDiaMm: 50.8,
      heightMm: 160,
      thicknessMm: 1.5,
      weldSeamAllowanceMm: 0,
      materialDensityKgM3: 7850,
    },
    shafts: {
      engineTorqueNm: 240,
      firstGearRatio: 2.45,
      finalDriveRatio: 4.44,
      shockLoadFactor: 1.6,
      shaftDiameterMm: 28,
      shaftLengthMm: 650,
      shaftMaterialYieldMPa: 1150,
      selectedSplineId: 'ford-atlas-18-grp4',
      propshaftLengthMm: 1220,
      propshaftOdMm: 76.2,
      propshaftWallMm: 1.65,
      propshaftMaterial: 'steel',
      maxEngineRpm: 7500,
      overdriveRatio: 1.0,
    },
    wheelOffset: {
      stockWheel: {
        rimWidthIn: 6.0,
        rimDiaIn: 13,
        offsetEtMm: 32,
        spacerMm: 0,
        tireWidthMm: 185,
        tireAspectPct: 60,
      },
      newWheel: {
        rimWidthIn: 7.5,
        rimDiaIn: 13,
        offsetEtMm: 12,
        spacerMm: 5,
        tireWidthMm: 205,
        tireAspectPct: 60,
      },
      kingpinAngleDeg: 11.5,
      kingpinGroundXOffsetMm: 42,
    },
    aero: {
      speedKmh: 160,
      wheelbaseMm: 2408,
      airDensityKgM3: 1.225,
      splitterWidthMm: 1650,
      splitterProtrusionMm: 100,
      splitterHeightMm: 75,
      airDamAngleDeg: 90,
      hasEndplates: true,
      rearWingSpanMm: 1400,
      rearWingChordMm: 280,
      wingAngleOfAttackDeg: 8,
      wingCamber: 'medium-camber',
      wingOverhangPastAxleMm: 250,
      wingHeightAboveRoofMm: 50,
    },
  };
}

