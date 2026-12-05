import { MATERIAL_DATABASE } from '../data/materials';
import {
  ShrinkStretchInput,
  ShrinkStretchMachineClass,
  ShrinkStretchResult,
  ShrinkStretchStationZone,
  UnitSystem,
} from '../types/engineering';
import { estimateAutoKFactor } from './sheetBendMath';

const DEG2RAD = Math.PI / 180;

const MACHINE_SPECS: Record<
  ShrinkStretchMachineClass,
  {
    label: string;
    maxSteelMm: number; // Mild steel (400 UTS / 250 Yield) baseline capacity
    defaultJawWidthMm: number;
    defaultJawDepthMm: number;
    defaultThroatMm: number;
  }
> = {
  benchtop: {
    label: 'Benchtop Mechanical Jaw',
    maxSteelMm: 1.25,
    defaultJawWidthMm: 22,
    defaultJawDepthMm: 16,
    defaultThroatMm: 25,
  },
  'heavy-cast': {
    label: 'Heavy Cast / Foot Jaw',
    maxSteelMm: 1.65,
    defaultJawWidthMm: 26,
    defaultJawDepthMm: 22,
    defaultThroatMm: 75,
  },
  pneumatic: {
    label: 'Pneumatic / Deep-Throat Jaw',
    maxSteelMm: 2.1,
    defaultJawWidthMm: 30,
    defaultJawDepthMm: 25,
    defaultThroatMm: 150,
  },
};

export function getMachinePresetDims(
  machineClass: ShrinkStretchMachineClass,
  unit: UnitSystem
) {
  const spec = MACHINE_SPECS[machineClass];
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number) => Number((mm * s).toFixed(unit === 'in' ? 3 : 1));
  return {
    jawBiteWidth: r(spec.defaultJawWidthMm),
    jawBiteDepth: r(spec.defaultJawDepthMm),
    jawThroatDepth: r(spec.defaultThroatMm),
  };
}

export function createDefaultShrinkStretchInput(
  unit: UnitSystem
): ShrinkStretchInput {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number, dec = unit === 'in' ? 3 : 1) => Number((mm * s).toFixed(dec));
  return {
    materialId: 'mild-steel-a36',
    customUtsMPa: 400,
    customYieldMPa: 250,
    customModulusGPa: 200,
    mode: 'shrink',
    sectionType: 'l-angle',
    thickness: r(1.0, unit === 'in' ? 3 : 2),
    flangeWidth: r(22),
    webHeight: r(25),
    insideRadius: r(1.5, unit === 'in' ? 3 : 2),
    kFactorMode: 'auto',
    manualKFactor: 0.38,
    targetHeelRadius: r(380, unit === 'in' ? 2 : 0),
    sweepAngleDeg: 140,
    secondaryHeelRadius: r(320, unit === 'in' ? 2 : 0),
    secondarySweepAngleDeg: 75,
    trimAllowancePerEnd: r(15, unit === 'in' ? 2 : 0),
    machineClass: 'heavy-cast',
    jawBiteWidth: r(26),
    jawBiteDepth: r(22),
    jawThroatDepth: r(75),
    passStrategy: 'standard',
  };
}

