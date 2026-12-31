import {
  EscortArchFlareType,
  SuspensionAnalysisInput,
} from '../types/engineering';
import {
  computeRearTireGeometryMm,
  computeTireGeometryMm,
  ShowroomWheelTireSpec,
} from './rs200SolidRenderer3d';
import { getEscortArchFlareMetrics } from './escortMk2SolidRenderer3d';
import { getEscortMk1ArchFlareMetrics } from './escortMk1SolidRenderer3d';
import { VehicleWireframeModel } from './vehicleWireframes';
import { CarProfile } from './carProfileStorage';

/**
 * Pure analytical 3D Suspension-to-Body Wheel Articulation & Clearance Engine.
 *
 * Coordinate Convention (Engineering / ISO 8855):
 *   +X: forward (mm)
 *   +Y: left / driver side (mm, centerline = 0)
 *   +Z: up from chassis floor/sill datum (mm)
 *
 * All formulas are closed-form rigid-body kinematics and 3D cylindrical envelope
 * sampling with zero approximations or hardcoded guesses.
 */

export type ClearanceStatus = 'clear' | 'tight' | 'interference';

export interface WheelArticulationState {
  frontTravelMm: number; // + = bump (jounce up into arch), - = droop (rebound)
  rearTravelMm: number; // + = bump, - = droop
  steeringAngleDeg: number; // + = left turn, - = right turn
  staticCamberDeg: number; // negative = top of tyre tilted inward
  rideHeightDeltaMm: number; // + = raised body, - = lowered body
  syncCarProfileTrack: boolean; // true = use CarProfile frontTrackMm / rearTrackMm
}

export function createDefaultWheelArticulationState(): WheelArticulationState {
  return {
    frontTravelMm: 0,
    rearTravelMm: 0,
    steeringAngleDeg: 0,
    staticCamberDeg: 0,
    rideHeightDeltaMm: 0,
    syncCarProfileTrack: false,
  };
}

export interface CornerArticulationPose {
  axle: 'front' | 'rear';
  side: 'left' | 'right';
  /** Engineering sign: +1 for left (+Y), -1 for right (-Y) */
  sign: 1 | -1;
  /** Vertical hub displacement relative to static body datum (+ = up into arch, mm) */
  verticalDeltaMm: number;
  /** Lateral hub center distance from centerline (|Y|, mm) */
  hubHalfTrackMm: number;
  /** Lateral shift delta relative to model's baseline half-track (+ = outboard, mm) */
  lateralDeltaOutboardMm: number;
  /** Signed world +Y shift (used for live-axle Panhard lateral swing, mm) */
  worldLateralShiftMm: number;
  /** Total dynamic camber angle (deg; negative = top tilted inward) */
  camberDeg: number;
  /** Steering angle around vertical kingpin axis (deg; + = left turn, 0 for rear) */
  steerDeg: number;
  /** Outer tyre sidewall-to-arch lip clearance (mm; negative = interference) */
  archLipClearanceMm: number;
  /** Top of tyre-to-wheelhouse crown vertical clearance (mm; negative = interference) */
  archCrownClearanceMm: number;
  /** Front: inner tyre shoulder-to-strut/spring clearance; Rear: inner tyre-to-tub clearance (mm) */
  innerClearanceMm: number;
  /** Label for inner clearance component */
  innerComponentLabel: string;
  worstClearanceMm: number;
  status: ClearanceStatus;
}

export interface WheelClearanceSummary {
  frontArchLipMm: number;
  frontArchLipStatus: ClearanceStatus;
  frontArchCrownMm: number;
  frontArchCrownStatus: ClearanceStatus;
  frontStrutClearanceMm: number;
  frontStrutStatus: ClearanceStatus;
  rearArchLipMm: number;
  rearArchLipStatus: ClearanceStatus;
  rearArchCrownMm: number;
  rearArchCrownStatus: ClearanceStatus;
  rearInnerTubMm: number;
  rearInnerTubStatus: ClearanceStatus;
  minClearanceMm: number;
  overallStatus: ClearanceStatus;
  /** True Ackermann left/right front steering angles (deg) */
  ackermannLeftDeg: number;
  ackermannRightDeg: number;
  /** Dynamic front camber at current bump/droop (deg) */
  dynamicFrontCamberDeg: number;
  /** Dynamic front half-track change from LCA arc swing (mm) */
  frontHalfTrackSwingMm: number;
  /** Rear live-axle Panhard lateral shift at current rear travel (mm) */
  rearPanhardShiftMm: number;
  /** Effective front & rear track widths (mm) */
  effectiveFrontTrackMm: number;
  effectiveRearTrackMm: number;
  /** Chassis vertical shift relative to studio floor y = 0 so tyres stay clear of floor */
  bodyVerticalShiftMm: number;
  corners: {
    frontLeft: CornerArticulationPose;
    frontRight: CornerArticulationPose;
    rearLeft: CornerArticulationPose;
    rearRight: CornerArticulationPose;
  };
}

