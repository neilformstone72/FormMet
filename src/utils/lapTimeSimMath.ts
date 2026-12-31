// ============================================================================
// FIRST-PRINCIPLES QUASI-STEADY-STATE (QSS) BACKWARD-FORWARD LAP-TIME SOLVER
// Uses exact 4-wheel lateral load-transfer cornering G, traction-limited
// longitudinal acceleration with gear upshift torque cuts, and coupled
// front/rear brake-bias deceleration across arbitrary straight/corner tracks.
// ============================================================================

import {
  calculateTransmissionSetup,
  interpolateEngineTorqueNm,
} from './transmissionMath';
import {
  evaluateTireFriction,
  G_ACCEL,
  ISA_AIR_DENSITY,
  MS_TO_KMH,
  MS_TO_MPH,
  simulateVehiclePerformance,
  solveSteadyStateCorneringG,
  type PerformanceSimInput,
} from './performanceSimMath';

export interface TrackSegment {
  id: string;
  name: string;
  kind: 'straight' | 'corner';
  lengthM: number;
  radiusM?: number; // Required when kind === 'corner'
  gradePct?: number; // Positive = uphill, negative = downhill
}

export interface TrackConfig {
  id: string;
  name: string;
  isClosedCircuit: boolean; // true = flying lap (cyclic), false = standing start sprint/hillclimb
  officialLengthNote: string;
  segments: TrackSegment[];
}

