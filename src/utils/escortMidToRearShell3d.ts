import * as THREE from 'three';

export interface EscortMidToRearShellParams {
  variant: 'mk2' | 'mk1';
  group: THREE.Group;
  toScene: (x: number, z: number, y: number) => THREE.Vector3;
  sampleSideSkinY: (x: number, z: number) => number;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  beltZ: number;
  floorOuterY: number;
  bPostX: number;
  bPillarTopX: {
    xFront: number;
    xRear: number;
  };
  aPillarTop: {
    xFront: number;
    xRear: number;
    yOut: number;
    z: number;
  };
  cPillar: {
    xTopFront: number;
    xTopRear: number;
    xBeltFront: number;
    xBeltRear: number;
    yTopOut: number;
    zTop: number;
  };
  roof: {
    xFront: number;
    xRear: number;
    yCantMax: number;
    zCrownFront: number;
    zCrownMid: number;
    zCrownRear: number;
    zEdgeFront: number;
    zEdgeMid: number;
    zEdgeRear: number;
  };
  bootDeck: {
    xFront: number;
    xRear: number;
    zFrontEdge: number;
    zRearEdge: number;
    yGap: number;
  };
  rearRailEndX: number;
  rearBackPanelInnerX: number;
  rearBackPanelMaxY: number;
  rearAxleX: number;
  rearAxleZ: number;
}

const cl01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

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
      [0, 3, 2, 1],
      [4, 5, 6, 7],
      [0, 1, 5, 4],
      [3, 7, 6, 2],
      [0, 4, 7, 3],
      [1, 2, 6, 5],
    ];
    for (const [a, b, c, d] of faces) {
      idx.push(base + a, base + b, base + c, base + a, base + c, base + d);
    }
  };

  const build = (name: string, mat: THREE.Material): THREE.Mesh => {
    const vertCount = pos.length / 3;
    const remap = new Int32Array(vertCount).fill(-1);
    const compactPos: number[] = [];
    const compactIdx: number[] = [];
    for (let i = 0; i < idx.length; i++) {
      const oldV = idx[i];
      let newV = remap[oldV];
      if (newV === -1) {
        newV = compactPos.length / 3;
        remap[oldV] = newV;
        compactPos.push(pos[oldV * 3], pos[oldV * 3 + 1], pos[oldV * 3 + 2]);
      }
      compactIdx.push(newV);
    }
    const geo = trackGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(compactPos, 3));
    geo.setIndex(compactIdx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  return { pos, idx, appendGrid, appendBox, build };
}

/**
 * Builds the Mid-to-Rear Standard Escort Bodyshell Structure (Magnum Classic Ford Vol. 1):
 *   1. Inner Rear Quarter Panels, Lower/Upper B-Post Door Latch Pillars, Side Roof Cant Rail
 *      Inner Box & C-Pillar Inner Strengthener (25-19-51-7/8, 25-19-51-3/4 | 25-16-51-7/8)
 *   2. Front & Rear Roof Header Braces + Mid-Roof B-Pillar Tie Bow (25-19-80-3/4 | 25-16-80-3/4)
 *   3. Boot Hinge Support Panels (25-19-88-15/16 | 25-16-88-15/16)
 *   4. Rear Corner Infill, Inner Tail-Lamp Brackets & Boot-Floor-to-Back-Panel Corner Gussets
 *      (25-19-51-21/22, 25-19-51-9/10 | 25-16-51-20, 25-16-88-11)
 *
 * All outboard surfaces derive strictly from `sampleSideSkinY(x, z) - clearance` and the exact
 * roof / bootlid / rear-back-panel envelopes so zero vertices poke through factory steel skins
 * and full clearance is preserved around custom rear wheel tubs, turrets, and FIA rollcages.
 */
