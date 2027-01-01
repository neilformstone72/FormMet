import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { Box, Download, RefreshCw, Search } from 'lucide-react';
import {
  ExportablePanelEntry,
  exportPanelsToCad,
  listExportablePanels,
  PanelCadAxes,
  PanelCadCategory,
  PanelCadFormat,
  PanelCadOrigin,
  PanelCadUnits,
  triggerCadDownload,
} from '../utils/panelCadExporter';

interface PanelCadExportSectionProps {
  getSceneRoot: () => THREE.Group | null;
  getRideHeightMm: () => number;
  sceneRevision: number;
  defaultUnit: PanelCadUnits;
  isLight: boolean;
  vehicleLabel: string;
}

const CATEGORY_TABS: Array<{ id: 'all' | PanelCadCategory; label: string }> = [
  { id: 'floor', label: 'Floor' },
  { id: 'body', label: 'Body' },
  { id: 'internal', label: 'Internal' },
  { id: 'cage', label: 'Cage' },
  { id: 'hardware', label: 'HW' },
  { id: 'all', label: 'All' },
];

export const PanelCadExportSection: React.FC<PanelCadExportSectionProps> = ({
  getSceneRoot,
  getRideHeightMm,
  sceneRevision,
  defaultUnit,
  isLight,
  vehicleLabel,
}) => {
  const [panels, setPanels] = useState<ExportablePanelEntry[]>([]);
  const [category, setCategory] = useState<'all' | PanelCadCategory>('floor');
  const [search, setSearch] = useState('');
  const [selectedUuids, setSelectedUuids] = useState<Set<string>>(() => new Set());
  const [format, setFormat] = useState<PanelCadFormat>('stl');
  const [units, setUnits] = useState<PanelCadUnits>(defaultUnit);
  const [axes, setAxes] = useState<PanelCadAxes>('z-up');
  const [origin, setOrigin] = useState<PanelCadOrigin>('datum');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const refreshPanels = () => {
    const root = getSceneRoot();
    if (!root) {
      setPanels([]);
      setSelectedUuids(new Set());
      return;
    }
    const list = listExportablePanels(root);
    setPanels(list);
    setSelectedUuids((prev) => {
      const valid = new Set(list.map((p) => p.meshUuid));
      const kept = new Set<string>();
      prev.forEach((id) => {
        if (valid.has(id)) kept.add(id);
      });
      return kept;
    });
  };

  useEffect(() => {
    refreshPanels();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneRevision]);

  useEffect(() => {
    setUnits(defaultUnit);
  }, [defaultUnit]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return panels.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (q && !p.label.toLowerCase().includes(q) && !p.name.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [panels, category, search]);

  const selectedEntries = useMemo(
    () => panels.filter((p) => selectedUuids.has(p.meshUuid)),
    [panels, selectedUuids]
  );

  const totalSelectedTris = useMemo(
    () => selectedEntries.reduce((acc, p) => acc + p.triangleCount, 0),
    [selectedEntries]
  );

  const toggleOne = (uuid: string) => {
    setSelectedUuids((prev) => {
      const next = new Set(prev);
      if (next.has(uuid)) next.delete(uuid);
      else next.add(uuid);
      return next;
    });
  };

  const selectFiltered = () => {
    setSelectedUuids((prev) => {
      const next = new Set(prev);
      for (const p of filtered) next.add(p.meshUuid);
      return next;
    });
  };

  const clearSelection = () => {
    setSelectedUuids(new Set());
    setNotice(null);
  };

  const handleExport = async () => {
    const root = getSceneRoot();
    if (!root || selectedEntries.length === 0) return;
    setBusy(true);
    setNotice(null);
    try {
      const fileStem =
        selectedEntries.length === 1
          ? selectedEntries[0].name
          : `${vehicleLabel}_${category}_${selectedEntries.length}parts`;
      const result = await exportPanelsToCad({
        root,
        selectedUuids: selectedEntries.map((p) => p.meshUuid),
        format,
        units,
        axes,
        origin,
        rideHeightMm: getRideHeightMm(),
        fileStem,
      });
      triggerCadDownload(result);
      setNotice({
        ok: true,
        text: `Exported ${result.filename} (${result.sizeUnits.x} × ${result.sizeUnits.y} × ${result.sizeUnits.z} ${result.units}, ${result.triangleCount.toLocaleString()} tris)`,
      });
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : 'Export failed.',
      });
    } finally {
      setBusy(false);
    }
  };

  const mutedCls = isLight ? 'text-slate-600' : 'text-slate-400';
  const borderCls = isLight ? 'border-slate-200' : 'border-white/10';
  const inputCls = isLight
    ? 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
    : 'bg-slate-900 border-white/15 text-slate-100 placeholder:text-slate-500';
  const pillIdleCls = isLight
    ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700';
  const pillActiveCls = 'bg-sky-600 text-white';

  return (
    <div id="panel-cad-export-section" className={`border-t pt-3 space-y-2.5 ${borderCls}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-medium">
          <Box className="w-3.5 h-3.5 text-sky-400" />
          <span>Export 3D Panel CAD</span>
        </div>
        <button
          type="button"
          onClick={refreshPanels}
          title="Refresh panel list from the active 3D scene"
          className={`p-1 rounded cursor-pointer transition-colors ${pillIdleCls}`}
          aria-label="Refresh exportable panel list"
        >
          <RefreshCw className="w-3 h-3" />
        </button>
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap gap-1">
        {CATEGORY_TABS.map((tab) => {
          const count =
            tab.id === 'all'
              ? panels.length
              : panels.filter((p) => p.category === tab.id).length;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`px-1.5 py-0.5 text-[10.5px] font-medium rounded cursor-pointer transition-colors whitespace-nowrap ${
                category === tab.id ? pillActiveCls : pillIdleCls
              }`}
            >
              {tab.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Search + quick select */}
      <div className="flex items-center gap-1.5">
        <div className="relative flex-1">
          <Search className={`w-3 h-3 absolute left-2 top-1/2 -translate-y-1/2 ${mutedCls}`} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter panels..."
            className={`w-full rounded border pl-6 pr-2 py-1 text-[11px] focus:outline-none focus:ring-1 focus:ring-sky-500 ${inputCls}`}
          />
        </div>
        <button
          type="button"
          onClick={selectFiltered}
          className={`px-1.5 py-1 text-[10.5px] rounded cursor-pointer whitespace-nowrap ${pillIdleCls}`}
        >
          All
        </button>
        <button
          type="button"
          onClick={clearSelection}
          className={`px-1.5 py-1 text-[10.5px] rounded cursor-pointer whitespace-nowrap ${pillIdleCls}`}
        >
          Clear
        </button>
      </div>

      {/* Panel checklist */}
      <div className={`max-h-40 overflow-y-auto rounded border divide-y ${borderCls} ${isLight ? 'bg-slate-50/80 divide-slate-200' : 'bg-slate-950/60 divide-white/5'}`}>
        {filtered.length === 0 ? (
          <div className={`px-2.5 py-3 text-[11px] text-center ${mutedCls}`}>
            No visible meshes in this category.
          </div>
        ) : (
          filtered.map((p) => {
            const checked = selectedUuids.has(p.meshUuid);
            return (
              <label
                key={p.meshUuid}
                className={`flex items-start gap-2 px-2 py-1.5 text-[11px] cursor-pointer transition-colors ${
                  checked
                    ? isLight
                      ? 'bg-sky-50 text-sky-950'
                      : 'bg-sky-950/50 text-sky-100'
                    : isLight
                      ? 'hover:bg-slate-100'
                      : 'hover:bg-slate-900'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleOne(p.meshUuid)}
                  className="mt-0.5 rounded border-slate-500 accent-sky-500 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="font-medium truncate leading-tight">{p.label}</div>
                  <div className={`text-[10px] tabular-nums ${mutedCls}`}>
                    {Math.round(p.sizeMm.x)} × {Math.round(p.sizeMm.y)} × {Math.round(p.sizeMm.z)} mm · {p.triangleCount.toLocaleString()} tris
                  </div>
                </div>
              </label>
            );
          })
        )}
      </div>

      {/* Format, units, axes, origin */}
      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
        <label className="space-y-0.5">
          <span className={`block text-[10px] ${mutedCls}`}>Format</span>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as PanelCadFormat)}
            className={`w-full rounded border px-1.5 py-1 text-[11px] cursor-pointer focus:outline-none ${inputCls}`}
          >
            <option value="stl">STL (Binary)</option>
            <option value="obj">OBJ (Grouped)</option>
            <option value="dxf">DXF (3D Face)</option>
            <option value="glb">GLB (glTF 2.0)</option>
          </select>
        </label>
        <label className="space-y-0.5">
          <span className={`block text-[10px] ${mutedCls}`}>Units (1:1)</span>
          <select
            value={units}
            onChange={(e) => setUnits(e.target.value as PanelCadUnits)}
            className={`w-full rounded border px-1.5 py-1 text-[11px] cursor-pointer focus:outline-none ${inputCls}`}
          >
            <option value="mm">Millimetres (mm)</option>
            <option value="in">Inches (in)</option>
          </select>
        </label>
        <label className="space-y-0.5">
          <span className={`block text-[10px] ${mutedCls}`}>Axes</span>
          <select
            value={axes}
            onChange={(e) => setAxes(e.target.value as PanelCadAxes)}
            className={`w-full rounded border px-1.5 py-1 text-[11px] cursor-pointer focus:outline-none ${inputCls}`}
          >
            <option value="z-up">Z-Up (CAD)</option>
            <option value="y-up">Y-Up (Three.js)</option>
          </select>
        </label>
        <label className="space-y-0.5">
          <span className={`block text-[10px] ${mutedCls}`}>Origin</span>
          <select
            value={origin}
            onChange={(e) => setOrigin(e.target.value as PanelCadOrigin)}
            className={`w-full rounded border px-1.5 py-1 text-[11px] cursor-pointer focus:outline-none ${inputCls}`}
          >
            <option value="datum">Vehicle Datum</option>
            <option value="centered">Centered at 0,0,0</option>
          </select>
        </label>
      </div>

      {/* Export button */}
      <button
        type="button"
        disabled={busy || selectedEntries.length === 0}
        onClick={handleExport}
        className={`flex items-center justify-center gap-1.5 w-full px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
          selectedEntries.length === 0 || busy
            ? 'bg-slate-600/40 text-slate-400 cursor-not-allowed'
            : 'bg-sky-600 text-white hover:bg-sky-500 cursor-pointer'
        }`}
      >
        <Download className="w-3.5 h-3.5" />
        <span>
          {busy
            ? 'Exporting...'
            : selectedEntries.length === 0
              ? 'Select panel(s) to export'
              : `Export ${selectedEntries.length} panel${selectedEntries.length === 1 ? '' : 's'} (${totalSelectedTris.toLocaleString()} tris)`}
        </span>
      </button>

      <div className={`text-[10px] leading-snug ${mutedCls}`}>
        Exports exact 1:1 triangulated 3D surface meshes from the active model (not B-Rep STEP solids).
      </div>

      {notice && (
        <div
          className={`text-[10.5px] font-medium leading-snug break-all ${
            notice.ok ? 'text-emerald-400' : 'text-red-400'
          }`}
        >
          {notice.text}
        </div>
      )}
    </div>
  );
};
