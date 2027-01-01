import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  buildCageGeometryFromTemplate,
  createDefaultEscortDimensions,
  createDefaultFiaPrimarySpec,
  createDefaultFiaSecondarySpec,
  createDefaultRs200Dimensions,
  migrateLegacyEscortGr4FloorNodes,
} from '../cageTemplates';
import { calculateCageAssembly } from '../cageAssemblyMath';
import {
  buildEscortMk2SolidModel,
  ESCORT_ARCH_FLARE_OPTIONS,
  getEscortArchFlareMetrics,
} from '../escortMk2SolidRenderer3d';
import {
  buildEscortHardware3D,
  computeEscortRearAxleSpec,
} from '../escortHardware3d';
import { buildShowroomScene } from '../solidShowroomBuilder';
import {
  computeRearTireGeometryMm,
  computeTireGeometryMm,
  getWheelTirePresetsForVehicle,
  RS200_LIVERY_OPTIONS,
} from '../rs200SolidRenderer3d';
import {
  ESCORT_MK2_DATUM_TABLE,
  ESCORT_MK2_GR4_MSUK_279,
  ESCORT_MK2_MAGNUM_PANELS,
  ESCORT_MK2_SECTION_44_9,
  getEscortMk2DatumCoordinates,
  getEscortMk2Group4EnvelopeCompliance,
  getEscortMk2JigCheckDiagonals,
  getEscortMk2StrutTowerGeometry,
} from '../../data/escortMk2ChassisData';
import { buildEscortMk2ChassisDatum3d } from '../escortMk2Chassis3d';
import { buildVehicleInternalPanels3D } from '../vehicleInternalPanels3d';
import { buildEscortTubularFrontEnd3d } from '../escortTubularFrontEnd3d';
import {
  buildVehicleWireframe,
  ESCORT_FRONT_BUMPER_OPTIONS,
  getEscortWheelTrackSpec,
  OPAQUE_SHELL_FINISH_OPTIONS,
  VEHICLE_WHEEL_DESIGN_OPTIONS,
} from '../vehicleWireframes';
import { buildEscortMk2JigCheckPDF } from '../escortMk2JigPdf';
import { calculateFrontKinematics, FRONT_KINEMATICS_PRESETS } from '../frontKinematicsMath';

