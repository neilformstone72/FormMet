import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { UnitSystem } from '../types/engineering';
import { CarProfile } from './carProfileStorage';

// ============================================================================
// 1. TRACKSIDE CORNER-WEIGHT & ALIGNMENT SETUP SHEET
// ============================================================================

export interface CornerWeightSetupInput {
  sessionName: string;
  circuitOrEvent: string;
  trackTempC: number;
  flKg: number;
  frKg: number;
  rlKg: number;
  rrKg: number;
  driverIncludedKg: number;
  fuelLitres: number;
  perchThreadPitchMm: number; // e.g. 1.5 or 2.0 mm per turn
  frontSpringNmm: number;
  rearSpringNmm: number;
  frontMotionRatio: number; // e.g. 0.85
  rearMotionRatio: number; // e.g. 0.90
  frontRideHeightMm: number;
  rearRideHeightMm: number;
  frontCamberDeg: number;
  rearCamberDeg: number;
  frontToeMm: number; // total toe (+ = toe-in, - = toe-out)
  rearToeMm: number;
  casterDeg: number;
  frontArbSetting: string;
  rearArbSetting: string;
  targetCrossWeightPct?: number;
  notes: string;
}

export interface CornerWeightSetupResult {
  totalMassKg: number;
  frontAxleKg: number;
  rearAxleKg: number;
  leftSideKg: number;
  rightSideKg: number;
  frontPct: number;
  rearPct: number;
  leftPct: number;
  rightPct: number;
  diagFlRrKg: number;
  diagFrRlKg: number;
  crossWeightPct: number;
  wedgeKg: number; // diagFlRrKg - target50
  frontWheelRateNmm: number;
  rearWheelRateNmm: number;
  perchTurnsToBalance: {
    fl: number; // + turns = raise/tighten spring seat (increases corner load)
    fr: number;
    rl: number;
    rr: number;
  };
  balanceQuality: 'excellent' | 'good' | 'needs-adjust';
}

export interface SetupSessionRecord {
  id: string;
  carId: string;
  savedAt: string;
  input: CornerWeightSetupInput;
  crossWeightPct: number;
  totalMassKg: number;
}

export function createDefaultSetupForCar(car?: CarProfile): CornerWeightSetupInput {
  const mass = car?.vehicleMassKg ?? 940;
  const fPct = (car?.staticFrontPct ?? 53) / 100;
  const fAxle = Math.round(mass * fPct);
  const rAxle = Math.max(100, Math.round(mass - fAxle));
  const fl = Math.round(fAxle * 0.51);
  const fr = fAxle - fl;
  const rl = Math.round(rAxle * 0.49);
  const rr = rAxle - rl;
  return {
    sessionName: 'Baseline Dry Setup',
    circuitOrEvent: 'Workshop Scales',
    trackTempC: 22,
    flKg: fl,
    frKg: fr,
    rlKg: rl,
    rrKg: rr,
    driverIncludedKg: 75,
    fuelLitres: 20,
    perchThreadPitchMm: 1.5,
    frontSpringNmm: 85,
    rearSpringNmm: 65,
    frontMotionRatio: 0.86,
    rearMotionRatio: 0.92,
    frontRideHeightMm: 118,
    rearRideHeightMm: 128,
    frontCamberDeg: -2.8,
    rearCamberDeg: -1.6,
    frontToeMm: -1.5,
    rearToeMm: 2.0,
    casterDeg: 5.5,
    frontArbSetting: 'Hole 2 / 4 (Med)',
    rearArbSetting: 'Hole 1 / 3 (Soft)',
    targetCrossWeightPct: 50.0,
    notes: 'Disconnect ARB droplinks before scaling; bounce chassis and settle rolling plates.',
  };
}

