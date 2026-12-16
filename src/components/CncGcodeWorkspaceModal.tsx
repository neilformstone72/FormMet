import React, { useMemo, useState, useRef, useEffect } from 'react';
import {
  Check,
  Copy,
  Download,
  Flame,
  Layers,
  Play,
  RotateCcw,
  Sliders,
  Terminal,
  X,
  Zap,
} from 'lucide-react';
import { NestedSheetResult } from '../utils/sheetNestingMath';
import { UnitSystem } from '../types/engineering';
import {
  CncDialect,
  CncGcodeConfig,
  CncProcessType,
  CNC_DIALECT_PRESETS,
  createDefaultCncGcodeConfig,
  downloadCncGcode,
  generateCncGcode,
} from '../utils/cncGcodePostProcessor';
import {
  findBestCutChartEntry,
  loadShopMachineLibrary,
  SHOP_MACHINE_LIBRARY_EVENT,
  ShopCncTableProfile,
} from '../utils/shopMachineLibrary';
import { buildCncGcodeEquations } from '../utils/equationsCatalog';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

interface CncGcodeWorkspaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeSheet: NestedSheetResult;
  sheetIndex: number;
  unit: UnitSystem;
  materialName?: string;
  materialThicknessMm?: number;
}

export const CncGcodeWorkspaceModal: React.FC<CncGcodeWorkspaceModalProps> = ({
  isOpen,
  onClose,
  activeSheet,
  sheetIndex,
  unit,
  materialName = 'Mild Steel A36',
  materialThicknessMm = 3.0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [config, setConfig] = useState<CncGcodeConfig>(() =>
    createDefaultCncGcodeConfig('plasma', unit)
  );
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'preview' | 'toolpath'>('preview');
  const [shopCncTables, setShopCncTables] = useState<ShopCncTableProfile[]>(() =>
    loadShopMachineLibrary().cncTables
  );
  const [selectedTableId, setSelectedTableId] = useState<string>('');
  const [matchedChartLabel, setMatchedChartLabel] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setShopCncTables(loadShopMachineLibrary().cncTables);
    window.addEventListener(SHOP_MACHINE_LIBRARY_EVENT, sync);
    return () => window.removeEventListener(SHOP_MACHINE_LIBRARY_EVENT, sync);
  }, []);

  // Sync unit and material
  useEffect(() => {
    setConfig((prev) => ({
      ...prev,
      unit,
      materialName,
      materialThicknessMm,
    }));
  }, [unit, materialName, materialThicknessMm]);

  const applyShopCncTable = (tableId: string) => {
    setSelectedTableId(tableId);
    const table = shopCncTables.find((t) => t.id === tableId);
    if (!table) {
      setMatchedChartLabel(null);
      return;
    }
    const entry = findBestCutChartEntry(table, materialName, materialThicknessMm);
    const dialectDefaults = CNC_DIALECT_PRESETS[table.dialect];
    setConfig((prev) => ({
      ...prev,
      dialect: table.dialect,
      processType: table.processType,
      kerfWidthMm: entry ? entry.kerfWidthMm : prev.kerfWidthMm,
      cuttingFeedRateMmMin: entry ? entry.cuttingFeedRateMmMin : prev.cuttingFeedRateMmMin,
      pierceDelaySec: entry ? entry.pierceDelaySec : prev.pierceDelaySec,
      pierceHeightMm: entry ? entry.pierceHeightMm : prev.pierceHeightMm,
      cutHeightMm: entry ? entry.cutHeightMm : prev.cutHeightMm,
      enableIhs: table.enableIhs,
      smallHoleEnabled: table.smallHoleEnabled,
      smallHoleMaxDiaMm: table.smallHoleMaxDiaMm,
      smallHoleFeedPct: table.smallHoleFeedPct,
      smallHoleThcInhibit: table.smallHoleThcInhibit,
      thcOffCode: table.thcOffCode || dialectDefaults.defaultThcOffCommand,
      thcOnCode: table.thcOnCode || dialectDefaults.defaultThcOnCommand,
    }));
    setMatchedChartLabel(
      entry
        ? `Matched ${entry.materialLabel} ${entry.thicknessMm}mm (${entry.cuttingFeedRateMmMin} mm/min, kerf ${entry.kerfWidthMm}mm)`
        : 'Applied table defaults'
    );
  };

  const output = useMemo(() => {
    return generateCncGcode(activeSheet, config, sheetIndex);
  }, [activeSheet, config, sheetIndex]);

  const cncEquations = useMemo(
    () => buildCncGcodeEquations(config, output, unit),
    [config, output, unit]
  );

  // Handle Copy
  const handleCopy = () => {
    navigator.clipboard.writeText(output.gcode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // Handle Download
  const handleDownload = () => {
    const filename = `sheet_${sheetIndex + 1}_${config.processType}_${config.dialect}`;
    downloadCncGcode(output.gcode, filename, config.dialect);
  };

  // 2D Toolpath Canvas Rendering
  useEffect(() => {
    if (activeTab !== 'toolpath' || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Dimensions
    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    // Compute bounding box from parts
    let minX = 0;
    let minY = 0;
    let maxX = 500;
    let maxY = 500;

    activeSheet.placedParts.forEach((p) => {
      p.outerOutline.forEach((pt) => {
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y > maxY) maxY = pt.y;
      });
    });

    const pad = 40;
    const scaleX = (width - pad * 2) / Math.max(10, maxX - minX);
    const scaleY = (height - pad * 2) / Math.max(10, maxY - minY);
    const viewScale = Math.min(scaleX, scaleY);

    const toCanvasX = (xMm: number) => pad + (xMm - minX) * viewScale;
    const toCanvasY = (yMm: number) => height - pad - (yMm - minY) * viewScale;

    // Draw coordinate axes & grid
    ctx.strokeStyle = '#334155'; // slate-700
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(toCanvasX(minX), toCanvasY(0));
    ctx.lineTo(toCanvasX(maxX), toCanvasY(0));
    ctx.moveTo(toCanvasX(0), toCanvasY(minY));
    ctx.lineTo(toCanvasX(0), toCanvasY(maxY));
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw part outlines in background
    activeSheet.placedParts.forEach((part) => {
      if (part.outerOutline.length >= 3) {
        ctx.fillStyle = '#1e293b'; // slate-800
        ctx.strokeStyle = '#475569'; // slate-600
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        part.outerOutline.forEach((pt, i) => {
          const cx = toCanvasX(pt.x);
          const cy = toCanvasY(pt.y);
          if (i === 0) ctx.moveTo(cx, cy);
          else ctx.lineTo(cx, cy);
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Draw holes
      part.holes.forEach((h) => {
        const cx = toCanvasX(h.x);
        const cy = toCanvasY(h.y);
        const r = (h.diaMm * 0.5) * viewScale;
        ctx.fillStyle = '#0f172a'; // slate-900
        ctx.strokeStyle = '#64748b'; // slate-500
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    });

    // Render CNC toolpaths
    output.toolpaths.forEach((tp) => {
      const cx1 = toCanvasX(tp.x1);
      const cy1 = toCanvasY(tp.y1);
      const cx2 = toCanvasX(tp.x2);
      const cy2 = toCanvasY(tp.y2);

      if (tp.type === 'rapid') {
        ctx.strokeStyle = '#eab308'; // yellow-500
        ctx.lineWidth = 1.0;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(cx1, cy1);
        ctx.lineTo(cx2, cy2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (tp.type === 'lead-in') {
        // Pierce start point
        ctx.fillStyle = '#f97316'; // orange-500
        ctx.beginPath();
        ctx.arc(cx1, cy1, 3.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#d946ef'; // fuchsia-500
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(cx1, cy1);
        ctx.lineTo(cx2, cy2);
        ctx.stroke();
      } else if (tp.type === 'lead-out') {
        ctx.strokeStyle = '#38bdf8'; // sky-400
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx1, cy1);
        ctx.lineTo(cx2, cy2);
        ctx.stroke();
      } else if (tp.type === 'tab') {
        ctx.strokeStyle = '#06b6d4'; // cyan-500
        ctx.lineWidth = 3.2;
        ctx.setLineDash([4, 2]);
        ctx.beginPath();
        ctx.moveTo(cx1, cy1);
        ctx.lineTo(cx2, cy2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (tp.type === 'cut') {
        ctx.strokeStyle = '#10b981'; // emerald-500
        ctx.lineWidth = 2.0;
        if (tp.isArc && tp.arcI !== undefined) {
          // Circular hole
          const radius = Math.abs(tp.arcI) * viewScale;
          ctx.beginPath();
          ctx.arc(cx1 + tp.arcI * viewScale, cy1, radius, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(cx1, cy1);
          ctx.lineTo(cx2, cy2);
          ctx.stroke();
        }
      }
    });

    // Draw origin datum indicator
    const oX = toCanvasX(0);
    const oY = toCanvasY(0);
    ctx.fillStyle = '#ef4444'; // red-500
    ctx.beginPath();
    ctx.arc(oX, oY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '10px monospace';
    ctx.fillStyle = '#ef4444';
    ctx.fillText('X0 Y0 Datum', oX + 8, oY + 4);
  }, [output, activeTab, activeSheet]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-6xl rounded-xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden text-slate-100">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-orange-500/10 text-orange-400 border border-orange-500/20">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-white">
                  CNC Plasma / Laser G-Code Post-Processor
                </h2>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  Sheet #{sheetIndex + 1}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {CNC_DIALECT_PRESETS[config.dialect].name} · {activeSheet.placedParts.length} parts placed
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Telemetry Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-4 bg-slate-950/60 border-b border-slate-800 text-xs">
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5">
            <div className="text-[10px] text-slate-400 uppercase font-mono">Job Cycle Time</div>
            <div className="text-lg font-mono font-bold text-amber-400 mt-0.5">
              {output.totalJobTimeMinutes} <span className="text-xs font-normal text-slate-400">min</span>
            </div>
            <div className="text-[10px] text-slate-500 font-mono">
              Torch: {output.torchOnTimeMinutes}m · Rapid: {output.rapidTimeMinutes}m
            </div>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5">
            <div className="text-[10px] text-slate-400 uppercase font-mono">Total Pierces</div>
            <div className="text-lg font-mono font-bold text-orange-400 mt-0.5">
              {output.totalPierceCount}
            </div>
            <div className="text-[10px] text-slate-500 font-mono">
              {config.pierceDelaySec}s dwell per pierce
            </div>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5">
            <div className="text-[10px] text-slate-400 uppercase font-mono">Cutting Path</div>
            <div className="text-lg font-mono font-bold text-emerald-400 mt-0.5">
              {unit === 'in' ? (output.totalCutDistanceMm / 25.4).toFixed(1) : output.totalCutDistanceMm}
              <span className="text-xs font-normal text-slate-400 ml-1">{unit}</span>
            </div>
            <div className="text-[10px] text-slate-500 font-mono">
              @{' '}
              {unit === 'in'
                ? `${Math.round(config.cuttingFeedRateMmMin / 25.4)} IPM`
                : `${Math.round(config.cuttingFeedRateMmMin)} mm/min`}
            </div>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5">
            <div className="text-[10px] text-slate-400 uppercase font-mono">Rapid Transit</div>
            <div className="text-lg font-mono font-bold text-slate-300 mt-0.5">
              {unit === 'in' ? (output.totalRapidDistanceMm / 25.4).toFixed(1) : output.totalRapidDistanceMm}
              <span className="text-xs font-normal text-slate-400 ml-1">{unit}</span>
            </div>
            <div className="text-[10px] text-slate-500 font-mono">
              Safe Z:{' '}
              {unit === 'in'
                ? `${(config.safeZMm / 25.4).toFixed(3)} in`
                : `${config.safeZMm.toFixed(1)} mm`}
            </div>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5 col-span-2 sm:col-span-1">
            <div className="text-[10px] text-slate-400 uppercase font-mono">G-Code Lines</div>
            <div className="text-lg font-mono font-bold text-blue-400 mt-0.5">
              {output.linesCount}
            </div>
            <div className="text-[10px] text-slate-500 font-mono">
              Ext: {CNC_DIALECT_PRESETS[config.dialect].fileExtension}
            </div>
          </div>
        </div>

        {/* Workspace Body: Controls on Left, Visualizer / Code on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-0 overflow-hidden">
          {/* Settings Sidebar */}
          <div className="lg:col-span-4 p-4 space-y-4 border-r border-slate-800 overflow-y-auto bg-slate-900/60 text-xs">
            {/* Shop CNC Table Cut Chart Profile Selector */}
            <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 space-y-1.5">
              <label className="block text-[11px] font-semibold text-orange-300">
                Shop CNC Table Cut Chart
              </label>
              <select
                value={selectedTableId}
                onChange={(e) => applyShopCncTable(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-md px-2 py-1.5 text-white text-xs"
              >
                <option value="">Manual Post Settings</option>
                {shopCncTables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.processType})
                  </option>
                ))}
              </select>
              {matchedChartLabel && (
                <div className="text-[10px] font-mono text-emerald-400 leading-tight">
                  {matchedChartLabel}
                </div>
              )}
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">CNC Controller Dialect</label>
              <select
                value={config.dialect}
                onChange={(e) => {
                  const nextDialect = e.target.value as CncDialect;
                  const preset = CNC_DIALECT_PRESETS[nextDialect];
                  setConfig({
                    ...config,
                    dialect: nextDialect,
                    thcOffCode: preset.defaultThcOffCommand,
                    thcOnCode: preset.defaultThcOnCommand,
                  });
                }}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs focus:ring-1 focus:ring-orange-500"
              >
                {Object.entries(CNC_DIALECT_PRESETS).map(([id, p]) => (
                  <option key={id} value={id}>
                    {p.name} ({p.fileExtension})
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-slate-400 mt-1 leading-tight">
                {CNC_DIALECT_PRESETS[config.dialect].description}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Process Type</label>
                <select
                  value={config.processType}
                  onChange={(e) => {
                    const proc = e.target.value as CncProcessType;
                    setConfig((prev) => ({
                      ...prev,
                      processType: proc,
                      kerfWidthMm: proc === 'plasma' ? 1.4 : proc === 'laser' ? 0.2 : 0.8,
                      pierceDelaySec: proc === 'plasma' ? 0.6 : 0.1,
                      autoSwirlDirection: proc === 'plasma',
                      enableIhs: proc === 'plasma',
                    }));
                  }}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                >
                  <option value="plasma">Air / O2 Plasma</option>
                  <option value="laser">Fiber / CO2 Laser</option>
                  <option value="waterjet">Abrasive Waterjet</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Kerf Compensation</label>
                <select
                  value={config.kerfMode}
                  onChange={(e) =>
                    setConfig({ ...config, kerfMode: e.target.value as CncGcodeConfig['kerfMode'] })
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                >
                  <option value="cam-offset">CAM Pre-Offset (G40)</option>
                  <option value="g41-controller">G41/G42 Controller</option>
                  <option value="centerline">Centerline (No Kerf)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Cut Feed ({unit === 'in' ? 'IPM' : 'mm/min'})
                </label>
                <input
                  type="number"
                  min={unit === 'in' ? 5 : 100}
                  step={unit === 'in' ? 5 : 50}
                  value={
                    unit === 'in'
                      ? Math.round(config.cuttingFeedRateMmMin / 25.4)
                      : Math.round(config.cuttingFeedRateMmMin)
                  }
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!Number.isFinite(val) || val <= 0) return;
                    setConfig({
                      ...config,
                      cuttingFeedRateMmMin: unit === 'in' ? val * 25.4 : val,
                    });
                  }}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Pierce Delay (sec)</label>
                <input
                  type="number"
                  min={0}
                  max={10}
                  step={0.1}
                  value={config.pierceDelaySec}
                  onChange={(e) =>
                    setConfig({ ...config, pierceDelaySec: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Safe Z ({unit})</label>
                <input
                  type="number"
                  min={unit === 'in' ? 0.2 : 5}
                  step={unit === 'in' ? 0.05 : 1}
                  value={
                    unit === 'in'
                      ? Number((config.safeZMm / 25.4).toFixed(3))
                      : Number(config.safeZMm.toFixed(2))
                  }
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!Number.isFinite(val)) return;
                    const mm = unit === 'in' ? val * 25.4 : val;
                    setConfig({ ...config, safeZMm: Math.max(5, mm) });
                  }}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-white font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-medium mb-1">Pierce Z ({unit})</label>
                <input
                  type="number"
                  min={unit === 'in' ? 0.02 : 0.5}
                  step={unit === 'in' ? 0.01 : 0.25}
                  value={
                    unit === 'in'
                      ? Number((config.pierceHeightMm / 25.4).toFixed(3))
                      : Number(config.pierceHeightMm.toFixed(2))
                  }
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!Number.isFinite(val)) return;
                    const mm = unit === 'in' ? val * 25.4 : val;
                    setConfig({ ...config, pierceHeightMm: Math.max(0.5, mm) });
                  }}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-white font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-medium mb-1">Cut Z ({unit})</label>
                <input
                  type="number"
                  min={unit === 'in' ? 0.01 : 0.2}
                  step={unit === 'in' ? 0.01 : 0.25}
                  value={
                    unit === 'in'
                      ? Number((config.cutHeightMm / 25.4).toFixed(3))
                      : Number(config.cutHeightMm.toFixed(2))
                  }
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!Number.isFinite(val)) return;
                    const mm = unit === 'in' ? val * 25.4 : val;
                    setConfig({ ...config, cutHeightMm: Math.max(0.2, mm) });
                  }}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-white font-mono text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Lead-In ({unit})</label>
                <input
                  type="number"
                  min={0}
                  step={unit === 'in' ? 0.02 : 0.5}
                  value={
                    unit === 'in'
                      ? Number((config.leadInLengthMm / 25.4).toFixed(3))
                      : Number(config.leadInLengthMm.toFixed(2))
                  }
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!Number.isFinite(val)) return;
                    const mm = unit === 'in' ? val * 25.4 : val;
                    setConfig({ ...config, leadInLengthMm: Math.max(0, mm) });
                  }}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-medium mb-1">Lead-Out ({unit})</label>
                <input
                  type="number"
                  min={0}
                  step={unit === 'in' ? 0.02 : 0.5}
                  value={
                    unit === 'in'
                      ? Number((config.leadOutLengthMm / 25.4).toFixed(3))
                      : Number(config.leadOutLengthMm.toFixed(2))
                  }
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!Number.isFinite(val)) return;
                    const mm = unit === 'in' ? val * 25.4 : val;
                    setConfig({ ...config, leadOutLengthMm: Math.max(0, mm) });
                  }}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={config.enableIhs}
                  onChange={(e) => setConfig({ ...config, enableIhs: e.target.checked })}
                  className="accent-orange-500 rounded"
                />
                <span>Initial Height Sensing (IHS Touch-Off)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={config.autoSwirlDirection}
                  onChange={(e) => setConfig({ ...config, autoSwirlDirection: e.target.checked })}
                  className="accent-orange-500 rounded"
                />
                <span>Auto Swirl Direction (CW Outer, CCW Holes)</span>
              </label>
            </div>

            {/* Small-Hole Slowdown & THC Inhibit */}
            <div className="pt-2.5 border-t border-slate-800 space-y-2">
              <label className="flex items-center justify-between cursor-pointer text-slate-200 font-medium">
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(config.smallHoleEnabled)}
                    onChange={(e) => setConfig({ ...config, smallHoleEnabled: e.target.checked })}
                    className="accent-orange-500 rounded"
                  />
                  Small-Hole Slowdown &amp; THC Lock
                </span>
                {output.smallHolesSlowedCount > 0 && (
                  <span className="text-[10px] font-mono text-amber-400">
                    {output.smallHolesSlowedCount} hole(s)
                  </span>
                )}
              </label>
              {config.smallHoleEnabled && (
                <div className="space-y-2 pl-5">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-0.5">
                        Max Hole Ø ({unit})
                      </label>
                      <input
                        type="number"
                        min={unit === 'in' ? 0.1 : 3}
                        step={unit === 'in' ? 0.05 : 1}
                        value={
                          unit === 'in'
                            ? Number(((config.smallHoleMaxDiaMm ?? 25) / 25.4).toFixed(3))
                            : Number((config.smallHoleMaxDiaMm ?? 25).toFixed(1))
                        }
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (!Number.isFinite(v) || v <= 0) return;
                          setConfig({ ...config, smallHoleMaxDiaMm: unit === 'in' ? v * 25.4 : v });
                        }}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white font-mono text-[11px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-0.5">
                        Feed Rate (%)
                      </label>
                      <input
                        type="number"
                        min={20}
                        max={100}
                        step={5}
                        value={config.smallHoleFeedPct ?? 60}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            smallHoleFeedPct: Math.max(20, Math.min(100, Number(e.target.value) || 60)),
                          })
                        }
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white font-mono text-[11px]"
                      />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer text-[11px] text-slate-300">
                    <input
                      type="checkbox"
                      checked={Boolean(config.smallHoleThcInhibit)}
                      onChange={(e) =>
                        setConfig({ ...config, smallHoleThcInhibit: e.target.checked })
                      }
                      className="accent-orange-500 rounded"
                    />
                    <span>Emit THC Inhibit M-Codes on small holes</span>
                  </label>
                  {config.smallHoleThcInhibit && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-0.5">THC Off Code</label>
                        <input
                          type="text"
                          value={config.thcOffCode ?? ''}
                          onChange={(e) => setConfig({ ...config, thcOffCode: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-amber-300 font-mono text-[11px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-0.5">THC On Code</label>
                        <input
                          type="text"
                          value={config.thcOnCode ?? ''}
                          onChange={(e) => setConfig({ ...config, thcOnCode: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-emerald-300 font-mono text-[11px]"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Micro-Tabs / Part Retention Bridges */}
            <div className="pt-2.5 border-t border-slate-800 space-y-2">
              <label className="flex items-center justify-between cursor-pointer text-slate-200 font-medium">
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(config.microTabsEnabled)}
                    onChange={(e) => setConfig({ ...config, microTabsEnabled: e.target.checked })}
                    className="accent-cyan-500 rounded"
                  />
                  Micro-Tabs / Tip-Up Bridges
                </span>
                {output.microTabsInsertedCount > 0 && (
                  <span className="text-[10px] font-mono text-cyan-400">
                    {output.microTabsInsertedCount} tab(s)
                  </span>
                )}
              </label>
              {config.microTabsEnabled && (
                <div className="grid grid-cols-3 gap-1.5 pl-5">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">
                      Tab W ({unit})
                    </label>
                    <input
                      type="number"
                      min={unit === 'in' ? 0.03 : 0.8}
                      step={unit === 'in' ? 0.01 : 0.5}
                      value={
                        unit === 'in'
                          ? Number(((config.microTabWidthMm ?? 2.5) / 25.4).toFixed(3))
                          : Number((config.microTabWidthMm ?? 2.5).toFixed(1))
                      }
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (!Number.isFinite(v) || v <= 0) return;
                        setConfig({ ...config, microTabWidthMm: unit === 'in' ? v * 25.4 : v });
                      }}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-1.5 py-1 text-white font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">Tabs / Part</label>
                    <select
                      value={config.microTabCount ?? 1}
                      onChange={(e) =>
                        setConfig({ ...config, microTabCount: Number(e.target.value) === 2 ? 2 : 1 })
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded px-1.5 py-1 text-white font-mono text-[11px]"
                    >
                      <option value={1}>1 (0 extra pierce)</option>
                      <option value={2}>2 (Opposing)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">
                      Max Dim ({unit})
                    </label>
                    <input
                      type="number"
                      min={unit === 'in' ? 1 : 25}
                      step={unit === 'in' ? 0.5 : 10}
                      value={
                        unit === 'in'
                          ? Number(((config.microTabMaxPartDimMm ?? 150) / 25.4).toFixed(1))
                          : Math.round(config.microTabMaxPartDimMm ?? 150)
                      }
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (!Number.isFinite(v) || v <= 0) return;
                        setConfig({
                          ...config,
                          microTabMaxPartDimMm: unit === 'in' ? v * 25.4 : v,
                        });
                      }}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-1.5 py-1 text-white font-mono text-[11px]"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Common-Line Cutting */}
            <div className="pt-2.5 border-t border-slate-800 space-y-1">
              <label className="flex items-center justify-between cursor-pointer text-slate-200 font-medium">
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(config.commonLineCutting)}
                    onChange={(e) => setConfig({ ...config, commonLineCutting: e.target.checked })}
                    className="accent-emerald-500 rounded"
                  />
                  Common-Line Cutting (Deduplicate Shared Edges)
                </span>
              </label>
              {config.commonLineCutting && (
                <div className="pl-5 text-[10px] font-mono text-emerald-400">
                  {output.commonLineEdgesMerged > 0
                    ? `Merged ${output.commonLineEdgesMerged} shared edge(s) · Saved ${
                        unit === 'in'
                          ? `${(output.commonLineSavedCutMm / 25.4).toFixed(2)} in`
                          : `${output.commonLineSavedCutMm.toFixed(1)} mm`
                      }`
                    : 'No adjacent edges within kerf + 0.5 mm tolerance on this sheet'}
                </div>
              )}
            </div>
          </div>

          {/* Right Pane: G-code vs Toolpath Inspector */}
          <div className="lg:col-span-8 flex flex-col min-h-0 bg-slate-950">
            {/* View Sub-tabs */}
            <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800 bg-slate-900/40">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    activeTab === 'preview'
                      ? 'bg-orange-500 text-white font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Terminal className="w-3.5 h-3.5" />
                  G-Code Preview
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('toolpath')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    activeTab === 'toolpath'
                      ? 'bg-orange-500 text-white font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Play className="w-3.5 h-3.5" />
                  2D Toolpath &amp; Rapid Motion
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied!' : 'Copy Code'}
                </button>

                <button
                  type="button"
                  onClick={handleDownload}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-orange-600 hover:bg-orange-500 text-white shadow-xs transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download {CNC_DIALECT_PRESETS[config.dialect].fileExtension}
                </button>
              </div>
            </div>

            {/* Content Body */}
            <div className="flex-1 min-h-0 overflow-hidden relative">
              {activeTab === 'preview' ? (
                <div className="h-full overflow-y-auto p-4 font-mono text-[11px] leading-relaxed text-slate-300 select-text">
                  <pre className="whitespace-pre">{output.gcode}</pre>
                </div>
              ) : (
                <div className="h-full flex flex-col p-4 bg-slate-950">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono mb-2">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Cut Path
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-fuchsia-500" /> Lead-In
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-orange-500" /> Pierce
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-yellow-500" /> Rapid
                      </span>
                      {output.microTabsInsertedCount > 0 && (
                        <span className="flex items-center gap-1.5 text-cyan-300">
                          <span className="w-2.5 h-2.5 rounded-full bg-cyan-500" /> Micro-Tab
                        </span>
                      )}
                    </div>
                    <span>CW Outer / CCW Hole Swirl Enforced</span>
                  </div>
                  <div className="flex-1 min-h-0 rounded-lg border border-slate-800 bg-slate-900/90 overflow-hidden flex items-center justify-center">
                    <canvas
                      ref={canvasRef}
                      width={780}
                      height={460}
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>
              )}
            </div>
            {/* Live Equations & Standards Drawer */}
            <div className="p-2.5 border-t border-slate-800 bg-slate-950">
              <EquationsVerifierDrawer
                title="CNC Post-Processor Equations & Standards"
                subtitle="Kerf compensation, small-hole feed, cycle time & common-line savings"
                equations={cncEquations}
                theme="dark"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
