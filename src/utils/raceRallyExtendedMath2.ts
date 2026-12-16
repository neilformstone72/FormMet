import { UnitSystem } from '../types/engineering';
import { fmtLen } from './engineeringRefMath';
import { fmtMass, fmtSpeed } from './raceRallyRefMath';

export type Extended2ToolId =
  | 'pie-cuts-merges'
  | 'corner-notches'
  | 'brake-thermal'
  | 'damper-dyno'
  | 'surge-tanks'
  | 'brake-bells-brackets'
  | 'floating-bobbins'
  | 'radial-caliper-adapters'
  | 'dry-sump-oil-tank';

// ============================================================================
// 17. EXHAUST PIE-CUTS & MERGE COLLECTOR GENERATOR
// ============================================================================

export type HeaderLayoutType = '4-into-1' | '4-2-1' | '3-into-1' | '2-into-1';
export type FiringOrderType =
  | '1-3-4-2'
  | '1-2-4-3'
  | '1-5-3-6-2-4'
  | '1-8-4-3-6-5-7-2';

export interface PieCutInput {
  tubeOdMm: number; // e.g. 76.2mm (3.0")
  wallThicknessMm: number; // e.g. 1.5mm
  totalBendAngleDeg: number; // e.g. 90°
  bendRadiusClrMm: number; // e.g. 76.2mm (1.0D) or 114.3mm (1.5D)
  numCuts: number; // e.g. 5 cuts (gives 6 segments: 2 half-ends + 4 full segments)
  useHalfCutEnds: boolean; // true = ends are perpendicular to straight tube run
  material: 'stainless-304' | 'titanium-gr2' | 'mild-steel' | 'aluminum-6061';
  // Merge collector & header length tuner parameters
  collectorType: 'none' | '4-into-1' | '2-into-1' | '3-into-1' | '6-into-1';
  collectorIncludedAngleDeg: number; // e.g. 15° included (7.5° per side)
  collectorExitDiaMm: number; // e.g. 63.5mm or 76.2mm
  headerLayout?: HeaderLayoutType;
  firingOrder?: FiringOrderType;
  targetPeakTorqueRpm?: number;
  exhaustValveOpeningBbdcDeg?: number;
  primaryOdMm?: number;
  primaryWallMm?: number;
  chokeVelocityRatio?: number; // 0.78–1.00 ratio of choke ID vs equivalent area
}

export interface PieCutSegmentMetric {
  segmentIndex: number;
  isEndSegment: boolean;
  angleDeg: number;
  centerLengthMm: number;
  insideLengthMm: number;
  outsideLengthMm: number;
}

export interface MergeCollectorMetrics {
  layout: HeaderLayoutType;
  firingOrder: FiringOrderType;
  pipesPerMerge: number; // 4, 3, or 2
  primaryOdMm: number;
  primaryIdMm: number;
  primaryCircumferenceMm: number;
  mergeHalfAngleDeg: number;
  includedConeAngleDeg: number;
  sawMiterAngleDeg: number; // bandsaw blade tilt from vertical
  pipeRotationStepDeg: number; // 90° for 4-1, 120° for 3-1, 0° for 2-1
  // Acoustic pulse-tuned lengths (Blair / Vizard wave model)
  tunedTotalLengthMm: number;
  primaryLengthMm: number;
  secondaryLengthMm: number;
  recommendedSecondaryOdMm: number;
  // Collector choke & diffuser megaphone geometry
  chokeIdMm: number;
  chokeOdMm: number;
  diffuserExitOdMm: number;
  diffuserLengthMm: number; // 7° included megaphone for optimal scavenging
  mergeCutBackMaxMm: number;
  collarHeightMm: number;
  // Cylinder pairing & clock sequence around merge collector
  pairingLabel: string;
  rotaryClockOrder: string;
  tuningNote: string;
  // Unwrapped 1:1 merge miter wrap points [xCircumferenceMm, yCutHeightFromCollarMm]
  mergeWrapPoints: Array<[number, number]>;
}

export interface PieCutResult {
  miterHalfAngleDeg: number;
  cutAnglePerSegmentDeg: number;
  totalSegments: number;
  insideArcLengthTotalMm: number;
  outsideArcLengthTotalMm: number;
  centerArcLengthTotalMm: number;
  segments: PieCutSegmentMetric[];
  // Flat wrapper 2D contour points for 1 full segment (unrolled circumference)
  circumferenceMm: number;
  wrapperPoints: Array<[number, number]>;
  // Merge collector metrics
  mergeSliceAngleDeg: number;
  mergeSliceLengthMm: number;
  pyramidStarHeightMm: number;
  collectorLengthMm: number;
  mergeCollector: MergeCollectorMetrics;
  totalWeightKg: number;
}

export function calculatePieCutsAndMerges(input: PieCutInput): PieCutResult {
  const od = Math.max(15, input.tubeOdMm || 76.2);
  const wall = Math.max(0.5, Math.min(od * 0.2, input.wallThicknessMm || 1.5));
  const totAngle = Math.max(5, Math.min(180, input.totalBendAngleDeg || 90));
  const clr = Math.max(od * 0.8, input.bendRadiusClrMm || od * 1.5);
  const nCuts = Math.max(1, Math.min(24, Math.round(input.numCuts || 5)));

  // If half-cut ends are used, there are (nCuts) cut interfaces.
  // Each cut divides the angle by 2*nCuts.
  const miterHalfAngleDeg = totAngle / (2 * nCuts);
  const cutAnglePerSegmentDeg = miterHalfAngleDeg * 2;
  const miterHalfRad = (miterHalfAngleDeg * Math.PI) / 180;

  const totalSegments = input.useHalfCutEnds ? nCuts + 1 : nCuts;
  const segments: PieCutSegmentMetric[] = [];

  const rIn = clr - od / 2;
  const rOut = clr + od / 2;

  // Inside and outside lengths of full segment
  const fullCenterL = 2 * clr * Math.tan(miterHalfRad);
  const fullInL = 2 * rIn * Math.tan(miterHalfRad);
  const fullOutL = 2 * rOut * Math.tan(miterHalfRad);

  // End segment (half segment if used)
  const halfCenterL = clr * Math.tan(miterHalfRad);
  const halfInL = rIn * Math.tan(miterHalfRad);
  const halfOutL = rOut * Math.tan(miterHalfRad);

  if (input.useHalfCutEnds) {
    // 1st end segment
    segments.push({
      segmentIndex: 1,
      isEndSegment: true,
      angleDeg: miterHalfAngleDeg,
      centerLengthMm: halfCenterL,
      insideLengthMm: halfInL,
      outsideLengthMm: halfOutL,
    });
    // Middle full segments
    for (let i = 2; i <= nCuts; i++) {
      segments.push({
        segmentIndex: i,
        isEndSegment: false,
        angleDeg: cutAnglePerSegmentDeg,
        centerLengthMm: fullCenterL,
        insideLengthMm: fullInL,
        outsideLengthMm: fullOutL,
      });
    }
    // Last end segment
    segments.push({
      segmentIndex: nCuts + 1,
      isEndSegment: true,
      angleDeg: miterHalfAngleDeg,
      centerLengthMm: halfCenterL,
      insideLengthMm: halfInL,
      outsideLengthMm: halfOutL,
    });
  } else {
    for (let i = 1; i <= nCuts; i++) {
      segments.push({
        segmentIndex: i,
        isEndSegment: false,
        angleDeg: cutAnglePerSegmentDeg,
        centerLengthMm: fullCenterL,
        insideLengthMm: fullInL,
        outsideLengthMm: fullOutL,
      });
    }
  }

  const insideArcLengthTotalMm = (rIn * totAngle * Math.PI) / 180;
  const outsideArcLengthTotalMm = (rOut * totAngle * Math.PI) / 180;
  const centerArcLengthTotalMm = (clr * totAngle * Math.PI) / 180;

  // Developed flat pattern unrolled cut curve for 1 full segment
  // Circumference C = pi * OD
  const circumferenceMm = Math.PI * od;
  const steps = 48;
  const wrapperPoints: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i++) {
    const frac = i / steps;
    const x = frac * circumferenceMm;
    const thetaC = frac * 2 * Math.PI;
    // Deviation from center line = (OD/2) * tan(alpha) * cos(theta)
    const dy = (od / 2) * Math.tan(miterHalfRad) * Math.cos(thetaC);
    wrapperPoints.push([x, dy]);
  }

  // Merge collector & header length tuner calculations
  const layout: HeaderLayoutType = input.headerLayout ?? '4-into-1';
  const firingOrder: FiringOrderType = input.firingOrder ?? '1-3-4-2';
  const pipesPerMerge = layout === '4-into-1' ? 4 : layout === '3-into-1' ? 3 : 2;
  const primaryOdMm = Math.max(25, input.primaryOdMm ?? 44.45);
  const primaryWallMm = Math.max(0.8, Math.min(primaryOdMm * 0.15, input.primaryWallMm ?? 1.5));
  const primaryIdMm = Math.max(18, primaryOdMm - 2 * primaryWallMm);
  const primaryCircMm = Math.PI * primaryOdMm;

  const incAngle = Math.max(10, Math.min(28, input.collectorIncludedAngleDeg || 15));
  const mergeHalfAngleDeg = incAngle / 2;
  const halfConeRad = (mergeHalfAngleDeg * Math.PI) / 180;
  const mergeSliceAngleDeg = 90 - mergeHalfAngleDeg;
  const mergeSliceLengthMm = primaryOdMm / Math.max(0.05, Math.sin(incAngle * (Math.PI / 180)));
  const pyramidStarHeightMm = (primaryOdMm / 2) / Math.max(0.05, Math.tan(halfConeRad));
  const collectorLengthMm = pyramidStarHeightMm * 1.55;

  // Acoustic wave tuned exhaust length (Blair/Vizard hot gas formula)
  // L_in = (850 * (180 + EVO_BBDC)) / RPM - 3 * ID_in
  const targetRpm = Math.max(2500, Math.min(12500, input.targetPeakTorqueRpm ?? 5800));
  const evoDeg = Math.max(35, Math.min(85, input.exhaustValveOpeningBbdcDeg ?? 55));
  const idIn = primaryIdMm / 25.4;
  const tunedTotalIn = Math.max(14, (850 * (180 + evoDeg)) / targetRpm - 3 * idIn);
  const tunedTotalLengthMm = Math.round(tunedTotalIn * 25.4);

  const primaryLengthMm =
    layout === '4-2-1' ? Math.round(tunedTotalLengthMm * 0.56) : tunedTotalLengthMm;
  const secondaryLengthMm =
    layout === '4-2-1' ? Math.round(tunedTotalLengthMm * 0.44) : 0;
  const recommendedSecondaryOdMm = Number((primaryIdMm * 1.18 + 2 * primaryWallMm).toFixed(1));

  // Merge collector choke throat & diffuser megaphone
  const chokeRatio = Math.max(0.75, Math.min(1.05, input.chokeVelocityRatio ?? 0.86));
  const equivAreaDiaMm = primaryIdMm * Math.sqrt(pipesPerMerge === 4 ? 2.65 : pipesPerMerge === 3 ? 2.2 : 1.72);
  const chokeIdMm = Number(Math.max(primaryIdMm * 1.15, equivAreaDiaMm * chokeRatio).toFixed(1));
  const chokeOdMm = Number((chokeIdMm + 2 * primaryWallMm).toFixed(1));
  const diffuserExitOdMm = Math.max(chokeOdMm + 4, input.collectorExitDiaMm || 63.5);
  // Ideal 7° included (3.5° half-angle) scavenging megaphone cone
  const diffuserLengthMm = Math.round(
    Math.max(60, ((diffuserExitOdMm - chokeOdMm) / 2) / Math.tan((3.5 * Math.PI) / 180))
  );

  // Exact 3D merge miter wrap curve for 1 primary pipe (circumference 0 -> pi*OD)
  // theta = 0 is inner star apex facing collector centerline; theta = pi is outer spine
  const R = primaryOdMm / 2;
  const sinA = Math.sin(halfConeRad);
  const cosA = Math.cos(halfConeRad);
  const tanGamma = pipesPerMerge >= 3 ? Math.tan(Math.PI / pipesPerMerge) : 1;

  const evalPlaneS = (theta: number): number => {
    if (pipesPerMerge === 2) {
      return (R * Math.cos(theta) * cosA) / Math.max(0.05, sinA);
    }
    return (R * (Math.cos(theta) * cosA + Math.abs(Math.sin(theta)) / tanGamma)) / Math.max(0.05, sinA);
  };

  // Evaluate raw upstream intersection distance s(theta)
  const wrapSteps = 72;
  const rawS: number[] = [];
  let sMax = -Infinity;
  let sMin = Infinity;
  for (let i = 0; i <= wrapSteps; i++) {
    const theta = (i / wrapSteps) * 2 * Math.PI;
    const sv = evalPlaneS(theta);
    rawS.push(sv);
    if (sv > sMax) sMax = sv;
    if (sv < sMin) sMin = sv;
  }

  // Clamp choke trim plane so outer spine forms a clean merge throat diameter
  const chokeTrimS = Math.max(sMin, ((chokeOdMm / 2) - R * cosA) / Math.max(0.05, sinA));
  const mergeCutBackMaxMm = Math.max(15, sMax - chokeTrimS);
  const collarHeightMm = 28; // clean square reference collar above deepest miter notch

  const mergeWrapPoints: Array<[number, number]> = [];
  for (let i = 0; i <= wrapSteps; i++) {
    const frac = i / wrapSteps;
    const x = frac * primaryCircMm;
    const sClamped = Math.max(chokeTrimS, rawS[i]);
    // y measured downward from square collar reference: deepest notch (sMax) = collarHeightMm; longest outer spine = collarHeightMm + mergeCutBackMaxMm
    const yCut = collarHeightMm + (sMax - sClamped);
    mergeWrapPoints.push([Number(x.toFixed(2)), Number(yCut.toFixed(2))]);
  }

  let pairingLabel = 'Cyl 1 & 4  +  Cyl 2 & 3 (360° spaced pairs)';
  let rotaryClockOrder = '1 -> 3 -> 4 -> 2 (clockwise around collector)';
  if (firingOrder === '1-2-4-3') {
    pairingLabel = 'Cyl 1 & 4  +  Cyl 2 & 3 (360° spaced pairs)';
    rotaryClockOrder = '1 -> 2 -> 4 -> 3 (clockwise around collector)';
  } else if (firingOrder === '1-5-3-6-2-4') {
    pairingLabel = 'Twin 3-1 Banks: (1-2-3) & (4-5-6) — 240° pulse spacing';
    rotaryClockOrder = 'Bank A: 1 -> 2 -> 3  |  Bank B: 4 -> 5 -> 6';
  } else if (firingOrder === '1-8-4-3-6-5-7-2') {
    pairingLabel = 'Left Bank (1-3-5-7) & Right Bank (2-4-6-8) — Cross-plane V8';
    rotaryClockOrder = 'Standard 4-1 per bank (or 180° cross-over 1-4-6-7 / 2-3-5-8)';
  }

  const tuningNote =
    layout === '4-2-1'
      ? `Tri-Y 4-2-1 broadens mid-range torque (${Math.round(targetRpm * 0.72)}–${Math.round(targetRpm * 1.1)} RPM). Pair cylinders firing 360° apart (${pairingLabel}).`
      : layout === '4-into-1'
        ? `4-into-1 merge maximizes peak scavenging wave near ${targetRpm} RPM. Arrange primaries in rotary firing order (${rotaryClockOrder}) to create a continuous vortex.`
        : `${layout} merge collector tuned for ${targetRpm} RPM peak pulse scavenging with ${incAngle.toFixed(1)}° included merge cone.`;

  const mergeCollector: MergeCollectorMetrics = {
    layout,
    firingOrder,
    pipesPerMerge,
    primaryOdMm,
    primaryIdMm: Number(primaryIdMm.toFixed(1)),
    primaryCircumferenceMm: Number(primaryCircMm.toFixed(1)),
    mergeHalfAngleDeg: Number(mergeHalfAngleDeg.toFixed(2)),
    includedConeAngleDeg: Number(incAngle.toFixed(1)),
    sawMiterAngleDeg: Number(mergeHalfAngleDeg.toFixed(2)),
    pipeRotationStepDeg: pipesPerMerge === 4 ? 90 : pipesPerMerge === 3 ? 120 : 0,
    tunedTotalLengthMm,
    primaryLengthMm,
    secondaryLengthMm,
    recommendedSecondaryOdMm,
    chokeIdMm,
    chokeOdMm,
    diffuserExitOdMm,
    diffuserLengthMm,
    mergeCutBackMaxMm: Number(mergeCutBackMaxMm.toFixed(1)),
    collarHeightMm,
    pairingLabel,
    rotaryClockOrder,
    tuningNote,
    mergeWrapPoints,
  };

  // Weight estimation
  const density =
    input.material === 'titanium-gr2'
      ? 4510
      : input.material === 'aluminum-6061'
        ? 2700
        : input.material === 'stainless-304'
          ? 8000
          : 7850;
  const tubeAreaMm2 = Math.PI * (od * wall - wall * wall);
  const totalLengthM = (centerArcLengthTotalMm * 1.05) / 1000;
  const totalWeightKg = (tubeAreaMm2 / 1_000_000) * totalLengthM * density;

  return {
    miterHalfAngleDeg,
    cutAnglePerSegmentDeg,
    totalSegments,
    insideArcLengthTotalMm,
    outsideArcLengthTotalMm,
    centerArcLengthTotalMm,
    segments,
    circumferenceMm,
    wrapperPoints,
    mergeSliceAngleDeg,
    mergeSliceLengthMm,
    pyramidStarHeightMm,
    collectorLengthMm,
    mergeCollector,
    totalWeightKg,
  };
}

