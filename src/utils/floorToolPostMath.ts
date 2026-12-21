import { UnitSystem } from '../types/engineering';
import { VerifiedEquationItem } from './equationsCatalog';

export type ColumnSectionId =
  | 'shs-80x80x5'
  | 'shs-100x100x5'
  | 'shs-100x100x6'
  | 'shs-120x120x6'
  | 'shs-150x150x6'
  | 'chs-114x6'
  | 'chs-139x6'
  | 'chs-168x7';

export type SteelGradeId = 's275' | 's355' | 'a500b';

export type AnchorBoltSizeId = 'M12' | 'M16' | 'M20';

export type AnchorPatternType = '4-bolt' | '8-bolt';

export type QuickChangeHeadStyle =
  | 'keyed-flange-clamp'
  | 'receiver-socket'
  | 'rotary-index-collar';

export type ToolPlatePresetId =
  | 'bench-vice-150'
  | 'bench-shear-300'
  | 'tube-bender-rotary'
  | 'slip-ring-roller'
  | 'shrinker-grinder-dual'
  | 'custom-tool';

export interface ColumnSectionSpec {
  id: ColumnSectionId;
  shape: 'SHS' | 'CHS';
  label: string;
  outerMm: number;
  wallMm: number;
  massPerMeterKg: number;
}

export const COLUMN_SECTIONS: Record<ColumnSectionId, ColumnSectionSpec> = {
  'shs-80x80x5': {
    id: 'shs-80x80x5',
    shape: 'SHS',
    label: '80 × 80 × 5.0 mm SHS',
    outerMm: 80,
    wallMm: 5.0,
    massPerMeterKg: 11.78,
  },
  'shs-100x100x5': {
    id: 'shs-100x100x5',
    shape: 'SHS',
    label: '100 × 100 × 5.0 mm SHS (~4" Box)',
    outerMm: 100,
    wallMm: 5.0,
    massPerMeterKg: 14.92,
  },
  'shs-100x100x6': {
    id: 'shs-100x100x6',
    shape: 'SHS',
    label: '100 × 100 × 6.0 mm SHS (Heavy 4")',
    outerMm: 100,
    wallMm: 6.0,
    massPerMeterKg: 17.71,
  },
  'shs-120x120x6': {
    id: 'shs-120x120x6',
    shape: 'SHS',
    label: '120 × 120 × 6.0 mm SHS (~4.75" Box)',
    outerMm: 120,
    wallMm: 6.0,
    massPerMeterKg: 21.48,
  },
  'shs-150x150x6': {
    id: 'shs-150x150x6',
    shape: 'SHS',
    label: '150 × 150 × 6.0 mm SHS (~6" Heavy)',
    outerMm: 150,
    wallMm: 6.0,
    massPerMeterKg: 27.13,
  },
  'chs-114x6': {
    id: 'chs-114x6',
    shape: 'CHS',
    label: 'Ø114.3 × 6.02 mm Pipe (4" NB Sch 40)',
    outerMm: 114.3,
    wallMm: 6.02,
    massPerMeterKg: 16.07,
  },
  'chs-139x6': {
    id: 'chs-139x6',
    shape: 'CHS',
    label: 'Ø139.7 × 6.55 mm Pipe (5" NB Sch 40)',
    outerMm: 139.7,
    wallMm: 6.55,
    massPerMeterKg: 21.77,
  },
  'chs-168x7': {
    id: 'chs-168x7',
    shape: 'CHS',
    label: 'Ø168.3 × 7.11 mm Pipe (6" NB Sch 40)',
    outerMm: 168.3,
    wallMm: 7.11,
    massPerMeterKg: 28.26,
  },
};

export const STEEL_GRADES: Record<
  SteelGradeId,
  { label: string; yieldMpa: number; eMpa: number; gMpa: number }
> = {
  s275: {
    label: 'S275JR / Mild Steel (275 MPa Yield)',
    yieldMpa: 275,
    eMpa: 200000,
    gMpa: 76923,
  },
  a500b: {
    label: 'ASTM A500 Gr B Tubing (317 MPa Yield)',
    yieldMpa: 317,
    eMpa: 200000,
    gMpa: 76923,
  },
  s355: {
    label: 'S355J2H Structural Hollow (355 MPa Yield)',
    yieldMpa: 355,
    eMpa: 200000,
    gMpa: 76923,
  },
};

/** Exact ISO 898-1 tensile stress areas and ISO 273 medium clearance hole diameters */
export const ANCHOR_SPECS: Record<
  AnchorBoltSizeId,
  {
    nomDiaMm: number;
    stressAreaMm2: number;
    plateHoleMm: number;
    minSlabThicknessMm: number;
    minConcreteEdgeDistMm: number;
    class58TensileProofKN: number;
    class88TensileProofKN: number;
  }
> = {
  M12: {
    nomDiaMm: 12,
    stressAreaMm2: 84.3,
    plateHoleMm: 13.5,
    minSlabThicknessMm: 100,
    minConcreteEdgeDistMm: 75,
    class58TensileProofKN: 32.0,
    class88TensileProofKN: 48.9,
  },
  M16: {
    nomDiaMm: 16,
    stressAreaMm2: 157.0,
    plateHoleMm: 17.5,
    minSlabThicknessMm: 130,
    minConcreteEdgeDistMm: 100,
    class58TensileProofKN: 59.7,
    class88TensileProofKN: 91.1,
  },
  M20: {
    nomDiaMm: 20,
    stressAreaMm2: 245.0,
    plateHoleMm: 22.0,
    minSlabThicknessMm: 160,
    minConcreteEdgeDistMm: 120,
    class58TensileProofKN: 93.1,
    class88TensileProofKN: 142.1,
  },
};

export interface ToolPlatePresetSpec {
  id: ToolPlatePresetId;
  name: string;
  shortName: string;
  plateWidthMm: number;
  plateDepthMm: number;
  boltPitchXMm: number;
  boltPitchYMm: number;
  toolBoltDiaMm: number;
  toolMassKg: number;
  toolLoadHeightAbovePlateMm: number;
  toolOverhangMm: number;
  horizontalForceN: number;
  torsionLeverArmMm: number;
  verticalForceN: number;
  notes: string;
}

