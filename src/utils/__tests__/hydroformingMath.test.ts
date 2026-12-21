import { describe, expect, it } from 'vitest';
import {
  BAR_TO_PSI,
  buildHydroformingBlankDxf,
  buildHydroformingShopSheetHtml,
  calculateCavityDieHydro,
  calculateExhaustConeHydro,
  calculatePillowDomeHydro,
  CAVITY_DIE_PRESETS,
  createDefaultCavityDieHydroInput,
  createDefaultExhaustConeHydroInput,
  createDefaultPillowDomeHydroInput,
  EXHAUST_CONE_HYDRO_PRESETS,
  PILLOW_DOME_PRESETS,
} from '../hydroformingMath';

describe('hydroformingMath — Mode 1: Exhaust Cone & Curved Tube Hydroforming', () => {
  it('computes exact π/2 circumference pull-in, thin-wall pressures, taper conflict, and frustum volume on the default 2-stroke diffuser cone', () => {
    const input = createDefaultExhaustConeHydroInput();
    const res = calculateExhaustConeHydro(input, 'mm');

    // Exact π/2 flat blank widths: W1 = (π/2)*48 = 75.398 mm, W2 = (π/2)*105 = 164.934 mm
    expect(res.smallBlankNetWidthMm).toBeCloseTo(75.4, 1);
    expect(res.largeBlankNetWidthMm).toBeCloseTo(164.9, 1);
    expect(res.smallBlankTotalWidthMm).toBeCloseTo(75.4, 1);
    expect(res.largeBlankTotalWidthMm).toBeCloseTo(164.9, 1);
    expect(res.smallPullInMm).toBeCloseTo(27.4, 1);
    expect(res.largePullInMm).toBeCloseTo(59.9, 1);

    // Centerline arc radius for L=280 mm, sweep=25°: R = 280 / (25*π/180) = 641.71 mm
    expect(res.centerlineRadiusMm).toBeCloseTo(641.7, 1);
    expect(res.flatBlankPts.length).toBe(50);

    // Thin-wall cylindrical pressures (CR4: σy=180, σUTS=310, σf=245, ηw=0.85, t=1.0)
    // P_yield = 10 * 1.0 * 180 / 52.5 = 34.286 bar
    // P_form  = 10 * 1.0 * 245 / 24.0 = 102.083 bar
    // P_burst = 10 * 1.0 * (310 * 0.85) / 52.5 = 50.190 bar
    expect(res.yieldStartBar).toBeCloseTo(34.3, 1);
    expect(res.fullFormBar).toBeCloseTo(102.1, 1);
    expect(res.burstLimitBar).toBeCloseTo(50.2, 1);
    expect(res.fullFormPsi).toBe(Math.round(102.083333 * BAR_TO_PSI));

    // Taper burst conflict: small neck rounding (102.1 bar) > large belly weld burst (50.2 bar)
    expect(res.taperBurstConflict).toBe(true);
    expect(res.verdict).toBe('collar-needed');

    // Exact frustum internal volume: (π*280/12)*(48² + 48*105 + 105²)*1e-3 = 1346.5 mL
    expect(res.internalVolumeMl).toBeCloseTo(1347, 0);
  });

  it('produces an exact 4-corner straight trapezoid blank and ideal verdict on a gentle taper below burst limit', () => {
    const res = calculateExhaustConeHydro({
      smallDiaMm: 85,
      largeDiaMm: 100,
      centerlineLengthMm: 200,
      sweepAngleDeg: 0,
      materialId: 'stainless-304', // σy=215, σUTS=520, σf=367.5, ηw=0.85
      thicknessMm: 1.0,
      weldFlangeMm: 4,
      pumpId: 'custom-pump',
      pumpMaxBar: 88,
    });

    // P_form = 10 * 367.5 / 42.5 = 86.47 bar < P_burst = 10 * (520*0.85) / 50 = 88.40 bar
    expect(res.centerlineRadiusMm).toBeNull();
    expect(res.flatBlankPts.length).toBe(4);
    expect(res.smallBlankTotalWidthMm).toBeCloseTo((Math.PI / 2) * 85 + 8, 1);
    expect(res.fullFormBar).toBeCloseTo(86.5, 1);
    expect(res.burstLimitBar).toBeCloseTo(88.4, 1);
    expect(res.taperBurstConflict).toBe(false);
    expect(res.pumpCanFullyRound).toBe(true);
    expect(res.pumpOverBurstRisk).toBe(false);
    expect(res.verdict).toBe('ideal');
  });

  it('flags underpowered pump when pump rating is below small-neck full forming pressure', () => {
    const res = calculateExhaustConeHydro({
      smallDiaMm: 85,
      largeDiaMm: 100,
      centerlineLengthMm: 200,
      sweepAngleDeg: 0,
      materialId: 'stainless-304',
      thicknessMm: 1.0,
      weldFlangeMm: 0,
      pumpId: 'custom-pump',
      pumpMaxBar: 60,
    });

    expect(res.taperBurstConflict).toBe(false);
    expect(res.pumpCanInflate).toBe(true); // yieldStart = 43.0 bar
    expect(res.pumpCanFullyRound).toBe(false); // needs 86.5 bar
    expect(res.verdict).toBe('underpowered');
  });
});

