// ============================================================================
// PRECISION TOOLMAKING & DIE ENGINEERING MECHANICS (ISO 286-2 & SME STANDARDS)
// ============================================================================
// 1. Exact ISO 286-2:2010 Shaft & Hole Limits, Fits & Thermal Shrink-Fit Math
// 2. Punch, Blanking & Dimple Die Clearance, Shear Force & Stripper Force
// 3. Press-Brake V-Die Air Bending Tonnage, Minimum Flange & Contact Stress
// 4. Cantilevered Bead-Roller / Forming Shaft Deflection & Combined Stress
// ============================================================================

import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { UnitSystem } from '../types/engineering';

export type IsoFitPresetId = 'H7/g6' | 'H7/h6' | 'H7/k6' | 'H7/p6' | 'H8/f7';

export interface Iso286BandRow {
  minExclusiveMm: number;
  maxInclusiveMm: number;
  label: string;
  it6Um: number;
  it7Um: number;
  it8Um: number;
  gUpperUm: number; // es (negative)
  fUpperUm: number; // es (negative)
  kLowerUm: number; // ei (positive)
  pLowerUm: number; // ei (positive)
}

/**
 * Exact ISO 286-1 / ISO 286-2:2010 tabulated tolerance grades and shaft fundamental
 * deviations in micrometres (µm). Intervals are strictly (minExclusiveMm, maxInclusiveMm].
 */
export const ISO_286_BANDS: Iso286BandRow[] = [
  { minExclusiveMm: 3, maxInclusiveMm: 6, label: '> 3 to 6 mm', it6Um: 8, it7Um: 12, it8Um: 18, gUpperUm: -4, fUpperUm: -10, kLowerUm: 1, pLowerUm: 12 },
  { minExclusiveMm: 6, maxInclusiveMm: 10, label: '> 6 to 10 mm', it6Um: 9, it7Um: 15, it8Um: 22, gUpperUm: -5, fUpperUm: -13, kLowerUm: 1, pLowerUm: 15 },
  { minExclusiveMm: 10, maxInclusiveMm: 18, label: '> 10 to 18 mm', it6Um: 11, it7Um: 18, it8Um: 27, gUpperUm: -6, fUpperUm: -16, kLowerUm: 1, pLowerUm: 18 },
  { minExclusiveMm: 18, maxInclusiveMm: 30, label: '> 18 to 30 mm', it6Um: 13, it7Um: 21, it8Um: 33, gUpperUm: -7, fUpperUm: -20, kLowerUm: 2, pLowerUm: 22 },
  { minExclusiveMm: 30, maxInclusiveMm: 50, label: '> 30 to 50 mm', it6Um: 16, it7Um: 25, it8Um: 39, gUpperUm: -9, fUpperUm: -25, kLowerUm: 2, pLowerUm: 26 },
  { minExclusiveMm: 50, maxInclusiveMm: 80, label: '> 50 to 80 mm', it6Um: 19, it7Um: 30, it8Um: 46, gUpperUm: -10, fUpperUm: -30, kLowerUm: 2, pLowerUm: 32 },
  { minExclusiveMm: 80, maxInclusiveMm: 120, label: '> 80 to 120 mm', it6Um: 22, it7Um: 35, it8Um: 54, gUpperUm: -12, fUpperUm: -36, kLowerUm: 3, pLowerUm: 37 },
  { minExclusiveMm: 120, maxInclusiveMm: 180, label: '> 120 to 180 mm', it6Um: 25, it7Um: 40, it8Um: 63, gUpperUm: -14, fUpperUm: -43, kLowerUm: 3, pLowerUm: 43 },
];

export const ISO_FIT_DESCRIPTIONS: Record<
  IsoFitPresetId,
  { title: string; classLabel: 'Clearance' | 'Transition' | 'Interference'; useCase: string }
> = {
  'H7/g6': {
    title: 'Precision Sliding Fit',
    classLabel: 'Clearance',
    useCase: 'Press-brake guide posts in bronze bushings, reciprocating die-set pillars',
  },
  'H7/h6': {
    title: 'Close Location Slip Fit',
    classLabel: 'Clearance',
    useCase: 'Rotary bender 4140 pull pins, interchangeable die cartridges, slip-fit dowels',
  },
  'H7/k6': {
    title: 'Location Transition Fit',
    classLabel: 'Transition',
    useCase: 'Ball bearing inner rings on bead-roller / slip-roll shafts, keyed hubs',
  },
  'H7/p6': {
    title: 'Medium Press / Interference Fit',
    classLabel: 'Interference',
    useCase: 'Pressed SAE 660 bronze bushings, permanent hardened alignment dowel pins',
  },
  'H8/f7': {
    title: 'Close Running Journal Fit',
    classLabel: 'Clearance',
    useCase: 'Grease-lubricated pivot shafts, rotary die center spindles, high-load trunnions',
  },
};

export interface Iso286FitResult {
  nominalMm: number;
  fitId: IsoFitPresetId;
  bandLabel: string;
  fitClass: 'Clearance' | 'Transition' | 'Interference';
  holeUpperUm: number;
  holeLowerUm: number;
  holeMaxMm: number;
  holeMinMm: number;
  shaftUpperUm: number;
  shaftLowerUm: number;
  shaftMaxMm: number;
  shaftMinMm: number;
  minClearanceUm: number; // holeMin - shaftMax (negative = interference)
  maxClearanceUm: number; // holeMax - shaftMin (negative = interference)
  shrinkFitTempRiseC: number | null; // Delta-T needed to assemble interference fit with 0.025 mm slip clearance
  recommendedAssemblyTempC: number | null; // Assuming 20 C ambient
  outOfRangeWarning?: string;
}

/**
 * Evaluates exact ISO 286-2:2010 limits & fits for nominal diameters 3.01–180 mm.
 */
