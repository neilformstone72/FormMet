import React, { useMemo, useState } from 'react';
import { AlertTriangle, Flame, RotateCcw, Thermometer } from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import {
  calculateFlameStraightening,
  createDefaultFlameStraighteningInput,
  evaluateHeatTreatTemper,
  FlameBendGeometry,
  FlameStraighteningInput,
  HEAT_TREAT_ALLOYS,
  HeatTreatAlloyId,
  OXIDE_TEMPER_COLOURS,
} from '../utils/heatTreatFlameMath';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

interface HeatTreatFlamePanelProps {
  unit: UnitSystem;
}

export const HeatTreatFlamePanel: React.FC<HeatTreatFlamePanelProps> = ({ unit }) => {
  const [alloyId, setAlloyId] = useState<HeatTreatAlloyId>('o1-tool');
  const [temperTempC, setTemperTempC] = useState<number>(225);
  const [flameInput, setFlameInput] = useState<FlameStraighteningInput>(
    createDefaultFlameStraighteningInput
  );

  const temperRes = useMemo(
    () => evaluateHeatTreatTemper(alloyId, temperTempC),
    [alloyId, temperTempC]
  );

  const flameRes = useMemo(
    () => calculateFlameStraightening(flameInput, unit),
    [flameInput, unit]
  );

  const toDisp = (mm: number) =>
    unit === 'in' ? Number((mm / 25.4).toFixed(3)) : Number(mm.toFixed(1));
  const fromDisp = (v: number) => (unit === 'in' ? v * 25.4 : v);
  const fmtL = (mm: number, dec = 1) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;

  const minCurveT = temperRes.alloy.temperCurve[0][0];
  const maxCurveT =
    temperRes.alloy.temperCurve[temperRes.alloy.temperCurve.length - 1][0];

  const handleAlloySelect = (nextId: HeatTreatAlloyId) => {
    setAlloyId(nextId);
    const nextSpec = HEAT_TREAT_ALLOYS.find((a) => a.id === nextId);
    if (nextSpec) {
      const mid =
        nextSpec.temperCurve[Math.floor(nextSpec.temperCurve.length / 2)][0];
      setTemperTempC(mid);
    }
  };

  return (
    <div className="space-y-6">
      {/* SECTION A: ALLOY HEAT-TREATMENT, QUENCH & OXIDE TEMPER CURVE */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Thermometer className="w-4 h-4 text-blue-600" />
              Workshop Heat-Treatment, Quench Medium &amp; Oxide Temper Guide
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              O1, Silver Steel (BS 1407), 4140/EN19, 1095, D2, Mild Steel Case-Hardening &amp; 6061/5052 Aluminium Soot-Burn Annealing
            </p>
          </div>
        </div>

        {/* Alloy Selector Buttons */}
        <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-2">
          {HEAT_TREAT_ALLOYS.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => handleAlloySelect(a.id)}
              className={`px-3 py-2 text-left rounded-md border text-xs cursor-pointer transition-colors ${
                alloyId === a.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <div className="font-semibold truncate">{a.name.split(' (')[0]}</div>
              <div
                className={`text-[10px] truncate mt-0.5 ${
                  alloyId === a.id ? 'text-slate-300' : 'text-slate-500'
                }`}
              >
                {a.asQuenchedHrc}
              </div>
            </button>
          ))}
        </div>

        {/* Selected Alloy Specs Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1">
            <div className="text-[11px] font-medium text-slate-500">
              Austenitize / Process Temp
            </div>
            <div className="text-base font-mono font-bold text-slate-900">
              {temperRes.alloy.austenitizeTempRangeC}
            </div>
            <div className="text-xs text-slate-600">{temperRes.alloy.flameColourCue}</div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1">
            <div className="text-[11px] font-medium text-slate-500">
              Quench Medium &amp; Agitation
            </div>
            <div className="text-xs font-semibold text-slate-900">
              {temperRes.alloy.quenchMedium}
            </div>
            <div className="text-[11px] text-slate-600">{temperRes.alloy.soakRule}</div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1">
            <div className="text-[11px] font-medium text-slate-500">
              Target Temper / Output Hardness
            </div>
            <div className="text-xl font-mono font-bold tabular-nums text-blue-700">
              {temperRes.targetTempC} °C →{' '}
              {temperRes.alloy.category === 'aluminium'
                ? `${temperRes.estimatedHrc} HB (Soft O)`
                : `${temperRes.estimatedHrc} HRC`}
            </div>
            <div className="text-[11px] text-slate-600">
              {temperRes.nearestOxideColour
                ? `Oxide colour: ${temperRes.nearestOxideColour.colourName} (${temperRes.nearestOxideColour.typicalUse})`
                : `Solidus danger margin: ${temperRes.safetyMarginToSolidusC} °C below melt`}
            </div>
          </div>
        </div>

        {/* Temper Slider + Oxide Colour Bar */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold text-slate-800">
              Interactive Temper / Anneal Temperature ({minCurveT}–{maxCurveT} °C):{' '}
              <span className="font-mono text-blue-700">{temperRes.targetTempC} °C</span>
            </label>
            <span className="text-[11px] text-slate-500">{temperRes.alloy.temperNote}</span>
          </div>
          <input
            type="range"
            min={minCurveT}
            max={maxCurveT}
            step={5}
            value={temperRes.targetTempC}
            onChange={(e) => setTemperTempC(Number(e.target.value))}
            className="w-full accent-blue-600"
          />

          {temperRes.alloy.category !== 'aluminium' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-2 pt-1">
              {OXIDE_TEMPER_COLOURS.map((stop) => (
                <button
                  key={stop.tempC}
                  type="button"
                  onClick={() => setTemperTempC(stop.tempC)}
                  className="text-left border border-slate-200 rounded-md p-2 hover:border-slate-400 cursor-pointer bg-white"
                >
                  <div
                    className="h-3 w-full rounded-sm border border-slate-300 mb-1.5"
                    style={{ backgroundColor: stop.hex }}
                  />
                  <div className="text-[11px] font-mono font-bold text-slate-900">
                    {stop.tempC} °C · {stop.colourName}
                  </div>
                  <div className="text-[10px] text-slate-500 leading-tight mt-0.5">
                    {stop.typicalUse}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Safety Warnings */}
        <div className="bg-amber-50 border border-amber-300 rounded-lg p-3.5 text-xs text-amber-950 space-y-1">
          <div className="font-semibold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            Critical Heat-Treatment Pitfalls ({temperRes.alloy.standards})
          </div>
          <ul className="list-disc pl-4 space-y-0.5">
            {temperRes.alloy.shopWarnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* SECTION B: FLAME-STRAIGHTENING V-WEDGE CALCULATOR */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-600" />
              Oxy-Fuel Flame-Straightening Heat Wedge Calculator
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Exact triangle V-wedge base width, multi-wedge splitting &amp; apex-to-base heating order to pull bowed beams, RHS rails &amp; brackets straight
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFlameInput(createDefaultFlameStraighteningInput())}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 space-y-3 bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Bend Geometry
              </label>
              <select
                value={flameInput.geometry}
                onChange={(e) =>
                  setFlameInput({
                    ...flameInput,
                    geometry: e.target.value as FlameBendGeometry,
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
              >
                <option value="three-point-bow">3-Point Center Bow (Supported Span L)</option>
                <option value="cantilever-arm">Cantilever Arm Sweep (Wedge to Tip L)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  {flameInput.geometry === 'three-point-bow'
                    ? `Full Span L (${unit})`
                    : `Arm Length L (${unit})`}
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? '0.5' : '10'}
                  min={unit === 'in' ? 2 : 50}
                  value={toDisp(flameInput.spanOrArmMm)}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v) && v > 0)
                      setFlameInput({ ...flameInput, spanOrArmMm: fromDisp(v) });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Measured Bow δ ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? '0.02' : '0.5'}
                  min={unit === 'in' ? 0.01 : 0.2}
                  value={toDisp(flameInput.bowOffsetMm)}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v) && v > 0)
                      setFlameInput({ ...flameInput, bowOffsetMm: fromDisp(v) });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Section Depth H ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? '0.1' : '2'}
                  min={unit === 'in' ? 0.5 : 12}
                  value={toDisp(flameInput.sectionDepthMm)}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v) && v > 0)
                      setFlameInput({ ...flameInput, sectionDepthMm: fromDisp(v) });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Wedge Depth (%)
                </label>
                <input
                  type="number"
                  min={40}
                  max={85}
                  step={5}
                  value={flameInput.wedgeDepthRatioPct}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    if (!Number.isNaN(v) && v >= 40)
                      setFlameInput({ ...flameInput, wedgeDepthRatioPct: v });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Peak Heat Target (Dull Red)
                </label>
                <select
                  value={flameInput.peakHeatTempC}
                  onChange={(e) =>
                    setFlameInput({
                      ...flameInput,
                      peakHeatTempC: Number(e.target.value) as 550 | 625 | 650,
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  <option value={550}>550 °C (Bare faint red — Q&amp;T steels / 4140 safe)</option>
                  <option value={625}>625 °C (Dull Cherry Red — Standard Carbon Steel)</option>
                  <option value={650}>650 °C (Max Structural Mild Steel Limit)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500">Wedges Required</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-blue-700 mt-1">
                  {flameRes.recommendedWedgeCount} ×
                </div>
                <div className="text-[11px] font-mono text-slate-500">
                  Space {fmtL(flameRes.wedgeSpacingMm, 0)} c/c
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500">Single Wedge Base W</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
                  {fmtL(flameRes.singleWedgeBaseWidthMm, 1)}
                </div>
                <div className="text-[11px] font-mono text-slate-500">
                  Apex {flameRes.wedgeApexAngleDeg}° included
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500">Wedge Depth / Cold Spine</div>
                <div className="text-lg font-mono font-bold tabular-nums text-slate-900 mt-1.5">
                  {fmtL(flameRes.wedgeDepthMm)} / {fmtL(flameRes.coldHingeSpineMm)}
                </div>
                <div className="text-[11px] font-mono text-slate-500">
                  Convex edge base
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500">Correction Angle θ</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-emerald-700 mt-1">
                  {flameRes.kinkAngleDeg.toFixed(2)}°
                </div>
                <div className="text-[11px] font-mono text-slate-500">
                  Upset ΔU = {fmtL(flameRes.requiredBaseUpsetMm, 2)}
                </div>
              </div>
            </div>

            {/* Live Wedge Drawing */}
            <svg viewBox="0 0 660 155" className="w-full h-auto block border border-slate-200 rounded-lg" role="img" aria-label="Flame straightening heat wedge chalk layout">
              <rect width="660" height="155" fill="#ffffff" />
              <rect x="40" y="38" width="580" height="72" fill="#e2e8f0" stroke="#475569" strokeWidth="1.5" />
              {/* Cold hinge region along bottom */}
              <rect x="40" y="92" width="580" height="18" fill="#cbd5e1" stroke="#64748b" strokeDasharray="3 2" />
              {/* Chalked V-wedges from convex top edge pointing down */}
              {Array.from({ length: Math.min(5, flameRes.recommendedWedgeCount) }, (_, i) => {
                const n = Math.min(5, flameRes.recommendedWedgeCount);
                const centerX = 330 + (i - (n - 1) / 2) * 78;
                const halfW = Math.max(12, Math.min(26, flameRes.singleWedgeBaseWidthMm * 0.8));
                return (
                  <g key={i}>
                    <polygon
                      points={`${centerX - halfW},38 ${centerX + halfW},38 ${centerX},92`}
                      fill="#f97316"
                      fillOpacity="0.6"
                      stroke="#c2410c"
                      strokeWidth="1.8"
                    />
                    <circle cx={centerX} cy="88" r="3" fill="#dc2626" />
                  </g>
                );
              })}
              <text x="330" y="24" textAnchor="middle" fontSize="10.5" fontFamily="monospace" fontWeight="700" fill="#c2410c">
                CONVEX (LONG) EDGE — HEAT START AT SHARP APEX → SWEEP UP TO BASE ({fmtL(flameRes.singleWedgeBaseWidthMm, 1)})
              </text>
              <text x="330" y="135" textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#334155">
                COLD HINGE SPINE ({fmtL(flameRes.coldHingeSpineMm)}) — DO NOT HEAT (PIVOT FULCRUM PULLS STRAIGHT ON COOLING)
              </text>
            </svg>

            <ol className="space-y-1.5 text-xs text-slate-700">
              {flameRes.procedureSteps.map((s, i) => (
                <li key={i} className="bg-slate-50 border border-slate-200 rounded px-3 py-1.5">
                  {s}
                </li>
              ))}
            </ol>

            {flameRes.warnings.length > 0 && (
              <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 text-xs text-amber-950 space-y-0.5">
                {flameRes.warnings.map((w, i) => (
                  <div key={i}>{w}</div>
                ))}
              </div>
            )}
          </div>
        </div>

        <EquationsVerifierDrawer
          title="Verified Flame-Straightening Heat Wedge Equations"
          subtitle="Beam angular kink geometry & restrained thermal plastic upset"
          equations={flameRes.equations}
        />
      </section>
    </div>
  );
};
