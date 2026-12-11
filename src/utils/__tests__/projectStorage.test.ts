import { describe, expect, it } from 'vitest';
import {
  buildProjectEnvelopeJson,
  deriveProjectNameFromFilename,
  ensureProjectFileExtension,
  parseUploadedProjectFile,
  sanitizeFilename,
  SavedProjectRecord,
} from '../projectStorage';
import { createDefaultCageInput } from '../cageTemplates';
import { createDefaultToolMakingInput } from '../toolMakingMath';

function makeMinimalProject(): SavedProjectRecord {
  return {
    id: 'proj_test_1',
    name: 'Escort Mk2 Rally Build',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    activeTab: 'tool-making',
    unit: 'mm',
    sheetInput: {
      materialId: 'mild-steel-a36',
      customUtsMPa: 400,
      customYieldMPa: 250,
      customModulusGPa: 200,
      thickness: 2,
      insideRadius: 2.5,
      bendWidth: 100,
      process: 'air',
      kFactorMode: 'auto',
      manualKFactor: 0.42,
      vDieOpening: 16,
      autoVDie: true,
      dimensionRef: 'outside',
      flanges: [
        { id: 'f1', length: 30, bendAngle: 90, direction: 'up' },
        { id: 'f2', length: 50, bendAngle: 90, direction: 'up' },
      ],
    },
    toolMakingInput: createDefaultToolMakingInput('mm'),
    tubeInput: {
      materialId: 'chromoly-4130',
      shape: 'round',
      outerDiameter: 44.45,
      widthPerp: 44.45,
      wallThickness: 2.6,
      centerlineRadius: 135,
      mandrelType: 'plug',
      bends: [{ id: 'b1', straightBefore: 150, bendAngle: 90, rotationDeg: 0 }],
      trailingStraight: 150,
    },
    jointInput: {
      branch: { shape: 'round', height: 44.45, width: 44.45, wallThickness: 2.6, cornerRadius: 5, clockingDeg: 0 },
      main: { shape: 'round', height: 50.8, width: 50.8, wallThickness: 2.6, cornerRadius: 6, clockingDeg: 0 },
      intersectionAngleDeg: 55,
      lateralOffset: 0,
      rootGap: 1,
      cutMode: 'saddle',
      weldBevelDeg: 30,
      rootLand: 1,
      branchLength: 150,
      mainLength: 220,
    },
    cageInput: createDefaultCageInput('mm'),
  };
}

describe('projectStorage file format & filename helpers', () => {
  it('enforces .formmet.json extension and derives clean project titles', () => {
    expect(ensureProjectFileExtension('Escort Mk2')).toBe('Escort Mk2.formmet.json');
    expect(ensureProjectFileExtension('chassis.json')).toBe('chassis.formmet.json');
    expect(ensureProjectFileExtension('my-build.formmet.json')).toBe('my-build.formmet.json');
    expect(sanitizeFilename('Escort Gr.4 / Build #1!')).toBe('Escort-Gr.4-Build-1');
    expect(deriveProjectNameFromFilename('Escort-Gr4-Cage.formmet.json')).toBe('Escort Gr4 Cage');
  });

  it('round-trips a SavedProjectRecord through buildProjectEnvelopeJson and parseUploadedProjectFile', () => {
    const project = makeMinimalProject();
    const json = buildProjectEnvelopeJson(project);
    const parsed = parseUploadedProjectFile(json);

    expect(parsed).not.toBeNull();
    expect(parsed!.name).toBe('Escort Mk2 Rally Build');
    expect(parsed!.unit).toBe('mm');
    expect(parsed!.activeTab).toBe('tool-making');
    expect(parsed!.toolMakingInput?.toolId).toBe('cartridge-c-frame');
    expect(parsed!.id).not.toBe(project.id); // assigns a safe fresh local library id
  });

  it('rejects malformed or incomplete JSON payloads safely', () => {
    expect(parseUploadedProjectFile('not json')).toBeNull();
    expect(parseUploadedProjectFile('{}')).toBeNull();
    expect(parseUploadedProjectFile(JSON.stringify({ format: 'formmet-project', project: {} }))).toBeNull();
  });
});
