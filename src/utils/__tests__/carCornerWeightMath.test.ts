import { describe, expect, it } from 'vitest';
import {
  analyzeCarCornerWeights,
  resolveCarCornerWeights,
} from '../carCornerWeightMath';
import {
  applyCarProfileToEngineeringRefs,
  createDefaultCarProfile,
} from '../carProfileStorage';
import { createDefaultEngineeringRefState } from '../engineeringRefMath';
import { createDefaultRaceRallyRefState } from '../raceRallyRefMath';
import { createDefaultExtendedRaceRallyState } from '../raceRallyExtendedMath';
import { createDefaultExtended2State } from '../raceRallyExtendedMath2';

describe('Car Profile corner weight & side-to-side weight distribution math', () => {
  it('derives exact 50/50 side-to-side corner weights from mass and front weight % when theoretical', () => {
    const res = analyzeCarCornerWeights({
      vehicleMassKg: 940,
      staticFrontPct: 53,
      wheelbaseMm: 2408,
      frontTrackMm: 1400,
      rearTrackMm: 1390,
      cornerWeightMode: 'theoretical',
    });

    expect(res.isMeasured).toBe(false);
    expect(res.totalMassKg).toBeCloseTo(940, 2);
    expect(res.frontAxleKg).toBeCloseTo(498.2, 2);
    expect(res.rearAxleKg).toBeCloseTo(441.8, 2);
    expect(res.flKg).toBeCloseTo(249.1, 2);
    expect(res.frKg).toBeCloseTo(249.1, 2);
    expect(res.rlKg).toBeCloseTo(220.9, 2);
    expect(res.rrKg).toBeCloseTo(220.9, 2);
    expect(res.leftPct).toBeCloseTo(50, 2);
    expect(res.rightPct).toBeCloseTo(50, 2);
    expect(res.heavierSide).toBe('balanced');
    expect(res.crossWeightFlRrPct).toBeCloseTo(50, 2);
    expect(res.wedgeKg).toBeCloseTo(0, 2);
    expect(res.cgLateralOffsetMm).toBeCloseTo(0, 2);
    expect(res.cgFromFrontAxleMm).toBeCloseTo(2408 * 0.47, 1);
  });

  it('computes exact unequal-track 2D CG, side deltas, ballast shift, and unique zero-wedge perch targets for measured scales', () => {
    // W_T = 1000 kg, W_F = 540, W_R = 460, W_L = 520, W_Right = 480
    // FL=290, FR=250, RL=230, RR=230 => FL+RR=520 (52.0% cross), wedge=+20 kg vs 50.0%
    const res = analyzeCarCornerWeights({
      vehicleMassKg: 940,
      staticFrontPct: 53,
      wheelbaseMm: 2400,
      frontTrackMm: 1400, // half = 700
      rearTrackMm: 1300, // half = 650
      cornerWeightMode: 'measured',
      cornerFlKg: 290,
      cornerFrKg: 250,
      cornerRlKg: 230,
      cornerRrKg: 230,
      targetCrossWeightPct: 50.0,
    });

    expect(res.isMeasured).toBe(true);
    expect(res.totalMassKg).toBe(1000);
    expect(res.frontAxleKg).toBe(540);
    expect(res.rearAxleKg).toBe(460);
    expect(res.leftSideKg).toBe(520);
    expect(res.rightSideKg).toBe(480);
    expect(res.sideDeltaKg).toBe(40);
    expect(res.sideDeltaPct).toBe(4);
    expect(res.heavierSide).toBe('left');
    expect(res.lateralBallastToCenterKg).toBe(20);
    expect(res.frontSideDeltaKg).toBe(40);
    expect(res.rearSideDeltaKg).toBe(0);
    expect(res.diagFlRrKg).toBe(520);
    expect(res.diagFrRlKg).toBe(480);
    expect(res.crossWeightFlRrPct).toBeCloseTo(52.0, 2);
    expect(res.wedgeKg).toBeCloseTo(20.0, 2);
    expect(res.balanceQuality).toBe('needs-adjust');

    // Exact longitudinal CG: 2400 * (460 / 1000) = 1104 mm from front axle
    expect(res.cgFromFrontAxleMm).toBeCloseTo(1104, 1);
    expect(res.cgFromRearAxleMm).toBeCloseTo(1296, 1);

    // Exact unequal-track lateral CG: (700*(290-250) + 650*(230-230)) / 1000 = 28.0 mm Left
    expect(res.cgLateralOffsetMm).toBeCloseTo(28.0, 2);

    // Exact unique zero-wedge target for 50% cross: FL=280, FR=260, RL=240, RR=220
    expect(res.targetZeroWedge.feasible).toBe(true);
    expect(res.targetZeroWedge.flKg).toBe(280);
    expect(res.targetZeroWedge.frKg).toBe(260);
    expect(res.targetZeroWedge.rlKg).toBe(240);
    expect(res.targetZeroWedge.rrKg).toBe(220);
    expect(res.targetZeroWedge.deltaFlKg).toBe(-10);
    expect(res.targetZeroWedge.deltaFrKg).toBe(10);
    expect(res.targetZeroWedge.deltaRlKg).toBe(10);
    expect(res.targetZeroWedge.deltaRrKg).toBe(-10);

    // Verify all 5 equilibrium sums hold on the target
    const t = res.targetZeroWedge;
    expect(t.flKg + t.frKg).toBe(540);
    expect(t.rlKg + t.rrKg).toBe(460);
    expect(t.flKg + t.rlKg).toBe(520);
    expect(t.frKg + t.rrKg).toBe(480);
    expect(t.flKg + t.rrKg).toBe(500);
  });

  it('supports asymmetric target cross-weight % exactly', () => {
    const res = analyzeCarCornerWeights({
      vehicleMassKg: 1000,
      staticFrontPct: 54,
      wheelbaseMm: 2400,
      frontTrackMm: 1400,
      rearTrackMm: 1400,
      cornerWeightMode: 'measured',
      cornerFlKg: 280,
      cornerFrKg: 260,
      cornerRlKg: 240,
      cornerRrKg: 220,
      targetCrossWeightPct: 52.0,
    });

    expect(res.targetZeroWedge.feasible).toBe(true);
    expect(res.targetZeroWedge.flKg).toBe(290);
    expect(res.targetZeroWedge.frKg).toBe(250);
    expect(res.targetZeroWedge.rlKg).toBe(230);
    expect(res.targetZeroWedge.rrKg).toBe(230);
    expect(res.targetZeroWedge.flKg + res.targetZeroWedge.rrKg).toBe(520);
  });

  it('preserves measured corner weights when syncing CarProfile to Ride/ARB and CG calculators', () => {
    const car = createDefaultCarProfile();
    car.cornerWeightMode = 'measured';
    car.cornerFlKg = 262;
    car.cornerFrKg = 240;
    car.cornerRlKg = 228;
    car.cornerRrKg = 214;

    const resolved = resolveCarCornerWeights(car);
    expect(resolved.isMeasured).toBe(true);

    const next = applyCarProfileToEngineeringRefs(car, {
      handbook: createDefaultEngineeringRefState(),
      raceRally: createDefaultRaceRallyRefState(),
      extended: createDefaultExtendedRaceRallyState(),
      extended2: createDefaultExtended2State(),
    });

    expect(next.raceRally.rideArb.flWeightKg).toBe(262);
    expect(next.raceRally.rideArb.frWeightKg).toBe(240);
    expect(next.raceRally.rideArb.rlWeightKg).toBe(228);
    expect(next.raceRally.rideArb.rrWeightKg).toBe(214);
    expect(next.raceRally.cg.levelFrontWeightKg).toBe(502);
    expect(next.raceRally.cg.levelRearWeightKg).toBe(442);
  });
});
