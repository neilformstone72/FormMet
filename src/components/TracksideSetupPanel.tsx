import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  FileSpreadsheet,
  Plus,
  Printer,
  RotateCcw,
  Save,
  ShieldCheck,
  Sliders,
  Trash2,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import { CarProfile } from '../utils/carProfileStorage';
import {
  calculateFiaHarness,
  FiaHarnessInput,
} from '../utils/raceRallyRefMath';
import {
  BumpSteerInput,
  calculateBumpSteerAndShim,
  calculateCornerWeightSetup,
  CornerWeightSetupInput,
  createDefaultBumpSteerInput,
  createDefaultScrutineeringPack,
  createDefaultSetupForCar,
  ScrutineeringItem,
  ScrutineeringPackState,
  SetupSessionRecord,
} from '../utils/tracksideSetupMath';
import {
  deleteSetupLogRecord,
  exportBumpSteerCSV,
  exportBumpSteerPDF,
  exportMsukNcr2026PDF,
  exportScrutineeringSignOffPDF,
  exportTracksideSetupSheetPDF,
  loadMsukNcrAudit,
  loadScrutineeringPack,
  loadSetupLogsForCar,
  saveMsukNcrAudit,
  saveScrutineeringPack,
  saveSetupLogRecord,
} from '../utils/tracksideSetupExporters';
import {
  createDefaultMsukNcrAuditInput,
  evaluateMsukNcr2026,
  MsukComplianceSection,
  MsukDiscipline,
  MsukExtinguisherType,
  MsukHarnessBoltSpec,
  MsukNcrAuditInput,
} from '../utils/msukNcrCompliance';

// ============================================================================
// REF 32: TRACKSIDE CORNER-WEIGHT & ALIGNMENT SETUP SHEET
// ============================================================================

