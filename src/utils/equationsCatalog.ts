import {
  BracketDesignInput,
  BracketDesignResult,
  FastenerTorqueInput,
  FastenerTorqueResult,
  JointProfileInput,
  JointProfileResult,
  SheetBendInput,
  SheetBendResult,
  TubeBendInput,
  TubeBendResult,
  UnitSystem,
} from '../types/engineering';
import { getMaterialById } from '../data/materials';
import { RotaryDieCompleteAnalysis } from './rotaryDieSpringbackMath';
import { CncGcodeConfig, CncGcodeOutput } from './cncGcodePostProcessor';
import {
  FormingShaftAuditResult,
  FrameStructuralAuditResult,
  Iso286FitResult,
  PunchDieClearanceResult,
  ToolSteelHeatTreatResult,
} from './toolMakingEngineeringMath';

export type EquationClassification = 'analytical' | 'standard' | 'calibrated';

export interface VerifiedEquationItem {
  id: string;
  name: string;
  formula: string;
  substitution: string;
  resultDisplay: string;
  standard: string;
  classification: EquationClassification;
  note?: string;
}

const fmt = (val: number, decimals = 2): string =>
  Number.isFinite(val) ? val.toFixed(decimals) : '0';

// ============================================================================
// 1. SHEET METAL BENDING (DIN 6935 / GARDINER 1957 / AIR-BEND TONNAGE)
// ============================================================================

