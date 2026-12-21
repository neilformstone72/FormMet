import { describe, expect, it } from 'vitest';
import {
  calculateBoltGripEngagement,
  computeNominalThreadLengthMm,
  createDefaultBoltGripInput,
  BOLT_GRIP_SIZES,
} from '../boltGripEngagementMath';
import {
  buildCheckGaugeDxf,
  buildCheckGaugePrintHtml,
  calculateShopCheckGauge,
  createDefaultCheckGaugeInput,
} from '../shopCheckGaugesMath';
import {
  calculateBrakeFingerSolver,
  createDefaultBrakeFingerInput,
  solveBestFingerStack,
} from '../brakeFingerSolverMath';
import {
  calculateWeldStrength,
  createDefaultWeldStrengthInput,
} from '../weldStrengthMath';
import {
  calculateChainDrive,
  calculateDividingHead,
  createDefaultChainDriveInput,
  createDefaultDividingHeadInput,
  gcd,
  solveChainCenterDistFromPitches,
} from '../chainIndexingMath';
import {
  calculateFlameStraightening,
  createDefaultFlameStraighteningInput,
  evaluateHeatTreatTemper,
} from '../heatTreatFlameMath';

describe('Priority 4: Bolt Grip, Shear-Plane & Thread Engagement Solver', () => {
  it('computes exact ISO 4014 partial-thread length b = 2d + 6 mm for L <= 125 mm', () => {
    const m10 = BOLT_GRIP_SIZES.find((s) => s.id === 'M10x1.5')!;
    expect(computeNominalThreadLengthMm('iso-4014', m10, 60, false)).toBe(26);
    expect(computeNominalThreadLengthMm('iso-4014', m10, 140, false)).toBe(32); // 2*10 + 12
    expect(computeNominalThreadLengthMm('iso-4014', m10, 220, false)).toBe(45); // 2*10 + 25
    expect(computeNominalThreadLengthMm('iso-4014', m10, 60, true)).toBe(60);
  });

  it('detects threads-in-shear and quantifies exact As/Ad shear penalty', () => {
    const base = createDefaultBoltGripInput();
    // M10x1.5 L=55 -> b=26, shank=29 mm, 2P runout=3 -> usable shank=26 mm.
    // 2 washers => 1 under head (2.0 mm) => plane at 28 mm + 2 = 30 mm > 29 mm shank => threads in shear
    const resFail = calculateBoltGripEngagement({
      ...base,
      boltLengthMm: 55,
      shearPlaneDepthMm: 28,
      washerCount: 2,
    });
    expect(resFail.shearPlaneStatus).toBe('threads-in-shear');
    expect(resFail.shearPenaltyPct).toBeCloseTo((1 - 58 / 78.54) * 100, 1);

    // Move shear plane into pure unthreaded shank (e.g., 20 mm depth + 2 mm underhead = 22 mm <= 26 usable)
    const resOk = calculateBoltGripEngagement({
      ...base,
      boltLengthMm: 60, // b=26, shank=34, usable=31
      clampedStackMm: 36,
      shearPlaneDepthMm: 20,
      washerCount: 2,
    });
    expect(resOk.shearPlaneStatus).toBe('unthreaded-shank');
  });

  it('identifies nut bottoming on shank and blind-hole aluminium thread stripping', () => {
    const resBottom = calculateBoltGripEngagement({
      ...createDefaultBoltGripInput(),
      boltLengthMm: 80, // shank = 54 mm
      clampedStackMm: 30,
      washerCount: 2, // grip+washers = 34 < 54
    });
    expect(resBottom.protrusionStatus).toBe('nut-bottoms-on-shank');
    expect(resBottom.overallStatus).toBe('fail');

    const resBlind = calculateBoltGripEngagement({
      ...createDefaultBoltGripInput(),
      nutStyle: 'tapped-blind',
      parentMaterial: 'aluminium-6061',
      clampedStackMm: 10,
      washerCount: 1,
      boltLengthMm: 22, // engages 10 mm (< 2.0D = 20 mm min)
      blindHoleMaxDepthMm: 25,
    });
    expect(resBlind.governsFailure).toBe('parent-thread-strip');
    expect(resBlind.overallStatus).toBe('fail');
  });
});