export function calculateIso286Fit(
  nominalMm: number,
  fitId: IsoFitPresetId,
  housingCtePerK = 11.7e-6 // Carbon/alloy steel standard CTE
): Iso286FitResult {
  const clampedDia = Math.max(3.1, Math.min(180, nominalMm));
  const outOfRangeWarning =
    nominalMm <= 3 || nominalMm > 180
      ? `Nominal diameter ${nominalMm.toFixed(2)} mm is outside the 3–180 mm ISO 286-2 tooling range; clamped to ${clampedDia.toFixed(2)} mm.`
      : undefined;

  const band =
    ISO_286_BANDS.find((b) => clampedDia > b.minExclusiveMm && clampedDia <= b.maxInclusiveMm) ??
    ISO_286_BANDS[ISO_286_BANDS.length - 1];

  const holeLowerUm = 0;
  const holeUpperUm = fitId === 'H8/f7' ? band.it8Um : band.it7Um;

  let shaftUpperUm = 0;
  let shaftLowerUm = 0;

  if (fitId === 'H7/g6') {
    shaftUpperUm = band.gUpperUm;
    shaftLowerUm = band.gUpperUm - band.it6Um;
  } else if (fitId === 'H7/h6') {
    shaftUpperUm = 0;
    shaftLowerUm = -band.it6Um;
  } else if (fitId === 'H7/k6') {
    shaftLowerUm = band.kLowerUm;
    shaftUpperUm = band.kLowerUm + band.it6Um;
  } else if (fitId === 'H7/p6') {
    shaftLowerUm = band.pLowerUm;
    shaftUpperUm = band.pLowerUm + band.it6Um;
  } else {
    // H8/f7
    shaftUpperUm = band.fUpperUm;
    shaftLowerUm = band.fUpperUm - band.it7Um;
  }

  const holeMaxMm = Number((clampedDia + holeUpperUm / 1000).toFixed(4));
  const holeMinMm = Number((clampedDia + holeLowerUm / 1000).toFixed(4));
  const shaftMaxMm = Number((clampedDia + shaftUpperUm / 1000).toFixed(4));
  const shaftMinMm = Number((clampedDia + shaftLowerUm / 1000).toFixed(4));

  const minClearanceUm = holeLowerUm - shaftUpperUm;
  const maxClearanceUm = holeUpperUm - shaftLowerUm;

  const fitClass: 'Clearance' | 'Transition' | 'Interference' =
    minClearanceUm >= 0 ? 'Clearance' : maxClearanceUm <= 0 ? 'Interference' : 'Transition';

  let shrinkFitTempRiseC: number | null = null;
  let recommendedAssemblyTempC: number | null = null;
  if (minClearanceUm < 0) {
    // Worst-case interference plus 0.025 mm (25 µm) assembly slip clearance
    const requiredExpansionMm = (Math.abs(minClearanceUm) + 25) / 1000;
    const deltaT = requiredExpansionMm / Math.max(1e-9, housingCtePerK * clampedDia);
    shrinkFitTempRiseC = Math.ceil(deltaT);
    recommendedAssemblyTempC = Math.ceil(20 + deltaT);
  }

  return {
    nominalMm: clampedDia,
    fitId,
    bandLabel: band.label,
    fitClass,
    holeUpperUm,
    holeLowerUm,
    holeMaxMm,
    holeMinMm,
    shaftUpperUm,
    shaftLowerUm,
    shaftMaxMm,
    shaftMinMm,
    minClearanceUm,
    maxClearanceUm,
    shrinkFitTempRiseC,
    recommendedAssemblyTempC,
    outOfRangeWarning,
  };
}

// ============================================================================
// 2. PUNCH, SHEAR & BLANKING DIE CLEARANCE & TONNAGE (SME HANDBOOK)
// ============================================================================

export type DieSheetAlloyId = 'alu-5052' | 'mild-steel' | 'chromoly-4130' | 'stainless-304';

export interface DieSheetAlloySpec {
  id: DieSheetAlloyId;
  name: string;
  utsMPa: number;
  shearStrengthMPa: number;
  clearancePerSidePct: number; // SME standard die clearance per side (% of sheet thickness)
  penetrationPct: number; // Fractional depth before fracture (for angled shear relief)
}

export const DIE_SHEET_ALLOYS: Record<DieSheetAlloyId, DieSheetAlloySpec> = {
  'alu-5052': {
    id: 'alu-5052',
    name: '5052-H32 Aluminum',
    utsMPa: 230,
    shearStrengthMPa: 140, // ~61% UTS
    clearancePerSidePct: 4.5,
    penetrationPct: 60,
  },
  'mild-steel': {
    id: 'mild-steel',
    name: 'Mild Steel (A36 / CR4)',
    utsMPa: 410,
    shearStrengthMPa: 310, // ~76% UTS
    clearancePerSidePct: 6.0,
    penetrationPct: 50,
  },
  'chromoly-4130': {
    id: 'chromoly-4130',
    name: '4130 Chromoly (Normalized)',
    utsMPa: 670,
    shearStrengthMPa: 500, // ~75% UTS
    clearancePerSidePct: 7.5,
    penetrationPct: 35,
  },
  'stainless-304': {
    id: 'stainless-304',
    name: '304 Stainless Steel',
    utsMPa: 620,
    shearStrengthMPa: 470, // ~76% UTS
    clearancePerSidePct: 8.5,
    penetrationPct: 30,
  },
};

export interface PunchDieClearanceInput {
  operation: 'pierce-hole' | 'blank-disc';
  alloyId: DieSheetAlloyId;
  nominalDiaMm: number;
  sheetThicknessMm: number;
  shearAngleDropMm: number; // 0 = flat punch; >0 = roof/rooftop shear grind depth across punch
}

export interface PunchDieClearanceResult {
  alloy: DieSheetAlloySpec;
  clearancePerSideMm: number;
  totalDiametralClearanceMm: number;
  punchOdMm: number;
  dieCavityIdMm: number;
  cutPerimeterMm: number;
  flatShearForceKN: number;
  flatShearForceUsTons: number;
  shearedForceKN: number;
  shearedForceUsTons: number;
  stripperForceKN: number;
  punchCompressiveStressMPa: number;
  slendernessWarning?: string;
}