export function calculateCornerWeightSetup(
  input: CornerWeightSetupInput
): CornerWeightSetupResult {
  const fl = Math.max(10, input.flKg || 0);
  const fr = Math.max(10, input.frKg || 0);
  const rl = Math.max(10, input.rlKg || 0);
  const rr = Math.max(10, input.rrKg || 0);

  const totalMassKg = fl + fr + rl + rr;
  const frontAxleKg = fl + fr;
  const rearAxleKg = rl + rr;
  const leftSideKg = fl + rl;
  const rightSideKg = fr + rr;

  const frontPct = totalMassKg > 0 ? (frontAxleKg / totalMassKg) * 100 : 50;
  const rearPct = 100 - frontPct;
  const leftPct = totalMassKg > 0 ? (leftSideKg / totalMassKg) * 100 : 50;
  const rightPct = 100 - leftPct;

  const diagFlRrKg = fl + rr;
  const diagFrRlKg = fr + rl;
  const crossWeightPct = totalMassKg > 0 ? (diagFlRrKg / totalMassKg) * 100 : 50;
  const targetCross = Math.max(40, Math.min(60, input.targetCrossWeightPct ?? 50.0));
  const wedgeKg = diagFlRrKg - totalMassKg * (targetCross / 100);

  const frontMr = Math.max(0.3, Math.min(1.2, input.frontMotionRatio || 0.86));
  const rearMr = Math.max(0.3, Math.min(1.2, input.rearMotionRatio || 0.92));
  const frontWheelRateNmm = Math.max(5, (input.frontSpringNmm || 80) * frontMr * frontMr);
  const rearWheelRateNmm = Math.max(5, (input.rearSpringNmm || 60) * rearMr * rearMr);

  // Diagonal stiffness series equation: kDiagEff = 1 / (2/K_f + 2/K_r).
  // Symmetric 4-corner equal adjustment (±delta_w per corner) induces 4*delta_w total warp,
  // shifting each corner by ΔF_corner = 4 * kDiagEff * delta_w, so Δ(FL+RR) = 8 * kDiagEff * delta_w.
  const invSum =
    1 / frontWheelRateNmm + 1 / frontWheelRateNmm + 1 / rearWheelRateNmm + 1 / rearWheelRateNmm;
  const kDiagEffNmm = 1 / invSum; // N/mm single-corner stiffness across chassis diagonal
  const wedgeForceN = Math.abs(wedgeKg) * 9.81;
  const wheelHeightDeltaMm = wedgeForceN / Math.max(1, 8 * kDiagEffNmm);
  const pitch = Math.max(0.5, input.perchThreadPitchMm || 1.5);

  // If diagFlRrKg > target (wedgeKg > 0): lower FL & RR (negative turns) and raise FR & RL (positive turns).
  // Since MR = spring_travel / wheel_travel, spring perch travel = MR * wheelHeightDeltaMm.
  const sign = wedgeKg > 0 ? -1 : 1;
  const frontTurns = (wheelHeightDeltaMm * frontMr) / pitch;
  const rearTurns = (wheelHeightDeltaMm * rearMr) / pitch;

  const balanceQuality =
    Math.abs(crossWeightPct - targetCross) <= 0.3
      ? 'excellent'
      : Math.abs(crossWeightPct - targetCross) <= 1.2
      ? 'good'
      : 'needs-adjust';

  return {
    totalMassKg: Number(totalMassKg.toFixed(1)),
    frontAxleKg: Number(frontAxleKg.toFixed(1)),
    rearAxleKg: Number(rearAxleKg.toFixed(1)),
    leftSideKg: Number(leftSideKg.toFixed(1)),
    rightSideKg: Number(rightSideKg.toFixed(1)),
    frontPct: Number(frontPct.toFixed(1)),
    rearPct: Number(rearPct.toFixed(1)),
    leftPct: Number(leftPct.toFixed(1)),
    rightPct: Number(rightPct.toFixed(1)),
    diagFlRrKg: Number(diagFlRrKg.toFixed(1)),
    diagFrRlKg: Number(diagFrRlKg.toFixed(1)),
    crossWeightPct: Number(crossWeightPct.toFixed(2)),
    wedgeKg: Number(wedgeKg.toFixed(1)),
    frontWheelRateNmm: Number(frontWheelRateNmm.toFixed(1)),
    rearWheelRateNmm: Number(rearWheelRateNmm.toFixed(1)),
    perchTurnsToBalance: {
      fl: Number((sign * frontTurns).toFixed(2)),
      fr: Number((-sign * frontTurns).toFixed(2)),
      rl: Number((-sign * rearTurns).toFixed(2)),
      rr: Number((sign * rearTurns).toFixed(2)),
    },
    balanceQuality,
  };
}

const SETUP_STORE_KEY = 'formmet.tracksideSetupLogs.v1';

