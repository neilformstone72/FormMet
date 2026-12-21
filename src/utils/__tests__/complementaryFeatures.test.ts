import { describe, expect, it } from 'vitest';
import {
  applyTaperPreset,
  buildTaperSetupSheetHtml,
  calculateTaperTurning,
  createDefaultTaperTurningInput,
} from '../taperTurningMath';
import {
  calculateThreadRepairAndExtraction,
  createDefaultBrokenBoltInput,
  STI_INSERT_TABLE,
  TIME_SERT_METRIC_TABLE,
} from '../threadRepairMath';
import {
  buildShopGeometryDxf,
  calculateCircleCenter,
  calculateCompoundMitre,
  calculateDividerPcd,
  calculateStringEllipse,
  calculateTrilateration,
  createDefaultCircleCenterInput,
  createDefaultCompoundMitreInput,
  createDefaultDividerPcdInput,
  createDefaultStringEllipseInput,
  createDefaultTrilaterationInput,
} from '../shopGeometryMath';
import { calculateStockWeight, createDefaultStockWeightInput } from '../stockWeightMath';

describe('Taper Turning & Tailstock Setover — Exact Trigonometric Verification', () => {
  it('computes exact MT2 Morse taper (1:20.020) half-angle, sine-bar stack, and tailstock setover', () => {
    const base = createDefaultTaperTurningInput();
    const mt2 = applyTaperPreset(base, 'mt2');
    const res = calculateTaperTurning(mt2, 'mm');

    // Exact: tan(alpha) = 1 / (2 * 20.020) -> alpha = 1.43065°
    const expectedAlpha = (Math.atan(1 / (2 * 20.020)) * 180) / Math.PI;
    expect(res.halfAngleDeg).toBeCloseTo(expectedAlpha, 3);
    expect(res.includedAngleDeg).toBeCloseTo(2 * expectedAlpha, 3);
    expect(res.taperPerFootIn).toBeCloseTo(12 / 20.020, 3);
    expect(res.tailstockSetoverExactMm).toBeCloseTo(
      mt2.totalWorkpieceLengthMm * Math.sin((expectedAlpha * Math.PI) / 180),
      3
    );
    expect(res.recommendedMethod).toBe('tailstock-or-compound');

    const html = buildTaperSetupSheetHtml(mt2, res, 'mm');
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('Compound Slide');
  });

  it('computes exact Ford/Motorsport 1.5"/ft (1:8) steering ball-joint taper and flags steep tailstock setover', () => {
    const base = createDefaultTaperTurningInput();
    const ford = applyTaperPreset(base, 'ford-1-8');
    const res = calculateTaperTurning(ford, 'mm');

    // 1.5 in/ft = 1:8 -> tan(alpha) = 1/16 -> alpha = 3.57633°, included = 7.15267°
    expect(res.halfAngleDeg).toBeCloseTo(3.5763, 3);
    expect(res.includedAngleDeg).toBeCloseTo(7.1527, 3);
    expect(res.taperPerFootIn).toBeCloseTo(1.5, 3);
    expect(res.recommendedMethod).toBe('compound-slide-only');
    expect(res.warnings.length).toBeGreaterThan(0);
  });

  it('computes exact Euro/DIN 1:10 steering taper and diameter-mode verification', () => {
    const res = calculateTaperTurning(
      {
        ...createDefaultTaperTurningInput(),
        inputMode: 'diameters',
        largeDiaMm: 20.0,
        smallDiaMm: 16.0,
        taperLengthMm: 40.0,
        totalWorkpieceLengthMm: 100.0,
        dialCheckTravelMm: 25.0,
      },
      'mm'
    );
    // (20 - 16) / 40 = 1:10 -> tan(alpha) = 1/20 = 0.05 -> alpha = 2.8624°
    expect(res.taperRatioK).toBeCloseTo(10.0, 3);
    expect(res.halfAngleDeg).toBeCloseTo((Math.atan(0.05) * 180) / Math.PI, 3);
    expect(res.dialRunoutOverCheckMm).toBeCloseTo(25.0 * 0.05, 3);
  });
});

