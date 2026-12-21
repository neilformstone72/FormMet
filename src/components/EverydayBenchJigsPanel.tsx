import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCode,
  Hammer,
  Printer,
  RotateCcw,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import {
  buildCornerTackJigDxf,
  buildCornerTackJigTemplateHtml,
  calculateCornerTackJig,
  calculateOutriggerStand,
  calculateSawSaddleGuide,
  calculateViceSoftJaws,
  CornerTackJigInput,
  CornerTackJigResult,
  createDefaultCornerTackJigInput,
  createDefaultOutriggerStandInput,
  createDefaultSawSaddleInput,
  createDefaultViceSoftJawsInput,
  EverydayBenchJigId,
  OutriggerStandInput,
  OutriggerStandResult,
  SawSaddleGuideInput,
  SawSaddleGuideResult,
  SawToolType,
  ViceFixtureMode,
  ViceSoftJawsInput,
  ViceSoftJawsResult,
} from '../utils/everydayBenchJigsMath';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

interface EverydayBenchJigsPanelProps {
  unit: UnitSystem;
}

const MM_PER_IN = 25.4;

function fmtLen(mm: number, unit: UnitSystem, decMm = 1): string {
  return unit === 'in'
    ? `${(mm / MM_PER_IN).toFixed(decMm >= 2 ? 3 : 2)} in (${mm.toFixed(decMm)} mm)`
    : `${mm.toFixed(decMm)} mm`;
}

function downloadFile(content: string, filename: string, mime: string) {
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
// LIVE SCHEMATIC SVGs FOR EACH BENCH JIG
// ============================================================================

const CornerTackSvg: React.FC<{ input: CornerTackJigInput; res: CornerTackJigResult }> = ({
  input,
  res,
}) => {
  const vb = 320;
  const pad = 42;
  const maxDim = Math.max(res.plateOverallWidthMm, res.plateOverallHeightMm);
  const scale = (vb - 2 * pad) / maxDim;
  const poly = res.plateContour
    .map((p) => `${(pad + p.x * scale).toFixed(1)},${(pad + p.y * scale).toFixed(1)}`)
    .join(' ');
  const fencePx = input.stockWidthMm * scale;
  const refPx = res.referenceCheckDistMm * scale;

  return (
    <svg viewBox="0 0 640 310" className="w-full h-auto block" role="img" aria-label="Corner Tack-Welding Jig Blueprint">
      <rect x={0} y={0} width={640} height={310} rx={8} fill="#ffffff" />
      <text x={18} y={20} fontSize={11} fontWeight={700} fill="#0f172a">
        1:1 BASEPLATE &amp; DATUM FENCE LAYOUT ({input.jointAngleMode === '45deg-mitre' ? '45° MITRE' : '90° SQUARE'})
      </text>

      {/* Left: L-plate top plan */}
      <polygon points={poly} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.8} />

      {/* Ghost tubes clamped inside fences */}
      <rect
        x={pad + 18}
        y={pad}
        width={res.plateOverallWidthMm * scale - 22}
        height={fencePx}
        fill="rgba(37, 99, 235, 0.14)"
        stroke="#2563eb"
        strokeWidth={1.2}
        strokeDasharray="4,3"
      />
      <rect
        x={pad}
        y={pad + 18}
        width={fencePx}
        height={res.plateOverallHeightMm * scale - 22}
        fill="rgba(37, 99, 235, 0.14)"
        stroke="#2563eb"
        strokeWidth={1.2}
        strokeDasharray="4,3"
      />

      {/* Holes & slots */}
      {res.holes.map((h, i) => (
        <circle
          key={i}
          cx={pad + h.x * scale}
          cy={pad + h.y * scale}
          r={Math.max(2.5, (h.diaMm / 2) * scale)}
          fill="#ffffff"
          stroke="#dc2626"
          strokeWidth={1.4}
        />
      ))}
      {res.slots.map((s, i) => (
        <rect
          key={i}
          x={pad + (s.x - s.w / 2) * scale}
          y={pad + s.y * scale}
          width={s.w * scale}
          height={s.h * scale}
          rx={(s.w / 2) * scale}
          fill="#ffffff"
          stroke="#2563eb"
          strokeWidth={1.2}
        />
      ))}

      {/* Diagonal verification line */}
      <line
        x1={pad + refPx}
        y1={pad}
        x2={pad}
        y2={pad + refPx}
        stroke="#059669"
        strokeWidth={1.4}
        strokeDasharray="5,3"
      />
      <text x={pad + refPx * 0.45} y={pad + refPx * 0.55} fontSize={10} fontWeight={700} fill="#047857">
        Diag = {res.diagonalCheckMm.toFixed(1)} mm
      </text>

      {/* Right panel callout specs */}
      <g transform="translate(328, 48)">
        <rect x={0} y={0} width={296} height={225} rx={6} fill="#f8fafc" stroke="#cbd5e1" />
        <text x={12} y={24} fontSize={11} fontWeight={700} fill="#0f172a">
          Fabrication Callouts
        </text>
        <text x={12} y={48} fontSize={9.6} fill="#334155">
          • Plate: {res.plateOverallWidthMm} × {res.plateOverallHeightMm} × {input.plateThicknessMm.toFixed(1)} mm steel
        </text>
        <text x={12} y={68} fontSize={9.6} fill="#334155">
          • Corner Weld Relief: Ø{input.weldReliefDiaMm} mm notch
        </text>
        <text x={12} y={88} fontSize={9.6} fill="#334155">
          • Fence Setback: {res.fenceSetbackMm.toFixed(2)} mm from datum
        </text>
        <text x={12} y={108} fontSize={9.6} fill="#334155">
          • Diag Check @ {res.referenceCheckDistMm} mm: {res.diagonalCheckMm.toFixed(2)} mm
        </text>
        <text x={12} y={128} fontSize={9.6} fill="#334155">
          • Clamping: {input.clampStyle === 'f-clamp-slots' ? '12 mm F-Clamp Slots' : 'Toggle-Clamp Pattern'}
        </text>
        <text x={12} y={148} fontSize={9.6} fill="#334155">
          • Plate Mass: {res.plateMassKg.toFixed(2)} kg
        </text>
        <text x={12} y={182} fontSize={9.5} fontWeight={600} fill="#1d4ed8">
          Blue dashed = {input.stockWidthMm}×{input.stockHeightMm} mm RHS / Angle
        </text>
        <text x={12} y={200} fontSize={9.5} fontWeight={600} fill="#dc2626">
          Red circles = Relief notch &amp; M8 fence holes
        </text>
      </g>
    </svg>
  );
};