export const TOOL_PLATE_PRESETS: Record<ToolPlatePresetId, ToolPlatePresetSpec> = {
  'bench-vice-150': {
    id: 'bench-vice-150',
    name: '150 mm (6") Heavy Bench Vice',
    shortName: 'Bench Vice',
    plateWidthMm: 240,
    plateDepthMm: 240,
    boltPitchXMm: 140,
    boltPitchYMm: 115,
    toolBoltDiaMm: 12,
    toolMassKg: 32,
    toolLoadHeightAbovePlateMm: 165,
    toolOverhangMm: 115,
    horizontalForceN: 1500,
    torsionLeverArmMm: 450,
    verticalForceN: 2500,
    notes: 'Sized for heavy pipe-wrench pulls & anvil blows; zero-play flange mount preferred.',
  },
  'bench-shear-300': {
    id: 'bench-shear-300',
    name: '300 mm Manual Bench Metal Shear',
    shortName: 'Metal Shear',
    plateWidthMm: 360,
    plateDepthMm: 220,
    boltPitchXMm: 310,
    boltPitchYMm: 105,
    toolBoltDiaMm: 12,
    toolMassKg: 28,
    toolLoadHeightAbovePlateMm: 240,
    toolOverhangMm: 80,
    horizontalForceN: 900,
    torsionLeverArmMm: 220,
    verticalForceN: 3200,
    notes: 'Long footprint oriented along shear blade axis to handle heavy downward lever strokes.',
  },
  'tube-bender-rotary': {
    id: 'tube-bender-rotary',
    name: 'Rotary Draw / Compact Tube Bender',
    shortName: 'Tube Bender',
    plateWidthMm: 250,
    plateDepthMm: 250,
    boltPitchXMm: 170,
    boltPitchYMm: 170,
    toolBoltDiaMm: 12,
    toolMassKg: 38,
    toolLoadHeightAbovePlateMm: 180,
    toolOverhangMm: 130,
    horizontalForceN: 1100,
    torsionLeverArmMm: 1150,
    verticalForceN: 900,
    notes: 'Highest twisting torque case (1,150 mm handle sweep); check Bredt-Batho post twist.',
  },
  'slip-ring-roller': {
    id: 'slip-ring-roller',
    name: '3-Roll Slip Roll / Ring Roller',
    shortName: 'Roller',
    plateWidthMm: 300,
    plateDepthMm: 240,
    boltPitchXMm: 250,
    boltPitchYMm: 175,
    toolBoltDiaMm: 10,
    toolMassKg: 36,
    toolLoadHeightAbovePlateMm: 190,
    toolOverhangMm: 60,
    horizontalForceN: 750,
    torsionLeverArmMm: 520,
    verticalForceN: 1400,
    notes: 'Leaves 360° side clearance around pedestal so long curved sheets/rings clear the floor.',
  },
  'shrinker-grinder-dual': {
    id: 'shrinker-grinder-dual',
    name: 'Shrinker / Stretcher or 2×72 Grinder',
    shortName: 'Shrinker / Grinder',
    plateWidthMm: 240,
    plateDepthMm: 220,
    boltPitchXMm: 180,
    boltPitchYMm: 140,
    toolBoltDiaMm: 10,
    toolMassKg: 24,
    toolLoadHeightAbovePlateMm: 210,
    toolOverhangMm: 95,
    horizontalForceN: 850,
    torsionLeverArmMm: 280,
    verticalForceN: 1800,
    notes: 'Compact footprint with raised throat clearance for sheet flanges.',
  },
  'custom-tool': {
    id: 'custom-tool',
    name: 'Custom Bench Tool Swap Plate',
    shortName: 'Custom Tool',
    plateWidthMm: 260,
    plateDepthMm: 240,
    boltPitchXMm: 180,
    boltPitchYMm: 150,
    toolBoltDiaMm: 12,
    toolMassKg: 30,
    toolLoadHeightAbovePlateMm: 175,
    toolOverhangMm: 100,
    horizontalForceN: 1200,
    torsionLeverArmMm: 600,
    verticalForceN: 2000,
    notes: 'Edit footprint, bolt pattern, overhang, and applied handle loads manually.',
  },
};

export interface FloorToolPostInput {
  columnSectionId: ColumnSectionId;
  steelGradeId: SteelGradeId;
  postHeightMm: number;
  basePlateWidthMm: number;
  basePlateThicknessMm: number;
  anchorSize: AnchorBoltSizeId;
  anchorPattern: AnchorPatternType;
  includeBaseGussets: boolean;
  gussetHeightMm: number;
  gussetRunMm: number;
  gussetThicknessMm: number;
  headStyle: QuickChangeHeadStyle;
  headPlateSizeMm: number;
  headPlateThicknessMm: number;
  swapPlateThicknessMm: number;
  /** Receiver socket tube dims (used when headStyle === 'receiver-socket') */
  receiverOuterMm: number;
  receiverWallMm: number;
  insertOuterMm: number;
  receiverPinDiaMm: number;
  activeToolPreset: ToolPlatePresetId;
  toolPlateWidthMm: number;
  toolPlateDepthMm: number;
  toolBoltPitchXMm: number;
  toolBoltPitchYMm: number;
  toolBoltDiaMm: number;
  toolMassKg: number;
  toolLoadHeightAbovePlateMm: number;
  toolOverhangMm: number;
  horizontalForceN: number;
  torsionLeverArmMm: number;
  verticalForceN: number;
}

export interface ToolSwapComparisonRow {
  presetId: ToolPlatePresetId;
  name: string;
  plateSizeStr: string;
  boltPatternStr: string;
  torqueNm: number;
  combinedSafetyFactor: number;
  anchorTensionKN: number;
}

export interface FloorToolPostCutItem {
  itemNo: number;
  partName: string;
  qty: number;
  material: string;
  dimensionsMm: string;
  notes: string;
}

export interface FloorToolPostResult {
  columnSpec: ColumnSectionSpec;
  sectionAreaMm2: number;
  momentOfInertiaMm4: number;
  sectionModulusMm3: number;
  polarModulusJmm4: number;
  effectiveCantileverHeightMm: number;
  toolWorkingHeightMm: number;
  bendingMomentNm: number;
  torsionTorqueNm: number;
  columnBendingStressMpa: number;
  columnTorsionStressMpa: number;
  columnVonMisesStressMpa: number;
  columnSafetyFactor: number;
  tipDeflectionMm: number;
  postTwistDeg: number;
  anchorPitchMm: number;
  anchorPlateEdgeDistMm: number;
  anchorConcreteHoleMm: number;
  anchorSteelHoleMm: number;
  peakAnchorTensionKN: number;
  anchorShearPerBoltKN: number;
  anchorTensileUtilPct: number;
  basePlateBendingStressMpa: number;
  headStackHeightMm: number;
  receiverClearanceMm: number;
  lockPinDoubleShearMpa: number;
  swapPlateCantileverStressMpa: number;
  totalPostMassKg: number;
  plateSwapSummary: ToolSwapComparisonRow[];
  cutList: FloorToolPostCutItem[];
  warnings: string[];
  buildSteps: string[];
  equations: VerifiedEquationItem[];
}

