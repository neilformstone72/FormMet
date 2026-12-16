import { getMaterialById, PREFORMED_BEND_PRESETS } from '../data/materials';
import {
  ComputedTubeBend,
  FixedStockBendMark,
  FixedStockFitResult,
  PieCutAssemblyPiece,
  PieCutBendPlan,
  PieCutConfig,
  PieCutPlan,
  PreformedBendConfig,
  PreformedBendCut,
  PreformedStockUnit,
  PreformedStraightCut,
  PreformedWeldPlan,
  TubeBendInput,
  TubeBendResult,
  TubeSweepStation,
  TubeVec3,
  UnitSystem,
} from '../types/engineering';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

const normalizeVec3 = (v: TubeVec3): TubeVec3 => {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
};

export function createDefaultPreformedConfig(
  outerDiameter: number,
  unit: UnitSystem
): PreformedBendConfig {
  const dec = unit === 'in' ? 3 : 2;
  return {
    presetId: 'elbow-90-lr',
    stockAngleDeg: 90,
    stockClr: Number((outerDiameter * 1.5).toFixed(dec)),
    stockLegLength: 0,
    sawKerf: unit === 'in' ? 0.063 : 1.6,
    weldGap: unit === 'in' ? 0.04 : 1.0,
  };
}

export function createDefaultPieCutConfig(
  outerDiameter: number,
  unit: UnitSystem
): PieCutConfig {
  const dec = unit === 'in' ? 3 : 2;
  return {
    sizingMode: 'by-segments',
    segmentsPerBend: 6,
    targetAnglePerSegmentDeg: 15,
    cutStyle: 'symmetrical',
    pieClr: Number((outerDiameter * 1.5).toFixed(dec)),
    segmentTwistDeg: 0,
    sawKerf: unit === 'in' ? 0.063 : 1.6,
    weldGap: 0,
  };
}

export function computeBaseSpringbackDeg(
  angleDeg: number,
  clr: number,
  outerDiameter: number,
  materialId: string
): number {
  const mat = getMaterialById(materialId);
  const D = Math.max(1e-4, outerDiameter);
  // Analytical elastic-plastic springback: dTheta / Theta = (sigma_y / E) * (Zp / Ze) * (2 * CLR / D)
  // Thin-walled round tube plastic shape factor Zp / Ze = 4 / pi ≈ 1.2732
  const shapeFactor = 4 / Math.PI;
  const elasticTerm =
    (mat.yieldMPa / (mat.elasticModulusGPa * 1000)) * ((2 * clr) / D);
  return Math.min(
    18,
    Math.max(0.2, angleDeg * elasticTerm * shapeFactor)
  );
}

/**
 * Fit a calibrated springback curve (baseOffsetDeg + baseSpringback * springbackScale)
 * from 1 or 2 real shop test bends (each with pulled angle and relaxed measured angle).
 */
export function calibrateSpringbackCurve(
  points: Array<{ pulledDeg: number; measuredDeg: number }>,
  clr: number,
  outerDiameter: number,
  materialId: string
): { springbackScale: number; baseOffsetDeg: number } {
  const valid = points
    .filter((p) => p.measuredDeg > 2 && p.pulledDeg >= p.measuredDeg)
    .map((p) => ({
      angle: p.measuredDeg,
      sbObs: Math.max(0, p.pulledDeg - p.measuredDeg),
      sbBase: computeBaseSpringbackDeg(p.measuredDeg, clr, outerDiameter, materialId),
    }));

  if (valid.length === 0) {
    return { springbackScale: 1.0, baseOffsetDeg: 0 };
  }
  if (valid.length === 1 || Math.abs(valid[0].sbBase - valid[valid.length - 1].sbBase) < 0.05) {
    const p = valid[0];
    return {
      springbackScale: Number(
        Math.min(5, Math.max(0.1, p.sbObs / Math.max(0.1, p.sbBase))).toFixed(2)
      ),
      baseOffsetDeg: 0,
    };
  }

  // Ordinary least squares: sbObs = baseOffsetDeg + scale * sbBase
  const n = valid.length;
  let sumX = 0;
  let sumY = 0;
  let sumXX = 0;
  let sumXY = 0;
  for (const p of valid) {
    sumX += p.sbBase;
    sumY += p.sbObs;
    sumXX += p.sbBase * p.sbBase;
    sumXY += p.sbBase * p.sbObs;
  }
  const denom = n * sumXX - sumX * sumX;
  if (Math.abs(denom) < 1e-6) {
    return {
      springbackScale: Number(
        Math.min(5, Math.max(0.1, sumY / Math.max(0.1, sumX))).toFixed(2)
      ),
      baseOffsetDeg: 0,
    };
  }
  let scale = (n * sumXY - sumX * sumY) / denom;
  let offset = (sumY - scale * sumX) / n;
  // Clamp physical bounds
  scale = Math.min(5, Math.max(0.1, scale));
  offset = Math.min(8, Math.max(-2, offset));
  return {
    springbackScale: Number(scale.toFixed(2)),
    baseOffsetDeg: Number(offset.toFixed(2)),
  };
}

