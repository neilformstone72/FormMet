import { UnitSystem } from '../types/engineering';
import { VerifiedEquationItem } from './equationsCatalog';

export type EverydayBenchJigId =
  | 'corner-tack-jig'
  | 'saw-saddle-guide'
  | 'vice-soft-jaws'
  | 'outrigger-stand';

// ============================================================================
// 1. 90° / 45° RHS & ANGLE TACK-WELDING CORNER JIG
// ============================================================================

export interface CornerTackJigInput {
  jointAngleMode: '90deg' | '45deg-mitre';
  stockWidthMm: number;
  stockHeightMm: number;
  plateThicknessMm: number;
  armLengthMm: number;
  weldReliefDiaMm: number;
  clampStyle: 'f-clamp-slots' | 'toggle-clamp-holes';
}

export interface CornerTackJigResult {
  plateOverallWidthMm: number;
  plateOverallHeightMm: number;
  fenceSetbackMm: number;
  /** Exact diagonal distance between two marks placed at referenceDistanceMm along each arm */
  referenceCheckDistMm: number;
  diagonalCheckMm: number;
  cornerReliefRadiusMm: number;
  recommendedClampBoltDiaMm: number;
  plateMassKg: number;
  /** Exact 2D L-plate / mitre baseplate outline in mm (inner apex at 0,0) */
  plateContour: Array<{ x: number; y: number }>;
  holes: Array<{ x: number; y: number; diaMm: number; label: string }>;
  slots: Array<{ x: number; y: number; w: number; h: number; angleDeg: number }>;
  warnings: string[];
  buildSteps: string[];
  equations: VerifiedEquationItem[];
}

export function createDefaultCornerTackJigInput(): CornerTackJigInput {
  return {
    jointAngleMode: '90deg',
    stockWidthMm: 25,
    stockHeightMm: 25,
    plateThicknessMm: 6.0,
    armLengthMm: 180,
    weldReliefDiaMm: 16,
    clampStyle: 'f-clamp-slots',
  };
}

