import type { CarProfile } from './carProfileStorage';
import {
  buildProjectEnvelopeJson,
  type ProjectFileEnvelope,
  type SavedProjectRecord,
} from './projectStorage';

export type FolderSyncBackendMode = 'electron' | 'browser-fsa' | 'bundle-only';
export type FolderSyncPermissionState = 'unlinked' | 'granted' | 'prompt' | 'denied';

export interface FolderSyncCapabilities {
  mode: FolderSyncBackendMode;
  inCrossOriginIframe: boolean;
  supportsLiveFolderSync: boolean;
}

export interface FolderSyncBundle {
  format: 'formmet-folder-sync';
  version: 1;
  exportedAt: string;
  projects: SavedProjectRecord[];
  carProfiles: CarProfile[];
}

export interface FolderSyncCarProfilesFile {
  format: 'formmet-car-profiles';
  version: 1;
  updatedAt: string;
  carProfiles: CarProfile[];
}

export interface FolderSyncManifest {
  format: 'formmet-folder-sync-manifest';
  version: 1;
  updatedAt: string;
  projectCount: number;
  carProfileCount: number;
  projectFiles: string[];
}

export interface FolderSyncMergeSummary {
  totalProjects: number;
  totalCarProfiles: number;
  pulledNewProjects: number;
  pulledUpdatedProjects: number;
  pushedProjects: number;
  pulledNewCarProfiles: number;
  pulledUpdatedCarProfiles: number;
  pushedCarProfiles: number;
  skippedInvalidFiles: number;
  activeProjectUpdatedFromRemote: boolean;
}

export interface FolderSyncMergeResult {
  mergedProjects: SavedProjectRecord[];
  mergedCarProfiles: CarProfile[];
  summary: FolderSyncMergeSummary;
}

export interface FolderSyncWriteEntry {
  relativePath: string;
  content: string;
}

export interface FolderSyncReadPayload {
  carProfilesRaw: string | null;
  projectFiles: Array<{ fileName: string; content: string }>;
}

export interface FolderSyncConnectionInfo {
  mode: FolderSyncBackendMode;
  permission: FolderSyncPermissionState;
  folderName: string | null;
  folderPath?: string | null;
}

export interface ElectronFolderSyncBridge {
  getSyncFolderConfig?: () => Promise<{
    linked: boolean;
    folderPath?: string;
    folderName?: string;
    missing?: boolean;
  }>;
  pickSyncFolder?: () => Promise<{
    canceled: boolean;
    folderPath?: string;
    folderName?: string;
    error?: string;
  }>;
  clearSyncFolder?: () => Promise<{ ok: boolean }>;
  readSyncFolderFiles?: () => Promise<{
    ok: boolean;
    folderName?: string;
    carProfilesRaw?: string | null;
    projectFiles?: Array<{ fileName: string; content: string }>;
    error?: string;
  }>;
  writeSyncFolderFiles?: (payload: {
    files: FolderSyncWriteEntry[];
  }) => Promise<{
    ok: boolean;
    writtenCount?: number;
    updatedAt?: string;
    error?: string;
  }>;
}

interface BrowserDirectoryWritable {
  write: (data: string) => Promise<void>;
  close: () => Promise<void>;
}

interface BrowserFileHandleLike {
  kind: 'file';
  name: string;
  getFile: () => Promise<File>;
  createWritable: () => Promise<BrowserDirectoryWritable>;
}

interface BrowserDirectoryHandleLike {
  kind: 'directory';
  name: string;
  getDirectoryHandle: (
    name: string,
    options?: { create?: boolean }
  ) => Promise<BrowserDirectoryHandleLike>;
  getFileHandle: (
    name: string,
    options?: { create?: boolean }
  ) => Promise<BrowserFileHandleLike>;
  values?: () => AsyncIterable<BrowserFileHandleLike | BrowserDirectoryHandleLike>;
  entries?: () => AsyncIterable<[string, BrowserFileHandleLike | BrowserDirectoryHandleLike]>;
  queryPermission?: (desc: {
    mode: 'read' | 'readwrite';
  }) => Promise<'granted' | 'denied' | 'prompt'>;
  requestPermission?: (desc: {
    mode: 'read' | 'readwrite';
  }) => Promise<'granted' | 'denied' | 'prompt'>;
}

