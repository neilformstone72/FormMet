import { UnitSystem } from '../types/engineering';
import { VerifiedEquationItem } from './equationsCatalog';

export interface BrakeFingerPreset {
  id: string;
  label: string;
  description: string;
  fingersMm: number[];
  defaultThroatHeightMm: number;
  defaultNoseAngleDeg: number;
  defaultNoseReachMm: number;
  defaultApronMinFlangeFactorT: number;
}

export const BRAKE_FINGER_PRESETS: BrakeFingerPreset[] = [
  {
    id: 'box-610',
    label: '610 mm (24") Box & Pan Brake',
    description: 'Standard 8-finger benchtop kit: 25, 30, 40, 50, 75, 100, 125, 165 mm',
    fingersMm: [25, 30, 40, 50, 75, 100, 125, 165],
    defaultThroatHeightMm: 78,
    defaultNoseAngleDeg: 45,
    defaultNoseReachMm: 38,
    defaultApronMinFlangeFactorT: 5,
  },
  {
    id: 'box-1020',
    label: '1020 mm (40") Fabrication Brake',
    description: '12-finger workshop kit: 25, 30, 35, 40, 45, 50, 75, 100, 120, 150, 170, 180 mm',
    fingersMm: [25, 30, 35, 40, 45, 50, 75, 100, 120, 150, 170, 180],
    defaultThroatHeightMm: 95,
    defaultNoseAngleDeg: 42,
    defaultNoseReachMm: 45,
    defaultApronMinFlangeFactorT: 5,
  },
  {
    id: 'box-1220',
    label: '1220 mm (48") Heavy Box Brake',
    description: '12-finger 4 ft brake: 25, 30, 40, 50, 75, 100, 100, 125, 150, 150, 175, 200 mm',
    fingersMm: [25, 30, 40, 50, 75, 100, 100, 125, 150, 150, 175, 200],
    defaultThroatHeightMm: 105,
    defaultNoseAngleDeg: 45,
    defaultNoseReachMm: 50,
    defaultApronMinFlangeFactorT: 6,
  },
  {
    id: 'box-24in',
    label: '24" Imperial Box Brake (in)',
    description: '1.0", 1.25", 1.5", 2.0", 3.0", 4.0", 5.0", 6.25" (exact 24.00" total)',
    fingersMm: [25.4, 31.75, 38.1, 50.8, 76.2, 101.6, 127.0, 158.75],
    defaultThroatHeightMm: 76.2,
    defaultNoseAngleDeg: 45,
    defaultNoseReachMm: 38.1,
    defaultApronMinFlangeFactorT: 5,
  },
];

export interface BrakeFingerSolverInput {
  presetId: string;
  availableFingersMm: number[];
  boxInsideWidthMm: number; // Inside width between side walls
  boxDepthMm: number; // Side-wall height (vertical wall depth)
  returnLipMm: number; // Inward 90° top lip (0 if simple open tray)
  sheetThicknessMm: number;
  sideClearanceEachMm: number; // Intentional clearance between finger ends & side walls
  fingerClearanceHeightMm: number; // Vertical height under upper beam / clamp bar
  fingerNoseAngleDeg: number; // Wedge nose angle from horizontal (typically 40–45°)
  fingerNoseReachMm: number; // Forward overhang of finger tip past clamp block
}

export interface BrakeFingerSolverResult {
  targetWidthMm: number;
  maxAllowedWidthMm: number;
  chosenFingersMm: number[];
  unusedFingersMm: number[];
  totalStackWidthMm: number;
  exactMatch: boolean;
  underTargetMm: number;
  actualSideClearanceMm: number; // (boxInsideWidth - totalStackWidth) / 2
  maxSafeBoxDepthMm: number;
  returnLipGapBetweenLipsMm: number;
  lipVerticalClearanceMm: number;
  noseWedgeWidthAtLipMm: number;
  depthCollision: boolean;
  returnLipCollision: boolean;
  minFlangeCheckMm: number;
  bendOrderSteps: string[];
  warnings: string[];
  status: 'clear' | 'tight' | 'collision';
  equations: VerifiedEquationItem[];
}

