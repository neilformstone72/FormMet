import * as THREE from 'three';

export interface EscortFrontRallyReinforcementsParams {
  variant: 'mk2' | 'mk1';
  group: THREE.Group;
  toScene: (x: number, z: number, y: number) => THREE.Vector3;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  frontAxleX: number;
  yStrutAbs: number;
  zPanFloor: number;
  strutHoleR: number;
  strutStudPcdR: number;
  floorOuterY: number;
  radFlangeX: number;
  radTopZ: number;
  radBotZ: number;
}

const cl01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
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
  appendTube: (
    pA: [number, number, number],
    pB: [number, number, number],
    radius: number,
    radialSegs?: number,
    capEnds?: boolean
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
      const b = base + i + 1;
      const c = base + stride + i;
      const d = base + stride + i + 1;
      idx.push(a, c, d, a, d, b);
    }
    if (capEnds) {
      const cAIdx = pos.length / 3;
      const ptA = toScene(vA.x, vA.y, vA.z);
      pos.push(ptA.x, ptA.y, ptA.z);
      const cBIdx = pos.length / 3;
      const ptB = toScene(vB.x, vB.y, vB.z);
      pos.push(ptB.x, ptB.y, ptB.z);
      for (let i = 0; i < radialSegs; i++) {
        idx.push(cAIdx, base + i + 1, base + i);
        idx.push(cBIdx, base + stride + i, base + stride + i + 1);
      }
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

  return { pos, idx, appendGrid, appendBox, appendTube, build };
}

/**
 * Builds Phase 1 Front-End Rally Preparation Reinforcements strictly from the
 * Ford Escort Rally Preparation Manual (Boreham / Charles Reynolds & Mick Jones):
 *
 *   1. Type 49 / Heavy-Duty Front End Strut Reinforcement Kit (§1.1 pp. 3–4):
 *      - Upper Suspension Reinforcement Plate (1421044 RH / 1421045 LH)
 *      - Front Apron / Flitch Reinforcement Angle (1421040 RH / 1421041 LH)
 *      - Twin Front Unit Stay Box Channels (1421038 RH / 1421039 LH, 2 off/side)
 *   2. Bulkhead-to-Chassis-Rail Gusset Plates (§1.1 p. 6 exact 16 swg dimensioned blueprint):
 *      - 144.8 mm (5.70") base × 129.5 mm (5.10") height × 43.2 mm (1.70") taper flange
 *   3. Works Tubular Strut Brace (§1.7 pp. 13–14, Finis 905 0562):
 *      - Ø25.4 mm (1" OD) seamless steel bar forward of strut centreline + 3-bolt strut saddles
 *   4. Strengthened Radiator Mounting Saddle & Top Fillets (§1.8 p. 14):
 *      - Lower 'U'-section cradle with rubber pad, twin top corner fillets & welded 5/16" UNC nuts
 *   5. Double-Width ARB Chassis-Rail Reinforcement Plates & Crush Tubes (§4.9–4.11 pp. 31–32, 905 1304):
 *      - Welded foot-spreader plates & 1/2" vertical bolt-clearance crush sleeves on front rails
 *   6. Front Chassis Rail Leading-Edge Underbody Skids (§10.3 p. 96, Boreham / Safety Devices 16 swg):
 *      - Swept 16 swg sheet-steel ramp skids from inner chassis rail edge to bottom sill edge,
 *        flush with front edge of doors (x = 760..1,030 mm)
 */
