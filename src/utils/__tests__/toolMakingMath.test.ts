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
    expect(TOOL_MAKING_CATALOG.length).toBe(46);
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

    // DIY Mini Lathe, Mini Mill, Welded Benchtop Vertical Mill & Fixed-Bridge CNC Mill grouped right after H-Frame Press
    const pressIdx = ids.indexOf('h-frame-press');
    expect(ids[pressIdx + 1]).toBe('mini-lathe');
    expect(ids[pressIdx + 2]).toBe('mini-mill');
    expect(ids[pressIdx + 3]).toBe('benchtop-vertical-mill');
    expect(ids[pressIdx + 4]).toBe('fixed-bridge-cnc-mill');

    // CAD joke always stays last on the list
    expect(TOOL_MAKING_CATALOG[TOOL_MAKING_CATALOG.length - 1].id).toBe('cardboard-cad-template');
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

  it('sizes Welded Benchtop Vertical Mill (Zero-Lathe · DAEDALUS 600W · HE30) with exact SHS stiffness, cutting physics & exports', () => {
    expect(EXTENDED_TOOL_PRESETS['benchtop-vertical-mill'].length).toBe(5);
    const input = {
      ...createDefaultToolMakingInput('mm'),
      toolId: 'benchtop-vertical-mill' as const,
      extParams: getDefaultExtendedParams('benchtop-vertical-mill', 'mm'),
    };
    const res = calculateToolMaking(input, 'mm');
    expect(res.extendedSummary).toBeDefined();
    expect(res.bom.length).toBe(8);
    expect(res.machiningOps.length).toBe(5);
    const m = res.extendedSummary!.metrics;
    // Exact SHS I = (80^4 - 68^4) / 12 = 1,631,552 mm^4
    expect(Number(m.colI_mm4)).toBe(1631552);
    // Exact stiffness vs Ø25x2 round drill-stand pipe (9628.2 mm^4) = 169.5x
    expect(Number(m.stiffnessVsDrillStand)).toBeCloseTo(169.5, 1);
    // Exact Vc = pi * 6 * 9000 / 1000 = 169.6 m/min
    expect(Number(m.vcMMin)).toBeCloseTo(169.6, 1);
    // Exact chip load fz = 220 / (9000 * 1) = 0.0244 mm/tooth
    expect(Number(m.chipLoadMm)).toBeCloseTo(0.0244, 4);
    // Exact manual crank speed = 220 / 2.0 = 110.0 RPM (1.83 turns/sec)
    expect(Number(m.manualCrankRpm)).toBeCloseTo(110.0, 1);
    expect(Number(m.manualCrankHz)).toBeCloseTo(1.83, 2);
    // Exact MRR = 1.0 * 2.0 * 220 = 440 mm^3/min; Pc = 440 * 800 / 60000 = 5.9 W
    expect(Number(m.mrrMm3Min)).toBeCloseTo(440.0, 1);
    expect(Number(m.netCutPowerW)).toBeCloseTo(5.9, 1);
    // UK 230V PSU switch warning + uncoated carbide aluminium warning present
    expect(res.warnings.some((w) => /220 V|S-600W-48/i.test(w))).toBe(true);
    expect(res.warnings.some((w) => /TiAlN|uncoated/i.test(w))).toBe(true);

    // Mild steel on high-RPM DAEDALUS should flag high-RPM steel burn warning
    const steelWarnRes = calculateToolMaking(
      {
        ...input,
        extParams: { ...input.extParams, workpieceAlloy: 'mild-steel', spindleRpm: 9000 },
      },
      'mm'
    );
    expect(steelWarnRes.warnings.some((w) => /mild steel|burn|ER20/i.test(w))).toBe(true);

    // 400 W 48 V DC 3-wire BLDC ER16 (Ø2-3/16" = 55.6 mm, Mach3 + LCD readout) option
    const bldc400Res = calculateToolMaking(
      {
        ...input,
        extParams: {
          ...input.extParams,
          spindleType: 'bldc-400w-er16',
        },
      },
      'mm'
    );
    expect(bldc400Res.extendedSummary!.metrics.clampDiaMm).toBeCloseTo(55.6, 1);
    expect(bldc400Res.extendedSummary!.metrics.spindlePowerW).toBe(400);
    expect(bldc400Res.warnings.some((w) => /55\.56|2-3\/16|3-wire|caliper/i.test(w))).toBe(true);

    // Exports (Blueprint SVG, DXF, AI PDF)
    expect(buildExtendedBlueprintSVGString(res, 'mm')).toContain('WELDED BENCHTOP VERTICAL MILL');
    expect(buildToolMakingDXFString(input, res, 'mm')).toContain('FORMMET WELDED BENCHTOP VERTICAL MILL');
    const aiText = new TextDecoder().decode(buildToolMakingAIBytes(input, res, 'mm'));
    expect(aiText).toContain('%PDF-1.6');
    expect(aiText).toContain('0_GEOMETRY');
  });

  it('sizes Fixed-Bridge CNC Mill around RATTMMOTOR 2.2 kW ER20 (round & square) and 400 W ER16 spindles with exact maths & exports', () => {
    expect(EXTENDED_TOOL_PRESETS['fixed-bridge-cnc-mill'].length).toBe(3);

    const input = {
      ...createDefaultToolMakingInput('mm'),
      toolId: 'fixed-bridge-cnc-mill' as const,
      extParams: getDefaultExtendedParams('fixed-bridge-cnc-mill', 'mm'),
    };
    const res = calculateToolMaking(input, 'mm');
    expect(res.extendedSummary).toBeDefined();
    expect(res.bom.length).toBe(8);
    expect(res.machiningOps.length).toBe(5);
    const m = res.extendedSummary!.metrics;
    expect(m.spindlePowerW).toBe(2200);
    expect(Number(m.ratedTorqueNm)).toBeCloseTo(0.875, 3);
    expect(Number(m.bridgeDefl100NMm)).toBeGreaterThan(0);
    expect(Number.isFinite(Number(m.bridgeDefl100NMm))).toBe(true);
    expect(Number(m.criticalRpm)).toBeGreaterThan(1000);
    expect(res.totalFinishedMassKg).toBeGreaterThan(60);
    expect(res.warnings.some((w) => /VERIFY SPINDLE DIMENSIONS/i.test(w))).toBe(true);

    // Square-flange 2.2 kW variant
    const squareRes = calculateToolMaking(
      {
        ...input,
        extParams: { ...input.extParams, spindlePackage: 'rattmmotor-2200w-er20-square' },
      },
      'mm'
    );
    expect(squareRes.extendedSummary!.metrics.mountStyle).toBe('square-flange');
    expect(squareRes.warnings.some((w) => /square-flange/i.test(w))).toBe(true);

    // Compact 400 W 48 V ER16 BLDC variant
    const bldcRes = calculateToolMaking(
      {
        ...input,
        extParams: { ...input.extParams, spindlePackage: 'bldc-400w-er16' },
      },
      'mm'
    );
    expect(Number(bldcRes.extendedSummary!.metrics.clampDiaMm)).toBeCloseTo(55.6, 1);
    expect(bldcRes.extendedSummary!.metrics.spindlePowerW).toBe(400);
    expect(bldcRes.warnings.some((w) => /55\.56|2-3\/16|caliper/i.test(w))).toBe(true);

    // Exports (Blueprint SVG, DXF, AI PDF)
    expect(buildExtendedBlueprintSVGString(res, 'mm')).toContain('FIXED-BRIDGE CNC MILL');
    const dxf = buildToolMakingDXFString(input, res, 'mm');
    expect(dxf).toContain('FORMMET FIXED-BRIDGE CNC MILL');
    const squareDxf = buildToolMakingDXFString(
      { ...input, extParams: { ...input.extParams, spindlePackage: 'rattmmotor-2200w-er20-square' } },
      squareRes,
      'mm'
    );
    expect(squareDxf).toContain('VERIFY BOLT PATTERN');
    const aiText = new TextDecoder().decode(buildToolMakingAIBytes(input, res, 'mm'));
    expect(aiText).toContain('%PDF-1.6');
    expect(aiText).toContain('0_GEOMETRY');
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

  it('sizes Matched Compound-Lever Hand Seamers across 3-pc & twin sets, thin-gauge math & exports', () => {
    expect(EXTENDED_TOOL_PRESETS['matched-bending-seamers'].length).toBe(4);
    const input = {
      ...createDefaultToolMakingInput('mm'),
      toolId: 'matched-bending-seamers' as const,
      extParams: getDefaultExtendedParams('matched-bending-seamers', 'mm'),
    };
    const res = calculateToolMaking(input, 'mm');
    expect(res.extendedSummary).toBeDefined();
    expect(res.bom.length).toBe(5);
    expect(res.machiningOps.length).toBe(4);
    expect(Number(res.extendedSummary!.metrics.toolCount)).toBe(3);
    expect(Number(res.extendedSummary!.metrics.mechAdv)).toBeGreaterThanOrEqual(6.5);
    expect(Number(res.extendedSummary!.metrics.pinFos)).toBeGreaterThan(1.0);
    // Verify plastic hinge moment formula: 1.35 * 200 * 75 * 1.2^2 / 4 = 7290 N·mm
    expect(Number(res.extendedSummary!.metrics.bendMomentNmm)).toBe(7290);
    expect(Number(res.extendedSummary!.metrics.springbackDeg)).toBeGreaterThan(1.2);
    expect(buildExtendedBlueprintSVGString(res, 'mm')).toContain('FORMMET SHOP BLUEPRINT');
    expect(buildToolMakingDXFString(input, res, 'mm')).toContain('MATCHED COMPOUND HAND SEAMERS');

    // Twin matched straight pair preset check
    const twinInput = {
      ...input,
      extParams: {
        ...input.extParams,
        setConfig: 'twin-matched-straight-pair',
      },
    };
    const twinRes = calculateToolMaking(twinInput, 'mm');
    expect(Number(twinRes.extendedSummary!.metrics.toolCount)).toBe(2);
  });

  it('sizes Coachbuilding Panel-Beating Slappers, Spoons & Dollies with spring whip, dolly inertia & exports', () => {
    expect(EXTENDED_TOOL_PRESETS['panel-slappers-dollies'].length).toBe(4);
    const input = {
      ...createDefaultToolMakingInput('mm'),
      toolId: 'panel-slappers-dollies' as const,
      extParams: getDefaultExtendedParams('panel-slappers-dollies', 'mm'),
    };
    const res = calculateToolMaking(input, 'mm');
    expect(res.extendedSummary).toBeDefined();
    expect(res.bom.length).toBe(5);
    expect(res.machiningOps.length).toBe(4);
    expect(Number(res.extendedSummary!.metrics.slapperCount)).toBe(2);
    expect(Number(res.extendedSummary!.metrics.dollyCount)).toBe(3);
    expect(Number(res.extendedSummary!.metrics.modalWhipHz)).toBeGreaterThan(25);
    expect(Number(res.extendedSummary!.metrics.primaryDollyKg)).toBeCloseTo(1.67, 1);
    expect(Number(res.extendedSummary!.metrics.inertiaRatio)).toBeGreaterThan(2.2);
    expect(buildExtendedBlueprintSVGString(res, 'mm')).toContain('FORMMET SHOP BLUEPRINT');
    expect(buildToolMakingDXFString(input, res, 'mm')).toContain('COACHBUILDING SLAPPERS & DOLLIES');
  });

  it('sizes Compound Cleco & Edge-Grip Bodywork Pliers across spring loads, fork slots & exports', () => {
    expect(EXTENDED_TOOL_PRESETS['cleco-edge-pliers'].length).toBe(4);
    const input = {
      ...createDefaultToolMakingInput('mm'),
      toolId: 'cleco-edge-pliers' as const,
      extParams: getDefaultExtendedParams('cleco-edge-pliers', 'mm'),
    };
    const res = calculateToolMaking(input, 'mm');
    expect(res.extendedSummary).toBeDefined();
    expect(res.bom.length).toBe(5);
    expect(res.machiningOps.length).toBe(4);
    expect(Number(res.extendedSummary!.metrics.toolCount)).toBe(2);
    expect(Number(res.extendedSummary!.metrics.springForceN)).toBe(145);
    expect(Number(res.extendedSummary!.metrics.mechAdv)).toBeGreaterThanOrEqual(2.6);
    expect(Number(res.extendedSummary!.metrics.handSqueezeN)).toBeLessThan(80);
    expect(Number(res.extendedSummary!.metrics.pinFos)).toBeGreaterThan(2.0);
    expect(buildExtendedBlueprintSVGString(res, 'mm')).toContain('FORMMET SHOP BLUEPRINT');
    expect(buildToolMakingDXFString(input, res, 'mm')).toContain('COMPOUND CLECO & EDGE-GRIP PLIERS');
  });

  it('sizes Sheet-Metal Fluting & Curved-Flange Shrinking Pliers with exact parabolic tuck math & exports', () => {
    expect(EXTENDED_TOOL_PRESETS['fluting-shrinking-pliers'].length).toBe(4);
    const input = {
      ...createDefaultToolMakingInput('mm'),
      toolId: 'fluting-shrinking-pliers' as const,
      extParams: getDefaultExtendedParams('fluting-shrinking-pliers', 'mm'),
    };
    const res = calculateToolMaking(input, 'mm');
    expect(res.extendedSummary).toBeDefined();
    expect(res.bom.length).toBe(5);
    expect(res.machiningOps.length).toBe(4);
    expect(Number(res.extendedSummary!.metrics.toolCount)).toBe(2);
    // Exact strain = 18 / 160 * 100 = 11.25%; shrink = 16 * 18 / 160 = 1.8 mm; tuck = sqrt(3*16*1.8/8) = 3.29 mm
    expect(Number(res.extendedSummary!.metrics.flangeStrainPct)).toBeCloseTo(11.25, 2);
    expect(Number(res.extendedSummary!.metrics.shrinkPerFluteMm)).toBeCloseTo(1.8, 2);
    expect(Number(res.extendedSummary!.metrics.fluteDepthMm)).toBeCloseTo(3.29, 2);
    expect(Number(res.extendedSummary!.metrics.pinFos)).toBeGreaterThan(1.5);
    expect(buildExtendedBlueprintSVGString(res, 'mm')).toContain('FORMMET SHOP BLUEPRINT');
    expect(buildToolMakingDXFString(input, res, 'mm')).toContain('FLUTING & CURVED-FLANGE SHRINKING PLIERS');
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