export function createDefaultBrakeFingerInput(): BrakeFingerSolverInput {
  return {
    presetId: 'box-610',
    availableFingersMm: [...BRAKE_FINGER_PRESETS[0].fingersMm],
    boxInsideWidthMm: 215,
    boxDepthMm: 45,
    returnLipMm: 12,
    sheetThicknessMm: 1.5,
    sideClearanceEachMm: 2.0,
    fingerClearanceHeightMm: 78,
    fingerNoseAngleDeg: 45,
    fingerNoseReachMm: 38,
  };
}

/**
 * Exact minimum-cardinal subset-sum solver (0.5 mm quantization) for finger combinations.
 * Finds the subset of `availableFingersMm` whose sum is <= maxAllowedWidthMm,
 * closest to `targetWidthMm`, and uses the fewest fingers for fastest setup.
 */
export function solveBestFingerStack(
  availableFingersMm: number[],
  targetWidthMm: number,
  maxAllowedWidthMm: number
): { chosen: number[]; unused: number[]; totalMm: number } {
  const clean = availableFingersMm
    .filter((w) => Number.isFinite(w) && w > 0)
    .sort((a, b) => b - a);

  const scale = 2; // 0.5 mm resolution
  const maxUnits = Math.max(0, Math.floor(maxAllowedWidthMm * scale + 1e-6));
  const targetUnits = Math.min(maxUnits, Math.max(0, Math.round(targetWidthMm * scale)));

  // dp[u] stores minimum finger count to reach exact sum u, or Infinity
  const INF = 1e9;
  const dp = new Int32Array(maxUnits + 1).fill(INF);
  const parentUnit = new Int32Array(maxUnits + 1).fill(-1);
  const parentIdx = new Int32Array(maxUnits + 1).fill(-1);
  dp[0] = 0;

  const itemUnits = clean.map((w) => Math.round(w * scale));

  for (let idx = 0; idx < itemUnits.length; idx++) {
    const wU = itemUnits[idx];
    if (wU <= 0 || wU > maxUnits) continue;
    for (let u = maxUnits; u >= wU; u--) {
      if (dp[u - wU] + 1 < dp[u]) {
        dp[u] = dp[u - wU] + 1;
        parentUnit[u] = u - wU;
        parentIdx[u] = idx;
      }
    }
  }

  // Pick reachable sum <= maxUnits closest to targetUnits (preferring <= targetUnits first, then slight over up to maxUnits)
  let bestU = 0;
  let bestPenalty = Infinity;
  for (let u = 0; u <= maxUnits; u++) {
    if (dp[u] >= INF) continue;
    const diff = Math.abs(u - targetUnits);
    // Prefer hitting <= target slightly over eating into side clearance
    const overPenalty = u > targetUnits ? 0.25 : 0;
    const score = diff + overPenalty + dp[u] * 0.001;
    if (score < bestPenalty) {
      bestPenalty = score;
      bestU = u;
    }
  }

  const chosenIndices = new Set<number>();
  let cur = bestU;
  while (cur > 0 && parentIdx[cur] !== -1) {
    chosenIndices.add(parentIdx[cur]);
    cur = parentUnit[cur];
  }

  const chosen: number[] = [];
  const unused: number[] = [];
  clean.forEach((w, idx) => {
    if (chosenIndices.has(idx)) chosen.push(w);
    else unused.push(w);
  });

  chosen.sort((a, b) => a - b);
  unused.sort((a, b) => a - b);
  const totalMm = Number(chosen.reduce((s, v) => s + v, 0).toFixed(2));
  return { chosen, unused, totalMm };
}

