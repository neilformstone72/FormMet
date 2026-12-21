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
import { isExtendedToolId } from '../utils/toolMakingExtendedMath';
import {
  buildExtendedTool3DAssembly,
  Extended3DHandle,
} from './ToolMakingExtended3D';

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
const _chainDummy = new THREE.Object3D();

interface AnimatedCartridgeRefs {
  kind:
    | 'shrink'
    | 'stretch'
    | 'joggle'
    | 'bead'
    | 'broach'
    | 'tslot'
    | 'folder'
    | 'roller'
    | 'wheel'
    | 'notcher'
    | 'extended';
  extendedHandle?: Extended3DHandle;
  upperHousing: THREE.Group;
  lowerHousing: THREE.Group;
  upperLeftJaw?: THREE.Group;
  upperRightJaw?: THREE.Group;
  lowerLeftJaw?: THREE.Group;
  lowerRightJaw?: THREE.Group;
  broachBushing?: THREE.Group;
  broachShimGroup?: THREE.Group;
  broachIsKeyway?: boolean;
  tslotNutGroup?: THREE.Group;
  tslotStudGroup?: THREE.Group;
  tslotCamPivot?: THREE.Group;
  tslotMode?: string;
  fabPivotA?: THREE.Group;
  fabPivotB?: THREE.Group;
  fabPivotC?: THREE.Group;
  fabExtraGroup?: THREE.Group;
  rollerDrive?: {
    driveGroup: THREE.Group;
    driveBaseZ: number;
    leftWheel: THREE.Group;
    rightWheel: THREE.Group;
    idlerWheel: THREE.Group;
    idlerRatio: number;
    idlerBaseAngle: number;
    topRollSpin?: THREE.Group;
    chain?: {
      rollers: THREE.InstancedMesh;
      plates: THREE.InstancedMesh;
      linkCount: number;
      span: number;
      sprR: number;
      perimeter: number;
    };
  };
  notcherEndStub?: THREE.Group;
  notcherEntryArc?: THREE.Group;
  notcherExitArc?: THREE.Group;
  notcherCutEdges?: THREE.Object3D[];
  notcherSawDir?: [number, number, number];
  notcherGravDir?: [number, number, number];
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
  tubeR?: number;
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

  const keywayInnerSlotR =
    bType === 'keyway'
      ? Math.min(boreMm * 0.39, Math.max(boreMm * 0.175, shimCount * shimThickMm + 1.4))
      : 0;

  if (bType === 'keyway') {
    const r = boreMm * 0.5;
    const hw = Math.min(r - 0.4, keyWmm * 0.5);
    const flangeR = Math.min(hubOdMm * 0.46, r + 6);
    const bushTopH = 4.5;
    const innerSlotR = keywayInnerSlotR;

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

    // Stacked Blue Spring Steel Shims packed tightly against the +Z bushing slot floor (behind broach spine!)
    const shimTopY = bossLenMm * 0.5 + bushTopH;
    const shimH = bossLenMm + bushTopH + 2.0;
    const shimCenterY = shimTopY - shimH * 0.5;
    for (let i = 0; i < shimCount; i++) {
      const zCenter = innerSlotR - (i + 0.5) * shimThickMm;
      const sGeo = trackGeo(new THREE.BoxGeometry(keyWmm * 0.92, shimH, shimThickMm * 0.92));
      const sMesh = new THREE.Mesh(sGeo, mats.shimBlue);
      sMesh.position.set(0, shimCenterY, zCenter);
      sMesh.add(
        new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(sGeo, 25)), mats.edgeLine)
      );
      shimGroup.add(sMesh);

      // Top L-tab lip hooking onto the bushing collar shoulder so shims never slip downward during push stroke
      const tabGeo = trackGeo(new THREE.BoxGeometry(keyWmm * 0.92, 0.9, 2.4));
      const tabMesh = new THREE.Mesh(tabGeo, mats.shimBlue);
      tabMesh.position.set(0, shimTopY + 0.45, zCenter + 1.1);
      tabMesh.add(
        new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(tabGeo, 25)), mats.edgeLine)
      );
      shimGroup.add(tabMesh);
    }
  } else {
    // Ground Shim Gauge Pack resting on press bed alongside hub
    const shimW = Math.max(8, flatMm * 0.7);
    const shimL = Math.max(18, bossLenMm * 0.85);
    for (let i = 0; i < shimCount; i++) {
      const sGeo = trackGeo(new THREE.BoxGeometry(shimW, shimThickMm, shimL));
      const sMesh = new THREE.Mesh(sGeo, mats.shimBlue);
      sMesh.position.set(
        hubOdMm * 0.5 + shimW * 0.65 + 4,
        -bossLenMm * 0.5 - 0.2 + shimThickMm * 0.5 + i * (shimThickMm + 0.25),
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
    const broachBackZ = keywayInnerSlotR - shimCount * shimThickMm;
    const toothTotalH = Math.max(3.5, r + keyDmm + broachBackZ);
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
    bMesh.position.set(0, 0, broachBackZ);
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
      broachIsKeyway: bType === 'keyway',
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

function buildSheetFolderAssembly(
  input: ToolMakingInput,
  result: ToolMakingResult,
  toMm: number,
  mats: {
    frame: THREE.MeshStandardMaterial;
    jawSteel: THREE.MeshStandardMaterial;
    hardware: THREE.MeshStandardMaterial;
    accent: THREE.MeshStandardMaterial;
    sheet: THREE.MeshStandardMaterial;
    edgeLine: THREE.LineBasicMaterial;
  },
  disposables: { geometries: THREE.BufferGeometry[] }
): { group: THREE.Group; anim: AnimatedCartridgeRefs; sheetMesh: THREE.Object3D } {
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.geometries.push(g);
    return g;
  };
  const addEdges = (mesh: THREE.Mesh, threshold = 26) => {
    mesh.add(new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(mesh.geometry, threshold)), mats.edgeLine));
  };

  const fs = result.sheetFolderSummary;
  const rawW = (fs?.bendWidth ?? 610) * toMm;
  const sc = Math.min(0.22, 115 / Math.max(300, rawW)); // fit ~115 scene units wide
  const W = rawW * sc;
  const leg = Math.max(10, ((input.folderBeamAngleSize ?? 65) * toMm) * sc);
  const trussD = Math.max(8, ((input.folderTrussDepth ?? 65) * toMm) * sc);
  const pinR = Math.max(1.8, ((input.folderHingePinDia ?? 16) * toMm * 0.5) * sc);
  const handleL = Math.max(36, ((input.folderHandleLength ?? 500) * toMm) * sc * 0.55);
  const braceType = fs?.braceType ?? input.folderBraceType ?? 'angle-iron-truss';
  const braceLeg = Math.max(2.6, Math.min(leg * 0.68, ((input.folderBraceAngleSize ?? 40) * toMm) * sc));
  const braceT = Math.max(0.7, braceLeg * 0.16);

  const createAngleIronStrut = (start: THREE.Vector3, end: THREE.Vector3, mat: THREE.Material) => {
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = Math.max(1, dir.length());
    const lShape = new THREE.Shape();
    const h = braceLeg * 0.5;
    lShape.moveTo(-h, -h);
    lShape.lineTo(h, -h);
    lShape.lineTo(h, -h + braceT);
    lShape.lineTo(-h + braceT, -h + braceT);
    lShape.lineTo(-h + braceT, h);
    lShape.lineTo(-h, h);
    lShape.closePath();
    const geo = trackGeo(new THREE.ExtrudeGeometry(lShape, { depth: len, bevelEnabled: false }));
    // ExtrudeGeometry runs along +Z; rotate -90 deg around X so extrusion runs along +Y (0..len), centered at Y=len/2
    geo.rotateX(-Math.PI * 0.5);
    geo.translate(0, -len * 0.5, 0);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(start).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = true;
    addEdges(mesh);
    return mesh;
  };

  const root = new THREE.Group();
  const bedGroup = new THREE.Group();
  const clampGroup = new THREE.Group();
  const leafPivot = new THREE.Group();
  const trussGroup = new THREE.Group();

  // 1. Stationary Bed Angle + Backing Channel + End Hinge Ears
  const bedAngle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(W + 10, leg * 0.9, leg * 0.85)), mats.frame);
  bedAngle.position.set(0, -leg * 0.45, -leg * 0.42);
  bedAngle.castShadow = true;
  addEdges(bedAngle);
  bedGroup.add(bedAngle);

  const backChan = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(W + 14, leg * 1.1, leg * 0.55)), mats.frame);
  backChan.position.set(0, -leg * 0.65, -leg * 1.05);
  addEdges(backChan);
  bedGroup.add(backChan);

  // Twin side clamp towers + hinge ears + pins
  for (const side of [-1, 1]) {
    const xEnd = side * (W * 0.5 + 4);
    const ear = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4, leg * 1.8, leg * 1.6)), mats.frame);
    ear.position.set(xEnd, leg * 0.25, -leg * 0.45);
    addEdges(ear);
    bedGroup.add(ear);

    const pin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(pinR, pinR, 12, 16)), mats.hardware);
    pin.rotation.z = Math.PI * 0.5;
    pin.position.set(xEnd, 0, 0.8);
    bedGroup.add(pin);
  }

  // 2. Upper Clamping Beam + Segmented Box & Pan Fingers + Angle-Iron Triangular Truss
  const clampCarrier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(W + 6, leg * 0.65, leg * 0.7)), mats.frame);
  clampCarrier.position.set(0, leg * 0.85, -leg * 0.38);
  addEdges(clampCarrier);
  clampGroup.add(clampCarrier);

  if (braceType === 'angle-iron-truss') {
    const upperBaseY = leg * 1.18;
    const upperApexY = upperBaseY + trussD * 0.9;
    const braceZ = -leg * 0.52;
    // Central vertical angle-iron strut
    clampGroup.add(
      createAngleIronStrut(
        new THREE.Vector3(0, upperBaseY, braceZ),
        new THREE.Vector3(0, upperApexY, braceZ),
        mats.accent
      )
    );
    // Triangular diagonal angle-iron legs from apex down to outer ends
    for (const side of [-1, 1]) {
      clampGroup.add(
        createAngleIronStrut(
          new THREE.Vector3(0, upperApexY, braceZ),
          new THREE.Vector3(side * W * 0.48, upperBaseY, braceZ),
          mats.frame
        )
      );
    }
    // Center apex weld gusset plate
    const upperGusset = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(braceLeg * 2.2, braceLeg * 1.4, braceT * 1.4)),
      mats.accent
    );
    upperGusset.position.set(0, upperApexY - braceLeg * 0.4, braceZ);
    addEdges(upperGusset);
    clampGroup.add(upperGusset);
  }

  const isBoxPan = fs?.folderStyle === 'box-and-pan' && (fs.fingerWidths?.length ?? 0) > 0;
  const fingerSizesU = isBoxPan && fs ? fs.fingerWidths : [fs?.bendWidth ?? 610];
  const fGap = isBoxPan && fingerSizesU.length > 1 ? 0.55 : 0;
  const availW = Math.max(20, W - (fingerSizesU.length - 1) * fGap);
  const sumU = fingerSizesU.reduce((acc, v) => acc + v, 0) || 1;
  let cursorX = -W * 0.5;

  for (let i = 0; i < fingerSizesU.length; i++) {
    const wU = fingerSizesU[i];
    const fWidth = (wU / sumU) * availW;
    const fx = cursorX + fWidth * 0.5;
    const wMm = wU * toMm;

    const fShape = new THREE.Shape();
    fShape.moveTo(0, 0);
    fShape.lineTo(-leg * 0.75, 0);
    fShape.lineTo(-leg * 0.75, leg * 0.65);
    fShape.lineTo(-leg * 0.25, leg * 0.65);
    fShape.closePath();
    const fGeo = trackGeo(new THREE.ExtrudeGeometry(fShape, { depth: fWidth, bevelEnabled: false }));
    fGeo.rotateY(Math.PI * 0.5);
    fGeo.translate(cursorX, 0.6, 0);
    const fMesh = new THREE.Mesh(fGeo, mats.jawSteel);
    fMesh.castShadow = true;
    addEdges(fMesh);
    clampGroup.add(fMesh);

    // Clamping socket cap screws on top carrier / finger tail:
    // < 55 mm gets 1 central M12 bolt + anti-twist carrier shoulder; >= 55 mm gets twin M10 bolts
    if (isBoxPan) {
      const boltR = Math.max(0.75, Math.min(1.45, fWidth * 0.14));
      const boltXOffsets =
        wMm < 55
          ? [0]
          : [-Math.min(fWidth * 0.28, fWidth * 0.5 - boltR * 1.8), Math.min(fWidth * 0.28, fWidth * 0.5 - boltR * 1.8)];
      for (const dx of boltXOffsets) {
        const capBolt = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(boltR, boltR, leg * 0.45, 12)),
          mats.hardware
        );
        capBolt.position.set(fx + dx, leg * 1.24, -leg * 0.42);
        addEdges(capBolt);
        clampGroup.add(capBolt);
      }
    } else {
      const boltCount = Math.max(4, Math.round(W / 18));
      const boltR = 1.1;
      for (let b = 0; b < boltCount; b++) {
        const bx = -W * 0.44 + (W * 0.88 * b) / Math.max(1, boltCount - 1);
        const capBolt = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(boltR, boltR, leg * 0.45, 12)),
          mats.hardware
        );
        capBolt.position.set(bx, leg * 1.24, -leg * 0.42);
        addEdges(capBolt);
        clampGroup.add(capBolt);
      }
    }

    cursorX += fWidth + fGap;
  }

  for (const side of [-1, 1]) {
    const xScrew = side * (W * 0.5 + 4);
    const screw = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.8, 1.8, leg * 1.9, 14)), mats.hardware);
    screw.position.set(xScrew, leg * 1.15, -leg * 0.4);
    const lever = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.4, 1.4, 18, 12)), mats.accent);
    lever.rotation.z = Math.PI * 0.5;
    lever.position.set(xScrew, leg * 2.05, -leg * 0.4);
    clampGroup.add(screw, lever);
  }

  // 3. Hinged Folding Leaf + Under-Leaf Truss Rod + Dual Lift Handles
  leafPivot.position.set(0, 0, 1.0);
  const leafPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(W, 3.2, leg * 1.35)), mats.jawSteel);
  leafPlate.position.set(0, -1.6, leg * 0.68);
  leafPlate.castShadow = true;
  addEdges(leafPlate);
  leafPivot.add(leafPlate);

  const leafVert = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(W, leg * 0.85, 3.2)), mats.frame);
  leafVert.position.set(0, -leg * 0.45, leg * 0.14);
  addEdges(leafVert);
  leafPivot.add(leafVert);

  // Under-leaf truss: angle-iron triangular brace with central vertical strut (or tension rod)
  if (braceType === 'angle-iron-truss') {
    const leafBaseY = -3.2;
    const leafApexY = leafBaseY - trussD;
    const leafBraceZ = leg * 0.72;
    trussGroup.add(
      createAngleIronStrut(
        new THREE.Vector3(0, leafBaseY, leafBraceZ),
        new THREE.Vector3(0, leafApexY, leafBraceZ),
        mats.accent
      )
    );
    for (const side of [-1, 1]) {
      trussGroup.add(
        createAngleIronStrut(
          new THREE.Vector3(0, leafApexY, leafBraceZ),
          new THREE.Vector3(side * W * 0.48, leafBaseY, leafBraceZ),
          mats.frame
        )
      );
    }
    const lowerGusset = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(braceLeg * 2.2, braceLeg * 1.4, braceT * 1.4)),
      mats.accent
    );
    lowerGusset.position.set(0, leafApexY + braceLeg * 0.4, leafBraceZ);
    addEdges(lowerGusset);
    trussGroup.add(lowerGusset);
  } else {
    const kingpost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4, trussD, 4)), mats.accent);
    kingpost.position.set(0, -trussD * 0.5 - 2, leg * 0.72);
    trussGroup.add(kingpost);
    for (const side of [-1, 1]) {
      const start = new THREE.Vector3(0, -trussD - 2, leg * 0.72);
      const end = new THREE.Vector3(side * W * 0.48, -3, leg * 0.72);
      const dir = new THREE.Vector3().subVectors(end, start);
      const rodLen = dir.length();
      const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.2, 1.2, rodLen, 12)), mats.hardware);
      rod.position.copy(start).addScaledVector(dir, 0.5);
      rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      trussGroup.add(rod);
    }
  }
  leafPivot.add(trussGroup);

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.8, 1.8, handleL, 14)), mats.hardware);
    arm.rotation.x = Math.PI * 0.5;
    arm.position.set(side * (W * 0.45), -3, leg + handleL * 0.42);
    const grip = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 2.6, 12, 14)), mats.accent);
    grip.rotation.x = Math.PI * 0.5;
    grip.position.set(side * (W * 0.45), -3, leg + handleL * 0.86);
    leafPivot.add(arm, grip);
  }

  // 4. Hinged Two-Segment Test Sheet on Bed (rear clamped + front flange folding with leaf)
  const sheetMesh = new THREE.Group();
  const rearSheet = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W * 0.9, 1.0, leg * 1.1)),
    mats.sheet
  );
  rearSheet.position.set(0, 0.5, -leg * 0.55);
  const frontFlangePivot = new THREE.Group();
  frontFlangePivot.position.set(0, 0.5, 0);
  const frontFlange = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W * 0.9, 1.0, leg * 1.1)),
    mats.sheet
  );
  frontFlange.position.set(0, 0, leg * 0.55);
  frontFlangePivot.add(frontFlange);
  sheetMesh.add(rearSheet, frontFlangePivot);

  root.add(bedGroup, clampGroup, leafPivot, sheetMesh);

  return {
    group: root,
    sheetMesh,
    anim: {
      kind: 'folder',
      upperHousing: clampGroup,
      lowerHousing: bedGroup,
      fabPivotA: leafPivot,
      fabPivotB: frontFlangePivot,
      fabExtraGroup: trussGroup,
      springs: [],
      maxStrokeMm: 100,
      maxSlideMm: 0,
      baseYOffsetMm: 0,
      upperRestY: 0,
      lowerRestY: 0,
    },
  };
}