describe('Thread Repair & Broken-Bolt Extraction — ISO 68-1 & DIN 8140 Verification', () => {
  it('verifies exact ISO 68-1 female minor crest, bolt root, and blind STI drill depth for M8x1.25', () => {
    const input = createDefaultBrokenBoltInput(); // M8 x 1.25, 1.5D, aluminium
    const res = calculateThreadRepairAndExtraction(input, 'mm');

    // D1 = 8 - 1.08253175 * 1.25 = 6.6468 mm
    expect(res.femaleMinorDiaMm).toBeCloseTo(8 - ((5 * Math.sqrt(3)) / 8) * 1.25, 3);
    // d3 = 8 - 1.22686932 * 1.25 = 6.4664 mm
    expect(res.boltRootDiaMm).toBeCloseTo(8 - ((17 * Math.sqrt(3)) / 24) * 1.25, 3);
    expect(res.clearanceStatus).toBe('safe-extractor');
    // 1.5D M8 = 12.0 mm; blind drill depth = 12.0 + 4*1.25 = 17.0 mm
    expect(res.stiNominalInsertLengthMm).toBeCloseTo(12.0, 2);
    expect(res.stiMinBlindDrillDepthMm).toBeCloseTo(17.0, 2);
    expect(res.stiRecommendedDrillMm).toBe(8.3);
  });

  it('flags parent thread damage when swept drill diameter exceeds female minor crest', () => {
    const res = calculateThreadRepairAndExtraction(
      {
        ...createDefaultBrokenBoltInput(),
        boltDiaMm: 8.0,
        pitchMm: 1.25,
        customDrillMm: 6.5,
        centringErrorMm: 0.2, // swept = 6.9 mm > 6.647 mm D1
      },
      'mm'
    );
    expect(res.clearanceStatus).toBe('thread-damage-risk');
    expect(res.radialClearanceToFemaleCrestMm).toBeLessThan(0);
    expect(res.warnings.length).toBeGreaterThan(0);
  });

  it('ensures every published STI tap drill lies above the ASME/DIN basic minimum STI minor diameter', () => {
    for (const row of STI_INSERT_TABLE) {
      expect(row.stiDrillAluMm).toBeGreaterThanOrEqual(row.stiMinorMinMm - 0.05);
      expect(row.stiDrillSteelMm).toBeGreaterThanOrEqual(row.stiDrillAluMm);
    }
    expect(TIME_SERT_METRIC_TABLE.length).toBeGreaterThanOrEqual(10);
  });
});

describe('Shop Geometry Tool 7 — Compound Mitre & 3D RHS Frame Cut Verification', () => {
  it('matches exact analytical 4-sided 45° pyramid compound mitre (M = 35.264°, B = 30.000°, Ψ = 120.000°)', () => {
    const res = calculateCompoundMitre(
      {
        ...createDefaultCompoundMitreInput(),
        subMode: 'splayed-frame',
        planCornerAngleDeg: 90,
        wallSlopeFromHorizDeg: 45,
      },
      'mm'
    );
    expect(res.sawMiterAngleDeg).toBeCloseTo(35.264, 2);
    expect(res.sawBevelTiltDeg).toBeCloseTo(30.0, 3);
    expect(res.dihedralAngleDeg).toBeCloseTo(120.0, 2);
  });

  it('computes exact 3D RHS brace saw angles, 4-face wraparound setbacks, and 1:1 DXF wrap', () => {
    const res = calculateCompoundMitre(
      {
        ...createDefaultCompoundMitreInput(),
        subMode: 'rhs-brace',
        rhsWidthMm: 50,
        rhsHeightMm: 25,
        planYawDeg: 30,
        elevationPitchDeg: 20,
      },
      'mm'
    );
    const psi = (30 * Math.PI) / 180;
    const phi = (20 * Math.PI) / 180;
    const expectedTop = (Math.atan(Math.tan(psi) / Math.cos(phi)) * 180) / Math.PI;
    const expectedBevel = (Math.asin(Math.sin(phi) * Math.cos(psi)) * 180) / Math.PI;
    const expectedTrue = (Math.acos(Math.cos(phi) * Math.cos(psi)) * 180) / Math.PI;

    expect(res.sawMiterAngleDeg).toBeCloseTo(expectedTop, 2);
    expect(res.sawBevelTiltDeg).toBeCloseTo(expectedBevel, 2);
    expect(res.trueIncludedAngleDeg).toBeCloseTo(expectedTrue, 2);
    expect(res.widthSetbackMm).toBeCloseTo((50 * Math.tan(psi)) / Math.cos(phi), 2);
    expect(res.heightSetbackMm).toBeCloseTo(25 * Math.tan(phi), 2);
    expect(res.totalAxialCutEnvelopeMm).toBeCloseTo(res.widthSetbackMm + res.heightSetbackMm, 2);
    expect(res.wrapProfilePoints.length).toBe(5);
    expect(res.wrapProfilePoints[4].uMm).toBeCloseTo(150, 2);

    const dxf = buildShopGeometryDxf(
      'compound-mitre',
      calculateCircleCenter(createDefaultCircleCenterInput()),
      createDefaultTrilaterationInput(),
      calculateTrilateration(createDefaultTrilaterationInput()),
      calculateStringEllipse(createDefaultStringEllipseInput()),
      createDefaultDividerPcdInput(),
      calculateDividerPcd(createDefaultDividerPcdInput()),
      res
    );
    expect(dxf).toContain('LINE');
    expect(dxf).toContain('CENTERLINES');
  });
});

