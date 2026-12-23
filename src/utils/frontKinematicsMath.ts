import type { EngineeringAssumptionRow } from '../types/engineering';

/**
 * Pure SI Analytical Double-Wishbone (SLA) & MacPherson Strut Front Suspension
 * Kinematics Engine.
 *
 * Coordinate Convention (ISO 8855 / SAE J670):
 * - +X: Longitudinal forward
 * - +Y: Lateral outboard from vehicle centerline (Y = 0 at centerline)
 * - +Z: Vertical up from ground plane (Z = 0 at tire contact patch, static ride height)
 *
 * Strictly pure TypeScript — zero DOM, zero React, zero side effects.
 */

export type FrontKinematicsArch = 'double-wishbone' | 'macpherson-strut';

export interface FrontKinematicsInput {
  presetName: string;
  architecture: FrontKinematicsArch;
  // Vehicle & Tire Baseline (SI)
  frontTrackMm: number; // Full track width (mm); half-track = frontTrackMm / 2
  wheelbaseMm: number;
  cgHeightMm: number;
  loadedTireRadiusMm: number;
  wheelRimInnerDiaMm: number;
  staticCamberDeg: number; // Negative = top of tire leaned inward
  casterDeg: number;
  frontBrakeBiasPct: number;
  brakeDecelG: number;
  frontWheelRateNmm: number;
  vehicleMassKg: number;
  // Lower Control Arm (LCA) Front-View Coordinates (Y from centerline, Z from ground)
  lcaInnerYMm: number;
  lcaInnerZMm: number;
  lbjYMm: number;
  lbjZMm: number;
  // Upper Control Arm (Double-Wishbone) Front-View Coordinates
  ucaInnerYMm: number;
  ucaInnerZMm: number;
  ubjYMm: number;
  ubjZMm: number;
  // MacPherson Strut Top Mount Coordinates (used when architecture === 'macpherson-strut')
  strutTopYMm: number;
  strutTopZMm: number;
  // Side-View Longitudinal Pitch Angles for Anti-Dive (deg; positive = front pivot higher than rear for LCA, rear higher for UCA)
  lcaSideViewPitchDeg: number;
  ucaSideViewPitchDeg: number;
  // Travel Sweep & Mechanical Limits
  bumpTravelMm: number;
  droopTravelMm: number;
  maxJointAngleDeg: number; // DIN ISO 12240-4 limit (default 22 deg)
}

export interface FrontKinematicsPoint {
  travelMm: number; // Positive = bump (jounce), Negative = droop (rebound)
  lbjYMm: number;
  lbjZMm: number;
  ubjYMm: number;
  ubjZMm: number;
  camberDeg: number;
  camberChangeDeg: number;
  icYMm: number | null; // Instant Centre Y (signed; negative = inboard of centerline)
  icZMm: number | null;
  fvsaLengthMm: number | null; // Front-View Swing Arm length from contact patch to IC
  rollCentreZMm: number;
  halfTrackChangeMm: number; // Positive = tire moves outboard
  scrubRadiusMm: number;
  kpiDeg: number;
  lcaAngleDeg: number;
  ucaAngleDeg: number;
  maxJointArticulationDeg: number;
  valid: boolean;
}

export interface FrontKinematicsResult {
  points: FrontKinematicsPoint[];
  staticPoint: FrontKinematicsPoint;
  fullBumpPoint: FrontKinematicsPoint;
  fullDroopPoint: FrontKinematicsPoint;
  lcaLengthMm: number;
  ucaLengthMm: number;
  kingpinLengthMm: number;
  staticKpiDeg: number;
  staticScrubRadiusMm: number;
  staticRollCentreZMm: number;
  camberGainAt50mmBumpDeg: number;
  camberGainRateDegPer100mm: number;
  rollCentreDropAt50mmBumpMm: number;
  // 2 deg Body Roll Migration
  roll2DegRcZMm: number;
  roll2DegRcLateralYMm: number;
  // Side-View Anti-Dive & Pitch
  frontAntiDivePct: number;
  svicDistanceFromFrontAxleMm: number | null;
  svicHeightZMm: number | null;
  brakeNoseDiveMm: number;
  brakePitchDeg: number;
  // Packaging & Mechanical Clearances
  peakJointAngleDeg: number;
  jointClearancePass: boolean;
  rimBarrelUbjClearanceMm: number;
  rimClearancePass: boolean;
  warnings: string[];
}

