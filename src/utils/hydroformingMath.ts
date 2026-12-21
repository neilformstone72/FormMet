import { UnitSystem } from '../types/engineering';
import { VerifiedEquationItem } from './equationsCatalog';

export type HydroformingMode = 'exhaust-cone' | 'pillow-dome' | 'cavity-die';

export type HydroMaterialId =
  | 'mild-steel-cr4'
  | 'mild-steel-cr1'
  | 'stainless-304'
  | 'alu-1050-o'
  | 'alu-3003-o'
  | 'alu-5052-h32'
  | 'copper-c101-o';

export interface HydroMaterialSpec {
  id: HydroMaterialId;
  name: string;
  shortName: string;
  yieldMPa: number;
  utsMPa: number;
  elongationPct: number; // Published uniaxial tensile elongation (A50)
  densityKgM3: number;
  weldEfficiency: number; // Autogenous TIG fusion weld seam factor on thin sheet
  note: string;
}

export const HYDRO_MATERIALS: Record<HydroMaterialId, HydroMaterialSpec> = {
  'mild-steel-cr4': {
    id: 'mild-steel-cr4',
    name: 'CR4 / DC01 Deep-Drawing Mild Steel',
    shortName: 'CR4 Mild Steel',
    yieldMPa: 180,
    utsMPa: 310,
    elongationPct: 34,
    densityKgM3: 7850,
    weldEfficiency: 0.85,
    note: 'Best all-round sheet for DIY hydroformed exhaust cones, blisters, and welded stars—TIG-welds cleanly with high stretch.',
  },
  'mild-steel-cr1': {
    id: 'mild-steel-cr1',
    name: 'CR1 / 1018 General Mild Steel',
    shortName: 'CR1 Mild Steel',
    yieldMPa: 240,
    utsMPa: 370,
    elongationPct: 26,
    densityKgM3: 7850,
    weldEfficiency: 0.85,
    note: 'Higher yield than CR4; requires ~30% more water pressure and stretches slightly less before necking.',
  },
  'stainless-304': {
    id: 'stainless-304',
    name: '304L Annealed Stainless Steel (2B)',
    shortName: '304L Stainless',
    yieldMPa: 215,
    utsMPa: 520,
    elongationPct: 45,
    densityKgM3: 7930,
    weldEfficiency: 0.85,
    note: 'Huge work-hardening burst margin (45% stretch) ideal for 2-stroke expansion chambers, but needs a 300–500 bar hand pump on tight necks.',
  },
  'alu-1050-o': {
    id: 'alu-1050-o',
    name: 'Aluminium 1050-O (Dead Soft Annealed)',
    shortName: '1050-O Alu',
    yieldMPa: 35,
    utsMPa: 75,
    elongationPct: 35,
    densityKgM3: 2710,
    weldEfficiency: 0.75,
    note: 'Inflates effortlessly at very low pressures (even < 50 bar); watch pressure gauge closely so you do not over-inflate and split the weld.',
  },
  'alu-3003-o': {
    id: 'alu-3003-o',
    name: 'Aluminium 3003-O (Annealed Forming)',
    shortName: '3003-O Alu',
    yieldMPa: 45,
    utsMPa: 110,
    elongationPct: 30,
    densityKgM3: 2730,
    weldEfficiency: 0.75,
    note: 'Classic alloy for hydroformed airbox blisters, catch-can ends, and vintage tank shells.',
  },
  'alu-5052-h32': {
    id: 'alu-5052-h32',
    name: 'Aluminium 5052-H32 (Quarter-Hard)',
    shortName: '5052-H32 Alu',
    yieldMPa: 195,
    utsMPa: 230,
    elongationPct: 12,
    densityKgM3: 2680,
    weldEfficiency: 0.70,
    note: 'Narrow window between yield (195 MPa) and UTS (230 MPa) with only 12% stretch—anneal locally or keep dome crowns gentle.',
  },
  'copper-c101-o': {
    id: 'copper-c101-o',
    name: 'Copper C101 (Annealed Sheet)',
    shortName: 'Copper C101-O',
    yieldMPa: 70,
    utsMPa: 220,
    elongationPct: 42,
    densityKgM3: 8940,
    weldEfficiency: 0.80,
    note: 'Outstanding ductility for hydroformed decorative bowls, stars, and custom header transitions; silver-braze or TIG perimeter cleanly.',
  },
};

export type HydroPumpPresetId =
  | 'pressure-washer-120'
  | 'pressure-washer-160'
  | 'grease-gun-350'
  | 'hydro-test-pump-500'
  | 'porta-power-690'
  | 'custom-pump';

export interface HydroPumpSpec {
  id: HydroPumpPresetId;
  name: string;
  shortName: string;
  maxBar: number;
  note: string;
}

export const HYDRO_PUMP_PRESETS: Record<HydroPumpPresetId, HydroPumpSpec> = {
  'pressure-washer-120': {
    id: 'pressure-washer-120',
    name: 'Domestic Pressure Washer (120 bar / 1,740 psi)',
    shortName: '120 bar Washer',
    maxBar: 120,
    note: 'Fast inflation for large mild steel/alu exhaust cones, domes & welded stars. Fit a pressure gauge + needle dump valve inline.',
  },
  'pressure-washer-160': {
    id: 'pressure-washer-160',
    name: 'Heavy Pressure Washer (160 bar / 2,320 psi)',
    shortName: '160 bar Washer',
    maxBar: 160,
    note: 'Great flow & pressure for 1.0–1.2 mm mild steel expansion chambers and medium-radius blisters.',
  },
  'grease-gun-350': {
    id: 'grease-gun-350',
    name: 'Oil-Filled Lever Grease Gun (350 bar / 5,075 psi)',
    shortName: '350 bar Grease Gun',
    maxBar: 350,
    note: 'Slow, super-controllable hand pumping via a standard 1/8" BSP or M10 grease nipple—ideal for small parts & stainless necks.',
  },
  'hydro-test-pump-500': {
    id: 'hydro-test-pump-500',
    name: 'Manual Hydrostatic Test Pump (500 bar / 7,250 psi)',
    shortName: '500 bar Test Pump',
    maxBar: 500,
    note: 'Water-compatible hand pump with built-in gauge & bleed valve; handles 1.2 mm 304 stainless cones and tighter die corners.',
  },
  'porta-power-690': {
    id: 'porta-power-690',
    name: '10,000 psi Hydraulic Hand Pump (690 bar)',
    shortName: '690 bar Porta-Power',
    maxBar: 690,
    note: 'Highest DIY pressure (hydraulic oil); watch burst limit closely on thin aluminium or large bellies!',
  },
  'custom-pump': {
    id: 'custom-pump',
    name: 'Custom Pump Rating (Enter Bar)',
    shortName: 'Custom Pump',
    maxBar: 200,
    note: 'Enter your exact measured pump pressure in bar.',
  },
};

export const BAR_TO_PSI = 14.5037738;

export interface Pt2D {
  x: number;
  y: number;
}

export interface HydroPresetDef<T> {
  id: string;
  label: string;
  summary: string;
  patch: Partial<T>;
}

