import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Download,
  FileCode2,
  FileSpreadsheet,
  Maximize2,
  Printer,
  RotateCcw,
} from 'lucide-react';
import { STANDARD_TUBE_PRESETS } from '../data/materials';
import { ALL_GUIDE_JOINT_SAMPLES, BUILD_GUIDE_PACKS } from '../data/buildGuideSamples';
import {
  CutMode,
  JointProfileInput,
  JointProfileResult,
  JointProfileShape,
  ProfileGeometry,
  UnitSystem,
} from '../types/engineering';
import {
  exportJointCAD,
  exportJointCSV,
  exportJointTemplatePDF,
  exportJointTemplateSVG,
} from '../utils/exporters';
import { sampleCrossSection } from '../utils/jointProfileMath';
import { buildJointProfileEquations } from '../utils/equationsCatalog';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

interface JointProfilingWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  input: JointProfileInput;
  onChange: (next: JointProfileInput) => void;
  result: JointProfileResult;
  onReset: () => void;
}

const BRANCH_SHAPES: JointProfileShape[] = ['round', 'oval', 'square', 'rectangular'];
const MAIN_SHAPES: JointProfileShape[] = ['round', 'oval', 'square', 'rectangular', 'flat'];

export const JointProfilingWorkspace: React.FC<JointProfilingWorkspaceProps> = ({
  unit,
  onUnitChange,
  input,
  onChange,
  result,
  onReset,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [yaw, setYaw] = useState(-38);
  const [pitch, setPitch] = useState(24);
  const [zoom, setZoom] = useState(1.0);
  const [dragging, setDragging] = useState<{
    x: number;
    y: number;
    yaw: number;
    pitch: number;
  } | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [activeWrapView, setActiveWrapView] = useState<'endA' | 'endB' | 'dual'>('dual');
  const [selectedSampleId, setSelectedSampleId] = useState('');

  const dec = unit === 'in' ? 3 : 2;
  const dualActive = Boolean(input.dualEndEnabled && result.dualEndEnabled && result.endBResult);

  const defaultEndB = input.endB ?? {
    main: input.main,
    intersectionAngleDeg: input.intersectionAngleDeg,
    lateralOffset: input.lateralOffset,
    rootGap: input.rootGap,
    cutMode: input.cutMode,
    weldBevelDeg: input.weldBevelDeg,
    rootLand: input.rootLand,
  };

  const updateBranch = (patch: Partial<ProfileGeometry>) => {
    onChange({ ...input, branch: { ...input.branch, ...patch } });
  };

  const updateMain = (patch: Partial<ProfileGeometry>) => {
    onChange({ ...input, main: { ...input.main, ...patch } });
  };

  const updateEndB = (patch: Partial<typeof defaultEndB>) => {
    onChange({
      ...input,
      endB: { ...defaultEndB, ...patch },
    });
  };

  const updateEndBMain = (patch: Partial<ProfileGeometry>) => {
    updateEndB({ main: { ...defaultEndB.main, ...patch } });
  };

  const applyJointPreset = (
    preset: 'round-tee' | 'round-lateral' | 'round-to-square' | 'oval-to-rect' | 'rect-miter'
  ) => {
    const sc = unit === 'in' ? 1 / 25.4 : 1;
    const r = (mm: number) => Number((mm * sc).toFixed(dec));
    if (preset === 'round-tee') {
      onChange({
        ...input,
        branch: { shape: 'round', height: r(44.45), width: r(44.45), wallThickness: r(3.05), cornerRadius: 0, clockingDeg: 0 },
        main: { shape: 'round', height: r(44.45), width: r(44.45), wallThickness: r(3.05), cornerRadius: 0, clockingDeg: 0 },
        intersectionAngleDeg: 90,
        lateralOffset: 0,
        cutMode: 'saddle',
      });
    } else if (preset === 'round-lateral') {
      onChange({
        ...input,
        branch: { shape: 'round', height: r(38.1), width: r(38.1), wallThickness: r(2.41), cornerRadius: 0, clockingDeg: 0 },
        main: { shape: 'round', height: r(60.3), width: r(60.3), wallThickness: r(3.91), cornerRadius: 0, clockingDeg: 0 },
        intersectionAngleDeg: 45,
        lateralOffset: 0,
        cutMode: 'saddle',
      });
    } else if (preset === 'round-to-square') {
      onChange({
        ...input,
        branch: { shape: 'round', height: r(48.3), width: r(48.3), wallThickness: r(3.2), cornerRadius: 0, clockingDeg: 0 },
        main: { shape: 'square', height: r(75), width: r(75), wallThickness: r(4.0), cornerRadius: r(8), clockingDeg: 0 },
        intersectionAngleDeg: 60,
        lateralOffset: r(6),
        cutMode: 'saddle',
      });
    } else if (preset === 'oval-to-rect') {
      onChange({
        ...input,
        branch: { shape: 'oval', height: r(60), width: r(32), wallThickness: r(2.0), cornerRadius: 0, clockingDeg: 0 },
        main: { shape: 'rectangular', height: r(80), width: r(50), wallThickness: r(3.0), cornerRadius: r(6), clockingDeg: 0 },
        intersectionAngleDeg: 50,
        lateralOffset: 0,
        cutMode: 'weld-prep',
      });
    } else {
      onChange({
        ...input,
        branch: { shape: 'rectangular', height: r(60), width: r(40), wallThickness: r(3.0), cornerRadius: r(6), clockingDeg: 0 },
        main: { shape: 'flat', height: r(10), width: r(100), wallThickness: r(10), cornerRadius: 0, clockingDeg: 0 },
        intersectionAngleDeg: 45,
        lateralOffset: 0,
        cutMode: 'miter',
      });
    }
    setSelectedSampleId('');
  };

  const applyEscortSample = (sampleId: string) => {
    const sample = ALL_GUIDE_JOINT_SAMPLES.find((s) => s.id === sampleId);
    if (!sample) return;
    setSelectedSampleId(sample.id);
    onChange(sample.build(unit));
  };

  // Render interactive 3D CAD joint preview on HTML5 Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(300, Math.round(rect.width));
    const h = Math.max(260, Math.round(rect.height));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Clear drafting background
    ctx.fillStyle = '#0B1120';
    ctx.fillRect(0, 0, w, h);

    // Subtle calibration grid
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.75)';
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

    const yawRad = (yaw * Math.PI) / 180;
    const pitchRad = (pitch * Math.PI) / 180;
    const cy = Math.cos(yawRad),
      sy = Math.sin(yawRad);
    const cp = Math.cos(pitchRad),
      sp = Math.sin(pitchRad);

    const maxDim = Math.max(
      input.main.height,
      input.main.width,
      input.branch.height,
      input.branch.width,
      dualActive ? defaultEndB.main.height : 0,
      dualActive ? defaultEndB.main.width : 0,
      20
    );
    const LccDisplay =
      dualActive && result.centerToCenterLength
        ? result.centerToCenterLength
        : result.maxZOuter + maxDim * 1.15;
    const scalePx =
      (Math.min(w, h) /
        Math.max(maxDim * 3.8, dualActive ? LccDisplay * 1.35 : 0)) *
      zoom;

    const centerOffset =
      dualActive && result.centerToCenterLength
        ? {
            x: 0.5 * result.centerToCenterLength * Math.cos((input.intersectionAngleDeg * Math.PI) / 180),
            y: input.lateralOffset * 0.5,
            z: 0.5 * result.centerToCenterLength * Math.sin((input.intersectionAngleDeg * Math.PI) / 180),
          }
        : { x: 0, y: 0, z: 0 };

    const project = (pt: { x: number; y: number; z: number }) => {
      const dx = pt.x - centerOffset.x;
      const dy = pt.y - centerOffset.y;
      const dz = pt.z - centerOffset.z;
      // Rotate around Z (yaw), then X (pitch)
      const x1 = dx * cy - dy * sy;
      const y1 = dx * sy + dy * cy;
      const z1 = dz;
      const x2 = x1;
      const y2 = y1 * cp - z1 * sp; // depth into screen
      const z2 = y1 * sp + z1 * cp; // screen up
      return {
        sx: w * 0.5 + x2 * scalePx,
        sy: h * (dualActive ? 0.52 : 0.58) - z2 * scalePx,
        depth: y2,
      };
    };

    interface FaceQuad {
      pts: Array<{ sx: number; sy: number }>;
      depth: number;
      fill: string;
      stroke: string;
    }
    const quads: FaceQuad[] = [];

    // 1. Build Main Tube / Plate mesh along X-axis
    const mainHalfLen = maxDim * 1.45;
    if (input.main.shape === 'flat') {
      const pw = maxDim * 1.4;
      const pt = Math.max(input.main.height * 0.25, 3);
      const corners = [
        { x: -mainHalfLen, y: -pw, z: 0 },
        { x: mainHalfLen, y: -pw, z: 0 },
        { x: mainHalfLen, y: pw, z: 0 },
        { x: -mainHalfLen, y: pw, z: 0 },
        { x: -mainHalfLen, y: -pw, z: -pt },
        { x: mainHalfLen, y: -pw, z: -pt },
        { x: mainHalfLen, y: pw, z: -pt },
        { x: -mainHalfLen, y: pw, z: -pt },
      ].map(project);
      const faceIdx = [
        [0, 1, 2, 3],
        [4, 5, 6, 7],
        [0, 1, 5, 4],
        [2, 3, 7, 6],
        [1, 2, 6, 5],
        [3, 0, 4, 7],
      ];
      faceIdx.forEach((fi, fIdx) => {
        const p = fi.map((idx) => corners[idx]);
        const avgD = p.reduce((a, b) => a + b.depth, 0) / 4;
        quads.push({
          pts: p,
          depth: avgD,
          fill: fIdx === 0 ? '#334155' : '#1E293B',
          stroke: '#475569',
        });
      });
    } else {
      const mainSamples = sampleCrossSection(input.main, 44).points;
      const phiM = (input.main.clockingDeg * Math.PI) / 180;
      const cm = Math.cos(phiM),
        sm = Math.sin(phiM);

      for (let i = 0; i < mainSamples.length - 1; i++) {
        const s0 = mainSamples[i];
        const s1 = mainSamples[i + 1];
        // Note: in mainProfileSDF, Y is width (v) and Z is height (u)
        const y0 = s0.v * cm - s0.u * sm;
        const z0 = s0.v * sm + s0.u * cm;
        const y1 = s1.v * cm - s1.u * sm;
        const z1 = s1.v * sm + s1.u * cm;

        const p00 = project({ x: -mainHalfLen, y: y0, z: z0 });
        const p10 = project({ x: mainHalfLen, y: y0, z: z0 });
        const p11 = project({ x: mainHalfLen, y: y1, z: z1 });
        const p01 = project({ x: -mainHalfLen, y: y1, z: z1 });

        const avgD = (p00.depth + p10.depth + p11.depth + p01.depth) * 0.25;
        // Normal shading from average normal
        const ny = (s0.nv + s1.nv) * 0.5;
        const nz = (s0.nu + s1.nu) * 0.5;
        const rny = ny * cm - nz * sm;
        const rnz = ny * sm + nz * cm;
        const light = Math.max(0.18, Math.min(0.95, 0.45 + 0.35 * rnz - 0.2 * rny));
        const lum = Math.round(28 + light * 55);
        quads.push({
          pts: [p00, p10, p11, p01],
          depth: avgD,
          fill: `rgb(${lum}, ${lum + 10}, ${lum + 26})`,
          stroke: 'rgba(148, 163, 184, 0.22)',
        });
      }
    }

    // 2. Build Branch Tube mesh from End A saddle curve to topZ (or End B saddle curve in Dual-End mode!)
    const alphaRad = (input.intersectionAngleDeg * Math.PI) / 180;
    const wVec = { x: Math.cos(alphaRad), y: 0, z: Math.sin(alphaRad) };
    const topZ = result.maxZOuter + maxDim * 1.15;

    const u0 = { x: -Math.sin(alphaRad), y: 0, z: Math.cos(alphaRad) };
    const v0 = { x: 0, y: 1, z: 0 };
    const phiB = (input.branch.clockingDeg * Math.PI) / 180;
    const cb = Math.cos(phiB),
      sb = Math.sin(phiB);
    const uVec = {
      x: cb * u0.x + sb * v0.x,
      y: cb * u0.y + sb * v0.y,
      z: cb * u0.z + sb * v0.z,
    };
    const vVec = {
      x: -sb * u0.x + cb * v0.x,
      y: -sb * u0.y + cb * v0.y,
      z: -sb * u0.z + cb * v0.z,
    };

    const endBSamples = dualActive ? result.endBResult!.samples : null;
    const lcc = dualActive ? (result.centerToCenterLength ?? topZ + maxDim) : topZ;

    const getEndBOuter3D = (sIdx: number) => {
      const sbSample = endBSamples![sIdx];
      const zPos = lcc - sbSample.zOuter;
      return {
        x: sbSample.uOuter * uVec.x + sbSample.vOuter * vVec.x + zPos * wVec.x,
        y: input.lateralOffset + sbSample.uOuter * uVec.y + sbSample.vOuter * vVec.y,
        z: sbSample.uOuter * uVec.z + sbSample.vOuter * vVec.z + zPos * wVec.z,
      };
    };

    const getEndBInner3D = (sIdx: number) => {
      const sbSample = endBSamples![sIdx];
      const zPos = lcc - sbSample.zInner;
      return {
        x: sbSample.uInner * uVec.x + sbSample.vInner * vVec.x + zPos * wVec.x,
        y: input.lateralOffset + sbSample.uInner * uVec.y + sbSample.vInner * vVec.y,
        z: sbSample.uInner * uVec.z + sbSample.vInner * vVec.z + zPos * wVec.z,
      };
    };

    // Build Main Tube B mesh if Dual-End mode is active
    if (dualActive) {
      const endBRotRad = ((input.endBRotationDeg ?? 0) * Math.PI) / 180;
      const cr = Math.cos(endBRotRad);
      const sr = Math.sin(endBRotRad);
      const uARot = {
        x: cr * uVec.x - sr * vVec.x,
        y: cr * uVec.y - sr * vVec.y,
        z: cr * uVec.z - sr * vVec.z,
      };
      const vARot = {
        x: sr * uVec.x + cr * vVec.x,
        y: sr * uVec.y + cr * vVec.y,
        z: sr * uVec.z + cr * vVec.z,
      };

      const alphaBRad = (defaultEndB.intersectionAngleDeg * Math.PI) / 180;
      const caB = Math.cos(alphaBRad);
      const saB = Math.sin(alphaBRad);
      const xMainB = {
        x: -caB * wVec.x - saB * uARot.x,
        y: -caB * wVec.y - saB * uARot.y,
        z: -caB * wVec.z - saB * uARot.z,
      };
      const yMainB = { x: -vARot.x, y: -vARot.y, z: -vARot.z };
      const zMainB = {
        x: -saB * wVec.x + caB * uARot.x,
        y: -saB * wVec.y + caB * uARot.y,
        z: -saB * wVec.z + caB * uARot.z,
      };
      const mainBCenter = {
        x: lcc * wVec.x - defaultEndB.lateralOffset * yMainB.x,
        y: input.lateralOffset + lcc * wVec.y - defaultEndB.lateralOffset * yMainB.y,
        z: lcc * wVec.z - defaultEndB.lateralOffset * yMainB.z,
      };

      const mainBHalfLen = maxDim * 1.45;
      if (defaultEndB.main.shape === 'flat') {
        const pw = maxDim * 1.25;
        const pt = Math.max(defaultEndB.main.height * 0.25, 3);
        const mkPt = (lx: number, ly: number, lz: number) => ({
          x: mainBCenter.x + lx * xMainB.x + ly * yMainB.x + lz * zMainB.x,
          y: mainBCenter.y + lx * xMainB.y + ly * yMainB.y + lz * zMainB.y,
          z: mainBCenter.z + lx * xMainB.z + ly * yMainB.z + lz * zMainB.z,
        });
        const corners = [
          mkPt(-mainBHalfLen, -pw, 0),
          mkPt(mainBHalfLen, -pw, 0),
          mkPt(mainBHalfLen, pw, 0),
          mkPt(-mainBHalfLen, pw, 0),
          mkPt(-mainBHalfLen, -pw, -pt),
          mkPt(mainBHalfLen, -pw, -pt),
          mkPt(mainBHalfLen, pw, -pt),
          mkPt(-mainBHalfLen, pw, -pt),
        ].map(project);
        const faceIdx = [
          [0, 1, 2, 3],
          [4, 5, 6, 7],
          [0, 1, 5, 4],
          [2, 3, 7, 6],
        ];
        faceIdx.forEach((fi, fIdx) => {
          const p = fi.map((idx) => corners[idx]);
          const avgD = p.reduce((a, b) => a + b.depth, 0) / 4;
          quads.push({
            pts: p,
            depth: avgD,
            fill: fIdx === 0 ? '#334155' : '#1E293B',
            stroke: '#475569',
          });
        });
      } else {
        const mainBSamples = sampleCrossSection(defaultEndB.main, 36).points;
        const phiMB = (defaultEndB.main.clockingDeg * Math.PI) / 180;
        const cmB = Math.cos(phiMB),
          smB = Math.sin(phiMB);
        const toWorldB = (lx: number, ly: number, lz: number) => ({
          x: mainBCenter.x + lx * xMainB.x + ly * yMainB.x + lz * zMainB.x,
          y: mainBCenter.y + lx * xMainB.y + ly * yMainB.y + lz * zMainB.y,
          z: mainBCenter.z + lx * xMainB.z + ly * yMainB.z + lz * zMainB.z,
        });
        for (let i = 0; i < mainBSamples.length - 1; i++) {
          const s0 = mainBSamples[i];
          const s1 = mainBSamples[i + 1];
          const y0 = s0.v * cmB - s0.u * smB;
          const z0 = s0.v * smB + s0.u * cmB;
          const y1 = s1.v * cmB - s1.u * smB;
          const z1 = s1.v * smB + s1.u * cmB;
          const p00 = project(toWorldB(-mainBHalfLen, y0, z0));
          const p10 = project(toWorldB(mainBHalfLen, y0, z0));
          const p11 = project(toWorldB(mainBHalfLen, y1, z1));
          const p01 = project(toWorldB(-mainBHalfLen, y1, z1));
          const avgD = (p00.depth + p10.depth + p11.depth + p01.depth) * 0.25;
          const nz = (s0.nu + s1.nu) * 0.5;
          const light = Math.max(0.22, Math.min(0.92, 0.5 + 0.32 * nz));
          const lum = Math.round(30 + light * 52);
          quads.push({
            pts: [p00, p10, p11, p01],
            depth: avgD,
            fill: `rgb(${lum + 6}, ${lum + 8}, ${lum + 24})`,
            stroke: 'rgba(148, 163, 184, 0.22)',
          });
        }
      }
    }

    const step = 3; // use every 3rd sample (60 facets) for crisp performance
    for (let i = 0; i < result.samples.length - step; i += step) {
      const idxB = Math.min(result.samples.length - 1, i + step);
      const a = result.samples[i];
      const b = result.samples[idxB];

      const topA = endBSamples
        ? getEndBOuter3D(i)
        : {
            x: a.uOuter * uVec.x + a.vOuter * vVec.x + topZ * wVec.x,
            y: input.lateralOffset + a.uOuter * uVec.y + a.vOuter * vVec.y,
            z: a.uOuter * uVec.z + a.vOuter * vVec.z + topZ * wVec.z,
          };
      const topB = endBSamples
        ? getEndBOuter3D(idxB)
        : {
            x: b.uOuter * uVec.x + b.vOuter * vVec.x + topZ * wVec.x,
            y: input.lateralOffset + b.uOuter * uVec.y + b.vOuter * vVec.y,
            z: b.uOuter * uVec.z + b.vOuter * vVec.z + topZ * wVec.z,
          };

      const p0 = project(a.point3DOuter);
      const p1 = project(b.point3DOuter);
      const p2 = project(topB);
      const p3 = project(topA);

      const avgD = (p0.depth + p1.depth + p2.depth + p3.depth) * 0.25;
      const shade = 0.4 + 0.3 * Math.cos((a.angleDeg * Math.PI) / 180 - yawRad);
      const rCol = Math.round(35 + shade * 45);
      const gCol = Math.round(65 + shade * 65);
      const bCol = Math.round(125 + shade * 85);

      quads.push({
        pts: [p0, p1, p2, p3],
        depth: avgD,
        fill: `rgba(${rCol}, ${gCol}, ${bCol}, 0.88)`,
        stroke: 'rgba(147, 197, 253, 0.25)',
      });
    }

    // Painter's sort back-to-front (higher depth = further back when looking from -Y)
    quads.sort((q1, q2) => q2.depth - q1.depth);

    for (const q of quads) {
      ctx.beginPath();
      ctx.moveTo(q.pts[0].sx, q.pts[0].sy);
      for (let k = 1; k < q.pts.length; k++) {
        ctx.lineTo(q.pts[k].sx, q.pts[k].sy);
      }
      ctx.closePath();
      ctx.fillStyle = q.fill;
      ctx.fill();
      ctx.strokeStyle = q.stroke;
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }

    // 3. Draw highlighted Inner Wall Curve (amber) & Outer Saddle Cut Curve (cyan)
    ctx.beginPath();
    result.samples.forEach((s, idx) => {
      const p = project(s.point3DInner);
      if (idx === 0) ctx.moveTo(p.sx, p.sy);
      else ctx.lineTo(p.sx, p.sy);
    });
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    result.samples.forEach((s, idx) => {
      const p = project(s.point3DOuter);
      if (idx === 0) ctx.moveTo(p.sx, p.sy);
      else ctx.lineTo(p.sx, p.sy);
    });
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    if (endBSamples) {
      ctx.beginPath();
      endBSamples.forEach((_, idx) => {
        const p = project(getEndBInner3D(idx));
        if (idx === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      });
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      endBSamples.forEach((_, idx) => {
        const p = project(getEndBOuter3D(idx));
        if (idx === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      });
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Continuous 0 deg seam scribe line down the brace
      const s0A = project(result.samples[0].point3DOuter);
      const s0B = project(getEndBOuter3D(0));
      ctx.beginPath();
      ctx.moveTo(s0A.sx, s0A.sy);
      ctx.lineTo(s0B.sx, s0B.sy);
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 2.0;
      ctx.setLineDash([5, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 4. Centerline axes
    const mStart = project({ x: -mainHalfLen * 1.1, y: 0, z: 0 });
    const mEnd = project({ x: mainHalfLen * 1.1, y: 0, z: 0 });
    ctx.beginPath();
    ctx.moveTo(mStart.sx, mStart.sy);
    ctx.lineTo(mEnd.sx, mEnd.sy);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 4]);
    ctx.stroke();

    const bStart = project({ x: 0, y: input.lateralOffset, z: 0 });
    const bEnd = project({
      x: (dualActive ? lcc : topZ + maxDim * 0.2) * wVec.x,
      y: input.lateralOffset,
      z: (dualActive ? lcc : topZ + maxDim * 0.2) * wVec.z,
    });
    ctx.beginPath();
    ctx.moveTo(bStart.sx, bStart.sy);
    ctx.lineTo(bEnd.sx, bEnd.sy);
    ctx.stroke();
    ctx.setLineDash([]);

    // Highlight hovered sample point from unwrap template in 3D!
    if (hoverIdx !== null && result.samples[hoverIdx]) {
      const hp = project(
        dualActive && activeWrapView === 'endB'
          ? getEndBOuter3D(hoverIdx)
          : result.samples[hoverIdx].point3DOuter
      );
      ctx.beginPath();
      ctx.arc(hp.sx, hp.sy, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }, [input, result, yaw, pitch, zoom, hoverIdx, dualActive, defaultEndB, activeWrapView]);

  // Unwrapped Cope Template SVG geometry
  const unwrapSvg = useMemo(() => {
    const P = Math.max(1, result.branchPerimeter);

    if (dualActive && activeWrapView === 'dual' && result.endBResult) {
      const endB = result.endBResult;
      const sc = unit === 'in' ? 1 / 25.4 : 1;
      const tipLen = Math.max(
        result.cutDepthSpan + endB.cutDepthSpan + 20 * sc,
        result.tipToTipLength ?? 200 * sc
      );
      const padX = P * 0.08;
      const padY = tipLen * 0.1 + 8 * sc;

      // Bottom edge = Tip A (y = tipLen), Top edge = Tip B (y = 0)
      const outerAPath = result.samples
        .map((s, idx) => {
          const x = s.perimeterPos;
          const y = tipLen - (s.zOuter - result.minZOuter);
          return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`;
        })
        .join(' ');
      const innerAPath = result.samples
        .map((s, idx) => {
          const x = s.perimeterPos;
          const y = tipLen - (s.zInner - result.minZOuter);
          return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`;
        })
        .join(' ');

      const outerBPath = endB.samples
        .map((s, idx) => {
          const x = s.perimeterPos;
          const y = s.zOuter - endB.minZOuter;
          return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`;
        })
        .join(' ');
      const innerBPath = endB.samples
        .map((s, idx) => {
          const x = s.perimeterPos;
          const y = s.zInner - endB.minZOuter;
          return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`;
        })
        .join(' ');

      const areaPoly = [
        ...endB.samples.map(
          (s) => `${s.perimeterPos.toFixed(2)},${(s.zOuter - endB.minZOuter).toFixed(2)}`
        ),
        ...result.samples
          .slice()
          .reverse()
          .map(
            (s) =>
              `${s.perimeterPos.toFixed(2)},${(tipLen - (s.zOuter - result.minZOuter)).toFixed(2)}`
          ),
      ].join(' ');

      return {
        isDual: true,
        viewBox: `${(-padX).toFixed(1)} ${(-padY).toFixed(1)} ${(P + padX * 2).toFixed(1)} ${(tipLen + padY * 2).toFixed(1)}`,
        P,
        totalH: tipLen,
        outerPath: outerAPath,
        innerPath: innerAPath,
        outerBPath,
        innerBPath,
        prepPath: '',
        areaPoly,
        strokeW: Math.max(P, tipLen) * 0.0045,
        fontSize: Math.max(P, tipLen) * 0.036,
      };
    }

    const useEndB = dualActive && activeWrapView === 'endB' && result.endBResult;
    const endData = useEndB ? result.endBResult! : result;
    const activeCutMode = useEndB ? defaultEndB.cutMode : input.cutMode;

    const sc = unit === 'in' ? 1 / 25.4 : 1;
    const spanZ = Math.max(5 * sc, endData.cutDepthSpan);
    const collar = spanZ * 0.45 + 10 * sc;
    const baseZ = endData.minZOuter;
    const padX = P * 0.08;
    const padY = spanZ * 0.18 + 6 * sc;
    const totalH = spanZ + collar;

    const outerPath = endData.samples
      .map((s, idx) => {
        const x = s.perimeterPos;
        const y = totalH - (s.zOuter - baseZ);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`;
      })
      .join(' ');

    const innerPath = endData.samples
      .map((s, idx) => {
        const x = s.perimeterPos;
        const y = totalH - (s.zInner - baseZ);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`;
      })
      .join(' ');

    const prepPath =
      activeCutMode === 'weld-prep'
        ? endData.samples
            .map((s, idx) => {
              const x = s.perimeterPos;
              const y = totalH - (s.zPrepOuter - baseZ);
              return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`;
            })
            .join(' ')
        : '';

    const areaPoly = [
      `0,0`,
      `${P.toFixed(2)},0`,
      ...endData.samples
        .slice()
        .reverse()
        .map((s) => `${s.perimeterPos.toFixed(2)},${(totalH - (s.zOuter - baseZ)).toFixed(2)}`),
    ].join(' ');

    return {
      isDual: false,
      viewBox: `${(-padX).toFixed(1)} ${(-padY).toFixed(1)} ${(P + padX * 2).toFixed(1)} ${(totalH + padY * 2.2).toFixed(1)}`,
      P,
      totalH,
      outerPath,
      innerPath,
      outerBPath: '',
      innerBPath: '',
      prepPath,
      areaPoly,
      strokeW: Math.max(P, totalH) * 0.0045,
      fontSize: Math.max(P, totalH) * 0.036,
    };
  }, [result, input.cutMode, dualActive, activeWrapView, defaultEndB.cutMode]);

  const activeSamples =
    dualActive && activeWrapView === 'endB' && result.endBResult
      ? result.endBResult.samples
      : result.samples;
  const activeMinZ =
    dualActive && activeWrapView === 'endB' && result.endBResult
      ? result.endBResult.minZOuter
      : result.minZOuter;

  // Sample 24 evenly-spaced circumferential stations (every 15 deg) for the Shop Table
  const shopTableRows = useMemo(() => {
    const rows = [];
    const totalSamples = activeSamples.length - 1;
    for (let deg = 0; deg < 360; deg += 15) {
      const idx = Math.round((deg / 360) * totalSamples);
      const sp = activeSamples[idx];
      if (sp) rows.push(sp);
    }
    return rows;
  }, [activeSamples]);

  const hoveredSample = hoverIdx !== null ? activeSamples[hoverIdx] : null;

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Sub-Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Tube &amp; Pipe Joint Profiling &amp; Bevel Solver
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Exact 3D saddle intersection, cut angles, wall-thickness bevels, and 1:1 wrap templates across round, oval, square, and rectangular profiles
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-md border border-slate-200 overflow-x-auto">
            {(
              [
                { id: 'round-tee', label: '90° Round Tee' },
                { id: 'round-lateral', label: '45° Lateral' },
                { id: 'round-to-square', label: 'Round → Square' },
                { id: 'oval-to-rect', label: 'Oval → Rect' },
                { id: 'rect-miter', label: 'Rect Miter' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyJointPreset(p.id)}
                className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-white rounded transition-colors cursor-pointer whitespace-nowrap"
              >
                {p.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Build Guide joint & cope samples"
            value={selectedSampleId}
            onChange={(e) => applyEscortSample(e.target.value)}
            className="px-2.5 py-1.5 text-xs font-semibold bg-blue-50 border border-blue-300 rounded-md text-blue-900 hover:border-blue-500 cursor-pointer"
          >
            <option value="">
              Build Guide Samples ({ALL_GUIDE_JOINT_SAMPLES.length})...
            </option>
            {BUILD_GUIDE_PACKS.map((pack) => (
              <optgroup key={pack.id} label={pack.shortName}>
                {pack.jointSamples.map((s) => (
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
        const activeSample = ALL_GUIDE_JOINT_SAMPLES.find((s) => s.id === selectedSampleId);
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
        {/* Left Parameter Column */}
        <aside className="lg:col-span-4 xl:col-span-3 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200 no-print">
          {/* Cope Mode: Single End vs Dual-End Compound */}
          <div className="p-4 space-y-2.5">
            <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
              Brace Coping Mode
            </h2>
            <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-md">
              {(
                [
                  { id: false, label: 'Single End' },
                  { id: true, label: 'Dual-End Compound' },
                ] as const
              ).map((m) => (
                <button
                  key={String(m.id)}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...input,
                      dualEndEnabled: m.id,
                      endB: input.endB ?? defaultEndB,
                      overallLength:
                        input.overallLength ??
                        Number(((unit === 'in' ? 12 : 320)).toFixed(dec)),
                      lengthRef: input.lengthRef ?? 'tip-to-tip',
                      endBRotationDeg: input.endBRotationDeg ?? 90,
                    })
                  }
                  className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                    Boolean(input.dualEndEnabled) === m.id
                      ? 'bg-white text-blue-700 font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">
              {input.dualEndEnabled
                ? 'Cope both ends of a brace with clocked plane rotation and exact tip-to-tip / center-to-center lengths.'
                : 'Profile a single branch end against a main pipe, square tube, or flat plate.'}
            </p>
          </div>

          {/* Branch Tube */}
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                Branch Tube (Cut Piece)
              </h2>
              <select
                aria-label="Load branch preset"
                defaultValue=""
                onChange={(e) => {
                  const p = STANDARD_TUBE_PRESETS[Number(e.target.value)];
                  if (!p) return;
                  const sc = unit === 'in' ? 1 / 25.4 : 1;
                  updateBranch({
                    shape: p.shape,
                    height: Number((p.height * sc).toFixed(dec)),
                    width: Number((p.width * sc).toFixed(dec)),
                    wallThickness: Number((p.wall * sc).toFixed(dec)),
                    cornerRadius: Number((p.radius * sc).toFixed(dec)),
                  });
                }}
                className="text-[11px] text-blue-600 bg-transparent font-medium cursor-pointer focus:outline-none"
              >
                <option value="" disabled>
                  Preset...
                </option>
                {STANDARD_TUBE_PRESETS.map((p, idx) => (
                  <option key={idx} value={idx}>
                    {unit === 'in' ? p.labelIn : p.labelMm}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-4 gap-1 bg-slate-100 p-1 rounded-md">
              {BRANCH_SHAPES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => updateBranch({ shape: s })}
                  className={`py-1 text-[11px] font-medium rounded capitalize cursor-pointer ${
                    input.branch.shape === s
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {s === 'rectangular' ? 'Rect' : s}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  {input.branch.shape === 'round'
                    ? 'Outer Dia OD'
                    : input.branch.shape === 'square'
                      ? 'Side Width'
                      : 'Height / Major'}{' '}
                  ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.05 : 1}
                  min={unit === 'in' ? 0.25 : 5}
                  value={input.branch.height}
                  onChange={(e) => {
                    const minD = unit === 'in' ? 0.125 : 2;
                    const v = Math.max(minD, Number(e.target.value) || minD);
                    updateBranch({
                      height: v,
                      width:
                        input.branch.shape === 'round' || input.branch.shape === 'square'
                          ? v
                          : input.branch.width,
                    });
                  }}
                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>

              {(input.branch.shape === 'oval' || input.branch.shape === 'rectangular') && (
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Width / Minor ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.05 : 1}
                    min={unit === 'in' ? 0.125 : 2}
                    value={input.branch.width}
                    onChange={(e) => {
                      const minD = unit === 'in' ? 0.125 : 2;
                      updateBranch({ width: Math.max(minD, Number(e.target.value) || minD) });
                    }}
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Wall Thick ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.01 : 0.2}
                  min={unit === 'in' ? 0.01 : 0.2}
                  value={input.branch.wallThickness}
                  onChange={(e) => {
                    const minW = unit === 'in' ? 0.01 : 0.2;
                    updateBranch({ wallThickness: Math.max(minW, Number(e.target.value) || minW) });
                  }}
                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>

              {(input.branch.shape === 'square' || input.branch.shape === 'rectangular') && (
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Corner R ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.02 : 0.5}
                    min={unit === 'in' ? 0.01 : 0.2}
                    value={input.branch.cornerRadius}
                    onChange={(e) => {
                      const minR = unit === 'in' ? 0.01 : 0.2;
                      updateBranch({ cornerRadius: Math.max(minR, Number(e.target.value) || minR) });
                    }}
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              )}

              {input.branch.shape !== 'round' && (
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Branch Roll (°)
                  </label>
                  <input
                    type="number"
                    step={5}
                    min={-90}
                    max={90}
                    value={input.branch.clockingDeg}
                    onChange={(e) =>
                      updateBranch({ clockingDeg: Number(e.target.value) || 0 })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Main / Header Tube */}
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                Main Tube / Target Surface
              </h2>
              <select
                aria-label="Load main preset"
                defaultValue=""
                onChange={(e) => {
                  const p = STANDARD_TUBE_PRESETS[Number(e.target.value)];
                  if (!p) return;
                  const sc = unit === 'in' ? 1 / 25.4 : 1;
                  updateMain({
                    shape: p.shape,
                    height: Number((p.height * sc).toFixed(dec)),
                    width: Number((p.width * sc).toFixed(dec)),
                    wallThickness: Number((p.wall * sc).toFixed(dec)),
                    cornerRadius: Number((p.radius * sc).toFixed(dec)),
                  });
                }}
                className="text-[11px] text-blue-600 bg-transparent font-medium cursor-pointer focus:outline-none"
              >
                <option value="" disabled>
                  Preset...
                </option>
                {STANDARD_TUBE_PRESETS.map((p, idx) => (
                  <option key={idx} value={idx}>
                    {unit === 'in' ? p.labelIn : p.labelMm}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-5 gap-1 bg-slate-100 p-1 rounded-md">
              {MAIN_SHAPES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => updateMain({ shape: s })}
                  className={`py-1 text-[11px] font-medium rounded capitalize cursor-pointer ${
                    input.main.shape === s
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {s === 'rectangular' ? 'Rect' : s}
                </button>
              ))}
            </div>

            {input.main.shape !== 'flat' && (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    {input.main.shape === 'round'
                      ? 'Main OD'
                      : input.main.shape === 'square'
                        ? 'Side Width'
                        : 'Height (Z)'}{' '}
                    ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.05 : 1}
                    min={unit === 'in' ? 0.125 : 2}
                    value={input.main.height}
                    onChange={(e) => {
                      const minD = unit === 'in' ? 0.125 : 2;
                      const v = Math.max(minD, Number(e.target.value) || minD);
                      updateMain({
                        height: v,
                        width:
                          input.main.shape === 'round' || input.main.shape === 'square'
                            ? v
                            : input.main.width,
                      });
                    }}
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>

                {(input.main.shape === 'oval' || input.main.shape === 'rectangular') && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Width (Y) ({unit})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.05 : 1}
                      min={unit === 'in' ? 0.125 : 2}
                      value={input.main.width}
                      onChange={(e) => {
                        const minD = unit === 'in' ? 0.125 : 2;
                        updateMain({ width: Math.max(minD, Number(e.target.value) || minD) });
                      }}
                      className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                    />
                  </div>
                )}

                {(input.main.shape === 'square' || input.main.shape === 'rectangular') && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Corner R ({unit})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.02 : 0.5}
                      min={unit === 'in' ? 0.01 : 0.2}
                      value={input.main.cornerRadius}
                      onChange={(e) => {
                        const minR = unit === 'in' ? 0.01 : 0.2;
                        updateMain({ cornerRadius: Math.max(minR, Number(e.target.value) || minR) });
                      }}
                      className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                    />
                  </div>
                )}

                {input.main.shape !== 'round' && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Main Roll (°)
                    </label>
                    <input
                      type="number"
                      step={5}
                      min={-90}
                      max={90}
                      value={input.main.clockingDeg}
                      onChange={(e) =>
                        updateMain({ clockingDeg: Number(e.target.value) || 0 })
                      }
                      className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Joint Angle, Offset & Weld Bevel */}
          <div className="p-4 space-y-3">
            <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
              Joint Angle, Offset &amp; Bevel
            </h2>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-600">
                  Intersection Angle α
                </label>
                <span className="text-xs font-mono font-semibold tabular-nums text-blue-600">
                  {input.intersectionAngleDeg.toFixed(1)}°
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <input
                  type="range"
                  min={15}
                  max={90}
                  step={1}
                  value={input.intersectionAngleDeg}
                  onChange={(e) =>
                    onChange({ ...input, intersectionAngleDeg: Number(e.target.value) })
                  }
                  className="flex-1 accent-blue-600"
                />
                <input
                  type="number"
                  min={15}
                  max={90}
                  step={0.5}
                  value={input.intersectionAngleDeg}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      intersectionAngleDeg: Math.min(90, Math.max(15, Number(e.target.value) || 45)),
                    })
                  }
                  className="w-16 px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded text-right"
                />
              </div>
            </div>

            {input.main.shape !== 'flat' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-600">
                    Centerline Offset e ({unit})
                  </label>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {input.lateralOffset >= 0 ? '+' : ''}
                    {input.lateralOffset.toFixed(dec)}
                  </span>
                </div>
                <input
                  type="range"
                  min={-input.main.width * 0.6}
                  max={input.main.width * 0.6}
                  step={unit === 'in' ? 0.05 : 0.5}
                  value={input.lateralOffset}
                  onChange={(e) =>
                    onChange({ ...input, lateralOffset: Number(e.target.value) })
                  }
                  className="w-full accent-blue-600"
                />
              </div>
            )}

            <div>
              <span className="block text-xs font-medium text-slate-600 mb-1">
                Cut &amp; Bevel Profile Mode
              </span>
              <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-md">
                {(
                  [
                    { id: 'saddle', label: 'Saddle' },
                    { id: 'weld-prep', label: 'Weld Prep' },
                    { id: 'miter', label: 'Flat Miter' },
                  ] as Array<{ id: CutMode; label: string }>
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChange({ ...input, cutMode: m.id })}
                    className={`py-1 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                      input.cutMode === m.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Root Gap ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.01 : 0.25}
                  min={0}
                  value={input.rootGap}
                  onChange={(e) =>
                    onChange({ ...input, rootGap: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>

              {input.cutMode === 'weld-prep' && (
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    V-Bevel Angle (°)
                  </label>
                  <input
                    type="number"
                    step={2.5}
                    min={0}
                    max={60}
                    value={input.weldBevelDeg}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        weldBevelDeg: Math.min(60, Math.max(0, Number(e.target.value) || 30)),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              )}
            </div>
          </div>

          {/* End B Compound Cope Controls */}
          {input.dualEndEnabled && (
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                  End B Compound Cope
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    updateEndB({
                      main: { ...input.main },
                      intersectionAngleDeg: input.intersectionAngleDeg,
                      lateralOffset: input.lateralOffset,
                      rootGap: input.rootGap,
                      cutMode: input.cutMode,
                      weldBevelDeg: input.weldBevelDeg,
                      rootLand: input.rootLand,
                    })
                  }
                  className="text-[11px] font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  Copy End A
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-md">
                {(
                  [
                    { id: 'tip-to-tip', label: 'Tip-to-Tip' },
                    { id: 'center-to-center', label: 'CL-to-CL' },
                  ] as const
                ).map((ref) => (
                  <button
                    key={ref.id}
                    type="button"
                    onClick={() => onChange({ ...input, lengthRef: ref.id })}
                    className={`py-1 text-[11px] font-medium rounded cursor-pointer ${
                      (input.lengthRef ?? 'tip-to-tip') === ref.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {ref.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Brace Length ({unit})
                  </label>
                  <input
                    type="number"
                    min={unit === 'in' ? 1 : 10}
                    step={unit === 'in' ? 0.25 : 5}
                    value={input.overallLength ?? (unit === 'in' ? 12 : 320)}
                    onChange={(e) => {
                      const minL = unit === 'in' ? 1 : 10;
                      onChange({
                        ...input,
                        overallLength: Math.max(minL, Number(e.target.value) || minL),
                      });
                    }}
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    End B Clocking (°)
                  </label>
                  <input
                    type="number"
                    min={-180}
                    max={180}
                    step={15}
                    value={input.endBRotationDeg ?? 90}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        endBRotationDeg: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-600">
                    End B Angle α_B
                  </label>
                  <span className="text-xs font-mono font-semibold tabular-nums text-blue-600">
                    {defaultEndB.intersectionAngleDeg.toFixed(1)}°
                  </span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={90}
                  step={1}
                  value={defaultEndB.intersectionAngleDeg}
                  onChange={(e) =>
                    updateEndB({ intersectionAngleDeg: Number(e.target.value) })
                  }
                  className="w-full accent-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Main B Shape
                  </label>
                  <select
                    value={defaultEndB.main.shape}
                    onChange={(e) =>
                      updateEndBMain({ shape: e.target.value as JointProfileShape })
                    }
                    className="w-full px-2 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md"
                  >
                    {MAIN_SHAPES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                {defaultEndB.main.shape !== 'flat' && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Main B OD/H ({unit})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.05 : 1}
                      min={unit === 'in' ? 0.125 : 2}
                      value={defaultEndB.main.height}
                      onChange={(e) => {
                        const minD = unit === 'in' ? 0.125 : 2;
                        const v = Math.max(minD, Number(e.target.value) || minD);
                        updateEndBMain({
                          height: v,
                          width:
                            defaultEndB.main.shape === 'round' ||
                            defaultEndB.main.shape === 'square'
                              ? v
                              : defaultEndB.main.width,
                        });
                      }}
                      className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </aside>

        {/* Main Viewports & Data Column */}
        <section className="lg:col-span-8 xl:col-span-9 space-y-5">
          {/* Key Engineering Metrics Strip */}
          {dualActive && result.endBResult ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Tip-to-Tip Cut
                </div>
                <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-blue-600">
                  {(result.tipToTipLength ?? 0).toFixed(dec)}
                  <span className="text-xs font-normal text-slate-400 ml-1">{unit}</span>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  CL-to-CL Span
                </div>
                <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900">
                  {(result.centerToCenterLength ?? 0).toFixed(dec)}
                  <span className="text-xs font-normal text-slate-400 ml-1">{unit}</span>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Valley-to-Valley
                </div>
                <div
                  className={`mt-1 text-2xl font-mono font-semibold tabular-nums ${
                    result.copeOverlapWarning ? 'text-rose-600' : 'text-slate-900'
                  }`}
                >
                  {(result.valleyToValleyLength ?? 0).toFixed(dec)}
                  <span className="text-xs font-normal text-slate-400 ml-1">{unit}</span>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  End A Cut Span
                </div>
                <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900">
                  {result.cutDepthSpan.toFixed(dec)}
                  <span className="text-xs font-normal text-slate-400 ml-1">{unit}</span>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  End B Cut Span
                </div>
                <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900">
                  {result.endBResult.cutDepthSpan.toFixed(dec)}
                  <span className="text-xs font-normal text-slate-400 ml-1">{unit}</span>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  End B Clocking
                </div>
                <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-emerald-600">
                  {(input.endBRotationDeg ?? 0).toFixed(0)}°
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Branch Perimeter
                </div>
                <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900">
                  {result.branchPerimeter.toFixed(dec)}
                  <span className="text-xs font-normal text-slate-400 ml-1">{unit}</span>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Saddle Cut Span
                </div>
                <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-blue-600">
                  {result.cutDepthSpan.toFixed(dec)}
                  <span className="text-xs font-normal text-slate-400 ml-1">{unit}</span>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Max Open Bevel
                </div>
                <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900">
                  +{result.maxBevelDeg.toFixed(1)}°
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Min Inside Bevel
                </div>
                <div
                  className={`mt-1 text-2xl font-mono font-semibold tabular-nums ${
                    result.innerInterferenceRisk ? 'text-amber-600' : 'text-slate-900'
                  }`}
                >
                  {result.minBevelDeg.toFixed(1)}°
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Mean Wall Bevel
                </div>
                <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900">
                  {result.avgAbsBevelDeg.toFixed(1)}°
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Saddle Contact
                </div>
                <div
                  className={`mt-1 text-2xl font-mono font-semibold tabular-nums ${
                    result.overhangPct > 0 ? 'text-amber-600' : 'text-emerald-600'
                  }`}
                >
                  {(100 - result.overhangPct).toFixed(0)}%
                </div>
              </div>
            </div>
          )}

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

          {/* Dual CAD Stage: 3D Joint Viewport + 1:1 Unwrapped Wrap Template */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* 3D Interactive Joint Viewport */}
            <div className="xl:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 border-b border-slate-200">
                <span className="text-xs font-semibold text-slate-800">
                  3D Joint Intersection Preview (Drag to Orbit)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.5, z - 0.15))}
                    className="px-2 py-0.5 text-xs font-mono bg-white border border-slate-300 rounded hover:bg-slate-100 cursor-pointer"
                  >
                    −
                  </button>
                  <span className="text-[11px] font-mono tabular-nums text-slate-600">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(2.2, z + 0.15))}
                    className="px-2 py-0.5 text-xs font-mono bg-white border border-slate-300 rounded hover:bg-slate-100 cursor-pointer"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!canvasRef.current) return;
                      const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.95);
                      const a = document.createElement('a');
                      a.href = dataUrl;
                      a.download = `FormMet-Joint-Model-${input.intersectionAngleDeg}deg.jpg`;
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                    }}
                    className="flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-sky-700 bg-sky-50 border border-sky-300 rounded hover:bg-sky-100 cursor-pointer whitespace-nowrap shadow-xs"
                    title="Export 3D Joint Model image as JPEG (Visual representation only, no text/specs)"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Export JPEG</span>
                  </button>
                </div>
              </div>

              <div className="relative bg-[#0B1120]">
                <canvas
                  ref={canvasRef}
                  className="w-full h-[340px] block cursor-grab active:cursor-grabbing touch-none"
                  onPointerDown={(e) => {
                    (e.target as HTMLElement).setPointerCapture(e.pointerId);
                    setDragging({ x: e.clientX, y: e.clientY, yaw, pitch });
                  }}
                  onPointerMove={(e) => {
                    if (!dragging) return;
                    setYaw(dragging.yaw + (e.clientX - dragging.x) * 0.55);
                    setPitch(
                      Math.max(-85, Math.min(85, dragging.pitch + (e.clientY - dragging.y) * 0.55))
                    );
                  }}
                  onPointerUp={() => setDragging(null)}
                />
                <div className="px-4 py-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                  <span className="flex items-center gap-3">
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-0.5 bg-sky-400 inline-block" /> Outer Cut
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-0.5 bg-amber-400 inline-block" /> Inner Wall
                    </span>
                  </span>
                  <span>
                    α={input.intersectionAngleDeg}° · Offset {input.lateralOffset.toFixed(1)} {unit}
                  </span>
                </div>
              </div>
            </div>

            {/* 1:1 Unwrapped Wrap-Around Cope Template */}
            <div className="xl:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-50 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-800">
                    Unwrapped Wrap Template
                  </span>
                  {dualActive && (
                    <div className="flex items-center bg-white border border-slate-300 rounded overflow-hidden">
                      {(
                        [
                          { id: 'dual', label: 'Dual' },
                          { id: 'endA', label: 'End A' },
                          { id: 'endB', label: 'End B' },
                        ] as const
                      ).map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setActiveWrapView(v.id)}
                          className={`px-2 py-0.5 text-[10px] font-medium border-r last:border-r-0 border-slate-200 cursor-pointer ${
                            activeWrapView === v.id
                              ? 'bg-blue-600 text-white'
                              : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => exportJointTemplateSVG(input, result, unit)}
                    className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3 h-3 text-blue-600" />
                    1:1 SVG
                  </button>
                  <button
                    type="button"
                    onClick={() => exportJointTemplatePDF(input, result, unit, '1to1')}
                    className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                    title="Export exact 1:1 actual-size printable PDF wrap-around cope template"
                  >
                    <Printer className="w-3 h-3 text-slate-700" />
                    1:1 PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => exportJointTemplatePDF(input, result, unit, 'fit-page')}
                    className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                    title="Export scaled Fit-to-Page single-sheet PDF cope template"
                  >
                    <Maximize2 className="w-3 h-3 text-amber-600" />
                    Fit PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => exportJointCAD(input, result, unit, '2d', 'dxf')}
                    className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                  >
                    <FileCode2 className="w-3 h-3 text-blue-600" />
                    2D DXF
                  </button>
                  <button
                    type="button"
                    onClick={() => exportJointCAD(input, result, unit, '2d', 'dwg')}
                    className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                  >
                    <FileCode2 className="w-3 h-3 text-indigo-600" />
                    2D DWG
                  </button>
                  <button
                    type="button"
                    onClick={() => exportJointCAD(input, result, unit, '2d', 'ai')}
                    className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                    title="Export 1:1 layered Adobe Illustrator (.ai) cope template"
                  >
                    <FileCode2 className="w-3 h-3 text-orange-600" />
                    2D .AI
                  </button>
                  <button
                    type="button"
                    onClick={() => exportJointCAD(input, result, unit, '3d', 'dxf')}
                    className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                  >
                    <FileCode2 className="w-3 h-3 text-emerald-600" />
                    3D DXF
                  </button>
                  <button
                    type="button"
                    onClick={() => exportJointCAD(input, result, unit, '3d', 'dwg')}
                    className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <FileCode2 className="w-3 h-3 text-emerald-700" />
                    3D DWG
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void import('../utils/stepIgesExporter').then((m) =>
                        m.exportJointStepIges(input, result, unit, 'step')
                      );
                    }}
                    className="flex items-center gap-1 px-2 py-1 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded hover:bg-teal-100 cursor-pointer whitespace-nowrap shrink-0"
                    title="Export native ISO 10303-21 STEP AP214 3D coped tube assembly (.step)"
                  >
                    <FileCode2 className="w-3 h-3 text-teal-700" />
                    3D STEP
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void import('../utils/stepIgesExporter').then((m) =>
                        m.exportJointStepIges(input, result, unit, 'iges')
                      );
                    }}
                    className="flex items-center gap-1 px-2 py-1 text-xs font-semibold text-cyan-800 bg-cyan-50 border border-cyan-200 rounded hover:bg-cyan-100 cursor-pointer whitespace-nowrap shrink-0"
                    title="Export native IGES 5.3 3D NURBS coped tube assembly (.igs)"
                  >
                    <FileCode2 className="w-3 h-3 text-cyan-700" />
                    3D IGES
                  </button>
                  <button
                    type="button"
                    onClick={() => exportJointCSV(input, result, unit)}
                    className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                  >
                    <FileSpreadsheet className="w-3 h-3 text-blue-600" />
                    CSV
                  </button>
                </div>
              </div>

              <div className="relative bg-[#0B1120] p-3">
                <svg
                  viewBox={unwrapSvg.viewBox}
                  className="w-full h-[316px] cursor-crosshair"
                  preserveAspectRatio="xMidYMid meet"
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const relX = (e.clientX - rect.left) / rect.width;
                    const approxIdx = Math.round(
                      Math.min(1, Math.max(0, (relX - 0.06) / 0.88)) * (activeSamples.length - 1)
                    );
                    setHoverIdx(approxIdx);
                  }}
                  onMouseLeave={() => setHoverIdx(null)}
                >
                  {/* Filled unwrapped tube body */}
                  <polygon
                    points={unwrapSvg.areaPoly}
                    fill="#1E3A8A"
                    fillOpacity={0.28}
                  />

                  {/* Quarter reference lines 0, 90, 180, 270, 360 */}
                  {[0, 0.25, 0.5, 0.75, 1.0].map((frac) => {
                    const x = frac * unwrapSvg.P;
                    const deg = Math.round(frac * 360);
                    return (
                      <g key={deg}>
                        <line
                          x1={x}
                          y1={0}
                          x2={x}
                          y2={unwrapSvg.totalH}
                          stroke={frac === 0 || frac === 1 ? '#10B981' : '#334155'}
                          strokeWidth={unwrapSvg.strokeW * (frac === 0 ? 0.95 : 0.65)}
                          strokeDasharray={`${unwrapSvg.strokeW * 2},${unwrapSvg.strokeW * 2}`}
                        />
                        <text
                          x={x}
                          y={-unwrapSvg.fontSize * 0.45}
                          textAnchor="middle"
                          fill={frac === 0 ? '#10B981' : '#94A3B8'}
                          fontSize={unwrapSvg.fontSize}
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          {deg}°
                        </text>
                      </g>
                    );
                  })}

                  {/* Square reference edge (only for single-end sleeve) */}
                  {!unwrapSvg.isDual && (
                    <line
                      x1={0}
                      y1={0}
                      x2={unwrapSvg.P}
                      y2={0}
                      stroke="#64748B"
                      strokeWidth={unwrapSvg.strokeW}
                    />
                  )}

                  {/* Inner Wall Contour */}
                  <path
                    d={unwrapSvg.innerPath}
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth={unwrapSvg.strokeW * 0.95}
                    strokeDasharray={`${unwrapSvg.strokeW * 3},${unwrapSvg.strokeW * 2}`}
                  />

                  {/* Weld Prep V-Bevel outer edge */}
                  {unwrapSvg.prepPath && (
                    <path
                      d={unwrapSvg.prepPath}
                      fill="none"
                      stroke="#10B981"
                      strokeWidth={unwrapSvg.strokeW * 0.95}
                    />
                  )}

                  {/* Outer Wall Cut Contour */}
                  <path
                    d={unwrapSvg.outerPath}
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth={unwrapSvg.strokeW * 1.45}
                  />

                  {/* End B Contours in Dual Wrap view */}
                  {unwrapSvg.isDual && unwrapSvg.outerBPath && (
                    <>
                      <path
                        d={unwrapSvg.innerBPath}
                        fill="none"
                        stroke="#F59E0B"
                        strokeWidth={unwrapSvg.strokeW * 0.95}
                        strokeDasharray={`${unwrapSvg.strokeW * 3},${unwrapSvg.strokeW * 2}`}
                      />
                      <path
                        d={unwrapSvg.outerBPath}
                        fill="none"
                        stroke="#38BDF8"
                        strokeWidth={unwrapSvg.strokeW * 1.45}
                      />
                    </>
                  )}

                  {/* Hovered vertical probe */}
                  {hoveredSample && (
                    <g>
                      <line
                        x1={hoveredSample.perimeterPos}
                        y1={0}
                        x2={hoveredSample.perimeterPos}
                        y2={unwrapSvg.totalH}
                        stroke="#E2E8F0"
                        strokeWidth={unwrapSvg.strokeW * 0.8}
                      />
                      <circle
                        cx={hoveredSample.perimeterPos}
                        cy={unwrapSvg.totalH - (hoveredSample.zOuter - activeMinZ)}
                        r={unwrapSvg.strokeW * 2.5}
                        fill="#FFFFFF"
                        stroke="#2563EB"
                        strokeWidth={unwrapSvg.strokeW}
                      />
                    </g>
                  )}
                </svg>

                {/* Live Hover Probe Readout */}
                <div className="mt-1 pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-300">
                  {hoveredSample ? (
                    <>
                      <span>
                        θ={hoveredSample.angleDeg.toFixed(0)}° · s={hoveredSample.perimeterPos.toFixed(1)} {unit}
                      </span>
                      <span className="text-sky-400">
                        Outer Cut: {(hoveredSample.zOuter - activeMinZ).toFixed(dec)} {unit}
                      </span>
                      <span className="text-amber-400">
                        Bevel: {hoveredSample.bevelAngleDeg >= 0 ? '+' : ''}
                        {hoveredSample.bevelAngleDeg.toFixed(1)}°
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-slate-400">
                        {dualActive
                          ? 'Green 0° line aligns both ends · Hover curve to inspect offsets'
                          : 'Hover unwrapped curve to inspect perimeter offsets & wall bevel angle'}
                      </span>
                      <span className="text-slate-400">
                        Total Width = {result.branchPerimeter.toFixed(dec)} {unit}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Circumferential Shop Marking & Bevel Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Circumferential Layout Offsets &amp; Local Cut Bevel Angles (15° Stations)
              </h3>
              <span className="text-xs font-mono text-slate-500">
                Positive Bevel = Outer wall proud · Negative Bevel = Grind inside relief
              </span>
            </div>
            <div className="overflow-x-auto max-h-[300px]">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="px-4 py-2 font-semibold">Clocking</th>
                    <th className="px-3 py-2 font-semibold text-right">Perimeter s ({unit})</th>
                    <th className="px-3 py-2 font-semibold text-right">Outer Cut ({unit})</th>
                    <th className="px-3 py-2 font-semibold text-right">Inner Wall ({unit})</th>
                    <th className="px-3 py-2 font-semibold text-right">Wall Bevel (°)</th>
                    <th className="px-3 py-2 font-semibold text-right">Dihedral (°)</th>
                    <th className="px-4 py-2 font-semibold text-right">Contact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                  {shopTableRows.map((row) => (
                    <tr
                      key={row.angleDeg}
                      onMouseEnter={() => setHoverIdx(row.index)}
                      onMouseLeave={() => setHoverIdx(null)}
                      className="hover:bg-blue-50/50 cursor-pointer"
                    >
                      <td className="px-4 py-2 font-semibold text-slate-900">
                        {row.angleDeg.toFixed(0)}°
                      </td>
                      <td className="px-3 py-2 text-right text-slate-700">
                        {row.perimeterPos.toFixed(dec)}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold text-blue-700">
                        {(row.zOuter - activeMinZ).toFixed(dec)}
                      </td>
                      <td className="px-3 py-2 text-right text-slate-700">
                        {(row.zInner - activeMinZ).toFixed(dec)}
                      </td>
                      <td
                        className={`px-3 py-2 text-right font-semibold ${
                          row.bevelAngleDeg < -35
                            ? 'text-amber-700'
                            : row.bevelAngleDeg > 35
                              ? 'text-blue-700'
                              : 'text-slate-900'
                        }`}
                      >
                        {row.bevelAngleDeg >= 0 ? '+' : ''}
                        {row.bevelAngleDeg.toFixed(1)}°
                      </td>
                      <td className="px-3 py-2 text-right text-slate-700">
                        {row.dihedralDeg.toFixed(1)}°
                      </td>
                      <td className="px-4 py-2 text-right">
                        {row.hitMain ? (
                          <span className="text-emerald-700">On Surface</span>
                        ) : (
                          <span className="text-amber-700">Overhang</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <EquationsVerifierDrawer
            title="Joint Profiling & Fishmouth Saddle Equations"
            subtitle="Analytical cylinder-cylinder intersection z(φ), branch perimeter & AWS D1.1 wall bevel"
            equations={buildJointProfileEquations(input, result, unit)}
          />
        </section>
      </div>
    </div>
  );
};
