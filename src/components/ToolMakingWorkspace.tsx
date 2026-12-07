import React, { useState } from 'react';
import {
  AlertTriangle,
  Download,
  FileCode2,
  FileSpreadsheet,
  Flame,
  Hammer,
  Printer,
  RotateCcw,
  Wrench,
} from 'lucide-react';
import {
  BeadDieProfileType,
  BroachType,
  BroachWorkpieceAlloy,
  JawFaceStyle,
  JawFrameStandard,
  JawMaterialId,
  JawToolAction,
  JoggleDieStyle,
  SquarePilotMode,
  ToolMakingInput,
  ToolMakingResult,
  ToolMakingToolId,
  TSlotClampStyle,
  TSlotTableStandard,
  TSlotWorkpieceAlloy,
  TSlotWorkpieceShape,
  UnitSystem,
} from '../types/engineering';
import {
  BROACH_WORKPIECE_SPECS,
  getJawFramePresetDims,
  getRecommendedDinKeywayForBore,
  getTSlotStandardPresetDims,
  JAW_MATERIAL_SPECS,
  TOOL_MAKING_CATALOG,
  TSLOT_TABLE_STANDARDS,
  TSLOT_WORKPIECE_SPECS,
} from '../utils/toolMakingMath';
import {
  exportToolMakingBlueprintSVG,
  exportToolMakingCSV,
  exportToolMakingDXF,
  exportToolMakingSheetHTML,
} from '../utils/toolMakingExporters';
import { convertMassFromKg, massUnitLabel } from '../utils/units';
import { Jaw3DViewport } from './Jaw3DViewport';

interface ToolMakingWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  input: ToolMakingInput;
  onChange: (next: ToolMakingInput) => void;
  result: ToolMakingResult;
  onReset: () => void;
}

type ToolViewMode = 'split' | '3d' | '2d' | 'ops';

