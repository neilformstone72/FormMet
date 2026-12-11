// ============================================================================
// FORMMETAL WORKSHOP FABRICATION SUITE (REFS 26–30)
// 26. 1D Tube Stock Cut-List & LRA Bender Sheet Optimizer
// 27. Wishbone / A-Arm & 4-Link Jig Designer
// 28. Square-to-Round Transition Flat Pattern Generator
// 29. Chassis Gusset & Dimple-Die Designer
// 30. Material Order & Job Quote Estimator
// ============================================================================

export type WorkshopFabToolId =
  | 'stock-cut-optimizer'
  | 'wishbone-jig'
  | 'square-to-round'
  | 'chassis-gusset'
  | 'sheet-nesting'
  | 'job-quote-estimator';

// ============================================================================
// 26. 1D TUBE STOCK CUT-LIST & LRA BENDER SHEET OPTIMIZER
// ============================================================================

export interface CutListItem {
  id: string;
  label: string;
  lengthMm: number;
  qty: number;
}

export interface LraBendRow {
  id: string;
  straightBeforeMm: number;
  bendAngleDeg: number;
  rotationDeg: number;
}

export interface StockCutOptimizerInput {
  materialName: string;
  tubeOdMm: number;
  tubeWallMm: number;
  densityKgM3: number;
  stockLengthMm: number; // e.g. 3000 or 6000 mm
  sawKerfMm: number; // e.g. 2.4 mm
  endTrimMm: number; // e.g. 15 mm per stick
  cuts: CutListItem[];
  // Optional LRA Bender Sheet
  clrMm: number;
  springbackPct: number; // e.g. 3.5%
  lraBends: LraBendRow[];
  lraTrailingMm: number;
}

export interface PackedStick {
  stickIndex: number;
  pieces: Array<{ label: string; lengthMm: number }>;
  usedMm: number;
  kerfLossMm: number;
  offcutMm: number;
  utilizationPct: number;
}

export interface ComputedLraRow {
  bendNo: number;
  straightBeforeMm: number;
  arcLengthMm: number;
  bendStartMarkMm: number;
  bendCenterMarkMm: number;
  targetAngleDeg: number;
  overbendAngleDeg: number;
  rotationDeg: number;
}

export interface StockCutOptimizerResult {
  totalPieces: number;
  totalRequiredMm: number;
  sticksNeeded: number;
  totalStockPurchasedMm: number;
  totalWasteMm: number;
  overallUtilizationPct: number;
  massPerMeterKg: number;
  requiredMassKg: number;
  purchasedMassKg: number;
  sticks: PackedStick[];
  oversizedCuts: Array<{ label: string; lengthMm: number }>;
  lraRows: ComputedLraRow[];
  lraTotalCutLengthMm: number;
}

export function calculateStockCutOptimizer(
  input: StockCutOptimizerInput
): StockCutOptimizerResult {
  const od = Math.max(6, input.tubeOdMm || 44.45);
  const wall = Math.max(0.8, Math.min(od * 0.45, input.tubeWallMm || 2.5));
  const density = Math.max(1500, input.densityKgM3 || 7850);
  const stockLen = Math.max(500, input.stockLengthMm || 6000);
  const kerf = Math.max(0, Math.min(12, input.sawKerfMm ?? 2.4));
  const endTrim = Math.max(0, Math.min(100, input.endTrimMm ?? 15));
  const usableStock = Math.max(100, stockLen - endTrim);

  // Area in m^2 -> kg/m
  const id = Math.max(0, od - 2 * wall);
  const areaMm2 = (Math.PI / 4) * (od * od - id * id);
  const massPerMeterKg = (areaMm2 / 1_000_000) * density;

  // Expand cut list into individual pieces
  const expanded: Array<{ label: string; lengthMm: number }> = [];
  const oversizedCuts: Array<{ label: string; lengthMm: number }> = [];
  for (const item of input.cuts) {
    const qty = Math.max(0, Math.min(200, Math.round(item.qty || 0)));
    const len = Math.max(1, item.lengthMm || 0);
    for (let i = 0; i < qty; i++) {
      const lbl = qty > 1 ? `${item.label || 'Cut'} #${i + 1}` : item.label || 'Cut';
      if (len > usableStock) {
        oversizedCuts.push({ label: lbl, lengthMm: len });
      } else {
        expanded.push({ label: lbl, lengthMm: len });
      }
    }
  }

  // First-Fit Decreasing (FFD) bin packing
  expanded.sort((a, b) => b.lengthMm - a.lengthMm);

  const bins: Array<{ pieces: Array<{ label: string; lengthMm: number }>; remaining: number; kerfLoss: number }> = [];
  for (const piece of expanded) {
    let placed = false;
    for (const bin of bins) {
      const needed = bin.pieces.length > 0 ? piece.lengthMm + kerf : piece.lengthMm;
      if (bin.remaining >= needed) {
        bin.pieces.push(piece);
        bin.remaining -= needed;
        if (bin.pieces.length > 1) bin.kerfLoss += kerf;
        placed = true;
        break;
      }
    }
    if (!placed) {
      bins.push({
        pieces: [piece],
        remaining: usableStock - piece.lengthMm,
        kerfLoss: 0,
      });
    }
  }

  const sticks: PackedStick[] = bins.map((bin, idx) => {
    const used = bin.pieces.reduce((acc, p) => acc + p.lengthMm, 0);
    const offcut = Math.max(0, stockLen - endTrim - used - bin.kerfLoss);
    return {
      stickIndex: idx + 1,
      pieces: bin.pieces,
      usedMm: Math.round(used),
      kerfLossMm: Number(bin.kerfLoss.toFixed(1)),
      offcutMm: Math.round(offcut),
      utilizationPct: Number(((used / stockLen) * 100).toFixed(1)),
    };
  });

  const totalRequiredMm = Math.round(expanded.reduce((a, p) => a + p.lengthMm, 0));
  const sticksNeeded = sticks.length;
  const totalStockPurchasedMm = sticksNeeded * stockLen;
  const totalWasteMm = Math.max(0, totalStockPurchasedMm - totalRequiredMm);
  const overallUtilizationPct =
    totalStockPurchasedMm > 0
      ? Number(((totalRequiredMm / totalStockPurchasedMm) * 100).toFixed(1))
      : 0;

  // LRA Bender Chart
  const clr = Math.max(od * 1.2, input.clrMm || od * 3);
  const sbPct = Math.max(0, Math.min(20, input.springbackPct ?? 3.5));
  let cursor = 0;
  const lraRows: ComputedLraRow[] = input.lraBends.map((b, idx) => {
    const straight = Math.max(0, b.straightBeforeMm || 0);
    const ang = Math.max(1, Math.min(180, b.bendAngleDeg || 0));
    const arcLen = clr * ((ang * Math.PI) / 180);
    const bendStartMarkMm = cursor + straight;
    const bendCenterMarkMm = bendStartMarkMm + arcLen / 2;
    cursor = bendStartMarkMm + arcLen;
    const overbendAngleDeg = ang * (1 + sbPct / 100);
    return {
      bendNo: idx + 1,
      straightBeforeMm: Number(straight.toFixed(1)),
      arcLengthMm: Number(arcLen.toFixed(1)),
      bendStartMarkMm: Number(bendStartMarkMm.toFixed(1)),
      bendCenterMarkMm: Number(bendCenterMarkMm.toFixed(1)),
      targetAngleDeg: Number(ang.toFixed(1)),
      overbendAngleDeg: Number(overbendAngleDeg.toFixed(1)),
      rotationDeg: Number((b.rotationDeg || 0).toFixed(1)),
    };
  });
  const lraTotalCutLengthMm = Number((cursor + Math.max(0, input.lraTrailingMm || 0)).toFixed(1));

  return {
    totalPieces: expanded.length,
    totalRequiredMm,
    sticksNeeded,
    totalStockPurchasedMm,
    totalWasteMm,
    overallUtilizationPct,
    massPerMeterKg: Number(massPerMeterKg.toFixed(3)),
    requiredMassKg: Number(((totalRequiredMm / 1000) * massPerMeterKg).toFixed(2)),
    purchasedMassKg: Number(((totalStockPurchasedMm / 1000) * massPerMeterKg).toFixed(2)),
    sticks,
    oversizedCuts,
    lraRows,
    lraTotalCutLengthMm,
  };
}

