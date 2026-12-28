import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Car,
  Check,
  CheckCircle2,
  CheckSquare,
  Copy,
  Download,
  FileCheck2,
  FilePlus2,
  FolderOpen,
  HardDrive,
  Info,
  Link2,
  Package,
  Pencil,
  Receipt,
  RefreshCw,
  Save,
  Trash2,
  Unlink,
  Upload,
  X,
} from 'lucide-react';
import { CageTemplateId, UnitSystem } from '../types/engineering';
import { CAGE_TEMPLATE_LIST } from '../utils/cageTemplates';
import {
  downloadProjectFile,
  getLocalStorageUsageSummary,
  openProjectFileDialog,
  parseUploadedProjectFile,
  SavedProjectRecord,
} from '../utils/projectStorage';
import { CarProfile } from '../utils/carProfileStorage';
import type {
  FolderSyncBackendMode,
  FolderSyncMergeSummary,
  FolderSyncPermissionState,
} from '../utils/folderSyncStorage';

export type ProjectsModalMode = 'library' | 'new' | 'sync';

export interface FolderSyncUiState {
  mode: FolderSyncBackendMode;
  inCrossOriginIframe: boolean;
  permission: FolderSyncPermissionState;
  folderName: string | null;
  folderPath?: string | null;
  autoSync: boolean;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  lastSummary: FolderSyncMergeSummary | null;
  lastNotice: string | null;
  error: string | null;
}

interface ProjectsModalProps {
  isOpen: boolean;
  initialMode: ProjectsModalMode;
  onClose: () => void;
  projects: SavedProjectRecord[];
  activeProjectId: string;
  currentProjectSnapshot: SavedProjectRecord;
  linkedFileName: string | null;
  onSaveCurrentProject: (newName?: string) => void;
  onSaveProjectFile: (newName?: string) => Promise<void>;
  onSaveAsFileDialog: (newName?: string) => Promise<void>;
  onSaveAsNewProject: (name: string) => void;
  onCreateNewProject: (
    name: string,
    unit: UnitSystem,
    templateId: CageTemplateId
  ) => void;
  onSwitchProject: (projectId: string) => void;
  onDuplicateProject: (projectId: string) => void;
  onRenameProject: (projectId: string, name: string) => void;
  onDeleteProject: (projectId: string) => void;
  onImportProject: (project: SavedProjectRecord) => void;
  carProfiles?: CarProfile[];
  activeCarProfileId?: string;
  onAssignProjectToCar?: (projectId: string, carId: string | undefined) => void;
  onOpenJobQuote?: () => void;
  folderSyncState?: FolderSyncUiState;
  onPickSyncFolder?: () => Promise<void>;
  onReconnectSyncFolder?: () => Promise<void>;
  onUnlinkSyncFolder?: () => Promise<void>;
  onSyncFolderNow?: () => Promise<void>;
  onToggleFolderAutoSync?: (enabled: boolean) => void;
  onExportSyncBundle?: () => void;
  onImportSyncBundleFile?: (rawText: string) => void;
}

function summarizeChecklistCounts(proj: SavedProjectRecord): { checked: number; total: number } {
  const shopEntries = proj.shopChecklistsSnapshot
    ? Object.values(proj.shopChecklistsSnapshot)
    : [];
  const cageEntries = proj.cageWorkbookChecksSnapshot
    ? Object.values(proj.cageWorkbookChecksSnapshot)
    : [];
  const all = [...shopEntries, ...cageEntries];
  return {
    checked: all.filter(Boolean).length,
    total: all.length,
  };
}

function formatUpdatedTime(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Saved';
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Saved';
  }
}

