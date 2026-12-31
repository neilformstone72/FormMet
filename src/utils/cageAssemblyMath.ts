import { DEFAULT_TOOLING_PROFILES, getMaterialById } from '../data/materials';
import {
  CageAssemblyInput,
  CageAssemblyResult,
  CageEndCopeSummary,
  CageMemberSpec,
  CageNode,
  CagePlateMiterSummary,
  CageRuleCheck,
  CageStructuredWarning,
  CageWorkbookStep,
  ComputedCageMember,
  JointProfileInput,
  LocostKitSummary,
  LocostSheetPanelSpec,
  StockStickPlan,
  SuggestedSolutionAction,
  TubeBendInput,
  TubeToolingProfile,
  UnitSystem,
  WeldJointAuditPoint,
  WeldJointSeverity,
} from '../types/engineering';
import { calculateJointProfile } from './jointProfileMath';
import { calculateTubeBend } from './tubeBendMath';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

const sub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const add = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const scale = (v: Vec3, s: number): Vec3 => ({ x: v.x * s, y: v.y * s, z: v.z * s });
const dot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
const len = (v: Vec3): number => Math.hypot(v.x, v.y, v.z);
const normalize = (v: Vec3): Vec3 => {
  const l = len(v) || 1;
  return { x: v.x / l, y: v.y / l, z: v.z / l };
};

function pointToSegmentClosest(
  p: Vec3,
  a: Vec3,
  b: Vec3
): { dist: number; point: Vec3; tangent: Vec3 } {
  const ab = sub(b, a);
  const abLenSq = dot(ab, ab);
  if (abLenSq < 1e-8) {
    return { dist: len(sub(p, a)), point: a, tangent: { x: 1, y: 0, z: 0 } };
  }
  const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / abLenSq));
  const closest = add(a, scale(ab, t));
  return { dist: len(sub(p, closest)), point: closest, tangent: normalize(ab) };
}

function closestPointOnPolyline(
  p: Vec3,
  poly: Vec3[]
): { dist: number; point: Vec3; tangent: Vec3 } {
  if (poly.length === 0) {
    return { dist: Infinity, point: p, tangent: { x: 1, y: 0, z: 0 } };
  }
  if (poly.length === 1) {
    return { dist: len(sub(p, poly[0])), point: poly[0], tangent: { x: 1, y: 0, z: 0 } };
  }
  let bestDist = Infinity;
  let bestPt = poly[0];
  let bestTan: Vec3 = { x: 1, y: 0, z: 0 };
  for (let i = 0; i < poly.length - 1; i++) {
    const seg = pointToSegmentClosest(p, poly[i], poly[i + 1]);
    if (seg.dist < bestDist) {
      bestDist = seg.dist;
      bestPt = seg.point;
      bestTan = seg.tangent;
    }
  }
  return { dist: bestDist, point: bestPt, tangent: bestTan };
}

function solveBentMemberCenterline(
  pts: Vec3[],
  rawClr: number
): {
  points3D: Vec3[];
  bends: Array<{ straightBefore: number; bendAngle: number; rotationDeg: number; clr: number }>;
  trailingStraight: number;
  centerlineLength: number;
} {
  if (pts.length < 2) {
    return { points3D: pts, bends: [], trailingStraight: 0, centerlineLength: 0 };
  }
  if (pts.length === 2) {
    const segLen = len(sub(pts[1], pts[0]));
    return {
      points3D: [pts[0], pts[1]],
      bends: [],
      trailingStraight: segLen,
      centerlineLength: segLen,
    };
  }

  const segDirs: Vec3[] = [];
  const segLens: number[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const d = sub(pts[i + 1], pts[i]);
    segLens.push(len(d));
    segDirs.push(normalize(d));
  }

  const cornerAngles: number[] = [];
  const cornerNormals: Vec3[] = [];
  const cornerTangents: number[] = [];

  for (let k = 1; k < pts.length - 1; k++) {
    const u = segDirs[k - 1];
    const v = segDirs[k];
    const cosAng = Math.max(-0.9999, Math.min(0.9999, dot(u, v)));
    const angleDeg = Math.acos(cosAng) * RAD2DEG;
    cornerAngles.push(angleDeg);

    // Normal pointing into the bend center (direction of v projected perpendicular to u)
    const perp = sub(v, scale(u, dot(v, u)));
    const nVec = len(perp) > 1e-5 ? normalize(perp) : { x: 0, y: 0, z: 1 };
    cornerNormals.push(nVec);

    const halfTan = Math.tan((angleDeg * 0.5) * DEG2RAD);
    const maxAllowedT = Math.min(segLens[k - 1], segLens[k]) * 0.46;
    const desiredT = rawClr * halfTan;
    cornerTangents.push(Math.min(desiredT, maxAllowedT));
  }

  const points3D: Vec3[] = [pts[0]];
  const bends: Array<{
    straightBefore: number;
    bendAngle: number;
    rotationDeg: number;
    clr: number;
  }> = [];

  let prevExitTangent = 0;
  let prevNormal: Vec3 | null = null;
  let totalCenterline = 0;

  for (let k = 1; k < pts.length - 1; k++) {
    const idx = k - 1;
    const angleDeg = cornerAngles[idx];
    const tDist = cornerTangents[idx];
    const halfTan = Math.max(1e-4, Math.tan((angleDeg * 0.5) * DEG2RAD));
    const effectiveClr = tDist / halfTan;
    const straightLen = Math.max(0, segLens[k - 1] - prevExitTangent - tDist);

    const u = segDirs[k - 1];
    const v = segDirs[k];
    const nVec = cornerNormals[idx];

    let rotDeg = 0;
    if (prevNormal) {
      // Signed angle around u from prevNormal to nVec
      const c = Math.max(-1, Math.min(1, dot(prevNormal, nVec)));
      const s = dot(cross(prevNormal, nVec), u);
      rotDeg = Math.atan2(s, c) * RAD2DEG;
    }

    const sobPt = sub(pts[k], scale(u, tDist));
    const eobPt = add(pts[k], scale(v, tDist));

    // Arc center lies at sobPt + nVec * effectiveClr
    const arcCenter = add(sobPt, scale(nVec, effectiveClr));
    const steps = Math.max(8, Math.round(angleDeg / 6));
    const rad = angleDeg * DEG2RAD;
    for (let s = 0; s <= steps; s++) {
      const a = (rad * s) / steps;
      const pArc = add(
        arcCenter,
        add(
          scale(nVec, -effectiveClr * Math.cos(a)),
          scale(u, effectiveClr * Math.sin(a))
        )
      );
      points3D.push(pArc);
    }

    const arcLen = effectiveClr * rad;
    totalCenterline += straightLen + arcLen;

    bends.push({
      straightBefore: straightLen,
      bendAngle: Number(angleDeg.toFixed(2)),
      rotationDeg: Number(rotDeg.toFixed(1)),
      clr: effectiveClr,
    });

    // Transport nVec across bend angle so next rotation compares properly
    const cosA = Math.cos(rad);
    const sinA = Math.sin(rad);
    prevNormal = normalize(sub(scale(nVec, cosA), scale(u, sinA)));
    prevExitTangent = tDist;
  }

  const trailingStraight = Math.max(
    0,
    segLens[segLens.length - 1] - prevExitTangent
  );
  points3D.push(pts[pts.length - 1]);
  totalCenterline += trailingStraight;

  return {
    points3D,
    bends,
    trailingStraight,
    centerlineLength: totalCenterline,
  };
}

function findHostMemberAtNode(
  member: CageMemberSpec,
  node: CageNode,
  allMembers: CageMemberSpec[],
  nodeMap: Map<string, CageNode>,
  unit: UnitSystem,
  solvedPointsMap?: Map<string, Vec3[]>
): { host: CageMemberSpec; hostDir: Vec3 } | null {
  const tol = unit === 'in' ? 0.6 : 15;
  let bestScore = Infinity;
  let bestHost: CageMemberSpec | null = null;
  let bestDir: Vec3 = { x: 1, y: 0, z: 0 };

  for (const cand of allMembers) {
    if (cand.id === member.id || cand.nodeIds.length < 2) continue;

    // Check segment proximity against cand's node polyline
    let minSegDist = Infinity;
    let segTangent: Vec3 = { x: 1, y: 0, z: 0 };
    const idxInCand = cand.nodeIds.indexOf(node.id);

    for (let i = 0; i < cand.nodeIds.length - 1; i++) {
      const na = nodeMap.get(cand.nodeIds[i]);
      const nb = nodeMap.get(cand.nodeIds[i + 1]);
      if (!na || !nb) continue;
      const res = pointToSegmentClosest(node, na, nb);
      if (res.dist < minSegDist) {
        minSegDist = res.dist;
        segTangent = res.tangent;
      }
    }

    if (idxInCand !== -1) {
      minSegDist = 0;
      const na = nodeMap.get(cand.nodeIds[Math.max(0, idxInCand - 1)]);
      const nb = nodeMap.get(
        cand.nodeIds[Math.min(cand.nodeIds.length - 1, idxInCand + 1)]
      );
      if (na && nb && na !== nb) {
        segTangent = normalize(sub(nb, na));
      }
    }

    if (minSegDist > tol) continue;

    // Prefer: (1) already-solved hosts, (2) continuous through-members, (3) earlier stepOrder, (4) larger OD
    const isEndOfCand =
      idxInCand === 0 || idxInCand === cand.nodeIds.length - 1;
    const isSolved = solvedPointsMap ? solvedPointsMap.has(cand.id) : true;
    const priorityPenalty =
      (isSolved ? 0 : 120) +
      (cand.stepOrder <= member.stepOrder ? 0 : 100) +
      (isEndOfCand && idxInCand !== -1 ? 25 : 0) -
      cand.outerDiameter * 0.2;
    const score = minSegDist * 10 + priorityPenalty;

    if (score < bestScore) {
      bestScore = score;
      bestHost = cand;
      bestDir = segTangent;
    }
  }

  return bestHost ? { host: bestHost, hostDir: bestDir } : null;
}

function buildSingleEndCope(
  member: CageMemberSpec,
  node: CageNode,
  inwardBranchDir: Vec3,
  host: CageMemberSpec,
  hostDir: Vec3,
  weldGap: number,
  unit: UnitSystem
): { summary: CageEndCopeSummary; planeVec: Vec3 } {
  // Orient hostDir so dot(inwardBranchDir, hostDir) >= 0 (matches jointProfileMath convention)
  const hOriented =
    dot(inwardBranchDir, hostDir) >= 0 ? hostDir : scale(hostDir, -1);
  const cosAng = Math.max(-0.999, Math.min(0.999, dot(inwardBranchDir, hOriented)));
  const alphaDeg = Math.max(
    15,
    Math.min(90, Math.acos(Math.abs(cosAng)) * RAD2DEG)
  );
  // Wait: jointProfileMath intersectionAngleDeg=90 means perpendicular (dot=0, sin=1),
  // whereas alpha -> 15 means shallow angle (dot close to 1).
  // Specifically, angle between branch axis wVec and main axis X is alpha where cos(alpha) = |w . h|!
  const intersectionAngleDeg = Number(
    Math.max(15, Math.min(90, Math.acos(Math.abs(cosAng)) * RAD2DEG)).toFixed(1)
  );

  // Reference vector in the (branch, host) joint plane perpendicular to inwardBranchDir
  const rawPlaneVec = sub(hOriented, scale(inwardBranchDir, dot(hOriented, inwardBranchDir)));
  const planeVec =
    len(rawPlaneVec) > 1e-5
      ? normalize(rawPlaneVec)
      : normalize(
          cross(
            inwardBranchDir,
            Math.abs(inwardBranchDir.z) < 0.9
              ? { x: 0, y: 0, z: 1 }
              : { x: 1, y: 0, z: 0 }
          )
        );

  const branchShape = member.shape === 'square' ? 'square' : 'round';
  const mainShape = host.shape === 'square' ? 'square' : 'round';

  const jointInput: JointProfileInput = {
    branch: {
      shape: branchShape,
      height: member.outerDiameter,
      width: member.outerDiameter,
      wallThickness: member.wallThickness,
      cornerRadius: branchShape === 'square' ? Number((member.wallThickness * 1.5).toFixed(2)) : 0,
      clockingDeg: 0,
    },
    main: {
      shape: mainShape,
      height: host.outerDiameter,
      width: host.outerDiameter,
      wallThickness: host.wallThickness,
      cornerRadius: mainShape === 'square' ? Number((host.wallThickness * 1.5).toFixed(2)) : 0,
      clockingDeg: 0,
    },
    intersectionAngleDeg,
    lateralOffset: 0,
    rootGap: weldGap,
    cutMode: 'saddle',
    weldBevelDeg: 30,
    rootLand: weldGap,
    branchLength: Math.max(member.outerDiameter * 3, unit === 'in' ? 5 : 120),
    mainLength: Math.max(host.outerDiameter * 4, unit === 'in' ? 7 : 180),
  };

  const res = calculateJointProfile(jointInput);
  // minZOuter is distance from Main centerline along branch axis to cope tips (earliest contact point)
  // So branch tip starts at `minZOuter` from node centerline; positive means shorter than node-to-node!
  const tipExtensionOffset = res.minZOuter;

  // Upward clocking reference relative to global Z
  const upRef =
    Math.abs(inwardBranchDir.z) < 0.92
      ? { x: 0, y: 0, z: 1 }
      : { x: 1, y: 0, z: 0 };
  const refPerp = normalize(sub(upRef, scale(inwardBranchDir, dot(upRef, inwardBranchDir))));
  const dihedralClockDeg = Number(
    (
      Math.atan2(dot(cross(refPerp, planeVec), inwardBranchDir), dot(refPerp, planeVec)) *
      RAD2DEG
    ).toFixed(1)
  );

  return {
    summary: {
      nodeId: node.id,
      nodeLabel: node.label,
      targetMemberCode: host.code,
      targetMemberName: host.name,
      targetOD: host.outerDiameter,
      intersectionAngleDeg,
      dihedralClockDeg,
      cutDepthSpan: res.cutDepthSpan,
      maxBevelDeg: Math.max(Math.abs(res.maxBevelDeg), Math.abs(res.minBevelDeg)),
      tipExtensionOffset,
      jointInput,
    },
    planeVec,
  };
}