// ============================================================================
// MODE 1: EXHAUST CONE & CURVED TUBE PILLOW HYDROFORMING
// ============================================================================

export interface ExhaustConeHydroInput {
  smallDiaMm: number; // D1 target inflated round ID/OD
  largeDiaMm: number; // D2 target inflated round diameter
  centerlineLengthMm: number; // L along centerline
  sweepAngleDeg: number; // 0° = straight cone; 15–90° = curved expansion chamber section
  materialId: HydroMaterialId;
  thicknessMm: number;
  weldFlangeMm: number; // Extra allowance per edge for lap weld / trimming (0 = flush edge fusion TIG)
  pumpId: HydroPumpPresetId;
  pumpMaxBar: number;
}

export interface ExhaustConeHydroResult {
  material: HydroMaterialSpec;
  pump: HydroPumpSpec;
  smallBlankNetWidthMm: number; // (π/2) * D1
  largeBlankNetWidthMm: number; // (π/2) * D2
  smallBlankTotalWidthMm: number; // + 2 * weldFlange
  largeBlankTotalWidthMm: number; // + 2 * weldFlange
  smallPullInMm: number; // (π/2 - 1) * D1
  largePullInMm: number; // (π/2 - 1) * D2
  centerlineRadiusMm: number | null; // L / sweepRad when curved
  yieldStartBar: number; // Large end begins yielding
  yieldStartPsi: number;
  fullFormBar: number; // Small end fully yields / rounds out at flow stress
  fullFormPsi: number;
  burstLimitBar: number; // Weld-derated UTS at large end
  burstLimitPsi: number;
  taperBurstConflict: boolean; // True when fullFormBar > burstLimitBar
  pumpCanInflate: boolean; // pumpMaxBar >= yieldStartBar
  pumpCanFullyRound: boolean; // pumpMaxBar >= fullFormBar
  pumpOverBurstRisk: boolean; // pumpMaxBar > burstLimitBar
  verdict: 'ideal' | 'collar-needed' | 'underpowered' | 'watch-pressure';
  verdictLabel: string;
  internalVolumeMl: number;
  blankAreaOneSheetCm2: number;
  finishedMassGrams: number;
  flatBlankPts: Pt2D[]; // Closed polygon of 1 flat sheet (cut 2 identical sheets!)
  warnings: string[];
  equations: VerifiedEquationItem[];
}

export const EXHAUST_CONE_HYDRO_PRESETS: HydroPresetDef<ExhaustConeHydroInput>[] = [
  {
    id: '2stroke-diffuser-cr4',
    label: '2-Stroke Diffuser Cone (Ø48→Ø105 mm · 1.0 mm CR4)',
    summary: 'Classic hydroformed 2-stroke exhaust belly diffuser in 1.0 mm CR4 mild steel with a 160 bar pressure washer.',
    patch: {
      smallDiaMm: 48,
      largeDiaMm: 105,
      centerlineLengthMm: 280,
      sweepAngleDeg: 25,
      materialId: 'mild-steel-cr4',
      thicknessMm: 1.0,
      weldFlangeMm: 0,
      pumpId: 'pressure-washer-160',
      pumpMaxBar: 160,
    },
  },
  {
    id: 'stainless-header-cone',
    label: '304 Stainless Megaphone (Ø45→Ø85 mm · 1.0 mm)',
    summary: 'Curved stainless collector transition formed with a 500 bar hand hydrostatic test pump.',
    patch: {
      smallDiaMm: 45,
      largeDiaMm: 85,
      centerlineLengthMm: 240,
      sweepAngleDeg: 35,
      materialId: 'stainless-304',
      thicknessMm: 1.0,
      weldFlangeMm: 0,
      pumpId: 'hydro-test-pump-500',
      pumpMaxBar: 500,
    },
  },
  {
    id: 'alu-intake-elbow',
    label: 'Alloy Intake Transition (Ø60→Ø90 mm · 1.2 mm 3003-O)',
    summary: 'Soft 3003-O aluminium charge-pipe transition inflated gently with a domestic 120 bar washer.',
    patch: {
      smallDiaMm: 60,
      largeDiaMm: 90,
      centerlineLengthMm: 210,
      sweepAngleDeg: 45,
      materialId: 'alu-3003-o',
      thicknessMm: 1.2,
      weldFlangeMm: 3,
      pumpId: 'pressure-washer-120',
      pumpMaxBar: 120,
    },
  },
  {
    id: 'steep-cone-collar-demo',
    label: 'Steep Cone Audit (Ø32→Ø120 mm · Collar Needed)',
    summary: 'Demonstrates why extreme taper ratios need a clamping band on the belly before the small neck rounds out.',
    patch: {
      smallDiaMm: 32,
      largeDiaMm: 120,
      centerlineLengthMm: 260,
      sweepAngleDeg: 0,
      materialId: 'mild-steel-cr4',
      thicknessMm: 1.0,
      weldFlangeMm: 0,
      pumpId: 'grease-gun-350',
      pumpMaxBar: 350,
    },
  },
];

export function createDefaultExhaustConeHydroInput(): ExhaustConeHydroInput {
  const p = EXHAUST_CONE_HYDRO_PRESETS[0].patch;
  return {
    smallDiaMm: p.smallDiaMm ?? 48,
    largeDiaMm: p.largeDiaMm ?? 105,
    centerlineLengthMm: p.centerlineLengthMm ?? 280,
    sweepAngleDeg: p.sweepAngleDeg ?? 25,
    materialId: p.materialId ?? 'mild-steel-cr4',
    thicknessMm: p.thicknessMm ?? 1.0,
    weldFlangeMm: p.weldFlangeMm ?? 0,
    pumpId: p.pumpId ?? 'pressure-washer-160',
    pumpMaxBar: p.pumpMaxBar ?? 160,
  };
}

