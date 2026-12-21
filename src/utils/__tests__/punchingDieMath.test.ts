import { describe, expect, it } from 'vitest';
import {
  buildPunchingDieSheetHtml,
  calculatePunchingDie,
  createDefaultPunchingDieInput,
  PUNCHING_DIE_PRESETS,
} from '../punchingDieMath';

describe('punchingDieMath — Punching, Blanking & Shear-Grind Die Engine', () => {
  it('computes exact flat & paper-punch concave shear tonnage and piercing die clearance for Ø10 mm hole in 1.0 mm CR4', () => {
    const input = createDefaultPunchingDieInput();
    // Default preset: piercing, round Ø10 mm, 1.0 mm body-steel-cr4 (τ=250 MPa, kp=0.50, c=6%/side)
    // Concave crescent grind h = 1.0 mm on 1 t arbor press
    const res = calculatePunchingDie(input, 'mm');

    // Perimeter: P = π × 10 = 31.4159 mm -> 31.42 mm
    expect(res.cutPerimeterMm).toBeCloseTo(31.42, 2);

    // Flat force: F_flat = 10π × 1.0 × 250 = 7853.98 N -> 7854 N = 0.80 t
    expect(res.flatForceN).toBeCloseTo(7854, 0);
    expect(res.flatForceTonnes).toBeCloseTo(0.80, 2);

    // Concave progressive shear (SME): F_shear = F_flat × (kp·t) / (kp·t + h)
    // = 7853.98 × (0.50 / 1.50) = 2617.99 N -> 2618 N = 0.27 t (66.7% reduction)
    expect(res.activeForceN).toBeCloseTo(2618, 0);
    expect(res.activeForceTonnes).toBeCloseTo(0.27, 2);
    expect(res.shearReductionPct).toBeCloseTo(66.7, 1);

    // Piercing clearance: c = 6% × 1.0 = 0.060 mm/side, 2c = 0.120 mm
    // Punch stays nominal Ø10.00 mm; Die bore = Ø10.12 mm
    expect(res.clearancePerSideMm).toBeCloseTo(0.06, 3);
    expect(res.totalDiametralClearanceMm).toBeCloseTo(0.12, 3);
    expect(res.punchDimPrimaryMm).toBeCloseTo(10.0, 2);
    expect(res.dieDimPrimaryMm).toBeCloseTo(10.12, 2);

    // Stripping force: 8% × 7853.98 = 628.3 N -> 628 N (0.06 t)
    expect(res.strippingForceN).toBeCloseTo(628, 0);
    expect(res.strippingForceTonnes).toBeCloseTo(0.06, 2);

    expect(res.flatFitsPress).toBe(true);
    expect(res.activeFitsPress).toBe(true);
    expect(res.pressVerdict).toBe('passes-easily');
    expect(res.punchStrengthOk).toBe(true);
    expect(res.warnings).toHaveLength(0);
  });

  it('detects saved-by-shear verdict when Ø16 mm in 1.5 mm CR1 mild steel exceeds 2 t press flat but passes with rooftop shear', () => {
    const preset = PUNCHING_DIE_PRESETS.find((p) => p.id === 'arbor-16mm-steel-2t')!;
    const res = calculatePunchingDie(
      { ...createDefaultPunchingDieInput(), ...preset.patch },
      'mm'
    );

    // P = 16π = 50.2655 mm; F_flat = 50.2655 × 1.5 × 300 = 22,619.47 N = 2.31 t (> 2.0 t press)
    expect(res.flatForceN).toBeCloseTo(22619, 0);
    expect(res.flatForceTonnes).toBeCloseTo(2.31, 2);
    expect(res.flatFitsPress).toBe(false);

    // Rooftop shear h = 1.5 mm, kp = 0.45 -> kp·t = 0.675 mm
    // F_shear = 22619.47 × (0.675 / 2.175) = 7019.83 N -> 7020 N = 0.72 t (< 2.0 t press)
    expect(res.activeForceN).toBeCloseTo(7020, 0);
    expect(res.activeForceTonnes).toBeCloseTo(0.72, 2);
    expect(res.activeFitsPress).toBe(true);
    expect(res.pressVerdict).toBe('saved-by-shear');
  });

  it('applies clearance to the punch in blanking mode and warns if shear grind is enabled while blanking', () => {
    const base = createDefaultPunchingDieInput();
    // Blanking Ø25 mm disc in 1.5 mm 5052-H32 (c = 6% = 0.090 mm/side, 2c = 0.180 mm)
    const flatBlank = calculatePunchingDie(
      {
        ...base,
        operationType: 'blanking',
        shapeType: 'round',
        materialId: 'alu-5052-h32',
        thicknessMm: 1.5,
        diameterMm: 25,
        faceGrind: 'flat',
        shearHeightMm: 0,
        pressId: 'arbor-3t',
        pressCapacityTonnes: 3.0,
      },
      'mm'
    );

    expect(flatBlank.clearancePerSideMm).toBeCloseTo(0.09, 3);
    expect(flatBlank.totalDiametralClearanceMm).toBeCloseTo(0.18, 3);
    expect(flatBlank.dieDimPrimaryMm).toBeCloseTo(25.0, 2);
    expect(flatBlank.punchDimPrimaryMm).toBeCloseTo(24.82, 2);
    expect(flatBlank.warnings.some((w) => w.includes('BLANKING SHEAR PLACEMENT'))).toBe(false);

    // Adding a shear angle in blanking mode must warn to grind shear onto the DIE, not the punch
    const shearBlank = calculatePunchingDie(
      {
        ...base,
        operationType: 'blanking',
        shapeType: 'round',
        materialId: 'alu-5052-h32',
        thicknessMm: 1.5,
        diameterMm: 25,
        faceGrind: 'concave-crescent',
        shearHeightMm: 1.5,
        pressId: 'arbor-3t',
        pressCapacityTonnes: 3.0,
      },
      'mm'
    );
    expect(shearBlank.warnings.some((w) => w.includes('BLANKING SHEAR PLACEMENT'))).toBe(true);
  });

  it('calculates exact oblong slot perimeter and square/rect perimeter accurately', () => {
    const base = createDefaultPunchingDieInput();

    // Oblong slot W = 6 mm, L = 18 mm -> P = π×6 + 2×(18 - 6) = 18.8496 + 24 = 42.8496 mm -> 42.85 mm
    const slotRes = calculatePunchingDie(
      {
        ...base,
        shapeType: 'oblong-slot',
        slotWidthMm: 6,
        slotLengthMm: 18,
      },
      'mm'
    );
    expect(slotRes.cutPerimeterMm).toBeCloseTo(42.85, 2);

    // Rectangular punch W = 8 mm, L = 14 mm -> P = 2×(8 + 14) = 44.00 mm
    const rectRes = calculatePunchingDie(
      {
        ...base,
        shapeType: 'square-rect',
        slotWidthMm: 8,
        slotLengthMm: 14,
      },
      'mm'
    );
    expect(rectRes.cutPerimeterMm).toBeCloseTo(44.0, 2);
  });

  it('triggers critical engineering safety warnings for single-bevel side thrust, small punch shatter, and Euler buckling', () => {
    const base = createDefaultPunchingDieInput();

    const bevelRes = calculatePunchingDie(
      { ...base, faceGrind: 'single-bevel', shearHeightMm: 1.0 },
      'mm'
    );
    expect(bevelRes.warnings.some((w) => w.includes('UNBALANCED SIDE THRUST'))).toBe(true);

    // Ø2 mm punch in 2.5 mm 304 stainless (minDiaToThickRatio = 2.0 -> min 5.0 mm) + 80 mm slender stick-out
    const slenderShatterRes = calculatePunchingDie(
      {
        ...base,
        materialId: 'stainless-304',
        thicknessMm: 2.5,
        diameterMm: 2.0,
        faceGrind: 'flat',
        shearHeightMm: 0,
        punchStickoutMm: 80,
        pressId: 'hydraulic-12t',
        pressCapacityTonnes: 12.0,
      },
      'mm'
    );
    expect(slenderShatterRes.punchStrengthOk).toBe(false);
    expect(slenderShatterRes.warnings.some((w) => w.includes('SMALL PUNCH SHATTER RISK'))).toBe(
      true
    );
    expect(slenderShatterRes.warnings.some((w) => w.includes('SLENDER PUNCH BUCKLING RISK'))).toBe(
      true
    );
    expect(slenderShatterRes.warnings.some((w) => w.includes('HIGH PUNCH COMPRESSIVE STRESS'))).toBe(
      true
    );
  });

  it('evaluates all 5 built-in presets cleanly and generates valid HTML shop sheets in mm and in', () => {
    const base = createDefaultPunchingDieInput();

    for (const preset of PUNCHING_DIE_PRESETS) {
      const merged = { ...base, ...preset.patch };
      const resMm = calculatePunchingDie(merged, 'mm');
      const resIn = calculatePunchingDie(merged, 'in');

      expect(resMm.cutPerimeterMm).toBeGreaterThan(0);
      expect(resMm.activeForceTonnes).toBeGreaterThan(0);
      expect(resMm.activeFitsPress).toBe(true);
      expect(resMm.equations.length).toBeGreaterThanOrEqual(4);

      const htmlMm = buildPunchingDieSheetHtml(merged, resMm, 'mm');
      const htmlIn = buildPunchingDieSheetHtml(merged, resIn, 'in');
      expect(htmlMm).toContain('FormMetal — Punching, Blanking &amp; Shear-Grind Die Sheet');
      expect(htmlMm).toContain('mm');
      expect(htmlIn).toContain('in');
    }
  });
});
