import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CircleDot,
  Flame,
  Gauge,
  Layers,
  Printer,
  Ruler,
  Wrench,
} from 'lucide-react';
import { ToolMakingInput, ToolMakingResult, UnitSystem } from '../types/engineering';
import {
  calculateFormingShaftAudit,
  calculateFrameStructuralAudit,
  calculateIso286Fit,
  calculatePunchDieClearance,
  calculateToolSteelHeatTreat,
  DIE_SHEET_ALLOYS,
  DieSheetAlloyId,
  exportToolmakerMetrologyPDF,
  FrameArchitecture,
  FrameSectionType,
  ISO_FIT_DESCRIPTIONS,
  IsoFitPresetId,
  TOOL_STEEL_HEAT_TREAT_DB,
  ToolSteelAlloyId,
} from '../utils/toolMakingEngineeringMath';
import { evaluateRotaryDieAnalysis } from '../utils/rotaryDieSpringbackMath';
import { buildToolMakingEngineeringEquations } from '../utils/equationsCatalog';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

interface ToolMakingEngineeringHubProps {
  input: ToolMakingInput;
  result: ToolMakingResult;
  unit: UnitSystem;
}

type HubSubPanel = 'iso-fit' | 'punch-die' | 'shaft-audit' | 'frame-audit' | 'heat-treat';