// ============================================================================
// 27. WISHBONE / A-ARM & 4-LINK JIG DESIGNER
// ============================================================================

export type WishboneMode = 'a-arm-wishbone' | 'straight-link';
export type WishboneHardwarePresetId =
  | 'm12-175'
  | 'half-20'
  | 'five-eighths-18'
  | 'three-quarter-16'
  | 'm14-15'
  | 'custom';
export type WishboneOuterEndType = 'rose-joint' | 'spherical-cup' | 'clevis-eye';

export interface WishboneHardwarePreset {
  id: WishboneHardwarePresetId;
  label: string;
  boltDiaMm: number;
  roseJointCenterToShoulderMm: number;
  locknutThicknessMm: number;
  threadAdjustGapMm: number;
  weldBungCollarMm: number;
  recommendedThreadEngMm: number;
}

export const WISHBONE_HARDWARE_PRESETS: WishboneHardwarePreset[] = [
  {
    id: 'm12-175',
    label: 'M12 × 1.75 (12 mm Bore)',
    boltDiaMm: 12.0,
    roseJointCenterToShoulderMm: 27.0,
    locknutThicknessMm: 7.0,
    threadAdjustGapMm: 3.0,
    weldBungCollarMm: 9.0,
    recommendedThreadEngMm: 18.0,
  },
  {
    id: 'half-20',
    label: '1/2"-20 UNF (12.7 mm Bore)',
    boltDiaMm: 12.7,
    roseJointCenterToShoulderMm: 28.0,
    locknutThicknessMm: 7.9,
    threadAdjustGapMm: 3.0,
    weldBungCollarMm: 9.5,
    recommendedThreadEngMm: 20.0,
  },
  {
    id: 'five-eighths-18',
    label: '5/8"-18 UNF (15.9 mm Bore)',
    boltDiaMm: 15.9,
    roseJointCenterToShoulderMm: 33.5,
    locknutThicknessMm: 9.5,
    threadAdjustGapMm: 3.5,
    weldBungCollarMm: 11.0,
    recommendedThreadEngMm: 24.0,
  },
  {
    id: 'three-quarter-16',
    label: '3/4"-16 UNF (19.05 mm Bore)',
    boltDiaMm: 19.05,
    roseJointCenterToShoulderMm: 38.0,
    locknutThicknessMm: 11.1,
    threadAdjustGapMm: 4.0,
    weldBungCollarMm: 12.5,
    recommendedThreadEngMm: 28.5,
  },
  {
    id: 'm14-15',
    label: 'M14 × 1.5 (14 mm Bore)',
    boltDiaMm: 14.0,
    roseJointCenterToShoulderMm: 30.0,
    locknutThicknessMm: 8.0,
    threadAdjustGapMm: 3.0,
    weldBungCollarMm: 10.0,
    recommendedThreadEngMm: 21.0,
  },
  {
    id: 'custom',
    label: 'Custom Hardware',
    boltDiaMm: 12.7,
    roseJointCenterToShoulderMm: 27.0,
    locknutThicknessMm: 7.5,
    threadAdjustGapMm: 3.0,
    weldBungCollarMm: 8.5,
    recommendedThreadEngMm: 20.0,
  },
];

export interface WishboneJigInput {
  mode: WishboneMode;
  hardwarePresetId?: WishboneHardwarePresetId;
  outerEndType?: WishboneOuterEndType;
  innerPivotSpreadMm: number; // distance between front & rear inner chassis pivots
  armReachLengthMm: number; // perpendicular reach from inner pivot axis to outer ball joint / pin
  apexOffsetMm: number; // forward(+)/rearward(-) offset of outer ball joint from midpoint
  tubeOdMm: number; // e.g. 25.4 mm (1")
  tubeWallMm: number; // e.g. 2.0 mm
  // Itemized inner hardware deductions (from pin center to tube weld face)
  innerRoseJointCenterMm?: number; // spherical center to shank shoulder
  innerLocknutMm?: number; // jam / locknut thickness
  innerThreadAdjustMm?: number; // exposed adjustment thread allowance
  innerWeldBungCollarMm?: number; // weld-in bung hex/collar outside tube
  // Itemized outer hardware deductions (from outer pin center to tube weld face)
  outerJointCenterMm?: number; // outer rod-end center OR spherical cup weld offset
  outerLocknutMm?: number;
  outerThreadAdjustMm?: number;
  outerWeldBungCollarMm?: number;
  // Legacy / summed totals kept in sync for backward compatibility
  innerJointCenterToTubeMm: number;
  outerJointCenterToTubeMm: number;
  boltDiaMm: number; // e.g. 12.7 mm (1/2")
  threadEngagementMm: number; // min 1.5x thread diameter check
  innerClockingDeg?: number; // inner pivot pin axis angle (0° = in-plane horizontal)
  outerEndClockingDeg?: number; // outer cup / rod-end axis angle relative to datum plane (0°–90°)
  material: '4130-chromoly' | 't45-steel' | 'cds-mild';
}

export interface WishboneJigResult {
  // Jig Pin Coordinates (origin at midpoint of inner pivots: Front inner = (-spread/2, 0), Rear inner = (+spread/2, 0))
  pinA: { x: number; y: number };
  pinB: { x: number; y: number };
  pinApex: { x: number; y: number };
  // Physical cut tube end points on the jig board (after deducting inner & outer hardware)
  frontTubeStart: { x: number; y: number };
  frontTubeEnd: { x: number; y: number };
  rearTubeStart: { x: number; y: number };
  rearTubeEnd: { x: number; y: number };
  innerTotalDeductMm: number;
  outerTotalDeductMm: number;
  frontLegCenterLenMm: number;
  rearLegCenterLenMm: number;
  frontLegCutLenMm: number;
  rearLegCutLenMm: number;
  apexIncludedAngleDeg: number;
  apexMiterCutDeg: number; // saw angle from 90° square to join legs cleanly at outer cup
  frontInnerAngleDeg: number;
  rearInnerAngleDeg: number;
  frontInnerNotchDeg: number; // miter/notcher angle relative to tube square cut (0° when weld-bung sleeve)
  rearInnerNotchDeg: number;
  outerCupMiterDeg: number; // notcher angle at outer cup/clevis face
  endToEndTwistDeg: number; // clocking twist angle between inner pivot axis & outer end axis
  notcherSetupLabel: string;
  recommendedMinThreadEngagementMm: number;
  threadEngagementOk: boolean;
  totalTubeLengthMm: number;
  estimatedArmMassKg: number;
  notes: string[];
}

function interpolatePoint(
  from: { x: number; y: number },
  to: { x: number; y: number },
  distFromStart: number
): { x: number; y: number } {
  const len = Math.hypot(to.x - from.x, to.y - from.y);
  if (len < 1e-6) return { ...from };
  const t = Math.max(0, Math.min(1, distFromStart / len));
  return {
    x: Number((from.x + (to.x - from.x) * t).toFixed(2)),
    y: Number((from.y + (to.y - from.y) * t).toFixed(2)),
  };
}

