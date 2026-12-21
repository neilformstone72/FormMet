import { describe, expect, it } from 'vitest';
import {
  buildShopGeometryDxf,
  buildShopGeometrySheetHtml,
  calculateCircleCenter,
  calculateDiagonalRule,
  calculateDividerPcd,
  calculateStringEllipse,
  calculateTrilateration,
  calculateTubeReverse,
  createDefaultCircleCenterInput,
  createDefaultDiagonalRuleInput,
  createDefaultDividerPcdInput,
  createDefaultStringEllipseInput,
  createDefaultTrilaterationInput,
  createDefaultTubeReverseInput,
  ShopGeometryMode,
} from '../shopGeometryMath';

describe('Shop Geometry & Layout Toolkit — Analytical Verification', () => {
  it('Tool 1: solves 3-point circumcircle center/radius and rejects collinear points', () => {
    const rightTri = calculateCircleCenter({
      ...createDefaultCircleCenterInput(),
      method: 'three-point',
      x1: 0,
      y1: 0,
      x2: 100,
      y2: 0,
      x3: 0,
      y3: 100,
    });
    expect(rightTri.valid).toBe(true);
    expect(rightTri.centerXMm).toBeCloseTo(50, 2);
    expect(rightTri.centerYMm).toBeCloseTo(50, 2);
    expect(rightTri.radiusMm).toBeCloseTo(70.71, 2);
    expect(rightTri.diameterMm).toBeCloseTo(141.42, 2);

    // Semicircle ordering: P1(100,0) -> P2(0,0) -> P3(0,100) spans 180 deg across diameter P1-P3
    const semi = calculateCircleCenter({
      ...createDefaultCircleCenterInput(),
      method: 'three-point',
      x1: 100,
      y1: 0,
      x2: 0,
      y2: 0,
      x3: 0,
      y3: 100,
    });
    expect(semi.valid).toBe(true);
    expect(semi.includedAngleDeg).toBeCloseTo(180, 1);

    const collinear = calculateCircleCenter({
      ...createDefaultCircleCenterInput(),
      method: 'three-point',
      x1: 0,
      y1: 0,
      x2: 50,
      y2: 50,
      x3: 100,
      y3: 100,
    });
    expect(collinear.valid).toBe(false);
    expect(collinear.errorMsg).toContain('collinear');
  });

  it('Tool 1: solves exact chord-sagitta radius, included angle and arc length', () => {
    const res = calculateCircleCenter({
      ...createDefaultCircleCenterInput(),
      method: 'chord-sagitta',
      chordMm: 200,
      sagittaMm: 25,
    });
    // R = 200^2 / (8 * 25) + 25 / 2 = 212.50 mm
    expect(res.valid).toBe(true);
    expect(res.radiusMm).toBeCloseTo(212.5, 2);
    expect(res.diameterMm).toBeCloseTo(425.0, 2);
    expect(res.chordToCenterMm).toBeCloseTo(187.5, 2);
    expect(res.includedAngleDeg).toBeCloseTo(56.1, 1);
    expect(res.arcLengthMm).toBeCloseTo(208.23, 2);
  });

  it('Tool 2: solves 2-pin planar trilateration and flags impossible triangles', () => {
    const res = calculateTrilateration({
      baselineABMm: 100,
      datumDiaMm: 10,
      holes: [
        { id: 'a', label: 'Upper 3-4-5', distFromAMm: 60, distFromBMm: 80, side: 'above', holeDiaMm: 8 },
        { id: 'b', label: 'Lower 3-4-5', distFromAMm: 60, distFromBMm: 80, side: 'below', holeDiaMm: 8 },
        { id: 'c', label: 'Too Short', distFromAMm: 30, distFromBMm: 40, side: 'above', holeDiaMm: 8 },
      ],
    });

    expect(res.validCount).toBe(2);
    expect(res.invalidCount).toBe(1);
    expect(res.solvedHoles[0].valid).toBe(true);
    expect(res.solvedHoles[0].xMm).toBeCloseTo(36, 2);
    expect(res.solvedHoles[0].yMm).toBeCloseTo(48, 2);
    expect(res.solvedHoles[1].valid).toBe(true);
    expect(res.solvedHoles[1].xMm).toBeCloseTo(36, 2);
    expect(res.solvedHoles[1].yMm).toBeCloseTo(-48, 2);
    expect(res.solvedHoles[2].valid).toBe(false);
  });

  it('Tool 3: computes diagonal-rule equal spacing projection accurately', () => {
    const manual = calculateDiagonalRule({
      totalWidthMm: 347,
      edgeMarginMm: 15,
      bayCount: 7,
      preferredTickStepMm: 50,
    });
    expect(manual.netSpanMm).toBe(317);
    expect(manual.exactBayPitchMm).toBeCloseTo(45.29, 2);
    expect(manual.chosenTickStepMm).toBe(50);
    expect(manual.diagonalRulerLengthMm).toBe(350);
    expect(manual.rulerAngleDeg).toBeCloseTo(25.1, 1);
    expect(manual.longitudinalRunMm).toBeCloseTo(148.4, 1);
    expect(manual.markPositionsMm).toHaveLength(8);
    expect(manual.markPositionsMm[0]).toBe(15);
    expect(manual.markPositionsMm[7]).toBe(332);

    const auto = calculateDiagonalRule({
      totalWidthMm: 347,
      edgeMarginMm: 15,
      bayCount: 7,
      preferredTickStepMm: 0,
    });
    expect(auto.chosenTickStepMm).toBe(60);
    expect(auto.diagonalRulerLengthMm).toBe(420);
  });

  it('Tool 4: solves angled tube pass-through & 2-pin string ellipse foci and loop', () => {
    const angled = calculateStringEllipse({
      ...createDefaultStringEllipseInput(),
      mode: 'angled-tube',
      tubeOdMm: 63.5,
      clearancePerSideMm: 3.0,
      pierceAngleDeg: 35,
    });
    expect(angled.minorAxisMm).toBeCloseTo(69.5, 2);
    expect(angled.majorAxisMm).toBeCloseTo(121.17, 2);
    expect(angled.focalOffsetCMm).toBeCloseTo(49.63, 2);
    expect(angled.pinToPinSpacingMm).toBeCloseTo(99.26, 2);
    expect(angled.closedLoopLengthMm).toBeCloseTo(220.43, 2);

    const direct = calculateStringEllipse({
      ...createDefaultStringEllipseInput(),
      mode: 'direct-axes',
      majorAxisMm: 100,
      minorAxisMm: 60,
    });
    // a=50, b=30 -> c=40, 2c=80, loop=180
    expect(direct.focalOffsetCMm).toBeCloseTo(40, 2);
    expect(direct.pinToPinSpacingMm).toBeCloseTo(80, 2);
    expect(direct.closedLoopLengthMm).toBeCloseTo(180, 2);
    expect(direct.openStringLengthMm).toBeCloseTo(100, 2);
  });

  it('Tool 5: computes divider PCD chords and recovers odd-stud hub PCD from measured chord', () => {
    const fiveStud = calculateDividerPcd({
      pcdMm: 114.3,
      holeCount: 5,
      startAngleDeg: 90,
      holeDiaMm: 12.5,
      measuredChordMm: 108.71,
      measuredChordSkip: 2,
    });
    expect(fiveStud.stepAngleDeg).toBe(72);
    expect(fiveStud.adjacentChordMm).toBeCloseTo(67.18, 2);
    expect(fiveStud.maxSpanChordMm).toBeCloseTo(108.71, 2);
    expect(fiveStud.inferredPcdFromMeasuredMm).toBeCloseTo(114.3, 1);
    expect(fiveStud.holes).toHaveLength(5);
    for (const h of fiveStud.holes) {
      expect(Math.hypot(h.xMm, h.yMm)).toBeCloseTo(57.15, 1);
    }

    const fourStud = calculateDividerPcd({
      ...createDefaultDividerPcdInput(),
      pcdMm: 108,
      holeCount: 4,
    });
    expect(fourStud.adjacentChordMm).toBeCloseTo(76.37, 2);
    expect(fourStud.maxSpanChordMm).toBeCloseTo(108.0, 2);
  });

  it('Tool 6: reverse-engineers exact CLR, tangent setback, bend gain & cut length from apex gap', () => {
    // 50.8 mm OD tube bent 90 deg on 1.5D CLR (76.2 mm) -> R_out = 101.6 mm -> exact gap = 42.08407 mm
    const res = calculateTubeReverse({
      tubeOdMm: 50.8,
      bendAngleDeg: 90,
      outerApexGapMm: 42.08407,
      outerLeg1Mm: 150,
      outerLeg2Mm: 150,
    });
    expect(res.valid).toBe(true);
    expect(res.warnings).toHaveLength(0);
    expect(res.outerRadiusMm).toBeCloseTo(101.6, 2);
    expect(res.centerlineRadiusMm).toBeCloseTo(76.2, 2);
    expect(res.clrRatioD).toBeCloseTo(1.5, 2);
    expect(res.outerTangentSetbackMm).toBeCloseTo(101.6, 2);
    expect(res.straightLeg1Mm).toBeCloseTo(48.4, 2);
    expect(res.bendArcLengthMm).toBeCloseTo(119.69, 2);
    expect(res.bendGainMm).toBeCloseTo(32.71, 2);
    expect(res.totalCutLengthMm).toBeCloseTo(216.49, 2);

    const badGap = calculateTubeReverse({
      ...createDefaultTubeReverseInput(),
      outerApexGapMm: 10,
    });
    expect(badGap.valid).toBe(false);
    expect(badGap.warnings.length).toBeGreaterThan(0);
  });

  it('exports valid 1:1 DXF files and printable HTML sheets across all 6 modes', () => {
    const circleRes = calculateCircleCenter(createDefaultCircleCenterInput());
    const trilatInput = createDefaultTrilaterationInput();
    const trilatRes = calculateTrilateration(trilatInput);
    const diagRes = calculateDiagonalRule(createDefaultDiagonalRuleInput());
    const ellipseRes = calculateStringEllipse(createDefaultStringEllipseInput());
    const pcdInput = createDefaultDividerPcdInput();
    const pcdRes = calculateDividerPcd(pcdInput);
    const tubeRes = calculateTubeReverse(createDefaultTubeReverseInput());

    const dxfModes: ShopGeometryMode[] = ['circle-center', 'trilateration', 'string-ellipse', 'divider-pcd'];
    for (const mode of dxfModes) {
      const dxf = buildShopGeometryDxf(mode, circleRes, trilatInput, trilatRes, ellipseRes, pcdInput, pcdRes);
      expect(dxf).toContain('ENTITIES');
      expect(dxf).toContain('EOF');
      if (mode === 'string-ellipse') {
        expect(dxf).toContain('POLYLINE');
      } else {
        expect(dxf).toContain('CIRCLE');
      }
    }

    const allModes: ShopGeometryMode[] = [
      'circle-center',
      'trilateration',
      'diagonal-rule',
      'string-ellipse',
      'divider-pcd',
      'tube-reverse',
    ];
    for (const mode of allModes) {
      const html = buildShopGeometrySheetHtml(
        mode,
        circleRes,
        trilatRes,
        diagRes,
        ellipseRes,
        pcdInput,
        pcdRes,
        tubeRes,
        'mm'
      );
      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('FormMetal');
    }
  });

  it('Tool 3 (Imperial): auto-selects clean inch tick steps and renders inch sheet output', () => {
    // Net span = 317 mm (12.48 in) / 7 bays = 1.783 in -> min step 1.12x = 1.997 in -> clean step 2 in = 50.8 mm
    const autoIn = calculateDiagonalRule(
      {
        totalWidthMm: 347,
        edgeMarginMm: 15,
        bayCount: 7,
        preferredTickStepMm: 0,
      },
      'in'
    );
    expect(autoIn.netSpanMm).toBe(317);
    expect(autoIn.chosenTickStepMm).toBeCloseTo(2 * 25.4, 2);
    expect(autoIn.diagonalRulerLengthMm).toBeCloseTo(7 * 2 * 25.4, 2);

    const htmlIn = buildShopGeometrySheetHtml(
      'diagonal-rule',
      calculateCircleCenter(createDefaultCircleCenterInput()),
      calculateTrilateration(createDefaultTrilaterationInput()),
      autoIn,
      calculateStringEllipse(createDefaultStringEllipseInput()),
      createDefaultDividerPcdInput(),
      calculateDividerPcd(createDefaultDividerPcdInput()),
      calculateTubeReverse(createDefaultTubeReverseInput()),
      'in'
    );
    expect(htmlIn).toContain('2 in');
    expect(htmlIn).toContain('14 in');
  });
});
