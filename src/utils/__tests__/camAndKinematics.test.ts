import { describe, expect, it } from 'vitest';
import { calculateSheetBend } from '../sheetBendMath';
import { calculateBracketDesign, createDefaultBracketInput } from '../bracketDesignMath';
import { buildBracketCadDocument, buildSheetCadDocument, serializeCadDocument } from '../cadExporter';
import { createDefaultSheetNestConfig } from '../workshopBridge';
import { calculateSheetNesting } from '../sheetNestingMath';
import { buildSheetNestDXFString } from '../sheetNestingExporters';
import { calculateToolMaking, createDefaultToolMakingInput } from '../toolMakingMath';
import { buildToolMakingDXFString } from '../toolMakingExporters';
import { calculateConeTransition, CONE_PRESETS } from '../raceRallyExtendedMath';
import { buildConeWrapperDXFString } from '../engineeringRefExporters';
import { calculateChassisGusset, createDefaultWorkshopFabState } from '../workshopFabMath';
import { buildChassisGussetDXFString } from '../workshopFabExporters';
import { CAM_DXF_LAYER_NAMES } from '../dxfLayers';
import {
  DEFAULT_PARAMETRIC_TOLERANCES,
  generateToolMakingCadQueryScript,
  generateToolMakingOpenScadScript,
} from '../parametricCadScriptExporter';
import {
  calculateFrontKinematics,
  createDefaultFrontKinematicsInput,
  FRONT_KINEMATICS_PRESETS,
  solveFrontKinematicsAtTravel,
} from '../frontKinematicsMath';

function assertCleanDxfWithStandardLayers(dxf: string, requiredLayers: string[]) {
  expect(dxf.length).toBeGreaterThan(200);
  expect(dxf).not.toContain('NaN');
  expect(dxf).not.toContain('Infinity');
  for (const layer of requiredLayers) {
    expect(dxf).toContain(layer);
  }
  const legacyLayers = ['OUTER_PROFILE', 'DIE_PROFILE', 'CUT_OUTLINE', 'BEND_UP', 'BLANK_OUTLINE'];
  for (const oldLayer of legacyLayers) {
    expect(dxf).not.toContain(oldLayer);
  }
}

