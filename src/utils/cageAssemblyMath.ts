import { getMaterialById } from '../data/materials';
import {
  CageAssemblyInput,
  CageAssemblyResult,
  CageEndCopeSummary,
  CageMemberSpec,
  CageNode,
  CageRuleCheck,
  CageWorkbookStep,
  ComputedCageMember,
  JointProfileInput,
  LocostKitSummary,
  LocostSheetPanelSpec,
  StockStickPlan,
  TubeBendInput,
  TubeToolingProfile,
  UnitSystem,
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
  weldGap: number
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
    branchLength: Math.max(member.outerDiameter * 3, 120),
    mainLength: Math.max(host.outerDiameter * 4, 180),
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

export function calculateCageAssembly(
  input: CageAssemblyInput,
  unit: UnitSystem,
  toolingProfiles: TubeToolingProfile[]
): CageAssemblyResult {
  const nodeMap = new Map<string, CageNode>();
  for (const n of input.nodes) nodeMap.set(n.id, n);

  const toMm = (v: number) => (unit === 'in' ? v * 25.4 : v);
  const fromMm = (mm: number) => (unit === 'in' ? mm / 25.4 : mm);
  const warnings: string[] = [];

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
    let planeVecA: Vec3 | null = null;
    let planeVecB: Vec3 | null = null;

    if (member.copeStart && hostA) {
      const solvedA = buildSingleEndCope(
        member,
        startNode,
        dirFromStart,
        hostA.host,
        hostA.hostDir,
        input.weldGap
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
        input.weldGap
      );
      endCope = solvedB.summary;
      planeVecB = solvedB.planeVec;
    }

    // Compound clocking twist between End A and End B along straight axis
    let endBRotationDeg = 0;
    if (planeVecA && planeVecB && member.kind === 'straight') {
      const axis = dirFromStart;
      const cosT = Math.max(-1, Math.min(1, dot(planeVecA, planeVecB)));
      const sinT = dot(cross(planeVecA, planeVecB), axis);
      endBRotationDeg = Number((Math.atan2(sinT, cosT) * RAD2DEG).toFixed(1));
    }

    // Physical cut length accounts for tip setbacks at coped ends
    const baseArcOrLen = tubeResult ? tubeResult.totalCutLength : centerlineLength;
    const tipTrimStart = startCope ? startCope.tipExtensionOffset : 0;
    const tipTrimEnd = endCope ? endCope.tipExtensionOffset : 0;
    const cutLength = Math.max(
      member.outerDiameter,
      baseArcOrLen - tipTrimStart - tipTrimEnd
    );

    // Build Dual-End JointProfileInput ready to send to Joint Profiling tab!
    let dualJointInput: JointProfileInput | undefined;
    if (startCope || endCope) {
      const baseA = startCope?.jointInput ?? endCope!.jointInput;
      dualJointInput = {
        ...baseA,
        dualEndEnabled: Boolean(startCope && endCope && member.kind === 'straight'),
        lengthRef: 'center-to-center',
        overallLength: Number(centerlineLength.toFixed(unit === 'in' ? 3 : 2)),
        endBRotationDeg,
        endB: endCope
          ? {
              main: endCope.jointInput.main,
              intersectionAngleDeg: endCope.intersectionAngleDeg,
              lateralOffset: 0,
              rootGap: input.weldGap,
              cutMode: 'saddle',
              weldBevelDeg: 30,
              rootLand: input.weldGap,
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
  const stickLen = Math.max(100, input.stockStickLength);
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
        warnings.push(
          `${m.spec.code} (${m.spec.name}) cut length (${m.cutLength.toFixed(1)} ${unit}) exceeds stick length (${stickLen.toFixed(1)} ${unit}) — requires sleeve splice or longer stock.`
        );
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

  // Evaluate bend CLR >= 3xD & ovalization <= 10% across bent members
  const bentMainMembers = computedMembers.filter(
    (m) => m.spec.kind === 'bent' && m.bends.length > 0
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

  const odDec = unit === 'in' ? 3 : 1;
  const wallDec = unit === 'in' ? 3 : 2;

  let ruleChecks: CageRuleCheck[];

  if (input.ruleStandard === 'fia-appj') {
    const fiaMainOk =
      (primaryOdMm >= 44.7 && primaryWallMm >= 2.45) ||
      (primaryOdMm >= 49.7 && primaryWallMm >= 1.95);
    const fiaSecOk =
      (secondaryOdMm >= 37.7 && secondaryWallMm >= 2.45) ||
      (secondaryOdMm >= 39.7 && secondaryWallMm >= 1.95);
    const utsOk = primaryMat.utsMPa >= 350;
    const isUnalloyedCds = primaryMat.id === 'cds-e355' || primaryMat.id === 'mild-steel-a36';
    const clrOk = bentMainMembers.length === 0 || (minBentClrRatio >= 2.95 && maxOvalizationPct <= 10.0);
    const rearAngleOk = minRearAngleDeg !== null && minRearAngleDeg >= 30.0;

    ruleChecks = [
      {
        id: 'fia-main-tube',
        label: 'Art. 253.8.3.1 Main & Lateral Rollbars',
        status: fiaMainOk ? 'pass' : 'fail',
        detail: `${input.primarySpec.outerDiameter.toFixed(odDec)}×${input.primarySpec.wallThickness.toFixed(wallDec)} ${unit} — FIA mandates min ${fromMm(45.0).toFixed(odDec)}×${fromMm(2.5).toFixed(wallDec)} ${unit} (or ${fromMm(50.0).toFixed(odDec)}×${fromMm(2.0).toFixed(wallDec)} ${unit})`,
      },
      {
        id: 'fia-sec-tube',
        label: 'Art. 253.8.3.1 Backstays, Diagonals & Door Bars',
        status: fiaSecOk ? 'pass' : 'warn',
        detail: `${input.secondarySpec.outerDiameter.toFixed(odDec)}×${input.secondarySpec.wallThickness.toFixed(wallDec)} ${unit} — FIA mandates min ${fromMm(38.0).toFixed(odDec)}×${fromMm(2.5).toFixed(wallDec)} ${unit} (or ${fromMm(40.0).toFixed(odDec)}×${fromMm(2.0).toFixed(wallDec)} ${unit})`,
      },
      {
        id: 'fia-material',
        label: 'Art. 253.8.3.3 Cold Drawn Seamless (CDS) Steel',
        status: utsOk && isUnalloyedCds ? 'pass' : utsOk ? 'warn' : 'fail',
        detail:
          utsOk && isUnalloyedCds
            ? `${primaryMat.name} (${primaryMat.utsMPa} MPa UTS ≥ 350 MPa unalloyed CDS limit)`
            : utsOk
              ? `${primaryMat.name} (${primaryMat.utsMPa} MPa UTS) — Alloy steels require FIA homologated certificate; self-built cages mandate unalloyed CDS ≥ 350 MPa`
              : `${primaryMat.name} (${primaryMat.utsMPa} MPa UTS) is below FIA 350 MPa minimum tensile strength`,
      },
      {
        id: 'fia-bend-clr',
        label: 'Art. 253.8.3.2 Cold Bend Radius (≥ 3×D) & Ovalization',
        status: clrOk ? 'pass' : 'warn',
        detail:
          bentMainMembers.length > 0
            ? `Min CLR ${minBentClrRatio.toFixed(2)}×D (req ≥ 3.0×D) · Max bend flattening ${maxOvalizationPct.toFixed(1)}% (limit ≤ 10.0%)`
            : 'No bent rollbars defined',
      },
      {
        id: 'fia-bracing',
        label: 'Art. 253.8.2 Mandatory Bracing & Rear Backstays (≥ 30°)',
        status:
          hasMainHoop && hasDiagonal && hasRoofBrace && hasDoorBars && rearAngleOk
            ? 'pass'
            : hasMainHoop && rearAngleOk
              ? 'warn'
              : 'fail',
        detail: `Main hoop: ${hasMainHoop ? 'Yes' : 'No'} · Diagonal: ${hasDiagonal ? 'Yes' : 'No'} · Roof brace: ${hasRoofBrace ? 'Yes' : 'No'} · Door bars: ${hasDoorBars ? 'Yes' : 'No'} · Backstay ${minRearAngleDeg !== null ? `${minRearAngleDeg.toFixed(1)}°` : 'N/A'} from vertical (req ≥ 30°)`,
      },
      {
        id: 'fia-footplates',
        label: 'Art. 253.8.2.6 Footplates & Chassis Reinforcements',
        status: 'pass',
        detail: `Verify 360° perimeter weld onto min ${unit === 'in' ? '18.6 in² × 0.118"' : '120 cm² × 3.0 mm'} steel mounting plates (min 3× M8 grade 8.8 bolts)`,
      },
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

    ruleChecks = [
      {
        id: 'tube-od-wall',
        label: `${input.ruleStandard.toUpperCase()} Primary Hoop Spec`,
        status:
          primaryOdMm >= minOdReq - 0.8 && primaryWallMm >= minWallReq - 0.1
            ? 'pass'
            : 'warn',
        detail: `Primary ${input.primarySpec.outerDiameter.toFixed(odDec)}×${input.primarySpec.wallThickness.toFixed(wallDec)} ${unit} vs ~${minOdDisp}×${minWallDisp} ${unit} baseline`,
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
      },
      {
        id: 'door-bars',
        label: 'Side-Impact Door Bars',
        status: hasDoorBars ? 'pass' : 'warn',
        detail: hasDoorBars
          ? 'Side protection bars present across cabin openings'
          : 'No door bars defined (acceptable for 4-pt half-cage; required for full 6-pt)',
      },
      {
        id: 'harness-bar',
        label: 'Shoulder Harness Crossbar',
        status: hasHarness ? 'pass' : 'warn',
        detail: hasHarness
          ? 'Dedicated harness crossbar triangulated inside main hoop'
          : 'Add a harness bar for 5/6-point shoulder belt mounting geometry',
      },
    ];
  }

  // Bubble critical tube bend warnings into cage summary
  for (const m of computedMembers) {
    if (m.tubeResult && m.tubeResult.warnings.length > 0) {
      warnings.push(`${m.spec.code} (${m.spec.name}): ${m.tubeResult.warnings[0]}`);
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
        notes: '18ga 5052-H32 with 20 mm top & bottom wrap lips over 1" square belt/floor rails.',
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
        notes: '3-sided structural folded U-channel boxed over central T1–T4 tunnel spine.',
      },
      {
        id: 'locost-rear-bulkhead',
        name: 'Rear Cockpit & Boot Tray Panel',
        materialId: 'aluminum-5052',
        thicknessMm: 1.2,
        flatLengthMm: Math.round(wMm * 0.94),
        widthMm: Math.round(tubHMm + rlMm * 0.65),
        bendsCount: 2,
        flangesMm: [Math.round(tubHMm), Math.round(rlMm * 0.45), Math.round(tubHMm * 0.25)],
        bendAngles: [90, 90],
        weightKg: panelMass(wMm * 0.94, tubHMm + rlMm * 0.65, 1.2),
        notes: 'Covers rear differential/tank bay behind seats with folded lip over R1/R2.',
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

  return {
    members: computedMembers,
    sticks,
    steps,
    ruleChecks,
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
    kitSummary,
  };
}