export function buildSheetBendEquations(
  input: SheetBendInput,
  result: SheetBendResult,
  unit: UnitSystem
): VerifiedEquationItem[] {
  const dec = unit === 'in' ? 3 : 2;
  const u = unit;
  const toMm = (v: number) => (unit === 'in' ? v * 25.4 : v);
  const t = Math.max(1e-6, input.thickness);
  const ri = Math.max(1e-6, input.insideRadius);
  const k = result.effectiveKFactor;
  const firstBend = result.bends[0];
  const angleDeg = firstBend?.bendAngleDeg ?? 90;
  const angleRad = (angleDeg * Math.PI) / 180;
  const ba = firstBend?.bendAllowance ?? 0;
  const ossb = firstBend?.outsideSetback ?? 0;
  const bd = firstBend?.bendDeduction ?? 0;
  const sbDeg = firstBend?.springbackDeg ?? 0;
  const sbScale = input.springbackScale ?? 1.0;

  const mat = getMaterialById(input.materialId);
  const utsMPa = input.materialId === 'custom' ? input.customUtsMPa : (mat?.utsMPa ?? 400);
  const yieldMPa = input.materialId === 'custom' ? input.customYieldMPa : (mat?.yieldMPa ?? 250);
  const modGPa = input.materialId === 'custom' ? input.customModulusGPa : (mat?.elasticModulusGPa ?? 200);
  const ePrimeMPa = (modGPa * 1000) / (1 - 0.3 * 0.3);
  const rMidMm = toMm(ri) + k * toMm(t);
  const gardinerX = (rMidMm * yieldMPa) / Math.max(1e-6, ePrimeMPa * toMm(t));
  const gardinerKs = Math.max(0.5, Math.min(1, 1 - 3 * gardinerX + 4 * Math.pow(gardinerX, 3)));

  const tMm = toMm(t);
  const vMm = Math.max(1e-6, toMm(result.usedVDie));
  const lenM = toMm(input.bendWidth) / 1000;
  const dieFactor = input.process === 'coin' ? 5.0 : input.process === 'bottom' ? 2.8 : 1.33;

  return [
    {
      id: 'sheet-k',
      name: 'Neutral Axis K-Factor',
      formula: 'K = 0.65 + 0.5·log₁₀(Rᵢ / T)  [DIN 6935 air-bend baseline]',
      substitution:
        input.kFactorMode === 'manual'
          ? `Manual / Coupon-calibrated K = ${fmt(k, 3)} (Rᵢ/T = ${fmt(ri / t, 2)})`
          : `Rᵢ/T = ${fmt(ri, dec)} / ${fmt(t, dec)} = ${fmt(ri / t, 2)} → K_eff`,
      resultDisplay: `K = ${fmt(k, 3)}`,
      standard: input.kFactorMode === 'manual' ? 'Shop Coupon Calibration' : 'DIN 6935',
      classification: input.kFactorMode === 'manual' ? 'calibrated' : 'standard',
    },
    {
      id: 'sheet-ba',
      name: 'Bend Allowance (BA)',
      formula: 'BA = (π / 180) · θ · (Rᵢ + K · T)',
      substitution: `(${fmt(angleRad, 4)} rad) × (${fmt(ri, dec)} + ${fmt(k, 3)} × ${fmt(t, dec)})`,
      resultDisplay: `${fmt(ba, dec)} ${u}`,
      standard: 'Exact Neutral-Axis Arc Geometry',
      classification: 'analytical',
    },
    {
      id: 'sheet-ossb-bd',
      name: 'Outside Setback (OSSB) & Bend Deduction (BD)',
      formula: 'OSSB = (Rᵢ + T) · tan(θ / 2)   |   BD = 2·OSSB − BA',
      substitution: `OSSB = (${fmt(ri + t, dec)})·tan(${fmt(angleDeg / 2, 1)}°) = ${fmt(ossb, dec)} ${u}  |  BD = 2(${fmt(ossb, dec)}) − ${fmt(ba, dec)}`,
      resultDisplay: `BD = ${fmt(bd, dec)} ${u}`,
      standard: 'Exact Sheet Metal Trigonometry',
      classification: 'analytical',
    },
    {
      id: 'sheet-springback',
      name: 'Plane-Strain Springback (Gardiner 1957)',
      formula: 'Kₛ = 1 − 3·(Rₘ·σᵧ / (E′·T)) + 4·(Rₘ·σᵧ / (E′·T))³   where E′ = E / (1 − ν²)',
      substitution: `X = (${fmt(rMidMm, 2)}×${fmt(yieldMPa, 0)}) / (${fmt(ePrimeMPa, 0)}×${fmt(tMm, 2)}) = ${fmt(gardinerX, 4)} → Kₛ = ${fmt(gardinerKs, 4)} (Scale ${fmt(sbScale, 2)}×)`,
      resultDisplay: `Δθ = +${fmt(sbDeg, 2)}° → Pull ${fmt(angleDeg + sbDeg, 1)}°`,
      standard: 'Gardiner (1957) Trans. ASME / Process Multiplier',
      classification: Math.abs(sbScale - 1) > 0.005 ? 'calibrated' : 'analytical',
    },
    {
      id: 'sheet-tonnage',
      name: 'Press Brake Forming Force',
      formula: 'F = (C_die · UTS · T² · L) / (1000 · V)   [kN]',
      substitution: `(${fmt(dieFactor, 2)} × ${fmt(utsMPa, 0)} MPa × ${fmt(tMm, 2)}² mm² × ${fmt(lenM * 1000, 1)} mm) / (1000 × ${fmt(vMm, 1)} mm)`,
      resultDisplay: `${fmt(result.totalTonnageKN, 1)} kN (${fmt(result.totalTonnageUS, 1)} US tons)`,
      standard: 'ISO / Press Brake Air-Bend Force Model',
      classification: 'standard',
      note: input.process === 'folder' ? 'Metal folder clamping/swing beam force applies instead of V-die air bending.' : undefined,
    },
  ];
}

// ============================================================================
// 2. ROTARY TUBE-BENDER DIE & ELASTIC-PLASTIC SPRINGBACK
// ============================================================================