export function calculateExhaustConeHydro(
  input: ExhaustConeHydroInput,
  unit: UnitSystem = 'mm'
): ExhaustConeHydroResult {
  const material = HYDRO_MATERIALS[input.materialId];
  const basePump = HYDRO_PUMP_PRESETS[input.pumpId];
  const pumpMaxBar = Math.max(20, input.pumpMaxBar);

  const d1 = Math.max(15, Math.min(350, input.smallDiaMm));
  const d2 = Math.max(15, Math.min(350, input.largeDiaMm));
  const L = Math.max(40, Math.min(1000, input.centerlineLengthMm));
  const sweepDeg = Math.max(0, Math.min(90, input.sweepAngleDeg));
  const t = Math.max(0.4, Math.min(3.0, input.thicknessMm));
  const fw = Math.max(0, Math.min(15, input.weldFlangeMm));

  // Exact π/2 flat blank width pull-in
  const smallBlankNetWidthMm = (Math.PI / 2) * d1;
  const largeBlankNetWidthMm = (Math.PI / 2) * d2;
  const smallBlankTotalWidthMm = smallBlankNetWidthMm + 2 * fw;
  const largeBlankTotalWidthMm = largeBlankNetWidthMm + 2 * fw;
  const smallPullInMm = smallBlankNetWidthMm - d1;
  const largePullInMm = largeBlankNetWidthMm - d2;

  const rMin = Math.min(d1, d2) / 2;
  const rMax = Math.max(d1, d2) / 2;
  const flowStressMPa = (material.yieldMPa + material.utsMPa) / 2;

  // Thin-wall cylindrical pressure equations (1 MPa = 10 bar)
  const yieldStartMPa = (t * material.yieldMPa) / rMax;
  const fullFormMPa = (t * flowStressMPa) / rMin;
  const burstLimitMPa = (t * material.utsMPa * material.weldEfficiency) / rMax;

  const yieldStartBar = yieldStartMPa * 10;
  const fullFormBar = fullFormMPa * 10;
  const burstLimitBar = burstLimitMPa * 10;

  const taperBurstConflict = fullFormBar > burstLimitBar;
  const pumpCanInflate = pumpMaxBar >= yieldStartBar;
  const pumpCanFullyRound = pumpMaxBar >= fullFormBar;
  const pumpOverBurstRisk = pumpMaxBar > burstLimitBar;

  let verdict: ExhaustConeHydroResult['verdict'];
  let verdictLabel: string;
  if (taperBurstConflict) {
    verdict = 'collar-needed';
    verdictLabel = `Belly Restraint Collar Required (Neck ${fullFormBar.toFixed(0)} bar > Belly Burst ${burstLimitBar.toFixed(0)} bar)`;
  } else if (!pumpCanFullyRound) {
    verdict = 'underpowered';
    verdictLabel = `Pump Underpowered (${pumpMaxBar.toFixed(0)} bar < ${fullFormBar.toFixed(0)} bar needed)`;
  } else if (pumpOverBurstRisk) {
    verdict = 'watch-pressure';
    verdictLabel = `Forms Cleanly — Regulate Gauge Below ${burstLimitBar.toFixed(0)} bar`;
  } else {
    verdict = 'ideal';
    verdictLabel = `Ideal Match (${fullFormBar.toFixed(0)} bar form · Burst ${burstLimitBar.toFixed(0)} bar)`;
  }

  // Exact frustum internal volume (mL)
  const internalVolumeMl = ((Math.PI * L) / 12) * (d1 * d1 + d1 * d2 + d2 * d2) * 1e-3;
  // Approximate blank surface area per sheet (trapezoid along arc L)
  const blankAreaOneSheetMm2 = ((smallBlankTotalWidthMm + largeBlankTotalWidthMm) / 2) * L;
  const blankAreaOneSheetCm2 = blankAreaOneSheetMm2 / 100;
  const finishedMassGrams = 2 * blankAreaOneSheetMm2 * t * 1e-6 * material.densityKgM3;

  // Build exact 2D flat blank outline points (straight trapezoid or curved arc-sweep blank!)
  let centerlineRadiusMm: number | null = null;
  const flatBlankPts: Pt2D[] = [];

  if (sweepDeg < 0.5) {
    flatBlankPts.push(
      { x: 0, y: -smallBlankTotalWidthMm / 2 },
      { x: L, y: -largeBlankTotalWidthMm / 2 },
      { x: L, y: largeBlankTotalWidthMm / 2 },
      { x: 0, y: smallBlankTotalWidthMm / 2 }
    );
  } else {
    const sweepRad = (sweepDeg * Math.PI) / 180;
    const Rcl = L / sweepRad;
    centerlineRadiusMm = Number(Rcl.toFixed(1));
    const segs = 24;
    const outerPts: Pt2D[] = [];
    const innerPts: Pt2D[] = [];

    for (let i = 0; i <= segs; i++) {
      const frac = i / segs;
      const ang = -sweepRad / 2 + frac * sweepRad; // symmetric arc
      const halfW = (smallBlankTotalWidthMm + (largeBlankTotalWidthMm - smallBlankTotalWidthMm) * frac) / 2;
      const rOut = Rcl + halfW;
      const rIn = Math.max(5, Rcl - halfW);
      // Place center of curvature at (0, -Rcl) so centerline passes through (0, 0) smoothly
      outerPts.push({ x: rOut * Math.sin(ang), y: rOut * Math.cos(ang) - Rcl });
      innerPts.push({ x: rIn * Math.sin(ang), y: rIn * Math.cos(ang) - Rcl });
    }
    flatBlankPts.push(...outerPts, ...innerPts.reverse());
  }

  const warnings: string[] = [];
  if (taperBurstConflict) {
    warnings.push(
      `TAPER BURST CONFLICT: Fully rounding the Ø${Math.min(d1, d2).toFixed(0)} mm small end requires ${fullFormBar.toFixed(0)} bar, which exceeds the Ø${Math.max(d1, d2).toFixed(0)} mm large belly's weld-derated burst limit (${burstLimitBar.toFixed(0)} bar). Clamp a split steel restraint collar around the large end once it rounds out, or split into two shorter cones.`
    );
  }
  if (!pumpCanInflate) {
    warnings.push(
      `PUMP BELOW YIELD PRESSURE: Your ${pumpMaxBar.toFixed(0)} bar pump is below initial yield (${yieldStartBar.toFixed(0)} bar). Use thinner gauge, annealed sheet, or a higher-pressure hand pump.`
    );
  } else if (!pumpCanFullyRound) {
    warnings.push(
      `PARTIAL INFLATION ONLY: ${pumpMaxBar.toFixed(0)} bar will start inflating the large end (${yieldStartBar.toFixed(0)} bar) but will leave the Ø${Math.min(d1, d2).toFixed(0)} mm neck oval/pinched (needs ${fullFormBar.toFixed(0)} bar). Finish with a hand grease gun or hydrostatic test pump.`
    );
  }
  if (pumpOverBurstRisk && !taperBurstConflict) {
    warnings.push(
      `PRESSURE GAUGE MANDATORY: Your ${pumpMaxBar.toFixed(0)} bar pump can easily exceed the ${burstLimitBar.toFixed(0)} bar weld burst limit. Fit an inline gauge and stop pumping once the seam rounds out.`
    );
  }
  if (input.materialId === 'alu-5052-h32') {
    warnings.push(
      '5052-H32 LOW DUCTILITY: H32 temper has a narrow plastic margin and cracks easily along TIG heat-affected zones. Anneal or switch to 3003-O / 1050-O for hydroforming.'
    );
  }

  const fmtL = (mm: number, dec = 1) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 2)} in` : `${mm.toFixed(dec)} mm`;

  const equations: VerifiedEquationItem[] = [
    {
      id: 'hydro-cone-pullin',
      name: 'Flat Two-Sheet Blank Pull-In Width (π/2 Rule)',
      formula: 'W_blank = (π / 2)·D + 2·f_weld  ;  ΔW_pull = (π/2 − 1)·D',
      substitution: `D₁=${fmtL(d1)}, D₂=${fmtL(d2)}, f_weld=${fmtL(fw)}`,
      resultDisplay: `W₁ = ${fmtL(smallBlankTotalWidthMm)} (pulls ${fmtL(smallPullInMm)}) · W₂ = ${fmtL(largeBlankTotalWidthMm)}`,
      standard: 'Exact Circumference Conservation (πD = 2W)',
      classification: 'analytical',
    },
    {
      id: 'hydro-cone-form-p',
      name: 'Cylindrical Yield & Small-Neck Full Forming Pressure',
      formula: 'P_yield = 10·t·σ_y / R_max  ;  P_form = 10·t·σ_f / R_min',
      substitution: `t=${t.toFixed(2)} mm, σ_y=${material.yieldMPa} MPa, σ_f=${flowStressMPa.toFixed(0)} MPa, R_min=${rMin.toFixed(1)} mm`,
      resultDisplay: `Yield ${yieldStartBar.toFixed(0)} bar → Full Round ${fullFormBar.toFixed(0)} bar (${Math.round(fullFormBar * BAR_TO_PSI)} psi)`,
      standard: 'Thin-Wall Hoop Membrane Stress Theory',
      classification: 'analytical',
    },
    {
      id: 'hydro-cone-burst',
      name: 'Weld-Derated Large-Belly Burst Limit',
      formula: 'P_burst = 10·t·(η_w · σ_UTS) / R_max',
      substitution: `η_w=${material.weldEfficiency}, σ_UTS=${material.utsMPa} MPa, R_max=${rMax.toFixed(1)} mm`,
      resultDisplay: `${burstLimitBar.toFixed(0)} bar (${Math.round(burstLimitBar * BAR_TO_PSI)} psi)`,
      standard: 'Thin-Wall Pressure Vessel Burst (TIG Seam Derated)',
      classification: 'analytical',
    },
  ];

  return {
    material,
    pump: { ...basePump, maxBar: pumpMaxBar },
    smallBlankNetWidthMm: Number(smallBlankNetWidthMm.toFixed(1)),
    largeBlankNetWidthMm: Number(largeBlankNetWidthMm.toFixed(1)),
    smallBlankTotalWidthMm: Number(smallBlankTotalWidthMm.toFixed(1)),
    largeBlankTotalWidthMm: Number(largeBlankTotalWidthMm.toFixed(1)),
    smallPullInMm: Number(smallPullInMm.toFixed(1)),
    largePullInMm: Number(largePullInMm.toFixed(1)),
    centerlineRadiusMm,
    yieldStartBar: Number(yieldStartBar.toFixed(1)),
    yieldStartPsi: Math.round(yieldStartBar * BAR_TO_PSI),
    fullFormBar: Number(fullFormBar.toFixed(1)),
    fullFormPsi: Math.round(fullFormBar * BAR_TO_PSI),
    burstLimitBar: Number(burstLimitBar.toFixed(1)),
    burstLimitPsi: Math.round(burstLimitBar * BAR_TO_PSI),
    taperBurstConflict,
    pumpCanInflate,
    pumpCanFullyRound,
    pumpOverBurstRisk,
    verdict,
    verdictLabel,
    internalVolumeMl: Number(internalVolumeMl.toFixed(0)),
    blankAreaOneSheetCm2: Number(blankAreaOneSheetCm2.toFixed(1)),
    finishedMassGrams: Number(finishedMassGrams.toFixed(1)),
    flatBlankPts,
    warnings,
    equations,
  };
}

// ============================================================================
// MODE 2: CIRCULAR / OVAL DOME, BLISTER & STAR PILLOW FORMING (HILL BULGE)
// ============================================================================

export type PillowShapeType = 'circular-dome' | 'oval-blister' | 'square-pillow' | 'star-pillow';
export type PillowBackingType = 'free-two-sheet' | 'flat-backing-plate';

export interface PillowDomeHydroInput {
  shapeType: PillowShapeType;
  backingType: PillowBackingType;
  spanWidthMm: number; // Diameter D (or minor width W for oval/square, or OD for star)
  spanLengthMm: number; // Major length L for oval-blister
  crownHeightMm: number; // Dome height h per inflated side
  materialId: HydroMaterialId;
  thicknessMm: number;
  pumpId: HydroPumpPresetId;
  pumpMaxBar: number;
}

export interface PillowDomeHydroResult {
  material: HydroMaterialSpec;
  pump: HydroPumpSpec;
  effectiveSpanRadiusMm: number; // a
  totalInflatedThicknessMm: number; // 2h if free two-sheet, h if flat backing
  sphericalRadiusMm: number; // R_s = (a² + h²) / (2h)
  apexThicknessMm: number; // Hill: t0 / (1 + (h/a)²)²
  wallThinningPct: number;
  apexStretchStrainPct: number; // (h/a)² * 100
  strainStatus: 'safe' | 'caution' | 'fracture-risk';
  formPressureBar: number;
  formPressurePsi: number;
  burstPressureBar: number;
  burstPressurePsi: number;
  pumpFits: boolean;
  backingClampForceTonnes: number; // Separating force on backing plate / clamp ring
  internalVolumeMl: number;
  warnings: string[];
  equations: VerifiedEquationItem[];
}

export const PILLOW_DOME_PRESETS: HydroPresetDef<PillowDomeHydroInput>[] = [
  {
    id: 'airbox-blister-3003',
    label: 'Airbox / Wheel Blister (180×320 mm · 1.2 mm Alu)',
    summary: 'Smooth compound blister inflated against a flat backing plate in annealed 3003-O aluminium.',
    patch: {
      shapeType: 'oval-blister',
      backingType: 'flat-backing-plate',
      spanWidthMm: 180,
      spanLengthMm: 320,
      crownHeightMm: 32,
      materialId: 'alu-3003-o',
      thicknessMm: 1.2,
      pumpId: 'pressure-washer-120',
      pumpMaxBar: 120,
    },
  },
  {
    id: 'tank-end-dome-cr4',
    label: 'Ø220 mm Catch-Can / Tank End Dome (1.0 mm CR4)',
    summary: 'Circular spherical crown dome in 1.0 mm CR4 steel inflated to 35 mm crown height.',
    patch: {
      shapeType: 'circular-dome',
      backingType: 'free-two-sheet',
      spanWidthMm: 220,
      spanLengthMm: 220,
      crownHeightMm: 35,
      materialId: 'mild-steel-cr4',
      thicknessMm: 1.0,
      pumpId: 'pressure-washer-160',
      pumpMaxBar: 160,
    },
  },
  {
    id: 'hydroformed-copper-star',
    label: 'Ø240 mm Hydroformed Copper Christmas Star (0.8 mm)',
    summary: 'Two flat 5-point copper stars TIG-welded edge-to-edge and pillow-inflated with a pressure washer.',
    patch: {
      shapeType: 'star-pillow',
      backingType: 'free-two-sheet',
      spanWidthMm: 240,
      spanLengthMm: 240,
      crownHeightMm: 18,
      materialId: 'copper-c101-o',
      thicknessMm: 0.8,
      pumpId: 'pressure-washer-120',
      pumpMaxBar: 120,
    },
  },
  {
    id: 'square-cushion-steel',
    label: '250×250 mm Steel Pillow Panel (1.0 mm CR4)',
    summary: 'Classic square welded pillow cushion showing biaxial apex thinning & pressure-washer load.',
    patch: {
      shapeType: 'square-pillow',
      backingType: 'free-two-sheet',
      spanWidthMm: 250,
      spanLengthMm: 250,
      crownHeightMm: 38,
      materialId: 'mild-steel-cr4',
      thicknessMm: 1.0,
      pumpId: 'pressure-washer-160',
      pumpMaxBar: 160,
    },
  },
];

export function createDefaultPillowDomeHydroInput(): PillowDomeHydroInput {
  const p = PILLOW_DOME_PRESETS[0].patch;
  return {
    shapeType: p.shapeType ?? 'oval-blister',
    backingType: p.backingType ?? 'flat-backing-plate',
    spanWidthMm: p.spanWidthMm ?? 180,
    spanLengthMm: p.spanLengthMm ?? 320,
    crownHeightMm: p.crownHeightMm ?? 32,
    materialId: p.materialId ?? 'alu-3003-o',
    thicknessMm: p.thicknessMm ?? 1.2,
    pumpId: p.pumpId ?? 'pressure-washer-120',
    pumpMaxBar: p.pumpMaxBar ?? 120,
  };
}

export function calculatePillowDomeHydro(
  input: PillowDomeHydroInput,
  unit: UnitSystem = 'mm'
): PillowDomeHydroResult {
  const material = HYDRO_MATERIALS[input.materialId];
  const basePump = HYDRO_PUMP_PRESETS[input.pumpId];
  const pumpMaxBar = Math.max(20, input.pumpMaxBar);

  const W = Math.max(40, Math.min(800, input.spanWidthMm));
  const L =
    input.shapeType === 'oval-blister'
      ? Math.max(W, Math.min(1200, input.spanLengthMm))
      : W;
  const t0 = Math.max(0.4, Math.min(3.0, input.thicknessMm));

  // Effective bulging half-span `a`
  const a =
    input.shapeType === 'star-pillow'
      ? (W / 2) * 0.45 // Central pentagon core governs primary belly bulge
      : W / 2;
  const b = input.shapeType === 'oval-blister' ? L / 2 : a;

  const h = Math.max(2, Math.min(a * 0.85, input.crownHeightMm));
  const Rs = (a * a + h * h) / (2 * h);
  const Rmajor = (b * b + h * h) / (2 * h);

  // Hill's exact hydraulic bulge-test apex thickness & strain
  const ratioSq = Math.pow(h / a, 2);
  const apexThicknessMm = t0 / Math.pow(1 + ratioSq, 2);
  const wallThinningPct = (1 - apexThicknessMm / t0) * 100;
  const apexStretchStrainPct = ratioSq * 100;

  let strainStatus: PillowDomeHydroResult['strainStatus'] = 'safe';
  if (apexStretchStrainPct > material.elongationPct) {
    strainStatus = 'fracture-risk';
  } else if (apexStretchStrainPct > material.elongationPct * 0.7) {
    strainStatus = 'caution';
  }

  // Membrane forming pressure: P = t_apex * σ_f * (1/Rs + 1/Rmajor)
  const flowStressMPa = (material.yieldMPa + material.utsMPa) / 2;
  const curvatureSum = 1 / Rs + 1 / Rmajor;
  const formPressureMPa = apexThicknessMm * flowStressMPa * curvatureSum;
  const burstPressureMPa =
    apexThicknessMm * (material.utsMPa * material.weldEfficiency) * curvatureSum;

  const formPressureBar = formPressureMPa * 10;
  const burstPressureBar = burstPressureMPa * 10;
  const pumpFits = pumpMaxBar >= formPressureBar;

  // Projected area for backing-plate clamping force
  const projAreaMm2 =
    input.shapeType === 'circular-dome'
      ? Math.PI * a * a
      : input.shapeType === 'oval-blister'
        ? Math.PI * a * b
        : input.shapeType === 'star-pillow'
          ? 0.48 * W * W
          : W * W;
  const backingClampForceTonnes = (formPressureMPa * projAreaMm2) / 9806.65;

  // Spherical cap volume per side: V = (π h / 6)(3a² + h²) (scaled for oval aspect b/a)
  const singleCapMl =
    ((Math.PI * h) / 6) * (3 * a * a + h * h) * (b / a) * 1e-3;
  const internalVolumeMl =
    input.backingType === 'free-two-sheet' ? singleCapMl * 2 : singleCapMl;

  const warnings: string[] = [];
  if (strainStatus === 'fracture-risk') {
    warnings.push(
      `APEX FRACTURE / NECKING RISK: Equibiaxial stretch (${apexStretchStrainPct.toFixed(1)}%) exceeds ${material.shortName} elongation (${material.elongationPct}%) with ${wallThinningPct.toFixed(1)}% thinning. Lower crown height h, anneal mid-form, or switch to deeper-drawing alloy.`
    );
  } else if (strainStatus === 'caution') {
    warnings.push(
      `HIGH STRETCH ZONE (${apexStretchStrainPct.toFixed(1)}% stretch / ${wallThinningPct.toFixed(1)}% apex thinning): Pump slowly and inspect the welded perimeter seam for peeling.`
    );
  }
  if (!pumpFits) {
    warnings.push(
      `PUMP BELOW FORMING PRESSURE: Target crown requires ${formPressureBar.toFixed(0)} bar (${Math.round(formPressureBar * BAR_TO_PSI)} psi), above your ${pumpMaxBar.toFixed(0)} bar pump.`
    );
  }
  if (input.backingType === 'flat-backing-plate' && backingClampForceTonnes > 15) {
    warnings.push(
      `HIGH BACKING-PLATE SEPARATING LOAD (${backingClampForceTonnes.toFixed(1)} t): Do not rely on G-clamps alone! Bolt a heavy perimeter clamping ring (≥ 10 mm steel) or weld the blister sheet directly onto a thick backing plate.`
    );
  }
  if (input.shapeType === 'star-pillow') {
    warnings.push(
      'STAR TIP SHARPNESS NOTE: The central pentagon belly inflates first while narrow star tips stay flatter—add a 3 mm radius at every inner star valley so the TIG seam does not tear at sharp re-entrant corners.'
    );
  }

  const fmtL = (mm: number, dec = 1) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 2)} in` : `${mm.toFixed(dec)} mm`;

  const equations: VerifiedEquationItem[] = [
    {
      id: 'pillow-hill-thinning',
      name: "Hill's Hydraulic Bulge-Test Apex Thinning & Stretch",
      formula: 't_apex = t₀ / [1 + (h/a)²]²  ;  e_apex = (h/a)² × 100%',
      substitution: `t₀=${t0.toFixed(2)} mm, h=${h.toFixed(1)} mm, a=${a.toFixed(1)} mm`,
      resultDisplay: `t_apex = ${fmtL(apexThicknessMm, 2)} (−${wallThinningPct.toFixed(1)}%) · Stretch ${apexStretchStrainPct.toFixed(1)}%`,
      standard: 'R. Hill (1950) Clamped Diaphragm Bulge Theory',
      classification: 'analytical',
    },
    {
      id: 'pillow-membrane-p',
      name: 'Biaxial Membrane Forming Pressure',
      formula: 'R_s = (a² + h²)/(2h)  ;  P_form = 10·t_apex·σ_f·(1/R_s + 1/R_maj)',
      substitution: `R_s=${Rs.toFixed(1)} mm, R_maj=${Rmajor.toFixed(1)} mm, σ_f=${flowStressMPa.toFixed(0)} MPa`,
      resultDisplay: `${formPressureBar.toFixed(1)} bar (${Math.round(formPressureBar * BAR_TO_PSI)} psi)`,
      standard: 'Young–Laplace Plastic Membrane Equilibrium',
      classification: 'analytical',
    },
    {
      id: 'pillow-clamp-force',
      name: 'Hydraulic Separating / Clamping Force',
      formula: 'F_clamp = P_MPa · A_projected / 9806.65',
      substitution: `${formPressureMPa.toFixed(2)} MPa × ${(projAreaMm2 / 100).toFixed(1)} cm²`,
      resultDisplay: `${backingClampForceTonnes.toFixed(1)} metric tonnes`,
      standard: 'Hydrostatic Force Balance',
      classification: 'analytical',
    },
  ];

  return {
    material,
    pump: { ...basePump, maxBar: pumpMaxBar },
    effectiveSpanRadiusMm: Number(a.toFixed(1)),
    totalInflatedThicknessMm: Number(
      (input.backingType === 'free-two-sheet' ? 2 * h : h).toFixed(1)
    ),
    sphericalRadiusMm: Number(Rs.toFixed(1)),
    apexThicknessMm: Number(apexThicknessMm.toFixed(2)),
    wallThinningPct: Number(wallThinningPct.toFixed(1)),
    apexStretchStrainPct: Number(apexStretchStrainPct.toFixed(1)),
    strainStatus,
    formPressureBar: Number(formPressureBar.toFixed(1)),
    formPressurePsi: Math.round(formPressureBar * BAR_TO_PSI),
    burstPressureBar: Number(burstPressureBar.toFixed(1)),
    burstPressurePsi: Math.round(burstPressureBar * BAR_TO_PSI),
    pumpFits,
    backingClampForceTonnes: Number(backingClampForceTonnes.toFixed(1)),
    internalVolumeMl: Number(internalVolumeMl.toFixed(0)),
    warnings,
    equations,
  };
}

