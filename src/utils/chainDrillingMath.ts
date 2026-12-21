import { UnitSystem } from '../types/engineering';
import { VerifiedEquationItem } from './equationsCatalog';

export type ChainCutMode = 'straight-cut' | 'rect-window' | 'circular-hole' | 'oblong-slot';
export type ChainStraightEndMode = 'open-ends' | 'closed-ends';
export type ChainMaterialId =
  | 'mild-steel'
  | 'stainless-304'
  | 'chromoly-4130'
  | 'alu-6061'
  | 'alu-5052'
  | 'brass-360';

export interface ChainMaterialSpec {
  id: ChainMaterialId;
  name: string;
  utsMPa: number;
  shearRatio: number; // Standard ductile shear-to-tensile ratio (~0.60)
  fileAdvice: string;
  drillTipAdvice: string;
}

export const CHAIN_DRILL_MATERIALS: ChainMaterialSpec[] = [
  {
    id: 'mild-steel',
    name: 'Mild Steel (A36 / EN3B / 1018)',
    utsMPa: 400,
    shearRatio: 0.6,
    fileAdvice:
      'Rough-file cusps flat with a 10" Bastard flat file, then draw-file with a Second-Cut or Smooth flat file right down to the scribe line.',
    drillTipAdvice:
      'Standard 118° HSS drill with light cutting oil. Center-punch firmly so Pass-2 holes never skate into Pass-1 holes.',
  },
  {
    id: 'stainless-304',
    name: '304 / 316 Stainless Steel',
    utsMPa: 580,
    shearRatio: 0.6,
    fileAdvice:
      'Use a sharp, clean Second-Cut file with firm, deliberate strokes—never drag lightly on the return stroke or stainless will work-harden.',
    drillTipAdvice:
      'Use a 135° split-point Cobalt (M35/M42) drill at low RPM with heavy feed and sulfurized cutting oil.',
  },
  {
    id: 'chromoly-4130',
    name: '4130 Chromoly / T45 Alloy Steel',
    utsMPa: 670,
    shearRatio: 0.6,
    fileAdvice:
      'High web shear strength—prefer a junior hacksaw or sharp cape chisel over hammering hard, then finish with bastard + smooth draw-filing.',
    drillTipAdvice:
      'Use a 135° Cobalt bit with steady feed and cutting oil. Keep minimum web ≥ 0.8 mm to protect the cutting lips.',
  },
  {
    id: 'alu-6061',
    name: '6061-T6 Aluminum Alloy',
    utsMPa: 310,
    shearRatio: 0.6,
    fileAdvice:
      'Use a single-cut mill file or coarse aluminum file. Rub blackboard chalk into the file teeth and card frequently to prevent pinning/galling.',
    drillTipAdvice:
      'Use WD-40 / paraffin / cutting fluid to stop chip welding. 118° or 135° sharp HSS bit clears chips cleanly.',
  },
  {
    id: 'alu-5052',
    name: '5052 / 1050 Soft Aluminum',
    utsMPa: 230,
    shearRatio: 0.6,
    fileAdvice:
      'Chalk the file heavily. Clamp the plate tightly between steel vise jaws flush with the cut line before chiseling so the soft sheet does not bend.',
    drillTipAdvice:
      'Keep web bridge ≥ 1.0 mm in thin soft sheet so the drill does not tear/snatch through the adjacent hole.',
  },
  {
    id: 'brass-360',
    name: 'Free-Machining Brass / Bronze',
    utsMPa: 380,
    shearRatio: 0.6,
    fileAdvice:
      'Files crisply and fast without clogging—switch early to a Second-Cut / Smooth file so you do not overshoot the scribe line.',
    drillTipAdvice:
      'Dub the drill cutting lips to 0° rake (flat land) before chain-drilling brass so the bit cannot self-feed and grab on breakthrough.',
  },
];

export interface ChainDrillingInput {
  cutMode: ChainCutMode;
  endMode: ChainStraightEndMode;
  materialId: ChainMaterialId;
  cutLengthMm: number; // Straight cut length L (mm)
  windowWidthMm: number; // Rectangular cutout width W (mm)
  windowHeightMm: number; // Rectangular cutout height H (mm)
  circleDiaMm?: number; // Circular cutout finished diameter D (mm)
  slotLengthMm?: number; // Oblong slot overall length L_slot (mm)
  slotWidthMm?: number; // Oblong slot width W_slot (mm)
  drillDiaMm: number; // Drill diameter d (mm)
  minWebMm: number; // Minimum solid web bridge w_min between adjacent holes (mm)
  fileAllowanceMm: number; // Standoff from scribed finish line to hole tangent edge (mm)
  plateThicknessMm: number; // Stock thickness t (mm)
}

export interface ChainHolePoint {
  index: number; // 1-based sequence index
  pass: 1 | 2; // Pass 1 = odd holes, Pass 2 = even holes (eliminates bit wander!)
  xMm: number;
  yMm: number;
  edgeLabel: string;
}

export interface ChainDrillingResult {
  valid: boolean;
  materialSpec: ChainMaterialSpec;
  centerlineOffsetMm: number; // y_offset = d/2 + fileAllowance
  holeCount: number;
  pass1Count: number;
  pass2Count: number;
  webCount: number;
  // Straight-cut, X-axis, or inscribed chord spacing
  actualPitchMm: number;
  actualWebMm: number;
  // Y-axis spacing (rect-window) or arc chord spacing (oblong-slot)
  actualPitchYMm: number;
  actualWebYMm: number;
  // Circular / Oblong layout helpers
  pitchRadiusMm: number; // Compass radius for hole punch circle / oblong end-arc
  angularPitchDeg: number; // Step angle around circular hole or oblong end-arc
  // Exact scallop & filing geometry
  minFileDepthMm: number; // a_file
  peakCuspHeightMm: number; // d/2 + a_file
  meanFileDepthMm: number; // Exact average depth across edge
  remainingProfileAreaMm2: number; // Exact 2D metal area left to file
  fileVolumeMm3: number; // Exact 3D metal volume to file away
  fileVolumeCm3: number;
  cornerDiagonalStockMm: number; // For rect-window: diagonal metal at 90 deg sharp corner
  // Web breakout mechanics
  maxWebAreaMm2: number; // max(w_x, w_y) * t
  webShearForceN: number; // tau_u * A_web
  webShearForceKgf: number;
  partingMethodTitle: string;
  partingMethodDetail: string;
  // Coordinates
  holes: ChainHolePoint[];
  warnings: string[];
  equations: VerifiedEquationItem[];
}

