import React, { useEffect, useMemo, useState } from 'react';
import {
  ClipboardList,
  Download,
  ExternalLink,
  FileCode2,
  Printer,
} from 'lucide-react';
import {
  CageAssemblyInput,
  CageAssemblyResult,
  EscortFrontLocateType,
  EscortRearLinkageType,
  EscortRearSpringType,
  SheetBendInput,
  TubeBendInput,
  UnitSystem,
} from '../types/engineering';
import {
  DrawingCategory,
  DrawingTheme,
  FabricationDrawingSpec,
  getFabricationDrawingsForAssembly,
  renderFabricationDrawingSvg,
} from '../utils/bracketDrawings';
import { exportSuspensionPartsPDF } from '../utils/exporters';

interface DesignDrawingsViewProps {
  unit: UnitSystem;
  input: CageAssemblyInput;
  result: CageAssemblyResult;
  onSwitchEscortRearSpring?: (rearSpring: EscortRearSpringType) => void;
  onSwitchEscortLinkage?: (linkage: EscortRearLinkageType) => void;
  onSwitchEscortFrontLocate?: (locate: EscortFrontLocateType) => void;
  onSendToSheetBender?: (sheetInput: SheetBendInput) => void;
  onSendToTubeBender?: (tubeInput: TubeBendInput) => void;
}

const CATEGORY_OPTIONS: Array<{ id: DrawingCategory; label: string }> = [
  { id: 'all', label: 'All Drawings' },
  { id: 'rear-linkage', label: 'Rear Axle & Linkage' },
  { id: 'suspension-struts', label: 'Suspension & Struts' },
  { id: 'chassis-cage', label: 'Chassis & Cage' },
  { id: 'skid-plates', label: 'Sump & Skid Plates' },
];

