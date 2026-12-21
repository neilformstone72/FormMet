import { UnitSystem } from '../types/engineering';
import { COACH_MATERIALS, CoachMaterialId, CoachMaterialSpec } from './coachbuildingMath';
import { VerifiedEquationItem } from './equationsCatalog';

export type PunchOperationType = 'piercing' | 'blanking';
export type PunchShapeType = 'round' | 'oblong-slot' | 'square-rect';
export type PunchFaceGrindType =
  | 'flat'
  | 'concave-crescent'
  | 'rooftop-double'
  | 'single-bevel';

export type ShopPressPresetId =
  | 'arbor-1t'
  | 'arbor-2t'
  | 'arbor-3t'
  | 'roper-whitney-no5'
  | 'hydraulic-12t'
  | 'hydraulic-20t'
  | 'custom-press';

export interface PunchMaterialShearData {
  shearStrengthMPa: number; // τ_shear (MPa)
  clearancePctPerSide: number; // Optimal radial clearance per side (% of t)
  penetrationFractionKp: number; // Shear penetration fraction before fracture (SME Die Design)
  minDiaToThickRatio: number; // Minimum safe punch D / t ratio
}

export const PUNCH_MATERIAL_SHEAR: Record<CoachMaterialId, PunchMaterialShearData> = {
  'body-steel-cr4': {
    shearStrengthMPa: 250,
    clearancePctPerSide: 6.0,
    penetrationFractionKp: 0.50,
    minDiaToThickRatio: 1.2,
  },
  'mild-steel-cr1': {
    shearStrengthMPa: 300,
    clearancePctPerSide: 7.0,
    penetrationFractionKp: 0.45,
    minDiaToThickRatio: 1.3,
  },
  'alu-1050-h14': {
    shearStrengthMPa: 75,
    clearancePctPerSide: 5.0,
    penetrationFractionKp: 0.60,
    minDiaToThickRatio: 1.0,
  },
  'alu-3003-h14': {
    shearStrengthMPa: 100,
    clearancePctPerSide: 5.0,
    penetrationFractionKp: 0.55,
    minDiaToThickRatio: 1.0,
  },
  'alu-5052-h32': {
    shearStrengthMPa: 140,
    clearancePctPerSide: 6.0,
    penetrationFractionKp: 0.50,
    minDiaToThickRatio: 1.1,
  },
  'alu-5251-h22': {
    shearStrengthMPa: 135,
    clearancePctPerSide: 6.0,
    penetrationFractionKp: 0.50,
    minDiaToThickRatio: 1.1,
  },
  'alu-6061-t6': {
    shearStrengthMPa: 205,
    clearancePctPerSide: 7.5,
    penetrationFractionKp: 0.35,
    minDiaToThickRatio: 1.4,
  },
  'stainless-304': {
    shearStrengthMPa: 440,
    clearancePctPerSide: 8.5,
    penetrationFractionKp: 0.35,
    minDiaToThickRatio: 2.0,
  },
};

export interface ShopPressSpec {
  id: ShopPressPresetId;
  name: string;
  shortName: string;
  capacityTonnes: number;
  note: string;
}