function sampleChainStadiumPoint(
  u: number,
  span: number,
  sprR: number,
  perimeter: number
): { x: number; y: number; angle: number } {
  const halfSpan = span * 0.5;
  const arcLen = Math.PI * sprR;
  let d = ((u % perimeter) + perimeter) % perimeter;

  if (d < span) {
    return { x: -halfSpan + d, y: sprR, angle: 0 };
  }
  d -= span;
  if (d < arcLen) {
    const theta = Math.PI * 0.5 - d / sprR;
    return {
      x: halfSpan + Math.cos(theta) * sprR,
      y: Math.sin(theta) * sprR,
      angle: theta - Math.PI * 0.5,
    };
  }
  d -= arcLen;
  if (d < span) {
    return { x: halfSpan - d, y: -sprR, angle: Math.PI };
  }
  d -= span;
  const theta = -Math.PI * 0.5 - d / sprR;
  return {
    x: -halfSpan + Math.cos(theta) * sprR,
    y: Math.sin(theta) * sprR,
    angle: theta - Math.PI * 0.5,
  };
}

function updateRollerChainInstances(
  chain: NonNullable<NonNullable<AnimatedCartridgeRefs['rollerDrive']>['chain']>,
  phase: number
): void {
  const { rollers, plates, linkCount, span, sprR, perimeter } = chain;
  const pitch = perimeter / linkCount;
  for (let i = 0; i < linkCount; i++) {
    const uRoller = i * pitch + phase;
    const pr = sampleChainStadiumPoint(uRoller, span, sprR, perimeter);
    _chainDummy.position.set(pr.x, pr.y, 0);
    _chainDummy.rotation.set(0, 0, pr.angle);
    _chainDummy.scale.set(1, 1, 1);
    _chainDummy.updateMatrix();
    rollers.setMatrixAt(i, _chainDummy.matrix);

    const uPlate = uRoller + pitch * 0.5;
    const pp = sampleChainStadiumPoint(uPlate, span, sprR, perimeter);
    _chainDummy.position.set(pp.x, pp.y, 0);
    _chainDummy.rotation.set(0, 0, pp.angle);
    _chainDummy.scale.set(1, 1, i % 2 === 0 ? 1.12 : 0.78);
    _chainDummy.updateMatrix();
    plates.setMatrixAt(i, _chainDummy.matrix);
  }
  rollers.instanceMatrix.needsUpdate = true;
  plates.instanceMatrix.needsUpdate = true;
}