export function createDefaultChainDrillingInput(drillDiaMm = 4.0): ChainDrillingInput {
  const clampedDia = Math.max(2.0, Math.min(8.0, Number(drillDiaMm.toFixed(1))));
  return {
    cutMode: 'straight-cut',
    endMode: 'open-ends',
    materialId: 'mild-steel',
    cutLengthMm: 80.0,
    windowWidthMm: 75.0,
    windowHeightMm: 45.0,
    circleDiaMm: 65.0,
    slotLengthMm: 95.0,
    slotWidthMm: 38.0,
    drillDiaMm: clampedDia,
    minWebMm: 0.8,
    fileAllowanceMm: 0.8,
    plateThicknessMm: 3.0,
  };
}

function halfCircleOverlapArea(r: number, pitch: number): number {
  if (pitch >= 2 * r) return 0;
  if (pitch <= 0) return 0.5 * Math.PI * r * r;
  const halfP = pitch / 2;
  const lensArea =
    2 * r * r * Math.acos(Math.max(-1, Math.min(1, halfP / r))) -
    pitch * Math.sqrt(Math.max(0, r * r - halfP * halfP));
  return lensArea / 2;
}

/**
 * Exact area of a drill hole of radius r centered ON a pitch circle of radius R
 * that lies OUTSIDE the pitch circle (i.e., removed from the keep-side annulus).
 */
function holeAreaOutsidePitchCircle(R: number, r: number): number {
  if (R <= 0 || r <= 0) return 0;
  if (r >= 2 * R) return Math.PI * r * r - Math.PI * R * R;
  const aIn =
    r * r * Math.acos(Math.max(-1, Math.min(1, r / (2 * R)))) +
    R * R * Math.acos(Math.max(-1, Math.min(1, 1 - (r * r) / (2 * R * R)))) -
    0.5 * r * Math.sqrt(Math.max(0, 4 * R * R - r * r));
  return Math.max(0, Math.PI * r * r - aIn);
}