const SawSaddleSvg: React.FC<{ input: SawSaddleGuideInput; res: SawSaddleGuideResult }> = ({
  input,
  res,
}) => (
  <svg viewBox="0 0 640 270" className="w-full h-auto block" role="img" aria-label="Hacksaw and Grinder Saddle Guide">
    <rect x={0} y={0} width={640} height={270} rx={8} fill="#ffffff" />
    <text x={18} y={20} fontSize={11} fontWeight={700} fill="#0f172a">
      U-SADDLE SAW / GRINDER GUIDE &amp; HALF-KERF LENGTH STOP
    </text>

    {/* Side elevation on left */}
    <g transform="translate(36, 52)">
      {/* Stock bar */}
      <rect x={0} y={42} width={300} height={64} fill="#dbeafe" stroke="#2563eb" strokeWidth={1.4} />
      {/* Saddle sleeve */}
      <rect x={36} y={24} width={160} height={92} rx={3} fill="rgba(226,232,240,0.85)" stroke="#0f172a" strokeWidth={2} />
      {/* Kerf guide slot */}
      {input.cutAngleDeg === 90 ? (
        <rect x={112} y={22} width={8} height={96} fill="#ffffff" stroke="#dc2626" strokeWidth={1.5} />
      ) : (
        <polygon points="100,22 108,22 146,118 138,118" fill="#ffffff" stroke="#dc2626" strokeWidth={1.5} />
      )}
      {/* Length stop rod & plate */}
      <line x1={196} y1={74} x2={288} y2={74} stroke="#0f172a" strokeWidth={3} />
      <rect x={282} y={36} width={10} height={76} fill="#64748b" stroke="#0f172a" strokeWidth={1.2} />
      {/* Stop dimension */}
      <line x1={116} y1={134} x2={282} y2={134} stroke="#059669" strokeWidth={1.5} />
      <text x={199} y={150} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#047857">
        Stop = {res.stopRodOffsetFromKerfMm.toFixed(2)} mm (Part + ½ Kerf)
      </text>
      <text x={116} y={14} textAnchor="middle" fontSize={10} fontWeight={700} fill="#dc2626">
        Slot {res.guideSlotWidthMm.toFixed(2)} mm ({input.cutAngleDeg}°)
      </text>
    </g>

    {/* Cross-section on right */}
    <g transform="translate(410, 55)">
      <text x={90} y={0} textAnchor="middle" fontSize={10} fontWeight={700} fill="#0f172a">
        End View (Saddle clamps in Vice)
      </text>
      <path d="M 35 20 L 145 20 L 145 140 L 127 140 L 127 38 L 53 38 L 53 140 L 35 140 Z" fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.8} />
      <rect x={56} y={42} width={68} height={96} fill="#dbeafe" stroke="#2563eb" strokeWidth={1.4} />
      <text x={90} y={94} textAnchor="middle" fontSize={10} fontWeight={700} fill="#1e3a8a">
        {input.targetStockWidthMm}×{input.targetStockHeightMm} mm
      </text>
      <text x={90} y={162} textAnchor="middle" fontSize={9.5} fill="#334155">
        Pocket {res.sleeveInnerWidthMm}×{res.sleeveInnerHeightMm} mm · {input.saddleWallThicknessMm.toFixed(1)} mm wall
      </text>
    </g>
  </svg>
);

