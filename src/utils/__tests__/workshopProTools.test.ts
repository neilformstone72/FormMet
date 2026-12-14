import { describe, expect, it } from 'vitest';
import { MATERIAL_DATABASE } from '../../data/materials';
import { calculateWiringLoom, createWiringLoomPreset } from '../wiringLoomMath';
import {
  calculateShopAlignment,
  calculateTurboSizing,
  COATING_ALLOWANCE_DATABASE,
  createDefaultShopAlignmentInput,
  createDefaultTurboSizingInput,
  UK_IVA_COMPLIANCE_RULES,
} from '../workshopProToolsMath';
import { parseUploadedProjectFile, SavedProjectRecord } from '../projectStorage';

describe('workshop pro upgrades (alloys, project snapshot, loom, alignment, turbo & IVA)', () => {
  it('includes core automotive coachbuilding and motorsport alloys in MATERIAL_DATABASE', () => {
    const ids = new Set(MATERIAL_DATABASE.map((m) => m.id));
    expect(ids.has('body-steel-cr4')).toBe(true);
    expect(ids.has('t45-bs4-tube')).toBe(true);
    expect(ids.has('stainless-321')).toBe(true);
    expect(ids.has('alu-3003-h14')).toBe(true);
    expect(ids.has('alu-7075-t6')).toBe(true);
    expect(ids.has('titanium-gr2')).toBe(true);
    expect(ids.has('titanium-gr5')).toBe(true);
  });

  it('preserves embedded carProfile, engineeringRefsSnapshot, and wiringLoomSnapshot in .formmet.json', () => {
    const sampleRecord = {
      id: 'proj_test_1',
      name: 'Escort Mk2 Full Build',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
      activeTab: 'engineering-ref',
      unit: 'mm',
      sheetInput: {},
      tubeInput: {},
      jointInput: {},
      cageInput: {},
      carProfile: { id: 'car_1', name: 'Escort Gr.4' },
      engineeringRefsSnapshot: { activeTool: 'shop-alignment-stringbox' },
      wiringLoomSnapshot: { presetId: 'rally-pdm' },
    } as unknown as SavedProjectRecord;

    const json = JSON.stringify({
      format: 'formmet-project',
      version: 1,
      exportedAt: '2026-01-01T00:00:00Z',
      project: sampleRecord,
    });
    const parsed = parseUploadedProjectFile(json);
    expect(parsed).not.toBeNull();
    expect(parsed!.carProfile?.name).toBe('Escort Gr.4');
    expect(parsed!.engineeringRefsSnapshot?.activeTool).toBe('shop-alignment-stringbox');
    expect(parsed!.wiringLoomSnapshot?.presetId).toBe('rally-pdm');
  });

  it('budgets Whole-Car Wiring Loom alternator load, starter drop, DR-25 sleeve & FIA kill switch', () => {
    const state = createWiringLoomPreset('rally-pdm');
    const res = calculateWiringLoom(state);
    expect(res.continuousAmps).toBeGreaterThan(40);
    expect(res.peakSimultaneousAmps).toBeGreaterThan(res.continuousAmps);
    expect(res.recommendedBatteryCca).toBeGreaterThanOrEqual(400);
    expect(res.trunkBundleDiaMm).toBeGreaterThan(8);
    expect(res.warnings.some((w) => /3 Ω|kill|dump/i.test(w))).toBe(true);
  });

  it('computes accurate rim-edge toe, ±20° sweep caster, string-box offset & camber shims', () => {
    const input = createDefaultShopAlignmentInput();
    const res = calculateShopAlignment(input);
    // 1.0 mm per side on 15" (381 mm) rim -> ~0.15° per side, ~0.30° total toe-in
    expect(res.totalToeMm).toBeCloseTo(2.0, 2);
    expect(res.totalToeDeg).toBeCloseTo(0.301, 2);
    // Caster from -3.4° to +0.4° over ±20° -> 3.8 / (2 * sin(20°)) ≈ 5.56°
    expect(res.casterAngleDeg).toBeCloseTo(5.56, 1);
    // Track diff (1380 - 1350)/2 = 15 mm
    expect(res.hubCenterOffsetDiffMm).toBeCloseTo(15.0, 1);
    expect(res.camberShimThicknessMm).toBeGreaterThan(1.5);
  });

  it('sizes Turbocharger airflow, pressure ratio, oil restrictor & coatings/IVA databases', () => {
    const turboRes = calculateTurboSizing(createDefaultTurboSizingInput());
    expect(turboRes.pressureRatio).toBeGreaterThan(2.0);
    expect(turboRes.estimatedCrankHp).toBeGreaterThan(250);
    expect(turboRes.oilFeedSpec).toMatch(/0\.9 mm|restrictor/i);
    expect(turboRes.wastegateDiaMm).toBeGreaterThanOrEqual(38);

    expect(COATING_ALLOWANCE_DATABASE.length).toBeGreaterThanOrEqual(6);
    expect(UK_IVA_COMPLIANCE_RULES.length).toBeGreaterThanOrEqual(8);
  });
});