export const SHOP_PRESS_PRESETS: Record<ShopPressPresetId, ShopPressSpec> = {
  'arbor-1t': {
    id: 'arbor-1t',
    name: '1-Tonne Bench Arbor Press (Rack & Pinion)',
    shortName: '1 t Arbor Press',
    capacityTonnes: 1.0,
    note: 'Great for thin aluminium & up to Ø10–12 mm holes in 1.0 mm mild steel with a shear-ground punch.',
  },
  'arbor-2t': {
    id: 'arbor-2t',
    name: '2-Tonne Bench Arbor Press (Rack & Pinion)',
    shortName: '2 t Arbor Press',
    capacityTonnes: 2.0,
    note: 'Versatile garage press; with concave/rooftop shear punches up to ~Ø20 mm in 1.2 mm mild steel.',
  },
  'arbor-3t': {
    id: 'arbor-3t',
    name: '3-Tonne Heavy Arbor Press (Ratchet / Compound)',
    shortName: '3 t Arbor Press',
    capacityTonnes: 3.0,
    note: 'Handles 1.5–2.0 mm steel panels & larger grommet / Dzuz fastener cutouts cleanly.',
  },
  'roper-whitney-no5': {
    id: 'roper-whitney-no5',
    name: 'Roper Whitney No. 5 Jr. Hand Punch (1.2 t)',
    shortName: 'Roper Whitney No. 5',
    capacityTonnes: 1.2,
    note: 'Handheld compound-lever punch rated ~1.2 t (up to Ø7 mm in 1.6 mm mild steel).',
  },
  'hydraulic-12t': {
    id: 'hydraulic-12t',
    name: '12-Tonne Hydraulic H-Frame Shop Press',
    shortName: '12 t Hydraulic Press',
    capacityTonnes: 12.0,
    note: 'Easily handles thick chassis brackets, dimple-die pre-punches & stainless sheet.',
  },
  'hydraulic-20t': {
    id: 'hydraulic-20t',
    name: '20-Tonne Hydraulic H-Frame Shop Press',
    shortName: '20 t Hydraulic Press',
    capacityTonnes: 20.0,
    note: 'Heavy blanking, large chassis lightening holes & 3–4 mm plate piercing.',
  },
  'custom-press': {
    id: 'custom-press',
    name: 'Custom Shop Press (Enter Tonnage)',
    shortName: 'Custom Press',
    capacityTonnes: 2.0,
    note: 'Enter your exact arbor or hydraulic press rating below.',
  },
};

export interface PunchingDieInput {
  operationType: PunchOperationType;
  shapeType: PunchShapeType;
  materialId: CoachMaterialId;
  thicknessMm: number;

  // Nominal target size (hole size for piercing, finished disc/blank size for blanking)
  diameterMm: number; // Used for round
  slotLengthMm: number; // Used for oblong-slot & square-rect
  slotWidthMm: number; // Used for oblong-slot & square-rect

  // Shear grind & punch rod geometry
  faceGrind: PunchFaceGrindType;
  shearHeightMm: number; // Drop height h of shear grind (typically 1.0 * t to 1.5 * t)
  punchStickoutMm: number; // Unsupported punch rod length from holder to tip (for buckling check)
  clearanceOverridePct: number | null; // Optional manual radial clearance % per side (null = handbook default)

  // Press setup
  pressId: ShopPressPresetId;
  pressCapacityTonnes: number;
}

export interface PunchingPresetDef {
  id: string;
  label: string;
  summary: string;
  patch: Partial<PunchingDieInput>;
}

export const PUNCHING_DIE_PRESETS: PunchingPresetDef[] = [
  {
    id: 'arbor-10mm-cr4',
    label: 'Ø10 mm Hole · 1.0 mm CR4 (1 t Arbor)',
    summary: 'Shows how a paper-punch concave grind drops a Ø10 mm steel hole from 0.80 t flat down to ~0.27 t.',
    patch: {
      operationType: 'piercing',
      shapeType: 'round',
      materialId: 'body-steel-cr4',
      thicknessMm: 1.0,
      diameterMm: 10,
      faceGrind: 'concave-crescent',
      shearHeightMm: 1.0,
      punchStickoutMm: 28,
      clearanceOverridePct: null,
      pressId: 'arbor-1t',
      pressCapacityTonnes: 1.0,
    },
  },
  {
    id: 'arbor-16mm-steel-2t',
    label: 'Ø16 mm Grommet · 1.5 mm Steel (2 t Arbor)',
    summary: 'Flat punch stalls a 2 t arbor press (~2.31 t), while a balanced rooftop shear grind cuts cleanly (~0.72 t).',
    patch: {
      operationType: 'piercing',
      shapeType: 'round',
      materialId: 'mild-steel-cr1',
      thicknessMm: 1.5,
      diameterMm: 16,
      faceGrind: 'rooftop-double',
      shearHeightMm: 1.5,
      punchStickoutMm: 30,
      clearanceOverridePct: null,
      pressId: 'arbor-2t',
      pressCapacityTonnes: 2.0,
    },
  },
  {
    id: 'arbor-20mm-alu',
    label: 'Ø20 mm Wiring Hole · 1.2 mm 3003 Alu',
    summary: 'Clean burr-free loom pass-through hole in alloy bulkhead on a 1 t arbor press.',
    patch: {
      operationType: 'piercing',
      shapeType: 'round',
      materialId: 'alu-3003-h14',
      thicknessMm: 1.2,
      diameterMm: 20,
      faceGrind: 'concave-crescent',
      shearHeightMm: 1.2,
      punchStickoutMm: 28,
      clearanceOverridePct: null,
      pressId: 'arbor-1t',
      pressCapacityTonnes: 1.0,
    },
  },
  {
    id: 'blank-washer-25mm',
    label: 'Blank Ø25 mm Alu Shim / Washer · 1.5 mm 5052',
    summary: 'Blanking mode: die bore equals nominal Ø25.00 mm and clearance is subtracted from the punch.',
    patch: {
      operationType: 'blanking',
      shapeType: 'round',
      materialId: 'alu-5052-h32',
      thicknessMm: 1.5,
      diameterMm: 25,
      faceGrind: 'flat',
      shearHeightMm: 0,
      punchStickoutMm: 25,
      clearanceOverridePct: null,
      pressId: 'arbor-3t',
      pressCapacityTonnes: 3.0,
    },
  },
  {
    id: 'slot-dzus-6x18',
    label: '6×18 mm Oblong Slot · 1.2 mm 5251 Alu',
    summary: 'Adjustable mounting slot for bonnet/shroud panels with exact oblong perimeter & die sizing.',
    patch: {
      operationType: 'piercing',
      shapeType: 'oblong-slot',
      materialId: 'alu-5251-h22',
      thicknessMm: 1.2,
      slotLengthMm: 18,
      slotWidthMm: 6,
      faceGrind: 'rooftop-double',
      shearHeightMm: 1.2,
      punchStickoutMm: 24,
      clearanceOverridePct: null,
      pressId: 'arbor-1t',
      pressCapacityTonnes: 1.0,
    },
  },
];

