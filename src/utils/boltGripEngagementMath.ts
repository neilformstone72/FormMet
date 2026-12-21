import { UnitSystem } from '../types/engineering';
import { VerifiedEquationItem } from './equationsCatalog';

export type BoltGripStandard = 'iso-4014' | 'asme-b1821' | 'an-grip';
export type BoltNutStyle = 'standard-hex' | 'nyloc' | 'jam' | 'tapped-blind';
export type TappedParentMaterial = 'steel-ht' | 'steel-mild' | 'cast-iron' | 'aluminium-6061';

export interface BoltSizeCatalogEntry {
  id: string;
  standard: BoltGripStandard;
  label: string;
  nominalDiaMm: number;
  pitchMm: number;
  tensileStressAreaMm2: number;
  shankAreaMm2: number;
  minorDiaMm: number;
  pitchDiaMm: number;
  standardNutThickMm: number;
  nylocNutThickMm: number;
  jamNutThickMm: number;
  washerThickMm: number;
  // For AN / close-tolerance grip-selected bolts, thread length b is fixed per size
  anThreadLenMm?: number;
  anBoltUtsMpa?: number;
}

export const BOLT_GRIP_SIZES: BoltSizeCatalogEntry[] = [
  // ISO Metric (ISO 4014 / DIN 931 & ISO 4032 / DIN 985 / ISO 4035 / ISO 7089)
  {
    id: 'M6x1.0',
    standard: 'iso-4014',
    label: 'M6 × 1.0',
    nominalDiaMm: 6.0,
    pitchMm: 1.0,
    tensileStressAreaMm2: 20.1,
    shankAreaMm2: 28.27,
    minorDiaMm: 4.773,
    pitchDiaMm: 5.35,
    standardNutThickMm: 5.2,
    nylocNutThickMm: 6.0,
    jamNutThickMm: 3.2,
    washerThickMm: 1.6,
  },
  {
    id: 'M8x1.25',
    standard: 'iso-4014',
    label: 'M8 × 1.25',
    nominalDiaMm: 8.0,
    pitchMm: 1.25,
    tensileStressAreaMm2: 36.6,
    shankAreaMm2: 50.27,
    minorDiaMm: 6.466,
    pitchDiaMm: 7.188,
    standardNutThickMm: 6.8,
    nylocNutThickMm: 8.0,
    jamNutThickMm: 4.0,
    washerThickMm: 1.6,
  },
  {
    id: 'M10x1.5',
    standard: 'iso-4014',
    label: 'M10 × 1.5 (Coarse)',
    nominalDiaMm: 10.0,
    pitchMm: 1.5,
    tensileStressAreaMm2: 58.0,
    shankAreaMm2: 78.54,
    minorDiaMm: 8.16,
    pitchDiaMm: 9.026,
    standardNutThickMm: 8.4,
    nylocNutThickMm: 10.0,
    jamNutThickMm: 5.0,
    washerThickMm: 2.0,
  },
  {
    id: 'M10x1.25',
    standard: 'iso-4014',
    label: 'M10 × 1.25 (Fine)',
    nominalDiaMm: 10.0,
    pitchMm: 1.25,
    tensileStressAreaMm2: 61.2,
    shankAreaMm2: 78.54,
    minorDiaMm: 8.466,
    pitchDiaMm: 9.188,
    standardNutThickMm: 8.4,
    nylocNutThickMm: 10.0,
    jamNutThickMm: 5.0,
    washerThickMm: 2.0,
  },
  {
    id: 'M12x1.75',
    standard: 'iso-4014',
    label: 'M12 × 1.75 (Coarse)',
    nominalDiaMm: 12.0,
    pitchMm: 1.75,
    tensileStressAreaMm2: 84.3,
    shankAreaMm2: 113.1,
    minorDiaMm: 9.853,
    pitchDiaMm: 10.863,
    standardNutThickMm: 10.8,
    nylocNutThickMm: 12.0,
    jamNutThickMm: 6.0,
    washerThickMm: 2.5,
  },
  {
    id: 'M12x1.5',
    standard: 'iso-4014',
    label: 'M12 × 1.5 (Fine)',
    nominalDiaMm: 12.0,
    pitchMm: 1.5,
    tensileStressAreaMm2: 88.1,
    shankAreaMm2: 113.1,
    minorDiaMm: 10.16,
    pitchDiaMm: 11.026,
    standardNutThickMm: 10.8,
    nylocNutThickMm: 12.0,
    jamNutThickMm: 6.0,
    washerThickMm: 2.5,
  },
  {
    id: 'M14x1.5',
    standard: 'iso-4014',
    label: 'M14 × 1.5',
    nominalDiaMm: 14.0,
    pitchMm: 1.5,
    tensileStressAreaMm2: 124.6,
    shankAreaMm2: 153.94,
    minorDiaMm: 12.16,
    pitchDiaMm: 13.026,
    standardNutThickMm: 12.8,
    nylocNutThickMm: 14.0,
    jamNutThickMm: 7.0,
    washerThickMm: 2.5,
  },
  {
    id: 'M16x2.0',
    standard: 'iso-4014',
    label: 'M16 × 2.0',
    nominalDiaMm: 16.0,
    pitchMm: 2.0,
    tensileStressAreaMm2: 157.0,
    shankAreaMm2: 201.06,
    minorDiaMm: 13.546,
    pitchDiaMm: 14.701,
    standardNutThickMm: 14.8,
    nylocNutThickMm: 16.0,
    jamNutThickMm: 8.0,
    washerThickMm: 3.0,
  },
  {
    id: 'M20x2.5',
    standard: 'iso-4014',
    label: 'M20 × 2.5',
    nominalDiaMm: 20.0,
    pitchMm: 2.5,
    tensileStressAreaMm2: 245.0,
    shankAreaMm2: 314.16,
    minorDiaMm: 16.933,
    pitchDiaMm: 18.376,
    standardNutThickMm: 18.0,
    nylocNutThickMm: 20.0,
    jamNutThickMm: 10.0,
    washerThickMm: 3.0,
  },

  // Imperial ASME B18.2.1 Hex Cap Screws (UNF & UNC)
  {
    id: '1/4-28',
    standard: 'asme-b1821',
    label: '1/4"-28 UNF',
    nominalDiaMm: 6.35,
    pitchMm: 25.4 / 28,
    tensileStressAreaMm2: 23.46,
    shankAreaMm2: 31.67,
    minorDiaMm: 5.236,
    pitchDiaMm: 5.761,
    standardNutThickMm: 5.56,
    nylocNutThickMm: 8.33,
    jamNutThickMm: 3.97,
    washerThickMm: 1.65,
  },
  {
    id: '5/16-24',
    standard: 'asme-b1821',
    label: '5/16"-24 UNF',
    nominalDiaMm: 7.9375,
    pitchMm: 25.4 / 24,
    tensileStressAreaMm2: 37.44,
    shankAreaMm2: 49.48,
    minorDiaMm: 6.64,
    pitchDiaMm: 7.25,
    standardNutThickMm: 6.75,
    nylocNutThickMm: 9.12,
    jamNutThickMm: 4.76,
    washerThickMm: 1.65,
  },
  {
    id: '3/8-24',
    standard: 'asme-b1821',
    label: '3/8"-24 UNF',
    nominalDiaMm: 9.525,
    pitchMm: 25.4 / 24,
    tensileStressAreaMm2: 56.66,
    shankAreaMm2: 71.26,
    minorDiaMm: 8.227,
    pitchDiaMm: 8.838,
    standardNutThickMm: 8.33,
    nylocNutThickMm: 11.5,
    jamNutThickMm: 5.56,
    washerThickMm: 1.65,
  },
  {
    id: '7/16-20',
    standard: 'asme-b1821',
    label: '7/16"-20 UNF',
    nominalDiaMm: 11.1125,
    pitchMm: 25.4 / 20,
    tensileStressAreaMm2: 76.57,
    shankAreaMm2: 96.99,
    minorDiaMm: 9.555,
    pitchDiaMm: 10.287,
    standardNutThickMm: 9.53,
    nylocNutThickMm: 11.9,
    jamNutThickMm: 6.35,
    washerThickMm: 1.65,
  },
  {
    id: '1/2-20',
    standard: 'asme-b1821',
    label: '1/2"-20 UNF',
    nominalDiaMm: 12.7,
    pitchMm: 25.4 / 20,
    tensileStressAreaMm2: 103.18,
    shankAreaMm2: 126.68,
    minorDiaMm: 11.142,
    pitchDiaMm: 11.874,
    standardNutThickMm: 11.11,
    nylocNutThickMm: 15.08,
    jamNutThickMm: 7.94,
    washerThickMm: 2.38,
  },
  {
    id: '5/8-18',
    standard: 'asme-b1821',
    label: '5/8"-18 UNF',
    nominalDiaMm: 15.875,
    pitchMm: 25.4 / 18,
    tensileStressAreaMm2: 165.17,
    shankAreaMm2: 197.93,
    minorDiaMm: 14.144,
    pitchDiaMm: 14.958,
    standardNutThickMm: 13.89,
    nylocNutThickMm: 19.45,
    jamNutThickMm: 9.53,
    washerThickMm: 2.38,
  },

  // AN Close-Tolerance Aircraft Bolts (NAS / MIL-B-6812 / MS20365 Nyloc)
  // Thread lengths per AN3-AN10 specification; UTS = 125 ksi = 862 MPa min
  {
    id: 'AN3',
    standard: 'an-grip',
    label: 'AN3 (10-32, Ø4.83 mm)',
    nominalDiaMm: 4.826,
    pitchMm: 25.4 / 32,
    tensileStressAreaMm2: 12.9,
    shankAreaMm2: 18.29,
    minorDiaMm: 3.852,
    pitchDiaMm: 4.31,
    standardNutThickMm: 4.76,
    nylocNutThickMm: 6.35,
    jamNutThickMm: 3.57,
    washerThickMm: 1.6,
    anThreadLenMm: 9.525, // 3/8"
    anBoltUtsMpa: 862,
  },
  {
    id: 'AN4',
    standard: 'an-grip',
    label: 'AN4 (1/4"-28, Ø6.35 mm)',
    nominalDiaMm: 6.35,
    pitchMm: 25.4 / 28,
    tensileStressAreaMm2: 23.46,
    shankAreaMm2: 31.67,
    minorDiaMm: 5.236,
    pitchDiaMm: 5.761,
    standardNutThickMm: 5.56,
    nylocNutThickMm: 8.33,
    jamNutThickMm: 3.97,
    washerThickMm: 1.6,
    anThreadLenMm: 11.1125, // 7/16"
    anBoltUtsMpa: 862,
  },
  {
    id: 'AN5',
    standard: 'an-grip',
    label: 'AN5 (5/16"-24, Ø7.94 mm)',
    nominalDiaMm: 7.9375,
    pitchMm: 25.4 / 24,
    tensileStressAreaMm2: 37.44,
    shankAreaMm2: 49.48,
    minorDiaMm: 6.64,
    pitchDiaMm: 7.25,
    standardNutThickMm: 6.75,
    nylocNutThickMm: 9.12,
    jamNutThickMm: 4.76,
    washerThickMm: 1.6,
    anThreadLenMm: 11.1125, // 7/16"
    anBoltUtsMpa: 862,
  },
  {
    id: 'AN6',
    standard: 'an-grip',
    label: 'AN6 (3/8"-24, Ø9.53 mm)',
    nominalDiaMm: 9.525,
    pitchMm: 25.4 / 24,
    tensileStressAreaMm2: 56.66,
    shankAreaMm2: 71.26,
    minorDiaMm: 8.227,
    pitchDiaMm: 8.838,
    standardNutThickMm: 8.33,
    nylocNutThickMm: 11.5,
    jamNutThickMm: 5.56,
    washerThickMm: 1.6,
    anThreadLenMm: 14.2875, // 9/16"
    anBoltUtsMpa: 862,
  },
  {
    id: 'AN8',
    standard: 'an-grip',
    label: 'AN8 (1/2"-20, Ø12.70 mm)',
    nominalDiaMm: 12.7,
    pitchMm: 25.4 / 20,
    tensileStressAreaMm2: 103.18,
    shankAreaMm2: 126.68,
    minorDiaMm: 11.142,
    pitchDiaMm: 11.874,
    standardNutThickMm: 11.11,
    nylocNutThickMm: 15.08,
    jamNutThickMm: 7.94,
    washerThickMm: 2.38,
    anThreadLenMm: 15.875, // 5/8"
    anBoltUtsMpa: 862,
  },
];