function buildRingRollerAssembly(
  input: ToolMakingInput,
  result: ToolMakingResult,
  toMm: number,
  mats: {
    cheek: THREE.MeshStandardMaterial;
    rolls: THREE.MeshStandardMaterial;
    shaft: THREE.MeshStandardMaterial;
    bearing: THREE.MeshStandardMaterial;
    accent: THREE.MeshStandardMaterial;
    sheet: THREE.MeshStandardMaterial;
    edgeLine: THREE.LineBasicMaterial;
  },
  disposables: { geometries: THREE.BufferGeometry[] }
): { group: THREE.Group; anim: AnimatedCartridgeRefs; sheetMesh: THREE.Mesh } {
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.geometries.push(g);
    return g;
  };
  const addEdges = (mesh: THREE.Mesh, threshold = 26) => {
    mesh.add(new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(mesh.geometry, threshold)), mats.edgeLine));
  };

  const rs = result.ringRollerSummary;
  const spanMm = (rs?.lowerRollSpan ?? 200) * toMm;
  const rollOD = (rs?.rollOD ?? 70) * toMm;
  const shaftDia = (rs?.shaftDia ?? 25) * toMm;
  const workW = (input.rollerWorkWidth ?? 40) * toMm;
  const sc = Math.min(0.46, 120 / Math.max(180, spanMm));

  const span = spanMm * sc;
  const rollR = rollOD * 0.5 * sc;
  const shaftR = shaftDia * 0.5 * sc;
  const rollW = Math.max(18, (workW + 14) * sc);
  const cheekW = span + rollR * 2.8;
  const cheekT = 5.5;
  const cheekZ = rollW * 0.5 + 8;

  const upperRestY = rollR * 2 + 5;
  const cheekBotY = -rollR * 1.65;
  // Low outer shoulders stay well below the top of the lower rolls so rolled rings sweep freely upward
  const shoulderTopY = rollR * 0.55;
  // Narrow central guide tower ONLY houses the vertical pinch roll slide & bolted Acme nut bridge
  const towerHalfW = Math.max(shaftR * 2.3, rollR * 0.68);
  const flareHalfW = Math.min(span * 0.38, towerHalfW + rollR * 0.45);
  const towerTopY = upperRestY + shaftR * 2.4 + 12;

  const root = new THREE.Group();
  const frameGroup = new THREE.Group(); // lowerHousing (Ghost cheek plates!)
  const frontCheekGroup = new THREE.Group();
  const topPinchGroup = new THREE.Group(); // upperHousing
  const lowerRollL = new THREE.Group();
  const lowerRollR = new THREE.Group();
  const crankGroup = new THREE.Group();

  // Heavy Base Plate
  const basePlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(cheekW + 18, 6, cheekZ * 2.4)), mats.cheek);
  basePlate.position.set(0, cheekBotY - 3, 0);
  addEdges(basePlate);
  frameGroup.add(basePlate);

  // Open-Top Stepped / Inverted-T Cheek Plate Geometry (wide open over left/right lower rolls + central vertical slide slot)
  const makeCheekPlateGeo = () => {
    const halfW = cheekW * 0.5;
    const ch = 4; // corner chamfer
    const shape = new THREE.Shape();
    shape.moveTo(-halfW + ch, cheekBotY);
    shape.lineTo(halfW - ch, cheekBotY);
    shape.lineTo(halfW, cheekBotY + ch);
    shape.lineTo(halfW, shoulderTopY - ch);
    shape.lineTo(halfW - ch, shoulderTopY);
    shape.lineTo(flareHalfW, shoulderTopY);
    shape.lineTo(towerHalfW, shoulderTopY + rollR * 0.65);
    shape.lineTo(towerHalfW, towerTopY);
    shape.lineTo(-towerHalfW, towerTopY);
    shape.lineTo(-towerHalfW, shoulderTopY + rollR * 0.65);
    shape.lineTo(-flareHalfW, shoulderTopY);
    shape.lineTo(-halfW + ch, shoulderTopY);
    shape.lineTo(-halfW, shoulderTopY - ch);
    shape.lineTo(-halfW, cheekBotY + ch);
    shape.closePath();

    // Central vertical guide slot for the upper pinch roll shaft
    const slotHalfW = Math.max(shaftR * 1.08, 3.2);
    const slotBotY = Math.max(shoulderTopY + 2, upperRestY - rollR * 0.75);
    const slotTopY = towerTopY - 7;
    if (slotTopY > slotBotY + 4 && slotHalfW < towerHalfW - 2.5) {
      const slotHole = new THREE.Path();
      slotHole.moveTo(-slotHalfW, slotBotY);
      slotHole.lineTo(slotHalfW, slotBotY);
      slotHole.lineTo(slotHalfW, slotTopY);
      slotHole.lineTo(-slotHalfW, slotTopY);
      slotHole.closePath();
      shape.holes.push(slotHole);
    }

    const geo = new THREE.ExtrudeGeometry(shape, { depth: cheekT, bevelEnabled: false });
    geo.translate(0, 0, -cheekT * 0.5);
    return trackGeo(geo);
  };

  const cheekGeo = makeCheekPlateGeo();
  const rearCheek = new THREE.Mesh(cheekGeo, mats.cheek);
  rearCheek.position.set(0, 0, -cheekZ);
  addEdges(rearCheek);
  frameGroup.add(rearCheek);

  const frontCheek = new THREE.Mesh(cheekGeo, mats.cheek);
  frontCheek.position.set(0, 0, cheekZ);
  addEdges(frontCheek);
  frontCheekGroup.add(frontCheek);
  frameGroup.add(frontCheekGroup);

  // Lower Tie Spacers between cheek plates (below the roll zone so the top stays completely unobstructed)
  for (const sx of [-cheekW * 0.42, cheekW * 0.42]) {
    const tieBar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(3.2, 3.2, cheekZ * 2 - cheekT, 14)),
      mats.shaft
    );
    tieBar.rotation.x = Math.PI * 0.5;
    tieBar.position.set(sx, cheekBotY + 6, 0);
    frameGroup.add(tieBar);
  }

  // Front drive plane Z sits cleanly outboard of the front flange bearings so the entire drive train is unobstructed and visible
  const driveType = input.rollerDriveType ?? 'chain-coupled';
  const profileMode = input.rollerProfileMode ?? 'flat-bar-rod';
  const driveZ = cheekZ + cheekT * 0.5 + 9.5;
  const crankZ = driveZ + 8.5;

  // Procedural Toothed Sprocket / Spur Gear Geometry Builder
  const makeToothedWheelGeo = (
    teeth: number,
    pitchR: number,
    thick: number,
    boreR: number,
    isSprocket: boolean
  ) => {
    const shape = new THREE.Shape();
    const dA = (Math.PI * 2) / teeth;
    const rTip = isSprocket ? pitchR * 1.08 : pitchR + (2 * pitchR / teeth) * 0.82;
    const rRoot = Math.max(
      boreR + 2.0,
      isSprocket ? pitchR * 0.83 : pitchR - (2 * pitchR / teeth) * 1.05
    );

    for (let i = 0; i < teeth; i++) {
      const a = i * dA;
      if (isSprocket) {
        // Concave roller-chain sprocket gullet + tapered tooth
        const a0 = a - dA * 0.46;
        const a1 = a - dA * 0.25;
        const a2 = a - dA * 0.11;
        const a3 = a + dA * 0.11;
        const a4 = a + dA * 0.25;
        const a5 = a + dA * 0.46;
        const pts: [number, number][] = [
          [Math.cos(a0) * rRoot, Math.sin(a0) * rRoot],
          [Math.cos(a1) * (rRoot + (pitchR - rRoot) * 0.65), Math.sin(a1) * (rRoot + (pitchR - rRoot) * 0.65)],
          [Math.cos(a2) * rTip, Math.sin(a2) * rTip],
          [Math.cos(a3) * rTip, Math.sin(a3) * rTip],
          [Math.cos(a4) * (rRoot + (pitchR - rRoot) * 0.65), Math.sin(a4) * (rRoot + (pitchR - rRoot) * 0.65)],
          [Math.cos(a5) * rRoot, Math.sin(a5) * rRoot],
        ];
        if (i === 0) shape.moveTo(pts[0][0], pts[0][1]);
        else shape.lineTo(pts[0][0], pts[0][1]);
        for (let p = 1; p < pts.length; p++) shape.lineTo(pts[p][0], pts[p][1]);
      } else {
        // Mod-3 involute-profile spur gear tooth centered strictly at angle i * dA
        const a0 = a - dA * 0.31;
        const a1 = a - dA * 0.22;
        const a2 = a - dA * 0.13;
        const a3 = a + dA * 0.13;
        const a4 = a + dA * 0.22;
        const a5 = a + dA * 0.31;
        const pts: [number, number][] = [
          [Math.cos(a0) * rRoot, Math.sin(a0) * rRoot],
          [Math.cos(a1) * pitchR, Math.sin(a1) * pitchR],
          [Math.cos(a2) * rTip, Math.sin(a2) * rTip],
          [Math.cos(a3) * rTip, Math.sin(a3) * rTip],
          [Math.cos(a4) * pitchR, Math.sin(a4) * pitchR],
          [Math.cos(a5) * rRoot, Math.sin(a5) * rRoot],
        ];
        if (i === 0) shape.moveTo(pts[0][0], pts[0][1]);
        else shape.lineTo(pts[0][0], pts[0][1]);
        for (let p = 1; p < pts.length; p++) shape.lineTo(pts[p][0], pts[p][1]);
      }
    }
    shape.closePath();

    // Central shaft bore
    const boreHole = new THREE.Path();
    boreHole.absarc(0, 0, Math.max(2, boreR), 0, Math.PI * 2, true);
    shape.holes.push(boreHole);

    // Machined lightening holes around the web when diameter permits
    const webMidR = (boreR + rRoot) * 0.52;
    const holeR = (rRoot - boreR) * 0.21;
    if (holeR >= 1.8 && webMidR > boreR + holeR + 1.5) {
      const holeCount = isSprocket ? 4 : 5;
      for (let h = 0; h < holeCount; h++) {
        const ha = (h / holeCount) * Math.PI * 2;
        const wh = new THREE.Path();
        wh.absarc(Math.cos(ha) * webMidR, Math.sin(ha) * webMidR, holeR, 0, Math.PI * 2, true);
        shape.holes.push(wh);
      }
    }

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: thick,
      bevelEnabled: true,
      bevelThickness: 0.3,
      bevelSize: 0.22,
      bevelSegments: 1,
    });
    geo.translate(0, 0, -thick * 0.5);
    return trackGeo(geo);
  };

  // Helper to build a single work roll + shaft centered at local (0, 0, 0) so rotation.z spins cleanly in place
  const makeRollSet = (role: 'lower-left' | 'lower-right' | 'upper') => {
    const rGroup = new THREE.Group();

    if (profileMode === 'flat-bar-rod') {
      const rollMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rollR, rollR, rollW, 32)), mats.rolls);
      rollMesh.rotation.x = Math.PI * 0.5;
      rollMesh.castShadow = true;
      addEdges(rollMesh, 30);
      rGroup.add(rollMesh);
      // Side guide collars for flat bar tracking
      for (const cz of [-rollW * 0.44, rollW * 0.44]) {
        const collar = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(rollR * 1.07, rollR * 1.07, 2.6, 28)),
          mats.bearing
        );
        collar.rotation.x = Math.PI * 0.5;
        collar.position.z = cz;
        addEdges(collar, 30);
        rGroup.add(collar);
      }
    } else {
      // Grooved split-die rollers for square or round tube forming
      const grooveW = rollW * 0.52;
      const flangeW = (rollW - grooveW) * 0.5;
      const grooveCore = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(rollR * 0.78, rollR * 0.78, grooveW, 32)),
        mats.rolls
      );
      grooveCore.rotation.x = Math.PI * 0.5;
      grooveCore.castShadow = true;
      rGroup.add(grooveCore);
      for (const fz of [-(grooveW + flangeW) * 0.5, (grooveW + flangeW) * 0.5]) {
        const flange = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(rollR * 1.05, rollR * 1.05, flangeW, 32)),
          mats.rolls
        );
        flange.rotation.x = Math.PI * 0.5;
        flange.position.z = fz;
        flange.castShadow = true;
        addEdges(flange, 30);
        rGroup.add(flange);
      }
    }

    // Visual keyway/index bar on roll face so rotation is immediately readable during animation
    const indexKey = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(shaftR * 0.65, rollR * 0.45, rollW + 1.4)),
      mats.accent
    );
    indexKey.position.set(0, shaftR + rollR * 0.22, 0);
    rGroup.add(indexKey);

    // Shaft length tailored to role (left shaft extends to hand crank; right extends through front sprocket/gear)
    const zBack = -cheekZ - cheekT * 0.5 - 5.5;
    const zFront =
      role === 'lower-left'
        ? crankZ + 3.5
        : role === 'lower-right'
          ? driveZ + 4.5
          : cheekZ + cheekT * 0.5 + 5.5;
    const shaftLen = zFront - zBack;
    const shaftMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(shaftR, shaftR, shaftLen, 20)),
      mats.shaft
    );
    shaftMesh.rotation.x = Math.PI * 0.5;
    shaftMesh.position.z = (zBack + zFront) * 0.5;
    rGroup.add(shaftMesh);

    return rGroup;
  };

  // Position lowerRollL & lowerRollR at their true shaft axes so rotation.z spins each roll in place!
  lowerRollL.position.set(-span * 0.5, 0, 0);
  lowerRollR.position.set(span * 0.5, 0, 0);
  lowerRollL.add(makeRollSet('lower-left'));
  lowerRollR.add(makeRollSet('lower-right'));
  root.add(lowerRollL, lowerRollR);

  // Flange Bearing Housings on cheek plates for lower drive rolls (rear & front)
  for (const sx of [-span * 0.5, span * 0.5]) {
    const rearBrg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(shaftR * 3.8, shaftR * 3.8, 4)), mats.bearing);
    rearBrg.position.set(sx, 0, -cheekZ - cheekT * 0.5 - 2);
    addEdges(rearBrg);
    frameGroup.add(rearBrg);

    const frontBrg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(shaftR * 3.8, shaftR * 3.8, 4)), mats.bearing);
    frontBrg.position.set(sx, 0, cheekZ + cheekT * 0.5 + 2);
    addEdges(frontBrg);
    frontCheekGroup.add(frontBrg);
  }

  // Front Synchronized Drive Mechanism Group (Toothed Sprockets + Articulated Roller Chain + Tensioner, OR Meshing 3-Gear Spur Train)
  const driveGroup = new THREE.Group();
  driveGroup.position.set(0, 0, driveZ);
  const leftWheelGroup = new THREE.Group();
  leftWheelGroup.position.set(-span * 0.5, 0, 0);
  const rightWheelGroup = new THREE.Group();
  rightWheelGroup.position.set(span * 0.5, 0, 0);
  const idlerWheelGroup = new THREE.Group();

  let idlerRatio = 1;
  let idlerBaseAngle = 0;
  let chainAnimRef: NonNullable<AnimatedCartridgeRefs['rollerDrive']>['chain'];

  const addWheelHubDetail = (wheelGrp: THREE.Group, hubR: number, thick: number) => {
    const hub = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(hubR, hubR, thick + 3.2, 18)),
      mats.shaft
    );
    hub.rotation.x = Math.PI * 0.5;
    addEdges(hub, 32);
    const keyTab = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(Math.max(1.8, shaftR * 0.42), Math.max(2.0, shaftR * 0.42), thick + 3.6)),
      mats.bearing
    );
    keyTab.position.set(0, shaftR * 0.95, 0);
    const capBolt = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(Math.max(1.8, shaftR * 0.45), Math.max(1.8, shaftR * 0.45), 2.2, 6)),
      mats.bearing
    );
    capBolt.rotation.x = Math.PI * 0.5;
    capBolt.position.z = thick * 0.5 + 2.2;
    wheelGrp.add(hub, keyTab, capBolt);
  };

  if (driveType === 'chain-coupled') {
    // 2× 15T ANSI #40 Sprockets + Articulated Roller Chain + Slotted Tensioner Idler Sprocket
    const sprTeeth = 15;
    const idlerTeeth = 10;
    const sprR = Math.min(rollR * 0.78, span * 0.26);
    const sprThick = 3.2;
    const idlerR = Math.max(5.0, Math.min(sprR * 0.52, (-cheekBotY - sprR - 1.5) * 0.48));
    idlerRatio = sprR / idlerR;

    const sprGeo = makeToothedWheelGeo(sprTeeth, sprR, sprThick, shaftR * 0.95, true);
    const sprL = new THREE.Mesh(sprGeo, mats.accent);
    addEdges(sprL, 32);
    leftWheelGroup.add(sprL);
    addWheelHubDetail(leftWheelGroup, shaftR * 1.45, sprThick);

    const sprRMesh = new THREE.Mesh(sprGeo, mats.accent);
    addEdges(sprRMesh, 32);
    rightWheelGroup.add(sprRMesh);
    addWheelHubDetail(rightWheelGroup, shaftR * 1.45, sprThick);

    // Adjustable Tensioner Idler Sprocket + Slotted Bracket below the bottom chain run
    const idlerY = -sprR - idlerR + 0.5;
    idlerWheelGroup.position.set(0, idlerY, 0);
    const idlerGeo = makeToothedWheelGeo(idlerTeeth, idlerR, sprThick, Math.max(2.2, shaftR * 0.5), true);
    const idlerMesh = new THREE.Mesh(idlerGeo, mats.accent);
    addEdges(idlerMesh, 32);
    const idlerPin = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(Math.max(2.2, shaftR * 0.48), Math.max(2.2, shaftR * 0.48), 9.5, 14)),
      mats.shaft
    );
    idlerPin.rotation.x = Math.PI * 0.5;
    idlerPin.position.z = -3.2;
    idlerWheelGroup.add(idlerMesh, idlerPin);

    // Slotted tensioner mounting bracket anchored back toward the front cheek plate
    const tensionerBracket = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(8, idlerR * 2.2 + 8, 3.2)),
      mats.bearing
    );
    tensionerBracket.position.set(0, idlerY + 4, -5.2);
    addEdges(tensionerBracket);
    driveGroup.add(tensionerBracket);

    // Articulated Roller Chain Loop (InstancedMesh rollers + alternating figure-8 side link plates)
    const perimeter = 2 * span + 2 * Math.PI * sprR;
    const toothPitch = (2 * Math.PI * sprR) / sprTeeth;
    const linkCount = Math.max(24, Math.round(perimeter / toothPitch) & ~1);
    const linkPitch = perimeter / linkCount;

    const rollerGeo = trackGeo(new THREE.CylinderGeometry(linkPitch * 0.27, linkPitch * 0.27, sprThick + 2.4, 10));
    rollerGeo.rotateX(Math.PI * 0.5);
    const chainRollers = new THREE.InstancedMesh(rollerGeo, mats.shaft, linkCount);
    chainRollers.frustumCulled = false;

    const plateGeo = trackGeo(new THREE.BoxGeometry(linkPitch * 1.08, linkPitch * 0.62, sprThick + 1.8));
    const chainPlates = new THREE.InstancedMesh(plateGeo, mats.bearing, linkCount);
    chainPlates.frustumCulled = false;

    chainAnimRef = {
      rollers: chainRollers,
      plates: chainPlates,
      linkCount,
      span,
      sprR,
      perimeter,
    };
    updateRollerChainInstances(chainAnimRef, 0);
    driveGroup.add(chainRollers, chainPlates);
  } else {
    // 3-Gear Meshing Mod-3 Spur Gear Train (Left 18T Drive <-> Center 16T Idler <-> Right 18T Drive)
    const zDrive = 18;
    const zIdler = 16;
    const moduleUnit = span / (zDrive + zIdler);
    const rDrive = moduleUnit * zDrive * 0.5;
    const rIdler = moduleUnit * zIdler * 0.5;
    const gearThick = 4.6;
    idlerRatio = zDrive / zIdler;
    idlerBaseAngle = Math.PI / zIdler;

    const driveGearGeo = makeToothedWheelGeo(zDrive, rDrive, gearThick, shaftR * 0.95, false);
    const leftGear = new THREE.Mesh(driveGearGeo, mats.accent);
    addEdges(leftGear, 32);
    leftWheelGroup.add(leftGear);
    addWheelHubDetail(leftWheelGroup, shaftR * 1.5, gearThick);

    const rightGear = new THREE.Mesh(driveGearGeo, mats.accent);
    addEdges(rightGear, 32);
    rightWheelGroup.add(rightGear);
    addWheelHubDetail(rightWheelGroup, shaftR * 1.5, gearThick);

    // Center Meshing Idler Gear on fixed hardened stub shaft mounted to front cheek plate
    idlerWheelGroup.position.set(0, 0, 0);
    idlerWheelGroup.rotation.z = idlerBaseAngle;
    const idlerGearGeo = makeToothedWheelGeo(zIdler, rIdler, gearThick, shaftR * 0.78, false);
    const idlerGear = new THREE.Mesh(idlerGearGeo, mats.rolls);
    addEdges(idlerGear, 32);
    idlerWheelGroup.add(idlerGear);
    addWheelHubDetail(idlerWheelGroup, shaftR * 1.25, gearThick);

    // Idler stub shaft boss bridging back to front cheek plate
    const idlerBoss = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(shaftR * 1.1, shaftR * 1.3, 8.5, 16)),
      mats.bearing
    );
    idlerBoss.rotation.x = Math.PI * 0.5;
    idlerBoss.position.set(0, 0, -5.0);
    addEdges(idlerBoss, 30);
    driveGroup.add(idlerBoss);
  }

  driveGroup.add(leftWheelGroup, rightWheelGroup, idlerWheelGroup);
  root.add(driveGroup);

  // Hand Crank on extended front-left drive shaft (outboard of left sprocket/gear)
  crankGroup.position.set(-span * 0.5, 0, crankZ);
  const crankHub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(shaftR * 1.35, shaftR * 1.35, 5.5, 18)), mats.bearing);
  crankHub.rotation.x = Math.PI * 0.5;
  addEdges(crankHub, 30);
  const crankArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7, 36, 4)), mats.accent);
  crankArm.position.set(0, 16, 0);
  addEdges(crankArm);
  const crankKnob = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.2, 16, 16)), mats.shaft);
  crankKnob.rotation.x = Math.PI * 0.5;
  crankKnob.position.set(0, 32, 9);
  crankGroup.add(crankHub, crankArm, crankKnob);
  root.add(crankGroup);

  // Compact Bolted Center Acme Nut Bridge (spans ONLY the narrow central tower — open top over both lower rolls!)
  const bridgeW = towerHalfW * 2 + 4;
  const bridgeD = cheekZ * 2 + cheekT + 4;
  const topBridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bridgeW, 6, bridgeD)), mats.bearing);
  topBridge.position.set(0, towerTopY + 3, 0);
  addEdges(topBridge);
  frameGroup.add(topBridge);

  // Bronze Acme Nut Boss + 4 Removable Bridge Bolts
  const acmeNut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.6, 5.6, 7, 16)), mats.accent);
  acmeNut.position.set(0, towerTopY + 7.5, 0);
  addEdges(acmeNut, 32);
  frameGroup.add(acmeNut);

  for (const bx of [-towerHalfW * 0.62, towerHalfW * 0.62]) {
    for (const bz of [-cheekZ, cheekZ]) {
      const boltHead = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.2, 2.2, 2.5, 6)), mats.shaft);
      boltHead.position.set(bx, towerTopY + 7.2, bz);
      frameGroup.add(boltHead);
    }
  }

  // Upper Pinch Roll + Sliding Bearing Blocks + Thrust Yoke + Acme Screw
  const topRollSpinGroup = makeRollSet('upper');
  topPinchGroup.add(topRollSpinGroup);
  topPinchGroup.position.set(0, upperRestY, 0);

  // Twin Sliding Bearing Blocks riding inside the center tower slots
  const blockW = shaftR * 3.2;
  const blockH = shaftR * 3.0;
  for (const sz of [-cheekZ - cheekT * 0.5 - 2, cheekZ + cheekT * 0.5 + 2]) {
    const slideBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(blockW, blockH, 4.5)), mats.bearing);
    slideBlock.position.set(0, 0, sz);
    addEdges(slideBlock);
    topPinchGroup.add(slideBlock);
  }

  // Compact Upper Thrust Yoke Bar linking the sliding blocks to the Acme screw
  const yokeY = blockH * 0.5 + 2.5;
  const thrustYoke = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(blockW * 0.85, 4.5, cheekZ * 2 + cheekT + 9)),
    mats.shaft
  );
  thrustYoke.position.set(0, yokeY, 0);
  addEdges(thrustYoke);
  topPinchGroup.add(thrustYoke);

  // Acme Screw seated on the thrust yoke and threading up through the stationary center nut bridge
  const screwLen = (towerTopY - upperRestY) + 28;
  const acmeScrew = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.2, screwLen, 16)), mats.shaft);
  acmeScrew.position.set(0, yokeY + screwLen * 0.5 + 1.5, 0);
  const screwHandle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.8, 1.8, 30, 12)), mats.accent);
  screwHandle.rotation.z = Math.PI * 0.5;
  screwHandle.position.set(0, yokeY + screwLen + 1.5, 0);
  topPinchGroup.add(acmeScrew, screwHandle);

  // Curved Workpiece Ring Sweeping Cleanly Through the 3 Rolls and Rising Unobstructed Past the Open Shoulders
  const ringR = Math.max(span * 0.9, 64);
  const barT = 3.5;
  const ringCenterY = Math.sqrt(Math.max(100, Math.pow(ringR + rollR, 2) - Math.pow(span * 0.5, 2)));
  const arcShape = new THREE.Shape();
  // 200° arc sweeping up & past both open outer shoulders (clear demonstration of open-top ring capacity)
  const startA = -Math.PI * 1.04;
  const endA = Math.PI * 0.04;
  const segs = 40;
  for (let i = 0; i <= segs; i++) {
    const a = startA + (i / segs) * (endA - startA);
    const px = Math.cos(a) * ringR;
    const py = Math.sin(a) * ringR;
    if (i === 0) arcShape.moveTo(px, py);
    else arcShape.lineTo(px, py);
  }
  for (let i = segs; i >= 0; i--) {
    const a = startA + (i / segs) * (endA - startA);
    arcShape.lineTo(Math.cos(a) * (ringR - barT), Math.sin(a) * (ringR - barT));
  }
  arcShape.closePath();
  const barW = Math.max(6, workW * sc * 0.75);
  const sheetGeo = trackGeo(new THREE.ExtrudeGeometry(arcShape, { depth: barW, bevelEnabled: false }));
  sheetGeo.translate(0, ringCenterY, -barW * 0.5);
  const sheetMesh = new THREE.Mesh(sheetGeo, mats.sheet);

  root.add(frameGroup, topPinchGroup, sheetMesh);

  return {
    group: root,
    sheetMesh,
    anim: {
      kind: 'roller',
      upperHousing: topPinchGroup,
      lowerHousing: frameGroup,
      fabPivotA: crankGroup,
      fabPivotB: lowerRollL,
      fabPivotC: lowerRollR,
      fabExtraGroup: frontCheekGroup,
      rollerDrive: {
        driveGroup,
        driveBaseZ: driveZ,
        leftWheel: leftWheelGroup,
        rightWheel: rightWheelGroup,
        idlerWheel: idlerWheelGroup,
        idlerRatio,
        idlerBaseAngle,
        topRollSpin: topRollSpinGroup,
        chain: chainAnimRef,
      },
      springs: [],
      maxStrokeMm: 10,
      maxSlideMm: 0,
      baseYOffsetMm: 0,
      upperRestY,
      lowerRestY: 0,
    },
  };
}

