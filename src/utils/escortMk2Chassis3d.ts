import * as THREE from 'three';
import {
  ESCORT_MK2_GR4_MSUK_279,
  ESCORT_MK2_SECTION_44_9,
  getEscortMk2DatumCoordinates,
  getEscortMk2StrutTowerGeometry,
} from '../data/escortMk2ChassisData';

export interface EscortMk2ChassisBuildResult {
  group: THREE.Group;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
}

/**
 * Builds the factory-accurate Ford Escort Mk2 chassis rails, crossmember,
 * tunnel/gearbox bracket zone (a, b, c), rear spring hangers, Section A-A front
 * strut towers, and Datum O—O / X—X reference lines directly from
 * Ford Workshop Manual Section 44-9 (Nov 1974) + Magnum Panels Vol. 1.
 *
 * Coordinate convention matches `escortMk2SolidRenderer3d.ts` & `cageTemplates.ts`:
 *   +X forward  (Section A-A strut CL = frontAxleX = +1,400 mm, rearAxleX = -1,000 mm)
 *   +Y up       (vehicle floor underside = 0 mm; Horizontal Datum O—O = +53.35 mm;
 *                Datum X—X = +110.50 mm; Section A-A strut top = +565.80 mm)
 *   -Z left / +Z right (engineering +Y left maps to -Z in Three.js)
 */