export const PARENT_MATERIAL_SPECS: Record<
  TappedParentMaterial,
  { label: string; utsMpa: number; shearFactor: number; minEngagementRatioD: number }
> = {
  'steel-ht': { label: 'Alloy / HT Steel (4140 / 4130, 750 MPa)', utsMpa: 750, shearFactor: 0.6, minEngagementRatioD: 1.0 },
  'steel-mild': { label: 'Mild Steel (EN3B / 1018, 420 MPa)', utsMpa: 420, shearFactor: 0.6, minEngagementRatioD: 1.5 },
  'cast-iron': { label: 'Grey Cast Iron (250 MPa)', utsMpa: 250, shearFactor: 0.75, minEngagementRatioD: 1.5 },
  'aluminium-6061': { label: '6061-T6 Aluminium (310 MPa)', utsMpa: 310, shearFactor: 0.6, minEngagementRatioD: 2.0 },
};

export interface BoltGripEngagementInput {
  standard: BoltGripStandard;
  sizeId: string;
  boltGradeUtsMpa: number; // e.g. 800 (8.8), 1040 (10.9), 1220 (12.9), 1034 (Gr8), 862 (AN)
  boltLengthMm: number; // nominal under-head bolt length (for ISO/ASME) OR total length for AN
  fullThread: boolean; // DIN 933 / ISO 4017 full thread (no unthreaded grip)
  clampedStackMm: number; // total thickness of clamped brackets/clevis plates
  washerCount: number; // total washers under head + nut (typically 1 or 2)
  customWasherThickMm?: number; // override if > 0
  nutStyle: BoltNutStyle;
  shearPlaneDepthMm: number; // distance from under-head bearing face to deepest shear plane
  shearPlaneCount: 1 | 2; // 1 = single shear, 2 = double shear (clevis)
  parentMaterial: TappedParentMaterial; // used when nutStyle === 'tapped-blind'
  blindHoleMaxDepthMm: number; // available tapped thread depth in blind hole
}