describe('standardized DXF CAM layers & geometry exports', () => {
  it('writes Sheet Bending and Bracket 2D DXF files using 0_GEOMETRY, 1_CENTERLINES, and 3_TEXT layers', () => {
    const sheetIn = {
      materialId: 'mild-steel-a36' as const,
      customUtsMPa: 400,
      customYieldMPa: 250,
      customModulusGPa: 200,
      thickness: 2,
      insideRadius: 2.5,
      bendWidth: 100,
      process: 'air' as const,
      kFactorMode: 'auto' as const,
      manualKFactor: 0.42,
      vDieOpening: 16,
      autoVDie: true,
      dimensionRef: 'outside' as const,
      flanges: [
        { id: 'f1', length: 30, bendAngle: 90, direction: 'up' as const },
        { id: 'f2', length: 50, bendAngle: 90, direction: 'up' as const },
      ],
    };
    const sheetRes = calculateSheetBend(sheetIn, 'mm');
    const sheetDxf = String(serializeCadDocument(buildSheetCadDocument(sheetIn, sheetRes, 'mm', '2d'), 'dxf'));
    assertCleanDxfWithStandardLayers(sheetDxf, [
      CAM_DXF_LAYER_NAMES.GEOMETRY,
      CAM_DXF_LAYER_NAMES.CENTERLINES,
      CAM_DXF_LAYER_NAMES.TEXT,
    ]);

    const bracketIn = createDefaultBracketInput('mm');
    const bracketRes = calculateBracketDesign(bracketIn, 'mm');
    const bracketDxf = String(
      serializeCadDocument(buildBracketCadDocument(bracketIn, bracketRes, 'mm', '2d'), 'dxf')
    );
    assertCleanDxfWithStandardLayers(bracketDxf, [
      CAM_DXF_LAYER_NAMES.GEOMETRY,
      CAM_DXF_LAYER_NAMES.CENTERLINES,
      CAM_DXF_LAYER_NAMES.TEXT,
    ]);
  });

  it('standardizes Sheet Nesting, Tool Making, Cone Wrapper, and Chassis Gusset DXF outputs onto 4 CAM layers', () => {
    const nestCfg = createDefaultSheetNestConfig();
    const nestRes = calculateSheetNesting(nestCfg);
    const nestDxf = buildSheetNestDXFString(nestCfg, nestRes);
    assertCleanDxfWithStandardLayers(nestDxf, [
      CAM_DXF_LAYER_NAMES.GEOMETRY,
      CAM_DXF_LAYER_NAMES.CENTERLINES,
      CAM_DXF_LAYER_NAMES.DIMENSIONS,
      CAM_DXF_LAYER_NAMES.TEXT,
    ]);

    const toolIn = createDefaultToolMakingInput('mm');
    const toolRes = calculateToolMaking(toolIn, 'mm');
    const toolDxf = buildToolMakingDXFString(toolIn, toolRes, 'mm');
    assertCleanDxfWithStandardLayers(toolDxf, [
      CAM_DXF_LAYER_NAMES.GEOMETRY,
      CAM_DXF_LAYER_NAMES.CENTERLINES,
      CAM_DXF_LAYER_NAMES.TEXT,
    ]);

    const conePreset = CONE_PRESETS[0];
    const coneIn = {
      presetId: conePreset.id,
      bigDiaMm: conePreset.bigDiaMm,
      smallDiaMm: conePreset.smallDiaMm,
      heightMm: conePreset.heightMm,
      thicknessMm: conePreset.thicknessMm,
      weldSeamAllowanceMm: 0,
      materialDensityKgM3: 7850,
    };
    const coneRes = calculateConeTransition(coneIn);
    const coneDxf = buildConeWrapperDXFString(coneIn, coneRes, 'mm');
    assertCleanDxfWithStandardLayers(coneDxf, [
      CAM_DXF_LAYER_NAMES.GEOMETRY,
      CAM_DXF_LAYER_NAMES.CENTERLINES,
      CAM_DXF_LAYER_NAMES.TEXT,
    ]);

    const gussetIn = createDefaultWorkshopFabState().gusset;
    const gussetRes = calculateChassisGusset(gussetIn);
    const gussetDxf = buildChassisGussetDXFString(gussetIn, gussetRes, 'mm');
    assertCleanDxfWithStandardLayers(gussetDxf, [
      CAM_DXF_LAYER_NAMES.GEOMETRY,
      CAM_DXF_LAYER_NAMES.CENTERLINES,
      CAM_DXF_LAYER_NAMES.TEXT,
    ]);
  });

  it('generates clean CadQuery and OpenSCAD scripts across C-Frame Cartridge and English Wheel tools', () => {
    for (const toolId of ['cartridge-c-frame', 'english-wheel'] as const) {
      const input = { ...createDefaultToolMakingInput('mm'), toolId };
      const res = calculateToolMaking(input, 'mm');
      const cq = generateToolMakingCadQueryScript(input, res, DEFAULT_PARAMETRIC_TOLERANCES);
      const scad = generateToolMakingOpenScadScript(input, res, DEFAULT_PARAMETRIC_TOLERANCES);

      expect(cq.content).toContain('import cadquery as cq');
      expect(cq.content).not.toContain('NaN');
      expect(cq.content).not.toContain('undefined');

      expect(scad.content).toContain('module ');
      expect(scad.content).not.toContain('NaN');
      expect(scad.content).not.toContain('undefined');
    }
  });
});

describe('frontKinematicsMath SLA & MacPherson analytical solver', () => {
  it('solves negative bump camber gain, finite scrub radius, and valid arc closure for SLA double-wishbone', () => {
    const input = createDefaultFrontKinematicsInput();
    const res = calculateFrontKinematics(input);

    expect(res.points.every((p) => p.valid)).toBe(true);
    expect(res.staticPoint.camberDeg).toBeCloseTo(input.staticCamberDeg, 2);
    expect(res.camberGainAt50mmBumpDeg).toBeLessThan(0); // negative camber gain in jounce
    expect(res.staticKpiDeg).toBeGreaterThan(0);
    expect(Number.isFinite(res.staticScrubRadiusMm)).toBe(true);
    expect(res.staticRollCentreZMm).toBeGreaterThan(0);
    expect(res.frontAntiDivePct).toBeGreaterThan(0);

    const bump = solveFrontKinematicsAtTravel(input, 50);
    const droop = solveFrontKinematicsAtTravel(input, -50);
    expect(bump.camberDeg).toBeLessThan(res.staticPoint.camberDeg);
    expect(droop.camberDeg).toBeGreaterThan(bump.camberDeg);
  });

  it('solves MacPherson strut rally preset & detects underground roll-centre warning on over-lowered preset', () => {
    const rallyPreset = FRONT_KINEMATICS_PRESETS.find((p) => p.id === 'macpherson-escort')!;
    const rallyRes = calculateFrontKinematics(rallyPreset.input);
    expect(rallyRes.points.every((p) => p.valid)).toBe(true);
    expect(rallyRes.staticRollCentreZMm).toBeGreaterThan(0);

    const loweredPreset = FRONT_KINEMATICS_PRESETS.find((p) => p.id === 'macpherson-lowered')!;
    const loweredRes = calculateFrontKinematics(loweredPreset.input);
    expect(loweredRes.staticRollCentreZMm).toBeLessThan(0);
    expect(loweredRes.warnings.some((w) => /underground/i.test(w))).toBe(true);
  });
});