describe('Ford Escort Mk2 RS1800 Group 4 Tarmac solid PBR model', () => {
  it('matches FIA Group 4 tarmac height (1,384 mm), flush ground contact (0 mm), and houses the escort-gr4 cage', () => {
    const dims = createDefaultEscortDimensions('mm');
    const escort = buildEscortMk2SolidModel(dims, 1.0, {
      livery: 'rally-livery',
      showWheels: true,
      showContactShadow: false,
    });

    expect(escort.geometries.length).toBeGreaterThan(20);
    expect(escort.materials.length).toBeGreaterThan(10);

    escort.group.updateMatrixWorld(true);
    const bodyBox = new THREE.Box3();
    const tmp = new THREE.Box3();
    let meshCount = 0;
    escort.group.traverse((obj) => {
      if (obj.userData.isGroundShadow) return;
      const m = obj as THREE.Mesh;
      if (!m.isMesh || !m.geometry) return;
      meshCount++;
      m.geometry.computeBoundingBox();
      if (m.geometry.boundingBox) {
        tmp.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
        bodyBox.union(tmp);
      }
    });

    const rideHeightMm = 135;
    expect(meshCount).toBeGreaterThan(50);
    expect(bodyBox.min.y + rideHeightMm).toBeCloseTo(0, 1); // 13" Minilite tires flush on y=0
    expect(bodyBox.max.y + rideHeightMm).toBeCloseTo(1384, 1); // Exact FIA Gr.4 curb height
    // Overall length including bumpers & Cibie pods (shell = 3,978 mm)
    expect(bodyBox.max.x - bodyBox.min.x).toBeGreaterThanOrEqual(3978);
    expect(bodyBox.max.x - bodyBox.min.x).toBeLessThanOrEqual(4140);
    // Overall width including door mirrors (Gr.4 tarmac box arches = 1,700 mm)
    expect(bodyBox.max.z - bodyBox.min.z).toBeGreaterThanOrEqual(1700);
    expect(bodyBox.max.z - bodyBox.min.z).toBeLessThanOrEqual(1830);

    // Confirm escort-gr4 cage sits cleanly inside the body envelope
    const primary = createDefaultFiaPrimarySpec('mm');
    const secondary = createDefaultFiaSecondarySpec('mm');
    const built = buildCageGeometryFromTemplate('escort-gr4', dims, primary, secondary, 'mm');
    const res = calculateCageAssembly(
      {
        templateId: 'escort-gr4',
        projectName: built.projectName,
        ruleStandard: built.ruleStandard,
        primarySpec: primary,
        secondarySpec: secondary,
        stockStickLength: 6000,
        sawKerf: 2.4,
        weldGap: 1.0,
        dimensions: dims,
        nodes: built.nodes,
        members: built.members,
      },
      'mm'
    );
    for (const m of res.members) {
      for (const pt of m.points3D) {
        expect(pt.x).toBeGreaterThan(bodyBox.min.x + 150);
        expect(pt.x).toBeLessThan(bodyBox.max.x - 150);
        expect(Math.abs(pt.y)).toBeLessThan(785);
        expect(pt.z + rideHeightMm).toBeLessThan(1384);
      }
    }

    for (const g of escort.geometries) g.dispose();
    for (const m of escort.materials) m.dispose();
    for (const t of escort.textures) t.dispose();
  });

  it('wires dedicated Escort Mk2 Gr.4 solid PBR model into 3D Solid Studio across solid & X-Ray modes', () => {
    const dims = createDefaultEscortDimensions('mm');
    const primary = createDefaultFiaPrimarySpec('mm');
    const secondary = createDefaultFiaSecondarySpec('mm');
    const built = buildCageGeometryFromTemplate('escort-gr4', dims, primary, secondary, 'mm');
    const res = calculateCageAssembly(
      {
        templateId: 'escort-gr4',
        projectName: built.projectName,
        ruleStandard: built.ruleStandard,
        primarySpec: primary,
        secondarySpec: secondary,
        stockStickLength: 6000,
        sawKerf: 2.4,
        weldGap: 1.0,
        dimensions: dims,
        nodes: built.nodes,
        members: built.members,
      },
      'mm'
    );

    const solidScene = buildShowroomScene({
      vehicleModel: 'escort-mk2',
      dims,
      unit: 'mm',
      templateId: 'escort-gr4',
      cageResult: res,
      cageNodes: built.nodes,
      bodyMode: 'solid',
      livery: 'rally-livery',
      cageFinish: 'amber',
    });
    expect(solidScene.root.getObjectByName('escort-mk2-gr4-solid-model')).toBeDefined();
    expect(solidScene.memberEntries.length).toBe(res.members.length);
    expect(solidScene.clickableMeshes.length).toBeGreaterThanOrEqual(res.members.length);
    solidScene.dispose();

    const xrayScene = buildShowroomScene({
      vehicleModel: 'escort-mk2',
      dims,
      unit: 'mm',
      templateId: 'escort-gr4',
      cageResult: res,
      cageNodes: built.nodes,
      bodyMode: 'xray',
      livery: 'ford-blue',
      cageFinish: 'chromoly',
    });
    expect(xrayScene.root.getObjectByName('escort-mk2-gr4-solid-model')).toBeDefined();
    xrayScene.dispose();
  });

  it('exposes the full Signal paint range (Yellow, Orange, Red, Green, Blue) with valid PBR materials', () => {
    const dims = createDefaultEscortDimensions('mm');
    const signalIds = [
      'signal-yellow',
      'signal-orange',
      'signal-red',
      'signal-green',
      'signal-blue',
    ] as const;
    for (const id of signalIds) {
      const opt = RS200_LIVERY_OPTIONS.find((o) => o.id === id);
      expect(opt).toBeDefined();
      const escort = buildEscortMk2SolidModel(dims, 1.0, {
        livery: id,
        showWheels: false,
        showContactShadow: false,
      });
      expect(escort.geometries.length).toBeGreaterThan(20);
      for (const g of escort.geometries) g.dispose();
      for (const m of escort.materials) m.dispose();
      for (const t of escort.textures) t.dispose();
    }
  });

  it('computes exact metric tyre dimensions and keeps wheels flush on y=0 across custom sizes and offsets', () => {
    const gr4 = computeTireGeometryMm({ rimDiaIn: 13, tireWidthMm: 225, aspectRatioPct: 60 });
    expect(gr4.tireDiaMm).toBeCloseTo(600.2, 4);
    expect(gr4.tireRadiusMm).toBeCloseTo(300.1, 4);

    const tarmac15 = computeTireGeometryMm({ rimDiaIn: 15, tireWidthMm: 205, aspectRatioPct: 50 });
    expect(tarmac15.tireDiaMm).toBeCloseTo(586.0, 4);

    const rsEvo = computeTireGeometryMm({ rimDiaIn: 17, tireWidthMm: 245, aspectRatioPct: 40 });
    expect(rsEvo.tireDiaMm).toBeCloseTo(627.8, 4);

    const rsTarmac18 = computeTireGeometryMm({ rimDiaIn: 18, tireWidthMm: 255, aspectRatioPct: 35 });
    expect(rsTarmac18.tireDiaMm).toBeCloseTo(635.7, 4);
    expect(rsTarmac18.rollingCircMm).toBeCloseTo(Math.PI * 635.7, 3);

    const measureBounds = (root: THREE.Object3D) => {
      root.updateMatrixWorld(true);
      const box = new THREE.Box3();
      const tmp = new THREE.Box3();
      let hasNaN = false;
      root.traverse((obj) => {
        if (obj.userData.isGroundShadow) return;
        const m = obj as THREE.Mesh;
        if (!m.isMesh || !m.geometry) return;
        const pos = m.geometry.attributes.position;
        if (pos) {
          for (let i = 0; i < pos.count; i++) {
            if (!Number.isFinite(pos.getX(i)) || !Number.isFinite(pos.getY(i)) || !Number.isFinite(pos.getZ(i))) {
              hasNaN = true;
            }
          }
        }
        m.geometry.computeBoundingBox();
        if (m.geometry.boundingBox) {
          tmp.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
          box.union(tmp);
        }
      });
      return { box, hasNaN };
    };

    const escortDims = createDefaultEscortDimensions('mm');
    const escortCustom = buildShowroomScene({
      vehicleModel: 'escort-mk2',
      dims: escortDims,
      unit: 'mm',
      templateId: 'escort-gr4',
      bodyMode: 'solid',
      livery: 'signal-yellow',
      cageFinish: 'chromoly',
      wheelTire: { rimDiaIn: 15, tireWidthMm: 225, aspectRatioPct: 45, offsetDeltaMm: 0 },
    });
    expect(escortCustom.rideHeightMm).toBeCloseTo(291.75 - 165, 3);
    const eBounds = measureBounds(escortCustom.root);
    expect(eBounds.hasNaN).toBe(false);
    expect(eBounds.box.min.y).toBeCloseTo(0, 1);
    const measureWheelSpanZ = (root: THREE.Object3D) => {
      root.updateMatrixWorld(true);
      let minZ = Infinity;
      let maxZ = -Infinity;
      const tmp = new THREE.Box3();
      root.traverse((obj) => {
        if (obj.userData.isGroundShadow) return;
        const m = obj as THREE.Mesh;
        if (!m.isMesh || !m.geometry) return;
        m.geometry.computeBoundingBox();
        if (!m.geometry.boundingBox) return;
        tmp.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
        // Wheel assemblies sit below door-mirror height (~850 mm)
        if (tmp.max.y < 650 && tmp.min.y < 5) {
          minZ = Math.min(minZ, tmp.min.z);
          maxZ = Math.max(maxZ, tmp.max.z);
        }
      });
      return maxZ - minZ;
    };

    const escortWide = buildShowroomScene({
      vehicleModel: 'escort-mk2',
      dims: escortDims,
      unit: 'mm',
      templateId: 'escort-gr4',
      bodyMode: 'solid',
      livery: 'signal-yellow',
      cageFinish: 'chromoly',
      wheelTire: { rimDiaIn: 15, tireWidthMm: 255, aspectRatioPct: 45, offsetDeltaMm: 25 },
    });
    const wBounds = measureBounds(escortWide.root);
    expect(wBounds.hasNaN).toBe(false);
    expect(wBounds.box.min.y).toBeCloseTo(0, 1);
    const narrowSpan = measureWheelSpanZ(escortCustom.root);
    const wideSpan = measureWheelSpanZ(escortWide.root);
    // Exact delta: 2 * (offsetDeltaMm 25 + halfWidth delta 15) = 80 mm wider overall across tyres
    expect(wideSpan - narrowSpan).toBeCloseTo(80, 0);
    escortCustom.dispose();
    escortWide.dispose();

    const rsDims = createDefaultRs200Dimensions('mm');
    const rsCustom = buildShowroomScene({
      vehicleModel: 'rs200-groupb',
      dims: rsDims,
      unit: 'mm',
      templateId: 'rs200-spaceframe',
      bodyMode: 'solid',
      livery: 'signal-red',
      cageFinish: 'chromoly',
      wheelTire: { rimDiaIn: 18, tireWidthMm: 255, aspectRatioPct: 35, offsetDeltaMm: 10 },
    });
    expect(rsCustom.rideHeightMm).toBeCloseTo(317.85 - 195, 3);
    const rBounds = measureBounds(rsCustom.root);
    expect(rBounds.hasNaN).toBe(false);
    expect(rBounds.box.min.y).toBeCloseTo(0, 1);
    rsCustom.dispose();
  });

  it('builds substantial period-proportioned solid A, B, and C pillars on Escort Mk2 Gr.4', () => {
    const dims = createDefaultEscortDimensions('mm');
    const escort = buildEscortMk2SolidModel(dims, 1.0, {
      livery: 'signal-yellow',
      showWheels: false,
      showContactShadow: false,
    });
    escort.group.updateMatrixWorld(true);

    const aLeft = escort.group.getObjectByName('escort-a-pillar-left') as THREE.Mesh | undefined;
    const bLeft = escort.group.getObjectByName('escort-b-pillar-left') as THREE.Mesh | undefined;
    const cLeft = escort.group.getObjectByName('escort-c-pillar-left') as THREE.Mesh | undefined;
    expect(aLeft).toBeDefined();
    expect(bLeft).toBeDefined();
    expect(cLeft).toBeDefined();

    // Measure waist/base X span of each pillar's outer face directly from vertices
    const xSpanAtMinY = (mesh: THREE.Mesh): number => {
      const pos = mesh.geometry.attributes.position;
      let minY = Infinity;
      for (let i = 0; i < pos.count; i++) minY = Math.min(minY, pos.getY(i));
      let minX = Infinity;
      let maxX = -Infinity;
      for (let i = 0; i < pos.count; i++) {
        if (Math.abs(pos.getY(i) - minY) < 10) {
          minX = Math.min(minX, pos.getX(i));
          maxX = Math.max(maxX, pos.getX(i));
        }
      }
      return maxX - minX;
    };

    expect(xSpanAtMinY(aLeft!)).toBeGreaterThanOrEqual(58); // 62 mm base A-pillar
    expect(xSpanAtMinY(bLeft!)).toBeGreaterThanOrEqual(68); // 72 mm base B-pillar
    expect(xSpanAtMinY(cLeft!)).toBeGreaterThanOrEqual(300); // 310 mm base swept C-pillar sail panel

    for (const g of escort.geometries) g.dispose();
    for (const m of escort.materials) m.dispose();
    for (const t of escort.textures) t.dispose();
  });

  it('builds factory-accurate Ford Section 44-9 Escort Mk2 chassis datum & Section A-A strut towers in X-Ray mode', () => {
    const s = ESCORT_MK2_SECTION_44_9;
    expect(s.frontRefToRearSpringHangerMm).toBe(2248.25);
    expect(s.sideFrontRefToFloorKickMm).toBe(946.2);
    expect(s.rearSpringHangerToRearEndMm).toBe(1154.95);
    expect(ESCORT_MK2_DATUM_TABLE.length).toBe(15);
    expect(ESCORT_MK2_MAGNUM_PANELS.length).toBe(30);

    // Exact Section A-A trigonometry: 910 + 2 * 512.45 * tan(9.25°) = 1076.92 mm
    const strut = getEscortMk2StrutTowerGeometry();
    expect(strut.topWidthMm).toBe(910.0);
    expect(strut.inclinationDeg).toBeCloseTo(9.25, 2);
    expect(strut.axisSpreadPerSideAtDatumOMm).toBeCloseTo(512.45 * Math.tan((9.25 * Math.PI) / 180), 2);
    expect(strut.projectedWidthAtDatumOMm).toBeCloseTo(1076.92, 1);

    const chassis = buildEscortMk2ChassisDatum3d(1, 1400);
    let datumMeshCount = 0;
    const names = new Set<string>();
    chassis.group.traverse((obj) => {
      if (obj.userData.isChassisDatum) datumMeshCount++;
      if (obj.name) names.add(obj.name);
    });
    expect(datumMeshCount).toBeGreaterThanOrEqual(22);
    for (const expectedName of [
      'strut-top-span-910mm',
      'cutaway-gr4-gearbox-tunnel',
      'cutaway-bulkhead-firewall',
      'cutaway-rear-firewall',
      'cutaway-rear-parcel-shelf',
      'cutaway-wheel-tub-left',
      'cutaway-wheel-tub-right',
      'atb-bracket-left',
      'atb-bracket-right',
    ]) {
      expect(names.has(expectedName)).toBe(true);
    }
    for (const g of chassis.geometries) g.dispose();
    for (const m of chassis.materials) m.dispose();

    // Confirm escort-gr4 cage STL/STR nodes match exact factory 910.0 mm strut-top span
    const dims = createDefaultEscortDimensions('mm');
    const built = buildCageGeometryFromTemplate(
      'escort-gr4',
      dims,
      createDefaultFiaPrimarySpec('mm'),
      createDefaultFiaSecondarySpec('mm'),
      'mm'
    );
    const stl = built.nodes.find((n) => n.id === 'STL')!;
    const str = built.nodes.find((n) => n.id === 'STR')!;
    expect(Math.abs(stl.y - str.y)).toBeCloseTo(910.0, 1);

    // Confirm Ford Sec 44-9 front suspension kinematics preset solves cleanly
    const secPreset = FRONT_KINEMATICS_PRESETS.find((p) => p.id === 'macpherson-escort-sec44-9');
    expect(secPreset).toBeDefined();
    expect(secPreset!.input.strutTopYMm).toBe(455.0);
    expect(secPreset!.input.lcaInnerYMm).toBe(307.7);
    expect(secPreset!.input.strutTopZMm).toBe(647.5);
    const kinRes = calculateFrontKinematics(secPreset!.input);
    expect(kinRes.points.every((p) => p.valid)).toBe(true);

    // Confirm calculated nominal cross-diagonals & printable 2-page Jig Check PDF
    const diags = getEscortMk2JigCheckDiagonals();
    expect(diags.length).toBe(5);
    for (const d of diags) {
      expect(Number.isFinite(d.nominalMm)).toBe(true);
      expect(d.nominalMm).toBeGreaterThan(500);
    }
    const pdfDoc = buildEscortMk2JigCheckPDF();
    expect(pdfDoc.getNumberOfPages()).toBe(2);
    expect(pdfDoc.output('arraybuffer').byteLength).toBeGreaterThan(4000);

    // Confirm showroom X-Ray mode auto-mounts the Section 44-9 datum group
    const xrayScene = buildShowroomScene({
      vehicleModel: 'escort-mk2',
      dims,
      unit: 'mm',
      templateId: 'escort-gr4',
      bodyMode: 'xray',
      livery: 'rally-livery',
      cageFinish: 'chromoly',
    });
    let hasDatumInXray = false;
    xrayScene.root.traverse((obj) => {
      if (obj.name === 'escort-mk2-chassis-datum-44-9') hasDatumInXray = true;
    });
    expect(hasDatumInXray).toBe(true);
    xrayScene.dispose();
  });

  it('satisfies every Ford Section 44-9 closed-form datum identity and places 3D chassis pins at exact coordinates', () => {
    const s = ESCORT_MK2_SECTION_44_9;
    const d = getEscortMk2DatumCoordinates(1400);

    // Closed-form longitudinal & vertical cross-checks directly from Section 44-9 drawing
    expect(s.frontRefToDatumOMm + s.datumORearOffsetMm).toBeCloseTo(s.sideFrontRefToDatumOMm, 4); // 330.2 + 8.8 = 339.0
    expect(s.frontRefToCenterKickMm - s.sideFrontRefToFloorKickMm).toBeCloseTo(107.0, 4); // 1053.2 - 946.2 = 107.0
    expect(s.tunnelLowerSpanToCMm - s.tunnelUpperSpanToCMm).toBeCloseTo(107.0, 4); // 816.5 - 709.5 = 107.0
    expect(s.rearMidArchHeightMm - s.rearKickRefHeightMm).toBeCloseTo(s.frontCrossmemberHeightMm, 4); // 151.85 - 94.70 = 57.15

    expect(d.xFrontRefMm).toBeCloseTo(1739.0, 2);
    expect(d.xCrossmemberDatumOMm).toBeCloseTo(1408.8, 2);
    expect(d.xBracketAMm).toBeCloseTo(792.8, 2);
    expect(d.xBracketBMm).toBeCloseTo(685.8, 2);
    expect(d.xBracketCMm).toBeCloseTo(-23.7, 2);
    expect(d.xRearSpringHangerMm).toBeCloseTo(-509.25, 2);
    expect(d.xRearRailEndMm).toBeCloseTo(-1664.2, 2);
    expect(d.zDatumOFromFloorMm).toBeCloseTo(53.35, 2);
    expect(d.zDatumXFromFloorMm).toBeCloseTo(110.5, 2);
    expect(d.zStrutTopFromFloorMm).toBeCloseTo(565.8, 2);
    expect(d.zStrutTopFromFloorMm - d.zDatumOFromFloorMm).toBeCloseTo(512.45, 2);
    expect(d.zRearSpringHangerFromFloorMm).toBeCloseTo(-41.35, 2);
    expect(d.zRearRailEndFromFloorMm).toBeCloseTo(154.85, 2);

    // Unified vertical datum check on primary 3D cross-diagonal (Front Ref Bolt CL L <-> Rear Hanger R)
    const diags = getEscortMk2JigCheckDiagonals();
    const mainDiag = diags.find((item) => item.id === 'diag-front-to-hanger')!;
    const expectedMainDiag = Number(
      Math.hypot(
        s.frontRefToRearSpringHangerMm,
        d.yFrontBoltCenterHalfMm + d.yRearSpringHangerHalfMm,
        s.rearMidArchHeightMm // zDatumXRelO (+57.15) - zRearHangerRelO (-94.70) = 151.85 mm exact
      ).toFixed(1)
    );
    expect(mainDiag.nominalMm).toBeCloseTo(expectedMainDiag, 1);

    // Verify 3D chassis datum meshes sit at exact manual coordinates & Three.js (-Z left / +Z right) convention
    const chassis = buildEscortMk2ChassisDatum3d(1, 1400);
    chassis.group.updateMatrixWorld(true);

    const hangerL = chassis.group.getObjectByName('datum-pin-hanger-left')!;
    const hangerR = chassis.group.getObjectByName('datum-pin-hanger-right')!;
    expect(hangerL.position.x).toBeCloseTo(-509.25, 2);
    expect(hangerL.position.y).toBeCloseTo(-41.35, 2);
    expect(hangerL.position.z).toBeCloseTo(-514.8, 2); // Left = -Z
    expect(hangerR.position.z).toBeCloseTo(514.8, 2);  // Right = +Z
    expect(hangerR.position.z - hangerL.position.z).toBeCloseTo(1029.6, 2);

    const rearEndL = chassis.group.getObjectByName('datum-pin-rear-end-left')!;
    const rearEndR = chassis.group.getObjectByName('datum-pin-rear-end-right')!;
    expect(rearEndL.position.x).toBeCloseTo(-1664.2, 2);
    expect(rearEndL.position.y).toBeCloseTo(154.85, 2);
    expect(rearEndR.position.z - rearEndL.position.z).toBeCloseTo(862.0, 2);
    expect(hangerL.position.x - rearEndL.position.x).toBeCloseTo(1154.95, 2);

    const brktA = chassis.group.getObjectByName('tunnel-mouth-datum')!;
    const brktB = chassis.group.getObjectByName('gearbox-bracket-datum')!;
    const pinCL = chassis.group.getObjectByName('datum-pin-c-l')!;
    const pinCR = chassis.group.getObjectByName('datum-pin-c-r')!;
    expect(brktA.position.x).toBeCloseTo(792.8, 2);
    expect(brktB.position.x).toBeCloseTo(685.8, 2);
    expect(brktA.position.x - brktB.position.x).toBeCloseTo(107.0, 2);
    expect(pinCL.position.x).toBeCloseTo(-23.7, 2);
    expect(brktB.position.x - pinCL.position.x).toBeCloseTo(709.5, 2);
    expect(brktA.position.x - pinCL.position.x).toBeCloseTo(816.5, 2);
    expect(pinCL.position.x - pinCR.position.x).toBeCloseTo(2.5, 2);

    const strutSpan = chassis.group.getObjectByName('strut-top-span-910mm') as THREE.Line;
    const spanPos = strutSpan.geometry.attributes.position;
    expect(spanPos.getX(0)).toBeCloseTo(1400, 2);
    expect(spanPos.getY(0)).toBeCloseTo(565.8, 2);
    expect(Math.abs(spanPos.getZ(0) - spanPos.getZ(1))).toBeCloseTo(910.0, 2);

    const datumOLine = chassis.group.getObjectByName('datum-line-O-O') as THREE.Line;
    expect(datumOLine.geometry.attributes.position.getY(0)).toBeCloseTo(53.35, 2);
    const datumXLine = chassis.group.getObjectByName('datum-line-X-X') as THREE.Line;
    expect(datumXLine.geometry.attributes.position.getY(0)).toBeCloseTo(110.5, 2);

    for (const g of chassis.geometries) g.dispose();
    for (const m of chassis.materials) m.dispose();
  });

  it('includes the Magnum slotted scuttle vent panel, aligns internal strut towers to Section A-A, and stays invariant in inch mode', () => {
    const dimsMm = createDefaultEscortDimensions('mm');
    const escortSolid = buildEscortMk2SolidModel(dimsMm, 1.0, {
      livery: 'signal-yellow',
      showWheels: false,
      showContactShadow: false,
    });
    escortSolid.group.updateMatrixWorld(true);
    const scuttle = escortSolid.group.getObjectByName('escort-scuttle-vent-panel') as THREE.Mesh | undefined;
    expect(scuttle).toBeDefined();
    scuttle!.geometry.computeBoundingBox();
    const scuttleBox = new THREE.Box3().copy(scuttle!.geometry.boundingBox!).applyMatrix4(scuttle!.matrixWorld);
    expect(scuttleBox.min.x).toBeGreaterThanOrEqual(980);
    expect(scuttleBox.max.x).toBeLessThanOrEqual(1110);
    for (const g of escortSolid.geometries) g.dispose();
    for (const m of escortSolid.materials) m.dispose();
    for (const t of escortSolid.textures) t.dispose();

    // Verify internal steel strut towers lock to 910.0 mm C-to-C, 565.80 mm height above floor, and 9.25° inward tilt
    const rideHeightMm = 135;
    const panels = buildVehicleInternalPanels3D('escort-mk2', dimsMm, 1.0, {
      rideHeightMm,
      templateId: 'escort-gr4',
    });
    const leftTower = panels.group.getObjectByName('internal-strut-tower-left')!;
    const rightTower = panels.group.getObjectByName('internal-strut-tower-right')!;
    expect(leftTower).toBeDefined();
    expect(rightTower).toBeDefined();
    expect(leftTower.position.x).toBeCloseTo(1400, 1);
    expect(leftTower.position.y).toBeCloseTo(rideHeightMm + 565.8, 2);
    expect(rightTower.position.z - leftTower.position.z).toBeCloseTo(910.0, 2);
    expect(leftTower.rotation.x).toBeCloseTo(-(9.25 * Math.PI) / 180, 4);
    expect(rightTower.rotation.x).toBeCloseTo((9.25 * Math.PI) / 180, 4);
    for (const g of panels.geometries) g.dispose();
    for (const m of panels.materials) m.dispose();

    // Verify showroom inch-mode ('in') produces identical millimetre bounds with zero 25.4x scaling bug
    const dimsIn = createDefaultEscortDimensions('in');
    const inchScene = buildShowroomScene({
      vehicleModel: 'escort-mk2',
      dims: dimsIn,
      unit: 'in',
      templateId: 'escort-gr4',
      bodyMode: 'xray',
      livery: 'rally-livery',
      cageFinish: 'chromoly',
    });
    inchScene.root.updateMatrixWorld(true);
    const inBox = new THREE.Box3();
    const tmp = new THREE.Box3();
    let hasNaN = false;
    inchScene.root.traverse((obj) => {
      if (obj.userData.isGroundShadow) return;
      const m = obj as THREE.Mesh;
      if (!m.isMesh || !m.geometry) return;
      const pos = m.geometry.attributes.position;
      if (pos) {
        for (let i = 0; i < pos.count; i++) {
          if (!Number.isFinite(pos.getX(i)) || !Number.isFinite(pos.getY(i)) || !Number.isFinite(pos.getZ(i))) {
            hasNaN = true;
          }
        }
      }
      m.geometry.computeBoundingBox();
      if (m.geometry.boundingBox) {
        tmp.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
        inBox.union(tmp);
      }
    });
    expect(hasNaN).toBe(false);
    expect(inBox.min.y).toBeCloseTo(0, 1);
    expect(inBox.max.y).toBeCloseTo(1384, 1);
    expect(inBox.max.x - inBox.min.x).toBeGreaterThanOrEqual(3978);
    expect(inBox.max.x - inBox.min.x).toBeLessThanOrEqual(4140);
    expect(inBox.max.z - inBox.min.z).toBeGreaterThanOrEqual(1700);
    expect(inBox.max.z - inBox.min.z).toBeLessThanOrEqual(1830);
    inchScene.dispose();
  });

  it('verifies Motorsport UK Category 2 / Drawing 279-1 & 279-2 maximum cutout envelopes and 3D wireframe overlays', () => {
    const g = ESCORT_MK2_GR4_MSUK_279;
    expect(g.standardBodyWidthMm).toBe(1595);
    expect(g.group4TarmacWidthMm).toBe(1700);
    expect(g.gearboxTunnelMaxLengthMm).toBe(1000);
    expect(g.gearboxTunnelMaxFrontWidthMm).toBe(550);
    expect(g.gearboxTunnelMaxRearWidthMm).toBe(400);
    expect(g.gearboxTunnelMaxFrontHeightMm).toBe(500);
    expect(g.gearboxTunnelMaxRearHeightMm).toBe(280);
    expect(g.driveshaftTunnelMaxWidthMm).toBe(400);
    expect(g.driveshaftTunnelMaxHeightMm).toBe(280);
    expect(g.fourLinkApertureMaxLengthMm).toBe(580);
    expect(g.fourLinkApertureMaxWidthMm).toBe(58);
    expect(g.frontOfAxleClearanceForwardMm).toBe(400);
    expect(g.rearOfAxleClearanceRearwardMm).toBe(200);

    const checks = getEscortMk2Group4EnvelopeCompliance();
    expect(checks.length).toBe(4);
    expect(checks.every((c) => c.compliant)).toBe(true);

    const chassis = buildEscortMk2ChassisDatum3d(1, 1400);
    chassis.group.updateMatrixWorld(true);
    const boxOf = (name: string) => {
      const obj = chassis.group.getObjectByName(name) as THREE.LineSegments | undefined;
      expect(obj).toBeDefined();
      obj!.geometry.computeBoundingBox();
      return new THREE.Box3().copy(obj!.geometry.boundingBox!).applyMatrix4(obj!.matrixWorld);
    };

    const gbox = boxOf('msuk-279-gearbox-tunnel-envelope');
    expect(gbox.max.x - gbox.min.x).toBeCloseTo(1000, 1);
    expect(gbox.max.z - gbox.min.z).toBeCloseTo(550, 1);
    expect(gbox.max.y - gbox.min.y).toBeCloseTo(500, 1);

    const prop = boxOf('msuk-279-propshaft-tunnel-envelope');
    expect(prop.max.z - prop.min.z).toBeCloseTo(400, 1);
    expect(prop.max.y - prop.min.y).toBeCloseTo(280, 1);

    const linkL = boxOf('msuk-279-four-link-aperture-left');
    expect(linkL.max.x - linkL.min.x).toBeCloseTo(580, 1);
    expect(linkL.max.z - linkL.min.z).toBeCloseTo(58, 1);
    expect(linkL.min.y).toBeCloseTo(-25, 1);

    const axleBox = boxOf('msuk-279-axle-clearance-box');
    expect(axleBox.max.x).toBeCloseTo(-600, 1); // +400 mm forward of -1,000 mm rear axle CL
    expect(axleBox.min.x).toBeCloseTo(-1200, 1); // -200 mm rearward of -1,000 mm rear axle CL

    for (const geo of chassis.geometries) geo.dispose();
    for (const mat of chassis.materials) mat.dispose();
  });

  it('switches Escort Mk2 arch flare widths cleanly across Standard Steel, Forest 13", FIA Gr.4 Tarmac, and Wide 15" Tarmac', () => {
    expect(ESCORT_ARCH_FLARE_OPTIONS.length).toBe(4);
    const dims = createDefaultEscortDimensions('mm');

    const measureArchSpan = (group: THREE.Group, axle: 'front' | 'rear') => {
      group.updateMatrixWorld(true);
      const left = group.getObjectByName(`escort-arch-${axle}-left`) as THREE.Mesh | undefined;
      const right = group.getObjectByName(`escort-arch-${axle}-right`) as THREE.Mesh | undefined;
      expect(left).toBeDefined();
      expect(right).toBeDefined();
      left!.geometry.computeBoundingBox();
      right!.geometry.computeBoundingBox();
      const boxL = new THREE.Box3().copy(left!.geometry.boundingBox!).applyMatrix4(left!.matrixWorld);
      const boxR = new THREE.Box3().copy(right!.geometry.boundingBox!).applyMatrix4(right!.matrixWorld);
      return {
        widthMm: boxR.max.z - boxL.min.z,
        maxHeightMm: Math.max(boxL.max.y, boxR.max.y),
      };
    };

    const cases = [
      { id: 'standard-steel', frontW: 1595, rearW: 1595 },
      { id: 'forest-13', frontW: 1700, rearW: 1700 },
      { id: 'tarmac-1700', frontW: 1700, rearW: 1700 },
      { id: 'tarmac-wide', frontW: 1735, rearW: 1875 },
    ] as const;

    const heights: Record<string, number> = {};

    for (const tc of cases) {
      const spec = getEscortArchFlareMetrics(tc.id);
      expect(spec.frontOverallWidthMm).toBe(tc.frontW);
      expect(spec.rearOverallWidthMm).toBe(tc.rearW);

      const escort = buildEscortMk2SolidModel(dims, 1.0, {
        livery: 'signal-yellow',
        showWheels: true,
        showContactShadow: false,
        archFlare: tc.id,
      });

      const frontSpan = measureArchSpan(escort.group, 'front');
      const rearSpan = measureArchSpan(escort.group, 'rear');
      expect(frontSpan.widthMm).toBeCloseTo(tc.frontW, 1);
      expect(rearSpan.widthMm).toBeCloseTo(tc.rearW, 1);
      heights[tc.id] = rearSpan.maxHeightMm;

      // Zero NaN vertices across entire model
      escort.group.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (!m.isMesh || !m.geometry) return;
        const pos = m.geometry.attributes.position;
        if (!pos) return;
        for (let i = 0; i < pos.count; i++) {
          expect(Number.isFinite(pos.getX(i))).toBe(true);
          expect(Number.isFinite(pos.getY(i))).toBe(true);
          expect(Number.isFinite(pos.getZ(i))).toBe(true);
        }
      });

      for (const g of escort.geometries) g.dispose();
      for (const m of escort.materials) m.dispose();
      for (const t of escort.textures) t.dispose();
    }

    // Forest 13" arches mount below/at the upper swage line, noticeably lower than Tarmac Gr.4 box arches
    expect(heights['forest-13']).toBeLessThan(heights['tarmac-1700'] - 25);
    expect(heights['tarmac-wide']).toBeGreaterThan(heights['tarmac-1700']);

    // Verify Showroom forwards escortArchFlare to solid Escort Mk2 builder
    const wideShowroom = buildShowroomScene({
      vehicleModel: 'escort-mk2',
      dims,
      unit: 'mm',
      templateId: 'escort-gr4',
      bodyMode: 'solid',
      livery: 'rally-livery',
      cageFinish: 'chromoly',
      escortArchFlare: 'tarmac-wide',
    });
    const wideRear = measureArchSpan(wideShowroom.root, 'rear');
    expect(wideRear.widthMm).toBeCloseTo(1875, 1);
    wideShowroom.dispose();
  });

  it('toggles rear shock turrets between later Works RS1800 Ø120 mm angled round turrets and early 75-76 square box turrets', () => {
    const dims = createDefaultEscortDimensions('mm');
    const built = buildCageGeometryFromTemplate(
      'escort-gr4',
      dims,
      createDefaultFiaPrimarySpec('mm'),
      createDefaultFiaSecondarySpec('mm'),
      'mm'
    );
    const toSceneVec = (p: { x: number; y: number; z: number }, scale: number, yLift = 0) =>
      new THREE.Vector3(p.x * scale, yLift + p.z * scale, -p.y * scale);

    // 1. Later Works RS1800 Round Turrets (default & explicit)
    const roundRoot = new THREE.Group();
    const roundGeos: THREE.BufferGeometry[] = [];
    const roundMats: THREE.Material[] = [];
    const roundCtrl = buildEscortHardware3D({
      cageRoot: roundRoot,
      nodes: built.nodes,
      unitScale: 1,
      rideHeightMm: 135,
      isWattsLinkage: false,
      rearSpringType: 'coilover-4link',
      rearTurretType: 'round-turrets',
      isSoftwareGl: false,
      toSceneVec,
      disposableGeos: roundGeos,
      disposableMats: roundMats,
    });

    const roundLeft = roundRoot.getObjectByName('escort-rear-turret-round-left') as THREE.Group | undefined;
    const roundRight = roundRoot.getObjectByName('escort-rear-turret-round-right') as THREE.Group | undefined;
    expect(roundLeft).toBeDefined();
    expect(roundRight).toBeDefined();
    expect(roundRoot.getObjectByName('escort-rear-turret-square-left')).toBeUndefined();

    // Left (-Z) tilts +6 deg inward toward Z=0; Right (+Z) tilts -6 deg inward toward Z=0
    const expectedTiltRad = (6 * Math.PI) / 180;
    expect(roundLeft!.rotation.x).toBeCloseTo(expectedTiltRad, 4);
    expect(roundRight!.rotation.x).toBeCloseTo(-expectedTiltRad, 4);

    // Verify Ø120 mm main cylindrical tube OD (radius 60 -> top diameter 120 mm)
    const mainTubeMesh = roundLeft!.children[0] as THREE.Mesh;
    const cylParams = (mainTubeMesh.geometry as THREE.CylinderGeometry).parameters;
    expect(cylParams.radiusTop * 2).toBeCloseTo(120, 1);

    // Verify full bump/droop articulation stays finite
    roundCtrl.updateTravel(60);
    roundCtrl.updateTravel(-60);
    roundCtrl.updateTravel(0);
    roundRoot.updateMatrixWorld(true);
    roundRoot.traverse((obj) => {
      expect(Number.isFinite(obj.position.x)).toBe(true);
      expect(Number.isFinite(obj.position.y)).toBe(true);
      expect(Number.isFinite(obj.position.z)).toBe(true);
    });
    for (const g of roundGeos) g.dispose();
    for (const m of roundMats) m.dispose();

    // 2. Early 1975-76 Square Box Turrets
    const squareRoot = new THREE.Group();
    const squareGeos: THREE.BufferGeometry[] = [];
    const squareMats: THREE.Material[] = [];
    const squareCtrl = buildEscortHardware3D({
      cageRoot: squareRoot,
      nodes: built.nodes,
      unitScale: 1,
      rideHeightMm: 135,
      isWattsLinkage: true,
      rearSpringType: 'coilover-4link',
      rearTurretType: 'square-turrets',
      isSoftwareGl: false,
      toSceneVec,
      disposableGeos: squareGeos,
      disposableMats: squareMats,
    });

    const sqLeft = squareRoot.getObjectByName('escort-rear-turret-square-left') as THREE.Group | undefined;
    const sqRight = squareRoot.getObjectByName('escort-rear-turret-square-right') as THREE.Group | undefined;
    expect(sqLeft).toBeDefined();
    expect(sqRight).toBeDefined();
    expect(squareRoot.getObjectByName('escort-rear-turret-round-left')).toBeUndefined();
    expect(sqLeft!.rotation.x).toBe(0);
    expect(sqRight!.rotation.x).toBe(0);

    squareCtrl.updateTravel(50);
    squareCtrl.updateTravel(-50);
    for (const g of squareGeos) g.dispose();
    for (const m of squareMats) m.dispose();
  });

  it('fills Wide 15" arches cleanly with staggered 245F/285R and 265F/315R deep-dish 15" wheels flush on y=0', () => {
    const presets = getWheelTirePresetsForVehicle('escort-mk2');
    const wideStagger = presets.find((p) => p.id === 'escort-wide15-stagger');
    const deepDish = presets.find((p) => p.id === 'escort-wide15-deep');
    expect(wideStagger).toBeDefined();
    expect(deepDish).toBeDefined();

    // Verify exact ISO metric diameters for 265/40R15 front & 315/35R15 rear
    const fGeo = computeTireGeometryMm(deepDish!.spec);
    const rGeo = computeRearTireGeometryMm(deepDish!.spec);
    expect(fGeo.tireDiaMm).toBeCloseTo(15 * 25.4 + 2 * 265 * 0.4, 4); // 593.0 mm
    expect(rGeo.tireDiaMm).toBeCloseTo(15 * 25.4 + 2 * 315 * 0.35, 4); // 601.5 mm

    const dims = createDefaultEscortDimensions('mm');
    const scene = buildShowroomScene({
      vehicleModel: 'escort-mk2',
      dims,
      unit: 'mm',
      templateId: 'escort-gr4',
      bodyMode: 'solid',
      livery: 'signal-yellow',
      cageFinish: 'chromoly',
      escortArchFlare: 'tarmac-wide',
      wheelTire: deepDish!.spec,
    });
    scene.root.updateMatrixWorld(true);

    const wheelBox = (name: string) => {
      const grp = scene.root.getObjectByName(name);
      expect(grp).toBeDefined();
      const box = new THREE.Box3();
      const tmp = new THREE.Box3();
      grp!.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (!m.isMesh || !m.geometry) return;
        m.geometry.computeBoundingBox();
        if (m.geometry.boundingBox) {
          tmp.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
          box.union(tmp);
        }
      });
      return box;
    };

    const fl = wheelBox('escort-wheel-front-left');
    const fr = wheelBox('escort-wheel-front-right');
    const rl = wheelBox('escort-wheel-rear-left');
    const rr = wheelBox('escort-wheel-rear-right');

    // Both front and rear tyres sit flush on y = 0 despite different rolling diameters
    expect(fl.min.y).toBeCloseTo(0, 1);
    expect(rl.min.y).toBeCloseTo(0, 1);

    // Front span: 2 * (725 + 132.5) = 1,715 mm (10 mm tuck/side inside 1,735 mm front Wide 15" arch)
    const frontSpanMm = fr.max.z - fl.min.z;
    // Rear span: 2 * (725 + 45 + 157.5) = 1,855 mm (10 mm tuck/side inside 1,875 mm rear Wide 15" arch)
    const rearSpanMm = rr.max.z - rl.min.z;
    expect(frontSpanMm).toBeCloseTo(1715, 1);
    expect(rearSpanMm).toBeCloseTo(1855, 1);
    expect(rearSpanMm).toBeGreaterThan(frontSpanMm + 120);

    scene.dispose();
  });

  it('builds a true 100% opaque bare-steel bodyshell when opaqueSteel mode is enabled', () => {
    const dims = createDefaultEscortDimensions('mm');
    const wf = buildVehicleWireframe('escort-mk2', dims, 1.0, {
      opaqueSteel: true,
      templateId: 'escort-gr4',
      escortArchFlare: 'tarmac-wide',
    });

    const surface = wf.group.getObjectByName('vehicle-shell-surface') as THREE.Mesh | undefined;
    expect(surface).toBeDefined();
    const mat = surface!.material as THREE.MeshStandardMaterial;
    expect(mat.isMeshStandardMaterial).toBe(true);
    expect(mat.transparent).toBe(false);
    expect(mat.opacity).toBe(1);
    expect(mat.depthWrite).toBe(true);
    expect(mat.metalness).toBeGreaterThanOrEqual(0.7);

    for (const g of wf.geometries) g.dispose();
    for (const m of wf.materials) m.dispose();

    // Verify all 14 period-correct Escort Mk2 opaque paint finishes (+ Bare Steel = 15) build non-transparent gloss materials
    expect(OPAQUE_SHELL_FINISH_OPTIONS.length).toBe(15);
    for (const finishId of [
      'black',
      'diamond-white',
      'signal-green-77',
      'nordic-blue',
      'venetian-red',
      'signal-orange-77',
      'signal-orange-78',
      'terracotta-79',
      'signal-red-79',
      'signal-yellow-76',
      'cordoba-beige',
    ] as const) {
      const painted = buildVehicleWireframe('escort-mk2', dims, 1.0, {
        opaqueSteel: true,
        opaqueFinish: finishId,
        templateId: 'escort-gr4',
      });
      const mesh = painted.group.getObjectByName('vehicle-shell-surface') as THREE.Mesh | undefined;
      expect(mesh).toBeDefined();
      const pMat = mesh!.material as THREE.MeshPhysicalMaterial;
      expect(pMat.isMeshPhysicalMaterial).toBe(true);
      expect(pMat.transparent).toBe(false);
      expect(pMat.opacity).toBe(1);
      expect(pMat.depthWrite).toBe(true);
      expect(pMat.clearcoat).toBeGreaterThan(0.8);
      for (const g of painted.geometries) g.dispose();
      for (const m of painted.materials) m.dispose();
    }
  });

  it('seals Escort Mk2/Mk1 front nose, front air dam, rear quarters & C-pillar, renders transparent glass, solid wheels, and selectable rubber/GRP rear spoiler', () => {
    const dims = createDefaultEscortDimensions('mm');
    const rideHeightMm = 135;

    // 1. Opaque Signal Yellow Mk2 with solid wheels & matte black rubber rear spoiler
    const rubberScene = buildVehicleWireframe('escort-mk2', dims, 1.0, {
      opaqueSteel: true,
      opaqueFinish: 'signal-yellow-76',
      wheelStyle: 'solid',
      rearSpoilerFinish: 'matte-black-rubber',
      templateId: 'escort-gr4',
      escortArchFlare: 'tarmac-wide',
    });
    rubberScene.group.updateMatrixWorld(true);

    // Body surface must be finite, cover front air dam (z=52) through nose & rear tail without missing bands
    const bodyMesh = rubberScene.group.getObjectByName('vehicle-shell-surface') as THREE.Mesh | undefined;
    expect(bodyMesh).toBeDefined();
    const bodyPos = bodyMesh!.geometry.attributes.position;
    let minAirDamY = Infinity;
    let hasFrontWingCorner = false;
    let hasRearQuarterBehindC = false;
    for (let i = 0; i < bodyPos.count; i++) {
      const x = bodyPos.getX(i);
      const y = bodyPos.getY(i);
      const z = bodyPos.getZ(i);
      expect(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)).toBe(true);
      if (x > 2000 && Math.abs(z) < 790) {
        minAirDamY = Math.min(minAirDamY, y);
      }
      if (x > 1900 && y > 400 && Math.abs(z) > 740) {
        hasFrontWingCorner = true;
      }
      if (x < -1280 && x > -1520 && y > 550 && Math.abs(z) > 740) {
        hasRearQuarterBehindC = true;
      }
    }
    expect(minAirDamY).toBeCloseTo(52, 1); // Body-coloured front splitter / air dam lip skinned down to z = 52 mm
    expect(hasFrontWingCorner).toBe(true);
    expect(hasRearQuarterBehindC).toBe(true);

    // 2. Transparent glazing mesh (front windscreen, rear backlight & side glass) must be separate & see-through
    const glassMesh = rubberScene.group.getObjectByName('vehicle-shell-glass') as THREE.Mesh | undefined;
    expect(glassMesh).toBeDefined();
    const glassMat = glassMesh!.material as THREE.MeshPhysicalMaterial;
    expect(glassMat.transparent).toBe(true);
    expect(glassMat.opacity).toBeLessThan(0.5);
    expect(glassMat.depthWrite).toBe(false);
    expect(glassMesh!.geometry.attributes.position.count).toBeGreaterThan(60);

    // 3. Solid 3D wheels & tyres: 4 assemblies sitting flush on ground (y + rideHeightMm = 0)
    const solidWheels: THREE.Object3D[] = [];
    rubberScene.group.traverse((obj) => {
      if (obj.name === 'vehicle-solid-wheel') solidWheels.push(obj);
    });
    expect(solidWheels.length).toBe(4);
    for (const w of solidWheels) {
      const wBox = new THREE.Box3().setFromObject(w);
      expect(wBox.min.y + rideHeightMm).toBeCloseTo(0, 1);
    }

    // 4a. Matte black rubber rear spoiler finish
    const rubberSpoiler = rubberScene.group.getObjectByName('escort-rear-spoiler') as THREE.Mesh | undefined;
    expect(rubberSpoiler).toBeDefined();
    expect(rubberSpoiler!.userData.spoilerFinish).toBe('matte-black-rubber');
    const rubMat = rubberSpoiler!.material as THREE.MeshStandardMaterial;
    expect(rubMat.roughness).toBeGreaterThanOrEqual(0.8);
    expect(rubMat.metalness).toBeLessThanOrEqual(0.1);
    expect(rubMat.color.getHex()).toBe(0x1c2026);

    for (const g of rubberScene.geometries) g.dispose();
    for (const m of rubberScene.materials) m.dispose();

    // 4b. Body-coloured GRP fibreglass rear spoiler finish matches selected body paint
    const grpScene = buildVehicleWireframe('escort-mk2', dims, 1.0, {
      opaqueSteel: true,
      opaqueFinish: 'signal-yellow-76',
      wheelStyle: 'wire',
      rearSpoilerFinish: 'body-grp',
      templateId: 'escort-gr4',
    });
    const grpSpoiler = grpScene.group.getObjectByName('escort-rear-spoiler') as THREE.Mesh | undefined;
    expect(grpSpoiler).toBeDefined();
    expect(grpSpoiler!.userData.spoilerFinish).toBe('body-grp');
    const grpBody = grpScene.group.getObjectByName('vehicle-shell-surface') as THREE.Mesh;
    expect(grpSpoiler!.material).toBe(grpBody.material);
    let wireModeSolidWheels = 0;
    grpScene.group.traverse((obj) => {
      if (obj.name === 'vehicle-solid-wheel') wireModeSolidWheels++;
    });
    expect(wireModeSolidWheels).toBe(0);

    for (const g of grpScene.geometries) g.dispose();
    for (const m of grpScene.materials) m.dispose();
  });

  it('builds halogen reflector front lamps, multi-segment tail lenses, recessed slatted grille, 3D woven wire mesh & open lower intake on opaque Escort Mk2/Mk1', () => {
    const dims = createDefaultEscortDimensions('mm');
    const mk2 = buildVehicleWireframe('escort-mk2', dims, 1.0, {
      opaqueSteel: true,
      opaqueFinish: 'signal-yellow-76',
      wheelStyle: 'solid',
      wheelDesign: 'rs-4spoke',
      templateId: 'escort-gr4',
      escortArchFlare: 'tarmac-1700',
    });
    mk2.group.updateMatrixWorld(true);

    // 1. Verify all named lamp, grille, wire mesh & radiator assemblies exist
    for (const name of [
      'escort-mk2-front-grille',
      'escort-mk2-grille-slats',
      'escort-mk2-upper-grille-mesh',
      'escort-mk2-upper-radiator-core',
      'escort-mk2-lower-intake-mesh',
      'escort-mk2-lower-radiator-core',
      'escort-mk2-headlamp-left',
      'escort-mk2-headlamp-right',
      'escort-mk2-cibie-upper-left',
      'escort-mk2-cibie-upper-right',
      'escort-mk2-cibie-lower-left',
      'escort-mk2-cibie-lower-right',
      'escort-mk2-front-indicator-left',
      'escort-mk2-front-indicator-right',
      'escort-mk2-tail-lamp-left',
      'escort-mk2-tail-lamp-right',
      'escort-mk2-rear-bumper',
    ]) {
      expect(mk2.group.getObjectByName(name), `missing ${name}`).toBeDefined();
    }

    // 2. Verify parabolic mirror-silver reflector & transparent clearcoat glass lens inside halogen headlamp
    const hlLeft = mk2.group.getObjectByName('escort-mk2-headlamp-left')!;
    const reflector = hlLeft.getObjectByName('halogen-reflector-dish') as THREE.Mesh;
    const glassLens = hlLeft.getObjectByName('halogen-glass-lens') as THREE.Mesh;
    expect(reflector).toBeDefined();
    expect(glassLens).toBeDefined();
    const refMat = reflector.material as THREE.MeshStandardMaterial;
    const lensMat = glassLens.material as THREE.MeshPhysicalMaterial;
    expect(refMat.metalness).toBeGreaterThanOrEqual(0.9);
    expect(refMat.roughness).toBeLessThanOrEqual(0.12);
    expect(lensMat.transparent).toBe(true);
    expect(lensMat.opacity).toBeLessThan(0.5);
    expect(lensMat.clearcoat).toBeGreaterThanOrEqual(0.9);

    // 3. Verify 3-segment rear tail lamps (inner Clear Reverse -> middle Red Brake -> outer Amber Indicator) on BOTH sides
    for (const side of ['left', 'right'] as const) {
      const tail = mk2.group.getObjectByName(`escort-mk2-tail-lamp-${side}`)!;
      const rev = tail.getObjectByName('lamp-lens-reverse') as THREE.Mesh;
      const red = tail.getObjectByName('lamp-lens-red') as THREE.Mesh;
      const amb = tail.getObjectByName('lamp-lens-amber') as THREE.Mesh;
      expect(rev).toBeDefined();
      expect(red).toBeDefined();
      expect(amb).toBeDefined();
      for (const m of [rev, red, amb]) {
        const mat = m.material as THREE.MeshPhysicalMaterial;
        expect(mat.transparent).toBe(true);
      }
      // Inner reverse is closest to car centerline (|z| smallest), outer amber is widest (|z| largest)
      expect(Math.abs(rev.position.z)).toBeLessThan(Math.abs(red.position.z));
      expect(Math.abs(red.position.z)).toBeLessThan(Math.abs(amb.position.z));
    }

    // 4. Verify lower wire mesh sits forward of the recessed alloy lower radiator core
    const lowMesh = mk2.group.getObjectByName('escort-mk2-lower-intake-mesh') as THREE.Mesh;
    const lowRad = mk2.group.getObjectByName('escort-mk2-lower-radiator-core')!;
    const lowMeshBox = new THREE.Box3().setFromObject(lowMesh);
    const lowRadBox = new THREE.Box3().setFromObject(lowRad);
    expect(lowRadBox.max.x).toBeLessThan(lowMeshBox.min.x);
    expect(lowMesh.geometry.attributes.position.count).toBeGreaterThan(200);

    // 5. Verify zero NaN/Infinity vertices across entire opaque Mk2 scene
    mk2.group.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (!m.isMesh || !m.geometry) return;
      const pos = m.geometry.attributes.position;
      if (!pos) return;
      for (let i = 0; i < pos.count; i++) {
        expect(Number.isFinite(pos.getX(i))).toBe(true);
        expect(Number.isFinite(pos.getY(i))).toBe(true);
        expect(Number.isFinite(pos.getZ(i))).toBe(true);
      }
    });

    for (const g of mk2.geometries) g.dispose();
    for (const m of mk2.materials) m.dispose();

    // 6. Verify Escort Mk1 opaque grille, wire mesh, lower intake & lamps
    const mk1 = buildVehicleWireframe('escort-mk1', dims, 1.0, {
      opaqueSteel: true,
      opaqueFinish: 'diamond-white',
      templateId: 'escort-gr4',
    });
    expect(mk1.group.getObjectByName('escort-mk1-front-grille')).toBeDefined();
    expect(mk1.group.getObjectByName('escort-mk1-upper-grille-mesh')).toBeDefined();
    expect(mk1.group.getObjectByName('escort-mk1-lower-intake-mesh')).toBeDefined();
    expect(mk1.group.getObjectByName('escort-mk1-lower-radiator-core')).toBeDefined();
    expect(mk1.group.getObjectByName('escort-mk1-headlamp-left')).toBeDefined();
    expect(mk1.group.getObjectByName('escort-mk1-tail-lamp-right')).toBeDefined();
    for (const g of mk1.geometries) g.dispose();
    for (const m of mk1.materials) m.dispose();

    // 7. Verify non-opaque wireframe/ghost mode does not mount opaque lamp/grille clusters
    const ghostMk2 = buildVehicleWireframe('escort-mk2', dims, 1.0, {
      opaqueSteel: false,
      ghostPanelOpacity: 0.08,
      templateId: 'escort-gr4',
    });
    expect(ghostMk2.group.getObjectByName('escort-mk2-front-grille')).toBeUndefined();
    expect(ghostMk2.group.getObjectByName('escort-mk2-lower-intake-mesh')).toBeUndefined();
    for (const g of ghostMk2.geometries) g.dispose();
    for (const m of ghostMk2.materials) m.dispose();
  });

  it('builds all 4 period-correct solid alloy wheel designs (Minilite, RS 4-Spoke, Revolution 4-Spoke, BBS Mesh) flush on y=0', () => {
    const dims = createDefaultEscortDimensions('mm');
    const rideHeightMm = 135;
    expect(VEHICLE_WHEEL_DESIGN_OPTIONS.length).toBe(4);

    for (const opt of VEHICLE_WHEEL_DESIGN_OPTIONS) {
      const scene = buildVehicleWireframe('escort-mk2', dims, 1.0, {
        opaqueSteel: true,
        opaqueFinish: 'signal-orange-77',
        wheelStyle: 'solid',
        wheelDesign: opt.id,
        templateId: 'escort-gr4',
        escortArchFlare: 'tarmac-wide',
      });
      scene.group.updateMatrixWorld(true);

      const wheels: THREE.Object3D[] = [];
      scene.group.traverse((obj) => {
        if (obj.name === 'vehicle-solid-wheel') wheels.push(obj);
      });
      expect(wheels.length).toBe(4);
      for (const w of wheels) {
        expect(w.userData.wheelDesign).toBe(opt.id);
        expect(w.getObjectByName(`wheel-spokes-${opt.id}`)).toBeDefined();
        expect(w.getObjectByName('wheel-center-cap')).toBeDefined();
        const box = new THREE.Box3().setFromObject(w);
        expect(box.min.y + rideHeightMm).toBeCloseTo(0, 1);
      }

      // Confirm zero NaN vertices across every wheel mesh
      scene.group.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (!m.isMesh || !m.geometry) return;
        const pos = m.geometry.attributes.position;
        if (!pos) return;
        for (let i = 0; i < pos.count; i++) {
          expect(Number.isFinite(pos.getX(i))).toBe(true);
          expect(Number.isFinite(pos.getY(i))).toBe(true);
          expect(Number.isFinite(pos.getZ(i))).toBe(true);
        }
      });

      for (const g of scene.geometries) g.dispose();
      for (const m of scene.materials) m.dispose();
    }
  });

  it('builds Escort Mexico front quarter bumpers (Satin Black, Chrome, or Off) wrapping cleanly around corners and clearing lower Cibie spotlights', () => {
    const dims = createDefaultEscortDimensions('mm');
    expect(ESCORT_FRONT_BUMPER_OPTIONS.length).toBe(3);

    // 1. Satin Black (Mk2 Mexico default)
    const blk = buildVehicleWireframe('escort-mk2', dims, 1.0, {
      opaqueSteel: true,
      opaqueFinish: 'signal-yellow-76',
      frontQuarterBumpers: 'satin-black',
      templateId: 'escort-gr4',
    });
    blk.group.updateMatrixWorld(true);
    const blkL = blk.group.getObjectByName('escort-front-qtr-bumper-left')!;
    const blkR = blk.group.getObjectByName('escort-front-qtr-bumper-right')!;
    expect(blkL).toBeDefined();
    expect(blkR).toBeDefined();
    expect(blkL.userData.bumperStyle).toBe('satin-black');
    const bladeL = blkL.getObjectByName('qtr-bumper-blade') as THREE.Mesh;
    expect(bladeL).toBeDefined();
    expect(blkL.getObjectByName('qtr-bumper-endcaps')).toBeDefined();
    const blkMat = bladeL.material as THREE.MeshStandardMaterial;
    expect(blkMat.color.getHex()).toBe(0x1a1e25);

    // Verify exact lateral clearance from lower Cibie spotlight outer edge (|y| = 320 + 72 = 392 mm)
    const boxL = new THREE.Box3().setFromObject(blkL);
    const boxR = new THREE.Box3().setFromObject(blkR);
    // Left bumper is on scene -Z, right bumper on scene +Z; inner ends stay clear of |z| = 392 mm
    expect(boxL.max.z).toBeLessThan(-400);
    expect(boxR.min.z).toBeGreaterThan(400);
    // Wraps tightly around front wing corner (~78 mm side return past corner bend, total X-depth ~110-135 mm)
    expect(boxL.min.x).toBeGreaterThan(1900);
    expect(boxL.min.x).toBeLessThan(1940);
    expect(boxL.max.x).toBeGreaterThan(2015);
    expect(boxL.max.x - boxL.min.x).toBeLessThan(140);
    // Verify Mk2 front indicators mount directly inside the front quarter bumpers when bumpers are fitted
    const blkIndL = blkL.getObjectByName('escort-mk2-front-indicator-left')!;
    const blkIndR = blkR.getObjectByName('escort-mk2-front-indicator-right')!;
    expect(blkIndL).toBeDefined();
    expect(blkIndR).toBeDefined();
    expect(blkIndL.userData.mountLocation).toBe('bumper');
    expect(blkIndR.userData.mountLocation).toBe('bumper');
    const indBoxL = new THREE.Box3().setFromObject(blkIndL);
    const indCenterL = indBoxL.getCenter(new THREE.Vector3());
    // Centered at bumper height (z = 314 mm -> scene y = 314) and sitting proud of the bumper face
    expect(indCenterL.y).toBeCloseTo(314, 1);
    expect(indBoxL.max.x).toBeGreaterThan(2020);
    // Confirm only the 2 bumper-mounted indicators exist (no duplicate valance indicators)
    let mk2IndCountFitted = 0;
    blk.group.traverse((obj) => {
      if (obj.name.startsWith('escort-mk2-front-indicator-')) mk2IndCountFitted++;
    });
    expect(mk2IndCountFitted).toBe(2);

    // Zero NaN vertices
    for (const grp of [blkL, blkR]) {
      grp.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (!m.isMesh || !m.geometry) return;
        const pos = m.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          expect(Number.isFinite(pos.getX(i))).toBe(true);
          expect(Number.isFinite(pos.getY(i))).toBe(true);
          expect(Number.isFinite(pos.getZ(i))).toBe(true);
        }
      });
    }
    for (const g of blk.geometries) g.dispose();
    for (const m of blk.materials) m.dispose();

    // 2. Chrome (Mk1 Mexico style — Mk1 keeps valance indicator, no Mk2 bumper indicator)
    const chr = buildVehicleWireframe('escort-mk1', dims, 1.0, {
      opaqueSteel: true,
      opaqueFinish: 'diamond-white',
      frontQuarterBumpers: 'chrome',
      templateId: 'escort-gr4',
    });
    const chrL = chr.group.getObjectByName('escort-front-qtr-bumper-left')!;
    expect(chrL).toBeDefined();
    const chrBlade = chrL.getObjectByName('qtr-bumper-blade') as THREE.Mesh;
    const chrMat = chrBlade.material as THREE.MeshStandardMaterial;
    expect(chrMat.metalness).toBeGreaterThanOrEqual(0.92);
    expect(chrMat.roughness).toBeLessThanOrEqual(0.15);
    for (const g of chr.geometries) g.dispose();
    for (const m of chr.materials) m.dispose();

    // 3. None (Works Rally bumperless — Mk2 front indicators mount back on the front body valance)
    const none = buildVehicleWireframe('escort-mk2', dims, 1.0, {
      opaqueSteel: true,
      opaqueFinish: 'signal-yellow-76',
      frontQuarterBumpers: 'none',
      templateId: 'escort-gr4',
    });
    none.group.updateMatrixWorld(true);
    expect(none.group.getObjectByName('escort-front-qtr-bumper-left')).toBeUndefined();
    expect(none.group.getObjectByName('escort-front-qtr-bumper-right')).toBeUndefined();
    const valIndL = none.group.getObjectByName('escort-mk2-front-indicator-left')!;
    const valIndR = none.group.getObjectByName('escort-mk2-front-indicator-right')!;
    expect(valIndL).toBeDefined();
    expect(valIndR).toBeDefined();
    expect(valIndL.userData.mountLocation).toBe('valance');
    expect(valIndR.userData.mountLocation).toBe('valance');
    const valBoxL = new THREE.Box3().setFromObject(valIndL);
    const valCenterL = valBoxL.getCenter(new THREE.Vector3());
    expect(valCenterL.y).toBeCloseTo(382, 1);
    expect(valBoxL.max.x).toBeLessThan(2005);
    for (const g of none.geometries) g.dispose();
    for (const m of none.materials) m.dispose();
  });

  it('renders all 4 period alloy wheel designs in Solid Showroom Escort Mk2 with flush y = 0 ground contact and distinct spoke spiders', () => {
    const dims = createDefaultEscortDimensions('mm');
    const rideHeightMm = 135;

    for (const opt of VEHICLE_WHEEL_DESIGN_OPTIONS) {
      const showroom = buildShowroomScene({
        vehicleModel: 'escort-mk2',
        dims,
        unit: 'mm',
        templateId: 'escort-gr4',
        bodyMode: 'solid',
        livery: 'rally-livery',
        cageFinish: 'chromoly',
        wheelDesign: opt.id,
      });
      showroom.root.updateMatrixWorld(true);

      const frontL = showroom.root.getObjectByName('escort-wheel-front-left')!;
      const rearR = showroom.root.getObjectByName('escort-wheel-rear-right')!;
      expect(frontL).toBeDefined();
      expect(rearR).toBeDefined();
      expect(frontL.userData.wheelDesign).toBe(opt.id);
      expect(frontL.getObjectByName(`wheel-spokes-${opt.id}`)).toBeDefined();
      expect(frontL.getObjectByName('wheel-center-cap')).toBeDefined();

      // Verify exact flush ground contact on y = 0 (rideHeightMm = 135 + wheelZ 165 - tireR 300 = 0)
      const wheelBox = new THREE.Box3().setFromObject(frontL);
      expect(wheelBox.min.y).toBeCloseTo(0, 1);
      expect(showroom.rideHeightMm).toBeCloseTo(rideHeightMm, 1);

      // Verify Minilite 8-spoke geometry has true 2-plane curvature (transverse half-round dome + longitudinal radial arch)
      if (opt.id === 'minilite') {
        const spoke0 = frontL.getObjectByName('minilite-spoke-0') as THREE.Mesh | undefined;
        expect(spoke0).toBeDefined();
        const pos = spoke0!.geometry.attributes.position;
        // Sample centerline vs edge Z at mid-spoke (transverse curvature) and mid-spoke vs root/tip Z (radial arch)
        let rMin = Infinity;
        let rMax = -Infinity;
        for (let i = 0; i < pos.count; i++) {
          const rx = pos.getX(i);
          rMin = Math.min(rMin, rx);
          rMax = Math.max(rMax, rx);
        }
        const rMid = (rMin + rMax) * 0.5;
        let maxMidY = 0;
        for (let i = 0; i < pos.count; i++) {
          if (Math.abs(pos.getX(i) - rMid) < 10) {
            maxMidY = Math.max(maxMidY, Math.abs(pos.getY(i)));
          }
        }
        let centerOutMag = 0;
        let edgeOutMag = 0;
        let rootOutMag = 0;
        let tipOutMag = 0;
        for (let i = 0; i < pos.count; i++) {
          const rx = pos.getX(i);
          const ry = Math.abs(pos.getY(i));
          const rzAbs = Math.abs(pos.getZ(i));
          if (Math.abs(rx - rMid) < 10) {
            if (ry < 3) centerOutMag = Math.max(centerOutMag, rzAbs);
            if (ry > maxMidY * 0.98) edgeOutMag = Math.max(edgeOutMag, rzAbs);
          }
          if (rx < rMin + 4 && ry < 3) rootOutMag = Math.max(rootOutMag, rzAbs);
          if (rx > rMax - 4 && ry < 3) tipOutMag = Math.max(tipOutMag, rzAbs);
        }
        // 1. Transverse half-round curvature: spoke centerline crowns significantly further outboard than outer side edges (~12 mm on 13" wheel)
        expect(centerOutMag - edgeOutMag).toBeGreaterThan(10);
        // 2. Longitudinal radial arch: mid-spoke crowns further outboard than both hub root and rim tip
        expect(centerOutMag).toBeGreaterThan(rootOutMag + 3);
        expect(centerOutMag).toBeGreaterThan(tipOutMag + 6);
      }

      showroom.dispose();
    }
  });

  it('syncs Escort Mk2 Solid Showroom Mexico front quarter bumpers, bumper vs valance indicators, and rear spoiler finish', () => {
    const dims = createDefaultEscortDimensions('mm');

    // 1. Satin-black Mexico quarter bumpers + body-GRP rear spoiler -> indicators mounted inside bumpers
    const blk = buildShowroomScene({
      vehicleModel: 'escort-mk2',
      dims,
      unit: 'mm',
      templateId: 'escort-gr4',
      bodyMode: 'solid',
      livery: 'signal-yellow',
      cageFinish: 'chromoly',
      frontQuarterBumpers: 'satin-black',
      rearSpoilerFinish: 'body-grp',
    });
    blk.root.updateMatrixWorld(true);

    const bL = blk.root.getObjectByName('escort-front-qtr-bumper-left')!;
    const bR = blk.root.getObjectByName('escort-front-qtr-bumper-right')!;
    expect(bL).toBeDefined();
    expect(bR).toBeDefined();
    expect(bL.userData.bumperStyle).toBe('satin-black');

    // Short real-world side return: stops well ahead of front arch leading edge (1400 + 342 = 1742 mm)
    const bBoxL = new THREE.Box3().setFromObject(bL);
    expect(bBoxL.min.x).toBeGreaterThan(1900);
    expect(bBoxL.min.x).toBeLessThan(1945);
    // Clears lower Cibie spotlight outer edge (355 + 84 = 439 mm)
    expect(Math.abs(bBoxL.max.z)).toBeGreaterThan(450);

    // Indicators mount recessed inside the bumper face at bumper height (z = 248 + rideHeight 135 = 383 mm)
    const indBumperL = blk.root.getObjectByName('escort-mk2-front-indicator-left')!;
    expect(indBumperL).toBeDefined();
    expect(indBumperL.userData.mountLocation).toBe('bumper');
    const indBumperBox = new THREE.Box3().setFromObject(indBumperL);
    expect(indBumperBox.getCenter(new THREE.Vector3()).y).toBeCloseTo(248 + 135, 1);

    const spoilerGrp = blk.root.getObjectByName('escort-mk2-rear-spoiler')!;
    expect(spoilerGrp).toBeDefined();
    expect(spoilerGrp.userData.spoilerFinish).toBe('body-grp');
    blk.dispose();

    // 2. Chrome quarter bumpers -> high-metalness bright chrome blade
    const chr = buildShowroomScene({
      vehicleModel: 'escort-mk2',
      dims,
      unit: 'mm',
      templateId: 'escort-gr4',
      bodyMode: 'solid',
      livery: 'ford-blue',
      cageFinish: 'chromoly',
      frontQuarterBumpers: 'chrome',
    });
    const chrBlade = chr.root
      .getObjectByName('escort-front-qtr-bumper-left')!
      .getObjectByName('qtr-bumper-blade') as THREE.Mesh;
    const chrMat = chrBlade.material as THREE.MeshStandardMaterial;
    expect(chrMat.metalness).toBeGreaterThanOrEqual(0.92);
    expect(chrMat.roughness).toBeLessThanOrEqual(0.15);
    chr.dispose();

    // 3. Bumperless ('none') -> quarter bumpers removed and indicators relocate onto front valance (z = 304 + 135 = 439 mm)
    const none = buildShowroomScene({
      vehicleModel: 'escort-mk2',
      dims,
      unit: 'mm',
      templateId: 'escort-gr4',
      bodyMode: 'solid',
      livery: 'rally-livery',
      cageFinish: 'chromoly',
      frontQuarterBumpers: 'none',
    });
    none.root.updateMatrixWorld(true);
    expect(none.root.getObjectByName('escort-front-qtr-bumper-left')).toBeUndefined();
    expect(none.root.getObjectByName('escort-front-qtr-bumper-right')).toBeUndefined();
    const indValL = none.root.getObjectByName('escort-mk2-front-indicator-left')!;
    expect(indValL).toBeDefined();
    expect(indValL.userData.mountLocation).toBe('valance');
    const indValBox = new THREE.Box3().setFromObject(indValL);
    expect(indValBox.getCenter(new THREE.Vector3()).y).toBeCloseTo(304 + 135, 1);
    none.dispose();
  });

  it('matches Dutkiewicz 1:15 RS-1800 overhangs (575F / 930R), rear valance tuck, and extended Section 44-9 chassis rails', () => {
    const dims = createDefaultEscortDimensions('mm');
    const bare = buildEscortMk2SolidModel(dims, 1.0, {
      livery: 'signal-yellow',
      showWheels: false,
      showContactShadow: false,
      frontQuarterBumpers: 'none',
      rearBumper: 'none',
      spotlightConfig: 'none',
      frontSpoiler: 'none',
    });
    bare.group.updateMatrixWorld(true);

    const frontFascia = bare.group.getObjectByName('escort-front-fascia-left') as THREE.Mesh;
    const rearFascia = bare.group.getObjectByName('escort-rear-fascia-left') as THREE.Mesh;
    expect(frontFascia).toBeDefined();
    expect(rearFascia).toBeDefined();

    frontFascia.geometry.computeBoundingBox();
    rearFascia.geometry.computeBoundingBox();
    const fBox = frontFascia.geometry.boundingBox!;
    const rBox = rearFascia.geometry.boundingBox!;

    // Verified steel overhangs relative to frontAxle (+1,400) & rearAxle (-1,000)
    expect(fBox.max.x).toBeCloseTo(1975, 1); // +575 mm steel nose
    expect(fBox.min.x).toBeLessThan(1936); // lower front valance tucks back to meet Sec 44-9 crossmember
    expect(rBox.min.x).toBeCloseTo(-1930, 1); // -930 mm steel rear tail
    expect(rBox.max.x).toBeGreaterThan(-1800); // lower rear valance slopes forward to ~-1,792 mm

    for (const g of bare.geometries) g.dispose();
    for (const m of bare.materials) m.dispose();
    for (const t of bare.textures) t.dispose();

    // Verify Section 44-9 chassis rails extend to front lower crossmember (+1,934) & rear valance (-1,779.2)
    // while keeping datum pins on exact factory holes (+1,739.0 / -509.25 / -1,664.2)
    const chassis = buildEscortMk2ChassisDatum3d(1, 1400);
    chassis.group.updateMatrixWorld(true);
    const railL = chassis.group.getObjectByName('chassis-rail-left') as THREE.Mesh;
    expect(railL).toBeDefined();
    expect(chassis.group.getObjectByName('front-lower-crossmember-44-9')).toBeDefined();
    expect(chassis.group.getObjectByName('rear-valance-tie-44-9')).toBeDefined();
    railL.geometry.computeBoundingBox();
    const railBox = railL.geometry.boundingBox!;
    expect(railBox.max.x).toBeGreaterThanOrEqual(1930);
    expect(railBox.min.x).toBeLessThanOrEqual(-1775);

    const pinFront = chassis.group.getObjectByName('datum-pin-front-left')!;
    const pinRearEnd = chassis.group.getObjectByName('datum-pin-rear-end-left')!;
    expect(pinFront.position.x).toBeCloseTo(1739.0, 2);
    expect(pinRearEnd.position.x).toBeCloseTo(-1664.2, 2);

    for (const g of chassis.geometries) g.dispose();
    for (const m of chassis.materials) m.dispose();
  });

  it('supports selectable staggered wheel widths front/rear (Square, Tarmac Stagger, Circuit Wide) with exact 10 mm arch tuck and 13" tarmac stagger preset', () => {
    const dims = createDefaultEscortDimensions('mm');

    const measureAxles = (stagger: 'square' | 'tarmac-stagger' | 'circuit-wide', flare: 'tarmac-1700' | 'tarmac-wide') => {
      const wf = buildVehicleWireframe('escort-mk2', dims, 1.0, {
        opaqueSteel: true,
        wheelStyle: 'solid',
        wheelDesign: 'minilite',
        wheelStagger: stagger,
        escortArchFlare: flare,
        templateId: 'escort-gr4',
      });
      const fronts: THREE.Object3D[] = [];
      const rears: THREE.Object3D[] = [];
      wf.group.traverse((obj) => {
        if (obj.name === 'vehicle-solid-wheel') {
          if (obj.userData.axle === 'front') fronts.push(obj);
          if (obj.userData.axle === 'rear') rears.push(obj);
        }
      });
      expect(fronts.length).toBe(2);
      expect(rears.length).toBe(2);
      const frontW = fronts[0].userData.tireWidthMm as number;
      const rearW = rears[0].userData.tireWidthMm as number;
      const frontOuterHalf = Math.abs(fronts[0].position.z) + frontW * 0.5;
      const rearOuterHalf = Math.abs(rears[0].position.z) + rearW * 0.5;
      for (const g of wf.geometries) g.dispose();
      for (const m of wf.materials) m.dispose();
      return { frontW, rearW, frontOuterHalf, rearOuterHalf };
    };

    // Gr.4 1,700 mm arches (outer half = 850 mm -> exact 10 mm tuck at 840 mm)
    const sq1700 = measureAxles('square', 'tarmac-1700');
    expect(sq1700.frontW).toBe(215);
    expect(sq1700.rearW).toBe(215);
    expect(sq1700.frontOuterHalf).toBeCloseTo(840, 2);
    expect(sq1700.rearOuterHalf).toBeCloseTo(840, 2);

    const stg1700 = measureAxles('tarmac-stagger', 'tarmac-1700');
    expect(stg1700.frontW).toBe(215);
    expect(stg1700.rearW).toBe(255);
    expect(stg1700.frontOuterHalf).toBeCloseTo(840, 2);
    expect(stg1700.rearOuterHalf).toBeCloseTo(840, 2);

    const cir1700 = measureAxles('circuit-wide', 'tarmac-1700');
    expect(cir1700.frontW).toBe(205);
    expect(cir1700.rearW).toBe(265);
    expect(cir1700.frontOuterHalf).toBeCloseTo(840, 2);
    expect(cir1700.rearOuterHalf).toBeCloseTo(840, 2);

    // Wide 15" arches (1,735F / 1,875R -> 867.5F / 937.5R -> exact 10 mm tuck at 857.5F / 927.5R)
    const cirWide = measureAxles('circuit-wide', 'tarmac-wide');
    expect(cirWide.frontW).toBe(255);
    expect(cirWide.rearW).toBe(315);
    expect(cirWide.frontOuterHalf).toBeCloseTo(857.5, 2);
    expect(cirWide.rearOuterHalf).toBeCloseTo(927.5, 2);

    // Verify new 13" tarmac stagger preset (205/60R13F + 245/50R13R) matches rolling diameter within 1.1 mm
    const presets = getWheelTirePresetsForVehicle('escort-mk2');
    const stg13 = presets.find((p) => p.id === 'escort-gr4-stagger13');
    expect(stg13).toBeDefined();
    const f13 = computeTireGeometryMm(stg13!.spec);
    const r13 = computeRearTireGeometryMm(stg13!.spec);
    expect(f13.tireDiaMm).toBeCloseTo(576.2, 2);
    expect(r13.tireDiaMm).toBeCloseTo(575.2, 2);
    expect(Math.abs(f13.tireDiaMm - r13.tireDiaMm)).toBeLessThanOrEqual(1.1);
  });

  it('builds valid Escort Mk2 tubular front-end concepts (MacPherson Sec 44-9 & Double Wishbone) with exact wide-bay math and UK IVA/track-only flags', () => {
    const assertFiniteMeshVertices = (group: THREE.Group) => {
      let meshCount = 0;
      group.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh || !mesh.geometry) return;
        meshCount++;
        const pos = mesh.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          expect(Number.isFinite(pos.getX(i))).toBe(true);
          expect(Number.isFinite(pos.getY(i))).toBe(true);
          expect(Number.isFinite(pos.getZ(i))).toBe(true);
        }
      });
      expect(meshCount).toBeGreaterThan(10);
    };

    // 1. MacPherson strut layout aligned to exact Ford Section 44-9 pickups
    const mp = buildEscortTubularFrontEnd3d({
      layout: 'macpherson-strut',
      showRemovableNose: true,
      enginePreset: 'gm-ls-60-t5',
      archFlare: 'tarmac-1700',
      wheelPokesOutsideArch: false,
      frontAxleXMm: 1400,
      unitScale: 1,
      rideHeightMm: 135,
    });
    assertFiniteMeshVertices(mp.group);
    expect(mp.metrics.clearBayWidthMm).toBe(820);
    expect(mp.metrics.lsHeaderClearancePerSideMm).toBeCloseTo(33.0, 2);
    expect(mp.metrics.noseMarginMm).toBeGreaterThanOrEqual(50);
    expect(mp.metrics.bodyWidthMarginPerSideMm).toBeGreaterThan(0);
    expect(mp.metrics.wheelbaseMm).toBe(2400);
    expect(mp.metrics.wheelbaseDeltaMm).toBe(0);
    expect(mp.metrics.totalTubeLengthM).toBeGreaterThan(5);
    expect(mp.metrics.estimatedSteelMassKg).toBeGreaterThan(5);
    expect(mp.metrics.roadStatus).toBe('iva-review');

    const strutL = mp.group.getObjectByName('tubular-strut-top-ring-left')!;
    const strutR = mp.group.getObjectByName('tubular-strut-top-ring-right')!;
    expect(strutL).toBeDefined();
    expect(strutR).toBeDefined();
    expect(strutL.position.x).toBeCloseTo(1400, 2);
    expect(strutL.position.y).toBeCloseTo(135 + 565.8, 2); // 700.80 mm scene Y
    expect(strutR.position.z - strutL.position.z).toBeCloseTo(910.0, 2);
    for (const g of mp.geometries) g.dispose();
    for (const m of mp.materials) m.dispose();

    // 2. Double-wishbone SLA concept layout
    const dw = buildEscortTubularFrontEnd3d({
      layout: 'double-wishbone',
      showRemovableNose: true,
      enginePreset: 'gm-ls-60-t5',
      archFlare: 'tarmac-1700',
      wheelPokesOutsideArch: false,
      frontAxleXMm: 1400,
      unitScale: 1,
      rideHeightMm: 135,
    });
    assertFiniteMeshVertices(dw.group);
    expect(dw.group.getObjectByName('concept-lower-arm-f-left')).toBeDefined();
    expect(dw.group.getObjectByName('concept-upper-arm-f-right')).toBeDefined();
    expect(dw.group.getObjectByName('concept-coilover-spring-left')).toBeDefined();
    expect(dw.metrics.clearBayWidthMm).toBe(820);
    expect(dw.metrics.lsHeaderClearancePerSideMm).toBeCloseTo(33.0, 2);
    expect(dw.metrics.noseMarginMm).toBeGreaterThanOrEqual(50);
    expect(dw.metrics.wheelbaseDeltaMm).toBe(0);
    expect(dw.metrics.totalTubeLengthM).toBeGreaterThan(5);
    expect(dw.metrics.estimatedSteelMassKg).toBeGreaterThan(5);
    expect(dw.metrics.roadStatus).toBe('iva-review');
    for (const g of dw.geometries) g.dispose();
    for (const m of dw.materials) m.dispose();

    // 3. Tyre protruding outside arch flips overall status to 'track-only'
    const poke = buildEscortTubularFrontEnd3d({
      layout: 'macpherson-strut',
      showRemovableNose: false,
      wheelPokesOutsideArch: true,
    });
    expect(poke.metrics.roadStatus).toBe('track-only');
    expect(poke.group.getObjectByName('tubular-nose-lower-bar')).toBeUndefined();
    const coverageChk = poke.metrics.checks.find((c) => c.id === 'wheel-coverage');
    expect(coverageChk?.status).toBe('track-only');
    for (const g of poke.geometries) g.dispose();
    for (const m of poke.materials) m.dispose();
  });

  it('resizes Escort rear Atlas axle tube, casing flanges, halfshaft stubs, hub flanges, and brakes to match active wheel/tyre track', () => {
    const dims = createDefaultEscortDimensions('mm');
    const cage = buildCageGeometryFromTemplate(
      'escort-gr4',
      dims,
      createDefaultFiaPrimarySpec('mm'),
      createDefaultFiaSecondarySpec('mm'),
      'mm'
    );
    const toSceneVec = (p: { x: number; y: number; z: number }, s: number, yLift = 0) =>
      new THREE.Vector3(p.x * s, p.z * s + yLift, -p.y * s);

    // Stock/fixed baseline (toggle OFF): 50.0" (1,270 mm) Narrow Atlas / 1,408 mm hub-to-hub
    const stockSpec = computeEscortRearAxleSpec(false, 770);
    expect(stockSpec.casingWidthMm).toBeCloseTo(1270, 2);
    expect(stockSpec.hubToHubWidthMm).toBeCloseTo(1408, 2);
    expect(stockSpec.rearDiscHalfMm).toBeCloseTo(700, 2);
    expect(stockSpec.rearCaliperBracketHalfMm).toBeCloseTo(676, 2);

    const buildAndMeasure = (
      match: boolean,
      flare: 'standard-steel' | 'tarmac-1700' | 'tarmac-wide',
      stagger: 'square' | 'tarmac-stagger' | 'circuit-wide'
    ) => {
      const track = getEscortWheelTrackSpec(false, flare, stagger);
      const root = new THREE.Group();
      const geos: THREE.BufferGeometry[] = [];
      const mats: THREE.Material[] = [];
      buildEscortHardware3D({
        cageRoot: root,
        nodes: cage.nodes,
        unitScale: 1,
        rideHeightMm: 135,
        isWattsLinkage: false,
        rearSpringType: 'coilover-4link',
        isSoftwareGl: true,
        toSceneVec,
        disposableGeos: geos,
        disposableMats: mats,
        matchRearAxleToWheels: match,
        rearWheelTrackHalfMm: track.rearTrackHalfMm,
      });
      const tube = root.getObjectByName('escort-rear-axle-tube') as THREE.Mesh;
      const flangeL = root.getObjectByName('escort-rear-casing-flange-left')!;
      const flangeR = root.getObjectByName('escort-rear-casing-flange-right')!;
      const hubR = root.getObjectByName('escort-rear-hub-flange-right')!;
      const stubR = root.getObjectByName('escort-rear-halfshaft-stub-right')!;
      const discR = root.getObjectByName('rear-brake-disc-right')!;
      const brkR = root.getObjectByName('rear-caliper-bracket-right')!;
      expect(tube).toBeDefined();
      const tubeLen = (tube.geometry as THREE.CylinderGeometry).parameters.height;
      const casingSpan = flangeR.position.z - flangeL.position.z;
      const hubHalf = hubR.position.z;
      const discHalf = discR.position.z;
      const brkHalf = brkR.position.z + 4; // undo -4 ExtrudeGeometry centering offset
      const stubLen = stubR.userData.stubLengthMm as number;
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      return { track, tubeLen, casingSpan, hubHalf, discHalf, brkHalf, stubLen };
    };

    // 1. Toggle OFF stays on legacy fixed axle (50.0" / 1,270 mm Narrow Atlas casing, ~1,408–1,410.6 mm hub-to-hub)
    const offWide = buildAndMeasure(false, 'tarmac-wide', 'circuit-wide');
    expect(offWide.casingSpan).toBeCloseTo(1270, 2);
    expect(offWide.hubHalf).toBeGreaterThanOrEqual(704);
    expect(offWide.hubHalf).toBeLessThanOrEqual(706);
    expect(offWide.discHalf).toBeCloseTo(700, 2);
    expect(offWide.brkHalf).toBeCloseTo(676, 2);

    // 2. Toggle ON with standard steel + 215 mm rear -> CL = 680 mm, hub = 1,360 mm, casing = 1,222 mm
    const onStd = buildAndMeasure(true, 'standard-steel', 'tarmac-stagger');
    expect(onStd.track.rearTrackHalfMm).toBeCloseTo(680, 2);
    expect(onStd.hubHalf).toBeCloseTo(680, 2);
    expect(onStd.casingSpan).toBeCloseTo(1222, 2);
    expect(onStd.tubeLen).toBeCloseTo(1222, 2);
    expect(onStd.stubLen).toBeCloseTo(69, 2);
    expect(onStd.discHalf).toBeCloseTo(676, 2);
    expect(onStd.brkHalf).toBeCloseTo(652, 2);

    // 3. Toggle ON with Gr.4 1,700 mm + 255 mm tarmac stagger -> CL = 712.5 mm, casing = 1,287 mm
    const on1700 = buildAndMeasure(true, 'tarmac-1700', 'tarmac-stagger');
    expect(on1700.track.rearTrackHalfMm).toBeCloseTo(712.5, 2);
    expect(on1700.hubHalf).toBeCloseTo(712.5, 2);
    expect(on1700.casingSpan).toBeCloseTo(1287, 2);
    expect(on1700.tubeLen).toBeCloseTo(1287, 2);
    expect(on1700.discHalf).toBeCloseTo(708.5, 2);

    // 4. Toggle ON with Wide 15" + 315 mm circuit wide -> CL = 770 mm, hub = 1,540 mm, casing = 1,402 mm
    const onWide = buildAndMeasure(true, 'tarmac-wide', 'circuit-wide');
    expect(onWide.track.rearTrackHalfMm).toBeCloseTo(770, 2);
    expect(onWide.hubHalf).toBeCloseTo(770, 2);
    expect(onWide.casingSpan).toBeCloseTo(1402, 2);
    expect(onWide.tubeLen).toBeCloseTo(1402, 2);
    expect(onWide.stubLen).toBeCloseTo(69, 2);
    expect(onWide.discHalf).toBeCloseTo(766, 2);
    expect(onWide.brkHalf).toBeCloseTo(742, 2);
  });

  it('mounts Escort mechanical hardware in Solid Studio across solid/xray/cage-only modes and matches showroom wheel CL', () => {
    const dims = createDefaultEscortDimensions('mm');
    const primary = createDefaultFiaPrimarySpec('mm');
    const secondary = createDefaultFiaSecondarySpec('mm');
    const built = buildCageGeometryFromTemplate('escort-gr4', dims, primary, secondary, 'mm');
    const cageResult = calculateCageAssembly(
      {
        templateId: 'escort-gr4',
        projectName: built.projectName,
        ruleStandard: built.ruleStandard,
        primarySpec: primary,
        secondarySpec: secondary,
        stockStickLength: 6000,
        sawKerf: 2.4,
        weldGap: 1.0,
        dimensions: dims,
        nodes: built.nodes,
        members: built.members,
      },
      'mm'
    );

    const presets = getWheelTirePresetsForVehicle('escort-mk2');
    const wheelPreset = presets[presets.length - 1]!;
    const rearOffset = computeRearTireGeometryMm(wheelPreset.spec).offsetDeltaMm;
    const expectedRearHalf = 725 + rearOffset; // escort-mk2 tarmac-1700 baseWheelHalfTrack = 725

    for (const mode of ['solid', 'xray', 'cage-only'] as const) {
      const s = buildShowroomScene({
        vehicleModel: 'escort-mk2',
        dims,
        unit: 'mm',
        templateId: 'escort-gr4',
        cageResult,
        cageNodes: built.nodes,
        bodyMode: mode,
        livery: 'signal-yellow',
        cageFinish: 'chromoly',
        wheelTire: wheelPreset.spec,
        escortArchFlare: 'tarmac-1700',
        escortEnginePreset: 'gm-ls-60-t5',
        showHardware: true,
        matchRearAxleToWheels: true,
        isSoftwareGl: true,
      });
      const hw = s.root.getObjectByName('solid-showroom-escort-hardware');
      expect(hw).toBeDefined();
      const tube = hw!.getObjectByName('escort-rear-axle-tube') as THREE.Mesh;
      expect(tube).toBeDefined();
      const expectedCasing = (expectedRearHalf - 69) * 2;
      expect((tube.geometry as THREE.CylinderGeometry).parameters.height).toBeCloseTo(expectedCasing, 2);
      const hubR = hw!.getObjectByName('escort-rear-hub-flange-right')!;
      expect(hubR.position.z).toBeCloseTo(expectedRearHalf, 2);
      s.dispose();
    }

    // Omitted in body-only mode and when showHardware is false
    const bodyOnly = buildShowroomScene({
      vehicleModel: 'escort-mk2',
      dims,
      unit: 'mm',
      templateId: 'escort-gr4',
      cageResult,
      cageNodes: built.nodes,
      bodyMode: 'body-only',
      livery: 'signal-yellow',
      cageFinish: 'chromoly',
      showHardware: true,
      isSoftwareGl: true,
    });
    expect(bodyOnly.root.getObjectByName('solid-showroom-escort-hardware')).toBeUndefined();
    bodyOnly.dispose();

    const hwOff = buildShowroomScene({
      vehicleModel: 'escort-mk2',
      dims,
      unit: 'mm',
      templateId: 'escort-gr4',
      cageResult,
      cageNodes: built.nodes,
      bodyMode: 'xray',
      livery: 'signal-yellow',
      cageFinish: 'chromoly',
      showHardware: false,
      isSoftwareGl: true,
    });
    expect(hwOff.root.getObjectByName('solid-showroom-escort-hardware')).toBeUndefined();
    hwOff.dispose();
  });

  it('keeps radiators, cooling fans, mount brackets, and intercoolers strictly behind Escort front grille and valance across all 14 engine presets', () => {
    const dims = createDefaultEscortDimensions('mm');
    const primary = createDefaultFiaPrimarySpec('mm');
    const secondary = createDefaultFiaSecondarySpec('mm');
    const built = buildCageGeometryFromTemplate('escort-gr4', dims, primary, secondary, 'mm');
    const cageResult = calculateCageAssembly(
      {
        templateId: 'escort-gr4',
        projectName: built.projectName,
        ruleStandard: built.ruleStandard,
        primarySpec: primary,
        secondarySpec: secondary,
        stockStickLength: 6000,
        sawKerf: 2.4,
        weldGap: 1.0,
        dimensions: dims,
        nodes: built.nodes,
        members: built.members,
      },
      'mm'
    );

    const presets = [
      'ford-xflow-rocket',
      'ford-pinto-t9',
      'ford-bda-zf',
      'ford-yb-t5',
      'ford-zetec-t9',
      'ford-st170-t9',
      'ford-duratec-20-t9',
      'ford-duratec-nc6',
      'ford-ecoboost-10-i3',
      'ford-ecoboost-23-i4',
      'ford-millington-qbe60g',
      'rover-k18-t9',
      'rover-k19-vhpd-t9',
      'vauxhall-c20xe-t9',
      'vag-18t-t5',
      'vag-20t-ea888-t5',
      'gm-ls-60-t5',
    ] as const;
    const turboPresets = new Set([
      'ford-yb-t5',
      'ford-ecoboost-10-i3',
      'ford-ecoboost-23-i4',
      'vag-18t-t5',
      'vag-20t-ea888-t5',
    ]);

    // Shortest nose = Escort Mk2: frontNoseX = 1,975 mm; tucked lower valance at z=195, |y|=327 ≈ 1,966 mm
    const maxAllowedFrontX = 1966.0;
    const coolingPrefix = /^escort-(radiator|cooling-fan|intercooler)-/;

    for (const preset of presets) {
      const s = buildShowroomScene({
        vehicleModel: 'escort-mk2',
        dims,
        unit: 'mm',
        templateId: 'escort-gr4',
        cageResult,
        cageNodes: built.nodes,
        bodyMode: 'xray',
        livery: 'signal-yellow',
        cageFinish: 'chromoly',
        escortEnginePreset: preset,
        showHardware: true,
        isSoftwareGl: true,
      });
      s.root.updateMatrixWorld(true);

      const hw = s.root.getObjectByName('solid-showroom-escort-hardware')!;
      expect(hw).toBeDefined();
      expect(hw.getObjectByName('escort-radiator-core')).toBeDefined();
      expect(hw.getObjectByName('escort-cooling-fan-0')).toBeDefined();

      let checkedCount = 0;
      let maxRadAndMountFrontX = -Infinity;
      let minIcCoreRearX = Infinity;
      const box = new THREE.Box3();

      hw.traverse((obj) => {
        if (!coolingPrefix.test(obj.name)) return;
        box.setFromObject(obj);
        if (box.isEmpty()) return;
        checkedCount++;
        // Strictly behind Mk2 grille (1,975 mm) and lower valance tuck (~1,966 mm)
        expect(box.max.x, `${preset}:${obj.name} max.x`).toBeLessThanOrEqual(maxAllowedFrontX);
        // Filler cap & headers stay below Mk2 bonnet underside
        expect(box.max.y, `${preset}:${obj.name} max.y`).toBeLessThan(s.rideHeightMm + 608);

        if (obj.name.startsWith('escort-radiator-')) {
          maxRadAndMountFrontX = Math.max(maxRadAndMountFrontX, box.max.x);
        }
        if (obj.name === 'escort-intercooler-core' || obj.name.startsWith('escort-intercooler-bar-')) {
          minIcCoreRearX = Math.min(minIcCoreRearX, box.min.x);
        }
      });

      expect(checkedCount).toBeGreaterThanOrEqual(10);

      if (turboPresets.has(preset)) {
        expect(hw.getObjectByName('escort-intercooler-core')).toBeDefined();
        expect(minIcCoreRearX - maxRadAndMountFrontX, `${preset} rad-to-FMIC gap`).toBeGreaterThanOrEqual(4);
      }

      s.dispose();
    }
  });

  it('seats all Escort rollcage plinth plates (ML/MR/FL/FR) flush on top of and strictly inside Mk1 & Mk2 cabin floorpans behind the bulkhead', () => {
    const dims = createDefaultEscortDimensions('mm');
    const primary = createDefaultFiaPrimarySpec('mm');
    const secondary = createDefaultFiaSecondarySpec('mm');
    const built = buildCageGeometryFromTemplate('escort-gr4', dims, primary, secondary, 'mm');
    const cageResult = calculateCageAssembly(
      {
        templateId: 'escort-gr4',
        projectName: built.projectName,
        ruleStandard: built.ruleStandard,
        primarySpec: primary,
        secondarySpec: secondary,
        stockStickLength: 6000,
        sawKerf: 2.4,
        weldGap: 1.0,
        dimensions: dims,
        nodes: built.nodes,
        members: built.members,
      },
      'mm'
    );

    const configs = [
      { model: 'escort-mk2' as const, panName: 'escort-cabin-floor-pan-left', panNameR: 'escort-cabin-floor-pan-right' },
      { model: 'escort-mk1' as const, panName: 'escort-mk1-cabin-floor-pan-left', panNameR: 'escort-mk1-cabin-floor-pan-right' },
    ];

    for (const cfg of configs) {
      const s = buildShowroomScene({
        vehicleModel: cfg.model,
        dims,
        unit: 'mm',
        templateId: 'escort-gr4',
        cageResult,
        cageNodes: built.nodes,
        bodyMode: 'xray',
        livery: 'signal-yellow',
        cageFinish: 'chromoly',
        showHardware: true,
        isSoftwareGl: true,
      });
      s.root.updateMatrixWorld(true);

      const panL = s.root.getObjectByName(cfg.panName)!;
      const panR = s.root.getObjectByName(cfg.panNameR)!;
      const panBoxL = new THREE.Box3().setFromObject(panL);
      const panBoxR = new THREE.Box3().setFromObject(panR);
      const floorTopY = panBoxL.max.y;

      for (const side of ['ml', 'mr', 'fl', 'fr'] as const) {
        const plinth = s.root.getObjectByName(`escort-cage-plinth-${side}`)!;
        expect(plinth, `${cfg.model}:${side}`).toBeDefined();
        const pb = new THREE.Box3().setFromObject(plinth);

        // Flush on top of cabin floorpan (zero air gap below, zero hanging under sill)
        expect(pb.min.y, `${cfg.model}:${side} bottom`).toBeCloseTo(floorTopY, 2);
        // Inside longitudinal floorpan X bounds (rear edge to +1,000 mm bulkhead)
        expect(pb.min.x, `${cfg.model}:${side} min.x`).toBeGreaterThanOrEqual(panBoxL.min.x);
        expect(pb.max.x, `${cfg.model}:${side} max.x`).toBeLessThanOrEqual(panBoxL.max.x);
        // Inside lateral floorpan bounds (left = -Z, right = +Z)
        const targetPan = side.endsWith('l') ? panBoxL : panBoxR;
        expect(pb.min.z, `${cfg.model}:${side} min.z`).toBeGreaterThanOrEqual(targetPan.min.z);
        expect(pb.max.z, `${cfg.model}:${side} max.z`).toBeLessThanOrEqual(targetPan.max.z);
      }

      s.dispose();
    }
  });

  it('migrates legacy saved escort-gr4 floor feet onto +43 mm floorpan and keeps all cockpit plates/doublers above the +29 mm underside', () => {
    const dims = createDefaultEscortDimensions('mm');
    const primary = createDefaultFiaPrimarySpec('mm');
    const secondary = createDefaultFiaSecondarySpec('mm');
    const built = buildCageGeometryFromTemplate('escort-gr4', dims, primary, secondary, 'mm');

    // Simulate legacy autosaved project from localStorage (z = 0, |y| = 640 / 614.4, FL/FR x = 1000)
    const legacyNodes = built.nodes.map((n) => {
      if (n.id === 'ML') return { ...n, x: 0, y: 640, z: 0 };
      if (n.id === 'MR') return { ...n, x: 0, y: -640, z: 0 };
      if (n.id === 'FL') return { ...n, x: 1000, y: 614.4, z: 0 };
      if (n.id === 'FR') return { ...n, x: 1000, y: -614.4, z: 0 };
      return n;
    });

    const migrated = migrateLegacyEscortGr4FloorNodes(
      {
        templateId: 'escort-gr4',
        projectName: built.projectName,
        ruleStandard: built.ruleStandard,
        primarySpec: primary,
        secondarySpec: secondary,
        stockStickLength: 6000,
        sawKerf: 2.4,
        weldGap: 1.0,
        dimensions: dims,
        nodes: legacyNodes,
        members: built.members,
      },
      'mm'
    );
    expect(migrated.changed).toBe(true);

    // Re-running migration on already-migrated nodes must be a no-op
    const secondPass = migrateLegacyEscortGr4FloorNodes(
      {
        templateId: 'escort-gr4',
        projectName: built.projectName,
        ruleStandard: built.ruleStandard,
        primarySpec: primary,
        secondarySpec: secondary,
        stockStickLength: 6000,
        sawKerf: 2.4,
        weldGap: 1.0,
        dimensions: dims,
        nodes: migrated.nodes,
        members: built.members,
      },
      'mm'
    );
    expect(secondPass.changed).toBe(false);

    // Preserves exact FIA harness bar height HH = 665 mm
    const hml = migrated.nodes.find((n) => n.id === 'HML')!;
    expect(hml.z).toBeCloseTo(dims.harnessHeight, 1);

    const cageResult = calculateCageAssembly(
      {
        templateId: 'escort-gr4',
        projectName: built.projectName,
        ruleStandard: built.ruleStandard,
        primarySpec: primary,
        secondarySpec: secondary,
        stockStickLength: 6000,
        sawKerf: 2.4,
        weldGap: 1.0,
        dimensions: dims,
        nodes: migrated.nodes,
        members: built.members,
      },
      'mm'
    );

    const s = buildShowroomScene({
      vehicleModel: 'escort-mk2',
      dims,
      unit: 'mm',
      templateId: 'escort-gr4',
      cageResult,
      cageNodes: migrated.nodes,
      bodyMode: 'xray',
      livery: 'signal-yellow',
      cageFinish: 'chromoly',
      showHardware: true,
      isSoftwareGl: true,
    });
    s.root.updateMatrixWorld(true);

    const panL = s.root.getObjectByName('escort-cabin-floor-pan-left')!;
    const panBoxL = new THREE.Box3().setFromObject(panL);
    const floorBottomY = panBoxL.min.y;
    const floorTopY = panBoxL.max.y;

    for (const side of ['ml', 'mr', 'fl', 'fr'] as const) {
      const pb = new THREE.Box3().setFromObject(
        s.root.getObjectByName(`escort-cage-plinth-${side}`)!
      );
      expect(pb.min.y, `migrated plinth ${side}`).toBeCloseTo(floorTopY, 2);
      expect(pb.max.x, `migrated plinth ${side} max.x`).toBeLessThanOrEqual(panBoxL.max.x);
    }

    let floorHardwareCount = 0;
    const hw = s.root.getObjectByName('solid-showroom-escort-hardware')!;
    hw.traverse((obj) => {
      if (!/^escort-(seat-(crossbar|sill-doubler|tunnel-doubler)|crotch-plate)-/.test(obj.name)) {
        return;
      }
      floorHardwareCount++;
      const b = new THREE.Box3().setFromObject(obj);
      expect(b.min.y, `${obj.name} underside`).toBeGreaterThanOrEqual(floorBottomY - 0.1);
      if (obj.name.startsWith('escort-crotch-plate-')) {
        expect(b.min.y, `${obj.name} seated on floorpan top`).toBeCloseTo(floorTopY, 2);
      }
    });
    expect(floorHardwareCount).toBe(16);

    s.dispose();
  });

  it('shows only one exhaust tip when live hardware is mounted and clears Mk1/Mk2 rear lower valances even with 3.0" V8 pipe', () => {
    const dims = createDefaultEscortDimensions('mm');
    const primary = createDefaultFiaPrimarySpec('mm');
    const secondary = createDefaultFiaSecondarySpec('mm');
    const built = buildCageGeometryFromTemplate('escort-gr4', dims, primary, secondary, 'mm');
    const cageResult = calculateCageAssembly(
      {
        templateId: 'escort-gr4',
        projectName: built.projectName,
        ruleStandard: built.ruleStandard,
        primarySpec: primary,
        secondarySpec: secondary,
        stockStickLength: 6000,
        sawKerf: 2.4,
        weldGap: 1.0,
        dimensions: dims,
        nodes: built.nodes,
        members: built.members,
      },
      'mm'
    );

    const configs = [
      {
        model: 'escort-mk2' as const,
        staticName: 'escort-mk2-static-exhaust-tip',
        rearTailX: -1930,
        valanceBottomAboveFloorMm: 175,
      },
      {
        model: 'escort-mk1' as const,
        staticName: 'escort-mk1-static-exhaust-tip',
        rearTailX: -1853,
        valanceBottomAboveFloorMm: 178,
      },
    ];

    for (const cfg of configs) {
      const liveScene = buildShowroomScene({
        vehicleModel: cfg.model,
        dims,
        unit: 'mm',
        templateId: 'escort-gr4',
        cageResult,
        cageNodes: built.nodes,
        bodyMode: 'xray',
        livery: 'signal-yellow',
        cageFinish: 'chromoly',
        escortEnginePreset: 'gm-ls-60-t5',
        escortExhaustRoute: 'over-axle-lh',
        escortExhaustMuffler: 'resonator-plus-rear',
        escortExhaustPlacement: 'boot-recess-lh',
        showHardware: true,
        isSoftwareGl: true,
      });
      liveScene.root.updateMatrixWorld(true);

      // No free-floating duplicate tip or placeholder interior props when live hardware is mounted
      expect(liveScene.root.getObjectByName(cfg.staticName), `${cfg.model} static tip`).toBeUndefined();
      if (cfg.model === 'escort-mk2') {
        expect(liveScene.root.getObjectByName('escort-mk2-static-steering-hoop')).toBeUndefined();
      } else {
        expect(liveScene.root.getObjectByName('escort-mk1-static-seat-left')).toBeUndefined();
        expect(liveScene.root.getObjectByName('escort-mk1-static-seat-right')).toBeUndefined();
      }
      const tip = liveScene.root.getObjectByName('escort-exhaust-tail-tip-0')!;
      expect(tip, `${cfg.model} live tip`).toBeDefined();

      const tb = new THREE.Box3().setFromObject(tip);
      const valanceBottomY = liveScene.rideHeightMm + cfg.valanceBottomAboveFloorMm;
      // Strictly clears beneath rear lower valance (>= 10 mm air gap) and exits past rearTailX
      expect(tb.max.y, `${cfg.model} tip top vs valance`).toBeLessThanOrEqual(valanceBottomY - 10);
      expect(tb.min.x, `${cfg.model} tip exits past rear valance`).toBeLessThan(cfg.rearTailX - 25);
      // Still keeps healthy ground clearance (> 200 mm)
      expect(tb.min.y, `${cfg.model} tip ground clearance`).toBeGreaterThan(200);
      liveScene.dispose();

      // Body-only preview still keeps its decorative tip & placeholder interior props since no live hardware is mounted
      const bodyOnly = buildShowroomScene({
        vehicleModel: cfg.model,
        dims,
        unit: 'mm',
        templateId: 'escort-gr4',
        cageResult,
        cageNodes: built.nodes,
        bodyMode: 'body-only',
        livery: 'signal-yellow',
        cageFinish: 'chromoly',
        showHardware: true,
        isSoftwareGl: true,
      });
      expect(bodyOnly.root.getObjectByName(cfg.staticName)).toBeDefined();
      expect(bodyOnly.root.getObjectByName('escort-exhaust-tail-tip-0')).toBeUndefined();
      if (cfg.model === 'escort-mk2') {
        expect(bodyOnly.root.getObjectByName('escort-mk2-static-steering-hoop')).toBeDefined();
      } else {
        expect(bodyOnly.root.getObjectByName('escort-mk1-static-seat-left')).toBeDefined();
        expect(bodyOnly.root.getObjectByName('escort-mk1-static-seat-right')).toBeDefined();
      }
      bodyOnly.dispose();
    }
  });

  it('keeps Escort front chassis rails, lower crossmember, and all mechanical hardware strictly behind the Mk2 front panel/valance', () => {
    const dims = createDefaultEscortDimensions('mm');
    const primary = createDefaultFiaPrimarySpec('mm');
    const secondary = createDefaultFiaSecondarySpec('mm');
    const built = buildCageGeometryFromTemplate('escort-gr4', dims, primary, secondary, 'mm');
    const cageResult = calculateCageAssembly(
      {
        templateId: 'escort-gr4',
        projectName: built.projectName,
        ruleStandard: built.ruleStandard,
        primarySpec: primary,
        secondarySpec: secondary,
        stockStickLength: 6000,
        sawKerf: 2.4,
        weldGap: 1.0,
        dimensions: dims,
        nodes: built.nodes,
        members: built.members,
      },
      'mm'
    );

    const s = buildShowroomScene({
      vehicleModel: 'escort-mk2',
      dims,
      unit: 'mm',
      templateId: 'escort-gr4',
      cageResult,
      cageNodes: built.nodes,
      bodyMode: 'xray',
      livery: 'signal-yellow',
      cageFinish: 'chromoly',
      escortEnginePreset: 'gm-ls-60-t5',
      showHardware: true,
      isSoftwareGl: true,
    });
    s.root.updateMatrixWorld(true);

    const hw = s.root.getObjectByName('solid-showroom-escort-hardware')!;
    expect(hw).toBeDefined();

    // Exact Mk2 lower front valance worst-case rail corner at z=128, |y|=411 is ~1,952.7 mm; Sec 44-9 datum is +1,934 mm
    for (const name of [
      'escort-chassis-rail-left-0',
      'escort-chassis-rail-right-0',
      'escort-front-lower-crossmember',
    ]) {
      const obj = hw.getObjectByName(name)!;
      expect(obj, name).toBeDefined();
      const b = new THREE.Box3().setFromObject(obj);
      expect(b.max.x, `${name} max.x`).toBeLessThanOrEqual(1940);
    }

    // No mechanical hardware mesh anywhere may poke past the tucked Mk2 front valance (~1,966 mm)
    const box = new THREE.Box3();
    hw.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (!m.isMesh || !m.geometry) return;
      box.setFromObject(m);
      if (box.isEmpty()) return;
      expect(box.max.x, `hw mesh ${m.name || '(unnamed)'} max.x`).toBeLessThanOrEqual(1966);
    });

    s.dispose();
  });

  it('keeps Escort Mk1/Mk2 livery stripes and decals strictly on exterior FrontSide with plain solid-paint interior liners', () => {
    const dims = createDefaultEscortDimensions('mm');
    const checks = [
      {
        model: 'escort-mk2' as const,
        outerSkins: ['escort-side-skin-left', 'escort-side-skin-right'],
        innerSkins: ['escort-side-skin-inner-left', 'escort-side-skin-inner-right'],
        decals: [
          'escort-mk2-door-roundel-left',
          'escort-mk2-door-roundel-right',
          'escort-mk2-rs1800-badge-left',
          'escort-mk2-rs1800-badge-right',
        ],
      },
      {
        model: 'escort-mk1' as const,
        outerSkins: ['escort-mk1-side-skin-left', 'escort-mk1-side-skin-right'],
        innerSkins: ['escort-mk1-side-skin-inner-left', 'escort-mk1-side-skin-inner-right'],
        decals: ['escort-mk1-door-roundel-left', 'escort-mk1-door-roundel-right'],
      },
    ];

    for (const cfg of checks) {
      const s = buildShowroomScene({
        vehicleModel: cfg.model,
        dims,
        unit: 'mm',
        templateId: 'escort-gr4',
        bodyMode: 'solid',
        livery: 'rally-livery',
        cageFinish: 'chromoly',
        isSoftwareGl: true,
      });

      for (const name of cfg.outerSkins) {
        const mesh = s.root.getObjectByName(name) as THREE.Mesh | undefined;
        expect(mesh, `${cfg.model}:${name}`).toBeDefined();
        const mat = mesh!.material as THREE.MeshPhysicalMaterial;
        expect(mat.side, `${cfg.model}:${name} side`).toBe(THREE.FrontSide);
      }
      for (const name of cfg.innerSkins) {
        const mesh = s.root.getObjectByName(name) as THREE.Mesh | undefined;
        expect(mesh, `${cfg.model}:${name}`).toBeDefined();
        const mat = mesh!.material as THREE.MeshPhysicalMaterial;
        expect(mat.side, `${cfg.model}:${name} side`).toBe(THREE.BackSide);
        expect(mat.map, `${cfg.model}:${name} must have no livery map`).toBeNull();
      }
      for (const name of cfg.decals) {
        const mesh = s.root.getObjectByName(name) as THREE.Mesh | undefined;
        if (!mesh) continue; // Canvas textures are null in headless Node Vitest
        const mat = mesh.material as THREE.MeshStandardMaterial;
        expect(mat.side, `${cfg.model}:${name} side`).toBe(THREE.FrontSide);
      }

      // In X-Ray mode, ghosted outer skins stay FrontSide and inner liners stay BackSide
      const xray = buildShowroomScene({
        vehicleModel: cfg.model,
        dims,
        unit: 'mm',
        templateId: 'escort-gr4',
        bodyMode: 'xray',
        livery: 'rally-livery',
        cageFinish: 'chromoly',
        isSoftwareGl: true,
      });
      for (const name of cfg.outerSkins) {
        const mat = (xray.root.getObjectByName(name) as THREE.Mesh).material as THREE.MeshPhysicalMaterial;
        expect(mat.side, `${cfg.model}:xray:${name} side`).toBe(THREE.FrontSide);
      }
      for (const name of cfg.innerSkins) {
        const mat = (xray.root.getObjectByName(name) as THREE.Mesh).material as THREE.MeshPhysicalMaterial;
        expect(mat.side, `${cfg.model}:xray:${name} side`).toBe(THREE.BackSide);
      }
      xray.dispose();

      s.dispose();
    }
  });

  it('mounts downpipe/collector flexi & ball-and-socket joints cleanly below raised floorpan heatshields across engine layouts', () => {
    const dims = createDefaultEscortDimensions('mm');
    const primary = createDefaultFiaPrimarySpec('mm');
    const secondary = createDefaultFiaSecondarySpec('mm');
    const built = buildCageGeometryFromTemplate('escort-gr4', dims, primary, secondary, 'mm');
    const cageResult = calculateCageAssembly(
      {
        templateId: 'escort-gr4',
        projectName: built.projectName,
        ruleStandard: built.ruleStandard,
        primarySpec: primary,
        secondarySpec: secondary,
        stockStickLength: 6000,
        sawKerf: 2.4,
        weldGap: 1.0,
        dimensions: dims,
        nodes: built.nodes,
        members: built.members,
      },
      'mm'
    );

    const engines = [
      'ford-yb-t5',
      'vag-20t-ea888-t5',
      'ford-duratec-20-t9',
      'ford-zetec-t9',
      'gm-ls-60-t5',
    ] as const;

    for (const engine of engines) {
      for (const joint of ['flexi-100mm', 'flexi-150mm', 'ball-and-socket'] as const) {
        const scene = buildShowroomScene({
          vehicleModel: 'escort-mk2',
          dims,
          unit: 'mm',
          templateId: 'escort-gr4',
          cageResult,
          cageNodes: built.nodes,
          bodyMode: 'xray',
          livery: 'signal-yellow',
          cageFinish: 'chromoly',
          escortEnginePreset: engine,
          escortExhaustRoute: 'over-axle-lh',
          escortExhaustMuffler: 'resonator-plus-rear',
          escortExhaustPlacement: 'boot-recess-lh',
          escortExhaustFlexJoint: joint,
          showHardware: true,
          isSoftwareGl: true,
        });
        scene.root.updateMatrixWorld(true);

        const floorY = scene.rideHeightMm;
        const shieldBottomY = floorY + 16; // raised shield center floorY+18, thickness 4 mm
        const floorPanBottomY = floorY + 29;
        expect(shieldBottomY + 4).toBeLessThan(floorPanBottomY);

        if (joint === 'ball-and-socket') {
          const found: THREE.Object3D[] = [];
          scene.root.traverse((obj) => {
            if (obj.name === 'escort-exhaust-ball-socket-joint') found.push(obj);
          });
          expect(found.length, `${engine}:${joint}`).toBe(engine === 'gm-ls-60-t5' ? 2 : 1);
        } else {
          const found: THREE.Object3D[] = [];
          scene.root.traverse((obj) => {
            if (obj.name === 'escort-exhaust-flexi-joint') found.push(obj);
          });
          expect(found.length, `${engine}:${joint}`).toBe(engine === 'gm-ls-60-t5' ? 2 : 1);
          for (const fg of found) {
            const box = new THREE.Box3().setFromObject(fg);
            // Strictly clears raised floorY+18 mm heatshield underside (floorY+16 mm) with zero overlap
            expect(box.max.y, `${engine}:${joint} top vs shield`).toBeLessThan(shieldBottomY);
          }
        }

        scene.dispose();
      }
    }
  });
});




