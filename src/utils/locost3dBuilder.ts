import * as THREE from 'three';
import {
  CageDimensions,
  CageNode,
  LocostKitSpec,
} from '../types/engineering';

export interface LocostExplodeEntry {
  group: THREE.Group;
  explodeDir: THREE.Vector3;
}

export interface LocostSceneBuildParams {
  kitSpec: LocostKitSpec;
  nodes: CageNode[];
  dimensions?: CageDimensions;
  unitScale: number; // 25.4 for 'in', 1 for 'mm'
  rideHeightMm: number;
  isSoftwareGl: boolean;
  cageCenter: THREE.Vector3;
  disposableGeos: THREE.BufferGeometry[];
  disposableMats: THREE.Material[];
}

function createQuadPanelGeo(
  p0: THREE.Vector3,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  p3: THREE.Vector3
): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const vertices = new Float32Array([
    p0.x, p0.y, p0.z,
    p1.x, p1.y, p1.z,
    p2.x, p2.y, p2.z,
    p0.x, p0.y, p0.z,
    p2.x, p2.y, p2.z,
    p3.x, p3.y, p3.z,
  ]);
  geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geo.computeVertexNormals();
  return geo;
}

function makeCoilSpringGeo(
  pStart: THREE.Vector3,
  pEnd: THREE.Vector3,
  coilRadius: number,
  wireRadius: number,
  turns = 7
): THREE.TubeGeometry {
  const axis = new THREE.Vector3().subVectors(pEnd, pStart);
  const length = Math.max(20, axis.length());
  const dir = axis.clone().normalize();
  const up = Math.abs(dir.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const u = new THREE.Vector3().crossVectors(dir, up).normalize();
  const v = new THREE.Vector3().crossVectors(dir, u).normalize();

  const pts: THREE.Vector3[] = [];
  const steps = turns * 12;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ang = t * turns * Math.PI * 2;
    const pt = new THREE.Vector3()
      .copy(pStart)
      .addScaledVector(dir, t * length)
      .addScaledVector(u, Math.cos(ang) * coilRadius)
      .addScaledVector(v, Math.sin(ang) * coilRadius);
    pts.push(pt);
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, Math.min(96, steps), wireRadius, 6, false);
}

function addOrientedCylinder(
  parent: THREE.Group,
  pA: THREE.Vector3,
  pB: THREE.Vector3,
  radiusTop: number,
  radiusBottom: number,
  mat: THREE.Material,
  disposableGeos: THREE.BufferGeometry[],
  castShadow: boolean,
  radialSegments = 14
) {
  const dir = new THREE.Vector3().subVectors(pB, pA);
  const len = dir.length();
  if (len < 1) return;
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, len, radialSegments);
  disposableGeos.push(geo);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.addVectors(pA, pB).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = castShadow;
  mesh.receiveShadow = castShadow;
  parent.add(mesh);
}