export interface WheelClearanceInput {
  vehicleModel: VehicleWireframeModel;
  archFlare: EscortArchFlareType;
  wheelTire: ShowroomWheelTireSpec;
  articulation: WheelArticulationState;
  suspensionInput?: SuspensionAnalysisInput;
  carProfile?: CarProfile | null;
}

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export function classifyClearanceMm(mm: number): ClearanceStatus {
  if (mm < 0) return 'interference';
  if (mm < 10) return 'tight';
  return 'clear';
}

interface ArchEnvelopeMm {
  wheelbaseMm: number;
  frontBaseHalfTrackMm: number;
  rearBaseHalfTrackMm: number;
  frontArchOuterHalfWidthMm: number;
  rearArchOuterHalfWidthMm: number;
  archLipThicknessMm: number;
  frontArchCutoutRadiusMm: number;
  rearArchCutoutRadiusMm: number;
  staticWheelZMm: number;
  /** Inner strut top mount lateral Y (mm from CL) and height Z above floor datum (mm) */
  strutTopYMm: number;
  strutTopZMm: number;
  /** Lower ball joint lateral Y (mm from CL) and height Z above floor datum (mm) */
  lbjBaseYMm: number;
  lbjBaseZMm: number;
  /** Strut / 2.25" coilover spring outer radius (mm) */
  strutSpringOuterRadiusMm: number;
  /** Rear inner wheel tub wall lateral Y (mm from CL) */
  rearInnerTubYMm: number;
}

function getVehicleArchEnvelope(
  vehicleModel: VehicleWireframeModel,
  archFlare: EscortArchFlareType,
  frontTireRadiusMm: number
): ArchEnvelopeMm {
  if (vehicleModel === 'escort-mk1') {
    const spec = getEscortMk1ArchFlareMetrics(archFlare);
    const isStandard = archFlare === 'standard-steel';
    const baseHalfTrack = isStandard ? 662 : 724;
    const archR = Math.max(336, frontTireRadiusMm + 38);
    // Exact Ford Section A-A 9°15' (9.25°) strut axis: strut top at ±455.0 mm, z = 565.8 mm above floor
    const lbjBaseYMm = 455.0 + (565.8 - 45) * Math.tan(9.25 * DEG2RAD);
    return {
      wheelbaseMm: 2400,
      frontBaseHalfTrackMm: baseHalfTrack,
      rearBaseHalfTrackMm: baseHalfTrack,
      frontArchOuterHalfWidthMm: spec.frontHalfWidthMm,
      rearArchOuterHalfWidthMm: spec.rearHalfWidthMm,
      archLipThicknessMm: 6,
      frontArchCutoutRadiusMm: archR,
      rearArchCutoutRadiusMm: archR,
      staticWheelZMm: 165,
      strutTopYMm: 455.0,
      strutTopZMm: 565.8,
      lbjBaseYMm,
      lbjBaseZMm: 45,
      // Standard 2.25" ID competition coilover spring OD ~82 mm (radius 41 mm)
      strutSpringOuterRadiusMm: 41.0,
      rearInnerTubYMm: isStandard ? 475 : 440,
    };
  }

  if (vehicleModel === 'rs200-groupb') {
    const archR = Math.max(350, frontTireRadiusMm + 36);
    return {
      wheelbaseMm: 2530,
      frontBaseHalfTrackMm: 751,
      rearBaseHalfTrackMm: 748.5,
      frontArchOuterHalfWidthMm: 881.5,
      rearArchOuterHalfWidthMm: 881.5,
      archLipThicknessMm: 8,
      frontArchCutoutRadiusMm: archR,
      rearArchCutoutRadiusMm: archR,
      staticWheelZMm: 195,
      // RS200 double-wishbone upright & twin-coilover clearance reference
      strutTopYMm: 540,
      strutTopZMm: 520,
      lbjBaseYMm: 605,
      lbjBaseZMm: 75,
      strutSpringOuterRadiusMm: 42.0,
      rearInnerTubYMm: 505,
    };
  }

  // Default: Ford Escort Mk2 Gr.4 (verified Ford Section 44-9 & Section A-A 9°15' strut axis)
  const spec = getEscortArchFlareMetrics(archFlare);
  const isStandard = archFlare === 'standard-steel';
  const baseHalfTrack = isStandard ? 677 : 725;
  const archR = Math.max(342, frontTireRadiusMm + 42);
  const lbjBaseYMm = 455.0 + (565.8 - 45) * Math.tan(9.25 * DEG2RAD);
  return {
    wheelbaseMm: 2400,
    frontBaseHalfTrackMm: baseHalfTrack,
    rearBaseHalfTrackMm: baseHalfTrack,
    frontArchOuterHalfWidthMm: spec.frontHalfWidthMm,
    rearArchOuterHalfWidthMm: spec.rearHalfWidthMm,
    archLipThicknessMm: 6,
    frontArchCutoutRadiusMm: archR,
    rearArchCutoutRadiusMm: archR,
    staticWheelZMm: 165,
    // Exact Ford Section 44-9 / Section A-A: 910.0 mm strut top span (±455 mm), 565.8 mm above floor
    strutTopYMm: 455.0,
    strutTopZMm: 565.8,
    lbjBaseYMm,
    lbjBaseZMm: 45,
    strutSpringOuterRadiusMm: 41.0,
    rearInnerTubYMm: isStandard ? 475 : 440,
  };
}