interface WindowWithFolderSync extends Window {
  showDirectoryPicker?: (options?: {
    id?: string;
    mode?: 'read' | 'readwrite';
    startIn?: 'desktop' | 'documents' | 'downloads' | 'music' | 'pictures' | 'videos';
  }) => Promise<BrowserDirectoryHandleLike>;
  formmetDesktop?: ElectronFolderSyncBridge;
}

const AUTO_SYNC_STORAGE_KEY = 'formmet.folderSync.autoSync.v1';
const LAST_SYNCED_AT_STORAGE_KEY = 'formmet.folderSync.lastSyncedAt.v1';
const IDB_NAME = 'formmet-folder-sync';
const IDB_STORE = 'handles';
const IDB_HANDLE_KEY = 'onedrive-root';

let activeBrowserDirHandle: BrowserDirectoryHandleLike | null = null;

export function loadFolderAutoSyncPreference(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(AUTO_SYNC_STORAGE_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

export function saveFolderAutoSyncPreference(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUTO_SYNC_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLastFolderSyncTime(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(LAST_SYNCED_AT_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function saveLastFolderSyncTime(iso: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (iso) {
      window.localStorage.setItem(LAST_SYNCED_AT_STORAGE_KEY, iso);
    } else {
      window.localStorage.removeItem(LAST_SYNCED_AT_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function isInCrossOriginIframe(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.self === window.top) return false;
  try {
    void window.top?.location?.origin;
    return false;
  } catch {
    return true;
  }
}

export function getFolderSyncCapabilities(): FolderSyncCapabilities {
  if (typeof window === 'undefined') {
    return {
      mode: 'bundle-only',
      inCrossOriginIframe: false,
      supportsLiveFolderSync: false,
    };
  }
  const w = window as WindowWithFolderSync;
  if (w.formmetDesktop?.pickSyncFolder && w.formmetDesktop?.readSyncFolderFiles) {
    return {
      mode: 'electron',
      inCrossOriginIframe: false,
      supportsLiveFolderSync: true,
    };
  }
  const crossOriginIframe = isInCrossOriginIframe();
  if (typeof w.showDirectoryPicker === 'function' && !crossOriginIframe) {
    return {
      mode: 'browser-fsa',
      inCrossOriginIframe: false,
      supportsLiveFolderSync: true,
    };
  }
  return {
    mode: 'bundle-only',
    inCrossOriginIframe: crossOriginIframe,
    supportsLiveFolderSync: false,
  };
}

/**
 * Deterministic, path-traversal-proof filename for a project record inside `projects/`.
 * Guarantees strictly `[a-zA-Z0-9_-]` characters + `.formmet.json` suffix.
 */
export function toSafeProjectFilename(projectId: string): string {
  const cleaned = String(projectId ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-_]+|[-_]+$/g, '')
    .slice(0, 80);
  const base = cleaned.length > 0 ? cleaned : 'project';
  return `${base}.formmet.json`;
}

export function parseIsoTimestampMs(iso: unknown): number {
  if (typeof iso !== 'string' || !iso.trim()) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

export function isValidSavedProjectRecord(val: unknown): val is SavedProjectRecord {
  if (!val || typeof val !== 'object') return false;
  const rec = val as Record<string, unknown>;
  return (
    typeof rec.id === 'string' &&
    rec.id.trim().length > 0 &&
    typeof rec.name === 'string' &&
    Boolean(rec.sheetInput && typeof rec.sheetInput === 'object') &&
    Boolean(rec.tubeInput && typeof rec.tubeInput === 'object') &&
    Boolean(rec.jointInput && typeof rec.jointInput === 'object') &&
    Boolean(rec.cageInput && typeof rec.cageInput === 'object')
  );
}

export function isValidCarProfile(val: unknown): val is CarProfile {
  if (!val || typeof val !== 'object') return false;
  const rec = val as Record<string, unknown>;
  return (
    typeof rec.id === 'string' &&
    rec.id.trim().length > 0 &&
    typeof rec.name === 'string' &&
    typeof rec.wheelbaseMm === 'number' &&
    Number.isFinite(rec.wheelbaseMm) &&
    typeof rec.frontTrackMm === 'number' &&
    Number.isFinite(rec.frontTrackMm) &&
    typeof rec.rearTrackMm === 'number' &&
    Number.isFinite(rec.rearTrackMm)
  );
}

/**
 * Parses a single project file from the OneDrive sync folder, preserving its original `id`
 * and `updatedAt` so timestamp-based multi-PC merging never duplicates records.
 */
export function parseSyncProjectFile(rawJson: string): SavedProjectRecord | null {
  try {
    const parsed = JSON.parse(rawJson) as
      | Partial<ProjectFileEnvelope>
      | Partial<SavedProjectRecord>;
    if (!parsed || typeof parsed !== 'object') return null;

    const candidate =
      'format' in parsed &&
      parsed.format === 'formmet-project' &&
      parsed.project &&
      typeof parsed.project === 'object'
        ? parsed.project
        : parsed;

    if (!isValidSavedProjectRecord(candidate)) return null;

    const fallbackIso = new Date(0).toISOString();
    return {
      ...candidate,
      id: candidate.id.trim(),
      name: candidate.name.trim() || candidate.cageInput.projectName || 'Synced Project',
      createdAt:
        typeof candidate.createdAt === 'string' && candidate.createdAt.trim()
          ? candidate.createdAt
          : fallbackIso,
      updatedAt:
        typeof candidate.updatedAt === 'string' && candidate.updatedAt.trim()
          ? candidate.updatedAt
          : fallbackIso,
      unit: candidate.unit === 'in' ? 'in' : 'mm',
      activeTab: candidate.activeTab ?? 'cage',
    };
  } catch {
    return null;
  }
}

export function parseSyncCarProfilesFile(rawJson: string | null): CarProfile[] {
  if (!rawJson) return [];
  try {
    const parsed = JSON.parse(rawJson) as
      | Partial<FolderSyncCarProfilesFile>
      | CarProfile[];
    const list = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray(parsed.carProfiles)
        ? parsed.carProfiles
        : [];
    return list.filter(isValidCarProfile);
  } catch {
    return [];
  }
}

/**
 * Conflict-safe, non-destructive bi-directional library merge.
 * - Matches projects and car profiles by `id`.
 * - Keeps whichever record has the strictly newer `updatedAt` timestamp.
 * - Ties (`remoteMs === localMs`) keep the local record so active edits are never clobbered.
 * - Preserves unique items from both local storage and the OneDrive folder (never silently deletes).
 */
export function mergeSyncLibraries(
  localProjects: SavedProjectRecord[],
  localCarProfiles: CarProfile[],
  remoteProjects: SavedProjectRecord[],
  remoteCarProfiles: CarProfile[],
  options?: {
    activeProjectId?: string;
    skippedInvalidFiles?: number;
  }
): FolderSyncMergeResult {
  const projectMap = new Map<string, SavedProjectRecord>();
  for (const proj of localProjects) {
    if (!isValidSavedProjectRecord(proj)) continue;
    const existing = projectMap.get(proj.id);
    if (!existing || parseIsoTimestampMs(proj.updatedAt) > parseIsoTimestampMs(existing.updatedAt)) {
      projectMap.set(proj.id, proj);
    }
  }

  const remoteProjectIds = new Set<string>();
  let pulledNewProjects = 0;
  let pulledUpdatedProjects = 0;
  let pushedProjects = 0;
  let activeProjectUpdatedFromRemote = false;

  for (const remoteProj of remoteProjects) {
    if (!isValidSavedProjectRecord(remoteProj)) continue;
    remoteProjectIds.add(remoteProj.id);
    const localProj = projectMap.get(remoteProj.id);
    if (!localProj) {
      projectMap.set(remoteProj.id, remoteProj);
      pulledNewProjects += 1;
    } else {
      const localMs = parseIsoTimestampMs(localProj.updatedAt);
      const remoteMs = parseIsoTimestampMs(remoteProj.updatedAt);
      if (remoteMs > localMs) {
        projectMap.set(remoteProj.id, remoteProj);
        pulledUpdatedProjects += 1;
        if (options?.activeProjectId && remoteProj.id === options.activeProjectId) {
          activeProjectUpdatedFromRemote = true;
        }
      } else if (localMs > remoteMs) {
        pushedProjects += 1;
      }
    }
  }

  for (const localId of projectMap.keys()) {
    if (!remoteProjectIds.has(localId)) {
      pushedProjects += 1;
    }
  }

  const carMap = new Map<string, CarProfile>();
  for (const car of localCarProfiles) {
    if (!isValidCarProfile(car)) continue;
    const existing = carMap.get(car.id);
    if (!existing || parseIsoTimestampMs(car.updatedAt) > parseIsoTimestampMs(existing.updatedAt)) {
      carMap.set(car.id, car);
    }
  }

  const remoteCarIds = new Set<string>();
  let pulledNewCarProfiles = 0;
  let pulledUpdatedCarProfiles = 0;
  let pushedCarProfiles = 0;

  for (const remoteCar of remoteCarProfiles) {
    if (!isValidCarProfile(remoteCar)) continue;
    remoteCarIds.add(remoteCar.id);
    const localCar = carMap.get(remoteCar.id);
    if (!localCar) {
      carMap.set(remoteCar.id, remoteCar);
      pulledNewCarProfiles += 1;
    } else {
      const localMs = parseIsoTimestampMs(localCar.updatedAt);
      const remoteMs = parseIsoTimestampMs(remoteCar.updatedAt);
      if (remoteMs > localMs) {
        carMap.set(remoteCar.id, remoteCar);
        pulledUpdatedCarProfiles += 1;
      } else if (localMs > remoteMs) {
        pushedCarProfiles += 1;
      }
    }
  }

  for (const localId of carMap.keys()) {
    if (!remoteCarIds.has(localId)) {
      pushedCarProfiles += 1;
    }
  }

  const sortByUpdatedDesc = <T extends { id: string; updatedAt: string }>(items: T[]): T[] =>
    [...items].sort((a, b) => {
      const diff = parseIsoTimestampMs(b.updatedAt) - parseIsoTimestampMs(a.updatedAt);
      if (diff !== 0) return diff;
      return a.id.localeCompare(b.id);
    });

  const mergedProjects = sortByUpdatedDesc(Array.from(projectMap.values()));
  const mergedCarProfiles = sortByUpdatedDesc(Array.from(carMap.values()));

  return {
    mergedProjects,
    mergedCarProfiles,
    summary: {
      totalProjects: mergedProjects.length,
      totalCarProfiles: mergedCarProfiles.length,
      pulledNewProjects,
      pulledUpdatedProjects,
      pushedProjects,
      pulledNewCarProfiles,
      pulledUpdatedCarProfiles,
      pushedCarProfiles,
      skippedInvalidFiles: options?.skippedInvalidFiles ?? 0,
      activeProjectUpdatedFromRemote,
    },
  };
}

export function buildSyncFolderFiles(
  projects: SavedProjectRecord[],
  carProfiles: CarProfile[],
  timestampIso = new Date().toISOString()
): FolderSyncWriteEntry[] {
  const entries: FolderSyncWriteEntry[] = [];
  const projectFileNames: string[] = [];

  for (const proj of projects) {
    const fileName = toSafeProjectFilename(proj.id);
    projectFileNames.push(fileName);
    entries.push({
      relativePath: `projects/${fileName}`,
      content: buildProjectEnvelopeJson(proj),
    });
  }

  const carFile: FolderSyncCarProfilesFile = {
    format: 'formmet-car-profiles',
    version: 1,
    updatedAt: timestampIso,
    carProfiles,
  };
  entries.push({
    relativePath: 'car-profiles.json',
    content: JSON.stringify(carFile, null, 2),
  });

  const manifest: FolderSyncManifest = {
    format: 'formmet-folder-sync-manifest',
    version: 1,
    updatedAt: timestampIso,
    projectCount: projects.length,
    carProfileCount: carProfiles.length,
    projectFiles: projectFileNames,
  };
  entries.push({
    relativePath: 'formmet-sync-manifest.json',
    content: JSON.stringify(manifest, null, 2),
  });

  return entries;
}

export function buildSyncBundleJson(
  projects: SavedProjectRecord[],
  carProfiles: CarProfile[],
  exportedAt = new Date().toISOString()
): string {
  const bundle: FolderSyncBundle = {
    format: 'formmet-folder-sync',
    version: 1,
    exportedAt,
    projects,
    carProfiles,
  };
  return JSON.stringify(bundle, null, 2);
}

export function parseSyncBundleJson(rawJson: string): {
  projects: SavedProjectRecord[];
  carProfiles: CarProfile[];
  skippedInvalidFiles: number;
} | null {
  try {
    const parsed = JSON.parse(rawJson) as
      | Partial<FolderSyncBundle>
      | Partial<ProjectFileEnvelope>
      | Partial<SavedProjectRecord>;
    if (!parsed || typeof parsed !== 'object') return null;

    if ('format' in parsed && parsed.format === 'formmet-folder-sync') {
      const rawProjects = Array.isArray(parsed.projects) ? parsed.projects : [];
      const rawCars = Array.isArray(parsed.carProfiles) ? parsed.carProfiles : [];
      const validProjects: SavedProjectRecord[] = [];
      let skippedInvalidFiles = 0;
      for (const item of rawProjects) {
        if (isValidSavedProjectRecord(item)) {
          validProjects.push(item);
        } else {
          skippedInvalidFiles += 1;
        }
      }
      const validCars = rawCars.filter(isValidCarProfile);
      return {
        projects: validProjects,
        carProfiles: validCars,
        skippedInvalidFiles,
      };
    }

    // Also accept a single .formmet.json project file dropped into Import & Merge
    const singleProject = parseSyncProjectFile(rawJson);
    if (singleProject) {
      return {
        projects: [singleProject],
        carProfiles: singleProject.carProfile && isValidCarProfile(singleProject.carProfile)
          ? [singleProject.carProfile]
          : [],
        skippedInvalidFiles: 0,
      };
    }

    return null;
  } catch {
    return null;
  }
}

export function downloadSyncBundleFile(
  projects: SavedProjectRecord[],
  carProfiles: CarProfile[]
): string {
  const stamp = new Date().toISOString().slice(0, 10);
  const fileName = `FormMet-OneDrive-Sync-${stamp}.json`;
  const blob = new Blob([buildSyncBundleJson(projects, carProfiles)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return fileName;
}

/** Lightweight signature used to skip redundant Auto-Sync writes when data has not changed */
export function computeSyncLibrarySignature(
  projects: SavedProjectRecord[],
  carProfiles: CarProfile[]
): string {
  const projSig = projects
    .map((p) => `${p.id}:${p.updatedAt}:${p.name}:${p.carProfileId ?? ''}`)
    .sort()
    .join('|');
  const carSig = carProfiles
    .map((c) => `${c.id}:${c.updatedAt}:${c.name}`)
    .sort()
    .join('|');
  return `P[${projSig}]::C[${carSig}]`;
}

// ---------------------------------------------------------------------------
// IndexedDB Persistence for Browser FileSystemDirectoryHandle
// ---------------------------------------------------------------------------

function openHandleDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open handle database'));
  });
}

async function loadStoredDirectoryHandle(): Promise<BrowserDirectoryHandleLike | null> {
  try {
    const db = await openHandleDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_HANDLE_KEY);
      req.onsuccess = () => resolve((req.result as BrowserDirectoryHandleLike | undefined) ?? null);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return null;
  }
}

async function saveStoredDirectoryHandle(handle: BrowserDirectoryHandleLike): Promise<void> {
  try {
    const db = await openHandleDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(handle, IDB_HANDLE_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Non-fatal: in-memory handle still works for the current session
  }
}

async function clearStoredDirectoryHandle(): Promise<void> {
  activeBrowserDirHandle = null;
  try {
    const db = await openHandleDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(IDB_HANDLE_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // Ignore cleanup error
  }
}

// ---------------------------------------------------------------------------
// Unified Connection & Read/Write API (Electron + Browser FSA)
// ---------------------------------------------------------------------------

export async function inspectSavedSyncFolder(): Promise<FolderSyncConnectionInfo> {
  const caps = getFolderSyncCapabilities();
  const w = typeof window !== 'undefined' ? (window as WindowWithFolderSync) : undefined;

  if (caps.mode === 'electron' && w?.formmetDesktop?.getSyncFolderConfig) {
    try {
      const cfg = await w.formmetDesktop.getSyncFolderConfig();
      if (cfg.linked && cfg.folderName) {
        return {
          mode: 'electron',
          permission: 'granted',
          folderName: cfg.folderName,
          folderPath: cfg.folderPath ?? null,
        };
      }
      return { mode: 'electron', permission: 'unlinked', folderName: null, folderPath: null };
    } catch {
      return { mode: 'electron', permission: 'unlinked', folderName: null, folderPath: null };
    }
  }

  if (caps.mode === 'browser-fsa') {
    const handle = activeBrowserDirHandle ?? (await loadStoredDirectoryHandle());
    if (!handle) {
      return { mode: 'browser-fsa', permission: 'unlinked', folderName: null };
    }
    activeBrowserDirHandle = handle;
    try {
      const perm = handle.queryPermission
        ? await handle.queryPermission({ mode: 'readwrite' })
        : 'prompt';
      return {
        mode: 'browser-fsa',
        permission: perm,
        folderName: handle.name,
      };
    } catch {
      return {
        mode: 'browser-fsa',
        permission: 'prompt',
        folderName: handle.name,
      };
    }
  }

  return { mode: 'bundle-only', permission: 'unlinked', folderName: null };
}

export async function pickSyncFolder(): Promise<{
  status: 'linked' | 'cancelled' | 'iframe-blocked' | 'unsupported' | 'error';
  connection?: FolderSyncConnectionInfo;
  error?: string;
}> {
  const caps = getFolderSyncCapabilities();
  const w = typeof window !== 'undefined' ? (window as WindowWithFolderSync) : undefined;

  if (caps.mode === 'electron' && w?.formmetDesktop?.pickSyncFolder) {
    try {
      const res = await w.formmetDesktop.pickSyncFolder();
      if (res.canceled || !res.folderName) {
        return { status: 'cancelled' };
      }
      return {
        status: 'linked',
        connection: {
          mode: 'electron',
          permission: 'granted',
          folderName: res.folderName,
          folderPath: res.folderPath ?? null,
        },
      };
    } catch (err) {
      return {
        status: 'error',
        error: err instanceof Error ? err.message : 'Unable to link OneDrive folder.',
      };
    }
  }

  if (caps.inCrossOriginIframe) {
    return {
      status: 'iframe-blocked',
      error:
        'Live folder linking is blocked inside an embedded preview frame. Open FormMet in a standalone Chrome/Edge tab or the Windows desktop app — or use Export / Import Sync Bundle below.',
    };
  }

  if (w && typeof w.showDirectoryPicker === 'function') {
    try {
      const handle = await w.showDirectoryPicker({
        id: 'formmet-onedrive-sync',
        mode: 'readwrite',
        startIn: 'documents',
      });
      activeBrowserDirHandle = handle;
      await saveStoredDirectoryHandle(handle);
      return {
        status: 'linked',
        connection: {
          mode: 'browser-fsa',
          permission: 'granted',
          folderName: handle.name,
        },
      };
    } catch (err) {
      if (err instanceof DOMException) {
        if (err.name === 'AbortError') return { status: 'cancelled' };
        if (err.name === 'SecurityError' || err.name === 'NotAllowedError') {
          return {
            status: 'iframe-blocked',
            error:
              'Browser security blocked folder access in this frame. Open FormMet in a standalone Chrome/Edge tab or use the Windows desktop app.',
          };
        }
      }
      return {
        status: 'error',
        error: err instanceof Error ? err.message : 'Unable to open folder picker.',
      };
    }
  }

  return {
    status: 'unsupported',
    error:
      'This browser does not support live folder linking. Use Chrome/Edge, the Windows desktop app, or Export / Import Sync Bundle below.',
  };
}

export async function reconnectSavedSyncFolder(): Promise<{
  status: 'granted' | 'denied' | 'unlinked' | 'error';
  connection?: FolderSyncConnectionInfo;
  error?: string;
}> {
  const caps = getFolderSyncCapabilities();
  if (caps.mode === 'electron') {
    const info = await inspectSavedSyncFolder();
    return {
      status: info.permission === 'granted' ? 'granted' : 'unlinked',
      connection: info,
    };
  }
  if (caps.mode !== 'browser-fsa') {
    return { status: 'unlinked' };
  }
  const handle = activeBrowserDirHandle ?? (await loadStoredDirectoryHandle());
  if (!handle) return { status: 'unlinked' };
  activeBrowserDirHandle = handle;
  try {
    const result = handle.requestPermission
      ? await handle.requestPermission({ mode: 'readwrite' })
      : 'granted';
    return {
      status: result === 'granted' ? 'granted' : 'denied',
      connection: {
        mode: 'browser-fsa',
        permission: result,
        folderName: handle.name,
      },
    };
  } catch (err) {
    return {
      status: 'error',
      error: err instanceof Error ? err.message : 'Unable to reconnect folder permission.',
    };
  }
}

export async function unlinkSyncFolder(): Promise<void> {
  const caps = getFolderSyncCapabilities();
  const w = typeof window !== 'undefined' ? (window as WindowWithFolderSync) : undefined;
  if (caps.mode === 'electron' && w?.formmetDesktop?.clearSyncFolder) {
    try {
      await w.formmetDesktop.clearSyncFolder();
    } catch {
      // Ignore clear error
    }
  }
  await clearStoredDirectoryHandle();
  saveLastFolderSyncTime(null);
}

async function readFromBrowserDirectory(
  root: BrowserDirectoryHandleLike
): Promise<FolderSyncReadPayload> {
  let carProfilesRaw: string | null = null;
  try {
    const carHandle = await root.getFileHandle('car-profiles.json', { create: false });
    const carFile = await carHandle.getFile();
    carProfilesRaw = await carFile.text();
  } catch {
    carProfilesRaw = null;
  }

  const projectFiles: Array<{ fileName: string; content: string }> = [];
  try {
    const projectsDir = await root.getDirectoryHandle('projects', { create: false });
    if (projectsDir.values) {
      for await (const entry of projectsDir.values()) {
        if (entry.kind === 'file' && entry.name.toLowerCase().endsWith('.json')) {
          try {
            const file = await entry.getFile();
            projectFiles.push({ fileName: entry.name, content: await file.text() });
          } catch {
            // Skip unreadable file cleanly
          }
        }
      }
    } else if (projectsDir.entries) {
      for await (const [, entry] of projectsDir.entries()) {
        if (entry.kind === 'file' && entry.name.toLowerCase().endsWith('.json')) {
          try {
            const file = await entry.getFile();
            projectFiles.push({ fileName: entry.name, content: await file.text() });
          } catch {
            // Skip unreadable file cleanly
          }
        }
      }
    }
  } catch {
    // First sync before `projects/` subfolder exists
  }

  return { carProfilesRaw, projectFiles };
}

async function writeToBrowserDirectory(
  root: BrowserDirectoryHandleLike,
  files: FolderSyncWriteEntry[]
): Promise<number> {
  const projectsDir = await root.getDirectoryHandle('projects', { create: true });
  let written = 0;
  for (const entry of files) {
    if (entry.relativePath.startsWith('projects/')) {
      const fileName = entry.relativePath.slice('projects/'.length);
      if (!fileName || fileName.includes('/') || fileName.includes('\\') || fileName.includes('..')) {
        continue;
      }
      const fileHandle = await projectsDir.getFileHandle(fileName, { create: true });
      const writable = await fileHandle.createWritable();
      await writable.write(entry.content);
      await writable.close();
      written += 1;
    } else {
      if (
        entry.relativePath.includes('/') ||
        entry.relativePath.includes('\\') ||
        entry.relativePath.includes('..')
      ) {
        continue;
      }
      const fileHandle = await root.getFileHandle(entry.relativePath, { create: true });
      const writable = await fileHandle.createWritable();
      await writable.write(entry.content);
      await writable.close();
      written += 1;
    }
  }
  return written;
}

export async function readAllFromLinkedSyncFolder(): Promise<{
  ok: boolean;
  projects: SavedProjectRecord[];
  carProfiles: CarProfile[];
  skippedInvalidFiles: number;
  error?: string;
}> {
  const caps = getFolderSyncCapabilities();
  const w = typeof window !== 'undefined' ? (window as WindowWithFolderSync) : undefined;

  let payload: FolderSyncReadPayload | null = null;

  if (caps.mode === 'electron' && w?.formmetDesktop?.readSyncFolderFiles) {
    const res = await w.formmetDesktop.readSyncFolderFiles();
    if (!res.ok) {
      return {
        ok: false,
        projects: [],
        carProfiles: [],
        skippedInvalidFiles: 0,
        error: res.error || 'Unable to read linked OneDrive folder.',
      };
    }
    payload = {
      carProfilesRaw: res.carProfilesRaw ?? null,
      projectFiles: res.projectFiles ?? [],
    };
  } else if (caps.mode === 'browser-fsa') {
    const handle = activeBrowserDirHandle ?? (await loadStoredDirectoryHandle());
    if (!handle) {
      return {
        ok: false,
        projects: [],
        carProfiles: [],
        skippedInvalidFiles: 0,
        error: 'No OneDrive folder is linked yet.',
      };
    }
    activeBrowserDirHandle = handle;
    if (handle.queryPermission) {
      const perm = await handle.queryPermission({ mode: 'readwrite' });
      if (perm !== 'granted') {
        return {
          ok: false,
          projects: [],
          carProfiles: [],
          skippedInvalidFiles: 0,
          error: 'Folder permission expired — click Reconnect Folder to resume syncing.',
        };
      }
    }
    try {
      payload = await readFromBrowserDirectory(handle);
    } catch (err) {
      return {
        ok: false,
        projects: [],
        carProfiles: [],
        skippedInvalidFiles: 0,
        error: err instanceof Error ? err.message : 'Unable to read files from linked folder.',
      };
    }
  } else {
    return {
      ok: false,
      projects: [],
      carProfiles: [],
      skippedInvalidFiles: 0,
      error: 'Live folder sync is not active in this environment.',
    };
  }

  const projects: SavedProjectRecord[] = [];
  let skippedInvalidFiles = 0;
  for (const file of payload.projectFiles) {
    const parsed = parseSyncProjectFile(file.content);
    if (parsed) {
      projects.push(parsed);
    } else {
      skippedInvalidFiles += 1;
    }
  }
  const carProfiles = parseSyncCarProfilesFile(payload.carProfilesRaw);

  return {
    ok: true,
    projects,
    carProfiles,
    skippedInvalidFiles,
  };
}

export async function writeAllToLinkedSyncFolder(
  projects: SavedProjectRecord[],
  carProfiles: CarProfile[]
): Promise<{ ok: boolean; writtenCount: number; updatedAt: string; error?: string }> {
  const updatedAt = new Date().toISOString();
  const files = buildSyncFolderFiles(projects, carProfiles, updatedAt);
  const caps = getFolderSyncCapabilities();
  const w = typeof window !== 'undefined' ? (window as WindowWithFolderSync) : undefined;

  if (caps.mode === 'electron' && w?.formmetDesktop?.writeSyncFolderFiles) {
    const res = await w.formmetDesktop.writeSyncFolderFiles({ files });
    if (!res.ok) {
      return {
        ok: false,
        writtenCount: 0,
        updatedAt,
        error: res.error || 'Unable to write files to linked OneDrive folder.',
      };
    }
    saveLastFolderSyncTime(res.updatedAt || updatedAt);
    return {
      ok: true,
      writtenCount: res.writtenCount ?? files.length,
      updatedAt: res.updatedAt || updatedAt,
    };
  }

  if (caps.mode === 'browser-fsa') {
    const handle = activeBrowserDirHandle ?? (await loadStoredDirectoryHandle());
    if (!handle) {
      return {
        ok: false,
        writtenCount: 0,
        updatedAt,
        error: 'No OneDrive folder is linked yet.',
      };
    }
    activeBrowserDirHandle = handle;
    if (handle.queryPermission) {
      const perm = await handle.queryPermission({ mode: 'readwrite' });
      if (perm !== 'granted') {
        return {
          ok: false,
          writtenCount: 0,
          updatedAt,
          error: 'Folder permission expired — click Reconnect Folder to resume syncing.',
        };
      }
    }
    try {
      const writtenCount = await writeToBrowserDirectory(handle, files);
      saveLastFolderSyncTime(updatedAt);
      return { ok: true, writtenCount, updatedAt };
    } catch (err) {
      return {
        ok: false,
        writtenCount: 0,
        updatedAt,
        error: err instanceof Error ? err.message : 'Unable to write files to linked folder.',
      };
    }
  }

  return {
    ok: false,
    writtenCount: 0,
    updatedAt,
    error: 'Live folder sync is not active in this environment.',
  };
}
