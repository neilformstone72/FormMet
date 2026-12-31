import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookCheck,
  Compass,
  Download,
  FileArchive,
  HardDrive,
  Info,
  Loader2,
  MonitorDown,
  Wrench,
  X,
} from 'lucide-react';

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

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose }) => {
  const [windowsBuilds, setWindowsBuilds] = useState<WindowsArtifact[]>([
    {
      filename: 'FormMet-Portable-1.3.0-x64.exe',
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
  const [zipProgress, setZipProgress] = useState<number>(0);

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
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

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
    setZipProgress(0);
    setDownloadError(null);
    try {
      const prepRes = await fetch('/api/download-project-zip?prepare=1', {
        credentials: 'same-origin',
      });
      if (!prepRes.ok) {
        throw new Error(`Failed to prepare project zip (${prepRes.status})`);
      }
      const prep = (await prepRes.json()) as {
        zipId?: string;
        sizeBytes?: number;
        filename?: string;
      };
      if (!prep.zipId || !prep.sizeBytes || prep.sizeBytes <= 0) {
        throw new Error('Server returned an invalid project zip descriptor.');
      }

      // Download in 8 MB chunks so archives over 32 MB bypass reverse-proxy single-response limits
      const CHUNK_SIZE = 8 * 1024 * 1024;
      const chunks: ArrayBuffer[] = [];
      let offset = 0;

      while (offset < prep.sizeBytes) {
        const length = Math.min(CHUNK_SIZE, prep.sizeBytes - offset);
        const url = `/api/download-project-zip?zipId=${encodeURIComponent(prep.zipId)}&offset=${offset}&length=${length}`;
        const chunkRes = await fetch(url, { credentials: 'same-origin' });
        const contentType = chunkRes.headers.get('content-type') || '';
        if (!chunkRes.ok || !contentType.includes('application/octet-stream')) {
          throw new Error(`Failed to download project zip chunk (${chunkRes.status})`);
        }
        const buf = await chunkRes.arrayBuffer();
        if (buf.byteLength !== length) {
          throw new Error(`Incomplete zip chunk (${buf.byteLength} of ${length} bytes)`);
        }
        chunks.push(buf);
        offset += buf.byteLength;
        setZipProgress(Math.round((offset / prep.sizeBytes) * 100));
      }

      const blob = new Blob(chunks, { type: 'application/zip' });
      if (blob.size !== prep.sizeBytes) {
        throw new Error(`Project zip size mismatch (${blob.size} of ${prep.sizeBytes} bytes)`);
      }
      triggerBlobSave(blob, prep.filename || 'FormMet-Windows-Project.zip');
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : 'Failed to download project archive.'
      );
    } finally {
      setZipDownloading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-blue-600 shrink-0" />
            <h2 id="about-modal-title" className="text-base font-semibold text-slate-900">
              About FormMetal &amp; Engineering Disclaimer
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close about dialog"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 space-y-4 overflow-y-auto text-xs text-slate-700 leading-relaxed">
          {/* Software Summary */}
          <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-bold text-slate-900">
                FormMetal - Metal Fabrication &amp; Motorsport Suite
              </div>
              <span className="text-[11px] font-mono tabular-nums text-slate-600">
                v1.3.0 · Metric (mm / kg) &amp; Imperial (in / lb)
              </span>
            </div>
            <p className="text-slate-600">
              FormMetal is an integrated workshop calculation, 2D/3D CAD export, and chassis
              fabrication suite designed for sheet-metal fabricators, rollcage builders,
              race/rally mechanics, and motorsport engineers.
            </p>
          </div>

          {/* Module Overview Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="border border-slate-200 rounded-md p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <Wrench className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                Sheet, Coachbuilding &amp; Hydroforming
              </div>
              <p className="text-[11.5px] text-slate-600">
                DIN 6935 bend allowance &amp; K-factor deduction, 3-roll cones, shrink/stretch
                flanges, English wheel compound curves, hems, seams &amp; shear-grind punch dies,
                DIY hydroforming (exhaust cones, pillow domes &amp; cavity dies), festive metalcraft,
                and gusseted brackets with 1:1 templates &amp; DXF/DWG export.
              </p>
            </div>

            <div className="border border-slate-200 rounded-md p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <Compass className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                Tube, Coping, Cage &amp; Vehicle Systems
              </div>
              <p className="text-[11.5px] text-slate-600">
                Rotary-draw tube bending with CLR &amp; springback compensation, compound dual-end
                joint notching wraps, 3D multi-member rollcage BOMs, gearbox ratios &amp; tractive
                curves, and suspension travel/bind, bump steer, and anti-squat/anti-dive analysis.
              </p>
            </div>

            <div className="border border-slate-200 rounded-md p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <BookCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                Geometry, Tooling, Drilling, Lathe &amp; Wiring
              </div>
              <p className="text-[11.5px] text-slate-600">
                Shop geometry &amp; layout (3-point circles, trilateration, diagonal rule, tube
                reverse-engineering); drill sharpening jig &amp; chain drilling advisor; drill
                RPM/tap charts; lathe turning &amp; custom dies; MIG/TIG welding; fastener torque;
                and vehicle wiring loom specs.
              </p>
            </div>

            <div className="border border-slate-200 rounded-md p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <HardDrive className="w-3.5 h-3.5 text-slate-700 shrink-0" />
                Local Data &amp; Project Portability
              </div>
              <p className="text-[11.5px] text-slate-600">
                All workspace models and saved projects are stored locally in your browser&apos;s
                storage. Use the <span className="font-semibold text-slate-800">Projects</span>{' '}
                library to export or import <span className="font-mono">.formmet.json</span>{' '}
                backups across devices.
              </p>
            </div>
          </div>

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
                  <span className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded shrink-0 tabular-nums">
                    <FileArchive className="w-3.5 h-3.5" />
                    {zipDownloading
                      ? zipProgress > 0
                        ? `${zipProgress}%`
                        : 'Preparing…'
                      : 'ZIP'}
                  </span>
                </button>
              </div>
              {downloadError && (
                <p className="text-xs text-red-600 font-medium">{downloadError}</p>
              )}
            </div>
          )}

          {/* Engineering & Safety Disclaimer */}
          <div className="bg-amber-50 border border-amber-300 rounded-md p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-950">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              Engineering, Fabrication &amp; Safety Disclaimer
            </div>
            <ul className="list-disc pl-4 space-y-1.5 text-[11.5px] text-amber-950">
              <li>
                <strong>Design Aid Only:</strong> All calculations, flat-pattern templates, CAD
                exports, torque figures, wiring gauge recommendations, and suspension kinematic
                outputs are provided for general engineering estimation and workshop planning.
              </li>
              <li>
                <strong>Test on Scrap Coupons First:</strong> Sheet springback, press-brake V-die
                wear, tube wall thinning, and notcher clearances vary by material batch and
                machine setup. Always perform a test bend or test cut before committing final stock.
              </li>
              <li>
                <strong>Safety-Critical Systems &amp; Homologation:</strong> Rollcages, chassis
                structures, steering and suspension linkages, braking systems, and high-current
                vehicle wiring directly affect occupant safety. Verify final designs against
                applicable sanctioning-body rules (FIA Appendix J, Motorsport UK, SCCA, NASA, or
                local road-registration standards) and have critical welds and geometry inspected by
                a qualified engineer or scrutineer.
              </li>
              <li>
                <strong>No Warranty:</strong> This software is provided &ldquo;as is&rdquo; without
                warranty of any kind, express or implied. The user assumes full responsibility for
                verifying all dimensions, tolerances, material selections, and physical fabrication
                outcomes.
              </li>
            </ul>
          </div>

          <p className="text-center text-xs font-medium text-slate-700 pt-1">
            Have Fun &amp; Be Inspired - Neil Formstone
          </p>
          <p className="text-center text-xs text-slate-600">
            This is free software. If you find it useful and would like to say thanks, please consider making a donation to the ME Association (UK) in lieu of payment.
            <a
              href="https://meassociation.org.uk/donate/"
              target="_blank"
              rel="noopener noreferrer"
              className="block mt-1 text-blue-600 hover:text-blue-700 underline font-medium"
            >
              https://meassociation.org.uk/donate/
            </a>
          </p>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-slate-200 bg-slate-50 shrink-0">
          <span className="text-[11px] font-mono text-slate-500">
            FormMetal · Metal Fabrication &amp; Motorsport Suite
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
