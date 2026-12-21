import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  CircleDot,
  Download,
  Droplets,
  FileCode2,
  Gauge,
  Layers,
  Printer,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import {
  buildHydroformingBlankDxf,
  buildHydroformingShopSheetHtml,
  calculateCavityDieHydro,
  calculateExhaustConeHydro,
  calculatePillowDomeHydro,
  CAVITY_DIE_PRESETS,
  CavityDieHydroInput,
  CavityDieHydroResult,
  createDefaultCavityDieHydroInput,
  createDefaultExhaustConeHydroInput,
  createDefaultPillowDomeHydroInput,
  EXHAUST_CONE_HYDRO_PRESETS,
  ExhaustConeHydroInput,
  ExhaustConeHydroResult,
  HYDRO_MATERIALS,
  HYDRO_PUMP_PRESETS,
  HydroformingMode,
  HydroMaterialId,
  HydroPumpPresetId,
  PILLOW_DOME_PRESETS,
  PillowBackingType,
  PillowDomeHydroInput,
  PillowDomeHydroResult,
  PillowShapeType,
} from '../utils/hydroformingMath';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

export interface HydroformingWorkspaceState {
  mode: HydroformingMode;
  coneInput: ExhaustConeHydroInput;
  pillowInput: PillowDomeHydroInput;
  cavityInput: CavityDieHydroInput;
}

interface HydroformingWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  state: HydroformingWorkspaceState;
  onChange: (next: HydroformingWorkspaceState) => void;
  onReset: () => void;
}

const MM_PER_IN = 25.4;

function toDisplayLen(mm: number, unit: UnitSystem, decMm = 1): number {
  if (unit === 'in') return Number((mm / MM_PER_IN).toFixed(decMm + 2));
  return Number(mm.toFixed(decMm));
}

function fromDisplayLen(val: number, unit: UnitSystem): number {
  if (!Number.isFinite(val)) return 0;
  return unit === 'in' ? val * MM_PER_IN : val;
}

function fmtLen(mm: number, unit: UnitSystem, decMm = 1): string {
  if (unit === 'in') return `${(mm / MM_PER_IN).toFixed(decMm + 2)} in`;
  return `${mm.toFixed(decMm)} mm`;
}

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ============================================================================
// SVG 1: EXHAUST CONE / CURVED TUBE FLAT BLANK & INFLATION CROSS-SECTION
// ============================================================================