export function calculateWishboneJig(input: WishboneJigInput): WishboneJigResult {
  const spread = Math.max(80, input.innerPivotSpreadMm || 320);
  const reach = Math.max(100, input.armReachLengthMm || 340);
  const offset = Math.max(-spread, Math.min(spread, input.apexOffsetMm || 0));
  const od = Math.max(12, input.tubeOdMm || 25.4);
  const wall = Math.max(1.2, Math.min(od * 0.4, input.tubeWallMm || 2.0));

  const hasItemizedInner =
    input.innerRoseJointCenterMm !== undefined ||
    input.innerLocknutMm !== undefined ||
    input.innerWeldBungCollarMm !== undefined;

  const innerTotalDeductMm = hasItemizedInner
    ? Math.max(
        0,
        (input.innerRoseJointCenterMm ?? 0) +
          (input.innerLocknutMm ?? 0) +
          (input.innerThreadAdjustMm ?? 0) +
          (input.innerWeldBungCollarMm ?? 0)
      )
    : Math.max(0, input.innerJointCenterToTubeMm || 46);

  const outerType: WishboneOuterEndType = input.outerEndType ?? 'spherical-cup';
  const hasItemizedOuter =
    input.outerJointCenterMm !== undefined ||
    input.outerLocknutMm !== undefined ||
    input.outerWeldBungCollarMm !== undefined;

  const outerTotalDeductMm = hasItemizedOuter
    ? Math.max(
        0,
        (input.outerJointCenterMm ?? 0) +
          (outerType === 'rose-joint'
            ? (input.outerLocknutMm ?? 0) +
              (input.outerThreadAdjustMm ?? 0) +
              (input.outerWeldBungCollarMm ?? 0)
            : 0)
      )
    : Math.max(0, input.outerJointCenterToTubeMm || 32);

  const boltDia = Math.max(6, input.boltDiaMm || 12.7);
  const threadEng = Math.max(5, input.threadEngagementMm || 22);

  const pinA = { x: -spread / 2, y: 0 };
  const pinB = { x: spread / 2, y: 0 };
  const pinApex =
    input.mode === 'straight-link' ? { x: -spread / 2, y: reach } : { x: offset, y: reach };

  const frontLegCenterLenMm =
    input.mode === 'straight-link'
      ? reach
      : Math.hypot(pinApex.x - pinA.x, pinApex.y - pinA.y);
  const rearLegCenterLenMm =
    input.mode === 'straight-link'
      ? 0
      : Math.hypot(pinApex.x - pinB.x, pinApex.y - pinB.y);

  const frontLegCutLenMm = Math.max(25, frontLegCenterLenMm - innerTotalDeductMm - outerTotalDeductMm);
  const rearLegCutLenMm =
    input.mode === 'straight-link'
      ? 0
      : Math.max(25, rearLegCenterLenMm - innerTotalDeductMm - outerTotalDeductMm);

  const frontTubeStart = interpolatePoint(pinA, pinApex, innerTotalDeductMm);
  const frontTubeEnd = interpolatePoint(pinA, pinApex, Math.max(innerTotalDeductMm + 10, frontLegCenterLenMm - outerTotalDeductMm));
  const rearTubeStart = interpolatePoint(pinB, pinApex, innerTotalDeductMm);
  const rearTubeEnd = interpolatePoint(pinB, pinApex, Math.max(innerTotalDeductMm + 10, rearLegCenterLenMm - outerTotalDeductMm));

  // Law of cosines for included angles
  let apexIncludedAngleDeg = 0;
  let frontInnerAngleDeg = 90;
  let rearInnerAngleDeg = 90;
  let apexMiterCutDeg = 0;
  if (input.mode === 'a-arm-wishbone') {
    const a = frontLegCenterLenMm;
    const b = rearLegCenterLenMm;
    const c = spread;
    const cosApex = Math.max(-1, Math.min(1, (a * a + b * b - c * c) / (2 * a * b)));
    const cosA = Math.max(-1, Math.min(1, (a * a + c * c - b * b) / (2 * a * c)));
    const cosB = Math.max(-1, Math.min(1, (b * b + c * c - a * a) / (2 * b * c)));
    apexIncludedAngleDeg = (Math.acos(cosApex) * 180) / Math.PI;
    frontInnerAngleDeg = (Math.acos(cosA) * 180) / Math.PI;
    rearInnerAngleDeg = (Math.acos(cosB) * 180) / Math.PI;
    apexMiterCutDeg = Math.max(0, 90 - apexIncludedAngleDeg / 2);
  }

  const recommendedMinThreadEngagementMm = Number((boltDia * 1.5).toFixed(1));
  const threadEngagementOk = threadEng >= recommendedMinThreadEngagementMm;

  const totalTubeLengthMm = frontLegCutLenMm + rearLegCutLenMm;
  const id = Math.max(0, od - 2 * wall);
  const areaMm2 = (Math.PI / 4) * (od * od - id * id);
  const tubeMassKg = (areaMm2 * totalTubeLengthMm * 7850) / 1_000_000_000;
  const hardwareKg = input.mode === 'straight-link' ? 0.24 : 0.42;
  const estimatedArmMassKg = tubeMassKg + hardwareKg;

  const innerClocking = Number.isFinite(input.innerClockingDeg) ? (input.innerClockingDeg ?? 0) : 0;
  const outerClocking = Number.isFinite(input.outerEndClockingDeg)
    ? (input.outerEndClockingDeg ?? (outerType === 'rose-joint' ? 0 : 90))
    : outerType === 'rose-joint'
    ? 0
    : 90;
  const rawTwist = Math.abs((((outerClocking - innerClocking) % 180) + 180) % 180);
  const endToEndTwistDeg = Number((rawTwist > 90 ? 180 - rawTwist : rawTwist).toFixed(1));

  // Inner end has a weld-in bung for threaded rose joint, so tube end is cut square (0°);
  // outer spherical cup is notched at the leg approach angle relative to the cup wall.
  const frontInnerNotchDeg = 0;
  const rearInnerNotchDeg = 0;
  const outerCupMiterDeg =
    input.mode === 'a-arm-wishbone'
      ? outerType === 'rose-joint'
        ? 0
        : Number(Math.max(0, 90 - apexIncludedAngleDeg / 2).toFixed(1))
      : 0;

  const notcherSetupLabel =
    input.mode === 'a-arm-wishbone'
      ? outerType === 'rose-joint'
        ? `Square 0° cuts for LH/RH weld bungs · End-to-End Pin Twist: ${endToEndTwistDeg}°`
        : `Inner ends 0° flat (weld bungs) · Outer cup notch ${outerCupMiterDeg}° from square · Twist ${endToEndTwistDeg}°`
      : `Both ends 0° flat (LH/RH weld bungs) · Rod-end clocking twist: ${endToEndTwistDeg}°`;

  const notes: string[] = [];
  if (!threadEngagementOk) {
    notes.push(
      `Thread engagement (${threadEng} mm) is below the 1.5× bolt diameter minimum (${recommendedMinThreadEngagementMm} mm). Shorten tube cut length or use longer-shank rod ends.`
    );
  }
  if (input.mode === 'a-arm-wishbone' && apexIncludedAngleDeg < 35) {
    notes.push(
      `Narrow A-arm included angle (${apexIncludedAngleDeg.toFixed(1)}°): Add a triangulation gusset or increase inner pivot spread for braking fore/aft stiffness.`
    );
  }
  if (input.mode === 'a-arm-wishbone') {
    notes.push(
      `Jig Pins: A (${pinA.x.toFixed(1)}, 0), B (${pinB.x.toFixed(1)}, 0), Apex (${pinApex.x.toFixed(1)}, ${pinApex.y.toFixed(1)}) mm. Deducted: ${innerTotalDeductMm.toFixed(1)} mm inner + ${outerTotalDeductMm.toFixed(1)} mm outer. ${notcherSetupLabel}.`
    );
  } else {
    notes.push(
      `Use LH/RH threaded weld bungs on opposite ends so link length adjusts on-car as a turnbuckle. Deducted: ${innerTotalDeductMm.toFixed(1)} + ${outerTotalDeductMm.toFixed(1)} mm. ${notcherSetupLabel}.`
    );
  }

  return {
    pinA,
    pinB,
    pinApex,
    frontTubeStart,
    frontTubeEnd,
    rearTubeStart,
    rearTubeEnd,
    innerTotalDeductMm: Number(innerTotalDeductMm.toFixed(1)),
    outerTotalDeductMm: Number(outerTotalDeductMm.toFixed(1)),
    frontLegCenterLenMm: Number(frontLegCenterLenMm.toFixed(1)),
    rearLegCenterLenMm: Number(rearLegCenterLenMm.toFixed(1)),
    frontLegCutLenMm: Number(frontLegCutLenMm.toFixed(1)),
    rearLegCutLenMm: Number(rearLegCutLenMm.toFixed(1)),
    apexIncludedAngleDeg: Number(apexIncludedAngleDeg.toFixed(1)),
    apexMiterCutDeg: Number(apexMiterCutDeg.toFixed(1)),
    frontInnerAngleDeg: Number(frontInnerAngleDeg.toFixed(1)),
    rearInnerAngleDeg: Number(rearInnerAngleDeg.toFixed(1)),
    frontInnerNotchDeg,
    rearInnerNotchDeg,
    outerCupMiterDeg,
    endToEndTwistDeg,
    notcherSetupLabel,
    recommendedMinThreadEngagementMm,
    threadEngagementOk,
    totalTubeLengthMm: Number(totalTubeLengthMm.toFixed(1)),
    estimatedArmMassKg: Number(estimatedArmMassKg.toFixed(2)),
    notes,
  };
}