export function createDefaultFloorToolPostInput(): FloorToolPostInput {
  const preset = TOOL_PLATE_PRESETS['bench-vice-150'];
  return {
    columnSectionId: 'shs-100x100x6',
    steelGradeId: 's355',
    postHeightMm: 860,
    basePlateWidthMm: 340,
    basePlateThicknessMm: 12,
    anchorSize: 'M16',
    anchorPattern: '4-bolt',
    includeBaseGussets: true,
    gussetHeightMm: 140,
    gussetRunMm: 85,
    gussetThicknessMm: 8,
    headStyle: 'keyed-flange-clamp',
    headPlateSizeMm: 220,
    headPlateThicknessMm: 12,
    swapPlateThicknessMm: 12,
    receiverOuterMm: 70,
    receiverWallMm: 4,
    insertOuterMm: 60,
    receiverPinDiaMm: 16,
    activeToolPreset: preset.id,
    toolPlateWidthMm: preset.plateWidthMm,
    toolPlateDepthMm: preset.plateDepthMm,
    toolBoltPitchXMm: preset.boltPitchXMm,
    toolBoltPitchYMm: preset.boltPitchYMm,
    toolBoltDiaMm: preset.toolBoltDiaMm,
    toolMassKg: preset.toolMassKg,
    toolLoadHeightAbovePlateMm: preset.toolLoadHeightAbovePlateMm,
    toolOverhangMm: preset.toolOverhangMm,
    horizontalForceN: preset.horizontalForceN,
    torsionLeverArmMm: preset.torsionLeverArmMm,
    verticalForceN: preset.verticalForceN,
  };
}

export function applyToolPresetToPostInput(
  prev: FloorToolPostInput,
  presetId: ToolPlatePresetId
): FloorToolPostInput {
  const p = TOOL_PLATE_PRESETS[presetId];
  return {
    ...prev,
    activeToolPreset: presetId,
    toolPlateWidthMm: p.plateWidthMm,
    toolPlateDepthMm: p.plateDepthMm,
    toolBoltPitchXMm: p.boltPitchXMm,
    toolBoltPitchYMm: p.boltPitchYMm,
    toolBoltDiaMm: p.toolBoltDiaMm,
    toolMassKg: p.toolMassKg,
    toolLoadHeightAbovePlateMm: p.toolLoadHeightAbovePlateMm,
    toolOverhangMm: p.toolOverhangMm,
    horizontalForceN: p.horizontalForceN,
    torsionLeverArmMm: p.torsionLeverArmMm,
    verticalForceN: p.verticalForceN,
  };
}

function computeSectionProperties(spec: ColumnSectionSpec): {
  areaMm2: number;
  iMm4: number;
  zMm3: number;
  jMm4: number;
  amMm2: number;
} {
  const d = spec.outerMm;
  const t = spec.wallMm;
  if (spec.shape === 'SHS') {
    const inner = d - 2 * t;
    const areaMm2 = d * d - inner * inner;
    const iMm4 = (Math.pow(d, 4) - Math.pow(inner, 4)) / 12;
    const zMm3 = iMm4 / (d / 2);
    const bm = d - t;
    const amMm2 = bm * bm;
    // Closed thin-walled square Bredt-Batho J = 4 * Am^2 * t / s = bm^3 * t
    const jMm4 = Math.pow(bm, 3) * t;
    return { areaMm2, iMm4, zMm3, jMm4, amMm2 };
  } else {
    const di = d - 2 * t;
    const areaMm2 = (Math.PI / 4) * (d * d - di * di);
    const iMm4 = (Math.PI / 64) * (Math.pow(d, 4) - Math.pow(di, 4));
    const zMm3 = iMm4 / (d / 2);
    const jMm4 = 2 * iMm4;
    const rm = (d - t) / 2;
    const amMm2 = Math.PI * rm * rm;
    return { areaMm2, iMm4, zMm3, jMm4, amMm2 };
  }
}

function evaluateLoadCase(
  input: FloorToolPostInput,
  load: {
    toolMassKg: number;
    toolLoadHeightAbovePlateMm: number;
    toolOverhangMm: number;
    horizontalForceN: number;
    torsionLeverArmMm: number;
    verticalForceN: number;
    toolPlateWidthMm: number;
  }
) {
  const col = COLUMN_SECTIONS[input.columnSectionId];
  const grade = STEEL_GRADES[input.steelGradeId];
  const anchor = ANCHOR_SPECS[input.anchorSize];
  const props = computeSectionProperties(col);

  const postH = Math.max(550, Math.min(1300, input.postHeightMm));
  const baseW = Math.max(220, Math.min(600, input.basePlateWidthMm));
  const baseT = Math.max(8, Math.min(25, input.basePlateThicknessMm));
  const headPlateSize = Math.max(160, Math.min(340, input.headPlateSizeMm));
  const headPlateT = Math.max(8, Math.min(25, input.headPlateThicknessMm));
  const swapPlateT = Math.max(8, Math.min(25, input.swapPlateThicknessMm));

  const headStackHeightMm =
    input.headStyle === 'keyed-flange-clamp'
      ? headPlateT + swapPlateT
      : input.headStyle === 'receiver-socket'
        ? 160 + swapPlateT
        : 120 + swapPlateT;

  const toolWorkingHeightMm = baseT + postH + headStackHeightMm + load.toolLoadHeightAbovePlateMm;
  const gussetH = input.includeBaseGussets ? Math.max(50, Math.min(300, input.gussetHeightMm)) : 0;
  const gussetRun = input.includeBaseGussets ? Math.max(40, Math.min(180, input.gussetRunMm)) : 0;
  const gussetT = input.includeBaseGussets ? Math.max(5, Math.min(16, input.gussetThicknessMm)) : 0;

  // Cantilever height from gusset top (critical un-stiffened column root) to load line
  const rootLeverMm = Math.max(200, postH - gussetH + headStackHeightMm + load.toolLoadHeightAbovePlateMm);
  // Full overturning lever arm to floor underside
  const floorLeverMm = toolWorkingHeightMm;

  const fh = Math.max(0, load.horizontalForceN);
  const fv = Math.max(0, load.verticalForceN);
  const ecc = Math.max(0, load.toolOverhangMm);
  const torqueArm = Math.max(0, load.torsionLeverArmMm);

  const bendingMomentNmm = fh * rootLeverMm + fv * ecc;
  const torsionTorqueNmm = fh * torqueArm;

  const axialStressMpa =
    (fv + (load.toolMassKg + 15) * 9.80665) / props.areaMm2;
  const bendingStressMpa = bendingMomentNmm / props.zMm3;
  const normalStressMpa = axialStressMpa + bendingStressMpa;

  const torsionStressMpa =
    col.shape === 'SHS'
      ? torsionTorqueNmm / (2 * col.wallMm * props.amMm2)
      : (torsionTorqueNmm * (col.outerMm / 2)) / props.jMm4;

  const vonMisesMpa = Math.sqrt(normalStressMpa * normalStressMpa + 3 * torsionStressMpa * torsionStressMpa);
  const safetyFactor = vonMisesMpa > 0.01 ? grade.yieldMpa / vonMisesMpa : 99;

  // Cantilever deflection at column top: delta = F * L^3 / (3 * E * I) + M_ecc * L^2 / (2 * E * I)
  const L_col = Math.max(200, postH - gussetH * 0.65);
  const mTopNmm = fh * (headStackHeightMm + load.toolLoadHeightAbovePlateMm) + fv * ecc;
  const tipDeflectionMm =
    (fh * Math.pow(L_col, 3)) / (3 * grade.eMpa * props.iMm4) +
    (mTopNmm * Math.pow(L_col, 2)) / (2 * grade.eMpa * props.iMm4);

  const postTwistRad = (torsionTorqueNmm * postH) / (grade.gMpa * props.jMm4);
  const postTwistDeg = (postTwistRad * 180) / Math.PI;

  // Baseplate & Anchor equilibrium
  const anchorPlateEdgeDistMm = Math.max(
    Math.ceil(anchor.plateHoleMm * 1.5),
    Math.round(anchor.nomDiaMm * 2.0)
  );
  const anchorPitchMm = Math.max(col.outerMm + 50, baseW - 2 * anchorPlateEdgeDistMm);

  const rhoKgMm3 = 7.85e-6;
  const postMassKg = (postH / 1000) * col.massPerMeterKg;
  const basePlateMassKg = baseW * baseW * baseT * rhoKgMm3;
  const gussetMassKg = input.includeBaseGussets ? 4 * (0.5 * gussetH * gussetRun * gussetT * rhoKgMm3) : 0;
  const headMassKg =
    headPlateSize * headPlateSize * headPlateT * rhoKgMm3 +
    load.toolPlateWidthMm * input.toolPlateDepthMm * swapPlateT * rhoKgMm3;
  const totalPostMassKg = postMassKg + basePlateMassKg + gussetMassKg + headMassKg;

  const totalGravityN = (totalPostMassKg + load.toolMassKg) * 9.80665;
  const overturningMomentNmm = fh * floorLeverMm + fv * ecc;
  const restoringMomentNmm = totalGravityN * (baseW / 2);
  const nTensionBolts = input.anchorPattern === '8-bolt' ? 3 : 2;
  const nTotalBolts = input.anchorPattern === '8-bolt' ? 8 : 4;
  const boltLeverFromToeMm = (baseW + anchorPitchMm) / 2;

  const peakAnchorTensionN = Math.max(
    0,
    (overturningMomentNmm - restoringMomentNmm) / (nTensionBolts * boltLeverFromToeMm)
  );
  const peakAnchorTensionKN = peakAnchorTensionN / 1000;
  const anchorShearPerBoltKN = fh / nTotalBolts / 1000;
  // Combined Class 5.8 anchor interaction check
  const anchorTensileUtilPct = (peakAnchorTensionKN / anchor.class58TensileProofKN) * 100;

  return {
    col,
    grade,
    anchor,
    props,
    postH,
    baseW,
    baseT,
    headPlateSize,
    headPlateT,
    swapPlateT,
    gussetH,
    gussetRun,
    gussetT,
    headStackHeightMm,
    toolWorkingHeightMm,
    bendingMomentNm: bendingMomentNmm / 1000,
    torsionTorqueNm: torsionTorqueNmm / 1000,
    bendingStressMpa: normalStressMpa,
    torsionStressMpa,
    vonMisesMpa,
    safetyFactor,
    tipDeflectionMm,
    postTwistDeg,
    anchorPitchMm,
    anchorPlateEdgeDistMm,
    peakAnchorTensionKN,
    anchorShearPerBoltKN,
    anchorTensileUtilPct,
    totalPostMassKg,
  };
}