const ExhaustConeHydroBlueprint: React.FC<{
  input: ExhaustConeHydroInput;
  result: ExhaustConeHydroResult;
  unit: UnitSystem;
}> = ({ input, result, unit }) => {
  const W = 740;
  const H = 315;

  // Compute bounding box of flatBlankPts to fit cleanly in left viewport [24..430] × [50..270]
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of result.flatBlankPts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const bw = Math.max(1, maxX - minX);
  const bh = Math.max(1, maxY - minY);
  const scale = Math.min(360 / bw, 195 / bh);
  const offX = 225 - ((minX + maxX) / 2) * scale;
  const offY = 168 + ((minY + maxY) / 2) * scale;

  const polyStr = result.flatBlankPts
    .map((p) => `${(offX + p.x * scale).toFixed(1)},${(offY - p.y * scale).toFixed(1)}`)
    .join(' ');

  // Right pane: Flat -> Lemon -> Round cross-section progression + pressure scale
  const barMax = Math.max(result.burstLimitBar, result.fullFormBar, result.pump.maxBar, 100) * 1.12;
  const barX = (val: number) => 468 + Math.min(246, (val / barMax) * 246);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto bg-slate-50 border border-slate-200 rounded-md"
      role="img"
      aria-label="Hydroformed exhaust cone flat blank and pressure window diagram"
    >
      <defs>
        <pattern id="hydroGrid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e2e8f0" strokeWidth="0.6" />
        </pattern>
      </defs>
      <rect x="0" y="0" width={W} height={H} fill="url(#hydroGrid)" />
      <line x1="448" y1="14" x2="448" y2={H - 14} stroke="#cbd5e1" strokeWidth="1" strokeDasharray="4 4" />

      {/* Left Pane Header */}
      <text x="16" y="22" fontSize="11" fontWeight="700" fill="#0f172a">
        2-SHEET FLAT BLANK (CUT 2× &amp; TIG PERIMETER)
      </text>
      <text x="16" y="36" fontSize="9.5" fontFamily="monospace" fill="#475569">
        W₁ = {fmtLen(result.smallBlankTotalWidthMm, unit, 1)} (for Ø{fmtLen(input.smallDiaMm, unit, 0)}) → W₂ = {fmtLen(result.largeBlankTotalWidthMm, unit, 1)} (for Ø{fmtLen(input.largeDiaMm, unit, 0)})
      </text>

      {/* Flat Blank Silhouette */}
      <polygon
        points={polyStr}
        fill="#3b82f6"
        fillOpacity="0.14"
        stroke="#0f172a"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />

      {/* TIG Perimeter Weld Callout */}
      <text x="16" y={H - 12} fontSize="9.5" fontFamily="monospace" fill="#334155">
        Width pull-in: −{fmtLen(result.smallPullInMm, unit, 1)} (small) / −{fmtLen(result.largePullInMm, unit, 1)} (large) · Fill {result.internalVolumeMl} mL water
      </text>

      {/* Right Pane: Inflation Cross-Section Progression */}
      <text x="466" y="22" fontSize="11" fontWeight="700" fill="#0f172a">
        CROSS-SECTION PULL-IN (π/2 RULE)
      </text>

      {/* Stage 1: Flat 2-sheet sandwich */}
      <g transform="translate(590, 62)">
        <line x1="-68" y1="-2" x2="68" y2="-2" stroke="#64748b" strokeWidth="2" />
        <line x1="-68" y1="2" x2="68" y2="2" stroke="#64748b" strokeWidth="2" />
        <circle cx="-68" cy="0" r="2.5" fill="#dc2626" />
        <circle cx="68" cy="0" r="2.5" fill="#dc2626" />
        <text x="0" y="-10" textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#475569">
          Flat Welded Width W = 1.571 × D
        </text>
      </g>

      {/* Stage 2: Inflated Round Circle (pulled inward!) */}
      <g transform="translate(590, 140)">
        {/* Ghost flat width reference */}
        <line x1="-68" y1="-48" x2="-68" y2="48" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 2" />
        <line x1="68" y1="-48" x2="68" y2="48" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 2" />
        {/* Inflated circle: radius = 68 / (π/2) = 43.3 */}
        <circle cx="0" cy="0" r="43" fill="#06b6d4" fillOpacity="0.16" stroke="#0f172a" strokeWidth="1.8" />
        <circle cx="-43" cy="0" r="2.5" fill="#dc2626" />
        <circle cx="43" cy="0" r="2.5" fill="#dc2626" />
        {/* Pull-in arrows */}
        <path d="M -66 0 L -48 0 M -52 -3 L -48 0 L -52 3" fill="none" stroke="#2563eb" strokeWidth="1.3" />
        <path d="M 66 0 L 48 0 M 52 -3 L 48 0 L 52 3" fill="none" stroke="#2563eb" strokeWidth="1.3" />
        <text x="0" y="3" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#0f172a">
          ØD Round
        </text>
        <text x="0" y="56" textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#2563eb">
          Edges pull inward 36.3% as seams open
        </text>
      </g>

      {/* Pressure Window Bar */}
      <text x="468" y="230" fontSize="10" fontWeight="700" fill="#0f172a">
        PRESSURE WINDOW (BAR)
      </text>
      <rect x="468" y="240" width="246" height="16" rx="3" fill="#e2e8f0" />
      {/* Safe forming band from yieldStart to burstLimit */}
      <rect
        x={barX(result.yieldStartBar)}
        y="240"
        width={Math.max(4, barX(result.burstLimitBar) - barX(result.yieldStartBar))}
        height="16"
        fill="#10b981"
        fillOpacity="0.35"
      />
      {/* Marker: Full Form */}
      <line
        x1={barX(result.fullFormBar)}
        y1="235"
        x2={barX(result.fullFormBar)}
        y2="261"
        stroke="#2563eb"
        strokeWidth="2.2"
      />
      {/* Marker: Burst Limit */}
      <line
        x1={barX(result.burstLimitBar)}
        y1="235"
        x2={barX(result.burstLimitBar)}
        y2="261"
        stroke="#dc2626"
        strokeWidth="2.2"
      />
      {/* Marker: Pump Max */}
      <polygon
        points={`${barX(result.pump.maxBar)},260 ${barX(result.pump.maxBar) - 4.5},268 ${barX(result.pump.maxBar) + 4.5},268`}
        fill="#0f172a"
      />

      <text x="468" y="282" fontSize="9" fontFamily="monospace" fill="#1d4ed8">
        Form {result.fullFormBar.toFixed(0)} bar
      </text>
      <text x="556" y="282" fontSize="9" fontFamily="monospace" fill="#dc2626">
        Burst {result.burstLimitBar.toFixed(0)} bar
      </text>
      <text x="646" y="282" fontSize="9" fontFamily="monospace" fill="#0f172a">
        Pump {result.pump.maxBar} bar
      </text>
    </svg>
  );
};

// ============================================================================
// SVG 2: PILLOW / DOME / BLISTER BULGE CROSS-SECTION
// ============================================================================

