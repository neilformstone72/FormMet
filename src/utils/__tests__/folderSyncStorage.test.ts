import { describe, expect, it } from 'vitest';
import {
  buildSyncBundleJson,
  buildSyncFolderFiles,
  computeSyncLibrarySignature,
  mergeSyncLibraries,
  parseSyncBundleJson,
  parseSyncCarProfilesFile,
  parseSyncProjectFile,
  toSafeProjectFilename,
} from '../folderSyncStorage';
import { createDefaultCarProfile, type CarProfile } from '../carProfileStorage';
import type { SavedProjectRecord } from '../projectStorage';
import { buildProjectEnvelopeJson } from '../projectStorage';

function makeMockProject(overrides: Partial<SavedProjectRecord> & { id: string; name: string }): SavedProjectRecord {
  const base: SavedProjectRecord = {
    createdAt: '2026-01-01T10:00:00.000Z',
    updatedAt: '2026-01-01T10:00:00.000Z',
    activeTab: 'cage',
    unit: 'mm',
    sheetInput: {} as SavedProjectRecord['sheetInput'],
    tubeInput: {} as SavedProjectRecord['tubeInput'],
    jointInput: {} as SavedProjectRecord['jointInput'],
    cageInput: {
      projectName: overrides.name,
      templateId: 'escort-gr4',
      members: [],
    } as unknown as SavedProjectRecord['cageInput'],
    ...overrides,
  };
  return base;
}

function makeMockCar(overrides: Partial<CarProfile> & { id: string; name: string }): CarProfile {
  return {
    ...createDefaultCarProfile(),
    updatedAt: '2026-01-01T10:00:00.000Z',
    ...overrides,
  };
}

