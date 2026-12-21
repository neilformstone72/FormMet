import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Layers, RotateCcw } from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import {
  BRAKE_FINGER_PRESETS,
  BrakeFingerSolverInput,
  calculateBrakeFingerSolver,
  createDefaultBrakeFingerInput,
} from '../utils/brakeFingerSolverMath';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

interface BrakeFingerSolverPanelProps {
  unit: UnitSystem;
}

export const BrakeFingerSolverPanel: React.FC<BrakeFingerSolverPanelProps> = ({ unit }) => {
  const [input, setInput] = useState<BrakeFingerSolverInput>(createDefaultBrakeFingerInput);
  const [customText, setCustomText] = useState<string>(
    BRAKE_FINGER_PRESETS[0].fingersMm.join(', ')
  );

  const res = useMemo(() => calculateBrakeFingerSolver(input, unit), [input, unit]);

  const toDisp = (mm: number) =>
    unit === 'in' ? Number((mm / 25.4).toFixed(3)) : Number(mm.toFixed(1));
  const fromDisp = (v: number) => (unit === 'in' ? v * 25.4 : v);
  const fmtL = (mm: number, dec = 1) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;

  const applyPreset = (presetId: string) => {
    const p = BRAKE_FINGER_PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    setInput((prev) => ({
      ...prev,
      presetId: p.id,
      availableFingersMm: [...p.fingersMm],
      fingerClearanceHeightMm: p.defaultThroatHeightMm,
      fingerNoseAngleDeg: p.defaultNoseAngleDeg,
      fingerNoseReachMm: p.defaultNoseReachMm,
    }));
    setCustomText(
      p.fingersMm
        .map((w) => (unit === 'in' ? Number((w / 25.4).toFixed(3)) : w))
        .join(', ')
    );
  };

  const handleInventoryBlur = () => {
    const parsed = customText
      .split(/[\s,;+]+/)
      .map((s) => parseFloat(s))
      .filter((n) => Number.isFinite(n) && n > 0)
      .map((n) => (unit === 'in' ? Number((n * 25.4).toFixed(2)) : n));
    if (parsed.length > 0) {
      setInput((prev) => ({ ...prev, availableFingersMm: parsed }));
    }
  };

  const toneClass =
    res.status === 'clear'
      ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
      : res.status === 'tight'
        ? 'bg-amber-50 border-amber-300 text-amber-950'
        : 'bg-red-50 border-red-300 text-red-950';

  // SVG Layout scaling for finger stack inside box walls + side cross-section
  const stackSpanPx = 310;
  const boxScale = stackSpanPx / Math.max(input.boxInsideWidthMm, 40);
  const stackTotalPx = res.totalStackWidthMm * boxScale;
  const stackStartPx = 25 + ((input.boxInsideWidthMm - res.totalStackWidthMm) / 2) * boxScale;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Configurator */}
      <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-blue-600" />
              Box &amp; Pan Finger Setup
            </h2>
            <button
              type="button"
              onClick={() => {
                setInput(createDefaultBrakeFingerInput());
                setCustomText(BRAKE_FINGER_PRESETS[0].fingersMm.join(', '));
              }}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Brake Machine Finger Kit
            </label>
            <select
              value={input.presetId}
              onChange={(e) => applyPreset(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-900"
            >
              {BRAKE_FINGER_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Available Fingers ({unit}, comma-separated)
            </label>
            <textarea
              rows={2}
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              onBlur={handleInventoryBlur}
              className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
            />
            <button
              type="button"
              onClick={handleInventoryBlur}
              className="mt-1 px-2.5 py-1 text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded border border-slate-300 cursor-pointer"
            >
              Apply Finger Inventory
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Inside Box Width ({unit})
              </label>
              <input
                type="number"
                step={unit === 'in' ? '0.0625' : '1'}
                min={unit === 'in' ? 0.5 : 15}
                value={toDisp(input.boxInsideWidthMm)}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v) && v > 0)
                    setInput({ ...input, boxInsideWidthMm: fromDisp(v) });
                }}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Side Clearance / End ({unit})
              </label>
              <input
                type="number"
                step={unit === 'in' ? '0.01' : '0.5'}
                min={0}
                value={toDisp(input.sideClearanceEachMm)}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v) && v >= 0)
                    setInput({ ...input, sideClearanceEachMm: fromDisp(v) });
                }}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Box Wall Depth ({unit})
              </label>
              <input
                type="number"
                step={unit === 'in' ? '0.05' : '1'}
                min={unit === 'in' ? 0.1 : 3}
                value={toDisp(input.boxDepthMm)}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v) && v > 0)
                    setInput({ ...input, boxDepthMm: fromDisp(v) });
                }}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Inward Return Lip ({unit})
              </label>
              <input
                type="number"
                step={unit === 'in' ? '0.05' : '1'}
                min={0}
                value={toDisp(input.returnLipMm)}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v) && v >= 0)
                    setInput({ ...input, returnLipMm: fromDisp(v) });
                }}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
          </div>

          {/* Machine Throat Dimensions */}
          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Beam Throat Ht ({unit})
              </label>
              <input
                type="number"
                step={unit === 'in' ? '0.1' : '1'}
                min={unit === 'in' ? 0.5 : 20}
                value={toDisp(input.fingerClearanceHeightMm)}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v) && v > 0)
                    setInput({ ...input, fingerClearanceHeightMm: fromDisp(v) });
                }}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Finger Nose Reach ({unit})
              </label>
              <input
                type="number"
                step={unit === 'in' ? '0.05' : '1'}
                min={unit === 'in' ? 0.4 : 10}
                value={toDisp(input.fingerNoseReachMm)}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v) && v > 0)
                    setInput({ ...input, fingerNoseReachMm: fromDisp(v) });
                }}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
          </div>
        </div>
      </aside>

      {/* Right Results */}
      <div className="lg:col-span-8 xl:col-span-9 space-y-5">
        {/* Status Banner */}
        <div className={`border rounded-lg p-3.5 flex items-start gap-3 ${toneClass}`}>
          {res.status === 'clear' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          )}
          <div className="text-xs space-y-1">
            <div className="font-semibold">
              {res.status === 'clear'
                ? 'Finger Stack & Box Throat Clear All Walls and Return Lips'
                : res.status === 'tight'
                  ? 'Tight Clearance — Inspect Wall-to-Finger Side Gap'
                  : 'Tooling Collision Detected — Finger Nose or Beam Interference'}
            </div>
            {res.warnings.map((w, idx) => (
              <p key={idx}>{w}</p>
            ))}
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500">Mounted Finger Stack</div>
            <div className="text-2xl font-mono font-bold tabular-nums text-blue-700 mt-1">
              {fmtL(res.totalStackWidthMm)}
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
              Target {fmtL(res.targetWidthMm)} ({res.chosenFingersMm.length} fingers)
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500">Actual Side Clearance</div>
            <div className="text-2xl font-mono font-bold tabular-nums text-emerald-700 mt-1">
              {fmtL(res.actualSideClearanceMm, 2)} / side
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
              Left &amp; right of tray walls
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500">Max Safe Tray Depth</div>
            <div
              className={`text-2xl font-mono font-bold tabular-nums mt-1 ${
                res.depthCollision ? 'text-red-700' : 'text-slate-900'
              }`}
            >
              {fmtL(res.maxSafeBoxDepthMm)}
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
              Requested depth: {fmtL(input.boxDepthMm)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500">Return-Lip Throat Gap</div>
            <div
              className={`text-2xl font-mono font-bold tabular-nums mt-1 ${
                res.returnLipCollision ? 'text-red-700' : 'text-slate-900'
              }`}
            >
              {input.returnLipMm > 0 ? fmtL(res.returnLipGapBetweenLipsMm) : 'No Lip'}
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
              {input.returnLipMm > 0
                ? `Min apron flange ≥ ${fmtL(res.minFlangeCheckMm)}`
                : 'Open-top 4-sided pan'}
            </div>
          </div>
        </div>

        {/* Live Finger Combination & Clearance SVG */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-900">
            <span>Front Finger Arrangement &amp; Side Return-Lip Clearance Profile</span>
            <span className="font-mono text-[11px] text-blue-700">
              [{res.chosenFingersMm.join(' + ')}] = {fmtL(res.totalStackWidthMm)}
            </span>
          </div>
          <div className="p-3 bg-white">
            <svg viewBox="0 0 720 220" className="w-full h-auto block" role="img" aria-label="Box and pan brake finger stack and side clearance profile">
              <rect width="720" height="220" fill="#ffffff" />
              <line x1="380" y1="15" x2="380" y2="205" stroke="#e2e8f0" strokeDasharray="4 3" />

              {/* Left half: Front view of mounted fingers inside box */}
              <text x="190" y="24" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f172a">
                Front View: {res.chosenFingersMm.length} Mounted Fingers ({fmtL(res.totalStackWidthMm)})
              </text>
              {/* Box side walls */}
              <polyline
                points={`25,70 25,165 ${25 + stackSpanPx},165 ${25 + stackSpanPx},70`}
                fill="none"
                stroke="#334155"
                strokeWidth="3"
              />
              {/* Inward return lips */}
              {input.returnLipMm > 0 && (
                <>
                  <line
                    x1="25"
                    y1="70"
                    x2={25 + Math.min(40, input.returnLipMm * boxScale)}
                    y2="70"
                    stroke="#dc2626"
                    strokeWidth="3"
                  />
                  <line
                    x1={25 + stackSpanPx}
                    y1="70"
                    x2={25 + stackSpanPx - Math.min(40, input.returnLipMm * boxScale)}
                    y2="70"
                    stroke="#dc2626"
                    strokeWidth="3"
                  />
                </>
              )}
              {/* Individual finger blocks */}
              {(() => {
                let cx = stackStartPx;
                return res.chosenFingersMm.map((w, i) => {
                  const pw = w * boxScale;
                  const rx = cx;
                  cx += pw;
                  return (
                    <g key={`${w}-${i}`}>
                      <rect
                        x={rx + 0.8}
                        y={84}
                        width={Math.max(4, pw - 1.6)}
                        height={78}
                        fill={i % 2 === 0 ? '#dbeafe' : '#bfdbfe'}
                        stroke="#1d4ed8"
                        strokeWidth="1.2"
                      />
                      {pw > 18 && (
                        <text
                          x={rx + pw / 2}
                          y={127}
                          textAnchor="middle"
                          fontSize="9.5"
                          fontFamily="monospace"
                          fontWeight="700"
                          fill="#1e3a8a"
                        >
                          {unit === 'in' ? (w / 25.4).toFixed(2) : w}
                        </text>
                      )}
                    </g>
                  );
                });
              })()}
              <text x="190" y="192" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fill="#475569">
                Gap {fmtL(res.actualSideClearanceMm, 2)}/side inside {fmtL(input.boxInsideWidthMm)} walls ({stackTotalPx > 0 ? 'Centered' : ''})
              </text>

              {/* Right half: Side cross-section nose wedge vs box wall */}
              <text x="550" y="24" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f172a">
                Side View: Nose Wedge ({input.fingerNoseAngleDeg}°) vs Return Lip
              </text>
              {/* Bed & Apron */}
              <rect x="420" y="160" width="240" height="16" fill="#e2e8f0" stroke="#64748b" />
              {/* Wedge finger profile */}
              <polygon
                points="520,160 568,90 650,90 650,160"
                fill="#dbeafe"
                stroke="#1d4ed8"
                strokeWidth="1.5"
              />
              {/* Bent box wall with return lip */}
              <polyline
                points={`445,160 520,160 520,${160 - Math.min(82, input.boxDepthMm * 1.15)} ${520 + Math.min(48, input.returnLipMm * 1.15)},${160 - Math.min(82, input.boxDepthMm * 1.15)}`}
                fill="none"
                stroke={res.depthCollision || res.returnLipCollision ? '#dc2626' : '#059669'}
                strokeWidth="3"
              />
              <text x="550" y="194" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fill="#334155">
                Max Safe Depth: {fmtL(res.maxSafeBoxDepthMm)} · Lip: {fmtL(input.returnLipMm)}
              </text>
            </svg>
          </div>
        </div>

        {/* Fold Sequence Card */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
          <div className="text-xs font-semibold text-slate-900">
            Recommended Brake Fold Sequence &amp; Unused Bench Fingers
          </div>
          <ol className="space-y-1.5 text-xs text-slate-700">
            {res.bendOrderSteps.map((step, i) => (
              <li key={i} className="bg-slate-50 border border-slate-200 rounded px-3 py-1.5">
                {step}
              </li>
            ))}
          </ol>
          <div className="text-[11px] font-mono text-slate-500 pt-1">
            Left off machine: {res.unusedFingersMm.length > 0 ? `[${res.unusedFingersMm.join(', ')} mm]` : 'None (full bar used)'}
          </div>
        </div>

        <EquationsVerifierDrawer
          title="Verified Box & Pan Finger Solver Equations"
          subtitle="Minimum-finger combinatorial subset sum & wedge clearance geometry"
          equations={res.equations}
        />
      </div>
    </div>
  );
};