export const ProjectsModal: React.FC<ProjectsModalProps> = ({
  isOpen,
  initialMode,
  onClose,
  projects,
  activeProjectId,
  currentProjectSnapshot,
  linkedFileName,
  onSaveCurrentProject,
  onSaveProjectFile,
  onSaveAsFileDialog,
  onSaveAsNewProject,
  onCreateNewProject,
  onSwitchProject,
  onDuplicateProject,
  onRenameProject,
  onDeleteProject,
  onImportProject,
  carProfiles = [],
  activeCarProfileId,
  onAssignProjectToCar,
  onOpenJobQuote,
  folderSyncState,
  onPickSyncFolder,
  onReconnectSyncFolder,
  onUnlinkSyncFolder,
  onSyncFolderNow,
  onToggleFolderAutoSync,
  onExportSyncBundle,
  onImportSyncBundleFile,
}) => {
  const [mode, setMode] = useState<ProjectsModalMode>(initialMode);
  const [activeNameDraft, setActiveNameDraft] = useState(currentProjectSnapshot.name);
  const [saveAsName, setSaveAsName] = useState('');
  const [showSaveAs, setShowSaveAs] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [carFilter, setCarFilter] = useState<'all' | 'active-car'>('all');

  // New project creation state
  const [newName, setNewName] = useState('');
  const [newUnit, setNewUnit] = useState<UnitSystem>(currentProjectSnapshot.unit);
  const [newTemplateId, setNewTemplateId] = useState<CageTemplateId>(
    currentProjectSnapshot.cageInput.templateId
  );

  // Library item rename / delete state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const syncBundleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    setActiveNameDraft(currentProjectSnapshot.name);
    setSaveAsName(`${currentProjectSnapshot.name} (Copy)`);
    setShowSaveAs(false);
    setNewName(`Project ${projects.length + 1}`);
    setNewUnit(currentProjectSnapshot.unit);
    setNewTemplateId('escort-gr4');
    setEditingId(null);
    setConfirmDeleteId(null);
    setImportError(null);
  }, [isOpen, initialMode, currentProjectSnapshot.name, currentProjectSnapshot.unit, projects.length]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const usage = getLocalStorageUsageSummary();
  const usedKb = Math.round(usage.usedBytes / 1024);
  const quotaMb = (usage.quotaBytes / (1024 * 1024)).toFixed(1);

  if (!isOpen) return null;

  const handleSaveCurrent = () => {
    const trimmed = activeNameDraft.trim() || currentProjectSnapshot.name;
    onSaveCurrentProject(trimmed);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleSaveToLocalFile = async () => {
    const trimmed = activeNameDraft.trim() || currentProjectSnapshot.name;
    await onSaveProjectFile(trimmed);
  };

  const handleSaveAsLocalFile = async () => {
    const trimmed = activeNameDraft.trim() || currentProjectSnapshot.name;
    await onSaveAsFileDialog(trimmed);
  };

  const handleOpenLocalFile = async () => {
    setImportError(null);
    const res = await openProjectFileDialog();
    if (res.status === 'cancelled') return;
    if (res.status === 'error') {
      setImportError(res.error || 'Unable to open selected file.');
      return;
    }
    if (res.status === 'opened' && res.project) {
      onImportProject(res.project);
      onClose();
      return;
    }
    // Fallback to standard hidden <input type="file">
    fileInputRef.current?.click();
  };

  const handleSaveAsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetName = saveAsName.trim();
    if (!targetName) return;
    onSaveAsNewProject(targetName);
    setShowSaveAs(false);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetName = newName.trim() || `Project ${projects.length + 1}`;
    onCreateNewProject(targetName, newUnit, newTemplateId);
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseUploadedProjectFile(text);
      if (!imported) {
        setImportError('Invalid FormMet project file. Please choose a valid .formmet.json file.');
        return;
      }
      onImportProject(imported);
      onClose();
    } catch {
      setImportError('Unable to read the selected file.');
    }
  };

  const handleSyncBundleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onImportSyncBundleFile) return;
    try {
      const text = await file.text();
      onImportSyncBundleFile(text);
    } catch {
      // Error surfaced via folderSyncState if invalid
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="projects-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 shrink-0">
          <div className="flex items-center gap-3">
            <h2 id="projects-modal-title" className="text-base font-semibold text-slate-900">
              Models &amp; Projects
            </h2>
            <div className="flex items-center bg-slate-200/75 p-0.5 rounded-md">
              <button
                type="button"
                onClick={() => setMode('library')}
                className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded cursor-pointer transition-colors ${
                  mode === 'library'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FolderOpen className="w-3.5 h-3.5" />
                Saved Projects ({projects.length})
              </button>
              <button
                type="button"
                onClick={() => setMode('new')}
                className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded cursor-pointer transition-colors ${
                  mode === 'new'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                Create New Model
              </button>
              {folderSyncState && (
                <button
                  type="button"
                  onClick={() => setMode('sync')}
                  className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded cursor-pointer transition-colors ${
                    mode === 'sync'
                      ? 'bg-white text-emerald-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${folderSyncState.isSyncing ? 'animate-spin' : ''}`}
                  />
                  OneDrive Sync
                  {folderSyncState.permission === 'granted' && (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-emerald-500"
                      title="OneDrive folder linked"
                    />
                  )}
                  {folderSyncState.permission === 'prompt' && (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-amber-500"
                      title="Click to reconnect OneDrive folder"
                    />
                  )}
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close projects modal"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-200/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {mode === 'sync' && folderSyncState ? (
            /* LOCAL ONEDRIVE FOLDER SYNC (ZERO ACCOUNTS, ZERO CLOUD SETUP) */
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-md px-3.5 py-2.5 text-xs text-slate-700 leading-relaxed">
                Link a folder inside your local OneDrive (for example{' '}
                <span className="font-mono font-semibold text-slate-900">OneDrive\FormMet</span>).
                FormMet writes each project (<span className="font-mono">projects/*.formmet.json</span>) and
                your Car Profiles (<span className="font-mono">car-profiles.json</span>) directly there,
                and Microsoft OneDrive syncs them across your PCs automatically with no cloud login.
              </div>

              {/* Live Folder Sync Card */}
              <div className="border border-slate-200 rounded-md p-4 bg-white space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Live OneDrive Folder Link
                    </div>
                    <div className="text-sm font-semibold text-slate-900 mt-0.5">
                      {folderSyncState.folderName ? (
                        <span className="font-mono">{folderSyncState.folderName}</span>
                      ) : (
                        'No folder linked yet'
                      )}
                    </div>
                    {folderSyncState.folderPath && (
                      <div className="text-[11px] font-mono text-slate-500 mt-0.5 break-all">
                        {folderSyncState.folderPath}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 text-[11px] font-medium rounded border bg-slate-100 text-slate-700 border-slate-200">
                      {folderSyncState.mode === 'electron'
                        ? 'Windows Desktop Folder'
                        : folderSyncState.mode === 'browser-fsa'
                          ? 'Browser Live Folder'
                          : 'Manual Bundle Mode'}
                    </span>
                    {folderSyncState.permission === 'granted' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded border bg-emerald-50 text-emerald-800 border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" />
                        Linked
                      </span>
                    )}
                    {folderSyncState.permission === 'prompt' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded border bg-amber-50 text-amber-800 border-amber-200">
                        <AlertTriangle className="w-3 h-3" />
                        Reconnect Needed
                      </span>
                    )}
                  </div>
                </div>

                {folderSyncState.mode === 'bundle-only' ? (
                  <div className="rounded-md border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-900 flex items-start gap-2.5">
                    <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="font-semibold">
                        {folderSyncState.inCrossOriginIframe
                          ? 'Live folder linking is paused inside this embedded preview frame.'
                          : 'This browser does not support direct local folder linking.'}
                      </div>
                      <div>
                        Open FormMet in a standalone Chrome or Edge tab — or use the Windows desktop
                        app — to link your <span className="font-mono">OneDrive\FormMet</span> folder
                        for automatic sync. Right here, you can still use{' '}
                        <span className="font-semibold">Export / Import Sync Bundle</span> below.
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      {folderSyncState.permission === 'prompt' && onReconnectSyncFolder && (
                        <button
                          type="button"
                          disabled={folderSyncState.isSyncing}
                          onClick={() => void onReconnectSyncFolder()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-60 rounded-md cursor-pointer"
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 ${folderSyncState.isSyncing ? 'animate-spin' : ''}`}
                          />
                          Reconnect &amp; Sync Folder
                        </button>
                      )}

                      {folderSyncState.permission === 'granted' && onSyncFolderNow && (
                        <button
                          type="button"
                          disabled={folderSyncState.isSyncing}
                          onClick={() => void onSyncFolderNow()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-md cursor-pointer"
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 ${folderSyncState.isSyncing ? 'animate-spin' : ''}`}
                          />
                          {folderSyncState.isSyncing ? 'Syncing…' : 'Sync Now (Pull & Push)'}
                        </button>
                      )}

                      {onPickSyncFolder && (
                        <button
                          type="button"
                          disabled={folderSyncState.isSyncing}
                          onClick={() => void onPickSyncFolder()}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer disabled:opacity-60 ${
                            folderSyncState.folderName
                              ? 'text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300'
                              : 'text-white bg-blue-600 hover:bg-blue-700'
                          }`}
                        >
                          <FolderOpen className="w-3.5 h-3.5" />
                          {folderSyncState.folderName
                            ? 'Change OneDrive Folder…'
                            : 'Choose OneDrive Folder…'}
                        </button>
                      )}

                      {folderSyncState.folderName && onUnlinkSyncFolder && (
                        <button
                          type="button"
                          disabled={folderSyncState.isSyncing}
                          onClick={() => void onUnlinkSyncFolder()}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 border border-slate-200 rounded-md cursor-pointer disabled:opacity-60"
                        >
                          <Unlink className="w-3.5 h-3.5" />
                          Unlink
                        </button>
                      )}
                    </div>

                    {onToggleFolderAutoSync && (
                      <label className="flex items-start gap-2.5 pt-2 border-t border-slate-100 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={folderSyncState.autoSync}
                          onChange={(e) => onToggleFolderAutoSync(e.target.checked)}
                          className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className="text-xs text-slate-700">
                          <span className="font-semibold text-slate-900">
                            Auto-Sync changes to OneDrive folder
                          </span>{' '}
                          <span className="text-slate-500">
                            — automatically writes updated projects and car profiles ~2 seconds after
                            edits while the folder is linked.
                          </span>
                        </span>
                      </label>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1">
                      <span>
                        Library:{' '}
                        <span className="font-mono font-semibold text-slate-800">
                          {projects.length}
                        </span>{' '}
                        {projects.length === 1 ? 'project' : 'projects'} ·{' '}
                        <span className="font-mono font-semibold text-slate-800">
                          {carProfiles.length}
                        </span>{' '}
                        {carProfiles.length === 1 ? 'car profile' : 'car profiles'}
                      </span>
                      <span className="font-mono">
                        {folderSyncState.lastSyncedAt
                          ? `Last synced ${formatUpdatedTime(folderSyncState.lastSyncedAt)}`
                          : 'Not synced yet'}
                      </span>
                    </div>
                  </>
                )}
              </div>

              {/* Sync Feedback / Error */}
              {folderSyncState.error && (
                <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3.5 py-2.5 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{folderSyncState.error}</span>
                </div>
              )}

              {folderSyncState.lastSummary && !folderSyncState.error && (
                <div className="text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-md px-3.5 py-2.5 space-y-1">
                  <div className="font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    {folderSyncState.lastNotice || 'OneDrive sync complete (non-destructive merge)'}
                  </div>
                  <div className="font-mono text-[11px] text-emerald-800">
                    Total: {folderSyncState.lastSummary.totalProjects} projects,{' '}
                    {folderSyncState.lastSummary.totalCarProfiles} car profiles · Pulled:{' '}
                    +{folderSyncState.lastSummary.pulledNewProjects} new /{' '}
                    {folderSyncState.lastSummary.pulledUpdatedProjects} updated projects, +
                    {folderSyncState.lastSummary.pulledNewCarProfiles} new /{' '}
                    {folderSyncState.lastSummary.pulledUpdatedCarProfiles} updated cars · Pushed:{' '}
                    {folderSyncState.lastSummary.pushedProjects} projects,{' '}
                    {folderSyncState.lastSummary.pushedCarProfiles} cars
                  </div>
                </div>
              )}

              {/* Always-available OneDrive Sync Bundle (.json) */}
              <div className="border border-slate-200 rounded-md p-4 bg-slate-50/70 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-slate-600 flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-blue-600" />
                      Full Sync Bundle (.json) — Works in Any Browser or Preview
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">
                      Save all projects and car profiles into one OneDrive file, or merge a bundle
                      from another PC using non-destructive newest-timestamp matching.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={syncBundleInputRef}
                    type="file"
                    accept=".json,.formmet.json,application/json"
                    onChange={(e) => void handleSyncBundleFileChange(e)}
                    className="hidden"
                  />
                  {onExportSyncBundle && (
                    <button
                      type="button"
                      onClick={onExportSyncBundle}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-blue-600" />
                      Export Full Sync Bundle (.json)
                    </button>
                  )}
                  {onImportSyncBundleFile && (
                    <button
                      type="button"
                      onClick={() => syncBundleInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-emerald-600" />
                      Import &amp; Merge Bundle (.json)
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : mode === 'new' ? (
            /* CREATE NEW SEPARATE PROJECT / MODEL */
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="bg-blue-50/60 border border-blue-200 rounded-md px-3.5 py-2.5 text-xs text-blue-900">
                Your current model (<span className="font-semibold">{currentProjectSnapshot.name}</span>) is kept saved separately so you can switch back anytime.
              </div>

              <div>
                <label
                  htmlFor="new-project-name"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  New Project / Model Name
                </label>
                <input
                  id="new-project-name"
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Escort Mk2 Gr.4 Build #2"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  autoFocus
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Measurement Units
                </span>
                <div className="inline-flex rounded-md border border-slate-300 bg-slate-50 p-0.5">
                  {(['mm', 'in'] as UnitSystem[]).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setNewUnit(u)}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded cursor-pointer ${
                        newUnit === u
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      {u === 'mm' ? 'Metric (mm)' : 'Imperial (inches)'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Starting Base Chassis / Model Template
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[250px] overflow-y-auto pr-1">
                  {CAGE_TEMPLATE_LIST.map((tpl) => {
                    const selected = newTemplateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setNewTemplateId(tpl.id)}
                        className={`text-left p-2.5 rounded-md border transition-colors cursor-pointer ${
                          selected
                            ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                            : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-xs font-semibold text-slate-900">
                          {tpl.label}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                          {tpl.subtitle}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setMode('library')}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                  Create &amp; Open Project
                </button>
              </div>
            </form>
          ) : (
            /* SAVED PROJECTS & FILE SAVE/LOAD LIBRARY */
            <>
              {/* Current Active Model Save Bar */}
              <div className="border border-slate-200 rounded-md p-4 bg-slate-50/60 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Current Open Model
                    </span>
                    {linkedFileName && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono bg-emerald-50 text-emerald-800 border border-emerald-200 rounded">
                        <FileCheck2 className="w-3 h-3 text-emerald-600" />
                        {linkedFileName}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-mono text-slate-500">
                    {currentProjectSnapshot.unit.toUpperCase()} · Last saved{' '}
                    {formatUpdatedTime(currentProjectSnapshot.updatedAt)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={activeNameDraft}
                    onChange={(e) => setActiveNameDraft(e.target.value)}
                    aria-label="Current model project name"
                    className="flex-1 min-w-[200px] px-3 py-1.5 text-sm font-medium bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      handleSaveCurrent();
                      if (linkedFileName) {
                        void handleSaveToLocalFile();
                      }
                    }}
                    title={
                      linkedFileName
                        ? `Save to workspace & update ${linkedFileName}`
                        : 'Save to local workspace library'
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    {savedNotice ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Saved
                      </>
                    ) : (
                      <>
                        <Save className="w-3.5 h-3.5" />
                        {linkedFileName ? 'Save File' : 'Save'}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveAsLocalFile()}
                    title="Choose a local folder and filename (.formmet.json) via standard Save As dialog"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5 text-blue-600" />
                    Save As File…
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSaveAs((v) => !v)}
                    title="Duplicate into a separate project inside the workspace library"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    <Copy className="w-3.5 h-3.5 text-slate-600" />
                    Save Copy…
                  </button>
                  {onOpenJobQuote && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenJobQuote();
                      }}
                      title="Open Ref 30 Job Quote & BOM Estimator"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white hover:bg-amber-50 hover:text-amber-800 border border-slate-300 hover:border-amber-300 rounded-md cursor-pointer whitespace-nowrap"
                    >
                      <Receipt className="w-3.5 h-3.5 text-amber-600" />
                      Quote BOM
                    </button>
                  )}
                </div>

                {showSaveAs && (
                  <form
                    onSubmit={handleSaveAsSubmit}
                    className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200"
                  >
                    <input
                      type="text"
                      value={saveAsName}
                      onChange={(e) => setSaveAsName(e.target.value)}
                      placeholder="New copy name..."
                      className="flex-1 min-w-[180px] px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
                    >
                      Save New Copy
                    </button>
                  </form>
                )}
              </div>

              {/* Browser Storage Quota Meter */}
              <div
                className={`rounded-md border px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs ${
                  usage.nearLimit
                    ? 'bg-amber-50 border-amber-300 text-amber-900'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                <div className="flex items-center gap-2">
                  {usage.nearLimit ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  ) : (
                    <HardDrive className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  )}
                  <span>
                    Browser Cache:{' '}
                    <span className="font-mono font-semibold text-slate-900">
                      {usedKb >= 1024 ? `${(usedKb / 1024).toFixed(2)} MB` : `${usedKb} KB`}
                    </span>{' '}
                    / {quotaMb} MB ({usage.pct}%)
                    {usage.nearLimit && ' — Export builds as .formmet.json files to prevent quota loss.'}
                  </span>
                </div>
                <div className="w-28 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      usage.pct >= 90 ? 'bg-red-600' : usage.nearLimit ? 'bg-amber-500' : 'bg-blue-600'
                    }`}
                    style={{ width: `${Math.min(100, usage.pct)}%` }}
                  />
                </div>
              </div>

              {/* Project List Header + Car Filter + Import File Button */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Separate Saved Projects ({projects.length})
                  </h3>
                  {activeCarProfileId && carProfiles.length > 0 && (
                    <div className="inline-flex rounded border border-slate-300 bg-slate-100 p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setCarFilter('all')}
                        className={`px-2 py-0.5 rounded font-medium cursor-pointer ${
                          carFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        All
                      </button>
                      <button
                        type="button"
                        onClick={() => setCarFilter('active-car')}
                        className={`px-2 py-0.5 rounded font-medium cursor-pointer inline-flex items-center gap-1 ${
                          carFilter === 'active-car' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        <Car className="w-3 h-3" />
                        Active Car
                      </button>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,.formmet.json,application/json"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => void handleOpenLocalFile()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-blue-600" />
                    Open Local File…
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('new')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
                  >
                    <FilePlus2 className="w-3.5 h-3.5" />
                    New Project
                  </button>
                </div>
              </div>

              {importError && (
                <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
                  {importError}
                </div>
              )}

              {/* Saved Projects Rows */}
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-md overflow-hidden">
                {projects
                  .filter((p) =>
                    carFilter === 'active-car' && activeCarProfileId
                      ? p.carProfileId === activeCarProfileId
                      : true
                  )
                  .map((proj) => {
                  const isActive = proj.id === activeProjectId;
                  const isEditing = editingId === proj.id;
                  const tplMeta = CAGE_TEMPLATE_LIST.find(
                    (t) => t.id === proj.cageInput.templateId
                  );
                  const linkedCar = proj.carProfileId
                    ? carProfiles.find((c) => c.id === proj.carProfileId)
                    : undefined;
                  const isLinkedToActiveCar =
                    Boolean(activeCarProfileId) && proj.carProfileId === activeCarProfileId;

                  return (
                    <div
                      key={proj.id}
                      className={`p-3 flex flex-wrap items-center justify-between gap-3 ${
                        isActive ? 'bg-blue-50/60' : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              if (editingName.trim()) {
                                onRenameProject(proj.id, editingName.trim());
                              }
                              setEditingId(null);
                            }}
                            className="flex items-center gap-1.5"
                          >
                            <input
                              type="text"
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              className="px-2 py-1 text-xs border border-blue-400 rounded bg-white focus:outline-none"
                              autoFocus
                            />
                            <button
                              type="submit"
                              className="px-2 py-1 text-[11px] font-semibold text-white bg-blue-600 rounded cursor-pointer"
                            >
                              OK
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-200 rounded cursor-pointer"
                            >
                              Cancel
                            </button>
                          </form>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-semibold text-slate-900 truncate">
                              {proj.name}
                            </span>
                            {isActive && (
                              <span className="px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide bg-blue-600 text-white rounded">
                                Active
                              </span>
                            )}
                            <span className="px-1.5 py-0.5 text-[10px] font-mono bg-slate-100 text-slate-600 border border-slate-200 rounded">
                              {proj.unit}
                            </span>
                            {linkedCar && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 rounded">
                                <Car className="w-2.5 h-2.5" />
                                {linkedCar.name}
                              </span>
                            )}
                          </div>
                        )}
                        <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                          {tplMeta?.label ?? proj.cageInput.templateId} ·{' '}
                          <span className="font-mono tabular-nums">{proj.cageInput.members.length}</span>{' '}
                          tubes · Updated {formatUpdatedTime(proj.updatedAt)}
                        </div>
                        {(() => {
                          const checks = summarizeChecklistCounts(proj);
                          const quote = linkedCar?.lastQuoteSummary;
                          if (checks.total === 0 && !quote) return null;
                          return (
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] text-slate-600">
                              {checks.total > 0 && (
                                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                  <CheckSquare className="w-3 h-3 text-emerald-600" />
                                  {checks.checked}/{checks.total} checks
                                </span>
                              )}
                              {quote && (
                                <span className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-700">
                                  <Receipt className="w-3 h-3 text-amber-600" />
                                  {quote.quoteRef}: {quote.currency}
                                  {quote.grandTotal.toFixed(2)} ({quote.itemCount} items)
                                </span>
                              )}
                            </div>
                          );
                        })()}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {!isActive && (
                          <button
                            type="button"
                            onClick={() => {
                              onSwitchProject(proj.id);
                              onClose();
                            }}
                            className="px-2.5 py-1 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded cursor-pointer"
                          >
                            Open
                          </button>
                        )}
                        {onAssignProjectToCar && activeCarProfileId && (
                          <button
                            type="button"
                            onClick={() =>
                              onAssignProjectToCar(
                                proj.id,
                                isLinkedToActiveCar ? undefined : activeCarProfileId
                              )
                            }
                            title={
                              isLinkedToActiveCar
                                ? 'Unlink from Active Car Profile'
                                : 'Link project to Active Car Profile'
                            }
                            className={`p-1.5 rounded cursor-pointer ${
                              isLinkedToActiveCar
                                ? 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                                : 'text-slate-500 hover:text-blue-700 hover:bg-blue-50'
                            }`}
                          >
                            {isLinkedToActiveCar ? (
                              <Unlink className="w-3.5 h-3.5" />
                            ) : (
                              <Link2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(proj.id);
                            setEditingName(proj.name);
                          }}
                          title="Rename project"
                          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 rounded cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicateProject(proj.id)}
                          title="Duplicate into separate project"
                          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 rounded cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadProjectFile(proj)}
                          title="Download .formmet.json file"
                          className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        {projects.length > 1 &&
                          (confirmDeleteId === proj.id ? (
                            <div className="flex items-center gap-1 bg-red-50 border border-red-200 rounded px-1.5 py-0.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteProject(proj.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="text-[11px] font-semibold text-red-700 hover:underline cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-[11px] text-slate-500 hover:text-slate-800 cursor-pointer"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(proj.id)}
                              title="Delete project"
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
