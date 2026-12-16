import { getMaterialById } from '../data/materials';
import {
  BendProcess,
  ComputedBendDetail,
  SheetBendInput,
  SheetBendResult,
  UnitSystem,
} from '../types/engineering';

const DEG2RAD = Math.PI / 180;

/**
 * Compute DIN 6935 / empirical K-Factor based on R_i / T ratio and bending process.
 */
export function estimateAutoKFactor(
  insideRadius: number,
  thickness: number,
  process: BendProcess
): number {
  const ratio = thickness > 0 ? insideRadius / thickness : 1;
  let k: number;
  if (ratio <= 0.01) {
    k = 0.33;
  } else if (ratio < 1.0) {
    // Smooth interpolation between 0.33 and 0.38
    k = 0.33 + 0.05 * ratio;
  } else if (ratio < 4.0) {
    // DIN 6935 logarithmic trend: 0.38 -> 0.47
    k = 0.38 + (0.09 * Math.log10(ratio)) / Math.log10(4);
  } else {
    k = Math.min(0.495, 0.47 + 0.02 * (1 - Math.exp(-(ratio - 4) / 4)));
  }

  if (process === 'bottom') k = Math.min(0.495, k + 0.02);
  if (process === 'coin') k = Math.min(0.5, k + 0.05);
  if (process === 'folder') k = Math.max(0.32, k - 0.01);
  return Number(k.toFixed(4));
}

export function calibrateSpringbackScale(
  ramOverbendDeg: number,
  relaxedDeg: number,
  referenceBendAngleDeg: number,
  referencePredictedSpringbackDeg: number,
  currentScale = 1.0
): { measuredSpringbackDeg: number; nextScale: number } {
  const measuredSpringbackDeg = Math.max(0.1, ramOverbendDeg - relaxedDeg);
  const safeCurrentScale = Math.max(0.1, currentScale);
  const unscaledSbAtRef =
    (Math.max(0.1, referencePredictedSpringbackDeg) / safeCurrentScale) *
    (Math.max(5, relaxedDeg) / Math.max(5, referenceBendAngleDeg));
  const nextScale = Number(
    Math.min(3.5, Math.max(0.2, measuredSpringbackDeg / Math.max(0.1, unscaledSbAtRef))).toFixed(2)
  );
  return {
    measuredSpringbackDeg: Number(measuredSpringbackDeg.toFixed(2)),
    nextScale,
  };
}

export function calibrateKFactorFromCoupon(
  flatBlankLength: number,
  measuredFlangeA: number,
  measuredFlangeB: number,
  measuredBendAngleDeg: number,
  insideRadius: number,
  thickness: number,
  dimensionRef: 'outside' | 'inside'
): {
  actualBendAllowance: number;
  actualBendDeduction: number;
  calibratedKFactor: number;
  inBounds: boolean;
} {
  const safeT = Math.max(0.01, thickness);
  const safeAngle = Math.min(175, Math.max(5, measuredBendAngleDeg));
  const thetaRad = safeAngle * DEG2RAD;
  const halfTan = Math.tan((safeAngle * 0.5) * DEG2RAD);
  const setback =
    dimensionRef === 'outside'
      ? halfTan * (insideRadius + safeT)
      : halfTan * insideRadius;
  const straightSum = Math.max(0, measuredFlangeA - setback) + Math.max(0, measuredFlangeB - setback);
  const actualBendAllowance = Math.max(0, flatBlankLength - straightSum);
  const outsideSetback = halfTan * (insideRadius + safeT);
  const actualBendDeduction = 2 * outsideSetback - actualBendAllowance;
  const rawK = (actualBendAllowance / thetaRad - insideRadius) / safeT;
  const inBounds = rawK >= 0.15 && rawK <= 0.5;
  const calibratedKFactor = Number(Math.min(0.5, Math.max(0.15, rawK)).toFixed(3));
  return {
    actualBendAllowance: Number(actualBendAllowance.toFixed(3)),
    actualBendDeduction: Number(actualBendDeduction.toFixed(3)),
    calibratedKFactor,
    inBounds,
  };
}