// ============================================================================
// 28. SQUARE-TO-ROUND TRANSITION FLAT PATTERN GENERATOR (TRUE TRIANGULATION)
// ============================================================================

export interface SquareToRoundInput {
  rectLengthMm: number; // X dimension of rectangular opening (e.g. 220 mm)
  rectWidthMm: number; // Y dimension of rectangular opening (e.g. 140 mm)
  roundDiaMm: number; // Round collar diameter (e.g. 76.2 mm / 3")
  heightMm: number; // Vertical transition height Z (e.g. 140 mm)
  offsetXMm: number; // Eccentric shift of circle center along X (0 = concentric)
  offsetYMm: number; // Eccentric shift of circle center along Y (0 = concentric)
  thicknessMm: number; // Sheet thickness (e.g. 1.5 mm)
  seamAllowanceMm: number; // Extra overlap/weld tab along end edges
  divisionsPerQuarter: number; // Facet divisions per 90° quadrant (e.g. 4, 6, 8)
  splitTwoHalves: boolean; // True = 2 symmetrical half-shells (easier to fold on brake press)
  material: 'alu-5052' | 'mild-steel' | 'ss-304';
}

export interface FlatPoint2D {
  x: number;
  y: number;
}

export interface SquareToRoundBendLine {
  from: FlatPoint2D;
  to: FlatPoint2D;
  isCornerSeam: boolean;
  trueLengthMm: number;
}

export interface SquareToRoundResult {
  // Normalized 2D flat pattern (minX = 0, minY = 0)
  outerOutline: FlatPoint2D[];
  bendLines: SquareToRoundBendLine[];
  blankWidthMm: number;
  blankHeightMm: number;
  surfaceAreaCm2: number;
  totalMassKg: number;
  rectAreaCm2: number;
  roundAreaCm2: number;
  areaRatio: number;
  maxFoldAngleDeg: number;
  piecesToCut: number;
  notes: string[];
}

function intersectCircles2D(
  p1: FlatPoint2D,
  r1: number,
  p2: FlatPoint2D,
  r2: number,
  sideSign: 1 | -1
): FlatPoint2D {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const d = Math.hypot(dx, dy);
  if (d < 1e-6) return { x: p1.x + r1, y: p1.y };
  const clampedA = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const hSq = Math.max(0, r1 * r1 - clampedA * clampedA);
  const h = Math.sqrt(hSq);
  const mx = p1.x + (clampedA * dx) / d;
  const my = p1.y + (clampedA * dy) / d;
  // Perpendicular unit vector (-dy/d, dx/d)
  const rx = (-dy / d) * h * sideSign;
  const ry = (dx / d) * h * sideSign;
  return { x: mx + rx, y: my + ry };
}

