import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Download,
  Printer,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import {
  buildChainDrillingDxf,
  buildChainDrillingTemplateHtml,
  calculateChainDrilling,
  CHAIN_DRILL_MATERIALS,
  ChainDrillingInput,
  ChainDrillingResult,
  ChainMaterialId,
} from '../utils/chainDrillingMath';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

interface ChainDrillingPanelProps {
  unit: UnitSystem;
  input: ChainDrillingInput;
  onChange: (next: ChainDrillingInput) => void;
  onReset: () => void;
}

const QUICK_DRILL_SIZES_MM: Array<{ mm: number; label: string }> = [
  { mm: 3.0, label: '3.0 mm' },
  { mm: 3.2, label: '1/8" (3.2)' },
  { mm: 4.0, label: '4.0 mm' },
  { mm: 5.0, label: '5.0 mm' },
  { mm: 6.0, label: '6.0 mm' },
];

function fmtLen(mm: number, unit: UnitSystem, dec = 2): string {
  return unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;
}

function downloadBlob(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ============================================================================
// LIVE GEOMETRIC SVG BLUEPRINT + ZOOMED SCALLOP & WEB CROSS-SECTION INSET
// ============================================================================

const ChainDrillingSvg: React.FC<{
  input: ChainDrillingInput;
  res: ChainDrillingResult;
  unit: UnitSystem;
}> = ({ input, res, unit }) => {
  // Left panel (0..490): True proportional plan layout of holes & finish line
  // Right panel (505..740): Zoomed 2-hole scallop & filing profile detail
  const leftX0 = 38;
  const leftY0 = 36;
  const leftW = 435;
  const leftH = 210;

  const r = Math.max(0.5, input.drillDiaMm / 2);

  let planContent: React.ReactNode = null;

  if (input.cutMode === 'straight-cut') {
    const L = Math.max(10, input.cutLengthMm);
    const bandH = Math.max(res.centerlineOffsetMm + r + 10, L * 0.22);
    const scale = Math.min(leftW / (L + 16), leftH / (bandH + 16));
    const drawW = L * scale;
    const ox = leftX0 + (leftW - drawW) / 2;
    const finishY = leftY0 + 36;
    const punchY = finishY + res.centerlineOffsetMm * scale;
    const plateTopY = finishY - 18;
    const plateBotY = Math.min(leftY0 + leftH - 12, punchY + Math.max(38, r * scale + 28));
    const holeR = Math.max(2.5, r * scale);

    // Show pitch callout between first two holes if available
    const h0 = res.holes[0];
    const h1 = res.holes[1];

    planContent = (
      <g>
        {/* Plate body */}
        <rect
          x={ox - 10}
          y={plateTopY}
          width={drawW + 20}
          height={plateBotY - plateTopY}
          rx={3}
          fill="#f8fafc"
          stroke="#cbd5e1"
          strokeWidth={1.2}
        />
        {/* Keep side subtle tint */}
        <rect
          x={ox - 10}
          y={plateTopY}
          width={drawW + 20}
          height={finishY - plateTopY}
          fill="#ecfdf5"
          opacity={0.75}
        />
        {/* Waste/offcut side tint */}
        <rect
          x={ox - 10}
          y={punchY}
          width={drawW + 20}
          height={plateBotY - punchY}
          fill="#f1f5f9"
          opacity={0.85}
        />

        {/* Scribed Finish Line */}
        <line
          x1={input.endMode === 'closed-ends' ? ox : ox - 10}
          y1={finishY}
          x2={input.endMode === 'closed-ends' ? ox + drawW : ox + drawW + 10}
          y2={finishY}
          stroke="#dc2626"
          strokeWidth={2}
        />
        {input.endMode === 'closed-ends' && (
          <g>
            <line
              x1={ox}
              y1={finishY}
              x2={ox}
              y2={plateBotY}
              stroke="#dc2626"
              strokeWidth={2}
            />
            <line
              x1={ox + drawW}
              y1={finishY}
              x2={ox + drawW}
              y2={plateBotY}
              stroke="#dc2626"
              strokeWidth={2}
            />
          </g>
        )}
        <text x={ox + 4} y={finishY - 5} fontSize={9.5} fontWeight={700} fill="#dc2626">
          {input.endMode === 'closed-ends'
            ? 'KEEP SIDE · SCRIBED FINISH LINE (CLOSED ENDS)'
            : 'KEEP SIDE · SCRIBED FINISH LINE'}
        </text>

        {/* Punch Centerline */}
        <line
          x1={ox - 4}
          y1={punchY}
          x2={ox + drawW + 4}
          y2={punchY}
          stroke="#475569"
          strokeWidth={1}
          strokeDasharray="4,3"
        />

        {/* Offset Dimension Arrow */}
        <line x1={ox - 18} y1={finishY} x2={ox - 18} y2={punchY} stroke="#1d4ed8" strokeWidth={1.2} />
        <line x1={ox - 22} y1={finishY} x2={ox - 14} y2={finishY} stroke="#1d4ed8" strokeWidth={1} />
        <line x1={ox - 22} y1={punchY} x2={ox - 14} y2={punchY} stroke="#1d4ed8" strokeWidth={1} />
        <text
          x={ox - 24}
          y={(finishY + punchY) / 2 + 3}
          textAnchor="end"
          fontSize={8.5}
          fontFamily="monospace"
          fontWeight={700}
          fill="#1d4ed8"
        >
          {fmtLen(res.centerlineOffsetMm, unit, 1)}
        </text>

        {/* Drilled holes (Pass 1 Blue, Pass 2 Amber) */}
        {res.holes.map((h) => {
          const cx = ox + h.xMm * scale;
          const cy = finishY + h.yMm * scale;
          const isP1 = h.pass === 1;
          const stroke = isP1 ? '#1d4ed8' : '#d97706';
          const fill = isP1 ? '#dbeafe' : '#fef3c7';
          return (
            <g key={h.index}>
              <circle cx={cx} cy={cy} r={holeR} fill={fill} stroke={stroke} strokeWidth={1.3} />
              <circle cx={cx} cy={cy} r={1.2} fill={stroke} />
              {holeR >= 6 && res.holes.length <= 28 && (
                <text
                  x={cx}
                  y={cy + holeR + 10}
                  textAnchor="middle"
                  fontSize={7.5}
                  fontFamily="monospace"
                  fill={stroke}
                >
                  {h.index}
                </text>
              )}
            </g>
          );
        })}

        {/* Pitch Callout between holes 1 & 2 */}
        {h0 && h1 && (
          <g>
            <line
              x1={ox + h0.xMm * scale}
              y1={punchY + holeR + 22}
              x2={ox + h1.xMm * scale}
              y2={punchY + holeR + 22}
              stroke="#0f172a"
              strokeWidth={1.1}
            />
            <text
              x={ox + ((h0.xMm + h1.xMm) / 2) * scale}
              y={punchY + holeR + 34}
              textAnchor="middle"
              fontSize={9}
              fontFamily="monospace"
              fontWeight={700}
              fill="#0f172a"
            >
              p={fmtLen(res.actualPitchMm, unit, 2)}
            </text>
          </g>
        )}

        {/* Total Length Dimension */}
        <line x1={ox} y1={plateBotY + 12} x2={ox + drawW} y2={plateBotY + 12} stroke="#475569" strokeWidth={1} />
        <line x1={ox} y1={plateBotY + 8} x2={ox} y2={plateBotY + 16} stroke="#475569" strokeWidth={1} />
        <line x1={ox + drawW} y1={plateBotY + 8} x2={ox + drawW} y2={plateBotY + 16} stroke="#475569" strokeWidth={1} />
        <text
          x={ox + drawW / 2}
          y={plateBotY + 24}
          textAnchor="middle"
          fontSize={9.5}
          fontFamily="monospace"
          fill="#334155"
        >
          Cut Span L = {fmtLen(L, unit, 1)} · {res.holeCount} Holes
        </text>
      </g>
    );
  } else if (input.cutMode === 'rect-window') {
    // Rectangular internal window layout
    const W = Math.max(10, input.windowWidthMm);
    const H = Math.max(10, input.windowHeightMm);
    const scale = Math.min((leftW - 50) / W, (leftH - 42) / H);
    const drawW = W * scale;
    const drawH = H * scale;
    const ox = leftX0 + (leftW - drawW) / 2;
    const oy = leftY0 + (leftH - drawH) / 2;
    const holeR = Math.max(2.2, r * scale);
    const insetPx = res.centerlineOffsetMm * scale;

    planContent = (
      <g>
        {/* Outer surrounding plate */}
        <rect
          x={ox - 20}
          y={oy - 16}
          width={drawW + 40}
          height={drawH + 32}
          rx={4}
          fill="#ecfdf5"
          stroke="#cbd5e1"
          strokeWidth={1.2}
        />
        {/* Finished cutout opening */}
        <rect
          x={ox}
          y={oy}
          width={drawW}
          height={drawH}
          fill="#ffffff"
          stroke="#dc2626"
          strokeWidth={1.8}
        />
        {/* Inner dropout slug dashed box */}
        {drawW > insetPx * 2 && drawH > insetPx * 2 && (
          <rect
            x={ox + insetPx}
            y={oy + insetPx}
            width={drawW - insetPx * 2}
            height={drawH - insetPx * 2}
            fill="#f1f5f9"
            stroke="#94a3b8"
            strokeWidth={0.9}
            strokeDasharray="3,3"
          />
        )}
        <text
          x={ox + drawW / 2}
          y={oy + drawH / 2 + 3}
          textAnchor="middle"
          fontSize={9.5}
          fontWeight={600}
          fill="#64748b"
        >
          DROPOUT SLUG
        </text>

        {/* Perimeter chain holes */}
        {res.holes.map((h) => {
          const cx = ox + h.xMm * scale;
          const cy = oy + h.yMm * scale;
          const isP1 = h.pass === 1;
          const stroke = isP1 ? '#1d4ed8' : '#d97706';
          const fill = isP1 ? '#dbeafe' : '#fef3c7';
          return (
            <g key={h.index}>
              <circle cx={cx} cy={cy} r={holeR} fill={fill} stroke={stroke} strokeWidth={1.2} />
              <circle cx={cx} cy={cy} r={1} fill={stroke} />
            </g>
          );
        })}

        {/* Width & Height labels */}
        <text
          x={ox + drawW / 2}
          y={oy - 5}
          textAnchor="middle"
          fontSize={9}
          fontFamily="monospace"
          fontWeight={700}
          fill="#dc2626"
        >
          W = {fmtLen(W, unit, 1)} (Red = Finished Window)
        </text>
        <text
          x={ox + drawW + 10}
          y={oy + drawH / 2}
          fontSize={9}
          fontFamily="monospace"
          fontWeight={700}
          fill="#dc2626"
          transform={`rotate(90 ${ox + drawW + 10} ${oy + drawH / 2})`}
          textAnchor="middle"
        >
          H = {fmtLen(H, unit, 1)}
        </text>
      </g>
    );
  } else if (input.cutMode === 'circular-hole') {
    // Circular cutout layout with inscribed chord pitch circle
    const D = Math.max(10, input.circleDiaMm ?? 65.0);
    const scale = Math.min((leftW - 70) / D, (leftH - 36) / D);
    const drawR = (D / 2) * scale;
    const cx0 = leftX0 + leftW / 2;
    const cy0 = leftY0 + leftH / 2 + 2;
    const ox = cx0 - drawR;
    const oy = cy0 - drawR;
    const pitchRpx = Math.max(0, res.pitchRadiusMm * scale);
    const holeR = Math.max(2.2, r * scale);

    planContent = (
      <g>
        {/* Outer surrounding plate */}
        <rect
          x={cx0 - drawR - 26}
          y={cy0 - drawR - 14}
          width={drawR * 2 + 52}
          height={drawR * 2 + 28}
          rx={4}
          fill="#ecfdf5"
          stroke="#cbd5e1"
          strokeWidth={1.2}
        />
        {/* Finished red circular opening */}
        <circle cx={cx0} cy={cy0} r={drawR} fill="#ffffff" stroke="#dc2626" strokeWidth={1.8} />
        {/* Dashed pitch circle */}
        {pitchRpx > 2 && (
          <circle
            cx={cx0}
            cy={cy0}
            r={pitchRpx}
            fill="#f1f5f9"
            stroke="#64748b"
            strokeWidth={0.9}
            strokeDasharray="3,3"
          />
        )}
        {/* Center crosshairs */}
        <line x1={cx0 - 6} y1={cy0} x2={cx0 + 6} y2={cy0} stroke="#0f172a" strokeWidth={0.9} />
        <line x1={cx0} y1={cy0 - 6} x2={cx0} y2={cy0 + 6} stroke="#0f172a" strokeWidth={0.9} />
        <text x={cx0} y={cy0 + 16} textAnchor="middle" fontSize={8.5} fontWeight={600} fill="#64748b">
          R_pitch = {fmtLen(res.pitchRadiusMm, unit, 1)}
        </text>
        <text x={cx0} y={cy0 + 27} textAnchor="middle" fontSize={8} fontFamily="monospace" fill="#475569">
          Chord {fmtLen(res.actualPitchMm, unit, 2)} · {res.angularPitchDeg.toFixed(1)}°
        </text>

        {/* Perimeter chain holes */}
        {res.holes.map((h) => {
          const hx = ox + h.xMm * scale;
          const hy = oy + h.yMm * scale;
          const isP1 = h.pass === 1;
          const stroke = isP1 ? '#1d4ed8' : '#d97706';
          const fill = isP1 ? '#dbeafe' : '#fef3c7';
          return (
            <g key={h.index}>
              <circle cx={hx} cy={hy} r={holeR} fill={fill} stroke={stroke} strokeWidth={1.2} />
              <circle cx={hx} cy={hy} r={1} fill={stroke} />
            </g>
          );
        })}

        <text
          x={cx0}
          y={cy0 - drawR - 4}
          textAnchor="middle"
          fontSize={9}
          fontFamily="monospace"
          fontWeight={700}
          fill="#dc2626"
        >
          Ø {fmtLen(D, unit, 1)} Finished Circle · {res.holeCount} Holes
        </text>
      </g>
    );
  } else {
    // Oblong / Slotted Cutout layout
    const Wslot = Math.max(10, input.slotWidthMm ?? 38.0);
    const Lslot = Math.max(Wslot + 2, input.slotLengthMm ?? 95.0);
    const scale = Math.min((leftW - 56) / Lslot, (leftH - 46) / Wslot);
    const drawL = Lslot * scale;
    const drawW = Wslot * scale;
    const ox = leftX0 + (leftW - drawL) / 2;
    const oy = leftY0 + (leftH - drawW) / 2;
    const holeR = Math.max(2.2, r * scale);
    const insetPx = res.centerlineOffsetMm * scale;
    const innerR = Math.max(0, res.pitchRadiusMm * scale);

    planContent = (
      <g>
        {/* Outer surrounding plate */}
        <rect
          x={ox - 20}
          y={oy - 16}
          width={drawL + 40}
          height={drawW + 32}
          rx={4}
          fill="#ecfdf5"
          stroke="#cbd5e1"
          strokeWidth={1.2}
        />
        {/* Finished red stadium opening */}
        <rect
          x={ox}
          y={oy}
          width={drawL}
          height={drawW}
          rx={drawW / 2}
          ry={drawW / 2}
          fill="#ffffff"
          stroke="#dc2626"
          strokeWidth={1.8}
        />
        {/* Inner dashed pitch stadium */}
        {drawL > insetPx * 2 && drawW > insetPx * 2 && (
          <rect
            x={ox + insetPx}
            y={oy + insetPx}
            width={drawL - insetPx * 2}
            height={drawW - insetPx * 2}
            rx={innerR}
            ry={innerR}
            fill="#f1f5f9"
            stroke="#64748b"
            strokeWidth={0.9}
            strokeDasharray="3,3"
          />
        )}
        <text
          x={ox + drawL / 2}
          y={oy + drawW / 2 + 3}
          textAnchor="middle"
          fontSize={8.8}
          fontWeight={600}
          fill="#64748b"
        >
          OBLONG SLUG · R_arc {fmtLen(res.pitchRadiusMm, unit, 1)}
        </text>

        {/* Perimeter chain holes */}
        {res.holes.map((h) => {
          const hx = ox + h.xMm * scale;
          const hy = oy + h.yMm * scale;
          const isP1 = h.pass === 1;
          const stroke = isP1 ? '#1d4ed8' : '#d97706';
          const fill = isP1 ? '#dbeafe' : '#fef3c7';
          return (
            <g key={h.index}>
              <circle cx={hx} cy={hy} r={holeR} fill={fill} stroke={stroke} strokeWidth={1.2} />
              <circle cx={hx} cy={hy} r={1} fill={stroke} />
            </g>
          );
        })}

        <text
          x={ox + drawL / 2}
          y={oy - 5}
          textAnchor="middle"
          fontSize={9}
          fontFamily="monospace"
          fontWeight={700}
          fill="#dc2626"
        >
          Slot {fmtLen(Lslot, unit, 1)} × {fmtLen(Wslot, unit, 1)} · {res.holeCount} Holes
        </text>
      </g>
    );
  }

  // Right Zoomed Detail: 2 adjacent holes showing exact d, w, file allowance, and shaded metal to file
  const detX0 = 510;
  const detY0 = 36;
  const detW = 215;
  const detH = 210;
  const zR = 34; // Visual zoomed radius px
  const zW = Math.max(8, Math.min(34, (res.actualWebMm / Math.max(1, input.drillDiaMm)) * (2 * zR)));
  const zFile = Math.max(8, Math.min(28, (input.fileAllowanceMm / Math.max(1, input.drillDiaMm)) * (2 * zR)));
  const zFinishY = detY0 + 54;
  const zCenterY = zFinishY + zFile + zR;
  const zCx1 = detX0 + detW / 2 - zR - zW / 2;
  const zCx2 = detX0 + detW / 2 + zR + zW / 2;

  return (
    <svg
      viewBox="0 0 740 275"
      className="w-full h-auto block"
      role="img"
      aria-label="Chain drilling hole pattern blueprint and zoomed scallop filing detail"
    >
      <rect x={0} y={0} width={740} height={275} rx={8} fill="#ffffff" />

      {/* Section titles */}
      <text x={18} y={20} fontSize={11} fontWeight={700} fill="#0f172a">
        1. Layout Pattern · Blue = Pass 1 (Odd) · Amber = Pass 2 (Even)
      </text>
      <text x={detX0} y={20} fontSize={11} fontWeight={700} fill="#0f172a">
        2. Zoomed Web &amp; File Zone
      </text>

      {/* Vertical divider */}
      <line x1={494} y1={14} x2={494} y2={260} stroke="#e2e8f0" strokeWidth={1} />

      {/* Left Plan View */}
      {planContent}

      {/* Right Zoomed Scallop Detail */}
      <g>
        <rect
          x={detX0}
          y={detY0}
          width={detW}
          height={detH}
          rx={6}
          fill="#f8fafc"
          stroke="#e2e8f0"
          strokeWidth={1}
        />

        {/* Shaded metal strip between finish line and hole centerline (material to file away) */}
        <rect
          x={detX0 + 12}
          y={zFinishY}
          width={detW - 24}
          height={zCenterY - zFinishY}
          fill="#fed7aa"
          opacity={0.65}
        />

        {/* Finish line */}
        <line
          x1={detX0 + 10}
          y1={zFinishY}
          x2={detX0 + detW - 10}
          y2={zFinishY}
          stroke="#dc2626"
          strokeWidth={2}
        />
        <text x={detX0 + 14} y={zFinishY - 6} fontSize={8.5} fontWeight={700} fill="#dc2626">
          FINISH LINE (FILE TO HERE)
        </text>

        {/* Hole centerline (chisel shear line) */}
        <line
          x1={detX0 + 10}
          y1={zCenterY}
          x2={detX0 + detW - 10}
          y2={zCenterY}
          stroke="#475569"
          strokeWidth={1}
          strokeDasharray="4,2.5"
        />

        {/* Two zoomed holes punching through the orange filing band */}
        <circle cx={zCx1} cy={zCenterY} r={zR} fill="#ffffff" stroke="#1d4ed8" strokeWidth={1.8} />
        <circle cx={zCx1} cy={zCenterY} r={2} fill="#1d4ed8" />
        <text x={zCx1} y={zCenterY + 14} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#1d4ed8">
          Pass 1
        </text>

        <circle cx={zCx2} cy={zCenterY} r={zR} fill="#ffffff" stroke="#d97706" strokeWidth={1.8} />
        <circle cx={zCx2} cy={zCenterY} r={2} fill="#d97706" />
        <text x={zCx2} y={zCenterY + 14} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#d97706">
          Pass 2
        </text>

        {/* Solid web bridge callout between the two holes */}
        <line
          x1={zCx1 + zR}
          y1={zCenterY + zR + 12}
          x2={zCx2 - zR}
          y2={zCenterY + zR + 12}
          stroke="#0f172a"
          strokeWidth={1.3}
        />
        <text
          x={(zCx1 + zCx2) / 2}
          y={zCenterY + zR + 24}
          textAnchor="middle"
          fontSize={8.5}
          fontFamily="monospace"
          fontWeight={700}
          fill="#0f172a"
        >
          Web w={fmtLen(res.actualWebMm, unit, 2)}
        </text>

        {/* File allowance & Peak cusp callouts */}
        <text
          x={detX0 + detW / 2}
          y={detY0 + detH - 14}
          textAnchor="middle"
          fontSize={8.5}
          fontFamily="monospace"
          fill="#9a3412"
        >
          Orange = File Zone (Mean {fmtLen(res.meanFileDepthMm, unit, 2)})
        </text>
        <text
          x={detX0 + detW / 2}
          y={detY0 + detH - 4}
          textAnchor="middle"
          fontSize={8}
          fontFamily="monospace"
          fill="#475569"
        >
          Min {fmtLen(res.minFileDepthMm, unit, 1)} · Peak Cusp {fmtLen(res.peakCuspHeightMm, unit, 1)}
        </text>
      </g>
    </svg>
  );
};

// ============================================================================
// MAIN PANEL COMPONENT
// ============================================================================

export const ChainDrillingPanel: React.FC<ChainDrillingPanelProps> = ({
  unit,
  input,
  onChange,
  onReset,
}) => {
  const res = useMemo(() => calculateChainDrilling(input, unit), [input, unit]);

  const toDisp = (mm: number) =>
    unit === 'in' ? Number((mm / 25.4).toFixed(3)) : Number(mm.toFixed(2));
  const fromDisp = (val: number) => (unit === 'in' ? val * 25.4 : val);
  const linearStep = unit === 'in' ? '0.005' : '0.1';

  const handleExportDxf = () => {
    const dxf = buildChainDrillingDxf(input, res);
    downloadBlob(dxf, `FormMetal-ChainDrill-${input.cutMode}.dxf`, 'application/dxf');
  };

  const handleExportTemplate = () => {
    const html = buildChainDrillingTemplateHtml(input, res, unit);
    downloadBlob(html, `FormMetal-ChainDrill-1to1-Template.html`, 'text/html;charset=utf-8');
  };

  return (
    <div className="space-y-5">
      {/* Action Sub-Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5">
        <div className="text-xs text-slate-600">
          <span className="font-semibold text-slate-900">Chain Drilling Advisor (Drill &amp; File Cut)</span>
          <span className="mx-2 text-slate-300">·</span>
          <span>Exact scribe offset, Pass-1/Pass-2 sequence, scallop filing volume &amp; web breakout force</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportDxf}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" />
            Export 1:1 DXF
          </button>
          <button
            type="button"
            onClick={handleExportTemplate}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            1:1 Printable Punch Template
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Control Column */}
        <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                Cut &amp; Drill Setup
              </h2>
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>

            {/* Cut Geometry Mode */}
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'straight-cut', label: 'Straight Cut' },
                  { id: 'rect-window', label: 'Rect Window' },
                  { id: 'circular-hole', label: 'Circular Hole' },
                  { id: 'oblong-slot', label: 'Oblong / Slot' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChange({ ...input, cutMode: m.id })}
                  className={`py-1.5 px-2 text-xs font-semibold rounded-md border cursor-pointer ${
                    input.cutMode === m.id
                      ? 'bg-blue-50 border-blue-500 text-blue-800'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {input.cutMode === 'straight-cut' ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Straight Cut Length L ({unit})
                  </label>
                  <input
                    type="number"
                    step={linearStep}
                    min={unit === 'in' ? 0.2 : 5}
                    value={toDisp(input.cutLengthMm)}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v) && v > 0)
                        onChange({ ...input, cutLengthMm: fromDisp(v) });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    End Boundary
                  </label>
                  <select
                    value={input.endMode}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        endMode: e.target.value as 'open-ends' | 'closed-ends',
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="open-ends">Open Ends (Edge-to-Edge Parting Cut)</option>
                    <option value="closed-ends">Closed Ends (Keep File Allowance at Both Ends)</option>
                  </select>
                </div>
              </div>
            ) : input.cutMode === 'rect-window' ? (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Window Width W ({unit})
                  </label>
                  <input
                    type="number"
                    step={linearStep}
                    min={unit === 'in' ? 0.4 : 10}
                    value={toDisp(input.windowWidthMm)}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v) && v > 0)
                        onChange({ ...input, windowWidthMm: fromDisp(v) });
                    }}
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Window Height H ({unit})
                  </label>
                  <input
                    type="number"
                    step={linearStep}
                    min={unit === 'in' ? 0.4 : 10}
                    value={toDisp(input.windowHeightMm)}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v) && v > 0)
                        onChange({ ...input, windowHeightMm: fromDisp(v) });
                    }}
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              </div>
            ) : input.cutMode === 'circular-hole' ? (
              <div className="space-y-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Finished Hole Diameter Ø ({unit})
                  </label>
                  <input
                    type="number"
                    step={linearStep}
                    min={unit === 'in' ? 0.5 : 15}
                    value={toDisp(input.circleDiaMm ?? 65)}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v) && v > 0)
                        onChange({ ...input, circleDiaMm: fromDisp(v) });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  {[
                    { mm: 52, lbl: '52mm Gauge' },
                    { mm: 80, lbl: '80mm Tacho' },
                    { mm: 76.2, lbl: '3" Exhaust' },
                    { mm: 100, lbl: '100mm Vent' },
                  ].map((p) => (
                    <button
                      key={p.mm}
                      type="button"
                      onClick={() => onChange({ ...input, circleDiaMm: p.mm })}
                      className="px-2 py-0.5 text-[10.5px] font-mono rounded border border-slate-200 bg-slate-50 text-slate-600 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                    >
                      {p.lbl}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Slot Overall Length ({unit})
                  </label>
                  <input
                    type="number"
                    step={linearStep}
                    min={unit === 'in' ? 0.8 : 20}
                    value={toDisp(input.slotLengthMm ?? 95)}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v) && v > 0)
                        onChange({ ...input, slotLengthMm: fromDisp(v) });
                    }}
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Slot Width W ({unit})
                  </label>
                  <input
                    type="number"
                    step={linearStep}
                    min={unit === 'in' ? 0.5 : 15}
                    value={toDisp(input.slotWidthMm ?? 38)}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v) && v > 0)
                        onChange({ ...input, slotWidthMm: fromDisp(v) });
                    }}
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              </div>
            )}

            {/* Drill Diameter + Quick Presets */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Drill Bit Diameter d ({unit})
                </label>
                <input
                  type="number"
                  step={linearStep}
                  min={unit === 'in' ? 0.05 : 1.0}
                  max={unit === 'in' ? 0.75 : 20}
                  value={toDisp(input.drillDiaMm)}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v) && v > 0)
                      onChange({ ...input, drillDiaMm: fromDisp(v) });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
              <div className="flex flex-wrap gap-1">
                {QUICK_DRILL_SIZES_MM.map((q) => (
                  <button
                    key={q.mm}
                    type="button"
                    onClick={() => onChange({ ...input, drillDiaMm: q.mm })}
                    className={`px-2 py-0.5 text-[11px] font-mono rounded border cursor-pointer ${
                      Math.abs(input.drillDiaMm - q.mm) < 0.05
                        ? 'bg-blue-50 border-blue-500 text-blue-800 font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Web Bridge, File Allowance & Plate Thickness */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Min Web Bridge ({unit})
                  </label>
                  <input
                    type="number"
                    step={linearStep}
                    min={unit === 'in' ? 0.005 : 0.1}
                    value={toDisp(input.minWebMm)}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v) && v > 0)
                        onChange({ ...input, minWebMm: fromDisp(v) });
                    }}
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    File Allowance ({unit})
                  </label>
                  <input
                    type="number"
                    step={linearStep}
                    min={0}
                    value={toDisp(input.fileAllowanceMm)}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v) && v >= 0)
                        onChange({ ...input, fileAllowanceMm: fromDisp(v) });
                    }}
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Plate / Stock Thickness t ({unit})
                </label>
                <input
                  type="number"
                  step={linearStep}
                  min={unit === 'in' ? 0.02 : 0.4}
                  value={toDisp(input.plateThicknessMm)}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v) && v > 0)
                      onChange({ ...input, plateThicknessMm: fromDisp(v) });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Plate Material
                </label>
                <select
                  value={input.materialId}
                  onChange={(e) =>
                    onChange({ ...input, materialId: e.target.value as ChainMaterialId })
                  }
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                >
                  {CHAIN_DRILL_MATERIALS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Engineering Blueprint & Advisor Column */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-5">
          {/* 4-Card KPI Strip */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] text-slate-500">Scribe → Punch Line</div>
              <div className="text-2xl font-mono font-bold tabular-nums text-blue-700 mt-1">
                {fmtLen(res.centerlineOffsetMm, unit, 2)}
              </div>
              <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                d/2 + {fmtLen(input.fileAllowanceMm, unit, 1)} file allow.
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] text-slate-500">Divider Pitch &amp; Web</div>
              <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
                {fmtLen(res.actualPitchMm, unit, 2)}
              </div>
              <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                {input.cutMode === 'rect-window'
                  ? `Web X ${fmtLen(res.actualWebMm, unit, 2)} · Y ${fmtLen(res.actualWebYMm, unit, 2)}`
                  : `Solid Web ${fmtLen(res.actualWebMm, unit, 2)}`}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] text-slate-500">Total Holes (2-Pass)</div>
              <div className="text-2xl font-mono font-bold tabular-nums text-emerald-700 mt-1">
                {res.holeCount} holes
              </div>
              <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                {res.pass1Count} Pass-1 · {res.pass2Count} Pass-2
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] text-slate-500">Metal Left to File</div>
              <div className="text-2xl font-mono font-bold tabular-nums text-amber-700 mt-1">
                {res.fileVolumeCm3.toFixed(2)} cm³
              </div>
              <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                Mean {fmtLen(res.meanFileDepthMm, unit, 2)} · Peak {fmtLen(res.peakCuspHeightMm, unit, 1)}
              </div>
            </div>
          </div>

          {/* Warnings */}
          {res.warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-lg p-3.5 space-y-1.5">
              {res.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Live SVG Layout Blueprint */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-900">
                Chain-Drilling Layout &amp; Zoomed Scallop Profile
              </span>
              <span className="text-slate-500 font-mono tabular-nums">
                Ø{fmtLen(input.drillDiaMm, unit, 1)} bit · {res.webCount} webs · {fmtLen(input.plateThicknessMm, unit, 1)} plate
              </span>
            </div>
            <div className="border border-slate-200 rounded-md overflow-hidden bg-white">
              <ChainDrillingSvg input={input} res={res} unit={unit} />
            </div>
          </div>

          {/* Web Breakout & Filing Strategy */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
              <div className="text-xs font-semibold text-slate-900">
                Web Breakout Force &amp; Parting Method
              </div>
              <div className="flex items-baseline justify-between gap-2 py-1 border-b border-slate-100">
                <span className="text-xs font-semibold text-blue-800">
                  {res.partingMethodTitle}
                </span>
                <span className="text-xs font-mono tabular-nums font-bold text-slate-900">
                  {res.webShearForceKgf} kgf ({res.webShearForceN} N)
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{res.partingMethodDetail}</p>
              <div className="text-[11px] font-mono text-slate-500">
                Max web cross-section: {res.maxWebAreaMm2.toFixed(2)} mm² ({res.materialSpec.name})
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
              <div className="text-xs font-semibold text-slate-900">
                Drilling &amp; Filing Advice ({res.materialSpec.name})
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                <strong className="text-slate-800">Drill Tip:</strong> {res.materialSpec.drillTipAdvice}
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                <strong className="text-slate-800">File Cut:</strong> {res.materialSpec.fileAdvice}
              </p>
              {input.cutMode === 'rect-window' && (
                <div className="text-[11px] font-mono text-slate-600 pt-1 border-t border-slate-100">
                  90° Corner diagonal stock to square out: {fmtLen(res.cornerDiagonalStockMm, unit, 2)} (use a safe-edge or square file)
                </div>
              )}
            </div>
          </div>

          {/* 5-Step Bench Sequence */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h3 className="text-xs font-semibold text-slate-900">
              Bench Sequence — Zero Bit Wander, Dead-Straight Edge
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5">
                <div className="font-semibold text-slate-900 mb-1">1. Scribe Two Lines</div>
                <p className="text-slate-600 leading-snug">
                  Scribe the finished cut line, then scribe a parallel punch line{' '}
                  <strong className="font-mono">{fmtLen(res.centerlineOffsetMm, unit, 2)}</strong>{' '}
                  toward the waste side.
                </p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5">
                <div className="font-semibold text-slate-900 mb-1">2. Step-Off &amp; Punch</div>
                <p className="text-slate-600 leading-snug">
                  Set dividers to{' '}
                  <strong className="font-mono">{fmtLen(res.actualPitchMm, unit, 2)}</strong> (or
                  glue the 1:1 template) and center-punch all {res.holeCount} centers firmly.
                </p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5">
                <div className="font-semibold text-blue-800 mb-1">3. Drill Pass 1 (Odd)</div>
                <p className="text-slate-600 leading-snug">
                  Drill holes #1, #3, #5… ({res.pass1Count} holes) first. Double-pitch spacing leaves
                  rigid solid steel on every side.
                </p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5">
                <div className="font-semibold text-amber-800 mb-1">4. Drill Pass 2 (Even)</div>
                <p className="text-slate-600 leading-snug">
                  Drill #2, #4, #6… ({res.pass2Count} holes) strictly between existing holes so
                  lateral cutting loads stay symmetric.
                </p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5">
                <div className="font-semibold text-emerald-800 mb-1">5. Break &amp; Draw-File</div>
                <p className="text-slate-600 leading-snug">
                  Sever the {res.webCount} webs on a vise jaw, rough-file peaks, then draw-file flat
                  right to the scribed finish line.
                </p>
              </div>
            </div>
          </div>

          {/* Hole Coordinates Table */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-900">
                Center-Punch Coordinate Table ({res.holeCount} Holes)
              </span>
              <span className="text-slate-500">
                Origin (0, 0) at start of scribed finish line
              </span>
            </div>
            <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-md">
              <table className="w-full text-xs font-mono tabular-nums">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="py-1.5 px-3 text-left font-semibold">#</th>
                    <th className="py-1.5 px-3 text-left font-semibold">Drill Pass</th>
                    <th className="py-1.5 px-3 text-left font-semibold">Edge</th>
                    <th className="py-1.5 px-3 text-right font-semibold">X ({unit})</th>
                    <th className="py-1.5 px-3 text-right font-semibold">Y ({unit})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {res.holes.map((h) => (
                    <tr key={h.index} className="hover:bg-slate-50">
                      <td className="py-1 px-3 text-slate-700 font-semibold">#{h.index}</td>
                      <td
                        className={`py-1 px-3 font-semibold ${
                          h.pass === 1 ? 'text-blue-700' : 'text-amber-700'
                        }`}
                      >
                        {h.pass === 1 ? 'Pass 1 (Odd)' : 'Pass 2 (Even)'}
                      </td>
                      <td className="py-1 px-3 text-slate-600 font-sans">{h.edgeLabel}</td>
                      <td className="py-1 px-3 text-right text-slate-900">
                        {fmtLen(h.xMm, unit, 2)}
                      </td>
                      <td className="py-1 px-3 text-right text-slate-900">
                        {fmtLen(h.yMm, unit, 2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Verified Equations Drawer */}
          <EquationsVerifierDrawer
            title="Verified Chain Drilling & Filing Equations"
            equations={res.equations}
          />
        </div>
      </div>
    </div>
  );
};