export function buildEscortMidToRearShellPanels(params: EscortMidToRearShellParams): void {
  const {
    variant,
    group,
    toScene,
    sampleSideSkinY,
    trackGeo,
    trackMat,
    beltZ,
    floorOuterY,
    bPostX,
    bPillarTopX,
    aPillarTop,
    cPillar,
    roof,
    bootDeck,
    rearRailEndX,
    rearBackPanelInnerX,
    rearBackPanelMaxY,
    rearAxleX,
    rearAxleZ,
  } = params;

  const prefix = variant === 'mk2' ? 'escort-mk2' : 'escort-mk1';

  const makeSteelMat = (hex: number, roughness = 0.41, metalness = 0.62) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness,
        metalness,
        side: THREE.DoubleSide,
      })
    );

  // Exact roof skin profile helper (longitudinal quadratic crown + lateral parabolic camber)
  const sampleRoofSkinZ = (x: number, yAbs: number): number => {
    const tLong = cl01((x - roof.xRear) / Math.max(1, roof.xFront - roof.xRear));
    // Smooth 3-point quadratic through (0: rear, 0.5: mid, 1: front)
    const wRear = (1 - tLong) * (1 - 2 * tLong);
    const wMid = 4 * tLong * (1 - tLong);
    const wFront = tLong * (2 * tLong - 1);
    const zCrown = wRear * roof.zCrownRear + wMid * roof.zCrownMid + wFront * roof.zCrownFront;
    const zEdge = wRear * roof.zEdgeRear + wMid * roof.zEdgeMid + wFront * roof.zEdgeFront;
    const yHalf = Math.max(1, sampleRoofHalfY(x));
    const tLat = cl01(yAbs / yHalf);
    return zCrown - (zCrown - zEdge) * tLat * tLat;
  };

  const sampleRoofHalfY = (x: number): number => {
    const tLong = cl01((x - roof.xRear) / Math.max(1, roof.xFront - roof.xRear));
    // Slight greenhouse plan-view taper towards windscreen and rear screen
    const edgeTaper = 4 * tLong * (1 - tLong);
    return lerp(Math.min(aPillarTop.yOut, cPillar.yTopOut), roof.yCantMax, edgeTaper);
  };

  const sampleBootDeckEdgeZ = (x: number): number => {
    const t = cl01((bootDeck.xFront - x) / Math.max(1, bootDeck.xFront - bootDeck.xRear));
    return lerp(bootDeck.zFrontEdge, bootDeck.zRearEdge, t);
  };

  // Custom rear wheel tub outer clearance envelope (clears 405 mm tub radius + grid cell margin)
  const rearTubClearR = 430;
  const sampleTubClearZ = (x: number): number => {
    const dx = x - rearAxleX;
    if (Math.abs(dx) >= rearTubClearR) return 192;
    return rearAxleZ + Math.sqrt(rearTubClearR * rearTubClearR - dx * dx);
  };

  // ---------------------------------------------------------------------------
  // 1. INNER REAR QUARTER PANELS, LOWER/UPPER B-POSTS, CANT RAIL & C-PILLAR
  //    Magnum 25-19-51-7/8 & 25-19-51-3/4 (Mk2) / 25-16-51-7/8 (Mk1)
  // ---------------------------------------------------------------------------
  const innerQtrMat = makeSteelMat(0x828c98, 0.4, 0.62);

  for (const sign of [1, -1] as const) {
    const mb = createMeshBuilder(toScene, trackGeo);
    const sideLabel = sign === 1 ? 'left' : 'right';

    const bLowerX0 = bPostX - 18;
    const bLowerX1 = bPostX + 46;
    const bBottomZ = 156;
    const bWaistZ = beltZ - 10;

    // 1A. Lower B-Post / Door Latch Pillar Box (ties sill step-up to beltline)
    // Forward door-shut jamb face (with recessed Ford door striker pocket & twin bolt holes)
    mb.appendGrid(
      14,
      26,
      (u, v) => {
        const z = lerp(bBottomZ, bWaistZ, v);
        const yOut = sampleSideSkinY(bLowerX1, z) - 11;
        const yIn = Math.max(floorOuterY - 2, yOut - 58);
        const yAbs = lerp(yIn, yOut, u);
        // Subtle 5 mm inward recess at striker height z = 470..526
        const inStrikerBand = z > 470 && z < 526 && u > 0.22 && u < 0.78;
        const xRecess = inStrikerBand ? -4.5 : 0;
        return [bLowerX1 + xRecess, z, sign * yAbs];
      },
      (uM, vM) => {
        const z = lerp(bBottomZ, bWaistZ, vM);
        // Twin door striker bolt holes (Ø10 mm) at z = 486 & 510
        const dTop = Math.hypot((uM - 0.52) * 58, z - 510);
        const dBot = Math.hypot((uM - 0.52) * 58, z - 486);
        return dTop < 5.5 || dBot < 5.5;
      }
    );

    // Cabin-facing inner closing wall of Lower B-Post (pierced oval harness/access aperture)
    mb.appendGrid(
      12,
      24,
      (u, v) => {
        const x = lerp(bLowerX0, bLowerX1, u);
        const z = lerp(bBottomZ, bWaistZ, v);
        const yOut = sampleSideSkinY(x, z) - 11;
        const yIn = Math.max(floorOuterY - 2, yOut - 58);
        return [x, z, sign * yIn];
      },
      (uM, vM) => {
        const x = lerp(bLowerX0, bLowerX1, uM);
        const z = lerp(bBottomZ, bWaistZ, vM);
        // Oval inspection / door-latch access cutout
        const dx = (x - (bPostX + 14)) / 18;
        const dz = (z - 355) / 56;
        return dx * dx + dz * dz < 1;
      }
    );

    // Outboard flange return of Lower B-Post (tracks just inside quarter/door skin)
    mb.appendGrid(8, 20, (u, v) => {
      const x = lerp(bLowerX0, bLowerX1, u);
      const z = lerp(bBottomZ, bWaistZ, v);
      const yOut = sampleSideSkinY(x, z) - 11;
      return [x, z, sign * yOut];
    });

    // 1B. Upper B-Post Inner Channel (tumblehome from waist up to roof cant rail)
    const bTopMidX = 0.5 * (bPillarTopX.xFront + bPillarTopX.xRear);
    const bTopZ = sampleRoofSkinZ(bTopMidX, sampleRoofHalfY(bTopMidX) - 10) - 13;
    const yBeltAtB = sampleSideSkinY(bPostX, bWaistZ) - 11;
    const yTopAtB = sampleRoofHalfY(bTopMidX) - 10;

    // Inner cabin face of Upper B-Post
    mb.appendGrid(6, 18, (u, v) => {
      const xRear = lerp(bLowerX0 + 6, bPillarTopX.xRear + 5, v);
      const xFront = lerp(bLowerX1 - 6, bPillarTopX.xFront - 5, v);
      const x = lerp(xRear, xFront, u);
      const z = lerp(bWaistZ, bTopZ, v);
      const yOut = lerp(yBeltAtB, yTopAtB, v);
      // Channel depth narrows toward roof header so it stays well clear of rollcage main hoop
      const depth = lerp(34, 24, v);
      const yIn = yOut - depth;
      return [x, z, sign * yIn];
    });

    // Forward & aft return webs of Upper B-Post C-channel
    for (const edge of [0, 1] as const) {
      mb.appendGrid(4, 18, (u, v) => {
        const x =
          edge === 0
            ? lerp(bLowerX0 + 6, bPillarTopX.xRear + 5, v)
            : lerp(bLowerX1 - 6, bPillarTopX.xFront - 5, v);
        const z = lerp(bWaistZ, bTopZ, v);
        const yOut = lerp(yBeltAtB, yTopAtB, v);
        const depth = lerp(34, 24, v);
        const yAbs = lerp(yOut - depth, yOut, u);
        return [x, z, sign * yAbs];
      });
    }

    // 1C. Side Roof Cant Rail Inner Box (unites A-post, B-post & C-pillar tops)
    // Bottom Z stays >= 1184 (Mk2) / >= 1160 (Mk1), clearing FIA rollcage top corners (z=1120..1145)
    const cantX0 = cPillar.xTopRear + 16;
    const cantX1 = aPillarTop.xRear - 4;
    const cantDropZ = variant === 'mk2' ? 34 : 30;
    const cantWidthY = 30;

    // Inboard vertical web of Cant Rail
    mb.appendGrid(28, 4, (u, v) => {
      const x = lerp(cantX0, cantX1, u);
      const yOut = sampleRoofHalfY(x) - 10;
      const zTop = sampleRoofSkinZ(x, yOut) - 12;
      const zBot = zTop - cantDropZ;
      const z = lerp(zBot, zTop, v);
      return [x, z, sign * (yOut - cantWidthY)];
    });

    // Bottom horizontal flange of Cant Rail
    mb.appendGrid(28, 4, (u, v) => {
      const x = lerp(cantX0, cantX1, u);
      const yOut = sampleRoofHalfY(x) - 10;
      const zBot = sampleRoofSkinZ(x, yOut) - 12 - cantDropZ;
      const yAbs = lerp(yOut - cantWidthY, yOut, v);
      return [x, zBot, sign * yAbs];
    });

    // Top flange hugging underneath roof skin edge
    mb.appendGrid(28, 4, (u, v) => {
      const x = lerp(cantX0, cantX1, u);
      const yOut = sampleRoofHalfY(x) - 10;
      const yAbs = lerp(yOut - cantWidthY, yOut, v);
      const zTop = sampleRoofSkinZ(x, yAbs) - 12;
      return [x, zTop, sign * yAbs];
    });

    // 1D. Lower Inner Rear Quarter Side Wall (B-post aft to rear arch / rear bulkhead)
    // Features authentic Magnum 25-19-51-7/8 / 25-16-51-7/8 twin rear-card lightening apertures
    // and cleanly cuts out around the custom rear wheel tub & turret box!
    const qtrXFront = bLowerX0;
    const qtrXRear = cPillar.xBeltRear + 16;
    const qtrZBot = 194;
    const qtrZTop = bWaistZ;
    const turretXMin = variant === 'mk2' ? -1202 : -1192;
    const turretXMax = -890;
    const turretZTop = variant === 'mk2' ? 656 : 650;

    mb.appendGrid(
      44,
      20,
      (u, v) => {
        const x = lerp(qtrXRear, qtrXFront, u);
        const z = lerp(qtrZBot, qtrZTop, v);
        const yOut = sampleSideSkinY(x, z) - 11;
        // Inner rear-quarter stamping sits 52 mm inboard of outer skin (flushed into sill & waist)
        const yIn = Math.max(floorOuterY - 4, yOut - 52);
        // Shallow embossed stiffening swage bead along mid-height
        const bead = Math.abs(z - 425) < 16 && x > -590 && x < -170 ? -4 : 0;
        return [x, z, sign * (yIn + bead)];
      },
      (uM, vM) => {
        const x = lerp(qtrXRear, qtrXFront, uM);
        const z = lerp(qtrZBot, qtrZTop, vM);
        // Cut out cleanly for custom rear wheel tub (R = 418 mm)
        if (Math.hypot(x - rearAxleX, z - rearAxleZ) < rearTubClearR) return true;
        // Cut out cleanly for rear coilover turret box
        if (x >= turretXMin && x <= turretXMax && z <= turretZTop) return true;
        // Forward rear-quarter inner access aperture (Magnum 25-19-51-7/8)
        const a1x = (x - -310) / 105;
        const a1z = (z - 395) / 115;
        if (a1x * a1x + a1z * a1z < 1) return true;
        // Rearward rear-quarter inner access aperture (forward of wheel arch)
        const a2x = (x - -520) / 72;
        const a2z = (z - 485) / 78;
        if (a2x * a2x + a2z * a2z < 1) return true;
        return false;
      }
    );

    // Quarter-window Waist Sill Shelf (horizontal stamped rail returning outboard to outer skin)
    mb.appendGrid(36, 5, (u, v) => {
      const x = lerp(qtrXRear, qtrXFront, u);
      const yOut = sampleSideSkinY(x, qtrZTop) - 11;
      const yIn = yOut - 54;
      const yAbs = lerp(yIn, yOut, v);
      // Slight downward lip at inboard edge
      const zLip = v < 0.2 ? -14 * (1 - v / 0.2) : 0;
      return [x, qtrZTop + zLip, sign * yAbs];
    });

    // Bottom sill-top return flange (forward of wheel arch)
    mb.appendGrid(16, 4, (u, v) => {
      const x = lerp(-572, qtrXFront, u);
      const yOut = sampleSideSkinY(x, qtrZBot) - 11;
      const yIn = Math.max(floorOuterY - 4, yOut - 52);
      const yAbs = lerp(yIn, yOut, v);
      return [x, qtrZBot, sign * yAbs];
    });

    // 1E. Swept C-Pillar Inner Strengthener (Magnum 25-19-51-3/4 & 25-16-51-7/8 sail panel)
    // Rises inside C-pillar tumblehome with 3 authentic diagonally-stacked lightening holes
    const cTopZ = sampleRoofSkinZ(0.5 * (cPillar.xTopFront + cPillar.xTopRear), cPillar.yTopOut - 12) - 13;
    const yBeltAtC = sampleSideSkinY(0.5 * (cPillar.xBeltFront + cPillar.xBeltRear), qtrZTop) - 12;
    const yTopAtC = cPillar.yTopOut - 12;

    mb.appendGrid(
      18,
      24,
      (u, v) => {
        const xRear = lerp(cPillar.xBeltRear + 16, cPillar.xTopRear + 14, v);
        const xFront = lerp(cPillar.xBeltFront + 8, cPillar.xTopFront - 8, v);
        const x = lerp(xRear, xFront, u);
        const z = lerp(qtrZTop, cTopZ, v);
        const yOut = lerp(yBeltAtC, yTopAtC, v);
        // Inner sail-panel face sits 28 mm inboard of exterior C-pillar skin
        return [x, z, sign * (yOut - 28)];
      },
      (uM, vM) => {
        // 3 circular/oval C-pillar inner lightening apertures matching Magnum p.15 & p.34
        const holes: Array<[number, number, number, number]> = [
          [0.5, 0.24, 0.22, 0.1],
          [0.5, 0.52, 0.21, 0.095],
          [0.5, 0.78, 0.19, 0.085],
        ];
        for (const [cu, cv, ru, rv] of holes) {
          const du = (uM - cu) / ru;
          const dv = (vM - cv) / rv;
          if (du * du + dv * dv < 1) return true;
        }
        return false;
      }
    );

    // Front (quarter-window surround) & Rear (rear-screen surround) return flanges on C-pillar
    for (const edge of [0, 1] as const) {
      mb.appendGrid(4, 20, (u, v) => {
        const x =
          edge === 0
            ? lerp(cPillar.xBeltRear + 16, cPillar.xTopRear + 14, v)
            : lerp(cPillar.xBeltFront + 8, cPillar.xTopFront - 8, v);
        const z = lerp(qtrZTop, cTopZ, v);
        const yOut = lerp(yBeltAtC, yTopAtC, v);
        const yAbs = lerp(yOut - 28, yOut, u);
        return [x, z, sign * yAbs];
      });
    }

    group.add(mb.build(`${prefix}-inner-rear-quarter-${sideLabel}`, innerQtrMat));
  }

  // ---------------------------------------------------------------------------
  // 2. FRONT & REAR ROOF HEADER BRACES + MID-ROOF B-PILLAR TIE BOW
  //    Magnum 25-19-80-3/4 (Mk2 p.37) & 25-16-80-3/4 (Mk1 p.18)
  // ---------------------------------------------------------------------------
  {
    const roofBraceMat = makeSteelMat(0x88929e, 0.39, 0.63);
    const mb = createMeshBuilder(toScene, trackGeo);

    // Helper: builds a cambered hat-section transverse roof brace strictly below roof skin
    const addRoofHeaderBrace = (
      xRear: number,
      xFront: number,
      depthZ: number,
      roofOffsetZ: number,
      skipBottomCell?: (uM: number, vM: number, ySigned: number) => boolean
    ) => {
      const xMid = 0.5 * (xRear + xFront);
      const yMax = sampleRoofHalfY(xMid) - 13;
      const flangeLen = 14;
      const xWebRear = xRear + flangeLen;
      const xWebFront = xFront - flangeLen;

      // Bottom horizontal web (facing cabin, pierced with Magnum lightening apertures)
      mb.appendGrid(
        48,
        8,
        (u, v) => {
          const ySigned = lerp(-yMax, yMax, u);
          const x = lerp(xWebRear, xWebFront, v);
          const z = sampleRoofSkinZ(x, Math.abs(ySigned)) - roofOffsetZ - depthZ;
          return [x, z, ySigned];
        },
        skipBottomCell
          ? (uM, vM) => skipBottomCell(uM, vM, lerp(-yMax, yMax, uM))
          : undefined
      );

      // Front & Rear vertical side webs rising up to roof underside
      for (const webX of [xWebRear, xWebFront]) {
        mb.appendGrid(48, 4, (u, v) => {
          const ySigned = lerp(-yMax, yMax, u);
          const zTop = sampleRoofSkinZ(webX, Math.abs(ySigned)) - roofOffsetZ;
          const z = lerp(zTop - depthZ, zTop, v);
          return [webX, z, ySigned];
        });
      }

      // Top spot-weld flanges (front & rear) hugging roof underside
      mb.appendGrid(48, 3, (u, v) => {
        const ySigned = lerp(-yMax, yMax, u);
        const x = lerp(xRear, xWebRear, v);
        const z = sampleRoofSkinZ(x, Math.abs(ySigned)) - roofOffsetZ;
        return [x, z, ySigned];
      });
      mb.appendGrid(48, 3, (u, v) => {
        const ySigned = lerp(-yMax, yMax, u);
        const x = lerp(xWebFront, xFront, v);
        const z = sampleRoofSkinZ(x, Math.abs(ySigned)) - roofOffsetZ;
        return [x, z, ySigned];
      });
    };

    // 2A. Front Roof Header Brace (Magnum 25-19-80-3 / 25-16-80-3)
    // 4 rounded-rectangle lightening apertures + central rear-view mirror mounting boss
    addRoofHeaderBrace(
      roof.xFront - 118,
      roof.xFront - 14,
      24,
      13,
      (_uM, vM, ySigned) => {
        const ya = Math.abs(ySigned);
        if (vM < 0.2 || vM > 0.8) return false;
        // Inner pair of oblong cutouts + outer pair of oblong cutouts
        return (ya > 105 && ya < 255) || (ya > 315 && ya < 445);
      }
    );

    // Central recessed rear-view mirror mounting plinth on Front Roof Header
    const fMidX = roof.xFront - 66;
    const fMirrorTopZ = sampleRoofSkinZ(fMidX, 0) - 36;
    mb.appendBox(fMidX - 24, fMidX + 24, fMirrorTopZ - 6, fMirrorTopZ, -44, 44);

    // 2B. Mid-Roof B-Pillar Tie Bow (unites LH/RH upper B-posts & cant rails)
    // Sits at Z >= 1192 (Mk2) / >= 1166 (Mk1), completely clear of rollcage main hoop (Z <= 1145)
    addRoofHeaderBrace(bPostX - 22, bPostX + 24, 22, 13);

    // 2C. Rear Roof Header Brace (Magnum 25-19-80-4 / 25-16-80-4)
    // Twin wide elongated lightening apertures + central dome/harness cutout
    addRoofHeaderBrace(
      roof.xRear + 14,
      roof.xRear + 114,
      26,
      13,
      (_uM, vM, ySigned) => {
        const ya = Math.abs(ySigned);
        if (vM < 0.22 || vM > 0.78) return false;
        return (ya > 110 && ya < 415) || ya < 26;
      }
    );

    group.add(mb.build(`${prefix}-roof-braces`, roofBraceMat));
  }

  // ---------------------------------------------------------------------------
  // 3. BOOT HINGE SUPPORT PANELS
  //    Magnum 25-19-88-15/16 (Mk2 p.38) & 25-16-88-15/16 (Mk1 p.19)
  // ---------------------------------------------------------------------------
  const bootHingeMat = makeSteelMat(0x7e8894, 0.42, 0.62);

  for (const sign of [1, -1] as const) {
    const mb = createMeshBuilder(toScene, trackGeo);
    const sideLabel = sign === 1 ? 'left' : 'right';

    const hxFront = bootDeck.xFront + 4; // sits cleanly behind rear firewall bulkhead
    const hxRear = bootDeck.xFront - 128;
    const yInWall = bootDeck.yGap - 62;

    // Main vertical corner gusset tower with pierced oval goose-neck hinge swing slot & pivot holes
    mb.appendGrid(
      18,
      22,
      (u, v) => {
        const x = lerp(hxRear, hxFront, u);
        const zBot = Math.max(365, sampleTubClearZ(x) + 18);
        const zTop = sampleBootDeckEdgeZ(x) - 15;
        const z = lerp(zBot, zTop, v);
        // Sculpted diagonal stiffening rib stamped 5 mm inboard across tower face
        const ribDist = Math.abs(u - v);
        const yBead = ribDist < 0.14 ? -5 * (1 - ribDist / 0.14) : 0;
        return [x, z, sign * (yInWall + yBead)];
      },
      (uM, vM) => {
        // Large pierced oval hinge goose-neck pass-through slot
        const du = (uM - 0.56) / 0.22;
        const dv = (vM - 0.62) / 0.19;
        if (du * du + dv * dv < 1) return true;
        // Twin Ø10 mm hinge mounting bolt holes near top-rear corner
        const h1 = Math.hypot((uM - 0.22) * 132, (vM - 0.84) * 240);
        const h2 = Math.hypot((uM - 0.22) * 132, (vM - 0.72) * 240);
        return h1 < 6 || h2 < 6;
      }
    );

    // Top boot-gutter horizontal hinge mounting shelf returning outboard to quarter skin
    mb.appendGrid(16, 6, (u, v) => {
      const x = lerp(hxRear, hxFront, u);
      const zTop = sampleBootDeckEdgeZ(x) - 15;
      const yOut = Math.min(bootDeck.yGap + 44, sampleSideSkinY(x, zTop) - 12);
      const yAbs = lerp(yInWall, yOut, v);
      return [x, zTop, sign * yAbs];
    });

    // Forward & Rear vertical return flanges tying into rear quarter inner skin
    for (const fx of [hxFront, hxRear]) {
      mb.appendGrid(6, 16, (u, v) => {
        const zBot = Math.max(365, sampleTubClearZ(fx) + 18);
        const zTop = sampleBootDeckEdgeZ(fx) - 15;
        const z = lerp(zBot, zTop, v);
        const yOut = Math.min(bootDeck.yGap + 44, sampleSideSkinY(fx, z) - 12);
        const yAbs = lerp(yInWall, yOut, u);
        return [fx, z, sign * yAbs];
      });
    }

    // Bottom angled foot flange seated just clear of wheel-tub shoulder
    mb.appendGrid(16, 4, (u, v) => {
      const x = lerp(hxRear, hxFront, u);
      const zBot = Math.max(365, sampleTubClearZ(x) + 18);
      const yOut = Math.min(bootDeck.yGap + 40, sampleSideSkinY(x, zBot) - 12);
      const yAbs = lerp(yInWall, yOut, v);
      return [x, zBot, sign * yAbs];
    });

    group.add(mb.build(`${prefix}-boot-hinge-support-${sideLabel}`, bootHingeMat));
  }

  // ---------------------------------------------------------------------------
  // 4. REAR CORNER INFILL, INNER REAR LIGHT BRACKETS & BOOT-FLOOR GUSSETS
  //    Magnum 25-19-51-21/22, 25-19-51-9/10 (Mk2 p.34)
  //    & 25-16-51-20 (Mk1 p.15) + 25-16-88-11 (Boot Floor Gusset p.19)
  // ---------------------------------------------------------------------------
  const rearCornerMat = makeSteelMat(0x7c8692, 0.43, 0.61);

  for (const sign of [1, -1] as const) {
    const mb = createMeshBuilder(toScene, trackGeo);
    const sideLabel = sign === 1 ? 'left' : 'right';

    // 4A. Rear Quarter-to-Back-Panel Corner Infill & Inner Tail-Lamp Bracket
    const cXBack = rearBackPanelInnerX + 6; // strictly forward of rear-back-panel inner face
    const cXFront = rearRailEndX + 18;
    const cZBot = 252;
    const cZTop = sampleBootDeckEdgeZ(cXBack) - 14;
    const yCornerIn = Math.min(bootDeck.yGap - 54, rearBackPanelMaxY - 126);

    // Inner boot-corner closing wall (with pierced tail-lamp bulb-holder service aperture)
    mb.appendGrid(
      12,
      20,
      (u, v) => {
        const x = lerp(cXBack, cXFront, u);
        const z = lerp(cZBot, cZTop, v);
        // Gently flares outboard moving forward along the rear quarter drop pocket
        const yOut = Math.min(rearBackPanelMaxY - 10, sampleSideSkinY(x, z) - 12);
        const yIn = Math.min(yOut - 34, yCornerIn + u * 22);
        return [x, z, sign * yIn];
      },
      (uM, vM) => {
        // Pierced rounded tail-lamp harness/bulb service cutout
        const du = (uM - 0.46) / 0.28;
        const dv = (vM - 0.58) / 0.22;
        return du * du + dv * dv < 1;
      }
    );

    // Aft corner closing plate mating against inside face of Rear Back Panel
    mb.appendGrid(
      10,
      20,
      (u, v) => {
        const z = lerp(cZBot, cZTop, v);
        const yOut = Math.min(rearBackPanelMaxY - 10, sampleSideSkinY(cXBack, z) - 12);
        const yIn = Math.min(yOut - 34, yCornerIn);
        const yAbs = lerp(yIn, yOut, u);
        return [cXBack, z, sign * yAbs];
      },
      (uM, vM) => {
        // Lamp reflector pass-through opening matching back-panel lamp recess
        const du = (uM - 0.55) / 0.26;
        const dv = (vM - 0.6) / 0.2;
        return du * du + dv * dv < 1;
      }
    );

    // Upper boot-gutter rear corner return shelf
    mb.appendGrid(10, 6, (u, v) => {
      const x = lerp(cXBack, cXFront, u);
      const zTop = sampleBootDeckEdgeZ(x) - 14;
      const yOut = Math.min(rearBackPanelMaxY - 10, sampleSideSkinY(x, zTop) - 12);
      const yIn = Math.min(yOut - 34, yCornerIn + u * 22);
      const yAbs = lerp(yIn, yOut, v);
      return [x, zTop, sign * yAbs];
    });

    // Lower closing tray above rear quarter drop pocket
    mb.appendGrid(10, 6, (u, v) => {
      const x = lerp(cXBack, cXFront, u);
      const yOut = Math.min(rearBackPanelMaxY - 10, sampleSideSkinY(x, cZBot) - 12);
      const yIn = Math.min(yOut - 34, yCornerIn + u * 22);
      const yAbs = lerp(yIn, yOut, v);
      return [x, cZBot, sign * yAbs];
    });

    // 4B. Boot Floor-to-Back-Panel Corner Gusset Bracket (Magnum 25-16-88-11 p.19)
    // Right-angled stamped gusset tying rear boot floor (z=248) up inside face of Rear Back Panel
    // Located directly over rear chassis rail tail (|y| = 468..552) with twin embossed ribs
    const gXBack = rearBackPanelInnerX + 10;
    const gXFront = rearRailEndX + 26;
    const gZFloor = 248;
    const gZTop = 374;
    const gY0 = 468;
    const gY1 = 552;

    // Horizontal base flange bolted/spot-welded to Boot Floor
    mb.appendGrid(8, 8, (u, v) => {
      const x = lerp(gXBack, gXFront, u);
      const yAbs = lerp(gY0, gY1, v);
      return [x, gZFloor, sign * yAbs];
    });

    // Vertical rear flange mated to inside face of Rear Back Panel
    mb.appendGrid(8, 8, (u, v) => {
      const z = lerp(gZFloor, gZTop, u);
      const yAbs = lerp(gY0, gY1, v);
      return [gXBack, z, sign * yAbs];
    });

    // Diagonal hypotenuse gusset web with twin embossed Magnum stiffening beads
    mb.appendGrid(12, 12, (u, v) => {
      const x = lerp(gXFront, gXBack, u);
      const z = lerp(gZFloor, gZTop, u);
      const yAbs = lerp(gY0, gY1, v);
      // Twin longitudinal ribs at v = 0.30 & v = 0.70
      const rib1 = Math.exp(-Math.pow((v - 0.3) / 0.08, 2));
      const rib2 = Math.exp(-Math.pow((v - 0.7) / 0.08, 2));
      const bead = (rib1 + rib2) * 5.5 * Math.sin(Math.PI * u);
      return [x + bead * 0.7, z + bead * 0.7, sign * yAbs];
    });

    // Left & right triangular side gusset webs closing the bracket
    for (const gy of [gY0, gY1]) {
      mb.appendGrid(8, 8, (u, v) => {
        const x = lerp(gXBack, gXFront, u);
        const zMax = lerp(gZTop, gZFloor, u);
        const z = lerp(gZFloor, zMax, v);
        return [x, z, sign * gy];
      });
    }

    group.add(mb.build(`${prefix}-rear-corner-brackets-${sideLabel}`, rearCornerMat));
  }
}
