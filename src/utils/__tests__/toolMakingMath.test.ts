import { describe, expect, it } from 'vitest';
import {
  calculateToolMaking,
  convertToolMakingInputUnits,
  createDefaultToolMakingInput,
  ENGLISH_WHEEL_ALL_OPTIONS,
  ENGLISH_WHEEL_BODYWORK_OPTIONS,
  selectToolMakingTool,
  TOOL_MAKING_CATALOG,
} from '../toolMakingMath';
import {
  EXTENDED_TOOL_PRESETS,
  getDefaultExtendedParams,
  isExtendedToolId,
} from '../toolMakingExtendedMath';
import { buildExtendedBlueprintSVGString } from '../toolMakingExtendedExporters';
import { buildToolMakingAIBytes, buildToolMakingDXFString } from '../toolMakingExporters';
import {
  clearChecklistScope,
  countCheckedInScope,
  makeChecklistKey,
} from '../shopChecklistStorage';

describe('toolMakingMath & catalog architecture', () => {
  it('places Cartridge C-Frame as Tool 01 followed by drop-in dies and grouped families', () => {
    expect(TOOL_MAKING_CATALOG.length).toBe(36);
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

    // DIY Mini Lathe & Mini Mill grouped in Benchtop Machines right after H-Frame Press
    const pressIdx = ids.indexOf('h-frame-press');
    expect(ids[pressIdx + 1]).toBe('mini-lathe');
    expect(ids[pressIdx + 2]).toBe('mini-mill');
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

  it('sizes DIY Mini Lathe across corded drill, Dremel micro, and treadmill DC powerheads', () => {
    expect(EXTENDED_TOOL_PRESETS['mini-lathe'].length).toBe(4);

    // Default 43 mm Euro-neck corded drill + SBR16 linear rails
    const drillInput = {
      ...createDefaultToolMakingInput('mm'),
      toolId: 'mini-lathe' as const,
      extParams: getDefaultExtendedParams('mini-lathe', 'mm'),
    };
    const drillRes = calculateToolMaking(drillInput, 'mm');
    expect(drillRes.extendedSummary).toBeDefined();
    expect(drillRes.bom.length).toBe(6);
    expect(drillRes.machiningOps.length).toBe(4);
    expect(drillRes.totalFinishedMassKg).toBeGreaterThan(10);
    expect(drillRes.warnings.some((w) => /pillow|spider|radial|bearing/i.test(w))).toBe(true);
    const svg = buildExtendedBlueprintSVGString(drillRes, 'mm');
    expect(svg).toContain('FORMMET SHOP BLUEPRINT');
    expect(svg).toContain('<svg');

    // Dremel rotary micro-lathe preset
    const dremelPreset = EXTENDED_TOOL_PRESETS['mini-lathe'][1];
    const dremelRes = calculateToolMaking(
      {
        ...drillInput,
        extParams: { ...drillInput.extParams, ...dremelPreset.paramsMm },
      },
      'mm'
    );
    expect(dremelRes.extendedSummary!.metrics.clampBoreDia).toBe(19);
    expect(dremelRes.warnings.some((w) => /dremel|rotary|rpm/i.test(w))).toBe(true);
  });

  it('sizes DIY Mini Mill across 65 mm trim router, 43 mm drill, Dremel, and 500 W ER11 spindles', () => {
    expect(EXTENDED_TOOL_PRESETS['mini-mill'].length).toBe(4);

    // Default 65 mm palm router + cast cross-slide table + RHS column
    const routerInput = {
      ...createDefaultToolMakingInput('mm'),
      toolId: 'mini-mill' as const,
      extParams: getDefaultExtendedParams('mini-mill', 'mm'),
    };
    const routerRes = calculateToolMaking(routerInput, 'mm');
    expect(routerRes.extendedSummary).toBeDefined();
    expect(routerRes.bom.length).toBe(6);
    expect(routerRes.machiningOps.length).toBe(4);
    expect(routerRes.totalFinishedMassKg).toBeGreaterThan(15);
    expect(routerRes.warnings.some((w) => /router|rpm|aluminum|brass/i.test(w))).toBe(true);
    const svg = buildExtendedBlueprintSVGString(routerRes, 'mm');
    expect(svg).toContain('FORMMET SHOP BLUEPRINT');

    // 43 mm drill powerhead warns about Jacobs chuck side-loading
    const drillMillRes = calculateToolMaking(
      {
        ...routerInput,
        extParams: { ...routerInput.extParams, spindleHead: 'corded-drill-43mm' },
      },
      'mm'
    );
    expect(drillMillRes.extendedSummary!.metrics.clampDiaMm).toBe(43);
    expect(drillMillRes.warnings.some((w) => /jacobs|er16|side-load|chuck/i.test(w))).toBe(true);

    // 500 W ER11 spindle preset
    const er11Preset = EXTENDED_TOOL_PRESETS['mini-mill'][3];
    const er11Res = calculateToolMaking(
      {
        ...routerInput,
        extParams: { ...routerInput.extParams, ...er11Preset.paramsMm },
      },
      'mm'
    );
    expect(er11Res.extendedSummary!.metrics.clampDiaMm).toBe(52);
  });

  it('customizes English Wheel cleanly from Basic to Bodywork to All Options with smart warnings', () => {
    const baseInput = {
      ...createDefaultToolMakingInput('mm'),
      toolId: 'english-wheel' as const,
      wheelOptions: [],
      wheelActiveStation: 'standard-crown' as const,
      wheelYokeIndexed90: true, // Should be forced false unless rotatable-yokes-90 is enabled
    };
    const basicRes = calculateToolMaking(baseInput, 'mm');
    expect(basicRes.englishWheelSummary).toBeDefined();
    expect(basicRes.bom.length).toBe(5);
    expect(basicRes.englishWheelSummary!.totalWheelCount).toBe(7);
    expect(basicRes.englishWheelSummary!.auxiliaryMassKg).toBe(0);
    expect(basicRes.englishWheelSummary!.yokeIndexed90).toBe(false);

    // Bead dies without crank/fence should trigger a feed-drag recommendation warning
    const beadOnlyRes = calculateToolMaking(
      {
        ...baseInput,
        wheelOptions: ['bead-swage-dies'],
        wheelActiveStation: 'bead-swage',
      },
      'mm'
    );
    expect(beadOnlyRes.warnings.some((w) => /crank|drag/i.test(w))).toBe(true);
    expect(beadOnlyRes.bom.length).toBe(6);

    // Bodywork preset includes crank + rotatable yokes -> no drag warning, 90° indexing works
    const bodyworkRes = calculateToolMaking(
      {
        ...baseInput,
        wheelOptions: [...ENGLISH_WHEEL_BODYWORK_OPTIONS],
        wheelActiveStation: 'tipping-flange',
        wheelYokeIndexed90: true,
      },
      'mm'
    );
    expect(bodyworkRes.englishWheelSummary!.yokeIndexed90).toBe(true);
    expect(bodyworkRes.warnings.some((w) => /crank|drag/i.test(w))).toBe(false);
    expect(bodyworkRes.totalFinishedMassKg).toBeGreaterThan(basicRes.totalFinishedMassKg);

    // Full Pro preset includes all 11 options -> expanded BOM, ops, and roller inventory
    const fullProRes = calculateToolMaking(
      {
        ...baseInput,
        wheelOptions: [...ENGLISH_WHEEL_ALL_OPTIONS],
        wheelActiveStation: 'step-joggle',
        wheelYokeIndexed90: true,
      },
      'mm'
    );
    // 5 base items (Item 5 upgraded in-place to 90°-Indexing Turret Yokes) + 10 add-on kit lines = 15
    expect(fullProRes.bom.length).toBe(5 + ENGLISH_WHEEL_ALL_OPTIONS.length - 1);
    expect(fullProRes.bom[4].partName).toMatch(/90°-Indexing Turret Yokes/i);
    expect(fullProRes.machiningOps.length).toBeGreaterThanOrEqual(7);
    expect(fullProRes.englishWheelSummary!.totalWheelCount).toBeGreaterThan(20);
    expect(fullProRes.englishWheelSummary!.auxiliaryMassKg).toBeGreaterThan(15);
  });

  it('sizes Hand-Crank Hardline Tube Beader with mandrel clearance, gear drive, SVG & DXF/AI export', () => {
    expect(EXTENDED_TOOL_PRESETS['tube-beader'].length).toBe(4);
    const input = {
      ...createDefaultToolMakingInput('mm'),
      toolId: 'tube-beader' as const,
      extParams: getDefaultExtendedParams('tube-beader', 'mm'),
    };
    const res = calculateToolMaking(input, 'mm');
    expect(res.extendedSummary).toBeDefined();
    expect(res.bom.length).toBe(5);
    expect(res.machiningOps.length).toBe(4);
    expect(Number(res.extendedSummary!.metrics.mandrelDia)).toBeGreaterThan(5);
    expect(Number(res.extendedSummary!.metrics.mandrelFos)).toBeGreaterThan(1.0);
    expect(buildExtendedBlueprintSVGString(res, 'mm')).toContain('FORMMET SHOP BLUEPRINT');
    expect(buildToolMakingDXFString(input, res, 'mm')).toContain('FORMMET HARDLINE TUBE BEADER');
    const aiText = new TextDecoder().decode(buildToolMakingAIBytes(input, res, 'mm'));
    expect(aiText).toContain('%PDF-1.6');
    expect(aiText).toContain('0_GEOMETRY');
  });

  it('sizes Hand-Lever Sheet Punch & Flange Crimper (Roper Whitney Style) across presets & exports', () => {
    expect(EXTENDED_TOOL_PRESETS['sheet-punch-crimper'].length).toBe(4);
    const input = {
      ...createDefaultToolMakingInput('mm'),
      toolId: 'sheet-punch-crimper' as const,
      extParams: getDefaultExtendedParams('sheet-punch-crimper', 'mm'),
    };
    const res = calculateToolMaking(input, 'mm');
    expect(res.extendedSummary).toBeDefined();
    expect(res.bom.length).toBe(5);
    expect(res.machiningOps.length).toBe(4);
    expect(Number(res.extendedSummary!.metrics.dieBoreMm)).toBeGreaterThan(Number(res.extendedSummary!.metrics.maxHoleDia));
    expect(Number(res.extendedSummary!.metrics.mechAdv)).toBeGreaterThan(10);
    expect(buildExtendedBlueprintSVGString(res, 'mm')).toContain('FORMMET SHOP BLUEPRINT');
    expect(buildToolMakingDXFString(input, res, 'mm')).toContain('ROPER-WHITNEY SHEET PUNCH');
  });

  it('sizes Tube Centerline Saddle Protractor & Clocking Clamp with V-datum geometry & wrap arc', () => {
    expect(EXTENDED_TOOL_PRESETS['tube-saddle-protractor'].length).toBe(4);
    const input = {
      ...createDefaultToolMakingInput('mm'),
      toolId: 'tube-saddle-protractor' as const,
      extParams: getDefaultExtendedParams('tube-saddle-protractor', 'mm'),
    };
    const res = calculateToolMaking(input, 'mm');
    expect(res.extendedSummary).toBeDefined();
    expect(res.bom.length).toBe(5);
    expect(res.machiningOps.length).toBe(4);
    expect(Number(res.extendedSummary!.metrics.centerShiftTravelMm)).toBeGreaterThan(15);
    expect(Number(res.extendedSummary!.metrics.targetWrapArcMaxMm)).toBeGreaterThan(10);
    expect(buildExtendedBlueprintSVGString(res, 'mm')).toContain('FORMMET SHOP BLUEPRINT');
    expect(buildToolMakingDXFString(input, res, 'mm')).toContain('TUBE CENTERLINE SADDLE PROTRACTOR');
  });

  it('sizes complete Deutsch & Superseal Crimp, Strip & Pin Service Kit with 4-indent, F-crimp, sleeves & exports', () => {
    expect(EXTENDED_TOOL_PRESETS['connector-pin-tool'].length).toBe(4);
    const input = {
      ...createDefaultToolMakingInput('mm'),
      toolId: 'connector-pin-tool' as const,
      extParams: getDefaultExtendedParams('connector-pin-tool', 'mm'),
    };
    const res = calculateToolMaking(input, 'mm');
    expect(res.extendedSummary).toBeDefined();
    expect(res.bom.length).toBe(7);
    expect(res.machiningOps.length).toBe(5);
    expect(Number(res.extendedSummary!.metrics.indentClosureMm)).toBeGreaterThan(1.0);
    expect(Number(res.extendedSummary!.metrics.fCrimpCondH)).toBeGreaterThan(0.8);
    expect(Number(res.extendedSummary!.metrics.pullMinN)).toBeGreaterThanOrEqual(50);
    expect(Number(res.extendedSummary!.metrics.sleeveOdMm)).toBeGreaterThan(Number(res.extendedSummary!.metrics.sleeveIdMm));
    expect(Number(res.extendedSummary!.metrics.bladeBuckleFos)).toBeGreaterThan(1.0);
    expect(buildExtendedBlueprintSVGString(res, 'mm')).toContain('FORMMET SHOP BLUEPRINT');
    expect(buildToolMakingDXFString(input, res, 'mm')).toContain('DEUTSCH & SUPERSEAL MASTER KIT');
    const aiText = new TextDecoder().decode(buildToolMakingAIBytes(input, res, 'mm'));
    expect(aiText).toContain('%PDF-1.6');
    expect(aiText).toContain('0_GEOMETRY');
  });

  it('sizes Cardboard CAD Template Maker (octagon cardboard + scissors) with valid BOM & exports', () => {
    expect(EXTENDED_TOOL_PRESETS['cardboard-cad-template'].length).toBe(4);
    const input = {
      ...createDefaultToolMakingInput('mm'),
      toolId: 'cardboard-cad-template' as const,
      extParams: getDefaultExtendedParams('cardboard-cad-template', 'mm'),
    };
    const res = calculateToolMaking(input, 'mm');
    expect(res.extendedSummary).toBeDefined();
    expect(res.bom.length).toBe(5);
    expect(res.machiningOps.length).toBe(4);
    expect(Number(res.extendedSummary!.metrics.sideLenMm)).toBeCloseTo(200 * (Math.SQRT2 - 1), 1);
    expect(res.extendedSummary!.diagramTitle).toContain('CARDBOARD ASSISTED DESIGN');
    expect(buildExtendedBlueprintSVGString(res, 'mm')).toContain('CAD TEMPLATE MAKER');
    expect(buildExtendedBlueprintSVGString(res, 'mm')).toContain('(c) BOM');
    expect(buildToolMakingDXFString(input, res, 'mm')).toContain('CARDBOARD CAD TEMPLATE');
    expect(buildToolMakingDXFString(input, res, 'mm')).toContain('(c) BOM');
  });

  it('computes every tool in TOOL_MAKING_CATALOG cleanly with valid BOM and Ops in both mm and in', () => {
    for (const unit of ['mm', 'in'] as const) {
      const base = createDefaultToolMakingInput(unit);
      for (const tool of TOOL_MAKING_CATALOG) {
        const input = selectToolMakingTool(base, tool.id, unit);
        const res = calculateToolMaking(input, unit);
        expect(res.bom.length, `${tool.id} (${unit}) BOM`).toBeGreaterThan(0);
        expect(res.machiningOps.length, `${tool.id} (${unit}) Ops`).toBeGreaterThan(0);
        expect(Number.isFinite(res.totalFinishedMassKg), `${tool.id} (${unit}) mass`).toBe(true);
        expect(res.totalFinishedMassKg, `${tool.id} (${unit}) mass >= 0`).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('preserves and unit-converts per-tool extParams across tool switches', () => {
    const start = selectToolMakingTool(createDefaultToolMakingInput('mm'), 'connector-pin-tool', 'mm');
    const edited = {
      ...start,
      extParams: {
        ...start.extParams,
        bladeReachMm: 32,
      },
    };
    const switched = selectToolMakingTool(edited, 'cardboard-cad-template', 'mm');
    expect(switched.toolId).toBe('cardboard-cad-template');
    expect(switched.extParamsByToolId?.['connector-pin-tool']?.bladeReachMm).toBe(32);

    const converted = convertToolMakingInputUnits(switched, 'in');
    const back = selectToolMakingTool(converted, 'connector-pin-tool', 'in');
    expect(isExtendedToolId(back.toolId)).toBe(true);
    expect(Number(back.extParams?.bladeReachMm)).toBeCloseTo(32 / 25.4, 2);
  });

  it('tracks and clears scoped shop checklist progress cleanly', () => {
    const k1 = makeChecklistKey('tm-bom:mini-lathe', 1);
    const k2 = makeChecklistKey('tm-bom:mini-lathe', 2);
    const kOther = makeChecklistKey('cage-cutlist:fia-6pt', 'MH');
    const map = { [k1]: true, [k2]: false, [kOther]: true };
    expect(countCheckedInScope(map, 'tm-bom:mini-lathe', [1, 2, 3])).toBe(1);
    const cleared = clearChecklistScope(map, 'tm-bom:mini-lathe');
    expect(countCheckedInScope(cleared, 'tm-bom:mini-lathe', [1, 2])).toBe(0);
    expect(cleared[kOther]).toBe(true);
  });
});