export function calculateTubeBend(
  input: TubeBendInput,
  unit: UnitSystem
): TubeBendResult {
  const fabMethod = input.fabMethod ?? 'rotary-draw';
  const mat = getMaterialById(input.materialId);
  const minD = unit === 'in' ? 0.125 : 3;
  const minT = unit === 'in' ? 0.01 : 0.2;
  const D = Math.max(minD, input.outerDiameter); // height in bend plane
  const t = Math.max(minT, Math.min(D * 0.45, input.wallThickness));

  const preformedCfg: PreformedBendConfig =
    input.preformed ?? createDefaultPreformedConfig(D, unit);
  const pieCfg: PieCutConfig =
    input.pieCut ?? createDefaultPieCutConfig(D, unit);

  const stockClr = Math.max(D * 0.55, preformedCfg.stockClr);
  const pieClr = Math.max(D * 0.55, pieCfg.pieClr);
  const clr =
    fabMethod === 'preformed-weld'
      ? stockClr
      : fabMethod === 'pie-cut'
        ? pieClr
        : Math.max(D * 0.55, input.centerlineRadius);

  const dOverTRatio = D / t;
  const clrOverDRatio = clr / D;

  // Pie-cut mitered bends are cut from straight tube — zero rotary-draw thinning, thickening, elongation, or ovalization
  const outerWallThinningPct =
    fabMethod === 'pie-cut' ? 0 : (D / (2 * clr + D)) * 100;
  const minOuterWallThickness = t * (1 - outerWallThinningPct / 100);

  const innerWallThickeningPct =
    fabMethod === 'pie-cut'
      ? 0
      : 2 * clr > D
        ? (D / (2 * clr - D)) * 100
        : 100;
  const maxInnerWallThickness = t * (1 + innerWallThickeningPct / 100);

  const outerFiberElongationPct =
    fabMethod === 'pie-cut' ? 0 : ((D * 0.5) / clr) * 100;

  const neutralAxisShift =
    fabMethod === 'pie-cut' ? 0 : (D * D) / (12 * clr);

  let baseOvalization =
    fabMethod === 'pie-cut' ? 0 : (D / (2 * clr)) * (dOverTRatio * 0.55);
  if (input.shape !== 'round') baseOvalization *= 0.85;
  if (fabMethod === 'preformed-weld') {
    baseOvalization *= 0.25; // Commercial mandrel-formed fittings have tight ovality control
  } else if (fabMethod === 'rotary-draw') {
    if (input.mandrelType === 'plug') baseOvalization *= 0.35;
    if (input.mandrelType === 'ball') baseOvalization *= 0.14;
  }
  const estimatedOvalizationPct =
    fabMethod === 'pie-cut' ? 0 : Math.min(35, Math.max(0.2, baseOvalization));

  const severityIndex = dOverTRatio / Math.max(0.5, clrOverDRatio);
  let wrinkleRisk: 'low' | 'moderate' | 'high' = 'low';
  let mandrelRecommendation =
    fabMethod === 'pie-cut'
      ? 'Mitered straight-tube pie cuts (no bender die or mandrel tooling required; zero wall thinning)'
      : fabMethod === 'preformed-weld'
        ? 'Pre-formed commercial bend stock (no in-house mandrel tooling required)'
        : 'No mandrel required (standard rotary draw or compression bend)';

  if (fabMethod === 'rotary-draw') {
    if (severityIndex > 18 || clrOverDRatio < 1.5) {
      wrinkleRisk = 'high';
      mandrelRecommendation =
        'Multi-ball mandrel + wiper die strongly recommended to prevent inside-radius wrinkling and collapse.';
    } else if (severityIndex > 9 || clrOverDRatio < 2.2) {
      wrinkleRisk = 'moderate';
      mandrelRecommendation =
        'Plug mandrel (or 1-ball mandrel) recommended to control ovalization and wall support.';
    }
  }

  const minClampStraight = Math.max(0, input.minClampStraight ?? 0);
  const dieStartOffset = input.dieStartOffset ?? 0;
  const springbackScale = Math.max(0, Math.min(5, input.springbackScale ?? 1.0));
  const baseSpringbackOffsetDeg = Math.max(-2, Math.min(8, input.baseSpringbackOffsetDeg ?? 0));

  const warnings: string[] = [];
  if (fabMethod === 'rotary-draw') {
    if (wrinkleRisk === 'high' && input.mandrelType === 'none') {
      warnings.push(
        `High wrinkling/collapse risk (D/t=${dOverTRatio.toFixed(1)}, CLR/D=${clrOverDRatio.toFixed(2)}D) without a mandrel.`
      );
    }
    if (outerFiberElongationPct > 28) {
      warnings.push(
        `Outer fiber elongation (${outerFiberElongationPct.toFixed(1)}%) approaches fracture limit for many alloys.`
      );
    }
    if (clr < D * 0.75) {
      warnings.push(
        `CLR (${clr.toFixed(2)} ${unit}) is extremely tight (< 0.75D). Verify tooling availability.`
      );
    }
    if (minClampStraight > 0 && input.bends.length > 0) {
      if (input.bends[0].straightBefore < minClampStraight - 1e-4) {
        warnings.push(
          `Leading straight (${input.bends[0].straightBefore.toFixed(2)} ${unit}) is shorter than die clamp grip (${minClampStraight.toFixed(2)} ${unit}); add sacrificial grip allowance and trim after bending.`
        );
      }
      if (
        input.bends.length > 1 &&
        input.trailingStraight < minClampStraight - 1e-4
      ) {
        for (let i = 1; i < input.bends.length; i++) {
          if (input.bends[i].straightBefore < minClampStraight - 1e-4) {
            warnings.push(
              `Straight before Bend #${i + 1} (${input.bends[i].straightBefore.toFixed(2)} ${unit}) is shorter than die clamp grip (${minClampStraight.toFixed(2)} ${unit}).`
            );
            break;
          }
        }
      }
    }
  } else if (fabMethod === 'preformed-weld') {
    if (input.shape !== 'round') {
      warnings.push(
        'Commercial pre-formed mandrel bends are predominantly round tube/pipe; verify square/rectangular elbow availability.'
      );
    }
    if (clrOverDRatio < 0.95) {
      warnings.push(
        `Very tight CLR (${clrOverDRatio.toFixed(2)}×D) on pre-formed stock; verify saw clearance and root fit-up.`
      );
    }
  } else if (fabMethod === 'pie-cut') {
    if (input.shape !== 'round' && Math.abs(pieCfg.segmentTwistDeg) > 0.1) {
      warnings.push(
        'Per-segment clocking twist is intended for round tube/pipe; square or rectangular sections must align flat-to-flat (0° or 90°).'
      );
    }
  }

  // Process multi-bend LRA chain
  const bends: ComputedTubeBend[] = [];
  let cursor = 0;
  let totalArcLength = 0;
  let totalGain = 0;

  const centerline3D: Array<{ x: number; y: number; z: number }> = [{ x: 0, y: 0, z: 0 }];
  let pos: TubeVec3 = { x: 0, y: 0, z: 0 };
  let Tvec: TubeVec3 = { x: 1, y: 0, z: 0 };
  let Nvec: TubeVec3 = { x: 0, y: 1, z: 0 };
  let Bvec: TubeVec3 = { x: 0, y: 0, z: 1 };

  let secU: TubeVec3 = { x: 0, y: 1, z: 0 };
  let secV: TubeVec3 = { x: 0, y: 0, z: 1 };

  const sweepStations: TubeSweepStation[] = [
    {
      pos: { ...pos },
      tangent: { ...Tvec },
      secU: { ...secU },
      secV: { ...secV },
      isBend: false,
      arcDist: 0,
    },
  ];

  const bendRanges: Array<{
    bendIndex: number;
    sobArcDist: number;
    eobArcDist: number;
    sobStationIdx: number;
    eobStationIdx: number;
    straightBefore: number;
    angleDeg: number;
    clr: number;
    rotationDeg: number;
  }> = [];

  const rotateAroundAxis = (
    v: TubeVec3,
    axis: TubeVec3,
    rad: number
  ): TubeVec3 => {
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    const dot = v.x * axis.x + v.y * axis.y + v.z * axis.z;
    const cross = {
      x: axis.y * v.z - axis.z * v.y,
      y: axis.z * v.x - axis.x * v.z,
      z: axis.x * v.y - axis.y * v.x,
    };
    return {
      x: v.x * c + cross.x * s + axis.x * dot * (1 - c),
      y: v.y * c + cross.y * s + axis.y * dot * (1 - c),
      z: v.z * c + cross.z * s + axis.z * dot * (1 - c),
    };
  };

  const pushStraightSubdivisions = (len: number) => {
    if (len <= 0) return;
    const minSubStep = unit === 'in' ? 0.7 : 18;
    const subSteps = Math.max(1, Math.min(10, Math.ceil(len / Math.max(D * 1.35, minSubStep))));
    for (let k = 1; k <= subSteps; k++) {
      const dist = (len * k) / subSteps;
      const p = {
        x: pos.x + Tvec.x * dist,
        y: pos.y + Tvec.y * dist,
        z: pos.z + Tvec.z * dist,
      };
      sweepStations.push({
        pos: p,
        tangent: { ...Tvec },
        secU: { ...secU },
        secV: { ...secV },
        isBend: false,
        arcDist: cursor + dist,
      });
    }
    pos = {
      x: pos.x + Tvec.x * len,
      y: pos.y + Tvec.y * len,
      z: pos.z + Tvec.z * len,
    };
    centerline3D.push({ ...pos });
    cursor += len;
  };

  const pieBendPlans: PieCutBendPlan[] = [];
  const pieAssemblyPieces: PieCutAssemblyPiece[] = [];
  const pieWeldSeamStations: TubeSweepStation[] = [];
  let pieTotalSawCuts = 0;
  let pieTotalPiePieces = 0;
  let pieTotalPieStockLength = 0;
  let pieTotalStraightSpoolLength = 0;
  let pieTotalWeldLength = 0;
  let cumulativeClockingDeg = 0;
  const tubeCirc =
    input.shape === 'round'
      ? Math.PI * D
      : input.shape === 'square'
        ? 4 * D
        : 2 * (D + Math.max(minD, input.widthPerp));
  const pieSawKerf = Math.max(0, pieCfg.sawKerf);
  const pieWeldGap = Math.max(0, pieCfg.weldGap);
  const minSafeInnerLand = unit === 'in' ? 0.12 : 3.0;

  const makeMiterStationBasis = (
    curSecU: TubeVec3,
    curSecV: TubeVec3,
    curN: TubeVec3,
    curB: TubeVec3,
    midN: TubeVec3,
    halfTurnRad: number
  ): { secU: TubeVec3; secV: TubeVec3 } => {
    const invCos = 1 / Math.max(0.45, Math.cos(halfTurnRad));
    const uN = curSecU.x * curN.x + curSecU.y * curN.y + curSecU.z * curN.z;
    const uB = curSecU.x * curB.x + curSecU.y * curB.y + curSecU.z * curB.z;
    const vN = curSecV.x * curN.x + curSecV.y * curN.y + curSecV.z * curN.z;
    const vB = curSecV.x * curB.x + curSecV.y * curB.y + curSecV.z * curB.z;
    return {
      secU: {
        x: midN.x * (uN * invCos) + curB.x * uB,
        y: midN.y * (uN * invCos) + curB.y * uB,
        z: midN.z * (uN * invCos) + curB.z * uB,
      },
      secV: {
        x: midN.x * (vN * invCos) + curB.x * vB,
        y: midN.y * (vN * invCos) + curB.y * vB,
        z: midN.z * (vN * invCos) + curB.z * vB,
      },
    };
  };

  for (let i = 0; i < input.bends.length; i++) {
    const seg = input.bends[i];
    const straight = Math.max(0, seg.straightBefore);
    const angle = Math.min(180, Math.max(1, seg.bendAngle));
    const localClr = Math.max(D * 0.55, seg.clrOverride ?? clr);

    pushStraightSubdivisions(straight);

    if (fabMethod === 'pie-cut' && straight > 1e-4) {
      const weldEnds = i === 0 ? 1 : 2;
      const cutStraightLen = Math.max(0, straight - weldEnds * pieWeldGap);
      pieTotalStraightSpoolLength += cutStraightLen;
      pieAssemblyPieces.push({
        seqNo: pieAssemblyPieces.length + 1,
        pieceId: `S${i + 1}`,
        kind: 'straight',
        startCutAngleDeg: 0,
        endCutAngleDeg: 0,
        outerLength: cutStraightLen,
        centerlineLength: cutStraightLen,
        innerLength: cutStraightLen,
        assemblyRotationDeg: 0,
        cumulativeClockingDeg,
        circumferentialOffset: 0,
        note: i === 0 ? 'Leading straight spool (square cuts)' : `Intermediate straight between B${i} & B${i + 1}`,
      });
    }

    const rotRad = seg.rotationDeg * DEG2RAD;
    Nvec = normalizeVec3(rotateAroundAxis(Nvec, Tvec, rotRad));
    Bvec = normalizeVec3(rotateAroundAxis(Bvec, Tvec, rotRad));

    if (fabMethod === 'pie-cut') {
      const segCount =
        seg.pieSegmentsOverride !== undefined && seg.pieSegmentsOverride >= 1
          ? Math.min(36, Math.max(1, Math.round(seg.pieSegmentsOverride)))
          : pieCfg.sizingMode === 'by-angle'
            ? Math.min(
                36,
                Math.max(1, Math.round(angle / Math.max(2, pieCfg.targetAnglePerSegmentDeg)))
              )
            : Math.min(36, Math.max(1, Math.round(pieCfg.segmentsPerBend)));

      const alphaDeg = angle / segCount;
      const phiDeg = alphaDeg * 0.5;
      const phiRad = phiDeg * DEG2RAD;
      const alphaRad = alphaDeg * DEG2RAD;
      const tanPhi = Math.tan(phiRad);

      const fullCL = 2 * localClr * tanPhi;
      const fullOut = 2 * (localClr + D * 0.5) * tanPhi;
      const fullIn = Math.max(0, 2 * (localClr - D * 0.5) * tanPhi);
      const halfCL = localClr * tanPhi;
      const halfOut = (localClr + D * 0.5) * tanPhi;
      const halfIn = Math.max(0, (localClr - D * 0.5) * tanPhi);

      const isLobster = pieCfg.cutStyle === 'lobster-back';
      const pieceCount = isLobster ? segCount + 1 : segCount;
      const polyTotalCL = segCount * fullCL;
      const tangentLength = localClr * Math.tan(angle * 0.5 * DEG2RAD);
      const bendGain = 2 * tangentLength - polyTotalCL;

      const sobPosition = cursor;
      const eobPosition = cursor + polyTotalCL;
      const sobStationIdx = sweepStations.length - 1;

      const sawCutsForBend = pieceCount + 1; // Alternating cuts along straight stock (start face + N cuts)
      const stockConsumed = polyTotalCL + sawCutsForBend * pieSawKerf;
      const ellipseStepPct = (1 / Math.max(0.5, Math.cos(phiRad)) - 1) * 100;
      const chordDeviation = localClr * (1 / Math.max(0.5, Math.cos(phiRad)) - 1);
      const twistDeg = input.shape === 'round' ? pieCfg.segmentTwistDeg : 0;
      const twistRad = twistDeg * DEG2RAD;

      if (fullIn < minSafeInnerLand) {
        warnings.push(
          `Bend B${i + 1} pie intrados short side (${fullIn.toFixed(unit === 'in' ? 3 : 1)} ${unit}) is narrower than ${minSafeInnerLand} ${unit}; increase CLR or reduce segments to prevent weld burn-through.`
        );
      }
      if (phiDeg > 22.5) {
        warnings.push(
          `Bend B${i + 1} saw miter angle (${phiDeg.toFixed(1)}°, ${alphaDeg.toFixed(1)}°/pie) is steep; add segments for smoother flow and easier fit-up.`
        );
      }
      if (!isLobster && ellipseStepPct > 2.5) {
        warnings.push(
          `Bend B${i + 1} symmetrical pie end has a ${ellipseStepPct.toFixed(1)}% oval step at square straight tube; add more segments or switch to Lobster-Back ends.`
        );
      }

      bends.push({
        index: i,
        bendAngleDeg: angle,
        rotationDeg: seg.rotationDeg,
        clr: localClr,
        arcLength: polyTotalCL,
        tangentLength,
        bendGain,
        sobPosition,
        eobPosition,
        dieMarkPosition: sobPosition,
        springbackDeg: 0,
        overbendAngleDeg: angle,
      });

      // Record entry weld seam between preceding straight/bend and Bend i
      if (straight > 1e-4 || i > 0) {
        const entrySt = sweepStations[sweepStations.length - 1];
        if (entrySt) {
          pieWeldSeamStations.push(entrySt);
          pieTotalWeldLength += tubeCirc / (isLobster ? 1 : Math.max(0.5, Math.cos(phiRad)));
        }
      }

      let pieCursor = cursor;
      const entryBendRot = seg.rotationDeg;
      cumulativeClockingDeg += entryBendRot;

      if (isLobster) {
        // Lobster-back: start half-wedge (0° -> phi), (segCount - 1) full wedges (phi -> phi), end half-wedge (phi -> 0°)
        // Step 0: Start half-wedge runs along incoming Tvec by halfCL
        for (let pIdx = 0; pIdx < pieceCount; pIdx++) {
          const isStartHalf = pIdx === 0;
          const isEndHalf = pIdx === pieceCount - 1;
          const segLen = isStartHalf || isEndHalf ? halfCL : fullCL;
          const jointRotDeg = pIdx === 0 ? entryBendRot : twistDeg;
          if (pIdx > 0) {
            cumulativeClockingDeg += twistDeg;
            if (Math.abs(twistRad) > 1e-6) {
              Nvec = normalizeVec3(rotateAroundAxis(Nvec, Tvec, twistRad));
              Bvec = normalizeVec3(rotateAroundAxis(Bvec, Tvec, twistRad));
            }
          }

          // Advance straight along current piece axis Tvec
          pos = {
            x: pos.x + Tvec.x * segLen,
            y: pos.y + Tvec.y * segLen,
            z: pos.z + Tvec.z * segLen,
          };
          pieCursor += segLen;
          centerline3D.push({ ...pos });

          if (!isEndHalf) {
            // Miter joint at end of this piece turns by alphaRad (half-turn = phiRad)
            const midT = normalizeVec3(rotateAroundAxis(Tvec, Bvec, phiRad));
            const midN = normalizeVec3(rotateAroundAxis(Nvec, Bvec, phiRad));
            const miterBasis = makeMiterStationBasis(secU, secV, Nvec, Bvec, midN, phiRad);
            const seamStation: TubeSweepStation = {
              pos: { ...pos },
              tangent: midT,
              secU: miterBasis.secU,
              secV: miterBasis.secV,
              isBend: true,
              bendIndex: i,
              piePieceIndex: pIdx,
              arcDist: pieCursor,
            };
            sweepStations.push(seamStation);
            pieWeldSeamStations.push(seamStation);
            pieTotalWeldLength += tubeCirc / Math.max(0.5, Math.cos(phiRad));

            // Turn frame to next piece axis
            Tvec = normalizeVec3(rotateAroundAxis(Tvec, Bvec, alphaRad));
            Nvec = normalizeVec3(rotateAroundAxis(Nvec, Bvec, alphaRad));
            secU = normalizeVec3(rotateAroundAxis(secU, Bvec, alphaRad));
            secV = normalizeVec3(rotateAroundAxis(secV, Bvec, alphaRad));
          } else {
            // Final square exit face of end half-wedge
            const exitStation: TubeSweepStation = {
              pos: { ...pos },
              tangent: { ...Tvec },
              secU: { ...secU },
              secV: { ...secV },
              isBend: true,
              bendIndex: i,
              piePieceIndex: pIdx,
              arcDist: pieCursor,
            };
            sweepStations.push(exitStation);
          }

          pieAssemblyPieces.push({
            seqNo: pieAssemblyPieces.length + 1,
            pieceId: `B${i + 1}-P${pIdx + 1}`,
            kind: isStartHalf ? 'pie-half-start' : isEndHalf ? 'pie-half-end' : 'pie-full',
            bendIndex: i,
            segmentInBend: pIdx + 1,
            startCutAngleDeg: isStartHalf ? 0 : phiDeg,
            endCutAngleDeg: isEndHalf ? 0 : phiDeg,
            outerLength: isStartHalf || isEndHalf ? halfOut : fullOut,
            centerlineLength: segLen,
            innerLength: isStartHalf || isEndHalf ? halfIn : fullIn,
            assemblyRotationDeg: jointRotDeg,
            cumulativeClockingDeg,
            circumferentialOffset: (tubeCirc * Math.abs(jointRotDeg)) / 360,
            note: isStartHalf
              ? `Half-end entry (0° square → ${phiDeg.toFixed(1)}° miter)`
              : isEndHalf
                ? `Half-end exit (${phiDeg.toFixed(1)}° miter → 0° square)`
                : `Full pie (${alphaDeg.toFixed(1)}° sweep, ±${phiDeg.toFixed(1)}° miter)`,
          });
        }
      } else {
        // Standard Symmetrical Pies: N identical double-mitered wedges (each cut ±phiDeg)
        // Entry face turns first half-step (+phiRad), internal seams turn +alphaRad, exit face turns final +phiRad
        Tvec = normalizeVec3(rotateAroundAxis(Tvec, Bvec, phiRad));
        Nvec = normalizeVec3(rotateAroundAxis(Nvec, Bvec, phiRad));
        secU = normalizeVec3(rotateAroundAxis(secU, Bvec, phiRad));
        secV = normalizeVec3(rotateAroundAxis(secV, Bvec, phiRad));

        for (let pIdx = 0; pIdx < segCount; pIdx++) {
          const isLastPie = pIdx === segCount - 1;
          const jointRotDeg = pIdx === 0 ? entryBendRot : twistDeg;
          if (pIdx > 0) {
            cumulativeClockingDeg += twistDeg;
            if (Math.abs(twistRad) > 1e-6) {
              Nvec = normalizeVec3(rotateAroundAxis(Nvec, Tvec, twistRad));
              Bvec = normalizeVec3(rotateAroundAxis(Bvec, Tvec, twistRad));
            }
          }

          pos = {
            x: pos.x + Tvec.x * fullCL,
            y: pos.y + Tvec.y * fullCL,
            z: pos.z + Tvec.z * fullCL,
          };
          pieCursor += fullCL;
          centerline3D.push({ ...pos });

          if (!isLastPie) {
            const midT = normalizeVec3(rotateAroundAxis(Tvec, Bvec, phiRad));
            const midN = normalizeVec3(rotateAroundAxis(Nvec, Bvec, phiRad));
            const miterBasis = makeMiterStationBasis(secU, secV, Nvec, Bvec, midN, phiRad);
            const seamStation: TubeSweepStation = {
              pos: { ...pos },
              tangent: midT,
              secU: miterBasis.secU,
              secV: miterBasis.secV,
              isBend: true,
              bendIndex: i,
              piePieceIndex: pIdx,
              arcDist: pieCursor,
            };
            sweepStations.push(seamStation);
            pieWeldSeamStations.push(seamStation);
            pieTotalWeldLength += tubeCirc / Math.max(0.5, Math.cos(phiRad));

            // Turn by full alphaRad into next pie slice
            Tvec = normalizeVec3(rotateAroundAxis(Tvec, Bvec, alphaRad));
            Nvec = normalizeVec3(rotateAroundAxis(Nvec, Bvec, alphaRad));
            secU = normalizeVec3(rotateAroundAxis(secU, Bvec, alphaRad));
            secV = normalizeVec3(rotateAroundAxis(secV, Bvec, alphaRad));
          } else {
            // Turn final half-step (+phiRad) so outgoing tangent matches exact bend angle
            Tvec = normalizeVec3(rotateAroundAxis(Tvec, Bvec, phiRad));
            Nvec = normalizeVec3(rotateAroundAxis(Nvec, Bvec, phiRad));
            secU = normalizeVec3(rotateAroundAxis(secU, Bvec, phiRad));
            secV = normalizeVec3(rotateAroundAxis(secV, Bvec, phiRad));

            const exitStation: TubeSweepStation = {
              pos: { ...pos },
              tangent: { ...Tvec },
              secU: { ...secU },
              secV: { ...secV },
              isBend: true,
              bendIndex: i,
              piePieceIndex: pIdx,
              arcDist: pieCursor,
            };
            sweepStations.push(exitStation);
          }

          pieAssemblyPieces.push({
            seqNo: pieAssemblyPieces.length + 1,
            pieceId: `B${i + 1}-P${pIdx + 1}`,
            kind: 'pie-full',
            bendIndex: i,
            segmentInBend: pIdx + 1,
            startCutAngleDeg: phiDeg,
            endCutAngleDeg: phiDeg,
            outerLength: fullOut,
            centerlineLength: fullCL,
            innerLength: fullIn,
            assemblyRotationDeg: jointRotDeg,
            cumulativeClockingDeg,
            circumferentialOffset: (tubeCirc * Math.abs(jointRotDeg)) / 360,
            note:
              pIdx === 0 && Math.abs(entryBendRot) > 0.05
                ? `Clock bend plane ${entryBendRot > 0 ? '+' : ''}${entryBendRot.toFixed(1)}° · ±${phiDeg.toFixed(1)}° miter`
                : Math.abs(twistDeg) > 0.05 && pIdx > 0
                  ? `Clock ${twistDeg > 0 ? '+' : ''}${twistDeg.toFixed(1)}° from P${pIdx} · ±${phiDeg.toFixed(1)}° miter`
                  : `Align extrados-to-extrados (0° twist) · ±${phiDeg.toFixed(1)}° miter`,
          });
        }
      }

      const eobStationIdx = sweepStations.length - 1;
      bendRanges.push({
        bendIndex: i,
        sobArcDist: sobPosition,
        eobArcDist: eobPosition,
        sobStationIdx,
        eobStationIdx,
        straightBefore: straight,
        angleDeg: angle,
        clr: localClr,
        rotationDeg: seg.rotationDeg,
      });

      const internalWelds = pieceCount - 1;
      pieBendPlans.push({
        bendIndex: i,
        bendAngleDeg: angle,
        planeRotationDeg: seg.rotationDeg,
        clr: localClr,
        segmentCount: segCount,
        pieceCount,
        anglePerSegmentDeg: alphaDeg,
        sawMiterAngleDeg: phiDeg,
        cutFlipRotationDeg: 180,
        segmentTwistDeg: twistDeg,
        cumulativeTwistDeg: twistDeg * Math.max(0, pieceCount - 1),
        seamOffsetPerTwist: (tubeCirc * Math.abs(twistDeg)) / 360,
        centerlineLength: fullCL,
        outerLength: fullOut,
        innerLength: fullIn,
        halfEndCenterlineLength: halfCL,
        halfEndOuterLength: halfOut,
        halfEndInnerLength: halfIn,
        stockConsumedLength: stockConsumed,
        sawCuts: sawCutsForBend,
        internalWeldJoints: internalWelds,
        ellipseStepPct,
        chordDeviation,
      });

      pieTotalSawCuts += sawCutsForBend;
      pieTotalPiePieces += pieceCount;
      pieTotalPieStockLength += stockConsumed;
      cursor = pieCursor;
      totalArcLength += polyTotalCL;
      totalGain += bendGain;
      continue;
    }

    const arcLength = angle * DEG2RAD * localClr;
    const tangentLength = localClr * Math.tan(angle * 0.5 * DEG2RAD);
    const bendGain = 2 * tangentLength - arcLength;

    const baseSpringback = computeBaseSpringbackDeg(angle, localClr, D, input.materialId);
    const springbackDeg =
      fabMethod === 'preformed-weld'
        ? 0
        : Math.min(25, Math.max(0, baseSpringbackOffsetDeg + baseSpringback * springbackScale));

    const sobPosition = cursor;
    const eobPosition = cursor + arcLength;
    const dieMarkPosition = Math.max(0, sobPosition + dieStartOffset);
    const sobStationIdx = sweepStations.length - 1;

    bends.push({
      index: i,
      bendAngleDeg: angle,
      rotationDeg: seg.rotationDeg,
      clr: localClr,
      arcLength,
      tangentLength,
      bendGain,
      sobPosition,
      eobPosition,
      dieMarkPosition,
      springbackDeg,
      overbendAngleDeg: angle + springbackDeg,
    });

    const center = {
      x: pos.x + Nvec.x * localClr,
      y: pos.y + Nvec.y * localClr,
      z: pos.z + Nvec.z * localClr,
    };
    const steps = Math.max(10, Math.round(angle / 5));
    const angleRad = angle * DEG2RAD;
    for (let s = 1; s <= steps; s++) {
      const a = (angleRad * s) / steps;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const p = {
        x: center.x - Nvec.x * localClr * ca + Tvec.x * localClr * sa,
        y: center.y - Nvec.y * localClr * ca + Tvec.y * localClr * sa,
        z: center.z - Nvec.z * localClr * ca + Tvec.z * localClr * sa,
      };
      centerline3D.push(p);

      const tStep = normalizeVec3({
        x: Tvec.x * ca + Nvec.x * sa,
        y: Tvec.y * ca + Nvec.y * sa,
        z: Tvec.z * ca + Nvec.z * sa,
      });
      const secUStep = normalizeVec3(rotateAroundAxis(secU, Bvec, a));
      const secVStep = normalizeVec3(rotateAroundAxis(secV, Bvec, a));

      sweepStations.push({
        pos: p,
        tangent: tStep,
        secU: secUStep,
        secV: secVStep,
        isBend: true,
        bendIndex: i,
        arcDist: sobPosition + (arcLength * s) / steps,
      });
    }

    const eobStationIdx = sweepStations.length - 1;
    bendRanges.push({
      bendIndex: i,
      sobArcDist: sobPosition,
      eobArcDist: eobPosition,
      sobStationIdx,
      eobStationIdx,
      straightBefore: straight,
      angleDeg: angle,
      clr: localClr,
      rotationDeg: seg.rotationDeg,
    });

    pos = { ...centerline3D[centerline3D.length - 1] };
    const newT = normalizeVec3({
      x: Tvec.x * Math.cos(angleRad) + Nvec.x * Math.sin(angleRad),
      y: Tvec.y * Math.cos(angleRad) + Nvec.y * Math.sin(angleRad),
      z: Tvec.z * Math.cos(angleRad) + Nvec.z * Math.sin(angleRad),
    });
    const newN = normalizeVec3({
      x: Nvec.x * Math.cos(angleRad) - Tvec.x * Math.sin(angleRad),
      y: Nvec.y * Math.cos(angleRad) - Tvec.y * Math.sin(angleRad),
      z: Nvec.z * Math.cos(angleRad) - Tvec.z * Math.sin(angleRad),
    });
    secU = normalizeVec3(rotateAroundAxis(secU, Bvec, angleRad));
    secV = normalizeVec3(rotateAroundAxis(secV, Bvec, angleRad));
    Tvec = newT;
    Nvec = newN;

    cursor += arcLength;
    totalArcLength += arcLength;
    totalGain += bendGain;
  }

  const trailing = Math.max(0, input.trailingStraight);
  if (fabMethod === 'pie-cut' && trailing > 1e-4 && input.bends.length > 0) {
    const exitSt = sweepStations[sweepStations.length - 1];
    if (exitSt) {
      pieWeldSeamStations.push(exitSt);
      const lastPhi = (pieBendPlans[pieBendPlans.length - 1]?.sawMiterAngleDeg ?? 0) * DEG2RAD;
      pieTotalWeldLength +=
        tubeCirc / (pieCfg.cutStyle === 'lobster-back' ? 1 : Math.max(0.5, Math.cos(lastPhi)));
    }
    const cutTrailing = Math.max(0, trailing - pieWeldGap);
    pieTotalStraightSpoolLength += cutTrailing;
    pieAssemblyPieces.push({
      seqNo: pieAssemblyPieces.length + 1,
      pieceId: `S${input.bends.length + 1}`,
      kind: 'straight',
      startCutAngleDeg: 0,
      endCutAngleDeg: 0,
      outerLength: cutTrailing,
      centerlineLength: cutTrailing,
      innerLength: cutTrailing,
      assemblyRotationDeg: 0,
      cumulativeClockingDeg,
      circumferentialOffset: 0,
      note: 'Trailing straight spool (square cuts)',
    });
  }
  pushStraightSubdivisions(trailing);

  let preformedPlan: PreformedWeldPlan | undefined;
  if (fabMethod === 'preformed-weld') {
    preformedPlan = buildPreformedWeldPlan({
      D,
      preformedCfg,
      bendRanges,
      trailingStraight: trailing,
      sweepStations,
      warnings,
    });
  }

  let pieCutPlan: PieCutPlan | undefined;
  if (fabMethod === 'pie-cut') {
    const straightSpoolCount = pieAssemblyPieces.filter((p) => p.kind === 'straight').length;
    const totalSawCuts = pieTotalSawCuts + straightSpoolCount;
    const totalRawTubeLength =
      pieTotalPieStockLength + pieTotalStraightSpoolLength + straightSpoolCount * pieSawKerf;
    pieCutPlan = {
      cutStyle: pieCfg.cutStyle,
      sizingMode: pieCfg.sizingMode,
      pieClr,
      sawKerf: pieSawKerf,
      weldGap: pieWeldGap,
      totalPiePieces: pieTotalPiePieces,
      totalSawCuts,
      totalWeldJoints: pieWeldSeamStations.length,
      totalWeldLength: pieTotalWeldLength,
      totalPieStockLength: pieTotalPieStockLength,
      totalStraightSpoolLength: pieTotalStraightSpoolLength,
      totalRawTubeLength,
      bends: pieBendPlans,
      assemblyPieces: pieAssemblyPieces,
      weldSeamStations: pieWeldSeamStations,
    };
  }

  let fixedStockResult: FixedStockFitResult | undefined;
  if (fabMethod === 'rotary-draw' && input.fixedStock?.enabled && bends.length > 0) {
    const stockLen = Math.max(unit === 'in' ? 0.5 : 10, input.fixedStock.stockLength);
    const firstSob = bends[0].sobPosition;
    const lastEob = bends[bends.length - 1].eobPosition;
    const coreSpan = Math.max(0, lastEob - firstSob);
    const remaining = stockLen - coreSpan;
    const fitsStock = remaining >= -1e-4;
    const shortfall = fitsStock ? 0 : -remaining;

    let leftLeg = 0;
    let rightLeg = 0;
    if (input.fixedStock.mode === 'anchor-left') {
      leftLeg = Math.max(0, input.fixedStock.leftLegTarget);
      rightLeg = Math.max(0, stockLen - coreSpan - leftLeg);
    } else {
      leftLeg = Math.max(0, remaining * 0.5);
      rightLeg = Math.max(0, remaining * 0.5);
    }

    const shift = leftLeg - firstSob;
    const marks: FixedStockBendMark[] = bends.map((b) => {
      const sobFromLeft = b.sobPosition + shift;
      const eobFromLeft = b.eobPosition + shift;
      return {
        index: b.index,
        bendAngleDeg: b.bendAngleDeg,
        rotationDeg: b.rotationDeg,
        sobFromLeft,
        eobFromLeft,
        sobFromRight: stockLen - eobFromLeft,
        eobFromRight: stockLen - sobFromLeft,
        dieMarkFromLeft: Math.max(0, sobFromLeft + dieStartOffset),
      };
    });

    const leftClampOk = minClampStraight <= 0 || leftLeg >= minClampStraight - 1e-4;
    const rightClampOk = minClampStraight <= 0 || rightLeg >= minClampStraight - 1e-4;

    if (!fitsStock) {
      warnings.push(
        `Fixed stock (${stockLen.toFixed(2)} ${unit}) is ${shortfall.toFixed(2)} ${unit} shorter than required bend arc + intermediate straights (${coreSpan.toFixed(2)} ${unit}).`
      );
    } else if (!leftClampOk || !rightClampOk) {
      warnings.push(
        `Fixed-stock end leg (${Math.min(leftLeg, rightLeg).toFixed(2)} ${unit}) is shorter than die clamp grip (${minClampStraight.toFixed(2)} ${unit}).`
      );
    }

    fixedStockResult = {
      stockLength: stockLen,
      coreSpan,
      leftLeg,
      rightLeg,
      fitsStock,
      shortfall,
      leftClampOk,
      rightClampOk,
      marks,
    };
  }

  return {
    fabMethod,
    totalCutLength: cursor,
    totalArcLength,
    totalGain,
    dOverTRatio,
    clrOverDRatio,
    outerWallThinningPct,
    minOuterWallThickness,
    innerWallThickeningPct,
    maxInnerWallThickness,
    outerFiberElongationPct,
    neutralAxisShift,
    estimatedOvalizationPct,
    mandrelRecommendation,
    wrinkleRisk,
    bends,
    centerline3D,
    sweepStations,
    preformedPlan,
    pieCutPlan,
    fixedStockResult,
    warnings,
  };
}

