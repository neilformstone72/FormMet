import {
  JointProfileInput,
  JointProfileResult,
  JointSamplePoint,
  ProfileGeometry,
} from '../types/engineering';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export interface SectionSample {
  angleDeg: number;
  s: number;
  u: number;
  v: number;
  nu: number;
  nv: number;
}

/**
 * Sample a 2D cross-section profile around its full perimeter (counter-clockwise).
 * u = vertical/major axis in local frame, v = horizontal/minor axis.
 */
export function sampleCrossSection(
  profile: ProfileGeometry,
  numSamples = 360
): { points: SectionSample[]; perimeter: number } {
  const H = Math.max(0.05, profile.height);
  const W =
    profile.shape === 'round' || profile.shape === 'square'
      ? H
      : Math.max(0.05, profile.width);
  const a = H * 0.5;
  const b = W * 0.5;

  if (profile.shape === 'round') {
    const pts: SectionSample[] = [];
    const perim = 2 * Math.PI * a;
    for (let i = 0; i <= numSamples; i++) {
      const frac = i / numSamples;
      const theta = frac * 2 * Math.PI;
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      pts.push({
        angleDeg: frac * 360,
        s: frac * perim,
        u: a * c,
        v: a * s,
        nu: c,
        nv: s,
      });
    }
    return { points: pts, perimeter: perim };
  }

  if (profile.shape === 'oval') {
    // High-resolution arc-length parameterization of an ellipse (a along u, b along v)
    const denseN = 1440;
    const denseU: number[] = [];
    const denseV: number[] = [];
    const cumS: number[] = [0];
    for (let i = 0; i <= denseN; i++) {
      const t = (i / denseN) * 2 * Math.PI;
      const u = a * Math.cos(t);
      const v = b * Math.sin(t);
      denseU.push(u);
      denseV.push(v);
      if (i > 0) {
        const du = u - denseU[i - 1];
        const dv = v - denseV[i - 1];
        cumS.push(cumS[i - 1] + Math.hypot(du, dv));
      }
    }
    const perim = cumS[denseN];
    const pts: SectionSample[] = [];
    let dIdx = 0;
    for (let i = 0; i <= numSamples; i++) {
      const targetS = (i / numSamples) * perim;
      while (dIdx < denseN - 1 && cumS[dIdx + 1] < targetS) {
        dIdx++;
      }
      const segLen = Math.max(1e-9, cumS[dIdx + 1] - cumS[dIdx]);
      const alpha = Math.min(1, Math.max(0, (targetS - cumS[dIdx]) / segLen));
      const t = ((dIdx + alpha) / denseN) * 2 * Math.PI;
      const u = a * Math.cos(t);
      const v = b * Math.sin(t);
      // Outward normal to ellipse (u/a^2, v/b^2)
      const gU = Math.cos(t) / a;
      const gV = Math.sin(t) / b;
      const norm = Math.hypot(gU, gV) || 1;
      pts.push({
        angleDeg: (i / numSamples) * 360,
        s: targetS,
        u,
        v,
        nu: gU / norm,
        nv: gV / norm,
      });
    }
    return { points: pts, perimeter: perim };
  }

  // Square or Rectangular (with corner radius r)
  const r = Math.min(
    Math.max(Math.min(a, b) * 0.02, profile.cornerRadius),
    Math.min(a, b) * 0.95
  );
  const straightU = Math.max(0, 2 * (a - r)); // vertical sides (at v = +-b)
  const straightV = Math.max(0, 2 * (b - r)); // horizontal sides (at u = +-a)
  const arcLen = 0.5 * Math.PI * r;

  // Build exact piecewise perimeter starting at (u = +a, v = 0) moving CCW (+v)
  // Segments:
  // 0: Top-right half flat: (+a, 0) -> (+a, b-r) [len = straightV/2]
  // 1: Corner TR: center (a-r, b-r), theta 0 -> pi/2 [len = arcLen]
  // 2: Right flat: (a-r, +b) -> (-a+r, +b) [len = straightU]
  // 3: Corner BR: center (-a+r, b-r), theta pi/2 -> pi [len = arcLen]
  // 4: Bottom flat: (-a, b-r) -> (-a, -b+r) [len = straightV]
  // 5: Corner BL: center (-a+r, -b+r), theta pi -> 3pi/2 [len = arcLen]
  // 6: Left flat: (-a+r, -b) -> (a-r, -b) [len = straightU]
  // 7: Corner TL: center (a-r, -b+r), theta 3pi/2 -> 2pi [len = arcLen]
  // 8: Top-left half flat: (+a, -b+r) -> (+a, 0) [len = straightV/2]

  const segLengths = [
    straightV * 0.5,
    arcLen,
    straightU,
    arcLen,
    straightV,
    arcLen,
    straightU,
    arcLen,
    straightV * 0.5,
  ];
  const cumBounds: number[] = [0];
  for (let i = 0; i < segLengths.length; i++) {
    cumBounds.push(cumBounds[i] + segLengths[i]);
  }
  const perim = cumBounds[cumBounds.length - 1];

  const evalRoundedRectAtS = (sRaw: number): { u: number; v: number; nu: number; nv: number } => {
    const s = Math.min(perim, Math.max(0, sRaw));
    let seg = 0;
    while (seg < segLengths.length - 1 && s > cumBounds[seg + 1]) seg++;
    const localS = s - cumBounds[seg];
    const len = Math.max(1e-9, segLengths[seg]);
    const t = Math.min(1, Math.max(0, localS / len));

    switch (seg) {
      case 0:
        return { u: a, v: t * (b - r), nu: 1, nv: 0 };
      case 1: {
        const ang = t * (Math.PI * 0.5);
        return {
          u: a - r + r * Math.cos(ang),
          v: b - r + r * Math.sin(ang),
          nu: Math.cos(ang),
          nv: Math.sin(ang),
        };
      }
      case 2:
        return { u: (a - r) - t * straightU, v: b, nu: 0, nv: 1 };
      case 3: {
        const ang = Math.PI * 0.5 + t * (Math.PI * 0.5);
        return {
          u: -a + r + r * Math.cos(ang),
          v: b - r + r * Math.sin(ang),
          nu: Math.cos(ang),
          nv: Math.sin(ang),
        };
      }
      case 4:
        return { u: -a, v: (b - r) - t * straightV, nu: -1, nv: 0 };
      case 5: {
        const ang = Math.PI + t * (Math.PI * 0.5);
        return {
          u: -a + r + r * Math.cos(ang),
          v: -b + r + r * Math.sin(ang),
          nu: Math.cos(ang),
          nv: Math.sin(ang),
        };
      }
      case 6:
        return { u: (-a + r) + t * straightU, v: -b, nu: 0, nv: -1 };
      case 7: {
        const ang = 1.5 * Math.PI + t * (Math.PI * 0.5);
        return {
          u: a - r + r * Math.cos(ang),
          v: -b + r + r * Math.sin(ang),
          nu: Math.cos(ang),
          nv: Math.sin(ang),
        };
      }
      default:
        return { u: a, v: (-b + r) + t * (b - r), nu: 1, nv: 0 };
    }
  };

  const pts: SectionSample[] = [];
  for (let i = 0; i <= numSamples; i++) {
    const frac = i / numSamples;
    const s = frac * perim;
    const val = evalRoundedRectAtS(s);
    pts.push({
      angleDeg: frac * 360,
      s,
      ...val,
    });
  }
  return { points: pts, perimeter: perim };
}

