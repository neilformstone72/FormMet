import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { TrackballControls } from 'three/addons/controls/TrackballControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AlertTriangle,
  Camera,
  Eye,
  EyeOff,
  Grid,
  Layers,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  ToolMakingInput,
  ToolMakingResult,
  UnitSystem,
} from '../types/engineering';

interface Jaw3DViewportProps {
  input: ToolMakingInput;
  result: ToolMakingResult;
  unit: UnitSystem;
}

type CameraPreset = 'iso' | 'front' | 'side' | 'top' | 'bottom';

// Pre-allocated animation helpers (zero allocations inside RAF)
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _camTargetUp = new THREE.Vector3(0, 1, 0);

interface AnimatedCartridgeRefs {
  kind: 'shrink' | 'stretch' | 'joggle' | 'bead' | 'broach' | 'tslot';
  upperHousing: THREE.Group;
  lowerHousing: THREE.Group;
  upperLeftJaw?: THREE.Group;
  upperRightJaw?: THREE.Group;
  lowerLeftJaw?: THREE.Group;
  lowerRightJaw?: THREE.Group;
  broachBushing?: THREE.Group;
  broachShimGroup?: THREE.Group;
  tslotNutGroup?: THREE.Group;
  tslotStudGroup?: THREE.Group;
  tslotCamPivot?: THREE.Group;
  tslotMode?: string;
  springs: Array<{
    mesh: THREE.Mesh;
    kind: 'center' | 'outboard-left' | 'outboard-right' | 'vertical';
    baseLen: number;
    anchorX: number;
  }>;
  maxStrokeMm: number;
  maxSlideMm: number;
  baseYOffsetMm: number;
  upperRestY: number;
  lowerRestY: number;
}

function createHelixSpringGeometry(
  outerDiaMm: number,
  wireDiaMm: number,
  freeLenMm: number,
  coils = 7,
  axis: 'x' | 'y' = 'x'
): THREE.TubeGeometry {
  const radius = Math.max(1.2, (outerDiaMm - wireDiaMm) * 0.5);
  const pts: THREE.Vector3[] = [];
  const totalSamples = coils * 18;
  for (let i = 0; i <= totalSamples; i++) {
    const t = i / totalSamples;
    const angle = t * coils * Math.PI * 2;
    const along = (t - 0.5) * freeLenMm;
    const rA = Math.cos(angle) * radius;
    const rB = Math.sin(angle) * radius;
    pts.push(
      axis === 'x'
        ? new THREE.Vector3(along, rA, rB)
        : new THREE.Vector3(rA, along, rB)
    );
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, totalSamples, wireDiaMm * 0.5, 8, false);
}

function buildCartridgeAssembly(
  mode: 'shrink' | 'stretch',
  input: ToolMakingInput,
  result: ToolMakingResult,
  toMm: number,
  mats: {
    housing: THREE.MeshStandardMaterial;
    jaw: THREE.MeshStandardMaterial;
    urethane: THREE.MeshStandardMaterial;
    pin: THREE.MeshStandardMaterial;
    spring: THREE.MeshStandardMaterial;
    sheet: THREE.MeshStandardMaterial;
    edgeLine: THREE.LineBasicMaterial;
  },
  disposables: { geometries: THREE.BufferGeometry[] }
): { group: THREE.Group; anim: AnimatedCartridgeRefs; sheetMesh: THREE.Mesh } {
  const group = new THREE.Group();

  const W = Math.max(24, input.cartridgeWidth * toMm);
  const D = Math.max(12, input.cartridgeDepth * toMm);
  const H_house = Math.max(12, result.housingBlockHeight * toMm);
  const jawW = Math.max(8, result.jawHalfWidth * toMm);
  const jawH = Math.max(6, result.jawHalfHeight * toMm);
  const jawD = Math.max(8, result.jawHalfDepth * toMm);
  const gap = Math.max(0.4, input.partingGap * toMm);
  const sheetT = Math.max(0.6, input.targetSheetThickness * toMm);
  const pinDia = Math.max(4, input.drivePinDia * toMm);
  const springDia = Math.max(3, input.springPocketDia * toMm);
  const thetaRad = (Math.min(38, Math.max(18, input.wedgeRampAngleDeg)) * Math.PI) / 180;
  const strokeMm = Math.max(0.5, input.verticalStroke * toMm);
  const slideMm = Math.max(0.25, result.horizontalSlidePerStroke * toMm);

  const rampDrop = Math.min(jawH * 0.62, jawW * Math.tan(thetaRad) * 0.55);
  const shoulderW = Math.max(2.5, (W - (2 * jawW + gap)) * 0.5);
  const tangH = Math.max(6, H_house * 0.38);
  const tangW = Math.max(pinDia * 1.9, W * 0.44);

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.geometries.push(g);
    return g;
  };

  const makeHousingGroup = (isUpper: boolean) => {
    const hGroup = new THREE.Group();
    const shape = new THREE.Shape();
    const halfW = W * 0.5;
    const innerEdgeX = gap * 0.5;
    const outerJawX = innerEdgeX + jawW;

    if (mode === 'shrink') {
      const outerLipY = 0;
      const pocketInnerY = rampDrop + jawH * 0.45;
      const pocketOuterY = pocketInnerY - rampDrop;
      shape.moveTo(-halfW, outerLipY);
      shape.lineTo(-halfW, H_house - tangH);
      shape.lineTo(-tangW * 0.5, H_house - tangH);
      shape.lineTo(-tangW * 0.5, H_house);
      shape.lineTo(tangW * 0.5, H_house);
      shape.lineTo(tangW * 0.5, H_house - tangH);
      shape.lineTo(halfW, H_house - tangH);
      shape.lineTo(halfW, outerLipY);
      shape.lineTo(outerJawX + 0.5, outerLipY);
      shape.lineTo(outerJawX + 0.5, pocketOuterY);
      shape.lineTo(0, pocketInnerY);
      shape.lineTo(-(outerJawX + 0.5), pocketOuterY);
      shape.lineTo(-(outerJawX + 0.5), outerLipY);
      shape.closePath();
    } else {
      const outerLipY = 0;
      const centerRoofY = jawH * 0.35;
      const outerPocketY = centerRoofY + rampDrop;
      shape.moveTo(-halfW, outerLipY);
      shape.lineTo(-halfW, H_house - tangH);
      shape.lineTo(-tangW * 0.5, H_house - tangH);
      shape.lineTo(-tangW * 0.5, H_house);
      shape.lineTo(tangW * 0.5, H_house);
      shape.lineTo(tangW * 0.5, H_house - tangH);
      shape.lineTo(halfW, H_house - tangH);
      shape.lineTo(halfW, outerLipY);
      shape.lineTo(outerJawX + shoulderW * 0.35, outerLipY);
      shape.lineTo(outerJawX + shoulderW * 0.35, outerPocketY);
      shape.lineTo(0, centerRoofY);
      shape.lineTo(-(outerJawX + shoulderW * 0.35), outerPocketY);
      shape.lineTo(-(outerJawX + shoulderW * 0.35), outerLipY);
      shape.closePath();
    }

    const pinHole = new THREE.Path();
    const pinCenterY = H_house - tangH * 0.48;
    pinHole.absarc(0, pinCenterY, pinDia * 0.5, 0, Math.PI * 2, true);
    shape.holes.push(pinHole);

    const extGeo = trackGeo(
      new THREE.ExtrudeGeometry(shape, {
        depth: D,
        bevelEnabled: true,
        bevelThickness: 0.35,
        bevelSize: 0.25,
        bevelSegments: 2,
      })
    );
    extGeo.translate(0, 0, -D * 0.5);

    const mesh = new THREE.Mesh(extGeo, mats.housing);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const edges = new THREE.LineSegments(
      trackGeo(new THREE.EdgesGeometry(extGeo, 28)),
      mats.edgeLine
    );
    mesh.add(edges);

    const pinGeo = trackGeo(
      new THREE.CylinderGeometry(pinDia * 0.49, pinDia * 0.49, D + 10, 24)
    );
    pinGeo.rotateX(Math.PI * 0.5);
    const pinMesh = new THREE.Mesh(pinGeo, mats.pin);
    pinMesh.position.set(0, pinCenterY, 0);
    pinMesh.castShadow = true;

    hGroup.add(mesh, pinMesh);

    if (!isUpper) {
      hGroup.scale.y = -1;
    }
    return hGroup;
  };

  const makeJawBlock = (side: 'left' | 'right', isUpper: boolean) => {
    const jGroup = new THREE.Group();
    const shape = new THREE.Shape();

    const innerX = 0;
    const outerX = jawW;
    const faceY = 0;
    const serrationToothH =
      input.faceStyle === 'serrated-steel' ? Math.max(0.25, input.serrationDepth * toMm) : 0;
    const pitch = Math.max(0.8, input.serrationPitch * toMm);
    const toothCount =
      input.faceStyle === 'serrated-steel'
        ? Math.max(3, Math.floor((jawW - 1.2) / pitch))
        : 0;

    if (input.faceStyle === 'serrated-steel' && toothCount > 0) {
      shape.moveTo(innerX, faceY);
      const startX = 0.6;
      shape.lineTo(startX, faceY);
      const step = (jawW - 1.2) / toothCount;
      for (let i = 0; i < toothCount; i++) {
        const x0 = startX + i * step;
        const xPeak = mode === 'shrink' ? x0 + step * 0.35 : x0 + step * 0.65;
        const x1 = x0 + step;
        shape.lineTo(xPeak, faceY + serrationToothH);
        shape.lineTo(x1, faceY);
      }
      shape.lineTo(outerX, faceY);
    } else if (input.faceStyle === 'polyurethane-95a') {
      const rim = 1.4;
      const rec = 2.6;
      shape.moveTo(innerX, faceY);
      shape.lineTo(rim, faceY);
      shape.lineTo(rim, faceY + rec);
      shape.lineTo(outerX - rim, faceY + rec);
      shape.lineTo(outerX - rim, faceY);
      shape.lineTo(outerX, faceY);
    } else {
      shape.moveTo(innerX + 0.5, faceY);
      shape.lineTo(outerX - 0.5, faceY);
      shape.lineTo(outerX, faceY + 0.5);
    }

    if (mode === 'shrink') {
      shape.lineTo(outerX, jawH * 0.68);
      shape.lineTo(innerX, jawH * 0.68 + rampDrop);
    } else {
      shape.lineTo(outerX, jawH * 0.68 + rampDrop);
      shape.lineTo(innerX, jawH * 0.68);
    }
    shape.closePath();

    const jawGeo = trackGeo(
      new THREE.ExtrudeGeometry(shape, {
        depth: jawD,
        bevelEnabled: true,
        bevelThickness: 0.2,
        bevelSize: 0.15,
        bevelSegments: 1,
      })
    );
    jawGeo.translate(0, 0, -jawD * 0.5);

    const jawMesh = new THREE.Mesh(jawGeo, mats.jaw);
    jawMesh.castShadow = true;
    jawMesh.receiveShadow = true;

    const edges = new THREE.LineSegments(
      trackGeo(new THREE.EdgesGeometry(jawGeo, 30)),
      mats.edgeLine
    );
    jawMesh.add(edges);
    jGroup.add(jawMesh);

    if (input.faceStyle === 'polyurethane-95a') {
      const padW = Math.max(4, jawW - 2.9);
      const padH = 3.2;
      const padGeo = trackGeo(new THREE.BoxGeometry(padW, padH, jawD - 0.4));
      const padMesh = new THREE.Mesh(padGeo, mats.urethane);
      padMesh.position.set(jawW * 0.5, 2.6 - padH * 0.5 - 0.1, 0);
      padMesh.castShadow = true;
      jGroup.add(padMesh);
    }

    const retDia = Math.max(2.6, springDia * 0.42);
    const retGeo = trackGeo(
      new THREE.CylinderGeometry(retDia * 0.5, retDia * 0.5, jawD + 4.5, 16)
    );
    retGeo.rotateX(Math.PI * 0.5);
    const retPin = new THREE.Mesh(retGeo, mats.pin);
    retPin.position.set(jawW * 0.52, jawH * 0.42, 0);
    jGroup.add(retPin);

    if (side === 'left') jGroup.scale.x = -1;
    if (!isUpper) jGroup.scale.y = -1;
    return jGroup;
  };

  const upperHousing = makeHousingGroup(true);
  const lowerHousing = makeHousingGroup(false);

  const upperLeftJaw = makeJawBlock('left', true);
  const upperRightJaw = makeJawBlock('right', true);
  const lowerLeftJaw = makeJawBlock('left', false);
  const lowerRightJaw = makeJawBlock('right', false);

  const baseYOffsetMm = sheetT * 0.5 + 0.8;
  const halfGap = gap * 0.5;

  upperLeftJaw.position.set(-halfGap, baseYOffsetMm, 0);
  upperRightJaw.position.set(halfGap, baseYOffsetMm, 0);
  lowerLeftJaw.position.set(-halfGap, -baseYOffsetMm, 0);
  lowerRightJaw.position.set(halfGap, -baseYOffsetMm, 0);

  const housingRestY = baseYOffsetMm - jawH * 0.22;
  upperHousing.position.set(0, housingRestY, 0);
  lowerHousing.position.set(0, -housingRestY, 0);

  const springs: AnimatedCartridgeRefs['springs'] = [];
  const wireDia = Math.max(0.65, result.springWireDia * toMm);
  const springOD = Math.max(3.2, springDia * 0.85);

  if (mode === 'shrink') {
    const freeLen = Math.max(8, gap + jawW * 0.55);
    const sGeo = trackGeo(createHelixSpringGeometry(springOD, wireDia, freeLen, 6, 'x'));
    const upperSpring = new THREE.Mesh(sGeo, mats.spring);
    upperSpring.position.set(0, baseYOffsetMm + jawH * 0.42, 0);
    const lowerSpring = new THREE.Mesh(sGeo, mats.spring);
    lowerSpring.position.set(0, -(baseYOffsetMm + jawH * 0.42), 0);
    group.add(upperSpring, lowerSpring);
    springs.push(
      { mesh: upperSpring, kind: 'center', baseLen: freeLen, anchorX: 0 },
      { mesh: lowerSpring, kind: 'center', baseLen: freeLen, anchorX: 0 }
    );
  } else {
    const outerShoulderX = halfGap + jawW + shoulderW * 0.35;
    const freeLen = Math.max(5.5, shoulderW * 0.48 + 3.5);
    const sGeo = trackGeo(createHelixSpringGeometry(springOD * 0.85, wireDia, freeLen, 5, 'x'));
    const positions = [
      { y: baseYOffsetMm + jawH * 0.42, side: 'left' as const },
      { y: baseYOffsetMm + jawH * 0.42, side: 'right' as const },
      { y: -(baseYOffsetMm + jawH * 0.42), side: 'left' as const },
      { y: -(baseYOffsetMm + jawH * 0.42), side: 'right' as const },
    ];
    for (const p of positions) {
      const m = new THREE.Mesh(sGeo, mats.spring);
      const anchorX = p.side === 'left' ? -outerShoulderX : outerShoulderX;
      const cx =
        p.side === 'left' ? anchorX + freeLen * 0.5 : anchorX - freeLen * 0.5;
      m.position.set(cx, p.y, 0);
      group.add(m);
      springs.push({
        mesh: m,
        kind: p.side === 'left' ? 'outboard-left' : 'outboard-right',
        baseLen: freeLen,
        anchorX,
      });
    }
  }

  const sheetW = W * 1.45;
  const sheetD = D * 1.85;
  const sheetGeo = trackGeo(new THREE.BoxGeometry(sheetW, sheetT, sheetD));
  const sheetMesh = new THREE.Mesh(sheetGeo, mats.sheet);
  sheetMesh.position.set(0, 0, sheetD * 0.28);
  sheetMesh.receiveShadow = true;

  group.add(
    upperHousing,
    lowerHousing,
    upperLeftJaw,
    upperRightJaw,
    lowerLeftJaw,
    lowerRightJaw,
    sheetMesh
  );

  return {
    group,
    sheetMesh,
    anim: {
      kind: mode,
      upperHousing,
      lowerHousing,
      upperLeftJaw,
      upperRightJaw,
      lowerLeftJaw,
      lowerRightJaw,
      springs,
      maxStrokeMm: strokeMm,
      maxSlideMm: slideMm,
      baseYOffsetMm,
      upperRestY: housingRestY,
      lowerRestY: -housingRestY,
    },
  };
}

