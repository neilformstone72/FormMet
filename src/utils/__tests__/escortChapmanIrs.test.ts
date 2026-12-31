import { describe, expect, it } from 'vitest';
import {
  buildCageGeometryFromTemplate,
  createDefaultEscortDimensions,
  createDefaultFiaPrimarySpec,
  createDefaultFiaSecondarySpec,
  switchEscortRearSetup,
} from '../cageTemplates';
import { calculateCageAssembly } from '../cageAssemblyMath';
import {
  computeEscortIrsGeometry,
  DEFAULT_ESCORT_IRS_SPEC,
  normalizeEscortIrsSpec,
  RETROPOWER_IRS_VERIFIED_FACTS,
} from '../escortIrsMath';
import { buildShowroomScene } from '../solidShowroomBuilder';
import { buildSuspensionPartsList } from '../suspensionPartsList';
import { CageAssemblyInput } from '../../types/engineering';

function makeEscortIrsInput(overrides: Partial<CageAssemblyInput> = {}): CageAssemblyInput {
  const dims = createDefaultEscortDimensions('mm');
  const primary = createDefaultFiaPrimarySpec('mm');
  const secondary = createDefaultFiaSecondarySpec('mm');
  const built = buildCageGeometryFromTemplate(
    'escort-gr4',
    dims,
    primary,
    secondary,
    'mm',
    139.7,
    114.3,
    undefined,
    '5-link-panhard',
    'chapman-irs'
  );
  return {
    projectName: 'Escort Mk1 Chapman IRS Test',
    ruleStandard: 'fia-appj',
    templateId: 'escort-gr4',
    primarySpec: primary,
    secondarySpec: secondary,
    stockStickLength: 6000,
    sawKerf: 2.4,
    weldGap: 1.0,
    dimensions: dims,
    nodes: built.nodes,
    members: built.members,
    escortRearSpring: 'chapman-irs',
    escortRearLinkage: 'leaf-only',
    escortIrsSpec: { ...DEFAULT_ESCORT_IRS_SPEC },
    escortArchFlare: 'tarmac-1700',
    escortRearTurret: 'round-turrets',
    ...overrides,
  };
}