export interface FrontKinematicsPreset {
  id: string;
  label: string;
  subtitle: string;
  input: FrontKinematicsInput;
}

export function createDefaultFrontKinematicsInput(): FrontKinematicsInput {
  return {
    presetName: 'Double-Wishbone Race / Track SLA',
    architecture: 'double-wishbone',
    frontTrackMm: 1410,
    wheelbaseMm: 2408,
    cgHeightMm: 455,
    loadedTireRadiusMm: 295,
    wheelRimInnerDiaMm: 354, // 15" motorsport wheel inner barrel
    staticCamberDeg: -2.0,
    casterDeg: 5.5,
    frontBrakeBiasPct: 68,
    brakeDecelG: 1.15,
    frontWheelRateNmm: 48,
    vehicleMassKg: 940,
    lcaInnerYMm: 265,
    lcaInnerZMm: 168,
    lbjYMm: 625,
    lbjZMm: 160,
    ucaInnerYMm: 345,
    ucaInnerZMm: 392,
    ubjYMm: 580,
    ubjZMm: 405,
    strutTopYMm: 495,
    strutTopZMm: 710,
    lcaSideViewPitchDeg: 1.5,
    ucaSideViewPitchDeg: 5.0,
    bumpTravelMm: 65,
    droopTravelMm: 65,
    maxJointAngleDeg: 22,
  };
}

export const FRONT_KINEMATICS_PRESETS: FrontKinematicsPreset[] = [
  {
    id: 'sla-track',
    label: 'Double-Wishbone SLA (Track / Clubman)',
    subtitle: 'Short-Long Arm · Converging UCA for -0.9°/50mm camber gain',
    input: createDefaultFrontKinematicsInput(),
  },
  {
    id: 'sla-gt',
    label: 'Double-Wishbone GT / Restomod (17" Wheel)',
    subtitle: 'Wider 1520 mm track · High anti-dive (32%) · Tall upright',
    input: {
      ...createDefaultFrontKinematicsInput(),
      presetName: 'Double-Wishbone GT / Restomod (17")',
      frontTrackMm: 1520,
      wheelbaseMm: 2580,
      cgHeightMm: 485,
      loadedTireRadiusMm: 318,
      wheelRimInnerDiaMm: 402,
      staticCamberDeg: -1.8,
      casterDeg: 6.5,
      vehicleMassKg: 1180,
      lcaInnerYMm: 280,
      lcaInnerZMm: 175,
      lbjYMm: 675,
      lbjZMm: 165,
      ucaInnerYMm: 375,
      ucaInnerZMm: 420,
      ubjYMm: 622,
      ubjZMm: 438,
      lcaSideViewPitchDeg: 2.0,
      ucaSideViewPitchDeg: 6.0,
    },
  },
  {
    id: 'macpherson-escort',
    label: 'MacPherson Strut Rally (Escort Gr.4)',
    subtitle: 'Tarmac rally strut · Negative camber top mount · 15" wheel',
    input: {
      ...createDefaultFrontKinematicsInput(),
      presetName: 'MacPherson Strut Rally (Escort Gr.4)',
      architecture: 'macpherson-strut',
      frontTrackMm: 1410,
      wheelbaseMm: 2408,
      cgHeightMm: 455,
      loadedTireRadiusMm: 295,
      wheelRimInnerDiaMm: 354,
      staticCamberDeg: -2.2,
      casterDeg: 5.5,
      lcaInnerYMm: 310,
      lcaInnerZMm: 178,
      lbjYMm: 625,
      lbjZMm: 164,
      strutTopYMm: 515,
      strutTopZMm: 710,
      lcaSideViewPitchDeg: 3.5,
      ucaSideViewPitchDeg: 0,
    },
  },
  {
    id: 'macpherson-escort-sec44-9',
    label: 'Escort Mk2 Factory Datum (Ford Sec 44-9)',
    subtitle: "910.0 mm strut tops · 615.4 mm inner rails · 512.45 mm above Datum O (tower 9°15')",
    input: {
      ...createDefaultFrontKinematicsInput(),
      presetName: 'Escort Mk2 Factory Datum (Ford Sec 44-9)',
      architecture: 'macpherson-strut',
      frontTrackMm: 1410,
      wheelbaseMm: 2400,
      cgHeightMm: 455,
      loadedTireRadiusMm: 295,
      wheelRimInnerDiaMm: 354,
      staticCamberDeg: -1.5,
      casterDeg: 4.5,
      // Factory inner rail datum = 615.4 ± 0 mm -> ±307.7 mm half-width
      lcaInnerYMm: 307.7,
      lcaInnerZMm: 178,
      lbjYMm: 625,
      lbjZMm: 164,
      // Factory Sec A-A strut top = 910.0 ± 0 mm -> ±455.0 mm; height = 135 (datum O) + 512.45 = 647.45 mm
      strutTopYMm: 455.0,
      strutTopZMm: 647.5,
      lcaSideViewPitchDeg: 3.0,
      ucaSideViewPitchDeg: 0,
    },
  },
  {
    id: 'macpherson-lowered',
    label: 'MacPherson Strut (Lowered — RC Warning Demo)',
    subtitle: 'Shows LCA angled upward at static & underground Roll Centre',
    input: {
      ...createDefaultFrontKinematicsInput(),
      presetName: 'MacPherson Strut (Over-Lowered)',
      architecture: 'macpherson-strut',
      frontTrackMm: 1440,
      loadedTireRadiusMm: 295,
      lcaInnerYMm: 320,
      lcaInnerZMm: 138,
      lbjYMm: 635,
      lbjZMm: 168,
      strutTopYMm: 525,
      strutTopZMm: 660,
      lcaSideViewPitchDeg: 1.5,
    },
  },
];

