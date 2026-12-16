import { describe, expect, it } from 'vitest';
import {
  createDefaultShopMachineLibrary,
  findBestCutChartEntry,
  parseShopMachineLibraryJson,
} from '../shopMachineLibrary';
import {
  createDefaultCncGcodeConfig,
  generateCncGcode,
} from '../cncGcodePostProcessor';
import { calculateSheetNesting, NestedSheetResult } from '../sheetNestingMath';
import { SheetNestConfig } from '../workshopBridge';
import { computeTileGridLayout } from '../templatePdfExporters';
import {
  buildBracketEquations,
  buildCncGcodeEquations,
  buildJointProfileEquations,
  buildRotaryDieEquations,
  buildSheetBendEquations,
  buildTorqueEquations,
  buildTubeBendEquations,
} from '../equationsCatalog';
import { calculateSheetBend } from '../sheetBendMath';
import { calculateTubeBend } from '../tubeBendMath';
import { evaluateRotaryDieAnalysis } from '../rotaryDieSpringbackMath';
import { calculateBracketDesign, createDefaultBracketInput } from '../bracketDesignMath';
import { calculateJointProfile } from '../jointProfileMath';
import { calculateFastenerTorque } from '../fastenerTorqueMath';
import {
  FastenerTorqueInput,
  JointProfileInput,
  SheetBendInput,
  TubeBendInput,
} from '../../types/engineering';

describe('Shared Shop Machine & Calibration Library (#2)', () => {
  it('creates complete default library with press brakes, rotary benders, CNC tables, and remnants', () => {
    const lib = createDefaultShopMachineLibrary();
    expect(lib.pressBrakes.length).toBeGreaterThanOrEqual(2);
    expect(lib.rotaryBenders.length).toBeGreaterThanOrEqual(2);
    expect(lib.cncTables.length).toBeGreaterThanOrEqual(2);
    expect(Array.isArray(lib.remnants)).toBe(true);
  });

  it('matches closest material & thickness row in CNC cut chart', () => {
    const lib = createDefaultShopMachineLibrary();
    const plasmaTable = lib.cncTables[0];
    const match3mm = findBestCutChartEntry(plasmaTable, '3.0mm Mild Steel S275', 3.0);
    expect(match3mm).not.toBeNull();
    expect(match3mm!.thicknessMm).toBe(3.0);
    expect(match3mm!.kerfWidthMm).toBeGreaterThan(0.5);

    const match5mm = findBestCutChartEntry(plasmaTable, 'Mild Steel Plate', 5.5);
    expect(match5mm).not.toBeNull();
    expect(match5mm!.thicknessMm).toBe(5.0);
    expect(match5mm!.cuttingFeedRateMmMin).toBeLessThan(match3mm!.cuttingFeedRateMmMin);
  });

  it('round-trips JSON backup and restore cleanly and rejects invalid JSON', () => {
    const lib = createDefaultShopMachineLibrary();
    const raw = JSON.stringify(lib);
    const parsed = parseShopMachineLibraryJson(raw);
    expect(parsed).not.toBeNull();
    expect(parsed!.pressBrakes.length).toBe(lib.pressBrakes.length);
    expect(parsed!.cncTables.length).toBe(lib.cncTables.length);
    expect(parseShopMachineLibraryJson('not-valid-json')).toBeNull();
    expect(parseShopMachineLibraryJson('{"foo":123}')).toBeNull();
  });
});

