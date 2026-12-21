import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CircleDot,
  Flame,
  Gauge,
  Layers,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import { COACH_MATERIALS, CoachMaterialId } from '../utils/coachbuildingMath';
import {
  PunchFaceGrindType,
  PunchingDieInput,
  PunchingDieResult,
  PunchOperationType,
  PunchShapeType,
  SHOP_PRESS_PRESETS,
  ShopPressPresetId,
} from '../utils/punchingDieMath';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

interface PunchingDiePanelProps {
  unit: UnitSystem;
  input: PunchingDieInput;
  result: PunchingDieResult;
  onChange: (next: PunchingDieInput) => void;
}

const MM_PER_IN = 25.4;

function toDisplayLen(mm: number, unit: UnitSystem, decMm = 1): number {
  if (unit === 'in') {
    return Number((mm / MM_PER_IN).toFixed(decMm + 2));
  }
  return Number(mm.toFixed(decMm));
}

function fromDisplayLen(val: number, unit: UnitSystem): number {
  if (!Number.isFinite(val)) return 0;
  return unit === 'in' ? val * MM_PER_IN : val;
}

function fmtLen(mm: number, unit: UnitSystem, decMm = 2): string {
  if (unit === 'in') {
    return `${(mm / MM_PER_IN).toFixed(decMm + 2)} in`;
  }
  return `${mm.toFixed(decMm)} mm`;
}