function hypot2(dy: number, dz: number): number {
  return Math.sqrt(dy * dy + dz * dz);
}

/**
 * Exact 2D line intersection between Line 1 (p1 -> p2) and Line 2 (p3 -> p4).
 * Returns null if nearly parallel.
 */
export function intersectLines2D(
  y1: number,
  z1: number,
  y2: number,
  z2: number,
  y3: number,
  z3: number,
  y4: number,
  z4: number
): { y: number; z: number } | null {
  const denom = (y1 - y2) * (z3 - z4) - (z1 - z2) * (y3 - y4);
  if (Math.abs(denom) < 1e-6) return null;
  const det1 = y1 * z2 - z1 * y2;
  const det2 = y3 * z4 - z3 * y4;
  const y = (det1 * (y3 - y4) - (y1 - y2) * det2) / denom;
  const z = (det1 * (z3 - z4) - (z1 - z2) * det2) / denom;
  if (!Number.isFinite(y) || !Number.isFinite(z)) return null;
  return { y, z };
}

/**
 * Exact circle-circle intersection in the Y-Z front plane.
 * Selects the intersection closest to the reference point (refY, refZ).
 */
export function intersectCirclesYZ(
  c1y: number,
  c1z: number,
  r1: number,
  c2y: number,
  c2z: number,
  r2: number,
  refY: number,
  refZ: number
): { y: number; z: number } | null {
  const dy = c2y - c1y;
  const dz = c2z - c1z;
  const d = hypot2(dy, dz);
  if (d < 1e-6 || d > r1 + r2 || d < Math.abs(r1 - r2)) return null;

  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const hSq = r1 * r1 - a * a;
  if (hSq < -1e-6) return null;
  const h = Math.sqrt(Math.max(0, hSq));

  const ym = c1y + (a * dy) / d;
  const zm = c1z + (a * dz) / d;

  const sol1 = { y: ym + (h * -dz) / d, z: zm + (h * dy) / d };
  const sol2 = { y: ym - (h * -dz) / d, z: zm - (h * dy) / d };

  const d1 = hypot2(sol1.y - refY, sol1.z - refZ);
  const d2 = hypot2(sol2.y - refY, sol2.z - refZ);
  return d1 <= d2 ? sol1 : sol2;
}

/**
 * Solves exact front-view suspension geometry at a specified vertical wheel travel `travelMm`
 * (positive = bump/jounce, negative = droop/rebound).
 */