/**
 * Exact SME / Machinery's Handbook punch & blanking die sizing and force computation.
 * - Piercing a hole: Punch OD = nominal hole size; Die ID = nominal + 2c
 * - Blanking a disc: Die ID = nominal blank size; Punch OD = nominal - 2c
 */
export function calculatePunchDieClearance(
  input: PunchDieClearanceInput
): PunchDieClearanceResult {
  const alloy = DIE_SHEET_ALLOYS[input.alloyId] ?? DIE_SHEET_ALLOYS['mild-steel'];
  const D = Math.max(2.0, input.nominalDiaMm);
  const t = Math.max(0.3, input.sheetThicknessMm);
  const shearDrop = Math.max(0, input.shearAngleDropMm);

  const clearancePerSideMm = Number(((alloy.clearancePerSidePct / 100) * t).toFixed(3));
  const totalDiametralClearanceMm = Number((2 * clearancePerSideMm).toFixed(3));

  const punchOdMm =
    input.operation === 'pierce-hole'
      ? Number(D.toFixed(3))
      : Number(Math.max(0.5, D - totalDiametralClearanceMm).toFixed(3));

  const dieCavityIdMm =
    input.operation === 'pierce-hole'
      ? Number((D + totalDiametralClearanceMm).toFixed(3))
      : Number(D.toFixed(3));

  const cutPerimeterMm = Number((Math.PI * D).toFixed(2));
  const flatShearForceN = cutPerimeterMm * t * alloy.shearStrengthMPa;
  const flatShearForceKN = Number((flatShearForceN / 1000).toFixed(2));
  const flatShearForceUsTons = Number((flatShearForceKN / 8.89644).toFixed(2));

  // SME shear-relief reduction factor: F_sheared = F_flat * (p * t) / (p * t + h_shear)
  const pFrac = alloy.penetrationPct / 100;
  const shearedForceN =
    shearDrop > 0
      ? flatShearForceN * ((pFrac * t) / (pFrac * t + shearDrop))
      : flatShearForceN;
  const shearedForceKN = Number((shearedForceN / 1000).toFixed(2));
  const shearedForceUsTons = Number((shearedForceKN / 8.89644).toFixed(2));

  // Stripper force: standard 8% of flat cutting force
  const stripperForceKN = Number((flatShearForceKN * 0.08).toFixed(2));

  // Punch compressive stress sigma_c = F / A_punch
  const punchAreaMm2 = (Math.PI * punchOdMm * punchOdMm) / 4;
  const punchCompressiveStressMPa = Number((shearedForceN / Math.max(1e-3, punchAreaMm2)).toFixed(1));

  let slendernessWarning: string | undefined;
  if (punchOdMm < t * 1.2) {
    slendernessWarning = `Punch diameter (${punchOdMm.toFixed(2)} mm) is below 1.2× sheet thickness (${(t * 1.2).toFixed(2)} mm) — severe punch buckling risk; drill instead or use a guided quill.`;
  } else if (punchCompressiveStressMPa > 1400) {
    slendernessWarning = `Punch compressive stress (${punchCompressiveStressMPa} MPa) exceeds safe D2/A2 fatigue limit (~1400 MPa); grind ${t.toFixed(1)} mm roof shear angle onto punch face.`;
  }

  return {
    alloy,
    clearancePerSideMm,
    totalDiametralClearanceMm,
    punchOdMm,
    dieCavityIdMm,
    cutPerimeterMm,
    flatShearForceKN,
    flatShearForceUsTons,
    shearedForceKN,
    shearedForceUsTons,
    stripperForceKN,
    punchCompressiveStressMPa,
    slendernessWarning,
  };
}

// ============================================================================
// 3. FORMING SHAFT / BEAD ROLLER CANTILEVER DEFLECTION & STRESS AUDIT
// ============================================================================

export interface FormingShaftAuditInput {
  shaftDiaMm: number;
  overhangMm: number;
  radialFormingLoadKN: number;
  yieldMPa: number; // e.g., 4140 pre-hard = 655 MPa, 1045 = 450 MPa
  elasticModulusGPa?: number;
}

export interface FormingShaftAuditResult {
  momentOfInertiaMm4: number;
  sectionModulusMm3: number;
  bendingMomentNm: number;
  bendingStressMPa: number;
  maxShearStressMPa: number;
  vonMisesStressMPa: number;
  yieldSafetyFactor: number;
  tipDeflectionMm: number;
  recommendedMinDiaForFos2Mm: number;
}

/**
 * Exact Euler-Bernoulli cantilever shaft mechanics for bead rollers, flangers, and slip rolls.
 */
export function calculateFormingShaftAudit(
  input: FormingShaftAuditInput
): FormingShaftAuditResult {
  const d = Math.max(6, input.shaftDiaMm);
  const L = Math.max(10, input.overhangMm);
  const F = Math.max(0.05, input.radialFormingLoadKN) * 1000; // N
  const E = (input.elasticModulusGPa ?? 205) * 1000; // MPa
  const sy = Math.max(150, input.yieldMPa);

  const I = (Math.PI * Math.pow(d, 4)) / 64;
  const Z = (Math.PI * Math.pow(d, 3)) / 32;
  const A = (Math.PI * d * d) / 4;

  const M_Nmm = F * L;
  const bendingStressMPa = M_Nmm / Z;
  // Exact max transverse shear stress for solid circular beam: tau_max = (4/3) * (F / A)
  const maxShearStressMPa = (4 / 3) * (F / A);
  const vonMisesStressMPa = Math.sqrt(
    bendingStressMPa * bendingStressMPa + 3 * maxShearStressMPa * maxShearStressMPa
  );
  const yieldSafetyFactor = sy / Math.max(1e-3, vonMisesStressMPa);
  const tipDeflectionMm = (F * Math.pow(L, 3)) / (3 * E * I);

  // Solve for d where bending stress <= sy / 2.0
  const dMinMm = Math.cbrt((32 * M_Nmm) / (Math.PI * (sy / 2.0)));

  return {
    momentOfInertiaMm4: Number(I.toFixed(1)),
    sectionModulusMm3: Number(Z.toFixed(1)),
    bendingMomentNm: Number((M_Nmm / 1000).toFixed(1)),
    bendingStressMPa: Number(bendingStressMPa.toFixed(1)),
    maxShearStressMPa: Number(maxShearStressMPa.toFixed(1)),
    vonMisesStressMPa: Number(vonMisesStressMPa.toFixed(1)),
    yieldSafetyFactor: Number(yieldSafetyFactor.toFixed(2)),
    tipDeflectionMm: Number(tipDeflectionMm.toFixed(3)),
    recommendedMinDiaForFos2Mm: Number(dMinMm.toFixed(1)),
  };
}

