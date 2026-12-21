import * as THREE from 'three';
import {
  CageAssemblyResult,
  CageDimensions,
  CageTemplateId,
  ComputedCageMember,
  UnitSystem,
} from '../types/engineering';

export type CockpitDriverPreset = '5th-female' | '50th-male' | '95th-male' | 'custom';
export type DriverSide = 'rhd' | 'lhd';

export interface CockpitErgoInput {
  preset: CockpitDriverPreset;
  driverSide: DriverSide;
  driverHeightCm: number;
  helmetRadiusMm: number;
  seatHPointForwardMm: number; // X distance forward of Main Hoop datum (x=0)
  seatHPointHeightMm: number; // Z height above sill floor datum (z=0)
  seatOffsetFromClMm: number; // |Y| lateral offset from chassis centerline
  seatReclineDeg: number; // Torso recline aft of vertical (deg)
  wheelForwardOfHPointMm: number; // Steering wheel rim X distance forward of H-point
  wheelHeightMm: number; // Steering wheel center Z above floor datum
  wheelDiaMm: number; // Steering wheel outer diameter
  pedalPlaneForwardOfHPointMm: number; // Horizontal X reach from H-point to brake pedal face
  requiredHelmetClearanceMm: number; // FIA/MSUK 50 mm broomstick rule baseline
}

export interface Point3 {
  x: number;
  y: number;
  z: number;
}

export interface CockpitMannequinPose {
  driverSide: DriverSide;
  sideSign: 1 | -1; // +1 = LHD (+Y), -1 = RHD (-Y)
  hPoint: Point3;
  hipOutboard: Point3;
  hipInboard: Point3;
  shoulderCenter: Point3;
  shoulderOutboard: Point3;
  shoulderInboard: Point3;
  eyePoint: Point3;
  helmetCenter: Point3;
  helmetTop: Point3;
  helmetRadiusMm: number;
  kneeOutboard: Point3;
  kneeInboard: Point3;
  footOutboard: Point3;
  footInboard: Point3;
  wheelCenter: Point3;
  wheelGripOutboard: Point3;
  wheelGripInboard: Point3;
  elbowOutboard: Point3;
  elbowInboard: Point3;
  elbowAngleDeg: number;
  broomstickMainTop: Point3 | null;
  broomstickFrontTop: Point3 | null;
  broomstickZAtHelmet: number | null;
}

