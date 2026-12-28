import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  calculateWheelArticulationAndClearance,
  computeAckermannAnglesDeg,
  createDefaultWheelArticulationState,
} from '../wheelClearanceMath';
import { createDefaultSuspensionInput } from '../suspensionMath';
import { createDefaultEscortDimensions } from '../cageTemplates';
import { buildShowroomScene } from '../solidShowroomBuilder';
import { CAR_PROFILE_PRESETS } from '../carProfileStorage';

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
});