export const ToolMakingWorkspace: React.FC<ToolMakingWorkspaceProps> = ({
  unit,
  onUnitChange,
  input,
  onChange,
  result,
  onReset,
}) => {
  const [viewMode, setViewMode] = useState<ToolViewMode>('split');

  const dec = unit === 'in' ? 3 : 2;
  const smallDec = unit === 'in' ? 3 : 1;

  const setNum = (key: keyof ToolMakingInput, val: string, minVal = 0.01) => {
    const parsed = parseFloat(val);
    if (!Number.isFinite(parsed)) return;
    onChange({ ...input, [key]: Math.max(minVal, parsed) });
  };

  const applyToolPreset = (
    preset:
      | 'lancaster-shrink'
      | 'lancaster-stretch'
      | 'paired-o1'
      | 'non-marring-alu'
      | 'flush-joggle-18ga'
      | 'firewall-bead-8mm'
      | 'square-12mm-broach'
      | 'keyway-25mm-din'
      | 'tslot-swivel-toe'
      | 'tslot-bport-cam'
      | 'tslot-vjaw-strap'
      | 'tslot-wedge-dog'
  ) => {
    const s = unit === 'in' ? 1 / 25.4 : 1;
    const r = (mm: number, d = unit === 'in' ? 3 : 2) => Number((mm * s).toFixed(d));

    if (preset === 'lancaster-shrink') {
      onChange({
        ...input,
        toolId: 'shrinker-stretcher-jaws',
        frameStandard: 'lancaster-standard',
        ...getJawFramePresetDims('lancaster-standard', unit),
        jawAction: 'shrink',
        faceStyle: 'serrated-steel',
        materialId: 'o1-tool-steel',
        housingMaterialId: 'chromoly-4140',
      });
    } else if (preset === 'lancaster-stretch') {
      onChange({
        ...input,
        toolId: 'shrinker-stretcher-jaws',
        frameStandard: 'lancaster-standard',
        ...getJawFramePresetDims('lancaster-standard', unit),
        jawAction: 'stretch',
        faceStyle: 'serrated-steel',
        materialId: 'o1-tool-steel',
        housingMaterialId: 'chromoly-4140',
      });
    } else if (preset === 'paired-o1') {
      onChange({
        ...input,
        toolId: 'shrinker-stretcher-jaws',
        frameStandard: 'lancaster-standard',
        ...getJawFramePresetDims('lancaster-standard', unit),
        jawAction: 'paired-set',
        faceStyle: 'serrated-steel',
        materialId: 'd2-tool-steel',
        housingMaterialId: 'chromoly-4140',
      });
    } else if (preset === 'non-marring-alu') {
      onChange({
        ...input,
        toolId: 'shrinker-stretcher-jaws',
        frameStandard: 'lancaster-standard',
        ...getJawFramePresetDims('lancaster-standard', unit),
        jawAction: 'shrink',
        faceStyle: 'smooth-radius',
        materialId: 'bronze-sae660',
        housingMaterialId: 'chromoly-4140',
        targetSheetThickness: r(1.2),
      });
    } else if (preset === 'flush-joggle-18ga') {
      onChange({
        ...input,
        toolId: 'joggling-dies',
        frameStandard: 'lancaster-standard',
        ...getJawFramePresetDims('lancaster-standard', unit),
        materialId: 'o1-tool-steel',
        joggleStyle: 'straight-lap',
        targetSheetThickness: r(1.0),
        joggleOffsetDepth: r(1.1),
        joggleRampLength: r(4.5, unit === 'in' ? 3 : 1),
        joggleLapWidth: r(14.0, unit === 'in' ? 3 : 1),
        joggleEdgeRadius: r(1.4),
      });
    } else if (preset === 'firewall-bead-8mm') {
      onChange({
        ...input,
        toolId: 'bead-forming-dies',
        frameStandard: 'lancaster-standard',
        ...getJawFramePresetDims('lancaster-standard', unit),
        materialId: 'o1-tool-steel',
        beadProfileType: 'round-rib',
        targetSheetThickness: r(1.0),
        beadWidth: r(8.0, unit === 'in' ? 3 : 1),
        beadDepth: r(2.6),
        beadCornerRadius: r(1.5),
        beadLeadCrownRadius: r(2.0),
      });
    } else if (preset === 'square-12mm-broach') {
      onChange({
        ...input,
        toolId: 'broaching-guide',
        broachType: 'square-hole',
        broachFlatSize: r(12.7),
        squarePilotMode: 'commercial-relieved',
        broachPilotOverride: 0,
        broachBossLength: r(25.0, unit === 'in' ? 3 : 1),
        broachHubOD: r(40.0, unit === 'in' ? 3 : 1),
        broachShimThickness: r(1.0),
        broachToothPitch: r(6.5, unit === 'in' ? 3 : 1),
        broachRisePerTooth: r(0.05, unit === 'in' ? 4 : 3),
        broachWorkAlloy: 'mild-steel',
      });
    } else if (preset === 'keyway-25mm-din') {
      onChange({
        ...input,
        toolId: 'broaching-guide',
        broachType: 'keyway',
        broachBoreDia: r(25.0, unit === 'in' ? 3 : 1),
        broachKeyWidth: r(8.0, unit === 'in' ? 3 : 1),
        broachKeyDepth: r(3.3),
        broachBossLength: r(30.0, unit === 'in' ? 3 : 1),
        broachHubOD: r(50.0, unit === 'in' ? 3 : 1),
        broachShimThickness: r(1.0),
        broachToothPitch: r(7.5, unit === 'in' ? 3 : 1),
        broachRisePerTooth: r(0.06, unit === 'in' ? 4 : 3),
        broachWorkAlloy: 'mild-steel',
      });
    } else if (preset === 'tslot-swivel-toe') {
      onChange({
        ...input,
        toolId: 't-slot-clamps',
        tslotClampStyle: 'swivel-toe-dog',
        tslotTableStandard: 'din650-14mm',
        ...getTSlotStandardPresetDims('din650-14mm', unit),
        tslotReachArmA: r(24.0, unit === 'in' ? 3 : 1),
        tslotHeelArmB: r(38.0, unit === 'in' ? 3 : 1),
        tslotBodyLength: r(82.0, unit === 'in' ? 3 : 1),
        tslotBodyWidth: r(28.0, unit === 'in' ? 3 : 1),
        tslotWorkpieceHeight: r(24.0, unit === 'in' ? 3 : 1),
        tslotWorkpieceShape: 'tapered-wedge-casting',
        tslotWorkpieceAlloy: 'cast-iron',
        materialId: 'o1-tool-steel',
      });
    } else if (preset === 'tslot-bport-cam') {
      onChange({
        ...input,
        toolId: 't-slot-clamps',
        tslotClampStyle: 'eccentric-cam-edge',
        tslotTableStandard: 'din650-12mm-bport',
        ...getTSlotStandardPresetDims('din650-12mm-bport', unit),
        tslotReachArmA: r(18.0, unit === 'in' ? 3 : 1),
        tslotHeelArmB: r(26.0, unit === 'in' ? 3 : 1),
        tslotBodyLength: r(64.0, unit === 'in' ? 3 : 1),
        tslotBodyWidth: r(25.4, unit === 'in' ? 3 : 1),
        tslotWorkpieceHeight: r(19.0, unit === 'in' ? 3 : 1),
        tslotWorkpieceShape: 'irregular-bracket-flange',
        tslotWorkpieceAlloy: 'mild-steel',
        materialId: 'o1-tool-steel',
      });
    } else if (preset === 'tslot-vjaw-strap') {
      onChange({
        ...input,
        toolId: 't-slot-clamps',
        tslotClampStyle: 'articulating-v-strap',
        tslotTableStandard: 'din650-14mm',
        ...getTSlotStandardPresetDims('din650-14mm', unit),
        tslotReachArmA: r(22.0, unit === 'in' ? 3 : 1),
        tslotHeelArmB: r(44.0, unit === 'in' ? 3 : 1),
        tslotBodyLength: r(96.0, unit === 'in' ? 3 : 1),
        tslotBodyWidth: r(30.0, unit === 'in' ? 3 : 1),
        tslotWorkpieceHeight: r(32.0, unit === 'in' ? 3 : 1),
        tslotWorkpieceShape: 'round-tube-bar',
        tslotWorkpieceAlloy: 'chromoly-4140',
        materialId: 'chromoly-4140',
      });
    } else if (preset === 'tslot-wedge-dog') {
      onChange({
        ...input,
        toolId: 't-slot-clamps',
        tslotClampStyle: 'step-finger-wedge',
        tslotTableStandard: 'din650-16mm',
        ...getTSlotStandardPresetDims('din650-16mm', unit),
        tslotReachArmA: r(20.0, unit === 'in' ? 3 : 1),
        tslotHeelArmB: r(30.0, unit === 'in' ? 3 : 1),
        tslotBodyLength: r(68.0, unit === 'in' ? 3 : 1),
        tslotBodyWidth: r(30.0, unit === 'in' ? 3 : 1),
        tslotWorkpieceHeight: r(16.0, unit === 'in' ? 3 : 1),
        tslotWorkpieceShape: 'stepped-plate',
        tslotWorkpieceAlloy: 'aluminum-6061',
        materialId: 'bronze-sae660',
      });
    }
  };

  const renderBlueprintSVG = () => {
    const toMm = unit === 'in' ? 25.4 : 1;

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

            <text x={cx1} y={302} textAnchor="middle" fontSize={11} fontFamily="monospace" fill="#1e40af">
              {bType === 'keyway'
                ? `Bore Ø${bs.recommendedPilotDia.toFixed(dec)} · Key ${input.broachKeyWidth}×${input.broachKeyDepth} · Caliper M = ${bs.caliperBoreToKeyRoof.toFixed(dec)} ${unit}`
                : `Flat ${bs.flatSize.toFixed(dec)} · Pilot Ø${bs.recommendedPilotDia.toFixed(dec)} · Diag ${bs.diagonalSize.toFixed(dec)} ${unit}`}
            </text>
            <text x={cx1} y={320} textAnchor="middle" fontSize={10.5} fontFamily="monospace" fill="#475569">
              {bType === 'keyway'
                ? `Chord Drop (Sagitta): ${bs.chordSagittaDrop.toFixed(dec)} ${unit} · Min Wall: ${bs.minHubWallAtCorner.toFixed(dec)} ${unit}`
                : `Drill: ${bs.nearestMetricDrill} / ${bs.nearestFractionalDrill} · Chamfer Ø${bs.leadChamferDia.toFixed(smallDec)} ${unit}`}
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

            {/* Slotted Guide Bushing / Shim Stack */}
            {bType === 'keyway' && (
              <rect
                x={510}
                y={bossTopY - 8}
                width={26}
                height={bossHpx + 8}
                fill="#cbd5e1"
                stroke="#0f172a"
                strokeWidth={1.3}
              />
            )}
            {Array.from({ length: shimStackCount }).map((_, idx) => (
              <rect
                key={idx}
                x={538 + idx * 6}
                y={bossTopY - 20}
                width={5}
                height={bossHpx + 34}
                fill="#dbeafe"
                stroke="#2563eb"
                strokeWidth={1.1}
              />
            ))}

            {/* Tapered HSS Broach Teeth */}
            <polygon
              points={`572,56 598,56 594,252 572,252`}
              fill="#f1f5f9"
              stroke="#0f172a"
              strokeWidth={1.5}
            />
            {Array.from({ length: 7 }).map((_, t) => {
              const ty = 78 + t * 22;
              return (
                <polyline
                  key={t}
                  points={`596,${ty} 605,${ty + 8} 595,${ty + 18}`}
                  fill="#f1f5f9"
                  stroke="#0f172a"
                  strokeWidth={1.2}
                />
              );
            })}

            <text x={404} y={298} fontSize={11} fontFamily="monospace" fill="#1e293b">
              Shim Step: {(input.broachShimThickness ?? 1.0).toFixed(dec)} {unit} · Max Stack: {bs.passes[bs.passes.length - 1]?.shimStackLabel ?? '0'}
            </text>
            <text x={404} y={317} fontSize={10.5} fontFamily="monospace" fill="#475569">
              Boss Cut L: {(input.broachBossLength ?? 25).toFixed(smallDec)} {unit} ({bs.activeTeethEngaged} teeth engaged) · Peak {bs.peakArborForceKN} kN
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
              <text x={415} y={295} fontSize={11} fontFamily="monospace" fill="#1e293b">
                Male Nose: {input.beadWidth.toFixed(smallDec)} × {input.beadDepth.toFixed(dec)} {unit}
              </text>
              <text x={415} y={313} fontSize={11} fontFamily="monospace" fill="#475569">
                Female Cavity: {result.beadFemaleWidth.toFixed(dec)} × {result.beadFemaleDepth.toFixed(dec)} {unit} · Draw Strain: {result.beadDrawStrainPct}%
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
              <text x={555} y={108} fontSize={11} fontFamily="monospace" fill="#0f172a">
                Wedge Ramp: {input.wedgeRampAngleDeg}° (slope {result.wedgeSlopeRatio})
              </text>
              <text x={445} y={272} fontSize={11} fontFamily="monospace" fill="#1e293b">
                Block: {result.jawHalfWidth.toFixed(dec)} × {result.jawHalfDepth.toFixed(dec)} × {result.jawHalfHeight.toFixed(dec)} {unit}
              </text>
              <text x={445} y={290} fontSize={11} fontFamily="monospace" fill="#475569">
                Fit: {result.slidingFitClearance} · Travel: {result.horizontalSlidePerStroke.toFixed(dec)} {unit}/stroke
              </text>
            </g>
          )}
        </svg>
      </div>
    );
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Top Tool Making Catalog Switcher */}
      <div className="bg-white border border-slate-200 rounded-lg p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h1 className="text-base font-bold text-slate-900">
              Shop Tool Making — Shared Frame Dies &amp; Broaching Guide
            </h1>
            <p className="text-xs text-slate-600">
              Machine drop-in shrinker/stretcher jaws, step joggling &amp; bead dies on one shared frame, plus square/hex/keyway broaching pilot drills and shim schedules.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-md border border-slate-300 bg-slate-100 p-0.5 text-xs">
              {(['mm', 'in'] as UnitSystem[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => onUnitChange(u)}
                  className={`px-2.5 py-1 font-medium rounded cursor-pointer whitespace-nowrap shrink-0 ${
                    unit === u
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {TOOL_MAKING_CATALOG.map((tool, index) => {
            const active = input.toolId === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() =>
                  onChange({ ...input, toolId: tool.id as ToolMakingToolId })
                }
                className={`text-left p-3 rounded-md border transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-50/70 border-blue-500 ring-1 ring-blue-500'
                    : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100/80'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span
                    className={`text-xs font-bold uppercase tracking-wide ${
                      active ? 'text-blue-700' : 'text-slate-500'
                    }`}
                  >
                    Tool 0{index + 1} · {tool.category}
                  </span>
                </div>
                <div className="text-sm font-semibold text-slate-900">
                  {tool.name}
                </div>
                <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                  {tool.summary}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Two-Column Engineering Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Sidebar Controls */}
        <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
          {/* Quick Presets */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Shop Build Presets
            </h2>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => applyToolPreset('lancaster-shrink')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                Lancaster Shrinker
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('lancaster-stretch')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                Lancaster Stretcher
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('paired-o1')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                Paired D2 Set
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('non-marring-alu')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                Bronze Alu Jaws
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('flush-joggle-18ga')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                18ga Joggle Dies
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('firewall-bead-8mm')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                8mm Swage Bead Dies
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('square-12mm-broach')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                1/2&quot; Sq Hole Broach
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('keyway-25mm-din')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                Ø25 DIN Keyway
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('tslot-swivel-toe')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                14mm Swivel Toe
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('tslot-bport-cam')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                Bridgeport Hex Cam
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('tslot-vjaw-strap')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                Tube V-Jaw Strap
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('tslot-wedge-dog')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                Split Wedge Dog
              </button>
            </div>
          </div>

          {/* Shared Frame Standard & Metallurgy (for cartridge-based dies) */}
          {input.toolId !== 'broaching-guide' && input.toolId !== 't-slot-clamps' && (
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Frame Fitment &amp; Tool Steel
            </h2>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Shrinker / Stretcher Frame Standard
              </label>
              <select
                value={input.frameStandard}
                onChange={(e) => {
                  const std = e.target.value as JawFrameStandard;
                  onChange({
                    ...input,
                    frameStandard: std,
                    ...getJawFramePresetDims(std, unit),
                  });
                }}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
              >
                <option value="lancaster-standard">
                  Lancaster / Eastwood Standard (38 mm / 1.5&quot;)
                </option>
                <option value="heavy-cast-48">
                  Heavy Cast Foot-Operated (48 mm / 1.89&quot;)
                </option>
                <option value="custom-cartridge">
                  Custom Bench / Press Frame
                </option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Working Jaw / Die Alloy
              </label>
              <select
                value={input.materialId}
                onChange={(e) =>
                  onChange({ ...input, materialId: e.target.value as JawMaterialId })
                }
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
              >
                {Object.values(JAW_MATERIAL_SPECS).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Cartridge Width ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.05 : 1}
                  value={input.cartridgeWidth}
                  onChange={(e) => setNum('cartridgeWidth', e.target.value, unit === 'in' ? 0.9 : 24)}
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Depth Z ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.05 : 0.5}
                  value={input.cartridgeDepth}
                  onChange={(e) => setNum('cartridgeDepth', e.target.value, unit === 'in' ? 0.5 : 12)}
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Stack Height ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.05 : 1}
                  value={input.cartridgeHeight}
                  onChange={(e) => setNum('cartridgeHeight', e.target.value, unit === 'in' ? 1.1 : 28)}
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Clevis Pin Ø ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.01 : 0.25}
                  value={input.drivePinDia}
                  onChange={(e) => setNum('drivePinDia', e.target.value, unit === 'in' ? 0.15 : 4)}
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Target Sheet Gauge Thickness ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.005 : 0.1}
                  value={input.targetSheetThickness}
                  onChange={(e) =>
                    setNum('targetSheetThickness', e.target.value, unit === 'in' ? 0.016 : 0.4)
                  }
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </div>
            </div>
          </div>
          )}

          {/* Tool-Specific Controls */}
          {input.toolId === 't-slot-clamps' && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                T-Slot Clamp &amp; Table Fitment
              </h2>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Workholding Clamp Style
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ['swivel-toe-dog', 'Swivel Toe Dog'],
                      ['eccentric-cam-edge', 'Eccentric Hex Cam'],
                      ['articulating-v-strap', 'Articulating V-Strap'],
                      ['step-finger-wedge', 'Split Wedge Finger'],
                    ] as Array<[TSlotClampStyle, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChange({ ...input, tslotClampStyle: id })}
                      className={`px-2 py-1.5 text-[11px] font-medium rounded border cursor-pointer ${
                        (input.tslotClampStyle ?? 'swivel-toe-dog') === id
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Mill Table T-Slot Standard
                </label>
                <select
                  value={input.tslotTableStandard ?? 'din650-14mm'}
                  onChange={(e) => {
                    const std = e.target.value as TSlotTableStandard;
                    onChange({
                      ...input,
                      tslotTableStandard: std,
                      ...getTSlotStandardPresetDims(std, unit),
                    });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  {Object.values(TSLOT_TABLE_STANDARDS).map((spec) => (
                    <option key={spec.id} value={spec.id}>
                      {spec.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Slot Throat a ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.01 : 0.25}
                    value={input.tslotWidthA ?? (unit === 'in' ? 0.551 : 14)}
                    onChange={(e) =>
                      setNum('tslotWidthA', e.target.value, unit === 'in' ? 0.24 : 6)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Pocket Width b ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.02 : 0.5}
                    value={input.tslotPocketWidthB ?? (unit === 'in' ? 0.906 : 23)}
                    onChange={(e) =>
                      setNum('tslotPocketWidthB', e.target.value, unit === 'in' ? 0.4 : 10)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Land Height c ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.01 : 0.5}
                    value={input.tslotLandHeightC ?? (unit === 'in' ? 0.354 : 9)}
                    onChange={(e) =>
                      setNum('tslotLandHeightC', e.target.value, unit === 'in' ? 0.15 : 4)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Total Depth h ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.02 : 0.5}
                    value={input.tslotTotalDepthH ?? (unit === 'in' ? 0.906 : 23)}
                    onChange={(e) =>
                      setNum('tslotTotalDepthH', e.target.value, unit === 'in' ? 0.35 : 9)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Stud Ø ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.03125 : 0.5}
                    value={input.tslotStudDia ?? (unit === 'in' ? 0.472 : 12)}
                    onChange={(e) =>
                      setNum('tslotStudDia', e.target.value, unit === 'in' ? 0.2 : 5)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Tighten Torque (Nm)
                  </label>
                  <input
                    type="number"
                    step={2}
                    min={10}
                    max={240}
                    value={input.tslotTorqueNm ?? 68}
                    onChange={(e) => setNum('tslotTorqueNm', e.target.value, 10)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 space-y-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Awkward Workpiece Shape
                  </label>
                  <select
                    value={input.tslotWorkpieceShape ?? 'tapered-wedge-casting'}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        tslotWorkpieceShape: e.target.value as TSlotWorkpieceShape,
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    <option value="tapered-wedge-casting">Draft-Angled / Tapered Casting</option>
                    <option value="round-tube-bar">Round Rollcage Tube / Bar</option>
                    <option value="irregular-bracket-flange">Irregular Welded Bracket / Gusset</option>
                    <option value="stepped-plate">Thin Stepped Plate on Parallels</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Workpiece Alloy
                  </label>
                  <select
                    value={input.tslotWorkpieceAlloy ?? 'mild-steel'}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        tslotWorkpieceAlloy: e.target.value as TSlotWorkpieceAlloy,
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    {Object.entries(TSLOT_WORKPIECE_SPECS).map(([id, spec]) => (
                      <option key={id} value={id}>
                        {spec.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Jaw / Toe Alloy
                  </label>
                  <select
                    value={input.materialId}
                    onChange={(e) =>
                      onChange({ ...input, materialId: e.target.value as JawMaterialId })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    {Object.values(JAW_MATERIAL_SPECS).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Front Reach A ({unit})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.05 : 1}
                      value={input.tslotReachArmA ?? (unit === 'in' ? 0.95 : 24)}
                      onChange={(e) =>
                        setNum('tslotReachArmA', e.target.value, unit === 'in' ? 0.4 : 10)
                      }
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Rear Heel B ({unit})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.05 : 1}
                      value={input.tslotHeelArmB ?? (unit === 'in' ? 1.5 : 38)}
                      onChange={(e) =>
                        setNum('tslotHeelArmB', e.target.value, unit === 'in' ? 0.5 : 12)
                      }
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Clamp Height ({unit})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.05 : 1}
                      value={input.tslotWorkpieceHeight ?? (unit === 'in' ? 0.95 : 24)}
                      onChange={(e) =>
                        setNum('tslotWorkpieceHeight', e.target.value, unit === 'in' ? 0.3 : 8)
                      }
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Body Width ({unit})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.05 : 1}
                      value={input.tslotBodyWidth ?? (unit === 'in' ? 1.1 : 28)}
                      onChange={(e) =>
                        setNum('tslotBodyWidth', e.target.value, unit === 'in' ? 0.6 : 16)
                      }
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {input.toolId === 'broaching-guide' && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Broach Profile &amp; Shim Setup
              </h2>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Broach Type
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ['square-hole', 'Square'],
                      ['keyway', 'Keyway'],
                      ['hex-hole', 'Hex Hole'],
                    ] as Array<[BroachType, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChange({ ...input, broachType: id })}
                      className={`px-2 py-1.5 text-xs font-medium rounded border cursor-pointer ${
                        (input.broachType ?? 'square-hole') === id
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Workpiece Hub Alloy
                </label>
                <select
                  value={input.broachWorkAlloy ?? 'mild-steel'}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      broachWorkAlloy: e.target.value as BroachWorkpieceAlloy,
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  {Object.entries(BROACH_WORKPIECE_SPECS).map(([id, spec]) => (
                    <option key={id} value={id}>
                      {spec.label}
                    </option>
                  ))}
                </select>
              </div>

              {(input.broachType ?? 'square-hole') !== 'keyway' ? (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Flat Size A/F ({unit})
                      </label>
                      <input
                        type="number"
                        step={unit === 'in' ? 0.015625 : 0.5}
                        value={input.broachFlatSize ?? (unit === 'in' ? 0.5 : 12.7)}
                        onChange={(e) =>
                          setNum('broachFlatSize', e.target.value, unit === 'in' ? 0.12 : 3.0)
                        }
                        className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Pilot Override ({unit})
                      </label>
                      <input
                        type="number"
                        step={unit === 'in' ? 0.01 : 0.1}
                        min={0}
                        placeholder="0 = Auto"
                        value={input.broachPilotOverride ?? 0}
                        onChange={(e) =>
                          setNum('broachPilotOverride', e.target.value, 0)
                        }
                        className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Pilot Drill Standard
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          ['commercial-relieved', 'Commercial (~1.03×)'],
                          ['precision-full-flat', 'Precision Full-Flat'],
                        ] as Array<[SquarePilotMode, string]>
                      ).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() =>
                            onChange({
                              ...input,
                              squarePilotMode: mode,
                              broachPilotOverride: 0,
                            })
                          }
                          className={`px-2 py-1.5 text-[11px] font-medium rounded border cursor-pointer ${
                            (input.squarePilotMode ?? 'commercial-relieved') === mode
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Commercial +3% pilot clears flat walls cleanly without binding; precision leaves sharp full flat walls.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Hub Bore Ø ({unit})
                      </label>
                      <input
                        type="number"
                        step={unit === 'in' ? 0.03125 : 0.5}
                        value={input.broachBoreDia ?? (unit === 'in' ? 1.0 : 25.4)}
                        onChange={(e) =>
                          setNum('broachBoreDia', e.target.value, unit === 'in' ? 0.2 : 5.0)
                        }
                        className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const boreMm =
                          (input.broachBoreDia ?? (unit === 'in' ? 1.0 : 25.4)) *
                          (unit === 'in' ? 25.4 : 1);
                        const din = getRecommendedDinKeywayForBore(boreMm);
                        const s = unit === 'in' ? 1 / 25.4 : 1;
                        onChange({
                          ...input,
                          broachKeyWidth: Number((din.widthMm * s).toFixed(unit === 'in' ? 3 : 2)),
                          broachKeyDepth: Number((din.depthMm * s).toFixed(unit === 'in' ? 3 : 2)),
                        });
                      }}
                      className="px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Auto DIN Key
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Key Width b ({unit})
                      </label>
                      <input
                        type="number"
                        step={unit === 'in' ? 0.015625 : 0.5}
                        value={input.broachKeyWidth ?? (unit === 'in' ? 0.25 : 6.0)}
                        onChange={(e) =>
                          setNum('broachKeyWidth', e.target.value, unit === 'in' ? 0.08 : 2.0)
                        }
                        className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Key Depth t₂ ({unit})
                      </label>
                      <input
                        type="number"
                        step={unit === 'in' ? 0.01 : 0.1}
                        value={input.broachKeyDepth ?? (unit === 'in' ? 0.125 : 2.8)}
                        onChange={(e) =>
                          setNum('broachKeyDepth', e.target.value, unit === 'in' ? 0.03 : 0.8)
                        }
                        className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Boss Cut Length ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.05 : 1}
                    value={input.broachBossLength ?? (unit === 'in' ? 1.0 : 25.0)}
                    onChange={(e) =>
                      setNum('broachBossLength', e.target.value, unit === 'in' ? 0.16 : 4.0)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Hub Outer OD ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.05 : 1}
                    value={input.broachHubOD ?? (unit === 'in' ? 1.75 : 42.0)}
                    onChange={(e) =>
                      setNum('broachHubOD', e.target.value, unit === 'in' ? 0.4 : 10.0)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div className="col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-medium text-slate-600">
                      Shim Step Thickness ({unit})
                    </label>
                    <div className="flex gap-1">
                      {(unit === 'in' ? [0.02, 0.04, 0.062] : [0.5, 1.0, 1.5]).map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => onChange({ ...input, broachShimThickness: val })}
                          className={`px-1.5 py-0.5 text-[10px] font-mono rounded border cursor-pointer ${
                            Math.abs((input.broachShimThickness ?? 1.0) - val) < 0.005
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {val}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={input.broachShimThickness ?? (unit === 'in' ? 0.04 : 1.0)}
                    onChange={(e) =>
                      setNum('broachShimThickness', e.target.value, unit === 'in' ? 0.01 : 0.25)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Tooth Pitch ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.02 : 0.5}
                    value={input.broachToothPitch ?? (unit === 'in' ? 0.25 : 6.5)}
                    onChange={(e) =>
                      setNum('broachToothPitch', e.target.value, unit === 'in' ? 0.1 : 2.5)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Rise / Tooth ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.0005 : 0.01}
                    value={input.broachRisePerTooth ?? (unit === 'in' ? 0.002 : 0.05)}
                    onChange={(e) =>
                      setNum('broachRisePerTooth', e.target.value, unit === 'in' ? 0.0005 : 0.015)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
              </div>
            </div>
          )}

          {input.toolId === 'shrinker-stretcher-jaws' && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Shrinker / Stretcher Jaw Geometry
              </h2>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Jaw Action
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ['shrink', 'Shrinker'],
                      ['stretch', 'Stretcher'],
                      ['paired-set', 'Paired Set'],
                    ] as Array<[JawToolAction, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChange({ ...input, jawAction: id })}
                      className={`px-2 py-1.5 text-xs font-medium rounded border cursor-pointer ${
                        input.jawAction === id
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Working Face Profile
                </label>
                <select
                  value={input.faceStyle}
                  onChange={(e) =>
                    onChange({ ...input, faceStyle: e.target.value as JawFaceStyle })
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  <option value="serrated-steel">Cross-Hatched / Serrated Steel</option>
                  <option value="smooth-radius">Smooth Radius Non-Marring (Alu)</option>
                  <option value="polyurethane-95a">95A Polyurethane Insert Pad</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Housing Block Material
                </label>
                <select
                  value={input.housingMaterialId}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      housingMaterialId: e.target.value as ToolMakingInput['housingMaterialId'],
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  <option value="chromoly-4140">4140 Chromoly (Tough Shock Body)</option>
                  <option value="o1-tool-steel">O1 Oil-Hardening Tool Steel</option>
                  <option value="d2-tool-steel">D2 Air-Hardening Tool Steel</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Ramp Angle (°)
                  </label>
                  <input
                    type="number"
                    step={1}
                    min={18}
                    max={38}
                    value={input.wedgeRampAngleDeg}
                    onChange={(e) => setNum('wedgeRampAngleDeg', e.target.value, 18)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Press Stroke ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.01 : 0.2}
                    value={input.verticalStroke}
                    onChange={(e) => setNum('verticalStroke', e.target.value, unit === 'in' ? 0.02 : 0.5)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Parting Gap ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={input.partingGap}
                    onChange={(e) => setNum('partingGap', e.target.value, unit === 'in' ? 0.01 : 0.25)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Spring Bore Ø ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.01 : 0.25}
                    value={input.springPocketDia}
                    onChange={(e) => setNum('springPocketDia', e.target.value, unit === 'in' ? 0.1 : 3)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                {input.faceStyle === 'serrated-steel' && (
                  <>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Tooth Pitch ({unit})
                      </label>
                      <input
                        type="number"
                        step={unit === 'in' ? 0.005 : 0.1}
                        value={input.serrationPitch}
                        onChange={(e) =>
                          setNum('serrationPitch', e.target.value, unit === 'in' ? 0.02 : 0.6)
                        }
                        className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Tooth Depth ({unit})
                      </label>
                      <input
                        type="number"
                        step={unit === 'in' ? 0.002 : 0.05}
                        value={input.serrationDepth}
                        onChange={(e) =>
                          setNum('serrationDepth', e.target.value, unit === 'in' ? 0.005 : 0.15)
                        }
                        className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {input.toolId === 'joggling-dies' && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Joggling Die Step Geometry
              </h2>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Joggle Die Style
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ['straight-lap', 'Straight Lap Step'],
                      ['curved-flange-walk', 'Curved Flange Walk'],
                    ] as Array<[JoggleDieStyle, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChange({ ...input, joggleStyle: id })}
                      className={`px-2 py-1.5 text-xs font-medium rounded border cursor-pointer ${
                        input.joggleStyle === id
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Step Offset Depth ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={input.joggleOffsetDepth}
                    onChange={(e) =>
                      setNum('joggleOffsetDepth', e.target.value, unit === 'in' ? 0.02 : 0.5)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Ramp Run ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.01 : 0.25}
                    value={input.joggleRampLength}
                    onChange={(e) =>
                      setNum('joggleRampLength', e.target.value, unit === 'in' ? 0.08 : 2.0)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Lap Shelf Width ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.02 : 0.5}
                    value={input.joggleLapWidth}
                    onChange={(e) =>
                      setNum('joggleLapWidth', e.target.value, unit === 'in' ? 0.25 : 6.0)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Step Corner R ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={input.joggleEdgeRadius}
                    onChange={(e) =>
                      setNum('joggleEdgeRadius', e.target.value, unit === 'in' ? 0.015 : 0.4)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
              </div>
            </div>
          )}

          {input.toolId === 'bead-forming-dies' && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Bead Forming Die Geometry
              </h2>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Bead Swage Profile
                </label>
                <select
                  value={input.beadProfileType}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      beadProfileType: e.target.value as BeadDieProfileType,
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  <option value="round-rib">Semi-Round Stiffening Rib</option>
                  <option value="flat-top-hat">Trapezoidal Flat-Top Channel</option>
                  <option value="edge-flute">Tapered Edge Flute / Louver</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Male Bead Width ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.02 : 0.5}
                    value={input.beadWidth}
                    onChange={(e) =>
                      setNum('beadWidth', e.target.value, unit === 'in' ? 0.15 : 4.0)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Draw Depth ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.01 : 0.2}
                    value={input.beadDepth}
                    onChange={(e) =>
                      setNum('beadDepth', e.target.value, unit === 'in' ? 0.04 : 1.0)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Shoulder Radius ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={input.beadCornerRadius}
                    onChange={(e) =>
                      setNum('beadCornerRadius', e.target.value, unit === 'in' ? 0.02 : 0.5)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Walk Lead Crown ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.01 : 0.2}
                    value={input.beadLeadCrownRadius}
                    onChange={(e) =>
                      setNum('beadLeadCrownRadius', e.target.value, unit === 'in' ? 0.02 : 0.5)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
              </div>
            </div>
          )}
        </aside>

        {/* Right Engineering Viewport & Manufacturing Schedule */}
        <section className="lg:col-span-8 xl:col-span-9 space-y-4">
          {/* 4-Tile Engineering KPI Strip */}
          {input.toolId === 't-slot-clamps' && result.tslotSummary ? (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Machined T-Nut Fit
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-600">
                  {result.tslotSummary.tnutNeckWidth.toFixed(dec)} × {result.tslotSummary.tnutWingWidth.toFixed(dec)} {unit}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  {result.tslotSummary.studThreadLabel} · Total H {result.tslotSummary.tnutTotalHeight.toFixed(dec)} {unit}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Horizontal Edge Bite
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {result.tslotSummary.horizontalEdgeBiteKN} kN
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  Stud {result.tslotSummary.studAxialTensionKN} kN · {result.tslotSummary.leverageRatio}× ratio
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Downward Pull-Down
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {result.tslotSummary.verticalPulldownForceKN} kN
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  {result.tslotSummary.downwardToeAngleDeg}° toe cant · Heel {result.tslotSummary.recommendedStepHeelHeight.toFixed(smallDec)} {unit}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Safe Cut Resistance
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {result.tslotSummary.safeCuttingResistanceKN} kN
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  FOS {result.tslotSummary.safetyFactorVsCut}× vs rough cut · {result.heatTreatJaw.targetHrc}
                </div>
              </div>
            </div>
          ) : input.toolId === 'broaching-guide' && result.broachSummary ? (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  {result.broachSummary.broachType === 'keyway'
                    ? 'Hub Bore / Slotted Guide'
                    : 'Recommended Pilot Drill'}
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-600">
                  {result.broachSummary.broachType === 'keyway'
                    ? `Ø${result.broachSummary.recommendedPilotDia.toFixed(dec)} ${unit}`
                    : result.broachSummary.nearestMetricDrill}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  {result.broachSummary.broachType === 'keyway'
                    ? result.broachSummary.bushingSizeLabel
                    : `${result.broachSummary.nearestFractionalDrill} · Target Ø${result.broachSummary.recommendedPilotDia.toFixed(dec)} ${unit}`}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  {result.broachSummary.broachType === 'keyway'
                    ? 'Caliper Bore-to-Roof M'
                    : 'Corner Diagonal & Cut'}
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {result.broachSummary.broachType === 'keyway'
                    ? `${result.broachSummary.caliperBoreToKeyRoof.toFixed(dec)} ${unit}`
                    : `${result.broachSummary.diagonalSize.toFixed(dec)} ${unit}`}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  {result.broachSummary.broachType === 'keyway'
                    ? `Sagitta ${result.broachSummary.chordSagittaDrop.toFixed(dec)} ${unit} · Wall ${result.broachSummary.minHubWallAtCorner.toFixed(dec)} ${unit}`
                    : `Cut ${result.broachSummary.cornerCutDepth.toFixed(dec)} ${unit}/corner · Chamfer Ø${result.broachSummary.leadChamferDia.toFixed(smallDec)}`}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Shim Passes &amp; Stack
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {result.broachSummary.totalPasses} Pass{result.broachSummary.totalPasses === 1 ? '' : 'es'}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  Max stack: {result.broachSummary.passes[result.broachSummary.passes.length - 1]?.shimStackLabel ?? '0'} · {result.broachSummary.activeTeethEngaged} teeth
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Peak Arbor Press Force
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {result.broachSummary.peakArborForceKN} kN
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  {result.broachSummary.peakArborForceTons} US Tons · {BROACH_WORKPIECE_SPECS[input.broachWorkAlloy ?? 'mild-steel'].label.split(' ')[0]}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Shared Frame Envelope
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {input.cartridgeWidth.toFixed(smallDec)} × {input.cartridgeDepth.toFixed(smallDec)} {unit}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  Clevis Pin {result.pinFitSpec}
                </div>
              </div>

              {input.toolId === 'shrinker-stretcher-jaws' && (
                <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                  <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                    Horizontal Jaw Travel
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-600">
                    {result.horizontalSlidePerStroke.toFixed(dec)} {unit} / half
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                    {input.wedgeRampAngleDeg}° ramp · {result.mechanicalAdvantage}× mech gain
                  </div>
                </div>
              )}

              {input.toolId === 'joggling-dies' && (
                <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                  <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                    Step Clearance &amp; Angle
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-600">
                    {result.joggleHorizontalClearance.toFixed(dec)} {unit}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                    {result.joggleTransitionAngleDeg}° ramp · +{result.joggleArcAllowance.toFixed(dec)} {unit} draw
                  </div>
                </div>
              )}

              {input.toolId === 'bead-forming-dies' && (
                <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                  <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                    Female Channel Cavity
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-600">
                    {result.beadFemaleWidth.toFixed(dec)} × {result.beadFemaleDepth.toFixed(dec)} {unit}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                    {result.beadDrawStrainPct}% draw stretch · Ø{result.beadGuidePinDia.toFixed(dec)} {unit} dowels
                  </div>
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Design Press Load
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {result.recommendedRamForceKN} kN
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  {result.recommendedRamForceTons} US Tons @ {input.targetSheetThickness.toFixed(dec)} {unit}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Hardness &amp; Mass
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {result.heatTreatJaw.targetHrc}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  Net {convertMassFromKg(result.totalFinishedMassKg, unit).toFixed(2)} {massUnitLabel(unit)} · Stock {convertMassFromKg(result.totalRawStockMassKg, unit).toFixed(2)} {massUnitLabel(unit)}
                </div>
              </div>
            </div>
          )}

          {/* Warnings */}
          {result.warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 space-y-1">
              {result.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* View Switcher & Direct Tool Exports */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2">
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  ['split', 'Split (3D + 2D)'],
                  ['3d', '3D Assembly'],
                  ['2d', '2D Shop Blueprint'],
                  ['ops', 'Machining Ops & BOM'],
                ] as Array<[ToolViewMode, string]>
              ).map(([modeId, label]) => (
                <button
                  key={modeId}
                  type="button"
                  onClick={() => setViewMode(modeId)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap shrink-0 ${
                    viewMode === modeId
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => exportToolMakingBlueprintSVG(input, result, unit)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5 text-blue-600" />
                Blueprint SVG
              </button>
              <button
                type="button"
                onClick={() => exportToolMakingDXF(input, result, unit)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                2D DXF
              </button>
              <button
                type="button"
                onClick={() => exportToolMakingCSV(input, result, unit)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                BOM &amp; Ops CSV
              </button>
              <button
                type="button"
                onClick={() => exportToolMakingSheetHTML(input, result, unit)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded cursor-pointer whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5 text-slate-700" />
                Shop Sheet
              </button>
            </div>
          </div>

          {/* 3D Interactive CAD Assembly */}
          {(viewMode === 'split' || viewMode === '3d') && (
            <Jaw3DViewport input={input} result={result} unit={unit} />
          )}

          {/* 2D Orthographic Shop Blueprint */}
          {(viewMode === 'split' || viewMode === '2d') && renderBlueprintSVG()}

          {/* Heat Treatment + Machining BOM & Operations */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Flame className="w-4 h-4 text-amber-600" />
                Heat-Treatment &amp; Tempering Recipe
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                <div>
                  <dt className="text-slate-500">Working Face Alloy</dt>
                  <dd className="font-semibold text-slate-900">{result.heatTreatJaw.alloyName}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Target Hardness</dt>
                  <dd className="font-mono font-semibold text-blue-700">{result.heatTreatJaw.targetHrc}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Austenitize</dt>
                  <dd className="font-mono text-slate-800">{result.heatTreatJaw.austenitizeC}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Quench Medium</dt>
                  <dd className="text-slate-800">{result.heatTreatJaw.quenchMedium}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-slate-500">Temper Schedule</dt>
                  <dd className="text-slate-800">{result.heatTreatJaw.temperSchedule}</dd>
                </div>
                <div className="col-span-2 text-slate-600 bg-slate-50 border border-slate-200 rounded p-2">
                  {result.heatTreatJaw.distortionNote}
                </div>
              </dl>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Hammer className="w-4 h-4 text-blue-600" />
                {input.toolId === 't-slot-clamps'
                  ? 'T-Nut Undercut Fit, Anti-Lift & Surface Check'
                  : input.toolId === 'broaching-guide'
                    ? 'Pilot Bore, Hub Wall & Tooth Engagement'
                    : 'Fits, Clearances & Spring Check'}
              </div>
              {input.toolId === 't-slot-clamps' && result.tslotSummary ? (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div>
                    <dt className="text-slate-500">T-Nut Neck / Wing</dt>
                    <dd className="font-mono font-semibold text-slate-900">
                      {result.tslotSummary.tnutNeckWidth.toFixed(dec)} / {result.tslotSummary.tnutWingWidth.toFixed(dec)} {unit}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Slot Deck Margin</dt>
                    <dd className="font-mono font-semibold text-emerald-700">
                      -{unit === 'in' ? '0.040"' : '1.0 mm'} below table
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Tightening Torque</dt>
                    <dd className="font-mono text-slate-800">
                      {result.tslotSummary.recommendedTighteningTorqueNm} Nm ({result.tslotSummary.recommendedTighteningTorqueFtLb} ft·lb)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Min Thread Depth</dt>
                    <dd className="font-mono text-slate-800">
                      {result.tslotSummary.minThreadEngagement.toFixed(dec)} {unit} (stake bottom!)
                    </dd>
                  </div>
                  <div className="col-span-2 text-slate-600 bg-slate-50 border border-slate-200 rounded p-2 space-y-1">
                    <div>{result.tslotSummary.antiLiftCheckNote}</div>
                    <div className="text-slate-500">{result.tslotSummary.marProtectionNote}</div>
                  </div>
                </dl>
              ) : input.toolId === 'broaching-guide' && result.broachSummary ? (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div>
                    <dt className="text-slate-500">Guide / Bushing</dt>
                    <dd className="font-mono font-semibold text-slate-900">
                      {result.broachSummary.bushingSizeLabel}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Lead-In Chamfer</dt>
                    <dd className="font-mono font-semibold text-slate-900">
                      Ø{result.broachSummary.leadChamferDia.toFixed(dec)} {unit} × 45°
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Min Hub Wall</dt>
                    <dd className="font-mono text-slate-800">
                      {result.broachSummary.minHubWallAtCorner.toFixed(dec)} {unit}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Teeth in Cut</dt>
                    <dd className="font-mono text-emerald-700 font-semibold">
                      {result.broachSummary.activeTeethEngaged} teeth engaged
                    </dd>
                  </div>
                  <div className="col-span-2 text-slate-600 bg-slate-50 border border-slate-200 rounded p-2">
                    {BROACH_WORKPIECE_SPECS[input.broachWorkAlloy ?? 'mild-steel'].speedNote}
                  </div>
                </dl>
              ) : (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div>
                    <dt className="text-slate-500">Guide / Slide Fit</dt>
                    <dd className="font-mono font-semibold text-slate-900">{result.slidingFitClearance}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Clevis Pin Bore</dt>
                    <dd className="font-mono font-semibold text-slate-900">{result.pinFitSpec}</dd>
                  </div>
                  {input.toolId === 'shrinker-stretcher-jaws' ? (
                    <>
                      <div>
                        <dt className="text-slate-500">Return Spring Size</dt>
                        <dd className="font-mono text-slate-800">
                          Wire {result.springWireDia.toFixed(dec)} × L{result.springFreeLength.toFixed(smallDec)} {unit}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Spring Bind Margin</dt>
                        <dd className="font-mono text-emerald-700 font-semibold">
                          +{result.springBindClearance.toFixed(dec)} {unit}
                        </dd>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <dt className="text-slate-500">Alignment Dowels</dt>
                        <dd className="font-mono text-slate-800">
                          Ø{result.beadGuidePinDia.toFixed(dec)} {unit} H7/g6
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Die Interchange</dt>
                        <dd className="text-emerald-700 font-semibold">
                          Drop-in shared frame cartridge
                        </dd>
                      </div>
                    </>
                  )}
                  <div className="col-span-2 text-slate-600 bg-slate-50 border border-slate-200 rounded p-2">
                    All three tool sets share identical {input.cartridgeWidth.toFixed(smallDec)} × {input.cartridgeDepth.toFixed(smallDec)} {unit} mounting tangs and Ø{input.drivePinDia.toFixed(dec)} {unit} pin centers.
                  </div>
                </dl>
              )}
            </div>
          </div>

          {/* Pass-by-Pass Shim Thickness & Caliper Check Table (Broaching) */}
          {input.toolId === 'broaching-guide' && result.broachSummary && (
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Wrench className="w-4 h-4 text-blue-600" />
                  Pass-by-Pass Shim Thickness &amp; Caliper Check Schedule
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {result.broachSummary.broachType === 'keyway'
                    ? `Target Bore-to-Roof M = ${result.broachSummary.caliperBoreToKeyRoof.toFixed(dec)} ${unit}`
                    : `Target Corner Diag = ${result.broachSummary.diagonalSize.toFixed(dec)} ${unit}`}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-2 px-3 font-semibold">Pass #</th>
                      <th className="py-2 px-3 font-semibold">Stage</th>
                      <th className="py-2 px-3 font-semibold text-right">Shim Added</th>
                      <th className="py-2 px-3 font-semibold text-right">Total Shim Stack</th>
                      <th className="py-2 px-3 font-semibold text-right">Cut / Pass</th>
                      <th className="py-2 px-3 font-semibold text-right">Caliper Check ({unit})</th>
                      <th className="py-2 px-3 font-semibold text-right">Est. Press Force</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {result.broachSummary.passes.map((pass) => (
                      <tr key={pass.passNumber} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-mono font-bold text-blue-700">
                          #{pass.passNumber}
                        </td>
                        <td className="py-2 px-3 font-medium text-slate-900">{pass.label}</td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-700">
                          {pass.shimAdded === 0 ? '—' : `+${pass.shimAdded.toFixed(dec)} ${unit}`}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right font-semibold text-blue-700">
                          {pass.shimStackLabel}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-700">
                          {pass.cutDepthThisPass.toFixed(dec)} {unit}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right font-semibold text-slate-900">
                          {pass.caliperCheckDim.toFixed(dec)}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-700">
                          {pass.passForceKN} kN ({pass.passForceTons}T)
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Raw Stock & Hardware BOM Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Wrench className="w-4 h-4 text-blue-600" />
                Machining Stock &amp; Hardware Bill of Materials
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {result.bom.length} line items
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2 px-3 font-semibold">#</th>
                    <th className="py-2 px-3 font-semibold">Part / Component</th>
                    <th className="py-2 px-3 font-semibold text-right">Qty</th>
                    <th className="py-2 px-3 font-semibold">Material</th>
                    <th className="py-2 px-3 font-semibold">Raw Stock Cut</th>
                    <th className="py-2 px-3 font-semibold">Finished Size</th>
                    <th className="py-2 px-3 font-semibold">Tolerance / Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {result.bom.map((row) => (
                    <tr key={row.itemNo} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-500">
                        {row.itemNo}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-900">{row.partName}</td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-right font-semibold">
                        {row.qty}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">{row.material}</td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                        {row.rawStockSize}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900">
                        {row.finishedSize}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">
                        <span className="font-mono text-slate-800">{row.toleranceSpec}</span>
                        <span className="text-slate-500"> · {row.notes}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Step-by-Step Machining Operations Plan */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Machining Operation Sequence (OP 10 – OP {result.machiningOps.length * 10})
              </h3>
              <span className="text-xs text-slate-500">Manual Mill / CNC Setup Sheet</span>
            </div>
            <div className="divide-y divide-slate-200">
              {result.machiningOps.map((op) => (
                <div key={op.opNumber} className="p-3.5 grid grid-cols-1 md:grid-cols-12 gap-2 text-xs">
                  <div className="md:col-span-3">
                    <span className="font-mono font-bold text-blue-700 mr-2">{op.opNumber}</span>
                    <span className="font-semibold text-slate-900">{op.operation}</span>
                    <div className="text-[11px] text-slate-500 mt-0.5">{op.machine}</div>
                  </div>
                  <div className="md:col-span-3 text-slate-600">
                    <div className="font-medium text-slate-700">{op.workholding}</div>
                    <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                      {op.datumAndTolerance}
                    </div>
                  </div>
                  <div className="md:col-span-6 text-slate-700 leading-relaxed">
                    {op.instruction}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
