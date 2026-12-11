import * as THREE from 'three';
import {
  ExtendedToolMakingId,
  ToolMakingInput,
  ToolMakingResult,
} from '../types/engineering';

export interface Extended3DMaterials {
  housing: THREE.MeshStandardMaterial;
  jaw: THREE.MeshStandardMaterial;
  lowerDie: THREE.MeshStandardMaterial;
  accent: THREE.MeshStandardMaterial;
  pin: THREE.MeshStandardMaterial;
  spring: THREE.MeshStandardMaterial;
  sheet: THREE.MeshStandardMaterial;
  tubeWork: THREE.MeshStandardMaterial;
  edgeLine: THREE.LineBasicMaterial;
}

export interface Extended3DHandle {
  toolId: ExtendedToolMakingId;
  apply: (stroke01: number, explode01: number) => void;
}

export interface BuiltExtended3D {
  group: THREE.Group;
  sheetMesh: THREE.Object3D;
  handle: Extended3DHandle;
  spanDist: number;
}

function makeGearMesh(
  teeth: number,
  pitchR: number,
  thick: number,
  mat: THREE.Material,
  edgeLine: THREE.LineBasicMaterial,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): THREE.Mesh {
  const shape = new THREE.Shape();
  const dA = (Math.PI * 2) / teeth;
  const rTip = pitchR * 1.09;
  const rRoot = pitchR * 0.87;
  for (let i = 0; i < teeth; i++) {
    const a = i * dA;
    const pts: [number, number][] = [
      [Math.cos(a - dA * 0.32) * rRoot, Math.sin(a - dA * 0.32) * rRoot],
      [Math.cos(a - dA * 0.14) * rTip, Math.sin(a - dA * 0.14) * rTip],
      [Math.cos(a + dA * 0.14) * rTip, Math.sin(a + dA * 0.14) * rTip],
      [Math.cos(a + dA * 0.32) * rRoot, Math.sin(a + dA * 0.32) * rRoot],
    ];
    if (i === 0) shape.moveTo(pts[0][0], pts[0][1]);
    else shape.lineTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length; k++) shape.lineTo(pts[k][0], pts[k][1]);
  }
  shape.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, Math.max(1.8, pitchR * 0.28), 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geo = trackGeo(
    new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false })
  );
  geo.translate(0, 0, -thick * 0.5);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.add(new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(geo, 30)), edgeLine));
  return mesh;
}

function makeCoilSpringMesh(
  radius: number,
  height: number,
  turns: number,
  wireR: number,
  mat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): THREE.Mesh {
  const pts: THREE.Vector3[] = [];
  const steps = turns * 12;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = t * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, t * height, Math.sin(a) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = trackGeo(new THREE.TubeGeometry(curve, steps, wireR, 8, false));
  return new THREE.Mesh(geo, mat);
}

