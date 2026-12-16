// ============================================================================
// FORMMETAL CROSS-WORKSPACE BRIDGE
// Connects Fabrication Tools -> 1D Stock Cut-List, Job Quote BOM & 2D Sheet Nest
// ============================================================================

import {
  calculateChassisGusset,
  calculateSquareToRound,
  createDefaultWorkshopFabState,
  CutListItem,
  FlatPoint2D,
  QuoteLineItem,
  StockCutOptimizerInput,
} from './workshopFabMath';
import { safeStorageGetJson, safeStorageSetJson } from './safeStorage';

export const REF_STORAGE_KEY = 'formmet.engineeringRefs.v4';
export const SHEET_NEST_STORAGE_KEY = 'formmet.sheetNest.v1';

export interface SheetNestHole {
  x: number;
  y: number;
  diaMm: number;
}

export interface SheetNestBendLine {
  from: FlatPoint2D;
  to: FlatPoint2D;
}

export interface SheetNestPart {
  id: string;
  sourceTool: string;
  name: string;
  qty: number;
  widthMm: number;
  heightMm: number;
  thicknessMm: number;
  materialLabel: string;
  outerOutline: FlatPoint2D[];
  holes: SheetNestHole[];
  bendLines: SheetNestBendLine[];
}

export type KerfCompensationMode = 'centerline-offset' | 'controller-comp';

export interface SheetNestConfig {
  sheetWidthMm: number;
  sheetHeightMm: number;
  kerfMm: number;
  edgeMarginMm: number;
  allowRotate90: boolean;
  materialLabel: string;
  thicknessMm: number;
  parts: SheetNestPart[];
  kerfCompensationMode?: KerfCompensationMode;
  includeLeadIns?: boolean;
  leadInLengthMm?: number;
  pairGussets?: boolean;
  cuttingSpeedMmMin?: number;
  commonLineMode?: boolean;
}

export function createDefaultSheetNestConfig(): SheetNestConfig {
  return {
    sheetWidthMm: 1250,
    sheetHeightMm: 2500,
    kerfMm: 2.0,
    edgeMarginMm: 10,
    allowRotate90: true,
    materialLabel: '2.0 mm Mild Steel / 4130 Sheet',
    thicknessMm: 2.0,
    kerfCompensationMode: 'centerline-offset',
    includeLeadIns: true,
    leadInLengthMm: 4.0,
    pairGussets: true,
    cuttingSpeedMmMin: 1800,
    parts: [
      {
        id: 'nest_sample_gusset',
        sourceTool: 'Chassis Gusset',
        name: '125×125×90° Dimple Gusset',
        qty: 8,
        widthMm: 125,
        heightMm: 125,
        thicknessMm: 2.0,
        materialLabel: '2.0mm Mild Steel',
        outerOutline: [
          { x: 14, y: 0 },
          { x: 125, y: 0 },
          { x: 0, y: 125 },
          { x: 0, y: 14 },
        ],
        holes: [
          { x: 28, y: 69, diaMm: 25.4 },
          { x: 52, y: 45, diaMm: 25.4 },
        ],
        bendLines: [],
      },
      {
        id: 'nest_sample_tab',
        sourceTool: 'Brackets',
        name: 'Coilover / Shock Clevis Tab',
        qty: 4,
        widthMm: 48,
        heightMm: 62,
        thicknessMm: 3.0,
        materialLabel: '3.0mm Steel',
        outerOutline: [
          { x: 0, y: 0 },
          { x: 48, y: 0 },
          { x: 48, y: 44 },
          { x: 36, y: 62 },
          { x: 12, y: 62 },
          { x: 0, y: 44 },
        ],
        holes: [{ x: 24, y: 40, diaMm: 12.7 }],
        bendLines: [],
      },
    ],
  };
}

function readRefsRaw(): Record<string, unknown> {
  const parsed = safeStorageGetJson<Record<string, unknown>>(REF_STORAGE_KEY);
  return parsed && typeof parsed === 'object' ? parsed : {};
}

function writeRefsRaw(next: Record<string, unknown>) {
  const res = safeStorageSetJson(REF_STORAGE_KEY, next, 'engineering references');
  if (res.ok && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('formmet:refs-updated'));
  }
}