function buildJoggleDieAssembly(
  input: ToolMakingInput,
  result: ToolMakingResult,
  toMm: number,
  mats: {
    upperDie: THREE.MeshStandardMaterial;
    lowerDie: THREE.MeshStandardMaterial;
    pin: THREE.MeshStandardMaterial;
    spring: THREE.MeshStandardMaterial;
    sheet: THREE.MeshStandardMaterial;
    edgeLine: THREE.LineBasicMaterial;
  },
  disposables: { geometries: THREE.BufferGeometry[] }
): { group: THREE.Group; anim: AnimatedCartridgeRefs; sheetMesh: THREE.Mesh } {
  const group = new THREE.Group();
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.geometries.push(g);
    return g;
  };

  const W = Math.max(24, input.cartridgeWidth * toMm);
  const D = Math.max(12, input.cartridgeDepth * toMm);
  const H_die = Math.max(14, result.housingBlockHeight * toMm);
  const pinDia = Math.max(4, input.drivePinDia * toMm);
  const guideDia = Math.max(3.5, result.beadGuidePinDia * toMm);
  const sheetT = Math.max(0.6, input.targetSheetThickness * toMm);
  const stepD = Math.max(0.6, input.joggleOffsetDepth * toMm);
  const rampW = Math.max(2.0, input.joggleRampLength * toMm);
  const lapW = Math.max(6.0, Math.min(W - rampW - 6, input.joggleLapWidth * toMm));
  const tangH = Math.max(6, H_die * 0.36);
  const tangW = Math.max(pinDia * 1.9, W * 0.44);

  const halfW = W * 0.5;
  const stepTransitionX = halfW - lapW; // Right side is joggled lap shelf, left side is parent flange
  const gapClearX = Math.max(0.8, result.joggleHorizontalClearance * toMm);

  // Lower Anvil Die (Right shelf high, left side stepped down by stepD)
  const lowerGroup = new THREE.Group();
  const lowerShape = new THREE.Shape();
  lowerShape.moveTo(-halfW, 0);
  lowerShape.lineTo(-halfW, H_die - stepD);
  lowerShape.lineTo(stepTransitionX - rampW, H_die - stepD);
  lowerShape.lineTo(stepTransitionX, H_die);
  lowerShape.lineTo(halfW, H_die);
  lowerShape.lineTo(halfW, tangH);
  lowerShape.lineTo(tangW * 0.5, tangH);
  lowerShape.lineTo(tangW * 0.5, 0);
  lowerShape.lineTo(-tangW * 0.5, 0);
  lowerShape.lineTo(-tangW * 0.5, tangH);
  lowerShape.lineTo(-halfW, tangH);
  lowerShape.closePath();

  const lowerPinHole = new THREE.Path();
  lowerPinHole.absarc(0, tangH * 0.48, pinDia * 0.5, 0, Math.PI * 2, true);
  lowerShape.holes.push(lowerPinHole);

  const lowerGeo = trackGeo(
    new THREE.ExtrudeGeometry(lowerShape, {
      depth: D,
      bevelEnabled: true,
      bevelThickness: 0.35,
      bevelSize: 0.25,
      bevelSegments: 2,
    })
  );
  lowerGeo.translate(0, -H_die, -D * 0.5);
  const lowerMesh = new THREE.Mesh(lowerGeo, mats.lowerDie);
  lowerMesh.castShadow = true;
  lowerMesh.receiveShadow = true;
  lowerMesh.add(
    new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(lowerGeo, 28)), mats.edgeLine)
  );

  const pinGeo = trackGeo(new THREE.CylinderGeometry(pinDia * 0.49, pinDia * 0.49, D + 10, 24));
  pinGeo.rotateX(Math.PI * 0.5);
  const lowerPin = new THREE.Mesh(pinGeo, mats.pin);
  lowerPin.position.set(0, -H_die + tangH * 0.48, 0);

  // Rear alignment guide dowel anchored in lower die
  const guideX = -halfW + guideDia * 1.1;
  const guideZ = -D * 0.32;
  const guideGeo = trackGeo(
    new THREE.CylinderGeometry(guideDia * 0.48, guideDia * 0.48, H_die * 0.85, 16)
  );
  const guidePin = new THREE.Mesh(guideGeo, mats.pin);
  guidePin.position.set(guideX, 2.2, guideZ);
  lowerGroup.add(lowerMesh, lowerPin, guidePin);

  // Upper Punch Die (Left side protrudes down by stepD to press sheet into lower step)
  const upperGroup = new THREE.Group();
  const upperShape = new THREE.Shape();
  const upperStepX = stepTransitionX - gapClearX;
  upperShape.moveTo(-halfW, -stepD);
  upperShape.lineTo(upperStepX - rampW, -stepD);
  upperShape.lineTo(upperStepX, 0);
  upperShape.lineTo(halfW, 0);
  upperShape.lineTo(halfW, H_die - tangH);
  upperShape.lineTo(tangW * 0.5, H_die - tangH);
  upperShape.lineTo(tangW * 0.5, H_die);
  upperShape.lineTo(-tangW * 0.5, H_die);
  upperShape.lineTo(-tangW * 0.5, H_die - tangH);
  upperShape.lineTo(-halfW, H_die - tangH);
  upperShape.closePath();

  const upperPinHole = new THREE.Path();
  upperPinHole.absarc(0, H_die - tangH * 0.48, pinDia * 0.5, 0, Math.PI * 2, true);
  upperShape.holes.push(upperPinHole);

  const upperGeo = trackGeo(
    new THREE.ExtrudeGeometry(upperShape, {
      depth: D,
      bevelEnabled: true,
      bevelThickness: 0.35,
      bevelSize: 0.25,
      bevelSegments: 2,
    })
  );
  upperGeo.translate(0, 0, -D * 0.5);
  const upperMesh = new THREE.Mesh(upperGeo, mats.upperDie);
  upperMesh.castShadow = true;
  upperMesh.receiveShadow = true;
  upperMesh.add(
    new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(upperGeo, 28)), mats.edgeLine)
  );
  const upperPin = new THREE.Mesh(pinGeo, mats.pin);
  upperPin.position.set(0, H_die - tangH * 0.48, 0);
  upperGroup.add(upperMesh, upperPin);

  // Translucent Joggled Workpiece Strip showing flush offset step
  const sheetShape = new THREE.Shape();
  const sw = W * 1.45;
  const sd = D * 1.85;
  sheetShape.moveTo(-sw * 0.5, -stepD);
  sheetShape.lineTo(upperStepX - rampW * 0.5, -stepD);
  sheetShape.lineTo(stepTransitionX, 0);
  sheetShape.lineTo(sw * 0.5, 0);
  sheetShape.lineTo(sw * 0.5, sheetT);
  sheetShape.lineTo(stepTransitionX - gapClearX * 0.3, sheetT);
  sheetShape.lineTo(upperStepX - rampW * 0.5, sheetT - stepD);
  sheetShape.lineTo(-sw * 0.5, sheetT - stepD);
  sheetShape.closePath();

  const sheetGeo = trackGeo(
    new THREE.ExtrudeGeometry(sheetShape, { depth: sd, bevelEnabled: false })
  );
  sheetGeo.translate(0, 0, -sd * 0.22);
  const sheetMesh = new THREE.Mesh(sheetGeo, mats.sheet);

  const openGap = Math.max(3.5, stepD + 2.5);
  const upperRestY = sheetT + openGap;
  const lowerRestY = -openGap * 0.45;
  upperGroup.position.set(0, upperRestY, 0);
  lowerGroup.position.set(0, lowerRestY, 0);

  group.add(lowerGroup, upperGroup, sheetMesh);

  return {
    group,
    sheetMesh,
    anim: {
      kind: 'joggle',
      upperHousing: upperGroup,
      lowerHousing: lowerGroup,
      springs: [],
      maxStrokeMm: openGap + stepD * 0.5,
      maxSlideMm: 0,
      baseYOffsetMm: sheetT,
      upperRestY,
      lowerRestY,
    },
  };
}

