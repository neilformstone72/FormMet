import React, { useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Download,
  Printer,
  RotateCcw,
  SlidersHorizontal,
  Wrench,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import {
  buildDrillSharpeningGaugeDxf,
  buildDrillSharpeningShopSheetHtml,
  calculateDrillSharpening,
  DRILL_SHARPENING_PRESETS,
  DrillGrindMethod,
  DrillSharpeningInput,
  DrillSharpeningResult,
} from '../utils/drillSharpeningMath';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

interface DrillSharpeningPanelProps {
  unit: UnitSystem;
  input: DrillSharpeningInput;
  onChange: (next: DrillSharpeningInput) => void;
  onReset: () => void;
}

const TROUBLESHOOTING_ROWS: Array<{
  symptom: string;
  cause: string;
  remedy: string;
}> = [
  {
    symptom: 'Drill squeals, rubs & refuses to feed',
    cause: 'Insufficient primary lip clearance (α₁ < 7°) or heel higher than cutting lip',
    remedy: 'Increase primary tilt to 8°–12° and grind secondary Facet 2 back at 22°–26°.',
  },
  {
    symptom: 'Hole cuts noticeably oversize (only 1 ribbon chip)',
    cause: 'Unequal lip lengths — drill tip is off-center by Δe, sweeping D + ΔL·sin(κ)',
    remedy: 'Touch ONLY the longer lip lightly until both lips match on the 1:1 gauge.',
  },
  {
    symptom: 'Bit grabs / hogs violently on breakthrough (brass, acrylic)',
    cause: 'Positive spiral flute rake pulls the bit into soft/brittle material',
    remedy: 'Enable Brass/Acrylic Zero-Rake Dubbing and stone a 0° flat land parallel to axis.',
  },
  {
    symptom: 'Outer lip corners chip or burn blue quickly',
    cause: 'Point too sharp or primary relief too steep (>15°) for hard steel/stainless, or RPM too high',
    remedy: 'Switch to 135° point with stiffer 8° primary relief, lower RPM, and use EP cutting oil.',
  },
  {
    symptom: 'Heavy down-force needed on drill press (Ø10 mm+)',
    cause: 'Thick central web creates a wide zero-speed chisel edge that extrudes metal',
    remedy: 'Thin the central web down to ~10% D on a dressed wheel corner or pre-drill a pilot hole.',
  },
];

function downloadBlob(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

const DrillSharpeningBlueprint: React.FC<{
  input: DrillSharpeningInput;
  result: DrillSharpeningResult;
  unit: UnitSystem;
}> = ({ input, result, unit }) => {
  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 2)} in` : `${mm.toFixed(dec)} mm`;

  // Panel 1 (Left): Side Elevation Point Profile
  const kappaRad = (result.halfPointAngleDeg * Math.PI) / 180;
  const sideCx = 128;
  const sideHalfW = 46;
  const sideConeH = Math.max(18, Math.min(72, sideHalfW / Math.tan(kappaRad)));
  const tipY = 178;
  const shoulderY = tipY - sideConeH;
  const shankTopY = 44;

  // Exaggerated visual shift when lip asymmetry > 0
  const asymRatio = Math.min(0.28, (input.lipAsymmetryMm / Math.max(2, input.drillDiaMm)) * 1.4);
  const tipOffsetX = asymRatio * sideHalfW;
  const leftShoulderY = tipY - (sideHalfW + tipOffsetX) / Math.tan(kappaRad);
  const rightShoulderY = tipY - (sideHalfW - tipOffsetX) / Math.tan(kappaRad);

  // Panel 2 (Center): End-On 4-Facet Tip View
  const endCx = 365;
  const endCy = 122;
  const endR = 66;
  const webHalfPx = Math.max(5, Math.min(20, (input.webRatio * endR) * 1.1));
  const chiselAcuteRad = (result.chiselAcuteAngleDeg * Math.PI) / 180;
  // Chisel edge spans across the web at angle chiselAcuteRad from horizontal lip
  const chiselDx = (webHalfPx / Math.max(0.25, Math.sin(chiselAcuteRad))) * Math.cos(chiselAcuteRad);
  // Secondary ridge lines meet the chisel edge ends
  const chLeftX = endCx - chiselDx;
  const chLeftY = endCy + webHalfPx;
  const chRightX = endCx + chiselDx;
  const chRightY = endCy - webHalfPx;

  // Cutting lips run horizontally from web boundary out to periphery
  const lipOuterX = Math.sqrt(Math.max(100, endR * endR - webHalfPx * webHalfPx));
  // Facet 1 / Facet 2 ridge line behind each cutting lip
  const landBackY = Math.min(endR * 0.72, webHalfPx + endR * 0.42);
  const landBackOuterX = Math.sqrt(Math.max(100, endR * endR - landBackY * landBackY));

  // Panel 3 (Right): Grinder Rest / Table Geometry
  const jigOx = 528; // Wheel face X
  const jigTopY = 44;
  const jigBotY = 196;
  const pivotX = jigOx;
  const pivotY = 152;
  const rayLen = 112;
  const drillEndX = pivotX + rayLen * Math.sin(kappaRad);
  const drillEndY = pivotY - rayLen * Math.cos(kappaRad);

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-50 border-b border-slate-200">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
          <Compass className="w-4 h-4 text-blue-600" />
          <span>Synchronized Point Geometry, 4-Facet End View &amp; Grinder Rest Setup</span>
        </div>
        <div className="text-[11px] font-mono tabular-nums text-slate-500">
          2κ = {input.pointAngleDeg.toFixed(0)}° · α₁ = {result.tableTiltPrimaryDeg}° · α₂ = {result.tableTiltSecondaryDeg}° · ψ = {result.chiselEdgeAngleDeg}°
        </div>
      </div>

      <div className="p-3 bg-white">
        <svg
          viewBox="0 0 760 232"
          className="w-full h-auto block"
          role="img"
          aria-label="Drill bit point elevation, 4-facet end view, and bench grinder rest angle diagram"
        >
          <defs>
            <pattern id="drillGrid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f1f5f9" strokeWidth="1" />
            </pattern>
            <linearGradient id="hssMetal" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#cbd5e1" />
              <stop offset="45%" stopColor="#f8fafc" />
              <stop offset="100%" stopColor="#94a3b8" />
            </linearGradient>
            <linearGradient id="wheelStone" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#cbd5e1" />
            </linearGradient>
          </defs>

          <rect x="0" y="0" width="760" height="232" fill="url(#drillGrid)" />

          {/* Section Dividers */}
          <line x1="252" y1="14" x2="252" y2="218" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="4 4" />
          <line x1="482" y1="14" x2="482" y2="218" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="4 4" />

          {/* ==================== VIEW 1: SIDE ELEVATION ==================== */}
          <text x="128" y="24" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f172a">
            1. Point Elevation ({input.pointAngleDeg.toFixed(0)}°)
          </text>

          {/* Centerline */}
          <line x1={sideCx} y1={34} x2={sideCx} y2={198} stroke="#64748b" strokeWidth="1" strokeDasharray="6 3 2 3" />

          {/* Oversize hole envelope when lip asymmetry > 0 */}
          {input.lipAsymmetryMm > 0.05 && (
            <>
              <line
                x1={sideCx - sideHalfW - tipOffsetX}
                y1={shankTopY}
                x2={sideCx - sideHalfW - tipOffsetX}
                y2={tipY + 12}
                stroke="#dc2626"
                strokeWidth="1.2"
                strokeDasharray="3 3"
              />
              <line
                x1={sideCx + sideHalfW + tipOffsetX}
                y1={shankTopY}
                x2={sideCx + sideHalfW + tipOffsetX}
                y2={tipY + 12}
                stroke="#dc2626"
                strokeWidth="1.2"
                strokeDasharray="3 3"
              />
              <text
                x={sideCx}
                y={216}
                textAnchor="middle"
                fontSize="9.5"
                fontFamily="monospace"
                fontWeight="700"
                fill="#dc2626"
              >
                Oversize Cut: Ø{fmtL(result.predictedHoleDiaMm)} (+{fmtL(result.oversizeHoleErrorMm)})
              </text>
            </>
          )}

          {/* Drill body + sharpened cone */}
          <polygon
            points={`${sideCx - sideHalfW},${shankTopY} ${sideCx + sideHalfW},${shankTopY} ${sideCx + sideHalfW},${rightShoulderY} ${sideCx + tipOffsetX},${tipY} ${sideCx - sideHalfW},${leftShoulderY}`}
            fill="url(#hssMetal)"
            stroke="#0f172a"
            strokeWidth="1.6"
          />

          {/* Helix flute lines */}
          <path
            d={`M ${sideCx - sideHalfW} ${shankTopY + 18} Q ${sideCx} ${shankTopY + 42} ${sideCx + sideHalfW} ${shankTopY + 64}`}
            fill="none"
            stroke="#475569"
            strokeWidth="1.2"
          />
          <path
            d={`M ${sideCx - sideHalfW} ${shankTopY + 46} Q ${sideCx - 4} ${shankTopY + 70} ${sideCx + sideHalfW} ${Math.min(rightShoulderY - 4, shankTopY + 92)}`}
            fill="none"
            stroke="#475569"
            strokeWidth="1.2"
          />

          {/* Highlighted cutting lips */}
          <line
            x1={sideCx - sideHalfW}
            y1={leftShoulderY}
            x2={sideCx + tipOffsetX}
            y2={tipY}
            stroke="#2563eb"
            strokeWidth="2.4"
          />
          <line
            x1={sideCx + sideHalfW}
            y1={rightShoulderY}
            x2={sideCx + tipOffsetX}
            y2={tipY}
            stroke="#2563eb"
            strokeWidth="2.4"
          />

          {/* Tip height h_p dimension */}
          <line x1={sideCx + sideHalfW + 8} y1={shoulderY} x2={sideCx + sideHalfW + 24} y2={shoulderY} stroke="#64748b" strokeWidth="1" />
          <line x1={sideCx + tipOffsetX + 4} y1={tipY} x2={sideCx + sideHalfW + 24} y2={tipY} stroke="#64748b" strokeWidth="1" />
          <line x1={sideCx + sideHalfW + 18} y1={shoulderY} x2={sideCx + sideHalfW + 18} y2={tipY} stroke="#0f172a" strokeWidth="1.1" />
          <text
            x={sideCx + sideHalfW + 23}
            y={(shoulderY + tipY) / 2 + 3}
            fontSize="9.5"
            fontFamily="monospace"
            fill="#0f172a"
          >
            h={fmtL(result.pointConeHeightMm, 1)}
          </text>

          {/* Included point angle label */}
          <text
            x={sideCx}
            y={tipY + 20}
            textAnchor="middle"
            fontSize="10.5"
            fontFamily="monospace"
            fontWeight="700"
            fill="#1d4ed8"
          >
            2κ = {input.pointAngleDeg.toFixed(0)}° (L={fmtL(result.cuttingLipLengthMm, 1)})
          </text>

          {/* ==================== VIEW 2: END-ON 4-FACET VIEW ==================== */}
          <text x={endCx} y="24" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f172a">
            2. End-On 4-Facet &amp; Chisel View
          </text>

          {/* Outer circle (drill margin) */}
          <circle cx={endCx} cy={endCy} r={endR} fill="#f8fafc" stroke="#0f172a" strokeWidth="1.6" />

          {/* Flute voids (2 opposing flutes) */}
          <path
            d={`M ${endCx + lipOuterX} ${endCy - webHalfPx} A ${endR} ${endR} 0 0 0 ${endCx - landBackOuterX} ${endCy - landBackY} Q ${endCx - 10} ${endCy - webHalfPx - 20} ${chRightX} ${chRightY} Z`}
            fill="#e2e8f0"
            stroke="#64748b"
            strokeWidth="1"
          />
          <path
            d={`M ${endCx - lipOuterX} ${endCy + webHalfPx} A ${endR} ${endR} 0 0 0 ${endCx + landBackOuterX} ${endCy + landBackY} Q ${endCx + 10} ${endCy + webHalfPx + 20} ${chLeftX} ${chLeftY} Z`}
            fill="#e2e8f0"
            stroke="#64748b"
            strokeWidth="1"
          />

          {/* Facet 1 (Primary relief lands — blue tint) */}
          <polygon
            points={`${chRightX},${chRightY} ${endCx + lipOuterX},${endCy - webHalfPx} ${endCx + landBackOuterX},${endCy + landBackY - 12} ${chLeftX},${chLeftY}`}
            fill="#dbeafe"
            fillOpacity="0.65"
            stroke="#3b82f6"
            strokeWidth="1"
          />
          <polygon
            points={`${chLeftX},${chLeftY} ${endCx - lipOuterX},${endCy + webHalfPx} ${endCx - landBackOuterX},${endCy - landBackY + 12} ${chRightX},${chRightY}`}
            fill="#dbeafe"
            fillOpacity="0.65"
            stroke="#3b82f6"
            strokeWidth="1"
          />

          {/* Cutting Lip 1 & Lip 2 (bright cobalt edges) */}
          <line x1={chRightX} y1={chRightY} x2={endCx + lipOuterX} y2={endCy - webHalfPx} stroke="#1d4ed8" strokeWidth="2.8" />
          <line x1={chLeftX} y1={chLeftY} x2={endCx - lipOuterX} y2={endCy + webHalfPx} stroke="#1d4ed8" strokeWidth="2.8" />

          {/* Zero-rake brass/acrylic dubbed land callout */}
          {input.zeroRakeDubbing && (
            <>
              <line x1={chRightX + 2} y1={chRightY - 3} x2={endCx + lipOuterX - 2} y2={endCy - webHalfPx - 3} stroke="#d97706" strokeWidth="2" />
              <line x1={chLeftX - 2} y1={chLeftY + 3} x2={endCx - lipOuterX + 2} y2={endCy + webHalfPx + 3} stroke="#d97706" strokeWidth="2" />
            </>
          )}

          {/* Chisel Edge across center web (emerald if ideal 120–135°, amber/red otherwise) */}
          <line
            x1={chLeftX}
            y1={chLeftY}
            x2={chRightX}
            y2={chRightY}
            stroke={result.chiselStatus === 'ideal' ? '#059669' : '#d97706'}
            strokeWidth="2.8"
          />

          {/* Facet callouts */}
          <text x={endCx + 32} y={endCy + 14} fontSize="9" fontFamily="monospace" fontWeight="700" fill="#1e40af">
            F1 ({result.tableTiltPrimaryDeg}°)
          </text>
          <text x={endCx - 58} y={endCy - 6} fontSize="9" fontFamily="monospace" fontWeight="700" fill="#1e40af">
            F1 ({result.tableTiltPrimaryDeg}°)
          </text>
          <text x={endCx + 24} y={endCy + 42} fontSize="8.5" fontFamily="monospace" fill="#475569">
            F2 ({result.tableTiltSecondaryDeg}°)
          </text>
          <text x={endCx - 52} y={endCy - 34} fontSize="8.5" fontFamily="monospace" fill="#475569">
            F2 ({result.tableTiltSecondaryDeg}°)
          </text>

          {/* Bottom Chisel Angle Telemetry */}
          <text
            x={endCx}
            y={207}
            textAnchor="middle"
            fontSize="10"
            fontFamily="monospace"
            fontWeight="700"
            fill={result.chiselStatus === 'ideal' ? '#047857' : '#b45309'}
          >
            Chisel ψ = {result.chiselEdgeAngleDeg}° {result.chiselStatus === 'ideal' ? '(DIN 120–135° OK)' : '(Adjust α₂)'}
          </text>
          {input.zeroRakeDubbing && (
            <text x={endCx} y={221} textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#b45309">
              0° Dubbed Land: {fmtL(result.dubbedFlatWidthMm)} (Brass/Acrylic)
            </text>
          )}

          {/* ==================== VIEW 3: GRINDER REST SETUP ==================== */}
          <text x="622" y="24" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f172a">
            3. Grinder Rest &amp; Swing Angle
          </text>

          {/* Grinding wheel face */}
          <rect x={jigOx - 28} y={jigTopY} width="28" height={jigBotY - jigTopY} fill="url(#wheelStone)" stroke="#334155" strokeWidth="1.5" />
          <text
            x={jigOx - 14}
            y={(jigTopY + jigBotY) / 2}
            textAnchor="middle"
            fontSize="9"
            fontFamily="monospace"
            fontWeight="700"
            fill="#1e293b"
            transform={`rotate(-90 ${jigOx - 14} ${(jigTopY + jigBotY) / 2})`}
          >
            WHEEL FACE
          </text>

          {/* Wheel normal dashed line */}
          <line x1={pivotX} y1={pivotY} x2={730} y2={pivotY} stroke="#94a3b8" strokeWidth="1" strokeDasharray="4 3" />
          <text x="728" y={pivotY + 12} textAnchor="end" fontSize="8.5" fontFamily="monospace" fill="#64748b">
            Wheel Normal ({result.wheelNormalSwingDeg}°)
          </text>

          {/* Drill axis on rest */}
          <line
            x1={pivotX + 2}
            y1={pivotY}
            x2={drillEndX}
            y2={drillEndY}
            stroke="#0f172a"
            strokeWidth="7"
            strokeLinecap="round"
            opacity="0.16"
          />
          <line
            x1={pivotX + 2}
            y1={pivotY}
            x2={drillEndX}
            y2={drillEndY}
            stroke="#2563eb"
            strokeWidth="2.4"
          />
          <circle cx={pivotX + 2} cy={pivotY} r="3.5" fill="#dc2626" />

          {/* Half-point angle arc from wheel face up to drill axis */}
          <path
            d={`M ${pivotX} ${pivotY - 36} A 36 36 0 0 1 ${(pivotX + 36 * Math.sin(kappaRad)).toFixed(1)} ${(pivotY - 36 * Math.cos(kappaRad)).toFixed(1)}`}
            fill="none"
            stroke="#1d4ed8"
            strokeWidth="1.5"
          />
          <text
            x={pivotX + 22}
            y={pivotY - 46}
            fontSize="10"
            fontFamily="monospace"
            fontWeight="700"
            fill="#1d4ed8"
          >
            κ = {result.halfPointAngleDeg}°
          </text>

          {/* Table tilt / method readout below */}
          <text x="622" y="196" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#0f172a">
            {input.grindMethod === 'four-facet-table'
              ? `Table Tilt: F1 ${result.tableTiltPrimaryDeg}° → F2 ${result.tableTiltSecondaryDeg}°`
              : input.grindMethod === 'inclined-v-block'
                ? `V-Block: δ=${result.vBlockElevationPrimaryDeg}° @ φ=${result.vBlockBaseSwingPrimaryDeg}°`
                : `Contact: +${fmtL(result.wheelContactHeightPrimaryMm, 1)} above center`}
          </text>
          <text x="622" y="211" textAnchor="middle" fontSize="8.8" fontFamily="monospace" fill="#475569">
            {input.grindMethod === 'four-facet-table'
              ? 'Keep cutting lip horizontal to rest'
              : input.grindMethod === 'inclined-v-block'
                ? `Secondary: δ=${result.vBlockElevationSecondaryDeg}° @ φ=${result.vBlockBaseSwingSecondaryDeg}°`
                : `Ø${fmtL(input.wheelDiaMm, 0)} wheel · hollow dip ${fmtL(result.wheelHollowSagittaMm, 2)}`}
          </text>
        </svg>
      </div>
    </div>
  );
};

export const DrillSharpeningPanel: React.FC<DrillSharpeningPanelProps> = ({
  unit,
  input,
  onChange,
  onReset,
}) => {
  const result = useMemo(() => calculateDrillSharpening(input, unit), [input, unit]);

  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 2)} in` : `${mm.toFixed(dec)} mm`;

  const diaDisplay =
    unit === 'in'
      ? Number((input.drillDiaMm / 25.4).toFixed(3))
      : Number(input.drillDiaMm.toFixed(2));

  const handleExportDxf = () => {
    const dxf = buildDrillSharpeningGaugeDxf(input, result);
    downloadBlob(
      dxf,
      `FormMetal-DrillGauge-${input.pointAngleDeg.toFixed(0)}deg.dxf`,
      'application/dxf'
    );
  };

  const handleExportPrintSheet = () => {
    const html = buildDrillSharpeningShopSheetHtml(input, result, unit);
    downloadBlob(
      html,
      `FormMetal-DrillSharpening-1to1-Gauge-${input.pointAngleDeg.toFixed(0)}deg.html`,
      'text/html;charset=utf-8'
    );
  };

  const methodOptions: Array<{ id: DrillGrindMethod; label: string; sub: string }> = [
    {
      id: 'four-facet-table',
      label: '4-Facet Tilting Table',
      sub: 'Best DIY precision (side wheel / belt platen)',
    },
    {
      id: 'inclined-v-block',
      label: 'Level Table V-Block',
      sub: 'Compound angle block on a flat horizontal rest',
    },
    {
      id: 'bench-wheel-periphery',
      label: 'Bench Wheel Periphery',
      sub: 'Conical hand grind on standard 6"/8" grinder',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Action Sub-bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5">
        <div className="text-xs text-slate-600">
          <span className="font-semibold text-slate-900">Drill Bit Sharpening Jig &amp; 1:1 Gauge</span>
          <span className="mx-2 text-slate-300">·</span>
          <span>Exact DIN 1412 point cone, 4-facet 3D chisel angle &amp; lip-symmetry diagnostics</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportDxf}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" />
            Export 1:1 Gauge DXF
          </button>
          <button
            type="button"
            onClick={handleExportPrintSheet}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            1:1 Printable Gauge &amp; Sheet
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
                Grind &amp; Jig Parameters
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

            {/* Material / Point Angle Presets */}
            <div className="space-y-1.5">
              <label
                htmlFor="sharpen-preset"
                className="block text-[11px] font-medium text-slate-600"
              >
                Material &amp; Point Geometry Preset
              </label>
              <select
                id="sharpen-preset"
                value={input.presetId}
                onChange={(e) => {
                  const found = DRILL_SHARPENING_PRESETS.find((p) => p.id === e.target.value);
                  if (found) {
                    onChange({ ...input, ...found.patch });
                  }
                }}
                className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {DRILL_SHARPENING_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 leading-snug">
                {DRILL_SHARPENING_PRESETS.find((p) => p.id === input.presetId)?.summary}
              </p>
            </div>

            {/* Grinding Jig Method */}
            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <div className="text-[11px] font-medium text-slate-600">Grinding Jig / Setup Method</div>
              <div className="grid grid-cols-1 gap-1.5">
                {methodOptions.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChange({ ...input, grindMethod: m.id })}
                    className={`px-2.5 py-2 text-left rounded-md border transition-colors cursor-pointer ${
                      input.grindMethod === m.id
                        ? 'bg-blue-50 border-blue-400 text-slate-900'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="text-xs font-semibold">{m.label}</div>
                    <div className="text-[10.5px] text-slate-500">{m.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Core Dimensions & Angles */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <label htmlFor="sharpen-dia" className="font-medium text-slate-600">
                    Drill Bit Diameter ({unit})
                  </label>
                  <span className="font-mono tabular-nums text-slate-500">
                    {fmtL(input.drillDiaMm, 2)}
                  </span>
                </div>
                <input
                  id="sharpen-dia"
                  type="number"
                  step={unit === 'in' ? '0.005' : '0.1'}
                  min={unit === 'in' ? 0.06 : 1.5}
                  max={unit === 'in' ? 2.0 : 50}
                  value={diaDisplay}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    if (!Number.isNaN(val) && val > 0) {
                      onChange({
                        ...input,
                        drillDiaMm: unit === 'in' ? val * 25.4 : val,
                      });
                    }
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <label htmlFor="sharpen-point-angle" className="font-medium text-slate-600">
                    Included Point Angle (2κ)
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-blue-700">
                    {input.pointAngleDeg.toFixed(0)}° (κ = {result.halfPointAngleDeg}°)
                  </span>
                </div>
                <input
                  id="sharpen-point-angle"
                  type="range"
                  min={60}
                  max={145}
                  step={1}
                  value={input.pointAngleDeg}
                  onChange={(e) =>
                    onChange({ ...input, pointAngleDeg: Number(e.target.value) })
                  }
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400">
                  <span>60°</span>
                  <span>90°</span>
                  <span>118°</span>
                  <span>135°</span>
                  <span>145°</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <label htmlFor="sharpen-alpha1" className="font-medium text-slate-600">
                      Primary α₁
                    </label>
                    <span className="font-mono tabular-nums text-slate-800">
                      {input.primaryReliefDeg}°
                    </span>
                  </div>
                  <input
                    id="sharpen-alpha1"
                    type="range"
                    min={6}
                    max={18}
                    step={0.5}
                    value={input.primaryReliefDeg}
                    onChange={(e) =>
                      onChange({ ...input, primaryReliefDeg: Number(e.target.value) })
                    }
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <label htmlFor="sharpen-alpha2" className="font-medium text-slate-600">
                      Secondary α₂
                    </label>
                    <span className="font-mono tabular-nums text-slate-800">
                      {input.secondaryReliefDeg}°
                    </span>
                  </div>
                  <input
                    id="sharpen-alpha2"
                    type="range"
                    min={18}
                    max={34}
                    step={1}
                    value={input.secondaryReliefDeg}
                    onChange={(e) =>
                      onChange({ ...input, secondaryReliefDeg: Number(e.target.value) })
                    }
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>
              </div>

              {input.grindMethod === 'bench-wheel-periphery' && (
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <label htmlFor="sharpen-wheel" className="font-medium text-slate-600">
                      Grinding Wheel OD
                    </label>
                    <span className="font-mono tabular-nums text-slate-800">
                      Ø{input.wheelDiaMm} mm ({(input.wheelDiaMm / 25.4).toFixed(0)}&Prime;)
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[150, 200, 250].map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => onChange({ ...input, wheelDiaMm: w })}
                        className={`py-1 text-xs font-mono rounded border cursor-pointer ${
                          input.wheelDiaMm === w
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {w} mm
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Zero-Rake Brass/Acrylic Dubbing Toggle */}
              <label className="flex items-start gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={input.zeroRakeDubbing}
                  onChange={(e) =>
                    onChange({ ...input, zeroRakeDubbing: e.target.checked })
                  }
                  className="mt-0.5 accent-blue-600 cursor-pointer"
                />
                <span className="text-xs text-slate-700 leading-snug">
                  <strong className="font-semibold text-slate-900">0° Zero-Rake Lip Dubbing</strong>
                  <span className="block text-[11px] text-slate-500">
                    Stone a flat land on lip face for brass, bronze, copper or acrylic
                  </span>
                </span>
              </label>

              {/* Lip Asymmetry Diagnostic Simulator */}
              <div className="pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <label htmlFor="sharpen-asym" className="font-medium text-slate-600">
                    Lip-Length Error Check (ΔL)
                  </label>
                  <span className="font-mono tabular-nums text-slate-800">
                    {fmtL(input.lipAsymmetryMm, 2)}
                  </span>
                </div>
                <input
                  id="sharpen-asym"
                  type="range"
                  min={0}
                  max={1.5}
                  step={0.05}
                  value={input.lipAsymmetryMm}
                  onChange={(e) =>
                    onChange({ ...input, lipAsymmetryMm: Number(e.target.value) })
                  }
                  className="w-full accent-amber-600 cursor-pointer"
                />
                <p className="text-[10.5px] text-slate-500 mt-0.5">
                  Slide above 0 to see how unequal lip lengths force the bit to cut oversize.
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Main Blueprint & Telemetry Stage */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-5">
          {/* 4-Column Precision KPI Strip */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500">Rest Swing Angle (to Wheel Face)</div>
              <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
                {result.halfPointAngleDeg.toFixed(1)}°
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                {result.wheelNormalSwingDeg.toFixed(1)}° off wheel normal
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500">
                {input.grindMethod === 'four-facet-table'
                  ? 'Tilting Table Angles (F1 / F2)'
                  : input.grindMethod === 'inclined-v-block'
                    ? 'V-Block Elevation (δ₁ / δ₂)'
                    : 'Wheel Height Above Center'}
              </div>
              <div className="text-2xl font-mono font-bold tabular-nums text-blue-700 mt-1">
                {input.grindMethod === 'four-facet-table'
                  ? `${result.tableTiltPrimaryDeg}° / ${result.tableTiltSecondaryDeg}°`
                  : input.grindMethod === 'inclined-v-block'
                    ? `${result.vBlockElevationPrimaryDeg}° / ${result.vBlockElevationSecondaryDeg}°`
                    : `+${fmtL(result.wheelContactHeightPrimaryMm, 1)}`}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                {input.grindMethod === 'inclined-v-block'
                  ? `Base swing φ = ${result.vBlockBaseSwingPrimaryDeg}° / ${result.vBlockBaseSwingSecondaryDeg}°`
                  : input.grindMethod === 'bench-wheel-periphery'
                    ? `On Ø${input.wheelDiaMm} mm wheel`
                    : `Primary land ≈ ${fmtL(result.primaryLandWidthMm, 1)}`}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500">4-Facet Chisel Edge Angle (ψ)</div>
              <div
                className={`text-2xl font-mono font-bold tabular-nums mt-1 ${
                  result.chiselStatus === 'ideal' ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {result.chiselEdgeAngleDeg.toFixed(1)}°
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                DIN 1412 target 120°–135° · L={fmtL(result.chiselEdgeLengthMm, 2)}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500">Lip Length &amp; Tip Height</div>
              <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
                {fmtL(result.cuttingLipLengthMm, 2)}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                Cone h = {fmtL(result.pointConeHeightMm, 2)} · Web {fmtL(result.webThicknessMm, 2)}
              </div>
            </div>
          </div>

          {/* Synchronized 3-View Engineering Blueprint */}
          <DrillSharpeningBlueprint input={input} result={result} unit={unit} />

          {/* Diagnostic Alerts */}
          {result.warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-lg p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-950">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                Shop Inspection Notes
              </div>
              <ul className="list-disc pl-5 space-y-1 text-xs text-amber-950">
                {result.warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Step-by-Step Grinding Sequence */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Wrench className="w-4 h-4 text-blue-600" />
                Workshop Grinding Sequence
              </h3>
              <span className="text-xs font-mono text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Quench HSS every 1–2 s
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {result.steps.map((s) => (
                <div key={s.step} className="bg-slate-50 border border-slate-200 rounded-md p-3">
                  <div className="text-xs font-semibold text-slate-900">{s.step}</div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{s.detail}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Troubleshooting Matrix */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-900">
              Drill Point Defect Diagnostics &amp; Quick Fixes
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/60 text-slate-600">
                    <th className="py-2 px-3 font-semibold">Shop Symptom</th>
                    <th className="py-2 px-3 font-semibold">Root Geometric Cause</th>
                    <th className="py-2 px-3 font-semibold">Corrective Grind</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {TROUBLESHOOTING_ROWS.map((row) => (
                    <tr key={row.symptom} className="hover:bg-slate-50/70">
                      <td className="py-2 px-3 font-medium text-slate-900">{row.symptom}</td>
                      <td className="py-2 px-3 text-slate-600">{row.cause}</td>
                      <td className="py-2 px-3 text-slate-800">{row.remedy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Verified Analytical Equations Drawer */}
          <EquationsVerifierDrawer
            title="Verified Drill Sharpening & 4-Facet Equations"
            subtitle="DIN 1412 point cone geometry, 3D intersecting-plane chisel angle & eccentric lip error"
            equations={result.equations}
          />
        </div>
      </div>
    </div>
  );
};
