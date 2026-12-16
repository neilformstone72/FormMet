import { getMaterialById } from '../data/materials';
import { MaterialSpec, UnitSystem } from '../types/engineering';

export interface TubeSectionProperties {
  odMm: number;
  wallMm: number;
  idMm: number;
  areaMm2: number;
  momentOfInertiaMm4: number; // I = (pi/64) * (Do^4 - Di^4)
  elasticSectionModulusMm3: number; // Ze = (pi/32) * (Do^4 - Di^4) / Do
  plasticSectionModulusMm3: number; // Zp = (1/6) * (Do^3 - Di^3)
  shapeFactor: number; // Zp / Ze (approx 1.27 for thin-walled tube)
  wallFactor: number; // Do / t
}

export interface DieToolingDimensions {
  clrMm: number;
  clrOverDRatio: number;
  dieBlankOdMm: number; // 2 * CLR + Do
  grooveRadiusMm: number; // Do / 2 + 0.15 mm clearance
  grooveDepthMm: number; // Do / 2
  tangentLipHeightMm: number; // 0.08 * Do
  minClampLengthMm: number; // >= 2.5 * Do (min 75 mm)
  minPressureDieLengthMm: number; // Lclamp + pi * CLR + 1.5 * Do
  driveBoreDiaMm: number; // Standard 38.1 mm (1.50") or 31.75 mm (1.25")
  drivePinDiaMm: number; // Standard 19.05 mm (0.75") or 22.2 mm (7/8")
  drivePinPcdMm: number; // Pin center pitch diameter
}

export interface MandrelWiperRecommendation {
  severityIndex: number; // (Do / t) / (CLR / Do)
  mandrelType: 'none' | 'plug' | '1-ball' | '2-ball' | '3-ball' | '4-ball';
  ballCount: number;
  mandrelShankDiaMm: number; // Di - 0.20 mm
  mandrelBallDiaMm: number; // Di - 0.35 mm
  ballPitchMm: number; // 0.85 * Di
  mandrelNoseProjectionMm: number; // 0.35 * t ahead of SOB tangent
  wiperRequired: boolean;
  wiperRakeAngleDeg: number; // 1.0 deg
  wiperSetbackMm: number; // 0.35 mm behind tangent
  recommendedWiperMaterial: string;
  notes: string;
}

export interface SpringbackPhysicsResult {
  theoreticalSpringbackPerDeg: number; // (Mp / (E * I)) * CLR
  theoreticalKs: number; // 1 - theoreticalSpringbackPerDeg
  effectiveKs: number; // accounting for calibration scale
  springOpenRadiusMm: number; // CLR / effectiveKs
  radiusGrowthMm: number; // springOpenRadius - CLR
  extradosThinningPct: number; // Do / (2 * CLR + Do) * 100
  intradosThickeningPct: number; // Do / (2 * CLR - Do) * 100
  estimatedOvalizationPct: number;
  calibratedScale: number;
  slackOffsetDeg: number;
}

export interface AngleCompensationRow {
  targetAngleDeg: number;
  overbendAngleDeg: number;
  springbackDropDeg: number;
  relaxedRadiusMm: number;
  loadedArcLengthMm: number;
  chordLengthMm: number;
}

export interface RotaryDieCompleteAnalysis {
  section: TubeSectionProperties;
  die: DieToolingDimensions;
  mandrelWiper: MandrelWiperRecommendation;
  springback: SpringbackPhysicsResult;
  angleTable: AngleCompensationRow[];
  dieProfileId?: string;
  dieProfileName?: string;
  materialName: string;
  materialId: string;
  yieldMPa: number;
  elasticModulusGPa: number;
}

export interface RotaryDieCalibrationInput {
  odMm: number;
  wallMm: number;
  clrMm: number;
  materialId: string;
  points: Array<{ pulledDeg: number; measuredDeg: number }>;
}

/**
 * Computes exact geometrical cross-section properties of circular tubing.
 */