export function buildRotaryDieEquations(
  analysis: RotaryDieCompleteAnalysis,
  unit: UnitSystem
): VerifiedEquationItem[] {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const d = unit === 'in' ? 3 : 2;
  const u = unit;
  const od = analysis.section.odMm;
  const t = analysis.section.wallMm;
  const id = analysis.section.idMm;
  const clr = analysis.die.clrMm;
  const I = analysis.section.momentOfInertiaMm4;
  const Zp = analysis.section.plasticSectionModulusMm3;
  const E = analysis.elasticModulusGPa * 1000;
  const sy = analysis.yieldMPa;
  const deltaKappa = (sy * Zp) / Math.max(1e-6, E * I);
  const frac = clr * deltaKappa;

  return [
    {
      id: 'rotary-i-zp',
      name: 'Hollow Circular Tube Section Properties (I & Zₚ)',
      formula: 'I = (π/64)·(OD⁴ − ID⁴)   |   Zₚ = (OD³ − ID³) / 6',
      substitution: `OD = ${fmt(od, 2)} mm, ID = ${fmt(id, 2)} mm → I = ${fmt(I, 0)} mm⁴, Zₚ = ${fmt(Zp, 0)} mm³`,
      resultDisplay: `Zₚ / I = ${fmt(Zp / Math.max(1e-6, I), 4)} mm⁻¹`,
      standard: 'Exact Solid Mechanics (Hollow Annulus)',
      classification: 'analytical',
    },
    {
      id: 'rotary-dkappa',
      name: 'Elastic-Plastic Curvature Recovery (Δκ)',
      formula: 'Δκ = Mₚ / (E · I) = (σᵧ · Zₚ) / (E · I)   |   Δθ/θ = CLR · Δκ',
      substitution: `(${fmt(sy, 0)} MPa × ${fmt(Zp, 0)} mm³) / (${fmt(E, 0)} MPa × ${fmt(I, 0)} mm⁴) = ${deltaKappa.toExponential(3)} mm⁻¹`,
      resultDisplay: `Theoretical Δθ/θ = ${fmt(frac * 100, 2)}% (Ks = ${fmt(analysis.springback.effectiveKs, 4)})`,
      standard: 'Elastic-Perfectly Plastic Beam Unloading',
      classification: Math.abs(analysis.springback.calibratedScale - 1) > 0.005 || Math.abs(analysis.springback.slackOffsetDeg) > 0.05 ? 'calibrated' : 'analytical',
    },
    {
      id: 'rotary-r-relaxed',
      name: 'Spring-Open Relaxed Radius',
      formula: 'R_relaxed = CLR / Kₛ   |   ΔR = R_relaxed − CLR',
      substitution: `${fmt(clr * s, d)} ${u} / ${fmt(analysis.springback.effectiveKs, 4)}`,
      resultDisplay: `${fmt(analysis.springback.springOpenRadiusMm * s, d)} ${u} (+${fmt(analysis.springback.radiusGrowthMm * s, d)} ${u})`,
      standard: 'Curvature Conservation (θ₁·R₁ = θ₂·R₂)',
      classification: 'analytical',
    },
    {
      id: 'rotary-thinning',
      name: 'Extrados Outer-Wall Thinning',
      formula: 't_min = t₀ · (1 − OD / (2·CLR + OD))   →   %Thin = (1 − t_min/t₀) × 100',
      substitution: `1 − ${fmt(od, 2)} / (2 × ${fmt(clr, 1)} + ${fmt(od, 2)})`,
      resultDisplay: `−${fmt(analysis.springback.extradosThinningPct, 1)}% extrados / +${fmt(analysis.springback.intradosThickeningPct, 1)}% intrados`,
      standard: 'Volume-Conserving Plane Bending Model',
      classification: 'analytical',
    },
    {
      id: 'rotary-die-blank',
      name: 'Rotary Die Blank Turning OD',
      formula: 'OD_blank = 2 · (CLR + 0.5·OD + Lip)',
      substitution: `2 × (${fmt(clr * s, d)} + ${fmt((od * 0.5) * s, d)} + ${fmt(analysis.die.tangentLipHeightMm * s, d)}) ${u}`,
      resultDisplay: `Ø${fmt(analysis.die.dieBlankOdMm * s, d)} ${u} (Groove R${fmt(analysis.die.grooveRadiusMm * s, d)})`,
      standard: 'Rotary Draw Tooling Geometry (+0.15 mm clearance)',
      classification: 'standard',
    },
  ];
}

// ============================================================================
// 3. TUBE BENDING (LRA / ARC / GAIN / THINNING)
// ============================================================================