describe('CNC Plasma/Laser Shop-Floor Features & Usable Remnants (#3)', () => {
  const buildTwoAdjacentRectsSheet = (kerf = 1.4): NestedSheetResult => ({
    sheetIndex: 1,
    placedParts: [
      {
        partId: 'rect-a',
        instanceIndex: 0,
        name: 'Plate A',
        sourceTool: 'Custom',
        x: 10,
        y: 10,
        placedWidthMm: 100,
        placedHeightMm: 80,
        rotated90: false,
        rotationDeg: 0,
        outerOutline: [
          { x: 10, y: 10 },
          { x: 110, y: 10 },
          { x: 110, y: 90 },
          { x: 10, y: 90 },
        ],
        compensatedOutline: [
          { x: 10 - kerf / 2, y: 10 - kerf / 2 },
          { x: 110 + kerf / 2, y: 10 - kerf / 2 },
          { x: 110 + kerf / 2, y: 90 + kerf / 2 },
          { x: 10 - kerf / 2, y: 90 + kerf / 2 },
        ],
        holes: [{ x: 60, y: 50, diaMm: 12, compensatedDiaMm: 12 - kerf }],
        leadIns: [],
        bendLines: [],
        netAreaMm2: 8000,
        cutLengthMm: 398,
        pierceCount: 2,
      },
      {
        partId: 'rect-b',
        instanceIndex: 0,
        name: 'Plate B',
        sourceTool: 'Custom',
        x: 110 + kerf,
        y: 10,
        placedWidthMm: 100,
        placedHeightMm: 80,
        rotated90: false,
        rotationDeg: 0,
        outerOutline: [
          { x: 110 + kerf, y: 10 },
          { x: 210 + kerf, y: 10 },
          { x: 210 + kerf, y: 90 },
          { x: 110 + kerf, y: 90 },
        ],
        compensatedOutline: [
          { x: 110 + kerf / 2, y: 10 - kerf / 2 },
          { x: 210 + kerf * 1.5, y: 10 - kerf / 2 },
          { x: 210 + kerf * 1.5, y: 90 + kerf / 2 },
          { x: 110 + kerf / 2, y: 90 + kerf / 2 },
        ],
        holes: [],
        leadIns: [],
        bendLines: [],
        netAreaMm2: 8000,
        cutLengthMm: 360,
        pierceCount: 1,
      },
    ],
    usedAreaMm2: 16000,
    boundingUsedAreaMm2: 16000,
    utilizationPct: 25,
    scrapPct: 75,
    cutLengthMm: 758,
    pierceCount: 3,
  });

  it('applies exact small-hole feed slowdown and dialect THC inhibit M-codes', () => {
    const sheet = buildTwoAdjacentRectsSheet();
    const cfg = createDefaultCncGcodeConfig('plasma', 'mm');
    cfg.dialect = 'mach3-4';
    cfg.cuttingFeedRateMmMin = 2000;
    cfg.smallHoleEnabled = true;
    cfg.smallHoleMaxDiaMm = 20;
    cfg.smallHoleFeedPct = 60;
    cfg.smallHoleThcInhibit = true;
    cfg.thcOffCode = 'M62 P1';
    cfg.thcOnCode = 'M63 P1';

    const out = generateCncGcode(sheet, cfg, 1);
    expect(out.smallHolesSlowedCount).toBe(1);
    // 60% of 2000 = 1200 mm/min
    expect(out.gcode).toContain('F1200');
    expect(out.gcode).toContain('M62 P1');
    expect(out.gcode).toContain('M63 P1');

    // Verify LinuxCNC dialect THC codes
    const cfgLinux = {
      ...cfg,
      dialect: 'linuxcnc' as const,
      thcOffCode: 'M62 P0',
      thcOnCode: 'M63 P0',
    };
    const outLinux = generateCncGcode(sheet, cfgLinux, 1);
    expect(outLinux.gcode).toContain('M62 P0');
    expect(outLinux.gcode).toContain('M63 P0');
  });

  it('inserts 1-tab bridge with zero extra pierces and 2-tab bridge with opposing rapid hop', () => {
    const sheet = buildTwoAdjacentRectsSheet();
    const baseCfg = createDefaultCncGcodeConfig('plasma', 'mm');
    baseCfg.microTabsEnabled = false;
    const baseline = generateCncGcode(sheet, baseCfg, 1);

    const oneTabCfg = {
      ...baseCfg,
      microTabsEnabled: true,
      microTabCount: 1 as const,
      microTabWidthMm: 3.0,
      microTabMaxPartDimMm: 200,
    };
    const oneTabOut = generateCncGcode(sheet, oneTabCfg, 1);
    expect(oneTabOut.microTabsInsertedCount).toBe(2); // 1 per part
    expect(oneTabOut.totalPierceCount).toBe(baseline.totalPierceCount); // zero extra pierces
    expect(oneTabOut.toolpaths.some((t) => t.type === 'tab')).toBe(true);

    const twoTabCfg = { ...oneTabCfg, microTabCount: 2 as const };
    const twoTabOut = generateCncGcode(sheet, twoTabCfg, 1);
    expect(twoTabOut.microTabsInsertedCount).toBe(4); // 2 per part
    expect(twoTabOut.totalPierceCount).toBe(baseline.totalPierceCount + 2);
  });

  it('deduplicates shared adjacent edge in common-line cutting mode and reduces cut distance', () => {
    const sheet = buildTwoAdjacentRectsSheet(1.4);
    const cfgOff = createDefaultCncGcodeConfig('plasma', 'mm');
    cfgOff.commonLineCutting = false;
    const outOff = generateCncGcode(sheet, cfgOff, 1);

    const cfgOn = { ...cfgOff, commonLineCutting: true };
    const outOn = generateCncGcode(sheet, cfgOn, 1);

    expect(outOn.commonLineEdgesMerged).toBeGreaterThanOrEqual(1);
    expect(outOn.commonLineSavedCutMm).toBeCloseTo(81.4, 0);
    expect(outOn.totalCutDistanceMm).toBeLessThan(outOff.totalCutDistanceMm);
  });

  it('computes exact usable guillotine remnant dimensions and common-line edge count in nesting', () => {
    const nestCfg: SheetNestConfig = {
      sheetWidthMm: 1000,
      sheetHeightMm: 1000,
      kerfMm: 1.4,
      edgeMarginMm: 10,
      thicknessMm: 3.0,
      materialLabel: 'Mild Steel S275',
      allowRotate90: false,
      parts: [
        {
          id: 'p1',
          sourceTool: 'Custom',
          name: 'Plate 200x200',
          qty: 2,
          widthMm: 200,
          heightMm: 200,
          thicknessMm: 3.0,
          materialLabel: 'Mild Steel S275',
          outerOutline: [
            { x: 0, y: 0 },
            { x: 200, y: 0 },
            { x: 200, y: 200 },
            { x: 0, y: 200 },
          ],
          holes: [],
          bendLines: [],
        },
      ],
    };

    const res = calculateSheetNesting(nestCfg);
    expect(res.sheets.length).toBe(1);
    const s1 = res.sheets[0];
    expect(s1.usableRemnant).toBeDefined();
    expect(s1.usableRemnant!.widthMm).toBeGreaterThan(500);
    expect(s1.usableRemnant!.heightMm).toBeGreaterThan(500);
    expect(s1.usableRemnant!.sheetPct).toBeGreaterThan(50);
    expect(s1.usableRemnant!.massKg).toBeGreaterThan(5);
    expect(s1.commonLineEdgesCount).toBeGreaterThanOrEqual(1);
  });
});

