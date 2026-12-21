import { UnitSystem } from '../types/engineering';
import { VerifiedEquationItem } from './equationsCatalog';

export type WeldStrengthJointConfig =
  | 'double-fillet-shear'
  | 'single-fillet-shear'
  | 'clevis-bending-shear'
  | 'box-perimeter'
  | 'tube-perimeter';

export type WeldStrengthFillerId = 'er70s-6' | 'er80s-d2' | '308l' | '4043-alu' | '5356-alu';

export interface WeldConsumableStrengthSpec {
  id: WeldStrengthFillerId;
  label: string;
  fExxMpa: number; // Nominal AWS filler metal tensile strength
  ec3FuMpa: number; // Matched Eurocode 3 fu (conservatively min(parent, weld))
  ec3BetaW: number; // EN 1993-1-8 correlation factor beta_w
  distortionFactor: number; // Material angular distortion multiplier (mild steel = 1.0)
}

export const WELD_STRENGTH_CONSUMABLES: WeldConsumableStrengthSpec[] = [
  {
    id: 'er70s-6',
    label: 'ER70S-6 (Mild Steel / S275–S355)',
    fExxMpa: 480,
    ec3FuMpa: 430,
    ec3BetaW: 0.85,
    distortionFactor: 1.0,
  },
  {
    id: 'er80s-d2',
    label: 'ER80S-D2 (4130 / T45 Chromoly)',
    fExxMpa: 550,
    ec3FuMpa: 510,
    ec3BetaW: 0.9,
    distortionFactor: 1.05,
  },
  {
    id: '308l',
    label: 'ER308L / 316L (Austenitic Stainless)',
    fExxMpa: 550,
    ec3FuMpa: 500,
    ec3BetaW: 0.9,
    distortionFactor: 1.55,
  },
  {
    id: '4043-alu',
    label: 'ER4043 (6061-T6 / Cast Alu — As-Welded)',
    fExxMpa: 185,
    ec3FuMpa: 185,
    ec3BetaW: 1.0,
    distortionFactor: 2.1,
  },
  {
    id: '5356-alu',
    label: 'ER5356 (5052 / 5083 / 6061 Structural Alu)',
    fExxMpa: 260,
    ec3FuMpa: 250,
    ec3BetaW: 1.0,
    distortionFactor: 2.2,
  },
];

export interface WeldStrengthInput {
  jointConfig: WeldStrengthJointConfig;
  fillerId: WeldStrengthFillerId;
  legSizeMm: number; // Equal fillet leg s (mm)
  weldLengthMm: number; // Total run length (or clevis height d / box H)
  sectionWidthMm: number; // Used for box-perimeter width B or round tube OD D
  plateThicknessMm: number; // Base plate / flange thickness T for distortion & leg audit
  deductEndCraters: boolean; // Deduct 2*a when starts/stops are not wrapped
  appliedLoadKn: number; // External applied design force F (kN)
  momentArmMm: number; // Eccentric cantilever offset e (for clevis / box / tube bending)
  distortionSpanMm: number; // Lever span L for calculating pre-set shim height (mm)
  weldPassCount: 1 | 2 | 3; // Multi-pass multiplier for distortion
}

export interface WeldStrengthResult {
  consumable: WeldConsumableStrengthSpec;
  throatMm: number; // a = s / sqrt(2)
  effectiveLengthMm: number;
  totalThroatAreaMm2: number;
  sectionModulusZwMm3: number;
  directShearStressMpa: number;
  bendingStressMpa: number;
  awsResultantStressMpa: number;
  awsNominalAllowableMpa: number; // 0.30 * F_EXX (nominal AWS AISC throat capacity)
  awsLrfdDesignLimitMpa: number; // phi=0.75 * 0.60 * F_EXX = 0.45 * F_EXX (Wait: AISC J2-4 Fn = 0.60*F_EXX * phi 0.75 = 0.45 F_EXX; ASD = 0.30 F_EXX!)
  ec3EquivalentStressMpa: number; // sqrt(sigma_perp^2 + 3*(tau_perp^2 + tau_parallel^2))
  ec3DesignLimitMpa: number; // fu / (beta_w * gamma_M2), gamma_M2 = 1.25
  safetyFactorAwsAsd: number;
  safetyFactorEc3: number;
  maxSafeForceEc3Kn: number;
  maxSafeForceAwsAsdKn: number;
  // Distortion & Pre-Set
  predictedAngularPullDeg: number;
  recommendedPreSetDeg: number;
  preSetShimHeightMm: number;
  warnings: string[];
  status: 'safe' | 'marginal' | 'overloaded';
  equations: VerifiedEquationItem[];
}

