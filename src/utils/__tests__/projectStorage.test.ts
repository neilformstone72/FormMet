import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildProjectEnvelopeJson,
  CONSERVATIVE_STORAGE_QUOTA_BYTES,
  deriveProjectNameFromFilename,
  ensureProjectFileExtension,
  getLocalStorageUsageSummary,
  parseUploadedProjectFile,
  PROJECTS_STORAGE_KEY,
  sanitizeFilename,
  saveProjectLibrary,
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
  afterEach(() => {
    vi.unstubAllGlobals();
  });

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

  it('meters UTF-16 byte consumption and reports nearLimit at >=80% quota', () => {
    const hugeChars = Math.ceil((CONSERVATIVE_STORAGE_QUOTA_BYTES * 0.85) / 2);
    const store = new Map<string, string>([
      [PROJECTS_STORAGE_KEY, 'x'.repeat(hugeChars)],
      ['other.key', 'abc'],
    ]);
    const keys = Array.from(store.keys());

    vi.stubGlobal('window', {
      localStorage: {
        get length() {
          return keys.length;
        },
        key: (idx: number) => keys[idx] ?? null,
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
      },
      dispatchEvent: vi.fn(),
    });

    const summary = getLocalStorageUsageSummary();
    expect(summary.quotaBytes).toBe(CONSERVATIVE_STORAGE_QUOTA_BYTES);
    expect(summary.projectLibraryBytes).toBe((PROJECTS_STORAGE_KEY.length + hugeChars) * 2);
    expect(summary.pct).toBeGreaterThanOrEqual(80);
    expect(summary.nearLimit).toBe(true);
  });

  it('returns quotaExceeded and dispatches non-silent warning event when localStorage overflows', () => {
    const dispatched: Array<{ type: string; detail: { level: string; message: string } }> = [];
    const quotaErr = Object.assign(new Error('Quota exceeded'), { name: 'QuotaExceededError', code: 22 });

    vi.stubGlobal('CustomEvent', class MockCustomEvent {
      type: string;
      detail: { level: string; message: string };
      constructor(type: string, init: { detail: { level: string; message: string } }) {
        this.type = type;
        this.detail = init.detail;
      }
    });

    vi.stubGlobal('window', {
      localStorage: {
        length: 0,
        key: () => null,
        getItem: () => null,
        setItem: () => {
          throw quotaErr;
        },
      },
      dispatchEvent: (ev: { type: string; detail: { level: string; message: string } }) => {
        dispatched.push(ev);
        return true;
      },
    });

    const res = saveProjectLibrary([makeMinimalProject()]);
    expect(res.ok).toBe(false);
    expect(res.quotaExceeded).toBe(true);
    expect(res.error).toMatch(/quota exceeded/i);
    expect(dispatched).toHaveLength(1);
    expect(dispatched[0].type).toBe('formmet:storage-warning');
    expect(dispatched[0].detail.level).toBe('error');
  });
});