function buildBeadDieAssembly(
  input: ToolMakingInput,
  result: ToolMakingResult,
  toMm: number,
  mats: {
    upperDie: THREE.MeshStandardMaterial;
    lowerDie: THREE.MeshStandardMaterial;
    pin: THREE.MeshStandardMaterial;
    spring: THREE.MeshStandardMaterial;
    sheet: THREE.MeshStandardMaterial;
    edgeLine: THREE.LineBasicMaterial;
  },
  disposables: { geometries: THREE.BufferGeometry[] }
): { group: THREE.Group; anim: AnimatedCartridgeRefs; sheetMesh: THREE.Mesh } {
  const group = new THREE.Group();
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.geometries.push(g);
    return g;
  };

  const W = Math.max(24, input.cartridgeWidth * toMm);
  const D = Math.max(12, input.cartridgeDepth * toMm);
  const H_die = Math.max(14, result.housingBlockHeight * toMm);
  const pinDia = Math.max(4, input.drivePinDia * toMm);
  const guideDia = Math.max(3.5, result.beadGuidePinDia * toMm);
  const sheetT = Math.max(0.6, input.targetSheetThickness * toMm);

  const beadW = Math.max(4, input.beadWidth * toMm);
  const beadD = Math.max(1, input.beadDepth * toMm);
  const femW = Math.max(beadW + 1.5, result.beadFemaleWidth * toMm);
  const femD = Math.max(beadD + 0.3, result.beadFemaleDepth * toMm);
  const tangH = Math.max(6, H_die * 0.36);
  const tangW = Math.max(pinDia * 1.9, W * 0.44);
  const halfW = W * 0.5;

  // Lower Female Channel Die
  const lowerGroup = new THREE.Group();
  const lowerShape = new THREE.Shape();
  lowerShape.moveTo(-halfW, 0);
  lowerShape.lineTo(-halfW, H_die);
  lowerShape.lineTo(-femW * 0.5, H_die);
  if (input.beadProfileType === 'round-rib') {
    const segs = 20;
    for (let i = 1; i < segs; i++) {
      const a = Math.PI - (i / segs) * Math.PI;
      lowerShape.lineTo(
        -Math.cos(a) * femW * 0.5,
        H_die - Math.sin(a) * femD
      );
    }
  } else {
    const botHalf = Math.max(1.2, femW * 0.5 - femD * 0.55);
    lowerShape.lineTo(-botHalf, H_die - femD);
    lowerShape.lineTo(botHalf, H_die - femD);
  }
  lowerShape.lineTo(femW * 0.5, H_die);
  lowerShape.lineTo(halfW, H_die);
  lowerShape.lineTo(halfW, tangH);
  lowerShape.lineTo(tangW * 0.5, tangH);
  lowerShape.lineTo(tangW * 0.5, 0);
  lowerShape.lineTo(-tangW * 0.5, 0);
  lowerShape.lineTo(-tangW * 0.5, tangH);
  lowerShape.lineTo(-halfW, tangH);
  lowerShape.closePath();

  const lowerPinHole = new THREE.Path();
  lowerPinHole.absarc(0, tangH * 0.48, pinDia * 0.5, 0, Math.PI * 2, true);
  lowerShape.holes.push(lowerPinHole);

  const lowerGeo = trackGeo(
    new THREE.ExtrudeGeometry(lowerShape, {
      depth: D,
      bevelEnabled: true,
      bevelThickness: 0.35,
      bevelSize: 0.25,
      bevelSegments: 2,
    })
  );
  lowerGeo.translate(0, -H_die, -D * 0.5);
  const lowerMesh = new THREE.Mesh(lowerGeo, mats.lowerDie);
  lowerMesh.castShadow = true;
  lowerMesh.receiveShadow = true;
  lowerMesh.add(
    new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(lowerGeo, 28)), mats.edgeLine)
  );

  const pinGeo = trackGeo(new THREE.CylinderGeometry(pinDia * 0.49, pinDia * 0.49, D + 10, 24));
  pinGeo.rotateX(Math.PI * 0.5);
  const lowerPin = new THREE.Mesh(pinGeo, mats.pin);
  lowerPin.position.set(0, -H_die + tangH * 0.48, 0);

  // Two outboard alignment pins + return springs
  const guideOffsetX = halfW - guideDia * 1.15;
  const guideZ = -D * 0.28;
  const guideGeo = trackGeo(
    new THREE.CylinderGeometry(guideDia * 0.46, guideDia * 0.46, H_die * 0.9, 16)
  );
  const gLeft = new THREE.Mesh(guideGeo, mats.pin);
  gLeft.position.set(-guideOffsetX, 2.5, guideZ);
  const gRight = new THREE.Mesh(guideGeo, mats.pin);
  gRight.position.set(guideOffsetX, 2.5, guideZ);
  lowerGroup.add(lowerMesh, lowerPin, gLeft, gRight);

  // Upper Male Punch Die
  const upperGroup = new THREE.Group();
  const upperShape = new THREE.Shape();
  upperShape.moveTo(-halfW, 0);
  upperShape.lineTo(-beadW * 0.5, 0);
  if (input.beadProfileType === 'round-rib') {
    const segs = 20;
    for (let i = 1; i < segs; i++) {
      const a = Math.PI - (i / segs) * Math.PI;
      upperShape.lineTo(-Math.cos(a) * beadW * 0.5, -Math.sin(a) * beadD);
    }
  } else {
    const topHalf = Math.max(1.0, beadW * 0.5 - beadD * 0.5);
    upperShape.lineTo(-topHalf, -beadD);
    upperShape.lineTo(topHalf, -beadD);
  }
  upperShape.lineTo(beadW * 0.5, 0);
  upperShape.lineTo(halfW, 0);
  upperShape.lineTo(halfW, H_die - tangH);
  upperShape.lineTo(tangW * 0.5, H_die - tangH);
  upperShape.lineTo(tangW * 0.5, H_die);
  upperShape.lineTo(-tangW * 0.5, H_die);
  upperShape.lineTo(-tangW * 0.5, H_die - tangH);
  upperShape.lineTo(-halfW, H_die - tangH);
  upperShape.closePath();

  const upperPinHole = new THREE.Path();
  upperPinHole.absarc(0, H_die - tangH * 0.48, pinDia * 0.5, 0, Math.PI * 2, true);
  upperShape.holes.push(upperPinHole);

  const upperGeo = trackGeo(
    new THREE.ExtrudeGeometry(upperShape, {
      depth: D,
      bevelEnabled: true,
      bevelThickness: 0.35,
      bevelSize: 0.25,
      bevelSegments: 2,
    })
  );
  upperGeo.translate(0, 0, -D * 0.5);
  const upperMesh = new THREE.Mesh(upperGeo, mats.upperDie);
  upperMesh.castShadow = true;
  upperMesh.receiveShadow = true;
  upperMesh.add(
    new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(upperGeo, 28)), mats.edgeLine)
  );
  const upperPin = new THREE.Mesh(pinGeo, mats.pin);
  upperPin.position.set(0, H_die - tangH * 0.48, 0);
  upperGroup.add(upperMesh, upperPin);

  // Vertical return springs over alignment guide pins
  const openGap = Math.max(4.5, beadD + 2.8);
  const springGeo = trackGeo(
    createHelixSpringGeometry(guideDia * 1.6, 0.9, openGap, 5, 'y')
  );
  const sLeft = new THREE.Mesh(springGeo, mats.spring);
  sLeft.position.set(-guideOffsetX, openGap * 0.5, guideZ);
  const sRight = new THREE.Mesh(springGeo, mats.spring);
  sRight.position.set(guideOffsetX, openGap * 0.5, guideZ);
  group.add(sLeft, sRight);

  // Translucent Formed Beaded Test Sheet
  const sw = W * 1.45;
  const sd = D * 1.85;
  const sheetShape = new THREE.Shape();
  sheetShape.moveTo(-sw * 0.5, 0);
  sheetShape.lineTo(-femW * 0.48, 0);
  const bSegs = 16;
  for (let i = 1; i < bSegs; i++) {
    const a = Math.PI - (i / bSegs) * Math.PI;
    sheetShape.lineTo(
      -Math.cos(a) * femW * 0.48,
      -Math.sin(a) * beadD * 0.92
    );
  }
  sheetShape.lineTo(femW * 0.48, 0);
  sheetShape.lineTo(sw * 0.5, 0);
  sheetShape.lineTo(sw * 0.5, sheetT);
  sheetShape.lineTo(beadW * 0.5, sheetT);
  for (let i = 1; i < bSegs; i++) {
    const a = (i / bSegs) * Math.PI;
    sheetShape.lineTo(
      -Math.cos(a) * beadW * 0.5,
      sheetT - Math.sin(a) * beadD * 0.92
    );
  }
  sheetShape.lineTo(-beadW * 0.5, sheetT);
  sheetShape.lineTo(-sw * 0.5, sheetT);
  sheetShape.closePath();

  const sheetGeo = trackGeo(
    new THREE.ExtrudeGeometry(sheetShape, { depth: sd, bevelEnabled: false })
  );
  sheetGeo.translate(0, 0, -sd * 0.22);
  const sheetMesh = new THREE.Mesh(sheetGeo, mats.sheet);

  const upperRestY = sheetT + openGap;
  const lowerRestY = -openGap * 0.35;
  upperGroup.position.set(0, upperRestY, 0);
  lowerGroup.position.set(0, lowerRestY, 0);

  group.add(lowerGroup, upperGroup, sheetMesh);

  return {
    group,
    sheetMesh,
    anim: {
      kind: 'bead',
      upperHousing: upperGroup,
      lowerHousing: lowerGroup,
      springs: [
        { mesh: sLeft, kind: 'vertical', baseLen: openGap, anchorX: -guideOffsetX },
        { mesh: sRight, kind: 'vertical', baseLen: openGap, anchorX: guideOffsetX },
      ],
      maxStrokeMm: openGap + beadD * 0.35,
      maxSlideMm: 0,
      baseYOffsetMm: sheetT,
      upperRestY,
      lowerRestY,
    },
  };
}

