import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileDown,
  Lightbulb,
  Loader2,
  Maximize2,
  Printer,
  Search,
  ShieldAlert,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { UnitSystem, WorkspaceTab } from '../types/engineering';
import {
  buildCleverTechniqueEquations,
  BumpFormingInput,
  calculateBumpFormingLayout,
  calculateCasterAndStringToe,
  calculateDiagonalSquaring,
  calculateKerfBendLayout,
  calculatePaperWrapIndexing,
  calculateThermalShrinkFit,
  CasterStringToeInput,
  CLEVER_CATEGORY_META,
  CLEVER_TECHNIQUES_CATALOG,
  CleverCalculatorId,
  CleverCategoryId,
  CleverTechniqueItem,
  DiagonalSquaringInput,
  exportPaperWrapIndexingPdf,
  KerfBendInput,
  PaperWrapInput,
  SHRINK_FIT_ALLOYS,
  ShrinkFitAlloyId,
  ThermalShrinkFitInput,
} from '../utils/cleverTechniquesMath';
import { safeStorageGetJson, safeStorageSetJson } from '../utils/safeStorage';
import {
  exportCleverTechniquesPlaybookPdf,
  PlaybookExportScope,
} from '../utils/cleverTechniquesPdfExporter';
import { CleverTechniqueDiagram } from './CleverTechniqueDiagram';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

interface CleverTechniquesWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  onNavigateTab: (tab: WorkspaceTab) => void;
}

const PINNED_STORAGE_KEY = 'formmet:pinned-clever-techniques:v1';

const CALC_TABS: Array<{ id: CleverCalculatorId; label: string; shortLabel: string }> = [
  { id: 'kerf-bend', label: 'Kerf-Bend Plate', shortLabel: 'Kerf-Bend' },
  { id: 'bump-form', label: 'Bump-Forming Radius', shortLabel: 'Bump-Form' },
  { id: 'paper-wrap', label: 'Paper-Wrap Indexing (1:1 PDF)', shortLabel: 'Paper Wrap' },
  { id: 'thermal-fit', label: 'Freezer + Oven Shrink-Fit', shortLabel: 'Shrink-Fit' },
  { id: 'caster-toe', label: '±20° Caster & String Toe', shortLabel: 'Caster & Toe' },
  { id: 'diagonal-square', label: 'Frame Diagonal Squaring', shortLabel: 'Squaring' },
];

const CATEGORY_ORDER: CleverCategoryId[] = [
  'sheet-forming',
  'tube-exhaust',
  'machining-layout',
  'welding-fixtures',
  'chassis-alignment',
];

const CATEGORY_BADGE_CLASSES: Record<CleverCategoryId, string> = {
  'sheet-forming': 'bg-blue-50 text-blue-700 border-blue-200',
  'tube-exhaust': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'machining-layout': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'welding-fixtures': 'bg-amber-50 text-amber-800 border-amber-200',
  'chassis-alignment': 'bg-rose-50 text-rose-700 border-rose-200',
};

function fmtLen(mm: number, unit: UnitSystem, decimalsMm = 2, decimalsIn = 3): string {
  if (unit === 'in') {
    return `${(mm / 25.4).toFixed(decimalsIn)} in`;
  }
  return `${mm.toFixed(decimalsMm)} mm`;
}

function toDisplayLen(mm: number, unit: UnitSystem): number {
  return unit === 'in' ? Number((mm / 25.4).toFixed(4)) : Number(mm.toFixed(3));
}

function fromDisplayLen(val: number, unit: UnitSystem): number {
  if (!Number.isFinite(val)) return 0;
  return unit === 'in' ? val * 25.4 : val;
}