export function calculateTubeSectionProperties(odMm: number, wallMm: number): TubeSectionProperties {
  const Do = Math.max(1.0, odMm);
  const t = Math.max(0.1, Math.min(Do * 0.45, wallMm));
  const Di = Math.max(0.1, Do - 2 * t);
  const Ro = Do * 0.5;
  const Ri = Di * 0.5;

  const areaMm2 = Math.PI * (Ro * Ro - Ri * Ri);
  const momentOfInertiaMm4 = (Math.PI / 4) * (Math.pow(Ro, 4) - Math.pow(Ri, 4));
  const elasticSectionModulusMm3 = (Math.PI / 4) * ((Math.pow(Ro, 4) - Math.pow(Ri, 4)) / Ro);
  const plasticSectionModulusMm3 = (4 / 3) * (Math.pow(Ro, 3) - Math.pow(Ri, 3));
  const shapeFactor = plasticSectionModulusMm3 / Math.max(1e-6, elasticSectionModulusMm3);
  const wallFactor = Do / t;

  return {
    odMm: Do,
    wallMm: t,
    idMm: Di,
    areaMm2,
    momentOfInertiaMm4,
    elasticSectionModulusMm3,
    plasticSectionModulusMm3,
    shapeFactor,
    wallFactor,
  };
}

/**
 * Computes die machining, blank, and tooling setup dimensions.
 */
export function calculateDieToolingDimensions(odMm: number, clrMm: number): DieToolingDimensions {
  const Do = Math.max(1.0, odMm);
  const Rclr = Math.max(Do * 0.6, clrMm);

  const dieBlankOdMm = Number((2 * Rclr + Do).toFixed(2));
  const grooveRadiusMm = Number((Do * 0.5 + 0.15).toFixed(2));
  const grooveDepthMm = Number((Do * 0.5).toFixed(2));
  const tangentLipHeightMm = Number((Do * 0.08).toFixed(2));
  const minClampLengthMm = Number(Math.max(75, Do * 2.5).toFixed(1));
  const minPressureDieLengthMm = Number((minClampLengthMm + Math.PI * Rclr + 1.5 * Do).toFixed(1));

  const driveBoreDiaMm = Do > 44 ? 38.1 : 31.75; // 1.50" or 1.25"
  const drivePinDiaMm = Do > 44 ? 22.2 : 19.05; // 7/8" or 3/4"
  const drivePinPcdMm = Number((Rclr * 0.95).toFixed(1));

  return {
    clrMm: Rclr,
    clrOverDRatio: Number((Rclr / Do).toFixed(2)),
    dieBlankOdMm,
    grooveRadiusMm,
    grooveDepthMm,
    tangentLipHeightMm,
    minClampLengthMm,
    minPressureDieLengthMm,
    driveBoreDiaMm,
    drivePinDiaMm,
    drivePinPcdMm,
  };
}

/**
 * Evaluates internal mandrel and wiper die tooling needs from bend severity.
 */
export function evaluateMandrelAndWiper(
  section: TubeSectionProperties,
  clrMm: number,
  materialId: string
): MandrelWiperRecommendation {
  const clrOverD = clrMm / section.odMm;
  const severityIndex = section.wallFactor / Math.max(0.5, clrOverD);

  let mandrelType: MandrelWiperRecommendation['mandrelType'] = 'none';
  let ballCount = 0;
  if (severityIndex < 12) {
    mandrelType = 'none';
    ballCount = 0;
  } else if (severityIndex < 24) {
    mandrelType = 'plug';
    ballCount = 0;
  } else if (severityIndex < 40) {
    mandrelType = '1-ball';
    ballCount = 1;
  } else if (severityIndex < 60) {
    mandrelType = '2-ball';
    ballCount = 2;
  } else if (severityIndex < 85) {
    mandrelType = '3-ball';
    ballCount = 3;
  } else {
    mandrelType = '4-ball';
    ballCount = 4;
  }

  const mandrelShankDiaMm = Number(Math.max(0.1, section.idMm - 0.2).toFixed(2));
  const mandrelBallDiaMm = Number(Math.max(0.1, section.idMm - 0.35).toFixed(2));
  const ballPitchMm = Number((section.idMm * 0.85).toFixed(2));
  const mandrelNoseProjectionMm = Number((section.wallMm * 0.35).toFixed(2));

  const wiperRequired = severityIndex >= 18 || clrOverD <= 2.0;
  const wiperRakeAngleDeg = 1.0;
  const wiperSetbackMm = 0.35;

  const mat = getMaterialById(materialId);
  const isHighGalling =
    mat.id.includes('stainless') || mat.id.includes('titanium') || mat.id.includes('inconel');
  const recommendedWiperMaterial = isHighGalling
    ? 'AMPCO 18 / AMPCO 21 Aluminum Bronze (Anti-Galling)'
    : 'AISI 4140 / D2 Hardened Tool Steel (58–60 HRC)';

  const notes = !wiperRequired && mandrelType === 'none'
    ? 'Low severity draw — standard bend die and pressure die clamp without internal support.'
    : wiperRequired && ballCount > 0
      ? `High-severity draw (S=${severityIndex.toFixed(1)}) — mandatory ${ballCount}-ball flexible mandrel with ${recommendedWiperMaterial} wiper die to prevent intrados wrinkling.`
      : `Moderate severity (S=${severityIndex.toFixed(1)}) — plug mandrel recommended to preserve cross-section roundness.`;

  return {
    severityIndex: Number(severityIndex.toFixed(2)),
    mandrelType,
    ballCount,
    mandrelShankDiaMm,
    mandrelBallDiaMm,
    ballPitchMm,
    mandrelNoseProjectionMm,
    wiperRequired,
    wiperRakeAngleDeg,
    wiperSetbackMm,
    recommendedWiperMaterial,
    notes,
  };
}