export function createDefaultWeldStrengthInput(): WeldStrengthInput {
  return {
    jointConfig: 'clevis-bending-shear',
    fillerId: 'er70s-6',
    legSizeMm: 5.0,
    weldLengthMm: 45,
    sectionWidthMm: 40,
    plateThicknessMm: 5.0,
    deductEndCraters: true,
    appliedLoadKn: 14,
    momentArmMm: 35,
    distortionSpanMm: 100,
    weldPassCount: 1,
  };
}

export function calculateWeldStrength(
  input: WeldStrengthInput,
  unit: UnitSystem = 'mm'
): WeldStrengthResult {
  const consumable =
    WELD_STRENGTH_CONSUMABLES.find((c) => c.id === input.fillerId) ??
    WELD_STRENGTH_CONSUMABLES[0];

  const s = Math.max(1.0, input.legSizeMm);
  const a = s / Math.SQRT2;
  const rawLen = Math.max(5, input.weldLengthMm);
  const craterDeduction = input.deductEndCraters ? 2 * a : 0;
  const L_eff = Math.max(2, rawLen - craterDeduction);
  const B = Math.max(10, input.sectionWidthMm);

  let totalThroatAreaMm2 = 0;
  let sectionModulusZwMm3 = 0;

  if (input.jointConfig === 'single-fillet-shear') {
    totalThroatAreaMm2 = a * L_eff;
  } else if (input.jointConfig === 'double-fillet-shear') {
    totalThroatAreaMm2 = 2 * a * L_eff;
  } else if (input.jointConfig === 'clevis-bending-shear') {
    // Two parallel vertical fillet welds length L_eff
    totalThroatAreaMm2 = 2 * a * L_eff;
    // I_x = 2 * (a * d^3 / 12) = a * d^3 / 6; Z_w = I_x / (d/2) = a * d^2 / 3
    sectionModulusZwMm3 = (a * L_eff * L_eff) / 3;
  } else if (input.jointConfig === 'box-perimeter') {
    // Closed rectangular perimeter B (width) x rawLen (height H), fully wrapped
    const H = rawLen;
    totalThroatAreaMm2 = 2 * a * (B + H);
    // I_x = a * (H^3 / 6 + B * H^2 / 2); Z_w = a * H * (H/3 + B)
    sectionModulusZwMm3 = a * H * (H / 3 + B);
  } else {
    // tube-perimeter: B acts as tube OD D
    const D = B;
    totalThroatAreaMm2 = Math.PI * D * a;
    sectionModulusZwMm3 = (Math.PI * a * D * D) / 4;
  }

  const F_N = Math.max(0, input.appliedLoadKn) * 1000;
  const M_Nmm = F_N * Math.max(0, input.momentArmMm);

  const directShearStressMpa = F_N / Math.max(0.01, totalThroatAreaMm2);
  const bendingStressMpa =
    sectionModulusZwMm3 > 0 ? M_Nmm / sectionModulusZwMm3 : 0;

  // AWS / AISC resultant vector stress on throat
  const awsResultantStressMpa = Math.hypot(directShearStressMpa, bendingStressMpa);

  // AWS AISC ASD allowable throat shear = 0.30 * F_EXX (Safety factor ~2.0 vs 0.60*F_EXX ultimate)
  // AISC LRFD design strength = phi * 0.60 * F_EXX = 0.75 * 0.60 * F_EXX = 0.45 * F_EXX
  const awsNominalAllowableMpa = 0.3 * consumable.fExxMpa;
  const awsLrfdDesignLimitMpa = 0.45 * consumable.fExxMpa;

  // EN 1993-1-8 Directional Method for 45 deg fillet throat under longitudinal shear tau_parallel & bending sigma_bend:
  // sigma_perp = sigma_bend / sqrt(2), tau_perp = sigma_bend / sqrt(2)
  // => sigma_perp^2 + 3 * tau_perp^2 = 2 * sigma_bend^2
  // => equivalent von-Mises weld stress f_eq = sqrt(2 * sigma_bend^2 + 3 * tau_parallel^2)
  const ec3EquivalentStressMpa = Math.sqrt(
    2 * bendingStressMpa * bendingStressMpa +
      3 * directShearStressMpa * directShearStressMpa
  );
  const gammaM2 = 1.25;
  const ec3DesignLimitMpa = consumable.ec3FuMpa / (consumable.ec3BetaW * gammaM2);

  const safetyFactorAwsAsd =
    awsResultantStressMpa > 0 ? awsNominalAllowableMpa / awsResultantStressMpa : 99;
  const safetyFactorEc3 =
    ec3EquivalentStressMpa > 0 ? ec3DesignLimitMpa / ec3EquivalentStressMpa : 99;

  // Proportional load scaling (linear in F since both tau and sigma scale linearly with F)
  const maxSafeForceEc3Kn =
    ec3EquivalentStressMpa > 0
      ? (input.appliedLoadKn * ec3DesignLimitMpa) / ec3EquivalentStressMpa
      : 0;
  const maxSafeForceAwsAsdKn =
    awsResultantStressMpa > 0
      ? (input.appliedLoadKn * awsNominalAllowableMpa) / awsResultantStressMpa
      : 0;

  // Empirical Single-Sided / Tee Angular Shrinkage Distortion (Blodgett / Okerblom correlation)
  // Mild steel baseline: ~1.1 deg for a=4mm on T=6mm; scales roughly with (a^1.2 / T^1.5) * sqrt(passes) * matFactor
  const T = Math.max(1.0, input.plateThicknessMm);
  const rawAngularDeg =
    1.95 *
    consumable.distortionFactor *
    (Math.pow(a, 1.15) / Math.pow(T, 1.45)) *
    Math.sqrt(input.weldPassCount);
  // Symmetric double-sided / closed box welds cancel most angular pull (~20% residual imbalance)
  const symmetryFactor =
    input.jointConfig === 'single-fillet-shear'
      ? 1.0
      : input.jointConfig === 'double-fillet-shear' || input.jointConfig === 'clevis-bending-shear'
        ? 0.25
        : 0.15;
  const predictedAngularPullDeg = Math.min(8.5, Math.max(0.05, rawAngularDeg * symmetryFactor));
  // Pre-set equal and opposite before welding one side (or for double-sided, weld lighter offset first)
  const recommendedPreSetDeg =
    input.jointConfig === 'single-fillet-shear'
      ? predictedAngularPullDeg
      : rawAngularDeg; // per-side first-pass pull before second side balances it
  const preSetShimHeightMm =
    Math.max(10, input.distortionSpanMm) *
    Math.tan((recommendedPreSetDeg * Math.PI) / 180);

  const warnings: string[] = [];
  if (s > T + 1.0) {
    warnings.push(
      `Fillet leg (${s.toFixed(1)} mm) exceeds base plate thickness (${T.toFixed(1)} mm) — parent plate edge will melt back before achieving full throat; base plate yielding likely governs.`
    );
  }
  if (safetyFactorEc3 < 1.0 || safetyFactorAwsAsd < 1.0) {
    warnings.push(
      `Weld throat is OVERLOADED at ${input.appliedLoadKn.toFixed(1)} kN (EN 1993-1-8 SF=${safetyFactorEc3.toFixed(2)}, AWS ASD SF=${safetyFactorAwsAsd.toFixed(2)}). Increase leg size, weld length, or add side return wraps.`
    );
  } else if (safetyFactorEc3 < 1.25 || safetyFactorAwsAsd < 1.25) {
    warnings.push(
      `Tight weld margin (SF=${Math.min(safetyFactorEc3, safetyFactorAwsAsd).toFixed(2)}). Consider boxing the weld ends or stepping up 1 mm in fillet leg.`
    );
  }
  if (input.fillerId === '4043-alu' || input.fillerId === '5356-alu') {
    warnings.push(
      `6061-T6 Heat-Affected Zone (HAZ) softens to ~165–185 MPa as-welded. Size aluminium brackets/tabs using as-welded HAZ strength unless post-weld solution heat-treated & aged.`
    );
  }

  const status: WeldStrengthResult['status'] =
    safetyFactorEc3 < 1.0 || safetyFactorAwsAsd < 1.0
      ? 'overloaded'
      : safetyFactorEc3 < 1.3 || safetyFactorAwsAsd < 1.3
        ? 'marginal'
        : 'safe';

  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;

  const equations: VerifiedEquationItem[] = [
    {
      id: 'ws-throat-area',
      name: 'Effective Fillet Weld Throat & Group Section Modulus',
      formula:
        input.jointConfig === 'clevis-bending-shear'
          ? 'a = s / √2  ;  A_w = 2·a·L_eff  ;  Z_w = a·L_eff² / 3'
          : input.jointConfig === 'box-perimeter'
            ? 'a = s / √2  ;  A_w = 2a(B+H)  ;  Z_w = a·H·(H/3 + B)'
            : input.jointConfig === 'tube-perimeter'
              ? 'a = s / √2  ;  A_w = π·D·a  ;  Z_w = π·a·D² / 4'
              : 'a = s / √2  ;  A_w = n·a·L_eff',
      substitution: `s=${fmtL(s, 1)} → a=${fmtL(a, 2)}, L_eff=${fmtL(L_eff, 1)}`,
      resultDisplay: `A_w = ${totalThroatAreaMm2.toFixed(1)} mm²${sectionModulusZwMm3 > 0 ? ` · Z_w = ${sectionModulusZwMm3.toFixed(0)} mm³` : ''}`,
      standard: 'EN 1993-1-8 §4.5 / AWS D1.1',
      classification: 'analytical',
    },
    {
      id: 'ws-ec3-aws',
      name: 'Eurocode 3 Directional Throat Check & AWS Allowable Shear',
      formula: 'EN: √(2σ_bend² + 3τ_∥²) ≤ f_u / (β_w·γ_M2)  ;  AWS ASD: √(τ²+σ²) ≤ 0.30·F_EXX',
      substitution: `τ_∥=${directShearStressMpa.toFixed(1)} MPa, σ_bend=${bendingStressMpa.toFixed(1)} MPa, f_u=${consumable.ec3FuMpa}, β_w=${consumable.ec3BetaW}`,
      resultDisplay: `EN f_eq=${ec3EquivalentStressMpa.toFixed(1)} / ${ec3DesignLimitMpa.toFixed(1)} MPa (Max ${maxSafeForceEc3Kn.toFixed(1)} kN) · AWS Max ${maxSafeForceAwsAsdKn.toFixed(1)} kN`,
      standard: 'EN 1993-1-8 §4.5.3 / AISC J2-4',
      classification: 'standard',
    },
    {
      id: 'ws-preset-shim',
      name: 'Thermal Angular Shrinkage & Pre-Set Clamp Shim Height',
      formula: 'h_shim = L_span · tan(Δα_preset)',
      substitution: `L_span=${fmtL(input.distortionSpanMm, 1)}, Δα=${recommendedPreSetDeg.toFixed(2)}°`,
      resultDisplay: `Pre-set shim = ${fmtL(preSetShimHeightMm, 2)} (residual net pull ≈ ${predictedAngularPullDeg.toFixed(2)}°)`,
      standard: 'Blodgett Weld Distortion Mechanics',
      classification: 'calibrated',
    },
  ];

  return {
    consumable,
    throatMm: Number(a.toFixed(2)),
    effectiveLengthMm: Number(L_eff.toFixed(2)),
    totalThroatAreaMm2: Number(totalThroatAreaMm2.toFixed(1)),
    sectionModulusZwMm3: Number(sectionModulusZwMm3.toFixed(1)),
    directShearStressMpa: Number(directShearStressMpa.toFixed(2)),
    bendingStressMpa: Number(bendingStressMpa.toFixed(2)),
    awsResultantStressMpa: Number(awsResultantStressMpa.toFixed(2)),
    awsNominalAllowableMpa: Number(awsNominalAllowableMpa.toFixed(1)),
    awsLrfdDesignLimitMpa: Number(awsLrfdDesignLimitMpa.toFixed(1)),
    ec3EquivalentStressMpa: Number(ec3EquivalentStressMpa.toFixed(2)),
    ec3DesignLimitMpa: Number(ec3DesignLimitMpa.toFixed(1)),
    safetyFactorAwsAsd: Number(safetyFactorAwsAsd.toFixed(2)),
    safetyFactorEc3: Number(safetyFactorEc3.toFixed(2)),
    maxSafeForceEc3Kn: Number(maxSafeForceEc3Kn.toFixed(2)),
    maxSafeForceAwsAsdKn: Number(maxSafeForceAwsAsdKn.toFixed(2)),
    predictedAngularPullDeg: Number(predictedAngularPullDeg.toFixed(2)),
    recommendedPreSetDeg: Number(recommendedPreSetDeg.toFixed(2)),
    preSetShimHeightMm: Number(preSetShimHeightMm.toFixed(2)),
    warnings,
    status,
    equations,
  };
}
