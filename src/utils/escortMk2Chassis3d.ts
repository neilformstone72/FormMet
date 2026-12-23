import * as THREE from 'three';
import {
  ESCORT_MK2_SECTION_44_9,
  getEscortMk2StrutTowerGeometry,
} from '../data/escortMk2ChassisData';

export interface EscortMk2ChassisBuildResult {
  group: THREE.Group;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
}

/**
 * Builds the factory-accurate Ford Escort Mk2 chassis rails, crossmember,
 * tunnel/gearbox bracket zone, rear spring hangers, and Section A-A front
 * strut towers directly from Ford Workshop Manual Section 44-9 (Nov 1974).
 *
 * Car coordinates match `escortMk2SolidRenderer3d.ts`:
 *   +X forward (frontAxleX = +1400 mm, rearAxleX = -1000 mm)
 *   +Y up (car Z datum O = 0; maps to Three.js Y)
 *   ±Z lateral (car Y ±left/right; maps to Three.js Z)
 */
export function buildEscortMk2ChassisDatum3d(
  unitScale = 1,
  frontAxleX = 1400 * unitScale
): EscortMk2ChassisBuildResult {
  const s = ESCORT_MK2_SECTION_44_9;
  const strutGeo = getEscortMk2StrutTowerGeometry();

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

  // Key longitudinal X stations derived exactly from Section 44-9 relative to Datum O (frontAxleX)
  const xFrontRef = frontAxleX + s.frontRefToDatumOMm * unitScale; // +1,730.2 mm
  const xCenterKick = xFrontRef - s.frontRefToCenterKickMm * unitScale; // +677.0 mm
  const xRearHanger = xFrontRef - s.frontRefToRearSpringHangerMm * unitScale; // -518.05 mm
  const xRearEnd = xRearHanger - s.rearSpringHangerToRearEndMm * unitScale; // -1,673.0 mm
  const xFloorKickSide = frontAxleX + s.sideFrontRefToDatumOMm * unitScale - s.sideFrontRefToFloorKickMm * unitScale; // +792.8 mm

  // Half-widths (lateral ±Z in Three.js)
  const hwFront = s.frontOuterRailWidthMm * 0.5 * unitScale; // ±327.2 mm
  const hwRearHanger = s.rearSpringHangerWidthMm * 0.5 * unitScale; // ±514.8 mm
  const hwRearEnd = s.rearEndRailWidthMm * 0.5 * unitScale; // ±431.0 mm

  // Heights (Three.js Y above car datum O)
  const yDatumFront = s.frontNoseHoleHeightAboveDatumOMm * unitScale;
  const yCross = s.frontCrossmemberHeightMm * unitScale;
  const yFloorLow = s.centerLowerBracketHeightMm * unitScale;
  const yRearKick = s.rearKickRefHeightMm * unitScale;
  const yRearArch = s.rearMidArchHeightMm * unitScale + 125 * unitScale; // wheel-arch kick-up contour
  const yRearEnd = s.rearEndRailHeightMm * unitScale;

  // Helper to sweep a rectangular box-section rail along exact 3D stations
  const buildBoxRail = (
    pts: THREE.Vector3[],
    width: number,
    height: number,
    mat: THREE.Material,
    name: string
  ) => {
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.2);
    const segs = Math.max(24, pts.length * 8);
    const shape = new THREE.Shape();
    const hw = width * 0.5;
    const hh = height * 0.5;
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

  // 1. Left & Right Longitudinal Chassis Rails (Magnum 25-19-81-3/4, 81-1R/2R, 16-81-5/6)
  for (const sign of [1, -1] as const) {
    const side = sign === 1 ? 'left' : 'right';
    const railPts = [
      new THREE.Vector3(xFrontRef, yDatumFront, sign * hwFront),
      new THREE.Vector3(frontAxleX, yCross + 24 * unitScale, sign * hwFront),
      new THREE.Vector3(xFloorKickSide, yFloorLow - 15 * unitScale, sign * hwFront),
      new THREE.Vector3(xCenterKick, yFloorLow, sign * (hwFront + 40 * unitScale)),
      new THREE.Vector3(xRearHanger + 260 * unitScale, yFloorLow, sign * hwRearHanger),
      new THREE.Vector3(xRearHanger, yRearKick, sign * hwRearHanger),
      new THREE.Vector3(xRearHanger - 320 * unitScale, yRearArch, sign * (hwRearEnd + 36 * unitScale)),
      new THREE.Vector3(xRearEnd + 240 * unitScale, yRearEnd + 52 * unitScale, sign * hwRearEnd),
      new THREE.Vector3(xRearEnd, yRearEnd, sign * hwRearEnd),
    ];
    buildBoxRail(railPts, 46 * unitScale, 58 * unitScale, matRailSteel, `chassis-rail-${side}`);

    // Rear leaf-spring front hanger bracket (Magnum 25-19-81-20)
    const hanger = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(72 * unitScale, 68 * unitScale, 58 * unitScale)),
      matCrossmember
    );
    hanger.position.set(xRearHanger, yRearKick - 10 * unitScale, sign * hwRearHanger);
    group.add(tagDatum(hanger, `rear-spring-hanger-${side}`));

    // Orange datum pin at Rear Spring Hanger (1029.6 ± 2.5 mm span)
    const pinHanger = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(11 * unitScale, 11 * unitScale, 100 * unitScale, 14)),
      matDatumPin
    );
    pinHanger.position.set(xRearHanger, yRearKick - 12 * unitScale, sign * hwRearHanger);
    group.add(tagDatum(pinHanger, `datum-pin-hanger-${side}`));

    // Orange datum pin at Front Reference (615.4 / 654.4 mm width)
    const pinFront = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(10 * unitScale, 10 * unitScale, 82 * unitScale, 14)),
      matDatumPin
    );
    pinFront.position.set(xFrontRef, yDatumFront, sign * hwFront);
    group.add(tagDatum(pinFront, `datum-pin-front-${side}`));
  }

  // 2. Front Crossmember (Magnum 25-19-23-1) at Datum O (frontAxleX)
  const frontXmem = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(92 * unitScale, 58 * unitScale, s.frontOuterRailWidthMm * unitScale + 40 * unitScale)),
    matCrossmember
  );
  frontXmem.position.set(frontAxleX, yCross, 0);
  group.add(tagDatum(frontXmem, 'front-crossmember'));

  // 3. Gearbox Tunnel Mouth & Rear Bracket Zone (Section 44-9 items a, b, c)
  const tunnelStartX = xCenterKick + 120 * unitScale;
  const tunnelEndX = tunnelStartX - s.tunnelLowerSpanToCMm * unitScale;
  const tunnelMouth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(36 * unitScale, 42 * unitScale, s.tunnelFrontMouthWidthMm * unitScale)),
    matDatumPin
  );
  tunnelMouth.position.set(tunnelStartX, s.centerUpperBracketHeightMm * unitScale, 0);
  group.add(tagDatum(tunnelMouth, 'tunnel-mouth-datum'));

  const rearBrktBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(40 * unitScale, 36 * unitScale, s.tunnelRearBracketWidthMm * unitScale)),
    matCrossmember
  );
  rearBrktBar.position.set(tunnelStartX - 310 * unitScale, s.centerLowerBracketHeightMm * unitScale, 0);
  group.add(tagDatum(rearBrktBar, 'gearbox-bracket-datum'));

  // Bracket (c) rear tunnel / handbrake datum pins (77.8 ± 1.5 mm wide)
  for (const sign of [1, -1] as const) {
    const pinC = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(8 * unitScale, 8 * unitScale, 60 * unitScale, 12)),
      matDatumPin
    );
    pinC.position.set(
      tunnelEndX + (sign === 1 ? s.bracketCStaggerMm * 0.5 : -s.bracketCStaggerMm * 0.5) * unitScale,
      s.centerUpperBracketHeightMm * unitScale,
      sign * (s.bracketCLateralSpacingMm * 0.5 * unitScale)
    );
    group.add(tagDatum(pinC, `datum-pin-c-${sign === 1 ? 'l' : 'r'}`));
  }

  // 4. Rear Cross Tie Beam between rear spring hangers (1,029.6 ± 2.5 mm)
  const rearTie = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(50 * unitScale, 44 * unitScale, s.rearSpringHangerWidthMm * unitScale)),
    matCrossmember
  );
  rearTie.position.set(xRearHanger, yRearKick + 14 * unitScale, 0);
  group.add(tagDatum(rearTie, 'rear-hanger-crossbeam'));

  // Rear end bumper-rail crossbeam (862.0 ± 2.5 mm)
  const rearEndTie = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(38 * unitScale, 40 * unitScale, s.rearEndRailWidthMm * unitScale)),
    matCrossmember
  );
  rearEndTie.position.set(xRearEnd, yRearEnd, 0);
  group.add(tagDatum(rearEndTie, 'rear-end-crossbeam'));

  // 5. Section A-A Front Strut Towers (910.0 ± 0 mm top centres · 9°15' tilt · 512.45 ± 3.0 mm height)
  const topHalfZ = strutGeo.topHalfWidthMm * unitScale; // 455.0 mm
  const topY = strutGeo.heightAboveDatumOMm * unitScale; // 512.45 mm
  const tiltRad = (strutGeo.inclinationDeg * Math.PI) / 180;
  const spreadZ = strutGeo.axisSpreadPerSideAtDatumOMm * unitScale; // 83.46 mm per side

  for (const sign of [1, -1] as const) {
    const side = sign === 1 ? 'left' : 'right';
    const turret = new THREE.Group();
    turret.position.set(frontAxleX, topY, sign * topHalfZ);
    // Inward lean at top => bottom swings outward (+sign Z) by 9°15'
    turret.rotation.x = sign * tiltRad;

    // Strut turret cone/cylinder skirt
    const skirt = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(86 * unitScale, 128 * unitScale, 360 * unitScale, 20, 1, false)),
      matStrutTower
    );
    skirt.position.set(0, -180 * unitScale, 0);
    turret.add(tagDatum(skirt, `strut-tower-${side}`));

    // RS Large-Hole Strut Top Reinforcement Plate (Magnum 25-19-42-0E)
    const topPlate = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(176 * unitScale, 14 * unitScale, 176 * unitScale)),
      matCrossmember
    );
    topPlate.position.set(0, 7 * unitScale, 0);
    turret.add(tagDatum(topPlate, `strut-top-plate-${side}`));

    // Top mount datum pin
    const topPin = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(16 * unitScale, 16 * unitScale, 34 * unitScale, 16)),
      matDatumPin
    );
    topPin.position.set(0, 18 * unitScale, 0);
    turret.add(tagDatum(topPin, `strut-datum-pin-${side}`));

    group.add(turret);

    // Exact geometric strut axis line from top mount (512.45, ±455) down to Datum O (0, ±538.46)
    const axisGeo = trackGeo(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(frontAxleX, topY + 25 * unitScale, sign * topHalfZ),
        new THREE.Vector3(frontAxleX, 0, sign * (topHalfZ + spreadZ)),
      ])
    );
    group.add(tagDatum(new THREE.Line(axisGeo, matAxisLine), `strut-axis-${side}`));
  }

  // Strut-to-strut top reference bar (exact 910.0 mm span at 512.45 mm height)
  const strutBarGeo = trackGeo(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(frontAxleX, topY + 25 * unitScale, -topHalfZ),
      new THREE.Vector3(frontAxleX, topY + 25 * unitScale, topHalfZ),
    ])
  );
  group.add(tagDatum(new THREE.Line(strutBarGeo, matAxisLine), 'strut-top-span-910mm'));

  // ------------------------------------------------------------------
  // 6. Underbody Sheet-Metal Cutaway Panels (Magnum Brochure Reference)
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
  // Spans from front bulkhead rearward over propshaft line
  const tunnelShape = new THREE.Shape();
  const tHalfW = (s.tunnelRearBracketWidthMm * 0.52) * unitScale;
  const tBaseY = yFloorLow - 12 * unitScale;
  const tCrownH = 265 * unitScale;
  tunnelShape.moveTo(-tHalfW, 0);
  tunnelShape.lineTo(-tHalfW * 0.72, tCrownH * 0.78);
  tunnelShape.quadraticCurveTo(0, tCrownH * 1.12, tHalfW * 0.72, tCrownH * 0.78);
  tunnelShape.lineTo(tHalfW, 0);
  const tunnelLen = (tunnelStartX - xRearHanger + 110 * unitScale);
  const tunnelGeo = trackGeo(
    new THREE.ExtrudeGeometry(tunnelShape, {
      depth: tunnelLen,
      bevelEnabled: false,
      curveSegments: 14,
    })
  );
  // Rotate so extrude depth runs along -X (rearward)
  tunnelGeo.rotateY(-Math.PI / 2);
  const tunnelMesh = new THREE.Mesh(tunnelGeo, matCutawaySheet);
  tunnelMesh.position.set(tunnelStartX + 120 * unitScale, tBaseY, 0);
  group.add(tagDatum(tunnelMesh, 'cutaway-gr4-gearbox-tunnel'));

  // 6b) Upper & Lower Bulkhead / Firewall (Magnum 25-19-38-0 & 25-19-38-0UP)
  const bulkheadX = frontAxleX - 420 * unitScale;
  const bulkheadW = 1360 * unitScale;
  const bulkheadH = 560 * unitScale;
  const bulkhead = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(20 * unitScale, bulkheadH, bulkheadW)),
    matCutawaySheet
  );
  bulkhead.position.set(bulkheadX, yFloorLow + bulkheadH * 0.5 - 10 * unitScale, 0);
  group.add(tagDatum(bulkhead, 'cutaway-bulkhead-firewall'));

  // 6c) Rear Cabin Firewall & Parcel Shelf (Magnum 25-19-88-30)
  const rearFwX = xRearHanger - 120 * unitScale;
  const rearFw = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(18 * unitScale, 420 * unitScale, 1340 * unitScale)),
    matCutawaySheet
  );
  rearFw.position.set(rearFwX, yFloorLow + 220 * unitScale, 0);
  group.add(tagDatum(rearFw, 'cutaway-rear-firewall'));

  const parcelShelf = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(360 * unitScale, 16 * unitScale, 1320 * unitScale)),
    matCutawaySheet
  );
  parcelShelf.position.set(rearFwX - 180 * unitScale, yFloorLow + 420 * unitScale, 0);
  group.add(tagDatum(parcelShelf, 'cutaway-rear-parcel-shelf'));

  // 6d) Inner & Outer Boot Wheel Tubs (Magnum 25-19-55-3/4/5/6) + Anti-Tramp Brackets (25-16-81-5E/6E)
  const rearAxleX = frontAxleX - s.wheelbaseNominalMm * unitScale; // -1,000 mm
  const tubRadius = 355 * unitScale;
  const tubWidth = 265 * unitScale;
  for (const sign of [1, -1] as const) {
    const side = sign === 1 ? 'left' : 'right';
    const tubGeo = trackGeo(
      new THREE.CylinderGeometry(tubRadius, tubRadius, tubWidth, 24, 1, false, 0, Math.PI)
    );
    tubGeo.rotateZ(Math.PI / 2);
    tubGeo.rotateY(Math.PI / 2);
    const tubMesh = new THREE.Mesh(tubGeo, matCutawaySheet);
    tubMesh.position.set(rearAxleX, yRearKick + 40 * unitScale, sign * (hwRearHanger + 55 * unitScale));
    group.add(tagDatum(tubMesh, `cutaway-wheel-tub-${side}`));

    // Anti-Tramp Bar (ATB) forward chassis box bracket (Magnum 25-16-81-5E/6E)
    const atbBracket = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(118 * unitScale, 76 * unitScale, 56 * unitScale)),
      matCrossmember
    );
    atbBracket.position.set(
      xRearHanger + 150 * unitScale,
      yFloorLow - 22 * unitScale,
      sign * hwRearHanger
    );
    group.add(tagDatum(atbBracket, `atb-bracket-${side}`));
  }

  return { group, geometries, materials };
}