export interface CockpitErgoCheckItem {
  id: string;
  category: 'Head & Rollbar' | 'Torso & Harness' | 'Arms & Wheel' | 'Legs & Egress';
  title: string;
  measured: string;
  requirement: string;
  clearanceMm?: number;
  nearestMemberCode?: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export interface CockpitErgoReport {
  pose: CockpitMannequinPose;
  checks: CockpitErgoCheckItem[];
  passCount: number;
  warnCount: number;
  failCount: number;
  overallStatus: 'clear' | 'tight' | 'clash';
  minClearanceMm: number;
  closestClashMember: string | null;
  broomstickMarginMm: number | null;
  helmetTubeGapMm: number;
  shoulderTubeGapMm: number;
  doorEgressHeightMm: number | null;
  elbowAngleDeg: number;
  kneeToWheelGapMm: number;
  sightlineDipDeg: number;
}

export const COCKPIT_DRIVER_PRESETS: Array<{
  id: CockpitDriverPreset;
  label: string;
  heightCm: number;
  helmetRadiusMm: number;
}> = [
  { id: '5th-female', label: '5th %ile Female (152.5 cm / 5\'0")', heightCm: 152.5, helmetRadiusMm: 135 },
  { id: '50th-male', label: '50th %ile Male (175.5 cm / 5\'9")', heightCm: 175.5, helmetRadiusMm: 140 },
  { id: '95th-male', label: '95th %ile Male (188.0 cm / 6\'2")', heightCm: 188.0, helmetRadiusMm: 145 },
  { id: 'custom', label: 'Custom Driver Measurements', heightCm: 180.0, helmetRadiusMm: 142 },
];

export function createDefaultCockpitErgoInput(
  templateId?: CageTemplateId,
  dims?: CageDimensions,
  unit: UnitSystem = 'mm'
): CockpitErgoInput {
  const s = unit === 'in' ? 25.4 : 1;
  const widthMm = (dims?.width ?? 1340) * s;
  const cabinMm = (dims?.cabinLength ?? 960) * s;
  const isRhdDefault =
    templateId === 'escort-gr4' ||
    templateId === 'haynes-roadster' ||
    templateId === 'locost-chassis' ||
    templateId === 'rs200-spaceframe';

  const isSingleRowCompact = templateId === 'haynes-roadster' || templateId === 'locost-chassis';
  const isMidEngine = templateId === 'rs200-spaceframe';
  const is95th = templateId === 'escort-gr4';

  const seatOffset = isSingleRowCompact
    ? Math.max(210, Math.min(275, Math.round(widthMm * 0.24)))
    : isMidEngine
      ? Math.max(275, Math.min(310, Math.round(widthMm * 0.215)))
      : Math.max(280, Math.min(365, Math.round(widthMm * 0.258)));

  const hForward = Math.max(150, Math.min(340, Math.round(cabinMm * 0.24)));

  return {
    preset: is95th ? '95th-male' : '50th-male',
    driverSide: isRhdDefault ? 'rhd' : 'lhd',
    driverHeightCm: is95th ? 188.0 : 175.5,
    helmetRadiusMm: is95th ? 145 : 140,
    seatHPointForwardMm: hForward,
    seatHPointHeightMm: isSingleRowCompact ? 105 : isMidEngine ? 112 : 120,
    seatOffsetFromClMm: seatOffset,
    seatReclineDeg: isSingleRowCompact ? 26 : isMidEngine ? 24 : 19,
    wheelForwardOfHPointMm: isSingleRowCompact ? 320 : isMidEngine ? 310 : 285,
    wheelHeightMm: isSingleRowCompact ? 485 : isMidEngine ? 545 : 595,
    wheelDiaMm: isSingleRowCompact ? 300 : isMidEngine ? 320 : 350,
    pedalPlaneForwardOfHPointMm: isSingleRowCompact ? 910 : isMidEngine ? 900 : 865,
    requiredHelmetClearanceMm: 50,
  };
}

// ============================================================================
// EXACT 3D EUCLIDEAN DISTANCE KERNELS
// ============================================================================

export function dist3D(a: Point3, b: Point3): number {
  return Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
}

export function pointToSegmentDist3D(
  p: Point3,
  a: Point3,
  b: Point3
): { distance: number; closest: Point3; t: number } {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const abz = b.z - a.z;
  const abLenSq = abx * abx + aby * aby + abz * abz;
  if (abLenSq < 1e-8) {
    return { distance: dist3D(p, a), closest: { ...a }, t: 0 };
  }
  const apx = p.x - a.x;
  const apy = p.y - a.y;
  const apz = p.z - a.z;
  const t = Math.max(0, Math.min(1, (apx * abx + apy * aby + apz * abz) / abLenSq));
  const closest = {
    x: a.x + abx * t,
    y: a.y + aby * t,
    z: a.z + abz * t,
  };
  return { distance: dist3D(p, closest), closest, t };
}

/**
 * Exact analytical 3D line-segment to line-segment minimum distance
 * (Christer Ericson, Real-Time Collision Detection §5.1.9).
 */
export function segmentToSegmentDist3D(
  p1: Point3,
  q1: Point3,
  p2: Point3,
  q2: Point3
): { distance: number; c1: Point3; c2: Point3 } {
  const d1x = q1.x - p1.x;
  const d1y = q1.y - p1.y;
  const d1z = q1.z - p1.z;
  const d2x = q2.x - p2.x;
  const d2y = q2.y - p2.y;
  const d2z = q2.z - p2.z;
  const rx = p1.x - p2.x;
  const ry = p1.y - p2.y;
  const rz = p1.z - p2.z;

  const a = d1x * d1x + d1y * d1y + d1z * d1z;
  const e = d2x * d2x + d2y * d2y + d2z * d2z;
  const f = d2x * rx + d2y * ry + d2z * rz;

  let s = 0;
  let t = 0;

  if (a <= 1e-8 && e <= 1e-8) {
    return { distance: dist3D(p1, p2), c1: { ...p1 }, c2: { ...p2 } };
  }
  if (a <= 1e-8) {
    t = Math.max(0, Math.min(1, f / e));
  } else {
    const c = d1x * rx + d1y * ry + d1z * rz;
    if (e <= 1e-8) {
      s = Math.max(0, Math.min(1, -c / a));
    } else {
      const b = d1x * d2x + d1y * d2y + d1z * d2z;
      const denom = a * e - b * b;
      s = denom !== 0 ? Math.max(0, Math.min(1, (b * f - c * e) / denom)) : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = Math.max(0, Math.min(1, -c / a));
      } else if (t > 1) {
        t = 1;
        s = Math.max(0, Math.min(1, (b - c) / a));
      }
    }
  }

  const c1 = { x: p1.x + d1x * s, y: p1.y + d1y * s, z: p1.z + d1z * s };
  const c2 = { x: p2.x + d2x * t, y: p2.y + d2y * t, z: p2.z + d2z * t };
  return { distance: dist3D(c1, c2), c1, c2 };
}