// ============================================================================
// 18. CORNER NOTCHES & FOLDED TRAY / BOX BLANK GENERATOR
// ============================================================================

export interface CornerNotchInput {
  boxLengthMm: number; // finished inside length
  boxWidthMm: number; // finished inside width
  flangeHeightMm: number; // finished wall depth
  sheetThicknessMm: number; // T
  insideRadiusMm: number; // Ri (typically equal to T)
  notchStyle: 'miter-45' | 'square-notch' | 'circular-relief' | 'slit-relief';
  reliefHoleDiaMm: number; // punch relief diameter (typically 2*T to 3*T)
  hemStyle: 'none' | 'closed-hem' | 'open-hem' | 'return-flange';
  hemWidthMm: number; // hem return lip width (e.g. 10mm)
  materialType: 'aluminum-5052' | 'mild-steel' | 'stainless-304';
}

export interface CornerNotchResult {
  bendAllowanceMm: number;
  bendDeductionMm: number;
  setbackMm: number;
  flatBlankLengthMm: number;
  flatBlankWidthMm: number;
  cornerCutoutSizeMm: number;
  bendLineX1Mm: number;
  bendLineX2Mm: number;
  bendLineY1Mm: number;
  bendLineY2Mm: number;
  partMassKg: number;
  contourVertices: Array<[number, number]>;
  bendLines: Array<{ x1: number; y1: number; x2: number; y2: number }>;
}

export function calculateCornerNotches(input: CornerNotchInput): CornerNotchResult {
  const L = Math.max(30, input.boxLengthMm || 250);
  const W = Math.max(30, input.boxWidthMm || 180);
  const H = Math.max(10, input.flangeHeightMm || 45);
  const T = Math.max(0.5, input.sheetThicknessMm || 1.5);
  const R = Math.max(0.5, input.insideRadiusMm || 1.5);

  // K-factor for 90° sheet metal air bend ~0.40
  const k = 0.40;
  // Bend Allowance BA = (pi / 2) * (R + k * T)
  const ba = (Math.PI / 2) * (R + k * T);
  // Setback SB = (R + T) * tan(45°) = R + T
  const sb = R + T;
  // Bend Deduction BD = 2 * SB - BA
  const bd = 2 * sb - ba;

  // Extra addition for hems if enabled
  const hemW = input.hemStyle !== 'none' ? Math.max(5, input.hemWidthMm || 10) : 0;
  const effectiveFlangeH = H + hemW;

  // Flat pattern bounding box (L and W are finished inside dimensions; H is outside flange height):
  // Outside base = L + 2*T, two 90° bends => L_outside + 2*H - 2*BD
  const flatBlankLengthMm = L + 2 * T + 2 * effectiveFlangeH - 2 * bd;
  const flatBlankWidthMm = W + 2 * T + 2 * effectiveFlangeH - 2 * bd;

  // Corner cutout size from corner edge to bend tangent line
  const cornerCutoutSizeMm = Math.max(0, effectiveFlangeH - sb);

  // Bend line locations at neutral-axis bend centers from outer blank perimeter
  const flangeLegToBendCenter = Math.max(0, effectiveFlangeH - sb + ba / 2);
  const bendLineX1Mm = flangeLegToBendCenter;
  const bendLineX2Mm = flatBlankLengthMm - flangeLegToBendCenter;
  const bendLineY1Mm = flangeLegToBendCenter;
  const bendLineY2Mm = flatBlankWidthMm - flangeLegToBendCenter;

  // Generate 2D outer blank polygon with notches
  const bw = flatBlankLengthMm;
  const bh = flatBlankWidthMm;
  const c = cornerCutoutSizeMm;
  void (input.reliefHoleDiaMm);

  // Contour coordinates starting from bottom-left corner and going clockwise
  const contourVertices: Array<[number, number]> = [];
  if (input.notchStyle === 'miter-45') {
    // 45° miter notch: cutout diagonal from outer edge to bend intersection
    contourVertices.push([c, 0]);
    contourVertices.push([bw - c, 0]);
    contourVertices.push([bw, c]);
    contourVertices.push([bw, bh - c]);
    contourVertices.push([bw - c, bh]);
    contourVertices.push([c, bh]);
    contourVertices.push([0, bh - c]);
    contourVertices.push([0, c]);
  } else {
    // Rectangular / square corner cutout
    contourVertices.push([c, 0]);
    contourVertices.push([bw - c, 0]);
    contourVertices.push([bw - c, c]);
    contourVertices.push([bw, c]);
    contourVertices.push([bw, bh - c]);
    contourVertices.push([bw - c, bh - c]);
    contourVertices.push([bw - c, bh]);
    contourVertices.push([c, bh]);
    contourVertices.push([c, bh - c]);
    contourVertices.push([0, bh - c]);
    contourVertices.push([0, c]);
    contourVertices.push([c, c]);
  }

  // Bend lines (dashed lines on flat layout)
  const bendLines: Array<{ x1: number; y1: number; x2: number; y2: number }> = [
    { x1: bendLineX1Mm, y1: bendLineY1Mm, x2: bendLineX2Mm, y2: bendLineY1Mm }, // Bottom horizontal
    { x1: bendLineX1Mm, y1: bendLineY2Mm, x2: bendLineX2Mm, y2: bendLineY2Mm }, // Top horizontal
    { x1: bendLineX1Mm, y1: bendLineY1Mm, x2: bendLineX1Mm, y2: bendLineY2Mm }, // Left vertical
    { x1: bendLineX2Mm, y1: bendLineY1Mm, x2: bendLineX2Mm, y2: bendLineY2Mm }, // Right vertical
  ];

  const density =
    input.materialType === 'aluminum-5052'
      ? 2680
      : input.materialType === 'stainless-304'
        ? 8000
        : 7850;
  const cutoutAreaMm2 = input.notchStyle === 'miter-45' ? 2 * (c * c) : 4 * (c * c);
  const blankAreaMm2 = Math.max(0, bw * bh - cutoutAreaMm2);
  const partMassKg = (blankAreaMm2 / 1_000_000) * (T / 1000) * density;

  return {
    bendAllowanceMm: Number(ba.toFixed(2)),
    bendDeductionMm: Number(bd.toFixed(2)),
    setbackMm: Number(sb.toFixed(2)),
    flatBlankLengthMm: Number(flatBlankLengthMm.toFixed(1)),
    flatBlankWidthMm: Number(flatBlankWidthMm.toFixed(1)),
    cornerCutoutSizeMm: Number(cornerCutoutSizeMm.toFixed(1)),
    bendLineX1Mm: Number(bendLineX1Mm.toFixed(1)),
    bendLineX2Mm: Number(bendLineX2Mm.toFixed(1)),
    bendLineY1Mm: Number(bendLineY1Mm.toFixed(1)),
    bendLineY2Mm: Number(bendLineY2Mm.toFixed(1)),
    partMassKg: Number(partMassKg.toFixed(2)),
    contourVertices,
    bendLines,
  };
}

// ============================================================================
// 19. BRAKE ROTOR THERMAL ENERGY & STOPPING DISTANCE
// ============================================================================

export interface BrakeThermalInput {
  vehicleMassKg: number;
  initialSpeedKmh: number; // V1
  finalSpeedKmh: number; // V2 (0 for full stop)
  frontBrakeBiasPct: number; // e.g. 68% front
  // Front Rotors
  frontRotorDiaMm: number;
  frontRotorThickMm: number;
  frontRotorType: 'solid' | 'straight-vane' | 'curved-vane' | 'carbon-ceramic';
  frontRotorMassKg: number; // mass of friction ring
  initialRotorTempC: number; // ambient / pre-stop temp (e.g. 100°C)
  // Braking friction coefficient
  decelerationG: number; // e.g. 1.1g
}

export interface BrakeThermalResult {
  kineticEnergyTotalJoules: number;
  kineticEnergyTotalKJ: number;
  frontEnergyPerRotorKJ: number;
  rearEnergyPerRotorKJ: number;
  singleStopTempRiseFrontC: number;
  finalRotorTempFrontC: number;
  stoppingDistanceMeters: number;
  stoppingDistanceFeet: number;
  stoppingTimeSeconds: number;
  peakBrakingPowerKw: number;
  peakBrakingPowerHp: number;
  thermalStatus: 'Comfortable' | 'Warm Track' | 'Severe Racing' | 'Overheat / Fade Alert';
  verdictNote: string;
}

export function calculateBrakeThermal(input: BrakeThermalInput): BrakeThermalResult {
  const m = Math.max(300, input.vehicleMassKg || 1050);
  const v1Kmh = Math.max(20, input.initialSpeedKmh || 160);
  const v2Kmh = Math.max(0, Math.min(v1Kmh - 1, input.initialSpeedKmh ? input.finalSpeedKmh || 0 : 0));
  const v1Mps = v1Kmh / 3.6;
  const v2Mps = v2Kmh / 3.6;

  // Kinetic energy Delta Ek = 0.5 * m * (V1^2 - V2^2)
  const kineticEnergyTotalJoules = 0.5 * m * (v1Mps * v1Mps - v2Mps * v2Mps);
  const kineticEnergyTotalKJ = kineticEnergyTotalJoules / 1000;

  const frontBias = Math.max(0.4, Math.min(0.9, (input.frontBrakeBiasPct || 68) / 100));
  const frontEnergyPerRotorKJ = (kineticEnergyTotalKJ * frontBias) / 2;
  const rearEnergyPerRotorKJ = (kineticEnergyTotalKJ * (1 - frontBias)) / 2;

  // Rotor specific heat capacity: Cast Iron ~ 460 J/kg·K; Carbon-Ceramic ~ 800 J/kg·K
  const cp = input.frontRotorType === 'carbon-ceramic' ? 800 : 460;
  const mRotor = Math.max(2.0, input.frontRotorMassKg || 6.2);

  // Single stop adiabatic temperature rise Delta T = Q / (m * cp)
  const singleStopTempRiseFrontC = (frontEnergyPerRotorKJ * 1000) / (mRotor * cp);
  const t0 = Math.max(20, input.initialRotorTempC || 120);
  const finalRotorTempFrontC = t0 + singleStopTempRiseFrontC;

  // Deceleration & Distance
  const decelG = Math.max(0.4, Math.min(2.0, input.decelerationG || 1.1));
  const aMps2 = decelG * 9.81;
  const stoppingDistanceMeters = (v1Mps * v1Mps - v2Mps * v2Mps) / (2 * aMps2);
  const stoppingDistanceFeet = stoppingDistanceMeters * 3.28084;
  const stoppingTimeSeconds = (v1Mps - v2Mps) / aMps2;

  // Instantaneous peak braking power at initial velocity v1: P_peak = F_brake * v1 = m * a * v1
  const peakBrakingPowerKw = (m * aMps2 * v1Mps) / 1000;
  const peakBrakingPowerHp = peakBrakingPowerKw * 1.34102;

  let thermalStatus: BrakeThermalResult['thermalStatus'] = 'Comfortable';
  let verdictNote = 'Thermal load is well within standard road & track pads.';

  if (finalRotorTempFrontC > 680) {
    thermalStatus = 'Overheat / Fade Alert';
    verdictNote = 'DANGER: Rotor exceeds 680°C! Severe risk of fluid boiling and pad taper fade. Increase rotor diameter, width, or mass.';
  } else if (finalRotorTempFrontC > 500) {
    thermalStatus = 'Severe Racing';
    verdictNote = 'Rotor operates at high motorsport temperatures (500°C–680°C). Requires Pagid RSL / Ferodo DS3.12 race compound and active brake cooling ducts.';
  } else if (finalRotorTempFrontC > 350) {
    thermalStatus = 'Warm Track';
    verdictNote = 'Normal track day operating temperature (350°C–500°C). Upgrade to high-temp DOT 5.1 / Castrol SRF brake fluid.';
  }

  return {
    kineticEnergyTotalJoules: Math.round(kineticEnergyTotalJoules),
    kineticEnergyTotalKJ: Number(kineticEnergyTotalKJ.toFixed(1)),
    frontEnergyPerRotorKJ: Number(frontEnergyPerRotorKJ.toFixed(1)),
    rearEnergyPerRotorKJ: Number(rearEnergyPerRotorKJ.toFixed(1)),
    singleStopTempRiseFrontC: Number(singleStopTempRiseFrontC.toFixed(1)),
    finalRotorTempFrontC: Number(finalRotorTempFrontC.toFixed(1)),
    stoppingDistanceMeters: Number(stoppingDistanceMeters.toFixed(1)),
    stoppingDistanceFeet: Number(stoppingDistanceFeet.toFixed(1)),
    stoppingTimeSeconds: Number(stoppingTimeSeconds.toFixed(2)),
    peakBrakingPowerKw: Number(peakBrakingPowerKw.toFixed(1)),
    peakBrakingPowerHp: Number(peakBrakingPowerHp.toFixed(1)),
    thermalStatus,
    verdictNote,
  };
}

// ============================================================================
// 20. DAMPER VALVING & SHOCK DYNO CURVE CALCULATOR
// ============================================================================

export interface DamperDynoInput {
  cornerSprungMassKg: number; // e.g. 260 kg (one corner)
  wheelRateNmm: number; // e.g. 35 N/mm (wheel rate from spring)
  motionRatio: number; // Damper / Wheel displacement (e.g. 0.95 MacPherson, 0.70 Double Wishbone)
  reboundDampingRatioPct: number; // zeta_rebound target e.g. 68%
  bumpDampingRatioPct: number; // zeta_bump target e.g. 32%
  kneeVelocityMps: number; // transition velocity from low-speed to high-speed (e.g. 0.05 m/s = 2.0 in/s)
  pistonCurveType: 'digressive' | 'linear' | 'progressive';
}

export interface DynoCurvePoint {
  velocityInSec: number;
  velocityMmSec: number;
  reboundForceN: number;
  reboundForceLbf: number;
  bumpForceN: number;
  bumpForceLbf: number;
}

export interface DamperDynoResult {
  naturalFrequencyHz: number;
  criticalDampingWheelNsM: number;
  criticalDampingDamperNsM: number;
  lowSpeedReboundCoeffNsM: number;
  lowSpeedBumpCoeffNsM: number;
  points: DynoCurvePoint[];
  verdict: string;
}