export function calculateChainDrilling(
  input: ChainDrillingInput,
  unit: UnitSystem = 'mm'
): ChainDrillingResult {
  const mat =
    CHAIN_DRILL_MATERIALS.find((m) => m.id === input.materialId) ?? CHAIN_DRILL_MATERIALS[0];
  const d = Math.max(1.0, input.drillDiaMm);
  const r = d / 2;
  const wMin = Math.max(0.1, input.minWebMm);
  const aFile = Math.max(0.0, input.fileAllowanceMm);
  const t = Math.max(0.4, input.plateThicknessMm);
  const centerlineOffsetMm = r + aFile;

  const warnings: string[] = [];
  const holes: ChainHolePoint[] = [];

  let valid = true;
  let actualPitchMm = 0;
  let actualWebMm = 0;
  let actualPitchYMm = 0;
  let actualWebYMm = 0;
  let webCount = 0;
  let remainingProfileAreaMm2 = 0;
  let meanFileDepthMm = 0;
  let cornerDiagonalStockMm = 0;
  let pitchRadiusMm = 0;
  let angularPitchDeg = 0;

  if (d > 8.0) {
    warnings.push(
      `LARGE DRILL DIAMETER (Ø${d.toFixed(1)} mm): Scallop cusp height scales directly with d/2 (${r.toFixed(1)} mm). Stepping down to a 3.0–5.0 mm drill cuts filing workload dramatically.`
    );
  }
  if (wMin < 0.4) {
    warnings.push(
      `VERY THIN WEB TARGET (${wMin.toFixed(1)} mm): Webs under 0.4 mm allow the drill tip to break sideways into the adjacent hole and snap the bit. Keep minimum web ≥ 0.5–0.8 mm.`
    );
  }
  if (aFile < 0.3) {
    warnings.push(
      `TIGHT FILING ALLOWANCE (${aFile.toFixed(1)} mm): Any slight center-punch wander will gouge past your finished scribe line. Leave 0.5–1.0 mm for clean draw-filing.`
    );
  }

  if (input.cutMode === 'straight-cut') {
    const L = Math.max(2, input.cutLengthMm);
    const startX = input.endMode === 'closed-ends' ? aFile + r : r;
    const endX = input.endMode === 'closed-ends' ? L - aFile - r : L - r;
    const span = endX - startX;

    if (span < 0) {
      valid = false;
      warnings.push(
        `CUT LENGTH TOO SHORT (${L.toFixed(1)} mm): Must exceed drill diameter${
          input.endMode === 'closed-ends' ? ' plus both end allowances' : ''
        } (${(L - span).toFixed(1)} mm). Reduce drill diameter or increase cut length.`
      );
      holes.push({
        index: 1,
        pass: 1,
        xMm: Number((L / 2).toFixed(2)),
        yMm: Number(centerlineOffsetMm.toFixed(2)),
        edgeLabel: 'Cut Line',
      });
      const spanCovered = d;
      remainingProfileAreaMm2 = Math.max(0, spanCovered * centerlineOffsetMm - 0.5 * Math.PI * r * r);
      meanFileDepthMm = remainingProfileAreaMm2 / spanCovered;
    } else if (span === 0) {
      holes.push({
        index: 1,
        pass: 1,
        xMm: Number(startX.toFixed(2)),
        yMm: Number(centerlineOffsetMm.toFixed(2)),
        edgeLabel: 'Cut Line',
      });
      remainingProfileAreaMm2 = Math.max(0, d * centerlineOffsetMm - 0.5 * Math.PI * r * r);
      meanFileDepthMm = remainingProfileAreaMm2 / d;
    } else {
      const spaces = Math.max(1, Math.floor(span / (d + wMin)));
      const holeCount = spaces + 1;
      actualPitchMm = span / spaces;
      actualWebMm = actualPitchMm - d;
      actualPitchYMm = actualPitchMm;
      actualWebYMm = actualWebMm;
      webCount = spaces;

      if (actualWebMm < 0) {
        warnings.push(
          `OVERLAPPING HOLES (web ${actualWebMm.toFixed(2)} mm): Span is too short for 2 non-overlapping Ø${d.toFixed(1)} mm holes. Reduce drill diameter.`
        );
      } else if (actualWebMm < wMin - 0.01) {
        warnings.push(
          `WEB BELOW TARGET (${actualWebMm.toFixed(2)} mm < ${wMin.toFixed(1)} mm): Span fits only 2 holes closer than requested web.`
        );
      }

      for (let i = 0; i < holeCount; i++) {
        holes.push({
          index: i + 1,
          pass: i % 2 === 0 ? 1 : 2,
          xMm: Number((startX + i * actualPitchMm).toFixed(2)),
          yMm: Number(centerlineOffsetMm.toFixed(2)),
          edgeLabel: 'Cut Line',
        });
      }

      const spanCovered = span + d;
      const overlapCorrection =
        actualWebMm < 0 ? spaces * halfCircleOverlapArea(r, actualPitchMm) : 0;
      remainingProfileAreaMm2 = Math.max(
        0,
        spanCovered * centerlineOffsetMm - holeCount * (0.5 * Math.PI * r * r) + overlapCorrection
      );
      meanFileDepthMm = remainingProfileAreaMm2 / spanCovered;
    }
  } else if (input.cutMode === 'rect-window') {
    // Rectangular internal window cutout
    const W = Math.max(4, input.windowWidthMm);
    const H = Math.max(4, input.windowHeightMm);
    const xL = aFile + r;
    const xR = W - aFile - r;
    const yT = aFile + r;
    const yB = H - aFile - r;
    const spanX = xR - xL;
    const spanY = yB - yT;

    cornerDiagonalStockMm = Math.SQRT2 * (aFile + r) - r;

    if (spanX < d + 0.1 || spanY < d + 0.1) {
      valid = false;
      const minDim = (2 * aFile + 2 * d + 0.2).toFixed(1);
      warnings.push(
        `WINDOW TOO NARROW FOR Ø${d.toFixed(1)} MM CHAIN DRILLING: Both width and height must be at least ${minDim} mm (2·a_file + 2·d) to fit perimeter chain holes. Use a smaller drill bit.`
      );
    }

    if (spanX > 0 && spanY > 0) {
      const nx = Math.max(1, Math.floor(spanX / (d + wMin)));
      const ny = Math.max(1, Math.floor(spanY / (d + wMin)));
      actualPitchMm = spanX / nx;
      actualWebMm = actualPitchMm - d;
      actualPitchYMm = spanY / ny;
      actualWebYMm = actualPitchYMm - d;

      // Clockwise loop around perimeter: total holes = 2*(nx + ny), always EVEN!
      // Therefore alternating Pass 1 / Pass 2 around the loop NEVER puts two Pass-1 holes adjacent!
      let idx = 0;
      const pushHole = (x: number, y: number, edgeLabel: string) => {
        idx += 1;
        holes.push({
          index: idx,
          pass: idx % 2 === 1 ? 1 : 2,
          xMm: Number(x.toFixed(2)),
          yMm: Number(y.toFixed(2)),
          edgeLabel,
        });
      };

      for (let i = 0; i < nx; i++) pushHole(xL + i * actualPitchMm, yT, 'Top');
      for (let j = 0; j < ny; j++) pushHole(xR, yT + j * actualPitchYMm, 'Right');
      for (let i = 0; i < nx; i++) pushHole(xR - i * actualPitchMm, yB, 'Bottom');
      for (let j = 0; j < ny; j++) pushHole(xL, yB - j * actualPitchYMm, 'Left');

      webCount = holes.length;

      // Exact border area = (W*H - spanX*spanY) - (N/2 + 1) * pi * r^2
      const borderArea = W * H - spanX * spanY;
      const holesAreaInBorder = (holes.length / 2 + 1) * Math.PI * r * r;
      const overlapX = actualWebMm < 0 ? 2 * nx * halfCircleOverlapArea(r, actualPitchMm) : 0;
      const overlapY = actualWebYMm < 0 ? 2 * ny * halfCircleOverlapArea(r, actualPitchYMm) : 0;
      remainingProfileAreaMm2 = Math.max(
        0,
        borderArea - holesAreaInBorder + overlapX + overlapY
      );
      const perimeterMm = 2 * (W + H);
      meanFileDepthMm = remainingProfileAreaMm2 / perimeterMm;
    } else {
      holes.push({
        index: 1,
        pass: 1,
        xMm: Number((W / 2).toFixed(2)),
        yMm: Number((H / 2).toFixed(2)),
        edgeLabel: 'Center',
      });
    }
  } else if (input.cutMode === 'circular-hole') {
    // Large Circular Cutout using exact inscribed chord spacing
    const Dhole = Math.max(8, input.circleDiaMm ?? 65.0);
    const Rhole = Dhole / 2;
    const Rpitch = Rhole - aFile - r;
    pitchRadiusMm = Math.max(0, Rpitch);
    const cMin = d + wMin;

    // Need 2*Rpitch > cMin so sin(theta/2) = cMin / (2*Rpitch) < 1 and at least 4 holes fit
    const minPitchRadius = (cMin / Math.SQRT2) + 0.05;
    if (Rpitch < minPitchRadius) {
      valid = false;
      const minD = (2 * (minPitchRadius + aFile + r)).toFixed(1);
      warnings.push(
        `CIRCLE TOO SMALL FOR Ø${d.toFixed(1)} MM CHAIN DRILLING: Finished hole Ø must be at least ${minD} mm to fit a 4-hole minimum-web ring. Use a smaller drill bit or standard hole saw / step drill.`
      );
      holes.push({
        index: 1,
        pass: 1,
        xMm: Number(Rhole.toFixed(2)),
        yMm: Number(Rhole.toFixed(2)),
        edgeLabel: 'Center',
      });
    } else {
      const sinHalf = Math.min(0.9999, cMin / (2 * Rpitch));
      const thetaMin = 2 * Math.asin(sinHalf);
      const nMax = Math.floor((2 * Math.PI) / thetaMin);
      // Force largest even integer >= 4 so Pass 1 / Pass 2 alternates seamlessly around closed circle
      const N = Math.max(4, 2 * Math.floor(nMax / 2));
      const dTheta = (2 * Math.PI) / N;
      angularPitchDeg = (360 / N);
      actualPitchMm = 2 * Rpitch * Math.sin(Math.PI / N);
      actualWebMm = actualPitchMm - d;
      actualPitchYMm = actualPitchMm;
      actualWebYMm = actualWebMm;
      webCount = N;

      for (let k = 0; k < N; k++) {
        // Start at 12 o'clock (-pi/2) and step clockwise
        const ang = -Math.PI / 2 + k * dTheta;
        const degCw = ((k * 360) / N) % 360;
        holes.push({
          index: k + 1,
          pass: k % 2 === 0 ? 1 : 2,
          xMm: Number((Rhole + Rpitch * Math.cos(ang)).toFixed(2)),
          yMm: Number((Rhole + Rpitch * Math.sin(ang)).toFixed(2)),
          edgeLabel: `${degCw.toFixed(1)}°`,
        });
      }

      // Exact annulus minus exact exterior portions of N holes centered on R_pitch
      const annulusArea = Math.PI * (Rhole * Rhole - Rpitch * Rpitch);
      const holeOutArea = holeAreaOutsidePitchCircle(Rpitch, r);
      remainingProfileAreaMm2 = Math.max(0, annulusArea - N * holeOutArea);
      meanFileDepthMm = remainingProfileAreaMm2 / (Math.PI * Dhole);
    }
  } else {
    // Oblong / Slotted Cutout (2 semicircles of radius W/2 joined by 2 straight flats of length L - W)
    const Wslot = Math.max(8, input.slotWidthMm ?? 38.0);
    const Lslot = Math.max(Wslot + 2, input.slotLengthMm ?? 95.0);
    const Rend = Wslot / 2;
    const Lflat = Lslot - Wslot;
    const Rarc = Rend - aFile - r;
    pitchRadiusMm = Math.max(0, Rarc);
    const cMin = d + wMin;

    // Require 2*Rarc >= cMin so top & bottom straight rows do not collide across the slot width
    if (2 * Rarc < cMin || Lflat < cMin * 0.5) {
      valid = false;
      const minW = (2 * (aFile + r) + cMin).toFixed(1);
      warnings.push(
        `SLOT TOO NARROW FOR PERIMETER CHAIN DRILLING: Width must be at least ${minW} mm (2·a_file + 2·d + w_min) so top and bottom rows leave a central slug. Use a smaller drill bit or drill a single centerline row.`
      );
      holes.push({
        index: 1,
        pass: 1,
        xMm: Number((Lslot / 2).toFixed(2)),
        yMm: Number(Rend.toFixed(2)),
        edgeLabel: 'Center',
      });
    } else {
      const nFlat = Math.max(1, Math.floor(Lflat / cMin));
      const sinHalf = Math.min(0.9999, cMin / (2 * Rarc));
      const thetaMin = 2 * Math.asin(sinHalf);
      const nArc = Math.max(2, Math.floor(Math.PI / thetaMin));

      // Flat pitch (X) and inscribed end-arc chord pitch (Y field)
      actualPitchMm = Lflat / nFlat;
      actualWebMm = actualPitchMm - d;
      const dTheta = Math.PI / nArc;
      angularPitchDeg = 180 / nArc;
      actualPitchYMm = 2 * Rarc * Math.sin(dTheta / 2);
      actualWebYMm = actualPitchYMm - d;

      // Clockwise stadium loop anchored at the 4 tangent points -> total holes = 2*(nFlat + nArc), ALWAYS EVEN!
      let idx = 0;
      const pushHole = (x: number, y: number, edgeLabel: string) => {
        idx += 1;
        holes.push({
          index: idx,
          pass: idx % 2 === 1 ? 1 : 2,
          xMm: Number(x.toFixed(2)),
          yMm: Number(y.toFixed(2)),
          edgeLabel,
        });
      };

      const cxLeft = Rend;
      const cxRight = Rend + Lflat;
      const cyMid = Rend;
      const yTop = aFile + r;
      const yBot = Wslot - aFile - r;

      // Top flat: left tangent -> right tangent (nFlat holes, excluding right tangent)
      for (let i = 0; i < nFlat; i++) {
        pushHole(cxLeft + i * actualPitchMm, yTop, 'Top Flat');
      }
      // Right semicircle: -pi/2 -> +pi/2 (nArc holes, excluding bottom-right tangent)
      for (let k = 0; k < nArc; k++) {
        const ang = -Math.PI / 2 + k * dTheta;
        pushHole(cxRight + Rarc * Math.cos(ang), cyMid + Rarc * Math.sin(ang), 'Right Arc');
      }
      // Bottom flat: right tangent -> left tangent (nFlat holes, excluding left tangent)
      for (let i = 0; i < nFlat; i++) {
        pushHole(cxRight - i * actualPitchMm, yBot, 'Bottom Flat');
      }
      // Left semicircle: +pi/2 -> +3pi/2 (nArc holes, closing back to top-left tangent)
      for (let k = 0; k < nArc; k++) {
        const ang = Math.PI / 2 + k * dTheta;
        pushHole(cxLeft + Rarc * Math.cos(ang), cyMid + Rarc * Math.sin(ang), 'Left Arc');
      }

      webCount = holes.length;

      // Exact keep-side border area: 2 flat strips + full end-circle annulus minus exterior portions of holes
      const flatBorder = 2 * Lflat * centerlineOffsetMm;
      const endAnnulus = Math.PI * (Rend * Rend - Rarc * Rarc);
      const removedByFlats = 2 * nFlat * (0.5 * Math.PI * r * r);
      const removedByArcs = 2 * nArc * holeAreaOutsidePitchCircle(Rarc, r);
      remainingProfileAreaMm2 = Math.max(0, flatBorder + endAnnulus - removedByFlats - removedByArcs);
      const perimeterMm = 2 * Lflat + Math.PI * Wslot;
      meanFileDepthMm = remainingProfileAreaMm2 / perimeterMm;
    }
  }

  const holeCount = holes.length;
  const pass1Count = holes.filter((h) => h.pass === 1).length;
  const pass2Count = holes.filter((h) => h.pass === 2).length;
  const fileVolumeMm3 = remainingProfileAreaMm2 * t;
  const fileVolumeCm3 = fileVolumeMm3 / 1000;

  const worstWebMm = Math.max(0, actualWebMm, actualWebYMm);
  const maxWebAreaMm2 = worstWebMm * t;
  const shearStrengthMPa = mat.utsMPa * mat.shearRatio;
  const webShearForceN = shearStrengthMPa * maxWebAreaMm2;
  const webShearForceKgf = webShearForceN / 9.80665;

  let partingMethodTitle = 'Narrow Cold / Cape Chisel (Clean Pop)';
  let partingMethodDetail =
    'Support the work right against the steel vise jaw face along the cut line and shear each web with a sharp cape/cold chisel.';
  if (webShearForceN > 6000) {
    partingMethodTitle = 'Junior Hacksaw / Piercing Saw Blade Recommended';
    partingMethodDetail =
      'Each web requires >600 kgf to shear cold—heavy hammering risks distorting the plate. Thread a hacksaw blade through an end hole (or use a thin rotary cutoff wheel) to sever the webs cleanly.';
  } else if (webShearForceN > 2500) {
    partingMethodTitle = 'Sharp Cape Chisel (Vise-Backed) or Hacksaw Blade';
    partingMethodDetail =
      'Moderate web shear load—clamp rigidly in a heavy vise with the cut line level with the jaws, or sever the webs with a hacksaw blade to keep the plate dead flat.';
  }

  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;

  const equations: VerifiedEquationItem[] = [
    {
      id: 'chain-offset',
      name: 'Scribe-to-Punch Centerline Offset',
      formula: 'y_offset = d / 2 + a_file',
      substitution: `d=${fmtL(d, 1)}, a_file=${fmtL(aFile, 1)}`,
      resultDisplay: `Scribe punch line ${fmtL(centerlineOffsetMm)} inside finished line`,
      standard: 'Exact Tangent-Circle Clearance Geometry',
      classification: 'analytical',
    },
    {
      id: 'chain-pitch',
      name:
        input.cutMode === 'circular-hole'
          ? 'Exact Inscribed Chord Hole Spacing (Even Ring)'
          : input.cutMode === 'oblong-slot'
            ? 'Stadium Flat & Semicircular Chord Spacing'
            : 'Minimum-Web-Safe Equal Hole Pitch',
      formula:
        input.cutMode === 'circular-hole'
          ? 'R_pitch = D/2 − a_file − d/2  ;  N = 2·⌊π / arcsin((d + w_min)/(2·R_pitch))⌋  ;  p_chord = 2·R_pitch·sin(π/N)'
          : input.cutMode === 'oblong-slot'
            ? 'n_flat = ⌊(L−W)/(d+w_min)⌋  ;  n_arc = ⌊π / (2·arcsin((d+w_min)/(2·R_arc)))⌋  ;  N = 2·(n_flat + n_arc)'
            : 'N_spaces = ⌊S / (d + w_min)⌋  ;  p = S / N_spaces  ;  w_actual = p − d',
      substitution: `d=${fmtL(d, 1)}, w_min=${fmtL(wMin, 1)}, ${holeCount} holes (${pass1Count} Pass-1 + ${pass2Count} Pass-2)`,
      resultDisplay:
        input.cutMode === 'rect-window'
          ? `Pitch X=${fmtL(actualPitchMm)} (web ${fmtL(actualWebMm)}) · Pitch Y=${fmtL(actualPitchYMm)} (web ${fmtL(actualWebYMm)})`
          : input.cutMode === 'circular-hole'
            ? `Pitch circle R=${fmtL(pitchRadiusMm)} · Chord p=${fmtL(actualPitchMm)} (${angularPitchDeg.toFixed(1)}°) · Web ${fmtL(actualWebMm)}`
            : input.cutMode === 'oblong-slot'
              ? `Flat p=${fmtL(actualPitchMm)} (web ${fmtL(actualWebMm)}) · End-Arc chord=${fmtL(actualPitchYMm)} (web ${fmtL(actualWebYMm)})`
              : `Pitch p = ${fmtL(actualPitchMm)} · Actual Web w = ${fmtL(actualWebMm)}`,
      standard: 'Exact Inscribed Chord & Integer-Partition Geometry',
      classification: 'analytical',
    },
    {
      id: 'chain-file-vol',
      name: 'Exact Remaining Filing Profile Area & Volume',
      formula:
        input.cutMode === 'rect-window'
          ? 'A_rem = (W·H − S_x·S_y) − (N/2 + 1)·π·r²  ;  V_file = A_rem · t'
          : input.cutMode === 'circular-hole'
            ? 'A_rem = π·(R_hole² − R_pitch²) − N·A_out(R_pitch, r)  ;  V_file = A_rem · t'
            : input.cutMode === 'oblong-slot'
              ? 'A_rem = 2·L_flat·(r+a_file) + π·(R_end² − R_arc²) − 2n_flat·(πr²/2) − 2n_arc·A_out(R_arc, r)'
              : 'A_rem = (S + d)·(r + a_file) − N·(π·r² / 2)  ;  V_file = A_rem · t',
      substitution: `r=${fmtL(r, 2)}, t=${fmtL(t, 1)}, peak cusp=${fmtL(centerlineOffsetMm)}`,
      resultDisplay: `Mean file depth ${fmtL(meanFileDepthMm)} · Remove ${fileVolumeCm3.toFixed(2)} cm³ (${fileVolumeMm3.toFixed(0)} mm³)`,
      standard: 'Exact Euclidean Circle-Lens & Spandrel Integral',
      classification: 'analytical',
    },
    {
      id: 'chain-web-shear',
      name: 'Single Web Bridge Shear Breakout Force',
      formula: 'F_web = (0.60 · UTS) · w_actual · t',
      substitution: `UTS=${mat.utsMPa} MPa (${mat.name}), w=${fmtL(worstWebMm)}, t=${fmtL(t, 1)}`,
      resultDisplay: `${webShearForceN.toFixed(0)} N (${webShearForceKgf.toFixed(0)} kgf) per web`,
      standard: 'Ductile Shear Estimate (τ_u ≈ 0.60·UTS)',
      classification: 'standard',
    },
  ];

  return {
    valid,
    materialSpec: mat,
    centerlineOffsetMm: Number(centerlineOffsetMm.toFixed(2)),
    holeCount,
    pass1Count,
    pass2Count,
    webCount,
    actualPitchMm: Number(actualPitchMm.toFixed(2)),
    actualWebMm: Number(actualWebMm.toFixed(2)),
    actualPitchYMm: Number(actualPitchYMm.toFixed(2)),
    actualWebYMm: Number(actualWebYMm.toFixed(2)),
    pitchRadiusMm: Number(pitchRadiusMm.toFixed(2)),
    angularPitchDeg: Number(angularPitchDeg.toFixed(2)),
    minFileDepthMm: Number(aFile.toFixed(2)),
    peakCuspHeightMm: Number(centerlineOffsetMm.toFixed(2)),
    meanFileDepthMm: Number(meanFileDepthMm.toFixed(2)),
    remainingProfileAreaMm2: Number(remainingProfileAreaMm2.toFixed(1)),
    fileVolumeMm3: Number(fileVolumeMm3.toFixed(0)),
    fileVolumeCm3: Number(fileVolumeCm3.toFixed(2)),
    cornerDiagonalStockMm: Number(cornerDiagonalStockMm.toFixed(2)),
    maxWebAreaMm2: Number(maxWebAreaMm2.toFixed(2)),
    webShearForceN: Number(webShearForceN.toFixed(0)),
    webShearForceKgf: Number(webShearForceKgf.toFixed(0)),
    partingMethodTitle,
    partingMethodDetail,
    holes,
    warnings,
    equations,
  };
}