function buildBroachAssembly(
  input: ToolMakingInput,
  result: ToolMakingResult,
  toMm: number,
  mats: {
    hub: THREE.MeshStandardMaterial;
    broachSteel: THREE.MeshStandardMaterial;
    bushing: THREE.MeshStandardMaterial;
    shimBlue: THREE.MeshStandardMaterial;
    pin: THREE.MeshStandardMaterial;
    pressBed: THREE.MeshStandardMaterial;
    edgeLine: THREE.LineBasicMaterial;
  },
  disposables: { geometries: THREE.BufferGeometry[] }
): { group: THREE.Group; anim: AnimatedCartridgeRefs; sheetMesh: THREE.Mesh } {
  const group = new THREE.Group();
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.geometries.push(g);
    return g;
  };

  const bType = input.broachType ?? 'square-hole';
  const flatMm = Math.max(3.0, (input.broachFlatSize ?? 12.7) * toMm);
  const boreMm = Math.max(5.0, (input.broachBoreDia ?? 25.4) * toMm);
  const keyWmm = Math.max(2.0, (input.broachKeyWidth ?? 6.0) * toMm);
  const keyDmm = Math.max(0.8, (input.broachKeyDepth ?? 2.8) * toMm);
  const bossLenMm = Math.max(6.0, (input.broachBossLength ?? 25.0) * toMm);
  const hubOdMm = Math.max(
    bType === 'keyway' ? boreMm + keyDmm * 2 + 8 : flatMm * 1.45 + 6,
    (input.broachHubOD ?? 42.0) * toMm
  );
  const pilotMm = Math.max(
    3.0,
    (result.broachSummary?.recommendedPilotDia ?? flatMm * 1.032) * toMm
  );
  const shimThickMm = Math.max(0.25, (input.broachShimThickness ?? 1.0) * toMm);
  const pitchMm = Math.max(2.5, (input.broachToothPitch ?? 6.5) * toMm);

  // 1. Stationary Workpiece Hub (uses mats.hub so Ghost toggle exposes internal bore & teeth)
  const lowerGroup = new THREE.Group();
  const hubShape = new THREE.Shape();
  hubShape.absarc(0, 0, hubOdMm * 0.5, 0, Math.PI * 2, false);

  const holePath = new THREE.Path();
  if (bType === 'square-hole') {
    const hs = flatMm * 0.5;
    holePath.moveTo(-hs, -hs);
    holePath.lineTo(-hs, hs);
    holePath.lineTo(hs, hs);
    holePath.lineTo(hs, -hs);
    holePath.closePath();
  } else if (bType === 'hex-hole') {
    const cornerR = flatMm / Math.sqrt(3);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const x = Math.cos(a) * cornerR;
      const y = Math.sin(a) * cornerR;
      if (i === 0) holePath.moveTo(x, y);
      else holePath.lineTo(x, y);
    }
    holePath.closePath();
  } else {
    const r = boreMm * 0.5;
    const hw = Math.min(r - 0.2, keyWmm * 0.5);
    const startA = Math.asin(hw / r);
    const roofY = r + keyDmm;
    // Keyway oriented on +Y in 2D shape -> becomes -Z (rear) after -PI/2 X rotation
    holePath.moveTo(-hw, Math.sqrt(Math.max(0, r * r - hw * hw)));
    holePath.lineTo(-hw, roofY);
    holePath.lineTo(hw, roofY);
    holePath.lineTo(hw, Math.sqrt(Math.max(0, r * r - hw * hw)));
    holePath.absarc(0, 0, r, Math.PI * 0.5 - startA, Math.PI * 0.5 + startA, true);
    holePath.closePath();
  }
  hubShape.holes.push(holePath);

  const hubGeo = trackGeo(
    new THREE.ExtrudeGeometry(hubShape, {
      depth: bossLenMm,
      bevelEnabled: true,
      bevelThickness: 0.4,
      bevelSize: 0.3,
      bevelSegments: 2,
    })
  );
  hubGeo.rotateX(-Math.PI * 0.5);
  hubGeo.translate(0, -bossLenMm * 0.5, 0);

  const hubMesh = new THREE.Mesh(hubGeo, mats.hub);
  hubMesh.castShadow = true;
  hubMesh.receiveShadow = true;
  hubMesh.add(
    new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(hubGeo, 26)), mats.edgeLine)
  );
  lowerGroup.add(hubMesh);

  // Pilot Drill Indicator Ring on top entry face of hub
  const pilotRingGeo = trackGeo(
    new THREE.RingGeometry(Math.max(0.5, pilotMm * 0.5 - 0.4), pilotMm * 0.5 + 0.4, 48)
  );
  pilotRingGeo.rotateX(-Math.PI * 0.5);
  const pilotRingMesh = new THREE.Mesh(pilotRingGeo, mats.shimBlue);
  pilotRingMesh.position.set(0, bossLenMm * 0.5 + 0.48, 0);
  lowerGroup.add(pilotRingMesh);

  // 2. Bushing & Shim Pack (visible especially for keyway; stepped shim pack also shown for square/hex)
  const bushingGroup = new THREE.Group();
  const shimGroup = new THREE.Group();
  const shimCount = Math.max(
    1,
    Math.min(5, (result.broachSummary?.totalPasses ?? 3) - 1)
  );

  if (bType === 'keyway') {
    const r = boreMm * 0.5;
    const hw = Math.min(r - 0.4, keyWmm * 0.5);
    const flangeR = Math.min(hubOdMm * 0.46, r + 6);
    const bushTopH = 4.5;

    // Slotted Guide Bushing sleeve
    const bushShape = new THREE.Shape();
    const slotStartA = Math.asin(Math.min(0.95, hw / r));
    bushShape.absarc(
      0,
      0,
      r * 0.985,
      Math.PI * 0.5 + slotStartA,
      Math.PI * 2.5 - slotStartA,
      false
    );
    const innerSlotR = Math.max(1.5, r * 0.35);
    bushShape.lineTo(hw, -innerSlotR);
    bushShape.lineTo(-hw, -innerSlotR);
    bushShape.closePath();

    const bushGeo = trackGeo(
      new THREE.ExtrudeGeometry(bushShape, { depth: bossLenMm + bushTopH, bevelEnabled: false })
    );
    bushGeo.rotateX(-Math.PI * 0.5);
    bushGeo.translate(0, -bossLenMm * 0.5, 0);
    const bushMesh = new THREE.Mesh(bushGeo, mats.bushing);
    bushMesh.add(
      new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(bushGeo, 28)), mats.edgeLine)
    );

    // Upper Retaining Collar Shoulder
    const collarShape = new THREE.Shape();
    collarShape.absarc(0, 0, flangeR, 0, Math.PI * 2, false);
    const collarHole = new THREE.Path();
    collarHole.moveTo(-hw, r + keyDmm + 0.5);
    collarHole.lineTo(hw, r + keyDmm + 0.5);
    collarHole.lineTo(hw, -innerSlotR);
    collarHole.lineTo(-hw, -innerSlotR);
    collarHole.closePath();
    collarShape.holes.push(collarHole);
    const collarGeo = trackGeo(
      new THREE.ExtrudeGeometry(collarShape, { depth: bushTopH, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.25, bevelSegments: 1 })
    );
    collarGeo.rotateX(-Math.PI * 0.5);
    collarGeo.translate(0, bossLenMm * 0.5, 0);
    const collarMesh = new THREE.Mesh(collarGeo, mats.bushing);
    bushingGroup.add(bushMesh, collarMesh);

    // Stacked Blue Spring Steel Shims behind broach spine inside slot
    const shimH = bossLenMm + 10;
    for (let i = 0; i < shimCount; i++) {
      const sGeo = trackGeo(new THREE.BoxGeometry(keyWmm * 0.92, shimH, shimThickMm * 0.92));
      const sMesh = new THREE.Mesh(sGeo, mats.shimBlue);
      sMesh.position.set(0, 2, -innerSlotR + 1.5 + i * shimThickMm);
      sMesh.add(
        new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(sGeo, 25)), mats.edgeLine)
      );
      shimGroup.add(sMesh);
    }
  } else {
    // Ground Shim Pack stacked alongside hub for stepped pass depth reference
    const shimW = Math.max(8, flatMm * 0.7);
    const shimL = Math.max(18, bossLenMm * 0.85);
    for (let i = 0; i < shimCount; i++) {
      const sGeo = trackGeo(new THREE.BoxGeometry(shimW, shimThickMm, shimL));
      const sMesh = new THREE.Mesh(sGeo, mats.shimBlue);
      sMesh.position.set(
        hubOdMm * 0.5 + shimW * 0.65 + 4,
        -bossLenMm * 0.5 + shimThickMm * 0.5 + i * (shimThickMm + 0.25),
        0
      );
      sMesh.add(
        new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(sGeo, 25)), mats.edgeLine)
      );
      shimGroup.add(sMesh);
    }
  }
  group.add(bushingGroup, shimGroup);

  // 3. Moving Multi-Tooth HSS Push Broach Bar
  const broachGroup = new THREE.Group();
  const barLength = Math.max(bossLenMm * 2.1, 68);
  const pilotNoseLen = Math.max(10, bossLenMm * 0.52);

  if (bType === 'keyway') {
    const r = boreMm * 0.5;
    const spineStartZ = -(r * 0.35) + shimCount * shimThickMm;
    const toothTotalH = r + keyDmm - spineStartZ;
    const teethCount = Math.max(6, Math.min(14, Math.floor((barLength - pilotNoseLen) / pitchMm)));
    const toothSpan = teethCount * pitchMm;

    // Keyway Broach side silhouette in X-Y (X = spine-to-tooth height, Y = vertical bar axis)
    const bShape = new THREE.Shape();
    bShape.moveTo(0, 0);
    bShape.lineTo(Math.max(2, toothTotalH * 0.45), 0);
    bShape.lineTo(Math.max(2, toothTotalH * 0.45), pilotNoseLen);
    for (let i = 0; i < teethCount; i++) {
      const tFrac = (i + 1) / teethCount;
      const toothTipX = toothTotalH * (0.5 + 0.5 * Math.min(1, tFrac * 1.15));
      const yBase = pilotNoseLen + i * pitchMm;
      const yCrest = yBase + pitchMm * 0.35;
      const yGullet = yBase + pitchMm * 0.92;
      bShape.lineTo(toothTipX, yCrest);
      bShape.lineTo(toothTipX - 1.3, yGullet);
    }
    bShape.lineTo(toothTotalH * 0.85, pilotNoseLen + toothSpan + 8);
    bShape.lineTo(0, pilotNoseLen + toothSpan + 8);
    bShape.closePath();

    const bGeo = trackGeo(
      new THREE.ExtrudeGeometry(bShape, { depth: keyWmm * 0.96, bevelEnabled: false })
    );
    bGeo.translate(0, 0, -keyWmm * 0.48);
    bGeo.rotateY(Math.PI * 0.5); // +X becomes -Z (cutting teeth face rear keyway roof)
    const bMesh = new THREE.Mesh(bGeo, mats.broachSteel);
    bMesh.position.set(0, 0, -spineStartZ);
    bMesh.castShadow = true;
    bMesh.add(
      new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(bGeo, 25)), mats.edgeLine)
    );
    broachGroup.add(bMesh);
  } else {
    // Square or Hex Multi-Tooth Progressive Push Broach
    const pilotGeo = trackGeo(
      new THREE.CylinderGeometry(pilotMm * 0.48, pilotMm * 0.45, pilotNoseLen, 24)
    );
    const pilotMesh = new THREE.Mesh(pilotGeo, mats.broachSteel);
    pilotMesh.position.set(0, pilotNoseLen * 0.5, 0);
    broachGroup.add(pilotMesh);

    const teethCount = Math.max(7, Math.min(14, Math.floor((barLength - pilotNoseLen) / pitchMm)));
    const diagMm = bType === 'hex-hole' ? flatMm * (2 / Math.sqrt(3)) : flatMm * Math.SQRT2;
    const sides = bType === 'hex-hole' ? 6 : 4;

    for (let i = 0; i < teethCount; i++) {
      const frac = Math.min(1, (i + 1) / Math.max(1, teethCount - 2));
      const curDiag = pilotMm + (diagMm - pilotMm) * frac;
      const curFlat = pilotMm + (flatMm - pilotMm) * frac;
      const toothH = pitchMm * 0.62;
      const yPos = pilotNoseLen + i * pitchMm;

      const tShape = new THREE.Shape();
      if (bType === 'square-hole') {
        const hs = curFlat * 0.5;
        const cornerR = curDiag * 0.5;
        const cap = Math.min(hs, Math.sqrt(Math.max(0, cornerR * cornerR - hs * hs)));
        // Intersect square of half-side hs with circle of radius cornerR (chamfered octagonal transition!)
        tShape.moveTo(-hs, -cap);
        tShape.lineTo(-hs, cap);
        tShape.lineTo(-cap, hs);
        tShape.lineTo(cap, hs);
        tShape.lineTo(hs, cap);
        tShape.lineTo(hs, -cap);
        tShape.lineTo(cap, -hs);
        tShape.lineTo(-cap, -hs);
        tShape.closePath();
      } else {
        const r = curDiag * 0.5;
        for (let s = 0; s < sides; s++) {
          const a = (s * Math.PI * 2) / sides;
          const x = Math.cos(a) * r;
          const y = Math.sin(a) * r;
          if (s === 0) tShape.moveTo(x, y);
          else tShape.lineTo(x, y);
        }
        tShape.closePath();
      }

      const tGeo = trackGeo(
        new THREE.ExtrudeGeometry(tShape, { depth: toothH, bevelEnabled: false })
      );
      tGeo.rotateX(-Math.PI * 0.5);
      const tMesh = new THREE.Mesh(tGeo, mats.broachSteel);
      tMesh.position.set(0, yPos, 0);
      tMesh.castShadow = true;
      tMesh.add(
        new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(tGeo, 30)), mats.edgeLine)
      );
      broachGroup.add(tMesh);

      // Connecting core shank between teeth
      const shankGeo = trackGeo(
        new THREE.CylinderGeometry(flatMm * 0.38, flatMm * 0.38, pitchMm, 16)
      );
      const shankMesh = new THREE.Mesh(shankGeo, mats.pin);
      shankMesh.position.set(0, yPos + pitchMm * 0.5, 0);
      broachGroup.add(shankMesh);
    }

    // Top Arbor Press Push Head
    const headY = pilotNoseLen + teethCount * pitchMm;
    const headGeo = trackGeo(
      new THREE.CylinderGeometry(flatMm * 0.48, flatMm * 0.44, 8, 20)
    );
    const headMesh = new THREE.Mesh(headGeo, mats.pin);
    headMesh.position.set(0, headY + 4, 0);
    broachGroup.add(headMesh);
  }

  // 4. Translucent Arbor Press Parallel Bed Plate (controlled by Sheet / Bed toggle)
  const bedShape = new THREE.Shape();
  const bedW = hubOdMm * 1.9;
  const bedD = hubOdMm * 1.5;
  bedShape.moveTo(-bedW * 0.5, -bedD * 0.5);
  bedShape.lineTo(bedW * 0.5, -bedD * 0.5);
  bedShape.lineTo(bedW * 0.5, bedD * 0.5);
  bedShape.lineTo(-bedW * 0.5, bedD * 0.5);
  bedShape.closePath();
  const bedHole = new THREE.Path();
  const clearR = Math.min(
    hubOdMm * 0.44,
    (bType === 'keyway' ? boreMm + keyDmm * 2 : flatMm * Math.SQRT2) * 0.58
  );
  bedHole.absarc(0, 0, Math.max(4, clearR), 0, Math.PI * 2, true);
  bedShape.holes.push(bedHole);

  const bedGeo = trackGeo(
    new THREE.ExtrudeGeometry(bedShape, { depth: 6, bevelEnabled: false })
  );
  bedGeo.rotateX(-Math.PI * 0.5);
  bedGeo.translate(0, -bossLenMm * 0.5 - 6.2, 0);
  const sheetMesh = new THREE.Mesh(bedGeo, mats.pressBed);
  sheetMesh.receiveShadow = true;

  const upperRestY = bossLenMm * 0.5 - pilotNoseLen * 0.35;
  const broachStrokeMm = barLength + bossLenMm * 0.4;
  broachGroup.position.set(0, upperRestY, 0);

  group.add(lowerGroup, broachGroup, sheetMesh);

  return {
    group,
    sheetMesh,
    anim: {
      kind: 'broach',
      upperHousing: broachGroup,
      lowerHousing: lowerGroup,
      broachBushing: bushingGroup,
      broachShimGroup: shimGroup,
      springs: [],
      maxStrokeMm: broachStrokeMm,
      maxSlideMm: 0,
      baseYOffsetMm: bossLenMm,
      upperRestY,
      lowerRestY: 0,
    },
  };
}