export function loadSetupLogsForCar(carId: string): SetupSessionRecord[] {
  try {
    const raw = window.localStorage.getItem(SETUP_STORE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((r: SetupSessionRecord) => r.carId === carId);
  } catch {
    return [];
  }
}

export function saveSetupLogRecord(rec: SetupSessionRecord): void {
  try {
    const raw = window.localStorage.getItem(SETUP_STORE_KEY);
    const parsed: SetupSessionRecord[] = raw ? JSON.parse(raw) : [];
    const next = [rec, ...(Array.isArray(parsed) ? parsed : [])].slice(0, 60);
    window.localStorage.setItem(SETUP_STORE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

export function deleteSetupLogRecord(recId: string): void {
  try {
    const raw = window.localStorage.getItem(SETUP_STORE_KEY);
    const parsed: SetupSessionRecord[] = raw ? JSON.parse(raw) : [];
    const next = (Array.isArray(parsed) ? parsed : []).filter((r) => r.id !== recId);
    window.localStorage.setItem(SETUP_STORE_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
}

export function exportTracksideSetupSheetPDF(
  car: CarProfile,
  input: CornerWeightSetupInput,
  result: CornerWeightSetupResult
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(`TRACKSIDE CORNER-WEIGHT & ALIGNMENT SHEET`, 14, 10);
  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `${car.name} (${car.chassisNo})  |  ${input.circuitOrEvent} · ${input.sessionName}  |  ${input.trackTempC}°C`,
    14,
    17
  );

  const targetCross = Math.max(40, Math.min(60, input.targetCrossWeightPct ?? 50.0));

  autoTable(doc, {
    startY: 28,
    head: [['Corner', 'Scale Weight (kg)', '% of Total', `Perch Adj. (${targetCross.toFixed(1)}% Cross)`, 'Ride Height', 'Static Camber']],
    body: [
      [
        'Front Left (FL)',
        `${input.flKg.toFixed(1)} kg`,
        `${((input.flKg / Math.max(1, result.totalMassKg)) * 100).toFixed(1)}%`,
        `${result.perchTurnsToBalance.fl >= 0 ? '+' : ''}${result.perchTurnsToBalance.fl} turns`,
        `${input.frontRideHeightMm} mm`,
        `${input.frontCamberDeg}°`,
      ],
      [
        'Front Right (FR)',
        `${input.frKg.toFixed(1)} kg`,
        `${((input.frKg / Math.max(1, result.totalMassKg)) * 100).toFixed(1)}%`,
        `${result.perchTurnsToBalance.fr >= 0 ? '+' : ''}${result.perchTurnsToBalance.fr} turns`,
        `${input.frontRideHeightMm} mm`,
        `${input.frontCamberDeg}°`,
      ],
      [
        'Rear Left (RL)',
        `${input.rlKg.toFixed(1)} kg`,
        `${((input.rlKg / Math.max(1, result.totalMassKg)) * 100).toFixed(1)}%`,
        `${result.perchTurnsToBalance.rl >= 0 ? '+' : ''}${result.perchTurnsToBalance.rl} turns`,
        `${input.rearRideHeightMm} mm`,
        `${input.rearCamberDeg}°`,
      ],
      [
        'Rear Right (RR)',
        `${input.rrKg.toFixed(1)} kg`,
        `${((input.rrKg / Math.max(1, result.totalMassKg)) * 100).toFixed(1)}%`,
        `${result.perchTurnsToBalance.rr >= 0 ? '+' : ''}${result.perchTurnsToBalance.rr} turns`,
        `${input.rearRideHeightMm} mm`,
        `${input.rearCamberDeg}°`,
      ],
    ],
    styles: { fontSize: 8.5, cellPadding: 2.3 },
    headStyles: { fillColor: [30, 58, 138] },
  });

  const y1 = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 85;
  autoTable(doc, {
    startY: y1 + 6,
    head: [['Chassis Balance Parameter', 'Measured / Spec', 'Alignment & Springs', 'Value']],
    body: [
      ['Total Scaled Weight', `${result.totalMassKg} kg (${input.driverIncludedKg} kg driver, ${input.fuelLitres}L)`, 'Front Total Toe', `${input.frontToeMm} mm`],
      ['Front / Rear Split', `${result.frontPct}% F / ${result.rearPct}% R`, 'Rear Total Toe', `${input.rearToeMm} mm`],
      ['Left / Right Split', `${result.leftPct}% L / ${result.rightPct}% R`, 'Front Caster', `${input.casterDeg}°`],
      [`Cross Weight (Target ${targetCross.toFixed(1)}%)`, `${result.crossWeightPct}% (Wedge ${result.wedgeKg >= 0 ? '+' : ''}${result.wedgeKg} kg)`, 'Springs (F / R)', `${input.frontSpringNmm} / ${input.rearSpringNmm} N/mm`],
      ['Front / Rear ARB', `${input.frontArbSetting} / ${input.rearArbSetting}`, 'Perch Pitch', `${input.perchThreadPitchMm} mm/turn`],
    ],
    styles: { fontSize: 8.5, cellPadding: 2.2 },
    headStyles: { fillColor: [51, 65, 85] },
  });

  const y2 = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 150;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('ENGINEER / PADDOCK SETUP NOTES:', 14, y2 + 10);
  doc.setFont('helvetica', 'normal');
  doc.text(doc.splitTextToSize(input.notes || '—', 180), 14, y2 + 16);

  doc.save(`formmetal-setup-sheet-${car.chassisNo || 'car'}.pdf`);
}

// ============================================================================
// 2. BUMP STEER & TIE-ROD SHIM CALCULATOR
// ============================================================================

export interface BumpSteerInput {
  lcaInnerYMm: number; // distance from car centerline to LCA inner pivot (e.g. 295)
  lcaInnerZMm: number; // height above ground (e.g. 165)
  lcaOuterYMm: number; // upright lower ball joint Y (e.g. 645)
  lcaOuterZMm: number; // height (e.g. 155)
  ucaInnerYMm: number; // UCA inner pivot Y (e.g. 345)
  ucaInnerZMm: number; // UCA inner pivot Z (e.g. 325)
  ucaOuterYMm: number; // UCA outer ball joint Y (e.g. 615)
  ucaOuterZMm: number; // UCA outer ball joint Z (e.g. 345)
  rackInnerYMm: number; // Inner tie-rod ball joint Y (e.g. 310)
  rackInnerZMm: number; // Rack inner joint height Z (e.g. 190)
  outerTieRodYMm: number; // Steering arm outer rod-end Y (e.g. 635)
  outerTieRodZBaseMm: number; // Steering arm pickup Z without shim (e.g. 192)
  shimThicknessMm: number; // Current shim (+ raises/lowers outer tie-rod along +Z)
  steeringArmRadiusMm: number; // Fore/aft distance from kingpin axis to tie-rod end (e.g. 115)
}

export interface BumpSteerPoint {
  travelMm: number; // -60 rebound to +60 bump
  toeDeg: number; // + = toe-in, - = toe-out
  toeMmOnRim: number; // mm at 200mm radius (400mm dia wheel)
  optToeDeg: number; // toe deg with optimal solved shim
}

export interface BumpSteerResult {
  points: BumpSteerPoint[];
  peakBumpSteerDeg: number;
  totalExcursionMm: number; // max - min toe mm over ±50 mm travel
  avgDegPerMm: number;
  optimalShimMm: number;
  optimalExcursionMm: number;
  improvementPct: number;
  directionHint: string;
}

export function createDefaultBumpSteerInput(): BumpSteerInput {
  return {
    lcaInnerYMm: 295,
    lcaInnerZMm: 165,
    lcaOuterYMm: 645,
    lcaOuterZMm: 155,
    ucaInnerYMm: 345,
    ucaInnerZMm: 325,
    ucaOuterYMm: 615,
    ucaOuterZMm: 345,
    rackInnerYMm: 310,
    rackInnerZMm: 192,
    outerTieRodYMm: 635,
    outerTieRodZBaseMm: 186,
    shimThicknessMm: 0,
    steeringArmRadiusMm: 115,
  };
}

const BUMP_STEER_TRAVELS = [-60, -50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50, 60];

interface UprightSweepPose {
  travelMm: number;
  lcaOutY: number;
  lcaOutZ: number;
  ucaOutY: number;
  ucaOutZ: number;
  isWithinEvalWindow: boolean;
}

function precomputeUprightSweep(input: BumpSteerInput): UprightSweepPose[] {
  const lcaLen = Math.hypot(
    input.lcaOuterYMm - input.lcaInnerYMm,
    input.lcaOuterZMm - input.lcaInnerZMm
  );
  const ucaLen = Math.hypot(
    input.ucaOuterYMm - input.ucaInnerYMm,
    input.ucaOuterZMm - input.ucaInnerZMm
  );
  const uprightHeightZ = input.ucaOuterZMm - input.lcaOuterZMm;

  return BUMP_STEER_TRAVELS.map((tr) => {
    const lcaOutZ = input.lcaOuterZMm + tr;
    const dzL = lcaOutZ - input.lcaInnerZMm;
    const dyL = Math.sqrt(Math.max(100, lcaLen * lcaLen - dzL * dzL));
    const lcaOutY = input.lcaInnerYMm + dyL;

    const ucaOutZ = lcaOutZ + uprightHeightZ;
    const dzU = ucaOutZ - input.ucaInnerZMm;
    const dyU = Math.sqrt(Math.max(100, ucaLen * ucaLen - dzU * dzU));
    const ucaOutY = input.ucaInnerYMm + dyU;

    return {
      travelMm: tr,
      lcaOutY,
      lcaOutZ,
      ucaOutY,
      ucaOutZ,
      isWithinEvalWindow: Math.abs(tr) <= 50,
    };
  });
}

function evaluateShimCurve(
  input: BumpSteerInput,
  poses: UprightSweepPose[],
  shimMm: number
): { points: Array<{ travelMm: number; toeDeg: number; toeMmOnRim: number }>; excursion50Mm: number } {
  const outerTieZ0 = input.outerTieRodZBaseMm + shimMm;
  const tieLenSq =
    (input.outerTieRodYMm - input.rackInnerYMm) ** 2 +
    (outerTieZ0 - input.rackInnerZMm) ** 2;
  const armR = Math.max(50, input.steeringArmRadiusMm || 115);

  const uprightDz = Math.max(20, input.ucaOuterZMm - input.lcaOuterZMm);
  const tieFrac = (outerTieZ0 - input.lcaOuterZMm) / uprightDz;
  const tieLatOffsetAtStatic =
    input.outerTieRodYMm - (input.lcaOuterYMm + tieFrac * (input.ucaOuterYMm - input.lcaOuterYMm));

  let min50 = Infinity;
  let max50 = -Infinity;
  const points: Array<{ travelMm: number; toeDeg: number; toeMmOnRim: number }> = [];

  for (let i = 0; i < poses.length; i++) {
    const pose = poses[i];
    const kpY = pose.lcaOutY + tieFrac * (pose.ucaOutY - pose.lcaOutY) + tieLatOffsetAtStatic;
    const kpZ = pose.lcaOutZ + tieFrac * (pose.ucaOutZ - pose.lcaOutZ);

    const dzTie = kpZ - input.rackInnerZMm;
    const dyTie = Math.sqrt(Math.max(100, tieLenSq - dzTie * dzTie));
    const actualOuterTieY = input.rackInnerYMm + dyTie;

    const lateralErrMm = actualOuterTieY - kpY;
    const toeRad = Math.atan2(lateralErrMm, armR);
    const toeDeg = (toeRad * 180) / Math.PI;
    const toeMmOnRim = Math.tan(toeRad) * 200;

    if (pose.isWithinEvalWindow) {
      if (toeMmOnRim < min50) min50 = toeMmOnRim;
      if (toeMmOnRim > max50) max50 = toeMmOnRim;
    }
    points.push({ travelMm: pose.travelMm, toeDeg, toeMmOnRim });
  }

  return { points, excursion50Mm: max50 - min50 };
}

function scoreShimExcursionOnly(
  input: BumpSteerInput,
  poses: UprightSweepPose[],
  shimMm: number
): number {
  const outerTieZ0 = input.outerTieRodZBaseMm + shimMm;
  const tieLenSq =
    (input.outerTieRodYMm - input.rackInnerYMm) ** 2 +
    (outerTieZ0 - input.rackInnerZMm) ** 2;
  const armR = Math.max(50, input.steeringArmRadiusMm || 115);

  const uprightDz = Math.max(20, input.ucaOuterZMm - input.lcaOuterZMm);
  const tieFrac = (outerTieZ0 - input.lcaOuterZMm) / uprightDz;
  const tieLatOffsetAtStatic =
    input.outerTieRodYMm - (input.lcaOuterYMm + tieFrac * (input.ucaOuterYMm - input.lcaOuterYMm));

  let min50 = Infinity;
  let max50 = -Infinity;
  for (let i = 0; i < poses.length; i++) {
    const pose = poses[i];
    if (!pose.isWithinEvalWindow) continue;
    const kpY = pose.lcaOutY + tieFrac * (pose.ucaOutY - pose.lcaOutY) + tieLatOffsetAtStatic;
    const kpZ = pose.lcaOutZ + tieFrac * (pose.ucaOutZ - pose.lcaOutZ);

    const dzTie = kpZ - input.rackInnerZMm;
    const dyTie = Math.sqrt(Math.max(100, tieLenSq - dzTie * dzTie));
    const actualOuterTieY = input.rackInnerYMm + dyTie;

    // toeMmOnRim = (lateralErrMm / armR) * 200 (exact identity since tan(atan2(y, x)) = y / x)
    const toeMmOnRim = ((actualOuterTieY - kpY) / armR) * 200;
    if (toeMmOnRim < min50) min50 = toeMmOnRim;
    if (toeMmOnRim > max50) max50 = toeMmOnRim;
  }
  return max50 - min50;
}

export function calculateBumpSteerAndShim(input: BumpSteerInput): BumpSteerResult {
  const poses = precomputeUprightSweep(input);
  const curEval = evaluateShimCurve(input, poses, input.shimThicknessMm);
  const curCurve = curEval.points;

  // Two-stage coarse (1.0 mm) + fine (0.1 mm) optimizer over [-20..+20] mm
  let coarseShim = 0;
  let bestExc = Infinity;
  for (let s = -20; s <= 20; s += 1.0) {
    const exc = scoreShimExcursionOnly(input, poses, s);
    if (exc < bestExc) {
      bestExc = exc;
      coarseShim = s;
    }
  }
  let bestShim = coarseShim;
  const fineMin = Math.max(-20, coarseShim - 1.5);
  const fineMax = Math.min(20, coarseShim + 1.5);
  for (let s = fineMin; s <= fineMax + 1e-6; s += 0.1) {
    const sRounded = Number(s.toFixed(1));
    const exc = scoreShimExcursionOnly(input, poses, sRounded);
    if (exc < bestExc) {
      bestExc = exc;
      bestShim = sRounded;
    }
  }

  const optCurve = evaluateShimCurve(input, poses, bestShim).points;
  let peakAbsDeg50 = 0;
  let minDeg50 = Infinity;
  let maxDeg50 = -Infinity;
  const points: BumpSteerPoint[] = curCurve.map((p, idx) => {
    if (Math.abs(p.travelMm) <= 50) {
      const absDeg = Math.abs(p.toeDeg);
      if (absDeg > peakAbsDeg50) peakAbsDeg50 = absDeg;
      if (p.toeDeg < minDeg50) minDeg50 = p.toeDeg;
      if (p.toeDeg > maxDeg50) maxDeg50 = p.toeDeg;
    }
    return {
      travelMm: p.travelMm,
      toeDeg: Number(p.toeDeg.toFixed(3)),
      toeMmOnRim: Number(p.toeMmOnRim.toFixed(2)),
      optToeDeg: Number((optCurve[idx]?.toeDeg ?? p.toeDeg).toFixed(3)),
    };
  });

  const totalExcursionMm = Number(curEval.excursion50Mm.toFixed(2));
  const peakBumpSteerDeg = Number(peakAbsDeg50.toFixed(3));
  const avgDegPerMm = Number(((maxDeg50 - minDeg50) / 100).toFixed(4));
  const improvementPct =
    totalExcursionMm > 0.05
      ? Math.max(0, Number((((totalExcursionMm - bestExc) / totalExcursionMm) * 100).toFixed(0)))
      : 0;

  const deltaShim = bestShim - input.shimThicknessMm;
  const directionHint =
    Math.abs(deltaShim) < 0.4
      ? 'Tie-rod height is near optimal — bump steer is minimized.'
      : deltaShim > 0
      ? `Add +${deltaShim.toFixed(1)} mm spacer at steering arm (raise outer tie-rod) or lower steering rack by ${deltaShim.toFixed(1)} mm.`
      : `Remove ${Math.abs(deltaShim).toFixed(1)} mm from outer spacer (lower outer tie-rod) or raise steering rack by ${Math.abs(deltaShim).toFixed(1)} mm.`;

  return {
    points,
    peakBumpSteerDeg,
    totalExcursionMm,
    avgDegPerMm,
    optimalShimMm: Number(bestShim.toFixed(2)),
    optimalExcursionMm: Number(bestExc.toFixed(2)),
    improvementPct,
    directionHint,
  };
}

export function exportBumpSteerCSV(
  input: BumpSteerInput,
  result: BumpSteerResult
) {
  const lines = [
    '# FormMetal Bump Steer & Tie-Rod Shim Sweep',
    `Current_Shim_mm,${input.shimThicknessMm},Optimal_Shim_mm,${result.optimalShimMm},Current_Excursion_mm,${result.totalExcursionMm},Optimal_Excursion_mm,${result.optimalExcursionMm}`,
    'Travel_mm,Current_Toe_deg,Current_Toe_Rim_mm,Optimal_Shimmed_Toe_deg',
    ...result.points.map((p) => `${p.travelMm},${p.toeDeg},${p.toeMmOnRim},${p.optToeDeg}`),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `formmetal-bump-steer-shim-${result.optimalShimMm}mm.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportBumpSteerPDF(
  input: BumpSteerInput,
  result: BumpSteerResult,
  unit: UnitSystem
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('BUMP STEER & TIE-ROD SHIM ANALYSIS SHEET', 14, 10);
  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `OPT SHIM: ${result.optimalShimMm >= 0 ? '+' : ''}${result.optimalShimMm} mm  |  EXCURSION: ${result.totalExcursionMm} -> ${result.optimalExcursionMm} mm (-${result.improvementPct}%)  |  ${unit.toUpperCase()}`,
    14,
    17
  );

  autoTable(doc, {
    startY: 28,
    head: [['Geometry Pivot / Link', 'Y / Radius (mm)', 'Z Height (mm)']],
    body: [
      ['LCA Inner Pivot', `${input.lcaInnerYMm}`, `${input.lcaInnerZMm}`],
      ['LCA Outer Ball Joint', `${input.lcaOuterYMm}`, `${input.lcaOuterZMm}`],
      ['UCA Inner Pivot', `${input.ucaInnerYMm}`, `${input.ucaInnerZMm}`],
      ['UCA Outer Ball Joint', `${input.ucaOuterYMm}`, `${input.ucaOuterZMm}`],
      ['Steering Rack Inner Joint', `${input.rackInnerYMm}`, `${input.rackInnerZMm}`],
      ['Outer Tie-Rod / Steering Arm', `${input.outerTieRodYMm} (Arm ${input.steeringArmRadiusMm})`, `${input.outerTieRodZBaseMm} + ${input.shimThicknessMm} shim`],
    ],
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [30, 58, 138] },
  });

  const y1 = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 90;
  autoTable(doc, {
    startY: y1 + 6,
    head: [['Wheel Travel (mm)', 'Current Toe (°)', 'Toe at Ø400 Rim (mm)', 'With Optimal Shim (°)']],
    body: result.points.map((p) => [
      `${p.travelMm >= 0 ? '+' : ''}${p.travelMm}`,
      `${p.toeDeg >= 0 ? '+' : ''}${p.toeDeg.toFixed(2)}°`,
      `${p.toeMmOnRim >= 0 ? '+' : ''}${p.toeMmOnRim.toFixed(2)}`,
      `${p.optToeDeg >= 0 ? '+' : ''}${p.optToeDeg.toFixed(2)}°`,
    ]),
    styles: { fontSize: 8, cellPadding: 1.8 },
    headStyles: { fillColor: [51, 65, 85] },
  });

  const y2 = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 220;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(doc.splitTextToSize(`Recommendation: ${result.directionHint}`, 182), 14, Math.min(280, y2 + 8));
  doc.save(`formmetal-bump-steer-${result.optimalShimMm}mm.pdf`);
}

// ============================================================================
// 3. TORQUE WITNESS & SCRUTINEERING SIGN-OFF PACK
// ============================================================================

export interface TorqueWitnessItem {
  id: string;
  fastener: string;
  boltSize?: string;
  torqueCondition?: string;
  specTorqueNm: number;
  witnessPainted: boolean;
  verifiedBy: string;
}

export interface ScrutineeringItem {
  id: string;
  item: string;
  regulation: string;
  status: 'pass' | 'action' | 'na';
  note: string;
}

export interface ScrutineeringPackState {
  carId: string;
  eventTitle: string;
  inspectorName: string;
  harnessExpiryYear: string;
  extinguisherServiceDate: string;
  torqueItems: TorqueWitnessItem[];
  safetyItems: ScrutineeringItem[];
}

const SCRUTINEERING_STORAGE_KEY = 'formmet.scrutineeringPack.v1';

export function createDefaultScrutineeringPack(carId: string): ScrutineeringPackState {
  return {
    carId,
    eventTitle: 'Pre-Event Technical Scrutineering & Spanner Check',
    inspectorName: 'Workshop Chief Mechanic',
    harnessExpiryYear: '2028',
    extinguisherServiceDate: '2026-10',
    torqueItems: [
      { id: 'tw-1', fastener: 'Wheel Studs / Lug Nuts (All 4 Corners)', boltSize: 'M12×1.5 / 7/16"-20', torqueCondition: 'Dry / Clean', specTorqueNm: 115, witnessPainted: false, verifiedBy: '' },
      { id: 'tw-2', fastener: 'Front & Rear Caliper Radial / Lug Bolts', boltSize: 'M10×1.25 Cl.12.9', torqueCondition: 'Light Oil', specTorqueNm: 95, witnessPainted: false, verifiedBy: '' },
      { id: 'tw-3', fastener: 'Brake Rotor Bell Bobbin / Drive Bolts', boltSize: '1/4"-28 AN4', torqueCondition: 'Loctite 270', specTorqueNm: 16, witnessPainted: false, verifiedBy: '' },
      { id: 'tw-4', fastener: 'Wishbone / A-Arm Inner & Outer Pivot Pins', boltSize: '1/2"-20 UNF Gr.8', torqueCondition: 'Dry + Nyloc', specTorqueNm: 75, witnessPainted: false, verifiedBy: '' },
      { id: 'tw-5', fastener: 'Steering Rack Mounts, UJ Pinch Bolts & Tie-Rod Locknuts', boltSize: 'M10×1.5 Cl.10.9', torqueCondition: 'Dry / Witness', specTorqueNm: 45, witnessPainted: false, verifiedBy: '' },
      { id: 'tw-6', fastener: 'Propshaft / Halfshaft Flange Bolts', boltSize: 'M10×1.0 Cl.12.9', torqueCondition: 'Loctite 243', specTorqueNm: 68, witnessPainted: false, verifiedBy: '' },
      { id: 'tw-7', fastener: 'Seat Side-Mount & FIA Harness Eye-Bolts', boltSize: '7/16"-20 / M8 Cl.10.9', torqueCondition: 'Dry', specTorqueNm: 42, witnessPainted: false, verifiedBy: '' },
      { id: 'tw-8', fastener: 'Rollcage Footplate / Removable Joint Bolts', boltSize: 'M8×1.25 Cl.8.8+', torqueCondition: 'Dry + Nyloc', specTorqueNm: 55, witnessPainted: false, verifiedBy: '' },
    ],
    safetyItems: [
      { id: 'sc-1', item: 'FIA 8857 Rollcage High-Density Padding Fitted (Helmet Contact Zones)', regulation: 'FIA Art. 253.8.3.5', status: 'pass', note: 'Main hoop, A-pillars & cantrails covered' },
      { id: 'sc-2', item: '6-Point FIA 8853-2016 Harness Expiry & Webbing Condition', regulation: 'FIA Art. 253.6', status: 'pass', note: '20° shoulder strap bar geometry checked' },
      { id: 'sc-3', item: 'Plumbed-In Fire Extinguisher Gauge in Green + Sealed Nozzles', regulation: 'FIA Tech List 52', status: 'pass', note: 'External & cockpit pull cables tested' },
      { id: 'sc-4', item: 'Master Electrical Kill Switch (External & Cockpit Cutout)', regulation: 'FIA Art. 253.13', status: 'pass', note: 'Alternator resistor wired; engine stalls on pull' },
      { id: 'sc-5', item: 'Front & Rear High-Visibility Tow Eyes / Straps (≥ Ø60mm)', regulation: 'MSUK / FIA', status: 'pass', note: 'TOW decals applied' },
      { id: 'sc-6', item: 'Dual Throttle Return Springs & Brake Over-Center Light Switch', regulation: 'MSUK Blue Book', status: 'pass', note: 'Zero cable bind at full throttle' },
      { id: 'sc-7', item: 'Zero Fluid Leaks (Fuel Cell, AN Lines, Brake Calipers, Dry Sump)', regulation: 'General Safety', status: 'action', note: 'Final warm-up pressure check due' },
    ],
  };
}

export function loadScrutineeringPack(carId: string): ScrutineeringPackState {
  const def = createDefaultScrutineeringPack(carId);
  try {
    const raw = window.localStorage.getItem(SCRUTINEERING_STORAGE_KEY);
    if (!raw) return def;
    const map = JSON.parse(raw) as Record<string, ScrutineeringPackState>;
    if (map && map[carId]) return { ...def, ...map[carId] };
    return def;
  } catch {
    return def;
  }
}

export function saveScrutineeringPack(pack: ScrutineeringPackState): void {
  try {
    const raw = window.localStorage.getItem(SCRUTINEERING_STORAGE_KEY);
    const map: Record<string, ScrutineeringPackState> = raw ? JSON.parse(raw) : {};
    map[pack.carId] = pack;
    window.localStorage.setItem(SCRUTINEERING_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

export function exportScrutineeringSignOffPDF(
  car: CarProfile,
  pack: ScrutineeringPackState,
  unit: UnitSystem
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('TORQUE WITNESS & PRE-EVENT SCRUTINEERING SIGN-OFF', 14, 10);
  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `${car.name} (${car.chassisNo})  |  ${pack.eventTitle}  |  HARNESS EXP: ${pack.harnessExpiryYear}  |  EXT: ${pack.extinguisherServiceDate}`,
    14,
    17
  );

  autoTable(doc, {
    startY: 28,
    head: [['Critical Fastener Assembly', 'Bolt Size / Grade', 'Condition', `Spec (${unit === 'in' ? 'ft-lb' : 'Nm'})`, 'Witness Paint', 'Verified By']],
    body: pack.torqueItems.map((t) => [
      t.fastener,
      t.boltSize || '—',
      t.torqueCondition || 'Dry',
      unit === 'in' ? `${(t.specTorqueNm * 0.73756).toFixed(0)} ft-lb` : `${t.specTorqueNm} Nm`,
      t.witnessPainted ? 'PAINTED / OK' : '[   ] PENDING',
      t.verifiedBy || '________',
    ]),
    styles: { fontSize: 7.8, cellPadding: 1.9 },
    headStyles: { fillColor: [30, 58, 138] },
  });

  const y1 = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 110;
  autoTable(doc, {
    startY: y1 + 6,
    head: [['Scrutineering Item', 'Reg', 'Status', 'Inspection Note']],
    body: pack.safetyItems.map((s) => [
      s.item,
      s.regulation,
      s.status.toUpperCase(),
      s.note,
    ]),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [51, 65, 85] },
  });

  const y2 = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 220;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(`Chief Mechanic / Driver Sign-Off: ${pack.inspectorName}    Signature: _____________________    Date: _____________`, 14, Math.min(280, y2 + 12));

  doc.save(`formmetal-scrutineering-${car.chassisNo || 'car'}.pdf`);
}
