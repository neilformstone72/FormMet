import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from './engineeringRefMath';

export type HeaderAlloyId = '304-stainless' | '321-stainless' | 'inconel-625' | 'mild-steel';
export type RunnerSegmentType = 'straight' | 'mandrel-bend' | 'pie-cut-bend';
export type HeaderPresetId =
  | 'ford-bdg-4cyl'
  | 'honda-k20-421'
  | 'bmw-s54-3cyl'
  | 'ls-v8-bank'
  | 'triumph-3cyl';

export interface RunnerSegment {
  id: string;
  type: RunnerSegmentType;
  lengthMm: number; // used when type === 'straight'
  bendAngleDeg: number; // used when bend
  clrMm: number; // centerline radius
  clockingTwistDeg: number; // rotation around tube axis before bend
  pieSlices: number; // number of slices when type === 'pie-cut-bend'
}

export interface HeaderRunnerCylinder {
  cylNo: number;
  label: string;
  portPos: { x: number; y: number; z: number };
  segments: RunnerSegment[];
}

export interface HeaderRunnerConfig {
  presetName: string;
  cylinders: number;
  tubeOdMm: number;
  tubeWallMm: number;
  alloy: HeaderAlloyId;
  targetLengthMm: number;
  toleranceMm: number;
  runners: HeaderRunnerCylinder[];
}

export interface ComputedRunnerSegment {
  segId: string;
  stepNo: number;
  type: RunnerSegmentType;
  arcOrStraightLenMm: number;
  bendAngleDeg: number;
  clockingTwistDeg: number;
  pieSlices: number;
  cutAnglesLabel: string;
}

export interface ComputedHeaderRunner {
  cylNo: number;
  label: string;
  centerlineLengthMm: number;
  deltaTargetMm: number;
  deltaMeanMm: number;
  withinTolerance: boolean;
  totalPieSlices: number;
  totalMandrelBends: number;
  estimatedMassGrams: number;
  endPoint: { x: number; y: number; z: number };
  pathPoints3D: Array<{ x: number; y: number; z: number }>;
  segments: ComputedRunnerSegment[];
}

export interface HeaderRunnerResult {
  runners: ComputedHeaderRunner[];
  minLengthMm: number;
  maxLengthMm: number;
  meanLengthMm: number;
  spreadMm: number;
  allWithinTolerance: boolean;
  totalTubeLengthMm: number;
  totalPieSlices: number;
  totalMandrelBends: number;
  totalMassKg: number;
  collectorTarget: { x: number; y: number; z: number };
}

export const HEADER_RUNNER_STORAGE_KEY = 'formmet.headerRunner.v1';

const ALLOY_DENSITY: Record<HeaderAlloyId, number> = {
  '304-stainless': 7930,
  '321-stainless': 8000,
  'inconel-625': 8440,
  'mild-steel': 7850,
};

function seg(
  id: string,
  type: RunnerSegmentType,
  lengthMm: number,
  bendAngleDeg: number,
  clrMm: number,
  clockingTwistDeg: number,
  pieSlices = 5
): RunnerSegment {
  return { id, type, lengthMm, bendAngleDeg, clrMm, clockingTwistDeg, pieSlices };
}