/**
 * Analytical solid mechanics elastic-plastic springback computation.
 * Exact formula: dTheta / Theta = (Mp / (E * I)) * CLR = (sigma_y * Zp / (E * I)) * CLR.
 */
export function calculateRotarySpringbackPhysics(
  section: TubeSectionProperties,
  clrMm: number,
  material: MaterialSpec,
  calibratedScale = 1.0,
  slackOffsetDeg = 0.0
): SpringbackPhysicsResult {
  const E_MPa = material.elasticModulusGPa * 1000;
  const yieldMPa = material.yieldMPa;

  const plasticMomentNmm = yieldMPa * section.plasticSectionModulusMm3;
  const flexuralRigidityNmm2 = E_MPa * section.momentOfInertiaMm4;

  const curvatureDrop = plasticMomentNmm / Math.max(1e-4, flexuralRigidityNmm2);
  // Pure analytical elastic-plastic curvature drop: dTheta / Theta = (sigma_y * Zp / (E * I)) * CLR
  // Note: Do NOT multiply by material.springbackFactor here because yieldMPa / E_MPa already encodes alloy elasticity.
  const rawTheoreticalFraction = curvatureDrop * clrMm;

  const theoreticalSpringbackPerDeg = Number(Math.min(0.25, Math.max(0.005, rawTheoreticalFraction)).toFixed(5));
  const theoreticalKs = Number((1 - theoreticalSpringbackPerDeg).toFixed(5));

  const effectiveFraction = theoreticalSpringbackPerDeg * Math.max(0.1, Math.min(5.0, calibratedScale));
  const effectiveKs = Number(Math.max(0.7, Math.min(0.999, 1 - effectiveFraction)).toFixed(5));

  const springOpenRadiusMm = Number((clrMm / effectiveKs).toFixed(2));
  const radiusGrowthMm = Number((springOpenRadiusMm - clrMm).toFixed(2));

  const extradosThinningPct = Number(((section.odMm / (2 * clrMm + section.odMm)) * 100).toFixed(1));
  const intradosThickeningPct = Number(
    (2 * clrMm > section.odMm
      ? (section.odMm / (2 * clrMm - section.odMm)) * 100
      : 100
    ).toFixed(1)
  );

  const baseOval = (section.odMm / (2 * clrMm)) * (section.wallFactor * 0.55);
  const estimatedOvalizationPct = Number(Math.min(30, Math.max(0.5, baseOval)).toFixed(1));

  return {
    theoreticalSpringbackPerDeg,
    theoreticalKs,
    effectiveKs,
    springOpenRadiusMm,
    radiusGrowthMm,
    extradosThinningPct,
    intradosThickeningPct,
    estimatedOvalizationPct,
    calibratedScale,
    slackOffsetDeg,
  };
}

/**
 * Builds the comprehensive angle compensation lookup table for shop floor dials.
 */
export function buildAngleCompensationTable(
  clrMm: number,
  springback: SpringbackPhysicsResult,
  targetAngles: number[] = [15, 30, 45, 60, 75, 90, 105, 120, 135, 180]
): AngleCompensationRow[] {
  return targetAngles.map((target) => {
    const loaded = target / springback.effectiveKs;
    const drop = loaded - target;
    const overbend = Number((loaded + springback.slackOffsetDeg).toFixed(1));
    const loadedArc = Number(((loaded * Math.PI * clrMm) / 180).toFixed(1));
    const chord = Number(
      (2 * springback.springOpenRadiusMm * Math.sin(((target * 0.5) * Math.PI) / 180)).toFixed(1)
    );

    return {
      targetAngleDeg: target,
      overbendAngleDeg: overbend,
      springbackDropDeg: Number(drop.toFixed(1)),
      relaxedRadiusMm: springback.springOpenRadiusMm,
      loadedArcLengthMm: loadedArc,
      chordLengthMm: chord,
    };
  });
}

