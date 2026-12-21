import { describe, expect, it } from 'vitest';
import {
  buildFestive1To1TemplateHtml,
  buildFoldedStarDxf,
  buildPunchedBaubleDxf,
  buildSlottedTreeDxf,
  calculateFoldedStar,
  calculatePunchedBauble,
  calculateSlottedTree,
  createDefaultFoldedStarInput,
  createDefaultPunchedBaubleInput,
  createDefaultSlottedTreeInput,
  FOLDED_STAR_PRESETS,
  PUNCHED_BAUBLE_PRESETS,
  SLOTTED_TREE_PRESETS,
} from '../festiveMetalcraftMath';

describe('festiveMetalcraftMath — 3D Folded Stars, Slotted Trees & Punched Baubles', () => {
  it('computes exact 3D facet edges, dihedral angles, and auto-splits hyperbolic spiky 5-point star (2Nα > 360°)', () => {
    const input = createDefaultFoldedStarInput();
    // Default: 5-pt copper star, OD=180 (R=90), valleyRatio=0.382 (r=34.38), H=26 mm
    const res = calculateFoldedStar(input, 'mm');

    // Exact 3D edge lengths:
    // L_ridge = sqrt(90^2 + 26^2) = sqrt(8776) = 93.6803 -> 93.68 mm
    expect(res.ridgeLengthMm).toBeCloseTo(93.68, 2);
    // L_valley = sqrt(34.38^2 + 26^2) = sqrt(1857.9844) = 43.1043 -> 43.10 mm
    expect(res.valleyLengthMm).toBeCloseTo(43.10, 2);
    // L_edge = sqrt(90^2 + 34.38^2 - 2*90*34.38*cos(36°)) = 65.3870 -> 65.39 mm
    expect(res.perimeterEdgeMm).toBeCloseTo(65.39, 2);

    // Exact facet apex angle α = arccos((26^2 + 90*34.38*cos36°) / (93.6803*43.1043)) = 38.06°
    // Total flat span = 10 * 38.063° = 380.63° (> 360° -> hyperbolic 2-piece split: 3 + 2 points)
    expect(res.facetApexAngleDeg).toBeCloseTo(38.06, 1);
    expect(res.totalFlatSpanDeg).toBeCloseTo(380.63, 1);
    expect(res.blankLayout).toBe('two-piece-split');
    expect(res.angularExcessDeg).toBeCloseTo(20.63, 1);
    expect(res.flatPieces).toHaveLength(2);
    expect(res.flatPieces[0].pointCount + res.flatPieces[1].pointCount).toBe(5);

    // Ridge and valley dihedral angles must be strictly between 0° and 180° and complementary to included angles
    expect(res.ridgeBendDeflectionDeg + res.ridgeIncludedAngleDeg).toBeCloseTo(180, 1);
    expect(res.valleyBendDeflectionDeg + res.valleyIncludedAngleDeg).toBeCloseTo(180, 1);
    expect(res.ridgeBendDeflectionDeg).toBeGreaterThan(30);
    expect(res.valleyBendDeflectionDeg).toBeGreaterThan(30);
  });

  it('produces a single-piece flat blank with exact positive dart gap when 2Nα < 360° (wide-valley 5-point star)', () => {
    const base = createDefaultFoldedStarInput();
    // R=90, r/R=0.58 (r=52.2), H=35 mm -> cos α = (1225 + 90*52.2*cos36°) / (96.566*62.848) = 0.82811
    // α = 34.095°, 10α = 340.95°, dart gap = 19.05°
    const res = calculateFoldedStar(
      { ...base, valleyRatio: 0.58, apexDepthMm: 35 },
      'mm'
    );

    expect(res.blankLayout).toBe('single-piece');
    expect(res.facetApexAngleDeg).toBeCloseTo(34.10, 1);
    expect(res.totalFlatSpanDeg).toBeCloseTo(340.95, 1);
    expect(res.dartGapAngleDeg).toBeCloseTo(19.05, 1);
    expect(res.angularExcessDeg).toBe(0);
    expect(res.flatPieces).toHaveLength(1);
  });

  it('computes exact kerf-compensated interlocking slot widths and flush engagement depths for slotted trees', () => {
    const base = createDefaultSlottedTreeInput();
    // Default: 200 mm layered tree, 1.5 mm steel, hand-slide (+0.15 mm), laser kerf 0.15 mm, controller-g41
    const g41 = calculateSlottedTree(base, 'mm');
    expect(g41.finishedSlotWidthMm).toBeCloseTo(1.65, 2);
    expect(g41.cadDrawnSlotWidthMm).toBeCloseTo(1.65, 2);
    // Engagement = 200 mm -> mid = 100 mm + 0.10 mm overcut = 100.10 mm each plate
    expect(g41.plateASlotLengthMm).toBeCloseTo(100.1, 2);
    expect(g41.plateBSlotLengthMm).toBeCloseTo(100.1, 2);

    // Baked centerline mode: W_CAD = W_slot - kerf = 1.65 - 0.15 = 1.50 mm
    const baked = calculateSlottedTree(
      { ...base, kerfCompMode: 'baked-centerline', kerfMm: 0.15 },
      'mm'
    );
    expect(baked.cadDrawnSlotWidthMm).toBeCloseTo(1.50, 2);

    // Plasma kerf wider than finished slot in baked mode must warn
    const plasmaWarn = calculateSlottedTree(
      {
        ...base,
        thicknessMm: 0.8,
        fitClass: 'press-snug',
        cutProcess: 'plasma-fine',
        kerfMm: 1.2,
        kerfCompMode: 'baked-centerline',
      },
      'mm'
    );
    expect(plasmaWarn.warnings.some((w) => w.includes('KERF EXCEEDS SLOT WIDTH'))).toBe(true);
  });

  it('computes exact arbor-press flat & concave shear force, die bore, and pairwise ligament web check for pierced baubles', () => {
    const base = createDefaultPunchedBaubleInput();
    // Default: Ø80 mm copper C101 (τ=160 MPa, c=5%/side, kp=0.55), t=0.7 mm, center Ø8 mm, inner Ø5 mm, flank Ø3.5 mm, hanger Ø4 mm
    const res = calculatePunchedBauble(base, 'mm');

    // Snowflake-6: 1 hanger + 1 center + 6 inner + 6 outer + 12 flanks = 26 holes
    expect(res.totalHoleCount).toBe(26);
    expect(res.webCheckOk).toBe(true);
    expect(res.warnings).toHaveLength(0);

    // Largest punch is Ø8.0 mm:
    // F_flat = π × 8.0 × 0.7 × 160 = 2814.87 N -> 2815 N = 0.29 t
    // F_shear (1.0t concave) = 2814.87 × (0.55 / 1.55) = 998.82 N -> 999 N = 0.10 t
    // Die bore = 8.0 + 2 × (0.05 × 0.7) = 8.070 mm
    const centerTool = res.punchTools.find((t) => t.diameterMm === 8.0)!;
    expect(centerTool).toBeDefined();
    expect(centerTool.flatForceN).toBeCloseTo(2815, 0);
    expect(centerTool.flatForceTonnes).toBeCloseTo(0.29, 2);
    expect(centerTool.concaveShearForceN).toBeCloseTo(999, 0);
    expect(centerTool.concaveShearForceTonnes).toBeCloseTo(0.10, 2);
    expect(centerTool.dieBoreMm).toBeCloseTo(8.07, 3);
    expect(centerTool.fitsPressFlat).toBe(true);
    expect(centerTool.fitsPressShear).toBe(true);

    // Oversized center hole on small Ø45 mm disc must trigger overlapping/thin web warning
    const cramped = calculatePunchedBauble(
      { ...base, discDiameterMm: 45, centerHoleDiaMm: 14, innerHoleDiaMm: 8 },
      'mm'
    );
    expect(cramped.webCheckOk).toBe(false);
    expect(cramped.warnings.length).toBeGreaterThan(0);
  });

  it('evaluates all presets across all 3 modes and generates valid CAM DXF and 1:1 HTML templates', () => {
    const sBase = createDefaultFoldedStarInput();
    const tBase = createDefaultSlottedTreeInput();
    const bBase = createDefaultPunchedBaubleInput();

    for (const p of FOLDED_STAR_PRESETS) {
      const inp = { ...sBase, ...p.patch };
      const res = calculateFoldedStar(inp, 'mm');
      const dxf = buildFoldedStarDxf(inp, res);
      expect(dxf).toContain('CUT_OUTER');
      expect(dxf).toContain('BEND_UP');
      expect(dxf).toContain('EOF');
    }

    for (const p of SLOTTED_TREE_PRESETS) {
      const inp = { ...tBase, ...p.patch };
      const res = calculateSlottedTree(inp, 'mm');
      const dxf = buildSlottedTreeDxf(inp, res);
      expect(dxf).toContain('CUT_OUTER');
      expect(dxf).toContain('PLATE A');
      expect(dxf).toContain('EOF');
    }

    for (const p of PUNCHED_BAUBLE_PRESETS) {
      const inp = { ...bBase, ...p.patch };
      const res = calculatePunchedBauble(inp, 'mm');
      const dxf = buildPunchedBaubleDxf(inp, res);
      expect(dxf).toContain('CUT_OUTER');
      expect(dxf).toContain('CUT_INNER');
      expect(dxf).toContain('EOF');
    }

    const sRes = calculateFoldedStar(sBase, 'mm');
    const tRes = calculateSlottedTree(tBase, 'mm');
    const bRes = calculatePunchedBauble(bBase, 'mm');
    for (const mode of ['folded-star', 'slotted-tree', 'punched-bauble'] as const) {
      const html = buildFestive1To1TemplateHtml(mode, sBase, sRes, tBase, tRes, bBase, bRes);
      expect(html).toContain('50.0 mm SCALE CHECK');
      expect(html).toContain('<svg');
    }
  });
});