export interface BoltGripRecommendation {
  boltLengthMm: number;
  unthreadedShankMm: number;
  threadLengthMm: number;
  protrusionPastNutMm: number;
  shankClearancePastShearMm: number;
  threadsPastRunoutInsideStackMm: number;
  status: 'optimal' | 'caution' | 'fail';
  note: string;
}

export interface BoltGripEngagementResult {
  size: BoltSizeCatalogEntry;
  effectiveWasherEachMm: number;
  totalWashersMm: number;
  nutHeightMm: number;
  gripTotalWithWashersMm: number; // clampedStack + totalWashers
  boltLengthMm: number;
  threadLengthMm: number;
  unthreadedShankMm: number;
  threadRunoutMm: number; // 2 * P transition runout (DIN 76)
  usableShankBeforeRunoutMm: number;
  shearPlaneDepthFromHeadMm: number; // shearPlaneDepth + underHeadWasher
  shearPlaneStatus: 'unthreaded-shank' | 'in-runout' | 'threads-in-shear';
  singleShearCapacityShankKn: number;
  singleShearCapacityThreadsKn: number;
  effectiveShearCapacityKn: number;
  shearPenaltyPct: number;
  protrusionPastNutMm: number;
  protrusionThreads: number;
  protrusionStatus: 'good' | 'short' | 'nut-bottoms-on-shank' | 'excessive';
  tappedEngagementMm: number;
  minRecommendedEngagementMm: number;
  balancedStripLengthMm: number;
  boltTensileBreakKn: number;
  parentStripCapacityKn: number;
  boltStripCapacityKn: number;
  governsFailure: 'bolt-tensile' | 'parent-thread-strip' | 'bolt-thread-strip';
  overallStatus: 'optimal' | 'caution' | 'fail';
  warnings: string[];
  recommendedLengths: BoltGripRecommendation[];
  equations: VerifiedEquationItem[];
}

