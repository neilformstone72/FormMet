import { UnitSystem } from '../types/engineering';
import { VerifiedEquationItem } from './equationsCatalog';

export type FestiveMode = 'folded-star' | 'slotted-tree' | 'punched-bauble';

export type FestiveMaterialId =
  | 'copper-c101'
  | 'brass-cz108'
  | 'alu-1050-h14'
  | 'alu-3003-h14'
  | 'alu-5052-h32'
  | 'body-steel-cr4'
  | 'stainless-304';

export interface FestiveMaterialSpec {
  id: FestiveMaterialId;
  name: string;
  shortName: string;
  densityKgM3: number;
  shearStrengthMPa: number;
  clearancePctPerSide: number;
  penetrationFractionKp: number;
  minBendRadiusMult: number; // multiples of thickness t
  kFactor: number;
  finishNote: string;
  colorHex: string;
}

export const FESTIVE_MATERIALS: Record<FestiveMaterialId, FestiveMaterialSpec> = {
  'copper-c101': {
    id: 'copper-c101',
    name: 'Copper C101 (Half-Hard Sheet)',
    shortName: 'Copper C101',
    densityKgM3: 8940,
    shearStrengthMPa: 160,
    clearancePctPerSide: 5.0,
    penetrationFractionKp: 0.55,
    minBendRadiusMult: 0.5,
    kFactor: 0.40,
    finishNote: 'Polishes to warm mirror shine; clear-lacquer or wax to hold colour, or let age to bronze patina.',
    colorHex: '#b45309',
  },
  'brass-cz108': {
    id: 'brass-cz108',
    name: 'Brass CZ108 / C260 (Cartridge Brass)',
    shortName: 'Brass CZ108',
    densityKgM3: 8470,
    shearStrengthMPa: 220,
    clearancePctPerSide: 6.0,
    penetrationFractionKp: 0.48,
    minBendRadiusMult: 0.8,
    kFactor: 0.42,
    finishNote: 'Crisp folds and bright gold lustre; anneal dull-red + quench if sharp creases work-harden.',
    colorHex: '#ca8a04',
  },
  'alu-1050-h14': {
    id: 'alu-1050-h14',
    name: 'Aluminium 1050-H14 (Commercially Pure)',
    shortName: '1050-H14 Alu',
    densityKgM3: 2710,
    shearStrengthMPa: 75,
    clearancePctPerSide: 5.0,
    penetrationFractionKp: 0.60,
    minBendRadiusMult: 0.5,
    kFactor: 0.40,
    finishNote: 'Easiest to hand-fold and punch on a 1 t arbor press; very lightweight for tree branches.',
    colorHex: '#64748b',
  },
  'alu-3003-h14': {
    id: 'alu-3003-h14',
    name: 'Aluminium 3003-H14 (Forming Alloy)',
    shortName: '3003-H14 Alu',
    densityKgM3: 2730,
    shearStrengthMPa: 100,
    clearancePctPerSide: 5.0,
    penetrationFractionKp: 0.55,
    minBendRadiusMult: 0.8,
    kFactor: 0.42,
    finishNote: 'Stiffer than 1050 while still crisp on sharp folds and clean on burr-free punched holes.',
    colorHex: '#475569',
  },
  'alu-5052-h32': {
    id: 'alu-5052-h32',
    name: 'Aluminium 5052-H32 (Marine / Structural)',
    shortName: '5052-H32 Alu',
    densityKgM3: 2680,
    shearStrengthMPa: 140,
    clearancePctPerSide: 6.0,
    penetrationFractionKp: 0.50,
    minBendRadiusMult: 1.0,
    kFactor: 0.44,
    finishNote: 'Ideal for larger free-standing slotted trees and outdoor wreaths; resists bending out of shape.',
    colorHex: '#334155',
  },
  'body-steel-cr4': {
    id: 'body-steel-cr4',
    name: 'Mild Steel CR4 / Tinplate (DC01)',
    shortName: 'CR4 Steel / Tin',
    densityKgM3: 7850,
    shearStrengthMPa: 250,
    clearancePctPerSide: 6.0,
    penetrationFractionKp: 0.50,
    minBendRadiusMult: 0.5,
    kFactor: 0.38,
    finishNote: 'TIG-tacks or soft-solders cleanly; paint, oil-blacken, or clear-coat raw brushed steel.',
    colorHex: '#1e293b',
  },
  'stainless-304': {
    id: 'stainless-304',
    name: 'Stainless Steel 304 (2B / Brushed)',
    shortName: '304 Stainless',
    densityKgM3: 7930,
    shearStrengthMPa: 440,
    clearancePctPerSide: 8.5,
    penetrationFractionKp: 0.35,
    minBendRadiusMult: 1.2,
    kFactor: 0.45,
    finishNote: 'Weatherproof outdoor ornaments; high shear load—use shear-ground punch or laser/waterjet.',
    colorHex: '#0f172a',
  },
};

export interface Pt2D {
  x: number;
  y: number;
}

// ============================================================================
// MODE 1: 3D FOLDED SHEET-METAL CHRISTMAS STAR (EXACT 3D VECTOR GEOMETRY)
// ============================================================================

export type StarPointCount = 5 | 6 | 8;

export interface FoldedStarInput {
  points: StarPointCount;
  outerDiameterMm: number; // Tip-to-tip circumscribed diameter 2R
  valleyRatio: number; // r / R (0.25 to 0.65; pentagram exact = (3-sqrt(5))/2 ≈ 0.382)
  apexDepthMm: number; // Half-star pyramid height H (full double-sided depth = 2H)
  doubleSided: boolean; // Make 2 halves joined back-to-back
  materialId: FestiveMaterialId;
  thicknessMm: number;
  includeSeamTab: boolean;
  seamTabWidthMm: number;
  apexReliefHoleMm: number; // Small center relief hole to avoid apex bunching
}

export interface StarFlatPiece {
  label: string;
  pointCount: number;
  spanDeg: number;
  outlinePts: Pt2D[];
  ridgeLines: Array<{ from: Pt2D; to: Pt2D }>;
  valleyLines: Array<{ from: Pt2D; to: Pt2D }>;
  tabFoldLine: { from: Pt2D; to: Pt2D } | null;
  widthMm: number;
  heightMm: number;
}

export interface FoldedStarResult {
  material: FestiveMaterialSpec;
  outerRadiusMm: number;
  innerRadiusMm: number;
  sectorHalfAngleDeg: number; // θ = 180 / N
  ridgeLengthMm: number; // √(R² + H²)
  valleyLengthMm: number; // √(r² + H²)
  perimeterEdgeMm: number; // √(R² + r² - 2Rr cos θ)
  facetApexAngleDeg: number; // α_facet on flat sheet
  totalFlatSpanDeg: number; // 2N · α_facet
  blankLayout: 'single-piece' | 'two-piece-split';
  dartGapAngleDeg: number; // max(0, 360 - 2N·α) when positive-curvature single piece
  angularExcessDeg: number; // max(0, 2N·α - 360) when hyperbolic spiky star
  ridgeBendDeflectionDeg: number; // Fold UP from flat (180° - included)
  ridgeIncludedAngleDeg: number; // Interior dihedral angle at ridge
  valleyBendDeflectionDeg: number; // Fold DOWN from flat
  valleyIncludedAngleDeg: number; // Interior dihedral angle at valley
  rimWedgeAngleDeg: number; // Included angle between front & back halves at perimeter
  halfStarDepthMm: number;
  fullStarDepthMm: number;
  flatBoundingWidthMm: number;
  flatBoundingHeightMm: number;
  surfaceAreaOneHalfCm2: number;
  massOneHalfGrams: number;
  totalMassGrams: number;
  bendAllowanceRidgeMm: number;
  bendAllowanceValleyMm: number;
  flatPieces: StarFlatPiece[]; // 1 piece if 2Nα <= 358°, else 2 non-overlapping split fans
  flatOutlinePts: Pt2D[]; // Primary piece outline (convenience alias to flatPieces[0].outlinePts)
  ridgeLines: Array<{ from: Pt2D; to: Pt2D }>;
  valleyLines: Array<{ from: Pt2D; to: Pt2D }>;
  tabFoldLine: { from: Pt2D; to: Pt2D } | null;
  warnings: string[];
  steps: Array<{ step: string; title: string; detail: string }>;
  equations: VerifiedEquationItem[];
}

export interface FestivePresetDef<T> {
  id: string;
  label: string;
  summary: string;
  patch: Partial<T>;
}

export const FOLDED_STAR_PRESETS: FestivePresetDef<FoldedStarInput>[] = [
  {
    id: 'copper-5pt-tree-topper',
    label: '5-Point Copper Star (180 mm)',
    summary: 'Classic golden-ratio 5-point 3D star in 0.6 mm copper, double-sided for tree topper or window.',
    patch: {
      points: 5,
      outerDiameterMm: 180,
      valleyRatio: 0.382,
      apexDepthMm: 26,
      doubleSided: true,
      materialId: 'copper-c101',
      thicknessMm: 0.6,
      includeSeamTab: true,
      seamTabWidthMm: 7,
      apexReliefHoleMm: 2.5,
    },
  },
  {
    id: 'brass-6pt-moravian',
    label: '6-Point Brass Star (140 mm)',
    summary: 'Crisp 6-point faceted star in 0.5 mm cartridge brass with deep dramatic facets.',
    patch: {
      points: 6,
      outerDiameterMm: 140,
      valleyRatio: 0.42,
      apexDepthMm: 24,
      doubleSided: true,
      materialId: 'brass-cz108',
      thicknessMm: 0.5,
      includeSeamTab: true,
      seamTabWidthMm: 6,
      apexReliefHoleMm: 2.0,
    },
  },
  {
    id: 'steel-8pt-barn-star',
    label: '8-Point Wall Barn Star (280 mm)',
    summary: 'Single-sided 0.8 mm CR4 mild steel workshop wall star with 8 sharp folded points.',
    patch: {
      points: 8,
      outerDiameterMm: 280,
      valleyRatio: 0.40,
      apexDepthMm: 38,
      doubleSided: false,
      materialId: 'body-steel-cr4',
      thicknessMm: 0.8,
      includeSeamTab: true,
      seamTabWidthMm: 9,
      apexReliefHoleMm: 3.0,
    },
  },
  {
    id: 'alu-5pt-mini-ornament',
    label: 'Mini 5-Point Alu Ornament (90 mm)',
    summary: 'Featherweight 0.5 mm 1050 aluminium hanging star—cuts with tin snips and folds by hand over a steel rule.',
    patch: {
      points: 5,
      outerDiameterMm: 90,
      valleyRatio: 0.382,
      apexDepthMm: 14,
      doubleSided: true,
      materialId: 'alu-1050-h14',
      thicknessMm: 0.5,
      includeSeamTab: true,
      seamTabWidthMm: 5,
      apexReliefHoleMm: 2.0,
    },
  },
];