export function buildEscortFrontRallyReinforcements(
  params: EscortFrontRallyReinforcementsParams
): void {
  const {
    variant,
    group,
    toScene,
    trackGeo,
    trackMat,
    frontAxleX,
    yStrutAbs,
    zPanFloor,
    strutHoleR,
    strutStudPcdR,
    floorOuterY,
    radFlangeX,
    radTopZ,
    radBotZ,
  } = params;

  const prefix = variant === 'mk2' ? 'escort-mk2' : 'escort-mk1';

  const makeReinforceSteelMat = (hex: number, roughness = 0.38, metalness = 0.66) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness,
        metalness,
        side: THREE.DoubleSide,
      })
    );

  // Subtle warm gunmetal/welded-plate steel tone so Boreham reinforcements read clearly
  // against the standard pressed shell panels in bare-shell / X-ray views
  const hdSteelMat = makeReinforceSteelMat(0x6d7785, 0.38, 0.68);
  const braceSteelMat = makeReinforceSteelMat(0x525b66, 0.32, 0.76);
  const skidSteelMat = makeReinforceSteelMat(0x687280, 0.44, 0.64);
  const rubberMat = makeReinforceSteelMat(0x22252a, 0.85, 0.08);

  // Helper: exact front chassis leg bottom Z profile matching escortMk2/Mk1SolidRenderer3d.ts
  const sampleFrontRailBotZ = (x: number): number => {
    if (x <= 920) return 0;
    if (x <= 1120) return lerp(0, 42.3, sm(920, 1120, x));
    if (x <= 1650) return 42.3;
    const xNose = variant === 'mk2' ? 1924 : 2044;
    return lerp(42.3, 88.0, sm(1650, xNose, x));
  };

  // ---------------------------------------------------------------------------
  // 1. TYPE 49 / HEAVY-DUTY FRONT END STRUT REINFORCEMENT KIT (§1.1 pp. 3–4)
  //    Finis: 1421044/45 (Upper Plate), 1421040/41 (Apron Angle), 1421038/39 (Twin Unit Stays)
  // ---------------------------------------------------------------------------
  for (const sign of [1, -1] as const) {
    const mb = createMeshBuilder(toScene, trackGeo);
    const sideLabel = sign === 1 ? 'left' : 'right';

    // 1A. Upper Suspension Reinforcement Plate (1421044 RH / 1421045 LH)
    // Heavy 2.5 mm doubler plate welded atop the inner-wing strut tower plateau,
    // pierced for the exact strut bore & 3 mounting stud holes
    const plateZBot = zPanFloor + 12.6;
    const plateZTop = plateZBot + 3.0;
    const plateRx = 104;
    const plateRy = 94;
    const studAngles = [Math.PI / 6, (5 * Math.PI) / 6, (3 * Math.PI) / 2];

    const isStrutPlateHole = (x: number, absY: number): boolean => {
      const dx = x - frontAxleX;
      const dy = absY - yStrutAbs;
      // Outer elliptical silhouette of the Type 49 doubler ring
      if ((dx * dx) / (plateRx * plateRx) + (dy * dy) / (plateRy * plateRy) > 1.0) return true;
      // Central strut aperture
      if (Math.hypot(dx, dy) < strutHoleR + 1.5) return true;
      // 3 MacPherson strut-top mounting stud holes
      for (const ang of studAngles) {
        const sx = frontAxleX + Math.cos(ang) * strutStudPcdR;
        const sy = yStrutAbs + Math.sin(ang) * strutStudPcdR;
        if (Math.hypot(x - sx, absY - sy) < 6.0) return true;
      }
      return false;
    };

    // Top & underside faces of Upper Suspension Reinforcement Plate
    for (const pz of [plateZBot, plateZTop]) {
      mb.appendGrid(
        28,
        24,
        (u, v) => {
          const x = lerp(frontAxleX - plateRx, frontAxleX + plateRx, u);
          const absY = lerp(yStrutAbs - plateRy, yStrutAbs + plateRy, v);
          return [x, pz, sign * absY];
        },
        (uM, vM) => {
          const xM = lerp(frontAxleX - plateRx, frontAxleX + plateRx, uM);
          const yM = lerp(yStrutAbs - plateRy, yStrutAbs + plateRy, vM);
          return isStrutPlateHole(xM, yM);
        }
      );
    }

    // Perimeter outer lip wrapping down around the Type 49 top reinforcement plate
    mb.appendGrid(40, 2, (u, v) => {
      const ang = u * Math.PI * 2;
      const x = frontAxleX + Math.cos(ang) * plateRx;
      const absY = yStrutAbs + Math.sin(ang) * plateRy;
      const z = lerp(plateZBot - 6, plateZTop, v);
      return [x, z, sign * absY];
    });

    // 1B. Twin Front Unit Stay Reinforcements (1421038 RH / 1421039 LH — 2 off per side)
    // Fore & aft boxed vertical channel legs straddling the strut tower on the wheelarch
    // face of the inner-wing flitch (Manual p. 4 drawing items 4, 5, A)
    const stayTopZ = zPanFloor - 4;
    const stayBotZ = 158;
    const staySpecs: Array<[number, number]> = [
      [frontAxleX - 118, frontAxleX - 78], // Rear stay leg
      [frontAxleX + 78, frontAxleX + 118], // Front stay leg
    ];
    for (const [sx0, sx1] of staySpecs) {
      // Hat-section vertical channel hugging flitch slope from chassis rail up to underwing pan
      const evalFlitchY = (v: number) => 358 + 58 * Math.pow(v, 1.2);
      const hatDepth = 20;

      // Outer vertical web of stay channel
      mb.appendGrid(6, 18, (u, v) => {
        const x = lerp(sx0 + 6, sx1 - 6, u);
        const z = lerp(stayBotZ, stayTopZ, v);
        const absY = evalFlitchY(v) + hatDepth;
        return [x, z, sign * absY];
      });

      // Fore & aft cheek walls of stay channel
      for (const cx of [sx0 + 6, sx1 - 6]) {
        mb.appendGrid(4, 18, (u, v) => {
          const z = lerp(stayBotZ, stayTopZ, v);
          const absY = evalFlitchY(v) + hatDepth * u;
          return [cx, z, sign * absY];
        });
      }

      // Fore & aft tack-weld mounting flanges seated flush on inner-wing flitch
      for (const [fx0, fx1] of [
        [sx0 - 10, sx0 + 6],
        [sx1 - 6, sx1 + 10],
      ]) {
        mb.appendGrid(3, 18, (u, v) => {
          const x = lerp(fx0, fx1, u);
          const z = lerp(stayBotZ, stayTopZ, v);
          const absY = evalFlitchY(v) + 2;
          return [x, z, sign * absY];
        });
      }

      // Bottom foot tab welded directly onto top of Front Chassis Leg (z = 156..160)
      mb.appendBox(sx0 - 8, sx1 + 8, 155, 162, sign * 352, sign * (358 + hatDepth + 4));
    }

    // 1C. Front Apron / Flitch Reinforcement Angle (1421040 RH / 1421041 LH)
    // Heavy L-angle gusset welded along upper outer apron-to-wing-rail corner
    const angleX0 = frontAxleX - 155;
    const angleX1 = frontAxleX + 155;
    const angleZTop = zPanFloor + 10;
    const angleZBot = zPanFloor - 48;
    const angleYOut = Math.min(660, yStrutAbs + 114);
    const angleYIn = angleYOut - 34;

    // Vertical leg of apron reinforcement angle
    mb.appendGrid(22, 6, (u, v) => {
      const x = lerp(angleX0, angleX1, u);
      const z = lerp(angleZBot, angleZTop, v);
      return [x, z, sign * angleYOut];
    });
    // Horizontal top return leg tying into strut-top apron deck
    mb.appendGrid(22, 5, (u, v) => {
      const x = lerp(angleX0, angleX1, u);
      const absY = lerp(angleYIn, angleYOut, v);
      return [x, angleZTop, sign * absY];
    });

    group.add(mb.build(`${prefix}-hd-strut-reinforcement-${sideLabel}`, hdSteelMat));
  }

  // ---------------------------------------------------------------------------
  // 2. BULKHEAD-TO-CHASSIS-RAIL GUSSET PLATES (§1.1 p. 6 — EXACT 16 SWG BLUEPRINT!)
  //    Exact factory dimensions from Boreham drawing:
  //      Base = 144.8 mm (5.70"), Height = 129.5 mm (5.10"), Top peak offset = 59.4 mm (2.34"),
  //      Flange width = 43.2 mm (1.70") tapering to 36.0 mm (1.42"), bottom weld lip = 9.7 mm (0.38")
  // ---------------------------------------------------------------------------
  for (const sign of [1, -1] as const) {
    const mb = createMeshBuilder(toScene, trackGeo);
    const sideLabel = sign === 1 ? 'left' : 'right';

    // Anchored directly across the exact weak junction where the front chassis leg meets the
    // lower firewall/bulkhead & inner wing toeboard (Manual p. 6 isometric fixing diagram)
    const xBulkheadRear = 980.0;
    const baseLen = 144.8; // 5.70"
    const peakOffset = 59.4; // 2.34" forward of bulkhead corner
    const heightMm = 129.5; // 5.10"
    const flangeTopW = 43.2; // 1.70"
    const flangeBotW = 36.0; // 1.42"
    const yRailOut = 357.5; // mates directly onto outboard face of front chassis leg (355.7)

    // Evaluate the chassis-rail top slope across x = 980..1,124.8 mm
    const evalRailTopZ = (x: number): number => lerp(74, 154, sm(980, 1118, x));

    // Main triangular/trapezoidal vertical gusset web (side elevation per p. 6 blueprint)
    // Parameterized u in [0,1] from rear corner (x=980) to front toe (x=1124.8),
    // v in [0,1] from chassis-rail base up to peak contour
    const evalGussetTopZ = (u: number): number => {
      const x = xBulkheadRear + baseLen * u;
      const zBase = evalRailTopZ(x);
      const uPeak = peakOffset / baseLen; // 0.410
      const peakZ = evalRailTopZ(xBulkheadRear + peakOffset) + heightMm;
      if (u <= uPeak) {
        // Rear edge rises steeply up bulkhead toeboard face
        return lerp(zBase + 18, peakZ, u / uPeak);
      }
      // Forward diagonal edge slopes smoothly down to chassis rail top
      return lerp(peakZ, zBase + 14, (u - uPeak) / (1 - uPeak));
    };

    // Outboard face of gusset web (offset 2.2 mm for 16 swg thickness visibility)
    mb.appendGrid(18, 12, (u, v) => {
      const x = xBulkheadRear + baseLen * u;
      const zLo = evalRailTopZ(x) - 10;
      const zHi = evalGussetTopZ(u);
      const z = lerp(zLo, zHi, v);
      // Slight tapered body matching p. 6 side-section view (43.2 mm top -> 36.0 mm bottom)
      const flangeW = lerp(flangeBotW, flangeTopW, v);
      return [x, z, sign * (yRailOut + flangeW)];
    });

    // Inboard weld-contact web hugging the front chassis leg & bulkhead flitch
    mb.appendGrid(18, 12, (u, v) => {
      const x = xBulkheadRear + baseLen * u;
      const zLo = evalRailTopZ(x) - 10;
      const zHi = evalGussetTopZ(u);
      const z = lerp(zLo, zHi, v);
      return [x, z, sign * yRailOut];
    });

    // Sloped top perimeter return flange (43.2 mm wide across peak & angled slopes)
    mb.appendGrid(18, 4, (u, v) => {
      const x = xBulkheadRear + baseLen * u;
      const zHi = evalGussetTopZ(u);
      const absY = lerp(yRailOut, yRailOut + flangeTopW, v);
      return [x, zHi, sign * absY];
    });

    // Bottom horizontal tack-weld return tab (9.7 mm / 0.38" lip seated on chassis rail)
    mb.appendGrid(18, 3, (u, v) => {
      const x = xBulkheadRear + baseLen * u;
      const zLo = evalRailTopZ(x) - 10;
      const absY = lerp(yRailOut, yRailOut + flangeBotW, v);
      return [x, zLo, sign * absY];
    });

    group.add(mb.build(`${prefix}-bulkhead-chassis-gusset-${sideLabel}`, hdSteelMat));
  }

  // ---------------------------------------------------------------------------
  // 3. WORKS TUBULAR STRUT BRACE (§1.7 pp. 13–14 — Finis Code 905 0562)
  //    1" OD (Ø25.4 mm) seamless cold-drawn steel tube mounted forward of strut centreline
  //    with 3-bolt curved strut-tower clamping plates & Boreham under-slung risers
  // ---------------------------------------------------------------------------
  {
    const mb = createMeshBuilder(toScene, trackGeo);
    const barX = frontAxleX + 68; // forward of strut mount per Boreham p. 14 photo
    const barZ = variant === 'mk2' ? 594 : 610; // clears all BDA/Pinto/YB cam covers (<=546) & bonnets (>=654)
    const barR = 12.7; // exact 1.00" OD tube (25.4 mm)
    const plateZ = zPanFloor + 15.8;
    const endY = yStrutAbs - 44;

    // Main horizontal 1" OD seamless steel cross-tube
    mb.appendTube([barX, barZ, -endY], [barX, barZ, endY], barR, 18, true);

    // LH & RH curved strut-top mounting brackets, under-slung riser stubs & clevis clamps
    for (const sign of [1, -1] as const) {
      // Under-slung Boreham riser sleeve & welded clevis collar (Manual p. 13 Mk2 clearance tweak)
      mb.appendTube(
        [barX, plateZ + 4, sign * endY],
        [barX, barZ, sign * endY],
        11.0,
        14,
        true
      );

      // Twin rigid clevis ears clamping the crossbar end (no rubber bushes per p. 13!)
      mb.appendBox(barX - 18, barX + 18, plateZ + 4, barZ + 14, sign * (endY - 12), sign * (endY - 6));
      mb.appendBox(barX - 18, barX + 18, plateZ + 4, barZ + 14, sign * (endY + 6), sign * (endY + 12));
      // Horizontal 3/8" clamp bolt through clevis ears
      mb.appendTube(
        [barX, barZ, sign * (endY - 18)],
        [barX, barZ, sign * (endY + 18)],
        5.0,
        10,
        true
      );

      // Swept heavy-gauge (4 mm) mounting foot plate tying bar clevis back to the
      // two side strut-top studs + extra 5/16" UNF bolt into inner wing (Manual p. 13 sketch)
      mb.appendBox(
        frontAxleX - 36,
        barX + 18,
        plateZ,
        plateZ + 4.5,
        sign * (yStrutAbs - 82),
        sign * (yStrutAbs - 26)
      );
      // Forward bridge arm wrapping around strut mount to pick up front stud
      mb.appendBox(
        frontAxleX + 24,
        barX + 18,
        plateZ,
        plateZ + 4.5,
        sign * (yStrutAbs - 42),
        sign * (yStrutAbs + 44)
      );
      // Extra 5/16" UNF inner-wing side flange tab dropping down inner edge of strut tower
      mb.appendBox(
        barX - 24,
        barX + 24,
        plateZ - 32,
        plateZ + 4,
        sign * (yStrutAbs - 84),
        sign * (yStrutAbs - 78)
      );
    }

    group.add(mb.build(`${prefix}-works-strut-brace`, braceSteelMat));
  }

  // ---------------------------------------------------------------------------
  // 4. STRENGTHENED RADIATOR MOUNTING SADDLE & TOP FILLETS (§1.8 p. 14)
  //    Lower 'U'-section cradle with rubber cushion pad, twin top corner gusset fillets
  //    & 4 welded 5/16" UNC backing nuts replacing self-tappers
  // ---------------------------------------------------------------------------
  {
    const mb = createMeshBuilder(toScene, trackGeo);
    const saddleYHalf = 274;
    const saddleXFront = radFlangeX + 4;
    const saddleXRear = radFlangeX - 36;
    const saddleZFloor = radBotZ - 8;
    const saddleZLip = radBotZ + 10;

    // 4A. Lower 'U'-Section Radiator Support Saddle (Manual p. 14 lower-left sketch)
    // Bottom horizontal web
    mb.appendBox(saddleXRear, saddleXFront, saddleZFloor - 3, saddleZFloor, -saddleYHalf, saddleYHalf);
    // Front & rear upturned 'U' lips retaining the radiator bottom tank
    mb.appendBox(saddleXFront - 3, saddleXFront, saddleZFloor, saddleZLip, -saddleYHalf, saddleYHalf);
    mb.appendBox(saddleXRear, saddleXRear + 3, saddleZFloor, saddleZLip, -saddleYHalf, saddleYHalf);
    // End gusset tabs tying saddle into lower front panel side cheeks
    for (const sign of [1, -1] as const) {
      mb.appendBox(
        saddleXRear - 2,
        saddleXFront + 2,
        saddleZFloor - 4,
        saddleZLip + 18,
        sign * saddleYHalf,
        sign * (saddleYHalf + 18)
      );
    }

    // 4B. Twin Triangular Top Radiator Support Fillets (Manual p. 14 lower-right sketch)
    // Brazed/welded into LH & RH upper corners of the radiator opening beneath slam panel
    for (const sign of [1, -1] as const) {
      const fyIn = 248;
      const fyOut = 295;
      const fzBot = radTopZ - 46;
      const fzTop = radTopZ - 2;

      // Triangular fillet plate across upper corner
      mb.appendGrid(6, 6, (u, v) => {
        const absY = lerp(fyIn, fyOut, u);
        const zLo = lerp(fzTop - 4, fzBot, u);
        const z = lerp(zLo, fzTop, v);
        return [radFlangeX - 4, z, sign * absY];
      });
      // Aft triangulation rib flange returning rearward from flange face
      mb.appendGrid(6, 6, (u, v) => {
        const z = lerp(fzBot, fzTop, u);
        const xBack = lerp(radFlangeX - 4, radFlangeX - 36, u);
        const x = lerp(radFlangeX - 4, xBack, v);
        return [x, z, sign * (fyOut - 2)];
      });

      // 4 welded 5/16" UNC captive hex backing nuts on back of radiator flange (z = 234, 256, 488, 512)
      for (const nz of [234, 256, Math.min(radTopZ - 58, 488), Math.min(radTopZ - 34, 512)]) {
        mb.appendBox(radFlangeX - 11, radFlangeX - 3, nz - 7, nz + 7, sign * 274, sign * 288);
      }
    }

    group.add(mb.build(`${prefix}-radiator-mount-reinforcement`, hdSteelMat));

    // Soft rubber insert strip seated inside the lower 'U' radiator saddle (per p. 14 caption)
    const mbRub = createMeshBuilder(toScene, trackGeo);
    mbRub.appendBox(
      saddleXRear + 4,
      saddleXFront - 4,
      saddleZFloor,
      saddleZFloor + 6,
      -(saddleYHalf - 8),
      saddleYHalf - 8
    );
    group.add(mbRub.build(`${prefix}-radiator-saddle-rubber`, rubberMat));
  }

  // ---------------------------------------------------------------------------
  // 5. DOUBLE-WIDTH ARB CHASSIS-RAIL REINFORCEMENT PLATES & CRUSH TUBES
  //    (§4.9–4.11 pp. 31–32 — Finis Code 905 1304, mated cleanly above hardware ARB block)
  // ---------------------------------------------------------------------------
  for (const sign of [1, -1] as const) {
    const mb = createMeshBuilder(toScene, trackGeo);
    const sideLabel = sign === 1 ? 'left' : 'right';

    const arbX = frontAxleX + 345; // exact 1,745 mm double-width ARB mounting datum
    const px0 = arbX - 52;
    const px1 = arbX + 52;
    const zBot = sampleFrontRailBotZ(arbX);
    const zTopRail = 152;
    const yIn = 305.0;
    const yOut = 358.5;

    // Bottom welded 3 mm double-width foot spreader plate hugging underside of front chassis rail
    mb.appendGrid(10, 4, (u, v) => {
      const x = lerp(px0, px1, u);
      const z = sampleFrontRailBotZ(x) - 3.0;
      const absY = lerp(yIn - 10, yOut + 10, v);
      return [x, z, sign * absY];
    });

    // Inboard & outboard upturned side gusset cheeks wrapping up the vertical rail walls
    for (const cy of [yIn - 2, yOut + 2]) {
      mb.appendGrid(10, 4, (u, v) => {
        const x = lerp(px0, px1, u);
        const zLo = sampleFrontRailBotZ(x) - 3.0;
        const z = lerp(zLo, zLo + 34, v);
        return [x, z, sign * cy];
      });
    }

    // Twin 1/2" (Ø12.7 mm) vertical bolt-clearance crush-tube sleeves drilled through chassis rail
    // (Manual p. 32: "drill out two 1/2" holes on each rail to allow the bolts to screw fully home")
    for (const bx of [arbX - 28, arbX + 28]) {
      mb.appendTube([bx, zBot - 3, sign * 332], [bx, zTopRail + 2, sign * 332], 7.5, 12, false);
    }

    group.add(mb.build(`${prefix}-arb-chassis-reinforcement-${sideLabel}`, hdSteelMat));
  }

  // ---------------------------------------------------------------------------
  // 6. FRONT CHASSIS RAIL LEADING-EDGE UNDERBODY SKIDS (§10.3 p. 96)
  //    Boreham / Safety Devices 16 swg contoured sheet-steel skid plates welded from
  //    inner edge of chassis rail to outer bottom sill edge, flush with front edge of doors
  // ---------------------------------------------------------------------------
  for (const sign of [1, -1] as const) {
    const mb = createMeshBuilder(toScene, trackGeo);
    const sideLabel = sign === 1 ? 'left' : 'right';

    const skidXRear = 760; // meets flat floor/centre-chassis-rail transition cleanly
    const skidXFront = 1028; // sweeps up the front rail knee flush with front edge of doors (x=966)
    const skidYIn = 304; // inner edge of front chassis rail (307.7 mm)
    const skidYOut = floorOuterY - 4; // outer edge of bottom sill seam

    const evalSkidZ = (x: number, absY: number): number => {
      // Follows lowest chassis rail underside (z = -3 mm at x=760..910) then ramps smoothly up
      // toeboard knee (z = +26 mm at x=1,028), gently tucking upward toward outer sill seam
      const rampUp = 29 * Math.pow(sm(890, skidXFront, x), 1.3);
      const sillTuck = 15 * sm(skidYOut - 120, skidYOut, absY);
      return -3.0 + rampUp + sillTuck;
    };

    // Main swept 16 swg skid ramp surface (with twin subtle stamped wear-runner flutes)
    mb.appendGrid(20, 16, (u, v) => {
      const x = lerp(skidXRear, skidXFront, u);
      const absY = lerp(skidYIn, skidYOut, v);
      const zBase = evalSkidZ(x, absY);
      // Two longitudinal wear-runner flutes at v = 0.28 and v = 0.68
      const f1 = Math.exp(-Math.pow((v - 0.28) / 0.05, 2));
      const f2 = Math.exp(-Math.pow((v - 0.68) / 0.05, 2));
      const fluteDrop = (f1 + f2) * 3.5 * Math.sin(Math.PI * u);
      return [x, zBase - fluteDrop, sign * absY];
    });

    // Upper face offset +3 mm for crisp solid-plate CAD export thickness
    mb.appendGrid(20, 16, (u, v) => {
      const x = lerp(skidXRear, skidXFront, u);
      const absY = lerp(skidYIn, skidYOut, v);
      const zBase = evalSkidZ(x, absY);
      return [x, zBase + 3.0, sign * absY];
    });

    // Inboard vertical weld flange turning up inner wall of front chassis leg
    mb.appendGrid(18, 4, (u, v) => {
      const x = lerp(skidXRear, skidXFront, u);
      const zLo = evalSkidZ(x, skidYIn);
      const z = lerp(zLo, zLo + 28, v);
      return [x, z, sign * skidYIn];
    });

    // Outboard vertical weld flange turning up lower sill pinch seam
    mb.appendGrid(18, 4, (u, v) => {
      const x = lerp(skidXRear, skidXFront, u);
      const zLo = evalSkidZ(x, skidYOut);
      const z = lerp(zLo, zLo + 22, v);
      return [x, z, sign * skidYOut];
    });

    // Leading front closing lip welded flush to lower toeboard / inner-wing knee
    mb.appendGrid(14, 3, (u, v) => {
      const absY = lerp(skidYIn, skidYOut, u);
      const zLo = evalSkidZ(skidXFront, absY);
      const z = lerp(zLo, zLo + 20, v);
      return [skidXFront, z, sign * absY];
    });

    group.add(mb.build(`${prefix}-front-chassis-skid-${sideLabel}`, skidSteelMat));
  }
}
