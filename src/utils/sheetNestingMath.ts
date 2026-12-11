// ============================================================================
// MULTI-PART 2D SHEET NESTING ENGINE (LASER / PLASMA / WATERJET DXF)
// ============================================================================

import { FlatPoint2D } from './workshopFabMath';
import {
  SheetNestBendLine,
  SheetNestConfig,
  SheetNestHole,
  SheetNestPart,
} from './workshopBridge';

export interface SheetSizePreset {
  id: string;
  label: string;
  widthMm: number;
  heightMm: number;
}

export const SHEET_SIZE_PRESETS: SheetSizePreset[] = [
  { id: '1250x2500', label: '1250 × 2500 mm (Metric Standard)', widthMm: 1250, heightMm: 2500 },
  { id: '1000x2000', label: '1000 × 2000 mm (2m × 1m)', widthMm: 1000, heightMm: 2000 },
  { id: '1500x3000', label: '1500 × 3000 mm (3m × 1.5m)', widthMm: 1500, heightMm: 3000 },
  { id: '4x8ft', label: '1219 × 2438 mm (4 × 8 ft)', widthMm: 1219, heightMm: 2438 },
  { id: '4x10ft', label: '1219 × 3048 mm (4 × 10 ft)', widthMm: 1219, heightMm: 3048 },
  { id: '1000x1000', label: '1000 × 1000 mm (Half/Offcut)', widthMm: 1000, heightMm: 1000 },
];

export interface PlacedSheetPart {
  instanceIndex: number;
  partId: string;
  name: string;
  sourceTool: string;
  rotated90: boolean;
  x: number; // Bottom-left X on sheet (mm)
  y: number; // Bottom-left Y on sheet (mm)
  placedWidthMm: number;
  placedHeightMm: number;
  outerOutline: FlatPoint2D[]; // Sheet-space coords
  holes: SheetNestHole[]; // Sheet-space coords
  bendLines: SheetNestBendLine[]; // Sheet-space coords
  netAreaMm2: number;
}

export interface NestedSheetResult {
  sheetIndex: number;
  placedParts: PlacedSheetPart[];
  usedAreaMm2: number;
  boundingUsedAreaMm2: number;
  utilizationPct: number;
  scrapPct: number;
}

export interface SheetNestingResult {
  sheets: NestedSheetResult[];
  totalPartsPlaced: number;
  totalSheetsNeeded: number;
  overallUtilizationPct: number;
  totalNetMassKg: number;
  oversizedParts: Array<{ name: string; widthMm: number; heightMm: number }>;
}

function polygonAreaMm2(pts: FlatPoint2D[]): number {
  if (pts.length < 3) return 0;
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a.x * b.y - b.x * a.y;
  }
  return Math.abs(area) / 2;
}

function transformPartToSheet(
  part: SheetNestPart,
  x: number,
  y: number,
  rotated90: boolean,
  instanceIndex: number
): PlacedSheetPart {
  // Rotate 90° CCW within [0..w, 0..h] -> new X = part.heightMm - pt.y, new Y = pt.x
  //Wait: rotating CW or CCW: (x, y) -> (y, part.widthMm - x) maps [0..W, 0..H] -> [0..H, 0..W]!
  const txPt = (p: FlatPoint2D): FlatPoint2D =>
    rotated90
      ? {
          x: Number((x + p.y).toFixed(2)),
          y: Number((y + (part.widthMm - p.x)).toFixed(2)),
        }
      : {
          x: Number((x + p.x).toFixed(2)),
          y: Number((y + p.y).toFixed(2)),
        };

  const placedWidthMm = rotated90 ? part.heightMm : part.widthMm;
  const placedHeightMm = rotated90 ? part.widthMm : part.heightMm;

  const outerOutline = part.outerOutline.map(txPt);
  const holes = part.holes.map((h) => {
    const c = txPt(h);
    return { x: c.x, y: c.y, diaMm: h.diaMm };
  });
  const bendLines = part.bendLines.map((b) => ({
    from: txPt(b.from),
    to: txPt(b.to),
  }));

  const polyArea = polygonAreaMm2(part.outerOutline);
  const holeArea = part.holes.reduce((acc, h) => acc + Math.PI * Math.pow(h.diaMm / 2, 2), 0);
  const netAreaMm2 = Math.max(10, (polyArea > 10 ? polyArea : part.widthMm * part.heightMm) - holeArea);

  return {
    instanceIndex,
    partId: part.id,
    name: part.name,
    sourceTool: part.sourceTool,
    rotated90,
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
    placedWidthMm: Number(placedWidthMm.toFixed(1)),
    placedHeightMm: Number(placedHeightMm.toFixed(1)),
    outerOutline,
    holes,
    bendLines,
    netAreaMm2,
  };
}

