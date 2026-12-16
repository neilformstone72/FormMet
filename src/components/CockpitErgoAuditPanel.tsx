import React from 'react';
import { AlertTriangle, CheckCircle2, Eye, EyeOff, RotateCcw, User } from 'lucide-react';
import {
  COCKPIT_DRIVER_PRESETS,
  CockpitDriverPreset,
  CockpitErgoInput,
  CockpitErgoReport,
  DriverSide,
} from '../utils/cockpitErgoMath';

interface CockpitErgoAuditPanelProps {
  ergoInput: CockpitErgoInput;
  onChange: (next: CockpitErgoInput) => void;
  report: CockpitErgoReport;
  showDriverErgo: boolean;
  onToggleDriverErgo: () => void;
  onResetDefaults: () => void;
}

export const CockpitErgoAuditPanel: React.FC<CockpitErgoAuditPanelProps> = ({
  ergoInput,
  onChange,
  report,
  showDriverErgo,
  onToggleDriverErgo,
  onResetDefaults,
}) => {
  const applyPreset = (presetId: CockpitDriverPreset) => {
    const preset = COCKPIT_DRIVER_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    if (presetId === 'custom') {
      onChange({ ...ergoInput, preset: 'custom' });
      return;
    }
    onChange({
      ...ergoInput,
      preset: presetId,
      driverHeightCm: preset.heightCm,
      helmetRadiusMm: preset.helmetRadiusMm,
    });
  };

  const updateNum = (field: keyof CockpitErgoInput, val: number, asCustom = false) => {
    if (!Number.isFinite(val)) return;
    onChange({
      ...ergoInput,
      ...(asCustom ? { preset: 'custom' as const } : {}),
      [field]: val,
    });
  };

  const statusTone =
    report.overallStatus === 'clear'
      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
      : report.overallStatus === 'tight'
        ? 'bg-amber-50 border-amber-200 text-amber-900'
        : 'bg-red-50 border-red-200 text-red-900';

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4 no-print">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-sky-700" />
            <h2 className="text-sm font-semibold text-slate-900">
              3D Cockpit Ergonomics &amp; Broomstick Clash Verification (SAE J1100 / FIA Art. 253)
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Exact 3D Euclidean surface clearance between driver helmet/shoulders/hips, steering rim, and structural cage tubes
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleDriverErgo}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border cursor-pointer transition-colors ${
              showDriverErgo
                ? 'bg-sky-600 hover:bg-sky-700 text-white border-sky-600'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-300'
            }`}
          >
            {showDriverErgo ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            {showDriverErgo ? '3D Mannequin Visible' : 'Show in 3D Viewport'}
          </button>

          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
            title="Reset seating and driver geometry to template defaults"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Summary Banner & Presets Row */}
      <div className={`px-3 py-2.5 rounded-md border flex flex-wrap items-center justify-between gap-3 text-xs ${statusTone}`}>
        <div className="flex items-center gap-2">
          {report.overallStatus === 'clear' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>
            <strong className="uppercase font-mono mr-1.5">
              {report.overallStatus === 'clear'
                ? 'ALL CLEAR'
                : report.overallStatus === 'tight'
                  ? 'TIGHT / PADDING REQ'
                  : 'CLASH / FAIL'}
            </strong>
            <span>
              {report.passCount}/{report.checks.length} checks passed · Min structural gap{' '}
              <strong className="font-mono tabular-nums">{report.minClearanceMm.toFixed(1)} mm</strong>
              {report.closestClashMember ? ` (nearest: ${report.closestClashMember})` : ''}
            </span>
          </span>
        </div>

        {/* Driver Stature Preset & LHD/RHD Switch */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center bg-white/80 p-0.5 rounded border border-slate-300">
            {(['rhd', 'lhd'] as DriverSide[]).map((side) => (
              <button
                key={side}
                type="button"
                onClick={() => onChange({ ...ergoInput, driverSide: side })}
                className={`px-2 py-0.5 text-[11px] font-mono font-semibold uppercase rounded cursor-pointer ${
                  ergoInput.driverSide === side
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {side}
              </button>
            ))}
          </div>

          <div className="inline-flex flex-wrap items-center bg-white/80 p-0.5 rounded border border-slate-300 gap-0.5">
            {COCKPIT_DRIVER_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className={`px-2 py-0.5 text-[11px] font-medium rounded cursor-pointer ${
                  ergoInput.preset === p.id
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {p.id === '5th-female'
                  ? '5th %ile F'
                  : p.id === '50th-male'
                    ? '50th %ile M'
                    : p.id === '95th-male'
                      ? '95th %ile M'
                      : 'Custom'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4 Key KPI Readout Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-md">
          <div className="text-[11px] text-slate-500">Broomstick Margin (≥ 50 mm)</div>
          <div
            className={`font-mono font-bold text-sm tabular-nums mt-0.5 ${
              report.broomstickMarginMm === null
                ? 'text-slate-700'
                : report.broomstickMarginMm >= 50
                  ? 'text-emerald-700'
                  : report.broomstickMarginMm >= 25
                    ? 'text-amber-700'
                    : 'text-red-700'
            }`}
          >
            {report.broomstickMarginMm !== null
              ? `${report.broomstickMarginMm >= 0 ? '+' : ''}${report.broomstickMarginMm.toFixed(1)} mm`
              : 'Single Hoop'}
          </div>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-md">
          <div className="text-[11px] text-slate-500">Helmet-to-Tube Surface Gap</div>
          <div
            className={`font-mono font-bold text-sm tabular-nums mt-0.5 ${
              report.helmetTubeGapMm >= 50
                ? 'text-emerald-700'
                : report.helmetTubeGapMm >= 20
                  ? 'text-amber-700'
                  : 'text-red-700'
            }`}
          >
            {report.helmetTubeGapMm.toFixed(1)} mm
          </div>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-md">
          <div className="text-[11px] text-slate-500">9-and-3 Elbow Angle (95°–130°)</div>
          <div
            className={`font-mono font-bold text-sm tabular-nums mt-0.5 ${
              report.elbowAngleDeg >= 95 && report.elbowAngleDeg <= 130
                ? 'text-emerald-700'
                : report.elbowAngleDeg >= 80 && report.elbowAngleDeg <= 150
                  ? 'text-amber-700'
                  : 'text-red-700'
            }`}
          >
            {report.elbowAngleDeg.toFixed(1)}°
          </div>
        </div>

        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-md">
          <div className="text-[11px] text-slate-500">Shoulder Gap / Door Aperture</div>
          <div
            className={`font-mono font-bold text-sm tabular-nums mt-0.5 ${
              report.shoulderTubeGapMm >= 30 ? 'text-emerald-700' : report.shoulderTubeGapMm >= 0 ? 'text-amber-700' : 'text-red-700'
            }`}
          >
            {report.shoulderTubeGapMm.toFixed(1)} mm
            {report.doorEgressHeightMm !== null ? ` · ${report.doorEgressHeightMm.toFixed(0)} mm` : ''}
          </div>
        </div>
      </div>

      {/* Parametric Seating & Anthropometry Inputs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
        <label className="space-y-1">
          <span className="text-[11px] font-medium text-slate-600 block">Stature (cm)</span>
          <input
            type="number"
            min={140}
            max={210}
            step={0.5}
            value={ergoInput.driverHeightCm}
            onChange={(e) => updateNum('driverHeightCm', Number(e.target.value), true)}
            className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
          />
        </label>

        <label className="space-y-1">
          <span className="text-[11px] font-medium text-slate-600 block">Helmet Radius (mm)</span>
          <input
            type="number"
            min={120}
            max={165}
            step={1}
            value={ergoInput.helmetRadiusMm}
            onChange={(e) => updateNum('helmetRadiusMm', Number(e.target.value), true)}
            className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
          />
        </label>

        <label className="space-y-1">
          <span className="text-[11px] font-medium text-slate-600 block">H-Point Fwd X (mm)</span>
          <input
            type="number"
            min={0}
            max={650}
            step={5}
            value={ergoInput.seatHPointForwardMm}
            onChange={(e) => updateNum('seatHPointForwardMm', Number(e.target.value))}
            className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
          />
        </label>

        <label className="space-y-1">
          <span className="text-[11px] font-medium text-slate-600 block">H-Point Height Z (mm)</span>
          <input
            type="number"
            min={40}
            max={420}
            step={5}
            value={ergoInput.seatHPointHeightMm}
            onChange={(e) => updateNum('seatHPointHeightMm', Number(e.target.value))}
            className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
          />
        </label>

        <label className="space-y-1">
          <span className="text-[11px] font-medium text-slate-600 block">Seat Offset |Y| (mm)</span>
          <input
            type="number"
            min={140}
            max={520}
            step={5}
            value={ergoInput.seatOffsetFromClMm}
            onChange={(e) => updateNum('seatOffsetFromClMm', Number(e.target.value))}
            className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
          />
        </label>

        <label className="space-y-1">
          <span className="text-[11px] font-medium text-slate-600 block">Backrest Recline (°)</span>
          <input
            type="number"
            min={5}
            max={45}
            step={1}
            value={ergoInput.seatReclineDeg}
            onChange={(e) => updateNum('seatReclineDeg', Number(e.target.value))}
            className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
          />
        </label>

        <label className="space-y-1">
          <span className="text-[11px] font-medium text-slate-600 block">Wheel Reach ΔX (mm)</span>
          <input
            type="number"
            min={180}
            max={580}
            step={5}
            value={ergoInput.wheelForwardOfHPointMm}
            onChange={(e) => updateNum('wheelForwardOfHPointMm', Number(e.target.value))}
            className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
          />
        </label>

        <label className="space-y-1">
          <span className="text-[11px] font-medium text-slate-600 block">Wheel Height Z (mm)</span>
          <input
            type="number"
            min={350}
            max={880}
            step={5}
            value={ergoInput.wheelHeightMm}
            onChange={(e) => updateNum('wheelHeightMm', Number(e.target.value))}
            className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
          />
        </label>

        <label className="space-y-1">
          <span className="text-[11px] font-medium text-slate-600 block">Wheel Dia (mm)</span>
          <input
            type="number"
            min={250}
            max={380}
            step={5}
            value={ergoInput.wheelDiaMm}
            onChange={(e) => updateNum('wheelDiaMm', Number(e.target.value))}
            className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
          />
        </label>

        <label className="space-y-1">
          <span className="text-[11px] font-medium text-slate-600 block">Pedal Reach ΔX (mm)</span>
          <input
            type="number"
            min={620}
            max={1200}
            step={10}
            value={ergoInput.pedalPlaneForwardOfHPointMm}
            onChange={(e) => updateNum('pedalPlaneForwardOfHPointMm', Number(e.target.value))}
            className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
          />
        </label>
      </div>

      {/* 7-Check Detailed Ergonomic Audit Table */}
      <div className="border border-slate-200 rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2 font-semibold">Check</th>
                <th className="px-3 py-2 font-semibold">Measured</th>
                <th className="px-3 py-2 font-semibold">Target</th>
                <th className="px-3 py-2 font-semibold">Engineering Assessment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {report.checks.map((chk) => (
                <tr key={chk.id} className={chk.status === 'fail' ? 'bg-red-50/40' : ''}>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          chk.status === 'pass'
                            ? 'bg-emerald-600'
                            : chk.status === 'warn'
                              ? 'bg-amber-500'
                              : 'bg-red-600'
                        }`}
                      />
                      <span>{chk.title}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 pl-3.5">{chk.category}</div>
                  </td>
                  <td className="px-3 py-2 font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                    {chk.measured}
                  </td>
                  <td className="px-3 py-2 text-[11px] text-slate-600 whitespace-nowrap">
                    {chk.requirement}
                  </td>
                  <td className="px-3 py-2 text-slate-700">{chk.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
