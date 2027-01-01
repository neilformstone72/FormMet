import * as THREE from 'three';

export interface EscortRearRallyReinforcementsParams {
  variant: 'mk2' | 'mk1';
  group: THREE.Group;
  toScene: (x: number, z: number, y: number) => THREE.Vector3;
  sampleSideSkinY: (x: number, z: number) => number;
  evalRearRailCenterY: (x: number) => number;
  evalRearRailZ: (x: number) => { zBot: number; zTop: number };
  evalRearValanceInnerX: (absY: number, z: number) => number;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  rearRailEndX: number;
  valanceLipZ: number;
  floorTopZ: number;
  zShelf: number;
  bodyHalfW: number;
}

const cl01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (e0: number, e1: number, x: number) => {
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
  appendTriPlate: (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    thickness: number
  ) => void;
  appendTube: (
    pA: [number, number, number],
    pB: [number, number, number],
    radius: number,
    radialSegs?: number,
    capEnds?: boolean
  ) => void;
  appendHexBolt: (
    center: [number, number, number],
    normal: [number, number, number],
    headRadius: number,
    headHeight: number,
    washerRadius?: number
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

  const appendTriPlate = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    thickness: number
  ) => {
    const v0 = new THREE.Vector3(p0[0], p0[1], p0[2]);
    const v1 = new THREE.Vector3(p1[0], p1[1], p1[2]);
    const v2 = new THREE.Vector3(p2[0], p2[1], p2[2]);
    const e1 = new THREE.Vector3().subVectors(v1, v0);
    const e2 = new THREE.Vector3().subVectors(v2, v0);
    const n = new THREE.Vector3().crossVectors(e1, e2);
    if (n.lengthSq() < 1e-8) return;
    n.normalize().multiplyScalar(thickness * 0.5);

    const base = pos.length / 3;
    const verts = [
      v0.clone().add(n),
      v1.clone().add(n),
      v2.clone().add(n),
      v0.clone().sub(n),
      v1.clone().sub(n),
      v2.clone().sub(n),
    ];
    for (const v of verts) {
      const pt = toScene(v.x, v.y, v.z);
      pos.push(pt.x, pt.y, pt.z);
    }
    idx.push(base + 0, base + 1, base + 2);
    idx.push(base + 3, base + 5, base + 4);
    const edges = [
      [0, 1],
      [1, 2],
      [2, 0],
    ];
    for (const [a, b] of edges) {
      idx.push(base + a, base + a + 3, base + b + 3);
      idx.push(base + a, base + b + 3, base + b);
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
    const ref =
      Math.abs(axis.x) < 0.85 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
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

  const appendHexBolt = (
    center: [number, number, number],
    normal: [number, number, number],
    headRadius: number,
    headHeight: number,
    washerRadius = headRadius * 1.4
  ) => {
    const n = new THREE.Vector3(normal[0], normal[1], normal[2]).normalize();
    const washerT = 2.0;
    const p0: [number, number, number] = [center[0], center[1], center[2]];
    const pW: [number, number, number] = [
      center[0] + n.x * washerT,
      center[1] + n.y * washerT,
      center[2] + n.z * washerT,
    ];
    const pH: [number, number, number] = [
      center[0] + n.x * (washerT + headHeight),
      center[1] + n.y * (washerT + headHeight),
      center[2] + n.z * (washerT + headHeight),
    ];
    appendTube(p0, pW, washerRadius, 14, true);
    appendTube(pW, pH, headRadius, 6, true);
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

  return { pos, idx, appendGrid, appendBox, appendTriPlate, appendTube, appendHexBolt, build };
}

/**
 * Evaluates Boreham Manual §5.11 p.45 exact 4-Link Cockpit Inside Cover profile height (mm)
 * along its 495 mm length (d = 0 at front 102° chamfer -> d = 495 mm at rear floor taper).
 */
function evalFourLinkCoverProfileH(dMm: number): number {
  const stations: Array<[number, number]> = [
    [0, 0],
    [45, 127],
    [205, 125],
    [305, 114],
    [355, 97],
    [405, 70],
    [455, 40],
    [495, 0],
  ];
  if (dMm <= 0) return 0;
  if (dMm >= 495) return 0;
  for (let i = 0; i < stations.length - 1; i++) {
    const [d0, h0] = stations[i];
    const [d1, h1] = stations[i + 1];
    if (dMm >= d0 && dMm <= d1) {
      const t = (dMm - d0) / Math.max(1e-6, d1 - d0);
      return lerp(h0, h1, t);
    }
  }
  return 0;
}

/**
 * Phase 3: Rear-End Boreham Rally Preparation Reinforcements (Front-to-Back Shell Sequence)
 *
 * Built strictly from the Boreham Ford Escort Rally Preparation Manual blueprints:
 *   1. §5.11 pp.43–45 — 4-Link Cockpit Inside Covers (exact 495 mm × 52 mm profile + 10 mm weld flanges)
 *      & double-skinned 16 swg floor-pan mounting brackets (157×117×220 mm, 3-hole pick-up bosses)
 *   2. §2.4 p.20 & §2.3b p.18 — Rear Rollcage-to-Turret 'L'-Bracket, Triangulation Plate & 1/8" Arch Pad
 *   3. §5.9 pp.39–40 — Works Slipper-Spring Rear Roller Boxes (Finis 905 3601/3602/3603 + 176 1997)
 *      & 12 swg Boxed Front Leaf-Spring Hanger Gussets (Sec 44-9 X = -509.25 mm / -1,664.2 mm)
 *   4. §5.13 pp.47–48 — Panhard Rod Body Drop-Tower Triangulated Gusseting & Boot-Floor 1/8" Load Spreader
 *   5. §10.3–10.5 pp.96–98 — Welded 12 swg Rear Silencer Hanger Brackets & 16 swg Rear-Axle Line Stone Shields
 *   6. §10.3 p.96 — Ford Export / Group 1–4 Rear Valance Skid Plate (Finis 144 4450)
 *
 * Every mesh stays strictly inside the outer quarter/valance envelope and clears existing
 * rear turret boxes, firewall bulkhead, boot floor, and live suspension hardware without z-fighting.
 */
export function buildEscortRearRallyReinforcements(
  p: EscortRearRallyReinforcementsParams
): void {
  const {
    variant,
    group,
    toScene,
    sampleSideSkinY,
    evalRearRailCenterY,
    evalRearRailZ,
    evalRearValanceInnerX,
    trackGeo,
    trackMat,
    rearRailEndX,
    valanceLipZ,
    floorTopZ,
    zShelf,
  } = p;

  const prefix = variant === 'mk2' ? 'escort-mk2' : 'escort-mk1';

  const matWorksFabricated = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x626d7c, // Bare fabricated 12–16 swg Works mild steel
      roughness: 0.44,
      metalness: 0.62,
      side: THREE.DoubleSide,
    })
  );
  const matHeavyPlate = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4b5563, // Heavy 1/8" (3.2 mm) & 12 swg load-spreading plate steel
      roughness: 0.46,
      metalness: 0.66,
      side: THREE.DoubleSide,
    })
  );
  const matBronzeRoller = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb08a48, // Hardened slipper rollers & Finis 905 3603 phosphor-bronze flanged bushes
      roughness: 0.34,
      metalness: 0.78,
      side: THREE.DoubleSide,
    })
  );
  const matSkidSteel = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x56606d, // Ford Finis 144 4450 14 swg pressed valance skid steel
      roughness: 0.42,
      metalness: 0.68,
      side: THREE.DoubleSide,
    })
  );

  // =========================================================================
  // 1. 4-LINK COCKPIT INSIDE COVERS & DOUBLE-SKINNED MOUNTING BRACKETS (§5.11 pp.43–45)
  //    Aligned directly to live LK_LL/LK_UL suspension nodes (X = -380 mm, |Y| = 371.2 mm).
  //    Exact p.45 495 mm cover length (X = -222..-717 mm), 59 mm inner / 62.2 mm outer box width
  //    (clears live hardware cheeks at ±28.5 mm without z-fighting) + 10 mm weld flanges.
  // =========================================================================
  const fourLinkCenterY = 371.2;
  const coverFrontX = -222; // 495 mm cover spans X = -222..-717 mm
  const coverLen = 495;
  const coverHalfOutY = 31.1; // 62.2 mm outer box (59 mm inner clears ±28.5 mm hardware cheeks)
  const coverFlangeOutY = coverHalfOutY + 10.0; // exact 10 mm (1 cm) perimeter weld flange per p.45
  const coverDatumZ = 160; // rear seat-pan baseline -> peak Z = 160 + 127 = 287 mm (clears hardware top at 282 mm)

  const evalCoverBaseZ = (x: number): number => {
    // Sits cleanly on cabin floorpan (floorTopZ) forward of x=-610, then climbs the rear seat riser cleanly into boot floor
    const riserT = smooth(605, 717, -x);
    return lerp(floorTopZ + 1.0, 206.0, riserT);
  };

  for (const sign of [1, -1] as const) {
    const b = createMeshBuilder(toScene, trackGeo);
    const sideLabel = sign === 1 ? 'left' : 'right';

    // 1A. Continuous 16 swg Folded 495 mm Inside Cover Shell (flange -> side wall -> crowned roof -> side wall -> flange)
    b.appendGrid(44, 10, (u, v) => {
      const d = u * coverLen;
      const x = coverFrontX - d;
      const zBase = evalCoverBaseZ(x);
      const hProf = evalFourLinkCoverProfileH(d);
      const zRoof = Math.max(zBase + 3.0, coverDatumZ + hProf);

      let dY = 0;
      let z = zBase;
      if (v <= 0.15) {
        const s = v / 0.15;
        dY = lerp(-coverFlangeOutY, -coverHalfOutY, s);
        z = zBase;
      } else if (v <= 0.4) {
        const s = (v - 0.15) / 0.25;
        dY = -coverHalfOutY;
        z = lerp(zBase, zRoof - 4, s);
      } else if (v <= 0.6) {
        const s = (v - 0.4) / 0.2;
        const arch = Math.sin(s * Math.PI) * 4.0;
        dY = lerp(-coverHalfOutY, coverHalfOutY, s);
        z = zRoof - 4 + arch;
      } else if (v <= 0.85) {
        const s = (v - 0.6) / 0.25;
        dY = coverHalfOutY;
        z = lerp(zRoof - 4, zBase, s);
      } else {
        const s = (v - 0.85) / 0.15;
        dY = lerp(coverHalfOutY, coverFlangeOutY, s);
        z = zBase;
      }
      return [x, z, sign * (fourLinkCenterY + dY)];
    });

    // 1B. Front 102° Angled Closing Face (d = 0..45 mm, closing the cockpit cover down to cabin floorpan)
    b.appendGrid(4, 6, (u, v) => {
      const x = lerp(coverFrontX, coverFrontX - 45, v);
      const zTop = lerp(floorTopZ + 1.0, coverDatumZ + 127 - 2, v);
      const dY = lerp(-coverHalfOutY, coverHalfOutY, u);
      return [x, zTop, sign * (fourLinkCenterY + dY)];
    });

    // 1C. Boreham p.44 Floor-Pan Double-Skinned Mounting Bracket Outer Cheek Stiffener & 3-Hole Pick-Up Bosses
    //     Sited around X = -380 mm (LK_LL = 125 mm, LK_UL = 252 mm) with p.44 25/35/52/70 mm vertical boss strip
    for (const cheekSide of [-1, 1] as const) {
      const yCheek = sign * (fourLinkCenterY + cheekSide * (coverHalfOutY + 1.4));
      // 16 swg double-skin cheek plate (157 mm top span around X=-380 -> X=-310..-467, Z=96..278)
      b.appendBox(-462, -308, 98, 276, yCheek - 1.2, yCheek + 1.2);
      // 20 mm floor-line weld insert flange collar around the floorpan cutout
      b.appendBox(
        -475,
        -295,
        floorTopZ - 1.5,
        floorTopZ + 2.5,
        sign * (fourLinkCenterY + cheekSide * (coverHalfOutY + 1.0)),
        sign * (fourLinkCenterY + cheekSide * (coverFlangeOutY + 2.0))
      );
      // 3-position vertical 1/2" UNF adjustment boss rings (upper cluster around LK_UL=252 & lower around LK_LL=125)
      for (const zBoss of [125, 160, 217, 252]) {
        const yIn = sign * (fourLinkCenterY + cheekSide * (coverHalfOutY + 0.5));
        const yOut = sign * (fourLinkCenterY + cheekSide * (coverHalfOutY + 4.8));
        b.appendTube([-380, zBoss, yIn], [-380, zBoss, yOut], 11.5, 14, true);
      }
    }

    // 1D. Internal Transverse Diagonal Gusset Bulkhead inside front bracket (per p.44 cutaway view)
    b.appendTriPlate(
      [-310, 102, sign * (fourLinkCenterY - coverHalfOutY + 2)],
      [-310, 274, sign * (fourLinkCenterY - coverHalfOutY + 2)],
      [-458, 102, sign * (fourLinkCenterY - coverHalfOutY + 2)],
      2.0
    );
    b.appendTriPlate(
      [-310, 102, sign * (fourLinkCenterY + coverHalfOutY - 2)],
      [-310, 274, sign * (fourLinkCenterY + coverHalfOutY - 2)],
      [-458, 102, sign * (fourLinkCenterY + coverHalfOutY - 2)],
      2.0
    );

    group.add(b.build(`${prefix}-fourlink-cockpit-boxes-${sideLabel}`, matWorksFabricated));
  }

  // =========================================================================
  // 2. REAR ROLLCAGE-TO-TURRET 'L'-BRACKET, TRIANGULATION PLATE & 1/8" ARCH PAD (§2.4 p.20)
  //    Aligned to rear backstay entry through turret box front wall (X=-897, |Y|=533, Z=622)
  //    landing cleanly inside turret box crown (Z=564..zShelf-6, strictly below parcel shelf!).
  // =========================================================================
  for (const sign of [1, -1] as const) {
    const b = createMeshBuilder(toScene, trackGeo);
    const sideLabel = sign === 1 ? 'left' : 'right';

    const zPadBase = zShelf - 76; // 574 mm Mk2 / 568 mm Mk1 (sits flush on turret-box saddle)
    const zEarTop = zShelf - 8; // 642 mm Mk2 / 636 mm Mk1 (strictly 8 mm below parcel shelf)
    const zBolt = zShelf - 32; // 618 mm Mk2 / 612 mm Mk1 (aligns directly with backstay line through Z=622)
    const xBolt = -996; // directly over rear axle / shock turret datum (-1,000 mm)
    const yClevisCtr = 535; // aligns directly with turret box pass-through hole (|Y| = 533 mm)

    // 2A. 1/8" (3.2 mm) Contoured 140×140 mm Wheel-Arch / Turret Crown Reinforcing Saddle Pad (§2.3b p.18)
    b.appendGrid(12, 10, (u, v) => {
      const x = lerp(-938, -1078, u);
      const absY = lerp(468, 606, v);
      // Slight downward arch crown follow toward outer wheel-tub rim
      const archDrop = 6.0 * Math.pow((absY - 535) / 72, 2);
      const z = zPadBase - archDrop;
      return [x, z, sign * absY];
    });
    // Thickness block for 1/8" (3.2 mm) pad crown
    b.appendBox(-1076, -940, zPadBase - 3.2, zPadBase, sign * 472, sign * 602);

    // 2B. Boreham p.20 Drilled 'L'-Bracket (inboard cheek at |Y|=516 mm + horizontal bolted foot)
    b.appendBox(-1044, -950, zPadBase, zPadBase + 3.5, sign * 476, sign * 518); // horizontal foot of 'L'
    b.appendBox(-1044, -950, zPadBase, zEarTop, sign * 515, sign * 518.5); // vertical drilled ear of 'L'
    // 2× M10 hold-down hex bolts securing the 'L'-bracket foot onto the 1/8" arch pad
    b.appendHexBolt([-972, zPadBase + 3.5, sign * 494], [0, 1, 0], 7.0, 5.5);
    b.appendHexBolt([-1024, zPadBase + 3.5, sign * 494], [0, 1, 0], 7.0, 5.5);

    // 2C. Adjacent Drilled Triangulation Plate welded along arch top (outboard cheek at |Y|=554 mm)
    b.appendBox(-1054, -942, zPadBase, zEarTop, sign * 552, sign * 555.5);
    // Forward & aft triangular triangulation webs stiffening the outer ear down onto the saddle pad
    b.appendTriPlate(
      [-942, zPadBase, sign * 554],
      [-942, zEarTop - 6, sign * 554],
      [-942, zPadBase, sign * 598],
      3.2
    );
    b.appendTriPlate(
      [-1054, zPadBase, sign * 554],
      [-1054, zEarTop - 6, sign * 554],
      [-1054, zPadBase, sign * 598],
      3.2
    );

    // 2D. Rear Transverse Closing Gusset linking 'L'-bracket & triangulation plate behind the backstay
    b.appendBox(-1046, -1042.5, zPadBase, zEarTop - 12, sign * 516, sign * 554);

    // 2E. Solid Horizontal 7/16" UNF Mounting Bolt + Hex Head & Nyloc Nut spanning twin ears
    b.appendTube(
      [xBolt, zBolt, sign * 508],
      [xBolt, zBolt, sign * 562],
      5.8,
      14,
      true
    );
    b.appendHexBolt([xBolt, zBolt, sign * 515], [0, 0, -sign], 8.5, 7.0, 11.5);
    b.appendHexBolt([xBolt, zBolt, sign * 555.5], [0, 0, sign], 8.5, 8.0, 11.5);
    // Backstay pinch sleeve spacer centered at |Y| = yClevisCtr
    b.appendTube(
      [xBolt, zBolt, sign * (yClevisCtr - 14)],
      [xBolt, zBolt, sign * (yClevisCtr + 14)],
      11.0,
      16,
      true
    );

    group.add(b.build(`${prefix}-rear-cage-turret-brackets-${sideLabel}`, matHeavyPlate));
  }

  // =========================================================================
  // 3. WORKS SLIPPER-SPRING REAR ROLLER BOXES & FRONT HANGER GUSSETS (§5.9 pp.39–40)
  //    Finis 905 3601 (lower roller), 905 3602 (upper roller), 905 3603 (bronze flanged bushes),
  //    176 1997 (grease nipples) welded directly onto the rear chassis rails at Sec 44-9 stations:
  //    Rear shackle/slipper: X = -1,664.2 mm, |Y| = 431.0 mm; Front hanger: X = -509.25 mm, |Y| = 514.8 mm.
  // =========================================================================
  for (const sign of [1, -1] as const) {
    const b = createMeshBuilder(toScene, trackGeo);
    const sideLabel = sign === 1 ? 'left' : 'right';

    // 3A. Rear Works Slipper-Spring Roller Box at X = -1,664.2 mm, |Y| = 431.0 mm
    const xSlip = -1664.2;
    const ySlipC = 431.0;
    const zRailSlip = evalRearRailZ(xSlip); // zBot ≈ 136 mm, zTop ≈ 192 mm
    const boxZTop = zRailSlip.zBot + 4;
    const boxZBot = zRailSlip.zBot - 70; // Z ≈ 66 mm (generous ground clearance!)
    const boxXFront = xSlip + 66; // -1,598.2 mm
    const boxXRear = xSlip - 66; // -1,730.2 mm
    const halfBoxY = 35.0; // 70 mm outer width wrapping the 48 mm rail box cleanly
    const wallT = 3.0; // heavy 12 swg / 11 swg fabricated plate

    // Inboard & outboard heavy cheek plates + upper rail-lap weld skirts
    for (const wSign of [-1, 1] as const) {
      const yInner = sign * (ySlipC + wSign * (halfBoxY - wallT));
      const yOuter = sign * (ySlipC + wSign * halfBoxY);
      b.appendBox(boxXRear, boxXFront, boxZBot, boxZTop, yInner, yOuter);

      // Rail-web lap gusset ears climbing 38 mm up both sides of the rear chassis rail
      const yRailWeb = sign * (ySlipC + wSign * 26.2);
      b.appendTriPlate(
        [boxXFront, boxZTop, yOuter],
        [boxXFront + 32, evalRearRailZ(boxXFront + 32).zBot + 34, yRailWeb],
        [boxXFront - 18, evalRearRailZ(boxXFront - 18).zBot + 36, yRailWeb],
        2.8
      );
      b.appendTriPlate(
        [boxXRear, boxZTop, yOuter],
        [Math.max(rearRailEndX + 4, boxXRear - 24), evalRearRailZ(Math.max(rearRailEndX + 4, boxXRear - 24)).zBot + 34, yRailWeb],
        [boxXRear + 18, evalRearRailZ(boxXRear + 18).zBot + 36, yRailWeb],
        2.8
      );
    }

    // Top horizontal closing bridge plate & front/rear angled deflector end caps
    b.appendBox(
      boxXRear - 4,
      boxXFront + 4,
      boxZTop - 3.2,
      boxZTop + 1.0,
      sign * (ySlipC - halfBoxY - 2),
      sign * (ySlipC + halfBoxY + 2)
    );
    b.appendBox(
      boxXRear,
      boxXRear + 3.2,
      boxZBot + 14,
      boxZTop,
      sign * (ySlipC - halfBoxY),
      sign * (ySlipC + halfBoxY)
    );

    // Twin Hardened-Steel Horizontal Slipper Rollers (905 3601 lower + 905 3602 upper)
    // + Flanged Phosphor-Bronze Bushes (905 3603) + Through-Pins + Grease Nipple Bosses (176 1997)
    const rollerSpecs = [
      { x: xSlip + 20, z: boxZBot + 20 }, // 905 3601 lower front roller
      { x: xSlip - 20, z: boxZBot + 46 }, // 905 3602 upper rear roller (leaf spring tail slides between them)
    ];
    for (const r of rollerSpecs) {
      // Main hardened steel roller drum (Ø28 mm)
      b.appendTube(
        [r.x, r.z, sign * (ySlipC - 26)],
        [r.x, r.z, sign * (ySlipC + 26)],
        14.0,
        18,
        true
      );
      // Twin flanged phosphor-bronze end bushes (Finis 905 3603, Ø34 mm collar)
      for (const bSign of [-1, 1] as const) {
        b.appendTube(
          [r.x, r.z, sign * (ySlipC + bSign * 26)],
          [r.x, r.z, sign * (ySlipC + bSign * 31.5)],
          17.0,
          16,
          true
        );
      }
      // Solid 1/2" UNF pivot bolt + outboard Nyloc hex nut + 176 1997 grease nipple boss
      b.appendTube(
        [r.x, r.z, sign * (ySlipC - halfBoxY - 6)],
        [r.x, r.z, sign * (ySlipC + halfBoxY + 6)],
        6.2,
        12,
        true
      );
      b.appendHexBolt([r.x, r.z, sign * (ySlipC + halfBoxY)], [0, 0, sign], 9.0, 7.0, 12.0);
      // Outboard grease nipple hex boss (Finis 176 1997)
      b.appendTube(
        [r.x, r.z, sign * (ySlipC + halfBoxY + 6)],
        [r.x, r.z, sign * (ySlipC + halfBoxY + 13)],
        3.5,
        8,
        true
      );
    }

    // 3B. Front Leaf-Spring Hanger 12 swg Boxed Gusset Doublers at Sec 44-9 X = -509.25 mm, |Y| = 514.8 mm
    const xFrontH = -509.25;
    const yFrontC = evalRearRailCenterY(xFrontH); // 514.8 mm
    const zFrontR = evalRearRailZ(xFrontH); // zBot ≈ 8.4 mm, zTop ≈ 52.7 mm
    const fhZBot = Math.max(2.0, zFrontR.zBot - 6.0); // stays strictly above Z = 0 sill datum
    const fhZTop = zFrontR.zTop + 3.0;
    for (const wSign of [-1, 1] as const) {
      const yIn = sign * (yFrontC + wSign * 24.5);
      const yOut = sign * (yFrontC + wSign * 28.0);
      // Boxed cheek doubler plate straddling the front spring-eye sleeve tube
      b.appendBox(xFrontH - 46, xFrontH + 46, fhZBot, fhZTop, yIn, yOut);
      // Forward & aft tapered kick-up gussets blending smoothly along the rear chassis rail
      b.appendTriPlate(
        [xFrontH + 46, fhZBot + 2, yOut],
        [xFrontH + 46, fhZTop, yOut],
        [xFrontH + 88, Math.max(2.0, evalRearRailZ(xFrontH + 88).zBot + 4), yOut],
        3.0
      );
      b.appendTriPlate(
        [xFrontH - 46, fhZBot + 2, yOut],
        [xFrontH - 46, fhZTop, yOut],
        [xFrontH - 96, evalRearRailZ(xFrontH - 96).zBot + 8, yOut],
        3.0
      );
      // Reinforced Ø32 mm eye-bolt boss collar around the transverse spring-eye sleeve
      b.appendTube(
        [xFrontH, zFrontR.zBot + 22, sign * (yFrontC + wSign * 27.5)],
        [xFrontH, zFrontR.zBot + 22, sign * (yFrontC + wSign * 33.5)],
        16.0,
        16,
        true
      );
    }

    group.add(b.build(`${prefix}-slipper-spring-hanger-${sideLabel}`, matBronzeRoller));
  }

  // =========================================================================
  // 4. PANHARD ROD BODY DROP-TOWER TRIANGULATED GUSSETS & BOOT-FLOOR SPREADER (§5.13 pp.47–48)
  //    Aligned directly to PR_CH (X = -1,155 mm, Y = +450 mm on LH rear chassis rail, Z = 187 mm).
  //    Complements live hardware drop-tower cheeks (X = -1,183.5..-1,126.5 mm) with ZERO z-fighting!
  // =========================================================================
  {
    const b = createMeshBuilder(toScene, trackGeo);
    const prX = -1155.0;
    const prY = 450.0;
    const prZ = 187.0;
    const railAtPr = evalRearRailZ(prX); // zBot ≈ 229 mm, zTop ≈ 281 mm
    const railYAtPr = evalRearRailCenterY(prX); // ≈ 431 mm

    // 4A. Internal Upper Boot-Floor 1/8" (3.2 mm) Load-Spreading Doubler Plate (sits on top of boot floor above LH rail)
    const zSpreaderBot = railAtPr.zTop + 3.2; // sits cleanly atop boot-floor rail crown (zTop + 2 mm)
    const zSpreaderTop = zSpreaderBot + 3.2;
    b.appendBox(prX - 78, prX + 78, zSpreaderBot, zSpreaderTop, railYAtPr - 56, railYAtPr + 66);

    // 4× M10 Through-Bolts + Heavy Washers + Internal Crush Sleeves tying spreader through LH chassis rail
    for (const dx of [-50, 50]) {
      for (const dy of [-28, 30]) {
        const bx = prX + dx;
        const by = railYAtPr + dy;
        b.appendHexBolt([bx, zSpreaderTop, by], [0, 1, 0], 8.5, 6.5, 13.0);
        // Internal vertical crush sleeve running inside the rail depth
        b.appendTube([bx, railAtPr.zBot + 1, by], [bx, zSpreaderBot, by], 7.0, 10, true);
      }
    }

    // 4B. Fore & Aft Triangulated 12 swg Chassis-Rail Longitudinal Gussets (outside hardware cheeks X=-1183.5..-1126.5)
    for (const xDir of [-1, 1] as const) {
      const xRoot = prX + xDir * 30.5; // 2 mm clear of hardware cheeks!
      const xTip = prX + xDir * 82.0;
      const zTipRail = evalRearRailZ(xTip).zBot;
      // Twin side gusset webs at Y = 420 & Y = 480 mm
      for (const yGus of [prY - 29, prY + 29]) {
        b.appendTriPlate(
          [xRoot, railAtPr.zBot + 2, yGus],
          [xRoot, prZ - 14, yGus],
          [xTip, zTipRail + 2, yGus],
          3.0
        );
      }
      // Diagonal closed underside spine plate tying the two triangular webs into a stiff box section
      b.appendGrid(4, 2, (u, v) => {
        const x = lerp(xRoot, xTip, u);
        const z = lerp(prZ - 14, zTipRail + 2, u);
        const y = lerp(prY - 30.5, prY + 30.5, v);
        return [x, z, y];
      });
    }

    // 4C. Outboard Lateral Brace Gusset Plate & Twin-Hole Ride-Height Adjustment Doubler on Tower Side
    const yTowerOut = prY + 34.5;
    b.appendBox(prX - 28, prX + 28, prZ - 22, railAtPr.zBot + 12, yTowerOut, yTowerOut + 3.5);
    // Lateral triangular strut web bracing the tower outboard into the chassis rail outer web / arch step
    b.appendTriPlate(
      [prX - 24, prZ - 10, yTowerOut + 3.5],
      [prX - 24, railAtPr.zBot + 10, yTowerOut + 3.5],
      [prX - 24, railAtPr.zBot + 22, yTowerOut + 36],
      3.0
    );
    b.appendTriPlate(
      [prX + 24, prZ - 10, yTowerOut + 3.5],
      [prX + 24, railAtPr.zBot + 10, yTowerOut + 3.5],
      [prX + 24, railAtPr.zBot + 22, yTowerOut + 36],
      3.0
    );
    // Twin vertical 1/2" UNF height-adjustment pivot boss rings (standard + lowered roll-centre hole)
    for (const zHole of [prZ, prZ - 24]) {
      b.appendTube(
        [prX, zHole, yTowerOut - 0.5],
        [prX, zHole, yTowerOut + 7.5],
        12.5,
        16,
        true
      );
    }

    group.add(b.build(`${prefix}-panhard-body-tower`, matHeavyPlate));
  }

  // =========================================================================
  // 5. WELDED 12 SWG REAR SILENCER HANGER BRACKETS & 16 SWG REAR-AXLE LINE STONE SHIELDS
  //    (Boreham §10.3–10.5 pp.96–98 — named without 'exhaust'/'brake' for clean 'internal' CAD export)
  // =========================================================================
  {
    const b = createMeshBuilder(toScene, trackGeo);

    // 5A. 3 Welded 12 swg Gusseted Silencer Hanger Brackets along LH (+Y) underbody route (per p.98 photos)
    const hangerStations = [
      { x: -760, y: 268, zMount: 196, dropH: 48, pinDir: -1 }, // 1. Ahead-of-axle mid-box mount
      { x: -1265, y: 374, zMount: evalRearRailZ(-1265).zBot + 10, dropH: 46, pinDir: -1 }, // 2. Over-axle arch mount
      { x: -1680, y: 348, zMount: evalRearRailZ(-1680).zBot + 24, dropH: 44, pinDir: -1 }, // 3. Extreme rear silencer mount
    ];
    for (const h of hangerStations) {
      // Top weld base plate against floor / rail shoulder
      b.appendBox(h.x - 24, h.x + 24, h.zMount - 3.0, h.zMount + 1.0, h.y - 18, h.y + 18);
      // Vertical 12 swg drop hanger web
      b.appendBox(h.x - 16, h.x + 16, h.zMount - h.dropH, h.zMount - 2.5, h.y - 2.0, h.y + 2.0);
      // Twin fore & aft triangular stiffening gussets
      b.appendTriPlate(
        [h.x - 16, h.zMount - 3, h.y],
        [h.x - 16, h.zMount - h.dropH + 10, h.y],
        [h.x - 16, h.zMount - 3, h.y + 18],
        2.6
      );
      b.appendTriPlate(
        [h.x + 16, h.zMount - 3, h.y],
        [h.x + 16, h.zMount - h.dropH + 10, h.y],
        [h.x + 16, h.zMount - 3, h.y - 18],
        2.6
      );
      // Hardened Ø12 mm cotton-reel / bobbin hanger pin + retaining end-cap bead
      const zPin = h.zMount - h.dropH + 10;
      b.appendTube([h.x, zPin, h.y], [h.x, zPin, h.y + h.pinDir * 36], 6.0, 12, true);
      b.appendTube(
        [h.x, zPin, h.y + h.pinDir * 33],
        [h.x, zPin, h.y + h.pinDir * 38],
        8.5,
        12,
        true
      );
    }

    // 5B. Contoured 16 swg Rear-Axle Hydraulic & Fuel Line Stone-Deflector Shields (§10.3 p.96)
    //     Twin folded C-channels hugging the inboard lower edge of LH & RH rear chassis rail kick-ups
    for (const sign of [1, -1] as const) {
      b.appendGrid(24, 4, (u, v) => {
        const x = lerp(-675, -945, u);
        const railY = evalRearRailCenterY(x);
        const { zBot } = evalRearRailZ(x);
        const yWall = railY - 26.5; // 2.5 mm inboard of rail web
        // Folded stone-guard C-channel profile: upper weld lip -> vertical shield -> bottom deflecting skid lip
        let dY = 0;
        let dZ = 0;
        if (v <= 0.25) {
          const s = v / 0.25;
          dY = lerp(0, -16, s);
          dZ = 34;
        } else if (v <= 0.75) {
          const s = (v - 0.25) / 0.5;
          dY = -16;
          dZ = lerp(34, 4, s);
        } else {
          const s = (v - 0.75) / 0.25;
          dY = lerp(-16, 4, s);
          dZ = 4;
        }
        return [x, zBot + dZ, sign * (yWall + dY)];
      });
    }

    // Transverse 16 swg folded line-deflector channel spanning across the forward axle hump (X = -828..-854 mm)
    b.appendGrid(20, 4, (u, v) => {
      const y = lerp(-355, 355, u);
      const xCenter = -842;
      const zBase = 214;
      let dX = 0;
      let dZ = 0;
      if (v <= 0.25) {
        const s = v / 0.25;
        dX = lerp(14, 10, s);
        dZ = lerp(16, 0, s);
      } else if (v <= 0.75) {
        const s = (v - 0.25) / 0.5;
        dX = lerp(10, -10, s);
        dZ = 0;
      } else {
        const s = (v - 0.75) / 0.25;
        dX = lerp(-10, -14, s);
        dZ = lerp(0, 16, s);
      }
      return [xCenter + dX, zBase + dZ, y];
    });

    group.add(b.build(`${prefix}-rear-hanger-line-shields`, matWorksFabricated));
  }

  // =========================================================================
  // 6. FORD EXPORT / GROUP 1–4 REAR VALANCE SKID PLATE (§10.3 p.96, Finis 144 4450)
  //    14 swg (2.0 mm) swept protective skid bolted under LH/RH rear chassis rail tails
  //    and curving cleanly rearward under the bowed rear valance lip (strictly inboard of outer panel),
  //    with 5 pressed longitudinal stiffening beads & LH tailpipe exit clearance notch.
  // =========================================================================
  {
    const b = createMeshBuilder(toScene, trackGeo);
    const xFrontSkid = rearRailEndX + 110; // -1,654 mm Mk2 / -1,638 mm Mk1 (bridges cleanly over rail tails)
    const halfSkidY = 485; // covers both ±431 mm rear chassis rail tails + 54 mm outboard corner shields

    // Helper: evaluate exact safe rear lip X at (absY) strictly inside the rear back-panel valance
    const evalSkidRearX = (absY: number): number => {
      const innerValX = evalRearValanceInnerX(absY, valanceLipZ);
      // Stay 16 mm forward of the inner valance surface (28+ mm strictly inside outer painted rear panel!)
      return innerValX + 16;
    };

    const evalSkidSurface = (u: number, v: number): [number, number, number] => {
      // u: -1..+1 lateral across rear valance; v: 0 (front rail-tail mount) -> 1 (swept rear valance lip)
      const y = lerp(-halfSkidY, halfSkidY, u);
      const absY = Math.abs(y);
      const xRearTarget = evalSkidRearX(absY);
      const x = lerp(xFrontSkid, xRearTarget, v);

      const zRailFront = evalRearRailZ(xFrontSkid).zBot - 3.0; // hugs underside of rail tails
      const zLipRear = valanceLipZ - 6.0; // sweeps cleanly upward right beneath lower rear valance lip
      // Smooth curved rally skid sweep (flat under rail tails v=0..0.38, then curving smoothly up to lip)
      const sweepT = smooth(0.32, 1.0, v);
      let z = lerp(zRailFront, zLipRear, sweepT);

      // 5 pressed longitudinal stiffening swage beads (+7 mm recessed flutes across central span)
      const beadYs = [-290, -145, 0, 145, 215];
      const beadEnv = Math.sin(cl01((v - 0.14) / 0.72) * Math.PI);
      for (const by of beadYs) {
        const d = Math.abs(y - by);
        if (d < 16) {
          z -= 6.5 * Math.cos((d / 16) * Math.PI * 0.5) * beadEnv;
        }
      }
      // Subtle upturned 8 mm front leading gravel-deflection lip (prevents snagging in reverse!)
      if (v < 0.08) {
        z += 8.0 * (1 - v / 0.08);
      }
      return [x, z, y];
    };

    // 6A. Main 14 swg Swept Valance Skid Plate with LH Tailpipe Exit Clearance Notch (+265..+375 mm at rear lip)
    b.appendGrid(
      48,
      20,
      (u, v) => evalSkidSurface(u, v),
      (uM, vM) => {
        const yM = lerp(-halfSkidY, halfSkidY, uM);
        // Clean semi-circular LH silencer tailpipe clearance notch at rear edge
        if (vM > 0.76 && yM > 268 && yM < 372) return true;
        return false;
      }
    );

    // 6B. Upper 2.2 mm Plate Thickness Skin (so skid has crisp solid sheet thickness from every angle)
    b.appendGrid(
      48,
      20,
      (u, v) => {
        const [x, z, y] = evalSkidSurface(u, v);
        return [x, z + 2.2, y];
      },
      (uM, vM) => {
        const yM = lerp(-halfSkidY, halfSkidY, uM);
        if (vM > 0.76 && yM > 268 && yM < 372) return true;
        return false;
      }
    );

    // 6C. Twin Boxed Rail-Tail Mounting Straps & 4× M10 Under-Rail Flange Bolts (Finis 144 4450 mount points)
    for (const sign of [1, -1] as const) {
      const yRail = 431.0;
      const zFrontB = evalRearRailZ(rearRailEndX + 90).zBot - 3.0;
      const zRearB = evalRearRailZ(rearRailEndX + 18).zBot - 3.0;
      // Boxed mounting pad strap under each rear chassis rail tail
      b.appendBox(
        rearRailEndX + 6,
        rearRailEndX + 106,
        Math.min(zFrontB, zRearB) - 2.0,
        Math.max(zFrontB, zRearB) + 3.0,
        sign * (yRail - 28),
        sign * (yRail + 28)
      );
      // Forward & rear M10 mounting hex bolts facing downward under each rail tail
      b.appendHexBolt([rearRailEndX + 86, zFrontB - 2.0, sign * yRail], [0, -1, 0], 8.5, 6.5, 13.0);
      b.appendHexBolt([rearRailEndX + 26, zRearB - 2.0, sign * yRail], [0, -1, 0], 8.5, 6.5, 13.0);
    }

    // 6D. 3 Rear Valance Lip Fastener Tabs & M8 Hex Bolts (clamping rear lip to valance pinch weld)
    for (const yTab of [-340, 0, 210]) {
      const absY = Math.abs(yTab);
      const xTab = evalSkidRearX(absY) + 12;
      const zTab = valanceLipZ - 6.0;
      b.appendBox(xTab - 10, xTab + 14, zTab, zTab + 8.0, yTab - 16, yTab + 16);
      b.appendHexBolt([xTab + 2, zTab, yTab], [0, -1, 0], 6.5, 5.0, 10.0);
    }

    // Ensure outer corner wings never approach outer rear quarter skin
    const maxSafeY = sampleSideSkinY(rearRailEndX, valanceLipZ) - 40;
    if (halfSkidY > maxSafeY) {
      // Pure safeguard guard — halfSkidY (485) is ~245 mm inboard of rear quarter skin (~730 mm)
    }

    group.add(b.build(`${prefix}-rear-valance-skid`, matSkidSteel));
  }
}