export function calculateDamperDyno(input: DamperDynoInput): DamperDynoResult {
  const m = Math.max(50, input.cornerSprungMassKg || 260);
  const kw = Math.max(10, input.wheelRateNmm || 35);
  const mr = Math.max(0.4, Math.min(1.2, input.motionRatio || 0.92));

  // Natural frequency fn = (1 / 2*pi) * sqrt(Kw * 1000 / m)
  const fn = (1 / (2 * Math.PI)) * Math.sqrt((kw * 1000) / m);

  // Critical damping Ccrit = 2 * sqrt(Kw * 1000 * m)
  const cCritWheel = 2 * Math.sqrt(kw * 1000 * m);
  const cCritDamper = cCritWheel / (mr * mr);

  const zReb = Math.max(0.2, Math.min(1.2, (input.reboundDampingRatioPct || 68) / 100));
  const zBump = Math.max(0.1, Math.min(0.8, (input.bumpDampingRatioPct || 32) / 100));

  const lowSpeedReboundCoeffNsM = cCritDamper * zReb;
  const lowSpeedBumpCoeffNsM = cCritDamper * zBump;

  const vKnee = Math.max(0.02, Math.min(0.15, input.kneeVelocityMps || 0.05)); // 50 mm/s = 2 in/s

  // Velocities from 1 in/s to 12 in/s (25.4 mm/s to 304.8 mm/s)
  const inSecSteps = [1, 2, 3, 4, 6, 8, 10, 12];
  const points: DynoCurvePoint[] = inSecSteps.map((vIn) => {
    const vMps = (vIn * 25.4) / 1000;
    const vMm = vIn * 25.4;

    let fReb = 0;
    let fBump = 0;

    if (input.pistonCurveType === 'linear') {
      fReb = lowSpeedReboundCoeffNsM * vMps;
      fBump = lowSpeedBumpCoeffNsM * vMps;
    } else if (input.pistonCurveType === 'digressive') {
      // High initial slope up to knee, then softer high-speed slope ~35% of low-speed
      if (vMps <= vKnee) {
        fReb = lowSpeedReboundCoeffNsM * vMps;
        fBump = lowSpeedBumpCoeffNsM * vMps;
      } else {
        const baseReb = lowSpeedReboundCoeffNsM * vKnee;
        const baseBump = lowSpeedBumpCoeffNsM * vKnee;
        fReb = baseReb + (vMps - vKnee) * (lowSpeedReboundCoeffNsM * 0.38);
        fBump = baseBump + (vMps - vKnee) * (lowSpeedBumpCoeffNsM * 0.38);
      }
    } else {
      // Progressive valving (dimensionally consistent power law anchored at knee velocity vKnee)
      const baseReb = lowSpeedReboundCoeffNsM * vKnee;
      const baseBump = lowSpeedBumpCoeffNsM * vKnee;
      const vRatio = vMps / vKnee;
      fReb = baseReb * Math.pow(vRatio, 1.25);
      fBump = baseBump * Math.pow(vRatio, 1.25);
    }

    return {
      velocityInSec: vIn,
      velocityMmSec: Math.round(vMm),
      reboundForceN: Math.round(fReb),
      reboundForceLbf: Number((fReb * 0.224809).toFixed(1)),
      bumpForceN: Math.round(fBump),
      bumpForceLbf: Number((fBump * 0.224809).toFixed(1)),
    };
  });

  let verdict = 'Optimal Rally / Race Digressive Damper Valving';
  if (zReb > 0.85) {
    verdict = 'Heavy Rebound — Risk of suspension packing down over repetitive ruts/bumps.';
  } else if (zBump > 0.50) {
    verdict = 'Stiff Bump — Harsh curb strike impact and reduced mechanical grip.';
  }

  return {
    naturalFrequencyHz: Number(fn.toFixed(2)),
    criticalDampingWheelNsM: Math.round(cCritWheel),
    criticalDampingDamperNsM: Math.round(cCritDamper),
    lowSpeedReboundCoeffNsM: Math.round(lowSpeedReboundCoeffNsM),
    lowSpeedBumpCoeffNsM: Math.round(lowSpeedBumpCoeffNsM),
    points,
    verdict,
  };
}

// ============================================================================
// 21. FUEL SURGE TANKS, SWIRL POTS & DRY SUMP TANK SIZER
// ============================================================================

export interface SurgeTankInput {
  tankType: 'cylindrical-swirl' | 'rectangular-surge' | 'dry-sump-oil';
  tankDiameterMm: number; // for cylindrical
  tankWidthMm: number; // for rectangular
  tankDepthMm: number;
  tankHeightMm: number;
  wallThicknessMm: number;
  engineHp: number;
  fuelType: 'gasoline' | 'e85' | 'race-fuel';
  liftPumpFlowLph: number; // e.g. 250 LPH
}

export interface SurgeTankResult {
  grossVolumeLiters: number;
  grossVolumeUsGal: number;
  usableVolumeLiters: number;
  fullThrottleBufferSeconds: number;
  fuelConsumptionLph: number;
  fuelConsumptionLpm: number;
  centrifugalSeparationG: number; // for swirl pot
  recommendedInletAn: string;
  recommendedOutletAn: string;
  recommendedVentAn: string;
  blankSheetWidthMm: number;
  blankSheetHeightMm: number;
  tankMassKg: number;
  verdict: string;
}

export function calculateSurgeTanks(input: SurgeTankInput): SurgeTankResult {
  const hp = Math.max(100, input.engineHp || 350);
  const bsfc = input.fuelType === 'e85' ? 0.75 : 0.50; // lb/hp*hr
  // Fuel consumption: (HP * BSFC) in lb/hr -> LPH
  const fuelDensityKgL = input.fuelType === 'e85' ? 0.78 : 0.74;
  const lbToKg = 0.453592;
  const fuelConsumptionLph = (hp * bsfc * lbToKg) / fuelDensityKgL;
  const fuelConsumptionLpm = fuelConsumptionLph / 60;

  let grossMm3 = 0;
  let blankSheetWidthMm = 0;
  let blankSheetHeightMm = 0;

  const h = Math.max(50, input.tankHeightMm || 220);
  const t = Math.max(1.0, input.wallThicknessMm || 2.0);

  if (input.tankType === 'cylindrical-swirl' || input.tankType === 'dry-sump-oil') {
    const d = Math.max(60, input.tankDiameterMm || 120);
    const r = d / 2;
    grossMm3 = Math.PI * r * r * h;
    blankSheetWidthMm = Math.PI * d;
    blankSheetHeightMm = h;
  } else {
    const w = Math.max(60, input.tankWidthMm || 160);
    const depth = Math.max(60, input.tankDepthMm || 110);
    grossMm3 = w * depth * h;
    blankSheetWidthMm = 2 * (w + depth);
    blankSheetHeightMm = h;
  }

  const grossVolumeLiters = grossMm3 / 1_000_000;
  const grossVolumeUsGal = grossVolumeLiters * 0.264172;
  // Usable reserve volume ~85% (excluding internal aeration/baffle displacement)
  const usableVolumeLiters = grossVolumeLiters * 0.85;

  // Buffer seconds at wide open throttle if primary lift pump picks up air in corner
  const fullThrottleBufferSeconds = (usableVolumeLiters / Math.max(0.01, fuelConsumptionLpm)) * 60;

  // Swirl pot tangential bubble separation
  const liftLph = Math.max(100, input.liftPumpFlowLph || 250);
  const liftM3s = liftLph / 1000 / 3600;
  const inletPipeAreaM2 = Math.PI * Math.pow(0.004, 2); // AN-6 ID ~8mm -> r=4mm
  const vInlet = liftM3s / inletPipeAreaM2;
  const tankRadiusM = ((input.tankDiameterMm || 120) / 2) / 1000;
  const centrifugalSeparationG = (vInlet * vInlet) / (tankRadiusM * 9.81);

  // AN fitting recommendations
  let recommendedInletAn = 'AN-6 (3/8" Hose)';
  let recommendedOutletAn = 'AN-8 (1/2" Hose)';
  let recommendedVentAn = 'AN-6 (3/8" Hose)';

  if (hp > 600) {
    recommendedInletAn = 'AN-8 (1/2" Hose)';
    recommendedOutletAn = 'AN-10 (5/8" Hose)';
    recommendedVentAn = 'AN-8 (1/2" Hose)';
  }

  // Aluminum 5052-H32 / 6061 tank mass
  const densityAlu = 2700;
  const surfaceAreaMm2 = blankSheetWidthMm * blankSheetHeightMm + 2 * (grossMm3 / h);
  const tankMassKg = (surfaceAreaMm2 / 1_000_000) * (t / 1000) * densityAlu;

  let verdict = 'Adequate Surge Tank Capacity (>25 sec WOT Buffer)';
  if (fullThrottleBufferSeconds < 15) {
    verdict = 'Marginal Buffer (<15 sec WOT) — Increase swirl pot height or volume to prevent fuel starvation.';
  } else if (fullThrottleBufferSeconds > 45) {
    verdict = 'Generous Endurance Fuel Buffer (>45 sec)';
  }

  return {
    grossVolumeLiters: Number(grossVolumeLiters.toFixed(2)),
    grossVolumeUsGal: Number(grossVolumeUsGal.toFixed(2)),
    usableVolumeLiters: Number(usableVolumeLiters.toFixed(2)),
    fullThrottleBufferSeconds: Math.round(fullThrottleBufferSeconds),
    fuelConsumptionLph: Number(fuelConsumptionLph.toFixed(1)),
    fuelConsumptionLpm: Number(fuelConsumptionLpm.toFixed(2)),
    centrifugalSeparationG: Number(centrifugalSeparationG.toFixed(1)),
    recommendedInletAn,
    recommendedOutletAn,
    recommendedVentAn,
    blankSheetWidthMm: Math.round(blankSheetWidthMm),
    blankSheetHeightMm: Math.round(blankSheetHeightMm),
    tankMassKg: Number(tankMassKg.toFixed(2)),
    verdict,
  };
}

// ============================================================================
// 22. WILWOOD BRAKE DISC BELLS & CALIPER BRACKET DESIGNER
// ============================================================================

export type BrakeBrand = 'all' | 'ap-racing' | 'brembo' | 'alcon' | 'wilwood';

export interface MotorsportRotorSpec {
  id: string;
  brand: 'ap-racing' | 'brembo' | 'alcon' | 'wilwood';
  name: string;
  series?: string;
  diaIn: number;
  diaMm: number;
  thicknessIn: number;
  thicknessMm: number;
  boltPcdIn: number;
  boltPcdMm: number;
  numBolts: number;
  boltHoleDiaMm: number;
  mountingType: 'bolted' | 'floating-bobbins';
  ringMassKg: number;
  facePattern?: string; // e.g. 'J-Hook', 'C-Groove', 'Type-3 Slotted', 'Curved Vane'
  vaneCount?: number;
}

export type WilwoodRotorSpec = MotorsportRotorSpec;