function solveElbowPosition(shoulder: Point3, grip: Point3, upperLen: number, foreLen: number, sideOutSign: number): {
  elbow: Point3;
  angleDeg: number;
} {
  const vx = grip.x - shoulder.x;
  const vy = grip.y - shoulder.y;
  const vz = grip.z - shoulder.z;
  const dRaw = Math.hypot(vx, vy, vz);
  const minD = Math.abs(upperLen - foreLen) + 8;
  const maxD = upperLen + foreLen - 2;
  const d = Math.max(minD, Math.min(maxD, dRaw));

  const cosAngle = Math.max(
    -0.999,
    Math.min(0.999, (upperLen * upperLen + foreLen * foreLen - d * d) / (2 * upperLen * foreLen))
  );
  const angleDeg = (Math.acos(cosAngle) * 180) / Math.PI;

  const along = (upperLen * upperLen - foreLen * foreLen + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, upperLen * upperLen - along * along));

  const invD = 1 / Math.max(1e-5, dRaw);
  const dir = new THREE.Vector3(vx * invD, vy * invD, vz * invD);
  // Elbow drops down (-Z) and slightly outward along driver side
  const downHint = new THREE.Vector3(0, sideOutSign * 0.25, -1).normalize();
  const perp = downHint.sub(dir.clone().multiplyScalar(downHint.dot(dir)));
  if (perp.lengthSq() < 1e-6) perp.set(0, 0, -1);
  perp.normalize();

  const elbow: Point3 = {
    x: shoulder.x + dir.x * along + perp.x * h,
    y: shoulder.y + dir.y * along + perp.y * h,
    z: shoulder.z + dir.z * along + perp.z * h,
  };
  return { elbow, angleDeg };
}

function computeBroomstickLine(
  members: ComputedCageMember[],
  unitScale: number,
  seatY: number
): { mainTop: Point3 | null; frontTop: Point3 | null } {
  // Find highest Main Hoop bar point near driver lateral zone (or overall hoop crown)
  let mainTop: Point3 | null = null;
  let bestMainScore = -Infinity;
  // Find highest Front Hoop / Header / Roof Brace point forward of Main Hoop (x > 250 mm)
  let frontTop: Point3 | null = null;
  let bestFrontScore = -Infinity;

  for (const m of members) {
    if (m.spec.role === 'suspension' || m.spec.role === 'chassis-rail') continue;
    const tubeR = m.spec.outerDiameter * unitScale * 0.5;
    for (const raw of m.points3D) {
      const p: Point3 = {
        x: raw.x * unitScale,
        y: raw.y * unitScale,
        z: raw.z * unitScale + tubeR, // outer top tangent of tube (where broomstick rests)
      };
      const latPen = Math.abs(p.y - seatY) * 0.15;
      if (m.spec.role === 'hoop' || (p.x < 160 && m.spec.role !== 'rear-strut')) {
        const sc = p.z - latPen;
        if (sc > bestMainScore) {
          bestMainScore = sc;
          mainTop = p;
        }
      }
      if (
        p.x > 260 &&
        (m.spec.role === 'pillar' ||
          m.spec.role === 'brace' ||
          m.spec.name.toLowerCase().includes('halo') ||
          m.spec.name.toLowerCase().includes('header'))
      ) {
        const sc = p.z - latPen;
        if (sc > bestFrontScore) {
          bestFrontScore = sc;
          frontTop = p;
        }
      }
    }
  }

  return { mainTop, frontTop };
}

// ============================================================================
// MAIN ERGONOMIC & 3D CLASH AUDIT ENGINE
// ============================================================================

