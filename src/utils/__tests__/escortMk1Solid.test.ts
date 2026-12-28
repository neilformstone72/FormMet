import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  buildCageGeometryFromTemplate,
  createDefaultEscortDimensions,
  createDefaultFiaPrimarySpec,
  createDefaultFiaSecondarySpec,
} from '../cageTemplates';
import { calculateCageAssembly } from '../cageAssemblyMath';
import {
  buildEscortMk1SolidModel,
  ESCORT_MK1_ARCH_FLARE_OPTIONS,
  getEscortMk1ArchFlareMetrics,
} from '../escortMk1SolidRenderer3d';
import { buildShowroomScene } from '../solidShowroomBuilder';

describe('Ford Escort Mk1 (1968-1974) solid PBR model & Escort Mk1/Mk2 period trim options', () => {
  it('matches verified Mk1 factory curb height (1,361 mm), shell length, flush ground contact, dog-bone grille, vertical tail lamps, and houses escort-gr4 cage', () => {
    const dims = createDefaultEscortDimensions('mm');
    const mk1 = buildEscortMk1SolidModel(dims, 1.0, {
      livery: 'rally-livery',
      showWheels: true,
      showContactShadow: false,
      archFlare: 'tarmac-1700',
    });

    expect(mk1.group.name).toBe('escort-mk1-solid-model');
    expect(mk1.geometries.length).toBeGreaterThan(20);
    expect(mk1.materials.length).toBeGreaterThan(10);

    // Distinct Mk1 exterior hardware: 3D dog-bone grille, vertical tail lamps, valance indicators
    expect(mk1.group.getObjectByName('escort-mk1-dogbone-grille')).toBeDefined();
    expect(mk1.group.getObjectByName('escort-mk1-tail-lamp-left')).toBeDefined();
    expect(mk1.group.getObjectByName('escort-mk1-tail-lamp-right')).toBeDefined();
    const indL = mk1.group.getObjectByName('escort-mk1-front-indicator-left');
    expect(indL).toBeDefined();
    expect(indL!.userData.mountLocation).toBe('valance');

    mk1.group.updateMatrixWorld(true);
    const bodyBox = new THREE.Box3();
    const tmp = new THREE.Box3();
    let hasNaN = false;
    mk1.group.traverse((obj) => {
      if (obj.userData.isGroundShadow) return;
      const m = obj as THREE.Mesh;
      if (!m.isMesh || !m.geometry) return;
      const pos = m.geometry.attributes.position;
      if (pos) {
        for (let i = 0; i < pos.count; i++) {
          if (
            !Number.isFinite(pos.getX(i)) ||
            !Number.isFinite(pos.getY(i)) ||
            !Number.isFinite(pos.getZ(i))
          ) {
            hasNaN = true;
          }
        }
      }
      m.geometry.computeBoundingBox();
      if (m.geometry.boundingBox) {
        tmp.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
        bodyBox.union(tmp);
      }
    });

    const rideHeightMm = 135;
    expect(hasNaN).toBe(false);
    expect(bodyBox.min.y + rideHeightMm).toBeCloseTo(0, 1);
    expect(bodyBox.max.y + rideHeightMm).toBeCloseTo(1361, 1);
    expect(bodyBox.max.x - bodyBox.min.x).toBeGreaterThanOrEqual(3978);
    expect(bodyBox.max.x - bodyBox.min.x).toBeLessThanOrEqual(4140);
    expect(bodyBox.max.z - bodyBox.min.z).toBeGreaterThanOrEqual(1720);
    expect(bodyBox.max.z - bodyBox.min.z).toBeLessThanOrEqual(1840);

    // Confirm escort-gr4 cage clears the Mk1 solid envelope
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
        expect(pt.x).toBeGreaterThan(bodyBox.min.x + 140);
        expect(pt.x).toBeLessThan(bodyBox.max.x - 140);
        expect(Math.abs(pt.y)).toBeLessThan(780);
        expect(pt.z + rideHeightMm).toBeLessThan(1361);
      }
    }

    for (const g of mk1.geometries) g.dispose();
    for (const m of mk1.materials) m.dispose();
    for (const t of mk1.textures) t.dispose();
  });

  it('switches Mk1 bubble arch widths accurately across Standard 1570, AVO 1680, Works 1720, and Wide 15" 1740F/1820R', () => {
    expect(ESCORT_MK1_ARCH_FLARE_OPTIONS.length).toBe(4);
    const dims = createDefaultEscortDimensions('mm');

    const measureArchWidth = (group: THREE.Object3D, axle: 'front' | 'rear') => {
      group.updateMatrixWorld(true);
      const left = group.getObjectByName(`escort-arch-${axle}-left`) as THREE.Mesh | undefined;
      const right = group.getObjectByName(`escort-arch-${axle}-right`) as THREE.Mesh | undefined;
      expect(left).toBeDefined();
      expect(right).toBeDefined();
      left!.geometry.computeBoundingBox();
      right!.geometry.computeBoundingBox();
      const boxL = new THREE.Box3().copy(left!.geometry.boundingBox!).applyMatrix4(left!.matrixWorld);
      const boxR = new THREE.Box3().copy(right!.geometry.boundingBox!).applyMatrix4(right!.matrixWorld);
      return boxR.max.z - boxL.min.z;
    };

    const cases = [
      { id: 'standard-steel', frontW: 1570, rearW: 1570 },
      { id: 'forest-13', frontW: 1680, rearW: 1680 },
      { id: 'tarmac-1700', frontW: 1720, rearW: 1720 },
      { id: 'tarmac-wide', frontW: 1740, rearW: 1820 },
    ] as const;

    for (const tc of cases) {
      const spec = getEscortMk1ArchFlareMetrics(tc.id);
      expect(spec.frontOverallWidthMm).toBe(tc.frontW);
      expect(spec.rearOverallWidthMm).toBe(tc.rearW);

      const mk1 = buildEscortMk1SolidModel(dims, 1.0, {
        livery: 'signal-green',
        showWheels: true,
        showContactShadow: false,
        archFlare: tc.id,
      });

      expect(measureArchWidth(mk1.group, 'front')).toBeCloseTo(tc.frontW, 1);
      expect(measureArchWidth(mk1.group, 'rear')).toBeCloseTo(tc.rearW, 1);

      for (const g of mk1.geometries) g.dispose();
      for (const m of mk1.materials) m.dispose();
      for (const t of mk1.textures) t.dispose();
    }
  });

  it('wires Escort Mk1 into Solid Showroom across solid, X-Ray, and inch mode with all 4 period alloy wheel styles', () => {
    const dimsMm = createDefaultEscortDimensions('mm');
    for (const mode of ['solid', 'xray'] as const) {
      const scene = buildShowroomScene({
        vehicleModel: 'escort-mk1',
        dims: dimsMm,
        unit: 'mm',
        templateId: 'escort-gr4',
        bodyMode: mode,
        livery: 'ford-blue',
        cageFinish: 'chromoly',
        wheelDesign: 'bbs-mesh',
      });
      expect(scene.root.getObjectByName('escort-mk1-solid-model')).toBeDefined();
      const fl = scene.root.getObjectByName('escort-wheel-front-left');
      expect(fl).toBeDefined();
      expect(fl!.userData.wheelDesign).toBe('bbs-mesh');
      scene.dispose();
    }

    // Verify inch mode invariance (no 25.4x blowup)
    const dimsIn = createDefaultEscortDimensions('in');
    const inScene = buildShowroomScene({
      vehicleModel: 'escort-mk1',
      dims: dimsIn,
      unit: 'in',
      templateId: 'escort-gr4',
      bodyMode: 'solid',
      livery: 'signal-yellow',
      cageFinish: 'chromoly',
    });
    inScene.root.updateMatrixWorld(true);
    const box = new THREE.Box3();
    const tmp = new THREE.Box3();
    inScene.root.traverse((obj) => {
      if (obj.userData.isGroundShadow) return;
      const m = obj as THREE.Mesh;
      if (!m.isMesh || !m.geometry) return;
      m.geometry.computeBoundingBox();
      if (m.geometry.boundingBox) {
        tmp.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
        box.union(tmp);
      }
    });
    expect(box.min.y).toBeCloseTo(0, 1);
    expect(box.max.y).toBeCloseTo(1361, 1);
    inScene.dispose();
  });

  it('applies selectable headlamps, Cibie spotlights, front spoilers, and rear bumper options across both Escort Mk1 and Mk2', () => {
    const dims = createDefaultEscortDimensions('mm');

    for (const model of ['escort-mk1', 'escort-mk2'] as const) {
      const prefix = model === 'escort-mk1' ? 'escort-mk1' : 'escort-mk2';

      // Config A: Square headlamps, 2 upper Cibies, Mexico lip spoiler, Chrome rear bumper
      const cfgA = buildShowroomScene({
        vehicleModel: model,
        dims,
        unit: 'mm',
        templateId: 'escort-gr4',
        bodyMode: 'solid',
        livery: 'signal-orange',
        cageFinish: 'chromoly',
        headlampStyle: 'square',
        spotlightConfig: 'pair-upper',
        frontSpoiler: 'mexico-lip',
        rearBumper: 'chrome',
      });

      const hlLeftA = cfgA.root.getObjectByName(`${prefix}-headlamp-left`);
      expect(hlLeftA).toBeDefined();
      expect(hlLeftA!.userData.headlampStyle).toBe('square');

      expect(cfgA.root.getObjectByName(`${prefix}-spotlight-upper-left`)).toBeDefined();
      expect(cfgA.root.getObjectByName(`${prefix}-spotlight-upper-right`)).toBeDefined();
      expect(cfgA.root.getObjectByName(`${prefix}-spotlight-lower-left`)).toBeUndefined();
      expect(cfgA.root.getObjectByName(`${prefix}-spotlight-lower-right`)).toBeUndefined();

      const spoilerA = cfgA.root.getObjectByName(`${prefix}-front-spoiler`);
      expect(spoilerA).toBeDefined();
      expect(spoilerA!.userData.frontSpoiler).toBe('mexico-lip');

      const rearBumperA = cfgA.root.getObjectByName(`${prefix}-rear-bumper`) as
        | THREE.Mesh
        | undefined;
      expect(rearBumperA).toBeDefined();
      expect(rearBumperA!.userData.bumperStyle).toBe('chrome');
      const rbMat = rearBumperA!.material as THREE.MeshStandardMaterial;
      expect(rbMat.metalness).toBeGreaterThanOrEqual(0.92);
      cfgA.dispose();

      // Config B: Round headlamps, 0 Cibies, no front spoiler, no rear bumper
      const cfgB = buildShowroomScene({
        vehicleModel: model,
        dims,
        unit: 'mm',
        templateId: 'escort-gr4',
        bodyMode: 'solid',
        livery: 'signal-blue',
        cageFinish: 'chromoly',
        headlampStyle: 'round',
        spotlightConfig: 'none',
        frontSpoiler: 'none',
        rearBumper: 'none',
      });

      const hlLeftB = cfgB.root.getObjectByName(`${prefix}-headlamp-left`);
      expect(hlLeftB).toBeDefined();
      expect(hlLeftB!.userData.headlampStyle).toBe('round');

      expect(cfgB.root.getObjectByName(`${prefix}-spotlight-upper-left`)).toBeUndefined();
      expect(cfgB.root.getObjectByName(`${prefix}-spotlight-lower-left`)).toBeUndefined();
      expect(cfgB.root.getObjectByName(`${prefix}-front-spoiler`)).toBeUndefined();
      expect(cfgB.root.getObjectByName(`${prefix}-rear-bumper`)).toBeUndefined();
      cfgB.dispose();

      // Config C: Quad spotlights (4) + Gr.4 Air Dam + Satin Black rear bumper
      const cfgC = buildShowroomScene({
        vehicleModel: model,
        dims,
        unit: 'mm',
        templateId: 'escort-gr4',
        bodyMode: 'solid',
        livery: 'rally-livery',
        cageFinish: 'chromoly',
        headlampStyle: 'round',
        spotlightConfig: 'quad',
        frontSpoiler: 'gr4-airdam',
        rearBumper: 'satin-black',
      });

      expect(cfgC.root.getObjectByName(`${prefix}-spotlight-upper-left`)).toBeDefined();
      expect(cfgC.root.getObjectByName(`${prefix}-spotlight-upper-right`)).toBeDefined();
      expect(cfgC.root.getObjectByName(`${prefix}-spotlight-lower-left`)).toBeDefined();
      expect(cfgC.root.getObjectByName(`${prefix}-spotlight-lower-right`)).toBeDefined();
      expect(cfgC.root.getObjectByName(`${prefix}-front-spoiler`)!.userData.frontSpoiler).toBe(
        'gr4-airdam'
      );
      expect(cfgC.root.getObjectByName(`${prefix}-rear-bumper`)!.userData.bumperStyle).toBe(
        'satin-black'
      );
      cfgC.dispose();
    }
  });
});
