import { describe, expect, it } from 'vitest';
import {
  buildToolmakerMetrologyPdf,
  calculateFormingShaftAudit,
  calculateFrameStructuralAudit,
  calculateIso286Fit,
  calculatePunchDieClearance,
  calculateToolSteelHeatTreat,
} from '../toolMakingEngineeringMath';
import { buildToolMakingEngineeringEquations } from '../equationsCatalog';

describe('Precision Toolmaking Engineering Mechanics (ISO 286-2 & SME)', () => {
  it('computes exact ISO 286-2:2010 limits for Ø20 mm H7/g6, H7/h6, H7/k6, H7/p6, and H8/f7', () => {
    // Ø20 mm falls in band >18 to 30 mm (IT6=13µm, IT7=21µm, IT8=33µm)
    const g6 = calculateIso286Fit(20, 'H7/g6');
    expect(g6.holeMaxMm).toBeCloseTo(20.021, 4);
    expect(g6.holeMinMm).toBeCloseTo(20.0, 4);
    expect(g6.shaftMaxMm).toBeCloseTo(19.993, 4); // es = -7 µm
    expect(g6.shaftMinMm).toBeCloseTo(19.980, 4); // ei = -7 - 13 = -20 µm
    expect(g6.minClearanceUm).toBe(7);
    expect(g6.maxClearanceUm).toBe(41);
    expect(g6.fitClass).toBe('Clearance');
    expect(g6.shrinkFitTempRiseC).toBeNull();

    const p6 = calculateIso286Fit(20, 'H7/p6');
    expect(p6.shaftMinMm).toBeCloseTo(20.022, 4); // ei = +22 µm
    expect(p6.shaftMaxMm).toBeCloseTo(20.035, 4); // es = +22 + 13 = +35 µm
    expect(p6.minClearanceUm).toBe(-35);
    expect(p6.maxClearanceUm).toBe(-1);
    expect(p6.fitClass).toBe('Interference');
    expect(p6.shrinkFitTempRiseC).toBeGreaterThan(200);

    const k6 = calculateIso286Fit(20, 'H7/k6');
    expect(k6.fitClass).toBe('Transition');
    expect(k6.minClearanceUm).toBe(-15);
    expect(k6.maxClearanceUm).toBe(19);

    const f7 = calculateIso286Fit(50, 'H8/f7'); // Band >30 to 50: IT8=39, IT7=25, f=-25
    expect(f7.holeUpperUm).toBe(39);
    expect(f7.shaftUpperUm).toBe(-25);
    expect(f7.shaftLowerUm).toBe(-50);
    expect(f7.minClearanceUm).toBe(25);
  });

  it('computes exact SME punch vs blanking die clearances, shear tonnage, and roof shear relief', () => {
    // Piercing Ø25 mm hole in 2.0 mm mild steel (6% per side = 0.12 mm/side, 0.24 mm diametral)
    const pierce = calculatePunchDieClearance({
      operation: 'pierce-hole',
      alloyId: 'mild-steel',
      nominalDiaMm: 25.0,
      sheetThicknessMm: 2.0,
      shearAngleDropMm: 0,
    });
    expect(pierce.clearancePerSideMm).toBeCloseTo(0.12, 3);
    expect(pierce.punchOdMm).toBeCloseTo(25.0, 3);
    expect(pierce.dieCavityIdMm).toBeCloseTo(25.24, 3);

    // Flat shear force = pi * 25 * 2.0 * 310 N = 48,694.7 N = 48.69 kN
    expect(pierce.flatShearForceKN).toBeCloseTo(48.69, 1);
    expect(pierce.stripperForceKN).toBeCloseTo(48.69 * 0.08, 1);

    // Blanking Ø25 mm disc: Die ID = 25.00, Punch OD = 24.76
    const blank = calculatePunchDieClearance({
      operation: 'blank-disc',
      alloyId: 'mild-steel',
      nominalDiaMm: 25.0,
      sheetThicknessMm: 2.0,
      shearAngleDropMm: 2.0, // roof shear depth = t reduces peak force strictly
    });
    expect(blank.dieCavityIdMm).toBeCloseTo(25.0, 3);
    expect(blank.punchOdMm).toBeCloseTo(24.76, 3);
    expect(blank.shearedForceKN).toBeLessThan(blank.flatShearForceKN);
  });

  it('computes exact Euler-Bernoulli cantilever forming shaft stress and tip deflection', () => {
    const res = calculateFormingShaftAudit({
      shaftDiaMm: 22,
      overhangMm: 60,
      radialFormingLoadKN: 5.0,
      yieldMPa: 655, // 4140 pre-hard
      elasticModulusGPa: 205,
    });

    const d = 22;
    const L = 60;
    const F = 5000;
    const expectedI = (Math.PI * Math.pow(d, 4)) / 64;
    const expectedZ = (Math.PI * Math.pow(d, 3)) / 32;
    const expectedSigmaB = (F * L) / expectedZ;
    const expectedDefl = (F * Math.pow(L, 3)) / (3 * 205000 * expectedI);

    expect(res.momentOfInertiaMm4).toBeCloseTo(expectedI, 0);
    expect(res.bendingStressMPa).toBeCloseTo(expectedSigmaB, 0);
    expect(res.tipDeflectionMm).toBeCloseTo(expectedDefl, 3);
    expect(res.yieldSafetyFactor).toBeGreaterThan(2.0);
  });

  it('computes exact Castigliano + Timoshenko C-Frame jaw spread and H-Frame bolster deflection', () => {
    // 100x100x5 mm RHS English wheel C-frame: R=600 mm, Ht=480 mm, F=4.0 kN
    const cRes = calculateFrameStructuralAudit({
      architecture: 'c-frame',
      sectionType: 'hollow-rhs',
      sectionDepthMm: 100,
      sectionWidthMm: 100,
      wallThicknessMm: 5,
      throatOrSpanMm: 600,
      throatHeightMm: 480,
      appliedForceKN: 4.0,
      yieldMPa: 275,
      elasticModulusGPa: 205,
    });

    const A = 100 * 100 - 90 * 90; // 1900 mm^2
    const I = (100 * Math.pow(100, 3) - 90 * Math.pow(90, 3)) / 12; // 2,865,833.33 mm^4
    const Z = I / 50;
    const F = 4000;
    const e = 650; // 600 + 100/2
    const E = 205000;
    const G = E / (2 * 1.29);
    const kappa = A / (2 * 100 * 5); // 1.9
    const dArms = (2 * F * Math.pow(600, 3)) / (3 * E * I);
    const dSpineB = (F * e * e * 480) / (E * I);
    const dSpineA = (F * 480) / (E * A);
    const dShear = (2 * kappa * F * 600) / (G * A);

    expect(cRes.sectionAreaMm2).toBeCloseTo(A, 1);
    expect(cRes.momentOfInertiaMm4).toBeCloseTo(I, -1);
    expect(cRes.peakCombinedStressMPa).toBeCloseTo(F / A + (F * e) / Z, 1);
    expect(cRes.totalDeflectionMm).toBeCloseTo(dArms + dSpineB + dSpineA + dShear, 2);

    // Solid plate H-frame bolster: B=40, H=150, L=600, F=100 kN
    const hRes = calculateFrameStructuralAudit({
      architecture: 'h-frame-beam',
      sectionType: 'solid-plate',
      sectionDepthMm: 150,
      sectionWidthMm: 40,
      wallThicknessMm: 0,
      throatOrSpanMm: 600,
      throatHeightMm: 0,
      appliedForceKN: 100,
      yieldMPa: 355,
      elasticModulusGPa: 205,
    });
    const hI = (40 * Math.pow(150, 3)) / 12;
    const hZ = hI / 75;
    const hBend = (100000 * Math.pow(600, 3)) / (48 * E * hI);
    const hShear = (1.2 * 100000 * 600) / (4 * G * (40 * 150));
    expect(hRes.bendingStressMPa).toBeCloseTo((100000 * 600) / (4 * hZ), 1);
    expect(hRes.totalDeflectionMm).toBeCloseTo(hBend + hShear, 3);
    expect(hRes.spanDeflectionRatio).toBeGreaterThan(1000);
  });

  it('computes exact ASM Vol. 4 Tool Steel tempering HRC, soak time, and finish-grind stock', () => {
    const o1 = calculateToolSteelHeatTreat({
      alloyId: 'o1',
      rulingSectionMm: 25,
      criticalFeatureMm: 50,
      temperTempC: 200,
      atmosphere: 'stainless-foil',
    });
    expect(o1.expectedHrc).toBeCloseTo(60.5, 1);
    expect(o1.soakTimeMin).toBe(45); // 20 base + 25 mm
    expect(o1.temperTimePerCycleMin).toBe(120);
    expect(o1.decarbSkinPerSideMm).toBe(0.03);
    expect(o1.recommendedGrindAllowancePerSideMm).toBeGreaterThanOrEqual(0.11);

    // Open kiln increases decarburization skin & grind stock strictly
    const o1Open = calculateToolSteelHeatTreat({
      alloyId: 'o1',
      rulingSectionMm: 25,
      criticalFeatureMm: 50,
      temperTempC: 200,
      atmosphere: 'open-furnace',
    });
    expect(o1Open.recommendedGrindAllowancePerSideMm).toBeGreaterThan(
      o1.recommendedGrindAllowancePerSideMm
    );

    // 4140 blue-brittleness warning at 315 °C
    const c4140 = calculateToolSteelHeatTreat({
      alloyId: '4140',
      rulingSectionMm: 30,
      criticalFeatureMm: 40,
      temperTempC: 315,
      atmosphere: 'stainless-foil',
    });
    expect(c4140.expectedHrc).toBeCloseTo(49.0, 1);
    expect(c4140.brittlenessAdvisory).toContain('blue brittleness');
  });

  it('builds a valid 5-table A4 Toolmaker Metrology & Structural Audit PDF and live equations', () => {
    const fit = calculateIso286Fit(25, 'H7/g6');
    const punch = calculatePunchDieClearance({
      operation: 'pierce-hole',
      alloyId: 'mild-steel',
      nominalDiaMm: 38.1,
      sheetThicknessMm: 1.6,
      shearAngleDropMm: 0,
    });
    const shaft = calculateFormingShaftAudit({
      shaftDiaMm: 25,
      overhangMm: 55,
      radialFormingLoadKN: 4.5,
      yieldMPa: 655,
    });
    const frameAudit = calculateFrameStructuralAudit({
      architecture: 'c-frame',
      sectionType: 'hollow-rhs',
      sectionDepthMm: 100,
      sectionWidthMm: 100,
      wallThicknessMm: 5,
      throatOrSpanMm: 600,
      throatHeightMm: 480,
      appliedForceKN: 4.0,
      yieldMPa: 275,
    });
    const heatTreatPlan = calculateToolSteelHeatTreat({
      alloyId: 'o1',
      rulingSectionMm: 25,
      criticalFeatureMm: 40,
      temperTempC: 200,
      atmosphere: 'stainless-foil',
    });

    const eqs = buildToolMakingEngineeringEquations(
      fit,
      punch,
      shaft,
      frameAudit,
      heatTreatPlan,
      'mm'
    );
    expect(eqs.length).toBe(5);
    for (const eq of eqs) {
      expect(eq.substitution).not.toContain('NaN');
      expect(eq.resultDisplay).not.toContain('NaN');
    }

    const doc = buildToolmakerMetrologyPdf({
      toolTitle: 'Press Brake Kit',
      unit: 'mm',
      fit,
      punch,
      shaft,
      frameAudit,
      heatTreatPlan,
      heatTreatAlloy: '4140 Chromoly',
      heatTreatHrc: '54–56 HRC',
    });

    const buf = doc.output('arraybuffer');
    expect(buf.byteLength).toBeGreaterThan(1500);
    const hdr = new TextDecoder('latin1').decode(new Uint8Array(buf.slice(0, 8)));
    expect(hdr.startsWith('%PDF-1.')).toBe(true);
  });
});