export function createHeaderRunnerPreset(presetId: HeaderPresetId): HeaderRunnerConfig {
  if (presetId === 'honda-k20-421') {
    return {
      presetName: 'K20A 4-2-1 Tri-Y Race Header',
      cylinders: 4,
      tubeOdMm: 44.45,
      tubeWallMm: 1.5,
      alloy: '304-stainless',
      targetLengthMm: 520,
      toleranceMm: 8,
      runners: [
        {
          cylNo: 1,
          label: 'Cyl 1 (Outer)',
          portPos: { x: 0, y: 0, z: -135 },
          segments: [
            seg('k1-1', 'straight', 85, 0, 68, 0),
            seg('k1-2', 'mandrel-bend', 0, 48, 68, 12),
            seg('k1-3', 'straight', 165, 0, 68, 0),
            seg('k1-4', 'pie-cut-bend', 0, 52, 58, -32, 4),
            seg('k1-5', 'straight', 160, 0, 68, 0),
          ],
        },
        {
          cylNo: 2,
          label: 'Cyl 2 (Inner)',
          portPos: { x: 0, y: 0, z: -45 },
          segments: [
            seg('k2-1', 'straight', 110, 0, 68, 0),
            seg('k2-2', 'mandrel-bend', 0, 58, 68, -18),
            seg('k2-3', 'straight', 155, 0, 68, 0),
            seg('k2-4', 'mandrel-bend', 0, 45, 68, 25),
            seg('k2-5', 'straight', 132, 0, 68, 0),
          ],
        },
        {
          cylNo: 3,
          label: 'Cyl 3 (Inner)',
          portPos: { x: 0, y: 0, z: 45 },
          segments: [
            seg('k3-1', 'straight', 112, 0, 68, 0),
            seg('k3-2', 'mandrel-bend', 0, 56, 68, 18),
            seg('k3-3', 'straight', 156, 0, 68, 0),
            seg('k3-4', 'mandrel-bend', 0, 46, 68, -24),
            seg('k3-5', 'straight', 131, 0, 68, 0),
          ],
        },
        {
          cylNo: 4,
          label: 'Cyl 4 (Outer)',
          portPos: { x: 0, y: 0, z: 135 },
          segments: [
            seg('k4-1', 'straight', 86, 0, 68, 0),
            seg('k4-2', 'mandrel-bend', 0, 48, 68, -12),
            seg('k4-3', 'straight', 164, 0, 68, 0),
            seg('k4-4', 'pie-cut-bend', 0, 52, 58, 32, 4),
            seg('k4-5', 'straight', 160, 0, 68, 0),
          ],
        },
      ],
    };
  }

  if (presetId === 'bmw-s54-3cyl') {
    return {
      presetName: 'BMW S50/S54 Twin 3-into-1 Bank',
      cylinders: 3,
      tubeOdMm: 42.4,
      tubeWallMm: 1.5,
      alloy: '321-stainless',
      targetLengthMm: 640,
      toleranceMm: 8,
      runners: [
        {
          cylNo: 1,
          label: 'Cyl 1 (Front Bank)',
          portPos: { x: 0, y: 0, z: -91 },
          segments: [
            seg('b1-1', 'straight', 95, 0, 65, 0),
            seg('b1-2', 'mandrel-bend', 0, 55, 65, -20),
            seg('b1-3', 'straight', 210, 0, 65, 0),
            seg('b1-4', 'pie-cut-bend', 0, 42, 60, 28, 4),
            seg('b1-5', 'straight', 228, 0, 65, 0),
          ],
        },
        {
          cylNo: 2,
          label: 'Cyl 2 (Mid Bank)',
          portPos: { x: 0, y: 0, z: 0 },
          segments: [
            seg('b2-1', 'straight', 135, 0, 65, 0),
            seg('b2-2', 'mandrel-bend', 0, 68, 65, 42),
            seg('b2-3', 'straight', 160, 0, 65, 0),
            seg('b2-4', 'mandrel-bend', 0, 58, 65, -40),
            seg('b2-5', 'straight', 202, 0, 65, 0),
          ],
        },
        {
          cylNo: 3,
          label: 'Cyl 3 (Rear Bank)',
          portPos: { x: 0, y: 0, z: 91 },
          segments: [
            seg('b3-1', 'straight', 95, 0, 65, 0),
            seg('b3-2', 'mandrel-bend', 0, 56, 65, 22),
            seg('b3-3', 'straight', 215, 0, 65, 0),
            seg('b3-4', 'pie-cut-bend', 0, 44, 60, -28, 4),
            seg('b3-5', 'straight', 220, 0, 65, 0),
          ],
        },
      ],
    };
  }

  if (presetId === 'ls-v8-bank') {
    return {
      presetName: 'LS V8 4-into-1 Long-Tube Bank',
      cylinders: 4,
      tubeOdMm: 47.6,
      tubeWallMm: 1.6,
      alloy: '304-stainless',
      targetLengthMm: 780,
      toleranceMm: 10,
      runners: [
        {
          cylNo: 1,
          label: 'Cyl 1 (Front)',
          portPos: { x: 0, y: 0, z: -165 },
          segments: [
            seg('v1-1', 'straight', 80, 0, 75, 0),
            seg('v1-2', 'mandrel-bend', 0, 72, 75, -15),
            seg('v1-3', 'straight', 285, 0, 75, 0),
            seg('v1-4', 'mandrel-bend', 0, 42, 75, 25),
            seg('v1-5', 'straight', 268, 0, 75, 0),
          ],
        },
        {
          cylNo: 3,
          label: 'Cyl 3 (Mid-Fwd)',
          portPos: { x: 0, y: 0, z: -55 },
          segments: [
            seg('v3-1', 'straight', 105, 0, 75, 0),
            seg('v3-2', 'mandrel-bend', 0, 78, 75, -35),
            seg('v3-3', 'straight', 235, 0, 75, 0),
            seg('v3-4', 'pie-cut-bend', 0, 56, 65, 40, 5),
            seg('v3-5', 'straight', 274, 0, 75, 0),
          ],
        },
        {
          cylNo: 5,
          label: 'Cyl 5 (Mid-Rear)',
          portPos: { x: 0, y: 0, z: 55 },
          segments: [
            seg('v5-1', 'straight', 110, 0, 75, 0),
            seg('v5-2', 'mandrel-bend', 0, 76, 75, 32),
            seg('v5-3', 'straight', 235, 0, 75, 0),
            seg('v5-4', 'pie-cut-bend', 0, 54, 65, -38, 5),
            seg('v5-5', 'straight', 275, 0, 75, 0),
          ],
        },
        {
          cylNo: 7,
          label: 'Cyl 7 (Rear)',
          portPos: { x: 0, y: 0, z: 165 },
          segments: [
            seg('v7-1', 'straight', 85, 0, 75, 0),
            seg('v7-2', 'mandrel-bend', 0, 70, 75, 18),
            seg('v7-3', 'straight', 280, 0, 75, 0),
            seg('v7-4', 'mandrel-bend', 0, 44, 75, -24),
            seg('v7-5', 'straight', 265, 0, 75, 0),
          ],
        },
      ],
    };
  }

  if (presetId === 'triumph-3cyl') {
    return {
      presetName: '3-Cyl 3-into-1 Endurance Header',
      cylinders: 3,
      tubeOdMm: 38.1,
      tubeWallMm: 1.5,
      alloy: '304-stainless',
      targetLengthMm: 580,
      toleranceMm: 6,
      runners: [
        {
          cylNo: 1,
          label: 'Cyl 1 (Left)',
          portPos: { x: 0, y: 0, z: -85 },
          segments: [
            seg('t1-1', 'straight', 90, 0, 58, 0),
            seg('t1-2', 'mandrel-bend', 0, 58, 58, -22),
            seg('t1-3', 'straight', 190, 0, 58, 0),
            seg('t1-4', 'pie-cut-bend', 0, 45, 52, 24, 4),
            seg('t1-5', 'straight', 200, 0, 58, 0),
          ],
        },
        {
          cylNo: 2,
          label: 'Cyl 2 (Center)',
          portPos: { x: 0, y: 0, z: 0 },
          segments: [
            seg('t2-1', 'straight', 120, 0, 58, 0),
            seg('t2-2', 'mandrel-bend', 0, 70, 58, 35),
            seg('t2-3', 'straight', 140, 0, 58, 0),
            seg('t2-4', 'mandrel-bend', 0, 60, 58, -32),
            seg('t2-5', 'straight', 188, 0, 58, 0),
          ],
        },
        {
          cylNo: 3,
          label: 'Cyl 3 (Right)',
          portPos: { x: 0, y: 0, z: 85 },
          segments: [
            seg('t3-1', 'straight', 92, 0, 58, 0),
            seg('t3-2', 'mandrel-bend', 0, 58, 58, 22),
            seg('t3-3', 'straight', 188, 0, 58, 0),
            seg('t3-4', 'pie-cut-bend', 0, 45, 52, -24, 4),
            seg('t3-5', 'straight', 200, 0, 58, 0),
          ],
        },
      ],
    };
  }

  // Default: Ford BDG / Pinto Gr.4 4-into-1
  return {
    presetName: 'Ford BDG / Pinto Gr.4 4-into-1',
    cylinders: 4,
    tubeOdMm: 44.45,
    tubeWallMm: 1.5,
    alloy: '304-stainless',
    targetLengthMm: 710,
    toleranceMm: 8,
    runners: [
      {
        cylNo: 1,
        label: 'Cyl 1 (Front)',
        portPos: { x: 0, y: 0, z: -144 },
        segments: [
          seg('f1-1', 'straight', 95, 0, 68, 0),
          seg('f1-2', 'mandrel-bend', 0, 62, 68, -14),
          seg('f1-3', 'straight', 240, 0, 68, 0),
          seg('f1-4', 'pie-cut-bend', 0, 46, 58, 28, 4),
          seg('f1-5', 'straight', 255, 0, 68, 0),
        ],
      },
      {
        cylNo: 2,
        label: 'Cyl 2 (Mid-Front)',
        portPos: { x: 0, y: 0, z: -48 },
        segments: [
          seg('f2-1', 'straight', 120, 0, 68, 0),
          seg('f2-2', 'mandrel-bend', 0, 68, 68, -32),
          seg('f2-3', 'straight', 205, 0, 68, 0),
          seg('f2-4', 'mandrel-bend', 0, 54, 68, 36),
          seg('f2-5', 'straight', 240, 0, 68, 0),
        ],
      },
      {
        cylNo: 3,
        label: 'Cyl 3 (Mid-Rear)',
        portPos: { x: 0, y: 0, z: 48 },
        segments: [
          seg('f3-1', 'straight', 122, 0, 68, 0),
          seg('f3-2', 'mandrel-bend', 0, 66, 68, 30),
          seg('f3-3', 'straight', 208, 0, 68, 0),
          seg('f3-4', 'mandrel-bend', 0, 54, 68, -34),
          seg('f3-5', 'straight', 238, 0, 68, 0),
        ],
      },
      {
        cylNo: 4,
        label: 'Cyl 4 (Rear)',
        portPos: { x: 0, y: 0, z: 144 },
        segments: [
          seg('f4-1', 'straight', 98, 0, 68, 0),
          seg('f4-2', 'mandrel-bend', 0, 62, 68, 15),
          seg('f4-3', 'straight', 238, 0, 68, 0),
          seg('f4-4', 'pie-cut-bend', 0, 46, 58, -28, 4),
          seg('f4-5', 'straight', 252, 0, 68, 0),
        ],
      },
    ],
  };
}

