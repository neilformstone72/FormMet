import {
  BracketDesignInput,
  CageAssemblyInput,
  DrillSpeedInput,
  JointProfileInput,
  PanelFormingInput,
  PlateRollInput,
  SheetBendInput,
  ShrinkStretchInput,
  SuspensionAnalysisInput,
  ToolMakingInput,
  TubeBendInput,
  UnitSystem,
  WeldingInput,
  FastenerTorqueInput,
  WireSpecInput,
  WorkspaceTab,
} from '../types/engineering';
import { TransmissionWorkspaceInput } from './transmissionMath';
import type { PerformanceSimInput } from './performanceSimMath';
import type { BrakeSystemInput } from './brakeSystemMath';
import type { LatheTurningInput } from './latheTurningMath';
import type { CoachbuildingWorkspaceState } from '../components/CoachbuildingWorkspace';
import type { FestiveMetalcraftWorkspaceState } from '../components/FestiveMetalcraftWorkspace';
import type { HydroformingWorkspaceState } from '../components/HydroformingWorkspace';
import type { ShopGeometryWorkspaceState } from '../components/ShopGeometryWorkspace';
import type { CarProfile } from './carProfileStorage';
import { SHOP_CHECKLIST_STORAGE_KEY } from './shopChecklistStorage';
import { safeStorageGetJson, safeStorageSet, safeStorageSetJson } from './safeStorage';

export const PROJECTS_STORAGE_KEY = 'formmet.projects.v1';
export const ACTIVE_PROJECT_ID_KEY = 'formmet.activeProjectId.v1';
export const ENGINEERING_REFS_STORAGE_KEY = 'formmet.engineeringRefs.v4';
export const WIRING_LOOM_STORAGE_KEY = 'formmet.wiringLoom.v1';
export const CAGE_WORKBOOK_CHECKS_KEY = 'formmet.cageWorkbookChecks.v1';
export const TOOL_PIN_STORAGE_KEY = 'formmet.toolMakingPins.v1';
export const CONSERVATIVE_STORAGE_QUOTA_BYTES = 5 * 1024 * 1024;

export interface LocalStorageUsageSummary {
  usedBytes: number;
  quotaBytes: number;
  pct: number;
  nearLimit: boolean;
  projectLibraryBytes: number;
}

export interface StorageWriteResult {
  ok: boolean;
  error?: string;
  quotaExceeded?: boolean;
  nearLimit?: boolean;
}

export function getLocalStorageUsageSummary(): LocalStorageUsageSummary {
  if (typeof window === 'undefined' || !window.localStorage) {
    return {
      usedBytes: 0,
      quotaBytes: CONSERVATIVE_STORAGE_QUOTA_BYTES,
      pct: 0,
      nearLimit: false,
      projectLibraryBytes: 0,
    };
  }
  try {
    let usedBytes = 0;
    let projectLibraryBytes = 0;
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key) continue;
      const val = window.localStorage.getItem(key) ?? '';
      const entryBytes = (key.length + val.length) * 2;
      usedBytes += entryBytes;
      if (key === PROJECTS_STORAGE_KEY) {
        projectLibraryBytes = entryBytes;
      }
    }
    const pct = Math.min(100, Math.round((usedBytes / CONSERVATIVE_STORAGE_QUOTA_BYTES) * 100));
    return {
      usedBytes,
      quotaBytes: CONSERVATIVE_STORAGE_QUOTA_BYTES,
      pct,
      nearLimit: pct >= 80,
      projectLibraryBytes,
    };
  } catch {
    return {
      usedBytes: 0,
      quotaBytes: CONSERVATIVE_STORAGE_QUOTA_BYTES,
      pct: 0,
      nearLimit: false,
      projectLibraryBytes: 0,
    };
  }
}

function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { name?: string; code?: number };
  return (
    e.name === 'QuotaExceededError' ||
    e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    e.code === 22 ||
    e.code === 1014
  );
}

function notifyStorageStatus(detail: { level: 'warning' | 'error'; message: string }) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('formmet:storage-warning', { detail }));
}