// ============================================================================
// 4. C-FRAME THROAT & H-FRAME PRESS BED STRUCTURAL AUDIT (CASTIGLIANO + TIMOSHENKO)
// ============================================================================

export type FrameArchitecture = 'c-frame' | 'h-frame-beam';
export type FrameSectionType = 'hollow-rhs' | 'solid-plate';

export interface FrameStructuralAuditInput {
  architecture: FrameArchitecture;
  sectionType: FrameSectionType;
  sectionDepthMm: number; // H in bending plane (mm)
  sectionWidthMm: number; // B perpendicular to bending plane (mm)
  wallThicknessMm: number; // Wall t for hollow-rhs (ignored for solid-plate)
  throatOrSpanMm: number; // Throat depth R (C-frame) or upright span L (H-frame)
  throatHeightMm: number; // Vertical spine height Ht between arm neutral axes (C-frame)
  appliedForceKN: number; // Forming / ram load F (kN)
  yieldMPa: number; // Frame steel yield strength (e.g. S275 = 250, S355 = 355, 4140 = 655)
  elasticModulusGPa?: number; // Default 205 GPa
}

export interface FrameStructuralAuditResult {
  architecture: FrameArchitecture;
  sectionAreaMm2: number;
  momentOfInertiaMm4: number;
  sectionModulusMm3: number;
  shearFactorKappa: number;
  eccentricityMm: number;
  peakMomentNm: number;
  axialStressMPa: number;
  bendingStressMPa: number;
  peakCombinedStressMPa: number;
  transverseShearMPa: number;
  yieldSafetyFactor: number;
  armOrBeamBendDeflectionMm: number;
  spineBendDeflectionMm: number;
  spineAxialDeflectionMm: number;
  shearDeflectionMm: number;
  totalDeflectionMm: number;
  stiffnessKNPerMm: number;
  spanDeflectionRatio: number | null; // L / delta for H-frame
  advisory: string;
}

/**
 * Exact Castigliano's 2nd Theorem + Timoshenko shear deflection for shop C-frames
 * (English wheel, bead roller, louvre press, shrinker C-frame) and H-frame press beams.
 */
export function calculateFrameStructuralAudit(
  input: FrameStructuralAuditInput
): FrameStructuralAuditResult {
  const H = Math.max(12, input.sectionDepthMm);
  const B = Math.max(6, input.sectionWidthMm);
  const tMax = Math.max(1, Math.min(B, H) * 0.5 - 0.5);
  const t = input.sectionType === 'hollow-rhs' ? Math.max(1.5, Math.min(tMax, input.wallThicknessMm)) : 0;
  const R = Math.max(20, input.throatOrSpanMm);
  const Ht = Math.max(20, input.throatHeightMm);
  const F_N = Math.max(0.1, input.appliedForceKN) * 1000;
  const E = (input.elasticModulusGPa ?? 205) * 1000; // MPa
  const nu = 0.29;
  const G = E / (2 * (1 + nu)); // Shear modulus MPa
  const sy = Math.max(150, input.yieldMPa);

  let A: number;
  let I: number;
  let kappa: number;
  if (input.sectionType === 'hollow-rhs') {
    const bi = Math.max(1, B - 2 * t);
    const hi = Math.max(1, H - 2 * t);
    A = B * H - bi * hi;
    I = (B * Math.pow(H, 3) - bi * Math.pow(hi, 3)) / 12;
    const webArea = 2 * H * t;
    kappa = A / Math.max(1, webArea);
  } else {
    A = B * H;
    I = (B * Math.pow(H, 3)) / 12;
    kappa = 1.2; // Exact 6/5 for solid rectangular section
  }
  const Z = I / (H * 0.5);

  let eccentricityMm = 0;
  let peakMomentNmm = 0;
  let axialStressMPa = 0;
  let bendingStressMPa = 0;
  let transverseShearMPa = 0;
  let armOrBeamBendDeflectionMm = 0;
  let spineBendDeflectionMm = 0;
  let spineAxialDeflectionMm = 0;
  let shearDeflectionMm = 0;
  let spanDeflectionRatio: number | null = null;

  if (input.architecture === 'c-frame') {
    eccentricityMm = R + H * 0.5;
    peakMomentNmm = F_N * eccentricityMm;
    axialStressMPa = F_N / A;
    bendingStressMPa = peakMomentNmm / Z;
    transverseShearMPa = kappa * (F_N / A);
    // Castigliano's 2nd theorem for symmetric C-frame jaw opening:
    armOrBeamBendDeflectionMm = (2 * F_N * Math.pow(R, 3)) / (3 * E * I);
    spineBendDeflectionMm = (F_N * eccentricityMm * eccentricityMm * Ht) / (E * I);
    spineAxialDeflectionMm = (F_N * Ht) / (E * A);
    shearDeflectionMm = (2 * kappa * F_N * R) / (G * A);
  } else {
    // Simply-supported H-frame press bolster / brake beam with central load F
    peakMomentNmm = (F_N * R) / 4;
    axialStressMPa = 0;
    bendingStressMPa = peakMomentNmm / Z;
    transverseShearMPa = kappa * ((F_N * 0.5) / A);
    armOrBeamBendDeflectionMm = (F_N * Math.pow(R, 3)) / (48 * E * I);
    spineBendDeflectionMm = 0;
    spineAxialDeflectionMm = 0;
    shearDeflectionMm = (kappa * F_N * R) / (4 * G * A);
  }

  const peakCombinedStressMPa = axialStressMPa + bendingStressMPa;
  const yieldSafetyFactor = sy / Math.max(1e-3, peakCombinedStressMPa);
  const totalDeflectionMm =
    armOrBeamBendDeflectionMm + spineBendDeflectionMm + spineAxialDeflectionMm + shearDeflectionMm;
  const stiffnessKNPerMm = input.appliedForceKN / Math.max(1e-6, totalDeflectionMm);
  if (input.architecture === 'h-frame-beam') {
    spanDeflectionRatio = Math.round(R / Math.max(1e-6, totalDeflectionMm));
  }

  let advisory = 'Frame stress and stiffness are within precision toolmaking limits.';
  if (yieldSafetyFactor < 2.0) {
    advisory = `Yield FOS (${yieldSafetyFactor.toFixed(2)}×) is below the 2.0× shop-press safety floor — increase section depth H or add side gusset plates.`;
  } else if (input.architecture === 'c-frame' && totalDeflectionMm > 1.5) {
    advisory = `Jaw spread (${totalDeflectionMm.toFixed(2)} mm) exceeds 1.5 mm — expect wheel tracking drift or bead wander under load; step up spine depth H or weld full-length cheek plates.`;
  } else if (input.architecture === 'h-frame-beam' && spanDeflectionRatio !== null && spanDeflectionRatio < 1000) {
    advisory = `Beam deflection is L/${spanDeflectionRatio} (looser than L/1000 precision die target) — increase web depth H or add twin-channel back-to-back webbing.`;
  }

  return {
    architecture: input.architecture,
    sectionAreaMm2: Number(A.toFixed(1)),
    momentOfInertiaMm4: Number(I.toFixed(0)),
    sectionModulusMm3: Number(Z.toFixed(0)),
    shearFactorKappa: Number(kappa.toFixed(2)),
    eccentricityMm: Number(eccentricityMm.toFixed(1)),
    peakMomentNm: Number((peakMomentNmm / 1000).toFixed(1)),
    axialStressMPa: Number(axialStressMPa.toFixed(1)),
    bendingStressMPa: Number(bendingStressMPa.toFixed(1)),
    peakCombinedStressMPa: Number(peakCombinedStressMPa.toFixed(1)),
    transverseShearMPa: Number(transverseShearMPa.toFixed(1)),
    yieldSafetyFactor: Number(yieldSafetyFactor.toFixed(2)),
    armOrBeamBendDeflectionMm: Number(armOrBeamBendDeflectionMm.toFixed(3)),
    spineBendDeflectionMm: Number(spineBendDeflectionMm.toFixed(3)),
    spineAxialDeflectionMm: Number(spineAxialDeflectionMm.toFixed(3)),
    shearDeflectionMm: Number(shearDeflectionMm.toFixed(3)),
    totalDeflectionMm: Number(totalDeflectionMm.toFixed(3)),
    stiffnessKNPerMm: Number(stiffnessKNPerMm.toFixed(2)),
    spanDeflectionRatio,
    advisory,
  };
}