export function loadHeaderRunnerConfig(): HeaderRunnerConfig {
  const def = createHeaderRunnerPreset('ford-bdg-4cyl');
  try {
    const raw = window.localStorage.getItem(HEADER_RUNNER_STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.runners) && parsed.runners.length > 0) {
      return { ...def, ...parsed };
    }
    return def;
  } catch {
    return def;
  }
}

export function saveHeaderRunnerConfig(cfg: HeaderRunnerConfig): void {
  try {
    window.localStorage.setItem(HEADER_RUNNER_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage quota errors
  }
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

function add3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}
function scale3(v: Vec3, s: number): Vec3 {
  return { x: v.x * s, y: v.y * s, z: v.z * s };
}
function cross3(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}
function norm3(v: Vec3): Vec3 {
  const l = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / l, y: v.y / l, z: v.z / l };
}

export function calculateHeaderRunners(config: HeaderRunnerConfig): HeaderRunnerResult {
  const od = Math.max(20, config.tubeOdMm || 44.45);
  const wall = Math.max(0.8, Math.min(od * 0.35, config.tubeWallMm || 1.5));
  const id = Math.max(0, od - 2 * wall);
  const areaMm2 = (Math.PI / 4) * (od * od - id * id);
  const density = ALLOY_DENSITY[config.alloy] ?? 7930;
  const kgPerMm = (areaMm2 * density) / 1_000_000_000;
  const targetLen = Math.max(150, config.targetLengthMm || 710);
  const tol = Math.max(1, config.toleranceMm || 8);

  const rawRunners = config.runners.map((cyl) => {
    let pos: Vec3 = { ...cyl.portPos };
    // Initial frame: exit exhaust port along +X, bend normal initially -Y (downward toward sump/chassis rail)
    let tangent: Vec3 = { x: 1, y: 0, z: 0 };
    let normal: Vec3 = { x: 0, y: -1, z: 0 };
    const pathPoints3D: Vec3[] = [{ ...pos }];

    let totalLen = 0;
    let totalPieSlices = 0;
    let totalMandrelBends = 0;
    const computedSegs: ComputedRunnerSegment[] = [];

    cyl.segments.forEach((s, idx) => {
      if (s.type === 'straight') {
        const len = Math.max(0, s.lengthMm || 0);
        pos = add3(pos, scale3(tangent, len));
        pathPoints3D.push({ ...pos });
        totalLen += len;
        computedSegs.push({
          segId: s.id,
          stepNo: idx + 1,
          type: s.type,
          arcOrStraightLenMm: Number(len.toFixed(1)),
          bendAngleDeg: 0,
          clockingTwistDeg: 0,
          pieSlices: 0,
          cutAnglesLabel: `Straight cut ${len.toFixed(0)} mm (0°/0°)`,
        });
      } else {
        const angleDeg = Math.max(1, Math.min(180, s.bendAngleDeg || 0));
        const clr = Math.max(od * 0.9, s.clrMm || od * 1.5);
        const twistRad = ((s.clockingTwistDeg || 0) * Math.PI) / 180;
        const binormal = norm3(cross3(tangent, normal));
        // Rotate normal vector around tangent by clocking twist angle
        const rotatedNormal = norm3({
          x: normal.x * Math.cos(twistRad) + binormal.x * Math.sin(twistRad),
          y: normal.y * Math.cos(twistRad) + binormal.y * Math.sin(twistRad),
          z: normal.z * Math.cos(twistRad) + binormal.z * Math.sin(twistRad),
        });

        const thetaRad = (angleDeg * Math.PI) / 180;
        const arcLen = clr * thetaRad;
        const steps = Math.max(4, Math.ceil(angleDeg / 12));
        const arcCenter = add3(pos, scale3(rotatedNormal, clr));
        const radialStart = scale3(rotatedNormal, -1); // from center to pos

        for (let k = 1; k <= steps; k++) {
          const a = (thetaRad * k) / steps;
          const pt = add3(
            arcCenter,
            add3(scale3(radialStart, clr * Math.cos(a)), scale3(tangent, clr * Math.sin(a)))
          );
          pathPoints3D.push(pt);
        }

        // Update position and frame at end of arc
        pos = pathPoints3D[pathPoints3D.length - 1];
        const nextTangent = norm3(
          add3(scale3(tangent, Math.cos(thetaRad)), scale3(rotatedNormal, Math.sin(thetaRad)))
        );
        const nextNormal = norm3(
          add3(scale3(rotatedNormal, Math.cos(thetaRad)), scale3(tangent, -Math.sin(thetaRad)))
        );
        tangent = nextTangent;
        normal = nextNormal;

        totalLen += arcLen;
        const slices = s.type === 'pie-cut-bend' ? Math.max(1, Math.round(s.pieSlices || 4)) : 0;
        if (s.type === 'pie-cut-bend') {
          totalPieSlices += slices;
        } else {
          totalMandrelBends += 1;
        }
        const halfSliceDeg = slices > 0 ? angleDeg / (2 * slices) : 0;
        computedSegs.push({
          segId: s.id,
          stepNo: idx + 1,
          type: s.type,
          arcOrStraightLenMm: Number(arcLen.toFixed(1)),
          bendAngleDeg: Number(angleDeg.toFixed(1)),
          clockingTwistDeg: Number((s.clockingTwistDeg || 0).toFixed(1)),
          pieSlices: slices,
          cutAnglesLabel:
            s.type === 'pie-cut-bend'
              ? `${slices}× pies @ ${halfSliceDeg.toFixed(1)}° half-cut (${(halfSliceDeg * 2).toFixed(1)}° wedge)`
              : `Mandrel ${angleDeg.toFixed(0)}° @ CLR ${clr.toFixed(0)} mm`,
        });
      }
    });

    return {
      cylNo: cyl.cylNo,
      label: cyl.label,
      centerlineLengthMm: Number(totalLen.toFixed(1)),
      totalPieSlices,
      totalMandrelBends,
      estimatedMassGrams: Math.round(totalLen * kgPerMm * 1000),
      endPoint: {
        x: Number(pos.x.toFixed(1)),
        y: Number(pos.y.toFixed(1)),
        z: Number(pos.z.toFixed(1)),
      },
      pathPoints3D,
      segments: computedSegs,
    };
  });

  const lengths = rawRunners.map((r) => r.centerlineLengthMm);
  const minLengthMm = lengths.length > 0 ? Math.min(...lengths) : 0;
  const maxLengthMm = lengths.length > 0 ? Math.max(...lengths) : 0;
  const meanLengthMm =
    lengths.length > 0 ? lengths.reduce((a, b) => a + b, 0) / lengths.length : 0;
  const spreadMm = Number((maxLengthMm - minLengthMm).toFixed(1));

  const runners: ComputedHeaderRunner[] = rawRunners.map((r) => {
    const deltaTargetMm = Number((r.centerlineLengthMm - targetLen).toFixed(1));
    const deltaMeanMm = Number((r.centerlineLengthMm - meanLengthMm).toFixed(1));
    return {
      ...r,
      deltaTargetMm,
      deltaMeanMm,
      withinTolerance: Math.abs(deltaTargetMm) <= tol,
    };
  });

  const totalTubeLengthMm = Number(lengths.reduce((a, b) => a + b, 0).toFixed(1));
  const totalPieSlices = runners.reduce((a, r) => a + r.totalPieSlices, 0);
  const totalMandrelBends = runners.reduce((a, r) => a + r.totalMandrelBends, 0);
  const totalMassKg = Number(((totalTubeLengthMm * kgPerMm)).toFixed(2));
  const collectorTarget =
    runners.length > 0
      ? {
          x: Number((runners.reduce((a, r) => a + r.endPoint.x, 0) / runners.length).toFixed(1)),
          y: Number((runners.reduce((a, r) => a + r.endPoint.y, 0) / runners.length).toFixed(1)),
          z: Number((runners.reduce((a, r) => a + r.endPoint.z, 0) / runners.length).toFixed(1)),
        }
      : { x: 0, y: 0, z: 0 };

  return {
    runners,
    minLengthMm: Number(minLengthMm.toFixed(1)),
    maxLengthMm: Number(maxLengthMm.toFixed(1)),
    meanLengthMm: Number(meanLengthMm.toFixed(1)),
    spreadMm,
    allWithinTolerance: runners.every((r) => r.withinTolerance),
    totalTubeLengthMm,
    totalPieSlices,
    totalMandrelBends,
    totalMassKg,
    collectorTarget,
  };
}