export function calculateBrakeFingerSolver(
  input: BrakeFingerSolverInput,
  unit: UnitSystem = 'mm'
): BrakeFingerSolverResult {
  const insideW = Math.max(10, input.boxInsideWidthMm);
  const boxDepth = Math.max(2, input.boxDepthMm);
  const returnLip = Math.max(0, input.returnLipMm);
  const t = Math.max(0.4, input.sheetThicknessMm);
  const clearanceEach = Math.max(0, input.sideClearanceEachMm);

  // Max stack must be strictly < insideW - 2*t so sheet walls don't crush fingers
  const maxAllowedWidthMm = Math.max(5, insideW - 0.5);
  const targetWidthMm = Math.max(5, insideW - 2 * clearanceEach);

  const { chosen, unused, totalMm } = solveBestFingerStack(
    input.availableFingersMm,
    targetWidthMm,
    maxAllowedWidthMm
  );

  const actualSideClearanceMm = (insideW - totalMm) / 2;
  const underTargetMm = targetWidthMm - totalMm;
  const exactMatch = Math.abs(totalMm - targetWidthMm) <= 0.6;

  // Wedge geometry & box depth collision check
  const noseAngleRad = (Math.max(20, Math.min(75, input.fingerNoseAngleDeg)) * Math.PI) / 180;
  // Horizontal throat available along finger overhang before hitting upper clamping beam block
  // Max wall depth that clears under the clamping beam or stays within finger nose taper
  const maxSafeBoxDepthMm = Math.min(
    input.fingerClearanceHeightMm - t,
    input.fingerNoseReachMm * Math.tan(noseAngleRad)
  );
  const depthCollision = boxDepth > maxSafeBoxDepthMm + 0.01;

  // Return-lip check:
  // When bending the final side of a tray WITH inward return lips, the opposite walls have inward lips protruding `returnLip` mm.
  // Vertical throat inside tray beneath the inward lip is `boxDepth - returnLip` if checking finger insertion?
  // More critically: at elevation `boxDepth` (measured up from finger tip), the finger wedge thickness back from tip is `boxDepth / tan(noseAngle)`.
  // Also for folding an inward return lip on an already formed box side, the opposing side wall or lip must clear the finger nose reach (`fingerNoseReachMm` vs `returnLip + t`) and upper beam.
  const returnLipGapBetweenLipsMm = Math.max(0, insideW - 2 * returnLip);
  const noseWedgeWidthAtLipMm = boxDepth / Math.tan(noseAngleRad);
  const lipVerticalClearanceMm = input.fingerClearanceHeightMm - boxDepth - returnLip;
  const returnLipCollision =
    returnLip > 0 &&
    (returnLip > input.fingerNoseReachMm - 4 * t ||
      boxDepth > input.fingerClearanceHeightMm - t ||
      returnLipGapBetweenLipsMm < 15);

  const minFlangeCheckMm = 5 * t;
  const warnings: string[] = [];

  if (chosen.length === 0) {
    warnings.push(
      `No single finger fits inside ${insideW.toFixed(1)} mm box width — narrowest finger available is ${Math.min(...input.availableFingersMm)} mm.`
    );
  } else if (actualSideClearanceMm < 0.8) {
    warnings.push(
      `Side clearance per end is only ${actualSideClearanceMm.toFixed(2)} mm — previously bent side flanges may bind against outer fingers during clamping or springback.`
    );
  } else if (actualSideClearanceMm > 6) {
    warnings.push(
      `Gap at each side of finger stack is ${actualSideClearanceMm.toFixed(1)} mm — outer box corners may round/bow slightly unless you add a narrow shim finger.`
    );
  }

  if (depthCollision) {
    warnings.push(
      `Box depth (${boxDepth.toFixed(1)} mm) exceeds finger nose/beam throat clearance (${maxSafeBoxDepthMm.toFixed(1)} mm). Either use high-clearance gooseneck fingers or drop the clamping beam gap.`
    );
  }

  if (returnLipCollision) {
    warnings.push(
      returnLip > input.fingerNoseReachMm - 4 * t
        ? `Inward return lip (${returnLip.toFixed(1)} mm) exceeds finger nose overhang (${input.fingerNoseReachMm.toFixed(1)} mm) — bend the return lip FIRST while the sheet is flat, or use a slotted cutout block.`
        : `Return-lip tray traps upper beam (${returnLipGapBetweenLipsMm.toFixed(1)} mm opening) — check finger throat escape.`
    );
  }

  if (returnLip > 0 && returnLip < minFlangeCheckMm) {
    warnings.push(
      `Return lip (${returnLip.toFixed(1)} mm) is narrower than recommended 5×T minimum apron flange (${minFlangeCheckMm.toFixed(1)} mm) — apron leaf may slip off the lip.`
    );
  }

  const bendOrderSteps: string[] =
    returnLip > 0
      ? [
          `1. Fold both INWARD RETURN LIPS (${returnLip.toFixed(1)} mm) FIRST while blank is completely flat using full beam.`,
          `2. Fold the two long side walls UP to 90° (lips now face inward along top edges).`,
          `3. Assemble [${chosen.join(' + ')} mm] = ${totalMm.toFixed(1)} mm fingers leaving ${actualSideClearanceMm.toFixed(1)} mm clearance per end.`,
          `4. Tuck pre-formed lips behind the finger nose tip and fold ends #3 and #4 up to 90° (remove box horizontally off open end).`,
        ]
      : [
          `1. Fold sides #1 and #2 UP to 90° using standard full-width fingers.`,
          `2. Mount [${chosen.join(' + ')} mm] = ${totalMm.toFixed(1)} mm fingers centered in the brake (${actualSideClearanceMm.toFixed(1)} mm clearance per wall).`,
          `3. Fold closed box ends #3 and #4 up to 90° — vertical side walls pass into the finger gaps at both ends.`,
        ];

  const status: BrakeFingerSolverResult['status'] =
    depthCollision || returnLipCollision || chosen.length === 0
      ? 'collision'
      : actualSideClearanceMm < 1.0 || underTargetMm > 4
        ? 'tight'
        : 'clear';

  const fmtL = (mm: number, dec = 1) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;

  const equations: VerifiedEquationItem[] = [
    {
      id: 'bf-target-stack',
      name: 'Box-Brake Finger Stack Width Target',
      formula: 'W_target = W_inside − 2 · c_side  ;  Σf_i ≤ W_inside',
      substitution: `W_inside=${fmtL(insideW)}, 2×c_side=${fmtL(2 * clearanceEach)}`,
      resultDisplay: `[${chosen.join(' + ')}] = ${fmtL(totalMm)} (${chosen.length} fingers, ${fmtL(actualSideClearanceMm, 2)}/side)`,
      standard: 'Minimum-Card Combinatorial Subset Solver',
      classification: 'analytical',
    },
    {
      id: 'bf-throat-clr',
      name: 'Finger Wedge Throat & Nose Clearance Envelope',
      formula: 'd_max = min(H_beam − T,  L_nose · tan(θ_nose))',
      substitution: `H_beam=${fmtL(input.fingerClearanceHeightMm)}, L_nose=${fmtL(input.fingerNoseReachMm)}, θ_nose=${input.fingerNoseAngleDeg}°`,
      resultDisplay: `Max safe box wall depth = ${fmtL(maxSafeBoxDepthMm)} (${depthCollision ? 'COLLISION' : 'CLEARS'})`,
      standard: 'Box & Pan Finger Kinematics',
      classification: 'analytical',
    },
  ];

  return {
    targetWidthMm: Number(targetWidthMm.toFixed(2)),
    maxAllowedWidthMm: Number(maxAllowedWidthMm.toFixed(2)),
    chosenFingersMm: chosen,
    unusedFingersMm: unused,
    totalStackWidthMm: totalMm,
    exactMatch,
    underTargetMm: Number(underTargetMm.toFixed(2)),
    actualSideClearanceMm: Number(actualSideClearanceMm.toFixed(2)),
    maxSafeBoxDepthMm: Number(maxSafeBoxDepthMm.toFixed(2)),
    returnLipGapBetweenLipsMm: Number(returnLipGapBetweenLipsMm.toFixed(1)),
    lipVerticalClearanceMm: Number(lipVerticalClearanceMm.toFixed(1)),
    noseWedgeWidthAtLipMm: Number(noseWedgeWidthAtLipMm.toFixed(1)),
    depthCollision,
    returnLipCollision,
    minFlangeCheckMm: Number(minFlangeCheckMm.toFixed(1)),
    bendOrderSteps,
    warnings,
    status,
    equations,
  };
}