export const DesignDrawingsView: React.FC<DesignDrawingsViewProps> = ({
  unit,
  input,
  result,
  onSwitchEscortRearSpring,
  onSwitchEscortLinkage,
  onSwitchEscortFrontLocate,
  onSendToSheetBender,
  onSendToTubeBender,
}) => {
  const [category, setCategory] = useState<DrawingCategory>('all');
  const [theme, setTheme] = useState<DrawingTheme>('blueprint');

  const allDrawings = useMemo(
    () => getFabricationDrawingsForAssembly(input, result, unit),
    [input, result, unit]
  );

  const visibleDrawings = useMemo(
    () =>
      category === 'all'
        ? allDrawings
        : allDrawings.filter((d) => d.category === category),
    [allDrawings, category]
  );

  const [selectedId, setSelectedId] = useState<string>(allDrawings[0]?.id ?? '');

  useEffect(() => {
    if (!visibleDrawings.some((d) => d.id === selectedId)) {
      setSelectedId(visibleDrawings[0]?.id ?? allDrawings[0]?.id ?? '');
    }
  }, [visibleDrawings, allDrawings, selectedId]);

  const selected: FabricationDrawingSpec | undefined = useMemo(
    () =>
      visibleDrawings.find((d) => d.id === selectedId) ??
      visibleDrawings[0] ??
      allDrawings[0],
    [visibleDrawings, allDrawings, selectedId]
  );

  const liveStrutSpanMm = useMemo(() => {
    const toMm = (v: number) => (unit === 'in' ? v * 25.4 : v);
    const stl = input.nodes.find((n) => n.id === 'STL');
    const str = input.nodes.find((n) => n.id === 'STR');
    return stl && str
      ? toMm(Math.hypot(stl.x - str.x, stl.y - str.y, stl.z - str.z))
      : 998;
  }, [input.nodes, unit]);

  const svgMarkup = useMemo(() => {
    if (!selected) return '';
    return renderFabricationDrawingSvg(selected, unit, theme, liveStrutSpanMm);
  }, [selected, unit, theme, liveStrutSpanMm]);

  const handleDownloadSvg = () => {
    if (!selected || !svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selected.partNumber}-${selected.id}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const rearSpring: EscortRearSpringType = input.escortRearSpring ?? 'coilover-4link';
  const linkage: EscortRearLinkageType = input.escortRearLinkage ?? '5-link-panhard';
  const frontLocate: EscortFrontLocateType = input.escortFrontLocate ?? 'compression-strut';

  if (allDrawings.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-6 text-xs text-slate-600">
        No custom fabricated bracket drawings are defined for this basic cage template. Switch to{' '}
        <strong>Escort Gr.4</strong>, <strong>Peugeot 205 PTS</strong>,{' '}
        <strong>Spec Miata</strong>, or <strong>Locost / Haynes</strong> to inspect shop bracket blueprints.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2">
          {input.templateId === 'escort-gr4' && onSwitchEscortRearSpring && (
            <div className="flex items-center bg-slate-100 p-0.5 rounded border border-slate-200 mr-1">
              {(
                [
                  { id: 'coilover-4link', label: '4-Link Coilover' },
                  { id: 'slipper-leaf', label: 'Slipper Leaf' },
                  { id: 'standard-leaf', label: 'Standard Leaf' },
                  { id: 'chapman-irs', label: 'Chapman IRS' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSwitchEscortRearSpring(opt.id)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    rearSpring === opt.id
                      ? 'bg-amber-600 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {input.templateId === 'escort-gr4' &&
            onSwitchEscortLinkage &&
            rearSpring !== 'chapman-irs' && (
            <div className="flex items-center bg-slate-100 p-0.5 rounded border border-slate-200 mr-1">
              {(
                [
                  { id: '5-link-panhard', label: 'Panhard' },
                  { id: '6-link-watts', label: 'Watts' },
                  ...(rearSpring !== 'coilover-4link'
                    ? ([{ id: 'leaf-only', label: 'Leaf Only' }] as const)
                    : []),
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSwitchEscortLinkage(opt.id)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    linkage === opt.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {input.templateId === 'escort-gr4' && onSwitchEscortFrontLocate && (
            <div className="flex items-center bg-slate-100 p-0.5 rounded border border-slate-200 mr-1">
              {(
                [
                  { id: 'compression-strut', label: 'Compression Struts' },
                  { id: 'double-width-arb', label: 'Fwd Anti-Roll Bar' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSwitchEscortFrontLocate(opt.id)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    frontLocate === opt.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-1">
            {CATEGORY_OPTIONS.map((cat) => {
              const count =
                cat.id === 'all'
                  ? allDrawings.length
                  : allDrawings.filter((d) => d.category === cat.id).length;
              if (cat.id !== 'all' && count === 0) return null;
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded border cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {cat.label} ({count})
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-100 p-0.5 rounded border border-slate-200">
            {(
              [
                { id: 'blueprint', label: 'Blueprint' },
                { id: 'shop', label: 'Shop Paper' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id)}
                className={`px-2 py-1 text-[11px] font-medium rounded cursor-pointer whitespace-nowrap shrink-0 ${
                  theme === t.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => exportSuspensionPartsPDF(input, result, unit)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-slate-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded cursor-pointer whitespace-nowrap shrink-0"
            title="Download Suspension Hardware & Fasteners Parts List PDF"
          >
            <ClipboardList className="w-3.5 h-3.5 text-amber-800" />
            Parts List PDF
          </button>
          <button
            type="button"
            onClick={handleDownloadSvg}
            disabled={!selected}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Download SVG
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-white bg-slate-900 hover:bg-slate-800 rounded cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Drawing
          </button>
        </div>
      </div>

      {/* Main 2-Column Blueprint Stage */}
      <div className="grid grid-cols-1 xl:grid-cols-[310px_1fr] gap-4 items-start">
        {/* Left Drawing Index */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden no-print">
          <div className="px-3.5 py-2.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-900">
              Fabrication Drawing Index
            </span>
            <span className="text-[11px] font-mono tabular-nums text-slate-500">
              {visibleDrawings.length} sheets
            </span>
          </div>
          <div className="max-h-[680px] overflow-y-auto divide-y divide-slate-100">
            {visibleDrawings.map((d) => {
              const isSel = selected?.id === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedId(d.id)}
                  className={`w-full text-left px-3.5 py-2.5 transition-colors cursor-pointer ${
                    isSel ? 'bg-blue-50/90 border-l-2 border-l-blue-600' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-500">
                    <span className="font-semibold text-blue-700">{d.partNumber}</span>
                    <span className="truncate">{d.manualRef}</span>
                  </div>
                  <div className="text-xs font-semibold text-slate-900 mt-0.5 leading-snug">
                    {d.title}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                    {d.material}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Selected Drawing Sheet + Engineering Specs */}
        {selected && (
          <div className="space-y-4 min-w-0">
            {/* Blueprint Canvas */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-xs">
              <div className="px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-mono text-slate-500">
                    {selected.partNumber} · {selected.manualRef} · {selected.qtyPerCar}
                  </div>
                  <h2 className="text-sm font-semibold text-slate-900 truncate">
                    {selected.title}
                  </h2>
                </div>
                <div className="flex items-center gap-2 shrink-0 no-print">
                  {selected.sheetBuilder && onSendToSheetBender && (
                    <button
                      type="button"
                      onClick={() => onSendToSheetBender(selected.sheetBuilder!(unit))}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Open in Sheet Bender
                    </button>
                  )}
                  {selected.tubeBuilder && onSendToTubeBender && (
                    <button
                      type="button"
                      onClick={() => onSendToTubeBender(selected.tubeBuilder!(unit))}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <FileCode2 className="w-3 h-3" />
                      Open in Tube Bender
                    </button>
                  )}
                </div>
              </div>

              <div
                className="w-full overflow-x-auto"
                dangerouslySetInnerHTML={{ __html: svgMarkup }}
              />
            </div>

            {/* Dimension Schedule & Fabrication Instructions */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                  Key Dimensions &amp; Hardware Schedule
                </h3>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded">
                  {selected.dimensionsTable.map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-3 px-3 py-1.5 text-xs"
                    >
                      <span className="text-slate-600">{row.label}</span>
                      <span className="font-mono font-semibold tabular-nums text-slate-900 text-right">
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="text-xs space-y-1 pt-1">
                  <div>
                    <span className="font-semibold text-slate-800">Fasteners &amp; Bushes: </span>
                    <span className="text-slate-600">{selected.fastenersAndHardware}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800">Tolerance: </span>
                    <span className="text-slate-600">{selected.toleranceNote}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                  Manual Fabrication &amp; Fitment Notes
                </h3>
                <p className="text-xs text-slate-600">{selected.subtitle}</p>
                <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-700 pt-1">
                  {selected.fabricationNotes.map((note, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {note}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
