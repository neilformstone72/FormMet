import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  buildCageGeometryFromTemplate,
  createDefaultEscortDimensions,
  createDefaultFiaPrimarySpec,
  createDefaultFiaSecondarySpec,
  createDefaultRs200Dimensions,
} from '../cageTemplates';
import { calculateCageAssembly } from '../cageAssemblyMath';
import { buildEscortMk2SolidModel } from '../escortMk2SolidRenderer3d';
import { buildShowroomScene } from '../solidShowroomBuilder';
import {
  computeTireGeometryMm,
  RS200_LIVERY_OPTIONS,
} from '../rs200SolidRenderer3d';
import {
  ESCORT_MK2_DATUM_TABLE,
  ESCORT_MK2_MAGNUM_PANELS,
  ESCORT_MK2_SECTION_44_9,
  getEscortMk2JigCheckDiagonals,
  getEscortMk2StrutTowerGeometry,
} from '../../data/escortMk2ChassisData';
import { buildEscortMk2ChassisDatum3d } from '../escortMk2Chassis3d';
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
    expect(ESCORT_MK2_MAGNUM_PANELS.length).toBe(16);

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
});