export function solveFrontKinematicsAtTravel(
  input: FrontKinematicsInput,
  travelMm: number
): FrontKinematicsPoint {
  const halfTrackStatic = input.frontTrackMm / 2;
  const lcaLen = Math.max(80, hypot2(input.lbjYMm - input.lcaInnerYMm, input.lbjZMm - input.lcaInnerZMm));
  const staticLcaAngleRad = Math.atan2(
    input.lbjZMm - input.lcaInnerZMm,
    input.lbjYMm - input.lcaInnerYMm
  );

  // Move LBJ vertically by travelMm while preserving exact LCA arc length
  const lbjZTarget = input.lbjZMm + travelMm;
  const dzLca = lbjZTarget - input.lcaInnerZMm;
  const clampedDzLca = Math.max(-lcaLen * 0.96, Math.min(lcaLen * 0.96, dzLca));
  const lbjZ = input.lcaInnerZMm + clampedDzLca;
  const lbjY = input.lcaInnerYMm + Math.sqrt(Math.max(1, lcaLen * lcaLen - clampedDzLca * clampedDzLca));
  const lcaAngleRad = Math.atan2(lbjZ - input.lcaInnerZMm, lbjY - input.lcaInnerYMm);

  let ubjY = input.strutTopYMm;
  let ubjZ = input.strutTopZMm;
  let camberChangeDeg = 0;
  let ic: { y: number; z: number } | null = null;
  let ucaAngleRad = 0;
  let staticUcaAngleRad = 0;
  let valid = true;

  if (input.architecture === 'double-wishbone') {
    const ucaLen = Math.max(
      60,
      hypot2(input.ubjYMm - input.ucaInnerYMm, input.ubjZMm - input.ucaInnerZMm)
    );
    const kpLen = Math.max(
      100,
      hypot2(input.ubjYMm - input.lbjYMm, input.ubjZMm - input.lbjZMm)
    );
    const staticKpAngleRad = Math.atan2(input.lbjYMm - input.ubjYMm, input.ubjZMm - input.lbjZMm);
    staticUcaAngleRad = Math.atan2(
      input.ubjZMm - input.ucaInnerZMm,
      input.ubjYMm - input.ucaInnerYMm
    );

    const solvedUbj = intersectCirclesYZ(
      input.ucaInnerYMm,
      input.ucaInnerZMm,
      ucaLen,
      lbjY,
      lbjZ,
      kpLen,
      input.ubjYMm,
      input.ubjZMm + travelMm
    );

    if (solvedUbj) {
      ubjY = solvedUbj.y;
      ubjZ = solvedUbj.z;
      const kpAngleRad = Math.atan2(lbjY - ubjY, ubjZ - lbjZ);
      // Increasing inward tilt of top of upright (larger lbjY - ubjY) produces MORE negative camber
      camberChangeDeg = -((kpAngleRad - staticKpAngleRad) * 180) / Math.PI;
      ucaAngleRad = Math.atan2(ubjZ - input.ucaInnerZMm, ubjY - input.ucaInnerYMm);
      ic = intersectLines2D(
        input.lcaInnerYMm,
        input.lcaInnerZMm,
        lbjY,
        lbjZ,
        input.ucaInnerYMm,
        input.ucaInnerZMm,
        ubjY,
        ubjZ
      );
    } else {
      valid = false;
      ubjY = input.ubjYMm;
      ubjZ = input.ubjZMm + travelMm;
    }
  } else {
    // MacPherson Strut: top pivot is fixed on strut tower; kingpin axis is LBJ -> Strut Top
    ubjY = input.strutTopYMm;
    ubjZ = input.strutTopZMm;
    const staticStrutAngleRad = Math.atan2(
      input.lbjYMm - input.strutTopYMm,
      input.strutTopZMm - input.lbjZMm
    );
    const curStrutAngleRad = Math.atan2(lbjY - ubjY, ubjZ - lbjZ);
    camberChangeDeg = -((curStrutAngleRad - staticStrutAngleRad) * 180) / Math.PI;

    // Instant Centre = intersection of LCA line and normal to strut axis through strut top mount
    const sDy = ubjY - lbjY;
    const sDz = ubjZ - lbjZ;
    // Perpendicular direction to (sDy, sDz) is (-sDz, sDy)
    ic = intersectLines2D(
      input.lcaInnerYMm,
      input.lcaInnerZMm,
      lbjY,
      lbjZ,
      ubjY,
      ubjZ,
      ubjY - sDz,
      ubjZ + sDy
    );
    ucaAngleRad = curStrutAngleRad;
    staticUcaAngleRad = staticStrutAngleRad;
  }

  const camberDeg = input.staticCamberDeg + camberChangeDeg;

  // Kingpin inclination (KPI / SAI) in front view (deg)
  const kpiRad = Math.atan2(lbjY - ubjY, Math.max(1, ubjZ - lbjZ));
  const kpiDeg = (kpiRad * 180) / Math.PI;

  // Tire contact patch lateral offset due to LBJ lateral sweep & wheel camber tilt
  const wheelCenterOffsetFromLbjZ = input.loadedTireRadiusMm - input.lbjZMm;
  const camRadDelta = (camberChangeDeg * Math.PI) / 180;
  const halfTrackChangeMm =
    lbjY - input.lbjYMm - Math.sin(camRadDelta) * (input.loadedTireRadiusMm - wheelCenterOffsetFromLbjZ * 0.35);
  const contactPatchY = halfTrackStatic + halfTrackChangeMm;
  const contactPatchZ = travelMm; // Wheel moves up relative to chassis; ground plane in chassis coords is Z = travelMm

  // Scrub radius: distance at tire contact ground plane from kingpin axis intersection to contact patch center
  // Positive scrub = kingpin intersects ground INBOARD of tire centerline
  const kpGroundY = lbjY + ((contactPatchZ - lbjZ) / Math.max(1, ubjZ - lbjZ)) * (ubjY - lbjY);
  const scrubRadiusMm = contactPatchY - kpGroundY;

  // Kinematic Roll Centre height above ground plane (Z_RC):
  // Line from tire contact patch (contactPatchY, contactPatchZ) through IC (ic.y, ic.z) evaluated at centerline Y = 0
  let rollCentreZMm = 0;
  let fvsaLengthMm: number | null = null;
  if (ic && Math.abs(contactPatchY - ic.y) > 1e-3) {
    const slope = (ic.z - contactPatchZ) / (ic.y - contactPatchY);
    const rcChassisZ = contactPatchZ + slope * (0 - contactPatchY);
    rollCentreZMm = rcChassisZ - contactPatchZ;
    fvsaLengthMm = hypot2(contactPatchY - ic.y, contactPatchZ - ic.z);
  } else {
    // Parallel links -> IC at infinity -> Roll Centre at ground level
    rollCentreZMm = 0;
    fvsaLengthMm = null;
  }

  const lcaDeltaDeg = Math.abs(((lcaAngleRad - staticLcaAngleRad) * 180) / Math.PI);
  const ucaDeltaDeg = Math.abs(((ucaAngleRad - staticUcaAngleRad) * 180) / Math.PI);
  const maxJointArticulationDeg = Math.max(lcaDeltaDeg, ucaDeltaDeg) + Math.abs(camberChangeDeg);

  return {
    travelMm,
    lbjYMm: Number(lbjY.toFixed(2)),
    lbjZMm: Number(lbjZ.toFixed(2)),
    ubjYMm: Number(ubjY.toFixed(2)),
    ubjZMm: Number(ubjZ.toFixed(2)),
    camberDeg: Number(camberDeg.toFixed(3)),
    camberChangeDeg: Number(camberChangeDeg.toFixed(3)),
    icYMm: ic ? Number(ic.y.toFixed(1)) : null,
    icZMm: ic ? Number(ic.z.toFixed(1)) : null,
    fvsaLengthMm: fvsaLengthMm ? Number(fvsaLengthMm.toFixed(1)) : null,
    rollCentreZMm: Number(rollCentreZMm.toFixed(1)),
    halfTrackChangeMm: Number(halfTrackChangeMm.toFixed(2)),
    scrubRadiusMm: Number(scrubRadiusMm.toFixed(1)),
    kpiDeg: Number(kpiDeg.toFixed(2)),
    lcaAngleDeg: Number(((lcaAngleRad * 180) / Math.PI).toFixed(2)),
    ucaAngleDeg: Number(((ucaAngleRad * 180) / Math.PI).toFixed(2)),
    maxJointArticulationDeg: Number(maxJointArticulationDeg.toFixed(2)),
    valid,
  };
}

