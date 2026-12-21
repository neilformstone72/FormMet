import { UnitSystem } from '../types/engineering';
import { VerifiedEquationItem } from './equationsCatalog';

export type StockProfileShape =
  | 'round-bar'
  | 'round-tube'
  | 'rhs-box'
  | 'hex-bar'
  | 'flat-sheet'
  | 'angle-iron';

export type StockAlloyId =
  | 'mild-steel'
  | '4130-t45'
  | 'ss-304'
  | 'ss-316'
  | 'alu-6061'
  | 'alu-5052'
  | 'alu-7075'
  | 'brass-c360'
  | 'copper-c110'
  | 'ti-6al4v';

export interface StockAlloySpec {
  id: StockAlloyId;
  name: string;
  shortName: string;
  /** Published nominal density (kg/m³) from ASM Handbook / ISO / BS EN standards */
  densityKgM3: number;
  standardRef: string;
  typicalUse: string;
}

export const STOCK_ALLOYS: Record<StockAlloyId, StockAlloySpec> = {
  'mild-steel': {
    id: 'mild-steel',
    name: 'Mild Steel (S235 / S355 / 1018 / EN3B)',
    shortName: 'Mild Steel',
    densityKgM3: 7850,
    standardRef: 'EN 10025 / ISO 1052',
    typicalUse: 'Chassis frames, brackets, general fabrication',
  },
  '4130-t45': {
    id: '4130-t45',
    name: 'Chromoly 4130 / T45 Seamless Steel',
    shortName: '4130 / T45',
    densityKgM3: 7850,
    standardRef: 'AMS 6360 / BS 4T45',
    typicalUse: 'Roll cages, wishbones, motorsport spaceframes',
  },
  'ss-304': {
    id: 'ss-304',
    name: '304 / 304L Austenitic Stainless Steel',
    shortName: '304 Stainless',
    densityKgM3: 8000,
    standardRef: 'ASTM A240 / EN 1.4301',
    typicalUse: 'Exhausts, tanks, marine & food brackets',
  },
  'ss-316': {
    id: 'ss-316',
    name: '316 / 316L Marine Stainless Steel',
    shortName: '316 Stainless',
    densityKgM3: 8000,
    standardRef: 'ASTM A240 / EN 1.4404',
    typicalUse: 'Coastal/marine hardware, chemical fittings',
  },
  'alu-6061': {
    id: 'alu-6061',
    name: '6061-T6 / 6082-T6 (HE30) Structural Aluminium',
    shortName: '6061 / 6082 Alu',
    densityKgM3: 2700,
    standardRef: 'AMS-QQ-A-250/11 / EN AW-6082',
    typicalUse: 'Brake bells, wheel spacers, machined billet mounts',
  },
  'alu-5052': {
    id: 'alu-5052',
    name: '5052-H32 / 5251 Sheet Aluminium',
    shortName: '5052 Sheet Alu',
    densityKgM3: 2680,
    standardRef: 'ASTM B209',
    typicalUse: 'Fuel cells, airboxes, formed sheet panels',
  },
  'alu-7075': {
    id: 'alu-7075',
    name: '7075-T6 Aerospace Aluminium Billet',
    shortName: '7075-T6 Alu',
    densityKgM3: 2810,
    standardRef: 'AMS 4045',
    typicalUse: 'Uprights, bellcranks, high-stress billet parts',
  },
  'brass-c360': {
    id: 'brass-c360',
    name: 'C36000 / CZ121 Free-Machining Brass',
    shortName: 'C360 Brass',
    densityKgM3: 8500,
    standardRef: 'ASTM B16 / BS EN 12164',
    typicalUse: 'Bushes, radiator fittings, turned inserts',
  },
  'copper-c110': {
    id: 'copper-c110',
    name: 'C11000 / C101 Electrolytic Copper',
    shortName: 'C110 Copper',
    densityKgM3: 8940,
    standardRef: 'ASTM B187',
    typicalUse: 'Busbars, crush washers, heat-sink shims',
  },
  'ti-6al4v': {
    id: 'ti-6al4v',
    name: 'Ti-6Al-4V (Grade 5) Titanium',
    shortName: 'Ti-6Al-4V',
    densityKgM3: 4430,
    standardRef: 'AMS 4928',
    typicalUse: 'Motorsport fasteners, uprights, heat shields',
  },
};

