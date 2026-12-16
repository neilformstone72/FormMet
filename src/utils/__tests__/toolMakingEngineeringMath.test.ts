import { describe, expect, it } from 'vitest';
import {
  buildToolmakerMetrologyPdf,
  calculateFormingShaftAudit,
  calculateIso286Fit,
  calculatePunchDieClearance,
} from '../toolMakingEngineeringMath';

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

  it('builds a valid A4 Toolmaker Metrology & Fit Card PDF', () => {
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

    const doc = buildToolmakerMetrologyPdf({
      toolTitle: 'Press Brake Kit',
      unit: 'mm',
      fit,
      punch,
      shaft,
      heatTreatAlloy: '4140 Chromoly',
      heatTreatHrc: '54–56 HRC',
    });

    const buf = doc.output('arraybuffer');
    expect(buf.byteLength).toBeGreaterThan(1000);
    const hdr = new TextDecoder('latin1').decode(new Uint8Array(buf.slice(0, 8)));
    expect(hdr.startsWith('%PDF-1.')).toBe(true);
  });
});
