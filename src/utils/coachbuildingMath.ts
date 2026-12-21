import { UnitSystem } from '../types/engineering';
import { VerifiedEquationItem } from './equationsCatalog';

export type CoachbuildingMode = 'compound-curve' | 'edge-seams' | 'punching-dies';

export type CoachMaterialId =
  | 'body-steel-cr4'
  | 'mild-steel-cr1'
  | 'alu-1050-h14'
  | 'alu-3003-h14'
  | 'alu-5052-h32'
  | 'alu-5251-h22'
  | 'alu-6061-t6'
  | 'stainless-304';

export interface CoachMaterialSpec {
  id: CoachMaterialId;
  name: string;
  shortName: string;
  family: 'steel' | 'aluminum' | 'stainless';
  utsMPa: number;
  yieldMPa: number;
  elongationPct: number; // Standard A50 elongation %
  kFactor: number;
  minBendRadiusMult: number; // Minimum inside bend radius / t
  closedHemSafe: boolean;
  densityKgM3: number;
  shopNote: string;
}

export const COACH_MATERIALS: Record<CoachMaterialId, CoachMaterialSpec> = {
  'body-steel-cr4': {
    id: 'body-steel-cr4',
    name: 'Auto Body Steel (CR4 / DC04 / 1008 AKDQ)',
    shortName: 'CR4 / 1008 Steel',
    family: 'steel',
    utsMPa: 310,
    yieldMPa: 180,
    elongationPct: 38,
    kFactor: 0.40,
    minBendRadiusMult: 0.5,
    closedHemSafe: true,
    densityKgM3: 7850,
    shopNote:
      'Gold standard for automotive wings, bonnets & floor pans. Wheels smoothly, accepts tight closed hems & wired edges without cracking.',
  },
  'mild-steel-cr1': {
    id: 'mild-steel-cr1',
    name: 'Cold-Rolled Mild Steel (CR1 / DC01 / 1018)',
    shortName: 'CR1 Mild Steel',
    family: 'steel',
    utsMPa: 380,
    yieldMPa: 240,
    elongationPct: 28,
    kFactor: 0.42,
    minBendRadiusMult: 0.8,
    closedHemSafe: true,
    densityKgM3: 7850,
    shopNote:
      'Stiffer than CR4; good for shrouds, lock-seamed ducts & mild crowns. Needs slightly higher wheel pressure and extra planishing.',
  },
  'alu-1050-h14': {
    id: 'alu-1050-h14',
    name: '1050A-H14 / 1100-O Pure Coachbuilding Aluminium',
    shortName: '1050A / 1100 Alu',
    family: 'aluminum',
    utsMPa: 105,
    yieldMPa: 85,
    elongationPct: 25,
    kFactor: 0.38,
    minBendRadiusMult: 0.5,
    closedHemSafe: true,
    densityKgM3: 2705,
    shopNote:
      'Classic British hand-formed race body alloy (vintage Jaguar/Aston/Lotus). Very soft on the wheel — use light pressure to avoid sudden over-stretching.',
  },
  'alu-3003-h14': {
    id: 'alu-3003-h14',
    name: '3003-H14 / 3103-H14 Coachbuilding Aluminium',
    shortName: '3003-H14 Alu',
    family: 'aluminum',
    utsMPa: 150,
    yieldMPa: 130,
    elongationPct: 16,
    kFactor: 0.40,
    minBendRadiusMult: 0.8,
    closedHemSafe: true,
    densityKgM3: 2730,
    shopNote:
      'Top all-round motorsport coachbuilding alloy. Holds shape better than 1050A, welds cleanly, and forms deep crowns after annealing.',
  },
  'alu-5052-h32': {
    id: 'alu-5052-h32',
    name: '5052-H32 Marine / Motorsport Sheet Aluminium',
    shortName: '5052-H32 Alu',
    family: 'aluminum',
    utsMPa: 228,
    yieldMPa: 193,
    elongationPct: 12,
    kFactor: 0.42,
    minBendRadiusMult: 1.0,
    closedHemSafe: false,
    densityKgM3: 2680,
    shopNote:
      'Higher fatigue strength for bonnets, shrouds & tanks. Work-hardens faster on the wheel; use open/teardrop hem (R ≥ 1.0t) rather than coined closed hem.',
  },
  'alu-5251-h22': {
    id: 'alu-5251-h22',
    name: '5251-H22 (NS4) UK Motorsport Aluminium',
    shortName: '5251-H22 (NS4)',
    family: 'aluminum',
    utsMPa: 210,
    yieldMPa: 165,
    elongationPct: 14,
    kFactor: 0.42,
    minBendRadiusMult: 1.0,
    closedHemSafe: false,
    densityKgM3: 2690,
    shopNote:
      'Common UK equivalent to 5052 for rally sump guards, radiator shrouds & alloy panels. Prefers open or wired edges over coined closed hems.',
  },
  'alu-6061-t6': {
    id: 'alu-6061-t6',
    name: '6061-T6 Structural Aluminium (Avoid Heavy Wheeling)',
    shortName: '6061-T6 Alu',
    family: 'aluminum',
    utsMPa: 310,
    yieldMPa: 276,
    elongationPct: 10,
    kFactor: 0.44,
    minBendRadiusMult: 2.0,
    closedHemSafe: false,
    densityKgM3: 2700,
    shopNote:
      'Cracks on closed hems and tight crowns in T6 temper. Must be annealed to O-temper before compound shaping or wired edging (loses T6 yield strength).',
  },
  'stainless-304': {
    id: 'stainless-304',
    name: '304 Annealed Stainless Steel (Heat Shields / Trim)',
    shortName: '304 Stainless',
    family: 'stainless',
    utsMPa: 580,
    yieldMPa: 290,
    elongationPct: 40,
    kFactor: 0.45,
    minBendRadiusMult: 1.2,
    closedHemSafe: false,
    densityKgM3: 8000,
    shopNote:
      'Work-hardens rapidly under the English wheel and requires ~2× mild-steel tonnage for hemming. Use open/teardrop hem or wired edge.',
  },
};

// ============================================================================
// PART 1: COMPOUND-CURVE SHAPING (ENGLISH WHEEL & PLANISHING HAMMER)
// ============================================================================

export interface AnvilWheelSpec {
  id: string;
  label: string;
  crownRadiusMm: number; // Infinity for flat
  imperialLabel: string;
  useCase: string;
}

export const STANDARD_ENGLISH_WHEEL_ANVILS: AnvilWheelSpec[] = [
  {
    id: 'anvil-2in',
    label: 'R51 mm (2.0" High Crown)',
    crownRadiusMm: 50.8,
    imperialLabel: '2.0" R',
    useCase: 'Tight motorcycle tanks, headlight buckets & sharp blisters',
  },
  {
    id: 'anvil-2.38in',
    label: 'R60 mm (2-3/8" High Crown)',
    crownRadiusMm: 60.3,
    imperialLabel: '2-3/8" R',
    useCase: 'Deep wheel-arch crowns & tight nose cones',
  },
  {
    id: 'anvil-3.25in',
    label: 'R83 mm (3-1/4" Medium-High)',
    crownRadiusMm: 82.6,
    imperialLabel: '3-1/4" R',
    useCase: 'General wing/fender raising & medium compound domes',
  },
  {
    id: 'anvil-5in',
    label: 'R127 mm (5.0" Medium Crown)',
    crownRadiusMm: 127.0,
    imperialLabel: '5.0" R',
    useCase: 'Versatile all-rounder for fenders, door skins & smoothing',
  },
  {
    id: 'anvil-8.5in',
    label: 'R216 mm (8-1/2" Low-Med)',
    crownRadiusMm: 215.9,
    imperialLabel: '8-1/2" R',
    useCase: 'Low-crown bonnets, boot lids & planishing medium panels',
  },
  {
    id: 'anvil-12in',
    label: 'R305 mm (12" Low Crown)',
    crownRadiusMm: 304.8,
    imperialLabel: '12.0" R',
    useCase: 'Roof skins, large bonnets & final finishing passes',
  },
  {
    id: 'anvil-24in',
    label: 'R610 mm (24" Very Low)',
    crownRadiusMm: 609.6,
    imperialLabel: '24.0" R',
    useCase: 'Subtle door skins & wide flat-ish planishing',
  },
  {
    id: 'anvil-flat',
    label: 'Flat Anvil (∞ Radius)',
    crownRadiusMm: Number.POSITIVE_INFINITY,
    imperialLabel: 'Flat',
    useCase: 'Single-curvature sweeps, weld-seam planishing & flattening',
  },
];

export interface CompoundCurveInput {
  materialId: CoachMaterialId;
  thicknessMm: number;
  panelLengthMm: number; // Chord length along X
  panelWidthMm: number; // Chord width along Y
  crownXMm: number; // Signed sagitta along X (+ dome, - saddle/concave)
  crownYMm: number; // Signed sagitta along Y (+ dome, - saddle/concave)
  trimAllowanceMm: number; // Per-side edge trim allowance for wheeling
  stationSpacingMm: number; // Station buck rib pitch
}

export interface CompoundCurvePreset {
  id: string;
  label: string;
  summary: string;
  patch: Partial<CompoundCurveInput>;
}