export function createDefaultBoltGripInput(): BoltGripEngagementInput {
  return {
    standard: 'iso-4014',
    sizeId: 'M10x1.5',
    boltGradeUtsMpa: 1040, // Property Class 10.9
    boltLengthMm: 55,
    fullThread: false,
    clampedStackMm: 34,
    washerCount: 2,
    nutStyle: 'nyloc',
    shearPlaneDepthMm: 28,
    shearPlaneCount: 2,
    parentMaterial: 'aluminium-6061',
    blindHoleMaxDepthMm: 18,
  };
}

export function computeNominalThreadLengthMm(
  standard: BoltGripStandard,
  size: BoltSizeCatalogEntry,
  boltLengthMm: number,
  fullThread: boolean
): number {
  if (fullThread) return boltLengthMm;
  const d = size.nominalDiaMm;
  if (standard === 'iso-4014') {
    const b =
      boltLengthMm <= 125
        ? 2 * d + 6
        : boltLengthMm <= 200
          ? 2 * d + 12
          : 2 * d + 25;
    return Math.min(boltLengthMm, b);
  }
  if (standard === 'asme-b1821') {
    // ASME B18.2.1: L <= 6 in (152.4 mm) => 2D + 0.25 in (6.35 mm), L > 6 in => 2D + 0.50 in (12.7 mm)
    const b = boltLengthMm <= 152.4 ? 2 * d + 6.35 : 2 * d + 12.7;
    return Math.min(boltLengthMm, b);
  }
  // AN close-tolerance grip bolt: fixed thread length per AN size
  const bAn = size.anThreadLenMm ?? 2 * d;
  return Math.min(boltLengthMm, bAn);
}