function buildEnglishWheelAssembly(
  input: ToolMakingInput,
  result: ToolMakingResult,
  toMm: number,
  mats: {
    spine: THREE.MeshStandardMaterial;
    wheelSteel: THREE.MeshStandardMaterial;
    anvilSteel: THREE.MeshStandardMaterial;
    hardware: THREE.MeshStandardMaterial;
    accent: THREE.MeshStandardMaterial;
    sheet: THREE.MeshStandardMaterial;
    edgeLine: THREE.LineBasicMaterial;
  },
  disposables: { geometries: THREE.BufferGeometry[] }
): { group: THREE.Group; anim: AnimatedCartridgeRefs; sheetMesh: THREE.Mesh } {
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.geometries.push(g);
    return g;
  };
  const addEdges = (mesh: THREE.Mesh, threshold = 26) => {
    mesh.add(new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(mesh.geometry, threshold)), mats.edgeLine));
  };

  const ew = result.englishWheelSummary;
  const enabledOpts = ew?.enabledOptions ?? [];
  const activeStation = ew?.activeStation ?? 'standard-crown';
  const hasRotatableYokes = enabledOpts.includes('rotatable-yokes-90');
  const hasCrankFence = enabledOpts.includes('removable-crank-fence');
  const yokeYaw = ew?.yokeIndexed90 ? Math.PI * 0.5 : 0;

  const throatD = ((ew?.throatDepth ?? 600) * toMm) * 0.16;
  const throatH = ((ew?.throatHeight ?? 480) * toMm) * 0.16;
  const spineH = Math.max(12, ((input.wheelSpineSize ?? 100) * toMm) * 0.16);
  const spineW = spineH * 0.55;
  const upperR = Math.max(12, ((ew?.upperWheelDia ?? 180) * toMm * 0.5) * 0.22);
  const anvilR = Math.max(6, upperR * 0.38);
  const wheelW = Math.max(8, ((ew?.upperWheelWidth ?? 50) * toMm) * 0.22);

  const root = new THREE.Group();
  const cframeGroup = new THREE.Group(); // lowerHousing (Ghost frame)
  const upperWheelOrientGroup = new THREE.Group();
  const upperWheelPivot = new THREE.Group();
  const lowerAnvilGroup = new THREE.Group(); // upperHousing
  const lowerAnvilSpin = new THREE.Group();

  const colX = -throatD * 0.5;
  const workX = throatD * 0.5;

  // Welded RHS C-Frame Spine (Vertical Column + Upper Arm + Lower Arm + Gussets)
  const colMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(spineH, throatH + spineH * 2, spineW)),
    mats.spine
  );
  colMesh.position.set(colX, 0, 0);
  addEdges(colMesh);
  cframeGroup.add(colMesh);

  const upperArm = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(throatD + spineH * 0.6, spineH, spineW)),
    mats.spine
  );
  upperArm.position.set(spineH * 0.15, throatH * 0.5 + spineH * 0.5, 0);
  addEdges(upperArm);
  cframeGroup.add(upperArm);

  const lowerArm = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(throatD + spineH * 0.6, spineH, spineW)),
    mats.spine
  );
  lowerArm.position.set(spineH * 0.15, -throatH * 0.5 - spineH * 0.5, 0);
  addEdges(lowerArm);
  cframeGroup.add(lowerArm);

  // Corner Gussets (top & bottom inner corners)
  for (const sy of [-1, 1]) {
    const gShape = new THREE.Shape();
    const gs = spineH * 1.15;
    gShape.moveTo(0, 0);
    gShape.lineTo(gs, 0);
    gShape.lineTo(0, -sy * gs);
    gShape.closePath();
    const gGeo = trackGeo(new THREE.ExtrudeGeometry(gShape, { depth: 3.0, bevelEnabled: false }));
    gGeo.translate(colX + spineH * 0.5, sy * throatH * 0.5, -1.5);
    const gMesh = new THREE.Mesh(gGeo, mats.accent);
    addEdges(gMesh);
    cframeGroup.add(gMesh);
  }

  // Optional 90°-Indexing Upper Turret Collar & Cross-Pin
  const upperForkOrientGroup = new THREE.Group();
  upperForkOrientGroup.position.set(workX, 0, 0);
  upperForkOrientGroup.rotation.y = yokeYaw;
  cframeGroup.add(upperForkOrientGroup);

  if (hasRotatableYokes) {
    const upperTurret = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(spineW * 0.56, spineW * 0.56, 6.2, 24)),
      mats.hardware
    );
    upperTurret.position.set(0, throatH * 0.5 - 2.6, 0);
    addEdges(upperTurret, 30);
    upperForkOrientGroup.add(upperTurret);

    const upperIndexPin = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.4, 1.4, spineW * 1.48, 12)),
      mats.accent
    );
    upperIndexPin.rotation.z = Math.PI * 0.5;
    upperIndexPin.position.set(0, throatH * 0.5 - 2.6, 0);
    upperForkOrientGroup.add(upperIndexPin);
  }

  // Upper Clevis Fork (composite twin cheeks + crown bridge)
  const forkTopY = throatH * 0.5 - (hasRotatableYokes ? 5.6 : 0.4);
  const forkCheekH = upperR * 1.35;
  const forkBridge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(wheelW * 1.25, 3.6, wheelW * 1.48)),
    mats.hardware
  );
  forkBridge.position.set(0, forkTopY - 1.8, 0);
  addEdges(forkBridge);
  upperForkOrientGroup.add(forkBridge);

  for (const sz of [-1, 1]) {
    const cheek = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(wheelW * 0.72, forkCheekH, 3.0)),
      mats.hardware
    );
    cheek.position.set(0, forkTopY - forkCheekH * 0.5 - 1.2, sz * (wheelW * 0.62));
    addEdges(cheek);
    upperForkOrientGroup.add(cheek);
  }

  // Upper Wheel Assembly (Rotates 90° with yokeYaw while spinning cleanly around local Z)
  const upperWheelY = throatH * 0.5 - upperR * 1.25;
  upperWheelOrientGroup.position.set(workX, 0, 0);
  upperWheelOrientGroup.rotation.y = yokeYaw;
  upperWheelPivot.position.set(0, upperWheelY, 0);
  upperWheelOrientGroup.add(upperWheelPivot);

  const addSpacers = (parent: THREE.Group, wheelSpan: number, radius: number) => {
    const spacerW = Math.max(1.5, (wheelW - wheelSpan) * 0.48);
    const offsetZ = wheelSpan * 0.5 + spacerW * 0.5;
    for (const sz of [-1, 1]) {
      const sp = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(radius, radius, spacerW, 20)),
        mats.hardware
      );
      sp.rotation.x = Math.PI * 0.5;
      sp.position.z = sz * offsetZ;
      parent.add(sp);
    }
  };

  if (activeStation === 'tipping-flange') {
    const tipW = wheelW * 0.30;
    const tipDisc = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(upperR * 1.02, upperR * 1.02, tipW, 36)),
      mats.wheelSteel
    );
    tipDisc.rotation.x = Math.PI * 0.5;
    tipDisc.castShadow = true;
    addEdges(tipDisc, 32);
    upperWheelPivot.add(tipDisc);
    addSpacers(upperWheelPivot, tipW, upperR * 0.36);
  } else if (activeStation === 'step-joggle') {
    const halfW = wheelW * 0.49;
    const leftStep = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(upperR, upperR, halfW, 36)),
      mats.wheelSteel
    );
    leftStep.rotation.x = Math.PI * 0.5;
    leftStep.position.z = -halfW * 0.5;
    addEdges(leftStep, 32);
    const rightStep = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(upperR * 0.90, upperR * 0.90, halfW, 36)),
      mats.anvilSteel
    );
    rightStep.rotation.x = Math.PI * 0.5;
    rightStep.position.z = halfW * 0.5;
    addEdges(rightStep, 32);
    upperWheelPivot.add(leftStep, rightStep);
  } else if (activeStation === 'bead-swage') {
    const dieW = wheelW * 0.54;
    const body = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(upperR * 0.94, upperR * 0.94, dieW, 32)),
      mats.wheelSteel
    );
    body.rotation.x = Math.PI * 0.5;
    addEdges(body, 32);
    const beadRib = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(upperR * 0.96, Math.max(1.8, dieW * 0.22), 14, 36)),
      mats.anvilSteel
    );
    upperWheelPivot.add(body, beadRib);
    addSpacers(upperWheelPivot, dieW, upperR * 0.36);
  } else if (activeStation === 'narrow-reverse') {
    const narrowW = wheelW * 0.40;
    const narrowWheel = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(upperR, upperR, narrowW, 36)),
      mats.wheelSteel
    );
    narrowWheel.rotation.x = Math.PI * 0.5;
    narrowWheel.castShadow = true;
    addEdges(narrowWheel, 32);
    upperWheelPivot.add(narrowWheel);
    addSpacers(upperWheelPivot, narrowW, upperR * 0.36);
  } else {
    const uWheel = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(upperR, upperR, wheelW, 36)),
      mats.wheelSteel
    );
    uWheel.rotation.x = Math.PI * 0.5;
    uWheel.castShadow = true;
    addEdges(uWheel, 32);
    upperWheelPivot.add(uWheel);
  }

  const uAxleLen = hasCrankFence ? wheelW * 2.05 : wheelW * 1.6;
  const uAxle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(3.2, 3.2, uAxleLen, 16)),
    mats.hardware
  );
  uAxle.rotation.x = Math.PI * 0.5;
  if (hasCrankFence) {
    uAxle.position.z = wheelW * 0.16;
  }
  upperWheelPivot.add(uAxle);

  // Optional Removable Upper Crank Handle (spins with upperWheelPivot)
  if (hasCrankFence) {
    const crankZ = wheelW * 1.12;
    const crankLen = upperR * 1.25;
    const crankHub = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(5.0, 5.0, 4.2, 18)),
      mats.hardware
    );
    crankHub.rotation.x = Math.PI * 0.5;
    crankHub.position.set(0, 0, crankZ);
    addEdges(crankHub, 30);

    const crankArm = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(crankLen, 4.6, 2.8)),
      mats.hardware
    );
    crankArm.position.set(crankLen * 0.5, 0, crankZ + 2.2);
    addEdges(crankArm);

    const crankKnob = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.6, 2.3, 12.5, 16)),
      mats.accent
    );
    crankKnob.rotation.x = Math.PI * 0.5;
    crankKnob.position.set(crankLen - 1.5, 0, crankZ + 8.5);
    addEdges(crankKnob, 30);

    upperWheelPivot.add(crankHub, crankArm, crankKnob);
  }

  // Lower Jackscrew Sleeve + Slider + Quick-Release Yoke + Lower Anvil + Handwheel
  const jackSleeve = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(spineW * 0.95, throatH * 0.42, spineW * 0.95)),
    mats.hardware
  );
  jackSleeve.position.set(workX, -throatH * 0.35, 0);
  addEdges(jackSleeve);
  cframeGroup.add(jackSleeve);

  const anvilRestY = upperWheelY - upperR - anvilR - 2.2;
  lowerAnvilGroup.position.set(workX, anvilRestY, 0);
  lowerAnvilGroup.rotation.y = yokeYaw;

  const anvilYoke = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(anvilR * 2.2, anvilR * 2.0, wheelW * 1.35)),
    mats.hardware
  );
  anvilYoke.position.set(0, -anvilR * 1.1, 0);
  addEdges(anvilYoke);
  lowerAnvilGroup.add(anvilYoke);

  if (hasRotatableYokes) {
    const lowerTurret = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(spineW * 0.52, spineW * 0.52, 5.5, 24)),
      mats.hardware
    );
    lowerTurret.position.set(0, -anvilR * 2.25, 0);
    addEdges(lowerTurret, 30);
    const lowerIndexPin = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.35, 1.35, spineW * 1.35, 12)),
      mats.accent
    );
    lowerIndexPin.rotation.z = Math.PI * 0.5;
    lowerIndexPin.position.set(0, -anvilR * 2.25, 0);
    lowerAnvilGroup.add(lowerTurret, lowerIndexPin);
  }

  // Lower Anvil Roller geometry per active station
  if (activeStation === 'urethane-soft' || activeStation === 'tipping-flange') {
    const core = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(anvilR * 0.65, anvilR * 0.65, wheelW * 1.02, 24)),
      mats.anvilSteel
    );
    core.rotation.x = Math.PI * 0.5;
    const sleeve = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(anvilR * 1.02, anvilR * 1.02, wheelW * 0.96, 28)),
      mats.accent
    );
    sleeve.rotation.x = Math.PI * 0.5;
    addEdges(sleeve, 32);
    lowerAnvilSpin.add(core, sleeve);
  } else if (activeStation === 'step-joggle') {
    const halfW = wheelW * 0.49;
    const lowHalf = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(anvilR * 0.88, anvilR * 0.88, halfW, 28)),
      mats.anvilSteel
    );
    lowHalf.rotation.x = Math.PI * 0.5;
    lowHalf.position.z = -halfW * 0.5;
    addEdges(lowHalf, 30);
    const highHalf = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(anvilR * 1.12, anvilR * 1.12, halfW, 28)),
      mats.wheelSteel
    );
    highHalf.rotation.x = Math.PI * 0.5;
    highHalf.position.z = halfW * 0.5;
    addEdges(highHalf, 30);
    lowerAnvilSpin.add(lowHalf, highHalf);
  } else if (activeStation === 'bead-swage') {
    const dieW = wheelW * 0.54;
    const grooveCore = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(anvilR * 0.80, anvilR * 0.80, dieW, 28)),
      mats.hardware
    );
    grooveCore.rotation.x = Math.PI * 0.5;
    lowerAnvilSpin.add(grooveCore);
    for (const sz of [-1, 1]) {
      const rim = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(anvilR * 1.08, anvilR * 1.08, dieW * 0.28, 28)),
        mats.anvilSteel
      );
      rim.rotation.x = Math.PI * 0.5;
      rim.position.z = sz * (dieW * 0.36);
      addEdges(rim, 30);
      lowerAnvilSpin.add(rim);
    }
    addSpacers(lowerAnvilSpin, dieW, anvilR * 0.42);
  } else if (activeStation === 'narrow-reverse') {
    const narrowW = wheelW * 0.48;
    const tightAnvil = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(anvilR * 0.96, anvilR * 0.96, narrowW, 28)),
      mats.anvilSteel
    );
    tightAnvil.rotation.x = Math.PI * 0.5;
    addEdges(tightAnvil, 30);
    lowerAnvilSpin.add(tightAnvil);
    addSpacers(lowerAnvilSpin, narrowW, anvilR * 0.42);
  } else {
    const lWheel = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(anvilR, anvilR, wheelW, 28)),
      mats.anvilSteel
    );
    lWheel.rotation.x = Math.PI * 0.5;
    addEdges(lWheel, 30);
    lowerAnvilSpin.add(lWheel);
  }
  lowerAnvilGroup.add(lowerAnvilSpin);

  // Optional Adjustable Depth Fence mounted to Lower Yoke
  if (hasCrankFence) {
    const fenceRail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(anvilR * 2.1, 2.8, wheelW * 2.25)),
      mats.hardware
    );
    fenceRail.position.set(-anvilR * 0.55, -anvilR * 0.72, -wheelW * 0.82);
    addEdges(fenceRail);

    const fenceGuidePlate = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(anvilR * 2.6, anvilR * 1.45, 2.2)),
      mats.accent
    );
    fenceGuidePlate.position.set(-anvilR * 0.3, anvilR * 0.45, -wheelW * 1.25);
    addEdges(fenceGuidePlate);

    const fenceThumb = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.2, 2.2, 5.0, 14)),
      mats.wheelSteel
    );
    fenceThumb.rotation.x = Math.PI * 0.5;
    fenceThumb.position.set(-anvilR * 0.55, -anvilR * 0.72, -wheelW * 1.65);

    lowerAnvilGroup.add(fenceRail, fenceGuidePlate, fenceThumb);
  }

  const handWheel = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(11, 1.8, 10, 24)),
    mats.accent
  );
  handWheel.rotation.x = Math.PI * 0.5;
  handWheel.position.set(0, -throatH * 0.32, 0);
  lowerAnvilGroup.add(handWheel);

  // Base 5 Lower Anvil Wheels racked along rear column face
  for (let i = 0; i < 5; i++) {
    const spare = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(anvilR * 0.85, anvilR * 0.85, wheelW * 0.8, 20)),
      mats.anvilSteel
    );
    spare.rotation.z = Math.PI * 0.5;
    spare.position.set(colX - spineH * 0.65, -throatH * 0.3 + i * (anvilR * 2.2), 0);
    cframeGroup.add(spare);
  }

  // Additional Auxiliary Roller Rack on side of column for selected wheel kits
  const auxRackOptions = enabledOpts.filter(
    (id) => id !== 'rotatable-yokes-90' && id !== 'removable-crank-fence'
  );
  if (auxRackOptions.length > 0) {
    const rackBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.8, Math.min(throatH * 0.9, auxRackOptions.length * anvilR * 2.1 + 8), 3.6)),
      mats.hardware
    );
    rackBar.position.set(colX, 0, spineW * 0.55);
    cframeGroup.add(rackBar);

    const visibleCount = Math.min(6, auxRackOptions.length);
    for (let i = 0; i < visibleCount; i++) {
      const optId = auxRackOptions[i];
      const isUrethane = optId === 'urethane-soft-anvil' || optId === 'tipping-flange-set' || optId === 'bodyline-creaser';
      const auxRoller = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(anvilR * 0.78, anvilR * 0.78, wheelW * 0.68, 18)),
        isUrethane ? mats.accent : mats.wheelSteel
      );
      auxRoller.rotation.x = Math.PI * 0.5;
      auxRoller.position.set(
        colX,
        -throatH * 0.32 + i * (anvilR * 2.05),
        spineW * 0.55 + wheelW * 0.45
      );
      cframeGroup.add(auxRoller);
    }
  }

  // Translucent Domed Panel Sheet between wheels
  const sheetMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(throatD * 0.72, 1.4, throatD * 0.65)),
    mats.sheet
  );
  sheetMesh.position.set(workX - 8, upperWheelY - upperR - 1.1, 0);

  root.add(cframeGroup, upperWheelOrientGroup, lowerAnvilGroup, sheetMesh);

  return {
    group: root,
    sheetMesh,
    anim: {
      kind: 'wheel',
      upperHousing: lowerAnvilGroup,
      lowerHousing: cframeGroup,
      fabPivotA: upperWheelPivot,
      fabPivotB: lowerAnvilSpin,
      springs: [],
      maxStrokeMm: 10,
      maxSlideMm: 18,
      baseYOffsetMm: upperWheelY - upperR - 1.1,
      upperRestY: anvilRestY,
      lowerRestY: workX - 8,
    },
  };
}

