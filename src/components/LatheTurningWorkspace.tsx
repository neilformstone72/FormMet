import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Flame,
  Gauge,
  Layers,
  Printer,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import {
  applyLatheMachinePreset,
  buildLatheSetupSheetHtml,
  calculateLatheTurning,
  LATHE_MACHINES,
  LATHE_MATERIALS,
  LATHE_PART_PRESETS,
  LATHE_TOOLING,
  LatheCoolantMode,
  LatheMachinePresetId,
  LatheMaterialId,
  LathePartType,
  LathePresetDef,
  LatheToolingId,
  LatheTurningInput,
  LatheTurningResult,
  recommendedVcForCombo,
} from '../utils/latheTurningMath';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';
import { TaperTurningPanel } from './TaperTurningPanel';
import { createDefaultTaperTurningInput, TaperTurningInput } from '../utils/taperTurningMath';

interface LatheTurningWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  input: LatheTurningInput;
  onChange: (next: LatheTurningInput) => void;
  onReset: () => void;
}

const MM_PER_IN = 25.4;
const SFM_PER_MMIN = 3.28084;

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

function fmtLen(mm: number, unit: UnitSystem, decMm = 1): string {
  if (unit === 'in') {
    return `${(mm / MM_PER_IN).toFixed(decMm + 2)} in`;
  }
  return `${mm.toFixed(decMm)} mm`;
}

function fmtSpeed(mMin: number, unit: UnitSystem): string {
  if (unit === 'in') {
    return `${Math.round(mMin * SFM_PER_MMIN)} SFM`;
  }
  return `${mMin.toFixed(1)} m/min`;
}

function fmtFeed(mmRev: number, unit: UnitSystem): string {
  if (unit === 'in') {
    return `${(mmRev / MM_PER_IN).toFixed(4)} IPR`;
  }
  return `${mmRev.toFixed(3)} mm/rev`;
}

interface CrossSectionBlueprintProps {
  input: LatheTurningInput;
  result: LatheTurningResult;
  unit: UnitSystem;
  showToolVectors: boolean;
}