export interface StockWeightInput {
  profile: StockProfileShape;
  alloyId: StockAlloyId;
  // Linear profile dimensions (mm)
  odMm: number; // round-bar, round-tube
  wallMm: number; // round-tube, rhs-box, angle-iron
  widthMm: number; // rhs-box, flat-sheet, angle-iron (leg A)
  heightMm: number; // rhs-box, angle-iron (leg B)
  thicknessMm: number; // flat-sheet
  hexAfMm: number; // hex-bar across-flats
  /** Outer corner radius for RHS/SHS (0 = auto EN 10219 1.5*t) */
  rhsOuterCornerRadiusMm: number;
  // Part / Blank sizing
  partLengthMm: number;
  quantity: number;
  // Raw stock / offcut planning
  stockLengthMm: number; // For linear bar/tube/RHS/angle (e.g. 3000 mm or 6000 mm)
  kerfMm: number; // Saw blade kerf per cut (e.g. 2.0 mm bandsaw)
  sheetStockWidthMm: number; // For flat-sheet mode (e.g. 1250 mm / 1220 mm)
  sheetStockLengthMm: number; // For flat-sheet mode (e.g. 2500 mm / 2440 mm)
}

export interface StockWeightResult {
  alloy: StockAlloySpec;
  crossSectionAreaMm2: number;
  weightPerMeterKg: number;
  weightPerFootLb: number;
  /** For sheet/plate: areal mass kg/m² (lb/ft²); for linear stock: null */
  weightPerSqmKg: number | null;
  singlePartMassKg: number;
  singlePartMassLb: number;
  batchNetMassKg: number;
  batchNetMassLb: number;
  // Offcut / Material purchase calculation
  isSheetMode: boolean;
  partsPerStockUnit: number;
  stockUnitsRequired: number;
  /** For linear stock: leftover length on the final stock bar (mm); for sheet: unused area % */
  remainingOffcutLengthMm: number;
  totalPurchasedMassKg: number;
  totalPurchasedMassLb: number;
  materialUtilizationPct: number;
  scrapMassKg: number;
  /** For sheet mode: best grid layout (cols × rows, rotated or normal) */
  sheetGridCols: number;
  sheetGridRows: number;
  sheetGridRotated: boolean;
  warnings: string[];
  equations: VerifiedEquationItem[];
}

export interface StockQuickPreset {
  id: string;
  label: string;
  patch: Partial<StockWeightInput>;
}

export const STOCK_QUICK_PRESETS: StockQuickPreset[] = [
  {
    id: 'rhs-50x25x2.5',
    label: '50×25×2.5 RHS (Mild)',
    patch: {
      profile: 'rhs-box',
      alloyId: 'mild-steel',
      widthMm: 50,
      heightMm: 25,
      wallMm: 2.5,
      rhsOuterCornerRadiusMm: 0,
      partLengthMm: 650,
      quantity: 4,
      stockLengthMm: 3000,
    },
  },
  {
    id: 'cage-45x2.5-t45',
    label: 'Ø45×2.5 Roll Cage (T45)',
    patch: {
      profile: 'round-tube',
      alloyId: '4130-t45',
      odMm: 45,
      wallMm: 2.5,
      partLengthMm: 1450,
      quantity: 3,
      stockLengthMm: 3000,
    },
  },
  {
    id: 'exhaust-76x1.5-304',
    label: 'Ø76.1×1.5 Exhaust (304)',
    patch: {
      profile: 'round-tube',
      alloyId: 'ss-304',
      odMm: 76.1,
      wallMm: 1.5,
      partLengthMm: 850,
      quantity: 2,
      stockLengthMm: 2000,
    },
  },
  {
    id: 'billet-220-6061',
    label: 'Ø220 Billet Disc (6061)',
    patch: {
      profile: 'round-bar',
      alloyId: 'alu-6061',
      odMm: 220,
      partLengthMm: 55,
      quantity: 2,
      stockLengthMm: 1000,
    },
  },
  {
    id: 'sheet-2mm-5052',
    label: '2.0 mm Sheet Blank (5052)',
    patch: {
      profile: 'flat-sheet',
      alloyId: 'alu-5052',
      widthMm: 420,
      partLengthMm: 310,
      thicknessMm: 2.0,
      quantity: 6,
      sheetStockWidthMm: 1250,
      sheetStockLengthMm: 2500,
    },
  },
  {
    id: 'brass-hex-24',
    label: '24 AF Hex Bar (C360)',
    patch: {
      profile: 'hex-bar',
      alloyId: 'brass-c360',
      hexAfMm: 24,
      partLengthMm: 45,
      quantity: 12,
      stockLengthMm: 1000,
    },
  },
];