export const CleverTechniquesWorkspace: React.FC<CleverTechniquesWorkspaceProps> = ({
  unit,
  onUnitChange,
  onNavigateTab,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'pinned' | CleverCategoryId>(
    'all'
  );
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({
    'kerf-bend-plate': true,
    'paper-wrap-indexing': true,
  });
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => {
    const saved = safeStorageGetJson<string[]>(PINNED_STORAGE_KEY);
    return Array.isArray(saved) ? saved : ['kerf-bend-plate', 'thermal-shrink-fit'];
  });

  const [activeCalc, setActiveCalc] = useState<CleverCalculatorId>('kerf-bend');
  const [zoomedTech, setZoomedTech] = useState<CleverTechniqueItem | null>(null);
  const [exportingPdfScope, setExportingPdfScope] = useState<PlaybookExportScope | null>(null);

  // Calculator states (stored canonically in mm / °C / MPa / deg)
  const [kerfInput, setKerfInput] = useState<KerfBendInput>({
    bendLengthMm: 200,
    thicknessMm: 4.0,
    yieldMPa: 250,
    slotLengthMm: 22,
    bridgeWidthMm: 6,
    kerfWidthMm: 1.2,
    leverArmMm: 300,
  });

  const [bumpInput, setBumpInput] = useState<BumpFormingInput>({
    insideRadiusMm: 120,
    thicknessMm: 1.5,
    kFactor: 0.42,
    totalBendAngleDeg: 90,
    hitCount: 12,
  });

  const [wrapInput, setWrapInput] = useState<PaperWrapInput>({
    outerDiameterMm: 50.8,
    paperThicknessMm: 0.1,
    divisions: 8,
    stripWidthMm: 32,
  });

  const [shrinkInput, setShrinkInput] = useState<ThermalShrinkFitInput>({
    nominalDiameterMm: 72.0,
    interferenceMm: 0.035,
    housingAlloyId: 'aluminium-6061',
    shaftAlloyId: 'bearing-steel',
    ambientTempC: 20,
    housingTempC: 110,
    shaftTempC: -18,
    targetSlipClearanceMm: 0.025,
  });

  const [casterInput, setCasterInput] = useState<CasterStringToeInput>({
    sweepAngleDeg: 20,
    camberTurnedOutDeg: 1.8,
    camberTurnedInDeg: -2.6,
    rimMeasurementSpanMm: 410,
    tireOuterDiameterMm: 615,
    stringToFrontRimMm: 61.5,
    stringToRearRimMm: 60.0,
  });

  const [diagInput, setDiagInput] = useState<DiagonalSquaringInput>({
    lengthMm: 1200,
    widthMm: 800,
    measuredDiag1Mm: 1445.5,
    measuredDiag2Mm: 1439.0,
  });

  // Live analytical computations
  const kerfResult = useMemo(() => calculateKerfBendLayout(kerfInput), [kerfInput]);
  const bumpResult = useMemo(() => calculateBumpFormingLayout(bumpInput), [bumpInput]);
  const wrapResult = useMemo(() => calculatePaperWrapIndexing(wrapInput), [wrapInput]);
  const shrinkResult = useMemo(() => calculateThermalShrinkFit(shrinkInput), [shrinkInput]);
  const casterResult = useMemo(() => calculateCasterAndStringToe(casterInput), [casterInput]);
  const diagResult = useMemo(() => calculateDiagonalSquaring(diagInput), [diagInput]);

  const liveEquations = useMemo(
    () =>
      buildCleverTechniqueEquations({
        activeCalc,
        kerfInput,
        kerfResult,
        bumpInput,
        bumpResult,
        wrapInput,
        wrapResult,
        shrinkInput,
        shrinkResult,
        casterInput,
        casterResult,
        diagInput,
        diagResult,
      }),
    [
      activeCalc,
      kerfInput,
      kerfResult,
      bumpInput,
      bumpResult,
      wrapInput,
      wrapResult,
      shrinkInput,
      shrinkResult,
      casterInput,
      casterResult,
      diagInput,
      diagResult,
    ]
  );

  const togglePin = (id: string) => {
    setPinnedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      safeStorageSetJson(PINNED_STORAGE_KEY, next, 'pinned clever techniques');
      return next;
    });
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const jumpToCalculator = (calcId: CleverCalculatorId) => {
    setActiveCalc(calcId);
    const el = document.getElementById('clever-calculators-bench');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const filteredTechniques = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CLEVER_TECHNIQUES_CATALOG.filter((item) => {
      if (selectedCategory === 'pinned' && !pinnedIds.includes(item.id)) return false;
      if (
        selectedCategory !== 'all' &&
        selectedCategory !== 'pinned' &&
        item.category !== selectedCategory
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        item.title,
        item.replacesMachine,
        item.summary,
        item.typicalAccuracy,
        ...item.commonTools,
        ...item.steps,
        CLEVER_CATEGORY_META[item.category].label,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [searchQuery, selectedCategory, pinnedIds]);

  const categoryCounts = useMemo(() => {
    const counts: Record<CleverCategoryId, number> = {
      'sheet-forming': 0,
      'tube-exhaust': 0,
      'machining-layout': 0,
      'welding-fixtures': 0,
      'chassis-alignment': 0,
    };
    for (const item of CLEVER_TECHNIQUES_CATALOG) {
      counts[item.category] += 1;
    }
    return counts;
  }, []);

  const pinnedTechniques = useMemo(
    () => CLEVER_TECHNIQUES_CATALOG.filter((t) => pinnedIds.includes(t.id)),
    [pinnedIds]
  );

  const handleExportPlaybookPdf = async (scope: PlaybookExportScope) => {
    if (exportingPdfScope) return;
    const list =
      scope === 'pinned'
        ? pinnedTechniques
        : scope === 'filtered'
          ? filteredTechniques
          : CLEVER_TECHNIQUES_CATALOG;
    if (list.length === 0) return;

    const scopeLabel =
      scope === 'pinned'
        ? `Pinned Shop Favorites (${list.length} Techniques)`
        : scope === 'filtered'
          ? selectedCategory !== 'all' && selectedCategory !== 'pinned'
            ? `${CLEVER_CATEGORY_META[selectedCategory].label} Pack (${list.length} Techniques)`
            : `Filtered Workshop Pack (${list.length} Techniques)`
          : `Complete ${CLEVER_TECHNIQUES_CATALOG.length}-Technique Workshop Playbook`;

    setExportingPdfScope(scope);
    try {
      await exportCleverTechniquesPlaybookPdf({
        techniques: list,
        scope,
        scopeLabel,
        unit,
        includeFormulasCard: true,
      });
    } finally {
      setExportingPdfScope(null);
    }
  };

  const lenUnit = unit === 'in' ? 'in' : 'mm';

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-6">
      {/* Page Hero Banner */}
      <div className="bg-slate-900 text-white rounded-xl border border-slate-800 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-amber-400">
              <Lightbulb className="w-3.5 h-3.5" />
              Low-Tech Shop Ingenuity · High-Precision Engineering Math
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              Clever Shop Techniques &amp; Garage Workarounds
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              {CLEVER_TECHNIQUES_CATALOG.length} proven fabrication and motorsport techniques that
              replace press brakes, slip rolls, rotary indexers, hydraulic presses, surface
              grinders, and laser alignment racks using everyday hand tools—backed by exact
              analytical calculators and 1:1 printable strips.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="inline-flex items-center bg-slate-800 border border-slate-700 rounded-lg p-0.5 text-xs">
              <button
                type="button"
                onClick={() => onUnitChange('mm')}
                className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
                  unit === 'mm'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Metric (mm)
              </button>
              <button
                type="button"
                onClick={() => onUnitChange('in')}
                className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
                  unit === 'in'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Imperial (in)
              </button>
            </div>

            <button
              type="button"
              disabled={exportingPdfScope !== null}
              onClick={() => handleExportPlaybookPdf('all')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer no-print"
            >
              {exportingPdfScope === 'all' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileDown className="w-3.5 h-3.5" />
              )}
              Playbook PDF (All {CLEVER_TECHNIQUES_CATALOG.length})
            </button>

            <button
              type="button"
              disabled={exportingPdfScope !== null || pinnedTechniques.length === 0}
              onClick={() => handleExportPlaybookPdf('pinned')}
              title={
                pinnedTechniques.length === 0
                  ? 'Pin at least one technique first'
                  : `Export ${pinnedTechniques.length} pinned favorite techniques as an illustrated PDF binder`
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-45 border border-amber-400/40 text-xs font-semibold text-amber-200 transition-colors cursor-pointer no-print"
            >
              {exportingPdfScope === 'pinned' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <BookmarkCheck className="w-3.5 h-3.5 text-amber-400" />
              )}
              Pinned PDF ({pinnedTechniques.length})
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-100 transition-colors cursor-pointer no-print"
            >
              <Printer className="w-3.5 h-3.5 text-blue-400" />
              Print
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Garage Math Calculators Bench */}
      <section
        id="clever-calculators-bench"
        className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
      >
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 bg-slate-50/80 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Calculator className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Clever-Technique Analytical Calculators
              </h2>
              <p className="text-xs text-slate-500">
                Exact solid mechanics, geometry, thermal expansion, and alignment math — zero guesswork
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CALC_TABS.map((t) => {
              const active = activeCalc === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveCalc(t.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className="hidden xl:inline">{t.label}</span>
                  <span className="xl:hidden">{t.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {/* 1. KERF-BEND CALCULATOR */}
          {activeCalc === 'kerf-bend' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                <NumberField
                  label={`Total Bend Length (${lenUnit})`}
                  value={toDisplayLen(kerfInput.bendLengthMm, unit)}
                  step={unit === 'in' ? 0.25 : 5}
                  min={unit === 'in' ? 0.5 : 10}
                  onChange={(v) =>
                    setKerfInput((p) => ({ ...p, bendLengthMm: fromDisplayLen(v, unit) }))
                  }
                />
                <NumberField
                  label={`Plate Thickness (${lenUnit})`}
                  value={toDisplayLen(kerfInput.thicknessMm, unit)}
                  step={unit === 'in' ? 0.03 : 0.5}
                  min={unit === 'in' ? 0.03 : 0.5}
                  onChange={(v) =>
                    setKerfInput((p) => ({ ...p, thicknessMm: fromDisplayLen(v, unit) }))
                  }
                />
                <NumberField
                  label={`Cut Slot Length (${lenUnit})`}
                  value={toDisplayLen(kerfInput.slotLengthMm, unit)}
                  step={unit === 'in' ? 0.1 : 1}
                  min={unit === 'in' ? 0.1 : 2}
                  onChange={(v) =>
                    setKerfInput((p) => ({ ...p, slotLengthMm: fromDisplayLen(v, unit) }))
                  }
                />
                <NumberField
                  label={`Intact Bridge Width (${lenUnit})`}
                  value={toDisplayLen(kerfInput.bridgeWidthMm, unit)}
                  step={unit === 'in' ? 0.05 : 0.5}
                  min={unit === 'in' ? 0.04 : 1}
                  onChange={(v) =>
                    setKerfInput((p) => ({ ...p, bridgeWidthMm: fromDisplayLen(v, unit) }))
                  }
                />
                <NumberField
                  label={`Disc Kerf Width (${lenUnit})`}
                  value={toDisplayLen(kerfInput.kerfWidthMm, unit)}
                  step={unit === 'in' ? 0.01 : 0.1}
                  min={unit === 'in' ? 0.01 : 0.2}
                  onChange={(v) =>
                    setKerfInput((p) => ({ ...p, kerfWidthMm: fromDisplayLen(v, unit) }))
                  }
                />
                <NumberField
                  label="Material Yield σy (MPa)"
                  value={kerfInput.yieldMPa}
                  step={10}
                  min={50}
                  onChange={(v) => setKerfInput((p) => ({ ...p, yieldMPa: v }))}
                />
                <div className="col-span-2">
                  <NumberField
                    label={`Hand / Lever Bar Arm Length (${lenUnit})`}
                    value={toDisplayLen(kerfInput.leverArmMm, unit)}
                    step={unit === 'in' ? 1 : 25}
                    min={unit === 'in' ? 1 : 25}
                    onChange={(v) =>
                      setKerfInput((p) => ({ ...p, leverArmMm: fromDisplayLen(v, unit) }))
                    }
                  />
                </div>
              </div>

              <div className="lg:col-span-7 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <MetricTile
                    label="Torque Reduction"
                    value={`${kerfResult.torqueReductionPct.toFixed(1)}%`}
                    sub={`${(kerfResult.intactFraction * 100).toFixed(1)}% steel left`}
                    accent="blue"
                  />
                  <MetricTile
                    label="Pull Force at Lever"
                    value={`${kerfResult.slottedHandForceKgf.toFixed(1)} kgf`}
                    sub={`vs ${(kerfResult.fullHandForceN / 9.80665).toFixed(0)} kgf solid`}
                    accent="emerald"
                  />
                  <MetricTile
                    label="Slots × Pitch"
                    value={`${kerfResult.slotCount} slots`}
                    sub={`Pitch ${fmtLen(kerfResult.pitchMm, unit, 1, 2)}`}
                  />
                  <MetricTile
                    label="End Bridge (Each)"
                    value={fmtLen(kerfResult.actualEndBridgeMm, unit, 1, 2)}
                    sub={`Weld cut ${fmtLen(kerfResult.totalCutLengthMm, unit, 0, 2)}`}
                  />
                </div>

                {/* Visual Bend-Line Slot Diagram */}
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700">
                    <span>Scribed Bend-Line Slot Pattern (Symmetric End Bridges)</span>
                    <span className="font-mono text-slate-500">
                      Weld fill vol: {(kerfResult.weldFillVolumeMm3 / 1000).toFixed(2)} cm³
                    </span>
                  </div>
                  <div className="w-full h-9 rounded bg-slate-200 border border-slate-300 relative overflow-hidden flex items-center">
                    <div className="w-full h-0.5 bg-slate-400/70 absolute left-0 right-0" />
                    {kerfResult.slotPositionsMm.map((slot, idx) => {
                      const leftPct = (slot.startMm / kerfInput.bendLengthMm) * 100;
                      const widthPct =
                        ((slot.endMm - slot.startMm) / kerfInput.bendLengthMm) * 100;
                      return (
                        <div
                          key={idx}
                          title={`Slot #${idx + 1}: ${fmtLen(slot.startMm, unit, 1, 2)} → ${fmtLen(slot.endMm, unit, 1, 2)}`}
                          className="absolute h-3 bg-rose-600 rounded-[2px] shadow-xs"
                          style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        />
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                    <span>0</span>
                    <span>Red = Cut Through · Grey = Intact Hinge Bridges</span>
                    <span>{fmtLen(kerfInput.bendLengthMm, unit, 1, 2)}</span>
                  </div>
                </div>

                <WarningList warnings={kerfResult.warnings} />
              </div>
            </div>
          )}

          {/* 2. BUMP-FORMING CALCULATOR */}
          {activeCalc === 'bump-form' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                <NumberField
                  label={`Target Inside Radius (${lenUnit})`}
                  value={toDisplayLen(bumpInput.insideRadiusMm, unit)}
                  step={unit === 'in' ? 0.25 : 5}
                  min={unit === 'in' ? 0.25 : 5}
                  onChange={(v) =>
                    setBumpInput((p) => ({ ...p, insideRadiusMm: fromDisplayLen(v, unit) }))
                  }
                />
                <NumberField
                  label={`Sheet Thickness (${lenUnit})`}
                  value={toDisplayLen(bumpInput.thicknessMm, unit)}
                  step={unit === 'in' ? 0.015 : 0.2}
                  min={unit === 'in' ? 0.015 : 0.3}
                  onChange={(v) =>
                    setBumpInput((p) => ({ ...p, thicknessMm: fromDisplayLen(v, unit) }))
                  }
                />
                <NumberField
                  label="Total Bend Angle (deg)"
                  value={bumpInput.totalBendAngleDeg}
                  step={5}
                  min={5}
                  max={360}
                  onChange={(v) => setBumpInput((p) => ({ ...p, totalBendAngleDeg: v }))}
                />
                <NumberField
                  label="Number of Hits (N)"
                  value={bumpInput.hitCount}
                  step={1}
                  min={2}
                  max={120}
                  onChange={(v) => setBumpInput((p) => ({ ...p, hitCount: Math.round(v) }))}
                />
                <div className="col-span-2">
                  <NumberField
                    label="Neutral Axis K-Factor (0.35–0.50)"
                    value={bumpInput.kFactor}
                    step={0.01}
                    min={0.3}
                    max={0.5}
                    onChange={(v) => setBumpInput((p) => ({ ...p, kFactor: v }))}
                  />
                </div>
              </div>

              <div className="lg:col-span-7 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <MetricTile
                    label="Angle per Bump"
                    value={`${bumpResult.anglePerHitDeg.toFixed(2)}°`}
                    sub={`${bumpInput.hitCount} equal hits`}
                    accent="blue"
                  />
                  <MetricTile
                    label="Flat Mark Pitch"
                    value={fmtLen(bumpResult.flatMarkPitchMm, unit, 2, 3)}
                    sub={`Arc ${fmtLen(bumpResult.flatArcLengthMm, unit, 1, 2)}`}
                    accent="emerald"
                  />
                  <MetricTile
                    label="Max Facet Error"
                    value={fmtLen(bumpResult.outsideSagittaErrorMm, unit, 3, 4)}
                    sub={bumpResult.outsideSagittaErrorMm <= 0.25 ? 'Visually smooth' : 'Noticeable facets'}
                  />
                  <MetricTile
                    label="Min V-Die (6T)"
                    value={fmtLen(bumpResult.minVDieForThicknessMm, unit, 1, 2)}
                    sub={`2×Pitch = ${fmtLen(bumpResult.recommendedMaxVDieMm, unit, 1, 2)}`}
                  />
                </div>

                <div className="rounded-lg border border-slate-200 overflow-hidden">
                  <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-[11px] font-semibold text-slate-700">
                    <span>Flat-Blank Hit Line Positions (from Tangent Start)</span>
                    <span className="font-mono text-slate-500">
                      Showing {Math.min(bumpResult.hitMarksMm.length, 16)} of{' '}
                      {bumpResult.hitMarksMm.length} hits
                    </span>
                  </div>
                  <div className="p-2.5 grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-h-36 overflow-y-auto text-[11px] font-mono">
                    {bumpResult.hitMarksMm.slice(0, 24).map((m) => (
                      <div
                        key={m.hitNumber}
                        className="px-2 py-1 rounded bg-slate-50 border border-slate-200/80 flex items-center justify-between"
                      >
                        <span className="text-slate-500">#{m.hitNumber}</span>
                        <span className="font-semibold text-slate-900">
                          {fmtLen(m.posFromStartMm, unit, 1, 2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <WarningList warnings={bumpResult.warnings} />
              </div>
            </div>
          )}

          {/* 3. PAPER-WRAP INDEXING CALCULATOR + 1:1 PDF */}
          {activeCalc === 'paper-wrap' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                <NumberField
                  label={`Tube / Shaft OD (${lenUnit})`}
                  value={toDisplayLen(wrapInput.outerDiameterMm, unit)}
                  step={unit === 'in' ? 0.125 : 1}
                  min={unit === 'in' ? 0.25 : 5}
                  onChange={(v) =>
                    setWrapInput((p) => ({ ...p, outerDiameterMm: fromDisplayLen(v, unit) }))
                  }
                />
                <NumberField
                  label="Equal Divisions (N)"
                  value={wrapInput.divisions}
                  step={1}
                  min={2}
                  max={72}
                  onChange={(v) => setWrapInput((p) => ({ ...p, divisions: Math.round(v) }))}
                />
                <NumberField
                  label="Paper Thickness (mm)"
                  value={wrapInput.paperThicknessMm}
                  step={0.01}
                  min={0}
                  max={1}
                  onChange={(v) => setWrapInput((p) => ({ ...p, paperThicknessMm: v }))}
                />
                <NumberField
                  label={`Printed Strip Width (${lenUnit})`}
                  value={toDisplayLen(wrapInput.stripWidthMm, unit)}
                  step={unit === 'in' ? 0.25 : 2}
                  min={unit === 'in' ? 0.6 : 15}
                  max={unit === 'in' ? 3.1 : 80}
                  onChange={(v) =>
                    setWrapInput((p) => ({ ...p, stripWidthMm: fromDisplayLen(v, unit) }))
                  }
                />
                <div className="col-span-2 flex flex-wrap gap-1.5 pt-1">
                  {[4, 6, 8, 12, 16, 24, 36].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setWrapInput((p) => ({ ...p, divisions: n }))}
                      className={`px-2 py-1 rounded text-[11px] font-mono font-semibold border cursor-pointer ${
                        wrapInput.divisions === n
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {n} div ({(360 / n).toFixed(0)}°)
                    </button>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-7 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <MetricTile
                    label="Wrap Strip Length"
                    value={fmtLen(wrapResult.effectiveCircumferenceMm, unit, 2, 3)}
                    sub={`+${wrapResult.paperCorrectionMm.toFixed(2)} mm paper corr.`}
                    accent="blue"
                  />
                  <MetricTile
                    label="Tick Pitch (C/N)"
                    value={fmtLen(wrapResult.divisionPitchMm, unit, 2, 3)}
                    sub={`${wrapResult.angleStepDeg.toFixed(2)}° per step`}
                    accent="emerald"
                  />
                  <MetricTile
                    label="Caliper Chord Check"
                    value={fmtLen(wrapResult.caliperCheckChordMm, unit, 2, 3)}
                    sub="Between adjacent marks"
                  />
                  <MetricTile
                    label="Bare Metal π·D"
                    value={fmtLen(wrapResult.bareCircumferenceMm, unit, 2, 3)}
                    sub={`80 gsm ≈ 0.10 mm`}
                  />
                </div>

                <div className="p-3.5 rounded-lg bg-blue-50/70 border border-blue-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold text-slate-900">
                      Print Ready-to-Cut 1:1 Indexing Strip PDF
                    </div>
                    <p className="text-[11px] text-slate-600">
                      Includes exact tick marks on both edges, angle labels, 20 mm shaded overlap
                      tape tab, and a 100.0 mm / 4.000 in caliper calibration ruler (auto-tiles if
                      circumference exceeds 1 sheet).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => exportPaperWrapIndexingPdf(wrapResult, unit)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs shrink-0 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export 1:1 Wrap Strip PDF
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 4. THERMAL SHRINK-FIT CALCULATOR */}
          {activeCalc === 'thermal-fit' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                <NumberField
                  label={`Nominal Bore / Shaft (${lenUnit})`}
                  value={toDisplayLen(shrinkInput.nominalDiameterMm, unit)}
                  step={unit === 'in' ? 0.1 : 1}
                  min={unit === 'in' ? 0.2 : 5}
                  onChange={(v) =>
                    setShrinkInput((p) => ({ ...p, nominalDiameterMm: fromDisplayLen(v, unit) }))
                  }
                />
                <NumberField
                  label="Interference δ (µm)"
                  value={Number((shrinkInput.interferenceMm * 1000).toFixed(1))}
                  step={5}
                  min={0}
                  max={500}
                  onChange={(v) => setShrinkInput((p) => ({ ...p, interferenceMm: v / 1000 }))}
                />
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Outer Housing Alloy
                  </label>
                  <select
                    value={shrinkInput.housingAlloyId}
                    onChange={(e) =>
                      setShrinkInput((p) => ({
                        ...p,
                        housingAlloyId: e.target.value as ShrinkFitAlloyId,
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
                  >
                    {Object.values(SHRINK_FIT_ALLOYS).map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Inner Shaft / Bearing Alloy
                  </label>
                  <select
                    value={shrinkInput.shaftAlloyId}
                    onChange={(e) =>
                      setShrinkInput((p) => ({
                        ...p,
                        shaftAlloyId: e.target.value as ShrinkFitAlloyId,
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
                  >
                    {Object.values(SHRINK_FIT_ALLOYS).map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
                <NumberField
                  label="Housing Oven Temp (°C)"
                  value={shrinkInput.housingTempC}
                  step={5}
                  min={20}
                  max={350}
                  onChange={(v) => setShrinkInput((p) => ({ ...p, housingTempC: v }))}
                />
                <NumberField
                  label="Inner Chilled Temp (°C)"
                  value={shrinkInput.shaftTempC}
                  step={5}
                  min={-196}
                  max={30}
                  onChange={(v) => setShrinkInput((p) => ({ ...p, shaftTempC: v }))}
                />
                <div className="col-span-2 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShrinkInput((p) => ({ ...p, shaftTempC: -18 }))}
                    className="px-2 py-1 rounded text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                  >
                    Freezer (-18 °C)
                  </button>
                  <button
                    type="button"
                    onClick={() => setShrinkInput((p) => ({ ...p, shaftTempC: -78.5 }))}
                    className="px-2 py-1 rounded text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                  >
                    Dry Ice (-78.5 °C)
                  </button>
                  <button
                    type="button"
                    onClick={() => setShrinkInput((p) => ({ ...p, housingTempC: 110 }))}
                    className="px-2 py-1 rounded text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                  >
                    Safe Bearing/Alu (110 °C)
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <MetricTile
                    label="Net Assembly Slip"
                    value={`${(shrinkResult.netAssemblyClearanceMm * 1000).toFixed(1)} µm`}
                    sub={shrinkResult.willDropIn ? 'Clean drop-in fit' : 'Still interference!'}
                    accent={shrinkResult.willDropIn ? 'emerald' : 'rose'}
                  />
                  <MetricTile
                    label="Housing Expansion"
                    value={`+${(shrinkResult.housingExpansionMm * 1000).toFixed(1)} µm`}
                    sub={`α = ${(shrinkResult.housingAlloy.ctePerK * 1e6).toFixed(1)} µm/m·K`}
                  />
                  <MetricTile
                    label="Inner Contraction"
                    value={`+${(shrinkResult.shaftContractionMm * 1000).toFixed(1)} µm`}
                    sub={`α = ${(shrinkResult.shaftAlloy.ctePerK * 1e6).toFixed(1)} µm/m·K`}
                  />
                  <MetricTile
                    label="Min Oven Temp (25 µm)"
                    value={`${shrinkResult.requiredHousingTempC.toFixed(0)} °C`}
                    sub={`Max safe: ${shrinkResult.housingAlloy.maxSafeHeatC} °C`}
                    accent="blue"
                  />
                </div>

                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Alloy limit note:</strong> {shrinkResult.housingAlloy.heatLimitNote}
                  </span>
                </div>

                <WarningList warnings={shrinkResult.warnings} />
              </div>
            </div>
          )}

          {/* 5. ±20° CASTER & STRING-BOX TOE CALCULATOR */}
          {activeCalc === 'caster-toe' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                <NumberField
                  label="Steering Sweep Angle ±θ (deg)"
                  value={casterInput.sweepAngleDeg}
                  step={1}
                  min={5}
                  max={35}
                  onChange={(v) => setCasterInput((p) => ({ ...p, sweepAngleDeg: v }))}
                />
                <NumberField
                  label={`Rim Lip Measurement Span (${lenUnit})`}
                  value={toDisplayLen(casterInput.rimMeasurementSpanMm, unit)}
                  step={unit === 'in' ? 0.25 : 5}
                  min={unit === 'in' ? 6 : 150}
                  onChange={(v) =>
                    setCasterInput((p) => ({ ...p, rimMeasurementSpanMm: fromDisplayLen(v, unit) }))
                  }
                />
                <NumberField
                  label="Camber Steered Outward (deg)"
                  value={casterInput.camberTurnedOutDeg}
                  step={0.1}
                  min={-15}
                  max={15}
                  onChange={(v) => setCasterInput((p) => ({ ...p, camberTurnedOutDeg: v }))}
                />
                <NumberField
                  label="Camber Steered Inward (deg)"
                  value={casterInput.camberTurnedInDeg}
                  step={0.1}
                  min={-15}
                  max={15}
                  onChange={(v) => setCasterInput((p) => ({ ...p, camberTurnedInDeg: v }))}
                />
                <NumberField
                  label={`String → Front Rim Lip (${lenUnit})`}
                  value={toDisplayLen(casterInput.stringToFrontRimMm, unit)}
                  step={unit === 'in' ? 0.05 : 0.5}
                  min={0}
                  onChange={(v) =>
                    setCasterInput((p) => ({ ...p, stringToFrontRimMm: fromDisplayLen(v, unit) }))
                  }
                />
                <NumberField
                  label={`String → Rear Rim Lip (${lenUnit})`}
                  value={toDisplayLen(casterInput.stringToRearRimMm, unit)}
                  step={unit === 'in' ? 0.05 : 0.5}
                  min={0}
                  onChange={(v) =>
                    setCasterInput((p) => ({ ...p, stringToRearRimMm: fromDisplayLen(v, unit) }))
                  }
                />
                <div className="col-span-2">
                  <NumberField
                    label={`Tire Outer Diameter for Toe-at-Tread (${lenUnit})`}
                    value={toDisplayLen(casterInput.tireOuterDiameterMm, unit)}
                    step={unit === 'in' ? 0.25 : 5}
                    min={unit === 'in' ? 12 : 300}
                    onChange={(v) =>
                      setCasterInput((p) => ({ ...p, tireOuterDiameterMm: fromDisplayLen(v, unit) }))
                    }
                  />
                </div>
              </div>

              <div className="lg:col-span-7 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <MetricTile
                    label="Exact Caster Angle"
                    value={`${casterResult.exactCasterDeg.toFixed(2)}°`}
                    sub={`Multiplier ${casterResult.exactSweepMultiplier.toFixed(4)}×`}
                    accent="blue"
                  />
                  <MetricTile
                    label="Single-Wheel Toe"
                    value={`${Math.abs(casterResult.wheelToeAngleDeg).toFixed(2)}°`}
                    sub={`${casterResult.toeDirection} (${Math.abs(casterResult.wheelToeArcMin).toFixed(0)}′)`}
                    accent="emerald"
                  />
                  <MetricTile
                    label="Toe at Tire OD (1 Side)"
                    value={fmtLen(Math.abs(casterResult.wheelToeAtTireOdMm), unit, 2, 3)}
                    sub={`Rim Δ = ${fmtLen(Math.abs(casterResult.rimToeDeltaMm), unit, 2, 3)}`}
                  />
                  <MetricTile
                    label="Symmetric Total Toe"
                    value={fmtLen(Math.abs(casterResult.symmetricTotalToeAtTireMm), unit, 2, 3)}
                    sub={`${Math.abs(casterResult.symmetricTotalToeDeg).toFixed(2)}° total`}
                  />
                </div>

                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                  <strong>Sign check:</strong> Front rim distance <em>larger</em> than rear rim
                  distance means the leading edge of the wheel points inward toward the car (
                  <strong>Toe-In</strong>). The ±{casterInput.sweepAngleDeg}° sweep cancels
                  kingpin inclination (KPI) completely!
                </div>

                <WarningList warnings={casterResult.warnings} />
              </div>
            </div>
          )}

          {/* 6. DIAGONAL FRAME SQUARING CALCULATOR */}
          {activeCalc === 'diagonal-square' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                <NumberField
                  label={`Frame Length L (${lenUnit})`}
                  value={toDisplayLen(diagInput.lengthMm, unit)}
                  step={unit === 'in' ? 1 : 10}
                  min={unit === 'in' ? 1 : 10}
                  onChange={(v) =>
                    setDiagInput((p) => ({ ...p, lengthMm: fromDisplayLen(v, unit) }))
                  }
                />
                <NumberField
                  label={`Frame Width W (${lenUnit})`}
                  value={toDisplayLen(diagInput.widthMm, unit)}
                  step={unit === 'in' ? 1 : 10}
                  min={unit === 'in' ? 1 : 10}
                  onChange={(v) =>
                    setDiagInput((p) => ({ ...p, widthMm: fromDisplayLen(v, unit) }))
                  }
                />
                <NumberField
                  label={`Measured Diagonal D1 (${lenUnit})`}
                  value={toDisplayLen(diagInput.measuredDiag1Mm, unit)}
                  step={unit === 'in' ? 0.05 : 0.5}
                  min={unit === 'in' ? 1 : 10}
                  onChange={(v) =>
                    setDiagInput((p) => ({ ...p, measuredDiag1Mm: fromDisplayLen(v, unit) }))
                  }
                />
                <NumberField
                  label={`Measured Diagonal D2 (${lenUnit})`}
                  value={toDisplayLen(diagInput.measuredDiag2Mm, unit)}
                  step={unit === 'in' ? 0.05 : 0.5}
                  min={unit === 'in' ? 1 : 10}
                  onChange={(v) =>
                    setDiagInput((p) => ({ ...p, measuredDiag2Mm: fromDisplayLen(v, unit) }))
                  }
                />
              </div>

              <div className="lg:col-span-7 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <MetricTile
                    label="True Square Diagonal"
                    value={fmtLen(diagResult.targetSquareDiagonalMm, unit, 2, 3)}
                    sub="√(L² + W²)"
                    accent="blue"
                  />
                  <MetricTile
                    label="Diagonal Delta |D1−D2|"
                    value={fmtLen(diagResult.diagonalDeltaMm, unit, 2, 3)}
                    sub={diagResult.isSquareWithin1Mm ? 'Square ≤ 1.0 mm' : 'Needs racking'}
                    accent={diagResult.isSquareWithin1Mm ? 'emerald' : 'rose'}
                  />
                  <MetricTile
                    label="Angular Skew Error"
                    value={`${diagResult.angularSkewDeg.toFixed(2)}°`}
                    sub={`Corner ${diagResult.cornerAngle1Deg.toFixed(2)}°`}
                  />
                  <MetricTile
                    label="Lateral Rack Shift"
                    value={fmtLen(diagResult.lateralRackOffsetMm, unit, 2, 3)}
                    sub="Pull long diag by Δ/2"
                  />
                </div>

                <WarningList warnings={diagResult.warnings} />
              </div>
            </div>
          )}

          {/* Collapsible Live Equations Verifier */}
          <EquationsVerifierDrawer
            title="Live Analytical Formula Verifier"
            subtitle="Exact symbolic derivations and substituted values for the active garage calculator"
            equations={liveEquations}
          />
        </div>
      </section>

      {/* Filter & Search Bar for the Technique Playbook */}
      <section className="space-y-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Shop Playbook ({filteredTechniques.length} of {CLEVER_TECHNIQUES_CATALOG.length}{' '}
                techniques)
              </h2>
              <p className="text-xs text-slate-500">
                Search by expensive machine you want to replace (e.g., &ldquo;lathe&rdquo;,
                &ldquo;press brake&rdquo;, &ldquo;English wheel&rdquo;, &ldquo;alignment&rdquo;) or
                by hand tool.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <div className="relative flex-1 md:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search machine, tool, or technique..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
              {filteredTechniques.length > 0 &&
                filteredTechniques.length < CLEVER_TECHNIQUES_CATALOG.length && (
                  <button
                    type="button"
                    disabled={exportingPdfScope !== null}
                    onClick={() => handleExportPlaybookPdf('filtered')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold shrink-0 transition-colors cursor-pointer no-print"
                  >
                    {exportingPdfScope === 'filtered' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <FileDown className="w-3.5 h-3.5 text-blue-400" />
                    )}
                    Export Shown ({filteredTechniques.length}) PDF
                  </button>
                )}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <FilterChip
              active={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              label={`All Techniques (${CLEVER_TECHNIQUES_CATALOG.length})`}
            />
            <FilterChip
              active={selectedCategory === 'pinned'}
              onClick={() => setSelectedCategory('pinned')}
              label={`Pinned Favorites (${pinnedIds.length})`}
            />
            {CATEGORY_ORDER.map((cat) => (
              <FilterChip
                key={cat}
                active={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
                label={`${CLEVER_CATEGORY_META[cat].shortLabel} (${categoryCounts[cat]})`}
              />
            ))}
          </div>
        </div>

        {/* Technique Cards Grid */}
        {filteredTechniques.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-2">
            <Sparkles className="w-6 h-6 text-slate-400 mx-auto" />
            <div className="text-sm font-semibold text-slate-800">
              No clever techniques match your filter
            </div>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 underline cursor-pointer"
            >
              Reset search &amp; filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredTechniques.map((tech) => (
              <TechniqueCard
                key={tech.id}
                tech={tech}
                isPinned={pinnedIds.includes(tech.id)}
                isExpanded={Boolean(expandedIds[tech.id])}
                onTogglePin={() => togglePin(tech.id)}
                onToggleExpand={() => toggleExpand(tech.id)}
                onZoomDiagram={() => setZoomedTech(tech)}
                onOpenCalculator={
                  tech.calculatorId ? () => jumpToCalculator(tech.calculatorId!) : undefined
                }
                onNavigateTab={
                  tech.relatedTab ? () => onNavigateTab(tech.relatedTab!) : undefined
                }
              />
            ))}
          </div>
        )}
      </section>

      {/* Enlarged Blueprint Illustration Lightbox Modal */}
      {zoomedTech && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 no-print"
          onClick={() => setZoomedTech(null)}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-4xl w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[10.5px] font-mono uppercase tracking-wider text-amber-400">
                  Workshop Technical Illustration · Replaces {zoomedTech.replacesMachine}
                </div>
                <h3 className="text-sm sm:text-base font-bold truncate">{zoomedTech.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setZoomedTech(null)}
                aria-label="Close diagram preview"
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 bg-slate-100">
              <CleverTechniqueDiagram techniqueId={zoomedTech.id} className="shadow-sm" />
            </div>

            <div className="px-5 py-3.5 bg-white border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="text-slate-700">
                <span className="font-bold text-slate-900">Typical Accuracy: </span>
                <span className="font-mono">{zoomedTech.typicalAccuracy}</span>
                <span className="mx-2 text-slate-300">|</span>
                <span className="font-bold text-amber-800">Safety: </span>
                <span>{zoomedTech.safetyNote}</span>
              </div>
              <button
                type="button"
                onClick={() => setZoomedTech(null)}
                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold shrink-0 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

const TechniqueCard: React.FC<{
  tech: CleverTechniqueItem;
  isPinned: boolean;
  isExpanded: boolean;
  onTogglePin: () => void;
  onToggleExpand: () => void;
  onZoomDiagram: () => void;
  onOpenCalculator?: () => void;
  onNavigateTab?: () => void;
}> = ({
  tech,
  isPinned,
  isExpanded,
  onTogglePin,
  onToggleExpand,
  onZoomDiagram,
  onOpenCalculator,
  onNavigateTab,
}) => {
  const catMeta = CLEVER_CATEGORY_META[tech.category];
  return (
    <article className="bg-white rounded-xl border border-slate-200 shadow-xs hover:border-slate-300 transition-colors flex flex-col overflow-hidden">
      <div className="p-4 space-y-3">
        {/* Card Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`text-[10.5px] font-semibold px-2 py-0.5 rounded border ${CATEGORY_BADGE_CLASSES[tech.category]}`}
              >
                {catMeta.shortLabel}
              </span>
              <span className="text-[10.5px] font-mono text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                Accuracy: {tech.typicalAccuracy}
              </span>
            </div>
            <h3 className="text-sm font-bold text-slate-900 leading-snug">{tech.title}</h3>
          </div>

          <button
            type="button"
            onClick={onTogglePin}
            title={isPinned ? 'Remove from Pinned Favorites' : 'Pin to Shop Favorites'}
            className={`p-1.5 rounded-lg border transition-colors shrink-0 cursor-pointer no-print ${
              isPinned
                ? 'bg-amber-50 border-amber-300 text-amber-700'
                : 'bg-white border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            {isPinned ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
          </button>
        </div>

        {/* Technical Blueprint Illustration Preview (Click to Enlarge) */}
        <button
          type="button"
          onClick={onZoomDiagram}
          title="Click to enlarge technical illustration"
          className="group relative w-full rounded-lg overflow-hidden border border-slate-200 hover:border-blue-400 transition-colors text-left cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500/30"
        >
          <CleverTechniqueDiagram techniqueId={tech.id} compact />
          <span className="no-print absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-900/80 text-white text-[10px] font-semibold opacity-80 group-hover:opacity-100 transition-opacity">
            <Maximize2 className="w-3 h-3" />
            Enlarge
          </span>
        </button>

        {/* Replaces vs Simple Tools */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div className="p-2.5 rounded-lg bg-rose-50/70 border border-rose-200/80">
            <div className="text-[10px] font-bold uppercase tracking-wider text-rose-700">
              Replaces Expensive Machine
            </div>
            <div className="font-semibold text-slate-900 mt-0.5">{tech.replacesMachine}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200/80">
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1">
              <Wrench className="w-3 h-3" />
              Common Garage Tools
            </div>
            <div className="text-slate-800 mt-0.5 leading-snug">
              {tech.commonTools.slice(0, 2).join(' · ')}
              {tech.commonTools.length > 2 ? ` +${tech.commonTools.length - 2} more` : ''}
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">{tech.summary}</p>

        {/* Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={onToggleExpand}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-blue-700 transition-colors cursor-pointer"
          >
            {isExpanded ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" /> Hide Step-by-Step Guide
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" /> Show Step-by-Step Guide ({tech.steps.length}{' '}
                steps)
              </>
            )}
          </button>

          <div className="flex flex-wrap items-center gap-1.5 no-print">
            {onOpenCalculator && (
              <button
                type="button"
                onClick={onOpenCalculator}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold transition-colors cursor-pointer"
              >
                <Calculator className="w-3 h-3" />
                Open Calculator
              </button>
            )}
            {onNavigateTab && tech.relatedTabLabel && (
              <button
                type="button"
                onClick={onNavigateTab}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold transition-colors cursor-pointer"
              >
                {tech.relatedTabLabel}
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Expandable Step-by-Step Playbook */}
      {isExpanded && (
        <div className="border-t border-slate-200 bg-slate-50/70 p-4 space-y-3 text-xs">
          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-600 mb-1">
              Full Tool List
            </div>
            <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
              {tech.commonTools.map((tool, i) => (
                <li key={i}>{tool}</li>
              ))}
            </ul>
          </div>

          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-600 mb-1">
              Step-by-Step Execution
            </div>
            <ol className="list-decimal pl-4 space-y-1 text-slate-800 leading-relaxed">
              {tech.steps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>

          {tech.proTips.length > 0 && (
            <div className="p-2.5 rounded-lg bg-blue-50/70 border border-blue-200/80 space-y-1">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-blue-800">
                Shop Pro Tips
              </div>
              <ul className="list-disc pl-4 space-y-0.5 text-slate-800">
                {tech.proTips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2 text-amber-950">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Safety &amp; Limits: </span>
              {tech.safetyNote}
            </div>
          </div>
        </div>
      )}
    </article>
  );
};

const FilterChip: React.FC<{ active: boolean; onClick: () => void; label: string }> = ({
  active,
  onClick,
  label,
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
      active
        ? 'bg-slate-900 text-white border-slate-900'
        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
    }`}
  >
    {label}
  </button>
);

const NumberField: React.FC<{
  label: string;
  value: number;
  step?: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
}> = ({ label, value, step = 1, min, max, onChange }) => (
  <div>
    <label className="block text-[11px] font-semibold text-slate-700 mb-1">{label}</label>
    <input
      type="number"
      value={Number.isFinite(value) ? value : 0}
      step={step}
      min={min}
      max={max}
      onChange={(e) => {
        const parsed = parseFloat(e.target.value);
        if (Number.isFinite(parsed)) onChange(parsed);
      }}
      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
    />
  </div>
);

const MetricTile: React.FC<{
  label: string;
  value: string;
  sub: string;
  accent?: 'slate' | 'blue' | 'emerald' | 'rose';
}> = ({ label, value, sub, accent = 'slate' }) => {
  const accentCls =
    accent === 'blue'
      ? 'bg-blue-50/70 border-blue-200 text-blue-900'
      : accent === 'emerald'
        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
        : accent === 'rose'
          ? 'bg-rose-50/70 border-rose-200 text-rose-900'
          : 'bg-slate-50 border-slate-200 text-slate-900';
  return (
    <div className={`p-2.5 rounded-lg border ${accentCls}`}>
      <div className="text-[10px] font-semibold uppercase tracking-wider opacity-75">{label}</div>
      <div className="text-sm font-bold font-mono tabular-nums mt-0.5">{value}</div>
      <div className="text-[10.5px] opacity-80 truncate">{sub}</div>
    </div>
  );
};

const WarningList: React.FC<{ warnings: string[] }> = ({ warnings }) => {
  if (warnings.length === 0) return null;
  return (
    <div className="space-y-1.5">
      {warnings.map((w, i) => (
        <div
          key={i}
          className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2 text-xs text-amber-900"
        >
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>{w}</span>
        </div>
      ))}
    </div>
  );
};
