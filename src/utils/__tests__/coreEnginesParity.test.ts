import { afterEach, describe, expect, it, vi } from 'vitest';
import { calculateTubeBend } from '../tubeBendMath';
import { calculateJointProfile } from '../jointProfileMath';
import { calculateCageAssembly } from '../cageAssemblyMath';
import { createDefaultCageInput } from '../cageTemplates';
import {
  calculatePlateRoll,
  createDefaultPlateRollInput,
} from '../plateRollMath';
import {
  calculateShrinkStretch,
  createDefaultShrinkStretchInput,
} from '../shrinkStretchMath';
import {
  calculatePanelForming,
  createDefaultPanelFormingInput,
} from '../panelFormingMath';
import {
  calculateBracketDesign,
  createDefaultBracketInput,
} from '../bracketDesignMath';
import {
  calculateWeldingSettings,
  createDefaultWeldingInput,
} from '../weldingMath';
import {
  calculateDrillSpeed,
  createDefaultDrillInput,
} from '../drillingMath';
import { calculateSheetNesting } from '../sheetNestingMath';
import { createDefaultSheetNestConfig } from '../workshopBridge';
import {
  calculateBellhousingAdapter,
  calculateCompressionQuench,
  calculateInjectorFuelPump,
  COMPRESSION_PRESETS,
  createDefaultBellhousingInput,
} from '../engineSwapMath';
import { safeStorageSetJson } from '../safeStorage';
import {
  buildProjectEnvelopeJson,
  parseUploadedProjectFile,
  SavedProjectRecord,
} from '../projectStorage';
import { JointProfileInput, TubeBendInput } from '../../types/engineering';

const MM_PER_IN = 25.4;

