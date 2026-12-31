import { describe, expect, it } from 'vitest';
import {
  formatLapTime,
  simulateLapTime,
  TRACK_PRESETS,
} from '../lapTimeSimMath';
import { createDefaultPerformanceSimInput } from '../performanceSimMath';

describe('lapTimeSimMath — QSS backward-forward club circuit & sprint lap-time solver', () => {
  it('matches official verified circuit lengths for Brands Hatch Indy, Silverstone National, Cadwell Park Full & Hillclimb', () => {
    const sumLen = (id: string) => {
      const t = TRACK_PRESETS.find((p) => p.id === id);
      expect(t).toBeDefined();
      return t!.segments.reduce((acc, s) => acc + s.lengthM, 0);
    };
    expect(sumLen('brands-hatch-indy')).toBe(1944);
    expect(sumLen('silverstone-national')).toBe(2639);
    expect(sumLen('cadwell-park-full')).toBe(3540);
    expect(sumLen('club-hillclimb-1000m')).toBe(1000);
  });

  it('produces physically realistic Escort Mk2 Gr.4 lap time on Brands Hatch Indy with cyclic flying-lap continuity', () => {
    const car = createDefaultPerformanceSimInput();
    const track = TRACK_PRESETS.find((p) => p.id === 'brands-hatch-indy')!;
    const res = simulateLapTime(car, track);

    // Classic ~220 hp Gr.4 tarmac Escort on semi-slicks around Brands Hatch Indy (~52–64 s)
    expect(res.totalDistanceM).toBeCloseTo(1944, 0);
    expect(res.totalLapTimeSec).toBeGreaterThan(45);
    expect(res.totalLapTimeSec).toBeLessThan(72);
    expect(res.maxSpeedMph).toBeGreaterThan(85);
    expect(res.minSpeedMph).toBeGreaterThan(22);
    expect(res.minSpeedMph).toBeLessThan(res.maxSpeedMph);

    // Flying lap start & finish speed continuity (within ~3 mph after 2-pass cyclic convergence)
    const firstSpd = res.trace[0].speedMph;
    const lastSpd = res.trace[res.trace.length - 1].speedMph;
    expect(Math.abs(firstSpd - lastSpd)).toBeLessThan(4.0);
  });

  it('starts from v = 0 mph on standing-start hillclimb / sprint presets', () => {
    const car = createDefaultPerformanceSimInput();
    const hillclimb = TRACK_PRESETS.find((p) => p.id === 'club-hillclimb-1000m')!;
    const res = simulateLapTime(car, hillclimb);

    expect(res.isClosedCircuit).toBe(false);
    expect(res.trace[0].speedMph).toBeCloseTo(0, 2);
    expect(res.totalLapTimeSec).toBeGreaterThan(25);
    expect(res.totalLapTimeSec).toBeLessThan(65);
  });

  it('improves lap time monotonically with higher power, lighter weight, stickier tyres, and added downforce', () => {
    const base = createDefaultPerformanceSimInput();
    const track = TRACK_PRESETS.find((p) => p.id === 'silverstone-national')!;
    const baseLap = simulateLapTime(base, track).totalLapTimeSec;

    const morePower = simulateLapTime(
      { ...base, drivetrain: { ...base.drivetrain, peakTorqueNm: base.drivetrain.peakTorqueNm * 1.25 } },
      track
    ).totalLapTimeSec;
    const lighterCar = simulateLapTime(
      { ...base, vehicleMassKg: base.vehicleMassKg - 150 },
      track
    ).totalLapTimeSec;
    const stickierTires = simulateLapTime(
      { ...base, tireMuPeak: base.tireMuPeak + 0.25 },
      track
    ).totalLapTimeSec;
    const moreDownforce = simulateLapTime(
      { ...base, downforceClA: base.downforceClA + 0.8 },
      track
    ).totalLapTimeSec;

    expect(morePower).toBeLessThan(baseLap);
    expect(lighterCar).toBeLessThan(baseLap);
    expect(stickierTires).toBeLessThan(baseLap);
    expect(moreDownforce).toBeLessThan(baseLap);
  });

  it('formats lap times cleanly for sub-minute and multi-minute laps', () => {
    expect(formatLapTime(56.42)).toBe('56.42 s');
    expect(formatLapTime(95.07)).toBe('1:35.07');
    expect(formatLapTime(0)).toBe('—');
  });
});