export function createDefaultFoldedStarInput(): FoldedStarInput {
  const p = FOLDED_STAR_PRESETS[0].patch;
  return {
    points: p.points ?? 5,
    outerDiameterMm: p.outerDiameterMm ?? 180,
    valleyRatio: p.valleyRatio ?? 0.382,
    apexDepthMm: p.apexDepthMm ?? 26,
    doubleSided: p.doubleSided ?? true,
    materialId: p.materialId ?? 'copper-c101',
    thicknessMm: p.thicknessMm ?? 0.6,
    includeSeamTab: p.includeSeamTab ?? true,
    seamTabWidthMm: p.seamTabWidthMm ?? 7,
    apexReliefHoleMm: p.apexReliefHoleMm ?? 2.5,
  };
}

export function calculateFoldedStar(
  input: FoldedStarInput,
  unit: UnitSystem = 'mm'
): FoldedStarResult {
  const material = FESTIVE_MATERIALS[input.materialId];
  const N = input.points;
  const R = Math.max(20, input.outerDiameterMm / 2);
  const ratio = Math.max(0.22, Math.min(0.68, input.valleyRatio));
  const r = R * ratio;
  const H = Math.max(2, Math.min(R * 0.9, input.apexDepthMm));
  const t = Math.max(0.25, Math.min(3.0, input.thicknessMm));
  const tabW = input.includeSeamTab ? Math.max(3, Math.min(20, input.seamTabWidthMm)) : 0;

  const theta = Math.PI / N;
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  // Exact 3D edge lengths
  const Lridge = Math.sqrt(R * R + H * H);
  const Lvalley = Math.sqrt(r * r + H * H);
  const Ledge = Math.sqrt(R * R + r * r - 2 * R * r * cosT);

  // Exact facet apex angle α_facet via exact Law of Cosines
  const cosAlpha = Math.max(
    -1,
    Math.min(1, (H * H + R * r * cosT) / (Lridge * Lvalley))
  );
  const alphaRad = Math.acos(cosAlpha);
  const alphaDeg = (alphaRad * 180) / Math.PI;
  const totalFlatSpanDeg = 2 * N * alphaDeg;
  const isTwoPieceSplit = totalFlatSpanDeg > 358;
  const blankLayout: FoldedStarResult['blankLayout'] = isTwoPieceSplit
    ? 'two-piece-split'
    : 'single-piece';
  const dartGapAngleDeg = isTwoPieceSplit ? 0 : Math.max(0, 360 - totalFlatSpanDeg);
  const angularExcessDeg = isTwoPieceSplit ? Math.max(0, totalFlatSpanDeg - 360) : 0;

  // Exact outward unit face normals for dihedral bend angles
  // Facet 1 (A -> P -> V+): u = (R, 0, -H), v+ = (r cosθ, r sinθ, -H)
  const n1x = H * r * sinT;
  const n1y = H * (R - r * cosT);
  const n1z = R * r * sinT;
  const n1Mag = Math.sqrt(n1x * n1x + n1y * n1y + n1z * n1z);
  const u1x = n1x / n1Mag;
  const u1y = n1y / n1Mag;
  const u1z = n1z / n1Mag;

  // Facet 2 (A -> V- -> P): mirror across y=0
  const u2x = u1x;
  const u2y = -u1y;
  const u2z = u1z;

  // Ridge dihedral deflection (fold UP along A-P)
  const dotRidge = Math.max(-1, Math.min(1, u1x * u2x + u1y * u2y + u1z * u2z));
  const ridgeBendDeflectionDeg = (Math.acos(dotRidge) * 180) / Math.PI;
  const ridgeIncludedAngleDeg = 180 - ridgeBendDeflectionDeg;

  // Facet 3 (adjacent star point sharing valley A-V+): rotate u2 by +2θ around Z
  const cos2T = Math.cos(2 * theta);
  const sin2T = Math.sin(2 * theta);
  const u3x = u2x * cos2T - u2y * sin2T;
  const u3y = u2x * sin2T + u2y * cos2T;
  const u3z = u2z;

  // Valley dihedral deflection (fold DOWN along A-V+)
  const dotValley = Math.max(-1, Math.min(1, u1x * u3x + u1y * u3y + u1z * u3z));
  const valleyBendDeflectionDeg = (Math.acos(dotValley) * 180) / Math.PI;
  const valleyIncludedAngleDeg = 180 - valleyBendDeflectionDeg;

  // Facet slope from base plane z=0 -> double-sided rim included wedge angle = 2 * slope
  const slopeFromBaseRad = Math.acos(Math.max(-1, Math.min(1, u1z)));
  const rimWedgeAngleDeg = (2 * slopeFromBaseRad * 180) / Math.PI;

  // Exact surface area of 2N triangles: each triangle has area 0.5 * ||u x v+|| = 0.5 * n1Mag
  const surfaceAreaOneHalfMm2 = N * n1Mag;
  const surfaceAreaOneHalfCm2 = surfaceAreaOneHalfMm2 / 100;
  // Volume in m³ = (area mm² * t mm) * 1e-9; mass in g = vol * density * 1000
  const massOneHalfGrams = surfaceAreaOneHalfMm2 * t * 1e-6 * material.densityKgM3;
  const totalMassGrams = input.doubleSided ? massOneHalfGrams * 2 : massOneHalfGrams;

  // DIN 6935 Bend Allowance reference along ridge and valley (assuming inside radius R_i = max(0.5t, minBendRadiusMult*t))
  const ri = Math.max(0.5 * t, material.minBendRadiusMult * t);
  const bendAllowanceRidgeMm =
    ((ridgeBendDeflectionDeg * Math.PI) / 180) * (ri + material.kFactor * t);
  const bendAllowanceValleyMm =
    ((valleyBendDeflectionDeg * Math.PI) / 180) * (ri + material.kFactor * t);

  // Helper to build a clean non-overlapping flat fan blank of `ptCount` star points (2*ptCount facets)
  const buildFanPiece = (ptCount: number, label: string): StarFlatPiece => {
    const spanRad = 2 * ptCount * alphaRad;
    // Center the fan symmetrically pointing UP (+π/2 in math coords) so the open gap faces straight DOWN (-π/2)
    const startAng = Math.PI / 2 - spanRad / 2;
    const perim: Pt2D[] = [];
    const rLines: Array<{ from: Pt2D; to: Pt2D }> = [];
    const vLines: Array<{ from: Pt2D; to: Pt2D }> = [];

    for (let k = 0; k <= 2 * ptCount; k++) {
      const ang = startAng + k * alphaRad;
      const isTip = k % 2 === 1;
      const rad = isTip ? Lridge : Lvalley;
      const pt: Pt2D = { x: rad * Math.cos(ang), y: rad * Math.sin(ang) };
      perim.push(pt);
      if (isTip) {
        rLines.push({ from: { x: 0, y: 0 }, to: pt });
      } else if (k > 0 && k < 2 * ptCount) {
        vLines.push({ from: { x: 0, y: 0 }, to: pt });
      }
    }

    const outline: Pt2D[] = [{ x: 0, y: 0 }, ...perim];
    let tabLine: { from: Pt2D; to: Pt2D } | null = null;

    if (input.includeSeamTab && tabW > 0) {
      const endAng = startAng + 2 * ptCount * alphaRad;
      const dx = Math.cos(endAng);
      const dy = Math.sin(endAng);
      const nx = -Math.sin(endAng);
      const ny = Math.cos(endAng);
      const inset = Math.min(Lvalley * 0.25, tabW * 0.85);
      outline.push(
        {
          x: (Lvalley - inset) * dx + tabW * nx,
          y: (Lvalley - inset) * dy + tabW * ny,
        },
        {
          x: inset * dx + tabW * nx,
          y: inset * dy + tabW * ny,
        }
      );
      tabLine = { from: { x: 0, y: 0 }, to: perim[perim.length - 1] };
    }

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of outline) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }

    return {
      label,
      pointCount: ptCount,
      spanDeg: Number(((spanRad * 180) / Math.PI).toFixed(2)),
      outlinePts: outline,
      ridgeLines: rLines,
      valleyLines: vLines,
      tabFoldLine: tabLine,
      widthMm: Number((maxX - minX).toFixed(1)),
      heightMm: Number((maxY - minY).toFixed(1)),
    };
  };

  const flatPieces: StarFlatPiece[] = isTwoPieceSplit
    ? [
        buildFanPiece(Math.ceil(N / 2), `Section A (${Math.ceil(N / 2)} Points)`),
        buildFanPiece(Math.floor(N / 2), `Section B (${Math.floor(N / 2)} Points)`),
      ]
    : [buildFanPiece(N, `Single-Piece Blank (${N} Points)`)];

  const primaryPiece = flatPieces[0];
  const flatBoundingWidthMm = primaryPiece.widthMm;
  const flatBoundingHeightMm = primaryPiece.heightMm;

  const warnings: string[] = [];
  if (t > 1.2) {
    warnings.push(
      `HEAVY SHEET GAUGE (${t.toFixed(1)} mm): Sharp converging folds at the star apex become very stiff above 1.2 mm. Consider 0.5–0.8 mm sheet or score/kerf the back of the fold lines.`
    );
  }
  if (ridgeBendDeflectionDeg > 115 || valleyBendDeflectionDeg > 115) {
    warnings.push(
      `VERY STEEP FOLD ANGLE (Ridge ${ridgeBendDeflectionDeg.toFixed(1)}° / Valley ${valleyBendDeflectionDeg.toFixed(1)}°): Reduce apex depth H or widen valley ratio r/R to prevent cracking along the sharp creases.`
    );
  }
  if (!isTwoPieceSplit && dartGapAngleDeg < 8) {
    warnings.push(
      `SHALLOW 3D RELIEF (Dart gap only ${dartGapAngleDeg.toFixed(1)}°): Increase apex depth H so the star reads strongly in 3D and resists oil-canning.`
    );
  }
  if (!isTwoPieceSplit && input.includeSeamTab && dartGapAngleDeg < 14) {
    warnings.push(
      `NARROW DART GAP FOR TAB: The ${tabW.toFixed(1)} mm seam tab may overlap the opposite cut edge in the flat pattern. Trim tab width or increase apex depth.`
    );
  }
  if (input.materialId === 'stainless-304' && t >= 0.8) {
    warnings.push(
      'SPRINGBACK IN 304 STAINLESS: Expect 4–6° springback on every ridge and valley fold; overbend slightly and hold closed while TIG tacking the dart seam.'
    );
  }

  const fmtL = (mm: number, dec = 1) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 2)} in` : `${mm.toFixed(dec)} mm`;

  const steps: Array<{ step: string; title: string; detail: string }> = [
    {
      step: '01',
      title: isTwoPieceSplit
        ? `Cut 2 Zero-Overlap Fan Sections (${flatPieces[0].pointCount} + ${flatPieces[1].pointCount} Points)`
        : 'Transfer 1:1 Single-Piece Flat Pattern & Punch Center Relief',
      detail: isTwoPieceSplit
        ? `Because this spiky star has ${totalFlatSpanDeg.toFixed(1)}° total facet angle around the apex (+${angularExcessDeg.toFixed(1)}° hyperbolic excess > 360°), it splits cleanly into Section A (${flatPieces[0].pointCount} pts, ${flatPieces[0].spanDeg}°) and Section B (${flatPieces[1].pointCount} pts, ${flatPieces[1].spanDeg}°) with zero overlap. Cut ${input.doubleSided ? 'TWO sets (4 blanks total)' : 'ONE set (2 blanks)'} in ${fmtL(t, 2)} ${material.shortName}.`
        : `Cut ${input.doubleSided ? 'TWO identical blanks' : 'ONE blank'} (${fmtL(flatBoundingWidthMm)} × ${fmtL(flatBoundingHeightMm)} envelope) in ${fmtL(t, 2)} ${material.shortName}. ${
            input.apexReliefHoleMm > 0
              ? `Punch or drill the Ø${fmtL(input.apexReliefHoleMm, 1)} center relief hole FIRST so all ${2 * N} fold lines terminate cleanly without tearing.`
              : 'Lightly center-punch the apex before scribing all fold rays.'
          }`,
    },
    {
      step: '02',
      title: `Crease All ${N} Ridges UP (${ridgeBendDeflectionDeg.toFixed(1)}° Bend)`,
      detail: `Using a folding bar, box-and-pan brake, or straight steel bar clamped in a vice, fold every solid blue ridge ray UP to an interior included angle of ${ridgeIncludedAngleDeg.toFixed(1)}° (${ridgeBendDeflectionDeg.toFixed(1)}° from flat).`,
    },
    {
      step: '03',
      title: `Reverse-Fold Valleys DOWN (${valleyBendDeflectionDeg.toFixed(1)}° Bend)`,
      detail: `Flip the blank and crease the dashed amber valley rays DOWN to ${valleyIncludedAngleDeg.toFixed(1)}° included (${valleyBendDeflectionDeg.toFixed(1)}° from flat). Work progressively in two gentle passes so the apex stays crisp.`,
    },
    {
      step: '04',
      title: input.doubleSided
        ? isTwoPieceSplit
          ? 'Join Section A + B Valley Seams, Then Join Front & Back Halves'
          : 'Close Dart Seam & Join Front + Back Halves'
        : isTwoPieceSplit
          ? 'Join Section A + B Valley Seams & Mount Hanging Loop'
          : 'Close the Dart Seam & Mount Hanging Loop',
      detail: isTwoPieceSplit
        ? `Mate Section A and Section B along their two valley edges ${
            input.includeSeamTab
              ? `(lap and solder/epoxy/tack the ${fmtL(tabW, 1)} seam tabs underneath)`
              : '(butt-TIG tack flush)'
          } to form a rigid ${N}-point shell.${
            input.doubleSided
              ? ` Repeat for the back half and join around the outer perimeter (rim wedge angle ${rimWedgeAngleDeg.toFixed(1)}°).`
              : ' Solder or tack a small wire hanging loop inside the top ridge.'
          }`
        : `Pull the ${dartGapAngleDeg.toFixed(1)}° dart gap closed ${
            input.includeSeamTab
              ? `(lap and solder/epoxy/tack the ${fmtL(tabW, 1)} seam tab underneath)`
              : '(butt-TIG tack flush)'
          }.${
            input.doubleSided
              ? ` Repeat for the second half, align points, and join around the perimeter (rim wedge angle ${rimWedgeAngleDeg.toFixed(1)}°).`
              : ' Solder or weld a small wire hanging loop inside the top ridge.'
          }`,
    },
  ];

  const equations: VerifiedEquationItem[] = [
    {
      id: 'star-edges',
      name: '3D Facet True Edge Lengths',
      formula: 'L_ridge = √(R² + H²) ; L_valley = √(r² + H²) ; L_edge = √(R² + r² − 2Rr cos θ)',
      substitution: `R=${R.toFixed(1)}, r=${r.toFixed(1)}, H=${H.toFixed(1)}, θ=${(180 / N).toFixed(1)}°`,
      resultDisplay: `Ridge ${Lridge.toFixed(2)} mm · Valley ${Lvalley.toFixed(2)} mm · Edge ${Ledge.toFixed(2)} mm`,
      standard: 'Exact 3D Euclidean Geometry',
      classification: 'analytical',
    },
    {
      id: 'star-dart',
      name: isTwoPieceSplit
        ? 'Flat Facet Apex Angle & Hyperbolic Excess (2-Piece Split)'
        : 'Flat Facet Apex Angle & Positive-Curvature Dart Gap',
      formula: 'cos α = (H² + Rr cos θ) / (L_ridge · L_valley) ; Σ = 2N·α',
      substitution: `2×${N} × ${alphaDeg.toFixed(2)}° = ${totalFlatSpanDeg.toFixed(2)}°`,
      resultDisplay: isTwoPieceSplit
        ? `α = ${alphaDeg.toFixed(2)}° · Excess +${angularExcessDeg.toFixed(2)}° → 2-Piece Split`
        : `α = ${alphaDeg.toFixed(2)}° · Dart Gap = ${dartGapAngleDeg.toFixed(2)}°`,
      standard: 'Developable Polyhedral Unfolding (Law of Cosines)',
      classification: 'analytical',
    },
    {
      id: 'star-dihedrals',
      name: 'Exact Ridge (UP) & Valley (DOWN) Dihedral Bend Angles',
      formula: 'β_ridge = arccos(n̂₁ · n̂₂)  ;  β_valley = arccos(n̂₁ · R_z(2θ)n̂₂)',
      substitution: `n̂₁ = (${u1x.toFixed(3)}, ${u1y.toFixed(3)}, ${u1z.toFixed(3)})`,
      resultDisplay: `Ridge UP ${ridgeBendDeflectionDeg.toFixed(1)}° · Valley DOWN ${valleyBendDeflectionDeg.toFixed(1)}°`,
      standard: 'Exact 3D Face-Normal Dot Product',
      classification: 'analytical',
    },
    {
      id: 'star-area-mass',
      name: 'Exact Surface Area & Finished Mass',
      formula: 'A_half = N · ‖(P−A) × (V₊−A)‖  ;  m = A · t · ρ',
      substitution: `${surfaceAreaOneHalfCm2.toFixed(1)} cm² × ${t.toFixed(2)} mm × ${material.densityKgM3} kg/m³`,
      resultDisplay: `${massOneHalfGrams.toFixed(1)} g / half (${totalMassGrams.toFixed(1)} g total)`,
      standard: 'Exact Cross-Product Area',
      classification: 'analytical',
    },
  ];

  return {
    material,
    outerRadiusMm: Number(R.toFixed(2)),
    innerRadiusMm: Number(r.toFixed(2)),
    sectorHalfAngleDeg: Number((180 / N).toFixed(2)),
    ridgeLengthMm: Number(Lridge.toFixed(2)),
    valleyLengthMm: Number(Lvalley.toFixed(2)),
    perimeterEdgeMm: Number(Ledge.toFixed(2)),
    facetApexAngleDeg: Number(alphaDeg.toFixed(2)),
    totalFlatSpanDeg: Number(totalFlatSpanDeg.toFixed(2)),
    blankLayout,
    dartGapAngleDeg: Number(dartGapAngleDeg.toFixed(2)),
    angularExcessDeg: Number(angularExcessDeg.toFixed(2)),
    ridgeBendDeflectionDeg: Number(ridgeBendDeflectionDeg.toFixed(1)),
    ridgeIncludedAngleDeg: Number(ridgeIncludedAngleDeg.toFixed(1)),
    valleyBendDeflectionDeg: Number(valleyBendDeflectionDeg.toFixed(1)),
    valleyIncludedAngleDeg: Number(valleyIncludedAngleDeg.toFixed(1)),
    rimWedgeAngleDeg: Number(rimWedgeAngleDeg.toFixed(1)),
    halfStarDepthMm: Number(H.toFixed(1)),
    fullStarDepthMm: Number((input.doubleSided ? 2 * H : H).toFixed(1)),
    flatBoundingWidthMm,
    flatBoundingHeightMm,
    surfaceAreaOneHalfCm2: Number(surfaceAreaOneHalfCm2.toFixed(1)),
    massOneHalfGrams: Number(massOneHalfGrams.toFixed(1)),
    totalMassGrams: Number(totalMassGrams.toFixed(1)),
    bendAllowanceRidgeMm: Number(bendAllowanceRidgeMm.toFixed(2)),
    bendAllowanceValleyMm: Number(bendAllowanceValleyMm.toFixed(2)),
    flatPieces,
    flatOutlinePts: primaryPiece.outlinePts,
    ridgeLines: primaryPiece.ridgeLines,
    valleyLines: primaryPiece.valleyLines,
    tabFoldLine: primaryPiece.tabFoldLine,
    warnings,
    steps,
    equations,
  };
}

// ============================================================================
// MODE 2: INTERLOCKING SLOTTED SHEET-METAL TREE & SILHOUETTES
// ============================================================================

export type SlottedShapeType =
  | 'layered-tree'
  | 'nordic-tree'
  | 'standing-star'
  | 'slotted-bauble';

export type SlottedCutProcess =
  | 'hand-tools'
  | 'laser-fiber'
  | 'waterjet'
  | 'plasma-fine'
  | 'cnc-mill';

export type SlotFitClass = 'press-snug' | 'hand-slide' | 'paint-coat' | 'custom';

export interface SlottedTreeInput {
  shapeType: SlottedShapeType;
  heightMm: number; // Overall assembled height (or diameter for bauble)
  baseWidthMm: number; // Overall max silhouette width
  tiers: number; // 3, 4, or 5 tiers for layered-tree / nordic-tree
  materialId: FestiveMaterialId;
  thicknessMm: number;
  fitClass: SlotFitClass;
  customClearanceMm: number;
  cutProcess: SlottedCutProcess;
  kerfMm: number;
  kerfCompMode: 'controller-g41' | 'baked-centerline';
  includeTopEyelet: boolean;
  eyeletDiaMm: number;
}

export interface SlottedPlateGeometry {
  label: string;
  slotEntry: 'top' | 'bottom';
  outlinePts: Pt2D[]; // Closed polygon in mm, centered on x=0, base at y=0
  reliefCircle: { x: number; y: number; r: number };
  eyeletCircle: { x: number; y: number; r: number } | null;
  slotLengthMm: number;
}

export interface SlottedTreeResult {
  material: FestiveMaterialSpec;
  fitClearanceMm: number;
  finishedSlotWidthMm: number; // t + fitClearance
  cadDrawnSlotWidthMm: number; // nominal if controller-g41, or finished - kerf if baked-centerline
  reliefHoleDiaMm: number;
  engagementSpanMm: number;
  plateASlotLengthMm: number;
  plateBSlotLengthMm: number;
  plateA: SlottedPlateGeometry;
  plateB: SlottedPlateGeometry;
  totalSheetAreaCm2: number;
  totalMassGrams: number;
  totalCutLengthMm: number;
  warnings: string[];
  equations: VerifiedEquationItem[];
}

export const SLOTTED_TREE_PRESETS: FestivePresetDef<SlottedTreeInput>[] = [
  {
    id: 'steel-desk-tree-200',
    label: '200 mm Desk Tree · 1.5 mm Steel (Laser)',
    summary: 'Classic 4-tier slide-together mild steel Christmas tree with hand-slide flat-pack slot clearance.',
    patch: {
      shapeType: 'layered-tree',
      heightMm: 200,
      baseWidthMm: 135,
      tiers: 4,
      materialId: 'body-steel-cr4',
      thicknessMm: 1.5,
      fitClass: 'hand-slide',
      cutProcess: 'laser-fiber',
      kerfMm: 0.15,
      kerfCompMode: 'controller-g41',
      includeTopEyelet: false,
    },
  },
  {
    id: 'alu-nordic-tree-260',
    label: '260 mm Nordic Tree · 2.0 mm Alu (Powder Coat)',
    summary: 'Modern angular pine tree with +0.35 mm paint/powder-coat slot allowance so plates lock after coating.',
    patch: {
      shapeType: 'nordic-tree',
      heightMm: 260,
      baseWidthMm: 150,
      tiers: 4,
      materialId: 'alu-5052-h32',
      thicknessMm: 2.0,
      fitClass: 'paint-coat',
      cutProcess: 'plasma-fine',
      kerfMm: 1.0,
      kerfCompMode: 'controller-g41',
      includeTopEyelet: false,
    },
  },
  {
    id: 'brass-standing-star-150',
    label: '150 mm Standing Brass Star · 1.2 mm',
    summary: 'Self-standing 2-plate interlocking 5-point star in 1.2 mm brass with snug friction-fit slot.',
    patch: {
      shapeType: 'standing-star',
      heightMm: 150,
      baseWidthMm: 150,
      tiers: 5,
      materialId: 'brass-cz108',
      thicknessMm: 1.2,
      fitClass: 'press-snug',
      cutProcess: 'hand-tools',
      kerfMm: 0,
      kerfCompMode: 'controller-g41',
      includeTopEyelet: true,
      eyeletDiaMm: 3.5,
    },
  },
  {
    id: 'copper-slotted-bauble-85',
    label: 'Ø85 mm 3D Slotted Copper Bauble · 0.9 mm',
    summary: 'Two interlocking Ø85 mm copper discs that slide together at 90° into a 3D hanging tree ornament.',
    patch: {
      shapeType: 'slotted-bauble',
      heightMm: 85,
      baseWidthMm: 85,
      tiers: 3,
      materialId: 'copper-c101',
      thicknessMm: 0.9,
      fitClass: 'press-snug',
      cutProcess: 'hand-tools',
      kerfMm: 0,
      kerfCompMode: 'controller-g41',
      includeTopEyelet: true,
      eyeletDiaMm: 4.0,
    },
  },
];

export function createDefaultSlottedTreeInput(): SlottedTreeInput {
  const p = SLOTTED_TREE_PRESETS[0].patch;
  return {
    shapeType: p.shapeType ?? 'layered-tree',
    heightMm: p.heightMm ?? 200,
    baseWidthMm: p.baseWidthMm ?? 135,
    tiers: p.tiers ?? 4,
    materialId: p.materialId ?? 'body-steel-cr4',
    thicknessMm: p.thicknessMm ?? 1.5,
    fitClass: p.fitClass ?? 'hand-slide',
    customClearanceMm: 0.15,
    cutProcess: p.cutProcess ?? 'laser-fiber',
    kerfMm: p.kerfMm ?? 0.15,
    kerfCompMode: p.kerfCompMode ?? 'controller-g41',
    includeTopEyelet: p.includeTopEyelet ?? false,
    eyeletDiaMm: p.eyeletDiaMm ?? 4.0,
  };
}

/**
 * Generates the right-half silhouette profile from TOP (x >= 0, y = H) down to BASE (x >= 0, y = 0).
 * Does not include x=0 top/bottom points; those are spliced cleanly with the center slot.
 */
function buildRightHalfProfile(
  shapeType: SlottedShapeType,
  H: number,
  W: number,
  tiers: number
): { rightPts: Pt2D[]; topY: number; bottomY: number } {
  const halfW = W / 2;

  if (shapeType === 'layered-tree') {
    const trunkH = H * 0.12;
    const trunkHalfW = Math.max(8, halfW * 0.18);
    const canopyH = H - trunkH;
    const nTiers = Math.max(3, Math.min(5, Math.round(tiers)));
    const pts: Pt2D[] = [];

    for (let i = 0; i < nTiers; i++) {
      const fracBottom = (i + 1) / nTiers;
      const tierBottomY = H - canopyH * fracBottom;
      // Outer bough width grows smoothly from top tier to widest bottom tier
      const outerX = halfW * (0.36 + 0.64 * (i / Math.max(1, nTiers - 1)));
      pts.push({ x: outerX, y: tierBottomY });

      if (i < nTiers - 1) {
        // Step inward to start next tier slightly higher (upward swept branch overhang)
        const innerX = outerX * 0.56;
        const stepUpY = tierBottomY + (canopyH / nTiers) * 0.18;
        pts.push({ x: innerX, y: stepUpY });
      }
    }

    // Bottom of lowest bough steps inward to trunk, then down to base y=0
    pts.push({ x: trunkHalfW, y: trunkH });
    pts.push({ x: trunkHalfW, y: 0 });
    return { rightPts: pts, topY: H, bottomY: 0 };
  }

  if (shapeType === 'nordic-tree') {
    const trunkH = H * 0.10;
    const trunkHalfW = Math.max(7, halfW * 0.15);
    const canopyH = H - trunkH;
    const nTiers = Math.max(3, Math.min(5, Math.round(tiers)));
    const pts: Pt2D[] = [];

    for (let i = 0; i < nTiers; i++) {
      const fracBottom = (i + 1) / nTiers;
      const yBottom = H - canopyH * fracBottom;
      const outerX = halfW * ((i + 1) / nTiers);
      pts.push({ x: outerX, y: yBottom });
      if (i < nTiers - 1) {
        // Crisp horizontal inward step (architectural Nordic look)
        pts.push({ x: outerX * 0.68, y: yBottom });
      }
    }
    pts.push({ x: trunkHalfW, y: trunkH });
    pts.push({ x: trunkHalfW, y: 0 });
    return { rightPts: pts, topY: H, bottomY: 0 };
  }

  if (shapeType === 'standing-star') {
    // 5-point star centered at (0, cy) whose two lower points rest level on y = 0 and top tip is at y = H
    // Top point is at cy + R = H; bottom two points are at cy - R cos(36°) = 0
    // => R * (1 + cos 36°) = H => R = H / (1 + cos 36°)
    const cos36 = Math.cos((36 * Math.PI) / 180);
    const R = H / (1 + cos36);
    const cy = R * cos36;
    const r = R * 0.42; // Slightly sturdier inner core for interlocking slot strength

    // Right-half vertices from top tip (90°) clockwise to bottom valley (-90°):
    // k=1: inner valley at 54°; k=2: right arm tip at 18°; k=3: lower-right valley at -18°; k=4: bottom-right foot at -54°
    const anglesDeg = [54, 18, -18, -54];
    const pts: Pt2D[] = anglesDeg.map((deg, idx) => {
      const rad = (deg * Math.PI) / 180;
      const rr = idx % 2 === 0 ? r : R;
      return { x: rr * Math.cos(rad), y: cy + rr * Math.sin(rad) };
    });
    // Bottom center valley is at y = cy - r
    return { rightPts: pts, topY: H, bottomY: cy - r };
  }

  // slotted-bauble: Circle of diameter H centered at (0, H/2), sampled cleanly along right semicircle
  const R = H / 2;
  const cy = R;
  const steps = 24;
  const pts: Pt2D[] = [];
  for (let i = 1; i < steps; i++) {
    const ang = Math.PI / 2 - (i / steps) * Math.PI; // from just below top to just above bottom
    pts.push({ x: R * Math.cos(ang), y: cy + R * Math.sin(ang) });
  }
  return { rightPts: pts, topY: H, bottomY: 0 };
}

function polygonAreaMm2(pts: Pt2D[]): number {
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) * 0.5;
}

function polygonPerimeterMm(pts: Pt2D[]): number {
  let p = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    p += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return p;
}

export function calculateSlottedTree(
  input: SlottedTreeInput,
  unit: UnitSystem = 'mm'
): SlottedTreeResult {
  const material = FESTIVE_MATERIALS[input.materialId];
  const H = Math.max(50, Math.min(600, input.heightMm));
  const W =
    input.shapeType === 'slotted-bauble' || input.shapeType === 'standing-star'
      ? H
      : Math.max(40, Math.min(500, input.baseWidthMm));
  const t = Math.max(0.5, Math.min(6.0, input.thicknessMm));

  const fitClearanceMm =
    input.fitClass === 'press-snug'
      ? 0.05
      : input.fitClass === 'hand-slide'
        ? 0.15
        : input.fitClass === 'paint-coat'
          ? 0.35
          : Math.max(0, Math.min(1.5, input.customClearanceMm));

  const kerf =
    input.cutProcess === 'hand-tools' ? 0 : Math.max(0, Math.min(4.0, input.kerfMm));

  const finishedSlotWidthMm = t + fitClearanceMm;
  const cadDrawnSlotWidthMm =
    input.kerfCompMode === 'baked-centerline'
      ? Math.max(0.1, finishedSlotWidthMm - kerf)
      : finishedSlotWidthMm;

  const halfSlot = cadDrawnSlotWidthMm / 2;
  const { rightPts, topY, bottomY } = buildRightHalfProfile(
    input.shapeType,
    H,
    W,
    input.tiers
  );

  // Engagement span between bottomY and topY
  const engagementSpanMm = topY - bottomY;
  // Midpoint with +0.2 mm total anti-bottoming margin (+0.1 mm per slot) so plates seat flush without rocking
  const midY = bottomY + engagementSpanMm / 2;
  const overcut = 0.1;
  const plateASlotBottomY = midY - overcut;
  const plateBSlotTopY = midY + overcut;

  const plateASlotLengthMm = topY - plateASlotBottomY;
  const plateBSlotLengthMm = plateBSlotTopY - bottomY;
  const reliefHoleDiaMm = Number(Math.max(finishedSlotWidthMm, 1.5).toFixed(2));

  // Build Plate A outline (TOP-entry slot down to plateASlotBottomY)
  // Start at top-right of slot mouth (+halfSlot, topY_mouth), trace right half down to base, mirror left half up to (-halfSlot, topY_mouth), drop down slot
  const topSlotMouthY =
    input.shapeType === 'layered-tree' || input.shapeType === 'nordic-tree' || input.shapeType === 'standing-star'
      ? // Interpolate silhouette Y at x = halfSlot along first segment from (0, topY) to rightPts[0]
        topY - (halfSlot / Math.max(halfSlot, rightPts[0].x)) * (topY - rightPts[0].y)
      : topY - (H / 2 - Math.sqrt(Math.max(0, (H / 2) * (H / 2) - halfSlot * halfSlot)));

  const bottomSlotMouthY =
    input.shapeType === 'slotted-bauble'
      ? H / 2 - Math.sqrt(Math.max(0, (H / 2) * (H / 2) - halfSlot * halfSlot))
      : input.shapeType === 'standing-star'
        ? bottomY +
          (halfSlot / Math.max(halfSlot, rightPts[rightPts.length - 1].x)) *
            (rightPts[rightPts.length - 1].y - bottomY)
        : bottomY;

  const leftPtsAsc = [...rightPts].reverse().map((p) => ({ x: -p.x, y: p.y }));

  const plateAPts: Pt2D[] = [
    { x: halfSlot, y: topSlotMouthY },
    ...rightPts,
    { x: 0, y: bottomY },
    ...leftPtsAsc,
    { x: -halfSlot, y: topSlotMouthY },
    { x: -halfSlot, y: plateASlotBottomY },
    { x: halfSlot, y: plateASlotBottomY },
  ];

  // Build Plate B outline (BOTTOM-entry slot up to plateBSlotTopY)
  const plateBPts: Pt2D[] = [
    { x: 0, y: topY },
    ...rightPts,
    { x: halfSlot, y: bottomSlotMouthY },
    { x: halfSlot, y: plateBSlotTopY },
    { x: -halfSlot, y: plateBSlotTopY },
    { x: -halfSlot, y: bottomSlotMouthY },
    ...leftPtsAsc,
  ];

  const eyeletR = input.includeTopEyelet ? Math.max(1.0, input.eyeletDiaMm / 2) : 0;
  // Place top hanging eyelet on Plate B (which has a solid unslotted top!) just below the apex
  const eyeletOffsetFromTop =
    input.shapeType === 'slotted-bauble'
      ? Math.max(eyeletR + 3.5, H * 0.08)
      : Math.max(eyeletR + 6.0, H * 0.11);
  const plateBEyelet =
    input.includeTopEyelet && plateBSlotTopY < topY - eyeletOffsetFromTop - eyeletR - 2
      ? { x: 0, y: topY - eyeletOffsetFromTop, r: eyeletR }
      : null;

  const plateA: SlottedPlateGeometry = {
    label: 'Plate A (Top-Entry Slot)',
    slotEntry: 'top',
    outlinePts: plateAPts,
    reliefCircle: { x: 0, y: plateASlotBottomY, r: reliefHoleDiaMm / 2 },
    eyeletCircle: null,
    slotLengthMm: Number(plateASlotLengthMm.toFixed(2)),
  };

  const plateB: SlottedPlateGeometry = {
    label: 'Plate B (Bottom-Entry Slot)',
    slotEntry: 'bottom',
    outlinePts: plateBPts,
    reliefCircle: { x: 0, y: plateBSlotTopY, r: reliefHoleDiaMm / 2 },
    eyeletCircle: plateBEyelet,
    slotLengthMm: Number(plateBSlotLengthMm.toFixed(2)),
  };

  const areaA = polygonAreaMm2(plateAPts);
  const areaB = polygonAreaMm2(plateBPts);
  const totalSheetAreaCm2 = (areaA + areaB) / 100;
  const totalMassGrams = (areaA + areaB) * t * 1e-6 * material.densityKgM3;
  const totalCutLengthMm = polygonPerimeterMm(plateAPts) + polygonPerimeterMm(plateBPts);

  const warnings: string[] = [];
  if (input.kerfCompMode === 'baked-centerline' && kerf >= finishedSlotWidthMm) {
    warnings.push(
      `KERF EXCEEDS SLOT WIDTH: Your ${kerf.toFixed(2)} mm cut kerf is wider than the target ${finishedSlotWidthMm.toFixed(2)} mm slot. Use thicker sheet, laser/waterjet, or hand-cut with a fine jeweller's saw.`
    );
  } else if (kerf > 0 && finishedSlotWidthMm < kerf * 1.25) {
    warnings.push(
      `TIGHT KERF-TO-SLOT RATIO: Slot width (${finishedSlotWidthMm.toFixed(2)} mm) is close to ${kerf.toFixed(2)} mm kerf. Lead-in from the open mouth of the slot and test-cut a scrap coupon first.`
    );
  }
  if (input.cutProcess === 'cnc-mill') {
    warnings.push(
      `CNC END-MILL CORNER RADIUS: A Ø${kerf.toFixed(2)} mm cutter leaves a ${(kerf / 2).toFixed(2)} mm fillet at the slot bottom. Pre-drill or dog-bone the Ø${reliefHoleDiaMm.toFixed(2)} mm end relief so the mating plate seats flush.`
    );
  }
  if (t < 1.0 && H > 180) {
    warnings.push(
      `SLENDER SHEET FOR ${H.toFixed(0)} mm HEIGHT: ${t.toFixed(1)} mm ${material.shortName} may flex on a tall stand-up piece. Use 1.2–2.0 mm sheet for crisp rigidity.`
    );
  }

  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 2)} in` : `${mm.toFixed(dec)} mm`;

  const equations: VerifiedEquationItem[] = [
    {
      id: 'slot-width-fit',
      name: 'Target Finished Interlocking Slot Width',
      formula: 'W_slot = t + c_fit',
      substitution: `${t.toFixed(2)} mm + ${fitClearanceMm.toFixed(2)} mm`,
      resultDisplay: `${fmtL(finishedSlotWidthMm, 2)}`,
      standard: 'Sheet Metal Tab-and-Slot Tolerance Practice',
      classification: 'analytical',
    },
    {
      id: 'slot-kerf-cad',
      name: 'CAD Drawn Slot Width (Kerf Compensation)',
      formula:
        input.kerfCompMode === 'controller-g41'
          ? 'W_CAD = W_slot  (CAM/CNC applies G41/G42 kerf offset)'
          : 'W_CAD = W_slot − k_kerf  (centerline toolpath baked in)',
      substitution:
        input.kerfCompMode === 'controller-g41'
          ? `Nominal ${finishedSlotWidthMm.toFixed(2)} mm (kerf ${kerf.toFixed(2)} mm handled by CAM)`
          : `${finishedSlotWidthMm.toFixed(2)} − ${kerf.toFixed(2)} mm`,
      resultDisplay: `${fmtL(cadDrawnSlotWidthMm, 2)}`,
      standard: 'CNC Laser / Plasma / Waterjet Kerf Geometry',
      classification: 'analytical',
    },
    {
      id: 'slot-engagement',
      name: 'Zero-Rock Flush Slot Engagement Depths',
      formula: 'L_A = L_B = (H_engage / 2) + 0.10 mm overcut',
      substitution: `(${engagementSpanMm.toFixed(1)} / 2) + 0.10 mm`,
      resultDisplay: `Plate A ${plateASlotLengthMm.toFixed(2)} mm · Plate B ${plateBSlotLengthMm.toFixed(2)} mm`,
      standard: 'Interlocking Orthogonal Plate Geometry',
      classification: 'analytical',
    },
  ];

  return {
    material,
    fitClearanceMm: Number(fitClearanceMm.toFixed(2)),
    finishedSlotWidthMm: Number(finishedSlotWidthMm.toFixed(2)),
    cadDrawnSlotWidthMm: Number(cadDrawnSlotWidthMm.toFixed(2)),
    reliefHoleDiaMm,
    engagementSpanMm: Number(engagementSpanMm.toFixed(1)),
    plateASlotLengthMm: Number(plateASlotLengthMm.toFixed(2)),
    plateBSlotLengthMm: Number(plateBSlotLengthMm.toFixed(2)),
    plateA,
    plateB,
    totalSheetAreaCm2: Number(totalSheetAreaCm2.toFixed(1)),
    totalMassGrams: Number(totalMassGrams.toFixed(1)),
    totalCutLengthMm: Number(totalCutLengthMm.toFixed(0)),
    warnings,
    equations,
  };
}

// ============================================================================
// MODE 3 (OPTION 5): PUNCHED & DIMPLED TIN / COPPER TREE BAUBLES
// ============================================================================

export type BaublePatternType =
  | 'snowflake-6'
  | 'starburst-8'
  | 'rosette-rings'
  | 'dimpled-ring';

export interface BaubleHole {
  id: string;
  group: string;
  xMm: number;
  yMm: number;
  radiusMm: number; // Polar distance from disc center
  angleDeg: number; // Polar angle (0° = +X, 90° = top)
  diameterMm: number;
  dimpled: boolean;
}

export interface PunchToolSummary {
  diameterMm: number;
  count: number;
  dieBoreMm: number;
  clearancePerSideMm: number;
  flatForceN: number;
  flatForceTonnes: number;
  concaveShearForceN: number;
  concaveShearForceTonnes: number;
  fitsPressFlat: boolean;
  fitsPressShear: boolean;
}

export interface PunchedBaubleInput {
  patternType: BaublePatternType;
  discDiameterMm: number;
  materialId: FestiveMaterialId;
  thicknessMm: number;
  centerHoleDiaMm: number;
  innerHoleDiaMm: number;
  outerHoleDiaMm: number;
  innerRingCount: number; // Used in rosette-rings & dimpled-ring
  outerRingCount: number; // Used in rosette-rings
  hangingHoleDiaMm: number;
  pressCapacityTonnes: number;
}

export interface PunchedBaubleResult {
  material: FestiveMaterialSpec;
  discRadiusMm: number;
  holes: BaubleHole[];
  totalHoleCount: number;
  openAreaPct: number;
  minInterHoleWebMm: number;
  minRimWebMm: number;
  minSafeWebMm: number;
  webCheckOk: boolean;
  punchTools: PunchToolSummary[];
  outerDiscBlankForceTonnes: number;
  finishedMassGrams: number;
  warnings: string[];
  equations: VerifiedEquationItem[];
}

export const PUNCHED_BAUBLE_PRESETS: FestivePresetDef<PunchedBaubleInput>[] = [
  {
    id: 'copper-snowflake-80',
    label: 'Ø80 mm Copper Snowflake (1 t Arbor)',
    summary: '6-point pierced snowflake in 0.7 mm copper—every hole punches effortlessly on a 1 t bench arbor press.',
    patch: {
      patternType: 'snowflake-6',
      discDiameterMm: 80,
      materialId: 'copper-c101',
      thicknessMm: 0.7,
      centerHoleDiaMm: 8.0,
      innerHoleDiaMm: 5.0,
      outerHoleDiaMm: 3.5,
      innerRingCount: 6,
      outerRingCount: 12,
      hangingHoleDiaMm: 4.0,
      pressCapacityTonnes: 1.0,
    },
  },
  {
    id: 'brass-starburst-90',
    label: 'Ø90 mm Brass 8-Point Starburst',
    summary: 'Graduated 8-ray Bethlehem starburst in 0.6 mm brass with crisp radial hole stepping.',
    patch: {
      patternType: 'starburst-8',
      discDiameterMm: 90,
      materialId: 'brass-cz108',
      thicknessMm: 0.6,
      centerHoleDiaMm: 10.0,
      innerHoleDiaMm: 5.5,
      outerHoleDiaMm: 3.5,
      innerRingCount: 8,
      outerRingCount: 8,
      hangingHoleDiaMm: 4.0,
      pressCapacityTonnes: 1.0,
    },
  },
  {
    id: 'alu-dimpled-ring-100',
    label: 'Ø100 mm Motorsport Dimple-Die Bauble',
    summary: 'Classic motorsport look: 1.0 mm 3003 aluminium disc with 6 flared dimple-die holes around a center boss.',
    patch: {
      patternType: 'dimpled-ring',
      discDiameterMm: 100,
      materialId: 'alu-3003-h14',
      thicknessMm: 1.0,
      centerHoleDiaMm: 16.0,
      innerHoleDiaMm: 12.0,
      outerHoleDiaMm: 4.0,
      innerRingCount: 6,
      outerRingCount: 6,
      hangingHoleDiaMm: 4.5,
      pressCapacityTonnes: 2.0,
    },
  },
  {
    id: 'tin-rosette-75',
    label: 'Ø75 mm Tinplate / CR4 Pierced Rosette',
    summary: 'Traditional pierced-tin ornament in 0.6 mm CR4 steel with alternating 8-hole and 16-hole concentric rings.',
    patch: {
      patternType: 'rosette-rings',
      discDiameterMm: 75,
      materialId: 'body-steel-cr4',
      thicknessMm: 0.6,
      centerHoleDiaMm: 7.0,
      innerHoleDiaMm: 4.5,
      outerHoleDiaMm: 3.0,
      innerRingCount: 8,
      outerRingCount: 16,
      hangingHoleDiaMm: 3.5,
      pressCapacityTonnes: 1.0,
    },
  },
];

export function createDefaultPunchedBaubleInput(): PunchedBaubleInput {
  const p = PUNCHED_BAUBLE_PRESETS[0].patch;
  return {
    patternType: p.patternType ?? 'snowflake-6',
    discDiameterMm: p.discDiameterMm ?? 80,
    materialId: p.materialId ?? 'copper-c101',
    thicknessMm: p.thicknessMm ?? 0.7,
    centerHoleDiaMm: p.centerHoleDiaMm ?? 8.0,
    innerHoleDiaMm: p.innerHoleDiaMm ?? 5.0,
    outerHoleDiaMm: p.outerHoleDiaMm ?? 3.5,
    innerRingCount: p.innerRingCount ?? 6,
    outerRingCount: p.outerRingCount ?? 12,
    hangingHoleDiaMm: p.hangingHoleDiaMm ?? 4.0,
    pressCapacityTonnes: p.pressCapacityTonnes ?? 1.0,
  };
}

export function calculatePunchedBauble(
  input: PunchedBaubleInput,
  unit: UnitSystem = 'mm'
): PunchedBaubleResult {
  const material = FESTIVE_MATERIALS[input.materialId];
  const D = Math.max(40, Math.min(200, input.discDiameterMm));
  const R = D / 2;
  const t = Math.max(0.3, Math.min(2.5, input.thicknessMm));
  const pressCapT = Math.max(0.5, input.pressCapacityTonnes);

  const dCenter = Math.max(2, Math.min(R * 0.6, input.centerHoleDiaMm));
  const dInner = Math.max(2, Math.min(R * 0.45, input.innerHoleDiaMm));
  const dOuter = Math.max(1.5, Math.min(R * 0.3, input.outerHoleDiaMm));
  const dHang = Math.max(2.5, Math.min(10, input.hangingHoleDiaMm));

  const holes: BaubleHole[] = [];
  const pushHole = (
    id: string,
    group: string,
    rPolar: number,
    angleDeg: number,
    dia: number,
    dimpled = false
  ) => {
    const rad = (angleDeg * Math.PI) / 180;
    const normAng = ((angleDeg % 360) + 360) % 360;
    holes.push({
      id,
      group,
      xMm: Number((rPolar * Math.cos(rad)).toFixed(2)),
      yMm: Number((rPolar * Math.sin(rad)).toFixed(2)),
      radiusMm: Number(rPolar.toFixed(2)),
      angleDeg: Number(normAng.toFixed(1)),
      diameterMm: Number(dia.toFixed(2)),
      dimpled,
    });
  };

  // Top hanging hole (at 90° = top, edge margin = max(3.0 mm, 0.75 * dHang))
  const hangR = R - Math.max(3.0, 0.75 * dHang) - dHang / 2;
  pushHole('H-TOP', 'Hanging Eyelet', hangR, 90, dHang, false);

  // Center hole
  pushHole('C-0', 'Center Boss', 0, 0, dCenter, input.patternType === 'dimpled-ring');

  if (input.patternType === 'snowflake-6') {
    const r1 = R * 0.36;
    const r2 = R * 0.66;
    const rFlank = R * 0.60;
    const flankOffsetDeg = 16;
    for (let k = 0; k < 6; k++) {
      // Orient 6 branches at 30°, 90°(skip outer colliding with hanger -> orient at 0°, 60°, 120°, 180°, 240°, 300° so 90° hanger sits cleanly in the wide gap between 60° and 120°!)
      const baseAng = k * 60;
      pushHole(`S1-${k + 1}`, 'Inner Ring (6×)', r1, baseAng, dInner, false);
      pushHole(`S2-${k + 1}`, 'Outer Branch (6×)', r2, baseAng, dInner * 0.85, false);
      pushHole(`SF-${k + 1}A`, 'Crystal Flanks (12×)', rFlank, baseAng - flankOffsetDeg, dOuter, false);
      pushHole(`SF-${k + 1}B`, 'Crystal Flanks (12×)', rFlank, baseAng + flankOffsetDeg, dOuter, false);
    }
  } else if (input.patternType === 'starburst-8') {
    const rInner = R * 0.38;
    const rOuterMajor = R * 0.68;
    const rMidMinor = R * 0.54;
    for (let k = 0; k < 8; k++) {
      // Orient rays at 22.5° + k*45° so 90° top hanging hole sits cleanly between 67.5° and 112.5°
      const ang = 22.5 + k * 45;
      pushHole(`B1-${k + 1}`, 'Inner Starburst (8×)', rInner, ang, dInner, false);
      if (k % 2 === 0) {
        pushHole(`B2-${k + 1}`, 'Long Rays (4×)', rOuterMajor, ang, dOuter, false);
      } else {
        pushHole(`B3-${k + 1}`, 'Short Rays (4×)', rMidMinor, ang, dOuter, false);
      }
    }
  } else if (input.patternType === 'rosette-rings') {
    const n1 = Math.max(4, Math.min(12, Math.round(input.innerRingCount)));
    const n2 = Math.max(6, Math.min(24, Math.round(input.outerRingCount)));
    const r1 = R * 0.40;
    const r2 = R * 0.70;
    // Offset outer ring so no outer hole lands right on 90° hanger
    const step1 = 360 / n1;
    const step2 = 360 / n2;
    const start2 = 90 + step2 / 2;
    for (let k = 0; k < n1; k++) {
      pushHole(`R1-${k + 1}`, `Inner Ring (${n1}×)`, r1, k * step1, dInner, false);
    }
    for (let k = 0; k < n2; k++) {
      const ang = start2 + k * step2;
      pushHole(`R2-${k + 1}`, `Outer Ring (${n2}×)`, r2, ang, dOuter, false);
    }
  } else {
    // dimpled-ring: Motorsport flared dimple-die ring around center dimple
    const n1 = Math.max(4, Math.min(8, Math.round(input.innerRingCount)));
    const r1 = R * 0.54;
    const step1 = 360 / n1;
    // Shift by half-step from 90° so top hanger sits cleanly between two dimples
    const start1 = 90 + step1 / 2;
    for (let k = 0; k < n1; k++) {
      pushHole(`D1-${k + 1}`, `Dimpled Ring (${n1}×)`, r1, start1 + k * step1, dInner, true);
    }
  }

  // Exact pairwise ligament / web audit & rim edge margin audit
  let minInterHoleWebMm = Infinity;
  let minRimWebMm = Infinity;
  let totalHoleAreaMm2 = 0;

  for (let i = 0; i < holes.length; i++) {
    const hi = holes[i];
    totalHoleAreaMm2 += Math.PI * Math.pow(hi.diameterMm / 2, 2);
    const rimWeb = R - (hi.radiusMm + hi.diameterMm / 2);
    if (rimWeb < minRimWebMm) minRimWebMm = rimWeb;

    for (let j = i + 1; j < holes.length; j++) {
      const hj = holes[j];
      const dist = Math.hypot(hi.xMm - hj.xMm, hi.yMm - hj.yMm);
      const web = dist - (hi.diameterMm + hj.diameterMm) / 2;
      if (web < minInterHoleWebMm) minInterHoleWebMm = web;
    }
  }

  const discAreaMm2 = Math.PI * R * R;
  const openAreaPct = (totalHoleAreaMm2 / discAreaMm2) * 100;
  const netAreaMm2 = Math.max(0, discAreaMm2 - totalHoleAreaMm2);
  const finishedMassGrams = netAreaMm2 * t * 1e-6 * material.densityKgM3;

  // Minimum safe web: dimpled holes need wider flare margin (4.0 mm), plain pierced holes need max(1.5t, 1.8 mm)
  const minSafeWebMm =
    input.patternType === 'dimpled-ring'
      ? Math.max(4.0, 3.5 * t)
      : Math.max(1.8, 1.5 * t);
  const webCheckOk = minInterHoleWebMm >= minSafeWebMm && minRimWebMm >= minSafeWebMm;

  // Group holes by distinct punch diameter and compute exact flat + concave shear punching force & die bore
  const byDia = new Map<number, number>();
  for (const h of holes) {
    const key = Number(h.diameterMm.toFixed(2));
    byDia.set(key, (byDia.get(key) ?? 0) + 1);
  }

  const cPerSide = (material.clearancePctPerSide / 100) * t;
  const kp = material.penetrationFractionKp;

  const punchTools: PunchToolSummary[] = Array.from(byDia.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([dia, count]) => {
      const P = Math.PI * dia;
      const flatN = P * t * material.shearStrengthMPa;
      const flatT = flatN / 9806.65;
      // Concave shear h = 1.0 * t -> factor kp / (kp + 1)
      const shearN = flatN * (kp / (kp + 1));
      const shearT = shearN / 9806.65;
      return {
        diameterMm: dia,
        count,
        dieBoreMm: Number((dia + 2 * cPerSide).toFixed(3)),
        clearancePerSideMm: Number(cPerSide.toFixed(3)),
        flatForceN: Number(flatN.toFixed(0)),
        flatForceTonnes: Number(flatT.toFixed(2)),
        concaveShearForceN: Number(shearN.toFixed(0)),
        concaveShearForceTonnes: Number(shearT.toFixed(2)),
        fitsPressFlat: flatT <= pressCapT,
        fitsPressShear: shearT <= pressCapT,
      };
    });

  // Outer disc blanking force (flat) so user knows whether to snip/saw the disc vs blank it
  const outerDiscBlankForceTonnes =
    (Math.PI * D * t * material.shearStrengthMPa) / 9806.65;

  const warnings: string[] = [];
  if (minInterHoleWebMm < 0) {
    warnings.push(
      `OVERLAPPING HOLES (${minInterHoleWebMm.toFixed(1)} mm): Adjacent punched holes intersect! Reduce hole diameters or increase disc diameter.`
    );
  } else if (minInterHoleWebMm < minSafeWebMm) {
    warnings.push(
      `THIN INTER-HOLE WEB (${minInterHoleWebMm.toFixed(1)} mm < ${minSafeWebMm.toFixed(1)} mm recommended): Narrow metal bridges can distort or tear during punching${
        input.patternType === 'dimpled-ring' ? ' or dimple flaring' : ''
      }.`
    );
  }
  if (minRimWebMm < minSafeWebMm) {
    warnings.push(
      `CLOSE TO OUTER RIM (${minRimWebMm.toFixed(1)} mm < ${minSafeWebMm.toFixed(1)} mm): Outer holes or hanging eyelet sit close to the disc edge and may bulge the rim.`
    );
  }
  const overPressTools = punchTools.filter((pt) => !pt.fitsPressShear);
  if (overPressTools.length > 0) {
    warnings.push(
      `EXCEEDS ${pressCapT.toFixed(1)} t PRESS: Ø${overPressTools[0].diameterMm.toFixed(1)} mm punch requires ${overPressTools[0].concaveShearForceTonnes.toFixed(2)} t even with concave shear. Drill + step-ream or move to a heavier press.`
    );
  }

  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 2)} in` : `${mm.toFixed(dec)} mm`;
  const largest = punchTools[0];

  const equations: VerifiedEquationItem[] = [
    {
      id: 'bauble-punch-force',
      name: 'Peak Hole Punching Force (Flat vs. 1.0t Concave Shear)',
      formula: 'F_flat = π·d·t·τ_shear  ;  F_shear = F_flat · k_p / (k_p + 1)',
      substitution: largest
        ? `Ø${largest.diameterMm.toFixed(1)} mm × ${t.toFixed(2)} mm × ${material.shearStrengthMPa} MPa (k_p=${kp})`
        : 'N/A',
      resultDisplay: largest
        ? `${largest.flatForceTonnes.toFixed(2)} t flat → ${largest.concaveShearForceTonnes.toFixed(2)} t shear`
        : '—',
      standard: 'SME Die Design Handbook',
      classification: 'analytical',
    },
    {
      id: 'bauble-die-clearance',
      name: 'Exact Piercing Die Bore Sizing',
      formula: 'D_die = d_punch + 2·(%c/100)·t',
      substitution: `c = ${material.clearancePctPerSide}% × ${t.toFixed(2)} = ${cPerSide.toFixed(3)} mm/side`,
      resultDisplay: largest
        ? `Ø${largest.diameterMm.toFixed(2)} punch → Ø${largest.dieBoreMm.toFixed(3)} die`
        : '—',
      standard: 'Dayton Progress Clearance Spec',
      classification: 'standard',
    },
    {
      id: 'bauble-web-check',
      name: 'Minimum Ligament & Rim Web Clearance Audit',
      formula: 'w_ij = ‖p_i − p_j‖ − (d_i + d_j)/2  ;  w_rim = R − (r_i + d_i/2)',
      substitution: `${holes.length} holes across Ø${D.toFixed(0)} mm blank`,
      resultDisplay: `Min web ${fmtL(minInterHoleWebMm, 2)} · Min rim ${fmtL(minRimWebMm, 2)}`,
      standard: 'Exact Euclidean Pairwise Audit',
      classification: 'analytical',
    },
  ];

  return {
    material,
    discRadiusMm: Number(R.toFixed(2)),
    holes,
    totalHoleCount: holes.length,
    openAreaPct: Number(openAreaPct.toFixed(1)),
    minInterHoleWebMm: Number(minInterHoleWebMm.toFixed(2)),
    minRimWebMm: Number(minRimWebMm.toFixed(2)),
    minSafeWebMm: Number(minSafeWebMm.toFixed(2)),
    webCheckOk,
    punchTools,
    outerDiscBlankForceTonnes: Number(outerDiscBlankForceTonnes.toFixed(2)),
    finishedMassGrams: Number(finishedMassGrams.toFixed(1)),
    warnings,
    equations,
  };
}

