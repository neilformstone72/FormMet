import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  BookmarkPlus,
  Download,
  FileCode2,
  FilePlus2,
  Layers,
  Maximize2,
  Plus,
  Printer,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_SHEET_TOOLING_PROFILES,
  formatSheetToolingName,
  MATERIAL_DATABASE,
} from '../data/materials';
import { ALL_GUIDE_SHEET_SAMPLES, BUILD_GUIDE_PACKS } from '../data/buildGuideSamples';
import {
  BendProcess,
  DimensionReference,
  EngineeringAssumptionRow,
  PressBrakePunchPresetId,
  PressBrakeToolingConfig,
  SheetBendInput,
  SheetBendResult,
  SheetFlangeSegment,
  SheetToolingProfile,
  UnitSystem,
} from '../types/engineering';
import { EngineeringAssumptionTable } from './EngineeringAssumptionTable';
import {
  calibrateKFactorFromCoupon,
  calibrateSpringbackScale,
} from '../utils/sheetBendMath';
import {
  analyzePressBrakeSequence,
  getPressBrakeToolingPreset,
} from '../utils/pressBrakeSequence';
import {
  convertMassFromKg,
  convertModulusFromGPa,
  convertStressFromMPa,
  formatStress,
  massUnitLabel,
  modulusUnitLabel,
  MPA_TO_KSI,
  stressUnitLabel,
} from '../utils/units';

import {
  pushFlatPartToSheetNest,
  pushQuoteItemsToEstimator,
} from '../utils/workshopBridge';
import { safeStorageGetJson, safeStorageSetJson } from '../utils/safeStorage';
import {
  loadShopMachineLibrary,
  SHOP_MACHINE_LIBRARY_EVENT,
  ShopPressBrakeProfile,
  upsertShopPressBrakeProfile,
} from '../utils/shopMachineLibrary';
import { buildSheetBendEquations } from '../utils/equationsCatalog';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';
import { BrakeFingerSolverPanel } from './BrakeFingerSolverPanel';

const SHEET_TOOLING_STORAGE_KEY = 'formmet.sheetTooling.v1';

function loadSavedSheetToolingProfiles(): SheetToolingProfile[] {
  const parsed = safeStorageGetJson<SheetToolingProfile[]>(SHEET_TOOLING_STORAGE_KEY);
  return Array.isArray(parsed) && parsed.length > 0
    ? parsed
    : DEFAULT_SHEET_TOOLING_PROFILES;
}

interface SheetBendingWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  input: SheetBendInput;
  onChange: (next: SheetBendInput) => void;
  result: SheetBendResult;
  onReset: () => void;
  onOpenSheetNesting?: () => void;
  onOpenJobQuote?: () => void;
}

type SheetViewMode = 'split' | 'formed' | 'flat';

