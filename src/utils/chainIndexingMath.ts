import { UnitSystem } from '../types/engineering';
import { VerifiedEquationItem } from './equationsCatalog';

// ============================================================================
// PART A: DIVIDING HEAD & ROTARY TABLE INDEXING
// ============================================================================

export type IndexPlateSetId = 'brown-sharpe' | 'vertex-bs' | 'cincinnati';

export interface IndexPlateCircleSet {
  id: IndexPlateSetId;
  label: string;
  plates: Array<{ plateName: string; circles: number[] }>;
}

export const INDEX_PLATE_SETS: IndexPlateCircleSet[] = [
  {
    id: 'brown-sharpe',
    label: 'Brown & Sharpe (Plates 1, 2, 3)',
    plates: [
      { plateName: 'Plate 1', circles: [15, 16, 17, 18, 19, 20] },
      { plateName: 'Plate 2', circles: [21, 23, 27, 29, 31, 33] },
      { plateName: 'Plate 3', circles: [37, 39, 41, 43, 47, 49] },
    ],
  },
  {
    id: 'vertex-bs',
    label: 'Vertex / Asian BS-0 / BS-1 / BS-2 (Plates A, B, C)',
    plates: [
      { plateName: 'Plate A', circles: [15, 16, 17, 18, 19, 20] },
      { plateName: 'Plate B', circles: [21, 23, 27, 29, 31, 33] },
      { plateName: 'Plate C', circles: [37, 39, 41, 43, 47, 49] },
    ],
  },
  {
    id: 'cincinnati',
    label: 'Cincinnati Wide-Range Standard Plate (Both Sides)',
    plates: [
      {
        plateName: 'Side A',
        circles: [24, 25, 28, 30, 34, 37, 38, 39, 41, 42, 43],
      },
      {
        plateName: 'Side B',
        circles: [46, 47, 49, 51, 53, 54, 57, 58, 59, 62, 66],
      },
    ],
  },
];

export interface DividingHeadInput {
  headRatio: 40 | 36 | 60 | 72 | 90; // Crank turns per 1 full spindle revolution
  divisionsN: number; // Number of holes/teeth/slots required around circle
  plateSetId: IndexPlateSetId;
  workpiecePcdMm: number; // Pitch circle / gear pitch diameter for chord & error readout
}

export interface IndexPlateMatch {
  plateName: string;
  holeCircle: number;
  wholeTurns: number;
  sectorHoles: number;
  exact: boolean;
  perDivisionErrorArcMin: number;
  cumulativeErrorArcMin: number;
  tangentialErrorAtPcdMm: number;
}

export interface DividingHeadResult {
  ratio: number;
  divisionsN: number;
  degPerDivision: number;
  degPerCrankTurn: number;
  wholeTurnsExact: number;
  reducedNum: number;
  reducedDen: number;
  exactMatches: IndexPlateMatch[];
  bestNearestApprox: IndexPlateMatch | null;
  chordStepMm: number;
  arcStepMm: number;
  requiresDifferential: boolean;
  equations: VerifiedEquationItem[];
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x === 0 ? 1 : x;
}

export function createDefaultDividingHeadInput(): DividingHeadInput {
  return {
    headRatio: 40,
    divisionsN: 17,
    plateSetId: 'brown-sharpe',
    workpiecePcdMm: 100,
  };
}

