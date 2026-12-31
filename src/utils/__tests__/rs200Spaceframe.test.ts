import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  buildCageGeometryFromTemplate,
  CAGE_TEMPLATE_LIST,
  createDefaultFiaPrimarySpec,
  createDefaultRs200Dimensions,
  createDefaultRs200SquareSpec,
} from '../cageTemplates';
import { calculateCageAssembly } from '../cageAssemblyMath';
import { buildSuspensionPartsList } from '../suspensionPartsList';
import {
  buildVehicleWireframe,
  calculateVehicleClearance,
  getDefaultVehicleForTemplate,
} from '../vehicleWireframes';
import { CAR_PROFILE_PRESETS } from '../carProfileStorage';
import { createDefaultCockpitErgoInput } from '../cockpitErgoMath';
import {
  buildRs200SolidModel,
  computeSideQuadPlaneBasis,
} from '../rs200SolidRenderer3d';
import { buildShowroomScene } from '../solidShowroomBuilder';

describe('RS200-Inspired Mid-Engine Spaceframe (Path 1)', () => {
  it('registers template metadata and builds exact 2,530 mm wheelbase & 1,502/1,497 mm track geometry', () => {
    const meta = CAGE_TEMPLATE_LIST.find((t) => t.id === 'rs200-spaceframe');
    expect(meta).toBeDefined();

    const dims = createDefaultRs200Dimensions('mm');
    const primary = createDefaultFiaPrimarySpec('mm');
    const secondary = createDefaultRs200SquareSpec('mm');
    const built = buildCageGeometryFromTemplate(
      'rs200-spaceframe',
      dims,
      primary,
      secondary,
      'mm',
      135,
      65
    );

    expect(built.kitSpec).toBeUndefined();
    expect(built.ruleStandard).toBe('fia-appj');
    expect(built.members.length).toBe(80);

    const flBj = built.nodes.find((n) => n.id === 'FL_BJ');
    const rhLL = built.nodes.find((n) => n.id === 'RH_LL');
    const rToeL = built.nodes.find((n) => n.id === 'RTOE_HL');
    expect(flBj).toBeDefined();
    expect(rhLL).toBeDefined();
    expect(rToeL).toBeDefined();

    // Official RS200 wheelbase check: 1550 - (-980) = 2530 mm
    expect(flBj!.x - rhLL!.x).toBeCloseTo(2530, 3);
    // Front track 1502 mm (half = 751; ball-joint inset 115 mm -> y = 636 mm)
    expect(flBj!.y).toBeCloseTo(636, 3);
    // Rear track 1497 mm (half = 748.5; upright inset 115 mm -> y = 633.5 mm)
    expect(rhLL!.y).toBeCloseTo(633.5, 3);

    // Path 1 locked rear toe-control tie-rods exist
    expect(built.members.some((m) => m.code === 'S17')).toBe(true);
    expect(built.members.some((m) => m.code === 'S18')).toBe(true);

    const result = calculateCageAssembly(
      {
        templateId: 'rs200-spaceframe',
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

    expect(result.members.every((m) => m.cutLength > 0)).toBe(true);
    expect(result.fabricatedPanels?.length).toBe(6);
    expect(
      result.fabricatedPanels?.some((p) => p.id === 'rs200-rear-fire-bulkhead')
    ).toBe(true);

    const bom = buildSuspensionPartsList(
      {
        templateId: 'rs200-spaceframe',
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
      result,
      'mm'
    );
    expect(bom.configSummary).toContain('RS200');
    expect(bom.items.some((item) => item.partCode === 'RS2-UP-01')).toBe(true);
  });

  it('provides matching rs200-groupb vehicle silhouette, clearance audit, Car Profile preset, and RHD ergonomics', () => {
    expect(getDefaultVehicleForTemplate('rs200-spaceframe')).toBe('rs200-groupb');

    const dims = createDefaultRs200Dimensions('mm');
    const primary = createDefaultFiaPrimarySpec('mm');
    const secondary = createDefaultRs200SquareSpec('mm');
    const built = buildCageGeometryFromTemplate(
      'rs200-spaceframe',
      dims,
      primary,
      secondary,
      'mm',
      135,
      65
    );
    const result = calculateCageAssembly(
      {
        templateId: 'rs200-spaceframe',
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

    const scene = buildVehicleWireframe('rs200-groupb', dims, 1.0, {
      showWheels: true,
      ghostPanelOpacity: 0.08,
    });
    expect(scene.geometries.length).toBeGreaterThan(0);

    // Exact FISA B-280 dimensional envelope verification (floor datum + 120 mm ride height):
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const geo of scene.geometries) {
      const pos = geo.getAttribute('position');
      if (!pos) continue;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        if (vx < minX) minX = vx;
        if (vx > maxX) maxX = vx;
        if (vy < minY) minY = vy;
        if (vy > maxY) maxY = vy;
        if (vz < minZ) minZ = vz;
        if (vz > maxZ) maxZ = vz;
      }
    }
    const rideHeightMm = 120;
    expect(maxX - minX).toBeCloseTo(3998, 1); // Exact 3,998 mm overall length
    expect(maxZ - minZ).toBeCloseTo(1763, 1); // Exact 1,763 mm overall width
    expect(minY + rideHeightMm).toBeCloseTo(0, 1); // 17" wheel + 315 mm tire flush on y=0 ground
    expect(dims.height + 51 + rideHeightMm).toBe(1321); // Exact 1,321 mm FISA B-280 roof height
    expect(maxY + rideHeightMm).toBeLessThanOrEqual(1355); // Subtle roof NACA scoop only (no tall bi-plane wing)

    const clearance = calculateVehicleClearance('rs200-groupb', dims, result.members, 1.0, 'mm');
    expect(clearance.overallStatus).toBe('clear');

    const profile = CAR_PROFILE_PRESETS.find((p) => p.id === 'rs200-mid-engine');
    expect(profile).toBeDefined();
    expect(profile!.profile.wheelbaseMm).toBe(2530);
    expect(profile!.profile.frontTrackMm).toBe(1502);
    expect(profile!.profile.rearTrackMm).toBe(1497);
    expect(profile!.profile.staticFrontPct).toBe(42);

    const ergo = createDefaultCockpitErgoInput('rs200-spaceframe', dims, 'mm');
    expect(ergo.driverSide).toBe('rhd');
    expect(ergo.seatHPointHeightMm).toBe(112);
  });

  it('builds a solid PBR RS200 Evolution 3D model matching exact FISA B-280 bounds', () => {
    const dims = createDefaultRs200Dimensions('mm');
    const solid = buildRs200SolidModel(dims, 1.0, {
      livery: 'rally-livery',
      showWheels: true,
      showContactShadow: false,
    });

    expect(solid.geometries.length).toBeGreaterThan(20);
    expect(solid.materials.length).toBeGreaterThan(10);

    solid.group.updateMatrixWorld(true);
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    let meshCount = 0;

    solid.group.traverse((obj) => {
      if (obj.userData.isGroundShadow) return;
      const mesh = obj as { isMesh?: boolean; geometry?: { getAttribute: (n: string) => { count: number; getX: (i: number) => number; getY: (i: number) => number; getZ: (i: number) => number } }; matrixWorld: import('three').Matrix4 };
      if (!mesh.isMesh || !mesh.geometry) return;
      const pos = mesh.geometry.getAttribute('position');
      if (!pos) return;
      meshCount++;
      const m = mesh.matrixWorld.elements;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const wx = m[0] * x + m[4] * y + m[8] * z + m[12];
        const wy = m[1] * x + m[5] * y + m[9] * z + m[13];
        const wz = m[2] * x + m[6] * y + m[10] * z + m[14];
        if (wx < minX) minX = wx;
        if (wx > maxX) maxX = wx;
        if (wy < minY) minY = wy;
        if (wy > maxY) maxY = wy;
        if (wz < minZ) minZ = wz;
        if (wz > maxZ) maxZ = wz;
      }
    });

    expect(meshCount).toBeGreaterThan(30);
    const rideHeightMm = 120;
    expect(maxX - minX).toBeGreaterThanOrEqual(3995);
    expect(maxX - minX).toBeLessThanOrEqual(4015); // 3,998 mm nose-to-spoiler (+ bumper grille flush)
    expect(maxZ - minZ).toBeGreaterThanOrEqual(1750);
    expect(maxZ - minZ).toBeLessThanOrEqual(1790); // 1,763 mm arch lips (+ thin decal offset)
    expect(minY + rideHeightMm).toBeCloseTo(0, 1); // 17" Speedline tires flush on y=0 ground
    expect(maxY + rideHeightMm).toBeLessThanOrEqual(1360); // Roof 1,321 + twin-ear bridge 1,354 mm

    // Exact coplanarity & outward tumblehome check on BOTH left and right side windows & B-pillars
    for (const side of ['left', 'right'] as const) {
      const sign: 1 | -1 = side === 'left' ? 1 : -1;
      const glass = solid.group.getObjectByName(`rs200-side-glass-${side}`) as THREE.Mesh | undefined;
      const bPillar = solid.group.getObjectByName(`rs200-b-pillar-${side}`) as THREE.Mesh | undefined;
      expect(glass).toBeDefined();
      expect(bPillar).toBeDefined();

      const gPos = glass!.geometry.getAttribute('position');
      const v0 = new THREE.Vector3().fromBufferAttribute(gPos, 0);
      const v1 = new THREE.Vector3().fromBufferAttribute(gPos, 1);
      const v2 = new THREE.Vector3().fromBufferAttribute(gPos, 2);
      const v3 = new THREE.Vector3().fromBufferAttribute(gPos, 3);
      const gNormal = new THREE.Vector3().fromArray(glass!.userData.planeNormal as number[]).normalize();

      // Outward normal: left side faces -Z, right side faces +Z
      expect(sign === 1 ? gNormal.z : -gNormal.z).toBeLessThan(-0.7);
      // All 4 glass corners strictly coplanar (< 0.01 mm)
      expect(Math.abs(new THREE.Vector3().subVectors(v1, v0).dot(gNormal))).toBeLessThan(0.01);
      expect(Math.abs(new THREE.Vector3().subVectors(v2, v0).dot(gNormal))).toBeLessThan(0.01);
      expect(Math.abs(new THREE.Vector3().subVectors(v3, v0).dot(gNormal))).toBeLessThan(0.01);

      // B-pillar local +Y must align exactly with glass rear edge (v1 -> v2), +Z with gNormal
      const bEdgeDir = new THREE.Vector3().subVectors(v2, v1).normalize();
      const bUp = new THREE.Vector3(0, 1, 0).applyQuaternion(bPillar!.quaternion).normalize();
      const bNormal = new THREE.Vector3(0, 0, 1).applyQuaternion(bPillar!.quaternion).normalize();
      expect(bUp.dot(bEdgeDir)).toBeGreaterThan(0.9999);
      expect(bNormal.dot(gNormal)).toBeGreaterThan(0.9999);

      // Left window leans INWARD (+Z as Y increases); right window leans INWARD (-Z as Y increases)
      expect(sign === 1 ? bUp.z : -bUp.z).toBeGreaterThan(0.4);

      const basis = computeSideQuadPlaneBasis(
        { x: v0.x, y: -v0.z, z: v0.y },
        { x: v1.x, y: -v1.z, z: v1.y },
        { x: v2.x, y: -v2.z, z: v2.y },
        sign
      );
      expect(new THREE.Vector3().crossVectors(basis.right, basis.up).dot(basis.normal)).toBeGreaterThan(0.9999);
    }

    for (const g of solid.geometries) g.dispose();
    for (const m of solid.materials) m.dispose();
    for (const t of solid.textures) t.dispose();
  });

  it('builds dedicated showroom scenes across solid, X-Ray, cage-only, and body-only modes', () => {
    const dims = createDefaultRs200Dimensions('mm');
    const primary = createDefaultFiaPrimarySpec('mm');
    const secondary = createDefaultRs200SquareSpec('mm');
    const built = buildCageGeometryFromTemplate(
      'rs200-spaceframe',
      dims,
      primary,
      secondary,
      'mm',
      135,
      65
    );
    const result = calculateCageAssembly(
      {
        templateId: 'rs200-spaceframe',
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

    const rsShowroom = buildShowroomScene({
      vehicleModel: 'rs200-groupb',
      dims,
      unit: 'mm',
      templateId: 'rs200-spaceframe',
      cageResult: result,
      cageNodes: built.nodes,
      bodyMode: 'xray',
      livery: 'rally-livery',
      cageFinish: 'chromoly',
    });
    expect(rsShowroom.geometries.length).toBeGreaterThan(20);
    expect(rsShowroom.radius).toBeGreaterThan(1000);
    rsShowroom.dispose();

    const escortShowroom = buildShowroomScene({
      vehicleModel: 'escort-mk2',
      dims,
      unit: 'mm',
      templateId: 'escort-gr4',
      cageResult: result,
      cageNodes: built.nodes,
      bodyMode: 'solid',
      livery: 'ford-blue',
      cageFinish: 'amber',
    });
    expect(escortShowroom.geometries.length).toBeGreaterThan(3);
    escortShowroom.dispose();

    const cageOnly = buildShowroomScene({
      vehicleModel: 'rs200-groupb',
      dims,
      unit: 'mm',
      templateId: 'rs200-spaceframe',
      cageResult: result,
      cageNodes: built.nodes,
      bodyMode: 'cage-only',
      livery: 'rally-livery',
      cageFinish: 'cobalt',
    });
    expect(cageOnly.geometries.length).toBe(2); // shared cyl + box (floating node spheres removed)
    expect(cageOnly.root.getObjectByName('solid-showroom-nodes')).toBeUndefined();
    cageOnly.dispose();
  });

  it('seals RS200 bonnet-to-fender seams, curved front/rear fascias, cantrail/A-pillar trim, wheelhouses & continuous underbody tray', () => {
    const dims = createDefaultRs200Dimensions('mm');
    const solid = buildRs200SolidModel(dims, 1.0, {
      livery: 'rally-livery',
      showWheels: false,
      showContactShadow: false,
    });
    solid.group.updateMatrixWorld(true);

    const avgNormalX = (mesh: THREE.Mesh): number => {
      const nAttr = mesh.geometry.getAttribute('normal');
      let sum = 0;
      for (let i = 0; i < nAttr.count; i++) sum += nAttr.getX(i);
      return sum / Math.max(1, nAttr.count);
    };

    const getBox = (name: string): THREE.Box3 => {
      const m = solid.group.getObjectByName(name) as THREE.Mesh | undefined;
      expect(m, `missing RS200 mesh ${name}`).toBeDefined();
      m!.geometry.computeBoundingBox();
      return new THREE.Box3().copy(m!.geometry.boundingBox!).applyMatrix4(m!.matrixWorld);
    };

    const frontL = solid.group.getObjectByName('rs200-front-fascia-left') as THREE.Mesh;
    const rearL = solid.group.getObjectByName('rs200-rear-fascia-left') as THREE.Mesh;
    expect(frontL).toBeDefined();
    expect(rearL).toBeDefined();
    expect(avgNormalX(frontL)).toBeGreaterThan(0.85);
    expect(avgNormalX(rearL)).toBeLessThan(-0.85);

    // Side skin spans exact swept bonnet corner to swept rear-deck corner (0 mm outboard corner gap)
    const sideBox = getBox('rs200-side-skin-left');
    const frontBox = getBox('rs200-front-fascia-left');
    const underbodyBox = getBox('rs200-underbody-tray-left');
    expect(Math.abs(sideBox.max.x - frontBox.min.x)).toBeLessThan(2);
    const rearPos = rearL.geometry.getAttribute('position');
    let rearOuterCornerX = Infinity;
    for (let i = 0; i < rearPos.count; i++) {
      // Left side outer edge is near -Z (~ -789..-823 mm)
      if (rearPos.getZ(i) < -785) {
        rearOuterCornerX = Math.min(rearOuterCornerX, rearPos.getX(i));
      }
    }
    expect(Math.abs(sideBox.min.x - rearOuterCornerX)).toBeLessThan(2);
    expect(underbodyBox.max.x - underbodyBox.min.x).toBeGreaterThan(3900);

    for (const part of [
      'rs200-sail-panel-left',
      'rs200-sail-panel-right',
      'rs200-roof-cantrail-left',
      'rs200-roof-cantrail-right',
      'rs200-a-pillar-seal-left',
      'rs200-a-pillar-seal-right',
      'rs200-wheelhouse-front-left',
      'rs200-wheelhouse-rear-left',
    ]) {
      expect(solid.group.getObjectByName(part), `missing RS200 ${part}`).toBeDefined();
    }

    for (const g of solid.geometries) g.dispose();
    for (const m of solid.materials) m.dispose();
    for (const t of solid.textures) t.dispose();
  });

  it('keeps RS200 livery panels and decals strictly on exterior FrontSide with plain BackSide inner liners and outward normals', () => {
    const avgNormalDot = (mesh: THREE.Mesh, dir: THREE.Vector3): number => {
      const nAttr = mesh.geometry.getAttribute('normal');
      const v = new THREE.Vector3();
      let sum = 0;
      for (let i = 0; i < nAttr.count; i++) {
        v.fromBufferAttribute(nAttr, i).normalize();
        sum += v.dot(dir);
      }
      return sum / Math.max(1, nAttr.count);
    };

    const dims = createDefaultRs200Dimensions('mm');
    const solid = buildRs200SolidModel(dims, 1.0, {
      livery: 'rally-livery',
      showWheels: false,
      showContactShadow: false,
    });

    for (const [outerName, innerName] of [
      ['rs200-side-skin-left', 'rs200-side-skin-inner-left'],
      ['rs200-side-skin-right', 'rs200-side-skin-inner-right'],
      ['rs200-sail-panel-left', 'rs200-sail-panel-inner-left'],
      ['rs200-sail-panel-right', 'rs200-sail-panel-inner-right'],
      ['rs200-spoiler-bridge-left', 'rs200-spoiler-bridge-inner-left'],
      ['rs200-spoiler-bridge-right', 'rs200-spoiler-bridge-inner-right'],
      ['rs200-c-pillar-left', 'rs200-c-pillar-inner-left'],
      ['rs200-c-pillar-right', 'rs200-c-pillar-inner-right'],
    ]) {
      const outer = solid.group.getObjectByName(outerName) as THREE.Mesh | undefined;
      const inner = solid.group.getObjectByName(innerName) as THREE.Mesh | undefined;
      expect(outer, `missing RS200 outer mesh ${outerName}`).toBeDefined();
      expect(inner, `missing RS200 inner liner ${innerName}`).toBeDefined();
      const oMat = outer!.material as THREE.MeshPhysicalMaterial;
      const iMat = inner!.material as THREE.MeshPhysicalMaterial;
      expect(oMat.side, `${outerName} side`).toBe(THREE.FrontSide);
      expect(iMat.side, `${innerName} side`).toBe(THREE.BackSide);
      expect(iMat.map, `${innerName} must have no livery map`).toBeNull();
    }

    // Both C-pillars must face strictly outward on left (-Z) and right (+Z)
    const cLeft = solid.group.getObjectByName('rs200-c-pillar-left') as THREE.Mesh;
    const cRight = solid.group.getObjectByName('rs200-c-pillar-right') as THREE.Mesh;
    expect(avgNormalDot(cLeft, new THREE.Vector3(0, 0, -1))).toBeGreaterThan(0.15);
    expect(avgNormalDot(cRight, new THREE.Vector3(0, 0, 1))).toBeGreaterThan(0.15);

    // Rear buttress solid slabs must have outward-facing winding after Z reflection
    for (const [bName, outSign] of [
      ['rs200-rear-buttress-left', -1],
      ['rs200-rear-buttress-right', 1],
    ] as const) {
      const bMesh = solid.group.getObjectByName(bName) as THREE.Mesh | undefined;
      expect(bMesh, `missing ${bName}`).toBeDefined();
      const bMat = bMesh!.material as THREE.MeshPhysicalMaterial;
      expect(bMat.side).toBe(THREE.FrontSide);
      const pos = bMesh!.geometry.getAttribute('position');
      const norm = bMesh!.geometry.getAttribute('normal');
      bMesh!.geometry.computeBoundingBox();
      const bb = bMesh!.geometry.boundingBox!;
      const outerZ = outSign < 0 ? bb.min.z : bb.max.z;
      let outerSum = 0;
      let outerCount = 0;
      for (let i = 0; i < pos.count; i += 3) {
        if (
          Math.abs(pos.getZ(i) - outerZ) < 1 &&
          Math.abs(pos.getZ(i + 1) - outerZ) < 1 &&
          Math.abs(pos.getZ(i + 2) - outerZ) < 1
        ) {
          outerSum += norm.getZ(i) * outSign;
          outerCount++;
        }
      }
      expect(outerCount).toBeGreaterThan(0);
      expect(outerSum / outerCount).toBeGreaterThan(0.95);
    }

    // Any decal mesh created (when canvas is available) must remain strictly FrontSide
    solid.group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (mat && mat.transparent && mat.alphaTest > 0) {
        expect(mat.side, `${mesh.name} decal side`).toBe(THREE.FrontSide);
      }
    });

    for (const g of solid.geometries) g.dispose();
    for (const m of solid.materials) m.dispose();
    for (const t of solid.textures) t.dispose();
  });
});