export function exportHeaderRunnerCSV(
  config: HeaderRunnerConfig,
  result: HeaderRunnerResult
) {
  const lines = [
    `# FormMetal Equal-Length Header Runner Build Schedule — ${config.presetName}`,
    `# Tube OD=${config.tubeOdMm}mm Wall=${config.tubeWallMm}mm Alloy=${config.alloy} Target=${config.targetLengthMm}mm (+/-${config.toleranceMm}mm)`,
    'Cylinder,Step,Segment_Type,Length_or_Arc_mm,Bend_Deg,Clock_Twist_Deg,Pie_Slices,Shop_Cut_Note,Total_Runner_mm,Delta_Target_mm',
  ];
  for (const r of result.runners) {
    for (const s of r.segments) {
      lines.push(
        [
          `"${r.label}"`,
          s.stepNo,
          s.type,
          s.arcOrStraightLenMm,
          s.bendAngleDeg,
          s.clockingTwistDeg,
          s.pieSlices,
          `"${s.cutAnglesLabel}"`,
          r.centerlineLengthMm,
          r.deltaTargetMm,
        ].join(',')
      );
    }
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `formmetal-header-runners.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportHeaderRunnerPDF(
  config: HeaderRunnerConfig,
  result: HeaderRunnerResult,
  unit: UnitSystem
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(`EQUAL-LENGTH HEADER BUILD SHEET — ${config.presetName.toUpperCase()}`, 14, 10);
  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `TUBE Ø${fmtLen(config.tubeOdMm, unit, 1, 2)} x ${fmtLen(config.tubeWallMm, unit, 1, 2)} (${config.alloy.toUpperCase()})  |  TARGET ${fmtLen(config.targetLengthMm, unit, 0, 1)} ±${config.toleranceMm}mm  |  SPREAD ${result.spreadMm}mm`,
    14,
    17
  );

  autoTable(doc, {
    startY: 28,
    head: [['Cylinder', 'Centerline Len', 'Δ Target', 'Status', 'Mandrel Bends', 'Pie Slices', 'Est. Mass']],
    body: result.runners.map((r) => [
      r.label,
      fmtLen(r.centerlineLengthMm, unit, 1, 2),
      `${r.deltaTargetMm >= 0 ? '+' : ''}${r.deltaTargetMm} mm`,
      r.withinTolerance ? 'EQUAL PASS' : 'ADJUST',
      String(r.totalMandrelBends),
      String(r.totalPieSlices),
      `${r.estimatedMassGrams} g`,
    ]),
    styles: { fontSize: 8.5, cellPadding: 2.3 },
    headStyles: { fillColor: [30, 58, 138] },
  });

  const afterSummaryY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 85;
  const stepRows: string[][] = [];
  for (const r of result.runners) {
    for (const s of r.segments) {
      stepRows.push([
        r.label,
        `#${s.stepNo}`,
        s.type === 'straight' ? 'Straight' : s.type === 'mandrel-bend' ? 'Mandrel' : 'Pie-Cut',
        `${s.arcOrStraightLenMm} mm`,
        s.bendAngleDeg > 0 ? `${s.bendAngleDeg}°` : '—',
        `${s.clockingTwistDeg}°`,
        s.cutAnglesLabel,
      ]);
    }
  }

  autoTable(doc, {
    startY: afterSummaryY + 6,
    head: [['Runner', 'Step', 'Type', 'Cut / Arc', 'Angle', 'Clocking', 'Workshop Setup / Pie-Cut Spec']],
    body: stepRows,
    styles: { fontSize: 7.5, cellPadding: 1.8 },
    headStyles: { fillColor: [51, 65, 85] },
  });

  doc.save('formmetal-equal-length-header-build.pdf');
}