const ViceSoftJawSvg: React.FC<{ input: ViceSoftJawsInput; res: ViceSoftJawsResult }> = ({
  input,
  res,
}) => (
  <svg viewBox="0 0 640 250" className="w-full h-auto block" role="img" aria-label="Vice Soft Jaw and Pipe V-Insert Schematic">
    <rect x={0} y={0} width={640} height={250} rx={8} fill="#ffffff" />
    <text x={18} y={20} fontSize={11} fontWeight={700} fill="#0f172a">
      {input.mode === 'folded-soft-jaws'
        ? `FOLDED SOFT JAW BLANK (${res.flatBlankWidthMm} × ${res.flatBlankHeightMm.toFixed(1)} mm)`
        : input.mode === 'pipe-v-jaws'
          ? `90° PIPE V-JAW PROFILE (Ø${res.minSafePipeOdMm}–Ø${res.maxSafePipeOdMm} mm)`
          : `COPPER WELD CHILL BLOCK (${input.viceJawWidthMm} × 45 × ${input.blockThicknessMm.toFixed(1)} mm)`}
    </text>

    {input.mode === 'folded-soft-jaws' && (
      <g transform="translate(40, 46)">
        {/* Flat pattern */}
        <rect x={0} y={10} width={280} height={135} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.8} />
        <line x1={0} y1={72} x2={280} y2={72} stroke="#dc2626" strokeWidth={1.4} strokeDasharray="6,4" />
        <line x1={0} y1={112} x2={280} y2={112} stroke="#dc2626" strokeWidth={1.4} strokeDasharray="6,4" />
        <text x={140} y={45} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#0f172a">
          Front Jaw Face ({input.viceJawHeightMm + 2} mm)
        </text>
        <text x={140} y={96} textAnchor="middle" fontSize={10} fill="#dc2626">
          Fold 1 @ {res.bendLine1Mm.toFixed(1)} mm · Fold 2 @ {res.bendLine2Mm.toFixed(1)} mm
        </text>
        <text x={140} y={164} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#1d4ed8">
          Cut Blank: {res.flatBlankWidthMm} × {res.flatBlankHeightMm.toFixed(2)} mm (K = 0.38)
        </text>

        {/* Side folded U profile */}
        <g transform="translate(360, 15)">
          <path d="M 30 110 L 30 15 L 105 15 L 105 55" fill="none" stroke="#0f172a" strokeWidth={8} strokeLinejoin="round" />
          <text x={68} y={136} textAnchor="middle" fontSize={10.5} fill="#334155">
            Side Folded Profile (clips over vice jaw)
          </text>
        </g>
      </g>
    )}

    {input.mode === 'pipe-v-jaws' && (
      <g transform="translate(90, 48)">
        <polygon points="0,0 130,0 130,60 85,60 85,95 130,95 130,155 0,155" fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.8} />
        <polygon points="130,60 85,77.5 130,95" fill="#ffffff" stroke="#dc2626" strokeWidth={1.5} />
        <circle cx={136} cy={77.5} r={34} fill="rgba(37,99,235,0.16)" stroke="#2563eb" strokeWidth={1.8} />
        <text x={250} y={48} fontSize={11} fontWeight={700} fill="#0f172a">
          90° V-Groove Depth: {res.vGrooveDepthMm.toFixed(1)} mm
        </text>
        <text x={250} y={70} fontSize={10.5} fill="#334155">
          Face Opening: {res.vGrooveTopOpeningMm.toFixed(1)} mm
        </text>
        <text x={250} y={92} fontSize={10.5} fill="#334155">
          Backing Wall: {res.remainingWallBehindApexMm.toFixed(1)} mm
        </text>
        <text x={250} y={114} fontSize={10.5} fontWeight={700} fill="#1d4ed8">
          Safe Tube Range: Ø{res.minSafePipeOdMm.toFixed(1)} – Ø{res.maxSafePipeOdMm.toFixed(1)} mm
        </text>
      </g>
    )}

    {input.mode === 'copper-weld-backers' && (
      <g transform="translate(36, 58)">
        <rect x={0} y={32} width={255} height={85} rx={4} fill="#fdba74" stroke="#9a3412" strokeWidth={2} />
        <text x={127.5} y={70} textAnchor="middle" fontSize={11} fontWeight={700} fill="#7c2d12">
          C11000 Copper Chill Block
        </text>
        <text x={127.5} y={88} textAnchor="middle" fontSize={10.5} fontWeight={600} fill="#7c2d12">
          {input.viceJawWidthMm} × 45 × {input.blockThicknessMm.toFixed(1)} mm
        </text>
        <text x={275} y={58} fontSize={11} fontWeight={700} fill="#0f172a">
          Heat Capacity: {res.copperHeatCapacityJPerK.toFixed(1)} J/K
        </text>
        <text x={275} y={80} fontSize={10} fill="#334155">
          Clamp behind plug welds or blown-out holes;
        </text>
        <text x={275} y={97} fontSize={10} fill="#334155">
          steel weld puddle freezes cleanly without
        </text>
        <text x={275} y={114} fontSize={10} fill="#334155">
          sticking to pure copper.
        </text>
      </g>
    )}
  </svg>
);

