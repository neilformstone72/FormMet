import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Download,
  FilePlus2,
  Flame,
  FolderSync,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from '../utils/engineeringRefMath';
import { fmtMass } from '../utils/raceRallyRefMath';
import {
  autoCollectSavedWorkshopFabPartsToSheetNest,
  createDefaultSheetNestConfig,
  KerfCompensationMode,
  loadSheetNestConfig,
  pushQuoteItemsToEstimator,
  saveSheetNestConfig,
  SheetNestConfig,
  SheetNestPart,
} from '../utils/workshopBridge';
import {
  calculateSheetNesting,
  SHEET_SIZE_PRESETS,
} from '../utils/sheetNestingMath';
import {
  exportSheetNestAI,
  exportSheetNestDXF,
  exportSheetNestPDF,
} from '../utils/sheetNestingExporters';
import { exportNestedPartTemplatePDF } from '../utils/templatePdfExporters';
import {
  addShopSheetRemnant,
  findBestCutChartEntry,
  loadShopMachineLibrary,
  SHOP_MACHINE_LIBRARY_EVENT,
  ShopMachineLibrary,
} from '../utils/shopMachineLibrary';
import { CncGcodeWorkspaceModal } from './CncGcodeWorkspaceModal';

interface SheetNestingPanelProps {
  unit: UnitSystem;
}

const PART_COLORS = [
  '#2563eb',
  '#0d9488',
  '#d97706',
  '#7c3aed',
  '#e11d48',
  '#0284c7',
  '#059669',
];