function buildTSlotClampAssembly(
  input: ToolMakingInput,
  result: ToolMakingResult,
  toMm: number,
  mats: {
    table: THREE.MeshStandardMaterial;
    jawSteel: THREE.MeshStandardMaterial;
    tnutSteel: THREE.MeshStandardMaterial;
    brass: THREE.MeshStandardMaterial;
    pin: THREE.MeshStandardMaterial;
    workpiece: THREE.MeshStandardMaterial;
    edgeLine: THREE.LineBasicMaterial;
  },
  disposables: { geometries: THREE.BufferGeometry[] }
): { group: THREE.Group; anim: AnimatedCartridgeRefs; sheetMesh: THREE.Mesh } {
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.geometries.push(g);
    return g;
  };
  const addEdges = (mesh: THREE.Mesh, threshold = 26) => {
    const eGeo = trackGeo(new THREE.EdgesGeometry(mesh.geometry, threshold));
    mesh.add(new THREE.LineSegments(eGeo, mats.edgeLine));
  };

  const ts = result.tslotSummary;
  const clampStyle = input.tslotClampStyle ?? 'swivel-toe-dog';
  const workShape = input.tslotWorkpieceShape ?? 'tapered-wedge-casting';

  const slotAMm = (ts?.slotThroatA ?? 14) * toMm;
  const slotBMm = (ts?.slotUndercutWidthB ?? 23) * toMm;
  const slotCMm = (ts?.slotLandHeightC ?? 9) * toMm;
  const slotHMm = (ts?.slotTotalDepthH ?? 23) * toMm;
  const studDiaMm = Math.max(6, (input.tslotStudDia ?? 12) * toMm);
  const tnutNeckW = (ts?.tnutNeckWidth ?? slotAMm - 0.35) * toMm;
  const tnutWingW = (ts?.tnutWingWidth ?? slotBMm - 0.8) * toMm;
  const tnutWingH = (ts?.tnutWingHeight ?? Math.max(3, slotHMm - slotCMm - 0.9)) * toMm;
  const tnutTotalH = (ts?.tnutTotalHeight ?? slotHMm - 1.0) * toMm;
  const tnutLenMm = (ts?.tnutLength ?? 25) * toMm;

  const bodyLenMm = Math.max(55, (input.tslotBodyLength ?? 82) * toMm);
  const bodyWidMm = Math.max(20, (input.tslotBodyWidth ?? 28) * toMm);
  const bodyThickMm = Math.max(18, Math.round(studDiaMm * 1.75));
  const workH = Math.max(14, (input.tslotWorkpieceHeight ?? 24) * toMm);

  const group = new THREE.Group();
  const tableGroup = new THREE.Group(); // lowerHousing (Ghost makes table translucent!)
  const clampGroup = new THREE.Group(); // upperHousing
  const tnutGroup = new THREE.Group();
  const studGroup = new THREE.Group();
  const jawGroup = new THREE.Group(); // primary moving toe / cam / V-nose
  const secJawGroup = new THREE.Group(); // secondary V-pad / split jaw
  const camPivotGroup = new THREE.Group();

  // 1. Cast-Iron Mill Table Bed with real extruded T-Slot cross-section along X!
  const tableLenX = 165;
  const tableWidthZ = Math.max(88, bodyWidMm * 2.8);
  const tableThickY = slotHMm + 14;
  const halfZ = tableWidthZ * 0.5;
  const halfA = slotAMm * 0.5;
  const halfB = slotBMm * 0.5;
  const deckY = 0; // y = 0 is machine table deck surface!

  // Profile in Z-Y plane, extruded along X
  const tblShape = new THREE.Shape();
  tblShape.moveTo(-halfZ, -tableThickY);
  tblShape.lineTo(halfZ, -tableThickY);
  tblShape.lineTo(halfZ, deckY);
  tblShape.lineTo(halfA, deckY);
  tblShape.lineTo(halfA, deckY - slotCMm);
  tblShape.lineTo(halfB, deckY - slotCMm);
  tblShape.lineTo(halfB, deckY - slotHMm);
  tblShape.lineTo(-halfB, deckY - slotHMm);
  tblShape.lineTo(-halfB, deckY - slotCMm);
  tblShape.lineTo(-halfA, deckY - slotCMm);
  tblShape.lineTo(-halfA, deckY);
  tblShape.lineTo(-halfZ, deckY);
  tblShape.closePath();

  const tblGeo = trackGeo(
    new THREE.ExtrudeGeometry(tblShape, { depth: tableLenX, bevelEnabled: false })
  );
  tblGeo.rotateY(Math.PI * 0.5);
  tblGeo.translate(-tableLenX * 0.5, 0, 0);
  const tblMesh = new THREE.Mesh(tblGeo, mats.table);
  tblMesh.receiveShadow = true;
  addEdges(tblMesh, 25);
  tableGroup.add(tblMesh);

  // T-Nut Builder helper (extruded inverted-T cross-section)
  const makeTNutMesh = () => {
    const ns = new THREE.Shape();
    const ha = tnutNeckW * 0.5;
    const hb = tnutWingW * 0.5;
    const botY = -slotHMm + 0.5; // 0.5mm off bottom of slot!
    const wingTopY = botY + tnutWingH;
    const neckTopY = botY + tnutTotalH;
    ns.moveTo(-hb, botY);
    ns.lineTo(hb, botY);
    ns.lineTo(hb, wingTopY);
    ns.lineTo(ha, wingTopY);
    ns.lineTo(ha, neckTopY);
    ns.lineTo(-ha, neckTopY);
    ns.lineTo(-ha, wingTopY);
    ns.lineTo(-hb, wingTopY);
    ns.closePath();

    const nGeo = trackGeo(
      new THREE.ExtrudeGeometry(ns, { depth: tnutLenMm, bevelEnabled: false })
    );
    nGeo.rotateY(Math.PI * 0.5);
    nGeo.translate(-tnutLenMm * 0.5, 0, 0);
    const m = new THREE.Mesh(nGeo, mats.tnutSteel);
    m.castShadow = true;
    addEdges(m, 25);
    return m;
  };

  // Place primary T-nut under clamp stud
  const studX = clampStyle === 'eccentric-cam-edge' ? -30 : -34;
  const mainTNut = makeTNutMesh();
  mainTNut.position.set(studX, 0, 0);
  tnutGroup.add(mainTNut);

  // Opposing Fixed T-Slot Stop Dog on right (+X)
  const stopX = 46;
  const stopTNut = makeTNutMesh();
  stopTNut.position.set(stopX, 0, 0);
  tableGroup.add(stopTNut);

  const stopBlockGeo = trackGeo(new THREE.BoxGeometry(24, Math.max(14, workH * 0.72), bodyWidMm));
  const stopBlockMesh = new THREE.Mesh(stopBlockGeo, mats.tnutSteel);
  stopBlockMesh.position.set(stopX, Math.max(7, workH * 0.36), 0);
  stopBlockMesh.castShadow = true;
  addEdges(stopBlockMesh);
  tableGroup.add(stopBlockMesh);

  const stopBoltGeo = trackGeo(new THREE.CylinderGeometry(studDiaMm * 0.72, studDiaMm * 0.72, 10, 6));
  const stopBolt = new THREE.Mesh(stopBoltGeo, mats.pin);
  stopBolt.position.set(stopX, Math.max(14, workH * 0.72) + 5, 0);
  tableGroup.add(stopBolt);

  // 2. Awkward Workpiece resting near X = +12 (controlled by Workpiece toggle)
  const workCenterX = 14;
  let wpGeo: THREE.BufferGeometry;
  if (workShape === 'round-tube-bar') {
    const r = Math.max(10, workH * 0.5);
    wpGeo = trackGeo(new THREE.CylinderGeometry(r, r, bodyWidMm * 1.9, 32));
    wpGeo.rotateX(Math.PI * 0.5);
    wpGeo.translate(workCenterX, r, 0);
  } else if (workShape === 'irregular-bracket-flange') {
    const bs = new THREE.Shape();
    bs.moveTo(-18, 0);
    bs.lineTo(18, 0);
    bs.lineTo(18, workH);
    bs.lineTo(6, workH);
    bs.lineTo(4, workH * 0.42);
    bs.lineTo(-16, workH * 0.55);
    bs.closePath();
    wpGeo = trackGeo(new THREE.ExtrudeGeometry(bs, { depth: bodyWidMm * 1.6, bevelEnabled: false }));
    wpGeo.translate(workCenterX, 0, -bodyWidMm * 0.8);
  } else if (workShape === 'stepped-plate') {
    const ps = new THREE.Shape();
    ps.moveTo(-20, 0);
    ps.lineTo(20, 0);
    ps.lineTo(20, workH * 0.45);
    ps.lineTo(8, workH * 0.45);
    ps.lineTo(8, workH * 0.92);
    ps.lineTo(-12, workH * 0.92);
    ps.lineTo(-12, workH * 0.48);
    ps.lineTo(-20, workH * 0.48);
    ps.closePath();
    wpGeo = trackGeo(new THREE.ExtrudeGeometry(ps, { depth: bodyWidMm * 1.6, bevelEnabled: false }));
    wpGeo.translate(workCenterX, 0, -bodyWidMm * 0.8);
  } else {
    // tapered-wedge-casting (trapezoid draft-angled casting)
    const ws = new THREE.Shape();
    ws.moveTo(-18, 0);
    ws.lineTo(19, 0);
    ws.lineTo(14, workH);
    ws.lineTo(-13, workH * 0.86);
    ws.closePath();
    wpGeo = trackGeo(new THREE.ExtrudeGeometry(ws, { depth: bodyWidMm * 1.65, bevelEnabled: false }));
    wpGeo.translate(workCenterX, 0, -bodyWidMm * 0.825);
  }
  const sheetMesh = new THREE.Mesh(wpGeo, mats.workpiece);
  sheetMesh.castShadow = true;
  addEdges(sheetMesh, 25);

  // 3. Stud + Spherical Washer + Flange Nut (in studGroup)
  const studHeight = workH + bodyThickMm + slotHMm + 8;
  const studCylGeo = trackGeo(new THREE.CylinderGeometry(studDiaMm * 0.5, studDiaMm * 0.5, studHeight, 20));
  const studMesh = new THREE.Mesh(studCylGeo, mats.pin);
  studMesh.position.set(studX, -slotHMm + studHeight * 0.5 + 3, 0);
  studGroup.add(studMesh);

  const nutFlangeGeo = trackGeo(new THREE.CylinderGeometry(studDiaMm * 1.05, studDiaMm * 1.2, 4.5, 24));
  const nutHexGeo = trackGeo(new THREE.CylinderGeometry(studDiaMm * 0.92, studDiaMm * 0.92, 10, 6));
  const nutY =
    clampStyle === 'articulating-v-strap'
      ? workH + bodyThickMm + 2
      : bodyThickMm + 3;
  const nutFlange = new THREE.Mesh(nutFlangeGeo, mats.pin);
  nutFlange.position.set(studX, nutY, 0);
  const nutHex = new THREE.Mesh(nutHexGeo, mats.pin);
  nutHex.position.set(studX, nutY + 6, 0);
  studGroup.add(nutFlange, nutHex);

  // 4. Clamp Style Specific 3D Tooling
  if (clampStyle === 'swivel-toe-dog') {
    // Slotted main body with 18° front incline ramp
    const bs = new THREE.Shape();
    const xL = studX - bodyLenMm * 0.44;
    const xR = studX + bodyLenMm * 0.42;
    bs.moveTo(xL, 0);
    bs.lineTo(xR - 14, 0);
    bs.lineTo(xR, 4);
    bs.lineTo(xR - 8, bodyThickMm);
    bs.lineTo(xL, bodyThickMm);
    bs.closePath();
    const bGeo = trackGeo(new THREE.ExtrudeGeometry(bs, { depth: bodyWidMm, bevelEnabled: false }));
    bGeo.translate(0, 0, -bodyWidMm * 0.5);
    const bMesh = new THREE.Mesh(bGeo, mats.tnutSteel);
    bMesh.castShadow = true;
    addEdges(bMesh);
    clampGroup.add(bMesh);

    // 7° Downward-biting Serrated Swivel Toe Jaw (slides down ramp into workpiece)
    const js = new THREE.Shape();
    js.moveTo(-12, 0);
    js.lineTo(10, -2.5);
    js.lineTo(11, 10);
    js.lineTo(6, 15);
    js.lineTo(-10, 15);
    js.closePath();
    const jGeo = trackGeo(new THREE.ExtrudeGeometry(js, { depth: bodyWidMm * 0.88, bevelEnabled: false }));
    jGeo.translate(0, 0, -bodyWidMm * 0.44);
    const jMesh = new THREE.Mesh(jGeo, mats.jawSteel);
    jMesh.castShadow = true;
    addEdges(jMesh);
    jawGroup.add(jMesh);

    // Brass pivot dowel inside toe jaw
    const pivGeo = trackGeo(new THREE.CylinderGeometry(3.2, 3.2, bodyWidMm * 0.96, 16));
    pivGeo.rotateX(Math.PI * 0.5);
    const pivMesh = new THREE.Mesh(pivGeo, mats.brass);
    pivMesh.position.set(0, 7, 0);
    jawGroup.add(pivMesh);

    jawGroup.position.set(xR - 2, 7.5, 0);
    clampGroup.add(jawGroup);
  } else if (clampStyle === 'eccentric-cam-edge') {
    // Compact Riser Base sitting on deck
    const baseGeo = trackGeo(new THREE.BoxGeometry(36, 14, bodyWidMm * 1.05));
    const baseMesh = new THREE.Mesh(baseGeo, mats.tnutSteel);
    baseMesh.position.set(studX, 7, 0);
    baseMesh.castShadow = true;
    addEdges(baseMesh);
    clampGroup.add(baseMesh);

    // Rotating Hexagonal Eccentric Cam Puck (offset journal!)
    const camGeo = trackGeo(new THREE.CylinderGeometry(12.5, 12.5, 10, 6));
    const camMesh = new THREE.Mesh(camGeo, mats.brass);
    camMesh.position.set(2.2, 19, 0); // 2.2mm eccentric lobe offset!
    camMesh.castShadow = true;
    addEdges(camMesh);
    camPivotGroup.add(camMesh);
    camPivotGroup.position.set(studX, 0, 0);
    clampGroup.add(camPivotGroup);

    // Serrated Edge Bite Nose pushed by cam
    const noseGeo = trackGeo(new THREE.BoxGeometry(12, 12, bodyWidMm * 0.92));
    const noseMesh = new THREE.Mesh(noseGeo, mats.jawSteel);
    noseMesh.castShadow = true;
    addEdges(noseMesh);
    jawGroup.add(noseMesh);
    jawGroup.position.set(studX + 19, 10, 0);
    clampGroup.add(jawGroup);
  } else if (clampStyle === 'articulating-v-strap') {
    // Rear Multi-Step Pyramid Heel Block at studX - heelB
    const heelX = studX - 24;
    const stepBase = trackGeo(new THREE.BoxGeometry(24, workH * 0.98, bodyWidMm * 0.96));
    const stepMesh = new THREE.Mesh(stepBase, mats.tnutSteel);
    stepMesh.position.set(heelX, workH * 0.49, 0);
    stepMesh.castShadow = true;
    addEdges(stepMesh);
    tableGroup.add(stepMesh);

    // Gooseneck Slotted Strap Beam resting on heel block and arching toward workpiece
    const strapGeo = trackGeo(new THREE.BoxGeometry(bodyLenMm, bodyThickMm * 0.85, bodyWidMm));
    const strapMesh = new THREE.Mesh(strapGeo, mats.jawSteel);
    strapMesh.position.set(0, 0, 0);
    strapMesh.castShadow = true;
    addEdges(strapMesh);
    jawGroup.add(strapMesh);
    jawGroup.position.set(studX + 10, workH + bodyThickMm * 0.42, 0);

    // Articulating 120° V-Nose Pad under strap front nose
    const vs = new THREE.Shape();
    vs.moveTo(-11, 8);
    vs.lineTo(11, 8);
    vs.lineTo(11, -3);
    vs.lineTo(0, 2.5); // 120° V-cradle!
    vs.lineTo(-11, -3);
    vs.closePath();
    const vGeo = trackGeo(new THREE.ExtrudeGeometry(vs, { depth: bodyWidMm * 0.94, bevelEnabled: false }));
    vGeo.translate(0, 0, -bodyWidMm * 0.47);
    const vMesh = new THREE.Mesh(vGeo, mats.brass);
    vMesh.castShadow = true;
    addEdges(vMesh);
    secJawGroup.add(vMesh);
    secJawGroup.position.set(workCenterX - 3, workH - 5.5, 0);
    clampGroup.add(jawGroup, secJawGroup);
  } else {
    // step-finger-wedge: Split Wedge Body + Center Cone Screw + Twin Outward Serrated Jaws
    const baseGeo = trackGeo(new THREE.BoxGeometry(44, 15, bodyWidMm));
    const baseMesh = new THREE.Mesh(baseGeo, mats.tnutSteel);
    baseMesh.position.set(studX, 7.5, 0);
    baseMesh.castShadow = true;
    addEdges(baseMesh);
    clampGroup.add(baseMesh);

    const coneGeo = trackGeo(new THREE.CylinderGeometry(9, 4.5, 11, 18));
    const coneMesh = new THREE.Mesh(coneGeo, mats.pin);
    coneMesh.position.set(studX, 20, 0);
    secJawGroup.add(coneMesh);

    const fingerGeo = trackGeo(new THREE.BoxGeometry(13, 12, bodyWidMm * 0.88));
    const fingerR = new THREE.Mesh(fingerGeo, mats.jawSteel);
    fingerR.castShadow = true;
    addEdges(fingerR);
    jawGroup.add(fingerR);
    jawGroup.position.set(studX + 14, 12, 0);
    clampGroup.add(jawGroup, secJawGroup);
  }

  group.add(tableGroup, tnutGroup, studGroup, clampGroup, sheetMesh);

  return {
    group,
    sheetMesh,
    anim: {
      kind: 'tslot',
      tslotMode: clampStyle,
      upperHousing: clampGroup,
      lowerHousing: tableGroup,
      upperLeftJaw: jawGroup,
      upperRightJaw: secJawGroup,
      tslotNutGroup: tnutGroup,
      tslotStudGroup: studGroup,
      tslotCamPivot: camPivotGroup,
      springs: [],
      maxStrokeMm: 4.5,
      maxSlideMm: 3.8,
      baseYOffsetMm: jawGroup.position.y,
      upperRestY: jawGroup.position.x,
      lowerRestY: 0,
    },
  };
}