// ============================================================================
// 5. TOOL STEEL HEAT-TREATMENT, TEMPERING CURVE & GRIND ALLOWANCE (ASM VOL. 4)
// ============================================================================

export type ToolSteelAlloyId = 'o1' | 'a2' | 'd2' | 's7' | '4140' | '4340';

export interface ToolSteelHeatTreatSpec {
  id: ToolSteelAlloyId;
  name: string;
  dinEnEquiv: string;
  preheatTempC: string;
  austenitizeTempC: string;
  quenchMedium: string;
  temperCycles: string;
  baseSoakMin: number;
  minTemperC: number;
  maxTemperC: number;
  defaultTemperC: number;
  sizeChangeMinPct: number; // % linear dimensional movement after quench + temper
  sizeChangeMaxPct: number;
  temperCurve: Array<{ tempC: number; hrc: number }>; // Published ASM Vol. 4 / Uddeholm data
  typicalToolingUse: string;
}

export const TOOL_STEEL_HEAT_TREAT_DB: Record<ToolSteelAlloyId, ToolSteelHeatTreatSpec> = {
  o1: {
    id: 'o1',
    name: 'AISI O1 Oil-Hardening Tool Steel',
    dinEnEquiv: '1.2510 / BS BO1 (Silver Steel)',
    preheatTempC: '650 °C',
    austenitizeTempC: '790 – 820 °C',
    quenchMedium: 'Warm Oil (50 – 65 °C) to hand-warm (~60 °C), temper immediately',
    temperCycles: '2 × 2 hr (cool to room temp between cycles)',
    baseSoakMin: 20,
    minTemperC: 150,
    maxTemperC: 300,
    defaultTemperC: 200,
    sizeChangeMinPct: 0.08,
    sizeChangeMaxPct: 0.15,
    temperCurve: [
      { tempC: 150, hrc: 63.0 },
      { tempC: 180, hrc: 62.0 },
      { tempC: 200, hrc: 60.5 },
      { tempC: 230, hrc: 59.0 },
      { tempC: 260, hrc: 57.0 },
      { tempC: 300, hrc: 54.0 },
    ],
    typicalToolingUse: 'Shrinker/stretcher jaws, joggle dies, broaching guides, bead dies, dowels',
  },
  a2: {
    id: 'a2',
    name: 'AISI A2 Air-Hardening Tool Steel',
    dinEnEquiv: '1.2363 / BS BA2',
    preheatTempC: '650 °C then 800 °C',
    austenitizeTempC: '940 – 970 °C (309 SS foil wrap)',
    quenchMedium: 'Still Air (or forced dry air for sections > 50 mm)',
    temperCycles: '2 × 2 hr minimum',
    baseSoakMin: 30,
    minTemperC: 150,
    maxTemperC: 510,
    defaultTemperC: 200,
    sizeChangeMinPct: 0.03,
    sizeChangeMaxPct: 0.06,
    temperCurve: [
      { tempC: 150, hrc: 63.0 },
      { tempC: 200, hrc: 61.0 },
      { tempC: 260, hrc: 59.0 },
      { tempC: 315, hrc: 57.5 },
      { tempC: 425, hrc: 56.0 },
      { tempC: 510, hrc: 57.0 },
    ],
    typicalToolingUse: 'Precision blanking dies, punches, dimple dies, louvre tooling (minimal warp)',
  },
  d2: {
    id: 'd2',
    name: 'AISI D2 High-Carbon High-Chrome',
    dinEnEquiv: '1.2379 / BS BD2',
    preheatTempC: '650 °C then 820 °C',
    austenitizeTempC: '1000 – 1025 °C (309 SS foil wrap)',
    quenchMedium: 'Still Air to 60 °C, temper immediately',
    temperCycles: '2 × 2 hr (3 × 2 hr if tempered > 480 °C)',
    baseSoakMin: 30,
    minTemperC: 180,
    maxTemperC: 540,
    defaultTemperC: 200,
    sizeChangeMinPct: -0.02,
    sizeChangeMaxPct: 0.05,
    temperCurve: [
      { tempC: 180, hrc: 62.0 },
      { tempC: 200, hrc: 61.0 },
      { tempC: 260, hrc: 59.5 },
      { tempC: 315, hrc: 58.5 },
      { tempC: 480, hrc: 58.0 },
      { tempC: 520, hrc: 60.0 },
      { tempC: 540, hrc: 57.0 },
    ],
    typicalToolingUse: 'High-wear shear blades, production blanking punches, serrated jaws',
  },
  s7: {
    id: 's7',
    name: 'AISI S7 Shock-Resisting Tool Steel',
    dinEnEquiv: '1.2357 (5Cr-Mo Shock Steel)',
    preheatTempC: '650 – 700 °C',
    austenitizeTempC: '940 – 955 °C (309 SS foil wrap)',
    quenchMedium: 'Still Air (sections ≤ 63 mm) or warm oil (> 63 mm)',
    temperCycles: '2 × 2 hr minimum',
    baseSoakMin: 25,
    minTemperC: 205,
    maxTemperC: 540,
    defaultTemperC: 260,
    sizeChangeMinPct: 0.05,
    sizeChangeMaxPct: 0.1,
    temperCurve: [
      { tempC: 205, hrc: 57.0 },
      { tempC: 260, hrc: 56.0 },
      { tempC: 315, hrc: 55.0 },
      { tempC: 425, hrc: 53.0 },
      { tempC: 540, hrc: 49.0 },
    ],
    typicalToolingUse: 'Planishing hammer anvils, impact chisels, heavy press-brake punches, shear blades',
  },
  '4140': {
    id: '4140',
    name: 'AISI 4140 Chromoly Alloy Steel',
    dinEnEquiv: 'EN19 / 42CrMo4 (1.7225)',
    preheatTempC: '550 °C (optional > 50 mm)',
    austenitizeTempC: '845 °C',
    quenchMedium: 'Agitated Quench Oil (40 – 60 °C)',
    temperCycles: '1 – 2 × 2 hr',
    baseSoakMin: 20,
    minTemperC: 205,
    maxTemperC: 600,
    defaultTemperC: 425,
    sizeChangeMinPct: 0.1,
    sizeChangeMaxPct: 0.2,
    temperCurve: [
      { tempC: 205, hrc: 55.0 },
      { tempC: 315, hrc: 49.0 },
      { tempC: 425, hrc: 44.0 },
      { tempC: 540, hrc: 36.0 },
      { tempC: 600, hrc: 30.0 },
    ],
    typicalToolingUse: 'English wheel anvils, rotary bender pull pins, bead roller shafts, die holders',
  },
  '4340': {
    id: '4340',
    name: 'AISI 4340 Nickel-Chrome-Moly Steel',
    dinEnEquiv: 'EN24 / 34CrNiMo6 (1.6582)',
    preheatTempC: '550 °C (optional > 50 mm)',
    austenitizeTempC: '830 – 845 °C',
    quenchMedium: 'Agitated Quench Oil (40 – 60 °C)',
    temperCycles: '1 – 2 × 2 hr',
    baseSoakMin: 20,
    minTemperC: 205,
    maxTemperC: 600,
    defaultTemperC: 425,
    sizeChangeMinPct: 0.08,
    sizeChangeMaxPct: 0.18,
    temperCurve: [
      { tempC: 205, hrc: 55.0 },
      { tempC: 315, hrc: 51.0 },
      { tempC: 425, hrc: 46.0 },
      { tempC: 540, hrc: 38.0 },
      { tempC: 600, hrc: 33.0 },
    ],
    typicalToolingUse: 'High-torque bender main shafts, heavy press bolster pins, axle jigs',
  },
};

