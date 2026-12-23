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
  cardboard?: THREE.MeshStandardMaterial;
  scissorPlastic?: THREE.MeshStandardMaterial;
  sharpieInk?: THREE.MeshStandardMaterial;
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
  // 0. CARTRIDGE C-FRAME PRESS / HOLDER (TOOL 01 FOR TOOLS 02–04)
  // =========================================================================
  if (toolId === 'cartridge-c-frame') {
    const driveStyle = String(m.driveStyle ?? 'hand-lever');
    const isFootPedal = driveStyle === 'foot-pedal';
    const throat = Math.max(28, Math.min(76, Number(m.throat ?? 115) * 0.34));
    const spineD = Math.max(24, Math.min(46, Number(m.spineDepth ?? 100) * 0.34));
    const plateT = Math.max(3.6, Math.min(8.5, Number(m.plateT ?? 12) * 0.34));
    const cartW = Math.max(15, Math.min(22, Number(m.cartW ?? 38) * 0.42));
    const clevisGap = Math.max(9.5, Math.min(15, Number(m.clevisGap ?? 22.6) * 0.44));
    const pinR = Math.max(2.0, Math.min(3.5, Number(m.pinDia ?? 9.52) * 0.24));
    const handleL = Math.max(58, Math.min(110, Number(m.handleL ?? 460) * 0.16));

    const xSpineOuter = -(throat + spineD) * 0.5;
    const xBackWall = xSpineOuter + spineD;
    const xMouth = xBackWall + throat;
    const xCart = xMouth - cartW * 0.54;
    const xJawTip = xCart + cartW * 0.58;

    const frameGrp = new THREE.Group();
    const leftCheekGrp = new THREE.Group();
    const rightCheekGrp = new THREE.Group();
    const upperCartGrp = new THREE.Group();
    const lowerCartGrp = new THREE.Group();
    const pinsGrp = new THREE.Group();
    const rockerGrp = new THREE.Group();
    const pedalGrp = new THREE.Group();
    const rodGrp = new THREE.Group();
    const springGrp = new THREE.Group();
    root.add(frameGrp, leftCheekGrp, rightCheekGrp, upperCartGrp, lowerCartGrp, pinsGrp, rockerGrp, pedalGrp, rodGrp, springGrp);
    if (isFootPedal) {
      root.position.y = 22;
    }

    // Twin C-Frame Cheek Plate Profile (ExtrudeGeometry)
    const cShape = new THREE.Shape();
    cShape.moveTo(xSpineOuter, -44);
    cShape.lineTo(xJawTip, -44);
    cShape.lineTo(xJawTip, -21);
    cShape.lineTo(xBackWall + 8, -21);
    cShape.quadraticCurveTo(xBackWall, -21, xBackWall, -13);
    cShape.lineTo(xBackWall, 15);
    cShape.quadraticCurveTo(xBackWall, 23, xBackWall + 8, 23);
    cShape.lineTo(xJawTip, 23);
    cShape.lineTo(xJawTip, 45);
    cShape.lineTo(xCart - 2, 45);
    cShape.lineTo(xCart - 6, 49);
    cShape.lineTo(xCart - 22, 49);
    cShape.lineTo(xSpineOuter + 6, 44);
    cShape.lineTo(xSpineOuter, 38);
    cShape.closePath();

    // Lower anvil pin bore & upper rocker cam pivot bore
    const lowHole = new THREE.Path();
    lowHole.absarc(xCart, -25.5, pinR, 0, Math.PI * 2, true);
    cShape.holes.push(lowHole);

    const rockerPivotX = xCart - 12;
    const rockerPivotY = 41;
    const pivHole = new THREE.Path();
    pivHole.absarc(rockerPivotX, rockerPivotY, pinR * 0.95, 0, Math.PI * 2, true);
    cShape.holes.push(pivHole);

    const cheekGeo = trackGeo(
      new THREE.ExtrudeGeometry(cShape, {
        depth: plateT,
        bevelEnabled: true,
        bevelThickness: 0.35,
        bevelSize: 0.25,
        bevelSegments: 2,
      })
    );
    cheekGeo.translate(0, 0, -plateT * 0.5);

    const cheekZOff = clevisGap * 0.5 + plateT * 0.5;
    const leftCheek = new THREE.Mesh(cheekGeo, mats.housing);
    addEdges(leftCheek);
    leftCheekGrp.position.z = -cheekZOff;
    leftCheekGrp.add(leftCheek);

    const rightCheek = new THREE.Mesh(cheekGeo, mats.housing);
    addEdges(rightCheek);
    rightCheekGrp.position.z = cheekZOff;
    rightCheekGrp.add(rightCheek);

    // Internal Spine Spacer + Throat Backing Block (sets exact clevisGap between plates)
    const spineSpacer = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(spineD - 3, 84, clevisGap)),
      mats.lowerDie
    );
    spineSpacer.position.set(xSpineOuter + spineD * 0.5, 0, 0);
    addEdges(spineSpacer);

    const lowerBlockSpacer = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(Math.max(8, xCart - cartW * 0.55 - xBackWall), 19, clevisGap)),
      mats.lowerDie
    );
    lowerBlockSpacer.position.set(xBackWall + (xCart - cartW * 0.55 - xBackWall) * 0.5, -34.5, 0);
    addEdges(lowerBlockSpacer);
    frameGrp.add(spineSpacer, lowerBlockSpacer);

    // Mounting Baseplate or Floor Pedestal Stand
    const baseW = xJawTip - xSpineOuter + 24;
    const baseMidX = (xJawTip + xSpineOuter) * 0.5;
    if (isFootPedal) {
      const benchCap = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(baseW, 5, clevisGap + plateT * 2 + 16)),
        mats.lowerDie
      );
      benchCap.position.set(baseMidX, -46.5, 0);
      addEdges(benchCap);

      const pedestalCol = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(22, 62, 22)),
        mats.housing
      );
      pedestalCol.position.set(xSpineOuter + spineD * 0.65, -80, 0);
      addEdges(pedestalCol);

      const colBrace = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(28, 4.5, 16)),
        mats.lowerDie
      );
      colBrace.rotation.z = 0.65;
      colBrace.position.set(xSpineOuter + spineD * 0.65 + 14, -56, 0);
      addEdges(colBrace);

      const floorPlate = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(baseW + 24, 5, 58)),
        mats.lowerDie
      );
      floorPlate.position.set(baseMidX + 4, -113.5, 0);
      addEdges(floorPlate);
      frameGrp.add(benchCap, pedestalCol, colBrace, floorPlate);

      // Seesaw 1st-class Foot Pedal + Vertical Pushrod behind spine
      const pedHingeX = xCart - 26;
      const pedHingeY = -106;
      pedalGrp.position.set(pedHingeX, pedHingeY, 0);
      const pedBeam = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(62, 4.5, 10)),
        mats.accent
      );
      pedBeam.position.set(8, 0, 0);
      addEdges(pedBeam);
      const pedPad = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(22, 3, 18)),
        mats.jaw
      );
      pedPad.position.set(32, 3, 0);
      addEdges(pedPad);
      const pedPin = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(2.2, 2.2, 18, 16)),
        mats.pin
      );
      pedPin.rotation.x = Math.PI * 0.5;
      pedalGrp.add(pedBeam, pedPad, pedPin);

      // Vertical Pull/Pushrod connecting rear of foot pedal (-20 from pedHingeX) up to rear tail of upper rocker
      const rodX = rockerPivotX - 15;
      const rodLen = 148;
      rodGrp.position.set(rodX, -106 + rodLen * 0.5, 0);
      const pushRod = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(2.1, 2.1, rodLen, 14)),
        mats.pin
      );
      rodGrp.add(pushRod);
    } else {
      const benchBase = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(baseW, 6, clevisGap + plateT * 2 + 24)),
        mats.lowerDie
      );
      benchBase.position.set(baseMidX, -47, 0);
      addEdges(benchBase);
      frameGrp.add(benchBase);

      for (const bx of [xSpineOuter + 4, xJawTip - 2]) {
        for (const bz of [-(clevisGap * 0.5 + plateT + 7), clevisGap * 0.5 + plateT + 7]) {
          const bolt = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(2.4, 2.4, 3.2, 6)),
            mats.pin
          );
          bolt.position.set(bx, -42.5, bz);
          frameGrp.add(bolt);
        }
      }
    }

    // Matched Drop-In Cartridge Preview (Lower & Upper Cartridge Housings + Jaws + Quick-Pins)
    const cartDepth3D = clevisGap - 0.8;
    const lowBody = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(cartW, 17, cartDepth3D)),
      mats.jaw
    );
    lowBody.position.set(xCart, -11.5, 0);
    addEdges(lowBody);
    const lowTang = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(cartW * 0.48, 8.5, cartDepth3D)),
      mats.jaw
    );
    lowTang.position.set(xCart, -24.2, 0);
    addEdges(lowTang);
    const lowJawPad = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(cartW * 0.72, 2.2, cartDepth3D - 1.2)),
      mats.accent
    );
    lowJawPad.position.set(xCart + cartW * 0.08, -1.9, 0);
    addEdges(lowJawPad);
    lowerCartGrp.add(lowBody, lowTang, lowJawPad);

    const upBody = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(cartW, 17, cartDepth3D)),
      mats.jaw
    );
    upBody.position.set(xCart, 13.5, 0);
    addEdges(upBody);
    const upTang = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(cartW * 0.48, 9, cartDepth3D)),
      mats.jaw
    );
    upTang.position.set(xCart, 26.5, 0);
    addEdges(upTang);
    const upRamCap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(cartW * 0.58, 4.5, cartDepth3D - 0.6)),
      mats.pin
    );
    upRamCap.position.set(xCart, 32.8, 0);
    addEdges(upRamCap);
    const upJawPad = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(cartW * 0.72, 2.2, cartDepth3D - 1.2)),
      mats.accent
    );
    upJawPad.position.set(xCart + cartW * 0.08, 3.9, 0);
    addEdges(upJawPad);

    // Upper quick-release cartridge clevis pin (moves down with upper cartridge!)
    const pinLen = clevisGap + plateT * 2 + 8;
    const upCartPin = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(pinR, pinR, pinLen, 18)),
      mats.pin
    );
    upCartPin.rotation.x = Math.PI * 0.5;
    upCartPin.position.set(xCart, 26.5, 0);
    upperCartGrp.add(upBody, upTang, upRamCap, upJawPad, upCartPin);

    // Lower quick-release clevis pin + upper rocker cross-pin
    const lowCartPin = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(pinR, pinR, pinLen, 18)),
      mats.pin
    );
    lowCartPin.rotation.x = Math.PI * 0.5;
    lowCartPin.position.set(xCart, -25.5, 0);

    const rockerPivotPin = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(pinR * 0.92, pinR * 0.92, pinLen, 18)),
      mats.pin
    );
    rockerPivotPin.rotation.x = Math.PI * 0.5;
    rockerPivotPin.position.set(rockerPivotX, rockerPivotY, 0);
    pinsGrp.add(lowCartPin, rockerPivotPin);

    // Compound Toggle Rocker Cam & Lever Handle
    rockerGrp.position.set(rockerPivotX, rockerPivotY, 0);
    const rockerBody = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(30, 8.5, cartDepth3D - 0.4)),
      mats.accent
    );
    rockerBody.position.set(-1, 0, 0);
    addEdges(rockerBody);

    const rockerNose = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(3.8, 3.8, cartDepth3D - 0.6, 18)),
      mats.pin
    );
    rockerNose.rotation.x = Math.PI * 0.5;
    rockerNose.position.set(12, -2.5, 0);
    rockerGrp.add(rockerBody, rockerNose);

    if (!isFootPedal) {
      // Overhead / forward-swept compound hand lever arm (pulls down toward +X operator)
      const leverAngle = 0.72; // ~41 deg above +X
      const leverBar = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(2.1, 2.4, handleL, 16)),
        mats.pin
      );
      leverBar.rotation.z = -(Math.PI * 0.5 - leverAngle);
      leverBar.position.set(
        Math.cos(leverAngle) * handleL * 0.5,
        Math.sin(leverAngle) * handleL * 0.5,
        0
      );
      const grip = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(3.2, 3.2, 18, 16)),
        mats.accent
      );
      grip.rotation.z = -(Math.PI * 0.5 - leverAngle);
      grip.position.set(
        Math.cos(leverAngle) * (handleL - 7),
        Math.sin(leverAngle) * (handleL - 7),
        0
      );
      rockerGrp.add(leverBar, grip);
    }

    // Rear Return Coil Spring anchored between spine top and rocker tail
    const springBaseH = 19;
    const returnSpring = makeCoilSpringMesh(3.4, springBaseH, 6, 0.85, mats.spring, trackGeo);
    returnSpring.position.set(rockerPivotX - 15, 22, 0);
    springGrp.add(returnSpring);

    // Sheet Metal Flange Workpiece seated in the throat (between jaw faces y = -0.8 .. +0.8)
    const sheetStrip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(throat + 18, 1.6, 36)),
      mats.sheet
    );
    sheetStrip.position.set(xCart + 14, 0, 0);
    addEdges(sheetStrip);
    const flangeLip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.6, 14, 36)),
      mats.sheet
    );
    flangeLip.position.set(xCart + 14 + (throat + 18) * 0.5 - 0.8, 6.2, 0);
    addEdges(flangeLip);
    workGroup.add(sheetStrip, flangeLip);

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: isFootPedal ? 195 : 155,
      handle: {
        toolId: 'cartridge-c-frame',
        apply: (s, e) => {
          const cs = Math.max(0, Math.min(1, s));
          // Upper jaw closes 2.0 units onto sheet (+3.0 -> +1.0, flush on +0.8 sheet top)
          const ramDrop = cs * 2.0;
          const rockerAng = cs * 0.17; // +12 * sin(0.17) = 2.03 units nose drop

          leftCheekGrp.position.z = -cheekZOff - e * 18;
          rightCheekGrp.position.z = cheekZOff + e * 18;

          upperCartGrp.position.y = -ramDrop + e * 16;
          lowerCartGrp.position.y = -e * 12;
          pinsGrp.position.z = e * 28;

          rockerGrp.rotation.z = -rockerAng;
          rockerGrp.position.y = rockerPivotY + e * 24;

          if (isFootPedal) {
            pedalGrp.rotation.z = -cs * 0.14;
            pedalGrp.position.y = -106 - e * 12;
            rodGrp.position.y = -106 + 74 + cs * 2.55;
            rodGrp.position.x = rockerPivotX - 15 - e * 18;
          }

          // Rear rocker tail (-15 from pivot) rises +15 * sin(rockerAng), extending spring upward
          const springStretch = 15 * Math.sin(rockerAng);
          returnSpring.scale.y = (springBaseH + springStretch) / springBaseH;
          springGrp.position.y = e * 10;

          workGroup.position.x = e * 26;
        },
      },
    };
  }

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
          const topIdlerR = mode === 'contact-wheel' ? contactR : mode === 'small-wheel' ? 4.2 : 6.2;
          driveWheel.rotation.z = -spin;
          trackWheel.rotation.z = -spin * (driveR / 10.5);
          upperIdler.rotation.z = -spin * (driveR / Math.max(4, topIdlerR));
          lowerIdler.rotation.z = -spin * (driveR / (mode === 'small-wheel' ? 4.2 : 6.2));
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

    // Twin Guide Posts + Return Springs spanning exact gap from base top (-23) to bushing underside (+22)
    const baseTopY = -23;
    const bushCenterY = 28;
    const bushHeight = 12;
    const bushBottomY = bushCenterY - bushHeight * 0.5; // +22
    const springWireR = 0.9;
    const springRestSpan = bushBottomY - baseTopY; // 45.0 exact outer-to-outer span at rest
    const springRestLen = springRestSpan - 2 * springWireR; // 43.2 centerline height
    const springMeshes: THREE.Mesh[] = [];
    for (const sx of [-postX, postX]) {
      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.2, 66, 16)), mats.pin);
      post.position.set(sx, 7, 0);
      lowerGroup.add(post);

      const spring = makeCoilSpringMesh(5.5, springRestLen, 9, springWireR, mats.spring, trackGeo);
      spring.position.set(sx, baseTopY + springWireR, 0);
      lowerGroup.add(spring);
      springMeshes.push(spring);

      const bush = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.8, 5.8, bushHeight, 16)), mats.accent);
      bush.position.set(sx, bushCenterY, 0);
      addEdges(bush, 30);
      upperGroup.add(bush);
    }

    // Upper Carrier Spine + Ram Receiver Cup (elevated so punch tip clears flat sheet at s=0)
    const carrier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 34, 8, 22)), mats.housing);
    carrier.position.set(0, 32, 0);
    addEdges(carrier);
    const ramCup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(9, 9, 13, 20)), mats.accent);
    ramCup.position.set(0, 42, 0);
    addEdges(ramCup, 30);
    upperGroup.add(carrier, ramCup);

    // Gooseneck or Straight 85° Punch Blade (tip at y=28-31=-3 at rest, 3.1 units above sheet top -6.1)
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
    pGeo.translate(-(w - 4) * 0.5, 28, 0);
    const punchMesh = new THREE.Mesh(pGeo, mats.jaw);
    addEdges(punchMesh);
    upperGroup.add(punchMesh);

    // Two hinged sheet halves folding UPWARD into a crisp 90° V inside the V-die as punch seats
    const wingL = new THREE.Group();
    const wingR = new THREE.Group();
    wingL.position.set(0, -6.1, 0);
    wingR.position.set(0, -6.1, 0);
    const sheetL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.82, 1.6, 22)), mats.sheet);
    sheetL.position.set(0, 0, -11);
    const sheetR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.82, 1.6, 22)), mats.sheet);
    sheetR.position.set(0, 0, 11);
    wingL.add(sheetL);
    wingR.add(sheetR);
    workGroup.add(wingL, wingR);

    const punchStroke = 13.8; // tip goes -3.0 -> -16.8 (cleanly into -17.5 V-groove)
    const contactFrac = 3.1 / punchStroke;

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: 148,
      handle: {
        toolId,
        apply: (s, e) => {
          const cs = Math.max(0, Math.min(1, s));
          const down = cs * punchStroke;
          upperGroup.position.y = -down + e * 24;
          lowerGroup.position.y = -e * 10;
          const spScale = Math.max(0.35, (springRestSpan - down) / springRestSpan);
          springMeshes.forEach((sp) => {
            sp.scale.y = spScale;
            sp.position.y = baseTopY + springWireR * spScale;
          });
          const bend01 = cs <= contactFrac ? 0 : (cs - contactFrac) / (1 - contactFrac);
          const bendRad = bend01 * (Math.PI * 0.25); // +45° upward on each wing = 90° included V
          const apexDrop = bend01 * (punchStroke - 3.1);
          wingL.position.y = -6.1 - apexDrop + e * 6;
          wingR.position.y = -6.1 - apexDrop + e * 6;
          wingL.rotation.x = bendRad;
          wingR.rotation.x = -bendRad;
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
          upperShaftGrp.position.y = 7.7 - s * 0.9 + e * 14;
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
    const sheetT = 1.8;

    const maleGroup = new THREE.Group();
    const femaleGroup = new THREE.Group();
    const boltBaseGrp = new THREE.Group();
    const topNutGrp = new THREE.Group();
    root.add(maleGroup, femaleGroup, boltBaseGrp, topNutGrp);

    // Lathe-turned Male Flare Punch Die (shoulder bottom at y=10, flare cone y=1..10, pilot nose y=-5..1)
    const malePts = [
      new THREE.Vector2(4.5, 21),
      new THREE.Vector2(bodyR, 21),
      new THREE.Vector2(bodyR, 10),
      new THREE.Vector2(flareR, 10),
      new THREE.Vector2(holeR, 1),
      new THREE.Vector2(holeR, -5),
      new THREE.Vector2(4.5, -5),
    ];
    const maleGeo = trackGeo(new THREE.LatheGeometry(malePts, 36));
    const maleMesh = new THREE.Mesh(maleGeo, mats.jaw);
    addEdges(maleMesh, 30);
    maleGroup.add(maleMesh);

    // Lathe-turned Female Recessed Flare Die (shelf at y=-4, flare cone y=-4..-13, pilot bore y=-13..-19)
    const femPts = [
      new THREE.Vector2(4.5, -24),
      new THREE.Vector2(bodyR, -24),
      new THREE.Vector2(bodyR, -4),
      new THREE.Vector2(flareR + 1.8, -4),
      new THREE.Vector2(holeR + 1.5, -13),
      new THREE.Vector2(holeR + 1.5, -19),
      new THREE.Vector2(4.5, -19),
    ];
    const femGeo = trackGeo(new THREE.LatheGeometry(femPts, 36));
    const femMesh = new THREE.Mesh(femGeo, mats.lowerDie);
    addEdges(femMesh, 30);
    femaleGroup.add(femMesh);

    // Center Draw Bolt Stud + Bottom Anchor Nut + Winding Top Nut & Thrust Bearing
    const stud = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.0, 4.0, 74, 16)), mats.pin);
    stud.position.y = 6; // spans -31 .. +43
    const hexBot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(8.5, 8.5, 7, 6)), mats.pin);
    hexBot.position.y = -27.5;
    boltBaseGrp.add(stud, hexBot);

    const thrustBrg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(9.5, 9.5, 2.6, 20)), mats.accent);
    thrustBrg.position.y = 1.3;
    const hexTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(8.5, 8.5, 6.5, 6)), drawBolt ? mats.accent : mats.pin);
    hexTop.position.y = 5.85;
    topNutGrp.add(thrustBrg, hexTop);

    // Pre-allocated deforming Annular-to-Square Sheet Metal Coupon (shows rimple/dimple being coined!)
    const nAng = 48;
    const nRad = 13;
    const nRadDrop = 7; // rings 0..7 lie inside the circular flare zone; 8..13 transition out to square edge
    const cw = bodyR * 1.55;
    const rHole = holeR + 0.25;
    const rShoulder = flareR + 1.8;
    const ringCount = nRad + 1;
    const surfaceVerts = nAng * ringCount;
    // Top + Bottom + Inner Wall + Outer Wall
    const wallVerts = nAng * 2 * 2;
    const totalVerts = surfaceVerts * 2 + wallVerts;
    const posArr = new Float32Array(totalVerts * 3);
    const idxList: number[] = [];

    const topOffset = 0;
    const botOffset = surfaceVerts;
    const innerOffset = surfaceVerts * 2;
    const outerOffset = innerOffset + nAng * 2;

    for (let i = 0; i < nAng; i++) {
      const iNext = (i + 1) % nAng;
      for (let j = 0; j < nRad; j++) {
        // Top (+Y)
        const ta = topOffset + i * ringCount + j;
        const tb = topOffset + iNext * ringCount + j;
        const tc = topOffset + iNext * ringCount + (j + 1);
        const td = topOffset + i * ringCount + (j + 1);
        idxList.push(ta, tb, tc, ta, tc, td);

        // Bottom (-Y)
        const ba = botOffset + i * ringCount + j;
        const bb = botOffset + i * ringCount + (j + 1);
        const bc = botOffset + iNext * ringCount + (j + 1);
        const bd = botOffset + iNext * ringCount + j;
        idxList.push(ba, bb, bc, ba, bc, bd);
      }

      // Inner hole wall
      const ia = innerOffset + i * 2;
      const ib = innerOffset + iNext * 2;
      const ic = innerOffset + iNext * 2 + 1;
      const id = innerOffset + i * 2 + 1;
      idxList.push(ia, ib, ic, ia, ic, id);

      // Outer square wall
      const oa = outerOffset + i * 2 + 1;
      const ob = outerOffset + iNext * 2 + 1;
      const oc = outerOffset + iNext * 2;
      const od = outerOffset + i * 2;
      idxList.push(oa, ob, oc, oa, oc, od);
    }

    const couponGeo = trackGeo(new THREE.BufferGeometry());
    const couponPosAttr = new THREE.BufferAttribute(posArr, 3);
    couponGeo.setAttribute('position', couponPosAttr);
    couponGeo.setIndex(new THREE.BufferAttribute(new Uint16Array(idxList), 1));
    const couponMesh = new THREE.Mesh(couponGeo, mats.sheet);

    // Crisp inner rimple hole edge + outer square sheet border lines
    const borderEdgeArr = new Float32Array(nAng * 3 * 2 * 3); // inner bottom + inner top + outer top
    const couponEdgeGeo = trackGeo(new THREE.BufferGeometry());
    const couponEdgeAttr = new THREE.BufferAttribute(borderEdgeArr, 3);
    couponEdgeGeo.setAttribute('position', couponEdgeAttr);
    const couponEdges = new THREE.LineSegments(couponEdgeGeo, mats.edgeLine);
    workGroup.add(couponMesh, couponEdges);

    // Precompute per-(i,j) polar coordinates and drop weights
    const gridX = new Float32Array(surfaceVerts);
    const gridZ = new Float32Array(surfaceVerts);
    const gridDrop = new Float32Array(surfaceVerts);
    for (let i = 0; i < nAng; i++) {
      const th = (i / nAng) * Math.PI * 2;
      const c = Math.cos(th);
      const s = Math.sin(th);
      const rOuter = cw / Math.max(Math.abs(c), Math.abs(s));
      for (let j = 0; j <= nRad; j++) {
        const idx = i * ringCount + j;
        let r: number;
        let dropW = 0;
        if (j <= nRadDrop) {
          const frac = j / nRadDrop; // 0 at inner hole, 1 at shoulder
          r = rHole + frac * (rShoulder - rHole);
          const u = 1 - frac; // 1 at inner hole, 0 at shoulder
          dropW = u < 0.22 ? (u * u) / (0.22 * 1.78) : (u - 0.11) / 0.89;
        } else {
          const frac = (j - nRadDrop) / (nRad - nRadDrop);
          r = rShoulder + frac * (rOuter - rShoulder);
          dropW = 0;
        }
        gridX[idx] = r * c;
        gridZ[idx] = r * s;
        gridDrop[idx] = dropW;
      }
    }

    const writeVert = (vIdx: number, x: number, y: number, z: number) => {
      const o = vIdx * 3;
      posArr[o] = x;
      posArr[o + 1] = y;
      posArr[o + 2] = z;
    };

    const yBaseBot = -4.0;
    const yBaseTop = yBaseBot + sheetT; // -2.2
    const maxDimpleDrop = 9.0; // -4.0 -> -13.0 matching female die cone bottom

    let lastForm01 = -1;
    const updateDimpleCoupon = (form01: number) => {
      if (Math.abs(form01 - lastForm01) < 1e-4) return;
      lastForm01 = form01;

      const dropMax = form01 * maxDimpleDrop;
      for (let idx = 0; idx < surfaceVerts; idx++) {
        const x = gridX[idx];
        const z = gridZ[idx];
        const drop = gridDrop[idx] * dropMax;
        writeVert(topOffset + idx, x, yBaseTop - drop, z);
        writeVert(botOffset + idx, x, yBaseBot - drop, z);
      }

      for (let i = 0; i < nAng; i++) {
        const idxIn = i * ringCount;
        const dropIn = gridDrop[idxIn] * dropMax;
        writeVert(innerOffset + i * 2, gridX[idxIn], yBaseBot - dropIn, gridZ[idxIn]);
        writeVert(innerOffset + i * 2 + 1, gridX[idxIn], yBaseTop - dropIn, gridZ[idxIn]);

        const idxOut = i * ringCount + nRad;
        writeVert(outerOffset + i * 2, gridX[idxOut], yBaseBot, gridZ[idxOut]);
        writeVert(outerOffset + i * 2 + 1, gridX[idxOut], yBaseTop, gridZ[idxOut]);
      }

      let eo = 0;
      for (let i = 0; i < nAng; i++) {
        const iNext = (i + 1) % nAng;
        const in0 = i * ringCount;
        const in1 = iNext * ringCount;
        const dIn = gridDrop[in0] * dropMax;
        // Inner hole top ring
        borderEdgeArr[eo++] = gridX[in0]; borderEdgeArr[eo++] = yBaseTop - dIn; borderEdgeArr[eo++] = gridZ[in0];
        borderEdgeArr[eo++] = gridX[in1]; borderEdgeArr[eo++] = yBaseTop - dIn; borderEdgeArr[eo++] = gridZ[in1];
        // Inner hole bottom ring
        borderEdgeArr[eo++] = gridX[in0]; borderEdgeArr[eo++] = yBaseBot - dIn; borderEdgeArr[eo++] = gridZ[in0];
        borderEdgeArr[eo++] = gridX[in1]; borderEdgeArr[eo++] = yBaseBot - dIn; borderEdgeArr[eo++] = gridZ[in1];
        // Outer square top border
        const out0 = i * ringCount + nRad;
        const out1 = iNext * ringCount + nRad;
        borderEdgeArr[eo++] = gridX[out0]; borderEdgeArr[eo++] = yBaseTop; borderEdgeArr[eo++] = gridZ[out0];
        borderEdgeArr[eo++] = gridX[out1]; borderEdgeArr[eo++] = yBaseTop; borderEdgeArr[eo++] = gridZ[out1];
      }

      couponPosAttr.needsUpdate = true;
      couponEdgeAttr.needsUpdate = true;
      couponGeo.computeVertexNormals();
      couponGeo.computeBoundingSphere();
      couponEdgeGeo.computeBoundingSphere();
    };
    updateDimpleCoupon(0);

    // Full 21-unit draw stroke: +8.8 (wide open above sheet) -> -3.2 (flare contact) -> -12.2 (bottomed out)
    const maleStartY = 8.8;
    const maleEndY = -12.2;
    const totalStroke = maleStartY - maleEndY; // 21.0
    const contactS = (maleStartY - -3.2) / totalStroke; // 12/21 = 0.571

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: 112,
      handle: {
        toolId,
        apply: (s, e) => {
          const cs = Math.max(0, Math.min(1, s));
          const maleY = maleStartY - cs * totalStroke;
          maleGroup.position.y = maleY + e * 18;
          femaleGroup.position.y = -e * 14;
          boltBaseGrp.position.y = -e * 20;
          topNutGrp.position.y = maleY + 21 + e * 30;
          // Standard right-hand thread: negative Y rotation is clockwise (tightening) viewed from above
          topNutGrp.rotation.y = -cs * Math.PI * 5;

          const form01 = cs <= contactS ? 0 : (cs - contactS) / (1 - contactS);
          updateDimpleCoupon(form01);
        },
      },
    };
  }

  // =========================================================================
  // 5. 3-ROLL SHEET METAL SLIP ROLL
  // =========================================================================
  if (toolId === 'slip-roll') {
    const w = Math.max(76, Math.min(115, Number(m.width ?? 610) * 0.14));
    const rR = Math.max(5.5, Math.min(8.5, Number(m.rollDia ?? 50) * 0.13));
    const sheetT = 1.4;
    const halfSheetT = sheetT * 0.5;
    const bendR = 15.5;
    const phiRear = 0.68; // 39 deg rear roll contact angle along forming arc
    const rRearCenter = bendR + halfSheetT + rR;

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
      const cheek = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.5, 42, 34)), mats.housing);
      cheek.position.set(sx, -2, -2);
      addEdges(cheek);
      frameGrp.add(cheek);
    }
    // RH Swing-Out Latch Knob
    const latch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7, 10, 12)), mats.accent);
    latch.position.set(w * 0.5 + 4, 15, 6);
    addEdges(latch);
    frameGrp.add(latch);

    // 3 Asymmetric Rolls (Top Pinch, Bottom Pinch, Rear Tangent Bend Roll)
    const pinchGapOffset = rR + halfSheetT + 0.05;
    const zPinch = 6;
    topRollGrp.position.set(0, pinchGapOffset, zPinch);
    botRollGrp.position.set(0, -pinchGapOffset, zPinch);
    rearRollGrp.position.set(
      0,
      bendR - rRearCenter * Math.cos(phiRear),
      zPinch - rRearCenter * Math.sin(phiRear)
    );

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
    crankGrp.position.set(-w * 0.5 - 15, -pinchGapOffset, zPinch);
    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.5, 26, 5)), mats.accent);
    arm.position.y = 11;
    const knob = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.2, 2.2, 12, 12)), mats.pin);
    knob.rotation.z = Math.PI * 0.5;
    knob.position.set(-6, 22, 0);
    crankGrp.add(arm, knob);

    // Pre-allocated dynamic Sheet BufferGeometry: feeds flat (+Z -> pinch) and curls upward over rear roll
    const nSeg = 48;
    const sheetLen = 48;
    const maxFeed = 45;
    const halfW = w * 0.42;
    const quadCount = 4 * nSeg + 2;
    const posArr = new Float32Array(quadCount * 4 * 3);
    const normArr = new Float32Array(quadCount * 4 * 3);
    const idxArr = new Uint16Array(quadCount * 6);
    for (let q = 0; q < quadCount; q++) {
      const vb = q * 4;
      const ib = q * 6;
      idxArr[ib] = vb;
      idxArr[ib + 1] = vb + 1;
      idxArr[ib + 2] = vb + 2;
      idxArr[ib + 3] = vb;
      idxArr[ib + 4] = vb + 2;
      idxArr[ib + 5] = vb + 3;
    }
    const sheetGeo = trackGeo(new THREE.BufferGeometry());
    const sheetPosAttr = new THREE.BufferAttribute(posArr, 3);
    const sheetNormAttr = new THREE.BufferAttribute(normArr, 3);
    sheetGeo.setAttribute('position', sheetPosAttr);
    sheetGeo.setAttribute('normal', sheetNormAttr);
    sheetGeo.setIndex(new THREE.BufferAttribute(idxArr, 1));
    const dynSheet = new THREE.Mesh(sheetGeo, mats.sheet);

    const edgeSegCount = 4 * nSeg + 8;
    const edgePosArr = new Float32Array(edgeSegCount * 2 * 3);
    const sheetEdgeGeo = trackGeo(new THREE.BufferGeometry());
    const sheetEdgeAttr = new THREE.BufferAttribute(edgePosArr, 3);
    sheetEdgeGeo.setAttribute('position', sheetEdgeAttr);
    const dynSheetEdges = new THREE.LineSegments(sheetEdgeGeo, mats.edgeLine);
    workGroup.add(dynSheet, dynSheetEdges);

    // Scratch arrays per station (zero GC allocations during animation)
    const stTy = new Float32Array(nSeg + 1);
    const stTz = new Float32Array(nSeg + 1);
    const stBy = new Float32Array(nSeg + 1);
    const stBz = new Float32Array(nSeg + 1);
    const stNy = new Float32Array(nSeg + 1);
    const stNz = new Float32Array(nSeg + 1);

    const writeQuad = (
      qIdx: number,
      ax: number, ay: number, az: number, anx: number, any: number, anz: number,
      bx: number, by: number, bz: number, bnx: number, bny: number, bnz: number,
      cx: number, cy: number, cz: number, cnx: number, cny: number, cnz: number,
      dx: number, dy: number, dz: number, dnx: number, dny: number, dnz: number
    ) => {
      const o = qIdx * 12;
      posArr[o] = ax; posArr[o + 1] = ay; posArr[o + 2] = az;
      posArr[o + 3] = bx; posArr[o + 4] = by; posArr[o + 5] = bz;
      posArr[o + 6] = cx; posArr[o + 7] = cy; posArr[o + 8] = cz;
      posArr[o + 9] = dx; posArr[o + 10] = dy; posArr[o + 11] = dz;
      normArr[o] = anx; normArr[o + 1] = any; normArr[o + 2] = anz;
      normArr[o + 3] = bnx; normArr[o + 4] = bny; normArr[o + 5] = bnz;
      normArr[o + 6] = cnx; normArr[o + 7] = cny; normArr[o + 8] = cnz;
      normArr[o + 9] = dnx; normArr[o + 10] = dny; normArr[o + 11] = dnz;
    };

    const writeEdgeSeg = (
      sIdx: number,
      ax: number, ay: number, az: number,
      bx: number, by: number, bz: number
    ) => {
      const o = sIdx * 6;
      edgePosArr[o] = ax; edgePosArr[o + 1] = ay; edgePosArr[o + 2] = az;
      edgePosArr[o + 3] = bx; edgePosArr[o + 4] = by; edgePosArr[o + 5] = bz;
    };

    let lastFeed = -1;
    const updateRolledSheet = (feedDist: number) => {
      if (Math.abs(feedDist - lastFeed) < 1e-4) return;
      lastFeed = feedDist;

      for (let i = 0; i <= nSeg; i++) {
        const u = (i / nSeg) * sheetLen;
        const pastPinch = feedDist - u;
        let cy: number;
        let cz: number;
        let ny: number;
        let nz: number;
        if (pastPinch <= 0) {
          cy = 0;
          cz = zPinch - pastPinch;
          ny = 1;
          nz = 0;
        } else {
          const phi = pastPinch / bendR;
          ny = Math.cos(phi);
          nz = Math.sin(phi);
          cy = bendR * (1 - ny);
          cz = zPinch - bendR * nz;
        }
        stNy[i] = ny;
        stNz[i] = nz;
        stTy[i] = cy + ny * halfSheetT;
        stTz[i] = cz + nz * halfSheetT;
        stBy[i] = cy - ny * halfSheetT;
        stBz[i] = cz - nz * halfSheetT;
      }

      let q = 0;
      let es = 0;
      for (let i = 0; i < nSeg; i++) {
        const ty0 = stTy[i], tz0 = stTz[i], by0 = stBy[i], bz0 = stBz[i];
        const ty1 = stTy[i + 1], tz1 = stTz[i + 1], by1 = stBy[i + 1], bz1 = stBz[i + 1];
        const ny0 = stNy[i], nz0 = stNz[i], ny1 = stNy[i + 1], nz1 = stNz[i + 1];

        // Top (+N, inner curled surface)
        writeQuad(q++,
          -halfW, ty0, tz0, 0, ny0, nz0,
          halfW, ty0, tz0, 0, ny0, nz0,
          halfW, ty1, tz1, 0, ny1, nz1,
          -halfW, ty1, tz1, 0, ny1, nz1
        );
        // Bottom (-N, outer curled surface)
        writeQuad(q++,
          halfW, by0, bz0, 0, -ny0, -nz0,
          -halfW, by0, bz0, 0, -ny0, -nz0,
          -halfW, by1, bz1, 0, -ny1, -nz1,
          halfW, by1, bz1, 0, -ny1, -nz1
        );
        // LH Side (-X)
        writeQuad(q++,
          -halfW, by0, bz0, -1, 0, 0,
          -halfW, ty0, tz0, -1, 0, 0,
          -halfW, ty1, tz1, -1, 0, 0,
          -halfW, by1, bz1, -1, 0, 0
        );
        // RH Side (+X)
        writeQuad(q++,
          halfW, ty0, tz0, 1, 0, 0,
          halfW, by0, bz0, 1, 0, 0,
          halfW, by1, bz1, 1, 0, 0,
          halfW, ty1, tz1, 1, 0, 0
        );

        writeEdgeSeg(es++, -halfW, ty0, tz0, -halfW, ty1, tz1);
        writeEdgeSeg(es++, halfW, ty0, tz0, halfW, ty1, tz1);
        writeEdgeSeg(es++, -halfW, by0, bz0, -halfW, by1, bz1);
        writeEdgeSeg(es++, halfW, by0, bz0, halfW, by1, bz1);
      }

      // Leading edge cap (i = 0, facing forward along roll tangent (0, sin(phiLead), -cos(phiLead)))
      const phiLead = Math.max(0, feedDist) / bendR;
      const ly = Math.sin(phiLead);
      const lz = -Math.cos(phiLead);
      writeQuad(q++,
        halfW, stBy[0], stBz[0], 0, ly, lz,
        -halfW, stBy[0], stBz[0], 0, ly, lz,
        -halfW, stTy[0], stTz[0], 0, ly, lz,
        halfW, stTy[0], stTz[0], 0, ly, lz
      );
      // Trailing edge cap (i = nSeg, facing +Z)
      writeQuad(q++,
        -halfW, stBy[nSeg], stBz[nSeg], 0, 0, 1,
        halfW, stBy[nSeg], stBz[nSeg], 0, 0, 1,
        halfW, stTy[nSeg], stTz[nSeg], 0, 0, 1,
        -halfW, stTy[nSeg], stTz[nSeg], 0, 0, 1
      );

      writeEdgeSeg(es++, -halfW, stBy[0], stBz[0], halfW, stBy[0], stBz[0]);
      writeEdgeSeg(es++, halfW, stBy[0], stBz[0], halfW, stTy[0], stTz[0]);
      writeEdgeSeg(es++, halfW, stTy[0], stTz[0], -halfW, stTy[0], stTz[0]);
      writeEdgeSeg(es++, -halfW, stTy[0], stTz[0], -halfW, stBy[0], stBz[0]);

      writeEdgeSeg(es++, -halfW, stBy[nSeg], stBz[nSeg], halfW, stBy[nSeg], stBz[nSeg]);
      writeEdgeSeg(es++, halfW, stBy[nSeg], stBz[nSeg], halfW, stTy[nSeg], stTz[nSeg]);
      writeEdgeSeg(es++, halfW, stTy[nSeg], stTz[nSeg], -halfW, stTy[nSeg], stTz[nSeg]);
      writeEdgeSeg(es++, -halfW, stTy[nSeg], stTz[nSeg], -halfW, stBy[nSeg], stBz[nSeg]);

      sheetPosAttr.needsUpdate = true;
      sheetNormAttr.needsUpdate = true;
      sheetEdgeAttr.needsUpdate = true;
      sheetGeo.computeBoundingSphere();
      sheetEdgeGeo.computeBoundingSphere();
    };
    updateRolledSheet(0);

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: 150,
      handle: {
        toolId,
        apply: (s, e) => {
          const cs = Math.max(0, Math.min(1, s));
          const feedDist = cs * maxFeed;
          const spin = feedDist / rR; // 1:1 surface speed with sheet feed
          topRollGrp.rotation.x = spin;
          botRollGrp.rotation.x = -spin;
          rearRollGrp.rotation.x = -spin;
          crankGrp.rotation.x = -spin;
          updateRolledSheet(feedDist);
          // In exploded view, lift top roll cleanly out of RH swing-out latch
          topRollGrp.position.y = pinchGapOffset + e * 12;
          topRollGrp.position.z = zPinch + e * 6;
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

    // Upper Pneumatic Air Hammer Head + Reciprocating Die (scaled to throat height h)
    const tipX = throat * 0.5 + 2;
    const yAirCyl = h * 0.5 + 12;
    const yAnvilBase = -h * 0.5;
    const anvilCrownY = 0.9; // panel bottom sits at 1.5 - 0.6 = 0.9
    const anvilCenterY = anvilCrownY - 7.2; // sphere radius 7.2
    const sleeveH = 14;
    const stemLen = Math.max(8, anvilCenterY - (yAnvilBase + sleeveH * 0.5) + 4);

    headGrp.position.set(tipX, h * 0.5 + 4, 0);
    const airCyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.8, 5.8, 22, 20)), mats.accent);
    airCyl.position.y = 8;
    addEdges(airCyl, 30);
    headGrp.add(airCyl);

    // Upper die bottom starts 3.2 units above panel top (y = 2.1 + 3.2 = 5.3) and kisses panel at peak strike
    const yUpperDieRest = 8.3; // height 6 -> bottom at 5.3
    const maxStrike = 3.2;
    const yPistonTop = yAirCyl + 4;
    const rodLen = Math.max(16, yPistonTop - (yUpperDieRest + 2));
    pistonGrp.position.set(tipX, yUpperDieRest, 0);
    const pistonRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 2.6, rodLen, 16)), mats.pin);
    pistonRod.position.y = 2 + rodLen * 0.5;
    const upperDie = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.5, 5.5, 6, 22)), mats.jaw);
    upperDie.position.y = 0;
    addEdges(upperDie, 30);
    pistonGrp.add(pistonRod, upperDie);

    // Lower Interchangeable Crowned Anvil + Acme Height Screw
    anvilGrp.position.set(tipX, yAnvilBase, 0);
    const sleeve = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.5, 5.5, sleeveH, 18)), mats.lowerDie);
    sleeve.position.y = 2;
    const anvilStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.2, stemLen, 16)), mats.pin);
    anvilStem.position.y = anvilCenterY - yAnvilBase - stemLen * 0.5 + 3;
    const anvilHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(7.2, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.45)), mats.jaw);
    anvilHead.position.y = anvilCenterY - yAnvilBase;
    const heightWheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(6.5, 1.2, 10, 20)), mats.accent);
    heightWheel.rotation.x = Math.PI * 0.5;
    heightWheel.position.y = -13;
    anvilGrp.add(sleeve, anvilStem, anvilHead, heightWheel);

    // Sheet Panel resting cleanly on anvil crown (y = 0.9 .. 2.1)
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
          const strike = Math.abs(Math.sin(s * Math.PI * 8)) * maxStrike;
          pistonGrp.position.y = yUpperDieRest - strike + e * 14;
          headGrp.position.y = h * 0.5 + 4 + e * 18;
          anvilGrp.position.y = yAnvilBase - e * 14;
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

    // Twin Stationary Main Arm Plates + Stationary Follow/Pressure Bar + 0°–180° Degree Ring
    for (const py of [3, 15]) {
      const armPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(52, 3.5, 22)), mats.housing);
      armPlate.position.set(-14, py, 0);
      addEdges(armPlate);
      standGrp.add(armPlate);
    }
    const followBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(20, 7.5, 6.5)), mats.lowerDie);
    followBar.position.set(-12, 9, 25.0);
    addEdges(followBar);
    const degRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(15, 20, 32, 1, -Math.PI * 0.25, Math.PI * 1.1)), mats.accent);
    degRing.rotation.x = -Math.PI * 0.5;
    degRing.position.set(0, 17.2, 0);
    standGrp.add(followBar, degRing);

    // Main Hardened Pivot Pin
    const mainPin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.5, 3.5, 26, 18)), mats.pin);
    mainPin.position.set(0, 10, 0);
    standGrp.add(mainPin);

    // Rotary Draw Die + Clamp Block + Swinging Drive Arm (pivoting CCW around Y at x=0, z=0)
    const dieR = 16;
    const tubeR = 3.0;
    const rBendMid = dieR + tubeR; // 19.0
    const workY = 9;
    swingArmGrp.position.set(0, workY, 0);
    const dieWheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(dieR, dieR, 8.5, 28)), mats.jaw);
    addEdges(dieWheel, 30);
    const clampBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12, 7.5, 6.5)), mats.accent);
    clampBlock.position.set(6, 0, rBendMid + tubeR + 2.5);
    addEdges(clampBlock);
    const strap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(44, 3.2, 11)), mats.accent);
    strap.position.set(-18, 8.5, 0);
    addEdges(strap);
    // Ratchet Handle OR Hydraulic Ram Cylinder extending cleanly clear of incoming tube
    const actuator = new THREE.Mesh(
      trackGeo(isHyd ? new THREE.CylinderGeometry(3.8, 3.8, 46, 16) : new THREE.CylinderGeometry(2.0, 2.0, 56, 14)),
      isHyd ? mats.spring : mats.pin
    );
    actuator.rotation.z = Math.PI * 0.5;
    actuator.position.set(-40, 8.5, -10);
    swingArmGrp.add(dieWheel, clampBlock, strap, actuator);

    // Pre-allocated dynamic bending Tube BufferGeometry (zero GC allocations during animation)
    const nTubeSeg = 48;
    const nCirc = 14;
    const tVertCount = (nTubeSeg + 1) * nCirc + 2 * (nCirc + 1);
    const tPosArr = new Float32Array(tVertCount * 3);
    const tNormArr = new Float32Array(tVertCount * 3);
    const tIdxList: number[] = [];
    for (let i = 0; i < nTubeSeg; i++) {
      for (let j = 0; j < nCirc; j++) {
        const jNext = (j + 1) % nCirc;
        const a = i * nCirc + j;
        const b = (i + 1) * nCirc + j;
        const c = (i + 1) * nCirc + jNext;
        const d = i * nCirc + jNext;
        tIdxList.push(a, b, c, a, c, d);
      }
    }
    const capStartBase = (nTubeSeg + 1) * nCirc;
    for (let j = 0; j < nCirc; j++) {
      const jNext = (j + 1) % nCirc;
      tIdxList.push(capStartBase, capStartBase + 1 + jNext, capStartBase + 1 + j);
    }
    const capEndBase = capStartBase + (nCirc + 1);
    for (let j = 0; j < nCirc; j++) {
      const jNext = (j + 1) % nCirc;
      tIdxList.push(capEndBase, capEndBase + 1 + j, capEndBase + 1 + jNext);
    }
    const tubeGeo = trackGeo(new THREE.BufferGeometry());
    const tPosAttr = new THREE.BufferAttribute(tPosArr, 3);
    const tNormAttr = new THREE.BufferAttribute(tNormArr, 3);
    tubeGeo.setAttribute('position', tPosAttr);
    tubeGeo.setAttribute('normal', tNormAttr);
    tubeGeo.setIndex(new THREE.BufferAttribute(new Uint16Array(tIdxList), 1));
    const tubeMesh = new THREE.Mesh(tubeGeo, mats.tubeWork);
    workGroup.add(tubeMesh);

    const cosCirc = new Float32Array(nCirc);
    const sinCirc = new Float32Array(nCirc);
    for (let j = 0; j < nCirc; j++) {
      const a = (j / nCirc) * Math.PI * 2;
      cosCirc[j] = Math.cos(a);
      sinCirc[j] = Math.sin(a);
    }

    const tailLen = 28;
    const leadLen = 36;
    const totalTubeLen = tailLen + leadLen;
    let lastTubeBend = -1;
    const updateBentTube = (bendRad: number) => {
      if (Math.abs(bendRad - lastTubeBend) < 1e-5) return;
      lastTubeBend = bendRad;
      const arcLen = rBendMid * bendRad;
      const phiEnd = Math.PI * 0.5 - bendRad;
      const nxEnd = Math.cos(phiEnd);
      const nzEnd = Math.sin(phiEnd);
      const txEnd = nzEnd;  // (+sin(phiEnd))
      const tzEnd = -nxEnd; // (-cos(phiEnd))

      for (let i = 0; i <= nTubeSeg; i++) {
        const u = (i / nTubeSeg) * totalTubeLen;
        let cx: number;
        let cz: number;
        let nx: number;
        let nz: number;
        if (u <= tailLen) {
          cx = -tailLen + u;
          cz = rBendMid;
          nx = 0;
          nz = 1;
        } else {
          const sArc = u - tailLen;
          if (bendRad > 1e-5 && sArc <= arcLen) {
            const phi = Math.PI * 0.5 - sArc / rBendMid;
            nx = Math.cos(phi);
            nz = Math.sin(phi);
            cx = rBendMid * nx;
            cz = rBendMid * nz;
          } else {
            const sLead = sArc - arcLen;
            nx = nxEnd;
            nz = nzEnd;
            cx = rBendMid * nx + txEnd * sLead;
            cz = rBendMid * nz + tzEnd * sLead;
          }
        }
        for (let j = 0; j < nCirc; j++) {
          const vIdx = (i * nCirc + j) * 3;
          const rCos = cosCirc[j];
          const rSin = sinCirc[j];
          const nVx = nx * rCos;
          const nVy = rSin;
          const nVz = nz * rCos;
          tNormArr[vIdx] = nVx;
          tNormArr[vIdx + 1] = nVy;
          tNormArr[vIdx + 2] = nVz;
          tPosArr[vIdx] = cx + nVx * tubeR;
          tPosArr[vIdx + 1] = workY + nVy * tubeR;
          tPosArr[vIdx + 2] = cz + nVz * tubeR;
        }
      }

      // Start Cap (at -tailLen, normal -X)
      const csOff = capStartBase * 3;
      tPosArr[csOff] = -tailLen; tPosArr[csOff + 1] = workY; tPosArr[csOff + 2] = rBendMid;
      tNormArr[csOff] = -1; tNormArr[csOff + 1] = 0; tNormArr[csOff + 2] = 0;
      for (let j = 0; j < nCirc; j++) {
        const vo = (capStartBase + 1 + j) * 3;
        tPosArr[vo] = -tailLen;
        tPosArr[vo + 1] = workY + sinCirc[j] * tubeR;
        tPosArr[vo + 2] = rBendMid + cosCirc[j] * tubeR;
        tNormArr[vo] = -1; tNormArr[vo + 1] = 0; tNormArr[vo + 2] = 0;
      }

      // End Cap
      const leadEndS = leadLen - arcLen;
      const ex = rBendMid * nxEnd + txEnd * leadEndS;
      const ez = rBendMid * nzEnd + tzEnd * leadEndS;
      const ceOff = capEndBase * 3;
      tPosArr[ceOff] = ex; tPosArr[ceOff + 1] = workY; tPosArr[ceOff + 2] = ez;
      tNormArr[ceOff] = txEnd; tNormArr[ceOff + 1] = 0; tNormArr[ceOff + 2] = tzEnd;
      for (let j = 0; j < nCirc; j++) {
        const vo = (capEndBase + 1 + j) * 3;
        tPosArr[vo] = ex + nxEnd * cosCirc[j] * tubeR;
        tPosArr[vo + 1] = workY + sinCirc[j] * tubeR;
        tPosArr[vo + 2] = ez + nzEnd * cosCirc[j] * tubeR;
        tNormArr[vo] = txEnd; tNormArr[vo + 1] = 0; tNormArr[vo + 2] = tzEnd;
      }

      tPosAttr.needsUpdate = true;
      tNormAttr.needsUpdate = true;
      tubeGeo.computeBoundingSphere();
    };
    updateBentTube(0);

    const maxDrawBend = (100 * Math.PI) / 180;

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: 148,
      handle: {
        toolId,
        apply: (s, e) => {
          const bendRad = Math.max(0, Math.min(1, s)) * maxDrawBend;
          swingArmGrp.rotation.y = bendRad;
          updateBentTube(bendRad);
          swingArmGrp.position.y = workY + e * 18;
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
      const spindle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.2, 4.2, 7.5, 18)), mats.pin);
      spindle.position.set(0, 7.5, 0);
      tiltGrp.add(gearbox, motor, groundBrush, spindle);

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
    const holdDown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8, 11, 6)), mats.accent);
    holdDown.position.set(22, 3.5, 6);
    addEdges(holdDown);
    frameGrp.add(base, cheek, lowerBlade, holdDown);

    // Main Blade Pivot Pin + Elevated Lever Pivot Boss bridging from cheek (z=-1.5) to lever (z=5)
    const mainPin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.2, 16, 16)), mats.pin);
    mainPin.rotation.x = Math.PI * 0.5;
    mainPin.position.set(-16, -6, 0);
    const leverBoss = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10, 14, 7)), mats.housing);
    leverBoss.position.set(16, 12, -2);
    addEdges(leverBoss);
    const leverPin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 2.6, 15, 16)), mats.pin);
    leverPin.rotation.x = Math.PI * 0.5;
    leverPin.position.set(16, 12, 1);
    frameGrp.add(mainPin, leverBoss, leverPin);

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

    // Compound Operating Lever (with crank lug extending to PinA) + Articulated Linkage Bar
    leverPivot.position.set(16, 12, 5);
    const crankArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11, 4.5, 3.5)), mats.housing);
    crankArm.position.set(-4.5, 0, 0);
    addEdges(crankArm);
    const handleShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.0, 2.0, 62, 14)), mats.pin);
    handleShaft.position.set(0, 31, 0);
    const grip = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.0, 3.0, 16, 14)), mats.accent);
    grip.position.set(0, 56, 0);
    leverPivot.add(crankArm, handleShaft, grip);

    const linkBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 1, 2.8)), mats.accent);
    addEdges(linkBar);
    root.add(linkBar);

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
          const cs = Math.max(0, Math.min(1, s));
          const leverAngle = -0.15 - cs * 1.05;
          const bladeAngle = 0.22 - cs * 0.34;
          leverPivot.rotation.z = leverAngle;
          upperBladePivot.rotation.z = bladeAngle;
          upperBladePivot.position.z = 3.8 + e * 14;
          leverPivot.position.z = 5 + e * 24;

          // Compute exact world positions of crank pin A (lever local (-9, 0)) and carrier lug pin B (blade local (24, 9))
          const ax = 16 + (-9) * Math.cos(leverAngle);
          const ay = 12 + (-9) * Math.sin(leverAngle);
          const bx = -16 + 24 * Math.cos(bladeAngle) - 9 * Math.sin(bladeAngle);
          const by = -6 + 24 * Math.sin(bladeAngle) + 9 * Math.cos(bladeAngle);
          const dx = bx - ax;
          const dy = by - ay;
          const dist = Math.max(2, Math.hypot(dx, dy));
          linkBar.position.set((ax + bx) * 0.5, (ay + by) * 0.5, 5.5 + e * 19);
          linkBar.scale.set(1, dist, 1);
          linkBar.rotation.z = Math.atan2(dy, dx) - Math.PI * 0.5;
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

    // Modular Fixture Kit (2× 90° Squares, Inserta F-Clamp reaching onto weldPart at z=5)
    for (const sx of [-24, 24]) {
      const sqV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3, 14, 14)), mats.accent);
      sqV.position.set(sx, 10, -14);
      addEdges(sqV);
      clampsGrp.add(sqV);
    }
    const clampPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.4, 1.4, 22, 12)), mats.pin);
    clampPost.position.set(0, 13, 16);
    const clampArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 2.5, 14)), mats.jaw);
    clampArm.position.set(0, 20, 10);
    const clampScrew = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.1, 10, 10)), mats.accent);
    clampScrew.position.set(0, 17.5, 5);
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
          clampArm.position.y = 20 - s * 3.0;
          clampScrew.position.y = 17.5 - s * 3.0; // tip reaches 14.5 - 5 = 9.5 flush on weldPart top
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
  if (toolId === 'louvre-press-frame') {
    const throatScale = Math.max(46, Math.min(72, Number(m.throat ?? 760) * 0.072));
    const spineH = Math.max(12, Math.min(20, Number(m.spineD ?? 200) * 0.08));

    const cFrameGrp = new THREE.Group();
    const ramGrp = new THREE.Group();
    const lowerDieGrp = new THREE.Group();
    root.add(cFrameGrp, ramGrp, lowerDieGrp);

    const cShape = new THREE.Shape();
    const xBack = -throatScale * 0.62;
    const xTip = throatScale * 0.45;
    const yBot = -32;
    const yTop = 36;
    const yLowerTop = yBot + spineH;
    const yUpperBot = yTop - spineH;
    cShape.moveTo(xBack, yBot);
    cShape.lineTo(xTip, yBot);
    cShape.lineTo(xTip, yLowerTop);
    cShape.lineTo(xBack + spineH + 6, yLowerTop);
    cShape.lineTo(xBack + spineH + 6, yUpperBot);
    cShape.lineTo(xTip, yUpperBot);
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

    const basePlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(throatScale * 0.85, 4.5, 34)), mats.lowerDie);
    basePlate.position.set(-8, yBot - 2.25, 0);
    addEdges(basePlate);
    cFrameGrp.add(basePlate);

    const dieX = xTip - 8;

    // Hydraulic cylinder mounted atop upper C-jaw + lower gland collar
    const cylFlange = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(17, 2.4, 17)), mats.lowerDie);
    cylFlange.position.set(dieX, yTop + 1.2, 0);
    addEdges(cylFlange);
    const ramBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(6.8, 6.8, 20, 20)), mats.accent);
    ramBody.position.set(dieX, yTop + 12, 0);
    addEdges(ramBody, 30);
    const glandCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.8, 4.8, 3.2, 18)), mats.lowerDie);
    glandCollar.position.set(dieX, yUpperBot - 1.2, 0);
    addEdges(glandCollar, 30);
    cFrameGrp.add(cylFlange, ramBody, glandCollar);

    // Lower bolster + recessed U-channel female louvre die + outrigger guide posts
    const bolsterH = 4.5;
    const femDieH = 5.0;
    const yBolsterTop = yLowerTop + bolsterH;
    const yDieTop = yBolsterTop + femDieH;

    const lowerBolster = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18, bolsterH, 34)), mats.lowerDie);
    lowerBolster.position.set(dieX, yLowerTop + bolsterH * 0.5, 0);
    addEdges(lowerBolster);

    const femShape = new THREE.Shape();
    femShape.moveTo(-6.5, 0);
    femShape.lineTo(6.5, 0);
    femShape.lineTo(6.5, femDieH);
    femShape.lineTo(2.7, femDieH);
    femShape.lineTo(2.2, femDieH - 2.8);
    femShape.lineTo(-2.2, femDieH - 2.8);
    femShape.lineTo(-2.7, femDieH);
    femShape.lineTo(-6.5, femDieH);
    femShape.closePath();
    const femGeo = trackGeo(new THREE.ExtrudeGeometry(femShape, { depth: 18, bevelEnabled: false }));
    femGeo.translate(0, 0, -9);
    const femaleDie = new THREE.Mesh(femGeo, mats.jaw);
    femaleDie.position.set(dieX, yBolsterTop, 0);
    addEdges(femaleDie, 28);

    // Guide posts sit on outer bolster flanks (z = ±14.2) outside the 23-unit bonnet panel width
    const sheetH = 1.2;
    const ySheetTop = yDieTop + sheetH;
    const daylightGap = 5.2;
    const punchH = 5.0;
    const shoeH = 3.6;
    const yPunchBotRest = ySheetTop + daylightGap;
    const yUpperShoeBotRest = yPunchBotRest + punchH;
    const yUpperShoeTopRest = yUpperShoeBotRest + shoeH;
    const strokeTravel = 7.5; // 5.2 clearance + 2.3 forming plunge into female die pocket
    const guidePostH = yUpperShoeTopRest - yBolsterTop + 2.5;
    const springRestH = yUpperShoeBotRest - yBolsterTop;

    const retSprings: THREE.Mesh[] = [];
    for (const gz of [-14.2, 14.2]) {
      const gPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.35, 1.35, guidePostH, 12)), mats.pin);
      gPost.position.set(dieX, yBolsterTop + guidePostH * 0.5, gz);
      lowerDieGrp.add(gPost);

      const retSpring = makeCoilSpringMesh(2.2, springRestH, 6, 0.5, mats.spring, trackGeo);
      retSpring.position.set(dieX, yBolsterTop, gz);
      lowerDieGrp.add(retSpring);
      retSprings.push(retSpring);
    }
    lowerDieGrp.add(lowerBolster, femaleDie);

    // Upper ram rod + shoe (with guide ears at z=±14.2) + tapered male louvre punch
    const yRodTopRest = yTop + 16;
    const rodLen = yRodTopRest - yUpperShoeTopRest;
    const ramRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.1, 3.1, rodLen, 16)), mats.pin);
    ramRod.position.set(dieX, yUpperShoeTopRest + rodLen * 0.5, 0);

    const upperShoe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15, shoeH, 33)), mats.jaw);
    upperShoe.position.set(dieX, yUpperShoeBotRest + shoeH * 0.5, 0);
    addEdges(upperShoe);

    const punchShape = new THREE.Shape();
    punchShape.moveTo(-3.2, punchH);
    punchShape.lineTo(3.2, punchH);
    punchShape.lineTo(2.0, 0.5);
    punchShape.lineTo(1.2, 0);
    punchShape.lineTo(-1.2, 0);
    punchShape.lineTo(-2.0, 0.5);
    punchShape.closePath();
    const punchGeo = trackGeo(new THREE.ExtrudeGeometry(punchShape, { depth: 15, bevelEnabled: false }));
    punchGeo.translate(0, 0, -7.5);
    const malePunch = new THREE.Mesh(punchGeo, mats.accent);
    malePunch.position.set(dieX, yPunchBotRest, 0);
    addEdges(malePunch, 28);

    ramGrp.add(ramRod, upperShoe, malePunch);
    for (const gz of [-14.2, 14.2]) {
      const bushing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.1, 2.1, shoeH + 1.2, 16)), mats.accent);
      bushing.position.set(dieX, yUpperShoeBotRest + shoeH * 0.5, gz);
      ramGrp.add(bushing);
    }

    // Bonnet panel resting cleanly on female die top inside the C-frame throat clearance (z width = 23)
    const xSheetMin = xBack + spineH + 7.5;
    const xSheetMax = xTip + 14;
    const sheetW = Math.max(20, xSheetMax - xSheetMin);
    const sheetD = 23;
    const sheetCenterX = (xSheetMin + xSheetMax) * 0.5;
    const sheetGeo = trackGeo(new THREE.BoxGeometry(sheetW, sheetH, sheetD, 24, 1, 14));
    const sheetPosAttr = sheetGeo.attributes.position as THREE.BufferAttribute;
    const sheetOrigY = new Float32Array(sheetPosAttr.count);
    const stampWeight = new Float32Array(sheetPosAttr.count);
    const dieLocalX = dieX - sheetCenterX;
    for (let i = 0; i < sheetPosAttr.count; i++) {
      const vx = sheetPosAttr.getX(i);
      const vy = sheetPosAttr.getY(i);
      const vz = sheetPosAttr.getZ(i);
      sheetOrigY[i] = vy;
      const dx = (vx - dieLocalX) / 4.2;
      const dz = vz / 7.8;
      if (Math.abs(dx) < 1 && Math.abs(dz) < 1) {
        stampWeight[i] = Math.cos(dx * Math.PI * 0.5) * Math.cos(dz * Math.PI * 0.5);
      } else {
        stampWeight[i] = 0;
      }
    }
    const bonnetSheet = new THREE.Mesh(sheetGeo, mats.sheet);
    bonnetSheet.position.set(sheetCenterX, yDieTop + sheetH * 0.5, 0);
    workGroup.add(bonnetSheet);

    let lastForm01 = -1;
    const contactS = daylightGap / strokeTravel;

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: 148,
      handle: {
        toolId: 'louvre-press-frame',
        apply: (s, e) => {
          const clampedS = Math.max(0, Math.min(1, s));
          const down = clampedS * strokeTravel;
          ramGrp.position.y = -down + e * 22;
          lowerDieGrp.position.y = e * 5;
          workGroup.position.y = e * 13;

          const springScale = Math.max(0.35, (springRestH - down) / springRestH);
          for (const spr of retSprings) {
            spr.scale.y = springScale;
          }

          const form01 = clampedS <= contactS ? 0 : (clampedS - contactS) / (1 - contactS);
          if (Math.abs(form01 - lastForm01) > 1e-4) {
            lastForm01 = form01;
            const plunge = form01 * (strokeTravel - daylightGap);
            for (let i = 0; i < sheetPosAttr.count; i++) {
              sheetPosAttr.setY(i, sheetOrigY[i] - stampWeight[i] * plunge);
            }
            sheetPosAttr.needsUpdate = true;
            sheetGeo.computeVertexNormals();
          }
        },
      },
    };
  }

  // =========================================================================
  // 15. CAR-LENGTH CHASSIS DATUM TABLE / FRAME JIG
  // =========================================================================
  if (toolId === 'chassis-datum-table') {
    const lenS = Math.max(96, Math.min(136, Number(m.length ?? 3600) * 0.032));
    const widS = Math.max(32, Math.min(52, Number(m.width ?? 1100) * 0.036));
    const legPairs = Math.max(2, Math.min(5, Math.round(Number(m.legPairs ?? 3))));

    const baseGrp = new THREE.Group();
    const bridgesGrp = new THREE.Group();
    const towersGrp = new THREE.Group();
    root.add(baseGrp, bridgesGrp, towersGrp);

    // Twin Main RHS Datum Rails
    for (const sz of [-widS * 0.5, widS * 0.5]) {
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(lenS, 7, 5)), mats.housing);
      rail.position.set(0, -4, sz);
      addEdges(rail);
      baseGrp.add(rail);

      // Leveling jack-screw legs along each rail
      for (let i = 0; i < legPairs; i++) {
        const lx = -lenS * 0.44 + (i / Math.max(1, legPairs - 1)) * (lenS * 0.88);
        const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.5, 28, 4.5)), mats.lowerDie);
        leg.position.set(lx, -21, sz);
        addEdges(leg);
        const jackScrew = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.1, 6, 12)), mats.pin);
        jackScrew.position.set(lx, -37, sz);
        const footPad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.6, 3.6, 1.5, 16)), mats.accent);
        footPad.position.set(lx, -40, sz);
        baseGrp.add(leg, jackScrew, footPad);
      }
    }

    // End Cross-Members
    for (const ex of [-lenS * 0.47, lenS * 0.47]) {
      const xBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5, 6, widS - 5)), mats.lowerDie);
      xBar.position.set(ex, -4, 0);
      addEdges(xBar);
      baseGrp.add(xBar);
    }

    // 4× Sliding Cross-Bridges + Adjustable Datum Towers
    const bridgeXs = [-lenS * 0.34, -lenS * 0.12, lenS * 0.14, lenS * 0.34];
    for (const bx of bridgeXs) {
      const bridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.5, 4.5, widS + 10)), mats.jaw);
      bridge.position.set(bx, 1.75, 0);
      addEdges(bridge);
      bridgesGrp.add(bridge);

      for (const tz of [-widS * 0.34, widS * 0.34]) {
        const tower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 16, 3.2)), mats.accent);
        tower.position.set(bx, 12, tz);
        addEdges(tower);
        const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6, 2.2, 6)), mats.pin);
        cap.position.set(bx, 20.6, tz);
        towersGrp.add(tower, cap);
      }
    }

    // Ladder Chassis Workpiece resting on datum towers
    for (const cz of [-widS * 0.34, widS * 0.34]) {
      const cRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(lenS * 0.78, 3.6, 2.8)), mats.sheet);
      cRail.position.set(0, 23.5, cz);
      addEdges(cRail);
      workGroup.add(cRail);
    }
    for (const cx of [-lenS * 0.34, 0, lenS * 0.34]) {
      const cCross = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 3.2, widS * 0.68)), mats.sheet);
      cCross.position.set(cx, 23.5, 0);
      workGroup.add(cCross);
    }

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: 175,
      handle: {
        toolId: 'chassis-datum-table',
        apply: (s, e) => {
          // Stroke slides cross-bridges & datum towers smoothly fore/aft along rails
          const slide = (s - 0.5) * 14;
          bridgesGrp.position.x = slide;
          towersGrp.position.x = slide;
          bridgesGrp.position.y = e * 10;
          towersGrp.position.y = e * 20;
          workGroup.position.y = e * 28;
        },
      },
    };
  }

  // =========================================================================
  // 16. BENCHTOP UNIVERSAL COMPACT BENDER (HOSSFELD-STYLE)
  // =========================================================================
  if (toolId === 'universal-compact-bender') {
    const isRoundRod = String(m.stockProfile ?? '') === 'round-rod-mild';
    const dieR = Math.max(8, Math.min(15, Number(m.dieR ?? 25) * 0.42));
    const barT = Math.max(2.0, Math.min(4.5, Number(m.barT ?? 8) * 0.34));
    const barH = isRoundRod
      ? Math.max(3.6, barT * 1.1)
      : Math.max(6.0, Math.min(12.5, Number(m.barW ?? 50) * 0.16));
    const pinR = Math.min(dieR - 2.5, Math.max(2.8, Math.min(5.2, Number(m.pinDia ?? 32) * 0.115)));
    const handleLen = Math.max(50, Math.min(80, Number(m.handleL ?? 1100) * 0.058));
    const rollerR = 3.8;
    const rMid = dieR + barT * 0.5;
    const rRollerCenter = dieR + barT + rollerR;
    const workCenterY = 13.75;

    const baseGrp = new THREE.Group();
    const dieGrp = new THREE.Group();
    const armGrp = new THREE.Group();
    root.add(baseGrp, dieGrp, armGrp);

    // Pedestal Column + Heavy Base Quadrant Plate + Degree Ring + Outer Clamp Back-Stop
    const floorPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(36, 3.5, 36)), mats.lowerDie);
    floorPlate.position.set(0, -34, 0);
    addEdges(floorPlate);
    const pedestal = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14, 32, 14)), mats.housing);
    pedestal.position.set(0, -16.25, 0);
    addEdges(pedestal);
    const topQuad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(44, 4.5, 42)), mats.housing);
    topQuad.position.set(0, 2.0, -2);
    addEdges(topQuad);
    const degRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(dieR + 2.5, dieR + 6.0, 32, 1, -Math.PI * 0.4, Math.PI * 0.95)),
      mats.accent
    );
    degRing.rotation.x = -Math.PI * 0.5;
    degRing.position.set(0, 4.3, 0);

    // Back-stop sits on the OUTSIDE (-Z) of the clamped bar leg so it pins the bar against the die
    const backStopH = Math.max(10.5, barH + 3.5);
    const backStop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12, backStopH, 6.5)), mats.lowerDie);
    backStop.position.set(-14.5, 4.25 + backStopH * 0.5, -(dieR + barT + 3.25));
    addEdges(backStop);
    const clampScrew = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.4, 1.4, 6, 12)), mats.pin);
    clampScrew.rotation.x = Math.PI * 0.5;
    clampScrew.position.set(-14.5, workCenterY, -(dieR + barT + 8.5));
    const clampHandle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.0, 1.0, 7, 10)), mats.accent);
    clampHandle.rotation.z = Math.PI * 0.5;
    clampHandle.position.set(-14.5, workCenterY, -(dieR + barT + 11.2));
    baseGrp.add(floorPlate, pedestal, topQuad, degRing, backStop, clampScrew, clampHandle);

    // Main Hardened Pivot Pin + Interchangeable Forming Die
    const pivotPin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(pinR, pinR, 28, 22)), mats.pin);
    pivotPin.position.set(0, 15.0, 0);
    const formDie = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(dieR, dieR, 12.5, 28)), mats.accent);
    formDie.position.set(0, workCenterY, 0);
    addEdges(formDie, 30);
    dieGrp.add(pivotPin, formDie);

    // Twin Straddle Swing Arm + Hardened Follower Roller + Handle Socket & Telescoping Bar
    armGrp.position.set(0, workCenterY, 0);
    armGrp.rotation.y = Math.PI * 0.5;
    const plateLen = rRollerCenter + 17;
    for (const sy of [-8.0, 8.0]) {
      const armPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(plateLen, 2.6, 12.2)), mats.jaw);
      armPlate.position.set(plateLen * 0.5 - 5.5, sy, 0);
      addEdges(armPlate);
      armGrp.add(armPlate);
    }
    const rollerPin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.8, 1.8, 18.8, 16)), mats.pin);
    rollerPin.position.set(rRollerCenter, 0, 0);
    const roller = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rollerR, rollerR, 12.8, 22)), mats.pin);
    roller.position.set(rRollerCenter, 0, 0);
    addEdges(roller, 30);
    const socketBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13, 5.4, 5.4)), mats.housing);
    socketBlock.position.set(rRollerCenter + rollerR + 5.5, 0, 0);
    addEdges(socketBlock);
    const handleStart = rRollerCenter + rollerR + 6;
    const handleBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.0, 2.0, handleLen, 16)), mats.lowerDie);
    handleBar.rotation.z = Math.PI * 0.5;
    handleBar.position.set(handleStart + handleLen * 0.5, 0, 0);
    const grip = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.5, 2.5, 16, 16)), mats.accent);
    grip.rotation.z = Math.PI * 0.5;
    grip.position.set(handleStart + handleLen - 6, 0, 0);
    armGrp.add(rollerPin, roller, socketBlock, handleBar, grip);

    // Pre-allocated parametric BufferGeometry for bar stock so it bends cleanly around the die
    // without allocating memory per frame or intersecting the rotating follower roller/handle.
    const nSeg = 52;
    const clampedLen = 24;
    const freeLen = 36;
    const totalLen = clampedLen + freeLen;
    const quadCount = 4 * nSeg + 2;
    const vertCount = quadCount * 4;
    const posArr = new Float32Array(vertCount * 3);
    const normArr = new Float32Array(vertCount * 3);
    const idxArr = new Uint16Array(quadCount * 6);
    for (let q = 0; q < quadCount; q++) {
      const vb = q * 4;
      const ib = q * 6;
      idxArr[ib] = vb;
      idxArr[ib + 1] = vb + 1;
      idxArr[ib + 2] = vb + 2;
      idxArr[ib + 3] = vb;
      idxArr[ib + 4] = vb + 2;
      idxArr[ib + 5] = vb + 3;
    }
    const barGeo = trackGeo(new THREE.BufferGeometry());
    const barPosAttr = new THREE.BufferAttribute(posArr, 3);
    const barNormAttr = new THREE.BufferAttribute(normArr, 3);
    barGeo.setAttribute('position', barPosAttr);
    barGeo.setAttribute('normal', barNormAttr);
    barGeo.setIndex(new THREE.BufferAttribute(idxArr, 1));
    const barStockMesh = new THREE.Mesh(barGeo, mats.sheet);

    const edgeSegCount = 4 * nSeg + 8;
    const edgePosArr = new Float32Array(edgeSegCount * 2 * 3);
    const barEdgeGeo = trackGeo(new THREE.BufferGeometry());
    const barEdgeAttr = new THREE.BufferAttribute(edgePosArr, 3);
    barEdgeGeo.setAttribute('position', barEdgeAttr);
    const barEdgeLines = new THREE.LineSegments(barEdgeGeo, mats.edgeLine);
    workGroup.add(barStockMesh, barEdgeLines);

    // Pre-allocated station scratch arrays (zero GC allocations during animation)
    const stIx = new Float32Array(nSeg + 1);
    const stIz = new Float32Array(nSeg + 1);
    const stOx = new Float32Array(nSeg + 1);
    const stOz = new Float32Array(nSeg + 1);
    const stNx = new Float32Array(nSeg + 1);
    const stNz = new Float32Array(nSeg + 1);
    const halfT = barT * 0.5;
    const yBot = workCenterY - barH * 0.5;
    const yTop = workCenterY + barH * 0.5;

    const writeQuad = (
      qIdx: number,
      ax: number, ay: number, az: number, anx: number, any: number, anz: number,
      bx: number, by: number, bz: number, bnx: number, bny: number, bnz: number,
      cx: number, cy: number, cz: number, cnx: number, cny: number, cnz: number,
      dx: number, dy: number, dz: number, dnx: number, dny: number, dnz: number
    ) => {
      const o = qIdx * 12;
      posArr[o] = ax; posArr[o + 1] = ay; posArr[o + 2] = az;
      posArr[o + 3] = bx; posArr[o + 4] = by; posArr[o + 5] = bz;
      posArr[o + 6] = cx; posArr[o + 7] = cy; posArr[o + 8] = cz;
      posArr[o + 9] = dx; posArr[o + 10] = dy; posArr[o + 11] = dz;
      normArr[o] = anx; normArr[o + 1] = any; normArr[o + 2] = anz;
      normArr[o + 3] = bnx; normArr[o + 4] = bny; normArr[o + 5] = bnz;
      normArr[o + 6] = cnx; normArr[o + 7] = cny; normArr[o + 8] = cnz;
      normArr[o + 9] = dnx; normArr[o + 10] = dny; normArr[o + 11] = dnz;
    };

    const writeEdgeSeg = (
      sIdx: number,
      ax: number, ay: number, az: number,
      bx: number, by: number, bz: number
    ) => {
      const o = sIdx * 6;
      edgePosArr[o] = ax; edgePosArr[o + 1] = ay; edgePosArr[o + 2] = az;
      edgePosArr[o + 3] = bx; edgePosArr[o + 4] = by; edgePosArr[o + 5] = bz;
    };

    let lastRenderedBendRad = -1;
    const updateBentBar = (bendRad: number) => {
      if (Math.abs(bendRad - lastRenderedBendRad) < 1e-5) return;
      lastRenderedBendRad = bendRad;

      const arcLen = rMid * bendRad;
      const phiEnd = -Math.PI * 0.5 + bendRad;
      const nxEnd = Math.cos(phiEnd);
      const nzEnd = Math.sin(phiEnd);
      const txEnd = -nzEnd;
      const tzEnd = nxEnd;

      for (let i = 0; i <= nSeg; i++) {
        const u = (i / nSeg) * totalLen;
        let cx: number;
        let cz: number;
        let nx: number;
        let nz: number;
        if (u <= clampedLen) {
          cx = -clampedLen + u;
          cz = -rMid;
          nx = 0;
          nz = -1;
        } else {
          const sArc = u - clampedLen;
          if (bendRad > 1e-5 && sArc <= arcLen) {
            const phi = -Math.PI * 0.5 + sArc / rMid;
            nx = Math.cos(phi);
            nz = Math.sin(phi);
            cx = rMid * nx;
            cz = rMid * nz;
          } else {
            const sTail = sArc - arcLen;
            nx = nxEnd;
            nz = nzEnd;
            cx = rMid * nx + txEnd * sTail;
            cz = rMid * nz + tzEnd * sTail;
          }
        }
        stNx[i] = nx;
        stNz[i] = nz;
        stIx[i] = cx - nx * halfT;
        stIz[i] = cz - nz * halfT;
        stOx[i] = cx + nx * halfT;
        stOz[i] = cz + nz * halfT;
      }

      let q = 0;
      let es = 0;
      for (let i = 0; i < nSeg; i++) {
        const ix0 = stIx[i], iz0 = stIz[i], ox0 = stOx[i], oz0 = stOz[i];
        const ix1 = stIx[i + 1], iz1 = stIz[i + 1], ox1 = stOx[i + 1], oz1 = stOz[i + 1];
        const nx0 = stNx[i], nz0 = stNz[i], nx1 = stNx[i + 1], nz1 = stNz[i + 1];

        // Top (+Y)
        writeQuad(q++,
          ix0, yTop, iz0, 0, 1, 0,
          ix1, yTop, iz1, 0, 1, 0,
          ox1, yTop, oz1, 0, 1, 0,
          ox0, yTop, oz0, 0, 1, 0
        );
        // Bottom (-Y)
        writeQuad(q++,
          ox0, yBot, oz0, 0, -1, 0,
          ox1, yBot, oz1, 0, -1, 0,
          ix1, yBot, iz1, 0, -1, 0,
          ix0, yBot, iz0, 0, -1, 0
        );
        // Outer (+N)
        writeQuad(q++,
          ox0, yBot, oz0, nx0, 0, nz0,
          ox0, yTop, oz0, nx0, 0, nz0,
          ox1, yTop, oz1, nx1, 0, nz1,
          ox1, yBot, oz1, nx1, 0, nz1
        );
        // Inner (-N)
        writeQuad(q++,
          ix0, yTop, iz0, -nx0, 0, -nz0,
          ix0, yBot, iz0, -nx0, 0, -nz0,
          ix1, yBot, iz1, -nx1, 0, -nz1,
          ix1, yTop, iz1, -nx1, 0, -nz1
        );

        // 4 longitudinal corner lines
        writeEdgeSeg(es++, ix0, yTop, iz0, ix1, yTop, iz1);
        writeEdgeSeg(es++, ox0, yTop, oz0, ox1, yTop, oz1);
        writeEdgeSeg(es++, ox0, yBot, oz0, ox1, yBot, oz1);
        writeEdgeSeg(es++, ix0, yBot, iz0, ix1, yBot, iz1);
      }

      // Start Cap (i = 0, normal -X)
      writeQuad(q++,
        stIx[0], yBot, stIz[0], -1, 0, 0,
        stIx[0], yTop, stIz[0], -1, 0, 0,
        stOx[0], yTop, stOz[0], -1, 0, 0,
        stOx[0], yBot, stOz[0], -1, 0, 0
      );
      // End Cap (i = nSeg, normal +tailTangent)
      writeQuad(q++,
        stOx[nSeg], yBot, stOz[nSeg], txEnd, 0, tzEnd,
        stOx[nSeg], yTop, stOz[nSeg], txEnd, 0, tzEnd,
        stIx[nSeg], yTop, stIz[nSeg], txEnd, 0, tzEnd,
        stIx[nSeg], yBot, stIz[nSeg], txEnd, 0, tzEnd
      );

      // End-cap outline edges
      writeEdgeSeg(es++, stIx[0], yBot, stIz[0], stIx[0], yTop, stIz[0]);
      writeEdgeSeg(es++, stIx[0], yTop, stIz[0], stOx[0], yTop, stOz[0]);
      writeEdgeSeg(es++, stOx[0], yTop, stOz[0], stOx[0], yBot, stOz[0]);
      writeEdgeSeg(es++, stOx[0], yBot, stOz[0], stIx[0], yBot, stIz[0]);

      writeEdgeSeg(es++, stIx[nSeg], yBot, stIz[nSeg], stIx[nSeg], yTop, stIz[nSeg]);
      writeEdgeSeg(es++, stIx[nSeg], yTop, stIz[nSeg], stOx[nSeg], yTop, stOz[nSeg]);
      writeEdgeSeg(es++, stOx[nSeg], yTop, stOz[nSeg], stOx[nSeg], yBot, stOz[nSeg]);
      writeEdgeSeg(es++, stOx[nSeg], yBot, stOz[nSeg], stIx[nSeg], yBot, stIz[nSeg]);

      barPosAttr.needsUpdate = true;
      barNormAttr.needsUpdate = true;
      barEdgeAttr.needsUpdate = true;
      barGeo.computeBoundingSphere();
      barEdgeGeo.computeBoundingSphere();
    };

    updateBentBar(0);

    const maxBendRad = (125 * Math.PI) / 180;

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: 145,
      handle: {
        toolId: 'universal-compact-bender',
        apply: (s, e) => {
          const bendRad = Math.max(0, Math.min(1, s)) * maxBendRad;
          // Sweep swing arm & follower roller smoothly around die while dynamically forming the bar
          armGrp.rotation.y = Math.PI * 0.5 - bendRad;
          updateBentBar(bendRad);
          dieGrp.position.y = e * 14;
          armGrp.position.y = workCenterY + e * 22;
          baseGrp.position.y = -e * 10;
        },
      },
    };
  }

  // =========================================================================
  // 17. UNIVERSAL ENGINE RUN-IN & TEST STAND
  // =========================================================================
  if (toolId === 'engine-run-stand') {
    const standL = Math.max(76, Math.min(108, Number(m.standL ?? 1150) * 0.08));
    const standW = Math.max(46, Math.min(72, Number(m.standW ?? 760) * 0.072));

    const chassisGrp = new THREE.Group();
    const mountsGrp = new THREE.Group();
    const radGrp = new THREE.Group();
    const mastGrp = new THREE.Group();
    root.add(chassisGrp, mountsGrp, radGrp, mastGrp);

    // Twin Rolling RHS Rails + Crossbars + 4 Locking Swivel Castors
    for (const sz of [-standW * 0.5, standW * 0.5]) {
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(standL, 5.5, 5.5)), mats.housing);
      rail.position.set(0, -24, sz);
      addEdges(rail);
      chassisGrp.add(rail);

      for (const cx of [-standL * 0.44, standL * 0.44]) {
        const wheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.8, 4.8, 3.2, 18)), mats.lowerDie);
        wheel.rotation.x = Math.PI * 0.5;
        wheel.position.set(cx, -31.5, sz);
        const fork = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5, 4.5, 5)), mats.pin);
        fork.position.set(cx, -27.5, sz);
        chassisGrp.add(wheel, fork);
      }
    }
    for (const cx of [-standL * 0.46, 0, standL * 0.46]) {
      const xBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5, 5, standW - 5)), mats.housing);
      xBar.position.set(cx, -24, 0);
      addEdges(xBar);
      chassisGrp.add(xBar);
    }
    // Low Battery Tray
    const batBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18, 12, 14)), mats.lowerDie);
    batBox.position.set(standL * 0.24, -15, 0);
    addEdges(batBox);
    chassisGrp.add(batBox);

    // 4× Sliding Adjustable Motor-Mount Towers
    for (const mx of [-standL * 0.16, standL * 0.18]) {
      for (const mz of [-standW * 0.5, standW * 0.5]) {
        const sleeve = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9, 7.5, 7.5)), mats.accent);
        sleeve.position.set(mx, -24, mz);
        addEdges(sleeve);
        const upright = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.5, 22, 4.5)), mats.jaw);
        upright.position.set(mx, -11, mz * 0.78);
        addEdges(upright);
        const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.5, 4.5, Math.abs(mz * 0.35))), mats.jaw);
        arm.position.set(mx, -22, mz * 0.88);
        const mountZ = mz * 0.78;
        const earLen = Math.max(4, Math.abs(mountZ) - 11.5);
        const mountEar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 3.6, earLen)), mats.accent);
        mountEar.position.set(mx, -1.5, Math.sign(mz) * (11.5 + earLen * 0.5));
        addEdges(mountEar);
        mountsGrp.add(sleeve, upright, arm, mountEar);
      }
    }

    // Front Removable Radiator & Electric Fan Cradle
    const radCore = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.5, 34, standW * 0.82)), mats.jaw);
    radCore.position.set(-standL * 0.44, -4, 0);
    addEdges(radCore);
    const fanShroud = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(11, 11, 2.5, 20)), mats.lowerDie);
    fanShroud.rotation.z = Math.PI * 0.5;
    fanShroud.position.set(-standL * 0.40, -4, 0);
    radGrp.add(radCore, fanShroud);

    // Rear Instrument & Kill-Switch Control Mast
    const mastPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4, 46, 4)), mats.housing);
    mastPost.position.set(standL * 0.44, 2, -standW * 0.32);
    addEdges(mastPost);
    const dashPanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10, 12, 22)), mats.accent);
    dashPanel.rotation.z = -0.35;
    dashPanel.position.set(standL * 0.44, 26, -standW * 0.18);
    addEdges(dashPanel);
    mastGrp.add(mastPost, dashPanel);

    // Swapped Engine Block + Twin Valve Covers resting on Mount Towers
    const engBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(38, 22, 24)), mats.sheet);
    engBlock.position.set(0, 8, 0);
    addEdges(engBlock);
    for (const vz of [-11, 11]) {
      const vCover = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(34, 6, 8)), mats.accent);
      vCover.position.set(0, 22, vz);
      vCover.rotation.x = vz > 0 ? 0.55 : -0.55;
      addEdges(vCover);
      workGroup.add(vCover);
    }
    const sump = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(32, 8, 18)), mats.lowerDie);
    sump.position.set(0, -6, 0);
    workGroup.add(engBlock, sump);

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: 162,
      handle: {
        toolId: 'engine-run-stand',
        apply: (s, e) => {
          const slide = (s - 0.5) * 10;
          mountsGrp.position.x = slide;
          workGroup.position.x = slide;
          workGroup.rotation.x = Math.sin(s * Math.PI * 2) * 0.04;
          workGroup.position.y = e * 22;
          radGrp.position.x = -e * 16;
          mastGrp.position.x = e * 14;
        },
      },
    };
  }

  // =========================================================================
  // 18. UNIVERSAL VEHICLE BODYSHELL ROTISSERIE (MK2 ESCORT + GENERIC)
  // =========================================================================
  if (toolId === 'vehicle-rotisserie') {
    const balanceDrive = String(m.balanceDrive ?? 'manual-pin-jack');
  const isWormCrank = balanceDrive === 'worm-gear-crank';
  const bodyLmm = Number(m.bodyLength ?? m.bodyL ?? 3980);
  const bodyWmm = Number(m.bodyWidth ?? m.bodyW ?? 1570);
  const bodyHmm = Number(m.bodyHeight ?? m.bodyH ?? 1080);
  const cgHmm = Number(m.cgH ?? 380);
  const mountSpanMm = Number(m.mountSpan ?? 820);
  const maxSwingRmm = Number(m.maxSwingR ?? 885);
  const standTrackWmm = Number(m.standTrackW ?? 1193);
  const spindleODmm = Number(m.spindleOD ?? 50.8);

  // Uniform world scaling so MK2 Escort (~4 m) up to large trucks (~5.2 m) fit viewport cleanly
  const sc = Math.min(0.028, 124 / Math.max(3600, bodyLmm));
  const bodyL = bodyLmm * sc;
  const bodyW = bodyWmm * sc;
  const bodyH = bodyHmm * sc;
  const cgH = cgHmm * sc;
  const mountSpan = mountSpanMm * sc;
  const maxSwingR = maxSwingRmm * sc;
  const trackW = Math.max(30, standTrackWmm * sc);
  const spindleR = Math.max(1.1, spindleODmm * 0.5 * sc * 1.45);

  const floorY = -30;
  const railCenterY = floorY + 5.2;
  const liftTravel = 5.5;
  // Guarantee full 360-degree swing clearance above floor and center tie-beam once lifted
  const fullPivotY = railCenterY + maxSwingR + 5.2;
  const basePivotY = fullPivotY - liftTravel;
  const standHalfX = bodyL * 0.5 + 14;
  const outriggerL = 25;
  const outerMastH = Math.max(22, fullPivotY - railCenterY - 2);

  const tieBeamGrp = new THREE.Group();
  root.add(tieBeamGrp);

  // Center Telescoping Anti-Splay Floor Tie-Beam (outer 60x60 + inner 50x50 RHS)
  const tieOuter = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(standHalfX * 1.15, 3.0, 3.0)),
    mats.housing
  );
  tieOuter.position.set(-standHalfX * 0.2, railCenterY, 0);
  addEdges(tieOuter);
  const tieInner = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(standHalfX * 1.95, 2.3, 2.3)),
    mats.jaw
  );
  tieInner.position.set(0, railCenterY, 0);
  addEdges(tieInner);
  tieBeamGrp.add(tieOuter, tieInner);

  const buildRotisserieStand = (dir: -1 | 1) => {
    const standGrp = new THREE.Group();
    standGrp.position.set(dir * standHalfX, 0, 0);
    root.add(standGrp);

    // H-Base Crossbar + Twin Outrigger Feet + Diagonal Mast Gussets
    const crossBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.4, 3.4, trackW)),
      mats.housing
    );
    crossBar.position.set(0, railCenterY, 0);
    addEdges(crossBar);
    standGrp.add(crossBar);

    for (const sz of [-trackW * 0.5, trackW * 0.5]) {
      const leg = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(outriggerL, 3.2, 3.2)),
        mats.housing
      );
      leg.position.set(-dir * outriggerL * 0.35, railCenterY, sz);
      addEdges(leg);
      standGrp.add(leg);

      // Locking Poly Castors at outer leg tips + front/rear stabilizer ends (6 total across rig)
      for (const lx of [-dir * outriggerL * 0.72, dir * outriggerL * 0.08]) {
        const wheel = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(2.3, 2.3, 1.4, 16)),
          mats.lowerDie
        );
        wheel.rotation.x = Math.PI * 0.5;
        wheel.position.set(lx, floorY + 2.3, sz);
        const fork = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(2.4, 2.0, 2.4)),
          mats.pin
        );
        fork.position.set(lx, floorY + 3.9, sz);
        standGrp.add(wheel, fork);
      }

      // Side Diagonal Mast Brace
      const sideBraceLen = Math.hypot(trackW * 0.42, outerMastH * 0.52);
      const sideBrace = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.0, sideBraceLen, 2.0)),
        mats.housing
      );
      sideBrace.position.set(0, railCenterY + outerMastH * 0.28, sz * 0.52);
      sideBrace.rotation.x = -Math.sign(sz) * Math.atan2(trackW * 0.42, outerMastH * 0.52);
      addEdges(sideBrace);
      standGrp.add(sideBrace);
    }

    // Outer 80x80 Square Mast Column
    const outerMast = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.0, outerMastH, 4.0)),
      mats.housing
    );
    outerMast.position.set(0, railCenterY + outerMastH * 0.5, 0);
    addEdges(outerMast);
    standGrp.add(outerMast);

    // Rear Long-Ram Hydraulic Jack Cylinder (anchored on rear clevis tab)
    const jackBodyH = outerMastH * 0.62;
    const jackBody = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.55, 1.75, jackBodyH, 16)),
      mats.accent
    );
    jackBody.position.set(dir * 4.5, railCenterY + jackBodyH * 0.5 + 1.5, 0);
    addEdges(jackBody);
    const jackBase = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.8, 2.4, 4.0)),
      mats.lowerDie
    );
    jackBase.position.set(dir * 3.0, railCenterY + 1.5, 0);
    standGrp.add(jackBody, jackBase);

    // Telescoping Inner Lift Column + Pivot Sleeve + Jack Chrome Rod
    const liftGrp = new THREE.Group();
    liftGrp.position.set(0, basePivotY, 0);
    standGrp.add(liftGrp);

    const innerPostH = outerMastH * 0.85;
    const innerPost = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.2, innerPostH, 3.2)),
      mats.jaw
    );
    innerPost.position.set(0, -innerPostH * 0.5 + 2.5, 0);
    addEdges(innerPost);
    liftGrp.add(innerPost);

    // Upper Jack Top Bracket + Chrome Piston Rod
    const jackTopArm = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(6.0, 2.0, 3.0)),
      mats.pin
    );
    jackTopArm.position.set(dir * 2.5, 1.8, 0);
    const jackRod = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.85, 0.85, outerMastH * 0.55, 14)),
      mats.pin
    );
    jackRod.position.set(dir * 4.5, -outerMastH * 0.25, 0);
    liftGrp.add(jackTopArm, jackRod);

    // Outer Pivot Bearing Housing Sleeve
    const sleeveHsg = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(spindleR * 1.48, spindleR * 1.48, 7.2, 20)),
      mats.housing
    );
    sleeveHsg.rotation.z = Math.PI * 0.5;
    sleeveHsg.position.set(-dir * 1.8, 0, 0);
    addEdges(sleeveHsg);
    liftGrp.add(sleeveHsg);

    // Rotating Spindle + 12-Hole Index Disc (or Worm Gearbox) + CG Drop-Arm & Crossbar
    const rotHeadGrp = new THREE.Group();
    rotHeadGrp.position.set(0, 0, 0);
    liftGrp.add(rotHeadGrp);

    const spindle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(spindleR, spindleR, 12.5, 20)),
      mats.pin
    );
    spindle.rotation.z = Math.PI * 0.5;
    spindle.position.set(-dir * 5.2, 0, 0);
    rotHeadGrp.add(spindle);

    if (isWormCrank) {
      const wormBox = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.6, 7.6, 7.6)),
        mats.accent
      );
      wormBox.position.set(-dir * 6.5, 0, 0);
      addEdges(wormBox);
      const crankArm = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.2, 7.5, 1.4)),
        mats.pin
      );
      crankArm.position.set(-dir * 6.5, 4.8, 4.4);
      const crankKnob = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.6, 0.6, 3.2, 12)),
        mats.lowerDie
      );
      crankKnob.rotation.z = Math.PI * 0.5;
      crankKnob.position.set(-dir * 8.2, 8.2, 4.4);
      rotHeadGrp.add(wormBox, crankArm, crankKnob);
    } else {
      const indexDisc = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(4.8, 4.8, 1.0, 24)),
        mats.accent
      );
      indexDisc.rotation.z = Math.PI * 0.5;
      indexDisc.position.set(-dir * 6.6, 0, 0);
      addEdges(indexDisc);
      rotHeadGrp.add(indexDisc);
    }

    // Vertical CG Balance Drop-Arm + M20 Acme Screw + Universal Rail Crossbar
    const dropArmX = -dir * 10.6;
    const dropTravel = Math.max(12, cgH + 4);
    const dropOuter = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.6, dropTravel, 2.6)),
      mats.jaw
    );
    dropOuter.position.set(dropArmX, -cgH * 0.35, 0);
    addEdges(dropOuter);

    const dropInner = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.1, cgH + 3.0, 2.1)),
      mats.housing
    );
    dropInner.position.set(dropArmX, -cgH * 0.5 - 0.8, 0);
    addEdges(dropInner);

    // Acme CG Balance Screw & Top Turning Nut
    const acmeScrew = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.6, 0.6, dropTravel * 0.9, 12)),
      mats.pin
    );
    acmeScrew.position.set(dropArmX, -cgH * 0.2 + 3.2, 0);
    const acmeHex = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.3, 1.3, 1.4, 6)),
      mats.accent
    );
    acmeHex.position.set(dropArmX, dropTravel * 0.25 + 3.8, 0);
    rotHeadGrp.add(dropOuter, dropInner, acmeScrew, acmeHex);

    // Adjustable Bumper / Chassis-Rail Mount Crossbar at y = -cgH
    const mountBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.4, 2.4, mountSpan + 7)),
      mats.jaw
    );
    mountBar.position.set(dropArmX, -cgH, 0);
    addEdges(mountBar);
    rotHeadGrp.add(mountBar);

    for (const mz of [-mountSpan * 0.5, mountSpan * 0.5]) {
      const mountSleeve = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.1, 3.1, 3.2)),
        mats.accent
      );
      mountSleeve.position.set(dropArmX, -cgH, mz);
      addEdges(mountSleeve);
      const railBracket = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(5.8, 3.2, 1.6)),
        mats.pin
      );
      railBracket.position.set(dropArmX - dir * 2.6, -cgH, mz);
      addEdges(railBracket);
      rotHeadGrp.add(mountSleeve, railBracket);
    }

    return { standGrp, liftGrp, rotHeadGrp };
  };

  const frontStand = buildRotisserieStand(-1);
  const rearStand = buildRotisserieStand(1);

  // =========================================================================
  // SCALABLE CAR BODYSHELL SILHOUETTE (CENTERED AT TRUE BALANCED CG AXIS)
  // =========================================================================
  const shellGrp = new THREE.Group();
  workGroup.add(shellGrp);

  const yRail = -cgH;
  const sillH = bodyH * 0.14;
  const waistY = yRail + bodyH * 0.48;
  const roofY = yRail + bodyH;
  const hoodL = bodyL * 0.29;
  const cabinL = bodyL * 0.43;
  const trunkL = bodyL * 0.22;

  // Twin Main Longitudinal Chassis Frame Rails (bolt to rotisserie brackets at ±mountSpan/2)
  for (const rz of [-mountSpan * 0.5, mountSpan * 0.5]) {
    const chassisRail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bodyL * 0.98, 2.2, 2.4)),
      mats.lowerDie
    );
    chassisRail.position.set(0, yRail, rz);
    addEdges(chassisRail);
    shellGrp.add(chassisRail);
  }

  // Floorpan + Transmission Tunnel
  const floorPan = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(bodyL * 0.88, 1.2, bodyW * 0.86)),
    mats.sheet
  );
  floorPan.position.set(0, yRail + 1.0, 0);
  addEdges(floorPan);
  shellGrp.add(floorPan);

  // Lower Rocker Sills (Left & Right)
  for (const sz of [-bodyW * 0.46, bodyW * 0.46]) {
    const sill = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bodyL * 0.82, sillH, 2.6)),
      mats.sheet
    );
    sill.position.set(0, yRail + sillH * 0.5, sz);
    addEdges(sill);
    shellGrp.add(sill);
  }

  // Front Inner Wings / Engine Bay Apron + Slam Panel
  const frontBayX = -bodyL * 0.5 + hoodL * 0.5;
  for (const fz of [-bodyW * 0.43, bodyW * 0.43]) {
    const fender = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(hoodL, bodyH * 0.42, 2.2)),
      mats.sheet
    );
    fender.position.set(frontBayX, yRail + bodyH * 0.25, fz);
    addEdges(fender);
    shellGrp.add(fender);
  }
  const frontSlam = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.2, bodyH * 0.36, bodyW * 0.90)),
    mats.sheet
  );
  frontSlam.position.set(-bodyL * 0.49, yRail + bodyH * 0.22, 0);
  addEdges(frontSlam);
  const cowlPanel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.2, bodyH * 0.44, bodyW * 0.92)),
    mats.sheet
  );
  cowlPanel.position.set(-bodyL * 0.5 + hoodL, yRail + bodyH * 0.24, 0);
  addEdges(cowlPanel);
  shellGrp.add(frontSlam, cowlPanel);

  // Rear Quarter Panels + Boot / Rear Valance
  const rearQtrX = bodyL * 0.5 - trunkL * 0.55;
  for (const rz of [-bodyW * 0.45, bodyW * 0.45]) {
    const rearQtr = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(trunkL * 1.15, bodyH * 0.45, 2.4)),
      mats.sheet
    );
    rearQtr.position.set(rearQtrX, yRail + bodyH * 0.26, rz);
    addEdges(rearQtr);
    shellGrp.add(rearQtr);
  }
  const rearValance = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.2, bodyH * 0.38, bodyW * 0.92)),
    mats.sheet
  );
  rearValance.position.set(bodyL * 0.49, yRail + bodyH * 0.22, 0);
  const bootDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(trunkL * 0.95, 1.5, bodyW * 0.88)),
    mats.sheet
  );
  bootDeck.position.set(rearQtrX + 1.0, waistY - 1.2, 0);
  addEdges(rearValance);
  addEdges(bootDeck);
  shellGrp.add(rearValance, bootDeck);

  // Roof Turret Panel + A, B, C Pillars (classic Mk2 Escort greenhouse proportions)
  const roofL = cabinL * 0.68;
  const roofW = bodyW * 0.78;
  const roofCenterX = -bodyL * 0.5 + hoodL + cabinL * 0.48;
  const roofPanel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(roofL, 1.6, roofW)),
    mats.sheet
  );
  roofPanel.position.set(roofCenterX, roofY - 0.8, 0);
  addEdges(roofPanel);
  shellGrp.add(roofPanel);

  const pillarH = Math.max(6, roofY - waistY);
  const aBottomX = -bodyL * 0.5 + hoodL;
  const aTopX = roofCenterX - roofL * 0.48;
  const cTopX = roofCenterX + roofL * 0.48;
  const cBottomX = bodyL * 0.5 - trunkL * 0.9;
  const bX = (aTopX + cTopX) * 0.46;

  for (const side of [-1, 1]) {
    // A-pillar (windscreen rake)
    const aDx = aTopX - aBottomX;
    const aLen = Math.hypot(aDx, pillarH);
    const aPillar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.7, aLen, 1.8)),
      mats.sheet
    );
    aPillar.position.set((aBottomX + aTopX) * 0.5, waistY + pillarH * 0.5, side * bodyW * 0.41);
    aPillar.rotation.z = -Math.atan2(aDx, pillarH);
    aPillar.rotation.x = -side * 0.14;
    addEdges(aPillar);

    // B-pillar
    const bPillar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.8, pillarH, 1.6)),
      mats.sheet
    );
    bPillar.position.set(bX, waistY + pillarH * 0.5, side * bodyW * 0.41);
    bPillar.rotation.x = -side * 0.14;
    addEdges(bPillar);

    // C-pillar (Mk2 Escort swept quarter)
    const cDx = cBottomX - cTopX;
    const cLen = Math.hypot(cDx, pillarH);
    const cPillar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.6, cLen, 1.8)),
      mats.sheet
    );
    cPillar.position.set((cTopX + cBottomX) * 0.5, waistY + pillarH * 0.5, side * bodyW * 0.41);
    cPillar.rotation.z = Math.atan2(cDx, pillarH);
    cPillar.rotation.x = -side * 0.14;
    addEdges(cPillar);

    shellGrp.add(aPillar, bPillar, cPillar);
  }

  return {
    group: root,
    sheetMesh: workGroup,
    spanDist: Math.max(175, bodyL * 1.48),
    handle: {
      toolId: 'vehicle-rotisserie',
      apply: (s, e) => {
        // Phase 1 (s = 0..0.15): Twin long-ram jacks elevate masts smoothly to 360° clearance height
        // Phase 2 (s = 0.15..1.0): Full 360-degree balanced rotation around CG spindle axis
        const liftT = Math.min(1, s / 0.15);
        const liftSmooth = liftT * liftT * (3 - 2 * liftT);
        const pivotY = basePivotY + liftSmooth * liftTravel;
        const rotT = s <= 0.15 ? 0 : (s - 0.15) / 0.85;
        const rollAngle = rotT * Math.PI * 2;

        frontStand.liftGrp.position.y = pivotY;
        rearStand.liftGrp.position.y = pivotY;
        frontStand.rotHeadGrp.rotation.x = rollAngle;
        rearStand.rotHeadGrp.rotation.x = rollAngle;

        workGroup.position.y = pivotY + e * 8;
        workGroup.rotation.x = rollAngle;

        // Explode separation reveals H-base, telescoping tie-spine, spindle/index disc & CG drop-arm
        frontStand.standGrp.position.x = -standHalfX - e * 14;
        rearStand.standGrp.position.x = standHalfX + e * 14;
        frontStand.rotHeadGrp.position.x = e * 5;
        rearStand.rotHeadGrp.position.x = -e * 5;
        tieBeamGrp.position.y = -e * 8;
      },
    },
  };
  }

  // =========================================================================
  // 20. DIY BENCHTOP MINI LATHE (DRILL / DREMEL / SALVAGED DC MOTOR)
  // =========================================================================
  if (toolId === 'mini-lathe') {
    const drive = String(m.headstockDrive ?? 'corded-drill-43mm');
    const ways = String(m.bedWayStyle ?? 'twin-sbr-rails');
    const swingMm = Number(m.swingMm ?? 140);
    const centersMm = Number(m.centersMm ?? 300);
    const chuckDia = Number(m.chuckDia ?? 80);

    const sc = 0.22;
    const bedL = Math.max(96, Math.min(165, (centersMm + 250) * sc));
    const bedW = Math.max(24, Math.min(44, swingMm * 0.85 * sc));
    const centerY = Math.max(12, Math.min(28, swingMm * 0.5 * sc));
    const chuckR = Math.max(4.5, Math.min(13, chuckDia * 0.5 * sc));
    const baseY = -18;
    const waysY = baseY + 8.5;
    const spindleY = waysY + centerY;

    const bedGrp = new THREE.Group();
    const headGrp = new THREE.Group();
    const spindleSpinGrp = new THREE.Group();
    const carriageGrp = new THREE.Group();
    const tailGrp = new THREE.Group();
    root.add(bedGrp, headGrp, carriageGrp, tailGrp);

    // Heavy Channel Bed + Sand/Concrete Fill Strip + 4 Bolt-Down Feet
    const bedBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bedL, 7.5, bedW)), mats.housing);
    bedBody.position.set(0, baseY + 3.75, 0);
    addEdges(bedBody);
    bedGrp.add(bedBody);
    for (const fx of [-bedL * 0.44, bedL * 0.44]) {
      for (const fz of [-bedW * 0.44, bedW * 0.44]) {
        const foot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 3.2, 2.5, 14)), mats.lowerDie);
        foot.position.set(fx, baseY - 1.25, fz);
        bedGrp.add(foot);
      }
    }

    // Bed Ways (SBR16 Rails / Angle-Iron Ways / Twin Chrome Shafts)
    const railSpan = bedW * 0.7;
    for (const rz of [-railSpan * 0.5, railSpan * 0.5]) {
      if (ways === 'angle-iron-skate') {
        const angleWay = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bedL - 8, 3.4, 3.4)), mats.jaw);
        angleWay.rotation.x = Math.PI * 0.25;
        angleWay.position.set(2, waysY + 1.4, rz);
        addEdges(angleWay);
        bedGrp.add(angleWay);
      } else {
        if (ways === 'twin-sbr-rails') {
          const support = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bedL - 8, 2.6, 3.6)), mats.lowerDie);
          support.position.set(2, waysY + 0.4, rz);
          bedGrp.add(support);
        }
        const railRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.5, 1.5, bedL - 8, 16)), mats.pin);
        railRod.rotation.z = Math.PI * 0.5;
        railRod.position.set(2, waysY + 2.2, rz);
        bedGrp.add(railRod);
      }
    }

    // Front Z-Leadscrew + End Pillow Blocks + Feed Handwheel
    const leadZ = bedW * 0.5 + 3.2;
    const leadScrew = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.0, 1.0, bedL - 4, 14)), mats.accent);
    leadScrew.rotation.z = Math.PI * 0.5;
    leadScrew.position.set(2, baseY + 5.0, leadZ);
    const zWheelGrp = new THREE.Group();
    zWheelGrp.position.set(bedL * 0.5 + 2.5, baseY + 5.0, leadZ);
    const zWheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.2, 5.2, 1.8, 20)), mats.accent);
    zWheel.rotation.z = Math.PI * 0.5;
    addEdges(zWheel);
    const zKnob = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.9, 0.9, 3.4, 10)), mats.pin);
    zKnob.rotation.z = Math.PI * 0.5;
    zKnob.position.set(2.4, 3.8, 0);
    zWheelGrp.add(zWheel, zKnob);
    bedGrp.add(leadScrew, zWheelGrp);

    // Headstock Assembly (Left End)
    const headBaseX = -bedL * 0.34;
    const chuckX = headBaseX + 20;
    const bulkH = centerY + 6.5;

    // Twin Pillow-Block Spindle Bulkheads
    for (const bx of [headBaseX + 3, headBaseX + 13]) {
      const bulk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, bulkH, bedW * 0.85)), mats.jaw);
      bulk.position.set(bx, waysY + bulkH * 0.5 - 1, 0);
      addEdges(bulk);
      headGrp.add(bulk);
    }

    // Powerhead Drive (43mm Corded Drill / Dremel Rotary Tool / Salvaged Belt Motor)
    if (drive === 'treadmill-dc-belt') {
      const dcMotor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(6.8, 6.8, 17, 22)), mats.lowerDie);
      dcMotor.rotation.z = Math.PI * 0.5;
      dcMotor.position.set(headBaseX - 6, waysY + 7.5, -bedW * 0.55);
      addEdges(dcMotor);
      const topPulley = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.8, 4.6, 4.2, 18)), mats.pin);
      topPulley.rotation.z = Math.PI * 0.5;
      topPulley.position.set(headBaseX - 3.5, spindleY, 0);
      addEdges(topPulley);
      const botPulley = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.8, 4.8, 4.2, 18)), mats.pin);
      botPulley.rotation.z = Math.PI * 0.5;
      botPulley.position.set(headBaseX - 3.5, waysY + 7.5, -bedW * 0.55);
      headGrp.add(dcMotor, topPulley, botPulley);
    } else {
      const isDremel = drive === 'rotary-dremel-micro';
      const clampPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, bulkH, bedW * 0.78)), mats.housing);
      clampPlate.position.set(headBaseX - 8, waysY + bulkH * 0.5 - 1, 0);
      addEdges(clampPlate);
      const toolR = isDremel ? 3.8 : 6.4;
      const toolL = isDremel ? 18 : 22;
      const powerBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(toolR, toolR * 0.92, toolL, 20)), mats.sheet);
      powerBody.rotation.z = Math.PI * 0.5;
      powerBody.position.set(headBaseX - 8 - toolL * 0.5 - 1.2, spindleY, 0);
      addEdges(powerBody);
      headGrp.add(clampPlate, powerBody);
      if (!isDremel) {
        // Pistol grip handle of standard corded drill
        const grip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.5, 13, 4.5)), mats.sheet);
        grip.rotation.z = 0.24;
        grip.position.set(headBaseX - 24, spindleY - 9.5, 0);
        addEdges(grip);
        headGrp.add(grip);
      }
      // Flexible Spider Coupling isolating power tool bearings
      const coupler = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.2, 5.2, 16)), mats.accent);
      coupler.rotation.z = Math.PI * 0.5;
      coupler.position.set(headBaseX - 2.5, spindleY, 0);
      addEdges(coupler);
      headGrp.add(coupler);
    }

    // Rotating Spindle Shaft + 3-Jaw Chuck + Turned Workpiece Bar
    spindleSpinGrp.position.set(chuckX, spindleY, 0);
    headGrp.add(spindleSpinGrp);

    const spindleShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.1, 2.1, 24, 18)), mats.pin);
    spindleShaft.rotation.z = Math.PI * 0.5;
    spindleShaft.position.set(-10, 0, 0);
    const chuckBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(chuckR, chuckR, 7.2, 24)), mats.lowerDie);
    chuckBody.rotation.z = Math.PI * 0.5;
    addEdges(chuckBody);
    spindleSpinGrp.add(spindleShaft, chuckBody);

    for (let j = 0; j < 3; j++) {
      const a = (j * Math.PI * 2) / 3;
      const jaw = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, chuckR * 0.52, 2.2)), mats.pin);
      jaw.position.set(5.2, Math.cos(a) * chuckR * 0.58, Math.sin(a) * chuckR * 0.58);
      jaw.rotation.x = -a;
      addEdges(jaw);
      spindleSpinGrp.add(jaw);
    }

    // Workpiece Cylinder held between Chuck & Live Tailstock
    const workLen = Math.max(24, bedL * 0.42);
    const workR = Math.max(2.6, chuckR * 0.44);
    const workBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(workR, workR, workLen, 24)), mats.tubeWork);
    workBar.rotation.z = Math.PI * 0.5;
    workBar.position.set(chuckX + 4 + workLen * 0.5, spindleY, 0);
    addEdges(workBar);
    workGroup.add(workBar);

    // Carriage Saddle + Cross-Slide + Toolpost + HSS Cutting Bit
    const saddle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(20, 3.6, bedW + 5)), mats.jaw);
    saddle.position.set(0, waysY + 4.8, 0);
    addEdges(saddle);
    const crossSlide = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12, 3.2, bedW * 0.72)), mats.housing);
    crossSlide.position.set(0, waysY + 8.2, 5.5);
    addEdges(crossSlide);
    const xWheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.4, 3.4, 1.5, 16)), mats.accent);
    xWheel.rotation.x = Math.PI * 0.5;
    xWheel.position.set(0, waysY + 7.2, bedW * 0.55 + 4.5);
    const postH = Math.max(5.5, spindleY - (waysY + 9.8) + 2.5);
    const toolPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.8, postH, 6.8)), mats.accent);
    toolPost.position.set(0, waysY + 9.8 + postH * 0.5, workR + 5.2);
    addEdges(toolPost);
    const hssBit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 2.0, 9.5)), mats.pin);
    hssBit.position.set(0, spindleY, workR + 2.2);
    carriageGrp.add(saddle, crossSlide, xWheel, toolPost, hssBit);

    const startCarX = chuckX + workLen - 2;
    const endCarX = chuckX + 12;
    carriageGrp.position.set(startCarX, 0, 0);

    // Sliding Tailstock + Live Center Cone + Quill Handwheel
    const tailX = chuckX + 4 + workLen + 10.5;
    const tailBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15, bulkH * 0.96, bedW * 0.76)), mats.jaw);
    tailBody.position.set(0, waysY + bulkH * 0.48 - 1, 0);
    addEdges(tailBody);
    const liveCenter = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.8, 7.5, 18)), mats.accent);
    liveCenter.rotation.z = Math.PI * 0.5;
    liveCenter.position.set(-10.5, spindleY, 0);
    const tailWheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.5, 4.5, 1.6, 18)), mats.accent);
    tailWheel.rotation.z = Math.PI * 0.5;
    tailWheel.position.set(10.2, spindleY, 0);
    addEdges(tailWheel);
    tailGrp.position.set(tailX, 0, 0);
    tailGrp.add(tailBody, liveCenter, tailWheel);

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: Math.max(155, bedL * 1.4),
      handle: {
        toolId: 'mini-lathe',
        apply: (s, e) => {
          const spin = s * Math.PI * 2 * 6;
          spindleSpinGrp.rotation.x = spin;
          workBar.rotation.x = spin;
          zWheelGrp.rotation.x = -s * Math.PI * 2 * 3;
          carriageGrp.position.x = startCarX + (endCarX - startCarX) * s;

          // Exploded view
          headGrp.position.x = -e * 14;
          tailGrp.position.x = tailX + e * 14;
          carriageGrp.position.y = e * 10;
          carriageGrp.position.z = e * 12;
          workGroup.position.z = e * 14;
          workGroup.position.y = e * 5;
        },
      },
    };
  }

  // =========================================================================
  // 21. DIY BENCHTOP MINI MILLING MACHINE (ROUTER / DRILL / DREMEL / ER11)
  // =========================================================================
  if (toolId === 'mini-mill') {
    const spindle = String(m.spindleHead ?? 'palm-router-65mm');
    const colSec = String(m.columnSection ?? '80x80-rhs-concrete');
    const xTrav = Number(m.xTrav ?? 200);
    const yTrav = Number(m.yTrav ?? 110);
    const zTrav = Number(m.zTrav ?? 150);
    const cutterDia = Number(m.cutterDia ?? 6);

    const sc = 0.24;
    const baseW = Math.max(66, Math.min(110, (xTrav + 140) * sc));
    const baseD = Math.max(58, Math.min(96, (yTrav + 210) * sc));
    const colH = Math.max(76, Math.min(120, (zTrav + 240) * sc));
    const throatZ = Math.max(24, Math.min(44, (yTrav * 0.5 + 88) * sc));
    const baseY = -36;
    const colZ = -baseD * 0.34;
    const spindleZ = colZ + throatZ;

    const baseColGrp = new THREE.Group();
    const yStageGrp = new THREE.Group();
    const xTableGrp = new THREE.Group();
    const zHeadGrp = new THREE.Group();
    const cutterSpinGrp = new THREE.Group();
    root.add(baseColGrp, yStageGrp, zHeadGrp);
    yStageGrp.add(xTableGrp);
    xTableGrp.add(workGroup);

    // Heavy Bolted Steel Base Plate + 4 Rubber Feet
    const basePlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(baseW, 5.0, baseD)), mats.housing);
    basePlate.position.set(0, baseY + 2.5, 0);
    addEdges(basePlate);
    baseColGrp.add(basePlate);
    for (const fx of [-baseW * 0.44, baseW * 0.44]) {
      for (const fz of [-baseD * 0.44, baseD * 0.44]) {
        const foot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.0, 3.5, 2.4, 14)), mats.lowerDie);
        foot.position.set(fx, baseY - 1.2, fz);
        baseColGrp.add(foot);
      }
    }

    // Vertical Column + Twin Stiffening Gussets + Top Z-Leadscrew & Handwheel
    const colW = colSec === '100x50-pfc-bolt' ? 22 : 18;
    const colD = colSec === '2080-alu-extrusion' ? 14 : 18;
    const colMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(colW, colH, colD)), mats.jaw);
    colMesh.position.set(0, baseY + 5 + colH * 0.5, colZ);
    addEdges(colMesh);
    baseColGrp.add(colMesh);

    const gussetShape = new THREE.Shape();
    gussetShape.moveTo(0, 0);
    gussetShape.lineTo(20, 0);
    gussetShape.lineTo(0, 30);
    gussetShape.closePath();
    const gussetGeo = trackGeo(new THREE.ExtrudeGeometry(gussetShape, { depth: 2.6, bevelEnabled: false }));
    for (const gx of [-colW * 0.5 - 2.6, colW * 0.5]) {
      const gus = new THREE.Mesh(gussetGeo, mats.housing);
      gus.rotation.y = -Math.PI * 0.5;
      gus.position.set(gx + 2.6, baseY + 5, colZ + colD * 0.5);
      addEdges(gus);
      baseColGrp.add(gus);
    }

    // Twin Vertical Z-Axis Rails + Leadscrew + Top Handwheel
    const railFaceZ = colZ + colD * 0.5 + 1.4;
    for (const rx of [-6.2, 6.2]) {
      const zRail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.3, 1.3, colH - 12, 14)), mats.pin);
      zRail.position.set(rx, baseY + 12 + (colH - 12) * 0.5, railFaceZ);
      baseColGrp.add(zRail);
    }
    const zLead = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.1, colH - 4, 14)), mats.accent);
    zLead.position.set(0, baseY + 10 + (colH - 4) * 0.5, railFaceZ + 1.5);
    const zTopCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(colW + 4, 3.5, colD + 10)), mats.lowerDie);
    zTopCap.position.set(0, baseY + 5 + colH + 1.75, colZ + 4);
    addEdges(zTopCap);
    const zHandWheelGrp = new THREE.Group();
    zHandWheelGrp.position.set(0, baseY + 5 + colH + 5.8, railFaceZ + 1.5);
    const zHandWheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(6.2, 6.2, 1.8, 20)), mats.accent);
    addEdges(zHandWheel);
    const zWheelKnob = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.0, 1.0, 3.8, 10)), mats.pin);
    zWheelKnob.position.set(4.5, 2.4, 0);
    zHandWheelGrp.add(zHandWheel, zWheelKnob);
    baseColGrp.add(zLead, zTopCap, zHandWheelGrp);

    // Sliding Z-Head Carriage + Split Spindle Clamp + Powerhead (Router/Drill/Dremel/ER11)
    const zHeadBaseY = baseY + 46;
    zHeadGrp.position.set(0, zHeadBaseY, 0);

    const zPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(22, 24, 3.6)), mats.jaw);
    zPlate.position.set(0, 6, railFaceZ + 2.8);
    addEdges(zPlate);
    const clampArmL = Math.max(12, spindleZ - (railFaceZ + 4));
    for (const cy of [-1.5, 11.5]) {
      const clampArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16, 4.2, clampArmL + 8)), mats.accent);
      clampArm.position.set(0, cy, railFaceZ + 4 + clampArmL * 0.5);
      addEdges(clampArm);
      zHeadGrp.add(clampArm);
    }

    const headR =
      spindle === 'palm-router-65mm'
        ? 7.8
        : spindle === 'bldc-er11-500w'
          ? 6.4
          : spindle === 'dremel-rotary-19mm'
            ? 3.8
            : 6.2;
    const headH = spindle === 'dremel-rotary-19mm' ? 24 : 30;
    const spindleMotor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(headR, headR * 0.96, headH, 22)), mats.sheet);
    spindleMotor.position.set(0, 10, spindleZ);
    addEdges(spindleMotor);
    zHeadGrp.add(zPlate, spindleMotor);

    if (spindle === 'corded-drill-43mm') {
      // Side pistol grip + lower twin-bearing auxiliary ER16 collar
      const drillGrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.0, 5.2, 14)), mats.sheet);
      drillGrip.position.set(0, 16, spindleZ + headR + 6);
      addEdges(drillGrip);
      const auxQuill = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.0, 5.0, 6.5, 18)), mats.jaw);
      auxQuill.position.set(0, -6.5, spindleZ);
      addEdges(auxQuill);
      zHeadGrp.add(drillGrip, auxQuill);
    }

    // Collet Nut + Rotating Endmill Cutter
    cutterSpinGrp.position.set(0, -6.5, spindleZ);
    zHeadGrp.add(cutterSpinGrp);
    const colletNut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 2.8, 4.5, 6)), mats.lowerDie);
    colletNut.position.set(0, -2.5, 0);
    const endmillR = Math.max(0.8, Math.min(2.4, cutterDia * 0.28));
    const endmill = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(endmillR, endmillR, 11, 12)), mats.pin);
    endmill.position.set(0, -9.8, 0);
    cutterSpinGrp.add(colletNut, endmill);

    // XY Compound Stage + Slotted Table + Mini Vise + Aluminum Billet Workpiece
    const tableYBase = baseY + 5;
    const ySaddle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(baseW * 0.56, 5.5, baseD * 0.52)), mats.lowerDie);
    ySaddle.position.set(0, tableYBase + 2.75, spindleZ);
    addEdges(ySaddle);
    const yWheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.2, 4.2, 1.6, 18)), mats.accent);
    yWheel.rotation.x = Math.PI * 0.5;
    yWheel.position.set(0, tableYBase + 2.8, spindleZ + baseD * 0.28 + 3.5);
    yStageGrp.add(ySaddle, yWheel);

    const xTableW = baseW * 0.86;
    const xTableD = Math.max(24, baseD * 0.36);
    const xTable = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(xTableW, 4.8, xTableD)), mats.jaw);
    xTable.position.set(0, tableYBase + 7.9, spindleZ);
    addEdges(xTable);
    const xWheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.2, 4.2, 1.6, 18)), mats.accent);
    xWheel.rotation.z = Math.PI * 0.5;
    xWheel.position.set(xTableW * 0.5 + 3.5, tableYBase + 7.9, spindleZ);
    xTableGrp.add(xTable, xWheel);

    // Mini Mill Vise + Clamped 6061 Aluminum Workpiece
    const viseBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(22, 3.2, 18)), mats.housing);
    viseBase.position.set(0, tableYBase + 11.9, spindleZ);
    addEdges(viseBase);
    for (const vz of [-6.5, 6.5]) {
      const jaw = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(20, 4.8, 3.2)), mats.lowerDie);
      jaw.position.set(0, tableYBase + 15.5, spindleZ + vz);
      addEdges(jaw);
      workGroup.add(jaw);
    }
    const billet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24, 5.4, 9.6)), mats.tubeWork);
    billet.position.set(0, tableYBase + 16.0, spindleZ);
    addEdges(billet);
    workGroup.add(viseBase, billet);

    const zTopY = baseY + 49;
    const zCutY = baseY + 37.5;

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: Math.max(150, colH * 1.65),
      handle: {
        toolId: 'mini-mill',
        apply: (s, e) => {
          // Plunge during first 25%, then feed X across billet while spinning endmill
          const plunge01 = Math.min(1, s / 0.25);
          const feed01 = s <= 0.25 ? 0 : (s - 0.25) / 0.75;
          zHeadGrp.position.y = zTopY + (zCutY - zTopY) * plunge01 + e * 14;
          zHeadGrp.position.z = e * 10;
          zHandWheelGrp.rotation.y = plunge01 * Math.PI * 4;
          cutterSpinGrp.rotation.y = s * Math.PI * 2 * 12;

          xTableGrp.position.x = (-10 + feed01 * 20);
          yStageGrp.position.z = Math.sin(feed01 * Math.PI) * 3.5 + e * 12;
          xWheel.rotation.x = feed01 * Math.PI * 6;
          workGroup.position.y = e * 8;
        },
      },
    };
  }

  // =========================================================================
  // 21B. WELDED BENCHTOP VERTICAL MILL (ZERO-LATHE · SHS + SBR20 + DAEDALUS)
  // =========================================================================
  if (toolId === 'benchtop-vertical-mill') {
    const spindleType = String(m.spindleType ?? 'daedalus-600w-er11');
    const colSizeMm = Number(m.colSize ?? 80);
    const colHeightMm = Number(m.colHeight ?? 480);
    const throatReachMm = Number(m.throatReach ?? 140);
    const baseWidthMm = Number(m.baseWidth ?? 300);
    const baseDepthMm = Number(m.baseDepth ?? 320);
    const baseThickMm = Number(m.baseThick ?? 12);
    const clampDiaMm = Number(m.clampDiaMm ?? 55);
    const cutterDiaMm = Number(m.cutterDia ?? 6);
    const gussetBaseMm = Number(m.gussetBaseMm ?? 95);
    const gussetHeightMm = Number(m.gussetHeightMm ?? 168);

    const sc = 0.23;
    const baseW = Math.max(60, Math.min(108, baseWidthMm * sc));
    const baseD = Math.max(64, Math.min(112, baseDepthMm * sc));
    const baseT = Math.max(3.2, Math.min(6.5, baseThickMm * sc * 1.15));
    const colW = Math.max(14, Math.min(28, colSizeMm * sc));
    const colH = Math.max(82, Math.min(148, colHeightMm * sc));
    const throatZ = Math.max(24, Math.min(52, throatReachMm * sc));
    const gusBase = Math.max(16, Math.min(34, gussetBaseMm * sc));
    const gusH = Math.max(26, Math.min(52, gussetHeightMm * sc));

    const baseY = -44;
    const colZ = -baseD * 0.30;
    const railFaceZ = colZ + colW * 0.5;
    const spindleZ = railFaceZ + throatZ;

    const baseColGrp = new THREE.Group();
    const yStageGrp = new THREE.Group();
    const xTableGrp = new THREE.Group();
    const zHeadGrp = new THREE.Group();
    const cutterSpinGrp = new THREE.Group();
    root.add(baseColGrp, yStageGrp, zHeadGrp);
    yStageGrp.add(xTableGrp);
    xTableGrp.add(workGroup);

    // 1. Heavy Mild-Steel Baseplate + 4 Vibration-Damping Leveling Feet
    const basePlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(baseW, baseT, baseD)), mats.housing);
    basePlate.position.set(0, baseY + baseT * 0.5, 0);
    addEdges(basePlate);
    baseColGrp.add(basePlate);

    for (const fx of [-baseW * 0.43, baseW * 0.43]) {
      for (const fz of [-baseD * 0.43, baseD * 0.43]) {
        const foot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.8, 3.4, 2.6, 16)), mats.lowerDie);
        foot.position.set(fx, baseY - 1.3, fz);
        baseColGrp.add(foot);
      }
    }

    // 2. Welded SHS Structural Column (Side/Rear Welded — Front Face Unwelded!)
    const colMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(colW, colH, colW)), mats.jaw);
    colMesh.position.set(0, baseY + baseT + colH * 0.5, colZ);
    addEdges(colMesh);
    baseColGrp.add(colMesh);

    // 2× Side Triangular Gussets + 1× Rear Triangular Gusset (8 mm Plate, Front Clear!)
    const gusShape = new THREE.Shape();
    gusShape.moveTo(0, 0);
    gusShape.lineTo(gusBase, 0);
    gusShape.lineTo(0, gusH);
    gusShape.closePath();
    const gusGeo = trackGeo(
      new THREE.ExtrudeGeometry(gusShape, {
        depth: 2.0,
        bevelEnabled: true,
        bevelThickness: 0.2,
        bevelSize: 0.2,
        bevelSegments: 1,
      })
    );
    // Left & Right side gussets extending outward along ±X
    const rightGus = new THREE.Mesh(gusGeo, mats.housing);
    rightGus.position.set(colW * 0.5, baseY + baseT, colZ - 1.0);
    addEdges(rightGus);
    const leftGus = new THREE.Mesh(gusGeo, mats.housing);
    leftGus.rotation.y = Math.PI;
    leftGus.position.set(-colW * 0.5, baseY + baseT, colZ + 1.0);
    addEdges(leftGus);
    // Rear gusset extending backward along -Z
    const rearGus = new THREE.Mesh(gusGeo, mats.housing);
    rearGus.rotation.y = Math.PI * 0.5;
    rearGus.position.set(-1.0, baseY + baseT, colZ - colW * 0.5);
    addEdges(rearGus);
    baseColGrp.add(leftGus, rightGus, rearGus);

    // 3. Twin SBR20 Supported Linear Rails on Unwelded Front Face + Center Tr12×2 Leadscrew
    const railPitchX = Math.max(6.5, colW * 0.36);
    const railLen = colH - 12;
    for (const rx of [-railPitchX, railPitchX]) {
      const sbrAluBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, railLen, 2.2)), mats.housing);
      sbrAluBase.position.set(rx, baseY + baseT + 10 + railLen * 0.5, railFaceZ + 1.1);
      addEdges(sbrAluBase);
      const sbrShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.45, 1.45, railLen, 16)), mats.pin);
      sbrShaft.position.set(rx, baseY + baseT + 10 + railLen * 0.5, railFaceZ + 2.8);
      baseColGrp.add(sbrAluBase, sbrShaft);
    }

    // Center Tr12×2 Z-Leadscrew + Top Bearing Cap + Thrust Collar + 20-Div Handwheel
    const zLeadZ = railFaceZ + 3.4;
    const zLead = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 1.15, colH - 2, 16)), mats.accent);
    zLead.position.set(0, baseY + baseT + 8 + (colH - 2) * 0.5, zLeadZ);
    const topCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(colW + 5, 3.2, colW + 14)), mats.lowerDie);
    topCap.position.set(0, baseY + baseT + colH + 1.6, colZ + 5.5);
    addEdges(topCap);
    const thrustCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 2.6, 2.2, 16)), mats.pin);
    thrustCollar.position.set(0, baseY + baseT + colH + 4.2, zLeadZ);

    const zHandWheelGrp = new THREE.Group();
    zHandWheelGrp.position.set(0, baseY + baseT + colH + 7.2, zLeadZ);
    const zDialRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(6.8, 6.8, 1.8, 24)), mats.accent);
    addEdges(zDialRim);
    const zDialKnob = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 0.95, 4.2, 12)), mats.pin);
    zDialKnob.position.set(5.0, 2.6, 0);
    zHandWheelGrp.add(zDialRim, zDialKnob);
    baseColGrp.add(zLead, topCap, thrustCollar, zHandWheelGrp);

    // 4. Steel Z-Carriage Plate + 4× SBR20UU Bearing Blocks + Side Z-Lock Bolt + 4-Bolt Split Clamp
    const zCarriageW = Math.max(colW + 10, 28);
    const zCarriageH = 30;
    const zPlateZ = railFaceZ + 6.2;

    for (const bx of [-railPitchX, railPitchX]) {
      for (const by of [-9.5, 9.5]) {
        const sbrBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 7.6, 4.2)), mats.lowerDie);
        sbrBlock.position.set(bx, by, railFaceZ + 3.4);
        addEdges(sbrBlock);
        zHeadGrp.add(sbrBlock);
      }
    }
    const zPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(zCarriageW, zCarriageH, 3.2)), mats.jaw);
    zPlate.position.set(0, 0, zPlateZ);
    addEdges(zPlate);
    // Positive M8 Z-Carriage Lock Knob on Right Side
    const zLockShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.8, 0.8, 4.5, 12)), mats.pin);
    zLockShaft.rotation.z = Math.PI * 0.5;
    zLockShaft.position.set(zCarriageW * 0.5 + 2.2, 8, zPlateZ);
    const zLockKnob = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.1, 2.1, 1.8, 16)), mats.accent);
    zLockKnob.rotation.z = Math.PI * 0.5;
    zLockKnob.position.set(zCarriageW * 0.5 + 4.8, 8, zPlateZ);
    zHeadGrp.add(zPlate, zLockShaft, zLockKnob);

    // Machined 4-Bolt Aluminium Split Spindle Clamp (Ø55 mm or Ø65 mm) + Riser Block
    const headR = Math.max(5.2, Math.min(8.4, clampDiaMm * 0.5 * sc));
    const clampDepth = Math.max(12, spindleZ - (zPlateZ + 1.6) + headR * 0.85);
    const clampBlock = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(headR * 2.55, 11.5, clampDepth)),
      mats.housing
    );
    clampBlock.position.set(0, -1.5, zPlateZ + 1.6 + clampDepth * 0.5);
    addEdges(clampBlock);
    zHeadGrp.add(clampBlock);

    // 4× Socket Cap Pinch Bolts on Top of Split Clamp (matching DAEDALUS Ø55 mm clamp!)
    for (const px of [-headR * 1.02, headR * 1.02]) {
      for (const pz of [spindleZ - 2.6, spindleZ + 2.6]) {
        const bolt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.85, 0.85, 3.2, 10)), mats.lowerDie);
        bolt.position.set(px, 5.4, pz);
        zHeadGrp.add(bolt);
      }
    }

    // 5. Brushless Spindle Body (DAEDALUS Black Barrel + Machined Silver Endbells + ER11 Rotor)
    const spindleLen = spindleType === 'vfd-800w-er16' ? 38 : 34;
    const spindleMat = spindleType === 'daedalus-600w-er11' ? mats.lowerDie : mats.sheet;
    const spindleBody = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(headR, headR, spindleLen, 26)),
      spindleMat
    );
    spindleBody.position.set(0, 7.5, spindleZ);
    addEdges(spindleBody);
    const lowerEndBell = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(headR * 1.01, headR * 1.01, 5.4, 24)),
      mats.pin
    );
    lowerEndBell.position.set(0, 7.5 - spindleLen * 0.5 + 2.7, spindleZ);
    const upperCap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(headR * 0.96, headR * 0.96, 3.6, 24)),
      mats.pin
    );
    upperCap.position.set(0, 7.5 + spindleLen * 0.5 + 1.8, spindleZ);
    zHeadGrp.add(spindleBody, lowerEndBell, upperCap);

    // Rotating Integral ER11 Shaft, Hex Collet Nut & Single-Flute Carbide End Mill
    cutterSpinGrp.position.set(0, 7.5 - spindleLen * 0.5, spindleZ);
    zHeadGrp.add(cutterSpinGrp);
    const erShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.1, 2.1, 6.5, 16)), mats.pin);
    erShaft.position.set(0, -3.2, 0);
    const erNut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.9, 2.7, 4.2, 6)), mats.lowerDie);
    erNut.position.set(0, -7.8, 0);
    const millR = Math.max(0.75, Math.min(2.3, cutterDiaMm * 0.25));
    const endMill = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(millR, millR, 11.0, 14)), mats.accent);
    endMill.position.set(0, -14.8, 0);
    cutterSpinGrp.add(erShaft, erNut, endMill);

    // 6. Cast-Iron X-Y Compound Cross-Slide Table + Toolmaker Vise + HE30 Billet
    const tableYBase = baseY + baseT;
    const yBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(baseW * 0.56, 4.8, baseD * 0.48)), mats.lowerDie);
    yBase.position.set(0, tableYBase + 2.4, spindleZ);
    addEdges(yBase);
    baseColGrp.add(yBase);

    const ySaddle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(baseW * 0.52, 4.4, baseD * 0.42)), mats.housing);
    ySaddle.position.set(0, tableYBase + 7.0, spindleZ);
    addEdges(ySaddle);
    const yWheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.4, 4.4, 1.6, 20)), mats.accent);
    yWheel.rotation.x = Math.PI * 0.5;
    yWheel.position.set(0, tableYBase + 7.0, spindleZ + baseD * 0.24 + 3.6);
    yStageGrp.add(ySaddle, yWheel);

    const xTableW = baseW * 0.90;
    const xTableD = Math.max(24, baseD * 0.34);
    const xTable = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(xTableW, 4.6, xTableD)), mats.jaw);
    xTable.position.set(0, tableYBase + 11.5, spindleZ);
    addEdges(xTable);
    const xWheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.4, 4.4, 1.6, 20)), mats.accent);
    xWheel.rotation.z = Math.PI * 0.5;
    xWheel.position.set(xTableW * 0.5 + 3.6, tableYBase + 11.5, spindleZ);
    xTableGrp.add(xTable, xWheel);

    // Low-Profile Ground Toolmaker Vise + Clamped HE30 (6082-T6) Aluminium Bar
    const viseBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24, 3.0, 19)), mats.housing);
    viseBase.position.set(0, tableYBase + 15.3, spindleZ);
    addEdges(viseBase);
    for (const vz of [-6.8, 6.8]) {
      const jaw = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(22, 4.6, 3.4)), mats.lowerDie);
      jaw.position.set(0, tableYBase + 18.8, spindleZ + vz);
      addEdges(jaw);
      workGroup.add(jaw);
    }
    const he30Billet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(28, 5.2, 10.2)), mats.tubeWork);
    he30Billet.position.set(0, tableYBase + 19.3, spindleZ);
    addEdges(he30Billet);
    workGroup.add(viseBase, he30Billet);

    const zTopY = baseY + baseT + colH * 0.58;
    const zCutY = tableYBase + 22.0 + (spindleLen * 0.5 + 12.8);

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: Math.max(165, colH * 1.55),
      handle: {
        toolId: 'benchtop-vertical-mill',
        apply: (s, e) => {
          const plunge01 = Math.min(1, s / 0.25);
          const feed01 = s <= 0.25 ? 0 : (s - 0.25) / 0.75;
          zHeadGrp.position.y = zTopY + (zCutY - zTopY) * plunge01 + e * 14;
          zHeadGrp.position.z = e * 12;
          zHandWheelGrp.rotation.y = plunge01 * Math.PI * 5;
          cutterSpinGrp.rotation.y = s * Math.PI * 2 * 16;

          xTableGrp.position.x = -11 + feed01 * 22;
          yStageGrp.position.z = Math.sin(feed01 * Math.PI) * 3.0 + e * 12;
          xWheel.rotation.x = feed01 * Math.PI * 8;
          workGroup.position.y = e * 8;
        },
      },
    };
  }

  // =========================================================================
  // 21C. FIXED-BRIDGE CNC MILL (2.2 kW ER20 / 400 W ER16 · DUAL-COLUMN PORTAL)
  // =========================================================================
  if (toolId === 'fixed-bridge-cnc-mill') {
    const isSquare = String(m.mountStyle ?? 'round-clamp') === 'square-flange';
    const xTravMm = Number(m.xTravel ?? 400);
    const yTravMm = Number(m.yTravel ?? 300);
    const bridgeSpanMm = Number(m.bridgeSpanMm ?? 660);
    const baseFrameWMm = Number(m.baseFrameW ?? 940);
    const baseFrameDMm = Number(m.baseFrameD ?? 860);
    const colSizeMm = Number(m.colSize ?? 120);
    const colHMm = Number(m.columnHeightMm ?? 465);
    const bridgeHMm = Number(m.bridgeH ?? 120);
    const bridgeBMm = Number(m.bridgeB ?? 120);
    const tableWMm = Number(m.tableW ?? 540);
    const tableDMm = Number(m.tableD ?? 440);
    const clampDiaMm = Number(m.clampDiaMm ?? 80);

    const sc = 0.145;
    const baseW = Math.max(92, Math.min(165, baseFrameWMm * sc));
    const baseD = Math.max(84, Math.min(155, baseFrameDMm * sc));
    const railH = 11.6;
    const colW = Math.max(12, Math.min(24, colSizeMm * sc));
    const colH = Math.max(54, Math.min(92, colHMm * sc));
    const spanW = Math.max(66, Math.min(126, bridgeSpanMm * sc));
    const bridgeH = Math.max(12, Math.min(24, bridgeHMm * sc));
    const bridgeD = Math.max(12, Math.min(22, bridgeBMm * sc));
    const tabW = Math.max(52, Math.min(108, tableWMm * sc));
    const tabD = Math.max(44, Math.min(92, tableDMm * sc));

    const bedY = -42;
    const frameGrp = new THREE.Group();
    const yTableGrp = new THREE.Group();
    const xCarriageGrp = new THREE.Group();
    const zHeadGrp = new THREE.Group();
    const spinGrp = new THREE.Group();
    root.add(frameGrp, yTableGrp, xCarriageGrp);
    xCarriageGrp.add(zHeadGrp);
    yTableGrp.add(workGroup);

    // 1. Welded SHS Base Bed Frame + 4 Leveling Feet
    for (const sx of [-baseW * 0.5 + 5.8, baseW * 0.5 - 5.8]) {
      const sideBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.6, railH, baseD)), mats.housing);
      sideBeam.position.set(sx, bedY + railH * 0.5, 0);
      addEdges(sideBeam);
      frameGrp.add(sideBeam);
    }
    for (const cz of [-baseD * 0.5 + 5.8, 0, baseD * 0.5 - 5.8]) {
      const crossBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(baseW - 23.2, railH, 11.6)), mats.housing);
      crossBeam.position.set(0, bedY + railH * 0.5, cz);
      addEdges(crossBeam);
      frameGrp.add(crossBeam);
    }
    for (const fx of [-baseW * 0.44, baseW * 0.44]) {
      for (const fz of [-baseD * 0.44, baseD * 0.44]) {
        const foot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 4.0, 3.2, 16)), mats.lowerDie);
        foot.position.set(fx, bedY - 1.6, fz);
        frameGrp.add(foot);
      }
    }

    // 2. Twin Y-Axis HGR Profile Rails + Central SFU Ballscrew + Stepper
    const yTopY = bedY + railH;
    for (const ry of [-tabW * 0.36, tabW * 0.36]) {
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 2.8, baseD - 10)), mats.pin);
      rail.position.set(ry, yTopY + 1.4, 0);
      frameGrp.add(rail);
    }
    const yScrew = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.4, 1.4, baseD - 6, 12)), mats.accent);
    yScrew.rotation.x = Math.PI * 0.5;
    yScrew.position.set(0, yTopY + 1.8, 0);
    const yMotor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.5, 8.5, 9.0)), mats.lowerDie);
    yMotor.position.set(0, yTopY + 1.8, baseD * 0.5 + 4.5);
    frameGrp.add(yScrew, yMotor);

    // 3. Dual Fixed-Bridge Upright Columns + 4 Gussets + Fixed Bridge Beam
    const bridgeZ = -baseD * 0.08;
    for (const sx of [-1, 1]) {
      const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(colW, colH, colW)), mats.jaw);
      col.position.set(sx * (spanW * 0.5 + colW * 0.5), yTopY + colH * 0.5, bridgeZ);
      addEdges(col);
      frameGrp.add(col);
      const gus = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(colW * 0.85, colH * 0.32, colW * 1.4)), mats.housing);
      gus.position.set(sx * (spanW * 0.5 + colW * 0.5), yTopY + colH * 0.16, bridgeZ);
      frameGrp.add(gus);
    }
    const bridgeY = yTopY + colH - bridgeH * 0.5 - 6;
    const bridgeBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spanW, bridgeH, bridgeD)), mats.jaw);
    bridgeBeam.position.set(0, bridgeY, bridgeZ);
    addEdges(bridgeBeam);
    frameGrp.add(bridgeBeam);

    // Twin X-Axis HGR Rails + Ballscrew + Stepper
    for (const dy of [-bridgeH * 0.32, bridgeH * 0.32]) {
      const xRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spanW - 4, 2.8, 2.8)), mats.pin);
      xRail.position.set(0, bridgeY + dy, bridgeZ + bridgeD * 0.5 + 1.4);
      frameGrp.add(xRail);
    }
    const xScrew = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.4, 1.4, spanW, 12)), mats.accent);
    xScrew.rotation.z = Math.PI * 0.5;
    xScrew.position.set(0, bridgeY, bridgeZ + bridgeD * 0.5 + 2.2);
    const xMotor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.0, 8.5, 8.5)), mats.lowerDie);
    xMotor.position.set(spanW * 0.5 + colW + 4.5, bridgeY, bridgeZ + bridgeD * 0.5 + 2.2);
    frameGrp.add(xScrew, xMotor);

    // 4. Moving Y-Table Saddle + 6082-T6 Fixture Plate + Workpiece Billet
    const saddle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(tabW - 6, 3.0, tabD - 6)), mats.lowerDie);
    saddle.position.set(0, yTopY + 4.2, 0);
    const aluTable = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(tabW, 3.6, tabD)), mats.pin);
    aluTable.position.set(0, yTopY + 7.5, 0);
    addEdges(aluTable);
    yTableGrp.add(saddle, aluTable);

    const billet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(tabW * 0.42, 4.4, tabD * 0.36)), mats.tubeWork);
    billet.position.set(0, yTopY + 11.5, 0);
    addEdges(billet);
    workGroup.add(billet);

    // 5. X-Carriage + Z-Axis Plate + Spindle (Round Clamp or Square Flange)
    const xFaceZ = bridgeZ + bridgeD * 0.5 + 5.2;
    const xSaddle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(22, bridgeH + 10, 3.2)), mats.housing);
    xSaddle.position.set(0, bridgeY, xFaceZ);
    addEdges(xSaddle);
    const zMotor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.5, 8.0, 7.5)), mats.lowerDie);
    zMotor.position.set(0, bridgeY + bridgeH * 0.5 + 9.0, xFaceZ + 3.0);
    xCarriageGrp.add(xSaddle, zMotor);

    const zPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(22, 34, 3.2)), mats.pin);
    zPlate.position.set(0, bridgeY - 2, xFaceZ + 4.6);
    addEdges(zPlate);
    zHeadGrp.add(zPlate);

    const spR = Math.max(4.4, Math.min(7.8, clampDiaMm * 0.088));
    const spH = clampDiaMm >= 75 ? 30 : 24;
    const spGeo = isSquare
      ? trackGeo(new THREE.BoxGeometry(spR * 2.0, spH, spR * 2.0))
      : trackGeo(new THREE.CylinderGeometry(spR, spR, spH, 24));
    const spBody = new THREE.Mesh(spGeo, mats.jaw);
    spBody.position.set(0, bridgeY - 2, xFaceZ + 6.2 + spR);
    addEdges(spBody);
    const clampBlk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spR * 2.6, 10, spR * 2.2)), mats.housing);
    clampBlk.position.set(0, bridgeY - 6, xFaceZ + 6.2 + spR * 0.9);
    zHeadGrp.add(spBody, clampBlk);

    spinGrp.position.set(0, bridgeY - 2 - spH * 0.5, xFaceZ + 6.2 + spR);
    zHeadGrp.add(spinGrp);
    const colletNut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 2.2, 4.2, 6)), mats.lowerDie);
    colletNut.position.set(0, -2.1, 0);
    const endMill = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.1, 9.5, 12)), mats.accent);
    endMill.position.set(0, -8.8, 0);
    spinGrp.add(colletNut, endMill);

    const xAmp = Math.min(spanW * 0.3, xTravMm * sc * 0.35);
    const yAmp = Math.min(baseD * 0.22, yTravMm * sc * 0.35);

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: Math.max(210, baseW * 1.48),
      handle: {
        toolId: 'fixed-bridge-cnc-mill',
        apply: (s, e) => {
          xCarriageGrp.position.x = Math.sin(s * Math.PI * 2) * xAmp;
          yTableGrp.position.z = Math.cos(s * Math.PI * 2) * yAmp + e * 14;
          zHeadGrp.position.y = -4 - Math.sin(s * Math.PI) * 8 + e * 14;
          spinGrp.rotation.y = s * Math.PI * 2 * 20;
          workGroup.position.y = e * 8;
        },
      },
    };
  }

  // =========================================================================
  // 18A. HAND-CRANK HARDLINE TUBE BEADER
  // =========================================================================
  if (toolId === 'tube-beader') {
    const isBenchFlange = String(m.mountStyle ?? 'vise-grip-tang') === 'bench-flange';
    const throatH = Math.max(24, Math.min(54, Number(m.throatClearH ?? 94) * 0.42));
    const frameW = Math.max(40, Math.min(62, Number(m.frameW ?? 118) * 0.42));
    const mandrelR = Math.max(2.6, Math.min(6.0, Number(m.mandrelDia ?? 11) * 0.34));
    const upperRollR = Math.max(6.2, Math.min(11.0, Number(m.beadRollDia ?? 30) * 0.28));
    const tubeR = Math.max(mandrelR + 2.8, Math.min(throatH * 0.38, Number(m.maxTubeOd ?? 76.2) * 0.22));
    const crankR = Math.max(28, Math.min(52, Number(m.crankLen ?? 145) * 0.28));
    const plateT = 3.6;
    const clevisGap = 11.0;

    const frameGrp = new THREE.Group();
    const leftCheekGrp = new THREE.Group();
    const rightCheekGrp = new THREE.Group();
    const lowerMandrelGrp = new THREE.Group();
    const upperSlideGrp = new THREE.Group();
    const crankDriveGrp = new THREE.Group();
    const stopCollarGrp = new THREE.Group();
    root.add(
      frameGrp,
      leftCheekGrp,
      rightCheekGrp,
      lowerMandrelGrp,
      upperSlideGrp,
      crankDriveGrp,
      stopCollarGrp
    );

    const lowY = -20;
    const throatBotY = -6;
    const throatTopY = throatBotY + throatH;
    const topY = throatTopY + 18;
    const xBack = -frameW * 0.52;
    const xThroat = xBack + 20;
    const xFront = frameW * 0.48;
    const workZ = clevisGap * 0.5 + plateT + 14;
    const gearZ = -(clevisGap * 0.5 + plateT + 5.5);

    const cShape = new THREE.Shape();
    cShape.moveTo(xBack, lowY);
    cShape.lineTo(xFront, lowY);
    cShape.lineTo(xFront, throatBotY);
    cShape.lineTo(xThroat, throatBotY);
    cShape.lineTo(xThroat, throatTopY);
    cShape.lineTo(xFront, throatTopY);
    cShape.lineTo(xFront, topY);
    cShape.lineTo(xBack, topY);
    cShape.closePath();

    const cheekGeo = trackGeo(
      new THREE.ExtrudeGeometry(cShape, {
        depth: plateT,
        bevelEnabled: true,
        bevelThickness: 0.3,
        bevelSize: 0.25,
        bevelSegments: 2,
      })
    );
    cheekGeo.translate(0, 0, -plateT * 0.5);
    const zCheek = clevisGap * 0.5 + plateT * 0.5;
    const leftCheek = new THREE.Mesh(cheekGeo, mats.housing);
    addEdges(leftCheek);
    leftCheekGrp.position.z = -zCheek;
    leftCheekGrp.add(leftCheek);

    const rightCheek = new THREE.Mesh(cheekGeo, mats.housing);
    addEdges(rightCheek);
    rightCheekGrp.position.z = zCheek;
    rightCheekGrp.add(rightCheek);

    // Spine spacer & mounting tang / bench flange
    const spineSpacer = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(17, topY - lowY - 2, clevisGap)),
      mats.lowerDie
    );
    spineSpacer.position.set(xBack + 9, (topY + lowY) * 0.5, 0);
    addEdges(spineSpacer);
    frameGrp.add(spineSpacer);

    if (isBenchFlange) {
      const flange = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(frameW + 16, 4.2, clevisGap + plateT * 2 + 16)),
        mats.lowerDie
      );
      flange.position.set((xBack + xFront) * 0.5, lowY - 2.1, 0);
      addEdges(flange);
      frameGrp.add(flange);
    } else {
      const tang = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(24, 15, clevisGap + 4)),
        mats.lowerDie
      );
      tang.position.set(xBack + 22, lowY - 7.5, 0);
      addEdges(tang);
      frameGrp.add(tang);
    }

    // Top compression thumbscrew + star knob
    const clampScrew = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.1, 2.1, 22, 16)),
      mats.pin
    );
    const axisX = xFront - 9;
    clampScrew.position.set(axisX, topY + 6, 0);
    const starKnob = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(7.2, 6.2, 4.2, 10)),
      mats.accent
    );
    starKnob.position.set(axisX, topY + 17, 0);
    addEdges(starKnob);
    frameGrp.add(clampScrew, starKnob);

    // Lower Cantilevered 4140 Mandrel Shaft + Grooved Anvil Nose
    const mandrelY = throatBotY - 5.5;
    const shaftLen = clevisGap + plateT * 2 + 34;
    const lowerShaft = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(mandrelR, mandrelR, shaftLen, 24)),
      mats.lowerDie
    );
    lowerShaft.rotation.x = Math.PI * 0.5;
    lowerShaft.position.set(axisX, mandrelY, 2.5);
    addEdges(lowerShaft);
    // Annular Bead Groove Collar on front cantilever nose
    const anvilCollar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(mandrelR + 1.1, mandrelR + 1.1, 4.2, 24)),
      mats.lowerDie
    );
    anvilCollar.rotation.x = Math.PI * 0.5;
    anvilCollar.position.set(axisX, mandrelY, workZ - 5.5);
    const anvilFrontTip = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(mandrelR + 1.1, mandrelR + 1.1, 4.2, 24)),
      mats.lowerDie
    );
    anvilFrontTip.rotation.x = Math.PI * 0.5;
    anvilFrontTip.position.set(axisX, mandrelY, workZ + 5.5);
    lowerMandrelGrp.add(lowerShaft, anvilCollar, anvilFrontTip);

    // Adjustable Brass Depth Stop Collar
    const depthStop = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(mandrelR + 3.6, mandrelR + 3.6, 4.0, 24)),
      mats.accent
    );
    depthStop.rotation.x = Math.PI * 0.5;
    depthStop.position.set(axisX, mandrelY, workZ - 11.5);
    addEdges(depthStop);
    stopCollarGrp.add(depthStop);

    // Upper Sliding Yoke Block + Hardened Convex Bead Wheel
    const upperBlock = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(14, 13, clevisGap - 0.8)),
      mats.jaw
    );
    upperBlock.position.set(axisX, 0, 0);
    addEdges(upperBlock);
    const upperShaft = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.6, 2.6, shaftLen, 18)),
      mats.pin
    );
    upperShaft.rotation.x = Math.PI * 0.5;
    upperShaft.position.set(axisX, 0, 2.5);
    const convexRollPts = [
      new THREE.Vector2(2.6, -4.0),
      new THREE.Vector2(upperRollR * 0.82, -4.0),
      new THREE.Vector2(upperRollR, -1.6),
      new THREE.Vector2(upperRollR + 1.4, 0),
      new THREE.Vector2(upperRollR, 1.6),
      new THREE.Vector2(upperRollR * 0.82, 4.0),
      new THREE.Vector2(2.6, 4.0),
    ];
    const beadWheel = new THREE.Mesh(
      trackGeo(new THREE.LatheGeometry(convexRollPts, 28)),
      mats.jaw
    );
    beadWheel.rotation.x = Math.PI * 0.5;
    beadWheel.position.set(axisX, 0, workZ);
    addEdges(beadWheel, 32);
    upperSlideGrp.add(upperBlock, upperShaft, beadWheel);

    // Synchronized Spur Gears + Hand Crank Arm at rear (-Z)
    const gearR = 8.8;
    const lowerGear = makeGearMesh(16, gearR, 4.0, mats.pin, mats.edgeLine, trackGeo);
    lowerGear.position.set(axisX, mandrelY, gearZ);
    const upperGear = makeGearMesh(16, gearR, 4.0, mats.pin, mats.edgeLine, trackGeo);
    upperGear.position.set(axisX, mandrelY + gearR * 2, gearZ);
    upperSlideGrp.add(upperGear);
    crankDriveGrp.position.set(axisX, mandrelY, gearZ - 4.0);
    const crankArm = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(crankR, 4.2, 2.8)),
      mats.accent
    );
    crankArm.position.set(crankR * 0.5, 0, 0);
    addEdges(crankArm);
    const crankHandle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.4, 2.4, 15, 16)),
      mats.lowerDie
    );
    crankHandle.rotation.x = Math.PI * 0.5;
    crankHandle.position.set(crankR - 2, 0, -8.5);
    addEdges(crankHandle);
    crankDriveGrp.add(crankArm, crankHandle);
    lowerMandrelGrp.add(lowerGear);

    // Translucent/Cutaway Pipe Workpiece + Expanding Forming Bead Ring (workGroup)
    const pipeCenterY = mandrelY + tubeR - mandrelR - 0.3;
    const pipeLen = 30;
    const pipeSleeve = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(tubeR, tubeR, pipeLen, 28, 1, true)),
      mats.tubeWork
    );
    pipeSleeve.rotation.x = Math.PI * 0.5;
    pipeSleeve.position.set(axisX, pipeCenterY, workZ + 5.5);
    const beadTorus = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(tubeR, 1.35, 12, 32)),
      mats.accent
    );
    beadTorus.position.set(axisX, pipeCenterY, workZ);
    workGroup.add(pipeSleeve, beadTorus);

    const upperBaseY = mandrelY + mandrelR + upperRollR + 2.4;

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: Math.max(125, frameW * 2.2),
      handle: {
        toolId: 'tube-beader',
        apply: (s, e) => {
          const rot = s * Math.PI * 4;
          crankDriveGrp.rotation.z = rot;
          lowerGear.rotation.z = rot;
          upperGear.rotation.z = -rot;
          beadWheel.rotation.y = -rot;

          // Upper roller pinches down into groove during early quarter-turn then rolls bead
          const pinch = Math.min(1, s * 2.2);
          upperSlideGrp.position.y = upperBaseY - pinch * 2.8 + e * 12;
          upperGear.position.y = -(upperBaseY - pinch * 2.8) + mandrelY + gearR * 2 - e * 4;
          starKnob.rotation.y = pinch * Math.PI * 1.5;

          // Formed bead expands cleanly across stroke
          const beadScale = 1 + pinch * 0.14;
          beadTorus.scale.set(beadScale, beadScale, 0.7 + pinch * 0.55);
          pipeSleeve.rotation.y = rot;

          // Explode view offsets
          leftCheekGrp.position.z = -zCheek - e * 8;
          rightCheekGrp.position.z = zCheek + e * 8;
          crankDriveGrp.position.z = gearZ - 4.0 - e * 12;
          stopCollarGrp.position.z = e * 10;
          workGroup.position.z = e * 16;
        },
      },
    };
  }

  // =========================================================================
  // 18B. HAND-LEVER SHEET PUNCH & FLANGE CRIMPER (ROPER WHITNEY STYLE)
  // =========================================================================
  if (toolId === 'sheet-punch-crimper') {
    const isCrimperMode = String(m.toolMode ?? 'combo-punch-crimper') === 'rotary-flange-crimper';
    const throat = Math.max(22, Math.min(54, Number(m.throat ?? 52) * 0.54));
    const leverL = Math.max(58, Math.min(108, Number(m.leverLen ?? 250) * 0.26));
    const punchR = Math.max(2.2, Math.min(5.8, Number(m.maxHoleDia ?? 8.5) * 0.4));
    const plateT = 3.8;
    const clevisGap = 10.5;

    const bodyGrp = new THREE.Group();
    const leftCheekGrp = new THREE.Group();
    const rightCheekGrp = new THREE.Group();
    const leverGrp = new THREE.Group();
    const ramGrp = new THREE.Group();
    const dieGrp = new THREE.Group();
    const stripperGrp = new THREE.Group();
    root.add(bodyGrp, leftCheekGrp, rightCheekGrp, leverGrp, ramGrp, dieGrp, stripperGrp);

    const xSpine = -throat * 0.7;
    const xBack = xSpine + 18;
    const xFront = xBack + throat;
    const ramX = xFront - 9.5;
    const lowY = -20;
    const throatBotY = -5;
    const throatTopY = 12;
    const topY = 34;

    const cShape = new THREE.Shape();
    cShape.moveTo(xSpine, lowY);
    cShape.lineTo(xFront, lowY);
    cShape.lineTo(xFront, throatBotY);
    cShape.lineTo(xBack, throatBotY);
    cShape.lineTo(xBack, throatTopY);
    cShape.lineTo(xFront, throatTopY);
    cShape.lineTo(xFront, topY);
    cShape.lineTo(xSpine, topY);
    cShape.closePath();

    const cheekGeo = trackGeo(
      new THREE.ExtrudeGeometry(cShape, {
        depth: plateT,
        bevelEnabled: true,
        bevelThickness: 0.3,
        bevelSize: 0.25,
        bevelSegments: 2,
      })
    );
    cheekGeo.translate(0, 0, -plateT * 0.5);
    const zCheek = clevisGap * 0.5 + plateT * 0.5;
    const leftCheek = new THREE.Mesh(cheekGeo, mats.housing);
    addEdges(leftCheek);
    leftCheekGrp.position.z = -zCheek;
    leftCheekGrp.add(leftCheek);

    const rightCheek = new THREE.Mesh(cheekGeo, mats.housing);
    addEdges(rightCheek);
    rightCheekGrp.position.z = zCheek;
    rightCheekGrp.add(rightCheek);

    // Spine spacer + Fixed Lower Handle
    const spine = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(16, topY - lowY - 2, clevisGap)),
      mats.lowerDie
    );
    spine.position.set(xSpine + 8.5, (topY + lowY) * 0.5, 0);
    addEdges(spine);
    const lowerHandle = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(leverL, 7.5, 8.5)),
      mats.lowerDie
    );
    lowerHandle.position.set(xSpine - leverL * 0.48, lowY + 5.5, 0);
    addEdges(lowerHandle);
    const lowerGrip = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(4.8, 4.8, leverL * 0.62, 16)),
      mats.accent
    );
    lowerGrip.rotation.z = Math.PI * 0.5;
    lowerGrip.position.set(xSpine - leverL * 0.66, lowY + 5.5, 0);
    bodyGrp.add(spine, lowerHandle, lowerGrip);

    // Pivoting Upper Compound Cam Lever
    const camPivotX = ramX - 11;
    const camPivotY = topY - 10;
    leverGrp.position.set(camPivotX, camPivotY, 0);
    const upperHandle = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(leverL, 7.5, clevisGap - 1.2)),
      mats.accent
    );
    upperHandle.position.set(-leverL * 0.48, 0, 0);
    addEdges(upperHandle);
    const upperGrip = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(5.0, 5.0, leverL * 0.62, 16)),
      mats.housing
    );
    upperGrip.rotation.z = Math.PI * 0.5;
    upperGrip.position.set(-leverL * 0.68, 0, 0);
    const camLobe = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(7.2, 7.2, clevisGap - 1.5, 20)),
      mats.pin
    );
    camLobe.rotation.x = Math.PI * 0.5;
    camLobe.position.set(8.5, -1.8, 0);
    const pivotPin = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.6, 2.6, clevisGap + plateT * 2 + 4, 16)),
      mats.pin
    );
    pivotPin.rotation.x = Math.PI * 0.5;
    leverGrp.add(upperHandle, upperGrip, camLobe, pivotPin);

    // Sliding Vertical Ram + Quick-Swap Punch or Stepped Joggler Jaw
    const plunger = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(5.2, 5.2, 19, 20)),
      mats.jaw
    );
    plunger.position.set(ramX, throatTopY + 5, 0);
    addEdges(plunger);
    ramGrp.add(plunger);

    if (isCrimperMode) {
      const upperJoggle = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(15, 7.5, 14)),
        mats.jaw
      );
      upperJoggle.position.set(ramX, throatTopY - 6.5, 0);
      addEdges(upperJoggle);
      const lowerJoggle = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(15, 7.5, 14)),
        mats.lowerDie
      );
      lowerJoggle.position.set(ramX, throatBotY + 3.8, 0);
      addEdges(lowerJoggle);
      ramGrp.add(upperJoggle);
      dieGrp.add(lowerJoggle);
    } else {
      const punchBody = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(punchR, punchR, 11.5, 20)),
        mats.accent
      );
      punchBody.position.set(ramX, throatTopY - 8.0, 0);
      addEdges(punchBody);
      const dieCollar = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(punchR + 4.2, punchR + 4.8, 7.2, 24)),
        mats.lowerDie
      );
      dieCollar.position.set(ramX, throatBotY + 3.6, 0);
      addEdges(dieCollar);
      ramGrp.add(punchBody);
      dieGrp.add(dieCollar);
    }

    // Adjustable Stripper Foot + Depth Gauge
    const stripper = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(16, 3.2, clevisGap + 4)),
      mats.pin
    );
    stripper.position.set(ramX - 2, throatBotY + 10.5, 0);
    addEdges(stripper);
    stripperGrp.add(stripper);

    // Sheet Workpiece in Throat + Punched Slug / Formed Step
    const sheetPanel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(throat * 1.45, 1.8, 42)),
      mats.sheet
    );
    sheetPanel.position.set(ramX + throat * 0.25, throatBotY + 8.1, 0);
    addEdges(sheetPanel);
    const slugDisc = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(punchR * 0.92, punchR * 0.92, 1.8, 18)),
      mats.accent
    );
    slugDisc.position.set(ramX, throatBotY + 8.1, 0);
    workGroup.add(sheetPanel, slugDisc);

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: Math.max(130, leverL * 2.1),
      handle: {
        toolId: 'sheet-punch-crimper',
        apply: (s, e) => {
          // Squeeze lever down from open (+0.45 rad) to closed (0.04 rad)
          leverGrp.rotation.z = -0.45 + s * 0.42;
          // Ram plunges down 7.5 mm to punch / crimp sheet
          ramGrp.position.y = -s * 7.2 + e * 12;
          // Slug drops cleanly out through die clearance bore once s > 0.65
          slugDisc.visible = !isCrimperMode;
          slugDisc.position.y = s < 0.65 ? throatBotY + 8.1 : throatBotY + 8.1 - ((s - 0.65) / 0.35) * 20;

          // Explode view offsets
          leftCheekGrp.position.z = -zCheek - e * 9;
          rightCheekGrp.position.z = zCheek + e * 9;
          dieGrp.position.y = -e * 8;
          stripperGrp.position.z = e * 11;
          leverGrp.position.y = camPivotY + e * 14;
          workGroup.position.x = e * 15;
        },
      },
    };
  }

  // =========================================================================
  // 18B-2. MATCHED COMPOUND-LEVER HAND SEAMERS & PANEL PLIERS
  // =========================================================================
  if (toolId === 'matched-bending-seamers') {
    const setConfig = String(m.setConfig ?? '3pc-tight-access-set');
    const jawLinerMode = String(m.jawLinerMode ?? 'brass-nonmar');
    const jawWidthMm = Number(m.jawWidth ?? 75);
    const narrowJawMm = Number(m.narrowJawW ?? 32);
    const jawDepthMm = Number(m.jawDepth ?? 28);
    const handleLenMm = Number(m.handleLen ?? 145);
    const cheekPlateT = Math.max(2.2, Math.min(3.5, Number(m.cheekPlateT ?? 4) * 0.6));

    const jawD = Math.max(16, Math.min(32, jawDepthMm * 0.72));
    const armL = Math.max(46, Math.min(82, handleLenMm * 0.42));
    const linerMat =
      jawLinerMode === 'brass-nonmar'
        ? mats.pin
        : jawLinerMode === 'delrin-pad'
          ? mats.spring
          : mats.jaw;

    type SeamerProfileSpec = {
      widthZ: number;
      offsetRad: number;
      curvedLip: boolean;
      posZ: number;
    };

    const wideZ = Math.max(24, Math.min(56, jawWidthMm * 0.45));
    const narrowZ = Math.max(13, Math.min(24, narrowJawMm * 0.52));

    const toolSpecs: SeamerProfileSpec[] =
      setConfig === '3pc-tight-access-set'
        ? [
            { widthZ: wideZ, offsetRad: 0, curvedLip: false, posZ: -(wideZ * 0.9 + 14) },
            { widthZ: Math.max(22, wideZ * 0.78), offsetRad: Math.PI * 0.25, curvedLip: false, posZ: 0 },
            { widthZ: narrowZ, offsetRad: 0, curvedLip: true, posZ: wideZ * 0.78 + 14 },
          ]
        : setConfig === 'twin-matched-straight-pair'
          ? [
              { widthZ: wideZ, offsetRad: 0, curvedLip: false, posZ: -(wideZ * 0.62 + 8) },
              { widthZ: wideZ, offsetRad: 0, curvedLip: false, posZ: wideZ * 0.62 + 8 },
            ]
          : setConfig === 'tight-90-wheelarch-pair'
            ? [
                { widthZ: narrowZ, offsetRad: 0, curvedLip: true, posZ: -(narrowZ * 0.8 + 10) },
                { widthZ: Math.max(22, narrowZ * 1.15), offsetRad: Math.PI * 0.44, curvedLip: false, posZ: narrowZ * 0.8 + 12 },
              ]
            : [{ widthZ: wideZ, offsetRad: 0, curvedLip: false, posZ: 0 }];

    interface SeamerRig {
      toolRoot: THREE.Group;
      basePosZ: number;
      upperJawGrp: THREE.Group;
      lowerJawGrp: THREE.Group;
      upperLinerGrp: THREE.Group;
      lowerLinerGrp: THREE.Group;
      upperHandleGrp: THREE.Group;
      lowerHandleGrp: THREE.Group;
      leftCheekGrp: THREE.Group;
      rightCheekGrp: THREE.Group;
      pinsGrp: THREE.Group;
      offsetRad: number;
    }

    const rigs: SeamerRig[] = [];

    for (const spec of toolSpecs) {
      const toolRoot = new THREE.Group();
      toolRoot.position.set(0, 0, spec.posZ);
      root.add(toolRoot);

      const headPivotGrp = new THREE.Group();
      headPivotGrp.rotation.z = spec.offsetRad * 0.35;
      toolRoot.add(headPivotGrp);

      const upperJawGrp = new THREE.Group();
      const lowerJawGrp = new THREE.Group();
      const upperLinerGrp = new THREE.Group();
      const lowerLinerGrp = new THREE.Group();
      const upperHandleGrp = new THREE.Group();
      const lowerHandleGrp = new THREE.Group();
      const leftCheekGrp = new THREE.Group();
      const rightCheekGrp = new THREE.Group();
      const pinsGrp = new THREE.Group();

      headPivotGrp.add(upperJawGrp, lowerJawGrp, upperLinerGrp, lowerLinerGrp);
      toolRoot.add(upperHandleGrp, lowerHandleGrp, leftCheekGrp, rightCheekGrp, pinsGrp);

      // Upper & Lower Jaw Carrier Heads (with 3.5 deg front relief bevel silhouette)
      const jawTipR = spec.curvedLip ? 3.4 : 1.6;
      const upperCarrier = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(jawD, 7.2, spec.widthZ)),
        mats.jaw
      );
      upperCarrier.position.set(jawD * 0.5 + 4, 6.4, 0);
      addEdges(upperCarrier);
      upperJawGrp.add(upperCarrier);

      const lowerCarrier = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(jawD, 7.2, spec.widthZ)),
        mats.lowerDie
      );
      lowerCarrier.position.set(jawD * 0.5 + 4, -6.4, 0);
      addEdges(lowerCarrier);
      lowerJawGrp.add(lowerCarrier);

      // Bolt-On Non-Marring Jaw Faces (Brass / Delrin / Ground 4140)
      const upperFace = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(jawD - jawTipR * 0.4, 2.8, spec.widthZ)),
        linerMat
      );
      upperFace.position.set(jawD * 0.5 + 4, 1.8, 0);
      addEdges(upperFace);
      upperLinerGrp.add(upperFace);

      const upperNose = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.4, 1.4, spec.widthZ, 12)),
        linerMat
      );
      upperNose.rotation.x = Math.PI * 0.5;
      upperNose.position.set(jawD + 3.2, 1.8, 0);
      upperLinerGrp.add(upperNose);

      const lowerFace = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(jawD - jawTipR * 0.4, 2.8, spec.widthZ)),
        linerMat
      );
      lowerFace.position.set(jawD * 0.5 + 4, -1.8, 0);
      addEdges(lowerFace);
      lowerLinerGrp.add(lowerFace);

      // Twin CNC-Plasma Cheek Link Plates flanking the jaw neck
      const cheekShape = new THREE.Shape();
      cheekShape.moveTo(-14, -10.5);
      cheekShape.lineTo(10, -10.5);
      cheekShape.lineTo(13, 0);
      cheekShape.lineTo(10, 10.5);
      cheekShape.lineTo(-14, 10.5);
      cheekShape.closePath();
      const cheekGeo = trackGeo(
        new THREE.ExtrudeGeometry(cheekShape, {
          depth: cheekPlateT,
          bevelEnabled: true,
          bevelThickness: 0.2,
          bevelSize: 0.2,
          bevelSegments: 1,
        })
      );
      cheekGeo.translate(0, 0, -cheekPlateT * 0.5);

      const cheekHalfSpan = Math.min(11, Math.max(7.5, spec.widthZ * 0.34));
      const lCheek = new THREE.Mesh(cheekGeo, mats.housing);
      addEdges(lCheek);
      leftCheekGrp.position.z = -cheekHalfSpan;
      leftCheekGrp.add(lCheek);

      const rCheek = new THREE.Mesh(cheekGeo, mats.housing);
      addEdges(rCheek);
      rightCheekGrp.position.z = cheekHalfSpan;
      rightCheekGrp.add(rCheek);

      // 4x Hardened 4140 Dowel Pivot Pins
      const pinOffsets: [number, number][] = [
        [-6, 5.5],
        [-6, -5.5],
        [4.5, 6.0],
        [4.5, -6.0],
      ];
      for (const [px, py] of pinOffsets) {
        const pin = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(1.8, 1.8, cheekHalfSpan * 2 + cheekPlateT + 3.2, 12)),
          mats.pin
        );
        pin.rotation.x = Math.PI * 0.5;
        pin.position.set(px, py, 0);
        pinsGrp.add(pin);
      }

      // Compound Handles + Grips + Return Coil Spring
      upperHandleGrp.position.set(-6, 5.5, 0);
      const uArm = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(armL, 5.5, 7.5)),
        mats.housing
      );
      uArm.position.set(-armL * 0.5, 0, 0);
      addEdges(uArm);
      const uGrip = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(4.2, 4.0, armL * 0.65, 14)),
        mats.accent
      );
      uGrip.rotation.z = Math.PI * 0.5;
      uGrip.position.set(-armL * 0.68, 0, 0);
      upperHandleGrp.add(uArm, uGrip);

      lowerHandleGrp.position.set(-6, -5.5, 0);
      const lArm = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(armL, 5.5, 7.5)),
        mats.lowerDie
      );
      lArm.position.set(-armL * 0.5, 0, 0);
      addEdges(lArm);
      const lGrip = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(4.2, 4.0, armL * 0.65, 14)),
        mats.accent
      );
      lGrip.rotation.z = Math.PI * 0.5;
      lGrip.position.set(-armL * 0.68, 0, 0);
      lowerHandleGrp.add(lArm, lGrip);

      const retSpring = makeCoilSpringMesh(2.4, 9.5, 5, 0.48, mats.spring, trackGeo);
      retSpring.position.set(-19, -4.8, 0);
      toolRoot.add(retSpring);

      rigs.push({
        toolRoot,
        basePosZ: spec.posZ,
        upperJawGrp,
        lowerJawGrp,
        upperLinerGrp,
        lowerLinerGrp,
        upperHandleGrp,
        lowerHandleGrp,
        leftCheekGrp,
        rightCheekGrp,
        pinsGrp,
        offsetRad: spec.offsetRad,
      });
    }

    // Shared Thin-Gauge Bodywork Panel & Folding Flange Coupon in front of jaws
    const totalSpanZ =
      toolSpecs.length === 1
        ? wideZ + 28
        : Math.abs(toolSpecs[toolSpecs.length - 1].posZ - toolSpecs[0].posZ) + wideZ + 22;
    const panelBack = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(28, 1.3, totalSpanZ)),
      mats.sheet
    );
    panelBack.position.set(jawD + 20, 0, 0);
    addEdges(panelBack);
    const flangePivot = new THREE.Group();
    flangePivot.position.set(jawD + 6, 0, 0);
    const panelFlange = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(jawD * 0.78, 1.3, totalSpanZ)),
      mats.sheet
    );
    panelFlange.position.set(-jawD * 0.39, 0, 0);
    addEdges(panelFlange);
    flangePivot.add(panelFlange);
    workGroup.add(panelBack, flangePivot);

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: Math.max(135, totalSpanZ * 1.45, armL * 2.2),
      handle: {
        toolId: 'matched-bending-seamers',
        apply: (s, e) => {
          const clampPhase = Math.min(1, s * 1.8);
          const foldPhase = Math.max(0, (s - 0.35) / 0.65);
          const jawOpenGap = (1 - clampPhase) * 3.8;
          const handleAngle = (1 - clampPhase) * 0.34;
          const wristSwing = foldPhase * 0.42;

          for (const rig of rigs) {
            rig.toolRoot.position.z = rig.basePosZ * (1 + e * 0.42);
            rig.toolRoot.rotation.z = wristSwing;

            rig.upperJawGrp.position.y = jawOpenGap + e * 6;
            rig.lowerJawGrp.position.y = -jawOpenGap - e * 6;
            rig.upperLinerGrp.position.y = jawOpenGap + e * 2.2;
            rig.lowerLinerGrp.position.y = -jawOpenGap - e * 2.2;

            rig.upperHandleGrp.rotation.z = -handleAngle;
            rig.lowerHandleGrp.rotation.z = handleAngle;
            rig.upperHandleGrp.position.y = 5.5 + e * 5;
            rig.lowerHandleGrp.position.y = -5.5 - e * 5;

            const cheekSpan = Math.abs(rig.leftCheekGrp.position.z) || 9;
            rig.leftCheekGrp.position.z = -cheekSpan - e * 9;
            rig.rightCheekGrp.position.z = cheekSpan + e * 9;
            rig.pinsGrp.position.z = e * 14;
          }

          flangePivot.rotation.z = wristSwing;
          workGroup.position.x = e * 18;
        },
      },
    };
  }

  // =========================================================================
  // 18B-3. COACHBUILDING PANEL-BEATING SLAPPERS, SPOONS & DOLLIES
  // =========================================================================
  if (toolId === 'panel-slappers-dollies') {
    const kitConfig = String(m.kitConfig ?? 'complete-coachbuilding-kit');
    const dollyMaterial = String(m.dollyMaterial ?? '4140-polished');
    const slapperLen = Math.max(70, Math.min(125, Number(m.slapperLen ?? 285) * 0.34));
    const slapperW = Math.max(12, Math.min(24, Number(m.slapperW ?? 46) * 0.38));
    const slapperT = Math.max(1.4, Math.min(2.6, Number(m.slapperT ?? 3.4) * 0.55));
    const dollyW = Math.max(18, Math.min(34, Number(m.dollyW ?? 68) * 0.38));
    const dollyL = Math.max(24, Math.min(44, Number(m.dollyL ?? 87) * 0.38));
    const dollyH = Math.max(12, Math.min(24, Number(m.dollyH ?? 46) * 0.38));
    const crownR = Number(m.crownR ?? 110);

    const hasSlappers = kitConfig !== 'dolly-trio-only';
    const hasDollies = kitConfig !== 'slapper-pair-only';
    const dollyMat =
      dollyMaterial === '6061-nonmar'
        ? mats.sheet
        : dollyMaterial === '1018-case-hardened'
          ? mats.housing
          : mats.jaw;

    // Domed 1050-O Coachbuilding Skin Coupon in the center
    const panelGrp = new THREE.Group();
    const domeSeg = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(78, 78, 72, 24, 1, true, -0.45, 0.9)),
      mats.sheet
    );
    domeSeg.rotation.z = Math.PI * 0.5;
    domeSeg.rotation.y = Math.PI * 0.5;
    domeSeg.position.y = -76;
    panelGrp.add(domeSeg);
    workGroup.add(panelGrp);

    interface SlapperRig {
      rootGrp: THREE.Group;
      baseZ: number;
      scalesTopGrp: THREE.Group;
      scalesBotGrp: THREE.Group;
      bladeGrp: THREE.Group;
    }
    const slappers: SlapperRig[] = [];

    if (hasSlappers) {
      const specs = [
        { z: -22, scored: false },
        { z: 22, scored: true },
      ];
      for (const sp of specs) {
        const rootGrp = new THREE.Group();
        rootGrp.position.set(16, 12, sp.z);
        root.add(rootGrp);

        const bladeGrp = new THREE.Group();
        const scalesTopGrp = new THREE.Group();
        const scalesBotGrp = new THREE.Group();
        rootGrp.add(bladeGrp, scalesTopGrp, scalesBotGrp);

        // Cranked 5160 spring-steel slapper leaf (18° wrist clearance step)
        const tangL = slapperLen * 0.36;
        const midL = slapperLen * 0.22;
        const stepY = 7.5;
        const leafShape = new THREE.Shape();
        leafShape.moveTo(0, stepY);
        leafShape.lineTo(tangL, stepY);
        leafShape.quadraticCurveTo(tangL + midL * 0.5, stepY, tangL + midL, 0);
        leafShape.lineTo(slapperLen, 0);
        leafShape.quadraticCurveTo(slapperLen + 4, 0, slapperLen + 3, slapperT);
        leafShape.lineTo(tangL + midL, slapperT);
        leafShape.quadraticCurveTo(tangL + midL * 0.5, stepY + slapperT, tangL, stepY + slapperT);
        leafShape.lineTo(0, stepY + slapperT);
        leafShape.closePath();

        const leafGeo = trackGeo(
          new THREE.ExtrudeGeometry(leafShape, {
            depth: slapperW,
            bevelEnabled: true,
            bevelThickness: 0.3,
            bevelSize: 0.25,
            bevelSegments: 1,
          })
        );
        leafGeo.translate(-slapperLen * 0.45, 0, -slapperW * 0.5);
        const leafMesh = new THREE.Mesh(leafGeo, sp.scored ? mats.housing : mats.jaw);
        addEdges(leafMesh);
        bladeGrp.add(leafMesh);

        // Cross-scored waffle ribs on the shrinking slapper underside
        if (sp.scored) {
          for (let rx = 0; rx < 6; rx++) {
            const rib = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(1.1, 0.8, slapperW * 0.86)),
              mats.lowerDie
            );
            rib.position.set(slapperLen * 0.24 + rx * 4.2, -0.3, 0);
            bladeGrp.add(rib);
          }
        }

        // Wood Handle Scales + 3x Brass Loveless Rivets
        const scaleH = 3.2;
        const topScale = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(tangL * 0.92, scaleH, slapperW * 0.86)),
          mats.accent
        );
        topScale.position.set(-slapperLen * 0.45 + tangL * 0.48, stepY + slapperT + scaleH * 0.5, 0);
        addEdges(topScale);
        scalesTopGrp.add(topScale);

        const botScale = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(tangL * 0.92, scaleH, slapperW * 0.86)),
          mats.accent
        );
        botScale.position.set(-slapperLen * 0.45 + tangL * 0.48, stepY - scaleH * 0.5, 0);
        addEdges(botScale);
        scalesBotGrp.add(botScale);

        for (let r = 0; r < 3; r++) {
          const rivet = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(1.4, 1.4, slapperT + scaleH * 2 + 0.6, 12)),
            mats.pin
          );
          rivet.position.set(-slapperLen * 0.45 + tangL * (0.2 + r * 0.3), stepY + slapperT * 0.5, 0);
          scalesTopGrp.add(rivet);
        }

        slappers.push({ rootGrp, baseZ: sp.z, scalesTopGrp, scalesBotGrp, bladeGrp });
      }
    }

    const dollyGrps: { grp: THREE.Group; baseX: number; baseY: number; baseZ: number }[] = [];
    if (hasDollies) {
      // 1) Heel Dolly (Crowned top face directly beneath off-dolly strike zone)
      const heelGrp = new THREE.Group();
      const heelShape = new THREE.Shape();
      const crownRise = Math.max(2.5, Math.min(7.0, 260 / Math.max(45, crownR) * 2.4));
      heelShape.moveTo(-dollyL * 0.5, 0);
      heelShape.lineTo(dollyL * 0.5, 0);
      heelShape.quadraticCurveTo(dollyL * 0.52, dollyH * 0.85, dollyL * 0.32, dollyH);
      heelShape.quadraticCurveTo(0, dollyH + crownRise, -dollyL * 0.34, dollyH * 0.92);
      heelShape.quadraticCurveTo(-dollyL * 0.52, dollyH * 0.65, -dollyL * 0.5, 0);
      const heelGeo = trackGeo(
        new THREE.ExtrudeGeometry(heelShape, {
          depth: dollyW,
          bevelEnabled: true,
          bevelThickness: 1.4,
          bevelSize: 1.2,
          bevelSegments: 2,
        })
      );
      heelGeo.translate(0, -dollyH, -dollyW * 0.5);
      const heelMesh = new THREE.Mesh(heelGeo, dollyMat);
      addEdges(heelMesh);
      heelGrp.add(heelMesh);
      heelGrp.position.set(18, -3.5, hasSlappers ? -18 : -22);
      root.add(heelGrp);
      dollyGrps.push({ grp: heelGrp, baseX: 18, baseY: -3.5, baseZ: heelGrp.position.z });

      // 2) Low Toe Dolly (Wedge profile for tight flanges & panel corners)
      const toeGrp = new THREE.Group();
      const toeShape = new THREE.Shape();
      toeShape.moveTo(-dollyL * 0.55, 0);
      toeShape.lineTo(dollyL * 0.55, 0);
      toeShape.lineTo(dollyL * 0.55, dollyH * 0.36);
      toeShape.quadraticCurveTo(0, dollyH * 0.72, -dollyL * 0.55, dollyH * 0.92);
      toeShape.closePath();
      const toeGeo = trackGeo(
        new THREE.ExtrudeGeometry(toeShape, {
          depth: dollyW * 0.82,
          bevelEnabled: true,
          bevelThickness: 1.1,
          bevelSize: 1.0,
          bevelSegments: 2,
        })
      );
      toeGeo.translate(0, -dollyH * 0.92, -dollyW * 0.41);
      const toeMesh = new THREE.Mesh(toeGeo, dollyMat);
      addEdges(toeMesh);
      toeGrp.add(toeMesh);
      toeGrp.position.set(-28, -3.5, hasSlappers ? 22 : 0);
      root.add(toeGrp);
      dollyGrps.push({ grp: toeGrp, baseX: -28, baseY: -3.5, baseZ: toeGrp.position.z });

      // 3) Curved Comma / Utility Dolly
      const commaGrp = new THREE.Group();
      const commaShape = new THREE.Shape();
      commaShape.moveTo(-dollyL * 0.48, -dollyH * 0.25);
      commaShape.quadraticCurveTo(0, -dollyH * 0.55, dollyL * 0.5, -dollyH * 0.1);
      commaShape.quadraticCurveTo(dollyL * 0.58, dollyH * 0.35, dollyL * 0.25, dollyH * 0.45);
      commaShape.quadraticCurveTo(-dollyL * 0.05, dollyH * 0.15, -dollyL * 0.42, dollyH * 0.35);
      commaShape.quadraticCurveTo(-dollyL * 0.56, dollyH * 0.12, -dollyL * 0.48, -dollyH * 0.25);
      const commaGeo = trackGeo(
        new THREE.ExtrudeGeometry(commaShape, {
          depth: dollyW * 0.72,
          bevelEnabled: true,
          bevelThickness: 1.0,
          bevelSize: 1.0,
          bevelSegments: 2,
        })
      );
      commaGeo.translate(0, -dollyH * 0.45, -dollyW * 0.36);
      const commaMesh = new THREE.Mesh(commaGeo, dollyMat);
      addEdges(commaMesh);
      commaGrp.add(commaMesh);
      commaGrp.position.set(22, -4.5, 24);
      root.add(commaGrp);
      dollyGrps.push({ grp: commaGrp, baseX: 22, baseY: -4.5, baseZ: 24 });
    }

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: 160,
      handle: {
        toolId: 'panel-slappers-dollies',
        apply: (s, e) => {
          const strikeWave = Math.sin(s * Math.PI);
          slappers.forEach((sl, idx) => {
            const activeSlap = idx === 0 ? strikeWave : Math.max(0, strikeWave - 0.35) * 0.5;
            sl.rootGrp.position.y = 12 - activeSlap * 8.5 + e * (12 + idx * 8);
            sl.rootGrp.position.z = sl.baseZ * (1 + e * 0.45);
            sl.rootGrp.rotation.z = activeSlap * 0.12;
            sl.scalesTopGrp.position.y = e * 6.5;
            sl.scalesBotGrp.position.y = -e * 6.5;
          });
          dollyGrps.forEach((d, idx) => {
            const bounce = idx === 0 ? strikeWave * 1.4 : 0;
            d.grp.position.x = d.baseX * (1 + e * 0.4);
            d.grp.position.y = d.baseY - bounce - e * (10 + idx * 4);
            d.grp.position.z = d.baseZ * (1 + e * 0.45);
          });
          workGroup.position.x = e * 22;
        },
      },
    };
  }

  // =========================================================================
  // 18B-4. COMPOUND CLECO & EDGE-GRIP BODYWORK PLIERS
  // =========================================================================
  if (toolId === 'cleco-edge-pliers') {
    const plierStyle = String(m.plierStyle ?? 'matched-cleco-edge-pair');
    const jawFinish = String(m.jawFinish ?? 'case-hardened-steel');
    const handleLenMm = Number(m.handleLen ?? 125);
    const throatMm = Number(m.throatDepth ?? 28);
    const armL = Math.max(40, Math.min(72, handleLenMm * 0.42));
    const forkL = Math.max(18, Math.min(34, throatMm * 0.72));
    const forkMat = jawFinish === 'brass-bush-fork' ? mats.pin : mats.jaw;

    const rigSpecs =
      plierStyle === 'matched-cleco-edge-pair'
        ? [
            { z: -22, angleZ: 0, edgeMode: false },
            { z: 22, angleZ: 0.25, edgeMode: true },
          ]
        : plierStyle === 'angled-45-tight-access'
          ? [{ z: 0, angleZ: Math.PI * 0.24, edgeMode: false }]
          : [{ z: 0, angleZ: 0, edgeMode: false }];

    interface ClecoRig {
      toolRoot: THREE.Group;
      baseZ: number;
      upperHandleGrp: THREE.Group;
      lowerHandleGrp: THREE.Group;
      plungerGrp: THREE.Group;
      forkGrp: THREE.Group;
      leftCheekGrp: THREE.Group;
      rightCheekGrp: THREE.Group;
      pinsGrp: THREE.Group;
      clecoTopGrp: THREE.Group;
      clecoProngsGrp: THREE.Group;
    }
    const rigs: ClecoRig[] = [];

    for (const spec of rigSpecs) {
      const toolRoot = new THREE.Group();
      toolRoot.position.set(0, 0, spec.z);
      root.add(toolRoot);

      const headPivot = new THREE.Group();
      headPivot.rotation.z = spec.angleZ;
      toolRoot.add(headPivot);

      const upperHandleGrp = new THREE.Group();
      const lowerHandleGrp = new THREE.Group();
      const plungerGrp = new THREE.Group();
      const forkGrp = new THREE.Group();
      const leftCheekGrp = new THREE.Group();
      const rightCheekGrp = new THREE.Group();
      const pinsGrp = new THREE.Group();
      const clecoTopGrp = new THREE.Group();
      const clecoProngsGrp = new THREE.Group();

      headPivot.add(plungerGrp, forkGrp, clecoTopGrp, clecoProngsGrp);
      toolRoot.add(upperHandleGrp, lowerHandleGrp, leftCheekGrp, rightCheekGrp, pinsGrp);

      // Upper Recessed Plunger Cup Jaw
      const upperArm = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(forkL, 4.6, 12)),
        mats.jaw
      );
      upperArm.position.set(forkL * 0.5 + 4, 8.2, 0);
      addEdges(upperArm);
      const cupRing = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(5.8, 5.8, 3.6, 16)),
        forkMat
      );
      cupRing.position.set(forkL + 1.5, 5.2, 0);
      addEdges(cupRing);
      plungerGrp.add(upperArm, cupRing);

      // Lower Twin-Tine U-Fork Cradle (split around Cleco collar)
      for (const fz of [-3.8, 3.8]) {
        const tine = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(forkL + 3, 3.6, 3.6)),
          forkMat
        );
        tine.position.set(forkL * 0.5 + 4, -8.2, fz);
        addEdges(tine);
        forkGrp.add(tine);
      }

      // Twin CNC-Plasma Cheek Link Plates
      const cheekShape = new THREE.Shape();
      cheekShape.moveTo(-12, -10);
      cheekShape.lineTo(9, -10);
      cheekShape.lineTo(12, 0);
      cheekShape.lineTo(9, 10);
      cheekShape.lineTo(-12, 10);
      cheekShape.closePath();
      const cheekGeo = trackGeo(
        new THREE.ExtrudeGeometry(cheekShape, { depth: 2.4, bevelEnabled: false })
      );
      cheekGeo.translate(0, 0, -1.2);
      const lCheek = new THREE.Mesh(cheekGeo, mats.housing);
      addEdges(lCheek);
      leftCheekGrp.position.z = -7.2;
      leftCheekGrp.add(lCheek);
      const rCheek = new THREE.Mesh(cheekGeo, mats.housing);
      addEdges(rCheek);
      rightCheekGrp.position.z = 7.2;
      rightCheekGrp.add(rCheek);

      // 4x Hardened 4140 Pivot Dowel Pins
      for (const [px, py] of [
        [-5, 5.2],
        [-5, -5.2],
        [4.5, 5.5],
        [4.5, -5.5],
      ] as [number, number][]) {
        const pin = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(1.6, 1.6, 19, 12)),
          mats.pin
        );
        pin.rotation.x = Math.PI * 0.5;
        pin.position.set(px, py, 0);
        pinsGrp.add(pin);
      }

      // Ergonomic Compound Handles + Grips + Torsion Return Spring
      upperHandleGrp.position.set(-5, 5.2, 0);
      const uArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(armL, 4.8, 6.2)), mats.housing);
      uArm.position.set(-armL * 0.5, 0, 0);
      addEdges(uArm);
      const uGrip = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(3.8, 3.6, armL * 0.68, 12)),
        mats.accent
      );
      uGrip.rotation.z = Math.PI * 0.5;
      uGrip.position.set(-armL * 0.68, 0, 0);
      upperHandleGrp.add(uArm, uGrip);

      lowerHandleGrp.position.set(-5, -5.2, 0);
      const lArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(armL, 4.8, 6.2)), mats.lowerDie);
      lArm.position.set(-armL * 0.5, 0, 0);
      addEdges(lArm);
      const lGrip = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(3.8, 3.6, armL * 0.68, 12)),
        mats.accent
      );
      lGrip.rotation.z = Math.PI * 0.5;
      lGrip.position.set(-armL * 0.68, 0, 0);
      lowerHandleGrp.add(lArm, lGrip);

      const retSpring = makeCoilSpringMesh(2.0, 8.8, 5, 0.42, mats.spring, trackGeo);
      retSpring.position.set(-16, -4.4, 0);
      toolRoot.add(retSpring);

      // Seated Cleco Fastener / Edge-Grip Clamp inside Fork & Cup
      const clecoX = forkL + 1.5;
      const bodySleeve = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(4.2, 4.2, 13, 14)),
        spec.edgeMode ? mats.housing : mats.pin
      );
      bodySleeve.position.set(clecoX, -2.5, 0);
      addEdges(bodySleeve);
      forkGrp.add(bodySleeve);

      const plungerHat = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(3.2, 3.2, 6, 14)),
        mats.jaw
      );
      plungerHat.position.set(clecoX, 3.8, 0);
      clecoTopGrp.add(plungerHat);

      if (spec.edgeMode) {
        const edgeJ = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(10, 7.5, 6)),
          mats.jaw
        );
        edgeJ.position.set(clecoX + 4, -12, 0);
        addEdges(edgeJ);
        clecoProngsGrp.add(edgeJ);
      } else {
        for (const pz of [-1.0, 1.0]) {
          const prong = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.65, 0.65, 10, 8)),
            mats.jaw
          );
          prong.position.set(clecoX, -13, pz);
          clecoProngsGrp.add(prong);
        }
      }

      rigs.push({
        toolRoot,
        baseZ: spec.z,
        upperHandleGrp,
        lowerHandleGrp,
        plungerGrp,
        forkGrp,
        leftCheekGrp,
        rightCheekGrp,
        pinsGrp,
        clecoTopGrp,
        clecoProngsGrp,
      });
    }

    // Twin Overlapping Bodywork Skin Coupons pinned below Cleco fork
    const spanZ = rigSpecs.length > 1 ? 74 : 42;
    const upperSkin = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(36, 1.2, spanZ)),
      mats.sheet
    );
    upperSkin.position.set(forkL + 12, -13.5, 0);
    addEdges(upperSkin);
    const lowerSkin = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(36, 1.2, spanZ)),
      mats.lowerDie
    );
    lowerSkin.position.set(forkL + 14, -14.8, 0);
    addEdges(lowerSkin);
    workGroup.add(upperSkin, lowerSkin);

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: Math.max(125, armL * 2.3),
      handle: {
        toolId: 'cleco-edge-pliers',
        apply: (s, e) => {
          const openAmt = 1 - s;
          for (const rig of rigs) {
            rig.toolRoot.position.z = rig.baseZ * (1 + e * 0.45);
            rig.upperHandleGrp.rotation.z = -openAmt * 0.34;
            rig.lowerHandleGrp.rotation.z = openAmt * 0.34;
            rig.plungerGrp.position.y = openAmt * 4.0 + e * 7;
            rig.forkGrp.position.y = -e * 6;
            rig.clecoTopGrp.position.y = -s * 4.6 + e * 10;
            rig.clecoProngsGrp.position.y = -s * 4.8 - e * 6;
            rig.leftCheekGrp.position.z = -7.2 - e * 8;
            rig.rightCheekGrp.position.z = 7.2 + e * 8;
            rig.pinsGrp.position.z = e * 13;
          }
          workGroup.position.y = -e * 12;
        },
      },
    };
  }

  // =========================================================================
  // 18B-5. SHEET-METAL FLUTING & CURVED-FLANGE SHRINKING PLIERS
  // =========================================================================
  if (toolId === 'fluting-shrinking-pliers') {
    const fluterSet = String(m.fluterSet ?? 'matched-fluter-pair');
    const jawMaterial = String(m.jawMaterial ?? 'brass-c360');
    const flutePitch = Math.max(8, Math.min(20, Number(m.flutePitch ?? 16) * 0.72));
    const flangeH = Math.max(12, Math.min(26, Number(m.flangeH ?? 16) * 0.85));
    const handleLenMm = Number(m.handleLen ?? 140);
    const armL = Math.max(44, Math.min(78, handleLenMm * 0.42));
    const jawMat = jawMaterial === 'brass-c360' ? mats.pin : mats.jaw;

    const specs =
      fluterSet === 'matched-fluter-pair'
        ? [
            { z: -24, pitch: Math.max(8.5, flutePitch * 0.75), throat: flangeH },
            { z: 24, pitch: Math.max(13, flutePitch * 1.15), throat: flangeH + 3 },
          ]
        : [{ z: 0, pitch: flutePitch, throat: fluterSet === 'deep-arch-fluter' ? flangeH + 6 : flangeH }];

    interface FluterRig {
      toolRoot: THREE.Group;
      baseZ: number;
      upperJawGrp: THREE.Group;
      lowerJawGrp: THREE.Group;
      upperHandleGrp: THREE.Group;
      lowerHandleGrp: THREE.Group;
      leftCheekGrp: THREE.Group;
      rightCheekGrp: THREE.Group;
      pinsGrp: THREE.Group;
    }
    const rigs: FluterRig[] = [];

    for (const sp of specs) {
      const toolRoot = new THREE.Group();
      toolRoot.position.set(0, 0, sp.z);
      root.add(toolRoot);

      const upperJawGrp = new THREE.Group();
      const lowerJawGrp = new THREE.Group();
      const upperHandleGrp = new THREE.Group();
      const lowerHandleGrp = new THREE.Group();
      const leftCheekGrp = new THREE.Group();
      const rightCheekGrp = new THREE.Group();
      const pinsGrp = new THREE.Group();
      toolRoot.add(upperJawGrp, lowerJawGrp, upperHandleGrp, lowerHandleGrp, leftCheekGrp, rightCheekGrp, pinsGrp);

      // Upper Jaw Carrier + Central Forming Nose Blade
      const uCarrier = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(sp.throat, 6.2, sp.pitch + 8)),
        mats.jaw
      );
      uCarrier.position.set(sp.throat * 0.5 + 4, 6.2, 0);
      addEdges(uCarrier);
      const centerBlade = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(sp.throat * 0.85, 5.5, 3.2)),
        jawMat
      );
      centerBlade.position.set(sp.throat * 0.5 + 4, 1.8, 0);
      addEdges(centerBlade);
      upperJawGrp.add(uCarrier, centerBlade);

      // Lower Jaw Carrier + Twin-Post Anvil Pins + Flange Corner Depth Stop
      const lCarrier = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(sp.throat, 6.2, sp.pitch + 8)),
        mats.lowerDie
      );
      lCarrier.position.set(sp.throat * 0.5 + 4, -6.2, 0);
      addEdges(lCarrier);
      lowerJawGrp.add(lCarrier);

      for (const az of [-sp.pitch * 0.5, sp.pitch * 0.5]) {
        const anvilPost = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(2.3, 2.3, sp.throat * 0.85, 14)),
          jawMat
        );
        anvilPost.rotation.z = Math.PI * 0.5;
        anvilPost.position.set(sp.throat * 0.5 + 4, -2.0, az);
        lowerJawGrp.add(anvilPost);
      }

      const depthStop = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.2, 5.5, sp.pitch + 6)),
        mats.accent
      );
      depthStop.position.set(sp.throat + 2.5, -2.0, 0);
      addEdges(depthStop);
      lowerJawGrp.add(depthStop);

      // Twin CNC-Plasma Cheek Plates & 4x 4140 Dowel Pins
      const cheekShape = new THREE.Shape();
      cheekShape.moveTo(-13, -10.5);
      cheekShape.lineTo(10, -10.5);
      cheekShape.lineTo(13, 0);
      cheekShape.lineTo(10, 10.5);
      cheekShape.lineTo(-13, 10.5);
      cheekShape.closePath();
      const cheekGeo = trackGeo(
        new THREE.ExtrudeGeometry(cheekShape, { depth: 2.5, bevelEnabled: false })
      );
      cheekGeo.translate(0, 0, -1.25);
      const lCheek = new THREE.Mesh(cheekGeo, mats.housing);
      addEdges(lCheek);
      leftCheekGrp.position.z = -(sp.pitch * 0.5 + 5);
      leftCheekGrp.add(lCheek);
      const rCheek = new THREE.Mesh(cheekGeo, mats.housing);
      addEdges(rCheek);
      rightCheekGrp.position.z = sp.pitch * 0.5 + 5;
      rightCheekGrp.add(rCheek);

      for (const [px, py] of [
        [-5.5, 5.5],
        [-5.5, -5.5],
        [4.5, 6.0],
        [4.5, -6.0],
      ] as [number, number][]) {
        const pin = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(1.7, 1.7, sp.pitch + 16, 12)),
          mats.pin
        );
        pin.rotation.x = Math.PI * 0.5;
        pin.position.set(px, py, 0);
        pinsGrp.add(pin);
      }

      // Compound Handles & Return Spring
      upperHandleGrp.position.set(-5.5, 5.5, 0);
      const uArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(armL, 5.2, 7.0)), mats.housing);
      uArm.position.set(-armL * 0.5, 0, 0);
      addEdges(uArm);
      const uGrip = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(4.0, 3.8, armL * 0.65, 14)),
        mats.accent
      );
      uGrip.rotation.z = Math.PI * 0.5;
      uGrip.position.set(-armL * 0.68, 0, 0);
      upperHandleGrp.add(uArm, uGrip);

      lowerHandleGrp.position.set(-5.5, -5.5, 0);
      const lArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(armL, 5.2, 7.0)), mats.lowerDie);
      lArm.position.set(-armL * 0.5, 0, 0);
      addEdges(lArm);
      const lGrip = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(4.0, 3.8, armL * 0.65, 14)),
        mats.accent
      );
      lGrip.rotation.z = Math.PI * 0.5;
      lGrip.position.set(-armL * 0.68, 0, 0);
      lowerHandleGrp.add(lArm, lGrip);

      const retSpring = makeCoilSpringMesh(2.2, 9.2, 5, 0.45, mats.spring, trackGeo);
      retSpring.position.set(-18, -4.6, 0);
      toolRoot.add(retSpring);

      rigs.push({
        toolRoot,
        baseZ: sp.z,
        upperJawGrp,
        lowerJawGrp,
        upperHandleGrp,
        lowerHandleGrp,
        leftCheekGrp,
        rightCheekGrp,
        pinsGrp,
      });
    }

    // Curved Wheel-Arch / Rib Flange Workpiece positioned between jaws
    const spanZ = specs.length > 1 ? 82 : 46;
    const ribWeb = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(24, 1.3, spanZ)),
      mats.sheet
    );
    ribWeb.rotation.z = Math.PI * 0.5;
    ribWeb.position.set(flangeH + 10, 12, 0);
    addEdges(ribWeb);
    const flangeShelf = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(flangeH, 1.2, spanZ)),
      mats.sheet
    );
    flangeShelf.position.set(flangeH * 0.5 + 8, 0, 0);
    addEdges(flangeShelf);

    // Gathered Flute Tuck Bead Mesh that emerges as nose blade presses down
    const fluteCrimps: THREE.Mesh[] = specs.map((sp) => {
      const crimp = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(2.2, 2.2, sp.throat * 0.78, 12, 1, false, 0, Math.PI)),
        mats.sheet
      );
      crimp.rotation.z = Math.PI * 0.5;
      crimp.rotation.x = Math.PI;
      crimp.position.set(sp.throat * 0.5 + 5, 0.2, sp.z);
      workGroup.add(crimp);
      return crimp;
    });
    workGroup.add(ribWeb, flangeShelf);

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: Math.max(135, armL * 2.25),
      handle: {
        toolId: 'fluting-shrinking-pliers',
        apply: (s, e) => {
          const openGap = (1 - s) * 3.8;
          const handleAngle = (1 - s) * 0.32;
          for (const rig of rigs) {
            rig.toolRoot.position.z = rig.baseZ * (1 + e * 0.44);
            rig.upperJawGrp.position.y = openGap + e * 7;
            rig.lowerJawGrp.position.y = -openGap - e * 6;
            rig.upperHandleGrp.rotation.z = -handleAngle;
            rig.lowerHandleGrp.rotation.z = handleAngle;
            const cZ = Math.abs(rig.leftCheekGrp.position.z) || 12;
            rig.leftCheekGrp.position.z = -cZ - e * 8;
            rig.rightCheekGrp.position.z = cZ + e * 8;
            rig.pinsGrp.position.z = e * 14;
          }
          for (const c of fluteCrimps) {
            c.scale.y = 0.25 + s * 1.15;
          }
          workGroup.position.x = e * 18;
        },
      },
    };
  }

  // =========================================================================
  // 18C. TUBE CENTERLINE SADDLE PROTRACTOR & CLOCKING CLAMP
  // =========================================================================
  if (toolId === 'tube-saddle-protractor') {
    const vAngleDeg = Number(m.vAngleDeg ?? 90);
    const clockTargetDeg = Number(m.clockTargetDeg ?? 45);
    const dialR = Math.max(20, Math.min(34, Number(m.dialDia ?? 96) * 0.28));
    const tubeR = Math.max(11, Math.min(20, Number(m.maxTubeOd ?? 63.5) * 0.28));
    const scribeReach = Math.max(28, Math.min(54, Number(m.scribeReach ?? 85) * 0.48));
    const halfVRad = (vAngleDeg * Math.PI) / 360;
    const cheekHalfW = Math.max(24, tubeR * 1.38);
    const vDepth = (cheekHalfW * 0.82) / Math.tan(halfVRad);
    const cheekTopY = vDepth + 20;
    const plateT = 3.6;
    const cheekSpanZ = 24;

    const saddleGrp = new THREE.Group();
    const leftCheekGrp = new THREE.Group();
    const rightCheekGrp = new THREE.Group();
    const dialGrp = new THREE.Group();
    const pointerGrp = new THREE.Group();
    const scriberGrp = new THREE.Group();
    const clampGrp = new THREE.Group();
    root.add(saddleGrp, leftCheekGrp, rightCheekGrp, dialGrp, pointerGrp, scriberGrp, clampGrp);

    // Self-Centering V-Saddle Cheek Profile (seated symmetrically on tube along Z)
    const vShape = new THREE.Shape();
    vShape.moveTo(-cheekHalfW, 0);
    vShape.lineTo(-cheekHalfW * 0.82, 0);
    vShape.lineTo(-2.0, vDepth);
    vShape.lineTo(2.0, vDepth);
    vShape.lineTo(cheekHalfW * 0.82, 0);
    vShape.lineTo(cheekHalfW, 0);
    vShape.lineTo(cheekHalfW, cheekTopY);
    vShape.lineTo(-cheekHalfW, cheekTopY);
    vShape.closePath();

    const vGeo = trackGeo(
      new THREE.ExtrudeGeometry(vShape, {
        depth: plateT,
        bevelEnabled: true,
        bevelThickness: 0.25,
        bevelSize: 0.2,
        bevelSegments: 2,
      })
    );
    vGeo.translate(0, 0, -plateT * 0.5);
    const zPos = cheekSpanZ * 0.5;
    const frontCheek = new THREE.Mesh(vGeo, mats.housing);
    addEdges(frontCheek);
    leftCheekGrp.position.z = -zPos;
    leftCheekGrp.add(frontCheek);

    const rearCheek = new THREE.Mesh(vGeo, mats.housing);
    addEdges(rearCheek);
    rightCheekGrp.position.z = zPos;
    rightCheekGrp.add(rearCheek);

    // Top Machined Steel Inclinometer Cube Pad
    const topDatumBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(cheekHalfW * 1.7, 5.2, cheekSpanZ + plateT * 2 + 2)),
      mats.lowerDie
    );
    topDatumBar.position.set(0, cheekTopY + 2.6, 0);
    addEdges(topDatumBar);
    const cubePreview = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(16, 15, 11)),
      mats.accent
    );
    cubePreview.position.set(0, cheekTopY + 12.7, 0);
    addEdges(cubePreview);
    saddleGrp.add(topDatumBar, cubePreview);

    // Clamping Yoke / Strap Pod under tube
    const tubeCenterY = vDepth - tubeR / Math.sin(halfVRad) + 2;
    const strapBand = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(tubeR + 1.4, 1.4, 8, 28, Math.PI * 1.25)),
      mats.pin
    );
    strapBand.rotation.z = -Math.PI * 1.12;
    strapBand.position.set(0, tubeCenterY, 0);
    clampGrp.add(strapBand);

    // 360 Degree Engraved Protractor Dial Ring (on front cheek +Z)
    const dialZ = zPos + plateT * 0.5 + 3.2;
    const dialDisc = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(dialR, dialR, 2.4, 48)),
      mats.jaw
    );
    dialDisc.rotation.x = Math.PI * 0.5;
    addEdges(dialDisc, 32);
    dialGrp.position.set(0, cheekTopY - 8, dialZ);
    dialGrp.add(dialDisc);

    // Major 15-degree radial tick ribs around the dial face
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const isMajor = i % 3 === 0;
      const tick = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(isMajor ? 4.2 : 2.2, isMajor ? 0.9 : 0.5, 0.7)),
        mats.lowerDie
      );
      const rPos = dialR - (isMajor ? 3.2 : 2.2);
      tick.position.set(Math.cos(a) * rPos, Math.sin(a) * rPos, 1.5);
      tick.rotation.z = a;
      dialGrp.add(tick);
    }

    // Rotating Vernier Clocking Needle + Brass Lock Knob
    pointerGrp.position.set(0, cheekTopY - 8, dialZ + 2.6);
    const needleArm = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.6, dialR * 0.9, 1.2)),
      mats.accent
    );
    needleArm.position.set(0, dialR * 0.42, 0);
    addEdges(needleArm);
    const lockKnob = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(3.8, 3.8, 3.6, 16)),
      mats.accent
    );
    lockKnob.rotation.x = Math.PI * 0.5;
    addEdges(lockKnob);
    pointerGrp.add(needleArm, lockKnob);

    // Sliding Centerline Scriber Arm & Carbide Tip along +Z
    scriberGrp.position.set(cheekHalfW + 3.2, tubeCenterY + tubeR, 0);
    const scribeBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.6, 6.5, scribeReach + 18)),
      mats.pin
    );
    scribeBar.position.set(0, 0, scribeReach * 0.45);
    addEdges(scribeBar);
    const scribeTip = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(2.0, 9, 12)),
      mats.accent
    );
    scribeTip.rotation.z = Math.PI * 0.5;
    scribeTip.position.set(-4.2, 0, scribeReach * 0.95);
    scriberGrp.add(scribeBar, scribeTip);

    // Target Tube Workpiece (horizontal along Z)
    const tubeWorkMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(tubeR, tubeR, 92, 32)),
      mats.tubeWork
    );
    tubeWorkMesh.rotation.x = Math.PI * 0.5;
    tubeWorkMesh.position.set(0, tubeCenterY, 12);
    addEdges(tubeWorkMesh, 35);
    workGroup.add(tubeWorkMesh);

    const targetRad = (clockTargetDeg * Math.PI) / 180;

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: Math.max(115, scribeReach * 2.3),
      handle: {
        toolId: 'tube-saddle-protractor',
        apply: (s, e) => {
          // Rotate dial pointer & clocking saddle smoothly from 0° to clockTargetDeg
          const curRad = s * targetRad;
          pointerGrp.rotation.z = -curRad;
          // Slide scriber bar back & forth along tube centerline during second half of cycle
          scriberGrp.position.z = Math.sin(s * Math.PI) * 14 + e * 10;

          // Explode view offsets
          leftCheekGrp.position.z = -zPos - e * 9;
          rightCheekGrp.position.z = zPos + e * 9;
          dialGrp.position.z = dialZ + e * 14;
          pointerGrp.position.z = dialZ + 2.6 + e * 19;
          cubePreview.position.y = cheekTopY + 12.7 + e * 11;
          clampGrp.position.y = -e * 12;
          scriberGrp.position.x = cheekHalfW + 3.2 + e * 10;
          workGroup.position.y = -e * 14;
        },
      },
    };
  }

  // =========================================================================
  // 18D. DEUTSCH & TE SUPERSEAL COMPLETE CRIMP, STRIP & PIN SERVICE KIT
  // =========================================================================
  if (toolId === 'connector-pin-tool') {
    const hasBenchBlock = String(m.handleStyle ?? 'bench-fixture-combo') === 'bench-fixture-combo';
    const cavityCount = Math.max(2, Math.min(6, Math.round(Number(m.cavityCount ?? 4))));
    const reach = Math.max(16, Math.min(34, Number(m.bladeReach ?? 22) * 0.95));
    const handleDia = Math.max(8.5, Math.min(14, Number(m.handleDia ?? 12.5) * 0.68));
    const handleLen = Math.max(46, Math.min(72, Number(m.handleLen ?? 115) * 0.54));
    const crimperScale = Math.max(0.85, Math.min(1.25, Number(m.crimperLeverLen ?? 195) / 195));

    const blockGrp = new THREE.Group();
    const connectorGrp = new THREE.Group();
    const wedgeLockGrp = new THREE.Group();
    const indentCrimperGrp = new THREE.Group();
    const fCrimperGrp = new THREE.Group();
    const stripperGrp = new THREE.Group();
    const deutschDriverGrp = new THREE.Group();
    const supersealDriverGrp = new THREE.Group();
    root.add(
      blockGrp,
      connectorGrp,
      wedgeLockGrp,
      indentCrimperGrp,
      fCrimperGrp,
      stripperGrp,
      deutschDriverGrp,
      supersealDriverGrp
    );

    // 1) Delrin Bench Assembly Vice Block + Go/No-Go Crimp/Strip Gauge Strip
    const blockL = hasBenchBlock ? cavityCount * 22 + 32 : 96;
    const blockBase = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(blockL, hasBenchBlock ? 15 : 4.5, hasBenchBlock ? 40 : 28)),
      mats.lowerDie
    );
    blockBase.position.set(0, hasBenchBlock ? -14 : -18, 0);
    addEdges(blockBase);
    blockGrp.add(blockBase);

    const gaugeStrip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(blockL * 0.78, 2.2, 7.5)),
      mats.pin
    );
    gaugeStrip.position.set(0, hasBenchBlock ? -5.8 : -15.0, hasBenchBlock ? 14 : 9);
    addEdges(gaugeStrip);
    blockGrp.add(gaugeStrip);

    if (hasBenchBlock) {
      for (let i = 0; i < cavityCount; i++) {
        const px = -blockL * 0.5 + 22 + i * 22;
        const pocketTrim = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(15, 2.2, 18)),
          mats.housing
        );
        pocketTrim.position.set(px, -6.4, -4);
        addEdges(pocketTrim);
        blockGrp.add(pocketTrim);
      }
    }

    // 2) Target Deutsch DT / Superseal Connector Housing + Orange Wedge Lock + Contact Pin
    const connX = -blockL * 0.22;
    const connY = hasBenchBlock ? 2.0 : -4.0;
    const connHousing = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(19, 22, 16)),
      mats.housing
    );
    connHousing.position.set(connX, connY, -4);
    addEdges(connHousing);
    const rearSeal = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(16, 4.5, 13.5)),
      mats.accent
    );
    rearSeal.position.set(connX, connY - 11.5, -4);
    connectorGrp.add(connHousing, rearSeal);

    const wedgeLock = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(13.5, 7.5, 11)),
      mats.accent
    );
    wedgeLock.position.set(connX, connY + 11.2, -4);
    addEdges(wedgeLock);
    wedgeLockGrp.add(wedgeLock);

    const pinBarrel = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.5, 1.5, 14, 14)),
      mats.accent
    );
    pinBarrel.position.set(connX + 3, connY + 2, -4);
    const wireLead = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.1, 1.1, 24, 12)),
      mats.jaw
    );
    wireLead.position.set(connX + 3, connY - 17, -4);
    workGroup.add(pinBarrel, wireLead);

    // 3) 4-Indent / 8-Impression Solid Contact Ratchet Crimper (IWD / AF8 Style)
    const indentHead = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(13, 13, 11, 24)),
      mats.housing
    );
    indentHead.rotation.x = Math.PI * 0.5;
    addEdges(indentHead);
    const turretDial = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(6.5, 6.5, 13.5, 8)),
      mats.accent
    );
    turretDial.rotation.x = Math.PI * 0.5;
    addEdges(turretDial);
    const indenters: THREE.Mesh[] = [];
    for (let k = 0; k < 4; k++) {
      const ang = (k * Math.PI) / 2;
      const pin = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.2, 1.2, 7.5, 10)),
        mats.pin
      );
      pin.rotation.z = ang;
      pin.position.set(Math.cos(ang) * 7.2, Math.sin(ang) * 7.2, 0);
      indenters.push(pin);
      indentCrimperGrp.add(pin);
    }
    const iUpperHandle = new THREE.Group();
    const iLowerHandle = new THREE.Group();
    const iUpperBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(66 * crimperScale, 7.5, 6.5)),
      mats.accent
    );
    iUpperBar.position.set(-34 * crimperScale, 5.5, 0);
    addEdges(iUpperBar);
    iUpperHandle.add(iUpperBar);
    const iLowerBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(66 * crimperScale, 7.5, 6.5)),
      mats.accent
    );
    iLowerBar.position.set(-34 * crimperScale, -5.5, 0);
    addEdges(iLowerBar);
    iLowerHandle.add(iLowerBar);
    indentCrimperGrp.add(indentHead, turretDial, iUpperHandle, iLowerHandle);

    // 4) Open-Barrel F-Crimp & Silicone Wire-Seal Ratchet Crimper (IWC-1424 Style)
    const fHeadFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(26, 22, 9)),
      mats.housing
    );
    addEdges(fHeadFrame);
    const fUpperJaw = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(16, 7.5, 7.5)),
      mats.pin
    );
    fUpperJaw.position.set(4, 4.5, 0);
    const fLowerJaw = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(16, 7.5, 7.5)),
      mats.pin
    );
    fLowerJaw.position.set(4, -4.5, 0);
    const fUpperHandle = new THREE.Group();
    const fLowerHandle = new THREE.Group();
    const fUpperBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(64 * crimperScale, 7, 6)),
      mats.jaw
    );
    fUpperBar.position.set(-36 * crimperScale, 5, 0);
    addEdges(fUpperBar);
    fUpperHandle.add(fUpperBar);
    const fLowerBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(64 * crimperScale, 7, 6)),
      mats.jaw
    );
    fLowerBar.position.set(-36 * crimperScale, -5, 0);
    addEdges(fLowerBar);
    fLowerHandle.add(fLowerBar);
    fCrimperGrp.add(fHeadFrame, fUpperJaw, fLowerJaw, fUpperHandle, fLowerHandle);

    // 5) Stepped Precision Wire Stripper + Adjustable Axial Strip-Stop Collar
    const stUpperJaw = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(22, 7.5, 4.5)),
      mats.pin
    );
    stUpperJaw.position.set(10, 4, 0);
    const stLowerJaw = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(22, 7.5, 4.5)),
      mats.pin
    );
    stLowerJaw.position.set(10, -4, 0);
    const stopRod = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.9, 0.9, 18, 10)),
      mats.accent
    );
    stopRod.rotation.z = Math.PI * 0.5;
    stopRod.position.set(22, 0, 3.2);
    const stHandleA = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(52, 6, 5)),
      mats.housing
    );
    stHandleA.position.set(-28, 6, 0);
    const stHandleB = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(52, 6, 5)),
      mats.housing
    );
    stHandleB.position.set(-28, -6, 0);
    stripperGrp.add(stUpperJaw, stLowerJaw, stopRod, stHandleA, stHandleB);

    // 6) Red Deutsch Double-End Knurled Hex Driver (Split Sleeve + 90 deg Wedge Hook)
    const hexBody = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(handleDia * 0.55, handleDia * 0.55, handleLen, 6)),
      mats.accent
    );
    hexBody.rotation.z = Math.PI * 0.5;
    addEdges(hexBody);
    const frontCollet = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(handleDia * 0.38, handleDia * 0.52, 7.5, 16)),
      mats.jaw
    );
    frontCollet.rotation.z = Math.PI * 0.5;
    frontCollet.position.x = -handleLen * 0.5 - 3.6;
    const rearCollet = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(handleDia * 0.52, handleDia * 0.38, 7.5, 16)),
      mats.jaw
    );
    rearCollet.rotation.z = Math.PI * 0.5;
    rearCollet.position.x = handleLen * 0.5 + 3.6;

    const hookShaft = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(reach, 1.4, 2.2)),
      mats.pin
    );
    hookShaft.position.x = -handleLen * 0.5 - 7.0 - reach * 0.5;
    const hookTip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.8, 5.2, 2.2)),
      mats.pin
    );
    hookTip.position.set(-handleLen * 0.5 - 7.0 - reach, -2.0, 0);

    const splitSleeve = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.85, 1.85, reach, 18, 1, true, 0.35, Math.PI * 1.75)),
      mats.pin
    );
    splitSleeve.rotation.z = Math.PI * 0.5;
    splitSleeve.position.x = handleLen * 0.5 + 7.0 + reach * 0.5;
    deutschDriverGrp.add(hexBody, frontCollet, rearCollet, hookShaft, hookTip, splitSleeve);

    // 7) Blue Superseal 1.5/2.8 Driver (Twin-Lance Fork + Slotted Wire-Seal & Plug Pusher)
    const ssBody = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(handleDia * 0.52, handleDia * 0.52, handleLen * 0.92, 6)),
      mats.jaw
    );
    ssBody.rotation.z = Math.PI * 0.5;
    addEdges(ssBody);
    const forkBase = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(6, 1.4, 4.4)),
      mats.pin
    );
    forkBase.position.x = -handleLen * 0.46 - 3;
    for (const tz of [-1.4, 1.4]) {
      const tine = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(reach * 0.85, 0.9, 1.2)),
        mats.pin
      );
      tine.position.set(-handleLen * 0.46 - 6 - reach * 0.42, 0, tz);
      supersealDriverGrp.add(tine);
    }
    const pusherNose = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.6, 2.2, 13, 16, 1, false, 0.4, Math.PI * 1.75)),
      mats.accent
    );
    pusherNose.rotation.z = Math.PI * 0.5;
    pusherNose.position.x = handleLen * 0.46 + 6.5;
    supersealDriverGrp.add(ssBody, forkBase, pusherNose);

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: Math.max(155, crimperScale * 145),
      handle: {
        toolId: 'connector-pin-tool',
        apply: (s, e) => {
          // Stage 1 (s=0..0.35): Stripper & both Crimpers (4-indent + F-crimp) squeeze
          // Stage 2 (s=0.35..0.65): Deutsch driver slides in & lifts orange wedge lock
          // Stage 3 (s=0.65..1.0): Superseal/extraction driver engages & pin pulls out rear
          const pCrimp = Math.min(1, s / 0.35);
          const pWedge = s <= 0.35 ? 0 : Math.min(1, (s - 0.35) / 0.30);
          const pPull = s <= 0.65 ? 0 : (s - 0.65) / 0.35;

          const squeezeAng = 0.24 * (1 - pCrimp);
          iUpperHandle.rotation.z = -squeezeAng;
          iLowerHandle.rotation.z = squeezeAng;
          for (let k = 0; k < 4; k++) {
            const ang = (k * Math.PI) / 2;
            const rad = 7.4 - pCrimp * 2.1;
            indenters[k].position.set(Math.cos(ang) * rad, Math.sin(ang) * rad, 0);
          }
          indentCrimperGrp.position.set(-34 - e * 22, 18 + e * 24, 38 + e * 22);

          fUpperHandle.rotation.z = -squeezeAng;
          fLowerHandle.rotation.z = squeezeAng;
          fUpperJaw.position.y = 4.6 - pCrimp * 1.6;
          fLowerJaw.position.y = -4.6 + pCrimp * 1.6;
          fCrimperGrp.position.set(42 + e * 24, 18 + e * 24, 38 + e * 22);

          stripperGrp.position.set(46 + e * 24, -6 + e * 12, -34 - e * 22);
          stUpperJaw.position.y = 4.2 - pCrimp * 1.4;
          stLowerJaw.position.y = -4.2 + pCrimp * 1.4;

          deutschDriverGrp.position.set(
            connX + handleLen * 0.5 + 16 - pWedge * 10 + e * 14,
            connY + 13 + pWedge * 5 + e * 16,
            14 + e * 10
          );
          deutschDriverGrp.rotation.z = -0.18 + pWedge * 0.18;

          wedgeLockGrp.position.y = pWedge * 11 + e * 14;
          workGroup.position.y = -pPull * 18 - e * 10;

          supersealDriverGrp.position.set(
            connX + handleLen * 0.45 + 18 - pPull * 8 - e * 12,
            connY + 4 + e * 10,
            -22 - e * 16
          );
          blockGrp.position.y = -e * 12;
          connectorGrp.position.y = e * 6;
        },
      },
    };
  }

  // =========================================================================
  // 18E. CARDBOARD CAD TEMPLATE MAKER ("CAD" OCTAGON & SCISSORS)
  // =========================================================================
  if (toolId === 'cardboard-cad-template') {
    const flatMm = Number(m.flatMm ?? 200);
    const boardThick = Number(m.boardThick ?? 3.5);
    const scissorLen = Number(m.scissorLen ?? 95);

    const boardSize = Math.max(58, Math.min(96, flatMm * 0.36));
    const half = boardSize * 0.5;
    const leg = boardSize * (1 - (Math.SQRT2 - 1)) * 0.5;
    const boardT = Math.max(2.0, Math.min(5.5, boardThick * 1.1));
    const bladeScale = Math.max(0.75, Math.min(1.25, scissorLen / 95));

    const cardboardMat = mats.cardboard ?? mats.accent;
    const inkMat = mats.sharpieInk ?? mats.pin;
    const bladeSteelMat = mats.jaw;
    const handlePlasticMat = mats.scissorPlastic ?? mats.accent;

    const octagonGrp = new THREE.Group();
    const scissorsCarryGrp = new THREE.Group();
    const scissorsPitchGrp = new THREE.Group();
    const bladeAGrp = new THREE.Group();
    const bladeBGrp = new THREE.Group();
    root.add(octagonGrp, scissorsCarryGrp);
    scissorsCarryGrp.add(scissorsPitchGrp);
    scissorsPitchGrp.add(bladeAGrp, bladeBGrp);

    // 1) Central Regular Octagon Cardboard Core (Matte Kraft Brown)
    const octShape = new THREE.Shape();
    const octPts: Array<[number, number]> = [
      [-half + leg, -half],
      [half - leg, -half],
      [half, -half + leg],
      [half, half - leg],
      [half - leg, half],
      [-half + leg, half],
      [-half, half - leg],
      [-half, -half + leg],
    ];
    octShape.moveTo(octPts[0][0], octPts[0][1]);
    for (let i = 1; i < octPts.length; i++) {
      octShape.lineTo(octPts[i][0], octPts[i][1]);
    }
    octShape.closePath();

    const octGeo = trackGeo(
      new THREE.ExtrudeGeometry(octShape, { depth: boardT, bevelEnabled: false })
    );
    octGeo.rotateX(-Math.PI * 0.5);
    octGeo.translate(0, -boardT * 0.5, 0);
    const octMesh = new THREE.Mesh(octGeo, cardboardMat);
    addEdges(octMesh, 20);
    octagonGrp.add(octMesh);

    // Sharpie "(c) BOM" lettering across the top cardboard face
    const sharpieGrp = new THREE.Group();
    sharpieGrp.position.y = boardT * 0.5 + 0.25;
    sharpieGrp.rotation.y = 0.07;
    const inkW = 1.3;
    const inkH = 0.45;
    const addStroke = (x1: number, z1: number, x2: number, z2: number, w = inkW) => {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz) + w * 0.45;
      const seg = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(len, inkH, w)),
        inkMat
      );
      seg.position.set((x1 + x2) * 0.5, 0, (z1 + z2) * 0.5);
      seg.rotation.y = -Math.atan2(dz, dx);
      sharpieGrp.add(seg);
    };
    // "("
    addStroke(-17.0, -4.6, -19.2, -1.8, 1.05);
    addStroke(-19.2, -1.8, -19.2, 1.8, 1.05);
    addStroke(-19.2, 1.8, -17.0, 4.6, 1.05);
    // "c"
    addStroke(-12.2, -2.5, -14.8, -2.5, 1.05);
    addStroke(-14.8, -2.5, -15.3, 0, 1.05);
    addStroke(-15.3, 0, -14.8, 2.5, 1.05);
    addStroke(-14.8, 2.5, -12.2, 2.5, 1.05);
    // ")"
    addStroke(-11.0, -4.6, -8.8, -1.8, 1.05);
    addStroke(-8.8, -1.8, -8.8, 1.8, 1.05);
    addStroke(-8.8, 1.8, -11.0, 4.6, 1.05);
    // "B"
    addStroke(-3.5, -4.6, -3.5, 4.6);
    addStroke(-3.5, -4.6, 1.0, -4.6);
    addStroke(1.0, -4.6, 1.9, -2.3);
    addStroke(1.9, -2.3, 1.0, 0);
    addStroke(-3.5, 0, 1.0, 0);
    addStroke(1.0, 0, 2.2, 2.3);
    addStroke(2.2, 2.3, 1.0, 4.6);
    addStroke(-3.5, 4.6, 1.0, 4.6);
    // "O"
    const oRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(4.0, 0.75, 8, 20)),
      inkMat
    );
    oRing.rotation.x = Math.PI * 0.5;
    oRing.scale.set(0.85, 1.12, 0.45);
    oRing.position.set(8.2, 0, 0);
    sharpieGrp.add(oRing);
    // "M"
    addStroke(13.8, 4.6, 13.8, -4.6);
    addStroke(13.8, -4.6, 17.6, 1.4);
    addStroke(17.6, 1.4, 21.4, -4.6);
    addStroke(21.4, -4.6, 21.4, 4.6);
    octagonGrp.add(sharpieGrp);

    // 2) 4 Triangular Corner Offcuts (Same cardboard material + Sharpie cut lines)
    // Note: in Three.js Shape.rotateX(-PI/2), shape (x, y) maps to world (x, -y) in (X, Z)!
    const corners: Array<{
      grp: THREE.Group;
      verts: Array<[number, number]>; // in world (X, Z)
      cutStart: [number, number];
      cutEnd: [number, number];
      cutYaw: number;
      flyDir: [number, number];
    }> = [
      {
        // Corner 0: Front-Right (+X, +Z) — faces camera directly at s=0
        grp: new THREE.Group(),
        verts: [
          [half - leg, half],
          [half, half],
          [half, half - leg],
        ],
        cutStart: [half - leg, half],
        cutEnd: [half, half - leg],
        cutYaw: Math.PI * 0.25, // dir = (+0.707, -0.707)
        flyDir: [1, 1],
      },
      {
        // Corner 1: Back-Right (+X, -Z)
        grp: new THREE.Group(),
        verts: [
          [half, -half + leg],
          [half, -half],
          [half - leg, -half],
        ],
        cutStart: [half, -half + leg],
        cutEnd: [half - leg, -half],
        cutYaw: Math.PI * 0.75, // dir = (-0.707, -0.707)
        flyDir: [1, -1],
      },
      {
        // Corner 2: Back-Left (-X, -Z)
        grp: new THREE.Group(),
        verts: [
          [-half + leg, -half],
          [-half, -half],
          [-half, -half + leg],
        ],
        cutStart: [-half + leg, -half],
        cutEnd: [-half, -half + leg],
        cutYaw: -Math.PI * 0.75, // dir = (-0.707, +0.707)
        flyDir: [-1, -1],
      },
      {
        // Corner 3: Front-Left (-X, +Z)
        grp: new THREE.Group(),
        verts: [
          [-half, half - leg],
          [-half, half],
          [-half + leg, half],
        ],
        cutStart: [-half, half - leg],
        cutEnd: [-half + leg, half],
        cutYaw: -Math.PI * 0.25, // dir = (+0.707, +0.707)
        flyDir: [-1, 1],
      },
    ];

    for (const c of corners) {
      // Convert world (X, Z) back to Shape (X, -Z) before rotateX(-PI/2)
      const triShape = new THREE.Shape();
      triShape.moveTo(c.verts[0][0], -c.verts[0][1]);
      triShape.lineTo(c.verts[1][0], -c.verts[1][1]);
      triShape.lineTo(c.verts[2][0], -c.verts[2][1]);
      triShape.closePath();
      const triGeo = trackGeo(
        new THREE.ExtrudeGeometry(triShape, { depth: boardT, bevelEnabled: false })
      );
      triGeo.rotateX(-Math.PI * 0.5);
      triGeo.translate(0, -boardT * 0.5, 0);
      const triMesh = new THREE.Mesh(triGeo, cardboardMat);
      addEdges(triMesh, 20);
      c.grp.add(triMesh);

      // Sharpie cut line drawn right on the cardboard seam edge
      const seamLen = Math.hypot(
        c.cutEnd[0] - c.cutStart[0],
        c.cutEnd[1] - c.cutStart[1]
      );
      const sharpieCut = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(seamLen * 0.96, 0.35, 0.9)),
        inkMat
      );
      sharpieCut.position.set(
        (c.cutStart[0] + c.cutEnd[0]) * 0.5,
        boardT * 0.5 + 0.18,
        (c.cutStart[1] + c.cutEnd[1]) * 0.5
      );
      sharpieCut.rotation.y = c.cutYaw;
      octagonGrp.add(sharpieCut);

      workGroup.add(c.grp);
    }

    // 3) Articulated Workshop Scissors in Vertical Cutting Plane (XY, blades -> +X)
    const pivotScrew = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.9, 1.9, 3.8, 16)),
      mats.accent
    );
    pivotScrew.rotation.x = Math.PI * 0.5;
    scissorsPitchGrp.add(pivotScrew);

    const buildScissorHalf = (target: THREE.Group, isUpperBlade: boolean) => {
      const bLen = 28 * bladeScale;
      const hLen = 23 * bladeScale;
      const zOff = isUpperBlade ? 0.72 : -0.72;

      // Tapered stainless blade in XY plane pointing +X
      const bladeShape = new THREE.Shape();
      if (isUpperBlade) {
        // Upper cutting blade: cutting edge along y = 0, spine rises to y = +4.8 at pivot
        bladeShape.moveTo(-4.5, 0);
        bladeShape.lineTo(bLen, 0.15);
        bladeShape.lineTo(bLen + 2.2, 1.15);
        bladeShape.lineTo(-4.5, 4.8);
      } else {
        // Lower cutting blade: cutting edge along y = 0, spine below (y = -4.8)
        bladeShape.moveTo(-4.5, 0);
        bladeShape.lineTo(bLen, -0.15);
        bladeShape.lineTo(bLen + 2.2, -1.15);
        bladeShape.lineTo(-4.5, -4.8);
      }
      bladeShape.closePath();

      const bGeo = trackGeo(
        new THREE.ExtrudeGeometry(bladeShape, { depth: 1.2, bevelEnabled: false })
      );
      bGeo.translate(0, 0, isUpperBlade ? 0.12 : -1.32);
      const bMesh = new THREE.Mesh(bGeo, bladeSteelMat);
      addEdges(bMesh, 25);

      // True crossed-X scissor geometry:
      // Upper blade crosses through pivot to the LOWER finger loop (-Y),
      // Lower blade crosses through pivot to the UPPER thumb loop (+Y).
      const tang = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(hLen, 2.8, 2.2)),
        handlePlasticMat
      );
      const yShift = isUpperBlade ? -4.4 : 4.2;
      tang.position.set(-hLen * 0.5 - 2.5, yShift, zOff);
      tang.rotation.z = isUpperBlade ? 0.22 : -0.20;
      addEdges(tang);

      // Molded finger / thumb loop in the XY plane
      const loopRadius = isUpperBlade ? 7.2 : 5.8;
      const loop = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(loopRadius, 1.65, 12, 28)),
        handlePlasticMat
      );
      if (isUpperBlade) {
        loop.scale.set(1.30, 0.86, 1.0); // elongated lower finger loop
      }
      loop.position.set(
        -hLen - (isUpperBlade ? 9.5 : 7.5),
        isUpperBlade ? -9.4 : 8.4,
        zOff
      );
      target.add(bMesh, tang, loop);
    };

    buildScissorHalf(bladeAGrp, true);
    buildScissorHalf(bladeBGrp, false);

    // Natural tilted cutting posture (~25 deg downward pitch into cut, ~13 deg side cant)
    scissorsPitchGrp.rotation.z = -0.44;
    scissorsPitchGrp.rotation.x = 0.22;

    return {
      group: root,
      sheetMesh: workGroup,
      spanDist: Math.max(130, boardSize * 1.55),
      handle: {
        toolId: 'cardboard-cad-template',
        apply: (s, e) => {
          // Determine which of the 4 corners the scissors are currently snipping
          const seg = Math.min(3, Math.floor(s * 3.999));
          const localP = Math.max(0, Math.min(1, s * 4 - seg));
          const active = corners[seg];

          // Realistic vertical shearing: poised open at s=0 (cos=1), snipping cleanly along the corner
          const openCycle = Math.abs(Math.cos(localP * Math.PI * 1.5));
          bladeAGrp.rotation.z = 0.04 + 0.30 * openCycle;
          bladeBGrp.rotation.z = -0.02 - 0.05 * openCycle;

          // Position pivot just behind the active cut point along the 45-deg cut line
          // so the handles stay clearly outside the cardboard and above the bench
          const cutX =
            active.cutStart[0] + (active.cutEnd[0] - active.cutStart[0]) * localP;
          const cutZ =
            active.cutStart[1] + (active.cutEnd[1] - active.cutStart[1]) * localP;
          const dirX = Math.cos(active.cutYaw);
          const dirZ = -Math.sin(active.cutYaw);
          const pivotBack = 15;
          scissorsCarryGrp.position.set(
            cutX - dirX * pivotBack,
            boardT * 0.5 + 6.5 + e * 22,
            cutZ - dirZ * pivotBack
          );
          scissorsCarryGrp.rotation.y = active.cutYaw;

          // Corner offcuts drop and tilt away smoothly as the scissors pass through them
          for (let i = 0; i < corners.length; i++) {
            const c = corners[i];
            const cutDone =
              s === 0
                ? 0
                : i < seg
                  ? 1
                  : i === seg
                    ? Math.max(0, (localP - 0.35) / 0.65)
                    : 0;
            c.grp.position.set(
              c.flyDir[0] * (cutDone * 14 + e * 16),
              -cutDone * 13 - e * 6,
              c.flyDir[1] * (cutDone * 14 + e * 16)
            );
            c.grp.rotation.set(
              c.flyDir[1] * cutDone * 0.42,
              0,
              -c.flyDir[0] * cutDone * 0.42
            );
          }

          octagonGrp.position.y = e * 6;
        },
      },
    };
  }

  // =========================================================================
  // 19. COMMERCIAL-BLADE MECHANICAL POWER HACKSAW (UK & USA BLADE STANDARDS)
  // =========================================================================
  const nomPinMm = Number(m.nomPinMm ?? 350);
  const bladeWidthMm = Number(m.bladeWidthMm ?? 25.4);
  const maxStockDia = Number(m.maxStockDia ?? 135);
  const strokeLength = Number(m.strokeLength ?? 115);
  const isWormDrive = String(m.driveMethod ?? 'v-belt-crank') === 'worm-gear-crank';

  const sc = 0.145;
  const bladeL = Math.max(42, Math.min(72, nomPinMm * sc));
  const bladeH = Math.max(3.6, bladeWidthMm * sc * 1.1);
  const stockR = Math.max(5.5, Math.min(14.5, maxStockDia * 0.5 * sc));
  const crankR = Math.max(6.5, Math.min(12.5, strokeLength * 0.5 * sc));
  const bedL = bladeL + crankR * 2 + 44;
  const bedW = Math.max(32, stockR * 2 + 22);
  const baseY = -22;

  const bedGrp = new THREE.Group();
  const viseGrp = new THREE.Group();
  const driveGrp = new THREE.Group();
  const trunnionGrp = new THREE.Group();
  root.add(bedGrp, viseGrp, driveGrp);

  // Welded Channel/RHS Base Frame + Chip Pan + 4 Leveling Feet
  for (const sz of [-bedW * 0.42, bedW * 0.42]) {
    const bedRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bedL, 6.5, 5.5)), mats.housing);
    bedRail.position.set(0, baseY + 3.25, sz);
    addEdges(bedRail);
    bedGrp.add(bedRail);

    for (const fx of [-bedL * 0.44, bedL * 0.44]) {
      const foot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.8, 2.4, 16)), mats.lowerDie);
      foot.position.set(fx, baseY - 1.2, sz);
      bedGrp.add(foot);
    }
  }
  const chipPan = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bedL - 8, 2.2, bedW * 0.84)), mats.lowerDie);
  chipPan.position.set(0, baseY + 1.1, 0);
  addEdges(chipPan);
  const viseDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bedL * 0.52, 4.5, bedW * 0.88)), mats.housing);
  viseDeck.position.set(bedL * 0.18, baseY + 7.2, 0);
  addEdges(viseDeck);
  bedGrp.add(chipPan, viseDeck);

  // Swivel Mitre Vise (0-45 deg) + Bar Stock Workpiece
  const viseX = bedL * 0.18;
  const viseY = baseY + 9.5;
  const fixedJaw = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15, 13, 4.5)), mats.jaw);
  fixedJaw.position.set(viseX, viseY + 6.5, -stockR - 2.3);
  addEdges(fixedJaw);
  const movingJaw = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15, 13, 4.5)), mats.jaw);
  movingJaw.position.set(viseX, viseY + 6.5, stockR + 2.3);
  addEdges(movingJaw);
  const viseScrew = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.4, 1.4, 18, 14)), mats.pin);
  viseScrew.rotation.x = Math.PI * 0.5;
  viseScrew.position.set(viseX, viseY + 6.5, stockR + 11.5);
  const viseKnob = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.4, 3.4, 2.0, 18)), mats.accent);
  viseKnob.rotation.x = Math.PI * 0.5;
  viseKnob.position.set(viseX, viseY + 6.5, stockR + 20.5);
  viseGrp.add(fixedJaw, movingJaw, viseScrew, viseKnob);

  // Round Steel Bar Stock clamped in Vise (workGroup)
  const stockBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(stockR, stockR, bedW * 1.45, 28)), mats.tubeWork);
  stockBar.rotation.x = Math.PI * 0.5;
  stockBar.position.set(viseX - 1.5, viseY + stockR + 0.4, 0);
  addEdges(stockBar);
  workGroup.add(stockBar);

  // Rear Trunnion Hinge Stanchion + Hydraulic Dashpot Cylinder
  const trunnionX = -bedL * 0.28;
  const stockCenterY = viseY + stockR + 0.4;
  const trunnionY = stockCenterY;
  const stanchionH = Math.max(18, trunnionY - baseY + 6);
  for (const tz of [-7.5, 7.5]) {
    const stanchion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11, stanchionH, 3.2)), mats.housing);
    stanchion.position.set(trunnionX, baseY + stanchionH * 0.5 + 3, tz);
    addEdges(stanchion);
    bedGrp.add(stanchion);
  }
  const pivotShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.2, 2.2, 21, 18)), mats.pin);
  pivotShaft.rotation.x = Math.PI * 0.5;
  pivotShaft.position.set(trunnionX, trunnionY, 0);
  bedGrp.add(pivotShaft);

  // Hydraulic Feed Damper Dashpot under Trunnion
  const dashBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.0, 2.0, 12, 16)), mats.accent);
  dashBody.position.set(trunnionX + 12, baseY + 11, -9.5);
  dashBody.rotation.z = -0.25;
  const dashRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.9, 0.9, 10, 12)), mats.pin);
  dashRod.position.set(trunnionX + 13.5, baseY + 17.5, -9.5);
  dashRod.rotation.z = -0.25;
  bedGrp.add(dashBody, dashRod);

  // Rear Motor + 3-Step V-Belt Countershaft + Crank Bull-Wheel Drive
  const crankX = -bedL * 0.41;
  const crankY = trunnionY + 10;
  const driveStandH = Math.max(17, crankY - baseY + 4);
  const driveStand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16, driveStandH, 18)), mats.housing);
  driveStand.position.set(crankX, baseY + driveStandH * 0.5 + 3, -8);
  addEdges(driveStand);
  const motorBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(7.2, 7.2, 18, 22)), mats.lowerDie);
  motorBody.rotation.x = Math.PI * 0.5;
  motorBody.position.set(crankX - 4, baseY + 10.5, -18);
  addEdges(motorBody);
  const motorPulleyGrp = new THREE.Group();
  motorPulleyGrp.position.set(crankX - 4, baseY + 10.5, -6.5);
  const motorPulley = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.8, 4.4, 3.6, 12)), mats.pin);
  motorPulley.rotation.x = Math.PI * 0.5;
  addEdges(motorPulley);
  motorPulleyGrp.add(motorPulley);

  const counterPulleyGrp = new THREE.Group();
  counterPulleyGrp.position.set(crankX + 2, crankY, -12.5);
  const counterPulley = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(6.8, 6.8, 3.2, 16)), mats.pin);
  counterPulley.rotation.x = Math.PI * 0.5;
  addEdges(counterPulley);
  counterPulleyGrp.add(counterPulley);

  // Crank Hub Group spins cleanly in the X-Y plane around the Z axis
  const crankHubGrp = new THREE.Group();
  crankHubGrp.position.set(crankX, crankY, 6.5);
  const crankWheel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(crankR + 2.4, crankR + 2.4, 3.2, 24)),
    isWormDrive ? mats.accent : mats.jaw
  );
  crankWheel.rotation.x = Math.PI * 0.5;
  addEdges(crankWheel);
  // Crank pin protrudes along +Z from the face of crankWheel at radius crankR
  const crankPin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.4, 1.4, 4.2, 14)), mats.pin);
  crankPin.rotation.x = Math.PI * 0.5;
  crankPin.position.set(crankR, 0, 2.2);
  addEdges(crankPin);
  crankHubGrp.add(crankWheel, crankPin);
  driveGrp.add(driveStand, motorBody, motorPulleyGrp, counterPulleyGrp, crankHubGrp);

  // Pivoting Trunnion Arm + Twin Prismatic Guide Bars
  trunnionGrp.position.set(trunnionX, trunnionY, 0);
  root.add(trunnionGrp);

  const bowCenterX = viseX - trunnionX;
  const bowThroatH = Math.max(20, stockR * 2 + 10);
  const bowTopY = bowThroatH;
  const bladeLineY = 0;
  const guideLowY = bowTopY - 12.0;
  const guideHighY = bowTopY - 6.0;

  const yokeBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16, guideHighY + 7, 12.5)), mats.jaw);
  yokeBlock.position.set(3, guideHighY * 0.5, 0);
  addEdges(yokeBlock);
  trunnionGrp.add(yokeBlock);

  const guideLen = bladeL + crankR * 2 + 12;
  const guideStartX = -4;
  for (const gy of [guideLowY, guideHighY]) {
    const guideRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.45, 1.45, guideLen, 16)), mats.pin);
    guideRod.rotation.z = Math.PI * 0.5;
    guideRod.position.set(guideStartX + guideLen * 0.42, gy, 0);
    trunnionGrp.add(guideRod);
  }
  const frontGuideCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.5, 12, 7.5)), mats.housing);
  frontGuideCap.position.set(guideStartX + guideLen * 0.92, (guideLowY + guideHighY) * 0.5, 0);
  addEdges(frontGuideCap);
  trunnionGrp.add(frontGuideCap);

  // Reciprocating Saw Bow Carriage (slides along the twin prismatic guide rods)
  const bowSlideGrp = new THREE.Group();
  trunnionGrp.add(bowSlideGrp);

  // Linear Bearing Carriage Block
  const slideCarriage = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(20, 12.5, 8.5)), mats.accent);
  slideCarriage.position.set(bowCenterX - bladeL * 0.2, (guideLowY + guideHighY) * 0.5, 0);
  addEdges(slideCarriage);
  bowSlideGrp.add(slideCarriage);

  // Overarm U-Bow Spine + Front & Rear Drop Legs
  const bowSpine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bladeL + 16, 6.2, 5.2)), mats.housing);
  bowSpine.position.set(bowCenterX, bowTopY, 0);
  addEdges(bowSpine);
  const bowFrontLeg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.0, bowThroatH + 4, 5.0)), mats.housing);
  bowFrontLeg.position.set(bowCenterX + bladeL * 0.5 + 4, bowTopY - bowThroatH * 0.5, 0);
  addEdges(bowFrontLeg);
  const bowRearLeg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, bowThroatH + 4, 5.2)), mats.housing);
  bowRearLeg.position.set(bowCenterX - bladeL * 0.5 - 4, bowTopY - bowThroatH * 0.5, 0);
  addEdges(bowRearLeg);
  bowSlideGrp.add(bowSpine, bowFrontLeg, bowRearLeg);

  // Sliding Cast-Iron Feed Counterweight on Top of Bow
  const feedWeight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11, 6.5, 8.2)), mats.lowerDie);
  feedWeight.position.set(bowCenterX + 8, bowTopY + 5.6, 0);
  addEdges(feedWeight);
  bowSlideGrp.add(feedWeight);

  // UK/US Universal Blade Chucks + Tension Handwheel + Commercial Bimetal Blade
  const rearChuck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.5, 4.4, 3.6)), mats.pin);
  rearChuck.position.set(bowCenterX - bladeL * 0.5 - 0.5, bladeLineY, 0);
  const frontChuck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.5, 4.4, 3.6)), mats.pin);
  frontChuck.position.set(bowCenterX + bladeL * 0.5 + 0.5, bladeLineY, 0);
  const tensionWheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.2, 4.2, 2.0, 18)), mats.accent);
  tensionWheel.rotation.z = Math.PI * 0.5;
  tensionWheel.position.set(bowCenterX - bladeL * 0.5 - 9.2, bladeLineY, 0);
  bowSlideGrp.add(rearChuck, frontChuck, tensionWheel);

  const bladeGrp = new THREE.Group();
  bowSlideGrp.add(bladeGrp);
  const bladeBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bladeL + 2.5, bladeH, 0.7)), mats.accent);
  bladeBody.position.set(bowCenterX, bladeLineY, 0);
  addEdges(bladeBody);
  bladeGrp.add(bladeBody);
  // Visible saw tooth strip along lower edge of commercial blade
  const toothStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bladeL - 2, 0.9, 0.9)), mats.pin);
  toothStrip.position.set(bowCenterX, bladeLineY - bladeH * 0.5 - 0.35, 0);
  bladeGrp.add(toothStrip);

  // Connecting Rod linking Crank Pin to Rear Saw Bow Clevis (updated cleanly without allocs)
  const bowClevisLocalX = bowCenterX - bladeL * 0.5 - 4;
  const bowClevisLocalY = (guideLowY + guideHighY) * 0.5;
  const bowClevisPin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.2, 1.2, 9.8, 12)), mats.pin);
  bowClevisPin.rotation.x = Math.PI * 0.5;
  bowClevisPin.position.set(bowClevisLocalX, bowClevisLocalY, 4.8);
  bowSlideGrp.add(bowClevisPin);

  const conRodGeo = trackGeo(new THREE.BoxGeometry(1, 2.2, 2.0));
  const conRodMesh = new THREE.Mesh(conRodGeo, mats.pin);
  addEdges(conRodMesh);
  root.add(conRodMesh);

  const startAngle = Math.atan2(stockR + bladeH * 0.5 + 2.0, bowCenterX);
  const endAngle = Math.atan2(-(stockR - bladeH * 0.3), bowCenterX);

  return {
    group: root,
    sheetMesh: workGroup,
    spanDist: Math.max(165, bedL * 1.45),
    handle: {
      toolId: 'power-hacksaw',
      apply: (s, e) => {
        // 4 full reciprocating crank cycles across s = 0..1 while bow feeds down cleanly through the bar
        const phase = s * Math.PI * 2 * 4;
        crankHubGrp.rotation.z = phase;
        motorPulleyGrp.rotation.z = phase * 3.2;
        counterPulleyGrp.rotation.z = phase * 1.6;

        // Return-stroke lift pulse (lifts teeth slightly off kerf during return half of stroke)
        const liftCam = Math.max(0, -Math.sin(phase)) * 0.025;
        const cutFeedAngle = startAngle + (endAngle - startAngle) * s + liftCam;
        trunnionGrp.rotation.z = cutFeedAngle;

        const slideX = Math.cos(phase) * crankR;
        bowSlideGrp.position.x = slideX;

        // Compute world endpoints for connecting rod (crank pin -> reciprocating bow clevis)
        const pinWx = crankX + Math.cos(phase) * crankR;
        const pinWy = crankY + Math.sin(phase) * crankR;
        const cosA = Math.cos(cutFeedAngle);
        const sinA = Math.sin(cutFeedAngle);
        const lx = bowClevisLocalX + slideX;
        const ly = bowClevisLocalY;
        const clevisWx = trunnionX + lx * cosA - ly * sinA;
        const clevisWy = trunnionY + lx * sinA + ly * cosA;
        const dx = clevisWx - pinWx;
        const dy = clevisWy - pinWy;
        const rodLen = Math.max(2, Math.hypot(dx, dy));

        conRodMesh.position.set((pinWx + clevisWx) * 0.5, (pinWy + clevisWy) * 0.5, 8.7);
        conRodMesh.scale.x = rodLen;
        conRodMesh.rotation.z = Math.atan2(dy, dx);

        // Explode view offsets
        trunnionGrp.position.y = trunnionY + e * 11;
        driveGrp.position.x = -e * 13;
        viseGrp.position.z = e * 10;
        workGroup.position.z = e * 14;
        bladeGrp.position.y = -e * 8;
        feedWeight.position.y = bowTopY + 5.6 + e * 7;
        conRodMesh.visible = e < 0.35;
      },
    },
  };
}