/**
 * Signed distance function for a 2D main profile in its unrotated cross-section (y, z)
 * Negative = inside, 0 = on outer surface, Positive = outside.
 */
function mainProfileSDF(y: number, z: number, main: ProfileGeometry): number {
  if (main.shape === 'flat') {
    return z; // top surface is z = 0
  }
  const H = Math.max(0.05, main.height);
  const W =
    main.shape === 'round' || main.shape === 'square'
      ? H
      : Math.max(0.05, main.width);
  const a = W * 0.5; // Y half-width
  const b = H * 0.5; // Z half-height

  if (main.shape === 'round') {
    return Math.hypot(y, z) - b;
  }

  if (main.shape === 'oval') {
    // Exact distance approximation / implicit function scaled to active unit
    const f = Math.hypot(y / a, z / b) - 1;
    // Scale by approximate gradient inverse so magnitude behaves smoothly
    const gx = y / (a * a);
    const gz = z / (b * b);
    const gNorm = Math.hypot(gx, gz) || 1;
    return f / gNorm;
  }

  // Rounded rectangle SDF
  const r = Math.min(
    Math.max(Math.min(a, b) * 0.02, main.cornerRadius),
    Math.min(a, b) * 0.95
  );
  const qy = Math.abs(y) - (a - r);
  const qz = Math.abs(z) - (b - r);
  return Math.hypot(Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qy, qz), 0) - r;
}