const OutriggerStandSvg: React.FC<{ input: OutriggerStandInput; res: OutriggerStandResult }> = ({
  input,
  res,
}) => (
  <svg viewBox="0 0 640 270" className="w-full h-auto block" role="img" aria-label="Bench-Height Outrigger Roller Stand">
    <rect x={0} y={0} width={640} height={270} rx={8} fill="#ffffff" />
    <text x={18} y={20} fontSize={11} fontWeight={700} fill="#0f172a">
      BENCH-HEIGHT TELESCOPING ROLLER STAND ({res.minHeightMm}–{res.maxHeightMm} mm · TARGET {input.viceJawFloorHeightMm} mm)
    </text>

    {/* Floor datum */}
    <line x1={30} y1={236} x2={340} y2={236} stroke="#64748b" strokeWidth={1.5} />

    {/* H-Base */}
    <rect x={95} y={222} width={160} height={14} rx={2} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.4} />
    {/* Outer column */}
    <rect x={162} y={115} width={26} height={107} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
    {/* Inner stem */}
    <rect x={166} y={64} width={18} height={70} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.4} />
    {/* Roller top */}
    <rect x={115} y={44} width={120} height={20} rx={6} fill="#3b82f6" stroke="#1e3a8a" strokeWidth={1.6} />
    {/* Vice shelf datum line */}
    <line x1={40} y1={44} x2={315} y2={44} stroke="#dc2626" strokeWidth={1.2} strokeDasharray="5,3" />
    <text x={45} y={38} fontSize={10} fontWeight={700} fill="#dc2626">
      Twin-Vice Jaw Level: {input.viceJawFloorHeightMm} mm
    </text>

    {/* Spec panel */}
    <g transform="translate(345, 48)">
      <rect x={0} y={0} width={275} height={192} rx={6} fill="#f8fafc" stroke="#cbd5e1" />
      <text x={14} y={24} fontSize={11} fontWeight={700} fill="#0f172a">
        Key Engineering Checks
      </text>
      <text x={14} y={48} fontSize={10.5} fill="#334155">
        • Height Range: {res.minHeightMm} – {res.maxHeightMm} mm
      </text>
      <text x={14} y={68} fontSize={10.5} fill="#334155">
        • Telescope Gap: {res.telescopeClearanceMm.toFixed(2)} mm total
      </text>
      <text x={14} y={88} fontSize={10.5} fill="#334155">
        • Outer Column Cut: {res.outerColumnCutLenMm} mm ({input.outerColumnSizeMm} mm RHS)
      </text>
      <text x={14} y={108} fontSize={10.5} fill="#334155">
        • Inner Stem Cut: {res.innerStemCutLenMm} mm ({input.innerStemSizeMm} mm RHS)
      </text>
      <text x={14} y={128} fontSize={10.5} fill="#334155">
        • Euler Buckling: {res.eulerBucklingLoadKN} kN (SF = {res.bucklingSafetyFactor}×)
      </text>
      <text x={14} y={148} fontSize={10.5} fill="#334155">
        • Tipping Angle: {res.tippingAngleDeg}° ({res.horizontalTipForceAtMaxLoadN} N pull limit)
      </text>
      <text x={14} y={172} fontSize={10} fontWeight={600} fill="#047857">
        Pin height holes every {res.pinHoleSpacingMm} mm + lock screws
      </text>
    </g>
  </svg>
);

