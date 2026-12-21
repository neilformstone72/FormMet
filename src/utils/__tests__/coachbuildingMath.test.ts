import { describe, expect, it } from 'vitest';
import {
  buildCoachbuildingSheetHtml,
  calculateCompoundCurve,
  calculateEdgeSeam,
  COMPOUND_CURVE_PRESETS,
  createDefaultCompoundCurveInput,
  createDefaultEdgeSeamInput,
  EDGE_SEAM_PRESETS,
} from '../coachbuildingMath';

describe('coachbuildingMath — compound-curve shaping & edge/seam forming', () => {
  it('computes exact chord-sagitta radii, arc lengths, Gaussian curvature & anvil recommendations', () => {
    const base = createDefaultCompoundCurveInput();
    const dome = calculateCompoundCurve({
      ...base,
      panelLengthMm: 400,
      panelWidthMm: 400,
      crownXMm: 50,
      crownYMm: 50,
      thicknessMm: 1.0,
      trimAllowanceMm: 25,
      stationSpacingMm: 100,
    });

    // R = 400^2 / (8*50) + 50/2 = 425.0 mm
    expect(dome.radiusXMm).toBeCloseTo(425.0, 1);
    expect(dome.radiusYMm).toBeCloseTo(425.0, 1);
    // Arc = 2 * 425 * 2 * atan(100/400) = 416.46 -> 416.5 mm
    expect(dome.arcLengthXMm).toBeCloseTo(416.5, 1);
    expect(dome.blankLengthMm).toBeCloseTo(466.5, 1);
    expect(dome.surfaceType).toBe('synclastic-dome');
    expect(dome.gaussianCurvatureK).toBeGreaterThan(0);
    expect(dome.stretchShrinkMap.centerAction).toBe('Stretch');
    expect(dome.stretchShrinkMap.perimeterAction).toBe('Shrink');
    // Shaping anvil <= 0.48 * 425 = 204 mm -> 5" (127 mm); Planishing <= 0.82 * 425 = 348.5 mm -> 12" (304.8 mm)
    expect(dome.shapingAnvil.id).toBe('anvil-5in');
    expect(dome.planishingAnvil.id).toBe('anvil-12in');
    // Station buck peak height at center equals crown height
    const midStation = dome.xStations[Math.floor(dome.xStations.length / 2)];
    expect(midStation.heightMm).toBeCloseTo(50.0, 2);
  });

  it('classifies anticlastic saddles and verifies 2D area quadrature against analytical cylinder area', () => {
    const base = createDefaultCompoundCurveInput();

    const saddle = calculateCompoundCurve({
      ...base,
      panelLengthMm: 400,
      panelWidthMm: 400,
      crownXMm: 50,
      crownYMm: -25,
    });
    expect(saddle.surfaceType).toBe('anticlastic-saddle');
    expect(saddle.gaussianCurvatureK).toBeLessThan(0);
    expect(saddle.stretchShrinkMap.centerAction).toBe('Shrink');
    expect(saddle.stretchShrinkMap.perimeterAction).toBe('Stretch');

    // Single-curvature cylinder (hy = 0): exact area = Sx * W = 416.46 * 400 = 1665.8 cm²
    const cyl = calculateCompoundCurve({
      ...base,
      panelLengthMm: 400,
      panelWidthMm: 400,
      crownXMm: 50,
      crownYMm: 0,
    });
    expect(cyl.surfaceType).toBe('developable-cylinder');
    expect(cyl.shapingAnvil.id).toBe('anvil-flat');
    expect(cyl.trueSurfaceAreaCm2).toBeCloseTo(1665.8, 0);
  });

  it('computes exact closed hem and open hem allowances and flags 6061-T6 cracking risk', () => {
    const base = createDefaultEdgeSeamInput();

    // Closed hem: t = 1.0, Lh = 10 -> BD = 2 - pi*0.5 = 0.43 mm -> Add = 9.57 mm
    const closed = calculateEdgeSeam({
      ...base,
      seamType: 'closed-hem',
      materialId: 'body-steel-cr4',
      thicknessMm: 1.0,
      mainWebMm: 200,
      hemReturnMm: 10,
    });
    expect(closed.bendDeductionMm).toBeCloseTo(0.43, 2);
    expect(closed.edgeAllowanceSideAMm).toBeCloseTo(9.57, 2);
    expect(closed.totalFlatBlankSideAMm).toBeCloseTo(209.57, 2);
    expect(closed.finishedEdgeThicknessMm).toBeCloseTo(2.0, 2);
    expect(closed.bendCrackingRisk).not.toBe('high-risk');

    // Closed hem in 6061-T6 must trigger high-risk crack warning
    const closed6061 = calculateEdgeSeam({
      ...base,
      seamType: 'closed-hem',
      materialId: 'alu-6061-t6',
      thicknessMm: 1.2,
    });
    expect(closed6061.bendCrackingRisk).toBe('high-risk');
    expect(closed6061.warnings.some((w) => w.includes('CRACKING RISK'))).toBe(true);

    // Open hem: 5052-H32 (K = 0.42), t = 1.5, g = 3.0 (Ri = 1.5 >= 1.0t), Lh = 12
    const open = calculateEdgeSeam({
      ...base,
      seamType: 'open-hem',
      materialId: 'alu-5052-h32',
      thicknessMm: 1.5,
      mainWebMm: 200,
      hemReturnMm: 12,
      openHemGapMm: 3.0,
    });
    expect(open.edgeAllowanceSideAMm).toBeCloseTo(12.69, 2);
    expect(open.finishedEdgeThicknessMm).toBeCloseTo(6.0, 2);
    expect(open.bendCrackingRisk).toBe('safe');
  });

  it('computes exact neutral-axis wired edge wrap allowance and SMACNA lock seam allowances', () => {
    const base = createDefaultEdgeSeamInput();

    // Wired edge: Ø4.0 wire, 1.0 mm CR4 (K = 0.40), 315° tucked wrap
    // W_add = (7*pi/4)*(2.0 + 0.4) - (2.0 + 1.0) = 13.1947 - 3.0 = 10.19 mm
    const wired = calculateEdgeSeam({
      ...base,
      seamType: 'wired-edge',
      materialId: 'body-steel-cr4',
      thicknessMm: 1.0,
      wireDiaMm: 4.0,
      wireWrapMode: 'tucked-315',
    });
    expect(wired.edgeAllowanceSideAMm).toBeCloseTo(10.19, 2);
    expect(wired.finishedEdgeThicknessMm).toBeCloseTo(6.0, 2);
    expect(wired.scribeLineOffsetMm).toBeCloseTo(5.0, 2);

    // Grooved flat lock seam: Ws = 10 -> 15.0 each side, 30.0 combined
    const grooved = calculateEdgeSeam({
      ...base,
      seamType: 'grooved-lock',
      seamWidthMm: 10,
      thicknessMm: 0.9,
    });
    expect(grooved.edgeAllowanceSideAMm).toBeCloseTo(15.0, 1);
    expect(grooved.edgeAllowanceSideBMm).toBeCloseTo(15.0, 1);
    expect(grooved.totalCombinedAllowanceMm).toBeCloseTo(30.0, 1);

    // Pittsburgh lock: P = 9.5, lip = 9.5 -> Female = 28.5, Male = 8.0
    const pitt = calculateEdgeSeam({
      ...base,
      seamType: 'pittsburgh-lock',
      pittsburghPocketMm: 9.5,
      pittsburghLipMm: 9.5,
    });
    expect(pitt.edgeAllowanceSideAMm).toBeCloseTo(28.5, 1);
    expect(pitt.edgeAllowanceSideBMm).toBeCloseTo(8.0, 1);

    // Standing seam: H = 20, w = 10 -> Short = 30.0, Long = 40.0
    const standing = calculateEdgeSeam({
      ...base,
      seamType: 'standing-seam',
      standingHeightMm: 20,
      standingLockFoldMm: 10,
    });
    expect(standing.edgeAllowanceSideAMm).toBeCloseTo(30.0, 1);
    expect(standing.edgeAllowanceSideBMm).toBeCloseTo(40.0, 1);

    // Double corner seam: Ws = 8 -> Single = 8.0, Double = 16.0
    const dbl = calculateEdgeSeam({
      ...base,
      seamType: 'double-corner-seam',
      seamWidthMm: 8,
    });
    expect(dbl.edgeAllowanceSideAMm).toBeCloseTo(8.0, 1);
    expect(dbl.edgeAllowanceSideBMm).toBeCloseTo(16.0, 1);
  });

  it('validates all compound-curve & edge-seam presets and generates HTML shop sheets cleanly', () => {
    const cBase = createDefaultCompoundCurveInput();
    const sBase = createDefaultEdgeSeamInput();

    for (const p of COMPOUND_CURVE_PRESETS) {
      const inp = { ...cBase, ...p.patch };
      const res = calculateCompoundCurve(inp, 'mm');
      expect(res.xStations.length).toBeGreaterThanOrEqual(3);
      expect(res.equations.length).toBeGreaterThanOrEqual(4);
      const html = buildCoachbuildingSheetHtml(
        'compound-curve',
        inp,
        res,
        sBase,
        calculateEdgeSeam(sBase, 'mm'),
        'mm'
      );
      expect(html).toContain('Station-Buck Ordinate Tables');
    }

    for (const p of EDGE_SEAM_PRESETS) {
      const inp = { ...sBase, ...p.patch };
      const resMm = calculateEdgeSeam(inp, 'mm');
      const resIn = calculateEdgeSeam(inp, 'in');
      expect(resMm.steps.length).toBeGreaterThanOrEqual(3);
      expect(resMm.equations.length).toBeGreaterThanOrEqual(1);
      expect(resIn.edgeAllowanceSideAMm).toBe(resMm.edgeAllowanceSideAMm);
      const html = buildCoachbuildingSheetHtml(
        'edge-seams',
        cBase,
        calculateCompoundCurve(cBase, 'mm'),
        inp,
        resMm,
        'mm'
      );
      expect(html).toContain('Edge Finishing');
    }
  });
});
