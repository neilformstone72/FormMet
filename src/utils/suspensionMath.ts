import {
  SuspensionAnalysisInput,
  SuspensionAnalysisResult,
  SuspensionTravelPoint,
} from '../types/engineering';

export interface SuspensionPresetItem {
  id: string;
  label: string;
  subtitle: string;
  input: SuspensionAnalysisInput;
}

export function createDefaultSuspensionInput(): SuspensionAnalysisInput {
  return {
    presetName: 'Escort Mk1/Mk2 Gr.4 (4-Link + Watts)',
    wheelbaseMm: 2408,
    cgHeightMm: 455,
    vehicleMassKg: 940,
    frontWeightPct: 53,
    tireRadiusMm: 295,
    driveType: 'rwd',
    accelG: 0.78,
    brakeDecelG: 1.15,
    frontBrakeBiasPct: 68,
    frontArch: 'macpherson-strut',
    frontLcaLengthMm: 315,
    frontLcaInnerZMm: 182,
    frontLcaOuterZMm: 170,
    frontUpperMountYOffsetMm: 132,
    frontUpperMountZMm: 710,
    frontUcaLengthMm: 235,
    frontRackInnerZMm: 196,
    frontRackInnerYOffsetMm: 318,
    frontTieRodOuterZMm: 184,
    frontTieRodLengthMm: 0,
    frontSteeringArmMm: 122,
    frontAntiDiveAngleDeg: 5.5,
    frontWheelRateNmm: 42,
    rearArch: '4-link-coilover',
    rearLateralLocate: 'watts-linkage',
    rearPanhardLengthMm: 940,
    rearUpperLinkLengthMm: 485,
    rearUpperAxleZMm: 365,
    rearUpperChassisZMm: 360,
    rearLowerLinkLengthMm: 485,
    rearLowerAxleZMm: 185,
    rearLowerChassisZMm: 195,
    rearWheelRateNmm: 32,
    bumpTravelMm: 65,
    droopTravelMm: 65,
    testTravelMm: 40,
    damperStrokeMm: 150,
    motionRatio: 0.88,
    coilFreeLengthMm: 254,
    coilSolidLengthMm: 96,
    springPreloadMm: 18,
    jointMaxAngleDeg: 22,
  };
}