export function calculateFloorToolPost(
  input: FloorToolPostInput,
  _unit: UnitSystem = 'mm'
): FloorToolPostResult {
  const activeEval = evaluateLoadCase(input, {
    toolMassKg: input.toolMassKg,
    toolLoadHeightAbovePlateMm: input.toolLoadHeightAbovePlateMm,
    toolOverhangMm: input.toolOverhangMm,
    horizontalForceN: input.horizontalForceN,
    torsionLeverArmMm: input.torsionLeverArmMm,
    verticalForceN: input.verticalForceN,
    toolPlateWidthMm: input.toolPlateWidthMm,
  });

  const warnings: string[] = [];

  // Baseplate cantilever bending from gusset/column toe to anchor line
  const toeHalfSpan = activeEval.col.outerMm / 2 + activeEval.gussetRun;
  const basePlateCantileverMm = Math.max(0, activeEval.anchorPitchMm / 2 - toeHalfSpan);
  const nTens = input.anchorPattern === '8-bolt' ? 3 : 2;
  const totalTensionRowN = activeEval.peakAnchorTensionKN * 1000 * nTens;
  const effectiveBaseWidthMm = Math.max(120, activeEval.baseW * 0.72);
  const basePlateBendingStressMpa =
    (6 * totalTensionRowN * basePlateCantileverMm) /
    (effectiveBaseWidthMm * activeEval.baseT * activeEval.baseT);

  // Quick-change head clearance & pin shear
  const receiverClearanceMm =
    input.headStyle === 'receiver-socket'
      ? input.receiverOuterMm - 2 * input.receiverWallMm - input.insertOuterMm
      : input.headStyle === 'rotary-index-collar'
        ? 2.7
        : 0.5;

  const pinDia = Math.max(10, Math.min(24, input.receiverPinDiaMm));
  const pinAreaMm2 = (Math.PI / 4) * pinDia * pinDia;
  const headShearForceN =
    input.headStyle === 'keyed-flange-clamp'
      ? (activeEval.torsionTorqueNm * 1000) / 110 + input.horizontalForceN
      : (activeEval.bendingMomentNm * 1000) / 110 + input.verticalForceN;
  const lockPinDoubleShearMpa =
    input.headStyle === 'keyed-flange-clamp'
      ? headShearForceN / (2 * (Math.PI / 4) * 12 * 12) // 2x Ø12 locating dowels + 4x M16 bolts carry shear
      : headShearForceN / (2 * pinAreaMm2); // double shear cross pin

  // Swap plate overhang bending stress outside head plate boundary
  const toolHalfBoltSpanX = input.toolBoltPitchXMm / 2;
  const headHalf = activeEval.headPlateSize / 2;
  const swapOverhangMm = Math.max(0, toolHalfBoltSpanX - headHalf);
  const swapPlateCantileverStressMpa =
    (6 * (input.verticalForceN * 0.5) * swapOverhangMm) /
    (Math.max(100, input.toolPlateDepthMm * 0.7) * activeEval.swapPlateT * activeEval.swapPlateT);

  // Multi-tool swap schedule
  const plateSwapSummary: ToolSwapComparisonRow[] = (
    Object.values(TOOL_PLATE_PRESETS).filter((p) => p.id !== 'custom-tool')
  ).map((p) => {
    const ev = evaluateLoadCase(input, {
      toolMassKg: p.toolMassKg,
      toolLoadHeightAbovePlateMm: p.toolLoadHeightAbovePlateMm,
      toolOverhangMm: p.toolOverhangMm,
      horizontalForceN: p.horizontalForceN,
      torsionLeverArmMm: p.torsionLeverArmMm,
      verticalForceN: p.verticalForceN,
      toolPlateWidthMm: p.plateWidthMm,
    });
    return {
      presetId: p.id,
      name: p.name,
      plateSizeStr: `${p.plateWidthMm} × ${p.plateDepthMm} × ${activeEval.swapPlateT} mm`,
      boltPatternStr: `4× M${p.toolBoltDiaMm} (${p.boltPitchXMm} × ${p.boltPitchYMm} mm)`,
      torqueNm: Number(ev.torsionTorqueNm.toFixed(0)),
      combinedSafetyFactor: Number(ev.safetyFactor.toFixed(2)),
      anchorTensionKN: Number(ev.peakAnchorTensionKN.toFixed(1)),
    };
  });

  // Engineering checks & warnings
  if (activeEval.safetyFactor < 2.0) {
    warnings.push(
      `Combined column safety factor is low (${activeEval.safetyFactor.toFixed(2)}×). Step up to a larger hollow section or add taller base gussets.`
    );
  }
  if (activeEval.tipDeflectionMm > 2.0) {
    warnings.push(
      `Lateral post deflection reaches ${activeEval.tipDeflectionMm.toFixed(2)} mm under load — a stiff vice/bender stand should stay ≤ 1.5–2.0 mm.`
    );
  }
  if (input.headStyle === 'receiver-socket' && receiverClearanceMm < 1.2) {
    warnings.push(
      `Receiver socket gap is only ${receiverClearanceMm.toFixed(2)} mm — internal ERW weld seams need ≥ 1.5 mm total clearance unless machined/reamed.`
    );
  }
  if (activeEval.anchorTensileUtilPct > 65) {
    warnings.push(
      `Peak anchor tension (${activeEval.peakAnchorTensionKN.toFixed(1)} kN) exceeds 65% of Class 5.8 proof load; widen the baseplate, use 8-bolt anchoring, or step up anchor diameter.`
    );
  }
  if (activeEval.anchorPitchMm < activeEval.col.outerMm + 2 * activeEval.gussetRun + 30) {
    warnings.push(
      `Baseplate anchors sit too close to the gusset toes for comfortable socket wrench access — increase baseplate width or shorten gusset run.`
    );
  }
  if (basePlateBendingStressMpa > activeEval.grade.yieldMpa * 0.65) {
    warnings.push(
      `Baseplate flange bending stress (${basePlateBendingStressMpa.toFixed(0)} MPa) is high — thicken baseplate to ${activeEval.baseT + 4} mm or extend base gussets closer to bolt line.`
    );
  }

  const headMountDesc =
    input.headStyle === 'keyed-flange-clamp'
      ? `${activeEval.headPlateSize}×${activeEval.headPlateSize}×${activeEval.headPlateT} mm Flange + 2× Ø12 mm Dowels + 4× M16 Captive Studs / Flange Nuts`
      : input.headStyle === 'receiver-socket'
        ? `${input.receiverOuterMm}×${input.receiverOuterMm}×${input.receiverWallMm} mm Outer Sleeve + Ø${pinDia} mm Pin + 2× M12 Jam Screws`
        : `Ø101.6×5 mm Swivel Collar + Ø${pinDia} mm 4-Pos Index Pin + 2× M12 Lock Bolts`;

  const cutList: FloorToolPostCutItem[] = [
    {
      itemNo: 1,
      partName: 'Pedestal Main Vertical Column',
      qty: 1,
      material: `${activeEval.col.label} (${input.steelGradeId.toUpperCase()})`,
      dimensionsMm: `${activeEval.postH} mm length (square-cut ends)`,
      notes: 'Optional: pack with kiln-dried sand before capping to damp hammer ring.',
    },
    {
      itemNo: 2,
      partName: 'Concrete Floor Anchor Baseplate',
      qty: 1,
      material: 'Mild Steel Plate (S275 / A36)',
      dimensionsMm: `${activeEval.baseW} × ${activeEval.baseW} × ${activeEval.baseT} mm`,
      notes: `${input.anchorPattern === '8-bolt' ? 8 : 4}× Ø${activeEval.anchor.plateHoleMm} mm holes on ${activeEval.anchorPitchMm} mm square pitch.`,
    },
    ...(input.includeBaseGussets
      ? [
          {
            itemNo: 3,
            partName: 'Lower Column Triangular Spine Gussets',
            qty: 4,
            material: 'Mild Steel Plate',
            dimensionsMm: `${activeEval.gussetH} (H) × ${activeEval.gussetRun} (W) × ${activeEval.gussetT} mm`,
            notes: 'Clip inside 90° corner 10×10 mm for base fillet weld clearance.',
          },
        ]
      : []),
    {
      itemNo: 4,
      partName: 'Pedestal Quick-Change Head Assembly',
      qty: 1,
      material: 'Steel Plate + Precision Pins / Hardware',
      dimensionsMm: headMountDesc,
      notes: `Total head stack ${activeEval.headStackHeightMm} mm above column top.`,
    },
    {
      itemNo: 5,
      partName: `Individual Tool Swap Plate (${TOOL_PLATE_PRESETS[input.activeToolPreset].shortName})`,
      qty: 1,
      material: 'Mild Steel Plate (one per tool)',
      dimensionsMm: `${input.toolPlateWidthMm} × ${input.toolPlateDepthMm} × ${activeEval.swapPlateT} mm`,
      notes: `Drilled 4× Ø${input.toolBoltDiaMm + 1.5} mm (${input.toolBoltPitchXMm}×${input.toolBoltPitchYMm} mm) + quick-change head match.`,
    },
    {
      itemNo: 6,
      partName: 'Concrete Anchor Hardware Set',
      qty: input.anchorPattern === '8-bolt' ? 8 : 4,
      material: `${input.anchorSize} Steel Expansion Wedge or Resin Studs`,
      dimensionsMm: `${input.anchorSize} × 120–150 mm embedment`,
      notes: `Drill concrete with Ø${activeEval.anchor.nomDiaMm} mm masonry bit (min slab ${activeEval.anchor.minSlabThicknessMm} mm, min edge ${activeEval.anchor.minConcreteEdgeDistMm} mm).`,
    },
  ];

  const buildSteps: string[] = [
    `Cut and drill the ${activeEval.baseW}×${activeEval.baseW}×${activeEval.baseT} mm floor baseplate (${input.anchorPattern === '8-bolt' ? 8 : 4}× Ø${activeEval.anchor.plateHoleMm} mm holes at ${activeEval.anchorPitchMm} mm pitch), then scribe column centerlines across the top face.`,
    `Stand the ${activeEval.postH} mm ${activeEval.col.label} dead plumb on the baseplate center, tack all 4 sides, verify square in two orthogonal planes, and full-pass weld the root${input.includeBaseGussets ? ` plus 4× ${activeEval.gussetH}×${activeEval.gussetRun}×${activeEval.gussetT} mm corner gussets` : ''}.`,
    input.headStyle === 'keyed-flange-clamp'
      ? `Weld the ${activeEval.headPlateSize}×${activeEval.headPlateSize}×${activeEval.headPlateT} mm top flange dead level to the column top, fit 4× captive M16 studs (or tap M16) plus 2× asymmetric Ø12 mm press-fit locator dowel pins, and match-drill each ${activeEval.swapPlateT} mm tool swap plate with Ø17.5 mm bolt bores + Ø12.4 mm dowel bores (pair with swing C-washers for fast lift-off swaps).`
      : input.headStyle === 'receiver-socket'
        ? `Weld the ${input.receiverOuterMm}×${input.receiverOuterMm}×${input.receiverWallMm} mm vertical receiver sleeve squarely onto the column cap with two M12 weld-nuts at 90° for anti-rattle jack bolts, drill the Ø${pinDia}.5 mm cross-pin bore, and weld a matching ${input.insertOuterMm} mm stub underneath each tool swap plate.`
        : `Weld the Ø101.6×5 mm rotary outer collar to the post cap with two M12 lock-nuts and a Ø${pinDia}.5 mm index bore, then weld the Ø88.9×5 mm spigot (drilled at 0°/90°/180°/270°) under each tool swap plate.`,
    `Position the post on clean concrete (≥ ${activeEval.anchor.minSlabThicknessMm} mm slab thickness, ≥ ${activeEval.anchor.minConcreteEdgeDistMm} mm from slab edges/joints), hammer-drill Ø${activeEval.anchor.nomDiaMm} mm holes through the baseplate, vacuum dust, shim any floor wobble with slotted steel horseshoe shims, and torque ${input.anchorSize} anchors to manufacturer spec.`,
  ];

  const equations: VerifiedEquationItem[] = [
    {
      id: 'ftp-bending',
      name: 'Column Root Bending & Section Modulus',
      formula: 'σ_b = (F_h·L_root + F_v·e) / Z + F_axial / A',
      substitution: `(${input.horizontalForceN}×${Math.round(activeEval.postH - activeEval.gussetH + activeEval.headStackHeightMm + input.toolLoadHeightAbovePlateMm)} + ${input.verticalForceN}×${input.toolOverhangMm}) / ${activeEval.props.zMm3.toFixed(0)}`,
      resultDisplay: `${activeEval.bendingStressMpa.toFixed(1)} MPa (M = ${activeEval.bendingMomentNm.toFixed(2)} kN·m)`,
      standard: 'Euler-Bernoulli Beam Theory',
      classification: 'analytical',
    },
    {
      id: 'ftp-torsion',
      name: 'Closed-Section Bredt-Batho / Polar Torsion',
      formula:
        activeEval.col.shape === 'SHS'
          ? 'τ = T / (2·t·A_m),   θ = T·L / (G·(B−t)³·t)'
          : 'τ = T·(OD/2) / J,   θ = T·L / (G·J)',
      substitution: `T = ${activeEval.torsionTorqueNm.toFixed(2)} kN·m (${input.horizontalForceN} N × ${input.torsionLeverArmMm} mm sweep)`,
      resultDisplay: `τ = ${activeEval.torsionStressMpa.toFixed(1)} MPa · θ = ${activeEval.postTwistDeg.toFixed(2)}°`,
      standard: 'Bredt-Batho Closed Thin-Wall Torsion (G = 76.9 GPa)',
      classification: 'analytical',
    },
    {
      id: 'ftp-vm',
      name: 'Von Mises Combined Stress & Yield Safety Factor',
      formula: 'σ_vm = √(σ_b² + 3·τ²),   SF = S_y / σ_vm',
      substitution: `√(${activeEval.bendingStressMpa.toFixed(1)}² + 3×${activeEval.torsionStressMpa.toFixed(1)}²), S_y = ${activeEval.grade.yieldMpa} MPa`,
      resultDisplay: `σ_vm = ${activeEval.vonMisesMpa.toFixed(1)} MPa · SF = ${activeEval.safetyFactor.toFixed(2)}×`,
      standard: 'Distortion-Energy Yield Criterion',
      classification: 'analytical',
    },
    {
      id: 'ftp-anchors',
      name: 'Baseplate Overturning & Concrete Anchor Bolt Tension',
      formula: 'T_bolt = max(0, (M_ot − W_tot·B/2) / (n_tens · (B + P)/2))',
      substitution: `M_ot = ${(input.horizontalForceN * activeEval.toolWorkingHeightMm / 1000 + input.verticalForceN * input.toolOverhangMm / 1000).toFixed(0)} N·m, n_tens = ${nTens}, P = ${activeEval.anchorPitchMm} mm`,
      resultDisplay: `${activeEval.peakAnchorTensionKN.toFixed(2)} kN / bolt (${activeEval.anchorTensileUtilPct.toFixed(1)}% proof)`,
      standard: 'Rigid Baseplate Toe-Pivot Statics + ISO 898-1 Area',
      classification: 'analytical',
    },
    {
      id: 'ftp-deflection',
      name: 'Lateral Tip Deflection & Quick-Change Clearance',
      formula: 'δ = F_h·L³/(3·E·I) + M_top·L²/(2·E·I)',
      substitution: `E = 200,000 MPa, I = ${(activeEval.props.iMm4 / 1e4).toFixed(1)} cm⁴`,
      resultDisplay: `δ = ${activeEval.tipDeflectionMm.toFixed(2)} mm · Head pin shear = ${lockPinDoubleShearMpa.toFixed(1)} MPa`,
      standard: 'Cantilever Deflection + Double-Shear Pin Check',
      classification: 'analytical',
    },
  ];

  return {
    columnSpec: activeEval.col,
    sectionAreaMm2: Number(activeEval.props.areaMm2.toFixed(1)),
    momentOfInertiaMm4: Number(activeEval.props.iMm4.toFixed(0)),
    sectionModulusMm3: Number(activeEval.props.zMm3.toFixed(0)),
    polarModulusJmm4: Number(activeEval.props.jMm4.toFixed(0)),
    effectiveCantileverHeightMm: Math.round(activeEval.postH - activeEval.gussetH * 0.65),
    toolWorkingHeightMm: Math.round(activeEval.toolWorkingHeightMm),
    bendingMomentNm: Number(activeEval.bendingMomentNm.toFixed(1)),
    torsionTorqueNm: Number(activeEval.torsionTorqueNm.toFixed(1)),
    columnBendingStressMpa: Number(activeEval.bendingStressMpa.toFixed(1)),
    columnTorsionStressMpa: Number(activeEval.torsionStressMpa.toFixed(1)),
    columnVonMisesStressMpa: Number(activeEval.vonMisesMpa.toFixed(1)),
    columnSafetyFactor: Number(activeEval.safetyFactor.toFixed(2)),
    tipDeflectionMm: Number(activeEval.tipDeflectionMm.toFixed(2)),
    postTwistDeg: Number(activeEval.postTwistDeg.toFixed(2)),
    anchorPitchMm: activeEval.anchorPitchMm,
    anchorPlateEdgeDistMm: activeEval.anchorPlateEdgeDistMm,
    anchorConcreteHoleMm: activeEval.anchor.nomDiaMm,
    anchorSteelHoleMm: activeEval.anchor.plateHoleMm,
    peakAnchorTensionKN: Number(activeEval.peakAnchorTensionKN.toFixed(2)),
    anchorShearPerBoltKN: Number(activeEval.anchorShearPerBoltKN.toFixed(2)),
    anchorTensileUtilPct: Number(activeEval.anchorTensileUtilPct.toFixed(1)),
    basePlateBendingStressMpa: Number(basePlateBendingStressMpa.toFixed(1)),
    headStackHeightMm: activeEval.headStackHeightMm,
    receiverClearanceMm: Number(receiverClearanceMm.toFixed(2)),
    lockPinDoubleShearMpa: Number(lockPinDoubleShearMpa.toFixed(1)),
    swapPlateCantileverStressMpa: Number(swapPlateCantileverStressMpa.toFixed(1)),
    totalPostMassKg: Number(activeEval.totalPostMassKg.toFixed(1)),
    plateSwapSummary,
    cutList,
    warnings,
    buildSteps,
    equations,
  };
}

