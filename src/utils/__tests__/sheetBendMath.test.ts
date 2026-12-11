import { describe, expect, it } from 'vitest';
import {
  calculateSheetBend,
  calibrateKFactorFromCoupon,
  calibrateSpringbackScale,
  estimateAutoKFactor,
} from '../sheetBendMath';
import { SheetBendInput } from '../../types/engineering';

function makeSampleSheetInput(overrides?: Partial<SheetBendInput>): SheetBendInput {
  return {
    materialId: 'mild-steel-a36',
    customUtsMPa: 400,
    customYieldMPa: 250,
    customModulusGPa: 200,
    thickness: 2.0,
    insideRadius: 2.0,
    bendWidth: 100,
    process: 'air',
    kFactorMode: 'auto',
    manualKFactor: 0.42,
    vDieOpening: 16,
    autoVDie: true,
    dimensionRef: 'outside',
    flanges: [
      { id: 'f1', length: 30, bendAngle: 90, direction: 'up' },
      { id: 'f2', length: 50, bendAngle: 90, direction: 'up' },
      { id: 'f3', length: 30, bendAngle: 90, direction: 'up' },
    ],
    ...overrides,
  };
}

describe('sheetBendMath', () => {
  it('computes DIN 6935 auto K-factor monotonically with Ri/T and process', () => {
    const kTight = estimateAutoKFactor(0.5, 2.0, 'air');
    const kOne = estimateAutoKFactor(2.0, 2.0, 'air');
    const kLarge = estimateAutoKFactor(8.0, 2.0, 'air');
    const kBottom = estimateAutoKFactor(2.0, 2.0, 'bottom');
    const kCoin = estimateAutoKFactor(2.0, 2.0, 'coin');

    expect(kTight).toBeLessThan(kOne);
    expect(kOne).toBeCloseTo(0.38, 3);
    expect(kLarge).toBeGreaterThan(0.46);
    expect(kBottom).toBeGreaterThan(kOne);
    expect(kCoin).toBeGreaterThan(kBottom);
  });

  it('satisfies outside-dimension flat blank length = sum(flanges) - sum(BD)', () => {
    const input = makeSampleSheetInput({ kFactorMode: 'manual', manualKFactor: 0.4 });
    const res = calculateSheetBend(input, 'mm');

    expect(res.bends).toHaveLength(2);
    const sumFlanges = input.flanges.reduce((s, f) => s + f.length, 0);
    const sumBD = res.bends.reduce((s, b) => s + b.bendDeduction, 0);

    expect(res.totalFlatLength).toBeCloseTo(sumFlanges - sumBD, 4);
    expect(res.recommendedVDie).toBeCloseTo(16, 4);
    expect(res.totalTonnageKN).toBeGreaterThan(0);
    expect(res.partMassKg).toBeGreaterThan(0);
  });

  it('back-solves exact empirical K-factor from a measured 90 deg test coupon', () => {
    const input = makeSampleSheetInput({
      thickness: 2.0,
      insideRadius: 2.5,
      kFactorMode: 'manual',
      manualKFactor: 0.42,
      flanges: [
        { id: 'f1', length: 40, bendAngle: 90, direction: 'up' },
        { id: 'f2', length: 40, bendAngle: 90, direction: 'up' },
      ],
    });
    const forward = calculateSheetBend(input, 'mm');
    const calibrated = calibrateKFactorFromCoupon(
      forward.totalFlatLength,
      40,
      40,
      90,
      2.5,
      2.0,
      'outside'
    );

    expect(calibrated.inBounds).toBe(true);
    expect(calibrated.calibratedKFactor).toBeCloseTo(0.42, 3);
    expect(calibrated.actualBendAllowance).toBeCloseTo(forward.bends[0].bendAllowance, 3);
    expect(calibrated.actualBendDeduction).toBeCloseTo(forward.bends[0].bendDeduction, 3);
  });

  it('computes empirical springback scale multiplier from overbend coupon', () => {
    const sb = calibrateSpringbackScale(94, 90, 90, 2.0, 1.0);
    expect(sb.measuredSpringbackDeg).toBeCloseTo(4.0, 2);
    expect(sb.nextScale).toBeCloseTo(2.0, 2);
  });
});