// ============================================================================
// 1:1 DXF EXPORTER (FINISH LINE + PASS 1 ODD + PASS 2 EVEN LAYERS)
// ============================================================================

export function buildChainDrillingDxf(
  input: ChainDrillingInput,
  res: ChainDrillingResult
): string {
  const r = Math.max(0.5, input.drillDiaMm / 2);
  let dxf =
    `0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n` +
    `0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLAYER\n70\n4\n` +
    `0\nLAYER\n2\nFINISH_LINE\n70\n0\n62\n1\n6\nCONTINUOUS\n` +
    `0\nLAYER\n2\nPASS1_ODD\n70\n0\n62\n5\n6\nCONTINUOUS\n` +
    `0\nLAYER\n2\nPASS2_EVEN\n70\n0\n62\n2\n6\nCONTINUOUS\n` +
    `0\nLAYER\n2\nCENTERLINES\n70\n0\n62\n3\n6\nCONTINUOUS\n` +
    `0\nENDTAB\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n`;

  const addLine = (x1: number, y1: number, x2: number, y2: number, layer: string) => {
    dxf += `0\nLINE\n8\n${layer}\n10\n${x1.toFixed(3)}\n20\n${y1.toFixed(3)}\n30\n0.0\n11\n${x2.toFixed(3)}\n21\n${y2.toFixed(3)}\n31\n0.0\n`;
  };
  const addCircle = (x: number, y: number, rad: number, layer: string) => {
    dxf += `0\nCIRCLE\n8\n${layer}\n10\n${x.toFixed(3)}\n20\n${y.toFixed(3)}\n30\n0.0\n40\n${rad.toFixed(3)}\n`;
  };

  const addArc = (cx: number, cy: number, rad: number, startDeg: number, endDeg: number, layer: string) => {
    dxf += `0\nARC\n8\n${layer}\n10\n${cx.toFixed(3)}\n20\n${cy.toFixed(3)}\n30\n0.0\n40\n${rad.toFixed(3)}\n50\n${startDeg.toFixed(2)}\n51\n${endDeg.toFixed(2)}\n`;
  };

  if (input.cutMode === 'straight-cut') {
    const L = Math.max(2, input.cutLengthMm);
    addLine(0, 0, L, 0, 'FINISH_LINE');
    if (input.endMode === 'closed-ends') {
      const endDepth = res.centerlineOffsetMm + r + 2;
      addLine(0, 0, 0, endDepth, 'FINISH_LINE');
      addLine(L, 0, L, endDepth, 'FINISH_LINE');
    }
    addLine(0, res.centerlineOffsetMm, L, res.centerlineOffsetMm, 'CENTERLINES');
  } else if (input.cutMode === 'rect-window') {
    const W = Math.max(4, input.windowWidthMm);
    const H = Math.max(4, input.windowHeightMm);
    addLine(0, 0, W, 0, 'FINISH_LINE');
    addLine(W, 0, W, H, 'FINISH_LINE');
    addLine(W, H, 0, H, 'FINISH_LINE');
    addLine(0, H, 0, 0, 'FINISH_LINE');
  } else if (input.cutMode === 'circular-hole') {
    const D = Math.max(8, input.circleDiaMm ?? 65.0);
    const Rhole = D / 2;
    addCircle(Rhole, Rhole, Rhole, 'FINISH_LINE');
    if (res.pitchRadiusMm > 0) {
      addCircle(Rhole, Rhole, res.pitchRadiusMm, 'CENTERLINES');
    }
    addLine(Rhole - 4, Rhole, Rhole + 4, Rhole, 'CENTERLINES');
    addLine(Rhole, Rhole - 4, Rhole, Rhole + 4, 'CENTERLINES');
  } else {
    const Wslot = Math.max(8, input.slotWidthMm ?? 38.0);
    const Lslot = Math.max(Wslot + 2, input.slotLengthMm ?? 95.0);
    const Rend = Wslot / 2;
    const Lflat = Lslot - Wslot;
    addLine(Rend, 0, Rend + Lflat, 0, 'FINISH_LINE');
    addLine(Rend, Wslot, Rend + Lflat, Wslot, 'FINISH_LINE');
    addArc(Rend + Lflat, Rend, Rend, 270, 90, 'FINISH_LINE');
    addArc(Rend, Rend, Rend, 90, 270, 'FINISH_LINE');
    addLine(Rend - 3, Rend, Rend + 3, Rend, 'CENTERLINES');
    addLine(Rend, Rend - 3, Rend, Rend + 3, 'CENTERLINES');
    addLine(Rend + Lflat - 3, Rend, Rend + Lflat + 3, Rend, 'CENTERLINES');
    addLine(Rend + Lflat, Rend - 3, Rend + Lflat, Rend + 3, 'CENTERLINES');
  }

  for (const h of res.holes) {
    const layer = h.pass === 1 ? 'PASS1_ODD' : 'PASS2_EVEN';
    addCircle(h.xMm, h.yMm, r, layer);
    // Small center-punch crosshairs
    addLine(h.xMm - 1.0, h.yMm, h.xMm + 1.0, h.yMm, 'CENTERLINES');
    addLine(h.xMm, h.yMm - 1.0, h.xMm, h.yMm + 1.0, 'CENTERLINES');
  }

  dxf += `0\nENDSEC\n0\nEOF\n`;
  return dxf;
}

