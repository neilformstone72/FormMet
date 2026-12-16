import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BookmarkPlus,
  Camera,
  FileCode2,
  FilePlus2,
  FileSpreadsheet,
  Plus,
  Printer,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
  Trash2,
  Wrench,
} from 'lucide-react';
import { RotaryDieSpringbackWorkspace } from './RotaryDieSpringbackWorkspace';
import {
  DEFAULT_TOOLING_PROFILES,
  formatTubeToolingName,
  MATERIAL_DATABASE,
  mergeTubeToolingProfiles,
  PREFORMED_BEND_PRESETS,
  SAW_KERF_PRESETS,
  STANDARD_TUBE_PRESETS,
} from '../data/materials';
import { ALL_GUIDE_TUBE_SAMPLES, BUILD_GUIDE_PACKS } from '../data/buildGuideSamples';
import {
  EngineeringAssumptionRow,
  FixedStockFitConfig,
  PieCutConfig,
  PieCutSizingMode,
  PieCutStyle,
  PreformedBendConfig,
  PreformedStockPresetId,
  TubeBendInput,
  TubeBendResult,
  TubeBendSegment,
  TubeFabMethod,
  TubeSectionShape,
  TubeToolingProfile,
  TubeVec3,
  UnitSystem,
} from '../types/engineering';
import { EngineeringAssumptionTable } from './EngineeringAssumptionTable';
import {
  exportTubeCAD,
  exportTubeCSV,
  exportTubeRoutingPDF,
} from '../utils/exporters';
import {
  calibrateSpringbackCurve,
  createDefaultPieCutConfig,
  createDefaultPreformedConfig,
} from '../utils/tubeBendMath';
import {
  pushQuoteItemsToEstimator,
  pushTubeCutsToStockOptimizer,
} from '../utils/workshopBridge';
import { safeStorageGetJson, safeStorageSetJson } from '../utils/safeStorage';
import { buildTubeBendEquations } from '../utils/equationsCatalog';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

const TOOLING_STORAGE_KEY = 'formmet.tubeTooling.v1';

function loadSavedToolingProfiles(): TubeToolingProfile[] {
  const parsed = safeStorageGetJson<TubeToolingProfile[]>(TOOLING_STORAGE_KEY);
  return parsed ? mergeTubeToolingProfiles(parsed) : DEFAULT_TOOLING_PROFILES;
}

interface TubeBendingWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  input: TubeBendInput;
  onChange: (next: TubeBendInput) => void;
  result: TubeBendResult;
  onReset: () => void;
  onOpenStockOptimizer?: () => void;
  onOpenJobQuote?: () => void;
}

type TubeRenderMode = 'solid' | 'xray' | 'wire';

interface SectionRing {
  outer: Array<{ u: number; v: number; nu: number; nv: number }>;
  inner: Array<{ u: number; v: number }>;
  creaseIndices: number[];
}

function buildTubeSectionProfile(
  shape: TubeSectionShape,
  heightInPlane: number,
  widthPerp: number,
  wallThickness: number
): SectionRing {
  const H = Math.max(1, heightInPlane);
  const W = shape === 'rectangular' ? Math.max(1, widthPerp) : H;
  const t = Math.max(0.1, Math.min(Math.min(H, W) * 0.45, wallThickness));

  if (shape === 'round') {
    const N = 24;
    const rOut = H * 0.5;
    const rIn = Math.max(0.1, rOut - t);
    const outer: Array<{ u: number; v: number; nu: number; nv: number }> = [];
    const inner: Array<{ u: number; v: number }> = [];
    for (let i = 0; i < N; i++) {
      const th = (i / N) * Math.PI * 2;
      const c = Math.cos(th);
      const s = Math.sin(th);
      outer.push({ u: rOut * c, v: rOut * s, nu: c, nv: s });
      inner.push({ u: rIn * c, v: rIn * s });
    }
    return { outer, inner, creaseIndices: [] };
  }

  const hHalf = H * 0.5;
  const wHalf = W * 0.5;
  const crOut = Math.min(
    hHalf * 0.34,
    wHalf * 0.34,
    Math.max(t * 1.4, Math.min(H, W) * 0.11)
  );
  const hInHalf = Math.max(0.15, hHalf - t);
  const wInHalf = Math.max(0.15, wHalf - t);
  const crIn = Math.max(0.05, Math.min(hInHalf * 0.34, wInHalf * 0.34, crOut - t * 0.65));

  const outer: Array<{ u: number; v: number; nu: number; nv: number }> = [];
  const inner: Array<{ u: number; v: number }> = [];
  const creaseIndices: number[] = [];

  const corners = [
    { cu: hHalf - crOut, cv: wHalf - crOut, ciu: hInHalf - crIn, civ: wInHalf - crIn, a0: 0, a1: Math.PI * 0.5 },
    { cu: -(hHalf - crOut), cv: wHalf - crOut, ciu: -(hInHalf - crIn), civ: wInHalf - crIn, a0: Math.PI * 0.5, a1: Math.PI },
    { cu: -(hHalf - crOut), cv: -(wHalf - crOut), ciu: -(hInHalf - crIn), civ: -(wInHalf - crIn), a0: Math.PI, a1: Math.PI * 1.5 },
    { cu: hHalf - crOut, cv: -(wHalf - crOut), ciu: hInHalf - crIn, civ: -(wInHalf - crIn), a0: Math.PI * 1.5, a1: Math.PI * 2 },
  ];

  const cornerSteps = 3;
  corners.forEach((c) => {
    creaseIndices.push(outer.length);
    for (let s = 0; s <= cornerSteps; s++) {
      const a = c.a0 + ((c.a1 - c.a0) * s) / cornerSteps;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      outer.push({
        u: c.cu + crOut * ca,
        v: c.cv + crOut * sa,
        nu: ca,
        nv: sa,
      });
      inner.push({
        u: c.ciu + crIn * ca,
        v: c.civ + crIn * sa,
      });
    }
  });

  return { outer, inner, creaseIndices };
}