export const MOTORSPORT_ROTOR_CATALOG: MotorsportRotorSpec[] = [
  // ==========================================================================
  // AP RACING ROTORS
  // ==========================================================================
  {
    id: 'ap-cp2837-267',
    brand: 'ap-racing',
    name: 'AP Racing CP2837 267mm × 21mm (10.50" Classic Rally)',
    series: 'Classic Historic Rally',
    diaIn: 10.51,
    diaMm: 267.0,
    thicknessIn: 0.83,
    thicknessMm: 21.0,
    boltPcdIn: 5.50,
    boltPcdMm: 139.7,
    numBolts: 6,
    boltHoleDiaMm: 6.4,
    mountingType: 'bolted',
    ringMassKg: 3.2,
    facePattern: 'J-Hook Directional',
    vaneCount: 48,
  },
  {
    id: 'ap-cp3215-295',
    brand: 'ap-racing',
    name: 'AP Racing CP3215 295mm × 25.4mm (11.60" Group A/N Rally)',
    series: 'Group A / Group N Gravel',
    diaIn: 11.61,
    diaMm: 295.0,
    thicknessIn: 1.00,
    thicknessMm: 25.4,
    boltPcdIn: 7.00,
    boltPcdMm: 177.8,
    numBolts: 8,
    boltHoleDiaMm: 6.4,
    mountingType: 'bolted',
    ringMassKg: 4.3,
    facePattern: 'J-Hook Directional',
    vaneCount: 48,
  },
  {
    id: 'ap-cp3580-304',
    brand: 'ap-racing',
    name: 'AP Racing CP3580 304mm × 28mm (12.00" Tarmac Stage Benchmark)',
    series: 'Pro 5000 / Tarmac Rally',
    diaIn: 11.97,
    diaMm: 304.0,
    thicknessIn: 1.10,
    thicknessMm: 28.0,
    boltPcdIn: 7.00,
    boltPcdMm: 177.8,
    numBolts: 8,
    boltHoleDiaMm: 6.4,
    mountingType: 'bolted',
    ringMassKg: 4.8,
    facePattern: 'J-Hook Directional',
    vaneCount: 48,
  },
  {
    id: 'ap-cp3581-315',
    brand: 'ap-racing',
    name: 'AP Racing CP3581 315mm × 28mm (12.40" 16"/17" Circuit Spec)',
    series: 'Pro 5000 Clubman',
    diaIn: 12.40,
    diaMm: 315.0,
    thicknessIn: 1.10,
    thicknessMm: 28.0,
    boltPcdIn: 8.00,
    boltPcdMm: 203.2,
    numBolts: 12,
    boltHoleDiaMm: 6.4,
    mountingType: 'floating-bobbins',
    ringMassKg: 5.2,
    facePattern: 'J-Hook Directional',
    vaneCount: 48,
  },
  {
    id: 'ap-cp5000-330',
    brand: 'ap-racing',
    name: 'AP Racing CP5000 330mm × 28mm (13.00" J-Hook Floating)',
    series: 'Pro 5000 R / GT Touring',
    diaIn: 12.99,
    diaMm: 330.0,
    thicknessIn: 1.10,
    thicknessMm: 28.0,
    boltPcdIn: 8.50,
    boltPcdMm: 215.9,
    numBolts: 12,
    boltHoleDiaMm: 6.4,
    mountingType: 'floating-bobbins',
    ringMassKg: 5.6,
    facePattern: 'J-Hook Directional',
    vaneCount: 48,
  },
  {
    id: 'ap-cp3580-330-32',
    brand: 'ap-racing',
    name: 'AP Racing CP3580 330mm × 32mm (13.00" Heavy Duty J-Hook)',
    series: 'BTCC / Touring Car',
    diaIn: 12.99,
    diaMm: 330.0,
    thicknessIn: 1.26,
    thicknessMm: 32.0,
    boltPcdIn: 8.50,
    boltPcdMm: 215.9,
    numBolts: 12,
    boltHoleDiaMm: 6.4,
    mountingType: 'floating-bobbins',
    ringMassKg: 6.7,
    facePattern: 'J-Hook Directional',
    vaneCount: 48,
  },
  {
    id: 'ap-cp3784-355',
    brand: 'ap-racing',
    name: 'AP Racing CP3784 355mm × 32mm (14.00" Pro 5000 R 72-Vane)',
    series: 'Pro 5000 R / Time Attack',
    diaIn: 13.98,
    diaMm: 355.0,
    thicknessIn: 1.26,
    thicknessMm: 32.0,
    boltPcdIn: 9.25,
    boltPcdMm: 235.0,
    numBolts: 12,
    boltHoleDiaMm: 6.4,
    mountingType: 'floating-bobbins',
    ringMassKg: 7.8,
    facePattern: 'J-Hook Directional',
    vaneCount: 72,
  },
  {
    id: 'ap-cp5000-378',
    brand: 'ap-racing',
    name: 'AP Racing CP5000 378mm × 36mm (14.90" GT3 Endurance J-Hook)',
    series: 'GT3 / 24H Endurance',
    diaIn: 14.88,
    diaMm: 378.0,
    thicknessIn: 1.42,
    thicknessMm: 36.0,
    boltPcdIn: 10.00,
    boltPcdMm: 254.0,
    numBolts: 12,
    boltHoleDiaMm: 6.4,
    mountingType: 'floating-bobbins',
    ringMassKg: 9.4,
    facePattern: 'J-Hook Directional',
    vaneCount: 84,
  },

  // ==========================================================================
  // BREMBO RACING ROTORS
  // ==========================================================================
  {
    id: 'brembo-295-28',
    brand: 'brembo',
    name: 'Brembo Racing 295mm × 28mm (11.60" Group N Gravel)',
    series: 'Group N Rally',
    diaIn: 11.61,
    diaMm: 295.0,
    thicknessIn: 1.10,
    thicknessMm: 28.0,
    boltPcdIn: 7.00,
    boltPcdMm: 177.8,
    numBolts: 8,
    boltHoleDiaMm: 6.4,
    mountingType: 'bolted',
    ringMassKg: 4.6,
    facePattern: 'Type-3 Slotted',
    vaneCount: 48,
  },
  {
    id: 'brembo-gt-328',
    brand: 'brembo',
    name: 'Brembo GT 328mm × 28mm (12.90" Type-3 Slotted)',
    series: 'Gran Turismo Circuit',
    diaIn: 12.91,
    diaMm: 328.0,
    thicknessIn: 1.10,
    thicknessMm: 28.0,
    boltPcdIn: 7.87,
    boltPcdMm: 200.0,
    numBolts: 10,
    boltHoleDiaMm: 6.4,
    mountingType: 'floating-bobbins',
    ringMassKg: 5.5,
    facePattern: 'Type-3 Slotted',
    vaneCount: 48,
  },
  {
    id: 'brembo-racing-332',
    brand: 'brembo',
    name: 'Brembo Racing 332mm × 32mm (13.07" Group A / Super 2000)',
    series: 'Group A Tarmac / S2000',
    diaIn: 13.07,
    diaMm: 332.0,
    thicknessIn: 1.26,
    thicknessMm: 32.0,
    boltPcdIn: 8.46,
    boltPcdMm: 215.0,
    numBolts: 10,
    boltHoleDiaMm: 6.4,
    mountingType: 'floating-bobbins',
    ringMassKg: 6.9,
    facePattern: 'Type-3 Slotted',
    vaneCount: 72,
  },
  {
    id: 'brembo-gt3-355',
    brand: 'brembo',
    name: 'Brembo Racing GT3 355mm × 32mm (13.98" Pista Time Attack)',
    series: 'Pista / GT3 Competition',
    diaIn: 13.98,
    diaMm: 355.0,
    thicknessIn: 1.26,
    thicknessMm: 32.0,
    boltPcdIn: 9.00,
    boltPcdMm: 228.6,
    numBolts: 10,
    boltHoleDiaMm: 6.4,
    mountingType: 'floating-bobbins',
    ringMassKg: 7.9,
    facePattern: 'Type-3 Slotted',
    vaneCount: 72,
  },
  {
    id: 'brembo-endurance-380',
    brand: 'brembo',
    name: 'Brembo Racing Endurance 380mm × 34mm (14.96" GT3 / GTE)',
    series: 'GT3 / GTE Endurance',
    diaIn: 14.96,
    diaMm: 380.0,
    thicknessIn: 1.34,
    thicknessMm: 34.0,
    boltPcdIn: 9.65,
    boltPcdMm: 245.0,
    numBolts: 12,
    boltHoleDiaMm: 8.0,
    mountingType: 'floating-bobbins',
    ringMassKg: 9.6,
    facePattern: 'Type-3 Slotted',
    vaneCount: 84,
  },

  // ==========================================================================
  // ALCON MOTORSPORT ROTORS
  // ==========================================================================
  {
    id: 'alcon-280-22',
    brand: 'alcon',
    name: 'Alcon Clubman 280mm × 22mm (11.02" C-Groove Crescent)',
    series: 'Clubman Historic',
    diaIn: 11.02,
    diaMm: 280.0,
    thicknessIn: 0.87,
    thicknessMm: 22.0,
    boltPcdIn: 5.71,
    boltPcdMm: 145.0,
    numBolts: 6,
    boltHoleDiaMm: 6.4,
    mountingType: 'bolted',
    ringMassKg: 3.6,
    facePattern: 'C-Groove Crescent',
    vaneCount: 48,
  },
  {
    id: 'alcon-295-254',
    brand: 'alcon',
    name: 'Alcon Vintage Rally 295mm × 25.4mm (11.60" C-Groove)',
    series: 'Vintage Rally & Track',
    diaIn: 11.61,
    diaMm: 295.0,
    thicknessIn: 1.00,
    thicknessMm: 25.4,
    boltPcdIn: 7.00,
    boltPcdMm: 177.8,
    numBolts: 8,
    boltHoleDiaMm: 6.4,
    mountingType: 'bolted',
    ringMassKg: 4.4,
    facePattern: 'C-Groove Crescent',
    vaneCount: 48,
  },
  {
    id: 'alcon-315-28',
    brand: 'alcon',
    name: 'Alcon Advantage 315mm × 28mm (12.40" 16"/17" Tarmac)',
    series: 'Advantage Competition',
    diaIn: 12.40,
    diaMm: 315.0,
    thicknessIn: 1.10,
    thicknessMm: 28.0,
    boltPcdIn: 7.68,
    boltPcdMm: 195.0,
    numBolts: 10,
    boltHoleDiaMm: 6.4,
    mountingType: 'floating-bobbins',
    ringMassKg: 5.3,
    facePattern: 'C-Groove Crescent',
    vaneCount: 48,
  },
  {
    id: 'alcon-330-28',
    brand: 'alcon',
    name: 'Alcon Competition 330mm × 28mm (13.00" C-Groove Floating)',
    series: 'Competition Tarmac',
    diaIn: 12.99,
    diaMm: 330.0,
    thicknessIn: 1.10,
    thicknessMm: 28.0,
    boltPcdIn: 8.27,
    boltPcdMm: 210.0,
    numBolts: 12,
    boltHoleDiaMm: 6.4,
    mountingType: 'floating-bobbins',
    ringMassKg: 5.8,
    facePattern: 'C-Groove Crescent',
    vaneCount: 48,
  },
  {
    id: 'alcon-330-32',
    brand: 'alcon',
    name: 'Alcon Supercars 330mm × 32mm (13.00" Heavy Circuit C-Groove)',
    series: 'Touring Car & Supercars',
    diaIn: 12.99,
    diaMm: 330.0,
    thicknessIn: 1.26,
    thicknessMm: 32.0,
    boltPcdIn: 8.27,
    boltPcdMm: 210.0,
    numBolts: 12,
    boltHoleDiaMm: 6.4,
    mountingType: 'floating-bobbins',
    ringMassKg: 6.8,
    facePattern: 'C-Groove Crescent',
    vaneCount: 48,
  },
  {
    id: 'alcon-355-32',
    brand: 'alcon',
    name: 'Alcon TA6 355mm × 32mm (14.00" Time Attack Turbine Bobbin)',
    series: 'Time Attack & GT',
    diaIn: 13.98,
    diaMm: 355.0,
    thicknessIn: 1.26,
    thicknessMm: 32.0,
    boltPcdIn: 9.00,
    boltPcdMm: 228.6,
    numBolts: 12,
    boltHoleDiaMm: 6.4,
    mountingType: 'floating-bobbins',
    ringMassKg: 8.1,
    facePattern: 'C-Groove Crescent',
    vaneCount: 72,
  },
  {
    id: 'alcon-380-34',
    brand: 'alcon',
    name: 'Alcon GT3 Endurance 380mm × 34mm (14.96" Supercars / GT3)',
    series: 'GT3 / Supercars',
    diaIn: 14.96,
    diaMm: 380.0,
    thicknessIn: 1.34,
    thicknessMm: 34.0,
    boltPcdIn: 9.45,
    boltPcdMm: 240.0,
    numBolts: 12,
    boltHoleDiaMm: 8.0,
    mountingType: 'floating-bobbins',
    ringMassKg: 9.8,
    facePattern: 'C-Groove Crescent',
    vaneCount: 84,
  },

  // ==========================================================================
  // WILWOOD ENGINEERING ROTORS
  // ==========================================================================
  {
    id: 'wilwood-1025-081',
    brand: 'wilwood',
    name: 'Wilwood Ultralite 10.25" × 0.81" (6 on 5.50")',
    series: 'Ultralite 32-Vane',
    diaIn: 10.25,
    diaMm: 260.4,
    thicknessIn: 0.81,
    thicknessMm: 20.6,
    boltPcdIn: 5.50,
    boltPcdMm: 139.7,
    numBolts: 6,
    boltHoleDiaMm: 6.6,
    mountingType: 'bolted',
    ringMassKg: 3.1,
    facePattern: 'Plain / Slotted',
    vaneCount: 32,
  },
  {
    id: 'wilwood-1075-081',
    brand: 'wilwood',
    name: 'Wilwood Ultralite 10.75" × 0.81" (8 on 7.00")',
    series: 'Ultralite 32-Vane',
    diaIn: 10.75,
    diaMm: 273.0,
    thicknessIn: 0.81,
    thicknessMm: 20.6,
    boltPcdIn: 7.00,
    boltPcdMm: 177.8,
    numBolts: 8,
    boltHoleDiaMm: 6.6,
    mountingType: 'bolted',
    ringMassKg: 3.4,
    facePattern: 'Plain / Slotted',
    vaneCount: 32,
  },
  {
    id: 'wilwood-1100-081',
    brand: 'wilwood',
    name: 'Wilwood GT 11.00" × 0.81" (8 on 7.00")',
    series: 'GT Curved Vane',
    diaIn: 11.00,
    diaMm: 279.4,
    thicknessIn: 0.81,
    thicknessMm: 20.6,
    boltPcdIn: 7.00,
    boltPcdMm: 177.8,
    numBolts: 8,
    boltHoleDiaMm: 6.6,
    mountingType: 'bolted',
    ringMassKg: 3.7,
    facePattern: 'GT Slotted',
    vaneCount: 36,
  },
  {
    id: 'wilwood-1175-081',
    brand: 'wilwood',
    name: 'Wilwood Ultralite 11.75" × 0.81" (8 on 7.00")',
    series: 'Ultralite 32-Vane',
    diaIn: 11.75,
    diaMm: 298.5,
    thicknessIn: 0.81,
    thicknessMm: 20.6,
    boltPcdIn: 7.00,
    boltPcdMm: 177.8,
    numBolts: 8,
    boltHoleDiaMm: 6.6,
    mountingType: 'bolted',
    ringMassKg: 4.1,
    facePattern: 'Plain / Slotted',
    vaneCount: 32,
  },
  {
    id: 'wilwood-1175-125',
    brand: 'wilwood',
    name: 'Wilwood HD 11.75" × 1.25" (8 on 7.00")',
    series: 'Heavy Duty 48-Vane',
    diaIn: 11.75,
    diaMm: 298.5,
    thicknessIn: 1.25,
    thicknessMm: 31.8,
    boltPcdIn: 7.00,
    boltPcdMm: 177.8,
    numBolts: 8,
    boltHoleDiaMm: 6.6,
    mountingType: 'bolted',
    ringMassKg: 5.4,
    facePattern: 'GT Slotted',
    vaneCount: 48,
  },
  {
    id: 'wilwood-1219-081',
    brand: 'wilwood',
    name: 'Wilwood GT 12.19" × 0.81" (8 on 7.00")',
    series: 'GT Curved Vane',
    diaIn: 12.19,
    diaMm: 309.6,
    thicknessIn: 0.81,
    thicknessMm: 20.6,
    boltPcdIn: 7.00,
    boltPcdMm: 177.8,
    numBolts: 8,
    boltHoleDiaMm: 6.6,
    mountingType: 'bolted',
    ringMassKg: 4.6,
    facePattern: 'GT Slotted',
    vaneCount: 48,
  },
  {
    id: 'wilwood-1219-125',
    brand: 'wilwood',
    name: 'Wilwood GT 12.19" × 1.25" (8 on 7.00")',
    series: 'GT Curved Vane',
    diaIn: 12.19,
    diaMm: 309.6,
    thicknessIn: 1.25,
    thicknessMm: 31.8,
    boltPcdIn: 7.00,
    boltPcdMm: 177.8,
    numBolts: 8,
    boltHoleDiaMm: 6.6,
    mountingType: 'bolted',
    ringMassKg: 5.9,
    facePattern: 'GT Slotted',
    vaneCount: 48,
  },
  {
    id: 'wilwood-1288-125',
    brand: 'wilwood',
    name: 'Wilwood Spec 37 12.88" × 1.25" (12 on 8.75")',
    series: 'Spec 37 Motorsport',
    diaIn: 12.88,
    diaMm: 327.2,
    thicknessIn: 1.25,
    thicknessMm: 31.8,
    boltPcdIn: 8.75,
    boltPcdMm: 222.25,
    numBolts: 12,
    boltHoleDiaMm: 6.6,
    mountingType: 'floating-bobbins',
    ringMassKg: 6.8,
    facePattern: 'GT Slotted',
    vaneCount: 48,
  },
  {
    id: 'wilwood-1306-125',
    brand: 'wilwood',
    name: 'Wilwood GT 13.06" × 1.25" (12 on 8.75")',
    series: 'GT Curved Vane',
    diaIn: 13.06,
    diaMm: 331.7,
    thicknessIn: 1.25,
    thicknessMm: 31.8,
    boltPcdIn: 8.75,
    boltPcdMm: 222.25,
    numBolts: 12,
    boltHoleDiaMm: 6.6,
    mountingType: 'floating-bobbins',
    ringMassKg: 7.2,
    facePattern: 'GT Slotted',
    vaneCount: 48,
  },
  {
    id: 'wilwood-1400-125',
    brand: 'wilwood',
    name: 'Wilwood Super+ 14.00" × 1.25" (12 on 8.75")',
    series: 'Super+ Competition',
    diaIn: 14.00,
    diaMm: 355.6,
    thicknessIn: 1.25,
    thicknessMm: 31.8,
    boltPcdIn: 8.75,
    boltPcdMm: 222.25,
    numBolts: 12,
    boltHoleDiaMm: 6.6,
    mountingType: 'floating-bobbins',
    ringMassKg: 8.5,
    facePattern: 'GT Slotted',
    vaneCount: 48,
  },
];

export const WILWOOD_ROTOR_CATALOG = MOTORSPORT_ROTOR_CATALOG;

export interface MotorsportCaliperSpec {
  id: string;
  brand: 'ap-racing' | 'brembo' | 'alcon' | 'wilwood';
  name: string;
  series?: string;
  mountType: 'lug' | 'radial';
  mountCentersMm: number;
  mountBoltDiaMm: number;
  radialMountOffsetMm: number; // axial offset of mounting face from rotor center
  radialHeightAboveDiscMm: number;
  outerCaliperBodyClearanceMm: number; // width from rotor center to outer spoke face
  innerCaliperBodyClearanceMm: number; // width from rotor center to inner upright face
  maxRotorWidthMm: number;
  padRadialDepthMm: number;
  pistonCount?: number;
  pistonDiaMm?: number; // equivalent single-piston diameter per piston for hydraulic area calculation
  construction?: 'forged-2piece' | 'forged-monobloc' | 'billet';
}

export type WilwoodCaliperSpec = MotorsportCaliperSpec;