export function pushTubeCutsToStockOptimizer(
  cuts: Array<{ label: string; lengthMm: number; qty: number }>,
  options?: {
    replaceExisting?: boolean;
    tubeOdMm?: number;
    tubeWallMm?: number;
    materialName?: string;
    clrMm?: number;
  }
): { addedCount: number; totalPieces: number } {
  const raw = readRefsRaw();
  const def = createDefaultWorkshopFabState();
  const wf = (raw.workshopFab as Record<string, unknown> | undefined) ?? {};
  const existingStockCut: StockCutOptimizerInput = {
    ...def.stockCut,
    ...((wf.stockCut as Partial<StockCutOptimizerInput> | undefined) ?? {}),
  };

  const validNewCuts: CutListItem[] = cuts
    .filter((c) => c.lengthMm > 0 && c.qty > 0)
    .map((c, idx) => ({
      id: `bridge_cut_${Date.now().toString(36)}_${idx}`,
      label: c.label,
      lengthMm: Math.round(c.lengthMm),
      qty: Math.round(c.qty),
    }));

  const baseCuts = options?.replaceExisting ? [] : existingStockCut.cuts ?? [];
  const nextCuts = [...baseCuts, ...validNewCuts];

  const nextStockCut: StockCutOptimizerInput = {
    ...existingStockCut,
    tubeOdMm: options?.tubeOdMm ?? existingStockCut.tubeOdMm,
    tubeWallMm: options?.tubeWallMm ?? existingStockCut.tubeWallMm,
    materialName: options?.materialName ?? existingStockCut.materialName,
    clrMm: options?.clrMm ?? existingStockCut.clrMm,
    cuts: nextCuts,
  };

  writeRefsRaw({
    ...raw,
    workshopFab: {
      ...def,
      ...wf,
      stockCut: nextStockCut,
    },
  });

  return {
    addedCount: validNewCuts.length,
    totalPieces: validNewCuts.reduce((a, b) => a + b.qty, 0),
  };
}

export function pushQuoteItemsToEstimator(
  items: Array<Omit<QuoteLineItem, 'id'>>,
  jobTitleHint?: string
): { addedCount: number } {
  const raw = readRefsRaw();
  const def = createDefaultWorkshopFabState();
  const wf = (raw.workshopFab as Record<string, unknown> | undefined) ?? {};
  const existingQuote = {
    ...def.jobQuote,
    ...((wf.jobQuote as Partial<typeof def.jobQuote> | undefined) ?? {}),
  };

  const newItems: QuoteLineItem[] = items
    .filter((it) => it.qty > 0)
    .map((it, idx) => ({
      ...it,
      id: `bridge_q_${Date.now().toString(36)}_${idx}`,
    }));

  const nextQuote = {
    ...existingQuote,
    jobTitle:
      jobTitleHint && !existingQuote.jobTitle
        ? jobTitleHint
        : existingQuote.jobTitle,
    items: [...(existingQuote.items ?? []), ...newItems],
  };

  writeRefsRaw({
    ...raw,
    workshopFab: {
      ...def,
      ...wf,
      jobQuote: nextQuote,
    },
  });

  return { addedCount: newItems.length };
}

export function loadSheetNestConfig(): SheetNestConfig {
  const def = createDefaultSheetNestConfig();
  try {
    const raw = window.localStorage.getItem(SHEET_NEST_STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    return {
      ...def,
      ...(parsed ?? {}),
      parts: Array.isArray(parsed?.parts) ? parsed.parts : def.parts,
    };
  } catch {
    return def;
  }
}

export function saveSheetNestConfig(cfg: SheetNestConfig): void {
  const res = safeStorageSetJson(SHEET_NEST_STORAGE_KEY, cfg, 'sheet nesting queue');
  if (res.ok && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('formmet:sheet-nest-updated'));
  }
}