export interface PunchingDieResult {
  material: CoachMaterialSpec;
  shearData: PunchMaterialShearData;
  press: ShopPressSpec;

  // Geometry & Exact Punch/Die Sizing
  cutPerimeterMm: number;
  punchAreaMm2: number;
  clearancePerSidePct: number;
  clearancePerSideMm: number;
  totalDiametralClearanceMm: number;
  punchSizeLabel: string;
  dieSizeLabel: string;
  punchDimPrimaryMm: number;
  dieDimPrimaryMm: number;
  dieStraightLandMm: number;
  dieReliefBoreMm: number;
  recommendedDieOdMm: number;
  recommendedDieThickMm: number;

  // Exact Tonnage & Shear-Grind Savings
  flatForceN: number;
  flatForceTonnes: number;
  activeForceN: number;
  activeForceTonnes: number;
  shearReductionPct: number;
  shearAngleDeg: number;
  shearPlacementAdvice: string;
  strippingForceN: number;
  strippingForceTonnes: number;

  // Press Capacity Audit
  flatFitsPress: boolean;
  activeFitsPress: boolean;
  pressLoadPct: number;
  pressVerdict: 'passes-easily' | 'saved-by-shear' | 'near-limit' | 'exceeds-press';
  pressVerdictLabel: string;

  // Punch Strength & Buckling Audit (Hardened Silver Steel / O1 / HSS)
  punchCompressiveStressMPa: number;
  eulerBucklingLoadN: number;
  bucklingSafetyFactor: number;
  punchStrengthOk: boolean;

  // DIY Silver Steel / O1 Build & Heat-Treat Notes
  toolSteelNotes: Array<{ label: string; detail: string }>;
  warnings: string[];
  equations: VerifiedEquationItem[];
}

export function createDefaultPunchingDieInput(): PunchingDieInput {
  const p = PUNCHING_DIE_PRESETS[0].patch;
  return {
    operationType: p.operationType ?? 'piercing',
    shapeType: p.shapeType ?? 'round',
    materialId: p.materialId ?? 'body-steel-cr4',
    thicknessMm: p.thicknessMm ?? 1.0,
    diameterMm: p.diameterMm ?? 10,
    slotLengthMm: p.slotLengthMm ?? 18,
    slotWidthMm: p.slotWidthMm ?? 6,
    faceGrind: p.faceGrind ?? 'concave-crescent',
    shearHeightMm: p.shearHeightMm ?? 1.0,
    punchStickoutMm: p.punchStickoutMm ?? 28,
    clearanceOverridePct: null,
    pressId: p.pressId ?? 'arbor-1t',
    pressCapacityTonnes: p.pressCapacityTonnes ?? 1.0,
  };
}