// ============================================================================
// 1:1 PRINTABLE CENTER-PUNCH TEMPLATE (HTML WITH TRUE-MM SVG & 50MM RULER)
// ============================================================================

function escHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildChainDrillingTemplateHtml(
  input: ChainDrillingInput,
  res: ChainDrillingResult,
  unit: UnitSystem
): string {
  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;

  const marginMm = 12;
  const r = input.drillDiaMm / 2;
  const circleD = Math.max(8, input.circleDiaMm ?? 65.0);
  const slotW = Math.max(8, input.slotWidthMm ?? 38.0);
  const slotL = Math.max(slotW + 2, input.slotLengthMm ?? 95.0);

  const partW =
    input.cutMode === 'straight-cut'
      ? Math.max(20, input.cutLengthMm)
      : input.cutMode === 'rect-window'
        ? Math.max(20, input.windowWidthMm)
        : input.cutMode === 'circular-hole'
          ? circleD
          : slotL;
  const partH =
    input.cutMode === 'straight-cut'
      ? Math.max(24, res.centerlineOffsetMm + r + 10)
      : input.cutMode === 'rect-window'
        ? Math.max(20, input.windowHeightMm)
        : input.cutMode === 'circular-hole'
          ? circleD
          : slotW;

  const svgW = partW + marginMm * 2;
  const svgH = partH + marginMm * 2;
  // A4 portrait printable width (with 12mm margins): 186mm x 273mm; US Letter portrait: 191.9mm x 255.4mm
  // A4/Letter landscape printable area: ~255-273mm x 186-191mm
  const useLandscape = svgW > 186 && svgW <= 270 && svgH <= 186;
  const exceedsSinglePage =
    useLandscape ? svgW > 270 || svgH > 186 : svgW > 186 || svgH > 250;

  const pageSizeNotice = exceedsSinglePage
    ? `<div class="warn-box"><strong>Oversize 1:1 Template (${svgW.toFixed(0)} × ${svgH.toFixed(0)} mm):</strong> Exceeds single-sheet A4/US Letter printable bounds. Enable <strong>Poster / Tile at 100%</strong> in your print dialog, or export the <strong>1:1 DXF</strong> for wide-format / CAD plotting.</div>`
    : useLandscape
      ? `<div class="info-box"><strong>Auto-Landscape Sheet (${svgW.toFixed(0)} × ${svgH.toFixed(0)} mm):</strong> Print orientation is set to <strong>Landscape at 100% Actual Size</strong> so the full pattern fits on one A4/Letter page without scaling.</div>`
      : '';

  const holesSvg = res.holes
    .map((h) => {
      const cx = marginMm + h.xMm;
      const cy = marginMm + h.yMm;
      const col = h.pass === 1 ? '#1d4ed8' : '#d97706';
      return `<g>
        <circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${r.toFixed(2)}" fill="none" stroke="${col}" stroke-width="0.35" />
        <line x1="${(cx - 1.4).toFixed(2)}" y1="${cy.toFixed(2)}" x2="${(cx + 1.4).toFixed(2)}" y2="${cy.toFixed(2)}" stroke="${col}" stroke-width="0.25" />
        <line x1="${cx.toFixed(2)}" y1="${(cy - 1.4).toFixed(2)}" x2="${cx.toFixed(2)}" y2="${(cy + 1.4).toFixed(2)}" stroke="${col}" stroke-width="0.25" />
        <circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="0.35" fill="${col}" />
      </g>`;
    })
    .join('');

  const closedEndLinesSvg =
    input.cutMode === 'straight-cut' && input.endMode === 'closed-ends'
      ? `<line x1="${marginMm}" y1="${marginMm}" x2="${marginMm}" y2="${(marginMm + partH - 4).toFixed(2)}" stroke="#dc2626" stroke-width="0.55" />
         <line x1="${(marginMm + partW).toFixed(2)}" y1="${marginMm}" x2="${(marginMm + partW).toFixed(2)}" y2="${(marginMm + partH - 4).toFixed(2)}" stroke="#dc2626" stroke-width="0.55" />`
      : '';

  const finishSvg =
    input.cutMode === 'straight-cut'
      ? `<line x1="${marginMm}" y1="${marginMm}" x2="${marginMm + partW}" y2="${marginMm}" stroke="#dc2626" stroke-width="0.55" />
         ${closedEndLinesSvg}
         <line x1="${marginMm}" y1="${(marginMm + res.centerlineOffsetMm).toFixed(2)}" x2="${marginMm + partW}" y2="${(marginMm + res.centerlineOffsetMm).toFixed(2)}" stroke="#64748b" stroke-width="0.25" stroke-dasharray="2,1.5" />`
      : input.cutMode === 'rect-window'
        ? `<rect x="${marginMm}" y="${marginMm}" width="${partW}" height="${partH}" fill="none" stroke="#dc2626" stroke-width="0.55" />`
        : input.cutMode === 'circular-hole'
          ? `<circle cx="${(marginMm + circleD / 2).toFixed(2)}" cy="${(marginMm + circleD / 2).toFixed(2)}" r="${(circleD / 2).toFixed(2)}" fill="none" stroke="#dc2626" stroke-width="0.55" />
             ${res.pitchRadiusMm > 0 ? `<circle cx="${(marginMm + circleD / 2).toFixed(2)}" cy="${(marginMm + circleD / 2).toFixed(2)}" r="${res.pitchRadiusMm.toFixed(2)}" fill="none" stroke="#64748b" stroke-width="0.25" stroke-dasharray="2,1.5" />` : ''}
             <line x1="${(marginMm + circleD / 2 - 4).toFixed(2)}" y1="${(marginMm + circleD / 2).toFixed(2)}" x2="${(marginMm + circleD / 2 + 4).toFixed(2)}" y2="${(marginMm + circleD / 2).toFixed(2)}" stroke="#0f172a" stroke-width="0.25" />
             <line x1="${(marginMm + circleD / 2).toFixed(2)}" y1="${(marginMm + circleD / 2 - 4).toFixed(2)}" x2="${(marginMm + circleD / 2).toFixed(2)}" y2="${(marginMm + circleD / 2 + 4).toFixed(2)}" stroke="#0f172a" stroke-width="0.25" />`
          : `<rect x="${marginMm}" y="${marginMm}" width="${slotL.toFixed(2)}" height="${slotW.toFixed(2)}" rx="${(slotW / 2).toFixed(2)}" ry="${(slotW / 2).toFixed(2)}" fill="none" stroke="#dc2626" stroke-width="0.55" />
             ${res.pitchRadiusMm > 0 ? `<rect x="${(marginMm + res.centerlineOffsetMm).toFixed(2)}" y="${(marginMm + res.centerlineOffsetMm).toFixed(2)}" width="${(slotL - 2 * res.centerlineOffsetMm).toFixed(2)}" height="${(slotW - 2 * res.centerlineOffsetMm).toFixed(2)}" rx="${res.pitchRadiusMm.toFixed(2)}" ry="${res.pitchRadiusMm.toFixed(2)}" fill="none" stroke="#64748b" stroke-width="0.25" stroke-dasharray="2,1.5" />` : ''}`;

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8" />
<title>FormMetal — 1:1 Chain Drilling Center-Punch Template</title>
<style>
  @page { ${useLandscape ? 'size: landscape; ' : ''}margin: 12mm; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; margin: 18px; font-size: 12px; }
  h1 { font-size: 16px; margin: 0 0 6px 0; }
  .sub { color: #475569; margin: 0 0 12px 0; font-size: 11px; }
  .warn-box { background: #fffbeb; border: 1px solid #f59e0b; color: #92400e; border-radius: 6px; padding: 8px 10px; margin-bottom: 12px; font-size: 11px; }
  .info-box { background: #eff6ff; border: 1px solid #93c5fd; color: #1e40af; border-radius: 6px; padding: 8px 10px; margin-bottom: 12px; font-size: 11px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 14px; }
  .kpi { border: 1px solid #cbd5e1; border-radius: 6px; padding: 7px 9px; }
  .kpi .lbl { font-size: 10px; color: #64748b; text-transform: uppercase; }
  .kpi .val { font-size: 13px; font-weight: 700; font-family: monospace; margin-top: 2px; }
  .tpl-wrap { border: 1px dashed #94a3b8; padding: 8px; display: inline-block; background: #fff; margin-bottom: 12px; }
  .note { font-size: 11px; color: #334155; margin-top: 8px; }
</style></head><body>
  <h1>FormMetal — 1:1 Chain Drilling Center-Punch Template</h1>
  <p class="sub">Print at <strong>100% / Actual Size</strong> (disable Fit-to-Page). Verify the 50 mm scale bar with a steel rule before gluing onto your plate. Drill <strong>Blue (Pass 1 — Odd)</strong> holes first, then <strong>Amber (Pass 2 — Even)</strong> holes.</p>
  ${pageSizeNotice}
  <div class="grid">
    <div class="kpi"><div class="lbl">Drill Bit Ø</div><div class="val">${escHtml(fmtL(input.drillDiaMm, 1))}</div></div>
    <div class="kpi"><div class="lbl">Scribe → Punch Line</div><div class="val">${escHtml(fmtL(res.centerlineOffsetMm))}</div></div>
    <div class="kpi"><div class="lbl">Hole Pitch / Web</div><div class="val">${escHtml(fmtL(res.actualPitchMm))} / ${escHtml(fmtL(res.actualWebMm))}</div></div>
    <div class="kpi"><div class="lbl">Total Holes</div><div class="val">${res.holeCount} (${res.pass1Count} P1 + ${res.pass2Count} P2)</div></div>
  </div>

  <div class="tpl-wrap">
    <svg xmlns="http://www.w3.org/2000/svg" width="${svgW.toFixed(1)}mm" height="${svgH.toFixed(1)}mm" viewBox="0 0 ${svgW.toFixed(2)} ${svgH.toFixed(2)}">
      ${finishSvg}
      ${holesSvg}
    </svg>
  </div>

  <div>
    <div style="font-size:10px;font-weight:700;color:#475569;margin-bottom:3px;">1:1 PRINT SCALE CHECK BAR — MUST MEASURE EXACTLY 50.0 MM</div>
    <svg xmlns="http://www.w3.org/2000/svg" width="56mm" height="10mm" viewBox="0 0 56 10">
      <line x1="3" y1="5" x2="53" y2="5" stroke="#0f172a" stroke-width="0.45" />
      <line x1="3" y1="2" x2="3" y2="8" stroke="#0f172a" stroke-width="0.45" />
      <line x1="28" y1="3" x2="28" y2="7" stroke="#0f172a" stroke-width="0.35" />
      <line x1="53" y1="2" x2="53" y2="8" stroke="#0f172a" stroke-width="0.45" />
      <text x="28" y="9.4" text-anchor="middle" font-size="2.6" font-family="monospace" fill="#0f172a">50.0 mm</text>
    </svg>
  </div>
  <p class="note"><strong>Red Solid Line:</strong> Final finished edge after filing. <strong>Parting Advice:</strong> ${escHtml(res.partingMethodTitle)} (${res.webShearForceKgf} kgf/web in ${escHtml(res.materialSpec.name)}). <strong>Filing:</strong> ${escHtml(res.materialSpec.fileAdvice)}</p>
</body></html>`;
}