describe('Priority 5: 1:1 Shop Check Gauges (Fillet, Tube OD, Sheet Comb)', () => {
  it('generates exact kerf-compensated jaw dimensions, SVG, 1:1 Print HTML and valid DXF', () => {
    const res = calculateShopCheckGauge({
      ...createDefaultCheckGaugeInput(),
      presetId: 'tube-chassis-mixed',
      gaugeType: 'tube-comb',
      clearanceMm: 0.05,
      kerfCompMm: 0.2,
    });
    // 25.4 + 0.05 - 0.20 = 25.25 mm
    const tube1in = res.slots.find((s) => s.nominalMm === 25.4)!;
    expect(tube1in.cutDimMm).toBeCloseTo(25.25, 3);

    const html = buildCheckGaugePrintHtml(res);
    expect(html).toContain('50mm');
    expect(html).toContain('50.00 mm');

    const dxf = buildCheckGaugeDxf(res);
    expect(dxf).toContain('SECTION');
    expect(dxf).toContain('OUTLINE');
    expect(dxf).toContain('EOF');
  });
});

describe('Priority 1: Box & Pan Brake Finger-Combination DP Solver', () => {
  it('solves minimum-finger exact sum within box side clearance and detects lip/depth collisions', () => {
    // [25, 30, 40, 50, 75, 100, 125, 165] has no subset summing to 210..214 (next valid above is 215 > maxAllowed 214),
    // so optimal non-overshooting stack is 205 mm using minimum 2 fingers [40, 165].
    const stack = solveBestFingerStack([25, 30, 40, 50, 75, 100, 125, 165], 210, 214);
    expect(stack.totalMm).toBe(205);
    expect(stack.chosen).toEqual([40, 165]);
    const exact175 = solveBestFingerStack([25, 30, 40, 50, 75, 100, 125, 165], 175, 179);
    expect(exact175.totalMm).toBe(175);
    expect(exact175.chosen.length).toBe(2);
    expect(exact175.chosen.reduce((a, b) => a + b, 0)).toBe(175);

    const resClear = calculateBrakeFingerSolver({
      ...createDefaultBrakeFingerInput(),
      boxInsideWidthMm: 179,
      boxDepthMm: 30,
      returnLipMm: 10,
      sideClearanceEachMm: 2,
    });
    expect(resClear.totalStackWidthMm).toBe(175);
    expect(resClear.depthCollision).toBe(false);
    expect(resClear.status).toBe('clear');

    const resCrash = calculateBrakeFingerSolver({
      ...createDefaultBrakeFingerInput(),
      boxDepthMm: 95,
      returnLipMm: 45,
    });
    expect(resCrash.depthCollision).toBe(true);
    expect(resCrash.returnLipCollision).toBe(true);
    expect(resCrash.status).toBe('collision');
  });
});

describe('Priority 2: Fillet Weld Throat Strength & Distortion Pre-Set', () => {
  it('computes exact a = s/sqrt(2), EN 1993-1-8 equivalent stress, and AWS 0.30*F_EXX limit', () => {
    const res = calculateWeldStrength({
      ...createDefaultWeldStrengthInput(),
      jointConfig: 'double-fillet-shear',
      fillerId: 'er70s-6',
      legSizeMm: 6,
      weldLengthMm: 60,
      deductEndCraters: false,
      appliedLoadKn: 50,
      momentArmMm: 0,
    });
    const expectedThroat = 6 / Math.SQRT2;
    expect(res.throatMm).toBeCloseTo(expectedThroat, 2);
    expect(res.totalThroatAreaMm2).toBeCloseTo(2 * expectedThroat * 60, 0);
    // Direct shear tau = 50000 / A_w; EN f_eq = sqrt(3) * tau; design limit = 430 / (0.85 * 1.25) = 404.7 MPa
    expect(res.ec3DesignLimitMpa).toBeCloseTo(430 / (0.85 * 1.25), 1);
    expect(res.awsNominalAllowableMpa).toBeCloseTo(0.3 * 480, 1);
    expect(res.preSetShimHeightMm).toBeGreaterThan(0);
  });
});