function sampleStationAtArcDist(
  stations: TubeSweepStation[],
  targetDist: number
): TubeSweepStation | null {
  if (stations.length === 0) return null;
  if (targetDist <= stations[0].arcDist) return stations[0];
  for (let i = 1; i < stations.length; i++) {
    if (stations[i].arcDist >= targetDist) {
      const a = stations[i - 1];
      const b = stations[i];
      const span = b.arcDist - a.arcDist;
      const f = span > 1e-6 ? (targetDist - a.arcDist) / span : 0;
      return {
        pos: {
          x: a.pos.x + (b.pos.x - a.pos.x) * f,
          y: a.pos.y + (b.pos.y - a.pos.y) * f,
          z: a.pos.z + (b.pos.z - a.pos.z) * f,
        },
        tangent: normalizeVec3({
          x: a.tangent.x + (b.tangent.x - a.tangent.x) * f,
          y: a.tangent.y + (b.tangent.y - a.tangent.y) * f,
          z: a.tangent.z + (b.tangent.z - a.tangent.z) * f,
        }),
        secU: normalizeVec3({
          x: a.secU.x + (b.secU.x - a.secU.x) * f,
          y: a.secU.y + (b.secU.y - a.secU.y) * f,
          z: a.secU.z + (b.secU.z - a.secU.z) * f,
        }),
        secV: normalizeVec3({
          x: a.secV.x + (b.secV.x - a.secV.x) * f,
          y: a.secV.y + (b.secV.y - a.secV.y) * f,
          z: a.secV.z + (b.secV.z - a.secV.z) * f,
        }),
        isBend: b.isBend,
        bendIndex: b.bendIndex,
        arcDist: targetDist,
      };
    }
  }
  return stations[stations.length - 1];
}