// ============================================================================
// MODE 3: FEMALE DIE-CAVITY CORNER CALIBRATION & CLAMPING AUDIT
// ============================================================================

export interface CavityDieHydroInput {
  cavityWidthMm: number;
  cavityLengthMm: number;
  targetCornerRadiusMm: number; // Target internal corner radius r_c
  materialId: HydroMaterialId;
  thicknessMm: number;
  pumpId: HydroPumpPresetId;
  pumpMaxBar: number;
  clampPressTonnes: number; // Available H-frame press or bolt clamping capacity
}

export interface CavityDieHydroResult {
  material: HydroMaterialSpec;
  pump: HydroPumpSpec;
  cornerPressureBar: number;
  cornerPressurePsi: number;
  achievableMinRadiusMm: number; // Tightest corner radius your pump can calibrate
  pumpMeetsRadius: boolean;
  cavityAreaCm2: number;
  separatingForceTonnes: number;
  recommendedClampTonnes: number; // 1.25× safety margin against seal blowout
  clampFitsPress: boolean;
  recommendedM12BoltCount: number; // Grade 10.9 M12 bolts (~45 kN safe clamp each)
  warnings: string[];
  equations: VerifiedEquationItem[];
}

export const CAVITY_DIE_PRESETS: HydroPresetDef<CavityDieHydroInput>[] = [
  {
    id: 'alu-dash-bezel-die',
    label: 'Alloy Instrument Bezel (110×180 mm · R8 · 1.0 mm Alu)',
    summary: 'Fluid-cell / cavity forming a 1.0 mm 3003-O aluminium gauge recess into a hardwood/steel female die.',
    patch: {
      cavityWidthMm: 110,
      cavityLengthMm: 180,
      targetCornerRadiusMm: 8,
      materialId: 'alu-3003-o',
      thicknessMm: 1.0,
      pumpId: 'pressure-washer-120',
      pumpMaxBar: 120,
      clampPressTonnes: 20,
    },
  },
  {
    id: 'steel-rib-die-500bar',
    label: 'CR4 Chassis Rib Pocket (90×140 mm · R6 · 1.0 mm)',
    summary: 'Sharp R6 recessed rib in 1.0 mm CR4 steel calibrated with a 500 bar hand pump & bolted clamping ring.',
    patch: {
      cavityWidthMm: 90,
      cavityLengthMm: 140,
      targetCornerRadiusMm: 6,
      materialId: 'mild-steel-cr4',
      thicknessMm: 1.0,
      pumpId: 'hydro-test-pump-500',
      pumpMaxBar: 500,
      clampPressTonnes: 20,
    },
  },
  {
    id: 'copper-tray-dish',
    label: 'Copper Catch Tray (120×120 mm · R10 · 0.8 mm)',
    summary: 'Annealed copper dish pressed cleanly into an MDF/steel female frame using a 160 bar pressure washer.',
    patch: {
      cavityWidthMm: 120,
      cavityLengthMm: 120,
      targetCornerRadiusMm: 10,
      materialId: 'copper-c101-o',
      thicknessMm: 0.8,
      pumpId: 'pressure-washer-160',
      pumpMaxBar: 160,
      clampPressTonnes: 20,
    },
  },
];