describe('Local OneDrive Folder Sync Engine', () => {
  it('sanitizes project IDs into path-traversal-proof filenames', () => {
    expect(toSafeProjectFilename('proj_abc_123')).toBe('proj_abc_123.formmet.json');
    expect(toSafeProjectFilename('../../etc/passwd')).toBe('etc-passwd.formmet.json');
    expect(toSafeProjectFilename('C:\\Users\\Me\\Escort:Mk2?')).toBe(
      'C-Users-Me-Escort-Mk2.formmet.json'
    );
    expect(toSafeProjectFilename('   ...   ')).toBe('project.formmet.json');
    const safe = toSafeProjectFilename('../foo/bar\\baz');
    expect(safe.includes('..')).toBe(false);
    expect(safe.includes('/')).toBe(false);
    expect(safe.includes('\\')).toBe(false);
    expect(safe.endsWith('.formmet.json')).toBe(true);
  });

  it('merges projects and car profiles deterministically by updatedAt without losing unique records', () => {
    const localProjects = [
      makeMockProject({
        id: 'proj_shared_remote_newer',
        name: 'Escort Mk2 (Old Local)',
        updatedAt: '2026-06-01T08:00:00.000Z',
      }),
      makeMockProject({
        id: 'proj_shared_local_newer',
        name: 'Escort Mk1 (Newer Local)',
        updatedAt: '2026-06-02T14:00:00.000Z',
      }),
      makeMockProject({
        id: 'proj_shared_tie',
        name: 'RS200 (Local Tie)',
        updatedAt: '2026-06-01T12:00:00.000Z',
      }),
      makeMockProject({
        id: 'proj_local_only',
        name: 'Workshop Bench Jig',
        updatedAt: '2026-06-01T09:00:00.000Z',
      }),
    ];

    const remoteProjects = [
      makeMockProject({
        id: 'proj_shared_remote_newer',
        name: 'Escort Mk2 (Newer Garage PC)',
        updatedAt: '2026-06-02T18:30:00.000Z',
      }),
      makeMockProject({
        id: 'proj_shared_local_newer',
        name: 'Escort Mk1 (Older Office PC)',
        updatedAt: '2026-06-01T10:00:00.000Z',
      }),
      makeMockProject({
        id: 'proj_shared_tie',
        name: 'RS200 (Remote Tie)',
        updatedAt: '2026-06-01T12:00:00.000Z',
      }),
      makeMockProject({
        id: 'proj_remote_only',
        name: 'Gr.4 Billet Hub Spec',
        updatedAt: '2026-06-02T16:00:00.000Z',
      }),
    ];

    const localCars = [
      makeMockCar({
        id: 'car_1',
        name: 'My Escort Mk2 (Old Local)',
        updatedAt: '2026-06-01T08:00:00.000Z',
      }),
      makeMockCar({
        id: 'car_local_only',
        name: 'Track Mk1',
        updatedAt: '2026-06-01T09:00:00.000Z',
      }),
    ];

    const remoteCars = [
      makeMockCar({
        id: 'car_1',
        name: 'My Escort Mk2 (Updated On Laptop)',
        updatedAt: '2026-06-02T20:00:00.000Z',
      }),
      makeMockCar({
        id: 'car_remote_only',
        name: 'RS200 Evo',
        updatedAt: '2026-06-02T11:00:00.000Z',
      }),
    ];

    const result = mergeSyncLibraries(localProjects, localCars, remoteProjects, remoteCars, {
      activeProjectId: 'proj_shared_remote_newer',
    });

    // All 5 unique projects preserved
    expect(result.mergedProjects).toHaveLength(5);
    expect(result.mergedProjects.find((p) => p.id === 'proj_shared_remote_newer')?.name).toBe(
      'Escort Mk2 (Newer Garage PC)'
    );
    expect(result.mergedProjects.find((p) => p.id === 'proj_shared_local_newer')?.name).toBe(
      'Escort Mk1 (Newer Local)'
    );
    // Tie preserves local edit
    expect(result.mergedProjects.find((p) => p.id === 'proj_shared_tie')?.name).toBe(
      'RS200 (Local Tie)'
    );
    expect(result.mergedProjects.find((p) => p.id === 'proj_local_only')).toBeTruthy();
    expect(result.mergedProjects.find((p) => p.id === 'proj_remote_only')).toBeTruthy();

    // All 3 unique car profiles preserved
    expect(result.mergedCarProfiles).toHaveLength(3);
    expect(result.mergedCarProfiles.find((c) => c.id === 'car_1')?.name).toBe(
      'My Escort Mk2 (Updated On Laptop)'
    );

    // Exact summary counts
    expect(result.summary.pulledNewProjects).toBe(1);
    expect(result.summary.pulledUpdatedProjects).toBe(1);
    expect(result.summary.pushedProjects).toBe(2); // local_newer + local_only
    expect(result.summary.pulledNewCarProfiles).toBe(1);
    expect(result.summary.pulledUpdatedCarProfiles).toBe(1);
    expect(result.summary.pushedCarProfiles).toBe(1); // car_local_only
    expect(result.summary.activeProjectUpdatedFromRemote).toBe(true);
  });

  it('preserves original project id and updatedAt when parsing sync folder project files', () => {
    const original = makeMockProject({
      id: 'proj_stable_42',
      name: 'Mk2 Tarmac Shell',
      updatedAt: '2026-05-15T19:45:00.000Z',
    });
    const envelopeJson = buildProjectEnvelopeJson(original);
    const parsed = parseSyncProjectFile(envelopeJson);
    expect(parsed).not.toBeNull();
    expect(parsed?.id).toBe('proj_stable_42');
    expect(parsed?.updatedAt).toBe('2026-05-15T19:45:00.000Z');
    expect(parsed?.name).toBe('Mk2 Tarmac Shell');

    expect(parseSyncProjectFile('{not valid json')).toBeNull();
    expect(parseSyncProjectFile(JSON.stringify({ id: 'x' }))).toBeNull();
  });

  it('builds structured OneDrive folder files (projects/*.formmet.json, car-profiles.json, manifest)', () => {
    const projects = [
      makeMockProject({ id: 'proj_a', name: 'Shell A' }),
      makeMockProject({ id: 'proj_b', name: 'Shell B' }),
    ];
    const cars = [makeMockCar({ id: 'car_a', name: 'Escort Mk2' })];
    const files = buildSyncFolderFiles(projects, cars, '2026-06-10T10:00:00.000Z');

    const paths = files.map((f) => f.relativePath);
    expect(paths).toContain('projects/proj_a.formmet.json');
    expect(paths).toContain('projects/proj_b.formmet.json');
    expect(paths).toContain('car-profiles.json');
    expect(paths).toContain('formmet-sync-manifest.json');

    const carFile = files.find((f) => f.relativePath === 'car-profiles.json')!;
    const parsedCars = parseSyncCarProfilesFile(carFile.content);
    expect(parsedCars).toHaveLength(1);
    expect(parsedCars[0].id).toBe('car_a');

    const manifestFile = files.find((f) => f.relativePath === 'formmet-sync-manifest.json')!;
    const manifest = JSON.parse(manifestFile.content);
    expect(manifest.projectCount).toBe(2);
    expect(manifest.carProfileCount).toBe(1);
    expect(manifest.projectFiles).toEqual(['proj_a.formmet.json', 'proj_b.formmet.json']);
  });

  it('round-trips full Sync Bundle JSON and accepts single .formmet.json files cleanly', () => {
    const projects = [makeMockProject({ id: 'proj_1', name: 'Mk1 Historic' })];
    const cars = [makeMockCar({ id: 'car_1', name: 'Mk1 Twincam' })];
    const bundleJson = buildSyncBundleJson(projects, cars);
    const parsed = parseSyncBundleJson(bundleJson);

    expect(parsed).not.toBeNull();
    expect(parsed?.projects).toHaveLength(1);
    expect(parsed?.projects[0].id).toBe('proj_1');
    expect(parsed?.carProfiles).toHaveLength(1);
    expect(parsed?.carProfiles[0].id).toBe('car_1');

    // Single project envelope fallback
    const singleParsed = parseSyncBundleJson(buildProjectEnvelopeJson(projects[0]));
    expect(singleParsed?.projects).toHaveLength(1);
    expect(singleParsed?.projects[0].id).toBe('proj_1');
  });

  it('computes order-independent library signatures for Auto-Sync deduplication', () => {
    const p1 = makeMockProject({ id: 'p1', name: 'A', updatedAt: '2026-06-01T00:00:00.000Z' });
    const p2 = makeMockProject({ id: 'p2', name: 'B', updatedAt: '2026-06-02T00:00:00.000Z' });
    const c1 = makeMockCar({ id: 'c1', name: 'Car 1', updatedAt: '2026-06-01T00:00:00.000Z' });

    const sigA = computeSyncLibrarySignature([p1, p2], [c1]);
    const sigB = computeSyncLibrarySignature([p2, p1], [c1]);
    expect(sigA).toBe(sigB);

    const p2Edited = { ...p2, updatedAt: '2026-06-03T00:00:00.000Z' };
    expect(computeSyncLibrarySignature([p1, p2Edited], [c1])).not.toBe(sigA);
  });
});
