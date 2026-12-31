import type { EscortIrsSpec } from '../types/engineering';

/**
 * Verified published specifications from retropower.co.uk / mk1escort.org / burtonpower.com
 * for the Retropower Gordon Murray Mk1 Escort Chapman-strut IRS build.
 * Exact Retropower CAD pivot coordinates, driveshaft length, custom disc OD, and strut
 * inclination are NOT publicly published; all packaging defaults below are user-editable.
 */
export const RETROPOWER_IRS_VERIFIED_FACTS = {
  diffModel: 'Ford Sierra 7-inch differential (Quaife ATB)',
  diffCrownWheelMm: 178, // Exact 7" crown wheel diameter
  diffCasingEarWidthMm: 182, // Midpoint of published ~180–185 mm casing ear width
  uprightDonor: 'Land Rover Freelander rear uprights & bearings',
  hubDonor: 'Ford Mondeo Mk1 rear hubs (machined/sleeved to Freelander bore)',
  cvJointDonor: 'Ford Focus RS Mk1 CV joints (custom-length driveshafts)',
  damperDonor: 'Nitron 3-way adjustable coilover Chapman struts',
  caliperDonor: 'Ford Sierra rear calipers (integrated cable handbrake) + custom smaller discs',
} as const;

/**
 * Clearly flagged conceptual packaging defaults (NOT published Retropower CAD coordinates).
 * Sized to clear the 182 mm Sierra 7" diff casing and fit inside 13" steel wheels.
 */
export const DEFAULT_ESCORT_IRS_SPEC: EscortIrsSpec = {
  inboardPivotHalfWidthMm: 205,
  lowerPivotOffsetZMm: -78,
  strutInclinationDeg: 9,
  rearDiscOdMm: 240,
  diffFlangeWidthMm: 310,
  staticCamberDeg: -1.0,
};

export const ESCORT_IRS_LIMITS = {
  inboardPivotHalfWidthMm: { min: 140, max: 320, step: 5 },
  lowerPivotOffsetZMm: { min: -130, max: -30, step: 2 },
  strutInclinationDeg: { min: 3, max: 18, step: 0.5 },
  rearDiscOdMm: { min: 210, max: 280, step: 2 },
  diffFlangeWidthMm: { min: 250, max: 380, step: 5 },
  staticCamberDeg: { min: -4.0, max: 0.5, step: 0.25 },
} as const;

export function normalizeEscortIrsSpec(raw?: Partial<EscortIrsSpec>): EscortIrsSpec {
  const clamp = (v: number | undefined, fallback: number, min: number, max: number): number => {
    const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback;
    return Math.max(min, Math.min(max, n));
  };
  return {
    inboardPivotHalfWidthMm: clamp(
      raw?.inboardPivotHalfWidthMm,
      DEFAULT_ESCORT_IRS_SPEC.inboardPivotHalfWidthMm,
      ESCORT_IRS_LIMITS.inboardPivotHalfWidthMm.min,
      ESCORT_IRS_LIMITS.inboardPivotHalfWidthMm.max
    ),
    lowerPivotOffsetZMm: clamp(
      raw?.lowerPivotOffsetZMm,
      DEFAULT_ESCORT_IRS_SPEC.lowerPivotOffsetZMm,
      ESCORT_IRS_LIMITS.lowerPivotOffsetZMm.min,
      ESCORT_IRS_LIMITS.lowerPivotOffsetZMm.max
    ),
    strutInclinationDeg: clamp(
      raw?.strutInclinationDeg,
      DEFAULT_ESCORT_IRS_SPEC.strutInclinationDeg,
      ESCORT_IRS_LIMITS.strutInclinationDeg.min,
      ESCORT_IRS_LIMITS.strutInclinationDeg.max
    ),
    rearDiscOdMm: clamp(
      raw?.rearDiscOdMm,
      DEFAULT_ESCORT_IRS_SPEC.rearDiscOdMm,
      ESCORT_IRS_LIMITS.rearDiscOdMm.min,
      ESCORT_IRS_LIMITS.rearDiscOdMm.max
    ),
    diffFlangeWidthMm: clamp(
      raw?.diffFlangeWidthMm,
      DEFAULT_ESCORT_IRS_SPEC.diffFlangeWidthMm,
      ESCORT_IRS_LIMITS.diffFlangeWidthMm.min,
      ESCORT_IRS_LIMITS.diffFlangeWidthMm.max
    ),
    staticCamberDeg: clamp(
      raw?.staticCamberDeg,
      DEFAULT_ESCORT_IRS_SPEC.staticCamberDeg,
      ESCORT_IRS_LIMITS.staticCamberDeg.min,
      ESCORT_IRS_LIMITS.staticCamberDeg.max
    ),
  };
}