function evaluateSingleBoltLength(
  input: BoltGripEngagementInput,
  size: BoltSizeCatalogEntry,
  candidateLengthMm: number,
  effectiveWasherEachMm: number,
  nutHeightMm: number
): BoltGripRecommendation {
  const b = computeNominalThreadLengthMm(
    input.standard,
    size,
    candidateLengthMm,
    input.fullThread
  );
  const shank = Math.max(0, candidateLengthMm - b);
  const runout = 2 * size.pitchMm;
  const usableShank = Math.max(0, shank - runout);
  const underHeadWashers = input.washerCount >= 2 ? 1 : input.washerCount === 1 && input.nutStyle === 'tapped-blind' ? 1 : 0;
  const totalWashers = input.washerCount * effectiveWasherEachMm;
  const shearDepthFromHead = input.shearPlaneDepthMm + underHeadWashers * effectiveWasherEachMm;
  const shankClearancePastShear = usableShank - shearDepthFromHead;

  if (input.nutStyle === 'tapped-blind') {
    const engagement = candidateLengthMm - (input.clampedStackMm + totalWashers);
    const parent = PARENT_MATERIAL_SPECS[input.parentMaterial];
    const minEng = size.nominalDiaMm * parent.minEngagementRatioD;
    let status: 'optimal' | 'caution' | 'fail' = 'optimal';
    let note = `Engages ${engagement.toFixed(1)} mm (${(engagement / size.nominalDiaMm).toFixed(2)}×D)`;
    if (engagement > input.blindHoleMaxDepthMm) {
      status = 'fail';
      note = `Bottoms out by ${(engagement - input.blindHoleMaxDepthMm).toFixed(1)} mm in blind hole`;
    } else if (engagement < minEng) {
      status = 'fail';
      note = `Short engagement ${engagement.toFixed(1)} mm < ${minEng.toFixed(1)} mm min`;
    } else if (!input.fullThread && shank > input.clampedStackMm + totalWashers) {
      status = 'fail';
      note = 'Unthreaded shank hits tapped hole entry before clamping';
    } else if (shankClearancePastShear < 0 && !input.fullThread) {
      status = 'caution';
      note = 'Threads intersect shear plane';
    }
    return {
      boltLengthMm: candidateLengthMm,
      unthreadedShankMm: Number(shank.toFixed(2)),
      threadLengthMm: Number(b.toFixed(2)),
      protrusionPastNutMm: 0,
      shankClearancePastShearMm: Number(shankClearancePastShear.toFixed(2)),
      threadsPastRunoutInsideStackMm: 0,
      status,
      note,
    };
  }

  const gripTotal = input.clampedStackMm + totalWashers;
  const stackPlusNut = gripTotal + nutHeightMm;
  const protrusion = candidateLengthMm - stackPlusNut;
  // Nut must not run into the unthreaded shank + 2P runout transition zone!
  const nutBearingStartFromHead = gripTotal;
  const shankEndsFromHead = shank;
  const gapShankToNutStart = nutBearingStartFromHead - shankEndsFromHead;

  let status: 'optimal' | 'caution' | 'fail' = 'optimal';
  let note = `Good: +${protrusion.toFixed(1)} mm (${(protrusion / size.pitchMm).toFixed(1)} pitches) past nut`;

  if (gapShankToNutStart < 0) {
    status = 'fail';
    note = `Nut bottoms on shank by ${Math.abs(gapShankToNutStart).toFixed(1)} mm`;
  } else if (protrusion < size.pitchMm) {
    status = 'fail';
    note =
      protrusion < 0
        ? `Too short by ${Math.abs(protrusion).toFixed(1)} mm (nut not fully engaged)`
        : `Insufficient protrusion (${protrusion.toFixed(1)} mm < 2P)`;
  } else if (protrusion < 2 * size.pitchMm) {
    status = 'caution';
    note = `Short protrusion (${(protrusion / size.pitchMm).toFixed(1)} pitches, recommend ≥ 2P)`;
  } else if (gapShankToNutStart < size.pitchMm && !input.fullThread) {
    status = 'caution';
    note = 'Nut right at thread runout — add 1 washer under nut';
  } else if (shankClearancePastShear < 0 && !input.fullThread) {
    status = 'caution';
    note = `Threads in shear plane (short of plane by ${Math.abs(shankClearancePastShear).toFixed(1)} mm)`;
  } else if (protrusion > 15) {
    status = 'caution';
    note = `Excessive stickout (+${protrusion.toFixed(1)} mm)`;
  }

  return {
    boltLengthMm: candidateLengthMm,
    unthreadedShankMm: Number(shank.toFixed(2)),
    threadLengthMm: Number(b.toFixed(2)),
    protrusionPastNutMm: Number(protrusion.toFixed(2)),
    shankClearancePastShearMm: Number(shankClearancePastShear.toFixed(2)),
    threadsPastRunoutInsideStackMm: Number(gapShankToNutStart.toFixed(2)),
    status,
    note,
  };
}