export function calculateDividingHead(
  input: DividingHeadInput,
  unit: UnitSystem = 'mm'
): DividingHeadResult {
  const R = input.headRatio;
  const N = Math.max(1, Math.round(input.divisionsN));
  const wholeTurnsExact = Math.floor(R / N);
  const rem = R % N;
  const g = gcd(rem, N);
  const reducedNum = rem === 0 ? 0 : rem / g;
  const reducedDen = rem === 0 ? 1 : N / g;

  const degPerDivision = 360 / N;
  const degPerCrankTurn = 360 / R;
  const targetCrankTurns = R / N;
  const pcd = Math.max(1, input.workpiecePcdMm);
  const chordStepMm = pcd * Math.sin(Math.PI / N);
  const arcStepMm = (Math.PI * pcd) / N;

  const plateSet =
    INDEX_PLATE_SETS.find((p) => p.id === input.plateSetId) ?? INDEX_PLATE_SETS[0];

  const exactMatches: IndexPlateMatch[] = [];
  let bestNearestApprox: IndexPlateMatch | null = null;
  let minAbsErrTurns = Infinity;

  for (const plate of plateSet.plates) {
    for (const circle of plate.circles) {
      if (reducedNum === 0) {
        exactMatches.push({
          plateName: plate.plateName,
          holeCircle: circle,
          wholeTurns: wholeTurnsExact,
          sectorHoles: 0,
          exact: true,
          perDivisionErrorArcMin: 0,
          cumulativeErrorArcMin: 0,
          tangentialErrorAtPcdMm: 0,
        });
      } else if (circle % reducedDen === 0) {
        const mult = circle / reducedDen;
        exactMatches.push({
          plateName: plate.plateName,
          holeCircle: circle,
          wholeTurns: wholeTurnsExact,
          sectorHoles: reducedNum * mult,
          exact: true,
          perDivisionErrorArcMin: 0,
          cumulativeErrorArcMin: 0,
          tangentialErrorAtPcdMm: 0,
        });
      } else {
        // Compute closest integer sector holes on this circle for differential-less approx audit
        const totalHolesIdeal = targetCrankTurns * circle;
        const nearestTotalHoles = Math.round(totalHolesIdeal);
        const w = Math.floor(nearestTotalHoles / circle);
        const h = nearestTotalHoles % circle;
        const actualTurns = nearestTotalHoles / circle;
        const errTurns = actualTurns - targetCrankTurns;
        const errDegPerDiv = errTurns * degPerCrankTurn;
        const cumErrDeg = errDegPerDiv * N;
        const tangErrMm = (pcd / 2) * ((cumErrDeg * Math.PI) / 180);

        if (Math.abs(errTurns) < minAbsErrTurns) {
          minAbsErrTurns = Math.abs(errTurns);
          bestNearestApprox = {
            plateName: plate.plateName,
            holeCircle: circle,
            wholeTurns: w,
            sectorHoles: h,
            exact: false,
            perDivisionErrorArcMin: Number((errDegPerDiv * 60).toFixed(3)),
            cumulativeErrorArcMin: Number((cumErrDeg * 60).toFixed(2)),
            tangentialErrorAtPcdMm: Number(tangErrMm.toFixed(3)),
          };
        }
      }
    }
  }

  const requiresDifferential = exactMatches.length === 0;
  const fmtL = (mm: number) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(4)} in` : `${mm.toFixed(3)} mm`;

  const equations: VerifiedEquationItem[] = [
    {
      id: 'dh-simple-index',
      name: 'Simple Dividing Head Turns per Division (T = R / N)',
      formula: 'T = R / N = W + (num / den)  ;  Sector Holes = (num / den) · H_circle',
      substitution: `R=${R}:1, N=${N} → ${R}/${N} = ${wholeTurnsExact} + ${reducedNum}/${reducedDen}`,
      resultDisplay:
        exactMatches.length > 0
          ? `${exactMatches[0].wholeTurns} rev + ${exactMatches[0].sectorHoles} holes on ${exactMatches[0].holeCircle}-hole circle`
          : `Prime / non-standard denominator ${reducedDen} — needs differential or nearest approx`,
      standard: 'Universal Dividing Head Kinematics',
      classification: 'analytical',
    },
    {
      id: 'dh-chord-pcd',
      name: 'Rotary Degree Pitch & Workpiece PCD Chord Step',
      formula: 'α = 360° / N  ;  C_chord = PCD · sin(π / N)',
      substitution: `N=${N}, PCD=${fmtL(pcd)}`,
      resultDisplay: `α = ${degPerDivision.toFixed(4)}° · Chord = ${fmtL(chordStepMm)}`,
      standard: 'Regular Polygon / Bolt-Circle Geometry',
      classification: 'analytical',
    },
  ];

  return {
    ratio: R,
    divisionsN: N,
    degPerDivision: Number(degPerDivision.toFixed(4)),
    degPerCrankTurn: Number(degPerCrankTurn.toFixed(4)),
    wholeTurnsExact,
    reducedNum,
    reducedDen,
    exactMatches,
    bestNearestApprox,
    chordStepMm: Number(chordStepMm.toFixed(3)),
    arcStepMm: Number(arcStepMm.toFixed(3)),
    requiresDifferential,
    equations,
  };
}

// ============================================================================
// PART B: ROLLER-CHAIN SPROCKET CENTER-DISTANCE SOLVER (ANSI B29.1 / ISO 606)
// ============================================================================

export interface RollerChainStandardSpec {
  id: string;
  label: string;
  standard: 'ANSI B29.1' | 'ISO 606 (BS)';
  pitchMm: number;
  pitchInLabel: string;
  rollerDiaMm: number;
  innerWidthMm: number;
  avgTensileKn: number;
}

export const ROLLER_CHAIN_STANDARDS: RollerChainStandardSpec[] = [
  { id: 'ansi-25', label: 'ANSI #25 (1/4" Mini)', standard: 'ANSI B29.1', pitchMm: 6.35, pitchInLabel: '0.250"', rollerDiaMm: 3.3, innerWidthMm: 3.18, avgTensileKn: 4.6 },
  { id: 'ansi-35', label: 'ANSI #35 (3/8" Kart/Go-Kart)', standard: 'ANSI B29.1', pitchMm: 9.525, pitchInLabel: '0.375"', rollerDiaMm: 5.08, innerWidthMm: 4.77, avgTensileKn: 10.8 },
  { id: 'ansi-40', label: 'ANSI #40 (1/2" Industrial)', standard: 'ANSI B29.1', pitchMm: 12.7, pitchInLabel: '0.500"', rollerDiaMm: 7.95, innerWidthMm: 7.85, avgTensileKn: 19.1 },
  { id: 'ansi-41', label: 'ANSI #41 (1/2" Narrow)', standard: 'ANSI B29.1', pitchMm: 12.7, pitchInLabel: '0.500"', rollerDiaMm: 7.77, innerWidthMm: 6.25, avgTensileKn: 12.0 },
  { id: 'ansi-420', label: 'ANSI #420 (1/2" Pit/Moto)', standard: 'ANSI B29.1', pitchMm: 12.7, pitchInLabel: '0.500"', rollerDiaMm: 7.77, innerWidthMm: 6.35, avgTensileKn: 16.0 },
  { id: 'ansi-520', label: 'ANSI #520 (5/8" Moto/Race)', standard: 'ANSI B29.1', pitchMm: 15.875, pitchInLabel: '0.625"', rollerDiaMm: 10.16, innerWidthMm: 6.35, avgTensileKn: 32.0 },
  { id: 'ansi-50', label: 'ANSI #50 (5/8" Heavy)', standard: 'ANSI B29.1', pitchMm: 15.875, pitchInLabel: '0.625"', rollerDiaMm: 10.16, innerWidthMm: 9.4, avgTensileKn: 28.8 },
  { id: 'ansi-60', label: 'ANSI #60 (3/4" Heavy)', standard: 'ANSI B29.1', pitchMm: 19.05, pitchInLabel: '0.750"', rollerDiaMm: 11.91, innerWidthMm: 12.57, avgTensileKn: 41.3 },
  { id: 'iso-06b', label: 'ISO 06B-1 (3/8" Metric)', standard: 'ISO 606 (BS)', pitchMm: 9.525, pitchInLabel: '0.375"', rollerDiaMm: 6.35, innerWidthMm: 5.72, avgTensileKn: 10.4 },
  { id: 'iso-08b', label: 'ISO 08B-1 (1/2" Metric)', standard: 'ISO 606 (BS)', pitchMm: 12.7, pitchInLabel: '0.500"', rollerDiaMm: 8.51, innerWidthMm: 7.75, avgTensileKn: 19.0 },
  { id: 'iso-10b', label: 'ISO 10B-1 (5/8" Metric)', standard: 'ISO 606 (BS)', pitchMm: 15.875, pitchInLabel: '0.625"', rollerDiaMm: 10.16, innerWidthMm: 9.65, avgTensileKn: 26.5 },
];

export interface ChainDriveInput {
  chainId: string;
  driverTeethN1: number;
  drivenTeethN2: number;
  desiredCenterDistMm: number;
  allowHalfLink: boolean; // If false, strictly solves even integer pitch counts (master link only)
}

export interface ChainCenterCandidate {
  pitchesLp: number;
  isEven: boolean;
  exactCenterDistMm: number;
  deltaFromDesiredMm: number;
  totalChainLengthMm: number;
  wrapAngleSmallDeg: number;
  teethInMeshSmall: number;
  sprocketsClear: boolean;
}

export interface ChainDriveResult {
  chain: RollerChainStandardSpec;
  pitchDia1Mm: number;
  pitchDia2Mm: number;
  outsideDia1ApproxMm: number;
  outsideDia2ApproxMm: number;
  driveRatio: number;
  minAllowedCenterDistMm: number; // Without tooth tip interference: (OD1 + OD2)/2 + clearance
  rawDecimalPitches: number;
  recommendedCandidate: ChainCenterCandidate;
  candidates: ChainCenterCandidate[];
  warnings: string[];
  equations: VerifiedEquationItem[];
}

export function createDefaultChainDriveInput(): ChainDriveInput {
  return {
    chainId: 'ansi-420',
    driverTeethN1: 14,
    drivenTeethN2: 42,
    desiredCenterDistMm: 280,
    allowHalfLink: false,
  };
}

/**
 * Solve exact ANSI B29.1 / ISO 606 quadratic center distance C for integer chain pitches Lp:
 *   Lp = 2*(C/P) + (N1+N2)/2 + (N2-N1)^2 / (4 * pi^2 * (C/P))
 * Let k = C/P and A = Lp - (N1+N2)/2:
 *   2*k^2 - A*k + (N2-N1)^2 / (4*pi^2) = 0
 *   k = (A + sqrt(A^2 - 2*(N2-N1)^2 / pi^2)) / 4
 */
export function solveChainCenterDistFromPitches(
  pitchMm: number,
  n1: number,
  n2: number,
  pitchesLp: number
): number | null {
  const A = pitchesLp - (n1 + n2) / 2;
  const dn = n2 - n1;
  const disc = A * A - (2 * dn * dn) / (Math.PI * Math.PI);
  if (disc < 0 || A <= 0) return null;
  const cp = (A + Math.sqrt(disc)) / 4;
  return cp * pitchMm;
}

export function calculateChainDrive(
  input: ChainDriveInput,
  unit: UnitSystem = 'mm'
): ChainDriveResult {
  const chain =
    ROLLER_CHAIN_STANDARDS.find((c) => c.id === input.chainId) ??
    ROLLER_CHAIN_STANDARDS[4];
  const P = chain.pitchMm;
  const N1 = Math.max(8, Math.round(input.driverTeethN1));
  const N2 = Math.max(8, Math.round(input.drivenTeethN2));

  // Exact sprocket pitch diameters: D_p = P / sin(pi / N)
  const dp1 = P / Math.sin(Math.PI / N1);
  const dp2 = P / Math.sin(Math.PI / N2);
  // Standard ANSI / ISO approximate tooth outside diameter: D_o = P * (0.6 + cot(pi / N))
  const od1 = P * (0.6 + 1 / Math.tan(Math.PI / N1));
  const od2 = P * (0.6 + 1 / Math.tan(Math.PI / N2));
  const minAllowedCenterDistMm = (od1 + od2) / 2 + 2; // 2 mm minimum tip clearance

  const targetC = Math.max(minAllowedCenterDistMm + 1, input.desiredCenterDistMm);
  const cpTarget = targetC / P;
  const rawDecimalPitches =
    2 * cpTarget +
    (N1 + N2) / 2 +
    Math.pow(N2 - N1, 2) / (4 * Math.PI * Math.PI * cpTarget);

  const step = input.allowHalfLink ? 1 : 2;
  const baseEven = input.allowHalfLink
    ? Math.round(rawDecimalPitches)
    : Math.round(rawDecimalPitches / 2) * 2;

  const candidatePitches: number[] = [];
  for (let offset = -2; offset <= 2; offset++) {
    const lp = baseEven + offset * step;
    if (lp >= Math.max(N1, N2) + 4) candidatePitches.push(lp);
  }

  const smallN = Math.min(N1, N2);
  const bigDp = Math.max(dp1, dp2);
  const smallDp = Math.min(dp1, dp2);

  const candidates: ChainCenterCandidate[] = candidatePitches
    .map((lp): ChainCenterCandidate | null => {
      const cExact = solveChainCenterDistFromPitches(P, N1, N2, lp);
      if (cExact === null || !Number.isFinite(cExact)) return null;
      const ratioSin = Math.min(0.999, Math.abs(bigDp - smallDp) / (2 * Math.max(1, cExact)));
      const wrapSmallDeg = 180 - 2 * ((Math.asin(ratioSin) * 180) / Math.PI);
      const teethInMeshSmall = (wrapSmallDeg / 360) * smallN;
      return {
        pitchesLp: lp,
        isEven: lp % 2 === 0,
        exactCenterDistMm: Number(cExact.toFixed(2)),
        deltaFromDesiredMm: Number((cExact - input.desiredCenterDistMm).toFixed(2)),
        totalChainLengthMm: Number((lp * P).toFixed(1)),
        wrapAngleSmallDeg: Number(wrapSmallDeg.toFixed(1)),
        teethInMeshSmall: Number(teethInMeshSmall.toFixed(1)),
        sprocketsClear: cExact >= minAllowedCenterDistMm,
      };
    })
    .filter((x): x is ChainCenterCandidate => x !== null && x.sprocketsClear);

  const fallbackCenter = Math.max(targetC, minAllowedCenterDistMm);
  const recommendedCandidate =
    candidates
      .slice()
      .sort((a, b) => Math.abs(a.deltaFromDesiredMm) - Math.abs(b.deltaFromDesiredMm))[0] ?? {
      pitchesLp: Math.ceil(rawDecimalPitches / 2) * 2,
      isEven: true,
      exactCenterDistMm: Number(fallbackCenter.toFixed(2)),
      deltaFromDesiredMm: 0,
      totalChainLengthMm: Number((Math.ceil(rawDecimalPitches / 2) * 2 * P).toFixed(1)),
      wrapAngleSmallDeg: 140,
      teethInMeshSmall: Number(((140 / 360) * smallN).toFixed(1)),
      sprocketsClear: true,
    };

  const warnings: string[] = [];
  if (input.desiredCenterDistMm < minAllowedCenterDistMm) {
    warnings.push(
      `Requested center distance (${input.desiredCenterDistMm.toFixed(1)} mm) is smaller than sprocket tip-to-tip clearance (${minAllowedCenterDistMm.toFixed(1)} mm) — sprockets will physically collide!`
    );
  }
  if (recommendedCandidate.wrapAngleSmallDeg < 120) {
    warnings.push(
      `Small-sprocket chain wrap angle is ${recommendedCandidate.wrapAngleSmallDeg.toFixed(1)}° (< 120° minimum recommended) — move shafts apart or add an idler tensioner.`
    );
  }
  if (smallN < 13) {
    warnings.push(
      `Small sprocket has ${smallN} teeth — chordal speed ripple ("polygonal action") accelerates chain wear above medium RPM; 14T–17T is preferred.`
    );
  }

  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;

  const equations: VerifiedEquationItem[] = [
    {
      id: 'ch-pitch-dia',
      name: 'Exact Sprocket Pitch Circle Diameters',
      formula: 'D_p = P / sin(π / N)  ;  D_o ≈ P · [0.6 + cot(π / N)]',
      substitution: `P=${fmtL(P, 3)}, N₁=${N1}, N₂=${N2}`,
      resultDisplay: `D_p1 = ${fmtL(dp1, 2)}, D_p2 = ${fmtL(dp2, 2)} (Ratio ${(N2 / N1).toFixed(3)}:1)`,
      standard: `${chain.standard} Exact Polygon`,
      classification: 'analytical',
    },
    {
      id: 'ch-center-quad',
      name: 'ANSI / ISO Exact Integer-Pitch Center Distance',
      formula: 'C = (P / 4) · [ (L_p − (N₁+N₂)/2) + √( (L_p − (N₁+N₂)/2)² − 2(N₂−N₁)² / π² ) ]',
      substitution: `L_p = ${recommendedCandidate.pitchesLp} pitches (${recommendedCandidate.isEven ? 'even — standard joining link' : 'half-link required'})`,
      resultDisplay: `C_exact = ${fmtL(recommendedCandidate.exactCenterDistMm, 2)} (${recommendedCandidate.wrapAngleSmallDeg}° wrap)`,
      standard: 'ANSI B29.1 / ISO 606',
      classification: 'analytical',
    },
  ];

  return {
    chain,
    pitchDia1Mm: Number(dp1.toFixed(2)),
    pitchDia2Mm: Number(dp2.toFixed(2)),
    outsideDia1ApproxMm: Number(od1.toFixed(2)),
    outsideDia2ApproxMm: Number(od2.toFixed(2)),
    driveRatio: Number((N2 / N1).toFixed(3)),
    minAllowedCenterDistMm: Number(minAllowedCenterDistMm.toFixed(2)),
    rawDecimalPitches: Number(rawDecimalPitches.toFixed(2)),
    recommendedCandidate,
    candidates,
    warnings,
    equations,
  };
}