export function calculateSheetBend(
  input: SheetBendInput,
  unit: UnitSystem
): SheetBendResult {
  const mat = getMaterialById(input.materialId);
  const minT = unit === 'in' ? 0.005 : 0.1;
  const minR = unit === 'in' ? 0.002 : 0.05;
  const T = Math.max(minT, input.thickness);
  const thicknessMm = unit === 'in' ? T * 25.4 : T;
  const widthMm = unit === 'in' ? input.bendWidth * 25.4 : input.bendWidth;

  const utsMPa = input.materialId === 'custom' ? input.customUtsMPa : mat.utsMPa;
  const yieldMPa = input.materialId === 'custom' ? input.customYieldMPa : mat.yieldMPa;
  const modulusGPa =
    input.materialId === 'custom' ? input.customModulusGPa : mat.elasticModulusGPa;
  const minRadiusMult = input.materialId === 'custom' ? 1.0 : mat.minBendRadiusMultiplier;

  // Recommended V-die opening (8*T up to 12*T for thick plate)
  const vMultiplier = thicknessMm <= 3 ? 8 : thicknessMm <= 8 ? 10 : 12;
  const recommendedVDie = Number((T * vMultiplier).toFixed(unit === 'in' ? 3 : 2));
  const usedVDie = input.autoVDie ? recommendedVDie : Math.max(T * 4, input.vDieOpening);

  // Air bending natural inside radius ~ 0.16 * V if air bending and auto-radius,
  // but we respect user's input.insideRadius and warn if air bending V-die mismatches
  const baseInsideRadius = Math.max(minR, input.insideRadius);

  const effectiveK =
    input.kFactorMode === 'manual'
      ? Math.min(0.5, Math.max(0.15, input.manualKFactor))
      : estimateAutoKFactor(baseInsideRadius, T, input.process);

  // Air bending tonnage per meter: F (kN/m) = (1.42 * UTS_MPa * T_mm^2) / V_mm
  // Simple metal folder uses cantilever leaf bending over nose bar (no V-die friction)
  const usedVDieMm = unit === 'in' ? usedVDie * 25.4 : usedVDie;
  let tonnagePerMeterKN = 0;
  if (input.process === 'folder') {
    const noseArmMm = Math.max(
      6 * thicknessMm,
      (unit === 'in' ? baseInsideRadius * 25.4 : baseInsideRadius) + 4 * thicknessMm
    );
    tonnagePerMeterKN = (0.72 * utsMPa * thicknessMm * thicknessMm) / noseArmMm;
  } else {
    tonnagePerMeterKN =
      usedVDieMm > 0 ? (1.42 * utsMPa * thicknessMm * thicknessMm) / usedVDieMm : 0;
    if (input.process === 'bottom') tonnagePerMeterKN *= 2.5;
    if (input.process === 'coin') tonnagePerMeterKN *= 5.0;
  }

  const totalTonnageKN = tonnagePerMeterKN * (widthMm / 1000);
  const totalTonnageUS = totalTonnageKN * 0.112404;

  // Minimum flange length: V-die support vs metal folder leaf apron clearance
  const refAngle = input.flanges[0]?.bendAngle ?? 90;
  const minFlangeLength =
    input.process === 'folder'
      ? 4.0 * T + baseInsideRadius
      : usedVDie *
          (0.5 / Math.max(0.25, Math.sin((180 - Math.min(165, refAngle)) * 0.5 * DEG2RAD))) +
        0.5 * T;

  const warnings: string[] = [];
  const flanges = input.flanges;
  const numFlanges = flanges.length;
  const numBends = Math.max(0, numFlanges - 1);

  const bends: ComputedBendDetail[] = [];

  for (let i = 0; i < numBends; i++) {
    const f = flanges[i];
    const bendAngleDeg = Math.min(175, Math.max(1, f.bendAngle));
    const includedAngleDeg = 180 - bendAngleDeg;
    const ri = Math.max(minR, f.insideRadius ?? baseInsideRadius);
    const k =
      input.kFactorMode === 'manual'
        ? effectiveK
        : estimateAutoKFactor(ri, T, input.process);

    const neutralRadius = ri + k * T;
    const bendAllowance = bendAngleDeg * DEG2RAD * neutralRadius;
    const halfTan = Math.tan((bendAngleDeg * 0.5) * DEG2RAD);
    const outsideSetback = halfTan * (ri + T);
    const insideSetback = halfTan * ri;
    const bendDeduction = 2 * outsideSetback - bendAllowance;

    // Stretch delta relative to inside mold sum vs neutral axis
    const stretchDelta = bendAllowance - bendAngleDeg * DEG2RAD * ri;

    // Exact Gardiner (1957) plane-strain elastic-plastic pure bending springback:
    // E' = E / (1 - nu^2) with nu = 0.30; x = (sigma_y * R_n) / (E' * T); Ks = 1 - 3x + 4x^3
    const planeStrainModulusMPa = (modulusGPa * 1000) / (1 - 0.3 * 0.3);
    const gardinerX = Math.min(0.49, (yieldMPa * neutralRadius) / (planeStrainModulusMPa * T));
    const gardinerKs = Math.max(0.25, 1 - 3 * gardinerX + 4 * Math.pow(gardinerX, 3));
    const sheetSbScale = Math.max(0.1, Math.min(5, input.springbackScale ?? 1.0));
    let springbackDeg = bendAngleDeg * (1 / gardinerKs - 1) * sheetSbScale;
    if (input.process === 'bottom') springbackDeg *= 0.45;
    if (input.process === 'coin') springbackDeg *= 0.15;
    springbackDeg = Math.min(18, Math.max(0.1, springbackDeg));

    const crackRiskWarning = ri < T * minRadiusMult - 1e-4;
    const minFlangeWarning =
      f.length < minFlangeLength ||
      (flanges[i + 1] && flanges[i + 1].length < minFlangeLength);

    if (crackRiskWarning) {
      warnings.push(
        `Bend #${i + 1}: Inside radius (${ri.toFixed(2)} ${unit}) is tighter than ${minRadiusMult.toFixed(1)}×T minimum (${(T * minRadiusMult).toFixed(2)} ${unit}) — outer fiber cracking risk.`
      );
    }
    if (minFlangeWarning) {
      warnings.push(
        input.process === 'folder'
          ? `Bend #${i + 1}: Flange shorter than minimum metal folder leaf clearance (${minFlangeLength.toFixed(2)} ${unit}).`
          : `Bend #${i + 1}: Flange shorter than minimum V-die support (${minFlangeLength.toFixed(2)} ${unit}). Consider smaller V-die or sacrificial tab.`
      );
    }

    bends.push({
      index: i,
      bendAngleDeg,
      includedAngleDeg,
      direction: f.direction,
      insideRadius: ri,
      neutralRadius,
      kFactor: k,
      bendAllowance,
      outsideSetback,
      insideSetback,
      bendDeduction,
      stretchDelta,
      springbackDeg,
      overbendTargetDeg: bendAngleDeg + springbackDeg,
      bendLineStart: 0,
      bendLineCenter: 0,
      bendLineEnd: 0,
      minFlangeWarning,
      crackRiskWarning,
    });
  }

  // Compute straight flat lengths between bends
  const flatSegments: SheetBendResult['flatSegments'] = [];
  const straightLengths: number[] = [];

  let cursor = 0;
  for (let i = 0; i < numFlanges; i++) {
    const f = flanges[i];
    const leftSetback =
      i > 0
        ? input.dimensionRef === 'outside'
          ? bends[i - 1].outsideSetback
          : bends[i - 1].insideSetback
        : 0;
    const rightSetback =
      i < numBends
        ? input.dimensionRef === 'outside'
          ? bends[i].outsideSetback
          : bends[i].insideSetback
        : 0;

    const straight = Math.max(0, f.length - leftSetback - rightSetback);
    straightLengths.push(straight);

    if (f.length < leftSetback + rightSetback) {
      warnings.push(
        `Flange #${i + 1} (${f.length.toFixed(2)} ${unit}) is shorter than combined setbacks (${(leftSetback + rightSetback).toFixed(2)} ${unit}).`
      );
    }

    flatSegments.push({
      type: 'flange',
      label: `F${i + 1}`,
      length: straight,
      xStart: cursor,
      xEnd: cursor + straight,
    });
    cursor += straight;

    if (i < numBends) {
      const b = bends[i];
      b.bendLineStart = cursor;
      b.bendLineCenter = cursor + b.bendAllowance * 0.5;
      b.bendLineEnd = cursor + b.bendAllowance;
      flatSegments.push({
        type: 'bend',
        label: `B${i + 1} (${b.bendAngleDeg.toFixed(0)}°)`,
        length: b.bendAllowance,
        xStart: cursor,
        xEnd: cursor + b.bendAllowance,
        bendIndex: i,
      });
      cursor += b.bendAllowance;
    }
  }

  const totalFlatLength = cursor;

  // Build 2D formed cross-section geometry
  const formedPolyline: Array<{ x: number; y: number }> = [];
  const formedOuterProfile: Array<{ x: number; y: number }> = [];
  const formedInnerProfile: Array<{ x: number; y: number }> = [];
  const formedNeutralProfile: Array<{ x: number; y: number }> = [];

  let cx = 0;
  let cy = 0;
  let psi = 0; // tangent angle in radians (0 = +X, +pi/2 = +Y up)

  const pushCenterAndFaces = (
    x: number,
    y: number,
    angle: number,
    kLocal = effectiveK,
    bendDir = 1
  ) => {
    const nx = -Math.sin(angle);
    const ny = Math.cos(angle);
    formedPolyline.push({ x, y });
    // Top face (+normal), Bottom face (-normal)
    formedInnerProfile.push({ x: x + nx * (T * 0.5), y: y + ny * (T * 0.5) });
    formedOuterProfile.push({ x: x - nx * (T * 0.5), y: y - ny * (T * 0.5) });
    // Neutral axis shifts toward inside face (bendDir * +normal) by (0.5 - K) * T
    const nOffset = bendDir * (0.5 - kLocal) * T;
    formedNeutralProfile.push({ x: x + nx * nOffset, y: y + ny * nOffset });
  };

  const firstDir = bends[0]?.direction === 'down' ? -1 : 1;
  pushCenterAndFaces(cx, cy, psi, bends[0]?.kFactor ?? effectiveK, firstDir);

  for (let i = 0; i < numFlanges; i++) {
    const sLen = straightLengths[i];
    cx += Math.cos(psi) * sLen;
    cy += Math.sin(psi) * sLen;
    const refBend = i < numBends ? bends[i] : bends[numBends - 1];
    const refDir = refBend?.direction === 'down' ? -1 : 1;
    pushCenterAndFaces(cx, cy, psi, refBend?.kFactor ?? effectiveK, refDir);

    if (i < numBends) {
      const b = bends[i];
      const dir = b.direction === 'up' ? 1 : -1;
      const rCenter = b.insideRadius + T * 0.5;
      const thetaRad = b.bendAngleDeg * DEG2RAD;
      // Normal pointing toward arc center: dir * (-sin(psi), cos(psi))
      const acx = cx + dir * -Math.sin(psi) * rCenter;
      const acy = cy + dir * Math.cos(psi) * rCenter;

      // Vector from arc center to current point
      const startVecAngle = Math.atan2(cy - acy, cx - acx);
      const steps = Math.max(10, Math.round(b.bendAngleDeg / 4));

      for (let s = 1; s <= steps; s++) {
        const frac = s / steps;
        const a = startVecAngle + dir * thetaRad * frac;
        const px = acx + Math.cos(a) * rCenter;
        const py = acy + Math.sin(a) * rCenter;
        const localPsi = psi + dir * thetaRad * frac;

        const nx = -Math.sin(localPsi);
        const ny = Math.cos(localPsi);
        formedPolyline.push({ x: px, y: py });
        formedInnerProfile.push({ x: px + nx * (T * 0.5), y: py + ny * (T * 0.5) });
        formedOuterProfile.push({ x: px - nx * (T * 0.5), y: py - ny * (T * 0.5) });

        // Neutral axis lies at R_i + K*T from arc center (measured from inside wall)
        const rNeutralFromCenter = b.insideRadius + b.kFactor * T;
        formedNeutralProfile.push({
          x: acx + Math.cos(a) * rNeutralFromCenter,
          y: acy + Math.sin(a) * rNeutralFromCenter,
        });
      }

      psi += dir * thetaRad;
      const endAngle = startVecAngle + dir * thetaRad;
      cx = acx + Math.cos(endAngle) * rCenter;
      cy = acy + Math.sin(endAngle) * rCenter;
    }
  }

  // Bounding box of formed profile
  const allPts = [...formedInnerProfile, ...formedOuterProfile];
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity;
  for (const p of allPts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  const flatLengthMm = unit === 'in' ? totalFlatLength * 25.4 : totalFlatLength;
  const volumeM3 = (flatLengthMm / 1000) * (thicknessMm / 1000) * (widthMm / 1000);
  const partMassKg = volumeM3 * mat.densityKgM3;

  if (input.process === 'air' && usedVDie > 0) {
    const naturalRi = 0.16 * usedVDie;
    if (Math.abs(baseInsideRadius - naturalRi) / Math.max(1e-4, naturalRi) > 0.35) {
      warnings.push(
        `Air bending with V=${usedVDie.toFixed(2)} ${unit} naturally forms Ri ≈ ${naturalRi.toFixed(2)} ${unit} (current Ri=${baseInsideRadius.toFixed(2)} ${unit}).`
      );
    }
  }

  return {
    totalFlatLength,
    totalFormedEnvelopeWidth: isFinite(maxX - minX) ? maxX - minX : 0,
    totalFormedEnvelopeHeight: isFinite(maxY - minY) ? maxY - minY : 0,
    effectiveKFactor: effectiveK,
    recommendedVDie,
    usedVDie,
    tonnagePerMeterKN,
    totalTonnageKN,
    totalTonnageUS,
    minFlangeLength,
    partMassKg,
    bends,
    flatSegments,
    formedPolyline,
    formedInnerProfile,
    formedOuterProfile,
    formedNeutralProfile,
    warnings,
  };
}