export function calculateBoltGripEngagement(
  input: BoltGripEngagementInput,
  unit: UnitSystem = 'mm'
): BoltGripEngagementResult {
  const size =
    BOLT_GRIP_SIZES.find((s) => s.id === input.sizeId) ??
    BOLT_GRIP_SIZES.find((s) => s.standard === input.standard) ??
    BOLT_GRIP_SIZES[2];

  const effectiveWasherEachMm =
    input.customWasherThickMm && input.customWasherThickMm > 0
      ? input.customWasherThickMm
      : size.washerThickMm;
  const totalWashersMm = Math.max(0, input.washerCount) * effectiveWasherEachMm;

  const nutHeightMm =
    input.nutStyle === 'nyloc'
      ? size.nylocNutThickMm
      : input.nutStyle === 'jam'
        ? size.jamNutThickMm
        : input.nutStyle === 'standard-hex'
          ? size.standardNutThickMm
          : 0;

  const boltLen = Math.max(10, input.boltLengthMm);
  const threadLengthMm = computeNominalThreadLengthMm(
    input.standard,
    size,
    boltLen,
    input.fullThread
  );
  const unthreadedShankMm = Math.max(0, boltLen - threadLengthMm);
  const threadRunoutMm = 2 * size.pitchMm;
  const usableShankBeforeRunoutMm = Math.max(0, unthreadedShankMm - threadRunoutMm);

  const gripTotalWithWashersMm = input.clampedStackMm + totalWashersMm;
  const underHeadWasherCount =
    input.nutStyle === 'tapped-blind'
      ? Math.min(1, input.washerCount)
      : input.washerCount >= 2
        ? 1
        : 0;
  const shearPlaneDepthFromHeadMm =
    input.shearPlaneDepthMm + underHeadWasherCount * effectiveWasherEachMm;

  let shearPlaneStatus: BoltGripEngagementResult['shearPlaneStatus'] = 'unthreaded-shank';
  if (input.fullThread || shearPlaneDepthFromHeadMm > unthreadedShankMm) {
    shearPlaneStatus = 'threads-in-shear';
  } else if (shearPlaneDepthFromHeadMm > usableShankBeforeRunoutMm) {
    shearPlaneStatus = 'in-runout';
  }

  // Exact fastener shear mechanics: τ_u = 0.60 * UTS (Eurocode / Shigley / MIL-HDBK-5)
  const shearFactor = 0.6;
  const singleShearShankN = size.shankAreaMm2 * input.boltGradeUtsMpa * shearFactor;
  const singleShearThreadsN = size.tensileStressAreaMm2 * input.boltGradeUtsMpa * shearFactor;
  const singleShearActiveN =
    shearPlaneStatus === 'unthreaded-shank' ? singleShearShankN : singleShearThreadsN;
  const effectiveShearCapacityKn = (singleShearActiveN * input.shearPlaneCount) / 1000;
  const shearPenaltyPct = ((1 - size.tensileStressAreaMm2 / size.shankAreaMm2) * 100);

  const protrusionPastNutMm =
    input.nutStyle === 'tapped-blind' ? 0 : boltLen - (gripTotalWithWashersMm + nutHeightMm);
  const protrusionThreads = protrusionPastNutMm / size.pitchMm;

  let protrusionStatus: BoltGripEngagementResult['protrusionStatus'] = 'good';
  if (input.nutStyle !== 'tapped-blind') {
    if (!input.fullThread && unthreadedShankMm > gripTotalWithWashersMm) {
      protrusionStatus = 'nut-bottoms-on-shank';
    } else if (protrusionPastNutMm < 2 * size.pitchMm) {
      protrusionStatus = 'short';
    } else if (protrusionPastNutMm > 15) {
      protrusionStatus = 'excessive';
    }
  }

  // Tapped engagement & BS 3580 / FED-STD-H28 thread stripping capacity
  const tappedEngagementMm =
    input.nutStyle === 'tapped-blind'
      ? Math.max(0, boltLen - gripTotalWithWashersMm)
      : nutHeightMm;

  const parent = PARENT_MATERIAL_SPECS[input.parentMaterial];
  const minRecommendedEngagementMm =
    input.nutStyle === 'tapped-blind'
      ? size.nominalDiaMm * parent.minEngagementRatioD
      : nutHeightMm;

  // Exact ISO 68-1 / FED-STD-H28 cylindrical stripping area:
  // Internal minor dia D1 = d - 1.082532 * P; bolt tooth width fraction = 0.75 * P (with 0.87 fit factor => 0.65)
  // Parent major dia d; internal tooth width fraction = 0.875 * P (with 0.86 fit factor => 0.75)
  const effectiveLe = Math.max(0, tappedEngagementMm - size.pitchMm); // deduct 1 chamfer pitch
  const d1 = size.nominalDiaMm - 1.082532 * size.pitchMm;
  const boltStripAreaMm2 = 0.65 * Math.PI * d1 * effectiveLe;
  const parentStripAreaMm2 = 0.75 * Math.PI * size.nominalDiaMm * effectiveLe;

  const boltTensileBreakKn = (size.tensileStressAreaMm2 * input.boltGradeUtsMpa) / 1000;
  const boltStripCapacityKn = (boltStripAreaMm2 * input.boltGradeUtsMpa * 0.6) / 1000;
  const parentUtsMpa = input.nutStyle === 'tapped-blind' ? parent.utsMpa : Math.max(600, input.boltGradeUtsMpa * 0.8);
  const parentShearF = input.nutStyle === 'tapped-blind' ? parent.shearFactor : 0.6;
  const parentStripCapacityKn = (parentStripAreaMm2 * parentUtsMpa * parentShearF) / 1000;

  // Balanced length where parent thread strip capacity equals bolt tensile breaking load
  const reqLeParent =
    (boltTensileBreakKn * 1000) /
    Math.max(1, 0.75 * Math.PI * size.nominalDiaMm * parentUtsMpa * parentShearF);
  const balancedStripLengthMm = reqLeParent + size.pitchMm;

  let governsFailure: BoltGripEngagementResult['governsFailure'] = 'bolt-tensile';
  if (
    parentStripCapacityKn < boltTensileBreakKn &&
    parentStripCapacityKn <= boltStripCapacityKn
  ) {
    governsFailure = 'parent-thread-strip';
  } else if (boltStripCapacityKn < boltTensileBreakKn) {
    governsFailure = 'bolt-thread-strip';
  }

  // Warnings & Overall Verdict
  const warnings: string[] = [];
  let overallStatus: 'optimal' | 'caution' | 'fail' = 'optimal';
  const elevate = (s: 'caution' | 'fail') => {
    if (s === 'fail') overallStatus = 'fail';
    else if (overallStatus === 'optimal') overallStatus = 'caution';
  };

  if (input.nutStyle !== 'tapped-blind') {
    if (protrusionStatus === 'nut-bottoms-on-shank') {
      elevate('fail');
      warnings.push(
        `Nut bottoms on unthreaded shank! Shank (${unthreadedShankMm.toFixed(1)} mm) exceeds clamped stack + washers (${gripTotalWithWashersMm.toFixed(1)} mm) by ${(unthreadedShankMm - gripTotalWithWashersMm).toFixed(1)} mm.`
      );
    } else if (protrusionPastNutMm < 0) {
      elevate('fail');
      warnings.push(
        `Bolt is ${Math.abs(protrusionPastNutMm).toFixed(1)} mm too short to fully engage all threads in the nut.`
      );
    } else if (protrusionPastNutMm < 2 * size.pitchMm) {
      elevate('fail');
      warnings.push(
        `Insufficient thread protrusion: ${protrusionPastNutMm.toFixed(1)} mm (${protrusionThreads.toFixed(1)} pitches). Safety rule requires ≥ 2 full threads (${(2 * size.pitchMm).toFixed(1)} mm) past Nyloc/nut face.`
      );
    } else if (protrusionPastNutMm > 15) {
      elevate('caution');
      warnings.push(
        `Excessive bolt stickout (+${protrusionPastNutMm.toFixed(1)} mm past nut) — choose the next shorter bolt or add a spacer.`
      );
    }
  } else {
    if (tappedEngagementMm > input.blindHoleMaxDepthMm) {
      elevate('fail');
      warnings.push(
        `Bolt bottoms out in blind hole by ${(tappedEngagementMm - input.blindHoleMaxDepthMm).toFixed(1)} mm before head seats.`
      );
    }
    if (tappedEngagementMm < minRecommendedEngagementMm) {
      elevate('fail');
      warnings.push(
        `Thread engagement (${tappedEngagementMm.toFixed(1)} mm) is below the ${parent.minEngagementRatioD}×D minimum (${minRecommendedEngagementMm.toFixed(1)} mm) for ${parent.label}.`
      );
    }
    if (!input.fullThread && unthreadedShankMm > gripTotalWithWashersMm) {
      elevate('fail');
      warnings.push(
        `Unthreaded shank (${unthreadedShankMm.toFixed(1)} mm) exceeds clamped stack (${gripTotalWithWashersMm.toFixed(1)} mm) — shank jams at hole chamfer before clamping!`
      );
    }
    if (governsFailure === 'parent-thread-strip') {
      elevate('caution');
      warnings.push(
        `Parent threads strip (${parentStripCapacityKn.toFixed(1)} kN) BEFORE bolt reaches tensile break (${boltTensileBreakKn.toFixed(1)} kN). Engage ≥ ${balancedStripLengthMm.toFixed(1)} mm or install steel Heli-Coil/Time-Sert.`
      );
    }
  }

  if (shearPlaneStatus === 'threads-in-shear') {
    elevate('caution');
    warnings.push(
      `Shear plane at ${shearPlaneDepthFromHeadMm.toFixed(1)} mm lies in the THREADED region (unthreaded shank ends at ${unthreadedShankMm.toFixed(1)} mm). Shear capacity drops by ${shearPenaltyPct.toFixed(1)}% (${(singleShearShankN / 1000).toFixed(1)} → ${(singleShearThreadsN / 1000).toFixed(1)} kN per plane) and notch stress accelerates fatigue.`
    );
  } else if (shearPlaneStatus === 'in-runout') {
    elevate('caution');
    warnings.push(
      `Shear plane sits inside the 2P (${threadRunoutMm.toFixed(1)} mm) thread-runout transition zone — add a ${effectiveWasherEachMm.toFixed(1)} mm washer under the head or step up one bolt length to keep pure shank in shear.`
    );
  }

  // Generate Candidate Standard Bolt Lengths around the ideal stack
  const standardStepLengthsMm: number[] =
    input.standard === 'iso-4014'
      ? [16, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 90, 100, 110, 120, 130, 140, 150]
      : [12.7, 15.88, 19.05, 22.23, 25.4, 28.58, 31.75, 34.93, 38.1, 44.45, 50.8, 57.15, 63.5, 69.85, 76.2, 88.9, 101.6, 114.3, 127];

  const idealTargetLen =
    input.nutStyle === 'tapped-blind'
      ? gripTotalWithWashersMm + Math.min(input.blindHoleMaxDepthMm - 1.5, Math.max(minRecommendedEngagementMm, balancedStripLengthMm))
      : gripTotalWithWashersMm + nutHeightMm + 2.5 * size.pitchMm;

  const nearbyCandidates = standardStepLengthsMm
    .map((len) => ({ len, dist: Math.abs(len - idealTargetLen) }))
    .sort((a, b) => a.dist - b.dist)
    .slice(0, 6)
    .map((x) => x.len)
    .sort((a, b) => a - b);

  const recommendedLengths = nearbyCandidates.map((len) =>
    evaluateSingleBoltLength(input, size, len, effectiveWasherEachMm, nutHeightMm)
  );

  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;

  const equations: VerifiedEquationItem[] = [
    {
      id: 'bg-thread-len',
      name: 'Standard Partial-Thread Length (b) & Unthreaded Grip Shank',
      formula:
        input.standard === 'iso-4014'
          ? 'b = 2·d + 6 mm (L ≤ 125) ; L_shank = L − b'
          : input.standard === 'asme-b1821'
            ? 'b = 2·d + 0.25" (L ≤ 6") ; L_shank = L − b'
            : 'L_shank = L − b_AN (MIL-B-6812 fixed thread)',
      substitution: `d=${fmtL(size.nominalDiaMm, 2)}, L=${fmtL(boltLen, 1)}, b=${fmtL(threadLengthMm, 1)}`,
      resultDisplay: `Unthreaded shank = ${fmtL(unthreadedShankMm, 2)} (usable ${fmtL(usableShankBeforeRunoutMm, 2)} before 2P runout)`,
      standard:
        input.standard === 'iso-4014'
          ? 'ISO 4014 / DIN 931'
          : input.standard === 'asme-b1821'
            ? 'ASME B18.2.1'
            : 'MIL-B-6812 / AN',
      classification: 'standard',
    },
    {
      id: 'bg-shear-plane',
      name: 'Shear-Plane Capacity (Pure Shank vs Threaded Section)',
      formula: 'V_shank = n · 0.60 · σ_u · A_d  ;  V_thread = n · 0.60 · σ_u · A_s',
      substitution: `n=${input.shearPlaneCount}, σ_u=${input.boltGradeUtsMpa} MPa, A_d=${size.shankAreaMm2.toFixed(1)} vs A_s=${size.tensileStressAreaMm2.toFixed(1)} mm²`,
      resultDisplay: `Shank ${(singleShearShankN / 1000).toFixed(2)} kN/plane vs Thread ${(singleShearThreadsN / 1000).toFixed(2)} kN/plane (-${shearPenaltyPct.toFixed(1)}%)`,
      standard: 'Eurocode 3 / Shigley Fastener Shear',
      classification: 'analytical',
    },
    {
      id: 'bg-thread-strip',
      name: 'Thread Stripping Shear Area & Minimum Tapped Engagement',
      formula: 'A_s,int = 0.75 · π · d · (L_e − P)  ;  F_strip = A_s,int · 0.60 · σ_u,parent',
      substitution: `d=${size.nominalDiaMm.toFixed(2)} mm, L_e=${tappedEngagementMm.toFixed(1)} mm, parent σ_u=${parentUtsMpa.toFixed(0)} MPa`,
      resultDisplay: `Parent Strip ${parentStripCapacityKn.toFixed(1)} kN vs Bolt Break ${boltTensileBreakKn.toFixed(1)} kN (Balanced L_e = ${fmtL(balancedStripLengthMm, 1)})`,
      standard: 'BS 3580 / FED-STD-H28 Cylindrical Shear',
      classification: 'analytical',
    },
  ];

  return {
    size,
    effectiveWasherEachMm: Number(effectiveWasherEachMm.toFixed(2)),
    totalWashersMm: Number(totalWashersMm.toFixed(2)),
    nutHeightMm: Number(nutHeightMm.toFixed(2)),
    gripTotalWithWashersMm: Number(gripTotalWithWashersMm.toFixed(2)),
    boltLengthMm: Number(boltLen.toFixed(2)),
    threadLengthMm: Number(threadLengthMm.toFixed(2)),
    unthreadedShankMm: Number(unthreadedShankMm.toFixed(2)),
    threadRunoutMm: Number(threadRunoutMm.toFixed(2)),
    usableShankBeforeRunoutMm: Number(usableShankBeforeRunoutMm.toFixed(2)),
    shearPlaneDepthFromHeadMm: Number(shearPlaneDepthFromHeadMm.toFixed(2)),
    shearPlaneStatus,
    singleShearCapacityShankKn: Number((singleShearShankN / 1000).toFixed(2)),
    singleShearCapacityThreadsKn: Number((singleShearThreadsN / 1000).toFixed(2)),
    effectiveShearCapacityKn: Number(effectiveShearCapacityKn.toFixed(2)),
    shearPenaltyPct: Number(shearPenaltyPct.toFixed(1)),
    protrusionPastNutMm: Number(protrusionPastNutMm.toFixed(2)),
    protrusionThreads: Number(protrusionThreads.toFixed(2)),
    protrusionStatus,
    tappedEngagementMm: Number(tappedEngagementMm.toFixed(2)),
    minRecommendedEngagementMm: Number(minRecommendedEngagementMm.toFixed(2)),
    balancedStripLengthMm: Number(balancedStripLengthMm.toFixed(2)),
    boltTensileBreakKn: Number(boltTensileBreakKn.toFixed(2)),
    parentStripCapacityKn: Number(parentStripCapacityKn.toFixed(2)),
    boltStripCapacityKn: Number(boltStripCapacityKn.toFixed(2)),
    governsFailure,
    overallStatus,
    warnings,
    recommendedLengths,
    equations,
  };
}