function applyCartridgeKinematics(
  anim: AnimatedCartridgeRefs,
  strokePct: number,
  explodePct: number,
  jawHalfHeightMm: number,
  partingGapMm: number
) {
  const s = Math.max(0, Math.min(1, strokePct / 100));
  const e = Math.max(0, Math.min(1, explodePct / 100));
  const expHousingY = e * 18;

  if (anim.kind === 'tslot') {
    const expLift = e * 24;
    anim.lowerHousing.position.y = -e * 6;
    if (anim.tslotNutGroup) {
      anim.tslotNutGroup.position.y = -e * 20;
    }
    if (anim.tslotStudGroup) {
      anim.tslotStudGroup.position.y = e * 30;
    }
    anim.upperHousing.position.y = expLift;

    if (anim.tslotMode === 'swivel-toe-dog' && anim.upperLeftJaw) {
      anim.upperLeftJaw.position.x = anim.upperRestY + s * 3.8;
      anim.upperLeftJaw.position.y = anim.baseYOffsetMm - s * 1.4;
    } else if (anim.tslotMode === 'eccentric-cam-edge') {
      if (anim.tslotCamPivot) {
        anim.tslotCamPivot.rotation.y = s * (Math.PI * 0.65);
        anim.tslotCamPivot.position.y = e * 10;
      }
      if (anim.upperLeftJaw) {
        anim.upperLeftJaw.position.x = anim.upperRestY + s * 2.4;
      }
    } else if (anim.tslotMode === 'articulating-v-strap') {
      if (anim.upperLeftJaw) {
        anim.upperLeftJaw.position.y = anim.baseYOffsetMm - s * 2.2 + e * 10;
        anim.upperLeftJaw.rotation.z = (1 - s) * 0.04;
      }
      if (anim.upperRightJaw) {
        anim.upperRightJaw.position.y = (anim.upperRightJaw.userData.baseY ?? anim.upperRightJaw.position.y);
        if (anim.upperRightJaw.userData.baseY === undefined) {
          anim.upperRightJaw.userData.baseY = anim.upperRightJaw.position.y;
        }
        anim.upperRightJaw.position.y =
          (anim.upperRightJaw.userData.baseY as number) - s * 1.8;
        anim.upperRightJaw.rotation.z = Math.sin(s * Math.PI) * 0.06;
      }
    } else if (anim.tslotMode === 'step-finger-wedge') {
      if (anim.upperLeftJaw) {
        anim.upperLeftJaw.position.x = anim.upperRestY + s * 3.2;
      }
      if (anim.upperRightJaw) {
        anim.upperRightJaw.position.y = -s * 2.8 + e * 12;
      }
    }
    return;
  }

  if (anim.kind === 'broach') {
    const travel = s * anim.maxStrokeMm;
    anim.upperHousing.position.y = anim.upperRestY - travel + expHousingY * 1.4;
    anim.lowerHousing.position.y = anim.lowerRestY - e * 4;
    if (anim.broachBushing) {
      anim.broachBushing.position.y = e * 14;
    }
    if (anim.broachShimGroup) {
      anim.broachShimGroup.position.y = e * 8;
      anim.broachShimGroup.position.x = e * 10;
    }
    return;
  }

  if (anim.kind === 'joggle' || anim.kind === 'bead') {
    const strokeTravel = s * anim.maxStrokeMm * 0.48;
    anim.upperHousing.position.y = anim.upperRestY - strokeTravel + expHousingY;
    anim.lowerHousing.position.y = anim.lowerRestY + strokeTravel * 0.4 - expHousingY;

    for (const sp of anim.springs) {
      const span = Math.max(
        1.5,
        anim.upperHousing.position.y - anim.lowerHousing.position.y
      );
      const scaleY = Math.min(2.2, span / Math.max(1, sp.baseLen));
      sp.mesh.scale.set(1, scaleY, 1);
      sp.mesh.position.y =
        (anim.upperHousing.position.y + anim.lowerHousing.position.y) * 0.5;
    }
    return;
  }

  const halfStrokeY = s * anim.maxStrokeMm * 0.5;
  const clampSeatY =
    anim.baseYOffsetMm - Math.min(anim.baseYOffsetMm - 0.15, halfStrokeY * 0.55);

  const slideDelta = (anim.kind === 'shrink' ? -1 : 1) * s * anim.maxSlideMm;
  const halfGap = partingGapMm * 0.5;
  const expJawX = e * 9;
  const expJawY = e * 5;

  anim.upperLeftJaw?.position.set(
    -(halfGap + slideDelta) - expJawX,
    clampSeatY + expJawY,
    0
  );
  anim.upperRightJaw?.position.set(
    halfGap + slideDelta + expJawX,
    clampSeatY + expJawY,
    0
  );
  anim.lowerLeftJaw?.position.set(
    -(halfGap + slideDelta) - expJawX,
    -(clampSeatY + expJawY),
    0
  );
  anim.lowerRightJaw?.position.set(
    halfGap + slideDelta + expJawX,
    -(clampSeatY + expJawY),
    0
  );

  anim.upperHousing.position.set(0, anim.upperRestY - halfStrokeY + expHousingY, 0);
  anim.lowerHousing.position.set(0, anim.lowerRestY + halfStrokeY - expHousingY, 0);

  for (const sp of anim.springs) {
    if (sp.kind === 'center') {
      const compRatio = Math.max(
        0.55,
        (sp.baseLen + 2 * slideDelta) / Math.max(1, sp.baseLen)
      );
      sp.mesh.scale.set(compRatio, 1, 1);
      sp.mesh.position.x = 0;
    } else if (sp.kind === 'outboard-left') {
      const targetLen = Math.max(sp.baseLen * 0.55, sp.baseLen - slideDelta);
      const scaleX = targetLen / Math.max(1, sp.baseLen);
      sp.mesh.scale.set(scaleX, 1, 1);
      sp.mesh.position.x = sp.anchorX + targetLen * 0.5 - expJawX * 0.5;
    } else if (sp.kind === 'outboard-right') {
      const targetLen = Math.max(sp.baseLen * 0.55, sp.baseLen - slideDelta);
      const scaleX = targetLen / Math.max(1, sp.baseLen);
      sp.mesh.scale.set(scaleX, 1, 1);
      sp.mesh.position.x = sp.anchorX - targetLen * 0.5 + expJawX * 0.5;
    }
    const baseSign = sp.mesh.position.y >= 0 ? 1 : -1;
    sp.mesh.position.y =
      baseSign * (clampSeatY + jawHalfHeightMm * 0.42 + expJawY);
  }
}