// ============================================================================
// REAL CAM DXF EXPORTER (AC1015 / R12 COMPATIBLE MULTI-LAYER DXF)
// ============================================================================

function dxfHeader(): string {
  const layers = [
    { name: 'CUT_OUTER', color: 7 }, // white/black
    { name: 'CUT_INNER', color: 1 }, // red
    { name: 'BEND_UP', color: 5 }, // blue
    { name: 'BEND_DOWN', color: 2 }, // yellow/amber
    { name: 'CENTER_MARKS', color: 3 }, // green
    { name: 'TEXT_NOTES', color: 8 }, // grey
  ];
  const layerEntries = layers
    .map((l) => `0\nLAYER\n2\n${l.name}\n70\n0\n62\n${l.color}\n6\nCONTINUOUS\n`)
    .join('');
  return (
    `0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n` +
    `0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLAYER\n70\n${layers.length}\n` +
    layerEntries +
    `0\nENDTAB\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n`
  );
}

function dxfClosedPoly(pts: Pt2D[], layer: string, ox = 0, oy = 0): string {
  if (pts.length < 2) return '';
  let out = `0\nPOLYLINE\n8\n${layer}\n66\n1\n70\n1\n`;
  for (const p of pts) {
    out += `0\nVERTEX\n8\n${layer}\n10\n${(p.x + ox).toFixed(3)}\n20\n${(p.y + oy).toFixed(3)}\n30\n0.0\n`;
  }
  out += `0\nSEQEND\n`;
  return out;
}