export function buildTubeBendEquations(
  input: TubeBendInput,
  result: TubeBendResult,
  unit: UnitSystem
): VerifiedEquationItem[] {
  const dec = unit === 'in' ? 3 : 2;
  const u = unit;
  const b0 = result.bends[0];
  const clr = b0?.clr ?? input.centerlineRadius;
  const angleDeg = b0?.bendAngleDeg ?? 90;
  const arcLen = b0?.arcLength ?? 0;
  const setback = clr * Math.tan(((angleDeg * Math.PI) / 180) / 2);
  const gain = b0?.bendGain ?? 0;
  const sbDeg = b0?.springbackDeg ?? 0;

  return [
    {
      id: 'tube-arc',
      name: 'Centerline Bend Arc Length (L_arc)',
      formula: 'L_arc = CLR · θ_rad = CLR · (π / 180) · θ°',
      substitution: `${fmt(clr, dec)} ${u} × (π / 180) × ${fmt(angleDeg, 1)}°`,
      resultDisplay: `${fmt(arcLen, dec)} ${u}`,
      standard: 'Exact Circular Arc Geometry',
      classification: 'analytical',
    },
    {
      id: 'tube-setback-gain',
      name: 'Tangent Setback (T_sb) & Bend Gain',
      formula: 'T_sb = CLR · tan(θ / 2)   |   Gain = 2·T_sb − L_arc',
      substitution: `T_sb = ${fmt(clr, dec)}·tan(${fmt(angleDeg / 2, 1)}°) = ${fmt(setback, dec)} ${u}  |  Gain = 2(${fmt(setback, dec)}) − ${fmt(arcLen, dec)}`,
      resultDisplay: `Gain = ${fmt(gain, dec)} ${u}`,
      standard: 'Exact Tangent Intersection Geometry',
      classification: 'analytical',
    },
    {
      id: 'tube-thinning',
      name: 'Outer Fiber Elongation & Wall Thinning',
      formula: 'ε_out = (OD / 2) / CLR   |   %Thin ≈ (OD / (2·CLR + OD)) × 100',
      substitution: `D-Ratio = CLR/OD = ${fmt(result.clrOverDRatio, 2)}×D, Wall Factor = OD/t = ${fmt(result.dOverTRatio, 1)}`,
      resultDisplay: `−${fmt(result.outerWallThinningPct, 1)}% (t_min = ${fmt(result.minOuterWallThickness, dec)} ${u})`,
      standard: 'Tube Bending Mechanics / BendPro Guide',
      classification: 'analytical',
    },
    {
      id: 'tube-springback',
      name: 'Overbend Pull Compensation',
      formula: 'θ_pull = θ_target + Δθ_sb · K_cal + θ_slack',
      substitution: `${fmt(angleDeg, 1)}° + ${fmt(sbDeg, 2)}° (Scale ${(input.springbackScale ?? 1).toFixed(2)}×, Slack ${(input.baseSpringbackOffsetDeg ?? 0).toFixed(1)}°)`,
      resultDisplay: `Pull to ${fmt(b0?.overbendAngleDeg ?? angleDeg, 1)}°`,
      standard: 'Elastic Unloading + Empirical Calibration',
      classification:
        Math.abs((input.springbackScale ?? 1) - 1) > 0.005 || Math.abs(input.baseSpringbackOffsetDeg ?? 0) > 0.05
          ? 'calibrated'
          : 'standard',
    },
  ];
}

// ============================================================================
// 4. BRACKETS & GUSSETS (BEND ALLOWANCE + TEAR-OUT + PRESS FORCE)
// ============================================================================

