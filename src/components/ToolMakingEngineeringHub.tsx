import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CircleDot,
  Gauge,
  Printer,
  Ruler,
  Wrench,
} from 'lucide-react';
import { ToolMakingInput, ToolMakingResult, UnitSystem } from '../types/engineering';
import {
  calculateFormingShaftAudit,
  calculateIso286Fit,
  calculatePunchDieClearance,
  DIE_SHEET_ALLOYS,
  DieSheetAlloyId,
  exportToolmakerMetrologyPDF,
  ISO_FIT_DESCRIPTIONS,
  IsoFitPresetId,
} from '../utils/toolMakingEngineeringMath';
import { evaluateRotaryDieAnalysis } from '../utils/rotaryDieSpringbackMath';

interface ToolMakingEngineeringHubProps {
  input: ToolMakingInput;
  result: ToolMakingResult;
  unit: UnitSystem;
}

export const ToolMakingEngineeringHub: React.FC<ToolMakingEngineeringHubProps> = ({
  input,
  result,
  unit,
}) => {
  const isIn = unit === 'in';
  const s = isIn ? 1 / 25.4 : 1;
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

  const [activeSubPanel, setActiveSubPanel] = useState<'iso-fit' | 'punch-die' | 'shaft-audit'>(
    'iso-fit'
  );

  // 1. ISO 286-2 Fit state
  const [nominalDiaMm, setNominalDiaMm] = useState<number>(defaultFitDiaMm);
  const [fitPreset, setFitPreset] = useState<IsoFitPresetId>('H7/g6');

  // 2. Punch / Blanking Die state
  const [dieOp, setDieOp] = useState<'pierce-hole' | 'blank-disc'>('pierce-hole');
  const [dieAlloy, setDieAlloy] = useState<DieSheetAlloyId>('mild-steel');
  const [punchDiaMm, setPunchDiaMm] = useState<number>(defaultPunchDiaMm);
  const [sheetTMm, setSheetTMm] = useState<number>(defaultSheetTMm);
  const [shearDropMm, setShearDropMm] = useState<number>(0);

  // 3. Cantilever Shaft Audit state
  const [shaftDiaMm, setShaftDiaMm] = useState<number>(
    typeof extMetrics?.shaftDia === 'number' ? extMetrics.shaftDia : 22
  );
  const [shaftOverhangMm, setShaftOverhangMm] = useState<number>(55);
  const [shaftLoadKN, setShaftLoadKN] = useState<number>(
    Math.max(1, Number((result.recommendedRamForceKN || 4.5).toFixed(1)))
  );
  const [shaftYieldMPa, setShaftYieldMPa] = useState<number>(655); // 4140 pre-hard

  // Re-sync defaults cleanly when user switches tools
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
    if (input.toolId === 'dimple-die-set' || input.toolId === 'sheet-punch-crimper') {
      setActiveSubPanel('punch-die');
    } else if (input.toolId === 'bead-roller-frame' || input.toolId === 'slip-roll' || input.toolId === 'ring-roller') {
      setActiveSubPanel('shaft-audit');
    } else if (input.toolId === 'rotary-draw-bender') {
      setFitPreset('H7/h6');
      setActiveSubPanel('iso-fit');
    } else if (input.toolId === 'press-brake-kit') {
      setFitPreset('H7/g6');
      setActiveSubPanel('iso-fit');
    }
  }, [input.toolId, defaultFitDiaMm, defaultPunchDiaMm, defaultSheetTMm, extMetrics?.shaftDia, result.recommendedRamForceKN]);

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
              Toolmaker Metrology, ISO 286-2 Fits &amp; Die Clearance Workbench
            </h3>
            <p className="text-[11px] text-slate-500">
              Exact ISO 286-2:2010 limits, SME punch/blanking die clearances, and Euler-Bernoulli shaft bending checks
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
              heatTreatAlloy: result.heatTreatJaw.alloyName,
              heatTreatHrc: result.heatTreatJaw.targetHrc,
            })
          }
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer transition-colors"
        >
          <Printer className="w-3.5 h-3.5 text-blue-600" />
          Export Metrology &amp; Fit Card PDF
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
            { id: 'punch-die', label: 'Punch / Blanking Die Clearance', icon: Wrench },
            { id: 'shaft-audit', label: 'Cantilever Forming Shaft Stress', icon: Gauge },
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
      <div className="p-4">
        {activeSubPanel === 'iso-fit' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Nominal Bore / Pin Ø (mm)
                  </label>
                  <input
                    type="number"
                    min={3.5}
                    max={180}
                    step={0.5}
                    value={nominalDiaMm}
                    onChange={(e) => setNominalDiaMm(Math.max(3.5, Number(e.target.value) || 20))}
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
                  <label className="block font-medium text-slate-700 mb-1">Target Ø (mm)</label>
                  <input
                    type="number"
                    min={2}
                    step={0.5}
                    value={punchDiaMm}
                    onChange={(e) => setPunchDiaMm(Math.max(2, Number(e.target.value) || 25))}
                    className="w-full px-2 py-1.5 font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Sheet t (mm)</label>
                  <input
                    type="number"
                    min={0.3}
                    step={0.1}
                    value={sheetTMm}
                    onChange={(e) => setSheetTMm(Math.max(0.3, Number(e.target.value) || 1.6))}
                    className="w-full px-2 py-1.5 font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Shear Grind (mm)</label>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={shearDropMm}
                    onChange={(e) => setShearDropMm(Math.max(0, Number(e.target.value) || 0))}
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
                  Shear τ_u = {punchResult.alloy.shearStrengthMPa} MPa · Perimeter {fmt(punchResult.cutPerimeterMm, 1)} {uL}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeSubPanel === 'shaft-audit' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-5 grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Shaft Ø (mm)</label>
                <input
                  type="number"
                  min={8}
                  step={1}
                  value={shaftDiaMm}
                  onChange={(e) => setShaftDiaMm(Math.max(8, Number(e.target.value) || 22))}
                  className="w-full px-2 py-1.5 font-mono border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Overhang L (mm)</label>
                <input
                  type="number"
                  min={10}
                  step={5}
                  value={shaftOverhangMm}
                  onChange={(e) => setShaftOverhangMm(Math.max(10, Number(e.target.value) || 55))}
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
      </div>
    </div>
  );
};
