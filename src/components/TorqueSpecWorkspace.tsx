import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Printer,
  RotateCcw,
  Search,
  Wrench,
} from 'lucide-react';
import {
  FastenerGradeId,
  FastenerLubeCondition,
  FastenerThreadCoarseness,
  FastenerTorqueInput,
  FastenerUnitStandard,
  MotorsportPresetCategory,
  TighteningMethod,
  UnitSystem,
} from '../types/engineering';
import { exportTorqueMatrixCSV, exportTorqueShopCardHTML } from '../utils/exporters';
import {
  buildFastenerComparisonMatrix,
  calculateFastenerTorque,
  createDefaultTorqueInput,
  FASTENER_GRADES,
  getGradesForStandard,
  getSizesForFilter,
  LUBE_COEFFICIENTS,
  MOTORSPORT_TORQUE_PRESETS,
} from '../utils/fastenerTorqueMath';
import { buildTorqueEquations } from '../utils/equationsCatalog';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';
import { BoltGripEngagementPanel } from './BoltGripEngagementPanel';

interface TorqueSpecWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  input: FastenerTorqueInput;
  onChange: (next: FastenerTorqueInput) => void;
  onReset: () => void;
}

export const TorqueSpecWorkspace: React.FC<TorqueSpecWorkspaceProps> = ({
  unit,
  onUnitChange,
  input,
  onChange,
  onReset,
}) => {
  const [activeSubMode, setActiveSubMode] = useState<'torque' | 'grip-shear'>('torque');
  const [matrixSearch, setMatrixSearch] = useState('');
  const [presetCategory, setPresetCategory] = useState<'all' | MotorsportPresetCategory>('all');
  const [matrixShowAngle, setMatrixShowAngle] = useState(true);

  const availableSizes = useMemo(
    () => getSizesForFilter(input.standard, input.coarseness),
    [input.standard, input.coarseness]
  );

  const availableGrades = useMemo(
    () => getGradesForStandard(input.standard),
    [input.standard]
  );

  const result = useMemo(() => calculateFastenerTorque(input), [input]);
  const torqueEquations = useMemo(
    () => buildTorqueEquations(input, result),
    [input, result]
  );

  const matrix = useMemo(
    () =>
      buildFastenerComparisonMatrix(
        input.standard,
        input.coarseness,
        input.lube,
        input.gripLengthMm
      ),
    [input.standard, input.coarseness, input.lube, input.gripLengthMm]
  );

  const filteredMatrix = useMemo(() => {
    const q = matrixSearch.trim().toLowerCase();
    if (!q) return matrix;
    return matrix.filter(
      (r) =>
        r.size.designation.toLowerCase().includes(q) ||
        r.size.hexAcrossFlatsLabel.toLowerCase().includes(q) ||
        r.size.tapDrillLabel.toLowerCase().includes(q)
    );
  }, [matrix, matrixSearch]);

  const filteredPresets = useMemo(() => {
    if (presetCategory === 'all') return MOTORSPORT_TORQUE_PRESETS;
    return MOTORSPORT_TORQUE_PRESETS.filter((p) => p.category === presetCategory);
  }, [presetCategory]);

  const handleStandardChange = (nextStd: FastenerUnitStandard) => {
    if (nextStd === input.standard) return;
    const nextSizes = getSizesForFilter(nextStd, input.coarseness);
    const nextGrades = getGradesForStandard(nextStd);
    const defaultSize =
      nextStd === 'metric'
        ? nextSizes.find((s) => s.id.startsWith('m10'))?.id ?? nextSizes[0].id
        : nextSizes.find((s) => s.id.startsWith('3/8'))?.id ?? nextSizes[0].id;
    const defaultGrade: FastenerGradeId = nextStd === 'metric' ? '10.9' : 'gr8';
    onChange({
      ...input,
      standard: nextStd,
      sizeId: defaultSize,
      gradeId: nextGrades.some((g) => g.id === defaultGrade)
        ? defaultGrade
        : nextGrades[0].id,
    });
  };

  const handleCoarsenessChange = (nextCoarseness: FastenerThreadCoarseness) => {
    if (nextCoarseness === input.coarseness) return;
    const nextSizes = getSizesForFilter(input.standard, nextCoarseness);
    const currentDia = result.size.nominalDiaMm;
    const closest =
      nextSizes.reduce((best, cand) =>
        Math.abs(cand.nominalDiaMm - currentDia) <
        Math.abs(best.nominalDiaMm - currentDia)
          ? cand
          : best
      , nextSizes[0]) ?? nextSizes[0];
    onChange({
      ...input,
      coarseness: nextCoarseness,
      sizeId: closest.id,
    });
  };

  const handleGradeChange = (gradeId: FastenerGradeId) => {
    const grade = FASTENER_GRADES.find((g) => g.id === gradeId);
    onChange({
      ...input,
      gradeId,
      targetUtilPct: grade ? grade.defaultTargetUtilPct : input.targetUtilPct,
    });
  };

  const applyQuickPreset = (
    key: 'm10-109' | 'm12-clevis' | 'tty-angle' | 'arp-rod' | 'm8-cage'
  ) => {
    if (key === 'm10-109') {
      onChange({
        standard: 'metric',
        coarseness: 'coarse',
        sizeId: 'm10-1.5',
        gradeId: '10.9',
        lube: 'lightly-oiled',
        method: 'multi-stage-torque',
        targetUtilPct: 90,
        gripLengthMm: 25,
      });
    } else if (key === 'm12-clevis') {
      onChange({
        standard: 'metric',
        coarseness: 'fine',
        sizeId: 'm12-1.5',
        gradeId: '10.9',
        lube: 'lightly-oiled',
        method: 'torque-angle',
        targetUtilPct: 90,
        gripLengthMm: 38,
      });
    } else if (key === 'tty-angle') {
      onChange({
        standard: 'metric',
        coarseness: 'fine',
        sizeId: 'm12-1.5',
        gradeId: '10.9',
        lube: 'lightly-oiled',
        method: 'torque-angle',
        targetUtilPct: 96,
        gripLengthMm: 75,
      });
    } else if (key === 'arp-rod') {
      onChange({
        standard: 'imperial',
        coarseness: 'fine',
        sizeId: '3/8-24',
        gradeId: 'arp-2000',
        lube: 'moly-arp',
        method: 'torque-angle',
        targetUtilPct: 84,
        gripLengthMm: 32,
      });
    } else {
      onChange({
        standard: 'metric',
        coarseness: 'coarse',
        sizeId: 'm8-1.25',
        gradeId: '8.8',
        lube: 'dry-zinc',
        method: 'multi-stage-torque',
        targetUtilPct: 88,
        gripLengthMm: 12,
      });
    }
  };

  // Protractor SVG geometry for Angle Turn dial
  const protractorGauge = useMemo(() => {
    const cx = 110;
    const cy = 105;
    const rOuter = 74;
    const rArc = 58;
    const angle = result.turnAngleDeg;
    const startRad = -Math.PI / 2; // 12 o'clock
    const endRad = startRad + (angle * Math.PI) / 180;
    const x1 = cx + rArc * Math.cos(startRad);
    const y1 = cy + rArc * Math.sin(startRad);
    const x2 = cx + rArc * Math.cos(endRad);
    const y2 = cy + rArc * Math.sin(endRad);
    const largeArc = angle > 180 ? 1 : 0;
    const arcPath = `M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rArc} ${rArc} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
    const rimPath = `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rArc} ${rArc} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;

    // Hex head polygon (rotated to final angle in torque-angle mode)
    const hexR = 26;
    const hexPts = Array.from({ length: 6 }, (_, i) => {
      const a = (i * 60 - 90) * (Math.PI / 180);
      return `${(cx + hexR * Math.cos(a)).toFixed(1)},${(cy + hexR * Math.sin(a)).toFixed(1)}`;
    }).join(' ');

    const endMarkerX = cx + rOuter * Math.cos(endRad);
    const endMarkerY = cy + rOuter * Math.sin(endRad);

    return { cx, cy, rOuter, rArc, arcPath, rimPath, hexPts, endMarkerX, endMarkerY };
  }, [result.turnAngleDeg]);

  const gripDisplay =
    unit === 'in'
      ? Number((input.gripLengthMm / 25.4).toFixed(2))
      : Number(input.gripLengthMm.toFixed(1));

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Fastener Torque &amp; Angle Tightening Lookup
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            ISO 898-1 (4.6 / 8.8 / 10.9 / 12.9), SAE J429 (Grade 5 / 8) &amp; ARP Torque-Angle Staging Calculator (VDI 2230 Friction Mechanics)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportTorqueShopCardHTML(input, result, matrix)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-blue-600" />
            Print Shop Torque Card
          </button>
          <button
            type="button"
            onClick={() => exportTorqueMatrixCSV(input, matrix, result.lubeLabel)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            Export Matrix CSV
          </button>

          <div
            role="group"
            aria-label="Unit system"
            className="flex items-center bg-slate-100 p-1 rounded-md border border-slate-200"
          >
            {(
              [
                { id: 'mm', label: 'Metric (mm)' },
                { id: 'in', label: 'Imperial (in)' },
              ] as const
            ).map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => onUnitChange(u.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  unit === u.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {u.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Torque workspace mode"
          className="inline-flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 gap-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeSubMode === 'torque'}
            onClick={() => setActiveSubMode('torque')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeSubMode === 'torque'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Torque &amp; Preload Lookup
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeSubMode === 'grip-shear'}
            onClick={() => setActiveSubMode('grip-shear')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeSubMode === 'grip-shear'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Bolt Grip, Shear Plane &amp; Thread Engagement
          </button>
        </div>
      </div>

      {activeSubMode === 'grip-shear' ? (
        <BoltGripEngagementPanel unit={unit} />
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Configurator Sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Wrench className="w-4 h-4 text-blue-600" />
                Fastener Lookup Setup
              </h2>
              <button
                type="button"
                onClick={onReset}
                title="Reset fastener defaults"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>

            {/* Quick Presets */}
            <div>
              <div className="text-[11px] font-medium text-slate-500 mb-1.5">
                Quick Shop Lookups
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => applyQuickPreset('m10-109')}
                  className="px-2 py-1.5 text-[11px] font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
                >
                  M10 10.9 Chassis
                </button>
                <button
                  type="button"
                  onClick={() => applyQuickPreset('m12-clevis')}
                  className="px-2 py-1.5 text-[11px] font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
                >
                  M12×1.5 4-Link
                </button>
                <button
                  type="button"
                  onClick={() => applyQuickPreset('tty-angle')}
                  className="px-2 py-1.5 text-[11px] font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
                >
                  M12 TTY +Angle
                </button>
                <button
                  type="button"
                  onClick={() => applyQuickPreset('arp-rod')}
                  className="px-2 py-1.5 text-[11px] font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
                >
                  3/8&quot; ARP2000 Rod
                </button>
                <button
                  type="button"
                  onClick={() => applyQuickPreset('m8-cage')}
                  className="col-span-2 px-2 py-1.5 text-[11px] font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
                >
                  M8 8.8 Rollcage Footplate (FIA/MSUK)
                </button>
              </div>
            </div>

            {/* Thread Standard & Coarseness */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Thread System
                </label>
                <div className="grid grid-cols-2 bg-slate-100 p-0.5 rounded border border-slate-200">
                  {(
                    [
                      { id: 'metric', label: 'Metric' },
                      { id: 'imperial', label: 'SAE/ARP' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleStandardChange(item.id)}
                      className={`py-1 text-[11px] font-medium rounded cursor-pointer ${
                        input.standard === item.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Thread Pitch
                </label>
                <div className="grid grid-cols-2 bg-slate-100 p-0.5 rounded border border-slate-200">
                  {(
                    [
                      {
                        id: 'coarse',
                        label: input.standard === 'metric' ? 'Coarse' : 'UNC',
                      },
                      {
                        id: 'fine',
                        label: input.standard === 'metric' ? 'Fine' : 'UNF',
                      },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleCoarsenessChange(item.id)}
                      className={`py-1 text-[11px] font-medium rounded cursor-pointer ${
                        input.coarseness === item.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Fastener Size */}
            <div>
              <label
                htmlFor="torque-size-select"
                className="block text-[11px] font-medium text-slate-600 mb-1"
              >
                Bolt / Stud Diameter &amp; Pitch
              </label>
              <select
                id="torque-size-select"
                value={result.size.id}
                onChange={(e) => onChange({ ...input, sizeId: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md font-mono text-slate-900 focus:outline-none focus:border-blue-500"
              >
                {availableSizes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.designation} (Hex {s.hexAcrossFlatsLabel})
                  </option>
                ))}
              </select>
            </div>

            {/* Grade / Property Class */}
            <div>
              <label
                htmlFor="torque-grade-select"
                className="block text-[11px] font-medium text-slate-600 mb-1"
              >
                Fastener Grade / Property Class
              </label>
              <select
                id="torque-grade-select"
                value={result.grade.id}
                onChange={(e) => handleGradeChange(e.target.value as FastenerGradeId)}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-500"
              >
                {availableGrades.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
              <div className="mt-1.5 p-2 bg-slate-50 border border-slate-200 rounded text-[11px] text-slate-600 space-y-0.5">
                <div className="flex justify-between">
                  <span>Head Marking:</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {result.grade.headMarking}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Yield / UTS:</span>
                  <span className="font-mono text-slate-800">
                    {result.grade.yieldMPa} / {result.grade.utsMPa} MPa
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 pt-0.5">
                  {result.grade.typicalUse}
                </div>
              </div>
            </div>

            {/* Lubrication Condition */}
            <div>
              <label
                htmlFor="torque-lube-select"
                className="block text-[11px] font-medium text-slate-600 mb-1"
              >
                Thread &amp; Underhead Lubrication (&mu;)
              </label>
              <select
                id="torque-lube-select"
                value={input.lube}
                onChange={(e) =>
                  onChange({ ...input, lube: e.target.value as FastenerLubeCondition })
                }
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-500"
              >
                {(Object.keys(LUBE_COEFFICIENTS) as FastenerLubeCondition[]).map((k) => (
                  <option key={k} value={k}>
                    {LUBE_COEFFICIENTS[k].label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[10px] text-slate-500 leading-snug">
                {LUBE_COEFFICIENTS[input.lube].note}
              </p>
            </div>

            {/* Tightening Strategy */}
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Tightening Method
              </label>
              <div className="grid grid-cols-2 bg-slate-100 p-0.5 rounded border border-slate-200">
                {(
                  [
                    { id: 'multi-stage-torque', label: 'Multi-Stage Torque' },
                    { id: 'torque-angle', label: 'Torque + Angle' },
                  ] as Array<{ id: TighteningMethod; label: string }>
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChange({ ...input, method: m.id })}
                    className={`py-1.5 px-1 text-[11px] font-medium rounded cursor-pointer ${
                      input.method === m.id
                        ? 'bg-white text-blue-700 shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Utilization & Grip Length */}
            <div className="space-y-3 pt-1 border-t border-slate-100">
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-medium text-slate-600">
                    Yield Utilization Target
                  </span>
                  <span className="font-mono font-semibold text-blue-700">
                    {input.targetUtilPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={55}
                  max={100}
                  step={1}
                  value={input.targetUtilPct}
                  onChange={(e) =>
                    onChange({ ...input, targetUtilPct: Number(e.target.value) })
                  }
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>55% Conservative</span>
                  <span>85–90% Std</span>
                  <span>100% TTY</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <label htmlFor="torque-grip-input" className="font-medium text-slate-600">
                    Clamped Grip Stack ({unit})
                  </label>
                  <span className="text-[10px] text-slate-400">
                    Affects +Angle° &amp; Stretch
                  </span>
                </div>
                <input
                  id="torque-grip-input"
                  type="number"
                  min={unit === 'in' ? 0.25 : 6}
                  max={unit === 'in' ? 8 : 200}
                  step={unit === 'in' ? 0.05 : 1}
                  value={gripDisplay}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!Number.isFinite(val)) return;
                    const mm = unit === 'in' ? val * 25.4 : val;
                    onChange({ ...input, gripLengthMm: Math.max(5, Math.min(250, mm)) });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
                />
              </div>
            </div>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-5">
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500">
                {input.method === 'torque-angle'
                  ? 'Equivalent Target Torque'
                  : 'Final Tightening Torque'}
              </div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                {result.finalTorqueNm}{' '}
                <span className="text-sm font-semibold text-slate-500">N·m</span>
              </div>
              <div className="mt-1 text-xs font-mono tabular-nums text-blue-700">
                {result.finalTorqueLbFt} lb-ft · {result.finalTorqueLbIn.toLocaleString()} lb-in ·{' '}
                {result.finalTorqueKgfM} kgf·m
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500">
                Snug + Angle Tightening Stage
              </div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-blue-700">
                +{result.turnAngleDeg}°
                <span className="text-sm font-semibold text-slate-500 ml-1.5">
                  ({result.hexFlatsEquiv} flats)
                </span>
              </div>
              <div className="mt-1 text-xs font-mono tabular-nums text-slate-600">
                From {result.snugTorqueNm} N·m ({result.snugTorqueLbFt} lb-ft) snug
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500">
                Achieved Axial Clamp Load
              </div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                {result.clampLoadKN}{' '}
                <span className="text-sm font-semibold text-slate-500">kN</span>
              </div>
              <div className="mt-1 text-xs font-mono tabular-nums text-slate-600">
                {result.clampLoadLbf.toLocaleString()} lbf · Nut K = {result.nutFactorK}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500">
                Wrench Size &amp; Tap / Drill
              </div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                {result.size.hexAcrossFlatsLabel}
              </div>
              <div className="mt-1 text-xs font-mono text-slate-600">
                Allen {result.size.allenSocketLabel} · Tap {result.size.tapDrillLabel}
              </div>
            </div>
          </div>

          {/* Warnings */}
          {result.warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 space-y-1.5">
              {result.warnings.map((w, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Stage Sequence Cards + Angle Protractor Dial */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-8 bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Step-by-Step Tightening Sequence — {result.size.designation} ({result.grade.shortLabel})
                  </h2>
                  <p className="text-xs text-slate-500">
                    {result.lubeLabel} · &mu;<sub>thread</sub> = {result.muThread.toFixed(3)} · Max Safe (100% Yield): {result.maxSafeTorqueNm} N·m
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-600 bg-slate-100 px-2 py-1 rounded border border-slate-200">
                  {input.method === 'torque-angle' ? 'Torque + Angle Method' : '3-Stage Torque Method'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {result.stages.map((st) => (
                  <div
                    key={st.stepNumber}
                    className={`rounded-lg border p-3.5 flex flex-col justify-between ${
                      st.actionType === 'angle'
                        ? 'border-blue-300 bg-blue-50/50'
                        : st.stepNumber === result.stages.length && st.actionType === 'torque'
                          ? 'border-emerald-300 bg-emerald-50/40'
                          : 'border-slate-200 bg-slate-50/50'
                    }`}
                  >
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        {st.title}
                      </div>
                      <div className="mt-1.5 text-lg font-bold font-mono tabular-nums text-slate-900">
                        {st.actionType === 'torque' && (
                          <>
                            {st.torqueNm} N·m
                            <div className="text-xs font-medium text-blue-700">
                              {st.torqueLbFt} lb-ft ({st.torqueLbIn?.toLocaleString()} lb-in)
                            </div>
                          </>
                        )}
                        {st.actionType === 'angle' && (
                          <>
                            +{st.angleDeg}° Turn
                            <div className="text-xs font-medium text-blue-700">
                              {st.hexFlats} Hex Flats
                            </div>
                          </>
                        )}
                        {st.actionType === 'check' && (
                          <div className="flex items-center gap-1.5 text-emerald-700 text-base">
                            <CheckCircle2 className="w-4 h-4" />
                            Verify Marks
                          </div>
                        )}
                      </div>
                    </div>
                    <p className="mt-2.5 text-[11px] text-slate-600 leading-relaxed">
                      {st.instruction}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100 text-[11px]">
                <div className="bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5">
                  <div className="text-slate-500">Elastic Bolt Stretch</div>
                  <div className="font-mono font-semibold text-slate-900">
                    {result.boltStretchMm.toFixed(3)} mm ({result.boltStretchIn.toFixed(4)}&quot;)
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5">
                  <div className="text-slate-500">Proof / Yield Load</div>
                  <div className="font-mono font-semibold text-slate-900">
                    {result.proofLoadKN} / {result.yieldLoadKN} kN
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5">
                  <div className="text-slate-500">Min Engage (Steel)</div>
                  <div className="font-mono font-semibold text-slate-900">
                    {unit === 'in'
                      ? `${(result.minSteelEngageMm / 25.4).toFixed(2)} in`
                      : `${result.minSteelEngageMm} mm`}{' '}
                    (1.0×D)
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5">
                  <div className="text-slate-500">Min Engage (Alum)</div>
                  <div className="font-mono font-semibold text-slate-900">
                    {unit === 'in'
                      ? `${(result.minAluminumEngageMm / 25.4).toFixed(2)} in`
                      : `${result.minAluminumEngageMm} mm`}{' '}
                    (1.8×D)
                  </div>
                </div>
              </div>
            </div>

            {/* Angle Turn Protractor Dial SVG */}
            <div className="xl:col-span-4 bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between">
              <div className="text-xs font-semibold text-slate-900 mb-1">
                Angle-Tightening Protractor Gauge
              </div>
              <div className="flex justify-center">
                <svg
                  viewBox="0 0 220 205"
                  className="w-full max-w-[230px] h-auto"
                  aria-label="Angle tightening protractor gauge"
                >
                  {/* Degree ring */}
                  <circle
                    cx={protractorGauge.cx}
                    cy={protractorGauge.cy}
                    r={protractorGauge.rOuter}
                    fill="#f8fafc"
                    stroke="#cbd5e1"
                    strokeWidth={1.5}
                  />
                  {/* Hex flat 60-degree radial ticks */}
                  {[0, 60, 120, 180, 240, 300].map((deg) => {
                    const rad = ((deg - 90) * Math.PI) / 180;
                    const xA = protractorGauge.cx + (protractorGauge.rOuter - 8) * Math.cos(rad);
                    const yA = protractorGauge.cy + (protractorGauge.rOuter - 8) * Math.sin(rad);
                    const xB = protractorGauge.cx + protractorGauge.rOuter * Math.cos(rad);
                    const yB = protractorGauge.cy + protractorGauge.rOuter * Math.sin(rad);
                    const lx = protractorGauge.cx + (protractorGauge.rOuter + 12) * Math.cos(rad);
                    const ly = protractorGauge.cy + (protractorGauge.rOuter + 12) * Math.sin(rad);
                    return (
                      <g key={deg}>
                        <line
                          x1={xA}
                          y1={yA}
                          x2={xB}
                          y2={yB}
                          stroke="#64748b"
                          strokeWidth={1.5}
                        />
                        <text
                          x={lx}
                          y={ly + 3}
                          textAnchor="middle"
                          fontSize="9"
                          fontFamily="monospace"
                          fill="#475569"
                        >
                          {deg}°
                        </text>
                      </g>
                    );
                  })}

                  {/* Swept angle sector */}
                  <path
                    d={protractorGauge.arcPath}
                    fill="#dbeafe"
                    fillOpacity={0.85}
                  />
                  <path
                    d={protractorGauge.rimPath}
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth={3}
                  />

                  {/* Start 12 o'clock witness line */}
                  <line
                    x1={protractorGauge.cx}
                    y1={protractorGauge.cy}
                    x2={protractorGauge.cx}
                    y2={protractorGauge.cy - protractorGauge.rOuter}
                    stroke="#94a3b8"
                    strokeWidth={1.5}
                    strokeDasharray="3 3"
                  />
                  {/* End target line */}
                  <line
                    x1={protractorGauge.cx}
                    y1={protractorGauge.cy}
                    x2={protractorGauge.endMarkerX}
                    y2={protractorGauge.endMarkerY}
                    stroke="#1d4ed8"
                    strokeWidth={2.2}
                  />

                  {/* Center Hex Bolt Head */}
                  <polygon
                    points={protractorGauge.hexPts}
                    fill="#e2e8f0"
                    stroke="#334155"
                    strokeWidth={1.5}
                  />
                  <circle
                    cx={protractorGauge.cx}
                    cy={protractorGauge.cy}
                    r={14}
                    fill="#f8fafc"
                    stroke="#64748b"
                    strokeWidth={1}
                  />
                  <text
                    x={protractorGauge.cx}
                    y={protractorGauge.cy + 4}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    fontFamily="monospace"
                    fill="#1e40af"
                  >
                    +{result.turnAngleDeg}°
                  </text>
                </svg>
              </div>
              <div className="mt-1 pt-2 border-t border-slate-100 text-[11px] text-slate-600 text-center font-mono">
                Snug {result.snugTorqueNm} N·m &rarr; Turn +{result.turnAngleDeg}° ({result.hexFlatsEquiv} hex flats)
              </div>
            </div>
          </div>

          {/* Grade & Size Comparison Matrix Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {input.standard === 'metric'
                    ? 'Metric Fastener Torque Matrix (Class 8.8 / 10.9 / 12.9 / A4-80)'
                    : 'Imperial Fastener Torque Matrix (SAE Gr 5 / Gr 8 / ARP 8740 / ARP2000)'}
                </h2>
                <p className="text-[11px] text-slate-500">
                  Click any cell to load that exact thread size &amp; grade into the Stage Calculator above · Showing {result.lubeLabel}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={matrixSearch}
                    onChange={(e) => setMatrixSearch(e.target.value)}
                    placeholder="Filter size (e.g. M10, 3/8)..."
                    className="pl-7 pr-2.5 py-1 text-xs bg-white border border-slate-300 rounded-md text-slate-900 w-44 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setMatrixShowAngle((v) => !v)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded border cursor-pointer ${
                    matrixShowAngle
                      ? 'bg-blue-50 text-blue-700 border-blue-300'
                      : 'bg-white text-slate-600 border-slate-300'
                  }`}
                >
                  {matrixShowAngle ? 'Showing Torque + Angle' : 'Show Angle Stages'}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Size &amp; Pitch</th>
                    <th className="px-3 py-2.5 font-semibold">Hex / Allen</th>
                    <th className="px-3 py-2.5 font-semibold">Tap Drill</th>
                    {matrix[0]?.cells.map((col) => (
                      <th key={col.gradeId} className="px-3 py-2.5 font-semibold text-right">
                        {col.gradeLabel}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredMatrix.map((row) => {
                    const isRowSelected = row.size.id === result.size.id;
                    return (
                      <tr
                        key={row.size.id}
                        className={
                          isRowSelected ? 'bg-blue-50/40' : 'hover:bg-slate-50'
                        }
                      >
                        <td className="px-4 py-2 font-mono font-semibold text-slate-900 whitespace-nowrap">
                          {row.size.designation}
                        </td>
                        <td className="px-3 py-2 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                          {row.size.hexAcrossFlatsLabel} / {row.size.allenSocketLabel}
                        </td>
                        <td className="px-3 py-2 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                          {row.size.tapDrillLabel}
                        </td>
                        {row.cells.map((cell) => {
                          const isCellSelected =
                            isRowSelected && cell.gradeId === result.grade.id;
                          return (
                            <td key={cell.gradeId} className="px-3 py-1.5 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  const g = FASTENER_GRADES.find(
                                    (gr) => gr.id === cell.gradeId
                                  );
                                  onChange({
                                    ...input,
                                    sizeId: row.size.id,
                                    gradeId: cell.gradeId,
                                    targetUtilPct:
                                      g?.defaultTargetUtilPct ?? input.targetUtilPct,
                                  });
                                }}
                                className={`w-full text-right px-2 py-1 rounded transition-colors cursor-pointer ${
                                  isCellSelected
                                    ? 'bg-blue-600 text-white'
                                    : 'hover:bg-slate-100 text-slate-900'
                                }`}
                              >
                                <div className="font-mono font-semibold tabular-nums">
                                  {cell.torqueNm} N·m{' '}
                                  <span
                                    className={`text-[10px] font-normal ${
                                      isCellSelected ? 'text-blue-100' : 'text-slate-500'
                                    }`}
                                  >
                                    ({cell.torqueLbFt} lb-ft)
                                  </span>
                                </div>
                                {matrixShowAngle && (
                                  <div
                                    className={`text-[10px] font-mono tabular-nums ${
                                      isCellSelected ? 'text-blue-100' : 'text-slate-500'
                                    }`}
                                  >
                                    {cell.snugNm} N·m + {cell.angleDeg}° · {cell.clampLoadKN} kN
                                  </div>
                                )}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Automotive & Motorsport Angle-Tightening Stages Reference */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Automotive &amp; Motorsport Multi-Stage Torque + Angle Reference
                </h2>
                <p className="text-[11px] text-slate-500">
                  Workshop staging sequences, patterns, TTY single-use flags, and lubrication rules (always verify OEM/ARP fastener card when supplied)
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'engine', label: 'Engine' },
                    { id: 'drivetrain', label: 'Drivetrain' },
                    { id: 'chassis', label: 'Chassis & Cage' },
                    { id: 'wheels', label: 'Wheels & Hubs' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setPresetCategory(cat.id)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded cursor-pointer ${
                      presetCategory === cat.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-200">
              {filteredPresets.map((preset) => (
                <div key={preset.id} className="p-4 hover:bg-slate-50/70 space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-xs font-semibold text-slate-900">
                          {preset.title}
                        </h3>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700">
                          {preset.gradeLabel}
                        </span>
                        <span
                          className={`text-[10px] font-medium px-1.5 py-0.5 rounded border ${
                            preset.reusable
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {preset.reusable ? 'Reusable (Inspect)' : 'Single-Use TTY / Replace'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {preset.fastenerDesc} · <strong className="text-slate-700">Lube:</strong>{' '}
                        {preset.lubeNote}
                      </div>
                    </div>

                    {preset.linkedQuery && (
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...createDefaultTorqueInput(preset.linkedQuery?.standard ?? 'metric'),
                            ...preset.linkedQuery,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer shrink-0"
                      >
                        <Download className="w-3 h-3" />
                        Load in Calculator
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {preset.stages.map((st, idx) => (
                      <div
                        key={idx}
                        className="bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5"
                      >
                        <div className="text-[10px] font-semibold text-slate-500 uppercase">
                          {st.label}
                        </div>
                        <div className="text-xs font-mono font-semibold text-slate-900">
                          {st.spec}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="text-[11px] text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
                    <span>
                      <strong className="text-slate-800">Sequence:</strong> {preset.pattern}
                    </span>
                    <span>
                      <strong className="text-slate-800">Shop Tip:</strong> {preset.shopNote}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <EquationsVerifierDrawer
            title="Fastener Torque & Preload Equations (ISO 898-1 / ASME B1.1 / VDI 2230)"
            subtitle="Tensile stress area As, proof preload Fi, Motosh/K-factor torque & elastic bolt stretch"
            equations={torqueEquations}
          />
        </div>
      </div>
      )}
    </div>
  );
};
