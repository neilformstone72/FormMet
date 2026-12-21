import { describe, expect, it } from 'vitest';
import {
  buildCncPlasmaPartDxf,
  buildCncPlasmaPartHtml,
  calculateCncPlasmaTable,
  createDefaultCncPlasmaTableInput,
  PLASMA_UNIT_PRESETS,
} from '../cncPlasmaTableMath';
import {
  calculateToolMaking,
  createDefaultToolMakingInput,
  selectToolMakingTool,
  TOOL_MAKING_CATALOG,
} from '../toolMakingMath';

describe('cncPlasmaTableMath (Drop-On 600x600 CNC Plasma Table)', () => {
  it('snaps 600x600 cut travel to exact System-16 50mm pin grid inside a 1200x800 welding table', () => {
    const input = createDefaultCncPlasmaTableInput();
    const res = calculateCncPlasmaTable(input, 'mm');

    expect(res.locatorPinSpanXMm).toBe(750);
    expect(res.locatorPinSpanYMm).toBe(750);
    expect(res.gantryOuterFootprintXMm).toBe(786);
    expect(res.fitsOnWeldingTable).toBe(true);
    expect(res.waterTrayInnerWidthMm).toBe(650);
    expect(res.waterTrayInnerDepthMm).toBe(650);
    // 650 * 650 * 35 / 1e6 = 14.7875 L -> 14.8 L
    expect(res.waterVolumeLitres).toBeCloseTo(14.8, 1);
  });

  it('flags compressor shortfall and welding table overhang accurately', () => {
    const base = createDefaultCncPlasmaTableInput();
    const underAir = calculateCncPlasmaTable({
      ...base,
      plasmaUnitId: 'gys-45-ct',
      compressorFadLpm: 140,
      fixtureTableWidthMm: 720,
    });

    expect(underAir.fitsOnWeldingTable).toBe(false);
    expect(underAir.airHeadroomPct).toBeLessThan(0);
    expect(underAir.warnings.some((w) => w.includes('Compressor FAD'))).toBe(true);
    expect(underAir.warnings.some((w) => w.includes('exceeds welding table'))).toBe(true);
    expect(PLASMA_UNIT_PRESETS['gys-45-ct'].isNonHf).toBe(true);
    expect(PLASMA_UNIT_PRESETS['rtech-p50cnc'].isNonHf).toBe(true);
  });

  it('exports valid 1:1 DXF and HTML templates for locator foot, breakaway torch plate, and slat comb', () => {
    const input = createDefaultCncPlasmaTableInput();
    const res = calculateCncPlasmaTable(input, 'mm');

    const footDxf = buildCncPlasmaPartDxf(input, res, 'locator-foot');
    expect(footDxf).toContain('LOCATOR_PIN');
    expect(footDxf).toContain('MOUNT_HOLES');

    const torchDxf = buildCncPlasmaPartDxf(input, res, 'torch-breakaway-plate');
    expect(torchDxf).toContain('TORCH_CLAMP');
    expect(torchDxf).toContain('BREAKAWAY_MAGNETS');

    const combDxf = buildCncPlasmaPartDxf(input, res, 'slat-comb');
    expect(combDxf).toContain('SLAT_SLOTS');

    const html = buildCncPlasmaPartHtml(input, res, 'torch-breakaway-plate');
    expect(html).toContain('SCALE CHECK: 50.0 mm EXACT');
  });

  it('integrates into TOOL_MAKING_CATALOG right before the pinned CAD joke tool', () => {
    const idx = TOOL_MAKING_CATALOG.findIndex((t) => t.id === 'drop-on-cnc-plasma');
    expect(idx).toBe(TOOL_MAKING_CATALOG.length - 2);
    expect(TOOL_MAKING_CATALOG[TOOL_MAKING_CATALOG.length - 1].id).toBe('cardboard-cad-template');

    const selected = selectToolMakingTool(
      createDefaultToolMakingInput('mm'),
      'drop-on-cnc-plasma',
      'mm'
    );
    const tmRes = calculateToolMaking(selected, 'mm');
    expect(tmRes.toolId).toBe('drop-on-cnc-plasma');
    expect(tmRes.bom.length).toBeGreaterThanOrEqual(7);
    expect(tmRes.machiningOps.length).toBeGreaterThanOrEqual(5);
  });
});
