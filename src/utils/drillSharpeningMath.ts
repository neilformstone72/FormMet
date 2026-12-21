import { UnitSystem } from '../types/engineering';
import { VerifiedEquationItem } from './equationsCatalog';

export type DrillGrindMethod = 'four-facet-table' | 'bench-wheel-periphery' | 'inclined-v-block';

export type DrillSharpeningPresetId =
  | 'hss-118-general'
  | 'cobalt-135-stainless'
  | 'brass-118-zero-rake'
  | 'acrylic-90-zero-rake'
  | 'cast-140-heavy'
  | 'sheet-60-soft';

export interface DrillSharpeningInput {
  presetId: DrillSharpeningPresetId;
  drillDiaMm: number;
  pointAngleDeg: number; // Included point angle 2κ (60°–150°)
  primaryReliefDeg: number; // Primary lip clearance α1 (6°–18°)
  secondaryReliefDeg: number; // 4-facet secondary heel clearance α2 (18°–34°)
  webRatio: number; // Web thickness w / D (typically 0.14–0.22)
  grindMethod: DrillGrindMethod;
  wheelDiaMm: number; // Grinding wheel OD (e.g., 150 mm / 6" or 200 mm / 8")
  lipAsymmetryMm: number; // Optional diagnostic lip-length error ΔL to compute oversize hole error
  zeroRakeDubbing: boolean; // Stone a 0° rake flat on lips for brass/bronze/acrylic
}

export interface DrillSharpeningPreset {
  id: DrillSharpeningPresetId;
  label: string;
  materialGroup: string;
  summary: string;
  patch: Partial<DrillSharpeningInput>;
}

export const DRILL_SHARPENING_PRESETS: DrillSharpeningPreset[] = [
  {
    id: 'hss-118-general',
    label: '118° Standard HSS (Mild Steel & Aluminium)',
    materialGroup: 'Mild Steel / 6061 Alu / General',
    summary: 'Universal workshop twist-drill grind: 59° half-angle, 10° primary relief, 25° secondary heel for a 132° DIN 1412 chisel edge.',
    patch: {
      presetId: 'hss-118-general',
      pointAngleDeg: 118,
      primaryReliefDeg: 10,
      secondaryReliefDeg: 25,
      webRatio: 0.16,
      zeroRakeDubbing: false,
    },
  },
  {
    id: 'cobalt-135-stainless',
    label: '135° Heavy-Duty (Stainless, 4130 & Titanium)',
    materialGroup: '304/316 Stainless / 4130 Chromoly / Ti',
    summary: 'Flatter 135° point strengthens the outer lip corners and reduces walking on curved rollcage tube; stiffer 8° primary relief.',
    patch: {
      presetId: 'cobalt-135-stainless',
      pointAngleDeg: 135,
      primaryReliefDeg: 8,
      secondaryReliefDeg: 21,
      webRatio: 0.20,
      zeroRakeDubbing: false,
    },
  },
  {
    id: 'brass-118-zero-rake',
    label: '118° Zero-Rake Dubbed (Brass, Bronze & Copper)',
    materialGroup: 'Brass / SAE 660 Bronze / Copper',
    summary: 'Standard 118° point with a stoned 0° flat land on the lip face to stop spiral flutes hogging or snatching on breakthrough.',
    patch: {
      presetId: 'brass-118-zero-rake',
      pointAngleDeg: 118,
      primaryReliefDeg: 10,
      secondaryReliefDeg: 24,
      webRatio: 0.16,
      zeroRakeDubbing: true,
    },
  },
  {
    id: 'acrylic-90-zero-rake',
    label: '90° Zero-Rake (Acrylic, Polycarbonate & Delrin)',
    materialGroup: 'Acrylic / Lexan / Delrin / Plastics',
    summary: 'Steep 90° point with 14° generous relief and dubbed 0° rake prevents grabbing and cracking brittle sheet plastics.',
    patch: {
      presetId: 'acrylic-90-zero-rake',
      pointAngleDeg: 90,
      primaryReliefDeg: 14,
      secondaryReliefDeg: 28,
      webRatio: 0.15,
      zeroRakeDubbing: true,
    },
  },
  {
    id: 'cast-140-heavy',
    label: '140° Tough Alloy / Cast Iron Point',
    materialGroup: 'Cast Iron / Tough Alloy / Hardened',
    summary: 'Broad 140° point reduces corner chipping in abrasive cast iron and hard steels; pair with 8° primary & 20° secondary relief.',
    patch: {
      presetId: 'cast-140-heavy',
      pointAngleDeg: 140,
      primaryReliefDeg: 8,
      secondaryReliefDeg: 20,
      webRatio: 0.20,
      zeroRakeDubbing: false,
    },
  },
  {
    id: 'sheet-60-soft',
    label: '60° Soft Plastics & Wood-Composite Point',
    materialGroup: 'Soft Plastics / PTFE / Composites',
    summary: 'Sharp 60° point cleanly shears soft polymers without melting or pushing out the back face.',
    patch: {
      presetId: 'sheet-60-soft',
      pointAngleDeg: 60,
      primaryReliefDeg: 15,
      secondaryReliefDeg: 30,
      webRatio: 0.14,
      zeroRakeDubbing: true,
    },
  },
];