export const SUSPENSION_PRESETS: SuspensionPresetItem[] = [
  {
    id: 'escort-4link',
    label: 'Escort Gr.4 (4-Link + Watts)',
    subtitle: 'MacPherson Front · Equal 4-Link Coilover',
    input: createDefaultSuspensionInput(),
  },
  {
    id: 'escort-slipper',
    label: 'Escort Rally (Slipper Leaf)',
    subtitle: 'Forest Rally Slipper Spring · Panhard Rod',
    input: {
      ...createDefaultSuspensionInput(),
      presetName: 'Escort Rally (Slipper Leaf)',
      cgHeightMm: 485,
      frontWheelRateNmm: 34,
      rearArch: 'slipper-leaf',
      rearLateralLocate: 'panhard-rod',
      rearPanhardLengthMm: 920,
      rearUpperLinkLengthMm: 460,
      rearUpperAxleZMm: 255,
      rearUpperChassisZMm: 278,
      rearLowerLinkLengthMm: 460,
      rearLowerAxleZMm: 225,
      rearLowerChassisZMm: 255,
      rearWheelRateNmm: 28,
      bumpTravelMm: 85,
      droopTravelMm: 90,
      testTravelMm: 50,
      damperStrokeMm: 195,
      motionRatio: 0.92,
      coilFreeLengthMm: 305,
      coilSolidLengthMm: 105,
    },
  },
  {
    id: 'escort-leaf-stock',
    label: 'Standard Escort (Multi-Leaf)',
    subtitle: 'Soft Road Leaf · Demonstrating Axle Tramp',
    input: {
      ...createDefaultSuspensionInput(),
      presetName: 'Standard Escort (Multi-Leaf)',
      cgHeightMm: 510,
      accelG: 0.65,
      frontLcaInnerZMm: 195,
      frontRackInnerZMm: 228, // Slightly high rack showing realistic bump steer!
      frontWheelRateNmm: 24,
      rearArch: 'leaf-spring',
      rearLateralLocate: 'leaf-shackle',
      rearUpperLinkLengthMm: 540,
      rearUpperAxleZMm: 245,
      rearUpperChassisZMm: 270,
      rearLowerLinkLengthMm: 540,
      rearLowerAxleZMm: 230,
      rearLowerChassisZMm: 262,
      rearWheelRateNmm: 21,
      bumpTravelMm: 75,
      droopTravelMm: 75,
      testTravelMm: 50,
      damperStrokeMm: 165,
    },
  },
  {
    id: 'locost-wishbone',
    label: 'Locost / Clubman (Double Wishbone)',
    subtitle: '650 kg Spaceframe · Zero-Bump-Steer Track',
    input: {
      ...createDefaultSuspensionInput(),
      presetName: 'Locost / Clubman (Double Wishbone)',
      wheelbaseMm: 2310,
      cgHeightMm: 345,
      vehicleMassKg: 650,
      frontWeightPct: 49,
      tireRadiusMm: 275,
      accelG: 0.92,
      brakeDecelG: 1.35,
      frontBrakeBiasPct: 70,
      frontArch: 'double-wishbone',
      frontLcaLengthMm: 360,
      frontLcaInnerZMm: 165,
      frontLcaOuterZMm: 158,
      frontUpperMountYOffsetMm: 265,
      frontUpperMountZMm: 345,
      frontUcaLengthMm: 248,
      frontRackInnerZMm: 178,
      frontRackInnerYOffsetMm: 292,
      frontTieRodOuterZMm: 174,
      frontTieRodLengthMm: 0,
      frontSteeringArmMm: 112,
      frontAntiDiveAngleDeg: 7.0,
      frontWheelRateNmm: 48,
      rearArch: 'irs-wishbone',
      rearLateralLocate: 'wishbone-irs',
      rearUpperLinkLengthMm: 360,
      rearUpperAxleZMm: 325,
      rearUpperChassisZMm: 315,
      rearLowerLinkLengthMm: 410,
      rearLowerAxleZMm: 165,
      rearLowerChassisZMm: 178,
      rearWheelRateNmm: 42,
      bumpTravelMm: 55,
      droopTravelMm: 55,
      testTravelMm: 35,
      damperStrokeMm: 110,
      motionRatio: 0.76,
      coilFreeLengthMm: 205,
      coilSolidLengthMm: 82,
      springPreloadMm: 10,
    },
  },
  {
    id: 'drag-converging-4link',
    label: 'High-Grip RWD (Converging 4-Link)',
    subtitle: 'High Anti-Squat Launch · Short Upper Bar',
    input: {
      ...createDefaultSuspensionInput(),
      presetName: 'High-Grip RWD (Converging 4-Link)',
      wheelbaseMm: 2540,
      cgHeightMm: 470,
      vehicleMassKg: 1120,
      frontWeightPct: 54,
      tireRadiusMm: 320,
      accelG: 1.15,
      brakeDecelG: 1.1,
      rearArch: '4-link-coilover',
      rearLateralLocate: 'panhard-rod',
      rearPanhardLengthMm: 980,
      rearUpperLinkLengthMm: 360,
      rearUpperAxleZMm: 385,
      rearUpperChassisZMm: 320,
      rearLowerLinkLengthMm: 520,
      rearLowerAxleZMm: 175,
      rearLowerChassisZMm: 210,
      rearWheelRateNmm: 36,
      bumpTravelMm: 60,
      droopTravelMm: 70,
      testTravelMm: 45,
      damperStrokeMm: 155,
      motionRatio: 0.9,
      coilFreeLengthMm: 254,
      coilSolidLengthMm: 96,
    },
  },
];

function intersectLines2D(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
  x4: number,
  y4: number
): { x: number; y: number } | null {
  const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  if (Math.abs(denom) < 1e-6) return null;
  const px =
    ((x1 * y2 - y1 * x2) * (x3 - x4) - (x1 - x2) * (x3 * y4 - y3 * x4)) / denom;
  const py =
    ((x1 * y2 - y1 * x2) * (y3 - y4) - (y1 - y2) * (x3 * y4 - y3 * x4)) / denom;
  return { x: px, y: py };
}

function solveCircleIntersection2D(
  cx1: number,
  cy1: number,
  r1: number,
  cx2: number,
  cy2: number,
  r2: number,
  preferUpperY: boolean
): { x: number; y: number } | null {
  const dx = cx2 - cx1;
  const dy = cy2 - cy1;
  const d = Math.hypot(dx, dy);
  if (d > r1 + r2 || d < Math.abs(r1 - r2) || d < 1e-6) return null;
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const hSq = Math.max(0, r1 * r1 - a * a);
  const h = Math.sqrt(hSq);
  const mx = cx1 + (a * dx) / d;
  const my = cy1 + (a * dy) / d;
  const p1 = { x: mx + (h * dy) / d, y: my - (h * dx) / d };
  const p2 = { x: mx - (h * dy) / d, y: my + (h * dx) / d };
  if (preferUpperY) {
    return p1.y >= p2.y ? p1 : p2;
  }
  return p1.y <= p2.y ? p1 : p2;
}