describe('1:1 Tiled Printable Workshop Templates Layout (#4)', () => {
  it('fits small parts on a single A4 / US Letter page with zero overlap', () => {
    const a4Small = computeTileGridLayout({
      contentWidthMm: 120,
      contentHeightMm: 90,
      unit: 'mm',
    });
    expect(a4Small.singlePage).toBe(true);
    expect(a4Small.totalTiles).toBe(1);
    expect(a4Small.overlapMm).toBe(0);

    const letterSmall = computeTileGridLayout({
      contentWidthMm: 140,
      contentHeightMm: 100,
      unit: 'in',
    });
    expect(letterSmall.singlePage).toBe(true);
    expect(letterSmall.sheetName).toBe('US Letter');
  });

  it('computes exact multi-page tile count and overlap step size for oversized flat patterns', () => {
    const layout = computeTileGridLayout({
      contentWidthMm: 500,
      contentHeightMm: 300,
      unit: 'mm',
      overlapMm: 10,
    });
    expect(layout.singlePage).toBe(false);
    expect(layout.overlapMm).toBe(10);
    expect(layout.stepW).toBeCloseTo(layout.tileW - 10, 6);
    expect(layout.stepH).toBeCloseTo(layout.tileH - 10, 6);
    // Total spanned width/height must cover full content
    expect((layout.cols - 1) * layout.stepW + layout.tileW).toBeGreaterThanOrEqual(500);
    expect((layout.rows - 1) * layout.stepH + layout.tileH).toBeGreaterThanOrEqual(300);
    expect(layout.totalTiles).toBe(layout.cols * layout.rows);
  });
});

