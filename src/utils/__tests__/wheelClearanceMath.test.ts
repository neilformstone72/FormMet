import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  calculateArchFillOffsets,
  calculateWheelArticulationAndClearance,
  computeAckermannAnglesDeg,
  createDefaultWheelArticulationState,
} from '../wheelClearanceMath';
import { createDefaultSuspensionInput } from '../suspensionMath';
import {
  createDefaultEscortDimensions,
  createDefaultRs200Dimensions,
} from '../cageTemplates';
import { buildShowroomScene } from '../solidShowroomBuilder';
import { CAR_PROFILE_PRESETS } from '../carProfileStorage';
import {
  buildRs200SolidModel,
  computeRearTireGeometryMm,
  computeTireGeometryMm,
} from '../rs200SolidRenderer3d';
import { buildEscortMk2SolidModel } from '../escortMk2SolidRenderer3d';
import { buildEscortMk1SolidModel } from '../escortMk1SolidRenderer3d';

describe('Live Suspension-to-3D Wheel Articulation & Clearance Math', () => {
  it('computes exact closed-form Ackermann inside/outside steering angles', () => {
    const straight = computeAckermannAnglesDeg(0, 2400, 1450);
    expect(straight.leftDeg).toBe(0);
    expect(straight.rightDeg).toBe(0);

    // Left turn +25 deg on 2400 mm wheelbase, 1450 mm track
    const L = 2400;
    const halfT = 725;
    const R = L / Math.tan((25 * Math.PI) / 180);
    const expectedInner = (Math.atan(L / (R - halfT)) * 180) / Math.PI;
    const expectedOuter = (Math.atan(L / (R + halfT)) * 180) / Math.PI;

    const leftTurn = computeAckermannAnglesDeg(25, L, halfT * 2);
    expect(leftTurn.leftDeg).toBeCloseTo(expectedInner, 4);
    expect(leftTurn.rightDeg).toBeCloseTo(expectedOuter, 4);
    expect(leftTurn.leftDeg).toBeGreaterThan(leftTurn.rightDeg);

    // Right turn -25 deg mirrors exactly
    const rightTurn = computeAckermannAnglesDeg(-25, L, halfT * 2);
    expect(rightTurn.rightDeg).toBeCloseTo(-expectedInner, 4);
    expect(rightTurn.leftDeg).toBeCloseTo(-expectedOuter, 4);
  });

  it('computes exact Panhard lateral swing vs zero shift for Watts linkage and exact Car Profile track sync', () => {
    const wattsSusp = createDefaultSuspensionInput(); // rearLateralLocate = 'watts-linkage'
    const panhardSusp = {
      ...wattsSusp,
      rearLateralLocate: 'panhard-rod' as const,
      rearPanhardLengthMm: 940,
    };
    const baseInput = {
      vehicleModel: 'escort-mk2' as const,
      archFlare: 'tarmac-1700' as const,
      wheelTire: { rimDiaIn: 15, tireWidthMm: 205, aspectRatioPct: 50, offsetDeltaMm: 0 },
    };

    const wattsRes = calculateWheelArticulationAndClearance({
      ...baseInput,
      suspensionInput: wattsSusp,
      articulation: { ...createDefaultWheelArticulationState(), rearTravelMm: 65 },
    });
    expect(wattsRes.rearPanhardShiftMm).toBe(0);

    const panhardRes = calculateWheelArticulationAndClearance({
      ...baseInput,
      suspensionInput: panhardSusp,
      articulation: { ...createDefaultWheelArticulationState(), rearTravelMm: 65 },
    });
    // Exact arc swing: 940 - sqrt(940^2 - 65^2) = 2.250 mm
    const expectedShift = 940 - Math.sqrt(940 * 940 - 65 * 65);
    expect(panhardRes.rearPanhardShiftMm).toBeCloseTo(expectedShift, 1);

    // Car Profile track sync applies exact frontTrackMm & rearTrackMm
    const presetProfile = {
      ...CAR_PROFILE_PRESETS[0].profile,
      id: 'test-profile',
      updatedAt: '2026-01-01T00:00:00Z',
    };
    const synced = calculateWheelArticulationAndClearance({
      ...baseInput,
      suspensionInput: wattsSusp,
      carProfile: presetProfile,
      articulation: {
        ...createDefaultWheelArticulationState(),
        syncCarProfileTrack: true,
      },
    });
    expect(synced.effectiveFrontTrackMm).toBeCloseTo(presetProfile.frontTrackMm, 1);
    expect(synced.effectiveRearTrackMm).toBeCloseTo(presetProfile.rearTrackMm, 1);
  });

  it('detects arch lip, crown, and strut interference accurately under extreme offset, bump, camber, and lock', () => {
    const susp = createDefaultSuspensionInput();

    // 1. Clean Gr.4 tarmac setup at static ride height -> clear
    const clean = calculateWheelArticulationAndClearance({
      vehicleModel: 'escort-mk2',
      archFlare: 'tarmac-1700',
      wheelTire: { rimDiaIn: 15, tireWidthMm: 205, aspectRatioPct: 50, offsetDeltaMm: 0 },
      suspensionInput: susp,
      articulation: createDefaultWheelArticulationState(),
    });
    expect(clean.overallStatus).toBe('clear');
    expect(clean.frontArchLipMm).toBeGreaterThan(10);
    expect(clean.frontArchCrownMm).toBeGreaterThan(10);
    expect(clean.frontStrutClearanceMm).toBeGreaterThan(10);
    expect(clean.rearInnerTubMm).toBeGreaterThan(10);

    // 2. Oversized +55 mm offset + 65 mm full bump + 30° lock on Standard Steel wings -> arch clash!
    const archClash = calculateWheelArticulationAndClearance({
      vehicleModel: 'escort-mk2',
      archFlare: 'standard-steel',
      wheelTire: { rimDiaIn: 15, tireWidthMm: 245, aspectRatioPct: 45, offsetDeltaMm: 55 },
      suspensionInput: susp,
      articulation: {
        ...createDefaultWheelArticulationState(),
        frontTravelMm: 65,
        rearTravelMm: 65,
        steeringAngleDeg: 30,
      },
    });
    expect(archClash.frontArchLipMm).toBeLessThan(0);
    expect(archClash.frontArchLipStatus).toBe('interference');
    expect(archClash.overallStatus).toBe('interference');

    // 3. Heavy negative offset (-35 mm) + wide tyre + -4° camber -> inner strut/spring clash!
    const strutClash = calculateWheelArticulationAndClearance({
      vehicleModel: 'escort-mk2',
      archFlare: 'standard-steel',
      wheelTire: { rimDiaIn: 15, tireWidthMm: 245, aspectRatioPct: 50, offsetDeltaMm: -35 },
      suspensionInput: susp,
      articulation: {
        ...createDefaultWheelArticulationState(),
        frontTravelMm: 50,
        staticCamberDeg: -4.0,
      },
    });
    expect(strutClash.frontStrutClearanceMm).toBeLessThan(clean.frontStrutClearanceMm);
  });

  it('articulates 3D Showroom wheel meshes in real time with accurate steering yaw, camber tilt direction, and floor clearance', () => {
    const dims = createDefaultEscortDimensions('mm');
    const susp = createDefaultSuspensionInput();
    const wheelTire = { rimDiaIn: 15, tireWidthMm: 205, aspectRatioPct: 50, offsetDeltaMm: 0 };

    for (const model of ['escort-mk2', 'escort-mk1'] as const) {
      const scene = buildShowroomScene({
        vehicleModel: model,
        dims,
        unit: 'mm',
        templateId: 'escort-gr4',
        bodyMode: 'solid',
        livery: 'signal-yellow',
        cageFinish: 'chromoly',
        wheelTire,
      });

      const fl = scene.root.getObjectByName('escort-wheel-front-left')!;
      const fr = scene.root.getObjectByName('escort-wheel-front-right')!;
      const baseFlY = fl.position.y;

      // Apply +40 mm bump, +25° left steer, -3° static camber
      const bumped = calculateWheelArticulationAndClearance({
        vehicleModel: model,
        archFlare: 'tarmac-1700',
        wheelTire,
        suspensionInput: susp,
        articulation: {
          frontTravelMm: 40,
          rearTravelMm: 40,
          steeringAngleDeg: 25,
          staticCamberDeg: -3.0,
          rideHeightDeltaMm: 0,
          syncCarProfileTrack: false,
        },
      });
      scene.applyWheelArticulation(bumped);

      // Vertical bump moves wheel UP (+40 mm in local Y)
      expect(fl.position.y).toBeCloseTo(baseFlY + 40, 2);

      // Positive steering (+25° left turn) -> positive Three.js Y rotation (turns +X front toward -Z left)
      // Left wheel is inner wheel so its angle exceeds right wheel angle
      expect(fl.rotation.y).toBeGreaterThan(fr.rotation.y);
      expect(fl.rotation.y).toBeGreaterThan((25 * Math.PI) / 180);

      // Negative camber tilts top (+Y) inward toward Z=0 on BOTH sides:
      // Left wheel (at -Z) has positive rotation.x; right wheel (at +Z) has negative rotation.x
      expect(fl.rotation.x).toBeGreaterThan(0);
      expect(fr.rotation.x).toBeLessThan(0);
      expect(Math.abs(fl.rotation.x)).toBeCloseTo(Math.abs(fr.rotation.x), 4);

      // Apply full droop (-60 mm): body lifts so lowest tyre stays cleanly on studio floor y ≈ 0 (no underground clipping)
      const drooped = calculateWheelArticulationAndClearance({
        vehicleModel: model,
        archFlare: 'tarmac-1700',
        wheelTire,
        suspensionInput: susp,
        articulation: {
          frontTravelMm: -60,
          rearTravelMm: -60,
          steeringAngleDeg: 0,
          staticCamberDeg: 0,
          rideHeightDeltaMm: 0,
          syncCarProfileTrack: false,
        },
      });
      scene.applyWheelArticulation(drooped);
      scene.root.updateMatrixWorld(true);
      const flBox = new THREE.Box3().setFromObject(fl);
      expect(flBox.min.y).toBeCloseTo(0, 1);

      // Reset articulation restores exact static position & zero rotation
      scene.applyWheelArticulation(null);
      expect(fl.position.y).toBeCloseTo(baseFlY, 3);
      expect(fl.rotation.x).toBe(0);
      expect(fl.rotation.y).toBe(0);

      scene.dispose();
    }
  });

  it('keeps tyres strictly matte black (zero amber/brown emissive tint) on 245F / 285R R15 Wide even under tight/interference clearance', () => {
    const dims = createDefaultEscortDimensions('mm');
    const susp = createDefaultSuspensionInput();
    const wideStaggerSpec = {
      rimDiaIn: 15,
      tireWidthMm: 245,
      aspectRatioPct: 40,
      offsetDeltaMm: 10,
      rearTireWidthMm: 285,
      rearAspectRatioPct: 35,
      rearOffsetDeltaMm: 55,
    };

    for (const model of ['escort-mk1', 'escort-mk2'] as const) {
      const scene = buildShowroomScene({
        vehicleModel: model,
        dims,
        unit: 'mm',
        templateId: 'escort-gr4',
        bodyMode: 'solid',
        livery: 'rally-livery',
        cageFinish: 'chromoly',
        escortArchFlare: 'tarmac-1700',
        wheelTire: wideStaggerSpec,
      });

      const tightSummary = calculateWheelArticulationAndClearance({
        vehicleModel: model,
        archFlare: 'tarmac-1700',
        wheelTire: wideStaggerSpec,
        suspensionInput: susp,
        articulation: {
          frontTravelMm: 45,
          rearTravelMm: 45,
          steeringAngleDeg: 28,
          staticCamberDeg: 0,
          rideHeightDeltaMm: 0,
          syncCarProfileTrack: false,
        },
      });
      // Confirm this combo actually exercises tight/interference status
      expect(tightSummary.overallStatus).not.toBe('clear');

      scene.applyWheelArticulation(tightSummary);

      let checkedTires = 0;
      scene.root.traverse((obj) => {
        if (obj.name !== 'wheel-tire') return;
        const m = obj as THREE.Mesh;
        const mat = m.material as THREE.MeshStandardMaterial;
        expect(mat.emissive.getHex()).toBe(0x000000);
        expect(mat.emissiveIntensity).toBe(0);
        // Dark neutral black rubber (low R/G/B and never warm brown)
        expect(mat.color.r).toBeLessThan(0.15);
        expect(mat.color.g).toBeLessThan(0.15);
        expect(mat.color.b).toBeLessThan(0.18);
        expect(mat.color.r).toBeLessThanOrEqual(mat.color.b + 0.01);
        checkedTires++;
      });
      expect(checkedTires).toBe(4);
      scene.dispose();
    }
  });

  it('supports differing front & rear rim diameters, ultra-wide rear tyres, and exact arch-fill offsets across Escort Mk1, Escort Mk2, and RS200', () => {
    // 1. Escort Mk2 Wide 15" with 225/45R15 front & 355/30R17 rear
    const escortStaggerBase = {
      rimDiaIn: 15,
      tireWidthMm: 225,
      aspectRatioPct: 45,
      offsetDeltaMm: 0,
      rearRimDiaIn: 17,
      rearTireWidthMm: 355,
      rearAspectRatioPct: 30,
      rearOffsetDeltaMm: 0,
    };
    const escortFill = calculateArchFillOffsets('escort-mk2', 'tarmac-wide', escortStaggerBase, 10);
    // Front Wide arch halfW = 867.5, baseHalfTrack = 725, halfWidth = 112.5 -> ideal = 867.5 - 10 - 725 - 112.5 = +20 mm
    expect(escortFill.idealFrontOffsetDeltaMm).toBe(20);
    // Rear Wide arch halfW = 937.5, baseHalfTrack = 725, halfWidth = 177.5 -> ideal = 937.5 - 10 - 725 - 177.5 = +25 mm
    expect(escortFill.idealRearOffsetDeltaMm).toBe(25);

    const escortMatched = {
      ...escortStaggerBase,
      offsetDeltaMm: escortFill.idealFrontOffsetDeltaMm,
      rearOffsetDeltaMm: escortFill.idealRearOffsetDeltaMm,
    };
    const escortMatchedCheck = calculateArchFillOffsets('escort-mk2', 'tarmac-wide', escortMatched, 10);
    expect(escortMatchedCheck.frontOuterTuckMm).toBeCloseTo(10, 1);
    expect(escortMatchedCheck.rearOuterTuckMm).toBeCloseTo(10, 1);

    const fGeo = computeTireGeometryMm(escortMatched);
    const rGeo = computeRearTireGeometryMm(escortMatched);
    expect(fGeo.rimDiaMm).toBeCloseTo(15 * 25.4, 3);
    expect(rGeo.rimDiaMm).toBeCloseTo(17 * 25.4, 3);
    expect(fGeo.label).toBe('225/45R15');
    expect(rGeo.label).toBe('355/30R17');

    // 2. Verify RS200 Evolution renders true staggered front/rear rim diameters & widths flush on y = 0
    const rsStaggerBase = {
      rimDiaIn: 17,
      tireWidthMm: 245,
      aspectRatioPct: 40,
      offsetDeltaMm: 0,
      rearRimDiaIn: 18,
      rearTireWidthMm: 315,
      rearAspectRatioPct: 30,
      rearOffsetDeltaMm: 0,
    };
    const rsFill = calculateArchFillOffsets('rs200-groupb', 'tarmac-1700', rsStaggerBase, 10);
    // RS200 rear arch halfW = 881.5, baseHalfTrack = 748.5, halfWidth = 157.5 -> ideal = 881.5 - 10 - 748.5 - 157.5 = -34.5 -> -34 mm
    expect(rsFill.idealRearOffsetDeltaMm).toBe(-34);

    const rsMatched = {
      ...rsStaggerBase,
      offsetDeltaMm: rsFill.idealFrontOffsetDeltaMm,
      rearOffsetDeltaMm: rsFill.idealRearOffsetDeltaMm,
    };
    const rsDims = createDefaultRs200Dimensions('mm');
    const rsScene = buildShowroomScene({
      vehicleModel: 'rs200-groupb',
      dims: rsDims,
      unit: 'mm',
      templateId: 'rs200-spaceframe',
      bodyMode: 'solid',
      livery: 'rally-livery',
      cageFinish: 'chromoly',
      wheelTire: rsMatched,
    });
    rsScene.root.updateMatrixWorld(true);

    const measureWheel = (name: string) => {
      const grp = rsScene.root.getObjectByName(name)!;
      expect(grp).toBeDefined();
      return new THREE.Box3().setFromObject(grp);
    };
    const fl = measureWheel('rs200-wheel-front-left');
    const rl = measureWheel('rs200-wheel-rear-left');
    // Both front 17" and rear 18" tyres sit strictly flush on studio floor y = 0
    expect(fl.min.y).toBeCloseTo(0, 1);
    expect(rl.min.y).toBeCloseTo(0, 1);
    // Rear tyre is visibly wider than front tyre (315 mm vs 245 mm)
    expect(rl.max.z - rl.min.z).toBeCloseTo(315, 1);
    expect(fl.max.z - fl.min.z).toBeCloseTo(245, 1);
    // Rear outer sidewall sits cleanly tucked ~10 mm inside 881.5 mm RS200 arch
    expect(Math.abs(rl.min.z)).toBeCloseTo(881.5 - 9.5, 1);
    rsScene.dispose();
  });

  it('frames windows with period matte EPDM sealing rubbers and removes obstructing solid cabin cubes on Escort Mk1, Mk2, and RS200', () => {
    const escortDims = createDefaultEscortDimensions('mm');
    const rsDims = createDefaultRs200Dimensions('mm');

    const models = [
      {
        label: 'Escort Mk2',
        built: buildEscortMk2SolidModel(escortDims, 1.0, { showWheels: false, showContactShadow: false }),
        floorName: 'escort-cabin-floor-pan',
        requiredRubbers: [
          'escort-windscreen-rubber-bot-left',
          'escort-windscreen-rubber-top-left',
          'escort-windscreen-rubber-side-left',
          'escort-backlight-rubber-bot-left',
          'escort-backlight-rubber-top-left',
          'escort-side-rubber-top-left',
          'escort-side-rubber-waist-left',
          'escort-side-rubber-vert-left',
        ],
      },
      {
        label: 'Escort Mk1',
        built: buildEscortMk1SolidModel(escortDims, 1.0, { showWheels: false, showContactShadow: false }),
        floorName: 'escort-mk1-cabin-floor-pan',
        requiredRubbers: [
          'escort-mk1-windscreen-rubber-bot',
          'escort-mk1-windscreen-rubber-top',
          'escort-mk1-windscreen-rubber-side-left',
          'escort-mk1-rear-screen-rubber-bot',
          'escort-mk1-rear-screen-rubber-top',
          'escort-mk1-side-rubber-top-front-left',
          'escort-mk1-side-rubber-waist-front-left',
        ],
      },
      {
        label: 'RS200',
        built: buildRs200SolidModel(rsDims, 1.0, { showWheels: false, showContactShadow: false }),
        floorName: 'rs200-cabin-floor-pan',
        requiredRubbers: [
          'rs200-windscreen-rubber-bot-left',
          'rs200-windscreen-rubber-top-left',
          'rs200-rear-glass-rubber-bot-left',
          'rs200-rear-glass-rubber-top-left',
          'rs200-side-rubber-waist-left',
          'rs200-side-rubber-top-left',
          'rs200-side-rubber-front-left',
        ],
      },
    ];

    for (const entry of models) {
      entry.built.group.updateMatrixWorld(true);
      for (const rubberName of entry.requiredRubbers) {
        const mesh = entry.built.group.getObjectByName(rubberName) as THREE.Mesh | undefined;
        expect(mesh, `${entry.label} missing ${rubberName}`).toBeDefined();
        const mat = mesh!.material as THREE.MeshStandardMaterial;
        expect(mat.roughness).toBeGreaterThanOrEqual(0.8);
      }

      // Cabin floor pan sits low below roll-cage mounting plates (max.y < 80 mm), with zero solid cabin cube!
      const floor = entry.built.group.getObjectByName(entry.floorName) as THREE.Mesh | undefined;
      expect(floor, `${entry.label} missing ${entry.floorName}`).toBeDefined();
      const floorBox = new THREE.Box3().setFromObject(floor!);
      expect(floorBox.max.y).toBeLessThan(80);

      for (const g of entry.built.geometries) g.dispose();
      for (const m of entry.built.materials) m.dispose();
      for (const t of entry.built.textures) t.dispose();
    }
  });
});