function dxfLine(x1: number, y1: number, x2: number, y2: number, layer: string): string {
  return `0\nLINE\n8\n${layer}\n10\n${x1.toFixed(3)}\n20\n${y1.toFixed(3)}\n30\n0.0\n11\n${x2.toFixed(3)}\n21\n${y2.toFixed(3)}\n31\n0.0\n`;
}

function dxfCircle(cx: number, cy: number, r: number, layer: string): string {
  return `0\nCIRCLE\n8\n${layer}\n10\n${cx.toFixed(3)}\n20\n${cy.toFixed(3)}\n30\n0.0\n40\n${r.toFixed(3)}\n`;
}

function dxfText(x: number, y: number, h: number, txt: string, layer: string): string {
  return `0\nTEXT\n8\n${layer}\n10\n${x.toFixed(3)}\n20\n${y.toFixed(3)}\n30\n0.0\n40\n${h.toFixed(2)}\n1\n${txt}\n`;
}

export function buildFoldedStarDxf(input: FoldedStarInput, res: FoldedStarResult): string {
  let e = '';
  let offsetX = 0;

  res.flatPieces.forEach((piece, idx) => {
    const ox = idx === 0 ? 0 : offsetX;
    e += dxfClosedPoly(piece.outlinePts, 'CUT_OUTER', ox, 0);
    if (input.apexReliefHoleMm > 0 && res.blankLayout === 'single-piece') {
      e += dxfCircle(ox, 0, input.apexReliefHoleMm / 2, 'CUT_INNER');
    }
    for (const ln of piece.ridgeLines) {
      e += dxfLine(ln.from.x + ox, ln.from.y, ln.to.x + ox, ln.to.y, 'BEND_UP');
    }
    for (const ln of piece.valleyLines) {
      e += dxfLine(ln.from.x + ox, ln.from.y, ln.to.x + ox, ln.to.y, 'BEND_DOWN');
    }
    if (piece.tabFoldLine) {
      e += dxfLine(
        piece.tabFoldLine.from.x + ox,
        piece.tabFoldLine.from.y,
        piece.tabFoldLine.to.x + ox,
        piece.tabFoldLine.to.y,
        'BEND_DOWN'
      );
    }
    e += dxfText(
      ox - piece.widthMm * 0.35,
      -res.ridgeLengthMm - 10,
      4.5,
      piece.label.toUpperCase(),
      'TEXT_NOTES'
    );
    offsetX += piece.widthMm + 24;
  });

  e += dxfText(
    -res.outerRadiusMm,
    -res.ridgeLengthMm - 20,
    5,
    `FORMMETAL ${input.points}-PT 3D STAR OD${input.outerDiameterMm}MM H=${input.apexDepthMm}MM RIDGE UP ${res.ridgeBendDeflectionDeg}DEG VALLEY DN ${res.valleyBendDeflectionDeg}DEG`,
    'TEXT_NOTES'
  );
  return `${dxfHeader()}${e}0\nENDSEC\n0\nEOF\n`;
}