/**
 * Evaluates full rotary die and springback mechanics for any tube + die + material combination.
 */
export function evaluateRotaryDieAnalysis(
  odMm: number,
  wallMm: number,
  clrMm: number,
  materialId: string,
  calibratedScale = 1.0,
  slackOffsetDeg = 0.0,
  dieProfileId?: string,
  dieProfileName?: string
): RotaryDieCompleteAnalysis {
  const mat = getMaterialById(materialId);
  const section = calculateTubeSectionProperties(odMm, wallMm);
  const die = calculateDieToolingDimensions(odMm, clrMm);
  const mandrelWiper = evaluateMandrelAndWiper(section, clrMm, materialId);
  const springback = calculateRotarySpringbackPhysics(section, clrMm, mat, calibratedScale, slackOffsetDeg);
  const angleTable = buildAngleCompensationTable(clrMm, springback);

  return {
    section,
    die,
    mandrelWiper,
    springback,
    angleTable,
    dieProfileId,
    dieProfileName,
    materialName: mat.name,
    materialId: mat.id,
    yieldMPa: mat.yieldMPa,
    elasticModulusGPa: mat.elasticModulusGPa,
  };
}

/**
 * Fits calibration scale and slack offset from empirical shop test bends.
 */
export function fitEmpiricalSpringbackCalibration(
  input: RotaryDieCalibrationInput
): { springbackScale: number; baseOffsetDeg: number; residualMaxDeg: number } {
  const mat = getMaterialById(input.materialId);
  const section = calculateTubeSectionProperties(input.odMm, input.wallMm);
  const baseTheory = calculateRotarySpringbackPhysics(section, input.clrMm, mat, 1.0, 0.0);

  const valid = input.points
    .filter((p) => p.measuredDeg >= 5 && p.pulledDeg >= p.measuredDeg)
    .map((p) => {
      const dropObserved = p.pulledDeg - p.measuredDeg;
      const dropTheoretical = (p.measuredDeg / baseTheory.theoreticalKs) * baseTheory.theoreticalSpringbackPerDeg;
      return {
        measured: p.measuredDeg,
        dropObserved,
        dropTheoretical,
      };
    });

  if (valid.length === 0) {
    return { springbackScale: 1.0, baseOffsetDeg: 0.0, residualMaxDeg: 0.0 };
  }

  if (valid.length === 1) {
    const v = valid[0];
    const scale = Number(Math.max(0.1, Math.min(3.5, v.dropObserved / Math.max(0.1, v.dropTheoretical))).toFixed(2));
    return { springbackScale: scale, baseOffsetDeg: 0.0, residualMaxDeg: 0.0 };
  }

  // Least squares: dropObserved = slackOffset + scale * dropTheoretical
  const n = valid.length;
  let sX = 0;
  let sY = 0;
  let sXX = 0;
  let sXY = 0;

  for (const v of valid) {
    sX += v.dropTheoretical;
    sY += v.dropObserved;
    sXX += v.dropTheoretical * v.dropTheoretical;
    sXY += v.dropTheoretical * v.dropObserved;
  }

  const denom = n * sXX - sX * sX;
  if (Math.abs(denom) < 1e-6) {
    const scale = Number(Math.max(0.1, Math.min(3.5, sY / Math.max(0.1, sX))).toFixed(2));
    return { springbackScale: scale, baseOffsetDeg: 0.0, residualMaxDeg: 0.0 };
  }

  let scale = (n * sXY - sX * sY) / denom;
  let offset = (sY - scale * sX) / n;

  scale = Math.max(0.1, Math.min(3.5, scale));
  offset = Math.max(-2.0, Math.min(8.0, offset));

  let residualMaxDeg = 0;
  for (const v of valid) {
    const pred = offset + scale * v.dropTheoretical;
    const err = Math.abs(pred - v.dropObserved);
    if (err > residualMaxDeg) residualMaxDeg = err;
  }

  return {
    springbackScale: Number(scale.toFixed(2)),
    baseOffsetDeg: Number(offset.toFixed(2)),
    residualMaxDeg: Number(residualMaxDeg.toFixed(2)),
  };
}