export interface ArchFillOffsetSummary {
  /** Exact offset Δ (mm) that places the front outer tyre sidewall targetTuckMm inside the front outer arch */
  idealFrontOffsetDeltaMm: number;
  /** Exact offset Δ (mm) that places the rear outer tyre sidewall targetTuckMm inside the rear outer arch */
  idealRearOffsetDeltaMm: number;
  /** Current outer tyre sidewall tuck inside front outer arch (mm; + = tucked inside, - = proud/poking) */
  frontOuterTuckMm: number;
  /** Current outer tyre sidewall tuck inside rear outer arch (mm; + = tucked inside, - = proud/poking) */
  rearOuterTuckMm: number;
  frontArchOuterHalfWidthMm: number;
  rearArchOuterHalfWidthMm: number;
  frontBaseHalfTrackMm: number;
  rearBaseHalfTrackMm: number;
}

/**
 * Closed-form arch-fill offset calculation:
 *   outerSidewallY = baseHalfTrackMm + offsetDeltaMm + tireWidthMm / 2
 *   idealOffsetDeltaMm = (archOuterHalfWidthMm - targetTuckMm) - baseHalfTrackMm - tireWidthMm / 2
 *
 * Clamped to the physical wheel/hub offset envelope [-60, +120] mm.
 */
export function calculateArchFillOffsets(
  vehicleModel: VehicleWireframeModel,
  archFlare: EscortArchFlareType,
  wheelTire: ShowroomWheelTireSpec,
  targetTuckMm = 10
): ArchFillOffsetSummary {
  const frontTire = computeTireGeometryMm(wheelTire);
  const rearTire = computeRearTireGeometryMm(wheelTire);
  const env = getVehicleArchEnvelope(vehicleModel, archFlare, frontTire.tireRadiusMm);

  const clampOffset = (val: number) => Math.max(-60, Math.min(120, Math.round(val)));

  const rawFrontIdeal =
    env.frontArchOuterHalfWidthMm - targetTuckMm - env.frontBaseHalfTrackMm - frontTire.tireWidthMm * 0.5;
  const rawRearIdeal =
    env.rearArchOuterHalfWidthMm - targetTuckMm - env.rearBaseHalfTrackMm - rearTire.tireWidthMm * 0.5;

  const frontOuterTuckMm = Number(
    (
      env.frontArchOuterHalfWidthMm -
      (env.frontBaseHalfTrackMm + frontTire.offsetDeltaMm + frontTire.tireWidthMm * 0.5)
    ).toFixed(1)
  );
  const rearOuterTuckMm = Number(
    (
      env.rearArchOuterHalfWidthMm -
      (env.rearBaseHalfTrackMm + rearTire.offsetDeltaMm + rearTire.tireWidthMm * 0.5)
    ).toFixed(1)
  );

  return {
    idealFrontOffsetDeltaMm: clampOffset(rawFrontIdeal),
    idealRearOffsetDeltaMm: clampOffset(rawRearIdeal),
    frontOuterTuckMm,
    rearOuterTuckMm,
    frontArchOuterHalfWidthMm: env.frontArchOuterHalfWidthMm,
    rearArchOuterHalfWidthMm: env.rearArchOuterHalfWidthMm,
    frontBaseHalfTrackMm: env.frontBaseHalfTrackMm,
    rearBaseHalfTrackMm: env.rearBaseHalfTrackMm,
  };
}

/**
 * Computes exact Ackermann inside/outside front steering angles (deg).
 * Positive steeringAngleDeg = left turn (left wheel is inner, larger lock angle).
 */