const PunchDieBlueprint: React.FC<{
  input: PunchingDieInput;
  result: PunchingDieResult;
  unit: UnitSystem;
}> = ({ input, result, unit }) => {
  const W = 720;
  const H = 305;
  const cx = 310;

  // Scaled schematic proportions
  const punchHalfW = 54;
  const gapPx = 11; // Exaggerated visual clearance gap for clarity
  const dieHoleHalfW = punchHalfW + gapPx;
  const dieOuterHalfW = 155;

  const punchTopY = 26;
  const punchTipBaseY = 128;
  const shearDropPx = input.faceGrind === 'flat' ? 0 : 18;

  const sheetTopY = 154;
  const sheetBotY = 172;
  const dieTopY = sheetBotY;
  const landBotY = 210;
  const dieBotY = 264;
  const reliefHalfW = dieHoleHalfW + 14;

  // Build punch rod bottom contour matching faceGrind
  const buildPunchPath = () => {
    const xL = cx - punchHalfW;
    const xR = cx + punchHalfW;
    if (input.faceGrind === 'concave-crescent') {
      // Paper hole punch: outer edges lowest (cutting first), concave crescent arch in center
      return `M ${xL} ${punchTopY} L ${xR} ${punchTopY} L ${xR} ${punchTipBaseY} Q ${cx} ${punchTipBaseY - shearDropPx * 1.65} ${xL} ${punchTipBaseY} Z`;
    }
    if (input.faceGrind === 'rooftop-double') {
      // Balanced 2-point rooftop double shear (center peak or outer peaks) — outer peaks cut first cleanly
      return `M ${xL} ${punchTopY} L ${xR} ${punchTopY} L ${xR} ${punchTipBaseY} L ${cx} ${punchTipBaseY - shearDropPx} L ${xL} ${punchTipBaseY} Z`;
    }
    if (input.faceGrind === 'single-bevel') {
      return `M ${xL} ${punchTopY} L ${xR} ${punchTopY} L ${xR} ${punchTipBaseY} L ${xL} ${punchTipBaseY - shearDropPx} Z`;
    }
    // Flat
    return `M ${xL} ${punchTopY} L ${xR} ${punchTopY} L ${xR} ${punchTipBaseY} L ${xL} ${punchTipBaseY} Z`;
  };

  const grindLabel =
    input.faceGrind === 'concave-crescent'
      ? 'Concave Crescent ("Paper Punch")'
      : input.faceGrind === 'rooftop-double'
        ? 'Symmetric Rooftop Double-Shear'
        : input.faceGrind === 'single-bevel'
          ? 'Single Chisel Bevel (Side-Load Risk)'
          : 'Flat Face (100% Peak Force)';

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold text-slate-800">
            Arbor / Press Punch, Stripper Bridge &amp; Die Button Cross-Section
          </h3>
          <p className="text-[11px] text-slate-500">
            {input.operationType === 'piercing'
              ? 'Piercing (Keep Flat Hole)'
              : 'Blanking (Keep Flat Disc)'}{' '}
            · {grindLabel}
          </p>
        </div>
        <span className="text-[11px] font-mono text-slate-600 tabular-nums">
          Clearance c = {fmtLen(result.clearancePerSideMm, unit, 3)} / side
        </span>
      </div>

      <div className="p-3 bg-white">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto max-h-[305px] select-none"
          role="img"
          aria-label="Punch, stripper bridge and hardened die button cross section"
        >
          <defs>
            <pattern id="pd-grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f1f5f9" strokeWidth="1" />
            </pattern>
            <pattern
              id="pd-die-hatch"
              width="7"
              height="7"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line x1="0" y1="0" x2="0" y2="7" stroke="#64748b" strokeWidth="1.2" />
            </pattern>
            <marker
              id="pd-arrow"
              viewBox="0 0 8 8"
              refX="4"
              refY="4"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1 L 7 4 L 0 7 z" fill="#2563eb" />
            </marker>
            <marker
              id="pd-warn-arrow"
              viewBox="0 0 8 8"
              refX="4"
              refY="4"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1 L 7 4 L 0 7 z" fill="#dc2626" />
            </marker>
          </defs>

          <rect x="0" y="0" width={W} height={H} fill="url(#pd-grid)" />
          <rect x="1" y="1" width={W - 2} height={H - 2} fill="none" stroke="#e2e8f0" strokeWidth="1" />

          {/* Centerline */}
          <line
            x1={cx}
            y1="14"
            x2={cx}
            y2={H - 14}
            stroke="#dc2626"
            strokeWidth="1"
            strokeDasharray="8 4 2 4"
            opacity="0.6"
          />

          {/* Press Force Down Arrow */}
          <line
            x1={cx}
            y1="8"
            x2={cx}
            y2="24"
            stroke="#2563eb"
            strokeWidth="2.5"
            markerEnd="url(#pd-arrow)"
          />

          {/* Hardened Tool Steel Punch Rod */}
          <path
            d={buildPunchPath()}
            fill="#cbd5e1"
            stroke="#0f172a"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Subtle Center Locating Pip (on concave / rooftop piercing punches) */}
          {(input.faceGrind === 'concave-crescent' || input.faceGrind === 'rooftop-double') && (
            <polygon
              points={`${cx - 3.5},${punchTipBaseY - shearDropPx + 1} ${cx + 3.5},${punchTipBaseY - shearDropPx + 1} ${cx},${punchTipBaseY - shearDropPx + 7}`}
              fill="#475569"
            />
          )}

          {/* Unbalanced Side-Thrust Arrow on Single Bevel */}
          {input.faceGrind === 'single-bevel' && (
            <g>
              <line
                x1={cx + punchHalfW - 4}
                y1={punchTipBaseY - 6}
                x2={cx - punchHalfW - 22}
                y2={punchTipBaseY - 6}
                stroke="#dc2626"
                strokeWidth="2"
                markerEnd="url(#pd-warn-arrow)"
              />
              <text
                x={cx - punchHalfW - 26}
                y={punchTipBaseY - 2}
                textAnchor="end"
                fontSize="9.5"
                fontWeight="700"
                fontFamily="ui-monospace, monospace"
                fill="#dc2626"
              >
                Side Thrust!
              </text>
            </g>
          )}

          {/* Slotted Stripper Bridge (Left & Right of Punch) */}
          <rect
            x={cx - dieOuterHalfW + 10}
            y="134"
            width={dieOuterHalfW - punchHalfW - 18}
            height="14"
            fill="#e2e8f0"
            stroke="#475569"
            strokeWidth="1.2"
          />
          <rect
            x={cx + punchHalfW + 8}
            y="134"
            width={dieOuterHalfW - punchHalfW - 18}
            height="14"
            fill="#e2e8f0"
            stroke="#475569"
            strokeWidth="1.2"
          />

          {/* Workpiece Sheet Metal */}
          <rect
            x={cx - dieOuterHalfW - 18}
            y={sheetTopY}
            width={(dieOuterHalfW + 18) * 2}
            height={sheetBotY - sheetTopY}
            fill="#dbeafe"
            stroke="#1d4ed8"
            strokeWidth="1.4"
          />

          {/* Hardened Die Button (Left & Right Halves with Straight Land + Underside Slug Relief) */}
          <polygon
            points={`${cx - dieOuterHalfW},${dieTopY} ${cx - dieHoleHalfW},${dieTopY} ${cx - dieHoleHalfW},${landBotY} ${cx - reliefHalfW},${landBotY + 8} ${cx - reliefHalfW},${dieBotY} ${cx - dieOuterHalfW},${dieBotY}`}
            fill="#e2e8f0"
            stroke="#0f172a"
            strokeWidth="1.7"
          />
          <polygon
            points={`${cx - dieOuterHalfW},${dieTopY} ${cx - dieHoleHalfW},${dieTopY} ${cx - dieHoleHalfW},${landBotY} ${cx - reliefHalfW},${landBotY + 8} ${cx - reliefHalfW},${dieBotY} ${cx - dieOuterHalfW},${dieBotY}`}
            fill="url(#pd-die-hatch)"
            opacity="0.55"
          />

          <polygon
            points={`${cx + dieHoleHalfW},${dieTopY} ${cx + dieOuterHalfW},${dieTopY} ${cx + dieOuterHalfW},${dieBotY} ${cx + reliefHalfW},${dieBotY} ${cx + reliefHalfW},${landBotY + 8} ${cx + dieHoleHalfW},${landBotY}`}
            fill="#e2e8f0"
            stroke="#0f172a"
            strokeWidth="1.7"
          />
          <polygon
            points={`${cx + dieHoleHalfW},${dieTopY} ${cx + dieOuterHalfW},${dieTopY} ${cx + dieOuterHalfW},${dieBotY} ${cx + reliefHalfW},${dieBotY} ${cx + reliefHalfW},${landBotY + 8} ${cx + dieHoleHalfW},${landBotY}`}
            fill="url(#pd-die-hatch)"
            opacity="0.55"
          />

          {/* Clearance Gap Highlight */}
          <rect
            x={cx + punchHalfW}
            y={dieTopY - 2}
            width={gapPx}
            height={landBotY - dieTopY + 2}
            fill="#f59e0b"
            opacity="0.28"
          />
          <rect
            x={cx - dieHoleHalfW}
            y={dieTopY - 2}
            width={gapPx}
            height={landBotY - dieTopY + 2}
            fill="#f59e0b"
            opacity="0.28"
          />

          {/* Falling Slug Outline */}
          <rect
            x={cx - punchHalfW + 4}
            y="224"
            width={(punchHalfW - 4) * 2}
            height="12"
            fill="#bfdbfe"
            stroke="#2563eb"
            strokeWidth="1"
            strokeDasharray="3 2"
            rx="1"
          />
          <text
            x={cx}
            y="251"
            textAnchor="middle"
            fontSize="9.5"
            fontFamily="ui-monospace, monospace"
            fill="#475569"
          >
            Slug Drops Free
          </text>

          {/* Right-Side Engineering Callouts */}
          <g fontFamily="ui-monospace, monospace">
            {/* Punch Callout */}
            <line x1={cx + punchHalfW} y1="62" x2="495" y2="62" stroke="#475569" strokeWidth="1" />
            <text x="502" y="58" fontSize="10.5" fontWeight="700" fill="#0f172a">
              Punch: {result.punchSizeLabel}
            </text>
            <text x="502" y="72" fontSize="9.5" fill="#475569">
              Silver Steel / O1 / HSS (58–60 HRC)
            </text>

            {/* Shear Drop Callout */}
            <line x1={cx + punchHalfW} y1={punchTipBaseY - 6} x2="495" y2="108" stroke="#2563eb" strokeWidth="1" />
            <text x="502" y="106" fontSize="10" fontWeight="700" fill="#1d4ed8">
              {input.faceGrind === 'flat'
                ? 'Flat Face (0° Shear)'
                : `Shear h = ${fmtLen(input.shearHeightMm, unit, 1)} (${result.shearAngleDeg}°)`}
            </text>
            <text x="502" y="120" fontSize="9.5" fill="#1d4ed8">
              Force: {result.activeForceTonnes} t (−{result.shearReductionPct.toFixed(0)}% vs flat)
            </text>

            {/* Stripper & Sheet Callout */}
            <line x1={cx + dieOuterHalfW - 10} y1="141" x2="495" y2="148" stroke="#64748b" strokeWidth="1" />
            <text x="502" y="151" fontSize="9.5" fill="#334155">
              Stripper Bridge ({result.strippingForceTonnes} t pull)
            </text>

            <line x1={cx + dieOuterHalfW + 18} y1="163" x2="495" y2="174" stroke="#1d4ed8" strokeWidth="1" />
            <text x="502" y="177" fontSize="10" fontWeight="600" fill="#1d4ed8">
              Sheet t = {fmtLen(input.thicknessMm, unit, 2)} ({result.material.shortName})
            </text>

            {/* Die Bore & Clearance Callout */}
            <line x1={cx + dieHoleHalfW} y1="194" x2="495" y2="206" stroke="#b45309" strokeWidth="1" />
            <text x="502" y="205" fontSize="10.5" fontWeight="700" fill="#0f172a">
              Die Bore: {result.dieSizeLabel}
            </text>
            <text x="502" y="219" fontSize="9.5" fill="#b45309">
              Gap c = {fmtLen(result.clearancePerSideMm, unit, 3)}/side ({result.clearancePerSidePct}% t)
            </text>

            {/* Land & Relief Callout */}
            <line x1={cx + reliefHalfW} y1="242" x2="495" y2="248" stroke="#475569" strokeWidth="1" />
            <text x="502" y="246" fontSize="9.5" fill="#334155">
              Straight Land: {fmtLen(result.dieStraightLandMm, unit, 1)}
            </text>
            <text x="502" y="260" fontSize="9.5" fill="#475569">
              Relief Bore: Ø{fmtLen(result.dieReliefBoreMm, unit, 2)}
            </text>
          </g>

          {/* Left-Side Punch Stickout Dimension */}
          <text
            x="24"
            y="84"
            fontSize="9.5"
            fontFamily="ui-monospace, monospace"
            fill="#475569"
          >
            Stick-out: {fmtLen(input.punchStickoutMm, unit, 0)}
          </text>
          <text
            x="24"
            y="98"
            fontSize="9.5"
            fontFamily="ui-monospace, monospace"
            fill={result.punchStrengthOk ? '#047857' : '#b91c1c'}
          >
            Buckling SF: {result.bucklingSafetyFactor}×
          </text>
        </svg>
      </div>
    </div>
  );
};