export const TRACK_PRESETS: TrackConfig[] = [
  {
    id: 'brands-hatch-indy',
    name: 'Brands Hatch Indy (1,944 m)',
    isClosedCircuit: true,
    officialLengthNote:
      'Official MSV length 1,944 m (1.208 mi). Corner radii & gradients are editable geometric club-circuit approximations.',
    segments: [
      { id: 'bhi-1', name: 'Brabham Straight', kind: 'straight', lengthM: 360, gradePct: 0 },
      { id: 'bhi-2', name: 'Paddock Hill Bend', kind: 'corner', lengthM: 155, radiusM: 58, gradePct: -4 },
      { id: 'bhi-3', name: 'Hailwoods Dip Climb', kind: 'straight', lengthM: 135, gradePct: 5 },
      { id: 'bhi-4', name: 'Druids Hairpin', kind: 'corner', lengthM: 110, radiusM: 24, gradePct: 0 },
      { id: 'bhi-5', name: 'Graham Hill Descent', kind: 'straight', lengthM: 110, gradePct: -5 },
      { id: 'bhi-6', name: 'Graham Hill Bend', kind: 'corner', lengthM: 125, radiusM: 45, gradePct: -1 },
      { id: 'bhi-7', name: 'Cooper Straight', kind: 'straight', lengthM: 290, gradePct: 1 },
      { id: 'bhi-8', name: 'Surtees', kind: 'corner', lengthM: 130, radiusM: 62, gradePct: 2 },
      { id: 'bhi-9', name: 'McLaren Approach', kind: 'straight', lengthM: 155, gradePct: 1 },
      { id: 'bhi-10', name: 'Clearways', kind: 'corner', lengthM: 165, radiusM: 72, gradePct: 0 },
      { id: 'bhi-11', name: 'Clark Curve', kind: 'corner', lengthM: 209, radiusM: 115, gradePct: 1 },
    ],
  },
  {
    id: 'silverstone-national',
    name: 'Silverstone National (2,639 m)',
    isClosedCircuit: true,
    officialLengthNote:
      'Official length 2,639 m (1.640 mi). Corner radii are editable geometric club-circuit approximations.',
    segments: [
      { id: 'sn-1', name: 'National Pit Straight', kind: 'straight', lengthM: 480, gradePct: 0 },
      { id: 'sn-2', name: 'Copse Corner', kind: 'corner', lengthM: 195, radiusM: 105, gradePct: 0 },
      { id: 'sn-3', name: 'Maggotts Approach', kind: 'straight', lengthM: 235, gradePct: 0 },
      { id: 'sn-4', name: 'Maggotts Link', kind: 'corner', lengthM: 145, radiusM: 55, gradePct: 0 },
      { id: 'sn-5', name: 'Wellington Straight', kind: 'straight', lengthM: 660, gradePct: 0 },
      { id: 'sn-6', name: 'Brooklands', kind: 'corner', lengthM: 145, radiusM: 38, gradePct: 0 },
      { id: 'sn-7', name: 'Luffield Complex', kind: 'corner', lengthM: 225, radiusM: 32, gradePct: 0 },
      { id: 'sn-8', name: 'Woodcote', kind: 'corner', lengthM: 220, radiusM: 110, gradePct: 0 },
      { id: 'sn-9', name: 'Pit Exit Sweep', kind: 'straight', lengthM: 334, gradePct: 0 },
    ],
  },
  {
    id: 'cadwell-park-full',
    name: 'Cadwell Park Full (3,540 m)',
    isClosedCircuit: true,
    officialLengthNote:
      'Official MSV car circuit length 3,540 m (2.20 mi). Corner radii & gradients are editable approximations.',
    segments: [
      { id: 'cp-1', name: 'Start / Finish', kind: 'straight', lengthM: 285, gradePct: 1 },
      { id: 'cp-2', name: 'Coppice', kind: 'corner', lengthM: 165, radiusM: 88, gradePct: 4 },
      { id: 'cp-3', name: 'Charlies 1 & 2', kind: 'corner', lengthM: 230, radiusM: 48, gradePct: 1 },
      { id: 'cp-4', name: 'Park Straight', kind: 'straight', lengthM: 610, gradePct: 0 },
      { id: 'cp-5', name: 'Park Corner', kind: 'corner', lengthM: 120, radiusM: 32, gradePct: 0 },
      { id: 'cp-6', name: 'Chris Curve', kind: 'corner', lengthM: 160, radiusM: 54, gradePct: 0 },
      { id: 'cp-7', name: 'Gooseneck', kind: 'corner', lengthM: 150, radiusM: 30, gradePct: -5 },
      { id: 'cp-8', name: 'Mansfield Approach', kind: 'straight', lengthM: 250, gradePct: -4 },
      { id: 'cp-9', name: 'Mansfield', kind: 'corner', lengthM: 125, radiusM: 26, gradePct: 0 },
      { id: 'cp-10', name: 'Mountain Climb', kind: 'straight', lengthM: 225, gradePct: 7 },
      { id: 'cp-11', name: 'Hall Bends', kind: 'corner', lengthM: 380, radiusM: 34, gradePct: -1 },
      { id: 'cp-12', name: 'Hairpin', kind: 'corner', lengthM: 95, radiusM: 18, gradePct: 0 },
      { id: 'cp-13', name: 'Barn Approach', kind: 'straight', lengthM: 235, gradePct: 1 },
      { id: 'cp-14', name: 'Barn Corner', kind: 'corner', lengthM: 130, radiusM: 46, gradePct: 1 },
      { id: 'cp-15', name: 'Finish Climb', kind: 'straight', lengthM: 380, gradePct: 2 },
    ],
  },
  {
    id: 'club-hillclimb-1000m',
    name: 'Club Hillclimb / Sprint (1,000 m Standing Start)',
    isClosedCircuit: false,
    officialLengthNote:
      'Representative 1,000 m standing-start club sprint/hillclimb template. Edit any straight or corner below to match your venue.',
    segments: [
      { id: 'hc-1', name: 'Launch Straight', kind: 'straight', lengthM: 210, gradePct: 3 },
      { id: 'hc-2', name: 'Opening Sweeper', kind: 'corner', lengthM: 120, radiusM: 65, gradePct: 4 },
      { id: 'hc-3', name: 'Short Chute', kind: 'straight', lengthM: 130, gradePct: 5 },
      { id: 'hc-4', name: 'Tight Hairpin', kind: 'corner', lengthM: 75, radiusM: 19, gradePct: 4 },
      { id: 'hc-5', name: 'Mid Straight', kind: 'straight', lengthM: 180, gradePct: 5 },
      { id: 'hc-6', name: 'Fast Esses', kind: 'corner', lengthM: 135, radiusM: 52, gradePct: 3 },
      { id: 'hc-7', name: 'Finish Dash', kind: 'straight', lengthM: 150, gradePct: 2 },
    ],
  },
];

export interface LapTracePoint {
  distanceM: number;
  timeSec: number;
  speedMph: number;
  speedKmh: number;
  latG: number;
  longG: number;
  gear: number;
  mode: 'accel' | 'brake' | 'corner' | 'vmax';
  segmentName: string;
}