export function createDefaultStockWeightInput(): StockWeightInput {
  return {
    profile: 'rhs-box',
    alloyId: 'mild-steel',
    odMm: 45,
    wallMm: 2.5,
    widthMm: 50,
    heightMm: 25,
    thicknessMm: 3.0,
    hexAfMm: 24,
    rhsOuterCornerRadiusMm: 0,
    partLengthMm: 650,
    quantity: 4,
    stockLengthMm: 3000,
    kerfMm: 2.0,
    sheetStockWidthMm: 1250,
    sheetStockLengthMm: 2500,
  };
}

const LB_PER_KG = 2.2046226218;
const FT_PER_M = 3.280839895;

export function calculateStockWeight(
  input: StockWeightInput,
  unit: UnitSystem = 'mm'
): StockWeightResult {
  const alloy = STOCK_ALLOYS[input.alloyId] ?? STOCK_ALLOYS['mild-steel'];
  const rho = alloy.densityKgM3; // kg/m³
  const L = Math.max(1, input.partLengthMm || 100);
  const qty = Math.max(1, Math.round(input.quantity || 1));
  const kerf = Math.max(0, Math.min(15, input.kerfMm || 0));
  const warnings: string[] = [];

  let areaMm2 = 0;
  let areaFormula = '';
  let areaSub = '';

  if (input.profile === 'round-bar') {
    const D = Math.max(1, input.odMm || 25);
    areaMm2 = (Math.PI / 4) * D * D;
    areaFormula = 'A = (π / 4) · D²';
    areaSub = `(π / 4) × ${D.toFixed(1)}²`;
  } else if (input.profile === 'round-tube') {
    const D = Math.max(2, input.odMm || 45);
    const t = Math.max(0.2, Math.min(D / 2 - 0.05, input.wallMm || 2.5));
    const dIn = D - 2 * t;
    areaMm2 = (Math.PI / 4) * (D * D - dIn * dIn);
    areaFormula = 'A = (π / 4) · (OD² - ID²)';
    areaSub = `(π / 4) × (${D.toFixed(1)}² - ${dIn.toFixed(1)}²)`;
    if (input.wallMm >= D / 2) {
      warnings.push('Wall thickness equals or exceeds half the OD — tube collapses into solid bar.');
    }
  } else if (input.profile === 'rhs-box') {
    const W = Math.max(5, input.widthMm || 50);
    const H = Math.max(5, input.heightMm || 25);
    const maxWall = Math.min(W, H) / 2 - 0.05;
    const t = Math.max(0.4, Math.min(maxWall, input.wallMm || 2.5));
    // EN 10219 cold-formed RHS outer corner radius default = 1.5*t (for t <= 6 mm, 2*t above)
    const rOutDefault = t <= 6 ? 1.5 * t : 2.0 * t;
    const rOut = Math.min(
      Math.min(W, H) / 2,
      input.rhsOuterCornerRadiusMm > 0 ? input.rhsOuterCornerRadiusMm : rOutDefault
    );
    const rIn = Math.max(0, rOut - t);
    // Exact area with rounded corners: A = 2*t*(W + H - 2*t) - (4 - π)*(r_o² - r_i²)
    areaMm2 = 2 * t * (W + H - 2 * t) - (4 - Math.PI) * (rOut * rOut - rIn * rIn);
    areaFormula = 'A = 2t(W + H - 2t) - (4 - π)(R_o² - R_i²)';
    areaSub = `2×${t.toFixed(1)}(${W.toFixed(1)}+${H.toFixed(1)}-2×${t.toFixed(1)}) - (4-π)(${rOut.toFixed(2)}²-${rIn.toFixed(2)}²)`;
  } else if (input.profile === 'hex-bar') {
    const af = Math.max(2, input.hexAfMm || 24);
    areaMm2 = (Math.sqrt(3) / 2) * af * af;
    areaFormula = 'A = (√3 / 2) · AF²';
    areaSub = `(√3 / 2) × ${af.toFixed(1)}²`;
  } else if (input.profile === 'angle-iron') {
    const legA = Math.max(5, input.widthMm || 40);
    const legB = Math.max(5, input.heightMm || 40);
    const t = Math.max(0.5, Math.min(Math.min(legA, legB) - 0.1, input.wallMm || 4));
    areaMm2 = t * (legA + legB - t);
    areaFormula = 'A = t · (Leg_A + Leg_B - t)';
    areaSub = `${t.toFixed(1)} × (${legA.toFixed(1)} + ${legB.toFixed(1)} - ${t.toFixed(1)})`;
  } else {
    // flat-sheet / flat bar / plate
    const W = Math.max(1, input.widthMm || 200);
    const t = Math.max(0.1, input.thicknessMm || 3.0);
    areaMm2 = W * t;
    areaFormula = 'A = W · t';
    areaSub = `${W.toFixed(1)} × ${t.toFixed(2)}`;
  }

  // Exact linear mass: 1 mm² = 1e-6 m² -> kg/m = areaMm2 * 1e-6 * rho
  const weightPerMeterKg = areaMm2 * 1e-6 * rho;
  const weightPerFootLb = (weightPerMeterKg * LB_PER_KG) / FT_PER_M;

  const singlePartMassKg = weightPerMeterKg * (L / 1000);
  const singlePartMassLb = singlePartMassKg * LB_PER_KG;
  const batchNetMassKg = singlePartMassKg * qty;
  const batchNetMassLb = batchNetMassKg * LB_PER_KG;

  const isSheetMode = input.profile === 'flat-sheet';
  const weightPerSqmKg = isSheetMode ? (Math.max(0.1, input.thicknessMm || 3.0) / 1000) * rho : null;

  let partsPerStockUnit = 0;
  let stockUnitsRequired = 1;
  let remainingOffcutLengthMm = 0;
  let totalPurchasedMassKg = batchNetMassKg;
  let sheetGridCols = 0;
  let sheetGridRows = 0;
  let sheetGridRotated = false;

  if (isSheetMode) {
    const sw = Math.max(50, input.sheetStockWidthMm || 1250);
    const sl = Math.max(50, input.sheetStockLengthMm || 2500);
    const pw = Math.max(1, input.widthMm || 200);
    const pl = L;

    // Exact guillotine grid count in both orientations (accounting for kerf between blanks)
    const colsNormal = Math.floor((sw + kerf) / (pw + kerf));
    const rowsNormal = Math.floor((sl + kerf) / (pl + kerf));
    const countNormal = Math.max(0, colsNormal * rowsNormal);

    const colsRot = Math.floor((sw + kerf) / (pl + kerf));
    const rowsRot = Math.floor((sl + kerf) / (pw + kerf));
    const countRot = Math.max(0, colsRot * rowsRot);

    if (countRot > countNormal) {
      partsPerStockUnit = countRot;
      sheetGridCols = colsRot;
      sheetGridRows = rowsRot;
      sheetGridRotated = true;
    } else {
      partsPerStockUnit = countNormal;
      sheetGridCols = colsNormal;
      sheetGridRows = rowsNormal;
      sheetGridRotated = false;
    }

    const fullSheetMassKg = (sw / 1000) * (sl / 1000) * ((input.thicknessMm || 3) / 1000) * rho;
    if (partsPerStockUnit <= 0) {
      warnings.push(
        `Blank (${pw.toFixed(1)} × ${pl.toFixed(1)} mm) exceeds raw sheet size (${sw.toFixed(0)} × ${sl.toFixed(0)} mm).`
      );
      stockUnitsRequired = 0;
      totalPurchasedMassKg = 0;
    } else {
      stockUnitsRequired = Math.ceil(qty / partsPerStockUnit);
      totalPurchasedMassKg = stockUnitsRequired * fullSheetMassKg;
    }
  } else {
    const stockLen = Math.max(100, input.stockLengthMm || 3000);
    // Exact linear cuts per stick: n*L + (n - 1)*kerf <= stockLen  =>  n = floor((stockLen + kerf) / (L + kerf))
    partsPerStockUnit = Math.floor((stockLen + kerf) / (L + kerf));
    if (partsPerStockUnit <= 0) {
      warnings.push(
        `Part length (${L.toFixed(1)} mm) exceeds raw stock stick length (${stockLen.toFixed(0)} mm).`
      );
      stockUnitsRequired = 0;
      totalPurchasedMassKg = 0;
      remainingOffcutLengthMm = 0;
    } else {
      stockUnitsRequired = Math.ceil(qty / partsPerStockUnit);
      const partsOnLastStick = qty - (stockUnitsRequired - 1) * partsPerStockUnit;
      const usedOnLastStick = partsOnLastStick * L + Math.max(0, partsOnLastStick - 1) * kerf;
      // If another cut is needed to drop the last part off the leftover bar, subtract 1 kerf
      const dropKerf = stockLen - usedOnLastStick > kerf ? kerf : 0;
      remainingOffcutLengthMm = Math.max(0, stockLen - usedOnLastStick - dropKerf);
      totalPurchasedMassKg = stockUnitsRequired * weightPerMeterKg * (stockLen / 1000);
    }
  }

  const totalPurchasedMassLb = totalPurchasedMassKg * LB_PER_KG;
  const materialUtilizationPct =
    totalPurchasedMassKg > 0 ? Math.min(100, (batchNetMassKg / totalPurchasedMassKg) * 100) : 0;
  const scrapMassKg = Math.max(0, totalPurchasedMassKg - batchNetMassKg);

  const fmtMass = (kg: number) =>
    unit === 'in'
      ? `${(kg * LB_PER_KG).toFixed(2)} lb (${kg.toFixed(2)} kg)`
      : `${kg.toFixed(3)} kg (${(kg * LB_PER_KG).toFixed(2)} lb)`;

  const equations: VerifiedEquationItem[] = [
    {
      id: 'sw-area',
      name: 'Exact Cross-Sectional Area',
      formula: areaFormula,
      substitution: areaSub,
      resultDisplay: `${areaMm2.toFixed(2)} mm² (${(areaMm2 / 645.16).toFixed(4)} in²)`,
      standard: input.profile === 'rhs-box' ? 'EN 10219 rounded-corner RHS formula' : 'Exact Euclidean section area',
      classification: 'analytical',
    },
    {
      id: 'sw-linear-mass',
      name: 'Linear Mass per Length',
      formula: 'm_L = A · 10⁻⁶ · ρ',
      substitution: `${areaMm2.toFixed(2)} × 10⁻⁶ × ${rho} kg/m³`,
      resultDisplay: `${weightPerMeterKg.toFixed(3)} kg/m (${weightPerFootLb.toFixed(3)} lb/ft)`,
      standard: alloy.standardRef,
      classification: 'analytical',
    },
    {
      id: 'sw-batch-mass',
      name: 'Single Part & Batch Net Mass',
      formula: 'm_part = m_L · (L / 1000),  m_batch = N · m_part',
      substitution: `${qty} × ${weightPerMeterKg.toFixed(3)} × (${L.toFixed(1)} / 1000)`,
      resultDisplay: fmtMass(batchNetMassKg),
      standard: 'Exact volume × nominal alloy density',
      classification: 'analytical',
    },
    {
      id: 'sw-offcut',
      name: isSheetMode ? 'Sheet Grid Nesting & Utilization' : 'Linear Stick Yield & Utilization',
      formula: isSheetMode
        ? 'n_sheet = max(⌊(W_s+k)/(W+k)⌋·⌊(L_s+k)/(L+k)⌋, rotated)'
        : 'n_stick = ⌊(L_stock + k) / (L_part + k)⌋',
      substitution: isSheetMode
        ? `${sheetGridCols} × ${sheetGridRows} = ${partsPerStockUnit} blanks/sheet (${stockUnitsRequired} sheets)`
        : `⌊(${input.stockLengthMm} + ${kerf}) / (${L.toFixed(1)} + ${kerf})⌋ = ${partsPerStockUnit} pcs/bar`,
      resultDisplay: `${materialUtilizationPct.toFixed(1)}% utilization (${fmtMass(scrapMassKg)} offcut/kerf)`,
      standard: 'Kerf-compensated workshop cutting allowance',
      classification: 'analytical',
    },
  ];

  return {
    alloy,
    crossSectionAreaMm2: Number(areaMm2.toFixed(2)),
    weightPerMeterKg: Number(weightPerMeterKg.toFixed(4)),
    weightPerFootLb: Number(weightPerFootLb.toFixed(4)),
    weightPerSqmKg: weightPerSqmKg !== null ? Number(weightPerSqmKg.toFixed(3)) : null,
    singlePartMassKg: Number(singlePartMassKg.toFixed(4)),
    singlePartMassLb: Number(singlePartMassLb.toFixed(4)),
    batchNetMassKg: Number(batchNetMassKg.toFixed(3)),
    batchNetMassLb: Number(batchNetMassLb.toFixed(3)),
    isSheetMode,
    partsPerStockUnit,
    stockUnitsRequired,
    remainingOffcutLengthMm: Number(remainingOffcutLengthMm.toFixed(1)),
    totalPurchasedMassKg: Number(totalPurchasedMassKg.toFixed(3)),
    totalPurchasedMassLb: Number(totalPurchasedMassLb.toFixed(3)),
    materialUtilizationPct: Number(materialUtilizationPct.toFixed(1)),
    scrapMassKg: Number(scrapMassKg.toFixed(3)),
    sheetGridCols,
    sheetGridRows,
    sheetGridRotated,
    warnings,
    equations,
  };
}