export interface EscortIrsDerivedGeometry {
  spec: EscortIrsSpec;
  wheelHalfTrackMm: number;
  /** Inboard CV center half-width from CL (half of Sierra 7" flange-to-flange width). */
  innerCvHalfYMm: number;
  /** Outer CV center half-width inset 62 mm from wheel CL inside Freelander upright/bearing. */
  outerCvHalfYMm: number;
  /** Lower spherical joint half-width inset 74 mm from wheel CL (clears disc & 13" barrel). */
  lowerBallJointHalfYMm: number;
  /** Exact derived CV-to-CV driveshaft length per side (mm). */
  halfshaftLengthMm: number;
  /** Exact derived lower A-frame wishbone pivot-to-pivot span (mm). */
  wishboneLengthMm: number;
  /** Upper Chapman strut turret mount height above axle CL (mm). */
  turretTopOffsetZMm: number;
  /** Derived strut top-mount half-width from CL based on strut inclination angle (mm). */
  strutTopHalfYMm: number;
  /** Derived exact Chapman strut eye-to-eye length (mm). */
  strutEyeToEyeMm: number;
  /** Minimum inner barrel radius required for custom disc + Sierra caliper (~24 mm bridge allowance). */
  minWheelInnerRadiusMm: number;
  /** True when the chosen rear disc + caliper clears a typical 13" wheel inner barrel (~149 mm inner R). */
  clears13InchWheel: boolean;
}

/**
 * Computes exact derived geometric lengths and clearances for the parametric Chapman-strut IRS
 * relative to the active vehicle rear wheel centerline half-track.
 */
export function computeEscortIrsGeometry(
  rawSpec: Partial<EscortIrsSpec> | undefined,
  wheelHalfTrackMm: number
): EscortIrsDerivedGeometry {
  const spec = normalizeEscortIrsSpec(rawSpec);
  const innerCvHalfYMm = spec.diffFlangeWidthMm * 0.5;
  const outerCvHalfYMm = Math.max(innerCvHalfYMm + 120, wheelHalfTrackMm - 62);
  const lowerBallJointHalfYMm = Math.max(spec.inboardPivotHalfWidthMm + 140, wheelHalfTrackMm - 74);

  const halfshaftLengthMm = Number((outerCvHalfYMm - innerCvHalfYMm).toFixed(1));
  const wishboneLengthMm = Number((lowerBallJointHalfYMm - spec.inboardPivotHalfWidthMm).toFixed(1));

  // Chapman strut connects Freelander upright upper clamp (35 mm above wheel CL, inset 80 mm)
  // straight up along strutInclinationDeg to the rear turret top plate (~437 mm above axle CL).
  const strutBotOffsetZ = 35;
  const strutBotHalfY = Math.max(spec.inboardPivotHalfWidthMm + 120, wheelHalfTrackMm - 80);
  const turretTopOffsetZMm = 437;
  const strutRiseZ = turretTopOffsetZMm - strutBotOffsetZ;
  const inclRad = (spec.strutInclinationDeg * Math.PI) / 180;
  const strutInboardShiftY = strutRiseZ * Math.tan(inclRad);
  const strutTopHalfYMm = Number((strutBotHalfY - strutInboardShiftY).toFixed(1));
  const strutEyeToEyeMm = Number(
    Math.hypot(strutRiseZ, strutInboardShiftY).toFixed(1)
  );

  // Typical Sierra rear sliding caliper bridge protrudes ~24 mm radially past disc OD
  const minWheelInnerRadiusMm = Number((spec.rearDiscOdMm * 0.5 + 24).toFixed(1));
  const clears13InchWheel = minWheelInnerRadiusMm <= 149; // ~298 mm ID steel wheel barrel

  return {
    spec,
    wheelHalfTrackMm,
    innerCvHalfYMm,
    outerCvHalfYMm,
    lowerBallJointHalfYMm,
    halfshaftLengthMm,
    wishboneLengthMm,
    turretTopOffsetZMm,
    strutTopHalfYMm,
    strutEyeToEyeMm,
    minWheelInnerRadiusMm,
    clears13InchWheel,
  };
}