export const SheetBendingWorkspace: React.FC<SheetBendingWorkspaceProps> = ({
  unit,
  onUnitChange,
  input,
  onChange,
  result,
  onReset,
  onOpenSheetNesting,
  onOpenJobQuote,
}) => {
  const [benchMode, setBenchMode] = useState<'sheet-bend' | 'brake-fingers'>('sheet-bend');
  const [viewMode, setViewMode] = useState<SheetViewMode>('split');
  const [showNeutralAxis, setShowNeutralAxis] = useState(true);
  const [showStretchZones, setShowStretchZones] = useState(true);
  const [toolingProfiles, setToolingProfiles] = useState<SheetToolingProfile[]>(() =>
    loadSavedSheetToolingProfiles()
  );
  const [showSaveDie, setShowSaveDie] = useState(false);
  const [newDieName, setNewDieName] = useState('');
  const [showCalibrator, setShowCalibrator] = useState(false);
  const [calPulledDeg, setCalPulledDeg] = useState(93);
  const [calMeasuredDeg, setCalMeasuredDeg] = useState(90);
  const [calCouponBlank, setCalCouponBlank] = useState<number>(() =>
    unit === 'in' ? 3.85 : 96.8
  );
  const [calFlangeA, setCalFlangeA] = useState<number>(() =>
    unit === 'in' ? 2.0 : 50
  );
  const [calFlangeB, setCalFlangeB] = useState<number>(() =>
    unit === 'in' ? 2.0 : 50
  );
  const [selectedSampleId, setSelectedSampleId] = useState('');
  const [bridgeFlash, setBridgeFlash] = useState<'idle' | 'nest' | 'quote'>('idle');
  const [assumptionsVerified, setAssumptionsVerified] = useState(false);
  const [selectedSequenceId, setSelectedSequenceId] = useState<string>('optimal');
  const [activeSimStepIdx, setActiveSimStepIdx] = useState<number>(0);
  const [showCustomToolingDims, setShowCustomToolingDims] = useState<boolean>(false);
  const [shopBrakes, setShopBrakes] = useState<ShopPressBrakeProfile[]>(
    () => loadShopMachineLibrary().pressBrakes
  );

  useEffect(() => {
    const sync = () => setShopBrakes(loadShopMachineLibrary().pressBrakes);
    window.addEventListener(SHOP_MACHINE_LIBRARY_EVENT, sync);
    return () => window.removeEventListener(SHOP_MACHINE_LIBRARY_EVENT, sync);
  }, []);

  useEffect(() => {
    safeStorageSetJson(
      SHEET_TOOLING_STORAGE_KEY,
      toolingProfiles,
      'sheet tooling profiles'
    );
  }, [toolingProfiles]);

  const sheetEquations = useMemo(
    () => buildSheetBendEquations(input, result, unit),
    [input, result, unit]
  );

  const toMm = (v: number) => (unit === 'in' ? v * 25.4 : v);
  const fromMm = (mm: number) =>
    Number((unit === 'in' ? mm / 25.4 : mm).toFixed(unit === 'in' ? 3 : 2));

  const applySheetToolingProfile = (profileId: string) => {
    if (profileId.startsWith('shop::')) {
      const shopId = profileId.slice(6);
      const brake = shopBrakes.find((b) => b.id === shopId);
      if (!brake) return;
      onChange({
        ...input,
        toolingProfileId: profileId,
        process: brake.process,
        autoVDie: false,
        vDieOpening: fromMm(brake.vDieOpeningMm),
        insideRadius: fromMm(brake.punchRadiusMm),
        kFactorMode: brake.kFactorMode,
        manualKFactor: brake.measuredKFactor,
        springbackScale: brake.springbackScale,
        materialId: brake.materialId ?? input.materialId,
      });
      return;
    }
    const prof = toolingProfiles.find((p) => p.id === profileId);
    if (!prof) {
      onChange({ ...input, toolingProfileId: undefined });
      return;
    }
    onChange({
      ...input,
      toolingProfileId: prof.id,
      process: prof.process,
      autoVDie: false,
      vDieOpening: fromMm(prof.vDieOpeningMm),
      insideRadius: fromMm(prof.insideRadiusMm),
      kFactorMode: prof.kFactorMode,
      manualKFactor: prof.manualKFactor,
      springbackScale: prof.springbackScale,
      materialId: prof.materialId ?? input.materialId,
    });
  };

  const saveCurrentSheetToolingProfile = () => {
    const trimmed = newDieName.trim();
    if (!trimmed) return;
    const id = `sheet-die-${Date.now()}`;
    const vDieMm = toMm(input.autoVDie ? result.usedVDie : input.vDieOpening);
    const punchRMm = toMm(input.insideRadius);
    const nextProf: SheetToolingProfile = {
      id,
      name: trimmed,
      process: input.process,
      vDieOpeningMm: vDieMm,
      insideRadiusMm: punchRMm,
      kFactorMode: input.kFactorMode,
      manualKFactor: Number(result.effectiveKFactor.toFixed(3)),
      springbackScale: input.springbackScale ?? 1.0,
      materialId: input.materialId !== 'custom' ? input.materialId : undefined,
    };
    setToolingProfiles((prev) => [...prev, nextProf]);
    // Also persist into Shared Shop Machine Library
    upsertShopPressBrakeProfile({
      id: `shop-${id}`,
      name: trimmed,
      machineModel: 'Shop Press Brake',
      process: input.process,
      maxTonnageKN: 500,
      maxBendLengthMm: 2000,
      vDieOpeningMm: Number(vDieMm.toFixed(2)),
      punchRadiusMm: Number(punchRMm.toFixed(2)),
      kFactorMode: input.kFactorMode,
      measuredKFactor: Number(result.effectiveKFactor.toFixed(3)),
      springbackScale: input.springbackScale ?? 1.0,
      materialId: input.materialId !== 'custom' ? input.materialId : undefined,
      notes: 'Saved from Sheet Metal Bending Workbench',
    });
    onChange({ ...input, toolingProfileId: id });
    setNewDieName('');
    setShowSaveDie(false);
  };

  const deleteSheetToolingProfile = (id: string) => {
    setToolingProfiles((prev) => prev.filter((p) => p.id !== id));
    if (input.toolingProfileId === id) {
      onChange({ ...input, toolingProfileId: undefined });
    }
  };

  const applySheetCalibration = () => {
    const refBend = result.bends[0];
    const { nextScale } = calibrateSpringbackScale(
      calPulledDeg,
      calMeasuredDeg,
      refBend?.bendAngleDeg ?? 90,
      refBend?.springbackDeg ?? 2.0,
      input.springbackScale ?? 1.0
    );
    onChange({ ...input, springbackScale: nextScale });
    setShowCalibrator(false);
  };

  const couponCalResult = useMemo(
    () =>
      calibrateKFactorFromCoupon(
        calCouponBlank,
        calFlangeA,
        calFlangeB,
        calMeasuredDeg,
        input.insideRadius,
        input.thickness,
        input.dimensionRef
      ),
    [
      calCouponBlank,
      calFlangeA,
      calFlangeB,
      calMeasuredDeg,
      input.insideRadius,
      input.thickness,
      input.dimensionRef,
    ]
  );

  const applyMeasuredKFactor = () => {
    onChange({
      ...input,
      kFactorMode: 'manual',
      manualKFactor: couponCalResult.calibratedKFactor,
    });
  };

  const selectedMat = useMemo(
    () => MATERIAL_DATABASE.find((m) => m.id === input.materialId),
    [input.materialId]
  );

  const applyPreset = (preset: 'l-bracket' | 'u-channel' | 'z-offset' | 'hat-channel') => {
    const scale = unit === 'in' ? 1 / 25.4 : 1;
    const r = (mm: number) => Number((mm * scale).toFixed(unit === 'in' ? 3 : 1));
    let flanges: SheetFlangeSegment[] = [];
    if (preset === 'l-bracket') {
      flanges = [
        { id: 'f1', length: r(60), bendAngle: 90, direction: 'up' },
        { id: 'f2', length: r(40), bendAngle: 90, direction: 'up' },
      ];
    } else if (preset === 'u-channel') {
      flanges = [
        { id: 'f1', length: r(35), bendAngle: 90, direction: 'up' },
        { id: 'f2', length: r(70), bendAngle: 90, direction: 'up' },
        { id: 'f3', length: r(35), bendAngle: 90, direction: 'up' },
      ];
    } else if (preset === 'z-offset') {
      flanges = [
        { id: 'f1', length: r(40), bendAngle: 90, direction: 'up' },
        { id: 'f2', length: r(30), bendAngle: 90, direction: 'down' },
        { id: 'f3', length: r(45), bendAngle: 90, direction: 'up' },
      ];
    } else {
      flanges = [
        { id: 'f1', length: r(25), bendAngle: 90, direction: 'up' },
        { id: 'f2', length: r(30), bendAngle: 90, direction: 'down' },
        { id: 'f3', length: r(50), bendAngle: 90, direction: 'down' },
        { id: 'f4', length: r(30), bendAngle: 90, direction: 'up' },
        { id: 'f5', length: r(25), bendAngle: 90, direction: 'up' },
      ];
    }
    setSelectedSampleId('');
    onChange({ ...input, flanges });
  };

  const applyEscortSample = (sampleId: string) => {
    const sample = ALL_GUIDE_SHEET_SAMPLES.find((s) => s.id === sampleId);
    if (!sample) return;
    setSelectedSampleId(sample.id);
    onChange(sample.build(unit));
  };

  const updateFlange = (idx: number, patch: Partial<SheetFlangeSegment>) => {
    const next = input.flanges.map((f, i) => (i === idx ? { ...f, ...patch } : f));
    onChange({ ...input, flanges: next });
  };

  const addFlange = () => {
    const scale = unit === 'in' ? 1 / 25.4 : 1;
    const next: SheetFlangeSegment = {
      id: `f-${Date.now()}`,
      length: Number((40 * scale).toFixed(unit === 'in' ? 2 : 1)),
      bendAngle: 90,
      direction: 'up',
    };
    onChange({ ...input, flanges: [...input.flanges, next] });
  };

  const removeFlange = (idx: number) => {
    if (input.flanges.length <= 2) return;
    onChange({ ...input, flanges: input.flanges.filter((_, i) => i !== idx) });
  };

  // Compute SVG viewport bounds for Formed Cross-Section
  const formedSvgData = useMemo(() => {
    const pts = [...result.formedInnerProfile, ...result.formedOuterProfile];
    if (pts.length === 0) {
      return {
        viewBox: '0 0 200 120',
        closedPoly: '',
        neutralPath: '',
        strokeW: 1,
        bounds: null,
      };
    }
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const p of pts) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const minSpan = unit === 'in' ? 0.5 : 10;
    const spanX = Math.max(minSpan, maxX - minX);
    const spanY = Math.max(minSpan, maxY - minY);
    const pad = Math.max(spanX, spanY) * 0.22;

    const toSvg = (p: { x: number; y: number }) => `${p.x.toFixed(3)},${(-p.y).toFixed(3)}`;

    const outerPts = result.formedOuterProfile;
    const innerPts = [...result.formedInnerProfile].reverse();
    const closedPoly = [...outerPts, ...innerPts].map(toSvg).join(' ');

    const neutralPath = result.formedNeutralProfile
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(3)} ${(-p.y).toFixed(3)}`)
      .join(' ');

    const vx = minX - pad;
    const vy = -maxY - pad;
    const vw = spanX + pad * 2;
    const vh = spanY + pad * 2;

    return {
      viewBox: `${vx.toFixed(2)} ${vy.toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}`,
      closedPoly,
      neutralPath,
      strokeW: Math.max(vw, vh) * 0.004,
      bounds: { minX, maxX, minY, maxY, vw, vh },
    };
  }, [result]);

  const dec = unit === 'in' ? 3 : 2;

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Workspace Sub-Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Sheet Metal Bending &amp; K-Factor Workbench
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Bend allowance, stretch deduction, neutral axis shift, springback compensation, and press brake tonnage
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Quick Profile Presets */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
            {(
              [
                { id: 'l-bracket', label: 'L-Bracket' },
                { id: 'u-channel', label: 'U-Channel' },
                { id: 'z-offset', label: 'Z-Offset' },
                { id: 'hat-channel', label: 'Hat Channel' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-white rounded transition-colors cursor-pointer whitespace-nowrap"
              >
                {p.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Build Guide sheet & bracket samples"
            value={selectedSampleId}
            onChange={(e) => applyEscortSample(e.target.value)}
            className="px-2.5 py-1.5 text-xs font-semibold bg-blue-50 border border-blue-300 rounded-md text-blue-900 hover:border-blue-500 cursor-pointer"
          >
            <option value="">
              Build Guide Samples ({ALL_GUIDE_SHEET_SAMPLES.length})...
            </option>
            {BUILD_GUIDE_PACKS.map((pack) => (
              <optgroup key={pack.id} label={pack.shortName}>
                {pack.sheetSamples.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label} ({s.sectionRef})
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          {/* Unit Toggle */}
          <div
            role="group"
            aria-label="Unit system"
            className="flex items-center bg-slate-100 p-1 rounded-md border border-slate-200"
          >
            {(
              [
                { id: 'mm', label: 'Metric (mm)' },
                { id: 'in', label: 'Imperial (in)' },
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

          <button
            type="button"
            onClick={() => {
              setSelectedSampleId('');
              onReset();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-md cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {selectedSampleId && (() => {
        const activeSample = ALL_GUIDE_SHEET_SAMPLES.find((s) => s.id === selectedSampleId);
        if (!activeSample) return null;
        return (
          <div className="px-3.5 py-2 rounded-md border border-blue-200 bg-blue-50/70 text-xs text-blue-900 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-semibold">
                {activeSample.guideLabel} · {activeSample.sectionRef}:
              </span>{' '}
              <span>{activeSample.description}</span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedSampleId('')}
              className="text-[11px] font-medium text-blue-700 hover:text-blue-900 cursor-pointer"
            >
              Dismiss note
            </button>
          </div>
        );
      })()}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Sheet bending mode"
          className="inline-flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 gap-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={benchMode === 'sheet-bend'}
            onClick={() => setBenchMode('sheet-bend')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              benchMode === 'sheet-bend'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sheet Bending &amp; K-Factor Workbench
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={benchMode === 'brake-fingers'}
            onClick={() => setBenchMode('brake-fingers')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              benchMode === 'brake-fingers'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Box &amp; Pan Brake Finger Solver
          </button>
        </div>
      </div>

      {benchMode === 'brake-fingers' ? (
        <BrakeFingerSolverPanel unit={unit} />
      ) : (
      /* Main Split Console: Left Parameter Panel + Right Canvas & Telemetry */
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Control Column */}
        <aside className="lg:col-span-4 xl:col-span-3 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200 no-print">
          {/* Material & Process */}
          <div className="p-4 space-y-3">
            <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
              Material &amp; Tooling
            </h2>

            <div>
              <label
                htmlFor="sheet-material"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Alloy / Grade
              </label>
              <select
                id="sheet-material"
                value={input.materialId}
                onChange={(e) => onChange({ ...input, materialId: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-600"
              >
                {MATERIAL_DATABASE.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({formatStress(m.utsMPa, unit)})
                  </option>
                ))}
                <option value="custom">Custom Material Properties</option>
              </select>
            </div>

            {input.materialId === 'custom' ? (
              <div className="grid grid-cols-3 gap-2 pt-1">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    UTS ({stressUnitLabel(unit)})
                  </label>
                  <input
                    type="number"
                    min={unit === 'in' ? 5 : 50}
                    max={unit === 'in' ? 300 : 2000}
                    step={unit === 'in' ? 0.5 : 5}
                    value={Number(
                      convertStressFromMPa(input.customUtsMPa, unit).toFixed(
                        unit === 'in' ? 1 : 0
                      )
                    )}
                    onChange={(e) => {
                      const raw = Number(e.target.value);
                      const mpa =
                        unit === 'in' ? raw / MPA_TO_KSI : raw;
                      onChange({
                        ...input,
                        customUtsMPa: mpa > 0 ? mpa : 400,
                      });
                    }}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    Yield ({stressUnitLabel(unit)})
                  </label>
                  <input
                    type="number"
                    min={unit === 'in' ? 5 : 30}
                    max={unit === 'in' ? 280 : 1800}
                    step={unit === 'in' ? 0.5 : 5}
                    value={Number(
                      convertStressFromMPa(input.customYieldMPa, unit).toFixed(
                        unit === 'in' ? 1 : 0
                      )
                    )}
                    onChange={(e) => {
                      const raw = Number(e.target.value);
                      const mpa =
                        unit === 'in' ? raw / MPA_TO_KSI : raw;
                      onChange({
                        ...input,
                        customYieldMPa: mpa > 0 ? mpa : 250,
                      });
                    }}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    E ({modulusUnitLabel(unit)})
                  </label>
                  <input
                    type="number"
                    min={unit === 'in' ? 1 : 10}
                    max={unit === 'in' ? 80 : 500}
                    step={unit === 'in' ? 0.5 : 5}
                    value={Number(
                      convertModulusFromGPa(input.customModulusGPa, unit).toFixed(
                        unit === 'in' ? 1 : 0
                      )
                    )}
                    onChange={(e) => {
                      const raw = Number(e.target.value);
                      const gpa =
                        unit === 'in' ? raw / MPA_TO_KSI : raw;
                      onChange({
                        ...input,
                        customModulusGPa: gpa > 0 ? gpa : 200,
                      });
                    }}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded bg-white"
                  />
                </div>
              </div>
            ) : (
              selectedMat && (
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 pt-0.5">
                  <span>UTS {formatStress(selectedMat.utsMPa, unit)}</span>
                  <span>·</span>
                  <span>Yield {formatStress(selectedMat.yieldMPa, unit)}</span>
                  <span>·</span>
                  <span>Min R {selectedMat.minBendRadiusMultiplier}T</span>
                </div>
              )
            )}

            <div>
              <span className="block text-xs font-medium text-slate-600 mb-1">
                Press Brake / Bending Process
              </span>
              <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-md">
                {(
                  [
                    { id: 'air', label: 'Air Bend' },
                    { id: 'bottom', label: 'Bottoming' },
                    { id: 'coin', label: 'Coining' },
                    { id: 'folder', label: 'Metal Folder' },
                  ] as Array<{ id: BendProcess; label: string }>
                ).map((proc) => (
                  <button
                    key={proc.id}
                    type="button"
                    onClick={() => onChange({ ...input, process: proc.id })}
                    className={`py-1.5 px-2 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                      input.process === proc.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {proc.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Saved Press-Brake / Folder Springback Profiles */}
            <div className="pt-1 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600">
                  Saved Brake / Springback Profile
                </span>
                <button
                  type="button"
                  onClick={() => setShowSaveDie((s) => !s)}
                  className="flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  <BookmarkPlus className="w-3 h-3" />
                  Save Die
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Saved sheet tooling profile"
                  value={input.toolingProfileId ?? ''}
                  onChange={(e) => applySheetToolingProfile(e.target.value)}
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-900"
                >
                  <option value="">Custom / Manual Brake Setup</option>
                  {shopBrakes.length > 0 && (
                    <optgroup label="Shared Shop Press Brakes">
                      {shopBrakes.map((b) => (
                        <option key={b.id} value={`shop::${b.id}`}>
                          {b.name} (V{b.vDieOpeningMm} · R{b.punchRadiusMm} · K={b.measuredKFactor})
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="Built-In &amp; Local Die Profiles">
                    {toolingProfiles.map((prof) => (
                      <option key={prof.id} value={prof.id}>
                        {formatSheetToolingName(prof, unit)}
                      </option>
                    ))}
                  </optgroup>
                </select>
                {input.toolingProfileId &&
                  !DEFAULT_SHEET_TOOLING_PROFILES.some(
                    (d) => d.id === input.toolingProfileId
                  ) && (
                    <button
                      type="button"
                      title="Delete saved sheet profile"
                      onClick={() => deleteSheetToolingProfile(input.toolingProfileId!)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 border border-slate-200 rounded-md cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
              </div>

              {showSaveDie && (
                <div className="p-2.5 bg-blue-50/60 border border-blue-200 rounded-md space-y-2">
                  <label className="block text-[11px] font-medium text-slate-700">
                    Save Punch Radius, V-Die &amp; Springback Multiplier
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      placeholder="e.g. V16 + R2.5 14ga Steel"
                      value={newDieName}
                      onChange={(e) => setNewDieName(e.target.value)}
                      className="flex-1 min-w-0 px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                    />
                    <button
                      type="button"
                      onClick={saveCurrentSheetToolingProfile}
                      className="px-2.5 py-1 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Sheet Dimensions & K-Factor */}
          <div className="p-4 space-y-3">
            <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
              Geometry &amp; K-Factor
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Thickness T ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.005 : 0.1}
                  min={unit === 'in' ? 0.01 : 0.2}
                  value={input.thickness}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      thickness: Math.max(0.01, Number(e.target.value) || 0.1),
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Inside Radius R<sub>i</sub> ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.005 : 0.1}
                  min={unit === 'in' ? 0.005 : 0.1}
                  value={input.insideRadius}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      insideRadius: Math.max(0.005, Number(e.target.value) || 0.1),
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Bend Width ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.25 : 5}
                  min={1}
                  value={input.bendWidth}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      bendWidth: Math.max(1, Number(e.target.value) || 10),
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Flange Reference
                </label>
                <select
                  value={input.dimensionRef}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      dimensionRef: e.target.value as DimensionReference,
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-600"
                >
                  <option value="outside">Outside (OML)</option>
                  <option value="inside">Inside (IML)</option>
                </select>
              </div>
            </div>

            {/* K-Factor Mode */}
            <div className="pt-1 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600">
                  K-Factor (Neutral Axis)
                </span>
                <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded">
                  <button
                    type="button"
                    onClick={() => onChange({ ...input, kFactorMode: 'auto' })}
                    className={`px-2 py-0.5 text-[11px] font-medium rounded cursor-pointer ${
                      input.kFactorMode === 'auto'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    DIN Auto
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...input,
                        kFactorMode: 'manual',
                        manualKFactor: result.effectiveKFactor,
                      })
                    }
                    className={`px-2 py-0.5 text-[11px] font-medium rounded cursor-pointer ${
                      input.kFactorMode === 'manual'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    Manual
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0.2}
                  max={0.5}
                  step={0.005}
                  disabled={input.kFactorMode === 'auto'}
                  value={
                    input.kFactorMode === 'auto'
                      ? result.effectiveKFactor
                      : input.manualKFactor
                  }
                  onChange={(e) =>
                    onChange({
                      ...input,
                      kFactorMode: 'manual',
                      manualKFactor: Number(e.target.value),
                    })
                  }
                  className="flex-1 accent-blue-600 disabled:opacity-60"
                />
                <input
                  type="number"
                  min={0.15}
                  max={0.5}
                  step={0.01}
                  disabled={input.kFactorMode === 'auto'}
                  value={
                    input.kFactorMode === 'auto'
                      ? result.effectiveKFactor
                      : input.manualKFactor
                  }
                  onChange={(e) =>
                    onChange({
                      ...input,
                      kFactorMode: 'manual',
                      manualKFactor: Number(e.target.value) || 0.42,
                    })
                  }
                  className="w-16 px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded text-right disabled:bg-slate-50"
                />
              </div>
              <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                R<sub>i</sub>/T = {(input.insideRadius / Math.max(0.01, input.thickness)).toFixed(2)} · Y-Factor = {(result.effectiveKFactor * (Math.PI / 2)).toFixed(3)}
              </p>
            </div>

            {/* V-Die Opening / Metal Folder Mode */}
            <div className="pt-1 space-y-1.5">
              {input.process === 'folder' ? (
                <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-md space-y-1">
                  <div className="text-xs font-medium text-slate-700">
                    Box &amp; Pan / Leaf Folder Clamping
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    Leaf swings around upper nose bar (R<sub>i</sub>={input.insideRadius.toFixed(dec)} {unit}); no bottom V-die required.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-600">
                      V-Die Opening ({unit})
                    </span>
                    <button
                      type="button"
                      onClick={() => onChange({ ...input, autoVDie: !input.autoVDie })}
                      className="text-[11px] font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
                    >
                      {input.autoVDie ? 'Auto (8T–12T) · Switch to Manual' : 'Manual · Switch to Auto'}
                    </button>
                  </div>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.05 : 1}
                    disabled={input.autoVDie}
                    value={input.autoVDie ? result.recommendedVDie : input.vDieOpening}
                    onChange={(e) =>
                      onChange({ ...input, vDieOpening: Number(e.target.value) || 12 })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md disabled:bg-slate-50"
                  />
                </>
              )}
            </div>

            {/* Springback Multiplier & Test-Bend Calibration */}
            <div className="pt-2 border-t border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600">
                  Springback Compensation
                </span>
                <button
                  type="button"
                  onClick={() => setShowCalibrator((c) => !c)}
                  className="flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  Test Bend Calibrate
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={0.25}
                  max={2.5}
                  step={0.05}
                  value={input.springbackScale ?? 1.0}
                  onChange={(e) =>
                    onChange({ ...input, springbackScale: Number(e.target.value) })
                  }
                  className="flex-1 accent-blue-600"
                />
                <span className="w-12 text-right text-xs font-mono tabular-nums font-semibold text-slate-800">
                  {(input.springbackScale ?? 1.0).toFixed(2)}×
                </span>
              </div>

              {showCalibrator && (
                <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-md space-y-2.5">
                  <div className="text-[11px] font-semibold text-slate-700">
                    Press-Brake Test Bend Calibration
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-500">
                        Ram Overbend (°)
                      </label>
                      <input
                        type="number"
                        step={0.5}
                        min={5}
                        max={180}
                        value={calPulledDeg}
                        onChange={(e) => setCalPulledDeg(Number(e.target.value) || 93)}
                        className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500">
                        Relaxed Bend (°)
                      </label>
                      <input
                        type="number"
                        step={0.5}
                        min={5}
                        max={175}
                        value={calMeasuredDeg}
                        onChange={(e) => setCalMeasuredDeg(Number(e.target.value) || 90)}
                        className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono text-slate-600">
                      Δ = {Math.max(0, calPulledDeg - calMeasuredDeg).toFixed(1)}°
                    </span>
                    <button
                      type="button"
                      onClick={applySheetCalibration}
                      className="px-2.5 py-1 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer"
                    >
                      Apply Scale
                    </button>
                  </div>

                  <div className="pt-2 border-t border-slate-200 space-y-2">
                    <div className="text-[11px] font-semibold text-slate-700">
                      Empirical Coupon K-Factor Back-Solve ({unit})
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <div>
                        <label className="block text-[10px] text-slate-500">
                          Flat Blank
                        </label>
                        <input
                          type="number"
                          step={unit === 'in' ? 0.01 : 0.2}
                          min={0.5}
                          value={calCouponBlank}
                          onChange={(e) =>
                            setCalCouponBlank(Math.max(0.1, Number(e.target.value) || 0))
                          }
                          className="w-full px-1.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-500">
                          Leg A ({input.dimensionRef === 'outside' ? 'OML' : 'IML'})
                        </label>
                        <input
                          type="number"
                          step={unit === 'in' ? 0.01 : 0.2}
                          min={0.1}
                          value={calFlangeA}
                          onChange={(e) =>
                            setCalFlangeA(Math.max(0.1, Number(e.target.value) || 0))
                          }
                          className="w-full px-1.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-500">
                          Leg B ({input.dimensionRef === 'outside' ? 'OML' : 'IML'})
                        </label>
                        <input
                          type="number"
                          step={unit === 'in' ? 0.01 : 0.2}
                          min={0.1}
                          value={calFlangeB}
                          onChange={(e) =>
                            setCalFlangeB(Math.max(0.1, Number(e.target.value) || 0))
                          }
                          className="w-full px-1.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono text-slate-700">
                        K = <strong>{couponCalResult.calibratedKFactor.toFixed(3)}</strong> (BA{' '}
                        {couponCalResult.actualBendAllowance.toFixed(dec)})
                      </span>
                      <button
                        type="button"
                        onClick={applyMeasuredKFactor}
                        className="px-2.5 py-1 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded cursor-pointer whitespace-nowrap"
                      >
                        Apply K-Factor
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Multi-Bend Flange Chain */}
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                Flange &amp; Bend Sequence ({input.flanges.length - 1} bends)
              </h2>
              <button
                type="button"
                onClick={addFlange}
                className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Flange
              </button>
            </div>

            <div className="space-y-2.5">
              {input.flanges.map((flange, idx) => {
                const isLast = idx === input.flanges.length - 1;
                return (
                  <div
                    key={flange.id}
                    className="p-2.5 bg-slate-50 border border-slate-200 rounded-md space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold font-mono text-slate-700">
                        Flange F{idx + 1}
                      </span>
                      {input.flanges.length > 2 && (
                        <button
                          type="button"
                          onClick={() => removeFlange(idx)}
                          aria-label={`Remove flange ${idx + 1}`}
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-0.5">
                          Length ({unit})
                        </label>
                        <input
                          type="number"
                          step={unit === 'in' ? 0.05 : 1}
                          min={0.1}
                          value={flange.length}
                          onChange={(e) =>
                            updateFlange(idx, {
                              length: Math.max(0.1, Number(e.target.value) || 0.1),
                            })
                          }
                          className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded"
                        />
                      </div>

                      {!isLast && (
                        <div>
                          <label className="block text-[11px] text-slate-500 mb-0.5">
                            Bend B{idx + 1} Angle (°)
                          </label>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min={1}
                              max={175}
                              step={1}
                              value={flange.bendAngle}
                              onChange={(e) =>
                                updateFlange(idx, {
                                  bendAngle: Math.min(175, Math.max(1, Number(e.target.value) || 90)),
                                })
                              }
                              className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded"
                            />
                            <button
                              type="button"
                              title={`Toggle bend direction (${flange.direction})`}
                              onClick={() =>
                                updateFlange(idx, {
                                  direction: flange.direction === 'up' ? 'down' : 'up',
                                })
                              }
                              className={`p-1.5 border rounded cursor-pointer shrink-0 ${
                                flange.direction === 'up'
                                  ? 'bg-blue-50 border-blue-200 text-blue-700'
                                  : 'bg-amber-50 border-amber-200 text-amber-700'
                              }`}
                            >
                              {flange.direction === 'up' ? (
                                <ArrowUp className="w-3.5 h-3.5" />
                              ) : (
                                <ArrowDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Main Viewport & Telemetry Column */}
        <section className="lg:col-span-8 xl:col-span-9 space-y-5">
          {/* Primary Metric Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Developed Flat Length
              </div>
              <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900">
                {result.totalFlatLength.toFixed(dec)}
                <span className="text-xs font-normal text-slate-400 ml-1">{unit}</span>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Total Bend Allowance
              </div>
              <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-blue-600">
                {result.bends.reduce((acc, b) => acc + b.bendAllowance, 0).toFixed(dec)}
                <span className="text-xs font-normal text-slate-400 ml-1">{unit}</span>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Total Bend Deduction
              </div>
              <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900">
                {result.bends.reduce((acc, b) => acc + b.bendDeduction, 0).toFixed(dec)}
                <span className="text-xs font-normal text-slate-400 ml-1">{unit}</span>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Neutral Axis (K)
              </div>
              <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-amber-600">
                {result.effectiveKFactor.toFixed(3)}
                <span className="text-xs font-normal text-slate-400 ml-1">
                  ({(result.effectiveKFactor * input.thickness).toFixed(dec)} {unit})
                </span>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                {input.process === 'folder' ? 'Folding Load' : 'Brake Tonnage'}
              </div>
              <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900">
                {unit === 'in'
                  ? result.totalTonnageUS.toFixed(2)
                  : result.totalTonnageKN.toFixed(1)}
                <span className="text-xs font-normal text-slate-400 ml-1">
                  {unit === 'in' ? 'tons' : 'kN'}
                </span>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                {input.process === 'folder' ? 'Part Mass / Nose' : 'Part Mass / V-Die'}
              </div>
              <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900">
                {convertMassFromKg(result.partMassKg, unit).toFixed(3)}
                <span className="text-xs font-normal text-slate-400 ml-1">
                  {massUnitLabel(unit)}
                </span>
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-500">
                {input.process === 'folder'
                  ? `Nose R=${input.insideRadius.toFixed(dec)} ${unit}`
                  : `V=${result.usedVDie.toFixed(dec)} ${unit}`}
              </div>
            </div>
          </div>

          {/* Warnings */}
          {result.warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 space-y-1">
              {result.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* CAD Drafting Viewport */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            {/* Viewport HUD Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-slate-50 border-b border-slate-200">
              <div className="flex items-center gap-1 bg-white p-0.5 rounded border border-slate-200">
                {(
                  [
                    { id: 'split', label: 'Split View' },
                    { id: 'formed', label: 'Formed Section' },
                    { id: 'flat', label: 'Flat Pattern' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setViewMode(m.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                      viewMode === m.id
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs">
                <label className="flex items-center gap-1.5 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showNeutralAxis}
                    onChange={(e) => setShowNeutralAxis(e.target.checked)}
                    className="accent-amber-600"
                  />
                  Neutral Axis
                </label>
                <label className="flex items-center gap-1.5 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showStretchZones}
                    onChange={(e) => setShowStretchZones(e.target.checked)}
                    className="accent-blue-600"
                  />
                  Stretch Zones (BA)
                </label>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void import('../utils/exporters').then(({ exportSheetFlatSVG }) =>
                        exportSheetFlatSVG(input, result, unit)
                      )
                    }
                    className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3 h-3 text-blue-600" />
                    SVG
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void import('../utils/exporters').then(({ exportSheetFlatTemplatePDF }) =>
                        exportSheetFlatTemplatePDF(input, result, unit, '1to1')
                      )
                    }
                    className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                    title="Export exact 1:1 actual-size printable PDF flat blank template"
                  >
                    <Printer className="w-3 h-3 text-slate-700" />
                    1:1 PDF
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void import('../utils/exporters').then(({ exportSheetFlatTemplatePDF }) =>
                        exportSheetFlatTemplatePDF(input, result, unit, 'fit-page')
                      )
                    }
                    className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                    title="Export scaled Fit-to-Page single-sheet PDF drawing"
                  >
                    <Maximize2 className="w-3 h-3 text-amber-600" />
                    Fit PDF
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void import('../utils/exporters').then(({ exportSheetCAD }) =>
                        exportSheetCAD(input, result, unit, '2d', 'dxf')
                      )
                    }
                    className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                  >
                    <FileCode2 className="w-3 h-3 text-blue-600" />
                    2D DXF
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void import('../utils/exporters').then(({ exportSheetCAD }) =>
                        exportSheetCAD(input, result, unit, '2d', 'dwg')
                      )
                    }
                    className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                  >
                    <FileCode2 className="w-3 h-3 text-indigo-600" />
                    2D DWG
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void import('../utils/exporters').then(({ exportSheetCAD }) =>
                        exportSheetCAD(input, result, unit, '2d', 'ai')
                      )
                    }
                    className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                    title="Export 1:1 layered Adobe Illustrator (.ai) vector pattern"
                  >
                    <FileCode2 className="w-3 h-3 text-orange-600" />
                    2D .AI
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void import('../utils/exporters').then(({ exportSheetCAD }) =>
                        exportSheetCAD(input, result, unit, '3d', 'dxf')
                      )
                    }
                    className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                  >
                    <FileCode2 className="w-3 h-3 text-emerald-600" />
                    3D DXF
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void import('../utils/exporters').then(({ exportSheetCAD }) =>
                        exportSheetCAD(input, result, unit, '3d', 'dwg')
                      )
                    }
                    className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                  >
                    <FileCode2 className="w-3 h-3 text-emerald-700" />
                    3D DWG
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void import('../utils/stepIgesExporter').then(({ exportSheetStepIges }) =>
                        exportSheetStepIges(input, result, unit, 'step')
                      )
                    }
                    className="flex items-center gap-1 px-2 py-1 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded hover:bg-teal-100 cursor-pointer whitespace-nowrap shrink-0"
                    title="Export ISO 10303-21 STEP AP214 3D analytical formed sheet solid (.step)"
                  >
                    <FileCode2 className="w-3 h-3 text-teal-700" />
                    3D STEP
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void import('../utils/stepIgesExporter').then(({ exportSheetStepIges }) =>
                        exportSheetStepIges(input, result, unit, 'iges')
                      )
                    }
                    className="flex items-center gap-1 px-2 py-1 text-xs font-semibold text-cyan-800 bg-cyan-50 border border-cyan-200 rounded hover:bg-cyan-100 cursor-pointer whitespace-nowrap shrink-0"
                    title="Export IGES 5.3 3D exact NURBS formed sheet solid (.igs)"
                  >
                    <FileCode2 className="w-3 h-3 text-cyan-700" />
                    3D IGES
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const mmScale = unit === 'in' ? 25.4 : 1;
                      const wMm = result.totalFlatLength * mmScale;
                      const hMm = input.bendWidth * mmScale;
                      const bendLines = result.flatSegments
                        .filter((s) => s.type === 'bend')
                        .map((s) => {
                          const cx = ((s.xStart + s.xEnd) * 0.5) * mmScale;
                          return {
                            from: { x: cx, y: 0 },
                            to: { x: cx, y: hMm },
                          };
                        });
                      pushFlatPartToSheetNest({
                        sourceTool: 'Sheet Bending',
                        name: `Bent Sheet (${Math.round(wMm)}×${Math.round(hMm)}mm, ${result.bends.length} bends)`,
                        qty: 1,
                        widthMm: wMm,
                        heightMm: hMm,
                        thicknessMm: input.thickness * mmScale,
                        materialLabel: `${(input.thickness * mmScale).toFixed(1)}mm ${selectedMat?.grade || input.materialId}`,
                        outerOutline: [
                          { x: 0, y: 0 },
                          { x: wMm, y: 0 },
                          { x: wMm, y: hMm },
                          { x: 0, y: hMm },
                        ],
                        holes: [],
                        bendLines,
                      });
                      setBridgeFlash('nest');
                      setTimeout(() => setBridgeFlash('idle'), 2200);
                    }}
                    className="flex items-center gap-1 px-2 py-1 text-xs font-semibold text-blue-800 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 cursor-pointer whitespace-nowrap shrink-0"
                    title="Add flat sheet blank and bend lines to the Multi-Part 2D Sheet Nesting queue"
                  >
                    <Layers className="w-3 h-3 text-blue-600" />
                    {bridgeFlash === 'nest' ? 'Added to Nest!' : 'Add to Sheet Nest'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const mmScale = unit === 'in' ? 25.4 : 1;
                      pushQuoteItemsToEstimator([
                        {
                          category: 'sheet-plate',
                          description: `${(input.thickness * mmScale).toFixed(1)}mm ${selectedMat?.grade || input.materialId} Formed Sheet (${Math.round(result.totalFlatLength * mmScale)}×${Math.round(input.bendWidth * mmScale)}mm, ${result.bends.length} bends)`,
                          qty: 1,
                          unitLabel: 'pc',
                          unitCost: Math.max(10, Math.round(result.partMassKg * 15 + result.bends.length * 4)),
                          unitWeightKg: Number(result.partMassKg.toFixed(3)),
                        },
                      ]);
                      setBridgeFlash('quote');
                      setTimeout(() => setBridgeFlash('idle'), 2200);
                    }}
                    className="flex items-center gap-1 px-2 py-1 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded hover:bg-emerald-100 cursor-pointer whitespace-nowrap shrink-0"
                    title="Add formed sheet part to Ref 30 Job Quote BOM"
                  >
                    <FilePlus2 className="w-3 h-3 text-emerald-600" />
                    {bridgeFlash === 'quote' ? 'Added to Quote!' : 'Add to Quote'}
                  </button>
                  {bridgeFlash === 'nest' && onOpenSheetNesting && (
                    <button
                      type="button"
                      onClick={onOpenSheetNesting}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-semibold text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
                    >
                      Open Nest
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {bridgeFlash === 'quote' && onOpenJobQuote && (
                    <button
                      type="button"
                      onClick={onOpenJobQuote}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-semibold text-emerald-700 hover:underline cursor-pointer whitespace-nowrap"
                    >
                      Open Quote
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Drafting Stage */}
            <div
              className={`grid ${
                viewMode === 'split' ? 'grid-cols-1 xl:grid-cols-2 divide-y xl:divide-y-0 xl:divide-x divide-slate-800' : 'grid-cols-1'
              } bg-[#0B1120]`}
            >
              {/* 1. Formed 2D Cross Section */}
              {(viewMode === 'split' || viewMode === 'formed') && (
                <div className="relative p-4">
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-2">
                    <span>FORMED CROSS-SECTION ({input.dimensionRef.toUpperCase()} REF)</span>
                    <span className="tabular-nums">
                      Envelope: {result.totalFormedEnvelopeWidth.toFixed(1)} ×{' '}
                      {result.totalFormedEnvelopeHeight.toFixed(1)} {unit}
                    </span>
                  </div>
                  <svg
                    viewBox={formedSvgData.viewBox}
                    className="w-full h-[300px] cursor-crosshair"
                    preserveAspectRatio="xMidYMid meet"
                  >
                    <defs>
                      <pattern
                        id="grid-sheet"
                        width={unit === 'in' ? 0.5 : 10}
                        height={unit === 'in' ? 0.5 : 10}
                        patternUnits="userSpaceOnUse"
                      >
                        <path
                          d={`M ${unit === 'in' ? 0.5 : 10} 0 L 0 0 0 ${unit === 'in' ? 0.5 : 10}`}
                          fill="none"
                          stroke="#1E293B"
                          strokeWidth={formedSvgData.strokeW * 0.6}
                        />
                      </pattern>
                    </defs>
                    {formedSvgData.bounds && (
                      <rect
                        x={formedSvgData.bounds.minX - formedSvgData.bounds.vw}
                        y={-formedSvgData.bounds.maxY - formedSvgData.bounds.vh}
                        width={formedSvgData.bounds.vw * 3}
                        height={formedSvgData.bounds.vh * 3}
                        fill="url(#grid-sheet)"
                      />
                    )}
                    {formedSvgData.closedPoly && (
                      <polygon
                        points={formedSvgData.closedPoly}
                        fill="#38BDF8"
                        fillOpacity={0.18}
                        stroke="#E2E8F0"
                        strokeWidth={formedSvgData.strokeW * 1.4}
                        strokeLinejoin="round"
                      />
                    )}
                    {showNeutralAxis && formedSvgData.neutralPath && (
                      <path
                        d={formedSvgData.neutralPath}
                        fill="none"
                        stroke="#F59E0B"
                        strokeWidth={formedSvgData.strokeW * 1.2}
                        strokeDasharray={`${formedSvgData.strokeW * 4},${formedSvgData.strokeW * 2.5}`}
                      />
                    )}
                  </svg>
                  <div className="mt-2 flex items-center gap-4 text-[11px] font-mono text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-0.5 bg-slate-200 inline-block" /> Wall Thickness ({input.thickness} {unit})
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-0.5 bg-amber-400 inline-block" /> Neutral Axis (K={result.effectiveKFactor.toFixed(3)})
                    </span>
                  </div>
                </div>
              )}

              {/* 2. Flat Pattern Unwrap */}
              {(viewMode === 'split' || viewMode === 'flat') && (
                <div className="relative p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-2">
                    <span>DEVELOPED FLAT PATTERN</span>
                    <span className="tabular-nums">
                      Blank: {result.totalFlatLength.toFixed(dec)} × {input.bendWidth.toFixed(1)} {unit}
                    </span>
                  </div>

                  <svg
                    viewBox={`-15 -35 530 210`}
                    className="w-full h-[300px]"
                    preserveAspectRatio="xMidYMid meet"
                  >
                    {/* Overall dimension bracket top */}
                    <line x1="0" y1="-16" x2="500" y2="-16" stroke="#64748B" strokeWidth="1" />
                    <line x1="0" y1="-22" x2="0" y2="-10" stroke="#64748B" strokeWidth="1" />
                    <line x1="500" y1="-22" x2="500" y2="-10" stroke="#64748B" strokeWidth="1" />
                    <text
                      x="250"
                      y="-21"
                      textAnchor="middle"
                      fill="#E2E8F0"
                      fontSize="11"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      TOTAL FLAT = {result.totalFlatLength.toFixed(dec)} {unit}
                    </text>

                    {/* Sheet Blank */}
                    {result.flatSegments.map((seg, i) => {
                      const total = Math.max(0.001, result.totalFlatLength);
                      const sx = (seg.xStart / total) * 500;
                      const sw = (seg.length / total) * 500;
                      const isBend = seg.type === 'bend';
                      const bendObj =
                        seg.bendIndex !== undefined ? result.bends[seg.bendIndex] : undefined;

                      return (
                        <g key={i}>
                          <rect
                            x={sx}
                            y={10}
                            width={Math.max(1, sw)}
                            height={110}
                            fill={
                              isBend && showStretchZones
                                ? bendObj?.direction === 'up'
                                  ? '#2563EB'
                                  : '#D97706'
                                : '#1E293B'
                            }
                            fillOpacity={isBend && showStretchZones ? 0.38 : 0.7}
                          />
                          {isBend && (
                            <>
                              <line
                                x1={sx + sw * 0.5}
                                y1={10}
                                x2={sx + sw * 0.5}
                                y2={120}
                                stroke={bendObj?.direction === 'up' ? '#60A5FA' : '#FBBF24'}
                                strokeWidth="1.5"
                                strokeDasharray="5,3"
                              />
                              <text
                                x={sx + sw * 0.5}
                                y={136}
                                textAnchor="middle"
                                fill={bendObj?.direction === 'up' ? '#93C5FD' : '#FCD34D'}
                                fontSize="9.5"
                                fontFamily="IBM Plex Mono, monospace"
                              >
                                {bendObj?.bendLineCenter.toFixed(1)}
                              </text>
                              <text
                                x={sx + sw * 0.5}
                                y={150}
                                textAnchor="middle"
                                fill="#94A3B8"
                                fontSize="8.5"
                                fontFamily="IBM Plex Mono, monospace"
                              >
                                {bendObj?.direction.toUpperCase()} {bendObj?.bendAngleDeg.toFixed(0)}°
                              </text>
                            </>
                          )}
                          {!isBend && sw > 26 && (
                            <text
                              x={sx + sw * 0.5}
                              y={68}
                              textAnchor="middle"
                              fill="#CBD5E1"
                              fontSize="10"
                              fontFamily="IBM Plex Mono, monospace"
                            >
                              {seg.label}: {seg.length.toFixed(1)}
                            </text>
                          )}
                        </g>
                      );
                    })}

                    {/* Outer Blank Perimeter */}
                    <rect
                      x="0"
                      y="10"
                      width="500"
                      height="110"
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="1.8"
                    />
                    <text
                      x="0"
                      y="136"
                      textAnchor="start"
                      fill="#64748B"
                      fontSize="9"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      0.0
                    </text>
                    <text
                      x="500"
                      y="136"
                      textAnchor="end"
                      fill="#64748B"
                      fontSize="9"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {result.totalFlatLength.toFixed(1)}
                    </text>
                  </svg>

                  <div className="mt-2 flex items-center gap-4 text-[11px] font-mono text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-2 bg-blue-600/50 border border-blue-400 inline-block" /> Bend Up (BA Zone)
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-2 bg-amber-600/50 border border-amber-400 inline-block" /> Bend Down (BA Zone)
                    </span>
                    <span className="ml-auto">Bottom numbers = Bend Line Center from Left Edge</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Per-Bend Engineering Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Bend Allowance, Stretch &amp; Press Brake Schedule
              </h3>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                Min Flange: {result.minFlangeLength.toFixed(dec)} {unit}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Bend</th>
                    <th className="px-3 py-2.5 font-semibold">Dir</th>
                    <th className="px-3 py-2.5 font-semibold text-right">Bend / Incl (°)</th>
                    <th className="px-3 py-2.5 font-semibold text-right">R<sub>i</sub> ({unit})</th>
                    <th className="px-3 py-2.5 font-semibold text-right">K</th>
                    <th className="px-3 py-2.5 font-semibold text-right">BA ({unit})</th>
                    <th className="px-3 py-2.5 font-semibold text-right">OSSB ({unit})</th>
                    <th className="px-3 py-2.5 font-semibold text-right">BD ({unit})</th>
                    <th className="px-3 py-2.5 font-semibold text-right">Stretch Δ</th>
                    <th className="px-3 py-2.5 font-semibold text-right">Springback</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Flat Centerline</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                  {result.bends.map((b) => (
                    <tr key={b.index} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-semibold text-slate-900">B{b.index + 1}</td>
                      <td className="px-3 py-2.5 uppercase text-slate-700">{b.direction}</td>
                      <td className="px-3 py-2.5 text-right text-slate-900">
                        {b.bendAngleDeg.toFixed(1)}° / {b.includedAngleDeg.toFixed(1)}°
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-700">
                        {b.insideRadius.toFixed(dec)}
                      </td>
                      <td className="px-3 py-2.5 text-right text-amber-700">
                        {b.kFactor.toFixed(3)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold text-blue-700">
                        {b.bendAllowance.toFixed(dec)}
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-700">
                        {b.outsideSetback.toFixed(dec)}
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-900">
                        {b.bendDeduction.toFixed(dec)}
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-700">
                        +{b.stretchDelta.toFixed(dec)}
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-700">
                        +{b.springbackDeg.toFixed(1)}° → {b.overbendTargetDeg.toFixed(1)}°
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                        {b.bendLineCenter.toFixed(dec)} {unit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Press-Brake Bend Sequence & Tooling Collision Analyzer */}
          {(() => {
            const activeTooling: PressBrakeToolingConfig =
              input.pressBrakeTooling ?? getPressBrakeToolingPreset('straight-standard');
            const seqAnalysis = analyzePressBrakeSequence(input, result, unit, activeTooling);
            const activeSeq =
              seqAnalysis.alternatives.find((a) => a.id === selectedSequenceId) ??
              seqAnalysis.optimalSequence;
            const totalSteps = activeSeq?.steps.length ?? 0;
            const clampedStepIdx = Math.max(0, Math.min(totalSteps - 1, activeSimStepIdx));
            const simStep = activeSeq?.steps[clampedStepIdx] ?? null;

            const updateTooling = (patch: Partial<PressBrakeToolingConfig>) => {
              onChange({
                ...input,
                pressBrakeTooling: {
                  ...activeTooling,
                  ...patch,
                },
              });
            };

            const selectPreset = (presetId: PressBrakePunchPresetId) => {
              onChange({
                ...input,
                pressBrakeTooling: getPressBrakeToolingPreset(presetId),
              });
              setSelectedSequenceId('optimal');
              setActiveSimStepIdx(0);
            };

            const mmToDisp = (mm: number) =>
              unit === 'in' ? `${(mm / 25.4).toFixed(2)} in` : `${mm.toFixed(1)} mm`;

            let simViewBox = '-120 -180 240 240';
            if (simStep) {
              const g = simStep.stationGeometry;
              const allPts = [
                ...g.punchPoly,
                ...g.dieLeftPoly,
                ...g.dieRightPoly,
                ...(g.backgaugePoly ?? []),
                ...g.sheetQuads.flatMap((q) => q.points),
              ];
              let minX = -75,
                maxX = 75,
                minY = -activeTooling.dieHeightMm - 18,
                maxY = activeTooling.punchHeightMm + 24;
              for (const p of allPts) {
                if (p.x < minX) minX = p.x;
                if (p.x > maxX) maxX = p.x;
                if (p.y < minY) minY = p.y;
                if (p.y > maxY) maxY = p.y;
              }
              const padX = Math.max(25, (maxX - minX) * 0.16);
              const padY = Math.max(20, (maxY - minY) * 0.14);
              const vx = minX - padX;
              const vy = -(maxY + padY);
              const vw = maxX - minX + padX * 2;
              const vh = maxY - minY + padY * 2;
              simViewBox = `${vx.toFixed(1)} ${vy.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`;
            }

            const polyToStr = (pts: Array<{ x: number; y: number }>) =>
              pts.map((p) => `${p.x.toFixed(2)},${(-p.y).toFixed(2)}`).join(' ');

            return (
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Press-Brake Bend Sequence &amp; Tooling Collision Analyzer
                    </h3>
                    <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
                      <span>{seqAnalysis.searchedPermutations} sequences evaluated</span>
                      <span aria-hidden="true">·</span>
                      <span>V-Die {mmToDisp(seqAnalysis.usedVDieMm)}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          activeSeq?.feasible
                            ? 'font-medium text-emerald-700'
                            : 'font-medium text-red-700'
                        }
                      >
                        {activeSeq ? activeSeq.summaryNote : 'Add at least 1 bend'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={activeTooling.presetId}
                      onChange={(e) => selectPreset(e.target.value as PressBrakePunchPresetId)}
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
                      title="Select upper punch & lower die geometry"
                    >
                      <option value="straight-standard">88° Straight Punch</option>
                      <option value="gooseneck-deep">88° Deep Gooseneck Punch</option>
                      <option value="acute-narrow">30° Acute Narrow Punch</option>
                      <option value="custom">Custom Tooling Envelope</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setShowCustomToolingDims((v) => !v)}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer"
                    >
                      {showCustomToolingDims ? 'Hide Tool Dims' : 'Edit Tool Dims'}
                    </button>
                  </div>
                </div>

                {showCustomToolingDims && (
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 grid grid-cols-2 sm:grid-cols-6 gap-2.5 text-xs">
                    <label className="block">
                      <span className="text-[11px] font-medium text-slate-600">
                        Punch H ({unit})
                      </span>
                      <input
                        type="number"
                        step={unit === 'in' ? 0.1 : 1}
                        value={fromMm(activeTooling.punchHeightMm)}
                        onChange={(e) =>
                          updateTooling({
                            presetId: 'custom',
                            name: 'Custom Punch & Die',
                            punchHeightMm: Math.max(40, toMm(Number(e.target.value) || 0)),
                          })
                        }
                        className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 font-mono tabular-nums"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] font-medium text-slate-600">
                        Body W ({unit})
                      </span>
                      <input
                        type="number"
                        step={unit === 'in' ? 0.1 : 1}
                        value={fromMm(activeTooling.punchBodyWidthMm)}
                        onChange={(e) =>
                          updateTooling({
                            presetId: 'custom',
                            name: 'Custom Punch & Die',
                            punchBodyWidthMm: Math.max(8, toMm(Number(e.target.value) || 0)),
                          })
                        }
                        className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 font-mono tabular-nums"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] font-medium text-slate-600">
                        Gooseneck ({unit})
                      </span>
                      <input
                        type="number"
                        step={unit === 'in' ? 0.1 : 1}
                        value={fromMm(activeTooling.gooseneckDepthMm)}
                        onChange={(e) =>
                          updateTooling({
                            presetId: 'custom',
                            name: 'Custom Punch & Die',
                            gooseneckDepthMm: Math.max(0, toMm(Number(e.target.value) || 0)),
                          })
                        }
                        className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 font-mono tabular-nums"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] font-medium text-slate-600">
                        Die H ({unit})
                      </span>
                      <input
                        type="number"
                        step={unit === 'in' ? 0.1 : 1}
                        value={fromMm(activeTooling.dieHeightMm)}
                        onChange={(e) =>
                          updateTooling({
                            presetId: 'custom',
                            name: 'Custom Punch & Die',
                            dieHeightMm: Math.max(20, toMm(Number(e.target.value) || 0)),
                          })
                        }
                        className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 font-mono tabular-nums"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] font-medium text-slate-600">
                        BG Reach ({unit})
                      </span>
                      <input
                        type="number"
                        step={unit === 'in' ? 0.5 : 10}
                        value={fromMm(activeTooling.backgaugeReachMm)}
                        onChange={(e) =>
                          updateTooling({
                            presetId: 'custom',
                            name: 'Custom Punch & Die',
                            backgaugeReachMm: Math.max(50, toMm(Number(e.target.value) || 0)),
                          })
                        }
                        className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 font-mono tabular-nums"
                      />
                    </label>
                    <label className="flex items-center gap-2 pt-4 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={activeTooling.allowPartFlip}
                        onChange={(e) => updateTooling({ allowPartFlip: e.target.checked })}
                        className="accent-blue-600"
                      />
                      <span className="text-slate-700 font-medium">Allow Part Flips</span>
                    </label>
                  </div>
                )}

                {seqAnalysis.warnings.length > 0 && (
                  <div className="px-4 py-2.5 bg-amber-50 border-b border-amber-200 space-y-1">
                    {seqAnalysis.warnings.map((w, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-amber-900">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <span>{w}</span>
                      </div>
                    ))}
                  </div>
                )}

                {seqAnalysis.alternatives.length > 0 && activeSeq && simStep && (
                  <div className="p-4 space-y-4">
                    {/* Sequence Comparison Selector */}
                    <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg">
                      {seqAnalysis.alternatives.map((alt) => {
                        const isSel = alt.id === activeSeq.id;
                        return (
                          <button
                            key={alt.id}
                            type="button"
                            onClick={() => {
                              setSelectedSequenceId(alt.id);
                              setActiveSimStepIdx(0);
                            }}
                            className={`px-3 py-1.5 text-xs rounded-md transition-colors cursor-pointer flex items-center gap-2 ${
                              isSel
                                ? 'bg-white text-slate-900 font-semibold shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <span className="font-mono">{alt.orderLabel}</span>
                            <span
                              className={
                                alt.feasible
                                  ? 'text-emerald-700 font-medium'
                                  : 'text-red-600 font-medium'
                              }
                            >
                              {alt.feasible
                                ? `Pass · ${alt.handFlipCount} flip`
                                : `${alt.collisionCount} clash`}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
                      {/* Left: Interactive 2D Tooling Station Simulator */}
                      <div className="xl:col-span-7 bg-[#0B1120] rounded-lg border border-slate-800 p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-300 mb-2">
                          <span>
                            HIT {simStep.stepNumber} / {totalSteps} · {simStep.bendLabel} (
                            {simStep.bendAngleDeg.toFixed(0)}° {simStep.direction.toUpperCase()})
                          </span>
                          <span
                            className={
                              simStep.collides ? 'text-red-400 font-semibold' : 'text-emerald-400 font-semibold'
                            }
                          >
                            {simStep.collides
                              ? simStep.collisionSummary
                              : `CLEAR · Min ${mmToDisp(simStep.minClearanceMm)}`}
                          </span>
                        </div>

                        <svg
                          viewBox={simViewBox}
                          className="w-full h-[290px]"
                          preserveAspectRatio="xMidYMid meet"
                        >
                          {/* Lower Press Bed */}
                          <polygon
                            points={polyToStr(simStep.stationGeometry.bedPoly)}
                            fill="#1E293B"
                            stroke="#334155"
                            strokeWidth={0.8}
                          />
                          {/* Left & Right V-Die Blocks */}
                          <polygon
                            points={polyToStr(simStep.stationGeometry.dieLeftPoly)}
                            fill="#334155"
                            stroke="#64748B"
                            strokeWidth={0.9}
                          />
                          <polygon
                            points={polyToStr(simStep.stationGeometry.dieRightPoly)}
                            fill="#334155"
                            stroke="#64748B"
                            strokeWidth={0.9}
                          />
                          {/* Upper Ram Beam */}
                          <polygon
                            points={polyToStr(simStep.stationGeometry.ramPoly)}
                            fill="#1E293B"
                            stroke="#475569"
                            strokeWidth={0.8}
                          />
                          {/* Upper Punch */}
                          <polygon
                            points={polyToStr(simStep.stationGeometry.punchPoly)}
                            fill="#475569"
                            fillOpacity={0.85}
                            stroke="#CBD5E1"
                            strokeWidth={1.0}
                          />
                          {/* Backgauge Stop Finger */}
                          {simStep.stationGeometry.backgaugePoly && (
                            <polygon
                              points={polyToStr(simStep.stationGeometry.backgaugePoly)}
                              fill="#F59E0B"
                              fillOpacity={0.7}
                              stroke="#FCD34D"
                              strokeWidth={0.9}
                            />
                          )}
                          {/* Formed / Unformed Sheet Quads */}
                          {simStep.stationGeometry.sheetQuads.map((sq, qi) => (
                            <polygon
                              key={qi}
                              points={polyToStr(sq.points)}
                              fill={
                                sq.colliding
                                  ? '#EF4444'
                                  : sq.isActiveBend
                                    ? '#06B6D4'
                                    : '#38BDF8'
                              }
                              fillOpacity={sq.colliding ? 0.72 : sq.isActiveBend ? 0.65 : 0.4}
                              stroke={
                                sq.colliding
                                  ? '#FCA5A5'
                                  : sq.isActiveBend
                                    ? '#67E8F9'
                                    : '#E2E8F0'
                              }
                              strokeWidth={0.7}
                            />
                          ))}
                          {/* Collision markers */}
                          {simStep.stationGeometry.collisionPoints.map((cp, ci) => (
                            <g key={ci} transform={`translate(${cp.x.toFixed(2)},${(-cp.y).toFixed(2)})`}>
                              <circle r={4.5} fill="none" stroke="#EF4444" strokeWidth={1.3} />
                              <line x1={-3} y1={-3} x2={3} y2={3} stroke="#FECACA" strokeWidth={1.2} />
                              <line x1={-3} y1={3} x2={3} y2={-3} stroke="#FECACA" strokeWidth={1.2} />
                            </g>
                          ))}
                        </svg>

                        {/* Stepper controls */}
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={clampedStepIdx <= 0}
                              onClick={() => setActiveSimStepIdx((i) => Math.max(0, i - 1))}
                              className="px-2.5 py-1 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 rounded cursor-pointer"
                            >
                              Prev Hit
                            </button>
                            {activeSeq.steps.map((st, idx) => (
                              <button
                                key={st.bendIndex}
                                type="button"
                                onClick={() => setActiveSimStepIdx(idx)}
                                className={`px-2 py-1 text-xs font-mono rounded cursor-pointer ${
                                  idx === clampedStepIdx
                                    ? st.collides
                                      ? 'bg-red-600 text-white font-semibold'
                                      : 'bg-blue-600 text-white font-semibold'
                                    : st.collides
                                      ? 'bg-red-950 text-red-300 border border-red-800'
                                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                                }`}
                              >
                                {idx + 1}:{st.bendLabel}
                              </button>
                            ))}
                            <button
                              type="button"
                              disabled={clampedStepIdx >= totalSteps - 1}
                              onClick={() =>
                                setActiveSimStepIdx((i) => Math.min(totalSteps - 1, i + 1))
                              }
                              className="px-2.5 py-1 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 rounded cursor-pointer"
                            >
                              Next Hit
                            </button>
                          </div>
                          <div className="text-[11px] font-mono text-slate-400">
                            Operator (−X) ← Die → Backgauge (+X)
                          </div>
                        </div>
                      </div>

                      {/* Right: Step-by-Step Shop Floor Operation Table */}
                      <div className="xl:col-span-5 overflow-x-auto border border-slate-200 rounded-lg">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                            <tr>
                              <th className="px-3 py-2 font-semibold">Hit</th>
                              <th className="px-2.5 py-2 font-semibold">Operator Handling</th>
                              <th className="px-2.5 py-2 font-semibold text-right">BG Stop</th>
                              <th className="px-3 py-2 font-semibold text-right">Clearance</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {activeSeq.steps.map((st, idx) => {
                              const isActive = idx === clampedStepIdx;
                              return (
                                <tr
                                  key={st.bendIndex}
                                  onClick={() => setActiveSimStepIdx(idx)}
                                  className={`cursor-pointer ${
                                    isActive ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                                  }`}
                                >
                                  <td className="px-3 py-2 font-mono font-semibold text-slate-900 whitespace-nowrap">
                                    #{st.stepNumber} {st.bendLabel}
                                    <div className="text-[10px] font-normal text-slate-500">
                                      {st.bendAngleDeg.toFixed(0)}° {st.direction.toUpperCase()}
                                    </div>
                                  </td>
                                  <td className="px-2.5 py-2 text-slate-700 leading-snug">
                                    <div>{st.operatorInstruction}</div>
                                    <div className="text-[10px] text-slate-500 mt-0.5">
                                      {st.backgaugeNote}
                                    </div>
                                  </td>
                                  <td className="px-2.5 py-2 text-right font-mono tabular-nums whitespace-nowrap">
                                    <span
                                      className={
                                        st.backgaugeReachable ? 'text-slate-800' : 'text-amber-700 font-medium'
                                      }
                                    >
                                      {st.backgaugeStopMm !== null
                                        ? mmToDisp(st.backgaugeStopMm)
                                        : 'Scribe'}
                                    </span>
                                  </td>
                                  <td className="px-3 py-2 text-right font-mono tabular-nums whitespace-nowrap">
                                    {st.collides ? (
                                      <span className="text-red-600 font-semibold">CLASH</span>
                                    ) : (
                                      <span className="text-emerald-700 font-medium">
                                        {mmToDisp(st.minClearanceMm)}
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          <EngineeringAssumptionTable
            title="SI Sheet Metal & Press Brake Parameter Audit (DIN 6935 / ISO 1101)"
            rows={[
              {
                parameter: 'Sheet Thickness',
                symbol: 't',
                value: (unit === 'in' ? input.thickness * 25.4 : input.thickness).toFixed(2),
                siUnit: 'mm',
                standard: 'DIN 6935',
                source: 'verified',
              },
              {
                parameter: 'Inside Bend Radius',
                symbol: 'Rᵢ',
                value: (unit === 'in' ? input.insideRadius * 25.4 : input.insideRadius).toFixed(2),
                siUnit: 'mm',
                standard: 'Press Punch Nose',
                source: 'verified',
              },
              {
                parameter: 'Effective K-Factor',
                symbol: 'K',
                value: result.effectiveKFactor.toFixed(3),
                siUnit: '—',
                standard: input.kFactorMode === 'manual' ? 'Shop Coupon' : 'DIN 6935 / Air-Bend',
                source: input.kFactorMode === 'manual' ? 'verified' : 'assumed',
              },
              {
                parameter: 'V-Die Opening (8×t Rule)',
                symbol: 'V',
                value: (unit === 'in' ? result.recommendedVDie * 25.4 : result.recommendedVDie).toFixed(1),
                siUnit: 'mm',
                standard: 'ISO Press Tooling',
                source: 'assumed',
              },
              {
                parameter: 'Estimated Brake Force',
                symbol: 'F_bend',
                value: result.totalTonnageKN.toFixed(1),
                siUnit: 'kN',
                standard: 'Air-Bending 1.33·UTS',
                source: 'constant',
              },
            ] satisfies EngineeringAssumptionRow[]}
            verified={assumptionsVerified}
            onToggleVerified={setAssumptionsVerified}
          />

          <EquationsVerifierDrawer
            title="Sheet Metal Bending Equations & Standards Verifier"
            subtitle="DIN 6935 K-factor, BA/OSSB/BD, Gardiner (1957) plane-strain springback & tonnage"
            equations={sheetEquations}
          />
        </section>
      </div>
      )}
    </div>
  );
};