const PillowDomeHydroBlueprint: React.FC<{
  input: PillowDomeHydroInput;
  result: PillowDomeHydroResult;
  unit: UnitSystem;
}> = ({ input, result, unit }) => {
  const W = 740;
  const H = 295;
  const cx = 225;
  const cy = 158;
  const halfSpanPx = 148;
  const hRatio = Math.min(0.85, input.crownHeightMm / Math.max(result.effectiveSpanRadiusMm, 1));
  const crownPx = Math.max(14, halfSpanPx * hRatio);
  const freeTwo = input.backingType === 'free-two-sheet';

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto bg-slate-50 border border-slate-200 rounded-md"
      role="img"
      aria-label="Hydraulic bulge cross-section and apex thinning diagram"
    >
      <defs>
        <pattern id="pillowGrid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e2e8f0" strokeWidth="0.6" />
        </pattern>
      </defs>
      <rect x="0" y="0" width={W} height={H} fill="url(#pillowGrid)" />
      <line x1="435" y1="14" x2="435" y2={H - 14} stroke="#cbd5e1" strokeWidth="1" strokeDasharray="4 4" />

      <text x="16" y="22" fontSize="11" fontWeight="700" fill="#0f172a">
        HYDRAULIC BULGE CROSS-SECTION ({freeTwo ? 'FREE 2-SHEET PILLOW' : 'FLAT BACKING PLATE'})
      </text>
      <text x="16" y="36" fontSize="9.5" fontFamily="monospace" fill="#475569">
        Crown h = {fmtLen(input.crownHeightMm, unit, 1)} · Total Inflated {fmtLen(result.totalInflatedThicknessMm, unit, 1)} · R_s = {fmtLen(result.sphericalRadiusMm, unit, 1)}
      </text>

      {/* Rigid Backing Plate if selected */}
      {!freeTwo && (
        <rect
          x={cx - halfSpanPx - 22}
          y={cy + 2}
          width={halfSpanPx * 2 + 44}
          height="20"
          fill="#cbd5e1"
          stroke="#475569"
          strokeWidth="1.2"
        />
      )}

      {/* Inflated Dome Fill */}
      <path
        d={
          freeTwo
            ? `M ${cx - halfSpanPx} ${cy} Q ${cx} ${cy - crownPx * 1.45} ${cx + halfSpanPx} ${cy} Q ${cx} ${cy + crownPx * 1.45} ${cx - halfSpanPx} ${cy} Z`
            : `M ${cx - halfSpanPx} ${cy} Q ${cx} ${cy - crownPx * 1.45} ${cx + halfSpanPx} ${cy} L ${cx - halfSpanPx} ${cy} Z`
        }
        fill="#06b6d4"
        fillOpacity="0.18"
        stroke="#0f172a"
        strokeWidth="2"
      />

      {/* Original flat sheet dashed reference */}
      <line
        x1={cx - halfSpanPx}
        y1={cy}
        x2={cx + halfSpanPx}
        y2={cy}
        stroke="#94a3b8"
        strokeWidth="1"
        strokeDasharray="4 3"
      />

      {/* Perimeter TIG weld markers */}
      <circle cx={cx - halfSpanPx} cy={cy} r="3.5" fill="#dc2626" />
      <circle cx={cx + halfSpanPx} cy={cy} r="3.5" fill="#dc2626" />

      {/* Crown height vertical dimension arrow */}
      <line
        x1={cx}
        y1={cy}
        x2={cx}
        y2={cy - crownPx * 0.72}
        stroke="#2563eb"
        strokeWidth="1.4"
      />
      <text x={cx + 6} y={cy - crownPx * 0.35} fontSize="10" fontFamily="monospace" fontWeight="700" fill="#1d4ed8">
        h = {fmtLen(input.crownHeightMm, unit, 1)}
      </text>

      {/* Thinned Apex Callout */}
      <text x={cx} y={cy - crownPx * 0.72 - 12} textAnchor="middle" fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#0f172a">
        Apex t = {fmtLen(result.apexThicknessMm, unit, 2)} (−{result.wallThinningPct.toFixed(1)}%)
      </text>

      {/* Right Pane: Stretch & Force Telemetry */}
      <text x="454" y="22" fontSize="11" fontWeight="700" fill="#0f172a">
        HILL BULGE STRETCH &amp; PRESSURE AUDIT
      </text>

      {/* Strain Bar */}
      <text x="454" y="54" fontSize="10" fontWeight="600" fill="#334155">
        Equibiaxial Apex Stretch vs. Alloy Elongation ({result.material.elongationPct}%)
      </text>
      <rect x="454" y="62" width="260" height="16" rx="3" fill="#e2e8f0" />
      <rect
        x="454"
        y="62"
        width={Math.min(260, (result.apexStretchStrainPct / Math.max(1, result.material.elongationPct)) * 260)}
        height="16"
        rx="3"
        fill={
          result.strainStatus === 'fracture-risk'
            ? '#dc2626'
            : result.strainStatus === 'caution'
              ? '#f59e0b'
              : '#10b981'
        }
      />
      <text x="454" y="92" fontSize="9.5" fontFamily="monospace" fill="#334155">
        Apex Stretch: {result.apexStretchStrainPct.toFixed(1)}% · Wall Thinning: −{result.wallThinningPct.toFixed(1)}%
      </text>

      {/* Pressure Readout Box */}
      <rect x="454" y="114" width="260" height="72" rx="5" fill="#ffffff" stroke="#e2e8f0" />
      <text x="466" y="134" fontSize="9.5" fontFamily="monospace" fill="#475569">
        Form Pressure: <tspan fontWeight="700" fill="#1d4ed8">{result.formPressureBar.toFixed(1)} bar</tspan> ({result.formPressurePsi} psi)
      </text>
      <text x="466" y="154" fontSize="9.5" fontFamily="monospace" fill="#475569">
        Weld Burst Est: <tspan fontWeight="700" fill="#dc2626">{result.burstPressureBar.toFixed(1)} bar</tspan> ({result.burstPressurePsi} psi)
      </text>
      <text x="466" y="174" fontSize="9.5" fontFamily="monospace" fill="#475569">
        Your Pump Max: <tspan fontWeight="700" fill="#0f172a">{result.pump.maxBar} bar</tspan> ({result.pumpFits ? 'OK' : 'SHORT'})
      </text>

      {/* Clamping Force Box */}
      <rect x="454" y="200" width="260" height="62" rx="5" fill="#ffffff" stroke="#e2e8f0" />
      <text x="466" y="220" fontSize="9.5" fontWeight="700" fill="#0f172a">
        Hydraulic Separating Load
      </text>
      <text x="466" y="238" fontSize="11" fontFamily="monospace" fontWeight="700" fill="#0f172a">
        {result.backingClampForceTonnes.toFixed(1)} metric tonnes
      </text>
      <text x="466" y="254" fontSize="9" fontFamily="monospace" fill="#64748b">
        Water fill: ~{result.internalVolumeMl} mL (zero air!)
      </text>
    </svg>
  );
};

// ============================================================================
// SVG 3: FEMALE DIE-CAVITY CORNER PRESSURE CURVE (P vs Corner Radius r_c)
// ============================================================================

