import { describe, expect, it } from 'vitest';
import {
  createDefaultPerformanceSimInput,
  evaluateTireFriction,
  simulateVehiclePerformance,
  solveSteadyStateCorneringG,
} from '../performanceSimMath';

describe('performanceSimMath — first-principles vehicle dynamics', () => {
  it('produces realistic Escort Mk2 Gr.4 baseline benchmarks', () => {
    const input = createDefaultPerformanceSimInput();
    const res = simulateVehiclePerformance(input);

    // 940 kg + 90 kg = 1030 kg running mass
    expect(res.runningMassKg).toBe(1030);
    expect(res.peakEngineHp).toBeGreaterThan(180);
    expect(res.peakEngineHp).toBeLessThan(300);

    // Realistic 0-60 mph, 0-100 mph, 1/4 mile, Vmax, cornering G & 60-0 braking
    expect(res.zeroTo60MphSec).not.toBeNull();
    expect(res.zeroTo60MphSec!).toBeGreaterThan(3.5);
    expect(res.zeroTo60MphSec!).toBeLessThan(7.5);

    expect(res.zeroTo100MphSec).not.toBeNull();
    expect(res.zeroTo100MphSec!).toBeGreaterThan(res.zeroTo60MphSec! + 3.0);
    expect(res.zeroTo100MphSec!).toBeLessThan(18.0);

    expect(res.quarterMileTimeSec).not.toBeNull();
    expect(res.quarterMileTimeSec!).toBeGreaterThan(11.5);
    expect(res.quarterMileTimeSec!).toBeLessThan(16.0);
    expect(res.quarterMileTrapMph!).toBeGreaterThan(85);
    expect(res.quarterMileTrapMph!).toBeLessThan(125);

    expect(res.topSpeedMph).toBeGreaterThan(105);
    expect(res.topSpeedMph).toBeLessThan(150);

    expect(res.mechCorneringG).toBeGreaterThan(0.95);
    expect(res.mechCorneringG).toBeLessThan(1.35);

    expect(res.braking60To0M).toBeGreaterThan(22);
    expect(res.braking60To0M).toBeLessThan(45);
  });

  it('satisfies exact Static Stability Factor identity SSF = t_avg / (2 * h_CG)', () => {
    const input = createDefaultPerformanceSimInput();
    input.frontTrackMm = 1440;
    input.rearTrackMm = 1400;
    input.cgHeightMm = 450;

    const res = simulateVehiclePerformance(input);
    const expectedSsf = (0.5 * (1.44 + 1.4)) / (2 * 0.45);
    expect(res.staticStabilityFactorG).toBeCloseTo(expectedSsf, 6);
  });

  it('monotonicity: higher torque improves 0-60 & 0-100, higher mass worsens both', () => {
    const base = createDefaultPerformanceSimInput();
    const resBase = simulateVehiclePerformance(base);

    const morePower = {
      ...base,
      drivetrain: { ...base.drivetrain, peakTorqueNm: base.drivetrain.peakTorqueNm * 1.25 },
    };
    const resPower = simulateVehiclePerformance(morePower);
    expect(resPower.zeroTo60MphSec!).toBeLessThan(resBase.zeroTo60MphSec!);
    expect(resPower.zeroTo100MphSec!).toBeLessThan(resBase.zeroTo100MphSec!);

    const heavier = { ...base, vehicleMassKg: base.vehicleMassKg + 250 };
    const resHeavy = simulateVehiclePerformance(heavier);
    expect(resHeavy.zeroTo60MphSec!).toBeGreaterThan(resBase.zeroTo60MphSec!);
    expect(resHeavy.zeroTo100MphSec!).toBeGreaterThan(resBase.zeroTo100MphSec!);
  });

  it('physics of drive layout: AWD launches harder than RWD, RWD harder than FWD on high power', () => {
    const base = createDefaultPerformanceSimInput();
    base.drivetrain = { ...base.drivetrain, peakTorqueNm: 380 };
    base.tireMuPeak = 1.0;

    const rwd = simulateVehiclePerformance({ ...base, driveType: 'rwd' });
    const fwd = simulateVehiclePerformance({ ...base, driveType: 'fwd' });
    const awd = simulateVehiclePerformance({ ...base, driveType: 'awd' });

    expect(awd.peakLaunchG).toBeGreaterThan(rwd.peakLaunchG);
    expect(rwd.peakLaunchG).toBeGreaterThan(fwd.peakLaunchG);
    expect(awd.zeroTo60MphSec!).toBeLessThan(rwd.zeroTo60MphSec!);
    expect(rwd.zeroTo60MphSec!).toBeLessThan(fwd.zeroTo60MphSec!);
  });

  it('classifies gear-redline vs aero-power top speed accurately', () => {
    const base = createDefaultPerformanceSimInput();

    // Very short diff -> hits rev limiter before aero ceiling
    const shortDiff = {
      ...base,
      drivetrain: { ...base.drivetrain, finalDrive: 5.14 },
    };
    const resShort = simulateVehiclePerformance(shortDiff);
    expect(resShort.topSpeedLimiter).toBe('gear-redline');
    expect(resShort.topSpeedMph).toBeCloseTo(resShort.gearLimitedTopSpeedMph, 1);

    // Very tall diff + high drag -> runs out of wheel force before redline
    const tallHighDrag = {
      ...base,
      dragCdA: 1.25,
      drivetrain: { ...base.drivetrain, finalDrive: 2.9, peakTorqueNm: 170 },
    };
    const resTall = simulateVehiclePerformance(tallHighDrag);
    expect(resTall.topSpeedLimiter).toBe('aero-power');
    expect(resTall.topSpeedMph).toBeLessThan(resTall.gearLimitedTopSpeedMph - 5);
  });

  it('aero downforce raises high-speed cornering G while aero lift lowers it', () => {
    const base = createDefaultPerformanceSimInput();
    const resDownforce = simulateVehiclePerformance({
      ...base,
      downforceClA: 0.85,
      aeroFrontPct: 53,
    });
    const resLift = simulateVehiclePerformance({
      ...base,
      downforceClA: -0.25,
      aeroFrontPct: 53,
    });

    // At 100 mph (44.704 m/s), ClA = 0.85 m^2 adds ~1040 N (~10.3% of weight) -> ~+0.09 G net after load sensitivity
    expect(resDownforce.aeroCorneringGAt100Mph).toBeGreaterThan(
      resDownforce.mechCorneringG + 0.06
    );
    expect(resLift.aeroCorneringGAt100Mph).toBeLessThan(resLift.mechCorneringG - 0.02);
    expect(resDownforce.aeroCorneringGAt100Mph).toBeGreaterThan(resLift.aeroCorneringGAt100Mph + 0.1);
  });

  it('load sensitivity reduces effective mu as wheel vertical load increases', () => {
    const fz0 = 2500;
    const muLight = evaluateTireFriction(1500, fz0, 1.2, 0.12);
    const muRef = evaluateTireFriction(2500, fz0, 1.2, 0.12);
    const muHeavy = evaluateTireFriction(4000, fz0, 1.2, 0.12);

    expect(muLight).toBeGreaterThan(muRef);
    expect(muRef).toBeCloseTo(1.2, 6);
    expect(muHeavy).toBeLessThan(muRef);

    // With zero load sensitivity & matched frontRollFrac = staticFrontFrac, maxLatG equals muPeak
    const ideal = solveSteadyStateCorneringG(15, {
      massKg: 1000,
      staticFrontFrac: 0.5,
      frontTrackM: 1.5,
      rearTrackM: 1.5,
      cgHeightM: 0.45,
      frontRollFrac: 0.5,
      muPeak: 1.15,
      loadSensitivity: 0,
      downforceClA: 0,
      aeroFrontFrac: 0.5,
      airDensity: 1.225,
    });
    expect(ideal.maxLatG).toBeCloseTo(1.15, 2);
    expect(ideal.limitingAxle).toBe('neutral');
  });
});
