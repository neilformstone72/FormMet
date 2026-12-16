import { describe, expect, it } from 'vitest';
import {
  createDefaultMsukNcrAuditInput,
  evaluateMsukNcr2026,
  extractMsukCageMetrics,
} from '../msukNcrCompliance';
import { calculateCageAssembly } from '../cageAssemblyMath';
import {
  createDefaultCageDimensions,
  createDefaultFiaPrimarySpec,
  createDefaultFiaSecondarySpec,
  buildCageGeometryFromTemplate,
} from '../cageTemplates';
import { buildMsukNcr2026Pdf } from '../tracksideSetupExporters';
import { CAR_PROFILE_PRESETS, CarProfile } from '../carProfileStorage';

function makeFiaCage(ruleStandard: 'msuk-ncr-2026' | 'fia-appj', materialId = 'cds-e355') {
  const dims = createDefaultCageDimensions('mm');
  const primarySpec = { ...createDefaultFiaPrimarySpec('mm'), materialId };
  const secondarySpec = { ...createDefaultFiaSecondarySpec('mm'), materialId };
  const built = buildCageGeometryFromTemplate(
    'fia-6pt',
    dims,
    primarySpec,
    secondarySpec,
    'mm',
    145,
    128
  );
  return {
    templateId: 'fia-6pt' as const,
    projectName: 'NCR 2026 Test Cage',
    ruleStandard,
    primarySpec,
    secondarySpec,
    stockStickLength: 6000,
    sawKerf: 2.4,
    weldGap: 1.0,
    dimensions: dims,
    nodes: built.nodes,
    members: built.members.map((m) =>
      m.role === 'suspension' || m.role === 'chassis-rail' ? m : { ...m, materialId }
    ),
  };
}

describe('Motorsport UK NCR 2026 Edition 5 Compliance Engine', () => {
  it('passes all 13 Chapter 7 clauses for a compliant competition specification', () => {
    const input = createDefaultMsukNcrAuditInput(1998, 'Escort Mk2');
    const report = evaluateMsukNcr2026(input);

    expect(report.edition).toBe('Motorsport UK NCR 2026 Edition 5');
    expect(report.clauses).toHaveLength(13);
    expect(report.failCount).toBe(0);
    expect(report.warnCount).toBe(0);
    expect(report.overallVerdict).toBe('SCRUTINEERING READY');
  });

  it('enforces 2.0 L (<=2000 cc) vs 3.0 L (>2000 cc) oil catch tank thresholds', () => {
    const under2L = evaluateMsukNcr2026({
      ...createDefaultMsukNcrAuditInput(2000),
      catchTankLitres: 2.0,
    });
    expect(under2L.clauses.find((c) => c.id === 'ncr-catch-tank')?.status).toBe('pass');

    const over2LFail = evaluateMsukNcr2026({
      ...createDefaultMsukNcrAuditInput(2494),
      catchTankLitres: 2.0,
    });
    expect(over2LFail.clauses.find((c) => c.id === 'ncr-catch-tank')?.status).toBe('fail');

    const over2LPass = evaluateMsukNcr2026({
      ...createDefaultMsukNcrAuditInput(2494),
      catchTankLitres: 3.0,
    });
    expect(over2LPass.clauses.find((c) => c.id === 'ncr-catch-tank')?.status).toBe('pass');
  });

  it('enforces FHR (-20 deg) vs non-FHR (-45 deg) harness shoulder limits and rejects upward angles', () => {
    const base = createDefaultMsukNcrAuditInput(1600);
    expect(
      evaluateMsukNcr2026({ ...base, fhrInUse: true, harnessShoulderAngleDeg: -20 })
        .clauses.find((c) => c.id === 'ncr-harness-angle')?.status
    ).toBe('pass');
    expect(
      evaluateMsukNcr2026({ ...base, fhrInUse: true, harnessShoulderAngleDeg: -25 })
        .clauses.find((c) => c.id === 'ncr-harness-angle')?.status
    ).toBe('fail');
    expect(
      evaluateMsukNcr2026({ ...base, fhrInUse: false, harnessShoulderAngleDeg: -35 })
        .clauses.find((c) => c.id === 'ncr-harness-angle')?.status
    ).toBe('pass');
    expect(
      evaluateMsukNcr2026({ ...base, fhrInUse: false, harnessShoulderAngleDeg: 3 })
        .clauses.find((c) => c.id === 'ncr-harness-angle')?.status
    ).toBe('fail');
  });

  it('flags non-compliant yield (<350 N/mm²), tight CLR/ovalisation, plates, rain light, fire service, and tow eyes', () => {
    const bad = evaluateMsukNcr2026({
      ...createDefaultMsukNcrAuditInput(1800),
      tubeMinYieldMPa: 250,
      minBendClrRatio: 2.5,
      maxOvalizationPct: 14,
      backstayAngleDeg: 24,
      mainFootplateAreaCm2: 90,
      seatMountAreaCm2: 32,
      masterSwitchTriangleBaseCm: 8,
      rainLightCenterOffsetMm: 160,
      extinguisherServiceMonthsAgo: 30,
      frontTowEyeIdMm: 50,
    });

    expect(bad.overallVerdict).toBe('NON-COMPLIANT');
    expect(bad.failCount).toBe(9);
  });

  it('verifies cage solver msuk-ncr-2026 checks yield strength (E355 passes, A36 fails) and bridges cage metrics cleanly', () => {
    const e355Cage = makeFiaCage('msuk-ncr-2026', 'cds-e355');
    const e355Res = calculateCageAssembly(e355Cage, 'mm');
    const matOk = e355Res.ruleChecks.find((r) => r.id === 'msuk-material');
    expect(matOk?.status).toBe('pass');
    expect(e355Res.ruleChecks.find((r) => r.id === 'msuk-main-tube')?.status).toBe('pass');

    const a36Cage = makeFiaCage('msuk-ncr-2026', 'mild-steel-a36');
    const a36Res = calculateCageAssembly(a36Cage, 'mm');
    const matFail = a36Res.ruleChecks.find((r) => r.id === 'msuk-material');
    expect(matFail?.status).toBe('fail');

    const bridged = extractMsukCageMetrics(e355Cage, e355Res, 'mm');
    expect(bridged.primaryTubeOdMm).toBe(45);
    expect(bridged.primaryTubeWallMm).toBe(2.5);
    expect(bridged.tubeMinYieldMPa).toBe(355);
    expect(bridged.isUnalloyedCds).toBe(true);
    expect(bridged.hasMainHoop).toBe(true);
  });

  it('generates a Motorsport UK NCR 2026 Chapter 7 A4 audit PDF cleanly', () => {
    const preset = CAR_PROFILE_PRESETS[0].profile;
    const car: CarProfile = {
      ...preset,
      id: 'car-test-1',
      updatedAt: '2026-01-01T00:00:00Z',
    };
    const input = createDefaultMsukNcrAuditInput(car.engineDisplacementCc, car.name);
    const report = evaluateMsukNcr2026(input);
    const doc = buildMsukNcr2026Pdf(car, input, report);
    const bytes = doc.output('arraybuffer');
    expect(bytes.byteLength).toBeGreaterThan(1500);
  });
});