function createHollowSaddleSectionGeometry(
  rIn: number,
  rOut: number,
  phiStart: number,
  phiLen: number,
  zStartFn: (phi: number, r: number) => number,
  zEndFn: (phi: number, r: number) => number,
  radialSegs = 40,
  axialSegs = 3
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const isClosedRing = phiLen >= Math.PI * 1.999;

  const pushVert = (x: number, y: number, z: number) => {
    const idx = positions.length / 3;
    positions.push(x, y, z);
    return idx;
  };

  // Helper to sample (x, y, z) on wall radius r
  const sampleZ0 = new Float64Array((radialSegs + 1) * 2);
  const sampleZ1 = new Float64Array((radialSegs + 1) * 2);
  const sampleCos = new Float64Array(radialSegs + 1);
  const sampleSin = new Float64Array(radialSegs + 1);
  for (let v = 0; v <= radialSegs; v++) {
    const phi = phiStart + (v / radialSegs) * phiLen;
    sampleCos[v] = Math.cos(phi);
    sampleSin[v] = Math.sin(phi);
    const z0In = zStartFn(phi, rIn);
    const z1In = Math.max(z0In + 0.05, zEndFn(phi, rIn));
    const z0Out = zStartFn(phi, rOut);
    const z1Out = Math.max(z0Out + 0.05, zEndFn(phi, rOut));
    sampleZ0[v * 2] = z0In;
    sampleZ1[v * 2] = z1In;
    sampleZ0[v * 2 + 1] = z0Out;
    sampleZ1[v * 2 + 1] = z1Out;
  }

  // 1. Outer cylindrical wall (normal = +R_hat)
  const outGrid: number[][] = [];
  for (let u = 0; u <= axialSegs; u++) {
    const uf = u / axialSegs;
    const row: number[] = [];
    for (let v = 0; v <= radialSegs; v++) {
      const z = sampleZ0[v * 2 + 1] + uf * (sampleZ1[v * 2 + 1] - sampleZ0[v * 2 + 1]);
      row.push(pushVert(rOut * sampleCos[v], rOut * sampleSin[v], z));
    }
    outGrid.push(row);
  }
  for (let u = 0; u < axialSegs; u++) {
    for (let v = 0; v < radialSegs; v++) {
      const a = outGrid[u][v];
      const b = outGrid[u][v + 1];
      const c = outGrid[u + 1][v + 1];
      const d = outGrid[u + 1][v];
      indices.push(a, b, c, a, c, d);
    }
  }

  // 2. Inner cylindrical wall (normal = -R_hat)
  const inGrid: number[][] = [];
  for (let u = 0; u <= axialSegs; u++) {
    const uf = u / axialSegs;
    const row: number[] = [];
    for (let v = 0; v <= radialSegs; v++) {
      const z = sampleZ0[v * 2] + uf * (sampleZ1[v * 2] - sampleZ0[v * 2]);
      row.push(pushVert(rIn * sampleCos[v], rIn * sampleSin[v], z));
    }
    inGrid.push(row);
  }
  for (let u = 0; u < axialSegs; u++) {
    for (let v = 0; v < radialSegs; v++) {
      const a = inGrid[u][v];
      const b = inGrid[u][v + 1];
      const c = inGrid[u + 1][v + 1];
      const d = inGrid[u + 1][v];
      indices.push(a, c, b, a, d, c);
    }
  }

  // 3. Start cap wall (u = 0, facing -Z)
  const startIn: number[] = [];
  const startOut: number[] = [];
  for (let v = 0; v <= radialSegs; v++) {
    startIn.push(pushVert(rIn * sampleCos[v], rIn * sampleSin[v], sampleZ0[v * 2]));
    startOut.push(pushVert(rOut * sampleCos[v], rOut * sampleSin[v], sampleZ0[v * 2 + 1]));
  }
  for (let v = 0; v < radialSegs; v++) {
    indices.push(startIn[v], startIn[v + 1], startOut[v + 1]);
    indices.push(startIn[v], startOut[v + 1], startOut[v]);
  }

  // 4. End cap wall (u = axialSegs, facing +Z)
  const endIn: number[] = [];
  const endOut: number[] = [];
  for (let v = 0; v <= radialSegs; v++) {
    endIn.push(pushVert(rIn * sampleCos[v], rIn * sampleSin[v], sampleZ1[v * 2]));
    endOut.push(pushVert(rOut * sampleCos[v], rOut * sampleSin[v], sampleZ1[v * 2 + 1]));
  }
  for (let v = 0; v < radialSegs; v++) {
    indices.push(endIn[v], endOut[v + 1], endIn[v + 1]);
    indices.push(endIn[v], endOut[v], endOut[v + 1]);
  }

  // 5. Sector side cut faces when open arc
  if (!isClosedRing) {
    const s0In: number[] = [];
    const s0Out: number[] = [];
    const s1In: number[] = [];
    const s1Out: number[] = [];
    const vr = radialSegs;
    for (let u = 0; u <= axialSegs; u++) {
      const uf = u / axialSegs;
      const z0i = sampleZ0[0] + uf * (sampleZ1[0] - sampleZ0[0]);
      const z0o = sampleZ0[1] + uf * (sampleZ1[1] - sampleZ0[1]);
      s0In.push(pushVert(rIn * sampleCos[0], rIn * sampleSin[0], z0i));
      s0Out.push(pushVert(rOut * sampleCos[0], rOut * sampleSin[0], z0o));

      const z1i = sampleZ0[vr * 2] + uf * (sampleZ1[vr * 2] - sampleZ0[vr * 2]);
      const z1o = sampleZ0[vr * 2 + 1] + uf * (sampleZ1[vr * 2 + 1] - sampleZ0[vr * 2 + 1]);
      s1In.push(pushVert(rIn * sampleCos[vr], rIn * sampleSin[vr], z1i));
      s1Out.push(pushVert(rOut * sampleCos[vr], rOut * sampleSin[vr], z1o));
    }
    for (let u = 0; u < axialSegs; u++) {
      indices.push(s0In[u], s0Out[u], s0Out[u + 1]);
      indices.push(s0In[u], s0Out[u + 1], s0In[u + 1]);
      indices.push(s1In[u], s1Out[u + 1], s1Out[u]);
      indices.push(s1In[u], s1In[u + 1], s1Out[u + 1]);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildTubeNotcherAssembly(
  input: ToolMakingInput,
  result: ToolMakingResult,
  toMm: number,
  mats: {
    base: THREE.MeshStandardMaterial;
    housing: THREE.MeshStandardMaterial;
    spindle: THREE.MeshStandardMaterial;
    holeSaw: THREE.MeshStandardMaterial;
    accent: THREE.MeshStandardMaterial;
    tubeWork: THREE.MeshStandardMaterial;
    edgeLine: THREE.LineBasicMaterial;
  },
  disposables: { geometries: THREE.BufferGeometry[] }
): { group: THREE.Group; anim: AnimatedCartridgeRefs; sheetMesh: THREE.Object3D } {
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.geometries.push(g);
    return g;
  };
  const addEdges = (mesh: THREE.Mesh, threshold = 26) => {
    mesh.add(new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(mesh.geometry, threshold)), mats.edgeLine));
  };

  const ns = result.tubeNotcherSummary;
  const tubeOD = ((ns?.maxTubeOD ?? 50.8) * toMm) * 0.48;
  const tubeR = Math.max(8, tubeOD * 0.5);
  const tubeRIn = tubeR * 0.78;
  const sawR = tubeR * 1.008;
  const angleRad = ((ns?.cutAngleDeg ?? 45) * Math.PI) / 180;
  const compoundEnabled = Boolean(ns?.compoundEnabled);
  const betaRad = compoundEnabled ? ((ns?.compoundAngleDeg ?? 0) * Math.PI) / 180 : 0;
  const spindleR = Math.max(3.5, (((ns?.spindleDia ?? 19.05) * toMm) * 0.48) * 0.5);

  // Exact hole-saw direction & intersection curves in pitchGroup local tube coordinates
  const ux = Math.sin(angleRad);
  const uy = -Math.cos(angleRad) * Math.sin(betaRad);
  const uz = Math.cos(angleRad) * Math.cos(betaRad);
  const Aeff = Math.max(0.08, ux * ux + uy * uy);

  const rawZBounds = (phi: number, r: number): [number, number] => {
    const x = r * Math.cos(phi);
    const y = r * Math.sin(phi);
    const t0 = x * ux + y * uy;
    const disc = Math.max(1e-4, t0 * t0 + Aeff * (sawR * sawR - r * r));
    const rootDisc = Math.sqrt(disc);
    return [(t0 * uz - rootDisc) / Aeff, (t0 * uz + rootDisc) / Aeff];
  };

  let rawMinZ = 0;
  let rawMaxZ = 0;
  for (let i = 0; i < 48; i++) {
    const phi = (i / 48) * Math.PI * 2;
    const [zf, zb] = rawZBounds(phi, tubeR);
    if (zf < rawMinZ) rawMinZ = zf;
    if (zb > rawMaxZ) rawMaxZ = zb;
  }
  const maxSpanLimit = 42;
  const rawMaxAbs = Math.max(Math.abs(rawMinZ), Math.abs(rawMaxZ));
  const zScale = rawMaxAbs > maxSpanLimit ? maxSpanLimit / rawMaxAbs : 1;

  const zFrontFn = (phi: number, r: number) => rawZBounds(phi, r)[0] * zScale;
  const zBackFn = (phi: number, r: number) => rawZBounds(phi, r)[1] * zScale;
  const minZFront = rawMinZ * zScale;
  const maxZBack = rawMaxZ * zScale;

  const pipeFront = Math.min(-26, Math.floor(minZFront) - 16);
  const halfNotch3D = Math.min(34, ((ns?.notchLengthAlongAxis ?? 50.8) * toMm) * 0.48 * 0.5);
  const zFrontSafe = Math.max(tubeR + 6, halfNotch3D + 5, Math.ceil(maxZBack) + 4);
  const troughLen = 36;
  const clampCenterZ = zFrontSafe + troughLen * 0.5;
  const pipeBack = clampCenterZ + troughLen * 0.5 + 16;

  // Exact world-X reaches of the angled tube stub and saddle exit curve relative to the swivel pivot
  const perpU = Math.hypot(ux, uy);
  const tubeFrontReach = tubeR * perpU + Math.abs(pipeFront) * uz;
  let maxCutExitReach = tubeR + 3;
  let minKeptWorldRelX = 0;
  for (let i = 0; i < 48; i++) {
    const phi = (i / 48) * Math.PI * 2;
    const zb = zBackFn(phi, tubeR);
    const wx = tubeR * Math.cos(phi) * ux + tubeR * Math.sin(phi) * uy + zb * uz;
    if (wx > maxCutExitReach) maxCutExitReach = wx;
    if (wx < minKeptWorldRelX) minKeptWorldRelX = wx;
  }
  const minKeptReach = Math.max(0, -minKeptWorldRelX);

  // Size hole-saw cup deep enough for full breakthrough without cap bottoming on kept saddle
  const cupLen = Math.max(26, Math.min(54, Math.ceil(maxCutExitReach + minKeptReach + 4)));
  const toothLocalX = 9 + cupLen + 1.6;
  const toothClearGap = 7.5;
  const sawRestToothRelX = -(tubeFrontReach + toothClearGap);
  const sawPlungeToothRelX = maxCutExitReach + 12;
  const maxNotcherStroke = sawPlungeToothRelX - sawRestToothRelX;

  // Extended bearing-to-pivot setback so retracted hole saw + arbor clears the bearing block
  const arborClearGap = 4.0;
  const bearingFrontRelX = sawRestToothRelX - (toothLocalX - 7.5) - arborClearGap;
  const bearingBlockW = 38;
  const bearingCenterRelX = bearingFrontRelX - bearingBlockW * 0.5;
  const baseLeftRelX = bearingCenterRelX - 24;
  const baseRightRelX = 34;
  const baseLen = baseRightRelX - baseLeftRelX;
  const clampPivotX = -(baseLeftRelX + baseRightRelX) * 0.5;
  const bearingCenterX = clampPivotX + bearingCenterRelX;
  const spindleRestX = clampPivotX + sawRestToothRelX - toothLocalX;

  const root = new THREE.Group();
  const baseGroup = new THREE.Group(); // lowerHousing
  const bearingGroup = new THREE.Group(); // upperHousing (Ghost reveals spindle & bearings!)
  const spindlePlunge = new THREE.Group();
  const sawSpin = new THREE.Group();
  const clampGroup = new THREE.Group();
  const pitchGroup = new THREE.Group();

  // 1. Extended Welded Steel Baseplate & 0-90° Horizontal Swivel Degree Quadrant
  const basePlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(baseLen, 6, 64)), mats.base);
  basePlate.position.set(0, -26, 0);
  addEdges(basePlate);
  baseGroup.add(basePlate);

  const swivelQuadrant = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(28, 28, 3.2, 24, 1, false, 0, Math.PI * 0.5)),
    mats.housing
  );
  swivelQuadrant.position.set(clampPivotX, -21.4, 0);
  addEdges(swivelQuadrant);
  baseGroup.add(swivelQuadrant);

  const pivotTower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(36, 42, 26)), mats.base);
  pivotTower.position.set(bearingCenterX, -3, 0);
  addEdges(pivotTower);
  baseGroup.add(pivotTower);

  // 2. Bearing Housing Block + Sealed Bearing Collars (set back clear of retracted saw & stub)
  bearingGroup.position.set(bearingCenterX, 8, 0);
  const block = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bearingBlockW, 24, 24)), mats.housing);
  addEdges(block);
  bearingGroup.add(block);

  // 3. Extended 4140 Spindle Shaft + Deep-Cut Bi-Metal Hole Saw (along +X into tube V-saddle)
  const shaftRearLocal = bearingCenterRelX - bearingBlockW * 0.5 - 12 - (sawRestToothRelX - toothLocalX + maxNotcherStroke);
  const shaftFrontLocal = 9.5;
  const shaftLen = Math.max(96, shaftFrontLocal - shaftRearLocal);
  spindlePlunge.position.set(spindleRestX, 8, 0);
  const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(spindleR, spindleR, shaftLen, 20)), mats.spindle);
  shaft.rotation.z = Math.PI * 0.5;
  shaft.position.set((shaftFrontLocal + shaftRearLocal) * 0.5, 0, 0);
  spindlePlunge.add(shaft);

  const holeSawCup = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(sawR, sawR, cupLen, 32, 1, true)),
    mats.holeSaw
  );
  holeSawCup.rotation.z = Math.PI * 0.5;
  holeSawCup.position.set(9 + cupLen * 0.5, 0, 0);
  sawSpin.add(holeSawCup);

  // Bi-Metal Hole Saw Cutting Teeth Ring
  const teethGroup = new THREE.Group();
  const toothCount = 22;
  for (let i = 0; i < toothCount; i++) {
    const a = (i / toothCount) * Math.PI * 2;
    const tooth = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.95, 2.6, 3)),
      mats.spindle
    );
    tooth.rotation.z = -Math.PI * 0.5;
    tooth.rotation.x = a;
    tooth.position.set(9 + cupLen + 0.3, Math.sin(a) * (sawR - 0.25), Math.cos(a) * (sawR - 0.25));
    teethGroup.add(tooth);
  }
  sawSpin.add(teethGroup);

  const cupCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(sawR, sawR, 3, 32)), mats.holeSaw);
  cupCap.rotation.z = Math.PI * 0.5;
  cupCap.position.set(9, 0, 0);
  sawSpin.add(cupCap);

  spindlePlunge.add(sawSpin);

  // 4. Dual-Axis V-Cradle Assembly: Horizontal Swivel (0-90°) + Compound Pitch Trunnion (0-90°)
  clampGroup.position.set(clampPivotX, 8, 0);
  clampGroup.userData.baseX = clampPivotX;
  clampGroup.rotation.y = Math.PI * 0.5 - angleRad;
  const vVertexY = -tubeR * Math.SQRT2;
  const stemTopY = compoundEnabled ? -Math.max(15, tubeR + 6) : vVertexY - 4.8;
  const stemBotY = -29.4;
  const stemH = Math.max(4, stemTopY - stemBotY);

  // Swivel pedestal rising from base quadrant strictly below hole-saw sweep
  const swivelStem = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(22, stemH, 20)), mats.base);
  swivelStem.position.set(0, (stemTopY + stemBotY) * 0.5, 0);
  addEdges(swivelStem);
  clampGroup.add(swivelStem);

  if (compoundEnabled) {
    // Twin vertical trunnion cheeks positioned strictly outside/below saw cylinder (y <= -tubeR - 3)
    const cheekX = Math.max(15.5, tubeR + 6.5);
    const cheekTopY = -tubeR - 3;
    const cheekBotY = Math.min(cheekTopY - 12, stemTopY - 2);
    const cheekH = cheekTopY - cheekBotY;
    const trunnionY = -tubeR - 6;

    const cheekL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, cheekH, 18)), mats.housing);
    cheekL.position.set(-cheekX, (cheekTopY + cheekBotY) * 0.5, 0);
    const cheekR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, cheekH, 18)), mats.housing);
    cheekR.position.set(cheekX, (cheekTopY + cheekBotY) * 0.5, 0);
    addEdges(cheekL);
    addEdges(cheekR);

    const pitchQuadrant = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(11, 11, 2.4, 20, 1, false, 0, Math.PI * 0.5)),
      mats.accent
    );
    pitchQuadrant.rotation.z = Math.PI * 0.5;
    pitchQuadrant.position.set(cheekX + 2.5, trunnionY, 0);
    addEdges(pitchQuadrant);

    const trunnionPin = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.2, 2.2, cheekX * 2 + 8, 16)),
      mats.spindle
    );
    trunnionPin.rotation.z = Math.PI * 0.5;
    trunnionPin.position.set(0, trunnionY, 0);

    const levelDatumRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24, 2, 22)), mats.base);
    levelDatumRail.position.set(0, stemTopY - 0.5, 0);
    clampGroup.add(cheekL, cheekR, pitchQuadrant, trunnionPin, levelDatumRail);
  }

  // Compound pitch tilt group (0° = horizontal, 90° = vertical plumb)
  pitchGroup.rotation.x = -betaRad;

  const clampStyle = ns?.clampStyle ?? 'swing-bridge-vblock';
  const wingLen = Math.max(18, tubeR * 1.38);
  const wingThick = 2.6;

  // Cradle base spine: in compound mode spans clamp zone; in level mode spans from swivelStem (-9) to clamp tail
  const spineStartZ = compoundEnabled ? zFrontSafe - 2 : -9;
  const spineEndZ = clampCenterZ + troughLen * 0.5 + 2;
  const cradleSpine = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(20, 4.5, spineEndZ - spineStartZ)),
    mats.base
  );
  cradleSpine.position.set(0, vVertexY - 2.6, (spineStartZ + spineEndZ) * 0.5);
  addEdges(cradleSpine);
  pitchGroup.add(cradleSpine);

  if (compoundEnabled) {
    // Outer trunnion link arms connecting V-trough cradle (zFrontSafe) forward to trunnion pin (y = -tubeR-6, z = 0)
    const armX = Math.max(13.5, tubeR + 5.5);
    const armLen = zFrontSafe + 4;
    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 4.5, armLen)), mats.base);
      arm.position.set(side * armX, -tubeR - 6, armLen * 0.5 - 1);
      addEdges(arm);
      pitchGroup.add(arm);
    });
  }

  // 90° Structural Angle-Iron V-Trough (positioned clear behind the hole-saw cut zone at z = 0!)
  const rightWing = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(wingLen, wingThick, troughLen)),
    mats.housing
  );
  rightWing.rotation.z = Math.PI * 0.25;
  rightWing.position.set(
    (wingLen * 0.5 + wingThick * 0.5) * Math.SQRT1_2,
    vVertexY + (wingLen * 0.5 - wingThick * 0.5) * Math.SQRT1_2,
    clampCenterZ
  );
  addEdges(rightWing);

  const leftWing = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(wingLen, wingThick, troughLen)),
    mats.housing
  );
  leftWing.rotation.z = -Math.PI * 0.25;
  leftWing.position.set(
    -(wingLen * 0.5 + wingThick * 0.5) * Math.SQRT1_2,
    vVertexY + (wingLen * 0.5 - wingThick * 0.5) * Math.SQRT1_2,
    clampCenterZ
  );
  addEdges(leftWing);
  pitchGroup.add(rightWing, leftWing);

  if (clampStyle === 'twin-ubolt-cradle') {
    // Twin Heavy M10 U-Bolts + lower flange bar (ultra-simple drill-only clamp)
    const uFlange = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(tubeR * 2 + 16, 3.5, troughLen)),
      mats.base
    );
    uFlange.position.set(0, vVertexY - 1.5, clampCenterZ);
    addEdges(uFlange);
    pitchGroup.add(uFlange);

    [-11, 11].forEach((dz) => {
      const zPos = clampCenterZ + dz;
      const arch = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(tubeR + 1.6, 1.5, 10, 24, Math.PI)),
        mats.spindle
      );
      arch.position.set(0, 0, zPos);
      pitchGroup.add(arch);

      [-1, 1].forEach((side) => {
        const leg = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(1.5, 1.5, Math.abs(vVertexY) + 7, 12)),
          mats.spindle
        );
        leg.position.set(side * (tubeR + 1.6), vVertexY * 0.5 - 1.5, zPos);
        const nut = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(2.8, 2.8, 2.6, 6)),
          mats.accent
        );
        nut.position.set(side * (tubeR + 1.6), vVertexY - 4.8, zPos);
        pitchGroup.add(leg, nut);
      });
    });
  } else {
    // Swing-Pin Bridge V-Clamp (or Dual-Stud Box Yoke) with welded uprights, crossbar, nut & 40x40 top V-shoe
    const uprightX = tubeR + 6.5;
    const bridgeY = tubeR + 12.5;
    const uprightH = bridgeY - vVertexY + 5;
    const uprightMidY = (bridgeY + vVertexY) * 0.5;
    const isDualStud = clampStyle === 'dual-screw-yoke';

    [-1, 1].forEach((side) => {
      const post = new THREE.Mesh(
        trackGeo(
          isDualStud
            ? new THREE.CylinderGeometry(2.1, 2.1, uprightH + 4, 14)
            : new THREE.BoxGeometry(3.4, uprightH, 10)
        ),
        isDualStud ? mats.spindle : mats.base
      );
      post.position.set(side * uprightX, uprightMidY, clampCenterZ);
      if (!isDualStud) addEdges(post);
      pitchGroup.add(post);

      // Hinge bolt (-X) and quick-release hitch pin (+X) or dual-stud top nuts
      const pinMesh = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.7, 1.7, 13, 12)),
        side > 0 || isDualStud ? mats.accent : mats.spindle
      );
      pinMesh.rotation.x = Math.PI * 0.5;
      pinMesh.position.set(side * uprightX, bridgeY, clampCenterZ);
      pitchGroup.add(pinMesh);
    });

    // Bridge crossbar spanning both uprights
    const bridgeBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(uprightX * 2 + 8, isDualStud ? 6 : 4.6, 11)),
      mats.housing
    );
    bridgeBar.position.set(0, bridgeY, clampCenterZ);
    addEdges(bridgeBar);

    // Weld-on M14 coupling nut on top of bridge
    const weldNut = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(4.4, 4.4, 5.5, 6)),
      mats.housing
    );
    weldNut.position.set(0, bridgeY + 4.5, clampCenterZ);
    addEdges(weldNut);

    // M14 Acme screw shaft
    const screwLen = 24;
    const clampScrew = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.3, 2.3, screwLen, 14)),
      mats.spindle
    );
    clampScrew.position.set(0, bridgeY + 3, clampCenterZ);

    // Top T-handle
    const tHandle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.7, 1.7, 24, 12)),
      mats.accent
    );
    tHandle.rotation.z = Math.PI * 0.5;
    tHandle.position.set(0, bridgeY + 14.5, clampCenterZ);

    // Swivel 40x40 top V-shoe pad pressing tangentially onto the pipe (4-line grip!)
    const shoeWingW = Math.max(9, tubeR * 0.65);
    const shoeR = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(shoeWingW, 2.2, 14)),
      mats.accent
    );
    shoeR.rotation.z = -Math.PI * 0.25;
    shoeR.position.set(shoeWingW * 0.36, tubeR * 1.15 - shoeWingW * 0.14, clampCenterZ);
    const shoeL = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(shoeWingW, 2.2, 14)),
      mats.accent
    );
    shoeL.rotation.z = Math.PI * 0.25;
    shoeL.position.set(-shoeWingW * 0.36, tubeR * 1.15 - shoeWingW * 0.14, clampCenterZ);

    pitchGroup.add(bridgeBar, weldNut, clampScrew, tHandle, shoeR, shoeL);
  }

  // 5. Exact 4-Piece Hollow Pipe Assembly (seamless at s=0; cleanly severs bottom, top & side walls at breakthrough)
  const phiSaw = Math.hypot(ux, uy) > 1e-5 ? Math.atan2(uy, ux) : 0;

  const tubeWorkGroup = new THREE.Group();
  const notcherCutEdges: THREE.Object3D[] = [];
  const attachCutEdge = (mesh: THREE.Mesh) => {
    const lines = new THREE.LineSegments(
      trackGeo(new THREE.EdgesGeometry(mesh.geometry, 32)),
      mats.edgeLine
    );
    lines.visible = false;
    mesh.add(lines);
    notcherCutEdges.push(lines);
  };

  // Piece 1: Kept Clamped Pipe (+Z side in V-cradle, ending in exact 3D fishmouth/saddle notch)
  const keptGeo = trackGeo(
    createHollowSaddleSectionGeometry(
      tubeRIn,
      tubeR,
      0,
      Math.PI * 2,
      zBackFn,
      () => pipeBack,
      48,
      3
    )
  );
  const keptMesh = new THREE.Mesh(keptGeo, mats.tubeWork);
  attachCutEdge(keptMesh);
  tubeWorkGroup.add(keptMesh);

  // Piece 2: Inline Severed End Stub (-Z side inline with clamped pipe, matching saddle end)
  const stubMidZ = (pipeFront + minZFront * 0.5) * 0.5;
  const stubGeo = trackGeo(
    createHollowSaddleSectionGeometry(
      tubeRIn,
      tubeR,
      0,
      Math.PI * 2,
      () => pipeFront,
      zFrontFn,
      48,
      3
    )
  );
  stubGeo.translate(0, 0, -stubMidZ);
  const stubMesh = new THREE.Mesh(stubGeo, mats.tubeWork);
  attachCutEdge(stubMesh);
  const notcherEndStub = new THREE.Group();
  notcherEndStub.position.set(0, 0, stubMidZ);
  notcherEndStub.userData.baseZ = stubMidZ;
  notcherEndStub.add(stubMesh);
  tubeWorkGroup.add(notcherEndStub);

  // Piece 3: Entry-Wall Curved Arc Section (near wall facing hole saw)
  const entryGeo = trackGeo(
    createHollowSaddleSectionGeometry(
      tubeRIn,
      tubeR,
      phiSaw + Math.PI * 0.5,
      Math.PI,
      zFrontFn,
      zBackFn,
      24,
      3
    )
  );
  const entryMesh = new THREE.Mesh(entryGeo, mats.tubeWork);
  attachCutEdge(entryMesh);
  const notcherEntryArc = new THREE.Group();
  notcherEntryArc.add(entryMesh);
  tubeWorkGroup.add(notcherEntryArc);

  // Piece 4: Matching Exit-Wall Curved Arc Section (far wall)
  const exitGeo = trackGeo(
    createHollowSaddleSectionGeometry(
      tubeRIn,
      tubeR,
      phiSaw - Math.PI * 0.5,
      Math.PI,
      zFrontFn,
      zBackFn,
      24,
      3
    )
  );
  const exitMesh = new THREE.Mesh(exitGeo, mats.tubeWork);
  attachCutEdge(exitMesh);
  const notcherExitArc = new THREE.Group();
  notcherExitArc.add(exitMesh);
  tubeWorkGroup.add(notcherExitArc);

  pitchGroup.add(tubeWorkGroup);
  clampGroup.add(pitchGroup);

  root.add(baseGroup, bearingGroup, spindlePlunge, clampGroup);

  return {
    group: root,
    sheetMesh: tubeWorkGroup,
    anim: {
      kind: 'notcher',
      upperHousing: bearingGroup,
      lowerHousing: baseGroup,
      fabPivotA: spindlePlunge,
      fabPivotB: sawSpin,
      fabExtraGroup: clampGroup,
      notcherEndStub,
      notcherEntryArc,
      notcherExitArc,
      notcherCutEdges,
      notcherSawDir: [ux, uy, uz],
      notcherGravDir: [0, -Math.cos(betaRad), -Math.sin(betaRad)],
      springs: [],
      maxStrokeMm: maxNotcherStroke,
      maxSlideMm: 0,
      baseYOffsetMm: spindleRestX,
      upperRestY: 8,
      lowerRestY: 0,
      tubeR,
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

  if (anim.kind === 'extended' && anim.extendedHandle) {
    anim.extendedHandle.apply(s, e);
    return;
  }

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

  if (anim.kind === 'folder') {
    const foldRad = s * (Math.PI * 0.52); // 0 to 94 deg fold arc
    if (anim.fabPivotA) {
      anim.fabPivotA.rotation.x = -foldRad;
      anim.fabPivotA.position.y = -e * 12;
      anim.fabPivotA.position.z = 1 + e * 14;
    }
    if (anim.fabPivotB) {
      anim.fabPivotB.rotation.x = -foldRad;
    }
    anim.upperHousing.position.y = e * 26;
    anim.lowerHousing.position.y = -e * 10;
    if (anim.fabExtraGroup) {
      anim.fabExtraGroup.position.y = -e * 12;
    }
    return;
  }

  if (anim.kind === 'roller') {
    const spinRad = s * Math.PI * 2;
    anim.upperHousing.position.y = anim.upperRestY - s * 7 + e * 28;
    anim.lowerHousing.position.y = -e * 8;
    if (anim.fabExtraGroup) {
      anim.fabExtraGroup.position.z = e * 14;
    }
    if (anim.fabPivotA) {
      anim.fabPivotA.rotation.z = -spinRad;
      if (anim.fabPivotA.userData.baseZ === undefined) {
        anim.fabPivotA.userData.baseZ = anim.fabPivotA.position.z;
      }
      anim.fabPivotA.position.z = (anim.fabPivotA.userData.baseZ as number) + e * 38;
    }
    if (anim.fabPivotB) anim.fabPivotB.rotation.z = -spinRad;
    if (anim.fabPivotC) anim.fabPivotC.rotation.z = -spinRad;
    if (anim.rollerDrive) {
      const rd = anim.rollerDrive;
      rd.driveGroup.position.z = rd.driveBaseZ + e * 26;
      rd.leftWheel.rotation.z = -spinRad;
      rd.rightWheel.rotation.z = -spinRad;
      rd.idlerWheel.rotation.z = rd.idlerBaseAngle + spinRad * rd.idlerRatio;
      if (rd.topRollSpin) {
        rd.topRollSpin.rotation.z = spinRad;
      }
      if (rd.chain) {
        updateRollerChainInstances(rd.chain, spinRad * rd.chain.sprR);
      }
    }
    return;
  }

  if (anim.kind === 'wheel') {
    const wheelSpin = s * Math.PI * 2.5;
    anim.upperHousing.position.y = anim.upperRestY - e * 22;
    anim.lowerHousing.position.y = -e * 4;
    if (anim.fabPivotA) {
      anim.fabPivotA.rotation.z = -wheelSpin;
      anim.fabPivotA.position.y = (anim.fabPivotA.userData.baseY ?? anim.fabPivotA.position.y);
      if (anim.fabPivotA.userData.baseY === undefined) {
        anim.fabPivotA.userData.baseY = anim.fabPivotA.position.y;
      }
      anim.fabPivotA.position.y = (anim.fabPivotA.userData.baseY as number) + e * 16;
    }
    if (anim.fabPivotB) {
      anim.fabPivotB.rotation.z = wheelSpin * 2.4;
    }
    return;
  }

  if (anim.kind === 'notcher') {
    if (anim.fabPivotA) {
      anim.fabPivotA.position.x = anim.baseYOffsetMm + s * anim.maxStrokeMm;
      anim.fabPivotA.position.y = anim.upperRestY + e * 14;
    }
    if (anim.fabPivotB) {
      anim.fabPivotB.rotation.x = s * Math.PI * 10;
    }
    if (anim.fabExtraGroup) {
      const baseX = (anim.fabExtraGroup.userData.baseX as number) ?? 34;
      anim.fabExtraGroup.position.x = baseX + e * 22;
    }
    if (anim.notcherCutEdges) {
      const showEdges = s >= 0.16;
      for (let i = 0; i < anim.notcherCutEdges.length; i++) {
        anim.notcherCutEdges[i].visible = showEdges;
      }
    }

    const [sx, sy, sz] = anim.notcherSawDir ?? [1, 0, 0];
    const [gx, gy, gz] = anim.notcherGravDir ?? [0, -1, 0];
    const dropFrac = s >= 0.80 ? (s - 0.80) / 0.20 : 0;
    const fallDist = dropFrac * dropFrac * 34;

    // 1. Severed Inline Pipe End Stub drops away cleanly on breakthrough
    if (anim.notcherEndStub) {
      const baseZ = (anim.notcherEndStub.userData.baseZ as number) ?? -25;
      if (s < 0.80) {
        anim.notcherEndStub.position.set(0, 0, baseZ);
        anim.notcherEndStub.rotation.set(0, 0, 0);
      } else {
        anim.notcherEndStub.position.set(
          gx * fallDist + sx * (dropFrac * 3),
          gy * fallDist + sy * (dropFrac * 3),
          baseZ + gz * fallDist - dropFrac * 5 + sz * (dropFrac * 3)
        );
        anim.notcherEndStub.rotation.set(-dropFrac * 0.85, dropFrac * 0.25, dropFrac * 0.35);
      }
    }

    // 2. Near Entry-Wall Curved Arc Section separates as teeth clear centerline and drops away on breakthrough
    if (anim.notcherEntryArc) {
      const pushIn = s >= 0.52 && s < 0.80 ? ((s - 0.52) / 0.28) * 3.5 : s >= 0.80 ? 3.5 : 0;
      const arcFall = fallDist * 0.92;
      anim.notcherEntryArc.position.set(
        sx * pushIn + gx * arcFall,
        sy * pushIn + gy * arcFall,
        sz * pushIn + gz * arcFall
      );
      if (s < 0.52) {
        anim.notcherEntryArc.rotation.set(0, 0, 0);
      } else if (s < 0.80) {
        const settle = (s - 0.52) / 0.28;
        anim.notcherEntryArc.rotation.set(settle * 0.04, 0, settle * 0.05);
      } else {
        anim.notcherEntryArc.rotation.set(dropFrac * 1.4, -dropFrac * 0.8, dropFrac * 1.1);
      }
    }

    // 3. Matching Far Exit-Wall Curved Arc Section ejects outward along saw travel and drops away on breakthrough
    if (anim.notcherExitArc) {
      const pushOut = dropFrac * 9;
      const arcFall = fallDist * 0.98;
      anim.notcherExitArc.position.set(
        sx * pushOut + gx * arcFall,
        sy * pushOut + gy * arcFall,
        sz * pushOut + gz * arcFall
      );
      if (s < 0.80) {
        anim.notcherExitArc.rotation.set(0, 0, 0);
      } else {
        anim.notcherExitArc.rotation.set(-dropFrac * 1.2, dropFrac * 0.9, -dropFrac * 1.4);
      }
    }

    anim.upperHousing.position.y = anim.upperRestY + e * 18;
    anim.lowerHousing.position.y = -e * 10;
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
      if (anim.broachIsKeyway) {
        // Keyway shims lift UP & BACK (+Z) cleanly out of the slotted bushing behind the broach spine
        anim.broachShimGroup.position.set(0, e * 18, e * 10);
      } else {
        anim.broachShimGroup.position.set(e * 12, e * 6, 0);
      }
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
    requestRender: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(360, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: false,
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
    const tubeWorkMat = new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      metalness: 0.72,
      roughness: 0.28,
    });
    const holeSawMat = new THREE.MeshStandardMaterial({
      color: isBronze ? 0xd99b43 : isD2 ? 0xb8c4d4 : 0xcbd5e1,
      metalness: 0.88,
      roughness: 0.22,
      side: THREE.DoubleSide,
    });
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: 0.45,
    });
    const cardboardMat = new THREE.MeshStandardMaterial({
      color: 0xc89a64,
      metalness: 0.0,
      roughness: 0.88,
    });
    const scissorPlasticMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      metalness: 0.06,
      roughness: 0.42,
    });
    const sharpieInkMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.02,
      roughness: 0.85,
    });

    const disposables: { geometries: THREE.BufferGeometry[] } = { geometries: [] };
    const assemblyRoot = new THREE.Group();
    const cartridgeAnims: AnimatedCartridgeRefs[] = [];
    const sheetMeshes: THREE.Object3D[] = [];
    let extendedSpanDist: number | null = null;

    if (isExtendedToolId(input.toolId)) {
      const built = buildExtendedTool3DAssembly(
        input,
        result,
        {
          housing: housingMat,
          jaw: jawMat,
          lowerDie: lowerDieMat,
          accent: urethaneMat,
          pin: pinMat,
          spring: springMat,
          sheet: sheetMat,
          tubeWork: tubeWorkMat,
          edgeLine: edgeMat,
          cardboard: cardboardMat,
          scissorPlastic: scissorPlasticMat,
          sharpieInk: sharpieInkMat,
        },
        disposables
      );
      assemblyRoot.add(built.group);
      extendedSpanDist = built.spanDist;
      cartridgeAnims.push({
        kind: 'extended',
        extendedHandle: built.handle,
        upperHousing: built.group,
        lowerHousing: built.group,
        springs: [],
        maxStrokeMm: 0,
        maxSlideMm: 0,
        baseYOffsetMm: 0,
        upperRestY: 0,
        lowerRestY: 0,
      });
      sheetMeshes.push(built.sheetMesh);
    } else if (input.toolId === 'sheet-metal-folder') {
      const built = buildSheetFolderAssembly(
        input,
        result,
        toMm,
        {
          frame: housingMat,
          jawSteel: jawMat,
          hardware: lowerDieMat,
          accent: urethaneMat,
          sheet: sheetMat,
          edgeLine: edgeMat,
        },
        disposables
      );
      assemblyRoot.add(built.group);
      cartridgeAnims.push(built.anim);
      sheetMeshes.push(built.sheetMesh);
    } else if (input.toolId === 'ring-roller') {
      const built = buildRingRollerAssembly(
        input,
        result,
        toMm,
        {
          cheek: housingMat,
          rolls: jawMat,
          shaft: pinMat,
          bearing: lowerDieMat,
          accent: urethaneMat,
          sheet: sheetMat,
          edgeLine: edgeMat,
        },
        disposables
      );
      assemblyRoot.add(built.group);
      cartridgeAnims.push(built.anim);
      sheetMeshes.push(built.sheetMesh);
    } else if (input.toolId === 'english-wheel') {
      const built = buildEnglishWheelAssembly(
        input,
        result,
        toMm,
        {
          spine: housingMat,
          wheelSteel: jawMat,
          anvilSteel: lowerDieMat,
          hardware: pinMat,
          accent: urethaneMat,
          sheet: sheetMat,
          edgeLine: edgeMat,
        },
        disposables
      );
      assemblyRoot.add(built.group);
      cartridgeAnims.push(built.anim);
      sheetMeshes.push(built.sheetMesh);
    } else if (input.toolId === 'tube-notcher') {
      const built = buildTubeNotcherAssembly(
        input,
        result,
        toMm,
        {
          base: lowerDieMat,
          housing: housingMat,
          spindle: pinMat,
          holeSaw: holeSawMat,
          accent: urethaneMat,
          tubeWork: tubeWorkMat,
          edgeLine: edgeMat,
        },
        disposables
      );
      assemblyRoot.add(built.group);
      cartridgeAnims.push(built.anim);
      sheetMeshes.push(built.sheetMesh);
    } else if (input.toolId === 't-slot-clamps') {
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
      extendedSpanDist !== null
        ? extendedSpanDist
        : input.toolId === 'sheet-metal-folder' || input.toolId === 'english-wheel'
          ? 155
          : input.toolId === 'ring-roller' || input.toolId === 'tube-notcher'
            ? 135
            : input.toolId === 't-slot-clamps'
              ? 118
              : input.toolId === 'broaching-guide'
                ? Math.max(88, (input.broachBossLength ?? 25) * toMm * 2.7 + 45)
                : input.toolId === 'shrinker-stretcher-jaws' && input.jawAction === 'paired-set'
                  ? Math.max(95, input.cartridgeWidth * toMm * 2.5)
                  : Math.max(70, input.cartridgeWidth * toMm * 1.9);

    let camAnimating = false;
    let controlsActive = false;
    let isDisposed = false;
    let rafId = 0;
    let simClock = 0;
    let lastTs = performance.now();

    const jawHalfHeightMm = result.jawHalfHeight * toMm;
    const partingGapMm = input.partingGap * toMm;

    const requestRender = () => {
      if (isDisposed || rafId !== 0) return;
      rafId = window.requestAnimationFrame(animate);
    };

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
      requestRender();
    };

    const resizeNow = () => {
      if (!container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(360, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      controls.handleResize();
      requestRender();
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
        requestRender();
      },
      setShowWorkpiece: (s) => {
        sheetMeshes.forEach((m) => {
          m.visible = s;
        });
        requestRender();
      },
      setShowGrid: (s) => {
        floorGrid.visible = s;
        requestRender();
      },
      resizeNow,
      requestRender,
    };

    const ro = new ResizeObserver(resizeNow);
    ro.observe(container);

    const onControlsChange = () => requestRender();
    const onControlsStart = () => {
      controlsActive = true;
      camAnimating = false;
      requestRender();
    };
    const onControlsEnd = () => {
      controlsActive = false;
      requestRender();
    };
    controls.addEventListener('change', onControlsChange);
    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('end', onControlsEnd);

    function animate(ts: number) {
      rafId = 0;
      if (isDisposed) return;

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

      if (isPlayingRef.current || camAnimating || controlsActive) {
        requestRender();
      }
    }

    requestRender();

    return () => {
      isDisposed = true;
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      ro.disconnect();
      controls.removeEventListener('change', onControlsChange);
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('end', onControlsEnd);
      controls.dispose();
      domElem.removeEventListener('webglcontextlost', handleContextLost);
      domElem.removeEventListener('webglcontextrestored', handleContextRestored);

      scene.traverse((obj) => {
        const meshLike = obj as THREE.Mesh;
        if (meshLike.geometry) meshLike.geometry.dispose();
        const mat = meshLike.material;
        if (Array.isArray(mat)) mat.forEach((m) => m?.dispose());
        else mat?.dispose();
      });
      disposables.geometries.forEach((g) => g.dispose());
      floorGrid.geometry.dispose();
      (floorGrid.material as THREE.Material).dispose();
      housingMat.dispose();
      jawMat.dispose();
      lowerDieMat.dispose();
      urethaneMat.dispose();
      pinMat.dispose();
      springMat.dispose();
      sheetMat.dispose();
      tubeWorkMat.dispose();
      holeSawMat.dispose();
      edgeMat.dispose();
      cardboardMat.dispose();
      scissorPlasticMat.dispose();
      sharpieInkMat.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      sceneApiRef.current = null;
    };
  }, [input, result, unit]);

  useEffect(() => {
    sceneApiRef.current?.requestRender();
  }, [strokePct, explodePct, isPlaying]);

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
    result.extendedSummary
      ? result.extendedSummary.viewportTitle
      : input.toolId === 'sheet-metal-folder'
        ? `Sheet Metal Folder (${result.sheetFolderSummary?.folderStyle === 'box-and-pan' ? 'Box & Pan Finger Brake' : 'Straight Leaf Folder'})`
        : input.toolId === 'ring-roller'
          ? `3-Roll Ring & Tube Roller (${input.rollerProfileMode === 'square-tube' ? 'Square Tube Rolls' : input.rollerProfileMode === 'round-tube' ? 'Round Tube Rolls' : 'Flat Bar & Rod'})`
          : input.toolId === 'english-wheel'
            ? `English Wheel Planishing Frame (${input.wheelFrameType === 'floor-cframe' ? 'Floor C-Frame' : 'Benchtop RHS'}${
                result.englishWheelSummary?.yokeIndexed90 ? ' · 90° Indexed' : ''
              })`
            : input.toolId === 'tube-notcher' && result.tubeNotcherSummary
              ? `Hole-Saw Tube Notcher (${result.tubeNotcherSummary.cutAngleDeg}° Swivel${
                  result.tubeNotcherSummary.compoundEnabled
                    ? ` + ${result.tubeNotcherSummary.compoundAngleDeg}° Compound Tilt`
                    : ' · Level'
                })`
              : input.toolId === 't-slot-clamps'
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
    result.extendedSummary
      ? result.extendedSummary.viewportSubMeta
      : input.toolId === 'sheet-metal-folder' && result.sheetFolderSummary
        ? `· ${result.sheetFolderSummary.bendWidth} ${unit} Width · ${
            result.sheetFolderSummary.folderStyle === 'box-and-pan'
              ? `${result.sheetFolderSummary.fingerCount} Varied Fingers (≥${result.sheetFolderSummary.minFingerWidth}${unit})`
              : 'Full-Width Nose Bar'
          } · ${result.sheetFolderSummary.braceType === 'angle-iron-truss' ? 'Angle-Iron Triangle' : 'Tension Rod'} · Leaf Bow ${result.sheetFolderSummary.leafCenterDeflection} ${unit}`
        : input.toolId === 'ring-roller' && result.ringRollerSummary
          ? `· Span ${result.ringRollerSummary.lowerRollSpan} ${unit} · Min Ring Ø${result.ringRollerSummary.minAchievableRingDia} ${unit} · ${result.ringRollerSummary.pinchForceKN} kN`
          : input.toolId === 'english-wheel' && result.englishWheelSummary
            ? `· ${result.englishWheelSummary.activeStationLabel} · ${result.englishWheelSummary.totalWheelCount} Rollers · Throat ${result.englishWheelSummary.throatDepth} ${unit} · Flex ${result.englishWheelSummary.frameTipDeflection} ${unit}`
            : input.toolId === 'tube-notcher' && result.tubeNotcherSummary
              ? `· Eff ${result.tubeNotcherSummary.effectiveCompoundAngleDeg}° · Max Ø${result.tubeNotcherSummary.maxTubeOD} ${unit} · ${result.tubeNotcherSummary.recommendedHoleSawRpmSteel} RPM Steel`
              : input.toolId === 't-slot-clamps' && result.tslotSummary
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