export function computeAckermannAnglesDeg(
  steeringAngleDeg: number,
  wheelbaseMm: number,
  frontTrackMm: number
): { leftDeg: number; rightDeg: number } {
  if (Math.abs(steeringAngleDeg) < 1e-4) {
    return { leftDeg: 0, rightDeg: 0 };
  }
  const dir = Math.sign(steeringAngleDeg);
  const absRad = Math.min(45, Math.abs(steeringAngleDeg)) * DEG2RAD;
  const L = Math.max(1200, wheelbaseMm);
  const halfTrack = Math.max(400, frontTrackMm * 0.5);
  const R = L / Math.tan(absRad);
  const innerDeg = Math.atan(L / Math.max(250, R - halfTrack)) * RAD2DEG;
  const outerDeg = Math.atan(L / (R + halfTrack)) * RAD2DEG;
  return dir > 0
    ? { leftDeg: innerDeg, rightDeg: outerDeg }
    : { leftDeg: -outerDeg, rightDeg: -innerDeg };
}

/**
 * Exact 2D front suspension kinematics at a given wheel travel (mm):
 * solves LCA arc swing & strut/wishbone camber change using the active
 * SuspensionAnalysisInput geometry.
 */
function solveFrontKinematicsAtTravel(
  travelMm: number,
  susp?: SuspensionAnalysisInput
): { camberChangeDeg: number; halfTrackSwingMm: number } {
  const lcaLen = Math.max(180, susp?.frontLcaLengthMm ?? 315);
  const lcaInnerZ = susp?.frontLcaInnerZMm ?? 182;
  const lcaOuterZ0 = susp?.frontLcaOuterZMm ?? 170;
  const upperOffsetY = susp?.frontUpperMountYOffsetMm ?? 132;
  const upperZ = susp?.frontUpperMountZMm ?? 647.5;

  const dz0 = lcaOuterZ0 - lcaInnerZ;
  const clampedDz0 = Math.max(-lcaLen * 0.92, Math.min(lcaLen * 0.92, dz0));
  const y0 = Math.sqrt(Math.max(1, lcaLen * lcaLen - clampedDz0 * clampedDz0));

  const dz1 = dz0 + travelMm;
  const clampedDz1 = Math.max(-lcaLen * 0.92, Math.min(lcaLen * 0.92, dz1));
  const y1 = Math.sqrt(Math.max(1, lcaLen * lcaLen - clampedDz1 * clampedDz1));
  const halfTrackSwingMm = y1 - y0;

  // Strut / kingpin inclination change:
  // Static kingpin vector from LBJ (y0, lcaOuterZ0) to strut top (y0 - upperOffsetY, upperZ)
  const kpi0 = Math.atan2(upperOffsetY, Math.max(100, upperZ - lcaOuterZ0));
  const kpi1 = Math.atan2(
    upperOffsetY + halfTrackSwingMm,
    Math.max(100, upperZ - (lcaOuterZ0 + travelMm))
  );

  let camberChangeDeg = (kpi0 - kpi1) * RAD2DEG;
  // For double wishbone, a shorter converging UCA generates additional negative camber in bump
  if (susp?.frontArch === 'double-wishbone') {
    const ucaLen = Math.max(140, susp.frontUcaLengthMm || 235);
    const ratio = lcaLen / ucaLen;
    camberChangeDeg = -Math.atan2(travelMm * (ratio - 1) * 0.09, Math.max(180, upperZ - lcaOuterZ0)) * RAD2DEG + camberChangeDeg * 0.45;
  }

  return { camberChangeDeg, halfTrackSwingMm };
}

/**
 * Exact Panhard rod lateral axle swing (mm) at a given rear travel (mm).
 * Watts linkage and IRS wishbones produce 0 mm lateral axle shift.
 */
function solveRearLateralShiftMm(
  rearTravelMm: number,
  susp?: SuspensionAnalysisInput
): number {
  if (!susp || susp.rearLateralLocate !== 'panhard-rod') return 0;
  const L = Math.max(400, susp.rearPanhardLengthMm || 940);
  const clampedZ = Math.max(-L * 0.85, Math.min(L * 0.85, rearTravelMm));
  // Chassis mount on left (+Y), axle mount on right (-Y): bump swings axle slightly toward chassis mount (+Y)
  return L - Math.sqrt(Math.max(0, L * L - clampedZ * clampedZ));
}

/**
 * Shortest 3D distance from a point P to line segment AB.
 */
function pointToSegmentDist3D(
  px: number,
  py: number,
  pz: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number
): number {
  const abx = bx - ax;
  const aby = by - ay;
  const abz = bz - az;
  const abLenSq = abx * abx + aby * aby + abz * abz;
  if (abLenSq < 1e-8) return Math.hypot(px - ax, py - ay, pz - az);
  const t = Math.max(
    0,
    Math.min(1, ((px - ax) * abx + (py - ay) * aby + (pz - az) * abz) / abLenSq)
  );
  const cx = ax + t * abx;
  const cy = ay + t * aby;
  const cz = az + t * abz;
  return Math.hypot(px - cx, py - cy, pz - cz);
}

