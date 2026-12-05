import { MATERIAL_DATABASE } from '../data/materials';
import {
  ConeFlatLayout,
  PlateRollInput,
  PlateRollResult,
  UnitSystem,
} from '../types/engineering';

const DEG2RAD = Math.PI / 180;

export function createDefaultPlateRollInput(unit: UnitSystem): PlateRollInput {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number, dec = unit === 'in' ? 3 : 2) => Number((mm * s).toFixed(dec));
  return {
    materialId: 'mild-steel-a36',
    customUtsMPa: 400,
    customYieldMPa: 250,
    customModulusGPa: 200,
    profileType: 'cylinder',
    diameterRef: 'od',
    targetDiameter: r(101.6, unit === 'in' ? 3 : 1), // 4" rolled steel tube
    smallEndDiameter: r(63.5, unit === 'in' ? 3 : 1), // 2.5" small end for cone preset
    thickness: r(2.0),
    length: r(300, unit === 'in' ? 2 : 0),
    sweepAngleDeg: 360,
    weldRootGap: r(1.0),
    machineType: 'initial-pinch',
    topRollDiameter: r(55, unit === 'in' ? 2 : 1),
    lowerRollCenterDist: r(85, unit === 'in' ? 2 : 1),
    includePrebendTrim: false,
    kFactorMode: 'auto',
    manualKFactor: 0.48,
  };
}

function resolveDiameters(
  specifiedD: number,
  thickness: number,
  kFactor: number,
  ref: PlateRollInput['diameterRef']
): { od: number; id: number; meanD: number; neutralD: number } {
  const t = Math.max(0.1, thickness);
  let od: number;
  let id: number;
  if (ref === 'od') {
    od = Math.max(t * 2.2, specifiedD);
    id = od - 2 * t;
  } else if (ref === 'id') {
    id = Math.max(t * 0.2, specifiedD);
    od = id + 2 * t;
  } else {
    const mean = Math.max(t * 1.2, specifiedD);
    od = mean + t;
    id = mean - t;
  }
  const meanD = (od + id) * 0.5;
  const neutralD = id + 2 * kFactor * t;
  return { od, id, meanD, neutralD };
}

