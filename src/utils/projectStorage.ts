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

export const PROJECTS_STORAGE_KEY = 'formmet.projects.v1';
export const ACTIVE_PROJECT_ID_KEY = 'formmet.activeProjectId.v1';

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
  wireInput?: WireSpecInput;
  suspensionInput?: SuspensionAnalysisInput;
  transmissionInput?: TransmissionWorkspaceInput;
  tubeInput: TubeBendInput;
  jointInput: JointProfileInput;
  cageInput: CageAssemblyInput;
  carProfileId?: string;
}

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

export function saveProjectLibrary(projects: SavedProjectRecord[]): void {
  try {
    window.localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage quota or private mode errors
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
    // Ignore storage quota errors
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

export function downloadProjectFile(project: SavedProjectRecord): void {
  const envelope: ProjectFileEnvelope = {
    format: 'formmet-project',
    version: 1,
    exportedAt: new Date().toISOString(),
    project,
  };
  const blob = new Blob([JSON.stringify(envelope, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${sanitizeFilename(project.name)}.formmet.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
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
      wireInput: candidate.wireInput,
      suspensionInput: candidate.suspensionInput,
      transmissionInput: candidate.transmissionInput,
      tubeInput: candidate.tubeInput,
      jointInput: candidate.jointInput,
      cageInput: candidate.cageInput,
      carProfileId: typeof candidate.carProfileId === 'string' ? candidate.carProfileId : undefined,
    };
  } catch {
    return null;
  }
}
