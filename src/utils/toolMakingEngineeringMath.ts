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
// 4. PRINTABLE TOOLMAKER'S METROLOGY & DIE CLEARANCE SHOP CARD PDF
// ============================================================================

export function buildToolmakerMetrologyPdf(params: {
  toolTitle: string;
  unit: UnitSystem;
  fit: Iso286FitResult;
  punch: PunchDieClearanceResult;
  shaft: FormingShaftAuditResult;
  heatTreatAlloy: string;
  heatTreatHrc: string;
}): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const { toolTitle, unit, fit, punch, shaft, heatTreatAlloy, heatTreatHrc } = params;
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const uL = unit === 'in' ? 'in' : 'mm';
  const fmt = (mm: number, d = unit === 'in' ? 4 : 3) => `${(mm * s).toFixed(d)} ${uL}`;

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('TOOLMAKER PRECISION FIT, DIE CLEARANCE & SHAFT AUDIT CARD', 14, 11);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(`Active Tool: ${toolTitle} · Alloy: ${heatTreatAlloy} (${heatTreatHrc})`, 14, 18);

  // Table 1: ISO 286-2 Limits & Fits
  autoTable(doc, {
    startY: 28,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.2 },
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
  const y2 = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
  autoTable(doc, {
    startY: y2,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.2 },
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
  const y3 = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
  autoTable(doc, {
    startY: y3,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.2 },
    headStyles: { fillColor: [15, 118, 110], textColor: [255, 255, 255] },
    head: [['CANTILEVER SHAFT / PIN AUDIT', 'VALUE', 'ENGINEERING BASIS']],
    body: [
      ['Bending Moment / Von Mises Stress', `${shaft.bendingMomentNm} Nm / ${shaft.vonMisesStressMPa} MPa`, `σ_b=${shaft.bendingStressMPa} MPa · τ_max=${shaft.maxShearStressMPa} MPa`],
      ['Yield Safety Factor (FOS)', `${shaft.yieldSafetyFactor}×`, `Min Ø for FOS 2.0: Ø${fmt(shaft.recommendedMinDiaForFos2Mm, 2)}`],
      ['Cantilever Tip Deflection', `${fmt(shaft.tipDeflectionMm, 3)}`, `I = ${shaft.momentOfInertiaMm4} mm⁴ · Z = ${shaft.sectionModulusMm3} mm³`],
    ],
  });

  return doc;
}

export function exportToolmakerMetrologyPDF(params: {
  toolTitle: string;
  unit: UnitSystem;
  fit: Iso286FitResult;
  punch: PunchDieClearanceResult;
  shaft: FormingShaftAuditResult;
  heatTreatAlloy: string;
  heatTreatHrc: string;
}): void {
  const doc = buildToolmakerMetrologyPdf(params);
  const slug = params.toolTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`toolmaker-metrology-${slug}.pdf`);
}
