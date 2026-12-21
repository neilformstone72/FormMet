import { describe, expect, it } from 'vitest';
import {
  buildEmergencySpannerDxf,
  buildEmergencySpannerTemplateHtml,
  calculateEmergencySpanner,
  createDefaultEmergencySpannerInput,
  getIso691ClearanceBand,
} from '../emergencySpannerMath';

describe('emergencySpannerMath', () => {
  it('scales cleanly in 0.1 mm increments from 6.0 to 120.0 mm with exact ISO 691 clearances and hex corners', () => {
    const testSizes = [6.0, 12.7, 19.1, 22.2, 41.3, 120.0];
    for (const s of testSizes) {
      const input = {
        ...createDefaultEmergencySpannerInput(),
        afSizeMm: s,
      };
      const res = calculateEmergencySpanner(input, 'mm');
      expect(res.head1.nominalAfMm).toBe(s);

      // Exact regular hex across-corners: e = 2 * s / sqrt(3)
      expect(res.head1.hexAcrossCornersMm).toBeCloseTo((2 / Math.sqrt(3)) * s, 5);

      // Exact ISO 691 clearance band check
      const band = getIso691ClearanceBand(s);
      expect(res.head1.cutJawOpeningMm).toBeCloseTo(s + band.midMm, 2);
      expect(res.head1.cutJawOpeningMm).toBeGreaterThan(s + band.minMm - 0.01);
      expect(res.head1.cutJawOpeningMm).toBeLessThanOrEqual(s + band.maxMm + 0.01);
    }
  });

  it('preserves 0.1 mm fractional steps without rounding to nearest integer', () => {
    const base = createDefaultEmergencySpannerInput();
    const r190 = calculateEmergencySpanner({ ...base, afSizeMm: 19.0 }, 'mm');
    const r191 = calculateEmergencySpanner({ ...base, afSizeMm: 19.1 }, 'mm');
    const r192 = calculateEmergencySpanner({ ...base, afSizeMm: 19.2 }, 'mm');

    expect(r190.head1.nominalAfMm).toBe(19.0);
    expect(r191.head1.nominalAfMm).toBe(19.1);
    expect(r192.head1.nominalAfMm).toBe(19.2);
    expect(r191.head1.cutJawOpeningMm).toBeGreaterThan(r190.head1.cutJawOpeningMm);
    expect(r192.head1.cutJawOpeningMm).toBeGreaterThan(r191.head1.cutJawOpeningMm);
  });

  it('generates valid contours, drill holes, and exact structural torques for all 4 head styles', () => {
    const styles = ['open-15deg', 'open-straight', 'ring-6pt', 'double-open'] as const;
    for (const headStyle of styles) {
      const input = {
        ...createDefaultEmergencySpannerInput(),
        headStyle,
        afSizeMm: 22.2,
        afSize2Mm: 19.1,
        plateThicknessMm: 8.0,
      };
      const res = calculateEmergencySpanner(input, 'mm');

      expect(res.outerContour.length).toBeGreaterThan(20);
      expect(res.overallLengthMm).toBeGreaterThan(100);
      expect(res.overallWidthMm).toBeGreaterThan(res.head1.cutJawOpeningMm);
      expect(res.safeWorkingTorqueNm).toBeGreaterThan(0);
      expect(res.governingYieldTorqueNm).toBeCloseTo(res.safeWorkingTorqueNm * 1.5, 0);
      expect(res.equations.length).toBe(5);
      expect(res.fabricationSteps.some((s) => /Do NOT use wood, cardboard/i.test(s))).toBe(true);

      if (headStyle === 'ring-6pt') {
        expect(res.innerCutout.length).toBe(6);
        expect(res.drillHoles.filter((h) => h.kind === 'relief').length).toBe(6);
        expect(res.drillHoles.filter((h) => h.kind === 'center-starter').length).toBe(1);
      } else if (headStyle === 'double-open') {
        expect(res.head2).not.toBeNull();
        expect(res.head2!.nominalAfMm).toBe(19.1);
        expect(res.drillHoles.filter((h) => h.kind === 'relief').length).toBe(4);
      } else {
        expect(res.drillHoles.filter((h) => h.kind === 'relief').length).toBe(2);
      }
    }
  });

  it('produces valid 1:1 HTML template with 50mm/2in check bar, wood/cardboard warning, and DXF output', () => {
    const input = {
      ...createDefaultEmergencySpannerInput(),
      headStyle: 'ring-6pt' as const,
      afSizeMm: 14.3,
    };
    const res = calculateEmergencySpanner(input, 'mm');

    const html = buildEmergencySpannerTemplateHtml(input, res, 'mm');
    expect(html).toContain('14.3 mm AF');
    expect(html).toContain('SCALE CHECK: 50.0 mm EXACT');
    expect(html).toContain('2.00" (50.80 mm) EXACT');
    expect(html).toContain('Wood, cardboard, MDF, or plastic are NOT recommended');
    expect(html).toContain(`${res.head1.cutJawOpeningMm.toFixed(2)} mm`);

    const dxf = buildEmergencySpannerDxf(input, res);
    expect(dxf).toContain('$INSUNITS');
    expect(dxf).toContain('OUTLINE');
    expect(dxf).toContain('INNER_CUTOUT');
    expect(dxf).toContain('RELIEF_DRILLS');
    expect(dxf).toContain('EOF');
  });
});
