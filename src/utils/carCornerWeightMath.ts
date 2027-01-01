export interface CornerWeightInput {
  vehicleMassKg: number;
  staticFrontPct: number;
  wheelbaseMm: number;
  frontTrackMm: number;
  rearTrackMm: number;
  cornerWeightMode?: 'theoretical' | 'measured';
  cornerFlKg?: number;
  cornerFrKg?: number;
  cornerRlKg?: number;
  cornerRrKg?: number;
  targetCrossWeightPct?: number;
}

export interface CornerWeightsKg {
  flKg: number;
  frKg: number;
  rlKg: number;
  rrKg: number;
  isMeasured: boolean;
}

export interface CarCornerWeightAnalysis {
  isMeasured: boolean;
  flKg: number;
  frKg: number;
  rlKg: number;
  rrKg: number;
  flPct: number;
  frPct: number;
  rlPct: number;
  rrPct: number;
  totalMassKg: number;
  frontAxleKg: number;
  rearAxleKg: number;
  frontPct: number;
  rearPct: number;
  leftSideKg: number;
  rightSideKg: number;
  leftPct: number;
  rightPct: number;
  /** Left minus Right mass (kg). Positive = Left-heavy, Negative = Right-heavy. */
  sideDeltaKg: number;
  /** Left% minus Right% (= 2 * (leftPct - 50)). Positive = Left-heavy. */
  sideDeltaPct: number;
  heavierSide: 'balanced' | 'left' | 'right';
  /** Exact lateral mass shift (kg) required from heavier side to lighter side to reach 50/50 L/R. */
  lateralBallastToCenterKg: number;
  /** Front axle Left vs Right breakdown */
  frontLeftPctOfAxle: number;
  frontRightPctOfAxle: number;
  frontSideDeltaKg: number;
  /** Rear axle Left vs Right breakdown */
  rearLeftPctOfAxle: number;
  rearRightPctOfAxle: number;
  rearSideDeltaKg: number;
  /** Diagonal / cross-weight totals & percentages */
  diagFlRrKg: number;
  diagFrRlKg: number;
  crossWeightFlRrPct: number;
  crossWeightFrRlPct: number;
  targetCrossWeightPct: number;
  /** (FL + RR) - totalMass * (targetCrossWeightPct / 100). Positive = FL+RR heavy. */
  wedgeKg: number;
  crossErrorPct: number;
  balanceQuality: 'excellent' | 'good' | 'needs-adjust';
  /** Exact 2D horizontal CG coordinates relative to front axle & vehicle centerline */
  cgFromFrontAxleMm: number;
  cgFromRearAxleMm: number;
  /** Positive = Left of centerline, Negative = Right of centerline (exact unequal F/R track moment balance) */
  cgLateralOffsetMm: number;
  /**
   * Unique exact zero-wedge corner weights achievable by spring perch height adjustments alone
   * (preserving exact fixed F, R, L, R axle/side totals and meeting targetCrossWeightPct exactly).
   */
  targetZeroWedge: {
    flKg: number;
    frKg: number;
    rlKg: number;
    rrKg: number;
    /** Exact delta (target - current) per corner in kg (+ = add load / raise perch, - = reduce load / lower perch) */
    deltaFlKg: number;
    deltaFrKg: number;
    deltaRlKg: number;
    deltaRrKg: number;
    /** False if fixed side/axle totals make non-negative corners impossible at the chosen target cross %. */
    feasible: boolean;
  };
  /** Ideal symmetric weights (50/50 L/R on both axles, keeping current F/R split). Requires lateral ballast shift. */
  idealSymmetric: {
    flKg: number;
    frKg: number;
    rlKg: number;
    rrKg: number;
  };
}

/**
 * Resolves active FL/FR/RL/RR corner weights from a CarProfile-like object.
 * - In `'measured'` mode, uses the entered positive corner scale weights.
 * - Otherwise derives an exact 50/50 side-to-side split from `vehicleMassKg` and `staticFrontPct`.
 */