export function calculateFrontKinematics(input: FrontKinematicsInput): FrontKinematicsResult {
  const droop = Math.max(20, Math.min(120, Math.round(input.droopTravelMm / 5) * 5));
  const bump = Math.max(20, Math.min(120, Math.round(input.bumpTravelMm / 5) * 5));

  const points: FrontKinematicsPoint[] = [];
  for (let t = -droop; t <= bump; t += 5) {
    points.push(solveFrontKinematicsAtTravel(input, t));
  }

  const staticPoint = solveFrontKinematicsAtTravel(input, 0);
  const fullBumpPoint = solveFrontKinematicsAtTravel(input, bump);
  const fullDroopPoint = solveFrontKinematicsAtTravel(input, -droop);
  const bump50Point = solveFrontKinematicsAtTravel(input, Math.min(50, bump));

  const lcaLengthMm = hypot2(
    input.lbjYMm - input.lcaInnerYMm,
    input.lbjZMm - input.lcaInnerZMm
  );
  const ucaLengthMm =
    input.architecture === 'double-wishbone'
      ? hypot2(input.ubjYMm - input.ucaInnerYMm, input.ubjZMm - input.ucaInnerZMm)
      : hypot2(input.strutTopYMm - input.lbjYMm, input.strutTopZMm - input.lbjZMm);
  const kingpinLengthMm =
    input.architecture === 'double-wishbone'
      ? hypot2(input.ubjYMm - input.lbjYMm, input.ubjZMm - input.lbjZMm)
      : hypot2(input.strutTopYMm - input.lbjYMm, input.strutTopZMm - input.lbjZMm);

  const camberGainAt50mmBumpDeg = bump50Point.camberChangeDeg;
  const camberGainRateDegPer100mm =
    (camberGainAt50mmBumpDeg / Math.max(10, Math.min(50, bump))) * 100;
  const rollCentreDropAt50mmBumpMm = staticPoint.rollCentreZMm - bump50Point.rollCentreZMm;

  // 2.0 deg Body Roll Migration: Left wheel in bump (+dz), Right wheel in droop (-dz)
  const rollRad = (2.0 * Math.PI) / 180;
  const dzRoll = (input.frontTrackMm / 2) * Math.sin(rollRad);
  const leftBump = solveFrontKinematicsAtTravel(input, dzRoll);
  const rightDroop = solveFrontKinematicsAtTravel(input, -dzRoll);

  let roll2DegRcZMm = staticPoint.rollCentreZMm;
  let roll2DegRcLateralYMm = 0;
  if (leftBump.icYMm !== null && leftBump.icZMm !== null && rightDroop.icYMm !== null && rightDroop.icZMm !== null) {
    // Left wheel contact patch is at (+halfTrack, 0) with IC at (+icY, icZ)
    // Right wheel contact patch is at (-halfTrack, 0) with mirrored IC at (-icY, icZ)
    const halfT = input.frontTrackMm / 2;
    const rcRoll = intersectLines2D(
      halfT + leftBump.halfTrackChangeMm,
      0,
      leftBump.icYMm,
      leftBump.icZMm - dzRoll,
      -(halfT + rightDroop.halfTrackChangeMm),
      0,
      -rightDroop.icYMm,
      rightDroop.icZMm + dzRoll
    );
    if (rcRoll) {
      roll2DegRcLateralYMm = Number(rcRoll.y.toFixed(1));
      roll2DegRcZMm = Number(rcRoll.z.toFixed(1));
    }
  }

  // Side-View Instant Centre (SVIC) & Anti-Dive %
  // Reference coordinates: X = 0 at front axle, +X rearward toward rear axle; Z = height above ground
  const lcaSlope = Math.tan((input.lcaSideViewPitchDeg * Math.PI) / 180);
  let svicX: number | null = null;
  let svicZ: number | null = null;

  if (input.architecture === 'double-wishbone') {
    // Upper arm rear pivot is lower (negative slope rearward -> converges with upward-sloping LCA behind front axle)
    const ucaSlope = -Math.tan((input.ucaSideViewPitchDeg * Math.PI) / 180);
    const svic = intersectLines2D(
      0,
      input.lbjZMm,
      1000,
      input.lbjZMm + 1000 * lcaSlope,
      0,
      input.ubjZMm,
      1000,
      input.ubjZMm + 1000 * ucaSlope
    );
    if (svic && svic.y > 0) {
      svicX = svic.y;
      svicZ = svic.z;
    }
  } else {
    // MacPherson Strut: normal to caster axis at strut top intersects LCA side-view line
    const casterRad = (input.casterDeg * Math.PI) / 180;
    const normalSlope = -Math.tan(casterRad);
    const svic = intersectLines2D(
      0,
      input.lbjZMm,
      1000,
      input.lbjZMm + 1000 * lcaSlope,
      0,
      input.strutTopZMm,
      1000,
      input.strutTopZMm + 1000 * normalSlope
    );
    if (svic && svic.y > 0) {
      svicX = svic.y;
      svicZ = svic.z;
    }
  }

  let frontAntiDivePct = 0;
  if (svicX !== null && svicZ !== null && svicX > 50) {
    const tanTheta = svicZ / svicX;
    const cgRatio = Math.max(0.05, input.cgHeightMm / Math.max(1000, input.wheelbaseMm));
    frontAntiDivePct = (tanTheta / cgRatio) * input.frontBrakeBiasPct;
  }

  // Braking nose dive & pitch angle using SI longitudinal load transfer
  const g = 9.80665;
  const totalTransferN =
    (input.vehicleMassKg * g * input.brakeDecelG * input.cgHeightMm) /
    Math.max(1000, input.wheelbaseMm);
  const elasticFrontTransferN = totalTransferN * Math.max(0, 1 - frontAntiDivePct / 100);
  const brakeNoseDiveMm =
    elasticFrontTransferN / Math.max(10, 2 * input.frontWheelRateNmm);
  const brakePitchDeg =
    (Math.atan(brakeNoseDiveMm / Math.max(1000, input.wheelbaseMm * 0.5)) * 180) / Math.PI;

  const peakJointAngleDeg = Math.max(...points.map((p) => p.maxJointArticulationDeg));
  const jointClearancePass = peakJointAngleDeg <= input.maxJointAngleDeg;

  // Wheel barrel inner clearance check to UBJ (or LBJ for MacPherson)
  const rimInnerRadius = input.wheelRimInnerDiaMm / 2;
  const criticalBallJointZOffsetFromAxle =
    input.architecture === 'double-wishbone'
      ? Math.abs(input.ubjZMm - input.loadedTireRadiusMm)
      : Math.abs(input.lbjZMm - input.loadedTireRadiusMm);
  const rimBarrelUbjClearanceMm =
    input.architecture === 'double-wishbone' && input.ubjZMm > input.loadedTireRadiusMm + rimInnerRadius
      ? Math.max(12, input.ubjZMm - (input.loadedTireRadiusMm + rimInnerRadius))
      : rimInnerRadius - criticalBallJointZOffsetFromAxle;
  const rimClearancePass = rimBarrelUbjClearanceMm >= 2.0;

  const warnings: string[] = [];
  if (staticPoint.rollCentreZMm < 0) {
    warnings.push(
      `Static Front Roll Centre is underground (${staticPoint.rollCentreZMm.toFixed(1)} mm). Raise LCA inner pivot or fit roll-centre correction ball-joint spacers so LCA slopes slightly down toward the wheel.`
    );
  }
  if (camberGainAt50mmBumpDeg > 0.05) {
    warnings.push(
      `Suspension loses negative camber in bump (+${camberGainAt50mmBumpDeg.toFixed(2)}° at 50 mm). Shorten UCA / increase UCA inward inclination or raise strut top mount.`
    );
  }
  if (Math.abs(staticPoint.scrubRadiusMm) > 65) {
    warnings.push(
      `High scrub radius (${staticPoint.scrubRadiusMm.toFixed(1)} mm) will increase steering kickback under braking and wheel-bearing load.`
    );
  }
  if (!jointClearancePass) {
    warnings.push(
      `Peak ball-joint / rose-joint articulation (${peakJointAngleDeg.toFixed(1)}°) exceeds ${input.maxJointAngleDeg}° DIN ISO 12240-4 limit—risk of joint binding at full travel.`
    );
  }
  if (frontAntiDivePct > 65) {
    warnings.push(
      `Front Anti-Dive (${frontAntiDivePct.toFixed(1)}%) is very high (> 65%); expect harsh bump compliance under trail braking.`
    );
  }
  if (!rimClearancePass) {
    warnings.push(
      `Ball-joint to wheel barrel radial clearance (${rimBarrelUbjClearanceMm.toFixed(1)} mm) is below the 2.0 mm minimum packaging margin.`
    );
  }

  return {
    points,
    staticPoint,
    fullBumpPoint,
    fullDroopPoint,
    lcaLengthMm: Number(lcaLengthMm.toFixed(1)),
    ucaLengthMm: Number(ucaLengthMm.toFixed(1)),
    kingpinLengthMm: Number(kingpinLengthMm.toFixed(1)),
    staticKpiDeg: staticPoint.kpiDeg,
    staticScrubRadiusMm: staticPoint.scrubRadiusMm,
    staticRollCentreZMm: staticPoint.rollCentreZMm,
    camberGainAt50mmBumpDeg: Number(camberGainAt50mmBumpDeg.toFixed(2)),
    camberGainRateDegPer100mm: Number(camberGainRateDegPer100mm.toFixed(2)),
    rollCentreDropAt50mmBumpMm: Number(rollCentreDropAt50mmBumpMm.toFixed(1)),
    roll2DegRcZMm,
    roll2DegRcLateralYMm,
    frontAntiDivePct: Number(frontAntiDivePct.toFixed(1)),
    svicDistanceFromFrontAxleMm: svicX ? Number(svicX.toFixed(0)) : null,
    svicHeightZMm: svicZ ? Number(svicZ.toFixed(1)) : null,
    brakeNoseDiveMm: Number(brakeNoseDiveMm.toFixed(1)),
    brakePitchDeg: Number(brakePitchDeg.toFixed(2)),
    peakJointAngleDeg: Number(peakJointAngleDeg.toFixed(1)),
    jointClearancePass,
    rimBarrelUbjClearanceMm: Number(rimBarrelUbjClearanceMm.toFixed(1)),
    rimClearancePass,
    warnings,
  };
}

