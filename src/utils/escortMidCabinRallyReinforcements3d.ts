import * as THREE from 'three';

export interface EscortMidCabinRallyReinforcementsParams {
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
  appendTube: (
    pA: [number, number, number],
    pB: [number, number, number],
    radius: number,
    radialSegs?: number,
    capEnds?: boolean
  ) => void;
  appendDisc: (
    center: [number, number, number],
    normal: [number, number, number],
    radius: number,
    thickness: number,
    radialSegs?: number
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

  const appendTube = (
    pA: [number, number, number],
    pB: [number, number, number],
    radius: number,
    radialSegs = 16,
    capEnds = true
  ) => {
    const vA = new THREE.Vector3(pA[0], pA[1], pA[2]); // [x, z, y]
    const vB = new THREE.Vector3(pB[0], pB[1], pB[2]);
    const axis = new THREE.Vector3().subVectors(vB, vA);
    const len = axis.length();
    if (len < 1e-4) return;
    axis.divideScalar(len);
    const ref = Math.abs(axis.x) < 0.85 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const uVec = new THREE.Vector3().crossVectors(axis, ref).normalize();
    const wVec = new THREE.Vector3().crossVectors(axis, uVec).normalize();

    const base = pos.length / 3;
    for (let ring = 0; ring <= 1; ring++) {
      const c = ring === 0 ? vA : vB;
      for (let i = 0; i <= radialSegs; i++) {
        const ang = (i / radialSegs) * Math.PI * 2;
        const ca = Math.cos(ang) * radius;
        const sa = Math.sin(ang) * radius;
        const px = c.x + uVec.x * ca + wVec.x * sa;
        const pz = c.y + uVec.y * ca + wVec.y * sa;
        const py = c.z + uVec.z * ca + wVec.z * sa;
        const pt = toScene(px, pz, py);
        pos.push(pt.x, pt.y, pt.z);
      }
    }
    const stride = radialSegs + 1;
    for (let i = 0; i < radialSegs; i++) {
      const a = base + i;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      idx.push(a, b, d, a, d, c);
    }
    if (capEnds) {
      const capA = pos.length / 3;
      const ptA = toScene(vA.x, vA.y, vA.z);
      pos.push(ptA.x, ptA.y, ptA.z);
      const capB = pos.length / 3;
      const ptB = toScene(vB.x, vB.y, vB.z);
      pos.push(ptB.x, ptB.y, ptB.z);
      for (let i = 0; i < radialSegs; i++) {
        idx.push(capA, base + i + 1, base + i);
        idx.push(capB, base + stride + i, base + stride + i + 1);
      }
    }
  };

  const appendDisc = (
    center: [number, number, number],
    normal: [number, number, number],
    radius: number,
    thickness: number,
    radialSegs = 20
  ) => {
    const nVec = new THREE.Vector3(normal[0], normal[1], normal[2]).normalize();
    const halfT = thickness * 0.5;
    const pA: [number, number, number] = [
      center[0] - nVec.x * halfT,
      center[1] - nVec.y * halfT,
      center[2] - nVec.z * halfT,
    ];
    const pB: [number, number, number] = [
      center[0] + nVec.x * halfT,
      center[1] + nVec.y * halfT,
      center[2] + nVec.z * halfT,
    ];
    appendTube(pA, pB, radius, radialSegs, true);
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

  return { pos, idx, appendGrid, appendBox, appendTube, appendDisc, build };
}

/**
 * Phase 2: Mid-Body, Roof, Sill & Cabin Rally Preparation Reinforcements
 * Directly from Ford Competitions Boreham "Ford Escort Rally Preparation" manual:
 *
 *  1. Inside Roof Cant-Rail 'L'-Section Stiffening Strips (§1.3 p. 9):
 *     - 2.5" (63.5 mm) wide 16 swg (1.6 mm) strip bent into an 'L' (36 mm vertical web + 27.5 mm top foot),
 *       brazed along inner roof perimeter from central tie bow to screen A-pillars with 1.5" (38.1 mm) tack welds.
 *  2. C-Pillar Through-Flow Vent Blanking Plates (§1.3 p. 9):
 *     - Circular brazed disc (Ø68 mm × 16 swg) closing the upper rear-screen pillar vent hole + lower rectangular
 *       brazed blanking plate (96 × 38 mm × 16 swg) sealing the lower C-pillar extractor vent slot.
 *  3. A-Pillar Screen-Base & Screen-Top Doubler Gussets (§1.2 p. 8):
 *     - 16 swg internal double-skinning gussets reinforcing the screen-base/scuttle kink zone and upper A-pillar
 *       to cant-rail roof junction.
 *  4. Navigator's Structural Footrest Tube (§1.4 pp. 9–10):
 *     - 16 swg (1.6 mm) mild steel Ø2.0" (50.8 mm, within Boreham's 1.5"–2.5" spec) transverse brace welded across
 *       the LH (UK RHD co-driver) footwell between transmission tunnel flank and front wheelhouse/kick panel,
 *       with welded end mounting plates and floor-tie legs.
 *  5. Rollcage Floor Spreader Plates & Boreham 14-Point Threaded Shell-Tie Plates (§2.3–2.4 pp. 18–20):
 *     - Main hoop & front leg 1/8" (3.2 mm) L-folded floor-to-sill backing plates (>140 cm², exceeding Boreham's
 *       35 cm² FIA minimum and 6"×6" folded-up sketch) with M8 fixing bolts.
 *     - 4× per side Boreham 1"×2"×3/16" (25.4×50.8×4.8 mm) threaded shell-tie plates at exact p. 20 locations:
 *       (1) cant rail 3" behind B-pillar, (2) B-pillar at rear quarter-window lower front corner,
 *       (3) cant rail 6" behind windscreen opening, (4) A-pillar at front corner of dashboard.
 *  6. Boreham Works Through-Sill Jacking Blades (§12.3 pp. 134–135):
 *     - Two 1/8" (3.2 mm) steel blades per side, 5" (127 mm) tall × 6" (152.4 mm) wide, pushed vertically through
 *       the sill bottom pinch seam (one behind front wheel, one ahead of rear wheel), leaving exactly 1" (25.4 mm)
 *       hanging below the sill seam for the Bilstein/VW hook jack, with internal sill-box weld gussets.
 *  7. Floorpan-to-Longitudinal-Rail Seam-Weld Backing Strips & Seat Crossmember Corner Gussets (§1.1 p. 7 & §1.2 p. 8):
 *     - 1/2" (12.7 mm) stitch-weld pads at 1.5" (38.1 mm) pitch along longitudinal floor stiffener flanges plus
 *       16 swg front seat crossmember end-tie gussets into inner sill and tunnel.
 */
export function buildEscortMidCabinRallyReinforcements(
  params: EscortMidCabinRallyReinforcementsParams
): void {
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
  } = params;

  const prefix = variant === 'mk2' ? 'escort-mk2' : 'escort-mk1';

  const steelReinforceMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb7c0ca,
      roughness: 0.36,
      metalness: 0.68,
      side: THREE.DoubleSide,
    })
  );

  const heavyPlateMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8e99a6,
      roughness: 0.42,
      metalness: 0.64,
      side: THREE.DoubleSide,
    })
  );

  const brazeBronzeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc29354,
      roughness: 0.34,
      metalness: 0.72,
      side: THREE.DoubleSide,
    })
  );

  const worksSatinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2a313a,
      roughness: 0.44,
      metalness: 0.45,
      side: THREE.DoubleSide,
    })
  );

  // Exact roof profile helpers matching escortMidToRearShell3d.ts
  const sampleRoofHalfY = (x: number): number => {
    const tLong = cl01((x - roof.xRear) / Math.max(1, roof.xFront - roof.xRear));
    const taper = Math.sin(tLong * Math.PI);
    return lerp(roof.yCantMax - 14, roof.yCantMax, 0.35 + 0.65 * taper);
  };

  const sampleRoofSkinZ = (x: number, yAbs: number): number => {
    const tLong = cl01((x - roof.xRear) / Math.max(1, roof.xFront - roof.xRear));
    const wRear = (1 - tLong) * (1 - 2 * tLong);
    const wMid = 4 * tLong * (1 - tLong);
    const wFront = tLong * (2 * tLong - 1);
    const zCrown = wRear * roof.zCrownRear + wMid * roof.zCrownMid + wFront * roof.zCrownFront;
    const zEdge = wRear * roof.zEdgeRear + wMid * roof.zEdgeMid + wFront * roof.zEdgeFront;
    const yHalf = Math.max(1, sampleRoofHalfY(x));
    const tLat = cl01(yAbs / yHalf);
    return zCrown - (zCrown - zEdge) * tLat * tLat;
  };

  const innerSillY = floorOuterY - 66; // 604 mm Mk2, 589 mm Mk1 (matches sill-assembly inner face)
  const floorTopZ = 43.0;
  const sillBottomZ = 17.0; // exact bottom pinch-seam Z of sill-assembly

  // ============================================================================
  // 1. INSIDE ROOF CANT-RAIL 'L'-SECTION STIFFENING STRIPS (§1.3 p. 9)
  //    2.5" (63.5 mm) wide 16 swg (1.6 mm) bent into an 'L' from central roof brace
  //    to screen A-pillars, with 1.5" (38.1 mm) tack-weld beads along inner perimeter.
  // ============================================================================
  const lStripX0 = bPillarTopX.xFront + 6;
  const lStripX1 = aPillarTop.xRear - 14;
  const webDropMm = 36.0; // vertical leg of the 2.5" (63.5 mm) strip
  const footWidthMm = 27.5; // horizontal 'foot' just touching roof underside (36 + 27.5 = 63.5 mm)
  const stripThick = 1.6; // 16 swg

  for (const s of [1, -1] as const) {
    const sideLabel = s === 1 ? 'left' : 'right';
    const b = createMeshBuilder(toScene, trackGeo);

    // Vertical leg flush against inner cant-rail perimeter panel
    b.appendGrid(16, 2, (u, v) => {
      const x = lerp(lStripX0, lStripX1, u);
      const yOut = sampleRoofHalfY(x) - 18.0; // safely inboard of outer cant-rail & roof skin
      const zTop = sampleRoofSkinZ(x, yOut) - 3.0;
      const z = lerp(zTop - webDropMm, zTop, v);
      return [x, z, s * yOut];
    });
    // Vertical leg inner thickness face
    b.appendGrid(16, 2, (u, v) => {
      const x = lerp(lStripX0, lStripX1, u);
      const yIn = sampleRoofHalfY(x) - 18.0 - stripThick;
      const zTop = sampleRoofSkinZ(x, yIn) - 3.0;
      const z = lerp(zTop - webDropMm, zTop, v);
      return [x, z, s * yIn];
    });
    // Horizontal 'foot' of the 'L' turned inboard just beneath the roof skin
    b.appendGrid(16, 3, (u, v) => {
      const x = lerp(lStripX0, lStripX1, u);
      const yOuterEdge = sampleRoofHalfY(x) - 18.0;
      const yAbs = lerp(yOuterEdge, yOuterEdge - footWidthMm, v);
      const z = sampleRoofSkinZ(x, yAbs) - 3.0;
      return [x, z, s * yAbs];
    });
    b.appendGrid(16, 3, (u, v) => {
      const x = lerp(lStripX0, lStripX1, u);
      const yOuterEdge = sampleRoofHalfY(x) - 18.0;
      const yAbs = lerp(yOuterEdge, yOuterEdge - footWidthMm, v);
      const z = sampleRoofSkinZ(x, yAbs) - 3.0 - stripThick;
      return [x, z, s * yAbs];
    });

    // 1.5" (38.1 mm) pitch tack welds along lower inner cant-rail seam
    const weldPitch = 38.1;
    const weldLen = 12.7; // 1/2" tack welds
    for (let wx = lStripX0 + 18; wx <= lStripX1 - 18; wx += weldPitch) {
      const yW = sampleRoofHalfY(wx) - 19.8;
      const zTop = sampleRoofSkinZ(wx, yW) - 3.0;
      const zBot = zTop - webDropMm;
      b.appendBox(wx - weldLen * 0.5, wx + weldLen * 0.5, zBot - 1.2, zBot + 2.4, s * (yW - 2.2), s * (yW + 0.6));
    }

    group.add(b.build(`${prefix}-roof-cant-l-strip-${sideLabel}`, steelReinforceMat));
  }

  // ============================================================================
  // 2. C-PILLAR THROUGH-FLOW VENT BLANKING PLATES (§1.3 p. 9)
  //    Upper circular brazed blanking disc (Ø68 mm × 16 swg) + lower rectangular
  //    extractor vent blanking plate (96 × 38 mm × 16 swg) inside the C-pillar.
  // ============================================================================
  for (const s of [1, -1] as const) {
    const sideLabel = s === 1 ? 'left' : 'right';
    const b = createMeshBuilder(toScene, trackGeo);

    // Upper circular vent hole blanking plate at t = 0.72 up C-pillar inner strengthener
    const tUp = 0.72;
    const zUp = lerp(beltZ + 18, cPillar.zTop - 22, tUp);
    const xUpFront = lerp(cPillar.xBeltFront, cPillar.xTopFront, tUp);
    const xUpRear = lerp(cPillar.xBeltRear, cPillar.xTopRear, tUp);
    const xUpMid = 0.5 * (xUpFront + xUpRear);
    const ySkinUp = Math.min(sampleSideSkinY(xUpMid, zUp), lerp(sampleSideSkinY(xUpMid, beltZ), cPillar.yTopOut, tUp));
    const yUp = ySkinUp - 24.0; // strictly inside C-pillar inner cavity

    // Calculate approximate inward normal along C-pillar tumblehome
    const ySkinUpPlus = Math.min(
      sampleSideSkinY(xUpMid, zUp + 30),
      lerp(sampleSideSkinY(xUpMid, beltZ), cPillar.yTopOut, cl01(tUp + 0.06))
    );
    const dyDz = (ySkinUpPlus - ySkinUp) / 30.0;
    const nLen = Math.hypot(1, dyDz);
    const nZ = (-dyDz / nLen) * 1.0;
    const nY = (s / nLen) * 1.0;

    // Circular 16 swg blanking plate (Ø68 mm) + outer braze ring (Ø72 mm × 1.0 mm)
    b.appendDisc([xUpMid, zUp, s * yUp], [0, nZ, nY], 34.0, 2.2, 22);
    b.appendDisc([xUpMid, zUp, s * (yUp - 1.2)], [0, nZ, nY], 36.5, 1.4, 22);

    // Lower C-pillar extractor vent slot blanking plate (96 × 38 mm × 16 swg) just above beltline
    const tLo = 0.12;
    const zLo0 = beltZ + 38;
    const zLo1 = beltZ + 76;
    const xLoFront = lerp(cPillar.xBeltFront, cPillar.xTopFront, tLo);
    const xLoRear = lerp(cPillar.xBeltRear, cPillar.xTopRear, tLo);
    const xLoMid = 0.5 * (xLoFront + xLoRear);
    b.appendGrid(6, 4, (u, v) => {
      const x = lerp(xLoMid - 48, xLoMid + 48, u);
      const z = lerp(zLo0, zLo1, v);
      const yAbs = sampleSideSkinY(x, z) - 24.0;
      return [x, z, s * yAbs];
    });
    b.appendGrid(6, 4, (u, v) => {
      const x = lerp(xLoMid - 48, xLoMid + 48, u);
      const z = lerp(zLo0, zLo1, v);
      const yAbs = sampleSideSkinY(x, z) - 26.2;
      return [x, z, s * yAbs];
    });

    group.add(b.build(`${prefix}-cpillar-vent-blanks-${sideLabel}`, brazeBronzeMat));
  }

  // ============================================================================
  // 3. A-PILLAR SCREEN-BASE & TOP SCREEN-PILLAR KINK DOUBLERS (§1.2 p. 8)
  //    Internal 16 swg double-skinning gussets at A-pillar foot (scuttle/wing joint)
  //    and upper A-pillar-to-roof junction where Mk1/Mk2 shells kink under stage pounding.
  // ============================================================================
  for (const s of [1, -1] as const) {
    const sideLabel = s === 1 ? 'left' : 'right';
    const b = createMeshBuilder(toScene, trackGeo);

    // Lower screen-base / A-pillar foot internal doubler (strictly inside A-post / scuttle box)
    const xBase0 = 875;
    const xBase1 = 955;
    const zBase0 = beltZ - 46;
    const zBase1 = beltZ + 68;
    const innerBulkheadMaxY = variant === 'mk2' ? 702.0 : 692.0;
    b.appendGrid(6, 6, (u, v) => {
      const x = lerp(xBase0, xBase1, u);
      const z = lerp(zBase0, zBase1, v);
      const ySkin = Math.min(sampleSideSkinY(x, z) - 24.0, innerBulkheadMaxY);
      return [x, z, s * ySkin];
    });
    b.appendGrid(6, 6, (u, v) => {
      const x = lerp(xBase0, xBase1, u);
      const z = lerp(zBase0, zBase1, v);
      const ySkin = Math.min(sampleSideSkinY(x, z) - 24.0, innerBulkheadMaxY) - 2.0;
      return [x, z, s * ySkin];
    });

    // Upper A-pillar-to-cant-rail corner kink gusset
    const zTop0 = aPillarTop.z - 54;
    const zTop1 = aPillarTop.z - 8;
    b.appendGrid(5, 5, (u, v) => {
      const z = lerp(zTop0, zTop1, v);
      const tP = cl01((z - beltZ) / Math.max(1, aPillarTop.z - beltZ));
      const xRear = lerp(890, aPillarTop.xRear - 12, tP);
      const xFront = lerp(955, aPillarTop.xFront - 14, tP);
      const x = lerp(xRear, xFront, u);
      const yOut = lerp(innerBulkheadMaxY, aPillarTop.yOut - 22.0, tP);
      return [x, z, s * yOut];
    });
    b.appendGrid(5, 5, (u, v) => {
      const z = lerp(zTop0, zTop1, v);
      const tP = cl01((z - beltZ) / Math.max(1, aPillarTop.z - beltZ));
      const xRear = lerp(890, aPillarTop.xRear - 12, tP);
      const xFront = lerp(955, aPillarTop.xFront - 14, tP);
      const x = lerp(xRear, xFront, u);
      const yOut = lerp(innerBulkheadMaxY, aPillarTop.yOut - 22.0, tP) - 2.0;
      return [x, z, s * yOut];
    });

    group.add(b.build(`${prefix}-apillar-base-reinforcement-${sideLabel}`, steelReinforceMat));
  }

  // ============================================================================
  // 4. NAVIGATOR'S STRUCTURAL FOOTREST TUBE (§1.4 pp. 9–10)
  //    16 swg mild steel tube, Ø2.0" (50.8 mm — mid-range of Boreham's 1.5"–2.5" spec)
  //    welded across LH (UK RHD co-driver, Y > 0) footwell between transmission tunnel
  //    flank and inner wheelhouse/sill kick-panel, with end plates and floor-tie legs.
  // ============================================================================
  {
    const b = createMeshBuilder(toScene, trackGeo);
    const footX = 785.0; // forward of front seat crossmember (365..469), behind firewall (975)
    const footZ = 165.0; // Boreham photo p. 10 mid-height across arch/tunnel
    const tubeR = 25.4; // Ø50.8 mm (2.0" OD)
    const yTunnelWall = 222.0; // cleanly seated on tunnel flank (clears both std & Gr.4 tunnels)
    const yArchKick = innerSillY - 4.0; // flush with inner kick-panel/wheelhouse face

    // Main horizontal Ø2.0" transverse brace tube
    b.appendTube([footX, footZ, yTunnelWall], [footX, footZ, yArchKick], tubeR, 18, true);

    // Welded 16 swg rectangular mounting plates at tunnel & arch/kick-panel ends
    b.appendBox(footX - 34, footX + 34, footZ - 36, footZ + 36, yTunnelWall - 2.4, yTunnelWall + 1.2);
    b.appendBox(footX - 34, footX + 34, footZ - 36, footZ + 36, yArchKick - 1.2, yArchKick + 2.8);

    // Twin downward floor-tie legs (16 swg folded gussets welding footrest firmly to cabin floorpan)
    for (const legY of [yTunnelWall + 58, yArchKick - 58]) {
      b.appendTube([footX, footZ - 18, legY], [footX - 32, floorTopZ + 7.5, legY], 10.0, 12, true);
      // Floor weld footpad seated cleanly atop cabin floorpan (Z = 43.5..47.5 mm)
      b.appendBox(footX - 54, footX - 10, floorTopZ + 0.5, floorTopZ + 4.5, legY - 22, legY + 22);
    }

    group.add(b.build(`${prefix}-navigator-footrest`, worksSatinMat));
  }

  // ============================================================================
  // 5. ROLLCAGE FLOOR SPREADER PLATES & BOREHAM 14-POINT SHELL-TIE PLATES (§2.3–2.4 pp. 18–20)
  //    - Main hoop & front hoop 1/8" (3.2 mm) L-folded floor-to-sill backing plates (>140 cm²)
  //      with M8 fixing bolts.
  //    - 4× per side Boreham 1"×2"×3/16" (25.4×50.8×4.8 mm) ready-threaded body-tie plates
  //      with welded 5/16" UNC captive nut bosses at exact p. 20 locations.
  // ============================================================================
  for (const s of [1, -1] as const) {
    const sideLabel = s === 1 ? 'left' : 'right';

    // 5a. Main Hoop & Front Leg L-Folded 1/8" (3.2 mm) Floor/Sill Backing Plates
    const fp = createMeshBuilder(toScene, trackGeo);
    const plateT = 3.2; // 1/8" steel plate

    // Main hoop spreader plate: 6" (152.4 mm) long along sill, 130 mm floor width + 75 mm sill-wall upturn
    const mhX0 = -106.2;
    const mhX1 = 46.2;
    const mhYIn = innerSillY - 125.0;
    const mhYWall = innerSillY - 1.5;
    // Horizontal floor pad
    fp.appendBox(mhX0, mhX1, floorTopZ + 0.4, floorTopZ + 0.4 + plateT, s * mhYIn, s * mhYWall);
    // Vertical L-fold up the inner sill wall (per Boreham p. 18 sketch)
    fp.appendBox(mhX0, mhX1, floorTopZ + 0.4, floorTopZ + 75.0, s * (mhYWall - plateT), s * mhYWall);
    // 4× M8 hex bolt heads + washers on main hoop footplate ("four bolts is a better bet", p. 18)
    for (const bx of [mhX0 + 28, mhX1 - 28]) {
      for (const by of [mhYIn + 28, mhYWall - 28]) {
        fp.appendDisc([bx, floorTopZ + 0.4 + plateT + 3.0, s * by], [0, 1, 0], 7.0, 6.0, 6);
      }
    }

    // Front hoop foot spreader plate: 125 mm × 115 mm × 1/8" folded up onto A-post inner sill
    const fhX0 = 845.0;
    const fhX1 = 970.0;
    const fhYIn = innerSillY - 110.0;
    const fhYWall = innerSillY - 1.5;
    fp.appendBox(fhX0, fhX1, floorTopZ + 0.4, floorTopZ + 0.4 + plateT, s * fhYIn, s * fhYWall);
    fp.appendBox(fhX0, fhX1, floorTopZ + 0.4, floorTopZ + 68.0, s * (fhYWall - plateT), s * fhYWall);
    // 3× M8 bolt heads on front footplate (§2.3d p. 19: "Again, three bolts are used")
    const fhBolts: Array<[number, number]> = [
      [fhX0 + 26, fhYIn + 28],
      [fhX1 - 26, fhYIn + 28],
      [0.5 * (fhX0 + fhX1), fhYWall - 28],
    ];
    for (const [bx, by] of fhBolts) {
      fp.appendDisc([bx, floorTopZ + 0.4 + plateT + 3.0, s * by], [0, 1, 0], 7.0, 6.0, 6);
    }

    group.add(fp.build(`${prefix}-rollcage-floor-plates-${sideLabel}`, heavyPlateMat));

    // 5b. Boreham 14-Point Shell-Tie Threaded Plates (§2.4 p. 20: 1" × 2" × 3/16" = 25.4 × 50.8 × 4.8 mm)
    const tp = createMeshBuilder(toScene, trackGeo);
    const tieT = 4.8; // 3/16"
    const tieH = 25.4; // 1"
    const tieL = 50.8; // 2"

    // Pt 1: Inside roof perimeter panel, 3" (76.2 mm) behind B-pillar above rear side window
    const pt1X = bPillarTopX.xRear - 76.2;
    const pt1Y = sampleRoofHalfY(pt1X) - 22.0;
    const pt1Z = sampleRoofSkinZ(pt1X, pt1Y) - 24.0;
    tp.appendBox(pt1X - tieL * 0.5, pt1X + tieL * 0.5, pt1Z - tieH * 0.5, pt1Z + tieH * 0.5, s * (pt1Y - tieT), s * pt1Y);
    tp.appendDisc([pt1X, pt1Z, s * (pt1Y - tieT - 3.5)], [0, 0, -s], 7.5, 7.0, 6);

    // Pt 2: On B-pillar adjacent to bottom front corner of rear side window (to take main hoop)
    const pt2X = bPostX + 22.0;
    const pt2Z = beltZ + 32.0;
    const pt2Y = sampleSideSkinY(pt2X, pt2Z) - 28.0;
    tp.appendBox(pt2X - tieH * 0.5, pt2X + tieH * 0.5, pt2Z - tieL * 0.5, pt2Z + tieL * 0.5, s * (pt2Y - tieT), s * pt2Y);
    tp.appendDisc([pt2X, pt2Z, s * (pt2Y - tieT - 3.5)], [0, 0, -s], 7.5, 7.0, 6);

    // Pt 3: Inside roof perimeter panel, 6" (152.4 mm) behind windscreen opening, above doors
    const pt3X = aPillarTop.xRear - 152.4;
    const pt3Y = sampleRoofHalfY(pt3X) - 22.0;
    const pt3Z = sampleRoofSkinZ(pt3X, pt3Y) - 24.0;
    tp.appendBox(pt3X - tieL * 0.5, pt3X + tieL * 0.5, pt3Z - tieH * 0.5, pt3Z + tieH * 0.5, s * (pt3Y - tieT), s * pt3Y);
    tp.appendDisc([pt3X, pt3Z, s * (pt3Y - tieT - 3.5)], [0, 0, -s], 7.5, 7.0, 6);

    // Pt 4: Front corner of dashboard / lower A-pillar inner box (to take front hoop)
    const pt4X = 875.0;
    const pt4Z = beltZ - 24.0;
    const pt4Y = Math.min(sampleSideSkinY(pt4X, pt4Z) - 34.0, variant === 'mk2' ? 688.0 : 678.0);
    tp.appendBox(pt4X - tieH * 0.5, pt4X + tieH * 0.5, pt4Z - tieL * 0.5, pt4Z + tieL * 0.5, s * (pt4Y - tieT), s * pt4Y);
    tp.appendDisc([pt4X, pt4Z, s * (pt4Y - tieT - 3.5)], [0, 0, -s], 7.5, 7.0, 6);

    group.add(tp.build(`${prefix}-rollcage-tie-plates-${sideLabel}`, heavyPlateMat));
  }

  // ============================================================================
  // 6. BOREHAM WORKS THROUGH-SILL JACKING BLADES (§12.3 pp. 134–135)
  //    Two 1/8" (3.2 mm) blades per side, 6" (152.4 mm) wide × 5" (127 mm) tall,
  //    pushed through sill bottom seam leaving exactly 1" (25.4 mm) hanging below
  //    the sill for the Bilstein/VW hook jack — one behind front wheel, one ahead
  //    of rear wheel — with internal sill-box weld gussets.
  // ============================================================================
  const bladeLen = 152.4; // 6"
  const bladeH = 127.0; // 5"
  const bladeDrop = 25.4; // exact 1" hanging below sill seam
  const bladeT = 3.2; // 1/8" steel plate
  const jackStationsX = [
    760.0 + bladeLen * 0.5, // Front station: X = 760.0 .. 912.4 (just behind front wheel arch)
    -590.0 + bladeLen * 0.5, // Rear station: X = -590.0 .. -437.6 (just ahead of rear wheel arch)
  ];

  for (const s of [1, -1] as const) {
    const sideLabel = s === 1 ? 'left' : 'right';
    const jb = createMeshBuilder(toScene, trackGeo);
    const seamY = floorOuterY - 2.0; // flush with sill bottom pinch weld

    for (const jx of jackStationsX) {
      const x0 = jx - bladeLen * 0.5;
      const x1 = jx + bladeLen * 0.5;
      const zBot = sillBottomZ - bladeDrop; // -8.4 mm (1" below 17 mm sill pinch seam)
      const zTop = zBot + bladeH; // 118.6 mm inside sill box

      // Main 1/8" vertical jacking blade pushed through sill seam
      jb.appendBox(x0, x1, zBot, zTop, s * (seamY - bladeT * 0.5), s * (seamY + bladeT * 0.5));

      // Horizontal internal sill-box weld strap & twin transverse gussets tying blade to inner sill wall
      jb.appendBox(x0 - 8, x1 + 8, sillBottomZ + 28, sillBottomZ + 31.2, s * innerSillY, s * (seamY - bladeT * 0.5));
      for (const gx of [x0 + 14, x1 - 14]) {
        jb.appendBox(gx - 2.0, gx + 2.0, sillBottomZ + 28, zTop - 4, s * innerSillY, s * (seamY - bladeT * 0.5));
      }
    }

    group.add(jb.build(`${prefix}-sill-jacking-plates-${sideLabel}`, heavyPlateMat));
  }

  // ============================================================================
  // 7. FLOORPAN-TO-LONGITUDINAL-RAIL SEAM-WELD GUSSETS & SEAT CROSSMEMBER TIES
  //    (§1.1 p. 7 diagram: 1/2" tack welds at 1.5" pitch along longitudinal floor
  //    stiffeners + 16 swg front seat crossmember-to-sill & tunnel corner ties)
  // ============================================================================
  for (const s of [1, -1] as const) {
    const sideLabel = s === 1 ? 'left' : 'right';
    const fg = createMeshBuilder(toScene, trackGeo);

    // Seat crossmember end-tie corner gussets (X = 365..469, Z = 43..98)
    const seatX0 = 365.0;
    const seatX1 = 469.0;
    const seatTopZ = 98.0;
    // Outer gusset tying seat crossmember cleanly into inner sill wall
    fg.appendBox(seatX0 - 16, seatX1 + 16, floorTopZ + 1.0, seatTopZ + 1.6, s * (innerSillY - 3.0), s * innerSillY);
    fg.appendBox(seatX0 - 16, seatX0 - 12.8, floorTopZ + 1.0, seatTopZ - 6.0, s * (innerSillY - 42.0), s * innerSillY);
    fg.appendBox(seatX1 + 12.8, seatX1 + 16, floorTopZ + 1.0, seatTopZ - 6.0, s * (innerSillY - 42.0), s * innerSillY);
    // Inner gusset tying seat crossmember into transmission tunnel flank (Y = ±220)
    fg.appendBox(seatX0 - 14, seatX1 + 14, floorTopZ + 1.0, seatTopZ + 1.6, s * 218.0, s * 221.2);
    fg.appendBox(seatX0 - 14, seatX0 - 10.8, floorTopZ + 1.0, seatTopZ - 8.0, s * 218.0, s * 258.0);
    fg.appendBox(seatX1 + 10.8, seatX1 + 14, floorTopZ + 1.0, seatTopZ - 8.0, s * 218.0, s * 258.0);

    // Boreham p. 7 longitudinal floor stiffener 1/2" (12.7 mm) stitch-weld pads at 1.5" (38.1 mm) pitch
    // Tracks the underfloor longitudinal rail path (Y ≈ 332 -> 500 mm)
    const pitch = 38.1;
    const padLen = 12.7;
    for (let x = -340; x <= 740; x += pitch) {
      // Skip directly inside the front seat crossmember box
      if (x > 350 && x < 484) continue;
      // Underfloor rail centerline Y matches Mk1/Mk2 floor stiffener sweep
      const tSweep = cl01((680 - x) / 420);
      const yRailCenter = lerp(332, 488, tSweep * tSweep * (3 - 2 * tSweep));
      const railHalfW = 28.0;
      for (const yEdge of [yRailCenter - railHalfW, yRailCenter + railHalfW]) {
        fg.appendBox(
          x - padLen * 0.5,
          x + padLen * 0.5,
          floorTopZ - 14.5,
          floorTopZ - 11.5,
          s * (yEdge - 4.0),
          s * (yEdge + 4.0)
        );
      }
    }

    group.add(fg.build(`${prefix}-floor-rail-weld-gussets-${sideLabel}`, steelReinforceMat));
  }
}