export const TracksideCornerWeightPanel: React.FC<{
  unit: UnitSystem;
  activeCarProfile: CarProfile;
}> = ({ activeCarProfile }) => {
  const [input, setInput] = useState<CornerWeightSetupInput>(() =>
    createDefaultSetupForCar(activeCarProfile)
  );
  const [logs, setLogs] = useState<SetupSessionRecord[]>(() =>
    loadSetupLogsForCar(activeCarProfile.id)
  );
  const [savedFlash, setSavedFlash] = useState(false);

  useEffect(() => {
    const carLogs = loadSetupLogsForCar(activeCarProfile.id);
    setLogs(carLogs);
    if (carLogs.length > 0) {
      setInput(carLogs[0].input);
    } else {
      setInput(createDefaultSetupForCar(activeCarProfile));
    }
  }, [activeCarProfile.id]);

  const result = useMemo(() => calculateCornerWeightSetup(input), [input]);

  const setField = <K extends keyof CornerWeightSetupInput>(
    key: K,
    val: CornerWeightSetupInput[K]
  ) => setInput((prev) => ({ ...prev, [key]: val }));

  const handleSaveSession = () => {
    const rec: SetupSessionRecord = {
      id: `set_${Date.now().toString(36)}`,
      carId: activeCarProfile.id,
      savedAt: new Date().toISOString(),
      input,
      crossWeightPct: result.crossWeightPct,
      totalMassKg: result.totalMassKg,
    };
    saveSetupLogRecord(rec);
    setLogs(loadSetupLogsForCar(activeCarProfile.id));
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
            Trackside Corner-Weight, Ride Height &amp; Perch-Turn Setup Sheet — {activeCarProfile.name}
          </h2>
          <p className="text-[11px] text-slate-500">
            Calculates diagonal wedge, cross-weight % and exact coilover spring-perch turns per corner to hit 50.0%. Logs per Active Car Profile.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSaveSession}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md cursor-pointer"
          >
            {savedFlash ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            {savedFlash ? 'Session Logged!' : 'Save Session Log'}
          </button>
          <button
            type="button"
            onClick={() => exportTracksideSetupSheetPDF(activeCarProfile, input, result)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Setup Sheet PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-4 space-y-3.5">
          <div className="grid grid-cols-3 gap-2">
            <label className="block col-span-2">
              <span className="text-[10.5px] font-semibold text-slate-600">Circuit / Venue</span>
              <input
                type="text"
                value={input.circuitOrEvent}
                onChange={(e) => setField('circuitOrEvent', e.target.value)}
                className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs"
              />
            </label>
            <label className="block">
              <span className="text-[10.5px] font-semibold text-slate-600">Track Temp (°C)</span>
              <input
                type="number"
                value={input.trackTempC}
                onChange={(e) => setField('trackTempC', Number(e.target.value) || 20)}
                className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono"
              />
            </label>
            <label className="block col-span-2">
              <span className="text-[10.5px] font-semibold text-slate-600">Session Label</span>
              <input
                type="text"
                value={input.sessionName}
                onChange={(e) => setField('sessionName', e.target.value)}
                className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs"
              />
            </label>
            <label className="block">
              <span className="text-[10.5px] font-semibold text-slate-600">Perch Pitch (mm)</span>
              <input
                type="number"
                step={0.25}
                value={input.perchThreadPitchMm}
                onChange={(e) => setField('perchThreadPitchMm', Number(e.target.value) || 1.5)}
                className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10.5px] font-semibold text-slate-600">Target Cross (%)</span>
              <input
                type="number"
                min={45}
                max={55}
                step={0.1}
                value={input.targetCrossWeightPct ?? 50}
                onChange={(e) => setField('targetCrossWeightPct', Number(e.target.value) || 50)}
                className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10.5px] font-semibold text-slate-600">Driver (kg)</span>
              <input
                type="number"
                min={0}
                step={1}
                value={input.driverIncludedKg}
                onChange={(e) => setField('driverIncludedKg', Math.max(0, Number(e.target.value) || 0))}
                className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10.5px] font-semibold text-slate-600">Fuel (L)</span>
              <input
                type="number"
                min={0}
                step={1}
                value={input.fuelLitres}
                onChange={(e) => setField('fuelLitres', Math.max(0, Number(e.target.value) || 0))}
                className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono"
              />
            </label>
          </div>

          {/* 4-Corner Scale Box */}
          <div className="p-3 rounded-md bg-slate-50 border border-slate-200 space-y-2">
            <div className="text-[11px] font-bold uppercase text-slate-600">
              Corner Scale Readings (kg · w/ Driver {input.driverIncludedKg}kg · {input.fuelLitres}L)
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  ['flKg', 'Front Left (FL)'],
                  ['frKg', 'Front Right (FR)'],
                  ['rlKg', 'Rear Left (RL)'],
                  ['rrKg', 'Rear Right (RR)'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="block">
                  <span className="text-[10.5px] font-semibold text-slate-600">{label}</span>
                  <input
                    type="number"
                    min={50}
                    step={0.5}
                    value={input[key]}
                    onChange={(e) => setField(key, Number(e.target.value) || 0)}
                    className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono font-bold bg-white"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">F Ride Ht (mm)</span>
              <input
                type="number"
                value={input.frontRideHeightMm}
                onChange={(e) => setField('frontRideHeightMm', Number(e.target.value) || 120)}
                className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">R Ride Ht (mm)</span>
              <input
                type="number"
                value={input.rearRideHeightMm}
                onChange={(e) => setField('rearRideHeightMm', Number(e.target.value) || 130)}
                className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">F Camber (°)</span>
              <input
                type="number"
                step={0.1}
                value={input.frontCamberDeg}
                onChange={(e) => setField('frontCamberDeg', Number(e.target.value) || 0)}
                className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">R Camber (°)</span>
              <input
                type="number"
                step={0.1}
                value={input.rearCamberDeg}
                onChange={(e) => setField('rearCamberDeg', Number(e.target.value) || 0)}
                className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">F Toe (mm)</span>
              <input
                type="number"
                step={0.5}
                value={input.frontToeMm}
                onChange={(e) => setField('frontToeMm', Number(e.target.value) || 0)}
                className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">R Toe (mm)</span>
              <input
                type="number"
                step={0.5}
                value={input.rearToeMm}
                onChange={(e) => setField('rearToeMm', Number(e.target.value) || 0)}
                className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">F Spring (N/mm)</span>
              <input
                type="number"
                step={5}
                value={input.frontSpringNmm}
                onChange={(e) => setField('frontSpringNmm', Number(e.target.value) || 85)}
                className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">R Spring (N/mm)</span>
              <input
                type="number"
                step={5}
                value={input.rearSpringNmm}
                onChange={(e) => setField('rearSpringNmm', Number(e.target.value) || 65)}
                className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">Caster (°)</span>
              <input
                type="number"
                step={0.1}
                value={input.casterDeg}
                onChange={(e) => setField('casterDeg', Number(e.target.value) || 0)}
                className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">Front ARB</span>
              <input
                type="text"
                value={input.frontArbSetting}
                onChange={(e) => setField('frontArbSetting', e.target.value)}
                className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs"
              />
            </label>
            <label className="block col-span-2">
              <span className="text-[10px] font-semibold text-slate-600">Rear ARB</span>
              <input
                type="text"
                value={input.rearArbSetting}
                onChange={(e) => setField('rearArbSetting', e.target.value)}
                className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs"
              />
            </label>
          </div>

          <textarea
            rows={2}
            value={input.notes}
            onChange={(e) => setField('notes', e.target.value)}
            placeholder="Setup & driver feedback notes..."
            className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
          />
        </div>

        {/* Right: Balance Readouts, Perch Turns Guide & Car Session Logs */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">Total Mass</div>
              <div className="text-xl font-bold font-mono text-slate-900 mt-0.5">
                {result.totalMassKg} kg
              </div>
              <div className="text-[11px] text-slate-500">
                F {result.frontAxleKg} · R {result.rearAxleKg} kg
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">Cross Weight</div>
              <div
                className={`text-xl font-bold font-mono mt-0.5 ${
                  result.balanceQuality === 'excellent'
                    ? 'text-emerald-700'
                    : result.balanceQuality === 'good'
                    ? 'text-blue-700'
                    : 'text-amber-700'
                }`}
              >
                {result.crossWeightPct}%
              </div>
              <div className="text-[11px] text-slate-500">
                Wedge {result.wedgeKg >= 0 ? '+' : ''}{result.wedgeKg} kg
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">F / R Split</div>
              <div className="text-xl font-bold font-mono text-slate-900 mt-0.5">
                {result.frontPct} / {result.rearPct}%
              </div>
              <div className="text-[11px] text-slate-500">
                L {result.leftPct}% · R {result.rightPct}%
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">Wheel Rates</div>
              <div className="text-sm font-bold font-mono text-blue-700 mt-1">
                {result.frontWheelRateNmm} / {result.rearWheelRateNmm} N/mm
              </div>
              <div className="text-[11px] text-slate-500">
                MR {input.frontMotionRatio}/{input.rearMotionRatio}
              </div>
            </div>
          </div>

          {/* 4-Corner Perch Turns Prescription */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900">
                Spring-Perch Turn Prescription to Hit {(input.targetCrossWeightPct ?? 50.0).toFixed(1)}% Cross-Weight
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                + = Raise/Preload Perch · − = Lower Perch
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono">
              {[
                { label: 'FL Perch', turns: result.perchTurnsToBalance.fl, wt: input.flKg },
                { label: 'FR Perch', turns: result.perchTurnsToBalance.fr, wt: input.frKg },
                { label: 'RL Perch', turns: result.perchTurnsToBalance.rl, wt: input.rlKg },
                { label: 'RR Perch', turns: result.perchTurnsToBalance.rr, wt: input.rrKg },
              ].map((c) => (
                <div key={c.label} className="p-2.5 rounded border border-slate-200 bg-slate-50">
                  <div className="text-[10.5px] font-sans font-bold text-slate-500">{c.label}</div>
                  <div
                    className={`text-sm font-bold mt-0.5 ${
                      Math.abs(c.turns) < 0.15
                        ? 'text-emerald-700'
                        : c.turns > 0
                        ? 'text-blue-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {c.turns >= 0 ? '+' : ''}
                    {c.turns.toFixed(2)} turns
                  </div>
                  <div className="text-[10.5px] text-slate-500">{c.wt.toFixed(1)} kg</div>
                </div>
              ))}
            </div>
          </div>

          {/* Saved Session Logs */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-800">
              Saved Setup Logs for {activeCarProfile.name} ({logs.length})
            </div>
            {logs.length === 0 ? (
              <div className="p-3 text-xs text-slate-500">
                No setup sessions saved for this car yet. Click &ldquo;Save Session Log&rdquo; above after scaling.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[200px] overflow-y-auto">
                {logs.map((l) => (
                  <div key={l.id} className="px-3 py-2 flex items-center justify-between gap-2 text-xs hover:bg-slate-50">
                    <div>
                      <div className="font-semibold text-slate-900">
                        {l.input.circuitOrEvent} — {l.input.sessionName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {l.totalMassKg} kg · Cross {l.crossWeightPct}% · Camber {l.input.frontCamberDeg}°/{l.input.rearCamberDeg}°
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setInput(l.input)}
                        className="px-2 py-1 text-[11px] font-semibold bg-slate-900 text-white rounded hover:bg-slate-800 cursor-pointer"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          deleteSetupLogRecord(l.id);
                          setLogs(loadSetupLogsForCar(activeCarProfile.id));
                        }}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// REF 33: BUMP STEER & TIE-ROD SHIM CALCULATOR
// ============================================================================

export const BumpSteerShimPanel: React.FC<{ unit: UnitSystem }> = ({ unit }) => {
  const [input, setInput] = useState<BumpSteerInput>(createDefaultBumpSteerInput);
  const result = useMemo(() => calculateBumpSteerAndShim(input), [input]);

  const setNum = (key: keyof BumpSteerInput, val: number) =>
    setInput((prev) => ({ ...prev, [key]: val }));

  const svgW = 540;
  const svgH = 220;
  const maxAbsToe = Math.max(
    1.5,
    ...result.points.map((p) => Math.max(Math.abs(p.toeDeg), Math.abs(p.optToeDeg)))
  );
  const tx = (deg: number) => svgW / 2 + (deg / maxAbsToe) * (svgW / 2 - 44);
  const ty = (travelMm: number) => svgH / 2 - (travelMm / 65) * (svgH / 2 - 22);

  const curPath = result.points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${tx(p.toeDeg).toFixed(1)} ${ty(p.travelMm).toFixed(1)}`)
    .join(' ');
  const optPath = result.points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${tx(p.optToeDeg).toFixed(1)} ${ty(p.travelMm).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
            Bump Steer &amp; Tie-Rod Shim Calculator (±60 mm Wheel Travel)
          </h2>
          <p className="text-[11px] text-slate-500">
            Sweeps control-arm and steering rack arcs across bump &amp; rebound to plot toe change and solve the exact steering arm spacer (mm).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportBumpSteerCSV(input, result)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            Sweep CSV
          </button>
          <button
            type="button"
            onClick={() => exportBumpSteerPDF(input, result, unit)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-blue-600" />
            Shim PDF
          </button>
          <button
            type="button"
            onClick={() => setInput((prev) => ({ ...prev, shimThicknessMm: result.optimalShimMm }))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5" />
            Apply Optimal Shim ({result.optimalShimMm >= 0 ? '+' : ''}{result.optimalShimMm} mm)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['rackInnerYMm', 'Rack Joint Y (mm)'],
                ['rackInnerZMm', 'Rack Height Z (mm)'],
                ['outerTieRodYMm', 'Outer Tie-Rod Y (mm)'],
                ['outerTieRodZBaseMm', 'Steer Arm Z (mm)'],
                ['shimThicknessMm', 'Current Shim (mm)'],
                ['steeringArmRadiusMm', 'Steer Arm Rad (mm)'],
                ['lcaInnerYMm', 'LCA Inner Y (mm)'],
                ['lcaInnerZMm', 'LCA Inner Z (mm)'],
                ['lcaOuterYMm', 'LCA Outer Y (mm)'],
                ['lcaOuterZMm', 'LCA Outer Z (mm)'],
                ['ucaInnerYMm', 'UCA Inner Y (mm)'],
                ['ucaInnerZMm', 'UCA Inner Z (mm)'],
                ['ucaOuterYMm', 'UCA Outer Y (mm)'],
                ['ucaOuterZMm', 'UCA Outer Z (mm)'],
              ] as const
            ).map(([k, label]) => (
              <label key={k} className="block">
                <span className="text-[10.5px] font-semibold text-slate-600">{label}</span>
                <input
                  type="number"
                  step={k === 'shimThicknessMm' ? 0.25 : 2}
                  value={input[k]}
                  onChange={(e) => setNum(k, Number(e.target.value) || 0)}
                  className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono"
                />
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setInput(createDefaultBumpSteerInput())}
            className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Geometry Defaults
          </button>
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">Current Excursion</div>
              <div className="text-xl font-bold font-mono text-amber-700 mt-0.5">
                {result.totalExcursionMm} mm
              </div>
              <div className="text-[11px] text-slate-500">Peak {result.peakBumpSteerDeg}°</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">Optimal Shim</div>
              <div className="text-xl font-bold font-mono text-emerald-700 mt-0.5">
                {result.optimalShimMm >= 0 ? '+' : ''}
                {result.optimalShimMm} mm
              </div>
              <div className="text-[11px] text-slate-500">
                Reduces sweep {result.improvementPct}%
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">Shimmed Excursion</div>
              <div className="text-xl font-bold font-mono text-blue-700 mt-0.5">
                {result.optimalExcursionMm} mm
              </div>
              <div className="text-[11px] text-slate-500">Across ±50 mm travel</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">Slope</div>
              <div className="text-xl font-bold font-mono text-slate-900 mt-0.5">
                {result.avgDegPerMm}°/mm
              </div>
              <div className="text-[11px] text-slate-500">Average gradient</div>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-950 font-medium">
            {result.directionHint}
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500">
              <span className="font-bold text-slate-800">
                Bump Steer Curve (Toe ° vs Wheel Travel)
              </span>
              <span className="font-mono">
                Blue = Current Shim · Dashed Green = Optimal Shimmed
              </span>
            </div>
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto bg-slate-50 rounded border border-slate-200">
              <line x1={svgW / 2} y1={14} x2={svgW / 2} y2={svgH - 14} stroke="#94a3b8" strokeWidth={1.2} />
              <line x1={26} y1={svgH / 2} x2={svgW - 26} y2={svgH / 2} stroke="#94a3b8" strokeWidth={1.2} />
              <path d={optPath} fill="none" stroke="#10b981" strokeWidth={2} strokeDasharray="5 3" />
              <path d={curPath} fill="none" stroke="#2563eb" strokeWidth={2.5} />
              {result.points.map((p) => (
                <circle key={p.travelMm} cx={tx(p.toeDeg)} cy={ty(p.travelMm)} r={2.8} fill="#1d4ed8" />
              ))}
              <text x={svgW - 28} y={svgH / 2 - 5} textAnchor="end" className="fill-slate-500 text-[9.5px] font-mono">
                +Toe In ({maxAbsToe.toFixed(1)}°)
              </text>
              <text x={28} y={svgH / 2 - 5} className="fill-slate-500 text-[9.5px] font-mono">
                -Toe Out (-{maxAbsToe.toFixed(1)}°)
              </text>
              <text x={svgW / 2 + 5} y={22} className="fill-slate-500 text-[9.5px] font-mono">
                +60 mm BUMP
              </text>
              <text x={svgW / 2 + 5} y={svgH - 16} className="fill-slate-500 text-[9.5px] font-mono">
                -60 mm REBOUND
              </text>
            </svg>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-800">
              Wheel Travel Sweep Readout (±60 mm)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[11px] font-mono">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-2.5 py-1.5 text-left font-sans">Travel</th>
                    <th className="px-2.5 py-1.5 text-right font-sans">Current Toe (°)</th>
                    <th className="px-2.5 py-1.5 text-right font-sans">Rim Toe (mm)</th>
                    <th className="px-2.5 py-1.5 text-right font-sans">Optimal Shimmed (°)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {result.points
                    .filter((p) => p.travelMm % 15 === 0)
                    .map((p) => (
                      <tr key={p.travelMm} className="hover:bg-slate-50">
                        <td className="px-2.5 py-1 font-semibold text-slate-800">
                          {p.travelMm > 0 ? `+${p.travelMm} Bump` : p.travelMm < 0 ? `${p.travelMm} Reb` : '0 Static'}
                        </td>
                        <td className="px-2.5 py-1 text-right text-blue-700">
                          {p.toeDeg >= 0 ? '+' : ''}{p.toeDeg.toFixed(2)}°
                        </td>
                        <td className="px-2.5 py-1 text-right text-slate-600">
                          {p.toeMmOnRim >= 0 ? '+' : ''}{p.toeMmOnRim.toFixed(2)} mm
                        </td>
                        <td className="px-2.5 py-1 text-right font-semibold text-emerald-700">
                          {p.optToeDeg >= 0 ? '+' : ''}{p.optToeDeg.toFixed(2)}°
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// REF 34: TORQUE WITNESS & SCRUTINEERING SIGN-OFF PACK
// ============================================================================

export interface ScrutineeringTorqueBridge {
  fastener: string;
  boltSize: string;
  condition: string;
  specTorqueNm: number;
}

export const ScrutineeringSignOffPanel: React.FC<{
  unit: UnitSystem;
  activeCarProfile: CarProfile;
  fiaHarness?: FiaHarnessInput;
  torqueSpecSummary?: ScrutineeringTorqueBridge;
  cageAuditBridge?: Partial<MsukNcrAuditInput>;
}> = ({ unit, activeCarProfile, fiaHarness, torqueSpecSummary, cageAuditBridge }) => {
  const [pack, setPack] = useState<ScrutineeringPackState>(() =>
    loadScrutineeringPack(activeCarProfile.id)
  );
  const [msukInput, setMsukInput] = useState<MsukNcrAuditInput>(() =>
    loadMsukNcrAudit(activeCarProfile)
  );
  const [syncedFlash, setSyncedFlash] = useState(false);

  useEffect(() => {
    setPack(loadScrutineeringPack(activeCarProfile.id));
    setMsukInput(loadMsukNcrAudit(activeCarProfile));
  }, [activeCarProfile.id]);

  useEffect(() => {
    saveScrutineeringPack(pack);
  }, [pack]);

  useEffect(() => {
    saveMsukNcrAudit(activeCarProfile.id, msukInput);
  }, [activeCarProfile.id, msukInput]);

  const msukReport = useMemo(() => evaluateMsukNcr2026(msukInput), [msukInput]);

  const handlePullTorqueAndFia = () => {
    const harnessRes = fiaHarness ? calculateFiaHarness(fiaHarness) : null;

    setPack((prev) => {
      let nextTorqueItems = [...prev.torqueItems];
      if (torqueSpecSummary) {
        const existingIdx = nextTorqueItems.findIndex((t) => t.id === 'tw-torque-sync');
        const syncedRow = {
          id: 'tw-torque-sync',
          fastener: torqueSpecSummary.fastener,
          boltSize: torqueSpecSummary.boltSize,
          torqueCondition: torqueSpecSummary.condition,
          specTorqueNm: torqueSpecSummary.specTorqueNm,
          witnessPainted: existingIdx >= 0 ? nextTorqueItems[existingIdx].witnessPainted : false,
          verifiedBy: existingIdx >= 0 ? nextTorqueItems[existingIdx].verifiedBy : '',
        };
        if (existingIdx >= 0) {
          nextTorqueItems[existingIdx] = syncedRow;
        } else {
          nextTorqueItems = [syncedRow, ...nextTorqueItems];
        }
      }

      let nextSafetyItems = [...prev.safetyItems];
      if (fiaHarness && harnessRes) {
        const isPass =
          harnessRes.shoulderStatus.startsWith('FIA') &&
          harnessRes.lapStatus.startsWith('FIA') &&
          harnessRes.crotchStatus.startsWith('FIA');
        nextSafetyItems = nextSafetyItems.map((s) =>
          s.id === 'sc-2'
            ? {
                ...s,
                status: isPass ? 'pass' : 'action',
                note: `Shoulder ${harnessRes.shoulderAngleDeg.toFixed(1)}° (${harnessRes.shoulderStatus}) · Lap ${fiaHarness.lapBeltAngleDeg}°`,
              }
            : s
        );
      }

      return {
        ...prev,
        torqueItems: nextTorqueItems,
        safetyItems: nextSafetyItems,
      };
    });

    setMsukInput((prev) => ({
      ...prev,
      vehicleName: activeCarProfile.name,
      engineCapacityCc: activeCarProfile.engineDisplacementCc || prev.engineCapacityCc,
      ...(cageAuditBridge ?? {}),
      ...(harnessRes && fiaHarness
        ? {
            harnessShoulderAngleDeg: Number((-harnessRes.shoulderAngleDeg).toFixed(1)),
            harnessLapAngleDeg: fiaHarness.lapBeltAngleDeg,
          }
        : {}),
    }));

    setSyncedFlash(true);
    setTimeout(() => setSyncedFlash(false), 2000);
  };

  const paintedCount = pack.torqueItems.filter((t) => t.witnessPainted).length;
  const safetyPassCount = pack.safetyItems.filter((s) => s.status === 'pass').length;
  const allClear =
    paintedCount === pack.torqueItems.length &&
    pack.safetyItems.every((s) => s.status !== 'action');

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-blue-600" />
            Torque Witness &amp; Pre-Event Scrutineering Pack — {activeCarProfile.name}
          </h2>
          <p className="text-[11px] text-slate-500">
            Track bolt sizes, dry/lubed torque condition, paint-pen witness marks &amp; FIA/MSUK safety compliance per vehicle, then export a signed PDF Pack.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePullTorqueAndFia}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer"
          >
            {syncedFlash ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Sliders className="w-3.5 h-3.5" />}
            {syncedFlash ? 'Synced Car, Cage & Harness!' : 'Pull Car, Cage, Harness & Torque'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPack(createDefaultScrutineeringPack(activeCarProfile.id));
              setMsukInput(
                createDefaultMsukNcrAuditInput(
                  activeCarProfile.engineDisplacementCc || 1998,
                  activeCarProfile.name
                )
              );
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Checklists
          </button>
          <button
            type="button"
            onClick={() => exportScrutineeringSignOffPDF(activeCarProfile, pack, unit)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Sign-Off Pack PDF
          </button>
        </div>
      </div>

      {/* Event / Inspector / Expiry Metadata */}
      <div className="bg-white border border-slate-200 rounded-lg p-3 grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
        <label className="block sm:col-span-2">
          <span className="text-[10.5px] font-semibold text-slate-600">Event / Build Check Title</span>
          <input
            type="text"
            value={pack.eventTitle}
            onChange={(e) => setPack({ ...pack, eventTitle: e.target.value })}
            className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs"
          />
        </label>
        <label className="block">
          <span className="text-[10.5px] font-semibold text-slate-600">Chief Mechanic / Inspector</span>
          <input
            type="text"
            value={pack.inspectorName}
            onChange={(e) => setPack({ ...pack, inspectorName: e.target.value })}
            className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs"
          />
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="block">
            <span className="text-[10.5px] font-semibold text-slate-600">Harness Exp</span>
            <input
              type="text"
              value={pack.harnessExpiryYear}
              onChange={(e) => setPack({ ...pack, harnessExpiryYear: e.target.value })}
              className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[10.5px] font-semibold text-slate-600">Extinguisher</span>
            <input
              type="text"
              value={pack.extinguisherServiceDate}
              onChange={(e) => setPack({ ...pack, extinguisherServiceDate: e.target.value })}
              className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono"
            />
          </label>
        </div>
      </div>

      <div
        className={`rounded-lg border p-3 flex flex-wrap items-center justify-between gap-2 text-xs ${
          allClear
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : 'bg-amber-50 border-amber-300 text-amber-950'
        }`}
      >
        <div className="flex items-center gap-2">
          {allClear ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          )}
          <span className="font-semibold">
            Witness Paint Progress: {paintedCount}/{pack.torqueItems.length} assemblies · Safety Audit:{' '}
            {safetyPassCount}/{pack.safetyItems.length} passed
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Critical Fastener Witness Table */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800">Critical Fastener Torque Witness Log</span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  setPack({
                    ...pack,
                    torqueItems: [
                      ...pack.torqueItems,
                      {
                        id: `tw_${Date.now().toString(36)}`,
                        fastener: 'Custom Suspension / Chassis Joint',
                        boltSize: 'M10×1.5 Cl.10.9',
                        torqueCondition: 'Dry',
                        specTorqueNm: 55,
                        witnessPainted: false,
                        verifiedBy: '',
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 hover:text-blue-700 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Fastener
              </button>
              <button
                type="button"
                onClick={() =>
                  setPack({
                    ...pack,
                    torqueItems: pack.torqueItems.map((t) => ({ ...t, witnessPainted: true })),
                  })
                }
                className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
              >
                Mark All Witnessed
              </button>
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {pack.torqueItems.map((item) => (
              <div key={item.id} className="p-2.5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                    <input
                      type="checkbox"
                      checked={item.witnessPainted}
                      onChange={(e) =>
                        setPack({
                          ...pack,
                          torqueItems: pack.torqueItems.map((t) =>
                            t.id === item.id ? { ...t, witnessPainted: e.target.checked } : t
                          ),
                        })
                      }
                      className="rounded border-slate-300"
                    />
                    <input
                      type="text"
                      value={item.fastener}
                      onChange={(e) =>
                        setPack({
                          ...pack,
                          torqueItems: pack.torqueItems.map((t) =>
                            t.id === item.id ? { ...t, fastener: e.target.value } : t
                          ),
                        })
                      }
                      className={`w-full rounded border border-transparent hover:border-slate-200 focus:border-slate-300 px-1 py-0.5 text-xs bg-transparent ${
                        item.witnessPainted ? 'font-semibold text-emerald-900' : 'text-slate-800'
                      }`}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setPack({
                        ...pack,
                        torqueItems: pack.torqueItems.filter((t) => t.id !== item.id),
                      })
                    }
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    title="Remove row"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-12 gap-1.5 pl-6">
                  <input
                    type="text"
                    value={item.boltSize ?? ''}
                    placeholder="Bolt Size / Grade"
                    onChange={(e) =>
                      setPack({
                        ...pack,
                        torqueItems: pack.torqueItems.map((t) =>
                          t.id === item.id ? { ...t, boltSize: e.target.value } : t
                        ),
                      })
                    }
                    className="col-span-4 rounded border border-slate-200 px-1.5 py-0.5 text-[11px] font-mono text-slate-700"
                  />
                  <input
                    type="text"
                    value={item.torqueCondition ?? 'Dry'}
                    placeholder="Dry / Lubed"
                    onChange={(e) =>
                      setPack({
                        ...pack,
                        torqueItems: pack.torqueItems.map((t) =>
                          t.id === item.id ? { ...t, torqueCondition: e.target.value } : t
                        ),
                      })
                    }
                    className="col-span-3 rounded border border-slate-200 px-1.5 py-0.5 text-[11px] text-slate-700"
                  />
                  <div className="col-span-3 flex items-center gap-1">
                    <input
                      type="number"
                      value={item.specTorqueNm}
                      onChange={(e) =>
                        setPack({
                          ...pack,
                          torqueItems: pack.torqueItems.map((t) =>
                            t.id === item.id
                              ? { ...t, specTorqueNm: Number(e.target.value) || 0 }
                              : t
                          ),
                        })
                      }
                      className="w-full rounded border border-slate-200 px-1.5 py-0.5 text-[11px] font-mono text-right"
                    />
                    <span className="text-[10.5px] font-mono text-slate-500">Nm</span>
                  </div>
                  <input
                    type="text"
                    value={item.verifiedBy}
                    placeholder="Init."
                    onChange={(e) =>
                      setPack({
                        ...pack,
                        torqueItems: pack.torqueItems.map((t) =>
                          t.id === item.id ? { ...t, verifiedBy: e.target.value } : t
                        ),
                      })
                    }
                    className="col-span-2 rounded border border-slate-200 px-1.5 py-0.5 text-[11px] font-mono text-center"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* FIA / MSUK Safety Scrutineering Checklist */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              FIA / MSUK Technical Safety Inspection
            </span>
            <button
              type="button"
              onClick={() =>
                setPack({
                  ...pack,
                  safetyItems: [
                    ...pack.safetyItems,
                    {
                      id: `sc_${Date.now().toString(36)}`,
                      item: 'Custom Pre-Event Safety Item',
                      regulation: 'Event Reg',
                      status: 'pass',
                      note: '',
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 hover:text-blue-700 cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Add Item
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {pack.safetyItems.map((s) => (
              <div key={s.id} className="p-2.5 space-y-1 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={s.item}
                    onChange={(e) =>
                      setPack({
                        ...pack,
                        safetyItems: pack.safetyItems.map((x) =>
                          x.id === s.id ? { ...x, item: e.target.value } : x
                        ),
                      })
                    }
                    className="flex-1 font-semibold text-slate-900 rounded border border-transparent hover:border-slate-200 focus:border-slate-300 px-1 py-0.5 text-xs bg-transparent"
                  />
                  <select
                    value={s.status}
                    onChange={(e) =>
                      setPack({
                        ...pack,
                        safetyItems: pack.safetyItems.map((x) =>
                          x.id === s.id
                            ? { ...x, status: e.target.value as ScrutineeringItem['status'] }
                            : x
                        ),
                      })
                    }
                    className={`rounded border px-1.5 py-0.5 text-[11px] font-bold ${
                      s.status === 'pass'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : s.status === 'action'
                        ? 'bg-amber-50 border-amber-300 text-amber-800'
                        : 'bg-slate-50 border-slate-300 text-slate-600'
                    }`}
                  >
                    <option value="pass">PASS</option>
                    <option value="action">ACTION</option>
                    <option value="na">N/A</option>
                  </select>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                  <span className="font-mono shrink-0">{s.regulation}</span>
                  <input
                    type="text"
                    value={s.note}
                    onChange={(e) =>
                      setPack({
                        ...pack,
                        safetyItems: pack.safetyItems.map((x) =>
                          x.id === s.id ? { ...x, note: e.target.value } : x
                        ),
                      })
                    }
                    className="flex-1 rounded border border-slate-200 px-1.5 py-0.5 text-[11px] text-slate-700"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Motorsport UK NCR 2026 Edition 5 Compliance Checker (Chapter 7) */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Motorsport UK NCR 2026 Edition 5 — Chapter 7 Scrutineering Audit
            </h3>
            <p className="text-[11px] text-slate-300 mt-0.5">
              Verified Ch.7 thresholds: App.3/13 ROPS (350 N/mm² yield, 45×2.5 mm, ≥3×D CLR, ≥30° backstay), App.5 Electrical/Rain Light, App.6 Fire, App.7 Harness/Seat, Oil Catch &amp; Tow Eyes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-xs font-mono font-bold px-2.5 py-1 rounded border ${
                msukReport.overallVerdict === 'SCRUTINEERING READY'
                  ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-300'
                  : msukReport.overallVerdict === 'ADVISORIES TO VERIFY'
                    ? 'bg-amber-950/60 border-amber-500/60 text-amber-300'
                    : 'bg-rose-950/60 border-rose-500/60 text-rose-300'
              }`}
            >
              {msukReport.overallVerdict} · {msukReport.passCount}P / {msukReport.warnCount}A / {msukReport.failCount}F
            </span>
            <button
              type="button"
              onClick={() => exportMsukNcr2026PDF(activeCarProfile, msukInput, msukReport)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-100 rounded cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Export NCR 2026 Audit PDF
            </button>
          </div>
        </div>

        {/* Interactive Chapter 7 Vehicle Spec Inputs */}
        <div className="p-3.5 bg-slate-50 border-b border-slate-200 space-y-3 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
            <label className="block sm:col-span-2">
              <span className="text-[10.5px] font-semibold text-slate-600">Discipline</span>
              <select
                value={msukInput.discipline}
                onChange={(e) =>
                  setMsukInput({ ...msukInput, discipline: e.target.value as MsukDiscipline })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs"
              >
                <option value="circuit-race">Circuit Race (App.3/5/6/7)</option>
                <option value="stage-rally">Stage Rally (App.3/5/6/7)</option>
                <option value="sprint-hillclimb">Sprint / Hillclimb</option>
                <option value="club-track">Clubman / Track</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[10.5px] font-semibold text-slate-600">Engine (cc)</span>
              <input
                type="number"
                value={msukInput.engineCapacityCc}
                onChange={(e) =>
                  setMsukInput({ ...msukInput, engineCapacityCc: Number(e.target.value) || 0 })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10.5px] font-semibold text-slate-600">Catch Tank (L)</span>
              <input
                type="number"
                step="0.1"
                value={msukInput.catchTankLitres}
                onChange={(e) =>
                  setMsukInput({ ...msukInput, catchTankLitres: Number(e.target.value) || 0 })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-mono"
              />
            </label>
            <div className="flex flex-col justify-end gap-1 pb-0.5">
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={msukInput.fhrInUse}
                  onChange={(e) => setMsukInput({ ...msukInput, fhrInUse: e.target.checked })}
                  className="rounded border-slate-300"
                />
                FHR / HANS Active
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={msukInput.catchTankTranslucent}
                  onChange={(e) =>
                    setMsukInput({ ...msukInput, catchTankTranslucent: e.target.checked })
                  }
                  className="rounded border-slate-300"
                />
                Translucent Catch Tank
              </label>
            </div>
            <div className="flex flex-col justify-end gap-1 pb-0.5">
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={msukInput.hasRopsCertificateOrHomologation}
                  onChange={(e) =>
                    setMsukInput({
                      ...msukInput,
                      hasRopsCertificateOrHomologation: e.target.checked,
                    })
                  }
                  className="rounded border-slate-300"
                />
                FIA/ASN ROPS Cert
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={msukInput.dualThrottleReturnSprings}
                  onChange={(e) =>
                    setMsukInput({ ...msukInput, dualThrottleReturnSprings: e.target.checked })
                  }
                  className="rounded border-slate-300"
                />
                Dual Throttle Springs
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 pt-2 border-t border-slate-200">
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">Primary OD (mm)</span>
              <input
                type="number"
                step="0.1"
                value={msukInput.primaryTubeOdMm}
                onChange={(e) =>
                  setMsukInput({ ...msukInput, primaryTubeOdMm: Number(e.target.value) || 0 })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">Prim Wall (mm)</span>
              <input
                type="number"
                step="0.1"
                value={msukInput.primaryTubeWallMm}
                onChange={(e) =>
                  setMsukInput({ ...msukInput, primaryTubeWallMm: Number(e.target.value) || 0 })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">Sec OD (mm)</span>
              <input
                type="number"
                step="0.1"
                value={msukInput.secondaryTubeOdMm}
                onChange={(e) =>
                  setMsukInput({ ...msukInput, secondaryTubeOdMm: Number(e.target.value) || 0 })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">Sec Wall (mm)</span>
              <input
                type="number"
                step="0.1"
                value={msukInput.secondaryTubeWallMm}
                onChange={(e) =>
                  setMsukInput({ ...msukInput, secondaryTubeWallMm: Number(e.target.value) || 0 })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">Yield (N/mm²)</span>
              <input
                type="number"
                step="5"
                value={msukInput.tubeMinYieldMPa}
                onChange={(e) =>
                  setMsukInput({ ...msukInput, tubeMinYieldMPa: Number(e.target.value) || 0 })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">Min CLR (×D)</span>
              <input
                type="number"
                step="0.1"
                value={msukInput.minBendClrRatio}
                onChange={(e) =>
                  setMsukInput({ ...msukInput, minBendClrRatio: Number(e.target.value) || 0 })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">Max Oval (%)</span>
              <input
                type="number"
                step="0.5"
                value={msukInput.maxOvalizationPct}
                onChange={(e) =>
                  setMsukInput({ ...msukInput, maxOvalizationPct: Number(e.target.value) || 0 })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">Backstay (°)</span>
              <input
                type="number"
                step="1"
                value={msukInput.backstayAngleDeg}
                onChange={(e) =>
                  setMsukInput({ ...msukInput, backstayAngleDeg: Number(e.target.value) || 0 })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-mono"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-[11px] text-slate-700">
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <input
                type="checkbox"
                checked={msukInput.isUnalloyedCds}
                onChange={(e) => setMsukInput({ ...msukInput, isUnalloyedCds: e.target.checked })}
                className="rounded border-slate-300"
              />
              Unalloyed CDS (≤0.3% C)
            </label>
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <input
                type="checkbox"
                checked={msukInput.hasMainHoop}
                onChange={(e) => setMsukInput({ ...msukInput, hasMainHoop: e.target.checked })}
                className="rounded border-slate-300"
              />
              Main Hoop
            </label>
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <input
                type="checkbox"
                checked={msukInput.hasDiagonal}
                onChange={(e) => setMsukInput({ ...msukInput, hasDiagonal: e.target.checked })}
                className="rounded border-slate-300"
              />
              Diagonal Brace
            </label>
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <input
                type="checkbox"
                checked={msukInput.hasRoofBrace}
                onChange={(e) => setMsukInput({ ...msukInput, hasRoofBrace: e.target.checked })}
                className="rounded border-slate-300"
              />
              Roof Brace
            </label>
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <input
                type="checkbox"
                checked={msukInput.hasDoorBars}
                onChange={(e) => setMsukInput({ ...msukInput, hasDoorBars: e.target.checked })}
                className="rounded border-slate-300"
              />
              Door Bars
            </label>
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <input
                type="checkbox"
                checked={msukInput.ropsPaddingFitted}
                onChange={(e) =>
                  setMsukInput({ ...msukInput, ropsPaddingFitted: e.target.checked })
                }
                className="rounded border-slate-300"
              />
              ROPS Padding Fitted
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 pt-2 border-t border-slate-200">
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">Main Plate (cm²)</span>
              <input
                type="number"
                value={msukInput.mainFootplateAreaCm2}
                onChange={(e) =>
                  setMsukInput({ ...msukInput, mainFootplateAreaCm2: Number(e.target.value) || 0 })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">Plate Thick (mm)</span>
              <input
                type="number"
                step="0.5"
                value={msukInput.footplateThickMm}
                onChange={(e) =>
                  setMsukInput({ ...msukInput, footplateThickMm: Number(e.target.value) || 0 })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">M8 Bolts/Leg</span>
              <input
                type="number"
                value={msukInput.footplateBoltsPerLeg}
                onChange={(e) =>
                  setMsukInput({ ...msukInput, footplateBoltsPerLeg: Number(e.target.value) || 0 })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">Stay Plate (cm²)</span>
              <input
                type="number"
                value={msukInput.backstayPlateAreaCm2}
                onChange={(e) =>
                  setMsukInput({ ...msukInput, backstayPlateAreaCm2: Number(e.target.value) || 0 })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">Shoulder (°)</span>
              <input
                type="number"
                step="1"
                value={msukInput.harnessShoulderAngleDeg}
                onChange={(e) =>
                  setMsukInput({
                    ...msukInput,
                    harnessShoulderAngleDeg: Number(e.target.value) || 0,
                  })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">Seat Area (cm²)</span>
              <input
                type="number"
                value={msukInput.seatMountAreaCm2}
                onChange={(e) =>
                  setMsukInput({ ...msukInput, seatMountAreaCm2: Number(e.target.value) || 0 })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-mono"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-[10px] font-semibold text-slate-600">Harness Anchor Bolts</span>
              <select
                value={msukInput.harnessBoltSpec}
                onChange={(e) =>
                  setMsukInput({
                    ...msukInput,
                    harnessBoltSpec: e.target.value as MsukHarnessBoltSpec,
                  })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs"
              >
                <option value="7/16-unf">7/16" UNF Seat Belt Spec</option>
                <option value="m12-8.8">M12 Grade 8.8</option>
                <option value="fia-mfr">FIA Mfr Supplied Anchor</option>
                <option value="non-compliant">Smaller / Unmarked Bolt</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 pt-2 border-t border-slate-200">
            <label className="block sm:col-span-2">
              <span className="text-[10px] font-semibold text-slate-600">Fire Extinguisher</span>
              <select
                value={msukInput.extinguisherType}
                onChange={(e) =>
                  setMsukInput({
                    ...msukInput,
                    extinguisherType: e.target.value as MsukExtinguisherType,
                  })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs"
              >
                <option value="plumbed-fia-8865">Plumbed FIA 8865-2015 / 8876</option>
                <option value="plumbed-list16-52">Plumbed List 16 / List 52</option>
                <option value="handheld-2.4l-afff">Handheld ≥ 2.4 L AFFF</option>
                <option value="handheld-2.0kg-powder">Handheld ≥ 2.0 kg Powder/Gas</option>
                <option value="none">None Fitted</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">Ext Service (mo)</span>
              <input
                type="number"
                value={msukInput.extinguisherServiceMonthsAgo}
                onChange={(e) =>
                  setMsukInput({
                    ...msukInput,
                    extinguisherServiceMonthsAgo: Number(e.target.value) || 0,
                  })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">Rain Light</span>
              <select
                value={msukInput.rainLightType}
                onChange={(e) =>
                  setMsukInput({
                    ...msukInput,
                    rainLightType: e.target.value as MsukNcrAuditInput['rainLightType'],
                  })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs"
              >
                <option value="fia-8874-led">FIA 8874 LED</option>
                <option value="21w-filament">≥ 21W Bulb</option>
                <option value="none">None</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">Rain Area (cm²)</span>
              <input
                type="number"
                value={msukInput.rainLightAreaCm2}
                onChange={(e) =>
                  setMsukInput({ ...msukInput, rainLightAreaCm2: Number(e.target.value) || 0 })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">Rain CL Off (mm)</span>
              <input
                type="number"
                value={msukInput.rainLightCenterOffsetMm}
                onChange={(e) =>
                  setMsukInput({
                    ...msukInput,
                    rainLightCenterOffsetMm: Number(e.target.value) || 0,
                  })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">Front Tow ID (mm)</span>
              <input
                type="number"
                value={msukInput.frontTowEyeIdMm}
                onChange={(e) =>
                  setMsukInput({ ...msukInput, frontTowEyeIdMm: Number(e.target.value) || 0 })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-semibold text-slate-600">Rear Tow ID (mm)</span>
              <input
                type="number"
                value={msukInput.rearTowEyeIdMm}
                onChange={(e) =>
                  setMsukInput({ ...msukInput, rearTowEyeIdMm: Number(e.target.value) || 0 })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-mono"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-[11px] text-slate-700">
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <input
                type="checkbox"
                checked={msukInput.masterSwitchIsolatesAllExceptExtinguisher}
                onChange={(e) =>
                  setMsukInput({
                    ...msukInput,
                    masterSwitchIsolatesAllExceptExtinguisher: e.target.checked,
                  })
                }
                className="rounded border-slate-300"
              />
              Kill Switch Isolates All (Except Fire)
            </label>
            <label className="inline-flex items-center gap-1.5">
              <span>Triangle Base (cm):</span>
              <input
                type="number"
                value={msukInput.masterSwitchTriangleBaseCm}
                onChange={(e) =>
                  setMsukInput({
                    ...msukInput,
                    masterSwitchTriangleBaseCm: Number(e.target.value) || 0,
                  })
                }
                className="w-14 rounded border border-slate-300 bg-white px-1.5 py-0.5 text-xs font-mono"
              />
            </label>
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <input
                type="checkbox"
                checked={msukInput.rainLightEuLens}
                onChange={(e) => setMsukInput({ ...msukInput, rainLightEuLens: e.target.checked })}
                className="rounded border-slate-300"
              />
              EU Rain Lens
            </label>
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <input
                type="checkbox"
                checked={msukInput.rainLightDualSymmetric}
                onChange={(e) =>
                  setMsukInput({ ...msukInput, rainLightDualSymmetric: e.target.checked })
                }
                className="rounded border-slate-300"
              />
              Dual Symmetric Rain Lights
            </label>
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <input
                type="checkbox"
                checked={msukInput.towEyesContrastingMarked}
                onChange={(e) =>
                  setMsukInput({ ...msukInput, towEyesContrastingMarked: e.target.checked })
                }
                className="rounded border-slate-300"
              />
              Contrasting TOW Markings
            </label>
          </div>
        </div>

        {/* Grouped Chapter 7 Clause Table */}
        <div className="divide-y divide-slate-200">
          {(
            [
              'ROPS / Rollcage',
              'Seats & Harnesses',
              'Electrical & Rain Light',
              'Fire Suppression',
              'Towing & Fluid Systems',
            ] as MsukComplianceSection[]
          ).map((sec) => {
            const secClauses = msukReport.clauses.filter((c) => c.section === sec);
            return (
              <div key={sec}>
                <div className="px-3.5 py-1.5 bg-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                  {sec}
                </div>
                <div className="divide-y divide-slate-100">
                  {secClauses.map((cl) => (
                    <div
                      key={cl.id}
                      className="px-3.5 py-2.5 grid grid-cols-1 md:grid-cols-12 gap-2 items-start text-xs"
                    >
                      <div className="md:col-span-4 min-w-0">
                        <div className="font-mono text-[10.5px] font-semibold text-blue-700">
                          {cl.clauseRef}
                        </div>
                        <div className="font-semibold text-slate-900">{cl.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">Req: {cl.requirement}</div>
                      </div>
                      <div className="md:col-span-3 font-mono text-[11px] text-slate-800 bg-slate-50 border border-slate-200 rounded px-2 py-1">
                        {cl.measured}
                      </div>
                      <div className="md:col-span-4 text-[11px] text-slate-600">{cl.detail}</div>
                      <div className="md:col-span-1 flex md:justify-end">
                        <span
                          className={`text-[10.5px] font-mono font-bold px-2 py-0.5 rounded border ${
                            cl.status === 'pass'
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                              : cl.status === 'warn'
                                ? 'bg-amber-50 border-amber-300 text-amber-800'
                                : 'bg-rose-50 border-rose-300 text-rose-800'
                          }`}
                        >
                          {cl.status === 'warn' ? 'ADVISORY' : cl.status.toUpperCase()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
