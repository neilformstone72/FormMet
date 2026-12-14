import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Car,
  CheckCircle2,
  Compass,
  FileSpreadsheet,
  Gauge,
  Printer,
  RotateCcw,
  Sliders,
} from 'lucide-react';
import {
  EngineeringAssumptionRow,
  SuspensionAnalysisInput,
  SuspensionFrontArch,
  SuspensionLateralLocate,
  SuspensionRearArch,
  UnitSystem,
} from '../types/engineering';
import {
  exportSuspensionCSV,
  exportSuspensionReportHTML,
} from '../utils/exporters';
import {
  calculateSuspensionAnalysis,
  SUSPENSION_PRESETS,
} from '../utils/suspensionMath';
import { BumpSteerShimPanel } from './TracksideSetupPanel';
import { EngineeringAssumptionTable } from './EngineeringAssumptionTable';
import { FrontKinematicsPanel } from './FrontKinematicsPanel';

interface SuspensionWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  input: SuspensionAnalysisInput;
  onChange: (next: SuspensionAnalysisInput) => void;
  onReset: () => void;
  activeCarName?: string;
  onSyncActiveCar?: () => void;
}

export const SuspensionWorkspace: React.FC<SuspensionWorkspaceProps> = ({
  unit,
  onUnitChange,
  input,
  onChange,
  onReset,
  activeCarName,
  onSyncActiveCar,
}) => {
  const [suspMode, setSuspMode] = useState<'full-chassis' | 'front-kinematics'>('full-chassis');
  const [sidebarTab, setSidebarTab] = useState<
    'vehicle' | 'front' | 'rear' | 'travel'
  >('vehicle');
  const [assumptionsVerified, setAssumptionsVerified] = useState(false);

  React.useEffect(() => {
    const handler = (ev: Event) => {
      const mode = (ev as CustomEvent<string>).detail;
      if (mode === 'front-kinematics' || mode === 'full-chassis') {
        setSuspMode(mode);
      }
    };
    window.addEventListener('formmet:suspension-mode', handler);
    return () => window.removeEventListener('formmet:suspension-mode', handler);
  }, []);

  const result = useMemo(() => calculateSuspensionAnalysis(input), [input]);

  const isIn = unit === 'in';
  const lenUnit = isIn ? 'in' : 'mm';
  const rateUnit = isIn ? 'lb/in' : 'N/mm';

  const fmtLen = (mm: number, dec = isIn ? 2 : 1) =>
    (isIn ? mm / 25.4 : mm).toFixed(dec);
  const parseLen = (val: number) => (isIn ? val * 25.4 : val);

  const fmtMassDisplay = (kg: number) =>
    isIn ? `${(kg * 2.20462).toFixed(0)} lb` : `${kg.toFixed(0)} kg`;

  const fmtRate = (nmm: number) =>
    (isIn ? nmm * 5.71015 : nmm).toFixed(0);
  const parseRate = (val: number) => (isIn ? val / 5.71015 : val);

  const updateField = <K extends keyof SuspensionAnalysisInput>(
    key: K,
    value: SuspensionAnalysisInput[K]
  ) => {
    onChange({ ...input, [key]: value });
  };

  // --- SVG 1: Side-View Anti-Squat, Anti-Dive & Pitch Schematic ---
  const renderSideViewSvg = () => {
    const W = 540;
    const H = 250;
    const groundY = 205;
    // Map chassis coordinates: Rear Axle = 0, Front Axle = wheelbaseMm
    const padX = 68;
    const drawW = W - padX * 2;
    const wb = Math.max(1500, input.wheelbaseMm);
    const scaleX = drawW / wb;
    const maxZ = Math.max(780, input.cgHeightMm + 220, input.frontUpperMountZMm + 40);
    const scaleZ = 155 / maxZ;

    const toSvgX = (xFromRear: number) => padX + xFromRear * scaleX;
    const toSvgY = (zMm: number) => groundY - zMm * scaleZ;

    const rearAxleX = toSvgX(0);
    const frontAxleX = toSvgX(wb);
    const tireRpx = Math.max(18, input.tireRadiusMm * scaleZ);
    const rearAxleCenterY = groundY - tireRpx;

    // CG coordinates (from rear axle based on front weight %)
    const cgXFromRear = wb * (input.frontWeightPct / 100);
    const cgSvgX = toSvgX(cgXFromRear);
    const cgSvgY = toSvgY(input.cgHeightMm);

    // Rear links coordinates
    const upperLen = Math.max(200, input.rearUpperLinkLengthMm);
    const lowerLen = Math.max(200, input.rearLowerLinkLengthMm);
    const upXSpan = Math.sqrt(
      Math.max(400, upperLen * upperLen - Math.pow(input.rearUpperChassisZMm - input.rearUpperAxleZMm, 2))
    );
    const loXSpan = Math.sqrt(
      Math.max(400, lowerLen * lowerLen - Math.pow(input.rearLowerChassisZMm - input.rearLowerAxleZMm, 2))
    );

    const upAxX = toSvgX(0);
    const upAxY = toSvgY(input.rearUpperAxleZMm);
    const upChX = toSvgX(upXSpan);
    const upChY = toSvgY(input.rearUpperChassisZMm);

    const loAxX = toSvgX(0);
    const loAxY = toSvgY(input.rearLowerAxleZMm);
    const loChX = toSvgX(loXSpan);
    const loChY = toSvgY(input.rearLowerChassisZMm);

    // 100% Neutral Anti-Squat Line: Rear tire contact patch -> (wb, cgH)
    const neutralEndX = toSvgX(wb);
    const neutralEndY = cgSvgY;

    // SVIC marker (clamped visually inside viewbox)
    const svicRawX = result.svicXFromRearAxleMm ?? 9999;
    const svicRawZ = result.svicZMm ?? input.rearLowerChassisZMm;
    const svicClampedX = Math.max(40, Math.min(wb * 1.05, svicRawX));
    const svicClampedZ = Math.max(0, Math.min(maxZ * 0.95, svicRawZ));
    const svicSvgX = toSvgX(svicClampedX);
    const svicSvgY = toSvgY(svicClampedZ);

    // Front anti-dive projection from front tire contact patch
    const antiDiveSlopeRad = (input.frontAntiDiveAngleDeg * Math.PI) / 180;
    const adProjX = toSvgX(wb - wb * 0.45);
    const adProjY = toSvgY(wb * 0.45 * Math.tan(antiDiveSlopeRad));

    return (
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto bg-slate-50 border border-slate-200 rounded-md"
        role="img"
        aria-label="Side view anti-squat, anti-dive, and 4-link instant center diagram"
      >
        {/* Ground Plane */}
        <line
          x1={16}
          y1={groundY}
          x2={W - 16}
          y2={groundY}
          stroke="#475569"
          strokeWidth={1.5}
        />

        {/* 100% Neutral Anti-Squat Line (rear tire patch to front axle @ CG height) */}
        <line
          x1={rearAxleX}
          y1={groundY}
          x2={neutralEndX}
          y2={neutralEndY}
          stroke="#94a3b8"
          strokeWidth={1.2}
          strokeDasharray="4 4"
        />
        <text
          x={neutralEndX - 6}
          y={neutralEndY - 6}
          textAnchor="end"
          className="fill-slate-500 text-[9.5px] font-mono"
        >
          100% Neutral Anti-Squat Line
        </text>

        {/* Rear Link Force Line from Contact Patch through SVIC */}
        {input.driveType !== 'fwd' && svicRawX < 5000 && (
          <line
            x1={rearAxleX}
            y1={groundY}
            x2={svicSvgX}
            y2={svicSvgY}
            stroke="#2563eb"
            strokeWidth={1.5}
            strokeDasharray="3 3"
          />
        )}

        {/* Link extension lines to SVIC */}
        {input.rearArch === '4-link-coilover' || input.rearArch === 'irs-wishbone' ? (
          <>
            {svicRawX < 5000 && (
              <>
                <line
                  x1={upChX}
                  y1={upChY}
                  x2={svicSvgX}
                  y2={svicSvgY}
                  stroke="#93c5fd"
                  strokeWidth={1}
                  strokeDasharray="2 2"
                />
                <line
                  x1={loChX}
                  y1={loChY}
                  x2={svicSvgX}
                  y2={svicSvgY}
                  stroke="#93c5fd"
                  strokeWidth={1}
                  strokeDasharray="2 2"
                />
              </>
            )}
            {/* Upper & Lower Links */}
            <line
              x1={upAxX}
              y1={upAxY}
              x2={upChX}
              y2={upChY}
              stroke="#1d4ed8"
              strokeWidth={3.5}
              strokeLinecap="round"
            />
            <line
              x1={loAxX}
              y1={loAxY}
              x2={loChX}
              y2={loChY}
              stroke="#0f766e"
              strokeWidth={3.5}
              strokeLinecap="round"
            />
            <circle cx={upAxX} cy={upAxY} r={3.5} fill="#1d4ed8" />
            <circle cx={upChX} cy={upChY} r={3.5} fill="#1d4ed8" />
            <circle cx={loAxX} cy={loAxY} r={3.5} fill="#0f766e" />
            <circle cx={loChX} cy={loChY} r={3.5} fill="#0f766e" />
          </>
        ) : (
          <>
            {/* Leaf / Slipper / Tramp Bar schematic */}
            <path
              d={`M ${rearAxleX - 36} ${rearAxleCenterY + 6} Q ${rearAxleX} ${rearAxleCenterY + 14} ${loChX} ${loChY}`}
              fill="none"
              stroke="#b45309"
              strokeWidth={3}
            />
            {input.rearArch === 'leaf-plus-tramp-bars' && (
              <line
                x1={upAxX}
                y1={upAxY - 12}
                x2={upChX}
                y2={upChY - 8}
                stroke="#0f766e"
                strokeWidth={3}
                strokeLinecap="round"
              />
            )}
            <circle cx={loChX} cy={loChY} r={3.5} fill="#b45309" />
          </>
        )}

        {/* Front Anti-Dive Slope Line */}
        <line
          x1={frontAxleX}
          y1={groundY}
          x2={adProjX}
          y2={adProjY}
          stroke="#d97706"
          strokeWidth={1.3}
          strokeDasharray="3 3"
        />

        {/* Rear & Front Wheels */}
        <circle
          cx={rearAxleX}
          cy={rearAxleCenterY}
          r={tireRpx}
          fill="none"
          stroke="#1e293b"
          strokeWidth={2.5}
        />
        <circle cx={rearAxleX} cy={rearAxleCenterY} r={4} fill="#334155" />

        <circle
          cx={frontAxleX}
          cy={rearAxleCenterY}
          r={tireRpx}
          fill="none"
          stroke="#1e293b"
          strokeWidth={2.5}
        />
        <circle cx={frontAxleX} cy={rearAxleCenterY} r={4} fill="#334155" />

        {/* SVIC Point */}
        {input.driveType !== 'fwd' && svicRawX < 5000 && (
          <>
            <circle cx={svicSvgX} cy={svicSvgY} r={5} fill="#2563eb" stroke="#fff" strokeWidth={1.5} />
            <text
              x={svicSvgX}
              y={svicSvgY - 9}
              textAnchor="middle"
              className="fill-blue-700 text-[9.5px] font-mono font-semibold"
            >
              SVIC ({result.antiSquatPct}%)
            </text>
          </>
        )}

        {/* CG Point */}
        <circle cx={cgSvgX} cy={cgSvgY} r={6} fill="#0f172a" stroke="#fff" strokeWidth={1.5} />
        <text
          x={cgSvgX}
          y={cgSvgY - 10}
          textAnchor="middle"
          className="fill-slate-900 text-[10px] font-mono font-semibold"
        >
          CG ({fmtLen(input.cgHeightMm, 0)} {lenUnit})
        </text>

        {/* Labels for Rear Pitch & Front Brake Dive */}
        <text x={rearAxleX} y={24} textAnchor="middle" className="fill-slate-700 text-[10px] font-mono font-semibold">
          REAR AXLE
        </text>
        <text x={rearAxleX} y={37} textAnchor="middle" className="fill-blue-700 text-[9.5px] font-mono">
          Accel: {result.rearAccelPitchMm > 0 ? `+${fmtLen(result.rearAccelPitchMm, 1)}` : fmtLen(result.rearAccelPitchMm, 1)} {lenUnit}
        </text>

        <text x={frontAxleX} y={24} textAnchor="middle" className="fill-slate-700 text-[10px] font-mono font-semibold">
          FRONT AXLE
        </text>
        <text x={frontAxleX} y={37} textAnchor="middle" className="fill-amber-700 text-[9.5px] font-mono">
          Brake: {fmtLen(result.frontBrakeDiveMm, 1)} {lenUnit}
        </text>

        <text x={W / 2} y={groundY + 24} textAnchor="middle" className="fill-slate-600 text-[10px] font-mono">
          Wheelbase {fmtLen(wb, 0)} {lenUnit} · Weight Transfer: {fmtMassDisplay(result.longitudinalTransferKg)} Accel / {fmtMassDisplay(result.brakeTransferKg)} Brake
        </text>
      </svg>
    );
  };

  // --- SVG 2: Bump Steer & Camber Gain Sweep Chart ---
  const renderBumpSteerChart = () => {
    const W = 540;
    const H = 250;
    const padL = 52;
    const padR = 48;
    const padT = 28;
    const padB = 38;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const minTravel = result.sweep[0]?.wheelTravelMm ?? -65;
    const maxTravel = result.sweep[result.sweep.length - 1]?.wheelTravelMm ?? 65;
    const travelSpan = Math.max(20, maxTravel - minTravel);

    const maxAbsSteer = Math.max(
      0.6,
      ...result.sweep.map((s) => Math.abs(s.bumpSteerDeg))
    );
    const maxAbsCamber = Math.max(
      1.5,
      ...result.sweep.map((s) => Math.abs(s.camberChangeDeg))
    );
    const ySteerScale = Math.ceil(maxAbsSteer * 5) / 5; // round up cleanly

    const xOf = (travelMm: number) =>
      padL + ((travelMm - minTravel) / travelSpan) * plotW;
    const ySteerOf = (deg: number) =>
      padT + plotH / 2 - (deg / ySteerScale) * (plotH / 2);
    const yCamberOf = (deg: number) =>
      padT + plotH / 2 - (deg / maxAbsCamber) * (plotH / 2);

    const steerPath = result.sweep
      .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${xOf(s.wheelTravelMm).toFixed(1)} ${ySteerOf(s.bumpSteerDeg).toFixed(1)}`)
      .join(' ');
    const camberPath = result.sweep
      .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${xOf(s.wheelTravelMm).toFixed(1)} ${yCamberOf(s.camberChangeDeg).toFixed(1)}`)
      .join(' ');

    const safeTop = ySteerOf(0.15);
    const safeBot = ySteerOf(-0.15);
    const cursorX = xOf(result.activePoint.wheelTravelMm);
    const zeroY = padT + plotH / 2;
    const zeroX = xOf(0);

    return (
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto bg-slate-50 border border-slate-200 rounded-md"
        role="img"
        aria-label="Bump steer and camber sweep chart over wheel travel"
      >
        {/* Safe ±0.15 deg bump steer band */}
        <rect
          x={padL}
          y={Math.max(padT, safeTop)}
          width={plotW}
          height={Math.max(4, Math.min(padT + plotH, safeBot) - Math.max(padT, safeTop))}
          fill="#dcfce7"
          opacity={0.75}
        />

        {/* Grid & Axes */}
        <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#94a3b8" strokeWidth={1} />
        <line x1={padL} y1={zeroY} x2={padL + plotW} y2={zeroY} stroke="#64748b" strokeWidth={1} />
        <line x1={zeroX} y1={padT} x2={zeroX} y2={padT + plotH} stroke="#cbd5e1" strokeWidth={1} strokeDasharray="3 3" />

        {/* Camber Curve (slate/teal dashed) */}
        <path
          d={camberPath}
          fill="none"
          stroke="#0f766e"
          strokeWidth={2}
          strokeDasharray="5 3"
        />

        {/* Bump Steer Curve (blue solid) */}
        <path
          d={steerPath}
          fill="none"
          stroke="#2563eb"
          strokeWidth={2.5}
        />

        {/* Binding Risk Dots */}
        {result.sweep.map((s) =>
          s.bindingRisk ? (
            <circle
              key={`bind-${s.wheelTravelMm}`}
              cx={xOf(s.wheelTravelMm)}
              cy={ySteerOf(s.bumpSteerDeg)}
              r={4}
              fill="#dc2626"
              stroke="#fff"
              strokeWidth={1}
            />
          ) : null
        )}

        {/* Active Travel Cursor */}
        <line
          x1={cursorX}
          y1={padT}
          x2={cursorX}
          y2={padT + plotH}
          stroke="#0f172a"
          strokeWidth={1.5}
        />
        <circle
          cx={cursorX}
          cy={ySteerOf(result.activePoint.bumpSteerDeg)}
          r={4.5}
          fill="#2563eb"
          stroke="#fff"
          strokeWidth={1.5}
        />

        {/* Y-Axis Labels (Bump Steer deg) */}
        <text x={padL - 6} y={padT + 6} textAnchor="end" className="fill-blue-700 text-[9.5px] font-mono">
          +{ySteerScale.toFixed(1)}°
        </text>
        <text x={padL - 6} y={zeroY + 3} textAnchor="end" className="fill-slate-600 text-[9.5px] font-mono">
          0°
        </text>
        <text x={padL - 6} y={padT + plotH} textAnchor="end" className="fill-blue-700 text-[9.5px] font-mono">
          -{ySteerScale.toFixed(1)}°
        </text>

        {/* Right Y-Axis Labels (Camber deg) */}
        <text x={padL + plotW + 6} y={padT + 6} textAnchor="start" className="fill-teal-700 text-[9.5px] font-mono">
          +{maxAbsCamber.toFixed(1)}°
        </text>
        <text x={padL + plotW + 6} y={padT + plotH} textAnchor="start" className="fill-teal-700 text-[9.5px] font-mono">
          -{maxAbsCamber.toFixed(1)}°
        </text>

        {/* X-Axis Labels */}
        <text x={padL} y={H - 12} textAnchor="start" className="fill-slate-600 text-[9.5px] font-mono">
          Droop {fmtLen(minTravel, 0)} {lenUnit}
        </text>
        <text x={zeroX} y={H - 12} textAnchor="middle" className="fill-slate-700 text-[9.5px] font-mono font-semibold">
          Ride Height (0)
        </text>
        <text x={padL + plotW} y={H - 12} textAnchor="end" className="fill-slate-600 text-[9.5px] font-mono">
          Bump +{fmtLen(maxTravel, 0)} {lenUnit}
        </text>

        {/* Top Legend */}
        <text x={padL} y={16} className="fill-blue-700 text-[10px] font-mono font-semibold">
          ― Bump Steer ({result.activePoint.bumpSteerDeg >= 0 ? '+' : ''}{result.activePoint.bumpSteerDeg.toFixed(2)}°)
        </text>
        <text x={padL + 175} y={16} className="fill-teal-700 text-[10px] font-mono font-semibold">
          --- Camber ({result.activePoint.camberChangeDeg >= 0 ? '+' : ''}{result.activePoint.camberChangeDeg.toFixed(2)}°)
        </text>
        <text x={padL + plotW} y={16} textAnchor="end" className="fill-emerald-700 text-[9.5px] font-mono">
          Green Band = ±0.15° Target
        </text>
      </svg>
    );
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Suspension Kinematics, Bump Steer, Axle Tramp &amp; Squat/Dive Analysis
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Evaluate full bump-to-droop travel range, coil/damper/joint binding, steering rack bump-steer height correction, rear axle tramp risk, and launch/braking pitch geometry
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportSuspensionReportHTML(input, result)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5 text-blue-600" />
            Print Setup Sheet
          </button>
          <button
            type="button"
            onClick={() => exportSuspensionCSV(input, result)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            Export Kinematics CSV
          </button>

          <div
            role="group"
            aria-label="Unit system"
            className="flex items-center bg-slate-100 p-1 rounded-md border border-slate-200"
          >
            {(
              [
                { id: 'mm', label: 'Metric (mm / kg)' },
                { id: 'in', label: 'Imperial (in / lb)' },
              ] as const
            ).map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => onUnitChange(u.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  unit === u.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {u.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Mode Switcher: Full Chassis & Rear 4-Link vs Front Double-Wishbone / MacPherson Kinematics */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Suspension workspace mode"
          className="inline-flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200"
        >
          <button
            type="button"
            role="tab"
            aria-selected={suspMode === 'full-chassis'}
            onClick={() => setSuspMode('full-chassis')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              suspMode === 'full-chassis'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Full Chassis, Rear 4-Link &amp; Bump Steer
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={suspMode === 'front-kinematics'}
            onClick={() => setSuspMode('front-kinematics')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              suspMode === 'front-kinematics'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Front Double-Wishbone (SLA) &amp; MacPherson Kinematics
          </button>
        </div>
        <span className="text-xs text-slate-500">
          {suspMode === 'front-kinematics'
            ? 'Exact ISO 8855 4-bar / strut solver for Camber Gain, Roll Centre migration, Scrub Radius & Anti-Dive'
            : 'Switch to Front Kinematics for exact Double-Wishbone SLA & MacPherson Roll Centre curves'}
        </span>
      </div>

      {suspMode === 'front-kinematics' ? (
        <FrontKinematicsPanel
          unit={unit}
          activeCarName={activeCarName}
          activeCarSyncData={{
            frontTrackMm: 1410,
            wheelbaseMm: input.wheelbaseMm,
            cgHeightMm: input.cgHeightMm,
            loadedTireRadiusMm: input.tireRadiusMm,
            wheelRimInnerDiaMm: Math.round(input.tireRadiusMm * 1.2),
            frontBrakeBiasPct: input.frontBrakeBiasPct,
            brakeDecelG: input.brakeDecelG,
            vehicleMassKg: input.vehicleMassKg,
          }}
        />
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Configurator Sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-blue-600" />
                Chassis &amp; Geometry Setup
              </h2>
              <div className="flex items-center gap-2">
                {onSyncActiveCar && (
                  <button
                    type="button"
                    onClick={onSyncActiveCar}
                    title={
                      activeCarName
                        ? `Pull mass, wheelbase, CG, tire radius & brake bias from Active Car (${activeCarName})`
                        : 'Pull chassis dimensions from Active Car Profile'
                    }
                    className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer"
                  >
                    <Car className="w-3 h-3" />
                    Pull Car
                  </button>
                )}
                <button
                  type="button"
                  onClick={onReset}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              </div>
            </div>

            {/* Chassis Presets */}
            <div>
              <div className="text-[11px] font-medium text-slate-500 mb-1.5">
                Chassis Geometry Presets
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {SUSPENSION_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onChange({ ...preset.input })}
                    className={`px-2.5 py-1.5 text-left border rounded cursor-pointer transition-colors ${
                      input.presetName === preset.input.presetName
                        ? 'bg-blue-50 border-blue-300'
                        : 'bg-slate-50 hover:bg-blue-50 border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    <div className="text-[11px] font-semibold text-slate-900">
                      {preset.label}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      {preset.subtitle}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Sub-Tabs inside sidebar */}
            <div className="grid grid-cols-4 gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
              {(
                [
                  { id: 'vehicle', label: 'Chassis' },
                  { id: 'front', label: 'Front' },
                  { id: 'rear', label: 'Rear' },
                  { id: 'travel', label: 'Travel' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSidebarTab(tab.id)}
                  className={`py-1 text-[11px] font-semibold rounded cursor-pointer whitespace-nowrap ${
                    sidebarTab === tab.id
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {sidebarTab === 'vehicle' && (
              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Drivetrain Layout
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['rwd', 'fwd', 'awd'] as const).map((dt) => (
                      <button
                        key={dt}
                        type="button"
                        onClick={() => updateField('driveType', dt)}
                        className={`py-1.5 text-xs font-semibold rounded border cursor-pointer uppercase ${
                          input.driveType === dt
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {dt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Mass ({isIn ? 'lb' : 'kg'})
                    </label>
                    <input
                      type="number"
                      min={300}
                      step={10}
                      value={
                        isIn
                          ? Math.round(input.vehicleMassKg * 2.20462)
                          : Math.round(input.vehicleMassKg)
                      }
                      onChange={(e) => {
                        const raw = Number(e.target.value) || 0;
                        updateField('vehicleMassKg', isIn ? raw / 2.20462 : raw);
                      }}
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Front Weight (%)
                    </label>
                    <input
                      type="number"
                      min={30}
                      max={70}
                      step={1}
                      value={input.frontWeightPct}
                      onChange={(e) =>
                        updateField('frontWeightPct', Number(e.target.value) || 50)
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Wheelbase ({lenUnit})
                    </label>
                    <input
                      type="number"
                      step={isIn ? 0.5 : 10}
                      value={fmtLen(input.wheelbaseMm, isIn ? 1 : 0)}
                      onChange={(e) =>
                        updateField('wheelbaseMm', parseLen(Number(e.target.value) || 2400))
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      CG Height ({lenUnit})
                    </label>
                    <input
                      type="number"
                      step={isIn ? 0.2 : 5}
                      value={fmtLen(input.cgHeightMm, isIn ? 1 : 0)}
                      onChange={(e) =>
                        updateField('cgHeightMm', parseLen(Number(e.target.value) || 450))
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Tire Loaded R ({lenUnit})
                    </label>
                    <input
                      type="number"
                      step={isIn ? 0.2 : 5}
                      value={fmtLen(input.tireRadiusMm, isIn ? 1 : 0)}
                      onChange={(e) =>
                        updateField('tireRadiusMm', parseLen(Number(e.target.value) || 295))
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Front Brake Bias (%)
                    </label>
                    <input
                      type="number"
                      min={45}
                      max={85}
                      step={1}
                      value={input.frontBrakeBiasPct}
                      onChange={(e) =>
                        updateField('frontBrakeBiasPct', Number(e.target.value) || 68)
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Launch Accel (G)
                    </label>
                    <input
                      type="number"
                      min={0.1}
                      max={2.2}
                      step={0.05}
                      value={input.accelG}
                      onChange={(e) =>
                        updateField('accelG', Number(e.target.value) || 0.75)
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Braking Decel (G)
                    </label>
                    <input
                      type="number"
                      min={0.2}
                      max={2.5}
                      step={0.05}
                      value={input.brakeDecelG}
                      onChange={(e) =>
                        updateField('brakeDecelG', Number(e.target.value) || 1.1)
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
              </div>
            )}

            {sidebarTab === 'front' && (
              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Front Suspension Architecture
                  </label>
                  <select
                    value={input.frontArch}
                    onChange={(e) =>
                      updateField('frontArch', e.target.value as SuspensionFrontArch)
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    <option value="macpherson-strut">MacPherson Strut</option>
                    <option value="double-wishbone">Double Wishbone (SLA)</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      LCA Length ({lenUnit})
                    </label>
                    <input
                      type="number"
                      step={isIn ? 0.1 : 1}
                      value={fmtLen(input.frontLcaLengthMm)}
                      onChange={(e) =>
                        updateField('frontLcaLengthMm', parseLen(Number(e.target.value) || 300))
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      LCA Inner Z ({lenUnit})
                    </label>
                    <input
                      type="number"
                      step={isIn ? 0.1 : 1}
                      value={fmtLen(input.frontLcaInnerZMm)}
                      onChange={(e) =>
                        updateField('frontLcaInnerZMm', parseLen(Number(e.target.value) || 180))
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Ball Joint Z ({lenUnit})
                    </label>
                    <input
                      type="number"
                      step={isIn ? 0.1 : 1}
                      value={fmtLen(input.frontLcaOuterZMm)}
                      onChange={(e) =>
                        updateField('frontLcaOuterZMm', parseLen(Number(e.target.value) || 170))
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Rack Inner Z ({lenUnit})
                    </label>
                    <input
                      type="number"
                      step={isIn ? 0.1 : 1}
                      value={fmtLen(input.frontRackInnerZMm)}
                      onChange={(e) =>
                        updateField('frontRackInnerZMm', parseLen(Number(e.target.value) || 195))
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Outer Tie-Rod Z ({lenUnit})
                    </label>
                    <input
                      type="number"
                      step={isIn ? 0.1 : 1}
                      value={fmtLen(input.frontTieRodOuterZMm)}
                      onChange={(e) =>
                        updateField('frontTieRodOuterZMm', parseLen(Number(e.target.value) || 184))
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Rack Offset Y ({lenUnit})
                    </label>
                    <input
                      type="number"
                      step={isIn ? 0.1 : 1}
                      value={fmtLen(input.frontRackInnerYOffsetMm)}
                      onChange={(e) =>
                        updateField(
                          'frontRackInnerYOffsetMm',
                          parseLen(Number(e.target.value) || 315)
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Top Mount Z ({lenUnit})
                    </label>
                    <input
                      type="number"
                      step={isIn ? 0.2 : 5}
                      value={fmtLen(input.frontUpperMountZMm)}
                      onChange={(e) =>
                        updateField(
                          'frontUpperMountZMm',
                          parseLen(Number(e.target.value) || 700)
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  {input.frontArch === 'double-wishbone' ? (
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        UCA Length ({lenUnit})
                      </label>
                      <input
                        type="number"
                        step={isIn ? 0.1 : 1}
                        value={fmtLen(input.frontUcaLengthMm)}
                        onChange={(e) =>
                          updateField(
                            'frontUcaLengthMm',
                            parseLen(Number(e.target.value) || 235)
                          )
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Top Mount Inward ({lenUnit})
                      </label>
                      <input
                        type="number"
                        step={isIn ? 0.1 : 1}
                        value={fmtLen(input.frontUpperMountYOffsetMm)}
                        onChange={(e) =>
                          updateField(
                            'frontUpperMountYOffsetMm',
                            parseLen(Number(e.target.value) || 132)
                          )
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Anti-Dive Angle (°)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      step={0.5}
                      value={input.frontAntiDiveAngleDeg}
                      onChange={(e) =>
                        updateField(
                          'frontAntiDiveAngleDeg',
                          Number(e.target.value) || 0
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Front Wheel Rate ({rateUnit})
                    </label>
                    <input
                      type="number"
                      min={10}
                      step={isIn ? 10 : 2}
                      value={fmtRate(input.frontWheelRateNmm)}
                      onChange={(e) =>
                        updateField(
                          'frontWheelRateNmm',
                          parseRate(Number(e.target.value) || 40)
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
              </div>
            )}

            {sidebarTab === 'rear' && (
              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Rear Architecture (Tramp &amp; Squat Control)
                  </label>
                  <select
                    value={input.rearArch}
                    onChange={(e) =>
                      updateField('rearArch', e.target.value as SuspensionRearArch)
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    <option value="4-link-coilover">Equal / Converging 4-Link + Coilovers</option>
                    <option value="slipper-leaf">Rally Slipper Leaf Spring</option>
                    <option value="leaf-plus-tramp-bars">Multi-Leaf + Anti-Tramp Bars</option>
                    <option value="leaf-spring">Standard Multi-Leaf Spring</option>
                    <option value="irs-wishbone">Independent Rear (IRS Wishbone)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Lateral Axle Location
                  </label>
                  <select
                    value={input.rearLateralLocate}
                    onChange={(e) =>
                      updateField(
                        'rearLateralLocate',
                        e.target.value as SuspensionLateralLocate
                      )
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    <option value="watts-linkage">Watts Linkage (0 mm lateral scrub)</option>
                    <option value="panhard-rod">Panhard Rod</option>
                    <option value="leaf-shackle">Leaf Spring / Shackles</option>
                    <option value="wishbone-irs">IRS Wishbones</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Upper Link Len ({lenUnit})
                    </label>
                    <input
                      type="number"
                      step={isIn ? 0.2 : 5}
                      value={fmtLen(input.rearUpperLinkLengthMm)}
                      onChange={(e) =>
                        updateField(
                          'rearUpperLinkLengthMm',
                          parseLen(Number(e.target.value) || 480)
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Lower Link Len ({lenUnit})
                    </label>
                    <input
                      type="number"
                      step={isIn ? 0.2 : 5}
                      value={fmtLen(input.rearLowerLinkLengthMm)}
                      onChange={(e) =>
                        updateField(
                          'rearLowerLinkLengthMm',
                          parseLen(Number(e.target.value) || 480)
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Upper Axle Z ({lenUnit})
                    </label>
                    <input
                      type="number"
                      step={isIn ? 0.1 : 2}
                      value={fmtLen(input.rearUpperAxleZMm)}
                      onChange={(e) =>
                        updateField(
                          'rearUpperAxleZMm',
                          parseLen(Number(e.target.value) || 365)
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Upper Chassis Z ({lenUnit})
                    </label>
                    <input
                      type="number"
                      step={isIn ? 0.1 : 2}
                      value={fmtLen(input.rearUpperChassisZMm)}
                      onChange={(e) =>
                        updateField(
                          'rearUpperChassisZMm',
                          parseLen(Number(e.target.value) || 360)
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Lower Axle Z ({lenUnit})
                    </label>
                    <input
                      type="number"
                      step={isIn ? 0.1 : 2}
                      value={fmtLen(input.rearLowerAxleZMm)}
                      onChange={(e) =>
                        updateField(
                          'rearLowerAxleZMm',
                          parseLen(Number(e.target.value) || 185)
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Lower Chassis Z ({lenUnit})
                    </label>
                    <input
                      type="number"
                      step={isIn ? 0.1 : 2}
                      value={fmtLen(input.rearLowerChassisZMm)}
                      onChange={(e) =>
                        updateField(
                          'rearLowerChassisZMm',
                          parseLen(Number(e.target.value) || 195)
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Panhard Length ({lenUnit})
                    </label>
                    <input
                      type="number"
                      step={isIn ? 0.5 : 10}
                      value={fmtLen(input.rearPanhardLengthMm, isIn ? 1 : 0)}
                      onChange={(e) =>
                        updateField(
                          'rearPanhardLengthMm',
                          parseLen(Number(e.target.value) || 940)
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Rear Wheel Rate ({rateUnit})
                    </label>
                    <input
                      type="number"
                      min={8}
                      step={isIn ? 10 : 2}
                      value={fmtRate(input.rearWheelRateNmm)}
                      onChange={(e) =>
                        updateField(
                          'rearWheelRateNmm',
                          parseRate(Number(e.target.value) || 32)
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
              </div>
            )}

            {sidebarTab === 'travel' && (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Bump Travel ({lenUnit})
                    </label>
                    <input
                      type="number"
                      min={20}
                      step={isIn ? 0.2 : 5}
                      value={fmtLen(input.bumpTravelMm, isIn ? 1 : 0)}
                      onChange={(e) =>
                        updateField(
                          'bumpTravelMm',
                          parseLen(Number(e.target.value) || 65)
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Droop Travel ({lenUnit})
                    </label>
                    <input
                      type="number"
                      min={20}
                      step={isIn ? 0.2 : 5}
                      value={fmtLen(input.droopTravelMm, isIn ? 1 : 0)}
                      onChange={(e) =>
                        updateField(
                          'droopTravelMm',
                          parseLen(Number(e.target.value) || 65)
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Damper Stroke ({lenUnit})
                    </label>
                    <input
                      type="number"
                      min={60}
                      step={isIn ? 0.2 : 5}
                      value={fmtLen(input.damperStrokeMm, isIn ? 1 : 0)}
                      onChange={(e) =>
                        updateField(
                          'damperStrokeMm',
                          parseLen(Number(e.target.value) || 150)
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Motion Ratio
                    </label>
                    <input
                      type="number"
                      min={0.45}
                      max={1.05}
                      step={0.02}
                      value={input.motionRatio}
                      onChange={(e) =>
                        updateField('motionRatio', Number(e.target.value) || 0.88)
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Coil Free Len ({lenUnit})
                    </label>
                    <input
                      type="number"
                      step={isIn ? 0.2 : 5}
                      value={fmtLen(input.coilFreeLengthMm, isIn ? 1 : 0)}
                      onChange={(e) =>
                        updateField(
                          'coilFreeLengthMm',
                          parseLen(Number(e.target.value) || 254)
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Coil Solid Len ({lenUnit})
                    </label>
                    <input
                      type="number"
                      step={isIn ? 0.2 : 5}
                      value={fmtLen(input.coilSolidLengthMm, isIn ? 1 : 0)}
                      onChange={(e) =>
                        updateField(
                          'coilSolidLengthMm',
                          parseLen(Number(e.target.value) || 96)
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Spring Preload ({lenUnit})
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={isIn ? 0.1 : 2}
                      value={fmtLen(input.springPreloadMm, isIn ? 1 : 0)}
                      onChange={(e) =>
                        updateField(
                          'springPreloadMm',
                          parseLen(Number(e.target.value) || 0)
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Joint Limit (°)
                    </label>
                    <input
                      type="number"
                      min={8}
                      max={40}
                      step={1}
                      value={input.jointMaxAngleDeg}
                      onChange={(e) =>
                        updateField(
                          'jointMaxAngleDeg',
                          Number(e.target.value) || 22
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Right Engineering Content */}
        <section className="lg:col-span-8 xl:col-span-9 space-y-4">
          {/* Interactive Wheel Travel Test Slider */}
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
              <div className="flex items-center gap-2">
                <Gauge className="w-4 h-4 text-blue-600" />
                <span className="text-xs font-semibold text-slate-900">
                  Interactive Wheel Travel Sweep Test Position
                </span>
                <span className="text-xs font-mono tabular-nums font-semibold text-blue-700">
                  {result.activePoint.wheelTravelMm > 0
                    ? `+${fmtLen(result.activePoint.wheelTravelMm, 1)}`
                    : fmtLen(result.activePoint.wheelTravelMm, 1)}{' '}
                  {lenUnit} ({result.activePoint.wheelTravelMm > 0 ? 'Bump' : result.activePoint.wheelTravelMm < 0 ? 'Droop' : 'Static'})
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums text-slate-700">
                <span>
                  Steer: <strong>{result.activePoint.bumpSteerDeg >= 0 ? '+' : ''}{result.activePoint.bumpSteerDeg.toFixed(3)}°</strong>
                </span>
                <span>
                  Camber: <strong>{result.activePoint.camberChangeDeg >= 0 ? '+' : ''}{result.activePoint.camberChangeDeg.toFixed(2)}°</strong>
                </span>
                <span>
                  Pinion Δ: <strong>{result.activePoint.rearPinionAngleDeltaDeg >= 0 ? '+' : ''}{result.activePoint.rearPinionAngleDeltaDeg.toFixed(2)}°</strong>
                </span>
                <span>
                  Joint: <strong>{result.activePoint.jointAngleDeg.toFixed(1)}°</strong>
                </span>
                <span
                  className={`font-semibold ${
                    result.activePoint.bindingRisk ? 'text-red-600' : 'text-emerald-700'
                  }`}
                >
                  {result.activePoint.bindingRisk ? 'BIND RISK' : 'CLEAR'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap">
                -{fmtLen(input.droopTravelMm, 0)} {lenUnit}
              </span>
              <input
                type="range"
                min={-Math.round(input.droopTravelMm)}
                max={Math.round(input.bumpTravelMm)}
                step={5}
                value={Math.round(result.activePoint.wheelTravelMm)}
                onChange={(e) =>
                  updateField('testTravelMm', Number(e.target.value))
                }
                aria-label="Test wheel travel position"
                className="flex-1 accent-blue-600 cursor-pointer"
              />
              <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap">
                +{fmtLen(input.bumpTravelMm, 0)} {lenUnit}
              </span>
              <button
                type="button"
                onClick={() => updateField('testTravelMm', 0)}
                className="px-2 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer whitespace-nowrap"
              >
                Zero (Ride)
              </button>
            </div>
          </div>

          {/* 4-Tile KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-[11px] font-medium text-slate-500">
                Front Bump Steer &amp; Rack Tuning
              </div>
              <div
                className={`text-xl font-bold font-mono tabular-nums mt-1 ${
                  result.bumpSteerSlopeDegPer25Mm > 0.35
                    ? 'text-amber-700'
                    : 'text-slate-900'
                }`}
              >
                {result.bumpSteerSlopeDegPer25Mm.toFixed(3)}°{' '}
                <span className="text-xs font-normal text-slate-500">/ 25 mm</span>
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-600 mt-1">
                Ideal Rack Z {fmtLen(result.idealTieRodInnerZMm, 1)} {lenUnit} · Error{' '}
                {result.tieRodHeightErrorMm >= 0 ? '+' : ''}
                {fmtLen(result.tieRodHeightErrorMm, 1)} {lenUnit}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-[11px] font-medium text-slate-500">
                Accel Squat/Rise &amp; Brake Dive
              </div>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                {result.antiSquatPct.toFixed(1)}%{' '}
                <span className="text-xs font-normal text-slate-500">Anti-Squat</span>
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-600 mt-1">
                Accel {result.rearAccelPitchMm > 0 ? '+' : ''}
                {fmtLen(result.rearAccelPitchMm, 1)} {lenUnit} · Dive{' '}
                {fmtLen(result.frontBrakeDiveMm, 1)} {lenUnit} ({result.frontAntiDivePct}%)
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-[11px] font-medium text-slate-500">
                Axle Tramp &amp; Pinion Control
              </div>
              <div
                className={`text-xl font-bold font-mono tabular-nums mt-1 ${
                  result.trampRiskScore >= 60
                    ? 'text-red-700'
                    : result.trampRiskScore >= 32
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                }`}
              >
                {result.trampRiskLabel}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-600 mt-1">
                Score {result.trampRiskScore}/100 · {result.pinionWindupDeg}° windup ·{' '}
                {result.pinionTravelSwingDeg}° swing
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-[11px] font-medium text-slate-500">
                Travel, Coil &amp; Joint Binding
              </div>
              <div
                className={`text-xl font-bold font-mono tabular-nums mt-1 ${
                  result.travelBindWarning ? 'text-red-700' : 'text-emerald-700'
                }`}
              >
                {fmtLen(result.damperStrokeMarginMm, 1)} {lenUnit}{' '}
                <span className="text-xs font-normal text-slate-500">Shock Margin</span>
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-600 mt-1">
                Coil {fmtLen(result.coilBindMarginMm, 1)} {lenUnit} · Joint{' '}
                {result.jointArticulationMarginDeg.toFixed(1)}° left
              </div>
            </div>
          </div>

          {/* Warnings Banner */}
          {result.warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-lg p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                Kinematic &amp; Binding Alerts ({result.warnings.length})
              </div>
              <ul className="list-disc pl-5 space-y-1 text-xs text-amber-900">
                {result.warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Dual Engineering Diagrams */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-6 bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                  <Compass className="w-4 h-4 text-blue-600" />
                  Side-View Anti-Squat, Anti-Dive &amp; Link Geometry
                </h3>
                <span className="text-[11px] font-mono text-slate-500">
                  {result.antiSquatBehaviorLabel}
                </span>
              </div>
              {renderSideViewSvg()}
            </div>

            <div className="xl:col-span-6 bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-blue-600" />
                  Bump-Steer &amp; Camber Gain Travel Sweep
                </h3>
                <span className="text-[11px] font-mono text-slate-500">
                  Camber Gain {result.camberGainDegPer25Mm >= 0 ? '+' : ''}
                  {result.camberGainDegPer25Mm.toFixed(2)}° / 25 mm
                </span>
              </div>
              {renderBumpSteerChart()}
            </div>
          </div>

          {/* Setup Diagnostic & Engineering Recommendations */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Chassis Setup Diagnostics &amp; Adjustment Targets
              </h3>
              <div className="flex flex-wrap gap-4 text-[11px] font-mono tabular-nums text-slate-600">
                <span>
                  Front RC Z: <strong>{fmtLen(result.staticFrontRollCenterZMm, 1)} {lenUnit}</strong>
                </span>
                <span>
                  Panhard Scrub: <strong>{fmtLen(result.maxPanhardScrubMm, 2)} {lenUnit}</strong>
                </span>
                <span>
                  Link Bind Conflict: <strong>{fmtLen(result.maxLinkBindConflictMm, 2)} {lenUnit}</strong>
                </span>
                <span>
                  Safe Usable Travel: <strong>+{fmtLen(result.safeUsableBumpMm, 0)} / -{fmtLen(result.safeUsableDroopMm, 0)} {lenUnit}</strong>
                </span>
              </div>
            </div>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-700">
              {result.setupRecommendations.map((rec, idx) => (
                <li
                  key={idx}
                  className="bg-slate-50 border border-slate-200 rounded px-3 py-2 leading-relaxed"
                >
                  {rec}
                </li>
              ))}
            </ul>
          </div>

          {/* Full Bump-to-Droop Sweep Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-slate-900">
                  Full Bump-to-Droop Kinematic &amp; Clearance Sweep Table
                </h3>
                <p className="text-[11px] text-slate-500">
                  Click any row to inspect that suspension compression/rebound position on the chart and live cursor
                </p>
              </div>
              <span className="text-[11px] font-mono tabular-nums text-slate-500">
                Total Wheel Travel: {fmtLen(result.totalWheelTravelMm, 0)} {lenUnit} · Req. Damper Stroke: {fmtLen(result.requiredDamperStrokeMm, 1)} {lenUnit}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-2 px-3 text-right font-semibold whitespace-nowrap">
                      Travel ({lenUnit})
                    </th>
                    <th className="py-2 px-3 text-right font-semibold whitespace-nowrap">
                      Bump Steer (°)
                    </th>
                    <th className="py-2 px-3 text-right font-semibold whitespace-nowrap">
                      Toe (mm/m)
                    </th>
                    <th className="py-2 px-3 text-right font-semibold whitespace-nowrap">
                      Camber Δ (°)
                    </th>
                    <th className="py-2 px-3 text-right font-semibold whitespace-nowrap">
                      Front RC Z ({lenUnit})
                    </th>
                    <th className="py-2 px-3 text-right font-semibold whitespace-nowrap">
                      Pinion Δ (°)
                    </th>
                    <th className="py-2 px-3 text-right font-semibold whitespace-nowrap">
                      Lat Scrub ({lenUnit})
                    </th>
                    <th className="py-2 px-3 text-right font-semibold whitespace-nowrap">
                      Joint (°)
                    </th>
                    <th className="py-2 px-3 text-right font-semibold whitespace-nowrap">
                      Shock Left ({lenUnit})
                    </th>
                    <th className="py-2 px-3 text-right font-semibold whitespace-nowrap">
                      Coil Clear ({lenUnit})
                    </th>
                    <th className="py-2 px-3 text-center font-semibold whitespace-nowrap">
                      Envelope
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {result.sweep.map((pt) => {
                    const isSelected =
                      Math.abs(pt.wheelTravelMm - result.activePoint.wheelTravelMm) < 5;
                    return (
                      <tr
                        key={pt.wheelTravelMm}
                        onClick={() => updateField('testTravelMm', pt.wheelTravelMm)}
                        className={`cursor-pointer transition-colors ${
                          pt.bindingRisk
                            ? 'bg-red-50/80 hover:bg-red-100/70'
                            : isSelected
                              ? 'bg-blue-50 hover:bg-blue-100/70'
                              : pt.wheelTravelMm === 0
                                ? 'bg-slate-50/70 hover:bg-slate-100'
                                : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2 px-3 text-right font-semibold text-slate-900">
                          {pt.wheelTravelMm > 0
                            ? `+${fmtLen(pt.wheelTravelMm, 1)}`
                            : fmtLen(pt.wheelTravelMm, 1)}
                        </td>
                        <td
                          className={`py-2 px-3 text-right ${
                            Math.abs(pt.bumpSteerDeg) > 0.35
                              ? 'text-amber-700 font-semibold'
                              : 'text-slate-700'
                          }`}
                        >
                          {pt.bumpSteerDeg >= 0 ? '+' : ''}
                          {pt.bumpSteerDeg.toFixed(3)}°
                        </td>
                        <td className="py-2 px-3 text-right text-slate-600">
                          {pt.bumpSteerMmPerM >= 0 ? '+' : ''}
                          {pt.bumpSteerMmPerM.toFixed(1)}
                        </td>
                        <td className="py-2 px-3 text-right text-slate-700">
                          {pt.camberChangeDeg >= 0 ? '+' : ''}
                          {pt.camberChangeDeg.toFixed(2)}°
                        </td>
                        <td className="py-2 px-3 text-right text-slate-700">
                          {fmtLen(pt.frontRollCenterZMm, 1)}
                        </td>
                        <td className="py-2 px-3 text-right text-slate-700">
                          {pt.rearPinionAngleDeltaDeg >= 0 ? '+' : ''}
                          {pt.rearPinionAngleDeltaDeg.toFixed(2)}°
                        </td>
                        <td className="py-2 px-3 text-right text-slate-700">
                          {fmtLen(pt.panhardLateralShiftMm, 2)}
                        </td>
                        <td
                          className={`py-2 px-3 text-right ${
                            pt.jointAngleDeg > input.jointMaxAngleDeg
                              ? 'text-red-700 font-semibold'
                              : 'text-slate-700'
                          }`}
                        >
                          {pt.jointAngleDeg.toFixed(1)}°
                        </td>
                        <td
                          className={`py-2 px-3 text-right ${
                            pt.shockRemainingStrokeMm < 3
                              ? 'text-red-700 font-semibold'
                              : 'text-slate-700'
                          }`}
                        >
                          {fmtLen(pt.shockRemainingStrokeMm, 1)}
                        </td>
                        <td
                          className={`py-2 px-3 text-right ${
                            pt.coilBindClearanceMm < 4
                              ? 'text-red-700 font-semibold'
                              : 'text-slate-700'
                          }`}
                        >
                          {fmtLen(pt.coilBindClearanceMm, 1)}
                        </td>
                        <td className="py-2 px-3 text-center">
                          <span
                            className={`text-[11px] font-semibold ${
                              pt.bindingRisk ? 'text-red-700' : 'text-emerald-700'
                            }`}
                          >
                            {pt.bindingRisk ? 'BIND RISK' : 'CLEAR'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <BumpSteerShimPanel unit={unit} />

          <EngineeringAssumptionTable
            title="SI Full-Chassis 4-Link & Anti-Geometry Parameter Audit (SAE J670)"
            rows={[
              {
                parameter: 'Wheelbase',
                symbol: 'L_wb',
                value: input.wheelbaseMm.toFixed(0),
                siUnit: 'mm',
                standard: 'Chassis Datum',
                source: 'verified',
              },
              {
                parameter: 'Sprung / Total Mass',
                symbol: 'm_total',
                value: input.vehicleMassKg.toFixed(0),
                siUnit: 'kg',
                standard: 'Corner-Weight Scale',
                source: 'verified',
              },
              {
                parameter: 'CG Height Above Ground',
                symbol: 'h_cg',
                value: input.cgHeightMm.toFixed(0),
                siUnit: 'mm',
                standard: 'Estimated / Tilt-Test',
                source: 'assumed',
              },
              {
                parameter: 'Motion Ratio (Wheel/Spring)',
                symbol: 'MR',
                value: input.motionRatio.toFixed(2),
                siUnit: '—',
                standard: 'SAE J670',
                source: 'verified',
              },
              {
                parameter: 'Static Anti-Squat',
                symbol: '%AS',
                value: result.antiSquatPct.toFixed(1),
                siUnit: '%',
                standard: '4-Link IC Solver',
                source: 'constant',
              },
            ] satisfies EngineeringAssumptionRow[]}
            verified={assumptionsVerified}
            onToggleVerified={setAssumptionsVerified}
          />
        </section>
      </div>
      )}
    </div>
  );
};
