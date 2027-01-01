import * as THREE from 'three';

export interface EscortFrontToMidShellParams {
  variant: 'mk2' | 'mk1';
  group: THREE.Group;
  toScene: (x: number, z: number, y: number) => THREE.Vector3;
  sampleSideSkinY: (x: number, z: number) => number;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  frontAxleX: number;
  yStrutAbs: number;
  zPanFloor: number;
  strutHoleR: number;
  strutStudPcdR: number;
  floorOuterY: number;
  beltZ: number;
  aPillarTop: {
    xFront: number;
    xRear: number;
    yOut: number;
    z: number;
  };
  bPostX: number;
  includeStdSeatCrossmembers: boolean;
}

const cl01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sm = (e0: number, e1: number, x: number) => {
  const t = cl01((x - e0) / Math.max(1e-6, e1 - e0));
  return t * t * (3 - 2 * t);
};

interface MeshBuilder {
  pos: number[];
  idx: number[];
  appendGrid: (
    segU: number,
    segV: number,
    evalPt: (u: number, v: number) => [number, number, number],
    skipCell?: (uM: number, vM: number) => boolean
  ) => void;
  appendBox: (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    y0: number,
    y1: number
  ) => void;
  build: (name: string, mat: THREE.Material) => THREE.Mesh;
}

function createMeshBuilder(
  toScene: (x: number, z: number, y: number) => THREE.Vector3,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): MeshBuilder {
  const pos: number[] = [];
  const idx: number[] = [];

  const appendGrid = (
    segU: number,
    segV: number,
    evalPt: (u: number, v: number) => [number, number, number],
    skipCell?: (uM: number, vM: number) => boolean
  ) => {
    const baseV = pos.length / 3;
    const stride = segV + 1;
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      for (let iv = 0; iv <= segV; iv++) {
        const v = iv / segV;
        const [ex, ez, ey] = evalPt(u, v);
        const pt = toScene(ex, ez, ey);
        pos.push(pt.x, pt.y, pt.z);
      }
    }
    for (let iu = 0; iu < segU; iu++) {
      const uM = (iu + 0.5) / segU;
      for (let iv = 0; iv < segV; iv++) {
        const vM = (iv + 0.5) / segV;
        if (skipCell && skipCell(uM, vM)) continue;
        const a = baseV + iu * stride + iv;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        idx.push(a, b, d, a, d, c);
      }
    }
  };

  const appendBox = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    y0: number,
    y1: number
  ) => {
    const minX = Math.min(x0, x1);
    const maxX = Math.max(x0, x1);
    const minZ = Math.min(z0, z1);
    const maxZ = Math.max(z0, z1);
    const minY = Math.min(y0, y1);
    const maxY = Math.max(y0, y1);
    const base = pos.length / 3;
    const corners: Array<[number, number, number]> = [
      [minX, minZ, minY],
      [maxX, minZ, minY],
      [maxX, maxZ, minY],
      [minX, maxZ, minY],
      [minX, minZ, maxY],
      [maxX, minZ, maxY],
      [maxX, maxZ, maxY],
      [minX, maxZ, maxY],
    ];
    for (const [cx, cz, cy] of corners) {
      const p = toScene(cx, cz, cy);
      pos.push(p.x, p.y, p.z);
    }
    const faces = [
      [0, 1, 2, 3],
      [4, 7, 6, 5],
      [0, 4, 5, 1],
      [3, 2, 6, 7],
      [0, 3, 7, 4],
      [1, 5, 6, 2],
    ];
    for (const [a, b, c, d] of faces) {
      idx.push(base + a, base + b, base + c, base + a, base + c, base + d);
    }
  };

  const build = (name: string, mat: THREE.Material) => {
    const geo = trackGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    return mesh;
  };

  return { pos, idx, appendGrid, appendBox, build };
}

/**
 * Builds the front-to-mid standard Ford Escort Mk1 / Mk2 bodyshell structural panels
 * strictly front-to-back from Magnum Classic Ford Vol. 1 & Ford Section 44-9 datums:
 *   1. Under-Wing Strut Top Suspension Support Assemblies (25-19-45-0 / 25-16-45-0 + 25-16-45-3/4)
 *   2. Front Splash Shields (A-Panels) & Stiffeners (25-19-39-1/2 + 25-19-39-5 / 25-16-39-1/2)
 *   3. Front Door Jamb / A-Post & Inner Screen Pillar Assemblies (25-19-40-1..8 / 25-16-40-1..8)
 *   4. Full Boxed Inner/Outer Sills w/ 2-Door Step, End Closing Panels & Jacking Supports
 *      (25-19-00-1/2, 25-16-06-1/2, 25-19-76-5/6, 25-19-78-0)
 *   5. S-Curved Centre Chassis Rails & Rear Chassis Spring Hangers
 *      (25-19-81-1R/2R / 25-16-81-1R/2R + 25-19-81-20 at exact Sec 44-9 X=-509.25, |Y|=514.8, Z=-41.35)
 *   6. OEM Front Seat Mount Crossmembers (25-19-76-0 / 25-16-76-0, mounted in bare/standard shell view)
 */
