import { describe, expect, it } from 'vitest';
import {
  calculateTubeSectionProperties,
  calculateDieToolingDimensions,
  evaluateMandrelAndWiper,
  calculateRotarySpringbackPhysics,
  buildAngleCompensationTable,
  evaluateRotaryDieAnalysis,
  fitEmpiricalSpringbackCalibration,
} from '../rotaryDieSpringbackMath';
import { buildRotaryDieSetupCardPdf } from '../rotaryDieExporters';
import { getMaterialById } from '../../data/materials';

describe('Rotary Die & Tube Springback Mechanics', () => {
  it('computes exact analytical cross-section properties for thin/thick wall tube', () => {
    // 44.45 mm (1.75 in) OD x 2.41 mm (0.095 in) wall
    const od = 44.45;
    const wall = 2.41;
    const props = calculateTubeSectionProperties(od, wall);

    const ro = od / 2;
    const ri = ro - wall;
    const expectedI = (Math.PI / 4) * (Math.pow(ro, 4) - Math.pow(ri, 4));
    const expectedZe = (Math.PI / 4) * ((Math.pow(ro, 4) - Math.pow(ri, 4)) / ro);
    const expectedZp = (4 / 3) * (Math.pow(ro, 3) - Math.pow(ri, 3));

    expect(props.momentOfInertiaMm4).toBeCloseTo(expectedI, 1);
    expect(props.elasticSectionModulusMm3).toBeCloseTo(expectedZe, 1);
    expect(props.plasticSectionModulusMm3).toBeCloseTo(expectedZp, 1);

    // Exact theoretical shape factor for round tube Zp / Ze
    expect(props.shapeFactor).toBeGreaterThan(1.25);
    expect(props.shapeFactor).toBeLessThan(1.40);
  });

  it('verifies 4130 chromoly has strictly greater theoretical springback than mild steel on identical die', () => {
    const od = 44.45; // 1.75 in
    const wall = 2.41; // 0.095 in
    const clr = 139.7; // 5.5 in CLR (JD2 Model 32)
    const section = calculateTubeSectionProperties(od, wall);

    const chromolyMat = getMaterialById('chromoly-4130');
    const mildSteelMat = getMaterialById('mild-steel-a36');

    const chromolySb = calculateRotarySpringbackPhysics(section, clr, chromolyMat, 1.0, 0);
    const mildSteelSb = calculateRotarySpringbackPhysics(section, clr, mildSteelMat, 1.0, 0);

    expect(chromolySb.theoreticalSpringbackPerDeg).toBeGreaterThan(mildSteelSb.theoreticalSpringbackPerDeg);
    expect(chromolySb.theoreticalKs).toBeLessThan(mildSteelSb.theoreticalKs);
    expect(chromolySb.springOpenRadiusMm).toBeGreaterThan(mildSteelSb.springOpenRadiusMm);
    expect(chromolySb.radiusGrowthMm).toBeGreaterThan(mildSteelSb.radiusGrowthMm);
  });

  it('calculates die machining dimensions and minimum clamp straight accurately', () => {
    const od = 44.45;
    const clr = 139.7;
    const die = calculateDieToolingDimensions(od, clr);

    // Turning blank diameter = 2 * CLR + OD = 2 * 139.7 + 44.45 = 323.85 mm
    expect(die.dieBlankOdMm).toBeCloseTo(323.85, 1);
    // Clamp block straight length >= 2.5 * OD (rounded to 1 decimal: 111.1 mm)
    expect(die.minClampLengthMm).toBeCloseTo(od * 2.5, 0);
    // Groove depth = OD / 2
    expect(die.grooveDepthMm).toBeCloseTo(od / 2, 1);
  });

  it('evaluates bend severity factor S and recommends tooling based on D/t and CLR/D', () => {
    // Case 1: Stiff tube, large radius (e.g. 1.75" x 0.120" wall on 6.0" CLR)
    // D/t = 44.45 / 3.05 ≈ 14.6; CLR/D = 152.4 / 44.45 ≈ 3.43 => S = 14.6 / 3.43 ≈ 4.25 (Very easy, no mandrel)
    const easyAnalysis = evaluateRotaryDieAnalysis(44.45, 3.05, 152.4, 'mild-steel-a36', 1.0, 0);
    expect(easyAnalysis.mandrelWiper.mandrelType).toBe('none');
    expect(easyAnalysis.mandrelWiper.wiperRequired).toBe(false);

    // Case 2: Thin tube, tight radius (e.g. 50.8 mm x 1.0 mm wall on 76.2 mm CLR)
    // D/t = 50.8; CLR/D = 1.5 => S = 50.8 / 1.5 ≈ 33.87 (Severe, multi-ball mandrel + wiper die)
    const severeAnalysis = evaluateRotaryDieAnalysis(50.8, 1.0, 76.2, 'stainless-304', 1.0, 0);
    expect(severeAnalysis.mandrelWiper.mandrelType).toMatch(/ball/);
    expect(severeAnalysis.mandrelWiper.wiperRequired).toBe(true);
    expect(severeAnalysis.mandrelWiper.wiperRakeAngleDeg).toBeGreaterThan(0);
  });

  it('fits 1-point and 2-point empirical calibration coupons correctly', () => {
    // 1-point test: pulled 92.5°, measured 90° (2.5° drop)
    const fit1 = fitEmpiricalSpringbackCalibration({
      odMm: 44.45,
      wallMm: 2.41,
      clrMm: 139.7,
      materialId: 'chromoly-4130',
      points: [{ pulledDeg: 92.5, measuredDeg: 90 }],
    });
    expect(fit1.springbackScale).toBeGreaterThan(0.5);
    expect(fit1.springbackScale).toBeLessThan(3.0);
    expect(fit1.baseOffsetDeg).toBe(0);

    // 2-point test: 92.5° -> 90° and 46.2° -> 45°
    const fit2 = fitEmpiricalSpringbackCalibration({
      odMm: 44.45,
      wallMm: 2.41,
      clrMm: 139.7,
      materialId: 'chromoly-4130',
      points: [
        { pulledDeg: 92.5, measuredDeg: 90 },
        { pulledDeg: 46.2, measuredDeg: 45 },
      ],
    });
    expect(fit2.springbackScale).toBeGreaterThan(0);
    expect(typeof fit2.residualMaxDeg).toBe('number');
  });

  it('generates monotonically increasing angle table with relaxed radius growth', () => {
    const analysis = evaluateRotaryDieAnalysis(44.45, 2.41, 139.7, '4130', 1.05, 0.5);
    const table = analysis.angleTable;

    expect(table.length).toBeGreaterThanOrEqual(8);

    // Each target angle must require a strictly greater pull angle
    for (let i = 0; i < table.length; i++) {
      const step = table[i];
      expect(step.overbendAngleDeg).toBeGreaterThan(step.targetAngleDeg);
      expect(step.springbackDropDeg).toBeGreaterThan(0);
      expect(step.relaxedRadiusMm).toBeGreaterThan(analysis.die.clrMm);
    }

    // Monotonicity check
    for (let i = 1; i < table.length; i++) {
      expect(table[i].overbendAngleDeg).toBeGreaterThan(table[i - 1].overbendAngleDeg);
      expect(table[i].springbackDropDeg).toBeGreaterThan(table[i - 1].springbackDropDeg);
    }
  });

  it('generates a valid A4 Rotary Die Setup Card PDF with jsPDF pages and tables', () => {
    const analysis = evaluateRotaryDieAnalysis(
      44.45,
      2.41,
      139.7,
      '4130',
      1.0,
      0,
      'jd2-32-175-55',
      'JD2 Model 32 1.75 x 5.5 Die'
    );

    const doc = buildRotaryDieSetupCardPdf(analysis, 'in');
    expect(doc).toBeDefined();
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(1);

    const buffer = doc.output('arraybuffer');
    expect(buffer.byteLength).toBeGreaterThan(1000);
    const headerStr = new TextDecoder('latin1').decode(new Uint8Array(buffer.slice(0, 8)));
    expect(headerStr.startsWith('%PDF-1.')).toBe(true);
  });
});