export function calculateSquareToRound(
  input: SquareToRoundInput
): SquareToRoundResult {
  const L = Math.max(30, input.rectLengthMm || 200);
  const W = Math.max(30, input.rectWidthMm || 140);
  const D = Math.max(20, input.roundDiaMm || 76.2);
  const H = Math.max(25, input.heightMm || 130);
  const offX = Math.max(-L, Math.min(L, input.offsetXMm || 0));
  const offY = Math.max(-W, Math.min(W, input.offsetYMm || 0));
  const t = Math.max(0.5, Math.min(8, input.thicknessMm || 1.5));
  const nDiv = Math.max(3, Math.min(10, Math.round(input.divisionsPerQuarter || 5)));

  const R = D / 2;
  const halfL = L / 2;
  const halfW = W / 2;

  // 3D coordinates:
  // Rectangular base on Z = 0:
  // Seam starts at midpoint of bottom edge M0 = (0, -halfW, 0)
  // Corners counter-clockwise:
  // C1 = (+halfL, -halfW, 0)  [Q4: -90°..0°]
  // C2 = (+halfL, +halfW, 0)  [Q1: 0°..90°]
  // C3 = (-halfL, +halfW, 0)  [Q2: 90°..180°]
  // C4 = (-halfL, -halfW, 0)  [Q3: 180°..270°]
  // M2 = (0, +halfW, 0) (opposite midpoint if split in 2 halves)
  type Vec3 = { x: number; y: number; z: number };
  const dist3 = (a: Vec3, b: Vec3) =>
    Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

  const circlePt = (angleRad: number): Vec3 => ({
    x: offX + R * Math.cos(angleRad),
    y: offY + R * Math.sin(angleRad),
    z: H,
  });

  // Build ordered sequence of 3D triangles forming either 180° half-pattern or 360° full pattern
  // Starting from bottom-edge midpoint M0 (0, -W/2, 0) and top circle point T0 at -90°
  const M0: Vec3 = { x: 0, y: -halfW, z: 0 };
  const C1: Vec3 = { x: halfL, y: -halfW, z: 0 };
  const C2: Vec3 = { x: halfL, y: halfW, z: 0 };
  const M2: Vec3 = { x: 0, y: halfW, z: 0 };
  const C3: Vec3 = { x: -halfL, y: halfW, z: 0 };
  const C4: Vec3 = { x: -halfL, y: -halfW, z: 0 };

  const startAngle = -Math.PI / 2; // -90 deg
  const T0 = circlePt(startAngle);

  // Maintain 2D laid-out bottom chain and top chain
  const bottom2D: FlatPoint2D[] = [];
  const top2D: FlatPoint2D[] = [];
  const bendLines: SquareToRoundBendLine[] = [];

  // Place initial seam vertical: B0 = (0, 0), T0 = (0, dist(M0, T0))
  const seam0Len = dist3(M0, T0);
  let curB3: Vec3 = M0;
  let curT3: Vec3 = T0;
  let curB2: FlatPoint2D = { x: 0, y: 0 };
  let curT2: FlatPoint2D = { x: 0, y: seam0Len };

  bottom2D.push(curB2);
  top2D.push(curT2);

  // Helper: advance bottom vertex from curB3 -> nextB3 while keeping curT3 fixed
  // We lay out moving to the RIGHT (+x), so with vector curB2 -> curT2 pointing UP,
  // the new point lies to the RIGHT (sideSign = -1 for right of curB2->curT2).
  const stepBottom = (nextB3: Vec3, isCornerSeam: boolean) => {
    const rFromB = dist3(curB3, nextB3);
    const rFromT = dist3(curT3, nextB3);
    const nextB2 = intersectCircles2D(curB2, rFromB, curT2, rFromT, -1);
    bottom2D.push(nextB2);
    bendLines.push({
      from: nextB2,
      to: curT2,
      isCornerSeam,
      trueLengthMm: Number(rFromT.toFixed(1)),
    });
    curB3 = nextB3;
    curB2 = nextB2;
  };

  // Helper: advance top circle vertex from curT3 -> nextT3 while keeping curB3 fixed
  // New top point lies to the RIGHT of curB2 -> curT2 (sideSign = -1)
  const stepTop = (nextT3: Vec3, isCornerSeam: boolean) => {
    const rFromB = dist3(curB3, nextT3);
    const rFromT = dist3(curT3, nextT3);
    const nextT2 = intersectCircles2D(curB2, rFromB, curT2, rFromT, -1);
    top2D.push(nextT2);
    bendLines.push({
      from: curB2,
      to: nextT2,
      isCornerSeam,
      trueLengthMm: Number(rFromB.toFixed(1)),
    });
    curT3 = nextT3;
    curT2 = nextT2;
  };

  // Quadrant 1 of layout: M0 -> C1, then fan circle from -90° to 0°
  stepBottom(C1, true);
  for (let i = 1; i <= nDiv; i++) {
    const ang = -Math.PI / 2 + (i / nDiv) * (Math.PI / 2);
    stepTop(circlePt(ang), i === nDiv);
  }

  // Side face: C1 -> C2
  stepBottom(C2, true);
  // Quadrant 2 of layout: fan circle from 0° to 90°
  for (let i = 1; i <= nDiv; i++) {
    const ang = (i / nDiv) * (Math.PI / 2);
    stepTop(circlePt(ang), i === nDiv);
  }

  if (input.splitTwoHalves) {
    // Close half-pattern at midpoint M2 (0, +W/2, 0)
    stepBottom(M2, true);
  } else {
    // Continue around full 360° wrap: C2 -> C3, fan 90°..180°, C3 -> C4, fan 180°..270°, C4 -> M0
    stepBottom(C3, true);
    for (let i = 1; i <= nDiv; i++) {
      const ang = Math.PI / 2 + (i / nDiv) * (Math.PI / 2);
      stepTop(circlePt(ang), i === nDiv);
    }
    stepBottom(C4, true);
    for (let i = 1; i <= nDiv; i++) {
      const ang = Math.PI + (i / nDiv) * (Math.PI / 2);
      stepTop(circlePt(ang), i === nDiv);
    }
    stepBottom(M0, true);
  }

  // Combine into closed polygon: bottom2D forward, then top2D reversed
  // Optional seam lap/weld flange along start seam (bottom2D[0] -> top2D[0]) and end seam (bottom2D[last] -> top2D[last])
  const seamMm = Math.max(0, Math.min(35, input.seamAllowanceMm || 0));
  const rawPoly: FlatPoint2D[] = [];
  const seamLines: SquareToRoundBendLine[] = [];

  if (seamMm > 0.2) {
    // Start seam vector b0 -> t0
    const b0 = bottom2D[0];
    const t0 = top2D[0];
    const d0 = Math.hypot(t0.x - b0.x, t0.y - b0.y) || 1;
    // Outward normal to the left of b0->t0 is (-dy/d, dx/d)
    const nx0 = -(t0.y - b0.y) / d0;
    const ny0 = (t0.x - b0.x) / d0;
    const b0Tab = { x: b0.x + nx0 * seamMm, y: b0.y + ny0 * seamMm };
    const t0Tab = { x: t0.x + nx0 * seamMm, y: t0.y + ny0 * seamMm };

    // End seam vector bN -> tN
    const bN = bottom2D[bottom2D.length - 1];
    const tN = top2D[top2D.length - 1];
    const dN = Math.hypot(tN.x - bN.x, tN.y - bN.y) || 1;
    // Outward normal to the right of bN->tN is (dy/d, -dx/d)
    const nxN = (tN.y - bN.y) / dN;
    const nyN = -(tN.x - bN.x) / dN;
    const bNTab = { x: bN.x + nxN * seamMm, y: bN.y + nyN * seamMm };
    const tNTab = { x: tN.x + nxN * seamMm, y: tN.y + nyN * seamMm };

    rawPoly.push(b0Tab, ...bottom2D, bNTab, tNTab, ...[...top2D].reverse(), t0Tab);
    seamLines.push(
      { from: b0, to: t0, isCornerSeam: true, trueLengthMm: Number(d0.toFixed(1)) },
      { from: bN, to: tN, isCornerSeam: true, trueLengthMm: Number(dN.toFixed(1)) }
    );
  } else {
    rawPoly.push(...bottom2D, ...[...top2D].reverse());
  }

  const allBends = [...bendLines, ...seamLines];

  // Normalize so minX = 0, minY = 0
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of rawPoly) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }

  const normPt = (p: FlatPoint2D): FlatPoint2D => ({
    x: Number((p.x - minX).toFixed(2)),
    y: Number((p.y - minY).toFixed(2)),
  });

  const outerOutline = rawPoly.map(normPt);
  const normBends = allBends.map((b) => ({
    ...b,
    from: normPt(b.from),
    to: normPt(b.to),
  }));

  // Compute polygon area via shoelace formula
  let areaMm2 = 0;
  for (let i = 0; i < outerOutline.length; i++) {
    const a = outerOutline[i];
    const b = outerOutline[(i + 1) % outerOutline.length];
    areaMm2 += a.x * b.y - b.x * a.y;
  }
  const singlePieceAreaMm2 = Math.abs(areaMm2) / 2;
  const piecesToCut = input.splitTwoHalves ? 2 : 1;
  const totalSurfaceMm2 = singlePieceAreaMm2 * piecesToCut;

  const density =
    input.material === 'alu-5052' ? 2680 : input.material === 'ss-304' ? 8000 : 7850;
  const totalMassKg = (totalSurfaceMm2 * t * density) / 1_000_000_000;

  const rectAreaCm2 = (L * W) / 100;
  const roundAreaCm2 = (Math.PI * R * R) / 100;
  const areaRatio = rectAreaCm2 / Math.max(0.1, roundAreaCm2);

  // Approximate press-brake corner bend angle per facet
  const maxFoldAngleDeg = Number((90 / nDiv).toFixed(1));

  const notes: string[] = [];
  if (input.splitTwoHalves && (Math.abs(offX) > 0.1 || Math.abs(offY) > 0.1)) {
    notes.push(
      'Eccentric offset detected: For asymmetric offsets (X ≠ 0), switch to Single Full-Wrap or mirror the second half when folding.'
    );
  }
  notes.push(
    `Press-brake forming: Bump-bend each dashed radial corner line ~${maxFoldAngleDeg}° (${nDiv} hits per 90° corner) using a narrow gooseneck or radius punch.`
  );
  if (seamMm > 0.2) {
    notes.push(
      `Includes ${seamMm.toFixed(1)} mm lap/weld seam flange along both join edges (dashed fold lines mark the net seam joint).`
    );
  }
  if (areaRatio > 2.2) {
    notes.push(
      `High area contraction (${areaRatio.toFixed(2)}:1): Keep transition height ≥ 0.7× max opening width to minimize flow separation in radiator/intercooler ducts.`
    );
  }

  return {
    outerOutline,
    bendLines: normBends,
    blankWidthMm: Number((maxX - minX).toFixed(1)),
    blankHeightMm: Number((maxY - minY).toFixed(1)),
    surfaceAreaCm2: Number((totalSurfaceMm2 / 100).toFixed(1)),
    totalMassKg: Number(totalMassKg.toFixed(2)),
    rectAreaCm2: Number(rectAreaCm2.toFixed(1)),
    roundAreaCm2: Number(roundAreaCm2.toFixed(1)),
    areaRatio: Number(areaRatio.toFixed(2)),
    maxFoldAngleDeg,
    piecesToCut,
    notes,
  };
}