export interface ToolSteelHeatTreatInput {
  alloyId: ToolSteelAlloyId;
  rulingSectionMm: number; // Thickest solid section of part (mm)
  criticalFeatureMm: number; // Bore/jaw/die feature size for dimensional movement calc (mm)
  temperTempC: number;
  atmosphere: 'stainless-foil' | 'open-furnace';
}

export interface ToolSteelHeatTreatResult {
  spec: ToolSteelHeatTreatSpec;
  temperTempC: number;
  expectedHrc: number;
  soakTimeMin: number;
  temperTimePerCycleMin: number;
  expectedGrowthMinMm: number;
  expectedGrowthMaxMm: number;
  decarbSkinPerSideMm: number;
  recommendedGrindAllowancePerSideMm: number;
  brittlenessAdvisory?: string;
}

/**
 * Exact piecewise-linear interpolation on published ASM Metals Handbook Vol. 4
 * tempering curves plus thermal soak time and finish-grind stock allowance.
 */
export function calculateToolSteelHeatTreat(
  input: ToolSteelHeatTreatInput
): ToolSteelHeatTreatResult {
  const spec = TOOL_STEEL_HEAT_TREAT_DB[input.alloyId] ?? TOOL_STEEL_HEAT_TREAT_DB.o1;
  const sectionMm = Math.max(3, Math.min(200, input.rulingSectionMm));
  const featureMm = Math.max(5, Math.min(1000, input.criticalFeatureMm));
  const clampedT = Math.max(spec.minTemperC, Math.min(spec.maxTemperC, input.temperTempC));

  const curve = spec.temperCurve;
  let expectedHrc = curve[0].hrc;
  for (let i = 0; i < curve.length - 1; i++) {
    const p0 = curve[i];
    const p1 = curve[i + 1];
    if (clampedT >= p0.tempC && clampedT <= p1.tempC) {
      const frac = (clampedT - p0.tempC) / Math.max(1e-6, p1.tempC - p0.tempC);
      expectedHrc = p0.hrc + frac * (p1.hrc - p0.hrc);
      break;
    }
  }

  // Standard industrial soak: base equalization soak + 1.0 min per mm of ruling section
  const soakTimeMin = Math.ceil(spec.baseSoakMin + sectionMm * 1.0);
  // Standard temper hold: 1 hour per 25 mm (2.4 min/mm), minimum 120 min per cycle
  const temperTimePerCycleMin = Math.max(120, Math.ceil(sectionMm * 2.4));

  const expectedGrowthMinMm = Number(((featureMm * spec.sizeChangeMinPct) / 100).toFixed(3));
  const expectedGrowthMaxMm = Number(((featureMm * spec.sizeChangeMaxPct) / 100).toFixed(3));
  const decarbSkinPerSideMm = input.atmosphere === 'stainless-foil' ? 0.03 : 0.25;
  const worstMoveHalfMm = Math.max(Math.abs(expectedGrowthMinMm), Math.abs(expectedGrowthMaxMm)) * 0.5;
  const recommendedGrindAllowancePerSideMm = Number(
    Math.max(0.08, decarbSkinPerSideMm + worstMoveHalfMm + 0.05).toFixed(2)
  );

  let brittlenessAdvisory: string | undefined;
  if ((spec.id === '4140' || spec.id === '4340') && clampedT >= 260 && clampedT <= 370) {
    brittlenessAdvisory =
      'Tempered martensite embrittlement (TME / blue brittleness) zone (260–370 °C) for 4140/4340 — temper below 240 °C for max wear or above 400 °C for impact toughness.';
  } else if (spec.id === 'o1' && clampedT < 175) {
    brittlenessAdvisory =
      'Below 175 °C, O1 remains near as-quenched brittleness (62–63 HRC) — chip risk on serrated jaws; 195–215 °C (59–61 HRC) is preferred.';
  } else if (spec.id === 'd2' && clampedT >= 350 && clampedT <= 470) {
    brittlenessAdvisory =
      'Avoid 350–470 °C on D2 (reduced toughness without secondary-hardening gain); use 200–250 °C or 500–520 °C.';
  }

  return {
    spec,
    temperTempC: Math.round(clampedT),
    expectedHrc: Number(expectedHrc.toFixed(1)),
    soakTimeMin,
    temperTimePerCycleMin,
    expectedGrowthMinMm,
    expectedGrowthMaxMm,
    decarbSkinPerSideMm,
    recommendedGrindAllowancePerSideMm,
    brittlenessAdvisory,
  };
}

