import { describe, expect, it } from 'vitest';
import { CLEVER_TECHNIQUE_DIAGRAM_IDS } from '../../components/CleverTechniqueDiagram';
import {
  buildCleverDiagramSvgMarkup,
  buildCleverTechniquesPlaybookPdfDoc,
  sanitizePdfText,
} from '../cleverTechniquesPdfExporter';
import {
  buildCleverTechniqueEquations,
  calculateBumpFormingLayout,
  calculateCasterAndStringToe,
  calculateDiagonalSquaring,
  calculateKerfBendLayout,
  calculatePaperWrapIndexing,
  calculateThermalShrinkFit,
  CLEVER_CATEGORY_META,
  CLEVER_TECHNIQUES_CATALOG,
} from '../cleverTechniquesMath';

describe('Clever Techniques Analytical Math & Catalog', () => {
  it('catalog covers all 5 workshop categories with non-empty verified procedures and 100% illustration coverage', () => {
    const categories = Object.keys(CLEVER_CATEGORY_META);
    expect(CLEVER_TECHNIQUES_CATALOG.length).toBeGreaterThanOrEqual(20);
    for (const cat of categories) {
      const items = CLEVER_TECHNIQUES_CATALOG.filter((t) => t.category === cat);
      expect(items.length).toBeGreaterThanOrEqual(3);
    }
    const ids = new Set(CLEVER_TECHNIQUES_CATALOG.map((t) => t.id));
    expect(ids.size).toBe(CLEVER_TECHNIQUES_CATALOG.length);
    for (const item of CLEVER_TECHNIQUES_CATALOG) {
      expect(CLEVER_TECHNIQUE_DIAGRAM_IDS).toContain(item.id);
      expect(item.replacesMachine.length).toBeGreaterThan(3);
      expect(item.commonTools.length).toBeGreaterThanOrEqual(2);
      expect(item.steps.length).toBeGreaterThanOrEqual(3);
      expect(item.safetyNote.length).toBeGreaterThan(10);
    }
  });

  it('calculateKerfBendLayout matches exact rectangular plastic hinge moment M_p = sy * w * T^2 / 4', () => {
    // 200 mm bend, 4 mm thick, sy = 250 MPa -> solid M_p = 250 * 200 * 16 / 4000 = 200 N*m
    // slot = 22 mm, bridge = 6 mm -> pitch = 28 mm, avail = 200 - 12 = 188 mm
    // slotCount = floor((188 + 6) / 28) = floor(194 / 28) = 6 slots
    // totalCut = 6 * 22 = 132 mm, intact = 68 mm (34%), reduction = 66%
    // slotted M_p = 250 * 68 * 16 / 4000 = 68 N*m
    // at 300 mm lever: F = 68 / 0.3 = 226.6667 N
    const res = calculateKerfBendLayout({
      bendLengthMm: 200,
      thicknessMm: 4,
      yieldMPa: 250,
      slotLengthMm: 22,
      bridgeWidthMm: 6,
      kerfWidthMm: 1.2,
      leverArmMm: 300,
    });

    expect(res.slotCount).toBe(6);
    expect(res.totalCutLengthMm).toBeCloseTo(132, 6);
    expect(res.intactBridgeLengthMm).toBeCloseTo(68, 6);
    expect(res.torqueReductionPct).toBeCloseTo(66, 6);
    expect(res.fullPlasticMomentNm).toBeCloseTo(200, 6);
    expect(res.slottedPlasticMomentNm).toBeCloseTo(68, 6);
    expect(res.slottedHandForceN).toBeCloseTo(68 / 0.3, 4);
    expect(res.actualEndBridgeMm).toBeCloseTo((200 - 132 - 5 * 6) / 2, 6);
    expect(res.slotPositionsMm).toHaveLength(6);
  });

  it('calculateBumpFormingLayout matches exact neutral arc, chord, and sagitta geometry', () => {
    // Ri = 100 mm, T = 2 mm, K = 0.5 -> Rn = 101 mm, Ro = 102 mm
    // 90 deg in 9 hits -> dTheta = 10 deg
    // flatArc = 101 * pi / 2 = 158.650429 mm, pitch = flatArc / 9 = 17.627825 mm
    // sagitta_o = 102 * (1 - cos(5 deg)) = 0.388142 mm
    const res = calculateBumpFormingLayout({
      insideRadiusMm: 100,
      thicknessMm: 2,
      kFactor: 0.5,
      totalBendAngleDeg: 90,
      hitCount: 9,
    });

    expect(res.neutralRadiusMm).toBeCloseTo(101, 6);
    expect(res.anglePerHitDeg).toBeCloseTo(10, 6);
    expect(res.flatArcLengthMm).toBeCloseTo((101 * Math.PI) / 2, 5);
    expect(res.flatMarkPitchMm).toBeCloseTo((101 * Math.PI) / 18, 5);
    expect(res.insideChordStepMm).toBeCloseTo(2 * 100 * Math.sin((5 * Math.PI) / 180), 5);
    expect(res.outsideSagittaErrorMm).toBeCloseTo(102 * (1 - Math.cos((5 * Math.PI) / 180)), 5);
    expect(res.hitMarksMm).toHaveLength(9);
    expect(res.hitMarksMm[0].posFromStartMm).toBeCloseTo(res.flatMarkPitchMm * 0.5, 5);
  });

  it('calculatePaperWrapIndexing includes exact paper-thickness circumference & inscribed chord', () => {
    // D = 50 mm, tp = 0.10 mm, N = 6 (hexagon -> chord = D * sin(30°) = 25.000 mm)
    const res = calculatePaperWrapIndexing({
      outerDiameterMm: 50,
      paperThicknessMm: 0.1,
      divisions: 6,
      stripWidthMm: 30,
    });

    expect(res.bareCircumferenceMm).toBeCloseTo(Math.PI * 50, 6);
    expect(res.effectiveCircumferenceMm).toBeCloseTo(Math.PI * 50.1, 6);
    expect(res.paperCorrectionMm).toBeCloseTo(Math.PI * 0.1, 6);
    expect(res.divisionPitchMm).toBeCloseTo((Math.PI * 50.1) / 6, 6);
    expect(res.angleStepDeg).toBeCloseTo(60, 6);
    expect(res.caliperCheckChordMm).toBeCloseTo(25.0, 6);
    expect(res.ticks).toHaveLength(7);
  });

  it('calculateThermalShrinkFit computes exact linear thermal expansion & temper warnings', () => {
    // 100 mm bore in Aluminium (23.1e-6 /K) heated 20 -> 120 °C (dT = 100 K): +0.231 mm
    // Steel bearing (11.5e-6 /K) chilled 20 -> -20 °C (dT = 40 K): +0.046 mm
    // Total thermal gain = 0.277 mm. With 0.050 mm interference -> net slip = 0.227 mm
    const res = calculateThermalShrinkFit({
      nominalDiameterMm: 100,
      interferenceMm: 0.05,
      housingAlloyId: 'aluminium-6061',
      shaftAlloyId: 'bearing-steel',
      ambientTempC: 20,
      housingTempC: 120,
      shaftTempC: -20,
      targetSlipClearanceMm: 0.025,
    });

    expect(res.housingExpansionMm).toBeCloseTo(0.231, 6);
    expect(res.shaftContractionMm).toBeCloseTo(0.046, 6);
    expect(res.totalThermalGainMm).toBeCloseTo(0.277, 6);
    expect(res.netAssemblyClearanceMm).toBeCloseTo(0.227, 6);
    expect(res.willDropIn).toBe(true);
    expect(res.warnings).toHaveLength(0);

    // Overheating aluminium above 150 °C must trigger temper warning
    const hot = calculateThermalShrinkFit({
      nominalDiameterMm: 100,
      interferenceMm: 0.05,
      housingAlloyId: 'aluminium-6061',
      shaftAlloyId: 'bearing-steel',
      ambientTempC: 20,
      housingTempC: 185,
      shaftTempC: -18,
      targetSlipClearanceMm: 0.025,
    });
    expect(hot.warnings.some((w) => w.includes('exceeds safe limit'))).toBe(true);
  });

  it('calculateCasterAndStringToe uses exact 1/(2*sin(20°)) = 1.4619022 kinematics & arcsin toe', () => {
    const res = calculateCasterAndStringToe({
      sweepAngleDeg: 20,
      camberTurnedOutDeg: 2.0,
      camberTurnedInDeg: -2.0,
      rimMeasurementSpanMm: 400,
      tireOuterDiameterMm: 600,
      stringToFrontRimMm: 52,
      stringToRearRimMm: 50,
    });

    // 1 / (2 * sin(20°)) = 1.46190220008
    expect(res.exactSweepMultiplier).toBeCloseTo(1.4619022, 5);
    const expectedExactCaster =
      (Math.asin((Math.sin((2 * Math.PI) / 180) - Math.sin((-2 * Math.PI) / 180)) / (2 * Math.sin((20 * Math.PI) / 180))) *
        180) /
      Math.PI;
    expect(res.exactCasterDeg).toBeCloseTo(expectedExactCaster, 6);
    expect(res.rimToeDeltaMm).toBeCloseTo(2.0, 6);
    expect(res.toeDirection).toBe('Toe-In');
    // arcsin(2 / 400) -> 0.28648 deg; at 600 mm tire OD -> 3.000 mm per side
    expect(res.wheelToeAngleDeg).toBeCloseTo((Math.asin(2 / 400) * 180) / Math.PI, 6);
    expect(res.wheelToeAtTireOdMm).toBeCloseTo(3.0, 6);
    expect(res.symmetricTotalToeAtTireMm).toBeCloseTo(6.0, 6);
  });

  it('calculateDiagonalSquaring matches exact Pythagorean diagonal, Law of Cosines & rack identity', () => {
    // 3-4-5 right triangle scaled by 200 -> L=800, W=600, square D = 1000
    const sq = calculateDiagonalSquaring({
      lengthMm: 800,
      widthMm: 600,
      measuredDiag1Mm: 1000,
      measuredDiag2Mm: 1000,
    });
    expect(sq.targetSquareDiagonalMm).toBeCloseTo(1000, 6);
    expect(sq.diagonalDeltaMm).toBeCloseTo(0, 6);
    expect(sq.cornerAngle1Deg).toBeCloseTo(90, 6);
    expect(sq.angularSkewDeg).toBeCloseTo(0, 6);
    expect(sq.lateralRackOffsetMm).toBeCloseTo(0, 6);
    expect(sq.isSquareWithin1Mm).toBe(true);

    // Exact parallelogram sheared laterally by e = 10 mm along length L = 800, height h = sqrt(600^2 - 10^2)
    // D1^2 = (800 + 10)^2 + (600^2 - 10^2) = 800^2 + 600^2 + 2*800*10 = 1,016,000
    // Wait: rack e along W gives D1^2 - D2^2 = 4*W*e! Let's verify identity directly:
    const eTrue = 10;
    const L = 800;
    const W = 600;
    const D1 = Math.sqrt(L * L + W * W + 2 * W * eTrue);
    const D2 = Math.sqrt(L * L + W * W - 2 * W * eTrue);
    const racked = calculateDiagonalSquaring({
      lengthMm: L,
      widthMm: W,
      measuredDiag1Mm: D1,
      measuredDiag2Mm: D2,
    });
    expect(racked.lateralRackOffsetMm).toBeCloseTo(eTrue, 5);
    expect(racked.parallelogramResidualMm).toBeCloseTo(0, 5);
    expect(racked.isSquareWithin1Mm).toBe(false);
  });

  it('buildCleverTechniqueEquations returns live equations for all 6 calculators', () => {
    const kerfInput = {
      bendLengthMm: 200,
      thicknessMm: 4,
      yieldMPa: 250,
      slotLengthMm: 22,
      bridgeWidthMm: 6,
      kerfWidthMm: 1.2,
      leverArmMm: 300,
    };
    const bumpInput = {
      insideRadiusMm: 120,
      thicknessMm: 1.5,
      kFactor: 0.42,
      totalBendAngleDeg: 90,
      hitCount: 12,
    };
    const wrapInput = {
      outerDiameterMm: 50.8,
      paperThicknessMm: 0.1,
      divisions: 8,
      stripWidthMm: 32,
    };
    const shrinkInput = {
      nominalDiameterMm: 72,
      interferenceMm: 0.035,
      housingAlloyId: 'aluminium-6061' as const,
      shaftAlloyId: 'bearing-steel' as const,
      ambientTempC: 20,
      housingTempC: 110,
      shaftTempC: -18,
      targetSlipClearanceMm: 0.025,
    };
    const casterInput = {
      sweepAngleDeg: 20,
      camberTurnedOutDeg: 1.8,
      camberTurnedInDeg: -2.6,
      rimMeasurementSpanMm: 410,
      tireOuterDiameterMm: 615,
      stringToFrontRimMm: 61.5,
      stringToRearRimMm: 60.0,
    };
    const diagInput = {
      lengthMm: 1200,
      widthMm: 800,
      measuredDiag1Mm: 1445.5,
      measuredDiag2Mm: 1439.0,
    };

    const calcIds = [
      'kerf-bend',
      'bump-form',
      'paper-wrap',
      'thermal-fit',
      'caster-toe',
      'diagonal-square',
    ] as const;

    for (const activeCalc of calcIds) {
      const eqs = buildCleverTechniqueEquations({
        activeCalc,
        kerfInput,
        kerfResult: calculateKerfBendLayout(kerfInput),
        bumpInput,
        bumpResult: calculateBumpFormingLayout(bumpInput),
        wrapInput,
        wrapResult: calculatePaperWrapIndexing(wrapInput),
        shrinkInput,
        shrinkResult: calculateThermalShrinkFit(shrinkInput),
        casterInput,
        casterResult: calculateCasterAndStringToe(casterInput),
        diagInput,
        diagResult: calculateDiagonalSquaring(diagInput),
      });
      expect(eqs.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('builds valid illustrated Playbook PDFs for All 23 (A4) and Pinned Favorites (US Letter)', async () => {
    expect(sanitizePdfText('b ≥ T → π·D ≈ √(L²+W²)')).toBe('b >= T -> pi | D ~ sqrt(L²+W²)');

    // Verify standalone SVG serialization works for every technique
    for (const tech of CLEVER_TECHNIQUES_CATALOG) {
      const markup = buildCleverDiagramSvgMarkup(tech.id);
      expect(markup).toContain('xmlns="http://www.w3.org/2000/svg"');
      expect(markup).toContain('width="400" height="190"');
      expect(markup).toContain('viewBox="0 0 400 190"');
    }

    // Complete 23-technique metric A4 playbook
    const fullDoc = await buildCleverTechniquesPlaybookPdfDoc({
      techniques: CLEVER_TECHNIQUES_CATALOG,
      scope: 'all',
      unit: 'mm',
      includeFormulasCard: true,
      skipRasterize: true,
    });
    expect(fullDoc.getNumberOfPages()).toBeGreaterThanOrEqual(11);
    expect(fullDoc.internal.pageSize.getWidth()).toBeCloseTo(210, 0);
    const fullPdfBytes = fullDoc.output('arraybuffer');
    expect(fullPdfBytes.byteLength).toBeGreaterThan(25000);

    // Pinned 3-technique US Letter pack
    const pinnedDoc = await buildCleverTechniquesPlaybookPdfDoc({
      techniques: CLEVER_TECHNIQUES_CATALOG.slice(0, 3),
      scope: 'pinned',
      unit: 'in',
      includeFormulasCard: true,
      skipRasterize: true,
    });
    expect(pinnedDoc.getNumberOfPages()).toBeGreaterThanOrEqual(2);
    expect(pinnedDoc.internal.pageSize.getWidth()).toBeCloseTo(215.9, 0);
    const pinnedPdfBytes = pinnedDoc.output('arraybuffer');
    expect(pinnedPdfBytes.byteLength).toBeGreaterThan(8000);
  });
});