function buildPreformedWeldPlan(params: {
  D: number;
  preformedCfg: PreformedBendConfig;
  bendRanges: Array<{
    bendIndex: number;
    sobArcDist: number;
    eobArcDist: number;
    sobStationIdx: number;
    eobStationIdx: number;
    straightBefore: number;
    angleDeg: number;
    clr: number;
    rotationDeg: number;
  }>;
  trailingStraight: number;
  sweepStations: TubeSweepStation[];
  warnings: string[];
}): PreformedWeldPlan {
  const { D, preformedCfg, bendRanges, trailingStraight, sweepStations, warnings } =
    params;

  const stockAngleDeg = Math.min(360, Math.max(15, preformedCfg.stockAngleDeg));
  const stockClr = Math.max(D * 0.55, preformedCfg.stockClr);
  const stockLegLength = Math.max(0, preformedCfg.stockLegLength);
  const sawKerf = Math.max(0, preformedCfg.sawKerf);
  const weldGap = Math.max(0, preformedCfg.weldGap);

  const presetMeta = PREFORMED_BEND_PRESETS.find((p) => p.id === preformedCfg.presetId);
  const stockLabel =
    presetMeta?.label ??
    `Custom ${stockAngleDeg}° Pre-Formed (${(stockClr / D).toFixed(2)}×D)`;

  const weldSeamStations: TubeSweepStation[] = [];

  // Split any bend exceeding stockAngleDeg into spliceable sub-segments
  interface SubSegment {
    bendIndex: number;
    subIndex: number;
    totalSubsForBend: number;
    angleDeg: number;
    rotationDeg: number;
    clr: number;
    sobArcDist: number;
  }

  const subSegments: SubSegment[] = [];
  for (const br of bendRanges) {
    if (br.angleDeg <= stockAngleDeg + 1e-4) {
      subSegments.push({
        bendIndex: br.bendIndex,
        subIndex: 1,
        totalSubsForBend: 1,
        angleDeg: br.angleDeg,
        rotationDeg: br.rotationDeg,
        clr: br.clr,
        sobArcDist: br.sobArcDist,
      });
    } else {
      const pieces = Math.ceil(br.angleDeg / stockAngleDeg);
      warnings.push(
        `Bend B${br.bendIndex + 1} (${br.angleDeg.toFixed(0)}°) exceeds stock sweep (${stockAngleDeg}°); split into ${pieces} spliced elbow sections (+${pieces - 1} weld).`
      );
      let remaining = br.angleDeg;
      let subCursor = br.sobArcDist;
      for (let p = 1; p <= pieces; p++) {
        const subAngle = Math.min(stockAngleDeg, remaining);
        subSegments.push({
          bendIndex: br.bendIndex,
          subIndex: p,
          totalSubsForBend: pieces,
          angleDeg: subAngle,
          rotationDeg: p === 1 ? br.rotationDeg : 0,
          clr: br.clr,
          sobArcDist: subCursor,
        });
        if (p > 1) {
          const spliceSt = sampleStationAtArcDist(sweepStations, subCursor);
          if (spliceSt) weldSeamStations.push(spliceSt);
        }
        subCursor += subAngle * DEG2RAD * br.clr;
        remaining -= subAngle;
      }
    }
  }

  // First-Fit Decreasing angular nesting onto commercial stock units
  interface OpenUnit {
    unitIndex: number;
    cursorDeg: number;
    usedAngleDeg: number;
    kerfAngleDeg: number;
    cuts: Array<{
      seg: SubSegment;
      startDeg: number;
      endDeg: number;
      kerfDeg: number;
    }>;
  }

  const sortedForPack = [...subSegments].sort((a, b) => b.angleDeg - a.angleDeg);
  const openUnits: OpenUnit[] = [];

  for (const seg of sortedForPack) {
    const kerfDeg = (sawKerf / seg.clr) * RAD2DEG;
    let placed = false;

    for (const unitItem of openUnits) {
      const neededDeg =
        unitItem.cuts.length === 0 ? seg.angleDeg : seg.angleDeg + kerfDeg;
      if (unitItem.cursorDeg + neededDeg <= stockAngleDeg + 1e-4) {
        const startDeg =
          unitItem.cuts.length === 0 ? 0 : unitItem.cursorDeg + kerfDeg;
        const endDeg = startDeg + seg.angleDeg;
        unitItem.cuts.push({
          seg,
          startDeg,
          endDeg,
          kerfDeg: unitItem.cuts.length === 0 ? 0 : kerfDeg,
        });
        unitItem.cursorDeg = endDeg;
        unitItem.usedAngleDeg += seg.angleDeg;
        unitItem.kerfAngleDeg += unitItem.cuts.length === 1 ? 0 : kerfDeg;
        placed = true;
        break;
      }
    }

    if (!placed) {
      const unitIndex = openUnits.length + 1;
      openUnits.push({
        unitIndex,
        cursorDeg: seg.angleDeg,
        usedAngleDeg: seg.angleDeg,
        kerfAngleDeg: 0,
        cuts: [
          {
            seg,
            startDeg: 0,
            endDeg: seg.angleDeg,
            kerfDeg: 0,
          },
        ],
      });
    }
  }

  // Count saw cuts per unit & build bendCuts in route order
  let totalSawCuts = 0;
  const stockUnits: PreformedStockUnit[] = openUnits.map((u) => {
    const isDonut = stockAngleDeg >= 359.5;
    let unitCuts = 0;
    if (isDonut) {
      const remainingAfterAll = stockAngleDeg - u.cursorDeg;
      const kerfRef = u.cuts[0] ? (sawKerf / u.cuts[0].seg.clr) * RAD2DEG : 0;
      // Closing cut is shared if remaining < kerf
      unitCuts = remainingAfterAll <= kerfRef + 0.05 ? u.cuts.length : u.cuts.length + 1;
    } else {
      const hasTrailingExcess = u.cursorDeg < stockAngleDeg - 0.05;
      unitCuts = (u.cuts.length - 1) + (hasTrailingExcess ? 1 : 0);
    }
    totalSawCuts += unitCuts;

    return {
      unitIndex: u.unitIndex,
      stockAngleDeg,
      usedAngleDeg: u.usedAngleDeg,
      kerfAngleDeg: u.kerfAngleDeg,
      remainingAngleDeg: Math.max(0, stockAngleDeg - u.cursorDeg),
      cuts: u.cuts.map((c) => ({
        bendIndex: c.seg.bendIndex,
        subIndex: c.seg.subIndex,
        angleDeg: c.seg.angleDeg,
      })),
    };
  });

  // Lookup map from (bendIndex, subIndex) -> placement
  const placementMap = new Map<
    string,
    { unitIndex: number; startDeg: number; endDeg: number }
  >();
  for (const u of openUnits) {
    for (const c of u.cuts) {
      placementMap.set(`${c.seg.bendIndex}:${c.seg.subIndex}`, {
        unitIndex: u.unitIndex,
        startDeg: c.startDeg,
        endDeg: c.endDeg,
      });
    }
  }

  const bendCuts: PreformedBendCut[] = subSegments.map((seg) => {
    const placement = placementMap.get(`${seg.bendIndex}:${seg.subIndex}`) ?? {
      unitIndex: 1,
      startDeg: 0,
      endDeg: seg.angleDeg,
    };
    const rOut = seg.clr + D * 0.5;
    const rIn = Math.max(D * 0.01, seg.clr - D * 0.5);
    const centerlineArc = seg.clr * seg.angleDeg * DEG2RAD;
    const extradosArc = rOut * seg.angleDeg * DEG2RAD;
    const intradosArc = rIn * seg.angleDeg * DEG2RAD;
    const chordLength = 2 * seg.clr * Math.sin(seg.angleDeg * 0.5 * DEG2RAD);
    const extradosChord = 2 * rOut * Math.sin(seg.angleDeg * 0.5 * DEG2RAD);

    const needsStartCut = placement.startDeg > 0.05 || stockAngleDeg >= 359.5;
    const needsEndCut = placement.endDeg < stockAngleDeg - 0.05 || stockAngleDeg >= 359.5;
    const cutsRequired = (needsStartCut ? 1 : 0) + (needsEndCut ? 1 : 0);

    return {
      bendIndex: seg.bendIndex,
      subIndex: seg.subIndex,
      bendAngleDeg: seg.angleDeg,
      rotationDeg: seg.rotationDeg,
      clr: seg.clr,
      centerlineArc,
      extradosArc,
      intradosArc,
      chordLength,
      extradosChord,
      stockUnitIndex: placement.unitIndex,
      stockStartDeg: placement.startDeg,
      stockEndDeg: placement.endDeg,
      extradosStartMark: rOut * placement.startDeg * DEG2RAD,
      extradosEndMark: rOut * placement.endDeg * DEG2RAD,
      intradosStartMark: rIn * placement.startDeg * DEG2RAD,
      intradosEndMark: rIn * placement.endDeg * DEG2RAD,
      cutsRequired,
    };
  });

  // Check whether each bend starts/ends on an uncut commercial leg
  const bendHasLeadingLeg = (bendIndex: number) => {
    if (stockLegLength <= 0 || stockAngleDeg >= 359.5) return false;
    const p = placementMap.get(`${bendIndex}:1`);
    return Boolean(p && p.startDeg < 0.05);
  };
  const bendHasTrailingLeg = (bendIndex: number) => {
    if (stockLegLength <= 0 || stockAngleDeg >= 359.5) return false;
    const lastSub = subSegments
      .filter((s) => s.bendIndex === bendIndex)
      .reduce((max, s) => Math.max(max, s.subIndex), 1);
    const p = placementMap.get(`${bendIndex}:${lastSub}`);
    return Boolean(p && Math.abs(p.endDeg - stockAngleDeg) < 0.05);
  };

  const straightCuts: PreformedStraightCut[] = [];
  let totalStraightCutLength = 0;

  // Leading straight before B1
  if (bendRanges.length > 0 && bendRanges[0].straightBefore > 0) {
    const len = bendRanges[0].straightBefore;
    const leg = bendHasLeadingLeg(0) ? stockLegLength : 0;
    if (leg >= len) {
      straightCuts.push({
        id: 'S1',
        label: 'S1 (Leading -> B1)',
        designLength: len,
        cutLength: 0,
        weldEnds: 0,
        sourceNote: 'Uses integral B1 stock leg (trim leg)',
      });
    } else {
      const rem = len - leg;
      const cutLen = Math.max(0, rem - weldGap);
      totalStraightCutLength += cutLen;
      straightCuts.push({
        id: 'S1',
        label: 'S1 (Leading -> B1)',
        designLength: len,
        cutLength: cutLen,
        weldEnds: 1,
        sourceNote:
          leg > 0
            ? `Splices onto B1 integral leg (${leg.toFixed(1)} covered)`
            : 'Butt-welds to B1 start',
      });
      const seamSt = sampleStationAtArcDist(
        sweepStations,
        bendRanges[0].sobArcDist - leg
      );
      if (seamSt) weldSeamStations.push(seamSt);
    }
  }

  // Intermediate straights between B_i and B_{i+1}
  for (let i = 0; i < bendRanges.length - 1; i++) {
    const nextRange = bendRanges[i + 1];
    const len = nextRange.straightBefore;
    const prevEndDist = bendRanges[i].eobArcDist;
    const nextStartDist = nextRange.sobArcDist;

    if (len <= 1e-4) {
      // Direct elbow-to-elbow butt weld
      const seamSt = sampleStationAtArcDist(sweepStations, prevEndDist);
      if (seamSt) weldSeamStations.push(seamSt);
      continue;
    }

    const legA = bendHasTrailingLeg(i) ? stockLegLength : 0;
    const legB = bendHasLeadingLeg(i + 1) ? stockLegLength : 0;

    if (legA + legB >= len) {
      // Integral legs cover the gap: 1 weld between them (or at the non-leg bend)
      const weldDist =
        legA > 0 ? Math.min(prevEndDist + legA, nextStartDist) : nextStartDist;
      const seamSt = sampleStationAtArcDist(sweepStations, weldDist);
      if (seamSt) weldSeamStations.push(seamSt);
      straightCuts.push({
        id: `S${i + 2}`,
        label: `S${i + 2} (B${i + 1} -> B${i + 2})`,
        designLength: len,
        cutLength: 0,
        weldEnds: 0,
        sourceNote: 'Covered by integral bend leg(s) (1 direct weld)',
      });
    } else {
      const spoolDesign = len - legA - legB;
      const cutLen = Math.max(0, spoolDesign - 2 * weldGap);
      totalStraightCutLength += cutLen;
      straightCuts.push({
        id: `S${i + 2}`,
        label: `S${i + 2} (B${i + 1} -> B${i + 2})`,
        designLength: len,
        cutLength: cutLen,
        weldEnds: 2,
        sourceNote: `Butt-welds between B${i + 1} & B${i + 2}`,
      });
      const seamA = sampleStationAtArcDist(sweepStations, prevEndDist + legA);
      const seamB = sampleStationAtArcDist(sweepStations, nextStartDist - legB);
      if (seamA) weldSeamStations.push(seamA);
      if (seamB) weldSeamStations.push(seamB);
    }
  }

  // Trailing straight after last bend
  if (bendRanges.length > 0 && trailingStraight > 0) {
    const lastIdx = bendRanges.length - 1;
    const lastRange = bendRanges[lastIdx];
    const leg = bendHasTrailingLeg(lastIdx) ? stockLegLength : 0;
    const idxLabel = `S${bendRanges.length + 1}`;
    if (leg >= trailingStraight) {
      straightCuts.push({
        id: idxLabel,
        label: `${idxLabel} (B${lastIdx + 1} -> End)`,
        designLength: trailingStraight,
        cutLength: 0,
        weldEnds: 0,
        sourceNote: `Uses integral B${lastIdx + 1} stock leg (trim leg)`,
      });
    } else {
      const rem = trailingStraight - leg;
      const cutLen = Math.max(0, rem - weldGap);
      totalStraightCutLength += cutLen;
      straightCuts.push({
        id: idxLabel,
        label: `${idxLabel} (B${lastIdx + 1} -> End)`,
        designLength: trailingStraight,
        cutLength: cutLen,
        weldEnds: 1,
        sourceNote:
          leg > 0
            ? `Splices onto B${lastIdx + 1} integral leg (${leg.toFixed(1)} covered)`
            : `Butt-welds to B${lastIdx + 1} exit`,
      });
      const seamSt = sampleStationAtArcDist(sweepStations, lastRange.eobArcDist + leg);
      if (seamSt) weldSeamStations.push(seamSt);
    }
  }

  const totalBendArcLength = bendCuts.reduce((acc, c) => acc + c.centerlineArc, 0);
  const totalStockSweep = stockUnits.length * stockAngleDeg;
  const totalUsedSweep = stockUnits.reduce((acc, u) => acc + u.usedAngleDeg, 0);
  const wastePct =
    totalStockSweep > 0
      ? Math.max(0, ((totalStockSweep - totalUsedSweep) / totalStockSweep) * 100)
      : 0;

  return {
    stockLabel,
    stockAngleDeg,
    stockClr,
    stockLegLength,
    sawKerf,
    weldGap,
    stockUnitsNeeded: stockUnits.length,
    stockUnits,
    bendCuts,
    straightCuts,
    totalStraightCutLength,
    totalBendArcLength,
    totalWeldJoints: weldSeamStations.length,
    totalSawCuts,
    wastePct,
    weldSeamStations,
  };
}