export interface LapSegmentSummary {
  id: string;
  name: string;
  kind: 'straight' | 'corner';
  lengthM: number;
  radiusM?: number;
  timeSec: number;
  entrySpeedMph: number;
  minSpeedMph: number;
  maxSpeedMph: number;
  exitSpeedMph: number;
  entrySpeedKmh: number;
  minSpeedKmh: number;
  maxSpeedKmh: number;
  exitSpeedKmh: number;
  peakLatG: number;
}

export interface LapSimResult {
  trackName: string;
  isClosedCircuit: boolean;
  totalDistanceM: number;
  totalLapTimeSec: number;
  avgSpeedMph: number;
  avgSpeedKmh: number;
  maxSpeedMph: number;
  maxSpeedKmh: number;
  minSpeedMph: number;
  minSpeedKmh: number;
  pctFullThrottle: number;
  pctBraking: number;
  pctCornerLimited: number;
  segmentSummaries: LapSegmentSummary[];
  trace: LapTracePoint[];
}

export function formatLapTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '—';
  const mins = Math.floor(sec / 60);
  const rem = sec - mins * 60;
  if (mins <= 0) return `${rem.toFixed(2)} s`;
  return `${mins}:${rem < 10 ? '0' : ''}${rem.toFixed(2)}`;
}

/**
 * Exact QSS Backward-Forward Point-Mass Lap-Time Simulator (ds = 2.0 m).
 */