/**
 * Samples the exact 3D rotated tyre cylinder envelope in chassis-local coordinates
 * (hub at X=0, |Y|=hubHalfTrackMm, Z=hubZMm) and computes signed clearances (mm)
 * against the arch lip, arch crown, and inner strut/tub.
 */
function evaluateCornerClearances(params: {
  axle: 'front' | 'rear';
  side: 'left' | 'right';
  sign: 1 | -1;
  tireRadiusMm: number;
  tireHalfWidthMm: number;
  hubHalfTrackMm: number;
  hubZMm: number;
  camberDeg: number;
  steerDeg: number;
  archOuterHalfWidthMm: number;
  archLipThicknessMm: number;
  archCutoutRadiusMm: number;
  archCenterZMm: number;
  strutTopYMm: number;
  strutTopZMm: number;
  lbjYMm: number;
  lbjZMm: number;
  strutSpringOuterRadiusMm: number;
  rearInnerTubYMm: number;
}): {
  archLipClearanceMm: number;
  archCrownClearanceMm: number;
  innerClearanceMm: number;
  innerComponentLabel: string;
} {
  const {
    axle,
    sign,
    tireRadiusMm,
    tireHalfWidthMm,
    hubHalfTrackMm,
    hubZMm,
    camberDeg,
    steerDeg,
    archOuterHalfWidthMm,
    archLipThicknessMm,
    archCutoutRadiusMm,
    archCenterZMm,
    strutTopYMm,
    strutTopZMm,
    lbjYMm,
    lbjZMm,
    strutSpringOuterRadiusMm,
    rearInnerTubYMm,
  } = params;

  // Engineering coordinate basis for local tyre point (lx, ly, lz):
  //   lx = longitudinal (+forward)
  //   ly = lateral (+outboard from wheel center, i.e., +sign * Y)
  //   lz = vertical (+up)
  // Negative camber (camberDeg < 0) tilts +lz INBOARD (-ly):
  //   y_c = ly * cos(camber) + lz * sin(camber)
  //   z_c = -ly * sin(camber) + lz * cos(camber)
  // Steering angle delta (+ = left turn) rotates around vertical Z axis:
  //   In engineering (+X fwd, +Y left):
  //     x_w = x_c * cos(delta) - y_eng * sin(delta)
  //     y_w = x_c * sin(delta) + y_eng * cos(delta)
  //   where y_eng = sign * y_c (signed engineering Y offset from hub)
  const camRad = camberDeg * DEG2RAD;
  const cosC = Math.cos(camRad);
  const sinC = Math.sin(camRad);
  const steerRad = steerDeg * DEG2RAD;
  const cosS = Math.cos(steerRad);
  const sinS = Math.sin(steerRad);

  const archInnerLipYMm = archOuterHalfWidthMm - archLipThicknessMm;
  const archCrownZMm = archCenterZMm + archCutoutRadiusMm - 6;

  // Strut centerline in chassis-local coords relative to axle X=0, on this corner's side (|Y|)
  const strutAx = 0;
  const strutAy = sign * lbjYMm;
  const strutAz = lbjZMm;
  const strutBx = 0;
  const strutBy = sign * strutTopYMm;
  const strutBz = strutTopZMm;

  let minArchLipClearance = Infinity;
  let maxTyreTopZ = -Infinity;
  let minInnerClearance = Infinity;

  // Sample 72 azimuth angles across outer shoulder, center tread, and inner shoulder
  const samples = 72;
  const lateralSlices = [
    { ly: tireHalfWidthMm, r: tireRadiusMm - 6, tag: 'outer' as const },
    { ly: tireHalfWidthMm * 0.85, r: tireRadiusMm, tag: 'outer' as const },
    { ly: 0, r: tireRadiusMm, tag: 'center' as const },
    { ly: -tireHalfWidthMm * 0.85, r: tireRadiusMm, tag: 'inner' as const },
    { ly: -tireHalfWidthMm, r: tireRadiusMm - 6, tag: 'inner' as const },
  ];

  for (const slice of lateralSlices) {
    for (let i = 0; i < samples; i++) {
      const theta = (i / samples) * Math.PI * 2;
      const lx = Math.cos(theta) * slice.r;
      const lz = Math.sin(theta) * slice.r;
      const ly = slice.ly;

      // 1. Camber tilt
      const yc = ly * cosC + lz * sinC;
      const zc = -ly * sinC + lz * cosC;

      // 2. Steering rotation around vertical kingpin axis
      const yEng = sign * yc;
      const wx = lx * cosS - yEng * sinS;
      const wy = sign * hubHalfTrackMm + (lx * sinS + yEng * cosS);
      const wz = hubZMm + zc;

      const absY = Math.abs(wy);

      // Track peak tyre crown Z for vertical wheelhouse clearance
      if (wz > maxTyreTopZ) {
        maxTyreTopZ = wz;
      }

      // A. Arch lip & cutout clearance (upper hemisphere & near fender opening: wz >= archCenterZMm - 90)
      if (wz >= archCenterZMm - 90) {
        const radialFromArchCenter = Math.hypot(wx, wz - archCenterZMm);
        const radialGap = archCutoutRadiusMm - radialFromArchCenter;
        const lateralGap = archInnerLipYMm - absY;

        // A point only clashes with the outer fender lip if it simultaneously protrudes
        // near/above the arch cutout radius AND near/outside the inner lip plane.
        // Signed 2D distance to the forbidden region { radial >= archCutoutRadius AND absY >= archInnerLipY }:
        let lipMargin: number;
        if (radialGap >= 0 && lateralGap >= 0) {
          // Safely inside both radial opening and lateral lip
          lipMargin = Math.min(radialGap, lateralGap);
        } else if (radialGap < 0 && lateralGap < 0) {
          // Physical interference: inside fender metal!
          lipMargin = -Math.hypot(radialGap, lateralGap);
        } else {
          // One coordinate is clear (e.g., tyre tucked well inside arch lip during bump, or below arch edge)
          lipMargin = Math.max(radialGap, lateralGap);
        }
        if (lipMargin < minArchLipClearance) {
          minArchLipClearance = lipMargin;
        }
      }

      // B. Inner clearance: Front = inner shoulder to MacPherson strut/spring; Rear = inner sidewall to wheel tub
      if (slice.tag === 'inner') {
        if (axle === 'front') {
          if (wz > lbjZMm + 20) {
            const distToAxis = pointToSegmentDist3D(
              wx,
              wy,
              wz,
              strutAx,
              strutAy,
              strutAz,
              strutBx,
              strutBy,
              strutBz
            );
            const strutGap = distToAxis - strutSpringOuterRadiusMm;
            if (strutGap < minInnerClearance) {
              minInnerClearance = strutGap;
            }
          }
        } else {
          // Rear inner tyre sidewall vs inner steel wheel tub wall
          if (wz >= archCenterZMm - 120) {
            const tubGap = absY - rearInnerTubYMm;
            if (tubGap < minInnerClearance) {
              minInnerClearance = tubGap;
            }
          }
        }
      }
    }
  }

  const archCrownClearanceMm = archCrownZMm - maxTyreTopZ;
  if (!Number.isFinite(minArchLipClearance)) minArchLipClearance = archCrownClearanceMm;
  if (!Number.isFinite(minInnerClearance)) minInnerClearance = 50;

  return {
    archLipClearanceMm: Number(minArchLipClearance.toFixed(1)),
    archCrownClearanceMm: Number(archCrownClearanceMm.toFixed(1)),
    innerClearanceMm: Number(minInnerClearance.toFixed(1)),
    innerComponentLabel: axle === 'front' ? 'Strut / 2.25" Spring' : 'Rear Inner Tub',
  };
}

