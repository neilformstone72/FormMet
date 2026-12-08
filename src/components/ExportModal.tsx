import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Camera,
  Download,
  FileArchive,
  FileCode2,
  FileSpreadsheet,
  Loader2,
  MonitorDown,
  Printer,
  X,
} from 'lucide-react';
import {
  BracketDesignInput,
  BracketDesignResult,
  CageAssemblyInput,
  CageAssemblyResult,
  JointProfileInput,
  JointProfileResult,
  PanelFormingInput,
  PanelFormingResult,
  PlateRollInput,
  PlateRollResult,
  SheetBendInput,
  SheetBendResult,
  ShrinkStretchInput,
  ShrinkStretchResult,
  ToolMakingInput,
  ToolMakingResult,
  TubeBendInput,
  TubeBendResult,
  UnitSystem,
  WorkspaceTab,
} from '../types/engineering';
import {
  exportBracketCAD,
  exportBracketCSV,
  exportBracketFlatSVG,
  exportBracketTemplateHTML,
  exportCageCAD,
  exportCageCutListCSV,
  exportCageWorkbookHTML,
  exportJointCAD,
  exportJointCSV,
  exportJointTemplateSVG,
  exportPanelFormingCAD,
  exportPanelFormingCSV,
  exportPanelFormingFlatSVG,
  exportPanelFormingTemplateHTML,
  exportRollingCAD,
  exportRollingCSV,
  exportRollingFlatSVG,
  exportRollingTemplateHTML,
  exportSheetCAD,
  exportSheetFlatSVG,
  exportShrinkStretchCAD,
  exportShrinkStretchCSV,
  exportShrinkStretchFlatSVG,
  exportShrinkStretchTemplateHTML,
  exportToolMakingBlueprintSVG,
  exportToolMakingCSV,
  exportToolMakingDXF,
  exportToolMakingSheetHTML,
  exportTubeCAD,
  exportTubeCSV,
} from '../utils/exporters';
import { formatMass } from '../utils/units';

interface WindowsArtifact {
  filename: string;
  label: string;
  description: string;
  sizeBytes: number | null;
  ready: boolean;
}