export interface SavedProjectRecord {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  activeTab: WorkspaceTab;
  unit: UnitSystem;
  sheetInput: SheetBendInput;
  rollingInput?: PlateRollInput;
  shrinkStretchInput?: ShrinkStretchInput;
  panelFormingInput?: PanelFormingInput;
  bracketInput?: BracketDesignInput;
  toolMakingInput?: ToolMakingInput;
  torqueInput?: FastenerTorqueInput;
  weldingInput?: WeldingInput;
  drillInput?: DrillSpeedInput;
  latheTurningInput?: LatheTurningInput;
  coachbuildingState?: CoachbuildingWorkspaceState;
  festiveState?: FestiveMetalcraftWorkspaceState;
  hydroformingState?: HydroformingWorkspaceState;
  shopGeometryState?: ShopGeometryWorkspaceState;
  wireInput?: WireSpecInput;
  suspensionInput?: SuspensionAnalysisInput;
  transmissionInput?: TransmissionWorkspaceInput;
  performanceSimInput?: PerformanceSimInput;
  brakeSystemInput?: BrakeSystemInput;
  tubeInput: TubeBendInput;
  jointInput: JointProfileInput;
  cageInput: CageAssemblyInput;
  carProfileId?: string;
  /** Embedded Car Profile so local .formmet.json files transfer cleanly to any PC */
  carProfile?: CarProfile;
  /** Full snapshot of all Engineering References & Custom Workshop calculators */
  engineeringRefsSnapshot?: Record<string, unknown>;
  /** Full snapshot of the Whole-Car Loom & PDM Load Planner */
  wiringLoomSnapshot?: Record<string, unknown>;
  /** Checked Tooling & Cage cut-list shop checklist items */
  shopChecklistsSnapshot?: Record<string, boolean>;
  /** Checked 3D Cage Assembly workbook step items */
  cageWorkbookChecksSnapshot?: Record<string, boolean>;
  /** Pinned tools in Tool Making Workspace */
  toolMakingPinsSnapshot?: string[];
}

export function readEngineeringRefsSnapshot(): Record<string, unknown> | undefined {
  try {
    const raw = window.localStorage.getItem(ENGINEERING_REFS_STORAGE_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : undefined;
  } catch {
    return undefined;
  }
}

export function writeEngineeringRefsSnapshot(snapshot?: Record<string, unknown>): StorageWriteResult {
  if (!snapshot || typeof snapshot !== 'object') return { ok: true };
  try {
    window.localStorage.setItem(ENGINEERING_REFS_STORAGE_KEY, JSON.stringify(snapshot));
    window.dispatchEvent(new CustomEvent('formmet:refs-updated'));
    const usage = getLocalStorageUsageSummary();
    return { ok: true, nearLimit: usage.nearLimit };
  } catch (err) {
    const quotaExceeded = isQuotaError(err);
    const message = quotaExceeded
      ? 'Browser storage is full while saving Engineering References. Export your project as a .formmet.json file so changes are not lost.'
      : 'Unable to save Engineering References to browser storage.';
    notifyStorageStatus({ level: 'error', message });
    return { ok: false, error: message, quotaExceeded };
  }
}

export function readWiringLoomSnapshot(): Record<string, unknown> | undefined {
  try {
    const raw = window.localStorage.getItem(WIRING_LOOM_STORAGE_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : undefined;
  } catch {
    return undefined;
  }
}

export function writeWiringLoomSnapshot(snapshot?: Record<string, unknown>): StorageWriteResult {
  if (!snapshot || typeof snapshot !== 'object') return { ok: true };
  try {
    window.localStorage.setItem(WIRING_LOOM_STORAGE_KEY, JSON.stringify(snapshot));
    window.dispatchEvent(new CustomEvent('formmet:loom-updated'));
    const usage = getLocalStorageUsageSummary();
    return { ok: true, nearLimit: usage.nearLimit };
  } catch (err) {
    const quotaExceeded = isQuotaError(err);
    const message = quotaExceeded
      ? 'Browser storage is full while saving the Wiring Loom snapshot. Export your project to a .formmet.json file.'
      : 'Unable to save Wiring Loom snapshot to browser storage.';
    notifyStorageStatus({ level: 'error', message });
    return { ok: false, error: message, quotaExceeded };
  }
}

export function readShopChecklistsSnapshot(): Record<string, boolean> | undefined {
  const parsed = safeStorageGetJson<Record<string, boolean>>(SHOP_CHECKLIST_STORAGE_KEY);
  return parsed && typeof parsed === 'object' ? parsed : undefined;
}

export function writeShopChecklistsSnapshot(
  snapshot?: Record<string, boolean>
): StorageWriteResult {
  if (!snapshot || typeof snapshot !== 'object') return { ok: true };
  const res = safeStorageSetJson(
    SHOP_CHECKLIST_STORAGE_KEY,
    snapshot,
    'shop checklists'
  );
  if (res.ok && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('formmet:checklists-updated'));
  }
  return res;
}

export function readCageWorkbookChecksSnapshot(): Record<string, boolean> | undefined {
  const parsed = safeStorageGetJson<Record<string, boolean>>(CAGE_WORKBOOK_CHECKS_KEY);
  return parsed && typeof parsed === 'object' ? parsed : undefined;
}

export function writeCageWorkbookChecksSnapshot(
  snapshot?: Record<string, boolean>
): StorageWriteResult {
  if (!snapshot || typeof snapshot !== 'object') return { ok: true };
  const res = safeStorageSetJson(
    CAGE_WORKBOOK_CHECKS_KEY,
    snapshot,
    'cage workbook checklists'
  );
  if (res.ok && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('formmet:cage-checks-updated'));
  }
  return res;
}