export function buildLocostSubAssemblies({
  kitSpec,
  nodes,
  unitScale,
  rideHeightMm,
  isSoftwareGl,
  cageCenter,
  disposableGeos,
  disposableMats,
}: LocostSceneBuildParams): LocostExplodeEntry[] {
  const entries: LocostExplodeEntry[] = [];
  const nodeMap = new Map<string, CageNode>();
  for (const n of nodes) nodeMap.set(n.id, n);

  const toWorld = (id: string, fallbackMm: [number, number, number]): THREE.Vector3 => {
    const n = nodeMap.get(id);
    if (n) {
      return new THREE.Vector3(
        n.x * unitScale,
        rideHeightMm + n.z * unitScale,
        -n.y * unitScale
      );
    }
    return new THREE.Vector3(
      fallbackMm[0],
      rideHeightMm + fallbackMm[2],
      -fallbackMm[1]
    );
  };

  // Landmark coordinates in Three.js world space (mm, ground y = 0)
  const rbl = toWorld('RBL', [-560, 470, 0]);
  const rbr = toWorld('RBR', [-560, -470, 0]);
  const mbl = toWorld('MBL', [0, 533.5, 0]);
  const mbr = toWorld('MBR', [0, -533.5, 0]);
  const sbl = toWorld('SBL', [1040, 533.5, 0]);
  const sbr = toWorld('SBR', [1040, -533.5, 0]);
  const ebl = toWorld('EBL', [1796, 362, 0]);
  const ebr = toWorld('EBR', [1796, -362, 0]);
  const fbl = toWorld('FBL', [2260, 256, 0]);
  const fbr = toWorld('FBR', [2260, -256, 0]);

  const rul = toWorld('RUL', [-560, 470, 406]);
  const rur = toWorld('RUR', [-560, -470, 406]);
  const mul = toWorld('MUL', [0, 533.5, 406]);
  const mur = toWorld('MUR', [0, -533.5, 406]);
  const sul = toWorld('SUL', [1040, 533.5, 406]);
  const sur = toWorld('SUR', [1040, -533.5, 406]);
  const eul = toWorld('EUL', [1796, 362, 366]);
  const eur = toWorld('EUR', [1796, -362, 366]);
  const ful = toWorld('FUL', [2260, 256, 341]);
  const fur = toWorld('FUR', [2260, -256, 341]);
  const scul = toWorld('SCUL', [1040, 384, 541]);
  const scur = toWorld('SCUR', [1040, -384, 541]);

  const tblR = toWorld('TBL_R', [0, 115, 0]);
  const tbrR = toWorld('TBR_R', [0, -115, 0]);
  const tblF = toWorld('TBL_F', [1040, 115, 0]);
  const tbrF = toWorld('TBR_F', [1040, -115, 0]);
  const tulR = toWorld('TUL_R', [0, 115, 292]);
  const turR = toWorld('TUR_R', [0, -115, 292]);
  const tulF = toWorld('TUL_F', [1040, 115, 292]);
  const turF = toWorld('TUR_F', [1040, -115, 292]);

  const flBj = toWorld('FL_BJ', [2040, 543, 28]);
  const frBj = toWorld('FR_BJ', [2040, -543, 28]);
  const fulBj = toWorld('FUL_BJ', [2022, 521, 292]);
  const furBj = toWorld('FUR_BJ', [2022, -521, 292]);

  const frontAxleX = flBj.x;
  const rearAxleX = rbl.x * 0.44;
  const ft2 = kitSpec.frontTrack * unitScale * 0.5;
  const rt2 = kitSpec.rearTrack * unitScale * 0.5;
  const rimR = kitSpec.wheelDiameterIn * 25.4 * 0.5;
  const tireW = Math.max(155, Math.min(245, kitSpec.tireWidthMm));
  const sidewall = Math.min(115, Math.max(72, tireW * 0.54));
  const tireR = rimR + sidewall;

  const castShadow = !isSoftwareGl;

  // Shared PBR Materials for Locost sub-assemblies
  const matAlloy = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    metalness: 0.86,
    roughness: 0.28,
    side: THREE.DoubleSide,
  });
  const matBillet = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.9,
    roughness: 0.22,
  });
  const matChrome = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    metalness: 0.95,
    roughness: 0.12,
  });
  const matCastIron = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.65,
    roughness: 0.62,
  });
  const matBlackTrim = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.2,
    roughness: 0.72,
  });
  const matRubber = new THREE.MeshStandardMaterial({
    color: 0x0f1217,
    metalness: 0.02,
    roughness: 0.92,
    envMapIntensity: 0.25,
  });
  const matRedAnodized = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    metalness: 0.55,
    roughness: 0.28,
  });
  const matRotor = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.85,
    roughness: 0.32,
  });
  const matStainless = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.92,
    roughness: 0.2,
  });
  const matBodyPaint = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(kitSpec.bodyColor || '#14532d'),
    metalness: 0.16,
    roughness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    side: THREE.DoubleSide,
  });
  const matGlass = new THREE.MeshPhysicalMaterial({
    color: 0xcffafe,
    metalness: 0.05,
    roughness: 0.06,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const matLens = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 0.45,
    roughness: 0.15,
    metalness: 0.2,
  });
  const matTailLamp = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xb91c1c,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });

  const engineCoverColor =
    kitSpec.enginePreset === 'ford-zetec-t9'
      ? 0x1d4ed8
      : kitSpec.enginePreset === 'ford-duratec-he'
        ? 0x334155
        : kitSpec.enginePreset === 'mazda-miata'
          ? 0xb91c1c
          : 0xb45309;
  const matValveCover = new THREE.MeshStandardMaterial({
    color: engineCoverColor,
    metalness: 0.45,
    roughness: 0.35,
  });

  disposableMats.push(
    matAlloy,
    matBillet,
    matChrome,
    matCastIron,
    matBlackTrim,
    matRubber,
    matRedAnodized,
    matRotor,
    matStainless,
    matBodyPaint,
    matGlass,
    matLens,
    matTailLamp,
    matValveCover
  );

  // ============================================================================
  // 1. WHEELS & SEMI-SLICK TIRES (grounded at y = 0!)
  // ============================================================================
  if (kitSpec.showWheels) {
    const tireProfile = [
      new THREE.Vector2(rimR - 4, -tireW * 0.42),
      new THREE.Vector2(rimR + sidewall * 0.55, -tireW * 0.50),
      new THREE.Vector2(tireR - 7, -tireW * 0.44),
      new THREE.Vector2(tireR, -tireW * 0.30),
      new THREE.Vector2(tireR, tireW * 0.30),
      new THREE.Vector2(tireR - 7, tireW * 0.44),
      new THREE.Vector2(rimR + sidewall * 0.55, tireW * 0.50),
      new THREE.Vector2(rimR - 4, tireW * 0.42),
    ];
    const tireGeo = new THREE.LatheGeometry(tireProfile, 32);
    tireGeo.rotateX(Math.PI / 2); // Wheel spin axis along Z
    const barrelGeo = new THREE.CylinderGeometry(rimR, rimR, tireW * 0.72, 24);
    barrelGeo.rotateX(Math.PI / 2);
    const lipGeo = new THREE.TorusGeometry(rimR - 6, 6, 8, 24);
    const spokeGeo = new THREE.BoxGeometry(rimR * 1.72, 16, 12);
    const hubCapGeo = new THREE.CylinderGeometry(34, 38, 22, 16);
    hubCapGeo.rotateX(Math.PI / 2);
    disposableGeos.push(tireGeo, barrelGeo, lipGeo, spokeGeo, hubCapGeo);

    const corners: Array<{ x: number; z: number; isLeft: boolean; label: string }> = [
      { x: frontAxleX, z: -ft2, isLeft: true, label: 'FL' },
      { x: frontAxleX, z: ft2, isLeft: false, label: 'FR' },
      { x: rearAxleX, z: -rt2, isLeft: true, label: 'RL' },
      { x: rearAxleX, z: rt2, isLeft: false, label: 'RR' },
    ];

    for (const c of corners) {
      const wg = new THREE.Group();
      const wheelCenter = new THREE.Vector3(c.x, tireR, c.z);

      const tireMesh = new THREE.Mesh(tireGeo, matRubber);
      tireMesh.position.copy(wheelCenter);
      tireMesh.castShadow = castShadow;
      tireMesh.receiveShadow = castShadow;
      wg.add(tireMesh);

      const barrelMesh = new THREE.Mesh(barrelGeo, matCastIron);
      barrelMesh.position.copy(wheelCenter);
      wg.add(barrelMesh);

      const outboardZ = c.isLeft ? c.z - tireW * 0.36 : c.z + tireW * 0.36;
      const lipMesh = new THREE.Mesh(lipGeo, matChrome);
      lipMesh.position.set(c.x, tireR, outboardZ);
      wg.add(lipMesh);

      for (let sIdx = 0; sIdx < 4; sIdx++) {
        const spoke = new THREE.Mesh(spokeGeo, matBillet);
        spoke.position.set(c.x, tireR, outboardZ - (c.isLeft ? -8 : 8));
        spoke.rotation.z = (sIdx * Math.PI) / 4;
        wg.add(spoke);
      }

      const cap = new THREE.Mesh(hubCapGeo, matBlackTrim);
      cap.position.set(c.x, tireR, outboardZ - (c.isLeft ? -4 : 4));
      wg.add(cap);

      const explodeDir = wheelCenter.clone().sub(cageCenter);
      explodeDir.y = 0.08;
      explodeDir.z *= 1.8;
      explodeDir.normalize();
      entries.push({ group: wg, explodeDir });
    }
  }

  // ============================================================================
  // 2. SUSPENSION, UPRIGHTS, BRAKES, COILOVERS, STEERING RACK & REAR AXLE
  // ============================================================================
  if (kitSpec.showSuspension) {
    const suspGroup = new THREE.Group();

    const rotorGeo = new THREE.CylinderGeometry(rimR * 0.78, rimR * 0.78, 18, 24);
    rotorGeo.rotateX(Math.PI / 2);
    const caliperGeo = new THREE.BoxGeometry(58, 92, 46);
    const frontHubGeo = new THREE.CylinderGeometry(42, 42, 68, 16);
    frontHubGeo.rotateX(Math.PI / 2);
    const uprightBlockGeo = new THREE.BoxGeometry(44, 210, 44);
    disposableGeos.push(rotorGeo, caliperGeo, frontHubGeo, uprightBlockGeo);

    // Front Left & Right Uprights, Hubs, Brakes, Coilovers
    const frontSides = [
      {
        sign: -1, // Left (-Z)
        lowBj: flBj,
        upBj: fulBj,
        eUp: eul,
        eLo: ebl,
        trackZ: -ft2,
      },
      {
        sign: 1, // Right (+Z)
        lowBj: frBj,
        upBj: furBj,
        eUp: eur,
        eLo: ebr,
        trackZ: ft2,
      },
    ];

    for (const fs of frontSides) {
      // Billet upright spine connecting upper & lower ball joints
      addOrientedCylinder(
        suspGroup,
        fs.lowBj,
        fs.upBj,
        18,
        18,
        matBillet,
        disposableGeos,
        castShadow,
        12
      );
      const hubPos = new THREE.Vector3(frontAxleX, tireR, fs.trackZ - fs.sign * 52);
      const midUpright = new THREE.Vector3().addVectors(fs.lowBj, fs.upBj).multiplyScalar(0.5);
      addOrientedCylinder(
        suspGroup,
        midUpright,
        hubPos,
        24,
        28,
        matBillet,
        disposableGeos,
        castShadow,
        12
      );

      // Front vented rotor & red caliper
      const rotor = new THREE.Mesh(rotorGeo, matRotor);
      rotor.position.set(frontAxleX, tireR, fs.trackZ - fs.sign * 42);
      suspGroup.add(rotor);

      const caliper = new THREE.Mesh(caliperGeo, matRedAnodized);
      caliper.position.set(frontAxleX - rimR * 0.56, tireR + 18, fs.trackZ - fs.sign * 42);
      suspGroup.add(caliper);

      // Front coilover damper + helical spring
      const shockTop = fs.eUp.clone().add(new THREE.Vector3(frontAxleX - fs.eUp.x, 22, -fs.sign * 20));
      const shockBot = fs.lowBj.clone().lerp(fs.eLo, 0.38).add(new THREE.Vector3(0, 16, 0));
      addOrientedCylinder(
        suspGroup,
        shockBot,
        shockTop,
        12,
        12,
        matChrome,
        disposableGeos,
        castShadow,
        10
      );
      const shockMid = shockTop.clone().lerp(shockBot, 0.52);
      addOrientedCylinder(
        suspGroup,
        shockMid,
        shockTop,
        20,
        20,
        matBillet,
        disposableGeos,
        castShadow,
        12
      );
      const springGeo = makeCoilSpringGeo(
        shockBot.clone().lerp(shockTop, 0.18),
        shockBot.clone().lerp(shockTop, 0.85),
        27,
        5.5,
        7
      );
      disposableGeos.push(springGeo);
      const springMesh = new THREE.Mesh(springGeo, matRedAnodized);
      suspGroup.add(springMesh);
    }

    // Steering rack housing + tie rods + steering column shaft
    const rackL = new THREE.Vector3(frontAxleX - 95, rideHeightMm + 95, -240);
    const rackR = new THREE.Vector3(frontAxleX - 95, rideHeightMm + 95, 240);
    addOrientedCylinder(suspGroup, rackL, rackR, 19, 19, matCastIron, disposableGeos, castShadow, 12);
    const steerArmL = new THREE.Vector3(frontAxleX - 95, rideHeightMm + 115, flBj.z);
    const steerArmR = new THREE.Vector3(frontAxleX - 95, rideHeightMm + 115, frBj.z);
    addOrientedCylinder(suspGroup, rackL, steerArmL, 8, 8, matBlackTrim, disposableGeos, castShadow, 8);
    addOrientedCylinder(suspGroup, rackR, steerArmR, 8, 8, matBlackTrim, disposableGeos, castShadow, 8);
    // Steering column shaft from rack pinion back toward cockpit dash
    const rackPinion = new THREE.Vector3(frontAxleX - 95, rideHeightMm + 110, -145);
    const dashCol = new THREE.Vector3(sbl.x - 190, rideHeightMm + 575, -265);
    addOrientedCylinder(suspGroup, rackPinion, dashCol, 10, 10, matBlackTrim, disposableGeos, castShadow, 10);

    // Rear Axle Assembly (Live Axle vs IRS Diff)
    const rearHubL = new THREE.Vector3(rearAxleX, tireR, -rt2 + 44);
    const rearHubR = new THREE.Vector3(rearAxleX, tireR, rt2 - 44);
    if (kitSpec.rearAxleType === 'live-axle') {
      // Continuous live axle tube + central Escort differential pumpkin
      addOrientedCylinder(
        suspGroup,
        rearHubL,
        rearHubR,
        32,
        32,
        matCastIron,
        disposableGeos,
        castShadow,
        16
      );
      const diffGeo = new THREE.SphereGeometry(96, 18, 14);
      disposableGeos.push(diffGeo);
      const diffMesh = new THREE.Mesh(diffGeo, matCastIron);
      diffMesh.position.set(rearAxleX, tireR, 0);
      diffMesh.scale.set(1.15, 1.0, 0.92);
      diffMesh.castShadow = castShadow;
      suspGroup.add(diffMesh);
    } else {
      // IRS aluminum center diff + dual CV halfshafts
      const irsDiffGeo = new THREE.BoxGeometry(190, 175, 220);
      disposableGeos.push(irsDiffGeo);
      const irsDiff = new THREE.Mesh(irsDiffGeo, matAlloy);
      irsDiff.position.set(rearAxleX, tireR + 12, 0);
      irsDiff.castShadow = castShadow;
      suspGroup.add(irsDiff);
      addOrientedCylinder(
        suspGroup,
        new THREE.Vector3(rearAxleX, tireR + 8, -95),
        rearHubL,
        16,
        16,
        matBlackTrim,
        disposableGeos,
        castShadow,
        10
      );
      addOrientedCylinder(
        suspGroup,
        new THREE.Vector3(rearAxleX, tireR + 8, 95),
        rearHubR,
        16,
        16,
        matBlackTrim,
        disposableGeos,
        castShadow,
        10
      );
    }

    // Rear rotors, calipers & coilovers
    for (const rSign of [-1, 1]) {
      const rz = rSign * (rt2 - 42);
      const rRotor = new THREE.Mesh(rotorGeo, matRotor);
      rRotor.position.set(rearAxleX, tireR, rz);
      rRotor.scale.set(0.92, 0.92, 1);
      suspGroup.add(rRotor);

      const rCal = new THREE.Mesh(caliperGeo, matRedAnodized);
      rCal.position.set(rearAxleX + rimR * 0.5, tireR + 16, rz);
      suspGroup.add(rCal);

      const rShockTop = new THREE.Vector3(
        (rul.x + mul.x) * 0.55,
        rul.y + 40,
        rSign * (Math.abs(rul.z) * 0.85)
      );
      const rShockBot = new THREE.Vector3(rearAxleX, tireR - 25, rSign * (Math.abs(rul.z) * 0.9));
      addOrientedCylinder(suspGroup, rShockBot, rShockTop, 11, 11, matChrome, disposableGeos, castShadow, 10);
      const rSpringGeo = makeCoilSpringGeo(
        rShockBot.clone().lerp(rShockTop, 0.2),
        rShockBot.clone().lerp(rShockTop, 0.85),
        26,
        5.2,
        7
      );
      disposableGeos.push(rSpringGeo);
      suspGroup.add(new THREE.Mesh(rSpringGeo, matRedAnodized));
    }

    entries.push({
      group: suspGroup,
      explodeDir: new THREE.Vector3(0, -0.8, 0),
    });
  }

  // ============================================================================
  // 3. DRIVETRAIN: ENGINE BLOCK, INTAKE, SIDEPIPE EXHAUST, GEARBOX, RADIATOR
  // ============================================================================
  if (kitSpec.showDrivetrain) {
    const driveGroup = new THREE.Group();
    const engCenterX = (sbl.x + ebl.x) * 0.5 + 45;
    const isBeck = kitSpec.enginePreset === 'bike-hayabusa';
    const isDuratec = kitSpec.enginePreset === 'ford-duratec-he';
    // Duratec HE has reversed ports vs Zetec/Miata: intake ITBs on RH (+Z), exhaust/sidepipe on LH (-Z)
    const intakeSide = isDuratec ? 1 : -1;
    const exhaustSide = isDuratec ? -1 : 1;

    // Oil Sump + Lower Block + Cylinder Head
    const sumpGeo = new THREE.BoxGeometry(isBeck ? 280 : 440, 85, isBeck ? 260 : 210);
    const blockGeo = new THREE.BoxGeometry(isBeck ? 290 : 460, isBeck ? 175 : 220, isBeck ? 270 : 205);
    const headGeo = new THREE.BoxGeometry(isBeck ? 300 : 475, isBeck ? 110 : 125, isBeck ? 280 : 225);
    const coverGeo = new THREE.BoxGeometry(isBeck ? 275 : 455, 42, isBeck ? 250 : 195);
    disposableGeos.push(sumpGeo, blockGeo, headGeo, coverGeo);

    const sump = new THREE.Mesh(sumpGeo, matAlloy);
    sump.position.set(engCenterX, rideHeightMm + 52, 0);
    sump.castShadow = castShadow;
    driveGroup.add(sump);

    const block = new THREE.Mesh(blockGeo, isDuratec ? matAlloy : matCastIron);
    block.position.set(engCenterX, rideHeightMm + 170, 0);
    block.castShadow = castShadow;
    driveGroup.add(block);

    const head = new THREE.Mesh(headGeo, matBillet);
    head.position.set(engCenterX, rideHeightMm + 325, 0);
    head.castShadow = castShadow;
    driveGroup.add(head);

    const cover = new THREE.Mesh(coverGeo, matValveCover);
    cover.position.set(engCenterX, rideHeightMm + 398, 0);
    cover.castShadow = castShadow;
    driveGroup.add(cover);

    // 4 Individual Throttle Body / Air Trumpets (LH -Z normally; RH +Z on Duratec HE)
    const trumpetGeo = new THREE.CylinderGeometry(28, 19, 88, 14);
    trumpetGeo.rotateX(Math.PI / 2);
    const railGeo = new THREE.CylinderGeometry(11, 11, 350, 10);
    railGeo.rotateZ(Math.PI / 2);
    disposableGeos.push(trumpetGeo, railGeo);

    for (let c = 0; c < 4; c++) {
      const cx = engCenterX + (c - 1.5) * (isBeck ? 68 : 96);
      const tMesh = new THREE.Mesh(trumpetGeo, matChrome);
      tMesh.position.set(cx, rideHeightMm + 345, intakeSide * (isBeck ? 160 : 148));
      tMesh.rotation.x = -intakeSide * 0.28;
      driveGroup.add(tMesh);
    }

    // 4-into-1 Exhaust Header & Stainless Sidepipe (RH +Z normally; LH -Z on Duratec HE)
    const collectorPos = new THREE.Vector3(
      engCenterX - 245,
      rideHeightMm + 185,
      exhaustSide * (Math.abs(sbr.z) + 75)
    );
    for (let c = 0; c < 4; c++) {
      const cx = engCenterX + (c - 1.5) * (isBeck ? 65 : 94);
      const port = new THREE.Vector3(cx, rideHeightMm + 315, exhaustSide * 110);
      const elbow = new THREE.Vector3(
        cx - 25,
        rideHeightMm + 275,
        exhaustSide * (Math.abs(sbr.z) + 52)
      );
      const midRun = new THREE.Vector3(
        cx - 110,
        rideHeightMm + 205,
        exhaustSide * (Math.abs(sbr.z) + 76)
      );
      const pipeCurve = new THREE.CatmullRomCurve3([port, elbow, midRun, collectorPos]);
      const pipeGeo = new THREE.TubeGeometry(pipeCurve, 20, 17, 10, false);
      disposableGeos.push(pipeGeo);
      const pMesh = new THREE.Mesh(pipeGeo, matStainless);
      pMesh.castShadow = castShadow;
      driveGroup.add(pMesh);
    }

    // Sidepipe Muffler Can + Tailpipe exiting ahead of rear wheel
    const mufflerStart = collectorPos.clone();
    const mufflerEnd = new THREE.Vector3(
      mbr.x + 280,
      rideHeightMm + 160,
      exhaustSide * (Math.abs(sbr.z) + 78)
    );
    addOrientedCylinder(
      driveGroup,
      mufflerStart,
      mufflerEnd,
      46,
      46,
      matStainless,
      disposableGeos,
      castShadow,
      18
    );
    const tailTip = new THREE.Vector3(
      mbr.x + 120,
      rideHeightMm + 150,
      exhaustSide * (Math.abs(sbr.z) + 128)
    );
    addOrientedCylinder(
      driveGroup,
      mufflerEnd,
      tailTip,
      24,
      22,
      matChrome,
      disposableGeos,
      castShadow,
      14
    );

    // Bellhousing + Gearbox inside Transmission Tunnel + Propshaft to Rear Diff
    const bellGeo = new THREE.CylinderGeometry(92, 138, 195, 16);
    bellGeo.rotateZ(Math.PI / 2);
    const gboxGeo = new THREE.BoxGeometry(390, 165, 155);
    disposableGeos.push(bellGeo, gboxGeo);

    const bell = new THREE.Mesh(bellGeo, matAlloy);
    bell.position.set(sbl.x + 40, rideHeightMm + 155, 0);
    driveGroup.add(bell);

    const gbox = new THREE.Mesh(gboxGeo, matAlloy);
    gbox.position.set(sbl.x - 245, rideHeightMm + 155, 0);
    driveGroup.add(gbox);

    // Propshaft down tunnel to rear diff
    addOrientedCylinder(
      driveGroup,
      new THREE.Vector3(sbl.x - 435, rideHeightMm + 160, 0),
      new THREE.Vector3(rearAxleX + 90, tireR, 0),
      26,
      26,
      matBlackTrim,
      disposableGeos,
      castShadow,
      12
    );

    // Front Aluminum Radiator & Silicone Coolant Hoses
    const radGeo = new THREE.BoxGeometry(58, 300, Math.abs(fbl.z) * 1.65);
    disposableGeos.push(radGeo);
    const rad = new THREE.Mesh(radGeo, matAlloy);
    rad.position.set(fbl.x - 135, rideHeightMm + 195, 0);
    rad.rotation.z = 0.22; // Angled forward for nosecone clearance
    rad.castShadow = castShadow;
    driveGroup.add(rad);

    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(engCenterX + 225, rideHeightMm + 335, -45),
      new THREE.Vector3(fbl.x - 260, rideHeightMm + 335, -95),
      new THREE.Vector3(fbl.x - 135, rideHeightMm + 295, -Math.abs(fbl.z) * 0.6),
    ]);
    const hoseGeo = new THREE.TubeGeometry(hoseCurve, 14, 15, 8, false);
    disposableGeos.push(hoseGeo);
    driveGroup.add(new THREE.Mesh(hoseGeo, matValveCover));

    entries.push({
      group: driveGroup,
      explodeDir: new THREE.Vector3(0.45, 0.85, 0).normalize(),
    });
  }

  // ============================================================================
  // 4. BRUSHED 5052 ALUMINUM SHEET PANELS
  // ============================================================================
  if (kitSpec.showAlloySkins) {
    const alloyGroup = new THREE.Group();
    const outOffset = 14; // Sit flush outside 1" square tube skin

    const pushPanel = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
      const geo = createQuadPanelGeo(a, b, c, d);
      disposableGeos.push(geo);
      const m = new THREE.Mesh(geo, matAlloy);
      m.castShadow = castShadow;
      m.receiveShadow = castShadow;
      alloyGroup.add(m);
    };

    const yDn = (p: THREE.Vector3, dy: number) => p.clone().add(new THREE.Vector3(0, dy, 0));
    const zOut = (p: THREE.Vector3, dz: number) =>
      p.clone().add(new THREE.Vector3(0, 0, Math.sign(p.z || 1) * dz));

    // Underbody Floor Pan (Rear Cockpit -> Scuttle -> Engine Bay)
    pushPanel(yDn(mbl, -14), yDn(mbr, -14), yDn(sbr, -14), yDn(sbl, -14));
    pushPanel(yDn(sbl, -14), yDn(sbr, -14), yDn(ebr, -14), yDn(ebl, -14));
    pushPanel(yDn(rbl, -14), yDn(rbr, -14), yDn(mbr, -14), yDn(mbl, -14));

    // Outer Cockpit + Rear Quarter Skins (L & R)
    pushPanel(zOut(rbl, outOffset), zOut(sbl, outOffset), zOut(sul, outOffset), zOut(rul, outOffset));
    pushPanel(zOut(rbr, outOffset), zOut(sbr, outOffset), zOut(sur, outOffset), zOut(rur, outOffset));

    // Engine Bay Lower Side Skins (S -> E, L & R)
    pushPanel(zOut(sbl, outOffset), zOut(ebl, outOffset), zOut(eul, outOffset), zOut(sul, outOffset));
    pushPanel(zOut(sbr, outOffset), zOut(ebr, outOffset), zOut(eur, outOffset), zOut(sur, outOffset));

    // Scuttle Firewall & Rear Cockpit Bulkhead
    pushPanel(sbl, sbr, sur, sul);
    pushPanel(mbl, mbr, mur, mul);

    // Transmission Tunnel U-Channel Cover (Sides + Top)
    pushPanel(tblR, tblF, tulF, tulR);
    pushPanel(tbrR, tbrF, turF, turR);
    pushPanel(tulR, tulF, turF, turR);

    // Rear Boot Deck Panel
    pushPanel(rul, rur, mur, mul);

    entries.push({
      group: alloyGroup,
      explodeDir: new THREE.Vector3(0, -0.35, 0),
    });
  }

  // ============================================================================
  // 5. COSMETIC BODYWORK: NOSECONE, WINGS, BONNET, SCREEN, SEATS & LIGHTS
  // ============================================================================
  if (kitSpec.showBodywork) {
    const bodyGroup = new THREE.Group();
    const noseTipX = fbl.x + 265;
    const noseTipW = Math.abs(fbl.z) * 0.62;
    const noseTipBotY = rideHeightMm + 32;
    const noseTipTopY = ful.y - 45;

    // 5a. Sculpted GRP Tapered Nosecone Shell
    const nFL = new THREE.Vector3(noseTipX, noseTipBotY, -noseTipW);
    const nFR = new THREE.Vector3(noseTipX, noseTipBotY, noseTipW);
    const nUL = new THREE.Vector3(noseTipX - 35, noseTipTopY, -noseTipW * 0.92);
    const nUR = new THREE.Vector3(noseTipX - 35, noseTipTopY, noseTipW * 0.92);
    const fBLOut = fbl.clone().add(new THREE.Vector3(0, -10, -14));
    const fBROut = fbr.clone().add(new THREE.Vector3(0, -10, 14));
    const fULOut = ful.clone().add(new THREE.Vector3(0, 14, -14));
    const fUROut = fur.clone().add(new THREE.Vector3(0, 14, 14));
    const eULOut = eul.clone().add(new THREE.Vector3(0, 16, -14));
    const eUROut = eur.clone().add(new THREE.Vector3(0, 16, 14));

    const pushBodyQuad = (
      a: THREE.Vector3,
      b: THREE.Vector3,
      c: THREE.Vector3,
      d: THREE.Vector3,
      mat: THREE.Material = matBodyPaint
    ) => {
      const g = createQuadPanelGeo(a, b, c, d);
      disposableGeos.push(g);
      const mesh = new THREE.Mesh(g, mat);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = castShadow;
      bodyGroup.add(mesh);
    };

    // Nosecone top, left & right cheeks + E->F front cowl bridge
    pushBodyQuad(nUL, nUR, fUROut, fULOut);
    pushBodyQuad(fULOut, fUROut, eUROut, eULOut);
    pushBodyQuad(nFL, fBLOut, fULOut, nUL);
    pushBodyQuad(nFR, fBROut, fUROut, nUR);
    // Dark recessed radiator grille opening at nose mouth
    pushBodyQuad(
      new THREE.Vector3(noseTipX - 8, noseTipBotY + 18, -noseTipW * 0.85),
      new THREE.Vector3(noseTipX - 8, noseTipBotY + 18, noseTipW * 0.85),
      new THREE.Vector3(noseTipX - 36, noseTipTopY - 25, noseTipW * 0.78),
      new THREE.Vector3(noseTipX - 36, noseTipTopY - 25, -noseTipW * 0.78),
      matBlackTrim
    );
    // Chrome grille rim bezel
    const grilleBarGeo = new THREE.BoxGeometry(8, 12, noseTipW * 1.6);
    disposableGeos.push(grilleBarGeo);
    for (let gRow = 0; gRow < 3; gRow++) {
      const bar = new THREE.Mesh(grilleBarGeo, matChrome);
      bar.position.set(noseTipX - 18 - gRow * 7, noseTipBotY + 65 + gRow * 48, 0);
      bodyGroup.add(bar);
    }

    // 5b. Scuttle Cowl Deck (arched over S station)
    const scFwdL = sul.clone().add(new THREE.Vector3(145, 0, -14));
    const scFwdR = sur.clone().add(new THREE.Vector3(145, 0, 14));
    const scPeakL = scul.clone().add(new THREE.Vector3(15, 12, 0));
    const scPeakR = scur.clone().add(new THREE.Vector3(15, 12, 0));
    const scPeakFwdL = scPeakL.clone().add(new THREE.Vector3(135, -18, 0));
    const scPeakFwdR = scPeakR.clone().add(new THREE.Vector3(135, -18, 0));
    const cowlMat = kitSpec.hoodStyle === 'painted' ? matBodyPaint : matAlloy;
    pushBodyQuad(scPeakL, scPeakR, scPeakFwdR, scPeakFwdL, cowlMat);
    pushBodyQuad(sul.clone().add(new THREE.Vector3(0, 0, -14)), scPeakL, scPeakFwdL, scFwdL, cowlMat);
    pushBodyQuad(sur.clone().add(new THREE.Vector3(0, 0, 14)), scPeakR, scPeakFwdR, scFwdR, cowlMat);

    // 5c. Optional Bonnet / Hood (alloy-louvered or painted)
    if (kitSpec.hoodStyle !== 'open') {
      const bonnetMat = kitSpec.hoodStyle === 'alloy-louvered' ? matAlloy : matBodyPaint;
      pushBodyQuad(scPeakFwdL, scPeakFwdR, eUROut, eULOut, bonnetMat);
      pushBodyQuad(scFwdL, scPeakFwdL, eULOut, sul.clone().lerp(eul, 0.99).add(new THREE.Vector3(0, 14, -14)), bonnetMat);
      pushBodyQuad(scFwdR, scPeakFwdR, eUROut, sur.clone().lerp(eur, 0.99).add(new THREE.Vector3(0, 14, 14)), bonnetMat);

      if (kitSpec.hoodStyle === 'alloy-louvered') {
        const louverGeo = new THREE.BoxGeometry(22, 6, 130);
        disposableGeos.push(louverGeo);
        for (let lv = 0; lv < 6; lv++) {
          const lx = eULOut.x + 65 + lv * 52;
          const t = (lx - eULOut.x) / Math.max(1, scPeakFwdL.x - eULOut.x);
          const ly = THREE.MathUtils.lerp(eULOut.y + 4, scPeakFwdL.y + 4, t);
          for (const sideZ of [-110, 110]) {
            const louv = new THREE.Mesh(louverGeo, matCastIron);
            louv.position.set(lx, ly, sideZ);
            bodyGroup.add(louv);
          }
        }
      }
    }

    // 5d. Front Cycle Wings over Front Wheels + Flared Rear Wing Arches
    const frontFenderGeo = new THREE.CylinderGeometry(
      tireR + 28,
      tireR + 28,
      tireW + 24,
      20,
      1,
      true,
      -0.85,
      1.75
    );
    frontFenderGeo.rotateX(Math.PI / 2);
    const rearFenderGeo = new THREE.CylinderGeometry(
      tireR + 34,
      tireR + 34,
      tireW + 46,
      22,
      1,
      true,
      -1.25,
      2.5
    );
    rearFenderGeo.rotateX(Math.PI / 2);
    disposableGeos.push(frontFenderGeo, rearFenderGeo);

    for (const fSign of [-1, 1]) {
      const fWing = new THREE.Mesh(frontFenderGeo, matBodyPaint);
      fWing.position.set(frontAxleX, tireR, fSign * ft2);
      fWing.castShadow = castShadow;
      bodyGroup.add(fWing);

      // Cycle wing tubular stay to front upright
      const stayOrigin = new THREE.Vector3(frontAxleX, tireR + 125, fSign * (ft2 - 125));
      const stayTip = new THREE.Vector3(frontAxleX + 45, tireR + tireR * 0.92, fSign * ft2);
      addOrientedCylinder(bodyGroup, stayOrigin, stayTip, 7, 7, matBlackTrim, disposableGeos, castShadow, 8);

      // Rear flared GRP wing arch + tail lamp pod
      const rWing = new THREE.Mesh(rearFenderGeo, matBodyPaint);
      rWing.position.set(rearAxleX, tireR, fSign * (rt2 - 10));
      rWing.castShadow = castShadow;
      bodyGroup.add(rWing);

      const tailPodGeo = new THREE.CylinderGeometry(28, 28, 32, 14);
      tailPodGeo.rotateZ(Math.PI / 2);
      disposableGeos.push(tailPodGeo);
      const tailPod = new THREE.Mesh(tailPodGeo, matTailLamp);
      tailPod.position.set(rearAxleX - tireR * 0.85, tireR + 75, fSign * (rt2 - 15));
      bodyGroup.add(tailPod);
    }

    // 5e. Twin 5.75" Classic Chrome Headlights
    const hlBodyGeo = new THREE.SphereGeometry(74, 16, 12);
    const hlRimGeo = new THREE.TorusGeometry(66, 8, 10, 20);
    hlRimGeo.rotateY(Math.PI / 2);
    const hlLensGeo = new THREE.CylinderGeometry(64, 64, 10, 18);
    hlLensGeo.rotateZ(Math.PI / 2);
    disposableGeos.push(hlBodyGeo, hlRimGeo, hlLensGeo);

    for (const hSign of [-1, 1]) {
      const hlPos = new THREE.Vector3(fbl.x - 140, ful.y + 72, hSign * (Math.abs(fbl.z) + 165));
      const stalkStart = new THREE.Vector3(fbl.x - 165, ful.y - 25, hSign * Math.abs(fbl.z));
      addOrientedCylinder(bodyGroup, stalkStart, hlPos, 11, 11, matBlackTrim, disposableGeos, castShadow, 8);

      const hlShell = new THREE.Mesh(hlBodyGeo, matChrome);
      hlShell.position.copy(hlPos);
      hlShell.scale.set(1.25, 1, 1);
      hlShell.castShadow = castShadow;
      bodyGroup.add(hlShell);

      const hlRim = new THREE.Mesh(hlRimGeo, matChrome);
      hlRim.position.set(hlPos.x + 68, hlPos.y, hlPos.z);
      bodyGroup.add(hlRim);

      const hlLens = new THREE.Mesh(hlLensGeo, matLens);
      hlLens.position.set(hlPos.x + 68, hlPos.y, hlPos.z);
      bodyGroup.add(hlLens);
    }

    // 5f. Full Windscreen vs Aero-Screen
    const scrWidth = Math.abs(scul.z) * 2.02;
    if (kitSpec.screenStyle === 'full-windscreen') {
      const scrHeight = 310;
      const scrGroup = new THREE.Group();
      scrGroup.position.set(scul.x - 25, scul.y + scrHeight * 0.45, 0);
      scrGroup.rotation.z = 0.36; // Classic ~21 deg windscreen rake

      const frameTopGeo = new THREE.BoxGeometry(20, 20, scrWidth + 24);
      const frameSideGeo = new THREE.BoxGeometry(22, scrHeight, 22);
      const glassGeo = new THREE.PlaneGeometry(scrWidth, scrHeight - 28);
      glassGeo.rotateY(Math.PI / 2);
      disposableGeos.push(frameTopGeo, frameSideGeo, glassGeo);

      const fTop = new THREE.Mesh(frameTopGeo, matAlloy);
      fTop.position.set(0, scrHeight * 0.5, 0);
      scrGroup.add(fTop);

      const fBot = new THREE.Mesh(frameTopGeo, matAlloy);
      fBot.position.set(0, -scrHeight * 0.5, 0);
      scrGroup.add(fBot);

      for (const sSign of [-1, 1]) {
        const pillar = new THREE.Mesh(frameSideGeo, matAlloy);
        pillar.position.set(0, 0, sSign * (scrWidth * 0.5));
        scrGroup.add(pillar);
      }

      const glassMesh = new THREE.Mesh(glassGeo, matGlass);
      glassMesh.renderOrder = 2;
      scrGroup.add(glassMesh);
      bodyGroup.add(scrGroup);
    } else {
      // Twin-bubble race aeroscreen
      const aeroGeo = new THREE.CylinderGeometry(110, 125, scrWidth * 0.92, 16, 1, true, 0, Math.PI * 0.55);
      aeroGeo.rotateX(Math.PI / 2);
      disposableGeos.push(aeroGeo);
      const aero = new THREE.Mesh(aeroGeo, matBlackTrim);
      aero.position.set(scul.x - 35, scul.y + 8, 0);
      aero.rotation.z = 0.35;
      bodyGroup.add(aero);
    }

    // 5g. Cockpit Twin Bucket Seats, Rail-to-Tunnel Seat/Crotch Crossbars, Harnesses, Steering Wheel, Dash & Shifter
    const hml = toWorld('HML', [-12, 495, 567]);
    const hmr = toWorld('HMR', [-12, -495, 567]);
    const seatBaseGeo = new THREE.BoxGeometry(420, 75, 345);
    const seatBackGeo = new THREE.BoxGeometry(75, 560, 345);
    const steeringRimGeo = new THREE.TorusGeometry(148, 16, 10, 24);
    steeringRimGeo.rotateY(Math.PI / 2);
    const dashGeo = new THREE.BoxGeometry(16, 185, Math.abs(sul.z) * 1.9);
    const gaugeGeo = new THREE.CylinderGeometry(42, 42, 18, 16);
    gaugeGeo.rotateZ(Math.PI / 2);
    const collarGeo = new THREE.CylinderGeometry(18, 18, 10, 14);
    collarGeo.rotateX(Math.PI / 2);
    const wrapGeo = new THREE.CylinderGeometry(15, 15, 46, 12);
    wrapGeo.rotateX(Math.PI / 2);
    disposableGeos.push(seatBaseGeo, seatBackGeo, steeringRimGeo, dashGeo, gaugeGeo, collarGeo, wrapGeo);

    const seatCenterZ = (Math.abs(tblR.z) + Math.abs(mbl.z)) * 0.5;
    const crossSpanZ = Math.max(120, Math.abs(mbl.z) - Math.abs(tblR.z));
    const seatCrossGeo = new THREE.BoxGeometry(25, 25, crossSpanZ);
    const crotchRailGeo = new THREE.BoxGeometry(265, 20, 34);
    disposableGeos.push(seatCrossGeo, crotchRailGeo);

    for (const sSign of [-1, 1]) {
      const sz = sSign * seatCenterZ;

      // Twin 25x25 mm welded rail-to-tunnel seat/harness crossbars + longitudinal crotch bridge (floorpan isolation)
      for (const barX of [mbl.x + 150, mbl.x + 410]) {
        const sCross = new THREE.Mesh(seatCrossGeo, matCastIron);
        sCross.position.set(barX, rideHeightMm + 14, sz);
        sCross.castShadow = castShadow;
        bodyGroup.add(sCross);
      }
      const cBridge = new THREE.Mesh(crotchRailGeo, matCastIron);
      cBridge.position.set(mbl.x + 280, rideHeightMm + 14, sz);
      bodyGroup.add(cBridge);

      const sBase = new THREE.Mesh(seatBaseGeo, matBlackTrim);
      sBase.position.set(mbl.x + 280, rideHeightMm + 52, sz);
      sBase.castShadow = castShadow;
      bodyGroup.add(sBase);

      const sBack = new THREE.Mesh(seatBackGeo, matBlackTrim);
      sBack.position.set(mbl.x + 95, rideHeightMm + 315, sz);
      sBack.rotation.z = 0.24;
      sBack.castShadow = castShadow;
      bodyGroup.add(sBack);

      // Shoulder harness straps routed directly from Main Hoop HML–HMR bar (-5° to -15° downward) with anti-slip collars
      for (const hOff of [-58, 58]) {
        const barZ = sz + hOff;
        const tBar = THREE.MathUtils.clamp((barZ - hmr.z) / Math.max(1, hml.z - hmr.z), 0, 1);
        const barAnchor = new THREE.Vector3(
          THREE.MathUtils.lerp(hmr.x, hml.x, tBar),
          THREE.MathUtils.lerp(hmr.y, hml.y, tBar),
          barZ
        );
        const slotTarget = new THREE.Vector3(
          mbl.x + 48,
          rideHeightMm + 582,
          barZ
        );
        const strapVec = new THREE.Vector3().subVectors(slotTarget, barAnchor);
        const strapLen = Math.max(40, strapVec.length());
        const strapGeo = new THREE.BoxGeometry(strapLen, 9, 44);
        disposableGeos.push(strapGeo);
        const strap = new THREE.Mesh(strapGeo, matRedAnodized);
        strap.position.copy(barAnchor).add(slotTarget).multiplyScalar(0.5);
        strap.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), strapVec.normalize());
        bodyGroup.add(strap);

        const wrap = new THREE.Mesh(wrapGeo, matRedAnodized);
        wrap.position.copy(barAnchor);
        bodyGroup.add(wrap);

        for (const cOff of [-29, 29]) {
          const collar = new THREE.Mesh(collarGeo, matBillet);
          collar.position.set(barAnchor.x, barAnchor.y, barAnchor.z + cOff);
          bodyGroup.add(collar);
        }
      }
    }

    // Aluminum Dashboard + Gauges
    const dash = new THREE.Mesh(dashGeo, matAlloy);
    dash.position.set(sul.x - 18, sul.y + 22, 0);
    bodyGroup.add(dash);
    for (const gz of [-340, -210, -65, 65, 220]) {
      const gMesh = new THREE.Mesh(gaugeGeo, matBlackTrim);
      gMesh.position.set(sul.x - 24, sul.y + 42, gz);
      bodyGroup.add(gMesh);
    }

    // Deep-dish steering wheel (Driver Left, -Z)
    const wheelRim = new THREE.Mesh(steeringRimGeo, matRubber);
    wheelRim.position.set(sul.x - 195, rideHeightMm + 575, -seatCenterZ);
    wheelRim.rotation.z = -0.22;
    bodyGroup.add(wheelRim);

    // Gearshift lever on central tunnel
    addOrientedCylinder(
      bodyGroup,
      new THREE.Vector3(sbl.x - 290, tulF.y, 0),
      new THREE.Vector3(sbl.x - 325, tulF.y + 135, 0),
      8,
      10,
      matChrome,
      disposableGeos,
      castShadow,
      8
    );
    const knobGeo = new THREE.SphereGeometry(20, 12, 10);
    disposableGeos.push(knobGeo);
    const knob = new THREE.Mesh(knobGeo, matBillet);
    knob.position.set(sbl.x - 325, tulF.y + 142, 0);
    bodyGroup.add(knob);

    entries.push({
      group: bodyGroup,
      explodeDir: new THREE.Vector3(0, 1.0, 0),
    });
  }

  return entries;
}