export const MOTORSPORT_CALIPER_CATALOG: MotorsportCaliperSpec[] = [
  // ==========================================================================
  // AP RACING CALIPERS
  // ==========================================================================
  {
    id: 'ap-cp2361-historic',
    brand: 'ap-racing',
    name: 'AP Racing CP2361 Monte Carlo 4-Pot (Lug 3.50")',
    series: 'Classic Historic Rally',
    mountType: 'lug',
    mountCentersMm: 88.9, // 3.50" (Escort Mk1/Mk2 RS, Mini Cooper, Historic)
    mountBoltDiaMm: 10.0,
    radialMountOffsetMm: 26.0,
    radialHeightAboveDiscMm: 9.0,
    outerCaliperBodyClearanceMm: 33.0,
    innerCaliperBodyClearanceMm: 38.0,
    maxRotorWidthMm: 25.4,
    padRadialDepthMm: 40.0,
    pistonCount: 4,
    pistonDiaMm: 41.3,
    construction: 'forged-2piece',
  },
  {
    id: 'ap-cp9440-pro5000r',
    brand: 'ap-racing',
    name: 'AP Racing Pro 5000 R CP9440 (Radial 152mm 4-Pot)',
    series: 'Pro 5000 R Asymmetric',
    mountType: 'radial',
    mountCentersMm: 152.0, // 6.00" standard AP Racing radial mount
    mountBoltDiaMm: 10.0,
    radialMountOffsetMm: 39.5,
    radialHeightAboveDiscMm: 12.5,
    outerCaliperBodyClearanceMm: 38.5,
    innerCaliperBodyClearanceMm: 44.0,
    maxRotorWidthMm: 28.0,
    padRadialDepthMm: 46.0,
    pistonCount: 4,
    pistonDiaMm: 39.7,
    construction: 'forged-2piece',
  },
  {
    id: 'ap-cp9660-pro5000r',
    brand: 'ap-racing',
    name: 'AP Racing Pro 5000 R CP9660 (Radial 180mm 6-Pot)',
    series: 'Pro 5000 R Asymmetric',
    mountType: 'radial',
    mountCentersMm: 180.0,
    mountBoltDiaMm: 10.0,
    radialMountOffsetMm: 42.0,
    radialHeightAboveDiscMm: 14.5,
    outerCaliperBodyClearanceMm: 42.0,
    innerCaliperBodyClearanceMm: 48.0,
    maxRotorWidthMm: 36.0,
    padRadialDepthMm: 54.0,
    pistonCount: 6,
    pistonDiaMm: 32.6,
    construction: 'forged-2piece',
  },
  {
    id: 'ap-cp9665-endurance',
    brand: 'ap-racing',
    name: 'AP Racing Pro 5000 R CP9665 Endurance (Radial 180mm 6-Pot / 25mm Pad)',
    series: 'Pro 5000 R 24H Endurance',
    mountType: 'radial',
    mountCentersMm: 180.0,
    mountBoltDiaMm: 10.0,
    radialMountOffsetMm: 44.0,
    radialHeightAboveDiscMm: 15.0,
    outerCaliperBodyClearanceMm: 46.0,
    innerCaliperBodyClearanceMm: 52.0,
    maxRotorWidthMm: 36.0,
    padRadialDepthMm: 54.0,
    pistonCount: 6,
    pistonDiaMm: 32.6,
    construction: 'forged-2piece',
  },
  {
    id: 'ap-cp5040-radial',
    brand: 'ap-racing',
    name: 'AP Racing CP5040 4-Pot (Radial 152mm Tarmac Rally)',
    series: 'Touring & Rally Classic',
    mountType: 'radial',
    mountCentersMm: 152.0,
    mountBoltDiaMm: 10.0,
    radialMountOffsetMm: 38.0,
    radialHeightAboveDiscMm: 13.0,
    outerCaliperBodyClearanceMm: 39.0,
    innerCaliperBodyClearanceMm: 44.0,
    maxRotorWidthMm: 28.0,
    padRadialDepthMm: 48.0,
    pistonCount: 4,
    pistonDiaMm: 39.7,
    construction: 'forged-2piece',
  },
  {
    id: 'ap-cp9449-rear',
    brand: 'ap-racing',
    name: 'AP Racing CP9449 Ultralight 4-Pot (Radial 152mm Compact)',
    series: 'Pro 5000 R Rear / Compact',
    mountType: 'radial',
    mountCentersMm: 152.0,
    mountBoltDiaMm: 10.0,
    radialMountOffsetMm: 36.0,
    radialHeightAboveDiscMm: 10.5,
    outerCaliperBodyClearanceMm: 34.0,
    innerCaliperBodyClearanceMm: 38.0,
    maxRotorWidthMm: 28.0,
    padRadialDepthMm: 38.0,
    pistonCount: 4,
    pistonDiaMm: 29.5,
    construction: 'forged-2piece',
  },

  // ==========================================================================
  // BREMBO RACING CALIPERS
  // ==========================================================================
  {
    id: 'brembo-pista-ff4',
    brand: 'brembo',
    name: 'Brembo Pista FF4 (Radial 152mm Forged Monobloc 4-Pot)',
    series: 'Brembo Pista Racing',
    mountType: 'radial',
    mountCentersMm: 152.0,
    mountBoltDiaMm: 10.0,
    radialMountOffsetMm: 40.0,
    radialHeightAboveDiscMm: 13.0,
    outerCaliperBodyClearanceMm: 39.0,
    innerCaliperBodyClearanceMm: 45.0,
    maxRotorWidthMm: 28.0,
    padRadialDepthMm: 48.0,
    pistonCount: 4,
    pistonDiaMm: 38.1,
    construction: 'forged-monobloc',
  },
  {
    id: 'brembo-pista-ff6',
    brand: 'brembo',
    name: 'Brembo Pista FF6 (Radial 180mm Forged Monobloc 6-Pot)',
    series: 'Brembo Pista Racing',
    mountType: 'radial',
    mountCentersMm: 180.0,
    mountBoltDiaMm: 12.0,
    radialMountOffsetMm: 43.0,
    radialHeightAboveDiscMm: 15.0,
    outerCaliperBodyClearanceMm: 43.0,
    innerCaliperBodyClearanceMm: 49.0,
    maxRotorWidthMm: 34.0,
    padRadialDepthMm: 54.0,
    pistonCount: 6,
    pistonDiaMm: 32.2,
    construction: 'forged-monobloc',
  },
  {
    id: 'brembo-gt-4pot',
    brand: 'brembo',
    name: 'Brembo Gran Turismo GT4 (Radial 180mm 4-Pot)',
    series: 'Gran Turismo GT',
    mountType: 'radial',
    mountCentersMm: 180.0,
    mountBoltDiaMm: 12.0,
    radialMountOffsetMm: 42.0,
    radialHeightAboveDiscMm: 14.0,
    outerCaliperBodyClearanceMm: 42.0,
    innerCaliperBodyClearanceMm: 47.0,
    maxRotorWidthMm: 32.0,
    padRadialDepthMm: 50.0,
    pistonCount: 4,
    pistonDiaMm: 40.0,
    construction: 'forged-2piece',
  },
  {
    id: 'brembo-groupn-4pot',
    brand: 'brembo',
    name: 'Brembo Racing Group N Rally (Radial 152mm 4-Pot)',
    series: 'Group N Competition Rally',
    mountType: 'radial',
    mountCentersMm: 152.0,
    mountBoltDiaMm: 10.0,
    radialMountOffsetMm: 38.5,
    radialHeightAboveDiscMm: 12.0,
    outerCaliperBodyClearanceMm: 38.0,
    innerCaliperBodyClearanceMm: 43.0,
    maxRotorWidthMm: 28.0,
    padRadialDepthMm: 46.0,
    pistonCount: 4,
    pistonDiaMm: 40.0,
    construction: 'forged-monobloc',
  },
  {
    id: 'brembo-m4-6pot',
    brand: 'brembo',
    name: 'Brembo GT6 / M4 Monobloc (Radial 180mm 6-Pot)',
    series: 'GT6 Monobloc',
    mountType: 'radial',
    mountCentersMm: 180.0,
    mountBoltDiaMm: 12.0,
    radialMountOffsetMm: 44.0,
    radialHeightAboveDiscMm: 15.5,
    outerCaliperBodyClearanceMm: 44.0,
    innerCaliperBodyClearanceMm: 50.0,
    maxRotorWidthMm: 34.0,
    padRadialDepthMm: 56.0,
    pistonCount: 6,
    pistonDiaMm: 34.2,
    construction: 'forged-monobloc',
  },

  // ==========================================================================
  // ALCON MOTORSPORT CALIPERS
  // ==========================================================================
  {
    id: 'alcon-car97-4pot',
    brand: 'alcon',
    name: 'Alcon CAR97 4-Piston (Radial 152mm Rally Benchmark)',
    series: 'CAR97 Motorsport',
    mountType: 'radial',
    mountCentersMm: 152.0,
    mountBoltDiaMm: 10.0,
    radialMountOffsetMm: 38.0,
    radialHeightAboveDiscMm: 12.0,
    outerCaliperBodyClearanceMm: 38.0,
    innerCaliperBodyClearanceMm: 43.0,
    maxRotorWidthMm: 28.0,
    padRadialDepthMm: 45.0,
    pistonCount: 4,
    pistonDiaMm: 39.7,
    construction: 'forged-2piece',
  },
  {
    id: 'alcon-cr6420-6pot',
    brand: 'alcon',
    name: 'Alcon CR6420 6-Piston (Radial 180mm Touring Car)',
    series: 'CR6420 Touring Car',
    mountType: 'radial',
    mountCentersMm: 180.0,
    mountBoltDiaMm: 10.0,
    radialMountOffsetMm: 42.5,
    radialHeightAboveDiscMm: 14.5,
    outerCaliperBodyClearanceMm: 42.5,
    innerCaliperBodyClearanceMm: 48.5,
    maxRotorWidthMm: 35.6,
    padRadialDepthMm: 54.0,
    pistonCount: 6,
    pistonDiaMm: 32.6,
    construction: 'forged-monobloc',
  },
  {
    id: 'alcon-ta4-4pot',
    brand: 'alcon',
    name: 'Alcon TA4 Time Attack 4-Piston (Radial 152mm)',
    series: 'Time Attack TA4',
    mountType: 'radial',
    mountCentersMm: 152.0,
    mountBoltDiaMm: 10.0,
    radialMountOffsetMm: 39.5,
    radialHeightAboveDiscMm: 13.0,
    outerCaliperBodyClearanceMm: 39.5,
    innerCaliperBodyClearanceMm: 45.0,
    maxRotorWidthMm: 32.0,
    padRadialDepthMm: 48.0,
    pistonCount: 4,
    pistonDiaMm: 41.4,
    construction: 'forged-monobloc',
  },
  {
    id: 'alcon-advantage-rc6',
    brand: 'alcon',
    name: 'Alcon Advantage Extreme RC6 (Radial 180mm Monobloc 6-Pot)',
    series: 'Advantage RC6',
    mountType: 'radial',
    mountCentersMm: 180.0,
    mountBoltDiaMm: 12.0,
    radialMountOffsetMm: 43.5,
    radialHeightAboveDiscMm: 15.0,
    outerCaliperBodyClearanceMm: 43.5,
    innerCaliperBodyClearanceMm: 49.5,
    maxRotorWidthMm: 35.6,
    padRadialDepthMm: 55.0,
    pistonCount: 6,
    pistonDiaMm: 32.6,
    construction: 'forged-monobloc',
  },
  {
    id: 'alcon-historic-lug',
    brand: 'alcon',
    name: 'Alcon Vintage Historic 4-Pot (Lug 3.50")',
    series: 'Classic Historic',
    mountType: 'lug',
    mountCentersMm: 88.9, // 3.50"
    mountBoltDiaMm: 10.0,
    radialMountOffsetMm: 25.5,
    radialHeightAboveDiscMm: 9.0,
    outerCaliperBodyClearanceMm: 33.5,
    innerCaliperBodyClearanceMm: 38.5,
    maxRotorWidthMm: 25.4,
    padRadialDepthMm: 40.0,
    pistonCount: 4,
    pistonDiaMm: 41.3,
    construction: 'forged-2piece',
  },

  // ==========================================================================
  // WILWOOD ENGINEERING CALIPERS
  // ==========================================================================
  {
    id: 'forged-dynalite',
    brand: 'wilwood',
    name: 'Wilwood Forged Dynalite (Lug 5.25")',
    series: 'Dynalite Series',
    mountType: 'lug',
    mountCentersMm: 133.35, // 5.25"
    mountBoltDiaMm: 10.0,
    radialMountOffsetMm: 28.5,
    radialHeightAboveDiscMm: 11.0, // Caliper bridge protrusion above rotor OD
    outerCaliperBodyClearanceMm: 35.5,
    innerCaliperBodyClearanceMm: 42.0,
    maxRotorWidthMm: 25.4,
    padRadialDepthMm: 42.0,
    pistonCount: 4,
    pistonDiaMm: 41.1,
    construction: 'forged-2piece',
  },
  {
    id: 'superlite-4r-radial',
    brand: 'wilwood',
    name: 'Wilwood Forged Superlite 4R (Radial 180mm)',
    series: 'Superlite 4R',
    mountType: 'radial',
    mountCentersMm: 180.0, // 7.09"
    mountBoltDiaMm: 10.0,
    radialMountOffsetMm: 42.0,
    radialHeightAboveDiscMm: 14.5, // Caliper bridge protrusion above rotor OD
    outerCaliperBodyClearanceMm: 42.0,
    innerCaliperBodyClearanceMm: 48.0,
    maxRotorWidthMm: 31.8,
    padRadialDepthMm: 50.0,
    pistonCount: 4,
    pistonDiaMm: 41.1,
    construction: 'forged-2piece',
  },
  {
    id: 'superlite-6r-radial',
    brand: 'wilwood',
    name: 'Wilwood Forged Superlite 6R (Radial 180mm 6-Pot)',
    series: 'Superlite 6R',
    mountType: 'radial',
    mountCentersMm: 180.0,
    mountBoltDiaMm: 10.0,
    radialMountOffsetMm: 43.0,
    radialHeightAboveDiscMm: 15.0,
    outerCaliperBodyClearanceMm: 43.0,
    innerCaliperBodyClearanceMm: 49.0,
    maxRotorWidthMm: 31.8,
    padRadialDepthMm: 50.0,
    pistonCount: 6,
    pistonDiaMm: 33.2,
    construction: 'forged-2piece',
  },
  {
    id: 'dynapro-radial',
    brand: 'wilwood',
    name: 'Wilwood Dynapro Radial (Radial 130mm)',
    series: 'Dynapro Radial',
    mountType: 'radial',
    mountCentersMm: 130.0, // 5.12"
    mountBoltDiaMm: 10.0,
    radialMountOffsetMm: 37.0,
    radialHeightAboveDiscMm: 12.0, // Caliper bridge protrusion above rotor OD
    outerCaliperBodyClearanceMm: 38.0,
    innerCaliperBodyClearanceMm: 44.0,
    maxRotorWidthMm: 25.4,
    padRadialDepthMm: 45.0,
    pistonCount: 4,
    pistonDiaMm: 38.1,
    construction: 'forged-2piece',
  },
  {
    id: 'powerlite-4pot',
    brand: 'wilwood',
    name: 'Wilwood Powerlite 4-Pot (Lug 3.50")',
    series: 'Powerlite Compact',
    mountType: 'lug',
    mountCentersMm: 88.9, // 3.50"
    mountBoltDiaMm: 10.0,
    radialMountOffsetMm: 24.0,
    radialHeightAboveDiscMm: 8.5, // Ultra low-profile caliper bridge for 13" rims
    outerCaliperBodyClearanceMm: 32.0,
    innerCaliperBodyClearanceMm: 36.0,
    maxRotorWidthMm: 20.6,
    padRadialDepthMm: 38.0,
    pistonCount: 4,
    pistonDiaMm: 35.1,
    construction: 'forged-2piece',
  },
];

export const WILWOOD_CALIPER_CATALOG = MOTORSPORT_CALIPER_CATALOG;

export interface BrakeBellInput {
  rotorPresetId: string;
  caliperPresetId: string;
  // Vehicle Hub
  hubPcdMm: number; // e.g. 108 for Ford Escort 4x108
  hubNumStuds: number; // e.g. 4
  hubSpigotDiaMm: number; // e.g. 63.5mm
  hubFlangeDiaMm: number; // e.g. 145mm
  hubStudHoleDiaMm: number; // e.g. 12.5mm
  // Desired Rotor Placement & Bell Geometry
  rotorCenterOffsetFromHubMm: number; // Z-offset: distance from hub face to rotor centerline (e.g. 38mm)
  bellMaterial: 'alu-6061-t6' | 'alu-7075-t6';
  bellHubFlangeThicknessMm: number; // typically 7.0mm
  bellRotorFlangeThicknessMm: number; // typically 7.0mm
  bellWallThicknessMm: number; // typically 4.5mm
  // Upright / Knuckle Mount
  knuckleLugsCentersMm: number; // OEM upright caliper bolt centers (e.g. 82.5mm for Escort Mk2, 89mm for Sierra, 122mm for BMW)
  knuckleBoltDiaMm: number; // e.g. 10mm or 12mm
  knuckleRadiusFromAxleMm: number; // radial distance of knuckle caliper lugs from wheel center (e.g. 132mm)
  // Wheel Rim Packaging Clearance Checks
  wheelRimDiaIn: number; // e.g. 13", 15", 17"
  wheelBarrelInnerDiaMm: number; // drop well ID (e.g. 330mm for 15" rim, 290mm for 13" rim)
  wheelSpokeXClearanceMm: number; // lateral clearance from hub face to back of spokes (e.g. 48mm)
}

export interface BrakeBellResult {
  rotor: WilwoodRotorSpec;
  caliper: WilwoodCaliperSpec;
  // Bell Machining Dimensions
  bellOverallHeightMm: number;
  bellInsideDepthMm: number;
  bellInsideDiaMm: number;
  bellOutsideDiaMm: number;
  bellRotorMountPcdMm: number;
  bellMassKg: number;
  // Packaging Clearances
  caliperOuterRadiusMm: number;
  wheelBarrelClearanceMm: number;
  wheelBarrelStatus: 'Clear' | 'Tight (<6mm)' | 'FOUL — Caliper Hits Rim Barrel!';
  caliperOuterFaceFromHubMm: number;
  spokeClearanceMm: number;
  spokeStatus: 'Clear (>5mm)' | 'Tight (2-5mm)' | 'FOUL — Caliper Hits Wheel Spoke!';
  // Caliper Bracket Geometry
  bracketCaliperCentersMm: number;
  bracketKnuckleCentersMm: number;
  bracketRadialHeightMm: number;
  bracketThicknessMm: number;
  bracketMassKg: number;
  verdict: string;
  notes: string[];
}