export function readToolMakingPinsSnapshot(): string[] | undefined {
  const parsed = safeStorageGetJson<unknown>(TOOL_PIN_STORAGE_KEY);
  return Array.isArray(parsed) ? parsed.map((v) => String(v)) : undefined;
}

export function writeToolMakingPinsSnapshot(snapshot?: string[]): StorageWriteResult {
  if (!Array.isArray(snapshot)) return { ok: true };
  const res = safeStorageSetJson(TOOL_PIN_STORAGE_KEY, snapshot, 'pinned workshop tools');
  if (res.ok && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('formmet:tool-pins-updated'));
  }
  return res;
}

export { safeStorageSet };

export interface ProjectFileEnvelope {
  format: 'formmet-project';
  version: 1;
  exportedAt: string;
  project: SavedProjectRecord;
}

export function generateProjectId(): string {
  return `proj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function loadProjectLibrary(): SavedProjectRecord[] {
  try {
    const raw = window.localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedProjectRecord =>
        Boolean(
          item &&
            typeof item === 'object' &&
            typeof item.id === 'string' &&
            typeof item.name === 'string' &&
            item.cageInput &&
            item.sheetInput &&
            item.tubeInput &&
            item.jointInput
        )
    );
  } catch {
    return [];
  }
}

export function saveProjectLibrary(projects: SavedProjectRecord[]): StorageWriteResult {
  try {
    window.localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
    const usage = getLocalStorageUsageSummary();
    if (usage.nearLimit) {
      notifyStorageStatus({
        level: 'warning',
        message: `Browser project storage is ${usage.pct}% full. Export older builds to .formmet.json files to prevent save loss.`,
      });
    }
    return { ok: true, nearLimit: usage.nearLimit };
  } catch (err) {
    const quotaExceeded = isQuotaError(err);
    const message = quotaExceeded
      ? 'Browser localStorage quota exceeded — multi-project library changes could not be persisted locally. Use "Save As File" (.formmet.json) or delete unused projects.'
      : 'Unable to write project library to browser storage.';
    notifyStorageStatus({ level: 'error', message });
    return { ok: false, error: message, quotaExceeded };
  }
}

export function loadActiveProjectId(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_PROJECT_ID_KEY);
  } catch {
    return null;
  }
}

export function saveActiveProjectId(id: string): void {
  try {
    window.localStorage.setItem(ACTIVE_PROJECT_ID_KEY, id);
  } catch {
    // Ignore storage quota errors for tiny active-id pointer
  }
}

export function sanitizeFilename(name: string): string {
  return (
    name
      .trim()
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'FormMet-Model'
  );
}

export function ensureProjectFileExtension(fileName: string): string {
  const cleaned = fileName.trim().replace(/[\\/:*?"<>|]+/g, '-') || 'FormMet-Model';
  if (cleaned.toLowerCase().endsWith('.formmet.json')) return cleaned;
  if (cleaned.toLowerCase().endsWith('.json')) {
    return `${cleaned.slice(0, -5)}.formmet.json`;
  }
  return `${cleaned}.formmet.json`;
}

export function deriveProjectNameFromFilename(fileName: string): string {
  return (
    fileName
      .trim()
      .replace(/\.formmet\.json$/i, '')
      .replace(/\.json$/i, '')
      .replace(/[-_]+/g, ' ')
      .trim() || 'Saved Project'
  );
}

export function buildProjectEnvelopeJson(project: SavedProjectRecord): string {
  const envelope: ProjectFileEnvelope = {
    format: 'formmet-project',
    version: 1,
    exportedAt: new Date().toISOString(),
    project,
  };
  return JSON.stringify(envelope, null, 2);
}

export function downloadProjectFile(
  project: SavedProjectRecord,
  customFileName?: string
): string {
  const finalName = customFileName
    ? ensureProjectFileExtension(customFileName)
    : `${sanitizeFilename(project.name)}.formmet.json`;
  const blob = new Blob([buildProjectEnvelopeJson(project)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = finalName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return finalName;
}

interface BrowserWritableStream {
  write: (data: string) => Promise<void>;
  close: () => Promise<void>;
}

interface BrowserFileSystemFileHandle {
  name: string;
  createWritable: () => Promise<BrowserWritableStream>;
  getFile: () => Promise<File>;
  queryPermission?: (desc: { mode: 'read' | 'readwrite' }) => Promise<'granted' | 'denied' | 'prompt'>;
  requestPermission?: (desc: { mode: 'read' | 'readwrite' }) => Promise<'granted' | 'denied' | 'prompt'>;
}

interface DesktopBridge {
  isDesktop?: boolean;
  saveProjectFile?: (payload: {
    defaultFileName: string;
    content: string;
  }) => Promise<{ canceled: boolean; filePath?: string; fileName?: string }>;
  writeProjectFilePath?: (payload: {
    filePath: string;
    content: string;
  }) => Promise<{ ok: boolean; fileName?: string; error?: string }>;
  openProjectFile?: () => Promise<{
    canceled: boolean;
    filePath?: string;
    fileName?: string;
    content?: string;
  }>;
}

interface WindowWithPickers extends Window {
  showSaveFilePicker?: (options?: {
    suggestedName?: string;
    excludeAcceptAllOption?: boolean;
    types?: Array<{
      description?: string;
      accept: Record<string, string[]>;
    }>;
  }) => Promise<BrowserFileSystemFileHandle>;
  showOpenFilePicker?: (options?: {
    multiple?: boolean;
    excludeAcceptAllOption?: boolean;
    types?: Array<{
      description?: string;
      accept: Record<string, string[]>;
    }>;
  }) => Promise<BrowserFileSystemFileHandle[]>;
  formmetDesktop?: DesktopBridge;
}

interface LinkedFileBinding {
  fileName: string;
  webHandle?: BrowserFileSystemFileHandle;
  desktopPath?: string;
}

const projectFileBindings = new Map<string, LinkedFileBinding>();

export function getLinkedProjectFileName(projectId: string): string | null {
  return projectFileBindings.get(projectId)?.fileName ?? null;
}

export function clearLinkedProjectFile(projectId: string): void {
  projectFileBindings.delete(projectId);
}

export function supportsNativeFileSaveDialog(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as WindowWithPickers;
  return Boolean(w.formmetDesktop?.saveProjectFile || typeof w.showSaveFilePicker === 'function');
}

export interface LocalFileSaveResult {
  status: 'saved' | 'cancelled' | 'fallback-needed' | 'error';
  fileName?: string;
  derivedProjectName?: string;
  error?: string;
}

export async function saveProjectAsFileDialog(
  project: SavedProjectRecord,
  suggestedName?: string
): Promise<LocalFileSaveResult> {
  const defaultFileName = ensureProjectFileExtension(
    suggestedName || sanitizeFilename(project.name)
  );
  const content = buildProjectEnvelopeJson(project);
  const w = window as WindowWithPickers;

  if (w.formmetDesktop?.saveProjectFile) {
    try {
      const res = await w.formmetDesktop.saveProjectFile({ defaultFileName, content });
      if (res.canceled || !res.filePath) {
        return { status: 'cancelled' };
      }
      const chosenName = res.fileName || defaultFileName;
      projectFileBindings.set(project.id, {
        fileName: chosenName,
        desktopPath: res.filePath,
      });
      return {
        status: 'saved',
        fileName: chosenName,
        derivedProjectName: deriveProjectNameFromFilename(chosenName),
      };
    } catch (err) {
      return {
        status: 'error',
        error: err instanceof Error ? err.message : 'Unable to save file.',
      };
    }
  }

  if (typeof w.showSaveFilePicker === 'function') {
    try {
      const handle = await w.showSaveFilePicker({
        suggestedName: defaultFileName,
        types: [
          {
            description: 'FormMetal Project (.formmet.json)',
            accept: { 'application/json': ['.formmet.json', '.json'] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(content);
      await writable.close();
      projectFileBindings.set(project.id, {
        fileName: handle.name,
        webHandle: handle,
      });
      return {
        status: 'saved',
        fileName: handle.name,
        derivedProjectName: deriveProjectNameFromFilename(handle.name),
      };
    } catch (err) {
      if (err instanceof DOMException) {
        if (err.name === 'AbortError') {
          return { status: 'cancelled' };
        }
        if (err.name === 'SecurityError' || err.name === 'NotAllowedError') {
          return { status: 'fallback-needed' };
        }
      }
      return {
        status: 'fallback-needed',
        error: err instanceof Error ? err.message : undefined,
      };
    }
  }

  return { status: 'fallback-needed' };
}

export async function saveProjectToLinkedFile(
  project: SavedProjectRecord
): Promise<LocalFileSaveResult> {
  const binding = projectFileBindings.get(project.id);
  if (!binding) {
    return saveProjectAsFileDialog(project);
  }
  const content = buildProjectEnvelopeJson(project);
  const w = window as WindowWithPickers;

  if (binding.desktopPath && w.formmetDesktop?.writeProjectFilePath) {
    try {
      const res = await w.formmetDesktop.writeProjectFilePath({
        filePath: binding.desktopPath,
        content,
      });
      if (res.ok) {
        return {
          status: 'saved',
          fileName: res.fileName || binding.fileName,
          derivedProjectName: deriveProjectNameFromFilename(res.fileName || binding.fileName),
        };
      }
    } catch {
      // Fall through to Save As dialog if existing path is no longer writable
    }
  }

  if (binding.webHandle) {
    try {
      if (binding.webHandle.queryPermission) {
        const perm = await binding.webHandle.queryPermission({ mode: 'readwrite' });
        if (perm !== 'granted' && binding.webHandle.requestPermission) {
          const requested = await binding.webHandle.requestPermission({ mode: 'readwrite' });
          if (requested !== 'granted') {
            return saveProjectAsFileDialog(project);
          }
        }
      }
      const writable = await binding.webHandle.createWritable();
      await writable.write(content);
      await writable.close();
      return {
        status: 'saved',
        fileName: binding.fileName,
        derivedProjectName: deriveProjectNameFromFilename(binding.fileName),
      };
    } catch {
      // Fall back to Save As picker if handle expired
    }
  }

  return saveProjectAsFileDialog(project);
}

export interface LocalFileOpenResult {
  status: 'opened' | 'cancelled' | 'fallback-needed' | 'error';
  project?: SavedProjectRecord;
  fileName?: string;
  error?: string;
}

export async function openProjectFileDialog(): Promise<LocalFileOpenResult> {
  const w = window as WindowWithPickers;

  if (w.formmetDesktop?.openProjectFile) {
    try {
      const res = await w.formmetDesktop.openProjectFile();
      if (res.canceled || !res.content) {
        return { status: 'cancelled' };
      }
      const parsed = parseUploadedProjectFile(res.content);
      if (!parsed) {
        return {
          status: 'error',
          error: 'Invalid FormMetal project file. Please choose a valid .formmet.json file.',
        };
      }
      if (res.filePath && res.fileName) {
        projectFileBindings.set(parsed.id, {
          fileName: res.fileName,
          desktopPath: res.filePath,
        });
      }
      return {
        status: 'opened',
        project: parsed,
        fileName: res.fileName,
      };
    } catch (err) {
      return {
        status: 'error',
        error: err instanceof Error ? err.message : 'Unable to open project file.',
      };
    }
  }

  if (typeof w.showOpenFilePicker === 'function') {
    try {
      const handles = await w.showOpenFilePicker({
        multiple: false,
        types: [
          {
            description: 'FormMetal Project (.formmet.json, *.json)',
            accept: { 'application/json': ['.formmet.json', '.json'] },
          },
        ],
      });
      const handle = handles[0];
      if (!handle) return { status: 'cancelled' };
      const file = await handle.getFile();
      const text = await file.text();
      const parsed = parseUploadedProjectFile(text);
      if (!parsed) {
        return {
          status: 'error',
          error: 'Invalid FormMetal project file. Please choose a valid .formmet.json file.',
        };
      }
      projectFileBindings.set(parsed.id, {
        fileName: handle.name,
        webHandle: handle,
      });
      return {
        status: 'opened',
        project: parsed,
        fileName: handle.name,
      };
    } catch (err) {
      if (err instanceof DOMException) {
        if (err.name === 'AbortError') return { status: 'cancelled' };
        if (err.name === 'SecurityError' || err.name === 'NotAllowedError') {
          return { status: 'fallback-needed' };
        }
      }
      return { status: 'fallback-needed' };
    }
  }

  return { status: 'fallback-needed' };
}

export function parseUploadedProjectFile(rawJson: string): SavedProjectRecord | null {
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
        : (parsed as Partial<SavedProjectRecord>);

    if (
      !candidate.sheetInput ||
      !candidate.tubeInput ||
      !candidate.jointInput ||
      !candidate.cageInput
    ) {
      return null;
    }

    const now = new Date().toISOString();
    return {
      id: generateProjectId(),
      name:
        typeof candidate.name === 'string' && candidate.name.trim()
          ? candidate.name.trim()
          : candidate.cageInput.projectName || 'Imported Model',
      createdAt: typeof candidate.createdAt === 'string' ? candidate.createdAt : now,
      updatedAt: now,
      activeTab: candidate.activeTab ?? 'cage',
      unit: candidate.unit === 'in' ? 'in' : 'mm',
      sheetInput: candidate.sheetInput,
      rollingInput: candidate.rollingInput,
      shrinkStretchInput: candidate.shrinkStretchInput,
      panelFormingInput: candidate.panelFormingInput,
      bracketInput: candidate.bracketInput,
      toolMakingInput: candidate.toolMakingInput,
      torqueInput: candidate.torqueInput,
      weldingInput: candidate.weldingInput,
      drillInput: candidate.drillInput,
      latheTurningInput: candidate.latheTurningInput,
      coachbuildingState: candidate.coachbuildingState,
      festiveState: candidate.festiveState,
      hydroformingState: candidate.hydroformingState,
      shopGeometryState: candidate.shopGeometryState,
      wireInput: candidate.wireInput,
      suspensionInput: candidate.suspensionInput,
      transmissionInput: candidate.transmissionInput,
      performanceSimInput: candidate.performanceSimInput,
      brakeSystemInput: candidate.brakeSystemInput,
      tubeInput: candidate.tubeInput,
      jointInput: candidate.jointInput,
      cageInput: candidate.cageInput,
      carProfileId: typeof candidate.carProfileId === 'string' ? candidate.carProfileId : undefined,
      carProfile:
        candidate.carProfile && typeof candidate.carProfile === 'object'
          ? candidate.carProfile
          : undefined,
      engineeringRefsSnapshot:
        candidate.engineeringRefsSnapshot && typeof candidate.engineeringRefsSnapshot === 'object'
          ? candidate.engineeringRefsSnapshot
          : undefined,
      wiringLoomSnapshot:
        candidate.wiringLoomSnapshot && typeof candidate.wiringLoomSnapshot === 'object'
          ? candidate.wiringLoomSnapshot
          : undefined,
      shopChecklistsSnapshot:
        candidate.shopChecklistsSnapshot && typeof candidate.shopChecklistsSnapshot === 'object'
          ? (candidate.shopChecklistsSnapshot as Record<string, boolean>)
          : undefined,
      cageWorkbookChecksSnapshot:
        candidate.cageWorkbookChecksSnapshot &&
        typeof candidate.cageWorkbookChecksSnapshot === 'object'
          ? (candidate.cageWorkbookChecksSnapshot as Record<string, boolean>)
          : undefined,
      toolMakingPinsSnapshot: Array.isArray(candidate.toolMakingPinsSnapshot)
        ? candidate.toolMakingPinsSnapshot.map((v) => String(v))
        : undefined,
    };
  } catch {
    return null;
  }
}
