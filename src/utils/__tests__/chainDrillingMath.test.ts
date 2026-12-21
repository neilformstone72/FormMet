import { describe, expect, it } from 'vitest';
import {
  buildChainDrillingDxf,
  buildChainDrillingTemplateHtml,
  calculateChainDrilling,
  createDefaultChainDrillingInput,
} from '../chainDrillingMath';

describe('Chain Drilling Advisor — Exact Geometry & Mechanics Verification', () => {
  it('computes exact straight-cut spacing, Pass 1/Pass 2 alternation, filing volume & web shear', () => {
    // L = 80 mm, open ends -> startX = 2, endX = 78 -> span = 76 mm
    // d = 4.0 mm, w_min = 0.8 mm -> d + w_min = 4.8 mm -> floor(76 / 4.8) = 15 spaces -> 16 holes
    // actualPitch = 76 / 15 = 5.0667 mm -> actualWeb = 1.0667 mm
    // offset = 2.0 + 0.8 = 2.80 mm
    // A_rem = 80 * 2.8 - 16 * (0.5 * pi * 2^2) = 224 - 32*pi = 123.4690 mm^2
    // V_file (t=3 mm) = 370.4 mm^3 = 0.37 cm^3
    // F_web (Mild Steel UTS 400 -> tau 240 MPa) = 240 * (1.0667 * 3) = 768 N (~78 kgf)
    const res = calculateChainDrilling({
      ...createDefaultChainDrillingInput(4.0),
      cutMode: 'straight-cut',
      endMode: 'open-ends',
      materialId: 'mild-steel',
      cutLengthMm: 80.0,
      drillDiaMm: 4.0,
      minWebMm: 0.8,
      fileAllowanceMm: 0.8,
      plateThicknessMm: 3.0,
    });

    expect(res.valid).toBe(true);
    expect(res.centerlineOffsetMm).toBeCloseTo(2.8, 2);
    expect(res.holeCount).toBe(16);
    expect(res.pass1Count).toBe(8);
    expect(res.pass2Count).toBe(8);
    expect(res.webCount).toBe(15);
    expect(res.actualPitchMm).toBeCloseTo(5.07, 2);
    expect(res.actualWebMm).toBeCloseTo(1.07, 2);
    expect(res.remainingProfileAreaMm2).toBeCloseTo(123.5, 1);
    expect(res.fileVolumeMm3).toBeCloseTo(370, 0);
    expect(res.fileVolumeCm3).toBeCloseTo(0.37, 2);
    expect(res.webShearForceN).toBeCloseTo(768, 0);
    expect(res.webShearForceKgf).toBeCloseTo(78, 0);
    expect(res.holes[0].xMm).toBeCloseTo(2.0, 2);
    expect(res.holes[15].xMm).toBeCloseTo(78.0, 2);

    // Every adjacent pair must alternate between Pass 1 and Pass 2
    for (let i = 1; i < res.holes.length; i++) {
      expect(res.holes[i].pass).not.toBe(res.holes[i - 1].pass);
    }
  });

  it('respects closed-end file allowance on straight cuts', () => {
    // L = 50, d = 4, a_file = 1.0 -> startX = 3, endX = 47 -> span = 44 mm
    // d + w_min = 4.8 -> floor(44 / 4.8) = 9 spaces -> 10 holes, pitch = 44/9 = 4.89 mm, web = 0.89 mm
    const res = calculateChainDrilling({
      ...createDefaultChainDrillingInput(4.0),
      cutMode: 'straight-cut',
      endMode: 'closed-ends',
      cutLengthMm: 50.0,
      drillDiaMm: 4.0,
      minWebMm: 0.8,
      fileAllowanceMm: 1.0,
      plateThicknessMm: 2.0,
    });

    expect(res.valid).toBe(true);
    expect(res.holeCount).toBe(10);
    expect(res.holes[0].xMm).toBeCloseTo(3.0, 2);
    expect(res.holes[9].xMm).toBeCloseTo(47.0, 2);
    expect(res.actualPitchMm).toBeCloseTo(4.89, 2);
    expect(res.actualWebMm).toBeCloseTo(0.89, 2);
  });

  it('computes rectangular internal window cutout perimeter, even loop alternation & corner stock', () => {
    // W = 75, H = 45, d = 4, a_file = 0.8, w_min = 0.8
    // inset = 2.8 -> spanX = 69.4, spanY = 39.4
    // nx = floor(69.4 / 4.8) = 14, ny = floor(39.4 / 4.8) = 8 -> total holes = 2*(14+8) = 44
    // corner diagonal stock = sqrt(2) * 2.8 - 2.0 = 1.96 mm
    const res = calculateChainDrilling({
      ...createDefaultChainDrillingInput(4.0),
      cutMode: 'rect-window',
      windowWidthMm: 75.0,
      windowHeightMm: 45.0,
      drillDiaMm: 4.0,
      minWebMm: 0.8,
      fileAllowanceMm: 0.8,
      plateThicknessMm: 3.0,
    });

    expect(res.valid).toBe(true);
    expect(res.holeCount).toBe(44);
    expect(res.pass1Count).toBe(22);
    expect(res.pass2Count).toBe(22);
    expect(res.actualPitchMm).toBeCloseTo(69.4 / 14, 2);
    expect(res.actualPitchYMm).toBeCloseTo(39.4 / 8, 2);
    expect(res.cornerDiagonalStockMm).toBeCloseTo(1.96, 2);

    // Closed loop alternation including wrap from last hole back to hole 1
    expect(res.holes[0].pass).not.toBe(res.holes[res.holes.length - 1].pass);
  });

  it('flags high web shear force in thick stainless steel and exports valid 1:1 DXF & HTML templates', () => {
    const input = {
      ...createDefaultChainDrillingInput(5.0),
      cutMode: 'straight-cut' as const,
      materialId: 'stainless-304' as const,
      cutLengthMm: 60.0,
      drillDiaMm: 5.0,
      minWebMm: 1.5,
      fileAllowanceMm: 0.8,
      plateThicknessMm: 12.0,
    };
    const res = calculateChainDrilling(input, 'mm');
    // tau = 0.6 * 580 = 348 MPa, web >= 1.5 mm, t = 12 mm -> F_web > 6264 N -> Hacksaw advice
    expect(res.webShearForceN).toBeGreaterThan(6000);
    expect(res.partingMethodTitle).toContain('Hacksaw');

    const dxf = buildChainDrillingDxf(input, res);
    expect(dxf).toContain('FINISH_LINE');
    expect(dxf).toContain('PASS1_ODD');
    expect(dxf).toContain('PASS2_EVEN');
    expect(dxf).toContain('CIRCLE');
    expect(dxf).toContain('EOF');

    const html = buildChainDrillingTemplateHtml(input, res, 'mm');
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('50.0 mm');
    expect(html).toContain('1:1 Chain Drilling Center-Punch Template');
  });

  it('emits closed-end stop lines, auto-landscape CSS for wide cuts, and oversize tiling warnings', () => {
    // 220 mm straight cut -> svgW = 244 mm (> 186 mm portrait, <= 270 mm landscape) -> auto-landscape
    const wideClosed = {
      ...createDefaultChainDrillingInput(4.0),
      cutMode: 'straight-cut' as const,
      endMode: 'closed-ends' as const,
      cutLengthMm: 220,
    };
    const wideRes = calculateChainDrilling(wideClosed, 'mm');
    const wideHtml = buildChainDrillingTemplateHtml(wideClosed, wideRes, 'mm');
    expect(wideHtml).toContain('size: landscape;');
    expect(wideHtml).toContain('Auto-Landscape Sheet');
    // Closed-end vertical stop line at x = marginMm + partW = 232.00
    expect(wideHtml).toContain('x1="232.00"');

    const wideDxf = buildChainDrillingDxf(wideClosed, wideRes);
    // Horizontal finish line + 2 closed-end stop lines on FINISH_LINE layer
    expect((wideDxf.match(/FINISH_LINE/g) ?? []).length).toBeGreaterThanOrEqual(4);

    // 320 mm straight cut -> svgW = 344 mm (> 270 mm) -> oversize poster/tiling warning
    const hugeCut = {
      ...createDefaultChainDrillingInput(4.0),
      cutMode: 'straight-cut' as const,
      endMode: 'open-ends' as const,
      cutLengthMm: 320,
    };
    const hugeHtml = buildChainDrillingTemplateHtml(hugeCut, calculateChainDrilling(hugeCut, 'mm'), 'mm');
    expect(hugeHtml).toContain('Oversize 1:1 Template');
    expect(hugeHtml).toContain('Poster / Tile at 100%');
  });

  it('computes exact circular-hole inscribed chord spacing, even closed-ring pass alternation, and DXF/HTML exports', () => {
    // Ø80 mm hole (R_fin = 40), d = 4.0 mm, a_file = 0.8 mm -> R_pitch = 40 - 2.8 = 37.2 mm
    // Min chord = d + w_min = 4.8 mm -> maxCount = floor(pi / asin(4.8 / (2 * 37.2))) = floor(48.66) = 48 (already even)
    // Exact chord pitch = 2 * 37.2 * sin(pi / 48) = 4.8660 mm -> web = 0.8660 mm
    const input = {
      ...createDefaultChainDrillingInput(4.0),
      cutMode: 'circular-hole' as const,
      circleDiaMm: 80.0,
      drillDiaMm: 4.0,
      minWebMm: 0.8,
      fileAllowanceMm: 0.8,
      plateThicknessMm: 2.0,
    };
    const res = calculateChainDrilling(input, 'mm');
    expect(res.valid).toBe(true);
    expect(res.pitchRadiusMm).toBeCloseTo(37.2, 2);
    expect(res.holeCount).toBe(48);
    expect(res.holeCount % 2).toBe(0);
    expect(res.pass1Count).toBe(24);
    expect(res.pass2Count).toBe(24);
    expect(res.actualPitchMm).toBeCloseTo(2 * 37.2 * Math.sin(Math.PI / 48), 2);
    expect(res.actualWebMm).toBeGreaterThanOrEqual(0.8);
    expect(res.holes[0].pass).not.toBe(res.holes[res.holes.length - 1].pass);

    const dxf = buildChainDrillingDxf(input, res);
    expect(dxf).toContain('FINISH_LINE');
    expect(dxf).toContain('CIRCLE');
    expect(dxf).toContain('PASS1_ODD');

    const html = buildChainDrillingTemplateHtml(input, res, 'mm');
    expect(html).toContain('1:1 Chain Drilling Center-Punch Template');
    expect(html).toContain('r="40.00"');
    expect(html).toContain('r="37.20"');
  });

  it('computes exact tangent-anchored oblong-slot chain drilling with guaranteed even pass alternation', () => {
    // 100 x 50 mm slot -> R_fin = 25, straight flat L_s = 50 mm
    // d = 4.0, a_file = 0.8 -> R_pitch = 22.2 mm
    const input = {
      ...createDefaultChainDrillingInput(4.0),
      cutMode: 'oblong-slot' as const,
      slotLengthMm: 100.0,
      slotWidthMm: 50.0,
      drillDiaMm: 4.0,
      minWebMm: 0.8,
      fileAllowanceMm: 0.8,
      plateThicknessMm: 2.5,
    };
    const res = calculateChainDrilling(input, 'mm');
    expect(res.valid).toBe(true);
    expect(res.pitchRadiusMm).toBeCloseTo(22.2, 2);
    expect(res.holeCount % 2).toBe(0);
    expect(res.pass1Count).toBe(res.pass2Count);
    expect(res.actualWebMm).toBeGreaterThanOrEqual(0.8);
    expect(res.holes[0].pass).not.toBe(res.holes[res.holes.length - 1].pass);

    const dxf = buildChainDrillingDxf(input, res);
    expect(dxf).toContain('ARC');
    expect(dxf).toContain('FINISH_LINE');
    const html = buildChainDrillingTemplateHtml(input, res, 'mm');
    expect(html).toContain('width="100.00" height="50.00" rx="25.00"');
    expect(html).toContain('50.0 mm');
  });
});