export function evaluateCockpitErgonomics(
  input: CockpitErgoInput,
  result: CageAssemblyResult,
  dims: CageDimensions,
  unit: UnitSystem = 'mm'
): CockpitErgoReport {
  const unitScale = unit === 'in' ? 25.4 : 1;
  const sideSign: 1 | -1 = input.driverSide === 'lhd' ? 1 : -1;
  const seatY = sideSign * input.seatOffsetFromClMm;

  const S = Math.max(1350, Math.min(2150, input.driverHeightCm * 10));
  const torsoLen = S * 0.327;
  const neckToEye = S * 0.123;
  const eyeToHelmetCtr = 38;
  const shoulderHalfW = S * 0.132;
  const hipHalfW = S * 0.109;
  const upperArmLen = S * 0.186;
  const forearmLen = S * 0.168;
  const thighLen = S * 0.245;
  const shinLen = S * 0.246;

  const hPoint: Point3 = {
    x: input.seatHPointForwardMm,
    y: seatY,
    z: input.seatHPointHeightMm,
  };
  const hipOutboard: Point3 = { x: hPoint.x, y: seatY + sideSign * hipHalfW, z: hPoint.z };
  const hipInboard: Point3 = { x: hPoint.x, y: seatY - sideSign * hipHalfW, z: hPoint.z };

  const reclineRad = (Math.max(0, Math.min(55, input.seatReclineDeg)) * Math.PI) / 180;
  const torsoDir: Point3 = {
    x: -Math.sin(reclineRad),
    y: 0,
    z: Math.cos(reclineRad),
  };

  const shoulderCenter: Point3 = {
    x: hPoint.x + torsoDir.x * torsoLen,
    y: seatY,
    z: hPoint.z + torsoDir.z * torsoLen,
  };
  const shoulderOutboard: Point3 = {
    x: shoulderCenter.x,
    y: seatY + sideSign * shoulderHalfW,
    z: shoulderCenter.z,
  };
  const shoulderInboard: Point3 = {
    x: shoulderCenter.x,
    y: seatY - sideSign * shoulderHalfW,
    z: shoulderCenter.z,
  };

  const neckRad = (Math.max(0, input.seatReclineDeg - 10) * Math.PI) / 180;
  const eyePoint: Point3 = {
    x: shoulderCenter.x - Math.sin(neckRad) * neckToEye,
    y: seatY,
    z: shoulderCenter.z + Math.cos(neckRad) * neckToEye,
  };
  const helmetCenter: Point3 = {
    x: eyePoint.x - 10,
    y: seatY,
    z: eyePoint.z + eyeToHelmetCtr,
  };
  const helmetTop: Point3 = {
    x: helmetCenter.x,
    y: helmetCenter.y,
    z: helmetCenter.z + input.helmetRadiusMm,
  };

  // Leg IK (Sagittal Plane)
  const footX = hPoint.x + input.pedalPlaneForwardOfHPointMm;
  const footZ = 115;
  const dxLeg = footX - hPoint.x;
  const dzLeg = footZ - hPoint.z;
  const dLegRaw = Math.hypot(dxLeg, dzLeg);
  const dLeg = Math.max(Math.abs(thighLen - shinLen) + 12, Math.min(thighLen + shinLen - 3, dLegRaw));
  const cosThigh = Math.max(
    -0.999,
    Math.min(0.999, (thighLen * thighLen + dLeg * dLeg - shinLen * shinLen) / (2 * thighLen * dLeg))
  );
  const alphaLeg = Math.atan2(dzLeg, dxLeg) + Math.acos(cosThigh);
  const kneeX = hPoint.x + thighLen * Math.cos(alphaLeg);
  const kneeZ = hPoint.z + thighLen * Math.sin(alphaLeg);

  const kneeOutboard: Point3 = { x: kneeX, y: seatY + sideSign * 115, z: kneeZ };
  const kneeInboard: Point3 = { x: kneeX, y: seatY - sideSign * 115, z: kneeZ };
  const footOutboard: Point3 = { x: footX, y: seatY + sideSign * 85, z: footZ };
  const footInboard: Point3 = { x: footX, y: seatY - sideSign * 85, z: footZ };

  // Wheel & Arm Kinematics
  const wheelCenter: Point3 = {
    x: hPoint.x + input.wheelForwardOfHPointMm,
    y: seatY,
    z: input.wheelHeightMm,
  };
  const gripRad = input.wheelDiaMm * 0.5;
  const wheelGripOutboard: Point3 = {
    x: wheelCenter.x,
    y: seatY + sideSign * gripRad,
    z: wheelCenter.z,
  };
  const wheelGripInboard: Point3 = {
    x: wheelCenter.x,
    y: seatY - sideSign * gripRad,
    z: wheelCenter.z,
  };

  const outArm = solveElbowPosition(shoulderOutboard, wheelGripOutboard, upperArmLen, forearmLen, sideSign);
  const inArm = solveElbowPosition(shoulderInboard, wheelGripInboard, upperArmLen, forearmLen, -sideSign);
  const elbowAngleDeg = Number(((outArm.angleDeg + inArm.angleDeg) * 0.5).toFixed(1));

  // Filter structural cage tubes (exclude wishbones & lower chassis rails beneath floorpan for cockpit clash)
  const cageMembers = result.members.filter(
    (m) =>
      m.points3D.length >= 2 &&
      m.spec.role !== 'suspension' &&
      m.spec.role !== 'chassis-rail'
  );

  // 1. Broomstick Check (Main Hoop -> Front Hoop / Header tangent line vs Helmet Top)
  const { mainTop, frontTop } = computeBroomstickLine(cageMembers, unitScale, seatY);
  let broomstickZAtHelmet: number | null = null;
  let broomstickMarginMm: number | null = null;
  if (mainTop && frontTop && Math.abs(frontTop.x - mainTop.x) > 40) {
    const t = Math.max(0, Math.min(1, (helmetTop.x - mainTop.x) / (frontTop.x - mainTop.x)));
    broomstickZAtHelmet = mainTop.z + (frontTop.z - mainTop.z) * t;
    broomstickMarginMm = Number((broomstickZAtHelmet - helmetTop.z).toFixed(1));
  } else if (mainTop) {
    broomstickZAtHelmet = mainTop.z;
    broomstickMarginMm = Number((mainTop.z - helmetTop.z).toFixed(1));
  }

  // 2. Helmet Surface to Nearest Cage Tube
  let helmetTubeGapMm = Infinity;
  let helmetNearestCode = '—';
  for (const m of cageMembers) {
    const tubeR = m.spec.outerDiameter * unitScale * 0.5;
    for (let i = 0; i < m.points3D.length - 1; i++) {
      const a = {
        x: m.points3D[i].x * unitScale,
        y: m.points3D[i].y * unitScale,
        z: m.points3D[i].z * unitScale,
      };
      const b = {
        x: m.points3D[i + 1].x * unitScale,
        y: m.points3D[i + 1].y * unitScale,
        z: m.points3D[i + 1].z * unitScale,
      };
      const d = pointToSegmentDist3D(helmetCenter, a, b).distance;
      const surfaceGap = d - tubeR - input.helmetRadiusMm;
      if (surfaceGap < helmetTubeGapMm) {
        helmetTubeGapMm = surfaceGap;
        helmetNearestCode = m.spec.code;
      }
    }
  }
  helmetTubeGapMm = Number((Number.isFinite(helmetTubeGapMm) ? helmetTubeGapMm : 999).toFixed(1));

  // 3. Shoulders & Torso to Nearest Cage Tube (90 mm effective shoulder deltoid radius)
  let shoulderTubeGapMm = Infinity;
  let shoulderNearestCode = '—';
  const shoulderArmR = 88;
  for (const m of cageMembers) {
    if (m.spec.role === 'harness') continue; // Seat backrest rests right forward of harness bar by design
    const tubeR = m.spec.outerDiameter * unitScale * 0.5;
    for (let i = 0; i < m.points3D.length - 1; i++) {
      const a = {
        x: m.points3D[i].x * unitScale,
        y: m.points3D[i].y * unitScale,
        z: m.points3D[i].z * unitScale,
      };
      const b = {
        x: m.points3D[i + 1].x * unitScale,
        y: m.points3D[i + 1].y * unitScale,
        z: m.points3D[i + 1].z * unitScale,
      };
      const d = segmentToSegmentDist3D(shoulderOutboard, shoulderInboard, a, b).distance;
      const surfaceGap = d - tubeR - shoulderArmR;
      if (surfaceGap < shoulderTubeGapMm) {
        shoulderTubeGapMm = surfaceGap;
        shoulderNearestCode = m.spec.code;
      }
    }
  }
  shoulderTubeGapMm = Number((Number.isFinite(shoulderTubeGapMm) ? shoulderTubeGapMm : 999).toFixed(1));

  // 4. Actual Shoulder Belt Angle vs Active Harness Bar
  const harnessBar = cageMembers.find((m) => m.spec.role === 'harness');
  let actualBeltAngleDeg: number | null = null;
  let beltSlotBackMm = 0;
  if (harnessBar) {
    const p0 = {
      x: harnessBar.points3D[0].x * unitScale,
      y: harnessBar.points3D[0].y * unitScale,
      z: harnessBar.points3D[0].z * unitScale,
    };
    const p1 = {
      x: harnessBar.points3D[harnessBar.points3D.length - 1].x * unitScale,
      y: harnessBar.points3D[harnessBar.points3D.length - 1].y * unitScale,
      z: harnessBar.points3D[harnessBar.points3D.length - 1].z * unitScale,
    };
    const closestOnBar = pointToSegmentDist3D(shoulderCenter, p0, p1).closest;
    beltSlotBackMm = Math.max(25, shoulderCenter.x - closestOnBar.x);
    actualBeltAngleDeg = Number(
      ((Math.atan2(closestOnBar.z - shoulderCenter.z, beltSlotBackMm) * 180) / Math.PI).toFixed(1)
    );
  }

  // 5. Doorbar Egress Aperture & Hip/Knee Lateral Clearance
  const driverDoorBars = cageMembers.filter(
    (m) =>
      m.spec.role === 'door-bar' &&
      m.points3D.some((p) => (driverSideSignMatch(p.y * unitScale, sideSign)))
  );
  let doorMaxZ = 0;
  let doorHipKneeGapMm = Infinity;
  let doorNearestCode = '—';
  for (const db of driverDoorBars) {
    const tubeR = db.spec.outerDiameter * unitScale * 0.5;
    for (let i = 0; i < db.points3D.length - 1; i++) {
      const a = {
        x: db.points3D[i].x * unitScale,
        y: db.points3D[i].y * unitScale,
        z: db.points3D[i].z * unitScale,
      };
      const b = {
        x: db.points3D[i + 1].x * unitScale,
        y: db.points3D[i + 1].y * unitScale,
        z: db.points3D[i + 1].z * unitScale,
      };
      doorMaxZ = Math.max(doorMaxZ, a.z + tubeR, b.z + tubeR);
      const dHip3D = pointToSegmentDist3D(hipOutboard, a, b).distance - tubeR - 35;
      const dKnee3D = pointToSegmentDist3D(kneeOutboard, a, b).distance - tubeR - 55;
      const minX = Math.min(a.x, b.x) - 20;
      const maxX = Math.max(a.x, b.x) + 20;
      const lateralPlaneGap = (pt: Point3, bodyR: number): number => {
        if (pt.x < minX || pt.x > maxX) return Infinity;
        const dx = b.x - a.x;
        const t = Math.abs(dx) > 1e-4 ? Math.max(0, Math.min(1, (pt.x - a.x) / dx)) : 0.5;
        const barY = a.y + (b.y - a.y) * t;
        const inwardMargin = sideSign * (barY - pt.y) - tubeR - bodyR;
        return inwardMargin < 0 ? inwardMargin : Infinity;
      };
      const g = Math.min(
        dHip3D,
        dKnee3D,
        lateralPlaneGap(hipOutboard, 35),
        lateralPlaneGap(kneeOutboard, 55)
      );
      if (g < doorHipKneeGapMm) {
        doorHipKneeGapMm = g;
        doorNearestCode = db.spec.code;
      }
    }
  }
  const roofHeightMm = dims.height * unitScale;
  const doorEgressHeightMm =
    driverDoorBars.length > 0 ? Number((roofHeightMm - doorMaxZ).toFixed(1)) : null;

  // 6. Knee-to-Steering Wheel Bottom Rim Clearance
  const wheelBottomZ = wheelCenter.z - input.wheelDiaMm * 0.5;
  const kneeTopZ = Math.max(kneeOutboard.z, kneeInboard.z) + 52; // 52 mm thigh/patella half-thickness
  const kneeXClear = Math.abs(kneeOutboard.x - wheelCenter.x) > 160;
  const kneeToWheelGapMm = Number(
    (wheelBottomZ - kneeTopZ + (kneeXClear ? 35 : 0)).toFixed(1)
  );

  // 7. Forward Sightline Over Scuttle / Dash
  const dashBar = cageMembers.find(
    (m) => m.spec.name.toLowerCase().includes('dash') || m.spec.name.toLowerCase().includes('scuttle')
  );
  const scuttleX = dashBar
    ? dashBar.points3D[0].x * unitScale
    : Math.max(hPoint.x + 420, dims.cabinLength * unitScale);
  const scuttleZ = dashBar
    ? dashBar.points3D[0].z * unitScale + dashBar.spec.outerDiameter * unitScale * 0.5
    : roofHeightMm * 0.56;
  const sightSpanX = Math.max(80, scuttleX - eyePoint.x);
  const sightlineDipDeg = Number(
    ((Math.atan2(eyePoint.z - scuttleZ, sightSpanX) * 180) / Math.PI).toFixed(1)
  );

  // Build Structured Checks List
  const checks: CockpitErgoCheckItem[] = [];

  // Check 1: Broomstick Rule
  if (broomstickMarginMm !== null) {
    checks.push({
      id: 'ergo-broomstick',
      category: 'Head & Rollbar',
      title: 'Broomstick Test (Helmet Top to Hoop Plane)',
      measured: `${broomstickMarginMm >= 0 ? '+' : ''}${broomstickMarginMm.toFixed(1)} mm`,
      requirement: `≥ ${input.requiredHelmetClearanceMm} mm below Main/Front hoop plane`,
      clearanceMm: broomstickMarginMm,
      status:
        broomstickMarginMm >= input.requiredHelmetClearanceMm
          ? 'pass'
          : broomstickMarginMm >= 25
            ? 'warn'
            : 'fail',
      detail:
        broomstickMarginMm >= input.requiredHelmetClearanceMm
          ? 'Driver helmet crown sits cleanly below the FIA/MSUK 50 mm rollover broomstick envelope.'
          : broomstickMarginMm >= 0
            ? 'Margin is below 50 mm recommendation — lower seat brackets or raise main/front rollbar height.'
            : 'FAIL: Helmet crown protrudes ABOVE the rollbar-to-header rollover plane!',
    });
  }

  // Check 2: Helmet to Nearest Cage Tube
  checks.push({
    id: 'ergo-helmet-tube',
    category: 'Head & Rollbar',
    title: 'Helmet Shell to Nearest Cage Tube Surface',
    measured: `${helmetTubeGapMm.toFixed(1)} mm (${helmetNearestCode})`,
    requirement: '≥ 50 mm clear (20–50 mm requires FIA 8857 padding)',
    clearanceMm: helmetTubeGapMm,
    nearestMemberCode: helmetNearestCode,
    status: helmetTubeGapMm >= 50 ? 'pass' : helmetTubeGapMm >= 20 ? 'warn' : 'fail',
    detail:
      helmetTubeGapMm >= 50
        ? `Clear of ${helmetNearestCode} with full lateral/overhead impact zone.`
        : helmetTubeGapMm >= 20
          ? `Tight proximity to ${helmetNearestCode} — fit mandatory FIA 8857-2001 high-density ROPS padding.`
          : `CLASH: Helmet shell interferes/within 20 mm of ${helmetNearestCode}. Adjust seat X/Y or raise hoop.`,
  });

  // Check 3: Shoulder / Lateral Cage Envelope
  checks.push({
    id: 'ergo-shoulder-tube',
    category: 'Torso & Harness',
    title: 'Driver Shoulders to B-Pillar / Lateral Cage Tubes',
    measured: `${shoulderTubeGapMm.toFixed(1)} mm (${shoulderNearestCode})`,
    requirement: '≥ 30 mm clearance from occupant bi-deltoid envelope',
    clearanceMm: shoulderTubeGapMm,
    nearestMemberCode: shoulderNearestCode,
    status: shoulderTubeGapMm >= 30 ? 'pass' : shoulderTubeGapMm >= 0 ? 'warn' : 'fail',
    detail:
      shoulderTubeGapMm >= 30
        ? `Adequate shoulder swing & wing seat clearance beside ${shoulderNearestCode}.`
        : shoulderTubeGapMm >= 0
          ? `Close to ${shoulderNearestCode} — verify bucket seat shoulder wing width fits frame.`
          : `CLASH: Driver shoulder envelope intersects ${shoulderNearestCode}.`,
  });

  // Check 4: Driver Shoulder Height vs Harness Crossbar Angle
  checks.push({
    id: 'ergo-harness-drop',
    category: 'Torso & Harness',
    title: 'Driver Shoulder vs Cage Harness Bar Angle',
    measured:
      actualBeltAngleDeg !== null
        ? `${actualBeltAngleDeg > 0 ? '+' : ''}${actualBeltAngleDeg.toFixed(1)}° (${Math.round(beltSlotBackMm)} mm aft)`
        : 'No Harness Bar',
    requirement: '0° to -20° below driver shoulders (FHR / HANS spec)',
    status:
      actualBeltAngleDeg === null
        ? 'warn'
        : actualBeltAngleDeg <= 0.5 && actualBeltAngleDeg >= -20.5
          ? 'pass'
          : actualBeltAngleDeg > 0.5 || actualBeltAngleDeg < -30
            ? 'fail'
            : 'warn',
    detail:
      actualBeltAngleDeg === null
        ? 'Add a dedicated Main Hoop Harness Bar to validate driver-specific shoulder belt drop.'
        : actualBeltAngleDeg > 0.5
          ? 'Harness bar is ABOVE driver shoulder height for this driver stature — creates upward belt pull.'
          : actualBeltAngleDeg < -20.5
            ? 'Harness bar drops steeper than -20° behind this driver — spinal compression risk with FHR.'
            : 'Harness crossbar falls cleanly inside the 0° to -20° FHR/HANS window for this stature.',
  });

  // Check 5: Steering Wheel Reach & Elbow Angle
  checks.push({
    id: 'ergo-wheel-reach',
    category: 'Arms & Wheel',
    title: 'Steering Wheel Reach & Rally/Race Elbow Angle',
    measured: `${elbowAngleDeg.toFixed(1)}° elbow bend`,
    requirement: '95°–130° optimal elbow flexion at 9-and-3 grip',
    status:
      elbowAngleDeg >= 95 && elbowAngleDeg <= 130
        ? 'pass'
        : elbowAngleDeg >= 80 && elbowAngleDeg <= 150
          ? 'warn'
          : 'fail',
    detail:
      elbowAngleDeg >= 95 && elbowAngleDeg <= 130
        ? 'Natural arm flexion enables full-lock rapid counter-steer without shoulder lift.'
        : elbowAngleDeg > 130
          ? 'Arms overly straight — fit a dished spacer/longer column boss or slide seat forward.'
          : 'Steering wheel sits too close to torso — risk of cramped elbowlock during turns.',
  });

  // Check 6: Knee-to-Wheel & Sightline
  checks.push({
    id: 'ergo-knee-sight',
    category: 'Arms & Wheel',
    title: 'Knee-to-Wheel Rim & Over-Scuttle Sightline',
    measured: `Knee ${kneeToWheelGapMm.toFixed(1)} mm · Sight -${sightlineDipDeg.toFixed(1)}°`,
    requirement: 'Knee gap ≥ 25 mm below rim · Sightline dip ≥ 6° over cowl',
    clearanceMm: kneeToWheelGapMm,
    status:
      kneeToWheelGapMm >= 25 && sightlineDipDeg >= 6
        ? 'pass'
        : kneeToWheelGapMm >= 0 && sightlineDipDeg >= 2
          ? 'warn'
          : 'fail',
    detail:
      kneeToWheelGapMm >= 25 && sightlineDipDeg >= 6
        ? 'Thigh/knee clears steering rim during heel-toe braking with clear forward road view.'
        : kneeToWheelGapMm < 25
          ? 'Raise steering column / reduce rim diameter or drop seat H-point to clear knee sweep.'
          : 'Driver eye height sits low relative to dash scuttle — raise seat cushion or check cowl visibility.',
  });

  // Check 7: Doorbar Lateral Clearance & Egress Aperture
  if (doorEgressHeightMm !== null) {
    const minDoorGap = Math.min(doorEgressHeightMm, doorHipKneeGapMm);
    checks.push({
      id: 'ergo-door-egress',
      category: 'Legs & Egress',
      title: 'Doorbar Hip/Thigh Gap & Exit Aperture',
      measured: `Egress ${doorEgressHeightMm.toFixed(0)} mm · Side ${doorHipKneeGapMm.toFixed(0)} mm (${doorNearestCode})`,
      requirement: 'Aperture ≥ 400 mm vertical · Side gap ≥ 25 mm',
      clearanceMm: Number(doorHipKneeGapMm.toFixed(1)),
      nearestMemberCode: doorNearestCode,
      status:
        doorEgressHeightMm >= 400 && doorHipKneeGapMm >= 25
          ? 'pass'
          : doorEgressHeightMm >= 320 && doorHipKneeGapMm >= 0
            ? 'warn'
            : 'fail',
      detail:
        doorEgressHeightMm >= 400 && doorHipKneeGapMm >= 25
          ? 'Ample lateral elbow/hip room and fast emergency bail-out opening.'
          : doorHipKneeGapMm < 0
            ? `Outboard thigh/hip contacts ${doorNearestCode} — bend door bars outboard into door cavity or narrow seat offset.`
            : `Tight door opening (${doorEgressHeightMm.toFixed(0)} mm vertical gap) — test rapid FIA 7-second egress wearing helmet/FHR.`,
    });
  }

  const numericClearances = [
    helmetTubeGapMm,
    shoulderTubeGapMm,
    kneeToWheelGapMm,
    ...(broomstickMarginMm !== null ? [broomstickMarginMm] : []),
    ...(driverDoorBars.length > 0 ? [doorHipKneeGapMm] : []),
  ];
  const minClearanceMm = Number(Math.min(...numericClearances).toFixed(1));
  const passCount = checks.filter((c) => c.status === 'pass').length;
  const warnCount = checks.filter((c) => c.status === 'warn').length;
  const failCount = checks.filter((c) => c.status === 'fail').length;
  const overallStatus: CockpitErgoReport['overallStatus'] =
    failCount > 0 ? 'clash' : warnCount > 0 ? 'tight' : 'clear';

  let closestClashMember: string | null = null;
  if (helmetTubeGapMm <= shoulderTubeGapMm && helmetTubeGapMm < 50) {
    closestClashMember = helmetNearestCode;
  } else if (shoulderTubeGapMm < 30) {
    closestClashMember = shoulderNearestCode;
  } else if (driverDoorBars.length > 0 && doorHipKneeGapMm < 25) {
    closestClashMember = doorNearestCode;
  }

  return {
    pose: {
      driverSide: input.driverSide,
      sideSign,
      hPoint,
      hipOutboard,
      hipInboard,
      shoulderCenter,
      shoulderOutboard,
      shoulderInboard,
      eyePoint,
      helmetCenter,
      helmetTop,
      helmetRadiusMm: input.helmetRadiusMm,
      kneeOutboard,
      kneeInboard,
      footOutboard,
      footInboard,
      wheelCenter,
      wheelGripOutboard,
      wheelGripInboard,
      elbowOutboard: outArm.elbow,
      elbowInboard: inArm.elbow,
      elbowAngleDeg,
      broomstickMainTop: mainTop,
      broomstickFrontTop: frontTop,
      broomstickZAtHelmet,
    },
    checks,
    passCount,
    warnCount,
    failCount,
    overallStatus,
    minClearanceMm,
    closestClashMember,
    broomstickMarginMm,
    helmetTubeGapMm,
    shoulderTubeGapMm,
    doorEgressHeightMm,
    elbowAngleDeg,
    kneeToWheelGapMm,
    sightlineDipDeg,
  };
}

function driverSideSignMatch(yVal: number, sideSign: 1 | -1): boolean {
  return sideSign === 1 ? yVal > 20 : yVal < -20;
}