export const COMPOUND_CURVE_PRESETS: CompoundCurvePreset[] = [
  {
    id: 'escort-bonnet-crown',
    label: 'Alloy Bonnet Skin (Low Synclastic)',
    summary: 'Gentle double-crown bonnet skin in 1.2 mm 3003-H14 aluminium.',
    patch: {
      materialId: 'alu-3003-h14',
      thicknessMm: 1.2,
      panelLengthMm: 1100,
      panelWidthMm: 900,
      crownXMm: 22,
      crownYMm: 30,
      trimAllowanceMm: 30,
      stationSpacingMm: 150,
    },
  },
  {
    id: 'front-wing-crown',
    label: 'Front Wing / Fender Blister (Medium Dome)',
    summary: 'Classic compound-curved front wing top in 1.0 mm CR4 body steel.',
    patch: {
      materialId: 'body-steel-cr4',
      thicknessMm: 1.0,
      panelLengthMm: 680,
      panelWidthMm: 340,
      crownXMm: 45,
      crownYMm: 38,
      trimAllowanceMm: 25,
      stationSpacingMm: 100,
    },
  },
  {
    id: 'nose-cone-dome',
    label: 'High-Crown Nose Cone / Tank Top',
    summary: 'Deep synclastic dome in 1.2 mm 1050A aluminium requiring pre-stretching on shotbag before wheeling.',
    patch: {
      materialId: 'alu-1050-h14',
      thicknessMm: 1.2,
      panelLengthMm: 420,
      panelWidthMm: 360,
      crownXMm: 62,
      crownYMm: 58,
      trimAllowanceMm: 25,
      stationSpacingMm: 60,
    },
  },
  {
    id: 'cowl-saddle-flare',
    label: 'Wing-to-Cowl / Arch Flare (Anticlastic Saddle)',
    summary: 'Reverse-compound saddle panel (+X curve, -Y curve) requiring edge stretching & throat shrinking.',
    patch: {
      materialId: 'body-steel-cr4',
      thicknessMm: 1.0,
      panelLengthMm: 480,
      panelWidthMm: 260,
      crownXMm: 32,
      crownYMm: -18,
      trimAllowanceMm: 25,
      stationSpacingMm: 80,
    },
  },
];

export interface BuckStationPoint {
  stationIndex: number;
  offsetMm: number; // Distance from center (-C/2 to +C/2)
  fromEdgeMm: number; // Distance from left/front edge (0 to C)
  heightMm: number; // Signed Z height above chord plane
}

export interface CompoundCurveResult {
  material: CoachMaterialSpec;
  surfaceType: 'synclastic-dome' | 'anticlastic-saddle' | 'developable-cylinder' | 'flat';
  surfaceLabel: string;
  radiusXMm: number | null; // null = infinite (flat)
  radiusYMm: number | null;
  kappaX: number; // 1/mm
  kappaY: number; // 1/mm
  gaussianCurvatureK: number; // 1/mm^2
  tightestRadiusMm: number | null;

  // Exact Arcs & Surface Integration
  arcLengthXMm: number;
  arcLengthYMm: number;
  arcStretchXPct: number;
  arcStretchYPct: number;
  projectedAreaCm2: number;
  trueSurfaceAreaCm2: number;
  areaExpansionPct: number;
  avgFinalThicknessMm: number;
  thinningPct: number;
  blankLengthMm: number;
  blankWidthMm: number;
  blankMassKg: number;

  // Anvil Selection & Shaping Strategy
  shapingAnvil: AnvilWheelSpec;
  planishingAnvil: AnvilWheelSpec;
  wheelTrackingOrder: string;
  stretchShrinkMap: {
    centerAction: 'Stretch' | 'Shrink' | 'Neutral';
    perimeterAction: 'Shrink' | 'Stretch' | 'Neutral';
    guidance: string;
  };
  needsPreShotbag: boolean;
  needsIntermediateAnneal: boolean;

  // Station Buck Ordinates (X & Y profiles)
  xStations: BuckStationPoint[];
  yStations: BuckStationPoint[];

  warnings: string[];
  equations: VerifiedEquationItem[];
}

export function createDefaultCompoundCurveInput(): CompoundCurveInput {
  const p = COMPOUND_CURVE_PRESETS[1].patch;
  return {
    materialId: p.materialId ?? 'body-steel-cr4',
    thicknessMm: p.thicknessMm ?? 1.0,
    panelLengthMm: p.panelLengthMm ?? 680,
    panelWidthMm: p.panelWidthMm ?? 340,
    crownXMm: p.crownXMm ?? 45,
    crownYMm: p.crownYMm ?? 38,
    trimAllowanceMm: p.trimAllowanceMm ?? 25,
    stationSpacingMm: p.stationSpacingMm ?? 100,
  };
}

function solveCircularArc(chordMm: number, signedCrownMm: number) {
  const C = Math.max(10, chordMm);
  const absH = Math.abs(signedCrownMm);
  // Cap crown at C/2 (full semicircle) for single-valued z(u) loft
  const clampedH = Math.min(absH, C * 0.495);
  if (clampedH < 0.05) {
    return {
      radiusMm: null as number | null,
      signedRadius: null as number | null,
      kappa: 0,
      arcLengthMm: C,
      halfAngleRad: 0,
      clampedCrownMm: 0,
    };
  }
  const sign = signedCrownMm >= 0 ? 1 : -1;
  const R = (C * C) / (8 * clampedH) + clampedH / 2;
  const halfAngleRad = 2 * Math.atan((2 * clampedH) / C);
  const arcLengthMm = 2 * R * halfAngleRad;
  return {
    radiusMm: R,
    signedRadius: sign * R,
    kappa: sign / R,
    arcLengthMm,
    halfAngleRad,
    clampedCrownMm: sign * clampedH,
  };
}

function buildStations(
  chordMm: number,
  radiusMm: number | null,
  signedCrownMm: number,
  spacingMm: number
): BuckStationPoint[] {
  const C = Math.max(10, chordMm);
  const step = Math.max(15, Math.min(C / 2, spacingMm));
  const halfC = C * 0.5;
  const count = Math.max(2, Math.round(C / step));
  const actualStep = C / count;
  const absH = Math.abs(signedCrownMm);
  const sign = signedCrownMm >= 0 ? 1 : -1;

  const pts: BuckStationPoint[] = [];
  for (let i = 0; i <= count; i++) {
    const fromEdge = i * actualStep;
    const u = fromEdge - halfC;
    let z = 0;
    if (radiusMm !== null && absH >= 0.05) {
      const under = Math.max(0, radiusMm * radiusMm - u * u);
      z = sign * (Math.sqrt(under) - (radiusMm - absH));
    }
    pts.push({
      stationIndex: i,
      offsetMm: Number(u.toFixed(1)),
      fromEdgeMm: Number(fromEdge.toFixed(1)),
      heightMm: Number(z.toFixed(2)),
    });
  }
  return pts;
}

