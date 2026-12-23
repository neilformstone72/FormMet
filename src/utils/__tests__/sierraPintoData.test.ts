import { describe, expect, it } from 'vitest';
import {
  PINTO_CLEARANCE_SPECS,
  PINTO_ENGINE_VARIANTS,
  PINTO_TORQUE_SPECS,
  SIERRA_GEARBOX_SERVICE_SPECS,
  SIERRA_HAYNES_METADATA,
  buildSierraPintoCsv,
  getCalculatedDisplacementCc,
} from '../../data/sierraPintoData';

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

  it('exports valid CSV covering engine variants, torques, clearances, and gearbox fluids', () => {
    expect(PINTO_ENGINE_VARIANTS).toHaveLength(7);
    expect(PINTO_TORQUE_SPECS.length).toBeGreaterThanOrEqual(16);
    expect(SIERRA_GEARBOX_SERVICE_SPECS).toHaveLength(6);

    const csv = buildSierraPintoCsv();
    expect(csv).toContain('Section,Item,Applicability,Value,Notes,Source_Ref');
    expect(csv).toContain('2.0 SOHC (NES / NET)');
    expect(csv).toContain('5-speed Type N / Type 9');
  });
});