export const Jaw3DViewport: React.FC<Jaw3DViewportProps> = ({
  input,
  result,
  unit,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [strokePct, setStrokePct] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [explodePct, setExplodePct] = useState(0);
  const [ghostHousing, setGhostHousing] = useState(true);
  const [showWorkpiece, setShowWorkpiece] = useState(true);
  const [showFloorGrid, setShowFloorGrid] = useState(true);
  const [isFullWindow, setIsFullWindow] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const strokeRef = useRef(0);
  const isPlayingRef = useRef(true);
  const explodeRef = useRef(0);
  strokeRef.current = strokePct;
  isPlayingRef.current = isPlaying;
  explodeRef.current = explodePct;

  const sceneApiRef = useRef<{
    setCameraPreset: (p: CameraPreset) => void;
    captureJpeg: () => void;
    setGhostHousing: (g: boolean) => void;
    setShowWorkpiece: (s: boolean) => void;
    setShowGrid: (s: boolean) => void;
    resizeNow: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(360, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const domElem = renderer.domElement;
    domElem.style.width = '100%';
    domElem.style.height = '100%';
    domElem.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(domElem);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    domElem.addEventListener('webglcontextlost', handleContextLost, false);
    domElem.addEventListener('webglcontextrestored', handleContextRestored, false);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b1220');

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.5, 4000);
    camera.position.set(78, 52, 92);

    const controls = new TrackballControls(camera, domElem);
    controls.rotateSpeed = 3.2;
    controls.zoomSpeed = 1.25;
    controls.panSpeed = 0.85;
    controls.dynamicDampingFactor = 0.14;
    controls.minDistance = 24;
    controls.maxDistance = 420;
    controls.target.set(0, 0, 0);

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.65);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.1);
    keyLight.position.set(85, 130, 95);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.75);
    fillLight.position.set(-90, 40, -60);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xf8fafc, 0.9);
    rimLight.position.set(10, -70, -100);
    scene.add(rimLight);

    const floorGrid = new THREE.GridHelper(220, 22, 0x334155, 0x1e293b);
    floorGrid.position.y = -48;
    floorGrid.visible = showFloorGrid;
    scene.add(floorGrid);

    const toMm = unit === 'in' ? 25.4 : 1;
    const isBronze = input.materialId === 'bronze-sae660';
    const isD2 = input.materialId === 'd2-tool-steel';

    const housingMat = new THREE.MeshStandardMaterial({
      color: input.housingMaterialId === 'chromoly-4140' ? 0x475569 : 0x64748b,
      metalness: 0.78,
      roughness: 0.34,
      transparent: ghostHousing,
      opacity: ghostHousing ? 0.42 : 1.0,
      depthWrite: !ghostHousing,
    });
    const jawMat = new THREE.MeshStandardMaterial({
      color: isBronze ? 0xd99b43 : isD2 ? 0xb8c4d4 : 0xcbd5e1,
      metalness: isBronze ? 0.85 : 0.88,
      roughness: isBronze ? 0.28 : 0.22,
    });
    const lowerDieMat = new THREE.MeshStandardMaterial({
      color: isBronze ? 0xc28533 : 0x94a3b8,
      metalness: 0.82,
      roughness: 0.26,
    });
    const urethaneMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.05,
      roughness: 0.42,
    });
    const pinMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.9,
      roughness: 0.25,
    });
    const springMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      metalness: 0.82,
      roughness: 0.25,
    });
    const sheetMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.65,
      roughness: 0.32,
      transparent: true,
      opacity: 0.58,
    });
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: 0.45,
    });

    const disposables: { geometries: THREE.BufferGeometry[] } = { geometries: [] };
    const assemblyRoot = new THREE.Group();
    const cartridgeAnims: AnimatedCartridgeRefs[] = [];
    const sheetMeshes: THREE.Mesh[] = [];

    if (input.toolId === 't-slot-clamps') {
      const built = buildTSlotClampAssembly(
        input,
        result,
        toMm,
        {
          table: housingMat,
          jawSteel: jawMat,
          tnutSteel: lowerDieMat,
          brass: urethaneMat,
          pin: pinMat,
          workpiece: sheetMat,
          edgeLine: edgeMat,
        },
        disposables
      );
      assemblyRoot.add(built.group);
      cartridgeAnims.push(built.anim);
      sheetMeshes.push(built.sheetMesh);
    } else if (input.toolId === 'broaching-guide') {
      const built = buildBroachAssembly(
        input,
        result,
        toMm,
        {
          hub: housingMat,
          broachSteel: jawMat,
          bushing: lowerDieMat,
          shimBlue: springMat,
          pin: pinMat,
          pressBed: sheetMat,
          edgeLine: edgeMat,
        },
        disposables
      );
      assemblyRoot.add(built.group);
      cartridgeAnims.push(built.anim);
      sheetMeshes.push(built.sheetMesh);
    } else if (input.toolId === 'joggling-dies') {
      const built = buildJoggleDieAssembly(
        input,
        result,
        toMm,
        {
          upperDie: housingMat,
          lowerDie: lowerDieMat,
          pin: pinMat,
          spring: springMat,
          sheet: sheetMat,
          edgeLine: edgeMat,
        },
        disposables
      );
      assemblyRoot.add(built.group);
      cartridgeAnims.push(built.anim);
      sheetMeshes.push(built.sheetMesh);
    } else if (input.toolId === 'bead-forming-dies') {
      const built = buildBeadDieAssembly(
        input,
        result,
        toMm,
        {
          upperDie: housingMat,
          lowerDie: lowerDieMat,
          pin: pinMat,
          spring: springMat,
          sheet: sheetMat,
          edgeLine: edgeMat,
        },
        disposables
      );
      assemblyRoot.add(built.group);
      cartridgeAnims.push(built.anim);
      sheetMeshes.push(built.sheetMesh);
    } else if (input.jawAction === 'paired-set') {
      const offsetX = Math.max(32, input.cartridgeWidth * toMm * 0.78);
      const shrinkBuilt = buildCartridgeAssembly(
        'shrink',
        input,
        result,
        toMm,
        {
          housing: housingMat,
          jaw: jawMat,
          urethane: urethaneMat,
          pin: pinMat,
          spring: springMat,
          sheet: sheetMat,
          edgeLine: edgeMat,
        },
        disposables
      );
      shrinkBuilt.group.position.x = -offsetX;

      const stretchBuilt = buildCartridgeAssembly(
        'stretch',
        input,
        result,
        toMm,
        {
          housing: housingMat,
          jaw: jawMat,
          urethane: urethaneMat,
          pin: pinMat,
          spring: springMat,
          sheet: sheetMat,
          edgeLine: edgeMat,
        },
        disposables
      );
      stretchBuilt.group.position.x = offsetX;

      assemblyRoot.add(shrinkBuilt.group, stretchBuilt.group);
      cartridgeAnims.push(shrinkBuilt.anim, stretchBuilt.anim);
      sheetMeshes.push(shrinkBuilt.sheetMesh, stretchBuilt.sheetMesh);
    } else {
      const singleBuilt = buildCartridgeAssembly(
        input.jawAction === 'stretch' ? 'stretch' : 'shrink',
        input,
        result,
        toMm,
        {
          housing: housingMat,
          jaw: jawMat,
          urethane: urethaneMat,
          pin: pinMat,
          spring: springMat,
          sheet: sheetMat,
          edgeLine: edgeMat,
        },
        disposables
      );
      assemblyRoot.add(singleBuilt.group);
      cartridgeAnims.push(singleBuilt.anim);
      sheetMeshes.push(singleBuilt.sheetMesh);
    }

    sheetMeshes.forEach((m) => {
      m.visible = showWorkpiece;
    });
    scene.add(assemblyRoot);

    const spanDist =
      input.toolId === 't-slot-clamps'
        ? 118
        : input.toolId === 'broaching-guide'
          ? Math.max(88, (input.broachBossLength ?? 25) * toMm * 2.7 + 45)
          : input.toolId === 'shrinker-stretcher-jaws' && input.jawAction === 'paired-set'
            ? Math.max(95, input.cartridgeWidth * toMm * 2.5)
            : Math.max(70, input.cartridgeWidth * toMm * 1.9);

    let camAnimating = false;
    const setCameraPreset = (preset: CameraPreset) => {
      const d = spanDist;
      _camTargetLook.set(0, 0, 0);
      if (preset === 'iso') {
        _camTargetPos.set(d * 0.72, d * 0.48, d * 0.92);
        _camTargetUp.set(0, 1, 0);
      } else if (preset === 'front') {
        _camTargetPos.set(0, 0, d * 1.2);
        _camTargetUp.set(0, 1, 0);
      } else if (preset === 'side') {
        _camTargetPos.set(d * 1.2, 0, 0);
        _camTargetUp.set(0, 1, 0);
      } else if (preset === 'top') {
        _camTargetPos.set(0, d * 1.25, 0.01);
        _camTargetUp.set(0, 0, -1);
      } else {
        _camTargetPos.set(0, -d * 1.25, 0.01);
        _camTargetUp.set(0, 0, 1);
      }
      camAnimating = true;
    };

    const resizeNow = () => {
      if (!container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(360, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      controls.handleResize();
    };

    sceneApiRef.current = {
      setCameraPreset,
      captureJpeg: () => {
        renderer.render(scene, camera);
        const url = domElem.toDataURL('image/jpeg', 0.92);
        const a = document.createElement('a');
        a.href = url;
        a.download = `toolmaking-${input.toolId}-3d.jpg`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      },
      setGhostHousing: (g) => {
        housingMat.transparent = g;
        housingMat.opacity = g ? 0.44 : 1.0;
        housingMat.depthWrite = !g;
        housingMat.needsUpdate = true;
      },
      setShowWorkpiece: (s) => {
        sheetMeshes.forEach((m) => {
          m.visible = s;
        });
      },
      setShowGrid: (s) => {
        floorGrid.visible = s;
      },
      resizeNow,
    };

    const ro = new ResizeObserver(resizeNow);
    ro.observe(container);

    const jawHalfHeightMm = result.jawHalfHeight * toMm;
    const partingGapMm = input.partingGap * toMm;

    let rafId = 0;
    let simClock = 0;
    let lastTs = performance.now();

    const animate = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) * 0.001));
      lastTs = ts;

      if (isPlayingRef.current) {
        simClock += dt * 1.9;
        const pct = 50 - 50 * Math.cos(simClock);
        strokeRef.current = pct;
      }

      for (let i = 0; i < cartridgeAnims.length; i++) {
        applyCartridgeKinematics(
          cartridgeAnims[i],
          strokeRef.current,
          explodeRef.current,
          jawHalfHeightMm,
          partingGapMm
        );
      }

      if (camAnimating) {
        camera.position.lerp(_camTargetPos, 0.16);
        controls.target.lerp(_camTargetLook, 0.16);
        camera.up.lerp(_camTargetUp, 0.16).normalize();
        if (camera.position.distanceTo(_camTargetPos) < 0.4) {
          camera.position.copy(_camTargetPos);
          controls.target.copy(_camTargetLook);
          camera.up.copy(_camTargetUp);
          camAnimating = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      domElem.removeEventListener('webglcontextlost', handleContextLost);
      domElem.removeEventListener('webglcontextrestored', handleContextRestored);

      disposables.geometries.forEach((g) => g.dispose());
      housingMat.dispose();
      jawMat.dispose();
      lowerDieMat.dispose();
      urethaneMat.dispose();
      pinMat.dispose();
      springMat.dispose();
      sheetMat.dispose();
      edgeMat.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      sceneApiRef.current = null;
    };
  }, [input, result, unit]);

  useEffect(() => {
    sceneApiRef.current?.setGhostHousing(ghostHousing);
  }, [ghostHousing]);

  useEffect(() => {
    sceneApiRef.current?.setShowWorkpiece(showWorkpiece);
  }, [showWorkpiece]);

  useEffect(() => {
    sceneApiRef.current?.setShowGrid(showFloorGrid);
  }, [showFloorGrid]);

  useEffect(() => {
    const id = window.setTimeout(() => sceneApiRef.current?.resizeNow(), 40);
    return () => window.clearTimeout(id);
  }, [isFullWindow]);

  useEffect(() => {
    if (!isFullWindow) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullWindow(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullWindow]);

  const actionTitle =
    input.toolId === 't-slot-clamps'
      ? `T-Slot Workholding (${input.tslotClampStyle === 'eccentric-cam-edge' ? 'Eccentric Hex Cam Edge Clamp' : input.tslotClampStyle === 'articulating-v-strap' ? 'Articulating V-Jaw Strap' : input.tslotClampStyle === 'step-finger-wedge' ? 'Split Wedge Finger Clamp' : 'Swivel Toe Clamp Dog'})`
      : input.toolId === 'broaching-guide'
        ? `Broaching Guide (${input.broachType === 'keyway' ? 'Slotted Keyway + Shims' : input.broachType === 'hex-hole' ? 'Hexagon Push Broach' : 'Square Hole Push Broach'})`
        : input.toolId === 'joggling-dies'
          ? `Joggling Dies (${input.joggleStyle === 'curved-flange-walk' ? 'Curved Flange Walk' : 'Straight Lap Step'})`
          : input.toolId === 'bead-forming-dies'
            ? `Bead Forming Dies (${input.beadProfileType === 'round-rib' ? 'Round Swage Rib' : input.beadProfileType === 'flat-top-hat' ? 'Flat-Top Channel' : 'Edge Flute'})`
            : input.jawAction === 'shrink'
              ? 'Shrinker Jaws (Inward Wedge Gather)'
              : input.jawAction === 'stretch'
                ? 'Stretcher Jaws (Outward Wedge Spread)'
                : 'Paired Shrinker (Left) + Stretcher (Right)';

  const subMeta =
    input.toolId === 't-slot-clamps' && result.tslotSummary
      ? `· ${result.tslotSummary.studThreadLabel} · Bite ${result.tslotSummary.horizontalEdgeBiteKN} kN · Pull-Down ${result.tslotSummary.verticalPulldownForceKN} kN`
      : input.toolId === 'broaching-guide' && result.broachSummary
        ? `· Pilot ${result.broachSummary.nearestMetricDrill} · ${result.broachSummary.totalPasses} Pass${result.broachSummary.totalPasses > 1 ? 'es' : ''} · ${result.broachSummary.peakArborForceTons}T`
        : input.toolId === 'joggling-dies'
          ? `· Step ${input.joggleOffsetDepth.toFixed(unit === 'in' ? 3 : 2)} ${unit} · Clear ${result.joggleHorizontalClearance.toFixed(unit === 'in' ? 3 : 2)} ${unit}`
          : input.toolId === 'bead-forming-dies'
            ? `· Punch ${input.beadWidth.toFixed(1)} × ${input.beadDepth.toFixed(1)} ${unit} · Cavity ${result.beadFemaleWidth.toFixed(unit === 'in' ? 3 : 2)} ${unit}`
            : `· Ramp ${input.wedgeRampAngleDeg}° · Slide ${result.horizontalSlidePerStroke.toFixed(unit === 'in' ? 3 : 2)} ${unit}/half`;

  return (
    <div
      className={
        isFullWindow
          ? 'fixed inset-0 z-50 bg-slate-950 flex flex-col'
          : 'relative w-full h-[520px] bg-slate-950 rounded-lg border border-slate-800 overflow-hidden flex flex-col'
      }
    >
      <div className="z-10 flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-900/95 border-b border-slate-800 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold text-slate-100 whitespace-nowrap">
            {actionTitle}
          </span>
          <span className="hidden sm:inline text-slate-400 font-mono tabular-nums whitespace-nowrap">
            {subMeta}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {(['iso', 'front', 'side', 'top', 'bottom'] as CameraPreset[]).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => sceneApiRef.current?.setCameraPreset(preset)}
              className="px-2 py-1 text-[11px] font-medium uppercase text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded cursor-pointer whitespace-nowrap shrink-0"
            >
              {preset}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setGhostHousing((g) => !g)}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border cursor-pointer whitespace-nowrap shrink-0 ${
              ghostHousing
                ? 'bg-blue-600/25 text-blue-300 border-blue-500/60'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
            }`}
          >
            {ghostHousing ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            {input.toolId === 'broaching-guide'
              ? 'Ghost Hub'
              : input.toolId === 'shrinker-stretcher-jaws'
                ? 'Ghost Body'
                : 'Ghost Upper'}
          </button>
          <button
            type="button"
            onClick={() => setShowWorkpiece((s) => !s)}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border cursor-pointer whitespace-nowrap shrink-0 ${
              showWorkpiece
                ? 'bg-emerald-600/25 text-emerald-300 border-emerald-500/60'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
            }`}
          >
            <Layers className="w-3 h-3" />
            {input.toolId === 'broaching-guide' ? 'Bed Plate' : 'Sheet'}
          </button>
          <button
            type="button"
            onClick={() => setShowFloorGrid((s) => !s)}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border cursor-pointer whitespace-nowrap shrink-0 ${
              showFloorGrid
                ? 'bg-slate-700 text-white border-slate-500'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}
          >
            <Grid className="w-3 h-3" />
            Grid
          </button>
          <button
            type="button"
            onClick={() => sceneApiRef.current?.captureJpeg()}
            title="Download JPEG snapshot"
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded cursor-pointer whitespace-nowrap shrink-0"
          >
            <Camera className="w-3 h-3" />
            JPEG
          </button>
          <button
            type="button"
            onClick={() => setIsFullWindow((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded cursor-pointer whitespace-nowrap shrink-0"
          >
            {isFullWindow ? (
              <>
                <Minimize2 className="w-3 h-3" />
                Exit Full
              </>
            ) : (
              <>
                <Maximize2 className="w-3 h-3" />
                Full View
              </>
            )}
          </button>
        </div>
      </div>

      <div className="relative flex-1 min-h-0">
        <div ref={mountRef} className="w-full h-full" />

        {contextLost && (
          <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center gap-2 text-slate-200 p-4 text-center">
            <AlertTriangle className="w-6 h-6 text-amber-400" />
            <p className="text-sm font-medium">
              WebGL context paused by browser. Adjust a view preset or resize window to restore 3D rendering.
            </p>
          </div>
        )}

        <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-3 px-3 py-2 bg-slate-900/95 border border-slate-800 rounded-md text-xs text-slate-200">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer whitespace-nowrap shrink-0"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? 'Pause Cycle' : 'Cycle Stroke'}
            </button>

            <label className="flex items-center gap-2 whitespace-nowrap">
              <span className="text-slate-400">Stroke</span>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={Math.round(strokePct)}
                onChange={(e) => {
                  setIsPlaying(false);
                  setStrokePct(Number(e.target.value));
                }}
                className="w-24 sm:w-32 accent-blue-500 cursor-pointer"
              />
              <span className="font-mono tabular-nums text-slate-200 w-9 text-right">
                {isPlaying ? 'AUTO' : `${Math.round(strokePct)}%`}
              </span>
            </label>
          </div>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 whitespace-nowrap">
              <span className="text-slate-400">Explode</span>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={explodePct}
                onChange={(e) => setExplodePct(Number(e.target.value))}
                className="w-24 sm:w-28 accent-amber-500 cursor-pointer"
              />
              <span className="font-mono tabular-nums text-slate-200 w-8 text-right">
                {explodePct}%
              </span>
            </label>

            {explodePct > 0 && (
              <button
                type="button"
                onClick={() => setExplodePct(0)}
                title="Collapse assembly"
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] text-slate-300 hover:text-white bg-slate-800 border border-slate-700 rounded cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                Collapse
              </button>
            )}

            <span className="hidden lg:inline text-[11px] text-slate-400 whitespace-nowrap">
              Drag: 360° Orbit · Scroll: Zoom · Right-drag: Pan
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