// ============================================================================
// 29. CHASSIS GUSSET & DIMPLE-DIE DESIGNER
// ============================================================================

export interface ChassisGussetInput {
  legAMm: number; // Horizontal leg length along tube A (e.g. 120 mm)
  legBMm: number; // Vertical/angled leg length along tube B (e.g. 120 mm)
  includedAngleDeg: number; // Corner angle between tubes (e.g. 90°, range 45–135°)
  cornerReliefMm: number; // 45° corner clip to clear existing weld bead (e.g. 12 mm)
  thicknessMm: number; // Plate gauge (e.g. 2.0 mm or 3.0 mm)
  dimpleHoleDiaMm: number; // Punch hole diameter (e.g. 25.4 mm / 1")
  dimpleCount: number; // 0 to 4 dimple-die holes
  dimpleSpacingMode?: 'auto' | 'custom'; // Auto-balance or explicit center-to-center spacing
  dimpleSpacingMm?: number; // Custom center-to-center spacing along hypotenuse axis
  minRequiredEdgeDistanceMm?: number; // Minimum edge margin (defaults to max(6, 2.5*t))
  addStiffeningFlange: boolean; // Optional folded 90° lip along hypotenuse
  flangeWidthMm: number; // Target folded lip height (e.g. 15 mm)
  material: 'mild-steel' | '4130-chromoly' | 'alu-5052';
}

export interface DimpleHoleCoord {
  x: number;
  y: number;
  diaMm: number;
  flareOdMm: number;
}

export interface ChassisGussetResult {
  outline: FlatPoint2D[]; // Flat blank outline (including optional bend flange)
  bendLine: { from: FlatPoint2D; to: FlatPoint2D } | null;
  hypotenuseLengthMm: number;
  holes: DimpleHoleCoord[];
  holePitchMm: number; // Center-to-center spacing between adjacent holes
  minHoleWebClearanceMm: number; // Flare-to-flare web gap between adjacent dimples
  minEdgeClearanceMm: number;
  recommendedEdgeClearanceMm: number;
  edgeClearanceOk: boolean;
  webClearanceOk: boolean;
  flangeFlatExtensionMm: number;
  blankWidthMm: number;
  blankHeightMm: number;
  solidMassGrams: number;
  finalMassGrams: number;
  weightSavedPct: number;
  notes: string[];
}

