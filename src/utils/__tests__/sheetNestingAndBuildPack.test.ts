import { describe, expect, it } from 'vitest';
import {
  calculateSheetNesting,
  offsetClosedPolygon2D,
  polygonAreaMm2,
} from '../sheetNestingMath';
import { buildSheetNestDXFString } from '../sheetNestingExporters';
import { createDefaultSheetNestConfig } from '../workshopBridge';
import { CAM_DXF_LAYER_NAMES } from '../dxfLayers';
import { buildZipBytes, crc32Bytes } from '../zipArchive';
import { buildCarBuildPackZipBytes } from '../carBuildPackExporter';
import { createCarProfileFromPreset } from '../carProfileStorage';
import { calculateSheetBend } from '../sheetBendMath';
import { calculateBracketDesign, createDefaultBracketInput } from '../bracketDesignMath';
import { calculatePlateRoll, createDefaultPlateRollInput } from '../plateRollMath';
import { calculateCageAssembly } from '../cageAssemblyMath';
import { createDefaultCageInput } from '../cageTemplates';
import type { SheetBendInput } from '../../types/engineering';

describe('Priority #2A · CNC Laser/Plasma Kerf Compensation, Lead-Ins & Gusset Pairing', () => {
  it('applies exact outward +kerf/2 polygon offset regardless of CCW or CW winding order', () => {
    const ccwSquare = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
      { x: 0, y: 100 },
    ];
    const cwSquare = [...ccwSquare].reverse();

    const offCcw = offsetClosedPolygon2D(ccwSquare, 1.0);
    const offCw = offsetClosedPolygon2D(cwSquare, 1.0);

    expect(polygonAreaMm2(offCcw)).toBeCloseTo(102 * 102, 2);
    expect(polygonAreaMm2(offCw)).toBeCloseTo(102 * 102, 2);

    const xs = offCcw.map((p) => p.x);
    const ys = offCcw.map((p) => p.y);
    expect(Math.min(...xs)).toBeCloseTo(-1, 3);
    expect(Math.max(...xs)).toBeCloseTo(101, 3);
    expect(Math.min(...ys)).toBeCloseTo(-1, 3);
    expect(Math.max(...ys)).toBeCloseTo(101, 3);
  });

  it('reduces sheet requirement and increases utilization via 180-degree triangular gusset interlocking', () => {
    const baseCfg = createDefaultSheetNestConfig();
    const gussetOnly = baseCfg.parts[0];
    const testCfg = {
      ...baseCfg,
      sheetWidthMm: 500,
      sheetHeightMm: 500,
      kerfMm: 2.0,
      edgeMarginMm: 10,
      parts: [{ ...gussetOnly, qty: 16 }],
    };

    const unpaired = calculateSheetNesting({ ...testCfg, pairGussets: false });
    const paired = calculateSheetNesting({ ...testCfg, pairGussets: true });

    expect(paired.pairedGussetCount).toBe(16);
    expect(paired.totalPartsPlaced).toBe(16);
    expect(unpaired.totalPartsPlaced).toBe(16);
    expect(paired.overallUtilizationPct).toBeGreaterThan(unpaired.overallUtilizationPct);
    expect(paired.totalSheetsNeeded).toBeLessThanOrEqual(unpaired.totalSheetsNeeded);

    for (const sheet of paired.sheets) {
      for (const p of sheet.placedParts) {
        expect(p.x).toBeGreaterThanOrEqual(testCfg.edgeMarginMm - 0.01);
        expect(p.y).toBeGreaterThanOrEqual(testCfg.edgeMarginMm - 0.01);
        expect(p.x + p.placedWidthMm).toBeLessThanOrEqual(
          testCfg.sheetWidthMm - testCfg.edgeMarginMm + 0.01
        );
        expect(p.y + p.placedHeightMm).toBeLessThanOrEqual(
          testCfg.sheetHeightMm - testCfg.edgeMarginMm + 0.01
        );
      }
    }
  });

  it('compensates holes by -kerf, computes exact pierce/cut metrics, and emits DXF CAM layers', () => {
    const cfg = {
      ...createDefaultSheetNestConfig(),
      kerfMm: 2.0,
      kerfCompensationMode: 'centerline-offset' as const,
      includeLeadIns: true,
      leadInLengthMm: 4.0,
      cuttingSpeedMmMin: 1800,
    };
    const res = calculateSheetNesting(cfg);

    const firstGusset = res.sheets[0].placedParts.find((p) => p.holes.length > 0)!;
    expect(firstGusset.holes[0].diaMm).toBeCloseTo(25.4, 2);
    expect(firstGusset.holes[0].compensatedDiaMm).toBeCloseTo(23.4, 2);
    expect(firstGusset.pierceCount).toBe(1 + firstGusset.holes.length);
    expect(firstGusset.leadIns.length).toBe(1 + firstGusset.holes.length);
    expect(polygonAreaMm2(firstGusset.compensatedOutline)).toBeGreaterThan(
      polygonAreaMm2(firstGusset.outerOutline)
    );
    expect(res.totalPierceCount).toBeGreaterThan(12);
    expect(res.estimatedCutMinutes).toBeCloseTo(res.totalCutLengthMm / 1800, 2);

    const dxf = buildSheetNestDXFString(cfg, res);
    expect(dxf).toContain(CAM_DXF_LAYER_NAMES.GEOMETRY);
    expect(dxf).toContain(CAM_DXF_LAYER_NAMES.NOMINAL_REF);
    expect(dxf).toContain(CAM_DXF_LAYER_NAMES.LEAD_INS);

    const ctrlCfg = { ...cfg, kerfCompensationMode: 'controller-comp' as const };
    const ctrlRes = calculateSheetNesting(ctrlCfg);
    expect(ctrlRes.sheets[0].placedParts[0].holes[0].compensatedDiaMm).toBeCloseTo(
      ctrlRes.sheets[0].placedParts[0].holes[0].diaMm,
      2
    );
  });
});