/**
 * Evaluate the highest Z coordinate on the Main Tube outer surface for a given global Y,
 * accounting for Main Tube clocking angle (clockingDeg around X-axis).
 * Also returns the outward unit normal (ny, nz) in global (Y, Z).
 */
function intersectMainSurfaceAtY(
  yGlobal: number,
  main: ProfileGeometry
): { hit: boolean; z: number; ny: number; nz: number } {
  if (main.shape === 'flat') {
    return { hit: true, z: 0, ny: 0, nz: 1 };
  }

  const H = Math.max(0.05, main.height);
  const b = H * 0.5;

  // Exact O(1) closed-form intersection for circular main tubes (rotationally symmetric)
  if (main.shape === 'round') {
    if (Math.abs(yGlobal) > b) {
      return { hit: false, z: 0, ny: yGlobal >= 0 ? 1 : -1, nz: 0 };
    }
    const zHit = Math.sqrt(Math.max(0, b * b - yGlobal * yGlobal));
    return {
      hit: true,
      z: zHit,
      ny: yGlobal / b,
      nz: zHit / b,
    };
  }

  const phiM = main.clockingDeg * DEG2RAD;
  const cosM = Math.cos(phiM);
  const sinM = Math.sin(phiM);

  // Exact O(1) quadratic intersection for rotated elliptical/oval main tubes
  if (main.shape === 'oval') {
    const a = Math.max(0.05, main.width) * 0.5;
    const invA2 = 1 / (a * a);
    const invB2 = 1 / (b * b);
    const A = sinM * sinM * invA2 + cosM * cosM * invB2;
    const bHalf = yGlobal * cosM * sinM * (invA2 - invB2);
    const C = yGlobal * yGlobal * (cosM * cosM * invA2 + sinM * sinM * invB2) - 1;
    const disc = bHalf * bHalf - A * C;
    if (disc < 0) {
      return { hit: false, z: 0, ny: yGlobal >= 0 ? 1 : -1, nz: 0 };
    }
    const zHit = (-bHalf + Math.sqrt(disc)) / A;
    const yl = yGlobal * cosM + zHit * sinM;
    const zl = -yGlobal * sinM + zHit * cosM;
    const glY = yl * invA2;
    const glZ = zl * invB2;
    const gy = glY * cosM - glZ * sinM;
    const gz = glY * sinM + glZ * cosM;
    const gLen = Math.hypot(gy, gz) || 1;
    return {
      hit: true,
      z: zHit,
      ny: gy / gLen,
      nz: gz / gLen,
    };
  }

  // Rotate global (y, z) into main-local (yl, zl) by -phiM
  const toLocal = (yg: number, zg: number) => ({
    yl: yg * cosM + zg * sinM,
    zl: -yg * sinM + zg * cosM,
  });

  const maxHalfExtent =
    Math.max(main.height, main.width) * 0.8 + Math.max(0.05, main.height * 0.1);
  const sdfTol = maxHalfExtent * 1e-5;

  // Convex rounded-rectangle scan (36 steps is sufficient to bracket top surface cleanly)
  const scanSteps = 36;
  let prevZ = maxHalfExtent;
  const prevLoc = toLocal(yGlobal, prevZ);
  let prevSdf = mainProfileSDF(prevLoc.yl, prevLoc.zl, main);

  let bracketTop: number | null = null;
  let bracketBot: number | null = null;

  for (let i = 1; i <= scanSteps; i++) {
    const zCur = maxHalfExtent - (2 * maxHalfExtent * i) / scanSteps;
    const loc = toLocal(yGlobal, zCur);
    const sdf = mainProfileSDF(loc.yl, loc.zl, main);
    if (prevSdf > sdfTol && sdf <= sdfTol) {
      bracketTop = prevZ;
      bracketBot = zCur;
      break;
    }
    prevZ = zCur;
    prevSdf = sdf;
  }

  if (bracketTop === null || bracketBot === null) {
    // Check if the ray barely grazes or misses entirely (overhang)
    return { hit: false, z: 0, ny: yGlobal >= 0 ? 1 : -1, nz: 0 };
  }

  // Bisection to 1e-5 precision
  let lo = bracketBot;
  let hi = bracketTop;
  for (let it = 0; it < 26; it++) {
    const mid = 0.5 * (lo + hi);
    const loc = toLocal(yGlobal, mid);
    const sdf = mainProfileSDF(loc.yl, loc.zl, main);
    if (sdf <= sdfTol) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  const zHit = 0.5 * (lo + hi);

  // Compute outward normal via central finite difference in global (Y, Z)
  const eps = Math.max(
    1e-4,
    Math.min(main.height, main.width || main.height) * 0.002
  );
  const sdfY1 = (() => {
    const l = toLocal(yGlobal + eps, zHit);
    return mainProfileSDF(l.yl, l.zl, main);
  })();
  const sdfY0 = (() => {
    const l = toLocal(yGlobal - eps, zHit);
    return mainProfileSDF(l.yl, l.zl, main);
  })();
  const sdfZ1 = (() => {
    const l = toLocal(yGlobal, zHit + eps);
    return mainProfileSDF(l.yl, l.zl, main);
  })();
  const sdfZ0 = (() => {
    const l = toLocal(yGlobal, zHit - eps);
    return mainProfileSDF(l.yl, l.zl, main);
  })();

  const gy = sdfY1 - sdfY0;
  const gz = sdfZ1 - sdfZ0;
  const gLen = Math.hypot(gy, gz) || 1;

  return {
    hit: true,
    z: zHit,
    ny: gy / gLen,
    nz: gz / gLen,
  };
}

function solveJointEnd(
  branch: ProfileGeometry,
  outerSamples: SectionSample[],
  branchT: number,
  endSpec: {
    main: ProfileGeometry;
    intersectionAngleDeg: number;
    lateralOffset: number;
    rootGap: number;
    cutMode: JointProfileInput['cutMode'];
    weldBevelDeg: number;
    rootLand: number;
  },
  extraBranchClockingDeg = 0
) {
  const alphaDeg = Math.min(90, Math.max(15, endSpec.intersectionAngleDeg));
  const alphaRad = alphaDeg * DEG2RAD;
  const sinA = Math.sin(alphaRad);
  const cosA = Math.cos(alphaRad);

  const wVec = { x: cosA, y: 0, z: sinA };
  const u0 = { x: -sinA, y: 0, z: cosA };
  const v0 = { x: 0, y: 1, z: 0 };

  const phiB = (branch.clockingDeg + extraBranchClockingDeg) * DEG2RAD;
  const cosB = Math.cos(phiB);
  const sinB = Math.sin(phiB);

  const uVec = {
    x: cosB * u0.x + sinB * v0.x,
    y: cosB * u0.y + sinB * v0.y,
    z: cosB * u0.z + sinB * v0.z,
  };
  const vVec = {
    x: -sinB * u0.x + cosB * v0.x,
    y: -sinB * u0.y + cosB * v0.y,
    z: -sinB * u0.z + cosB * v0.z,
  };

  const rawSamples: JointSamplePoint[] = [];
  let minZ = Infinity;
  let maxZ = -Infinity;
  let maxBevel = -Infinity;
  let minBevel = Infinity;
  let sumAbsBevel = 0;
  let overhangCount = 0;

  const isWeldPrep = endSpec.cutMode === 'weld-prep';
  const effectiveLand = isWeldPrep
    ? Math.min(branchT * 0.8, Math.max(0, endSpec.rootLand))
    : 0;
  const weldPrepExtraZ = isWeldPrep
    ? Math.max(0, branchT - effectiveLand) *
      Math.tan(Math.min(60, Math.max(0, endSpec.weldBevelDeg)) * DEG2RAD)
    : 0;

  for (let i = 0; i < outerSamples.length; i++) {
    const sp = outerSamples[i];
    const uo = sp.u;
    const vo = sp.v;
    const ui = sp.u - sp.nu * branchT;
    const vi = sp.v - sp.nv * branchT;

    const yOuter = endSpec.lateralOffset + uo * uVec.y + vo * vVec.y;
    const yInner = endSpec.lateralOffset + ui * uVec.y + vi * vVec.y;

    const hitOuter =
      endSpec.cutMode === 'miter'
        ? { hit: true, z: 0, ny: 0, nz: 1 }
        : intersectMainSurfaceAtY(yOuter, endSpec.main);
    const hitInner =
      endSpec.cutMode === 'miter'
        ? { hit: true, z: 0, ny: 0, nz: 1 }
        : intersectMainSurfaceAtY(yInner, endSpec.main);

    if (!hitOuter.hit) overhangCount++;

    const zBaseOuter = uo * uVec.z + vo * vVec.z;
    const zBaseInner = ui * uVec.z + vi * vVec.z;

    const zOuterRaw = (hitOuter.z - zBaseOuter) / sinA + endSpec.rootGap;
    const zInnerRaw = (hitInner.z - zBaseInner) / sinA + endSpec.rootGap;

    const zPrepOuter = isWeldPrep ? zOuterRaw + weldPrepExtraZ : zOuterRaw;

    const bevelAngleDeg = Math.atan2(zOuterRaw - zInnerRaw, branchT) * RAD2DEG;
    const dotWN = Math.abs(wVec.y * hitOuter.ny + wVec.z * hitOuter.nz);
    const dihedralDeg = Math.acos(Math.min(1, dotWN)) * RAD2DEG;

    const p3Outer = {
      x: uo * uVec.x + vo * vVec.x + zOuterRaw * wVec.x,
      y: yOuter,
      z: zBaseOuter + zOuterRaw * wVec.z,
    };
    const p3Inner = {
      x: ui * uVec.x + vi * vVec.x + zInnerRaw * wVec.x,
      y: yInner,
      z: zBaseInner + zInnerRaw * wVec.z,
    };

    if (zOuterRaw < minZ) minZ = zOuterRaw;
    if (zOuterRaw > maxZ) maxZ = zOuterRaw;
    if (bevelAngleDeg > maxBevel) maxBevel = bevelAngleDeg;
    if (bevelAngleDeg < minBevel) minBevel = bevelAngleDeg;
    sumAbsBevel += Math.abs(bevelAngleDeg);

    rawSamples.push({
      index: i,
      angleDeg: sp.angleDeg,
      perimeterPos: sp.s,
      uOuter: uo,
      vOuter: vo,
      uInner: ui,
      vInner: vi,
      zOuter: zOuterRaw,
      zInner: zInnerRaw,
      zPrepOuter,
      bevelAngleDeg,
      dihedralDeg,
      hitMain: hitOuter.hit,
      point3DOuter: p3Outer,
      point3DInner: p3Inner,
    });
  }

  const overhangPct = (overhangCount / rawSamples.length) * 100;
  // Planar saw miters cut both walls cleanly; saddle/weld-prep perpendicular cuts foul inner root if bevel < -55 deg
  const innerInterferenceRisk = endSpec.cutMode !== 'miter' && minBevel < -55;

  return {
    samples: rawSamples,
    minZOuter: minZ,
    maxZOuter: maxZ,
    cutDepthSpan: maxZ - minZ,
    maxBevelDeg: maxBevel,
    minBevelDeg: minBevel,
    avgAbsBevelDeg: sumAbsBevel / rawSamples.length,
    overhangCount,
    overhangPct,
    innerInterferenceRisk,
  };
}

export function calculateJointProfile(input: JointProfileInput): JointProfileResult {
  const alphaDeg = Math.min(90, Math.max(15, input.intersectionAngleDeg));

  const branchT = Math.max(
    0.005,
    Math.min(
      Math.min(
        input.branch.height,
        input.branch.shape === 'round' || input.branch.shape === 'square'
          ? input.branch.height
          : input.branch.width
      ) * 0.42,
      input.branch.wallThickness
    )
  );

  const numSamples = 180;
  const { points: outerSamples, perimeter: branchPerimeter } = sampleCrossSection(
    input.branch,
    numSamples
  );

  const innerProfile: ProfileGeometry = {
    ...input.branch,
    height: Math.max(0.02, input.branch.height - 2 * branchT),
    width: Math.max(
      0.02,
      (input.branch.shape === 'round' || input.branch.shape === 'square'
        ? input.branch.height
        : input.branch.width) -
        2 * branchT
    ),
    cornerRadius: Math.max(0.005, input.branch.cornerRadius - branchT),
  };
  const { perimeter: branchInnerPerimeter } = sampleCrossSection(innerProfile, 60);

  const endARes = solveJointEnd(
    input.branch,
    outerSamples,
    branchT,
    {
      main: input.main,
      intersectionAngleDeg: input.intersectionAngleDeg,
      lateralOffset: input.lateralOffset,
      rootGap: input.rootGap,
      cutMode: input.cutMode,
      weldBevelDeg: input.weldBevelDeg,
      rootLand: input.rootLand,
    },
    0
  );

  const warnings: string[] = [];
  if (endARes.overhangCount > 0) {
    warnings.push(
      `End A: Branch extends past main profile width (${endARes.overhangPct.toFixed(0)}% of perimeter overhangs).`
    );
  }
  if (endARes.innerInterferenceRisk) {
    warnings.push(
      `End A: Steep negative wall bevel (${endARes.minBevelDeg.toFixed(1)}°) — grind/bevel inner edge to prevent root fouling.`
    );
  }
  if (alphaDeg < 25) {
    warnings.push(
      `End A: Shallow intersection angle (${alphaDeg.toFixed(0)}°) creates an elongated feather tip prone to weld burn-through.`
    );
  }

  const dualEndEnabled = Boolean(input.dualEndEnabled);
  let endBResult;
  let tipToTipLength: number | undefined;
  let centerToCenterLength: number | undefined;
  let valleyToValleyLength: number | undefined;
  let copeOverlapWarning = false;

  if (dualEndEnabled) {
    const endBSpec = input.endB ?? {
      main: input.main,
      intersectionAngleDeg: input.intersectionAngleDeg,
      lateralOffset: input.lateralOffset,
      rootGap: input.rootGap,
      cutMode: input.cutMode,
      weldBevelDeg: input.weldBevelDeg,
      rootLand: input.rootLand,
    };
    const endBRot = input.endBRotationDeg ?? 0;
    endBResult = solveJointEnd(input.branch, outerSamples, branchT, endBSpec, endBRot);

    const rawOverall = Math.max(
      input.branch.height * 1.2,
      input.overallLength ?? Math.max(input.branchLength, input.branch.height * 4)
    );
    const refMode = input.lengthRef ?? 'tip-to-tip';
    if (refMode === 'center-to-center') {
      centerToCenterLength = rawOverall;
      tipToTipLength =
        centerToCenterLength - endARes.minZOuter - endBResult.minZOuter;
    } else {
      tipToTipLength = rawOverall;
      centerToCenterLength =
        tipToTipLength + endARes.minZOuter + endBResult.minZOuter;
    }
    valleyToValleyLength =
      centerToCenterLength - endARes.maxZOuter - endBResult.maxZOuter;

    if (valleyToValleyLength < 0) {
      copeOverlapWarning = true;
      warnings.push(
        `End A and End B cope cuts overlap by ${Math.abs(valleyToValleyLength).toFixed(2)} — increase overall brace length.`
      );
    }
    if (endBResult.overhangCount > 0) {
      warnings.push(
        `End B: Branch extends past Main B profile width (${endBResult.overhangPct.toFixed(0)}% overhangs).`
      );
    }
    if (endBResult.innerInterferenceRisk) {
      warnings.push(
        `End B: Steep negative wall bevel (${endBResult.minBevelDeg.toFixed(1)}°) — bevel inner wall for root clearance.`
      );
    }
  }

  return {
    branchPerimeter,
    branchInnerPerimeter,
    samples: endARes.samples,
    minZOuter: endARes.minZOuter,
    maxZOuter: endARes.maxZOuter,
    cutDepthSpan: endARes.cutDepthSpan,
    maxBevelDeg: endARes.maxBevelDeg,
    minBevelDeg: endARes.minBevelDeg,
    avgAbsBevelDeg: endARes.avgAbsBevelDeg,
    overhangCount: endARes.overhangCount,
    overhangPct: endARes.overhangPct,
    innerInterferenceRisk: endARes.innerInterferenceRisk,
    dualEndEnabled,
    endBResult,
    tipToTipLength,
    centerToCenterLength,
    valleyToValleyLength,
    copeOverlapWarning,
    warnings,
  };
}