export function buildEscortMk2ChassisDatum3d(
  unitScale = 1,
  frontAxleX = 1400 * unitScale
): EscortMk2ChassisBuildResult {
  const s = ESCORT_MK2_SECTION_44_9;
  const strutGeo = getEscortMk2StrutTowerGeometry();
  const frontAxleXMm = unitScale > 0 ? frontAxleX / unitScale : 1400;
  const d = getEscortMk2DatumCoordinates(frontAxleXMm);

  const group = new THREE.Group();
  group.name = 'escort-mk2-chassis-datum-44-9';
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const tagDatum = (obj: THREE.Object3D, partName: string) => {
    obj.name = partName;
    obj.userData.isChassisDatum = true;
    return obj;
  };

  // Engineering (+X fwd, +Y left, +Z up from floor underside) -> Three.js (+X, +Y, -Z)
  const pt = (xMm: number, zUpMm: number, yLeftMm: number) =>
    new THREE.Vector3(xMm * unitScale, zUpMm * unitScale, -yLeftMm * unitScale);

  // High-contrast industrial chassis materials (stay solid inside X-Ray shell view)
  const matRailSteel = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      metalness: 0.42,
      roughness: 0.38,
      emissive: 0x075985,
      emissiveIntensity: 0.16,
    })
  );
  const matCrossmember = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.55,
      roughness: 0.36,
    })
  );
  const matStrutTower = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      metalness: 0.45,
      roughness: 0.32,
      emissive: 0x0e7490,
      emissiveIntensity: 0.18,
    })
  );
  const matDatumPin = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.25,
      roughness: 0.35,
      emissive: 0x92400e,
      emissiveIntensity: 0.28,
    })
  );
  const matAxisLine = trackMat(
    new THREE.LineBasicMaterial({ color: 0xf59e0b })
  );
  const matDatumLineO = trackMat(
    new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.65 })
  );

  // Rail cross-section dimensions (mm)
  const railW = 48; // box width (~39 mm bolt-CL-to-inner-edge = 19.5 mm x 2 plus outer flange)
  const railH = 56;
  const railHalfH = railH * 0.5;

  // Helper to sweep a rectangular box-section rail along exact 3D stations
  const buildBoxRail = (
    pts: THREE.Vector3[],
    widthMm: number,
    heightMm: number,
    mat: THREE.Material,
    name: string
  ) => {
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.2);
    const segs = Math.max(28, pts.length * 8);
    const shape = new THREE.Shape();
    const hw = widthMm * 0.5 * unitScale;
    const hh = heightMm * 0.5 * unitScale;
    shape.moveTo(-hw, -hh);
    shape.lineTo(hw, -hh);
    shape.lineTo(hw, hh);
    shape.lineTo(-hw, hh);
    shape.closePath();

    const geo = trackGeo(
      new THREE.ExtrudeGeometry(shape, {
        steps: segs,
        extrudePath: curve,
        bevelEnabled: false,
      })
    );
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    group.add(tagDatum(mesh, name));
  };

  // 1. Left (+Y -> -Z) & Right (-Y -> +Z) Longitudinal Chassis Rails
  //    Magnum 25-19-81-3/4 (Front), 25-19-81-1R/2R (Centre), 25-16-81-5/6 (Rear)
  //    Front rail inner face = ±307.7 mm (615.4 mm), bolt CL = ±327.2 mm (654.4 mm).
  //    Rail centreline at ±331.7 mm places inner face at 331.7 - 24 = 307.7 mm exact!
  //    Verified from Ford Sec 44-9 (MK2-Dim1/Dim3): rails extend +195 mm ahead of the
  //    339.0 mm front alignment hole to the slotted lower front crossmember (+1,934 mm)
  //    and +115 mm behind the 664.2 mm rear shackle hole to the rear valance (-1,779.2 mm).
  const yFrontRailCenterMm = d.yFrontInnerRailHalfMm + railW * 0.5; // 331.7 mm
  const xFrontPanelMm = d.xFrontRefMm + 195; // +1,934.0 mm (534.0 mm ahead of front axle CL)
  const xRearPanelMm = d.xRearRailEndMm - 115; // -1,779.2 mm (779.2 mm behind rear axle CL)

  for (const sign of [1, -1] as const) {
    const side = sign === 1 ? 'left' : 'right';
    const railPts = [
      // Front rail nose stub joining slotted lower front crossmember (MK2-Dim1: +195 mm ahead of 339 hole)
      pt(xFrontPanelMm, d.zDatumXFromFloorMm - 4, sign * yFrontRailCenterMm),
      // Front nose datum alignment hole (exact 339.0 mm ahead of strut CL, on Datum X—X: z = +110.50 mm)
      pt(d.xFrontRefMm, d.zDatumXFromFloorMm, sign * yFrontRailCenterMm),
      // Front crossmember Datum O—O (underside on +53.35 mm -> centreline at +53.35 + 28 = +81.35 mm)
      pt(d.xCrossmemberDatumOMm, d.zDatumOFromFloorMm + railHalfH, sign * yFrontRailCenterMm),
      // Firewall toe-board knee just aft of strut bay
      pt(d.xStrutTopMm - 360, d.zDatumOFromFloorMm + railHalfH - 4, sign * yFrontRailCenterMm),
      // Front floor kick at Bracket (a) (x = +792.8 mm, underside drops to floor z = 0 -> CL = +28 mm)
      pt(d.xBracketAMm, railHalfH, sign * yFrontRailCenterMm),
      // Centre rail outward kick at Bracket (b) (x = +685.8 mm)
      pt(d.xBracketBMm, railHalfH, sign * (yFrontRailCenterMm + 36)),
      // Floor sill-inboard run fanning out cleanly to rear spring hanger width (±514.8 mm)
      pt(d.xBracketBMm - 260, railHalfH, sign * d.yRearSpringHangerHalfMm),
      pt(d.xRearSpringHangerMm + 160, railHalfH, sign * d.yRearSpringHangerHalfMm),
      // Rear spring front hanger zone (x = -509.25 mm, bracket hangs to z = -41.35 mm below floor)
      pt(d.xRearSpringHangerMm, railHalfH + 14, sign * d.yRearSpringHangerHalfMm),
      // Rear wheel-arch kick-up over rear axle (x = -1,000 mm, arches smoothly above live axle)
      pt(d.xRearAxleMm + 120, 265, sign * (d.yRearRailEndHalfMm + 28)),
      pt(d.xRearAxleMm - 110, 268, sign * d.yRearRailEndHalfMm),
      // Taper down along boot floor through rear shackle eye (x = -1,664.20 mm, z = +154.85 mm)
      pt(d.xRearRailEndMm + 240, d.zRearRailEndFromFloorMm + 48, sign * d.yRearRailEndHalfMm),
      pt(d.xRearRailEndMm, d.zRearRailEndFromFloorMm, sign * d.yRearRailEndHalfMm),
      // Rear rail tail stub meeting rear panel/valance (Mk2-Dim3: +115 mm aft of shackle eye)
      pt(xRearPanelMm, d.zRearRailEndFromFloorMm + 10, sign * d.yRearRailEndHalfMm),
    ];
    buildBoxRail(railPts, railW, railH, matRailSteel, `chassis-rail-${side}`);

    // Rear leaf-spring front hanger bracket (Magnum 25-19-81-20)
    // Bracket eye centre sits strictly at x = -509.25 mm, z = -41.35 mm (-94.7 mm below Datum O)
    const hanger = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(74 * unitScale, 76 * unitScale, 58 * unitScale)),
      matCrossmember
    );
    hanger.position.copy(
      pt(d.xRearSpringHangerMm, d.zRearSpringHangerFromFloorMm + 16, sign * d.yRearSpringHangerHalfMm)
    );
    group.add(tagDatum(hanger, `rear-spring-hanger-${side}`));

    // Orange datum pin at Rear Spring Hanger eye (exact 1,029.6 ± 2.5 mm span)
    const pinHanger = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(11 * unitScale, 11 * unitScale, 92 * unitScale, 14)),
      matDatumPin
    );
    pinHanger.position.copy(
      pt(d.xRearSpringHangerMm, d.zRearSpringHangerFromFloorMm, sign * d.yRearSpringHangerHalfMm)
    );
    group.add(tagDatum(pinHanger, `datum-pin-hanger-${side}`));

    // Orange datum pin at Front Reference (exact 654.4 ± 2.0 mm bolt CL, z = +110.50 mm on X—X)
    const pinFront = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(10 * unitScale, 10 * unitScale, 76 * unitScale, 14)),
      matDatumPin
    );
    pinFront.position.copy(
      pt(d.xFrontRefMm, d.zDatumXFromFloorMm, sign * d.yFrontBoltCenterHalfMm)
    );
    group.add(tagDatum(pinFront, `datum-pin-front-${side}`));

    // Orange datum pin at Rear Rail End shackle (exact 862.0 ± 2.5 mm span, z = +154.85 mm)
    const pinRearEnd = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(9 * unitScale, 9 * unitScale, 68 * unitScale, 14)),
      matDatumPin
    );
    pinRearEnd.position.copy(
      pt(d.xRearRailEndMm, d.zRearRailEndFromFloorMm, sign * d.yRearRailEndHalfMm)
    );
    group.add(tagDatum(pinRearEnd, `datum-pin-rear-end-${side}`));
  }

  // 2. Front Crossmember (Magnum 25-19-23-1) at Crossmember Datum O (x = frontAxleX + 8.8 mm)
  const frontXmem = new THREE.Mesh(
    trackGeo(
      new THREE.BoxGeometry(
        92 * unitScale,
        54 * unitScale,
        (s.frontOuterRailWidthMm + 52) * unitScale
      )
    ),
    matCrossmember
  );
  frontXmem.position.copy(
    pt(d.xCrossmemberDatumOMm, d.zDatumOFromFloorMm + 27, 0)
  );
  group.add(tagDatum(frontXmem, 'front-crossmember'));

  // 3. Gearbox Tunnel Mounting Brackets (Section 44-9 items a, b, c)
  //    Exact verified spans: (a) at +792.8 mm (190.4 mm wide, 95.15 mm below X -> z = +15.35 mm)
  //                          (b) at +685.8 mm (341.0 mm wide, 110.15 mm below X -> z = +0.35 mm, 107.0 mm aft of a)
  //                          (c) at -23.7 mm (709.5 mm aft of b, 816.5 mm aft of a, 77.8 mm off CL, 2.5 mm stagger)
  const tunnelMouth = new THREE.Mesh(
    trackGeo(
      new THREE.BoxGeometry(
        34 * unitScale,
        30 * unitScale,
        s.tunnelFrontMouthWidthMm * unitScale
      )
    ),
    matDatumPin
  );
  tunnelMouth.position.copy(pt(d.xBracketAMm, d.zBracketAFromFloorMm, 0));
  group.add(tagDatum(tunnelMouth, 'tunnel-mouth-datum'));

  const rearBrktBar = new THREE.Mesh(
    trackGeo(
      new THREE.BoxGeometry(
        36 * unitScale,
        28 * unitScale,
        s.tunnelRearBracketWidthMm * unitScale
      )
    ),
    matCrossmember
  );
  rearBrktBar.position.copy(pt(d.xBracketBMm, d.zBracketBFromFloorMm, 0));
  group.add(tagDatum(rearBrktBar, 'gearbox-bracket-datum'));

  // Bracket (c) rear tunnel / handbrake datum pins (77.8 ± 1.5 mm from CL, 2.5 ± 1.0 mm stagger)
  for (const sign of [1, -1] as const) {
    const pinC = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(8 * unitScale, 8 * unitScale, 56 * unitScale, 12)),
      matDatumPin
    );
    // Upper (LH) hole sits on the 709.5/816.5 datum line; opposite hole staggered 2.5 mm rearward
    const xPinC = sign === 1 ? d.xBracketCMm : d.xBracketCMm - s.bracketCStaggerMm;
    pinC.position.copy(
      pt(xPinC, d.zBracketAFromFloorMm, sign * d.yBracketCOffsetMm)
    );
    group.add(tagDatum(pinC, `datum-pin-c-${sign === 1 ? 'l' : 'r'}`));
  }

  // 4. Rear Cross Tie Beams (Spring Hanger 1,029.6 mm & Rear End 862.0 mm)
  const rearTie = new THREE.Mesh(
    trackGeo(
      new THREE.BoxGeometry(
        48 * unitScale,
        42 * unitScale,
        s.rearSpringHangerWidthMm * unitScale
      )
    ),
    matCrossmember
  );
  rearTie.position.copy(pt(d.xRearSpringHangerMm, railHalfH + 14, 0));
  group.add(tagDatum(rearTie, 'rear-hanger-crossbeam'));

  const rearEndTie = new THREE.Mesh(
    trackGeo(
      new THREE.BoxGeometry(
        38 * unitScale,
        38 * unitScale,
        s.rearEndRailWidthMm * unitScale
      )
    ),
    matCrossmember
  );
  rearEndTie.position.copy(pt(d.xRearRailEndMm, d.zRearRailEndFromFloorMm, 0));
  group.add(tagDatum(rearEndTie, 'rear-end-crossbeam'));

  // 4a. Slotted Lower Front Crossmember (MK2-Dim1: +195 mm ahead of 339 hole) & Rear Valance Tie (Mk2-Dim3: +115 mm aft of shackle)
  const frontLowerXmem = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(58 * unitScale, 46 * unitScale, 860 * unitScale)),
    matCrossmember
  );
  frontLowerXmem.position.copy(pt(xFrontPanelMm - 20, d.zDatumXFromFloorMm - 6, 0));
  group.add(tagDatum(frontLowerXmem, 'front-lower-crossmember-44-9'));

  const rearValanceTie = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(36 * unitScale, 44 * unitScale, (s.rearEndRailWidthMm + 90) * unitScale)),
    matCrossmember
  );
  rearValanceTie.position.copy(pt(xRearPanelMm, d.zRearRailEndFromFloorMm + 10, 0));
  group.add(tagDatum(rearValanceTie, 'rear-valance-tie-44-9'));

  // 4b. Reference Horizontal Datum Lines O—O (+53.35 mm) and X—X (+110.50 mm)
  const datumOLineGeo = trackGeo(
    new THREE.BufferGeometry().setFromPoints([
      pt(xFrontPanelMm + 60, d.zDatumOFromFloorMm, 0),
      pt(xRearPanelMm - 60, d.zDatumOFromFloorMm, 0),
    ])
  );
  group.add(tagDatum(new THREE.Line(datumOLineGeo, matDatumLineO), 'datum-line-O-O'));

  const datumXLineGeo = trackGeo(
    new THREE.BufferGeometry().setFromPoints([
      pt(xFrontPanelMm + 60, d.zDatumXFromFloorMm, 0),
      pt(xRearPanelMm - 60, d.zDatumXFromFloorMm, 0),
    ])
  );
  group.add(tagDatum(new THREE.Line(datumXLineGeo, matAxisLine), 'datum-line-X-X'));

  // 5. Section A-A Front Strut Towers
  //    Exact manual specs: 910.0 ± 0 mm top centres (±455.0 mm) · 9°15' inward lean
  //    Height = 512.45 ± 3.0 mm above Datum O—O (= 565.80 mm above cabin floor underside)
  const tiltRad = (strutGeo.inclinationDeg * Math.PI) / 180;

  for (const sign of [1, -1] as const) {
    const side = sign === 1 ? 'left' : 'right';
    const turret = new THREE.Group();
    turret.position.copy(
      pt(d.xStrutTopMm, d.zStrutTopFromFloorMm, sign * d.yStrutTopHalfMm)
    );
    // In Three.js (+Y up, -Z left): for Left (sign=+1, at -Z), inward lean at top means
    // bottom swings outward toward -Z => rotate around +X by -tiltRad (-sign * tiltRad).
    turret.rotation.x = -sign * tiltRad;

    // Strut turret cone/cylinder skirt
    const skirt = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(84 * unitScale, 126 * unitScale, 360 * unitScale, 20, 1, false)),
      matStrutTower
    );
    skirt.position.set(0, -180 * unitScale, 0);
    turret.add(tagDatum(skirt, `strut-tower-${side}`));

    // RS Large-Hole Strut Top Reinforcement Plate (Magnum 25-19-42-0E)
    const topPlate = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(172 * unitScale, 12 * unitScale, 172 * unitScale)),
      matCrossmember
    );
    topPlate.position.set(0, 6 * unitScale, 0);
    turret.add(tagDatum(topPlate, `strut-top-plate-${side}`));

    // Top mount datum pin
    const topPin = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(16 * unitScale, 16 * unitScale, 30 * unitScale, 16)),
      matDatumPin
    );
    topPin.position.set(0, 16 * unitScale, 0);
    turret.add(tagDatum(topPin, `strut-datum-pin-${side}`));

    group.add(turret);

    // Exact geometric strut axis line from top mount (z = 565.80, ±455.0)
    // down to Horizontal Datum O—O (z = 53.35, ±538.46 -> 1,076.92 mm projected width)
    const axisGeo = trackGeo(
      new THREE.BufferGeometry().setFromPoints([
        pt(d.xStrutTopMm, d.zStrutTopFromFloorMm + 20, sign * d.yStrutTopHalfMm),
        pt(d.xStrutTopMm, d.zDatumOFromFloorMm, sign * d.yStrutDatumOProjHalfMm),
      ])
    );
    group.add(tagDatum(new THREE.Line(axisGeo, matAxisLine), `strut-axis-${side}`));
  }

  // Strut-to-strut top reference bar (exact 910.0 mm span at 512.45 mm above Datum O)
  const strutBarGeo = trackGeo(
    new THREE.BufferGeometry().setFromPoints([
      pt(d.xStrutTopMm, d.zStrutTopFromFloorMm, d.yStrutTopHalfMm),
      pt(d.xStrutTopMm, d.zStrutTopFromFloorMm, -d.yStrutTopHalfMm),
    ])
  );
  group.add(tagDatum(new THREE.Line(strutBarGeo, matAxisLine), 'strut-top-span-910mm'));

  // ------------------------------------------------------------------
  // 6. Underbody Sheet-Metal Cutaway Panels (Magnum Brochure Vol. 1 Reference)
  //    Gr.4 Gearbox Tunnel, Bulkhead Firewall, Rear Wheel Tubs,
  //    Rear Parcel Shelf Firewall & Anti-Tramp Bar (ATB) Brackets
  // ------------------------------------------------------------------
  const matCutawaySheet = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.35,
      roughness: 0.62,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  // 6a) Large Gr.4 Gearbox Tunnel Shell (Magnum 25-16-74-7)
  // Spans cleanly from front firewall (+1,000 mm) rearward over brackets (a)/(b)/(c) to rear floor rise
  const bulkheadXMm = d.xStrutTopMm - 400; // +1,000 mm (aligned with cabin L = 1,000 & cowl = 990)
  const tunnelShape = new THREE.Shape();
  const tHalfW = (s.tunnelRearBracketWidthMm * 0.52) * unitScale;
  const tCrownH = 260 * unitScale;
  tunnelShape.moveTo(-tHalfW, 0);
  tunnelShape.lineTo(-tHalfW * 0.72, tCrownH * 0.78);
  tunnelShape.quadraticCurveTo(0, tCrownH * 1.12, tHalfW * 0.72, tCrownH * 0.78);
  tunnelShape.lineTo(tHalfW, 0);
  const tunnelLenMm = bulkheadXMm - d.xRearSpringHangerMm;
  const tunnelGeo = trackGeo(
    new THREE.ExtrudeGeometry(tunnelShape, {
      depth: tunnelLenMm * unitScale,
      bevelEnabled: false,
      curveSegments: 14,
    })
  );
  // Rotate so extrude depth runs along -X (rearward)
  tunnelGeo.rotateY(-Math.PI / 2);
  const tunnelMesh = new THREE.Mesh(tunnelGeo, matCutawaySheet);
  tunnelMesh.position.copy(pt(bulkheadXMm, 4, 0));
  group.add(tagDatum(tunnelMesh, 'cutaway-gr4-gearbox-tunnel'));

  // 6b) Upper & Lower Bulkhead / Firewall (Magnum 25-19-38-0 & 25-19-38-0UP)
  const bulkheadWMm = 1360;
  const bulkheadHMm = 600;
  const bulkhead = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(18 * unitScale, bulkheadHMm * unitScale, bulkheadWMm * unitScale)),
    matCutawaySheet
  );
  bulkhead.position.copy(pt(bulkheadXMm, d.zDatumOFromFloorMm + bulkheadHMm * 0.5, 0));
  group.add(tagDatum(bulkhead, 'cutaway-bulkhead-firewall'));

  // 6c) Rear Cabin Firewall & Parcel Shelf (Magnum 25-19-88-30)
  const rearFwXMm = d.xRearSpringHangerMm - 110; // -619.25 mm (behind rear seat heelboard)
  const rearFw = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(16 * unitScale, 420 * unitScale, 1340 * unitScale)),
    matCutawaySheet
  );
  rearFw.position.copy(pt(rearFwXMm, 260 + 210, 0));
  group.add(tagDatum(rearFw, 'cutaway-rear-firewall'));

  // Parcel shelf narrows inboard of rear inner wheel tubs (~920 mm clear)
  const parcelShelfLenMm = rearFwXMm - (d.xRearAxleMm - 275); // to backlight base (-1,275 mm)
  const parcelShelf = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(parcelShelfLenMm * unitScale, 14 * unitScale, 920 * unitScale)),
    matCutawaySheet
  );
  parcelShelf.position.copy(pt(rearFwXMm - parcelShelfLenMm * 0.5, 672, 0));
  group.add(tagDatum(parcelShelf, 'cutaway-rear-parcel-shelf'));

  // 6d) Inner & Outer Boot Wheel Tubs (Magnum 25-19-55-3/4/5/6) + Anti-Tramp Brackets (25-16-81-5E/6E)
  const tubRadius = 345 * unitScale;
  const tubWidth = 260 * unitScale;
  for (const sign of [1, -1] as const) {
    const side = sign === 1 ? 'left' : 'right';
    const tubGeo = trackGeo(
      new THREE.CylinderGeometry(tubRadius, tubRadius, tubWidth, 24, 1, false, 0, Math.PI)
    );
    tubGeo.rotateZ(Math.PI / 2);
    tubGeo.rotateY(Math.PI / 2);
    const tubMesh = new THREE.Mesh(tubGeo, matCutawaySheet);
    // Seated cleanly outboard of rear boot chassis rail (±431 mm) & concentric with rear axle (wheelZ = 165 mm)
    tubMesh.position.copy(
      pt(d.xRearAxleMm, 165, sign * (d.yRearRailEndHalfMm + 145))
    );
    group.add(tagDatum(tubMesh, `cutaway-wheel-tub-${side}`));

    // Anti-Tramp Bar (ATB) forward chassis box bracket (Magnum 25-16-81-5E/6E)
    const atbBracket = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(118 * unitScale, 72 * unitScale, 56 * unitScale)),
      matCrossmember
    );
    atbBracket.position.copy(
      pt(d.xRearSpringHangerMm + 150, railHalfH - 18, sign * d.yRearSpringHangerHalfMm)
    );
    group.add(tagDatum(atbBracket, `atb-bracket-${side}`));
  }

  // ------------------------------------------------------------------
  // 7. Motorsport UK Category 2 / FIA Drawing 279-1 & 279-2 Maximum Cutout Envelopes
  //    Subtle wireframe guides overlaid on floorpan (z = 0) so 1:1 fabrications
  //    can be visually verified inside HTP / MSUK Cat 2 dimensional limits.
  // ------------------------------------------------------------------
  const g279 = ESCORT_MK2_GR4_MSUK_279;
  const matMsuk279 = trackMat(
    new THREE.LineBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.58 })
  );

  const addWireFrustum = (
    xFront: number,
    hwFront: number,
    hFront: number,
    xRear: number,
    hwRear: number,
    hRear: number,
    zBase: number,
    yCenter: number,
    name: string
  ) => {
    const fBL = pt(xFront, zBase, yCenter + hwFront);
    const fBR = pt(xFront, zBase, yCenter - hwFront);
    const fTL = pt(xFront, zBase + hFront, yCenter + hwFront);
    const fTR = pt(xFront, zBase + hFront, yCenter - hwFront);
    const rBL = pt(xRear, zBase, yCenter + hwRear);
    const rBR = pt(xRear, zBase, yCenter - hwRear);
    const rTL = pt(xRear, zBase + hRear, yCenter + hwRear);
    const rTR = pt(xRear, zBase + hRear, yCenter - hwRear);
    const segs: THREE.Vector3[] = [
      fBL, fBR, fBR, fTR, fTR, fTL, fTL, fBL,
      rBL, rBR, rBR, rTR, rTR, rTL, rTL, rBL,
      fBL, rBL, fBR, rBR, fTL, rTL, fTR, rTR,
    ];
    const geo = trackGeo(new THREE.BufferGeometry().setFromPoints(segs));
    group.add(tagDatum(new THREE.LineSegments(geo, matMsuk279), name));
  };

  // 7a) Drawing 279-1 Large Gearbox Tunnel MAX envelope (1,000 L × 550→400 W × 500→280 H)
  const gboxRearXMm = bulkheadXMm - g279.gearboxTunnelMaxLengthMm; // 0 mm (main hoop datum)
  addWireFrustum(
    bulkheadXMm,
    g279.gearboxTunnelMaxFrontWidthMm * 0.5,
    g279.gearboxTunnelMaxFrontHeightMm,
    gboxRearXMm,
    g279.gearboxTunnelMaxRearWidthMm * 0.5,
    g279.gearboxTunnelMaxRearHeightMm,
    0,
    0,
    'msuk-279-gearbox-tunnel-envelope'
  );

  // 7b) Drawing 279-1 Driveshaft / Exhaust Tunnel MAX envelope (400 W × 280 H)
  const axleFrontBoxXMm = d.xRearAxleMm + g279.frontOfAxleClearanceForwardMm; // -600 mm
  const axleRearBoxXMm = d.xRearAxleMm - g279.rearOfAxleClearanceRearwardMm; // -1,200 mm
  addWireFrustum(
    gboxRearXMm,
    g279.driveshaftTunnelMaxWidthMm * 0.5,
    g279.driveshaftTunnelMaxHeightMm,
    axleFrontBoxXMm,
    g279.driveshaftTunnelMaxWidthMm * 0.5,
    g279.driveshaftTunnelMaxHeightMm,
    0,
    0,
    'msuk-279-propshaft-tunnel-envelope'
  );

  // 7c) Drawing 279-2 4-Link Box Floor Apertures MAX envelope (580 L × 58 W, 25 mm drop below floor)
  const linkApertureRearXMm = axleFrontBoxXMm; // -600 mm (meets front-of-axle clearance box)
  const linkApertureFrontXMm = linkApertureRearXMm + g279.fourLinkApertureMaxLengthMm; // -20 mm
  const linkBoxYCenterMm = 362.5; // Matches escort-gr4 4-link arm centreline (0.58 * 625 mm)
  for (const sign of [1, -1] as const) {
    addWireFrustum(
      linkApertureFrontXMm,
      g279.fourLinkApertureMaxWidthMm * 0.5,
      250,
      linkApertureRearXMm,
      g279.fourLinkApertureMaxWidthMm * 0.5,
      250,
      -g279.fourLinkBoxDropBelowFloorMm,
      sign * linkBoxYCenterMm,
      `msuk-279-four-link-aperture-${sign === 1 ? 'left' : 'right'}`
    );
  }

  // 7d) Drawing 279-2 Front-of-Axle (+400 mm) & Rear-of-Axle (-200 mm) Full-Width Clearance Box
  addWireFrustum(
    axleFrontBoxXMm,
    d.yRearRailEndHalfMm,
    360,
    axleRearBoxXMm,
    d.yRearRailEndHalfMm,
    360,
    0,
    0,
    'msuk-279-axle-clearance-box'
  );

  return { group, geometries, materials };
}