export function calculateCompoundCurve(
  input: CompoundCurveInput,
  unit: UnitSystem = 'mm'
): CompoundCurveResult {
  const material = COACH_MATERIALS[input.materialId];
  const t = Math.max(0.4, Math.min(6.0, input.thicknessMm));
  const L = Math.max(40, input.panelLengthMm);
  const W = Math.max(40, input.panelWidthMm);
  const trim = Math.max(0, input.trimAllowanceMm);
  const spacing = Math.max(15, input.stationSpacingMm);

  const arcX = solveCircularArc(L, input.crownXMm);
  const arcY = solveCircularArc(W, input.crownYMm);

  const K = arcX.kappa * arcY.kappa;
  let surfaceType: CompoundCurveResult['surfaceType'];
  let surfaceLabel: string;
  if (Math.abs(arcX.kappa) < 1e-8 && Math.abs(arcY.kappa) < 1e-8) {
    surfaceType = 'flat';
    surfaceLabel = 'Flat Sheet (Zero Curvature)';
  } else if (Math.abs(K) < 1e-11) {
    surfaceType = 'developable-cylinder';
    surfaceLabel = 'Single-Curvature Developable Sweep (K = 0)';
  } else if (K > 0) {
    surfaceType = 'synclastic-dome';
    surfaceLabel = 'Synclastic Compound Dome (K > 0)';
  } else {
    surfaceType = 'anticlastic-saddle';
    surfaceLabel = 'Anticlastic Reverse Saddle (K < 0)';
  }

  // Exact 2D surface area quadrature: A = ∬ sqrt(1 + (dz/dx)^2 + (dz/dy)^2) dx dy
  const N = 40;
  const dx = L / N;
  const dy = W / N;
  let areaMm2 = 0;
  for (let i = 0; i < N; i++) {
    const x = -L * 0.5 + (i + 0.5) * dx;
    const dzdx =
      arcX.radiusMm !== null
        ? (-Math.sign(arcX.clampedCrownMm) * x) /
          Math.sqrt(Math.max(1e-6, arcX.radiusMm * arcX.radiusMm - x * x))
        : 0;
    const dzdx2 = dzdx * dzdx;
    for (let j = 0; j < N; j++) {
      const y = -W * 0.5 + (j + 0.5) * dy;
      const dzdy =
        arcY.radiusMm !== null
          ? (-Math.sign(arcY.clampedCrownMm) * y) /
            Math.sqrt(Math.max(1e-6, arcY.radiusMm * arcY.radiusMm - y * y))
          : 0;
      areaMm2 += Math.sqrt(1 + dzdx2 + dzdy * dzdy) * dx * dy;
    }
  }

  const projectedAreaMm2 = L * W;
  const areaRatio = Math.max(1, areaMm2 / projectedAreaMm2);
  const areaExpansionPct = (areaRatio - 1) * 100;
  const avgFinalThicknessMm = t / areaRatio;
  const thinningPct = (1 - 1 / areaRatio) * 100;

  const arcStretchXPct = ((arcX.arcLengthMm - L) / L) * 100;
  const arcStretchYPct = ((arcY.arcLengthMm - W) / W) * 100;

  const blankLengthMm = arcX.arcLengthMm + 2 * trim;
  const blankWidthMm = arcY.arcLengthMm + 2 * trim;
  const blankMassKg =
    (blankLengthMm * blankWidthMm * t * 1e-9) * material.densityKgM3;

  // Tightest target radius
  const finiteRadii = [arcX.radiusMm, arcY.radiusMm].filter(
    (r): r is number => r !== null
  );
  const tightestRadiusMm = finiteRadii.length > 0 ? Math.min(...finiteRadii) : null;

  // Anvil Selection Logic (Geometric Contact-Patch Rule)
  // Shaping anvil: largest standard anvil with crownRadius <= 0.45 * R_min (tight enough to raise crown cleanly)
  // Planishing anvil: largest standard anvil with crownRadius <= 0.80 * R_min (broad patch to erase tracking marks)
  const flatAnvil = STANDARD_ENGLISH_WHEEL_ANVILS[STANDARD_ENGLISH_WHEEL_ANVILS.length - 1];
  const crownedAnvils = STANDARD_ENGLISH_WHEEL_ANVILS.slice(0, -1);

  const pickAnvil = (targetMaxR: number): AnvilWheelSpec => {
    const candidates = crownedAnvils.filter((a) => a.crownRadiusMm <= targetMaxR);
    if (candidates.length > 0) {
      return candidates[candidates.length - 1];
    }
    return crownedAnvils[0]; // Tightest 2" crown anvil
  };

  let shapingAnvil = flatAnvil;
  let planishingAnvil = flatAnvil;
  if (surfaceType === 'developable-cylinder' || surfaceType === 'flat') {
    shapingAnvil = flatAnvil;
    planishingAnvil = flatAnvil;
  } else if (tightestRadiusMm !== null) {
    shapingAnvil = pickAnvil(tightestRadiusMm * 0.48);
    planishingAnvil = pickAnvil(tightestRadiusMm * 0.82);
    // Ensure planishing anvil is at least as broad as shaping anvil
    if (planishingAnvil.crownRadiusMm < shapingAnvil.crownRadiusMm) {
      planishingAnvil = shapingAnvil;
    }
  }

  const wheelTrackingOrder =
    surfaceType === 'flat'
      ? 'No shaping passes required — flat sheet.'
      : surfaceType === 'developable-cylinder'
        ? 'Roll on a 3-roll slip roll (or wheel with flat anvil) purely along the curved axis; zero stretch needed.'
        : arcX.radiusMm !== null &&
            (arcY.radiusMm === null || arcX.radiusMm <= arcY.radiusMm)
          ? 'Track lengthwise (along X, tighter curve) first at 10–15 mm pitch, then cross-wheel across Y and finish with 45° diagonal planishing passes.'
          : 'Track widthwise (along Y, tighter curve) first at 10–15 mm pitch, then cross-wheel along X and finish with 45° diagonal planishing passes.';

  const stretchShrinkMap: CompoundCurveResult['stretchShrinkMap'] =
    surfaceType === 'synclastic-dome'
      ? {
          centerAction: 'Stretch',
          perimeterAction: 'Shrink',
          guidance:
            'Dome (positive Gaussian curvature): Stretch the center zone on the English wheel (or shotbag) and/or shrink the outer perimeter flange with a tucking fork or mechanical shrinker so the edges pull inward smoothly.',
        }
      : surfaceType === 'anticlastic-saddle'
        ? {
            centerAction: 'Shrink',
            perimeterAction: 'Stretch',
            guidance:
              'Saddle / Reverse Curve (negative Gaussian curvature): Stretch along the curved outer edges (or throat edge) and lightly shrink the center waist — avoid wheeling straight across the center or the panel will dome the wrong way.',
          }
        : {
            centerAction: 'Neutral',
            perimeterAction: 'Neutral',
            guidance:
              'Zero Gaussian curvature (K = 0): No in-plane stretching or shrinking is geometrically required. Form cleanly on a slip roll or low-pressure flat anvil.',
          };

  const needsPreShotbag =
    surfaceType === 'synclastic-dome' &&
    (areaExpansionPct >= 2.2 || (tightestRadiusMm !== null && tightestRadiusMm < 260));

  const needsIntermediateAnneal =
    (material.family === 'aluminum' && areaExpansionPct >= 3.0) ||
    (material.id === 'alu-6061-t6' && areaExpansionPct >= 0.6) ||
    (material.family === 'stainless' && areaExpansionPct >= 2.5);

  const xStations = buildStations(L, arcX.radiusMm, arcX.clampedCrownMm, spacing);
  const yStations = buildStations(W, arcY.radiusMm, arcY.clampedCrownMm, spacing);

  const warnings: string[] = [];
  if (material.id === 'alu-6061-t6' && surfaceType !== 'flat') {
    warnings.push(
      'TEMPER WARNING: 6061-T6 has low elongation (10%) and high springback — it resists English wheeling and will crack on tight crowns. Anneal to 6061-O (415 °C) or switch to 3003-H14 / 1050A-H14.'
    );
  }
  if (Math.abs(input.crownXMm) > L * 0.495 || Math.abs(input.crownYMm) > W * 0.495) {
    warnings.push(
      'GEOMETRY CLAMP: Crown height exceeded half the chord length (semicircle limit) and was clamped to 0.495 × chord.'
    );
  }
  if (thinningPct > 8.0) {
    warnings.push(
      `EXCESSIVE STRETCH THINNING (${thinningPct.toFixed(1)}%): Pure center-stretching alone will thin ${t.toFixed(2)} mm sheet down to ~${avgFinalThicknessMm.toFixed(2)} mm. Split the panel into two welded sections or combine edge-shrinking with center-stretching.`
    );
  } else if (needsPreShotbag) {
    warnings.push(
      `DEEP COMPOUND CROWN (${areaExpansionPct.toFixed(2)}% area stretch): Rough-in 70% of the shape with a bossing mallet on a leather shotbag (or shrinking stump) before moving to the English wheel for planishing.`
    );
  }
  if (tightestRadiusMm !== null && tightestRadiusMm < 95 && surfaceType !== 'developable-cylinder') {
    warnings.push(
      `TIGHT RADIUS ALERT (Rmin = ${tightestRadiusMm.toFixed(0)} mm): Tighter than standard medium English wheel anvils; use the 2" (R51 mm) crown anvil or a pneumatic planishing hammer with high-crown dies.`
    );
  }

  const fmtL = (mm: number, dec = 1) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 2)} in` : `${mm.toFixed(dec)} mm`;

  const equations: VerifiedEquationItem[] = [
    {
      id: 'cc-radius',
      name: 'Exact Principal Crown Radii (Chord–Sagitta)',
      formula: 'R = C² / (8·|h|) + |h| / 2',
      substitution: `Rx: ${L.toFixed(0)}²/(8·${Math.abs(arcX.clampedCrownMm).toFixed(1)}) + ${(Math.abs(arcX.clampedCrownMm) / 2).toFixed(1)}  ;  Ry: ${W.toFixed(0)}²/(8·${Math.abs(arcY.clampedCrownMm).toFixed(1)}) + ${(Math.abs(arcY.clampedCrownMm) / 2).toFixed(1)}`,
      resultDisplay: `Rx = ${arcX.radiusMm ? fmtL(arcX.radiusMm, 0) : '∞'} · Ry = ${arcY.radiusMm ? fmtL(arcY.radiusMm, 0) : '∞'}`,
      standard: 'Exact Euclidean Circle Geometry',
      classification: 'analytical',
    },
    {
      id: 'cc-gaussian',
      name: 'Gaussian Curvature Classification (Theorema Egregium)',
      formula: 'K = κx · κy = (sgn(hx)/Rx) · (sgn(hy)/Ry)',
      substitution: `(${arcX.kappa.toExponential(2)}) × (${arcY.kappa.toExponential(2)})`,
      resultDisplay: `K = ${K.toExponential(2)} mm⁻² (${surfaceType.replace('-', ' ')})`,
      standard: 'Differential Geometry · Gauss Theorema Egregium',
      classification: 'analytical',
    },
    {
      id: 'cc-arc',
      name: 'True Centerline Arc Lengths',
      formula: 'θ = 2·arctan(2·|h| / C)  ;  S = 2·R·θ',
      substitution: `Sx = ${arcX.arcLengthMm.toFixed(1)} mm (+${arcStretchXPct.toFixed(2)}%)  ;  Sy = ${arcY.arcLengthMm.toFixed(1)} mm (+${arcStretchYPct.toFixed(2)}%)`,
      resultDisplay: `Blank w/ trim: ${fmtL(blankLengthMm, 1)} × ${fmtL(blankWidthMm, 1)}`,
      standard: 'Exact Circular Arc Integration',
      classification: 'analytical',
    },
    {
      id: 'cc-area-thinning',
      name: '2D Surface Area Expansion & Volume-Conservation Thinning',
      formula: 'A = ∬ √(1 + zx² + zy²) dx dy  ;  t_final = t · (A_proj / A)',
      substitution: `A_proj = ${(projectedAreaMm2 / 100).toFixed(1)} cm² → A_surf = ${(areaMm2 / 100).toFixed(1)} cm² (λ = ${areaRatio.toFixed(4)})`,
      resultDisplay: `+${areaExpansionPct.toFixed(2)}% area · t ≈ ${avgFinalThicknessMm.toFixed(2)} mm (-${thinningPct.toFixed(2)}%)`,
      standard: 'Plastic Incompressibility (Constancy of Volume)',
      classification: 'analytical',
    },
  ];

  return {
    material,
    surfaceType,
    surfaceLabel,
    radiusXMm: arcX.radiusMm ? Number(arcX.radiusMm.toFixed(1)) : null,
    radiusYMm: arcY.radiusMm ? Number(arcY.radiusMm.toFixed(1)) : null,
    kappaX: arcX.kappa,
    kappaY: arcY.kappa,
    gaussianCurvatureK: K,
    tightestRadiusMm: tightestRadiusMm ? Number(tightestRadiusMm.toFixed(1)) : null,
    arcLengthXMm: Number(arcX.arcLengthMm.toFixed(1)),
    arcLengthYMm: Number(arcY.arcLengthMm.toFixed(1)),
    arcStretchXPct: Number(arcStretchXPct.toFixed(2)),
    arcStretchYPct: Number(arcStretchYPct.toFixed(2)),
    projectedAreaCm2: Number((projectedAreaMm2 / 100).toFixed(1)),
    trueSurfaceAreaCm2: Number((areaMm2 / 100).toFixed(1)),
    areaExpansionPct: Number(areaExpansionPct.toFixed(2)),
    avgFinalThicknessMm: Number(avgFinalThicknessMm.toFixed(3)),
    thinningPct: Number(thinningPct.toFixed(2)),
    blankLengthMm: Number(blankLengthMm.toFixed(1)),
    blankWidthMm: Number(blankWidthMm.toFixed(1)),
    blankMassKg: Number(blankMassKg.toFixed(2)),
    shapingAnvil,
    planishingAnvil,
    wheelTrackingOrder,
    stretchShrinkMap,
    needsPreShotbag,
    needsIntermediateAnneal,
    xStations,
    yStations,
    warnings,
    equations,
  };
}

// ============================================================================
// PART 2: EDGE FINISHING & LOCK SEAMS (HEMS, WIRED EDGES & FOLDED SEAMS)
// ============================================================================

export type EdgeSeamType =
  | 'closed-hem'
  | 'open-hem'
  | 'teardrop-hem'
  | 'wired-edge'
  | 'grooved-lock'
  | 'pittsburgh-lock'
  | 'standing-seam'
  | 'double-corner-seam';

export interface EdgeSeamInput {
  seamType: EdgeSeamType;
  materialId: CoachMaterialId;
  thicknessMm: number;
  edgeLengthMm: number; // Length of edge/seam being formed (for press tonnage & wire length)
  mainWebMm: number; // Nominal finished panel dimension up to the edge/seam line

  // Hem parameters
  hemReturnMm: number; // Folded-back leg length (typically 8–16 mm)
  openHemGapMm: number; // Inside air gap for open hem (typically 1.0–4.0 mm)
  teardropDiaMm: number; // Inside loop diameter for teardrop hem (typically 3.0–6.0 mm)
  teardropAngleDeg: number; // Wrap angle (typically 220–240°)

  // Wired edge parameters
  wireDiaMm: number; // Reinforcement wire diameter (e.g., 3.2, 4.0, 4.8, 6.0 mm)
  wireWrapMode: 'tucked-315' | 'semi-270';

  // Lock seam parameters
  seamWidthMm: number; // Grooved seam width / double-seam fold width (e.g., 8, 10, 12 mm)
  pittsburghPocketMm: number; // Pittsburgh pocket depth P (8, 9.5, 12.7 mm)
  pittsburghLipMm: number; // Closing hammer-over lip (typically 9.5 mm)
  standingHeightMm: number; // Standing seam height H (typically 15–25 mm)
  standingLockFoldMm: number; // Standing seam turn-down lock fold (typically 8–12 mm)
}

export interface EdgeSeamPreset {
  id: string;
  label: string;
  seamType: EdgeSeamType;
  patch: Partial<EdgeSeamInput>;
}

export const EDGE_SEAM_PRESETS: EdgeSeamPreset[] = [
  {
    id: 'hem-closed-cr4',
    label: 'Closed Hem · 1.0 mm CR4 Door Skin',
    seamType: 'closed-hem',
    patch: {
      seamType: 'closed-hem',
      materialId: 'body-steel-cr4',
      thicknessMm: 1.0,
      edgeLengthMm: 900,
      mainWebMm: 200,
      hemReturnMm: 10,
    },
  },
  {
    id: 'hem-open-5052',
    label: 'Open Hem · 1.5 mm 5052 Bonnet Edge',
    seamType: 'open-hem',
    patch: {
      seamType: 'open-hem',
      materialId: 'alu-5052-h32',
      thicknessMm: 1.5,
      edgeLengthMm: 1000,
      mainWebMm: 200,
      hemReturnMm: 12,
      openHemGapMm: 3.0,
    },
  },
  {
    id: 'hem-teardrop-alu',
    label: 'Teardrop Hem · 1.2 mm 5251 Shroud',
    seamType: 'teardrop-hem',
    patch: {
      seamType: 'teardrop-hem',
      materialId: 'alu-5251-h22',
      thicknessMm: 1.2,
      edgeLengthMm: 600,
      mainWebMm: 150,
      hemReturnMm: 12,
      teardropDiaMm: 4.0,
      teardropAngleDeg: 225,
    },
  },
  {
    id: 'wired-wing-edge',
    label: 'Wired Wing Edge · Ø4.8 mm Wire in 1.2 mm Alu',
    seamType: 'wired-edge',
    patch: {
      seamType: 'wired-edge',
      materialId: 'alu-3003-h14',
      thicknessMm: 1.2,
      edgeLengthMm: 850,
      mainWebMm: 180,
      wireDiaMm: 4.8,
      wireWrapMode: 'tucked-315',
    },
  },
  {
    id: 'seam-grooved-duct',
    label: 'Grooved Lock Seam · 10 mm Flat Cylinder',
    seamType: 'grooved-lock',
    patch: {
      seamType: 'grooved-lock',
      materialId: 'mild-steel-cr1',
      thicknessMm: 0.9,
      edgeLengthMm: 500,
      mainWebMm: 250,
      seamWidthMm: 10,
    },
  },
  {
    id: 'seam-pittsburgh-shroud',
    label: 'Pittsburgh Lock · 9.5 mm Radiator Duct',
    seamType: 'pittsburgh-lock',
    patch: {
      seamType: 'pittsburgh-lock',
      materialId: 'alu-3003-h14',
      thicknessMm: 1.0,
      edgeLengthMm: 600,
      mainWebMm: 220,
      pittsburghPocketMm: 9.5,
      pittsburghLipMm: 9.5,
    },
  },
  {
    id: 'seam-standing-bulkhead',
    label: 'Standing Seam · 20 mm Stiffened Bulkhead',
    seamType: 'standing-seam',
    patch: {
      seamType: 'standing-seam',
      materialId: 'alu-5052-h32',
      thicknessMm: 1.0,
      edgeLengthMm: 800,
      mainWebMm: 300,
      standingHeightMm: 20,
      standingLockFoldMm: 10,
    },
  },
  {
    id: 'seam-double-corner',
    label: 'Double Corner Seam · 8 mm Box / Shroud',
    seamType: 'double-corner-seam',
    patch: {
      seamType: 'double-corner-seam',
      materialId: 'mild-steel-cr1',
      thicknessMm: 0.8,
      edgeLengthMm: 400,
      mainWebMm: 180,
      seamWidthMm: 8,
    },
  },
];

export interface EdgeSeamStep {
  step: string;
  title: string;
  detail: string;
}

export interface EdgeSeamResult {
  material: CoachMaterialSpec;
  seamLabel: string;
  category: 'hem' | 'wired-edge' | 'lock-seam';

  // Primary Flat-Pattern Allowance Breakdown
  edgeAllowanceSideAMm: number; // Added beyond nominal web edge on Side A (or sole edge for hems/wired)
  edgeAllowanceSideBMm: number | null; // Added on mating Side B (for 2-piece lock seams)
  totalCombinedAllowanceMm: number;
  totalFlatBlankSideAMm: number;
  totalFlatBlankSideBMm: number | null;
  bendDeductionMm: number | null; // For hems
  finishedEdgeThicknessMm: number; // Total stacked height/OD of finished edge or seam
  scribeLineOffsetMm: number; // Key fold / first-step scribe line from raw cut edge

  // Strain, Tonnage & Tooling Checks
  insideBendRadiusMm: number;
  outerFiberStrainPct: number;
  minSafeRadiusMm: number;
  bendCrackingRisk: 'safe' | 'caution' | 'high-risk';
  preBendTonnageMetric: number;
  closingTonnageMetric: number;
  classicRuleComparison: string;

  steps: EdgeSeamStep[];
  warnings: string[];
  equations: VerifiedEquationItem[];
}

export function createDefaultEdgeSeamInput(): EdgeSeamInput {
  return {
    seamType: 'wired-edge',
    materialId: 'alu-3003-h14',
    thicknessMm: 1.2,
    edgeLengthMm: 850,
    mainWebMm: 180,
    hemReturnMm: 12,
    openHemGapMm: 2.5,
    teardropDiaMm: 4.0,
    teardropAngleDeg: 225,
    wireDiaMm: 4.8,
    wireWrapMode: 'tucked-315',
    seamWidthMm: 10,
    pittsburghPocketMm: 9.5,
    pittsburghLipMm: 9.5,
    standingHeightMm: 20,
    standingLockFoldMm: 10,
  };
}

export function calculateEdgeSeam(
  input: EdgeSeamInput,
  unit: UnitSystem = 'mm'
): EdgeSeamResult {
  const material = COACH_MATERIALS[input.materialId];
  const t = Math.max(0.4, Math.min(4.0, input.thicknessMm));
  const L = Math.max(20, input.edgeLengthMm);
  const web = Math.max(15, input.mainWebMm);
  const K = material.kFactor;
  const minSafeRadiusMm = Number((t * material.minBendRadiusMult).toFixed(2));

  // Standard 90° air-bend reference force (V = 8t): F90 = 1.33 * UTS * L * t^2 / V
  const vDieMm = Math.max(6, 8 * t);
  const f90MetricTonnes = (1.33 * material.utsMPa * L * t * t) / (vDieMm * 9806.65);

  let seamLabel = '';
  let category: EdgeSeamResult['category'] = 'hem';
  let edgeAllowanceSideAMm = 0;
  let edgeAllowanceSideBMm: number | null = null;
  let bendDeductionMm: number | null = null;
  let finishedEdgeThicknessMm = 2 * t;
  let scribeLineOffsetMm = 0;
  let insideBendRadiusMm = t;
  let preBendTonnageMetric = f90MetricTonnes;
  let closingTonnageMetric = f90MetricTonnes;
  let classicRuleComparison = '';
  const steps: EdgeSeamStep[] = [];
  const warnings: string[] = [];
  const equations: VerifiedEquationItem[] = [];

  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;

  if (input.seamType === 'closed-hem') {
    category = 'hem';
    seamLabel = 'Closed (Flattened) Hem / Dutch Fold';
    const Lh = Math.max(4 * t, input.hemReturnMm);
    // Closed hem: Ri = 0, neutral axis K_hem = 0.50 -> BA = pi * 0.5 * t = 1.5708t; BD = 2t - BA = 0.4292t
    const ba = Math.PI * 0.5 * t;
    const bd = 2 * t - ba;
    edgeAllowanceSideAMm = Lh - bd;
    bendDeductionMm = bd;
    finishedEdgeThicknessMm = 2 * t;
    scribeLineOffsetMm = Lh - bd * 0.5;
    insideBendRadiusMm = 0;
    preBendTonnageMetric = f90MetricTonnes * 1.15; // 30° acute pre-bend
    closingTonnageMetric = f90MetricTonnes * 3.5; // Wilson Tool / Bystronic flat hemming factor
    classicRuleComparison = `Standard CAD closed-hem BD = 0.43·t (${bd.toFixed(2)} mm); minimum return ≥ 4t (${(4 * t).toFixed(1)} mm).`;

    steps.push(
      {
        step: '01',
        title: 'Cut Blank & Scribe Pre-Bend Line',
        detail: `Cut total flat length ${fmtL(web + edgeAllowanceSideAMm, 2)}. Mark bend line ${fmtL(scribeLineOffsetMm, 2)} from the raw edge.`,
      },
      {
        step: '02',
        title: 'Pre-Bend to 30° Acute Angle',
        detail: `Use a 30° acute punch & V = ${fmtL(vDieMm, 1)} die (~${preBendTonnageMetric.toFixed(1)} t across ${fmtL(L, 0)}).`,
      },
      {
        step: '03',
        title: 'Flatten Closed Hem',
        detail: `Close flat in a hemming die or press brake flattening rail (~${closingTonnageMetric.toFixed(1)} t) to 2t = ${fmtL(finishedEdgeThicknessMm, 2)} stacked height.`,
      }
    );

    if (!material.closedHemSafe) {
      warnings.push(
        `CRACKING RISK ON CLOSED HEM: ${material.shortName} requires inside bend radius ≥ ${minSafeRadiusMm.toFixed(2)} mm (${material.minBendRadiusMult}t). Flattening dead-closed will fracture the outer fold — switch to an Open Hem (gap ≥ ${(2 * minSafeRadiusMm).toFixed(1)} mm) or Teardrop Hem.`
      );
    }
    if (input.hemReturnMm < 4 * t) {
      warnings.push(
        `SHORT HEM LEG: Entered hem return (${input.hemReturnMm.toFixed(1)} mm) is below the 4t (${(4 * t).toFixed(1)} mm) minimum needed to bridge the V-die cleanly.`
      );
    }

    equations.push(
      {
        id: 'hem-closed-ba',
        name: 'Closed Hem Bend Allowance & Deduction (180°)',
        formula: 'BA = π·(0.5·t)  ;  BD = 2·t − BA  ;  Add = L_hem − BD',
        substitution: `BA = π·(0.5·${t.toFixed(2)}) = ${ba.toFixed(2)} mm  ;  BD = ${(2 * t).toFixed(2)} − ${ba.toFixed(2)} = ${bd.toFixed(2)} mm`,
        resultDisplay: `Edge Add = ${fmtL(edgeAllowanceSideAMm, 2)} (Flat = ${fmtL(web + edgeAllowanceSideAMm, 2)})`,
        standard: 'SolidWorks Sheet Metal',
        classification: 'analytical',
      },
      {
        id: 'hem-closed-ton',
        name: 'Press-Brake Flattening Force (Closed Hem)',
        formula: 'F_90 = (1.33·UTS·L·t²) / (8·t)  ;  F_flat ≈ 3.5 × F_90',
        substitution: `F_90 = ${f90MetricTonnes.toFixed(2)} t × 3.5`,
        resultDisplay: `Pre-bend ${preBendTonnageMetric.toFixed(1)} t · Flatten ${closingTonnageMetric.toFixed(1)} t`,
        standard: 'Wilson Tool / Bystronic Press-Brake Hemming Handbook',
        classification: 'calibrated',
      }
    );
  } else if (input.seamType === 'open-hem') {
    category = 'hem';
    seamLabel = 'Open Hem (Controlled Air Gap)';
    const gap = Math.max(0.5, input.openHemGapMm);
    const Ri = gap * 0.5;
    const Lh = Math.max(4 * t + Ri, input.hemReturnMm);
    const ba = Math.PI * (Ri + K * t);
    const ossb = Ri + t;
    const bd = 2 * ossb - ba;
    edgeAllowanceSideAMm = Lh - bd;
    bendDeductionMm = bd;
    finishedEdgeThicknessMm = 2 * t + gap;
    scribeLineOffsetMm = Lh - ossb + ba * 0.5;
    insideBendRadiusMm = Ri;
    preBendTonnageMetric = f90MetricTonnes * 1.1;
    closingTonnageMetric = f90MetricTonnes * 2.0;
    classicRuleComparison = `Inside radius Ri = gap/2 = ${Ri.toFixed(2)} mm vs. ${material.shortName} min R = ${minSafeRadiusMm.toFixed(2)} mm.`;

    steps.push(
      {
        step: '01',
        title: 'Cut Blank & Mark Bend Center',
        detail: `Total flat length ${fmtL(web + edgeAllowanceSideAMm, 2)} (adds ${fmtL(edgeAllowanceSideAMm, 2)} beyond finished edge).`,
      },
      {
        step: '02',
        title: 'Acute Pre-Bend (~35°)',
        detail: `Pre-bend flange on press brake or folder (~${preBendTonnageMetric.toFixed(1)} t).`,
      },
      {
        step: '03',
        title: 'Close Over Spacer Shim',
        detail: `Insert a ${fmtL(gap, 2)} steel shim strip inside the fold before flattening (~${closingTonnageMetric.toFixed(1)} t) so the bend never collapses below Ri = ${fmtL(Ri, 2)}.`,
      }
    );

    if (Ri < minSafeRadiusMm) {
      warnings.push(
        `OPEN HEM GAP TOO TIGHT: Ri = ${Ri.toFixed(2)} mm is smaller than ${material.shortName} minimum bend radius (${minSafeRadiusMm.toFixed(2)} mm). Increase open gap to ≥ ${(2 * minSafeRadiusMm).toFixed(1)} mm.`
      );
    }

    equations.push({
      id: 'hem-open-ba',
      name: 'Open Hem Neutral-Axis Allowance (180°)',
      formula: 'Ri = g / 2  ;  BA = π·(Ri + K·t)  ;  BD = 2·(Ri + t) − BA',
      substitution: `Ri = ${Ri.toFixed(2)}  ;  BA = π·(${Ri.toFixed(2)} + ${K}·${t.toFixed(2)}) = ${ba.toFixed(2)} mm  ;  BD = ${bd.toFixed(2)} mm`,
      resultDisplay: `Edge Add = ${fmtL(edgeAllowanceSideAMm, 2)} · Stack = ${fmtL(finishedEdgeThicknessMm, 2)}`,
      standard: 'DIN 6935 Neutral-Axis Bending',
      classification: 'analytical',
    });
  } else if (input.seamType === 'teardrop-hem') {
    category = 'hem';
    seamLabel = 'Teardrop Hem (High-Rigidity Aluminium Edge)';
    const Dloop = Math.max(2 * t, input.teardropDiaMm);
    const Ri = Dloop * 0.5;
    const alphaDeg = Math.max(195, Math.min(260, input.teardropAngleDeg));
    const alphaRad = (alphaDeg * Math.PI) / 180;
    const Lh = Math.max(4 * t, input.hemReturnMm);
    const ba = alphaRad * (Ri + K * t);
    // Straight tail touches down on main web after loop sweep
    const straightTail = Math.max(2 * t, Lh - (Ri + t));
    // Distance from tangent start to outer loop crest = Ri + t
    edgeAllowanceSideAMm = ba + straightTail - (Ri + t);
    bendDeductionMm = null;
    finishedEdgeThicknessMm = Dloop + 2 * t;
    scribeLineOffsetMm = straightTail + ba * 0.5;
    insideBendRadiusMm = Ri;
    preBendTonnageMetric = f90MetricTonnes;
    closingTonnageMetric = f90MetricTonnes * 1.6;
    classicRuleComparison = `Large loop Ri = ${Ri.toFixed(2)} mm keeps outer-fiber strain low on 5052/5251/6061 while giving a smooth, safe edge.`;

    steps.push(
      {
        step: '01',
        title: 'Cut Blank & Roll / Bump Edge Loop',
        detail: `Add ${fmtL(edgeAllowanceSideAMm, 2)} to nominal web (${fmtL(web + edgeAllowanceSideAMm, 2)} total flat).`,
      },
      {
        step: '02',
        title: 'Form Teardrop Arc Over Mandrel Rod',
        detail: `Form ${alphaDeg}° loop around a Ø${fmtL(Dloop, 1)} rod (or teardrop hemming die) to prevent creasing.`,
      },
      {
        step: '03',
        title: 'Set Tail Flush Against Main Panel',
        detail: `Tap or press the ${fmtL(straightTail, 1)} tail snugly against the back face (~${closingTonnageMetric.toFixed(1)} t).`,
      }
    );

    if (Ri < minSafeRadiusMm) {
      warnings.push(
        `LOOP DIAMETER TOO SMALL: Teardrop inside radius (${Ri.toFixed(2)} mm) is below ${material.shortName} min R (${minSafeRadiusMm.toFixed(2)} mm). Increase loop diameter to ≥ ${(2 * minSafeRadiusMm).toFixed(1)} mm.`
      );
    }

    equations.push({
      id: 'hem-teardrop',
      name: 'Teardrop Hem Neutral-Axis Development',
      formula: 'BA = α_rad·(D/2 + K·t)  ;  Add = BA + L_tail − (D/2 + t)',
      substitution: `${alphaRad.toFixed(3)}·(${Ri.toFixed(2)} + ${K}·${t.toFixed(2)}) + ${straightTail.toFixed(2)} − ${(Ri + t).toFixed(2)}`,
      resultDisplay: `Edge Add = ${fmtL(edgeAllowanceSideAMm, 2)} · Bead OD = ${fmtL(finishedEdgeThicknessMm, 2)}`,
      standard: 'DIN 6935 Neutral-Axis Arc Development',
      classification: 'analytical',
    });
  } else if (input.seamType === 'wired-edge') {
    category = 'wired-edge';
    seamLabel =
      input.wireWrapMode === 'tucked-315'
        ? 'Wired Edge — Fully Tucked (315° Coachbuilding Lock)'
        : 'Wired Edge — Semi-Enclosed (270° Standard Wrap)';
    const dw = Math.max(2.0, input.wireDiaMm);
    const rw = dw * 0.5;
    const wrapDeg = input.wireWrapMode === 'tucked-315' ? 315 : 270;
    const wrapRad = (wrapDeg * Math.PI) / 180;
    // Exact neutral-axis curved wrap length from tangent start minus distance from tangent start to outer edge (rw + t)
    const neutralWrapArc = wrapRad * (rw + K * t);
    edgeAllowanceSideAMm = neutralWrapArc - (rw + t);
    finishedEdgeThicknessMm = dw + 2 * t;
    // First 90° step bend to seat the wire cleanly: wire dia + 1t
    scribeLineOffsetMm = dw + t;
    insideBendRadiusMm = rw;
    preBendTonnageMetric = f90MetricTonnes * 0.9;
    closingTonnageMetric = f90MetricTonnes * 1.1;
    const classic25 = 2.5 * dw;
    classicRuleComparison = `Classic coachbuilder rule 2.5 × d_wire = ${classic25.toFixed(2)} mm (vs. exact neutral-axis ${edgeAllowanceSideAMm.toFixed(2)} mm for t = ${t.toFixed(2)} mm).`;

    steps.push(
      {
        step: '01',
        title: 'Scribe Wire Allowance & Pre-Fold 90° Step',
        detail: `Add ${fmtL(edgeAllowanceSideAMm, 2)} beyond finished wing/panel edge (flat length ${fmtL(web + edgeAllowanceSideAMm, 2)}). Fold an initial 90° lip at ${fmtL(scribeLineOffsetMm, 2)} (or tip with a bead roller) to cradle the Ø${fmtL(dw, 1)} wire.`,
      },
      {
        step: '02',
        title: 'Seat Pre-Formed Wire & Tack / Clamp',
        detail: `Shape Ø${fmtL(dw, 1)} steel or aluminium wire rod to match the exact panel curve first (cut ${fmtL(L + 40, 0)} with trim overhang), then clamp snugly into the 90° trough.`,
      },
      {
        step: '03',
        title: 'Roll & Tuck Over the Wire',
        detail: `Progressively dress the sheet over the wire using a wiring-die bead roller, box-wood mallet, or wiring pliers in 3–4 light passes to ${wrapDeg}° so the sheet locks tight (finished bead OD = ${fmtL(finishedEdgeThicknessMm, 2)}).`,
      }
    );

    if (dw < 2.5 * t) {
      warnings.push(
        `THIN WIRE RELATIVE TO SHEET: Wire diameter (${dw.toFixed(1)} mm) is less than 2.5× sheet thickness (${(2.5 * t).toFixed(1)} mm). Use thicker wire (≥ ${(3 * t).toFixed(1)} mm) so the wrap wraps cleanly without cracking.`
      );
    }
    if (rw < minSafeRadiusMm) {
      warnings.push(
        `WIRE RADIUS TIGHT FOR ALLOY: Wire radius (${rw.toFixed(2)} mm) is tighter than ${material.shortName} minimum bend radius (${minSafeRadiusMm.toFixed(2)} mm). Anneal the edge strip or increase wire diameter.`
      );
    }

    equations.push({
      id: 'wired-edge-exact',
      name: 'Wired Edge Exact Neutral-Axis Wrap Allowance',
      formula: 'W_add = θ_rad·(d_w/2 + K·t) − (d_w/2 + t)',
      substitution: `${wrapRad.toFixed(4)}·(${rw.toFixed(2)} + ${K}·${t.toFixed(2)}) − (${rw.toFixed(2)} + ${t.toFixed(2)})`,
      resultDisplay: `W_add = ${fmtL(edgeAllowanceSideAMm, 2)} (Bead OD = ${fmtL(finishedEdgeThicknessMm, 2)})`,
      standard: 'Sheet Metal Pattern Drafting',
      classification: 'analytical',
    });
  } else if (input.seamType === 'grooved-lock') {
    category = 'lock-seam';
    seamLabel = 'Grooved Flat Lock Seam (SMACNA Standard)';
    const Ws = Math.max(5, input.seamWidthMm);
    // SMACNA / Daugherty standard: 1.5 * Ws per mating edge (3 * Ws total)
    edgeAllowanceSideAMm = 1.5 * Ws;
    edgeAllowanceSideBMm = 1.5 * Ws;
    finishedEdgeThicknessMm = 4 * t;
    scribeLineOffsetMm = Ws;
    insideBendRadiusMm = t * 0.5;
    preBendTonnageMetric = f90MetricTonnes;
    closingTonnageMetric = f90MetricTonnes * 1.8;
    const grooverWidthMm = Ws + 2 * t;
    classicRuleComparison = `Total allowance = 3 × W_seam (${(3 * Ws).toFixed(1)} mm = 1.5× per edge). Use a ${grooverWidthMm.toFixed(1)} mm hand groover punch.`;

    steps.push(
      {
        step: '01',
        title: 'Add 1.5× Seam Width to Both Mating Edges',
        detail: `Add ${fmtL(edgeAllowanceSideAMm, 2)} to Side A and ${fmtL(edgeAllowanceSideBMm, 2)} to Side B (total seam material = ${fmtL(3 * Ws, 1)}).`,
      },
      {
        step: '02',
        title: 'Fold Opposite 180° Open Hooks',
        detail: `Fold a ${fmtL(Ws, 1)} open hook up on Side A and a matching ${fmtL(Ws, 1)} open hook down on Side B (leave ~${fmtL(2 * t, 1)} throat gap to interlock).`,
      },
      {
        step: '03',
        title: 'Hook Together, Flatten & Set with Groover',
        detail: `Interlock both hooks on a stake/mandrel, tap flat (4t = ${fmtL(finishedEdgeThicknessMm, 2)}), then lock the seam step down with a ${fmtL(grooverWidthMm, 1)} hand groover so it cannot slide apart.`,
      }
    );

    if (t > 1.6) {
      warnings.push(
        `HEAVY GAUGE FOR GROOVED SEAM: Grooved lock seams are normally limited to ≤ 1.6 mm (16 ga) mild steel / 2.0 mm soft aluminium. Consider welding or a bolted flange above 1.6 mm.`
      );
    }

    equations.push({
      id: 'seam-grooved',
      name: 'Grooved Flat Lock Seam Allowance',
      formula: 'A_sideA = 1.5·W_s  ;  A_sideB = 1.5·W_s  ;  A_total = 3·W_s',
      substitution: `1.5 × ${Ws.toFixed(1)} mm per edge  ;  Groover width = ${Ws.toFixed(1)} + 2·${t.toFixed(2)} = ${grooverWidthMm.toFixed(1)} mm`,
      resultDisplay: `+${fmtL(edgeAllowanceSideAMm, 1)} each edge (${fmtL(3 * Ws, 1)} total)`,
      standard: 'SMACNA HVAC Duct Construction Standards',
      classification: 'standard',
    });
  } else if (input.seamType === 'pittsburgh-lock') {
    category = 'lock-seam';
    seamLabel = 'Pittsburgh Lock Seam (90° Duct / Shroud Corner)';
    const P = Math.max(6, input.pittsburghPocketMm);
    const lip = Math.max(6, input.pittsburghLipMm);
    // Female pocket = inner leg P + outer leg P + hammer-over closing lip
    edgeAllowanceSideAMm = 2 * P + lip;
    // Male flange = single 90° turn-up (P - 1.5 mm clearance)
    edgeAllowanceSideBMm = Math.max(4, P - 1.5);
    finishedEdgeThicknessMm = 3 * t + 1.5;
    scribeLineOffsetMm = lip;
    insideBendRadiusMm = t;
    preBendTonnageMetric = f90MetricTonnes;
    closingTonnageMetric = f90MetricTonnes * 1.4;
    classicRuleComparison = `Female pocket adds 2P + lip = ${edgeAllowanceSideAMm.toFixed(1)} mm; Male flange adds P − 1.5 = ${edgeAllowanceSideBMm.toFixed(1)} mm.`;

    steps.push(
      {
        step: '01',
        title: 'Form Female Pocket (Side A)',
        detail: `Add ${fmtL(edgeAllowanceSideAMm, 1)} to the pocket panel. Fold the ${fmtL(P, 1)} U-pocket + ${fmtL(lip, 1)} standing hammer-over lip on a lockformer or box/pan brake.`,
      },
      {
        step: '02',
        title: 'Fold 90° Male Flange (Side B)',
        detail: `Add ${fmtL(edgeAllowanceSideBMm, 1)} to the mating corner panel and fold cleanly to 90°.`,
      },
      {
        step: '03',
        title: 'Seat Male Flange & Hammer Over Closing Lip',
        detail: `Slide the male flange fully to the bottom of the ${fmtL(P, 1)} pocket, then dress the ${fmtL(lip, 1)} lip flat at 90° over the outside face to lock the corner rigidly.`,
      }
    );

    if (t > 1.5) {
      warnings.push(
        `GAUGE LIMIT: Standard Pittsburgh lockformers/hand-folded pockets work best in 0.6–1.5 mm sheet. Above 1.5 mm, folding the narrow internal pocket requires heavy brake tooling.`
      );
    }

    equations.push({
      id: 'seam-pittsburgh',
      name: 'Pittsburgh Lock Pocket & Male Flange Allowance',
      formula: 'A_female = 2·P + L_lip  ;  A_male = P − 1.5 mm',
      substitution: `Female = 2·${P.toFixed(1)} + ${lip.toFixed(1)} = ${edgeAllowanceSideAMm.toFixed(1)} mm  ;  Male = ${P.toFixed(1)} − 1.5 = ${edgeAllowanceSideBMm.toFixed(1)} mm`,
      resultDisplay: `Pocket +${fmtL(edgeAllowanceSideAMm, 1)} · Flange +${fmtL(edgeAllowanceSideBMm, 1)}`,
      standard: 'SMACNA Duct Standards (Lockformer Standard)',
      classification: 'standard',
    });
  } else if (input.seamType === 'standing-seam') {
    category = 'lock-seam';
    seamLabel = 'Locked Standing Seam (Self-Stiffening Rib Joint)';
    const H = Math.max(10, input.standingHeightMm);
    const Wlock = Math.max(5, Math.min(H * 0.75, input.standingLockFoldMm));
    // Short leg folds up H + 1*Wlock; Long leg folds up H + wraps over top by 2*Wlock (true double-locked rib)
    edgeAllowanceSideAMm = H + Wlock;
    edgeAllowanceSideBMm = H + 2 * Wlock;
    finishedEdgeThicknessMm = 5 * t;
    scribeLineOffsetMm = H;
    insideBendRadiusMm = t;
    preBendTonnageMetric = f90MetricTonnes;
    closingTonnageMetric = f90MetricTonnes * 2.0;
    classicRuleComparison = `Short panel adds H + w = ${edgeAllowanceSideAMm.toFixed(1)} mm; Long wrap panel adds H + 2w = ${edgeAllowanceSideBMm.toFixed(1)} mm.`;

    steps.push(
      {
        step: '01',
        title: 'Fold 90° Standing Legs on Both Sheets',
        detail: `Fold Side A up ${fmtL(edgeAllowanceSideAMm, 1)} (H + lock) and Side B up ${fmtL(edgeAllowanceSideBMm, 1)} (H + 2×lock).`,
      },
      {
        step: '02',
        title: 'First 180° Cap Fold Over Short Leg',
        detail: `Clamp the two ${fmtL(H, 1)} legs back-to-back and fold the protruding ${fmtL(Wlock, 1)} overhang of Side B tightly over Side A.`,
      },
      {
        step: '03',
        title: 'Second Lock Fold (Double-Lock Rib)',
        detail: `Fold the combined capped edge over another 90°–180° with hand seamers to create a rigid ${fmtL(H, 1)} tall standing stiffening rib.`,
      }
    );

    equations.push({
      id: 'seam-standing',
      name: 'Double-Locked Standing Seam Allowance',
      formula: 'A_short = H + w_lock  ;  A_long = H + 2·w_lock',
      substitution: `Short = ${H.toFixed(1)} + ${Wlock.toFixed(1)} = ${edgeAllowanceSideAMm.toFixed(1)} mm  ;  Long = ${H.toFixed(1)} + 2·${Wlock.toFixed(1)} = ${edgeAllowanceSideBMm.toFixed(1)} mm`,
      resultDisplay: `Short +${fmtL(edgeAllowanceSideAMm, 1)} · Long +${fmtL(edgeAllowanceSideBMm, 1)}`,
      standard: 'SMACNA Architectural & Sheet Metal Manual',
      classification: 'standard',
    });
  } else {
    // double-corner-seam
    category = 'lock-seam';
    seamLabel = 'Double Corner Seam (Box / Plenum Corner)';
    const Ws = Math.max(5, input.seamWidthMm);
    edgeAllowanceSideAMm = Ws; // Single edge
    edgeAllowanceSideBMm = 2 * Ws; // Double edge
    finishedEdgeThicknessMm = 4 * t;
    scribeLineOffsetMm = Ws;
    insideBendRadiusMm = t * 0.75;
    preBendTonnageMetric = f90MetricTonnes;
    closingTonnageMetric = f90MetricTonnes * 1.9;
    classicRuleComparison = `Single edge adds 1×W (${Ws.toFixed(1)} mm); Double edge adds 2×W (${(2 * Ws).toFixed(1)} mm) — total 3×W.`;

    steps.push(
      {
        step: '01',
        title: 'Fold Single Edge (Side A) & Double Edge (Side B)',
        detail: `Fold a ${fmtL(Ws, 1)} 90° flange on Side A. On Side B, add ${fmtL(2 * Ws, 1)} and fold a ${fmtL(Ws, 1)} U-hook to receive Side A.`,
      },
      {
        step: '02',
        title: 'Interlock & Close First Seam',
        detail: `Hook Side A into Side B's double edge and dress flat into a 90° standing corner seam.`,
      },
      {
        step: '03',
        title: 'Fold Combined Seam Flat Around Corner',
        detail: `Hammer the locked double-seam 90° flat against the box wall for a flush, leak-resistant mechanical corner.`,
      }
    );

    equations.push({
      id: 'seam-double-corner',
      name: 'Double Corner Seam Allowance',
      formula: 'A_single = W_s  ;  A_double = 2·W_s  ;  A_total = 3·W_s',
      substitution: `Single = ${Ws.toFixed(1)} mm  ;  Double = ${(2 * Ws).toFixed(1)} mm`,
      resultDisplay: `Single +${fmtL(Ws, 1)} · Double +${fmtL(2 * Ws, 1)}`,
      standard: 'Sheet Metal Pattern Drafting (Daugherty)',
      classification: 'standard',
    });
  }

  // Exact Outer-Fiber Bend Strain: ε_outer = t / (2*Ri + t)
  const effectiveRi = Math.max(0.15 * t, insideBendRadiusMm);
  const outerFiberStrainPct = (t / (2 * effectiveRi + t)) * 100;

  let bendCrackingRisk: EdgeSeamResult['bendCrackingRisk'] = 'safe';
  if (input.seamType === 'closed-hem') {
    if (!material.closedHemSafe) {
      bendCrackingRisk = 'high-risk';
    } else if (material.elongationPct < 20) {
      bendCrackingRisk = 'caution';
    } else {
      bendCrackingRisk = 'safe';
    }
  } else if (insideBendRadiusMm < minSafeRadiusMm * 0.85) {
    bendCrackingRisk = 'high-risk';
  } else if (insideBendRadiusMm < minSafeRadiusMm) {
    bendCrackingRisk = 'caution';
  }

  const totalCombinedAllowanceMm =
    edgeAllowanceSideAMm + (edgeAllowanceSideBMm ?? 0);

  return {
    material,
    seamLabel,
    category,
    edgeAllowanceSideAMm: Number(edgeAllowanceSideAMm.toFixed(2)),
    edgeAllowanceSideBMm:
      edgeAllowanceSideBMm !== null ? Number(edgeAllowanceSideBMm.toFixed(2)) : null,
    totalCombinedAllowanceMm: Number(totalCombinedAllowanceMm.toFixed(2)),
    totalFlatBlankSideAMm: Number((web + edgeAllowanceSideAMm).toFixed(2)),
    totalFlatBlankSideBMm:
      edgeAllowanceSideBMm !== null
        ? Number((web + edgeAllowanceSideBMm).toFixed(2))
        : null,
    bendDeductionMm:
      bendDeductionMm !== null ? Number(bendDeductionMm.toFixed(2)) : null,
    finishedEdgeThicknessMm: Number(finishedEdgeThicknessMm.toFixed(2)),
    scribeLineOffsetMm: Number(scribeLineOffsetMm.toFixed(2)),
    insideBendRadiusMm: Number(insideBendRadiusMm.toFixed(2)),
    outerFiberStrainPct: Number(outerFiberStrainPct.toFixed(1)),
    minSafeRadiusMm,
    bendCrackingRisk,
    preBendTonnageMetric: Number(preBendTonnageMetric.toFixed(2)),
    closingTonnageMetric: Number(closingTonnageMetric.toFixed(2)),
    classicRuleComparison,
    steps,
    warnings,
    equations,
  };
}