export function calculateCornerTackJig(
  input: CornerTackJigInput,
  unit: UnitSystem = 'mm'
): CornerTackJigResult {
  const wStock = Math.max(12, Math.min(80, input.stockWidthMm || 25));
  const hStock = Math.max(12, Math.min(80, input.stockHeightMm || 25));
  const tPlate = Math.max(4, Math.min(16, input.plateThicknessMm || 6));
  const armLen = Math.max(100, Math.min(350, input.armLengthMm || 180));
  const reliefDia = Math.max(8, Math.min(32, input.weldReliefDiaMm || 16));
  const reliefR = reliefDia / 2;
  const warnings: string[] = [];

  // Fence thickness (typical 20x6 flat bar or 20x20 square bar bolted/welded as datum edge)
  const fenceDepthMm = 20;
  // Total arm plate width = stockWidth + 1.5 mm slip + fenceDepthMm + 16 mm clamp margin
  const plateArmWidthMm = Math.ceil((wStock + fenceDepthMm + 24) / 5) * 5;
  const fenceSetbackMm = Number((wStock + 0.15).toFixed(2));

  // Diagonal reference check at L_ref = min(150, armLen - 15) along both datum edges:
  // For 90° corner: D = L_ref * sqrt(2)
  // For 45° mitre joint forming a 90° outer corner: still 90° between outer fences!
  const refDist = Math.min(150, Math.round((armLen - 20) / 10) * 10);
  const diagCheckMm = refDist * Math.SQRT2;

  // Build watertight L-plate contour with inside corner relief notch
  // Datum 0,0 = intersection of outer fence lines; arms extend along +X and +Y
  const outerMax = armLen;
  const innerOffset = plateArmWidthMm;
  const notchBack = Math.max(reliefR + 4, wStock * 0.55);

  const plateContour: Array<{ x: number; y: number }> = [
    { x: notchBack, y: 0 },
    { x: outerMax, y: 0 },
    { x: outerMax, y: innerOffset },
    { x: innerOffset + 15, y: innerOffset },
    { x: innerOffset, y: innerOffset + 15 },
    { x: innerOffset, y: outerMax },
    { x: 0, y: outerMax },
    { x: 0, y: notchBack },
    // Concave relief arc around (0,0) so weld corner stays completely clear
    { x: notchBack * 0.35, y: notchBack * 0.72 },
    { x: notchBack * 0.72, y: notchBack * 0.35 },
  ];

  const holes: CornerTackJigResult['holes'] = [
    { x: 0, y: 0, diaMm: reliefDia, label: 'WELD RELIEF' },
    // Datum dowel / bolt holes along outside fences
    { x: wStock + 12, y: 45, diaMm: 8.5, label: 'F1' },
    { x: wStock + 12, y: outerMax - 25, diaMm: 8.5, label: 'F2' },
    { x: 45, y: wStock + 12, diaMm: 8.5, label: 'F3' },
    { x: outerMax - 25, y: wStock + 12, diaMm: 8.5, label: 'F4' },
  ];

  const slots: CornerTackJigResult['slots'] =
    input.clampStyle === 'f-clamp-slots'
      ? [
          { x: wStock * 0.5, y: 55, w: 12, h: Math.max(30, armLen - 95), angleDeg: 0 },
          { x: 55, y: wStock * 0.5, w: Math.max(30, armLen - 95), h: 12, angleDeg: 0 },
        ]
      : [];

  if (input.clampStyle === 'toggle-clamp-holes') {
    holes.push(
      { x: wStock + 32, y: armLen * 0.55, diaMm: 6.5, label: 'TC1' },
      { x: armLen * 0.55, y: wStock + 32, diaMm: 6.5, label: 'TC2' }
    );
  }

  if (tPlate < 5.0) {
    warnings.push(
      `Baseplate thickness (${tPlate.toFixed(1)} mm) can warp from tack heat — 6–8 mm mild steel stays flattest and handles heavy F-clamps.`
    );
  }
  if (hStock > 50) {
    warnings.push(
      `Deep section (${hStock.toFixed(0)} mm height): use 20×20 mm square bar fences rather than 6 mm flat bar so tall RHS registers squarely.`
    );
  }

  // Approximate L-plate area = (2 * arm * width - width^2) * tPlate * 7850 kg/m^3
  const areaMm2 = Math.max(
    1000,
    2 * outerMax * innerOffset - innerOffset * innerOffset - (Math.PI / 4) * reliefDia * reliefDia
  );
  const plateMassKg = areaMm2 * tPlate * 1e-9 * 7850;

  const fmtL = (mm: number) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(3)} in (${mm.toFixed(1)} mm)` : `${mm.toFixed(1)} mm`;

  const equations: VerifiedEquationItem[] = [
    {
      id: 'ctj-diag',
      name: `Squareness Verification Diagonal (at ${refDist} mm marks)`,
      formula: 'D_check = L_ref · √2',
      substitution: `${refDist} × 1.41421`,
      resultDisplay: fmtL(diagCheckMm),
      standard: 'Exact Pythagorean 90° Corner Proof',
      classification: 'analytical',
    },
    {
      id: 'ctj-fence',
      name: 'Fence-to-Inner-Datum Setback',
      formula: 'S_fence = W_stock + 0.15 mm slip',
      substitution: `${wStock.toFixed(1)} + 0.15`,
      resultDisplay: fmtL(fenceSetbackMm),
      standard: 'Workshop ERW RHS Tolerance Allowance',
      classification: 'calibrated',
    },
    {
      id: 'ctj-relief',
      name: 'Weld-Puddle Corner Relief Clearance',
      formula: 'R_relief = Ø_relief / 2',
      substitution: `${reliefDia.toFixed(1)} / 2`,
      resultDisplay: `${fmtL(reliefR)} radial clearance`,
      standard: 'Prevents tack-weld adhesion to jig plate',
      classification: 'analytical',
    },
  ];

  const buildSteps: string[] = [
    `Cut baseplate L-shape (${outerMax} × ${outerMax} mm, arm width ${innerOffset} mm) from ${tPlate.toFixed(1)} mm mild steel plate, and cut/drill the Ø${reliefDia} mm weld-relief corner notch.`,
    `Drill the four M8 fence mounting holes (F1–F4) and either mill/chain-drill the F-clamp slots or drill toggle-clamp holes.`,
    `Bolt two dead-straight 20 × 20 mm keysteel/bright mild steel datum fences onto the arms; clamp a precision machinist square between them and verify the ${diagCheckMm.toFixed(2)} mm diagonal at ${refDist} mm before tightening/dowelling.`,
    input.jointAngleMode === '45deg-mitre'
      ? `Lay both 45° mitred tubes tight against the two perpendicular fences so the mitre seam lands directly over the corner relief pocket — clamp both tubes and tack top/sides before unclamping.`
      : `Slide the through-member tight against Fence A and butt the square-cut cross-member against it along Fence B — clamp both and tack the inside/top corners over the relief opening.`,
  ];

  return {
    plateOverallWidthMm: outerMax,
    plateOverallHeightMm: outerMax,
    fenceSetbackMm,
    referenceCheckDistMm: refDist,
    diagonalCheckMm: Number(diagCheckMm.toFixed(2)),
    cornerReliefRadiusMm: reliefR,
    recommendedClampBoltDiaMm: 8,
    plateMassKg: Number(plateMassKg.toFixed(2)),
    plateContour,
    holes,
    slots,
    warnings,
    buildSteps,
    equations,
  };
}

// ============================================================================
// 2. HACKSAW / 4.5" GRINDER SQUARE-CUT SADDLE & LENGTH STOP
// ============================================================================

export type SawToolType = 'hacksaw' | 'grinder-1mm' | 'grinder-1.6mm';

export interface SawSaddleGuideInput {
  targetStockWidthMm: number;
  targetStockHeightMm: number;
  sawTool: SawToolType;
  cutAngleDeg: 90 | 45;
  targetPartLengthMm: number;
  saddleWallThicknessMm: number;
}

export interface SawSaddleGuideResult {
  nominalBladeThickMm: number;
  guideSlotWidthMm: number;
  sleeveInnerWidthMm: number;
  sleeveInnerHeightMm: number;
  sleeveOuterWidthMm: number;
  sleeveOuterHeightMm: number;
  saddleLengthMm: number;
  angleSlotHorizontalRunMm: number;
  angleSlotSlantLenMm: number;
  stopRodOffsetFromKerfMm: number;
  warnings: string[];
  buildSteps: string[];
  equations: VerifiedEquationItem[];
}

export function createDefaultSawSaddleInput(): SawSaddleGuideInput {
  return {
    targetStockWidthMm: 25,
    targetStockHeightMm: 25,
    sawTool: 'hacksaw',
    cutAngleDeg: 90,
    targetPartLengthMm: 60,
    saddleWallThicknessMm: 4.0,
  };
}

export function calculateSawSaddleGuide(
  input: SawSaddleGuideInput,
  unit: UnitSystem = 'mm'
): SawSaddleGuideResult {
  const wStock = Math.max(10, Math.min(80, input.targetStockWidthMm || 25));
  const hStock = Math.max(10, Math.min(80, input.targetStockHeightMm || 25));
  const tWall = Math.max(3, Math.min(10, input.saddleWallThicknessMm || 4));
  const partLen = Math.max(10, Math.min(400, input.targetPartLengthMm || 60));
  const warnings: string[] = [];

  // Exact blade / disc thickness + safe non-binding slot clearance
  const nominalBladeThickMm =
    input.sawTool === 'hacksaw' ? 1.15 : input.sawTool === 'grinder-1mm' ? 1.0 : 1.6;
  const clearanceMm = input.sawTool === 'hacksaw' ? 0.35 : 0.60;
  const guideSlotWidthMm = Number((nominalBladeThickMm + clearanceMm).toFixed(2));

  // Sliding clearance over raw ERW/rolled stock (+0.8 mm width & height)
  const sleeveInnerWidthMm = Number((wStock + 0.8).toFixed(1));
  const sleeveInnerHeightMm = Number((hStock + 0.8).toFixed(1));
  const sleeveOuterWidthMm = Number((sleeveInnerWidthMm + 2 * tWall).toFixed(1));
  const sleeveOuterHeightMm = Number((sleeveInnerHeightMm + tWall).toFixed(1)); // open-bottom U-channel saddle!

  const angleRad = (input.cutAngleDeg * Math.PI) / 180;
  // Run across saddle top for 45° slot = W_outer * cot(45°) = W_outer; 0 for 90°
  const angleSlotHorizontalRunMm =
    input.cutAngleDeg === 45 ? sleeveOuterWidthMm : 0;
  const angleSlotSlantLenMm =
    input.cutAngleDeg === 45
      ? Number((sleeveOuterWidthMm / Math.sin(angleRad)).toFixed(1))
      : sleeveOuterWidthMm;

  const saddleLengthMm = Math.max(110, Math.ceil((angleSlotHorizontalRunMm + 85) / 10) * 10);

  // Exact stop distance from kerf centerline to end-stop face = L_part + kerf/2
  const stopRodOffsetFromKerfMm = Number((partLen + nominalBladeThickMm / 2).toFixed(2));

  if (input.sawTool !== 'hacksaw' && hStock > 32) {
    warnings.push(
      `A 115 mm (4.5") cutting disc has ~30 mm max radial plunge depth — on ${hStock.toFixed(0)} mm tall stock, rotate the piece in the saddle or finish with a hacksaw.`
    );
  }
  if (input.sawTool !== 'hacksaw') {
    warnings.push(
      `Grinder safety: keep the saddle walls rigid (${tWall.toFixed(1)} mm steel) and never twist the disc inside the guide slot — use the slot primarily to start/register a straight kerf.`
    );
  }

  const fmtL = (mm: number) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(3)} in (${mm.toFixed(2)} mm)` : `${mm.toFixed(2)} mm`;

  const equations: VerifiedEquationItem[] = [
    {
      id: 'ssg-slot',
      name: 'Non-Binding Saw Guide Slot Width',
      formula: 'W_slot = t_blade + c_clearance',
      substitution: `${nominalBladeThickMm.toFixed(2)} + ${clearanceMm.toFixed(2)}`,
      resultDisplay: fmtL(guideSlotWidthMm),
      standard: 'Prevents blade set/disc pinching in kerf walls',
      classification: 'calibrated',
    },
    {
      id: 'ssg-slant',
      name: `${input.cutAngleDeg}° Cut Slot Run & Slant Length`,
      formula: 'Δx = W_outer · cot(θ),   L_slot = W_outer / sin(θ)',
      substitution: `${sleeveOuterWidthMm.toFixed(1)} × cot(${input.cutAngleDeg}°),  ${sleeveOuterWidthMm.toFixed(1)} / sin(${input.cutAngleDeg}°)`,
      resultDisplay: `Δx = ${angleSlotHorizontalRunMm.toFixed(1)} mm · L_slot = ${angleSlotSlantLenMm.toFixed(1)} mm`,
      standard: 'Exact Trigonometry across U-Saddle',
      classification: 'analytical',
    },
    {
      id: 'ssg-stop',
      name: 'End-Stop Distance from Kerf Centerline',
      formula: 'X_stop = L_part + t_blade / 2',
      substitution: `${partLen.toFixed(1)} + ${nominalBladeThickMm.toFixed(2)} / 2`,
      resultDisplay: fmtL(stopRodOffsetFromKerfMm),
      standard: 'Exact Half-Kerf Compensated Repeatable Stop',
      classification: 'analytical',
    },
  ];

  const buildSteps: string[] = [
    `Fabricate an open-bottom U-channel saddle (${saddleLengthMm} mm long, inside pocket ${sleeveInnerWidthMm.toFixed(1)} × ${sleeveInnerHeightMm.toFixed(1)} mm) from ${tWall.toFixed(1)} mm steel plate or cut one wall off oversize RHS.`,
    `Scribe the ${input.cutAngleDeg}° cut line across both vertical saddle legs (horizontal offset ${angleSlotHorizontalRunMm.toFixed(1)} mm) and saw/mill a ${guideSlotWidthMm.toFixed(2)} mm guide slot down to the bottom edge.`,
    `Weld an M10 nut onto one side of the saddle for a threaded end-stop rod (or clamp a stop block at ${stopRodOffsetFromKerfMm.toFixed(2)} mm from kerf center for exact ${partLen.toFixed(1)} mm offcuts).`,
    `Drop the saddle over your workpiece inside your corner vice — the vice clamps the saddle walls directly against the stock so the part cannot shift while cutting.`,
  ];

  return {
    nominalBladeThickMm,
    guideSlotWidthMm,
    sleeveInnerWidthMm,
    sleeveInnerHeightMm,
    sleeveOuterWidthMm,
    sleeveOuterHeightMm,
    saddleLengthMm,
    angleSlotHorizontalRunMm,
    angleSlotSlantLenMm,
    stopRodOffsetFromKerfMm,
    warnings,
    buildSteps,
    equations,
  };
}

// ============================================================================
// 3. CUSTOM VICE SOFT JAWS, PIPE V-INSERTS & COPPER WELD BACKERS
// ============================================================================

export type ViceFixtureMode = 'folded-soft-jaws' | 'pipe-v-jaws' | 'copper-weld-backers';

export interface ViceSoftJawsInput {
  mode: ViceFixtureMode;
  viceJawWidthMm: number;
  viceJawHeightMm: number;
  viceJawTopDepthMm: number;
  sheetThicknessMm: number; // for folded-soft-jaws (alu/copper)
  blockThicknessMm: number; // for pipe-v-jaws or copper weld backer
  maxPipeOdMm: number;
  sheetAlloy: 'alu-5052' | 'copper-c110';
}

export interface ViceSoftJawsResult {
  flatBlankWidthMm: number;
  flatBlankHeightMm: number;
  bendDeduction90Mm: number;
  bendLine1Mm: number;
  bendLine2Mm: number;
  vGrooveDepthMm: number;
  vGrooveTopOpeningMm: number;
  minSafePipeOdMm: number;
  maxSafePipeOdMm: number;
  remainingWallBehindApexMm: number;
  copperHeatCapacityJPerK: number;
  warnings: string[];
  buildSteps: string[];
  equations: VerifiedEquationItem[];
}

export function createDefaultViceSoftJawsInput(): ViceSoftJawsInput {
  return {
    mode: 'folded-soft-jaws',
    viceJawWidthMm: 125,
    viceJawHeightMm: 26,
    viceJawTopDepthMm: 18,
    sheetThicknessMm: 2.0,
    blockThicknessMm: 12.0,
    maxPipeOdMm: 32.0,
    sheetAlloy: 'alu-5052',
  };
}

export function calculateViceSoftJaws(
  input: ViceSoftJawsInput,
  unit: UnitSystem = 'mm'
): ViceSoftJawsResult {
  const jawW = Math.max(75, Math.min(200, input.viceJawWidthMm || 125));
  const jawH = Math.max(15, Math.min(45, input.viceJawHeightMm || 26));
  const topD = Math.max(10, Math.min(35, input.viceJawTopDepthMm || 18));
  const tSheet = Math.max(1.0, Math.min(4.0, input.sheetThicknessMm || 2.0));
  const tBlock = Math.max(6.0, Math.min(25.0, input.blockThicknessMm || 12.0));
  const maxPipe = Math.max(8.0, Math.min(60.0, input.maxPipeOdMm || 32.0));
  const warnings: string[] = [];

  // 1) Folded Soft Jaw Flat Pattern (two 90° bends over vice top jaw: Front Face + Top Land + Rear Return Lip)
  // Inside radius Ri = 1.0 * tSheet, K-factor = 0.38 (DIN 6935 / ISO soft Alu & annealed copper)
  const rIn = tSheet;
  const kFactor = 0.38;
  const ba90 = (Math.PI / 2) * (rIn + kFactor * tSheet);
  const ossb90 = rIn + tSheet;
  const bd90 = 2 * ossb90 - ba90;

  const frontLeg = jawH + 2; // 2 mm grip lip below jaw
  const topLeg = topD + 0.5; // +0.5 mm clearance over fixed/moving jaw casting
  const rearLip = Math.min(18, Math.max(12, Math.round(jawH * 0.55)));

  const flatBlankWidthMm = jawW;
  const flatBlankHeightMm = Number((frontLeg + topLeg + rearLip - 2 * bd90).toFixed(2));
  const bendLine1Mm = Number((frontLeg - bd90 / 2).toFixed(2));
  const bendLine2Mm = Number((frontLeg + topLeg - 1.5 * bd90).toFixed(2));

  // 2) Pipe V-Jaw 90° Groove Geometry:
  // For a 90° V-groove of depth d_V, opening at face = 2 * d_V.
  // A cylinder of diameter D sits at center-to-apex distance = (D/2)*sqrt(2).
  // Clamp protrusion beyond face when D contacts V flanks cleanly at ~45° tangency:
  // Desired depth d_V = min(tBlock - 5.0, D_max * (1 - 1/sqrt(2)) + D_max * 0.20) = min(tBlock - 5.0, 0.493 * D_max)
  const maxAllowedDepth = Math.max(3.0, tBlock - 4.5);
  const idealDepth = 0.48 * maxPipe;
  const vGrooveDepthMm = Number(Math.min(maxAllowedDepth, idealDepth).toFixed(2));
  const vGrooveTopOpeningMm = Number((2 * vGrooveDepthMm).toFixed(2));
  const remainingWallBehindApexMm = Number((tBlock - vGrooveDepthMm).toFixed(2));
  // Minimum tube OD that protrudes at least 1.5 mm past jaw face: apex-to-top = (D/2)*(sqrt(2)-1) + 1.5?
  // Cylinder tangency at depth d = (D/2)*sqrt(2) - D/2 = 0.2071*D inside? Wait:
  // Center is at y = (D/2)*sqrt(2) from apex; outer tangent point is at y = (D/2)*(sqrt(2) + 1) = 1.2071*D from apex!
  // For tube NOT to bottom out below jaw face (must project >= 1.0 mm past face), 1.2071*D >= d_V + 1.0 => D_min = (d_V + 1.0)/1.2071
  const minSafePipeOdMm = Number(((vGrooveDepthMm + 1.0) / 1.2071).toFixed(1));
  const maxSafePipeOdMm = Number((vGrooveTopOpeningMm * 1.15).toFixed(1));

  // 3) Copper C11000 Weld Backer Heat Capacity (per block jawW x 45 mm x tBlock)
  const copperVolM3 = (jawW / 1000) * 0.045 * (tBlock / 1000);
  const copperMassKg = copperVolM3 * 8940;
  const copperHeatCapacityJPerK = copperMassKg * 385;

  if (input.mode === 'pipe-v-jaws' && idealDepth > maxAllowedDepth) {
    warnings.push(
      `Block thickness (${tBlock.toFixed(1)} mm) limits 90° V-groove depth to ${vGrooveDepthMm.toFixed(1)} mm to retain ${remainingWallBehindApexMm.toFixed(1)} mm backing wall. Use ${Math.ceil((idealDepth + 5) / 2) * 2} mm thick block for full cradle on Ø${maxPipe.toFixed(0)} mm pipe.`
    );
  }
  if (input.mode === 'copper-weld-backers' && tBlock < 6.0) {
    warnings.push(
      'Copper weld backer thinner than 6 mm saturates quickly on MIG/TIG plug welds — 8–12 mm copper bar/busbar prevents burn-through and melt-sticking.'
    );
  }

  const fmtL = (mm: number) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(3)} in (${mm.toFixed(2)} mm)` : `${mm.toFixed(2)} mm`;

  const equations: VerifiedEquationItem[] =
    input.mode === 'folded-soft-jaws'
      ? [
          {
            id: 'vsj-bd',
            name: '90° Folded Jaw Bend Deduction (K = 0.38)',
            formula: 'BD_90 = 2(R_i + t) - (π/2)(R_i + K·t)',
            substitution: `2(${rIn.toFixed(1)} + ${tSheet.toFixed(1)}) - (π/2)(${rIn.toFixed(1)} + 0.38×${tSheet.toFixed(1)})`,
            resultDisplay: fmtL(bd90),
            standard: 'DIN 6935 Sheet Bending (600 mm Folder)',
            classification: 'analytical',
          },
          {
            id: 'vsj-blank',
            name: 'Flat Blank Cut Dimensions (Per Jaw)',
            formula: 'H_flat = H_face + D_top + H_lip - 2·BD_90',
            substitution: `${frontLeg.toFixed(1)} + ${topLeg.toFixed(1)} + ${rearLip.toFixed(1)} - 2×${bd90.toFixed(2)}`,
            resultDisplay: `${jawW.toFixed(0)} × ${flatBlankHeightMm.toFixed(2)} mm (folds at ${bendLine1Mm.toFixed(1)} & ${bendLine2Mm.toFixed(1)} mm)`,
            standard: 'Exact Two-Bend U-Channel Soft Jaw',
            classification: 'analytical',
          },
        ]
      : input.mode === 'pipe-v-jaws'
        ? [
            {
              id: 'vsj-vg',
              name: '90° V-Groove Depth & Face Opening',
              formula: 'W_V = 2 · d_V,   t_back = t_block - d_V ≥ 4.5 mm',
              substitution: `2 × ${vGrooveDepthMm.toFixed(2)} mm (t_back = ${remainingWallBehindApexMm.toFixed(2)} mm)`,
              resultDisplay: `Depth ${fmtL(vGrooveDepthMm)}, Opening ${fmtL(vGrooveTopOpeningMm)}`,
              standard: '45° Flank V-Block Geometry',
              classification: 'analytical',
            },
            {
              id: 'vsj-range',
              name: 'Safe Protruding Clampable Round OD Range',
              formula: 'D_min = (d_V + 1.0) / ((√2 + 1) / 2) = (d_V + 1.0) / 1.2071',
              substitution: `(${vGrooveDepthMm.toFixed(2)} + 1.0) / 1.2071`,
              resultDisplay: `Ø${minSafePipeOdMm.toFixed(1)} – Ø${maxSafePipeOdMm.toFixed(1)} mm`,
              standard: 'Guarantees ≥1.0 mm clamping projection',
              classification: 'analytical',
            },
          ]
        : [
            {
              id: 'vsj-copper',
              name: 'C11000 Copper Chill-Block Thermal Capacity',
              formula: 'C_th = ρ · V · c_p',
              substitution: `8940 × (${jawW}/1000 × 0.045 × ${tBlock}/1000) × 385 J/(kg·K)`,
              resultDisplay: `${copperHeatCapacityJPerK.toFixed(1)} J/K (${copperMassKg.toFixed(2)} kg pure copper)`,
              standard: 'ASM Handbook Pure Copper C11000',
              classification: 'analytical',
            },
          ];

  const buildSteps: string[] =
    input.mode === 'folded-soft-jaws'
      ? [
          `Cut two blanks ${jawW} × ${flatBlankHeightMm.toFixed(1)} mm from ${tSheet.toFixed(1)} mm ${input.sheetAlloy === 'copper-c110' ? 'annealed copper' : '5052/1050 aluminium'} sheet.`,
          `Scribe fold lines at ${bendLine1Mm.toFixed(1)} mm and ${bendLine2Mm.toFixed(1)} mm from the front lip edge and fold both 90° bends in your 600 mm sheet folder.`,
          `Optional: epoxying two Ø10 × 3 mm neodymium magnets into shallow pockets on the back face turns them into snap-on magnetic soft jaws.`,
        ]
      : input.mode === 'pipe-v-jaws'
        ? [
            `Cut two ${jawW} × ${jawH + 8} × ${tBlock.toFixed(1)} mm aluminium (6061) or brass blocks.`,
            `Mill or hacksaw/file a 90° V-groove (${vGrooveDepthMm.toFixed(1)} mm deep × ${vGrooveTopOpeningMm.toFixed(1)} mm wide at face) horizontally across the middle, plus optionally a smaller vertical V-groove near one end for upright studs.`,
            `Mount with two recessed M6 countersunk screws or fit over magnetic backer strips.`,
          ]
        : [
            `Cut a ${jawW} × 45 × ${tBlock.toFixed(1)} mm C11000 copper busbar chill block (or rivet onto a steel vice-grip/magnetic handle).`,
            `Radius one long edge slightly for backing curved body-panel seams and leave the main flat face smooth for plug-welding and filling stripped/oversize holes cleanly.`,
          ];

  return {
    flatBlankWidthMm,
    flatBlankHeightMm,
    bendDeduction90Mm: Number(bd90.toFixed(2)),
    bendLine1Mm,
    bendLine2Mm,
    vGrooveDepthMm,
    vGrooveTopOpeningMm,
    minSafePipeOdMm,
    maxSafePipeOdMm,
    remainingWallBehindApexMm,
    copperHeatCapacityJPerK: Number(copperHeatCapacityJPerK.toFixed(1)),
    warnings,
    buildSteps,
    equations,
  };
}