export function buildEscortFrontToMidShellPanels(params: EscortFrontToMidShellParams): void {
  const {
    variant,
    group,
    toScene,
    sampleSideSkinY,
    trackGeo,
    trackMat,
    frontAxleX,
    yStrutAbs,
    zPanFloor,
    strutHoleR,
    strutStudPcdR,
    floorOuterY,
    beltZ,
    aPillarTop,
    bPostX,
    includeStdSeatCrossmembers,
  } = params;

  const prefix = variant === 'mk2' ? 'escort-mk2' : 'escort-mk1';
  const yInnerSill = floorOuterY - 2; // 668 mm Mk2 / 658 mm Mk1 (flange mates to floorpan lip; >= 20 mm clear of cage plinths)

  // Shared stamped steel materials (subtle tonal contrast between structural sub-assemblies)
  const matStrutSupport = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x626b78,
      roughness: 0.46,
      metalness: 0.56,
      side: THREE.DoubleSide,
    })
  );
  const matSplashShield = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6a7380,
      roughness: 0.48,
      metalness: 0.52,
      side: THREE.DoubleSide,
    })
  );
  const matAPost = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x747e8c,
      roughness: 0.44,
      metalness: 0.56,
      side: THREE.DoubleSide,
    })
  );
  const matSillSteel = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6d7684,
      roughness: 0.46,
      metalness: 0.55,
      side: THREE.DoubleSide,
    })
  );
  const matCentreRail = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x717b88,
      roughness: 0.43,
      metalness: 0.58,
      side: THREE.DoubleSide,
    })
  );
  const matSeatCross = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7f8895,
      roughness: 0.45,
      metalness: 0.54,
      side: THREE.DoubleSide,
    })
  );

  // =========================================================================
  // 1. UNDER-WING STRUT TOP SUSPENSION SUPPORT ASSEMBLIES
  //    Magnum 25-19-45-0 / 25-16-45-0 (Pan + Twin Flared Side Support Legs 25-16-45-3/4)
  //    Seated directly underneath the MacPherson strut dome (Mk2 |Y|=455, Mk1 |Y|=498)
  // =========================================================================
  for (const sign of [1, -1] as const) {
    const sideTag = sign === 1 ? 'left' : 'right';
    const b = createMeshBuilder(toScene, trackGeo);
    const xStrut = frontAxleX;
    const yStrut = yStrutAbs;

    // 1a. Cupped squircle under-wing suspension support pan (25-19-45-1 / 25-16-45-1)
    const panRx = 90;
    const panRy = 74;
    b.appendGrid(
      26,
      24,
      (u, v) => {
        const sx = -1 + 2 * u;
        const sy = -1 + 2 * v;
        const x = xStrut + sx * panRx;
        const absY = yStrut + sy * panRy;
        // Rounded squircle outer lip rising 10 mm to spot-weld beneath top suspension panel
        const rEdge = Math.pow(Math.pow(Math.abs(sx), 3.4) + Math.pow(Math.abs(sy), 3.4), 1 / 3.4);
        const lipUp = sm(0.76, 1.0, rEdge);
        const z = zPanFloor + 10.5 * lipUp;
        return [x, z, sign * absY];
      },
      (uM, vM) => {
        const sx = -1 + 2 * uM;
        const sy = -1 + 2 * vM;
        const rEdge = Math.pow(Math.pow(Math.abs(sx), 3.4) + Math.pow(Math.abs(sy), 3.4), 1 / 3.4);
        if (rEdge > 1.04) return true;
        const xM = xStrut + sx * panRx;
        const yM = yStrut + sy * panRy;
        // Central MacPherson strut aperture
        if (Math.hypot(xM - xStrut, yM - yStrut) < strutHoleR + 1) return true;
        // 3 strut top stud holes (120 deg pattern matching inner wing top)
        for (const angDeg of [90, 210, 330]) {
          const rad = (angDeg * Math.PI) / 180;
          const hx = xStrut + Math.cos(rad) * strutStudPcdR;
          const hy = yStrut + Math.sin(rad) * strutStudPcdR;
          if (Math.hypot(xM - hx, yM - hy) < 7.5) return true;
        }
        return false;
      }
    );

    // 1b. Twin vertical flared hat-section wheelhouse support legs (25-16-45-3/4)
    //     Sweep down the wheelhouse face of the inner wing flitch from the pan (z=554)
    //     onto the upper chassis rail shoulder (z=162), staying >115 mm inboard of the front tyre.
    for (const legDir of [-1, 1] as const) {
      const xTopC = xStrut + legDir * 66;
      const xBotC = xStrut + legDir * 44;
      const zBot = 164;
      const zTop = zPanFloor + 2;
      b.appendGrid(16, 20, (u, v) => {
        // u: 0..1 across hat-channel cross section (flange -> web -> crown -> web -> flange)
        // v: 0 (bottom @ chassis rail) -> 1 (top @ under-wing pan)
        const z = zBot + (zTop - zBot) * v;
        const flare = sm(0.72, 1.0, v); // flared collar at top under pan
        const xCenter = xBotC + (xTopC - xBotC) * v;
        const halfSpan = 21 + 14 * flare;
        const localX = (-1 + 2 * u) * halfSpan;
        const x = xCenter + localX;

        // Hat-section outboard projection (14 mm proud of inner wing wheelhouse wall)
        const aU = Math.abs(-1 + 2 * u);
        const hatDepth = 15 * (1 - sm(0.46, 0.72, aU));
        // Follows the inner wing flitch slope from |y|=366 at chassis rail up to |y|=422 under pan
        const flitchBaseY = 366 + 56 * Math.pow(v, 1.25);
        const absY = flitchBaseY + hatDepth;
        return [x, z, sign * absY];
      });
    }

    group.add(b.build(`${prefix}-underwing-strut-support-${sideTag}`, matStrutSupport));
  }

  // =========================================================================
  // 2. FRONT SPLASH SHIELDS (A-PANELS) & STIFFENERS
  //    Magnum 25-19-39-1/2 + 25-19-39-5 (Mk1: 25-16-39-1/2)
  //    Seals rear of front wheelhouse between inner wing/bulkhead cheek and outer front wing
  // =========================================================================
  for (const sign of [1, -1] as const) {
    const sideTag = sign === 1 ? 'left' : 'right';
    const b = createMeshBuilder(toScene, trackGeo);
    const zBot = 38;
    const zTop = beltZ - 14;

    // 2a. Main triangular-trapezoidal splash shield bulkhead (x = 992 at inboard -> 968 at outer wing)
    b.appendGrid(16, 28, (u, v) => {
      const z = zBot + (zTop - zBot) * v;
      const ySkinMax = sampleSideSkinY(976, z) - 10;
      const yIn = yInnerSill - 14 * sm(0.55, 1.0, v); // ties cleanly into bulkhead outer cheek
      const yOut = Math.max(yIn + 14, ySkinMax);
      const absY = yIn + (yOut - yIn) * u;

      // Sweeps gently aft toward outer wing + bold vertical stepped stiffening channel (Magnum p.12/32)
      const stepFlute = 11 * sm(0.28, 0.42, u) * (1 - sm(0.66, 0.78, u)) * sm(0.08, 0.2, v) * (1 - sm(0.88, 0.98, v));
      const x = 992 - 22 * u + stepFlute;
      return [x, z, sign * absY];
    });

    // 2b. Forward upturned outer rubber-seal mounting lip (hugs inner face of front wing)
    b.appendGrid(4, 24, (u, v) => {
      const z = zBot + (zTop - zBot) * v;
      const yOut = Math.max(yInnerSill + 14, sampleSideSkinY(976, z) - 10);
      const x = 970 + 13 * u;
      return [x, z, sign * (yOut - 1.5 * u)];
    });

    // 2c. Vertical folded Splash Shield Stiffener channel (25-19-39-5 / 25-16-39-5) on rear face
    b.appendGrid(6, 20, (u, v) => {
      const z = zBot + 36 + (zTop - zBot - 74) * v;
      const ySkinMax = sampleSideSkinY(972, z) - 14;
      const yMid = (yInnerSill + ySkinMax) * 0.5;
      const localY = (-1 + 2 * u) * 18;
      const hatX = -12 * (1 - sm(0.45, 0.75, Math.abs(-1 + 2 * u)));
      return [976 + hatX, z, sign * Math.min(ySkinMax, Math.max(yInnerSill + 4, yMid + localY))];
    });

    group.add(b.build(`${prefix}-front-splash-shield-${sideTag}`, matSplashShield));
  }

  // =========================================================================
  // 3. FRONT DOOR JAMB / A-POST & INNER SCREEN PILLAR ASSEMBLIES
  //    Magnum 25-19-40-1/2 (Door Jamb) + 25-19-40-3/4 (Inner Jamb) + 25-19-40-7/8 (Inner Screen Pillar)
  // =========================================================================
  for (const sign of [1, -1] as const) {
    const sideTag = sign === 1 ? 'left' : 'right';
    const b = createMeshBuilder(toScene, trackGeo);
    const zBot = 36;
    const zTop = beltZ;
    const xFrontJamb = 968;
    const xRearJamb = 898;

    // 3a. Outer Door Jamb rearward-facing hinge wall (25-19-40-1/2) at x = 898 mm
    //     Includes recessed upper & lower door hinge pockets w/ bolt holes + central check-strap slot
    const isHingeWallHole = (yFrac: number, z: number): boolean => {
      if (yFrac < 0.25 || yFrac > 0.78) return false;
      // Central door check-strap rectangular slot (z = 354..394 mm)
      if (z > 354 && z < 394 && yFrac > 0.36 && yFrac < 0.66) return true;
      // Upper hinge twin bolt holes (z = 514 & 544 mm)
      if (Math.hypot((yFrac - 0.52) * 80, z - 514) < 6.5) return true;
      if (Math.hypot((yFrac - 0.52) * 80, z - 544) < 6.5) return true;
      // Lower hinge twin bolt holes (z = 192 & 222 mm)
      if (Math.hypot((yFrac - 0.52) * 80, z - 192) < 6.5) return true;
      if (Math.hypot((yFrac - 0.52) * 80, z - 222) < 6.5) return true;
      return false;
    };

    b.appendGrid(
      14,
      36,
      (u, v) => {
        const z = zBot + (zTop - zBot) * v;
        const yIn = yInnerSill + 2;
        const yOut = Math.max(yIn + 18, sampleSideSkinY(xRearJamb, z) - 10);
        const absY = yIn + (yOut - yIn) * u;
        // Upper (z=529) & lower (z=207) recessed door-hinge mounting pockets (+10 mm forward recess)
        const pocketY = sm(0.22, 0.32, u) * (1 - sm(0.72, 0.84, u));
        const upPocket = (1 - sm(26, 36, Math.abs(z - 529))) * pocketY;
        const loPocket = (1 - sm(26, 36, Math.abs(z - 207))) * pocketY;
        const x = xRearJamb + 10 * Math.max(upPocket, loPocket);
        return [x, z, sign * absY];
      },
      (uM, vM) => {
        const zM = zBot + (zTop - zBot) * vM;
        return isHingeWallHole(uM, zM);
      }
    );

    // 3b. Outer side closing cheek of Door Jamb (runs from x=968 aft to x=898, hugging side skin - 10 mm)
    b.appendGrid(8, 28, (u, v) => {
      const x = xRearJamb + (xFrontJamb - xRearJamb) * u;
      const z = zBot + (zTop - zBot) * v;
      const yOut = Math.max(yInnerSill + 18, sampleSideSkinY(x, z) - 10);
      return [x, z, sign * yOut];
    });

    // 3c. Rearward door-shut weatherstrip pinch flange at |y| = yInnerSill + 2, x = 886..898 mm
    b.appendGrid(3, 24, (u, v) => {
      const x = xRearJamb - 12 * u;
      const z = zBot + 108 + (zTop - (zBot + 108)) * v;
      return [x, z, sign * (yInnerSill + 2)];
    });

    // 3d. Inner Door Jamb cabin closing plate (25-19-40-3/4) at |y| = yInnerSill + 2
    //     Closes A-post into a full box section with twin tall pierced access/lightening apertures
    b.appendGrid(
      12,
      32,
      (u, v) => {
        const x = xRearJamb + (990 - xRearJamb) * u;
        const z = 44 + (zTop - 44) * v;
        // Embossed perimeter stiffening bead around upper & lower access cutouts
        const ribUp = 1 - sm(0.08, 0.16, Math.abs(Math.hypot((u - 0.5) * 2.1, (z - 505) / 86) - 0.85));
        const ribLo = 1 - sm(0.08, 0.16, Math.abs(Math.hypot((u - 0.5) * 2.1, (z - 215) / 86) - 0.85));
        const yOff = 4 * Math.max(ribUp, ribLo);
        return [x, z, sign * (yInnerSill + 2 + yOff)];
      },
      (uM, vM) => {
        const zM = 44 + (zTop - 44) * vM;
        // Two tall pierced access/hinge-bolt cutouts matching Magnum 25-19-40-3/4 & 25-16-40-3/4
        if (uM > 0.24 && uM < 0.76 && zM > 142 && zM < 288) return true;
        if (uM > 0.24 && uM < 0.76 && zM > 432 && zM < 578) return true;
        return false;
      }
    );

    // 3e. Inner Screen Pillar / Boxed Upper A-Pillar Post (25-19-40-7/8 / 25-16-40-7/8)
    //     Rises continuously from top of A-post door jamb up along windscreen rake to roof cant corner
    const apBaseXFront = 958;
    const apBaseXRear = 906;
    const apBaseYOut = Math.min(sampleSideSkinY(932, zTop) - 12, variant === 'mk2' ? 748 : 736);
    const apThick = 24;
    // Outer cheek, front windscreen pinch wall, and inner cabin wall of inner screen pillar
    const buildPillarStrip = (
      evalCorner: (t: number, s: number) => [number, number, number]
    ) => {
      b.appendGrid(16, 4, (u, v) => evalCorner(u, v));
    };
    const apInterp = (t: number) => ({
      xF: apBaseXFront + (aPillarTop.xFront - apBaseXFront) * t,
      xR: apBaseXRear + (aPillarTop.xRear - apBaseXRear) * t,
      yO: apBaseYOut + (aPillarTop.yOut - apBaseYOut) * t,
      z: zTop + (aPillarTop.z - zTop) * t,
    });
    // Outboard face (parallel to exterior A-pillar skin, 12..14 mm inside)
    buildPillarStrip((t, s) => {
      const p = apInterp(t);
      return [p.xR + (p.xF - p.xR) * s, p.z, sign * p.yO];
    });
    // Inboard cabin face
    buildPillarStrip((t, s) => {
      const p = apInterp(t);
      return [p.xR + (p.xF - p.xR) * s, p.z, sign * (p.yO - apThick)];
    });
    // Forward windscreen rabbet face
    buildPillarStrip((t, s) => {
      const p = apInterp(t);
      return [p.xF, p.z, sign * (p.yO - apThick * s)];
    });
    // Rearward door-frame shut face
    buildPillarStrip((t, s) => {
      const p = apInterp(t);
      return [p.xR, p.z, sign * (p.yO - apThick * s)];
    });

    group.add(b.build(`${prefix}-a-post-jamb-${sideTag}`, matAPost));
  }

  // =========================================================================
  // 4. FULL BOXED INNER & OUTER SILL ASSEMBLIES, CLOSING PANELS & JACKING SUPPORTS
  //    Magnum 25-19-00-1/2 (2-Door Full Sill w/ Door Step) + 25-16-06-1/2 (Inner Sill)
  //    + 25-19-76-5/6 (Rear Sill Closing Panel) + 25-19-78-0 (Jacking Point Supports)
  // =========================================================================
  for (const sign of [1, -1] as const) {
    const sideTag = sign === 1 ? 'left' : 'right';
    const b = createMeshBuilder(toScene, trackGeo);
    const xSillFront = 966;
    const xSillRear = -648;
    const zSillBot = 28;
    const zPinchBot = 17; // bottom spot-welded pinch-weld seam flange (11 mm deep)

    // Authentic 2-door stepped doorstep profile (Magnum p.6 & p.28):
    //   - Low horizontal door-tread shelf (z=142) across the 2-door aperture (x = bPostX..966)
    //   - Crisp step UP behind B-post to z=190 along the rear quarter lock-pillar & wheelhouse run
    const evalSillTopZ = (x: number): number => {
      const rearStep = 1 - sm(bPostX - 18, bPostX + 10, x);
      return 142 + 48 * rearStep;
    };

    // 4a. Stamped Inner Sill vertical wall (25-16-06-1/2) at |y| = yInnerSill
    b.appendGrid(48, 12, (u, v) => {
      const x = xSillRear + (xSillFront - xSillRear) * u;
      const zTop = evalSillTopZ(x);
      const z = zSillBot + (zTop - zSillBot) * v;
      // Longitudinal pressed stiffening swage rib along cabin face (z = 74..108 mm)
      const swage = 5.5 * (1 - sm(12, 22, Math.abs(z - 90))) * sm(0.04, 0.1, u) * (1 - sm(0.9, 0.96, u));
      return [x, z, sign * (yInnerSill - swage)];
    });

    // 4b. Top Doorstep / Scuff Tread Shelf of Outer Sill (25-19-00-1/2 / 25-16-00-1/2)
    b.appendGrid(48, 6, (u, v) => {
      const x = xSillRear + (xSillFront - xSillRear) * u;
      const zTop = evalSillTopZ(x);
      const yOutTop = Math.max(yInnerSill + 26, sampleSideSkinY(x, zTop) - 9);
      const absY = yInnerSill + (yOutTop - yInnerSill) * v;
      // Subtle stepped scuff-plate lip & 2-door weatherstrip upstand along inboard edge
      const stepLip = v < 0.18 ? 6 * (1 - v / 0.18) : -3.5 * sm(0.22, 0.35, v) * (1 - sm(0.82, 0.95, v));
      return [x, zTop + stepLip, sign * absY];
    });

    // 4c. Contoured Outer Rocker Wall hugging strictly 9 mm inboard of exterior side skin
    b.appendGrid(48, 12, (u, v) => {
      const x = xSillRear + (xSillFront - xSillRear) * u;
      const zTop = evalSillTopZ(x);
      const z = zSillBot + (zTop - zSillBot) * v;
      const yOut = Math.max(yInnerSill + 16, sampleSideSkinY(x, z) - 9);
      return [x, z, sign * yOut];
    });

    // 4d. Sill Underside Return Floor + Bottom Vertical Pinch-Weld Seam Flange (z = 17..28 mm)
    b.appendGrid(44, 4, (u, v) => {
      const x = xSillRear + (xSillFront - xSillRear) * u;
      const yOutBot = Math.max(yInnerSill + 16, sampleSideSkinY(x, zSillBot) - 9);
      const absY = yInnerSill + (yOutBot - yInnerSill) * v;
      return [x, zSillBot, sign * absY];
    });
    b.appendGrid(44, 2, (u, v) => {
      const x = xSillRear + (xSillFront - xSillRear) * u;
      const z = zPinchBot + (zSillBot - zPinchBot) * v;
      return [x, z, sign * (yInnerSill + 2)];
    });

    // 4e. Front Sill End Bulkhead Closing Cap (x = +966 mm under A-post)
    b.appendGrid(6, 10, (u, v) => {
      const zTop = evalSillTopZ(xSillFront);
      const z = zSillBot + (zTop - zSillBot) * v;
      const yOut = Math.max(yInnerSill + 16, sampleSideSkinY(xSillFront, z) - 9);
      const absY = yInnerSill + (yOut - yInnerSill) * u;
      return [xSillFront, z, sign * absY];
    });

    // 4f. Rear Sill Closing Panel (25-19-76-5/6 / 25-16-76-5/6, Magnum p.18 & p.36) at x = -648 mm
    b.appendGrid(8, 12, (u, v) => {
      const zTop = evalSillTopZ(xSillRear);
      const z = zSillBot + (zTop - zSillBot) * v;
      const yOut = Math.max(yInnerSill + 16, sampleSideSkinY(xSillRear, z) - 9);
      const absY = yInnerSill + (yOut - yInnerSill) * u;
      // Pressed vertical stiffening step matching Magnum 25-19-76-5/6
      const stepX = 8 * sm(0.32, 0.48, u) * sm(0.15, 0.3, v);
      return [xSillRear + stepX, z, sign * absY];
    });

    // 4g. Front & Rear OEM Jacking Point Support Brackets (25-19-78-0 / 25-16-78-0, Magnum p.18 & p.36)
    for (const xJack of [775, -455]) {
      // Inverted-trapezoid stamped reinforcement bracket bridging inner sill to floorpan underside
      b.appendGrid(8, 6, (u, v) => {
        const halfL = 56 - 16 * v;
        const x = xJack + (-1 + 2 * u) * halfL;
        const absY = yInnerSill - 64 * (1 - v);
        const z = 18 + 11 * (1 - v);
        return [x, z, sign * absY];
      });
      // Vertical side gussets of jacking point box
      for (const sideDir of [-1, 1] as const) {
        b.appendGrid(5, 4, (u, v) => {
          const halfL = 56 - 16 * u;
          const x = xJack + sideDir * halfL;
          const absY = yInnerSill - 64 * (1 - u);
          const z = 18 + 11 * (1 - u) + (29 - (18 + 11 * (1 - u))) * v;
          return [x, z, sign * absY];
        });
      }
    }

    group.add(b.build(`${prefix}-sill-assembly-${sideTag}`, matSillSteel));
  }

  // =========================================================================
  // 5. S-CURVED CENTRE CHASSIS RAILS & REAR CHASSIS SPRING HANGERS
  //    Magnum 25-19-81-1R/2R / 25-16-81-1R/2R (p.20 & p.37) + 25-19-81-20 Spring Hanger
  //    Bridges seamlessly from Front Chassis Leg rear tail (X=+760, |Y|=331.7) via smooth
  //    outward S-curve to Rear Chassis Rail (X=-280, |Y|=514.8 = exact Sec 44-9 1,029.6/2 mm)
  // =========================================================================
  for (const sign of [1, -1] as const) {
    const sideTag = sign === 1 ? 'left' : 'right';
    const b = createMeshBuilder(toScene, trackGeo);
    const xFrontJoin = 760; // meets rear end of front-chassis-leg (|y|=307.7..355.7, CL=331.7)
    const xRearJoin = -280; // meets front end of rear-chassis-rail (|y|=490.8..538.8, CL=514.8)
    const halfBoxW = 24; // 48 mm box width matching front & rear chassis sections
    const flangeW = 14; // twin 14 mm top floorpan spot-weld flanges (76 mm flange-to-flange)

    // Smooth S-curve centreline from front leg (331.7 mm) out to Sec 44-9 hanger rail (514.8 mm)
    const evalCentreRailY = (x: number): number => {
      const s = sm(210, 610, x); // 0 aft of x=210 (514.8 mm) -> 1 ahead of x=610 (331.7 mm)
      return 514.8 * (1 - s) + 331.7 * s;
    };

    // Keep top weld flanges flush beneath cabin floorpan underside (z=30.5 mm) through footwell sumps,
    // blending smoothly up to front leg (zTop=42 @ x=760) and rear rail (zTop=44 @ x=-280)
    const evalCentreRailZ = (x: number): { zBot: number; zTop: number } => {
      const frontBlend = sm(695, xFrontJoin, x);
      const rearBlend = 1 - sm(xRearJoin, -215, x);
      const zBot = 0;
      const zTop = 30.5 + 11.5 * frontBlend + 13.5 * rearBlend;
      return { zBot, zTop };
    };

    // 5a. Bottom horizontal web (z=0) with 4 pierced drainage/jig alignment holes (Magnum p.20/37)
    b.appendGrid(
      64,
      6,
      (u, v) => {
        const x = xRearJoin + (xFrontJoin - xRearJoin) * u;
        const yC = evalCentreRailY(x);
        const { zBot } = evalCentreRailZ(x);
        const dY = (-1 + 2 * v) * halfBoxW;
        return [x, zBot, sign * (yC + dY)];
      },
      (uM, vM) => {
        const xM = xRearJoin + (xFrontJoin - xRearJoin) * uM;
        const dYM = (-1 + 2 * vM) * halfBoxW;
        for (const hx of [695, 420, 120, -155]) {
          if (Math.hypot(xM - hx, dYM) < 9.5) return true;
        }
        return false;
      }
    );

    // 5b. Inboard & outboard vertical side webs + twin 14 mm horizontal top floorpan weld flanges
    for (const wallSide of [-1, 1] as const) {
      b.appendGrid(64, 5, (u, v) => {
        const x = xRearJoin + (xFrontJoin - xRearJoin) * u;
        const yC = evalCentreRailY(x);
        const { zBot, zTop } = evalCentreRailZ(x);
        const z = zBot + (zTop - zBot) * v;
        return [x, z, sign * (yC + wallSide * halfBoxW)];
      });
      b.appendGrid(64, 2, (u, v) => {
        const x = xRearJoin + (xFrontJoin - xRearJoin) * u;
        const yC = evalCentreRailY(x);
        const { zTop } = evalCentreRailZ(x);
        const absY = yC + wallSide * (halfBoxW + flangeW * v);
        return [x, zTop, sign * absY];
      });
    }

    // 5c. Rear Chassis Leaf-Spring Front Hanger Box (Magnum 25-19-81-20 / 25-16-81-20, p.20 & p.37)
    //     Mounted directly beneath the rear chassis rail at EXACT Ford Section 44-9 datum:
    //       X = -509.25 mm, |Y| = 514.8 mm (1,029.6 mm span), bolt centre Z = -41.35 mm
    const xHanger = -509.25;
    const yHanger = 514.8;
    const zBolt = -41.35;
    const jawHalfW = 34; // 68 mm inner jaw accepting 60 mm leaf spring eye + bushes
    const zHangerBot = -60; // +75 mm ground clearance above tarmac (ride height 135 mm)
    const xHangerFront = -444;
    const xHangerRear = -556;

    // Inboard & outboard vertical hanger cheeks with sloped front skid profile & Ø14 mm spring-eye bolt hole
    for (const cheekSide of [-1, 1] as const) {
      const yWall = yHanger + cheekSide * jawHalfW;
      b.appendGrid(
        18,
        12,
        (u, v) => {
          const x = xHangerRear + (xHangerFront - xHangerRear) * u;
          // Sloped leading skid ramp rises cleanly up to meet rail underside at x = -444 mm
          const skidRise = sm(-496, xHangerFront, x);
          const zLo = zHangerBot + (0 - zHangerBot) * skidRise;
          const z = zLo + (2 - zLo) * v;
          return [x, z, sign * yWall];
        },
        (uM, vM) => {
          const xM = xHangerRear + (xHangerFront - xHangerRear) * uM;
          const skidRise = sm(-496, xHangerFront, xM);
          const zLo = zHangerBot + (0 - zHangerBot) * skidRise;
          const zM = zLo + (2 - zLo) * vM;
          return Math.hypot(xM - xHanger, zM - zBolt) < 7.5;
        }
      );
      // Top outward mounting flange tabs spot-welded onto rear chassis rail underside
      b.appendGrid(10, 2, (u, v) => {
        const x = xHangerRear + (xHangerFront - xHangerRear) * u;
        const absY = yWall + cheekSide * 14 * v;
        return [x, 1, sign * absY];
      });
    }
    // Sloped front closing skid plate tying the LH/RH hanger cheeks together
    b.appendGrid(10, 6, (u, v) => {
      const x = -496 + (xHangerFront - -496) * u;
      const z = zHangerBot + (0 - zHangerBot) * u;
      const absY = yHanger + (-1 + 2 * v) * jawHalfW;
      return [x, z, sign * absY];
    });

    group.add(b.build(`${prefix}-centre-chassis-rail-${sideTag}`, matCentreRail));
  }

  // =========================================================================
  // 6. OEM FRONT SEAT MOUNT CROSSMEMBERS (Magnum 25-19-76-0 / 25-16-76-0, p.18 & p.36)
  //    Stamped hat-section channel bridging floor pan from tunnel wall to inner sill
  //    (rendered in bare/standard shell & CAD export views; removed when FIA low-mount
  //    rally seat bars are fitted per Ford Rally Prep Manual Section 2.6!)
  // =========================================================================
  if (includeStdSeatCrossmembers) {
    for (const sign of [1, -1] as const) {
      const sideTag = sign === 1 ? 'left' : 'right';
      const b = createMeshBuilder(toScene, trackGeo);
      const yIn = 216;
      const yOut = yInnerSill;
      const xCenter = 417; // aligned dead-on with cabin floorpan stamped seat-crossmember swage (u=0.64)
      const zFloor = 43;
      const zDeck = 86;

      // Cross-section profile along u = 0..1 (front flange -> front web -> flat top deck -> rear web -> rear flange)
      const evalProfile = (u: number): { dx: number; dz: number } => {
        if (u <= 0.16) {
          const t = u / 0.16;
          return { dx: -52 + 16 * t, dz: 0 };
        }
        if (u <= 0.30) {
          const t = (u - 0.16) / 0.14;
          return { dx: -36 + 7 * t, dz: (zDeck - zFloor) * t };
        }
        if (u <= 0.70) {
          const t = (u - 0.30) / 0.40;
          return { dx: -29 + 58 * t, dz: zDeck - zFloor };
        }
        if (u <= 0.84) {
          const t = (u - 0.70) / 0.14;
          return { dx: 29 + 7 * t, dz: (zDeck - zFloor) * (1 - t) };
        }
        const t = (u - 0.84) / 0.16;
        return { dx: 36 + 16 * t, dz: 0 };
      };

      b.appendGrid(
        24,
        28,
        (u, v) => {
          const absY = yIn + (yOut - yIn) * v;
          const { dx, dz } = evalProfile(u);
          // Stepped outboard/inboard relief ends matching Magnum 25-19-76-0 / 25-16-76-0 photo
          const endDrop = 10 * (1 - sm(0.0, 0.08, v) * (1 - sm(0.92, 1.0, v)));
          const z = zFloor + Math.max(0, dz - endDrop * (dz / Math.max(1, zDeck - zFloor)));
          return [xCenter + dx, z, sign * absY];
        },
        (uM, vM) => {
          // Pierced central circular access hole + twin seat-runner mounting bolt holes on top deck
          if (uM < 0.34 || uM > 0.66) return false;
          const yM = yIn + (yOut - yIn) * vM;
          const dxM = (uM - 0.5) * 145;
          if (Math.hypot(dxM, yM - (yIn + yOut) * 0.5) < 15) return true;
          if (Math.hypot(dxM, yM - (yIn + 88)) < 6) return true;
          if (Math.hypot(dxM, yM - (yOut - 88)) < 6) return true;
          return false;
        }
      );

      // Upturned inboard tunnel weld tab & outboard inner-sill weld tab
      for (const endY of [yIn, yOut]) {
        b.appendGrid(10, 4, (u, v) => {
          const x = xCenter - 32 + 64 * u;
          const z = zFloor + (zDeck - zFloor + 12) * v;
          return [x, z, sign * endY];
        });
      }

      group.add(b.build(`${prefix}-front-seat-crossmember-${sideTag}`, matSeatCross));
    }
  }
}
