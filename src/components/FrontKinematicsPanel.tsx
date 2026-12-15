import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  Compass,
  FileSpreadsheet,
  RotateCcw,
  Sliders,
} from 'lucide-react';
import {
  calculateFrontKinematics,
  createDefaultFrontKinematicsInput,
  FRONT_KINEMATICS_PRESETS,
  FrontKinematicsInput,
  getFrontKinematicsAssumptionRows,
  solveFrontKinematicsAtTravel,
} from '../utils/frontKinematicsMath';
import { EngineeringAssumptionTable } from './EngineeringAssumptionTable';
import { Suspension3DViewport } from './Suspension3DViewport';
import { UnitSystem } from '../types/engineering';
import { safeStorageSetJson } from '../utils/safeStorage';

export const FRONT_KINEMATICS_STORAGE_KEY = 'formmet.frontKinematics.v1';

function loadFrontKinematicsInput(): FrontKinematicsInput {
  const def = createDefaultFrontKinematicsInput();
  try {
    const raw = window.localStorage.getItem(FRONT_KINEMATICS_STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return def;
    return { ...def, ...parsed };
  } catch {
    return def;
  }
}

interface FrontKinematicsPanelProps {
  unit?: UnitSystem;
  activeCarName?: string;
  activeCarSyncData?: {
    frontTrackMm: number;
    wheelbaseMm: number;
    cgHeightMm: number;
    loadedTireRadiusMm: number;
    wheelRimInnerDiaMm: number;
    frontBrakeBiasPct: number;
    brakeDecelG: number;
    vehicleMassKg: number;
  };
}

export const FrontKinematicsPanel: React.FC<FrontKinematicsPanelProps> = ({
  unit = 'mm',
  activeCarName,
  activeCarSyncData,
}) => {
  const [input, setInput] = useState<FrontKinematicsInput>(loadFrontKinematicsInput);
  const [inspectTravelMm, setInspectTravelMm] = useState<number>(0);
  const [assumptionsVerified, setAssumptionsVerified] = useState(false);

  useEffect(() => {
    safeStorageSetJson(
      FRONT_KINEMATICS_STORAGE_KEY,
      input,
      'front kinematics model'
    );
  }, [input]);

  const result = useMemo(() => calculateFrontKinematics(input), [input]);
  const livePoint = useMemo(
    () => solveFrontKinematicsAtTravel(input, inspectTravelMm),
    [input, inspectTravelMm]
  );
  const assumptionRows = useMemo(
    () => getFrontKinematicsAssumptionRows(input, assumptionsVerified),
    [input, assumptionsVerified]
  );

  const updateField = <K extends keyof FrontKinematicsInput>(
    key: K,
    val: FrontKinematicsInput[K]
  ) => {
    setInput((prev) => ({ ...prev, [key]: val }));
  };

  const handleSyncFromCar = () => {
    if (!activeCarSyncData) return;
    setInput((prev) => ({
      ...prev,
      frontTrackMm: activeCarSyncData.frontTrackMm,
      wheelbaseMm: activeCarSyncData.wheelbaseMm,
      cgHeightMm: activeCarSyncData.cgHeightMm,
      loadedTireRadiusMm: activeCarSyncData.loadedTireRadiusMm,
      wheelRimInnerDiaMm: activeCarSyncData.wheelRimInnerDiaMm,
      frontBrakeBiasPct: activeCarSyncData.frontBrakeBiasPct,
      brakeDecelG: activeCarSyncData.brakeDecelG,
      vehicleMassKg: activeCarSyncData.vehicleMassKg,
    }));
  };

  const handleExportCsv = () => {
    const headers = [
      'Travel (mm)',
      'Camber (deg)',
      'Camber Gain (deg)',
      'Roll Centre Z (mm)',
      'Half-Track Change (mm)',
      'Scrub Radius (mm)',
      'KPI (deg)',
      'FVSA Length (mm)',
      'Max Joint Angle (deg)',
    ];
    const rows = result.points.map((p) => [
      p.travelMm,
      p.camberDeg,
      p.camberChangeDeg,
      p.rollCentreZMm,
      p.halfTrackChangeMm,
      p.scrubRadiusMm,
      p.kpiDeg,
      p.fvsaLengthMm ?? 'INF',
      p.maxJointArticulationDeg,
    ]);
    const csv = [
      `# FormMetal Front Suspension Kinematics Sweep (${input.architecture})`,
      `# Preset: ${input.presetName} | Anti-Dive: ${result.frontAntiDivePct}% | Static RC: ${result.staticRollCentreZMm} mm`,
      headers.join(','),
      ...rows.map((r) => r.join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `formmet-front-kinematics-${input.architecture}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // --- SVG 1: Interactive Front-View Kinematic Linkage Diagram ---
  const renderFrontViewSvg = () => {
    const W = 540;
    const H = 310;
    const clX = 115; // Vehicle centerline Y = 0
    const groundY = 265;
    const scale = 0.36; // px per mm (covers Y up to ~1050 mm, Z up to ~730 mm)

    const toX = (yMm: number) => clX + yMm * scale;
    const toY = (zMm: number) => groundY - zMm * scale;

    const halfTrack = input.frontTrackMm / 2 + livePoint.halfTrackChangeMm;
    const wheelGroundZ = inspectTravelMm;
    const tireCenterY = halfTrack;
    const tireCenterZ = wheelGroundZ + input.loadedTireRadiusMm;

    const icClamped =
      livePoint.icYMm !== null && livePoint.icZMm !== null
        ? {
            x: Math.max(15, Math.min(W - 15, toX(livePoint.icYMm))),
            y: Math.max(15, Math.min(H - 15, toY(livePoint.icZMm))),
          }
        : null;

    const rcZAbs = wheelGroundZ + livePoint.rollCentreZMm;
    const rcSvgY = Math.max(18, Math.min(H - 12, toY(rcZAbs)));

    return (
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto bg-slate-50 border border-slate-200 rounded-md"
      >
        {/* Centerline & Ground */}
        <line x1={clX} y1={12} x2={clX} y2={H - 12} stroke="#94a3b8" strokeDasharray="5 4" strokeWidth="1.2" />
        <text x={clX + 4} y={24} fontSize="9.5" fill="#64748b" fontWeight="600">
          CL (Y=0)
        </text>
        <line
          x1={16}
          y1={toY(wheelGroundZ)}
          x2={W - 16}
          y2={toY(wheelGroundZ)}
          stroke="#475569"
          strokeWidth="1.8"
        />
        <text x={W - 120} y={toY(wheelGroundZ) - 5} fontSize="9" fill="#475569" fontWeight="600">
          Ground (z={inspectTravelMm >= 0 ? `+${inspectTravelMm}` : inspectTravelMm} mm)
        </text>

        {/* Tire Envelope */}
        <g
          transform={`rotate(${-livePoint.camberDeg} ${toX(tireCenterY)} ${toY(tireCenterZ)})`}
        >
          <rect
            x={toX(tireCenterY - 105)}
            y={toY(tireCenterZ + input.loadedTireRadiusMm)}
            width={210 * scale}
            height={input.loadedTireRadiusMm * 2 * scale}
            rx="10"
            fill="#e2e8f0"
            stroke="#64748b"
            strokeWidth="1.5"
            opacity="0.72"
          />
          {/* Rim Barrel */}
          <rect
            x={toX(tireCenterY - 75)}
            y={toY(tireCenterZ + input.wheelRimInnerDiaMm / 2)}
            width={150 * scale}
            height={input.wheelRimInnerDiaMm * scale}
            rx="4"
            fill="none"
            stroke="#94a3b8"
            strokeDasharray="3 2"
            strokeWidth="1.1"
          />
        </g>

        {/* Instant Centre & Roll Centre Projection Lines */}
        {icClamped && (
          <>
            <line
              x1={toX(livePoint.lbjYMm)}
              y1={toY(livePoint.lbjZMm)}
              x2={icClamped.x}
              y2={icClamped.y}
              stroke="#93c5fd"
              strokeDasharray="4 3"
              strokeWidth="1.2"
            />
            <line
              x1={toX(livePoint.ubjYMm)}
              y1={toY(livePoint.ubjZMm)}
              x2={icClamped.x}
              y2={icClamped.y}
              stroke="#93c5fd"
              strokeDasharray="4 3"
              strokeWidth="1.2"
            />
            <line
              x1={toX(halfTrack)}
              y1={toY(wheelGroundZ)}
              x2={clX}
              y2={rcSvgY}
              stroke="#f59e0b"
              strokeDasharray="5 3"
              strokeWidth="1.5"
            />
            <circle cx={icClamped.x} cy={icClamped.y} r="4" fill="#3b82f6" />
            <text x={icClamped.x + 6} y={icClamped.y - 4} fontSize="9" fill="#1d4ed8" fontWeight="700">
              IC
            </text>
          </>
        )}

        {/* Kingpin Axis (LBJ -> UBJ / Strut Top) */}
        <line
          x1={toX(livePoint.lbjYMm)}
          y1={toY(livePoint.lbjZMm)}
          x2={toX(livePoint.ubjYMm)}
          y2={toY(livePoint.ubjZMm)}
          stroke="#0f172a"
          strokeWidth={input.architecture === 'macpherson-strut' ? 4.5 : 3}
          strokeLinecap="round"
        />

        {/* Lower Control Arm (LCA) */}
        <line
          x1={toX(input.lcaInnerYMm)}
          y1={toY(input.lcaInnerZMm)}
          x2={toX(livePoint.lbjYMm)}
          y2={toY(livePoint.lbjZMm)}
          stroke="#2563eb"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle cx={toX(input.lcaInnerYMm)} cy={toY(input.lcaInnerZMm)} r="4" fill="#1d4ed8" />
        <circle cx={toX(livePoint.lbjYMm)} cy={toY(livePoint.lbjZMm)} r="4.5" fill="#0f172a" />

        {/* Upper Control Arm (Double Wishbone) OR Strut Top Mount */}
        {input.architecture === 'double-wishbone' ? (
          <>
            <line
              x1={toX(input.ucaInnerYMm)}
              y1={toY(input.ucaInnerZMm)}
              x2={toX(livePoint.ubjYMm)}
              y2={toY(livePoint.ubjZMm)}
              stroke="#059669"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <circle cx={toX(input.ucaInnerYMm)} cy={toY(input.ucaInnerZMm)} r="4" fill="#047857" />
            <circle cx={toX(livePoint.ubjYMm)} cy={toY(livePoint.ubjZMm)} r="4.5" fill="#0f172a" />
          </>
        ) : (
          <>
            <rect
              x={toX(input.strutTopYMm) - 10}
              y={toY(input.strutTopZMm) - 4}
              width="20"
              height="8"
              rx="2"
              fill="#059669"
            />
            <text
              x={toX(input.strutTopYMm) + 14}
              y={toY(input.strutTopZMm) + 3}
              fontSize="9"
              fill="#047857"
              fontWeight="700"
            >
              Strut Top
            </text>
          </>
        )}

        {/* Roll Centre Marker on Centerline */}
        <circle
          cx={clX}
          cy={rcSvgY}
          r="5.5"
          fill={livePoint.rollCentreZMm >= 0 ? '#f59e0b' : '#dc2626'}
          stroke="#ffffff"
          strokeWidth="1.5"
        />
        <text
          x={clX - 96}
          y={rcSvgY + 3}
          fontSize="9.5"
          fill={livePoint.rollCentreZMm >= 0 ? '#b45309' : '#b91c1c'}
          fontWeight="700"
        >
          RC {livePoint.rollCentreZMm.toFixed(0)} mm
        </text>
      </svg>
    );
  };

  // --- SVG 2: Camber Gain & Roll Centre Curve vs Travel ---
  const renderCurvesSvg = () => {
    const W = 540;
    const H = 220;
    const padL = 44;
    const padR = 44;
    const padT = 22;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const minT = result.points[0]?.travelMm ?? -65;
    const maxT = result.points[result.points.length - 1]?.travelMm ?? 65;
    const xOf = (t: number) => padL + ((t - minT) / Math.max(1, maxT - minT)) * plotW;

    const cambers = result.points.map((p) => p.camberDeg);
    const minC = Math.min(-5, ...cambers) - 0.5;
    const maxC = Math.max(1, ...cambers) + 0.5;
    const yCamber = (c: number) => padT + ((maxC - c) / Math.max(0.5, maxC - minC)) * plotH;

    const rcs = result.points.map((p) => p.rollCentreZMm);
    const minRc = Math.min(-60, ...rcs) - 10;
    const maxRc = Math.max(140, ...rcs) + 10;
    const yRc = (rc: number) => padT + ((maxRc - rc) / Math.max(20, maxRc - minRc)) * plotH;

    const camberPath = result.points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xOf(p.travelMm).toFixed(1)} ${yCamber(p.camberDeg).toFixed(1)}`)
      .join(' ');
    const rcPath = result.points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xOf(p.travelMm).toFixed(1)} ${yRc(p.rollCentreZMm).toFixed(1)}`)
      .join(' ');

    return (
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto bg-white border border-slate-200 rounded-md"
      >
        {/* Plot box */}
        <rect x={padL} y={padT} width={plotW} height={plotH} fill="#f8fafc" stroke="#cbd5e1" />
        {/* Zero travel vertical line */}
        <line x1={xOf(0)} y1={padT} x2={xOf(0)} y2={padT + plotH} stroke="#94a3b8" strokeDasharray="3 3" />
        {/* Current slider cursor */}
        <line
          x1={xOf(inspectTravelMm)}
          y1={padT}
          x2={xOf(inspectTravelMm)}
          y2={padT + plotH}
          stroke="#0f172a"
          strokeWidth="1.2"
          strokeDasharray="2 2"
        />

        {/* Camber Path (Blue) */}
        <path d={camberPath} fill="none" stroke="#2563eb" strokeWidth="2.5" />
        {/* RC Path (Amber) */}
        <path d={rcPath} fill="none" stroke="#d97706" strokeWidth="2.2" strokeDasharray="5 3" />

        {/* Live points */}
        <circle cx={xOf(inspectTravelMm)} cy={yCamber(livePoint.camberDeg)} r="4" fill="#2563eb" />
        <circle cx={xOf(inspectTravelMm)} cy={yRc(livePoint.rollCentreZMm)} r="4" fill="#d97706" />

        {/* Axis labels */}
        <text x={padL} y={14} fontSize="9.5" fill="#2563eb" fontWeight="700">
          — Camber (deg): {minC.toFixed(1)}° to {maxC.toFixed(1)}°
        </text>
        <text x={W - padR} y={14} textAnchor="end" fontSize="9.5" fill="#b45309" fontWeight="700">
          -- Roll Centre Z (mm): {minRc.toFixed(0)} to {maxRc.toFixed(0)} mm
        </text>
        <text x={padL} y={H - 10} fontSize="9" fill="#64748b">
          Droop {minT} mm
        </text>
        <text x={xOf(0)} y={H - 10} textAnchor="middle" fontSize="9" fill="#0f172a" fontWeight="600">
          Static (0)
        </text>
        <text x={padL + plotW} y={H - 10} textAnchor="end" fontSize="9" fill="#64748b">
          Bump +{maxT} mm
        </text>
      </svg>
    );
  };

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Compass className="w-4 h-4 text-blue-600" />
              Double-Wishbone (SLA) &amp; MacPherson Front Suspension Kinematics Solver
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Exact ISO 8855 4-bar / strut linkage solver for Camber Gain, Instant Centre, Roll Centre height &amp; 2° roll migration, Scrub Radius, and Side-View Anti-Dive.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {activeCarSyncData && (
              <button
                type="button"
                onClick={handleSyncFromCar}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100 cursor-pointer"
              >
                <Car className="w-3.5 h-3.5" />
                Sync {activeCarName || 'Active Car'}
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              Export Sweep CSV
            </button>
            <button
              type="button"
              onClick={() => {
                setInput(createDefaultFrontKinematicsInput());
                setInspectTravelMm(0);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        {/* Presets */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {FRONT_KINEMATICS_PRESETS.map((p) => {
            const active = input.presetName === p.input.presetName;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setInput(p.input);
                  setInspectTravelMm(0);
                }}
                className={`text-left p-2.5 rounded-md border text-xs transition-colors cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-blue-50/70 text-slate-900'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100 text-slate-700'
                }`}
              >
                <div className="font-semibold">{p.label}</div>
                <div className="text-[10.5px] text-slate-500 mt-0.5">{p.subtitle}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: Left Coordinates | Right Visuals & KPIs */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Coordinate Inputs */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-800 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-blue-600" />
              Front Pivot Coordinates (SI mm · ISO 8855)
            </h3>
            <div className="inline-flex bg-slate-100 p-0.5 rounded border border-slate-200 text-[11px]">
              <button
                type="button"
                onClick={() => updateField('architecture', 'double-wishbone')}
                className={`px-2 py-0.5 rounded font-medium cursor-pointer ${
                  input.architecture === 'double-wishbone'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Double-Wishbone
              </button>
              <button
                type="button"
                onClick={() => updateField('architecture', 'macpherson-strut')}
                className={`px-2 py-0.5 rounded font-medium cursor-pointer ${
                  input.architecture === 'macpherson-strut'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                MacPherson
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="text-slate-600 font-medium">Front Track Width (mm)</span>
              <input
                type="number"
                step={5}
                value={input.frontTrackMm}
                onChange={(e) => updateField('frontTrackMm', Number(e.target.value))}
                className="w-full px-2 py-1.5 border border-slate-300 rounded font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-600 font-medium">Loaded Tire Radius (mm)</span>
              <input
                type="number"
                step={1}
                value={input.loadedTireRadiusMm}
                onChange={(e) => updateField('loadedTireRadiusMm', Number(e.target.value))}
                className="w-full px-2 py-1.5 border border-slate-300 rounded font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-600 font-medium">Static Camber (°)</span>
              <input
                type="number"
                step={0.1}
                value={input.staticCamberDeg}
                onChange={(e) => updateField('staticCamberDeg', Number(e.target.value))}
                className="w-full px-2 py-1.5 border border-slate-300 rounded font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-600 font-medium">Caster Angle (°)</span>
              <input
                type="number"
                step={0.5}
                value={input.casterDeg}
                onChange={(e) => updateField('casterDeg', Number(e.target.value))}
                className="w-full px-2 py-1.5 border border-slate-300 rounded font-mono"
              />
            </label>

            <div className="col-span-2 pt-1 text-[10.5px] font-semibold uppercase tracking-wide text-blue-700 border-t border-slate-100">
              Lower Control Arm (LCA) — Y from Centerline, Z from Ground
            </div>
            <label className="space-y-1">
              <span className="text-slate-600">LCA Inner Y / Z (mm)</span>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  step={2}
                  value={input.lcaInnerYMm}
                  onChange={(e) => updateField('lcaInnerYMm', Number(e.target.value))}
                  className="w-1/2 px-2 py-1 border border-slate-300 rounded font-mono"
                  title="LCA Inner Y (mm)"
                />
                <input
                  type="number"
                  step={2}
                  value={input.lcaInnerZMm}
                  onChange={(e) => updateField('lcaInnerZMm', Number(e.target.value))}
                  className="w-1/2 px-2 py-1 border border-slate-300 rounded font-mono"
                  title="LCA Inner Z (mm)"
                />
              </div>
            </label>
            <label className="space-y-1">
              <span className="text-slate-600">Lower Ball Joint Y / Z (mm)</span>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  step={2}
                  value={input.lbjYMm}
                  onChange={(e) => updateField('lbjYMm', Number(e.target.value))}
                  className="w-1/2 px-2 py-1 border border-slate-300 rounded font-mono"
                  title="LBJ Y (mm)"
                />
                <input
                  type="number"
                  step={2}
                  value={input.lbjZMm}
                  onChange={(e) => updateField('lbjZMm', Number(e.target.value))}
                  className="w-1/2 px-2 py-1 border border-slate-300 rounded font-mono"
                  title="LBJ Z (mm)"
                />
              </div>
            </label>

            {input.architecture === 'double-wishbone' ? (
              <>
                <div className="col-span-2 pt-1 text-[10.5px] font-semibold uppercase tracking-wide text-emerald-700 border-t border-slate-100">
                  Upper Control Arm (UCA) — Y from Centerline, Z from Ground
                </div>
                <label className="space-y-1">
                  <span className="text-slate-600">UCA Inner Y / Z (mm)</span>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      step={2}
                      value={input.ucaInnerYMm}
                      onChange={(e) => updateField('ucaInnerYMm', Number(e.target.value))}
                      className="w-1/2 px-2 py-1 border border-slate-300 rounded font-mono"
                    />
                    <input
                      type="number"
                      step={2}
                      value={input.ucaInnerZMm}
                      onChange={(e) => updateField('ucaInnerZMm', Number(e.target.value))}
                      className="w-1/2 px-2 py-1 border border-slate-300 rounded font-mono"
                    />
                  </div>
                </label>
                <label className="space-y-1">
                  <span className="text-slate-600">Upper Ball Joint Y / Z (mm)</span>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      step={2}
                      value={input.ubjYMm}
                      onChange={(e) => updateField('ubjYMm', Number(e.target.value))}
                      className="w-1/2 px-2 py-1 border border-slate-300 rounded font-mono"
                    />
                    <input
                      type="number"
                      step={2}
                      value={input.ubjZMm}
                      onChange={(e) => updateField('ubjZMm', Number(e.target.value))}
                      className="w-1/2 px-2 py-1 border border-slate-300 rounded font-mono"
                    />
                  </div>
                </label>
              </>
            ) : (
              <>
                <div className="col-span-2 pt-1 text-[10.5px] font-semibold uppercase tracking-wide text-emerald-700 border-t border-slate-100">
                  MacPherson Strut Top Mount — Y from Centerline, Z from Ground
                </div>
                <label className="space-y-1">
                  <span className="text-slate-600">Strut Top Y (mm)</span>
                  <input
                    type="number"
                    step={2}
                    value={input.strutTopYMm}
                    onChange={(e) => updateField('strutTopYMm', Number(e.target.value))}
                    className="w-full px-2 py-1 border border-slate-300 rounded font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-600">Strut Top Z (mm)</span>
                  <input
                    type="number"
                    step={2}
                    value={input.strutTopZMm}
                    onChange={(e) => updateField('strutTopZMm', Number(e.target.value))}
                    className="w-full px-2 py-1 border border-slate-300 rounded font-mono"
                  />
                </label>
              </>
            )}

            <div className="col-span-2 pt-1 text-[10.5px] font-semibold uppercase tracking-wide text-slate-700 border-t border-slate-100">
              Side-View Anti-Dive &amp; Brake Pitch Geometry
            </div>
            <label className="space-y-1">
              <span className="text-slate-600">LCA Side-View Pitch (°)</span>
              <input
                type="number"
                step={0.5}
                value={input.lcaSideViewPitchDeg}
                onChange={(e) => updateField('lcaSideViewPitchDeg', Number(e.target.value))}
                className="w-full px-2 py-1 border border-slate-300 rounded font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-600">
                {input.architecture === 'double-wishbone' ? 'UCA Anti-Dive Angle (°)' : 'Front Brake Bias (%)'}
              </span>
              {input.architecture === 'double-wishbone' ? (
                <input
                  type="number"
                  step={0.5}
                  value={input.ucaSideViewPitchDeg}
                  onChange={(e) => updateField('ucaSideViewPitchDeg', Number(e.target.value))}
                  className="w-full px-2 py-1 border border-slate-300 rounded font-mono"
                />
              ) : (
                <input
                  type="number"
                  step={1}
                  value={input.frontBrakeBiasPct}
                  onChange={(e) => updateField('frontBrakeBiasPct', Number(e.target.value))}
                  className="w-full px-2 py-1 border border-slate-300 rounded font-mono"
                />
              )}
            </label>
          </div>
        </div>

        {/* Right Visualizations & KPIs */}
        <div className="xl:col-span-7 space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10px] font-semibold uppercase text-slate-500">
                Camber Gain (+50 mm Bump)
              </div>
              <div
                className={`text-lg font-bold font-mono mt-0.5 ${
                  result.camberGainAt50mmBumpDeg <= 0 ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                {result.camberGainAt50mmBumpDeg >= 0 ? '+' : ''}
                {result.camberGainAt50mmBumpDeg.toFixed(2)}°
              </div>
              <div className="text-[11px] text-slate-500">
                Rate: {result.camberGainRateDegPer100mm.toFixed(2)}° / 100 mm
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10px] font-semibold uppercase text-slate-500">
                Static Roll Centre Z
              </div>
              <div
                className={`text-lg font-bold font-mono mt-0.5 ${
                  result.staticRollCentreZMm >= 0 ? 'text-slate-900' : 'text-red-600'
                }`}
              >
                {result.staticRollCentreZMm.toFixed(1)} mm
              </div>
              <div className="text-[11px] text-slate-500">
                2° Roll Shift: ΔY {result.roll2DegRcLateralYMm.toFixed(0)} mm · Z {result.roll2DegRcZMm.toFixed(0)} mm
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10px] font-semibold uppercase text-slate-500">
                Scrub Radius &amp; KPI
              </div>
              <div className="text-lg font-bold font-mono mt-0.5 text-slate-900">
                {result.staticScrubRadiusMm.toFixed(1)} mm
              </div>
              <div className="text-[11px] text-slate-500">
                KPI {result.staticKpiDeg.toFixed(1)}° · LCA {result.lcaLengthMm.toFixed(0)} mm
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10px] font-semibold uppercase text-slate-500">
                Side-View Anti-Dive
              </div>
              <div className="text-lg font-bold font-mono mt-0.5 text-blue-700">
                {result.frontAntiDivePct.toFixed(1)}%
              </div>
              <div className="text-[11px] text-slate-500">
                Dive @ {input.brakeDecelG}g: {result.brakeNoseDiveMm.toFixed(1)} mm ({result.brakePitchDeg.toFixed(2)}°)
              </div>
            </div>
          </div>

          {/* Interactive Front View Diagram + Travel Scrub Slider */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800">
                Live Front-View Linkage &amp; Roll Centre Geometry
              </span>
              <span className="text-xs font-mono text-blue-700 font-semibold">
                Travel: {inspectTravelMm >= 0 ? `+${inspectTravelMm}` : inspectTravelMm} mm · Camber {livePoint.camberDeg.toFixed(2)}° · ΔTrack/2 {livePoint.halfTrackChangeMm >= 0 ? '+' : ''}{livePoint.halfTrackChangeMm.toFixed(1)} mm
              </span>
            </div>

            {renderFrontViewSvg()}

            <div className="flex items-center gap-3 pt-1">
              <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap">
                Droop -{input.droopTravelMm} mm
              </span>
              <input
                type="range"
                min={-input.droopTravelMm}
                max={input.bumpTravelMm}
                step={5}
                value={inspectTravelMm}
                onChange={(e) => setInspectTravelMm(Number(e.target.value))}
                className="flex-1 accent-blue-600 cursor-pointer"
              />
              <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap">
                Bump +{input.bumpTravelMm} mm
              </span>
              <button
                type="button"
                onClick={() => setInspectTravelMm(0)}
                className="px-2 py-0.5 text-[11px] font-medium border border-slate-200 rounded hover:bg-slate-50 cursor-pointer"
              >
                Zero
              </button>
            </div>
          </div>

          {/* Multi-Curve Chart */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800">
                Camber &amp; Roll Centre Migration Curves Across Travel
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                Peak Joint Angle: {result.peakJointAngleDeg.toFixed(1)}° / {input.maxJointAngleDeg}°
              </span>
            </div>
            {renderCurvesSvg()}
          </div>

          {/* Warnings */}
          {result.warnings.length > 0 ? (
            <div className="space-y-1.5">
              {result.warnings.map((w, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2 text-xs bg-amber-50 border border-amber-200 text-amber-900 rounded px-3 py-2"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs bg-emerald-50 border border-emerald-200 text-emerald-900 rounded px-3 py-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Kinematics geometry passes Roll Centre height, negative bump camber gain, ball-joint articulation, and wheel-barrel packaging checks.
              </span>
            </div>
          )}
        </div>
      </div>

          {/* Interactive 3D Suspension & Steering WebGL Viewport */}
          <Suspension3DViewport unit={unit} input={input} />

          {/* SI Parameter & Assumption Table */}
          <EngineeringAssumptionTable
        title="Front Suspension Kinematics — SI Parameter & Assumption Table (ISO 8855 / SAE J670 / DIN ISO 12240-4)"
        rows={assumptionRows}
        verified={assumptionsVerified}
        onToggleVerified={setAssumptionsVerified}
      />
    </div>
  );
};