export function calculatePlateRoll(
  input: PlateRollInput,
  unit: UnitSystem
): PlateRollResult {
  const scaleToMm = unit === 'in' ? 25.4 : 1;
  const scaleFromMm = 1 / scaleToMm;
  const mat = MATERIAL_DATABASE.find((m) => m.id === input.materialId);
  const yieldMPa = mat ? mat.yieldMPa : Math.max(40, input.customYieldMPa);
  const modulusGPa = mat ? mat.elasticModulusGPa : Math.max(40, input.customModulusGPa);
  const density = mat ? mat.densityKgM3 : 7850;
  const minBendMult = mat ? mat.minBendRadiusMultiplier : 1.0;

  const tMm = Math.max(0.2, input.thickness * scaleToMm);
  const lenMm = Math.max(5, input.length * scaleToMm);
  const topRollMm = Math.max(10, input.topRollDiameter * scaleToMm);
  const lowerSpanMm = Math.max(topRollMm * 1.05, input.lowerRollCenterDist * scaleToMm);
  const gapMm = Math.max(0, input.weldRootGap * scaleToMm);

  const sweepDeg =
    input.profileType === 'cylinder'
      ? 360
      : Math.min(360, Math.max(15, input.sweepAngleDeg));

  const majorSpecMm = Math.max(tMm * 2.4, input.targetDiameter * scaleToMm);
  const minorSpecMm =
    input.profileType === 'cone'
      ? Math.max(tMm * 2.2, input.smallEndDiameter * scaleToMm)
      : majorSpecMm;

  // Approximate inside radius first to compute DIN 6935 K-factor smoothly
  const approxIdMm =
    input.diameterRef === 'od'
      ? Math.max(tMm * 0.5, majorSpecMm - 2 * tMm)
      : input.diameterRef === 'id'
        ? majorSpecMm
        : Math.max(tMm * 0.5, majorSpecMm - tMm);
  const approxRiOverT = Math.max(0.25, (approxIdMm * 0.5) / tMm);

  // DIN 6935 continuous K-factor: approaches 0.50 for large D/T plate rolling, drops toward ~0.35 for tight pipe rolls
  const autoK =
    approxRiOverT >= 15
      ? 0.5
      : Number(
          Math.min(
            0.5,
            Math.max(0.33, 0.5 - 0.17 / (1 + approxRiOverT * 0.65))
          ).toFixed(3)
        );
  const effectiveK =
    input.kFactorMode === 'manual'
      ? Math.min(0.5, Math.max(0.25, input.manualKFactor))
      : autoK;

  const majorMm = resolveDiameters(majorSpecMm, tMm, effectiveK, input.diameterRef);
  const minorMm = resolveDiameters(minorSpecMm, tMm, effectiveK, input.diameterRef);

  // Unrolled flat end per edge (mm) based on roller geometry
  let flatSpotMm = 0;
  if (input.machineType === 'pyramid') {
    // Symmetrical 3-roll pyramid leaves ~0.5 * lowerRollCenterDist flat on BOTH lead and tail edges
    flatSpotMm = Math.max(tMm * 1.5, lowerSpanMm * 0.48 - tMm * 0.5);
  } else if (input.machineType === 'initial-pinch') {
    // Asymmetrical 3-roll leaves ~1.5..2.0*T on pre-bent edge unless both ends pre-bent
    flatSpotMm = Math.max(tMm * 1.8, lowerSpanMm * 0.14);
  } else {
    // Double-pinch 4-roll / 3-roll pre-bends both ends cleanly down to ~1.2..1.5*T
    flatSpotMm = Math.max(tMm * 1.2, lowerSpanMm * 0.09);
  }

  // Neutral arc circumference (for cylinder / arc) or slant cone development
  const majorNeutralArcMm = Math.max(
    1,
    Math.PI * majorMm.neutralD * (sweepDeg / 360) - gapMm
  );

  const trimExtraMm = input.includePrebendTrim ? flatSpotMm * 2 : 0;
  let targetNeutralArcMm = majorNeutralArcMm;
  let cutWidthWithTrimMm = majorNeutralArcMm + trimExtraMm;
  let blankWidthMm = cutWidthWithTrimMm;
  let blankHeightMm = lenMm;
  let coneLayoutUnit: ConeFlatLayout | undefined;

  if (input.profileType === 'cone') {
    const rBig = majorMm.neutralD * 0.5;
    const rSmall = minorMm.neutralD * 0.5;
    const rBigOut = majorMm.od * 0.5;
    const rSmallOut = minorMm.od * 0.5;
    const dr = Math.abs(rBig - rSmall);
    const slantMm = Math.hypot(lenMm, dr);

    if (dr < 0.25) {
      // Degenerates cleanly into a cylinder blank
      targetNeutralArcMm = majorNeutralArcMm;
      cutWidthWithTrimMm = majorNeutralArcMm + trimExtraMm;
      blankWidthMm = cutWidthWithTrimMm;
      blankHeightMm = lenMm;
    } else {
      const rHigh = Math.max(rBig, rSmall);
      const rLow = Math.min(rBig, rSmall);
      const R2 = (rHigh * slantMm) / dr;
      const R1 = Math.max(1, R2 - slantMm);
      const R2Out = (Math.max(rBigOut, rSmallOut) * slantMm) / Math.max(0.25, Math.abs(rBigOut - rSmallOut));
      const R1Out = Math.max(1, R2Out - slantMm);

      const sinHalfApex = dr / slantMm;
      const rMid = (R1 + R2) * 0.5;
      const gapAngleDeg = (gapMm / Math.max(1, rMid)) / DEG2RAD;
      const sectorDeg = Math.max(5, Math.min(358, sweepDeg * sinHalfApex - gapAngleDeg));
      const halfRad = (sectorDeg * 0.5) * DEG2RAD;

      targetNeutralArcMm = R2 * (sectorDeg * DEG2RAD);
      cutWidthWithTrimMm = targetNeutralArcMm + trimExtraMm;

      // Build centered annular sector polygon (apex at (0, 0), fan opening upward along +Y)
      const steps = 72;
      const ptsMm: Array<{ x: number; y: number }> = [];
      for (let i = 0; i <= steps; i++) {
        const a = -halfRad + (i / steps) * (halfRad * 2);
        ptsMm.push({ x: R2 * Math.sin(a), y: R2 * Math.cos(a) });
      }
      for (let i = steps; i >= 0; i--) {
        const a = -halfRad + (i / steps) * (halfRad * 2);
        ptsMm.push({ x: R1 * Math.sin(a), y: R1 * Math.cos(a) });
      }

      let minX = Infinity,
        maxX = -Infinity,
        minY = Infinity,
        maxY = -Infinity;
      for (const p of ptsMm) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }

      let baseMinY = minY;
      let normPtsMm: Array<{ x: number; y: number }>;
      let trimPtsUnit: Array<{ x: number; y: number }> | undefined;
      if (input.includePrebendTrim) {
        const trimHalfRad = Math.min(
          Math.PI * 0.995,
          halfRad + flatSpotMm / Math.max(1, rMid)
        );
        const tPtsMm: Array<{ x: number; y: number }> = [];
        for (let i = 0; i <= steps; i++) {
          const a = -trimHalfRad + (i / steps) * (trimHalfRad * 2);
          tPtsMm.push({ x: R2 * Math.sin(a), y: R2 * Math.cos(a) });
        }
        for (let i = steps; i >= 0; i--) {
          const a = -trimHalfRad + (i / steps) * (trimHalfRad * 2);
          tPtsMm.push({ x: R1 * Math.sin(a), y: R1 * Math.cos(a) });
        }
        let tMinX = Infinity,
          tMaxX = -Infinity,
          tMinY = Infinity,
          tMaxY = -Infinity;
        for (const p of tPtsMm) {
          if (p.x < tMinX) tMinX = p.x;
          if (p.x > tMaxX) tMaxX = p.x;
          if (p.y < tMinY) tMinY = p.y;
          if (p.y > tMaxY) tMaxY = p.y;
        }
        baseMinY = tMinY;
        blankWidthMm = tMaxX - tMinX;
        blankHeightMm = tMaxY - tMinY;
        normPtsMm = ptsMm.map((p) => ({
          x: p.x * scaleFromMm,
          y: (p.y - baseMinY) * scaleFromMm,
        }));
        trimPtsUnit = tPtsMm.map((p) => ({
          x: p.x * scaleFromMm,
          y: (p.y - baseMinY) * scaleFromMm,
        }));
      } else {
        blankWidthMm = maxX - minX;
        blankHeightMm = maxY - minY;
        normPtsMm = ptsMm.map((p) => ({
          x: p.x * scaleFromMm,
          y: (p.y - baseMinY) * scaleFromMm,
        }));
      }

      const chordWidthMm = 2 * R2 * Math.sin(halfRad);
      const sagittaR2 = R2 * (1 - Math.cos(halfRad));
      coneLayoutUnit = {
        slantHeight: slantMm * scaleFromMm,
        neutralR1: R1 * scaleFromMm,
        neutralR2: R2 * scaleFromMm,
        outerR1: R1Out * scaleFromMm,
        outerR2: R2Out * scaleFromMm,
        sectorAngleDeg: sectorDeg,
        chordWidth: chordWidthMm * scaleFromMm,
        arcDropHeight: sagittaR2 * scaleFromMm,
        flatPts: normPtsMm,
        trimPts: trimPtsUnit,
      };
    }
  }

  // Elastic-plastic pure bending springback ratio (Rf / Ri)
  // Using K_sb = (sigma_y * R_n) / (E * T)
  const E_MPa = modulusGPa * 1000;
  const rnMm = majorMm.neutralD * 0.5;
  const kSb = (yieldMPa * rnMm) / (E_MPa * tMm);
  const springbackRatio = Math.min(
    0.995,
    Math.max(0.35, 1 - 3 * kSb + 4 * kSb * kSb * kSb)
  );
  const overRollNeutralDMm = majorMm.neutralD * springbackRatio;
  const overRollIDMm = Math.max(tMm * 0.25, overRollNeutralDMm - 2 * effectiveK * tMm);
  const overRollODMm = overRollIDMm + 2 * tMm;
  const springbackAngleDeg = sweepDeg * (1 / springbackRatio - 1);

  // Rolling load & torque estimation for 3-roll bending (plastic hinge M_p = 0.25 * sigma_y * L * T^2)
  const plasticMomentNmm = 0.25 * yieldMPa * lenMm * tMm * tMm;
  const momentArmMm = Math.max(tMm * 3, lowerSpanMm * 0.5);
  const bendingForceN = (2 * plasticMomentNmm) / momentArmMm;
  const requiredBendingForceKN = bendingForceN / 1000;
  const requiredBendingForceUS = requiredBendingForceKN * 0.112404;
  const requiredTorqueNm = (plasticMomentNmm / 1000) * 1.15;

  // D/T, outer fiber elongation, and roller throat checks
  const dOverTRatio = majorMm.od / tMm;
  const outerFiberStrainPct = (tMm / Math.max(0.5, majorMm.neutralD)) * 100;
  const minRollableIdMm = topRollMm * 1.18;
  const minRollableWarning = majorMm.id < minRollableIdMm || minorMm.id < minRollableIdMm;
  const crackRiskWarning = majorMm.id * 0.5 < minBendMult * tMm;

  // Mass of flat blank (kg)
  const areaMm2 =
    input.profileType === 'cone' && coneLayoutUnit
      ? Math.PI *
        (majorMm.neutralD * 0.5 + minorMm.neutralD * 0.5) *
        (sweepDeg / 360) *
        Math.hypot(lenMm, Math.abs(majorMm.neutralD - minorMm.neutralD) * 0.5) +
        trimExtraMm * lenMm
      : cutWidthWithTrimMm * lenMm;
  const partMassKg = (areaMm2 * 1e-6) * (tMm * 1e-3) * density;

  // Cross-section polylines (centered at (0,0) in current unit)
  const arcSteps = 72;
  const gapAngleRad =
    gapMm > 0 ? Math.min(0.35, gapMm / Math.max(1, majorMm.meanD * 0.5)) : 0;
  const effectiveSweepRad = Math.max(0.15, sweepDeg * DEG2RAD - gapAngleRad);
  // Place seam / opening centered at top (+90 deg) for clear visualization
  const startRad = Math.PI * 0.5 + (Math.PI * 2 - effectiveSweepRad) * 0.5;

  const rOutUnit = majorMm.od * 0.5 * scaleFromMm;
  const rInUnit = majorMm.id * 0.5 * scaleFromMm;
  const rNeuUnit = majorMm.neutralD * 0.5 * scaleFromMm;

  const crossSectionOuter: Array<{ x: number; y: number }> = [];
  const crossSectionInner: Array<{ x: number; y: number }> = [];
  const crossSectionNeutral: Array<{ x: number; y: number }> = [];

  for (let i = 0; i <= arcSteps; i++) {
    const a = startRad + (i / arcSteps) * effectiveSweepRad;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    crossSectionOuter.push({ x: rOutUnit * ca, y: rOutUnit * sa });
    crossSectionInner.push({ x: rInUnit * ca, y: rInUnit * sa });
    crossSectionNeutral.push({ x: rNeuUnit * ca, y: rNeuUnit * sa });
  }

  const warnings: string[] = [];
  if (minRollableWarning) {
    warnings.push(
      `Smallest inside diameter (${(Math.min(majorMm.id, minorMm.id) * scaleFromMm).toFixed(2)} ${unit}) is tighter than the 1.18× top roll limit (${(minRollableIdMm * scaleFromMm).toFixed(2)} ${unit}). Use a smaller upper mandrel/roller or roll as half-shells.`
    );
  }
  if (crackRiskWarning) {
    warnings.push(
      `Inside radius is below ${minBendMult.toFixed(1)}×T minimum for ${mat?.name ?? 'material'} — outer wall tension cracking risk.`
    );
  }
  if (springbackRatio < 0.72) {
    warnings.push(
      `High elastic springback (${((1 - springbackRatio) * 100).toFixed(1)}% curvature recovery). Over-roll significantly past target ID/OD or use multiple gradual passes.`
    );
  }
  if (input.machineType === 'pyramid' && !input.includePrebendTrim && sweepDeg >= 350) {
    warnings.push(
      `Pyramid 3-roll leaves ~${(flatSpotMm * scaleFromMm).toFixed(1)} ${unit} flat end per edge. Pre-bend edges in a press brake or enable Pre-Bend Trim Allowance.`
    );
  }

  return {
    effectiveKFactor: effectiveK,
    majorOD: majorMm.od * scaleFromMm,
    majorID: majorMm.id * scaleFromMm,
    majorMeanD: majorMm.meanD * scaleFromMm,
    majorNeutralD: majorMm.neutralD * scaleFromMm,
    minorOD: minorMm.od * scaleFromMm,
    minorID: minorMm.id * scaleFromMm,
    minorMeanD: minorMm.meanD * scaleFromMm,
    minorNeutralD: minorMm.neutralD * scaleFromMm,
    targetNeutralArcLength: targetNeutralArcMm * scaleFromMm,
    flatSpotPerEdge: flatSpotMm * scaleFromMm,
    cutWidthWithTrim: cutWidthWithTrimMm * scaleFromMm,
    blankWidth: blankWidthMm * scaleFromMm,
    blankHeight: blankHeightMm * scaleFromMm,
    minRollableId: minRollableIdMm * scaleFromMm,
    minRollableWarning,
    dOverTRatio,
    outerFiberStrainPct,
    crackRiskWarning,
    springbackRatio,
    overRollTargetID: overRollIDMm * scaleFromMm,
    overRollTargetOD: overRollODMm * scaleFromMm,
    springbackAngleDeg,
    requiredBendingForceKN,
    requiredBendingForceUS,
    requiredTorqueNm,
    partMassKg,
    coneLayout: coneLayoutUnit,
    crossSectionOuter,
    crossSectionInner,
    crossSectionNeutral,
    warnings,
  };
}
