import React from 'react';
import { ToolMakingInput, ToolMakingResult, UnitSystem } from '../types/engineering';
import { convertMassFromKg, massUnitLabel } from '../utils/units';
import { ExtendedToolBlueprintSVG } from './ToolMakingExtendedPanels';

export interface ToolMakingBlueprintViewProps {
  unit: UnitSystem;
  input: ToolMakingInput;
  result: ToolMakingResult;
  dec: number;
  smallDec: number;
}

export const ToolMakingBlueprintView: React.FC<ToolMakingBlueprintViewProps> = ({
  unit,
  input,
  result,
  dec,
  smallDec,
}) => {
  const toMm = unit === 'in' ? 25.4 : 1;

  if (result.extendedSummary) {
    return <ExtendedToolBlueprintSVG summary={result.extendedSummary} unit={unit} />;
  }

  if (input.toolId === 't-slot-clamps' && result.tslotSummary) {
    const ts = result.tslotSummary;
    const slotAMm = ts.slotThroatA * toMm;
    const slotBMm = ts.slotUndercutWidthB * toMm;
    const slotCMm = ts.slotLandHeightC * toMm;
    const slotHMm = ts.slotTotalDepthH * toMm;
    const nutNeckMm = ts.tnutNeckWidth * toMm;
    const nutWingMm = ts.tnutWingWidth * toMm;
    const nutWingHMm = ts.tnutWingHeight * toMm;
    const nutTotHMm = ts.tnutTotalHeight * toMm;

    const vbW = 760;
    const vbH = 340;
    const sc = Math.min(180 / Math.max(24, slotBMm * 1.9), 120 / Math.max(20, slotHMm * 1.4));
    const cx1 = 190;
    const deckY = 128;
    const aPx = slotAMm * sc;
    const bPx = slotBMm * sc;
    const cPx = slotCMm * sc;
    const hPx = slotHMm * sc;
    const padPx = Math.max(46, bPx * 0.72);

    const tblPath = [
      `M ${cx1 - bPx / 2 - padPx} ${deckY + hPx + 28}`,
      `L ${cx1 + bPx / 2 + padPx} ${deckY + hPx + 28}`,
      `L ${cx1 + bPx / 2 + padPx} ${deckY}`,
      `L ${cx1 + aPx / 2} ${deckY}`,
      `L ${cx1 + aPx / 2} ${deckY + cPx}`,
      `L ${cx1 + bPx / 2} ${deckY + cPx}`,
      `L ${cx1 + bPx / 2} ${deckY + hPx}`,
      `L ${cx1 - bPx / 2} ${deckY + hPx}`,
      `L ${cx1 - bPx / 2} ${deckY + cPx}`,
      `L ${cx1 - aPx / 2} ${deckY + cPx}`,
      `L ${cx1 - aPx / 2} ${deckY}`,
      `L ${cx1 - bPx / 2 - padPx} ${deckY}`,
      'Z',
    ].join(' ');

    const naPx = nutNeckMm * sc;
    const nbPx = nutWingMm * sc;
    const nBotY = deckY + hPx - 3;
    const nWingTopY = nBotY - nutWingHMm * sc;
    const nTopY = nBotY - nutTotHMm * sc;
    const nutPath = [
      `M ${cx1 - nbPx / 2} ${nBotY}`,
      `L ${cx1 + nbPx / 2} ${nBotY}`,
      `L ${cx1 + nbPx / 2} ${nWingTopY}`,
      `L ${cx1 + naPx / 2} ${nWingTopY}`,
      `L ${cx1 + naPx / 2} ${nTopY}`,
      `L ${cx1 - naPx / 2} ${nTopY}`,
      `L ${cx1 - naPx / 2} ${nWingTopY}`,
      `L ${cx1 - nbPx / 2} ${nWingTopY}`,
      'Z',
    ].join(' ');

    return (
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              T-Slot Undercut Clearance, T-Nut Fit &amp; Clamping Force Blueprint
            </h3>
            <p className="text-xs text-slate-500">
              Cross-Section: Table T-Slot vs. Machined T-Nut (left) · Elevation: Lever Arms &amp; Pull-Down Vector (right)
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-600">
            {ts.studThreadLabel} · FOS {ts.safetyFactorVsCut}× vs cut
          </span>
        </div>

        <svg
          viewBox={`0 0 ${vbW} ${vbH}`}
          className="w-full h-auto border border-slate-200 rounded bg-slate-50"
          role="img"
          aria-label="T-Slot Table Clamp and T-Nut Blueprint"
        >
          <line x1={380} y1={14} x2={380} y2={vbH - 14} stroke="#cbd5e1" strokeDasharray="4,3" />
          <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
            TABLE T-SLOT &amp; MACHINED T-NUT FIT
          </text>
          <path d={tblPath} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.6} />
          <path d={nutPath} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.7} />
          <line
            x1={cx1}
            y1={deckY - 22}
            x2={cx1}
            y2={deckY + hPx + 38}
            stroke="#2563eb"
            strokeDasharray="5,3"
          />
          <text x={24} y={deckY + hPx + 58} fontSize={10} fontFamily="monospace" fill="#1e293b">
            Slot a={ts.slotThroatA} · b={ts.slotUndercutWidthB} · c={ts.slotLandHeightC} · h={ts.slotTotalDepthH} {unit}
          </text>
          <text x={24} y={deckY + hPx + 74} fontSize={10} fontFamily="monospace" fill="#1d4ed8">
            T-Nut Neck={ts.tnutNeckWidth} · Wing={ts.tnutWingWidth} · H={ts.tnutTotalHeight} {unit}
          </text>
          <text x={24} y={deckY + hPx + 90} fontSize={10} fontFamily="monospace" fill="#475569">
            Top sits {unit === 'in' ? '0.040"' : '1.0 mm'} below deck · Bottom thread staked
          </text>

          {/* Right panel: Force Vector Side Elevation */}
          <text x={402} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
            CLAMPING FORCE &amp; PULL-DOWN GEOMETRY
          </text>
          {/* Table line */}
          <rect x={404} y={222} width={332} height={24} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.4} />
          {/* Clamp Body / Strap */}
          <rect x={426} y={172} width={132} height={28} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.4} />
          {/* Toe / V-Jaw biting awkward tapered part */}
          <polygon
            points="558,178 588,186 588,202 558,200"
            fill="#f59e0b"
            fillOpacity={0.65}
            stroke="#b45309"
            strokeWidth={1.5}
          />
          {/* Awkward Tapered / Round Workpiece */}
          <polygon
            points="588,222 666,222 652,158 594,166"
            fill="#94a3b8"
            fillOpacity={0.55}
            stroke="#0f172a"
            strokeWidth={1.5}
          />
          {/* Opposing Fixed Stop Dog */}
          <rect x={666} y={182} width={44} height={40} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.4} />
          {/* Stud */}
          <line x1={490} y1={144} x2={490} y2={244} stroke="#1d4ed8" strokeWidth={5} />
          {/* Force vectors */}
          <line x1={562} y1={188} x2={606} y2={194} stroke="#dc2626" strokeWidth={2.2} />
          <polygon points="606,194 597,189 598,199" fill="#dc2626" />
          <text x={556} y={150} fontSize={10} fontFamily="monospace" fontWeight={600} fill="#dc2626">
            Bite {ts.horizontalEdgeBiteKN} kN ({ts.downwardToeAngleDeg}° down)
          </text>
          <text x={404} y={272} fontSize={10} fontFamily="monospace" fill="#1e293b">
            Stud Tension: {ts.studAxialTensionKN} kN @ {ts.recommendedTighteningTorqueNm} Nm ({ts.recommendedTighteningTorqueFtLb} ft·lb)
          </text>
          <text x={404} y={288} fontSize={10} fontFamily="monospace" fill="#1d4ed8">
            Downward Pull-Down: {ts.verticalPulldownForceKN} kN · Leverage: {ts.leverageRatio}×
          </text>
          <text x={404} y={304} fontSize={10} fontFamily="monospace" fill="#0f766e">
            Safe Cut Thrust: {ts.safeCuttingResistanceKN} kN · Safety Factor: {ts.safetyFactorVsCut}×
          </text>
        </svg>
      </div>
    );
  }

  if (input.toolId === 'broaching-guide' && result.broachSummary) {
    const bs = result.broachSummary;
    const bType = bs.broachType;
    const hubOdMm = Math.max(12, (input.broachHubOD ?? 42) * toMm);
    const bossLenMm = Math.max(6, (input.broachBossLength ?? 25) * toMm);
    const flatMm = bs.flatSize * toMm;
    const pilotMm = bs.recommendedPilotDia * toMm;
    const boreMm = Math.max(5, (input.broachBoreDia ?? 25.4) * toMm);
    const keyWmm = Math.max(2, (input.broachKeyWidth ?? 6) * toMm);
    const keyDmm = Math.max(0.8, (input.broachKeyDepth ?? 2.8) * toMm);

    const vbW = 760;
    const vbH = 340;
    const scaleB = 190 / Math.max(20, hubOdMm);
    const cx1 = 190;
    const cy1 = 168;
    const hubRpx = (hubOdMm * 0.5) * scaleB;
    const pilotRpx = (pilotMm * 0.5) * scaleB;
    const flatPx = flatMm * scaleB;
    const boreRpx = (boreMm * 0.5) * scaleB;
    const keyWpx = keyWmm * scaleB;
    const keyDpx = keyDmm * scaleB;

    const hexPoints =
      bType === 'hex-hole'
        ? Array.from({ length: 6 })
            .map((_, idx) => {
              const a = (idx * Math.PI) / 3;
              const rHex = (flatMm / Math.sqrt(3)) * scaleB;
              return `${(cx1 + Math.cos(a) * rHex).toFixed(1)},${(cy1 + Math.sin(a) * rHex).toFixed(1)}`;
            })
            .join(' ')
        : '';

    const bossHpx = Math.min(130, Math.max(48, bossLenMm * 2.5));
    const bossTopY = 175 - bossHpx * 0.5;
    const bossBotY = 175 + bossHpx * 0.5;
    const shimStackCount = Math.max(1, Math.min(5, bs.totalPasses - 1));

    return (
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Broaching Pilot, Bore Profile &amp; Shim Stack Blueprint
            </h3>
            <p className="text-xs text-slate-500">
              End View: Hub vs. Pilot Drill &amp; Finished Cut (left) · Section: Bushing, Shims &amp; Teeth (right)
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-600">
            {bs.nearestMetricDrill} ({bs.nearestFractionalDrill}) · {bs.totalPasses} Pass{bs.totalPasses > 1 ? 'es' : ''}
          </span>
        </div>

        <svg
          viewBox={`0 0 ${vbW} ${vbH}`}
          className="w-full h-auto border border-slate-200 rounded bg-slate-50"
          role="img"
          aria-label="Broaching Pilot and Shim Stack Blueprint"
        >
          <line x1={380} y1={14} x2={380} y2={vbH - 14} stroke="#cbd5e1" strokeDasharray="4,3" />
          <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
            BORE CROSS-SECTION &amp; PILOT DRILL
          </text>
          <line x1={cx1 - hubRpx - 22} y1={cy1} x2={cx1 + hubRpx + 22} y2={cy1} stroke="#94a3b8" strokeDasharray="5,3" />
          <line x1={cx1} y1={cy1 - hubRpx - 22} x2={cx1} y2={cy1 + hubRpx + 22} stroke="#94a3b8" strokeDasharray="5,3" />

          {/* Outer Hub Body */}
          <circle cx={cx1} cy={cy1} r={hubRpx} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.6} />

          {bType === 'square-hole' && (
            <>
              <rect
                x={cx1 - flatPx * 0.5}
                y={cy1 - flatPx * 0.5}
                width={flatPx}
                height={flatPx}
                fill="#ffffff"
                stroke="#0f172a"
                strokeWidth={1.7}
              />
              <circle
                cx={cx1}
                cy={cy1}
                r={pilotRpx}
                fill="none"
                stroke="#2563eb"
                strokeWidth={1.8}
                strokeDasharray="5,3"
              />
              <line
                x1={cx1 - flatPx * 0.5}
                y1={cy1 - flatPx * 0.5}
                x2={cx1 + flatPx * 0.5}
                y2={cy1 + flatPx * 0.5}
                stroke="#dc2626"
                strokeWidth={1.1}
                strokeDasharray="3,2"
              />
            </>
          )}

          {bType === 'hex-hole' && (
            <>
              <polygon points={hexPoints} fill="#ffffff" stroke="#0f172a" strokeWidth={1.7} />
              <circle
                cx={cx1}
                cy={cy1}
                r={pilotRpx}
                fill="none"
                stroke="#2563eb"
                strokeWidth={1.8}
                strokeDasharray="5,3"
              />
            </>
          )}

          {bType === 'keyway' && (
            <>
              <circle cx={cx1} cy={cy1} r={boreRpx} fill="#ffffff" stroke="#0f172a" strokeWidth={1.6} />
              <rect
                x={cx1 - keyWpx * 0.5}
                y={cy1 - boreRpx - keyDpx}
                width={keyWpx}
                height={keyDpx + 3}
                fill="#ffffff"
                stroke="#0f172a"
                strokeWidth={1.6}
              />
              {/* Sagitta Chord Drop Line */}
              <line
                x1={cx1 - keyWpx * 0.5 - 12}
                y1={cy1 - boreRpx}
                x2={cx1 + keyWpx * 0.5 + 12}
                y2={cy1 - boreRpx}
                stroke="#dc2626"
                strokeWidth={1.2}
                strokeDasharray="3,2"
              />
              {/* Caliper M Vertical Gauge */}
              <line
                x1={cx1}
                y1={cy1 - boreRpx - keyDpx}
                x2={cx1}
                y2={cy1 + boreRpx}
                stroke="#2563eb"
                strokeWidth={1.4}
              />
            </>
          )}

          <text x={cx1} y={300} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#1e40af">
            {bType === 'keyway'
              ? `Bore Ø${bs.recommendedPilotDia.toFixed(dec)} · Key ${input.broachKeyWidth}×${input.broachKeyDepth} · M=${bs.caliperBoreToKeyRoof.toFixed(dec)} ${unit}`
              : `Flat ${bs.flatSize.toFixed(dec)} · Pilot Ø${bs.recommendedPilotDia.toFixed(dec)} · Diag ${bs.diagonalSize.toFixed(dec)} ${unit}`}
          </text>
          <text x={cx1} y={318} textAnchor="middle" fontSize={9.5} fontFamily="monospace" fill="#475569">
            {bType === 'keyway'
              ? `Sagitta Drop: ${bs.chordSagittaDrop.toFixed(dec)} ${unit} · Min Wall: ${bs.minHubWallAtCorner.toFixed(dec)} ${unit}`
              : `Drill: ${bs.nearestMetricDrill} (${bs.nearestFractionalDrill}) · Chamfer Ø${bs.leadChamferDia.toFixed(smallDec)} ${unit}`}
          </text>

          {/* Right View: Boss & Shim Stack Section */}
          <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
            SHIM STACK &amp; ARBOR PRESS SECTION
          </text>
          {/* Left & Right Hub Walls */}
          <rect x={445} y={bossTopY} width={62} height={bossHpx} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.5} />
          <rect x={605} y={bossTopY} width={62} height={bossHpx} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.5} />
          {/* Press Bed Parallels */}
          <rect x={425} y={bossBotY} width={96} height={16} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.3} />
          <rect x={592} y={bossBotY} width={96} height={16} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.3} />

          {/* Slotted Guide Bushing & Shim Stack (Keyway) vs Centered Progressive Push Broach (Square/Hex) */}
          {bType === 'keyway' ? (
            <>
              {/* Bushing Body + Top Retaining Collar */}
              <rect
                x={507}
                y={bossTopY - 12}
                width={29}
                height={bossHpx + 12}
                fill="#cbd5e1"
                stroke="#0f172a"
                strokeWidth={1.3}
              />
              <rect
                x={494}
                y={bossTopY - 12}
                width={42}
                height={10}
                fill="#94a3b8"
                stroke="#0f172a"
                strokeWidth={1.2}
              />
              {/* Shims packed flush between bushing slot wall (x=537) and broach spine, with top L-hooks on collar */}
              {Array.from({ length: shimStackCount }).map((_, idx) => {
                const sx = 537 + idx * 6;
                return (
                  <g key={idx}>
                    <rect
                      x={sx}
                      y={bossTopY - 12}
                      width={5}
                      height={bossHpx + 18}
                      fill="#dbeafe"
                      stroke="#2563eb"
                      strokeWidth={1.1}
                    />
                    <rect
                      x={sx - 5}
                      y={bossTopY - 16}
                      width={10}
                      height={4}
                      fill="#93c5fd"
                      stroke="#1d4ed8"
                      strokeWidth={1}
                    />
                  </g>
                );
              })}
              {/* Keyway Broach Bar flush against last shim */}
              {(() => {
                const bx = 537 + shimStackCount * 6 + 1;
                const bw = Math.max(16, 597 - bx);
                return (
                  <>
                    <rect
                      x={bx}
                      y={56}
                      width={bw}
                      height={196}
                      fill="#f1f5f9"
                      stroke="#0f172a"
                      strokeWidth={1.5}
                    />
                    {Array.from({ length: 7 }).map((_, t) => {
                      const ty = 78 + t * 22;
                      return (
                        <polyline
                          key={t}
                          points={`${bx + bw},${ty} ${605},${ty + 8} ${bx + bw},${ty + 18}`}
                          fill="#f1f5f9"
                          stroke="#0f172a"
                          strokeWidth={1.2}
                        />
                      );
                    })}
                  </>
                );
              })()}
            </>
          ) : (
            <>
              {/* Centered Square/Hex Progressive Push Broach + Symmetrical Teeth */}
              <rect
                x={541}
                y={56}
                width={30}
                height={196}
                fill="#f1f5f9"
                stroke="#0f172a"
                strokeWidth={1.5}
              />
              {Array.from({ length: 7 }).map((_, t) => {
                const ty = 76 + t * 22;
                const step = Math.min(18, 4 + t * 2.2);
                return (
                  <g key={t}>
                    <polyline
                      points={`541,${ty} ${541 - step},${ty + 8} 541,${ty + 18}`}
                      fill="#f1f5f9"
                      stroke="#0f172a"
                      strokeWidth={1.2}
                    />
                    <polyline
                      points={`571,${ty} ${571 + step},${ty + 8} 571,${ty + 18}`}
                      fill="#f1f5f9"
                      stroke="#0f172a"
                      strokeWidth={1.2}
                    />
                  </g>
                );
              })}
            </>
          )}

          <text x={396} y={298} fontSize={10} fontFamily="monospace" fill="#1e293b">
            {bType === 'keyway'
              ? `Shim Step: ${(input.broachShimThickness ?? 1.0).toFixed(dec)} ${unit} · Stack: ${bs.passes[bs.passes.length - 1]?.shimStackLabel ?? '0'}`
              : `Self-Guided Pilot Ø${bs.recommendedPilotDia.toFixed(dec)} ${unit} · ${bs.totalPasses} Progressive Pass${bs.totalPasses > 1 ? 'es' : ''}`}
          </text>
          <text x={396} y={316} fontSize={10} fontFamily="monospace" fill="#475569">
            Boss L: {(input.broachBossLength ?? 25).toFixed(smallDec)} {unit} ({bs.activeTeethEngaged} teeth) · Peak {bs.peakArborForceKN} kN
          </text>
        </svg>
      </div>
    );
  }

  if (input.toolId === 'sheet-metal-folder' && result.sheetFolderSummary) {
    const sf = result.sheetFolderSummary;
    const vbW = 760;
    const vbH = 386;
    const spanPx = 300;
    const startX = 40;
    const endX = startX + spanPx;
    const midX = (startX + endX) / 2;
    const hasNarrowFinger =
      sf.folderStyle === 'box-and-pan' &&
      sf.fingerWidths.some((w) => (unit === 'in' ? w * 25.4 : w) < 55);
    const compactClampSummary =
      sf.folderStyle === 'box-and-pan'
        ? hasNarrowFinger
          ? `1× M12 (<55mm) + rear lip · 2× M10 (≥55mm)`
          : `2× M10 cap screws on all ${sf.fingerCount} fingers`
        : 'Continuous clamp bar bolted along carrier';
    const fingerFull = `Fingers (${sf.fingerCount}): ${sf.fingerWidths.join(' + ')} ${unit}`;
    let fingerLine1 = fingerFull;
    let fingerLine2 = '';
    if (fingerFull.length > 52) {
      const half = Math.ceil(sf.fingerWidths.length / 2);
      fingerLine1 = `Fingers (${sf.fingerCount}): ${sf.fingerWidths.slice(0, half).join(' + ')} +`;
      fingerLine2 = `${sf.fingerWidths.slice(half).join(' + ')} ${unit}`;
    }
    const lBaseY = fingerLine2 ? 286 : 272;

    return (
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Sheet Metal Folder Hinge Geometry &amp; Triangular Truss Blueprint
            </h3>
            <p className="text-xs text-slate-500">
              Front Triangular Truss Elevation (left) · Side Fold Hinge &amp; 1.6×T Setback Detail (right)
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-600">
            {sf.bendWidth} {unit} · Leaf Bow {sf.leafCenterDeflection} {unit} · Clamp Bow {sf.clampCenterDeflection} {unit}
          </span>
        </div>
        <svg
          viewBox={`0 0 ${vbW} ${vbH}`}
          className="w-full h-auto border border-slate-200 rounded bg-slate-50"
          role="img"
          aria-label="Sheet Metal Folder Blueprint"
        >
          <defs>
            <clipPath id="folderLeftPanelClip">
              <rect x={14} y={10} width={356} height={vbH - 20} />
            </clipPath>
            <clipPath id="folderRightPanelClip">
              <rect x={390} y={10} width={358} height={vbH - 20} />
            </clipPath>
          </defs>
          <line x1={380} y1={14} x2={380} y2={vbH - 14} stroke="#cbd5e1" strokeDasharray="4,3" />
          <g clipPath="url(#folderLeftPanelClip)">
            <text x={24} y={24} fontSize={11} fontWeight={600} fill="#0f172a">
              FRONT ELEVATION &amp; TRIANGULAR ANGLE BRACING
            </text>
            {/* Stationary Bed + Backing Channel */}
            <rect x={startX - 10} y={145} width={spanPx + 20} height={26} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            {/* Segmented Fingers / Clamp Bar */}
            {sf.folderStyle === 'box-and-pan' && sf.fingerWidths.length > 0 ? (
              (() => {
                const gap = sf.fingerWidths.length > 1 ? 2 : 0;
                const avail = spanPx - (sf.fingerWidths.length - 1) * gap;
                const sum = sf.fingerWidths.reduce((a, b) => a + b, 0) || 1;
                let curX = startX;
                return sf.fingerWidths.map((w, idx) => {
                  const fw = (w / sum) * avail;
                  const rx = curX;
                  curX += fw + gap;
                  const cx = rx + fw * 0.5;
                  const wMm = unit === 'in' ? w * 25.4 : w;
                  const dx = Math.min(fw * 0.25, Math.max(2, fw * 0.5 - 4));
                  return (
                    <g key={idx}>
                      <rect
                        x={rx}
                        y={98}
                        width={fw}
                        height={36}
                        fill="#dbeafe"
                        stroke="#1d4ed8"
                        strokeWidth={1.3}
                      />
                      {wMm < 55 ? (
                        <circle cx={cx} cy={106} r={2.2} fill="#334155" />
                      ) : (
                        <>
                          <circle cx={cx - dx} cy={106} r={1.9} fill="#334155" />
                          <circle cx={cx + dx} cy={106} r={1.9} fill="#334155" />
                        </>
                      )}
                      {fw >= 18 && (
                        <text
                          x={cx}
                          y={125}
                          textAnchor="middle"
                          fontSize={8.5}
                          fontFamily="monospace"
                          fill="#1e3a8a"
                        >
                          {w}
                        </text>
                      )}
                    </g>
                  );
                });
              })()
            ) : (
              <rect x={startX} y={98} width={spanPx} height={36} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.4} />
            )}
            {/* Clamp Carrier Bar */}
            <rect x={startX - 10} y={78} width={spanPx + 20} height={18} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.4} />
            {/* Upper Clamp Beam Angle-Iron Triangular Brace + Central Vertical Brace */}
            {sf.braceType === 'angle-iron-truss' && (
              <g>
                <line x1={startX + 4} y1={78} x2={midX} y2={38} stroke="#0f172a" strokeWidth={4.5} />
                <line x1={endX - 4} y1={78} x2={midX} y2={38} stroke="#0f172a" strokeWidth={4.5} />
                <line x1={startX + 4} y1={78} x2={midX} y2={38} stroke="#64748b" strokeWidth={2} />
                <line x1={endX - 4} y1={78} x2={midX} y2={38} stroke="#64748b" strokeWidth={2} />
                <rect x={midX - 5} y={38} width={10} height={40} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.3} />
                <rect x={midX - 10} y={35} width={20} height={8} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.2} />
              </g>
            )}
            {/* Hinge Ears */}
            <circle cx={startX - 8} cy={145} r={9} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.4} />
            <circle cx={endX + 8} cy={145} r={9} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.4} />
            {/* Folding Leaf & Under-Leaf Triangular Brace */}
            <rect x={startX} y={175} width={spanPx} height={22} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.5} />
            {sf.braceType === 'angle-iron-truss' ? (
              <g>
                <line x1={startX + 4} y1={197} x2={midX} y2={239} stroke="#0f172a" strokeWidth={4.5} />
                <line x1={endX - 4} y1={197} x2={midX} y2={239} stroke="#0f172a" strokeWidth={4.5} />
                <line x1={startX + 4} y1={197} x2={midX} y2={239} stroke="#64748b" strokeWidth={2} />
                <line x1={endX - 4} y1={197} x2={midX} y2={239} stroke="#64748b" strokeWidth={2} />
                <rect x={midX - 5} y={197} width={10} height={42} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.3} />
                <rect x={midX - 10} y={234} width={20} height={8} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.2} />
              </g>
            ) : (
              <g>
                <rect x={midX - 7} y={197} width={14} height={42} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.3} />
                <line x1={startX + 4} y1={197} x2={midX} y2={239} stroke="#dc2626" strokeWidth={2.5} />
                <line x1={endX - 4} y1={197} x2={midX} y2={239} stroke="#dc2626" strokeWidth={2.5} />
                <circle cx={midX} cy={239} r={4.5} fill="#dc2626" />
              </g>
            )}
            <text x={24} y={270} fontSize={9.5} fontFamily="monospace" fill="#1e293b">
              {fingerLine1}
            </text>
            {fingerLine2 && (
              <text x={36} y={284} fontSize={9.5} fontFamily="monospace" fill="#1e293b">
                {fingerLine2}
              </text>
            )}
            <text x={24} y={lBaseY + 17} fontSize={9.5} fontFamily="monospace" fill="#475569">
              Bolts: {compactClampSummary}
            </text>
            <text x={24} y={lBaseY + 34} fontSize={9.5} fontFamily="monospace" fill="#1d4ed8">
              Leaf Bow: {sf.leafCenterDeflection} {unit} (vs {sf.untrussedDeflection} unbraced)
            </text>
            <text x={24} y={lBaseY + 51} fontSize={9.5} fontFamily="monospace" fill="#1d4ed8">
              Clamp Bow: {sf.clampCenterDeflection} {unit} (vs {sf.unbracedClampDeflection} unbraced)
            </text>
            <text x={24} y={lBaseY + 68} fontSize={9.5} fontFamily="monospace" fill="#0f172a">
              Brace: {sf.braceSpec}
            </text>
            <text x={24} y={lBaseY + 85} fontSize={9.5} fontFamily="monospace" fill="#475569">
              Bed: {sf.bedBeamSpec}
            </text>
          </g>

          {/* Right Panel: Side Hinge Offset Section */}
          <g clipPath="url(#folderRightPanelClip)">
            <text x={398} y={24} fontSize={11} fontWeight={600} fill="#0f172a">
              SIDE FOLD HINGE &amp; SETBACK GEOMETRY
            </text>
            {/* Stationary Bed Angle Section */}
            <polygon points="430,175 565,175 565,245 538,245 538,200 430,200" fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
            {/* Sheet Metal Blank */}
            <line x1={420} y1={170} x2={680} y2={170} stroke="#2563eb" strokeWidth={4} strokeOpacity={0.75} />
            {/* 45 deg Beveled Clamping Finger */}
            <polygon points="430,90 526,90 554,166 430,166" fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.6} />
            {/* Pivot Hinge Centerline */}
            <circle cx={566} cy={173} r={10} fill="#fef3c7" stroke="#b45309" strokeWidth={1.6} />
            <line x1={566} y1={142} x2={566} y2={212} stroke="#b45309" strokeDasharray="4,2" />
            {/* Swinging Leaf Angle Section (shown flat & at 90 deg dashed) */}
            <polygon points="575,175 705,175 705,245 680,245 680,200 575,200" fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.6} />
            <polygon points="575,162 575,65 602,65 602,162" fill="#e2e8f0" fillOpacity={0.45} stroke="#dc2626" strokeDasharray="4,3" strokeWidth={1.3} />
            {/* Lift Handle */}
            <line x1={692} y1={200} x2={724} y2={252} stroke="#0f172a" strokeWidth={4} strokeLinecap="round" />
            <text x={398} y={280} fontSize={9.5} fontFamily="monospace" fill="#1e293b">
              Setback: {sf.setbackOffset} {unit} (1.6× gauge {sf.maxSheetThickness} {unit})
            </text>
            <text x={398} y={297} fontSize={9.5} fontFamily="monospace" fill="#1d4ed8">
              Bend Load: {sf.estimatedBendForceKN} kN · Handle: {sf.handlePullForceN} N/arm
            </text>
            <text x={398} y={314} fontSize={9.5} fontFamily="monospace" fill="#0f766e">
              Hinge Pins: {result.pinFitSpec}
            </text>
            <text x={398} y={331} fontSize={9.5} fontFamily="monospace" fill="#475569">
              Double-Shear FOS: {sf.hingePinShearSafety}× · Max Return: {sf.maxBoxReturnDepth} {unit}
            </text>
          </g>
        </svg>
      </div>
    );
  }

  if (input.toolId === 'ring-roller' && result.ringRollerSummary) {
    const rr = result.ringRollerSummary;
    const driveType = input.rollerDriveType ?? 'chain-coupled';
    const vbW = 760;
    const vbH = 340;
    const spanScale = 190 / Math.max(120, rr.lowerRollSpan * toMm);
    const halfSpanPx = (rr.lowerRollSpan * toMm * 0.5) * spanScale;
    const rollRpx = Math.max(18, Math.min(36, (rr.rollOD * toMm * 0.5) * spanScale));
    const cx1 = 190;
    const lowY = 204;
    const topY = 140;
    const sprRpx = Math.min(rollRpx * 0.8, halfSpanPx * 0.52);
    const gearDriveRpx = halfSpanPx * (18 / 34);
    const gearIdlerRpx = halfSpanPx * (16 / 34);

    return (
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              3-Roll Pyramid Ring Roller Cheek Plate, {driveType === 'chain-coupled' ? 'Drive Chain' : 'Spur Gear Train'} &amp; Pinch Geometry
            </h3>
            <p className="text-xs text-slate-500">
              Open-Top Pyramid Roll &amp; {driveType === 'chain-coupled' ? 'Chain/Sprocket' : '3-Gear Spur'} Drive (left) · Side Shafts, Drive &amp; Bearings (right)
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-600">
            Min Ring Ø{rr.minAchievableRingDia} {unit} · Shaft FOS {rr.shaftBendingSafety}×
          </span>
        </div>
        <svg
          viewBox={`0 0 ${vbW} ${vbH}`}
          className="w-full h-auto border border-slate-200 rounded bg-slate-50"
          role="img"
          aria-label="3-Roll Ring Roller Blueprint"
        >
          <line x1={380} y1={14} x2={380} y2={vbH - 14} stroke="#cbd5e1" strokeDasharray="4,3" />
          <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
            CHEEK PLATE, DRIVE TRAIN &amp; PYRAMID ROLLS
          </text>
          {/* Open-Top Stepped Cheek Plate Silhouette (wide open over left/right lower rolls for full-ring sweep) */}
          <path
            d={`M ${cx1 - halfSpanPx - 42} 248 L ${cx1 + halfSpanPx + 42} 248 L ${cx1 + halfSpanPx + 42} 180 L ${cx1 + 42} 180 L ${cx1 + 28} 158 L ${cx1 + 28} 88 L ${cx1 - 28} 88 L ${cx1 - 28} 158 L ${cx1 - 42} 180 L ${cx1 - halfSpanPx - 42} 180 Z`}
            fill="#e2e8f0"
            stroke="#0f172a"
            strokeWidth={1.6}
          />
          {/* Compact Bolted Center Acme Nut Bridge (narrow — leaves left/right sweep open) */}
          <rect x={cx1 - 31} y={80} width={62} height={8} rx={1.5} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.3} />
          {/* Vertical Slide Slot inside Center Tower */}
          <rect x={cx1 - 11} y={94} width={22} height={62} fill="#ffffff" stroke="#2563eb" strokeDasharray="3,2" />
          {/* Rolled Ring Sweeping Upward Freely Past Open Shoulders */}
          <path
            d={`M ${cx1 - 122} 74 A 126 126 0 0 0 ${cx1 + 122} 74`}
            fill="none"
            stroke="#dc2626"
            strokeWidth={5}
            strokeOpacity={0.8}
          />
          {/* Two Lower Drive Rolls */}
          <circle cx={cx1 - halfSpanPx} cy={lowY} r={rollRpx} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
          <circle cx={cx1 + halfSpanPx} cy={lowY} r={rollRpx} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />

          {/* Coupled Lower Drive Mechanism Overlay (Front-Mounted Chain + Sprockets OR Meshing 3-Gear Spur Train) */}
          {driveType === 'chain-coupled' ? (
            <g>
              {/* Roller Chain Closed Loop */}
              <path
                d={`M ${cx1 - halfSpanPx} ${lowY - sprRpx} L ${cx1 + halfSpanPx} ${lowY - sprRpx} A ${sprRpx} ${sprRpx} 0 0 1 ${cx1 + halfSpanPx} ${lowY + sprRpx} L ${cx1 - halfSpanPx} ${lowY + sprRpx} A ${sprRpx} ${sprRpx} 0 0 1 ${cx1 - halfSpanPx} ${lowY - sprRpx} Z`}
                fill="none"
                stroke="#b45309"
                strokeWidth={3.6}
                strokeDasharray="6,3"
              />
              {/* Twin 15T Drive Sprockets */}
              <circle cx={cx1 - halfSpanPx} cy={lowY} r={sprRpx} fill="#f59e0b" fillOpacity={0.22} stroke="#d97706" strokeWidth={1.6} strokeDasharray="4,2" />
              <circle cx={cx1 + halfSpanPx} cy={lowY} r={sprRpx} fill="#f59e0b" fillOpacity={0.22} stroke="#d97706" strokeWidth={1.6} strokeDasharray="4,2" />
              {/* Slotted Tensioner Idler Sprocket */}
              <circle cx={cx1} cy={lowY + sprRpx + 10} r={10} fill="#fef3c7" stroke="#b45309" strokeWidth={1.6} />
              <circle cx={cx1} cy={lowY + sprRpx + 10} r={3.2} fill="#ffffff" stroke="#b45309" strokeWidth={1.2} />
              <text x={cx1} y={261} textAnchor="middle" fontSize={8.5} fontFamily="monospace" fontWeight={600} fill="#b45309">
                #40 ROLLER CHAIN · 2× 15T SPROCKETS + TENSION IDLER
              </text>
            </g>
          ) : (
            <g>
              {/* 3 Meshing Mod-3 Spur Gears (18T Left <-> 16T Center Idler <-> 18T Right) */}
              <circle cx={cx1 - halfSpanPx} cy={lowY} r={gearDriveRpx} fill="#f59e0b" fillOpacity={0.18} stroke="#d97706" strokeWidth={1.7} strokeDasharray="5,2.5" />
              <circle cx={cx1 + halfSpanPx} cy={lowY} r={gearDriveRpx} fill="#f59e0b" fillOpacity={0.18} stroke="#d97706" strokeWidth={1.7} strokeDasharray="5,2.5" />
              <circle cx={cx1} cy={lowY} r={gearIdlerRpx} fill="#fef3c7" fillOpacity={0.55} stroke="#b45309" strokeWidth={1.7} strokeDasharray="5,2.5" />
              <circle cx={cx1} cy={lowY} r={6} fill="#ffffff" stroke="#b45309" strokeWidth={1.3} />
              <text x={cx1} y={261} textAnchor="middle" fontSize={8.5} fontFamily="monospace" fontWeight={600} fill="#b45309">
                MOD-3 SPUR GEAR TRAIN · 18T DRIVE ↔ 16T IDLER ↔ 18T DRIVE
              </text>
            </g>
          )}

          {/* Shaft Centers for Lower Rolls */}
          <circle cx={cx1 - halfSpanPx} cy={lowY} r={rollRpx * 0.34} fill="#ffffff" stroke="#1d4ed8" strokeWidth={1.4} />
          <circle cx={cx1 + halfSpanPx} cy={lowY} r={rollRpx * 0.34} fill="#ffffff" stroke="#1d4ed8" strokeWidth={1.4} />

          {/* Upper Pinch Roll + Acme Screw */}
          <line x1={cx1} y1={48} x2={cx1} y2={topY} stroke="#1d4ed8" strokeWidth={6} />
          <line x1={cx1 - 28} y1={48} x2={cx1 + 28} y2={48} stroke="#0f172a" strokeWidth={4} strokeLinecap="round" />
          <circle cx={cx1} cy={topY} r={rollRpx} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.7} />
          <circle cx={cx1} cy={topY} r={rollRpx * 0.34} fill="#ffffff" stroke="#1d4ed8" strokeWidth={1.4} />
          <text x={24} y={282} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
            Lower Span: {rr.lowerRollSpan} {unit} · Roll OD: Ø{rr.rollOD} {unit}
          </text>
          <text x={24} y={300} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
            Min Achievable Ring OD: Ø{rr.minAchievableRingDia} {unit} ({rr.recommendedPasses} passes)
          </text>
          <text x={24} y={318} fontSize={10} fontFamily="monospace" fill="#475569">
            Open-Top Cheek Plates: 2× {rr.cheekPlateThickness} {unit} · Travel {rr.pinchTravelRequired} {unit}
          </text>

          {/* Right Panel: Side Shaft, Front Drive Train & Flange Bearings */}
          <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
            SIDE VIEW: {driveType === 'chain-coupled' ? 'CHAIN SPROCKETS' : 'SPUR GEARS'}, SHAFTS &amp; BEARINGS
          </text>
          {/* Rear & Front Open-Top Cheek Plates + Narrow Center Bridge */}
          <rect x={448} y={84} width={16} height={164} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.4} />
          <rect x={604} y={84} width={16} height={164} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.4} />
          <rect x={444} y={76} width={180} height={8} rx={1.5} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.3} />
          {/* Base Plate */}
          <rect x={428} y={248} width={212} height={10} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.3} />
          {/* Upper Pinch Roll & Shaft (confined inside cheek bearings) */}
          <rect x={432} y={116} width={204} height={14} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.3} />
          <rect x={492} y={102} width={84} height={42} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.5} />
          {/* Lower Driven Roll & Extended Front Drive Shaft */}
          <rect x={430} y={196} width={276} height={16} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.3} />
          <rect x={492} y={180} width={84} height={48} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
          {/* Flange Bearings */}
          <rect x={436} y={188} width={12} height={32} fill="#64748b" stroke="#0f172a" strokeWidth={1.2} />
          <rect x={620} y={188} width={12} height={32} fill="#64748b" stroke="#0f172a" strokeWidth={1.2} />
          {/* Front-Mounted Drive Sprocket + Chain OR Spur Gear + Idler */}
          <rect x={644} y={170} width={14} height={68} fill="#f59e0b" fillOpacity={0.78} stroke="#b45309" strokeWidth={1.6} />
          {driveType === 'chain-coupled' ? (
            <>
              <rect x={641} y={166} width={20} height={76} fill="none" stroke="#b45309" strokeWidth={2.2} strokeDasharray="4,2" />
              <rect x={644} y={238} width={14} height={14} fill="#fef3c7" stroke="#b45309" strokeWidth={1.3} />
              <text x={651} y={158} textAnchor="middle" fontSize={8.5} fontFamily="monospace" fontWeight={600} fill="#b45309">
                #40 CHAIN
              </text>
            </>
          ) : (
            <>
              <rect x={644} y={184} width={14} height={40} fill="none" stroke="#92400e" strokeWidth={1.2} strokeDasharray="3,2" />
              <text x={651} y={160} textAnchor="middle" fontSize={8.5} fontFamily="monospace" fontWeight={600} fill="#b45309">
                SPUR GEARS
              </text>
            </>
          )}
          {/* Hand Crank Arm (Outboard of Drive Train) */}
          <line x1={698} y1={204} x2={698} y2={124} stroke="#0f172a" strokeWidth={5} strokeLinecap="round" />
          <line x1={698} y1={124} x2={726} y2={124} stroke="#2563eb" strokeWidth={5} strokeLinecap="round" />
          <text x={404} y={282} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
            Bearings: {rr.bearingSpec}
          </text>
          <text x={404} y={300} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
            Drive: {rr.sprocketSpec} · Crank {rr.crankTorqueNm} Nm
          </text>
          <text x={404} y={318} fontSize={10} fontFamily="monospace" fill="#0f766e">
            Pinch Load: {rr.pinchForceKN} kN · Shaft Ø{rr.shaftDia} {unit} (FOS {rr.shaftBendingSafety}×)
          </text>
        </svg>
      </div>
    );
  }

  if (input.toolId === 'english-wheel' && result.englishWheelSummary) {
    const ew = result.englishWheelSummary;
    const vbW = 760;
    const vbH = 348;
    const hasCrank = ew.enabledOptions.includes('removable-crank-fence');
    const hasRotYoke = ew.enabledOptions.includes('rotatable-yokes-90');
    const isUrethaneLower =
      ew.activeStation === 'urethane-soft' || ew.activeStation === 'tipping-flange';

    return (
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              English Wheel RHS C-Frame &amp; Modular Wheel Tooling Blueprint
            </h3>
            <p className="text-xs text-slate-500">
              C-Frame Side Elevation (left) · Mounted Station Section: {ew.activeStationLabel} (right)
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-600">
            {ew.throatDepth}×{ew.throatHeight} {unit} Throat · {ew.totalWheelCount} Wheels · {ew.enabledOptions.length} Add-On{ew.enabledOptions.length === 1 ? '' : 's'}
          </span>
        </div>
        <svg
          viewBox={`0 0 ${vbW} ${vbH}`}
          className="w-full h-auto border border-slate-200 rounded bg-slate-50"
          role="img"
          aria-label="English Wheel C-Frame Blueprint"
        >
          <line x1={380} y1={14} x2={380} y2={vbH - 14} stroke="#cbd5e1" strokeDasharray="4,3" />
          <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
            RHS C-FRAME, GUSSETS &amp; YOKE ELEVATION
          </text>
          {/* C-Frame Column, Upper Arm, Lower Arm */}
          <rect x={60} y={58} width={44} height={192} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
          <rect x={60} y={58} width={235} height={36} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.6} />
          <rect x={60} y={214} width={235} height={36} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.6} />
          {/* 8mm Inner Corner Triangular Gussets */}
          <polygon points="104,94 156,94 104,142" fill="#f59e0b" fillOpacity={0.7} stroke="#b45309" strokeWidth={1.4} />
          <polygon points="104,214 156,214 104,166" fill="#f59e0b" fillOpacity={0.7} stroke="#b45309" strokeWidth={1.4} />
          {/* Optional 90 deg Index Collars */}
          {hasRotYoke && (
            <>
              <rect x={258} y={94} width={34} height={10} fill="#0ea5e9" stroke="#0369a1" strokeWidth={1.2} />
              <rect x={258} y={204} width={34} height={10} fill="#0ea5e9" stroke="#0369a1" strokeWidth={1.2} />
              <text x={182} y={108} fontSize={8.5} fontFamily="monospace" fill="#0369a1">
                90° INDEX {ew.yokeIndexed90 ? '(90°)' : '(0°)'}
              </text>
            </>
          )}
          {/* Upper Tension Wheel + Optional Detachable Crank */}
          <circle cx={275} cy={130} r={28} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.7} />
          <circle cx={275} cy={130} r={7} fill="#ffffff" stroke="#1d4ed8" strokeWidth={1.3} />
          {hasCrank && (
            <>
              <line x1={275} y1={130} x2={326} y2={106} stroke="#0f172a" strokeWidth={4} strokeLinecap="round" />
              <circle cx={326} cy={106} r={5.5} fill="#dc2626" stroke="#7f1d1d" strokeWidth={1.2} />
              <text x={305} y={96} fontSize={8.5} fontFamily="monospace" fill="#b91c1c">
                CRANK
              </text>
              {/* Bolt-on Depth Fence */}
              <rect x={228} y={156} width={28} height={8} fill="#0f766e" stroke="#115e59" strokeWidth={1.1} />
              <text x={198} y={152} fontSize={8.5} fontFamily="monospace" fill="#0f766e">
                FENCE
              </text>
            </>
          )}
          {/* Lower Anvil Roller + Telescoping Jackscrew */}
          <circle
            cx={275}
            cy={174}
            r={14}
            fill={isUrethaneLower ? '#fb923c' : '#93c5fd'}
            stroke={isUrethaneLower ? '#c2410c' : '#1d4ed8'}
            strokeWidth={1.6}
          />
          <rect x={264} y={187} width={22} height={40} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.4} />
          <line x1={275} y1={227} x2={275} y2={266} stroke="#1d4ed8" strokeWidth={4} />
          <line x1={248} y1={266} x2={302} y2={266} stroke="#0f172a" strokeWidth={4} strokeLinecap="round" />
          <text x={24} y={294} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
            Spine: {ew.spineSectionSpec}
          </text>
          <text x={24} y={312} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
            Throat: {ew.throatDepth} × {ew.throatHeight} {unit} · Defl {ew.frameTipDeflection} {unit}
          </text>
          <text x={24} y={330} fontSize={9.5} fontFamily="monospace" fill="#475569">
            Kit: {ew.enabledOptions.length > 0 ? ew.enabledOptionLabels.slice(0, 3).join(' · ') + (ew.enabledOptionLabels.length > 3 ? ` +${ew.enabledOptionLabels.length - 3}` : '') : 'Basic Standard Planisher'}
          </text>

          {/* Right Panel: Active Station Cross-Section Detail */}
          <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
            MOUNTED STATION: {ew.activeStationLabel.toUpperCase()}
          </text>

          {ew.activeStation === 'tipping-flange' ? (
            <>
              {/* Narrow Stepped Tipping Upper + Side Spacers */}
              <rect x={485} y={84} width={68} height={46} fill="#e2e8f0" stroke="#64748b" strokeWidth={1.2} strokeDasharray="3,2" />
              <rect x={587} y={84} width={68} height={46} fill="#e2e8f0" stroke="#64748b" strokeWidth={1.2} strokeDasharray="3,2" />
              <path d="M 553 68 L 587 68 L 587 136 L 564 148 L 553 148 Z" fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.7} />
              <line x1={460} y1={108} x2={680} y2={108} stroke="#2563eb" strokeDasharray="5,3" />
              {/* Tipped Flange Sheet */}
              <path d="M 432 152 L 560 152 L 582 126" fill="none" stroke="#dc2626" strokeWidth={3.5} />
              {/* 90A Urethane Flat Lower Anvil */}
              <rect x={505} y={156} width={130} height={58} rx={5} fill="#fb923c" stroke="#c2410c" strokeWidth={1.7} />
              <rect x={528} y={170} width={84} height={30} fill="#cbd5e1" stroke="#334155" strokeWidth={1.2} />
              <text x={542} y={189} fontSize={9} fontFamily="monospace" fill="#0f172a">90A URETHANE</text>
            </>
          ) : ew.activeStation === 'step-joggle' ? (
            <>
              {/* Stepped Upper Joggle Die */}
              <path d="M 495 76 L 645 76 L 645 148 L 570 148 L 564 136 L 495 136 Z" fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.7} />
              <line x1={460} y1={108} x2={680} y2={108} stroke="#2563eb" strokeDasharray="5,3" />
              {/* Stepped Joggle Sheet */}
              <path d="M 432 142 L 562 142 L 572 154 L 708 154" fill="none" stroke="#dc2626" strokeWidth={3.5} />
              {/* Matched Lower Joggle Die */}
              <path d="M 495 148 L 562 148 L 570 160 L 645 160 L 645 216 L 495 216 Z" fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
              <text x={582} y={134} fontSize={9} fontFamily="monospace" fill="#1d4ed8">1.2 mm STEP</text>
            </>
          ) : ew.activeStation === 'bead-swage' ? (
            <>
              {/* Narrow Keyed Male Bead Upper Roller + Spacers */}
              <rect x={485} y={86} width={45} height={42} fill="#e2e8f0" stroke="#64748b" strokeWidth={1.2} strokeDasharray="3,2" />
              <rect x={610} y={86} width={45} height={42} fill="#e2e8f0" stroke="#64748b" strokeWidth={1.2} strokeDasharray="3,2" />
              <path d="M 530 74 L 610 74 L 610 140 L 584 140 Q 570 160 556 140 L 530 140 Z" fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.7} />
              <line x1={460} y1={108} x2={680} y2={108} stroke="#2563eb" strokeDasharray="5,3" />
              {/* Beaded Sheet */}
              <path d="M 432 147 L 552 147 Q 570 168 588 147 L 708 147" fill="none" stroke="#dc2626" strokeWidth={3.5} />
              {/* Female Grooved Lower Bead Roller */}
              <path d="M 530 154 L 552 154 Q 570 176 588 154 L 610 154 L 610 216 L 530 216 Z" fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
              <text x={534} y={200} fontSize={8.5} fontFamily="monospace" fill="#1e293b">6/10/12mm BEAD</text>
            </>
          ) : ew.activeStation === 'urethane-soft' ? (
            <>
              {/* Standard Steel Upper */}
              <rect x={485} y={76} width={170} height={68} rx={10} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.7} />
              <line x1={460} y1={110} x2={680} y2={110} stroke="#2563eb" strokeDasharray="5,3" />
              <path d="M 430 152 Q 570 157 710 152" fill="none" stroke="#dc2626" strokeWidth={3.5} />
              {/* Urethane Sleeved Lower Anvil */}
              <rect x={500} y={158} width={140} height={58} rx={10} fill="#fb923c" stroke="#c2410c" strokeWidth={1.7} />
              <rect x={526} y={172} width={88} height={30} fill="#cbd5e1" stroke="#334155" strokeWidth={1.2} />
              <text x={532} y={191} fontSize={8.5} fontFamily="monospace" fill="#0f172a">85A–90A SLEEVE</text>
            </>
          ) : ew.activeStation === 'narrow-reverse' ? (
            <>
              {/* Narrow 20mm Upper + Side Spacers */}
              <rect x={485} y={84} width={58} height={48} fill="#e2e8f0" stroke="#64748b" strokeWidth={1.2} strokeDasharray="3,2" />
              <rect x={597} y={84} width={58} height={48} fill="#e2e8f0" stroke="#64748b" strokeWidth={1.2} strokeDasharray="3,2" />
              <rect x={543} y={72} width={54} height={72} rx={8} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.7} />
              <line x1={460} y1={108} x2={680} y2={108} stroke="#2563eb" strokeDasharray="5,3" />
              <path d="M 432 148 Q 570 164 708 148" fill="none" stroke="#dc2626" strokeWidth={3.5} />
              {/* Tight-Crown Narrow Lower Anvil */}
              <path d="M 538 176 Q 570 148 602 176 L 602 218 L 538 218 Z" fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
              <text x={542} y={204} fontSize={8.5} fontFamily="monospace" fill="#0f172a">R25/R40</text>
            </>
          ) : (
            <>
              {/* Standard Upper Wheel Section */}
              <rect x={485} y={76} width={170} height={68} rx={10} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.7} />
              <rect x={485} y={102} width={30} height={16} fill="#ffffff" stroke="#0f172a" strokeWidth={1.3} />
              <rect x={625} y={102} width={30} height={16} fill="#ffffff" stroke="#0f172a" strokeWidth={1.3} />
              <line x1={460} y1={110} x2={680} y2={110} stroke="#2563eb" strokeDasharray="5,3" />
              {/* Planished Sheet Line */}
              <path d="M 430 152 Q 570 158 710 152" fill="none" stroke="#dc2626" strokeWidth={3.5} />
              {/* Crowned Lower Anvil */}
              <path d="M 510 172 Q 570 154 630 172 L 630 218 L 510 218 Z" fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
            </>
          )}

          <text x={396} y={258} fontSize={9.5} fontFamily="monospace" fill="#1e293b">
            Upper Wheel: Ø{ew.upperWheelDia}×{ew.upperWheelWidth} {unit} · {ew.upperBearingSpec}
          </text>
          <text x={396} y={275} fontSize={9.5} fontFamily="monospace" fill="#1d4ed8">
            Total Rollers/Anvils: {ew.totalWheelCount} pcs · Base Anvils: Ø{ew.lowerAnvilDia} {unit}
          </text>
          <text x={396} y={291} fontSize={9.5} fontFamily="monospace" fill="#1d4ed8">
            Radii: {ew.anvilRadiiSetLabel}
          </text>
          <text x={396} y={308} fontSize={9.5} fontFamily="monospace" fill="#0f766e">
            Jack: {ew.jackScrewSpec}
          </text>
          <text x={396} y={325} fontSize={9.5} fontFamily="monospace" fill="#475569">
            Max Gauge: {ew.recommendedSheetMax} · Aux Kit +{convertMassFromKg(ew.auxiliaryMassKg, unit).toFixed(1)} {massUnitLabel(unit)}
          </text>
        </svg>
      </div>
    );
  }

  if (input.toolId === 'tube-notcher' && result.tubeNotcherSummary) {
    const tn = result.tubeNotcherSummary;
    const vbW = 760;
    const vbH = 340;
    const angRad = (tn.cutAngleDeg * Math.PI) / 180;
    const betaRad = ((tn.compoundEnabled ? tn.compoundAngleDeg : 0) * Math.PI) / 180;
    const sx = 245;
    const sy = 185;
    const dx = Math.cos(angRad);
    const dy = -Math.sin(angRad);
    const px = 655;
    const py = 148;
    const pdx = Math.cos(betaRad);
    const pdy = -Math.sin(betaRad);

    return (
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Hole-Saw Tube Notcher 0°–90° Swivel &amp; Compound Pitch Blueprint
            </h3>
            <p className="text-xs text-slate-500">
              Top Swivel Coping View (left) · Spindle Housing &amp; Compound Pipe Tilt Elevation (right)
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-600">
            {tn.cutAngleDeg}° Swivel{tn.compoundEnabled ? ` + ${tn.compoundAngleDeg}° Tilt` : ''} · Eff {tn.effectiveCompoundAngleDeg}° · Max Ø{tn.maxTubeOD} {unit}
          </span>
        </div>
        <svg
          viewBox={`0 0 ${vbW} ${vbH}`}
          className="w-full h-auto border border-slate-200 rounded bg-slate-50"
          role="img"
          aria-label="Tube Notcher Blueprint"
        >
          <defs>
            <clipPath id="notcherLeftClip">
              <rect x={12} y={12} width={356} height={240} />
            </clipPath>
            <clipPath id="notcherRightClip">
              <rect x={392} y={12} width={356} height={240} />
            </clipPath>
          </defs>
          <line x1={380} y1={14} x2={380} y2={vbH - 14} stroke="#cbd5e1" strokeDasharray="4,3" />
          <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
            TOP COPING SWIVEL &amp; 0°–90° QUADRANT
          </text>
          <text x={24} y={48} fontSize={10.5} fontWeight={600} fontFamily="monospace" fill="#dc2626">
            Swivel α = {tn.cutAngleDeg}° · Notch {tn.notchLengthAlongAxis} {unit}
          </text>

          <g clipPath="url(#notcherLeftClip)">
            {/* Baseplate */}
            <rect x={45} y={142} width={295} height={88} rx={6} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.5} />
            {/* 0-90 deg laser quadrant sector */}
            <path
              d={`M ${sx} ${sy} L ${sx + 74} ${sy} A 74 74 0 0 0 ${sx} ${sy - 74} Z`}
              fill="#f8fafc"
              stroke="#64748b"
              strokeWidth={1.1}
              strokeDasharray="3,2"
            />
            {/* Spindle & Hole Saw horizontally from left */}
            <rect x={55} y={sy - 6} width={135} height={12} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.4} />
            <rect x={182} y={sy - 23} width={38} height={46} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.6} />
            {/* Angled Target Tube */}
            <line
              x1={sx - dx * 36}
              y1={sy - dy * 36}
              x2={sx + dx * 105}
              y2={sy + dy * 105}
              stroke="#475569"
              strokeWidth={26}
              strokeLinecap="butt"
              strokeOpacity={0.45}
            />
            <line
              x1={sx - dx * 36}
              y1={sy - dy * 36}
              x2={sx + dx * 105}
              y2={sy + dy * 105}
              stroke="#dc2626"
              strokeWidth={1.5}
              strokeDasharray="5,3"
            />
            {/* V-Trough Clamp Bridge Setback clear of Hole Saw cut zone */}
            <rect
              x={sx + dx * 48 - 12}
              y={sy + dy * 48 - 16}
              width={24}
              height={32}
              rx={3}
              transform={`rotate(${-tn.cutAngleDeg} ${sx + dx * 48} ${sy + dy * 48})`}
              fill="#fef3c7"
              fillOpacity={0.85}
              stroke="#b45309"
              strokeWidth={1.4}
            />
            <text x={sx + 68} y={sy + 14} fontSize={9.5} fontFamily="monospace" fill="#475569">0°</text>
            <text x={sx - 18} y={sy - 78} fontSize={9.5} fontFamily="monospace" fill="#475569">90°</text>
          </g>

          <text x={24} y={276} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
            Clamp: {tn.clampStyleLabel} · SF {tn.clampSafetyFactor}× ({tn.clampForceKN} kN)
          </text>
          <text x={24} y={294} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
            Hole Saw Speed: {tn.recommendedHoleSawRpmSteel} RPM (Steel) · {tn.recommendedHoleSawRpmAlu} RPM (Alu)
          </text>
          <text x={24} y={312} fontSize={10} fontFamily="monospace" fill="#475569">
            {tn.basePlateSpec}
          </text>

          {/* Right Panel: Bearing Block & Compound Pipe Pitch Cradle */}
          <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
            {tn.compoundEnabled
              ? 'SPINDLE & 0°–90° COMPOUND PIPE TILT'
              : 'SPINDLE HOUSING & HEIGHT OFFSET COLUMN'}
          </text>
          <text x={404} y={48} fontSize={10.5} fontWeight={600} fontFamily="monospace" fill="#0f766e">
            {tn.compoundEnabled
              ? `Pitch β = ${tn.compoundAngleDeg}° from Horiz · True Cut θ = ${tn.effectiveCompoundAngleDeg}°`
              : `Level Clamp (β = 0°) · True Cut θ = ${tn.effectiveCompoundAngleDeg}°`}
          </text>

          <g clipPath="url(#notcherRightClip)">
            {/* Base & Offset Post */}
            <rect x={410} y={222} width={315} height={18} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={442} y={146} width={22} height={76} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.4} />
            {/* Bearing Housing Block */}
            <rect x={424} y={118} width={96} height={52} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.6} />
            {/* Twin Sealed Bearings */}
            <rect x={430} y={124} width={15} height={40} fill="#fef3c7" stroke="#b45309" strokeWidth={1.3} />
            <rect x={499} y={124} width={15} height={40} fill="#fef3c7" stroke="#b45309" strokeWidth={1.3} />
            {/* Spindle & Hole Saw */}
            <rect x={396} y={138} width={180} height={12} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.4} />
            <rect x={570} y={120} width={38} height={48} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.6} />
            {/* Swivel / Trunnion pedestal */}
            <rect x={636} y={160} width={38} height={62} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.4} />
            {/* Horizontal 0 deg datum reference */}
            <line x1={598} y1={py} x2={722} y2={py} stroke="#64748b" strokeWidth={1.1} strokeDasharray="3,3" />
            {tn.compoundEnabled && (
              <path
                d={`M ${px} ${py} L ${px + 48} ${py} A 48 48 0 0 0 ${px} ${py - 48} Z`}
                fill="#fff7ed"
                fillOpacity={0.75}
                stroke="#d97706"
                strokeWidth={1.2}
              />
            )}
            {/* Clamped Pipe pitched at betaRad from horizontal */}
            <line
              x1={px - pdx * 46}
              y1={py - pdy * 46}
              x2={px + pdx * 58}
              y2={py + pdy * 58}
              stroke="#475569"
              strokeWidth={22}
              strokeLinecap="butt"
              strokeOpacity={0.5}
            />
            <line
              x1={px - pdx * 46}
              y1={py - pdy * 46}
              x2={px + pdx * 58}
              y2={py + pdy * 58}
              stroke="#d97706"
              strokeWidth={1.4}
              strokeDasharray="4,2"
            />
            {/* Offset Clamp Bridge & V-Shoe set cleanly back along tube tail */}
            <rect
              x={px + pdx * 32 - 10}
              y={py + pdy * 32 - 18}
              width={20}
              height={36}
              rx={2}
              transform={`rotate(${-(tn.compoundEnabled ? tn.compoundAngleDeg : 0)} ${px + pdx * 32} ${py + pdy * 32})`}
              fill="#fef3c7"
              fillOpacity={0.85}
              stroke="#b45309"
              strokeWidth={1.4}
            />
            <circle cx={px} cy={py} r={4} fill="#0f172a" />
          </g>

          <text x={404} y={276} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
            Spindle: Ø{tn.spindleDia} {unit} 4140 · Reach {tn.spindleOverhang} {unit}
          </text>
          <text x={404} y={294} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
            Saw Rim Clearance: {tn.clampClearanceToSaw} {unit} · {tn.vClampCapacityLabel}
          </text>
          <text x={404} y={312} fontSize={10} fontFamily="monospace" fill="#0f766e">
            {tn.clampMountSpec} · Offset {result.slidingFitClearance}
          </text>
        </svg>
      </div>
    );
  }

  const W = input.cartridgeWidth * toMm;
  const H_house = result.housingBlockHeight * toMm;
  const pinDia = input.drivePinDia * toMm;
  const jawW = result.jawHalfWidth * toMm;
  const jawH = result.jawHalfHeight * toMm;
  const gap = input.partingGap * toMm;
  const sheetT = input.targetSheetThickness * toMm;

  const vbW = 760;
  const vbH = 340;
  const scale = Math.min(200 / Math.max(24, W), 125 / Math.max(28, H_house * 2 + 12));
  const cx1 = 190;
  const cy1 = 175;
  const halfWpx = (W * scale) / 2;
  const hHousePx = H_house * scale;
  const tangWpx = Math.max(pinDia * 1.9, W * 0.44) * scale;
  const tangHpx = Math.max(6, H_house * 0.38) * scale;
  const pinRpx = pinDia * 0.5 * scale;
  const throatPx = Math.max(4, sheetT * scale * 1.6);

  const upperTopY = cy1 - throatPx - hHousePx;
  const upperBotY = cy1 - throatPx;
  const lowerTopY = cy1 + throatPx;
  const lowerBotY = lowerTopY + hHousePx;

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Orthographic Shop Blueprint &amp; Cross-Section Detail
          </h3>
          <p className="text-xs text-slate-500">
            Front Cartridge Elevation (left) · Enlarged Working Profile &amp; Machining Datums (right)
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-600">
          Clevis Pin {result.pinFitSpec} · Envelope {input.cartridgeWidth.toFixed(smallDec)} ×{' '}
          {input.cartridgeDepth.toFixed(smallDec)} {unit}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${vbW} ${vbH}`}
        className="w-full h-auto border border-slate-200 rounded bg-slate-50"
        role="img"
        aria-label="Tool Making Orthographic Blueprint"
      >
        {/* Grid / divider */}
        <line x1={380} y1={14} x2={380} y2={vbH - 14} stroke="#cbd5e1" strokeDasharray="4,3" />
        <line
          x1={cx1 - halfWpx - 24}
          y1={cy1}
          x2={cx1 + halfWpx + 24}
          y2={cy1}
          stroke="#94a3b8"
          strokeDasharray="5,3"
        />

        {/* Left View: Front Cartridge Elevation */}
        {input.toolId === 'joggling-dies' ? (
          (() => {
            const stepDpx = input.joggleOffsetDepth * toMm * scale;
            const rampWpx = input.joggleRampLength * toMm * scale;
            const lapWpx = Math.min(W - 6, input.joggleLapWidth * toMm) * scale;
            const clearXpx = result.joggleHorizontalClearance * toMm * scale;
            const stepX = cx1 + halfWpx - lapWpx;
            const upperPath = `M ${cx1 - halfWpx} ${upperBotY + stepDpx} L ${stepX - clearXpx - rampWpx} ${upperBotY + stepDpx} L ${stepX - clearXpx} ${upperBotY} L ${cx1 + halfWpx} ${upperBotY} L ${cx1 + halfWpx} ${upperTopY + tangHpx} L ${cx1 + tangWpx / 2} ${upperTopY + tangHpx} L ${cx1 + tangWpx / 2} ${upperTopY} L ${cx1 - tangWpx / 2} ${upperTopY} L ${cx1 - tangWpx / 2} ${upperTopY + tangHpx} L ${cx1 - halfWpx} ${upperTopY + tangHpx} Z`;
            const lowerPath = `M ${cx1 - halfWpx} ${lowerTopY + stepDpx} L ${stepX - rampWpx} ${lowerTopY + stepDpx} L ${stepX} ${lowerTopY} L ${cx1 + halfWpx} ${lowerTopY} L ${cx1 + halfWpx} ${lowerBotY - tangHpx} L ${cx1 + tangWpx / 2} ${lowerBotY - tangHpx} L ${cx1 + tangWpx / 2} ${lowerBotY} L ${cx1 - tangWpx / 2} ${lowerBotY} L ${cx1 - tangWpx / 2} ${lowerBotY - tangHpx} L ${cx1 - halfWpx} ${lowerBotY - tangHpx} Z`;
            return (
              <>
                <path d={upperPath} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.6} />
                <path d={lowerPath} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
              </>
            );
          })()
        ) : input.toolId === 'bead-forming-dies' ? (
          (() => {
            const bwPx = input.beadWidth * toMm * scale;
            const bdPx = input.beadDepth * toMm * scale;
            const femWpx = result.beadFemaleWidth * toMm * scale;
            const femDpx = result.beadFemaleDepth * toMm * scale;
            const upperPath = `M ${cx1 - halfWpx} ${upperBotY} L ${cx1 - bwPx / 2} ${upperBotY} Q ${cx1} ${upperBotY + bdPx * 1.9} ${cx1 + bwPx / 2} ${upperBotY} L ${cx1 + halfWpx} ${upperBotY} L ${cx1 + halfWpx} ${upperTopY + tangHpx} L ${cx1 + tangWpx / 2} ${upperTopY + tangHpx} L ${cx1 + tangWpx / 2} ${upperTopY} L ${cx1 - tangWpx / 2} ${upperTopY} L ${cx1 - tangWpx / 2} ${upperTopY + tangHpx} L ${cx1 - halfWpx} ${upperTopY + tangHpx} Z`;
            const lowerPath = `M ${cx1 - halfWpx} ${lowerTopY} L ${cx1 - femWpx / 2} ${lowerTopY} Q ${cx1} ${lowerTopY + femDpx * 1.9} ${cx1 + femWpx / 2} ${lowerTopY} L ${cx1 + halfWpx} ${lowerTopY} L ${cx1 + halfWpx} ${lowerBotY - tangHpx} L ${cx1 + tangWpx / 2} ${lowerBotY - tangHpx} L ${cx1 + tangWpx / 2} ${lowerBotY} L ${cx1 - tangWpx / 2} ${lowerBotY} L ${cx1 - tangWpx / 2} ${lowerBotY - tangHpx} L ${cx1 - halfWpx} ${lowerBotY - tangHpx} Z`;
            return (
              <>
                <path d={upperPath} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.6} />
                <path d={lowerPath} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
              </>
            );
          })()
        ) : (
          (() => {
            const jawWpx = jawW * scale;
            const jawHpx = jawH * scale;
            const gapPx = Math.max(2.5, gap * scale);
            const thetaRad = (input.wedgeRampAngleDeg * Math.PI) / 180;
            const rampDropPx = Math.min(jawHpx * 0.62, jawWpx * Math.tan(thetaRad) * 0.55);
            const isStretch = input.jawAction === 'stretch';
            const pocketMid = isStretch ? jawHpx * 0.35 : jawHpx * 0.45 + rampDropPx;
            const pocketSide = isStretch ? jawHpx * 0.35 + rampDropPx : jawHpx * 0.45;
            const jawInnerY = isStretch ? jawHpx * 0.52 : jawHpx * 0.52 + rampDropPx;
            const jawOuterY = isStretch ? jawHpx * 0.52 + rampDropPx : jawHpx * 0.52;

            const upperHousePath = `M ${cx1 - halfWpx} ${upperBotY} L ${cx1 - halfWpx} ${upperTopY + tangHpx} L ${cx1 - tangWpx / 2} ${upperTopY + tangHpx} L ${cx1 - tangWpx / 2} ${upperTopY} L ${cx1 + tangWpx / 2} ${upperTopY} L ${cx1 + tangWpx / 2} ${upperTopY + tangHpx} L ${cx1 + halfWpx} ${upperTopY + tangHpx} L ${cx1 + halfWpx} ${upperBotY} L ${cx1 + gapPx / 2 + jawWpx + 2} ${upperBotY} L ${cx1 + gapPx / 2 + jawWpx + 2} ${upperBotY - pocketSide} L ${cx1} ${upperBotY - pocketMid} L ${cx1 - gapPx / 2 - jawWpx - 2} ${upperBotY - pocketSide} L ${cx1 - gapPx / 2 - jawWpx - 2} ${upperBotY} Z`;
            const lowerHousePath = `M ${cx1 - halfWpx} ${lowerTopY} L ${cx1 - halfWpx} ${lowerBotY - tangHpx} L ${cx1 - tangWpx / 2} ${lowerBotY - tangHpx} L ${cx1 - tangWpx / 2} ${lowerBotY} L ${cx1 + tangWpx / 2} ${lowerBotY} L ${cx1 + tangWpx / 2} ${lowerBotY - tangHpx} L ${cx1 + halfWpx} ${lowerBotY - tangHpx} L ${cx1 + halfWpx} ${lowerTopY} L ${cx1 + gapPx / 2 + jawWpx + 2} ${lowerTopY} L ${cx1 + gapPx / 2 + jawWpx + 2} ${lowerTopY + pocketSide} L ${cx1} ${lowerTopY + pocketMid} L ${cx1 - gapPx / 2 - jawWpx - 2} ${lowerTopY + pocketSide} L ${cx1 - gapPx / 2 - jawWpx - 2} ${lowerTopY} Z`;

            return (
              <>
                <path d={upperHousePath} fill="#f1f5f9" stroke="#0f172a" strokeWidth={1.5} />
                <path d={lowerHousePath} fill="#f1f5f9" stroke="#0f172a" strokeWidth={1.5} />
                <path
                  d={`M ${cx1 + gapPx / 2} ${upperBotY + 2} L ${cx1 + gapPx / 2 + jawWpx} ${upperBotY + 2} L ${cx1 + gapPx / 2 + jawWpx} ${upperBotY + 2 - jawOuterY} L ${cx1 + gapPx / 2} ${upperBotY + 2 - jawInnerY} Z`}
                  fill="#dbeafe"
                  stroke="#1d4ed8"
                  strokeWidth={1.4}
                />
                <path
                  d={`M ${cx1 - gapPx / 2} ${upperBotY + 2} L ${cx1 - gapPx / 2 - jawWpx} ${upperBotY + 2} L ${cx1 - gapPx / 2 - jawWpx} ${upperBotY + 2 - jawOuterY} L ${cx1 - gapPx / 2} ${upperBotY + 2 - jawInnerY} Z`}
                  fill="#dbeafe"
                  stroke="#1d4ed8"
                  strokeWidth={1.4}
                />
                <path
                  d={`M ${cx1 + gapPx / 2} ${lowerTopY - 2} L ${cx1 + gapPx / 2 + jawWpx} ${lowerTopY - 2} L ${cx1 + gapPx / 2 + jawWpx} ${lowerTopY - 2 + jawOuterY} L ${cx1 + gapPx / 2} ${lowerTopY - 2 + jawInnerY} Z`}
                  fill="#dbeafe"
                  stroke="#1d4ed8"
                  strokeWidth={1.4}
                />
                <path
                  d={`M ${cx1 - gapPx / 2} ${lowerTopY - 2} L ${cx1 - gapPx / 2 - jawWpx} ${lowerTopY - 2} L ${cx1 - gapPx / 2 - jawWpx} ${lowerTopY - 2 + jawOuterY} L ${cx1 - gapPx / 2} ${lowerTopY - 2 + jawInnerY} Z`}
                  fill="#dbeafe"
                  stroke="#1d4ed8"
                  strokeWidth={1.4}
                />
              </>
            );
          })()
        )}

        {/* Drive Pin Circles & Width Dimension */}
        <circle
          cx={cx1}
          cy={upperTopY + tangHpx * 0.5}
          r={pinRpx}
          fill="#ffffff"
          stroke="#2563eb"
          strokeWidth={1.4}
        />
        <circle
          cx={cx1}
          cy={lowerBotY - tangHpx * 0.5}
          r={pinRpx}
          fill="#ffffff"
          stroke="#2563eb"
          strokeWidth={1.4}
        />
        <line
          x1={cx1 - halfWpx}
          y1={lowerBotY + 18}
          x2={cx1 + halfWpx}
          y2={lowerBotY + 18}
          stroke="#2563eb"
          strokeWidth={1.2}
        />
        <text
          x={cx1}
          y={lowerBotY + 33}
          textAnchor="middle"
          fontSize={11}
          fontFamily="monospace"
          fill="#1e40af"
        >
          W = {input.cartridgeWidth.toFixed(smallDec)} {unit} · Pin Ø{input.drivePinDia.toFixed(dec)} {unit}
        </text>
        <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
          FRONT CARTRIDGE ELEVATION
        </text>

        {/* Right View: Enlarged Machining Detail */}
        <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
          ENLARGED WORKING PROFILE DETAIL
        </text>

        {input.toolId === 'joggling-dies' ? (
          <g>
            {/* Step profile zoom */}
            <path
              d="M 415 110 L 535 110 L 580 148 L 710 148 L 710 70 L 415 70 Z"
              fill="#e2e8f0"
              stroke="#0f172a"
              strokeWidth={1.6}
            />
            <path
              d="M 415 182 L 560 182 L 605 220 L 710 220 L 710 265 L 415 265 Z"
              fill="#cbd5e1"
              stroke="#0f172a"
              strokeWidth={1.6}
            />
            {/* Formed sheet passing through gap */}
            <path
              d="M 405 148 L 538 148 L 583 186 L 720 186"
              fill="none"
              stroke="#2563eb"
              strokeWidth={5}
              strokeOpacity={0.55}
            />
            <text x={415} y={295} fontSize={11} fontFamily="monospace" fill="#1e293b">
              Step Offset: {input.joggleOffsetDepth.toFixed(dec)} {unit} · Clear: {result.joggleHorizontalClearance.toFixed(dec)} {unit}
            </text>
            <text x={415} y={313} fontSize={11} fontFamily="monospace" fill="#475569">
              Ramp: {input.joggleRampLength.toFixed(smallDec)} {unit} ({result.joggleTransitionAngleDeg}°) · Corner R: {input.joggleEdgeRadius.toFixed(dec)} {unit}
            </text>
          </g>
        ) : input.toolId === 'bead-forming-dies' ? (
          <g>
            {/* Male punch nose + Female channel zoom */}
            <path
              d="M 420 75 L 705 75 L 705 125 L 620 125 Q 562 185 505 125 L 420 125 Z"
              fill="#e2e8f0"
              stroke="#0f172a"
              strokeWidth={1.6}
            />
            <path
              d="M 420 195 L 495 195 Q 562 272 630 195 L 705 195 L 705 260 L 420 260 Z"
              fill="#cbd5e1"
              stroke="#0f172a"
              strokeWidth={1.6}
            />
            <path
              d="M 405 162 L 500 162 Q 562 225 625 162 L 720 162"
              fill="none"
              stroke="#2563eb"
              strokeWidth={5}
              strokeOpacity={0.55}
            />
            <text x={400} y={295} fontSize={10} fontFamily="monospace" fill="#1e293b">
              Male Nose: {input.beadWidth.toFixed(smallDec)} × {input.beadDepth.toFixed(dec)} {unit}
            </text>
            <text x={400} y={312} fontSize={10} fontFamily="monospace" fill="#475569">
              Female Cavity: {result.beadFemaleWidth.toFixed(dec)} × {result.beadFemaleDepth.toFixed(dec)} {unit} · Strain: {result.beadDrawStrainPct}%
            </text>
          </g>
        ) : (
          <g>
            {/* Enlarged Single Sliding Jaw Block */}
            <path
              d="M 445 100 L 665 148 L 665 225 L 445 225 Z"
              fill="#dbeafe"
              stroke="#1d4ed8"
              strokeWidth={1.7}
            />
            {input.faceStyle === 'serrated-steel' &&
              Array.from({ length: 8 }).map((_, i) => {
                const x0 = 452 + i * 26;
                return (
                  <polyline
                    key={i}
                    points={`${x0},225 ${x0 + 10},233 ${x0 + 26},225`}
                    fill="#dbeafe"
                    stroke="#1d4ed8"
                    strokeWidth={1.2}
                  />
                );
              })}
            {/* Return spring pocket dashed lines */}
            <rect
              x={445}
              y={152}
              width={85}
              height={32}
              fill="#ffffff"
              fillOpacity={0.75}
              stroke="#0284c7"
              strokeDasharray="4,2"
            />
            <text x={490} y={172} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#0369a1">
              Spring Ø{input.springPocketDia.toFixed(dec)}
            </text>
            <text x={525} y={108} fontSize={10} fontFamily="monospace" fill="#0f172a">
              Wedge Ramp: {input.wedgeRampAngleDeg}° (slope {result.wedgeSlopeRatio})
            </text>
            <text x={400} y={272} fontSize={10} fontFamily="monospace" fill="#1e293b">
              Block: {result.jawHalfWidth.toFixed(dec)} × {result.jawHalfDepth.toFixed(dec)} × {result.jawHalfHeight.toFixed(dec)} {unit}
            </text>
            <text x={400} y={290} fontSize={10} fontFamily="monospace" fill="#475569">
              Fit: {result.slidingFitClearance} · Travel: {result.horizontalSlidePerStroke.toFixed(dec)} {unit}/stroke
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};