const CrossSectionBlueprint: React.FC<CrossSectionBlueprintProps> = ({
  input,
  result,
  unit,
  showToolVectors,
}) => {
  const W = 720;
  const H = 310;
  const cx = W * 0.5;
  const baseBottomY = 252;

  const od = Math.max(20, input.outerDiaMm);
  const id = Math.max(10, Math.min(od - 3, input.hubBoreMm));
  const barrelOd =
    input.partType === 'brake-bell'
      ? Math.max(id + 14, Math.min(od - 16, input.barrelDiaMm))
      : od;
  const spigotOd =
    input.partType === 'spigot-ring'
      ? od
      : Math.max(id, Math.min(barrelOd - 6, input.wheelSpigotDiaMm));
  const overallH = Math.max(4, input.overallHeightMm);
  const hatT = Math.max(3, Math.min(overallH, input.hatFlangeThickMm));
  const rotorT = Math.max(4, Math.min(overallH, input.rotorFlangeThickMm));
  const rearBevel = Math.max(0, Math.min(10, input.rearBevelMm));
  const rotorPcd = Math.max(barrelOd + 8, Math.min(od - 10, input.rotorPcdMm));

  // Total axial stack height for scaling (include wheel spigot projection)
  const spigotLipH =
    input.partType === 'brake-bell'
      ? 10
      : input.partType === 'wheel-spacer'
        ? hatT
        : 0;
  const totalDrawH = overallH + spigotLipH;

  // Compute uniform scale that fits nicely inside [W-190, H-110]
  const availW = W - 210;
  const availH = 165;
  const scale = Math.min(availW / od, availH / Math.max(12, totalDrawH));

  const sx = (rMm: number) => rMm * scale;
  const sy = (zMm: number) => zMm * scale;

  // Build left/right half-section polygon points (mirrored around cx)
  // Coordinates in (radiusMm, heightFromRearFaceMm), with z=0 at rear hub/rotor datum
  const buildHalfProfile = (sign: 1 | -1): string => {
    const pt = (rMm: number, zMm: number) =>
      `${(cx + sign * sx(rMm)).toFixed(1)},${(baseBottomY - sy(zMm)).toFixed(1)}`;

    if (input.partType === 'brake-bell') {
      const rOd = od * 0.5;
      const rBarrelOd = barrelOd * 0.5;
      const rBarrelId = Math.max(id * 0.5 + 5, rBarrelOd - 8);
      const rSpigotOd = spigotOd * 0.5;
      const rId = id * 0.5;
      const bev = Math.min(rearBevel, Math.max(0, hatT - 1.5), Math.max(0, rBarrelId - rId - 1));
      const zHubRear = overallH - hatT;
      const zHubFront = overallH;
      const zSpigotTop = overallH + spigotLipH;
      const ch = Math.min(1.5, spigotLipH * 0.35);

      // Clockwise around the solid right half-section (or symmetric on left)
      const pts: Array<[number, number]> = [
        [rOd, 0], // outer bottom of rotor flange
        [rOd, rotorT], // outer top of rotor flange
        [rBarrelOd, rotorT], // barrel root outer
        [rBarrelOd, zHubFront], // top of barrel / wheel face
        [rSpigotOd, zHubFront], // wheel spigot base
        [rSpigotOd, zSpigotTop - ch], // spigot OD before chamfer
        [Math.max(rId + 0.5, rSpigotOd - ch), zSpigotTop], // spigot top
        [rId, zSpigotTop], // spigot bore top
        [rId, zHubRear + bev], // hub bore down to rear bevel start
        [rId + bev, zHubRear], // rear hub-taper relief bevel end
        [rBarrelId, zHubRear], // underside of hub face
        [rBarrelId, 0], // inside bore of barrel down to rotor datum
      ];
      return pts.map(([r, z]) => pt(r, z)).join(' ');
    }

    if (input.partType === 'wheel-spacer') {
      const rOd = od * 0.5;
      const rId = id * 0.5;
      const rSpigotOd = spigotOd * 0.5;
      const rSpigotId = Math.max(rId - 3.5, rSpigotOd - 4);
      const bev = Math.min(rearBevel, overallH * 0.45, Math.max(0, rOd - rId - 2));
      const zFace = overallH;
      const zTop = overallH + spigotLipH;
      const ch = Math.min(1.5, spigotLipH * 0.35);

      const pts: Array<[number, number]> = [
        [rOd, 0],
        [rOd, zFace],
        [rSpigotOd, zFace],
        [rSpigotOd, zTop - ch],
        [Math.max(rSpigotId + 0.5, rSpigotOd - ch), zTop],
        [rSpigotId, zTop],
        [rSpigotId, Math.max(0, zFace - 2)],
        [rId, Math.max(bev, zFace - 2)],
        [rId, bev],
        [rId + bev, 0],
      ];
      return pts.map(([r, z]) => pt(r, z)).join(' ');
    }

    // Spigot Ring
    const rOd = od * 0.5;
    const rId = id * 0.5;
    const bev = Math.min(rearBevel, overallH * 0.45, Math.max(0.4, (rOd - rId) * 0.45));
    const chOut = Math.min(1.0, (rOd - rId) * 0.35, overallH * 0.25);

    const pts: Array<[number, number]> = [
      [rOd, 0],
      [rOd, overallH - chOut],
      [rOd - chOut, overallH],
      [rId, overallH],
      [rId, bev],
      [rId + bev, 0],
    ];
    return pts.map(([r, z]) => pt(r, z)).join(' ');
  };

  const rightPoly = buildHalfProfile(1);
  const leftPoly = buildHalfProfile(-1);

  const odLeftX = cx - sx(od * 0.5);
  const odRightX = cx + sx(od * 0.5);
  const topY = baseBottomY - sy(totalDrawH);
  const faceY = baseBottomY - sy(overallH);
  const bevelZ =
    input.partType === 'brake-bell' ? overallH - hatT : 0;
  const bevelY = baseBottomY - sy(bevelZ);

  const partLabel =
    input.partType === 'brake-bell'
      ? 'BRAKE DISC BELL · AXISYMMETRIC SECTION'
      : input.partType === 'wheel-spacer'
        ? 'HUB-CENTRIC WHEEL SPACER · SECTION'
        : 'HUB-CENTRIC SPIGOT RING · SECTION';

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
            Parametric Lathe Cross-Section Blueprint
          </h3>
          <p className="text-[11px] text-slate-500">
            {partLabel} · Scaled live to entered dimensions ({result.material.shortName})
          </p>
        </div>
        <div className="text-[11px] font-mono text-slate-600 tabular-nums">
          Runout Spec ≤ {fmtLen(result.runoutTargetTirMm, unit, 2)} TIR
        </div>
      </div>

      <div className="p-3 bg-white">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto max-h-[320px] select-none"
          role="img"
          aria-label="Parametric lathe cross-section blueprint"
        >
          <defs>
            <pattern id="lathe-grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="#f1f5f9"
                strokeWidth="1"
              />
            </pattern>
            <pattern
              id="lathe-hatch"
              width="7"
              height="7"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line x1="0" y1="0" x2="0" y2="7" stroke="#94a3b8" strokeWidth="1.2" />
            </pattern>
            <marker
              id="dim-arrow"
              viewBox="0 0 8 8"
              refX="4"
              refY="4"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 7 4 L 0 7 z" fill="#475569" />
            </marker>
            <marker
              id="tool-arrow"
              viewBox="0 0 8 8"
              refX="4"
              refY="4"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1 L 7 4 L 0 7 z" fill="#2563eb" />
            </marker>
          </defs>

          {/* Clean Blueprint Grid Background */}
          <rect x="0" y="0" width={W} height={H} fill="url(#lathe-grid)" />
          <rect
            x="1"
            y="1"
            width={W - 2}
            height={H - 2}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="1"
          />

          {/* Spindle Centerline (Axis of Rotation) */}
          <line
            x1={cx}
            y1={20}
            x2={cx}
            y2={H - 18}
            stroke="#dc2626"
            strokeWidth="1"
            strokeDasharray="10 4 2 4"
            opacity="0.7"
          />
          <text
            x={cx + 5}
            y={30}
            fontSize="9.5"
            fontFamily="ui-monospace, monospace"
            fill="#b91c1c"
          >
            CL SPINDLE AXIS
          </text>

          {/* Rotor Mounting PCD Centerlines (Brake Bell Only) */}
          {input.partType === 'brake-bell' && (
            <>
              <line
                x1={cx - sx(rotorPcd * 0.5)}
                y1={baseBottomY - sy(rotorT) - 12}
                x2={cx - sx(rotorPcd * 0.5)}
                y2={baseBottomY + 12}
                stroke="#0284c7"
                strokeWidth="1"
                strokeDasharray="4 3"
              />
              <line
                x1={cx + sx(rotorPcd * 0.5)}
                y1={baseBottomY - sy(rotorT) - 12}
                x2={cx + sx(rotorPcd * 0.5)}
                y2={baseBottomY + 12}
                stroke="#0284c7"
                strokeWidth="1"
                strokeDasharray="4 3"
              />
            </>
          )}

          {/* Solid Hatched Cross-Section Halves */}
          <polygon
            points={rightPoly}
            fill="#e2e8f0"
            stroke="#0f172a"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polygon points={rightPoly} fill="url(#lathe-hatch)" opacity="0.55" />

          <polygon
            points={leftPoly}
            fill="#e2e8f0"
            stroke="#0f172a"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polygon points={leftPoly} fill="url(#lathe-hatch)" opacity="0.55" />

          {/* Rear Hub-Taper Relief Bevel Highlight */}
          {rearBevel > 0 && (
            <>
              <line
                x1={cx + sx(id * 0.5)}
                y1={bevelY - sy(Math.min(rearBevel, 8))}
                x2={cx + sx(id * 0.5 + Math.min(rearBevel, 8))}
                y2={bevelY}
                stroke="#d97706"
                strokeWidth="2.6"
              />
              <line
                x1={cx - sx(id * 0.5)}
                y1={bevelY - sy(Math.min(rearBevel, 8))}
                x2={cx - sx(id * 0.5 + Math.min(rearBevel, 8))}
                y2={bevelY}
                stroke="#d97706"
                strokeWidth="2.6"
              />
              {/* Bevel Leader Callout */}
              <polyline
                points={`${(cx + sx(id * 0.5 + Math.min(rearBevel, 8) * 0.5)).toFixed(1)},${(
                  bevelY - sy(Math.min(rearBevel, 8) * 0.35)
                ).toFixed(1)} ${(cx + sx(id * 0.5) + 32).toFixed(1)},${(bevelY + 24).toFixed(1)} ${(
                  cx + sx(id * 0.5) + 122
                ).toFixed(1)},${(bevelY + 24).toFixed(1)}`}
                fill="none"
                stroke="#b45309"
                strokeWidth="1.1"
              />
              <text
                x={cx + sx(id * 0.5) + 36}
                y={bevelY + 20}
                fontSize="10"
                fontWeight="600"
                fontFamily="ui-monospace, monospace"
                fill="#b45309"
              >
                Rear Bevel {fmtLen(rearBevel, unit, 1)}×45°
              </text>
            </>
          )}

          {/* Dimension Line: Outer Diameter (Bottom) */}
          <line
            x1={odLeftX}
            y1={baseBottomY + 4}
            x2={odLeftX}
            y2={baseBottomY + 34}
            stroke="#94a3b8"
            strokeWidth="0.9"
          />
          <line
            x1={odRightX}
            y1={baseBottomY + 4}
            x2={odRightX}
            y2={baseBottomY + 34}
            stroke="#94a3b8"
            strokeWidth="0.9"
          />
          <line
            x1={odLeftX + 4}
            y1={baseBottomY + 28}
            x2={odRightX - 4}
            y2={baseBottomY + 28}
            stroke="#475569"
            strokeWidth="1"
            markerStart="url(#dim-arrow)"
            markerEnd="url(#dim-arrow)"
          />
          <rect
            x={cx - 56}
            y={baseBottomY + 19}
            width="112"
            height="16"
            fill="#ffffff"
            rx="2"
          />
          <text
            x={cx}
            y={baseBottomY + 30.5}
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="700"
            fontFamily="ui-monospace, monospace"
            fill="#0f172a"
          >
            OD Ø{fmtLen(od, unit, 1)}
          </text>

          {/* Dimension Line: Hub Bore ID (Top) */}
          <line
            x1={cx - sx(id * 0.5)}
            y1={topY - 22}
            x2={cx - sx(id * 0.5)}
            y2={topY - 2}
            stroke="#94a3b8"
            strokeWidth="0.9"
          />
          <line
            x1={cx + sx(id * 0.5)}
            y1={topY - 22}
            x2={cx + sx(id * 0.5)}
            y2={topY - 2}
            stroke="#94a3b8"
            strokeWidth="0.9"
          />
          <line
            x1={cx - sx(id * 0.5) + 4}
            y1={topY - 14}
            x2={cx + sx(id * 0.5) - 4}
            y2={topY - 14}
            stroke="#475569"
            strokeWidth="1"
            markerStart="url(#dim-arrow)"
            markerEnd="url(#dim-arrow)"
          />
          <text
            x={cx}
            y={topY - 25}
            textAnchor="middle"
            fontSize="10"
            fontWeight="600"
            fontFamily="ui-monospace, monospace"
            fill="#0f172a"
          >
            Hub Bore Ø{fmtLen(id, unit, 1)}
          </text>

          {/* Dimension Line: Overall Axial Height (Left) */}
          <line
            x1={odLeftX - 30}
            y1={baseBottomY}
            x2={odLeftX - 4}
            y2={baseBottomY}
            stroke="#94a3b8"
            strokeWidth="0.9"
          />
          <line
            x1={odLeftX - 30}
            y1={faceY}
            x2={
              input.partType === 'brake-bell'
                ? cx - sx(barrelOd * 0.5) - 2
                : odLeftX - 4
            }
            y2={faceY}
            stroke="#94a3b8"
            strokeWidth="0.9"
            strokeDasharray="3 2"
          />
          <line
            x1={odLeftX - 24}
            y1={faceY + 4}
            x2={odLeftX - 24}
            y2={baseBottomY - 4}
            stroke="#475569"
            strokeWidth="1"
            markerStart="url(#dim-arrow)"
            markerEnd="url(#dim-arrow)"
          />
          <text
            x={odLeftX - 32}
            y={(faceY + baseBottomY) * 0.5 + 3}
            textAnchor="end"
            fontSize="10"
            fontWeight="600"
            fontFamily="ui-monospace, monospace"
            fill="#0f172a"
          >
            H {fmtLen(overallH, unit, 1)}
          </text>

          {/* Brake Bell Extra Callouts: Barrel OD & Rotor PCD */}
          {input.partType === 'brake-bell' && (
            <>
              <text
                x={cx + sx(barrelOd * 0.5) + 8}
                y={faceY - 4}
                fontSize="9.5"
                fontFamily="ui-monospace, monospace"
                fill="#334155"
              >
                Barrel Ø{fmtLen(barrelOd, unit, 1)}
              </text>
              <text
                x={cx - sx(rotorPcd * 0.5) - 4}
                y={baseBottomY - sy(rotorT) - 16}
                textAnchor="end"
                fontSize="9.5"
                fontFamily="ui-monospace, monospace"
                fill="#0369a1"
              >
                Rotor PCD Ø{fmtLen(rotorPcd, unit, 1)}
              </text>
            </>
          )}

          {/* Front Wheel Spigot Callout (Bell & Spacer) */}
          {(input.partType === 'brake-bell' || input.partType === 'wheel-spacer') && (
            <text
              x={cx + sx(spigotOd * 0.5) + 8}
              y={topY + 9}
              fontSize="9.5"
              fontWeight="600"
              fontFamily="ui-monospace, monospace"
              fill="#1d4ed8"
            >
              Wheel Spigot Ø{fmtLen(spigotOd, unit, 1)}
            </text>
          )}

          {/* Spigot Ring Wall Thickness Callout */}
          {input.partType === 'spigot-ring' && (
            <text
              x={odRightX + 12}
              y={(topY + baseBottomY) * 0.5 + 3}
              fontSize="10"
              fontWeight="600"
              fontFamily="ui-monospace, monospace"
              fill="#1d4ed8"
            >
              Wall {fmtLen(result.radialWallThickMm, unit, 2)}
            </text>
          )}

          {/* Lathe Tooling Cut Vector Overlays */}
          {showToolVectors && (
            <g>
              {/* OD Turning Vector */}
              <line
                x1={odRightX + 26}
                y1={baseBottomY - sy(overallH * 0.75)}
                x2={odRightX + 6}
                y2={baseBottomY - sy(overallH * 0.75)}
                stroke="#2563eb"
                strokeWidth="1.6"
                markerEnd="url(#tool-arrow)"
              />
              <text
                x={odRightX + 30}
                y={baseBottomY - sy(overallH * 0.75) + 3}
                fontSize="9.5"
                fontWeight="600"
                fontFamily="ui-monospace, monospace"
                fill="#1d4ed8"
              >
                OD Turn · {result.roughOp.recommendedRpm} RPM
              </text>

              {/* Facing Sweep Vector */}
              <line
                x1={odRightX - 4}
                y1={faceY - 10}
                x2={cx + sx(id * 0.5) + 12}
                y2={faceY - 10}
                stroke="#0f766e"
                strokeWidth="1.5"
                strokeDasharray="4 2"
                markerEnd="url(#tool-arrow)"
              />
              <text
                x={odRightX + 10}
                y={faceY - 14}
                fontSize="9"
                fontFamily="ui-monospace, monospace"
                fill="#0f766e"
              >
                Face Sweep ({result.facingFixedRpm}→{result.facingStage2Rpm} RPM)
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Fit & Tolerance Strip */}
      <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50/70 grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
        <div className="text-slate-700">
          <span className="font-semibold text-slate-900">OD Fit Target: </span>
          <span className="font-mono">{result.odFitTargetText}</span>
        </div>
        <div className="text-slate-700">
          <span className="font-semibold text-slate-900">Hub Bore Fit Target: </span>
          <span className="font-mono">{result.idFitTargetText}</span>
        </div>
      </div>
    </div>
  );
};