export const PunchingDiePanel: React.FC<PunchingDiePanelProps> = ({
  unit,
  input,
  result,
  onChange,
}) => {
  const patch = (p: Partial<PunchingDieInput>) => onChange({ ...input, ...p });
  const unitLabel = unit === 'in' ? 'in' : 'mm';

  const verdictStyle =
    result.pressVerdict === 'exceeds-press'
      ? 'bg-red-50 text-red-800 border-red-200'
      : result.pressVerdict === 'near-limit'
        ? 'bg-amber-50 text-amber-800 border-amber-200'
        : result.pressVerdict === 'saved-by-shear'
          ? 'bg-blue-50 text-blue-800 border-blue-200'
          : 'bg-emerald-50 text-emerald-800 border-emerald-200';

  const maxBarTonnes = Math.max(
    result.flatForceTonnes,
    result.press.capacityTonnes * 1.15,
    0.5
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* LEFT CONTROLS */}
      <div className="lg:col-span-4 space-y-4">
        {/* 1. Operation, Shape & Sheet */}
        <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
              <CircleDot className="w-3.5 h-3.5 text-slate-500" />
              1. Cut Operation, Shape &amp; Sheet
            </h2>
            <span className="text-[11px] font-mono text-slate-500">
              τ = {result.shearData.shearStrengthMPa} MPa
            </span>
          </div>

          <div className="inline-flex w-full rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs">
            {(
              [
                { id: 'piercing', label: 'Piercing (Keep Hole)' },
                { id: 'blanking', label: 'Blanking (Keep Disc)' },
              ] as Array<{ id: PunchOperationType; label: string }>
            ).map((op) => (
              <button
                key={op.id}
                type="button"
                onClick={() => patch({ operationType: op.id })}
                className={`flex-1 py-1.5 rounded font-medium cursor-pointer ${
                  input.operationType === op.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {op.label}
              </button>
            ))}
          </div>

          <div className="inline-flex w-full rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
            {(
              [
                { id: 'round', label: 'Round Hole' },
                { id: 'oblong-slot', label: 'Oblong Slot' },
                { id: 'square-rect', label: 'Square / Rect' },
              ] as Array<{ id: PunchShapeType; label: string }>
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => patch({ shapeType: s.id })}
                className={`flex-1 py-1 rounded font-medium cursor-pointer ${
                  input.shapeType === s.id
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Sheet Alloy
            </label>
            <select
              value={input.materialId}
              onChange={(e) => patch({ materialId: e.target.value as CoachMaterialId })}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {Object.values(COACH_MATERIALS).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                Sheet Gauge t ({unitLabel})
              </label>
              <input
                type="number"
                step={unit === 'in' ? 0.005 : 0.1}
                min={unit === 'in' ? 0.012 : 0.3}
                value={toDisplayLen(input.thicknessMm, unit, 2)}
                onChange={(e) => {
                  const nextT = Math.max(0.3, fromDisplayLen(Number(e.target.value), unit));
                  patch({
                    thicknessMm: nextT,
                    shearHeightMm:
                      input.faceGrind === 'flat' ? 0 : Number(nextT.toFixed(2)),
                  });
                }}
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
              />
            </div>

            {input.shapeType === 'round' ? (
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Nominal Ø ({unitLabel})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.05 : 1}
                  value={toDisplayLen(input.diameterMm, unit, 1)}
                  onChange={(e) =>
                    patch({
                      diameterMm: Math.max(2, fromDisplayLen(Number(e.target.value), unit)),
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                    Width W ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.05 : 1}
                    value={toDisplayLen(input.slotWidthMm, unit, 1)}
                    onChange={(e) =>
                      patch({
                        slotWidthMm: Math.max(2, fromDisplayLen(Number(e.target.value), unit)),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                    Length L ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.05 : 1}
                    value={toDisplayLen(input.slotLengthMm, unit, 1)}
                    onChange={(e) =>
                      patch({
                        slotLengthMm: Math.max(2, fromDisplayLen(Number(e.target.value), unit)),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>
              </>
            )}
          </div>
        </section>

        {/* 2. Punch Rod Shear-Grind Geometry */}
        <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <h2 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-slate-500" />
            2. Punch Face Grind &amp; Die Clearance
          </h2>

          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: 'concave-crescent', label: 'Concave ("Paper Punch")' },
                { id: 'rooftop-double', label: 'Rooftop Double-Shear' },
                { id: 'flat', label: 'Flat Face (100%)' },
                { id: 'single-bevel', label: 'Single Bevel' },
              ] as Array<{ id: PunchFaceGrindType; label: string }>
            ).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() =>
                  patch({
                    faceGrind: g.id,
                    shearHeightMm:
                      g.id === 'flat'
                        ? 0
                        : input.shearHeightMm > 0
                          ? input.shearHeightMm
                          : Number(input.thicknessMm.toFixed(2)),
                  })
                }
                className={`px-2 py-1.5 text-[11px] font-medium rounded border text-left cursor-pointer ${
                  input.faceGrind === g.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          {input.faceGrind !== 'flat' && (
            <div>
              <div className="flex items-center justify-between mb-0.5">
                <label className="text-[11px] font-medium text-slate-600">
                  Shear Drop Height h ({unitLabel})
                </label>
                <div className="flex gap-1">
                  {[1.0, 1.5].map((mult) => (
                    <button
                      key={mult}
                      type="button"
                      onClick={() =>
                        patch({ shearHeightMm: Number((input.thicknessMm * mult).toFixed(2)) })
                      }
                      className="px-1.5 py-0.5 text-[10px] font-mono bg-blue-50 text-blue-700 border border-blue-200 rounded hover:bg-blue-100 cursor-pointer"
                    >
                      {mult}t
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="number"
                step={unit === 'in' ? 0.005 : 0.1}
                min={0}
                value={toDisplayLen(input.shearHeightMm, unit, 2)}
                onChange={(e) =>
                  patch({
                    shearHeightMm: Math.max(0, fromDisplayLen(Number(e.target.value), unit)),
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                Punch Stick-out ({unitLabel})
              </label>
              <input
                type="number"
                step={unit === 'in' ? 0.1 : 2}
                value={toDisplayLen(input.punchStickoutMm, unit, 0)}
                onChange={(e) =>
                  patch({
                    punchStickoutMm: Math.max(8, fromDisplayLen(Number(e.target.value), unit)),
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-0.5">
                <label className="text-[11px] font-medium text-slate-600">
                  Clearance (% t/side)
                </label>
                {input.clearanceOverridePct !== null && (
                  <button
                    type="button"
                    onClick={() => patch({ clearanceOverridePct: null })}
                    className="text-[10px] text-blue-600 underline cursor-pointer"
                  >
                    Auto
                  </button>
                )}
              </div>
              <input
                type="number"
                step={0.5}
                min={2}
                max={18}
                value={result.clearancePerSidePct}
                onChange={(e) =>
                  patch({ clearanceOverridePct: Math.max(2, Number(e.target.value) || 6) })
                }
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
          </div>
        </section>

        {/* 3. Shop Arbor / Hydraulic Press */}
        <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <h2 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
            <Gauge className="w-3.5 h-3.5 text-slate-500" />
            3. Shop Press Capacity
          </h2>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Arbor / Shop Press Preset
            </label>
            <select
              value={input.pressId}
              onChange={(e) => {
                const id = e.target.value as ShopPressPresetId;
                patch({
                  pressId: id,
                  pressCapacityTonnes: SHOP_PRESS_PRESETS[id].capacityTonnes,
                });
              }}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {Object.values(SHOP_PRESS_PRESETS).map((pr) => (
                <option key={pr.id} value={pr.id}>
                  {pr.name}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-500 mt-1">{result.press.note}</p>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
              Press Rating (Metric Tonnes)
            </label>
            <input
              type="number"
              step={0.25}
              min={0.25}
              value={input.pressCapacityTonnes}
              onChange={(e) =>
                patch({
                  pressId: 'custom-press',
                  pressCapacityTonnes: Math.max(0.25, Number(e.target.value) || 1),
                })
              }
              className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
            />
          </div>
        </section>
      </div>

      {/* RIGHT VIEWPORT & RESULTS */}
      <div className="lg:col-span-8 space-y-4">
        {result.warnings.length > 0 && (
          <div className="bg-amber-50 border border-amber-300 rounded-lg p-3.5 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              Press Tooling &amp; Safety Checks ({result.warnings.length})
            </div>
            <ul className="space-y-1 text-xs text-amber-950">
              {result.warnings.map((w, i) => (
                <li key={i} className="leading-relaxed">
                  {w}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* 4-KPI Summary Strip */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500">Punch / Die Bore</div>
            <div className="text-base font-bold font-mono tabular-nums text-slate-900 mt-1">
              {result.punchSizeLabel}
            </div>
            <div className="text-[11px] font-mono text-blue-700 font-semibold mt-1">
              Die: {result.dieSizeLabel}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500">
              Active vs. Flat Force
            </div>
            <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {result.activeForceTonnes.toFixed(2)}{' '}
              <span className="text-xs font-normal">t</span>
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-1">
              Flat: {result.flatForceTonnes.toFixed(2)} t
              {result.shearReductionPct > 0 ? ` (−${result.shearReductionPct.toFixed(0)}%)` : ''}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500">
              Radial / Total Clearance
            </div>
            <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {fmtLen(result.clearancePerSideMm, unit, 3)}
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-1">
              2c = {fmtLen(result.totalDiametralClearanceMm, unit, 3)} ({result.clearancePerSidePct}%/side)
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-medium text-slate-500">Punch Strength</span>
              <span
                className={`text-[10.5px] font-semibold ${
                  result.punchStrengthOk ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {result.punchStrengthOk ? 'Safe' : 'Check'}
              </span>
            </div>
            <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {result.punchCompressiveStressMPa}{' '}
              <span className="text-xs font-normal">MPa</span>
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-1">
              Buckling SF {result.bucklingSafetyFactor}× · Strip {result.strippingForceTonnes} t
            </div>
          </div>
        </div>

        {/* Interactive Cross-Section Blueprint */}
        <PunchDieBlueprint input={input} result={result} unit={unit} />

        {/* Flat vs. Shear-Ground Press Capacity Comparison Card */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
              {result.activeFitsPress ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
              )}
              Arbor / Shop Press Tonnage Audit ({result.press.shortName})
            </h3>
            <span className={`text-[10.5px] font-semibold px-2 py-0.5 rounded border ${verdictStyle}`}>
              {result.pressVerdictLabel}
            </span>
          </div>

          <div className="space-y-2.5 text-[11px] font-mono">
            <div>
              <div className="flex justify-between text-slate-600 mb-0.5">
                <span>Flat-Ended Rod (No Shear)</span>
                <span>
                  {result.flatForceTonnes.toFixed(2)} t ({result.flatForceN} N)
                </span>
              </div>
              <div className="relative h-2.5 bg-slate-100 rounded overflow-hidden">
                <div
                  className={`h-full rounded ${
                    result.flatFitsPress ? 'bg-slate-500' : 'bg-red-500'
                  }`}
                  style={{
                    width: `${Math.min(100, (result.flatForceTonnes / maxBarTonnes) * 100)}%`,
                  }}
                />
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-slate-900"
                  style={{
                    left: `${Math.min(99, (result.press.capacityTonnes / maxBarTonnes) * 100)}%`,
                  }}
                  title={`Press limit: ${result.press.capacityTonnes} t`}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-slate-800 font-semibold mb-0.5">
                <span>Active Shear-Ground Punch</span>
                <span>
                  {result.activeForceTonnes.toFixed(2)} t ({result.pressLoadPct.toFixed(0)}% of{' '}
                  {result.press.capacityTonnes} t limit)
                </span>
              </div>
              <div className="relative h-2.5 bg-slate-100 rounded overflow-hidden">
                <div
                  className={`h-full rounded ${
                    result.activeFitsPress ? 'bg-blue-600' : 'bg-red-600'
                  }`}
                  style={{
                    width: `${Math.min(100, (result.activeForceTonnes / maxBarTonnes) * 100)}%`,
                  }}
                />
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-slate-900"
                  style={{
                    left: `${Math.min(99, (result.press.capacityTonnes / maxBarTonnes) * 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-2">
            {result.shearPlacementAdvice}
          </p>
        </div>

        {/* Silver Steel / O1 DIY Toolmaking & Die Button Card */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-600" />
              DIY Punch Rod &amp; Die Button Build Specs (Silver Steel / O1 / HSS)
            </h3>
            <span className="text-[11px] font-mono text-slate-600">
              Min Die Button Ø{fmtLen(result.recommendedDieOdMm, unit, 0)} ×{' '}
              {fmtLen(result.recommendedDieThickMm, unit, 0)} thick
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {result.toolSteelNotes.map((item) => (
              <div key={item.label} className="p-3.5 grid grid-cols-1 md:grid-cols-12 gap-2">
                <div className="md:col-span-3 text-xs font-semibold text-slate-900 flex items-start gap-1.5">
                  <Wrench className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  {item.label}
                </div>
                <div className="md:col-span-9 text-xs text-slate-600 leading-relaxed">
                  {item.detail}
                </div>
              </div>
            ))}
          </div>
        </div>

        <EquationsVerifierDrawer
          title="Punching, Blanking & Shear-Grind Equations Verifier"
          subtitle="Live SME progressive shear tonnage, Dayton Progress clearance & Euler buckling verification"
          equations={result.equations}
        />
      </div>
    </div>
  );
};