// ============================================================================
// MAIN PANEL COMPONENT
// ============================================================================

export const EverydayBenchJigsPanel: React.FC<EverydayBenchJigsPanelProps> = ({ unit }) => {
  const [activeJig, setActiveJig] = useState<EverydayBenchJigId>('corner-tack-jig');

  const [cornerInput, setCornerInput] = useState<CornerTackJigInput>(
    createDefaultCornerTackJigInput
  );
  const [saddleInput, setSaddleInput] = useState<SawSaddleGuideInput>(
    createDefaultSawSaddleInput
  );
  const [viceInput, setViceInput] = useState<ViceSoftJawsInput>(
    createDefaultViceSoftJawsInput
  );
  const [standInput, setStandInput] = useState<OutriggerStandInput>(
    createDefaultOutriggerStandInput
  );

  const cornerRes = useMemo(() => calculateCornerTackJig(cornerInput, unit), [cornerInput, unit]);
  const saddleRes = useMemo(() => calculateSawSaddleGuide(saddleInput, unit), [saddleInput, unit]);
  const viceRes = useMemo(() => calculateViceSoftJaws(viceInput, unit), [viceInput, unit]);
  const standRes = useMemo(() => calculateOutriggerStand(standInput, unit), [standInput, unit]);

  const activeWarnings =
    activeJig === 'corner-tack-jig'
      ? cornerRes.warnings
      : activeJig === 'saw-saddle-guide'
        ? saddleRes.warnings
        : activeJig === 'vice-soft-jaws'
          ? viceRes.warnings
          : standRes.warnings;

  const activeSteps =
    activeJig === 'corner-tack-jig'
      ? cornerRes.buildSteps
      : activeJig === 'saw-saddle-guide'
        ? saddleRes.buildSteps
        : activeJig === 'vice-soft-jaws'
          ? viceRes.buildSteps
          : standRes.buildSteps;

  const activeEquations =
    activeJig === 'corner-tack-jig'
      ? cornerRes.equations
      : activeJig === 'saw-saddle-guide'
        ? saddleRes.equations
        : activeJig === 'vice-soft-jaws'
          ? viceRes.equations
          : standRes.equations;

  const resetActive = () => {
    if (activeJig === 'corner-tack-jig') setCornerInput(createDefaultCornerTackJigInput());
    else if (activeJig === 'saw-saddle-guide') setSaddleInput(createDefaultSawSaddleInput());
    else if (activeJig === 'vice-soft-jaws') setViceInput(createDefaultViceSoftJawsInput());
    else setStandInput(createDefaultOutriggerStandInput());
  };

  const tabs: Array<{ id: EverydayBenchJigId; label: string; sub: string }> = [
    { id: 'corner-tack-jig', label: '1. 90° / 45° Tack Corner Jig', sub: 'RHS & angle frames' },
    { id: 'saw-saddle-guide', label: '2. Saw / Grinder Saddle & Stop', sub: 'Repeatable cuts in vice' },
    { id: 'vice-soft-jaws', label: '3. Vice Soft Jaws & Copper Backer', sub: 'Jaw liners, V-jaws & chill' },
    { id: 'outrigger-stand', label: '4. Bench-Height Roller Stand', sub: 'Outrigger for long RHS' },
  ];

  return (
    <div className="space-y-4">
      {/* Header & Sub-Tab Switcher */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Hammer className="w-4 h-4 text-blue-600" />
              Everyday Bench Jigs &amp; Vice Fixtures (Daily Workshop Essentials)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Four high-frequency bench fixtures sized around your twin corner vices, 600 mm sheet folder, and box-section / angle-iron jobs.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {activeJig === 'corner-tack-jig' && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    downloadFile(
                      buildCornerTackJigTemplateHtml(cornerInput, cornerRes),
                      `corner-tack-jig-${cornerInput.stockWidthMm}mm-1to1.html`,
                      'text/html;charset=utf-8'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  1:1 Printable Plate Template
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadFile(
                      buildCornerTackJigDxf(cornerRes),
                      `corner-tack-jig-${cornerInput.stockWidthMm}mm.dxf`,
                      'application/dxf'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md cursor-pointer"
                >
                  <FileCode className="w-3.5 h-3.5" />
                  Export 1:1 DXF
                </button>
              </>
            )}
            <button
              type="button"
              onClick={resetActive}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {tabs.map((t) => {
            const active = activeJig === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveJig(t.id)}
                className={`p-2.5 text-left rounded-md border transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="text-xs font-bold">{t.label}</div>
                <div className={`text-[11px] ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                  {t.sub}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Inputs */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Fixture Dimensions
            </h3>

            {activeJig === 'corner-tack-jig' && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  {(['90deg', '45deg-mitre'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setCornerInput({ ...cornerInput, jointAngleMode: m })}
                      className={`py-1.5 px-2 text-xs font-semibold rounded border cursor-pointer ${
                        cornerInput.jointAngleMode === m
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {m === '90deg' ? '90° Square T/L' : '45° Mitre Corner'}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Stock Width (mm)</span>
                    <input
                      type="number"
                      min={12}
                      max={80}
                      step={1}
                      value={cornerInput.stockWidthMm}
                      onChange={(e) =>
                        setCornerInput({ ...cornerInput, stockWidthMm: Number(e.target.value) || 25 })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Stock Height (mm)</span>
                    <input
                      type="number"
                      min={12}
                      max={80}
                      step={1}
                      value={cornerInput.stockHeightMm}
                      onChange={(e) =>
                        setCornerInput({ ...cornerInput, stockHeightMm: Number(e.target.value) || 25 })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Plate Thick (mm)</span>
                    <input
                      type="number"
                      min={4}
                      max={16}
                      step={0.5}
                      value={cornerInput.plateThicknessMm}
                      onChange={(e) =>
                        setCornerInput({ ...cornerInput, plateThicknessMm: Number(e.target.value) || 6 })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Arm Length (mm)</span>
                    <input
                      type="number"
                      min={100}
                      max={350}
                      step={10}
                      value={cornerInput.armLengthMm}
                      onChange={(e) =>
                        setCornerInput({ ...cornerInput, armLengthMm: Number(e.target.value) || 180 })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Clamping Method</span>
                  <select
                    value={cornerInput.clampStyle}
                    onChange={(e) =>
                      setCornerInput({
                        ...cornerInput,
                        clampStyle: e.target.value as CornerTackJigInput['clampStyle'],
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  >
                    <option value="f-clamp-slots">Slotted Arms for F-Clamps / Mole Grips</option>
                    <option value="toggle-clamp-holes">Bolted Toggle-Clamp Mounting Pattern</option>
                  </select>
                </label>
              </>
            )}

            {activeJig === 'saw-saddle-guide' && (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Stock Width (mm)</span>
                    <input
                      type="number"
                      min={10}
                      max={80}
                      value={saddleInput.targetStockWidthMm}
                      onChange={(e) =>
                        setSaddleInput({ ...saddleInput, targetStockWidthMm: Number(e.target.value) || 25 })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Stock Height (mm)</span>
                    <input
                      type="number"
                      min={10}
                      max={80}
                      value={saddleInput.targetStockHeightMm}
                      onChange={(e) =>
                        setSaddleInput({ ...saddleInput, targetStockHeightMm: Number(e.target.value) || 25 })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Target Part Len (mm)</span>
                    <input
                      type="number"
                      min={10}
                      max={400}
                      step={0.5}
                      value={saddleInput.targetPartLengthMm}
                      onChange={(e) =>
                        setSaddleInput({ ...saddleInput, targetPartLengthMm: Number(e.target.value) || 60 })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Saddle Wall (mm)</span>
                    <input
                      type="number"
                      min={3}
                      max={10}
                      step={0.5}
                      value={saddleInput.saddleWallThicknessMm}
                      onChange={(e) =>
                        setSaddleInput({ ...saddleInput, saddleWallThicknessMm: Number(e.target.value) || 4 })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Cutting Tool</span>
                  <select
                    value={saddleInput.sawTool}
                    onChange={(e) =>
                      setSaddleInput({ ...saddleInput, sawTool: e.target.value as SawToolType })
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  >
                    <option value="hacksaw">Hand Hacksaw (1.15 mm kerf)</option>
                    <option value="grinder-1mm">4.5&quot; Angle Grinder — 1.0 mm Slitting Disc</option>
                    <option value="grinder-1.6mm">4.5&quot; Angle Grinder — 1.6 mm Cut-Off Disc</option>
                  </select>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {([90, 45] as const).map((ang) => (
                    <button
                      key={ang}
                      type="button"
                      onClick={() => setSaddleInput({ ...saddleInput, cutAngleDeg: ang })}
                      className={`py-1.5 text-xs font-semibold rounded border cursor-pointer ${
                        saddleInput.cutAngleDeg === ang
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {ang}° Cut Slot
                    </button>
                  ))}
                </div>
              </>
            )}

            {activeJig === 'vice-soft-jaws' && (
              <>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Vice Accessory Type</span>
                  <select
                    value={viceInput.mode}
                    onChange={(e) =>
                      setViceInput({ ...viceInput, mode: e.target.value as ViceFixtureMode })
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  >
                    <option value="folded-soft-jaws">Folded Soft Jaw Liners (600 mm Folder)</option>
                    <option value="pipe-v-jaws">90° Pipe / Stud V-Jaw Blocks</option>
                    <option value="copper-weld-backers">C11000 Copper Weld Chill Backer</option>
                  </select>
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Vice Jaw Width (mm)</span>
                    <input
                      type="number"
                      min={75}
                      max={200}
                      step={1}
                      value={viceInput.viceJawWidthMm}
                      onChange={(e) =>
                        setViceInput({ ...viceInput, viceJawWidthMm: Number(e.target.value) || 125 })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Jaw Height (mm)</span>
                    <input
                      type="number"
                      min={15}
                      max={45}
                      step={1}
                      value={viceInput.viceJawHeightMm}
                      onChange={(e) =>
                        setViceInput({ ...viceInput, viceJawHeightMm: Number(e.target.value) || 26 })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </label>
                  {viceInput.mode === 'folded-soft-jaws' ? (
                    <>
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-slate-700">Jaw Top Depth (mm)</span>
                        <input
                          type="number"
                          min={10}
                          max={35}
                          step={0.5}
                          value={viceInput.viceJawTopDepthMm}
                          onChange={(e) =>
                            setViceInput({ ...viceInput, viceJawTopDepthMm: Number(e.target.value) || 18 })
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-slate-700">Sheet Thick (mm)</span>
                        <input
                          type="number"
                          min={1.0}
                          max={4.0}
                          step={0.5}
                          value={viceInput.sheetThicknessMm}
                          onChange={(e) =>
                            setViceInput({ ...viceInput, sheetThicknessMm: Number(e.target.value) || 2.0 })
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                        />
                      </label>
                    </>
                  ) : (
                    <>
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-slate-700">Block Thick (mm)</span>
                        <input
                          type="number"
                          min={6}
                          max={25}
                          step={1}
                          value={viceInput.blockThicknessMm}
                          onChange={(e) =>
                            setViceInput({ ...viceInput, blockThicknessMm: Number(e.target.value) || 12 })
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                        />
                      </label>
                      {viceInput.mode === 'pipe-v-jaws' && (
                        <label className="block space-y-1">
                          <span className="text-xs font-medium text-slate-700">Max Pipe OD (mm)</span>
                          <input
                            type="number"
                            min={8}
                            max={60}
                            step={1}
                            value={viceInput.maxPipeOdMm}
                            onChange={(e) =>
                              setViceInput({ ...viceInput, maxPipeOdMm: Number(e.target.value) || 32 })
                            }
                            className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                          />
                        </label>
                      )}
                    </>
                  )}
                </div>
              </>
            )}

            {activeJig === 'outrigger-stand' && (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block space-y-1 col-span-2">
                    <span className="text-xs font-medium text-slate-700">
                      Floor-to-Vice-Jaw Shelf Height (mm)
                    </span>
                    <input
                      type="number"
                      min={600}
                      max={1300}
                      step={5}
                      value={standInput.viceJawFloorHeightMm}
                      onChange={(e) =>
                        setStandInput({
                          ...standInput,
                          viceJawFloorHeightMm: Number(e.target.value) || 920,
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono font-bold border border-slate-300 rounded"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Adjust Stroke (mm)</span>
                    <input
                      type="number"
                      min={40}
                      max={250}
                      step={10}
                      value={standInput.adjustStrokeMm}
                      onChange={(e) =>
                        setStandInput({ ...standInput, adjustStrokeMm: Number(e.target.value) || 100 })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Roller Width (mm)</span>
                    <input
                      type="number"
                      min={120}
                      max={450}
                      step={10}
                      value={standInput.rollerWidthMm}
                      onChange={(e) =>
                        setStandInput({ ...standInput, rollerWidthMm: Number(e.target.value) || 260 })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Outer RHS (mm)</span>
                    <input
                      type="number"
                      min={25}
                      max={70}
                      step={5}
                      value={standInput.outerColumnSizeMm}
                      onChange={(e) =>
                        setStandInput({
                          ...standInput,
                          outerColumnSizeMm: Number(e.target.value) || 40,
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Inner RHS (mm)</span>
                    <input
                      type="number"
                      min={16}
                      max={60}
                      step={5}
                      value={standInput.innerStemSizeMm}
                      onChange={(e) =>
                        setStandInput({ ...standInput, innerStemSizeMm: Number(e.target.value) || 30 })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </label>
                </div>
              </>
            )}
          </div>
        </aside>

        {/* Right Diagrams, Specs & Steps */}
        <section className="lg:col-span-8 space-y-4">
          {activeWarnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1.5">
              {activeWarnings.map((w, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-amber-900">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Visual Schematic */}
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            {activeJig === 'corner-tack-jig' && (
              <CornerTackSvg input={cornerInput} res={cornerRes} />
            )}
            {activeJig === 'saw-saddle-guide' && (
              <SawSaddleSvg input={saddleInput} res={saddleRes} />
            )}
            {activeJig === 'vice-soft-jaws' && (
              <ViceSoftJawSvg input={viceInput} res={viceRes} />
            )}
            {activeJig === 'outrigger-stand' && (
              <OutriggerStandSvg input={standInput} res={standRes} />
            )}
          </div>

          {/* Outrigger Stand Cut List */}
          {activeJig === 'outrigger-stand' && (
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Outrigger Roller Stand Cut List
                </span>
                <span className="text-xs text-emerald-700 font-semibold inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  SF {standRes.bucklingSafetyFactor.toFixed(1)}× Buckling Margin
                </span>
              </div>
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="text-left px-3 py-1.5 font-semibold">Part</th>
                    <th className="text-right px-3 py-1.5 font-semibold">Qty</th>
                    <th className="text-left px-3 py-1.5 font-semibold">Stock Profile</th>
                    <th className="text-right px-3 py-1.5 font-semibold">Cut Length</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {standRes.cutList.map((row, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-1.5 font-medium text-slate-900">{row.part}</td>
                      <td className="px-3 py-1.5 text-right font-mono">{row.qty}</td>
                      <td className="px-3 py-1.5 text-slate-600">{row.stock}</td>
                      <td className="px-3 py-1.5 text-right font-mono font-semibold text-blue-700">
                        {fmtLen(row.cutLenMm, unit, 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Build Steps */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Workshop Build &amp; Setup Steps
              </h3>
              {activeJig === 'corner-tack-jig' && (
                <button
                  type="button"
                  onClick={() =>
                    downloadFile(
                      buildCornerTackJigTemplateHtml(cornerInput, cornerRes),
                      `corner-tack-jig-${cornerInput.stockWidthMm}mm-1to1.html`,
                      'text/html;charset=utf-8'
                    )
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  1:1 Template
                </button>
              )}
            </div>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-700">
              {activeSteps.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
          </div>

          <EquationsVerifierDrawer equations={activeEquations} />
        </section>
      </div>
    </div>
  );
};