export function simulateLapTime(
  input: PerformanceSimInput,
  track: TrackConfig
): LapSimResult {
  const perf = simulateVehiclePerformance(input);
  const runningMassKg = perf.runningMassKg;
  const staticFrontFrac = Math.max(0.25, Math.min(0.75, (input.staticFrontPct || 53) / 100));
  const wheelbaseM = Math.max(1.4, (input.wheelbaseMm || 2408) / 1000);
  const frontTrackM = Math.max(0.95, (input.frontTrackMm || 1410) / 1000);
  const rearTrackM = Math.max(0.95, (input.rearTrackMm || 1390) / 1000);
  const cgHeightM = Math.max(0.18, (input.cgHeightMm || 455) / 1000);
  const frontRollFrac = Math.max(
    0.2,
    Math.min(0.85, (input.frontRollStiffnessPct || 56) / 100)
  );
  const frontBrakeFrac = Math.max(
    0.45,
    Math.min(0.85, (input.frontBrakeBiasPct || 68) / 100)
  );
  const muPeak = Math.max(0.35, Math.min(2.4, input.tireMuPeak || 1.05));
  const loadSensitivity = Math.max(0, Math.min(0.3, input.tireLoadSensitivity ?? 0.1));
  const crr = Math.max(0.005, Math.min(0.06, input.rollingCoeffCrr || 0.015));
  const cdA = Math.max(0.15, Math.min(2.5, input.dragCdA || 0.72));
  const clA = Math.max(-0.5, Math.min(3.5, input.downforceClA ?? 0));
  const aeroFrontFrac = Math.max(0.1, Math.min(0.9, (input.aeroFrontPct || 40) / 100));
  const airDensity = Math.max(0.8, Math.min(1.5, input.airDensityKgM3 || ISA_AIR_DENSITY));
  const shiftTimeSec = Math.max(0.02, Math.min(1.0, input.shiftTimeSec ?? 0.22));
  const wheelInertiaFrac = Math.max(0, Math.min(0.15, (input.wheelInertiaFactorPct ?? 3.5) / 100));
  const engineInertiaKgM2 = Math.max(0.02, Math.min(1.0, input.engineInertiaKgM2 ?? 0.18));
  const diffFactor = input.diffType === 'open' ? 0.9 : 1.0;

  const txResult = calculateTransmissionSetup(input.drivetrain, runningMassKg, 70, {
    dragCdA: cdA,
    rollingCoeffCrr: crr,
  });
  const gearRows = txResult.rows;
  const rw = txResult.loadedRollingRadiusM;
  const eff = Math.max(
    0.65,
    Math.min(0.97, 1 - (input.drivetrain.drivetrainLossPct || 12) / 100)
  );
  const redlineRpm = Math.max(3000, input.drivetrain.redlineRpm || 7800);
  const launchRpm = Math.max(1800, Math.min(redlineRpm - 300, input.launchRpm || 4200));
  const vMaxMs = Math.max(15, perf.topSpeedKmh / MS_TO_KMH);

  const latParams = {
    massKg: runningMassKg,
    staticFrontFrac,
    frontTrackM,
    rearTrackM,
    cgHeightM,
    frontRollFrac,
    muPeak,
    loadSensitivity,
    downforceClA: clA,
    aeroFrontFrac,
    airDensity,
  };

  // Discretize track segments into ds = 2.0 m spatial nodes
  const ds = 2.0;
  interface SpatialNode {
    sM: number;
    segIdx: number;
    radiusM: number; // Infinity for straight
    gradeSin: number;
    vApexMs: number;
    maxLatGAtApex: number;
  }

  const validSegments = track.segments.filter((s) => s.lengthM >= 4);
  const nodes: SpatialNode[] = [];
  let cursorS = 0;

  for (let sIdx = 0; sIdx < validSegments.length; sIdx++) {
    const seg = validSegments[sIdx];
    const isCorner = seg.kind === 'corner' && (seg.radiusM ?? 0) > 2;
    const rad = isCorner ? Math.max(5, seg.radiusM!) : Infinity;
    const gradeRad = Math.atan((seg.gradePct ?? 0) / 100);
    const gradeSin = Math.sin(gradeRad);

    let vApex = vMaxMs;
    let maxLatG = 0;
    if (isCorner) {
      let vc = Math.sqrt(Math.max(0.25, perf.mechCorneringG) * G_ACCEL * rad);
      let latRes = solveSteadyStateCorneringG(Math.min(vc, vMaxMs), latParams);
      for (let it = 0; it < 6; it++) {
        vc = Math.min(vMaxMs, Math.sqrt(Math.max(0.08, latRes.maxLatG) * G_ACCEL * rad));
        latRes = solveSteadyStateCorneringG(vc, latParams);
      }
      vApex = Math.min(vMaxMs, vc);
      maxLatG = latRes.maxLatG;
    }

    const steps = Math.max(2, Math.round(seg.lengthM / ds));
    for (let k = 0; k < steps; k++) {
      nodes.push({
        sM: cursorS + (k * seg.lengthM) / steps,
        segIdx: sIdx,
        radiusM: rad,
        gradeSin,
        vApexMs: vApex,
        maxLatGAtApex: maxLatG,
      });
    }
    cursorS += seg.lengthM;
  }

  const N = nodes.length;
  if (N < 2) {
    return {
      trackName: track.name,
      isClosedCircuit: track.isClosedCircuit,
      totalDistanceM: 0,
      totalLapTimeSec: 0,
      avgSpeedMph: 0,
      avgSpeedKmh: 0,
      maxSpeedMph: 0,
      maxSpeedKmh: 0,
      minSpeedMph: 0,
      minSpeedKmh: 0,
      pctFullThrottle: 0,
      pctBraking: 0,
      pctCornerLimited: 0,
      segmentSummaries: [],
      trace: [],
    };
  }

  // Physics helpers for spatial forward/backward integration
  const weightN = runningMassKg * G_ACCEL;
  const refCornerLoadN = weightN / 4;
  const mBrake = runningMassKg * (1 + wheelInertiaFrac);

  const evalMaxForwardAccel = (
    vMs: number,
    gradeSin: number,
    radiusM: number,
    maxLatGAtApex: number
  ): { accelMs2: number; gear: number } => {
    const aeroDragN = 0.5 * airDensity * cdA * vMs * vMs;
    const aeroDownN = 0.5 * airDensity * clA * vMs * vMs;
    const rollingN = crr * Math.max(0, weightN + aeroDownN);
    const gradeN = weightN * gradeSin;
    const resistiveN = aeroDragN + rollingN + gradeN;

    // Best gear below redline
    let bestForceN = 0;
    let bestGearIdx = Math.max(0, gearRows.length - 1);
    let bestEffMass = runningMassKg * (1 + wheelInertiaFrac);

    for (let g = 0; g < gearRows.length; g++) {
      const row = gearRows[g];
      const roadRpm = ((vMs / rw) * row.overallRatio * 60) / (2 * Math.PI);
      if (roadRpm <= redlineRpm) {
        const rpm = g === 0 ? Math.max(launchRpm, roadRpm) : Math.max(1200, roadRpm);
        const tq = interpolateEngineTorqueNm(rpm, input.drivetrain);
        const fWheel = (tq * row.overallRatio * eff) / rw;
        if (fWheel > bestForceN) {
          bestForceN = fWheel;
          bestGearIdx = g;
          bestEffMass =
            runningMassKg * (1 + wheelInertiaFrac) +
            (engineInertiaKgM2 * row.overallRatio * row.overallRatio * eff) / (rw * rw);
        }
      }
    }

    // Traction limit with longitudinal weight transfer & friction-ellipse lateral consumption
    const wf0 = weightN * staticFrontFrac + aeroDownN * aeroFrontFrac;
    const wr0 = weightN * (1 - staticFrontFrac) + aeroDownN * (1 - aeroFrontFrac);
    let fTrac = weightN * muPeak * diffFactor * (input.driveType === 'awd' ? 1 : 0.6);
    for (let it = 0; it < 5; it++) {
      const axEst = Math.max(0, (fTrac - resistiveN) / bestEffMass);
      const dFz = (runningMassKg * axEst * cgHeightM) / wheelbaseM;
      const wf = Math.max(0, wf0 - dFz);
      const wr = Math.max(0, wr0 + dFz);
      if (input.driveType === 'rwd') {
        fTrac = wr * evaluateTireFriction(wr * 0.5, refCornerLoadN, muPeak, loadSensitivity) * diffFactor;
      } else if (input.driveType === 'fwd') {
        fTrac = wf * evaluateTireFriction(wf * 0.5, refCornerLoadN, muPeak, loadSensitivity) * diffFactor;
      } else {
        fTrac =
          (wf * evaluateTireFriction(wf * 0.5, refCornerLoadN, muPeak, loadSensitivity) +
            wr * evaluateTireFriction(wr * 0.5, refCornerLoadN, muPeak, loadSensitivity)) *
          diffFactor;
      }
    }

    // Friction circle remaining longitudinal traction when cornering
    let latFraction = 0;
    if (Number.isFinite(radiusM) && maxLatGAtApex > 0.05) {
      const curLatG = (vMs * vMs) / (radiusM * G_ACCEL);
      latFraction = Math.min(1, curLatG / maxLatGAtApex);
    }
    const longGripReserve = Math.sqrt(Math.max(0, 1 - latFraction * latFraction));
    const usableDriveN = Math.min(bestForceN, fTrac * longGripReserve);

    return {
      accelMs2: (usableDriveN - resistiveN) / bestEffMass,
      gear: bestGearIdx + 1,
    };
  };

  const evalMaxBrakingDecel = (
    vMs: number,
    gradeSin: number,
    radiusM: number,
    maxLatGAtApex: number
  ): number => {
    const aeroDragN = 0.5 * airDensity * cdA * vMs * vMs;
    const aeroDownN = 0.5 * airDensity * clA * vMs * vMs;
    const rollingN = crr * Math.max(0, weightN + aeroDownN);
    const gradeAssistN = weightN * gradeSin; // Uphill helps braking
    const wf0 = weightN * staticFrontFrac + aeroDownN * aeroFrontFrac;
    const wr0 = weightN * (1 - staticFrontFrac) + aeroDownN * (1 - aeroFrontFrac);

    let fBrake = weightN * muPeak * 0.9;
    for (let it = 0; it < 5; it++) {
      const dec = (fBrake + aeroDragN + rollingN + gradeAssistN) / mBrake;
      const dFz = (runningMassKg * Math.max(0, dec) * cgHeightM) / wheelbaseM;
      const wf = Math.max(0, wf0 + dFz);
      const wr = Math.max(0, wr0 - dFz);
      const fMaxF = wf * evaluateTireFriction(wf * 0.5, refCornerLoadN, muPeak, loadSensitivity);
      const fMaxR = wr * evaluateTireFriction(wr * 0.5, refCornerLoadN, muPeak, loadSensitivity);
      fBrake = Math.min(fMaxF / frontBrakeFrac, fMaxR / (1 - frontBrakeFrac));
    }

    let latFraction = 0;
    if (Number.isFinite(radiusM) && maxLatGAtApex > 0.05) {
      const curLatG = (vMs * vMs) / (radiusM * G_ACCEL);
      latFraction = Math.min(1, curLatG / maxLatGAtApex);
    }
    const longGripReserve = Math.sqrt(Math.max(0, 1 - latFraction * latFraction));
    return Math.max(0.5, (fBrake * longGripReserve + aeroDragN + rollingN + gradeAssistN) / mBrake);
  };

  // Initialize node speeds to corner/vmax envelope
  const vArr = new Float64Array(N);
  const gearArr = new Int32Array(N);
  for (let i = 0; i < N; i++) {
    vArr[i] = nodes[i].vApexMs;
    gearArr[i] = 1;
  }
  if (!track.isClosedCircuit) {
    vArr[0] = 0;
  }

  // Forward-Backward QSS sweeps (2 full cyclic passes for closed circuit convergence)
  const numPasses = track.isClosedCircuit ? 2 : 1;
  for (let pass = 0; pass < numPasses; pass++) {
    // 1. Forward Acceleration Pass (with exact upshift torque cut distance)
    let prevGear = 1;
    let shiftCoastLeftM = 0;

    for (let i = 0; i < N; i++) {
      const nextIdx = i + 1 < N ? i + 1 : track.isClosedCircuit ? 0 : -1;
      if (nextIdx === -1) break;
      const stepDs = i + 1 < N ? Math.max(0.5, nodes[i + 1].sM - nodes[i].sM) : ds;
      const curV = vArr[i];
      const fw = evalMaxForwardAccel(
        curV,
        nodes[i].gradeSin,
        nodes[i].radiusM,
        nodes[i].maxLatGAtApex
      );
      gearArr[i] = fw.gear;

      if (i > 0 && fw.gear > prevGear && curV > 4) {
        shiftCoastLeftM = curV * shiftTimeSec;
      }
      prevGear = fw.gear;

      let ax = fw.accelMs2;
      if (shiftCoastLeftM > 0) {
        // Torque interrupted during upshift: only drag/grade deceleration
        const aeroDragN = 0.5 * airDensity * cdA * curV * curV;
        const aeroDownN = 0.5 * airDensity * clA * curV * curV;
        const rollingN = crr * Math.max(0, weightN + aeroDownN);
        ax = -(aeroDragN + rollingN + weightN * nodes[i].gradeSin) / mBrake;
        shiftCoastLeftM = Math.max(0, shiftCoastLeftM - stepDs);
      }

      const vNextSq = Math.max(0.25, curV * curV + 2 * ax * stepDs);
      const vNext = Math.sqrt(vNextSq);
      vArr[nextIdx] = Math.min(vArr[nextIdx], nodes[nextIdx].vApexMs, vNext);
    }

    // 2. Backward Braking Pass
    for (let i = N - 1; i >= 0; i--) {
      const prevIdx = i - 1 >= 0 ? i - 1 : track.isClosedCircuit ? N - 1 : -1;
      if (prevIdx === -1) break;
      const stepDs = i - 1 >= 0 ? Math.max(0.5, nodes[i].sM - nodes[i - 1].sM) : ds;
      const curV = vArr[i];
      const decel = evalMaxBrakingDecel(
        curV,
        nodes[prevIdx].gradeSin,
        nodes[prevIdx].radiusM,
        nodes[prevIdx].maxLatGAtApex
      );
      const vPrevMax = Math.sqrt(curV * curV + 2 * decel * stepDs);
      if (vArr[prevIdx] > vPrevMax) {
        vArr[prevIdx] = vPrevMax;
      }
    }

    if (!track.isClosedCircuit) {
      vArr[0] = 0;
    }
  }

  // Integrate exact lap time, segment splits, and downsampled telemetry trace
  let totalTime = 0;
  let maxV = 0;
  let minV = Infinity;
  let throttleTime = 0;
  let brakeTime = 0;
  let cornerTime = 0;

  const segAcc = validSegments.map((s) => ({
    id: s.id,
    name: s.name,
    kind: s.kind,
    lengthM: s.lengthM,
    radiusM: s.radiusM,
    timeSec: 0,
    entryV: -1,
    minV: Infinity,
    maxV: 0,
    exitV: 0,
    peakLatG: 0,
  }));

  const trace: LapTracePoint[] = [];
  const sampleStride = Math.max(1, Math.floor(N / 220));

  for (let i = 0; i < N; i++) {
    const nextIdx = i + 1 < N ? i + 1 : track.isClosedCircuit ? 0 : N - 1;
    const stepDs = i + 1 < N ? Math.max(0.5, nodes[i + 1].sM - nodes[i].sM) : ds;
    const v1 = vArr[i];
    const v2 = vArr[nextIdx];
    const vAvg = Math.max(1.2, 0.5 * (v1 + v2));
    const dtStep = i + 1 < N || track.isClosedCircuit ? stepDs / vAvg : 0;

    const longG = dtStep > 1e-4 ? (v2 - v1) / (dtStep * G_ACCEL) : 0;
    const latG = Number.isFinite(nodes[i].radiusM) ? (v1 * v1) / (nodes[i].radiusM * G_ACCEL) : 0;

    let mode: LapTracePoint['mode'] = 'accel';
    if (longG < -0.12) {
      mode = 'brake';
      brakeTime += dtStep;
    } else if (Number.isFinite(nodes[i].radiusM) && v1 >= nodes[i].vApexMs * 0.96) {
      mode = 'corner';
      cornerTime += dtStep;
    } else if (v1 >= vMaxMs * 0.985) {
      mode = 'vmax';
      throttleTime += dtStep;
    } else {
      mode = 'accel';
      throttleTime += dtStep;
    }

    if (v1 > maxV) maxV = v1;
    if (v1 < minV && (track.isClosedCircuit || i > 5)) minV = v1;

    const sa = segAcc[nodes[i].segIdx];
    if (sa) {
      if (sa.entryV < 0) sa.entryV = v1;
      sa.timeSec += dtStep;
      if (v1 < sa.minV) sa.minV = v1;
      if (v1 > sa.maxV) sa.maxV = v1;
      sa.exitV = v2;
      if (latG > sa.peakLatG) sa.peakLatG = latG;
    }

    if (i === 0 || i % sampleStride === 0 || i === N - 1) {
      trace.push({
        distanceM: Math.round(nodes[i].sM),
        timeSec: Number(totalTime.toFixed(2)),
        speedMph: v1 * MS_TO_MPH,
        speedKmh: v1 * MS_TO_KMH,
        latG,
        longG,
        gear: gearArr[i] || 1,
        mode,
        segmentName: validSegments[nodes[i].segIdx]?.name ?? '',
      });
    }

    totalTime += dtStep;
  }

  const totalDistM = validSegments.reduce((acc, s) => acc + s.lengthM, 0);
  const avgV = totalTime > 0 ? totalDistM / totalTime : 0;
  const safeTotalTime = Math.max(0.01, totalTime);

  return {
    trackName: track.name,
    isClosedCircuit: track.isClosedCircuit,
    totalDistanceM: totalDistM,
    totalLapTimeSec: totalTime,
    avgSpeedMph: avgV * MS_TO_MPH,
    avgSpeedKmh: avgV * MS_TO_KMH,
    maxSpeedMph: maxV * MS_TO_MPH,
    maxSpeedKmh: maxV * MS_TO_KMH,
    minSpeedMph: (minV === Infinity ? 0 : minV) * MS_TO_MPH,
    minSpeedKmh: (minV === Infinity ? 0 : minV) * MS_TO_KMH,
    pctFullThrottle: (throttleTime / safeTotalTime) * 100,
    pctBraking: (brakeTime / safeTotalTime) * 100,
    pctCornerLimited: (cornerTime / safeTotalTime) * 100,
    segmentSummaries: segAcc.map((s) => ({
      id: s.id,
      name: s.name,
      kind: s.kind,
      lengthM: s.lengthM,
      radiusM: s.radiusM,
      timeSec: s.timeSec,
      entrySpeedMph: Math.max(0, s.entryV) * MS_TO_MPH,
      minSpeedMph: (s.minV === Infinity ? 0 : s.minV) * MS_TO_MPH,
      maxSpeedMph: s.maxV * MS_TO_MPH,
      exitSpeedMph: s.exitV * MS_TO_MPH,
      entrySpeedKmh: Math.max(0, s.entryV) * MS_TO_KMH,
      minSpeedKmh: (s.minV === Infinity ? 0 : s.minV) * MS_TO_KMH,
      maxSpeedKmh: s.maxV * MS_TO_KMH,
      exitSpeedKmh: s.exitV * MS_TO_KMH,
      peakLatG: s.peakLatG,
    })),
    trace,
  };
}