export function buildSlottedTreeDxf(input: SlottedTreeInput, res: SlottedTreeResult): string {
  const gap = Math.max(20, input.baseWidthMm * 0.25);
  const offsetB = input.baseWidthMm + gap;

  let e = dxfClosedPoly(res.plateA.outlinePts, 'CUT_OUTER', 0, 0);
  e += dxfCircle(res.plateA.reliefCircle.x, res.plateA.reliefCircle.y, res.plateA.reliefCircle.r, 'CENTER_MARKS');

  e += dxfClosedPoly(res.plateB.outlinePts, 'CUT_OUTER', offsetB, 0);
  e += dxfCircle(
    res.plateB.reliefCircle.x + offsetB,
    res.plateB.reliefCircle.y,
    res.plateB.reliefCircle.r,
    'CENTER_MARKS'
  );
  if (res.plateB.eyeletCircle) {
    e += dxfCircle(
      res.plateB.eyeletCircle.x + offsetB,
      res.plateB.eyeletCircle.y,
      res.plateB.eyeletCircle.r,
      'CUT_INNER'
    );
  }

  e += dxfText(
    -input.baseWidthMm / 2,
    -14,
    5,
    `PLATE A (TOP SLOT ${res.cadDrawnSlotWidthMm}MM) · PLATE B (BOTTOM SLOT) · SHEET ${input.thicknessMm}MM`,
    'TEXT_NOTES'
  );
  return `${dxfHeader()}${e}0\nENDSEC\n0\nEOF\n`;
}