describe('Quick Stock Weight & Bar/Plate Offcut Estimator — Exact Section & Yield Verification', () => {
  it('computes exact EN 10219 rounded-corner RHS linear weight and kerf-compensated stick offcut', () => {
    // 50 x 25 x 2.5 mm Mild Steel (rho = 7850 kg/m³), auto R_o = 1.5*2.5 = 3.75 mm, R_i = 1.25 mm
    // A = 2*2.5*(50+25-5) - (4-pi)*(3.75^2 - 1.25^2) = 350 - 0.8584073 * 12.5 = 339.2699 mm²
    // kg/m = 339.2699e-6 * 7850 = 2.6633 kg/m
    const res = calculateStockWeight(createDefaultStockWeightInput(), 'mm');
    const expectedA = 2 * 2.5 * (50 + 25 - 5) - (4 - Math.PI) * (3.75 * 3.75 - 1.25 * 1.25);
    expect(res.crossSectionAreaMm2).toBeCloseTo(expectedA, 1);
    expect(res.weightPerMeterKg).toBeCloseTo(expectedA * 1e-6 * 7850, 3);
    // 4 pcs x 650 mm + 3*2 mm kerf = 2606 mm (+ 2 mm drop kerf = 2608 mm) -> 392 mm leftover on 3000 mm stick
    expect(res.partsPerStockUnit).toBe(4);
    expect(res.stockUnitsRequired).toBe(1);
    expect(res.remainingOffcutLengthMm).toBeCloseTo(392, 1);
  });

  it('computes exact round tube, hex bar, and flat sheet grid nesting yields', () => {
    const tubeRes = calculateStockWeight(
      {
        ...createDefaultStockWeightInput(),
        profile: 'round-tube',
        alloyId: '4130-t45',
        odMm: 45,
        wallMm: 2.5,
        partLengthMm: 1000,
        quantity: 1,
      },
      'mm'
    );
    const expectedTubeA = (Math.PI / 4) * (45 * 45 - 40 * 40);
    expect(tubeRes.crossSectionAreaMm2).toBeCloseTo(expectedTubeA, 1);
    expect(tubeRes.singlePartMassKg).toBeCloseTo(expectedTubeA * 1e-6 * 7850, 3);

    const hexRes = calculateStockWeight(
      {
        ...createDefaultStockWeightInput(),
        profile: 'hex-bar',
        alloyId: 'brass-c360',
        hexAfMm: 24,
        partLengthMm: 1000,
        quantity: 1,
      },
      'mm'
    );
    expect(hexRes.crossSectionAreaMm2).toBeCloseTo((Math.sqrt(3) / 2) * 24 * 24, 1);
    expect(hexRes.weightPerMeterKg).toBeCloseTo((Math.sqrt(3) / 2) * 576 * 1e-6 * 8500, 3);

    const sheetRes = calculateStockWeight(
      {
        ...createDefaultStockWeightInput(),
        profile: 'flat-sheet',
        alloyId: 'alu-5052',
        widthMm: 400,
        partLengthMm: 600,
        thicknessMm: 2.0,
        quantity: 10,
        kerfMm: 0,
        sheetStockWidthMm: 1200,
        sheetStockLengthMm: 2400,
      },
      'mm'
    );
    // 1200/400 = 3, 2400/600 = 4 -> 12 blanks per sheet -> 1 sheet needed for 10 blanks
    expect(sheetRes.partsPerStockUnit).toBe(12);
    expect(sheetRes.stockUnitsRequired).toBe(1);
    expect(sheetRes.weightPerSqmKg).toBeCloseTo(2.0 * 2.68, 2);
  });
});