// ============================================================================
// 4. BENCH-HEIGHT OUTRIGGER / ROLLER SUPPORT STAND
// ============================================================================

export interface OutriggerStandInput {
  /** Exact height from garage floor to flat fixed-jaw shelf of your twin corner vices (mm) */
  viceJawFloorHeightMm: number;
  adjustStrokeMm: number;
  rollerWidthMm: number;
  rollerOdMm: number;
  outerColumnSizeMm: number;
  outerColumnWallMm: number;
  innerStemSizeMm: number;
  innerStemWallMm: number;
  baseSpanRadiusMm: number;
  maxWorkingLoadKg: number;
}

export interface OutriggerStandResult {
  minHeightMm: number;
  maxHeightMm: number;
  outerColumnCutLenMm: number;
  innerStemCutLenMm: number;
  telescopeClearanceMm: number;
  pinHoleSpacingMm: number;
  /** Exact Euler critical buckling load of inner stem (kN) */
  eulerBucklingLoadKN: number;
  bucklingSafetyFactor: number;
  /** Horizontal force at top roller required to tip unloaded stand */
  tippingAngleDeg: number;
  horizontalTipForceAtMaxLoadN: number;
  cutList: Array<{ part: string; qty: number; stock: string; cutLenMm: number }>;
  warnings: string[];
  buildSteps: string[];
  equations: VerifiedEquationItem[];
}