export function buildExtendedTool3DAssembly(
  input: ToolMakingInput,
  result: ToolMakingResult,
  mats: Extended3DMaterials,
  disposables: { geometries: THREE.BufferGeometry[] }
): BuiltExtended3D {
  const toolId = input.toolId as ExtendedToolMakingId;
  const m = result.extendedSummary?.metrics ?? {};

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.geometries.push(g);
    return g;
  };
  const addEdges = (mesh: THREE.Mesh, threshold = 26) => {
    mesh.add(
      new THREE.LineSegments(
        trackGeo(new THREE.EdgesGeometry(mesh.geometry, threshold)),
        mats.edgeLine
      )
    );
  };

  const root = new THREE.Group();
  const workGroup = new THREE.Group();
  root.add(workGroup);

  // =========================================================================
  // 1. 2×72 BELT GRINDER CHASSIS
  // =========================================================================
  if (toolId === 'belt-grinder-2x72') {
    const mode = String(m.mode ?? 'flat-platen');
    const driveR = Math.max(10, Math.min(18, Number(m.driveOD ?? 127) * 0.11));
    const contactR = Math.max(6, Math.min(20, Number(m.contactOD ?? 50.8) * 0.085));
    const platenH = Math.max(24, Math.min(44, Number(m.platenH ?? 203) * 0.18));

    const chassisGroup = new THREE.Group();
    const armGroup = new THREE.Group();
    const trackingGroup = new THREE.Group();
    const motorGroup = new THREE.Group();
    root.add(chassisGroup, armGroup, trackingGroup, motorGroup);

    // Base Plate
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(88, 4.5, 48)), mats.lowerDie);
    base.position.set(4, -30, 0);
    addEdges(base);
    chassisGroup.add(base);

    // Laser-cut upright chassis side plate + receiver tube
    const sidePlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(44, 52, 5.5)), mats.housing);
    sidePlate.position.set(-14, -2, -6);
    addEdges(sidePlate);
    const receiver = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(42, 11, 11)), mats.lowerDie);
    receiver.position.set(-8, -8, 4);
    addEdges(receiver);
    chassisGroup.add(sidePlate, receiver);

    // TEFC Electric Motor on rear of side plate
    const motorBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(16, 16, 30, 24)), mats.lowerDie);
    motorBody.rotation.x = Math.PI * 0.5;
    motorBody.position.set(-22, -10, -25);
    addEdges(motorBody, 32);
    const motorShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 2.6, 26, 14)), mats.pin);
    motorShaft.rotation.x = Math.PI * 0.5;
    motorShaft.position.set(-22, -10, -2);
    motorGroup.add(motorBody, motorShaft);

    // Drive Wheel
    const driveWheel = new THREE.Group();
    driveWheel.position.set(-22, -10, 11);
    const dRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(driveR, driveR, 11, 28)), mats.jaw);
    dRim.rotation.x = Math.PI * 0.5;
    addEdges(dRim, 30);
    const dMark = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3, driveR * 1.4, 11.6)), mats.accent);
    driveWheel.add(dRim, dMark);
    root.add(driveWheel);

    // Tracking Arm + Crowned Tracking Wheel + Tension Strut
    trackingGroup.position.set(-16, 28, 11);
    const trackArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(34, 5.5, 5)), mats.housing);
    trackArm.position.set(-2, -10, -8);
    trackArm.rotation.z = 0.45;
    addEdges(trackArm);
    const trackWheel = new THREE.Group();
    const tRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(10.5, 10.5, 11.5, 24)), mats.accent);
    tRim.rotation.x = Math.PI * 0.5;
    addEdges(tRim, 30);
    const tMark = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 15, 12.1)), mats.pin);
    trackWheel.add(tRim, tMark);
    const strut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.8, 1.8, 28, 12)), mats.spring);
    strut.position.set(-14, -18, -6);
    strut.rotation.z = -0.3;
    trackingGroup.add(trackArm, trackWheel, strut);

    // Solid Tooling Arm + Platen / Contact Wheel
    const toolBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(58, 7.5, 7.5)), mats.pin);
    toolBar.position.set(14, -8, 4);
    addEdges(toolBar);
    armGroup.add(toolBar);

    const upperIdler = new THREE.Group();
    const lowerIdler = new THREE.Group();
    const frontX = 42;

    if (mode === 'contact-wheel') {
      upperIdler.position.set(frontX, -2, 11);
      const cRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(contactR, contactR, 11, 32)), mats.accent);
      cRim.rotation.x = Math.PI * 0.5;
      addEdges(cRim, 30);
      const cHub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(contactR * 0.55, contactR * 0.55, 11.6, 20)), mats.jaw);
      cHub.rotation.x = Math.PI * 0.5;
      const cMark = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, contactR * 1.4, 11.8)), mats.pin);
      upperIdler.add(cRim, cHub, cMark);
      armGroup.add(upperIdler);
    } else {
      const topY = platenH * 0.48 - 2;
      const botY = -platenH * 0.48 - 2;
      const idR = mode === 'small-wheel' ? 4.2 : 6.2;
      const platenPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4, platenH + 8, 11)), mats.lowerDie);
      platenPlate.position.set(frontX - idR + 1.5, -2, 11);
      addEdges(platenPlate);
      const glassLiner = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, platenH - 4, 10.6)), mats.spring);
      glassLiner.position.set(frontX + idR - 1.5, -2, 11);
      armGroup.add(platenPlate, glassLiner);

      upperIdler.position.set(frontX, topY, 11);
      lowerIdler.position.set(frontX, botY, 11);
      for (const wg of [upperIdler, lowerIdler]) {
        const rim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(idR, idR, 11, 20)), mats.jaw);
        rim.rotation.x = Math.PI * 0.5;
        addEdges(rim, 30);
        const mk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, idR * 1.5, 11.6)), mats.accent);
        wg.add(rim, mk);
        armGroup.add(wg);
      }
    }

    // Work Rest Table
    const workRest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18, 3, 24)), mats.jaw);
    workRest.position.set(frontX + 18, -10, 11);
    addEdges(workRest);
    armGroup.add(workRest);

    // Continuous 2×72 Abrasive Belt Ribbon (Extruded loop wrapping the wheels)
    const beltShape = new THREE.Shape();
    const topRightY = mode === 'contact-wheel' ? -2 + contactR : platenH * 0.48 + 4.5;
    const botRightY = mode === 'contact-wheel' ? -2 - contactR : -platenH * 0.48 - 8.5;
    const rightX = frontX + (mode === 'contact-wheel' ? contactR : 6.5);
    beltShape.moveTo(-22 - driveR, -10);
    beltShape.lineTo(-16 - 10.5, 28);
    beltShape.lineTo(-16, 28 + 10.5);
    beltShape.lineTo(rightX, topRightY);
    beltShape.lineTo(rightX, botRightY);
    beltShape.lineTo(-22, -10 - driveR);
    beltShape.closePath();
    const beltHole = new THREE.Path();
    beltHole.moveTo(-22 - driveR + 2.2, -10);
    beltHole.lineTo(-16 - 8.3, 27);
    beltHole.lineTo(-16, 28 + 8.3);
    beltHole.lineTo(rightX - 2.2, topRightY - 1.5);
    beltHole.lineTo(rightX - 2.2, botRightY + 1.5);
    beltHole.lineTo(-22, -10 - driveR + 2.2);
    beltHole.closePath();
    beltShape.holes.push(beltHole);
    const beltGeo = trackGeo(new THREE.ExtrudeGeometry(beltShape, { depth: 10.4, bevelEnabled: false }));
    beltGeo.translate(0, 0, -5.2);
    const beltMesh = new THREE.Mesh(beltGeo, mats.sheet);
    beltMesh.position.z = 11;
    workGroup.add(beltMesh);

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: 148,
      handle: {
        toolId,
        apply: (s, e) => {
          const spin = s * Math.PI * 6;
          driveWheel.rotation.z = -spin;
          trackWheel.rotation.z = -spin * (driveR / 10.5);
          upperIdler.rotation.z = -spin * (driveR / Math.max(5, contactR));
          lowerIdler.rotation.z = -spin * (driveR / 6.2);
          armGroup.position.x = e * 22;
          trackingGroup.position.y = 28 + e * 16;
          motorGroup.position.z = -e * 18;
        },
      },
    };
  }

  // =========================================================================
  // 2. SHOP PRESS BRAKE CONVERSION KIT
  // =========================================================================
  if (toolId === 'press-brake-kit') {
    const punchStyle = String(m.punchStyle ?? 'gooseneck');
    const w = Math.max(66, Math.min(115, Number(m.bendW ?? 450) * 0.19));
    const postX = w * 0.5 + 10;

    const lowerGroup = new THREE.Group();
    const upperGroup = new THREE.Group();
    root.add(lowerGroup, upperGroup);

    // Base Plate & V-Die Block
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 34, 6, 30)), mats.lowerDie);
    base.position.set(0, -26, 0);
    addEdges(base);
    lowerGroup.add(base);

    // Extruded V-Die Profile along X
    const vShape = new THREE.Shape();
    vShape.moveTo(-14, 0);
    vShape.lineTo(14, 0);
    vShape.lineTo(14, 16);
    vShape.lineTo(9, 16);
    vShape.lineTo(0, 5.5);
    vShape.lineTo(-9, 16);
    vShape.lineTo(-14, 16);
    vShape.closePath();
    const vGeo = trackGeo(new THREE.ExtrudeGeometry(vShape, { depth: w, bevelEnabled: false }));
    vGeo.rotateY(Math.PI * 0.5);
    vGeo.translate(-w * 0.5, -23, 0);
    const vDie = new THREE.Mesh(vGeo, mats.lowerDie);
    addEdges(vDie);
    lowerGroup.add(vDie);

    // Twin Guide Posts + Return Springs
    const springMeshes: THREE.Mesh[] = [];
    for (const sx of [-postX, postX]) {
      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.2, 58, 16)), mats.pin);
      post.position.set(sx, 3, 0);
      lowerGroup.add(post);

      const spring = makeCoilSpringMesh(5.5, 28, 7, 0.9, mats.spring, trackGeo);
      spring.position.set(sx, -23, 0);
      lowerGroup.add(spring);
      springMeshes.push(spring);

      const bush = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.8, 5.8, 12, 16)), mats.accent);
      bush.position.set(sx, 14, 0);
      addEdges(bush, 30);
      upperGroup.add(bush);
    }

    // Upper Carrier Spine + Ram Receiver Cup
    const carrier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 34, 8, 22)), mats.housing);
    carrier.position.set(0, 18, 0);
    addEdges(carrier);
    const ramCup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(9, 9, 13, 20)), mats.accent);
    ramCup.position.set(0, 28, 0);
    addEdges(ramCup, 30);
    upperGroup.add(carrier, ramCup);

    // Gooseneck or Straight 85° Punch Blade
    const pShape = new THREE.Shape();
    if (punchStyle === 'gooseneck') {
      pShape.moveTo(-4, 0);
      pShape.lineTo(4, 0);
      pShape.lineTo(4, -6);
      pShape.lineTo(10, -14);
      pShape.lineTo(5, -24);
      pShape.lineTo(0, -31);
      pShape.lineTo(-4, -24);
      pShape.lineTo(-1, -14);
      pShape.lineTo(-4, -8);
      pShape.closePath();
    } else {
      pShape.moveTo(-5, 0);
      pShape.lineTo(5, 0);
      pShape.lineTo(5, -20);
      pShape.lineTo(0, -31);
      pShape.lineTo(-5, -20);
      pShape.closePath();
    }
    const pGeo = trackGeo(new THREE.ExtrudeGeometry(pShape, { depth: w - 4, bevelEnabled: false }));
    pGeo.rotateY(Math.PI * 0.5);
    pGeo.translate(-(w - 4) * 0.5, 14, 0);
    const punchMesh = new THREE.Mesh(pGeo, mats.jaw);
    addEdges(punchMesh);
    upperGroup.add(punchMesh);

    // Two hinged sheet halves bending into a crisp 90° V as punch descends
    const wingL = new THREE.Group();
    const wingR = new THREE.Group();
    wingL.position.set(0, -7, 0);
    wingR.position.set(0, -7, 0);
    const sheetL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.82, 1.8, 24)), mats.sheet);
    sheetL.position.set(0, 0, -12);
    const sheetR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.82, 1.8, 24)), mats.sheet);
    sheetR.position.set(0, 0, 12);
    wingL.add(sheetL);
    wingR.add(sheetR);
    workGroup.add(wingL, wingR);

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: 145,
      handle: {
        toolId,
        apply: (s, e) => {
          upperGroup.position.y = -s * 13 + e * 24;
          lowerGroup.position.y = -e * 10;
          springMeshes.forEach((sp) => {
            sp.scale.y = Math.max(0.48, 1 - s * 0.42);
          });
          const bendRad = s * (Math.PI * 0.25);
          wingL.position.y = -7 - s * 9;
          wingR.position.y = -7 - s * 9;
          wingL.rotation.x = -bendRad;
          wingR.rotation.x = bendRad;
        },
      },
    };
  }

  // =========================================================================
  // 3. MANUAL BEAD ROLLER FRAME
  // =========================================================================
  if (toolId === 'bead-roller-frame') {
    const throatL = Math.max(54, Math.min(92, Number(m.throat ?? 610) * 0.11));
    const frameGroup = new THREE.Group();
    const upperShaftGrp = new THREE.Group();
    const lowerShaftGrp = new THREE.Group();
    const wheelGroup = new THREE.Group();
    root.add(frameGroup, upperShaftGrp, lowerShaftGrp, wheelGroup);

    // Deep-Throat C-Plate Frame + Welded RHS Perimeter Spine
    const cShape = new THREE.Shape();
    const halfL = throatL * 0.5;
    cShape.moveTo(-halfL, -24);
    cShape.lineTo(halfL, -24);
    cShape.lineTo(halfL, -10);
    cShape.lineTo(-halfL + 16, -10);
    cShape.lineTo(-halfL + 16, 10);
    cShape.lineTo(halfL, 10);
    cShape.lineTo(halfL, 24);
    cShape.lineTo(-halfL, 24);
    cShape.closePath();
    const cGeo = trackGeo(new THREE.ExtrudeGeometry(cShape, { depth: 5.5, bevelEnabled: false }));
    cGeo.translate(0, 0, -2.75);
    const cPlate = new THREE.Mesh(cGeo, mats.housing);
    addEdges(cPlate);
    frameGroup.add(cPlate);

    // RHS Stiffening Spine along top, back, and bottom
    const topSpine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(throatL, 6, 12)), mats.lowerDie);
    topSpine.position.set(0, 26.5, 0);
    const botSpine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(throatL, 6, 12)), mats.lowerDie);
    botSpine.position.set(0, -26.5, 0);
    const backSpine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10, 56, 12)), mats.lowerDie);
    backSpine.position.set(-halfL - 2, 0, 0);
    addEdges(topSpine);
    addEdges(botSpine);
    addEdges(backSpine);
    frameGroup.add(topSpine, botSpine, backSpine);

    // Upper & Lower Bearing Blocks + Depth Tension Screw
    for (const bx of [-halfL + 8, halfL - 8]) {
      for (const by of [-7, 7]) {
        const blk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9, 9, 10)), mats.lowerDie);
        blk.position.set(bx, by, 7);
        addEdges(blk);
        frameGroup.add(blk);
      }
    }
    const tensionScrew = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.2, 2.2, 22, 12)), mats.pin);
    tensionScrew.position.set(halfL - 8, 22, 7);
    const tHandle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.5, 1.5, 22, 10)), mats.accent);
    tHandle.rotation.z = Math.PI * 0.5;
    tHandle.position.set(halfL - 8, 33, 7);
    frameGroup.add(tensionScrew, tHandle);

    // Upper & Lower Drive Shafts + Bead Dies + Rear Meshing Gears
    const shaftLen = throatL + 22;
    upperShaftGrp.position.set(0, 7, 7);
    lowerShaftGrp.position.set(0, -7, 7);

    const buildRollerShaft = (grp: THREE.Group, isUpper: boolean) => {
      const sh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 2.6, shaftLen, 16)), mats.pin);
      sh.rotation.z = Math.PI * 0.5;
      const die = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(6.8, 6.8, 6.5, 24)), mats.jaw);
      die.rotation.z = Math.PI * 0.5;
      die.position.x = halfL + 7;
      addEdges(die, 30);
      const gear = makeGearMesh(18, 7.0, 3.6, mats.accent, mats.edgeLine, trackGeo);
      gear.rotation.y = Math.PI * 0.5;
      gear.position.x = -halfL - 8;
      if (isUpper) gear.rotation.x = Math.PI / 18;
      grp.add(sh, die, gear);
    };
    buildRollerShaft(upperShaftGrp, true);
    buildRollerShaft(lowerShaftGrp, false);

    // Large Rear Steering-Style Handwheel
    wheelGroup.position.set(-halfL - 15, -7, 7);
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(19, 1.8, 12, 32)), mats.accent);
    rim.rotation.y = Math.PI * 0.5;
    wheelGroup.add(rim);
    for (let i = 0; i < 3; i++) {
      const spoke = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.2, 1.2, 19, 10)), mats.pin);
      spoke.rotation.x = (i * Math.PI * 2) / 3;
      spoke.position.set(0, Math.cos((i * Math.PI * 2) / 3) * 9.5, Math.sin((i * Math.PI * 2) / 3) * 9.5);
      wheelGroup.add(spoke);
    }

    // Sheet Metal Panel feeding through the throat
    const sheet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(throatL * 0.72, 1.4, 34)), mats.sheet);
    sheet.position.set(halfL - 8, 0, 14);
    workGroup.add(sheet);

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: 148,
      handle: {
        toolId,
        apply: (s, e) => {
          const spin = s * Math.PI * 3;
          upperShaftGrp.rotation.x = -spin;
          lowerShaftGrp.rotation.x = spin;
          wheelGroup.rotation.x = spin;
          upperShaftGrp.position.y = 7 - s * 1.4 + e * 14;
          lowerShaftGrp.position.y = -7 - e * 10;
          wheelGroup.position.x = -halfL - 15 - e * 16;
        },
      },
    };
  }

  // =========================================================================
  // 4. DIMPLE DIE & FLARE PUNCH SET
  // =========================================================================
  if (toolId === 'dimple-die-set') {
    const bodyR = Math.max(18, Math.min(34, Number(m.dieBodyOD ?? 88) * 0.34));
    const holeR = Math.max(8, Math.min(bodyR * 0.62, Number(m.holeDia ?? 50.8) * 0.32));
    const flareR = Math.min(bodyR * 0.85, holeR + 7.5);
    const drawBolt = String(m.driveMethod ?? 'hydraulic-press') === 'draw-bolt-manual';

    const maleGroup = new THREE.Group();
    const femaleGroup = new THREE.Group();
    const boltGroup = new THREE.Group();
    root.add(maleGroup, femaleGroup, boltGroup);

    // Lathe-turned Male Flare Punch Die
    const malePts = [
      new THREE.Vector2(4.5, 22),
      new THREE.Vector2(bodyR, 22),
      new THREE.Vector2(bodyR, 10),
      new THREE.Vector2(flareR, 10),
      new THREE.Vector2(holeR, 2),
      new THREE.Vector2(holeR, -6),
      new THREE.Vector2(4.5, -6),
    ];
    const maleGeo = trackGeo(new THREE.LatheGeometry(malePts, 36));
    const maleMesh = new THREE.Mesh(maleGeo, mats.jaw);
    addEdges(maleMesh, 30);
    maleGroup.add(maleMesh);

    // Lathe-turned Female Recessed Flare Die
    const femPts = [
      new THREE.Vector2(4.5, -24),
      new THREE.Vector2(bodyR, -24),
      new THREE.Vector2(bodyR, -4),
      new THREE.Vector2(flareR + 1.8, -4),
      new THREE.Vector2(holeR + 1.5, -13),
      new THREE.Vector2(holeR + 1.5, -18),
      new THREE.Vector2(4.5, -18),
    ];
    const femGeo = trackGeo(new THREE.LatheGeometry(femPts, 36));
    const femMesh = new THREE.Mesh(femGeo, mats.lowerDie);
    addEdges(femMesh, 30);
    femaleGroup.add(femMesh);

    // Center Draw Bolt + Needle Thrust Bearing (always shown, accented when draw-bolt mode)
    const stud = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.0, 4.0, 68, 16)), mats.pin);
    const hexTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(8.5, 8.5, 7, 6)), drawBolt ? mats.accent : mats.pin);
    hexTop.position.y = 30;
    const thrustBrg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(9.5, 9.5, 3, 20)), mats.accent);
    thrustBrg.position.y = 24.5;
    const hexBot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(8.5, 8.5, 7, 6)), mats.pin);
    hexBot.position.y = -28;
    boltGroup.add(stud, hexTop, thrustBrg, hexBot);

    // Sheet Metal Coupon with Pre-Drilled Pilot Hole
    const couponShape = new THREE.Shape();
    const cw = bodyR * 1.6;
    couponShape.moveTo(-cw, -cw);
    couponShape.lineTo(cw, -cw);
    couponShape.lineTo(cw, cw);
    couponShape.lineTo(-cw, cw);
    couponShape.closePath();
    const pilotH = new THREE.Path();
    pilotH.absarc(0, 0, holeR + 0.6, 0, Math.PI * 2, true);
    couponShape.holes.push(pilotH);
    const couponGeo = trackGeo(new THREE.ExtrudeGeometry(couponShape, { depth: 2.2, bevelEnabled: false }));
    couponGeo.rotateX(Math.PI * 0.5);
    const couponMesh = new THREE.Mesh(couponGeo, mats.sheet);
    couponMesh.position.y = -2;
    workGroup.add(couponMesh);

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: 108,
      handle: {
        toolId,
        apply: (s, e) => {
          maleGroup.position.y = 6 - s * 10 + e * 22;
          femaleGroup.position.y = -e * 18;
          boltGroup.position.y = e * 28;
          boltGroup.rotation.y = s * Math.PI * 3;
        },
      },
    };
  }

  // =========================================================================
  // 5. 3-ROLL SHEET METAL SLIP ROLL
  // =========================================================================
  if (toolId === 'slip-roll') {
    const w = Math.max(76, Math.min(115, Number(m.width ?? 610) * 0.14));
    const rR = Math.max(5.5, Math.min(9, Number(m.rollDia ?? 50) * 0.13));
    const frameGrp = new THREE.Group();
    const topRollGrp = new THREE.Group();
    const botRollGrp = new THREE.Group();
    const rearRollGrp = new THREE.Group();
    const crankGrp = new THREE.Group();
    root.add(frameGrp, topRollGrp, botRollGrp, rearRollGrp, crankGrp);

    // Base Tie Channel + LH & RH End Cheek Frames
    const baseChan = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 18, 6, 26)), mats.lowerDie);
    baseChan.position.set(0, -24, 0);
    addEdges(baseChan);
    frameGrp.add(baseChan);

    for (const sx of [-w * 0.5 - 4, w * 0.5 + 4]) {
      const cheek = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.5, 42, 32)), mats.housing);
      cheek.position.set(sx, -2, -2);
      addEdges(cheek);
      frameGrp.add(cheek);
    }
    // RH Swing-Out Latch Knob
    const latch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7, 10, 12)), mats.accent);
    latch.position.set(w * 0.5 + 4, 15, 6);
    addEdges(latch);
    frameGrp.add(latch);

    // 3 Asymmetric Rolls (Top Pinch, Bottom Pinch, Rear Elevated Bend Roll)
    topRollGrp.position.set(0, rR + 1.2, 6);
    botRollGrp.position.set(0, -rR - 1.2, 6);
    rearRollGrp.position.set(0, -rR * 0.15, -rR * 2.2 + 2);

    const populateRoll = (grp: THREE.Group, isPinch: boolean) => {
      const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rR, rR, w, 28)), mats.jaw);
      body.rotation.z = Math.PI * 0.5;
      addEdges(body, 30);
      const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rR * 0.45, rR * 0.45, w + 22, 16)), mats.pin);
      shaft.rotation.z = Math.PI * 0.5;
      const mark = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.9, 1.5, rR * 1.9)), mats.accent);
      grp.add(body, shaft, mark);
      if (isPinch) {
        const g = makeGearMesh(16, rR * 1.05, 3.2, mats.accent, mats.edgeLine, trackGeo);
        g.rotation.y = Math.PI * 0.5;
        g.position.x = -w * 0.5 - 10;
        grp.add(g);
      }
    };
    populateRoll(topRollGrp, true);
    populateRoll(botRollGrp, true);
    populateRoll(rearRollGrp, false);

    // Hand Crank on LH Lower Shaft
    crankGrp.position.set(-w * 0.5 - 15, -rR - 1.2, 6);
    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.5, 26, 5)), mats.accent);
    arm.position.y = 11;
    const knob = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.2, 2.2, 12, 12)), mats.pin);
    knob.rotation.z = Math.PI * 0.5;
    knob.position.set(-6, 22, 0);
    crankGrp.add(arm, knob);

    // Curved Sheet Metal Cylinder exiting the rolls
    const cylGeo = trackGeo(new THREE.CylinderGeometry(22, 22, w * 0.78, 32, 1, true, 0, Math.PI * 1.35));
    cylGeo.rotateZ(Math.PI * 0.5);
    const cylSheet = new THREE.Mesh(cylGeo, mats.sheet);
    cylSheet.position.set(0, 22, -4);
    workGroup.add(cylSheet);

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: 150,
      handle: {
        toolId,
        apply: (s, e) => {
          const spin = s * Math.PI * 3;
          topRollGrp.rotation.x = spin;
          botRollGrp.rotation.x = -spin;
          rearRollGrp.rotation.x = -spin;
          crankGrp.rotation.x = -spin;
          // In exploded view, demonstrate the RH swing-out top roll pivoting forward!
          topRollGrp.rotation.y = e * 0.42;
          topRollGrp.position.y = rR + 1.2 + e * 10;
          crankGrp.position.x = -w * 0.5 - 15 - e * 14;
        },
      },
    };
  }

  // =========================================================================
  // 6. PLANISHING HAMMER C-FRAME
  // =========================================================================
  if (toolId === 'planishing-hammer') {
    const throat = Math.max(46, Math.min(72, Number(m.throat ?? 610) * 0.088));
    const h = Math.max(38, Math.min(58, Number(m.height ?? 460) * 0.095));
    const frameGrp = new THREE.Group();
    const headGrp = new THREE.Group();
    const pistonGrp = new THREE.Group();
    const anvilGrp = new THREE.Group();
    root.add(frameGrp, headGrp, pistonGrp, anvilGrp);

    // Heavy RHS C-Frame (Vertical spine + Upper Arm + Lower Arm + Gussets + Stand)
    const spine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14, h + 26, 10)), mats.housing);
    spine.position.set(-throat * 0.5, 0, 0);
    const upArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(throat + 12, 12, 10)), mats.housing);
    upArm.position.set(0, h * 0.5 + 7, 0);
    const loArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(throat + 12, 12, 10)), mats.housing);
    loArm.position.set(0, -h * 0.5 - 7, 0);
    const standFoot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(52, 5, 36)), mats.lowerDie);
    standFoot.position.set(-throat * 0.25, -h * 0.5 - 24, 0);
    const standPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10, 14, 10)), mats.lowerDie);
    standPost.position.set(-throat * 0.35, -h * 0.5 - 16, 0);
    addEdges(spine);
    addEdges(upArm);
    addEdges(loArm);
    addEdges(standFoot);
    frameGrp.add(spine, upArm, loArm, standFoot, standPost);

    // Corner Gusset Triangles
    for (const gy of [1, -1]) {
      const gShape = new THREE.Shape();
      gShape.moveTo(0, 0);
      gShape.lineTo(14, 0);
      gShape.lineTo(0, -gy * 14);
      gShape.closePath();
      const gGeo = trackGeo(new THREE.ExtrudeGeometry(gShape, { depth: 4, bevelEnabled: false }));
      gGeo.translate(-throat * 0.5 + 7, gy * (h * 0.5 + 1), -2);
      const gusset = new THREE.Mesh(gGeo, mats.lowerDie);
      addEdges(gusset);
      frameGrp.add(gusset);
    }

    // Upper Pneumatic Air Hammer Head + Reciprocating Die
    const tipX = throat * 0.5 + 2;
    headGrp.position.set(tipX, h * 0.5 + 4, 0);
    const airCyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.8, 5.8, 22, 20)), mats.accent);
    airCyl.position.y = 8;
    addEdges(airCyl, 30);
    headGrp.add(airCyl);

    pistonGrp.position.set(tipX, 8, 0);
    const pistonRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 2.6, 18, 16)), mats.pin);
    pistonRod.position.y = 6;
    const upperDie = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.5, 5.5, 6, 22)), mats.jaw);
    upperDie.position.y = -4;
    addEdges(upperDie, 30);
    pistonGrp.add(pistonRod, upperDie);

    // Lower Interchangeable Crowned Anvil + Acme Height Screw
    anvilGrp.position.set(tipX, -h * 0.5, 0);
    const sleeve = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.5, 5.5, 18, 18)), mats.lowerDie);
    sleeve.position.y = 2;
    const anvilStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.2, 16, 16)), mats.pin);
    anvilStem.position.y = 14;
    const anvilHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(7.2, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.45)), mats.jaw);
    anvilHead.position.y = 16;
    const heightWheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(6.5, 1.2, 10, 20)), mats.accent);
    heightWheel.rotation.x = Math.PI * 0.5;
    heightWheel.position.y = -13;
    anvilGrp.add(sleeve, anvilStem, anvilHead, heightWheel);

    // Sheet Panel resting between hammer and anvil
    const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(36, 1.2, 32)), mats.sheet);
    panel.position.set(tipX - 6, 1.5, 0);
    workGroup.add(panel);

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: 148,
      handle: {
        toolId,
        apply: (s, e) => {
          const strike = Math.abs(Math.sin(s * Math.PI * 8)) * 4.5;
          pistonGrp.position.y = 9.5 - strike + e * 14;
          headGrp.position.y = h * 0.5 + 4 + e * 18;
          anvilGrp.position.y = -h * 0.5 - e * 14;
        },
      },
    };
  }

  // =========================================================================
  // 7. ROTARY DRAW TUBE BENDER FRAME
  // =========================================================================
  if (toolId === 'rotary-draw-bender') {
    const isHyd = String(m.driveMode ?? 'manual-ratchet-lever') === 'hydraulic-ram-10t';
    const standGrp = new THREE.Group();
    const swingArmGrp = new THREE.Group();
    const dieGrp = new THREE.Group();
    root.add(standGrp, swingArmGrp, dieGrp);

    // Heavy Floor Pedestal Stand + Top Mounting Head
    const baseFoot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(42, 4, 42)), mats.lowerDie);
    baseFoot.position.set(0, -34, 0);
    const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12, 34, 12)), mats.housing);
    post.position.set(0, -16, 0);
    addEdges(baseFoot);
    addEdges(post);
    standGrp.add(baseFoot, post);

    // Twin Stationary Main Arm Plates + 0°–180° Degree Ring
    for (const py of [3, 15]) {
      const armPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(52, 3.5, 22)), mats.housing);
      armPlate.position.set(16, py, 0);
      addEdges(armPlate);
      standGrp.add(armPlate);
    }
    const degRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(15, 20, 32, 1, -Math.PI * 0.25, Math.PI * 1.1)), mats.accent);
    degRing.rotation.x = -Math.PI * 0.5;
    degRing.position.set(0, 17.2, 0);
    standGrp.add(degRing);

    // Main Hardened Pivot Pin
    const mainPin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.5, 3.5, 26, 18)), mats.pin);
    mainPin.position.set(0, 10, 0);
    standGrp.add(mainPin);

    // Rotary Draw Die + Follow Bar + Swinging Drive Arm (pivoting around Y at x=0, z=0!)
    swingArmGrp.position.set(0, 9, 0);
    const dieWheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(16, 16, 8.5, 28, 1, false, 0, Math.PI * 1.3)), mats.jaw);
    addEdges(dieWheel, 30);
    const followBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24, 7.5, 7)), mats.lowerDie);
    followBar.position.set(16, 0, 18);
    addEdges(followBar);
    const strap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(46, 3.2, 11)), mats.accent);
    strap.position.set(22, 8.5, 0);
    addEdges(strap);
    // Ratchet Handle OR Hydraulic Ram Cylinder
    const actuator = new THREE.Mesh(
      trackGeo(isHyd ? new THREE.CylinderGeometry(3.8, 3.8, 48, 16) : new THREE.CylinderGeometry(2.0, 2.0, 58, 14)),
      isHyd ? mats.spring : mats.pin
    );
    actuator.rotation.z = Math.PI * 0.5;
    actuator.position.set(44, 8.5, -10);
    swingArmGrp.add(dieWheel, followBar, strap, actuator);

    // Bent Tube Workpiece wrapping die
    const tubePts = [
      new THREE.Vector3(-18, 9, 17.5),
      new THREE.Vector3(0, 9, 17.5),
      new THREE.Vector3(12.5, 9, 12.5),
      new THREE.Vector3(17.5, 9, 0),
      new THREE.Vector3(17.5, 9, -22),
    ];
    const tubeGeo = trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tubePts), 32, 3.2, 14, false));
    const tubeMesh = new THREE.Mesh(tubeGeo, mats.tubeWork);
    workGroup.add(tubeMesh);

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: 148,
      handle: {
        toolId,
        apply: (s, e) => {
          swingArmGrp.rotation.y = -s * (Math.PI * 0.5);
          swingArmGrp.position.y = 9 + e * 18;
          standGrp.position.y = -e * 8;
        },
      },
    };
  }

  // =========================================================================
  // 8. H-FRAME HYDRAULIC SHOP PRESS
  // =========================================================================
  if (toolId === 'h-frame-press') {
    const clearW = Math.max(46, Math.min(72, Number(m.width ?? 600) * 0.088));
    const halfW = clearW * 0.5 + 4;
    const frameGrp = new THREE.Group();
    const cylGrp = new THREE.Group();
    const bolsterGrp = new THREE.Group();
    const ramGrp = new THREE.Group();
    root.add(frameGrp, cylGrp, bolsterGrp, ramGrp);

    // Twin Upright C-Channels + Anti-Tip Base Feet + Twin Crown Header Channels
    for (const sx of [-halfW, halfW]) {
      const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7, 108, 11)), mats.housing);
      col.position.set(sx, 0, 0);
      const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9, 6, 46)), mats.lowerDie);
      foot.position.set(sx, -52, 0);
      addEdges(col);
      addEdges(foot);
      frameGrp.add(col, foot);

      // Pin hole markers along upright (aligned with bolster pin at y = -19.7)
      for (const py of [-31.7, -19.7, -7.7, 4.3, 16.3]) {
        const hole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.7, 1.7, 12, 10)), mats.pin);
        hole.rotation.x = Math.PI * 0.5;
        hole.position.set(sx, py, 0);
        frameGrp.add(hole);
      }
    }

    for (const cz of [-7.5, 7.5]) {
      const crown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(clearW + 22, 12, 4.5)), mats.housing);
      crown.position.set(0, 48, cz);
      addEdges(crown);
      frameGrp.add(crown);
    }

    // Welded Cylinder Carrier Plate bridging underneath the Twin Crown Channels
    const mountPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24, 2.5, 19)), mats.lowerDie);
    mountPlate.position.set(0, 40.75, 0);
    addEdges(mountPlate);
    frameGrp.add(mountPlate);

    // Movable Twin-Channel Bolster Bed + 2× 4140 Bolster Support Pins (flush beneath bed)
    for (const cz of [-7.5, 7.5]) {
      const bBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(clearW + 22, 11, 4.5)), mats.lowerDie);
      bBeam.position.set(0, -12, cz);
      addEdges(bBeam);
      bolsterGrp.add(bBeam);
    }
    for (const sx of [-halfW, halfW]) {
      const bPin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.2, 2.2, 24, 14)), mats.accent);
      bPin.rotation.x = Math.PI * 0.5;
      bPin.position.set(sx, -19.7, 0);
      bolsterGrp.add(bPin);
    }
    // Arbor Press Heel Plates (flush on top of bolster beams at y = -6.5 .. -3.0)
    for (const ax of [-11.5, 11.5]) {
      const plate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13, 3.5, 16)), mats.jaw);
      plate.position.set(ax, -4.75, 0);
      addEdges(plate);
      bolsterGrp.add(plate);
    }

    // Hydraulic Cylinder Barrel (y = 26 .. 56) + Top Cap + Bottom Gland Collar (y = 23.75 .. 27.25)
    const cylBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(7.5, 7.5, 30, 22)), mats.accent);
    cylBody.position.set(0, 41, 0);
    addEdges(cylBody, 30);
    const topCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(8.2, 8.2, 2.5, 22)), mats.lowerDie);
    topCap.position.set(0, 56.5, 0);
    addEdges(topCap, 30);
    const glandCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(8.5, 8.5, 3.5, 22)), mats.lowerDie);
    glandCollar.position.set(0, 25.5, 0);
    addEdges(glandCollar, 30);

    // Hydraulic Manifold Stem + Liquid-Filled Tonnage Gauge (rigidly plumbed into cylinder top head above crown)
    const gaugeStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.1, 13, 12)), mats.pin);
    gaugeStem.rotation.z = Math.PI * 0.5;
    gaugeStem.position.set(10.0, 55.8, 0);
    const gaugeElbow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 3.0, 2.8)), mats.lowerDie);
    gaugeElbow.position.set(16.2, 55.8, 0);
    const gauge = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.2, 4.2, 2.2, 18)), mats.jaw);
    gauge.rotation.x = Math.PI * 0.5;
    gauge.position.set(16.2, 60.2, 0.4);
    addEdges(gauge, 30);
    cylGrp.add(cylBody, topCap, glandCollar, gaugeStem, gaugeElbow, gauge);

    // Chrome Hydraulic Ram Piston (local y = 22 .. 52; remains >= 14.75 units inside cylinder at full stroke)
    const ramPiston = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.2, 4.2, 30, 18)), mats.pin);
    ramPiston.position.set(0, 37, 0);
    // Hardened Press Nose (local y = 17.5 .. 22.0; travels down 13.5 units to kiss workpiece top at y = 4.0)
    const pressNose = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(6.0, 5.0, 4.5, 18)), mats.jaw);
    pressNose.position.set(0, 19.75, 0);
    addEdges(pressNose, 30);
    ramGrp.add(ramPiston, pressNose);

    // Workpiece bearing housing resting flush on arbor plates (y = -3.0 .. +4.0)
    const wp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(8.5, 8.5, 7, 22)), mats.sheet);
    wp.position.set(0, 0.5, 0);
    addEdges(wp, 30);
    workGroup.add(wp);

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: 162,
      handle: {
        toolId,
        apply: (s, e) => {
          cylGrp.position.y = e * 18;
          ramGrp.position.y = -s * 13.5 - e * 4;
          bolsterGrp.position.y = -e * 16;
        },
      },
    };
  }

  // =========================================================================
  // 9. WELD ROTARY POSITIONER / CHASSIS ROTISSERIE
  // =========================================================================
  if (toolId === 'weld-positioner') {
    const isRot = String(m.mode ?? 'bench-turntable') === 'chassis-rotisserie';
    const baseGrp = new THREE.Group();
    const tiltGrp = new THREE.Group();
    const spinGrp = new THREE.Group();
    root.add(baseGrp);

    if (!isRot) {
      // Heavy Box Base + Twin Tilt Trunnions
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(52, 12, 42)), mats.lowerDie);
      base.position.set(0, -24, 0);
      addEdges(base);
      baseGrp.add(base);
      for (const tx of [-20, 20]) {
        const ear = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5, 24, 16)), mats.housing);
        ear.position.set(tx, -6, 0);
        addEdges(ear);
        baseGrp.add(ear);
      }

      // Tilting Worm-Gear Cradle (set at 40° tilt for ergonomic TIG welding)
      tiltGrp.position.set(0, 4, 0);
      tiltGrp.rotation.x = 0.68;
      const gearbox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(22, 14, 22)), mats.housing);
      gearbox.position.set(0, -2, 0);
      addEdges(gearbox);
      const motor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.5, 5.5, 18, 16)), mats.lowerDie);
      motor.rotation.z = Math.PI * 0.5;
      motor.position.set(19, -2, 0);
      const groundBrush = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.5, 5.5, 4, 18)), mats.accent);
      groundBrush.position.set(0, -11, 0);
      tiltGrp.add(gearbox, motor, groundBrush);

      // Rotating Slotted Faceplate + 3-Jaw Weld Chuck + Workpiece Pipe Flange
      spinGrp.position.set(0, 12, 0);
      const plate = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(24, 24, 3.8, 32)), mats.jaw);
      addEdges(plate, 30);
      spinGrp.add(plate);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const slot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11, 4.2, 2.2)), mats.pin);
        slot.position.set(Math.cos(a) * 14, 0, Math.sin(a) * 14);
        slot.rotation.y = -a;
        spinGrp.add(slot);
      }
      const chuck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(10, 10, 6, 24)), mats.accent);
      chuck.position.y = 4.5;
      addEdges(chuck, 30);
      spinGrp.add(chuck);

      const pipeWork = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(6.5, 6.5, 22, 22, 1, true)), mats.tubeWork);
      pipeWork.position.y = 18;
      spinGrp.add(pipeWork);
      tiltGrp.add(spinGrp);
      root.add(tiltGrp);
    } else {
      // Counterbalanced Chassis Rotisserie (Twin Stands + Rotating Frame Bar)
      for (const sx of [-48, 48]) {
        const baseT = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10, 5, 44)), mats.lowerDie);
        baseT.position.set(sx, -28, 0);
        const mast = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8, 52, 8)), mats.housing);
        mast.position.set(sx, -2, 0);
        const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.5, 5.5, 12, 18)), mats.accent);
        hub.rotation.z = Math.PI * 0.5;
        hub.position.set(sx, 16, 0);
        addEdges(baseT);
        addEdges(mast);
        baseGrp.add(baseT, mast, hub);
      }
      spinGrp.position.set(0, 16, 0);
      const spineBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(92, 4.5, 4.5)), mats.pin);
      const chassisFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(74, 18, 30)), mats.sheet);
      chassisFrame.position.y = -4;
      addEdges(chassisFrame);
      spinGrp.add(spineBar, chassisFrame);
      root.add(spinGrp);
    }

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: 145,
      handle: {
        toolId,
        apply: (s, e) => {
          if (!isRot) {
            spinGrp.rotation.y = s * Math.PI * 4;
            tiltGrp.rotation.x = 0.35 + Math.sin(s * Math.PI) * 0.55;
            spinGrp.position.y = 12 + e * 16;
          } else {
            spinGrp.rotation.x = s * Math.PI * 2;
            spinGrp.position.y = 16 + e * 14;
          }
        },
      },
    };
  }

  // =========================================================================
  // 10. BENCHTOP COMPOUND LEVER PLATE SHEAR
  // =========================================================================
  if (toolId === 'bench-lever-shear') {
    const frameGrp = new THREE.Group();
    const upperBladePivot = new THREE.Group();
    const leverPivot = new THREE.Group();
    root.add(frameGrp, upperBladePivot, leverPivot);

    // Base Foot + Twin Offset Throat Cheek Plates + Fixed Lower D2 Blade
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(66, 5, 28)), mats.lowerDie);
    base.position.set(0, -24, 0);
    addEdges(base);
    const cheek = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(58, 36, 7)), mats.housing);
    cheek.position.set(-2, -4, -5);
    addEdges(cheek);
    const lowerBlade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(36, 7, 3.2)), mats.jaw);
    lowerBlade.position.set(4, -8, 0.5);
    addEdges(lowerBlade);
    const holdDown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8, 12, 6)), mats.accent);
    holdDown.position.set(22, -2, 6);
    addEdges(holdDown);
    frameGrp.add(base, cheek, lowerBlade, holdDown);

    // Main Pivot Pin
    const mainPin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.2, 16, 16)), mats.pin);
    mainPin.rotation.x = Math.PI * 0.5;
    mainPin.position.set(-16, -6, 0);
    frameGrp.add(mainPin);

    // Pivoting Upper Blade Carrier + Raked D2 Upper Shear Blade
    upperBladePivot.position.set(-16, -6, 3.8);
    const carrier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(44, 12, 4.5)), mats.housing);
    carrier.position.set(18, 6, 0);
    addEdges(carrier);
    const upperBlade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(36, 7, 3.2)), mats.jaw);
    upperBlade.position.set(20, 1, -0.5);
    upperBlade.rotation.z = 0.14;
    addEdges(upperBlade);
    upperBladePivot.add(carrier, upperBlade);

    // Compound Operating Lever + Linkage Bar
    leverPivot.position.set(16, 12, 5);
    const linkBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5, 18, 3)), mats.accent);
    linkBar.position.set(-6, -8, 1);
    const handleShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.0, 2.0, 62, 14)), mats.pin);
    handleShaft.position.set(0, 31, 0);
    const grip = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.0, 3.0, 16, 14)), mats.accent);
    grip.position.set(0, 56, 0);
    leverPivot.add(linkBar, handleShaft, grip);

    // Steel Plate Strip being sheared
    const plate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(44, 2.2, 24)), mats.sheet);
    plate.position.set(8, -3.5, 12);
    workGroup.add(plate);

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: 145,
      handle: {
        toolId,
        apply: (s, e) => {
          leverPivot.rotation.z = -0.15 - s * 1.05;
          upperBladePivot.rotation.z = 0.22 - s * 0.34;
          upperBladePivot.position.z = 3.8 + e * 14;
          leverPivot.position.z = 5 + e * 24;
        },
      },
    };
  }

  // =========================================================================
  // 11. MODULAR FIXTURE & WELDING TABLE (TORSION BOX)
  // =========================================================================
  if (toolId === 'fixture-welding-table') {
    const l = Math.max(76, Math.min(116, Number(m.length ?? 1200) * 0.078));
    const w = Math.max(50, Math.min(76, Number(m.width ?? 800) * 0.078));
    const legsGrp = new THREE.Group();
    const ribsGrp = new THREE.Group();
    const topGrp = new THREE.Group();
    const clampsGrp = new THREE.Group();
    root.add(legsGrp, ribsGrp, topGrp, clampsGrp);

    // 4× Heavy 80×80 RHS Legs + M20 Leveling Feet
    for (const lx of [-l * 0.42, l * 0.42]) {
      for (const lz of [-w * 0.4, w * 0.4]) {
        const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.5, 44, 5.5)), mats.lowerDie);
        leg.position.set(lx, -28, lz);
        const foot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.5, 4.5, 2.2, 16)), mats.accent);
        foot.position.set(lx, -51, lz);
        addEdges(leg);
        legsGrp.add(leg, foot);
      }
    }

    // Internal Egg-Crate Interlocking Torsion Box Ribs + Perimeter Aprons
    for (let i = -2; i <= 2; i++) {
      const lRib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(l - 4, 8, 1.8)), mats.lowerDie);
      lRib.position.set(0, -4, (i / 2.2) * (w * 0.45));
      ribsGrp.add(lRib);
    }
    for (let j = -3; j <= 3; j++) {
      const cRib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 8, w - 4)), mats.lowerDie);
      cRib.position.set((j / 3.2) * (l * 0.46), -4, 0);
      ribsGrp.add(cRib);
    }
    // Perimeter side aprons
    for (const az of [-w * 0.5, w * 0.5]) {
      const apron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(l, 9, 2.2)), mats.housing);
      apron.position.set(0, -4, az);
      addEdges(apron);
      ribsGrp.add(apron);
    }
    for (const ax of [-l * 0.5, l * 0.5]) {
      const apron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 9, w)), mats.housing);
      apron.position.set(ax, -4, 0);
      addEdges(apron);
      ribsGrp.add(apron);
    }

    // Laser-Cut Perforated Top Plate (with instanced Ø16 hole grid caps!)
    const topPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(l, 2.8, w)), mats.housing);
    topPlate.position.set(0, 1.8, 0);
    addEdges(topPlate);
    topGrp.add(topPlate);

    const cols = 10;
    const rows = 6;
    const holeGeo = trackGeo(new THREE.CylinderGeometry(1.25, 1.25, 3.0, 10));
    const holes = new THREE.InstancedMesh(holeGeo, mats.pin, cols * rows);
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        dummy.position.set(
          -l * 0.44 + (c / (cols - 1)) * l * 0.88,
          1.85,
          -w * 0.4 + (r / (rows - 1)) * w * 0.8
        );
        dummy.updateMatrix();
        holes.setMatrixAt(idx++, dummy.matrix);
      }
    }
    holes.instanceMatrix.needsUpdate = true;
    holes.computeBoundingSphere();
    topGrp.add(holes);

    // Modular Fixture Kit (2× 90° Squares, 2× Inserta F-Clamps, Weld Frame Workpiece)
    for (const sx of [-24, 24]) {
      const sqV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3, 14, 14)), mats.accent);
      sqV.position.set(sx, 10, -14);
      addEdges(sqV);
      clampsGrp.add(sqV);
    }
    const clampPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.4, 1.4, 22, 12)), mats.pin);
    clampPost.position.set(-14, 13, 14);
    const clampArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16, 2.5, 3)), mats.jaw);
    clampArm.position.set(-6, 18, 14);
    const clampScrew = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.1, 12, 10)), mats.accent);
    clampScrew.position.set(0, 14, 14);
    clampsGrp.add(clampPost, clampArm, clampScrew);

    const weldPart = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(44, 6, 20)), mats.sheet);
    weldPart.position.set(0, 6.5, 0);
    workGroup.add(weldPart);

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: 162,
      handle: {
        toolId,
        apply: (s, e) => {
          topGrp.position.y = e * 18;
          ribsGrp.position.y = 0;
          legsGrp.position.y = -e * 14;
          clampsGrp.position.y = e * 30;
          clampArm.position.y = 18 - s * 4.5;
          clampScrew.position.y = 14 - s * 4.5;
        },
      },
    };
  }

  // =========================================================================
  // 12. LATHE BALL-TURNING ATTACHMENT
  // =========================================================================
  if (toolId === 'lathe-ball-turner') {
    const ballR = Math.max(9, Math.min(18, Number(m.maxBall ?? 50) * 0.28));
    const baseGrp = new THREE.Group();
    const turretGrp = new THREE.Group();
    root.add(baseGrp, turretGrp);

    const slideBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(56, 8, 42)), mats.lowerDie);
    slideBase.position.set(0, -18, 0);
    addEdges(slideBase);
    const bronzeBush = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(10.5, 10.5, 11, 24)), mats.accent);
    bronzeBush.position.set(0, -12, 0);
    addEdges(bronzeBush, 30);
    baseGrp.add(slideBase, bronzeBush);

    turretGrp.position.set(0, -4, 0);
    const turretHub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(9.5, 9.5, 12, 24)), mats.housing);
    addEdges(turretHub, 30);
    const swingArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(ballR + 24, 7, 12)), mats.housing);
    swingArm.position.set((ballR + 14) * 0.5, 6, 0);
    addEdges(swingArm);
    const toolPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9, 22, 10)), mats.jaw);
    toolPost.position.set(ballR + 12, 14, 0);
    addEdges(toolPost);
    const insertTip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.6, 8, 4)), mats.accent);
    insertTip.rotation.z = Math.PI * 0.5;
    insertTip.position.set(ballR + 4, 22, 0);
    const handle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.2, 2.2, 42, 14)), mats.pin);
    handle.rotation.z = Math.PI * 0.5;
    handle.position.set(-24, 0, 0);
    turretGrp.add(turretHub, swingArm, toolPost, insertTip, handle);

    const chuckBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(ballR * 0.42, ballR * 0.42, 34, 20)), mats.pin);
    chuckBar.rotation.z = Math.PI * 0.5;
    chuckBar.position.set(-ballR - 14, 18, 0);
    const sphere = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(ballR, 28, 20)), mats.tubeWork);
    sphere.position.set(0, 18, 0);
    workGroup.add(chuckBar, sphere);

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: 122,
      handle: {
        toolId: 'lathe-ball-turner',
        apply: (s, e) => {
          turretGrp.rotation.y = -Math.PI * 0.45 + s * Math.PI * 0.9;
          turretGrp.position.y = -4 + e * 14;
          baseGrp.position.y = -e * 12;
        },
      },
    };
  }

  // =========================================================================
  // 13. LIVE-AXLE NARROWING & ALIGNMENT JIG
  // =========================================================================
  if (toolId === 'axle-narrowing-jig') {
    const halfW = Math.max(44, Math.min(62, Number(m.flangeW ?? 1350) * 0.038));
    const barR = Math.max(2.2, Math.min(3.8, Number(m.barDia ?? 38.1) * 0.07));
    const tubeR = Math.max(4.5, Math.min(7.5, Number(m.tubeOd ?? 76.2) * 0.08));

    const frameGrp = new THREE.Group();
    const barGrp = new THREE.Group();
    const pucksGrp = new THREE.Group();
    const axleGrp = new THREE.Group();
    root.add(frameGrp, barGrp, pucksGrp, axleGrp);

    // Base RHS Spine Rail + Feet
    const spine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(halfW * 2 + 26, 8, 12)), mats.lowerDie);
    spine.position.set(0, -24, 0);
    addEdges(spine);
    frameGrp.add(spine);

    for (const fx of [-halfW - 6, halfW + 6]) {
      const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10, 4, 34)), mats.lowerDie);
      foot.position.set(fx, -28, 0);
      addEdges(foot);
      const tower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8, 36, 12)), mats.housing);
      tower.position.set(fx * 0.92, -4, 0);
      addEdges(tower);
      const vBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9, 10, 14)), mats.jaw);
      vBlock.position.set(fx * 0.92, 12, 0);
      addEdges(vBlock);
      frameGrp.add(foot, tower, vBlock);
    }

    // Center Diff Cradle & Pinion Angle Indexing Bracket
    const cradle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(20, 22, 16)), mats.housing);
    cradle.position.set(0, -10, 0);
    addEdges(cradle);
    const pinionPad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14, 14, 6)), mats.accent);
    pinionPad.position.set(0, 12, 18);
    addEdges(pinionPad);
    frameGrp.add(cradle, pinionPad);

    // Full-Length Ground 4140 Alignment Bar
    const alignBar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(barR, barR, halfW * 2 + 34, 24)),
      mats.pin
    );
    alignBar.rotation.z = Math.PI * 0.5;
    alignBar.position.set(0, 12, 0);
    addEdges(alignBar, 32);
    barGrp.add(alignBar);

    // Machined Carrier Centering Pucks (×2) + Outer Bearing Flange Pucks (×2)
    for (const cx of [-13, 13]) {
      const cPuck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(6.8, 6.8, 5.5, 24)), mats.accent);
      cPuck.rotation.z = Math.PI * 0.5;
      cPuck.position.set(cx, 12, 0);
      addEdges(cPuck, 30);
      pucksGrp.add(cPuck);
    }
    for (const ex of [-halfW + 6, halfW - 6]) {
      const ePuck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(7.4, 7.4, 7.5, 24)), mats.jaw);
      ePuck.rotation.z = Math.PI * 0.5;
      ePuck.position.set(ex, 12, 0);
      addEdges(ePuck, 30);
      pucksGrp.add(ePuck);
    }

    // Live-Axle Housing Workpiece (Pumpkin + Left/Right Tubes + Weld-On Flange Ends)
    const pumpkin = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(14, 22, 18)), mats.tubeWork);
    pumpkin.position.set(0, 12, 0);
    const pinionSnout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.5, 7, 14, 18)), mats.tubeWork);
    pinionSnout.rotation.x = Math.PI * 0.5;
    pinionSnout.position.set(0, 12, 11);
    axleGrp.add(pumpkin, pinionSnout);

    for (const side of [-1, 1]) {
      const tubeLen = halfW - 18;
      const tube = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(tubeR, tubeR, tubeLen, 20)),
        mats.tubeWork
      );
      tube.rotation.z = Math.PI * 0.5;
      tube.position.set(side * (12 + tubeLen * 0.5), 12, 0);
      const flange = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(tubeR * 1.45, tubeR * 1.45, 3.2, 20)),
        mats.sheet
      );
      flange.rotation.z = Math.PI * 0.5;
      flange.position.set(side * (halfW - 4), 12, 0);
      axleGrp.add(tube, flange);
    }
    workGroup.add(axleGrp);

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: 165,
      handle: {
        toolId: 'axle-narrowing-jig',
        apply: (s, e) => {
          // Stroke tests smooth sliding extraction of the ground alignment bar!
          barGrp.position.x = s * 28;
          barGrp.position.y = e * 22;
          pucksGrp.position.y = e * 12;
          axleGrp.position.y = e * 6;
          frameGrp.position.y = -e * 12;
        },
      },
    };
  }

  // =========================================================================
  // 14. DEEP-THROAT LOUVRE PRESS FRAME
  // =========================================================================
  const throatScale = Math.max(46, Math.min(72, Number(m.throat ?? 760) * 0.072));
  const spineH = Math.max(13, Math.min(20, Number(m.spineD ?? 200) * 0.08));

  const cFrameGrp = new THREE.Group();
  const ramGrp = new THREE.Group();
  const lowerDieGrp = new THREE.Group();
  root.add(cFrameGrp, ramGrp, lowerDieGrp);

  // Boxed Deep-Throat C-Frame Extrusion (Twin-plate + perimeter flange look)
  const cShape = new THREE.Shape();
  const xBack = -throatScale * 0.62;
  const xTip = throatScale * 0.45;
  const yBot = -28;
  const yTop = 32;
  cShape.moveTo(xBack, yBot);
  cShape.lineTo(xTip, yBot);
  cShape.lineTo(xTip, yBot + spineH);
  cShape.lineTo(xBack + spineH + 6, yBot + spineH);
  cShape.lineTo(xBack + spineH + 6, yTop - spineH);
  cShape.lineTo(xTip, yTop - spineH);
  cShape.lineTo(xTip, yTop);
  cShape.lineTo(xBack, yTop);
  cShape.closePath();

  const cGeo = trackGeo(
    new THREE.ExtrudeGeometry(cShape, {
      depth: 14,
      bevelEnabled: true,
      bevelThickness: 0.7,
      bevelSize: 0.6,
      bevelSegments: 2,
    })
  );
  cGeo.translate(0, 0, -7);
  const cMesh = new THREE.Mesh(cGeo, mats.housing);
  addEdges(cMesh, 28);
  cFrameGrp.add(cMesh);

  // Pedestal Base Plate
  const basePlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(throatScale * 0.85, 4.5, 34)), mats.lowerDie);
  basePlate.position.set(-8, yBot - 2.5, 0);
  addEdges(basePlate);
  cFrameGrp.add(basePlate);

  // Hydraulic Cylinder + Twin Guide Posts + Upper Male Louvre Punch
  const dieX = xTip - 8;
  const ramBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(7.2, 7.2, 22, 20)), mats.accent);
  ramBody.position.set(dieX, yTop + 10, 0);
  addEdges(ramBody, 30);
  cFrameGrp.add(ramBody);

  const ramRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.2, 28, 16)), mats.pin);
  ramRod.position.set(dieX, yTop - spineH + 2, 0);
  const upperShoe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16, 4.5, 20)), mats.jaw);
  upperShoe.position.set(dieX, yTop - spineH - 13, 0);
  addEdges(upperShoe);
  const malePunch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7, 6.5, 14)), mats.accent);
  malePunch.position.set(dieX, yTop - spineH - 17, 0);
  addEdges(malePunch);
  const retSpringL = makeCoilSpringMesh(2.2, 12, 6, 0.55, mats.spring, trackGeo);
  retSpringL.position.set(dieX, yTop - spineH - 12, -8);
  const retSpringR = makeCoilSpringMesh(2.2, 12, 6, 0.55, mats.spring, trackGeo);
  retSpringR.position.set(dieX, yTop - spineH - 12, 8);
  ramGrp.add(ramRod, upperShoe, malePunch, retSpringL, retSpringR);

  // Lower Female Die Bolster + Twin Guide Posts
  const lowerBolster = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18, 7, 22)), mats.lowerDie);
  lowerBolster.position.set(dieX, yBot + spineH + 3.5, 0);
  addEdges(lowerBolster);
  const femaleDie = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11, 5, 15)), mats.jaw);
  femaleDie.position.set(dieX, yBot + spineH + 9, 0);
  addEdges(femaleDie);
  for (const gz of [-8.5, 8.5]) {
    const gPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.4, 1.4, 24, 12)), mats.pin);
    gPost.position.set(dieX - 5, yBot + spineH + 14, gz);
    lowerDieGrp.add(gPost);
  }
  lowerDieGrp.add(lowerBolster, femaleDie);

  // Bonnet Sheet Panel passing through the deep throat
  const bonnetSheet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(throatScale * 0.95, 1.2, 38)), mats.sheet);
  bonnetSheet.position.set(xTip - throatScale * 0.34, yBot + spineH + 12.2, 0);
  workGroup.add(bonnetSheet);

  return {
    group: root,
    sheetMesh: workGroup,
    spanDist: 148,
    handle: {
      toolId: 'louvre-press-frame',
      apply: (s, e) => {
        ramGrp.position.y = -s * 9.5 + e * 16;
        lowerDieGrp.position.y = -e * 10;
        workGroup.position.y = e * 6;
      },
    },
  };
}