// ============================================================================
// 1:1 CAM DXF & PRINTABLE HTML TEMPLATE EXPORTERS FOR BASE & TOOL SWAP PLATES
// ============================================================================

export type ToolPostExportPlateKind = 'baseplate' | 'tool-swap-plate' | 'head-flange';

interface ExportPlateGeom {
  title: string;
  widthMm: number;
  heightMm: number;
  holes: Array<{ x: number; y: number; diaMm: number; label: string; layer: string }>;
  centerRect?: { w: number; h: number };
}

function getExportPlateGeometry(
  input: FloorToolPostInput,
  res: FloorToolPostResult,
  kind: ToolPostExportPlateKind
): ExportPlateGeom {
  if (kind === 'baseplate') {
    const w = input.basePlateWidthMm;
    const h = input.basePlateWidthMm;
    const half = res.anchorPitchMm / 2;
    const coords: Array<[number, number]> = [
      [w / 2 - half, h / 2 - half],
      [w / 2 + half, h / 2 - half],
      [w / 2 + half, h / 2 + half],
      [w / 2 - half, h / 2 + half],
    ];
    if (input.anchorPattern === '8-bolt') {
      coords.push(
        [w / 2, h / 2 - half],
        [w / 2 + half, h / 2],
        [w / 2, h / 2 + half],
        [w / 2 - half, h / 2]
      );
    }
    return {
      title: `Floor Anchor Baseplate (${w}×${h}×${input.basePlateThicknessMm} mm, ${input.anchorPattern} ${input.anchorSize})`,
      widthMm: w,
      heightMm: h,
      holes: coords.map(([x, y], idx) => ({
        x,
        y,
        diaMm: res.anchorSteelHoleMm,
        label: `A${idx + 1}`,
        layer: 'ANCHOR_HOLES',
      })),
      centerRect: { w: res.columnSpec.outerMm, h: res.columnSpec.outerMm },
    };
  }

  const headHalf = Math.min(80, Math.round(input.headPlateSizeMm * 0.36));
  if (kind === 'head-flange') {
    const w = input.headPlateSizeMm;
    const h = input.headPlateSizeMm;
    const holes: ExportPlateGeom['holes'] = [
      { x: w / 2 - headHalf, y: h / 2 - headHalf, diaMm: 14.0, label: 'M16_TAP', layer: 'HEAD_HOLES' },
      { x: w / 2 + headHalf, y: h / 2 - headHalf, diaMm: 14.0, label: 'M16_TAP', layer: 'HEAD_HOLES' },
      { x: w / 2 + headHalf, y: h / 2 + headHalf, diaMm: 14.0, label: 'M16_TAP', layer: 'HEAD_HOLES' },
      { x: w / 2 - headHalf, y: h / 2 + headHalf, diaMm: 14.0, label: 'M16_TAP', layer: 'HEAD_HOLES' },
      // Asymmetric dowel pins so swap plates never drop on backwards
      { x: w / 2 - headHalf * 0.65, y: h / 2 + 12, diaMm: 12.0, label: 'DOWEL_1', layer: 'DOWELS' },
      { x: w / 2 + headHalf * 0.65, y: h / 2 - 12, diaMm: 12.0, label: 'DOWEL_2', layer: 'DOWELS' },
    ];
    return {
      title: `Pedestal Head Cap Plate (${w}×${h}×${input.headPlateThicknessMm} mm, tap M16 + Ø12 dowels)`,
      widthMm: w,
      heightMm: h,
      holes,
      centerRect: { w: res.columnSpec.outerMm, h: res.columnSpec.outerMm },
    };
  }

  // Individual Quick-Change Tool Swap Plate
  const w = input.toolPlateWidthMm;
  const h = input.toolPlateDepthMm;
  const holes: ExportPlateGeom['holes'] = [];

  // Tool mounting holes (4-bolt pattern centered on plate)
  const tx = input.toolBoltPitchXMm / 2;
  const ty = input.toolBoltPitchYMm / 2;
  const toolHoleDia = input.toolBoltDiaMm + 1.5;
  holes.push(
    { x: w / 2 - tx, y: h / 2 - ty, diaMm: toolHoleDia, label: 'TOOL', layer: 'TOOL_HOLES' },
    { x: w / 2 + tx, y: h / 2 - ty, diaMm: toolHoleDia, label: 'TOOL', layer: 'TOOL_HOLES' },
    { x: w / 2 + tx, y: h / 2 + ty, diaMm: toolHoleDia, label: 'TOOL', layer: 'TOOL_HOLES' },
    { x: w / 2 - tx, y: h / 2 + ty, diaMm: toolHoleDia, label: 'TOOL', layer: 'TOOL_HOLES' }
  );

  // Quick-change head interface holes (if keyed-flange-clamp)
  if (input.headStyle === 'keyed-flange-clamp') {
    holes.push(
      { x: w / 2 - headHalf, y: h / 2 - headHalf, diaMm: 17.5, label: 'QC_M16', layer: 'QUICK_HEAD' },
      { x: w / 2 + headHalf, y: h / 2 - headHalf, diaMm: 17.5, label: 'QC_M16', layer: 'QUICK_HEAD' },
      { x: w / 2 + headHalf, y: h / 2 + headHalf, diaMm: 17.5, label: 'QC_M16', layer: 'QUICK_HEAD' },
      { x: w / 2 - headHalf, y: h / 2 + headHalf, diaMm: 17.5, label: 'QC_M16', layer: 'QUICK_HEAD' },
      { x: w / 2 - headHalf * 0.65, y: h / 2 + 12, diaMm: 12.4, label: 'LOC_PIN', layer: 'DOWELS' },
      { x: w / 2 + headHalf * 0.65, y: h / 2 - 12, diaMm: 12.4, label: 'LOC_PIN', layer: 'DOWELS' }
    );
  }

  return {
    title: `Quick-Change Tool Plate: ${TOOL_PLATE_PRESETS[input.activeToolPreset].name} (${w}×${h}×${input.swapPlateThicknessMm} mm)`,
    widthMm: w,
    heightMm: h,
    holes,
    centerRect:
      input.headStyle === 'receiver-socket'
        ? { w: input.insertOuterMm, h: input.insertOuterMm }
        : input.headStyle === 'rotary-index-collar'
          ? { w: 88.9, h: 88.9 }
          : undefined,
  };
}