export function buildBracketEquations(
  input: BracketDesignInput,
  result: BracketDesignResult,
  unit: UnitSystem
): VerifiedEquationItem[] {
  const dec = unit === 'in' ? 3 : 2;
  const u = unit;
  const toMm = (v: number) => (unit === 'in' ? v * 25.4 : v);
  const mat = getMaterialById(input.materialId);
  const utsMPa = mat?.utsMPa ?? 400;
  const tMm = toMm(input.thickness);
  const edgeClearMm = Math.max(0, toMm(result.minBoltEdgeMargin) - toMm(input.boltHoleDia) * 0.5);

  return [
    {
      id: 'bracket-ba',
      name: '90° Flange Bend Allowance & Deduction',
      formula: 'BA = (π / 2) · (Rᵢ + K · T)   |   BD = 2·(Rᵢ + T) − BA',
      substitution: `Rᵢ = ${fmt(input.insideBendRadius, dec)}, T = ${fmt(input.thickness, dec)}, K = ${fmt(result.effectiveKFactor, 3)}`,
      resultDisplay: `BA = ${fmt(result.bendAllowance, dec)} ${u}  |  BD = ${fmt(result.bendDeduction, dec)} ${u}`,
      standard: 'DIN 6935 Neutral-Axis Geometry',
      classification: 'analytical',
    },
    {
      id: 'bracket-tearout',
      name: 'Single-Bolt Edge Shear Tear-Out (2-Plane Shear)',
      formula: 'F_tear = 2 · (e − d/2) · T · τ_ult   where τ_ult ≈ 0.60 · UTS',
      substitution: `2 × ${fmt(edgeClearMm, 2)} mm × ${fmt(tMm, 2)} mm × (0.60 × ${fmt(utsMPa, 0)} MPa) / 1000`,
      resultDisplay: `${fmt(result.singleBoltTearoutKN, 1)} kN`,
      standard: 'Eurocode 3 / AISC J3.10 Shear Tear-Out',
      classification: 'standard',
    },
    {
      id: 'bracket-edge',
      name: 'Bolt-Center Edge Margin Ratio',
      formula: 'e / d ≥ 1.50 (minimum structural clearance)',
      substitution: `e = ${fmt(result.minBoltEdgeMargin, dec)} ${u} / d = ${fmt(input.boltHoleDia, dec)} ${u}`,
      resultDisplay: `${fmt(result.edgeMarginRatio, 2)}×D (${result.edgeMarginWarning ? 'BELOW 1.5×D' : 'PASS'})`,
      standard: 'AISC J3.4 / Motorsport Tab Practice',
      classification: 'standard',
    },
    {
      id: 'bracket-tonnage',
      name: 'Press Brake Bending Force',
      formula: 'F = (1.33 · UTS · T² · W) / (1000 · V_die)',
      substitution: `Width = ${fmt(toMm(input.width), 1)} mm, T = ${fmt(tMm, 2)} mm, UTS = ${fmt(utsMPa, 0)} MPa`,
      resultDisplay: `${fmt(result.pressBrakeForceKN, 1)} kN`,
      standard: 'Air-Bending 8×T V-Die Formula',
      classification: 'standard',
    },
  ];
}

// ============================================================================
// 5. JOINT PROFILING / FISHMOUTH SADDLE INTERSECTION
// ============================================================================

export function buildJointProfileEquations(
  input: JointProfileInput,
  result: JointProfileResult,
  unit: UnitSystem
): VerifiedEquationItem[] {
  const dec = unit === 'in' ? 3 : 2;
  const u = unit;
  const rb = input.branch.height * 0.5;
  const rm = input.main.height * 0.5;
  const alphaDeg = input.intersectionAngleDeg;

  return [
    {
      id: 'joint-perim',
      name: 'Branch Wrap-Around Circumference',
      formula:
        input.branch.shape === 'round'
          ? 'C = π · OD_branch'
          : 'C = ∮ √(dx² + dy²) ds   [Exact section perimeter]',
      substitution:
        input.branch.shape === 'round'
          ? `π × ${fmt(input.branch.height, dec)} ${u}`
          : `${input.branch.shape.toUpperCase()} ${fmt(input.branch.height, dec)} × ${fmt(input.branch.width, dec)} ${u}`,
      resultDisplay: `${fmt(result.branchPerimeter, dec)} ${u}`,
      standard: 'Exact Surface Development (1:1 Paper Wrap)',
      classification: 'analytical',
    },
    {
      id: 'joint-saddle',
      name: 'Cylindrical Saddle Intersection Curve z(φ)',
      formula: 'z(φ) = [√(Rₘ² − (R_b·sin φ + e)²) − R_b·cos φ·cos α] / sin α',
      substitution: `R_b = ${fmt(rb, dec)}, Rₘ = ${fmt(rm, dec)}, α = ${fmt(alphaDeg, 1)}°, offset e = ${fmt(input.lateralOffset, dec)} ${u}`,
      resultDisplay: `Cope Depth Span = ${fmt(result.cutDepthSpan, dec)} ${u}`,
      standard: 'Analytical Cylinder-Cylinder Surface Intersection',
      classification: 'analytical',
    },
    {
      id: 'joint-bevel',
      name: 'Wall-Thickness Inner-Contour Offset & Bevel',
      formula: 'β(φ) = atan2(z_outer(φ) − z_inner(φ), t_wall)',
      substitution: `Branch wall t = ${fmt(input.branch.wallThickness, dec)} ${u}, Root gap = ${fmt(input.rootGap, dec)} ${u}`,
      resultDisplay: `Bevel range ${fmt(result.minBevelDeg, 1)}° to ${fmt(result.maxBevelDeg, 1)}° (avg |β| = ${fmt(result.avgAbsBevelDeg, 1)}°)`,
      standard: 'AWS D1.1 / Tube Laser 5-Axis Bevel Geometry',
      classification: 'analytical',
    },
  ];
}

