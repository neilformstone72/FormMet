import { describe, expect, it } from 'vitest';
import {
  CncGcodeConfig,
  createDefaultCncGcodeConfig,
  generateCncGcode,
} from '../cncGcodePostProcessor';
import { NestedSheetResult, PlacedSheetPart } from '../sheetNestingMath';

describe('CNC Plasma & Laser G-Code Post-Processor', () => {
  // Mock placed part: 100 x 80 rectangular bracket with one center Ø14 hole
  const mockPart: PlacedSheetPart = {
    instanceIndex: 0,
    partId: 'part_bracket_1',
    name: 'Suspension Cleat',
    sourceTool: 'brackets',
    rotated90: false,
    rotationDeg: 0,
    x: 20,
    y: 20,
    placedWidthMm: 100,
    placedHeightMm: 80,
    outerOutline: [
      { x: 20, y: 20 },
      { x: 120, y: 20 },
      { x: 120, y: 100 },
      { x: 20, y: 100 },
    ],
    compensatedOutline: [
      { x: 19.3, y: 19.3 },
      { x: 120.7, y: 19.3 },
      { x: 120.7, y: 100.7 },
      { x: 19.3, y: 100.7 },
    ],
    holes: [
      {
        x: 70,
        y: 60,
        diaMm: 14,
        compensatedDiaMm: 12.6,
      },
    ],
    bendLines: [],
    leadIns: [],
    cutLengthMm: 360 + Math.PI * 14,
    pierceCount: 2,
    netAreaMm2: 8000 - Math.PI * 49,
  };

  const mockSheet: NestedSheetResult = {
    sheetIndex: 0,
    placedParts: [mockPart],
    usedAreaMm2: 8000,
    boundingUsedAreaMm2: 8000,
    utilizationPct: 65,
    scrapPct: 35,
    cutLengthMm: 400,
    pierceCount: 2,
  };

  it('verifies that internal holes are ALWAYS cut before outer boundary perimeters', () => {
    const config = createDefaultCncGcodeConfig('plasma', 'mm');
    const output = generateCncGcode(mockSheet, config, 0);

    const holePierceIdx = output.gcode.indexOf('HOLE');
    const outerPierceIdx = output.gcode.indexOf('OUTER');

    expect(holePierceIdx).toBeGreaterThan(-1);
    expect(outerPierceIdx).toBeGreaterThan(-1);
    expect(holePierceIdx).toBeLessThan(outerPierceIdx);
    expect(output.totalPierceCount).toBe(2);
  });

  it('enforces CCW circular arc (G03) for internal plasma holes to maintain square edge on keeper', () => {
    const config = createDefaultCncGcodeConfig('plasma', 'mm');
    const output = generateCncGcode(mockSheet, config, 0);

    // G03 represents counter-clockwise arc
    expect(output.gcode).toContain('G03');
    expect(output.gcode).toMatch(/G03 X.+ Y.+ I-.+ J0\.000/);
  });

  it('generates correct controller syntax across Mach3, LinuxCNC, GRBL, Torchmate, and Hypertherm', () => {
    // 1. Mach3/4
    const mach3 = generateCncGcode(mockSheet, { ...createDefaultCncGcodeConfig('plasma', 'mm'), dialect: 'mach3-4' }, 0);
    expect(mach3.gcode).toContain('M03');
    expect(mach3.gcode).toContain('M05');
    expect(mach3.gcode).toContain('G28.1 Z0.50');
    expect(mach3.gcode).toMatch(/G04 P0\.60/);

    // 2. LinuxCNC
    const linuxcnc = generateCncGcode(mockSheet, { ...createDefaultCncGcodeConfig('laser', 'mm'), dialect: 'linuxcnc' }, 0);
    expect(linuxcnc.gcode).toContain('G64 P0.20 Q0.10');
    expect(linuxcnc.gcode).toContain('M03 S1000');
    expect(linuxcnc.gcode).toContain('M05');

    // 3. GRBL (v1.1 G04 P is strictly in seconds)
    const grbl = generateCncGcode(mockSheet, { ...createDefaultCncGcodeConfig('laser', 'mm'), dialect: 'grbl' }, 0);
    expect(grbl.gcode).toContain('M03 S1000');
    expect(grbl.gcode).toContain('M05 S0');
    expect(grbl.gcode).toMatch(/G04 P0\.10/);

    // 4. Torchmate
    const torchmate = generateCncGcode(mockSheet, { ...createDefaultCncGcodeConfig('plasma', 'mm'), dialect: 'torchmate' }, 0);
    expect(torchmate.gcode).toContain('M50 (Torch Fire)');
    expect(torchmate.gcode).toContain('M51 (Torch Extinguish)');
    expect(torchmate.gcode).toContain('G31 Z-15.0');

    // 5. Hypertherm
    const hypertherm = generateCncGcode(mockSheet, { ...createDefaultCncGcodeConfig('plasma', 'mm'), dialect: 'hypertherm' }, 0);
    expect(hypertherm.gcode).toContain('M07 (Plasma Gas & Pilot Arc)');
    expect(hypertherm.gcode).toContain('M08 (Plasma Off & Shield Purge)');
  });

  it('correctly handles G20 inch mode scaling, IHS probe scaling, and pierce-then-plunge Z sequence', () => {
    const config = createDefaultCncGcodeConfig('plasma', 'in');
    const output = generateCncGcode(mockSheet, config, 0);

    expect(output.gcode).toContain('G20');
    expect(output.gcode).not.toContain('G21');
    // 2200 mm/min is ~87 IPM
    expect(output.gcode).toMatch(/F87/);
    // Mach3 IHS in inch mode must scale probe Z/feed/offset to inches (not raw mm)
    expect(output.gcode).toContain('G28.1 Z0.0197 F20');
    expect(output.gcode).toContain('G92 Z-0.0591');
    // Must retract to pierce height (3.5 mm = 0.1378 in) before firing, then plunge to cut height (1.5 mm = 0.0591 in)
    expect(output.gcode).toContain('G00 Z0.1378 (Move to pierce height)');
    expect(output.gcode).toContain('G01 Z0.0591 F24 (Plunge to cut height)');

    // LinuxCNC G64 tolerance must scale to inches in G20 mode
    const lcncInch = generateCncGcode(mockSheet, { ...createDefaultCncGcodeConfig('plasma', 'in'), dialect: 'linuxcnc' }, 0);
    expect(lcncInch.gcode).toContain('G64 P0.008 Q0.004');
  });

  it('supports controller G41/G42 kerf mode without double-compensating holes and cancels with G40', () => {
    const config: CncGcodeConfig = {
      ...createDefaultCncGcodeConfig('plasma', 'mm'),
      kerfMode: 'g41-controller',
    };
    const output = generateCncGcode(mockSheet, config, 0);

    // Nominal hole radius = 7.000 mm (diaMm = 14), NOT pre-compensated 6.300 mm
    expect(output.gcode).toContain('I-7.000 J0.000');
    expect(output.gcode).toContain('G41');
    expect(output.gcode).toContain('G40');
  });

  it('implements arc-quarter and linear-45deg lead-ins and includes them in cut distance', () => {
    const baseCfg = createDefaultCncGcodeConfig('plasma', 'mm');
    const noLeadOut = generateCncGcode(mockSheet, { ...baseCfg, leadInType: 'none', leadOutLengthMm: 0 }, 0);
    const arcOut = generateCncGcode(mockSheet, { ...baseCfg, leadInType: 'arc-quarter' }, 0);
    const deg45Out = generateCncGcode(mockSheet, { ...baseCfg, leadInType: 'linear-45deg' }, 0);

    expect(arcOut.gcode).toContain('Quarter-arc lead-in');
    expect(arcOut.totalCutDistanceMm).toBeGreaterThan(noLeadOut.totalCutDistanceMm);
    expect(deg45Out.totalCutDistanceMm).toBeGreaterThan(noLeadOut.totalCutDistanceMm);
  });

  it('calculates cutting and rapid distances, run time, and generates toolpath segments', () => {
    const config = createDefaultCncGcodeConfig('plasma', 'mm');
    const output = generateCncGcode(mockSheet, config, 0);

    expect(output.totalCutDistanceMm).toBeGreaterThan(100);
    expect(output.totalRapidDistanceMm).toBeGreaterThan(10);
    expect(output.torchOnTimeMinutes).toBeGreaterThan(0);
    expect(output.totalJobTimeMinutes).toBeGreaterThan(0);
    expect(output.toolpaths.length).toBeGreaterThan(5);

    // Verify toolpath segments contain rapids, lead-ins, cuts, and lead-outs
    const types = new Set(output.toolpaths.map((t) => t.type));
    expect(types.has('rapid')).toBe(true);
    expect(types.has('lead-in')).toBe(true);
    expect(types.has('cut')).toBe(true);
    expect(types.has('lead-out')).toBe(true);
  });
});