export function createDefaultCavityDieHydroInput(): CavityDieHydroInput {
  const p = CAVITY_DIE_PRESETS[0].patch;
  return {
    cavityWidthMm: p.cavityWidthMm ?? 110,
    cavityLengthMm: p.cavityLengthMm ?? 180,
    targetCornerRadiusMm: p.targetCornerRadiusMm ?? 8,
    materialId: p.materialId ?? 'alu-3003-o',
    thicknessMm: p.thicknessMm ?? 1.0,
    pumpId: p.pumpId ?? 'pressure-washer-120',
    pumpMaxBar: p.pumpMaxBar ?? 120,
    clampPressTonnes: p.clampPressTonnes ?? 20,
  };
}

export function calculateCavityDieHydro(
  input: CavityDieHydroInput,
  unit: UnitSystem = 'mm'
): CavityDieHydroResult {
  const material = HYDRO_MATERIALS[input.materialId];
  const basePump = HYDRO_PUMP_PRESETS[input.pumpId];
  const pumpMaxBar = Math.max(20, input.pumpMaxBar);

  const W = Math.max(25, Math.min(600, input.cavityWidthMm));
  const L = Math.max(25, Math.min(800, input.cavityLengthMm));
  const t = Math.max(0.4, Math.min(3.0, input.thicknessMm));
  const rc = Math.max(t * 0.8, Math.min(80, input.targetCornerRadiusMm));
  const clampCapT = Math.max(1, input.clampPressTonnes);

  const flowStressMPa = (material.yieldMPa + material.utsMPa) / 2;
  // Exact corner-filling calibration pressure: P = t * σ_f / (r_c + t/2)
  const cornerPressureMPa = (t * flowStressMPa) / (rc + t / 2);
  const cornerPressureBar = cornerPressureMPa * 10;

  // Invert for tightest corner radius achievable at pumpMaxBar
  const pumpMPa = pumpMaxBar / 10;
  const achievableMinRadiusMm = Math.max(
    t * 0.5,
    (t * flowStressMPa) / pumpMPa - t / 2
  );
  const pumpMeetsRadius = pumpMaxBar >= cornerPressureBar;

  // Separating force at required pressure (or active pump pressure if limited)
  const cavityAreaMm2 = W * L;
  const separatingForceN = cornerPressureMPa * cavityAreaMm2;
  const separatingForceTonnes = separatingForceN / 9806.65;
  const recommendedClampTonnes = separatingForceTonnes * 1.25;
  const clampFitsPress = clampCapT >= recommendedClampTonnes;
  // Grade 10.9 M12 bolt safe working preload ≈ 45 kN (~4.59 tonnes per bolt)
  const recommendedM12BoltCount = Math.max(4, Math.ceil((recommendedClampTonnes * 9.80665) / 45));

  const warnings: string[] = [];
  if (!pumpMeetsRadius) {
    warnings.push(
      `CORNER RADIUS TOO TIGHT FOR PUMP: Calibrating R${rc.toFixed(1)} mm requires ${cornerPressureBar.toFixed(0)} bar, exceeding your ${pumpMaxBar.toFixed(0)} bar pump. With ${pumpMaxBar.toFixed(0)} bar, expect a gentler R${achievableMinRadiusMm.toFixed(1)} mm corner unless you switch to a higher-pressure hand pump.`
    );
  }
  if (!clampFitsPress) {
    warnings.push(
      `DIE CLAMPING EXCEEDS ${clampCapT.toFixed(0)} t PRESS: Hydraulic separating force needs ${recommendedClampTonnes.toFixed(1)} t clamp (1.25× seal safety). Bolt the die frame shut with at least ${recommendedM12BoltCount}× M12 Grade 10.9 perimeter bolts instead of relying on an H-frame ram.`
    );
  }
  if (rc < t * 2) {
    warnings.push(
      `SHARP CORNER (< 2t): Very tight corners concentrate thinning and require extreme pressures; widen die corner radius to ≥ ${(2.5 * t).toFixed(1)} mm for clean DIY forming.`
    );
  }

  const fmtL = (mm: number, dec = 1) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 2)} in` : `${mm.toFixed(dec)} mm`;

  const equations: VerifiedEquationItem[] = [
    {
      id: 'cavity-corner-p',
      name: 'Female Die Corner-Calibration Pressure',
      formula: 'P_corner = 10 · t · σ_f / (r_c + t/2)',
      substitution: `t=${t.toFixed(2)} mm, σ_f=${flowStressMPa.toFixed(0)} MPa, r_c=${rc.toFixed(1)} mm`,
      resultDisplay: `${cornerPressureBar.toFixed(0)} bar (${Math.round(cornerPressureBar * BAR_TO_PSI)} psi)`,
      standard: 'Koç Hydroforming Corner Calibration Mechanics',
      classification: 'analytical',
    },
    {
      id: 'cavity-min-r',
      name: 'Tightest Corner Achievable at Rated Pump Pressure',
      formula: 'r_min = (10 · t · σ_f / P_pump) − t/2',
      substitution: `P_pump=${pumpMaxBar.toFixed(0)} bar (${pumpMPa.toFixed(1)} MPa)`,
      resultDisplay: `R_min = ${fmtL(achievableMinRadiusMm, 1)}`,
      standard: 'Inverted Corner Calibration Relation',
      classification: 'analytical',
    },
    {
      id: 'cavity-clamp-ton',
      name: 'Die Separating Force & 1.25× Clamping Requirement',
      formula: 'F_clamp = 1.25 · P_MPa · (W · L) / 9806.65',
      substitution: `1.25 × ${cornerPressureMPa.toFixed(2)} MPa × ${(cavityAreaMm2 / 100).toFixed(1)} cm²`,
      resultDisplay: `${recommendedClampTonnes.toFixed(1)} t (${recommendedM12BoltCount}× M12 10.9 bolts)`,
      standard: 'Hydrostatic Die Closure Equilibrium',
      classification: 'analytical',
    },
  ];

  return {
    material,
    pump: { ...basePump, maxBar: pumpMaxBar },
    cornerPressureBar: Number(cornerPressureBar.toFixed(1)),
    cornerPressurePsi: Math.round(cornerPressureBar * BAR_TO_PSI),
    achievableMinRadiusMm: Number(achievableMinRadiusMm.toFixed(1)),
    pumpMeetsRadius,
    cavityAreaCm2: Number((cavityAreaMm2 / 100).toFixed(1)),
    separatingForceTonnes: Number(separatingForceTonnes.toFixed(1)),
    recommendedClampTonnes: Number(recommendedClampTonnes.toFixed(1)),
    clampFitsPress,
    recommendedM12BoltCount,
    warnings,
    equations,
  };
}

// ============================================================================
// CAM DXF EXPORTER (FOR FLAT EXHAUST CONE / PILLOW BLANKS)
// ============================================================================

export function buildHydroformingBlankDxf(
  mode: HydroformingMode,
  coneInput: ExhaustConeHydroInput,
  coneRes: ExhaustConeHydroResult,
  pillowInput: PillowDomeHydroInput
): string {
  const header =
    `0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n` +
    `0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLAYER\n70\n2\n` +
    `0\nLAYER\n2\nCUT_OUTER\n70\n0\n62\n7\n6\nCONTINUOUS\n` +
    `0\nLAYER\n2\nTEXT_NOTES\n70\n0\n62\n8\n6\nCONTINUOUS\n` +
    `0\nENDTAB\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n`;

  let entities = '';
  const poly = (pts: Pt2D[]) => {
    let s = `0\nPOLYLINE\n8\nCUT_OUTER\n66\n1\n70\n1\n`;
    for (const p of pts) {
      s += `0\nVERTEX\n8\nCUT_OUTER\n10\n${p.x.toFixed(3)}\n20\n${p.y.toFixed(3)}\n30\n0.0\n`;
    }
    s += `0\nSEQEND\n`;
    return s;
  };

  if (mode === 'exhaust-cone') {
    entities += poly(coneRes.flatBlankPts);
    entities += `0\nTEXT\n8\nTEXT_NOTES\n10\n0\n20\n-110\n30\n0\n40\n5\n1\nCUT 2X IDENTICAL BLANKS · OD ${coneInput.smallDiaMm}->${coneInput.largeDiaMm}MM · FORM ${coneRes.fullFormBar} BAR\n`;
  } else {
    // Export pillow blank perimeter
    const W = pillowInput.spanWidthMm;
    const L = pillowInput.shapeType === 'oval-blister' ? pillowInput.spanLengthMm : W;
    if (pillowInput.shapeType === 'circular-dome') {
      entities += `0\nCIRCLE\n8\nCUT_OUTER\n10\n0\n20\n0\n30\n0\n40\n${(W / 2).toFixed(3)}\n`;
    } else if (pillowInput.shapeType === 'oval-blister') {
      const pts: Pt2D[] = [];
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        pts.push({ x: (L / 2) * Math.cos(a), y: (W / 2) * Math.sin(a) });
      }
      entities += poly(pts);
    } else if (pillowInput.shapeType === 'star-pillow') {
      const pts: Pt2D[] = [];
      const R = W / 2;
      const r = R * 0.42;
      for (let k = 0; k < 10; k++) {
        const a = Math.PI / 2 + (k * Math.PI) / 5;
        const rad = k % 2 === 0 ? R : r;
        pts.push({ x: rad * Math.cos(a), y: rad * Math.sin(a) });
      }
      entities += poly(pts);
    } else {
      entities += poly([
        { x: -W / 2, y: -W / 2 },
        { x: W / 2, y: -W / 2 },
        { x: W / 2, y: W / 2 },
        { x: -W / 2, y: W / 2 },
      ]);
    }
  }

  return `${header}${entities}0\nENDSEC\n0\nEOF\n`;
}

// ============================================================================
// PRINTABLE SHOP SHEET (HTML)
// ============================================================================

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildHydroformingShopSheetHtml(
  mode: HydroformingMode,
  coneInput: ExhaustConeHydroInput,
  coneRes: ExhaustConeHydroResult,
  pillowInput: PillowDomeHydroInput,
  pillowRes: PillowDomeHydroResult,
  cavityInput: CavityDieHydroInput,
  cavityRes: CavityDieHydroResult,
  unit: UnitSystem
): string {
  const fmtL = (mm: number, dec = 1) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 2)} in` : `${mm.toFixed(dec)} mm`;

  const body =
    mode === 'exhaust-cone'
      ? `
        <h1>FormMetal — DIY Hydroforming Exhaust Cone &amp; Tube Blank Sheet</h1>
        <p class="meta">Target Ø${esc(fmtL(coneInput.smallDiaMm))} → Ø${esc(fmtL(coneInput.largeDiaMm))} × L=${esc(fmtL(coneInput.centerlineLengthMm))} (Sweep ${coneInput.sweepAngleDeg}°) · ${esc(coneRes.material.name)} (${esc(fmtL(coneInput.thicknessMm, 2))}) · Pump: ${esc(coneRes.pump.name)}</p>
        <div class="grid">
          <div class="kpi"><div class="lbl">Flat Blank Widths (Cut 2×)</div><div class="val">${esc(fmtL(coneRes.smallBlankTotalWidthMm))} → ${esc(fmtL(coneRes.largeBlankTotalWidthMm))}</div></div>
          <div class="kpi"><div class="lbl">Yield / Full Form Pressure</div><div class="val">${coneRes.yieldStartBar} / ${coneRes.fullFormBar} bar</div></div>
          <div class="kpi"><div class="lbl">Weld Burst Limit (Max)</div><div class="val">${coneRes.burstLimitBar} bar (${coneRes.burstLimitPsi} psi)</div></div>
          <div class="kpi"><div class="lbl">Water Fill / Mass</div><div class="val">${coneRes.internalVolumeMl} mL · ${coneRes.finishedMassGrams} g</div></div>
        </div>
        <p><strong>Verdict:</strong> ${esc(coneRes.verdictLabel)}</p>
      `
      : mode === 'pillow-dome'
        ? `
        <h1>FormMetal — DIY Pillow &amp; Dome Hydroforming Sheet</h1>
        <p class="meta">Shape: ${esc(pillowInput.shapeType)} (${esc(fmtL(pillowInput.spanWidthMm))} × ${esc(fmtL(pillowInput.spanLengthMm))}) · Crown h=${esc(fmtL(pillowInput.crownHeightMm))} · ${esc(pillowRes.material.name)} (${esc(fmtL(pillowInput.thicknessMm, 2))})</p>
        <div class="grid">
          <div class="kpi"><div class="lbl">Forming Pressure</div><div class="val">${pillowRes.formPressureBar} bar (${pillowRes.formPressurePsi} psi)</div></div>
          <div class="kpi"><div class="lbl">Apex Wall Thickness</div><div class="val">${esc(fmtL(pillowRes.apexThicknessMm, 2))} (−${pillowRes.wallThinningPct}%)</div></div>
          <div class="kpi"><div class="lbl">Equibiaxial Stretch</div><div class="val">${pillowRes.apexStretchStrainPct}% (Limit ${pillowRes.material.elongationPct}%)</div></div>
          <div class="kpi"><div class="lbl">Backing Clamp Load</div><div class="val">${pillowRes.backingClampForceTonnes} t</div></div>
        </div>
      `
        : `
        <h1>FormMetal — Female Die-Cavity Corner Calibration Sheet</h1>
        <p class="meta">Cavity ${esc(fmtL(cavityInput.cavityWidthMm))} × ${esc(fmtL(cavityInput.cavityLengthMm))} · Target R${esc(fmtL(cavityInput.targetCornerRadiusMm))} · ${esc(cavityRes.material.name)} (${esc(fmtL(cavityInput.thicknessMm, 2))})</p>
        <div class="grid">
          <div class="kpi"><div class="lbl">Corner Calibration Pressure</div><div class="val">${cavityRes.cornerPressureBar} bar (${cavityRes.cornerPressurePsi} psi)</div></div>
          <div class="kpi"><div class="lbl">Min Corner at ${cavityRes.pump.maxBar} bar</div><div class="val">R${esc(fmtL(cavityRes.achievableMinRadiusMm))}</div></div>
          <div class="kpi"><div class="lbl">Required Clamp (1.25×)</div><div class="val">${cavityRes.recommendedClampTonnes} t</div></div>
          <div class="kpi"><div class="lbl">Bolted Ring Option</div><div class="val">${cavityRes.recommendedM12BoltCount}× M12 10.9</div></div>
        </div>
      `;

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8" />
<title>FormMetal Hydroforming Setup Sheet</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; margin: 24px; font-size: 12px; }
  h1 { font-size: 17px; margin: 0 0 4px 0; }
  .meta { color: #475569; margin-bottom: 14px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px; }
  .kpi { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; }
  .kpi .lbl { font-size: 10px; color: #64748b; text-transform: uppercase; }
  .kpi .val { font-size: 14px; font-weight: 700; font-family: monospace; margin-top: 2px; }
  .safety { border: 1px solid #fecaca; background: #fef2f2; color: #991b1b; padding: 10px 12px; border-radius: 6px; margin-top: 14px; }
</style></head><body>
  ${body}
  <div class="safety"><strong>MANDATORY HYDROFORMING SAFETY:</strong> Use incompressible liquid ONLY (water or hydraulic oil). Fill completely and bleed 100% of trapped air out of the highest point BEFORE pressurising. NEVER hydroform with compressed air or gas. Wear eye protection and keep hands clear of potential pinhole water jets.</div>
</body></html>`;
}