export function calculateSuspensionAnalysis(
  input: SuspensionAnalysisInput
): SuspensionAnalysisResult {
  const wheelbase = Math.max(1500, input.wheelbaseMm);
  const cgH = Math.max(200, input.cgHeightMm);
  const mass = Math.max(300, input.vehicleMassKg);
  const tireR = Math.max(180, input.tireRadiusMm);
  const motionRatio = Math.max(0.45, Math.min(1.05, input.motionRatio));

  // --- FRONT KINEMATICS SETUP ---
  const lcaLen = Math.max(180, input.frontLcaLengthMm);
  const lcaDz0 = input.frontLcaOuterZMm - input.frontLcaInnerZMm;
  const lcaSpan0 = Math.sqrt(Math.max(400, lcaLen * lcaLen - lcaDz0 * lcaDz0));
  const lcaInY = -lcaSpan0;
  const lcaInZ = input.frontLcaInnerZMm;
  const lcaOutY0 = 0;
  const lcaOutZ0 = input.frontLcaOuterZMm;

  const topY0 = -Math.max(40, input.frontUpperMountYOffsetMm);
  const topZ0 = Math.max(lcaOutZ0 + 120, input.frontUpperMountZMm);
  const kpHeight0 = Math.hypot(topY0 - lcaOutY0, topZ0 - lcaOutZ0);
  const staticKpAngleDeg =
    (Math.atan2(lcaOutY0 - topY0, topZ0 - lcaOutZ0) * 180) / Math.PI;

  // Double wishbone UCA pivot
  const ucaLen = Math.max(140, input.frontUcaLengthMm);
  const ucaInY = topY0 - ucaLen * 0.96;
  const ucaInZ = topZ0 + 8;

  // Tie-rod baseline
  const rackInY = -Math.max(120, input.frontRackInnerYOffsetMm);
  const rackInZ = input.frontRackInnerZMm;
  const tieFraction =
    (input.frontTieRodOuterZMm - lcaOutZ0) / Math.max(80, topZ0 - lcaOutZ0);
  const tieOutY0 = lcaOutY0 + tieFraction * (topY0 - lcaOutY0);
  const tieOutZ0 = input.frontTieRodOuterZMm;
  const autoTieLen = Math.hypot(tieOutY0 - rackInY, tieOutZ0 - rackInZ);
  const tieLen =
    input.frontTieRodLengthMm > 50 ? input.frontTieRodLengthMm : autoTieLen;

  // Ideal Rack Inner Z computed via instant-center projection along tie-rod plane
  const icFront =
    input.frontArch === 'macpherson-strut'
      ? intersectLines2D(
          lcaInY,
          lcaInZ,
          lcaOutY0,
          lcaOutZ0,
          topY0,
          topZ0,
          topY0 + (topZ0 - lcaOutZ0),
          topZ0 - (topY0 - lcaOutY0)
        )
      : intersectLines2D(
          lcaInY,
          lcaInZ,
          lcaOutY0,
          lcaOutZ0,
          ucaInY,
          ucaInZ,
          topY0,
          topZ0
        );

  const idealTieRodInnerZMm = icFront
    ? Number(
        (
          tieOutZ0 +
          ((tieOutZ0 - icFront.y) * (rackInY - tieOutY0)) /
            (Math.abs(tieOutY0 - icFront.x) < 10 ? 10 : tieOutY0 - icFront.x)
        ).toFixed(1)
      )
    : Number((lcaInZ + tieFraction * (topZ0 - lcaInZ)).toFixed(1));

  // Clamp idealTieRodInnerZMm safely near physical LCA/UCA envelope
  const boundedIdealRackZ = Math.max(
    lcaInZ - 45,
    Math.min(topZ0 - 40, idealTieRodInnerZMm)
  );
  const tieRodHeightErrorMm = Number((rackInZ - boundedIdealRackZ).toFixed(1));

  const staticFrontRollCenterZMm = icFront
    ? Number(
        (
          (0 - icFront.x === 0 ? 0 : (icFront.y * 0 - 0 * icFront.x) / (0 - icFront.x)) ||
          ((icFront.y * 740) / Math.max(100, Math.abs(icFront.x) + 740))
        ).toFixed(1)
      )
    : 45;

  // Compute exact Roll Center height using Tire Contact Patch (y=0, z=0) -> IC line intersecting Car Centerline (y = -720 mm)
  const halfTrackMm = 735;
  const computeRcAt = (
    bjY: number,
    bjZ: number,
    upperY: number,
    upperZ: number
  ): number => {
    const ic =
      input.frontArch === 'macpherson-strut'
        ? intersectLines2D(
            lcaInY,
            lcaInZ,
            bjY,
            bjZ,
            upperY,
            upperZ,
            upperY + (upperZ - bjZ),
            upperZ - (upperY - bjY)
          )
        : intersectLines2D(lcaInY, lcaInZ, bjY, bjZ, ucaInY, ucaInZ, upperY, upperZ);
    if (!ic) return bjZ * 0.35;
    if (Math.abs(ic.x - bjY) < 1e-3) return 0;
    const slope = (ic.y - 0) / (ic.x - bjY);
    return slope * (-halfTrackMm - bjY);
  };

  const trueStaticRcZ = Number(
    computeRcAt(lcaOutY0, lcaOutZ0, topY0, topZ0).toFixed(1)
  );

  // --- REAR KINEMATICS & ANTI-SQUAT ---
  const upperAxleZ = input.rearUpperAxleZMm;
  const upperChZ = input.rearUpperChassisZMm;
  const upperLen = Math.max(200, input.rearUpperLinkLengthMm);
  const upperChX0 = Math.sqrt(
    Math.max(1000, upperLen * upperLen - Math.pow(upperChZ - upperAxleZ, 2))
  );

  const lowerAxleZ = input.rearLowerAxleZMm;
  const lowerChZ = input.rearLowerChassisZMm;
  const lowerLen = Math.max(200, input.rearLowerLinkLengthMm);
  const lowerChX0 = Math.sqrt(
    Math.max(1000, lowerLen * lowerLen - Math.pow(lowerChZ - lowerAxleZ, 2))
  );

  let svicX: number | null = null;
  let svicZ: number | null = null;
  let antiSquatPct = 50;

  if (input.rearArch === 'leaf-spring' || input.rearArch === 'slipper-leaf') {
    // Leaf / Slipper spring force vector acts from rear axle centerline through front spring eye
    svicX = input.rearArch === 'slipper-leaf' ? 460 : 540;
    svicZ = lowerChZ;
    antiSquatPct = ((svicZ / svicX) * (wheelbase / cgH)) * 100;
  } else {
    const icRear = intersectLines2D(
      0,
      upperAxleZ,
      upperChX0,
      upperChZ,
      0,
      lowerAxleZ,
      lowerChX0,
      lowerChZ
    );
    if (icRear && icRear.x > 60) {
      svicX = Number(icRear.x.toFixed(0));
      svicZ = Number(icRear.y.toFixed(1));
      antiSquatPct = ((icRear.y / icRear.x) * (wheelbase / cgH)) * 100;
    } else if (!icRear) {
      // Truly parallel links: SVIC at infinity, slope equals link inclination
      const avgSlope = (lowerChZ - lowerAxleZ) / Math.max(100, lowerChX0);
      svicX = 9999;
      svicZ = Number((lowerAxleZ + avgSlope * 9999).toFixed(0));
      antiSquatPct = (avgSlope * (wheelbase / cgH)) * 100;
    } else {
      svicX = Number(icRear.x.toFixed(0));
      svicZ = Number(icRear.y.toFixed(1));
      antiSquatPct = ((icRear.y / Math.max(120, Math.abs(icRear.x))) * (wheelbase / cgH)) * 100;
    }
  }

  if (input.driveType === 'fwd') {
    antiSquatPct = 0; // FWD acceleration unloads driven axle; rear links don't react drive torque
  } else if (input.driveType === 'awd') {
    antiSquatPct *= 0.55;
  }
  antiSquatPct = Number(Math.max(-25, Math.min(185, antiSquatPct)).toFixed(1));

  const antiSquatBehaviorLabel: SuspensionAnalysisResult['antiSquatBehaviorLabel'] =
    antiSquatPct < 92
      ? 'Squats Under Power'
      : antiSquatPct <= 106
        ? 'Neutral (<5% Pitch)'
        : 'Anti-Squat Lift (Separates Tire)';

  // Longitudinal weight transfer & pitch calculations
  const longitudinalTransferKg = Number(
    ((mass * input.accelG * cgH) / wheelbase).toFixed(1)
  );
  const brakeTransferKg = Number(
    ((mass * input.brakeDecelG * cgH) / wheelbase).toFixed(1)
  );

  // Per-corner load transfer (N)
  const rearAccelTransferPerCornerN = (longitudinalTransferKg * 9.81) / 2;
  const rearWheelRate = Math.max(8, input.rearWheelRateNmm);
  const frontWheelRate = Math.max(8, input.frontWheelRateNmm);

  // Squat is negative deflection, rise is positive
  const rearAccelPitchMm = Number(
    ((-rearAccelTransferPerCornerN * (1 - antiSquatPct / 100)) / rearWheelRate).toFixed(1)
  );
  const frontAccelPitchMm = Number(
    ((rearAccelTransferPerCornerN / frontWheelRate) * 0.92).toFixed(1)
  );

  // Front Anti-Dive %
  const frontAntiDivePct = Number(
    Math.max(
      0,
      Math.min(
        95,
        Math.tan((input.frontAntiDiveAngleDeg * Math.PI) / 180) *
          (wheelbase / cgH) *
          (input.frontBrakeBiasPct / 100) *
          100
      )
    ).toFixed(1)
  );
  const frontBrakePerCornerN = (brakeTransferKg * 9.81) / 2;
  const frontBrakeDiveMm = Number(
    ((-frontBrakePerCornerN * (1 - frontAntiDivePct / 100)) / frontWheelRate).toFixed(1)
  );
  const rearBrakeLiftMm = Number(
    ((frontBrakePerCornerN / rearWheelRate) * 0.88).toFixed(1)
  );

  // --- SWEEP EVALUATION (-droop .. +bump) ---
  const evaluatePoint = (travelMm: number): SuspensionTravelPoint => {
    const bjZ = lcaOutZ0 + travelMm;
    const dz = bjZ - lcaInZ;
    const bjY =
      Math.abs(dz) >= lcaLen - 2
        ? lcaInY + 10
        : lcaInY + Math.sqrt(lcaLen * lcaLen - dz * dz);

    let upperY = topY0;
    let upperZ = topZ0;
    let bindConflict = false;

    if (input.frontArch === 'double-wishbone') {
      const ubj = solveCircleIntersection2D(
        bjY,
        bjZ,
        kpHeight0,
        ucaInY,
        ucaInZ,
        ucaLen,
        true
      );
      if (ubj) {
        upperY = ubj.x;
        upperZ = ubj.y;
      } else {
        bindConflict = true;
      }
    } else {
      // Strut rotates into fixed top mount
      upperY = topY0;
      upperZ = topZ0;
    }

    const kpAngleDeg =
      (Math.atan2(bjY - upperY, upperZ - bjZ) * 180) / Math.PI;
    const camberChangeDeg = Number((kpAngleDeg - staticKpAngleDeg).toFixed(2));

    // Steering arm point along upright
    const armY = bjY + tieFraction * (upperY - bjY);
    const armZ = bjZ + tieFraction * (upperZ - bjZ);
    const tieDz = armZ - rackInZ;
    let bumpSteerDeg = 0;
    if (Math.abs(tieDz) >= tieLen - 1) {
      bindConflict = true;
      bumpSteerDeg = tieDz > 0 ? -8 : 8;
    } else {
      const tieEndY = rackInY + Math.sqrt(tieLen * tieLen - tieDz * tieDz);
      const latErr = tieEndY - armY;
      bumpSteerDeg = Number(
        ((Math.atan2(latErr, Math.max(60, input.frontSteeringArmMm)) * 180) / Math.PI).toFixed(3)
      );
    }
    const bumpSteerMmPerM = Number((Math.tan((bumpSteerDeg * Math.PI) / 180) * 1000).toFixed(1));

    const frontRollCenterZMm = Number(computeRcAt(bjY, bjZ, upperY, upperZ).toFixed(1));

    // Rear Pinion Angle Change over wheel travel
    const upDz = upperAxleZ + travelMm - upperChZ;
    const loDz = lowerAxleZ + travelMm - lowerChZ;
    const upX =
      Math.abs(upDz) >= upperLen - 2
        ? upperChX0 - 40
        : upperChX0 - Math.sqrt(upperLen * upperLen - upDz * upDz);
    const loX =
      Math.abs(loDz) >= lowerLen - 2
        ? lowerChX0 - 40
        : lowerChX0 - Math.sqrt(lowerLen * lowerLen - loDz * loDz);

    if (Math.abs(upDz) >= upperLen - 4 || Math.abs(loDz) >= lowerLen - 4) {
      bindConflict = true;
    }
    const axleSepZ = Math.max(40, upperAxleZ - lowerAxleZ);
    const rearPinionAngleDeltaDeg =
      input.rearArch === 'irs-wishbone'
        ? 0
        : Number((((Math.atan2(upX - loX, axleSepZ)) * 180) / Math.PI).toFixed(2));

    // Panhard vs Watts Lateral Shift
    const panhardLen = Math.max(400, input.rearPanhardLengthMm);
    const panhardLateralShiftMm =
      input.rearLateralLocate === 'panhard-rod'
        ? Number((panhardLen - Math.sqrt(Math.max(100, panhardLen * panhardLen - travelMm * travelMm))).toFixed(2))
        : input.rearLateralLocate === 'watts-linkage'
          ? 0
          : Number((Math.abs(travelMm) * 0.015).toFixed(2));

    // Joint Articulation Angle estimate
    const lcaSwingDeg = Math.abs((Math.atan2(dz, lcaSpan0) - Math.atan2(lcaDz0, lcaSpan0)) * (180 / Math.PI));
    const rearLinkSwingDeg = Math.abs(
      (Math.atan2(loDz, lowerChX0) - Math.atan2(lowerAxleZ - lowerChZ, lowerChX0)) * (180 / Math.PI)
    );
    const jointAngleDeg = Number(Math.max(lcaSwingDeg, rearLinkSwingDeg, Math.abs(rearPinionAngleDeltaDeg)).toFixed(1));

    // Damper stroke & coil bind clearance relative to static ride height
    const usedBumpStroke = Math.max(0, travelMm) * motionRatio;
    const usedDroopStroke = Math.max(0, -travelMm) * motionRatio;
    const halfStroke = input.damperStrokeMm / 2;
    const shockRemainingStrokeMm = Number(
      Math.min(halfStroke - usedBumpStroke, halfStroke - usedDroopStroke).toFixed(1)
    );

    const coilTravelAvail = Math.max(
      0,
      input.coilFreeLengthMm - input.coilSolidLengthMm - input.springPreloadMm
    );
    const coilBindClearanceMm = Number((coilTravelAvail - usedBumpStroke).toFixed(1));

    const bindingRisk =
      bindConflict ||
      jointAngleDeg > input.jointMaxAngleDeg ||
      shockRemainingStrokeMm < 3 ||
      coilBindClearanceMm < 4;

    return {
      wheelTravelMm: travelMm,
      bumpSteerDeg,
      bumpSteerMmPerM,
      camberChangeDeg,
      frontRollCenterZMm,
      rearPinionAngleDeltaDeg,
      panhardLateralShiftMm,
      jointAngleDeg,
      shockRemainingStrokeMm,
      coilBindClearanceMm,
      bindingRisk,
    };
  };

  const sweep: SuspensionTravelPoint[] = [];
  const step = 10;
  const minT = -Math.round(input.droopTravelMm / 10) * 10;
  const maxT = Math.round(input.bumpTravelMm / 10) * 10;
  for (let t = minT; t <= maxT; t += step) {
    sweep.push(evaluatePoint(t));
  }
  const activePoint = evaluatePoint(
    Math.max(-input.droopTravelMm, Math.min(input.bumpTravelMm, input.testTravelMm))
  );

  // Aggregate Front Bump Steer & Camber Gain around +/-25 mm
  const pBump25 = evaluatePoint(Math.min(25, input.bumpTravelMm));
  const pDroop25 = evaluatePoint(-Math.min(25, input.droopTravelMm));
  const bumpSteerSlopeDegPer25Mm = Number(
    (Math.abs(pBump25.bumpSteerDeg - pDroop25.bumpSteerDeg) / 2).toFixed(3)
  );
  const bumpSteerValues = sweep.map((s) => s.bumpSteerDeg);
  const maxBumpSteerDeg = Number(
    Math.max(...bumpSteerValues.map((v) => Math.abs(v))).toFixed(2)
  );
  const bumpSteerRangeDeg = Number(
    (Math.max(...bumpSteerValues) - Math.min(...bumpSteerValues)).toFixed(2)
  );
  const camberGainDegPer25Mm = Number(
    ((pBump25.camberChangeDeg - pDroop25.camberChangeDeg) / 2).toFixed(2)
  );

  // Rear Tramp & Binding Metrics
  const tractiveForceN = (mass * input.accelG * 9.81) / (input.driveType === 'awd' ? 2 : 1);
  const axleTorqueNm = (tractiveForceN * tireR) / 1000;

  let pinionWindupDeg = 0;
  let trampScoreBase = 12;
  if (input.rearArch === 'leaf-spring') {
    pinionWindupDeg = Number((axleTorqueNm / 245).toFixed(1));
    trampScoreBase = 68;
  } else if (input.rearArch === 'slipper-leaf') {
    pinionWindupDeg = Number((axleTorqueNm / 560).toFixed(1));
    trampScoreBase = 34;
  } else if (input.rearArch === 'leaf-plus-tramp-bars') {
    pinionWindupDeg = Number((axleTorqueNm / 1150).toFixed(1));
    trampScoreBase = 20;
  } else {
    pinionWindupDeg = Number((axleTorqueNm / 2400).toFixed(1));
    trampScoreBase = 10;
  }

  const pinionAngles = sweep.map((s) => s.rearPinionAngleDeltaDeg);
  const pinionTravelSwingDeg = Number(
    (Math.max(...pinionAngles) - Math.min(...pinionAngles)).toFixed(2)
  );
  const maxPanhardScrubMm = Number(
    Math.max(...sweep.map((s) => s.panhardLateralShiftMm)).toFixed(2)
  );
  const maxJointAngleDeg = Number(
    Math.max(...sweep.map((s) => s.jointAngleDeg)).toFixed(1)
  );
  const jointArticulationMarginDeg = Number(
    (input.jointMaxAngleDeg - maxJointAngleDeg).toFixed(1)
  );

  // Link binding conflict estimate (from unequal pinion rotation & panhard lateral pull)
  const maxLinkBindConflictMm = Number(
    (
      Math.abs(pinionTravelSwingDeg) * (Math.PI / 180) * 140 +
      (input.rearLateralLocate === 'leaf-shackle' ? 0 : maxPanhardScrubMm * 0.45)
    ).toFixed(2)
  );

  const trampRiskScore = Math.min(
    100,
    Math.round(
      trampScoreBase +
        pinionWindupDeg * 5.5 +
        pinionTravelSwingDeg * 3.0 +
        (antiSquatPct < 45 && input.driveType === 'rwd' ? 12 : 0)
    )
  );
  const trampRiskLabel: SuspensionAnalysisResult['trampRiskLabel'] =
    trampRiskScore >= 60
      ? 'High (Wheel Hop Risk)'
      : trampRiskScore >= 32
        ? 'Moderate'
        : 'Low (Controlled)';

  // Damper & Coil Bind Checks
  const totalWheelTravelMm = Number((input.bumpTravelMm + input.droopTravelMm).toFixed(0));
  const requiredDamperStrokeMm = Number((totalWheelTravelMm * motionRatio).toFixed(1));
  const damperStrokeMarginMm = Number(
    (input.damperStrokeMm - requiredDamperStrokeMm).toFixed(1)
  );
  const coilTravelAvailMax = Math.max(
    0,
    input.coilFreeLengthMm - input.coilSolidLengthMm - input.springPreloadMm
  );
  const coilBindMarginMm = Number(
    (coilTravelAvailMax - input.bumpTravelMm * motionRatio).toFixed(1)
  );

  const maxBumpBeforeBind = Math.min(
    input.damperStrokeMm / 2 / motionRatio,
    coilTravelAvailMax / motionRatio
  );
  const safeUsableBumpMm = Number(Math.max(0, maxBumpBeforeBind - 5).toFixed(0));
  const safeUsableDroopMm = Number(
    Math.max(0, input.damperStrokeMm / 2 / motionRatio - 5).toFixed(0)
  );

  const travelBindWarning =
    damperStrokeMarginMm < 8 ||
    coilBindMarginMm < 6 ||
    jointArticulationMarginDeg < 2 ||
    sweep.some((s) => s.bindingRisk);

  const warnings: string[] = [];
  if (bumpSteerSlopeDegPer25Mm > 0.35) {
    const dir = tieRodHeightErrorMm > 0 ? 'LOWER' : 'RAISE';
    warnings.push(
      `Excessive Front Bump Steer (${bumpSteerSlopeDegPer25Mm}° / 25 mm). ${dir} rack or adjust outer tie-rod rose-joint spacers by ~${Math.abs(tieRodHeightErrorMm).toFixed(1)} mm toward ${boundedIdealRackZ.toFixed(0)} mm effective inner height.`
    );
  }
  if (trampRiskScore >= 60) {
    warnings.push(
      `High Axle Tramp / Wheel Hop Risk (${pinionWindupDeg}° spring windup under ${input.accelG}G launch). Fit anti-tramp radius bars, switch to a rally slipper spring, or convert to a 4-link.`
    );
  }
  if (antiSquatPct > 110 && input.driveType === 'rwd') {
    warnings.push(
      `Anti-Squat (${antiSquatPct}%) exceeds 110%: rear chassis lifts and separates under throttle, risking sudden unload over rough tarmac/gravel bumps.`
    );
  }
  if (coilBindMarginMm < 6) {
    warnings.push(
      `Coil Spring Bind Warning: only ${coilBindMarginMm} mm margin left at ${input.bumpTravelMm} mm bump! Use a longer free-length spring or add a bump stop.`
    );
  }
  if (damperStrokeMarginMm < 8) {
    warnings.push(
      `Damper Stroke Shortage: required stroke ${requiredDamperStrokeMm} mm vs ${input.damperStrokeMm} mm shock travel (margin ${damperStrokeMarginMm} mm). Shock will top/bottom out before full travel.`
    );
  }
  if (jointArticulationMarginDeg < 2) {
    warnings.push(
      `Ball Joint / Heim Articulation Bind: peak link angle ${maxJointAngleDeg}° approaches ${input.jointMaxAngleDeg}° limit. Fit high-misalignment spacers.`
    );
  }
  if (pinionTravelSwingDeg > 3.5) {
    warnings.push(
      `Large Rear Pinion Angle Swing (${pinionTravelSwingDeg}° across travel) causes U-joint binding/vibration and link bush bind. Equalize upper & lower link lengths.`
    );
  }

  const setupRecommendations: string[] = [
    `Front Bump Steer Target: keep <0.15° per 25 mm travel (current ${bumpSteerSlopeDegPer25Mm}°/25 mm; ideal rack inner Z ≈ ${boundedIdealRackZ.toFixed(0)} mm).`,
    `Rear Anti-Squat Window: tarmac/circuit 65–85%, gravel/rally 85–100%, drag launch 100–120% (current ${antiSquatPct}% — ${antiSquatBehaviorLabel}).`,
    input.rearLateralLocate === 'panhard-rod'
      ? `Panhard Lateral Scrub: ${maxPanhardScrubMm} mm sideways shift across travel. Set Panhard level at ride height or upgrade to Watts linkage for 0 mm scrub.`
      : `Lateral Location (${input.rearLateralLocate}): keeps axle centered within ${maxPanhardScrubMm} mm over ${totalWheelTravelMm} mm total wheel travel.`,
    `Travel Safety Reserve: fit progressive polyurethane bump stops 8–10 mm before ${safeUsableBumpMm} mm max safe bump to protect damper internal valving.`,
  ];

  return {
    bumpSteerSlopeDegPer25Mm,
    bumpSteerRangeDeg,
    maxBumpSteerDeg,
    camberGainDegPer25Mm,
    staticFrontRollCenterZMm: trueStaticRcZ,
    effectiveTieRodLengthMm: Number(tieLen.toFixed(1)),
    idealTieRodInnerZMm: Number(boundedIdealRackZ.toFixed(1)),
    tieRodHeightErrorMm,
    frontAntiDivePct,
    svicXFromRearAxleMm: svicX,
    svicZMm: svicZ,
    antiSquatPct,
    antiSquatBehaviorLabel,
    longitudinalTransferKg,
    brakeTransferKg,
    rearAccelPitchMm,
    frontAccelPitchMm,
    frontBrakeDiveMm,
    rearBrakeLiftMm,
    trampRiskScore,
    trampRiskLabel,
    pinionWindupDeg,
    pinionTravelSwingDeg,
    maxLinkBindConflictMm,
    maxPanhardScrubMm,
    maxJointAngleDeg,
    jointArticulationMarginDeg,
    totalWheelTravelMm,
    requiredDamperStrokeMm,
    damperStrokeMarginMm,
    coilBindMarginMm,
    safeUsableBumpMm,
    safeUsableDroopMm,
    travelBindWarning,
    sweep,
    activePoint,
    warnings,
    setupRecommendations,
  };
}