export function calculateChassisGusset(
  input: ChassisGussetInput
): ChassisGussetResult {
  const legA = Math.max(40, Math.min(350, input.legAMm || 120));
  const legB = Math.max(40, Math.min(350, input.legBMm || 120));
  const angDeg = Math.max(45, Math.min(135, input.includedAngleDeg || 90));
  const angRad = (angDeg * Math.PI) / 180;
  const relief = Math.max(0, Math.min(Math.min(legA, legB) * 0.35, input.cornerReliefMm ?? 12));
  const t = Math.max(1.0, Math.min(6.0, input.thicknessMm || 2.0));
  const holeDia = Math.max(10, Math.min(65, input.dimpleHoleDiaMm || 25.4));
  const count = Math.max(0, Math.min(4, Math.round(input.dimpleCount ?? 3)));
  const flangeW = input.addStiffeningFlange ? Math.max(8, Math.min(35, input.flangeWidthMm || 15)) : 0;
  // Approximate 90° sheet-metal bend deduction split: flat extension beyond hypotenuse bend tangent
  const flangeFlatExtensionMm = flangeW > 0 ? Math.max(6, Number((flangeW - 0.45 * t).toFixed(2))) : 0;

  // Base triangle vertices:
  // Origin O = (0, 0)
  // P_A = (legA, 0)
  // P_B = (legB * cos(ang), legB * sin(ang))
  const pA: FlatPoint2D = { x: legA, y: 0 };
  const pB: FlatPoint2D = { x: legB * Math.cos(angRad), y: legB * Math.sin(angRad) };

  // Weld relief clipped corner points
  const rA: FlatPoint2D = { x: relief, y: 0 };
  const rB: FlatPoint2D = { x: relief * Math.cos(angRad), y: relief * Math.sin(angRad) };

  const hypDx = pB.x - pA.x;
  const hypDy = pB.y - pA.y;
  const hypotenuseLengthMm = Math.hypot(hypDx, hypDy);

  // Outward normal from hypotenuse (away from origin)
  const midHyp = { x: (pA.x + pB.x) / 2, y: (pA.y + pB.y) / 2 };
  let nx = hypDy / hypotenuseLengthMm;
  let ny = -hypDx / hypotenuseLengthMm;
  if (nx * midHyp.x + ny * midHyp.y < 0) {
    nx = -nx;
    ny = -ny;
  }

  // Optional 90° stiffening flange along hypotenuse (with corner setback so it folds cleanly)
  let rawOutline: FlatPoint2D[];
  let rawBendLine: { from: FlatPoint2D; to: FlatPoint2D } | null = null;

  if (flangeW > 0) {
    const trim = Math.min(10, hypotenuseLengthMm * 0.1);
    const ux = hypDx / hypotenuseLengthMm;
    const uy = hypDy / hypotenuseLengthMm;
    const fStart: FlatPoint2D = { x: pA.x + ux * trim, y: pA.y + uy * trim };
    const fEnd: FlatPoint2D = { x: pB.x - ux * trim, y: pB.y - uy * trim };
    const fOuterStart: FlatPoint2D = {
      x: fStart.x + nx * flangeFlatExtensionMm,
      y: fStart.y + ny * flangeFlatExtensionMm,
    };
    const fOuterEnd: FlatPoint2D = {
      x: fEnd.x + nx * flangeFlatExtensionMm,
      y: fEnd.y + ny * flangeFlatExtensionMm,
    };
    rawBendLine = { from: fStart, to: fEnd };
    rawOutline =
      relief > 0.1
        ? [rA, pA, fStart, fOuterStart, fOuterEnd, fEnd, pB, rB]
        : [{ x: 0, y: 0 }, pA, fStart, fOuterStart, fOuterEnd, fEnd, pB];
  } else {
    rawOutline = relief > 0.1 ? [rA, pA, pB, rB] : [{ x: 0, y: 0 }, pA, pB];
  }

  // Place dimple-die holes along a balanced inner line parallel to the hypotenuse (shifted toward origin)
  const holes: DimpleHoleCoord[] = [];
  const flareOdMm = Number((holeDia + Math.max(7, t * 3.5)).toFixed(1));
  let holePitchMm = 0;

  if (count > 0) {
    const centroid = { x: (pA.x + pB.x) / 3, y: (pA.y + pB.y) / 3 };
    if (count === 1) {
      holes.push({ x: centroid.x, y: centroid.y, diaMm: holeDia, flareOdMm });
    } else {
      const ux = hypDx / hypotenuseLengthMm;
      const uy = hypDy / hypotenuseLengthMm;
      const autoSpan = Math.min(hypotenuseLengthMm * 0.46, (count - 1) * (flareOdMm + 8));
      const customPitch = Math.max(holeDia + 4, input.dimpleSpacingMm ?? flareOdMm + 8);
      const span =
        input.dimpleSpacingMode === 'custom'
          ? Math.min(hypotenuseLengthMm * 0.85, (count - 1) * customPitch)
          : autoSpan;
      holePitchMm = span / (count - 1);
      for (let i = 0; i < count; i++) {
        const frac = i / (count - 1) - 0.5;
        holes.push({
          x: centroid.x + ux * frac * span,
          y: centroid.y + uy * frac * span,
          diaMm: holeDia,
          flareOdMm,
        });
      }
    }
  }

  // Compute minimum distance from each hole flare edge to the 3 triangle edges (and weld relief clip)
  const pointToSegDist = (p: FlatPoint2D, a: FlatPoint2D, b: FlatPoint2D) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l2 = dx * dx + dy * dy;
    if (l2 < 1e-6) return Math.hypot(p.x - a.x, p.y - a.y);
    const s = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
    return Math.hypot(p.x - (a.x + s * dx), p.y - (a.y + s * dy));
  };

  let minEdgeClearanceMm = 999;
  const origin: FlatPoint2D = { x: 0, y: 0 };
  for (const h of holes) {
    const d1 = pointToSegDist(h, origin, pA) - flareOdMm / 2;
    const d2 = pointToSegDist(h, origin, pB) - flareOdMm / 2;
    const d3 = pointToSegDist(h, pA, pB) - flareOdMm / 2;
    const dRelief = relief > 0.1 ? pointToSegDist(h, rA, rB) - flareOdMm / 2 : 999;
    minEdgeClearanceMm = Math.min(minEdgeClearanceMm, d1, d2, d3, dRelief);
  }
  if (holes.length === 0) minEdgeClearanceMm = Math.min(legA, legB) * 0.25;

  const recommendedEdgeClearanceMm = Number(
    Math.max(4, input.minRequiredEdgeDistanceMm ?? Math.max(6, t * 2.5)).toFixed(1)
  );
  const edgeClearanceOk = minEdgeClearanceMm >= recommendedEdgeClearanceMm;

  const minHoleWebClearanceMm =
    holes.length > 1 ? Number((holePitchMm - flareOdMm).toFixed(1)) : minEdgeClearanceMm;
  const webClearanceOk = holes.length <= 1 || minHoleWebClearanceMm >= Math.max(5, t * 2);

  // Normalize coordinates so minX = 0, minY = 0
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of rawOutline) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }

  const normPt = (p: FlatPoint2D): FlatPoint2D => ({
    x: Number((p.x - minX).toFixed(2)),
    y: Number((p.y - minY).toFixed(2)),
  });

  const outline = rawOutline.map(normPt);
  const bendLine = rawBendLine
    ? { from: normPt(rawBendLine.from), to: normPt(rawBendLine.to) }
    : null;
  const normHoles = holes.map((h) => ({
    ...h,
    x: Number((h.x - minX).toFixed(2)),
    y: Number((h.y - minY).toFixed(2)),
  }));

  // Area & weight
  let solidAreaMm2 = 0;
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i];
    const b = outline[(i + 1) % outline.length];
    solidAreaMm2 += a.x * b.y - b.x * a.y;
  }
  solidAreaMm2 = Math.abs(solidAreaMm2) / 2;
  const holesAreaMm2 = count * Math.PI * Math.pow(holeDia / 2, 2);
  const netAreaMm2 = Math.max(10, solidAreaMm2 - holesAreaMm2);

  const density = input.material === 'alu-5052' ? 2680 : 7850;
  const solidMassGrams = (solidAreaMm2 * t * density) / 1_000_000;
  const finalMassGrams = (netAreaMm2 * t * density) / 1_000_000;
  const weightSavedPct =
    solidAreaMm2 > 0 ? ((solidAreaMm2 - netAreaMm2) / solidAreaMm2) * 100 : 0;

  const notes: string[] = [];
  if (!edgeClearanceOk) {
    notes.push(
      `Edge distance (${minEdgeClearanceMm.toFixed(1)} mm from flare OD) is below target minimum (${recommendedEdgeClearanceMm} mm). Reduce hole diameter, adjust hole spacing, or increase leg lengths.`
    );
  }
  if (!webClearanceOk) {
    notes.push(
      `Flare-to-flare web spacing (${minHoleWebClearanceMm.toFixed(1)} mm) is too tight — increase dimple spacing or reduce hole count so die bells don't overlap.`
    );
  }
  notes.push(
    `Punch/laser pilot holes at Ø${holeDia.toFixed(1)} mm before flaring with a ${holeDia.toFixed(1)} mm dimple die (flared OD ~Ø${flareOdMm} mm).`
  );
  if (input.addStiffeningFlange) {
    notes.push(
      `Fold the ${flangeW} mm hypotenuse lip (${flangeFlatExtensionMm.toFixed(1)} mm flat extension beyond bend line) to 90° AFTER dimple-die pressing so the die clears the flange.`
    );
  }

  return {
    outline,
    bendLine,
    hypotenuseLengthMm: Number(hypotenuseLengthMm.toFixed(1)),
    holes: normHoles,
    holePitchMm: Number(holePitchMm.toFixed(1)),
    minHoleWebClearanceMm: Number(minHoleWebClearanceMm.toFixed(1)),
    minEdgeClearanceMm: Number(minEdgeClearanceMm.toFixed(1)),
    recommendedEdgeClearanceMm,
    edgeClearanceOk,
    webClearanceOk,
    flangeFlatExtensionMm,
    blankWidthMm: Number((maxX - minX).toFixed(1)),
    blankHeightMm: Number((maxY - minY).toFixed(1)),
    solidMassGrams: Number(solidMassGrams.toFixed(1)),
    finalMassGrams: Number(finalMassGrams.toFixed(1)),
    weightSavedPct: Number(weightSavedPct.toFixed(1)),
    notes,
  };
}

// ============================================================================
// 30. MATERIAL ORDER & JOB QUOTE ESTIMATOR
// ============================================================================

export type QuoteCategory =
  | 'tube-stock'
  | 'sheet-plate'
  | 'billet-bar'
  | 'hardware-an'
  | 'consumables'
  | 'labour';

export interface QuoteLineItem {
  id: string;
  category: QuoteCategory;
  description: string;
  qty: number;
  unitLabel: string;
  unitCost: number;
  unitWeightKg: number;
}

export interface JobQuoteInput {
  quoteRef: string;
  jobTitle: string;
  customerName: string;
  currency: '£' | '$' | '€';
  materialMarkupPct: number;
  taxPct: number;
  shopHourlyRate: number;
  notes: string;
  items: QuoteLineItem[];
  charityMode?: boolean;
  donatedLabourPct?: number;
  charityName?: string;
}

export interface JobQuoteResult {
  materialsCostRaw: number;
  materialsWithMarkup: number;
  labourSubtotal: number;
  subtotalExTax: number;
  taxAmount: number;
  grandTotal: number;
  donatedLabourAmount: number;
  netChargeableLabour: number;
  netSubtotalExTax: number;
  netTaxAmount: number;
  netGrandTotal: number;
  totalWeightKg: number;
  totalLabourHours: number;
  categoryTotals: Record<QuoteCategory, number>;
}

