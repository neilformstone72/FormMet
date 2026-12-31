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
import { buildEscortMk2SolidModel } from '../escortMk2SolidRenderer3d';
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

  it('seals bodywork seams, outward front/rear fascia normals, arch end-caps, wheelhouses & underbody trays on Escort Mk1 and Mk2', () => {
    const dims = createDefaultEscortDimensions('mm');

    const avgNormalX = (mesh: THREE.Mesh): number => {
      const nAttr = mesh.geometry.getAttribute('normal');
      expect(nAttr).toBeDefined();
      let sum = 0;
      for (let i = 0; i < nAttr.count; i++) sum += nAttr.getX(i);
      return sum / Math.max(1, nAttr.count);
    };

    const getBox = (root: THREE.Object3D, name: string): THREE.Box3 => {
      const obj = root.getObjectByName(name);
      expect(obj, `missing mesh ${name}`).toBeDefined();
      return new THREE.Box3().setFromObject(obj!);
    };

    // 1. Escort Mk1 watertightness & outward-facing fascia normals (guards against inverted rear transom regression)
    const mk1 = buildEscortMk1SolidModel(dims, 1.0, {
      livery: 'signal-yellow',
      showWheels: false,
      showContactShadow: false,
      archFlare: 'tarmac-1700',
    });
    mk1.group.updateMatrixWorld(true);

    const mk1Front = mk1.group.getObjectByName('escort-mk1-front-fascia') as THREE.Mesh;
    const mk1Rear = mk1.group.getObjectByName('escort-mk1-rear-fascia') as THREE.Mesh;
    expect(mk1Front).toBeDefined();
    expect(mk1Rear).toBeDefined();
    expect(avgNormalX(mk1Front)).toBeGreaterThan(0.85);
    expect(avgNormalX(mk1Rear)).toBeLessThan(-0.85);

    const mk1BonnetBox = getBox(mk1.group, 'escort-mk1-bonnet');
    const mk1FrontBox = getBox(mk1.group, 'escort-mk1-front-fascia');
    const mk1BootBox = getBox(mk1.group, 'escort-mk1-bootlid');
    const mk1RearBox = getBox(mk1.group, 'escort-mk1-rear-fascia');
    const mk1Underbody = getBox(mk1.group, 'escort-mk1-underbody-tray');
    expect(Math.abs(mk1BonnetBox.max.x - mk1FrontBox.max.x)).toBeLessThan(6);
    expect(Math.abs(mk1BootBox.min.x - mk1RearBox.min.x)).toBeLessThan(4);
    // Outer valance corner return span (~3,824 mm with compound inward-curved Mk1 front lower valance)
    expect(mk1Underbody.max.x - mk1Underbody.min.x).toBeGreaterThan(3815);
    const mk1FloorL = getBox(mk1.group, 'escort-mk1-cabin-floor-pan-left');
    const mk1FloorR = getBox(mk1.group, 'escort-mk1-cabin-floor-pan-right');
    expect(mk1FloorL.max.z).toBeLessThanOrEqual(-214);
    expect(mk1FloorR.min.z).toBeGreaterThanOrEqual(214);

    for (const part of [
      'escort-arch-front-endcap-front-left',
      'escort-arch-front-endcap-rear-left',
      'escort-arch-rear-endcap-front-left',
      'escort-arch-rear-endcap-rear-left',
      'escort-mk1-wheelhouse-front-left',
      'escort-mk1-wheelhouse-rear-left',
      'escort-mk1-a-pillar-left',
      'escort-mk1-b-pillar-left',
      'escort-mk1-c-pillar-left',
    ]) {
      expect(mk1.group.getObjectByName(part), `missing Mk1 ${part}`).toBeDefined();
    }
    for (const g of mk1.geometries) g.dispose();
    for (const m of mk1.materials) m.dispose();
    for (const t of mk1.textures) t.dispose();

    // 2. Escort Mk2 watertightness & outward-facing fascia normals
    const mk2 = buildEscortMk2SolidModel(dims, 1.0, {
      livery: 'signal-yellow',
      showWheels: false,
      showContactShadow: false,
      archFlare: 'tarmac-1700',
    });
    mk2.group.updateMatrixWorld(true);

    const mk2Front = mk2.group.getObjectByName('escort-front-fascia-left') as THREE.Mesh;
    const mk2Rear = mk2.group.getObjectByName('escort-rear-fascia-left') as THREE.Mesh;
    expect(mk2Front).toBeDefined();
    expect(mk2Rear).toBeDefined();
    expect(avgNormalX(mk2Front)).toBeGreaterThan(0.85);
    // Unweighted vertex average reflects 2 extra smooth rows on the sloped lower rear valance (-0.831)
    expect(avgNormalX(mk2Rear)).toBeLessThan(-0.8);

    const mk2Underbody = getBox(mk2.group, 'escort-underbody-tray');
    // Outer valance corner return span (~3,637 mm with compound inward-curved Mk2 front lower valance)
    expect(mk2Underbody.max.x - mk2Underbody.min.x).toBeGreaterThan(3625);
    // Confirm underside has open LH/RH sill returns & raised boot floor (no obscuring flat slab across center axle/tunnel)
    expect(mk2.group.getObjectByName('escort-underbody-sill-return-left')).toBeDefined();
    expect(mk2.group.getObjectByName('escort-underbody-sill-return-right')).toBeDefined();
    expect(mk2.group.getObjectByName('escort-raised-boot-floor')).toBeDefined();
    const mk2FloorL = getBox(mk2.group, 'escort-cabin-floor-pan-left');
    const mk2FloorR = getBox(mk2.group, 'escort-cabin-floor-pan-right');
    expect(mk2FloorL.max.z).toBeLessThanOrEqual(-214); // left = -Z -> stays clear of central tunnel
    expect(mk2FloorR.min.z).toBeGreaterThanOrEqual(214); // right = +Z -> stays clear of central tunnel
    // Verify raised boot floor sits above the rear axle centerline (y > 250 mm above sill datum)
    const mk2BootFloor = getBox(mk2.group, 'escort-raised-boot-floor');
    expect(mk2BootFloor.min.y).toBeGreaterThan(250);

    for (const part of [
      'escort-a-pillar-left',
      'escort-b-pillar-left',
      'escort-c-pillar-left',
    ]) {
      expect(mk2.group.getObjectByName(part), `missing Mk2 ${part}`).toBeDefined();
    }
    for (const g of mk2.geometries) g.dispose();
    for (const m of mk2.materials) m.dispose();
    for (const t of mk2.textures) t.dispose();
  });

  it('sculpts integrated wrap-around RS Mexico / Gr.4 front chin spoilers seamlessly into the valance and front wheel arches on Escort Mk1 and Mk2', () => {
    const dims = createDefaultEscortDimensions('mm');

    for (const model of ['escort-mk1', 'escort-mk2'] as const) {
      const frontNoseX = model === 'escort-mk2' ? 1975 : 2125;
      const minWrapSpan = model === 'escort-mk2' ? 225 : 350;
      for (const style of ['gr4-airdam', 'mexico-lip'] as const) {
        const built =
          model === 'escort-mk1'
            ? buildEscortMk1SolidModel(dims, 1.0, {
                livery: 'signal-yellow',
                showWheels: false,
                showContactShadow: false,
                archFlare: 'tarmac-1700',
                frontSpoiler: style,
              })
            : buildEscortMk2SolidModel(dims, 1.0, {
                livery: 'signal-yellow',
                showWheels: false,
                showContactShadow: false,
                archFlare: 'tarmac-1700',
                frontSpoiler: style,
              });

        built.group.updateMatrixWorld(true);
        const shell = built.group.getObjectByName(`${model}-front-spoiler-shell`) as
          | THREE.Mesh
          | undefined;
        const caps = built.group.getObjectByName(`${model}-front-spoiler-endcaps`) as
          | THREE.Mesh
          | undefined;
        expect(shell, `${model} ${style} missing sculpted spoiler shell`).toBeDefined();
        expect(caps, `${model} ${style} missing spoiler rear endcaps`).toBeDefined();

        const pos = shell!.geometry.getAttribute('position');
        const norm = shell!.geometry.getAttribute('normal');
        expect(pos.count).toBeGreaterThan(200); // Smooth multi-station U-wrap loft, not a 24-vert BoxGeometry

        const box = new THREE.Box3().setFromObject(shell!);
        // Wraps smoothly rearward along front wings back to front wheel arch front edge
        expect(box.max.x - box.min.x).toBeGreaterThan(minWrapSpan);
        // Leading chin lip projects smoothly (+24..+44 mm) without blunt protruding box overhang
        expect(box.max.x - frontNoseX).toBeGreaterThanOrEqual(24);
        expect(box.max.x - frontNoseX).toBeLessThanOrEqual(44);
        // Never clips below ground datum
        expect(box.min.y).toBeGreaterThan(0);

        // Verify upper mounting edge near nose centerline sits flush against valance (within +/-8 mm of frontNoseX)
        // and front center vertices have outward (+X) normals
        let upperCenterMaxX = -Infinity;
        let frontCenterNormSumX = 0;
        let frontCenterNormCount = 0;
        for (let i = 0; i < pos.count; i++) {
          const vx = pos.getX(i);
          const vy = pos.getY(i);
          const vz = pos.getZ(i);
          if (Math.abs(vz) < 120) {
            if (vy > box.max.y - 18) {
              upperCenterMaxX = Math.max(upperCenterMaxX, vx);
            }
            if (vy > 35 && vy < box.max.y - 25 && vx > frontNoseX - 5) {
              frontCenterNormSumX += norm.getX(i);
              frontCenterNormCount++;
            }
          }
        }
        expect(upperCenterMaxX).toBeLessThanOrEqual(frontNoseX + 8);
        expect(frontCenterNormCount).toBeGreaterThan(0);
        expect(frontCenterNormSumX / frontCenterNormCount).toBeGreaterThan(0.5);

        // Verify ZERO lower front valance bleed-through through the spoiler shell across the front nose!
        const fasciaName = model === 'escort-mk2' ? 'escort-front-fascia-left' : 'escort-mk1-front-fascia';
        const fasciaMesh = built.group.getObjectByName(fasciaName) as THREE.Mesh;
        const fPos = fasciaMesh.geometry.getAttribute('position');
        const checkMaxZ = style === 'gr4-airdam' ? 185 : 132;
        const bandStep = 15;
        for (let f = 0; f < fPos.count; f++) {
          const fx = fPos.getX(f);
          const fy = fPos.getY(f);
          const fz = fPos.getZ(f);
          if (fy < 48 || fy > checkMaxZ) continue;
          // Find the spoiler shell vertex closest in (y, z) on the outer forward face
          let bestSpX = -Infinity;
          let foundNear = false;
          for (let s = 0; s < pos.count; s++) {
            const sy = pos.getY(s);
            const sz = pos.getZ(s);
            const sx = pos.getX(s);
            if (Math.abs(sy - fy) <= bandStep && Math.abs(sz - fz) <= 45) {
              if (sx > bestSpX) bestSpX = sx;
              foundNear = true;
            }
          }
          expect(foundNear, `${model} ${style} spoiler coverage near (${fy.toFixed(0)}, ${fz.toFixed(0)})`).toBe(true);
          expect(
            bestSpX,
            `${model} ${style} valance bleed-through at y=${fy.toFixed(1)}, z=${fz.toFixed(1)} (valance=${fx.toFixed(1)}, spoiler=${bestSpX.toFixed(1)})`
          ).toBeGreaterThan(fx + 2);
        }

        for (const g of built.geometries) g.dispose();
        for (const m of built.materials) m.dispose();
        for (const t of built.textures) t.dispose();
      }
    }
  });
});