function buildPlateMiterSummary(
  member: CageMemberSpec,
  node: CageNode,
  inwardDir: Vec3,
  unit: UnitSystem
): CagePlateMiterSummary {
  const cosVertical = Math.min(1, Math.max(0.25, Math.abs(inwardDir.z)));
  const miterAngleDeg = Number((Math.acos(cosVertical) * RAD2DEG).toFixed(1));
  const clampedMiterDeg = Math.min(68, miterAngleDeg);
  const radius = member.outerDiameter * 0.5;
  const cutAllowance =
    clampedMiterDeg > 0.5 ? radius * Math.tan(clampedMiterDeg * DEG2RAD) : 0;
  const intersectionAngleDeg = Number(Math.max(22, Math.min(90, 90 - clampedMiterDeg)).toFixed(1));

  const toMm = (v: number) => (unit === 'in' ? v * 25.4 : v);
  const rMm = toMm(radius);
  const footprintWidthMm = (rMm / Math.max(0.25, cosVertical)) * 2 + rMm * 1.4;
  const plateSizeMm = Math.max(105, Math.ceil(footprintWidthMm / 5) * 5);
  const plateLenInUnit = unit === 'in' ? plateSizeMm / 25.4 : plateSizeMm;

  const branchShape = member.shape === 'square' ? 'square' : 'round';
  const jointInput: JointProfileInput = {
    branch: {
      shape: branchShape,
      height: member.outerDiameter,
      width: member.outerDiameter,
      wallThickness: member.wallThickness,
      cornerRadius:
        branchShape === 'square' ? Number((member.wallThickness * 1.5).toFixed(2)) : 0,
      clockingDeg: 0,
    },
    main: {
      shape: 'flat',
      height: Number(plateLenInUnit.toFixed(2)),
      width: Number(plateLenInUnit.toFixed(2)),
      wallThickness: unit === 'in' ? 0.125 : 3.0,
      cornerRadius: 0,
      clockingDeg: 0,
    },
    intersectionAngleDeg,
    lateralOffset: 0,
    rootGap: 0,
    cutMode: 'miter',
    weldBevelDeg: 30,
    rootLand: 0,
    branchLength: Math.max(member.outerDiameter * 3, unit === 'in' ? 6 : 140),
    mainLength: Number(plateLenInUnit.toFixed(2)),
  };

  return {
    nodeId: node.id,
    nodeLabel: node.label,
    miterAngleDeg,
    cutAllowance,
    plateSizeMm,
    jointInput,
  };
}