describe('Priority 6: Dividing Head Indexing & ANSI Roller-Chain Center Solver', () => {
  it('computes exact GCD indexing on Brown & Sharpe 40:1 plates and catches 127-tooth differential needs', () => {
    expect(gcd(40, 24)).toBe(8);
    // N = 16 on 40:1 -> 40/16 = 2 + 8/16 = 2 + 1/2 -> exact on 16, 18, 20 circles (half circle)
    const r16 = calculateDividingHead({
      ...createDefaultDividingHeadInput(),
      headRatio: 40,
      divisionsN: 16,
      workpiecePcdMm: 100,
    });
    expect(r16.requiresDifferential).toBe(false);
    expect(r16.exactMatches.some((m) => m.holeCircle === 20 && m.wholeTurns === 2 && m.sectorHoles === 10)).toBe(true);
    expect(r16.chordStepMm).toBeCloseTo(100 * Math.sin(Math.PI / 16), 3);

    // N = 67 prime cannot divide evenly into any B&S plate at 40:1
    const r67 = calculateDividingHead({
      ...createDefaultDividingHeadInput(),
      headRatio: 40,
      divisionsN: 67,
    });
    expect(r67.requiresDifferential).toBe(true);
    expect(r67.bestNearestApprox).not.toBeNull();
  });

  it('solves exact ANSI B29.1 quadratic center distance matching inverse pitch count formula', () => {
    const ch = calculateChainDrive({
      ...createDefaultChainDriveInput(),
      chainId: 'ansi-420', // P = 12.7 mm
      driverTeethN1: 14,
      drivenTeethN2: 42,
      desiredCenterDistMm: 280,
      allowHalfLink: false,
    });
    const cand = ch.recommendedCandidate;
    expect(cand.isEven).toBe(true);
    // Verify plugging exactCenterDistMm back into ANSI length equation yields cand.pitchesLp!
    const cp = cand.exactCenterDistMm / 12.7;
    const checkLp = 2 * cp + (14 + 42) / 2 + Math.pow(42 - 14, 2) / (4 * Math.PI * Math.PI * cp);
    expect(checkLp).toBeCloseTo(cand.pitchesLp, 1);

    const directC = solveChainCenterDistFromPitches(12.7, 14, 42, 74)!;
    const cp2 = directC / 12.7;
    const checkLp2 = 2 * cp2 + 28 + Math.pow(28, 2) / (4 * Math.PI * Math.PI * cp2);
    expect(checkLp2).toBeCloseTo(74, 8);
  });
});

describe('Priority 3: Heat-Treatment Temper & Flame-Straightening Wedge', () => {
  it('interpolates O1 oxide temper curve and warns on 6061 solidus margin', () => {
    const o1 = evaluateHeatTreatTemper('o1-tool', 225);
    expect(o1.estimatedHrc).toBeGreaterThan(58);
    expect(o1.nearestOxideColour?.colourName).toContain('Straw');

    const alu = evaluateHeatTreatTemper('alu-6061-5052', 400);
    expect(alu.safetyMarginToSolidusC).toBe(182); // 582 - 400
    expect(alu.nearestOxideColour).toBeNull();
  });

  it('computes exact triangle kink angle and splits wide heat wedges automatically', () => {
    const res = calculateFlameStraightening({
      ...createDefaultFlameStraighteningInput(),
      geometry: 'three-point-bow',
      spanOrArmMm: 1000,
      bowOffsetMm: 20, // 2*atan(40/1000) = 4.58 deg -> 0.08 rad
      sectionDepthMm: 120,
      wedgeDepthRatioPct: 75, // 90 mm deep wedge -> base upset = 7.2 mm -> > 1000 mm? ~1000/140 -> ~1000 ummm
      peakHeatTempC: 625,
      maxSingleWedgeBaseMm: 25,
    });
    expect(res.wedgeDepthMm).toBe(90);
    expect(res.coldHingeSpineMm).toBe(30);
    expect(res.kinkAngleRad).toBeCloseTo(2 * Math.atan(40 / 1000), 4);
    expect(res.recommendedWedgeCount).toBeGreaterThan(1);
    expect(res.singleWedgeBaseWidthMm).toBeLessThanOrEqual(25);
  });
});