export const ToolMakingEngineeringHub: React.FC<ToolMakingEngineeringHubProps> = ({
  input,
  result,
  unit,
}) => {
  const isIn = unit === 'in';
  const s = isIn ? 1 / 25.4 : 1;
  const toMm = (displayVal: number) => (isIn ? displayVal * 25.4 : displayVal);
  const fromMm = (mm: number, d = isIn ? 3 : 2) => Number((mm * s).toFixed(d));
  const uL = isIn ? 'in' : 'mm';
  const fmt = (mm: number, d = isIn ? 4 : 3) => (mm * s).toFixed(d);

  // Derive contextual starting dimensions from active tool metrics
  const extMetrics = result.extendedSummary?.metrics;
  const defaultFitDiaMm = useMemo(() => {
    const raw =
      (typeof extMetrics?.pinDia === 'number' && extMetrics.pinDia) ||
      (typeof extMetrics?.postDia === 'number' && extMetrics.postDia) ||
      (typeof extMetrics?.shaftDia === 'number' && extMetrics.shaftDia) ||
      (input.drivePinDia ? (isIn ? input.drivePinDia * 25.4 : input.drivePinDia) : 20);
    return Number(Math.max(6, Math.min(180, raw)).toFixed(2));
  }, [extMetrics, input.drivePinDia, isIn]);

  const defaultPunchDiaMm = useMemo(() => {
    const raw =
      (typeof extMetrics?.holeDia === 'number' && extMetrics.holeDia) || 38.1;
    return Number(Math.max(4, raw).toFixed(2));
  }, [extMetrics]);

  const defaultSheetTMm = useMemo(() => {
    const raw =
      (typeof extMetrics?.sheetT === 'number' && extMetrics.sheetT) ||
      (typeof extMetrics?.maxT === 'number' && extMetrics.maxT) ||
      1.6;
    return Number(Math.max(0.5, raw).toFixed(2));
  }, [extMetrics]);

  const [activeSubPanel, setActiveSubPanel] = useState<HubSubPanel>('iso-fit');

  // 1. ISO 286-2 Fit state (internally mm)
  const [nominalDiaMm, setNominalDiaMm] = useState<number>(defaultFitDiaMm);
  const [fitPreset, setFitPreset] = useState<IsoFitPresetId>('H7/g6');

  // 2. Punch / Blanking Die state (internally mm)
  const [dieOp, setDieOp] = useState<'pierce-hole' | 'blank-disc'>('pierce-hole');
  const [dieAlloy, setDieAlloy] = useState<DieSheetAlloyId>('mild-steel');
  const [punchDiaMm, setPunchDiaMm] = useState<number>(defaultPunchDiaMm);
  const [sheetTMm, setSheetTMm] = useState<number>(defaultSheetTMm);
  const [shearDropMm, setShearDropMm] = useState<number>(0);

  // 3. Cantilever Shaft Audit state (internally mm)
  const [shaftDiaMm, setShaftDiaMm] = useState<number>(
    typeof extMetrics?.shaftDia === 'number' ? extMetrics.shaftDia : 22
  );
  const [shaftOverhangMm, setShaftOverhangMm] = useState<number>(55);
  const [shaftLoadKN, setShaftLoadKN] = useState<number>(
    Math.max(1, Number((result.recommendedRamForceKN || 4.5).toFixed(1)))
  );
  const [shaftYieldMPa, setShaftYieldMPa] = useState<number>(655);

  // 4. C-Frame / H-Frame Press Structural Deflection Audit state (internally mm)
  const [frameArch, setFrameArch] = useState<FrameArchitecture>('c-frame');
  const [frameSection, setFrameSection] = useState<FrameSectionType>('hollow-rhs');
  const [frameDepthMm, setFrameDepthMm] = useState<number>(100);
  const [frameWidthMm, setFrameWidthMm] = useState<number>(100);
  const [frameWallMm, setFrameWallMm] = useState<number>(5.0);
  const [frameThroatOrSpanMm, setFrameThroatOrSpanMm] = useState<number>(600);
  const [frameHeightMm, setFrameHeightMm] = useState<number>(480);
  const [frameLoadKN, setFrameLoadKN] = useState<number>(4.5);
  const [frameYieldMPa, setFrameYieldMPa] = useState<number>(275);

  // 5. Tool Steel Heat-Treat & Grind Allowance Planner state
  const [htAlloy, setHtAlloy] = useState<ToolSteelAlloyId>('o1');
  const [htSectionMm, setHtSectionMm] = useState<number>(25);
  const [htFeatureMm, setHtFeatureMm] = useState<number>(40);
  const [htTemperC, setHtTemperC] = useState<number>(200);
  const [htAtmosphere, setHtAtmosphere] = useState<'stainless-foil' | 'open-furnace'>('stainless-foil');

  // Contextually sync defaults when user switches tools
  useEffect(() => {
    setNominalDiaMm(defaultFitDiaMm);
    setPunchDiaMm(defaultPunchDiaMm);
    setSheetTMm(defaultSheetTMm);
    if (typeof extMetrics?.shaftDia === 'number') {
      setShaftDiaMm(extMetrics.shaftDia);
    }
    if (result.recommendedRamForceKN > 0) {
      setShaftLoadKN(Number(Math.min(120, Math.max(1, result.recommendedRamForceKN)).toFixed(1)));
    }

    // Sync heat-treat alloy from active jaw/tool alloy
    if (input.materialId === 'd2-tool-steel') {
      setHtAlloy('d2');
      setHtTemperC(200);
    } else if (input.materialId === 'chromoly-4140') {
      setHtAlloy('4140');
      setHtTemperC(425);
    } else if (input.toolId === 'planishing-hammer') {
      setHtAlloy('s7');
      setHtTemperC(260);
    } else if (input.toolId === 'dimple-die-set' || input.toolId === 'louvre-press-frame') {
      setHtAlloy('a2');
      setHtTemperC(200);
    } else if (input.toolId === 'panel-slappers-dollies') {
      setHtAlloy('4140');
      setHtTemperC(425);
    } else {
      setHtAlloy('o1');
      setHtTemperC(200);
    }

    // Sync structural frame audit parameters from active machine
    if (input.toolId === 'english-wheel') {
      const m = isIn ? 25.4 : 1;
      setFrameArch('c-frame');
      setFrameSection('hollow-rhs');
      setFrameDepthMm(Math.round((input.wheelSpineSize ?? 100) * m));
      setFrameWidthMm(Math.round((input.wheelSpineSize ?? 100) * m));
      setFrameWallMm(Number(((input.wheelSpineWall ?? 5) * m).toFixed(1)));
      setFrameThroatOrSpanMm(Math.round((input.wheelThroatDepth ?? 600) * m));
      setFrameHeightMm(Math.round((input.wheelThroatHeight ?? 480) * m));
      setFrameLoadKN(Number((input.wheelClampLoadKN ?? 4.0).toFixed(1)));
      setActiveSubPanel('frame-audit');
    } else if (
      input.toolId === 'bead-roller-frame' ||
      input.toolId === 'planishing-hammer' ||
      input.toolId === 'louvre-press-frame' ||
      input.toolId === 'cartridge-c-frame'
    ) {
      setFrameArch('c-frame');
      setFrameSection(input.toolId === 'cartridge-c-frame' ? 'solid-plate' : 'hollow-rhs');
      const throat = typeof extMetrics?.throat === 'number' ? extMetrics.throat : 450;
      setFrameThroatOrSpanMm(Math.round(throat));
      setFrameHeightMm(input.toolId === 'cartridge-c-frame' ? 140 : 320);
      setFrameDepthMm(input.toolId === 'cartridge-c-frame' ? 90 : 100);
      setFrameWidthMm(input.toolId === 'cartridge-c-frame' ? 25 : 60);
      setFrameWallMm(5.0);
      setFrameLoadKN(Number(Math.max(2, result.recommendedRamForceKN || 12).toFixed(1)));
      setActiveSubPanel(input.toolId === 'bead-roller-frame' ? 'shaft-audit' : 'frame-audit');
    } else if (
      input.toolId === 'h-frame-press' ||
      input.toolId === 'press-brake-kit' ||
      input.toolId === 'sheet-metal-folder'
    ) {
      setFrameArch('h-frame-beam');
      setFrameSection('hollow-rhs');
      const span =
        (typeof extMetrics?.bedSpan === 'number' && extMetrics.bedSpan) ||
        (typeof extMetrics?.bendWidth === 'number' && extMetrics.bendWidth) ||
        (input.folderBendWidth ? (isIn ? input.folderBendWidth * 25.4 : input.folderBendWidth) : 650);
      setFrameThroatOrSpanMm(Math.round(Math.max(250, span)));
      setFrameDepthMm(150);
      setFrameWidthMm(100);
      setFrameWallMm(8.0);
      setFrameLoadKN(Number(Math.max(15, result.recommendedRamForceKN || 180).toFixed(1)));
      setActiveSubPanel('frame-audit');
    } else if (input.toolId === 'dimple-die-set' || input.toolId === 'sheet-punch-crimper') {
      setActiveSubPanel('punch-die');
    } else if (input.toolId === 'slip-roll' || input.toolId === 'ring-roller') {
      setActiveSubPanel('shaft-audit');
    } else if (
      input.toolId === 'rotary-draw-bender' ||
      input.toolId === 'matched-bending-seamers' ||
      input.toolId === 'cleco-edge-pliers' ||
      input.toolId === 'fluting-shrinking-pliers'
    ) {
      setFitPreset('H7/h6');
      setActiveSubPanel('iso-fit');
    } else if (
      input.toolId === 'shrinker-stretcher-jaws' ||
      input.toolId === 'joggling-dies' ||
      input.toolId === 'bead-forming-dies' ||
      input.toolId === 'panel-slappers-dollies'
    ) {
      setActiveSubPanel('heat-treat');
    }
  }, [
    input.toolId,
    input.materialId,
    input.wheelSpineSize,
    input.wheelSpineWall,
    input.wheelThroatDepth,
    input.wheelThroatHeight,
    input.wheelClampLoadKN,
    input.folderBendWidth,
    isIn,
    defaultFitDiaMm,
    defaultPunchDiaMm,
    defaultSheetTMm,
    extMetrics,
    result.recommendedRamForceKN,
  ]);

  const fitResult = useMemo(
    () => calculateIso286Fit(nominalDiaMm, fitPreset),
    [nominalDiaMm, fitPreset]
  );

  const punchResult = useMemo(
    () =>
      calculatePunchDieClearance({
        operation: dieOp,
        alloyId: dieAlloy,
        nominalDiaMm: punchDiaMm,
        sheetThicknessMm: sheetTMm,
        shearAngleDropMm: shearDropMm,
      }),
    [dieOp, dieAlloy, punchDiaMm, sheetTMm, shearDropMm]
  );

  const shaftResult = useMemo(
    () =>
      calculateFormingShaftAudit({
        shaftDiaMm,
        overhangMm: shaftOverhangMm,
        radialFormingLoadKN: shaftLoadKN,
        yieldMPa: shaftYieldMPa,
      }),
    [shaftDiaMm, shaftOverhangMm, shaftLoadKN, shaftYieldMPa]
  );

  const frameResult = useMemo(
    () =>
      calculateFrameStructuralAudit({
        architecture: frameArch,
        sectionType: frameSection,
        sectionDepthMm: frameDepthMm,
        sectionWidthMm: frameWidthMm,
        wallThicknessMm: frameWallMm,
        throatOrSpanMm: frameThroatOrSpanMm,
        throatHeightMm: frameHeightMm,
        appliedForceKN: frameLoadKN,
        yieldMPa: frameYieldMPa,
      }),
    [
      frameArch,
      frameSection,
      frameDepthMm,
      frameWidthMm,
      frameWallMm,
      frameThroatOrSpanMm,
      frameHeightMm,
      frameLoadKN,
      frameYieldMPa,
    ]
  );

  const heatTreatResult = useMemo(
    () =>
      calculateToolSteelHeatTreat({
        alloyId: htAlloy,
        rulingSectionMm: htSectionMm,
        criticalFeatureMm: htFeatureMm,
        temperTempC: htTemperC,
        atmosphere: htAtmosphere,
      }),
    [htAlloy, htSectionMm, htFeatureMm, htTemperC, htAtmosphere]
  );

  const hubEquations = useMemo(
    () =>
      buildToolMakingEngineeringEquations(
        fitResult,
        punchResult,
        shaftResult,
        frameResult,
        heatTreatResult,
        unit
      ),
    [fitResult, punchResult, shaftResult, frameResult, heatTreatResult, unit]
  );

  // Rotary die cross-reference when rotary-draw-bender is selected
  const rotaryDieSummary = useMemo(() => {
    if (input.toolId !== 'rotary-draw-bender' || !extMetrics) return null;
    const od = typeof extMetrics.od === 'number' ? extMetrics.od : 44.45;
    const wall = typeof extMetrics.wall === 'number' ? extMetrics.wall : 2.41;
    const clr = typeof extMetrics.clr === 'number' ? extMetrics.clr : 139.7;
    return evaluateRotaryDieAnalysis(od, wall, clr, 'chromoly-4130', 1.0, 0);
  }, [input.toolId, extMetrics]);

  const toolTitle = result.extendedSummary?.title ?? input.toolId;

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Ruler className="w-4 h-4 text-blue-600" />
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Toolmaker Metrology, Structural Deflection &amp; Heat-Treat Engineering Hub
            </h3>
            <p className="text-[11px] text-slate-500">
              Exact ISO 286-2:2010 limits, SME die clearances, Euler-Bernoulli / Castigliano frame audits &amp; ASM Vol. 4 heat-treat schedules
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            exportToolmakerMetrologyPDF({
              toolTitle,
              unit,
              fit: fitResult,
              punch: punchResult,
              shaft: shaftResult,
              frameAudit: frameResult,
              heatTreatPlan: heatTreatResult,
              heatTreatAlloy: result.heatTreatJaw.alloyName,
              heatTreatHrc: result.heatTreatJaw.targetHrc,
            })
          }
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer transition-colors"
        >
          <Printer className="w-3.5 h-3.5 text-blue-600" />
          Export Complete Audit Card PDF
        </button>
      </div>

      {/* Rotary Draw Bender Die Machining Cross-Link Banner */}
      {rotaryDieSummary && (
        <div className="px-4 py-3 bg-blue-50/60 border-b border-blue-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <CircleDot className="w-4 h-4 text-blue-700 shrink-0" />
            <div>
              <span className="font-semibold text-slate-900">
                Matching Rotary Die Turning Spec (Solid Mechanics):
              </span>{' '}
              <span className="font-mono text-slate-700">
                Blank Ø{fmt(rotaryDieSummary.die.dieBlankOdMm, 1)} {uL} · Groove R{fmt(rotaryDieSummary.die.grooveRadiusMm, 2)} {uL} · Min Clamp {fmt(rotaryDieSummary.die.minClampLengthMm, 1)} {uL} · Mandrel: {rotaryDieSummary.mandrelWiper.mandrelType.toUpperCase()} (S={rotaryDieSummary.mandrelWiper.severityIndex}) · 90° Pull: {rotaryDieSummary.angleTable.find((r) => r.targetAngleDeg === 90)?.overbendAngleDeg.toFixed(1)}°
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Sub-Tabs */}
      <div className="px-4 pt-3 border-b border-slate-200 flex flex-wrap items-center gap-1.5 bg-white">
        {(
          [
            { id: 'iso-fit', label: 'ISO 286-2 Limits & Fits', icon: Ruler },
            { id: 'punch-die', label: 'Punch / Blanking Die', icon: Wrench },
            { id: 'shaft-audit', label: 'Forming Shaft Stress', icon: Gauge },
            { id: 'frame-audit', label: 'C-Frame / Press Deflection', icon: Layers },
            { id: 'heat-treat', label: 'Tool Steel Heat-Treat & Grind', icon: Flame },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = activeSubPanel === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveSubPanel(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer -mb-px ${
                active
                  ? 'border-blue-600 text-blue-700 bg-blue-50/40'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="p-4 space-y-4">
        {activeSubPanel === 'iso-fit' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Nominal Bore / Pin Ø ({uL})
                  </label>
                  <input
                    type="number"
                    min={isIn ? 0.14 : 3.5}
                    max={isIn ? 7.08 : 180}
                    step={isIn ? 0.025 : 0.5}
                    value={fromMm(nominalDiaMm, isIn ? 3 : 2)}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (!Number.isFinite(v) || v <= 0) return;
                      setNominalDiaMm(Math.max(3.5, toMm(v)));
                    }}
                    className="w-full px-2.5 py-1.5 font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    ISO 286-2 Fit Class
                  </label>
                  <select
                    value={fitPreset}
                    onChange={(e) => setFitPreset(e.target.value as IsoFitPresetId)}
                    className="w-full px-2.5 py-1.5 font-mono border border-slate-300 rounded-md bg-white"
                  >
                    {(Object.keys(ISO_FIT_DESCRIPTIONS) as IsoFitPresetId[]).map((id) => (
                      <option key={id} value={id}>
                        {id} — {ISO_FIT_DESCRIPTIONS[id].title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-[11px] text-slate-600 leading-relaxed">
                <strong>Application ({fitPreset}):</strong> {ISO_FIT_DESCRIPTIONS[fitPreset].useCase}.{' '}
                <span className="font-mono text-slate-500">ISO Band: {fitResult.bandLabel}</span>
              </div>
              {fitResult.outOfRangeWarning && (
                <div className="p-2 bg-amber-50 border border-amber-200 rounded text-[11px] text-amber-800 flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{fitResult.outOfRangeWarning}</span>
                </div>
              )}
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                <div className="text-[10px] font-semibold text-slate-500 uppercase">
                  Bore / Hole Limits
                </div>
                <div className="mt-1 font-mono font-bold text-slate-900">
                  {fmt(fitResult.holeMinMm)} – {fmt(fitResult.holeMaxMm)} {uL}
                </div>
                <div className="mt-1 text-[11px] font-mono text-blue-700">
                  +{fitResult.holeUpperUm} / {fitResult.holeLowerUm} µm
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                <div className="text-[10px] font-semibold text-slate-500 uppercase">
                  Shaft / Pin Limits
                </div>
                <div className="mt-1 font-mono font-bold text-slate-900">
                  {fmt(fitResult.shaftMinMm)} – {fmt(fitResult.shaftMaxMm)} {uL}
                </div>
                <div className="mt-1 text-[11px] font-mono text-indigo-700">
                  {fitResult.shaftUpperUm >= 0 ? '+' : ''}
                  {fitResult.shaftUpperUm} / {fitResult.shaftLowerUm >= 0 ? '+' : ''}
                  {fitResult.shaftLowerUm} µm
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                <div className="text-[10px] font-semibold text-slate-500 uppercase">
                  {fitResult.fitClass} Result
                </div>
                <div className="mt-1 font-mono font-bold text-emerald-700">
                  {fitResult.minClearanceUm} to {fitResult.maxClearanceUm} µm
                </div>
                <div className="mt-1 text-[11px] text-slate-600">
                  {fitResult.shrinkFitTempRiseC
                    ? `Shrink-fit heat: ~${fitResult.recommendedAssemblyTempC} °C (ΔT ${fitResult.shrinkFitTempRiseC} °C)`
                    : 'Hand / light-press assembly at 20 °C'}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeSubPanel === 'punch-die' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-5 space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Die Operation</label>
                  <select
                    value={dieOp}
                    onChange={(e) => setDieOp(e.target.value as 'pierce-hole' | 'blank-disc')}
                    className="w-full px-2 py-1.5 border border-slate-300 rounded-md bg-white"
                  >
                    <option value="pierce-hole">Pierce Hole (Keeper = Sheet)</option>
                    <option value="blank-disc">Blank Disc (Keeper = Slug)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Sheet Alloy</label>
                  <select
                    value={dieAlloy}
                    onChange={(e) => setDieAlloy(e.target.value as DieSheetAlloyId)}
                    className="w-full px-2 py-1.5 border border-slate-300 rounded-md bg-white"
                  >
                    {Object.values(DIE_SHEET_ALLOYS).map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Target Ø ({uL})</label>
                  <input
                    type="number"
                    min={isIn ? 0.08 : 2}
                    step={isIn ? 0.05 : 0.5}
                    value={fromMm(punchDiaMm, isIn ? 3 : 1)}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (!Number.isFinite(v) || v <= 0) return;
                      setPunchDiaMm(Math.max(2, toMm(v)));
                    }}
                    className="w-full px-2 py-1.5 font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Sheet t ({uL})</label>
                  <input
                    type="number"
                    min={isIn ? 0.012 : 0.3}
                    step={isIn ? 0.005 : 0.1}
                    value={fromMm(sheetTMm, isIn ? 3 : 2)}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (!Number.isFinite(v) || v <= 0) return;
                      setSheetTMm(Math.max(0.3, toMm(v)));
                    }}
                    className="w-full px-2 py-1.5 font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Shear Grind ({uL})</label>
                  <input
                    type="number"
                    min={0}
                    step={isIn ? 0.02 : 0.5}
                    value={fromMm(shearDropMm, isIn ? 3 : 1)}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (!Number.isFinite(v)) return;
                      setShearDropMm(Math.max(0, toMm(v)));
                    }}
                    className="w-full px-2 py-1.5 font-mono border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              {punchResult.slendernessWarning && (
                <div className="p-2 bg-amber-50 border border-amber-200 rounded text-[11px] text-amber-800 flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{punchResult.slendernessWarning}</span>
                </div>
              )}
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                <div className="text-[10px] font-semibold text-slate-500 uppercase">
                  Machined Punch OD / Die ID
                </div>
                <div className="mt-1 font-mono font-bold text-blue-700">
                  P: Ø{fmt(punchResult.punchOdMm)} {uL}
                </div>
                <div className="font-mono font-bold text-slate-900">
                  D: Ø{fmt(punchResult.dieCavityIdMm)} {uL}
                </div>
                <div className="mt-1 text-[11px] font-mono text-slate-500">
                  {punchResult.alloy.clearancePerSidePct}%/side ({fmt(punchResult.clearancePerSideMm)} {uL})
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                <div className="text-[10px] font-semibold text-slate-500 uppercase">
                  Required Press Tonnage
                </div>
                <div className="mt-1 font-mono font-bold text-slate-900">
                  {punchResult.shearedForceUsTons} US Tons
                </div>
                <div className="font-mono text-[11px] text-emerald-700">
                  {punchResult.shearedForceKN} kN (Flat: {punchResult.flatShearForceKN} kN)
                </div>
                <div className="mt-1 text-[11px] text-slate-500 font-mono">
                  Stripper: {punchResult.stripperForceKN} kN (8%)
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                <div className="text-[10px] font-semibold text-slate-500 uppercase">
                  Punch Compressive Stress
                </div>
                <div className="mt-1 font-mono font-bold text-slate-900">
                  {punchResult.punchCompressiveStressMPa} MPa
                </div>
                <div className="mt-1 text-[11px] text-slate-600">
                  Shear τ_u = {punchResult.alloy.shearStrengthMPa} MPa · Perim {fmt(punchResult.cutPerimeterMm, 1)} {uL}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeSubPanel === 'shaft-audit' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-5 grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Shaft Ø ({uL})</label>
                <input
                  type="number"
                  min={isIn ? 0.3 : 8}
                  step={isIn ? 0.05 : 1}
                  value={fromMm(shaftDiaMm, isIn ? 3 : 1)}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (!Number.isFinite(v) || v <= 0) return;
                    setShaftDiaMm(Math.max(8, toMm(v)));
                  }}
                  className="w-full px-2 py-1.5 font-mono border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Overhang L ({uL})</label>
                <input
                  type="number"
                  min={isIn ? 0.4 : 10}
                  step={isIn ? 0.1 : 5}
                  value={fromMm(shaftOverhangMm, isIn ? 2 : 1)}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (!Number.isFinite(v) || v <= 0) return;
                    setShaftOverhangMm(Math.max(10, toMm(v)));
                  }}
                  className="w-full px-2 py-1.5 font-mono border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Radial Load (kN)</label>
                <input
                  type="number"
                  min={0.5}
                  step={0.5}
                  value={shaftLoadKN}
                  onChange={(e) => setShaftLoadKN(Math.max(0.5, Number(e.target.value) || 5))}
                  className="w-full px-2 py-1.5 font-mono border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Shaft Steel Yield</label>
                <select
                  value={shaftYieldMPa}
                  onChange={(e) => setShaftYieldMPa(Number(e.target.value))}
                  className="w-full px-2 py-1.5 border border-slate-300 rounded-md bg-white"
                >
                  <option value={370}>1018 Cold Rolled (370 MPa)</option>
                  <option value={450}>1045 TG&amp;P (450 MPa)</option>
                  <option value={655}>4140 Pre-Hard (655 MPa)</option>
                  <option value={860}>4340 Q&amp;T (860 MPa)</option>
                </select>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                <div className="text-[10px] font-semibold text-slate-500 uppercase">
                  Von Mises Stress &amp; FOS
                </div>
                <div
                  className={`mt-1 font-mono font-bold ${
                    shaftResult.yieldSafetyFactor >= 2.0 ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  FOS {shaftResult.yieldSafetyFactor}× ({shaftResult.vonMisesStressMPa} MPa)
                </div>
                <div className="mt-1 text-[11px] font-mono text-slate-500">
                  σ_b {shaftResult.bendingStressMPa} · τ {shaftResult.maxShearStressMPa} MPa
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                <div className="text-[10px] font-semibold text-slate-500 uppercase">
                  Cantilever Tip Deflection
                </div>
                <div className="mt-1 font-mono font-bold text-blue-700">
                  {fmt(shaftResult.tipDeflectionMm, 3)} {uL}
                </div>
                <div className="mt-1 text-[11px] font-mono text-slate-500">
                  Moment: {shaftResult.bendingMomentNm} Nm
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                <div className="text-[10px] font-semibold text-slate-500 uppercase">
                  Min Shaft Ø (FOS ≥ 2.0)
                </div>
                <div className="mt-1 font-mono font-bold text-slate-900">
                  Ø{fmt(shaftResult.recommendedMinDiaForFos2Mm, 2)} {uL}
                </div>
                <div className="mt-1 text-[11px] font-mono text-slate-500">
                  I = {shaftResult.momentOfInertiaMm4} mm⁴
                </div>
              </div>
            </div>
          </div>
        )}

        {activeSubPanel === 'frame-audit' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-5 space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Frame Architecture</label>
                  <select
                    value={frameArch}
                    onChange={(e) => setFrameArch(e.target.value as FrameArchitecture)}
                    className="w-full px-2 py-1.5 border border-slate-300 rounded-md bg-white"
                  >
                    <option value="c-frame">C-Frame Throat (Wheel / Bead / Press)</option>
                    <option value="h-frame-beam">H-Frame Press Bolster / Brake Beam</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Cross-Section</label>
                  <select
                    value={frameSection}
                    onChange={(e) => setFrameSection(e.target.value as FrameSectionType)}
                    className="w-full px-2 py-1.5 border border-slate-300 rounded-md bg-white"
                  >
                    <option value="hollow-rhs">Hollow Box / RHS Spine</option>
                    <option value="solid-plate">Solid Steel Plate Frame</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Depth H ({uL})</label>
                  <input
                    type="number"
                    min={isIn ? 0.5 : 15}
                    step={isIn ? 0.25 : 5}
                    value={fromMm(frameDepthMm, isIn ? 2 : 0)}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (!Number.isFinite(v) || v <= 0) return;
                      setFrameDepthMm(Math.max(15, toMm(v)));
                    }}
                    className="w-full px-2 py-1.5 font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Width B ({uL})</label>
                  <input
                    type="number"
                    min={isIn ? 0.25 : 6}
                    step={isIn ? 0.25 : 5}
                    value={fromMm(frameWidthMm, isIn ? 2 : 0)}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (!Number.isFinite(v) || v <= 0) return;
                      setFrameWidthMm(Math.max(6, toMm(v)));
                    }}
                    className="w-full px-2 py-1.5 font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    {frameSection === 'hollow-rhs' ? `Wall t (${uL})` : 'Steel Yield'}
                  </label>
                  {frameSection === 'hollow-rhs' ? (
                    <input
                      type="number"
                      min={isIn ? 0.06 : 2}
                      step={isIn ? 0.03 : 0.5}
                      value={fromMm(frameWallMm, isIn ? 3 : 1)}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (!Number.isFinite(v) || v <= 0) return;
                        setFrameWallMm(Math.max(2, toMm(v)));
                      }}
                      className="w-full px-2 py-1.5 font-mono border border-slate-300 rounded-md"
                    />
                  ) : (
                    <select
                      value={frameYieldMPa}
                      onChange={(e) => setFrameYieldMPa(Number(e.target.value))}
                      className="w-full px-2 py-1.5 border border-slate-300 rounded-md bg-white"
                    >
                      <option value={250}>A36 (250)</option>
                      <option value={275}>S275 (275)</option>
                      <option value={355}>S355 (355)</option>
                      <option value={655}>4140 (655)</option>
                    </select>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    {frameArch === 'c-frame' ? `Throat R (${uL})` : `Span L (${uL})`}
                  </label>
                  <input
                    type="number"
                    min={isIn ? 1 : 30}
                    step={isIn ? 1 : 25}
                    value={fromMm(frameThroatOrSpanMm, isIn ? 2 : 0)}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (!Number.isFinite(v) || v <= 0) return;
                      setFrameThroatOrSpanMm(Math.max(30, toMm(v)));
                    }}
                    className="w-full px-2 py-1.5 font-mono border border-slate-300 rounded-md"
                  />
                </div>
                {frameArch === 'c-frame' ? (
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      Spine Ht ({uL})
                    </label>
                    <input
                      type="number"
                      min={isIn ? 1 : 30}
                      step={isIn ? 1 : 20}
                      value={fromMm(frameHeightMm, isIn ? 2 : 0)}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (!Number.isFinite(v) || v <= 0) return;
                        setFrameHeightMm(Math.max(30, toMm(v)));
                      }}
                      className="w-full px-2 py-1.5 font-mono border border-slate-300 rounded-md"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Steel Yield</label>
                    <select
                      value={frameYieldMPa}
                      onChange={(e) => setFrameYieldMPa(Number(e.target.value))}
                      className="w-full px-2 py-1.5 border border-slate-300 rounded-md bg-white"
                    >
                      <option value={250}>A36 (250 MPa)</option>
                      <option value={275}>S275 (275 MPa)</option>
                      <option value={355}>S355 (355 MPa)</option>
                      <option value={655}>4140 (655 MPa)</option>
                    </select>
                  </div>
                )}
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Load F (kN)</label>
                  <input
                    type="number"
                    min={0.5}
                    step={1}
                    value={frameLoadKN}
                    onChange={(e) => setFrameLoadKN(Math.max(0.5, Number(e.target.value) || 5))}
                    className="w-full px-2 py-1.5 font-mono border border-slate-300 rounded-md"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-2.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <div className="text-[10px] font-semibold text-slate-500 uppercase">
                    Peak Combined Stress &amp; FOS
                  </div>
                  <div
                    className={`mt-1 font-mono font-bold ${
                      frameResult.yieldSafetyFactor >= 2.0 ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    FOS {frameResult.yieldSafetyFactor}× ({frameResult.peakCombinedStressMPa} MPa)
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-slate-500">
                    σ_b {frameResult.bendingStressMPa} + σ_a {frameResult.axialStressMPa} MPa
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <div className="text-[10px] font-semibold text-slate-500 uppercase">
                    {frameArch === 'c-frame' ? 'Total Jaw Spread (δ)' : 'Midspan Deflection (δ)'}
                  </div>
                  <div className="mt-1 font-mono font-bold text-indigo-700">
                    {fmt(frameResult.totalDeflectionMm, 3)} {uL}
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-slate-500">
                    {frameResult.spanDeflectionRatio
                      ? `Span ratio L/${frameResult.spanDeflectionRatio} · ${frameResult.stiffnessKNPerMm} kN/mm`
                      : `Stiffness: ${frameResult.stiffnessKNPerMm} kN/mm`}
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <div className="text-[10px] font-semibold text-slate-500 uppercase">
                    Deflection Breakdown
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-slate-800 space-y-0.5">
                    <div>
                      {frameArch === 'c-frame' ? 'Arms Bend' : 'Beam Bend'}: {fmt(frameResult.armOrBeamBendDeflectionMm, 3)} {uL}
                    </div>
                    {frameArch === 'c-frame' && (
                      <div>
                        Spine Rot: {fmt(frameResult.spineBendDeflectionMm, 3)} {uL}
                      </div>
                    )}
                    <div>
                      Shear (κ={frameResult.shearFactorKappa}): {fmt(frameResult.shearDeflectionMm, 3)} {uL}
                    </div>
                  </div>
                </div>
              </div>

              <div
                className={`p-2.5 rounded border text-[11px] flex items-start gap-1.5 ${
                  frameResult.yieldSafetyFactor < 2.0 ||
                  (frameArch === 'c-frame' && frameResult.totalDeflectionMm > 1.5) ||
                  (frameResult.spanDeflectionRatio !== null && frameResult.spanDeflectionRatio < 1000)
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                }`}
              >
                {frameResult.yieldSafetyFactor < 2.0 && (
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                )}
                <span>
                  <strong>Audit Verdict:</strong> {frameResult.advisory} (I = {frameResult.momentOfInertiaMm4.toLocaleString()} mm⁴ · Z = {frameResult.sectionModulusMm3.toLocaleString()} mm³ · M = {frameResult.peakMomentNm} Nm)
                </span>
              </div>
            </div>
          </div>
        )}

        {activeSubPanel === 'heat-treat' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-5 space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Tool Steel Grade</label>
                  <select
                    value={htAlloy}
                    onChange={(e) => {
                      const next = e.target.value as ToolSteelAlloyId;
                      setHtAlloy(next);
                      setHtTemperC(TOOL_STEEL_HEAT_TREAT_DB[next].defaultTemperC);
                    }}
                    className="w-full px-2 py-1.5 border border-slate-300 rounded-md bg-white"
                  >
                    {(Object.keys(TOOL_STEEL_HEAT_TREAT_DB) as ToolSteelAlloyId[]).map((id) => (
                      <option key={id} value={id}>
                        {TOOL_STEEL_HEAT_TREAT_DB[id].name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Kiln Atmosphere</label>
                  <select
                    value={htAtmosphere}
                    onChange={(e) =>
                      setHtAtmosphere(e.target.value as 'stainless-foil' | 'open-furnace')
                    }
                    className="w-full px-2 py-1.5 border border-slate-300 rounded-md bg-white"
                  >
                    <option value="stainless-foil">309 SS Foil Wrap / Vacuum</option>
                    <option value="open-furnace">Open Electric Kiln / Torch</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Ruling Sec ({uL})
                  </label>
                  <input
                    type="number"
                    min={isIn ? 0.12 : 3}
                    step={isIn ? 0.05 : 2}
                    value={fromMm(htSectionMm, isIn ? 2 : 0)}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (!Number.isFinite(v) || v <= 0) return;
                      setHtSectionMm(Math.max(3, toMm(v)));
                    }}
                    className="w-full px-2 py-1.5 font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Key Dim ({uL})
                  </label>
                  <input
                    type="number"
                    min={isIn ? 0.2 : 5}
                    step={isIn ? 0.1 : 5}
                    value={fromMm(htFeatureMm, isIn ? 2 : 0)}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (!Number.isFinite(v) || v <= 0) return;
                      setHtFeatureMm(Math.max(5, toMm(v)));
                    }}
                    className="w-full px-2 py-1.5 font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Temper (°C)
                  </label>
                  <input
                    type="number"
                    min={heatTreatResult.spec.minTemperC}
                    max={heatTreatResult.spec.maxTemperC}
                    step={5}
                    value={htTemperC}
                    onChange={(e) => setHtTemperC(Number(e.target.value) || 200)}
                    className="w-full px-2 py-1.5 font-mono border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <input
                  type="range"
                  min={heatTreatResult.spec.minTemperC}
                  max={heatTreatResult.spec.maxTemperC}
                  step={5}
                  value={heatTreatResult.temperTempC}
                  onChange={(e) => setHtTemperC(Number(e.target.value))}
                  className="w-full accent-amber-600"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-500">
                  <span>{heatTreatResult.spec.minTemperC} °C (Harder)</span>
                  <span className="font-semibold text-amber-800">
                    {heatTreatResult.temperTempC} °C → {heatTreatResult.expectedHrc} HRC
                  </span>
                  <span>{heatTreatResult.spec.maxTemperC} °C (Tougher)</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-2.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <div className="text-[10px] font-semibold text-slate-500 uppercase">
                    Austenitize &amp; Soak
                  </div>
                  <div className="mt-1 font-mono font-bold text-slate-900">
                    {heatTreatResult.spec.austenitizeTempC}
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-amber-700">
                    Soak {heatTreatResult.soakTimeMin} min · Preheat {heatTreatResult.spec.preheatTempC}
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <div className="text-[10px] font-semibold text-slate-500 uppercase">
                    Tempered Hardness
                  </div>
                  <div className="mt-1 font-mono font-bold text-emerald-700">
                    {heatTreatResult.expectedHrc} HRC @ {heatTreatResult.temperTempC} °C
                  </div>
                  <div className="mt-1 text-[11px] text-slate-600">
                    {heatTreatResult.spec.temperCycles} ({heatTreatResult.temperTimePerCycleMin} min/ea)
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <div className="text-[10px] font-semibold text-slate-500 uppercase">
                    Pre-HT Grind Stock / Side
                  </div>
                  <div className="mt-1 font-mono font-bold text-blue-700">
                    +{fmt(heatTreatResult.recommendedGrindAllowancePerSideMm, 3)} {uL} / side
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-slate-500">
                    ΔSize: {heatTreatResult.expectedGrowthMinMm} to +{heatTreatResult.expectedGrowthMaxMm} mm
                  </div>
                </div>
              </div>

              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-[11px] text-slate-700">
                <strong>Quench ({heatTreatResult.spec.dinEnEquiv}):</strong> {heatTreatResult.spec.quenchMedium}.{' '}
                <span className="text-slate-500">Use: {heatTreatResult.spec.typicalToolingUse}.</span>
              </div>

              {heatTreatResult.brittlenessAdvisory && (
                <div className="p-2 bg-amber-50 border border-amber-200 rounded text-[11px] text-amber-900 flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{heatTreatResult.brittlenessAdvisory}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Live Equations & Standards Verifier Drawer */}
        <EquationsVerifierDrawer
          title="Toolmaker Metrology, Structural & Heat-Treat Equations"
          subtitle="ISO 286-2 limits, SME punch clearance, Euler-Bernoulli / Castigliano deflection & ASM Vol. 4 temper curves"
          equations={hubEquations}
        />
      </div>
    </div>
  );
};