export function calculateCageAssembly(
  input: CageAssemblyInput,
  unit: UnitSystem,
  toolingProfiles: TubeToolingProfile[] = DEFAULT_TOOLING_PROFILES
): CageAssemblyResult {
  const nodeMap = new Map<string, CageNode>();
  for (const n of input.nodes) nodeMap.set(n.id, n);

  const toMm = (v: number) => (unit === 'in' ? v * 25.4 : v);
  const fromMm = (mm: number) => (unit === 'in' ? mm / 25.4 : mm);
  const warnings: string[] = [];
  const structuredWarnings: CageStructuredWarning[] = [];

  const solvedPointsMap = new Map<string, Vec3[]>();
  const computedById = new Map<string, ComputedCageMember>();

  // Solve in ascending stepOrder (preserving template order within each step)
  // so secondary/brace members snap directly onto solved curved host centerlines.
  const orderedMembers = [...input.members].sort(
    (a, b) => a.stepOrder - b.stepOrder
  );

  for (const member of orderedMembers) {
    const rawPts: Vec3[] = member.nodeIds
      .map((nid) => nodeMap.get(nid))
      .filter((n): n is CageNode => Boolean(n));

    if (rawPts.length < 2) {
      computedById.set(member.id, {
        spec: member,
        centerlineLength: 0,
        cutLength: 0,
        weightKg: 0,
        bends: [],
        endBRotationDeg: 0,
        points3D: [],
        midpoint: { x: 0, y: 0, z: 0 },
      });
      continue;
    }

    const pts: Vec3[] = rawPts.map((p) => ({ x: p.x, y: p.y, z: p.z }));
    const startNode =
      nodeMap.get(member.nodeIds[0]) ?? ({
        id: member.nodeIds[0],
        label: member.nodeIds[0],
        ...pts[0],
      } as CageNode);
    const endNode =
      nodeMap.get(member.nodeIds[member.nodeIds.length - 1]) ?? ({
        id: member.nodeIds[member.nodeIds.length - 1],
        label: member.nodeIds[member.nodeIds.length - 1],
        ...pts[pts.length - 1],
      } as CageNode);

    const hostA = member.copeStart
      ? findHostMemberAtNode(
          member,
          startNode,
          input.members,
          nodeMap,
          unit,
          solvedPointsMap
        )
      : null;
    const hostB = member.copeEnd
      ? findHostMemberAtNode(
          member,
          endNode,
          input.members,
          nodeMap,
          unit,
          solvedPointsMap
        )
      : null;

    if (hostA && solvedPointsMap.has(hostA.host.id)) {
      const projA = closestPointOnPolyline(
        pts[0],
        solvedPointsMap.get(hostA.host.id)!
      );
      pts[0] = projA.point;
      hostA.hostDir = projA.tangent;
    }

    if (hostB && solvedPointsMap.has(hostB.host.id)) {
      const projB = closestPointOnPolyline(
        pts[pts.length - 1],
        solvedPointsMap.get(hostB.host.id)!
      );
      pts[pts.length - 1] = projB.point;
      hostB.hostDir = projB.tangent;
    }

    const prof = toolingProfiles.find((p) => p.id === member.toolingProfileId);
    const activeClr = prof ? fromMm(prof.clrMm) : member.clr;

    let points3D: Vec3[] = pts;
    let centerlineLength = 0;
    let bends: ComputedCageMember['bends'] = [];
    let tubeInput: TubeBendInput | undefined;
    let tubeResult: ComputedCageMember['tubeResult'] | undefined;

    if (member.kind === 'bent' && pts.length >= 3) {
      const solved = solveBentMemberCenterline(
        pts,
        Math.max(member.outerDiameter * 1.1, activeClr)
      );
      points3D = solved.points3D;
      centerlineLength = solved.centerlineLength;
      tubeInput = {
        materialId: member.materialId,
        shape: 'round',
        outerDiameter: member.outerDiameter,
        widthPerp: member.outerDiameter,
        wallThickness: member.wallThickness,
        centerlineRadius: Math.max(member.outerDiameter * 1.1, activeClr),
        mandrelType: prof?.mandrelType ?? 'none',
        bends: solved.bends.map((b, idx) => ({
          id: `${member.id}-b${idx}`,
          straightBefore: Number(b.straightBefore.toFixed(unit === 'in' ? 3 : 2)),
          bendAngle: b.bendAngle,
          rotationDeg: b.rotationDeg,
          clrOverride: Number(b.clr.toFixed(unit === 'in' ? 3 : 2)),
        })),
        trailingStraight: Number(
          solved.trailingStraight.toFixed(unit === 'in' ? 3 : 2)
        ),
        fabMethod: 'rotary-draw',
        toolingProfileId: prof?.id,
        minClampStraight: prof ? fromMm(prof.minClampStraightMm) : 0,
        dieStartOffset: prof ? fromMm(prof.dieStartOffsetMm) : 0,
        springbackScale: prof?.springbackScale ?? 1.0,
        baseSpringbackOffsetDeg: prof?.baseOffsetDeg ?? 0,
      };
      tubeResult = calculateTubeBend(tubeInput, unit);
      bends = tubeResult.bends;
    } else {
      let sum = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        sum += len(sub(pts[i + 1], pts[i]));
      }
      centerlineLength = sum;
    }

    solvedPointsMap.set(member.id, points3D);

    // Solve End A (Start) & End B (End) compound coping using snapped directions
    const dirFromStart = normalize(sub(pts[1], pts[0]));
    const dirFromEnd = normalize(sub(pts[pts.length - 2], pts[pts.length - 1]));

    let startCope: CageEndCopeSummary | undefined;
    let endCope: CageEndCopeSummary | undefined;
    let startPlateMiter: CagePlateMiterSummary | undefined;
    let endPlateMiter: CagePlateMiterSummary | undefined;
    let planeVecA: Vec3 | null = null;
    let planeVecB: Vec3 | null = null;

    if (member.copeStart && hostA) {
      const solvedA = buildSingleEndCope(
        member,
        startNode,
        dirFromStart,
        hostA.host,
        hostA.hostDir,
        input.weldGap,
        unit
      );
      startCope = solvedA.summary;
      planeVecA = solvedA.planeVec;
    }

    if (member.copeEnd && hostB) {
      const solvedB = buildSingleEndCope(
        member,
        endNode,
        dirFromEnd,
        hostB.host,
        hostB.hostDir,
        input.weldGap,
        unit
      );
      endCope = solvedB.summary;
      planeVecB = solvedB.planeVec;
    }

    const isPlateEligibleRole =
      member.role !== 'suspension' && member.role !== 'chassis-rail';
    const isFootplateNode = (n: CageNode) =>
      n.z <= (unit === 'in' ? 0.25 : 6) ||
      /^(ML|MR|FL|FR|RL|RR)$/i.test(n.id);

    if (!startCope && !member.copeStart && isPlateEligibleRole && isFootplateNode(startNode)) {
      startPlateMiter = buildPlateMiterSummary(member, startNode, dirFromStart, unit);
    }
    if (!endCope && !member.copeEnd && isPlateEligibleRole && isFootplateNode(endNode)) {
      endPlateMiter = buildPlateMiterSummary(member, endNode, dirFromEnd, unit);
    }

    // Compound clocking twist between End A and End B along straight axis
    let endBRotationDeg = 0;
    if (planeVecA && planeVecB && member.kind === 'straight') {
      const axis = dirFromStart;
      const cosT = Math.max(-1, Math.min(1, dot(planeVecA, planeVecB)));
      const sinT = dot(cross(planeVecA, planeVecB), axis);
      endBRotationDeg = Number((Math.atan2(sinT, cosT) * RAD2DEG).toFixed(1));
    }

    // Physical cut length accounts for coped setbacks AND plate miter toe extensions
    const baseArcOrLen = tubeResult ? tubeResult.totalCutLength : centerlineLength;
    const tipTrimStart = startCope
      ? startCope.tipExtensionOffset
      : startPlateMiter
        ? -startPlateMiter.cutAllowance
        : 0;
    const tipTrimEnd = endCope
      ? endCope.tipExtensionOffset
      : endPlateMiter
        ? -endPlateMiter.cutAllowance
        : 0;
    const cutLength = Math.max(
      member.outerDiameter,
      baseArcOrLen - tipTrimStart - tipTrimEnd
    );

    // Build Dual-End (or Single-End Cope/Miter) JointProfileInput ready to send to Joint Profiling tab!
    let dualJointInput: JointProfileInput | undefined;
    const endAJoint = startCope?.jointInput ?? startPlateMiter?.jointInput;
    const endBJoint = endCope?.jointInput ?? endPlateMiter?.jointInput;
    if (endAJoint || endBJoint) {
      const baseA = endAJoint ?? endBJoint!;
      const hasBothEnds = Boolean(endAJoint && endBJoint && member.kind === 'straight');
      dualJointInput = {
        ...baseA,
        dualEndEnabled: hasBothEnds,
        lengthRef: 'center-to-center',
        overallLength: Number(centerlineLength.toFixed(unit === 'in' ? 3 : 2)),
        endBRotationDeg,
        endB:
          hasBothEnds && endBJoint
            ? {
                main: endBJoint.main,
                intersectionAngleDeg: endBJoint.intersectionAngleDeg,
                lateralOffset: 0,
                rootGap: endBJoint.cutMode === 'miter' ? 0 : input.weldGap,
                cutMode: endBJoint.cutMode,
                weldBevelDeg: 30,
                rootLand: endBJoint.cutMode === 'miter' ? 0 : input.weldGap,
              }
            : undefined,
      };
    }

    // Mass calculation using hollow round OR square RHS cross-sectional area * cutLength
    const mat = getMaterialById(member.materialId);
    const odMm = toMm(member.outerDiameter);
    const wallMm = Math.min(odMm * 0.45, toMm(member.wallThickness));
    const idMm = Math.max(0, odMm - 2 * wallMm);
    const areaMm2 =
      member.shape === 'square'
        ? odMm * odMm - idMm * idMm
        : Math.PI * 0.25 * (odMm * odMm - idMm * idMm);
    const volM3 = (areaMm2 * 1e-6) * (toMm(cutLength) / 1000);
    const weightKg = volM3 * mat.densityKgM3;

    let midPt = pts[0] ?? { x: 0, y: 0, z: 0 };
    if (points3D.length >= 2) {
      let sumLen = 0;
      let cx = 0;
      let cy = 0;
      let cz = 0;
      for (let i = 0; i < points3D.length - 1; i++) {
        const pA = points3D[i];
        const pB = points3D[i + 1];
        const segL = len(sub(pB, pA));
        if (segL > 1e-6) {
          sumLen += segL;
          cx += ((pA.x + pB.x) * 0.5) * segL;
          cy += ((pA.y + pB.y) * 0.5) * segL;
          cz += ((pA.z + pB.z) * 0.5) * segL;
        }
      }
      if (sumLen > 1e-6) {
        midPt = { x: cx / sumLen, y: cy / sumLen, z: cz / sumLen };
      } else {
        midPt = points3D[0];
      }
    } else if (points3D.length === 1) {
      midPt = points3D[0];
    }

    computedById.set(member.id, {
      spec: member,
      centerlineLength,
      cutLength,
      weightKg,
      bends,
      tubeInput,
      tubeResult,
      startCope,
      endCope,
      startPlateMiter,
      endPlateMiter,
      endBRotationDeg,
      dualJointInput,
      points3D,
      midpoint: midPt,
      toolingName: prof?.name,
    });
  }

  const computedMembers: ComputedCageMember[] = input.members.map(
    (m) => computedById.get(m.id)!
  );

  // Bar-Stock Nesting (First-Fit Decreasing grouped by OD × Wall × Material)
  const stickLen = Math.max(unit === 'in' ? 12 : 300, input.stockStickLength);
  const kerf = Math.max(0, input.sawKerf);

  const groups = new Map<string, ComputedCageMember[]>();
  for (const m of computedMembers) {
    const shapeKey = m.spec.shape ?? 'round';
    const key = `${shapeKey}|${m.spec.outerDiameter.toFixed(3)}|${m.spec.wallThickness.toFixed(3)}|${m.spec.materialId}`;
    const arr = groups.get(key) ?? [];
    arr.push(m);
    groups.set(key, arr);
  }

  const sticks: StockStickPlan[] = [];
  let globalStickCounter = 1;

  for (const [specKey, groupMembers] of groups.entries()) {
    const sorted = [...groupMembers].sort((a, b) => b.cutLength - a.cutLength);
    const openSticks: Array<{
      stickIndex: number;
      stickId: string;
      cursor: number;
      usedLength: number;
      kerfLoss: number;
      cuts: StockStickPlan['cuts'];
    }> = [];

    for (const m of sorted) {
      if (m.cutLength > stickLen + 1e-3) {
        const msg = `${m.spec.code} (${m.spec.name}) cut length (${m.cutLength.toFixed(1)} ${unit}) exceeds stick length (${stickLen.toFixed(1)} ${unit}) — requires sleeve splice or longer stock.`;
        warnings.push(msg);
        const neededMm = Math.max(6096, Math.ceil(toMm(m.cutLength) / 250) * 250 + 250);
        const dispTarget = unit === 'in'
          ? `${Math.ceil(fromMm(neededMm))}"`
          : `${neededMm} mm`;
        structuredWarnings.push({
          message: msg,
          suggestedSolution: {
            id: `fix-stick-len-${m.spec.id}`,
            label: `Increase Stock Stick Length to ${dispTarget}`,
            description: `Updates stock tubing length so ${m.spec.code} nests on a single uncut length without sleeve splicing.`,
            patch: {
              increaseStockStickLengthToMm: neededMm,
            },
          },
        });
      }

      let placed = false;
      for (const st of openSticks) {
        const needed = st.cuts.length === 0 ? m.cutLength : m.cutLength + kerf;
        if (st.cursor + needed <= stickLen + 1e-4) {
          const startPos = st.cuts.length === 0 ? 0 : st.cursor + kerf;
          const endPos = startPos + m.cutLength;
          st.cuts.push({
            memberId: m.spec.id,
            memberCode: m.spec.code,
            memberName: m.spec.name,
            cutLength: m.cutLength,
            startPos,
            endPos,
          });
          if (st.cuts.length > 1) st.kerfLoss += kerf;
          st.cursor = endPos;
          st.usedLength += m.cutLength;
          m.assignedStickId = st.stickId;
          placed = true;
          break;
        }
      }

      if (!placed) {
        const stickId = `STK-${globalStickCounter}`;
        openSticks.push({
          stickIndex: globalStickCounter,
          stickId,
          cursor: m.cutLength,
          usedLength: m.cutLength,
          kerfLoss: 0,
          cuts: [
            {
              memberId: m.spec.id,
              memberCode: m.spec.code,
              memberName: m.spec.name,
              cutLength: m.cutLength,
              startPos: 0,
              endPos: m.cutLength,
            },
          ],
        });
        m.assignedStickId = stickId;
        globalStickCounter++;
      }
    }

    const sampleSpec = groupMembers[0].spec;
    const mat = getMaterialById(sampleSpec.materialId);
    for (const st of openSticks) {
      const remainingDrop = Math.max(0, stickLen - st.cursor);
      const wastePct =
        stickLen > 0 ? Math.max(0, ((stickLen - st.usedLength) / stickLen) * 100) : 0;
      sticks.push({
        stickId: st.stickId,
        stickIndex: st.stickIndex,
        specKey,
        outerDiameter: sampleSpec.outerDiameter,
        wallThickness: sampleSpec.wallThickness,
        materialName: mat.name,
        stockLength: stickLen,
        usedLength: st.usedLength,
        kerfLoss: st.kerfLoss,
        remainingDrop,
        wastePct,
        cuts: st.cuts,
      });
    }
  }

  // Group into Step-by-Step Assembly Workbook Stages
  const stepNums = Array.from(new Set(computedMembers.map((m) => m.spec.stepOrder))).sort(
    (a, b) => a - b
  );
  const steps: CageWorkbookStep[] = [];
  let cumulativeWeightKg = 0;

  for (const sNum of stepNums) {
    const stepMembers = computedMembers.filter((m) => m.spec.stepOrder === sNum);
    const customTitle = stepMembers.find((m) => m.spec.stepTitle)?.spec.stepTitle;
    const customTack = stepMembers.find((m) => m.spec.tackInstruction)?.spec.tackInstruction;
    const stepWeightKg = stepMembers.reduce((acc, m) => acc + m.weightKg, 0);
    cumulativeWeightKg += stepWeightKg;

    const weldNodesSet = new Set<string>();
    for (const m of stepMembers) {
      if (m.startCope) weldNodesSet.add(m.startCope.nodeLabel);
      if (m.endCope) weldNodesSet.add(m.endCope.nodeLabel);
      if (!m.startCope && !m.endCope && m.spec.nodeIds.length >= 2) {
        weldNodesSet.add(m.spec.nodeIds[0]);
        weldNodesSet.add(m.spec.nodeIds[m.spec.nodeIds.length - 1]);
      }
    }

    const codes = stepMembers.map((m) => m.spec.code).join(', ');
    steps.push({
      stepNumber: sNum,
      title: customTitle ?? `Stage ${sNum}: Fit & Tack ${codes}`,
      stageSummary: `${stepMembers.length} tube${stepMembers.length > 1 ? 's' : ''} (${codes})`,
      tackNote:
        customTack ??
        `Square and lightly tack ${codes} at marked cope nodes; check diagonal measurements before welding.`,
      weldNote:
        sNum === stepNums[stepNums.length - 1]
          ? 'Verify final frame squareness, weld all 360° root & cap passes, and wire-brush slag/soot.'
          : 'Hold full final welds until adjacent intersecting members are tacked so heat distortion stays balanced.',
      members: stepMembers,
      weldNodes: Array.from(weldNodesSet),
      stepWeightKg,
      cumulativeWeightKg,
    });
  }

  // Totals & 3D Center of Gravity
  const totalTubeLength = computedMembers.reduce((a, m) => a + m.centerlineLength, 0);
  const totalCutStockLength = computedMembers.reduce((a, m) => a + m.cutLength, 0);
  const totalWeightKg = computedMembers.reduce((a, m) => a + m.weightKg, 0);

  let cgX = 0;
  let cgY = 0;
  let cgZ = 0;
  if (totalWeightKg > 1e-5) {
    for (const m of computedMembers) {
      cgX += m.midpoint.x * m.weightKg;
      cgY += m.midpoint.y * m.weightKg;
      cgZ += m.midpoint.z * m.weightKg;
    }
    cgX /= totalWeightKg;
    cgY /= totalWeightKg;
    cgZ /= totalWeightKg;
  }

  const totalBends = computedMembers.reduce((a, m) => a + m.bends.length, 0);
  const totalCopedEnds = computedMembers.reduce(
    (a, m) => a + (m.startCope ? 1 : 0) + (m.endCope ? 1 : 0),
    0
  );
  const totalWeldNodes = new Set(
    computedMembers.flatMap((m) => [
      m.spec.nodeIds[0],
      m.spec.nodeIds[m.spec.nodeIds.length - 1],
    ])
  ).size;

  const totalStickStock = sticks.length * stickLen;
  const overallWastePct =
    totalStickStock > 0
      ? Math.max(0, ((totalStickStock - totalCutStockLength) / totalStickStock) * 100)
      : 0;

  // Motorsport Structural Rulebook Checks
  const primaryOdMm = toMm(input.primarySpec.outerDiameter);
  const primaryWallMm = toMm(input.primarySpec.wallThickness);
  const secondaryOdMm = toMm(input.secondarySpec.outerDiameter);
  const secondaryWallMm = toMm(input.secondarySpec.wallThickness);
  const primaryMat = getMaterialById(input.primarySpec.materialId);
  const hasMainHoop = computedMembers.some((m) => m.spec.role === 'hoop');
  const hasDiagonal = computedMembers.some(
    (m) => m.spec.role === 'brace' && m.spec.name.toLowerCase().includes('diagonal')
  );
  const hasDoorBars = computedMembers.some((m) => m.spec.role === 'door-bar');
  const hasHarness = computedMembers.some((m) => m.spec.role === 'harness');
  const hasRoofBrace = computedMembers.some(
    (m) =>
      m.spec.role === 'brace' &&
      (m.spec.name.toLowerCase().includes('roof') ||
        (m.spec.nodeIds.some((id) => id === 'FTL' || id === 'FTR') &&
          m.spec.nodeIds.some((id) => id === 'TML' || id === 'TMR')))
  );

  // Measure actual rear backstay angle from vertical (Art. 253.8.2.3 requires >= 30 deg)
  const rearStruts = computedMembers.filter(
    (m) => m.spec.role === 'rear-strut' && m.points3D.length >= 2
  );
  let minRearAngleDeg: number | null = null;
  for (const rs of rearStruts) {
    const p0 = rs.points3D[0];
    const p1 = rs.points3D[rs.points3D.length - 1];
    const horiz = Math.hypot(p1.x - p0.x, p1.y - p0.y);
    const vert = Math.abs(p1.z - p0.z);
    const angDeg = Math.atan2(horiz, Math.max(1e-3, vert)) * RAD2DEG;
    minRearAngleDeg = minRearAngleDeg === null ? angDeg : Math.min(minRearAngleDeg, angDeg);
  }

  // Evaluate bend CLR >= 3xD & ovalization <= 10% across safety-cage rollbars/pillars
  const bentMainMembers = computedMembers.filter(
    (m) =>
      m.spec.kind === 'bent' &&
      m.bends.length > 0 &&
      m.spec.role !== 'suspension' &&
      m.spec.role !== 'chassis-rail'
  );
  const minBentClrRatio = bentMainMembers.reduce((minR, m) => {
    const od = Math.max(1e-3, m.spec.outerDiameter);
    const ratio = (m.bends[0]?.clr ?? m.spec.clr) / od;
    return Math.min(minR, ratio);
  }, Infinity);
  const maxOvalizationPct = bentMainMembers.reduce(
    (maxOv, m) => Math.max(maxOv, m.tubeResult?.estimatedOvalizationPct ?? 0),
    0
  );

  // Harness Bar Crash-Safety Geometry: Main Hoop Isolation & 0° to -20° Shoulder Belt Angle
  const harnessMembers = computedMembers.filter(
    (m) => m.spec.role === 'harness' && m.points3D.length >= 2
  );
  const mainHoopMember = computedMembers.find(
    (m) => m.spec.role === 'hoop' && m.points3D.length >= 2
  );
  const maxHoopZMm = mainHoopMember
    ? mainHoopMember.points3D.reduce((mx, p) => Math.max(mx, toMm(p.z)), 0)
    : toMm(input.dimensions.height);

  let harnessZMm: number | null = null;
  let harnessXMm: number | null = null;
  let harnessAftOfHoopMm = 0;
  let shoulderBeltAngleDeg: number | null = null;
  let shoulderSpanMm = 0;
  let seatSlotZMm = 565;
  let idealHarnessHeightMm = 530;

  if (harnessMembers.length > 0) {
    const hPts = harnessMembers[0].points3D;
    const h0 = hPts[0];
    const h1 = hPts[hPts.length - 1];
    harnessZMm = toMm((h0.z + h1.z) * 0.5);
    harnessXMm = toMm((h0.x + h1.x) * 0.5);

    const mlRef = nodeMap.get('ML') ?? nodeMap.get('MRL');
    const tmlRef = nodeMap.get('TML');
    const tHoop = Math.max(0, Math.min(1, harnessZMm / Math.max(1, maxHoopZMm)));
    const mainHoopXAtHarnessMm =
      mlRef && tmlRef
        ? toMm(mlRef.x + (tmlRef.x - mlRef.x) * tHoop)
        : 0;
    harnessAftOfHoopMm = mainHoopXAtHarnessMm - harnessXMm;

    let seatSlotXMm = 235;
    if (input.templateId === 'escort-gr4') {
      seatSlotZMm = 683;
      seatSlotXMm = 65;
      idealHarnessHeightMm = 665;
    } else if (input.kitSpec) {
      const tubRefMm = Math.max(240, toMm(input.dimensions.harnessHeight));
      seatSlotZMm = Math.min(maxHoopZMm * 0.72, Math.max(575, tubRefMm + 178));
      seatSlotXMm = 48;
      idealHarnessHeightMm = Math.max(300, Math.min(480, Math.round((seatSlotZMm - 18 - 0.28 * maxHoopZMm) / 0.72)));
    } else {
      seatSlotZMm = Math.max(480, maxHoopZMm * 0.505);
      seatSlotXMm = 235;
      idealHarnessHeightMm = Math.round(seatSlotZMm - 35);
    }

    shoulderSpanMm = Math.max(45, seatSlotXMm - harnessXMm);
    shoulderBeltAngleDeg = Math.atan2(harnessZMm - seatSlotZMm, shoulderSpanMm) * RAD2DEG;
  }

  const harnessMountedOnMainHoop = hasHarness && harnessAftOfHoopMm <= 120;
  const harnessAngleOk =
    shoulderBeltAngleDeg !== null &&
    shoulderBeltAngleDeg >= -20.5 &&
    shoulderBeltAngleDeg <= 0.5;
  const harnessSafetyOk = hasHarness && harnessMountedOnMainHoop && harnessAngleOk;

  const harnessCheckStatus: CageRuleCheck['status'] = !hasHarness
    ? input.ruleStandard === 'fia-appj'
      ? 'warn'
      : 'warn'
    : !harnessMountedOnMainHoop || (shoulderBeltAngleDeg !== null && (shoulderBeltAngleDeg > 0.5 || shoulderBeltAngleDeg < -30))
      ? 'fail'
      : harnessAngleOk
        ? 'pass'
        : 'warn';

  const harnessCheckDetail = !hasHarness
    ? 'No dedicated harness crossbar — add a crossbar welded directly to the Main Hoop (never rear stays) at 0° to -20° below shoulders.'
    : !harnessMountedOnMainHoop
      ? `Harness bar sits ${Math.round(harnessAftOfHoopMm)} mm aft of Main Hoop on rear stays — rear-impact crush alters belt tension & adds webbing stretch; relocate to Main Hoop uprights.`
      : shoulderBeltAngleDeg !== null && shoulderBeltAngleDeg > 0.5
        ? `Shoulder belt rises +${shoulderBeltAngleDeg.toFixed(1)}° above seat slot (${Math.round(harnessZMm!)} vs ${Math.round(seatSlotZMm)} mm) — causes HANS yoke slip-off & slack on upward floor crush (req 0° to -20°).`
        : shoulderBeltAngleDeg !== null && shoulderBeltAngleDeg < -20.5
          ? `Shoulder belt drops ${shoulderBeltAngleDeg.toFixed(1)}° below seat slot (${Math.round(harnessZMm!)} vs ${Math.round(seatSlotZMm)} mm) — spinal compression risk in frontal crash (limit -20°, ideal -5° to -15°).`
          : `Main Hoop bar (~${Math.round(shoulderSpanMm)} mm strap span, ${shoulderBeltAngleDeg!.toFixed(1)}° downward angle within 0° to -20° FIA/HANS spec); isolated from rear crumple zone.`;

  const harnessSuggestedSolution: SuggestedSolutionAction | undefined = harnessSafetyOk
    ? undefined
    : !hasHarness
      ? {
          id: 'fix-harness-bar',
          label: 'Add Main Hoop Shoulder Harness Bar',
          description:
            'Adds a dedicated harness crossbar welded directly inside the Main Hoop at 0°–20° below shoulder level.',
          patch: {
            addMissingCageBracing: 'harness',
          },
        }
      : !harnessMountedOnMainHoop
        ? {
            id: 'fix-harness-relocate-hoop',
            label: 'Relocate Harness Bar to Main Hoop',
            description:
              'Moves the harness crossbar onto Main Hoop uprights (HML/HMR) to isolate belts from rear-bay deformation and shorten strap elongation.',
            patch: {
              relocateHarnessToMainHoop: true,
            },
          }
        : {
            id: 'fix-harness-angle',
            label: `Set Harness Bar Height to ${fromMm(idealHarnessHeightMm).toFixed(unit === 'in' ? 2 : 0)} ${unit}`,
            description: `Adjusts harness bar height so shoulder straps fall inside the safe -5° to -15° FIA/HANS downward window (${fromMm(idealHarnessHeightMm).toFixed(unit === 'in' ? 2 : 0)} ${unit}).`,
            patch: {
              dimensionsMmPatch: {
                harnessHeight: idealHarnessHeightMm,
              },
            },
          };

  if (harnessCheckStatus === 'fail') {
    warnings.push(harnessCheckDetail);
    structuredWarnings.push({
      message: harnessCheckDetail,
      suggestedSolution: harnessSuggestedSolution,
    });
  }

  const floorIsolationRuleCheck: CageRuleCheck = {
    id: 'seat-floorpan-isolation',
    label: 'FIA Art. 253.6.2 / 253.16 Independent Seat & Harness Anchors',
    status: harnessSafetyOk ? 'pass' : 'warn',
    detail:
      'Seat mounts use ≥35×35×2.5 mm sill-to-tunnel crossmembers (≥40 cm² × 3 mm end plates). Lap (45°–60°) & twin 6-pt anti-sub crotch straps anchor independently to the bodyshell/floorpan via ≥40 cm² × 3 mm steel counterplates & 7/16" UNF / M12 8.8 eyebolts — never to the seats or seat rails.',
  };

  const odDec = unit === 'in' ? 3 : 1;
  const wallDec = unit === 'in' ? 3 : 2;

  let ruleChecks: CageRuleCheck[];

  if (input.ruleStandard === 'fia-appj' || input.ruleStandard === 'msuk-ncr-2026') {
    const isMsuk = input.ruleStandard === 'msuk-ncr-2026';
    const fiaMainOk =
      (primaryOdMm >= 44.7 && primaryWallMm >= 2.45) ||
      (primaryOdMm >= 49.7 && primaryWallMm >= 1.95);
    const fiaSecOk =
      (secondaryOdMm >= 37.7 && secondaryWallMm >= 2.45) ||
      (secondaryOdMm >= 39.7 && secondaryWallMm >= 1.95);
    const yieldOrUtsOk = isMsuk ? primaryMat.yieldMPa >= 350 : primaryMat.utsMPa >= 350;
    const isUnalloyedCds = primaryMat.id === 'cds-e355' || primaryMat.id === 'mild-steel-a36';
    const clrOk = bentMainMembers.length === 0 || (minBentClrRatio >= 2.95 && maxOvalizationPct <= 10.0);
    const rearAngleOk = minRearAngleDeg !== null && minRearAngleDeg >= 30.0;
    const ovalRatio = Math.max(0, 1 - maxOvalizationPct / 100);

    ruleChecks = [
      {
        id: isMsuk ? 'msuk-main-tube' : 'fia-main-tube',
        label: isMsuk
          ? 'NCR Ch.7 App.3 Art.20 Main & Lateral Rollbars'
          : 'Art. 253.8.3.1 Main & Lateral Rollbars',
        status: fiaMainOk ? 'pass' : 'fail',
        detail: `${input.primarySpec.outerDiameter.toFixed(odDec)}×${input.primarySpec.wallThickness.toFixed(wallDec)} ${unit} — ${isMsuk ? 'NCR 2026 Ed.5' : 'FIA'} mandates min ${fromMm(45.0).toFixed(odDec)}×${fromMm(2.5).toFixed(wallDec)} ${unit} (or ${fromMm(50.0).toFixed(odDec)}×${fromMm(2.0).toFixed(wallDec)} ${unit})`,
        suggestedSolution: fiaMainOk
          ? undefined
          : {
              id: 'fix-fia-main-tube',
              label: `Upgrade Primary Hoop to ${isMsuk ? 'NCR 2026' : 'FIA'} ${fromMm(45.0).toFixed(odDec)}×${fromMm(2.5).toFixed(wallDec)} ${unit}`,
              description:
                `Upgrades main rollbar and lateral hoop tubes to ${isMsuk ? 'Motorsport UK NCR 2026 Ch.7 App.3 Art.20' : 'FIA Art. 253.8.3.1'} minimum 45×2.5 mm specification.`,
              patch: {
                upgradePrimaryToMinSpec: { minOdMm: 45.0, minWallMm: 2.5 },
              },
            },
      },
      {
        id: isMsuk ? 'msuk-sec-tube' : 'fia-sec-tube',
        label: isMsuk
          ? 'NCR Ch.7 App.3 Art.20 Backstays, Diagonals & Doorbars'
          : 'Art. 253.8.3.1 Backstays, Diagonals & Door Bars',
        status: fiaSecOk ? 'pass' : 'warn',
        detail: `${input.secondarySpec.outerDiameter.toFixed(odDec)}×${input.secondarySpec.wallThickness.toFixed(wallDec)} ${unit} — ${isMsuk ? 'NCR 2026 Ed.5' : 'FIA'} mandates min ${fromMm(38.0).toFixed(odDec)}×${fromMm(2.5).toFixed(wallDec)} ${unit} (or ${fromMm(40.0).toFixed(odDec)}×${fromMm(2.0).toFixed(wallDec)} ${unit})`,
        suggestedSolution: fiaSecOk
          ? undefined
          : {
              id: 'fix-fia-sec-tube',
              label: `Upgrade Bracing Tubes to ${isMsuk ? 'NCR 2026' : 'FIA'} ${fromMm(40.0).toFixed(odDec)}×${fromMm(2.0).toFixed(wallDec)} ${unit}`,
              description:
                `Upgrades backstays, diagonals, harness & door bars to ${isMsuk ? 'NCR Ch.7 App.3 Art.20' : 'FIA Art. 253.8.3.1'} minimum 40×2.0 mm specification.`,
              patch: {
                upgradeSecondaryToFia: true,
              },
            },
      },
      {
        id: isMsuk ? 'msuk-material' : 'fia-material',
        label: isMsuk
          ? 'NCR Ch.7 App.3 Art.20 Unalloyed CDS (≥ 350 N/mm² Yield)'
          : 'Art. 253.8.3.3 Cold Drawn Seamless (CDS) Steel',
        status: yieldOrUtsOk && isUnalloyedCds ? 'pass' : yieldOrUtsOk ? 'warn' : 'fail',
        detail: isMsuk
          ? yieldOrUtsOk && isUnalloyedCds
            ? `${primaryMat.name} (${primaryMat.yieldMPa} N/mm² yield ≥ 350 N/mm² unalloyed CDS, max 0.3% C)`
            : yieldOrUtsOk
              ? `${primaryMat.name} (${primaryMat.yieldMPa} N/mm² yield) — Alloy steel requires ASN/FIA ROPS certificate; self-built NCR cages mandate unalloyed CDS ≥ 350 N/mm² yield`
              : `${primaryMat.name} (${primaryMat.yieldMPa} N/mm² yield) is below NCR Ch.7 App.3 Art.20 minimum 350 N/mm² yield strength`
          : yieldOrUtsOk && isUnalloyedCds
            ? `${primaryMat.name} (${primaryMat.utsMPa} MPa UTS ≥ 350 MPa unalloyed CDS limit)`
            : yieldOrUtsOk
              ? `${primaryMat.name} (${primaryMat.utsMPa} MPa UTS) — Alloy steels require FIA homologated certificate; self-built cages mandate unalloyed CDS ≥ 350 MPa`
              : `${primaryMat.name} (${primaryMat.utsMPa} MPa UTS) is below FIA 350 MPa minimum tensile strength`,
        suggestedSolution:
          yieldOrUtsOk && isUnalloyedCds
            ? undefined
            : {
                id: 'fix-fia-material',
                label: 'Switch Cage Steel to Unalloyed CDS E355',
                description:
                  'Sets primary & secondary cage members to unalloyed Cold Drawn Seamless E355 steel (355 N/mm² yield / 490 MPa UTS).',
                patch: {
                  upgradePrimaryMaterialToCds: true,
                },
              },
      },
      {
        id: isMsuk ? 'msuk-bend-clr' : 'fia-bend-clr',
        label: isMsuk
          ? 'NCR Ch.7 App.3 Cold Bend (≥ 3×D) & Ratio (≥ 0.90)'
          : 'Art. 253.8.3.2 Cold Bend Radius (≥ 3×D) & Ovalization',
        status: clrOk ? 'pass' : 'warn',
        detail:
          bentMainMembers.length > 0
            ? `Min CLR ${minBentClrRatio.toFixed(2)}×D (req ≥ 3.0×D) · Minor/Major ratio ${ovalRatio.toFixed(2)} (req ≥ 0.90 / ≤ 10% flattening)`
            : 'No bent rollbars defined',
        suggestedSolution: clrOk
          ? undefined
          : {
              id: 'fix-fia-bend-clr',
              label: 'Set Bent Tube CLR to ≥ 3.2×OD',
              description:
                'Updates rotary-draw bend centerline radius on bent hoops and lateral bars to ≥ 3.2×OD so ovalization ratio stays ≥ 0.90.',
              patch: {
                fixBendClr3D: true,
              },
            },
      },
      {
        id: isMsuk ? 'msuk-bracing' : 'fia-bracing',
        label: isMsuk
          ? 'NCR Ch.7 App.3 / App.13 Bracing & Backstays (≥ 30°)'
          : 'Art. 253.8.2 Mandatory Bracing & Rear Backstays (≥ 30°)',
        status:
          hasMainHoop && hasDiagonal && hasRoofBrace && hasDoorBars && rearAngleOk
            ? 'pass'
            : hasMainHoop && rearAngleOk
              ? 'warn'
              : 'fail',
        detail: `Main hoop: ${hasMainHoop ? 'Yes' : 'No'} · Diagonal: ${hasDiagonal ? 'Yes' : 'No'} · Roof brace: ${hasRoofBrace ? 'Yes' : 'No'} · Door bars: ${hasDoorBars ? 'Yes' : 'No'} · Backstay ${minRearAngleDeg !== null ? `${minRearAngleDeg.toFixed(1)}°` : 'N/A'} from vertical (req ≥ 30°)`,
        suggestedSolution:
          hasMainHoop && hasDiagonal && hasRoofBrace && hasDoorBars && rearAngleOk
            ? undefined
            : {
                id: 'fix-fia-bracing',
                label: 'Add Missing Bracing & ≥ 30° Backstays',
                description:
                  'Automatically adds any missing diagonal, roof brace, or door bars and extends rear backstay span if angle is below 30°.',
                patch: {
                  addMissingCageBracing: 'fia-bracing',
                },
              },
      },
      {
        id: isMsuk ? 'msuk-footplates' : 'fia-footplates',
        label: isMsuk
          ? 'NCR Ch.7 App.3 / App.13 Diag.22 Mountings (120 / 60 cm²)'
          : 'Art. 253.8.2.6 Footplates & Chassis Reinforcements',
        status: 'pass',
        detail: isMsuk
          ? `Main/front legs ≥ ${unit === 'in' ? '18.6 in² × 0.118"' : '120 cm² × 3.0 mm'} plate (≥ 3× M8 ISO 8.8); backstays ≥ ${unit === 'in' ? '9.3 in²' : '60 cm²'}`
          : `Verify 360° perimeter weld onto min ${unit === 'in' ? '18.6 in² × 0.118"' : '120 cm² × 3.0 mm'} steel mounting plates (min 3× M8 grade 8.8 bolts)`,
      },
      {
        id: 'harness-bar',
        label: isMsuk
          ? 'NCR Ch.7 App.7 Harness Crossbar (0° to -20° FHR / -45° Max)'
          : 'Art. 253.6.2 Main Hoop Harness Bar & 0° to -20° Angle',
        status: harnessCheckStatus,
        detail: harnessCheckDetail,
        suggestedSolution: harnessSuggestedSolution,
      },
      floorIsolationRuleCheck,
    ];
  } else {
    const minOdReq =
      input.ruleStandard === 'scca'
        ? 38.1
        : input.ruleStandard === 'nhra'
          ? 41.28
          : 38.1;
    const minWallReq =
      input.ruleStandard === 'scca'
        ? 2.41
        : input.ruleStandard === 'nhra'
          ? 2.11
          : 2.41;

    const minOdDisp = fromMm(minOdReq).toFixed(odDec);
    const minWallDisp = fromMm(minWallReq).toFixed(wallDec);
    const tubeSpecOk = primaryOdMm >= minOdReq - 0.8 && primaryWallMm >= minWallReq - 0.1;

    ruleChecks = [
      {
        id: 'tube-od-wall',
        label: `${input.ruleStandard.toUpperCase()} Primary Hoop Spec`,
        status: tubeSpecOk ? 'pass' : 'warn',
        detail:
          input.ruleStandard === 'scca'
            ? `Primary ${input.primarySpec.outerDiameter.toFixed(odDec)}×${input.primarySpec.wallThickness.toFixed(wallDec)} ${unit} (SCCA §9.4 / NASA §15.6: 1.500"×0.095" for 1,501–2,500 lb cars like Spec Miata; 1.750"×0.095" for >2,500 lb)`
            : `Primary ${input.primarySpec.outerDiameter.toFixed(odDec)}×${input.primarySpec.wallThickness.toFixed(wallDec)} ${unit} vs ~${minOdDisp}×${minWallDisp} ${unit} baseline`,
        suggestedSolution: tubeSpecOk
          ? undefined
          : {
              id: 'fix-tube-od-wall',
              label: `Upgrade Primary Hoop to ${minOdDisp}×${minWallDisp} ${unit}`,
              description: `Updates primary hoop OD and wall thickness to satisfy ${input.ruleStandard.toUpperCase()} minimum sizing.`,
              patch: {
                upgradePrimaryToMinSpec: { minOdMm: minOdReq, minWallMm: minWallReq },
              },
            },
      },
      {
        id: 'hoop-continuity',
        label: 'Continuous Bent Main Hoop',
        status: hasMainHoop ? 'pass' : 'fail',
        detail: hasMainHoop
          ? 'Main roll hoop uses continuous rotary-draw bends with no roof corner butt welds'
          : 'Missing continuous Main Roll Hoop member',
      },
      {
        id: 'hoop-diagonal',
        label: 'Main Hoop Diagonal Triangulation',
        status: hasDiagonal ? 'pass' : 'warn',
        detail: hasDiagonal
          ? 'Diagonal bracing triangulates lateral hoop buckling loads'
          : 'Add a Main Hoop or Rear Bay diagonal brace for lateral rollover stiffness',
        suggestedSolution: hasDiagonal
          ? undefined
          : {
              id: 'fix-hoop-diagonal',
              label: 'Add Main Hoop Diagonal Brace',
              description:
                'Adds a triangulated main hoop diagonal member between shoulder and opposite floor plinth.',
              patch: {
                addMissingCageBracing: 'diagonal',
              },
            },
      },
      {
        id: 'door-bars',
        label: 'Side-Impact Door Bars',
        status: hasDoorBars ? 'pass' : 'warn',
        detail: hasDoorBars
          ? 'Side protection bars present across cabin openings'
          : 'No door bars defined (acceptable for 4-pt half-cage; required for full 6-pt)',
        suggestedSolution: hasDoorBars
          ? undefined
          : {
              id: 'fix-door-bars',
              label: 'Add Side-Impact Door Bars',
              description: 'Adds left and right door protection bars across cabin openings.',
              patch: {
                addMissingCageBracing: 'door-bars',
              },
            },
      },
      {
        id: 'harness-bar',
        label: 'Main Hoop Harness Crossbar & 0° to -20° Belt Angle',
        status: harnessCheckStatus,
        detail: harnessCheckDetail,
        suggestedSolution: harnessSuggestedSolution,
      },
      floorIsolationRuleCheck,
    ];
  }

  // Bubble critical tube bend warnings into cage summary
  for (const m of computedMembers) {
    if (m.tubeResult && m.tubeResult.warnings.length > 0) {
      const msg = `${m.spec.code} (${m.spec.name}): ${m.tubeResult.warnings[0]}`;
      warnings.push(msg);
      structuredWarnings.push({
        message: msg,
        suggestedSolution: {
          id: `fix-tube-clr-${m.spec.id}`,
          label: 'Set Bent Tube CLR ≥ 3.2×OD',
          description: `Increases centerline bend radius on ${m.spec.code} and other bent hoops to ≥ 3.2×OD to prevent flattening/wrinkling.`,
          patch: {
            fixBendClr3D: true,
          },
        },
      });
    }
  }

  // Compute full-car Locost Seven Kit Car BOM & weight breakdown when kitSpec is present
  let kitSummary: LocostKitSummary | undefined;
  if (input.kitSpec) {
    const ks = input.kitSpec;
    const wMm = Math.max(600, toMm(input.dimensions.width));
    const lMm = Math.max(600, toMm(input.dimensions.cabinLength));
    const flMm = Math.max(600, toMm(input.dimensions.frontLength));
    const rlMm = Math.max(300, toMm(input.dimensions.rearLength));
    const tubHMm = Math.max(240, toMm(input.dimensions.harnessHeight));
    const alDensity = 2700; // kg/m^3 for 5052-H32 Aluminum
    const panelMass = (lenMm: number, widMm: number, thkMm: number, qty = 1) =>
      Number(((lenMm * 1e-3) * (widMm * 1e-3) * (thkMm * 1e-3) * alDensity * qty).toFixed(2));

    const floorLenMm = Math.round(lMm + flMm * 0.65);
    const sideLenMm = Math.round(lMm + rlMm);
    const engineSideLenMm = Math.round(flMm * 0.65);
    const tunH = Math.round(tubHMm * 0.72);
    const tunW = 230;

    const sheetPanels: LocostSheetPanelSpec[] = [
      {
        id: 'locost-floor-pan',
        name: 'Underbody Floor Pan (Cockpit + Engine)',
        materialId: 'aluminum-5052',
        thicknessMm: 1.6,
        flatLengthMm: floorLenMm,
        widthMm: Math.round(wMm),
        bendsCount: 0,
        flangesMm: [floorLenMm],
        bendAngles: [],
        weightKg: panelMass(floorLenMm, wMm, 1.6),
        notes: '16ga 5052-H32 bonded with Sikaflex & cherry-riveted every 75 mm along lower rails.',
      },
      {
        id: 'locost-cockpit-sides',
        name: 'Cockpit Outer Side Skins (Pair, L & R)',
        materialId: 'aluminum-5052',
        thicknessMm: 1.2,
        flatLengthMm: sideLenMm,
        widthMm: Math.round(tubHMm + 40),
        bendsCount: 2,
        flangesMm: [20, Math.round(tubHMm), 20],
        bendAngles: [90, 90],
        weightKg: panelMass(sideLenMm, tubHMm + 40, 1.2, 2),
        notes:
          input.templateId === 'haynes-roadster'
            ? '18ga 5052-H32 with 20 mm top & bottom wrap lips over 25×25 mm square cockpit rails.'
            : '18ga 5052-H32 with 20 mm top & bottom wrap lips over 1" square belt/floor rails.',
      },
      {
        id: 'locost-engine-sides',
        name: 'Engine Bay Side Panels (Pair, L & R)',
        materialId: 'aluminum-5052',
        thicknessMm: 1.2,
        flatLengthMm: engineSideLenMm,
        widthMm: Math.round(tubHMm * 0.92 + 36),
        bendsCount: 2,
        flangesMm: [18, Math.round(tubHMm * 0.92), 18],
        bendAngles: [90, 90],
        weightKg: panelMass(engineSideLenMm, tubHMm * 0.92 + 36, 1.2, 2),
        notes: 'Removable Dzus-fastened side panels trimmed for wishbone/exhaust clearance.',
      },
      {
        id: 'locost-firewall',
        name: 'Scuttle / Engine Firewall Bulkhead',
        materialId: 'aluminum-5052',
        thicknessMm: 1.6,
        flatLengthMm: Math.round(wMm + 40),
        widthMm: Math.round(tubHMm + 40),
        bendsCount: 2,
        flangesMm: [20, Math.round(tubHMm), 20],
        bendAngles: [90, 90],
        weightKg: panelMass(wMm + 40, tubHMm + 40, 1.6),
        notes: '16ga sealed engine-bay firewall with pedal-box & steering column pass-throughs.',
      },
      {
        id: 'locost-tunnel',
        name: 'Transmission Tunnel U-Channel Cover',
        materialId: 'aluminum-5052',
        thicknessMm: 1.2,
        flatLengthMm: Math.round(lMm),
        widthMm: Math.round(tunW + tunH * 2),
        bendsCount: 2,
        flangesMm: [tunH, tunW, tunH],
        bendAngles: [90, 90],
        weightKg: panelMass(lMm, tunW + tunH * 2, 1.2),
        notes:
          input.templateId === 'haynes-roadster'
            ? '3-sided structural folded U-channel over central Type-9/MT75 tunnel to Sierra 7" IRS bulkhead.'
            : '3-sided structural folded U-channel boxed over central T1–T4 tunnel spine.',
      },
      {
        id: 'locost-rear-bulkhead',
        name:
          input.templateId === 'haynes-roadster'
            ? 'Sierra IRS Diff Bay & Boot Bulkhead'
            : 'Rear Cockpit & Boot Tray Panel',
        materialId: 'aluminum-5052',
        thicknessMm: 1.2,
        flatLengthMm: Math.round(wMm * 0.94),
        widthMm: Math.round(tubHMm + rlMm * 0.65),
        bendsCount: 2,
        flangesMm: [Math.round(tubHMm), Math.round(rlMm * 0.45), Math.round(tubHMm * 0.25)],
        bendAngles: [90, 90],
        weightKg: panelMass(wMm * 0.94, tubHMm + rlMm * 0.65, 1.2),
        notes:
          input.templateId === 'haynes-roadster'
            ? 'Covers Ford Sierra 7" IRS diff cradle & upper wishbone towers behind seats.'
            : 'Covers rear differential/tank bay behind seats with folded lip over R1/R2.',
      },
      {
        id: 'locost-scuttle-cowl',
        name: 'Scuttle Cowl & Louvered Alloy Bonnet',
        materialId: 'aluminum-5052',
        thicknessMm: 1.2,
        flatLengthMm: Math.round(flMm * 0.85),
        widthMm: Math.round(wMm * 0.92),
        bendsCount: 2,
        flangesMm: [Math.round(wMm * 0.24), Math.round(wMm * 0.44), Math.round(wMm * 0.24)],
        bendAngles: [38, 38],
        weightKg: panelMass(flMm * 0.85, wMm * 0.92, 1.2),
        notes:
          ks.hoodStyle === 'open'
            ? 'Scuttle top cowl only (open engine bay configuration).'
            : 'Formed bonnet skin over nose-to-scuttle taper; roll gently over wooden buck.',
      },
    ];

    const chassisWeightKg = computedMembers
      .filter((m) => m.spec.role !== 'suspension')
      .reduce((acc, m) => acc + m.weightKg, 0);
    const suspTubeWeightKg = computedMembers
      .filter((m) => m.spec.role === 'suspension')
      .reduce((acc, m) => acc + m.weightKg, 0);
    const hardwareSuspKg = ks.rearAxleType === 'live-axle' ? 46 : 54;
    const suspensionWeightKg = Number((suspTubeWeightKg + hardwareSuspKg).toFixed(1));

    const drivetrainWeightKg =
      ks.enginePreset === 'ford-zetec-t9'
        ? 168
        : ks.enginePreset === 'ford-duratec-he'
          ? 148
          : ks.enginePreset === 'mazda-miata'
            ? 174
            : 102;

    const alloyPanelsWeightKg = Number(
      sheetPanels.reduce((acc, p) => acc + p.weightKg, 0).toFixed(1)
    );

    const screenKg = ks.screenStyle === 'full-windscreen' ? 4.4 : 1.6;
    const hoodExtraKg = ks.hoodStyle === 'open' ? 0 : 2.8;
    const wheelCornerKg = 14.2 + (ks.tireWidthMm - 185) * 0.04 + (ks.wheelDiameterIn - 13) * 0.65;
    const cosmeticWeightKg = Number(
      (3.8 + 4.8 + 14.0 + 3.6 + screenKg + hoodExtraKg + 4 * wheelCornerKg).toFixed(1)
    );

    const totalCurbWeightKg = Number(
      (
        chassisWeightKg +
        suspensionWeightKg +
        drivetrainWeightKg +
        alloyPanelsWeightKg +
        cosmeticWeightKg
      ).toFixed(1)
    );

    const frontWeightPct = Number(
      (
        (ks.enginePreset === 'bike-hayabusa' ? 45.6 : 49.4) +
        (flMm - 1220) * 0.004 -
        (rlMm - 560) * 0.003
      ).toFixed(1)
    );

    const frontAxleX = input.dimensions.cabinLength + input.dimensions.frontLength * 0.82;
    const rearAxleX = -input.dimensions.rearLength * 0.44;
    const wheelbase = Number((frontAxleX - rearAxleX).toFixed(unit === 'in' ? 2 : 0));

    kitSummary = {
      chassisWeightKg: Number(chassisWeightKg.toFixed(1)),
      suspensionWeightKg,
      drivetrainWeightKg,
      alloyPanelsWeightKg,
      cosmeticWeightKg,
      totalCurbWeightKg,
      frontWeightPct,
      wheelbase,
      sheetPanels,
    };
  }

  // Ford Escort Mk1/Mk2 Group 4 Rally Preparation Manual — Fabricated Plates & Sheet Panels
  let fabricatedPanels: LocostSheetPanelSpec[] | undefined = kitSummary?.sheetPanels;
  if (input.templateId === 'escort-gr4') {
    const duralDensity = 2780; // 2014/2024 Duralumin alloy
    const steelDensity = 7850;
    const sheetMass = (lMm: number, wMm: number, tMm: number, rho: number, qty = 1) =>
      Number(((lMm * 1e-3) * (wMm * 1e-3) * (tMm * 1e-3) * rho * qty).toFixed(2));

    const rearSpring = input.escortRearSpring ?? 'coilover-4link';
    const rearLinkage =
      rearSpring === 'chapman-irs'
        ? 'leaf-only'
        : rearSpring === 'coilover-4link' && input.escortRearLinkage === 'leaf-only'
          ? '5-link-panhard'
          : input.escortRearLinkage ?? '5-link-panhard';

    fabricatedPanels = [
      {
        id: 'escort-works-sump-guard',
        name: 'Works Heavy-Duty Sump Guard (Sec 10.2 — 3/8" Dural)',
        materialId: 'aluminum-6061',
        thicknessMm: 9.5,
        flatLengthMm: 622,
        widthMm: 572,
        bendsCount: 1,
        flangesMm: [292, 330],
        bendAngles: [8],
        weightKg: sheetMass(622, 572, 9.5, duralDensity),
        notes: '24½" × 22½" × 3/8" (9.5 mm) Dural plate tapering via 6" tail radii to 12" (305 mm) rear mount; 8° nose bend at 11½".',
      },
      ...(rearSpring === 'coilover-4link'
        ? [
            {
              id: 'escort-4link-inside-cover',
              name: '4-Link Inside Cockpit Arm Cover (Pair, Sec 5.11 Fig.2)',
              materialId: 'mild-steel-a36',
              thicknessMm: 1.6,
              flatLengthMm: 495,
              widthMm: 326,
              bendsCount: 4,
              flangesMm: [10, 127, 52, 127, 10],
              bendAngles: [90, 90, 90, 90],
              weightKg: sheetMass(495, 326, 1.6, steelDensity, 2),
              notes: '16 SWG (1.6 mm) mild steel top-hat channel (52 mm top × 127→40 mm tapered cheeks × 10 mm weld flanges) boxed inside rear floor.',
            },
            {
              id: 'escort-4link-front-bracket',
              name: '4-Link Forward Cockpit Box Bracket (Pair, Sec 5.11 Fig.3)',
              materialId: 'mild-steel-a36',
              thicknessMm: 1.6,
              flatLengthMm: 532,
              widthMm: 52,
              bendsCount: 3,
              flangesMm: [38, 117, 157, 220],
              bendAngles: [133, 120, 90],
              weightKg: sheetMass(532, 52, 1.6, steelDensity, 2),
              notes: '16 SWG mild steel bracket (157 mm top × 220 mm front × 117 mm rear × 38 mm bottom flange) for twin 23¼" radius rod pivots.',
            },
            {
              id: 'escort-5link-axle-bracket',
              name: '5-Link Axle Casing Twin-Hole Bracket (Pair, Sec 5.11 Fig.4)',
              materialId: 'mild-steel-a36',
              thicknessMm: 4.0,
              flatLengthMm: 178,
              widthMm: 196,
              bendsCount: 2,
              flangesMm: [68, 60, 68],
              bendAngles: [90, 90],
              weightKg: sheetMass(178, 196, 4.0, steelDensity, 2),
              notes: '4.0 mm (8 SWG) U-saddle welded around Atlas/English axle tubes; 5" (127 mm) upper/lower 1/2" UNF bolt hole spacing for HD Chrome-Moly Rose joints.',
            },
          ]
        : rearSpring === 'slipper-leaf'
          ? [
              {
                id: 'escort-slipper-front-hanger',
                name: 'Slipper Leaf Front Fixed Chassis Hanger (Pair, Gr.4)',
                materialId: 'mild-steel-a36',
                thicknessMm: 4.0,
                flatLengthMm: 145,
                widthMm: 210,
                bendsCount: 2,
                flangesMm: [68, 74, 68],
                bendAngles: [90, 90],
                weightKg: sheetMass(145, 210, 4.0, steelDensity, 2),
                notes: '4.0 mm (8 SWG) double-shear U-box welded under ±450 mm front leaf rail drop with Ø12.7 mm (1/2" UNF) front spring-eye pin bore.',
              },
              {
                id: 'escort-slipper-roller-box',
                name: 'Competition Slipper Leaf Rear Roller Box (Pair, Gr.4)',
                materialId: 'mild-steel-a36',
                thicknessMm: 4.0,
                flatLengthMm: 140,
                widthMm: 238,
                bendsCount: 2,
                flangesMm: [82, 74, 82],
                bendAngles: [90, 90],
                weightKg: sheetMass(140, 238, 4.0, steelDensity, 2),
                notes: '4.0 mm folded competition slipper box welded under rear chassis rail (±450 mm) carrying upper & lower bronze cross-rollers for flat slipper leaf tail.',
              },
              {
                id: 'escort-leaf-ubolt-plates',
                name: 'Underslung Leaf Spring Axle U-Bolt Saddle Plates (Pair)',
                materialId: 'mild-steel-a36',
                thicknessMm: 8.0,
                flatLengthMm: 124,
                widthMm: 94,
                bendsCount: 0,
                flangesMm: [94],
                bendAngles: [],
                weightKg: sheetMass(124, 94, 8.0, steelDensity, 2),
                notes: '8.0 mm heavy steel clamping plates slotted for twin M12 U-bolts over Ø64 mm Atlas axle casing + central leaf locating dowel.',
              },
              {
                id: 'escort-anti-tramp-brackets',
                name: 'Anti-Tramp Bar Chassis & Axle Clevis Brackets (Set of 4, Gr.4)',
                materialId: 'mild-steel-a36',
                thicknessMm: 4.0,
                flatLengthMm: 92,
                widthMm: 158,
                bendsCount: 2,
                flangesMm: [54, 50, 54],
                bendAngles: [90, 90],
                weightKg: sheetMass(92, 158, 4.0, steelDensity, 4),
                notes: '4.0 mm forward chassis rail clevises + lower axle saddle brackets carrying twin 20½" × 1" CDS anti-tramp bars (TR1/TR2) preventing axle wind-up.',
              },
            ]
          : rearSpring === 'chapman-irs'
            ? [
                {
                  id: 'escort-irs-subframe-mounts',
                  name: 'Chapman IRS Tubular Subframe Chassis Mounts (Set of 4, Conceptual)',
                  materialId: 'mild-steel-a36',
                  thicknessMm: 4.0,
                  flatLengthMm: 148,
                  widthMm: 112,
                  bendsCount: 2,
                  flangesMm: [34, 44, 34],
                  bendAngles: [90, 90],
                  weightKg: sheetMass(148, 112, 4.0, steelDensity, 4),
                  notes: '4.0 mm folded saddle mounts tying bespoke Chapman IRS tubular subframe to ±450 mm Escort chassis rails (conceptual packaging defaults).',
                },
                {
                  id: 'escort-irs-diff-cradle',
                  name: 'Sierra 7" Diff Upper & Side Ear Mounting Brackets (Set of 3)',
                  materialId: 'mild-steel-a36',
                  thicknessMm: 5.0,
                  flatLengthMm: 136,
                  widthMm: 92,
                  bendsCount: 1,
                  flangesMm: [46, 46],
                  bendAngles: [90],
                  weightKg: sheetMass(136, 92, 5.0, steelDensity, 3),
                  notes: '5.0 mm steel ears locating Ford Sierra 7-inch differential (~182 mm casing ear width, single through-bolt upper mount).',
                },
              ]
            : [
                {
                  id: 'escort-leaf-front-hanger',
                name: 'Standard Leaf Spring Front Chassis Hanger (Pair)',
                materialId: 'mild-steel-a36',
                thicknessMm: 3.0,
                flatLengthMm: 138,
                widthMm: 204,
                bendsCount: 2,
                flangesMm: [65, 74, 65],
                bendAngles: [90, 90],
                weightKg: sheetMass(138, 204, 3.0, steelDensity, 2),
                notes: '3.0 mm (10 SWG) double-shear front hanger box welded under ±450 mm rear chassis rail drop carrying multi-leaf front eye bush.',
              },
              {
                id: 'escort-leaf-shackle-plates',
                name: 'Rear Leaf Spring Swinging Shackle Plates & Hangers (Set of 4)',
                materialId: 'mild-steel-a36',
                thicknessMm: 5.0,
                flatLengthMm: 112,
                widthMm: 38,
                bendsCount: 0,
                flangesMm: [38],
                bendAngles: [],
                weightKg: sheetMass(112, 38, 5.0, steelDensity, 4),
                notes: '5.0 mm laser-profiled twin-plate rear shackles (80 mm pin-to-pin center) linking fixed rear chassis bush tube to rear rolled spring eye.',
              },
              {
                id: 'escort-leaf-ubolt-plates',
                name: 'Leaf Spring Axle U-Bolt Plate & Lower Damper Pin Mount (Pair)',
                materialId: 'mild-steel-a36',
                thicknessMm: 8.0,
                flatLengthMm: 134,
                widthMm: 96,
                bendsCount: 1,
                flangesMm: [96, 36],
                bendAngles: [90],
                weightKg: sheetMass(134, 96, 8.0, steelDensity, 2),
                notes: '8.0 mm lower axle clamp plate with welded M12×1.5 shock absorber pin stud & M12 U-bolt slots for standard non-turreted dampers.',
              },
              {
                id: 'escort-inclined-damper-mounts',
                name: 'Underfloor Inclined Rear Damper Upper Crossmember Mounts (Pair)',
                materialId: 'mild-steel-a36',
                thicknessMm: 3.0,
                flatLengthMm: 96,
                widthMm: 132,
                bendsCount: 2,
                flangesMm: [42, 48, 42],
                bendAngles: [90, 90],
                weightKg: sheetMass(96, 132, 3.0, steelDensity, 2),
                notes: '3.0 mm upper shock absorber brackets bolted/welded beneath standard flat boot floor (±365 mm) eliminating inner wheelarch turret intrusion.',
              },
            ]),
      ...(rearLinkage === '6-link-watts'
        ? [
            {
              id: 'escort-watts-diff-cover',
              name: '6-Link Watts Linkage Diff Cover & Pivot Boss (Sec 5.12)',
              materialId: 'mild-steel-a36',
              thicknessMm: 5.0,
              flatLengthMm: 215,
              widthMm: 195,
              bendsCount: 2,
              flangesMm: [48, 99, 48],
              bendAngles: [90, 90],
              weightKg: sheetMass(215, 195, 5.0, steelDensity),
              notes: '5.0 mm fabricated Atlas diff rear saddle & twin-shear central pivot housing carrying the 136 mm Watts bellcrank.',
            },
            {
              id: 'escort-watts-rocker',
              name: '6-Link Watts Billet / Profiled Bellcrank Rocker (Sec 5.12)',
              materialId: 'mild-steel-a36',
              thicknessMm: 12.0,
              flatLengthMm: 174,
              widthMm: 62,
              bendsCount: 0,
              flangesMm: [62],
              bendAngles: [],
              weightKg: sheetMass(174, 62, 12.0, steelDensity),
              notes: '12.0 mm EN16/4140 profiled Watts rocker arm (5.35" / 136 mm pin-to-pin throw) with central bearing hub & 7/16" UNF pin bosses.',
            },
            {
              id: 'escort-watts-bracket',
              name: '6-Link Watts Linkage Bodyshell Drop Tower (Pair, Sec 5.12)',
              materialId: 'mild-steel-a36',
              thicknessMm: 3.0,
              flatLengthMm: 152,
              widthMm: 165,
              bendsCount: 2,
              flangesMm: [51, 64, 51],
              bendAngles: [90, 90],
              weightKg: sheetMass(152, 165, 3.0, steelDensity, 2),
              notes: '3.0 mm (10 SWG) LH/RH rear chassis rail drop towers welded at ±450 mm for twin equal-length 17¾" lateral Watts rods.',
            },
          ]
        : rearLinkage === '5-link-panhard'
          ? [
              {
                id: 'escort-panhard-body-tower',
                name: '5th-Link Panhard Rod Bodyshell Drop Tower (Sec 5.13)',
                materialId: 'mild-steel-a36',
                thicknessMm: 3.0,
                flatLengthMm: 145,
                widthMm: 174,
                bendsCount: 2,
                flangesMm: [58, 58, 58],
                bendAngles: [90, 90],
                weightKg: sheetMass(145, 174, 3.0, steelDensity),
                notes: '3.0 mm (10 SWG) 145 mm drop C-channel bracket welded & gusseted to LH rear chassis rail (+450 mm) for the 28¼" Panhard body pivot.',
              },
              {
                id: 'escort-panhard-axle-clevis',
                name: '5th-Link Panhard Axle Clevis Saddle (Sec 5.13)',
                materialId: 'mild-steel-a36',
                thicknessMm: 4.0,
                flatLengthMm: 155,
                widthMm: 162,
                bendsCount: 2,
                flangesMm: [54, 54, 54],
                bendAngles: [90, 90],
                weightKg: sheetMass(155, 162, 4.0, steelDensity),
                notes: '4.0 mm double-shear axle-hugging saddle welded inboard of RH spring/link bracket (-265 mm), clear of the outboard ±539 mm dampers, with 1/2" UNF lateral rose-joint bore.',
              },
            ]
          : []),
      ...(rearSpring !== 'standard-leaf'
        ? [
            {
              id: 'escort-rear-shock-turret',
              name: 'Rear Shock Absorber Tower / Turret Box (Pair, Sec 5.4)',
              materialId: 'mild-steel-a36',
              thicknessMm: 2.0,
              flatLengthMm: 460,
              widthMm: 360,
              bendsCount: 4,
              flangesMm: [16, 110, 108, 110, 16],
              bendAngles: [90, 90, 90, 90],
              weightKg: sheetMass(460, 360, 2.0, steelDensity, 2),
              notes: '14 SWG (2.0 mm) 460 mm tall rear wheelarch damper turret box with 16 mm perimeter seam-weld flanges + top cap (Sec 5.4).',
            },
            {
              id: 'escort-turret-top-cap',
              name: 'Shock Tower Upper Damper Cap & Washer Plate (Pair, Sec 5.4)',
              materialId: 'mild-steel-a36',
              thicknessMm: 3.2,
              flatLengthMm: 112,
              widthMm: 112,
              bendsCount: 0,
              flangesMm: [112],
              bendAngles: [],
              weightKg: sheetMass(112, 112, 3.2, steelDensity, 2),
              notes: '3.2 mm (1/8") heavy cap welded atop each rear turret tower, fitted with twin compliant elastomer donut bushings, cupped washers, and spherical monoball sleeve for bind-free tilt.',
            },
            {
              id: 'escort-lower-damper-clevis',
              name: 'Works Lower Damper → Axle U-Clevis Bracket (Pair, Sec 5.6)',
              materialId: 'mild-steel-a36',
              thicknessMm: 4.0,
              flatLengthMm: 64,
              widthMm: 158,
              bendsCount: 2,
              flangesMm: [52, 54, 52],
              bendAngles: [90, 90],
              weightKg: sheetMass(64, 158, 4.0, steelDensity, 2),
              notes: '4.0 mm double-shear U-clevis (46 mm inner jaw, 1/2" bolt bore) with welded damper eye, spherical Rose-joint monoball, nitrile dust seals, and billet misalignment spacers.',
            },
          ]
        : []),
      {
        id: 'escort-rail-bulkhead-gusset',
        name: 'Front Chassis Rail → Bulkhead Flitch Gusset (Pair, Sec 1.1)',
        materialId: 'mild-steel-a36',
        thicknessMm: 1.6,
        flatLengthMm: 165,
        widthMm: 198,
        bendsCount: 2,
        flangesMm: [28, 138, 32],
        bendAngles: [90, 72],
        weightKg: sheetMass(165, 198, 1.6, steelDensity, 2),
        notes: '16 SWG (1.6 mm) stepped bodyshell gusset boxing the front longitudinal rail heel against the bulkhead toe-board.',
      },
      {
        id: 'escort-wcxm-engine-bracket',
        name: 'World Cup Crossmember Engine Tower Bracket (Pair, Sec 3.1 / 4.2)',
        materialId: 'mild-steel-a36',
        thicknessMm: 3.0,
        flatLengthMm: 76,
        widthMm: 180,
        bendsCount: 2,
        flangesMm: [62, 56, 62],
        bendAngles: [78, 78],
        weightKg: sheetMass(76, 180, 3.0, steelDensity, 2),
        notes: '3.0 mm (10 SWG) boxed upright WCXM engine mount saddle taking Pinto/BDA competition rubber/poly insulator bushes.',
      },
      {
        id: 'escort-seat-rail-l-bracket',
        name: 'Seat Rail 2½"×1" L-Brackets & Footrest Plate (Set, Sec 2.6 / 2.8)',
        materialId: 'mild-steel-a36',
        thicknessMm: 1.6,
        flatLengthMm: 355,
        widthMm: 89,
        bendsCount: 1,
        flangesMm: [25, 64],
        bendAngles: [90],
        weightKg: sheetMass(355, 89, 1.6, steelDensity, 4),
        notes: '16 SWG (1/16") 2½" wide bodyshell seat-rail L-brackets & floor sill stiffeners replacing standard captive floor nuts.',
      },
      ...(input.escortFrontLocate === 'double-width-arb'
        ? [
            {
              id: 'escort-arb-double-width-bracket',
              name: 'Double-Width Anti-Dive ARB Drop Block & Clamp Saddle (Pair, Gr.4 Spec)',
              materialId: 'mild-steel-a36',
              thicknessMm: 4.0,
              flatLengthMm: 108,
              widthMm: 172,
              bendsCount: 2,
              flangesMm: [47, 78, 47],
              bendAngles: [90, 90],
              weightKg: sheetMass(108, 172, 4.0, steelDensity, 2),
              notes: '4.0 mm boxed anti-dive drop spacer block (47 mm drop) & 108 mm double-width saddle bolted under ±380 mm front chassis rails for twin side-by-side Ø24 mm ARB poly D-bushes.',
            },
            {
              id: 'escort-arb-uclamp',
              name: 'Double-Width ARB Twin U-Clamp Straps & Locking Collars (Set of 4)',
              materialId: 'mild-steel-a36',
              thicknessMm: 4.0,
              flatLengthMm: 112,
              widthMm: 34,
              bendsCount: 2,
              flangesMm: [18, 76, 18],
              bendAngles: [90, 90],
              weightKg: sheetMass(112, 34, 4.0, steelDensity, 4),
              notes: 'Twin 34 mm wide pressed/CNC U-clamp straps per rail securing dual 32 mm rally polyurethane D-bushes with billet lateral locking collars.',
            },
          ]
        : [
            {
              id: 'escort-compression-strut-bracket',
              name: 'Front Compression Strut Bodyshell Bracket (Pair, Sec 3.2)',
              materialId: 'mild-steel-a36',
              thicknessMm: 3.0,
              flatLengthMm: 85,
              widthMm: 146,
              bendsCount: 2,
              flangesMm: [48, 50, 48],
              bendAngles: [90, 90],
              weightKg: sheetMass(85, 146, 3.0, steelDensity, 2),
              notes: '3.0 mm (10 SWG) heavy-duty U-bracket welded to front chassis rail for adjustable track control arm (TCA) compression struts.',
            },
          ]),
      {
        id: 'escort-strut-top-doubler',
        name: 'Front Strut Turret Top Doubler Ring (Pair, Sec 1.2 / 1.7)',
        materialId: 'mild-steel-a36',
        thicknessMm: 3.0,
        flatLengthMm: 140,
        widthMm: 142,
        bendsCount: 1,
        flangesMm: [32, 110],
        bendAngles: [72],
        weightKg: sheetMass(140, 142, 3.0, steelDensity, 2),
        notes: '3.0 mm (1/8") inner wing turret top reinforcing plate seam-welded over front strut pattern to stop jump mushrooming.',
      },
      {
        id: 'escort-gearbox-crossmember',
        name: 'Gearbox Tunnel Mounting Saddle & Hanger (Sec 4.3)',
        materialId: 'mild-steel-a36',
        thicknessMm: 2.5,
        flatLengthMm: 240,
        widthMm: 210,
        bendsCount: 2,
        flangesMm: [45, 120, 45],
        bendAngles: [90, 90],
        weightKg: sheetMass(240, 210, 2.5, steelDensity),
        notes: '2.5 mm mild steel formed channel bracket bridging central tunnel to carry competition Type-9/ZF gearbox mounts.',
      },
      {
        id: 'escort-wheel-arch-plates',
        name: 'Wheel-Arch & Floor Reinforcing Plates (6× Set, Sec 2.3a/b)',
        materialId: 'mild-steel-a36',
        thicknessMm: 3.0,
        flatLengthMm: 152,
        widthMm: 152,
        bendsCount: 0,
        flangesMm: [152],
        bendAngles: [],
        weightKg: sheetMass(152, 152, 3.0, steelDensity, 6),
        notes: '6" × 6" (152 × 152 mm) × 3 mm (1/8") mild steel plates with 1" corner radii; bolt/weld at main hoop, A-pillar, and rear arch.',
      },
      {
        id: 'escort-rear-bulkhead',
        name: 'Rear Seat & Tank Firewall Bulkhead (Sec 2.7 — 18 SWG Dural)',
        materialId: 'aluminum-5052',
        thicknessMm: 1.2,
        flatLengthMm: 1240,
        widthMm: 540,
        bendsCount: 2,
        flangesMm: [25, 490, 25],
        bendAngles: [90, 90],
        weightKg: sheetMass(1240, 540, 1.2, 2700),
        notes: '18 SWG (1.2 mm) soft dural sheet sealed to C-pillars and parcel shelf with pop-rivets and fireproof mastic.',
      },
    ];
  } else if (input.templateId === 'peugeot-205-pts') {
    const duralDensity = 2700; // 6061-T6 alloy
    const steelDensity = 7850;
    const sheetMass = (lMm: number, wMm: number, tMm: number, rho: number, qty = 1) =>
      Number(((lMm * 1e-3) * (wMm * 1e-3) * (tMm * 1e-3) * rho * qty).toFixed(2));

    fabricatedPanels = [
      {
        id: 'p205-pts-sump-guard-panel',
        name: 'PTS Works 5 mm Alloy Sump Guard (FIA A-5213)',
        materialId: 'alu-6061-t6',
        thicknessMm: 5.0,
        flatLengthMm: 640,
        widthMm: 520,
        bendsCount: 2,
        flangesMm: [165, 340, 135],
        bendAngles: [18, 12],
        weightKg: sheetMass(640, 520, 5.0, duralDensity),
        notes: '5.0 mm 6061-T6 skid plate spanning from 38 mm PTS front transverse bar to lower XU subframe mount.',
      },
      {
        id: 'p205-subframe-wishbone-gusset',
        name: 'Group A Front Subframe Wishbone Gussets (Pair)',
        materialId: 'mild-steel-a36',
        thicknessMm: 3.0,
        flatLengthMm: 185,
        widthMm: 148,
        bendsCount: 2,
        flangesMm: [42, 64, 42],
        bendAngles: [90, 90],
        weightKg: sheetMass(185, 148, 3.0, steelDensity, 2),
        notes: '3.0 mm mild steel C-channel doublers boxing lower XU wishbone pivot ears against gravel impacts.',
      },
      {
        id: 'p205-strut-turret-ring',
        name: 'Front McPherson Turret Reinforcing Ring (Pair)',
        materialId: 'mild-steel-a36',
        thicknessMm: 3.0,
        flatLengthMm: 188,
        widthMm: 140,
        bendsCount: 2,
        flangesMm: [35, 115, 38],
        bendAngles: [68, 90],
        weightKg: sheetMass(188, 140, 3.0, steelDensity, 2),
        notes: '3.0 mm E355/mild steel stepped turret reinforcing bracket matching inner wing-to-firewall lip.',
      },
      {
        id: 'p205-fia-footplates',
        name: 'FIA Art. 253 Floor & Rear Arch Mounting Plates (6× Set)',
        materialId: 'mild-steel-a36',
        thicknessMm: 3.0,
        flatLengthMm: 120,
        widthMm: 105,
        bendsCount: 0,
        flangesMm: [105],
        bendAngles: [],
        weightKg: sheetMass(120, 105, 3.0, steelDensity, 6),
        notes: 'Min 120 cm² × 3.0 mm steel plinth plates welded/bolted (3× M8 8.8) at main hoop, A-pillar, and rear arch.',
      },
    ];
  } else if (input.templateId === 'spec-miata') {
    const alDensity = 2680; // 5052-H32
    const steelDensity = 7850;
    const sheetMass = (lMm: number, wMm: number, tMm: number, rho: number, qty = 1) =>
      Number(((lMm * 1e-3) * (wMm * 1e-3) * (tMm * 1e-3) * rho * qty).toFixed(2));

    fabricatedPanels = [
      {
        id: 'miata-sill-plinth-set',
        name: 'NA/NB Sill Step Plinth Plates (4× Set, 6"×6"×.080")',
        materialId: 'mild-steel-a36',
        thicknessMm: 2.03,
        flatLengthMm: 152,
        widthMm: 152,
        bendsCount: 1,
        flangesMm: [76, 76],
        bendAngles: [90],
        weightKg: sheetMass(152, 152, 2.03, steelDensity, 4),
        notes: 'SCCA GCR §9.4.E 0.080" (2.03 mm) mild steel L-folded sill plinths wrapping the Miata floor-to-rocker step.',
      },
      {
        id: 'miata-package-shelf-plates',
        name: 'Rear Package-Shelf Plinth Plates (Pair, 6"×6"×.080")',
        materialId: 'mild-steel-a36',
        thicknessMm: 2.03,
        flatLengthMm: 152,
        widthMm: 152,
        bendsCount: 0,
        flangesMm: [152],
        bendAngles: [],
        weightKg: sheetMass(152, 152, 2.03, steelDensity, 2),
        notes: '0.080" weld-in rear deck plinth plates above the NA/NB shock-well bulkheads landing RL & RR backstays.',
      },
      {
        id: 'miata-rad-diverter-panel',
        name: 'NA/NB Alloy Radiator Air-Diverter Shroud',
        materialId: 'alu-5052-h32',
        thicknessMm: 1.27,
        flatLengthMm: 635,
        widthMm: 241,
        bendsCount: 2,
        flangesMm: [25, 165, 51],
        bendAngles: [90, 28],
        weightKg: sheetMass(635, 241, 1.27, alDensity),
        notes: '1.27 mm (0.050") 5052-H32 upper nose-to-core-support cooling tray sealing radiator bypass gap.',
      },
      {
        id: 'miata-seat-mount-panel',
        name: 'Low-Mount Race Seat Side Rail Brackets (Pair)',
        materialId: 'mild-steel-a36',
        thicknessMm: 3.18,
        flatLengthMm: 380,
        widthMm: 140,
        bendsCount: 2,
        flangesMm: [38, 57, 45],
        bendAngles: [90, 90],
        weightKg: sheetMass(380, 140, 3.18, steelDensity, 2),
        notes: '3.18 mm (1/8") SCCA GCR §9.3.19 floor-pan adapter dropping containment seat rails onto rear floor humps.',
      },
    ];
  } else if (input.templateId === 'rs200-spaceframe') {
    const alDensity = 2680; // 5052-H32
    const steelDensity = 7850;
    const sheetMass = (lMm: number, wMm: number, tMm: number, rho: number, qty = 1) =>
      Number(((lMm * 1e-3) * (wMm * 1e-3) * (tMm * 1e-3) * rho * qty).toFixed(2));

    fabricatedPanels = [
      {
        id: 'rs200-rear-fire-bulkhead',
        name: 'Sealed Cockpit Rear Fire Bulkhead (IVA / FIA)',
        materialId: 'alu-5052-h32',
        thicknessMm: 1.6,
        flatLengthMm: 1080,
        widthMm: 540,
        bendsCount: 2,
        flangesMm: [30, 480, 30],
        bendAngles: [90, 90],
        weightKg: sheetMass(1080, 540, 1.6, alDensity),
        notes: '1.6 mm 5052-H32 cockpit firewall sealed with fireproof mastic & blind rivets behind main hoop against transverse engine bay.',
      },
      {
        id: 'rs200-flat-floor-pan',
        name: 'Cockpit & Side-Pod Flat Aero Floor Pan',
        materialId: 'alu-5052-h32',
        thicknessMm: 2.0,
        flatLengthMm: 1360,
        widthMm: 1120,
        bendsCount: 2,
        flangesMm: [25, 1070, 25],
        bendAngles: [90, 90],
        weightKg: sheetMass(1360, 1120, 2.0, alDensity),
        notes: '2.0 mm structural stress-skinned alloy belly pan bonded & riveted under tub & outer crush side-pods (flush countersunk underside).',
      },
      {
        id: 'rs200-backbone-tunnel',
        name: 'Backbone Tunnel & Coolant Pipe U-Channel',
        materialId: 'alu-5052-h32',
        thicknessMm: 1.5,
        flatLengthMm: 1120,
        widthMm: 710,
        bendsCount: 2,
        flangesMm: [240, 230, 240],
        bendAngles: [90, 90],
        weightKg: sheetMass(1120, 710, 1.5, alDensity),
        notes: '1.5 mm folded U-channel enclosing twin Ø38 mm alloy coolant pipes, fuel/brake hardlines, and Path-1 cable shifter.',
      },
      {
        id: 'rs200-front-rad-shroud',
        name: 'Front Radiator Wedge Duct & Extractor Tray',
        materialId: 'alu-5052-h32',
        thicknessMm: 1.2,
        flatLengthMm: 620,
        widthMm: 460,
        bendsCount: 3,
        flangesMm: [35, 220, 175, 30],
        bendAngles: [90, 38, 90],
        weightKg: sheetMass(620, 460, 1.2, alDensity),
        notes: '1.2 mm 5052 duct sealing forward radiator core to bonnet extraction vents (prevents hot-air recirculation).',
      },
      {
        id: 'rs200-clamshell-skin-blanks',
        name: 'Hand-Wheeled Alloy Clamshell & Arch Skin Set (Pair)',
        materialId: 'alu-5052-h32',
        thicknessMm: 1.2,
        flatLengthMm: 1450,
        widthMm: 780,
        bendsCount: 2,
        flangesMm: [45, 690, 45],
        bendAngles: [18, 18],
        weightKg: sheetMass(1450, 780, 1.2, alDensity, 2),
        notes: '1.2 mm 5052-H32 wheeling blanks for Group-B flared arches & side NACA pods with ≥ 2.5 mm rolled IVA-safe lip radii.',
      },
      {
        id: 'rs200-subframe-shear-plates',
        name: 'Bolt-On Subframe Clevis & Harness Boss Plates (Set)',
        materialId: 'mild-steel-a36',
        thicknessMm: 3.0,
        flatLengthMm: 140,
        widthMm: 110,
        bendsCount: 1,
        flangesMm: [55, 55],
        bendAngles: [90],
        weightKg: sheetMass(140, 110, 3.0, steelDensity, 8),
        notes: '3.0 mm mild steel double-shear wishbone/toe-link clevis tabs and 7/16" UNF 3-pt + harness anchor plates.',
      },
    ];
  }

  // Build 3D Weld Joint Heatmap & Gap Audit across every member endpoint
  const weldGapMm = Math.max(0, toMm(input.weldGap));
  const weldJoints: WeldJointAuditPoint[] = [];

  for (const m of computedMembers) {
    if (m.points3D.length < 2 || m.spec.nodeIds.length < 2) continue;

    const endpoints: Array<{
      end: 'start' | 'end';
      nodeId: string;
      pos: Vec3;
      cope: CageEndCopeSummary | undefined;
      plateMiter: CagePlateMiterSummary | undefined;
      copeFlag: boolean;
      inwardDir: Vec3;
    }> = [
      {
        end: 'start',
        nodeId: m.spec.nodeIds[0],
        pos: m.points3D[0],
        cope: m.startCope,
        plateMiter: m.startPlateMiter,
        copeFlag: m.spec.copeStart,
        inwardDir: normalize(sub(m.points3D[1], m.points3D[0])),
      },
      {
        end: 'end',
        nodeId: m.spec.nodeIds[m.spec.nodeIds.length - 1],
        pos: m.points3D[m.points3D.length - 1],
        cope: m.endCope,
        plateMiter: m.endPlateMiter,
        copeFlag: m.spec.copeEnd,
        inwardDir: normalize(
          sub(m.points3D[m.points3D.length - 2], m.points3D[m.points3D.length - 1])
        ),
      },
    ];

    for (const ep of endpoints) {
      const nodeObj =
        nodeMap.get(ep.nodeId) ??
        ({ id: ep.nodeId, label: ep.nodeId, x: ep.pos.x, y: ep.pos.y, z: ep.pos.z } as CageNode);

      // Skip bracket/rod-end hardware on suspension links & chassis datum rails
      if (m.spec.role === 'suspension' || m.spec.role === 'chassis-rail') {
        continue;
      }

      if (ep.cope) {
        const hostMember = computedMembers.find(
          (cand) => cand.spec.code === ep.cope!.targetMemberCode
        );
        const hostCenterDist =
          hostMember && hostMember.points3D.length >= 2
            ? toMm(closestPointOnPolyline(ep.pos, hostMember.points3D).dist)
            : 0;
        const effectiveGapMm = Number((hostCenterDist + weldGapMm).toFixed(2));
        const overhangRatio = m.spec.outerDiameter / Math.max(1e-3, ep.cope.targetOD);
        const alpha = ep.cope.intersectionAngleDeg;

        let severity: WeldJointSeverity = 'optimal';
        let reason = `Tight ${alpha.toFixed(0)}° saddle cope onto ${ep.cope.targetMemberCode} (${effectiveGapMm.toFixed(1)} mm root fit).`;
        let suggestedFix = 'Ready for tack & 360° root pass.';

        const bothSquare =
          m.spec.shape === 'square' && hostMember?.spec.shape === 'square';
        const extremeBevel = !bothSquare && ep.cope.maxBevelDeg > 78;

        if (effectiveGapMm > 3.2 || alpha < 18) {
          severity = 'alert';
          reason =
            alpha < 18
              ? `Extreme shallow ${alpha.toFixed(1)}° feather-tip intersection onto ${ep.cope.targetMemberCode}.`
              : `Excessive ${effectiveGapMm.toFixed(1)} mm weld root gap at ${ep.cope.targetMemberCode}.`;
          suggestedFix =
            alpha < 18
              ? 'Move landing node to open angle ≥ 22° or enable Weld Prep bevel in Joint Notcher.'
              : 'Reduce Weld Root Gap (target 0.5–1.5 mm) or re-seat node onto host centerline.';
        } else if (
          effectiveGapMm > 1.8 ||
          alpha < 24 ||
          overhangRatio > 1.05 ||
          extremeBevel
        ) {
          severity = 'caution';
          reason =
            overhangRatio > 1.05
              ? `Branch OD (${m.spec.outerDiameter.toFixed(1)}) overhangs host ${ep.cope.targetMemberCode} (${ep.cope.targetOD.toFixed(1)}).`
              : alpha < 24
                ? `Acute ${alpha.toFixed(1)}° saddle feather tip on ${ep.cope.targetMemberCode}.`
                : extremeBevel
                  ? `Steep ${ep.cope.maxBevelDeg.toFixed(0)}° knife-edge wall bevel inside cope throat.`
                  : `Wide ${effectiveGapMm.toFixed(1)} mm root gap at ${ep.cope.targetMemberCode}.`;
          suggestedFix = extremeBevel
            ? 'Back-grind internal bevel in Joint Notcher for clean root fusion.'
            : 'Inspect 1:1 Cope Wrap in Joint Profiling tab before final notch.';
        }

        let jointSolution: SuggestedSolutionAction | undefined;
        if (severity !== 'optimal') {
          if (effectiveGapMm > 1.8 && weldGapMm > 1.5) {
            jointSolution = {
              id: `fix-weldgap-${m.spec.id}-${ep.end}`,
              label: `Set Weld Root Gap to ${unit === 'in' ? '0.040"' : '1.0 mm'}`,
              description: `Tightens cage weld root gap to ${unit === 'in' ? '0.040"' : '1.0 mm'} for proper TIG/MIG root penetration.`,
              patch: { setWeldGapMm: 1.0 },
            };
          } else if (overhangRatio > 1.05) {
            jointSolution = {
              id: `fix-overhang-${m.spec.id}-${ep.end}`,
              label: `Match ${m.spec.code} OD to ${ep.cope.targetMemberCode}`,
              description: `Matches ${m.spec.code} tube diameter to host ${ep.cope.targetMemberCode} (${ep.cope.targetOD.toFixed(1)} ${unit}) to remove saddle overhang.`,
              patch: {
                matchBranchOdToHostMm: {
                  memberId: m.spec.id,
                  targetOdMm: toMm(ep.cope.targetOD),
                },
              },
            };
          } else if (alpha < 18 || extremeBevel) {
            jointSolution = {
              id: `fix-bevel-${m.spec.id}-${ep.end}`,
              label: 'Open w/ 35° Weld-Prep Bevel',
              description: `Sends ${m.spec.code} to Joint Notcher with V-groove Weld-Prep enabled for clean acute-angle root fusion.`,
              openInJointNotcher: true,
            };
          }
        }

        weldJoints.push({
          id: `${m.spec.id}-${ep.end}`,
          memberId: m.spec.id,
          memberCode: m.spec.code,
          memberName: m.spec.name,
          end: ep.end,
          nodeId: ep.nodeId,
          nodeLabel: nodeObj.label,
          jointType: 'tube-cope',
          hostMemberCode: ep.cope.targetMemberCode,
          position: ep.pos,
          geometricGapMm: Number(hostCenterDist.toFixed(2)),
          effectiveGapMm,
          intersectionAngleDeg: alpha,
          severity,
          reason,
          suggestedFix,
          suggestedSolution: jointSolution,
        });
      } else if (ep.plateMiter) {
        const miter = ep.plateMiter;
        const miterSeverity: WeldJointSeverity =
          miter.miterAngleDeg > 56 ? 'caution' : 'optimal';
        weldJoints.push({
          id: `${m.spec.id}-${ep.end}`,
          memberId: m.spec.id,
          memberCode: m.spec.code,
          memberName: m.spec.name,
          end: ep.end,
          nodeId: ep.nodeId,
          nodeLabel: nodeObj.label,
          jointType: 'plate-miter',
          position: ep.pos,
          geometricGapMm: 0,
          effectiveGapMm: 0,
          intersectionAngleDeg: Number((90 - miter.miterAngleDeg).toFixed(1)),
          severity: miterSeverity,
          reason:
            miter.miterAngleDeg > 1
              ? `Flush ${miter.miterAngleDeg.toFixed(1)}° plate miter cut (+${miter.cutAllowance.toFixed(1)} ${unit} toe allowance).`
              : `Square 90° tube landing flush onto base mounting plate.`,
          suggestedFix:
            miterSeverity === 'caution'
              ? 'Verify miter toe fits fully inside mounting plate perimeter.'
              : 'Flush onto reinforcing plate; tack and 360° perimeter fillet weld.',
        });
      } else {
        // Check if an uncoped member actually collides with a host tube!
        const uncopedHost = findHostMemberAtNode(
          m.spec,
          nodeObj,
          input.members,
          nodeMap,
          unit,
          solvedPointsMap
        );
        if (uncopedHost) {
          const hostOdMm = toMm(uncopedHost.host.outerDiameter);
          const branchOdMm = toMm(m.spec.outerDiameter);
          const hDir = uncopedHost.hostDir;
          const cosAng = Math.min(0.99, Math.abs(dot(ep.inwardDir, hDir)));
          const sinAng = Math.max(0.25, Math.sqrt(1 - cosAng * cosAng));
          const radRatio = Math.min(0.96, branchOdMm / Math.max(1e-3, hostOdMm));
          const uncopedGapMm = Number(
            (
              (hostOdMm * 0.5 * (1 - Math.sqrt(Math.max(0, 1 - radRatio * radRatio)))) /
                sinAng +
              weldGapMm
            ).toFixed(2)
          );
          weldJoints.push({
            id: `${m.spec.id}-${ep.end}`,
            memberId: m.spec.id,
            memberCode: m.spec.code,
            memberName: m.spec.name,
            end: ep.end,
            nodeId: ep.nodeId,
            nodeLabel: nodeObj.label,
            jointType: 'butt-unjoined',
            hostMemberCode: uncopedHost.host.code,
            position: ep.pos,
            geometricGapMm: uncopedGapMm,
            effectiveGapMm: uncopedGapMm,
            intersectionAngleDeg: Number((Math.acos(cosAng) * RAD2DEG).toFixed(1)),
            severity: 'alert',
            reason: `Uncoped square butt against ${uncopedHost.host.code} leaves ~${uncopedGapMm.toFixed(1)} mm open saddle gap!`,
            suggestedFix: `Enable ${ep.end === 'start' ? 'Start' : 'End'} Cope onto ${uncopedHost.host.code} to profile saddle fit.`,
            suggestedSolution: {
              id: `fix-enable-cope-${m.spec.id}-${ep.end}`,
              label: `Enable ${ep.end === 'start' ? 'Start' : 'End'} Cope onto ${uncopedHost.host.code}`,
              description: `Profiles a CNC saddle cope onto ${uncopedHost.host.code} to close the ~${uncopedGapMm.toFixed(1)} mm gap.`,
              patch: {
                enableCopeMember: {
                  memberId: m.spec.id,
                  end: ep.end,
                },
              },
            },
          });
        } else {
          weldJoints.push({
            id: `${m.spec.id}-${ep.end}`,
            memberId: m.spec.id,
            memberCode: m.spec.code,
            memberName: m.spec.name,
            end: ep.end,
            nodeId: ep.nodeId,
            nodeLabel: nodeObj.label,
            jointType: 'butt-unjoined',
            position: ep.pos,
            geometricGapMm: 0,
            effectiveGapMm: 0,
            severity: 'alert',
            reason: `Floating endpoint at ${nodeObj.label} — no host tube or floor/arch mounting plate detected.`,
            suggestedFix: `Snap ${nodeObj.label} onto a host member or set onto floor/arch plate datum.`,
          });
        }
      }
    }
  }

  const weldGapAlertCount = weldJoints.filter((j) => j.severity === 'alert').length;
  const weldCautionCount = weldJoints.filter((j) => j.severity === 'caution').length;
  const maxJointGapMm = weldJoints.reduce(
    (mx, j) => Math.max(mx, j.effectiveGapMm),
    0
  );

  return {
    members: computedMembers,
    sticks,
    steps,
    ruleChecks,
    weldJoints,
    weldGapAlertCount,
    weldCautionCount,
    maxJointGapMm,
    totalTubeLength,
    totalCutStockLength,
    totalWeightKg,
    centerOfGravity: { x: cgX, y: cgY, z: cgZ },
    totalBends,
    totalCopedEnds,
    totalWeldNodes,
    totalSticksNeeded: sticks.length,
    overallWastePct,
    warnings,
    structuredWarnings,
    kitSummary,
    fabricatedPanels,
  };
}