describe('Live Equations & Standards Verifier Catalog (#5)', () => {
  it('produces valid non-NaN equations across all 7 engineering workspaces', () => {
    const sheetIn: SheetBendInput = {
      materialId: 'mild-steel-a36',
      customUtsMPa: 400,
      customYieldMPa: 250,
      customModulusGPa: 200,
      thickness: 3.0,
      insideRadius: 3.0,
      bendWidth: 250,
      process: 'air',
      kFactorMode: 'auto',
      manualKFactor: 0.42,
      vDieOpening: 24,
      autoVDie: true,
      dimensionRef: 'outside',
      flanges: [
        { id: 'f1', length: 50, bendAngle: 90, direction: 'up' },
        { id: 'f2', length: 80, bendAngle: 0, direction: 'up' },
      ],
    };
    const sheetRes = calculateSheetBend(sheetIn, 'mm');
    const sheetEqs = buildSheetBendEquations(sheetIn, sheetRes, 'mm');
    expect(sheetEqs.length).toBeGreaterThanOrEqual(4);

    const tubeIn: TubeBendInput = {
      materialId: '4130-chromoly',
      shape: 'round',
      outerDiameter: 45,
      widthPerp: 45,
      wallThickness: 2.5,
      centerlineRadius: 135,
      mandrelType: 'none',
      bends: [{ id: 'b1', straightBefore: 150, bendAngle: 90, rotationDeg: 0 }],
      trailingStraight: 150,
    };
    const tubeRes = calculateTubeBend(tubeIn, 'mm');
    const tubeEqs = buildTubeBendEquations(tubeIn, tubeRes, 'mm');
    expect(tubeEqs.length).toBeGreaterThanOrEqual(4);

    const rotaryRes = evaluateRotaryDieAnalysis(45, 2.5, 135, '4130-chromoly', 1.0, 0);
    const rotaryEqs = buildRotaryDieEquations(rotaryRes, 'mm');
    expect(rotaryEqs.length).toBeGreaterThanOrEqual(4);

    const brkIn = createDefaultBracketInput('mm');
    const brkRes = calculateBracketDesign(brkIn, 'mm');
    const brkEqs = buildBracketEquations(brkIn, brkRes, 'mm');
    expect(brkEqs.length).toBeGreaterThanOrEqual(3);

    const jointIn: JointProfileInput = {
      branch: {
        shape: 'round',
        height: 38.1,
        width: 38.1,
        wallThickness: 2.4,
        cornerRadius: 0,
        clockingDeg: 0,
      },
      main: {
        shape: 'round',
        height: 44.45,
        width: 44.45,
        wallThickness: 2.4,
        cornerRadius: 0,
        clockingDeg: 0,
      },
      intersectionAngleDeg: 60,
      lateralOffset: 0,
      rootGap: 1.0,
      cutMode: 'saddle',
      weldBevelDeg: 0,
      rootLand: 1.0,
      branchLength: 120,
      mainLength: 160,
    };
    const jointRes = calculateJointProfile(jointIn);
    const jointEqs = buildJointProfileEquations(jointIn, jointRes, 'mm');
    expect(jointEqs.length).toBeGreaterThanOrEqual(3);

    const torqueIn: FastenerTorqueInput = {
      standard: 'metric',
      coarseness: 'coarse',
      sizeId: 'm10-1.5',
      gradeId: '10.9',
      lube: 'lightly-oiled',
      method: 'multi-stage-torque',
      targetUtilPct: 75,
      gripLengthMm: 30,
    };
    const torqueRes = calculateFastenerTorque(torqueIn);
    const torqueEqs = buildTorqueEquations(torqueIn, torqueRes);
    expect(torqueEqs.length).toBeGreaterThanOrEqual(4);

    const cncCfg = createDefaultCncGcodeConfig('plasma', 'mm');
    const cncOut = generateCncGcode(
      {
        sheetIndex: 1,
        placedParts: [],
        usedAreaMm2: 0,
        boundingUsedAreaMm2: 0,
        utilizationPct: 0,
        scrapPct: 100,
        cutLengthMm: 0,
        pierceCount: 0,
      },
      cncCfg,
      1
    );
    const cncEqs = buildCncGcodeEquations(cncCfg, cncOut, 'mm');
    expect(cncEqs.length).toBeGreaterThanOrEqual(3);

    const all = [
      ...sheetEqs,
      ...tubeEqs,
      ...rotaryEqs,
      ...brkEqs,
      ...jointEqs,
      ...torqueEqs,
      ...cncEqs,
    ];
    for (const eq of all) {
      expect(eq.formula.length).toBeGreaterThan(3);
      expect(eq.substitution).not.toContain('NaN');
      expect(eq.resultDisplay).not.toContain('NaN');
      expect(eq.substitution).not.toContain('undefined');
      expect(eq.resultDisplay).not.toContain('undefined');
    }
  });
});