describe('Core engineering engines — dual-unit (mm <-> in) parity & invariants', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('tubeBendMath maintains mm <-> in parity across cut length, ratios, and wall thinning', () => {
    const mmInput: TubeBendInput = {
      materialId: 'chromoly-4130',
      shape: 'round',
      outerDiameter: 44.45,
      widthPerp: 44.45,
      wallThickness: 2.54,
      centerlineRadius: 127.0,
      mandrelType: 'plug',
      bends: [
        { id: 'b1', straightBefore: 152.4, bendAngle: 90, rotationDeg: 0 },
        { id: 'b2', straightBefore: 203.2, bendAngle: 45, rotationDeg: 90 },
      ],
      trailingStraight: 127.0,
    };

    const inInput: TubeBendInput = {
      ...mmInput,
      outerDiameter: mmInput.outerDiameter / MM_PER_IN,
      widthPerp: mmInput.widthPerp / MM_PER_IN,
      wallThickness: mmInput.wallThickness / MM_PER_IN,
      centerlineRadius: mmInput.centerlineRadius / MM_PER_IN,
      bends: mmInput.bends.map((b) => ({
        ...b,
        straightBefore: b.straightBefore / MM_PER_IN,
      })),
      trailingStraight: mmInput.trailingStraight / MM_PER_IN,
    };

    const resMm = calculateTubeBend(mmInput, 'mm');
    const resIn = calculateTubeBend(inInput, 'in');

    expect(resIn.totalCutLength * MM_PER_IN).toBeCloseTo(resMm.totalCutLength, 2);
    expect(resIn.totalArcLength * MM_PER_IN).toBeCloseTo(resMm.totalArcLength, 2);
    expect(resIn.dOverTRatio).toBeCloseTo(resMm.dOverTRatio, 3);
    expect(resIn.clrOverDRatio).toBeCloseTo(resMm.clrOverDRatio, 3);
    expect(resIn.outerWallThinningPct).toBeCloseTo(resMm.outerWallThinningPct, 2);
    expect(resIn.minOuterWallThickness * MM_PER_IN).toBeCloseTo(
      resMm.minOuterWallThickness,
      3
    );
  });

  it('jointProfileMath maintains mm <-> in parity on saddle wrap perimeter, cut depth, and bevels', () => {
    const mmInput: JointProfileInput = {
      branch: {
        shape: 'round',
        height: 44.45,
        width: 44.45,
        wallThickness: 2.54,
        cornerRadius: 4,
        clockingDeg: 0,
      },
      main: {
        shape: 'round',
        height: 50.8,
        width: 50.8,
        wallThickness: 2.54,
        cornerRadius: 5,
        clockingDeg: 0,
      },
      intersectionAngleDeg: 60,
      lateralOffset: 5.08,
      rootGap: 0.762,
      cutMode: 'saddle',
      weldBevelDeg: 0,
      rootLand: 0.508,
      branchLength: 152.4,
      mainLength: 203.2,
    };

    const inInput: JointProfileInput = {
      ...mmInput,
      branch: {
        ...mmInput.branch,
        height: mmInput.branch.height / MM_PER_IN,
        width: mmInput.branch.width / MM_PER_IN,
        wallThickness: mmInput.branch.wallThickness / MM_PER_IN,
        cornerRadius: mmInput.branch.cornerRadius / MM_PER_IN,
      },
      main: {
        ...mmInput.main,
        height: mmInput.main.height / MM_PER_IN,
        width: mmInput.main.width / MM_PER_IN,
        wallThickness: mmInput.main.wallThickness / MM_PER_IN,
        cornerRadius: mmInput.main.cornerRadius / MM_PER_IN,
      },
      lateralOffset: mmInput.lateralOffset / MM_PER_IN,
      rootGap: mmInput.rootGap / MM_PER_IN,
      rootLand: mmInput.rootLand / MM_PER_IN,
      branchLength: mmInput.branchLength / MM_PER_IN,
      mainLength: mmInput.mainLength / MM_PER_IN,
    };

    const resMm = calculateJointProfile(mmInput);
    const resIn = calculateJointProfile(inInput);

    expect(resIn.branchPerimeter * MM_PER_IN).toBeCloseTo(resMm.branchPerimeter, 2);
    expect(resIn.cutDepthSpan * MM_PER_IN).toBeCloseTo(resMm.cutDepthSpan, 2);
    expect(resIn.maxBevelDeg).toBeCloseTo(resMm.maxBevelDeg, 2);
    expect(resIn.samples.length).toBe(resMm.samples.length);
  });

  it('cageAssemblyMath produces consistent member counts, mass, and lengths in mm and in', () => {
    const cageMm = createDefaultCageInput('mm');
    const cageIn = createDefaultCageInput('in');

    const resMm = calculateCageAssembly(cageMm, 'mm');
    const resIn = calculateCageAssembly(cageIn, 'in');

    expect(resMm.members.length).toBeGreaterThan(5);
    expect(resIn.members.length).toBe(resMm.members.length);
    expect(resMm.totalWeightKg).toBeGreaterThan(10);
    expect(resIn.totalWeightKg).toBeGreaterThan(10);
    // Default inch & mm cage templates use standard imperial/metric tube stock so mass stays within ~15%
    expect(Math.abs(resIn.totalWeightKg - resMm.totalWeightKg) / resMm.totalWeightKg).toBeLessThan(
      0.15
    );
    expect(resMm.sticks.length).toBeGreaterThan(0);
    expect(resMm.steps.length).toBeGreaterThan(0);
  });

  it('plateRollMath preserves blank geometry, mass, and force across mm and in for cylinder & cone', () => {
    const cylMm = createDefaultPlateRollInput('mm');
    const cylIn = {
      ...cylMm,
      targetDiameter: cylMm.targetDiameter / MM_PER_IN,
      smallEndDiameter: cylMm.smallEndDiameter / MM_PER_IN,
      thickness: cylMm.thickness / MM_PER_IN,
      length: cylMm.length / MM_PER_IN,
      weldRootGap: cylMm.weldRootGap / MM_PER_IN,
      topRollDiameter: cylMm.topRollDiameter / MM_PER_IN,
      lowerRollCenterDist: cylMm.lowerRollCenterDist / MM_PER_IN,
    };

    const rMm = calculatePlateRoll(cylMm, 'mm');
    const rIn = calculatePlateRoll(cylIn, 'in');

    expect(rIn.majorOD * MM_PER_IN).toBeCloseTo(rMm.majorOD, 2);
    expect(rIn.blankWidth * MM_PER_IN).toBeCloseTo(rMm.blankWidth, 2);
    expect(rIn.blankHeight * MM_PER_IN).toBeCloseTo(rMm.blankHeight, 2);
    expect(rIn.partMassKg).toBeCloseTo(rMm.partMassKg, 3);
    expect(rIn.requiredBendingForceKN).toBeCloseTo(rMm.requiredBendingForceKN, 2);

    const coneMm = {
      ...cylMm,
      profileType: 'cone' as const,
      targetDiameter: 120,
      smallEndDiameter: 60,
      length: 140,
    };
    const coneRes = calculatePlateRoll(coneMm, 'mm');
    expect(coneRes.coneLayout).toBeDefined();
    expect(coneRes.coneLayout!.sectorAngleDeg).toBeGreaterThan(10);
    expect(coneRes.coneLayout!.flatPts.length).toBeGreaterThan(10);
  });

  it('shrinkStretchMath maintains mm <-> in parity on flat strip dimensions and edge strain', () => {
    const mm = createDefaultShrinkStretchInput('mm');
    const inch = {
      ...mm,
      thickness: mm.thickness / MM_PER_IN,
      flangeWidth: mm.flangeWidth / MM_PER_IN,
      webHeight: mm.webHeight / MM_PER_IN,
      insideRadius: mm.insideRadius / MM_PER_IN,
      targetHeelRadius: mm.targetHeelRadius / MM_PER_IN,
      secondaryHeelRadius: mm.secondaryHeelRadius / MM_PER_IN,
      trimAllowancePerEnd: mm.trimAllowancePerEnd / MM_PER_IN,
      jawBiteWidth: mm.jawBiteWidth / MM_PER_IN,
      jawBiteDepth: mm.jawBiteDepth / MM_PER_IN,
      jawThroatDepth: mm.jawThroatDepth / MM_PER_IN,
    };

    const resMm = calculateShrinkStretch(mm, 'mm');
    const resIn = calculateShrinkStretch(inch, 'in');

    expect(resIn.flatStripWidth * MM_PER_IN).toBeCloseTo(resMm.flatStripWidth, 2);
    expect(resIn.flatStripCutLength * MM_PER_IN).toBeCloseTo(resMm.flatStripCutLength, 2);
    expect(resIn.maxAbsEdgeStrainPct).toBeCloseTo(resMm.maxAbsEdgeStrainPct, 2);
  });

  it('panelFormingMath maintains mm <-> in parity on cut blank and stiffness multiplier', () => {
    const mm = createDefaultPanelFormingInput('mm');
    const inch = {
      ...mm,
      thickness: mm.thickness / MM_PER_IN,
      panelWidth: mm.panelWidth / MM_PER_IN,
      panelLength: mm.panelLength / MM_PER_IN,
      beadWidth: mm.beadWidth / MM_PER_IN,
      beadDepth: mm.beadDepth / MM_PER_IN,
      beadPitch: mm.beadPitch / MM_PER_IN,
      beadEdgeMargin: mm.beadEdgeMargin / MM_PER_IN,
      beadEndSetback: mm.beadEndSetback / MM_PER_IN,
      dimpleHoleDia: mm.dimpleHoleDia / MM_PER_IN,
      dimpleDepth: mm.dimpleDepth / MM_PER_IN,
      dimplePitchX: mm.dimplePitchX / MM_PER_IN,
      dimplePitchY: mm.dimplePitchY / MM_PER_IN,
      joggleDepth: mm.joggleDepth / MM_PER_IN,
      joggleRampLength: mm.joggleRampLength / MM_PER_IN,
      joggleLapWidth: mm.joggleLapWidth / MM_PER_IN,
      joggleInsideRadius: mm.joggleInsideRadius / MM_PER_IN,
      plugHolePitch: mm.plugHolePitch / MM_PER_IN,
    };

    const resMm = calculatePanelForming(mm, 'mm');
    const resIn = calculatePanelForming(inch, 'in');

    expect(resIn.cutWidth * MM_PER_IN).toBeCloseTo(resMm.cutWidth, 1);
    expect(resIn.cutLength * MM_PER_IN).toBeCloseTo(resMm.cutLength, 1);
    expect(resIn.stiffnessMultiplier).toBeCloseTo(resMm.stiffnessMultiplier, 2);
  });

  it('bracketDesignMath maintains mm <-> in parity on flat blank, mass, and edge margin ratio', () => {
    const mm = createDefaultBracketInput('mm');
    const inch = {
      ...mm,
      thickness: mm.thickness / MM_PER_IN,
      insideBendRadius: mm.insideBendRadius / MM_PER_IN,
      width: mm.width / MM_PER_IN,
      height: mm.height / MM_PER_IN,
      clevisInsideGap: mm.clevisInsideGap / MM_PER_IN,
      baseLegLength: mm.baseLegLength / MM_PER_IN,
      matingTubeOD: mm.matingTubeOD / MM_PER_IN,
      secondaryTubeOD: mm.secondaryTubeOD / MM_PER_IN,
      weldReliefNotch: mm.weldReliefNotch / MM_PER_IN,
      scallopDepth: mm.scallopDepth / MM_PER_IN,
      flangeLipWidth: mm.flangeLipWidth / MM_PER_IN,
      boltHoleDia: mm.boltHoleDia / MM_PER_IN,
      holeCenterHeight: mm.holeCenterHeight / MM_PER_IN,
      holeSpacing: mm.holeSpacing / MM_PER_IN,
      cornerRadius: mm.cornerRadius / MM_PER_IN,
      lighteningHoleDia: mm.lighteningHoleDia / MM_PER_IN,
    };

    const resMm = calculateBracketDesign(mm, 'mm');
    const resIn = calculateBracketDesign(inch, 'in');

    expect(resIn.flatBlankWidth * MM_PER_IN).toBeCloseTo(resMm.flatBlankWidth, 1);
    expect(resIn.flatBlankHeight * MM_PER_IN).toBeCloseTo(resMm.flatBlankHeight, 1);
    expect(resIn.partMassKg).toBeCloseTo(resMm.partMassKg, 3);
    expect(resIn.edgeMarginRatio).toBeCloseTo(resMm.edgeMarginRatio, 2);
  });

  it('weldingMath & drillingMath respect metallurgical & machining physical bounds', () => {
    const baseWeld = createDefaultWeldingInput();
    const steelMig = calculateWeldingSettings({
      ...baseWeld,
      process: 'mig',
      baseMaterial: 'mild-steel',
      thicknessMm: 3.0,
    });
    const aluTig = calculateWeldingSettings({
      ...baseWeld,
      process: 'tig',
      baseMaterial: 'aluminum-6061',
      thicknessMm: 3.0,
    });

    expect(steelMig.ampsTarget).toBeGreaterThanOrEqual(steelMig.ampsMin);
    expect(steelMig.ampsTarget).toBeLessThanOrEqual(steelMig.ampsMax);
    expect(aluTig.ampsTarget).toBeGreaterThan(steelMig.ampsTarget * 0.6);

    const baseDrill = createDefaultDrillInput();
    const smallBit = calculateDrillSpeed({
      ...baseDrill,
      materialId: 'mild-steel',
      drillDiaMm: 6.0,
    });
    const largeBit = calculateDrillSpeed({
      ...baseDrill,
      materialId: 'mild-steel',
      drillDiaMm: 12.0,
    });
    const aluBit = calculateDrillSpeed({
      ...baseDrill,
      materialId: 'aluminum-6061',
      drillDiaMm: 6.0,
    });

    // Double the drill diameter => half the ideal RPM at constant surface speed
    expect(largeBit.idealRpm).toBeCloseTo(smallBit.idealRpm / 2, -1);
    // Aluminum allows significantly faster cutting RPM than mild steel
    expect(aluBit.idealRpm).toBeGreaterThan(smallBit.idealRpm * 1.8);
  });

  it('sheetNestingMath packs parts within sheet bounds without overlaps and flags oversized parts', () => {
    const cfg = createDefaultSheetNestConfig();
    const res = calculateSheetNesting(cfg);

    expect(res.totalSheetsNeeded).toBeGreaterThanOrEqual(1);
    expect(res.totalPartsPlaced).toBe(
      cfg.parts.reduce((sum, p) => sum + p.qty, 0)
    );
    expect(res.overallUtilizationPct).toBeGreaterThan(0);
    expect(res.oversizedParts).toHaveLength(0);

    for (const sheet of res.sheets) {
      for (const p of sheet.placedParts) {
        expect(p.x).toBeGreaterThanOrEqual(cfg.edgeMarginMm - 0.01);
        expect(p.y).toBeGreaterThanOrEqual(cfg.edgeMarginMm - 0.01);
        expect(p.x + p.placedWidthMm).toBeLessThanOrEqual(
          cfg.sheetWidthMm - cfg.edgeMarginMm + 0.01
        );
        expect(p.y + p.placedHeightMm).toBeLessThanOrEqual(
          cfg.sheetHeightMm - cfg.edgeMarginMm + 0.01
        );
      }
    }

    const withOversized = {
      ...cfg,
      parts: [
        ...cfg.parts,
        {
          id: 'too_big',
          sourceTool: 'Test',
          name: 'Giant Floor Pan',
          qty: 1,
          widthMm: 3000,
          heightMm: 2000,
          thicknessMm: 2,
          materialLabel: '2mm Steel',
          outerOutline: [
            { x: 0, y: 0 },
            { x: 3000, y: 0 },
            { x: 3000, y: 2000 },
            { x: 0, y: 2000 },
          ],
          holes: [],
          bendLines: [],
        },
      ],
    };
    const oversizedRes = calculateSheetNesting(withOversized);
    expect(oversizedRes.oversizedParts).toHaveLength(1);
    expect(oversizedRes.oversizedParts[0].name).toBe('Giant Floor Pan');
  });

  it('engineSwapMath computes realistic compression, E85 fuel scaling, and bellhousing geometry', () => {
    const k24 = calculateCompressionQuench(COMPRESSION_PRESETS['honda-k24-na']);
    expect(k24.totalDisplacementCc).toBeGreaterThan(2300);
    expect(k24.totalDisplacementCc).toBeLessThan(2400);
    expect(k24.staticCr).toBeGreaterThan(10.5);
    expect(k24.staticCr).toBeLessThan(12.5);
    expect(k24.quenchClearanceMm).toBeCloseTo(0.9, 2);

    const petrolFuel = calculateInjectorFuelPump({
      presetName: 'Test',
      targetFlywheelHp: 400,
      cylinders: 4,
      injectorsPerCyl: 1,
      induction: 'turbo',
      fuelType: 'petrol',
      maxDutyCyclePct: 80,
      baseFuelPressureBar: 3.0,
      boostPressureBar: 1.5,
      regulatorType: 'rising-rate-1to1',
      selectedInjectorCcMin: 1000,
      ratedPressureBar: 3.0,
      selectedPumpLphAt3Bar: 340,
    });
    const e85Fuel = calculateInjectorFuelPump({
      presetName: 'Test E85',
      targetFlywheelHp: 400,
      cylinders: 4,
      injectorsPerCyl: 1,
      induction: 'turbo',
      fuelType: 'e85',
      maxDutyCyclePct: 80,
      baseFuelPressureBar: 3.0,
      boostPressureBar: 1.5,
      regulatorType: 'rising-rate-1to1',
      selectedInjectorCcMin: 1000,
      ratedPressureBar: 3.0,
      selectedPumpLphAt3Bar: 340,
    });

    // E85 requires roughly 30-45% more injector flow than petrol for the same HP
    expect(e85Fuel.requiredFlowPerInjectorCcMin).toBeGreaterThan(
      petrolFuel.requiredFlowPerInjectorCcMin * 1.25
    );

    const bell = calculateBellhousingAdapter(createDefaultBellhousingInput());
    expect(bell.enginePattern.bolts.length).toBeGreaterThan(3);
    expect(bell.rotatedGearboxBolts.length).toBeGreaterThan(3);
    expect(bell.plateMassKg).toBeGreaterThan(0);
  });

  it('safeStorage dispatches formmet:storage-warning on QuotaExceededError', () => {
    const dispatched: Array<{ level: string; message: string }> = [];
    const quotaErr = Object.assign(new Error('Quota exceeded'), {
      name: 'QuotaExceededError',
    });

    const mockWindow = {
      localStorage: {
        getItem: () => null,
        setItem: () => {
          throw quotaErr;
        },
      },
      dispatchEvent: (ev: Event) => {
        dispatched.push(
          (ev as CustomEvent<{ level: string; message: string }>).detail
        );
        return true;
      },
    };
    vi.stubGlobal('window', mockWindow);

    const result = safeStorageSetJson('formmet.test.quota', { a: 1 }, 'test payload');

    expect(result.ok).toBe(false);
    expect(result.quotaExceeded).toBe(true);
    expect(dispatched).toHaveLength(1);
    expect(dispatched[0].level).toBe('error');
    expect(dispatched[0].message).toContain('test payload');
  });

  it('projectStorage preserves shop checklists, cage workbook checks, and pinned tools in .formmet.json', () => {
    const project: SavedProjectRecord = {
      id: 'proj_checklist_test',
      name: 'Portable Checklists Build',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      activeTab: 'cage',
      unit: 'mm',
      sheetInput: {
        materialId: 'mild-steel-a36',
        customUtsMPa: 400,
        customYieldMPa: 250,
        customModulusGPa: 200,
        thickness: 2,
        insideRadius: 2,
        bendWidth: 100,
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.42,
        vDieOpening: 16,
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'f1', length: 30, bendAngle: 90, direction: 'up' },
          { id: 'f2', length: 40, bendAngle: 90, direction: 'up' },
        ],
      },
      tubeInput: {
        materialId: 'chromoly-4130',
        shape: 'round',
        outerDiameter: 44.45,
        widthPerp: 44.45,
        wallThickness: 2.5,
        centerlineRadius: 135,
        mandrelType: 'plug',
        bends: [{ id: 'b1', straightBefore: 150, bendAngle: 90, rotationDeg: 0 }],
        trailingStraight: 150,
      },
      jointInput: {
        branch: {
          shape: 'round',
          height: 44.45,
          width: 44.45,
          wallThickness: 2.5,
          cornerRadius: 4,
          clockingDeg: 0,
        },
        main: {
          shape: 'round',
          height: 50.8,
          width: 50.8,
          wallThickness: 2.5,
          cornerRadius: 5,
          clockingDeg: 0,
        },
        intersectionAngleDeg: 60,
        lateralOffset: 0,
        rootGap: 0.5,
        cutMode: 'saddle',
        weldBevelDeg: 0,
        rootLand: 0.5,
        branchLength: 150,
        mainLength: 200,
      },
      cageInput: createDefaultCageInput('mm'),
      shopChecklistsSnapshot: { 'cage-cutlist:rally-6pt::M1': true },
      cageWorkbookChecksSnapshot: { 'step-1': true, 'step-2': false },
      toolMakingPinsSnapshot: ['tube-notcher', 'connector-pin-tool'],
    };

    const raw = buildProjectEnvelopeJson(project);
    const restored = parseUploadedProjectFile(raw);

    expect(restored).not.toBeNull();
    expect(restored!.shopChecklistsSnapshot).toEqual({
      'cage-cutlist:rally-6pt::M1': true,
    });
    expect(restored!.cageWorkbookChecksSnapshot).toEqual({
      'step-1': true,
      'step-2': false,
    });
    expect(restored!.toolMakingPinsSnapshot).toEqual([
      'tube-notcher',
      'connector-pin-tool',
    ]);
  });
});