export function calculatePunchingDie(
  input: PunchingDieInput,
  unit: UnitSystem = 'mm'
): PunchingDieResult {
  const material = COACH_MATERIALS[input.materialId];
  const shearData = PUNCH_MATERIAL_SHEAR[input.materialId];
  const basePress = SHOP_PRESS_PRESETS[input.pressId];
  const pressCapT = Math.max(0.25, input.pressCapacityTonnes);

  const t = Math.max(0.3, Math.min(6.0, input.thicknessMm));
  const clearancePct =
    input.clearanceOverridePct !== null && Number.isFinite(input.clearanceOverridePct)
      ? Math.max(2, Math.min(18, input.clearanceOverridePct))
      : shearData.clearancePctPerSide;
  const cPerSide = (clearancePct / 100) * t;
  const cTotal = 2 * cPerSide;

  // Perimeter, Cross-Sectional Area, Minor Dimension (for buckling & D/t check)
  let cutPerimeterMm = 0;
  let punchAreaMm2 = 0;
  let minPunchWidthMm = 0;
  let maxShearSpanMm = 0;
  let IminMm4 = 0;

  let punchDimPrimaryMm = 0;
  let dieDimPrimaryMm = 0;
  let punchSizeLabel = '';
  let dieSizeLabel = '';

  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 2)} in` : `${mm.toFixed(dec)} mm`;

  if (input.shapeType === 'round') {
    const dNom = Math.max(2, input.diameterMm);
    const dPunch = input.operationType === 'piercing' ? dNom : Math.max(1.5, dNom - cTotal);
    const dDie = input.operationType === 'piercing' ? dNom + cTotal : dNom;

    cutPerimeterMm = Math.PI * dNom;
    punchAreaMm2 = Math.PI * Math.pow(dPunch * 0.5, 2);
    minPunchWidthMm = dPunch;
    maxShearSpanMm = dPunch;
    IminMm4 = (Math.PI * Math.pow(dPunch, 4)) / 64;

    punchDimPrimaryMm = dPunch;
    dieDimPrimaryMm = dDie;
    punchSizeLabel = `Ø${fmtL(dPunch, 2)}`;
    dieSizeLabel = `Ø${fmtL(dDie, 2)}`;
  } else if (input.shapeType === 'oblong-slot') {
    const wNom = Math.max(2, input.slotWidthMm);
    const lNom = Math.max(wNom, input.slotLengthMm);
    const wPunch = input.operationType === 'piercing' ? wNom : Math.max(1.5, wNom - cTotal);
    const lPunch = input.operationType === 'piercing' ? lNom : Math.max(wPunch, lNom - cTotal);
    const wDie = input.operationType === 'piercing' ? wNom + cTotal : wNom;
    const lDie = input.operationType === 'piercing' ? lNom + cTotal : lNom;

    const straight = Math.max(0, lNom - wNom);
    cutPerimeterMm = Math.PI * wNom + 2 * straight;
    const straightP = Math.max(0, lPunch - wPunch);
    punchAreaMm2 = Math.PI * Math.pow(wPunch * 0.5, 2) + wPunch * straightP;
    minPunchWidthMm = wPunch;
    maxShearSpanMm = lPunch;
    // Weak-axis second moment of area (rectangle core + semicircle ends)
    IminMm4 =
      (straightP * Math.pow(wPunch, 3)) / 12 + (Math.PI * Math.pow(wPunch, 4)) / 64;

    punchDimPrimaryMm = lPunch;
    dieDimPrimaryMm = lDie;
    punchSizeLabel = `${fmtL(wPunch, 2)} × ${fmtL(lPunch, 2)}`;
    dieSizeLabel = `${fmtL(wDie, 2)} × ${fmtL(lDie, 2)}`;
  } else {
    // square-rect
    const wNom = Math.max(2, input.slotWidthMm);
    const lNom = Math.max(2, input.slotLengthMm);
    const wPunch = input.operationType === 'piercing' ? wNom : Math.max(1.5, wNom - cTotal);
    const lPunch = input.operationType === 'piercing' ? lNom : Math.max(1.5, lNom - cTotal);
    const wDie = input.operationType === 'piercing' ? wNom + cTotal : wNom;
    const lDie = input.operationType === 'piercing' ? lNom + cTotal : lNom;

    cutPerimeterMm = 2 * (lNom + wNom);
    punchAreaMm2 = lPunch * wPunch;
    minPunchWidthMm = Math.min(lPunch, wPunch);
    maxShearSpanMm = Math.max(lPunch, wPunch);
    const bLong = Math.max(lPunch, wPunch);
    const bShort = Math.min(lPunch, wPunch);
    IminMm4 = (bLong * Math.pow(bShort, 3)) / 12;

    punchDimPrimaryMm = maxShearSpanMm;
    dieDimPrimaryMm = Math.max(lDie, wDie);
    punchSizeLabel = `${fmtL(wPunch, 2)} × ${fmtL(lPunch, 2)}`;
    dieSizeLabel = `${fmtL(wDie, 2)} × ${fmtL(lDie, 2)}`;
  }

  // Exact Flat Punching Force: F_flat = P * t * τ_shear
  const flatForceN = cutPerimeterMm * t * shearData.shearStrengthMPa;
  const flatForceTonnes = flatForceN / 9806.65;

  // Active Shear-Ground Force (SME Progressive Shear Formula):
  // F_shear = F_flat * (kp * t) / (kp * t + h)
  const effectiveShearH =
    input.faceGrind === 'flat' ? 0 : Math.max(0, input.shearHeightMm);
  const kpT = shearData.penetrationFractionKp * t;
  const activeForceN =
    effectiveShearH > 0 ? flatForceN * (kpT / (kpT + effectiveShearH)) : flatForceN;
  const activeForceTonnes = activeForceN / 9806.65;
  const shearReductionPct =
    flatForceN > 0 ? ((flatForceN - activeForceN) / flatForceN) * 100 : 0;

  // Shear grind bevel angle α
  const halfSpan =
    input.faceGrind === 'single-bevel' ? maxShearSpanMm : maxShearSpanMm * 0.5;
  const shearAngleDeg =
    effectiveShearH > 0 && halfSpan > 0
      ? (Math.atan(effectiveShearH / halfSpan) * 180) / Math.PI
      : 0;

  // Stripping Force (SME nominal 8% of flat shear load)
  const strippingForceN = 0.08 * flatForceN;
  const strippingForceTonnes = strippingForceN / 9806.65;

  // Press Capacity Check
  const flatFitsPress = flatForceTonnes <= pressCapT;
  const activeFitsPress = activeForceTonnes <= pressCapT;
  const pressLoadPct = (activeForceTonnes / pressCapT) * 100;

  let pressVerdict: PunchingDieResult['pressVerdict'];
  let pressVerdictLabel: string;
  if (!activeFitsPress) {
    pressVerdict = 'exceeds-press';
    pressVerdictLabel = `Exceeds ${pressCapT.toFixed(1)} t Press (${pressLoadPct.toFixed(0)}%)`;
  } else if (!flatFitsPress && activeFitsPress) {
    pressVerdict = 'saved-by-shear';
    pressVerdictLabel = `Passes with Shear Grind (${pressLoadPct.toFixed(0)}% vs ${((flatForceTonnes / pressCapT) * 100).toFixed(0)}% flat)`;
  } else if (pressLoadPct > 80) {
    pressVerdict = 'near-limit';
    pressVerdictLabel = `Near Press Limit (${pressLoadPct.toFixed(0)}%)`;
  } else {
    pressVerdict = 'passes-easily';
    pressVerdictLabel = `Passes Cleanly (${pressLoadPct.toFixed(0)}% of ${pressCapT.toFixed(1)} t)`;
  }

  // Punch Stress & Euler Buckling Audit (Hardened Tool Steel E = 210,000 MPa, K_e = 0.7 fixed-guided/pinned tip)
  const stickout = Math.max(8, input.punchStickoutMm);
  const punchCompressiveStressMPa = activeForceN / Math.max(1, punchAreaMm2);
  const E_steel = 210000;
  const Ke = 0.7;
  const eulerBucklingLoadN =
    (Math.PI * Math.PI * E_steel * IminMm4) / Math.pow(Ke * stickout, 2);
  const bucklingSafetyFactor = eulerBucklingLoadN / Math.max(1, activeForceN);
  const punchStrengthOk =
    punchCompressiveStressMPa <= 1200 &&
    bucklingSafetyFactor >= 3.0 &&
    minPunchWidthMm >= t * shearData.minDiaToThickRatio;

  // Die Button & Slug Clearance Geometry
  const dieStraightLandMm = Number(Math.max(3.0, 2.5 * t).toFixed(1));
  const dieReliefBoreMm = Number((dieDimPrimaryMm + 0.8).toFixed(2));
  const recommendedDieOdMm = Number(Math.ceil((dieDimPrimaryMm + 16) / 5) * 5);
  const recommendedDieThickMm = Number(Math.max(12, Math.ceil(8 * t)));

  const shearPlacementAdvice =
    input.operationType === 'piercing'
      ? input.faceGrind === 'flat'
        ? 'Piercing with flat punch: both hole and slug stay flat, but peak press force is at 100%.'
        : 'Piercing mode: grind the shear angle onto the PUNCH rod — the scrap slug bends slightly while your workpiece sheet stays dead flat.'
      : input.faceGrind === 'flat'
        ? 'Blanking mode: flat punch + flat die keeps your punched disc/washer dead flat.'
        : 'Blanking mode: grind shear onto the DIE face (keep the punch rod flat!) so the finished blanked disc stays dead flat and only the scrap skeleton flexes.';

  // Actionable Engineering Warnings
  const warnings: string[] = [];

  if (!activeFitsPress) {
    warnings.push(
      `PRESS CAPACITY EXCEEDED: Active punching force (${activeForceTonnes.toFixed(2)} t) exceeds your ${pressCapT.toFixed(1)} t press. ${
        input.faceGrind === 'flat'
          ? `Add a concave or rooftop shear grind (h ≈ ${(1.0 * t).toFixed(1)} mm) to cut force by ~50–65%, or move to a hydraulic press.`
          : 'Increase press capacity or drill + step-ream / Q-Max punch instead.'
      }`
    );
  }

  if (input.faceGrind === 'single-bevel') {
    warnings.push(
      'UNBALANCED SIDE THRUST: A single diagonal chisel bevel pushes the punch sideways into the die wall and chips the cutting edge. Use a symmetric concave crescent ("paper punch") or two-point rooftop grind unless the punch runs in a hardened guide bushing.'
    );
  }

  if (input.faceGrind !== 'flat' && input.operationType === 'blanking') {
    warnings.push(
      'BLANKING SHEAR PLACEMENT: You selected a shear angle in Blanking mode. Grind the shear relief on the DIE button—NOT the punch—otherwise your finished washer/disc will come out dished.'
    );
  }

  if (effectiveShearH > 1.8 * t) {
    warnings.push(
      `EXCESSIVE SHEAR DROP (h = ${effectiveShearH.toFixed(1)} mm > 1.8t): Very steep shear grinds (> 1.5t) weaken the cutting tips and require extra arbor-press ram stroke. Keep shear height around 1.0t–1.5t (${t.toFixed(1)}–${(1.5 * t).toFixed(1)} mm).`
    );
  }

  if (minPunchWidthMm < t * shearData.minDiaToThickRatio) {
    warnings.push(
      `SMALL PUNCH SHATTER RISK: Punch width (${minPunchWidthMm.toFixed(1)} mm) is below the safe minimum ratio (${shearData.minDiaToThickRatio}×t = ${(t * shearData.minDiaToThickRatio).toFixed(1)} mm) for ${material.shortName}. Drill the hole instead of punching.`
    );
  }

  if (punchCompressiveStressMPa > 1200) {
    warnings.push(
      `HIGH PUNCH COMPRESSIVE STRESS (${punchCompressiveStressMPa.toFixed(0)} MPa > 1,200 MPa): Even hardened Silver Steel / O1 may upset or shatter. Reduce thickness, add shear relief, or drill instead.`
    );
  }

  if (bucklingSafetyFactor < 3.0) {
    warnings.push(
      `SLENDER PUNCH BUCKLING RISK (SF = ${bucklingSafetyFactor.toFixed(1)} < 3.0): Shorten punch stick-out below ${(stickout * Math.sqrt(bucklingSafetyFactor / 3.5)).toFixed(0)} mm or add a close-fitting guide sleeve.`
    );
  }

  const toolSteelNotes: Array<{ label: string; detail: string }> = [
    {
      label: 'Recommended Rod Stock',
      detail:
        'Use Silver Steel (BS1407 / W1 drill rod) or O1 tool steel (turns cleanly on a lathe before hardening), OR grind the shank of a broken HSS drill / hardened ejector pin (already ~60–62 HRC). Never use plain mild steel.',
    },
    {
      label: 'DIY Torch Heat Treat (Silver Steel / O1)',
      detail:
        'Heat punch tip & die bore to even cherry red (~780–810 °C, non-magnetic) → quench in warm oil (O1) or water/oil (Silver Steel) → polish bright → temper to light straw (~220–240 °C, ~58–60 HRC) so edges stay tough and do not chip.',
    },
    {
      label: 'Die Slug Relief & Stripper Bridge',
      detail: `Ream the ${dieSizeLabel} cutting bore for a ${fmtL(dieStraightLandMm, 1)} straight land, then counterbore/taper the underside to ${fmtL(dieReliefBoreMm, 2)} so slugs drop cleanly. Add a simple slotted steel bridge over the sheet to resist the ${strippingForceTonnes.toFixed(2)} t stripping grab on the upstroke.`,
    },
  ];

  const equations: VerifiedEquationItem[] = [
    {
      id: 'punch-flat-force',
      name: 'Flat Punching / Blanking Shear Force',
      formula: 'F_flat = P · t · τ_shear',
      substitution: `${cutPerimeterMm.toFixed(2)} mm × ${t.toFixed(2)} mm × ${shearData.shearStrengthMPa} MPa`,
      resultDisplay: `${Math.round(flatForceN)} N (${flatForceTonnes.toFixed(2)} t)`,
      standard: 'SME Die Design',
      classification: 'analytical',
    },
    {
      id: 'punch-shear-force',
      name: 'Shear-Ground Progressive Punching Force',
      formula: 'F_shear = F_flat · (k_p · t) / (k_p · t + h_shear)',
      substitution: `${Math.round(flatForceN)} × (${shearData.penetrationFractionKp}·${t.toFixed(2)}) / (${(kpT).toFixed(2)} + ${effectiveShearH.toFixed(2)})`,
      resultDisplay: `${Math.round(activeForceN)} N (${activeForceTonnes.toFixed(2)} t · −${shearReductionPct.toFixed(0)}%)`,
      standard: 'SME Fundamental Principles of Tool Design',
      classification: 'analytical',
    },
    {
      id: 'punch-die-clearance',
      name: 'Punch-to-Die Radial & Diametral Clearance',
      formula:
        input.operationType === 'piercing'
          ? 'c = (%c/100)·t  ;  D_die = D_nom + 2c  ;  D_punch = D_nom'
          : 'c = (%c/100)·t  ;  D_punch = D_nom − 2c  ;  D_die = D_nom',
      substitution: `c = ${clearancePct.toFixed(1)}% × ${t.toFixed(2)} = ${cPerSide.toFixed(3)} mm/side (2c = ${cTotal.toFixed(3)} mm)`,
      resultDisplay: `Punch ${punchSizeLabel} · Die ${dieSizeLabel}`,
      standard: 'Dayton Progress / ASM Sheet Metal Forming',
      classification: 'standard',
    },
    {
      id: 'punch-stress-buckling',
      name: 'Punch Compressive Stress & Euler Buckling Check',
      formula: 'σ = F / A_punch  ;  P_cr = π²·E·I_min / (0.7·L)²',
      substitution: `σ = ${Math.round(activeForceN)} / ${punchAreaMm2.toFixed(1)} mm²  ;  L = ${stickout.toFixed(0)} mm`,
      resultDisplay: `σ = ${punchCompressiveStressMPa.toFixed(0)} MPa · Buckling SF = ${bucklingSafetyFactor.toFixed(1)}×`,
      standard: 'Euler Column Buckling (E = 210 GPa Tool Steel)',
      classification: 'analytical',
    },
  ];

  return {
    material,
    shearData,
    press: { ...basePress, capacityTonnes: pressCapT },
    cutPerimeterMm: Number(cutPerimeterMm.toFixed(2)),
    punchAreaMm2: Number(punchAreaMm2.toFixed(2)),
    clearancePerSidePct: Number(clearancePct.toFixed(1)),
    clearancePerSideMm: Number(cPerSide.toFixed(3)),
    totalDiametralClearanceMm: Number(cTotal.toFixed(3)),
    punchSizeLabel,
    dieSizeLabel,
    punchDimPrimaryMm: Number(punchDimPrimaryMm.toFixed(2)),
    dieDimPrimaryMm: Number(dieDimPrimaryMm.toFixed(2)),
    dieStraightLandMm,
    dieReliefBoreMm,
    recommendedDieOdMm,
    recommendedDieThickMm,
    flatForceN: Number(flatForceN.toFixed(0)),
    flatForceTonnes: Number(flatForceTonnes.toFixed(2)),
    activeForceN: Number(activeForceN.toFixed(0)),
    activeForceTonnes: Number(activeForceTonnes.toFixed(2)),
    shearReductionPct: Number(shearReductionPct.toFixed(1)),
    shearAngleDeg: Number(shearAngleDeg.toFixed(1)),
    shearPlacementAdvice,
    strippingForceN: Number(strippingForceN.toFixed(0)),
    strippingForceTonnes: Number(strippingForceTonnes.toFixed(2)),
    flatFitsPress,
    activeFitsPress,
    pressLoadPct: Number(pressLoadPct.toFixed(1)),
    pressVerdict,
    pressVerdictLabel,
    punchCompressiveStressMPa: Number(punchCompressiveStressMPa.toFixed(0)),
    eulerBucklingLoadN: Number(eulerBucklingLoadN.toFixed(0)),
    bucklingSafetyFactor: Number(Math.min(999, bucklingSafetyFactor).toFixed(1)),
    punchStrengthOk,
    toolSteelNotes,
    warnings,
    equations,
  };
}

export function buildPunchingDieSheetHtml(
  input: PunchingDieInput,
  result: PunchingDieResult,
  unit: UnitSystem
): string {
  const esc = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 2)} in` : `${mm.toFixed(dec)} mm`;

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8" />
<title>FormMetal Punching &amp; Shear-Grind Die Sheet</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; margin: 24px; font-size: 12px; }
  h1 { font-size: 18px; margin: 0 0 4px 0; }
  h2 { font-size: 13px; margin: 16px 0 6px 0; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; }
  .meta { color: #475569; margin-bottom: 14px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px; }
  .kpi { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; }
  .kpi .lbl { font-size: 10px; color: #64748b; text-transform: uppercase; }
  .kpi .val { font-size: 14px; font-weight: 700; font-family: monospace; margin-top: 2px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
  th { background: #f1f5f9; font-size: 11px; }
</style></head><body>
  <h1>FormMetal — Punching, Blanking &amp; Shear-Grind Die Sheet</h1>
  <div class="meta">Operation: <strong>${esc(input.operationType.toUpperCase())}</strong> &middot; Sheet: <strong>${esc(result.material.name)} (${esc(fmtL(input.thicknessMm, 2))})</strong> &middot; Press: <strong>${esc(result.press.name)}</strong></div>
  <div class="grid">
    <div class="kpi"><div class="lbl">Punch Size</div><div class="val">${esc(result.punchSizeLabel)}</div></div>
    <div class="kpi"><div class="lbl">Die Bore Size</div><div class="val">${esc(result.dieSizeLabel)}</div></div>
    <div class="kpi"><div class="lbl">Active / Flat Force</div><div class="val">${result.activeForceTonnes} t / ${result.flatForceTonnes} t</div></div>
    <div class="kpi"><div class="lbl">Clearance (Per Side / Total)</div><div class="val">${esc(fmtL(result.clearancePerSideMm, 3))} / ${esc(fmtL(result.totalDiametralClearanceMm, 3))}</div></div>
  </div>
  <p><strong>Press Audit:</strong> ${esc(result.pressVerdictLabel)} &middot; <strong>Stripping Force:</strong> ${result.strippingForceTonnes} t (${result.strippingForceN} N)</p>
  <p><strong>Shear Placement:</strong> ${esc(result.shearPlacementAdvice)}</p>
  <h2>Silver Steel / O1 Toolmaking &amp; Die Button Notes</h2>
  <table><thead><tr><th>Topic</th><th>Shop Specification</th></tr></thead><tbody>
    ${result.toolSteelNotes.map((n) => `<tr><td><strong>${esc(n.label)}</strong></td><td>${esc(n.detail)}</td></tr>`).join('')}
  </tbody></table>
</body></html>`;
}
