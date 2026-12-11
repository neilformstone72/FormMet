import { MATERIAL_DATABASE } from '../data/materials';
import {
  BracketBendLine,
  BracketDesignInput,
  BracketDesignResult,
  BracketFastenerPreset,
  BracketHole,
  UnitSystem,
} from '../types/engineering';

function roundVal(val: number, dec: number): number {
  const f = Math.pow(10, dec);
  return Math.round(val * f) / f;
}

export function getFastenerHoleDia(
  preset: BracketFastenerPreset,
  unit: UnitSystem
): number | null {
  const mapMm: Record<BracketFastenerPreset, number | null> = {
    custom: null,
    m6: 6.5,
    m8: 8.5,
    m10: 10.5,
    m12: 12.5,
    '3/8': 9.8,
    '7/16': 11.4,
    '1/2': 13.0,
  };
  const mm = mapMm[preset];
  if (mm === null) return null;
  if (unit === 'in') return roundVal(mm / 25.4, 3);
  return roundVal(mm, 1);
}

export function createDefaultBracketInput(unit: UnitSystem): BracketDesignInput {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number, dec = unit === 'in' ? 3 : 1) => Number((mm * s).toFixed(dec));
  return {
    materialId: 'mild-steel-a36',
    customUtsMPa: 400,
    customYieldMPa: 250,
    customModulusGPa: 200,
    bracketType: 'clevis-u',
    thickness: r(4.0, unit === 'in' ? 3 : 2),
    quantity: 2,
    insideBendRadius: r(4.0, unit === 'in' ? 3 : 2),
    kFactorMode: 'auto',
    manualKFactor: 0.42,
    width: r(46, unit === 'in' ? 2 : 0),
    height: r(56, unit === 'in' ? 2 : 0),
    clevisInsideGap: r(50.8, unit === 'in' ? 2 : 1),
    baseLegLength: r(45, unit === 'in' ? 2 : 0),
    matingTubeOD: r(44.45, unit === 'in' ? 3 : 2),
    secondaryTubeOD: r(38.1, unit === 'in' ? 3 : 2),
    jointAngleDeg: 90,
    includeTubeSaddle: true,
    weldReliefNotch: r(6.0, unit === 'in' ? 2 : 1),
    scallopDepth: r(12.0, unit === 'in' ? 2 : 1),
    includeFlangeLip: false,
    flangeLipWidth: r(18.0, unit === 'in' ? 2 : 1),
    fastenerPreset: '1/2',
    boltHoleDia: r(13.0, unit === 'in' ? 3 : 1),
    holeCount: 1,
    holeCenterHeight: r(34, unit === 'in' ? 2 : 0),
    holeSpacing: r(24, unit === 'in' ? 2 : 0),
    cornerRadius: r(16, unit === 'in' ? 2 : 0),
    includeLighteningHole: false,
    lighteningHoleDia: r(25.4, unit === 'in' ? 2 : 1),
    lighteningDimpleFlare: false,
  };
}

function addRoundedTabProfile(
  pts: Array<{ x: number; y: number }>,
  width: number,
  height: number,
  cornerRadius: number,
  tubeSaddleRadius: number | null,
  originX = 0,
  originY = 0
) {
  const r = Math.min(cornerRadius, width * 0.48, height * 0.55);
  // Bottom edge (left to right)
  if (tubeSaddleRadius && tubeSaddleRadius > width * 0.5) {
    const sagitta =
      tubeSaddleRadius - Math.sqrt(Math.max(0, tubeSaddleRadius * tubeSaddleRadius - (width * 0.5) * (width * 0.5)));
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const xLocal = (i / steps) * width;
      const dx = xLocal - width * 0.5;
      const yArc =
        tubeSaddleRadius - Math.sqrt(Math.max(0, tubeSaddleRadius * tubeSaddleRadius - dx * dx));
      // Shift so outer saddle tips touch y = 0 and center rises by sagitta
      pts.push({ x: originX + xLocal, y: originY + (sagitta - yArc) });
    }
  } else {
    pts.push({ x: originX, y: originY });
    pts.push({ x: originX + width, y: originY });
  }

  // Right vertical up to top-right corner arc
  const arcSegs = 10;
  pts.push({ x: originX + width, y: originY + height - r });
  for (let i = 1; i <= arcSegs; i++) {
    const a = (i / arcSegs) * (Math.PI * 0.5);
    pts.push({
      x: originX + width - r + r * Math.cos(a),
      y: originY + height - r + r * Math.sin(a),
    });
  }
  // Top flat between radii
  if (width - 2 * r > 0.01) {
    pts.push({ x: originX + r, y: originY + height });
  }
  // Top-left corner arc
  for (let i = 1; i <= arcSegs; i++) {
    const a = Math.PI * 0.5 + (i / arcSegs) * (Math.PI * 0.5);
    pts.push({
      x: originX + r + r * Math.cos(a),
      y: originY + height - r + r * Math.sin(a),
    });
  }
  pts.push({ x: originX, y: originY });
}