export function buildCoachbuildingSheetHtml(
  mode: CoachbuildingMode,
  curveInput: CompoundCurveInput,
  curveResult: CompoundCurveResult,
  seamInput: EdgeSeamInput,
  seamResult: EdgeSeamResult,
  unit: UnitSystem
): string {
  const esc = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  const fmtL = (mm: number, dec = 1) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 2)} in` : `${mm.toFixed(dec)} mm`;

  if (mode === 'compound-curve') {
    const xRows = curveResult.xStations
      .map(
        (s) =>
          `<tr><td>X-${s.stationIndex}</td><td class="num">${esc(fmtL(s.fromEdgeMm, 1))}</td><td class="num">${esc(fmtL(s.offsetMm, 1))}</td><td class="num"><strong>${esc(fmtL(s.heightMm, 2))}</strong></td></tr>`
      )
      .join('');
    const yRows = curveResult.yStations
      .map(
        (s) =>
          `<tr><td>Y-${s.stationIndex}</td><td class="num">${esc(fmtL(s.fromEdgeMm, 1))}</td><td class="num">${esc(fmtL(s.offsetMm, 1))}</td><td class="num"><strong>${esc(fmtL(s.heightMm, 2))}</strong></td></tr>`
      )
      .join('');

    return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8" />
<title>FormMetal Coachbuilding Sheet — Compound-Curve Shaping</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; margin: 24px; font-size: 12px; }
  h1 { font-size: 18px; margin: 0 0 4px 0; }
  h2 { font-size: 13px; margin: 16px 0 6px 0; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; }
  .meta { color: #475569; margin-bottom: 14px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px; }
  .kpi { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; }
  .kpi .lbl { font-size: 10px; color: #64748b; text-transform: uppercase; }
  .kpi .val { font-size: 14px; font-weight: 700; font-family: monospace; margin-top: 2px; }
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border: 1px solid #cbd5e1; padding: 5px 8px; text-align: left; }
  th { background: #f1f5f9; font-size: 11px; }
  td.num { font-family: monospace; text-align: right; }
</style></head><body>
  <h1>FormMetal — Compound-Curve Shaping &amp; Station Buck Sheet</h1>
  <div class="meta">Alloy: <strong>${esc(curveResult.material.name)}</strong> (${esc(fmtL(curveInput.thicknessMm, 2))}) &middot; Geometry: <strong>${esc(curveResult.surfaceLabel)}</strong></div>
  <div class="grid">
    <div class="kpi"><div class="lbl">Principal Radii (Rx / Ry)</div><div class="val">${curveResult.radiusXMm ? esc(fmtL(curveResult.radiusXMm, 0)) : '∞'} / ${curveResult.radiusYMm ? esc(fmtL(curveResult.radiusYMm, 0)) : '∞'}</div></div>
    <div class="kpi"><div class="lbl">Shaping / Planishing Anvil</div><div class="val">${esc(curveResult.shapingAnvil.imperialLabel)} / ${esc(curveResult.planishingAnvil.imperialLabel)}</div></div>
    <div class="kpi"><div class="lbl">Area Stretch &amp; Thinning</div><div class="val">+${curveResult.areaExpansionPct}% (-${curveResult.thinningPct}% t)</div></div>
    <div class="kpi"><div class="lbl">Blank Size (w/ Trim)</div><div class="val">${esc(fmtL(curveResult.blankLengthMm, 1))} × ${esc(fmtL(curveResult.blankWidthMm, 1))}</div></div>
  </div>
  <p><strong>Stretch / Shrink Map:</strong> ${esc(curveResult.stretchShrinkMap.guidance)}</p>
  <p><strong>Tracking Order:</strong> ${esc(curveResult.wheelTrackingOrder)}</p>
  <h2>Station-Buck Ordinate Tables (Plot Directly onto MDF/Plywood Ribs)</h2>
  <div class="cols">
    <div><h3>Longitudinal Profile (X — Chord ${esc(fmtL(curveInput.panelLengthMm, 1))})</h3><table><thead><tr><th>Station</th><th>From Edge</th><th>Center Offset</th><th>Z Height</th></tr></thead><tbody>${xRows}</tbody></table></div>
    <div><h3>Transverse Profile (Y — Chord ${esc(fmtL(curveInput.panelWidthMm, 1))})</h3><table><thead><tr><th>Station</th><th>From Edge</th><th>Center Offset</th><th>Z Height</th></tr></thead><tbody>${yRows}</tbody></table></div>
  </div>
</body></html>`;
  }

  const stepRows = seamResult.steps
    .map(
      (s) =>
        `<tr><td><strong>${esc(s.step)}</strong></td><td><strong>${esc(s.title)}</strong></td><td>${esc(s.detail)}</td></tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8" />
<title>FormMetal Edge &amp; Seam Shop Sheet — ${esc(seamResult.seamLabel)}</title>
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
  th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; font-size: 11px; }
</style></head><body>
  <h1>FormMetal — Edge Finishing &amp; Lock Seam Sheet: ${esc(seamResult.seamLabel)}</h1>
  <div class="meta">Alloy: <strong>${esc(seamResult.material.name)}</strong> (${esc(fmtL(seamInput.thicknessMm, 2))}) &middot; Edge Length: <strong>${esc(fmtL(seamInput.edgeLengthMm, 1))}</strong></div>
  <div class="grid">
    <div class="kpi"><div class="lbl">Side A Allowance</div><div class="val">+${esc(fmtL(seamResult.edgeAllowanceSideAMm, 2))}</div></div>
    <div class="kpi"><div class="lbl">${seamResult.edgeAllowanceSideBMm !== null ? 'Side B Allowance' : 'Flat Blank Length'}</div><div class="val">${seamResult.edgeAllowanceSideBMm !== null ? `+${esc(fmtL(seamResult.edgeAllowanceSideBMm, 2))}` : esc(fmtL(seamResult.totalFlatBlankSideAMm, 2))}</div></div>
    <div class="kpi"><div class="lbl">Finished Edge Stack / OD</div><div class="val">${esc(fmtL(seamResult.finishedEdgeThicknessMm, 2))}</div></div>
    <div class="kpi"><div class="lbl">Pre-Bend / Closing Force</div><div class="val">${seamResult.preBendTonnageMetric} t / ${seamResult.closingTonnageMetric} t</div></div>
  </div>
  <p><strong>Reference Check:</strong> ${esc(seamResult.classicRuleComparison)}</p>
  <h2>Forming Sequence</h2>
  <table><thead><tr><th>Step</th><th>Stage</th><th>Shop Instruction</th></tr></thead><tbody>${stepRows}</tbody></table>
</body></html>`;
}