interface BuildState {
  status: 'idle' | 'building' | 'error';
  step: string;
  error: string | null;
}

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: WorkspaceTab;
  unit: UnitSystem;
  sheetInput: SheetBendInput;
  sheetResult: SheetBendResult;
  rollingInput?: PlateRollInput;
  rollingResult?: PlateRollResult;
  shrinkStretchInput?: ShrinkStretchInput;
  shrinkStretchResult?: ShrinkStretchResult;
  panelFormingInput?: PanelFormingInput;
  panelFormingResult?: PanelFormingResult;
  bracketInput?: BracketDesignInput;
  bracketResult?: BracketDesignResult;
  toolMakingInput?: ToolMakingInput;
  toolMakingResult?: ToolMakingResult;
  tubeInput?: TubeBendInput;
  tubeResult: TubeBendResult;
  jointInput: JointProfileInput;
  jointResult: JointProfileResult;
  cageInput?: CageAssemblyInput;
  cageResult?: CageAssemblyResult;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  activeTab,
  unit,
  sheetInput,
  sheetResult,
  rollingInput,
  rollingResult,
  shrinkStretchInput,
  shrinkStretchResult,
  panelFormingInput,
  panelFormingResult,
  bracketInput,
  bracketResult,
  toolMakingInput,
  toolMakingResult,
  tubeInput,
  tubeResult,
  jointInput,
  jointResult,
  cageInput,
  cageResult,
}) => {
  const [windowsBuilds, setWindowsBuilds] = useState<WindowsArtifact[]>([
    {
      filename: 'FormMet-Portable-1.0.0-x64.exe',
      label: 'Standalone Portable (.exe)',
      description: 'Single-file offline Windows executable — no installation needed',
      sizeBytes: null,
      ready: false,
    },
  ]);
  const [buildState, setBuildState] = useState<BuildState>({
    status: 'idle',
    step: '',
    error: null,
  });
  const [downloadingFile, setDownloadingFile] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [zipDownloading, setZipDownloading] = useState(false);

  const isElectronDesktop = Boolean(
    typeof window !== 'undefined' &&
      (window as Window & { formmetDesktop?: { isDesktop?: boolean } }).formmetDesktop?.isDesktop
  );

  const refreshBuilds = useCallback(async () => {
    try {
      const res = await fetch('/api/windows-builds', { credentials: 'same-origin' });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        artifacts?: WindowsArtifact[];
        buildState?: BuildState;
      };
      if (Array.isArray(data.artifacts) && data.artifacts.length > 0) {
        setWindowsBuilds(data.artifacts);
      }
      if (data.buildState) {
        setBuildState(data.buildState);
      }
      return data;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    if (!isOpen || isElectronDesktop) return;
    void refreshBuilds();
  }, [isOpen, isElectronDesktop, refreshBuilds]);

  const formatMB = (bytes: number | null) =>
    bytes ? `${(bytes / (1024 * 1024)).toFixed(0)} MB` : 'Build & Save';

  const triggerBlobSave = (blob: Blob, filename: string) => {
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);
  };

  const downloadReadyArtifact = async (item: WindowsArtifact) => {
    if (!item.ready || !item.sizeBytes) return;
    setDownloadingFile(item.filename);
    setDownloadProgress(0);
    setDownloadError(null);

    const CHUNK_SIZE = 8 * 1024 * 1024;
    const chunks: ArrayBuffer[] = [];
    let offset = 0;

    try {
      while (offset < item.sizeBytes) {
        const length = Math.min(CHUNK_SIZE, item.sizeBytes - offset);
        const url = `/api/download-windows/${encodeURIComponent(item.filename)}?offset=${offset}&length=${length}`;
        const res = await fetch(url, { credentials: 'same-origin' });
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/octet-stream')) {
          throw new Error(`Unexpected server response (${res.status})`);
        }
        const buf = await res.arrayBuffer();
        if (buf.byteLength !== length) {
          throw new Error(`Incomplete chunk (${buf.byteLength} of ${length} bytes)`);
        }
        chunks.push(buf);
        offset += buf.byteLength;
        setDownloadProgress(Math.round((offset / item.sizeBytes) * 100));
      }

      const blob = new Blob(chunks, { type: 'application/octet-stream' });
      if (blob.size !== item.sizeBytes) {
        throw new Error(`Size mismatch (${blob.size} of ${item.sizeBytes} bytes)`);
      }

      triggerBlobSave(blob, item.filename);
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : 'Download failed. Please try again.'
      );
      void refreshBuilds();
    } finally {
      setDownloadingFile(null);
    }
  };

  const handleWindowsAction = async (item: WindowsArtifact) => {
    if (downloadingFile || buildState.status === 'building') return;
    setDownloadError(null);

    if (item.ready && item.sizeBytes) {
      await downloadReadyArtifact(item);
      return;
    }

    try {
      setBuildState({ status: 'building', step: 'Starting Windows build…', error: null });
      const startRes = await fetch('/api/windows-builds/build', {
        method: 'POST',
        credentials: 'same-origin',
      });
      if (!startRes.ok) {
        throw new Error(`Failed to start build (${startRes.status})`);
      }

      for (let i = 0; i < 120; i++) {
        await new Promise((r) => setTimeout(r, 2000));
        const snapshot = await refreshBuilds();
        const updated = snapshot?.artifacts?.find((a) => a.filename === item.filename);
        if (updated?.ready && updated.sizeBytes) {
          await downloadReadyArtifact(updated);
          return;
        }
        if (snapshot?.buildState?.status === 'error') {
          throw new Error(snapshot.buildState.error || 'Windows build failed');
        }
        if (snapshot?.buildState?.status === 'idle' && !updated?.ready) {
          throw new Error('Build completed without producing executable');
        }
      }
      throw new Error('Build timed out. Please try downloading the Project ZIP below.');
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : 'Build failed. Try the Project ZIP option below.'
      );
    }
  };

  const handleDownloadProjectZip = async () => {
    if (zipDownloading) return;
    setZipDownloading(true);
    setDownloadError(null);
    try {
      const res = await fetch('/api/download-project-zip', { credentials: 'same-origin' });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/zip')) {
        throw new Error(`Failed to create project zip (${res.status})`);
      }
      const blob = await res.blob();
      triggerBlobSave(blob, 'FormMet-Windows-Project.zip');
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : 'Failed to download project archive.'
      );
    } finally {
      setZipDownloading(false);
    }
  };

  if (!isOpen) return null;

  const handlePrint = () => {
    onClose();
    setTimeout(() => {
      window.print();
    }, 100);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 shrink-0">
          <h2 id="export-modal-title" className="text-base font-semibold text-slate-900">
            Export Shop Fabrication Files
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          <p className="text-xs text-slate-600 leading-relaxed">
            Generate physical 1:1 templates, 2D orthographic &amp; 3D solid CAD files (AutoCAD{' '}
            <span className="font-mono font-semibold text-slate-900">.DXF</span> /{' '}
            <span className="font-mono font-semibold text-slate-900">.DWG</span>), or shop-floor coordinate tables in{' '}
            <span className="font-mono font-semibold text-slate-900">{unit}</span> units.
          </p>

          {/* Sheet Bending Exports */}
          <div className="border border-slate-200 rounded-md p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900">
                Sheet Metal Flat &amp; Formed 3D
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {sheetResult.totalFlatLength.toFixed(2)} × {sheetInput.bendWidth.toFixed(1)} {unit}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <button
                type="button"
                onClick={() => exportSheetFlatSVG(sheetInput, sheetResult, unit)}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-blue-600" />
                1:1 SVG
              </button>
              <button
                type="button"
                onClick={() => exportSheetCAD(sheetInput, sheetResult, unit, '2d', 'dxf')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                2D DXF
              </button>
              <button
                type="button"
                onClick={() => exportSheetCAD(sheetInput, sheetResult, unit, '2d', 'dwg')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                2D DWG
              </button>
              <button
                type="button"
                onClick={() => exportSheetCAD(sheetInput, sheetResult, unit, '3d', 'dxf')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
                3D DXF
              </button>
              <button
                type="button"
                onClick={() => exportSheetCAD(sheetInput, sheetResult, unit, '3d', 'dwg')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
                3D DWG
              </button>
            </div>
          </div>

          {/* Plate & Sheet Rolling Flat Template & 3D Shell Exports */}
          {rollingInput && rollingResult && (
            <div className="border border-slate-200 rounded-md p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  {rollingInput.profileType === 'cone'
                    ? 'Rolled Cone Flat Template & 3D Shell'
                    : 'Plate Rolling Flat Template & 3D Shell'}
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                  Blank {rollingResult.blankWidth.toFixed(1)} × {rollingResult.blankHeight.toFixed(1)} {unit}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => exportRollingTemplateHTML(rollingInput, rollingResult, unit)}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  1:1 Template PDF
                </button>
                <button
                  type="button"
                  onClick={() => exportRollingFlatSVG(rollingInput, rollingResult, unit)}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600" />
                  1:1 SVG
                </button>
                <button
                  type="button"
                  onClick={() => exportRollingCAD(rollingInput, rollingResult, unit, '2d', 'dxf')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                  2D DXF
                </button>
                <button
                  type="button"
                  onClick={() => exportRollingCAD(rollingInput, rollingResult, unit, '2d', 'dwg')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                  2D DWG
                </button>
                <button
                  type="button"
                  onClick={() => exportRollingCAD(rollingInput, rollingResult, unit, '3d', 'dxf')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
                  3D DXF
                </button>
                <button
                  type="button"
                  onClick={() => exportRollingCAD(rollingInput, rollingResult, unit, '3d', 'dwg')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
                  3D DWG
                </button>
                <button
                  type="button"
                  onClick={() => exportRollingCSV(rollingInput, rollingResult, unit)}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap col-span-2 sm:col-span-2"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                  Rolling Setup CSV
                </button>
              </div>
            </div>
          )}

          {/* Jaw Shrinker / Stretcher Flat Strip & 1:1 Sweep Exports */}
          {shrinkStretchInput && shrinkStretchResult && (
            <div className="border border-slate-200 rounded-md p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  Jaw Shrinker / Stretcher Blank &amp; 3D Profile
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                  Strip {shrinkStretchResult.flatStripCutLength.toFixed(1)} ×{' '}
                  {shrinkStretchResult.flatStripWidth.toFixed(1)} {unit}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportShrinkStretchTemplateHTML(
                      shrinkStretchInput,
                      shrinkStretchResult,
                      unit
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  1:1 Template PDF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportShrinkStretchFlatSVG(
                      shrinkStretchInput,
                      shrinkStretchResult,
                      unit
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600" />
                  1:1 SVG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportShrinkStretchCAD(
                      shrinkStretchInput,
                      shrinkStretchResult,
                      unit,
                      '2d',
                      'dxf'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                  2D DXF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportShrinkStretchCAD(
                      shrinkStretchInput,
                      shrinkStretchResult,
                      unit,
                      '2d',
                      'dwg'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                  2D DWG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportShrinkStretchCAD(
                      shrinkStretchInput,
                      shrinkStretchResult,
                      unit,
                      '3d',
                      'dxf'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
                  3D DXF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportShrinkStretchCAD(
                      shrinkStretchInput,
                      shrinkStretchResult,
                      unit,
                      '3d',
                      'dwg'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
                  3D DWG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportShrinkStretchCSV(
                      shrinkStretchInput,
                      shrinkStretchResult,
                      unit
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap col-span-2 sm:col-span-2"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                  Jaw Setup CSV
                </button>
              </div>
            </div>
          )}

          {/* Panel Forming (Beads, Dimples, Joggles) Exports */}
          {panelFormingInput && panelFormingResult && (
            <div className="border border-slate-200 rounded-md p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  Panel Forming Blank &amp; 3D Profile
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                  {panelFormingResult.cutWidth.toFixed(1)} ×{' '}
                  {panelFormingResult.cutLength.toFixed(1)} {unit}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportPanelFormingTemplateHTML(
                      panelFormingInput,
                      panelFormingResult,
                      unit
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  1:1 Template PDF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportPanelFormingFlatSVG(
                      panelFormingInput,
                      panelFormingResult,
                      unit
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600" />
                  1:1 SVG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportPanelFormingCAD(
                      panelFormingInput,
                      panelFormingResult,
                      unit,
                      '2d',
                      'dxf'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                  2D DXF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportPanelFormingCAD(
                      panelFormingInput,
                      panelFormingResult,
                      unit,
                      '2d',
                      'dwg'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                  2D DWG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportPanelFormingCAD(
                      panelFormingInput,
                      panelFormingResult,
                      unit,
                      '3d',
                      'dxf'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
                  3D DXF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportPanelFormingCAD(
                      panelFormingInput,
                      panelFormingResult,
                      unit,
                      '3d',
                      'dwg'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
                  3D DWG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportPanelFormingCSV(panelFormingInput, panelFormingResult, unit)
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap col-span-2 sm:col-span-2"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                  Panel Setup CSV
                </button>
              </div>
            </div>
          )}

          {/* Bracket & Gusset Designer Exports */}
          {bracketInput && bracketResult && (
            <div className="border border-slate-200 rounded-md p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  Bracket &amp; Gusset Cut Blank &amp; 3D
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                  {bracketResult.flatBlankWidth.toFixed(1)} ×{' '}
                  {bracketResult.flatBlankHeight.toFixed(1)} {unit} (Qty{' '}
                  {bracketInput.quantity})
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportBracketTemplateHTML(bracketInput, bracketResult, unit)
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  1:1 Template PDF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportBracketFlatSVG(bracketInput, bracketResult, unit)
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600" />
                  1:1 SVG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportBracketCAD(bracketInput, bracketResult, unit, '2d', 'dxf')
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                  2D DXF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportBracketCAD(bracketInput, bracketResult, unit, '2d', 'dwg')
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                  2D DWG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportBracketCAD(bracketInput, bracketResult, unit, '3d', 'dxf')
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
                  3D DXF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportBracketCAD(bracketInput, bracketResult, unit, '3d', 'dwg')
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
                  3D DWG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportBracketCSV(bracketInput, bracketResult, unit)
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap col-span-2 sm:col-span-2"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                  Bracket Cut CSV
                </button>
              </div>
            </div>
          )}

          {/* Joint Profiling Exports */}
          <div className="border border-slate-200 rounded-md p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900">
                {jointResult.dualEndEnabled
                  ? 'Dual-End Compound Brace Cope'
                  : 'Joint Cope Wrap & 3D Saddle'}
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {jointResult.dualEndEnabled
                  ? `Tip-to-Tip ${(jointResult.tipToTipLength ?? 0).toFixed(2)} ${unit} · Clock ${jointInput.endBRotationDeg ?? 0}°`
                  : `Perim ${jointResult.branchPerimeter.toFixed(2)} ${unit} · ${jointInput.intersectionAngleDeg}°`}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => exportJointTemplateSVG(jointInput, jointResult, unit)}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-blue-600" />
                1:1 Wrap SVG
              </button>
              <button
                type="button"
                onClick={() => exportJointCAD(jointInput, jointResult, unit, '2d', 'dxf')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                2D Wrap DXF
              </button>
              <button
                type="button"
                onClick={() => exportJointCAD(jointInput, jointResult, unit, '2d', 'dwg')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                2D Wrap DWG
              </button>
              <button
                type="button"
                onClick={() => exportJointCAD(jointInput, jointResult, unit, '3d', 'dxf')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
                3D Joint DXF
              </button>
              <button
                type="button"
                onClick={() => exportJointCAD(jointInput, jointResult, unit, '3d', 'dwg')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
                3D Joint DWG
              </button>
              <button
                type="button"
                onClick={() => exportJointCSV(jointInput, jointResult, unit)}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                Offsets CSV
              </button>
            </div>
          </div>

          {/* Tube Bending Exports */}
          <div className="border border-slate-200 rounded-md p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900">
                {tubeResult.fabMethod === 'preformed-weld'
                  ? 'Pre-Formed Bend Weld & 3D CAD'
                  : 'Tube Bend Routing & 3D CAD'}
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {tubeResult.fabMethod === 'preformed-weld' && tubeResult.preformedPlan
                  ? `${tubeResult.preformedPlan.stockUnitsNeeded}×${tubeResult.preformedPlan.stockAngleDeg}° bends · ${tubeResult.preformedPlan.totalWeldJoints} welds`
                  : `Cut ${tubeResult.totalCutLength.toFixed(2)} ${unit} · ${tubeResult.bends.length} bends`}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {tubeInput && (
                <>
                  <button
                    type="button"
                    onClick={() => exportTubeCAD(tubeInput, tubeResult, unit, '2d', 'dxf')}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                    2D Views DXF
                  </button>
                  <button
                    type="button"
                    onClick={() => exportTubeCAD(tubeInput, tubeResult, unit, '2d', 'dwg')}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                    2D Views DWG
                  </button>
                  <button
                    type="button"
                    onClick={() => exportTubeCAD(tubeInput, tubeResult, unit, '3d', 'dxf')}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
                    3D Tube DXF
                  </button>
                  <button
                    type="button"
                    onClick={() => exportTubeCAD(tubeInput, tubeResult, unit, '3d', 'dwg')}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
                    3D Tube DWG
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => exportTubeCSV(tubeResult, unit)}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                {tubeResult.fabMethod === 'preformed-weld'
                  ? 'Cut List CSV'
                  : 'SOB / EOB CSV'}
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5 text-blue-600" />
                Print{' '}
                {activeTab === 'joint'
                  ? 'Cope'
                  : activeTab === 'rolling'
                    ? 'Rolling'
                    : activeTab === 'shrink-stretch'
                      ? 'Shrink/Stretch'
                      : activeTab === 'panel-forming'
                        ? 'Panel'
                        : activeTab === 'brackets'
                          ? 'Bracket'
                          : activeTab === 'torque'
                            ? 'Torque'
                            : activeTab === 'welding'
                              ? 'Welding'
                              : activeTab === 'drilling'
                                ? 'Drilling'
                                : activeTab === 'wiring'
                                  ? 'Wiring'
                                  : activeTab === 'suspension'
                                    ? 'Suspension'
                                    : activeTab === 'tool-making'
                                      ? 'Tooling'
                                      : activeTab === 'tube'
                                        ? 'Tube'
                                        : activeTab === 'cage'
                                          ? 'Cage'
                                          : 'Bend'}{' '}
                Sheet
              </button>
            </div>
          </div>

          {/* Rollcage / Chassis Assembly Workbook, CAD & Master Cut List */}
          {cageInput && cageResult && (
            <div className="border border-slate-200 rounded-md p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900 truncate">
                  {cageInput.projectName}
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                  {cageResult.members.length} tubes · {cageResult.totalSticksNeeded} sticks ·{' '}
                  {formatMass(cageResult.totalWeightKg, unit, 1)}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => exportCageCAD(cageInput, cageResult, unit, '2d', 'dxf')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                  2D Views DXF
                </button>
                <button
                  type="button"
                  onClick={() => exportCageCAD(cageInput, cageResult, unit, '2d', 'dwg')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                  2D Views DWG
                </button>
                <button
                  type="button"
                  onClick={() => exportCageCAD(cageInput, cageResult, unit, '3d', 'dxf')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
                  3D Frame DXF
                </button>
                <button
                  type="button"
                  onClick={() => exportCageCAD(cageInput, cageResult, unit, '3d', 'dwg')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
                  3D Frame DWG
                </button>
                <button
                  type="button"
                  onClick={() => exportCageCutListCSV(cageInput, cageResult, unit)}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                  Master Cut CSV
                </button>
                <button
                  type="button"
                  onClick={() => exportCageWorkbookHTML(cageInput, cageResult, unit)}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Workbook (.html)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const fn = (
                      window as unknown as { __exportCage3DJpeg?: (filename?: string) => void }
                    ).__exportCage3DJpeg;
                    if (typeof fn === 'function') {
                      fn(
                        `${cageInput.projectName || 'FormMet-Rollcage'}-3D-Model.jpg`
                      );
                    }
                    onClose();
                  }}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-md cursor-pointer whitespace-nowrap shadow-xs"
                  title="Export 3D Model visual representation as JPEG (Model only, no text overlays)"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Model JPEG
                </button>
              </div>
            </div>
          )}

          {/* Tool Making (Fabrication Machines, Dies, Broaching & Clamps) Exports */}
          {toolMakingInput && toolMakingResult && (
            <div className="border border-slate-200 rounded-md p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  {toolMakingInput.toolId === 'sheet-metal-folder'
                    ? 'Tool Making: Sheet Metal Folder (Box & Pan)'
                    : toolMakingInput.toolId === 'ring-roller'
                      ? 'Tool Making: 3-Roll Ring & Tube Roller'
                      : toolMakingInput.toolId === 'english-wheel'
                        ? 'Tool Making: English Wheel Planishing Frame'
                        : toolMakingInput.toolId === 'tube-notcher'
                          ? 'Tool Making: Hole-Saw Tube Notcher'
                          : toolMakingInput.toolId === 't-slot-clamps'
                            ? 'Tool Making: T-Slot Clamps & Toe Dogs'
                            : toolMakingInput.toolId === 'broaching-guide'
                              ? 'Tool Making: Broaching & Shim Guide'
                              : toolMakingInput.toolId === 'joggling-dies'
                                ? 'Tool Making: Joggling Dies'
                                : toolMakingInput.toolId === 'bead-forming-dies'
                                  ? 'Tool Making: Bead Forming Dies'
                                  : 'Tool Making: Shrinker / Stretcher Jaws'}
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {toolMakingInput.toolId === 'sheet-metal-folder' &&
                  toolMakingResult.sheetFolderSummary
                    ? `${toolMakingResult.sheetFolderSummary.bendWidth}×${toolMakingResult.sheetFolderSummary.maxSheetThickness} ${unit} · Bow ${toolMakingResult.sheetFolderSummary.leafCenterDeflection} ${unit}`
                    : toolMakingInput.toolId === 'ring-roller' &&
                        toolMakingResult.ringRollerSummary
                      ? `Min Ring Ø${toolMakingResult.ringRollerSummary.minAchievableRingDia} ${unit} · FOS ${toolMakingResult.ringRollerSummary.shaftBendingSafety}×`
                      : toolMakingInput.toolId === 'english-wheel' &&
                          toolMakingResult.englishWheelSummary
                        ? `${toolMakingResult.englishWheelSummary.throatDepth}×${toolMakingResult.englishWheelSummary.throatHeight} ${unit} · Spread ${toolMakingResult.englishWheelSummary.frameTipDeflection} ${unit}`
                        : toolMakingInput.toolId === 'tube-notcher' &&
                            toolMakingResult.tubeNotcherSummary
                          ? `${toolMakingResult.tubeNotcherSummary.cutAngleDeg}° Swivel${
                              toolMakingResult.tubeNotcherSummary.compoundEnabled
                                ? ` + ${toolMakingResult.tubeNotcherSummary.compoundAngleDeg}° Tilt`
                                : ''
                            } · Steel ${toolMakingResult.tubeNotcherSummary.recommendedHoleSawRpmSteel} RPM`
                          : toolMakingInput.toolId === 't-slot-clamps' &&
                              toolMakingResult.tslotSummary
                            ? `${toolMakingResult.tslotSummary.studThreadLabel} · FOS ${toolMakingResult.tslotSummary.safetyFactorVsCut}×`
                            : toolMakingInput.toolId === 'broaching-guide' &&
                                toolMakingResult.broachSummary
                              ? `Pilot ${toolMakingResult.broachSummary.nearestMetricDrill} · ${toolMakingResult.broachSummary.totalPasses} passes`
                              : `${toolMakingInput.cartridgeWidth}×${toolMakingInput.cartridgeDepth} ${unit} · ${toolMakingResult.heatTreatJaw.targetHrc}`}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportToolMakingBlueprintSVG(toolMakingInput, toolMakingResult, unit)
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600" />
                  Blueprint SVG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportToolMakingDXF(toolMakingInput, toolMakingResult, unit)
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                  2D DXF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportToolMakingCSV(toolMakingInput, toolMakingResult, unit)
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                  BOM &amp; Ops CSV
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportToolMakingSheetHTML(toolMakingInput, toolMakingResult, unit)
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-700" />
                  Shop Sheet
                </button>
              </div>
            </div>
          )}

          {/* Standalone Windows Desktop Downloads */}
          {!isElectronDesktop && (
            <div className="border border-blue-200 bg-blue-50/40 rounded-md p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <MonitorDown className="w-4 h-4 text-blue-600" />
                  Windows Desktop App (Offline)
                </span>
                <span className="text-xs font-mono text-slate-500">x64</span>
              </div>
              <div className="space-y-2">
                {windowsBuilds
                  .filter((item) => item.ready)
                  .map((item) => {
                    const isThisDownloading = downloadingFile === item.filename;
                    const isBuildingThis =
                      buildState.status === 'building' && !item.ready;
                    return (
                      <button
                        key={item.filename}
                        type="button"
                        disabled={downloadingFile !== null || buildState.status === 'building'}
                        onClick={() => handleWindowsAction(item)}
                        className="w-full text-left flex items-center justify-between gap-3 px-3 py-2.5 bg-white hover:bg-blue-50 disabled:opacity-70 border border-slate-200 hover:border-blue-300 rounded-md transition-colors cursor-pointer disabled:cursor-wait"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {item.label}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {isThisDownloading
                              ? `Downloading ${item.filename}… ${downloadProgress}%`
                              : item.description}
                          </div>
                        </div>
                        <span className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded shrink-0 tabular-nums">
                          {isBuildingThis ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                          {isThisDownloading
                            ? `${downloadProgress}%`
                            : formatMB(item.sizeBytes)}
                        </span>
                      </button>
                    );
                  })}

                <button
                  type="button"
                  disabled={zipDownloading}
                  onClick={handleDownloadProjectZip}
                  className="w-full text-left flex items-center justify-between gap-3 px-3 py-2.5 bg-white hover:bg-blue-50 disabled:opacity-70 border border-slate-200 hover:border-blue-300 rounded-md transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      Windows Project Kit (.zip)
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      Extract ZIP to a local folder &amp; double-click build-windows-installer.bat
                    </div>
                  </div>
                  <span className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded shrink-0">
                    <FileArchive className="w-3.5 h-3.5" />
                    {zipDownloading ? 'Zipping…' : 'ZIP'}
                  </span>
                </button>
              </div>
              {downloadError && (
                <p className="text-xs text-red-600 font-medium">{downloadError}</p>
              )}
            </div>
          )}
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white border border-slate-300 rounded-md cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