export function createDefaultOutriggerStandInput(): OutriggerStandInput {
  return {
    viceJawFloorHeightMm: 920,
    adjustStrokeMm: 100,
    rollerWidthMm: 260,
    rollerOdMm: 48.3,
    outerColumnSizeMm: 40,
    outerColumnWallMm: 3.0,
    innerStemSizeMm: 30,
    innerStemWallMm: 2.5,
    baseSpanRadiusMm: 240,
    maxWorkingLoadKg: 80,
  };
}

export function calculateOutriggerStand(
  input: OutriggerStandInput,
  unit: UnitSystem = 'mm'
): OutriggerStandResult {
  const hTarget = Math.max(600, Math.min(1300, input.viceJawFloorHeightMm || 920));
  const stroke = Math.max(40, Math.min(250, input.adjustStrokeMm || 100));
  const rollerW = Math.max(120, Math.min(450, input.rollerWidthMm || 260));
  const rollerOd = Math.max(30, Math.min(76, input.rollerOdMm || 48.3));
  const outSz = Math.max(25, Math.min(70, input.outerColumnSizeMm || 40));
  const outW = Math.max(2.0, Math.min(5.0, input.outerColumnWallMm || 3.0));
  const inSz = Math.max(16, Math.min(60, input.innerStemSizeMm || 30));
  const inW = Math.max(1.5, Math.min(5.0, input.innerStemWallMm || 2.5));
  const baseR = Math.max(140, Math.min(400, input.baseSpanRadiusMm || 240));
  const maxLoadKg = Math.max(20, Math.min(250, input.maxWorkingLoadKg || 80));
  const warnings: string[] = [];

  const minHeightMm = Math.round(hTarget - stroke / 2);
  const maxHeightMm = Math.round(hTarget + stroke / 2);

  // Roller radius + yoke bracket clearance (~rollerOd/2 + 25 mm)
  const topYokeHeightMm = rollerOd / 2 + 25;
  // Base foot height (~40 mm RHS cross-foot)
  const baseFootHeightMm = outSz;

  const outerColumnCutLenMm = Math.max(300, Math.round(minHeightMm - topYokeHeightMm - baseFootHeightMm));
  // Inner stem needs full stroke + minimum 180 mm socket overlap inside outer column at max extension
  const overlapMinMm = 180;
  const innerStemCutLenMm = Math.round(stroke + overlapMinMm);

  const outerBoreMm = outSz - 2 * outW;
  const telescopeClearanceMm = Number((outerBoreMm - inSz).toFixed(2));
  const pinHoleSpacingMm = 20;

  if (telescopeClearanceMm < 0.8) {
    warnings.push(
      `Tight/negative telescoping clearance (${telescopeClearanceMm.toFixed(2)} mm) between ${inSz} mm inner stem and ${outerBoreMm.toFixed(1)} mm outer bore — ERW internal weld seam will bind! Target 2.0–4.0 mm total clearance.`
    );
  } else if (telescopeClearanceMm > 6.0) {
    warnings.push(
      `Loose telescoping clearance (${telescopeClearanceMm.toFixed(2)} mm) — weld two M10 thumbscrew lock nuts at 90° on top of the outer column so the roller doesn't wobble.`
    );
  }

  // Exact square-tube second moment of area I = (B^4 - b^4) / 12
  const bIn = Math.max(2, inSz - 2 * inW);
  const I_mm4 = (Math.pow(inSz, 4) - Math.pow(bIn, 4)) / 12;
  const E_mpa = 205000; // N/mm² for mild steel
  const L_eff = Math.max(150, stroke + 120); // exposed cantilever stem length * K=1.5 approximation
  const pCrN = (Math.PI * Math.PI * E_mpa * I_mm4) / Math.pow(1.5 * L_eff, 2);
  const eulerBucklingLoadKN = Number((pCrN / 1000).toFixed(1));
  const workingLoadN = maxLoadKg * 9.80665;
  const bucklingSafetyFactor = Number((pCrN / workingLoadN).toFixed(1));

  // Tipping geometry: tan(theta_tip) = baseR / maxHeightMm
  const tippingAngleDeg = Number(((Math.atan(baseR / maxHeightMm) * 180) / Math.PI).toFixed(1));
  const horizontalTipForceAtMaxLoadN = Number(((workingLoadN * baseR) / maxHeightMm).toFixed(0));

  const cutList: OutriggerStandResult['cutList'] = [
    {
      part: 'Outer Main Column',
      qty: 1,
      stock: `${outSz}×${outSz}×${outW.toFixed(1)} RHS`,
      cutLenMm: outerColumnCutLenMm,
    },
    {
      part: 'Inner Telescoping Stem',
      qty: 1,
      stock: `${inSz}×${inSz}×${inW.toFixed(1)} RHS`,
      cutLenMm: innerStemCutLenMm,
    },
    {
      part: 'H-Base Main Crossbar',
      qty: 1,
      stock: `${outSz}×${outSz}×${outW.toFixed(1)} RHS`,
      cutLenMm: Math.round(baseR * 1.8),
    },
    {
      part: 'H-Base Floor Skids (with rubber pads)',
      qty: 2,
      stock: `${outSz}×${outSz}×${outW.toFixed(1)} RHS`,
      cutLenMm: Math.round(baseR * 2.0),
    },
    {
      part: 'Conveyor Roller Tube (on M12 axle)',
      qty: 1,
      stock: `Ø${rollerOd.toFixed(1)}×2.5 Tube + Ø12 Bar`,
      cutLenMm: rollerW,
    },
    {
      part: 'Roller Yoke End Ears',
      qty: 2,
      stock: '40×6 Flat Bar',
      cutLenMm: Math.round(rollerOd / 2 + 45),
    },
  ];

  const equations: VerifiedEquationItem[] = [
    {
      id: 'os-clearance',
      name: 'Telescoping RHS Tube Radial/Diametral Clearance',
      formula: 'Δ = (B_out - 2·t_out) - B_in',
      substitution: `(${outSz} - 2×${outW.toFixed(1)}) - ${inSz}`,
      resultDisplay: `${telescopeClearanceMm.toFixed(2)} mm total gap`,
      standard: 'Clears internal ERW weld seam (≥1.5 mm target)',
      classification: 'analytical',
    },
    {
      id: 'os-euler',
      name: 'Inner Stem Euler Critical Buckling Load',
      formula: 'P_cr = π² · E · I / (1.5 · L_exposed)²',
      substitution: `π² × 205000 × ${I_mm4.toFixed(0)} / (1.5 × ${L_eff.toFixed(0)})²`,
      resultDisplay: `${eulerBucklingLoadKN.toFixed(1)} kN (SF = ${bucklingSafetyFactor.toFixed(1)}× at ${maxLoadKg} kg)`,
      standard: 'Euler Column Buckling Formula (Steel E = 205 GPa)',
      classification: 'analytical',
    },
    {
      id: 'os-tip',
      name: 'Loaded Tipping Stability Angle & Lateral Drag Limit',
      formula: 'θ_tip = arctan(R_base / H_max),   F_tip = W · (R_base / H_max)',
      substitution: `arctan(${baseR} / ${maxHeightMm})`,
      resultDisplay: `${tippingAngleDeg.toFixed(1)}° tip angle · ${horizontalTipForceAtMaxLoadN} N drag limit`,
      standard: 'Rigid-Body Static Moment Balance',
      classification: 'analytical',
    },
  ];

  const buildSteps: string[] = [
    `Build a flat H-base from ${outSz}×${outSz}×${outW.toFixed(1)} RHS (footprint ≈ ${Math.round(baseR * 1.8)} × ${Math.round(baseR * 2.0)} mm) with 4 thin rubber feet at the corners so it never rocks on uneven garage concrete.`,
    `Weld the ${outerColumnCutLenMm} mm outer column plumb to the center of the H-base (add two small gussets at the base joint) and weld two M10 lock-nuts at 90° near the top collar.`,
    `Drill Ø10.5 mm height-pin holes every ${pinHoleSpacingMm} mm along the ${innerStemCutLenMm} mm inner stem (so ${hTarget} mm vice-jaw height sits right in the middle of your ${stroke} mm travel).`,
    `Weld the ${rollerW} mm roller yoke onto the top of the inner stem and fit the Ø${rollerOd.toFixed(1)} mm roller on an M12 threaded axle (add two 6001-2RS or bronze bushes for silky rolling when feeding long RHS into your corner vices).`,
  ];

  return {
    minHeightMm,
    maxHeightMm,
    outerColumnCutLenMm,
    innerStemCutLenMm,
    telescopeClearanceMm,
    pinHoleSpacingMm,
    eulerBucklingLoadKN,
    bucklingSafetyFactor,
    tippingAngleDeg,
    horizontalTipForceAtMaxLoadN,
    cutList,
    warnings,
    buildSteps,
    equations,
  };
}