export function buildToolPostPlateDxf(
  input: FloorToolPostInput,
  res: FloorToolPostResult,
  kind: ToolPostExportPlateKind
): string {
  const g = getExportPlateGeometry(input, res, kind);
  let dxf = `0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n`;
  const corners = [
    { x: 0, y: 0 },
    { x: g.widthMm, y: 0 },
    { x: g.widthMm, y: g.heightMm },
    { x: 0, y: g.heightMm },
  ];
  for (let i = 0; i < corners.length; i++) {
    const a = corners[i];
    const b = corners[(i + 1) % corners.length];
    dxf += `0\nLINE\n8\nOUTLINE\n10\n${a.x.toFixed(4)}\n20\n${a.y.toFixed(4)}\n30\n0.0\n11\n${b.x.toFixed(4)}\n21\n${b.y.toFixed(4)}\n31\n0.0\n`;
  }
  for (const h of g.holes) {
    dxf += `0\nCIRCLE\n8\n${h.layer}\n10\n${h.x.toFixed(4)}\n20\n${h.y.toFixed(4)}\n30\n0.0\n40\n${(h.diaMm / 2).toFixed(4)}\n`;
  }
  if (g.centerRect) {
    const x0 = g.widthMm / 2 - g.centerRect.w / 2;
    const y0 = g.heightMm / 2 - g.centerRect.h / 2;
    const rectPts = [
      { x: x0, y: y0 },
      { x: x0 + g.centerRect.w, y: y0 },
      { x: x0 + g.centerRect.w, y: y0 + g.centerRect.h },
      { x: x0, y: y0 + g.centerRect.h },
    ];
    for (let i = 0; i < rectPts.length; i++) {
      const a = rectPts[i];
      const b = rectPts[(i + 1) % rectPts.length];
      dxf += `0\nLINE\n8\nSCRIBE_REF\n10\n${a.x.toFixed(4)}\n20\n${a.y.toFixed(4)}\n30\n0.0\n11\n${b.x.toFixed(4)}\n21\n${b.y.toFixed(4)}\n31\n0.0\n`;
    }
  }
  dxf += `0\nENDSEC\n0\nEOF\n`;
  return dxf;
}