export const TubeBendingWorkspace: React.FC<TubeBendingWorkspaceProps> = ({
  unit,
  onUnitChange,
  input,
  onChange,
  result,
  onReset,
  onOpenStockOptimizer,
  onOpenJobQuote,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderCanvasRef = useRef<((omitAnnotations?: boolean) => void) | null>(null);
  const [orbitYaw, setOrbitYaw] = useState(35);
  const [orbitPitch, setOrbitPitch] = useState(25);
  const [zoom, setZoom] = useState(1.0);
  const [renderMode, setRenderMode] = useState<TubeRenderMode>('solid');
  const [showCenterline, setShowCenterline] = useState(true);
  const [canvasTick, setCanvasTick] = useState(0);
  const [dragging, setDragging] = useState<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const [selectedStockUnit, setSelectedStockUnit] = useState(1);
  const [selectedPieBendIdx, setSelectedPieBendIdx] = useState(0);
  const [toolingProfiles, setToolingProfiles] = useState<TubeToolingProfile[]>(() =>
    loadSavedToolingProfiles()
  );
  const [newDieName, setNewDieName] = useState('');
  const [showSaveDie, setShowSaveDie] = useState(false);
  const [showCalibrator, setShowCalibrator] = useState(false);
  const [calUseTwoPoint, setCalUseTwoPoint] = useState(true);
  const [calPulledDeg, setCalPulledDeg] = useState(96);
  const [calMeasuredDeg, setCalMeasuredDeg] = useState(90);
  const [calPulled2Deg, setCalPulled2Deg] = useState(48.5);
  const [calMeasured2Deg, setCalMeasured2Deg] = useState(45);
  const [selectedSampleId, setSelectedSampleId] = useState('');
  const [activeTubeSubView, setActiveTubeSubView] = useState<'simulation' | 'rotary-die'>('simulation');
  const [bridgeFlash, setBridgeFlash] = useState<'idle' | 'stock' | 'quote'>('idle');
  const [assumptionsVerified, setAssumptionsVerified] = useState(false);
  const tubeAssumptionRows: EngineeringAssumptionRow[] = useMemo(() => {
    const k = unit === 'in' ? 25.4 : 1;
    return [
      {
        parameter: 'Tube Outer Diameter',
        symbol: 'OD',
        value: (input.outerDiameter * k).toFixed(2),
        siUnit: 'mm',
        standard: input.shape === 'rectangular' ? 'RHS Section' : 'ASTM A513 / BS4',
        source: 'verified',
      },
      {
        parameter: 'Wall Thickness',
        symbol: 't_w',
        value: (input.wallThickness * k).toFixed(2),
        siUnit: 'mm',
        standard: 'Tube Mill Tolerance ±10%',
        source: 'verified',
      },
      {
        parameter: 'Centerline Radius (CLR)',
        symbol: 'R_CL',
        value: (input.centerlineRadius * k).toFixed(1),
        siUnit: 'mm',
        standard: `D-Ratio ${(input.centerlineRadius / Math.max(0.1, input.outerDiameter)).toFixed(2)}×D`,
        source: input.toolingProfileId ? 'verified' : 'assumed',
      },
      {
        parameter: 'Springback Compensation',
        symbol: 'K_sb',
        value: (input.springbackScale ?? 1.0).toFixed(2),
        siUnit: '—',
        standard: 'Test Bend Calibration',
        source: input.toolingProfileId ? 'verified' : 'assumed',
      },
      {
        parameter: 'Total Cut Blank Length',
        symbol: 'L_cut',
        value: (result.totalCutLength * k).toFixed(1),
        siUnit: 'mm',
        standard: 'Neutral-Axis Arc Sum',
        source: 'constant',
      },
    ];
  }, [input, result.totalCutLength, unit]);

  const tubeEquations = useMemo(
    () => buildTubeBendEquations(input, result, unit),
    [input, result, unit]
  );

  useEffect(() => {
    const res = safeStorageSetJson(
      TOOLING_STORAGE_KEY,
      toolingProfiles,
      'tube tooling profiles'
    );
    if (res.ok) {
      window.dispatchEvent(new Event('formmet-tube-tooling-updated'));
    }
  }, [toolingProfiles]);

  const dec = unit === 'in' ? 3 : 2;
  const fabMethod: TubeFabMethod = input.fabMethod ?? 'rotary-draw';
  const preformedCfg: PreformedBendConfig =
    input.preformed ?? createDefaultPreformedConfig(input.outerDiameter, unit);
  const pieCfg: PieCutConfig =
    input.pieCut ?? createDefaultPieCutConfig(input.outerDiameter, unit);
  const fixedStockCfg: FixedStockFitConfig = input.fixedStock ?? {
    enabled: false,
    stockLength: Number((unit === 'in' ? 40 : 1000).toFixed(unit === 'in' ? 2 : 0)),
    mode: 'center',
    leftLegTarget: Number((unit === 'in' ? 10 : 250).toFixed(unit === 'in' ? 2 : 0)),
  };

  const toMm = (v: number) => (unit === 'in' ? v * 25.4 : v);
  const fromMm = (mm: number) =>
    Number((unit === 'in' ? mm / 25.4 : mm).toFixed(dec));

  const updateFixedStock = (patch: Partial<FixedStockFitConfig>) => {
    onChange({
      ...input,
      fixedStock: { ...fixedStockCfg, ...patch },
    });
  };

  const applyToolingProfile = (profileId: string) => {
    const prof = toolingProfiles.find((p) => p.id === profileId);
    if (!prof) {
      onChange({ ...input, toolingProfileId: undefined });
      return;
    }
    onChange({
      ...input,
      toolingProfileId: prof.id,
      centerlineRadius: fromMm(prof.clrMm),
      minClampStraight: fromMm(prof.minClampStraightMm),
      dieStartOffset: fromMm(prof.dieStartOffsetMm),
      mandrelType: prof.mandrelType,
      springbackScale: prof.springbackScale,
      baseSpringbackOffsetDeg: prof.baseOffsetDeg ?? 0,
    });
  };

  const saveCurrentToolingProfile = () => {
    const trimmed = newDieName.trim();
    if (!trimmed) return;
    const id = `die-${Date.now()}`;
    const nextProf: TubeToolingProfile = {
      id,
      name: trimmed,
      clrMm: toMm(input.centerlineRadius),
      minClampStraightMm: toMm(input.minClampStraight ?? 0),
      dieStartOffsetMm: toMm(input.dieStartOffset ?? 0),
      mandrelType: input.mandrelType,
      springbackScale: input.springbackScale ?? 1.0,
      baseOffsetDeg: Number((input.baseSpringbackOffsetDeg ?? 0).toFixed(2)),
      materialId: input.materialId,
    };
    setToolingProfiles((prev) => [...prev, nextProf]);
    onChange({ ...input, toolingProfileId: id });
    setNewDieName('');
    setShowSaveDie(false);
  };

  const deleteToolingProfile = (id: string) => {
    setToolingProfiles((prev) => prev.filter((p) => p.id !== id));
    if (input.toolingProfileId === id) {
      onChange({ ...input, toolingProfileId: undefined });
    }
  };

  const handleApplyExternalProfile = (prof: TubeToolingProfile) => {
    if (prof.tubeOdMm && prof.tubeOdMm > 0) {
      onChange({
        ...input,
        toolingProfileId: prof.id,
        outerDiameter: fromMm(prof.tubeOdMm),
        centerlineRadius: fromMm(prof.clrMm),
        minClampStraight: fromMm(prof.minClampStraightMm),
        dieStartOffset: fromMm(prof.dieStartOffsetMm),
        mandrelType: prof.mandrelType,
        springbackScale: prof.springbackScale,
        baseSpringbackOffsetDeg: prof.baseOffsetDeg ?? 0,
        materialId: prof.materialId ?? input.materialId,
      });
    } else {
      applyToolingProfile(prof.id);
    }
  };

  const handleSaveExternalProfile = (prof: TubeToolingProfile) => {
    setToolingProfiles((prev) => {
      const existingIdx = prev.findIndex((p) => p.id === prof.id);
      if (existingIdx >= 0) {
        const copy = [...prev];
        copy[existingIdx] = prof;
        return copy;
      }
      return [...prev, prof];
    });
    handleApplyExternalProfile(prof);
  };

  const applyTestBendCalibration = () => {
    const points = [{ pulledDeg: calPulledDeg, measuredDeg: calMeasuredDeg }];
    if (calUseTwoPoint) {
      points.push({ pulledDeg: calPulled2Deg, measuredDeg: calMeasured2Deg });
    }
    const fitted = calibrateSpringbackCurve(
      points,
      input.centerlineRadius,
      input.outerDiameter,
      input.materialId
    );
    onChange({
      ...input,
      springbackScale: fitted.springbackScale,
      baseSpringbackOffsetDeg: fitted.baseOffsetDeg,
    });
    setShowCalibrator(false);
  };

  const updatePreformed = (patch: Partial<PreformedBendConfig>) => {
    onChange({
      ...input,
      preformed: { ...preformedCfg, ...patch },
    });
  };

  const updatePieCut = (patch: Partial<PieCutConfig>) => {
    onChange({
      ...input,
      pieCut: { ...pieCfg, ...patch },
    });
  };

  const applyPreformedPreset = (presetId: PreformedStockPresetId) => {
    if (presetId === 'custom') {
      updatePreformed({ presetId: 'custom' });
      return;
    }
    const preset = PREFORMED_BEND_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const scale = unit === 'in' ? 1 / 25.4 : 1;
    updatePreformed({
      presetId,
      stockAngleDeg: preset.stockAngleDeg,
      stockClr: Number((input.outerDiameter * preset.clrMultiplierD).toFixed(dec)),
      stockLegLength: Number((preset.defaultLegMm * scale).toFixed(dec)),
    });
  };

  const applyTubePreset = (presetIdx: number) => {
    const p = STANDARD_TUBE_PRESETS[presetIdx];
    if (!p || p.shape === 'oval') return;
    const scale = unit === 'in' ? 1 / 25.4 : 1;
    const d = Number((p.height * scale).toFixed(dec));
    const w = Number((p.width * scale).toFixed(dec));
    const t = Number((p.wall * scale).toFixed(dec));
    const activeStockPreset = PREFORMED_BEND_PRESETS.find(
      (sp) => sp.id === preformedCfg.presetId
    );
    onChange({
      ...input,
      shape: p.shape,
      outerDiameter: d,
      widthPerp: w,
      wallThickness: t,
      centerlineRadius: Number((d * 3).toFixed(dec)),
      preformed: activeStockPreset
        ? {
            ...preformedCfg,
            stockClr: Number((d * activeStockPreset.clrMultiplierD).toFixed(dec)),
          }
        : preformedCfg,
      pieCut: {
        ...pieCfg,
        pieClr: Number((d * 1.5).toFixed(dec)),
      },
    });
  };

  const applyRoutePreset = (route: 'sweep' | 'u-loop' | 'cage-hoop' | 'jog-3d') => {
    const scale = unit === 'in' ? 1 / 25.4 : 1;
    const r = (mm: number) => Number((mm * scale).toFixed(unit === 'in' ? 2 : 0));
    if (route === 'sweep') {
      onChange({
        ...input,
        bends: [{ id: 'tb1', straightBefore: r(180), bendAngle: 90, rotationDeg: 0 }],
        trailingStraight: r(180),
      });
    } else if (route === 'u-loop') {
      onChange({
        ...input,
        bends: [{ id: 'tb1', straightBefore: r(200), bendAngle: 180, rotationDeg: 0 }],
        trailingStraight: r(200),
      });
    } else if (route === 'cage-hoop') {
      onChange({
        ...input,
        bends: [
          { id: 'tb1', straightBefore: r(350), bendAngle: 85, rotationDeg: 0 },
          { id: 'tb2', straightBefore: r(650), bendAngle: 85, rotationDeg: 0 },
        ],
        trailingStraight: r(350),
      });
    } else {
      onChange({
        ...input,
        bends: [
          { id: 'tb1', straightBefore: r(150), bendAngle: 45, rotationDeg: 0 },
          { id: 'tb2', straightBefore: r(120), bendAngle: 45, rotationDeg: 90 },
          { id: 'tb3', straightBefore: r(150), bendAngle: 90, rotationDeg: -90 },
        ],
        trailingStraight: r(180),
      });
    }
    setSelectedSampleId('');
  };

  const applyEscortSample = (sampleId: string) => {
    const sample = ALL_GUIDE_TUBE_SAMPLES.find((s) => s.id === sampleId);
    if (!sample) return;
    setSelectedSampleId(sample.id);
    onChange(sample.build(unit));
  };

  const updateBend = (idx: number, patch: Partial<TubeBendSegment>) => {
    onChange({
      ...input,
      bends: input.bends.map((b, i) => (i === idx ? { ...b, ...patch } : b)),
    });
  };

  const addBend = () => {
    const scale = unit === 'in' ? 1 / 25.4 : 1;
    onChange({
      ...input,
      bends: [
        ...input.bends,
        {
          id: `tb-${Date.now()}`,
          straightBefore: Number((150 * scale).toFixed(unit === 'in' ? 2 : 0)),
          bendAngle: 45,
          rotationDeg: 0,
        },
      ],
    });
  };

  const removeBend = (idx: number) => {
    if (input.bends.length <= 1) return;
    onChange({
      ...input,
      bends: input.bends.filter((_, i) => i !== idx),
    });
  };

  // Keep 3D canvas crisp across container resizes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setCanvasTick((t) => t + 1));
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  // Render full 3D swept tube mesh + centerline / SOB / EOB overlays on HTML5 Canvas
  useEffect(() => {
    const drawScene = (omitAnnotations = false) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width));
    const h = Math.max(280, Math.round(rect.height));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Drafting backdrop
    ctx.fillStyle = '#0B1120';
    ctx.fillRect(0, 0, w, h);

    // Subtle calibration grid
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.65)';
    ctx.lineWidth = 1;
    const gridStep = 28;
    for (let gx = 0; gx < w; gx += gridStep) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }
    for (let gy = 0; gy < h; gy += gridStep) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }

    const stations = result.sweepStations;
    if (!stations || stations.length < 2) return;

    const profile = buildTubeSectionProfile(
      input.shape,
      input.outerDiameter,
      input.widthPerp,
      input.wallThickness
    );
    const ringLen = profile.outer.length;

    // Build 3D vertex rings for every station and compute bounding box
    const outerRings: TubeVec3[][] = [];
    const innerStartRing: TubeVec3[] = [];
    const innerEndRing: TubeVec3[] = [];

    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity,
      minZ = Infinity,
      maxZ = -Infinity;

    for (let k = 0; k < stations.length; k++) {
      const st = stations[k];
      const ring: TubeVec3[] = [];
      for (let j = 0; j < ringLen; j++) {
        const ptProfile = profile.outer[j];
        const px = st.pos.x + st.secU.x * ptProfile.u + st.secV.x * ptProfile.v;
        const py = st.pos.y + st.secU.y * ptProfile.u + st.secV.y * ptProfile.v;
        const pz = st.pos.z + st.secU.z * ptProfile.u + st.secV.z * ptProfile.v;
        ring.push({ x: px, y: py, z: pz });
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
        if (pz < minZ) minZ = pz;
        if (pz > maxZ) maxZ = pz;
      }
      outerRings.push(ring);

      if (k === 0) {
        for (let j = 0; j < ringLen; j++) {
          const pi = profile.inner[j];
          innerStartRing.push({
            x: st.pos.x + st.secU.x * pi.u + st.secV.x * pi.v,
            y: st.pos.y + st.secU.y * pi.u + st.secV.y * pi.v,
            z: st.pos.z + st.secU.z * pi.u + st.secV.z * pi.v,
          });
        }
      }
      if (k === stations.length - 1) {
        for (let j = 0; j < ringLen; j++) {
          const pi = profile.inner[j];
          innerEndRing.push({
            x: st.pos.x + st.secU.x * pi.u + st.secV.x * pi.v,
            y: st.pos.y + st.secU.y * pi.u + st.secV.y * pi.v,
            z: st.pos.z + st.secU.z * pi.u + st.secV.z * pi.v,
          });
        }
      }
    }

    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    const spanX = maxX - minX;
    const spanY = maxY - minY;
    const spanZ = maxZ - minZ;
    const maxSpan = Math.max(spanX, spanY, spanZ, input.outerDiameter * 2.5, 25);

    const yawRad = (orbitYaw * Math.PI) / 180;
    const pitchRad = (orbitPitch * Math.PI) / 180;
    const cyaw = Math.cos(yawRad),
      syaw = Math.sin(yawRad);
    const cpitch = Math.cos(pitchRad),
      spitch = Math.sin(pitchRad);

    const scalePx = ((Math.min(w, h) * 0.72) / maxSpan) * zoom;

    const project = (pt: TubeVec3) => {
      const dx = pt.x - cx;
      const dy = pt.y - cy;
      const dz = pt.z - cz;
      const x1 = dx * cyaw - dy * syaw;
      const y1 = dx * syaw + dy * cyaw;
      const z1 = dz;
      const x2 = x1;
      const y2 = y1 * cpitch - z1 * spitch;
      const z2 = y1 * spitch + z1 * cpitch;
      return {
        sx: w * 0.5 + x2 * scalePx,
        sy: h * 0.5 - z2 * scalePx,
        depth: y2,
      };
    };

    const rotateNormal = (n: TubeVec3): TubeVec3 => {
      const x1 = n.x * cyaw - n.y * syaw;
      const y1 = n.x * syaw + n.y * cyaw;
      const z1 = n.z;
      return {
        x: x1,
        y: y1 * cpitch - z1 * spitch,
        z: y1 * spitch + z1 * cpitch,
      };
    };

    // Draw subtle 3D datum floor grid beneath the bent tube
    const floorZ = minZ - Math.max(input.outerDiameter * 0.45, maxSpan * 0.06);
    const floorHalf = maxSpan * 0.62;
    const floorSteps = 6;
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.38)';
    ctx.lineWidth = 1;
    for (let g = 0; g <= floorSteps; g++) {
      const frac = -1 + (2 * g) / floorSteps;
      const a1 = project({ x: cx + frac * floorHalf, y: cy - floorHalf, z: floorZ });
      const a2 = project({ x: cx + frac * floorHalf, y: cy + floorHalf, z: floorZ });
      ctx.beginPath();
      ctx.moveTo(a1.sx, a1.sy);
      ctx.lineTo(a2.sx, a2.sy);
      ctx.stroke();

      const b1 = project({ x: cx - floorHalf, y: cy + frac * floorHalf, z: floorZ });
      const b2 = project({ x: cx + floorHalf, y: cy + frac * floorHalf, z: floorZ });
      ctx.beginPath();
      ctx.moveTo(b1.sx, b1.sy);
      ctx.lineTo(b2.sx, b2.sy);
      ctx.stroke();
    }

    // Lighting vectors in camera space (viewer looks from -Y toward +Y)
    const keyRaw = { x: -0.44, y: -0.78, z: 0.44 };
    const keyLen = Math.hypot(keyRaw.x, keyRaw.y, keyRaw.z);
    const keyL = { x: keyRaw.x / keyLen, y: keyRaw.y / keyLen, z: keyRaw.z / keyLen };

    const fillRaw = { x: 0.56, y: -0.35, z: -0.42 };
    const fillLen = Math.hypot(fillRaw.x, fillRaw.y, fillRaw.z);
    const fillL = { x: fillRaw.x / fillLen, y: fillRaw.y / fillLen, z: fillRaw.z / fillLen };

    const halfRaw = { x: keyL.x, y: keyL.y - 1, z: keyL.z };
    const halfLen = Math.hypot(halfRaw.x, halfRaw.y, halfRaw.z) || 1;
    const halfV = { x: halfRaw.x / halfLen, y: halfRaw.y / halfLen, z: halfRaw.z / halfLen };

    // Pre-project outer rings
    const projOuterRings = outerRings.map((ring) => ring.map(project));
    const projInnerStart = innerStartRing.map(project);
    const projInnerEnd = innerEndRing.map(project);

    interface RenderPoly {
      pts: Array<{ sx: number; sy: number }>;
      depth: number;
      fill: string;
      stroke: string;
      lineWidth: number;
      isWire?: boolean;
    }
    const polys: RenderPoly[] = [];

    // 1. Tube skin quads
    for (let k = 0; k < stations.length - 1; k++) {
      const s0 = stations[k];
      const s1 = stations[k + 1];
      const segDist = Math.hypot(
        s1.pos.x - s0.pos.x,
        s1.pos.y - s0.pos.y,
        s1.pos.z - s0.pos.z
      );
      if (segDist < 1e-4) continue;

      const isBend = s1.isBend;
      const ring0 = projOuterRings[k];
      const ring1 = projOuterRings[k + 1];

      const avgSecU = {
        x: (s0.secU.x + s1.secU.x) * 0.5,
        y: (s0.secU.y + s1.secU.y) * 0.5,
        z: (s0.secU.z + s1.secU.z) * 0.5,
      };
      const avgSecV = {
        x: (s0.secV.x + s1.secV.x) * 0.5,
        y: (s0.secV.y + s1.secV.y) * 0.5,
        z: (s0.secV.z + s1.secV.z) * 0.5,
      };

      for (let j = 0; j < ringLen; j++) {
        const jNext = (j + 1) % ringLen;
        const f0 = profile.outer[j];
        const f1 = profile.outer[jNext];
        const nu = (f0.nu + f1.nu) * 0.5;
        const nv = (f0.nv + f1.nv) * 0.5;
        const nLen = Math.hypot(nu, nv) || 1;
        const nLocalU = nu / nLen;
        const nLocalV = nv / nLen;

        const nw = {
          x: avgSecU.x * nLocalU + avgSecV.x * nLocalV,
          y: avgSecU.y * nLocalU + avgSecV.y * nLocalV,
          z: avgSecU.z * nLocalU + avgSecV.z * nLocalV,
        };
        const nc = rotateNormal(nw);

        if (renderMode === 'solid' && nc.y > 0.16) {
          continue; // Back-face cull in solid mode
        }

        const p00 = ring0[j];
        const p10 = ring1[j];
        const p11 = ring1[jNext];
        const p01 = ring0[jNext];
        const avgDepth = (p00.depth + p10.depth + p11.depth + p01.depth) * 0.25;

        if (renderMode === 'wire') {
          const frontFacing = nc.y <= 0.1;
          polys.push({
            pts: [p00, p10, p11, p01],
            depth: avgDepth,
            fill: 'transparent',
            stroke: isBend
              ? frontFacing
                ? 'rgba(56, 189, 248, 0.72)'
                : 'rgba(56, 189, 248, 0.22)'
              : frontFacing
                ? 'rgba(148, 163, 184, 0.52)'
                : 'rgba(71, 85, 105, 0.22)',
            lineWidth: frontFacing ? 0.85 : 0.55,
            isWire: true,
          });
          continue;
        }

        // Flip normal if viewing interior in X-Ray mode
        const nx = nc.y > 0 ? -nc.x : nc.x;
        const ny = nc.y > 0 ? -nc.y : nc.y;
        const nz = nc.y > 0 ? -nc.z : nc.z;

        const diff = Math.max(0, nx * keyL.x + ny * keyL.y + nz * keyL.z);
        const fillDiff = Math.max(0, nx * fillL.x + ny * fillL.y + nz * fillL.z);
        const spec = Math.pow(Math.max(0, nx * halfV.x + ny * halfV.y + nz * halfV.z), 20);

        let rCol: number;
        let gCol: number;
        let bCol: number;
        if (isBend) {
          const isAltPie =
            result.fabMethod === 'pie-cut' && ((s1.piePieceIndex ?? 0) % 2 === 1);
          if (isAltPie) {
            rCol = Math.round(48 + diff * 64 + fillDiff * 18 + spec * 88);
            gCol = Math.round(108 + diff * 102 + fillDiff * 34 + spec * 108);
            bCol = Math.round(182 + diff * 64 + fillDiff * 44 + spec * 78);
          } else {
            rCol = Math.round(28 + diff * 52 + fillDiff * 14 + spec * 90);
            gCol = Math.round(78 + diff * 105 + fillDiff * 36 + spec * 115);
            bCol = Math.round(168 + diff * 78 + fillDiff * 48 + spec * 85);
          }
        } else {
          rCol = Math.round(68 + diff * 102 + fillDiff * 24 + spec * 78);
          gCol = Math.round(82 + diff * 108 + fillDiff * 28 + spec * 82);
          bCol = Math.round(104 + diff * 116 + fillDiff * 36 + spec * 88);
        }
        rCol = Math.min(255, rCol);
        gCol = Math.min(255, gCol);
        bCol = Math.min(255, bCol);

        if (renderMode === 'xray') {
          const alpha = isBend ? 0.34 : 0.22;
          polys.push({
            pts: [p00, p10, p11, p01],
            depth: avgDepth,
            fill: `rgba(${rCol}, ${gCol}, ${bCol}, ${alpha})`,
            stroke: isBend ? 'rgba(56, 189, 248, 0.25)' : 'rgba(148, 163, 184, 0.16)',
            lineWidth: 0.6,
          });
        } else {
          const fillStr = `rgb(${rCol}, ${gCol}, ${bCol})`;
          const isCrease = input.shape !== 'round' && profile.creaseIndices.includes(j);
          polys.push({
            pts: [p00, p10, p11, p01],
            depth: avgDepth,
            fill: fillStr,
            stroke: isCrease ? 'rgba(226, 232, 240, 0.22)' : fillStr,
            lineWidth: isCrease ? 0.85 : 0.65,
          });
        }
      }
    }

    // 2. End caps (hollow annular wall + dark recessed bore)
    const addEndCap = (
      stationIdx: number,
      projOuter: Array<{ sx: number; sy: number; depth: number }>,
      projInner: Array<{ sx: number; sy: number; depth: number }>,
      outSign: -1 | 1,
      rimColor: string
    ) => {
      const st = stations[stationIdx];
      const capNormal = rotateNormal({
        x: st.tangent.x * outSign,
        y: st.tangent.y * outSign,
        z: st.tangent.z * outSign,
      });
      if (renderMode === 'solid' && capNormal.y > 0.12) return;

      const avgCapDepth =
        projOuter.reduce((acc, p) => acc + p.depth, 0) / Math.max(1, projOuter.length);
      const diff = Math.max(
        0.15,
        Math.abs(capNormal.x * keyL.x + capNormal.y * keyL.y + capNormal.z * keyL.z)
      );

      // Inner bore dark plug
      if (renderMode !== 'wire') {
        polys.push({
          pts: projInner,
          depth: avgCapDepth + 0.01,
          fill: renderMode === 'xray' ? 'rgba(15, 23, 42, 0.4)' : '#070B14',
          stroke: 'rgba(148, 163, 184, 0.35)',
          lineWidth: 0.8,
        });
      }

      // Annular wall face showing physical wall thickness
      const wallLum = Math.round(115 + diff * 95);
      for (let j = 0; j < ringLen; j++) {
        const jNext = (j + 1) % ringLen;
        const pts = [projOuter[j], projOuter[jNext], projInner[jNext], projInner[j]];
        const d = (pts[0].depth + pts[1].depth + pts[2].depth + pts[3].depth) * 0.25;
        polys.push({
          pts,
          depth: d,
          fill:
            renderMode === 'wire'
              ? 'transparent'
              : renderMode === 'xray'
                ? `rgba(${wallLum}, ${wallLum + 8}, ${wallLum + 18}, 0.55)`
                : `rgb(${wallLum}, ${wallLum + 10}, ${wallLum + 20})`,
          stroke: rimColor,
          lineWidth: 0.9,
          isWire: renderMode === 'wire',
        });
      }
    };

    addEndCap(0, projOuterRings[0], projInnerStart, -1, '#10B981');
    addEndCap(
      stations.length - 1,
      projOuterRings[projOuterRings.length - 1],
      projInnerEnd,
      1,
      '#F59E0B'
    );

    // Painter's depth sort (back-to-front)
    polys.sort((a, b) => b.depth - a.depth);

    // If X-Ray or Wireframe, draw internal centerline BEFORE translucent/wire mesh for true inside-tube look
    const drawCenterlineAndMarkers = (overlayAlpha: number) => {
      // Centerline path
      ctx.save();
      ctx.beginPath();
      stations.forEach((st, idx) => {
        const p = project(st.pos);
        if (idx === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      });
      ctx.strokeStyle = `rgba(56, 189, 248, ${overlayAlpha})`;
      ctx.lineWidth = renderMode === 'solid' ? 1.5 : 2.1;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // End-cap reference rings + dots
      const startPt = project(stations[0].pos);
      const endPt = project(stations[stations.length - 1].pos);

      ctx.beginPath();
      projOuterRings[0].forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
      ctx.closePath();
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      projOuterRings[projOuterRings.length - 1].forEach((p, i) =>
        i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)
      );
      ctx.closePath();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Draw SOB/EOB ring seams on the tube skin and bend callout labels
      const bendMidStations = new Map<number, typeof stations>();
      for (let k = 1; k < stations.length; k++) {
        const st = stations[k];
        const prev = stations[k - 1];
        if (st.isBend !== prev.isBend) {
          const ringIdx = st.isBend ? k - 1 : k;
          const ring = projOuterRings[ringIdx];
          if (ring) {
            ctx.beginPath();
            ring.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
            ctx.closePath();
            ctx.strokeStyle = 'rgba(125, 211, 252, 0.78)';
            ctx.lineWidth = 1.4;
            ctx.stroke();
          }
        }
        if (st.isBend && st.bendIndex !== undefined) {
          const list = bendMidStations.get(st.bendIndex) ?? [];
          list.push(st);
          bendMidStations.set(st.bendIndex, list);
        }
      }

      // Draw bend angle labels cleanly offset from bend midpoint (omitted in model-only JPEG export)
      if (!omitAnnotations) {
        ctx.font = '600 11px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        bendMidStations.forEach((list, bIdx) => {
          const mid = list[Math.floor(list.length * 0.5)];
          const bendSpec = result.bends[bIdx];
          if (!mid || !bendSpec) return;
          const mp = project(mid.pos);
          const label = `B${bIdx + 1} ${bendSpec.bendAngleDeg.toFixed(0)}°`;
          const tw = ctx.measureText(label).width + 10;
          const ly = mp.sy - Math.max(16, input.outerDiameter * scalePx * 0.65);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
          ctx.fillRect(mp.sx - tw * 0.5, ly - 9, tw, 18);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
          ctx.lineWidth = 1;
          ctx.strokeRect(mp.sx - tw * 0.5, ly - 9, tw, 18);
          ctx.fillStyle = '#E0F2FE';
          ctx.fillText(label, mp.sx, ly);
        });
      }

      // Start/End centerline node indicators
      ctx.beginPath();
      ctx.arc(startPt.sx, startPt.sy, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#10B981';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(endPt.sx, endPt.sy, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#F59E0B';
      ctx.fill();

      ctx.restore();
    };

    if (renderMode !== 'solid' && showCenterline) {
      drawCenterlineAndMarkers(0.95);
    }

    // Draw sorted 3D polygons
    for (const p of polys) {
      if (p.pts.length < 3) continue;
      ctx.beginPath();
      ctx.moveTo(p.pts[0].sx, p.pts[0].sy);
      for (let i = 1; i < p.pts.length; i++) {
        ctx.lineTo(p.pts[i].sx, p.pts[i].sy);
      }
      ctx.closePath();
      if (!p.isWire) {
        ctx.fillStyle = p.fill;
        ctx.fill();
      }
      ctx.strokeStyle = p.stroke;
      ctx.lineWidth = p.lineWidth;
      ctx.stroke();
    }

    if (renderMode === 'solid' && showCenterline) {
      drawCenterlineAndMarkers(0.5);
    }

    // 2b. Draw butt-weld / miter-weld seam rings in Pre-Formed Weld-Up & Pie-Cut modes
    const activeWeldSeamStations =
      result.fabMethod === 'preformed-weld' && result.preformedPlan
        ? result.preformedPlan.weldSeamStations
        : result.fabMethod === 'pie-cut' && result.pieCutPlan
          ? result.pieCutPlan.weldSeamStations
          : [];
    if (activeWeldSeamStations.length > 0) {
      ctx.save();
      const ringScale = result.fabMethod === 'pie-cut' ? 1.028 : 1.035;
      activeWeldSeamStations.forEach((st) => {
        const seamPts = profile.outer.map((ptProfile) =>
          project({
            x: st.pos.x + st.secU.x * ptProfile.u * ringScale + st.secV.x * ptProfile.v * ringScale,
            y: st.pos.y + st.secU.y * ptProfile.u * ringScale + st.secV.y * ptProfile.v * ringScale,
            z: st.pos.z + st.secU.z * ptProfile.u * ringScale + st.secV.z * ptProfile.v * ringScale,
          })
        );
        if (seamPts.length < 3) return;
        ctx.beginPath();
        seamPts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
        ctx.closePath();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.lineWidth = result.fabMethod === 'pie-cut' ? 3.4 : 4.4;
        ctx.stroke();
        ctx.strokeStyle = '#F97316';
        ctx.lineWidth = result.fabMethod === 'pie-cut' ? 1.8 : 2.4;
        ctx.stroke();
      });
      ctx.restore();
    }

    // 3. Draw 3D World Orientation Triad in bottom-left corner (omitted in model-only JPEG export)
    if (!omitAnnotations) {
      const triadOrigin = { sx: 38, sy: h - 34 };
      const triadLen = 22;
      const triadAxes: Array<{ vec: TubeVec3; label: string; color: string }> = [
        { vec: { x: 1, y: 0, z: 0 }, label: 'X', color: '#F87171' },
        { vec: { x: 0, y: 1, z: 0 }, label: 'Y', color: '#34D399' },
        { vec: { x: 0, y: 0, z: 1 }, label: 'Z', color: '#60A5FA' },
      ];
      ctx.font = '600 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      triadAxes.forEach((ax) => {
        const r = rotateNormal(ax.vec);
        const ex = triadOrigin.sx + r.x * triadLen;
        const ey = triadOrigin.sy - r.z * triadLen;
        ctx.beginPath();
        ctx.moveTo(triadOrigin.sx, triadOrigin.sy);
        ctx.lineTo(ex, ey);
        ctx.strokeStyle = ax.color;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = ax.color;
        ctx.fillText(ax.label, triadOrigin.sx + r.x * (triadLen + 9), triadOrigin.sy - r.z * (triadLen + 9));
      });
    }
    };

    renderCanvasRef.current = drawScene;
    drawScene(false);
    return () => {
      renderCanvasRef.current = null;
    };
  }, [input, result, orbitYaw, orbitPitch, zoom, renderMode, showCenterline, canvasTick]);

  const plan = result.preformedPlan;
  const piePlan = result.pieCutPlan;

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Workspace Sub-Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            {fabMethod === 'preformed-weld'
              ? 'Pre-Formed Bend Cut & Weld Assembly'
              : fabMethod === 'pie-cut'
                ? 'Pie Cut (Mitered Slice) Tube Fabrication'
                : 'Tube & Pipe Rotary Draw Bending'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {fabMethod === 'preformed-weld'
              ? 'Commercial elbow/donut angular nesting, extrados/intrados saw marks, straight spool lengths, and butt-weld fit-up'
              : fabMethod === 'pie-cut'
                ? 'Mitered slice count, angle per segment, saw cut angle (±φ), 180° flip rotation, clocking twist, and TIG weld layout'
                : 'Centerline radius (CLR), outer wall thinning, ovalization, mandrel selection, springback, and LRA bend marks'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
            {(
              [
                { id: 'sweep', label: '90° Sweep' },
                { id: 'u-loop', label: '180° U-Bend' },
                { id: 'cage-hoop', label: 'Roll Hoop' },
                { id: 'jog-3d', label: '3D Multi-Plane' },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => applyRoutePreset(r.id)}
                className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-white rounded transition-colors cursor-pointer whitespace-nowrap"
              >
                {r.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Build Guide tube bending samples"
            value={selectedSampleId}
            onChange={(e) => applyEscortSample(e.target.value)}
            className="px-2.5 py-1.5 text-xs font-semibold bg-blue-50 border border-blue-300 rounded-md text-blue-900 hover:border-blue-500 cursor-pointer"
          >
            <option value="">
              Build Guide Samples ({ALL_GUIDE_TUBE_SAMPLES.length})...
            </option>
            {BUILD_GUIDE_PACKS.map((pack) => (
              <optgroup key={pack.id} label={pack.shortName}>
                {pack.tubeSamples.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label} ({s.sectionRef})
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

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
        const activeSample = ALL_GUIDE_TUBE_SAMPLES.find((s) => s.id === selectedSampleId);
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Parameter Panel */}
        <aside className="lg:col-span-4 xl:col-span-3 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200 no-print">
          <div className="p-4 space-y-2.5">
            <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
              Fabrication Method
            </h2>
            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-md">
              {(
                [
                  { id: 'rotary-draw', label: 'Rotary Draw' },
                  { id: 'preformed-weld', label: 'Pre-Formed' },
                  { id: 'pie-cut', label: 'Pie Cut' },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...input,
                      fabMethod: mode.id,
                      preformed: input.preformed ?? preformedCfg,
                      pieCut: input.pieCut ?? pieCfg,
                    })
                  }
                  className={`py-1.5 px-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    fabMethod === mode.id
                      ? 'bg-white text-blue-700 font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">
              {fabMethod === 'preformed-weld'
                ? 'Cut & butt-weld commercial 45°/90°/180° elbows or 360° donuts with straight tube spools.'
                : fabMethod === 'pie-cut'
                  ? 'Form tight or custom-radius bends from straight tube by cutting alternating mitered pie wedges and welding.'
                  : 'Bend continuous straight stock on an in-house rotary draw bender.'}
            </p>
          </div>

          <div className="p-4 space-y-3">
            <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
              Tube Profile &amp; Alloy
            </h2>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Standard Size Preset
              </label>
              <select
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value !== '') applyTubePreset(Number(e.target.value));
                }}
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-900"
              >
                <option value="" disabled>
                  Load standard tube / pipe...
                </option>
                {STANDARD_TUBE_PRESETS.filter((p) => p.shape !== 'oval').map((p, idx) => (
                  <option key={idx} value={idx}>
                    {unit === 'in' ? p.labelIn : p.labelMm}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Material
              </label>
              <select
                value={input.materialId}
                onChange={(e) => onChange({ ...input, materialId: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-900"
              >
                {MATERIAL_DATABASE.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-600 mb-1">
                Section Shape
              </span>
              <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-md">
                {(['round', 'square', 'rectangular'] as TubeSectionShape[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => onChange({ ...input, shape: s })}
                    className={`py-1 text-xs font-medium rounded capitalize cursor-pointer ${
                      input.shape === s
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {input.shape === 'round' ? 'Outer Dia OD' : 'Plane Height'} ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.05 : 0.5}
                  min={unit === 'in' ? 0.125 : 3}
                  value={input.outerDiameter}
                  onChange={(e) => {
                    const minOd = unit === 'in' ? 0.125 : 3;
                    const nextOd = Math.max(minOd, Number(e.target.value) || minOd);
                    const activeStockPreset = PREFORMED_BEND_PRESETS.find(
                      (sp) => sp.id === preformedCfg.presetId
                    );
                    onChange({
                      ...input,
                      outerDiameter: nextOd,
                      preformed: activeStockPreset
                        ? {
                            ...preformedCfg,
                            stockClr: Number(
                              (nextOd * activeStockPreset.clrMultiplierD).toFixed(dec)
                            ),
                          }
                        : preformedCfg,
                      pieCut: {
                        ...pieCfg,
                        pieClr: Math.max(
                          Number((nextOd * 0.6).toFixed(dec)),
                          pieCfg.pieClr
                        ),
                      },
                    });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>

              {input.shape === 'rectangular' ? (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Perp Width ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.05 : 0.5}
                    min={unit === 'in' ? 0.125 : 3}
                    value={input.widthPerp}
                    onChange={(e) => {
                      const minOd = unit === 'in' ? 0.125 : 3;
                      onChange({
                        ...input,
                        widthPerp: Math.max(minOd, Number(e.target.value) || minOd),
                      });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Wall Thickness ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    min={unit === 'in' ? 0.01 : 0.2}
                    value={input.wallThickness}
                    onChange={(e) => {
                      const minW = unit === 'in' ? 0.01 : 0.2;
                      onChange({
                        ...input,
                        wallThickness: Math.max(minW, Number(e.target.value) || minW),
                      });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              )}
            </div>

            {input.shape === 'rectangular' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Wall Thickness ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.005 : 0.1}
                  min={unit === 'in' ? 0.01 : 0.2}
                  value={input.wallThickness}
                  onChange={(e) => {
                    const minW = unit === 'in' ? 0.01 : 0.2;
                    onChange({
                      ...input,
                      wallThickness: Math.max(minW, Number(e.target.value) || minW),
                    });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
            )}
          </div>

          {/* Die CLR & Mandrel OR Commercial Pre-Formed Stock */}
          {fabMethod === 'rotary-draw' ? (
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                  Die Tooling &amp; Springback
                </h2>
                <button
                  type="button"
                  onClick={() => setShowSaveDie((s) => !s)}
                  className="flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  Save Die
                </button>
              </div>

              <button
                type="button"
                onClick={() => setActiveTubeSubView((v) => (v === 'rotary-die' ? 'simulation' : 'rotary-die'))}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5" />
                {activeTubeSubView === 'rotary-die' ? 'Return to 3D Simulation' : 'Rotary Die & Mandrel Toolroom'}
              </button>

              <div>
                <div className="flex items-center gap-1.5">
                  <select
                    aria-label="Saved tooling profile"
                    value={input.toolingProfileId ?? ''}
                    onChange={(e) => applyToolingProfile(e.target.value)}
                    className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-900"
                  >
                    <option value="">Custom / Manual Die Setup</option>
                    {toolingProfiles.map((prof) => (
                      <option key={prof.id} value={prof.id}>
                        {formatTubeToolingName(prof, unit)}
                      </option>
                    ))}
                  </select>
                  {input.toolingProfileId &&
                    !DEFAULT_TOOLING_PROFILES.some(
                      (d) => d.id === input.toolingProfileId
                    ) && (
                      <button
                        type="button"
                        title="Delete saved profile"
                        onClick={() => deleteToolingProfile(input.toolingProfileId!)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 border border-slate-200 rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                </div>
              </div>

              {showSaveDie && (
                <div className="p-2.5 bg-blue-50/60 border border-blue-200 rounded-md space-y-2">
                  <label className="block text-[11px] font-medium text-slate-700">
                    Save Current CLR, Clamp Grip &amp; Springback as Die Profile
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      placeholder="e.g. JD2 1.75×5.5 4130"
                      value={newDieName}
                      onChange={(e) => setNewDieName(e.target.value)}
                      className="flex-1 min-w-0 px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                    />
                    <button
                      type="button"
                      onClick={saveCurrentToolingProfile}
                      className="px-2.5 py-1 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-600">
                    Centerline Radius CLR ({unit})
                  </label>
                  <span className="text-[11px] font-mono tabular-nums text-blue-600 font-semibold">
                    {result.clrOverDRatio.toFixed(2)}×D
                  </span>
                </div>
                <input
                  type="number"
                  step={unit === 'in' ? 0.125 : 2}
                  min={input.outerDiameter * 0.6}
                  value={input.centerlineRadius}
                  onChange={(e) => {
                    const minClr = unit === 'in' ? 0.25 : 6;
                    onChange({
                      ...input,
                      centerlineRadius: Math.max(minClr, Number(e.target.value) || minClr),
                    });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Min Clamp Grip ({unit})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={unit === 'in' ? 0.25 : 5}
                    value={input.minClampStraight ?? 0}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        minClampStraight: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Die Index Offset ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.125 : 2}
                    value={input.dieStartOffset ?? 0}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        dieStartOffset: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-600">
                    Springback Curve (Scale + Offset)
                  </label>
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
                    min={0.2}
                    max={2.5}
                    step={0.05}
                    value={input.springbackScale ?? 1.0}
                    onChange={(e) =>
                      onChange({ ...input, springbackScale: Number(e.target.value) })
                    }
                    className="flex-1 accent-blue-600"
                  />
                  <span className="w-14 text-right text-xs font-mono tabular-nums font-semibold text-slate-800">
                    {(input.springbackScale ?? 1.0).toFixed(2)}×
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <label className="text-[11px] text-slate-500">
                    Constant Die Slack Offset (°)
                  </label>
                  <input
                    type="number"
                    min={-5}
                    max={10}
                    step={0.1}
                    value={input.baseSpringbackOffsetDeg ?? 0}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        baseSpringbackOffsetDeg: Number(e.target.value) || 0,
                      })
                    }
                    className="w-20 px-2 py-1 text-xs font-mono tabular-nums text-right border border-slate-300 rounded"
                  />
                </div>
              </div>

              {showCalibrator && (
                <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-md space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-700">
                      Springback Curve Calibration
                    </span>
                    <button
                      type="button"
                      onClick={() => setCalUseTwoPoint((v) => !v)}
                      className="text-[10px] font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
                    >
                      {calUseTwoPoint ? '2-Point Fit (Switch 1-Pt)' : '1-Point Ratio (Switch 2-Pt)'}
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-medium text-slate-500 uppercase">
                      Test Bend #1 (e.g. 90° target)
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] text-slate-500">
                          Pulled To (°)
                        </label>
                        <input
                          type="number"
                          step={0.5}
                          min={5}
                          max={185}
                          value={calPulledDeg}
                          onChange={(e) => setCalPulledDeg(Number(e.target.value) || 95)}
                          className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-500">
                          Measured Final (°)
                        </label>
                        <input
                          type="number"
                          step={0.5}
                          min={5}
                          max={180}
                          value={calMeasuredDeg}
                          onChange={(e) => setCalMeasuredDeg(Number(e.target.value) || 90)}
                          className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                        />
                      </div>
                    </div>
                  </div>

                  {calUseTwoPoint && (
                    <div className="space-y-1.5 pt-1 border-t border-slate-200">
                      <div className="text-[10px] font-medium text-slate-500 uppercase">
                        Test Bend #2 (e.g. 45° target)
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] text-slate-500">
                            Pulled To (°)
                          </label>
                          <input
                            type="number"
                            step={0.5}
                            min={5}
                            max={185}
                            value={calPulled2Deg}
                            onChange={(e) => setCalPulled2Deg(Number(e.target.value) || 48)}
                            className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500">
                            Measured Final (°)
                          </label>
                          <input
                            type="number"
                            step={0.5}
                            min={5}
                            max={180}
                            value={calMeasured2Deg}
                            onChange={(e) => setCalMeasured2Deg(Number(e.target.value) || 45)}
                            className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[11px] pt-1">
                    <span className="font-mono text-slate-600">
                      Δ1={Math.max(0, calPulledDeg - calMeasuredDeg).toFixed(1)}°
                      {calUseTwoPoint ? ` · Δ2=${Math.max(0, calPulled2Deg - calMeasured2Deg).toFixed(1)}°` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={applyTestBendCalibration}
                      className="px-2.5 py-1 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer"
                    >
                      Fit Curve
                    </button>
                  </div>
                </div>
              )}

              <div>
                <span className="block text-xs font-medium text-slate-600 mb-1">
                  Internal Mandrel
                </span>
                <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-md">
                  {(
                    [
                      { id: 'none', label: 'None' },
                      { id: 'plug', label: 'Plug' },
                      { id: 'ball', label: 'Ball' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onChange({ ...input, mandrelType: m.id })}
                      className={`py-1 text-xs font-medium rounded cursor-pointer ${
                        input.mandrelType === m.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : fabMethod === 'preformed-weld' ? (
            <div className="p-4 space-y-3">
              <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                Commercial Bend Stock
              </h2>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Stock Fitting / Section
                </label>
                <select
                  value={preformedCfg.presetId}
                  onChange={(e) =>
                    applyPreformedPreset(e.target.value as PreformedStockPresetId)
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-900"
                >
                  {PREFORMED_BEND_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {unit === 'in' ? p.labelIn : p.labelMm}
                    </option>
                  ))}
                  <option value="custom">Custom Pre-Formed Stock…</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Stock Sweep (°)
                  </label>
                  <input
                    type="number"
                    min={15}
                    max={360}
                    step={15}
                    value={preformedCfg.stockAngleDeg}
                    onChange={(e) =>
                      updatePreformed({
                        presetId: 'custom',
                        stockAngleDeg: Math.min(360, Math.max(15, Number(e.target.value) || 90)),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-slate-600">
                      Stock CLR ({unit})
                    </label>
                    <span className="text-[11px] font-mono tabular-nums text-blue-600 font-semibold">
                      {result.clrOverDRatio.toFixed(2)}×D
                    </span>
                  </div>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.125 : 2}
                    min={input.outerDiameter * 0.6}
                    value={preformedCfg.stockClr}
                    onChange={(e) =>
                      updatePreformed({
                        presetId: 'custom',
                        stockClr: Math.max(1, Number(e.target.value) || 50),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Stock Leg ({unit})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={unit === 'in' ? 0.5 : 10}
                    value={preformedCfg.stockLegLength}
                    onChange={(e) =>
                      updatePreformed({
                        presetId: 'custom',
                        stockLegLength: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Saw Kerf ({unit})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={unit === 'in' ? 0.01 : 0.2}
                    value={preformedCfg.sawKerf}
                    onChange={(e) =>
                      updatePreformed({
                        sawKerf: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Weld Gap ({unit})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={unit === 'in' ? 0.01 : 0.2}
                    value={preformedCfg.weldGap}
                    onChange={(e) =>
                      updatePreformed({
                        weldGap: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-medium text-slate-500">
                    Cut Tool Kerf Presets
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-slate-400">
                    {preformedCfg.sawKerf.toFixed(unit === 'in' ? 3 : 1)} {unit}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {SAW_KERF_PRESETS.map((preset) => {
                    const targetVal = unit === 'in' ? preset.kerfIn : preset.kerfMm;
                    const tol = unit === 'in' ? 0.002 : 0.05;
                    const active = Math.abs(preformedCfg.sawKerf - targetVal) <= tol;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        title={unit === 'in' ? preset.descIn : preset.descMm}
                        onClick={() => updatePreformed({ sawKerf: targetVal })}
                        className={`px-1 py-1 text-[10px] font-medium rounded border transition-colors cursor-pointer truncate ${
                          active
                            ? 'bg-blue-50 text-blue-700 border-blue-400 font-semibold'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        {unit === 'in' ? preset.labelIn : preset.labelMm}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 space-y-3">
              <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                Pie Cut Setup
              </h2>

              <div>
                <span className="block text-xs font-medium text-slate-600 mb-1">
                  Sizing Mode
                </span>
                <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-md">
                  {(
                    [
                      { id: 'by-segments', label: 'By Segments (N)' },
                      { id: 'by-angle', label: 'By Angle / Pie' },
                    ] as Array<{ id: PieCutSizingMode; label: string }>
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => updatePieCut({ sizingMode: m.id })}
                      className={`py-1 text-[11px] font-medium rounded cursor-pointer whitespace-nowrap ${
                        pieCfg.sizingMode === m.id
                          ? 'bg-white text-slate-900 shadow-xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-[11px] font-medium text-slate-500 mb-1">
                  Common 90° Pie Cut Presets
                </span>
                <div className="grid grid-cols-4 gap-1">
                  {(
                    [
                      { label: '6×15°', segs: 6, ang: 15, title: '6 pies × 15° (±7.5° saw)' },
                      { label: '5×18°', segs: 5, ang: 18, title: '5 pies × 18° (±9.0° saw)' },
                      { label: '10×9°', segs: 10, ang: 9, title: '10 pies × 9° (±4.5° saw)' },
                      { label: '4×22.5°', segs: 4, ang: 22.5, title: '4 pies × 22.5° (±11.25° saw)' },
                    ] as const
                  ).map((pr) => {
                    const active =
                      pieCfg.sizingMode === 'by-segments'
                        ? pieCfg.segmentsPerBend === pr.segs
                        : Math.abs(pieCfg.targetAnglePerSegmentDeg - pr.ang) < 0.1;
                    return (
                      <button
                        key={pr.label}
                        type="button"
                        title={pr.title}
                        onClick={() =>
                          updatePieCut({
                            segmentsPerBend: pr.segs,
                            targetAnglePerSegmentDeg: pr.ang,
                          })
                        }
                        className={`px-1 py-1 text-[10px] font-mono rounded border transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-blue-50 text-blue-700 border-blue-400 font-semibold'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        {pr.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {pieCfg.sizingMode === 'by-segments' ? (
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Segments / Bend
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={36}
                      step={1}
                      value={pieCfg.segmentsPerBend}
                      onChange={(e) =>
                        updatePieCut({
                          segmentsPerBend: Math.min(
                            36,
                            Math.max(1, Math.round(Number(e.target.value) || 6))
                          ),
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Angle / Pie (°)
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={45}
                      step={0.5}
                      value={pieCfg.targetAnglePerSegmentDeg}
                      onChange={(e) =>
                        updatePieCut({
                          targetAnglePerSegmentDeg: Math.min(
                            45,
                            Math.max(2, Number(e.target.value) || 15)
                          ),
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                    />
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-slate-600">
                      Pie CLR ({unit})
                    </label>
                    <span className="text-[11px] font-mono tabular-nums text-blue-600 font-semibold">
                      {result.clrOverDRatio.toFixed(2)}×D
                    </span>
                  </div>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.125 : 2}
                    min={input.outerDiameter * 0.55}
                    value={pieCfg.pieClr}
                    onChange={(e) => {
                      const minClr = Number((input.outerDiameter * 0.55).toFixed(dec));
                      updatePieCut({
                        pieClr: Math.max(minClr, Number(e.target.value) || minClr),
                      });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-600 mb-1">
                  Pie Cut Style
                </span>
                <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-md">
                  {(
                    [
                      { id: 'symmetrical', label: 'Symmetrical Pies' },
                      { id: 'lobster-back', label: 'Lobster-Back Ends' },
                    ] as Array<{ id: PieCutStyle; label: string }>
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => updatePieCut({ cutStyle: st.id })}
                      className={`py-1 text-[11px] font-medium rounded cursor-pointer whitespace-nowrap ${
                        pieCfg.cutStyle === st.id
                          ? 'bg-white text-slate-900 shadow-xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-slate-500 mt-1 leading-snug">
                  {pieCfg.cutStyle === 'symmetrical'
                    ? 'N identical double-mitered wedges (±φ° each end); flip tube 180° after every saw cut.'
                    : 'Square outer ends (2 half-slices + N−1 full slices) for flush square-cut butt welds to straight spools.'}
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-600">
                    Clocking Twist / Joint (°)
                  </label>
                  <span className="text-[10px] font-mono text-slate-500">
                    0° = planar bend
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={-90}
                    max={90}
                    step={5}
                    value={pieCfg.segmentTwistDeg}
                    onChange={(e) =>
                      updatePieCut({
                        segmentTwistDeg: Math.min(
                          90,
                          Math.max(-90, Number(e.target.value) || 0)
                        ),
                      })
                    }
                    className="w-20 px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                  <div className="flex-1 grid grid-cols-4 gap-1">
                    {[0, 15, -15, 30].map((tw) => (
                      <button
                        key={tw}
                        type="button"
                        onClick={() => updatePieCut({ segmentTwistDeg: tw })}
                        className={`py-1 text-[10px] font-mono rounded border cursor-pointer ${
                          Math.abs(pieCfg.segmentTwistDeg - tw) < 0.05
                            ? 'bg-blue-50 text-blue-700 border-blue-400 font-semibold'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {tw > 0 ? `+${tw}°` : `${tw}°`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Saw Kerf ({unit})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={unit === 'in' ? 0.01 : 0.2}
                    value={pieCfg.sawKerf}
                    onChange={(e) =>
                      updatePieCut({
                        sawKerf: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Weld Gap ({unit})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={unit === 'in' ? 0.01 : 0.2}
                    value={pieCfg.weldGap}
                    onChange={(e) =>
                      updatePieCut({
                        weldGap: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-medium text-slate-500">
                    Cut Tool Kerf Presets
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-slate-400">
                    {pieCfg.sawKerf.toFixed(unit === 'in' ? 3 : 1)} {unit}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {SAW_KERF_PRESETS.map((preset) => {
                    const targetVal = unit === 'in' ? preset.kerfIn : preset.kerfMm;
                    const tol = unit === 'in' ? 0.002 : 0.05;
                    const active = Math.abs(pieCfg.sawKerf - targetVal) <= tol;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        title={unit === 'in' ? preset.descIn : preset.descMm}
                        onClick={() => updatePieCut({ sawKerf: targetVal })}
                        className={`px-1 py-1 text-[10px] font-medium rounded border transition-colors cursor-pointer truncate ${
                          active
                            ? 'bg-blue-50 text-blue-700 border-blue-400 font-semibold'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        {unit === 'in' ? preset.labelIn : preset.labelMm}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* LRA Multi-Bend Chain */}
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                LRA Bend Sequence ({input.bends.length})
              </h2>
              <button
                type="button"
                onClick={addBend}
                className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Bend
              </button>
            </div>

            <div className="space-y-2">
              {input.bends.map((b, idx) => (
                <div
                  key={b.id}
                  className="p-2.5 bg-slate-50 border border-slate-200 rounded-md space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-semibold text-slate-700">
                      Bend #{idx + 1}
                    </span>
                    {input.bends.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeBend(idx)}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className={`grid gap-1.5 ${fabMethod === 'pie-cut' ? 'grid-cols-4' : 'grid-cols-3'}`}>
                    <div>
                      <label className="block text-[10px] text-slate-500">L ({unit})</label>
                      <input
                        type="number"
                        min={0}
                        step={unit === 'in' ? 0.25 : 5}
                        value={b.straightBefore}
                        onChange={(e) =>
                          updateBend(idx, {
                            straightBefore: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full px-1.5 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500">Rot (°)</label>
                      <input
                        type="number"
                        step={15}
                        value={b.rotationDeg}
                        onChange={(e) =>
                          updateBend(idx, { rotationDeg: Number(e.target.value) || 0 })
                        }
                        className="w-full px-1.5 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500">Angle (°)</label>
                      <input
                        type="number"
                        min={1}
                        max={180}
                        step={1}
                        value={b.bendAngle}
                        onChange={(e) =>
                          updateBend(idx, {
                            bendAngle: Math.min(180, Math.max(1, Number(e.target.value) || 90)),
                          })
                        }
                        className="w-full px-1.5 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded"
                      />
                    </div>
                    {fabMethod === 'pie-cut' && (
                      <div>
                        <label className="block text-[10px] text-slate-500">Segs</label>
                        <input
                          type="number"
                          min={1}
                          max={36}
                          step={1}
                          placeholder="Auto"
                          value={b.pieSegmentsOverride ?? ''}
                          onChange={(e) => {
                            const raw = e.target.value.trim();
                            updateBend(idx, {
                              pieSegmentsOverride:
                                raw === ''
                                  ? undefined
                                  : Math.min(36, Math.max(1, Math.round(Number(raw) || 1))),
                            });
                          }}
                          className="w-full px-1.5 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded"
                        />
                      </div>
                    )}
                  </div>
                </div>
              ))}

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Trailing Straight ({unit})
                </label>
                <input
                  type="number"
                  min={0}
                  step={unit === 'in' ? 0.25 : 5}
                  value={input.trailingStraight}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      trailingStraight: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
            </div>
          </div>

          {fabMethod === 'rotary-draw' && (
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                  Fixed-Stock / Bend-in-Middle
                </h2>
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fixedStockCfg.enabled}
                    onChange={(e) =>
                      updateFixedStock({ enabled: e.target.checked })
                    }
                    className="accent-blue-600 rounded"
                  />
                  Enable
                </label>
              </div>

              {fixedStockCfg.enabled && (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Pre-Cut Stock Length ({unit})
                    </label>
                    <input
                      type="number"
                      min={1}
                      step={unit === 'in' ? 0.5 : 10}
                      value={fixedStockCfg.stockLength}
                      onChange={(e) =>
                        updateFixedStock({
                          stockLength: Math.max(1, Number(e.target.value) || 500),
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-md">
                    {(
                      [
                        { id: 'center', label: 'Center in Stock' },
                        { id: 'anchor-left', label: 'Anchor Left' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => updateFixedStock({ mode: m.id })}
                        className={`py-1 text-[11px] font-medium rounded cursor-pointer ${
                          fixedStockCfg.mode === m.id
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {fixedStockCfg.mode === 'anchor-left' && (
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Left End Straight ({unit})
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={unit === 'in' ? 0.25 : 5}
                        value={fixedStockCfg.leftLegTarget}
                        onChange={(e) =>
                          updateFixedStock({
                            leftLegTarget: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                      />
                    </div>
                  )}

                  {result.fixedStockResult && result.fixedStockResult.fitsStock && (
                    <button
                      type="button"
                      onClick={() => {
                        const fs = result.fixedStockResult;
                        if (!fs || input.bends.length === 0) return;
                        onChange({
                          ...input,
                          bends: input.bends.map((b, i) =>
                            i === 0
                              ? { ...b, straightBefore: Number(fs.leftLeg.toFixed(dec)) }
                              : b
                          ),
                          trailingStraight: Number(fs.rightLeg.toFixed(dec)),
                        });
                      }}
                      className="w-full py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer"
                    >
                      Apply Legs to 3D Sequence
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </aside>

        {/* Main Viewport & Telemetry */}
        <section className="lg:col-span-8 xl:col-span-9 space-y-5">
          {/* Sub-view switcher */}
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTubeSubView('simulation')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  activeTubeSubView === 'simulation'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                3D Bending Simulation &amp; Cut Sequence
              </button>
              <button
                type="button"
                onClick={() => setActiveTubeSubView('rotary-die')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  activeTubeSubView === 'rotary-die'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                Rotary Die, Mandrel &amp; Springback Hub
              </button>
            </div>
            {activeTubeSubView === 'rotary-die' && (
              <span className="text-[11px] text-slate-500 font-mono hidden sm:inline">
                Active CLR: {toMm(input.centerlineRadius).toFixed(1)} mm ({result.clrOverDRatio.toFixed(2)}×D)
              </span>
            )}
          </div>

          {activeTubeSubView === 'rotary-die' ? (
            <RotaryDieSpringbackWorkspace
              unit={unit}
              tubeOdMm={toMm(input.outerDiameter)}
              wallThicknessMm={toMm(input.wallThickness)}
              centerlineRadiusMm={toMm(input.centerlineRadius)}
              materialId={input.materialId}
              calibratedScale={input.springbackScale ?? 1.0}
              slackOffsetDeg={input.baseSpringbackOffsetDeg ?? 0}
              activeProfileId={input.toolingProfileId}
              toolingProfiles={toolingProfiles}
              onApplyProfile={handleApplyExternalProfile}
              onSaveProfile={handleSaveExternalProfile}
              onDeleteProfile={deleteToolingProfile}
              onUpdateCalibration={(scale, slack) =>
                onChange({
                  ...input,
                  springbackScale: scale,
                  baseSpringbackOffsetDeg: slack,
                })
              }
            />
          ) : (
            <>
              {/* KPI Strip */}
          {fabMethod === 'preformed-weld' && plan ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Total Centerline
                </div>
                <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900">
                  {result.totalCutLength.toFixed(dec)}
                  <span className="text-xs font-normal text-slate-400 ml-1">{unit}</span>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Bend Stock Qty
                </div>
                <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-blue-600">
                  {plan.stockUnitsNeeded}
                  <span className="text-xs font-normal text-slate-500 ml-1">
                    × {plan.stockAngleDeg}°
                  </span>
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-500">
                  {plan.wastePct.toFixed(1)}% offcut
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Straight Spools
                </div>
                <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900">
                  {plan.totalStraightCutLength.toFixed(dec)}
                  <span className="text-xs font-normal text-slate-400 ml-1">{unit}</span>
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-500">
                  {plan.straightCuts.filter((s) => s.cutLength > 0).length} cut pieces
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Butt-Weld Joints
                </div>
                <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-orange-600">
                  {plan.totalWeldJoints}
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-500">
                  Root gap {plan.weldGap.toFixed(dec)} {unit}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Bend Saw Cuts
                </div>
                <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900">
                  {plan.totalSawCuts}
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-500">
                  Kerf {plan.sawKerf.toFixed(dec)} {unit}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Stock CLR
                </div>
                <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900">
                  {plan.stockClr.toFixed(dec)}
                  <span className="text-xs font-normal text-slate-400 ml-1">{unit}</span>
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-500">
                  {result.clrOverDRatio.toFixed(2)}×D
                </div>
              </div>
            </div>
          ) : fabMethod === 'pie-cut' && piePlan ? (
            (() => {
              const primaryPie =
                piePlan.bends[Math.min(selectedPieBendIdx, Math.max(0, piePlan.bends.length - 1))] ??
                piePlan.bends[0];
              return (
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
                  <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                    <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                      Total Pie Slices
                    </div>
                    <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-blue-600">
                      {piePlan.totalPiePieces}
                      <span className="text-xs font-normal text-slate-500 ml-1">pcs</span>
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-500">
                      {piePlan.bends.length} bend{piePlan.bends.length === 1 ? '' : 's'} ·{' '}
                      {piePlan.cutStyle === 'lobster-back' ? 'Lobster-back' : 'Symmetrical'}
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                    <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                      Angle / Segment
                    </div>
                    <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900">
                      {primaryPie ? primaryPie.anglePerSegmentDeg.toFixed(1) : '0.0'}°
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-blue-700 font-medium">
                      Saw miter ±{primaryPie ? primaryPie.sawMiterAngleDeg.toFixed(2) : '0.00'}°
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                    <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                      Cut &amp; Joint Rot
                    </div>
                    <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900">
                      180°
                      <span className="text-xs font-normal text-slate-500 ml-1">flip</span>
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-500">
                      {primaryPie && Math.abs(primaryPie.segmentTwistDeg) > 0.01
                        ? `Twist ${primaryPie.segmentTwistDeg > 0 ? '+' : ''}${primaryPie.segmentTwistDeg.toFixed(1)}°/jt`
                        : `Plane rot ${primaryPie ? primaryPie.planeRotationDeg.toFixed(0) : 0}°`}
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                    <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                      Raw Tube Stock
                    </div>
                    <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900">
                      {piePlan.totalRawTubeLength.toFixed(dec)}
                      <span className="text-xs font-normal text-slate-400 ml-1">{unit}</span>
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-500">
                      Pies {piePlan.totalPieStockLength.toFixed(dec)} {unit}
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                    <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                      Miter Weld Seams
                    </div>
                    <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-orange-600">
                      {piePlan.totalWeldJoints}
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-500">
                      {piePlan.totalSawCuts} cuts · {piePlan.totalWeldLength.toFixed(unit === 'in' ? 1 : 0)} {unit} bead
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                    <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                      Pie Cut CLR
                    </div>
                    <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900">
                      {piePlan.pieClr.toFixed(dec)}
                      <span className="text-xs font-normal text-slate-400 ml-1">{unit}</span>
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-emerald-700">
                      {result.clrOverDRatio.toFixed(2)}×D · 0% thinning
                    </div>
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Total Cut Length
                </div>
                <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900">
                  {result.totalCutLength.toFixed(dec)}
                  <span className="text-xs font-normal text-slate-400 ml-1">{unit}</span>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Total Bend Gain
                </div>
                <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-blue-600">
                  {result.totalGain.toFixed(dec)}
                  <span className="text-xs font-normal text-slate-400 ml-1">{unit}</span>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Outer Thinning
                </div>
                <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900">
                  {result.outerWallThinningPct.toFixed(1)}
                  <span className="text-xs font-normal text-slate-400 ml-1">%</span>
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-500">
                  Min wall {result.minOuterWallThickness.toFixed(dec)} {unit}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Outer Elongation
                </div>
                <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-amber-600">
                  {result.outerFiberElongationPct.toFixed(1)}
                  <span className="text-xs font-normal text-slate-400 ml-1">%</span>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Est. Ovalization
                </div>
                <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900">
                  {result.estimatedOvalizationPct.toFixed(1)}
                  <span className="text-xs font-normal text-slate-400 ml-1">%</span>
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-500">
                  D/t={result.dOverTRatio.toFixed(1)} · {result.clrOverDRatio.toFixed(2)}D
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Wrinkle Risk
                </div>
                <div
                  className={`mt-1 text-lg font-mono font-semibold uppercase ${
                    result.wrinkleRisk === 'high'
                      ? 'text-rose-600'
                      : result.wrinkleRisk === 'moderate'
                        ? 'text-amber-600'
                        : 'text-emerald-600'
                  }`}
                >
                  {result.wrinkleRisk}
                </div>
                <div className="text-[11px] font-mono text-slate-500">
                  Mandrel: {input.mandrelType}
                </div>
              </div>
            </div>
          )}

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

          {/* 3D Routing Preview + Wall Mechanics */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-50 border-b border-slate-200">
                <span className="text-xs font-semibold text-slate-800 whitespace-nowrap">
                  3D Tube Routing Preview (Drag to Orbit)
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {/* Quick Camera Presets */}
                  <div className="flex items-center bg-white border border-slate-300 rounded overflow-hidden">
                    {(
                      [
                        { label: 'Iso', yaw: 35, pitch: 25 },
                        { label: 'Top', yaw: 0, pitch: 88 },
                        { label: 'Front', yaw: 0, pitch: 0 },
                        { label: 'Side', yaw: 90, pitch: 0 },
                      ] as const
                    ).map((v) => (
                      <button
                        key={v.label}
                        type="button"
                        onClick={() => {
                          setOrbitYaw(v.yaw);
                          setOrbitPitch(v.pitch);
                        }}
                        className="px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 border-r last:border-r-0 border-slate-200 cursor-pointer whitespace-nowrap"
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>

                  {/* Render Mode Switcher */}
                  <div className="flex items-center bg-white border border-slate-300 rounded overflow-hidden">
                    {(
                      [
                        { id: 'solid', label: 'Solid' },
                        { id: 'xray', label: 'X-Ray' },
                        { id: 'wire', label: 'Wire' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setRenderMode(m.id)}
                        className={`px-2 py-0.5 text-[11px] font-medium border-r last:border-r-0 border-slate-200 cursor-pointer whitespace-nowrap ${
                          renderMode === m.id
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {/* Centerline Overlay Toggle */}
                  <button
                    type="button"
                    onClick={() => setShowCenterline((s) => !s)}
                    className={`px-2 py-0.5 text-[11px] font-mono rounded border cursor-pointer whitespace-nowrap ${
                      showCenterline
                        ? 'bg-sky-50 border-sky-300 text-sky-800 font-semibold'
                        : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    CL / SOB
                  </button>

                  {/* Zoom Controls */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.15).toFixed(2))))}
                      className="px-2 py-0.5 text-xs font-mono bg-white border border-slate-300 rounded hover:bg-slate-100 cursor-pointer"
                      aria-label="Zoom out"
                    >
                      −
                    </button>
                    <span className="text-[11px] font-mono tabular-nums text-slate-600 min-w-[36px] text-center">
                      {Math.round(zoom * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.min(2.8, Number((z + 0.15).toFixed(2))))}
                      className="px-2 py-0.5 text-xs font-mono bg-white border border-slate-300 rounded hover:bg-slate-100 cursor-pointer"
                      aria-label="Zoom in"
                    >
                      +
                    </button>
                  </div>

                  {/* Export JPEG (Model-only visual capture) */}
                  <button
                    type="button"
                    onClick={() => {
                      if (!canvasRef.current) return;
                      renderCanvasRef.current?.(true);
                      const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.95);
                      renderCanvasRef.current?.(false);
                      const a = document.createElement('a');
                      a.href = dataUrl;
                      a.download = `FormMet-Tube-${input.materialId || 'Routing'}-Model.jpg`;
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                    }}
                    className="flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-sky-700 bg-sky-50 border border-sky-300 rounded hover:bg-sky-100 cursor-pointer whitespace-nowrap shadow-xs"
                    title="Export 3D Tube Model image as JPEG (Model representation only, no text/specs)"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Export JPEG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const mmScale = unit === 'in' ? 25.4 : 1;
                      const cutMm = result.totalCutLength * mmScale;
                      const mat = MATERIAL_DATABASE.find((m) => m.id === input.materialId);
                      pushTubeCutsToStockOptimizer(
                        [
                          {
                            label: `Bent Tube (${input.bends.length} bends, ${mat?.grade || input.materialId})`,
                            lengthMm: cutMm,
                            qty: 1,
                          },
                        ],
                        {
                          tubeOdMm: Number((input.outerDiameter * mmScale).toFixed(2)),
                          tubeWallMm: Number((input.wallThickness * mmScale).toFixed(2)),
                          materialName: mat ? `${mat.name} (${mat.grade})` : input.materialId,
                          clrMm: Number((input.centerlineRadius * mmScale).toFixed(1)),
                        }
                      );
                      setBridgeFlash('stock');
                      setTimeout(() => setBridgeFlash('idle'), 2200);
                    }}
                    className="flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-blue-800 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 cursor-pointer whitespace-nowrap"
                    title="Push total cut length into Ref 26 1D Stock Cut-List Optimizer"
                  >
                    <Scissors className="w-3.5 h-3.5 text-blue-600" />
                    <span>{bridgeFlash === 'stock' ? 'Pushed to Stock!' : 'Push to Stock'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const mmScale = unit === 'in' ? 25.4 : 1;
                      const cutM = (result.totalCutLength * mmScale) / 1000;
                      const odMm = input.outerDiameter * mmScale;
                      const wallMm = input.wallThickness * mmScale;
                      const idMm = Math.max(0, odMm - 2 * wallMm);
                      const mat = MATERIAL_DATABASE.find((m) => m.id === input.materialId);
                      const density = mat?.densityKgM3 ?? 7850;
                      const massKg = (((Math.PI / 4) * (odMm * odMm - idMm * idMm)) / 1_000_000) * density * cutM;
                      pushQuoteItemsToEstimator([
                        {
                          category: 'tube-stock',
                          description: `${odMm.toFixed(1)}×${wallMm.toFixed(2)}mm ${mat?.grade || input.materialId} Bent Tube (${cutM.toFixed(2)}m, ${input.bends.length} bends)`,
                          qty: 1,
                          unitLabel: 'pc',
                          unitCost: Math.max(25, Math.round(massKg * 14 + input.bends.length * 8)),
                          unitWeightKg: Number(massKg.toFixed(2)),
                        },
                      ]);
                      setBridgeFlash('quote');
                      setTimeout(() => setBridgeFlash('idle'), 2200);
                    }}
                    className="flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
                    title="Add bent tube piece to Ref 30 Job Quote BOM"
                  >
                    <FilePlus2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{bridgeFlash === 'quote' ? 'Added to Quote!' : 'Add to Quote'}</span>
                  </button>
                  {bridgeFlash === 'stock' && onOpenStockOptimizer && (
                    <button
                      type="button"
                      onClick={onOpenStockOptimizer}
                      className="flex items-center gap-0.5 px-1.5 py-0.5 text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
                    >
                      Open Cut-List
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  )}
                  {bridgeFlash === 'quote' && onOpenJobQuote && (
                    <button
                      type="button"
                      onClick={onOpenJobQuote}
                      className="flex items-center gap-0.5 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer whitespace-nowrap"
                    >
                      Open Quote
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              <div className="relative bg-[#0B1120] select-none">
                <canvas
                  ref={canvasRef}
                  className="w-full h-[340px] block cursor-grab active:cursor-grabbing touch-none"
                  onDoubleClick={() => {
                    setOrbitYaw(35);
                    setOrbitPitch(25);
                    setZoom(1.0);
                  }}
                  onPointerDown={(e) => {
                    (e.target as HTMLElement).setPointerCapture(e.pointerId);
                    setDragging({
                      x: e.clientX,
                      y: e.clientY,
                      yaw: orbitYaw,
                      pitch: orbitPitch,
                    });
                  }}
                  onPointerMove={(e) => {
                    if (!dragging) return;
                    setOrbitYaw(dragging.yaw + (e.clientX - dragging.x) * 0.55);
                    setOrbitPitch(
                      Math.max(-89, Math.min(89, dragging.pitch + (e.clientY - dragging.y) * 0.55))
                    );
                  }}
                  onPointerUp={() => setDragging(null)}
                />
                <div className="px-4 py-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                  <span className="flex flex-wrap items-center gap-3">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 bg-emerald-500 inline-block" /> Zero End (0.0 {unit})
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 bg-amber-500 inline-block" /> Cut End
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 bg-blue-500 inline-block" />{' '}
                      {fabMethod === 'preformed-weld'
                        ? 'Pre-Formed Bend'
                        : fabMethod === 'pie-cut'
                          ? 'Pie-Cut Bend'
                          : 'Bend Zone'}
                    </span>
                    {(fabMethod === 'preformed-weld' || fabMethod === 'pie-cut') && (
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 bg-orange-500 inline-block" />{' '}
                        {fabMethod === 'pie-cut' ? 'Miter Weld Seam' : 'Butt-Weld Seam'}
                      </span>
                    )}
                  </span>
                  <span className="tabular-nums">
                    Yaw {orbitYaw.toFixed(0)}° · Pitch {orbitPitch.toFixed(0)}° ·{' '}
                    {input.shape === 'rectangular'
                      ? `${input.outerDiameter}×${input.widthPerp}×${input.wallThickness} ${unit}`
                      : `${input.outerDiameter} ${input.shape === 'round' ? 'OD' : 'Sq'} × ${input.wallThickness} ${unit}`}
                  </span>
                </div>
              </div>
            </div>

            {/* Wall Deformation OR Pre-Formed Stock Nesting Diagram */}
            {fabMethod === 'preformed-weld' && plan ? (
              <div className="xl:col-span-4 bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                      Stock Nesting &amp; Cut Arc
                    </h3>
                    {plan.stockUnits.length > 1 && (
                      <div className="flex items-center gap-1">
                        {plan.stockUnits.map((u) => {
                          const active =
                            Math.min(selectedStockUnit, plan.stockUnits.length) === u.unitIndex;
                          return (
                            <button
                              key={u.unitIndex}
                              type="button"
                              onClick={() => setSelectedStockUnit(u.unitIndex)}
                              className={`px-1.5 py-0.5 text-[10px] font-mono rounded border cursor-pointer ${
                                active
                                  ? 'bg-blue-600 text-white border-blue-600'
                                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              #{u.unitIndex}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Mark saw cuts along the <strong className="text-slate-700">Extrados</strong> (outer arc) and{' '}
                    <strong className="text-slate-700">Intrados</strong> (inner arc).
                  </p>
                </div>

                {(() => {
                  const unitIdx = Math.min(selectedStockUnit, plan.stockUnits.length);
                  const activeCuts = plan.bendCuts.filter((c) => c.stockUnitIndex === unitIdx);
                  const activeUnit = plan.stockUnits.find((u) => u.unitIndex === unitIdx);
                  const sweepTotal = plan.stockAngleDeg;
                  const cx = 110;
                  const cy = sweepTotal > 200 ? 92 : 132;
                  const rMid = sweepTotal > 200 ? 52 : 68;
                  const rOut = rMid + 14;
                  const rIn = rMid - 14;
                  const toRad = (deg: number) => ((deg - 180) * Math.PI) / 180;
                  const arcPath = (a0: number, a1: number, r1: number, r2: number) => {
                    const t0 = toRad(a0);
                    const t1 = toRad(a1);
                    const large = a1 - a0 > 180 ? 1 : 0;
                    const x0o = cx + r2 * Math.cos(t0);
                    const y0o = cy + r2 * Math.sin(t0);
                    const x1o = cx + r2 * Math.cos(t1);
                    const y1o = cy + r2 * Math.sin(t1);
                    const x1i = cx + r1 * Math.cos(t1);
                    const y1i = cy + r1 * Math.sin(t1);
                    const x0i = cx + r1 * Math.cos(t0);
                    const y0i = cy + r1 * Math.sin(t0);
                    return `M ${x0o.toFixed(2)} ${y0o.toFixed(2)} A ${r2} ${r2} 0 ${large} 1 ${x1o.toFixed(2)} ${y1o.toFixed(2)} L ${x1i.toFixed(2)} ${y1i.toFixed(2)} A ${r1} ${r1} 0 ${large} 0 ${x0i.toFixed(2)} ${y0i.toFixed(2)} Z`;
                  };
                  const palette = ['#2563EB', '#0EA5E9', '#0D9488', '#6366F1'];

                  return (
                    <svg viewBox="0 0 220 175" className="w-full h-44">
                      {sweepTotal >= 359.5 ? (
                        <>
                          <circle cx={cx} cy={cy} r={rOut} fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="1" />
                          <circle cx={cx} cy={cy} r={rIn} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
                        </>
                      ) : (
                        <path
                          d={arcPath(0, sweepTotal, rIn, rOut)}
                          fill="#F1F5F9"
                          stroke="#CBD5E1"
                          strokeWidth="1.2"
                          strokeDasharray="3,2"
                        />
                      )}
                      {activeCuts.map((c, idx) => {
                        const midDeg = (c.stockStartDeg + c.stockEndDeg) * 0.5;
                        const mt = toRad(midDeg);
                        const lx = cx + rMid * Math.cos(mt);
                        const ly = cy + rMid * Math.sin(mt);
                        const label =
                          c.subIndex > 1
                            ? `B${c.bendIndex + 1}.${c.subIndex}`
                            : `B${c.bendIndex + 1}`;
                        return (
                          <g key={`${c.bendIndex}-${c.subIndex}`}>
                            <path
                              d={arcPath(c.stockStartDeg, c.stockEndDeg, rIn, rOut)}
                              fill={palette[idx % palette.length]}
                              fillOpacity="0.88"
                              stroke="#FFFFFF"
                              strokeWidth="1.2"
                            />
                            {c.bendAngleDeg >= 16 && (
                              <text
                                x={lx}
                                y={ly + 3}
                                textAnchor="middle"
                                fontSize="9"
                                fontWeight="600"
                                fontFamily="IBM Plex Mono, monospace"
                                fill="#FFFFFF"
                              >
                                {label}
                              </text>
                            )}
                          </g>
                        );
                      })}
                      <text
                        x="110"
                        y="165"
                        textAnchor="middle"
                        fontSize="9.5"
                        fontFamily="IBM Plex Mono, monospace"
                        fill="#475569"
                      >
                        Stock #{unitIdx}: {activeUnit?.usedAngleDeg.toFixed(0) ?? 0}° used /{' '}
                        {activeUnit?.remainingAngleDeg.toFixed(0) ?? 0}° offcut
                      </text>
                    </svg>
                  );
                })()}

                <div className="border-t border-slate-200 pt-3 grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">Total Bend Arc</div>
                    <div className="font-semibold text-slate-900">
                      {plan.totalBendArcLength.toFixed(dec)} {unit}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">Stock Sweep</div>
                    <div className="font-semibold text-slate-900">
                      {plan.stockUnitsNeeded} × {plan.stockAngleDeg}°
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">Extrados Radius</div>
                    <div className="font-semibold text-blue-700">
                      {(plan.stockClr + input.outerDiameter * 0.5).toFixed(dec)} {unit}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">Intrados Radius</div>
                    <div className="font-semibold text-slate-900">
                      {Math.max(0.1, plan.stockClr - input.outerDiameter * 0.5).toFixed(dec)} {unit}
                    </div>
                  </div>
                </div>
              </div>
            ) : fabMethod === 'pie-cut' && piePlan && piePlan.bends.length > 0 ? (
              (() => {
                const safeIdx = Math.min(selectedPieBendIdx, piePlan.bends.length - 1);
                const bp = piePlan.bends[safeIdx];
                const N = bp.segmentCount;
                const phiRad = (bp.sawMiterAngleDeg * Math.PI) / 180;

                // Top fan geometry: polygonal mitered wedges forming the bend arc
                const fanCx = 120;
                const fanCy = 98;
                const fanRMid = 54;
                const halfTube = Math.min(18, Math.max(9, (input.outerDiameter / Math.max(1, bp.clr)) * fanRMid * 0.5));
                const fanROut = fanRMid + halfTube;
                const fanRIn = Math.max(12, fanRMid - halfTube);
                const totalDeg = Math.min(180, bp.bendAngleDeg);
                const startFanDeg = -90 - totalDeg * 0.5;

                // Build wedge angular intervals (lobster-back has half-slices on ends)
                const wedgeSpans: Array<{ a0: number; a1: number; isHalf: boolean }> = [];
                if (piePlan.cutStyle === 'lobster-back') {
                  const halfA = bp.anglePerSegmentDeg * 0.5;
                  let cur = startFanDeg;
                  wedgeSpans.push({ a0: cur, a1: cur + halfA, isHalf: true });
                  cur += halfA;
                  for (let i = 0; i < N - 1; i++) {
                    wedgeSpans.push({ a0: cur, a1: cur + bp.anglePerSegmentDeg, isHalf: false });
                    cur += bp.anglePerSegmentDeg;
                  }
                  wedgeSpans.push({ a0: cur, a1: cur + halfA, isHalf: true });
                } else {
                  let cur = startFanDeg;
                  for (let i = 0; i < N; i++) {
                    wedgeSpans.push({ a0: cur, a1: cur + bp.anglePerSegmentDeg, isHalf: false });
                    cur += bp.anglePerSegmentDeg;
                  }
                }

                // Bottom saw-cutting layout strip (head-to-tail alternating trapezoids on straight tube)
                const stripCount = Math.min(6, bp.pieceCount);
                const stripX0 = 16;
                const stripW = 208;
                const stripYTop = 136;
                const stripH = 26;
                const cellW = stripW / stripCount;
                const slantPx = Math.min(cellW * 0.34, Math.tan(phiRad) * stripH * 0.65);

                return (
                  <div className="xl:col-span-4 bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                          Pie Slice &amp; Saw Layout
                        </h3>
                        {piePlan.bends.length > 1 && (
                          <div className="flex items-center gap-1">
                            {piePlan.bends.map((bItem, i) => (
                              <button
                                key={bItem.bendIndex}
                                type="button"
                                onClick={() => setSelectedPieBendIdx(i)}
                                className={`px-1.5 py-0.5 text-[10px] font-mono rounded border cursor-pointer ${
                                  safeIdx === i
                                    ? 'bg-blue-600 text-white border-blue-600'
                                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                B{bItem.bendIndex + 1}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Set saw to <strong className="text-slate-800">±{bp.sawMiterAngleDeg.toFixed(2)}°</strong> from square and{' '}
                        <strong className="text-slate-800">flip tube 180°</strong> between cuts.
                      </p>
                    </div>

                    <svg viewBox="0 0 240 190" className="w-full h-48">
                      {/* Top: Assembled Pie-Cut Arc */}
                      {wedgeSpans.map((ws, i) => {
                        const r0 = (ws.a0 * Math.PI) / 180;
                        const r1 = (ws.a1 * Math.PI) / 180;
                        const p0o = `${(fanCx + fanROut * Math.cos(r0)).toFixed(1)},${(fanCy + fanROut * Math.sin(r0)).toFixed(1)}`;
                        const p1o = `${(fanCx + fanROut * Math.cos(r1)).toFixed(1)},${(fanCy + fanROut * Math.sin(r1)).toFixed(1)}`;
                        const p1i = `${(fanCx + fanRIn * Math.cos(r1)).toFixed(1)},${(fanCy + fanRIn * Math.sin(r1)).toFixed(1)}`;
                        const p0i = `${(fanCx + fanRIn * Math.cos(r0)).toFixed(1)},${(fanCy + fanRIn * Math.sin(r0)).toFixed(1)}`;
                        const fill = ws.isHalf
                          ? '#0D9488'
                          : i % 2 === 0
                            ? '#2563EB'
                            : '#38BDF8';
                        return (
                          <polygon
                            key={i}
                            points={`${p0o} ${p1o} ${p1i} ${p0i}`}
                            fill={fill}
                            fillOpacity="0.88"
                            stroke="#F97316"
                            strokeWidth="1.2"
                          />
                        );
                      })}
                      {/* Centerline dashed arc */}
                      <circle
                        cx={fanCx}
                        cy={fanCy}
                        r={fanRMid}
                        fill="none"
                        stroke="#0F172A"
                        strokeOpacity="0.35"
                        strokeWidth="1"
                        strokeDasharray="3,2"
                      />
                      <text
                        x="120"
                        y="16"
                        textAnchor="middle"
                        fontSize="9.5"
                        fontWeight="600"
                        fontFamily="IBM Plex Mono, monospace"
                        fill="#1E3A8A"
                      >
                        B{bp.bendIndex + 1}: {bp.pieceCount} pcs × {bp.anglePerSegmentDeg.toFixed(1)}° ({bp.bendAngleDeg.toFixed(0)}° total)
                      </text>
                      <text
                        x="120"
                        y="112"
                        textAnchor="middle"
                        fontSize="8.5"
                        fontFamily="IBM Plex Mono, monospace"
                        fill="#64748B"
                      >
                        CLR {bp.clr.toFixed(dec)} {unit} · Saw ±{bp.sawMiterAngleDeg.toFixed(2)}°
                      </text>

                      {/* Divider */}
                      <line x1="12" y1="122" x2="228" y2="122" stroke="#E2E8F0" strokeWidth="1" />
                      <text
                        x="16"
                        y="132"
                        fontSize="8"
                        fontWeight="600"
                        fontFamily="IBM Plex Mono, monospace"
                        fill="#475569"
                      >
                        STRAIGHT TUBE SAW LAYOUT (FLIP 180° EACH CUT)
                      </text>

                      {/* Bottom: Head-to-Tail Straight Tube Cutting Strip */}
                      {Array.from({ length: stripCount }).map((_, idx) => {
                        const xL = stripX0 + idx * cellW;
                        const xR = xL + cellW;
                        // Alternating miter direction head-to-tail
                        const topLeft = idx === 0 ? xL + slantPx * 0.5 : xL + (idx % 2 === 0 ? slantPx : -slantPx);
                        const botLeft = idx === 0 ? xL - slantPx * 0.5 : xL + (idx % 2 === 0 ? -slantPx : slantPx);
                        const topRight = xR + (idx % 2 === 0 ? -slantPx : slantPx);
                        const botRight = xR + (idx % 2 === 0 ? slantPx : -slantPx);
                        return (
                          <g key={idx}>
                            <polygon
                              points={`${topLeft.toFixed(1)},${stripYTop} ${topRight.toFixed(1)},${stripYTop} ${botRight.toFixed(1)},${stripYTop + stripH} ${botLeft.toFixed(1)},${stripYTop + stripH}`}
                              fill={idx % 2 === 0 ? '#DBEAFE' : '#E0F2FE'}
                              stroke="#2563EB"
                              strokeWidth="1"
                            />
                            <text
                              x={(xL + xR) * 0.5}
                              y={stripYTop + stripH * 0.5 + 3}
                              textAnchor="middle"
                              fontSize="8.5"
                              fontWeight="600"
                              fontFamily="IBM Plex Mono, monospace"
                              fill="#1E40AF"
                            >
                              P{idx + 1}
                            </text>
                          </g>
                        );
                      })}
                      <text
                        x="120"
                        y="177"
                        textAnchor="middle"
                        fontSize="8.5"
                        fontFamily="IBM Plex Mono, monospace"
                        fill="#475569"
                      >
                        L_out {bp.outerLength.toFixed(dec)} · L_in {bp.innerLength.toFixed(dec)} {unit}
                        {bp.pieceCount > stripCount ? ` (showing ${stripCount}/${bp.pieceCount})` : ''}
                      </text>
                    </svg>

                    <div className="border-t border-slate-200 pt-3 grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
                      <div>
                        <div className="text-[10px] text-slate-500 uppercase">Long Side (L_out)</div>
                        <div className="font-semibold text-blue-700">
                          {bp.outerLength.toFixed(dec)} {unit}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500 uppercase">Short Side (L_in)</div>
                        <div className="font-semibold text-slate-900">
                          {bp.innerLength.toFixed(dec)} {unit}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500 uppercase">Centerline (L_cl)</div>
                        <div className="font-semibold text-slate-900">
                          {bp.centerlineLength.toFixed(dec)} {unit}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500 uppercase">Saw Miter / Flip</div>
                        <div className="font-semibold text-orange-600">
                          ±{bp.sawMiterAngleDeg.toFixed(2)}° · 180°
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="xl:col-span-4 bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                    Cross-Section Wall Deformation
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Extrados tension thins outer wall; intrados compression thickens inner wall and induces ovalization.
                  </p>
                </div>

                <svg viewBox="0 0 220 180" className="w-full h-44">
                  {/* Original circle reference */}
                  <circle
                    cx="110"
                    cy="90"
                    r="56"
                    fill="none"
                    stroke="#CBD5E1"
                    strokeWidth="1.5"
                    strokeDasharray="4,3"
                  />
                  {/* Deformed ellipse */}
                  {(() => {
                    const ov = Math.min(0.25, result.estimatedOvalizationPct / 100);
                    const rx = 56 * (1 + ov * 0.5);
                    const ry = 56 * (1 - ov * 0.5);
                    return (
                      <ellipse
                        cx="110"
                        cy="90"
                        rx={rx}
                        ry={ry}
                        fill="#EFF6FF"
                        stroke="#2563EB"
                        strokeWidth="3"
                      />
                    );
                  })()}
                  <line x1="35" y1="90" x2="185" y2="90" stroke="#94A3B8" strokeWidth="1" strokeDasharray="3,3" />
                  <text x="110" y="22" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#D97706">
                    EXTRADOS (THINS -{result.outerWallThinningPct.toFixed(1)}%)
                  </text>
                  <text x="110" y="168" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#0F172A">
                    INTRADOS (THICKENS +{result.innerWallThickeningPct.toFixed(1)}%)
                  </text>
                </svg>

                <div className="border-t border-slate-200 pt-3 grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">Outer Min Wall</div>
                    <div className="font-semibold text-slate-900">
                      {result.minOuterWallThickness.toFixed(dec)} {unit}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">Inner Max Wall</div>
                    <div className="font-semibold text-slate-900">
                      {result.maxInnerWallThickness.toFixed(dec)} {unit}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">Neutral Shift</div>
                    <div className="font-semibold text-slate-900">
                      {result.neutralAxisShift.toFixed(dec)} {unit}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">Total Arc</div>
                    <div className="font-semibold text-slate-900">
                      {result.totalArcLength.toFixed(dec)} {unit}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Shop Schedules */}
          {fabMethod === 'preformed-weld' && plan ? (
            <div className="space-y-5">
              {/* Pre-Formed Bend Cut & Tape-Mark Schedule */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Pre-Formed Bend Cut &amp; Tape-Mark Schedule
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Nested onto {plan.stockUnitsNeeded} × {plan.stockLabel} (saw kerf {plan.sawKerf.toFixed(dec)} {unit})
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => exportTubeRoutingPDF(input, result, unit)}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded cursor-pointer whitespace-nowrap"
                      title="Export scaled Fit-to-Page 2D orthographic routing drawing & schedule PDF"
                    >
                      <Printer className="w-3.5 h-3.5 text-amber-600" />
                      Fit PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => exportTubeCAD(input, result, unit, '2d', 'dxf')}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded cursor-pointer whitespace-nowrap"
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                      2D DXF
                    </button>
                    <button
                      type="button"
                      onClick={() => exportTubeCAD(input, result, unit, '2d', 'dwg')}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded cursor-pointer whitespace-nowrap"
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                      2D DWG
                    </button>
                    <button
                      type="button"
                      onClick={() => exportTubeCAD(input, result, unit, '2d', 'ai')}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded cursor-pointer whitespace-nowrap"
                      title="Export 1:1 layered Adobe Illustrator (.ai) orthographic routing"
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-orange-600" />
                      2D .AI
                    </button>
                    <button
                      type="button"
                      onClick={() => exportTubeCAD(input, result, unit, '3d', 'dxf')}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded cursor-pointer whitespace-nowrap"
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
                      3D DXF
                    </button>
                    <button
                      type="button"
                      onClick={() => exportTubeCAD(input, result, unit, '3d', 'dwg')}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
                      3D DWG
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void import('../utils/stepIgesExporter').then((m) =>
                          m.exportTubeStepIges(input, result, unit, 'step')
                        );
                      }}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded cursor-pointer whitespace-nowrap shrink-0"
                      title="Export native ISO 10303-21 STEP AP214 3D hollow tube solid (.step)"
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-teal-700" />
                      3D STEP
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void import('../utils/stepIgesExporter').then((m) =>
                          m.exportTubeStepIges(input, result, unit, 'iges')
                        );
                      }}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded cursor-pointer whitespace-nowrap shrink-0"
                      title="Export native IGES 5.3 3D NURBS hollow tube (.igs)"
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-cyan-700" />
                      3D IGES
                    </button>
                    <button
                      type="button"
                      onClick={() => exportTubeCSV(result, unit)}
                      className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded cursor-pointer whitespace-nowrap"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                      Export Cut List CSV
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Bend</th>
                        <th className="px-3 py-2.5 font-semibold text-center">Stock #</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Cut Angle</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Stock Sweep</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Extrados Arc ({unit})</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Intrados Arc ({unit})</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Extrados Marks ({unit})</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Chord ({unit})</th>
                        <th className="px-4 py-2.5 font-semibold text-right">Plane Rot</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                      {plan.bendCuts.map((c) => {
                        const label =
                          c.subIndex > 1
                            ? `B${c.bendIndex + 1}.${c.subIndex}`
                            : `B${c.bendIndex + 1}`;
                        return (
                          <tr key={`${c.bendIndex}-${c.subIndex}`} className="hover:bg-slate-50">
                            <td className="px-4 py-2.5 font-semibold text-slate-900">{label}</td>
                            <td className="px-3 py-2.5 text-center">
                              <span className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded font-semibold">
                                #{c.stockUnitIndex}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-right font-semibold text-slate-900">
                              {c.bendAngleDeg.toFixed(1)}°
                            </td>
                            <td className="px-3 py-2.5 text-right text-slate-600">
                              {c.stockStartDeg.toFixed(1)}°–{c.stockEndDeg.toFixed(1)}°
                            </td>
                            <td className="px-3 py-2.5 text-right font-semibold text-blue-700">
                              {c.extradosArc.toFixed(dec)}
                            </td>
                            <td className="px-3 py-2.5 text-right text-slate-700">
                              {c.intradosArc.toFixed(dec)}
                            </td>
                            <td className="px-3 py-2.5 text-right text-slate-900">
                              {c.extradosStartMark.toFixed(dec)} → {c.extradosEndMark.toFixed(dec)}
                            </td>
                            <td className="px-3 py-2.5 text-right text-slate-700">
                              {c.chordLength.toFixed(dec)}
                            </td>
                            <td className="px-4 py-2.5 text-right text-slate-700">
                              {c.rotationDeg.toFixed(1)}°
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Straight Tube Cut List & Weld Fit-Up */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Straight Tube Spools &amp; Butt-Weld Fit-Up ({plan.totalWeldJoints} Weld Joints)
                  </h3>
                  <span className="text-xs font-mono text-slate-500">
                    Root gap deducted: {plan.weldGap.toFixed(dec)} {unit} / weld end
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Spool</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Design Run ({unit})</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Saw Cut Length ({unit})</th>
                        <th className="px-3 py-2.5 font-semibold text-center">Weld Ends</th>
                        <th className="px-4 py-2.5 font-semibold">Assembly Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                      {plan.straightCuts.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-3 text-slate-500 font-sans">
                            No straight tube spools required — pre-formed elbows butt-weld directly together.
                          </td>
                        </tr>
                      ) : (
                        plan.straightCuts.map((s) => (
                          <tr key={s.id} className="hover:bg-slate-50">
                            <td className="px-4 py-2.5 font-semibold text-slate-900">{s.label}</td>
                            <td className="px-3 py-2.5 text-right text-slate-600">
                              {s.designLength.toFixed(dec)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-semibold text-blue-700">
                              {s.cutLength > 0 ? s.cutLength.toFixed(dec) : '—'}
                            </td>
                            <td className="px-3 py-2.5 text-center text-orange-600 font-semibold">
                              {s.weldEnds}
                            </td>
                            <td className="px-4 py-2.5 font-sans text-slate-600">{s.sourceNote}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : fabMethod === 'pie-cut' && piePlan ? (
            <div className="space-y-5">
              {/* Pie-Cut Bend & Saw Setup Schedule */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Pie-Cut Bend &amp; Saw Setup Schedule
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {piePlan.totalPiePieces} pie slices · {piePlan.totalSawCuts} saw cuts (kerf{' '}
                      {piePlan.sawKerf.toFixed(dec)} {unit}) · {piePlan.totalWeldJoints} TIG miter seams
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => exportTubeRoutingPDF(input, result, unit)}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded cursor-pointer whitespace-nowrap"
                      title="Export scaled Fit-to-Page 2D orthographic routing drawing & schedule PDF"
                    >
                      <Printer className="w-3.5 h-3.5 text-amber-600" />
                      Fit PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => exportTubeCAD(input, result, unit, '2d', 'dxf')}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded cursor-pointer whitespace-nowrap"
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                      2D DXF
                    </button>
                    <button
                      type="button"
                      onClick={() => exportTubeCAD(input, result, unit, '2d', 'dwg')}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded cursor-pointer whitespace-nowrap"
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                      2D DWG
                    </button>
                    <button
                      type="button"
                      onClick={() => exportTubeCAD(input, result, unit, '2d', 'ai')}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded cursor-pointer whitespace-nowrap"
                      title="Export 1:1 layered Adobe Illustrator (.ai) orthographic routing"
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-orange-600" />
                      2D .AI
                    </button>
                    <button
                      type="button"
                      onClick={() => exportTubeCAD(input, result, unit, '3d', 'dxf')}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded cursor-pointer whitespace-nowrap"
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
                      3D DXF
                    </button>
                    <button
                      type="button"
                      onClick={() => exportTubeCAD(input, result, unit, '3d', 'dwg')}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
                      3D DWG
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void import('../utils/stepIgesExporter').then((m) =>
                          m.exportTubeStepIges(input, result, unit, 'step')
                        );
                      }}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded cursor-pointer whitespace-nowrap shrink-0"
                      title="Export native ISO 10303-21 STEP AP214 3D hollow tube solid (.step)"
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-teal-700" />
                      3D STEP
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void import('../utils/stepIgesExporter').then((m) =>
                          m.exportTubeStepIges(input, result, unit, 'iges')
                        );
                      }}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded cursor-pointer whitespace-nowrap shrink-0"
                      title="Export native IGES 5.3 3D NURBS hollow tube (.igs)"
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-cyan-700" />
                      3D IGES
                    </button>
                    <button
                      type="button"
                      onClick={() => exportTubeCSV(result, unit)}
                      className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded cursor-pointer whitespace-nowrap"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                      Export Pie Cut CSV
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Bend</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Bend Angle</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Segments</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Angle / Seg</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Saw Miter (±φ)</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Saw Flip</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Plane Rot</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Twist / Jt</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Long L_out ({unit})</th>
                        <th className="px-3 py-2.5 font-semibold text-right">CL Len ({unit})</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Short L_in ({unit})</th>
                        <th className="px-4 py-2.5 font-semibold text-right">Stock ({unit})</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                      {piePlan.bends.map((bp) => (
                        <tr
                          key={bp.bendIndex}
                          onClick={() => setSelectedPieBendIdx(bp.bendIndex)}
                          className={`hover:bg-slate-50 cursor-pointer ${
                            selectedPieBendIdx === bp.bendIndex ? 'bg-blue-50/40' : ''
                          }`}
                        >
                          <td className="px-4 py-2.5 font-semibold text-slate-900">
                            B{bp.bendIndex + 1}
                          </td>
                          <td className="px-3 py-2.5 text-right font-semibold text-slate-900">
                            {bp.bendAngleDeg.toFixed(1)}°
                          </td>
                          <td className="px-3 py-2.5 text-right text-blue-700 font-semibold">
                            {bp.pieceCount}
                            {piePlan.cutStyle === 'lobster-back' ? ` (${bp.segmentCount}eq)` : ''}
                          </td>
                          <td className="px-3 py-2.5 text-right font-semibold text-slate-900">
                            {bp.anglePerSegmentDeg.toFixed(2)}°
                          </td>
                          <td className="px-3 py-2.5 text-right font-semibold text-orange-600">
                            ±{bp.sawMiterAngleDeg.toFixed(2)}°
                          </td>
                          <td className="px-3 py-2.5 text-right text-slate-700">
                            {bp.cutFlipRotationDeg.toFixed(0)}°
                          </td>
                          <td className="px-3 py-2.5 text-right text-slate-700">
                            {bp.planeRotationDeg.toFixed(1)}°
                          </td>
                          <td className="px-3 py-2.5 text-right text-slate-700">
                            {bp.segmentTwistDeg > 0
                              ? `+${bp.segmentTwistDeg.toFixed(1)}°`
                              : `${bp.segmentTwistDeg.toFixed(1)}°`}
                          </td>
                          <td className="px-3 py-2.5 text-right font-semibold text-blue-700">
                            {bp.outerLength.toFixed(dec)}
                          </td>
                          <td className="px-3 py-2.5 text-right text-slate-700">
                            {bp.centerlineLength.toFixed(dec)}
                          </td>
                          <td className="px-3 py-2.5 text-right text-slate-900">
                            {bp.innerLength.toFixed(dec)}
                          </td>
                          <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                            {bp.stockConsumedLength.toFixed(dec)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Piece-by-Piece Assembly & Clocking Rotation Sequence */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Piece-by-Piece Assembly &amp; Clocking Rotation Sequence ({piePlan.assemblyPieces.length} Pieces)
                  </h3>
                  <span className="text-xs font-mono text-slate-500">
                    Weld gap: {piePlan.weldGap.toFixed(dec)} {unit} · Total weld bead:{' '}
                    {piePlan.totalWeldLength.toFixed(unit === 'in' ? 2 : 1)} {unit}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">#</th>
                        <th className="px-3 py-2.5 font-semibold">Piece</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Start / End Miter</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Long L_out ({unit})</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Short L_in ({unit})</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Joint Rot (°)</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Cum. Clock (°)</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Tape Offset ({unit})</th>
                        <th className="px-4 py-2.5 font-semibold">Fit-Up Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                      {piePlan.assemblyPieces.map((piece) => (
                        <tr key={piece.seqNo} className="hover:bg-slate-50">
                          <td className="px-4 py-2 text-slate-500">{piece.seqNo}</td>
                          <td className="px-3 py-2 font-semibold text-slate-900">
                            {piece.pieceId}
                          </td>
                          <td className="px-3 py-2 text-right text-slate-700">
                            {piece.startCutAngleDeg.toFixed(2)}° / {piece.endCutAngleDeg.toFixed(2)}°
                          </td>
                          <td className="px-3 py-2 text-right font-semibold text-blue-700">
                            {piece.outerLength.toFixed(dec)}
                          </td>
                          <td className="px-3 py-2 text-right text-slate-700">
                            {piece.innerLength.toFixed(dec)}
                          </td>
                          <td className="px-3 py-2 text-right font-semibold text-orange-600">
                            {piece.assemblyRotationDeg > 0
                              ? `+${piece.assemblyRotationDeg.toFixed(1)}°`
                              : `${piece.assemblyRotationDeg.toFixed(1)}°`}
                          </td>
                          <td className="px-3 py-2 text-right text-slate-900">
                            {piece.cumulativeClockingDeg.toFixed(1)}°
                          </td>
                          <td className="px-3 py-2 text-right text-slate-700">
                            {Math.abs(piece.circumferentialOffset) > 0.001
                              ? `${piece.circumferentialOffset > 0 ? '+' : ''}${piece.circumferentialOffset.toFixed(dec)}`
                              : '0'}
                          </td>
                          <td className="px-4 py-2 font-sans text-slate-600">{piece.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {result.fixedStockResult && (
                <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        Fixed-Stock / Bend-in-the-Middle Reverse Fit
                      </h3>
                      <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                        Stock {result.fixedStockResult.stockLength.toFixed(dec)} {unit} · Core Bend Span{' '}
                        {result.fixedStockResult.coreSpan.toFixed(dec)} {unit} · Left Leg{' '}
                        {result.fixedStockResult.leftLeg.toFixed(dec)} {unit} · Right Leg{' '}
                        {result.fixedStockResult.rightLeg.toFixed(dec)} {unit}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-mono font-semibold rounded border ${
                        result.fixedStockResult.fitsStock &&
                        result.fixedStockResult.leftClampOk &&
                        result.fixedStockResult.rightClampOk
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {!result.fixedStockResult.fitsStock
                        ? `SHORT ${result.fixedStockResult.shortfall.toFixed(dec)} ${unit}`
                        : !result.fixedStockResult.leftClampOk ||
                            !result.fixedStockResult.rightClampOk
                          ? 'CLAMP GRIP WARNING'
                          : 'FITS STOCK'}
                    </span>
                  </div>

                  {/* Visual Stock Layout Bar */}
                  <div className="px-4 pt-3 pb-2 border-b border-slate-100">
                    <svg viewBox="0 0 700 58" className="w-full h-14">
                      {(() => {
                        const fs = result.fixedStockResult!;
                        const L = Math.max(1, fs.stockLength);
                        const x0 = 20;
                        const wBar = 660;
                        const sx = (pos: number) =>
                          x0 + Math.min(1, Math.max(0, pos / L)) * wBar;
                        return (
                          <g>
                            <rect
                              x={x0}
                              y={18}
                              width={wBar}
                              height={16}
                              rx={2}
                              fill="#F1F5F9"
                              stroke="#94A3B8"
                              strokeWidth={1}
                            />
                            {fs.marks.map((m) => {
                              const xA = sx(m.sobFromLeft);
                              const xB = sx(m.eobFromLeft);
                              return (
                                <g key={m.index}>
                                  <rect
                                    x={xA}
                                    y={18}
                                    width={Math.max(4, xB - xA)}
                                    height={16}
                                    fill="#2563EB"
                                    fillOpacity={0.85}
                                  />
                                  <text
                                    x={(xA + xB) * 0.5}
                                    y={29}
                                    textAnchor="middle"
                                    fontSize="9.5"
                                    fontFamily="IBM Plex Mono, monospace"
                                    fontWeight="600"
                                    fill="#FFFFFF"
                                  >
                                    B{m.index + 1}
                                  </text>
                                  <text
                                    x={xA}
                                    y={12}
                                    textAnchor="middle"
                                    fontSize="8.5"
                                    fontFamily="IBM Plex Mono, monospace"
                                    fill="#334155"
                                  >
                                    {m.sobFromLeft.toFixed(1)}
                                  </text>
                                </g>
                              );
                            })}
                            <text
                              x={x0}
                              y={50}
                              fontSize="9"
                              fontFamily="IBM Plex Mono, monospace"
                              fill="#059669"
                            >
                              L=0 · Left Leg {fs.leftLeg.toFixed(dec)}
                            </text>
                            <text
                              x={x0 + wBar}
                              y={50}
                              textAnchor="end"
                              fontSize="9"
                              fontFamily="IBM Plex Mono, monospace"
                              fill="#D97706"
                            >
                              Right Leg {fs.rightLeg.toFixed(dec)} · R={fs.stockLength.toFixed(dec)}
                            </text>
                          </g>
                        );
                      })()}
                    </svg>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="px-4 py-2 font-semibold">Bend</th>
                          <th className="px-3 py-2 font-semibold text-right">SOB from Left ({unit})</th>
                          <th className="px-3 py-2 font-semibold text-right">EOB from Left ({unit})</th>
                          <th className="px-3 py-2 font-semibold text-right">SOB from Right ({unit})</th>
                          <th className="px-3 py-2 font-semibold text-right">EOB from Right ({unit})</th>
                          <th className="px-4 py-2 font-semibold text-right">Die Mark Left ({unit})</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                        {result.fixedStockResult.marks.map((m) => (
                          <tr key={m.index} className="hover:bg-slate-50">
                            <td className="px-4 py-2 font-semibold text-slate-900">
                              B{m.index + 1} ({m.bendAngleDeg.toFixed(0)}°)
                            </td>
                            <td className="px-3 py-2 text-right font-semibold text-blue-700">
                              {m.sobFromLeft.toFixed(dec)}
                            </td>
                            <td className="px-3 py-2 text-right text-slate-700">
                              {m.eobFromLeft.toFixed(dec)}
                            </td>
                            <td className="px-3 py-2 text-right font-semibold text-amber-700">
                              {m.sobFromRight.toFixed(dec)}
                            </td>
                            <td className="px-3 py-2 text-right text-slate-700">
                              {m.eobFromRight.toFixed(dec)}
                            </td>
                            <td className="px-4 py-2 text-right text-slate-900">
                              {m.dieMarkFromLeft.toFixed(dec)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Shop Tube Marking Schedule (SOB / EOB from Zero End)
                  </h3>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => exportTubeRoutingPDF(input, result, unit)}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded cursor-pointer whitespace-nowrap"
                      title="Export scaled Fit-to-Page 2D orthographic routing drawing & bend schedule PDF"
                    >
                      <Printer className="w-3.5 h-3.5 text-amber-600" />
                      Fit PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => exportTubeCAD(input, result, unit, '2d', 'dxf')}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded cursor-pointer whitespace-nowrap"
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                      2D DXF
                    </button>
                    <button
                      type="button"
                      onClick={() => exportTubeCAD(input, result, unit, '2d', 'dwg')}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded cursor-pointer whitespace-nowrap"
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                      2D DWG
                    </button>
                    <button
                      type="button"
                      onClick={() => exportTubeCAD(input, result, unit, '2d', 'ai')}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded cursor-pointer whitespace-nowrap"
                      title="Export 1:1 layered Adobe Illustrator (.ai) orthographic routing"
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-orange-600" />
                      2D .AI
                    </button>
                    <button
                      type="button"
                      onClick={() => exportTubeCAD(input, result, unit, '3d', 'dxf')}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded cursor-pointer whitespace-nowrap"
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
                      3D DXF
                    </button>
                    <button
                      type="button"
                      onClick={() => exportTubeCAD(input, result, unit, '3d', 'dwg')}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
                      3D DWG
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void import('../utils/stepIgesExporter').then((m) =>
                          m.exportTubeStepIges(input, result, unit, 'step')
                        );
                      }}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded cursor-pointer whitespace-nowrap shrink-0"
                      title="Export native ISO 10303-21 STEP AP214 3D hollow tube solid (.step)"
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-teal-700" />
                      3D STEP
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void import('../utils/stepIgesExporter').then((m) =>
                          m.exportTubeStepIges(input, result, unit, 'iges')
                        );
                      }}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded cursor-pointer whitespace-nowrap shrink-0"
                      title="Export native IGES 5.3 3D NURBS hollow tube (.igs)"
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-cyan-700" />
                      3D IGES
                    </button>
                    <button
                      type="button"
                      onClick={() => exportTubeCSV(result, unit)}
                      className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded cursor-pointer whitespace-nowrap"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                      Export CSV
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Bend</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Target Angle</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Overbend Target</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Plane Rot</th>
                        <th className="px-3 py-2.5 font-semibold text-right">CLR ({unit})</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Arc Len ({unit})</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Gain ({unit})</th>
                        <th className="px-3 py-2.5 font-semibold text-right">SOB Mark ({unit})</th>
                        <th className="px-3 py-2.5 font-semibold text-right">EOB Mark ({unit})</th>
                        <th className="px-4 py-2.5 font-semibold text-right">Die Mark ({unit})</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                      {result.bends.map((b) => (
                        <tr key={b.index} className="hover:bg-slate-50">
                          <td className="px-4 py-2.5 font-semibold text-slate-900">B{b.index + 1}</td>
                          <td className="px-3 py-2.5 text-right text-slate-900">
                            {b.bendAngleDeg.toFixed(1)}°
                          </td>
                          <td className="px-3 py-2.5 text-right text-amber-700">
                            {b.overbendAngleDeg.toFixed(1)}° (+{b.springbackDeg.toFixed(1)}°)
                          </td>
                          <td className="px-3 py-2.5 text-right text-slate-700">
                            {b.rotationDeg.toFixed(1)}°
                          </td>
                          <td className="px-3 py-2.5 text-right text-slate-700">{b.clr.toFixed(dec)}</td>
                          <td className="px-3 py-2.5 text-right font-semibold text-blue-700">
                            {b.arcLength.toFixed(dec)}
                          </td>
                          <td className="px-3 py-2.5 text-right text-slate-700">
                            {b.bendGain.toFixed(dec)}
                          </td>
                          <td className="px-3 py-2.5 text-right font-semibold text-slate-900">
                            {b.sobPosition.toFixed(dec)}
                          </td>
                          <td className="px-3 py-2.5 text-right font-semibold text-slate-900">
                            {b.eobPosition.toFixed(dec)}
                          </td>
                          <td className="px-4 py-2.5 text-right text-blue-700">
                            {b.dieMarkPosition.toFixed(dec)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
            </>
          )}

          <EngineeringAssumptionTable
            title="SI Rotary-Draw & Mandrel Tube Bending Parameter Audit"
            rows={tubeAssumptionRows}
            verified={assumptionsVerified}
            onToggleVerified={setAssumptionsVerified}
          />

          <EquationsVerifierDrawer
            title="Tube Bending Equations & Standards Verifier"
            subtitle="Centerline arc length, tangent setback, bend gain, outer-wall thinning & overbend"
            equations={tubeEquations}
          />
        </section>
      </div>
    </div>
  );
};