const CavityDieHydroBlueprint: React.FC<{
  input: CavityDieHydroInput;
  result: CavityDieHydroResult;
  unit: UnitSystem;
}> = ({ input, result, unit }) => {
  const W = 740;
  const H = 295;

  // Right chart: Hyperbolic curve P(r) = 10 * t * sigma_f / (r + t/2) for r in [2..30 mm]
  const gx0 = 375;
  const gy0 = 242;
  const gw = 330;
  const gh = 185;
  const rMinPlot = 2;
  const rMaxPlot = 30;
  const flowStress = (result.material.yieldMPa + result.material.utsMPa) / 2;
  const pMaxPlot = Math.max(result.pump.maxBar * 1.25, result.cornerPressureBar * 1.2, 400);

  const mapR = (r: number) => gx0 + ((r - rMinPlot) / (rMaxPlot - rMinPlot)) * gw;
  const mapP = (p: number) => gy0 - Math.min(1, p / pMaxPlot) * gh;

  const curvePts: string[] = [];
  for (let i = 0; i <= 40; i++) {
    const r = rMinPlot + (i / 40) * (rMaxPlot - rMinPlot);
    const pBar = (10 * input.thicknessMm * flowStress) / (r + input.thicknessMm / 2);
    if (pBar <= pMaxPlot) {
      curvePts.push(`${mapR(r).toFixed(1)},${mapP(pBar).toFixed(1)}`);
    }
  }

  const targetRClamped = Math.max(rMinPlot, Math.min(rMaxPlot, input.targetCornerRadiusMm));
  const ptX = mapR(targetRClamped);
  const ptY = mapP(result.cornerPressureBar);
  const pumpY = mapP(result.pump.maxBar);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto bg-slate-50 border border-slate-200 rounded-md"
      role="img"
      aria-label="Female cavity die cross-section and corner radius pressure curve"
    >
      <defs>
        <pattern id="cavGrid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e2e8f0" strokeWidth="0.6" />
        </pattern>
      </defs>
      <rect x="0" y="0" width={W} height={H} fill="url(#cavGrid)" />
      <line x1="330" y1="14" x2="330" y2={H - 14} stroke="#cbd5e1" strokeWidth="1" strokeDasharray="4 4" />

      {/* Left Pane: Cavity Die Cross-Section */}
      <text x="16" y="22" fontSize="11" fontWeight="700" fill="#0f172a">
        FLUID-CELL / CAVITY DIE SECTION
      </text>
      <text x="16" y="36" fontSize="9.5" fontFamily="monospace" fill="#475569">
        Clamp Load (1.25×): {result.recommendedClampTonnes.toFixed(1)} t ({result.recommendedM12BoltCount}× M12 10.9)
      </text>

      {/* Upper Pressure Plate */}
      <rect x="36" y="66" width="258" height="32" fill="#cbd5e1" stroke="#334155" strokeWidth="1.4" />
      <text x="165" y="86" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1e293b">
        TOP SEAL PLATE &amp; WATER PORT
      </text>

      {/* Pressurized Fluid Chamber + Formed Sheet */}
      <path
        d="M 80 104 L 80 170 Q 80 192 102 192 L 228 192 Q 250 192 250 170 L 250 104 Z"
        fill="#06b6d4"
        fillOpacity="0.22"
      />
      <path
        d="M 42 104 L 80 104 L 80 170 Q 80 192 102 192 L 228 192 Q 250 192 250 170 L 250 104 L 288 104"
        fill="none"
        stroke="#2563eb"
        strokeWidth="3"
      />

      {/* Female Lower Die Block */}
      <path
        d="M 36 108 L 76 108 L 76 172 Q 76 196 100 196 L 230 196 Q 254 196 254 172 L 254 108 L 294 108 L 294 236 L 36 236 Z"
        fill="#94a3b8"
        fillOpacity="0.4"
        stroke="#334155"
        strokeWidth="1.4"
      />

      {/* Perimeter Clamping Bolts */}
      <line x1="56" y1="54" x2="56" y2="246" stroke="#0f172a" strokeWidth="4" strokeDasharray="8 3" />
      <line x1="274" y1="54" x2="274" y2="246" stroke="#0f172a" strokeWidth="4" strokeDasharray="8 3" />

      {/* Corner Radius Callout */}
      <circle cx="102" cy="170" r="22" fill="none" stroke="#dc2626" strokeWidth="1.1" strokeDasharray="3 2" />
      <text x="165" y="148" textAnchor="middle" fontSize="10" fontFamily="monospace" fontWeight="700" fill="#0e7490">
        {result.cornerPressureBar.toFixed(0)} bar Water / Oil
      </text>
      <text x="165" y="218" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fill="#0f172a">
        Target Corner R{fmtLen(input.targetCornerRadiusMm, unit, 1)} · Min at Pump R{fmtLen(result.achievableMinRadiusMm, unit, 1)}
      </text>

      {/* Right Pane: Hyperbolic Curve P(r) */}
      <text x="352" y="22" fontSize="11" fontWeight="700" fill="#0f172a">
        CORNER CALIBRATION PRESSURE VS. RADIUS (r_c)
      </text>
      <text x="352" y="36" fontSize="9.5" fontFamily="monospace" fill="#475569">
        Halving corner radius roughly doubles required pressure (P ∝ 1 / r_c)
      </text>

      {/* Axes */}
      <line x1={gx0} y1={gy0 - gh} x2={gx0} y2={gy0} stroke="#475569" strokeWidth="1.2" />
      <line x1={gx0} y1={gy0} x2={gx0 + gw} y2={gy0} stroke="#475569" strokeWidth="1.2" />

      {/* Pump Max Horizontal Line */}
      <line
        x1={gx0}
        y1={pumpY}
        x2={gx0 + gw}
        y2={pumpY}
        stroke="#059669"
        strokeWidth="1.4"
        strokeDasharray="5 3"
      />
      <text x={gx0 + gw - 4} y={pumpY - 5} textAnchor="end" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#047857">
        Pump Max: {result.pump.maxBar} bar
      </text>

      {/* Hyperbolic Curve */}
      {curvePts.length > 1 && (
        <polyline
          points={curvePts.join(' ')}
          fill="none"
          stroke="#2563eb"
          strokeWidth="2.2"
        />
      )}

      {/* Active Target Marker */}
      <circle
        cx={ptX}
        cy={ptY}
        r="5"
        fill={result.pumpMeetsRadius ? '#10b981' : '#dc2626'}
        stroke="#ffffff"
        strokeWidth="1.5"
      />
      <text
        x={Math.min(gx0 + gw - 70, ptX + 8)}
        y={Math.max(gy0 - gh + 14, ptY - 6)}
        fontSize="9.5"
        fontFamily="monospace"
        fontWeight="700"
        fill={result.pumpMeetsRadius ? '#047857' : '#b91c1c'}
      >
        R{input.targetCornerRadiusMm.toFixed(0)} → {result.cornerPressureBar.toFixed(0)} bar
      </text>

      {/* Axis Tick Labels */}
      <text x={gx0} y={gy0 + 15} fontSize="9" fontFamily="monospace" fill="#475569">
        2 mm
      </text>
      <text x={gx0 + gw / 2} y={gy0 + 15} textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#475569">
        16 mm (Corner Radius r_c)
      </text>
      <text x={gx0 + gw} y={gy0 + 15} textAnchor="end" fontSize="9" fontFamily="monospace" fill="#475569">
        30 mm
      </text>
      <text x={gx0 - 6} y={gy0 - gh + 8} textAnchor="end" fontSize="8.5" fontFamily="monospace" fill="#475569">
        {Math.round(pMaxPlot)}b
      </text>
      <text x={gx0 - 6} y={gy0} textAnchor="end" fontSize="8.5" fontFamily="monospace" fill="#475569">
        0
      </text>
    </svg>
  );
};