export function calculateBrakeBellsAndBrackets(input: BrakeBellInput): BrakeBellResult {
  const rotor =
    WILWOOD_ROTOR_CATALOG.find((r) => r.id === input.rotorPresetId) ??
    WILWOOD_ROTOR_CATALOG[3]; // GT 11.75 x 0.81 or similar
  const caliper =
    WILWOOD_CALIPER_CATALOG.find((c) => c.id === input.caliperPresetId) ??
    WILWOOD_CALIPER_CATALOG[0]; // Dynalite

  const zOffset = Math.max(15, input.rotorCenterOffsetFromHubMm || 36);
  const hubT = Math.max(5.0, input.bellHubFlangeThicknessMm || 7.0);
  const rotorT = Math.max(5.0, input.bellRotorFlangeThicknessMm || 7.0);
  const wallT = Math.max(3.5, input.bellWallThicknessMm || 4.5);

  // Bell dish overall height = Z_offset - rotorThickness/2 + rotorFlangeThickness
  const bellOverallHeightMm = zOffset - rotor.thicknessMm / 2 + rotorT;
  const bellInsideDepthMm = bellOverallHeightMm - hubT;

  const spigot = Math.max(40, input.hubSpigotDiaMm || 63.5);
  const bellInsideDiaMm = spigot + 14; // clearance for hub snout / wheel bearing
  const bellOutsideDiaMm = rotor.boltPcdMm + 24;
  const bellRotorMountPcdMm = rotor.boltPcdMm;

  // Bell mass calculation (approximate 6061-T6 aluminum CNC billet turning)
  const density = input.bellMaterial === 'alu-7075-t6' ? 2810 : 2700;
  const hubFlangeVolMm3 = (Math.PI / 4) * (Math.pow(input.hubFlangeDiaMm || 145, 2) - Math.pow(spigot, 2)) * hubT;
  const rotorFlangeVolMm3 = (Math.PI / 4) * (Math.pow(bellOutsideDiaMm, 2) - Math.pow(rotor.boltPcdMm - 18, 2)) * rotorT;
  const cylinderWallVolMm3 = Math.PI * (bellInsideDiaMm + wallT) * wallT * bellInsideDepthMm;
  const bellTotalVolMm3 = hubFlangeVolMm3 + rotorFlangeVolMm3 + cylinderWallVolMm3;
  const bellMassKg = (bellTotalVolMm3 / 1_000_000_000) * density;

  // Wheel Packaging & Clearances:
  // Caliper outer radial profile = rotor outer radius + caliper bridge protrusion above rotor OD
  const caliperOuterRadiusMm = rotor.diaMm / 2 + caliper.radialHeightAboveDiscMm;
  // Motorsport alloy wheels (Minilite, Compomotive, Braid, Enkei) typically have barrel drop-well ID = RimDia * 25.4 - 28mm
  const rimDia = input.wheelRimDiaIn || 15;
  const motorsportDefaultBarrelId = Math.round(rimDia * 25.4 - 28);
  // Auto-heal if barrel ID is unset or set to an outdated street-wheel deep well (< rimDia * 25.4 - 38mm)
  const barrelId =
    !input.wheelBarrelInnerDiaMm || input.wheelBarrelInnerDiaMm < Math.round(rimDia * 25.4 - 38)
      ? motorsportDefaultBarrelId
      : input.wheelBarrelInnerDiaMm;
  const wheelBarrelClearanceMm = barrelId / 2 - caliperOuterRadiusMm;

  let wheelBarrelStatus: BrakeBellResult['wheelBarrelStatus'] = 'Clear';
  if (wheelBarrelClearanceMm < 0) {
    wheelBarrelStatus = 'FOUL — Caliper Hits Rim Barrel!';
  } else if (wheelBarrelClearanceMm < 6.0) {
    wheelBarrelStatus = 'Tight (<6mm)';
  }

  // Spoke back clearance check:
  // Datum: Wheel mounting hub face is at Z = 0.
  // Wheel spokes curve outboard (+Z direction). Spoke back face is at +spokeX (e.g. +46mm).
  // Rotor center plane is mounted INBOARD of the hub face at distance zOffset (e.g. 36mm inboard).
  // Caliper outer body extends outboard from the rotor center plane by caliper.outerCaliperBodyClearanceMm.
  // Therefore, the outer face of the caliper is located at:
  // Z_caliper_outer_from_hub = caliper.outerCaliperBodyClearanceMm - zOffset.
  // (If positive, caliper protrudes past hub face into wheel spoke chamber;
  //  if negative, caliper sits entirely behind the hub face).
  const caliperOuterFaceFromHubMm = caliper.outerCaliperBodyClearanceMm - zOffset;
  const caliperProtrusionPastHubMm = caliperOuterFaceFromHubMm;
  const spokeX = Math.max(20, input.wheelSpokeXClearanceMm || 48);
  const spokeClearanceMm = spokeX - caliperProtrusionPastHubMm;

  let spokeStatus: BrakeBellResult['spokeStatus'] = 'Clear (>5mm)';
  if (spokeClearanceMm < 0) {
    spokeStatus = 'FOUL — Caliper Hits Wheel Spoke!';
  } else if (spokeClearanceMm < 3.5) {
    spokeStatus = 'Tight (2-5mm)';
  }

  // Caliper Bracket Geometry
  const bracketCaliperCentersMm = caliper.mountCentersMm;
  const bracketKnuckleCentersMm = Math.max(50, input.knuckleLugsCentersMm || 82.5);
  const knuckleR = Math.max(80, input.knuckleRadiusFromAxleMm || 128);
  // Radial height distance between knuckle lugs and caliper mounting lugs
  const bracketRadialHeightMm = Math.abs(caliperOuterRadiusMm - 15 - knuckleR);
  const bracketThicknessMm = Math.max(10, Math.abs(zOffset - caliper.radialMountOffsetMm));
  const bracketVolMm3 = (bracketCaliperCentersMm + 40) * (bracketRadialHeightMm + 30) * bracketThicknessMm * 0.45;
  const bracketMassKg = (bracketVolMm3 / 1_000_000_000) * density;

  const notes: string[] = [];
  let verdict = 'Brake Bell & Caliper Bracket Geometry Validated';

  if (wheelBarrelClearanceMm < 0) {
    verdict = 'PACKAGING ERROR: Rotor & Caliper too large for wheel rim barrel!';
    notes.push(
      `Caliper outer radius (${caliperOuterRadiusMm.toFixed(1)} mm) exceeds wheel barrel half-diameter (${(barrelId / 2).toFixed(1)} mm) by ${Math.abs(wheelBarrelClearanceMm).toFixed(1)} mm. Solution: Step up rim diameter or downsize rotor ring.`
    );
  } else if (wheelBarrelClearanceMm < 5.0) {
    notes.push(
      `Tight rim barrel clearance (${wheelBarrelClearanceMm.toFixed(1)} mm): Ensure stick-on wheel balance weights are placed inboard of the caliper swept area.`
    );
  }

  if (spokeClearanceMm < 0) {
    verdict = 'SPOKE INTERFERENCE: Caliper will collide with back of wheel spokes!';
    notes.push(
      `Caliper protrudes ${caliperProtrusionPastHubMm.toFixed(1)} mm past hub face, but wheel spoke clearance is only ${spokeX.toFixed(1)} mm (fouls by ${Math.abs(spokeClearanceMm).toFixed(1)} mm). Solution: Increase bell dish offset, machine bell deeper, or fit a slip-on wheel spacer.`
    );
  } else if (spokeClearanceMm < 3.0) {
    notes.push(
      `Spoke clearance is ${spokeClearanceMm.toFixed(1)} mm. Consider machining bell dish 2mm deeper or fitting a 3mm spacer to prevent deflection contact under high G cornering.`
    );
  }

  if (rotor.thicknessMm > caliper.maxRotorWidthMm) {
    verdict = 'CALIPER MISMATCH: Rotor too thick for caliper pad slot!';
    notes.push(
      `WARNING: Rotor thickness (${rotor.thicknessMm} mm) exceeds caliper max rated rotor width (${caliper.maxRotorWidthMm} mm)! Caliper pad slot will jam.`
    );
  }

  return {
    rotor,
    caliper,
    bellOverallHeightMm: Number(bellOverallHeightMm.toFixed(1)),
    bellInsideDepthMm: Number(bellInsideDepthMm.toFixed(1)),
    bellInsideDiaMm: Number(bellInsideDiaMm.toFixed(1)),
    bellOutsideDiaMm: Number(bellOutsideDiaMm.toFixed(1)),
    bellRotorMountPcdMm,
    bellMassKg: Number(bellMassKg.toFixed(2)),
    caliperOuterRadiusMm: Number(caliperOuterRadiusMm.toFixed(1)),
    wheelBarrelClearanceMm: Number(wheelBarrelClearanceMm.toFixed(1)),
    wheelBarrelStatus,
    caliperOuterFaceFromHubMm: Number(caliperOuterFaceFromHubMm.toFixed(1)),
    spokeClearanceMm: Number(spokeClearanceMm.toFixed(1)),
    spokeStatus,
    bracketCaliperCentersMm,
    bracketKnuckleCentersMm,
    bracketRadialHeightMm: Number(bracketRadialHeightMm.toFixed(1)),
    bracketThicknessMm: Number(bracketThicknessMm.toFixed(1)),
    bracketMassKg: Number(bracketMassKg.toFixed(2)),
    verdict,
    notes,
  };
}

// ============================================================================
// 23. FLOATING ROTOR BOBBIN DRIVE & THERMAL FLOAT SPECIFIER
// ============================================================================

export interface BobbinHardwarePreset {
  id: string;
  name: string;
  brand: string;
  bobbinDiaMm: number; // OD of cylindrical drive surface
  bobbinFlangeDiaMm: number; // outer head retainer flange diameter
  boltSize: 'M6' | 'M8' | '1/4-28-NAS' | '5/16-24-NAS';
  boltDiaMm: number;
  recommendedTorqueNm: number;
  driveLugWidthMm: number;
  standardRotorFlangeThickMm: number;
  standardBellFlangeThickMm: number;
  defaultAxialFloatMm: number;
}

export const BOBBIN_HARDWARE_CATALOG: BobbinHardwarePreset[] = [
  {
    id: 'wilwood-t-nut',
    name: 'Wilwood T-Nut Drive Bobbin (1/4"-28 NAS)',
    brand: 'Wilwood',
    bobbinDiaMm: 14.0,
    bobbinFlangeDiaMm: 19.0,
    boltSize: '1/4-28-NAS',
    boltDiaMm: 6.35,
    recommendedTorqueNm: 15.0,
    driveLugWidthMm: 14.0,
    standardRotorFlangeThickMm: 6.35,
    standardBellFlangeThickMm: 6.35,
    defaultAxialFloatMm: 0.35,
  },
  {
    id: 'ap-racing-cp2494',
    name: 'AP Racing Bobbin with Belleville Spring (CP2494 M6)',
    brand: 'AP Racing',
    bobbinDiaMm: 14.28,
    bobbinFlangeDiaMm: 20.0,
    boltSize: 'M6',
    boltDiaMm: 6.0,
    recommendedTorqueNm: 13.5,
    driveLugWidthMm: 14.28,
    standardRotorFlangeThickMm: 6.0,
    standardBellFlangeThickMm: 7.0,
    defaultAxialFloatMm: 0.40,
  },
  {
    id: 'ap-racing-cp3845',
    name: 'AP Racing Float-in-Bell Drive Bobbin (CP3845 M6)',
    brand: 'AP Racing',
    bobbinDiaMm: 14.28,
    bobbinFlangeDiaMm: 20.5,
    boltSize: 'M6',
    boltDiaMm: 6.0,
    recommendedTorqueNm: 14.0,
    driveLugWidthMm: 14.28,
    standardRotorFlangeThickMm: 6.35,
    standardBellFlangeThickMm: 7.0,
    defaultAxialFloatMm: 0.45,
  },
  {
    id: 'brembo-m6-clip',
    name: 'Brembo Racing Bobbin with Anti-Rattle Spring (M6)',
    brand: 'Brembo',
    bobbinDiaMm: 15.0,
    bobbinFlangeDiaMm: 21.0,
    boltSize: 'M6',
    boltDiaMm: 6.0,
    recommendedTorqueNm: 14.0,
    driveLugWidthMm: 15.0,
    standardRotorFlangeThickMm: 6.5,
    standardBellFlangeThickMm: 6.5,
    defaultAxialFloatMm: 0.25,
  },
  {
    id: 'brembo-h-bobbin',
    name: 'Brembo McLaren-Type H-Bobbin Floating Pin (M6)',
    brand: 'Brembo',
    bobbinDiaMm: 15.5,
    bobbinFlangeDiaMm: 22.0,
    boltSize: 'M6',
    boltDiaMm: 6.0,
    recommendedTorqueNm: 14.5,
    driveLugWidthMm: 15.5,
    standardRotorFlangeThickMm: 6.5,
    standardBellFlangeThickMm: 7.0,
    defaultAxialFloatMm: 0.35,
  },
  {
    id: 'alcon-turbine-m8',
    name: 'Alcon Turbine Drive Pin with Wave Spring (M8 GT3)',
    brand: 'Alcon',
    bobbinDiaMm: 16.0,
    bobbinFlangeDiaMm: 22.5,
    boltSize: 'M8',
    boltDiaMm: 8.0,
    recommendedTorqueNm: 24.0,
    driveLugWidthMm: 16.0,
    standardRotorFlangeThickMm: 7.5,
    standardBellFlangeThickMm: 7.5,
    defaultAxialFloatMm: 0.45,
  },
  {
    id: 'alcon-crescent-m6',
    name: 'Alcon Crescent Drive Bobbin (M6 Clubman)',
    brand: 'Alcon',
    bobbinDiaMm: 14.5,
    bobbinFlangeDiaMm: 20.5,
    boltSize: 'M6',
    boltDiaMm: 6.0,
    recommendedTorqueNm: 14.0,
    driveLugWidthMm: 14.5,
    standardRotorFlangeThickMm: 6.0,
    standardBellFlangeThickMm: 6.5,
    defaultAxialFloatMm: 0.35,
  },
];

export interface FloatingBobbinInput {
  presetId: string;
  rotorDiaMm: number; // e.g. 330 mm
  rotorMountPcdMm: number; // e.g. 222.25 mm (8.75")
  numBobbins: number; // e.g. 10 or 12
  rotorTabThicknessMm: number; // e.g. 6.5 mm
  bellTabThicknessMm: number; // e.g. 7.0 mm
  floatType: 'anti-rattle-spring' | 'full-race-float';
  peakOperatingTempC: number; // e.g. 650°C
  ambientTempC: number; // e.g. 25°C
  peakBrakingTorqueNm: number; // e.g. 2800 Nm per corner
  bellMaterial: 'alu-6061-t6' | 'alu-7075-t6';
}

export interface FloatingBobbinResult {
  preset: BobbinHardwarePreset;
  // Thermal Expansion
  deltaTemperatureC: number;
  thermalRadialExpansionMm: number; // Delta R at PCD
  recommendedRadialSlotLengthMm: number; // total elongated slot length
  rotorSlotClearanceMm: number; // radial travel available
  axialFloatMm: number; // axial clearance
  // Mechanical Loads & Stress
  driveRadiusMm: number;
  totalTangentialForceN: number;
  forcePerBobbinN: number;
  rotorTabBearingStressMpa: number;
  bellTabBearingStressMpa: number;
  boltShearStressMpa: number;
  bearingSafetyFactor: number;
  boltSafetyFactor: number;
  // Machining Details
  slotWidthToleranceMm: string;
  slotLengthToleranceMm: string;
  bellHoleDiaMm: number;
  recommendedHardware: string;
  recommendedTorqueNm: number;
  verdict: string;
  notes: string[];
}

