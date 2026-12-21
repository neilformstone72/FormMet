import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Flame, RotateCcw } from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import {
  calculateWeldStrength,
  createDefaultWeldStrengthInput,
  WELD_STRENGTH_CONSUMABLES,
  WeldStrengthFillerId,
  WeldStrengthInput,
  WeldStrengthJointConfig,
} from '../utils/weldStrengthMath';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

interface WeldStrengthPanelProps {
  unit: UnitSystem;
}

export const WeldStrengthPanel: React.FC<WeldStrengthPanelProps> = ({ unit }) => {
  const [input, setInput] = useState<WeldStrengthInput>(createDefaultWeldStrengthInput);

  const res = useMemo(() => calculateWeldStrength(input, unit), [input, unit]);

  const toDisp = (mm: number) =>
    unit === 'in' ? Number((mm / 25.4).toFixed(3)) : Number(mm.toFixed(1));
  const fromDisp = (v: number) => (unit === 'in' ? v * 25.4 : v);
  const fmtL = (mm: number, dec = 1) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;

  const statusTone =
    res.status === 'safe'
      ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
      : res.status === 'marginal'
        ? 'bg-amber-50 border-amber-300 text-amber-950'
        : 'bg-red-50 border-red-300 text-red-950';

  const shimScaleAngle = Math.min(20, res.recommendedPreSetDeg * 3.5); // exaggerated visual angle for clear workshop intuition

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Inputs */}
      <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-blue-600" />
              Weld Throat &amp; Pre-Set Setup
            </h2>
            <button
              type="button"
              onClick={() => setInput(createDefaultWeldStrengthInput())}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Weld Group / Joint Geometry
            </label>
            <select
              value={input.jointConfig}
              onChange={(e) =>
                setInput({
                  ...input,
                  jointConfig: e.target.value as WeldStrengthJointConfig,
                })
              }
              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-900"
            >
              <option value="clevis-bending-shear">Clevis / Suspension Tab (Twin Vert. + Moment)</option>
              <option value="double-fillet-shear">Double Lap / Tee Direct Shear</option>
              <option value="single-fillet-shear">Single-Sided Fillet (Shear + Angular Pull)</option>
              <option value="box-perimeter">Rectangular / SHS Perimeter Fillet</option>
              <option value="tube-perimeter">Round Tube / Bung Circumferential Fillet</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Filler Wire / Rod Consumable
            </label>
            <select
              value={input.fillerId}
              onChange={(e) =>
                setInput({
                  ...input,
                  fillerId: e.target.value as WeldStrengthFillerId,
                })
              }
              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-900"
            >
              {WELD_STRENGTH_CONSUMABLES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Fillet Leg Size s ({unit})
              </label>
              <input
                type="number"
                step={unit === 'in' ? '0.02' : '0.5'}
                min={unit === 'in' ? 0.04 : 1}
                value={toDisp(input.legSizeMm)}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v) && v > 0)
                    setInput({ ...input, legSizeMm: fromDisp(v) });
                }}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Base Plate Thick T ({unit})
              </label>
              <input
                type="number"
                step={unit === 'in' ? '0.02' : '0.5'}
                min={unit === 'in' ? 0.04 : 1}
                value={toDisp(input.plateThicknessMm)}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v) && v > 0)
                    setInput({ ...input, plateThicknessMm: fromDisp(v) });
                }}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                {input.jointConfig === 'tube-perimeter'
                  ? `Tube OD (${unit})`
                  : `Weld Length / H (${unit})`}
              </label>
              <input
                type="number"
                step={unit === 'in' ? '0.1' : '1'}
                min={unit === 'in' ? 0.2 : 5}
                value={toDisp(
                  input.jointConfig === 'tube-perimeter'
                    ? input.sectionWidthMm
                    : input.weldLengthMm
                )}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v) && v > 0) {
                    setInput(
                      input.jointConfig === 'tube-perimeter'
                        ? { ...input, sectionWidthMm: fromDisp(v) }
                        : { ...input, weldLengthMm: fromDisp(v) }
                    );
                  }
                }}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>

            {input.jointConfig === 'box-perimeter' && (
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Box Width B ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? '0.1' : '1'}
                  min={unit === 'in' ? 0.2 : 8}
                  value={toDisp(input.sectionWidthMm)}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v) && v > 0)
                      setInput({ ...input, sectionWidthMm: fromDisp(v) });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Design Load F (kN)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={input.appliedLoadKn}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v) && v >= 0) setInput({ ...input, appliedLoadKn: v });
                }}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>

            {(input.jointConfig === 'clevis-bending-shear' ||
              input.jointConfig === 'box-perimeter' ||
              input.jointConfig === 'tube-perimeter') && (
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Load Offset Arm e ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? '0.1' : '1'}
                  min={0}
                  value={toDisp(input.momentArmMm)}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v) && v >= 0)
                      setInput({ ...input, momentArmMm: fromDisp(v) });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
            )}
          </div>

          {(input.jointConfig === 'single-fillet-shear' ||
            input.jointConfig === 'double-fillet-shear' ||
            input.jointConfig === 'clevis-bending-shear') && (
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={input.deductEndCraters}
                onChange={(e) => setInput({ ...input, deductEndCraters: e.target.checked })}
                className="rounded border-slate-300 text-blue-600"
              />
              Deduct 2a start/stop craters (un-wrapped ends)
            </label>
          )}

          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Pre-Set Shim Span ({unit})
              </label>
              <input
                type="number"
                step={unit === 'in' ? '0.25' : '5'}
                min={unit === 'in' ? 0.5 : 15}
                value={toDisp(input.distortionSpanMm)}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v) && v > 0)
                    setInput({ ...input, distortionSpanMm: fromDisp(v) });
                }}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Weld Passes
              </label>
              <select
                value={input.weldPassCount}
                onChange={(e) =>
                  setInput({ ...input, weldPassCount: Number(e.target.value) as 1 | 2 | 3 })
                }
                className="w-full px-2 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md"
              >
                <option value={1}>1 Pass</option>
                <option value={2}>2 Passes (Root + Cap)</option>
                <option value={3}>3 Passes (Multi-run)</option>
              </select>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Outputs */}
      <div className="lg:col-span-8 xl:col-span-9 space-y-5">
        <div className={`border rounded-lg p-3.5 flex items-start gap-3 ${statusTone}`}>
          {res.status === 'safe' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          )}
          <div className="text-xs space-y-1">
            <div className="font-semibold">
              {res.status === 'safe'
                ? 'Fillet Weld Meets EN 1993-1-8 & AWS AISC Design Resistance'
                : res.status === 'marginal'
                  ? 'Weld Capacity Margin Tight (< 1.30 SF)'
                  : 'Weld Throat Overloaded — Fails Structural Capacity Check'}
            </div>
            {res.warnings.map((w, i) => (
              <p key={i}>{w}</p>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500">EN 1993-1-8 Design Cap</div>
            <div className="text-2xl font-mono font-bold tabular-nums text-blue-700 mt-1">
              {res.maxSafeForceEc3Kn.toFixed(1)} kN
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
              SF {res.safetyFactorEc3.toFixed(2)}× (f_eq {res.ec3EquivalentStressMpa} / {res.ec3DesignLimitMpa} MPa)
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500">AWS ASD Nominal Cap</div>
            <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
              {res.maxSafeForceAwsAsdKn.toFixed(1)} kN
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
              0.30×F_EXX = {res.awsNominalAllowableMpa} MPa (SF {res.safetyFactorAwsAsd.toFixed(2)}×)
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500">Throat a &amp; Area A_w</div>
            <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
              {fmtL(res.throatMm, 2)}
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
              A_w = {res.totalThroatAreaMm2} mm² · L_eff {fmtL(res.effectiveLengthMm)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500">Pre-Set Clamp Shim</div>
            <div className="text-2xl font-mono font-bold tabular-nums text-emerald-700 mt-1">
              {fmtL(res.preSetShimHeightMm, 2)}
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
              Counter-tilt {res.recommendedPreSetDeg.toFixed(2)}° @ {fmtL(input.distortionSpanMm, 0)} span
            </div>
          </div>
        </div>

        {/* Interactive Dual Blueprint SVG: Throat + Bending Stress vs Distortion Pre-Set */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-900">
            Weld Throat Load Path &amp; Angular Shrinkage Pre-Set Geometry
          </div>
          <div className="p-3 bg-white">
            <svg viewBox="0 0 720 215" className="w-full h-auto block" role="img" aria-label="Fillet weld throat shear and distortion pre-set diagram">
              <rect width="720" height="215" fill="#ffffff" />
              <line x1="360" y1="15" x2="360" y2="200" stroke="#e2e8f0" strokeDasharray="4 3" />

              {/* Left: Throat cross-section */}
              <text x="180" y="24" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f172a">
                Fillet Throat Plane (a = 0.707 × {fmtL(input.legSizeMm, 1)} = {fmtL(res.throatMm, 2)})
              </text>
              <rect x="65" y="135" width="210" height="32" fill="#e2e8f0" stroke="#475569" strokeWidth="1.4" />
              <rect x="130" y="50" width="32" height="85" fill="#cbd5e1" stroke="#475569" strokeWidth="1.4" />
              <polygon points="162,135 204,135 162,93" fill="#f59e0b" fillOpacity="0.65" stroke="#b45309" strokeWidth="1.5" />
              <line x1="162" y1="135" x2="183" y2="114" stroke="#dc2626" strokeWidth="2.4" />
              <text x="206" y="108" fontSize="10" fontFamily="monospace" fontWeight="700" fill="#dc2626">
                Throat a = {fmtL(res.throatMm, 2)}
              </text>
              <text x="180" y="190" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fill="#334155">
                τ_∥={res.directShearStressMpa} MPa · σ_bend={res.bendingStressMpa} MPa
              </text>

              {/* Right: Distortion Pre-set Shim */}
              <text x="540" y="24" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f172a">
                Pre-Set Shim Before Welding ({res.recommendedPreSetDeg.toFixed(2)}° Counter-Angle)
              </text>
              {/* Reference flat bench */}
              <line x1="395" y1="165" x2="685" y2="165" stroke="#94a3b8" strokeWidth="1.4" strokeDasharray="4 3" />
              {/* Vertical web */}
              <rect x="425" y="58" width="20" height="107" fill="#cbd5e1" stroke="#475569" strokeWidth="1.3" />
              {/* Counter-tilted flange */}
              <g transform={`translate(445, 165) rotate(${-shimScaleAngle})`}>
                <rect x="0" y="-14" width="205" height="14" fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.4" />
              </g>
              {/* Pre-set weld bead */}
              <polygon points="445,151 459,151 445,137" fill="#f59e0b" stroke="#b45309" strokeWidth="1.2" />
              {/* Shim under tip */}
              <rect x="615" y="150" width="24" height="15" fill="#10b981" stroke="#047857" strokeWidth="1.2" />
              <text x="627" y="143" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#047857">
                Shim {fmtL(res.preSetShimHeightMm, 2)}
              </text>
              <text x="540" y="190" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fill="#334155">
                Shrinkage pulls flange DOWN flat to 90.0° upon cooling
              </text>
            </svg>
          </div>
        </div>

        <EquationsVerifierDrawer
          title="Verified Weld Throat & Distortion Equations"
          subtitle="EN 1993-1-8 directional resistance, AWS AISC 0.30×F_EXX & pre-set trigonometry"
          equations={res.equations}
        />
      </div>
    </div>
  );
};