// ============================================================================
// 6. FASTENER TORQUE & ANGLE (ISO 898-1 / ASME B1.1 / VDI 2230)
// ============================================================================

export function buildTorqueEquations(
  input: FastenerTorqueInput,
  result: FastenerTorqueResult
): VerifiedEquationItem[] {
  const d = result.size.nominalDiaMm;
  const p = result.size.pitchMm;
  const As = result.size.stressAreaMm2;
  const isImperial = input.standard === 'imperial';

  return [
    {
      id: 'torque-as',
      name: 'Tensile Stress Area (Aₛ)',
      formula: isImperial
        ? 'Aₛ = (π/4)·(D − 0.9743/n)²   [ASME B1.1]'
        : 'Aₛ = (π/4)·(d − 0.9382·P)²   [ISO 898-1]',
      substitution: `D = ${fmt(d, 2)} mm, Pitch P = ${fmt(p, 3)} mm`,
      resultDisplay: `Aₛ = ${fmt(As, 2)} mm²`,
      standard: isImperial ? 'ASME B1.1 Unified Inch Threads' : 'ISO 898-1 Metric Fasteners',
      classification: 'standard',
    },
    {
      id: 'torque-preload',
      name: 'Target Axial Clamp Preload (Fᵢ)',
      formula: 'Fᵢ = (Util% / 100) · σ_proof · Aₛ   [kN]',
      substitution: `${input.targetUtilPct}% × ${result.grade.proofMPa} MPa × ${fmt(As, 2)} mm² / 1000`,
      resultDisplay: `${fmt(result.clampLoadKN, 1)} kN (${result.clampLoadLbf.toLocaleString()} lbf)`,
      standard: 'VDI 2230 / ISO 898-1 Proof Load Limit',
      classification: 'standard',
    },
    {
      id: 'torque-motosh',
      name: 'Tightening Torque (K-Factor / VDI 2230 Friction)',
      formula: 'T = K · D · Fᵢ   where K ≈ f(P, μ_thread, μ_underhead)',
      substitution: `K = ${fmt(result.nutFactorK, 3)} (μ_th = ${fmt(result.muThread, 3)}) × ${fmt(d, 2)} mm × ${fmt(result.clampLoadKN, 1)} kN`,
      resultDisplay: `${result.finalTorqueNm} N·m (${result.finalTorqueLbFt} lb-ft)`,
      standard: 'VDI 2230 / Motosh Torque-Tension Relation',
      classification: 'analytical',
    },
    {
      id: 'torque-stretch',
      name: 'Elastic Bolt Stretch & Angle Turn',
      formula: 'ΔL = (Fᵢ · L_grip) / (E · Aₛ)   |   θ° = 360 · (ΔL_eff / P)',
      substitution: `Grip L = ${fmt(input.gripLengthMm, 1)} mm, Pitch P = ${fmt(p, 3)} mm`,
      resultDisplay: `ΔL = ${fmt(result.boltStretchMm, 3)} mm → +${result.turnAngleDeg}° (${result.hexFlatsEquiv} hex flats)`,
      standard: 'Hooke’s Law + Helical Thread Lead Geometry',
      classification: 'analytical',
    },
  ];
}

// ============================================================================
// 7. CNC PLASMA / LASER G-CODE POST-PROCESSOR
// ============================================================================