// ============================================================================
// 6. PRINTABLE TOOLMAKER'S METROLOGY & DIE CLEARANCE SHOP CARD PDF
// ============================================================================

export function buildToolmakerMetrologyPdf(params: {
  toolTitle: string;
  unit: UnitSystem;
  fit: Iso286FitResult;
  punch: PunchDieClearanceResult;
  shaft: FormingShaftAuditResult;
  frameAudit?: FrameStructuralAuditResult;
  heatTreatPlan?: ToolSteelHeatTreatResult;
  heatTreatAlloy: string;
  heatTreatHrc: string;
}): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const {
    toolTitle,
    unit,
    fit,
    punch,
    shaft,
    frameAudit,
    heatTreatPlan,
    heatTreatAlloy,
    heatTreatHrc,
  } = params;
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const uL = unit === 'in' ? 'in' : 'mm';
  const fmt = (mm: number, d = unit === 'in' ? 4 : 3) => `${(mm * s).toFixed(d)} ${uL}`;

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('TOOLMAKER PRECISION FIT, DIE CLEARANCE & STRUCTURAL AUDIT CARD', 14, 11);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(`Active Tool: ${toolTitle} · Alloy: ${heatTreatAlloy} (${heatTreatHrc})`, 14, 18);

  // Table 1: ISO 286-2 Limits & Fits
  autoTable(doc, {
    startY: 28,
    theme: 'grid',
    styles: { fontSize: 8.2, cellPadding: 2.0 },
    headStyles: { fillColor: [30, 58, 138], textColor: [255, 255, 255] },
    head: [['ISO 286-2 LIMITS & FITS PARAMETER', 'VALUE', 'METROLOGY NOTE']],
    body: [
      ['Nominal Size & Fit Designation', `${fmt(fit.nominalMm, 3)} · ${fit.fitId}`, `${fit.bandLabel} (${fit.fitClass})`],
      ['Hole Limits (Min / Max)', `${fmt(fit.holeMinMm)} / ${fmt(fit.holeMaxMm)}`, `+${fit.holeUpperUm} / ${fit.holeLowerUm} µm`],
      ['Shaft Limits (Min / Max)', `${fmt(fit.shaftMinMm)} / ${fmt(fit.shaftMaxMm)}`, `${fit.shaftUpperUm >= 0 ? '+' : ''}${fit.shaftUpperUm} / ${fit.shaftLowerUm >= 0 ? '+' : ''}${fit.shaftLowerUm} µm`],
      ['Clearance / Interference Range', `${fit.minClearanceUm} µm to ${fit.maxClearanceUm} µm`, fit.shrinkFitTempRiseC ? `Heat housing to ~${fit.recommendedAssemblyTempC} °C for shrink-fit` : 'Assembles at 20 °C room temperature'],
    ],
  });

  // Table 2: Punch / Blanking Die Clearance & Force
  const y2 = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
  autoTable(doc, {
    startY: y2,
    theme: 'grid',
    styles: { fontSize: 8.2, cellPadding: 2.0 },
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255] },
    head: [['DIE CLEARANCE & SHEAR TONNAGE', 'VALUE', 'SHOP FLOOR SPEC']],
    body: [
      ['Workpiece Alloy & Shear Strength', punch.alloy.name, `τ_u = ${punch.alloy.shearStrengthMPa} MPa (${punch.alloy.clearancePerSidePct}% / side)`],
      ['Punch OD / Die Cavity ID', `Ø${fmt(punch.punchOdMm)} / Ø${fmt(punch.dieCavityIdMm)}`, `Clearance: ${fmt(punch.clearancePerSideMm)}/side (${fmt(punch.totalDiametralClearanceMm)} total)`],
      ['Flat Shear Force / Sheared Force', `${punch.flatShearForceKN} kN (${punch.flatShearForceUsTons}T) / ${punch.shearedForceKN} kN`, `Stripper Force: ${punch.stripperForceKN} kN`],
      ['Punch Compressive Stress', `${punch.punchCompressiveStressMPa} MPa`, punch.slendernessWarning ?? 'Within safe D2/A2/4140 compressive limits'],
    ],
  });

  // Table 3: Forming Shaft Stress & Deflection
  const y3 = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
  autoTable(doc, {
    startY: y3,
    theme: 'grid',
    styles: { fontSize: 8.2, cellPadding: 2.0 },
    headStyles: { fillColor: [15, 118, 110], textColor: [255, 255, 255] },
    head: [['CANTILEVER SHAFT / PIN AUDIT', 'VALUE', 'ENGINEERING BASIS']],
    body: [
      ['Bending Moment / Von Mises Stress', `${shaft.bendingMomentNm} Nm / ${shaft.vonMisesStressMPa} MPa`, `σ_b=${shaft.bendingStressMPa} MPa · τ_max=${shaft.maxShearStressMPa} MPa`],
      ['Yield Safety Factor (FOS)', `${shaft.yieldSafetyFactor}×`, `Min Ø for FOS 2.0: Ø${fmt(shaft.recommendedMinDiaForFos2Mm, 2)}`],
      ['Cantilever Tip Deflection', `${fmt(shaft.tipDeflectionMm, 3)}`, `I = ${shaft.momentOfInertiaMm4} mm⁴ · Z = ${shaft.sectionModulusMm3} mm³`],
    ],
  });

  if (frameAudit) {
    const y4 = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
    autoTable(doc, {
      startY: y4,
      theme: 'grid',
      styles: { fontSize: 8.2, cellPadding: 2.0 },
      headStyles: { fillColor: [67, 56, 202], textColor: [255, 255, 255] },
      head: [['FRAME / PRESS STRUCTURAL AUDIT', 'VALUE', 'CASTIGLIANO + TIMOSHENKO']],
      body: [
        [
          frameAudit.architecture === 'c-frame' ? 'C-Frame Peak Stress / FOS' : 'H-Frame Beam Peak Stress / FOS',
          `${frameAudit.peakCombinedStressMPa} MPa (FOS ${frameAudit.yieldSafetyFactor}×)`,
          `σ_b=${frameAudit.bendingStressMPa} + σ_a=${frameAudit.axialStressMPa} MPa · M=${frameAudit.peakMomentNm} Nm`,
        ],
        [
          frameAudit.architecture === 'c-frame' ? 'Total Jaw Opening Deflection' : 'Midspan Beam Deflection',
          `${fmt(frameAudit.totalDeflectionMm, 3)} (${frameAudit.stiffnessKNPerMm} kN/mm)`,
          frameAudit.spanDeflectionRatio
            ? `Span ratio L/${frameAudit.spanDeflectionRatio} · Shear δ=${fmt(frameAudit.shearDeflectionMm, 3)}`
            : `Arms ${fmt(frameAudit.armOrBeamBendDeflectionMm, 3)} + Spine ${fmt(frameAudit.spineBendDeflectionMm, 3)} + Shear ${fmt(frameAudit.shearDeflectionMm, 3)}`,
        ],
      ],
    });
  }

  if (heatTreatPlan) {
    const y5 = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
    autoTable(doc, {
      startY: y5,
      theme: 'grid',
      styles: { fontSize: 8.2, cellPadding: 2.0 },
      headStyles: { fillColor: [180, 83, 9], textColor: [255, 255, 255] },
      head: [['TOOL STEEL HEAT-TREAT & GRIND ALLOWANCE', 'VALUE', 'ASM VOL. 4 SCHEDULE']],
      body: [
        ['Alloy & Austenitize', `${heatTreatPlan.spec.name}`, `Preheat ${heatTreatPlan.spec.preheatTempC} → ${heatTreatPlan.spec.austenitizeTempC} (Soak ${heatTreatPlan.soakTimeMin} min)`],
        ['Quench & Temper Target', `${heatTreatPlan.temperTempC} °C → ${heatTreatPlan.expectedHrc} HRC`, `${heatTreatPlan.spec.temperCycles} (${heatTreatPlan.temperTimePerCycleMin} min/cycle)`],
        ['Pre-HT Finish-Grind Stock / Side', `+${fmt(heatTreatPlan.recommendedGrindAllowancePerSideMm, 3)} / side`, `Est. movement ${heatTreatPlan.expectedGrowthMinMm} to +${heatTreatPlan.expectedGrowthMaxMm} mm · Decarb ${heatTreatPlan.decarbSkinPerSideMm} mm`],
      ],
    });
  }

  return doc;
}

export function exportToolmakerMetrologyPDF(params: {
  toolTitle: string;
  unit: UnitSystem;
  fit: Iso286FitResult;
  punch: PunchDieClearanceResult;
  shaft: FormingShaftAuditResult;
  frameAudit?: FrameStructuralAuditResult;
  heatTreatPlan?: ToolSteelHeatTreatResult;
  heatTreatAlloy: string;
  heatTreatHrc: string;
}): void {
  const doc = buildToolmakerMetrologyPdf(params);
  const slug = params.toolTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`toolmaker-metrology-${slug}.pdf`);
}

