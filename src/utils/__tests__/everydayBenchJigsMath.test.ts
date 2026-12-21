import { describe, expect, it } from 'vitest';
import {
  buildCornerTackJigDxf,
  buildCornerTackJigTemplateHtml,
  calculateCornerTackJig,
  calculateOutriggerStand,
  calculateSawSaddleGuide,
  calculateViceSoftJaws,
  createDefaultCornerTackJigInput,
  createDefaultOutriggerStandInput,
  createDefaultSawSaddleInput,
  createDefaultViceSoftJawsInput,
} from '../everydayBenchJigsMath';

describe('everydayBenchJigsMath', () => {
  it('computes 90°/45° RHS corner tack jig geometry, diagonal check, 1:1 HTML, and DXF', () => {
    const input = createDefaultCornerTackJigInput();
    const res90 = calculateCornerTackJig(input, 'mm');

    expect(res90.referenceCheckDistMm).toBe(150);
    expect(res90.diagonalCheckMm).toBeCloseTo(150 * Math.SQRT2, 2);
    expect(res90.fenceSetbackMm).toBeCloseTo(25.15, 2);
    expect(res90.slots.length).toBe(2);
    expect(res90.holes.length).toBe(5);
    expect(res90.plateMassKg).toBeGreaterThan(0.5);

    const html = buildCornerTackJigTemplateHtml(input, res90);
    expect(html).toContain('<svg');
    expect(html).toContain('SCALE CHECK: 50.0 mm EXACT');

    const dxf = buildCornerTackJigDxf(res90);
    expect(dxf).toContain('OUTLINE');
    expect(dxf).toContain('HOLES');
    expect(dxf).toContain('EOF');

    const res45 = calculateCornerTackJig(
      {
        ...input,
        jointAngleMode: '45deg-mitre',
        clampStyle: 'toggle-clamp-holes',
      },
      'mm'
    );
    expect(res45.diagonalCheckMm).toBeCloseTo(150 * Math.SQRT2, 2);
    expect(res45.slots.length).toBe(0);
    expect(res45.holes.some((h) => h.label === 'TC1')).toBe(true);
    expect(res45.buildSteps.some((s) => /45° mitred tubes/i.test(s))).toBe(true);
  });

  it('computes non-binding hacksaw/grinder saddle slots, 45° trig run, and half-kerf length stop', () => {
    const base = createDefaultSawSaddleInput();
    const hacksawRes = calculateSawSaddleGuide(base, 'mm');
    expect(hacksawRes.nominalBladeThickMm).toBeCloseTo(1.15, 2);
    expect(hacksawRes.guideSlotWidthMm).toBeCloseTo(1.5, 2);
    expect(hacksawRes.angleSlotHorizontalRunMm).toBe(0);
    expect(hacksawRes.stopRodOffsetFromKerfMm).toBeCloseTo(60 + 1.15 / 2, 2);

    const grinder45 = calculateSawSaddleGuide(
      {
        ...base,
        sawTool: 'grinder-1mm',
        cutAngleDeg: 45,
        targetPartLengthMm: 100,
      },
      'mm'
    );
    expect(grinder45.guideSlotWidthMm).toBeCloseTo(1.6, 2);
    expect(grinder45.angleSlotHorizontalRunMm).toBeCloseTo(grinder45.sleeveOuterWidthMm, 1);
    expect(grinder45.angleSlotSlantLenMm).toBeCloseTo(grinder45.sleeveOuterWidthMm * Math.SQRT2, 1);
    expect(grinder45.stopRodOffsetFromKerfMm).toBeCloseTo(100.5, 2);
    expect(grinder45.warnings.some((w) => /grinder safety/i.test(w))).toBe(true);
  });

  it('computes folded soft jaw K=0.38 flat pattern, 90° pipe V-jaw safe range, and copper heat capacity', () => {
    const base = createDefaultViceSoftJawsInput();
    const folded = calculateViceSoftJaws(base, 'mm');
    // Ri = 2, t = 2, K = 0.38 => BD_90 = 2*(2+2) - (pi/2)*(2 + 0.38*2)
    const expectedBd = 8 - (Math.PI / 2) * (2 + 0.38 * 2);
    expect(folded.bendDeduction90Mm).toBeCloseTo(expectedBd, 2);
    expect(folded.flatBlankWidthMm).toBe(125);
    expect(folded.flatBlankHeightMm).toBeCloseTo(28 + 18.5 + 14 - 2 * expectedBd, 2);

    const pipeV = calculateViceSoftJaws(
      {
        ...base,
        mode: 'pipe-v-jaws',
        blockThicknessMm: 12,
        maxPipeOdMm: 32,
      },
      'mm'
    );
    expect(pipeV.vGrooveDepthMm).toBeCloseTo(7.5, 2);
    expect(pipeV.vGrooveTopOpeningMm).toBeCloseTo(15.0, 2);
    expect(pipeV.remainingWallBehindApexMm).toBeCloseTo(4.5, 2);
    expect(pipeV.minSafePipeOdMm).toBeCloseTo((7.5 + 1.0) / 1.2071, 1);
    expect(pipeV.warnings.some((w) => /backing wall/i.test(w))).toBe(true);

    const copper = calculateViceSoftJaws(
      {
        ...base,
        mode: 'copper-weld-backers',
        blockThicknessMm: 12,
      },
      'mm'
    );
    const expectedHeatCap = 0.125 * 0.045 * 0.012 * 8940 * 385;
    expect(copper.copperHeatCapacityJPerK).toBeCloseTo(expectedHeatCap, 1);
  });

  it('computes outrigger roller stand telescoping clearance, Euler buckling SF, tipping angle, and cut list', () => {
    const base = createDefaultOutriggerStandInput();
    const res = calculateOutriggerStand(base, 'mm');

    expect(res.minHeightMm).toBe(870);
    expect(res.maxHeightMm).toBe(970);
    expect(res.telescopeClearanceMm).toBeCloseTo(4.0, 2);
    expect(res.cutList.length).toBe(6);

    const iMm4 = (Math.pow(30, 4) - Math.pow(25, 4)) / 12;
    const lEff = 100 + 120;
    const expectedCrKN = ((Math.PI * Math.PI * 205000 * iMm4) / Math.pow(1.5 * lEff, 2)) / 1000;
    expect(res.eulerBucklingLoadKN).toBeCloseTo(expectedCrKN, 1);
    expect(res.bucklingSafetyFactor).toBeGreaterThan(50);
    expect(res.tippingAngleDeg).toBeCloseTo((Math.atan(240 / 970) * 180) / Math.PI, 1);

    const tight = calculateOutriggerStand(
      {
        ...base,
        outerColumnSizeMm: 35,
        outerColumnWallMm: 3,
        innerStemSizeMm: 30,
      },
      'mm'
    );
    expect(tight.telescopeClearanceMm).toBeCloseTo(-1.0, 2);
    expect(tight.warnings.some((w) => /weld seam will bind/i.test(w))).toBe(true);
  });
});