export function resolveCarCornerWeights(car: CornerWeightInput): CornerWeightsKg {
  const hasValidMeasured =
    car.cornerWeightMode === 'measured' &&
    typeof car.cornerFlKg === 'number' &&
    typeof car.cornerFrKg === 'number' &&
    typeof car.cornerRlKg === 'number' &&
    typeof car.cornerRrKg === 'number' &&
    Number.isFinite(car.cornerFlKg) &&
    Number.isFinite(car.cornerFrKg) &&
    Number.isFinite(car.cornerRlKg) &&
    Number.isFinite(car.cornerRrKg) &&
    car.cornerFlKg > 0 &&
    car.cornerFrKg > 0 &&
    car.cornerRlKg > 0 &&
    car.cornerRrKg > 0;

  if (hasValidMeasured) {
    return {
      flKg: car.cornerFlKg!,
      frKg: car.cornerFrKg!,
      rlKg: car.cornerRlKg!,
      rrKg: car.cornerRrKg!,
      isMeasured: true,
    };
  }

  const totalMass = Math.max(100, Number.isFinite(car.vehicleMassKg) ? car.vehicleMassKg : 940);
  const fFrac = Math.max(0.1, Math.min(0.9, (Number.isFinite(car.staticFrontPct) ? car.staticFrontPct : 52) / 100));
  const frontAxle = totalMass * fFrac;
  const rearAxle = totalMass - frontAxle;
  return {
    flKg: frontAxle / 2,
    frKg: frontAxle / 2,
    rlKg: rearAxle / 2,
    rrKg: rearAxle / 2,
    isMeasured: false,
  };
}

/**
 * Exact static equilibrium corner weight, side-to-side distribution, cross-weight,
 * 2D horizontal CG coordinate, and zero-wedge perch target analysis.
 *
 * Unequal-track lateral CG moment balance about the vehicle centerline:
 *   y_CG = ( (T_F / 2) * (W_FL - W_FR) + (T_R / 2) * (W_RL - W_RR) ) / W_T
 *
 * Exact unique zero-wedge solution for fixed (W_F, W_R, W_L, W_Right) and target cross fraction c:
 *   W_FL* + W_FR* = W_F
 *   W_FL* + W_RL* = W_L
 *   W_RL* + W_RR* = W_R
 *   W_FL* + W_RR* = c * W_T
 *   => W_FL* = (c * W_T + W_L - W_R) / 2
 */