export function calculateShrinkStretch(
  input: ShrinkStretchInput,
  unit: UnitSystem
): ShrinkStretchResult {
  const scaleToMm = unit === 'in' ? 25.4 : 1;
  const scaleFromMm = 1 / scaleToMm;
  const mat = MATERIAL_DATABASE.find((m) => m.id === input.materialId);
  const yieldMPa = mat ? mat.yieldMPa : Math.max(40, input.customYieldMPa);
  const utsMPa = mat ? mat.utsMPa : Math.max(80, input.customUtsMPa);
  const modulusGPa = mat ? mat.elasticModulusGPa : Math.max(40, input.customModulusGPa);
  const density = mat ? mat.densityKgM3 : 7850;

  const tMm = Math.max(0.2, input.thickness * scaleToMm);
  const flangeMm = Math.max(tMm * 3, input.flangeWidth * scaleToMm);
  const webMm = Math.max(tMm * 3, input.webHeight * scaleToMm);
  const riMm = Math.max(tMm * 0.25, input.insideRadius * scaleToMm);
  const trimMm = Math.max(0, input.trimAllowancePerEnd * scaleToMm);

  const jawWidthMm = Math.max(8, input.jawBiteWidth * scaleToMm);
  const jawDepthMm = Math.max(4, Math.min(flangeMm, input.jawBiteDepth * scaleToMm));
  const throatMm = Math.max(10, input.jawThroatDepth * scaleToMm);

  const effectiveK =
    input.kFactorMode === 'manual'
      ? Math.min(0.5, Math.max(0.2, input.manualKFactor))
      : estimateAutoKFactor(riMm, tMm, 'air');

  // Pre-forming 90° brake bend allowance & flat strip width
  const bendAngleRad = Math.PI * 0.5;
  const baMm = bendAngleRad * (riMm + effectiveK * tMm);
  const ossbMm = riMm + tMm; // tan(45 deg) = 1
  const flangeLegMm = Math.max(0, flangeMm - ossbMm);

  let flatWidthMm = 0;
  let bendLineOffsetsMm: number[] = [];
  if (input.sectionType === 'u-channel') {
    const webCoreMm = Math.max(0, webMm - 2 * ossbMm);
    flatWidthMm = 2 * flangeLegMm + 2 * baMm + webCoreMm;
    bendLineOffsetsMm = [
      flangeLegMm + baMm * 0.5,
      flangeLegMm + baMm + webCoreMm + baMm * 0.5,
    ];
  } else {
    const webLegMm = Math.max(0, webMm - ossbMm);
    flatWidthMm = flangeLegMm + baMm + webLegMm;
    bendLineOffsetsMm = [flangeLegMm + baMm * 0.5];
  }

  // Pass strategy controls bite overlap step pitch & deformation per hit
  const pitchFactor =
    input.passStrategy === 'gradual'
      ? 0.42
      : input.passStrategy === 'standard'
        ? 0.55
        : 0.72;
  const hitPitchMm = Math.max(3, jawWidthMm * pitchFactor);

  // Typical single-pass edge plastic delta per jaw stroke (~0.25-0.45 mm depending on strategy)
  const deltaPerHitMm =
    input.passStrategy === 'gradual'
      ? 0.22
      : input.passStrategy === 'standard'
        ? 0.34
        : 0.48;

  const computeZone = (
    label: string,
    action: 'shrink' | 'stretch',
    heelRadiusMm: number,
    sweepDeg: number,
    centerXMm: number,
    centerYMm: number,
    startAngleRad: number,
    endAngleRad: number
  ): ShrinkStretchStationZone => {
    const safeHeelMm =
      action === 'shrink'
        ? Math.max(flangeMm + tMm * 2, heelRadiusMm)
        : Math.max(tMm * 4, heelRadiusMm);
    const clampedSweep = Math.min(360, Math.max(10, sweepDeg));
    const sweepRad = clampedSweep * DEG2RAD;

    const edgeRadiusMm =
      action === 'shrink' ? safeHeelMm - flangeMm : safeHeelMm + flangeMm;

    const heelArcMm = safeHeelMm * sweepRad;
    const edgeArcMm = edgeRadiusMm * sweepRad;
    const deltaMm = edgeArcMm - heelArcMm; // negative for shrink, positive for stretch
    const strainPct = (deltaMm / Math.max(1, heelArcMm)) * 100;

    // Elastic springback recovery in curved flange (~2.5 * (sigma_y/E) * (R_heel / W_f))
    const E_MPa = modulusGPa * 1000;
    const sbFraction = Math.min(
      0.18,
      Math.max(0.012, 2.2 * (yieldMPa / E_MPa) * (safeHeelMm / flangeMm))
    );
    const overCurveHeelMm = safeHeelMm / (1 + sbFraction);

    const hitsPerPass = Math.max(3, Math.ceil(heelArcMm / hitPitchMm));
    const minPassesForDelta = Math.max(
      1,
      Math.ceil(Math.abs(deltaMm) / (hitsPerPass * deltaPerHitMm))
    );
    const strategyMinPasses =
      input.passStrategy === 'gradual'
        ? 3
        : input.passStrategy === 'standard'
          ? 2
          : 1;
    const recommendedPasses = Math.max(strategyMinPasses, minPassesForDelta);
    const estimatedHits = hitsPerPass * recommendedPasses;

    return {
      label,
      action,
      heelRadius: safeHeelMm * scaleFromMm,
      edgeRadius: edgeRadiusMm * scaleFromMm,
      sweepAngleDeg: clampedSweep,
      heelArcLength: heelArcMm * scaleFromMm,
      edgeArcLength: edgeArcMm * scaleFromMm,
      edgeDeltaLength: deltaMm * scaleFromMm,
      edgeStrainPct: strainPct,
      overCurveHeelRadius: overCurveHeelMm * scaleFromMm,
      recommendedPasses,
      estimatedHits,
      hitPitch: hitPitchMm * scaleFromMm,
      centerX: centerXMm * scaleFromMm,
      centerY: centerYMm * scaleFromMm,
      startAngleRad,
      endAngleRad,
    };
  };

  const primaryAction: 'shrink' | 'stretch' =
    input.mode === 'stretch' ? 'stretch' : 'shrink';
  const r1InMm = input.targetHeelRadius * scaleToMm;
  const sweep1 = Math.min(
    input.mode === 's-curve' ? 240 : 360,
    Math.max(10, input.sweepAngleDeg)
  );
  const sweep1Rad = sweep1 * DEG2RAD;

  // Build Zone 1 centered cleanly starting at (0,0) with initial tangent +X
  const safeR1Mm =
    primaryAction === 'shrink'
      ? Math.max(flangeMm + tMm * 2, r1InMm)
      : Math.max(tMm * 4, r1InMm);

  const primaryZone = computeZone(
    input.mode === 's-curve'
      ? 'Zone A (Shrink)'
      : primaryAction === 'shrink'
        ? 'Shrink Arch'
        : 'Stretch Arch',
    primaryAction,
    safeR1Mm,
    sweep1,
    0,
    safeR1Mm,
    -Math.PI * 0.5,
    -Math.PI * 0.5 + sweep1Rad
  );

  const formedHeelPtsMm: Array<{ x: number; y: number }> = [];
  const formedEdgePtsMm: Array<{ x: number; y: number }> = [];
  const formedOuterFlangePtsMm: Array<{ x: number; y: number }> = [];

  const arcSteps1 = Math.max(24, Math.round(sweep1 / 3));
  const edgeR1Mm = primaryZone.edgeRadius * scaleToMm;
  for (let i = 0; i <= arcSteps1; i++) {
    const a = -Math.PI * 0.5 + (i / arcSteps1) * sweep1Rad;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    formedHeelPtsMm.push({ x: safeR1Mm * ca, y: safeR1Mm + safeR1Mm * sa });
    formedEdgePtsMm.push({ x: edgeR1Mm * ca, y: safeR1Mm + edgeR1Mm * sa });
    if (input.sectionType === 'u-channel') {
      const otherR =
        primaryAction === 'shrink' ? safeR1Mm + tMm : safeR1Mm - tMm;
      formedOuterFlangePtsMm.push({
        x: otherR * ca,
        y: safeR1Mm + otherR * sa,
      });
    }
  }

  let secondaryZone: ShrinkStretchStationZone | undefined;
  if (input.mode === 's-curve') {
    const r2InMm = input.secondaryHeelRadius * scaleToMm;
    const safeR2Mm = Math.max(tMm * 4, r2InMm);
    const sweep2 = Math.min(220, Math.max(10, input.secondarySweepAngleDeg));
    const sweep2Rad = sweep2 * DEG2RAD;

    // Tangent continuity at inflection point P_inf:
    const endA = -Math.PI * 0.5 + sweep1Rad;
    const infX = safeR1Mm * Math.cos(endA);
    const infY = safeR1Mm + safeR1Mm * Math.sin(endA);
    // Outward normal from Zone 1 center (points to RIGHT of travel direction)
    const c2X = infX + safeR2Mm * Math.cos(endA);
    const c2Y = infY + safeR2Mm * Math.sin(endA);
    const a2Start = endA + Math.PI;
    const a2End = a2Start - sweep2Rad; // Clockwise sweep -> Stretch!

    secondaryZone = computeZone(
      'Zone B (Stretch)',
      'stretch',
      safeR2Mm,
      sweep2,
      c2X,
      c2Y,
      a2Start,
      a2End
    );

    const edgeR2Mm = secondaryZone.edgeRadius * scaleToMm;
    const arcSteps2 = Math.max(24, Math.round(sweep2 / 3));
    for (let i = 1; i <= arcSteps2; i++) {
      const a = a2Start - (i / arcSteps2) * sweep2Rad;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      formedHeelPtsMm.push({ x: c2X + safeR2Mm * ca, y: c2Y + safeR2Mm * sa });
      formedEdgePtsMm.push({ x: c2X + edgeR2Mm * ca, y: c2Y + edgeR2Mm * sa });
      if (input.sectionType === 'u-channel') {
        formedOuterFlangePtsMm.push({
          x: c2X + (safeR2Mm - tMm) * ca,
          y: c2Y + (safeR2Mm - tMm) * sa,
        });
      }
    }
  }

  // Normalize plan view points so minX = 0, minY = 0
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity;
  for (const p of [...formedHeelPtsMm, ...formedEdgePtsMm]) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  const norm = (arr: Array<{ x: number; y: number }>) =>
    arr.map((p) => ({
      x: (p.x - minX) * scaleFromMm,
      y: (p.y - minY) * scaleFromMm,
    }));

  const formedHeelPts = norm(formedHeelPtsMm);
  const formedEdgePts = norm(formedEdgePtsMm);
  const formedOuterFlangePts =
    formedOuterFlangePtsMm.length > 0 ? norm(formedOuterFlangePtsMm) : undefined;

  const firstHeel = formedHeelPtsMm[0];
  const lastHeel = formedHeelPtsMm[formedHeelPtsMm.length - 1];
  const chordMm = Math.hypot(lastHeel.x - firstHeel.x, lastHeel.y - firstHeel.y);
  const sagittaMm = safeR1Mm * (1 - Math.cos(Math.min(Math.PI, sweep1Rad * 0.5)));

  // Total strip length & jaw bite station marks along flat strip
  const netLengthMm =
    (primaryZone.heelArcLength + (secondaryZone?.heelArcLength ?? 0)) * scaleToMm;
  const cutLengthMm = netLengthMm + trimMm * 2;

  const hitMarkPositions: Array<{ x: number; action: 'shrink' | 'stretch' }> = [];
  const p1Len = primaryZone.heelArcLength;
  const pitchUnit = hitPitchMm * scaleFromMm;
  const trimUnit = trimMm * scaleFromMm;
  for (let d = pitchUnit * 0.5; d < p1Len; d += pitchUnit) {
    hitMarkPositions.push({ x: trimUnit + d, action: primaryZone.action });
  }
  if (secondaryZone) {
    const p2Len = secondaryZone.heelArcLength;
    for (let d = pitchUnit * 0.5; d < p2Len; d += pitchUnit) {
      hitMarkPositions.push({
        x: trimUnit + p1Len + d,
        action: secondaryZone.action,
      });
    }
  }

  // Machine capacity & jaw clamping force estimation
  const machineSpec = MACHINE_SPECS[input.machineClass];
  // Rated thickness scales inversely with sqrt(yield / 250 MPa)
  const ratedThicknessMm =
    machineSpec.maxSteelMm * Math.sqrt(250 / Math.max(60, yieldMPa));
  const capacityExceeded = tMm > ratedThicknessMm * 1.02;

  // Jaw compression/tension clamping force: F = sigma_y * T * bite_depth * friction/wedge multiplier (~1.8)
  const jawForceKN = (yieldMPa * tMm * jawDepthMm * 1.8) / 1000;
  const jawForceUS = jawForceKN * 0.112404;

  const totalEdgeDeltaMm =
    Math.abs(primaryZone.edgeDeltaLength * scaleToMm) +
    Math.abs((secondaryZone?.edgeDeltaLength ?? 0) * scaleToMm);
  const maxAbsStrainPct = Math.max(
    Math.abs(primaryZone.edgeStrainPct),
    Math.abs(secondaryZone?.edgeStrainPct ?? 0)
  );

  // Throat check: vertical web sits at distance flangeMm from open edge
  const throatClearanceWarning = flangeMm > throatMm;
  const stretchLimitPct =
    mat?.category === 'Aluminum' ? 11 : mat?.category === 'Stainless Steel' ? 22 : 16;
  const shrinkWrinklePct = Math.max(5.5, 13 - (flangeMm / tMm) * 0.22);

  const hasShrinkHigh =
    (primaryZone.action === 'shrink' &&
      Math.abs(primaryZone.edgeStrainPct) > shrinkWrinklePct) ||
    (secondaryZone?.action === 'shrink' &&
      Math.abs(secondaryZone.edgeStrainPct) > shrinkWrinklePct);
  const hasStretchHigh =
    (primaryZone.action === 'stretch' &&
      Math.abs(primaryZone.edgeStrainPct) > stretchLimitPct) ||
    (secondaryZone?.action === 'stretch' &&
      Math.abs(secondaryZone.edgeStrainPct) > stretchLimitPct);
  const strainRiskWarning = hasShrinkHigh || hasStretchHigh;

  // Mass of cut blank (kg)
  const partMassKg =
    (cutLengthMm * 1e-3) * (flatWidthMm * 1e-3) * (tMm * 1e-3) * density;

  const warnings: string[] = [];
  if (capacityExceeded) {
    warnings.push(
      `Sheet thickness (${input.thickness.toFixed(2)} ${unit}) exceeds ${machineSpec.label} yield-adjusted rating (${(ratedThicknessMm * scaleFromMm).toFixed(2)} ${unit}) for ${mat?.name ?? 'alloy'}. Upgrade machine class or step down gauge.`
    );
  }
  if (throatClearanceWarning) {
    warnings.push(
      `Flange width (${input.flangeWidth.toFixed(1)} ${unit}) exceeds jaw throat depth (${input.jawThroatDepth.toFixed(1)} ${unit}) — standing web leg will foul the frame backstop before reaching heel.`
    );
  }
  if (hasShrinkHigh) {
    warnings.push(
      `Compressive shrink strain (${maxAbsStrainPct.toFixed(1)}%) risks jaw-bite pleating/buckling on W/T=${(flangeMm / tMm).toFixed(1)}. Use Gradual 3-Pass strategy, shallow edge bites, and planish high spots.`
    );
  }
  if (hasStretchHigh) {
    warnings.push(
      `Tensile stretch strain (${maxAbsStrainPct.toFixed(1)}%) approaches edge splitting limit for ${mat?.name ?? 'alloy'} (~${stretchLimitPct}%). File & polish the cut flange edge to 320-grit before stretching.`
    );
  }
  if (input.sectionType === 'u-channel' && input.mode !== 's-curve') {
    warnings.push(
      `U-Channel curving requires working BOTH opposing flanges equally (${primaryZone.action === 'shrink' ? 'shrink both flanges' : 'stretch both flanges'}) incrementally so the channel does not twist.`
    );
  }

  return {
    effectiveKFactor: effectiveK,
    bendAllowance: baMm * scaleFromMm,
    outsideSetback: ossbMm * scaleFromMm,
    flatStripWidth: flatWidthMm * scaleFromMm,
    flatStripNetLength: netLengthMm * scaleFromMm,
    flatStripCutLength: cutLengthMm * scaleFromMm,
    bendLineOffsets: bendLineOffsetsMm.map((v) => v * scaleFromMm),
    primaryZone,
    secondaryZone,
    totalEdgeDeltaLength: totalEdgeDeltaMm * scaleFromMm,
    maxAbsEdgeStrainPct: maxAbsStrainPct,
    recommendedPasses: Math.max(
      primaryZone.recommendedPasses,
      secondaryZone?.recommendedPasses ?? 1
    ),
    totalEstimatedHits:
      primaryZone.estimatedHits + (secondaryZone?.estimatedHits ?? 0),
    hitPitch: hitPitchMm * scaleFromMm,
    hitMarkPositions,
    formedHeelPts,
    formedEdgePts,
    formedOuterFlangePts,
    formedChordLength: chordMm * scaleFromMm,
    formedSagitta: sagittaMm * scaleFromMm,
    formedBoundingWidth: (maxX - minX) * scaleFromMm,
    formedBoundingHeight: (maxY - minY) * scaleFromMm,
    estimatedJawForceKN: jawForceKN,
    estimatedJawForceUS: jawForceUS,
    maxRatedThickness: ratedThicknessMm * scaleFromMm,
    capacityExceeded,
    throatClearanceWarning,
    strainRiskWarning,
    partMassKg,
    warnings,
  };
}