describe('Priority #2B · Zero-Dependency ZIP Writer & One-Click Car Build Pack .ZIP', () => {
  it('writes valid PKZIP local headers, central directory, EOCD, and IEEE CRC-32 checksums', () => {
    const payload = 'FormMetal Engineering CAD Test Payload';
    const zip = buildZipBytes([
      { name: 'hello.txt', data: payload },
      { name: 'folder/data.bin', data: new Uint8Array([1, 2, 3, 4]) },
    ]);

    const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    const expectedCrc = crc32Bytes(new TextEncoder().encode(payload));
    expect(view.getUint32(14, true)).toBe(expectedCrc);
    expect(view.getUint32(zip.length - 22, true)).toBe(0x06054b50);
    expect(view.getUint16(zip.length - 12, true)).toBe(2);
  });

  it('packages Dossier HTML, Manifest JSON, PDF Packet, Nested DXF, 2D Flat DXF, 3D STEP, and Parametric Scripts into .zip', () => {
    const car = createCarProfileFromPreset('escort-mk2-gr4-tarmac');
    const sheetInput: SheetBendInput = {
      materialId: 'mild-steel-a36',
      customUtsMPa: 400,
      customYieldMPa: 250,
      customModulusGPa: 200,
      thickness: 2,
      insideRadius: 2.5,
      bendWidth: 100,
      process: 'air',
      kFactorMode: 'auto',
      manualKFactor: 0.42,
      vDieOpening: 16,
      autoVDie: true,
      dimensionRef: 'outside',
      flanges: [
        { id: 'f1', length: 30, bendAngle: 90, direction: 'up' },
        { id: 'f2', length: 50, bendAngle: 90, direction: 'up' },
      ],
    };
    const sheetResult = calculateSheetBend(sheetInput, 'mm');
    const bracketInput = createDefaultBracketInput('mm');
    const bracketResult = calculateBracketDesign(bracketInput, 'mm');
    const rollingInput = createDefaultPlateRollInput('mm');
    const rollingResult = calculatePlateRoll(rollingInput, 'mm');
    const cageInput = createDefaultCageInput('mm');
    const cageResult = calculateCageAssembly(cageInput, 'mm');

    const { zipBytes, manifest, entryNames } = buildCarBuildPackZipBytes(car, [], {
      workspace: {
        unit: 'mm',
        sheetInput,
        sheetResult,
        bracketInput,
        bracketResult,
        rollingInput,
        rollingResult,
        cageInput,
        cageResult,
      },
    });

    expect(manifest.carProfile.name).toBe(car.name);
    expect(zipBytes.byteLength).toBeGreaterThan(25_000);
    expect(new DataView(zipBytes.buffer).getUint32(0, true)).toBe(0x04034b50);

    expect(entryNames).toContain('00-BUILD-DOSSIER.html');
    expect(entryNames).toContain('00-BUILD-MANIFEST.json');
    expect(entryNames).toContain('01-WORKSHOP-BUILD-PACKET.pdf');
    expect(entryNames).toContain('02-LASER-PLASMA-DXF/Nested-Sheet-AllSheets.dxf');
    expect(entryNames).toContain('02-LASER-PLASMA-DXF/01-Sheet-Bend-Flat.dxf');
    expect(entryNames).toContain('02-LASER-PLASMA-DXF/02-Plate-Roll-Blank.dxf');
    expect(entryNames).toContain('02-LASER-PLASMA-DXF/04-Bracket-Flat-Pattern.dxf');
    expect(entryNames).toContain('02-LASER-PLASMA-DXF/06-Chassis-Gusset.dxf');
    expect(entryNames).toContain('03-3D-CAD-STEP/01-Rollcage-Assembly.step');
    expect(entryNames).toContain('03-3D-CAD-STEP/04-Bracket-Solid.step');
    expect(entryNames).toContain('03-3D-CAD-STEP/05-Sheet-Bend.step');
    expect(entryNames).toContain('03-3D-CAD-STEP/06-Plate-Roll.step');
    expect(entryNames.filter((n) => n.startsWith('04-PARAMETRIC-CAD-SCRIPTS/'))).toHaveLength(6);
  });
});