export const SheetNestingPanel: React.FC<SheetNestingPanelProps> = ({ unit }) => {
  const [config, setConfig] = useState<SheetNestConfig>(loadSheetNestConfig);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [quoteSentFlash, setQuoteSentFlash] = useState(false);
  const [remnantSavedFlash, setRemnantSavedFlash] = useState(false);
  const [collectNotice, setCollectNotice] = useState<string | null>(null);
  const [showCncGcodeModal, setShowCncGcodeModal] = useState(false);
  const [shopLib, setShopLib] = useState<ShopMachineLibrary>(loadShopMachineLibrary);

  // Quick custom rectangular / gusset part composer
  const [customName, setCustomName] = useState('Chassis Skid Plate');
  const [customW, setCustomW] = useState(240);
  const [customH, setCustomH] = useState(140);
  const [customQty, setCustomQty] = useState(2);

  useEffect(() => {
    saveSheetNestConfig(config);
  }, [config]);

  useEffect(() => {
    const refresh = () => {
      setConfig(loadSheetNestConfig());
    };
    const refreshShop = () => {
      setShopLib(loadShopMachineLibrary());
    };
    window.addEventListener('formmet:sheet-nest-updated', refresh);
    window.addEventListener(SHOP_MACHINE_LIBRARY_EVENT, refreshShop);
    return () => {
      window.removeEventListener('formmet:sheet-nest-updated', refresh);
      window.removeEventListener(SHOP_MACHINE_LIBRARY_EVENT, refreshShop);
    };
  }, []);

  const result = useMemo(() => calculateSheetNesting(config), [config]);

  useEffect(() => {
    if (activeSheetIdx >= result.sheets.length) {
      setActiveSheetIdx(0);
    }
  }, [activeSheetIdx, result.sheets.length]);

  const activeSheet = result.sheets[activeSheetIdx] ?? result.sheets[0];
  const compMode: KerfCompensationMode = config.kerfCompensationMode ?? 'centerline-offset';
  const includeLeadIns = config.includeLeadIns ?? true;
  const leadInLengthMm = config.leadInLengthMm ?? 4.0;
  const pairGussets = config.pairGussets ?? true;
  const cuttingSpeedMmMin = config.cuttingSpeedMmMin ?? 1800;

  const updatePartQty = (id: string, qty: number) => {
    setConfig((prev) => ({
      ...prev,
      parts: prev.parts.map((p) => (p.id === id ? { ...p, qty: Math.max(0, qty) } : p)),
    }));
  };

  const removePart = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      parts: prev.parts.filter((p) => p.id !== id),
    }));
  };

  const handleAutoCollect = () => {
    const res = autoCollectSavedWorkshopFabPartsToSheetNest();
    setConfig(res.config);
    setCollectNotice(
      res.addedCount > 0
        ? `Added ${res.addedCount} saved fab part(s)`
        : 'Saved fab parts already queued'
    );
    setTimeout(() => setCollectNotice(null), 2600);
  };

  const addCustomPart = () => {
    const w = Math.max(15, customW || 100);
    const h = Math.max(15, customH || 100);
    const newPart: SheetNestPart = {
      id: `custom_${Date.now().toString(36)}`,
      sourceTool: 'Custom Plate',
      name: customName.trim() || `Plate ${w}×${h}`,
      qty: Math.max(1, Math.round(customQty || 1)),
      widthMm: w,
      heightMm: h,
      thicknessMm: config.thicknessMm,
      materialLabel: config.materialLabel,
      outerOutline: [
        { x: 0, y: 0 },
        { x: w, y: 0 },
        { x: w, y: h },
        { x: 0, y: h },
      ],
      holes: [],
      bendLines: [],
    };
    setConfig((prev) => ({ ...prev, parts: [...prev.parts, newPart] }));
  };

  const partColorMap = useMemo(() => {
    const map = new Map<string, string>();
    config.parts.forEach((p, idx) => {
      map.set(p.id, PART_COLORS[idx % PART_COLORS.length]);
    });
    return map;
  }, [config.parts]);

  // SVG viewport for active sheet
  const svgW = 520;
  const svgH = 380;
  const pad = 22;
  const sc = Math.min(
    (svgW - pad * 2) / Math.max(100, config.sheetWidthMm),
    (svgH - pad * 2) / Math.max(100, config.sheetHeightMm)
  );
  const drawW = config.sheetWidthMm * sc;
  const drawH = config.sheetHeightMm * sc;
  const ox = (svgW - drawW) / 2;
  const oy = (svgH - drawH) / 2;
  const mx = (x: number) => ox + x * sc;
  const my = (y: number) => oy + (config.sheetHeightMm - y) * sc;

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-slate-700 mr-1">Sheet Stock Presets:</span>
          {SHEET_SIZE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() =>
                setConfig((prev) => ({
                  ...prev,
                  sheetWidthMm: preset.widthMm,
                  sheetHeightMm: preset.heightMm,
                }))
              }
              className={`px-2 py-1 text-[11px] font-medium rounded border cursor-pointer ${
                config.sheetWidthMm === preset.widthMm && config.sheetHeightMm === preset.heightMm
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50'
              }`}
            >
              {preset.widthMm}×{preset.heightMm}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleAutoCollect}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer"
            title="Collect active saved Gusset and Square-to-Round blanks into this nest queue"
          >
            <FolderSync className="w-3.5 h-3.5" />
            {collectNotice ?? 'Auto-Collect Fab Parts'}
          </button>
          <button
            type="button"
            onClick={() => setConfig(createDefaultSheetNestConfig())}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-50 border border-slate-300 rounded cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Queue
          </button>
        </div>
      </div>

      {/* Shop CNC Cut Chart & Saved Remnant Quick-Load Bar */}
      {(shopLib.cncTables.length > 0 || shopLib.remnants.length > 0) && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex flex-wrap items-center gap-3 text-xs">
          {shopLib.cncTables.length > 0 && (
            <label className="inline-flex items-center gap-1.5">
              <span className="font-semibold text-slate-700">Shop CNC Table:</span>
              <select
                defaultValue=""
                onChange={(e) => {
                  const table = shopLib.cncTables.find((t) => t.id === e.target.value);
                  if (!table) return;
                  const entry = findBestCutChartEntry(table, config.materialLabel, config.thicknessMm);
                  setConfig((prev) => ({
                    ...prev,
                    kerfMm: entry ? entry.kerfWidthMm : prev.kerfMm,
                    cuttingSpeedMmMin: entry ? entry.cuttingFeedRateMmMin : prev.cuttingSpeedMmMin,
                  }));
                }}
                className="rounded border border-slate-300 bg-white px-2 py-1 text-xs"
              >
                <option value="">Apply kerf &amp; feed from cut chart…</option>
                {shopLib.cncTables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.tableWidthMm}×{t.tableHeightMm}mm)
                  </option>
                ))}
              </select>
            </label>
          )}
          {shopLib.remnants.length > 0 && (
            <label className="inline-flex items-center gap-1.5">
              <span className="font-semibold text-emerald-800">Load Shop Remnant:</span>
              <select
                defaultValue=""
                onChange={(e) => {
                  const rem = shopLib.remnants.find((r) => r.id === e.target.value);
                  if (!rem) return;
                  setConfig((prev) => ({
                    ...prev,
                    sheetWidthMm: rem.widthMm,
                    sheetHeightMm: rem.heightMm,
                    thicknessMm: rem.thicknessMm,
                    materialLabel: rem.materialLabel,
                  }));
                }}
                className="rounded border border-emerald-300 bg-white px-2 py-1 text-xs"
              >
                <option value="">Select saved offcut ({shopLib.remnants.length})…</option>
                {shopLib.remnants.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label} ({r.widthMm}×{r.heightMm}mm · {r.thicknessMm}mm)
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Sheet Setup, Kerf CAM & Queued Flat Patterns */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
              Sheet Size, Kerf Compensation &amp; CNC Rules
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">Width (mm)</span>
                <input
                  type="number"
                  min={200}
                  max={4000}
                  step={10}
                  value={config.sheetWidthMm}
                  onChange={(e) =>
                    setConfig({ ...config, sheetWidthMm: Number(e.target.value) || 1250 })
                  }
                  className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">Height (mm)</span>
                <input
                  type="number"
                  min={200}
                  max={6000}
                  step={10}
                  value={config.sheetHeightMm}
                  onChange={(e) =>
                    setConfig({ ...config, sheetHeightMm: Number(e.target.value) || 2500 })
                  }
                  className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">Kerf (mm)</span>
                <input
                  type="number"
                  min={0}
                  max={15}
                  step={0.1}
                  value={config.kerfMm}
                  onChange={(e) => setConfig({ ...config, kerfMm: Number(e.target.value) || 0 })}
                  className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">Edge Margin</span>
                <input
                  type="number"
                  min={0}
                  max={50}
                  step={1}
                  value={config.edgeMarginMm}
                  onChange={(e) =>
                    setConfig({ ...config, edgeMarginMm: Number(e.target.value) || 0 })
                  }
                  className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2 items-end">
              <label className="block col-span-2">
                <span className="text-[11px] font-semibold text-slate-600">Sheet Alloy / Gauge</span>
                <input
                  type="text"
                  value={config.materialLabel}
                  onChange={(e) => setConfig({ ...config, materialLabel: e.target.value })}
                  className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">Thick (mm)</span>
                <input
                  type="number"
                  min={0.5}
                  max={25}
                  step={0.5}
                  value={config.thicknessMm}
                  onChange={(e) =>
                    setConfig({ ...config, thicknessMm: Number(e.target.value) || 2.0 })
                  }
                  className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 border-t border-slate-100">
              <label className="block sm:col-span-2">
                <span className="text-[11px] font-semibold text-slate-600">DXF Kerf Comp Mode</span>
                <select
                  value={compMode}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      kerfCompensationMode: e.target.value as KerfCompensationMode,
                    })
                  }
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-xs"
                >
                  <option value="centerline-offset">
                    Toolpath +{((config.kerfMm || 0) / 2).toFixed(2)}mm (No G41/G42 needed)
                  </option>
                  <option value="controller-comp">
                    Controller G41/G42 (Nominal 1:1 Part)
                  </option>
                </select>
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">Cut Feed (mm/m)</span>
                <input
                  type="number"
                  min={100}
                  max={20000}
                  step={100}
                  value={cuttingSpeedMmMin}
                  onChange={(e) =>
                    setConfig({ ...config, cuttingSpeedMmMin: Number(e.target.value) || 1800 })
                  }
                  className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeLeadIns}
                  onChange={(e) => setConfig({ ...config, includeLeadIns: e.target.checked })}
                  className="rounded border-slate-300"
                />
                Pierce Lead-Ins
              </label>
              {includeLeadIns && (
                <label className="inline-flex items-center gap-1 text-[11px] text-slate-600">
                  Len (mm)
                  <input
                    type="number"
                    min={0.8}
                    max={15}
                    step={0.5}
                    value={leadInLengthMm}
                    onChange={(e) =>
                      setConfig({ ...config, leadInLengthMm: Number(e.target.value) || 4.0 })
                    }
                    className="w-14 rounded border border-slate-300 px-1.5 py-0.5 text-xs font-mono"
                  />
                </label>
              )}
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pairGussets}
                  onChange={(e) => setConfig({ ...config, pairGussets: e.target.checked })}
                  className="rounded border-slate-300"
                />
                180° Gusset Interlock
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.allowRotate90}
                  onChange={(e) => setConfig({ ...config, allowRotate90: e.target.checked })}
                  className="rounded border-slate-300"
                />
                Allow 90° Rotation
              </label>
            </div>
          </div>

          {/* Queued Parts List */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-sm font-bold text-slate-900">
                Nested Part Queue ({config.parts.length} types)
              </h3>
              <span className="text-[11px] text-slate-500">
                MaxRects BSSF · {result.pairedGussetCount} gussets paired
              </span>
            </div>

            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {config.parts.map((part) => (
                <div
                  key={part.id}
                  className="flex items-center justify-between gap-2 p-2 rounded border border-slate-200 bg-slate-50/70 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: partColorMap.get(part.id) ?? '#2563eb' }}
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">{part.name}</div>
                      <div className="text-[10.5px] font-mono text-slate-500">
                        {part.sourceTool} · {part.widthMm}×{part.heightMm}mm · {part.holes.length} holes
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => exportNestedPartTemplatePDF(part, unit, '1to1')}
                      className="px-1.5 py-1 text-[10.5px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer whitespace-nowrap"
                      title="Print 1:1 tiled workshop template PDF for this part"
                    >
                      1:1 PDF
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={200}
                      value={part.qty}
                      onChange={(e) => updatePartQty(part.id, Number(e.target.value) || 0)}
                      className="w-14 rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-mono text-right"
                      title="Quantity to nest"
                    />
                    <button
                      type="button"
                      onClick={() => removePart(part.id)}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      title="Remove from queue"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              {config.parts.length === 0 && (
                <div className="text-center py-4 text-xs text-slate-400">
                  No parts in nesting queue. Click &ldquo;Auto-Collect Fab Parts&rdquo;, push from Gussets/Brackets, or add a custom plate below.
                </div>
              )}
            </div>

            {/* Add custom plate */}
            <div className="pt-2 border-t border-slate-200 space-y-2">
              <div className="text-[11px] font-bold uppercase text-slate-500">
                Quick Add Custom Plate / Skid Panel
              </div>
              <div className="grid grid-cols-12 gap-1.5">
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Part name"
                  className="col-span-5 rounded border border-slate-300 px-2 py-1 text-xs"
                />
                <input
                  type="number"
                  min={15}
                  value={customW}
                  onChange={(e) => setCustomW(Number(e.target.value) || 100)}
                  className="col-span-2 rounded border border-slate-300 px-1.5 py-1 text-xs font-mono"
                  title="Width (mm)"
                />
                <input
                  type="number"
                  min={15}
                  value={customH}
                  onChange={(e) => setCustomH(Number(e.target.value) || 100)}
                  className="col-span-2 rounded border border-slate-300 px-1.5 py-1 text-xs font-mono"
                  title="Height (mm)"
                />
                <input
                  type="number"
                  min={1}
                  value={customQty}
                  onChange={(e) => setCustomQty(Number(e.target.value) || 1)}
                  className="col-span-1 rounded border border-slate-300 px-1 py-1 text-xs font-mono text-center"
                  title="Qty"
                />
                <button
                  type="button"
                  onClick={addCustomPart}
                  className="col-span-2 inline-flex items-center justify-center gap-0.5 px-2 py-1 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-900 rounded cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <button
                type="button"
                onClick={() => setShowCncGcodeModal(true)}
                disabled={result.totalPartsPlaced === 0}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 rounded-md cursor-pointer transition-colors shadow-xs"
              >
                <Flame className="w-4 h-4 text-orange-400" />
                Generate CNC Plasma / Laser G-Code
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => exportSheetNestDXF(config, result)}
                  disabled={result.totalPartsPlaced === 0}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 rounded-md cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Combined CNC DXF ({result.sheets.length})
                </button>
                <button
                  type="button"
                  onClick={() => exportSheetNestAI(config, result)}
                  disabled={result.totalPartsPlaced === 0}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 disabled:bg-slate-300 rounded-md cursor-pointer"
                  title="Export 1:1 layered Adobe Illustrator (.ai) sheet nest"
                >
                  <Download className="w-3.5 h-3.5" />
                  Combined .AI ({result.sheets.length})
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => exportSheetNestPDF(config, result, unit)}
                  disabled={result.totalPartsPlaced === 0}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-blue-600" />
                  Nesting Map PDF
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const sheets = Math.max(1, result.totalSheetsNeeded);
                    const sheetAreaM2 = (config.sheetWidthMm * config.sheetHeightMm) / 1_000_000;
                    const isAlu = config.materialLabel.toLowerCase().includes('alu');
                    const density = isAlu ? 2680 : 7850;
                    const sheetKg = Number(
                      ((sheetAreaM2 * config.thicknessMm) / 1000 * density).toFixed(2)
                    );
                    pushQuoteItemsToEstimator([
                      {
                        category: 'sheet-plate',
                        description: `${config.materialLabel} (${config.sheetWidthMm}×${config.sheetHeightMm}mm sheets, ${result.totalPartsPlaced} nested parts, ${result.totalPierceCount} pierces)`,
                        qty: sheets,
                        unitLabel: 'sheets',
                        unitCost: Math.max(40, Math.round(sheetKg * (isAlu ? 9.5 : 4.2))),
                        unitWeightKg: sheetKg,
                      },
                    ]);
                    setQuoteSentFlash(true);
                    setTimeout(() => setQuoteSentFlash(false), 2200);
                  }}
                  disabled={result.totalPartsPlaced === 0}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md cursor-pointer"
                >
                  {quoteSentFlash ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Added to Quote!
                    </>
                  ) : (
                    <>
                      <FilePlus2 className="w-3.5 h-3.5 text-emerald-600" />
                      Add Sheets to Quote
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right: KPIs & Interactive Multi-Sheet SVG Layout */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">Sheets Required</div>
              <div className="text-xl font-bold font-mono text-blue-700 mt-0.5">
                {result.totalSheetsNeeded}
              </div>
              <div className="text-[11px] text-slate-500">
                {fmtLen(config.sheetWidthMm, unit, 0, 1)} × {fmtLen(config.sheetHeightMm, unit, 0, 1)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">Overall Yield</div>
              <div className="text-xl font-bold font-mono text-emerald-700 mt-0.5">
                {result.overallUtilizationPct}%
              </div>
              <div className="text-[11px] text-slate-500">
                Scrap: {Number((100 - result.overallUtilizationPct).toFixed(1))}%
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">Pierces &amp; Cut Path</div>
              <div className="text-xl font-bold font-mono text-slate-900 mt-0.5">
                {result.totalPierceCount}
              </div>
              <div className="text-[11px] text-slate-500 font-mono">
                {(result.totalCutLengthMm / 1000).toFixed(2)} m ({result.estimatedCutMinutes} min)
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">Net Cut Mass</div>
              <div className="text-xl font-bold font-mono text-slate-900 mt-0.5">
                {fmtMass(result.totalNetMassKg, unit, 1)}
              </div>
              <div className="text-[11px] text-slate-500">
                {config.thicknessMm} mm · Kerf {config.kerfMm} mm
              </div>
            </div>
          </div>

          {result.oversizedParts.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2 text-xs text-red-900">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <strong>Parts Exceed Sheet Usable Area:</strong>{' '}
                {result.oversizedParts
                  .map((o) => `${o.name} (${o.widthMm}×${o.heightMm} mm)`)
                  .join(', ')}
              </div>
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800">
                Sheet #{activeSheet?.sheetIndex ?? 1} CNC Nesting Preview ({activeSheet?.placedParts.length ?? 0} parts · {activeSheet?.utilizationPct ?? 0}% net · {activeSheet?.pierceCount ?? 0} pierces)
              </span>
              {result.sheets.length > 1 && (
                <div className="inline-flex rounded border border-slate-300 bg-slate-50 p-0.5">
                  {result.sheets.map((s, idx) => (
                    <button
                      key={s.sheetIndex}
                      type="button"
                      onClick={() => setActiveSheetIdx(idx)}
                      className={`px-2 py-0.5 text-[11px] font-semibold rounded cursor-pointer ${
                        idx === activeSheetIdx
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Sheet #{s.sheetIndex}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-auto bg-slate-100 rounded border border-slate-300"
            >
              {/* Raw Sheet Perimeter */}
              <rect
                x={ox}
                y={oy}
                width={drawW}
                height={drawH}
                fill="#ffffff"
                stroke="#0f172a"
                strokeWidth="2"
              />
              {/* Edge margin guide */}
              <rect
                x={ox + config.edgeMarginMm * sc}
                y={oy + config.edgeMarginMm * sc}
                width={Math.max(1, drawW - config.edgeMarginMm * 2 * sc)}
                height={Math.max(1, drawH - config.edgeMarginMm * 2 * sc)}
                fill="none"
                stroke="#cbd5e1"
                strokeWidth="1"
                strokeDasharray="4 3"
              />

              {/* Placed parts */}
              {activeSheet?.placedParts.map((part, i) => {
                const color = partColorMap.get(part.partId) ?? '#2563eb';
                const nomPolyPts = part.outerOutline
                  .map((p) => `${mx(p.x).toFixed(1)},${my(p.y).toFixed(1)}`)
                  .join(' ');
                const compPolyPts = part.compensatedOutline
                  .map((p) => `${mx(p.x).toFixed(1)},${my(p.y).toFixed(1)}`)
                  .join(' ');
                return (
                  <g key={`${part.partId}_${part.instanceIndex}_${i}`}>
                    {compMode === 'centerline-offset' && config.kerfMm > 0 && (
                      <polygon
                        points={nomPolyPts}
                        fill="none"
                        stroke="#94a3b8"
                        strokeWidth="0.9"
                        strokeDasharray="2 2"
                      />
                    )}
                    <polygon
                      points={compMode === 'centerline-offset' ? compPolyPts : nomPolyPts}
                      fill={color}
                      fillOpacity={0.18}
                      stroke={color}
                      strokeWidth="1.4"
                    />
                    {part.holes.map((h, hIdx) => {
                      const d = compMode === 'centerline-offset' ? h.compensatedDiaMm : h.diaMm;
                      return (
                        <circle
                          key={hIdx}
                          cx={mx(h.x)}
                          cy={my(h.y)}
                          r={Math.max(1.2, (d / 2) * sc)}
                          fill="#ffffff"
                          stroke="#dc2626"
                          strokeWidth="1.1"
                        />
                      );
                    })}
                    {part.leadIns.map((li, liIdx) => (
                      <g key={liIdx}>
                        <line
                          x1={mx(li.from.x)}
                          y1={my(li.from.y)}
                          x2={mx(li.to.x)}
                          y2={my(li.to.y)}
                          stroke="#c026d3"
                          strokeWidth="1.1"
                        />
                        <circle
                          cx={mx(li.from.x)}
                          cy={my(li.from.y)}
                          r={1.6}
                          fill="#c026d3"
                        />
                      </g>
                    ))}
                    {part.bendLines.map((b, bIdx) => (
                      <line
                        key={bIdx}
                        x1={mx(b.from.x)}
                        y1={my(b.from.y)}
                        x2={mx(b.to.x)}
                        y2={my(b.to.y)}
                        stroke="#d97706"
                        strokeWidth="1.1"
                        strokeDasharray="3 2"
                      />
                    ))}
                  </g>
                );
              })}

              {/* Usable Guillotine-Shearable Remnant Offcut Overlay */}
              {activeSheet?.usableRemnant && (() => {
                const rem = activeSheet.usableRemnant;
                const rx = mx(rem.xMm);
                const ry = my(rem.yMm + rem.heightMm);
                const rw = rem.widthMm * sc;
                const rh = rem.heightMm * sc;
                return (
                  <g>
                    <rect
                      x={rx}
                      y={ry}
                      width={rw}
                      height={rh}
                      fill="#10b981"
                      fillOpacity={0.14}
                      stroke="#059669"
                      strokeWidth="1.4"
                      strokeDasharray="5 3"
                    />
                    {rw > 56 && rh > 24 && (
                      <text
                        x={rx + rw / 2}
                        y={ry + rh / 2 + 3}
                        textAnchor="middle"
                        fontSize="9.5"
                        fontFamily="monospace"
                        fontWeight="700"
                        fill="#065f46"
                      >
                        REMNANT {Math.round(rem.widthMm)}×{Math.round(rem.heightMm)}mm
                      </text>
                    )}
                  </g>
                );
              })()}
            </svg>

            {/* Usable Remnant & Common-Line Shop Bar */}
            {activeSheet && (activeSheet.usableRemnant || (activeSheet.commonLineEdgesCount ?? 0) > 0) && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md bg-emerald-50/70 border border-emerald-200 text-xs">
                <div className="space-y-0.5">
                  {activeSheet.usableRemnant ? (
                    <div className="text-emerald-900">
                      <strong>Usable Guillotine Remnant:</strong>{' '}
                      <span className="font-mono font-semibold">
                        {fmtLen(activeSheet.usableRemnant.widthMm, unit, 0, 1)} ×{' '}
                        {fmtLen(activeSheet.usableRemnant.heightMm, unit, 0, 1)}
                      </span>{' '}
                      ({activeSheet.usableRemnant.sheetPct}% of sheet ·{' '}
                      {fmtMass(activeSheet.usableRemnant.massKg, unit, 1)} · Shear @{' '}
                      {activeSheet.usableRemnant.orientation === 'right-strip' ? 'X=' : 'Y='}
                      {fmtLen(activeSheet.usableRemnant.shearCutLineMm, unit, 0, 1)})
                    </div>
                  ) : (
                    <div className="text-slate-600">No remnant ≥ 80×80 mm on this sheet.</div>
                  )}
                  {(activeSheet.commonLineEdgesCount ?? 0) > 0 && (
                    <div className="text-[11px] text-blue-800 font-mono">
                      Common-Line Candidates: {activeSheet.commonLineEdgesCount} adjacent shared edge pair(s) (enable in CNC G-Code modal)
                    </div>
                  )}
                </div>
                {activeSheet.usableRemnant && (
                  <button
                    type="button"
                    onClick={() => {
                      const rem = activeSheet.usableRemnant!;
                      addShopSheetRemnant({
                        label: `${config.materialLabel} Sheet #${activeSheet.sheetIndex} Drop`,
                        materialLabel: config.materialLabel,
                        thicknessMm: config.thicknessMm,
                        widthMm: Math.round(rem.widthMm),
                        heightMm: Math.round(rem.heightMm),
                        sourceNote: `Nesting drop (${rem.orientation})`,
                      });
                      setRemnantSavedFlash(true);
                      setTimeout(() => setRemnantSavedFlash(false), 2400);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded cursor-pointer shrink-0"
                  >
                    {remnantSavedFlash ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Saved to Shop Stock!
                      </>
                    ) : (
                      'Save Remnant to Shop Stock'
                    )}
                  </button>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500">
              <span>
                DXF Layers: 0_GEOMETRY ({compMode === 'centerline-offset' ? `+${(config.kerfMm / 2).toFixed(2)}mm Comp` : 'Nominal'}) · 4_NOMINAL_REF · 5_LEAD_INS (Magenta) · 1_CENTERLINES (Bends)
              </span>
              <div className="flex items-center gap-3">
                {activeSheet && (
                  <button
                    type="button"
                    onClick={() => setShowCncGcodeModal(true)}
                    className="inline-flex items-center gap-1 text-slate-900 hover:text-orange-600 font-semibold cursor-pointer"
                  >
                    <Flame className="w-3.5 h-3.5 text-orange-500" />
                    Sheet #{activeSheet.sheetIndex} G-Code
                  </button>
                )}
                {activeSheet && result.sheets.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => exportSheetNestDXF(config, result, activeSheet.sheetIndex)}
                      className="text-blue-700 hover:underline font-semibold cursor-pointer"
                    >
                      Download Sheet #{activeSheet.sheetIndex} DXF
                    </button>
                    <button
                      type="button"
                      onClick={() => exportSheetNestAI(config, result, activeSheet.sheetIndex)}
                      className="text-orange-700 hover:underline font-semibold cursor-pointer"
                    >
                      Sheet #{activeSheet.sheetIndex} .AI
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showCncGcodeModal && activeSheet && (
        <CncGcodeWorkspaceModal
          isOpen={showCncGcodeModal}
          onClose={() => setShowCncGcodeModal(false)}
          activeSheet={activeSheet}
          sheetIndex={activeSheet.sheetIndex}
          unit={unit}
          materialName={config.materialLabel}
          materialThicknessMm={config.thicknessMm}
        />
      )}
    </div>
  );
};