describe('hydroformingMath — Mode 2: Pillow Domes, Blisters & Inflated Stars (Hill Bulge)', () => {
  it('computes exact R. Hill (1950) apex wall thinning, spherical curvature, membrane pressure, and clamp load', () => {
    const res = calculatePillowDomeHydro({
      shapeType: 'circular-dome',
      backingType: 'free-two-sheet',
      spanWidthMm: 220,
      spanLengthMm: 220,
      crownHeightMm: 35,
      materialId: 'mild-steel-cr4', // σy=180, σUTS=310, σf=245, ηw=0.85
      thicknessMm: 1.0,
      pumpId: 'pressure-washer-160',
      pumpMaxBar: 160,
    });

    // a = 110 mm, h = 35 mm -> (h/a)² = 0.1012397
    // Rs = (110² + 35²) / 70 = 190.357 mm
    // t_apex = 1.0 / (1.1012397)² = 0.8246 mm -> thinning 17.5%, stretch 10.1%
    // P_form = 10 * 0.824587 * 245 * (2 / 190.35714) = 21.23 bar
    expect(res.effectiveSpanRadiusMm).toBe(110);
    expect(res.totalInflatedThicknessMm).toBe(70);
    expect(res.sphericalRadiusMm).toBeCloseTo(190.4, 1);
    expect(res.apexThicknessMm).toBeCloseTo(0.82, 2);
    expect(res.wallThinningPct).toBeCloseTo(17.5, 1);
    expect(res.apexStretchStrainPct).toBeCloseTo(10.1, 1);
    expect(res.strainStatus).toBe('safe');
    expect(res.formPressureBar).toBeCloseTo(21.2, 1);
    expect(res.burstPressureBar).toBeCloseTo(22.8, 1);
    expect(res.pumpFits).toBe(true);
    expect(res.backingClampForceTonnes).toBeCloseTo(8.2, 1);
  });

  it('flags apex fracture risk on low-ductility 5052-H32 when crown exceeds elongation limit', () => {
    const res = calculatePillowDomeHydro({
      shapeType: 'circular-dome',
      backingType: 'flat-backing-plate',
      spanWidthMm: 200,
      spanLengthMm: 200,
      crownHeightMm: 45, // (45/100)² = 20.25% > 12% elongation of 5052-H32
      materialId: 'alu-5052-h32',
      thicknessMm: 1.2,
      pumpId: 'pressure-washer-160',
      pumpMaxBar: 160,
    });

    expect(res.totalInflatedThicknessMm).toBe(45);
    expect(res.apexStretchStrainPct).toBeCloseTo(20.3, 1);
    expect(res.strainStatus).toBe('fracture-risk');
    expect(res.warnings.some((w) => w.includes('APEX FRACTURE'))).toBe(true);
  });
});

