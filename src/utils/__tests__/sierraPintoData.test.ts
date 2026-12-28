import { describe, expect, it } from 'vitest';
import {
  BGH_GEARTECH_SOURCE,
  BGH_TYPE9_SPORTING_SPECS,
  PINTO_CLEARANCE_SPECS,
  PINTO_ENGINE_VARIANTS,
  PINTO_TORQUE_SPECS,
  SIERRA_GEARBOX_SERVICE_SPECS,
  SIERRA_HAYNES_METADATA,
  buildSierraPintoCsv,
  getCalculatedDisplacementCc,
} from '../../data/sierraPintoData';
import { GEARBOX_PRESETS, calculateGearbox } from '../raceRallyRefMath';
import {
  COMMON_DIFF_RATIOS,
  TRANSMISSION_PRESETS,
  calculateTransmissionSetup,
  createDefaultTransmissionSetup,
} from '../transmissionMath';

describe('Haynes Ford Sierra SOHC Pinto & Gearbox dataset', () => {
  it('computes exact cylinder displacement matching Haynes bore & stroke', () => {
    const pinto20 = PINTO_ENGINE_VARIANTS.find((v) => v.id === 'pinto-20-nes');
    expect(pinto20).toBeDefined();
    expect(getCalculatedDisplacementCc(pinto20!.boreMm, pinto20!.strokeMm)).toBeCloseTo(1994.0, 1);

    const pinto18 = PINTO_ENGINE_VARIANTS.find((v) => v.id === 'pinto-18-reb');
    expect(pinto18).toBeDefined();
    expect(getCalculatedDisplacementCc(pinto18!.boreMm, pinto18!.strokeMm)).toBeCloseTo(1796.3, 1);

    const pinto13 = PINTO_ENGINE_VARIANTS.find((v) => v.id === 'pinto-13-jct');
    expect(pinto13).toBeDefined();
    expect(getCalculatedDisplacementCc(pinto13!.boreMm, pinto13!.strokeMm)).toBeCloseTo(1294.7, 1);
  });

  it('explicitly records missing drivetrain chapters and PDF anomaly flags', () => {
    expect(SIERRA_HAYNES_METADATA.missingChapters).toHaveLength(5);
    expect(SIERRA_HAYNES_METADATA.pdfSrc).toBe(
      '/assets/aistudio/Haynes_Ford_Sierra_Service_And_Repair_Manual_a16ec6c8.pdf'
    );

    const pre85RingGap = PINTO_CLEARANCE_SPECS.find((c) => c.id === 'ring-gap-20-pre85');
    expect(pre85RingGap?.value).toBe('0.038–0.048 mm');
    expect(pre85RingGap?.anomalyFlag).toBeTruthy();
  });

  it('exports valid CSV covering engine variants, torques, clearances, gearbox fluids, and BGH Type 9 specs', () => {
    expect(PINTO_ENGINE_VARIANTS).toHaveLength(7);
    expect(PINTO_TORQUE_SPECS.length).toBeGreaterThanOrEqual(16);
    expect(SIERRA_GEARBOX_SERVICE_SPECS).toHaveLength(6);
    expect(BGH_TYPE9_SPORTING_SPECS).toHaveLength(4);
    expect(BGH_GEARTECH_SOURCE.url).toBe('https://www.bghgeartech.co.uk/html/5_speed.html');

    const csv = buildSierraPintoCsv();
    expect(csv).toContain('Section,Item,Applicability,Value,Notes,Source_Ref');
    expect(csv).toContain('2.0 SOHC (NES / NET)');
    expect(csv).toContain('5-speed Type N / Type 9');
    expect(csv).toContain('BGH Type 9 Sporting');
    expect(csv).toContain('E8 2.8 Sporting Close HD Synchro 3rd/4th');
  });

  it('registers verified BGH Geartech E2/E6/E7/E8 presets accurately without shifting default TRANSMISSION_PRESETS[1]', () => {
    expect(TRANSMISSION_PRESETS[1].id).toBe('ford-type9-sccr');
    expect(COMMON_DIFF_RATIOS).toContain(3.77);

    const expected: Record<string, number[]> = {
      'bgh-type9-e2': [2.98, 1.97, 1.37, 1.0, 0.82],
      'bgh-type9-e6': [2.75, 1.81, 1.26, 1.0, 0.85],
      'bgh-type9-e7': [2.66, 1.75, 1.26, 1.0, 0.84],
      'bgh-type9-e8': [2.66, 1.75, 1.26, 1.0, 0.82],
    };

    for (const [id, ratios] of Object.entries(expected)) {
      const txPreset = TRANSMISSION_PRESETS.find((p) => p.id === id);
      const refPreset = GEARBOX_PRESETS.find((p) => p.id === id);
      expect(txPreset?.ratios).toEqual(ratios);
      expect(refPreset?.ratios).toEqual(ratios);
    }
  });

  it('computes exact 195/50R15 speed-in-gear and 70 mph cruise RPM for BGH E8 with 4.11 diff', () => {
    const e8 = GEARBOX_PRESETS.find((p) => p.id === 'bgh-type9-e8')!;
    const res = calculateGearbox({
      presetId: e8.id,
      ratios: e8.ratios,
      finalDrive: 4.11,
      tireWidthMm: 195,
      tireAspectPct: 50,
      rimDiaIn: 15,
      redlineRpm: 7500,
      shiftRpm: 7500,
      engineTorqueNm: 230,
    });

    // Exact 195/50R15 geometry: 15*25.4 + 2*(195*0.50) = 381 + 195 = 576.0 mm
    expect(res.tireDiaMm).toBeCloseTo(576.0, 6);
    const loadedCircMm = Math.PI * 576.0 * 0.97;
    expect(res.tireCircMm).toBeCloseTo(loadedCircMm, 6);

    // Exact 70 mph (112.65408 km/h) RPM in 0.82 5th with 4.11 diff:
    const expected70MphRpm = ((112.65408 / ((loadedCircMm / 1_000_000) * 60)) * 0.82 * 4.11);
    expect(res.rpmAt70MphTopGear).toBeCloseTo(expected70MphRpm, 1);

    // Also verify Transmission workspace engine matches when tireGrowthPct = 0
    const txSetup = {
      ...createDefaultTransmissionSetup('BGH E8'),
      presetId: e8.id,
      ratios: e8.ratios,
      finalDrive: 4.11,
      tireWidthMm: 195,
      tireAspectPct: 50,
      rimDiaIn: 15,
      loadedRadiusFactor: 0.97,
      tireGrowthPct: 0,
      redlineRpm: 7500,
      shiftRpm: 7500,
    };
    const txRes = calculateTransmissionSetup(txSetup, 900, 72);
    expect(txRes.tireDiaMm).toBeCloseTo(576.0, 6);
    expect(txRes.rpmAt70MphTopGear).toBeCloseTo(expected70MphRpm, 1);
  });
});