export function calculateJobQuote(input: JobQuoteInput): JobQuoteResult {
  const markupMult = 1 + Math.max(0, input.materialMarkupPct || 0) / 100;
  const taxRate = Math.max(0, input.taxPct || 0) / 100;

  const categoryTotals: Record<QuoteCategory, number> = {
    'tube-stock': 0,
    'sheet-plate': 0,
    'billet-bar': 0,
    'hardware-an': 0,
    consumables: 0,
    labour: 0,
  };

  let materialsCostRaw = 0;
  let labourSubtotal = 0;
  let totalWeightKg = 0;
  let totalLabourHours = 0;

  for (const item of input.items) {
    const qty = Math.max(0, item.qty || 0);
    const cost = Math.max(0, item.unitCost || 0);
    const line = qty * cost;
    categoryTotals[item.category] += line;
    totalWeightKg += qty * Math.max(0, item.unitWeightKg || 0);
    if (item.category === 'labour') {
      labourSubtotal += line;
      totalLabourHours += qty;
    } else {
      materialsCostRaw += line;
    }
  }

  const materialsWithMarkup = materialsCostRaw * markupMult;
  const subtotalExTax = materialsWithMarkup + labourSubtotal;
  const taxAmount = subtotalExTax * taxRate;
  const grandTotal = subtotalExTax + taxAmount;

  const donateFrac = input.charityMode
    ? Math.max(0, Math.min(100, input.donatedLabourPct ?? 100)) / 100
    : 0;
  const donatedLabourAmount = labourSubtotal * donateFrac;
  const netChargeableLabour = Math.max(0, labourSubtotal - donatedLabourAmount);
  const netSubtotalExTax = materialsWithMarkup + netChargeableLabour;
  const netTaxAmount = netSubtotalExTax * taxRate;
  const netGrandTotal = netSubtotalExTax + netTaxAmount;

  return {
    materialsCostRaw: Number(materialsCostRaw.toFixed(2)),
    materialsWithMarkup: Number(materialsWithMarkup.toFixed(2)),
    labourSubtotal: Number(labourSubtotal.toFixed(2)),
    subtotalExTax: Number(subtotalExTax.toFixed(2)),
    taxAmount: Number(taxAmount.toFixed(2)),
    grandTotal: Number(grandTotal.toFixed(2)),
    donatedLabourAmount: Number(donatedLabourAmount.toFixed(2)),
    netChargeableLabour: Number(netChargeableLabour.toFixed(2)),
    netSubtotalExTax: Number(netSubtotalExTax.toFixed(2)),
    netTaxAmount: Number(netTaxAmount.toFixed(2)),
    netGrandTotal: Number(netGrandTotal.toFixed(2)),
    totalWeightKg: Number(totalWeightKg.toFixed(2)),
    totalLabourHours: Number(totalLabourHours.toFixed(1)),
    categoryTotals,
  };
}

// ============================================================================
// COMBINED WORKSPACE STATE & DEFAULTS (REFS 26–30)
// ============================================================================

export interface WorkshopFabState {
  stockCut: StockCutOptimizerInput;
  wishbone: WishboneJigInput;
  squareToRound: SquareToRoundInput;
  gusset: ChassisGussetInput;
  jobQuote: JobQuoteInput;
}

export function createDefaultWorkshopFabState(): WorkshopFabState {
  return {
    stockCut: {
      materialName: 'T45 / 4130 Chromoly Round Tube',
      tubeOdMm: 45,
      tubeWallMm: 2.5,
      densityKgM3: 7850,
      stockLengthMm: 6000,
      sawKerfMm: 2.4,
      endTrimMm: 20,
      cuts: [
        { id: 'c1', label: 'Main Hoop', lengthMm: 3420, qty: 1 },
        { id: 'c2', label: 'Front Legs (L/R)', lengthMm: 2180, qty: 2 },
        { id: 'c3', label: 'Rear Backstays', lengthMm: 1240, qty: 2 },
        { id: 'c4', label: 'Door Bars (X-pair)', lengthMm: 1180, qty: 4 },
        { id: 'c5', label: 'Harness Bar', lengthMm: 1120, qty: 1 },
        { id: 'c6', label: 'Main Diagonal', lengthMm: 1380, qty: 1 },
      ],
      clrMm: 135,
      springbackPct: 3.5,
      lraBends: [
        { id: 'b1', straightBeforeMm: 420, bendAngleDeg: 78, rotationDeg: 0 },
        { id: 'b2', straightBeforeMm: 980, bendAngleDeg: 78, rotationDeg: 0 },
      ],
      lraTrailingMm: 420,
    },
    wishbone: {
      mode: 'a-arm-wishbone',
      hardwarePresetId: 'half-20',
      outerEndType: 'spherical-cup',
      innerPivotSpreadMm: 310,
      armReachLengthMm: 335,
      apexOffsetMm: 18,
      tubeOdMm: 25.4,
      tubeWallMm: 2.0,
      innerRoseJointCenterMm: 28.0,
      innerLocknutMm: 7.9,
      innerThreadAdjustMm: 3.0,
      innerWeldBungCollarMm: 9.5,
      outerJointCenterMm: 32.0,
      outerLocknutMm: 0,
      outerThreadAdjustMm: 0,
      outerWeldBungCollarMm: 0,
      innerJointCenterToTubeMm: 48.4,
      outerJointCenterToTubeMm: 32.0,
      boltDiaMm: 12.7,
      threadEngagementMm: 22,
      innerClockingDeg: 0,
      outerEndClockingDeg: 90,
      material: '4130-chromoly',
    },
    squareToRound: {
      rectLengthMm: 220,
      rectWidthMm: 130,
      roundDiaMm: 89,
      heightMm: 140,
      offsetXMm: 0,
      offsetYMm: 0,
      thicknessMm: 1.5,
      seamAllowanceMm: 0,
      divisionsPerQuarter: 5,
      splitTwoHalves: true,
      material: 'alu-5052',
    },
    gusset: {
      legAMm: 125,
      legBMm: 125,
      includedAngleDeg: 90,
      cornerReliefMm: 14,
      thicknessMm: 2.0,
      dimpleHoleDiaMm: 25.4,
      dimpleCount: 3,
      dimpleSpacingMode: 'auto',
      dimpleSpacingMm: 42,
      minRequiredEdgeDistanceMm: 6.0,
      addStiffeningFlange: false,
      flangeWidthMm: 14,
      material: 'mild-steel',
    },
    jobQuote: {
      quoteRef: 'FM-2026-014',
      jobTitle: 'Escort Mk2 Gr.4 Cage & Dry-Sump Fab',
      customerName: 'Workshop Build #14',
      currency: '£',
      materialMarkupPct: 15,
      taxPct: 20,
      shopHourlyRate: 65,
      charityMode: false,
      donatedLabourPct: 100,
      charityName: 'Motorsport Charity Build Fund',
      notes: 'Includes TIG welding, notch fitting, and primer coat on bare steel. Validity: 30 days.',
      items: [
        { id: 'q1', category: 'tube-stock', description: '45×2.5mm T45 Seamless Tube (6m sticks)', qty: 3, unitLabel: 'sticks', unitCost: 145, unitWeightKg: 15.7 },
        { id: 'q2', category: 'sheet-plate', description: '2.0mm 5052-H32 Alu Sheet (1250×1250)', qty: 1, unitLabel: 'sheet', unitCost: 78, unitWeightKg: 8.4 },
        { id: 'q3', category: 'hardware-an', description: 'AN-12 Weld Bungs, Fittings & Braided Hose', qty: 6, unitLabel: 'pcs', unitCost: 18, unitWeightKg: 0.15 },
        { id: 'q4', category: 'consumables', description: 'Argon Shielding Gas, ER70S-2 / 4043 Filler & Abrasive Discs', qty: 1, unitLabel: 'lot', unitCost: 65, unitWeightKg: 1.0 },
        { id: 'q5', category: 'labour', description: 'Fabrication, Bending, Notching & TIG Welding', qty: 18, unitLabel: 'hrs', unitCost: 65, unitWeightKg: 0 },
      ],
    },
  };
}