export function calculateFloatingBobbinSpecs(input: FloatingBobbinInput): FloatingBobbinResult {
  const preset =
    BOBBIN_HARDWARE_CATALOG.find((p) => p.id === input.presetId) ??
    BOBBIN_HARDWARE_CATALOG[0];

  const pcd = Math.max(100, input.rotorMountPcdMm || 222.25);
  const rMount = pcd / 2; // radius to bobbin center in mm
  const nBobbins = Math.max(6, Math.min(16, input.numBobbins || 10));

  const tAmbient = Math.max(0, input.ambientTempC || 20);
  const tPeak = Math.max(100, Math.min(900, input.peakOperatingTempC || 620));
  const deltaT = tPeak - tAmbient;

  // Thermal expansion coefficient of typical high-carbon alloy cast iron: ~ 10.8 x 10^-6 / °C
  const alphaIron = 10.8e-6;
  const thermalRadialExpansionMm = rMount * alphaIron * deltaT;

  // Add 0.35 mm clearance cushion for rotor eccentricity and thermal gradients
  const safetyCushionMm = 0.35;
  const rotorSlotClearanceMm = thermalRadialExpansionMm + safetyCushionMm;
  const recommendedRadialSlotLengthMm = preset.bobbinDiaMm + rotorSlotClearanceMm;

  const axialFloatMm =
    input.floatType === 'anti-rattle-spring'
      ? preset.defaultAxialFloatMm
      : preset.defaultAxialFloatMm + 0.15;

  // Braking loads
  const torque = Math.max(500, input.peakBrakingTorqueNm || 2600);
  const rMountMeters = rMount / 1000;
  const totalTangentialForceN = torque / rMountMeters;
  const forcePerBobbinN = totalTangentialForceN / nBobbins;

  // Contact bearing area
  const tRotor = Math.max(4.0, input.rotorTabThicknessMm || preset.standardRotorFlangeThickMm);
  const tBell = Math.max(4.0, input.bellTabThicknessMm || preset.standardBellFlangeThickMm);

  const rotorBearingAreaMm2 = preset.bobbinDiaMm * tRotor;
  const bellBearingAreaMm2 = preset.bobbinDiaMm * tBell;

  const rotorTabBearingStressMpa = forcePerBobbinN / rotorBearingAreaMm2;
  const bellTabBearingStressMpa = forcePerBobbinN / bellBearingAreaMm2;

  // Bolt shear stress
  const boltAreaMm2 = (Math.PI / 4) * Math.pow(preset.boltDiaMm, 2);
  const boltShearStressMpa = forcePerBobbinN / boltAreaMm2;

  // Material yield limits:
  // Cast Iron rotor tab bearing allowable: ~320 MPa
  // Bell 6061-T6 yield: 276 MPa | 7075-T6 yield: 505 MPa
  const bellYieldMpa = input.bellMaterial === 'alu-7075-t6' ? 505 : 276;
  const bearingSafetyFactor = bellYieldMpa / Math.max(1, bellTabBearingStressMpa);

  // Grade 12.9 or NAS 1/4-28 bolt shear strength ~ 650 MPa
  const boltShearAllowableMpa = 620;
  const boltSafetyFactor = boltShearAllowableMpa / Math.max(1, boltShearStressMpa);

  const notes: string[] = [];
  let verdict = 'Floating Bobbin Drive Geometry & Thermal Float Verified';

  if (thermalRadialExpansionMm > 0.85) {
    notes.push(
      `Extreme thermal expansion: Disc grows ${thermalRadialExpansionMm.toFixed(2)} mm radially at ${tPeak}°C. Ensure rotor tab slots are precisely CNC-milled to at least ${recommendedRadialSlotLengthMm.toFixed(2)} mm length.`
    );
  }

  if (bearingSafetyFactor < 2.0) {
    verdict = 'WARNING: Bell Tab Bearing Stress is High';
    notes.push(
      `Safety factor (${bearingSafetyFactor.toFixed(2)}) is below 2.0. Switch to Billet 7075-T6 alloy or increase number of bobbins from ${nBobbins} to ${nBobbins + 2}.`
    );
  }

  if (input.floatType === 'anti-rattle-spring') {
    notes.push(
      'Belleville curved spring clip provides 70–110 N preload to prevent road rattle while accommodating thermal growth.'
    );
  } else {
    notes.push(
      'Full race float (no spring clip): Disc has free axial float (0.35–0.50 mm) for zero drag in sprint/endurance competition.'
    );
  }

  return {
    preset,
    deltaTemperatureC: deltaT,
    thermalRadialExpansionMm: Number(thermalRadialExpansionMm.toFixed(3)),
    recommendedRadialSlotLengthMm: Number(recommendedRadialSlotLengthMm.toFixed(2)),
    rotorSlotClearanceMm: Number(rotorSlotClearanceMm.toFixed(2)),
    axialFloatMm: Number(axialFloatMm.toFixed(2)),
    driveRadiusMm: Number(rMount.toFixed(1)),
    totalTangentialForceN: Math.round(totalTangentialForceN),
    forcePerBobbinN: Math.round(forcePerBobbinN),
    rotorTabBearingStressMpa: Number(rotorTabBearingStressMpa.toFixed(1)),
    bellTabBearingStressMpa: Number(bellTabBearingStressMpa.toFixed(1)),
    boltShearStressMpa: Number(boltShearStressMpa.toFixed(1)),
    bearingSafetyFactor: Number(bearingSafetyFactor.toFixed(2)),
    boltSafetyFactor: Number(boltSafetyFactor.toFixed(2)),
    slotWidthToleranceMm: `${preset.bobbinDiaMm.toFixed(2)} +0.04 / -0.00 mm (H8)`,
    slotLengthToleranceMm: `${recommendedRadialSlotLengthMm.toFixed(2)} +0.10 / -0.00 mm`,
    bellHoleDiaMm: Number((preset.bobbinDiaMm + 0.03).toFixed(2)),
    recommendedHardware: `${preset.boltSize} Grade 12.9 / NAS bolt with all-metal 12-point jet nut (K-nut) & Loctite 272`,
    recommendedTorqueNm: preset.recommendedTorqueNm,
    verdict,
    notes,
  };
}

// ============================================================================
// 24. RADIAL CALIPER OFFSET ADAPTER PLATES
// ============================================================================

export interface RadialCaliperPreset {
  id: string;
  brand?: 'ap-racing' | 'brembo' | 'alcon' | 'wilwood';
  name: string;
  radialCentersMm: number;
  studDiaMm: number;
  radialHeightAboveDiscMm: number;
  faceOffsetFromRotorCenterMm: number; // axial distance from rotor center to caliper radial mount face
}

export const RADIAL_CALIPER_ADAPTER_PRESETS: RadialCaliperPreset[] = [
  // AP Racing
  {
    id: 'ap-racing-152',
    brand: 'ap-racing',
    name: 'AP Racing Pro 5000 R CP9440 (Radial 152mm)',
    radialCentersMm: 152.0,
    studDiaMm: 10.0,
    radialHeightAboveDiscMm: 32.0,
    faceOffsetFromRotorCenterMm: 39.5,
  },
  {
    id: 'ap-racing-180',
    brand: 'ap-racing',
    name: 'AP Racing Pro 5000 R CP9660 / CP9665 (Radial 180mm)',
    radialCentersMm: 180.0,
    studDiaMm: 10.0,
    radialHeightAboveDiscMm: 36.0,
    faceOffsetFromRotorCenterMm: 42.0,
  },
  // Brembo
  {
    id: 'brembo-pista-152',
    brand: 'brembo',
    name: 'Brembo Pista FF4 / Group N Rally (Radial 152mm)',
    radialCentersMm: 152.0,
    studDiaMm: 10.0,
    radialHeightAboveDiscMm: 32.5,
    faceOffsetFromRotorCenterMm: 40.0,
  },
  {
    id: 'brembo-gt-180',
    brand: 'brembo',
    name: 'Brembo Gran Turismo GT4 / GT6 (Radial 180mm)',
    radialCentersMm: 180.0,
    studDiaMm: 12.0,
    radialHeightAboveDiscMm: 35.0,
    faceOffsetFromRotorCenterMm: 44.0,
  },
  {
    id: 'brembo-pista-180',
    brand: 'brembo',
    name: 'Brembo Pista FF6 Monobloc (Radial 180mm)',
    radialCentersMm: 180.0,
    studDiaMm: 12.0,
    radialHeightAboveDiscMm: 36.5,
    faceOffsetFromRotorCenterMm: 43.0,
  },
  // Alcon
  {
    id: 'alcon-car97-152',
    brand: 'alcon',
    name: 'Alcon CAR97 / TA4 (Radial 152mm)',
    radialCentersMm: 152.0,
    studDiaMm: 10.0,
    radialHeightAboveDiscMm: 31.0,
    faceOffsetFromRotorCenterMm: 38.0,
  },
  {
    id: 'alcon-cr6420-180',
    brand: 'alcon',
    name: 'Alcon CR6420 / Advantage RC6 (Radial 180mm)',
    radialCentersMm: 180.0,
    studDiaMm: 10.0,
    radialHeightAboveDiscMm: 35.5,
    faceOffsetFromRotorCenterMm: 42.5,
  },
  // Wilwood
  {
    id: 'superlite-180',
    brand: 'wilwood',
    name: 'Wilwood Forged Superlite 4R/6R (Radial 180mm)',
    radialCentersMm: 180.0,
    studDiaMm: 10.0,
    radialHeightAboveDiscMm: 34.0,
    faceOffsetFromRotorCenterMm: 42.0,
  },
  {
    id: 'dynapro-130',
    brand: 'wilwood',
    name: 'Wilwood Dynapro Radial (Radial 130mm)',
    radialCentersMm: 130.0,
    studDiaMm: 10.0,
    radialHeightAboveDiscMm: 30.0,
    faceOffsetFromRotorCenterMm: 37.0,
  },
];

export interface RadialAdapterInput {
  adapterType: 'axial-to-radial' | 'radial-to-radial-riser';
  caliperPresetId: string;
  // Upright / Knuckle Mount
  knuckleLugsCentersMm: number; // e.g. 82.55mm Ford Escort, 89mm Sierra, 122mm BMW E36, 180mm for radial riser
  knuckleBoltDiaMm: number; // e.g. 10mm or 12mm
  knuckleRadiusFromAxleMm: number; // radial distance of knuckle mounting holes from axle centerline (e.g. 128mm)
  // Target Rotor Geometry
  targetRotorDiaMm: number; // e.g. 309mm, 330mm, 355mm
  rotorCenterOffsetFromKnuckleFaceMm: number; // Z-distance from knuckle mount face to rotor center (e.g. 36mm)
  // Material & Braking Force
  bracketMaterial: 'alu-7075-t6' | 'alu-6061-t6' | 'steel-4130';
  peakCornerBrakingForceN: number; // e.g. 8,000 N (peak braking force at tire contact patch)
  allowCounterboreHardware: boolean;
}

export interface RadialAdapterResult {
  caliper: RadialCaliperPreset;
  // Adapter Geometry
  radialLiftMm: number; // radial distance from knuckle holes to caliper mounting surface
  caliperMountRadiusMm: number; // radial distance from axle to caliper mounting surface
  adapterThicknessMm: number; // required plate thickness to position caliper throat on rotor center
  bracketWidthMm: number;
  bracketHeightMm: number;
  bracketBlankMassKg: number;
  bracketMachinedMassKg: number;
  // Structural Stresses & FoS
  shearForcePerKnuckleBoltN: number;
  shearStressKnuckleBoltMpa: number;
  shearStressCaliperStudMpa: number;
  bendingMomentNm: number;
  bendingStressMpa: number;
  vonMisesStressMpa: number;
  safetyFactor: number;
  status: 'Structural Pass (FoS ≥ 3.0)' | 'Marginal (2.0 - 3.0)' | 'FAIL — Stress Exceeds Limit';
  // Fastener Specs
  knuckleHardware: string;
  caliperStudHardware: string;
  notes: string[];
}

export function calculateRadialCaliperAdapter(input: RadialAdapterInput): RadialAdapterResult {
  const caliper =
    RADIAL_CALIPER_ADAPTER_PRESETS.find((c) => c.id === input.caliperPresetId) ??
    RADIAL_CALIPER_ADAPTER_PRESETS[0];

  const rotorDia = Math.max(260, input.targetRotorDiaMm || 320);
  const rotorRadius = rotorDia / 2;

  // Caliper radial mount surface position = rotor radius + caliper radial height above disc
  const caliperMountRadiusMm = rotorRadius + caliper.radialHeightAboveDiscMm;

  const knuckleRadius = Math.max(70, input.knuckleRadiusFromAxleMm || 128);
  const radialLiftMm = caliperMountRadiusMm - knuckleRadius;

  // Axial offset calculation:
  // Rotor center is at input.rotorCenterOffsetFromKnuckleFaceMm from knuckle face.
  // Caliper radial face is caliper.faceOffsetFromRotorCenterMm from rotor center.
  // Adapter bracket must span this offset.
  const zRotor = Math.max(10, input.rotorCenterOffsetFromKnuckleFaceMm || 36);
  const zCaliperFace = caliper.faceOffsetFromRotorCenterMm;
  const adapterThicknessMm = Math.max(14, Math.abs(zCaliperFace - zRotor) + 12); // minimum structural block thickness

  // Bracket overall envelope dimensions
  const maxCenters = Math.max(caliper.radialCentersMm, input.knuckleLugsCentersMm || 82.55);
  const bracketWidthMm = maxCenters + 44; // 22mm margin per side
  const bracketHeightMm = Math.max(50, Math.abs(radialLiftMm) + 40);

  // Material density & yield
  const density =
    input.bracketMaterial === 'steel-4130'
      ? 7850
      : input.bracketMaterial === 'alu-7075-t6'
        ? 2810
        : 2700;
  const yieldMpa =
    input.bracketMaterial === 'steel-4130'
      ? 750
      : input.bracketMaterial === 'alu-7075-t6'
        ? 505
        : 276;

  const blankVolMm3 = bracketWidthMm * bracketHeightMm * adapterThicknessMm;
  const bracketBlankMassKg = (blankVolMm3 / 1_000_000_000) * density;
  // Machined weight is ~55% of raw rectangular block after CNC profiling & pocketing
  const bracketMachinedMassKg = bracketBlankMassKg * 0.55;

  // Stress analysis under maximum braking load
  const fTotal = Math.max(2000, input.peakCornerBrakingForceN || 7800);
  const shearPerKnuckleBoltN = fTotal / 2;
  const shearPerCaliperStudN = fTotal / 2;

  const dKnuckleBolt = Math.max(8, input.knuckleBoltDiaMm || 10);
  const aKnuckleBolt = (Math.PI / 4) * Math.pow(dKnuckleBolt, 2);
  const shearStressKnuckleBoltMpa = shearPerKnuckleBoltN / aKnuckleBolt;

  const aCaliperStud = (Math.PI / 4) * Math.pow(caliper.studDiaMm, 2);
  const shearStressCaliperStudMpa = shearPerCaliperStudN / aCaliperStud;

  // Bending moment on adapter bracket caused by radial standoff overhang:
  // Moment M = F_total * (radialLiftMm / 1000)
  const momentNm = fTotal * (Math.abs(radialLiftMm) / 1000);

  // Section modulus of bracket beam: Z = (width * thickness^2) / 6
  // Taking effective web width around mounting boss:
  const effWidth = Math.min(bracketWidthMm * 0.65, 120);
  const zModulusMm3 = (effWidth * Math.pow(adapterThicknessMm, 2)) / 6;
  const bendingStressMpa = (momentNm * 1000) / zModulusMm3;

  // Von Mises combined equivalent stress: sigma_vm = sqrt(sigma_bending^2 + 3 * tau^2)
  const tauBracketMpa = fTotal / (effWidth * adapterThicknessMm);
  const vonMisesStressMpa = Math.sqrt(
    Math.pow(bendingStressMpa, 2) + 3 * Math.pow(tauBracketMpa, 2)
  );

  const safetyFactor = yieldMpa / Math.max(1, vonMisesStressMpa);

  let status: RadialAdapterResult['status'] = 'Structural Pass (FoS ≥ 3.0)';
  if (safetyFactor < 2.0) {
    status = 'FAIL — Stress Exceeds Limit';
  } else if (safetyFactor < 3.0) {
    status = 'Marginal (2.0 - 3.0)';
  }

  const notes: string[] = [];
  if (input.adapterType === 'axial-to-radial') {
    notes.push(
      `Converts OEM axial knuckle lugs (${input.knuckleLugsCentersMm} mm centers) to Wilwood/motorsport radial studs (${caliper.radialCentersMm} mm centers).`
    );
    notes.push(
      'Use high-tensile 12.9 low-profile socket cap screws counterbored flush into the adapter to bolt to the knuckle.'
    );
  } else {
    notes.push(
      `Radial-to-radial upsize riser: lifts radial caliper by ${radialLiftMm.toFixed(1)} mm to accommodate larger Ø${rotorDia} mm disc.`
    );
  }

  if (safetyFactor < 3.0 && input.bracketMaterial === 'alu-6061-t6') {
    notes.push(
      'Upgrade from Billet 6061-T6 to Aerospace Billet 7075-T6 to increase yield strength from 276 MPa to 505 MPa (achieving FoS > 3.5).'
    );
  }

  return {
    caliper,
    radialLiftMm: Number(radialLiftMm.toFixed(1)),
    caliperMountRadiusMm: Number(caliperMountRadiusMm.toFixed(1)),
    adapterThicknessMm: Number(adapterThicknessMm.toFixed(1)),
    bracketWidthMm: Math.round(bracketWidthMm),
    bracketHeightMm: Math.round(bracketHeightMm),
    bracketBlankMassKg: Number(bracketBlankMassKg.toFixed(2)),
    bracketMachinedMassKg: Number(bracketMachinedMassKg.toFixed(2)),
    shearForcePerKnuckleBoltN: Math.round(shearPerKnuckleBoltN),
    shearStressKnuckleBoltMpa: Number(shearStressKnuckleBoltMpa.toFixed(1)),
    shearStressCaliperStudMpa: Number(shearStressCaliperStudMpa.toFixed(1)),
    bendingMomentNm: Number(momentNm.toFixed(1)),
    bendingStressMpa: Number(bendingStressMpa.toFixed(1)),
    vonMisesStressMpa: Number(vonMisesStressMpa.toFixed(1)),
    safetyFactor: Number(safetyFactor.toFixed(2)),
    status,
    knuckleHardware: `${input.knuckleLugsCentersMm}mm centers · 2× M${dKnuckleBolt} Grade 12.9 Cap Screws (${input.allowCounterboreHardware ? 'Counterbored DIN 912' : 'Through-bolted'})`,
    caliperStudHardware: `${caliper.radialCentersMm}mm centers · 2× M${caliper.studDiaMm} Grade 12.9 Studs with Aerotight / Jet Nuts (Torque 45 Nm)`,
    notes,
  };
}