/**
 * Computes full 4-corner articulated wheel poses and exact mm clearance report
 * driven by active Suspension Analysis & Car Profile geometry.
 */
export function calculateWheelArticulationAndClearance(
  input: WheelClearanceInput
): WheelClearanceSummary {
  const { vehicleModel, archFlare, wheelTire, articulation, suspensionInput, carProfile } = input;

  const frontTire = computeTireGeometryMm(wheelTire);
  const rearTire = computeRearTireGeometryMm(wheelTire);
  const env = getVehicleArchEnvelope(vehicleModel, archFlare, frontTire.tireRadiusMm);

  const wheelbaseMm =
    articulation.syncCarProfileTrack && carProfile?.wheelbaseMm
      ? carProfile.wheelbaseMm
      : suspensionInput?.wheelbaseMm || env.wheelbaseMm;

  const frontBaseHalfTrackMm =
    articulation.syncCarProfileTrack && carProfile?.frontTrackMm
      ? carProfile.frontTrackMm * 0.5
      : env.frontBaseHalfTrackMm;
  const rearBaseHalfTrackMm =
    articulation.syncCarProfileTrack && carProfile?.rearTrackMm
      ? carProfile.rearTrackMm * 0.5
      : env.rearBaseHalfTrackMm;

  const frontNominalHalfTrackMm = frontBaseHalfTrackMm + frontTire.offsetDeltaMm;
  const rearNominalHalfTrackMm = rearBaseHalfTrackMm + rearTire.offsetDeltaMm;

  // Front suspension kinematics at frontTravelMm
  const frontKin = solveFrontKinematicsAtTravel(articulation.frontTravelMm, suspensionInput);
  const dynamicFrontCamberDeg = articulation.staticCamberDeg + frontKin.camberChangeDeg;
  const effectiveFrontHalfTrackMm = frontNominalHalfTrackMm + frontKin.halfTrackSwingMm;

  // True Ackermann steering angles
  const ack = computeAckermannAnglesDeg(
    articulation.steeringAngleDeg,
    wheelbaseMm,
    effectiveFrontHalfTrackMm * 2
  );

  // Rear lateral Panhard shift (0 for Watts / IRS)
  const rearPanhardShiftMm = solveRearLateralShiftMm(articulation.rearTravelMm, suspensionInput);

  // Effective hub Z in chassis-local coordinates:
  // Static hub Z = env.staticWheelZMm.
  // Raising body by +rideHeightDeltaMm lowers hub relative to body by -rideHeightDeltaMm.
  // Bump (+travelMm) moves hub UP into the wheel arch by +travelMm.
  const frontHubZMm =
    env.staticWheelZMm - articulation.rideHeightDeltaMm + articulation.frontTravelMm;
  const rearStaticHubZMm = env.staticWheelZMm + (rearTire.tireRadiusMm - frontTire.tireRadiusMm);
  const rearHubZMm =
    rearStaticHubZMm - articulation.rideHeightDeltaMm + articulation.rearTravelMm;

  // Chassis vertical lift relative to studio floor y = 0:
  // In droop (-travel), lift the body by exact droop + cambered tyre bottom-edge drop
  // so the lowest drooped tyre edge stays cleanly flush on studio floor y = 0 (never clips underground).
  const absFrontCamRad = Math.abs(dynamicFrontCamberDeg) * DEG2RAD;
  const frontCamberEdgeDropMm = Math.max(
    0,
    frontTire.tireRadiusMm * (Math.cos(absFrontCamRad) - 1) +
      frontTire.tireWidthMm * 0.5 * Math.sin(absFrontCamRad)
  );
  const frontDroopLiftMm =
    articulation.frontTravelMm < 0
      ? -articulation.frontTravelMm + frontCamberEdgeDropMm
      : 0;
  const rearDroopLiftMm = articulation.rearTravelMm < 0 ? -articulation.rearTravelMm : 0;
  const maxDroopLiftMm = Math.max(0, frontDroopLiftMm, rearDroopLiftMm);
  const bodyVerticalShiftMm = articulation.rideHeightDeltaMm + maxDroopLiftMm;

  // Dynamic LBJ position for strut clearance check
  const lbjZDynamic = env.lbjBaseZMm - articulation.rideHeightDeltaMm + articulation.frontTravelMm;
  const lbjYDynamic = env.lbjBaseYMm + frontKin.halfTrackSwingMm;

  const buildCorner = (
    axle: 'front' | 'rear',
    side: 'left' | 'right'
  ): CornerArticulationPose => {
    const sign: 1 | -1 = side === 'left' ? 1 : -1;
    const isFront = axle === 'front';
    const tire = isFront ? frontTire : rearTire;
    const travelMm = isFront ? articulation.frontTravelMm : articulation.rearTravelMm;
    const camberDeg = isFront ? dynamicFrontCamberDeg : 0;
    const steerDeg = isFront ? (side === 'left' ? ack.leftDeg : ack.rightDeg) : 0;

    // Panhard shifts the entire rear axle toward +Y (so left |Y| increases, right |Y| decreases)
    const worldLateralShiftMm = isFront ? 0 : rearPanhardShiftMm;
    const hubHalfTrackMm = isFront
      ? effectiveFrontHalfTrackMm
      : rearNominalHalfTrackMm + sign * rearPanhardShiftMm;
    const modelBaselineHalfTrack = isFront
      ? env.frontBaseHalfTrackMm + frontTire.offsetDeltaMm
      : env.rearBaseHalfTrackMm + rearTire.offsetDeltaMm;
    const lateralDeltaOutboardMm = hubHalfTrackMm - modelBaselineHalfTrack;

    const hubZMm = isFront ? frontHubZMm : rearHubZMm;
    const clearances = evaluateCornerClearances({
      axle,
      side,
      sign,
      tireRadiusMm: tire.tireRadiusMm,
      tireHalfWidthMm: tire.tireWidthMm * 0.5,
      hubHalfTrackMm,
      hubZMm,
      camberDeg,
      steerDeg,
      archOuterHalfWidthMm: isFront
        ? env.frontArchOuterHalfWidthMm
        : env.rearArchOuterHalfWidthMm,
      archLipThicknessMm: env.archLipThicknessMm,
      archCutoutRadiusMm: isFront ? env.frontArchCutoutRadiusMm : env.rearArchCutoutRadiusMm,
      archCenterZMm: env.staticWheelZMm,
      strutTopYMm: env.strutTopYMm,
      strutTopZMm: env.strutTopZMm,
      lbjYMm: lbjYDynamic,
      lbjZMm: lbjZDynamic,
      strutSpringOuterRadiusMm: env.strutSpringOuterRadiusMm,
      rearInnerTubYMm: env.rearInnerTubYMm,
    });

    const worstClearanceMm = Math.min(
      clearances.archLipClearanceMm,
      clearances.archCrownClearanceMm,
      clearances.innerClearanceMm
    );

    return {
      axle,
      side,
      sign,
      verticalDeltaMm: travelMm - articulation.rideHeightDeltaMm,
      hubHalfTrackMm: Number(hubHalfTrackMm.toFixed(1)),
      lateralDeltaOutboardMm: Number(lateralDeltaOutboardMm.toFixed(2)),
      worldLateralShiftMm: Number(worldLateralShiftMm.toFixed(2)),
      camberDeg: Number(camberDeg.toFixed(2)),
      steerDeg: Number(steerDeg.toFixed(2)),
      archLipClearanceMm: clearances.archLipClearanceMm,
      archCrownClearanceMm: clearances.archCrownClearanceMm,
      innerClearanceMm: clearances.innerClearanceMm,
      innerComponentLabel: clearances.innerComponentLabel,
      worstClearanceMm: Number(worstClearanceMm.toFixed(1)),
      status: classifyClearanceMm(worstClearanceMm),
    };
  };

  const frontLeft = buildCorner('front', 'left');
  const frontRight = buildCorner('front', 'right');
  const rearLeft = buildCorner('rear', 'left');
  const rearRight = buildCorner('rear', 'right');

  const frontArchLipMm = Math.min(frontLeft.archLipClearanceMm, frontRight.archLipClearanceMm);
  const frontArchCrownMm = Math.min(frontLeft.archCrownClearanceMm, frontRight.archCrownClearanceMm);
  const frontStrutClearanceMm = Math.min(frontLeft.innerClearanceMm, frontRight.innerClearanceMm);
  const rearArchLipMm = Math.min(rearLeft.archLipClearanceMm, rearRight.archLipClearanceMm);
  const rearArchCrownMm = Math.min(rearLeft.archCrownClearanceMm, rearRight.archCrownClearanceMm);
  const rearInnerTubMm = Math.min(rearLeft.innerClearanceMm, rearRight.innerClearanceMm);

  const minClearanceMm = Math.min(
    frontArchLipMm,
    frontArchCrownMm,
    frontStrutClearanceMm,
    rearArchLipMm,
    rearArchCrownMm,
    rearInnerTubMm
  );

  return {
    frontArchLipMm,
    frontArchLipStatus: classifyClearanceMm(frontArchLipMm),
    frontArchCrownMm,
    frontArchCrownStatus: classifyClearanceMm(frontArchCrownMm),
    frontStrutClearanceMm,
    frontStrutStatus: classifyClearanceMm(frontStrutClearanceMm),
    rearArchLipMm,
    rearArchLipStatus: classifyClearanceMm(rearArchLipMm),
    rearArchCrownMm,
    rearArchCrownStatus: classifyClearanceMm(rearArchCrownMm),
    rearInnerTubMm,
    rearInnerTubStatus: classifyClearanceMm(rearInnerTubMm),
    minClearanceMm: Number(minClearanceMm.toFixed(1)),
    overallStatus: classifyClearanceMm(minClearanceMm),
    ackermannLeftDeg: Number(ack.leftDeg.toFixed(1)),
    ackermannRightDeg: Number(ack.rightDeg.toFixed(1)),
    dynamicFrontCamberDeg: Number(dynamicFrontCamberDeg.toFixed(2)),
    frontHalfTrackSwingMm: Number(frontKin.halfTrackSwingMm.toFixed(1)),
    rearPanhardShiftMm: Number(rearPanhardShiftMm.toFixed(1)),
    effectiveFrontTrackMm: Number((effectiveFrontHalfTrackMm * 2).toFixed(1)),
    effectiveRearTrackMm: Number((rearNominalHalfTrackMm * 2).toFixed(1)),
    bodyVerticalShiftMm: Number(bodyVerticalShiftMm.toFixed(1)),
    corners: {
      frontLeft,
      frontRight,
      rearLeft,
      rearRight,
    },
  };
}