export function getFrontKinematicsAssumptionRows(
  input: FrontKinematicsInput,
  verified = false
): EngineeringAssumptionRow[] {
  const src: 'verified' | 'assumed' = verified ? 'verified' : 'assumed';
  return [
    {
      parameter: 'Vehicle Coordinate Frame',
      symbol: 'X, Y, Z',
      value: '+X Fwd · +Y Outboard · +Z Up (Z=0 ground)',
      siUnit: 'mm',
      standard: 'ISO 8855 / SAE J670',
      source: 'constant',
    },
    {
      parameter: 'Front Track / Loaded Tire Radius',
      symbol: 'T_f / R_L',
      value: `${input.frontTrackMm.toFixed(0)} / ${input.loadedTireRadiusMm.toFixed(0)}`,
      siUnit: 'mm',
      standard: 'ETRTO / Active Car Profile',
      source: src,
    },
    {
      parameter: 'Static Alignment (Camber / Caster)',
      symbol: 'γ₀ / θ_c',
      value: `${input.staticCamberDeg.toFixed(1)}° / ${input.casterDeg.toFixed(1)}°`,
      siUnit: 'deg',
      standard: 'ISO 8855',
      source: src,
    },
    {
      parameter: 'Arm / Upright Reference Material',
      symbol: 'Mat',
      value: '4130 (25CrMo4) Arms / EN AW-6082-T6 Upright',
      siUnit: '—',
      standard: 'EN 10083 / EN 573-3',
      source: 'assumed',
    },
    {
      parameter: 'Ball-Joint / Rose-Joint Articulation Limit',
      symbol: 'α_max',
      value: `${input.maxJointAngleDeg.toFixed(1)}°`,
      siUnit: 'deg',
      standard: 'DIN ISO 12240-4',
      source: src,
    },
    {
      parameter: 'Metrology & Static Ride Reference',
      symbol: 'T_ref',
      value: '293.15 (20.0 °C) · Driver-Loaded Curb',
      siUnit: 'K',
      standard: 'ISO 1',
      source: 'constant',
    },
  ];
}
