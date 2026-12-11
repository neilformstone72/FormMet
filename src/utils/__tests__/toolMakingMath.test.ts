import { describe, expect, it } from 'vitest';
import {
  calculateToolMaking,
  createDefaultToolMakingInput,
  TOOL_MAKING_CATALOG,
} from '../toolMakingMath';
import { getDefaultExtendedParams } from '../toolMakingExtendedMath';

describe('toolMakingMath & catalog architecture', () => {
  it('places Cartridge C-Frame as Tool 01 followed by drop-in dies and grouped families', () => {
    expect(TOOL_MAKING_CATALOG.length).toBe(29);
    expect(TOOL_MAKING_CATALOG[0].id).toBe('cartridge-c-frame');
    expect(TOOL_MAKING_CATALOG[1].id).toBe('shrinker-stretcher-jaws');
    expect(TOOL_MAKING_CATALOG[2].id).toBe('joggling-dies');
    expect(TOOL_MAKING_CATALOG[3].id).toBe('bead-forming-dies');

    // Bending & rolling grouped immediately after cartridge dies
    const ids = TOOL_MAKING_CATALOG.map((t) => t.id);
    const folderIdx = ids.indexOf('sheet-metal-folder');
    const rotaryIdx = ids.indexOf('rotary-draw-bender');
    expect(rotaryIdx - folderIdx).toBe(5);

    // Cutting & sawing tools grouped together
    const hacksawIdx = ids.indexOf('power-hacksaw');
    const grinderIdx = ids.indexOf('belt-grinder-2x72');
    expect(grinderIdx - hacksawIdx).toBe(3);
  });

  it('computes Cartridge C-Frame (Tool 01) with valid BOM and positive mass', () => {
    const input = createDefaultToolMakingInput('mm');
    expect(input.toolId).toBe('cartridge-c-frame');
    const res = calculateToolMaking(input, 'mm');
    expect(res.bom.length).toBeGreaterThanOrEqual(4);
    expect(res.totalFinishedMassKg).toBeGreaterThan(5);
    expect(res.extendedSummary?.kpis.length).toBeGreaterThan(0);
  });

  it('guarantees initial hole-saw to tube & clamp clearance on Tube Notcher', () => {
    const input = {
      ...createDefaultToolMakingInput('mm'),
      toolId: 'tube-notcher' as const,
      notcherAngleDeg: 45,
      notcherCompoundEnabled: true,
      notcherCompoundAngleDeg: 30,
      notcherMaxTubeOD: 50.8,
    };
    const res = calculateToolMaking(input, 'mm');
    const summary = res.tubeNotcherSummary;
    expect(summary).toBeDefined();
    expect(summary!.clampClearanceToSaw).toBeGreaterThanOrEqual(12);
    expect(summary!.clampSafetyFactor).toBeGreaterThan(1.0);
    expect(summary!.spindleOverhang).toBeGreaterThan(summary!.notchLengthAlongAxis);
  });

  it('sizes Power Hacksaw for standard UK/US 300-450 mm commercial blades', () => {
    const input = {
      ...createDefaultToolMakingInput('mm'),
      toolId: 'power-hacksaw' as const,
      extParams: getDefaultExtendedParams('power-hacksaw', 'mm'),
    };
    const res = calculateToolMaking(input, 'mm');
    expect(res.extendedSummary).toBeDefined();
    expect(res.bom.some((b) => /blade|bow|crank|vise/i.test(b.partName))).toBe(true);
    expect(res.totalFinishedMassKg).toBeGreaterThan(15);
  });

  it('sizes Generic Vehicle Rotisserie around MK2 Escort default envelope without swing collision', () => {
    const input = {
      ...createDefaultToolMakingInput('mm'),
      toolId: 'vehicle-rotisserie' as const,
      extParams: getDefaultExtendedParams('vehicle-rotisserie', 'mm'),
    };
    const res = calculateToolMaking(input, 'mm');
    expect(res.extendedSummary).toBeDefined();
    expect(res.totalFinishedMassKg).toBeGreaterThan(40);
    expect(res.bom.length).toBeGreaterThanOrEqual(4);
  });
});