export function analyzeCarCornerWeights(car: CornerWeightInput): CarCornerWeightAnalysis {
  const resolved = resolveCarCornerWeights(car);
  const fl = resolved.flKg;
  const fr = resolved.frKg;
  const rl = resolved.rlKg;
  const rr = resolved.rrKg;

  const totalMassKg = fl + fr + rl + rr;
  const invTotal = totalMassKg > 0 ? 1 / totalMassKg : 0;

  const frontAxleKg = fl + fr;
  const rearAxleKg = rl + rr;
  const leftSideKg = fl + rl;
  const rightSideKg = fr + rr;

  const flPct = fl * invTotal * 100;
  const frPct = fr * invTotal * 100;
  const rlPct = rl * invTotal * 100;
  const rrPct = rr * invTotal * 100;

  const frontPct = frontAxleKg * invTotal * 100;
  const rearPct = 100 - frontPct;
  const leftPct = leftSideKg * invTotal * 100;
  const rightPct = 100 - leftPct;

  const sideDeltaKg = leftSideKg - rightSideKg;
  const sideDeltaPct = leftPct - rightPct;
  const heavierSide: 'balanced' | 'left' | 'right' =
    Math.abs(sideDeltaKg) < 0.05 ? 'balanced' : sideDeltaKg > 0 ? 'left' : 'right';
  const lateralBallastToCenterKg = Math.abs(sideDeltaKg) / 2;

  const frontLeftPctOfAxle = frontAxleKg > 0 ? (fl / frontAxleKg) * 100 : 50;
  const frontRightPctOfAxle = 100 - frontLeftPctOfAxle;
  const frontSideDeltaKg = fl - fr;

  const rearLeftPctOfAxle = rearAxleKg > 0 ? (rl / rearAxleKg) * 100 : 50;
  const rearRightPctOfAxle = 100 - rearLeftPctOfAxle;
  const rearSideDeltaKg = rl - rr;

  const diagFlRrKg = fl + rr;
  const diagFrRlKg = fr + rl;
  const crossWeightFlRrPct = diagFlRrKg * invTotal * 100;
  const crossWeightFrRlPct = 100 - crossWeightFlRrPct;

  const targetCrossWeightPct = Math.max(
    40,
    Math.min(60, Number.isFinite(car.targetCrossWeightPct) ? car.targetCrossWeightPct! : 50.0)
  );
  const c = targetCrossWeightPct / 100;
  const wedgeKg = diagFlRrKg - totalMassKg * c;
  const crossErrorPct = crossWeightFlRrPct - targetCrossWeightPct;

  // Thresholds match existing calculateCornerWeightSetup in tracksideSetupMath.ts
  const balanceQuality: 'excellent' | 'good' | 'needs-adjust' =
    Math.abs(crossErrorPct) <= 0.3
      ? 'excellent'
      : Math.abs(crossErrorPct) <= 1.2
      ? 'good'
      : 'needs-adjust';

  const wb = Math.max(1, Number.isFinite(car.wheelbaseMm) ? car.wheelbaseMm : 2408);
  const tf = Math.max(1, Number.isFinite(car.frontTrackMm) ? car.frontTrackMm : 1400);
  const tr = Math.max(1, Number.isFinite(car.rearTrackMm) ? car.rearTrackMm : 1390);

  const cgFromFrontAxleMm = wb * (rearAxleKg * invTotal);
  const cgFromRearAxleMm = wb - cgFromFrontAxleMm;
  const cgLateralOffsetMm = ((tf * 0.5) * (fl - fr) + (tr * 0.5) * (rl - rr)) * invTotal;

  // Exact unique zero-wedge solution for fixed (W_F, W_R, W_L, W_Right)
  const targetFl = (c * totalMassKg + leftSideKg - rearAxleKg) / 2;
  const targetFr = frontAxleKg - targetFl;
  const targetRl = leftSideKg - targetFl;
  const targetRr = rearAxleKg - targetRl;
  const feasible = targetFl >= 0 && targetFr >= 0 && targetRl >= 0 && targetRr >= 0;

  return {
    isMeasured: resolved.isMeasured,
    flKg: Number(fl.toFixed(1)),
    frKg: Number(fr.toFixed(1)),
    rlKg: Number(rl.toFixed(1)),
    rrKg: Number(rr.toFixed(1)),
    flPct: Number(flPct.toFixed(2)),
    frPct: Number(frPct.toFixed(2)),
    rlPct: Number(rlPct.toFixed(2)),
    rrPct: Number(rrPct.toFixed(2)),
    totalMassKg: Number(totalMassKg.toFixed(1)),
    frontAxleKg: Number(frontAxleKg.toFixed(1)),
    rearAxleKg: Number(rearAxleKg.toFixed(1)),
    frontPct: Number(frontPct.toFixed(2)),
    rearPct: Number(rearPct.toFixed(2)),
    leftSideKg: Number(leftSideKg.toFixed(1)),
    rightSideKg: Number(rightSideKg.toFixed(1)),
    leftPct: Number(leftPct.toFixed(2)),
    rightPct: Number(rightPct.toFixed(2)),
    sideDeltaKg: Number(sideDeltaKg.toFixed(1)),
    sideDeltaPct: Number(sideDeltaPct.toFixed(2)),
    heavierSide,
    lateralBallastToCenterKg: Number(lateralBallastToCenterKg.toFixed(1)),
    frontLeftPctOfAxle: Number(frontLeftPctOfAxle.toFixed(2)),
    frontRightPctOfAxle: Number(frontRightPctOfAxle.toFixed(2)),
    frontSideDeltaKg: Number(frontSideDeltaKg.toFixed(1)),
    rearLeftPctOfAxle: Number(rearLeftPctOfAxle.toFixed(2)),
    rearRightPctOfAxle: Number(rearRightPctOfAxle.toFixed(2)),
    rearSideDeltaKg: Number(rearSideDeltaKg.toFixed(1)),
    diagFlRrKg: Number(diagFlRrKg.toFixed(1)),
    diagFrRlKg: Number(diagFrRlKg.toFixed(1)),
    crossWeightFlRrPct: Number(crossWeightFlRrPct.toFixed(2)),
    crossWeightFrRlPct: Number(crossWeightFrRlPct.toFixed(2)),
    targetCrossWeightPct: Number(targetCrossWeightPct.toFixed(2)),
    wedgeKg: Number(wedgeKg.toFixed(1)),
    crossErrorPct: Number(crossErrorPct.toFixed(2)),
    balanceQuality,
    cgFromFrontAxleMm: Number(cgFromFrontAxleMm.toFixed(1)),
    cgFromRearAxleMm: Number(cgFromRearAxleMm.toFixed(1)),
    cgLateralOffsetMm: Number(cgLateralOffsetMm.toFixed(1)),
    targetZeroWedge: {
      flKg: Number(targetFl.toFixed(1)),
      frKg: Number(targetFr.toFixed(1)),
      rlKg: Number(targetRl.toFixed(1)),
      rrKg: Number(targetRr.toFixed(1)),
      deltaFlKg: Number((targetFl - fl).toFixed(1)),
      deltaFrKg: Number((targetFr - fr).toFixed(1)),
      deltaRlKg: Number((targetRl - rl).toFixed(1)),
      deltaRrKg: Number((targetRr - rr).toFixed(1)),
      feasible,
    },
    idealSymmetric: {
      flKg: Number((frontAxleKg / 2).toFixed(1)),
      frKg: Number((frontAxleKg / 2).toFixed(1)),
      rlKg: Number((rearAxleKg / 2).toFixed(1)),
      rrKg: Number((rearAxleKg / 2).toFixed(1)),
    },
  };
}