export function createDefaultDrillSharpeningInput(drillDiaMm = 10): DrillSharpeningInput {
  return {
    presetId: 'hss-118-general',
    drillDiaMm,
    pointAngleDeg: 118,
    primaryReliefDeg: 10,
    secondaryReliefDeg: 25,
    webRatio: 0.16,
    grindMethod: 'four-facet-table',
    wheelDiaMm: 200,
    lipAsymmetryMm: 0,
    zeroRakeDubbing: false,
  };
}

export interface DrillSharpeningResult {
  halfPointAngleDeg: number; // κ = 2κ / 2 (angle from wheel face to drill axis)
  wheelNormalSwingDeg: number; // 90° - κ (angle from wheel spindle axis / wheel normal)
  pointConeHeightMm: number; // h_p = D / (2 * tan κ)
  webThicknessMm: number; // w = webRatio * D
  cuttingLipLengthMm: number; // L_lip = sqrt(D² - w²) / (2 * sin κ)
  primaryLandWidthMm: number; // Recommended Facet 1 flat width behind lip (~0.28 * D)
  // Exact 3D 4-facet chisel edge geometry
  chiselEdgeAngleDeg: number; // ψ = 180° - atan(cos κ / tan α2) (DIN 1412 target: 120°–135°)
  chiselAcuteAngleDeg: number; // 180° - ψ
  chiselEdgeLengthMm: number; // w / sin(180° - ψ)
  chiselStatus: 'ideal' | 'shallow-drag' | 'steep-long';
  // Jig setup values for each method
  tableTiltPrimaryDeg: number; // Exact α1 on tilting rest table
  tableTiltSecondaryDeg: number; // Exact α2 on tilting rest table
  vBlockElevationPrimaryDeg: number; // Required V-groove upward elevation δ when using a level base block
  vBlockElevationSecondaryDeg: number;
  vBlockBaseSwingPrimaryDeg: number; // Horizontal swing φ needed on level base block so true half-point stays κ
  vBlockBaseSwingSecondaryDeg: number;
  // Bench grinder periphery contact geometry
  wheelContactHeightPrimaryMm: number; // h_c = R_w * sin(α1) above wheel spindle center
  wheelContactHeightSecondaryMm: number; // h_c2 = R_w * sin(α2)
  wheelHollowSagittaMm: number; // Concave dip across primary land on periphery wheel
  // Lip asymmetry & special geometry
  oversizeHoleErrorMm: number; // ΔD = ΔL * sin κ
  predictedHoleDiaMm: number; // D + ΔD
  dubbedFlatWidthMm: number; // Zero-rake flat width for brass/acrylic (0 if disabled)
  webThinningRecommended: boolean;
  thinnedWebTargetMm: number;
  warnings: string[];
  steps: Array<{ step: string; detail: string }>;
  equations: VerifiedEquationItem[];
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export function calculateDrillSharpening(
  input: DrillSharpeningInput,
  unit: UnitSystem = 'mm'
): DrillSharpeningResult {
  const D = Math.max(1.5, Math.min(50, input.drillDiaMm));
  const pointDeg = Math.max(60, Math.min(150, input.pointAngleDeg));
  const alpha1 = Math.max(5, Math.min(20, input.primaryReliefDeg));
  const alpha2 = Math.max(alpha1 + 6, Math.min(36, input.secondaryReliefDeg));
  const webRatio = Math.max(0.10, Math.min(0.28, input.webRatio));
  const wheelDia = Math.max(100, Math.min(350, input.wheelDiaMm));
  const asymMm = Math.max(0, Math.min(D * 0.2, input.lipAsymmetryMm));

  const kappaDeg = pointDeg / 2;
  const kappaRad = kappaDeg * DEG_TO_RAD;
  const wheelNormalSwingDeg = 90 - kappaDeg;

  const alpha1Rad = alpha1 * DEG_TO_RAD;
  const alpha2Rad = alpha2 * DEG_TO_RAD;

  // Exact point cone height (tip allowance): h_p = D / (2 tan κ)
  const pointConeHeightMm = D / (2 * Math.tan(kappaRad));
  const webThicknessMm = D * webRatio;
  const cuttingLipLengthMm =
    Math.sqrt(Math.max(0.01, D * D - webThicknessMm * webThicknessMm)) /
    (2 * Math.sin(kappaRad));
  const primaryLandWidthMm = Math.max(0.5, D * 0.28);

  // Exact 3D 4-facet chisel edge angle:
  // Intersection of secondary facets at half-point κ and secondary relief α2:
  // tan(ψ_acute) = cos(κ) / tan(α2)  ;  ψ = 180° - ψ_acute
  const chiselAcuteRad = Math.atan(Math.cos(kappaRad) / Math.tan(alpha2Rad));
  const chiselAcuteAngleDeg = chiselAcuteRad * RAD_TO_DEG;
  const chiselEdgeAngleDeg = 180 - chiselAcuteAngleDeg;
  const chiselEdgeLengthMm = webThicknessMm / Math.max(0.15, Math.sin(chiselAcuteRad));

  let chiselStatus: DrillSharpeningResult['chiselStatus'] = 'ideal';
  if (chiselEdgeAngleDeg < 118) {
    chiselStatus = 'shallow-drag';
  } else if (chiselEdgeAngleDeg > 138) {
    chiselStatus = 'steep-long';
  }

  // Exact compound angles for an Inclined V-Block sitting on a FLAT (level) table:
  // Given desired true half-point κ and true lip relief α:
  // sin(δ) = sin(κ) * sin(α)  and  cos(φ) = cos(κ) / cos(δ)
  // (Verify: cos(φ)*cos(δ) = cos(κ) ✓ and tan(δ)/sin(φ) = sin(κ)sin(α) / sqrt(cos²δ - cos²κ)
  //  = sin(κ)sin(α) / sqrt(1 - sin²κ sin²α - cos²κ) = sin(κ)sin(α) / (sin κ cos α) = tan(α) ✓!)
  const solveLevelVBlock = (alphaRad: number) => {
    const sinDelta = Math.min(0.95, Math.sin(kappaRad) * Math.sin(alphaRad));
    const deltaRad = Math.asin(sinDelta);
    const cosPhi = Math.max(-0.999, Math.min(0.999, Math.cos(kappaRad) / Math.cos(deltaRad)));
    const phiRad = Math.acos(cosPhi);
    return {
      elevationDeg: deltaRad * RAD_TO_DEG,
      swingDeg: phiRad * RAD_TO_DEG,
    };
  };

  const vb1 = solveLevelVBlock(alpha1Rad);
  const vb2 = solveLevelVBlock(alpha2Rad);

  // Bench grinder wheel periphery geometry
  const Rw = wheelDia / 2;
  const wheelContactHeightPrimaryMm = Rw * Math.sin(alpha1Rad);
  const wheelContactHeightSecondaryMm = Rw * Math.sin(alpha2Rad);
  const halfLand = Math.min(Rw * 0.9, primaryLandWidthMm / 2);
  const wheelHollowSagittaMm = Rw - Math.sqrt(Rw * Rw - halfLand * halfLand);

  // Lip-length asymmetry oversize hole error: ΔD = ΔL * sin(κ)
  const oversizeHoleErrorMm = asymMm * Math.sin(kappaRad);
  const predictedHoleDiaMm = D + oversizeHoleErrorMm;

  // Zero-rake brass/acrylic dubbed land width (~0.05 D clamped 0.25–1.0 mm)
  const dubbedFlatWidthMm = input.zeroRakeDubbing
    ? Math.max(0.25, Math.min(1.0, D * 0.05))
    : 0;

  const webThinningRecommended = D >= 10 || webThicknessMm >= 2.0;
  const thinnedWebTargetMm = Math.max(0.8, D * 0.10);

  const warnings: string[] = [];
  if (chiselStatus === 'shallow-drag') {
    warnings.push(
      `SHALLOW CHISEL EDGE (${chiselEdgeAngleDeg.toFixed(1)}° < 120°): Increase secondary clearance α₂ toward 24°–28° so the chisel edge cuts instead of rubbing with high thrust.`
    );
  } else if (chiselStatus === 'steep-long') {
    warnings.push(
      `EXCESSIVE CHISEL EDGE ANGLE (${chiselEdgeAngleDeg.toFixed(1)}° > 138°): Lower secondary clearance α₂ slightly (20°–25°) so the chisel edge does not elongate and weaken the point.`
    );
  }
  if (alpha1 < 7) {
    warnings.push(
      `LOW LIP RELIEF (${alpha1.toFixed(1)}°): Heel may rub behind the cutting edge at normal feed rates—increase primary relief to 8°–12°.`
    );
  } else if (alpha1 > 15 && pointDeg >= 118) {
    warnings.push(
      `HIGH LIP RELIEF (${alpha1.toFixed(1)}°): Thin cutting edge behind the lip may chip or chatter in steel—use 8°–12° for steel/stainless.`
    );
  }
  if (input.grindMethod === 'bench-wheel-periphery' && wheelHollowSagittaMm > 0.08) {
    warnings.push(
      `PERIPHERY HOLLOW-GRIND CURVATURE (${wheelHollowSagittaMm.toFixed(2)} mm dip on Ø${wheelDia} mm wheel): For Ø${D.toFixed(1)} mm bits, grind 4-facet flats on a flat diamond lap, belt platen, or cup-wheel face for crisp straight edges.`
    );
  }
  if (asymMm > 0.05) {
    warnings.push(
      `UNEQUAL LIP LENGTH DETECTED (ΔL = ${asymMm.toFixed(2)} mm): The longer lip sweeps a larger radius, cutting Ø${predictedHoleDiaMm.toFixed(2)} mm (+${oversizeHoleErrorMm.toFixed(2)} mm oversize) while overloading one flute.`
    );
  }
  if (webThinningRecommended) {
    warnings.push(
      `WEB THINNING RECOMMENDED (Web ${webThicknessMm.toFixed(2)} mm): On Ø${D.toFixed(1)} mm+ drills, thin the central chisel web down to ~${thinnedWebTargetMm.toFixed(1)} mm (10% D) on a dressed wheel corner to cut drill-press thrust nearly in half.`
    );
  }

  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 2)} in` : `${mm.toFixed(dec)} mm`;

  const steps: Array<{ step: string; detail: string }> =
    input.grindMethod === 'four-facet-table'
      ? [
          {
            step: '1. Set V-Guide & Primary Table Tilt',
            detail: `Set your miter/V-guide on the tilting rest to ${kappaDeg.toFixed(1)}° to the wheel face (${wheelNormalSwingDeg.toFixed(1)}° off wheel normal) and tilt the table down ${alpha1.toFixed(1)}°.`,
          },
          {
            step: '2. Grind Primary Facet 1 (Both Flutes)',
            detail: `Align cutting lip strictly horizontal (parallel to table surface). Touch lightly onto the wheel, rotate 180°, and repeat until both cutting lips measure exactly ${fmtL(cuttingLipLengthMm)} on your 1:1 gauge.`,
          },
          {
            step: '3. Tilt Table to Secondary Relief (Facet 2)',
            detail: `Steepen the table tilt to ${alpha2.toFixed(1)}° while keeping the V-guide at ${kappaDeg.toFixed(1)}°. Keep the cutting lip horizontal and grind the trailing heel on both sides until the Facet 1/2 ridge meets the center web—forming a crisp ${chiselEdgeAngleDeg.toFixed(1)}° chisel edge.`,
          },
          {
            step: input.zeroRakeDubbing
              ? '4. Stone Zero-Rake Flat & Cool Frequently'
              : '4. Inspect Symmetry & Cool Frequently',
            detail: input.zeroRakeDubbing
              ? `Touch the front face of each cutting lip with a fine oilstone parallel to the drill axis to create a ${fmtL(dubbedFlatWidthMm)} wide 0° flat land (prevents grabbing in brass/acrylic). Quench HSS often—never turn the edge straw/blue.`
              : `Verify ${pointDeg.toFixed(0)}° angle & equal lip lengths against the 1:1 gauge. Dip HSS in water every 1–2 seconds; never quench hot carbide.`,
          },
        ]
      : input.grindMethod === 'inclined-v-block'
        ? [
            {
              step: '1. Set Level Table V-Block for Primary Facet',
              detail: `On a flat horizontal table, use a V-block with ${vb1.elevationDeg.toFixed(1)}° upward shank incline swung to ${vb1.swingDeg.toFixed(1)}° from the wheel face (gives true ${kappaDeg.toFixed(1)}° half-point and ${alpha1.toFixed(1)}° lip relief).`,
            },
            {
              step: '2. Grind Equal Primary Lips',
              detail: `Align the cutting lip horizontally and touch both flutes equally until both lips measure ${fmtL(cuttingLipLengthMm)}.`,
            },
            {
              step: '3. Secondary Heel Clearance Pass',
              detail: `Switch to the ${vb2.elevationDeg.toFixed(1)}° secondary V-block (or add an angle shim) at ${vb2.swingDeg.toFixed(1)}° swing to clear the trailing heel right up to the web, forming a ${chiselEdgeAngleDeg.toFixed(1)}° chisel edge.`,
            },
            {
              step: '4. Gauge Check & Heat Control',
              detail: `Confirm equal lip length & ${pointDeg.toFixed(0)}° included angle on the printed 1:1 gauge. Keep HSS cool in water between light passes.`,
            },
          ]
        : [
            {
              step: '1. Dress Wheel & Set Rest Height',
              detail: `Dress your Ø${wheelDia} mm wheel flat and true. Position the drill lip contact point ${fmtL(wheelContactHeightPrimaryMm, 1)} above wheel spindle center (gives ${alpha1.toFixed(1)}° initial clearance) with drill axis at ${kappaDeg.toFixed(1)}° to the wheel face.`,
            },
            {
              step: '2. Smooth Conical Roll (No Heel Dip Below Center)',
              detail: `Start with the cutting lip horizontal on the wheel, then smoothly drop the shank while gently rolling clockwise ~15° toward the trailing heel—never lift the lip into the wheel.`,
            },
            {
              step: '3. Balance Both Flutes Equally',
              detail: `Rotate 180° and repeat with identical light pressure until both lips match at ${fmtL(cuttingLipLengthMm)} and the chisel edge sits around 125°–135°.`,
            },
            {
              step: '4. Verify on Gauge (Never Overheat)',
              detail: `Check ${pointDeg.toFixed(0)}° included angle & lip symmetry against the 1:1 gauge. Quench HSS frequently; a blue tip has lost its temper and must be ground back.`,
            },
          ];

  const equations: VerifiedEquationItem[] = [
    {
      id: 'drill-point-cone',
      name: 'Drill Point Cone Height & Cutting Lip Slant Length',
      formula: 'h_p = D / (2·tan κ)  ;  L_lip = √(D² − w²) / (2·sin κ)',
      substitution: `D=${D.toFixed(2)} mm, κ=${kappaDeg.toFixed(1)}°, w=${webThicknessMm.toFixed(2)} mm`,
      resultDisplay: `h_p = ${fmtL(pointConeHeightMm)} · L_lip = ${fmtL(cuttingLipLengthMm)}`,
      standard: 'DIN 1412 Exact Geometry',
      classification: 'analytical',
    },
    {
      id: 'drill-4facet-chisel',
      name: '4-Facet 3D Chisel Edge Angle & Length',
      formula: 'ψ = 180° − arctan(cos κ / tan α₂)  ;  L_c = w / sin(180° − ψ)',
      substitution: `κ=${kappaDeg.toFixed(1)}°, α₂=${alpha2.toFixed(1)}°, w=${webThicknessMm.toFixed(2)} mm`,
      resultDisplay: `ψ = ${chiselEdgeAngleDeg.toFixed(1)}° (Target 120°–135°) · L_c = ${fmtL(chiselEdgeLengthMm)}`,
      standard: 'Exact 3D Intersecting-Plane Vector Geometry',
      classification: 'analytical',
    },
    {
      id: 'drill-wheel-offset',
      name: 'Periphery Wheel Contact Height & Level V-Block Compound Angle',
      formula: 'h_c = R_w·sin α₁  ;  sin δ = sin κ·sin α₁, cos φ = cos κ / cos δ',
      substitution: `R_w=${Rw.toFixed(0)} mm, α₁=${alpha1.toFixed(1)}°, κ=${kappaDeg.toFixed(1)}°`,
      resultDisplay: `h_c = ${fmtL(wheelContactHeightPrimaryMm, 1)} · V-Block δ=${vb1.elevationDeg.toFixed(1)}° @ φ=${vb1.swingDeg.toFixed(1)}°`,
      standard: 'Cylindrical Wheel Tangency & Spherical Trigonometry',
      classification: 'analytical',
    },
    {
      id: 'drill-lip-asymmetry',
      name: 'Unequal Lip Length Hole Oversize Error',
      formula: 'ΔD_oversize = ΔL · sin κ  ;  D_hole = D + ΔD_oversize',
      substitution: `ΔL=${asymMm.toFixed(2)} mm, κ=${kappaDeg.toFixed(1)}°`,
      resultDisplay: `ΔD = +${fmtL(oversizeHoleErrorMm)} → Ø${fmtL(predictedHoleDiaMm)}`,
      standard: 'Eccentric Cutting Radius Mechanics',
      classification: 'analytical',
    },
  ];

  return {
    halfPointAngleDeg: Number(kappaDeg.toFixed(1)),
    wheelNormalSwingDeg: Number(wheelNormalSwingDeg.toFixed(1)),
    pointConeHeightMm: Number(pointConeHeightMm.toFixed(2)),
    webThicknessMm: Number(webThicknessMm.toFixed(2)),
    cuttingLipLengthMm: Number(cuttingLipLengthMm.toFixed(2)),
    primaryLandWidthMm: Number(primaryLandWidthMm.toFixed(2)),
    chiselEdgeAngleDeg: Number(chiselEdgeAngleDeg.toFixed(1)),
    chiselAcuteAngleDeg: Number(chiselAcuteAngleDeg.toFixed(1)),
    chiselEdgeLengthMm: Number(chiselEdgeLengthMm.toFixed(2)),
    chiselStatus,
    tableTiltPrimaryDeg: Number(alpha1.toFixed(1)),
    tableTiltSecondaryDeg: Number(alpha2.toFixed(1)),
    vBlockElevationPrimaryDeg: Number(vb1.elevationDeg.toFixed(1)),
    vBlockElevationSecondaryDeg: Number(vb2.elevationDeg.toFixed(1)),
    vBlockBaseSwingPrimaryDeg: Number(vb1.swingDeg.toFixed(1)),
    vBlockBaseSwingSecondaryDeg: Number(vb2.swingDeg.toFixed(1)),
    wheelContactHeightPrimaryMm: Number(wheelContactHeightPrimaryMm.toFixed(1)),
    wheelContactHeightSecondaryMm: Number(wheelContactHeightSecondaryMm.toFixed(1)),
    wheelHollowSagittaMm: Number(wheelHollowSagittaMm.toFixed(3)),
    oversizeHoleErrorMm: Number(oversizeHoleErrorMm.toFixed(2)),
    predictedHoleDiaMm: Number(predictedHoleDiaMm.toFixed(2)),
    dubbedFlatWidthMm: Number(dubbedFlatWidthMm.toFixed(2)),
    webThinningRecommended,
    thinnedWebTargetMm: Number(thinnedWebTargetMm.toFixed(2)),
    warnings,
    steps,
    equations,
  };
}

// ============================================================================
// 1:1 CAM DXF EXPORT — MULTI-ANGLE DRILL POINT & REST-ANGLE INSPECTION GAUGE
// ============================================================================

export function buildDrillSharpeningGaugeDxf(
  input: DrillSharpeningInput,
  result: DrillSharpeningResult
): string {
  // Pocket stainless/alu/brass inspection gauge: 100 mm × 56 mm with 3 precision V-notches:
  // Top-left: 118° notch (depth 12 mm), Top-right: 135° notch (depth 10 mm),
  // Bottom-center: active custom angle (or 90° if active is 118/135) notch!
  const W = 100;
  const H = 56;

  const vHalfSpan = (includedDeg: number, depth: number) =>
    depth * Math.tan((includedDeg / 2) * DEG_TO_RAD);

  const topLeftAngle = 118;
  const topLeftDepth = 11;
  const topLeftCx = 28;
  const topLeftHalf = vHalfSpan(topLeftAngle, topLeftDepth);

  const topRightAngle = 135;
  const topRightDepth = 8;
  const topRightCx = 74;
  const topRightHalf = vHalfSpan(topRightAngle, topRightDepth);

  const bottomAngle =
    Math.abs(input.pointAngleDeg - 118) > 1 && Math.abs(input.pointAngleDeg - 135) > 1
      ? input.pointAngleDeg
      : 90;
  const bottomDepth = bottomAngle <= 95 ? 14 : 9;
  const bottomCx = 50;
  const bottomHalf = Math.min(26, vHalfSpan(bottomAngle, bottomDepth));

  // Closed CCW perimeter of the gauge plate (0,0 at bottom-left)
  const pts: Array<{ x: number; y: number }> = [
    { x: 0, y: 0 },
    { x: bottomCx - bottomHalf, y: 0 },
    { x: bottomCx, y: bottomDepth },
    { x: bottomCx + bottomHalf, y: 0 },
    { x: W, y: 0 },
    { x: W, y: H },
    { x: topRightCx + topRightHalf, y: H },
    { x: topRightCx, y: H - topRightDepth },
    { x: topRightCx - topRightHalf, y: H },
    { x: topLeftCx + topLeftHalf, y: H },
    { x: topLeftCx, y: H - topLeftDepth },
    { x: topLeftCx - topLeftHalf, y: H },
    { x: 0, y: H },
  ];

  // Second piece below gauge: Exact 1:1 Grinder Rest Angle Triangle for active κ
  // Right triangle with hypotenuse 75 mm: horizontal leg along wheel face, vertical leg normal to wheel face.
  // Angle between hypotenuse and horizontal leg (wheel face) = exact κ!
  const kappaRad = result.halfPointAngleDeg * DEG_TO_RAD;
  const hyp = 75;
  const legAlongWheel = hyp * Math.cos(kappaRad);
  const legPerpWheel = hyp * Math.sin(kappaRad);
  const wedgeY0 = -Math.ceil(legPerpWheel + 16);
  const wedgePts: Array<{ x: number; y: number }> = [
    { x: 0, y: wedgeY0 },
    { x: legAlongWheel, y: wedgeY0 },
    { x: 0, y: wedgeY0 + legPerpWheel },
  ];

  let dxf =
    `0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n` +
    `0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLAYER\n70\n3\n` +
    `0\nLAYER\n2\nCUT_OUTER\n70\n0\n62\n7\n6\nCONTINUOUS\n` +
    `0\nLAYER\n2\nETCH_MARKS\n70\n0\n62\n3\n6\nCONTINUOUS\n` +
    `0\nLAYER\n2\nTEXT_NOTES\n70\n0\n62\n5\n6\nCONTINUOUS\n` +
    `0\nENDTAB\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n`;

  const addPoly = (polyPts: Array<{ x: number; y: number }>, layer = 'CUT_OUTER') => {
    dxf += `0\nPOLYLINE\n8\n${layer}\n66\n1\n70\n1\n`;
    for (const p of polyPts) {
      dxf += `0\nVERTEX\n8\n${layer}\n10\n${p.x.toFixed(3)}\n20\n${p.y.toFixed(3)}\n30\n0.0\n`;
    }
    dxf += `0\nSEQEND\n`;
  };

  addPoly(pts, 'CUT_OUTER');
  // 5 mm keyring hole at left center
  dxf += `0\nCIRCLE\n8\nCUT_OUTER\n10\n9.000\n20\n28.000\n30\n0.000\n40\n2.500\n`;

  // Etch 1 mm lip-length graduation ticks along the left bevel of the 118° notch
  const leftSlopeDx = -topLeftHalf;
  const leftSlopeDy = topLeftDepth;
  const leftSlopeLen = Math.hypot(leftSlopeDx, leftSlopeDy);
  const ux = leftSlopeDx / leftSlopeLen;
  const uy = leftSlopeDy / leftSlopeLen;
  // Inward perpendicular toward plate body
  const nx = uy;
  const ny = -ux;
  for (let mm = 2; mm <= Math.floor(leftSlopeLen) - 1; mm += 2) {
    const px = topLeftCx + ux * mm;
    const py = H - topLeftDepth + uy * mm;
    const tickLen = mm % 5 === 0 ? 2.8 : 1.6;
    dxf += `0\nLINE\n8\nETCH_MARKS\n10\n${px.toFixed(3)}\n20\n${py.toFixed(3)}\n30\n0.0\n11\n${(px + nx * tickLen).toFixed(3)}\n21\n${(py + ny * tickLen).toFixed(3)}\n31\n0.0\n`;
  }

  // Labels on gauge
  dxf += `0\nTEXT\n8\nTEXT_NOTES\n10\n22\n20\n39\n30\n0\n40\n3.5\n1\n118 DEG\n`;
  dxf += `0\nTEXT\n8\nTEXT_NOTES\n10\n67\n20\n42\n30\n0\n40\n3.5\n1\n135 DEG\n`;
  dxf += `0\nTEXT\n8\nTEXT_NOTES\n10\n43\n20\n17\n30\n0\n40\n3.5\n1\n${bottomAngle.toFixed(0)} DEG\n`;
  dxf += `0\nTEXT\n8\nTEXT_NOTES\n10\n18\n20\n27\n30\n0\n40\n2.8\n1\nFORMMETAL DRILL GAUGE · 1:1 MM\n`;

  // Add Grinder Rest Setting Triangle below
  addPoly(wedgePts, 'CUT_OUTER');
  dxf += `0\nTEXT\n8\nTEXT_NOTES\n10\n4\n20\n${(wedgeY0 + 5).toFixed(1)}\n30\n0\n40\n3.0\n1\nREST GUIDE: ${result.halfPointAngleDeg.toFixed(1)} DEG TO WHEEL FACE (${result.wheelNormalSwingDeg.toFixed(1)} DEG NORMAL)\n`;

  dxf += `0\nENDSEC\n0\nEOF\n`;
  return dxf;
}

// ============================================================================
// PRINTABLE 1:1 SCALE GAUGE TEMPLATE & 4-FACET SHOP SETUP SHEET (HTML)
// ============================================================================

function escHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildDrillSharpeningShopSheetHtml(
  input: DrillSharpeningInput,
  result: DrillSharpeningResult,
  unit: UnitSystem
): string {
  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 2)} in` : `${mm.toFixed(dec)} mm`;

  const vHalfSpan = (includedDeg: number, depth: number) =>
    depth * Math.tan((includedDeg / 2) * DEG_TO_RAD);

  const W = 100;
  const H = 56;
  const tlD = 11;
  const tlH = vHalfSpan(118, tlD);
  const trD = 8;
  const trH = vHalfSpan(135, trD);
  const botAng =
    Math.abs(input.pointAngleDeg - 118) > 1 && Math.abs(input.pointAngleDeg - 135) > 1
      ? input.pointAngleDeg
      : 90;
  const botD = botAng <= 95 ? 14 : 9;
  const botH = Math.min(26, vHalfSpan(botAng, botD));

  // SVG uses Y-down (0 at top, H at bottom) in exact mm units!
  const gaugePath = [
    `M 0 0`,
    `L ${(28 - tlH).toFixed(2)} 0`,
    `L 28 ${tlD.toFixed(2)}`,
    `L ${(28 + tlH).toFixed(2)} 0`,
    `L ${(74 - trH).toFixed(2)} 0`,
    `L 74 ${trD.toFixed(2)}`,
    `L ${(74 + trH).toFixed(2)} 0`,
    `L ${W} 0`,
    `L ${W} ${H}`,
    `L ${(50 + botH).toFixed(2)} ${H}`,
    `L 50 ${(H - botD).toFixed(2)}`,
    `L ${(50 - botH).toFixed(2)} ${H}`,
    `L 0 ${H} Z`,
  ].join(' ');

  // 1:1 Protractor reference ray for active half-point angle κ
  const rayLen = 46;
  const kappaRad = result.halfPointAngleDeg * DEG_TO_RAD;
  const rayX = 12 + rayLen * Math.sin(kappaRad);
  const rayY = 52 - rayLen * Math.cos(kappaRad);

  const stepsHtml = result.steps
    .map(
      (s) =>
        `<div class="step"><strong>${escHtml(s.step)}:</strong> ${escHtml(s.detail)}</div>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8" />
<title>FormMetal — 1:1 Drill Sharpening Gauge &amp; 4-Facet Setup Sheet</title>
<style>
  @page { size: A4 portrait; margin: 14mm; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; margin: 0; padding: 16px; font-size: 11.5px; }
  h1 { font-size: 16px; margin: 0 0 4px 0; }
  .meta { color: #475569; margin: 0 0 12px 0; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 14px; }
  .kpi { border: 1px solid #cbd5e1; border-radius: 5px; padding: 7px 9px; }
  .kpi .lbl { font-size: 9.5px; color: #64748b; text-transform: uppercase; }
  .kpi .val { font-size: 13.5px; font-weight: 700; font-family: monospace; margin-top: 2px; }
  .template-box { border: 1px dashed #64748b; padding: 12px; margin: 12px 0; background: #fff; }
  .template-title { font-weight: 700; font-size: 11px; margin-bottom: 6px; color: #0f172a; }
  .step { margin-bottom: 6px; line-height: 1.45; }
  .note { background: #fffbeb; border: 1px solid #fcd34d; padding: 8px 10px; border-radius: 5px; margin-top: 10px; color: #78350f; }
  @media print { body { padding: 0; } }
</style></head><body>
  <h1>FormMetal — Drill Bit Sharpening Jig &amp; 1:1 Point Gauge</h1>
  <p class="meta">Ø${escHtml(fmtL(input.drillDiaMm, 2))} Twist Drill · ${input.pointAngleDeg.toFixed(0)}° Point (κ = ${result.halfPointAngleDeg}°) · Primary Relief ${result.tableTiltPrimaryDeg}° · Secondary Heel ${result.tableTiltSecondaryDeg}° · Chisel Edge ψ = ${result.chiselEdgeAngleDeg}°</p>
  <div class="grid">
    <div class="kpi"><div class="lbl">Half-Point / Normal Swing</div><div class="val">${result.halfPointAngleDeg}° / ${result.wheelNormalSwingDeg}°</div></div>
    <div class="kpi"><div class="lbl">Primary / Secondary Tilt</div><div class="val">${result.tableTiltPrimaryDeg}° / ${result.tableTiltSecondaryDeg}°</div></div>
    <div class="kpi"><div class="lbl">Point Height / Lip Length</div><div class="val">${escHtml(fmtL(result.pointConeHeightMm))} / ${escHtml(fmtL(result.cuttingLipLengthMm))}</div></div>
    <div class="kpi"><div class="lbl">Chisel Edge (DIN 120–135°)</div><div class="val">${result.chiselEdgeAngleDeg}° (${escHtml(fmtL(result.chiselEdgeLengthMm))})</div></div>
  </div>

  <div class="template-box">
    <div class="template-title">1:1 PRINTABLE CUT-OUT GAUGE &amp; REST PROTRACTOR (PRINT AT 100% / ACTUAL SIZE — CHECK 50 MM BAR WITH RULER)</div>
    <div style="display:flex; gap:18px; align-items:flex-start; flex-wrap:wrap;">
      <svg width="102mm" height="68mm" viewBox="-1 -1 102 68" xmlns="http://www.w3.org/2000/svg">
        <path d="${gaugePath}" fill="#f8fafc" stroke="#0f172a" stroke-width="0.45" />
        <circle cx="9" cy="28" r="2.5" fill="#ffffff" stroke="#0f172a" stroke-width="0.35" />
        <text x="28" y="18" text-anchor="middle" font-family="monospace" font-size="3.6" font-weight="700" fill="#0f172a">118°</text>
        <text x="74" y="15" text-anchor="middle" font-family="monospace" font-size="3.6" font-weight="700" fill="#0f172a">135°</text>
        <text x="50" y="39" text-anchor="middle" font-family="monospace" font-size="3.6" font-weight="700" fill="#0f172a">${botAng.toFixed(0)}°</text>
        <text x="50" y="29" text-anchor="middle" font-family="monospace" font-size="2.8" fill="#475569">FORMMETAL 1:1 DRILL GAUGE</text>
        <!-- Exact 50.0 mm printer calibration bar -->
        <line x1="0" y1="62" x2="50" y2="62" stroke="#dc2626" stroke-width="0.5" />
        <line x1="0" y1="60" x2="0" y2="64" stroke="#dc2626" stroke-width="0.45" />
        <line x1="50" y1="60" x2="50" y2="64" stroke="#dc2626" stroke-width="0.45" />
        <text x="25" y="65.8" text-anchor="middle" font-family="monospace" font-size="2.7" fill="#dc2626">50.0 mm SCALE CHECK</text>
      </svg>

      <svg width="68mm" height="62mm" viewBox="0 0 68 62" xmlns="http://www.w3.org/2000/svg">
        <rect x="0.5" y="0.5" width="67" height="61" fill="#f8fafc" stroke="#94a3b8" stroke-width="0.35" />
        <line x1="12" y1="6" x2="12" y2="54" stroke="#0f172a" stroke-width="0.8" />
        <text x="9" y="30" text-anchor="middle" font-family="monospace" font-size="2.8" fill="#0f172a" transform="rotate(-90 9 30)">WHEEL FACE</text>
        <line x1="12" y1="52" x2="62" y2="52" stroke="#94a3b8" stroke-width="0.35" stroke-dasharray="1.5 1.2" />
        <line x1="12" y1="52" x2="${rayX.toFixed(2)}" y2="${rayY.toFixed(2)}" stroke="#2563eb" stroke-width="0.7" />
        <text x="36" y="13" text-anchor="middle" font-family="monospace" font-size="3.2" font-weight="700" fill="#1d4ed8">κ = ${result.halfPointAngleDeg}° TO FACE</text>
        <text x="38" y="57.5" text-anchor="middle" font-family="monospace" font-size="2.7" fill="#475569">(${result.wheelNormalSwingDeg}° OFF WHEEL NORMAL)</text>
      </svg>
    </div>
  </div>

  <h2 style="font-size:13px; margin:10px 0 6px 0;">Step-by-Step Grinding Sequence</h2>
  ${stepsHtml}

  <div class="note"><strong>Grinding Safety &amp; Temper Control:</strong> Wear eye protection, dress the wheel true, keep the tool rest gap &le; 2 mm from the wheel periphery, and quench HSS drills in cool water every 1–2 seconds so the cutting lip never turns straw or blue (softened temper). Never quench hot solid-carbide bits.</div>
</body></html>`;
}