// ============================================================================
// MAIN HYDROFORMING WORKSPACE
// ============================================================================

export const HydroformingWorkspace: React.FC<HydroformingWorkspaceProps> = ({
  unit,
  onUnitChange,
  state,
  onChange,
  onReset,
}) => {
  const mode = state.mode ?? 'exhaust-cone';
  const coneInput = state.coneInput ?? createDefaultExhaustConeHydroInput();
  const pillowInput = state.pillowInput ?? createDefaultPillowDomeHydroInput();
  const cavityInput = state.cavityInput ?? createDefaultCavityDieHydroInput();

  const coneRes = useMemo(() => calculateExhaustConeHydro(coneInput, unit), [coneInput, unit]);
  const pillowRes = useMemo(() => calculatePillowDomeHydro(pillowInput, unit), [pillowInput, unit]);
  const cavityRes = useMemo(() => calculateCavityDieHydro(cavityInput, unit), [cavityInput, unit]);

  const patchCone = (patch: Partial<ExhaustConeHydroInput>) =>
    onChange({ ...state, coneInput: { ...coneInput, ...patch } });
  const patchPillow = (patch: Partial<PillowDomeHydroInput>) =>
    onChange({ ...state, pillowInput: { ...pillowInput, ...patch } });
  const patchCavity = (patch: Partial<CavityDieHydroInput>) =>
    onChange({ ...state, cavityInput: { ...cavityInput, ...patch } });

  const handleDownloadDxf = () => {
    const dxf = buildHydroformingBlankDxf(mode, coneInput, coneRes, pillowInput);
    const slug =
      mode === 'exhaust-cone'
        ? `cone-${Math.round(coneInput.smallDiaMm)}to${Math.round(coneInput.largeDiaMm)}mm`
        : `pillow-${pillowInput.shapeType}-${Math.round(pillowInput.spanWidthMm)}mm`;
    triggerDownload(`formmetal-hydro-${slug}.dxf`, dxf, 'application/dxf');
  };

  const handleDownloadShopSheet = () => {
    const html = buildHydroformingShopSheetHtml(
      mode,
      coneInput,
      coneRes,
      pillowInput,
      pillowRes,
      cavityInput,
      cavityRes,
      unit
    );
    triggerDownload(`formmetal-hydroforming-${mode}.html`, html, 'text/html;charset=utf-8');
  };

  const unitLabel = unit === 'in' ? 'in' : 'mm';

  return (
    <div className="space-y-4">
      {/* Header Command Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">
              DIY Hydroforming &amp; Pillow-Forming
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              2-Sheet Exhaust Cones (π/2 Pull-In) · Inflated Domes, Blisters &amp; Stars (Hill Thinning) · Cavity Die Corner Calibration
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => onUnitChange('mm')}
                className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                  unit === 'mm'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                mm
              </button>
              <button
                type="button"
                onClick={() => onUnitChange('in')}
                className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                  unit === 'in'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                in
              </button>
            </div>

            {mode !== 'cavity-die' && (
              <button
                type="button"
                onClick={handleDownloadDxf}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5" />
                Export Blank DXF
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadShopSheet}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200/80 border border-slate-300 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Shop Sheet (HTML)
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>

            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        {/* Mode Switcher + Presets */}
        <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => onChange({ ...state, mode: 'exhaust-cone' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-medium transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'exhaust-cone'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Droplets className="w-3.5 h-3.5" />
              1. Exhaust Cones &amp; Tubes
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...state, mode: 'pillow-dome' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-medium transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'pillow-dome'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CircleDot className="w-3.5 h-3.5" />
              2. Domes, Blisters &amp; Stars
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...state, mode: 'cavity-die' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-medium transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'cavity-die'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              3. Cavity Die &amp; Corners
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-500 mr-1">Presets:</span>
            {mode === 'exhaust-cone'
              ? EXHAUST_CONE_HYDRO_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => patchCone(p.patch)}
                    title={p.summary}
                    className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 hover:border-blue-200 rounded transition-colors cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))
              : mode === 'pillow-dome'
                ? PILLOW_DOME_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => patchPillow(p.patch)}
                      title={p.summary}
                      className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 hover:border-blue-200 rounded transition-colors cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))
                : CAVITY_DIE_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => patchCavity(p.patch)}
                      title={p.summary}
                      className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 hover:border-blue-200 rounded transition-colors cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))}
          </div>
        </div>
      </div>

      {/* ================================================================== */}
      {/* MODE 1: EXHAUST CONE & CURVED TUBE PILLOW HYDROFORMING              */}
      {/* ================================================================== */}
      {mode === 'exhaust-cone' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-4 space-y-4">
            <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Droplets className="w-3.5 h-3.5 text-blue-600" />
                  Inflated Tube / Cone Geometry
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Small End Ø D₁ ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(coneInput.smallDiaMm, unit, 1)}
                    onChange={(e) =>
                      patchCone({ smallDiaMm: fromDisplayLen(Number(e.target.value), unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Large End Ø D₂ ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(coneInput.largeDiaMm, unit, 1)}
                    onChange={(e) =>
                      patchCone({ largeDiaMm: fromDisplayLen(Number(e.target.value), unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Centerline Length ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(coneInput.centerlineLengthMm, unit, 1)}
                    onChange={(e) =>
                      patchCone({ centerlineLengthMm: fromDisplayLen(Number(e.target.value), unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Weld Flange / Side ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(coneInput.weldFlangeMm, unit, 1)}
                    onChange={(e) =>
                      patchCone({ weldFlangeMm: Math.max(0, fromDisplayLen(Number(e.target.value), unit)) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-medium text-slate-600">
                    Centerline Sweep Angle (Curved Chamber)
                  </label>
                  <span className="text-[11px] font-mono text-slate-800">
                    {coneInput.sweepAngleDeg.toFixed(0)}°
                    {coneRes.centerlineRadiusMm ? ` · R${fmtLen(coneRes.centerlineRadiusMm, unit, 0)}` : ' (Straight)'}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={90}
                  step={5}
                  value={coneInput.sweepAngleDeg}
                  onChange={(e) => patchCone({ sweepAngleDeg: Number(e.target.value) })}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5 text-blue-600" />
                  Alloy, Sheet Gauge &amp; Pump
                </h2>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Sheet Metal Alloy
                </label>
                <select
                  value={coneInput.materialId}
                  onChange={(e) => patchCone({ materialId: e.target.value as HydroMaterialId })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                >
                  {Object.values(HYDRO_MATERIALS).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} (σy {m.yieldMPa} / UTS {m.utsMPa} MPa)
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 mt-1">{coneRes.material.note}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Thickness t ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(coneInput.thicknessMm, unit, 2)}
                    onChange={(e) =>
                      patchCone({ thicknessMm: fromDisplayLen(Number(e.target.value), unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Pump Pressure (bar)
                  </label>
                  <input
                    type="number"
                    step={10}
                    value={coneInput.pumpMaxBar}
                    onChange={(e) =>
                      patchCone({ pumpId: 'custom-pump', pumpMaxBar: Number(e.target.value) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Shop Water / Hydraulic Pump Preset
                </label>
                <select
                  value={coneInput.pumpId}
                  onChange={(e) => {
                    const pid = e.target.value as HydroPumpPresetId;
                    patchCone({ pumpId: pid, pumpMaxBar: HYDRO_PUMP_PRESETS[pid].maxBar });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                >
                  {Object.values(HYDRO_PUMP_PRESETS).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </section>
          </div>

          <div className="lg:col-span-8 space-y-4">
            {coneRes.warnings.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1.5">
                {coneRes.warnings.map((w, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-amber-900">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500 font-medium">Flat Blank Widths (2×)</div>
                <div className="text-lg font-mono font-bold tabular-nums text-slate-900 mt-0.5">
                  {fmtLen(coneRes.smallBlankTotalWidthMm, unit, 1)} → {fmtLen(coneRes.largeBlankTotalWidthMm, unit, 1)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  π/2 pull-in included
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500 font-medium">Full-Round Pressure</div>
                <div className="text-xl font-mono font-bold tabular-nums text-blue-700 mt-0.5">
                  {coneRes.fullFormBar.toFixed(0)} bar
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {coneRes.fullFormPsi} psi (yield {coneRes.yieldStartBar.toFixed(0)}b)
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500 font-medium">Belly Burst Limit</div>
                <div
                  className={`text-xl font-mono font-bold tabular-nums mt-0.5 ${
                    coneRes.taperBurstConflict ? 'text-red-700' : 'text-slate-900'
                  }`}
                >
                  {coneRes.burstLimitBar.toFixed(0)} bar
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {coneRes.burstLimitPsi} psi (ηw={coneRes.material.weldEfficiency})
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500 font-medium">Pump &amp; Taper Verdict</div>
                <div
                  className={`text-xs font-bold mt-1 ${
                    coneRes.verdict === 'ideal'
                      ? 'text-emerald-700'
                      : coneRes.verdict === 'watch-pressure'
                        ? 'text-amber-700'
                        : 'text-red-700'
                  }`}
                >
                  {coneRes.verdictLabel}
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <ExhaustConeHydroBlueprint input={coneInput} result={coneRes} unit={unit} />
            </div>

            <EquationsVerifierDrawer
              title="Exhaust Cone Hydroforming Equations Verifier"
              subtitle="Exact π/2 circumference pull-in, thin-wall hoop yield/form pressure & TIG weld-derated burst limit"
              equations={coneRes.equations}
            />
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODE 2: DOMES, BLISTERS & INFLATED STARS (HILL BULGE THEORY)        */}
      {/* ================================================================== */}
      {mode === 'pillow-dome' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-4 space-y-4">
            <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <CircleDot className="w-3.5 h-3.5 text-blue-600" />
                  Pillow / Blister Geometry
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'circular-dome', label: 'Circular Dome' },
                    { id: 'oval-blister', label: 'Oval Blister' },
                    { id: 'square-pillow', label: 'Square Pillow' },
                    { id: 'star-pillow', label: '5-Pt Star Pillow' },
                  ] as Array<{ id: PillowShapeType; label: string }>
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => patchPillow({ shapeType: s.id })}
                    className={`py-1.5 px-2 text-xs font-semibold rounded border cursor-pointer ${
                      pillowInput.shapeType === s.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Backing Setup
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'free-two-sheet', label: 'Free 2-Sheet (2h)' },
                      { id: 'flat-backing-plate', label: 'Flat Backing Plate (h)' },
                    ] as Array<{ id: PillowBackingType; label: string }>
                  ).map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => patchPillow({ backingType: b.id })}
                      className={`py-1.5 px-2 text-[11px] font-semibold rounded border cursor-pointer ${
                        pillowInput.backingType === b.id
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    {pillowInput.shapeType === 'oval-blister' ? `Minor Width (${unitLabel})` : `Diameter / Width (${unitLabel})`}
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(pillowInput.spanWidthMm, unit, 1)}
                    onChange={(e) =>
                      patchPillow({ spanWidthMm: fromDisplayLen(Number(e.target.value), unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>
                {pillowInput.shapeType === 'oval-blister' && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Major Length ({unitLabel})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.005 : 0.1}
                      value={toDisplayLen(pillowInput.spanLengthMm, unit, 1)}
                      onChange={(e) =>
                        patchPillow({ spanLengthMm: fromDisplayLen(Number(e.target.value), unit) })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Crown Height h / Side ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(pillowInput.crownHeightMm, unit, 1)}
                    onChange={(e) =>
                      patchPillow({ crownHeightMm: fromDisplayLen(Number(e.target.value), unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-blue-600" />
                  Material &amp; Pump
                </h2>
              </div>

              <select
                value={pillowInput.materialId}
                onChange={(e) => patchPillow({ materialId: e.target.value as HydroMaterialId })}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
              >
                {Object.values(HYDRO_MATERIALS).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} (Elong {m.elongationPct}%)
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Sheet Thickness ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(pillowInput.thicknessMm, unit, 2)}
                    onChange={(e) =>
                      patchPillow({ thicknessMm: fromDisplayLen(Number(e.target.value), unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Pump Max (bar)
                  </label>
                  <input
                    type="number"
                    step={10}
                    value={pillowInput.pumpMaxBar}
                    onChange={(e) =>
                      patchPillow({ pumpId: 'custom-pump', pumpMaxBar: Number(e.target.value) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <select
                value={pillowInput.pumpId}
                onChange={(e) => {
                  const pid = e.target.value as HydroPumpPresetId;
                  patchPillow({ pumpId: pid, pumpMaxBar: HYDRO_PUMP_PRESETS[pid].maxBar });
                }}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
              >
                {Object.values(HYDRO_PUMP_PRESETS).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </section>
          </div>

          <div className="lg:col-span-8 space-y-4">
            {pillowRes.warnings.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1.5">
                {pillowRes.warnings.map((w, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-amber-900">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500 font-medium">Forming Pressure</div>
                <div className="text-xl font-mono font-bold tabular-nums text-blue-700 mt-0.5">
                  {pillowRes.formPressureBar.toFixed(1)} bar
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {pillowRes.formPressurePsi} psi (burst {pillowRes.burstPressureBar.toFixed(0)}b)
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500 font-medium">Apex Wall Thickness</div>
                <div className="text-xl font-mono font-bold tabular-nums text-slate-900 mt-0.5">
                  {fmtLen(pillowRes.apexThicknessMm, unit, 2)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  −{pillowRes.wallThinningPct.toFixed(1)}% thinning
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500 font-medium">Equibiaxial Stretch</div>
                <div
                  className={`text-xl font-mono font-bold tabular-nums mt-0.5 ${
                    pillowRes.strainStatus === 'fracture-risk'
                      ? 'text-red-700'
                      : pillowRes.strainStatus === 'caution'
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                  }`}
                >
                  {pillowRes.apexStretchStrainPct.toFixed(1)}%
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Alloy limit {pillowRes.material.elongationPct}%
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500 font-medium">Backing Clamp Load</div>
                <div className="text-xl font-mono font-bold tabular-nums text-slate-900 mt-0.5">
                  {pillowRes.backingClampForceTonnes.toFixed(1)} t
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Fill ~{pillowRes.internalVolumeMl} mL
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <PillowDomeHydroBlueprint input={pillowInput} result={pillowRes} unit={unit} />
            </div>

            <EquationsVerifierDrawer
              title="Hill Bulge-Test & Membrane Equations Verifier"
              subtitle="Exact clamped-diaphragm apex thinning, biaxial curvature pressure & separating load"
              equations={pillowRes.equations}
            />
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODE 3: FEMALE DIE-CAVITY CORNER CALIBRATION                        */}
      {/* ================================================================== */}
      {mode === 'cavity-die' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-4 space-y-4">
            <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Box className="w-3.5 h-3.5 text-blue-600" />
                  Cavity Die &amp; Corner Radius
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Cavity Width ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(cavityInput.cavityWidthMm, unit, 1)}
                    onChange={(e) =>
                      patchCavity({ cavityWidthMm: fromDisplayLen(Number(e.target.value), unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Cavity Length ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(cavityInput.cavityLengthMm, unit, 1)}
                    onChange={(e) =>
                      patchCavity({ cavityLengthMm: fromDisplayLen(Number(e.target.value), unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-medium text-slate-600">
                    Target Corner Radius r_c ({unitLabel})
                  </label>
                  <span className="text-[11px] font-mono font-semibold text-slate-800">
                    R{fmtLen(cavityInput.targetCornerRadiusMm, unit, 1)}
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={30}
                  step={0.1}
                  value={cavityInput.targetCornerRadiusMm}
                  onChange={(e) => patchCavity({ targetCornerRadiusMm: Number(e.target.value) })}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Sheet Alloy
                </label>
                <select
                  value={cavityInput.materialId}
                  onChange={(e) => patchCavity({ materialId: e.target.value as HydroMaterialId })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                >
                  {Object.values(HYDRO_MATERIALS).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Thickness t ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(cavityInput.thicknessMm, unit, 2)}
                    onChange={(e) =>
                      patchCavity({ thicknessMm: fromDisplayLen(Number(e.target.value), unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Clamp Press (Tonnes)
                  </label>
                  <input
                    type="number"
                    step={2}
                    value={cavityInput.clampPressTonnes}
                    onChange={(e) => patchCavity({ clampPressTonnes: Number(e.target.value) })}
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Pump Preset ({cavityInput.pumpMaxBar} bar)
                </label>
                <select
                  value={cavityInput.pumpId}
                  onChange={(e) => {
                    const pid = e.target.value as HydroPumpPresetId;
                    patchCavity({ pumpId: pid, pumpMaxBar: HYDRO_PUMP_PRESETS[pid].maxBar });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                >
                  {Object.values(HYDRO_PUMP_PRESETS).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </section>
          </div>

          <div className="lg:col-span-8 space-y-4">
            {cavityRes.warnings.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1.5">
                {cavityRes.warnings.map((w, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-amber-900">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500 font-medium">Corner Pressure</div>
                <div
                  className={`text-xl font-mono font-bold tabular-nums mt-0.5 ${
                    cavityRes.pumpMeetsRadius ? 'text-blue-700' : 'text-red-700'
                  }`}
                >
                  {cavityRes.cornerPressureBar.toFixed(0)} bar
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {cavityRes.cornerPressurePsi} psi
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500 font-medium">Min R at {cavityRes.pump.maxBar} bar</div>
                <div className="text-xl font-mono font-bold tabular-nums text-slate-900 mt-0.5">
                  R{fmtLen(cavityRes.achievableMinRadiusMm, unit, 1)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Target R{fmtLen(cavityInput.targetCornerRadiusMm, unit, 1)}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500 font-medium">Required Clamp (1.25×)</div>
                <div
                  className={`text-xl font-mono font-bold tabular-nums mt-0.5 ${
                    cavityRes.clampFitsPress ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {cavityRes.recommendedClampTonnes.toFixed(1)} t
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Net {cavityRes.separatingForceTonnes.toFixed(1)} t sep.
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500 font-medium">Bolted Flange Alt.</div>
                <div className="text-xl font-mono font-bold tabular-nums text-slate-900 mt-0.5">
                  {cavityRes.recommendedM12BoltCount}× M12
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Grade 10.9 perimeter
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <CavityDieHydroBlueprint input={cavityInput} result={cavityRes} unit={unit} />
            </div>

            <EquationsVerifierDrawer
              title="Cavity Die Corner Calibration Equations"
              subtitle="Koç corner calibration mechanics, pump radius inversion & hydrostatic clamping force"
              equations={cavityRes.equations}
            />
          </div>
        </div>
      )}

      {/* Mandatory Garage Hydroforming Safety & Liquid-Bleed Protocol */}
      <div className="bg-red-50/70 border border-red-200 rounded-lg p-4">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-red-900">
              Mandatory Shop Safety: Incompressible Liquid Only — Zero Trapped Air
            </h3>
            <p className="text-xs text-red-900/90 leading-relaxed">
              <strong>Never hydroform with compressed air or gas.</strong> Water and hydraulic oil are virtually incompressible—if a TIG weld pinholes, pressure drops immediately to zero with only a small jet of water. Fill the blank completely through the lowest fitting and bleed 100% of trapped air out of the highest point before connecting the pressure pump. Weld in a steel 1/8&quot; BSP or M10 boss, use a rated inline pressure gauge + bleed valve, and keep hands/eyes clear of potential high-pressure pinhole streams.
            </p>
          </div>
        </div>
      </div>

      {/* Quick Garage Workflow Checklist */}
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5 mb-2">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          DIY Garage Hydroforming Workflow
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-600">
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded">
            <div className="font-semibold text-slate-900 mb-0.5">1. Tack &amp; Full-Penetration TIG Seam</div>
            <p>Clamp both blanks tightly with zero gap. Tack every 20 mm, then run a continuous smooth autogenous TIG fusion bead—avoid undercut or sharp stop-craters where pinholes start.</p>
          </div>
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded">
            <div className="font-semibold text-slate-900 mb-0.5">2. Weld Fill Port + Bleed All Air</div>
            <p>Weld a 1/8&quot; BSP socket (pressure washer adapter) or M10 grease nipple near one end. Submerge or fill slowly from a funnel/hose while tapping the sheet until zero air bubbles remain.</p>
          </div>
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded">
            <div className="font-semibold text-slate-900 mb-0.5">3. Stage Pressure &amp; Tap Seams</div>
            <p>Bring pressure up gradually watching the gauge. Lightly tapping the outer weld crease with a wooden/rawhide mallet while under forming pressure helps pinched edges round out cleanly.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