describe('Retropower-inspired Chapman-strut IRS', () => {
  it('computes exact derived geometry and 13-inch wheel clearance', () => {
    const halfTrackMm = 700;
    const g240 = computeEscortIrsGeometry(
      { ...DEFAULT_ESCORT_IRS_SPEC, rearDiscOdMm: 240 },
      halfTrackMm
    );

    // innerCV = 310 / 2 = 155 mm; outerCV = 700 - 62 = 638 mm => halfshaft = 483.0 mm
    expect(g240.innerCvHalfYMm).toBeCloseTo(155, 6);
    expect(g240.outerCvHalfYMm).toBeCloseTo(638, 6);
    expect(g240.halfshaftLengthMm).toBeCloseTo(483, 6);

    // lowerBallJoint = 700 - 74 = 626 mm; wishbone = 626 - 205 = 421.0 mm
    expect(g240.lowerBallJointHalfYMm).toBeCloseTo(626, 6);
    expect(g240.wishboneLengthMm).toBeCloseTo(421, 6);

    // strutRiseZ = 437 - 35 = 402 mm; inclination = 9 deg
    const expectedShift = 402 * Math.tan((9 * Math.PI) / 180);
    expect(g240.strutTopHalfYMm).toBeCloseTo(620 - expectedShift, 1);
    expect(g240.strutEyeToEyeMm).toBeCloseTo(Math.hypot(402, expectedShift), 1);

    // 240 mm disc => 120 + 24 = 144 mm inner radius (<= 149 mm 13" barrel)
    expect(g240.minWheelInnerRadiusMm).toBeCloseTo(144, 6);
    expect(g240.clears13InchWheel).toBe(true);

    // 260 mm disc => 130 + 24 = 154 mm inner radius (> 149 mm 13" barrel)
    const g260 = computeEscortIrsGeometry(
      { ...DEFAULT_ESCORT_IRS_SPEC, rearDiscOdMm: 260 },
      halfTrackMm
    );
    expect(g260.minWheelInnerRadiusMm).toBeCloseTo(154, 6);
    expect(g260.clears13InchWheel).toBe(false);
  });

  it('clamps user-editable hardpoints to safe bounds', () => {
    const clamped = normalizeEscortIrsSpec({
      inboardPivotHalfWidthMm: 50,
      lowerPivotOffsetZMm: 20,
      strutInclinationDeg: 45,
      rearDiscOdMm: 400,
      diffFlangeWidthMm: 100,
      staticCamberDeg: -15,
    });
    expect(clamped.inboardPivotHalfWidthMm).toBe(140);
    expect(clamped.lowerPivotOffsetZMm).toBe(-30);
    expect(clamped.strutInclinationDeg).toBe(18);
    expect(clamped.rearDiscOdMm).toBe(280);
    expect(clamped.diffFlangeWidthMm).toBe(250);
    expect(clamped.staticCamberDeg).toBe(-4.0);
  });

  it('strips 4-link, leaf, anti-tramp, Panhard and Watts bars when switching to chapman-irs', () => {
    const dims = createDefaultEscortDimensions('mm');
    const built4Link = buildCageGeometryFromTemplate(
      'escort-gr4',
      dims,
      createDefaultFiaPrimarySpec('mm'),
      createDefaultFiaSecondarySpec('mm'),
      'mm',
      139.7,
      114.3,
      undefined,
      '6-link-watts',
      'coilover-4link'
    );
    const swapped = switchEscortRearSetup(
      built4Link.nodes,
      built4Link.members,
      'chapman-irs',
      '6-link-watts',
      'mm',
      dims
    );

    expect(swapped.escortRearSpring).toBe('chapman-irs');
    expect(swapped.escortRearLinkage).toBe('leaf-only');
    const ids = new Set(swapped.members.map((m) => m.id));
    for (const removedId of ['l1', 'l2', 'l3', 'l4', 'pr1', 'wl1', 'wl2', 'tr1', 'tr2']) {
      expect(ids.has(removedId)).toBe(false);
    }
  });

  it('mounts Chapman IRS 3D assembly and omits live Atlas axle in showroom scene', () => {
    const input = makeEscortIrsInput();
    const result = calculateCageAssembly(input, 'mm');
    const scene = buildShowroomScene({
      vehicleModel: 'escort-mk1',
      dims: input.dimensions,
      unit: 'mm',
      templateId: 'escort-gr4',
      cageResult: result,
      cageNodes: input.nodes,
      bodyMode: 'solid',
      livery: 'ford-blue',
      cageFinish: 'amber',
      showHardware: true,
      escortRearSpring: 'chapman-irs',
      escortRearTurret: 'round-turrets',
      escortIrsSpec: input.escortIrsSpec,
      escortArchFlare: 'tarmac-1700',
    });

    const expectedNames = [
      'escort-chapman-irs',
      'escort-irs-subframe',
      'escort-irs-sierra-diff',
      'escort-irs-halfshaft-left',
      'escort-irs-halfshaft-right',
      'escort-irs-wishbone-left',
      'escort-irs-wishbone-right',
      'escort-irs-strut-left',
      'escort-irs-strut-right',
      'escort-irs-disc-left',
      'escort-irs-disc-right',
      'escort-irs-caliper-left',
      'escort-irs-caliper-right',
    ];
    for (const name of expectedNames) {
      expect(scene.root.getObjectByName(name), `missing ${name}`).toBeTruthy();
    }

    expect(scene.root.getObjectByName('escort-rear-axle-tube')).toBeUndefined();
    expect(scene.root.getObjectByName('rear-brake-disc-left')).toBeUndefined();
    expect(scene.root.getObjectByName('rear-brake-disc-right')).toBeUndefined();
    scene.dispose();
  });

  it('emits verified Retropower donor parts and IRS brackets in BOM without live-axle items', () => {
    const input = makeEscortIrsInput();
    const result = calculateCageAssembly(input, 'mm');
    const panelIds = new Set((result.fabricatedPanels ?? []).map((p) => p.id));
    expect(panelIds.has('escort-irs-subframe-mounts')).toBe(true);
    expect(panelIds.has('escort-irs-diff-cradle')).toBe(true);
    expect(panelIds.has('escort-leaf-front-hanger')).toBe(false);
    expect(panelIds.has('escort-panhard-tower')).toBe(false);

    const bom = buildSuspensionPartsList(input, result, 'mm');
    const codes = new Set(bom.items.map((it) => it.partCode));
    const fullText = bom.items.map((it) => `${it.partName} ${it.specification}`).join(' ');

    expect(bom.configSummary).toContain('Chapman-Strut IRS');
    expect(codes.has('IRS-DIF-01')).toBe(true);
    expect(codes.has('IRS-HS-01')).toBe(true);
    expect(codes.has('IRS-UP-01')).toBe(true);
    expect(codes.has('IRS-HUB-01')).toBe(true);
    expect(codes.has('IRS-DM-01')).toBe(true);
    expect(codes.has('IRS-BRK-01')).toBe(true);

    expect(codes.has('AXL-SD-01')).toBe(false);
    expect(codes.has('BRK-RR-01')).toBe(false);
    expect(codes.has('LF-ST-01')).toBe(false);
    expect(codes.has('PAN-RJ-01')).toBe(false);
    expect(codes.has('WAT-RJ-01')).toBe(false);

    expect(fullText).toContain(RETROPOWER_IRS_VERIFIED_FACTS.diffModel);
    expect(fullText).toContain('Freelander');
    expect(fullText).toContain('Mondeo');
    expect(fullText).toContain('Focus RS');
    expect(fullText).toContain('Nitron');
    expect(fullText).toContain('Sierra rear calipers');
  });
});