describe('hydroformingMath — Mode 3: Female Die-Cavity Corner Calibration', () => {
  it('computes exact Koç corner calibration pressure, pump-limited min radius, 1.25× clamp force, and M12 10.9 bolt count', () => {
    const input = createDefaultCavityDieHydroInput();
    const res = calculateCavityDieHydro(input, 'mm');

    // 110×180 mm cavity, R8, t=1.0 mm, 3003-O (σf=77.5 MPa), 120 bar pump, 20 t press
    // P_corner = 10 * 1.0 * 77.5 / (8 + 0.5) = 91.176 bar
    // r_min @ 120 bar (12 MPa) = (1.0 * 77.5 / 12) - 0.5 = 5.958 mm -> 6.0 mm
    // F_sep = 9.11765 * 19800 / 9806.65 = 18.409 t -> 1.25× = 23.011 t (> 20 t press!)
    // M12 10.9 bolts @ 45 kN each: ceil(23.011 * 9.80665 / 45) = 6
    expect(res.cornerPressureBar).toBeCloseTo(91.2, 1);
    expect(res.achievableMinRadiusMm).toBeCloseTo(6.0, 1);
    expect(res.pumpMeetsRadius).toBe(true);
    expect(res.cavityAreaCm2).toBe(198);
    expect(res.separatingForceTonnes).toBeCloseTo(18.4, 1);
    expect(res.recommendedClampTonnes).toBeCloseTo(23.0, 1);
    expect(res.clampFitsPress).toBe(false);
    expect(res.recommendedM12BoltCount).toBe(6);
    expect(res.warnings.some((w) => w.includes('DIE CLAMPING EXCEEDS'))).toBe(true);
  });

  it('detects pump-limited corner radius when target radius requires more pressure than available', () => {
    const res = calculateCavityDieHydro({
      cavityWidthMm: 100,
      cavityLengthMm: 100,
      targetCornerRadiusMm: 4,
      materialId: 'mild-steel-cr4', // σf = 245 MPa
      thicknessMm: 1.0,
      pumpId: 'pressure-washer-160',
      pumpMaxBar: 160,
      clampPressTonnes: 50,
    });

    // P_corner = 10 * 1.0 * 245 / 4.5 = 544.4 bar > 160 bar
    // r_min @ 160 bar (16 MPa) = (245 / 16) - 0.5 = 14.81 mm
    expect(res.cornerPressureBar).toBeCloseTo(544.4, 1);
    expect(res.pumpMeetsRadius).toBe(false);
    expect(res.achievableMinRadiusMm).toBeCloseTo(14.8, 1);
  });
});

describe('hydroformingMath — Presets, DXF & Printable Shop Sheet Exports', () => {
  it('evaluates all presets cleanly with finite positive results', () => {
    const baseCone = createDefaultExhaustConeHydroInput();
    for (const p of EXHAUST_CONE_HYDRO_PRESETS) {
      const r = calculateExhaustConeHydro({ ...baseCone, ...p.patch });
      expect(Number.isFinite(r.fullFormBar) && r.fullFormBar > 0).toBe(true);
      expect(r.flatBlankPts.length).toBeGreaterThanOrEqual(4);
    }

    const basePillow = createDefaultPillowDomeHydroInput();
    for (const p of PILLOW_DOME_PRESETS) {
      const r = calculatePillowDomeHydro({ ...basePillow, ...p.patch });
      expect(Number.isFinite(r.formPressureBar) && r.formPressureBar > 0).toBe(true);
      expect(r.apexThicknessMm).toBeGreaterThan(0);
    }

    const baseCavity = createDefaultCavityDieHydroInput();
    for (const p of CAVITY_DIE_PRESETS) {
      const r = calculateCavityDieHydro({ ...baseCavity, ...p.patch });
      expect(Number.isFinite(r.cornerPressureBar) && r.cornerPressureBar > 0).toBe(true);
      expect(r.recommendedM12BoltCount).toBeGreaterThanOrEqual(4);
    }
  });

  it('builds valid DXF flat blanks and HTML shop sheets containing mandatory liquid-only safety notice', () => {
    const coneIn = createDefaultExhaustConeHydroInput();
    const coneRes = calculateExhaustConeHydro(coneIn);
    const pillowIn = createDefaultPillowDomeHydroInput();
    const pillowRes = calculatePillowDomeHydro(pillowIn);
    const cavityIn = createDefaultCavityDieHydroInput();
    const cavityRes = calculateCavityDieHydro(cavityIn);

    const coneDxf = buildHydroformingBlankDxf('exhaust-cone', coneIn, coneRes, pillowIn);
    expect(coneDxf).toContain('POLYLINE');
    expect(coneDxf).toContain('CUT 2X IDENTICAL BLANKS');
    expect(coneDxf).toContain('EOF');

    const starDxf = buildHydroformingBlankDxf('pillow-dome', coneIn, coneRes, {
      ...pillowIn,
      shapeType: 'star-pillow',
    });
    expect(starDxf).toContain('POLYLINE');
    expect(starDxf).toContain('EOF');

    const circleDxf = buildHydroformingBlankDxf('pillow-dome', coneIn, coneRes, {
      ...pillowIn,
      shapeType: 'circular-dome',
    });
    expect(circleDxf).toContain('CIRCLE');

    for (const mode of ['exhaust-cone', 'pillow-dome', 'cavity-die'] as const) {
      const html = buildHydroformingShopSheetHtml(
        mode,
        coneIn,
        coneRes,
        pillowIn,
        pillowRes,
        cavityIn,
        cavityRes,
        'mm'
      );
      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('MANDATORY HYDROFORMING SAFETY');
      expect(html).toContain('NEVER hydroform with compressed air');
    }
  });
});