export function calculateSheetNesting(config: SheetNestConfig): SheetNestingResult {
  const sheetW = Math.max(200, config.sheetWidthMm || 1250);
  const sheetH = Math.max(200, config.sheetHeightMm || 2500);
  const margin = Math.max(0, Math.min(80, config.edgeMarginMm ?? 10));
  const kerf = Math.max(0, Math.min(20, config.kerfMm ?? 2.0));
  const usableW = Math.max(50, sheetW - 2 * margin);
  const usableH = Math.max(50, sheetH - 2 * margin);

  interface ExpandedItem {
    part: SheetNestPart;
    instanceIndex: number;
    maxDim: number;
    area: number;
  }

  const expanded: ExpandedItem[] = [];
  const oversizedParts: Array<{ name: string; widthMm: number; heightMm: number }> = [];

  for (const part of config.parts) {
    const qty = Math.max(0, Math.min(200, Math.round(part.qty || 0)));
    const fitsNormal = part.widthMm <= usableW && part.heightMm <= usableH;
    const fitsRot =
      config.allowRotate90 && part.heightMm <= usableW && part.widthMm <= usableH;

    if (qty > 0 && !fitsNormal && !fitsRot) {
      oversizedParts.push({
        name: part.name,
        widthMm: part.widthMm,
        heightMm: part.heightMm,
      });
      continue;
    }
    for (let i = 0; i < qty; i++) {
      expanded.push({
        part,
        instanceIndex: i + 1,
        maxDim: Math.max(part.widthMm, part.heightMm),
        area: part.widthMm * part.heightMm,
      });
    }
  }

  // Sort tallest/largest first for efficient shelf packing
  expanded.sort((a, b) => b.area - a.area || b.maxDim - a.maxDim);

  interface Shelf {
    y: number;
    height: number;
    cursorX: number;
  }

  interface SheetBin {
    shelves: Shelf[];
    nextShelfY: number;
    placed: PlacedSheetPart[];
  }

  const bins: SheetBin[] = [];

  const createBin = (): SheetBin => ({
    shelves: [],
    nextShelfY: margin,
    placed: [],
  });

  for (const item of expanded) {
    const p = item.part;
    const orientations: Array<{ w: number; h: number; rot: boolean }> = [
      { w: p.widthMm, h: p.heightMm, rot: false },
    ];
    if (config.allowRotate90 && Math.abs(p.widthMm - p.heightMm) > 0.2) {
      orientations.push({ w: p.heightMm, h: p.widthMm, rot: true });
    }
    // Prefer shorter height first to keep shelf height compact
    orientations.sort((a, b) => a.h - b.h);

    let placedDone = false;

    // 1. Try existing shelves on existing sheets
    for (const bin of bins) {
      for (const shelf of bin.shelves) {
        for (const ori of orientations) {
          if (ori.h <= shelf.height + 1e-6 && shelf.cursorX + ori.w <= sheetW - margin + 1e-6) {
            bin.placed.push(
              transformPartToSheet(p, shelf.cursorX, shelf.y, ori.rot, item.instanceIndex)
            );
            shelf.cursorX += ori.w + kerf;
            placedDone = true;
            break;
          }
        }
        if (placedDone) break;
      }
      if (placedDone) break;

      // 2. Try opening a new shelf on this sheet
      for (const ori of orientations) {
        if (
          ori.w <= usableW + 1e-6 &&
          bin.nextShelfY + ori.h <= sheetH - margin + 1e-6
        ) {
          const newShelf: Shelf = {
            y: bin.nextShelfY,
            height: ori.h,
            cursorX: margin + ori.w + kerf,
          };
          bin.shelves.push(newShelf);
          bin.nextShelfY += ori.h + kerf;
          bin.placed.push(
            transformPartToSheet(p, margin, newShelf.y, ori.rot, item.instanceIndex)
          );
          placedDone = true;
          break;
        }
      }
      if (placedDone) break;
    }

    // 3. Open a fresh sheet
    if (!placedDone) {
      const bin = createBin();
      const chosen =
        orientations.find((o) => o.w <= usableW + 1e-6 && o.h <= usableH + 1e-6) ??
        orientations[0];
      const newShelf: Shelf = {
        y: margin,
        height: chosen.h,
        cursorX: margin + chosen.w + kerf,
      };
      bin.shelves.push(newShelf);
      bin.nextShelfY = margin + chosen.h + kerf;
      bin.placed.push(
        transformPartToSheet(p, margin, margin, chosen.rot, item.instanceIndex)
      );
      bins.push(bin);
    }
  }

  if (bins.length === 0) {
    bins.push(createBin());
  }

  const sheetArea = sheetW * sheetH;
  const sheets: NestedSheetResult[] = bins.map((b, idx) => {
    const usedArea = b.placed.reduce((acc, pl) => acc + pl.netAreaMm2, 0);
    const boundingUsed = b.placed.reduce(
      (acc, pl) => acc + pl.placedWidthMm * pl.placedHeightMm,
      0
    );
    const util = sheetArea > 0 ? Number(((usedArea / sheetArea) * 100).toFixed(1)) : 0;
    return {
      sheetIndex: idx + 1,
      placedParts: b.placed,
      usedAreaMm2: Math.round(usedArea),
      boundingUsedAreaMm2: Math.round(boundingUsed),
      utilizationPct: util,
      scrapPct: Number(Math.max(0, 100 - util).toFixed(1)),
    };
  });

  const totalPartsPlaced = sheets.reduce((a, s) => a + s.placedParts.length, 0);
  const totalUsedArea = sheets.reduce((a, s) => a + s.usedAreaMm2, 0);
  const totalSheetArea = sheets.length * sheetArea;
  const overallUtilizationPct =
    totalPartsPlaced > 0 && totalSheetArea > 0
      ? Number(((totalUsedArea / totalSheetArea) * 100).toFixed(1))
      : 0;

  const t = Math.max(0.5, config.thicknessMm || 2.0);
  const isAlu = config.materialLabel.toLowerCase().includes('alu') || config.materialLabel.toLowerCase().includes('5052') || config.materialLabel.toLowerCase().includes('6061');
  const density = isAlu ? 2680 : 7850;
  const totalNetMassKg = Number(((totalUsedArea * t * density) / 1_000_000_000).toFixed(2));

  return {
    sheets,
    totalPartsPlaced,
    totalSheetsNeeded: totalPartsPlaced > 0 ? sheets.length : 0,
    overallUtilizationPct,
    totalNetMassKg,
    oversizedParts,
  };
}