export function buildPunchedBaubleDxf(input: PunchedBaubleInput, res: PunchedBaubleResult): string {
  let e = dxfCircle(0, 0, res.discRadiusMm, 'CUT_OUTER');
  for (const h of res.holes) {
    e += dxfCircle(h.xMm, h.yMm, h.diameterMm / 2, 'CUT_INNER');
    // Small 2mm crosshair center mark for punching/drilling
    e += dxfLine(h.xMm - 1.0, h.yMm, h.xMm + 1.0, h.yMm, 'CENTER_MARKS');
    e += dxfLine(h.xMm, h.yMm - 1.0, h.xMm, h.yMm + 1.0, 'CENTER_MARKS');
  }
  e += dxfText(
    -res.discRadiusMm,
    -res.discRadiusMm - 12,
    4,
    `FORMMETAL BAUBLE OD${input.discDiameterMm}MM ${res.material.shortName.toUpperCase()} ${input.thicknessMm}MM (${res.totalHoleCount} HOLES)`,
    'TEXT_NOTES'
  );
  return `${dxfHeader()}${e}0\nENDSEC\n0\nEOF\n`;
}

// ============================================================================
// 1:1 TRUE-SCALE PRINTABLE HTML/SVG TEMPLATE EXPORTER (WITH 50mm SCALE CHECK)
// ============================================================================

function escHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildFestive1To1TemplateHtml(
  mode: FestiveMode,
  starInput: FoldedStarInput,
  starRes: FoldedStarResult,
  treeInput: SlottedTreeInput,
  treeRes: SlottedTreeResult,
  baubleInput: PunchedBaubleInput,
  baubleRes: PunchedBaubleResult
): string {
  let title = '';
  let subtitle = '';
  let svgMmW = 180;
  let svgMmH = 180;
  let svgBody = '';

  if (mode === 'folded-star') {
    title = `${starInput.points}-Point 3D Folded Sheet-Metal Star — 1:1 Cut & Fold Template`;
    subtitle = `OD ${starInput.outerDiameterMm} mm · Depth H=${starInput.apexDepthMm} mm · ${starRes.material.name} (${starInput.thicknessMm} mm) · Ridge UP ${starRes.ridgeBendDeflectionDeg}° / Valley DOWN ${starRes.valleyBendDeflectionDeg}° · ${
      starRes.blankLayout === 'two-piece-split'
        ? `2-Piece Zero-Overlap Split (Hyperbolic +${starRes.angularExcessDeg}°)`
        : `Single-Piece Dart Gap ${starRes.dartGapAngleDeg}°`
    }`;
    const pad = 12;
    const gap = 14;

    const boundsList = starRes.flatPieces.map((piece) => {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const p of piece.outlinePts) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
      return { minX, maxX, minY, maxY, w: maxX - minX, h: maxY - minY };
    });

    svgMmW =
      boundsList.reduce((acc, b) => acc + b.w, 0) +
      gap * Math.max(0, boundsList.length - 1) +
      pad * 2;
    svgMmH = Math.max(...boundsList.map((b) => b.h)) + pad * 2 + 8;

    let cursorX = pad;
    const partsSvg: string[] = [];

    starRes.flatPieces.forEach((piece, idx) => {
      const b = boundsList[idx];
      const tx = (x: number) => (x - b.minX + cursorX).toFixed(2);
      const ty = (y: number) => (b.maxY - y + pad).toFixed(2);
      const poly = piece.outlinePts.map((p) => `${tx(p.x)},${ty(p.y)}`).join(' ');
      const ridges = piece.ridgeLines
        .map(
          (l) =>
            `<line x1="${tx(l.from.x)}" y1="${ty(l.from.y)}" x2="${tx(l.to.x)}" y2="${ty(l.to.y)}" stroke="#1d4ed8" stroke-width="0.45" />`
        )
        .join('');
      const valleys = piece.valleyLines
        .map(
          (l) =>
            `<line x1="${tx(l.from.x)}" y1="${ty(l.from.y)}" x2="${tx(l.to.x)}" y2="${ty(l.to.y)}" stroke="#b45309" stroke-width="0.45" stroke-dasharray="2.5 1.5" />`
        )
        .join('');
      const tabLn = piece.tabFoldLine
        ? `<line x1="${tx(piece.tabFoldLine.from.x)}" y1="${ty(piece.tabFoldLine.from.y)}" x2="${tx(piece.tabFoldLine.to.x)}" y2="${ty(piece.tabFoldLine.to.y)}" stroke="#0f766e" stroke-width="0.4" stroke-dasharray="1.5 1.2" />`
        : '';
      const relief =
        starInput.apexReliefHoleMm > 0 && starRes.blankLayout === 'single-piece'
          ? `<circle cx="${tx(0)}" cy="${ty(0)}" r="${(starInput.apexReliefHoleMm / 2).toFixed(2)}" fill="#ffffff" stroke="#dc2626" stroke-width="0.4" />`
          : '';
      const lbl = `<text x="${(cursorX + b.w / 2).toFixed(1)}" y="${(svgMmH - 3).toFixed(1)}" text-anchor="middle" font-size="3.8" font-family="monospace" fill="#334155">${escHtml(piece.label.toUpperCase())}</text>`;

      partsSvg.push(
        `<polygon points="${poly}" fill="none" stroke="#0f172a" stroke-width="0.55" />${ridges}${valleys}${tabLn}${relief}${lbl}`
      );
      cursorX += b.w + gap;
    });

    svgBody = partsSvg.join('\n');
  } else if (mode === 'slotted-tree') {
    title = `Interlocking Slotted ${treeInput.shapeType.replace('-', ' ').toUpperCase()} — 1:1 Pattern`;
    subtitle = `Height ${treeInput.heightMm} mm · ${treeRes.material.name} (${treeInput.thicknessMm} mm) · Finished Slot ${treeRes.finishedSlotWidthMm} mm (CAD ${treeRes.cadDrawnSlotWidthMm} mm) · Print at 100% Scale`;
    const pad = 10;
    const gap = 16;
    const halfW = (treeInput.shapeType === 'slotted-bauble' || treeInput.shapeType === 'standing-star'
      ? treeInput.heightMm
      : treeInput.baseWidthMm) / 2;
    svgMmW = halfW * 4 + gap + pad * 2;
    svgMmH = treeInput.heightMm + pad * 2;

    const mapA = (p: Pt2D) => `${(p.x + halfW + pad).toFixed(2)},${(treeInput.heightMm - p.y + pad).toFixed(2)}`;
    const mapB = (p: Pt2D) =>
      `${(p.x + halfW * 3 + gap + pad).toFixed(2)},${(treeInput.heightMm - p.y + pad).toFixed(2)}`;

    const polyA = treeRes.plateA.outlinePts.map(mapA).join(' ');
    const polyB = treeRes.plateB.outlinePts.map(mapB).join(' ');
    const eyeB = treeRes.plateB.eyeletCircle
      ? `<circle cx="${(treeRes.plateB.eyeletCircle.x + halfW * 3 + gap + pad).toFixed(2)}" cy="${(treeInput.heightMm - treeRes.plateB.eyeletCircle.y + pad).toFixed(2)}" r="${treeRes.plateB.eyeletCircle.r.toFixed(2)}" fill="none" stroke="#dc2626" stroke-width="0.45" />`
      : '';

    svgBody = `
      <polygon points="${polyA}" fill="none" stroke="#0f172a" stroke-width="0.5" />
      <polygon points="${polyB}" fill="none" stroke="#0f172a" stroke-width="0.5" />
      ${eyeB}
      <text x="${(halfW + pad).toFixed(1)}" y="${(svgMmH - 3).toFixed(1)}" text-anchor="middle" font-size="4" font-family="monospace" fill="#334155">PLATE A (TOP SLOT)</text>
      <text x="${(halfW * 3 + gap + pad).toFixed(1)}" y="${(svgMmH - 3).toFixed(1)}" text-anchor="middle" font-size="4" font-family="monospace" fill="#334155">PLATE B (BOTTOM SLOT)</text>
    `;
  } else {
    title = `Ø${baubleInput.discDiameterMm} mm Pierced Metal Bauble — 1:1 Punch & Center-Mark Template`;
    subtitle = `${baubleRes.material.name} (${baubleInput.thicknessMm} mm) · ${baubleRes.totalHoleCount} Holes · Spray-glue to metal, center-punch crosshairs, and punch on arbor press`;
    const pad = 10;
    svgMmW = baubleInput.discDiameterMm + pad * 2;
    svgMmH = baubleInput.discDiameterMm + pad * 2;
    const cx = baubleRes.discRadiusMm + pad;
    const cy = baubleRes.discRadiusMm + pad;

    const holesSvg = baubleRes.holes
      .map((h) => {
        const hx = (cx + h.xMm).toFixed(2);
        const hy = (cy - h.yMm).toFixed(2);
        const hr = (h.diameterMm / 2).toFixed(2);
        return `
          <circle cx="${hx}" cy="${hy}" r="${hr}" fill="none" stroke="#dc2626" stroke-width="0.4" />
          <line x1="${(cx + h.xMm - 1.2).toFixed(2)}" y1="${hy}" x2="${(cx + h.xMm + 1.2).toFixed(2)}" y2="${hy}" stroke="#0f172a" stroke-width="0.25" />
          <line x1="${hx}" y1="${(cy - h.yMm - 1.2).toFixed(2)}" x2="${hx}" y2="${(cy - h.yMm + 1.2).toFixed(2)}" stroke="#0f172a" stroke-width="0.25" />
        `;
      })
      .join('');

    svgBody = `
      <circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${baubleRes.discRadiusMm.toFixed(2)}" fill="none" stroke="#0f172a" stroke-width="0.55" />
      ${holesSvg}
    `;
  }

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8" />
<title>${escHtml(title)}</title>
<style>
  @page { margin: 10mm; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; margin: 12mm; }
  h1 { font-size: 14pt; margin: 0 0 3mm 0; }
  .sub { font-size: 9pt; color: #475569; margin-bottom: 5mm; }
  .cal { display: flex; align-items: center; gap: 6mm; margin-bottom: 6mm; font-size: 8.5pt; color: #334155; }
  .note { font-size: 8pt; color: #64748b; margin-top: 5mm; }
  .sheet { border: 0.3mm dashed #94a3b8; display: inline-block; }
</style></head><body>
  <h1>${escHtml(title)}</h1>
  <div class="sub">${escHtml(subtitle)}</div>
  <div class="cal">
    <svg width="50mm" height="8mm" viewBox="0 0 50 8" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="50" height="5" fill="none" stroke="#0f172a" stroke-width="0.4" />
      <rect x="0" y="0" width="10" height="5" fill="#0f172a" />
      <rect x="20" y="0" width="10" height="5" fill="#0f172a" />
      <rect x="40" y="0" width="10" height="5" fill="#0f172a" />
      <text x="25" y="7.6" text-anchor="middle" font-size="2.6" font-family="monospace" fill="#0f172a">50.0 mm SCALE CHECK</text>
    </svg>
    <span><strong>Print at 100% / Actual Size (Disable "Fit to Page")</strong> — verify bar measures exactly 50.0 mm before cutting.</span>
  </div>
  <div class="sheet">
    <svg width="${svgMmW.toFixed(1)}mm" height="${svgMmH.toFixed(1)}mm" viewBox="0 0 ${svgMmW.toFixed(2)} ${svgMmH.toFixed(2)}" xmlns="http://www.w3.org/2000/svg">
      ${svgBody}
    </svg>
  </div>
  <div class="note">Generated by FormMetal · Legend: Black = Cut Outer · Red = Cut Inner / Punch Holes · Solid Blue = Fold UP (Ridge) · Dashed Amber = Fold DOWN (Valley)</div>
</body></html>`;
}
