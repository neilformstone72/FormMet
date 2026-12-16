import { describe, expect, it } from 'vitest';
import { calculateSheetBend } from '../sheetBendMath';
import {
  analyzePressBrakeSequence,
  getPressBrakeToolingPreset,
} from '../pressBrakeSequence';
import { SheetBendInput } from '../../types/engineering';

function makeSheetInput(overrides?: Partial<SheetBendInput>): SheetBendInput {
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
    manualKFactor: 0.4,
    vDieOpening: 16,
    autoVDie: true,
    dimensionRef: 'outside',
    flanges: [
      { id: 'f1', length: 35, bendAngle: 90, direction: 'up' },
      { id: 'f2', length: 70, bendAngle: 90, direction: 'up' },
      { id: 'f3', length: 35, bendAngle: 90, direction: 'up' },
    ],
    ...overrides,
  };
}

describe('pressBrakeSequence', () => {
  it('passes open U-channel cleanly with straight punch and finds 0-flip sequence', () => {
    const input = makeSheetInput();
    const res = calculateSheetBend(input, 'mm');
    const analysis = analyzePressBrakeSequence(
      input,
      res,
      'mm',
      getPressBrakeToolingPreset('straight-standard')
    );

    expect(analysis.bendCount).toBe(2);
    expect(analysis.optimalSequence).not.toBeNull();
    expect(analysis.optimalSequence!.feasible).toBe(true);
    expect(analysis.optimalSequence!.collisionCount).toBe(0);
    expect(analysis.optimalSequence!.steps).toHaveLength(2);
    expect(analysis.optimalSequence!.minClearanceMm).toBeGreaterThan(2);
  });

  it('detects sequential collision on return-lip C-channel under straight punch and resolves via optimal bend order', () => {
    // 3-bend C-channel with inward return lips: sequential B1->B2->B3 wraps F0/F1 across the straight punch!
    const cChannel = makeSheetInput({
      flanges: [
        { id: 'f1', length: 16, bendAngle: 90, direction: 'up' },
        { id: 'f2', length: 45, bendAngle: 90, direction: 'up' },
        { id: 'f3', length: 45, bendAngle: 90, direction: 'up' },
        { id: 'f4', length: 16, bendAngle: 90, direction: 'up' },
      ],
    });
    const res = calculateSheetBend(cChannel, 'mm');

    const straightAnalysis = analyzePressBrakeSequence(
      cChannel,
      res,
      'mm',
      getPressBrakeToolingPreset('straight-standard')
    );
    const seqCand = straightAnalysis.alternatives.find(
      (a) => a.orderIndices.join(',') === '0,1,2'
    );
    // Naive sequential B1->B2->B3 hits punch on hit #3
    expect(seqCand?.feasible).toBe(false);
    expect(seqCand?.collisionCount).toBeGreaterThan(0);

    // Optimal reordering (bending outer return lips before center bend) resolves the clash even on a straight punch!
    expect(straightAnalysis.optimalSequence?.feasible).toBe(true);
    expect(straightAnalysis.optimalSequence?.collisionCount).toBe(0);

    const gooseneckAnalysis = analyzePressBrakeSequence(
      cChannel,
      res,
      'mm',
      getPressBrakeToolingPreset('gooseneck-deep')
    );
    expect(gooseneckAnalysis.optimalSequence?.feasible).toBe(true);
    expect(gooseneckAnalysis.optimalSequence?.collisionCount).toBe(0);
  });

  it('flags upside-down hand flip between opposing up/down Z-bends', () => {
    const zInput = makeSheetInput({
      flanges: [
        { id: 'f1', length: 40, bendAngle: 90, direction: 'up' },
        { id: 'f2', length: 30, bendAngle: 90, direction: 'down' },
        { id: 'f3', length: 45, bendAngle: 90, direction: 'up' },
      ],
    });
    const res = calculateSheetBend(zInput, 'mm');
    const analysis = analyzePressBrakeSequence(
      zInput,
      res,
      'mm',
      getPressBrakeToolingPreset('gooseneck-deep')
    );

    expect(analysis.optimalSequence).not.toBeNull();
    expect(analysis.optimalSequence!.handFlipCount).toBeGreaterThanOrEqual(1);
    const flipStep = analysis.optimalSequence!.steps.find(
      (s) => s.handAction === 'flip-upside-down' || s.handAction === 'flip-and-spin'
    );
    expect(flipStep).toBeDefined();
  });

  it('flags backgauge reach issue when flange is shorter than V/2 + minFlange overhang', () => {
    const shortFlange = makeSheetInput({
      flanges: [
        { id: 'f1', length: 12, bendAngle: 90, direction: 'up' },
        { id: 'f2', length: 12, bendAngle: 90, direction: 'up' },
      ],
    });
    const res = calculateSheetBend(shortFlange, 'mm');
    const analysis = analyzePressBrakeSequence(
      shortFlange,
      res,
      'mm',
      getPressBrakeToolingPreset('straight-standard')
    );

    expect(analysis.optimalSequence!.backgaugeIssuesCount).toBeGreaterThan(0);
  });

  it('produces consistent clearance metrics across mm and in unit systems', () => {
    const mmIn = makeSheetInput();
    const mmRes = calculateSheetBend(mmIn, 'mm');
    const mmSeq = analyzePressBrakeSequence(mmIn, mmRes, 'mm');

    const inIn = makeSheetInput({
      thickness: 2 / 25.4,
      insideRadius: 2 / 25.4,
      bendWidth: 100 / 25.4,
      vDieOpening: 16 / 25.4,
      flanges: [
        { id: 'f1', length: 35 / 25.4, bendAngle: 90, direction: 'up' },
        { id: 'f2', length: 70 / 25.4, bendAngle: 90, direction: 'up' },
        { id: 'f3', length: 35 / 25.4, bendAngle: 90, direction: 'up' },
      ],
    });
    const inRes = calculateSheetBend(inIn, 'in');
    const inSeq = analyzePressBrakeSequence(inIn, inRes, 'in');

    expect(inSeq.optimalSequence!.feasible).toBe(mmSeq.optimalSequence!.feasible);
    expect(inSeq.optimalSequence!.minClearanceMm).toBeCloseTo(
      mmSeq.optimalSequence!.minClearanceMm,
      1
    );
  });
});