export function buildCncGcodeEquations(
  config: CncGcodeConfig,
  output: CncGcodeOutput,
  unit: UnitSystem
): VerifiedEquationItem[] {
  const isIn = unit === 'in';
  const feedDisp = isIn
    ? `${fmt(config.cuttingFeedRateMmMin / 25.4, 1)} IPM`
    : `${fmt(config.cuttingFeedRateMmMin, 0)} mm/min`;
  const smallPct = config.smallHoleFeedPct ?? 60;
  const smallMaxDia = config.smallHoleMaxDiaMm ?? 25;
  const smallFeedMmMin = config.cuttingFeedRateMmMin * (smallPct / 100);
  const smallFeedDisp = isIn
    ? `${fmt(smallFeedMmMin / 25.4, 1)} IPM`
    : `${fmt(smallFeedMmMin, 0)} mm/min`;

  return [
    {
      id: 'cnc-kerf',
      name: 'Half-Kerf Path Compensation Offset',
      formula: 'Offset = Kerf / 2   (Outer +Kerf/2, Holes −Kerf/2)',
      substitution: `Kerf = ${fmt(config.kerfWidthMm, 2)} mm · Mode: ${config.kerfMode}`,
      resultDisplay: `±${fmt(config.kerfWidthMm * 0.5, 2)} mm`,
      standard: 'RS-274D / ISO 6983 Cutter Compensation',
      classification: 'analytical',
    },
    {
      id: 'cnc-smallhole',
      name: 'Small-Hole Feed Slowdown & THC Inhibit',
      formula: 'F_hole = F_cut × (Slowdown% / 100)   for Ø ≤ D_max',
      substitution: config.smallHoleEnabled
        ? `${feedDisp} × ${smallPct}% for holes ≤ ${fmt(smallMaxDia, 1)} mm (${output.smallHolesSlowedCount} hole(s))`
        : 'Disabled — all holes run at 100% cut feed',
      resultDisplay: config.smallHoleEnabled ? `${smallFeedDisp}` : feedDisp,
      standard: 'Hypertherm True Hole / CNC Plasma Best Practice',
      classification: 'standard',
    },
    {
      id: 'cnc-cycle',
      name: 'Total CNC Job Cycle Time',
      formula: 't_total = Σ(L_cut / F_seg) + N_pierce · t_dwell + L_rapid / F_rapid',
      substitution: `Cut ${fmt(output.totalCutDistanceMm, 0)} mm + ${output.totalPierceCount} pierces × ${fmt(config.pierceDelaySec, 2)} s + Rapid ${fmt(output.totalRapidDistanceMm, 0)} mm`,
      resultDisplay: `${output.totalJobTimeMinutes} min (Torch ${output.torchOnTimeMinutes} m · Rapid ${output.rapidTimeMinutes} m)`,
      standard: 'Exact Kinematic Path Integration',
      classification: 'analytical',
    },
    {
      id: 'cnc-commonline',
      name: 'Common-Line Deduplication & Micro-Tabs',
      formula: 'Saved Cut = Σ L_shared   (Adjacent colinear edges ≤ Kerf + 0.5 mm)',
      substitution: `Merged edges: ${output.commonLineEdgesMerged} · Micro-tabs inserted: ${output.microTabsInsertedCount}`,
      resultDisplay: `Saved ${fmt(output.commonLineSavedCutMm, 1)} mm cut path`,
      standard: 'Colinear Edge Overlap Detection',
      classification: 'analytical',
    },
  ];
}

// ============================================================================
// 8. TOOLMAKING METROLOGY, DIE CLEARANCE, FRAME DEFLECTION & HEAT-TREAT
// ============================================================================