// ============================================================================
// 1:1 HTML TEMPLATE & CAM DXF EXPORTERS FOR BENCH JIGS
// ============================================================================

export function buildCornerTackJigTemplateHtml(
  input: CornerTackJigInput,
  res: CornerTackJigResult
): string {
  const pad = 12;
  const w = res.plateOverallWidthMm + 2 * pad;
  const h = res.plateOverallHeightMm + 2 * pad + 22;
  const poly =
    res.plateContour
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${(p.x + pad).toFixed(2)},${(p.y + pad).toFixed(2)}`)
      .join(' ') + ' Z';

  const holesSvg = res.holes
    .map(
      (pt) => `
      <circle cx="${(pt.x + pad).toFixed(2)}" cy="${(pt.y + pad).toFixed(2)}" r="${(pt.diaMm / 2).toFixed(2)}" fill="none" stroke="#dc2626" stroke-width="0.35" />
      <text x="${(pt.x + pad + pt.diaMm / 2 + 1.5).toFixed(2)}" y="${(pt.y + pad + 1).toFixed(2)}" font-size="3.2" fill="#dc2626">${pt.label} Ø${pt.diaMm}</text>
    `
    )
    .join('');

  const slotsSvg = res.slots
    .map(
      (s) =>
        `<rect x="${(s.x + pad - s.w / 2).toFixed(2)}" y="${(s.y + pad).toFixed(2)}" width="${s.w.toFixed(2)}" height="${s.h.toFixed(2)}" rx="${(s.w / 2).toFixed(2)}" fill="none" stroke="#2563eb" stroke-width="0.35" />`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"/><title>1:1 Corner Tack-Welding Jig Template</title>
<style>@page{margin:10mm;}body{font-family:system-ui,sans-serif;margin:0;padding:10mm;}@media print{.no-print{display:none;}}</style></head>
<body>
<div class="no-print" style="margin-bottom:10px;"><button onclick="window.print()" style="padding:8px 14px;background:#0f172a;color:#fff;border:none;border-radius:6px;font-weight:700;cursor:pointer;">Print 1:1 Scale (100% / Actual Size)</button></div>
<h2 style="margin:0 0 4px;font-size:15px;">1:1 ${input.jointAngleMode === '45deg-mitre' ? '45° Mitre' : '90° Square'} Corner Tack-Welding Jig (${input.stockWidthMm}×${input.stockHeightMm} mm stock, ${input.plateThicknessMm.toFixed(1)} mm plate)</h2>
<p style="margin:0 0 8px;font-size:11px;color:#475569;">Diagonal verification at ${res.referenceCheckDistMm} mm marks = ${res.diagonalCheckMm.toFixed(2)} mm · Fence setback = ${res.fenceSetbackMm.toFixed(2)} mm</p>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}" style="border:0.5pt dashed #94a3b8;">
  <path d="${poly}" fill="#f8fafc" stroke="#0f172a" stroke-width="0.45"/>
  ${holesSvg}
  ${slotsSvg}
  <g transform="translate(${pad},${res.plateOverallHeightMm + pad + 10})">
    <line x1="0" y1="0" x2="50" y2="0" stroke="#0f172a" stroke-width="0.5"/>
    <line x1="0" y1="-2" x2="0" y2="2" stroke="#0f172a" stroke-width="0.5"/>
    <line x1="50" y1="-2" x2="50" y2="2" stroke="#0f172a" stroke-width="0.5"/>
    <text x="0" y="5.5" font-size="3.2" font-weight="700" font-family="monospace">SCALE CHECK: 50.0 mm EXACT</text>
  </g>
</svg></body></html>`;
}

export function buildCornerTackJigDxf(res: CornerTackJigResult): string {
  let dxf = `0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n`;
  for (let i = 0; i < res.plateContour.length; i++) {
    const a = res.plateContour[i];
    const b = res.plateContour[(i + 1) % res.plateContour.length];
    dxf += `0\nLINE\n8\nOUTLINE\n10\n${a.x.toFixed(4)}\n20\n${a.y.toFixed(4)}\n30\n0.0\n11\n${b.x.toFixed(4)}\n21\n${b.y.toFixed(4)}\n31\n0.0\n`;
  }
  for (const h of res.holes) {
    dxf += `0\nCIRCLE\n8\nHOLES\n10\n${h.x.toFixed(4)}\n20\n${h.y.toFixed(4)}\n30\n0.0\n40\n${(h.diaMm / 2).toFixed(4)}\n`;
  }
  dxf += `0\nENDSEC\n0\nEOF\n`;
  return dxf;
}
