import { describe, expect, it } from 'vitest';
import {
  calculateAnnularEffectiveRadiusMm,
  calculateBrakeSystem,
  CAST_IRON_CP_J_KGK,
  createDefaultBrakeSystemInput,
  G_BRAKE,
  ROTOR_HEAT_PARTITION_ALPHA,
  syncBrakeInputFromCarProfile,
} from '../brakeSystemMath';
import { createCarProfileFromPreset } from '../carProfileStorage';

describe('brakeSystemMath — first-principles hydraulics, bias & rotor thermal physics', () => {
  it('computes exact uniform-pressure annular effective radius R_eff = (2/3)(Ro^3 - Ri^3)/(Ro^2 - Ri^2)', () => {
    // 285 mm disc, 2 mm edge clearance => Ro = 140.5 mm; 46 mm pad => Ri = 94.5 mm
    const Ro = 140.5;
    const Ri = 94.5;
    const expected = (2 / 3) * ((Ro ** 3 - Ri ** 3) / (Ro ** 2 - Ri ** 2));
    const computed = calculateAnnularEffectiveRadiusMm(285, 46, 2);
    expect(computed).toBeCloseTo(expected, 6);
    // Uniform-pressure annulus effective radius is strictly greater than arithmetic mean radius (Ro+Ri)/2
    expect(computed).toBeGreaterThan((Ro + Ri) / 2);
  });

  it('matches exact Pascal line pressure P = F_pushrod / A_mc in bar and PSI', () => {
    const input = createDefaultBrakeSystemInput();
    const res = calculateBrakeSystem(input);

    const totalPushrodN = input.pedalForceN * input.pedalRatio;
    const fFrontN = totalPushrodN * (input.balanceBarFrontPct / 100);
    const fRearN = totalPushrodN * (1 - input.balanceBarFrontPct / 100);

    const areaFrontMm2 = Math.PI * ((input.frontMcDiaIn * 25.4) / 2) ** 2;
    const areaRearMm2 = Math.PI * ((input.rearMcDiaIn * 25.4) / 2) ** 2;

    // 1 MPa = 1 N/mm^2 = 10 bar
    expect(res.frontLineBar).toBeCloseTo((fFrontN / areaFrontMm2) * 10, 4);
    expect(res.rearLineBar).toBeCloseTo((fRearN / areaRearMm2) * 10, 4);
  });

  it('shifts hydraulic bias forward monotonically with smaller front MC bore or forward balance bar', () => {
    const base = createDefaultBrakeSystemInput();
    const baseRes = calculateBrakeSystem(base);

    const smallerFrontMc = calculateBrakeSystem({ ...base, frontMcDiaIn: 0.625, rearMcDiaIn: 0.8125 });
    const largerFrontMc = calculateBrakeSystem({ ...base, frontMcDiaIn: 0.8125, rearMcDiaIn: 0.625 });
    expect(smallerFrontMc.actualFrontBiasPct).toBeGreaterThan(baseRes.actualFrontBiasPct);
    expect(largerFrontMc.actualFrontBiasPct).toBeLessThan(baseRes.actualFrontBiasPct);

    const barFwd = calculateBrakeSystem({ ...base, balanceBarFrontPct: 58 });
    const barRear = calculateBrakeSystem({ ...base, balanceBarFrontPct: 44 });
    expect(barFwd.actualFrontBiasPct).toBeGreaterThan(barRear.actualFrontBiasPct);
  });

  it('triggers Rear Locks First (Unstable!) warning when actual front bias falls below ideal at target decel', () => {
    const base = createDefaultBrakeSystemInput();
    const rearHeavy = calculateBrakeSystem({
      ...base,
      frontMcDiaIn: 0.875,
      rearMcDiaIn: 0.625,
      balanceBarFrontPct: 42,
    });
    expect(rearHeavy.actualFrontBiasPct).toBeLessThan(rearHeavy.idealFrontBiasAtTargetG);
    expect(rearHeavy.lockupOrder).toBe('Rear Locks First (Unstable!)');
    expect(rearHeavy.warnings.some((w) => w.toLowerCase().includes('rear'))).toBe(true);
  });

  it('scales pedal travel inversely with MC cross-sectional area (smaller bore = longer stroke, lower effort)', () => {
    const smallBores = calculateBrakeSystem({
      ...createDefaultBrakeSystemInput(),
      frontMcDiaIn: 0.625,
      rearMcDiaIn: 0.625,
    });
    const bigBores = calculateBrakeSystem({
      ...createDefaultBrakeSystemInput(),
      frontMcDiaIn: 0.875,
      rearMcDiaIn: 0.875,
    });
    expect(smallBores.pedalForceFor1G_N).toBeLessThan(bigBores.pedalForceFor1G_N);
    expect(smallBores.pedalTravelAt1G_Mm).toBeGreaterThan(bigBores.pedalTravelAt1G_Mm);
  });

  it('conserves kinetic energy in cast-iron rotor single-stop thermal rise ΔT = α·E_rotor / (m·c_p)', () => {
    const input = createDefaultBrakeSystemInput();
    const res = calculateBrakeSystem(input);

    const v1 = input.thermalStartKmh / 3.6;
    const v2 = input.thermalEndKmh / 3.6;
    const totalEnergyJ = 0.5 * input.vehicleMassKg * (v1 * v1 - v2 * v2);
    expect(res.singleStopEnergyKJ).toBeCloseTo(totalEnergyJ / 1000, 3);

    const frontPerRotorJ =
      totalEnergyJ * (res.actualFrontBiasPct / 100) * 0.5 * ROTOR_HEAT_PARTITION_ALPHA;
    const expectedFrontDeltaC = frontPerRotorJ / (input.frontRotorMassKg * CAST_IRON_CP_J_KGK);
    expect(res.frontRotorSingleStopDeltaC).toBeCloseTo(expectedFrontDeltaC, 3);
    expect(res.frontRotorPeakRepeatedC).toBeGreaterThan(
      input.ambientTempC + res.frontRotorSingleStopDeltaC
    );
  });

  it('computes ideal Limpert front bias W_f/W + (h/L)*g exactly along the curve', () => {
    const input = createDefaultBrakeSystemInput();
    const res = calculateBrakeSystem(input);
    const pt1g = res.curve.find((p) => Math.abs(p.decelG - 1.0) < 0.001);
    expect(pt1g).toBeDefined();
    const expectedIdeal1G =
      (input.staticFrontPct / 100 + (input.cgHeightMm / input.wheelbaseMm) * 1.0) * 100;
    expect(pt1g!.idealFrontPct).toBeCloseTo(expectedIdeal1G, 1);
    expect(pt1g!.idealFrontForceN + pt1g!.idealRearForceN).toBeCloseTo(
      input.vehicleMassKg * G_BRAKE,
      1
    );
  });

  it('syncs CarProfile mass, geometry, discs & tyres cleanly into BrakeSystemInput', () => {
    const car = createCarProfileFromPreset('escort-mk2-gr4-tarmac');
    const synced = syncBrakeInputFromCarProfile(createDefaultBrakeSystemInput(), car);
    expect(synced.vehicleMassKg).toBe(car.vehicleMassKg + 90);
    expect(synced.wheelbaseMm).toBe(car.wheelbaseMm);
    expect(synced.frontDiscDiaMm).toBe(car.frontDiscDiaMm);
    expect(synced.rearDiscDiaMm).toBe(car.rearDiscDiaMm);
    expect(synced.tireRadiusMm).toBe(car.tireRadiusMm);
  });
});