export const LatheTurningWorkspace: React.FC<LatheTurningWorkspaceProps> = ({
  unit,
  onUnitChange,
  input,
  onChange,
  onReset,
}) => {
  const [showToolVectors, setShowToolVectors] = useState(true);
  const [showAllPresets, setShowAllPresets] = useState(false);
  const [activeView, setActiveView] = useState<'turning' | 'taper'>('turning');
  const [taperInput, setTaperInput] = useState<TaperTurningInput>(() =>
    createDefaultTaperTurningInput()
  );

  const result = useMemo(() => calculateLatheTurning(input, unit), [input, unit]);

  const partPresets = useMemo(
    () =>
      showAllPresets
        ? LATHE_PART_PRESETS
        : LATHE_PART_PRESETS.filter((p) => p.partType === input.partType),
    [input.partType, showAllPresets]
  );

  const patchInput = (patch: Partial<LatheTurningInput>) => {
    onChange({ ...input, ...patch });
  };

  const handleSelectPartType = (nextType: LathePartType) => {
    setActiveView('turning');
    const firstMatch = LATHE_PART_PRESETS.find((p) => p.partType === nextType);
    if (firstMatch) {
      onChange({
        ...input,
        ...firstMatch.patch,
        partType: nextType,
      });
    } else {
      patchInput({ partType: nextType });
    }
  };

  const handleApplyPreset = (preset: LathePresetDef) => {
    onChange({
      ...input,
      ...preset.patch,
    });
  };

  const handleMaterialChange = (materialId: LatheMaterialId) => {
    const mat = LATHE_MATERIALS[materialId];
    // Auto-select sensible insert grade when crossing steel <-> aluminum boundary
    let nextTooling = input.toolingId;
    if (mat.family === 'steel' && input.toolingId === 'carbide-alu-polished') {
      nextTooling = 'carbide-coated-steel';
    } else if (mat.family === 'aluminum' && input.toolingId === 'carbide-coated-steel') {
      nextTooling = 'carbide-alu-polished';
    }
    const nextVc = recommendedVcForCombo(materialId, nextTooling, input.coolant);
    onChange({
      ...input,
      materialId,
      toolingId: nextTooling,
      targetVcMMin: nextVc,
      roughDocMm: mat.roughDocMm,
      roughFeedMmRev: mat.roughFeedMmRev,
      finishDocMm: mat.finishDocMm,
      finishFeedMmRev: mat.finishFeedMmRev,
    });
  };

  const handleToolingChange = (toolingId: LatheToolingId) => {
    const tool = LATHE_TOOLING[toolingId];
    const nextVc = recommendedVcForCombo(input.materialId, toolingId, input.coolant);
    onChange({
      ...input,
      toolingId,
      targetVcMMin: nextVc,
      noseRadiusMm: tool.defaultNoseRadiusMm,
    });
  };

  const handleCoolantChange = (coolant: LatheCoolantMode) => {
    const nextVc = recommendedVcForCombo(input.materialId, input.toolingId, coolant);
    onChange({
      ...input,
      coolant,
      targetVcMMin: nextVc,
    });
  };

  const handleApplyRecommendedCut = () => {
    const mat = LATHE_MATERIALS[input.materialId];
    const tool = LATHE_TOOLING[input.toolingId];
    onChange({
      ...input,
      targetVcMMin: recommendedVcForCombo(input.materialId, input.toolingId, input.coolant),
      roughDocMm: mat.roughDocMm,
      roughFeedMmRev: mat.roughFeedMmRev,
      finishDocMm: mat.finishDocMm,
      finishFeedMmRev: mat.finishFeedMmRev,
      noseRadiusMm: tool.defaultNoseRadiusMm,
    });
  };

  const handleDownloadSetupSheet = () => {
    const html = buildLatheSetupSheetHtml(input, result, unit);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `formmetal-lathe-${input.partType}-${Math.round(input.outerDiaMm)}mm.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const clearanceStyle =
    result.clearanceStatus === 'clears-cross-slide'
      ? {
          badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
          label: 'Clears Cross-Slide',
        }
      : result.clearanceStatus === 'front-of-cross-slide-faceplate'
        ? {
            badge: 'bg-amber-50 text-amber-800 border-amber-200',
            label: 'Front of Cross-Slide / Faceplate',
          }
        : result.clearanceStatus === 'requires-gap-bed'
          ? {
              badge: 'bg-blue-50 text-blue-800 border-blue-200',
              label: 'Removable Gap Bed Required',
            }
          : {
              badge: 'bg-red-50 text-red-800 border-red-200',
              label: 'Exceeds Lathe Swing',
            };

  const motorLoadStatus =
    result.roughOp.motorLoadPct > 95
      ? { text: 'Overload', cls: 'text-red-700' }
      : result.roughOp.motorLoadPct > 75
        ? { text: 'High Load', cls: 'text-amber-700' }
        : { text: 'Nominal', cls: 'text-emerald-700' };

  const coningBadge =
    result.coningRiskLevel === 'high'
      ? 'bg-red-50 text-red-800 border-red-200'
      : result.coningRiskLevel === 'moderate'
        ? 'bg-amber-50 text-amber-800 border-amber-200'
        : 'bg-emerald-50 text-emerald-800 border-emerald-200';

  const maxGaugeRefMm = Math.max(
    result.machine.swingOverBedMm,
    result.machine.swingInGapMm,
    result.approxOutsideJawSwingMm,
    input.outerDiaMm,
    100
  );

  const unitLabel = unit === 'in' ? 'in' : 'mm';
  const vcUnitLabel = unit === 'in' ? 'SFM' : 'm/min';
  const feedUnitLabel = unit === 'in' ? 'IPR' : 'mm/rev';

  return (
    <div className="space-y-4">
      {/* Header Command Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">
              Lathe Turning &amp; Facing Calculator
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Brake Disc Bells · Wheel Spacers · Hub Spigots · Taper Turning &amp; Tailstock Setover · ISO 3685 Mechanics
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            {/* Unit Toggle */}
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

            {activeView === 'turning' && (
              <>
                <button
                  type="button"
                  onClick={handleDownloadSetupSheet}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Setup Sheet (HTML)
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
                  title="Reset to default Harrison M300 + Ø220 mm HE30 brake bell"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              </>
            )}
          </div>
        </div>

        {/* Part Mode Selector + Quick Presets */}
        <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs">
            {(
              [
                { id: 'brake-bell', label: 'Brake Disc Bell' },
                { id: 'wheel-spacer', label: 'Wheel Spacer' },
                { id: 'spigot-ring', label: 'Spigot Ring' },
              ] as Array<{ id: LathePartType; label: string }>
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => handleSelectPartType(mode.id)}
                className={`px-3 py-1.5 rounded font-medium transition-colors cursor-pointer ${
                  activeView === 'turning' && input.partType === mode.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {mode.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setActiveView('taper')}
              className={`px-3 py-1.5 rounded font-medium transition-colors cursor-pointer ${
                activeView === 'taper'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Taper &amp; Tailstock
            </button>
          </div>

          {activeView === 'turning' && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-500 mr-1">Presets:</span>
              {partPresets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleApplyPreset(preset)}
                  title={preset.summary}
                  className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 hover:border-blue-200 rounded transition-colors cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowAllPresets((v) => !v)}
                className="px-2 py-1 text-[11px] text-slate-500 hover:text-slate-800 underline underline-offset-2 cursor-pointer"
              >
                {showAllPresets ? 'Filter by mode' : 'Show all 7'}
              </button>
            </div>
          )}
        </div>
      </div>

      {activeView === 'taper' ? (
        <TaperTurningPanel
          unit={unit}
          input={taperInput}
          onChange={setTaperInput}
          onReset={() => setTaperInput(createDefaultTaperTurningInput())}
        />
      ) : (
        /* Main Split Grid */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT COLUMN: Inputs */}
        <div className="lg:col-span-4 space-y-4">
          {/* 1. Lathe Machine & Swing Envelope */}
          <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5 text-slate-500" />
                1. Lathe Machine &amp; Swing Envelope
              </h2>
              <span className="text-[11px] font-mono text-slate-500">
                {result.machine.spindleNose}
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Lathe Model Preset
              </label>
              <select
                value={input.machineId}
                onChange={(e) =>
                  onChange(applyLatheMachinePreset(input, e.target.value as LatheMachinePresetId))
                }
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {Object.values(LATHE_MACHINES).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 mt-1">{result.machine.weightNote}</p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10.5px] font-medium text-slate-600 mb-0.5">
                  Bed Swing ({unitLabel})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.005 : 0.1}
                  value={toDisplayLen(input.swingOverBedMm, unit, 1)}
                  onChange={(e) =>
                    patchInput({
                      swingOverBedMm: Math.max(120, fromDisplayLen(Number(e.target.value), unit)),
                    })
                  }
                  className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-medium text-slate-600 mb-0.5">
                  Cross-Slide ({unitLabel})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.005 : 0.1}
                  value={toDisplayLen(input.swingOverCrossSlideMm, unit, 1)}
                  onChange={(e) =>
                    patchInput({
                      swingOverCrossSlideMm: Math.max(
                        60,
                        fromDisplayLen(Number(e.target.value), unit)
                      ),
                    })
                  }
                  className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-medium text-slate-600 mb-0.5">
                  Gap Swing ({unitLabel})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.005 : 0.1}
                  value={toDisplayLen(input.swingInGapMm, unit, 1)}
                  onChange={(e) =>
                    patchInput({
                      swingInGapMm: Math.max(0, fromDisplayLen(Number(e.target.value), unit)),
                    })
                  }
                  className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10.5px] font-medium text-slate-600 mb-0.5">
                  Motor (kW)
                </label>
                <input
                  type="number"
                  step={0.1}
                  min={0.25}
                  value={input.motorKw}
                  onChange={(e) =>
                    patchInput({ motorKw: Math.max(0.25, Number(e.target.value) || 0.25) })
                  }
                  className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-medium text-slate-600 mb-0.5">
                  Min RPM
                </label>
                <input
                  type="number"
                  step={10}
                  min={20}
                  value={input.minRpm}
                  onChange={(e) =>
                    patchInput({ minRpm: Math.max(20, Number(e.target.value) || 20) })
                  }
                  className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-medium text-slate-600 mb-0.5">
                  Max RPM
                </label>
                <input
                  type="number"
                  step={50}
                  min={200}
                  value={input.maxRpm}
                  onChange={(e) =>
                    patchInput({ maxRpm: Math.max(200, Number(e.target.value) || 200) })
                  }
                  className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
            </div>
          </section>

          {/* 2. Workpiece Alloy, Tooling & Coolant */}
          <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-slate-500" />
                2. Alloy, Insert &amp; Coolant
              </h2>
              <span className="text-[11px] font-mono text-slate-500">
                Kc = {result.material.kcNmm2} N/mm²
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Workpiece Material
              </label>
              <select
                value={input.materialId}
                onChange={(e) => handleMaterialChange(e.target.value as LatheMaterialId)}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {Object.values(LATHE_MATERIALS).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 mt-1">{result.material.shopNote}</p>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Cutting Tool / Insert Grade
              </label>
              <select
                value={input.toolingId}
                onChange={(e) => handleToolingChange(e.target.value as LatheToolingId)}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {Object.values(LATHE_TOOLING).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 mt-1">
                <span className="font-mono text-slate-700">{result.tooling.insertCode}</span> —{' '}
                {result.tooling.rakeNote}
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => handleCoolantChange('flood-mist')}
                  className={`px-2.5 py-1 rounded font-medium cursor-pointer ${
                    input.coolant === 'flood-mist'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Flood / Mist
                </button>
                <button
                  type="button"
                  onClick={() => handleCoolantChange('dry-air')}
                  className={`px-2.5 py-1 rounded font-medium cursor-pointer ${
                    input.coolant === 'dry-air'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Dry / Air (-20% Vc)
                </button>
              </div>

              <button
                type="button"
                onClick={handleApplyRecommendedCut}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded transition-colors cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                Rec. Vc &amp; Feeds
              </button>
            </div>
          </section>

          {/* 3. Part Geometry */}
          <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
              3.{' '}
              {input.partType === 'brake-bell'
                ? 'Brake Disc Bell Geometry'
                : input.partType === 'wheel-spacer'
                  ? 'Wheel Spacer Geometry'
                  : 'Spigot Ring Geometry'}
            </h2>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  {input.partType === 'brake-bell'
                    ? `Bell Flange OD (${unitLabel})`
                    : input.partType === 'wheel-spacer'
                      ? `Spacer OD (${unitLabel})`
                      : `Wheel Bore / Ring OD (${unitLabel})`}
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.005 : 0.1}
                  value={toDisplayLen(input.outerDiaMm, unit, 1)}
                  onChange={(e) =>
                    patchInput({
                      outerDiaMm: Math.max(20, fromDisplayLen(Number(e.target.value), unit)),
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Hub Centre Bore ID ({unitLabel})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.005 : 0.1}
                  value={toDisplayLen(input.hubBoreMm, unit, 1)}
                  onChange={(e) =>
                    patchInput({
                      hubBoreMm: Math.max(10, fromDisplayLen(Number(e.target.value), unit)),
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                />
              </div>

              {input.partType === 'brake-bell' && (
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                    Top-Hat Barrel OD ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(input.barrelDiaMm, unit, 1)}
                    onChange={(e) =>
                      patchInput({
                        barrelDiaMm: Math.max(30, fromDisplayLen(Number(e.target.value), unit)),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>
              )}

              {(input.partType === 'brake-bell' || input.partType === 'wheel-spacer') && (
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                    Front Wheel Spigot OD ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(input.wheelSpigotDiaMm, unit, 1)}
                    onChange={(e) =>
                      patchInput({
                        wheelSpigotDiaMm: Math.max(
                          20,
                          fromDisplayLen(Number(e.target.value), unit)
                        ),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  {input.partType === 'brake-bell'
                    ? `Overall Bell Height (${unitLabel})`
                    : input.partType === 'wheel-spacer'
                      ? `Spacer Thickness (${unitLabel})`
                      : `Ring Axial Depth (${unitLabel})`}
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.005 : 0.1}
                  value={toDisplayLen(input.overallHeightMm, unit, 1)}
                  onChange={(e) =>
                    patchInput({
                      overallHeightMm: Math.max(4, fromDisplayLen(Number(e.target.value), unit)),
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Rear Hub-Taper Bevel ({unitLabel}×45°)
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.005 : 0.1}
                  min={0}
                  value={toDisplayLen(input.rearBevelMm, unit, 1)}
                  onChange={(e) =>
                    patchInput({
                      rearBevelMm: Math.max(0, fromDisplayLen(Number(e.target.value), unit)),
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                />
              </div>

              {input.partType === 'brake-bell' && (
                <>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Hub Face Thick ({unitLabel})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.005 : 0.1}
                      value={toDisplayLen(input.hatFlangeThickMm, unit, 1)}
                      onChange={(e) =>
                        patchInput({
                          hatFlangeThickMm: Math.max(
                            3,
                            fromDisplayLen(Number(e.target.value), unit)
                          ),
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Rotor Flange Thick ({unitLabel})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.005 : 0.1}
                      value={toDisplayLen(input.rotorFlangeThickMm, unit, 1)}
                      onChange={(e) =>
                        patchInput({
                          rotorFlangeThickMm: Math.max(
                            4,
                            fromDisplayLen(Number(e.target.value), unit)
                          ),
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Rotor Bolt PCD ({unitLabel})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.005 : 0.1}
                      value={toDisplayLen(input.rotorPcdMm, unit, 1)}
                      onChange={(e) =>
                        patchInput({
                          rotorPcdMm: Math.max(60, fromDisplayLen(Number(e.target.value), unit)),
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Peak Iron Rotor ΔT (°C)
                    </label>
                    <input
                      type="number"
                      step={20}
                      min={50}
                      max={750}
                      value={input.rotorTempDeltaC}
                      onChange={(e) =>
                        patchInput({
                          rotorTempDeltaC: Math.max(50, Number(e.target.value) || 100),
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </div>
                </>
              )}

              {input.partType === 'wheel-spacer' && (
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                    Spigot Lip Height ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(input.hatFlangeThickMm, unit, 1)}
                    onChange={(e) =>
                      patchInput({
                        hatFlangeThickMm: Math.max(
                          4,
                          fromDisplayLen(Number(e.target.value), unit)
                        ),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>
              )}
            </div>
          </section>

          {/* 4. Cutting Speed, Feed & Nose Radius */}
          <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5 text-slate-500" />
              4. Cutting Speeds, Feeds &amp; Nose Radius
            </h2>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Target Vc ({vcUnitLabel})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 10 : 5}
                  value={
                    unit === 'in'
                      ? Math.round(input.targetVcMMin * SFM_PER_MMIN)
                      : Math.round(input.targetVcMMin)
                  }
                  onChange={(e) => {
                    const raw = Number(e.target.value) || 10;
                    patchInput({
                      targetVcMMin: Math.max(
                        10,
                        unit === 'in' ? raw / SFM_PER_MMIN : raw
                      ),
                    });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Insert Nose rε ({unitLabel})
                </label>
                <div className="flex gap-1">
                  {[0.2, 0.4, 0.8].map((rMm) => (
                    <button
                      key={rMm}
                      type="button"
                      onClick={() => patchInput({ noseRadiusMm: rMm })}
                      className={`flex-1 py-1.5 text-[11px] font-mono rounded border cursor-pointer ${
                        Math.abs(input.noseRadiusMm - rMm) < 0.03
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {rMm}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Rough DOC ap ({unitLabel})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.005 : 0.1}
                  value={toDisplayLen(input.roughDocMm, unit, 2)}
                  onChange={(e) =>
                    patchInput({
                      roughDocMm: Math.max(0.1, fromDisplayLen(Number(e.target.value), unit)),
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Rough Feed f ({feedUnitLabel})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.0005 : 0.01}
                  value={
                    unit === 'in'
                      ? Number((input.roughFeedMmRev / MM_PER_IN).toFixed(4))
                      : Number(input.roughFeedMmRev.toFixed(3))
                  }
                  onChange={(e) => {
                    const v = Number(e.target.value) || 0.02;
                    patchInput({
                      roughFeedMmRev: Math.max(0.02, unit === 'in' ? v * MM_PER_IN : v),
                    });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Finish DOC ap ({unitLabel})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.002 : 0.05}
                  value={toDisplayLen(input.finishDocMm, unit, 2)}
                  onChange={(e) =>
                    patchInput({
                      finishDocMm: Math.max(0.05, fromDisplayLen(Number(e.target.value), unit)),
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Finish Feed f ({feedUnitLabel})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.0005 : 0.01}
                  value={
                    unit === 'in'
                      ? Number((input.finishFeedMmRev / MM_PER_IN).toFixed(4))
                      : Number(input.finishFeedMmRev.toFixed(3))
                  }
                  onChange={(e) => {
                    const v = Number(e.target.value) || 0.02;
                    patchInput({
                      finishFeedMmRev: Math.max(0.02, unit === 'in' ? v * MM_PER_IN : v),
                    });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Telemetry, Blueprint, Audits & Tables */}
        <div className="lg:col-span-8 space-y-4">
          {/* Active Warnings */}
          {result.warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-lg p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                Engineering &amp; Shop Safety Checks ({result.warnings.length})
              </div>
              <ul className="space-y-1.5 text-xs text-amber-950">
                {result.warnings.map((w, i) => (
                  <li key={i} className="leading-relaxed">
                    {w}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* 4-KPI Primary Telemetry Strip */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500">OD Rough / Finish RPM</div>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                {result.roughOp.recommendedRpm}
                <span className="text-slate-400 font-normal"> / </span>
                {result.finishOp.recommendedRpm}
              </div>
              <div className="text-[11px] font-mono text-slate-500 mt-1">
                Vc {fmtSpeed(result.roughOp.achievedVcMMin, unit)} rough
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-medium text-slate-500">Peak Torque &amp; Load</span>
                <span className={`text-[10.5px] font-semibold ${motorLoadStatus.cls}`}>
                  {motorLoadStatus.text}
                </span>
              </div>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                {result.roughOp.spindleTorqueNm} <span className="text-xs font-normal">N·m</span>
              </div>
              <div className="text-[11px] font-mono text-slate-500 mt-1">
                {result.roughOp.motorPowerW} W ({result.roughOp.motorLoadPct}% of{' '}
                {result.machine.motorKw.toFixed(1)} kW)
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-medium text-slate-500">Finish Roughness</span>
                <span
                  className={`text-[10.5px] font-semibold ${
                    result.finishMeetsMatingSpec ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {result.finishMeetsMatingSpec ? 'Pass ≤ 1.6 µm' : 'Too Coarse'}
                </span>
              </div>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                Ra {result.finishRaUm.toFixed(2)} <span className="text-xs font-normal">µm</span>
              </div>
              <div className="text-[11px] font-mono text-slate-500 mt-1">
                Rt {result.finishRtUm.toFixed(2)} µm · rε {input.noseRadiusMm} mm
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500">Raw Billet &amp; Mass</div>
              <div className="text-base font-bold font-mono tabular-nums text-slate-900 mt-1.5">
                Ø{fmtLen(result.rawBilletOdMm, unit, 0)} × {fmtLen(result.rawBilletLengthMm, unit, 0)}
              </div>
              <div className="text-[11px] font-mono text-slate-500 mt-1">
                {result.finishedMassKg} kg part · {result.swarfMassKg} kg swarf
              </div>
            </div>
          </div>

          {/* Parametric Cross-Section Blueprint */}
          <div className="space-y-1.5">
            <CrossSectionBlueprint
              input={input}
              result={result}
              unit={unit}
              showToolVectors={showToolVectors}
            />
            <div className="flex justify-end no-print">
              <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showToolVectors}
                  onChange={(e) => setShowToolVectors(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Show lathe turning &amp; facing tool vectors
              </label>
            </div>
          </div>

          {/* Clearance Audit + Manual Facing Sweep */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {/* Lathe Swing Clearance Audit */}
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Lathe Swing &amp; Chuck Clearance Audit
                </h3>
                <span
                  className={`text-[10.5px] font-semibold px-2 py-0.5 rounded border ${clearanceStyle.badge}`}
                >
                  {clearanceStyle.label}
                </span>
              </div>

              <div className="text-xs font-semibold text-slate-900">
                {result.clearanceHeadline}
              </div>

              {/* Proportional Envelope Bars */}
              <div className="space-y-2 text-[11px] font-mono">
                <div>
                  <div className="flex justify-between text-slate-600 mb-0.5">
                    <span>Part Outer Dia</span>
                    <span>Ø{fmtLen(input.outerDiaMm, unit, 1)}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded"
                      style={{
                        width: `${Math.min(100, (input.outerDiaMm / maxGaugeRefMm) * 100)}%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-slate-600 mb-0.5">
                    <span>Est. Reversed Jaw Swing (~OD+40 mm)</span>
                    <span>Ø{fmtLen(result.approxOutsideJawSwingMm, unit, 0)}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded overflow-hidden">
                    <div
                      className={`h-full rounded ${
                        result.approxOutsideJawSwingMm > result.machine.swingOverBedMm - 6
                          ? 'bg-amber-500'
                          : 'bg-slate-500'
                      }`}
                      style={{
                        width: `${Math.min(
                          100,
                          (result.approxOutsideJawSwingMm / maxGaugeRefMm) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1 text-[10.5px] text-slate-600">
                  <div className="bg-slate-50 border border-slate-200 rounded px-2 py-1">
                    <div className="text-slate-400">Cross-Slide</div>
                    <div className="font-semibold text-slate-800">
                      {fmtLen(result.machine.swingOverCrossSlideMm, unit, 0)}
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded px-2 py-1">
                    <div className="text-slate-400">Over Bed</div>
                    <div className="font-semibold text-slate-800">
                      {fmtLen(result.machine.swingOverBedMm, unit, 0)}
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded px-2 py-1">
                    <div className="text-slate-400">In Gap</div>
                    <div className="font-semibold text-slate-800">
                      {result.machine.swingInGapMm > 0
                        ? fmtLen(result.machine.swingInGapMm, unit, 0)
                        : 'No Gap'}
                    </div>
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-2.5">
                {result.workholdingAdvice}
              </p>
            </div>

            {/* Constant-RPM Manual Facing Sweep */}
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Manual Facing Sweep (Fixed RPM)
                </h3>
                <span className="text-[11px] font-mono text-slate-600">
                  Pass time: {result.facingPassTimeMin.toFixed(2)} min (
                  {Math.round(result.facingPassTimeMin * 60)} s)
                </span>
              </div>

              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[10.5px] text-slate-500 uppercase">
                    <th className="py-1.5 text-left font-medium">Zone</th>
                    <th className="py-1.5 text-right font-medium">Dia</th>
                    <th className="py-1.5 text-right font-medium">
                      Vc @ {result.facingFixedRpm} RPM
                    </th>
                    <th className="py-1.5 text-right font-medium">Ideal RPM</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {result.facingSweepPoints.map((pt) => (
                    <tr key={pt.zone}>
                      <td className="py-1.5 font-sans text-slate-700">{pt.zone}</td>
                      <td className="py-1.5 text-right text-slate-900">
                        Ø{fmtLen(pt.diameterMm, unit, 1)}
                      </td>
                      <td className="py-1.5 text-right text-blue-700 font-semibold">
                        {fmtSpeed(pt.vcAtFixedRpmMMin, unit)}
                      </td>
                      <td className="py-1.5 text-right text-slate-500">{pt.idealRpmAtDia}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="bg-slate-50 border border-slate-200 rounded p-2.5 text-xs text-slate-700 leading-relaxed">
                <span className="font-semibold text-slate-900">2-Stage Manual Gear Shift: </span>
                Start at <span className="font-mono font-semibold">{result.facingFixedRpm} RPM</span>{' '}
                from the outer rim; once the tool passes{' '}
                <span className="font-mono font-semibold">
                  Ø{fmtLen(result.facingMidShiftDiaMm, unit, 1)}
                </span>
                , step up to{' '}
                <span className="font-mono font-semibold">{result.facingStage2Rpm} RPM</span> to keep
                aluminium finish bright across the hub face.
              </div>
            </div>
          </div>

          {/* Brake Bell Thermal Expansion & Coning Risk Audit */}
          {input.partType === 'brake-bell' && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-amber-600" />
                  Brake Bell Differential Thermal Expansion &amp; Coning Audit
                </h3>
                <span className={`text-[10.5px] font-semibold px-2 py-0.5 rounded border ${coningBadge}`}>
                  {result.coningRiskLevel === 'high'
                    ? 'High Coning Risk — Floating Bobbins Required'
                    : result.coningRiskLevel === 'moderate'
                      ? 'Moderate Offset — Monitor Thermal Float'
                      : 'Low Coning Risk — Good Barrel Flex'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                  <div className="text-[10.5px] text-slate-500">
                    Iron Rotor Growth (ΔT {input.rotorTempDeltaC}°C)
                  </div>
                  <div className="font-mono font-bold text-slate-900 text-sm mt-0.5 tabular-nums">
                    +{fmtLen(result.ironRadialGrowthMm, unit, 3)}
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                  <div className="text-[10.5px] text-slate-500">
                    Bell Growth ({result.material.shortName})
                  </div>
                  <div className="font-mono font-bold text-slate-900 text-sm mt-0.5 tabular-nums">
                    +{fmtLen(result.bellRadialGrowthMm, unit, 3)}
                  </div>
                </div>
                <div className="bg-blue-50/70 border border-blue-200 rounded p-2.5">
                  <div className="text-[10.5px] text-blue-700">Min Bobbin Radial Float</div>
                  <div className="font-mono font-bold text-blue-900 text-sm mt-0.5 tabular-nums">
                    ≥ {fmtLen(result.netRadialFloatNeededMm, unit, 3)}
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                  <div className="text-[10.5px] text-slate-500">Top-Hat Barrel Flex Height</div>
                  <div className="font-mono font-bold text-slate-900 text-sm mt-0.5 tabular-nums">
                    {fmtLen(result.barrelFreeHeightMm, unit, 1)}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Complete Multi-Operation Speeds, Feeds & Cutting Loads Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                Complete Operation Speeds, Feeds &amp; Cutting Loads
              </h3>
              <span className="text-[11px] font-mono text-slate-500">
                {result.operations.length} operations · η = {Math.round(result.machine.drivetrainEff * 100)}% drivetrain
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[10.5px] text-slate-500 uppercase">
                    <th className="py-2 px-3 text-left font-medium">Operation</th>
                    <th className="py-2 px-2.5 text-right font-medium">Dia</th>
                    <th className="py-2 px-2.5 text-right font-medium">RPM</th>
                    <th className="py-2 px-2.5 text-right font-medium">Vc</th>
                    <th className="py-2 px-2.5 text-right font-medium">ap</th>
                    <th className="py-2 px-2.5 text-right font-medium">Feed f</th>
                    <th className="py-2 px-2.5 text-right font-medium">Ft (N)</th>
                    <th className="py-2 px-2.5 text-right font-medium">Torque</th>
                    <th className="py-2 px-2.5 text-right font-medium">Load</th>
                    <th className="py-2 px-2.5 text-right font-medium">Est. Ra</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {result.operations.map((op) => (
                    <tr key={op.id} className="hover:bg-slate-50/80">
                      <td className="py-2 px-3 align-top">
                        <div className="font-semibold text-slate-900">{op.operation}</div>
                        <div className="text-[11px] text-slate-500 leading-snug mt-0.5">
                          {op.notes}
                        </div>
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums whitespace-nowrap text-slate-700 align-top">
                        Ø{fmtLen(op.diameterMm, unit, 1)}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums whitespace-nowrap align-top">
                        <span className="font-bold text-slate-900">{op.recommendedRpm}</span>
                        {op.rpmClamped !== 'ok' && (
                          <div className="text-[9.5px] text-amber-700">
                            {op.rpmClamped === 'high-limit' ? 'max clamp' : 'min clamp'}
                          </div>
                        )}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums whitespace-nowrap text-slate-700 align-top">
                        {fmtSpeed(op.achievedVcMMin, unit)}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums whitespace-nowrap text-slate-700 align-top">
                        {fmtLen(op.docMm, unit, 2)}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums whitespace-nowrap text-slate-700 align-top">
                        {fmtFeed(op.feedMmRev, unit)}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums whitespace-nowrap text-slate-700 align-top">
                        {op.tangentialForceN}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums whitespace-nowrap text-slate-900 font-medium align-top">
                        {op.spindleTorqueNm} N·m
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums whitespace-nowrap align-top">
                        <span
                          className={
                            op.motorLoadPct > 85
                              ? 'text-red-700 font-bold'
                              : op.motorLoadPct > 65
                                ? 'text-amber-700 font-semibold'
                                : 'text-emerald-700 font-medium'
                          }
                        >
                          {op.motorLoadPct}%
                        </span>
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums whitespace-nowrap text-slate-700 align-top">
                        {op.estRaUm.toFixed(2)} µm
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Step-by-Step Machining & Workholding Sequence */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                {result.clearanceStatus === 'exceeds-swing' ? (
                  <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                )}
                Recommended Workholding &amp; Machining Sequence
              </h3>
              <span className="text-[11px] text-slate-500">
                Datum-controlled for zero brake judder
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {result.setupSteps.map((step) => (
                <div key={step.op} className="p-3.5 grid grid-cols-1 md:grid-cols-12 gap-2.5">
                  <div className="md:col-span-2">
                    <span className="inline-block font-mono text-xs font-bold text-slate-900 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                      {step.op}
                    </span>
                  </div>
                  <div className="md:col-span-10 space-y-1">
                    <div className="text-xs font-semibold text-slate-900">{step.title}</div>
                    <p className="text-xs text-slate-600 leading-relaxed">{step.instruction}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-[11px] text-slate-500">
                      <span>
                        <strong className="text-slate-700">Workholding:</strong> {step.workholding}
                      </span>
                      <span>
                        <strong className="text-slate-700">Tolerance:</strong>{' '}
                        <span className="font-mono text-slate-700">{step.targetTolerance}</span>
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Live Verifiable Equations Drawer */}
          <EquationsVerifierDrawer
            title="Lathe Turning & Brake Bell Equations Verifier"
            subtitle="Live symbolic cutting mechanics, kinematic roughness, facing feed time & thermoelastic expansion"
            equations={result.equations}
          />
        </div>
      </div>
      )}
    </div>
  );
};