export function buildToolMakingEngineeringEquations(
  fit: Iso286FitResult,
  punch: PunchDieClearanceResult,
  shaft: FormingShaftAuditResult,
  frame: FrameStructuralAuditResult,
  heatTreat: ToolSteelHeatTreatResult,
  unit: UnitSystem
): VerifiedEquationItem[] {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const d = unit === 'in' ? 4 : 3;
  const u = unit;

  return [
    {
      id: 'tm-iso286',
      name: 'ISO 286-2 Limits & Fits Clearance / Shrink-Fit ΔT',
      formula: 'C_min = EI_hole − es_shaft   |   ΔT = (|C_min| + 0.025 mm) / (α · D)',
      substitution: `${fit.fitId} @ Ø${fmt(fit.nominalMm * s, d)} ${u} (${fit.bandLabel}): Hole +${fit.holeUpperUm}/${fit.holeLowerUm} µm, Shaft ${fit.shaftUpperUm >= 0 ? '+' : ''}${fit.shaftUpperUm}/${fit.shaftLowerUm >= 0 ? '+' : ''}${fit.shaftLowerUm} µm`,
      resultDisplay: `${fit.minClearanceUm} to ${fit.maxClearanceUm} µm (${fit.fitClass})${fit.recommendedAssemblyTempC ? ` · Heat ~${fit.recommendedAssemblyTempC}°C` : ''}`,
      standard: 'ISO 286-2:2010 / Thermal Expansion α = 11.7×10⁻⁶ K⁻¹',
      classification: 'standard',
    },
    {
      id: 'tm-punch',
      name: 'Punch / Blanking Die Shear Force & Roof-Shear Relief',
      formula: 'F_flat = π · D · t · τ_u   |   F_sheared = F_flat · (p·t) / (p·t + h_shear)',
      substitution: `Perim ${fmt(punch.cutPerimeterMm * s, 2)} ${u} × τ_u ${punch.alloy.shearStrengthMPa} MPa · Clearance ${punch.alloy.clearancePerSidePct}%/side (${fmt(punch.clearancePerSideMm * s, d)} ${u})`,
      resultDisplay: `${punch.shearedForceKN} kN (${punch.shearedForceUsTons} US Tons) · Stripper ${punch.stripperForceKN} kN`,
      standard: 'SME Die Design Handbook / Machinery’s Handbook',
      classification: 'analytical',
    },
    {
      id: 'tm-shaft',
      name: 'Cantilever Forming Shaft Von Mises Stress & Tip Deflection',
      formula: 'σ_vM = √((F·L/Z)² + 3·(4F / 3A)²)   |   δ = F·L³ / (3·E·I)',
      substitution: `M = ${shaft.bendingMomentNm} Nm, I = ${shaft.momentOfInertiaMm4} mm⁴, σ_b = ${shaft.bendingStressMPa} MPa, τ = ${shaft.maxShearStressMPa} MPa`,
      resultDisplay: `FOS ${shaft.yieldSafetyFactor}× (${shaft.vonMisesStressMPa} MPa) · δ = ${fmt(shaft.tipDeflectionMm * s, d)} ${u}`,
      standard: 'Euler-Bernoulli Cantilever + Solid Circular Shear (4/3·F/A)',
      classification: 'analytical',
    },
    {
      id: 'tm-frame',
      name:
        frame.architecture === 'c-frame'
          ? 'C-Frame Jaw Opening Deflection (Castigliano + Timoshenko)'
          : 'H-Frame Press Bolster Midspan Deflection (Euler + Timoshenko)',
      formula:
        frame.architecture === 'c-frame'
          ? 'δ = 2FR³/(3EI) + Fe²H_t/(EI) + FH_t/(EA) + 2κFR/(GA)   |   σ = F/A + F·e/Z'
          : 'δ = FL³/(48EI) + κFL/(4GA)   |   σ_b = F·L / (4·Z)',
      substitution: `I = ${frame.momentOfInertiaMm4.toLocaleString()} mm⁴, Z = ${frame.sectionModulusMm3.toLocaleString()} mm³, κ = ${frame.shearFactorKappa}, M = ${frame.peakMomentNm} Nm`,
      resultDisplay: `δ = ${fmt(frame.totalDeflectionMm * s, d)} ${u} (${frame.stiffnessKNPerMm} kN/mm) · FOS ${frame.yieldSafetyFactor}×`,
      standard: 'Castigliano’s 2nd Theorem + Timoshenko Beam Theory',
      classification: 'analytical',
    },
    {
      id: 'tm-heattreat',
      name: 'Tool Steel Tempering Curve, Soak Time & Pre-Grind Allowance',
      formula: 't_soak = t_base + 1.0·s_mm   |   Stock/side = Decarb + 0.5·|ΔL_max| + 0.05 mm',
      substitution: `${heatTreat.spec.name} @ ${heatTreat.temperTempC} °C (Soak ${heatTreat.soakTimeMin} min, Decarb ${heatTreat.decarbSkinPerSideMm} mm)`,
      resultDisplay: `${heatTreat.expectedHrc} HRC · Grind Stock +${fmt(heatTreat.recommendedGrindAllowancePerSideMm * s, d)} ${u}/side`,
      standard: 'ASM Metals Handbook Vol. 4 / Uddeholm Tool Steel Data',
      classification: 'standard',
    },
  ];
}