function pointInPolygonArea(pts: Array<{ x: number; y: number }>): number {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a.x * b.y - b.x * a.y;
  }
  return Math.abs(area) * 0.5;
}

export function calculateBracketDesign(
  input: BracketDesignInput,
  unit: UnitSystem
): BracketDesignResult {
  const toMm = unit === 'in' ? 25.4 : 1;
  const fromMm = 1 / toMm;
  const dec = unit === 'in' ? 3 : 2;
  const warnings: string[] = [];

  const mat = MATERIAL_DATABASE.find((m) => m.id === input.materialId);
  const utsMPa = mat ? mat.utsMPa : Math.max(50, input.customUtsMPa || 400);
  const yieldMPa = mat ? mat.yieldMPa : Math.max(40, input.customYieldMPa || 250);
  const densityKgM3 = mat ? mat.densityKgM3 : 7850;
  const minBendMult = mat ? mat.minBendRadiusMultiplier : 1.0;

  const tMm = Math.max(0.8, input.thickness * toMm);
  const qty = Math.max(1, Math.round(input.quantity || 1));
  const riMm = Math.max(0.5, input.insideBendRadius * toMm);
  const widthMm = Math.max(12, input.width * toMm);
  const heightMm = Math.max(16, input.height * toMm);
  const clevisGapMm = Math.max(10, input.clevisInsideGap * toMm);
  const baseLegMm = Math.max(14, input.baseLegLength * toMm);
  const tubeAMm = Math.max(12, input.matingTubeOD * toMm);
  const tubeBMm = Math.max(12, input.secondaryTubeOD * toMm);
  const angleDeg = Math.min(135, Math.max(45, input.jointAngleDeg || 90));
  const angleRad = (angleDeg * Math.PI) / 180;
  const notchMm = Math.max(0, Math.min(Math.min(widthMm, heightMm) * 0.35, input.weldReliefNotch * toMm));
  const scallopMm = Math.max(0, input.scallopDepth * toMm);
  const lipWidthMm = Math.max(6, input.flangeLipWidth * toMm);

  const boltDiaMm = Math.max(3, input.boltHoleDia * toMm);
  const holeCount = input.holeCount === 2 ? 2 : 1;
  const holeHeightMm = Math.max(boltDiaMm * 0.8, input.holeCenterHeight * toMm);
  const holeSpacingMm = Math.max(boltDiaMm * 1.4, input.holeSpacing * toMm);
  const cornerRMm = Math.max(2, input.cornerRadius * toMm);
  const lightDiaMm = Math.max(6, input.lighteningHoleDia * toMm);

  // DIN 6935 K-factor & 90-degree bend allowance
  let effectiveK = input.manualKFactor;
  if (input.kFactorMode === 'auto') {
    const ratio = riMm / tMm;
    if (ratio < 1.0) {
      effectiveK = 0.33 + 0.05 * ratio;
    } else if (ratio < 3.0) {
      effectiveK = 0.38 + 0.04 * (ratio - 1.0);
    } else {
      effectiveK = Math.min(0.49, 0.46 + 0.015 * (ratio - 3.0));
    }
  }
  effectiveK = Math.min(0.5, Math.max(0.25, effectiveK));

  const bendAngleRad = Math.PI * 0.5;
  const bendAllowanceMm = bendAngleRad * (riMm + effectiveK * tMm);
  const ossbMm = riMm + tMm;
  const bendDeductionMm = Math.max(0, 2 * ossbMm - bendAllowanceMm);

  // Minimum press brake V-die & flange check (V ≈ 8T)
  const vDieMm = Math.max(6, tMm * 8);
  const minFlangeForDieMm = vDieMm * 0.7;
  let flangeWarning = false;

  const flatOutline: Array<{ x: number; y: number }> = [];
  const flatHoles: BracketHole[] = [];
  const bendLines: BracketBendLine[] = [];
  const formedOutline: Array<{ x: number; y: number }> = [];
  const formedHoles: BracketHole[] = [];

  let flatBlankWidthMm = widthMm;
  let flatBlankHeightMm = heightMm;
  let minBoltEdgeMarginMm = Infinity;
  let totalBendLenMm = 0;

  if (input.bracketType === 'tube-tab') {
    const saddleR = input.includeTubeSaddle ? tubeAMm * 0.5 : null;
    const saddleSag =
      saddleR && saddleR > widthMm * 0.5
        ? saddleR - Math.sqrt(Math.max(0, saddleR * saddleR - (widthMm * 0.5) * (widthMm * 0.5)))
        : 0;
    addRoundedTabProfile(flatOutline, widthMm, heightMm, cornerRMm, saddleR, 0, 0);
    flatOutline.forEach((p) => formedOutline.push({ ...p }));

    const actualHoleY = Math.min(heightMm - boltDiaMm * 0.65, holeHeightMm + saddleSag * 0.35);
    if (holeCount === 2 && widthMm >= holeSpacingMm + boltDiaMm * 2) {
      const x1 = widthMm * 0.5 - holeSpacingMm * 0.5;
      const x2 = widthMm * 0.5 + holeSpacingMm * 0.5;
      flatHoles.push(
        { id: 'b1', x: x1, y: actualHoleY, dia: boltDiaMm, kind: 'bolt' },
        { id: 'b2', x: x2, y: actualHoleY, dia: boltDiaMm, kind: 'bolt' }
      );
      minBoltEdgeMarginMm = Math.min(
        x1 - boltDiaMm * 0.5,
        heightMm - actualHoleY - boltDiaMm * 0.5
      );
    } else {
      const hx = widthMm * 0.5;
      flatHoles.push({ id: 'b1', x: hx, y: actualHoleY, dia: boltDiaMm, kind: 'bolt' });
      minBoltEdgeMarginMm = Math.min(
        hx - boltDiaMm * 0.5,
        heightMm - actualHoleY - boltDiaMm * 0.5,
        actualHoleY - saddleSag - boltDiaMm * 0.5
      );
    }

    if (input.includeLighteningHole && actualHoleY - saddleSag > lightDiaMm * 1.45) {
      const ly = saddleSag + (actualHoleY - saddleSag) * 0.45;
      flatHoles.push({
        id: 'l1',
        x: widthMm * 0.5,
        y: ly,
        dia: lightDiaMm,
        kind: 'lightening',
      });
    }
    flatHoles.forEach((h) => formedHoles.push({ ...h }));
    flatBlankWidthMm = widthMm;
    flatBlankHeightMm = heightMm;
  } else if (input.bracketType === 'l-bracket') {
    // Unfolded flat along X: [base leg] | [bend line] | [upright leg]
    const totalFlatLenMm = Math.max(20, baseLegMm + heightMm - bendDeductionMm);
    const bendCenterX = Math.max(6, baseLegMm - ossbMm + bendAllowanceMm * 0.5);
    const r = Math.min(cornerRMm, widthMm * 0.42);
    // Flat outline with rounded corners on upright (right) end and base (left) end
    flatOutline.push(
      { x: r, y: 0 },
      { x: totalFlatLenMm - r, y: 0 },
      { x: totalFlatLenMm, y: r },
      { x: totalFlatLenMm, y: widthMm - r },
      { x: totalFlatLenMm - r, y: widthMm },
      { x: r, y: widthMm },
      { x: 0, y: widthMm - r },
      { x: 0, y: r }
    );
    bendLines.push({
      x1: bendCenterX,
      y1: 0,
      x2: bendCenterX,
      y2: widthMm,
      angleDeg: 90,
      label: '90° UP',
    });
    totalBendLenMm = widthMm;

    // Upright leg bolt hole(s) measured from bend outside heel (= totalFlatLenMm - heightMm)
    const uprightHoleX = Math.min(
      totalFlatLenMm - boltDiaMm * 0.7,
      totalFlatLenMm - heightMm + holeHeightMm
    );
    // Base mounting hole(s) centered on base foot
    const baseHoleX = Math.max(boltDiaMm * 0.75, (baseLegMm - ossbMm) * 0.55);

    if (holeCount === 2 && widthMm >= holeSpacingMm + boltDiaMm * 2) {
      const y1 = widthMm * 0.5 - holeSpacingMm * 0.5;
      const y2 = widthMm * 0.5 + holeSpacingMm * 0.5;
      flatHoles.push(
        { id: 'b1', x: uprightHoleX, y: y1, dia: boltDiaMm, kind: 'bolt' },
        { id: 'b2', x: uprightHoleX, y: y2, dia: boltDiaMm, kind: 'bolt' },
        { id: 'b3', x: baseHoleX, y: y1, dia: boltDiaMm, kind: 'bolt' },
        { id: 'b4', x: baseHoleX, y: y2, dia: boltDiaMm, kind: 'bolt' }
      );
      minBoltEdgeMarginMm = Math.min(
        y1 - boltDiaMm * 0.5,
        totalFlatLenMm - uprightHoleX - boltDiaMm * 0.5,
        baseHoleX - boltDiaMm * 0.5
      );
    } else {
      const ym = widthMm * 0.5;
      flatHoles.push(
        { id: 'b1', x: uprightHoleX, y: ym, dia: boltDiaMm, kind: 'bolt' },
        { id: 'b2', x: baseHoleX, y: ym, dia: boltDiaMm, kind: 'bolt' }
      );
      minBoltEdgeMarginMm = Math.min(
        ym - boltDiaMm * 0.5,
        totalFlatLenMm - uprightHoleX - boltDiaMm * 0.5,
        baseHoleX - boltDiaMm * 0.5
      );
    }

    // Formed side view L-profile (X = base 0..baseLegMm, Y = upright 0..heightMm)
    formedOutline.push(
      { x: 0, y: 0 },
      { x: baseLegMm, y: 0 },
      { x: baseLegMm, y: tMm },
      { x: tMm, y: tMm },
      { x: tMm, y: heightMm },
      { x: 0, y: heightMm }
    );
    flatBlankWidthMm = totalFlatLenMm;
    flatBlankHeightMm = widthMm;

    if (baseLegMm < minFlangeForDieMm || heightMm < minFlangeForDieMm) {
      flangeWarning = true;
    }
  } else if (input.bracketType === 'clevis-u') {
    // U-Clevis unfolded along X: [left ear] | [bend 1] | [bottom web] | [bend 2] | [right ear]
    const outBottomW = clevisGapMm + 2 * tMm;
    const totalFlatLenMm = Math.max(30, 2 * heightMm + outBottomW - 2 * bendDeductionMm);
    const bend1X = Math.max(8, heightMm - ossbMm + bendAllowanceMm * 0.5);
    const bend2X = Math.min(
      totalFlatLenMm - 8,
      bend1X + (clevisGapMm - 2 * riMm) + bendAllowanceMm
    );

    const earR = Math.min(cornerRMm, widthMm * 0.48, (heightMm - ossbMm) * 0.85);
    // Flat pattern with rounded ends on both left & right ears
    flatOutline.push(
      { x: earR, y: 0 },
      { x: totalFlatLenMm - earR, y: 0 },
      { x: totalFlatLenMm, y: earR },
      { x: totalFlatLenMm, y: widthMm - earR },
      { x: totalFlatLenMm - earR, y: widthMm },
      { x: earR, y: widthMm },
      { x: 0, y: widthMm - earR },
      { x: 0, y: earR }
    );
    bendLines.push(
      { x1: bend1X, y1: 0, x2: bend1X, y2: widthMm, angleDeg: 90, label: '90° UP' },
      { x1: bend2X, y1: 0, x2: bend2X, y2: widthMm, angleDeg: 90, label: '90° UP' }
    );
    totalBendLenMm = widthMm;

    // Ear bolt holes aligned symmetrically from outside base bottom
    const distFromEarTip = Math.max(boltDiaMm * 0.75, heightMm - holeHeightMm);
    const leftHoleX = distFromEarTip;
    const rightHoleX = totalFlatLenMm - distFromEarTip;
    const ym = widthMm * 0.5;
    flatHoles.push(
      { id: 'b1', x: leftHoleX, y: ym, dia: boltDiaMm, kind: 'bolt' },
      { id: 'b2', x: rightHoleX, y: ym, dia: boltDiaMm, kind: 'bolt' }
    );
    minBoltEdgeMarginMm = Math.min(
      ym - boltDiaMm * 0.5,
      distFromEarTip - boltDiaMm * 0.5
    );

    if (input.includeLighteningHole && clevisGapMm > lightDiaMm * 1.35 && widthMm > lightDiaMm * 1.35) {
      flatHoles.push({
        id: 'l1',
        x: totalFlatLenMm * 0.5,
        y: ym,
        dia: lightDiaMm,
        kind: 'lightening',
      });
    }

    // Formed front view U-channel (showing outside gap + ears + bolt centerline)
    formedOutline.push(
      { x: 0, y: 0 },
      { x: outBottomW, y: 0 },
      { x: outBottomW, y: heightMm },
      { x: outBottomW - tMm, y: heightMm },
      { x: outBottomW - tMm, y: tMm },
      { x: tMm, y: tMm },
      { x: tMm, y: heightMm },
      { x: 0, y: heightMm }
    );
    formedHoles.push({
      id: 'clevis-axis',
      x: outBottomW * 0.5,
      y: Math.min(heightMm - boltDiaMm * 0.65, holeHeightMm),
      dia: boltDiaMm,
      kind: 'bolt',
    });

    flatBlankWidthMm = totalFlatLenMm;
    flatBlankHeightMm = widthMm;

    if (heightMm < minFlangeForDieMm || clevisGapMm < tMm * 2.5) {
      flangeWarning = true;
    }
  } else if (input.bracketType === 'corner-gusset') {
    // Leg A along +X (length = widthMm), Leg B at jointAngleDeg (length = heightMm)
    const tipAx = widthMm;
    const tipAy = 0;
    const tipBx = heightMm * Math.cos(angleRad);
    const tipBy = heightMm * Math.sin(angleRad);

    // Corner weld relief notch near apex (0,0)
    if (notchMm > 0.5) {
      flatOutline.push(
        { x: notchMm, y: 0 },
        { x: tipAx, y: 0 }
      );
    } else {
      flatOutline.push({ x: 0, y: 0 }, { x: tipAx, y: 0 });
    }

    // Hypotenuse from tipA to tipB (with optional concave scallop OR folded stiffener lip)
    const hypLen = Math.hypot(tipBx - tipAx, tipBy - tipAy);
    const ux = (tipBx - tipAx) / Math.max(1e-6, hypLen);
    const uy = (tipBy - tipAy) / Math.max(1e-6, hypLen);
    // Outward normal away from origin (to right of A->B vector)
    const nx = uy;
    const ny = -ux;
    // Ensure normal points away from (0,0)
    const dotOrigin = nx * (0 - tipAx) + ny * (0 - tipAy);
    const outX = dotOrigin > 0 ? -nx : nx;
    const outY = dotOrigin > 0 ? -ny : ny;

    if (input.includeFlangeLip) {
      const lipExt = Math.max(4, lipWidthMm - ossbMm + bendAllowanceMm * 0.5);
      const bendOffset = Math.max(0, bendAllowanceMm * 0.5 - ossbMm);
      const bx1 = tipAx + outX * bendOffset;
      const by1 = tipAy + outY * bendOffset;
      const bx2 = tipBx + outX * bendOffset;
      const by2 = tipBy + outY * bendOffset;
      flatOutline.push(
        { x: tipAx + outX * lipExt, y: tipAy + outY * lipExt },
        { x: tipBx + outX * lipExt, y: tipBy + outY * lipExt }
      );
      bendLines.push({
        x1: bx1,
        y1: by1,
        x2: bx2,
        y2: by2,
        angleDeg: 90,
        label: '90° LIP',
      });
      totalBendLenMm = hypLen;
      if (lipWidthMm < minFlangeForDieMm) flangeWarning = true;
    } else if (scallopMm > 0.5) {
      const steps = 16;
      const midX = (tipAx + tipBx) * 0.5;
      const midY = (tipAy + tipBy) * 0.5;
      const maxSafeScallop = Math.hypot(midX, midY) * 0.48;
      const actualScallop = Math.min(scallopMm, maxSafeScallop);
      for (let i = 1; i < steps; i++) {
        const u = i / steps;
        const bx = tipAx + (tipBx - tipAx) * u;
        const by = tipAy + (tipBy - tipAy) * u;
        const bulge = Math.sin(u * Math.PI) * actualScallop;
        flatOutline.push({ x: bx - outX * bulge, y: by - outY * bulge });
      }
    }

    flatOutline.push({ x: tipBx, y: tipBy });
    if (notchMm > 0.5) {
      flatOutline.push({ x: notchMm * Math.cos(angleRad), y: notchMm * Math.sin(angleRad) });
    }

    // Lightening / Dimple hole at gusset centroid
    const centX = (tipAx + tipBx) / 3;
    const centY = (tipBy) / 3;
    if (input.includeLighteningHole) {
      flatHoles.push({
        id: 'l1',
        x: centX,
        y: centY,
        dia: lightDiaMm,
        kind: 'lightening',
      });
    }

    flatOutline.forEach((p) => formedOutline.push({ ...p }));
    flatHoles.forEach((h) => formedHoles.push({ ...h }));

    const xs = flatOutline.map((p) => p.x);
    const ys = flatOutline.map((p) => p.y);
    flatBlankWidthMm = Math.max(...xs) - Math.min(...xs);
    flatBlankHeightMm = Math.max(...ys) - Math.min(...ys);
    minBoltEdgeMarginMm = boltDiaMm * 1.5;
  } else {
    // 'tube-saddle-gusset': Fits between Tube A (along +X, OD = tubeAMm) & Tube B (along angleRad, OD = tubeBMm)
    const rA = tubeAMm * 0.5;
    const rB = tubeBMm * 0.5;
    // Start gusset leg curves from the tube surface offset so the points hug Tube A and Tube B
    // In the centerline plane, Tube A outer edge sits at y = rA, Tube B outer edge sits at dist = rB from leg B centerline.
    // Intersection of outer tube lines:
    const sinA = Math.max(0.25, Math.sin(angleRad));
    const cosA = Math.cos(angleRad);
    const apexX = (rB + rA * cosA) / sinA;
    const apexY = rA;

    const endAx = Math.max(apexX + 18, widthMm);
    const endBx = apexX + Math.max(18, heightMm) * cosA;
    const endBy = apexY + Math.max(18, heightMm) * sinA;

    // Along Tube A edge (apex -> endA)
    if (notchMm > 0.5) {
      flatOutline.push({ x: apexX + notchMm, y: apexY });
    } else {
      flatOutline.push({ x: apexX, y: apexY });
    }
    flatOutline.push({ x: endAx, y: apexY });

    // Optional scalloped hypotenuse
    const hypLen = Math.hypot(endBx - endAx, endBy - apexY);
    const ux = (endBx - endAx) / Math.max(1e-6, hypLen);
    const uy = (endBy - apexY) / Math.max(1e-6, hypLen);
    const nx = uy;
    const ny = -ux;
    const dotOrigin = nx * (apexX - endAx) + ny * (apexY - apexY);
    const outX = dotOrigin > 0 ? -nx : nx;
    const outY = dotOrigin > 0 ? -ny : ny;

    if (scallopMm > 0.5) {
      const steps = 16;
      const midX = (endAx + endBx) * 0.5;
      const midY = (apexY + endBy) * 0.5;
      const maxScallop = Math.hypot(midX - apexX, midY - apexY) * 0.45;
      const actualScallop = Math.min(scallopMm, maxScallop);
      for (let i = 1; i < steps; i++) {
        const u = i / steps;
        const bx = endAx + (endBx - endAx) * u;
        const by = apexY + (endBy - apexY) * u;
        const bulge = Math.sin(u * Math.PI) * actualScallop;
        flatOutline.push({ x: bx - outX * bulge, y: by - outY * bulge });
      }
    }

    flatOutline.push({ x: endBx, y: endBy });
    if (notchMm > 0.5) {
      flatOutline.push({ x: apexX + notchMm * cosA, y: apexY + notchMm * sinA });
    }

    // Shift flatOutline so minX = 0, minY = 0 in a single pass
    let minX = Infinity;
    let minY = Infinity;
    for (let i = 0; i < flatOutline.length; i++) {
      if (flatOutline[i].x < minX) minX = flatOutline[i].x;
      if (flatOutline[i].y < minY) minY = flatOutline[i].y;
    }
    for (let i = 0; i < flatOutline.length; i++) {
      flatOutline[i].x -= minX;
      flatOutline[i].y -= minY;
    }

    if (input.includeLighteningHole) {
      const cx = (apexX - minX + (endAx - minX) + (endBx - minX)) / 3;
      const cy = (apexY - minY + (apexY - minY) + (endBy - minY)) / 3;
      flatHoles.push({
        id: 'l1',
        x: cx,
        y: cy,
        dia: lightDiaMm,
        kind: 'lightening',
      });
    }

    for (let i = 0; i < flatOutline.length; i++) {
      formedOutline.push({ x: flatOutline[i].x, y: flatOutline[i].y });
    }
    for (let i = 0; i < flatHoles.length; i++) {
      formedHoles.push({ ...flatHoles[i] });
    }
    minBoltEdgeMarginMm = boltDiaMm * 1.5;
  }

  // Normalize flatOutline & holes to origin (0,0) and compute extents in a single pass
  let rawMinX = Infinity;
  let rawMinY = Infinity;
  let rawMaxX = -Infinity;
  let rawMaxY = -Infinity;
  for (let i = 0; i < flatOutline.length; i++) {
    const p = flatOutline[i];
    if (p.x < rawMinX) rawMinX = p.x;
    if (p.y < rawMinY) rawMinY = p.y;
    if (p.x > rawMaxX) rawMaxX = p.x;
    if (p.y > rawMaxY) rawMaxY = p.y;
  }
  if (Math.abs(rawMinX) > 1e-6 || Math.abs(rawMinY) > 1e-6) {
    for (let i = 0; i < flatOutline.length; i++) {
      flatOutline[i].x -= rawMinX;
      flatOutline[i].y -= rawMinY;
    }
    for (let i = 0; i < flatHoles.length; i++) {
      flatHoles[i].x -= rawMinX;
      flatHoles[i].y -= rawMinY;
    }
    for (let i = 0; i < bendLines.length; i++) {
      bendLines[i].x1 -= rawMinX;
      bendLines[i].y1 -= rawMinY;
      bendLines[i].x2 -= rawMinX;
      bendLines[i].y2 -= rawMinY;
    }
    rawMaxX -= rawMinX;
    rawMaxY -= rawMinY;
  }

  flatBlankWidthMm = Number.isFinite(rawMaxX) ? rawMaxX : 0;
  flatBlankHeightMm = Number.isFinite(rawMaxY) ? rawMaxY : 0;

  // Bolt hole edge margin & strength checks
  const hasBoltHoles =
    input.bracketType === 'tube-tab' ||
    input.bracketType === 'l-bracket' ||
    input.bracketType === 'clevis-u';

  const recEdgeMarginMm = boltDiaMm * 1.5;
  const edgeMarginRatio = hasBoltHoles
    ? minBoltEdgeMarginMm / Math.max(0.5, boltDiaMm)
    : 2.0;
  const edgeMarginWarning = hasBoltHoles && edgeMarginRatio < 1.35;

  if (edgeMarginWarning) {
    warnings.push(
      `Bolt hole edge margin (${(minBoltEdgeMarginMm * fromMm).toFixed(2)} ${unit}, ${edgeMarginRatio.toFixed(2)}×D) is below the 1.35×D minimum tear-out margin. Target ≥ 1.5×D (${(recEdgeMarginMm * fromMm).toFixed(2)} ${unit}).`
    );
  }
  if (flangeWarning) {
    warnings.push(
      `Short flange leg is under the minimum V-die span (~${(minFlangeForDieMm * fromMm).toFixed(1)} ${unit} for 8×T die). Add sacrificial trim or step up tooling.`
    );
  }
  if (
    (input.bracketType === 'l-bracket' ||
      input.bracketType === 'clevis-u' ||
      (input.bracketType === 'corner-gusset' && input.includeFlangeLip)) &&
    riMm < tMm * minBendMult * 0.9
  ) {
    warnings.push(
      `Inside bend radius (${input.insideBendRadius.toFixed(2)} ${unit}) is tighter than the ${(minBendMult).toFixed(1)}×T minimum crack limit for this alloy.`
    );
  }

  // Structural tear-out & ear cantilever bending capacity (kN)
  const shearTauMPa = utsMPa * 0.58;
  const safeMargin = Math.max(1.5, minBoltEdgeMarginMm);
  const singleBoltTearoutKN = (2 * safeMargin * tMm * shearTauMPa) / 1000;
  const leverArmMm = Math.max(10, holeHeightMm);
  const earSectionModMm3 = (widthMm * Math.pow(tMm, 2)) / 6;
  const earBendingCapacityKN =
    ((yieldMPa * earSectionModMm3) / leverArmMm / 1000) *
    (input.bracketType === 'clevis-u' ? 2 : 1);

  const pressBrakeForceKN =
    totalBendLenMm > 0 ? (1.33 * utsMPa * totalBendLenMm * tMm * tMm) / (vDieMm * 1000) : 0;

  // Part mass calculation using exact polygon area minus holes
  let areaMm2 = pointInPolygonArea(flatOutline);
  for (const h of flatHoles) {
    areaMm2 = Math.max(10, areaMm2 - Math.PI * Math.pow(h.dia * 0.5, 2));
  }
  const partMassKg = areaMm2 * tMm * 1e-9 * densityKgM3;
  const totalBatchMassKg = partMassKg * qty;

  return {
    effectiveKFactor: roundVal(effectiveK, 3),
    bendAllowance: roundVal(bendAllowanceMm * fromMm, dec),
    bendDeduction: roundVal(bendDeductionMm * fromMm, dec),
    flatBlankWidth: roundVal(flatBlankWidthMm * fromMm, dec),
    flatBlankHeight: roundVal(flatBlankHeightMm * fromMm, dec),
    flatOutlinePts: flatOutline.map((p) => ({
      x: roundVal(p.x * fromMm, dec),
      y: roundVal(p.y * fromMm, dec),
    })),
    flatHoles: flatHoles.map((h) => ({
      ...h,
      x: roundVal(h.x * fromMm, dec),
      y: roundVal(h.y * fromMm, dec),
      dia: roundVal(h.dia * fromMm, dec),
    })),
    bendLines: bendLines.map((b) => ({
      ...b,
      x1: roundVal(b.x1 * fromMm, dec),
      y1: roundVal(b.y1 * fromMm, dec),
      x2: roundVal(b.x2 * fromMm, dec),
      y2: roundVal(b.y2 * fromMm, dec),
    })),
    formedOutlinePts: formedOutline.map((p) => ({
      x: roundVal(p.x * fromMm, dec),
      y: roundVal(p.y * fromMm, dec),
    })),
    formedHoles: formedHoles.map((h) => ({
      ...h,
      x: roundVal(h.x * fromMm, dec),
      y: roundVal(h.y * fromMm, dec),
      dia: roundVal(h.dia * fromMm, dec),
    })),
    minBoltEdgeMargin: roundVal(
      (Number.isFinite(minBoltEdgeMarginMm) ? minBoltEdgeMarginMm : 0) * fromMm,
      dec
    ),
    recommendedEdgeMargin: roundVal(recEdgeMarginMm * fromMm, dec),
    edgeMarginRatio: roundVal(edgeMarginRatio, 2),
    edgeMarginWarning,
    minFlangeForDie: roundVal(minFlangeForDieMm * fromMm, dec),
    flangeWarning,
    singleBoltTearoutKN: roundVal(singleBoltTearoutKN, 1),
    earBendingCapacityKN: roundVal(earBendingCapacityKN, 1),
    pressBrakeForceKN: roundVal(pressBrakeForceKN, 1),
    partMassKg: roundVal(partMassKg, 3),
    totalBatchMassKg: roundVal(totalBatchMassKg, 3),
    warnings,
  };
}
