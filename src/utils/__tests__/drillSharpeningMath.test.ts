import { describe, expect, it } from 'vitest';
import {
  buildDrillSharpeningGaugeDxf,
  buildDrillSharpeningShopSheetHtml,
  calculateDrillSharpening,
  createDefaultDrillSharpeningInput,
  DRILL_SHARPENING_PRESETS,
} from '../drillSharpeningMath';

describe('drillSharpeningMath — Exact DIN 1412 & 4-Facet Geometry', () => {
  it('computes exact 118° HSS cone height, cutting lip length, 3D 4-facet chisel edge angle, and wheel contact height', () => {
    const input = createDefaultDrillSharpeningInput(10);
    const res = calculateDrillSharpening(input, 'mm');

    // κ = 59°, wheel normal = 31°
    expect(res.halfPointAngleDeg).toBe(59);
    expect(res.wheelNormalSwingDeg).toBe(31);

    // Exact cone height: h_p = 10 / (2 * tan 59°) = 3.0043 mm
    expect(res.pointConeHeightMm).toBeCloseTo(3.0, 2);

    // Exact lip length with w = 1.6 mm: sqrt(100 - 2.56) / (2 * sin 59°) = 5.758 mm
    expect(res.webThicknessMm).toBe(1.6);
    expect(res.cuttingLipLengthMm).toBeCloseTo(5.76, 2);

    // Exact 3D 4-facet chisel edge angle: ψ = 180° - atan(cos 59° / tan 25°) = 132.16°
    expect(res.chiselEdgeAngleDeg).toBeCloseTo(132.2, 1);
    expect(res.chiselStatus).toBe('ideal');

    // Bench grinder periphery contact height on Ø200 mm (R=100 mm) wheel: 100 * sin 10° = 17.36 mm
    expect(res.wheelContactHeightPrimaryMm).toBeCloseTo(17.4, 1);

    // Verify spherical-trig identity for level-table inclined V-block:
    // cos(φ)*cos(δ) = cos(κ)  and  tan(δ)/sin(φ) = tan(α1)
    const phi = (res.vBlockBaseSwingPrimaryDeg * Math.PI) / 180;
    const delta = (res.vBlockElevationPrimaryDeg * Math.PI) / 180;
    expect(Math.cos(phi) * Math.cos(delta)).toBeCloseTo(Math.cos((59 * Math.PI) / 180), 2);
    expect(Math.tan(delta) / Math.sin(phi)).toBeCloseTo(Math.tan((10 * Math.PI) / 180), 2);
  });

  it('computes exact 135° stainless/4130 point height and triggers web-thinning recommendation on Ø12 mm+', () => {
    const res = calculateDrillSharpening({
      ...createDefaultDrillSharpeningInput(12),
      presetId: 'cobalt-135-stainless',
      pointAngleDeg: 135,
      primaryReliefDeg: 8,
      secondaryReliefDeg: 21,
      webRatio: 0.2,
    });

    // h_p = 12 / (2 * tan 67.5°) = 2.485 mm
    expect(res.halfPointAngleDeg).toBe(67.5);
    expect(res.pointConeHeightMm).toBeCloseTo(2.49, 2);
    // ψ = 180° - atan(cos 67.5° / tan 21°) = 135.09°
    expect(res.chiselEdgeAngleDeg).toBeCloseTo(135.1, 1);
    expect(res.chiselStatus).toBe('ideal');
    expect(res.webThinningRecommended).toBe(true);
    expect(res.thinnedWebTargetMm).toBeCloseTo(1.2, 2);
  });

  it('computes exact eccentric oversize hole error from unequal lip lengths and brass zero-rake flat width', () => {
    const res = calculateDrillSharpening({
      ...createDefaultDrillSharpeningInput(8),
      pointAngleDeg: 118,
      lipAsymmetryMm: 0.5,
      zeroRakeDubbing: true,
    });

    // ΔD = ΔL * sin(59°) = 0.5 * 0.85717 = 0.4286 mm
    expect(res.oversizeHoleErrorMm).toBeCloseTo(0.43, 2);
    expect(res.predictedHoleDiaMm).toBeCloseTo(8.43, 2);
    // Brass zero-rake dubbing: 0.05 * 8 = 0.40 mm
    expect(res.dubbedFlatWidthMm).toBeCloseTo(0.4, 2);
  });

  it('evaluates all presets and produces valid 1:1 DXF gauge & printable HTML sheet', () => {
    for (const preset of DRILL_SHARPENING_PRESETS) {
      const inp = { ...createDefaultDrillSharpeningInput(10), ...preset.patch };
      const res = calculateDrillSharpening(inp, 'mm');
      expect(Number.isFinite(res.chiselEdgeAngleDeg)).toBe(true);
      expect(res.steps.length).toBe(4);
    }

    const inp = createDefaultDrillSharpeningInput(10);
    const res = calculateDrillSharpening(inp, 'mm');
    const dxf = buildDrillSharpeningGaugeDxf(inp, res);
    expect(dxf).toContain('POLYLINE');
    expect(dxf).toContain('118 DEG');
    expect(dxf).toContain('135 DEG');
    expect(dxf).toContain('59.0 DEG TO WHEEL FACE');
    expect(dxf).toContain('EOF');

    const html = buildDrillSharpeningShopSheetHtml(inp, res, 'mm');
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('50.0 mm SCALE CHECK');
    expect(html).toContain('118°');
    expect(html).toContain('135°');
  });
});