export function pushFlatPartToSheetNest(
  part: Omit<SheetNestPart, 'id'>
): { totalPartsCount: number } {
  const cfg = loadSheetNestConfig();
  // Normalize outline so minX=0, minY=0
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of part.outerOutline) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  const shiftX = Number.isFinite(minX) ? minX : 0;
  const shiftY = Number.isFinite(minY) ? minY : 0;
  const normOutline = part.outerOutline.map((p) => ({
    x: Number((p.x - shiftX).toFixed(2)),
    y: Number((p.y - shiftY).toFixed(2)),
  }));
  const normHoles = part.holes.map((h) => ({
    x: Number((h.x - shiftX).toFixed(2)),
    y: Number((h.y - shiftY).toFixed(2)),
    diaMm: Number(h.diaMm.toFixed(2)),
  }));
  const normBends = part.bendLines.map((b) => ({
    from: { x: Number((b.from.x - shiftX).toFixed(2)), y: Number((b.from.y - shiftY).toFixed(2)) },
    to: { x: Number((b.to.x - shiftX).toFixed(2)), y: Number((b.to.y - shiftY).toFixed(2)) },
  }));

  const widthMm = Number(
    Math.max(5, Number.isFinite(maxX - minX) ? maxX - minX : part.widthMm).toFixed(1)
  );
  const heightMm = Number(
    Math.max(5, Number.isFinite(maxY - minY) ? maxY - minY : part.heightMm).toFixed(1)
  );

  const nextPart: SheetNestPart = {
    ...part,
    id: `nest_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    widthMm,
    heightMm,
    outerOutline: normOutline,
    holes: normHoles,
    bendLines: normBends,
  };

  const nextCfg: SheetNestConfig = {
    ...cfg,
    parts: [...cfg.parts, nextPart],
  };
  saveSheetNestConfig(nextCfg);
  return { totalPartsCount: nextCfg.parts.length };
}

export function autoCollectSavedWorkshopFabPartsToSheetNest(): {
  addedCount: number;
  totalPartsCount: number;
  config: SheetNestConfig;
} {
  const raw = readRefsRaw();
  const def = createDefaultWorkshopFabState();
  const wf = (raw.workshopFab as Record<string, unknown> | undefined) ?? {};
  const gussetIn = {
    ...def.gusset,
    ...((wf.gusset as Partial<typeof def.gusset> | undefined) ?? {}),
  };
  const s2rIn = {
    ...def.squareToRound,
    ...((wf.squareToRound as Partial<typeof def.squareToRound> | undefined) ?? {}),
  };

  const gussetRes = calculateChassisGusset(gussetIn);
  const s2rRes = calculateSquareToRound(s2rIn);

  const candidates: Array<Omit<SheetNestPart, 'id'>> = [
    {
      sourceTool: 'Chassis Gusset',
      name: `${gussetIn.legAMm}×${gussetIn.legBMm}×${gussetIn.includedAngleDeg}° Gusset (${gussetRes.holes.length} holes)`,
      qty: 4,
      widthMm: gussetRes.blankWidthMm,
      heightMm: gussetRes.blankHeightMm,
      thicknessMm: gussetIn.thicknessMm,
      materialLabel: `${gussetIn.thicknessMm}mm ${gussetIn.material}`,
      outerOutline: gussetRes.outline,
      holes: gussetRes.holes.map((h) => ({ x: h.x, y: h.y, diaMm: h.diaMm })),
      bendLines: gussetRes.bendLine ? [gussetRes.bendLine] : [],
    },
    {
      sourceTool: 'Square-to-Round',
      name: `${s2rIn.rectLengthMm}×${s2rIn.rectWidthMm}→Ø${s2rIn.roundDiaMm} ${s2rIn.splitTwoHalves ? 'Half-Shell' : 'Wrap'}`,
      qty: s2rRes.piecesToCut,
      widthMm: s2rRes.blankWidthMm,
      heightMm: s2rRes.blankHeightMm,
      thicknessMm: s2rIn.thicknessMm,
      materialLabel: `${s2rIn.thicknessMm}mm ${s2rIn.material}`,
      outerOutline: s2rRes.outerOutline,
      holes: [],
      bendLines: s2rRes.bendLines.map((b) => ({ from: b.from, to: b.to })),
    },
  ];

  const before = loadSheetNestConfig();
  const existingKeys = new Set(before.parts.map((p) => `${p.sourceTool}::${p.name}`));
  let addedCount = 0;

  for (const cand of candidates) {
    if (!existingKeys.has(`${cand.sourceTool}::${cand.name}`)) {
      pushFlatPartToSheetNest(cand);
      addedCount++;
    }
  }

  const after = loadSheetNestConfig();
  return {
    addedCount,
    totalPartsCount: after.parts.length,
    config: after,
  };
}