// ============================================================================
// WORKSPACE STATE & DEFAULTS FOR EXTENDED MODULES
// ============================================================================

export interface Extended2State {
  pieCuts: PieCutInput;
  cornerNotches: CornerNotchInput;
  brakeThermal: BrakeThermalInput;
  damperDyno: DamperDynoInput;
  surgeTanks: SurgeTankInput;
  brakeBells: BrakeBellInput;
  floatingBobbins: FloatingBobbinInput;
  radialAdapters: RadialAdapterInput;
  drySumpTank: DrySumpTankInput;
}

// ============================================================================
// 25. BAFFLED DRY-SUMP OIL TANK & CRANKCASE CATCH CAN DESIGNER
// ============================================================================

export type OilTankMode = 'dry-sump-tank' | 'breather-catch-can';
export type OilAnSize = 'AN-8' | 'AN-10' | 'AN-12' | 'AN-16';

export interface DrySumpTankInput {
  mode: OilTankMode;
  engineDisplacementCc: number; // e.g. 2000 cc
  maxRpm: number; // e.g. 8200 RPM
  tankDiaMm: number; // outer diameter, e.g. 165 mm
  tankHeightMm: number; // overall shell height, e.g. 460 mm
  wallThicknessMm: number; // e.g. 2.0 mm
  headspacePct: number; // de-aeration air dome % (25-35%)
  scavengeStages: number; // 2, 3, or 4 stages
  scavengeInletAn: OilAnSize;
  feedOutletAn: OilAnSize;
  breatherVentAn: OilAnSize;
  numBaffles: number; // 2 to 4 horizontal perforated swirl plates
  material: 'alu-5052' | 'alu-6061' | 'ss-304';
}

export interface DrySumpTankResult {
  tankIdMm: number;
  grossVolumeLiters: number;
  grossVolumeUsGal: number;
  usableOilVolumeLiters: number;
  recommendedMinLiters: number;
  aspectRatioHD: number;
  oilColumnHeightMm: number;
  pressureFlowLpm: number;
  scavengeFlowLpm: number;
  scavengeEntryVelocityMps: number;
  deaerationResidenceSec: number;
  bafflePlateOdMm: number;
  baffleCenterChimneyDiaMm: number;
  bafflePerfHoleDiaMm: number;
  bafflePerfHoleCount: number;
  blankSheetWidthMm: number;
  blankSheetHeightMm: number;
  endCapDiaMm: number;
  dryMassKg: number;
  wetMassKg: number;
  compliant: boolean;
  statusLabel: string;
  verdict: string;
  notes: string[];
}

function anSizeIdMm(an: OilAnSize): number {
  switch (an) {
    case 'AN-8':
      return 11.1;
    case 'AN-10':
      return 14.3;
    case 'AN-12':
      return 17.5;
    case 'AN-16':
      return 22.2;
  }
}

export function calculateDrySumpTank(input: DrySumpTankInput): DrySumpTankResult {
  const mode: OilTankMode = input.mode ?? 'dry-sump-tank';
  const cc = Math.max(600, input.engineDisplacementCc || 2000);
  const rpm = Math.max(4000, Math.min(14000, input.maxRpm || 8000));
  const od = Math.max(70, Math.min(350, input.tankDiaMm || (mode === 'dry-sump-tank' ? 165 : 105)));
  const h = Math.max(110, Math.min(850, input.tankHeightMm || (mode === 'dry-sump-tank' ? 460 : 250)));
  const wall = Math.max(1.2, Math.min(5.0, input.wallThicknessMm || 2.0));
  const headspace = Math.max(15, Math.min(50, input.headspacePct || (mode === 'dry-sump-tank' ? 28 : 35)));
  const stages = Math.max(1, Math.min(5, Math.round(input.scavengeStages || 3)));
  const numBaffles = Math.max(1, Math.min(5, Math.round(input.numBaffles || 3)));

  const tankIdMm = Math.max(50, od - 2 * wall);
  const rIn = tankIdMm / 2;
  const grossMm3 = Math.PI * rIn * rIn * h;
  const grossVolumeLiters = grossMm3 / 1_000_000;
  const grossVolumeUsGal = grossVolumeLiters * 0.264172;
  const usableOilVolumeLiters = grossVolumeLiters * (1 - headspace / 100);
  const oilColumnHeightMm = h * (1 - headspace / 100);
  const aspectRatioHD = h / od;

  // FIA Appendix J / Motorsport UK catch-can minimum: >=2L up to 2000cc, >=3L over 2000cc
  // Dry-sump oil tank rule of thumb: ~3.0 L per liter of displacement (min 5.0L for 4-cyl race engines)
  const recommendedMinLiters =
    mode === 'breather-catch-can'
      ? cc > 2000
        ? 3.0
        : 2.0
      : Math.max(5.0, Math.min(14.0, (cc / 1000) * 3.0));

  // Pump flow & tangential swirl entry velocity
  const pressureFlowLpm = Number(Math.max(12, (cc / 1000) * (rpm / 1000) * 2.05).toFixed(1));
  const scavengeFlowLpm = Number((pressureFlowLpm * (1.15 + 0.2 * Math.max(0, stages - 1))).toFixed(1));

  const inletIdM = anSizeIdMm(input.scavengeInletAn || 'AN-12') / 1000;
  const inletAreaM2 = Math.PI * Math.pow(inletIdM / 2, 2);
  const scavengeFlowM3s = scavengeFlowLpm / 1000 / 60;
  const scavengeEntryVelocityMps = Number((scavengeFlowM3s / Math.max(1e-6, inletAreaM2)).toFixed(2));

  // De-aeration residence time (how long oil stays in tank per circuit)
  const deaerationResidenceSec = Number(
    ((usableOilVolumeLiters / Math.max(1, pressureFlowLpm)) * 60).toFixed(1)
  );

  // Fabrication blank & baffle dimensions
  const bafflePlateOdMm = Number((tankIdMm - 0.8).toFixed(1));
  const baffleCenterChimneyDiaMm = Number(Math.max(24, tankIdMm * 0.34).toFixed(1));
  const bafflePerfHoleDiaMm = tankIdMm >= 140 ? 8.0 : 6.0;
  const bafflePerfHoleCount = tankIdMm >= 150 ? 12 : 8;
  const blankSheetWidthMm = Number((Math.PI * (od - wall)).toFixed(1));
  const blankSheetHeightMm = Number(h.toFixed(1));
  const endCapDiaMm = Number(od.toFixed(1));

  // Dry & wet mass
  const density =
    input.material === 'ss-304' ? 8000 : input.material === 'alu-6061' ? 2700 : 2680;
  const shellAreaMm2 = blankSheetWidthMm * blankSheetHeightMm;
  const capAreaMm2 = 2 * Math.PI * Math.pow(od / 2, 2);
  const baffleAreaMm2 =
    numBaffles *
    Math.PI *
    (Math.pow(bafflePlateOdMm / 2, 2) - Math.pow(baffleCenterChimneyDiaMm / 2, 2)) *
    0.72;
  const metalVolM3 = ((shellAreaMm2 + capAreaMm2 + baffleAreaMm2) * wall) / 1e9;
  const dryMassKg = Number((metalVolM3 * density + 0.35).toFixed(2)); // +0.35 kg for AN weld bungs & filler cap
  const wetMassKg = Number(
    (dryMassKg + (mode === 'dry-sump-tank' ? usableOilVolumeLiters * 0.87 : 0.3)).toFixed(2)
  );

  const notes: string[] = [];
  let compliant = true;
  let statusLabel = 'Motorsport Spec Validated';
  let verdict = '';

  if (mode === 'breather-catch-can') {
    if (grossVolumeLiters < recommendedMinLiters) {
      compliant = false;
      statusLabel = `Below FIA Min (${recommendedMinLiters.toFixed(1)}L)`;
      verdict = `Gross volume (${grossVolumeLiters.toFixed(2)}L) is below FIA Appendix J / Motorsport UK minimum of ${recommendedMinLiters.toFixed(1)}L for ${cc} cc engines.`;
    } else {
      statusLabel = `FIA Compliant (>=${recommendedMinLiters.toFixed(1)}L)`;
      verdict = `Catch can meets FIA / MSA minimum capacity (${grossVolumeLiters.toFixed(2)}L >= ${recommendedMinLiters.toFixed(1)}L) with ${numBaffles} internal coalescing baffles.`;
    }
    notes.push(
      `Mount breather outlet (${input.breatherVentAn}) at highest point above top baffle; pack stainless wire mesh between upper baffles to condense oil mist.`
    );
    notes.push(
      `Include a translucent external sight tube or drain petcock (1/4" NPT) at bottom cap for scrutineering inspection.`
    );
  } else {
    const lowVol = usableOilVolumeLiters < recommendedMinLiters * 0.88;
    const lowAspect = aspectRatioHD < 2.0;
    const fastInlet = scavengeEntryVelocityMps > 5.2;

    if (lowVol) {
      compliant = false;
      statusLabel = 'Undersized Oil Reserve';
      verdict = `Usable hot oil volume (${usableOilVolumeLiters.toFixed(2)}L) is below recommended ${recommendedMinLiters.toFixed(1)}L minimum for ${cc} cc dry-sump operation.`;
    } else if (lowAspect || fastInlet) {
      statusLabel = 'Advisory — Check Swirl / Aspect';
      verdict = lowAspect
        ? `Tall slender tanks (H/D >= 2.2, currently ${aspectRatioHD.toFixed(2)}) maintain positive head over the pressure pickup under sustained 1.5g+ cornering.`
        : `Tangential inlet velocity (${scavengeEntryVelocityMps} m/s) is high — step up scavenge return bung to reduce oil aeration.`;
    } else {
      statusLabel = 'Optimal Dry-Sump Geometry';
      verdict = `Well-proportioned tall swirl tank (H/D ${aspectRatioHD.toFixed(2)}, ${usableOilVolumeLiters.toFixed(2)}L usable, ${deaerationResidenceSec}s de-aeration residence).`;
    }

    notes.push(
      `Weld ${input.scavengeInletAn} scavenge return tangentially into upper dome (below breather) so aerated oil spirals down the wall onto the ${numBaffles} perforated de-aeration trays.`
    );
    notes.push(
      `Fit a removable center V-band or bolted O-ring split flange so internal baffles can be fully stripped and cleaned after any bearing failure.`
    );
    notes.push(
      `Weld an inverted anti-vortex cone or cross-baffle 25 mm above the bottom ${input.feedOutletAn} pressure pump feed outlet to prevent cavitation vortexes.`
    );
  }

  return {
    tankIdMm: Number(tankIdMm.toFixed(1)),
    grossVolumeLiters: Number(grossVolumeLiters.toFixed(2)),
    grossVolumeUsGal: Number(grossVolumeUsGal.toFixed(2)),
    usableOilVolumeLiters: Number(usableOilVolumeLiters.toFixed(2)),
    recommendedMinLiters: Number(recommendedMinLiters.toFixed(1)),
    aspectRatioHD: Number(aspectRatioHD.toFixed(2)),
    oilColumnHeightMm: Math.round(oilColumnHeightMm),
    pressureFlowLpm,
    scavengeFlowLpm,
    scavengeEntryVelocityMps,
    deaerationResidenceSec,
    bafflePlateOdMm,
    baffleCenterChimneyDiaMm,
    bafflePerfHoleDiaMm,
    bafflePerfHoleCount,
    blankSheetWidthMm,
    blankSheetHeightMm,
    endCapDiaMm,
    dryMassKg,
    wetMassKg,
    compliant,
    statusLabel,
    verdict,
    notes,
  };
}

export function createDefaultExtended2State(): Extended2State {
  return {
    pieCuts: {
      tubeOdMm: 76.2, // 3.0"
      wallThicknessMm: 1.5,
      totalBendAngleDeg: 90,
      bendRadiusClrMm: 114.3, // 1.5D
      numCuts: 5,
      useHalfCutEnds: true,
      material: 'stainless-304',
      collectorType: '4-into-1',
      collectorIncludedAngleDeg: 15,
      collectorExitDiaMm: 63.5,
      headerLayout: '4-into-1',
      firingOrder: '1-3-4-2',
      targetPeakTorqueRpm: 6000,
      exhaustValveOpeningBbdcDeg: 55,
      primaryOdMm: 44.45,
      primaryWallMm: 1.5,
      chokeVelocityRatio: 0.86,
    },
    cornerNotches: {
      boxLengthMm: 250,
      boxWidthMm: 180,
      flangeHeightMm: 45,
      sheetThicknessMm: 1.5,
      insideRadiusMm: 1.5,
      notchStyle: 'miter-45',
      reliefHoleDiaMm: 3.5,
      hemStyle: 'none',
      hemWidthMm: 10,
      materialType: 'aluminum-5052',
    },
    brakeThermal: {
      vehicleMassKg: 1050,
      initialSpeedKmh: 160,
      finalSpeedKmh: 0,
      frontBrakeBiasPct: 68,
      frontRotorDiaMm: 309.6,
      frontRotorThickMm: 20.6,
      frontRotorType: 'curved-vane',
      frontRotorMassKg: 4.8,
      initialRotorTempC: 120,
      decelerationG: 1.15,
    },
    damperDyno: {
      cornerSprungMassKg: 260,
      wheelRateNmm: 36,
      motionRatio: 0.92,
      reboundDampingRatioPct: 68,
      bumpDampingRatioPct: 32,
      kneeVelocityMps: 0.05,
      pistonCurveType: 'digressive',
    },
    surgeTanks: {
      tankType: 'cylindrical-swirl',
      tankDiameterMm: 120,
      tankWidthMm: 160,
      tankDepthMm: 110,
      tankHeightMm: 220,
      wallThicknessMm: 2.0,
      engineHp: 380,
      fuelType: 'gasoline',
      liftPumpFlowLph: 250,
    },
    brakeBells: {
      rotorPresetId: 'wilwood-1219-081',
      caliperPresetId: 'forged-dynalite',
      hubPcdMm: 108, // Ford 4x108 Escort
      hubNumStuds: 4,
      hubSpigotDiaMm: 63.5,
      hubFlangeDiaMm: 142,
      hubStudHoleDiaMm: 12.5,
      rotorCenterOffsetFromHubMm: 36,
      bellMaterial: 'alu-6061-t6',
      bellHubFlangeThicknessMm: 7.0,
      bellRotorFlangeThicknessMm: 7.0,
      bellWallThicknessMm: 4.5,
      knuckleLugsCentersMm: 82.55, // Ford Escort Mk2 3.25"
      knuckleBoltDiaMm: 10.0,
      knuckleRadiusFromAxleMm: 128,
      wheelRimDiaIn: 15,
      wheelBarrelInnerDiaMm: 353,
      wheelSpokeXClearanceMm: 46,
    },
    floatingBobbins: {
      presetId: 'wilwood-t-nut',
      rotorDiaMm: 327.2, // 12.88"
      rotorMountPcdMm: 222.25, // 8.75"
      numBobbins: 10,
      rotorTabThicknessMm: 6.35,
      bellTabThicknessMm: 6.35,
      floatType: 'anti-rattle-spring',
      peakOperatingTempC: 620,
      ambientTempC: 22,
      peakBrakingTorqueNm: 2650,
      bellMaterial: 'alu-7075-t6',
    },
    radialAdapters: {
      adapterType: 'axial-to-radial',
      caliperPresetId: 'superlite-180',
      knuckleLugsCentersMm: 82.55, // Ford Escort Mk2 3.25"
      knuckleBoltDiaMm: 10.0,
      knuckleRadiusFromAxleMm: 128.0,
      targetRotorDiaMm: 327.2,
      rotorCenterOffsetFromKnuckleFaceMm: 36.0,
      bracketMaterial: 'alu-7075-t6',
      peakCornerBrakingForceN: 7800,
      allowCounterboreHardware: true,
    },
    drySumpTank: {
      mode: 'dry-sump-tank',
      engineDisplacementCc: 2000,
      maxRpm: 8200,
      tankDiaMm: 165,
      tankHeightMm: 460,
      wallThicknessMm: 2.0,
      headspacePct: 28,
      scavengeStages: 3,
      scavengeInletAn: 'AN-12',
      feedOutletAn: 'AN-12',
      breatherVentAn: 'AN-10',
      numBaffles: 3,
      material: 'alu-5052',
    },
  };
}