export function buildToolPostPlateHtml(
  input: FloorToolPostInput,
  res: FloorToolPostResult,
  kind: ToolPostExportPlateKind
): string {
  const g = getExportPlateGeometry(input, res, kind);
  const pad = 12;
  const svgW = g.widthMm + 2 * pad;
  const svgH = g.heightMm + 2 * pad + 22;

  const holesSvg = g.holes
    .map((h) => {
      const color =
        h.layer === 'TOOL_HOLES' ? '#2563eb' : h.layer === 'DOWELS' ? '#059669' : '#dc2626';
      return `<circle cx="${(h.x + pad).toFixed(2)}" cy="${(h.y + pad).toFixed(2)}" r="${(h.diaMm / 2).toFixed(2)}" fill="none" stroke="${color}" stroke-width="0.4"/>
<line x1="${(h.x + pad - 3).toFixed(2)}" y1="${(h.y + pad).toFixed(2)}" x2="${(h.x + pad + 3).toFixed(2)}" y2="${(h.y + pad).toFixed(2)}" stroke="${color}" stroke-width="0.25"/>
<line x1="${(h.x + pad).toFixed(2)}" y1="${(h.y + pad - 3).toFixed(2)}" x2="${(h.x + pad).toFixed(2)}" y2="${(h.y + pad + 3).toFixed(2)}" stroke="${color}" stroke-width="0.25"/>
<text x="${(h.x + pad + h.diaMm / 2 + 1.5).toFixed(2)}" y="${(h.y + pad + 1).toFixed(2)}" font-size="3.0" fill="${color}">${h.label} Ø${h.diaMm.toFixed(1)}</text>`;
    })
    .join('');

  const centerScribe = g.centerRect
    ? `<rect x="${(pad + g.widthMm / 2 - g.centerRect.w / 2).toFixed(2)}" y="${(pad + g.heightMm / 2 - g.centerRect.h / 2).toFixed(2)}" width="${g.centerRect.w.toFixed(2)}" height="${g.centerRect.h.toFixed(2)}" fill="none" stroke="#64748b" stroke-dasharray="2.5,2" stroke-width="0.35"/>`
    : '';

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"/><title>${g.title}</title>
<style>@page{margin:10mm;}body{font-family:system-ui,sans-serif;margin:0;padding:10mm;}@media print{.no-print{display:none;}}</style></head>
<body>
<div class="no-print" style="margin-bottom:10px;"><button onclick="window.print()" style="padding:8px 14px;background:#0f172a;color:#fff;border:none;border-radius:6px;font-weight:700;cursor:pointer;">Print 1:1 Scale (100% / Actual Size)</button></div>
<h2 style="margin:0 0 4px;font-size:15px;">${g.title}</h2>
<p style="margin:0 0 8px;font-size:11px;color:#475569;">Center punch crosshairs directly through this 1:1 template. Verify 50.0 mm calibration bar before drilling.</p>
<svg xmlns="http://www.w3.org/2000/svg" width="${svgW}mm" height="${svgH}mm" viewBox="0 0 ${svgW} ${svgH}" style="border:0.5pt dashed #94a3b8;">
  <rect x="${pad}" y="${pad}" width="${g.widthMm}" height="${g.heightMm}" fill="#f8fafc" stroke="#0f172a" stroke-width="0.5"/>
  ${centerScribe}
  ${holesSvg}
  <g transform="translate(${pad},${g.heightMm + pad + 10})">
    <line x1="0" y1="0" x2="50" y2="0" stroke="#0f172a" stroke-width="0.5"/>
    <line x1="0" y1="-2" x2="0" y2="2" stroke="#0f172a" stroke-width="0.5"/>
    <line x1="50" y1="-2" x2="50" y2="2" stroke="#0f172a" stroke-width="0.5"/>
    <text x="0" y="5.5" font-size="3.2" font-weight="700" font-family="monospace">SCALE CHECK: 50.0 mm EXACT</text>
  </g>
</svg></body></html>`;
}
