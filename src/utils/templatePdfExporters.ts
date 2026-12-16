import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  BracketDesignInput,
  BracketDesignResult,
  CageAssemblyInput,
  CageAssemblyResult,
  JointProfileInput,
  JointProfileResult,
  PanelFormingInput,
  PanelFormingResult,
  PlateRollInput,
  PlateRollResult,
  SheetBendInput,
  SheetBendResult,
  ShrinkStretchInput,
  ShrinkStretchResult,
  ToolMakingInput,
  ToolMakingResult,
  TubeBendInput,
  TubeBendResult,
  UnitSystem,
} from '../types/engineering';
import { buildStepIsometricSvgString } from './cageStepDiagram';
import { buildToolMakingBlueprintSVGString } from './toolMakingExporters';
import { formatMass } from './units';
import type { SheetNestPart } from './workshopBridge';

export type TemplatePdfMode = '1to1' | 'fit-page';

export interface TileGridLayout {
  singlePage: boolean;
  orientation: 'portrait' | 'landscape';
  sheetName: string;
  pageW: number;
  pageH: number;
  tileW: number;
  tileH: number;
  overlapMm: number;
  stepW: number;
  stepH: number;
  cols: number;
  rows: number;
  totalTiles: number;
}

/**
 * Pure, exact multi-page 1:1 tile grid layout solver with glue/tape overlap bands.
 * Each tile covers tileW × tileH mm, advancing by stepW = tileW - overlapMm horizontally
 * and stepH = tileH - overlapMm vertically so adjacent sheets share an exact overlap band.
 */
export function computeTileGridLayout(opts: {
  contentWidthMm: number;
  contentHeightMm: number;
  unit: UnitSystem;
  overlapMm?: number;
  marginXMm?: number;
  singleHeaderHMm?: number;
  tileHeaderHMm?: number;
  footerHMm?: number;
}): TileGridLayout {
  const contentW = Math.max(10, opts.contentWidthMm);
  const contentH = Math.max(10, opts.contentHeightMm);
  const baseShort = opts.unit === 'in' ? 215.9 : 210.0;
  const baseLong = opts.unit === 'in' ? 279.4 : 297.0;
  const sheetName = opts.unit === 'in' ? 'US Letter' : 'A4';

  const singleMarginX = opts.marginXMm ?? 12;
  const singleHeaderH = opts.singleHeaderHMm ?? 35;
  const footerH = opts.footerHMm ?? 38;

  const pAvailW = baseShort - singleMarginX * 2;
  const pAvailH = baseLong - singleHeaderH - footerH;
  const lAvailW = baseLong - singleMarginX * 2;
  const lAvailH = baseShort - singleHeaderH - footerH;

  const fitsPortrait = contentW <= pAvailW && contentH <= pAvailH;
  const fitsLandscape = contentW <= lAvailW && contentH <= lAvailH;

  if (fitsPortrait || fitsLandscape) {
    const orientation: 'portrait' | 'landscape' =
      fitsLandscape && (!fitsPortrait || contentW >= contentH) ? 'landscape' : 'portrait';
    const pageW = orientation === 'landscape' ? baseLong : baseShort;
    const pageH = orientation === 'landscape' ? baseShort : baseLong;
    const tileW = pageW - singleMarginX * 2;
    const tileH = pageH - singleHeaderH - footerH;
    return {
      singlePage: true,
      orientation,
      sheetName,
      pageW,
      pageH,
      tileW,
      tileH,
      overlapMm: 0,
      stepW: tileW,
      stepH: tileH,
      cols: 1,
      rows: 1,
      totalTiles: 1,
    };
  }

  const tileMarginX = opts.marginXMm ?? 14;
  const tileHeaderH = opts.tileHeaderHMm ?? 18;
  const overlapMm = Math.max(0, Math.min(25, opts.overlapMm ?? 10));

  const pTileW = baseShort - tileMarginX * 2;
  const pTileH = baseLong - tileHeaderH - footerH;
  const lTileW = baseLong - tileMarginX * 2;
  const lTileH = baseShort - tileHeaderH - footerH;

  const pStepW = Math.max(20, pTileW - overlapMm);
  const pStepH = Math.max(20, pTileH - overlapMm);
  const lStepW = Math.max(20, lTileW - overlapMm);
  const lStepH = Math.max(20, lTileH - overlapMm);

  const pCols = contentW <= pTileW ? 1 : Math.ceil((contentW - overlapMm) / pStepW);
  const pRows = contentH <= pTileH ? 1 : Math.ceil((contentH - overlapMm) / pStepH);
  const lCols = contentW <= lTileW ? 1 : Math.ceil((contentW - overlapMm) / lStepW);
  const lRows = contentH <= lTileH ? 1 : Math.ceil((contentH - overlapMm) / lStepH);

  const useLandscape = lCols * lRows <= pCols * pRows;
  const orientation: 'portrait' | 'landscape' = useLandscape ? 'landscape' : 'portrait';
  const pageW = useLandscape ? baseLong : baseShort;
  const pageH = useLandscape ? baseShort : baseLong;
  const tileW = useLandscape ? lTileW : pTileW;
  const tileH = useLandscape ? lTileH : pTileH;
  const stepW = useLandscape ? lStepW : pStepW;
  const stepH = useLandscape ? lStepH : pStepH;
  const cols = useLandscape ? lCols : pCols;
  const rows = useLandscape ? lRows : pRows;

  return {
    singlePage: false,
    orientation,
    sheetName,
    pageW,
    pageH,
    tileW,
    tileH,
    overlapMm,
    stepW,
    stepH,
    cols,
    rows,
    totalTiles: cols * rows,
  };
}

const MM_PER_IN = 25.4;

export function toMm(val: number, unit: UnitSystem): number {
  return unit === 'in' ? val * MM_PER_IN : val;
}

export function drawPolygon(
  doc: jsPDF,
  pts: Array<{ x: number; y: number }>,
  style: 'S' | 'F' | 'FD' = 'S'
) {
  if (pts.length < 2) return;
  const rel: number[][] = [];
  for (let i = 1; i < pts.length; i++) {
    rel.push([pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y]);
  }
  doc.lines(rel, pts[0].x, pts[0].y, [1, 1], style, true);
}

export function drawPolyline(doc: jsPDF, pts: Array<{ x: number; y: number }>) {
  if (pts.length < 2) return;
  const rel: number[][] = [];
  for (let i = 1; i < pts.length; i++) {
    rel.push([pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y]);
  }
  doc.lines(rel, pts[0].x, pts[0].y, [1, 1], 'S', false);
}

export interface TiledPdfOptions {
  filename: string;
  title: string;
  specLines: string[];
  unit: UnitSystem;
  mode: TemplatePdfMode;
  contentWidthMm: number;
  contentHeightMm: number;
  overlapMm?: number;
  drawContent: (doc: jsPDF, originX: number, originY: number, scale: number) => void;
}

function drawCalibrationFooter(
  doc: jsPDF,
  pageW: number,
  pageH: number,
  marginX: number,
  unit: UnitSystem,
  noteText: string
) {
  const calMm = unit === 'in' ? 25.4 : 25.0;
  const calLabel = unit === 'in' ? '1.000 in × 1.000 in' : '25.0 mm × 25.0 mm';
  const boxX = marginX;
  const boxY = pageH - 8 - calMm;

  doc.setLineDashPattern([], 0);
  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(0.35);
  doc.rect(boxX, boxY, calMm, calMm, 'S');

  // Center crosshair inside calibration square
  doc.setLineWidth(0.15);
  doc.line(
    boxX + calMm / 2 - 2.5,
    boxY + calMm / 2,
    boxX + calMm / 2 + 2.5,
    boxY + calMm / 2
  );
  doc.line(
    boxX + calMm / 2,
    boxY + calMm / 2 - 2.5,
    boxX + calMm / 2,
    boxY + calMm / 2 + 2.5
  );

  // Horizontal precision verification ruler bar (100.0 mm metric or 4.000 in imperial)
  const rulerLenMm = unit === 'in' ? 101.6 : 100.0; // exact 4.000" or 100.0mm
  const rulerX = boxX + calMm + 4;
  const rulerY = boxY + 17.8;
  const maxAvailRuler = pageW - marginX - rulerX;
  if (maxAvailRuler >= rulerLenMm + 4) {
    const divisions = unit === 'in' ? 8 : 10; // 0.5" or 10mm ticks
    const step = rulerLenMm / divisions;
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.28);
    doc.rect(rulerX, rulerY, rulerLenMm, 3.0, 'S');
    for (let i = 0; i < divisions; i++) {
      if (i % 2 === 0) {
        doc.setFillColor(37, 99, 235);
        doc.rect(rulerX + i * step, rulerY, step, 3.0, 'F');
      }
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.2);
      doc.line(rulerX + i * step, rulerY - 1.0, rulerX + i * step, rulerY + 3.0);
    }
    doc.line(rulerX + rulerLenMm, rulerY - 1.0, rulerX + rulerLenMm, rulerY + 3.0);
    doc.setFont('courier', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(15, 23, 42);
    doc.text('0', rulerX, rulerY + 5.6);
    doc.text(
      unit === 'in' ? '2.000"' : '50.0 mm',
      rulerX + rulerLenMm / 2,
      rulerY + 5.6,
      { align: 'center' }
    );
    doc.text(
      unit === 'in' ? '4.000 in CHECK' : '100.0 mm CHECK',
      rulerX + rulerLenMm,
      rulerY + 5.6,
      { align: 'right' }
    );
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `1:1 SCALE CHECK: ${calLabel} SQUARE + ${unit === 'in' ? '4.000 in' : '100.0 mm'} BAR`,
    boxX + calMm + 4,
    boxY + 4.8
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.9);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'PRINT AT 100% (ACTUAL SIZE) — DISABLE "FIT TO PAGE". VERIFY SQUARE & RULER WITH CALIPERS BEFORE CUTTING.',
    boxX + calMm + 4,
    boxY + 9.4
  );
  doc.text(noteText, boxX + calMm + 4, boxY + 13.8);

  // Subtle footer divider line
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.2);
  doc.line(marginX, boxY - 3, pageW - marginX, boxY - 3);
}

function drawScaledFooter(
  doc: jsPDF,
  pageW: number,
  pageH: number,
  marginX: number,
  unit: UnitSystem,
  scale: number,
  sheetName: string,
  contentWMm: number,
  contentHMm: number
) {
  const footerTop = pageH - 22;
  doc.setLineDashPattern([], 0);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.25);
  doc.line(marginX, footerTop, pageW - marginX, footerTop);

  // Pick a clean graphical scale bar length (target ~30–60mm printed width)
  const metricCandidates = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
  const imperialCandidates = [0.25, 0.5, 1, 2, 4, 6, 12, 24, 36, 48];
  const candidates = unit === 'in' ? imperialCandidates : metricCandidates;
  let chosenRef = candidates[0];
  let bestDiff = Infinity;
  for (const c of candidates) {
    const printedMm = toMm(c, unit) * scale;
    if (printedMm >= 16 && printedMm <= 65) {
      const diff = Math.abs(printedMm - 38);
      if (diff < bestDiff) {
        bestDiff = diff;
        chosenRef = c;
      }
    }
  }
  const barLenMm = Math.min(70, Math.max(12, toMm(chosenRef, unit) * scale));
  const barX = marginX;
  const barY = footerTop + 7.5;

  // Draw alternating 2-segment scale bar
  doc.setFillColor(37, 99, 235);
  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(0.3);
  doc.rect(barX, barY, barLenMm / 2, 2.4, 'FD');
  doc.setFillColor(255, 255, 255);
  doc.rect(barX + barLenMm / 2, barY, barLenMm / 2, 2.4, 'FD');

  doc.setFont('courier', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(15, 23, 42);
  doc.text('0', barX, barY - 1.2);
  doc.text(`${chosenRef} ${unit}`, barX + barLenMm, barY - 1.2, { align: 'right' });

  const scaleRatioText =
    Math.abs(scale - 1) < 0.005
      ? 'SCALE 1 : 1 (100%)'
      : scale < 1
        ? `SCALE 1 : ${(1 / scale).toFixed(2)} (${(scale * 100).toFixed(1)}%)`
        : `SCALE ${scale.toFixed(2)} : 1 (${(scale * 100).toFixed(0)}%)`;

  const textX = barX + barLenMm + 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `FIT-TO-PAGE WORKSHOP DRAWING (${sheetName})  |  ${scaleRatioText}`,
    textX,
    footerTop + 6.8
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Scaled proportionally to fit ${sheetName} paper (True Bounds: ${contentWMm.toFixed(1)} × ${contentHMm.toFixed(1)} mm). Use printed dimensions or "1:1 Template PDF" for actual-size cutting.`,
    textX,
    footerTop + 12.2
  );
}

function drawRegistrationMark(doc: jsPDF, x: number, y: number) {
  doc.setLineDashPattern([], 0);
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.2);
  doc.circle(x, y, 1.8, 'S');
  doc.line(x - 3.5, y, x + 3.5, y);
  doc.line(x, y - 3.5, x, y + 3.5);
}

function generateFitToPagePDF(opts: TiledPdfOptions) {
  const {
    filename,
    title,
    specLines,
    unit,
    contentWidthMm,
    contentHeightMm,
    drawContent,
  } = opts;

  const contentW = Math.max(10, contentWidthMm);
  const contentH = Math.max(10, contentHeightMm);

  const baseShort = unit === 'in' ? 215.9 : 210.0;
  const baseLong = unit === 'in' ? 279.4 : 297.0;
  const sheetName = unit === 'in' ? 'US Letter' : 'A4';

  const marginX = 12;
  const marginTop = 26 + specLines.length * 4.2;
  const footerH = 26;

  const pAvailW = baseShort - marginX * 2 - 8;
  const pAvailH = baseLong - marginTop - footerH - 8;
  const lAvailW = baseLong - marginX * 2 - 8;
  const lAvailH = baseShort - marginTop - footerH - 8;

  const pScale = Math.min(pAvailW / contentW, pAvailH / contentH);
  const lScale = Math.min(lAvailW / contentW, lAvailH / contentH);

  const useLandscape = lScale >= pScale;
  const orientation: 'portrait' | 'landscape' = useLandscape ? 'landscape' : 'portrait';
  const pageW = useLandscape ? baseLong : baseShort;
  const pageH = useLandscape ? baseShort : baseLong;
  const frameX = marginX;
  const frameY = marginTop;
  const frameW = pageW - marginX * 2;
  const frameH = pageH - marginTop - footerH;
  const scale = useLandscape ? lScale : pScale;

  const doc = new jsPDF({
    orientation,
    unit: 'mm',
    format: unit === 'in' ? 'letter' : 'a4',
  });

  // Blueprint header bar
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 13, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(255, 255, 255);
  doc.text(`FORMMETAL — ${title}`, marginX, 8.3);

  const scaleBadge =
    Math.abs(scale - 1) < 0.005
      ? `FIT TO ${sheetName.toUpperCase()} (1:1)`
      : scale < 1
        ? `FIT TO ${sheetName.toUpperCase()} (1:${(1 / scale).toFixed(2)})`
        : `FIT TO ${sheetName.toUpperCase()} (${scale.toFixed(2)}:1)`;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(scaleBadge, pageW - marginX, 8.3, { align: 'right' });

  // Engineering spec lines
  doc.setFont('courier', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(51, 65, 85);
  specLines.forEach((line, i) => {
    doc.text(line, marginX, 18.5 + i * 4.2);
  });

  // Clean drawing frame border
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  doc.setLineDashPattern([], 0);
  doc.rect(frameX, frameY, frameW, frameH, 'S');

  // Center scaled drawing inside frame
  const drawnW = contentW * scale;
  const drawnH = contentH * scale;
  const originX = frameX + (frameW - drawnW) / 2;
  const originY = frameY + (frameH - drawnH) / 2;

  doc.saveGraphicsState();
  doc.rect(frameX + 0.5, frameY + 0.5, frameW - 1, frameH - 1);
  doc.clip();
  doc.discardPath();

  drawContent(doc, originX, originY, scale);

  doc.restoreGraphicsState();

  drawScaledFooter(
    doc,
    pageW,
    pageH,
    marginX,
    unit,
    scale,
    sheetName,
    contentW,
    contentH
  );

  doc.save(filename);
}

export function generateTemplatePDF(opts: TiledPdfOptions) {
  if (opts.mode === 'fit-page') {
    generateFitToPagePDF(opts);
    return;
  }

  const {
    filename,
    title,
    specLines,
    unit,
    contentWidthMm,
    contentHeightMm,
    drawContent,
  } = opts;

  const contentW = Math.max(10, contentWidthMm);
  const contentH = Math.max(10, contentHeightMm);

  // Standard sheet: US Letter for imperial, A4 for metric
  const baseShort = unit === 'in' ? 215.9 : 210.0;
  const baseLong = unit === 'in' ? 279.4 : 297.0;
  const sheetName = unit === 'in' ? 'US Letter' : 'A4';

  const marginX = 12;
  const marginTopSingle = 26 + specLines.length * 4.2;
  const footerH = 38; // includes 25.4mm calibration square + spacing

  // Check if fits on 1 single page in Portrait or Landscape
  const pAvailW = baseShort - marginX * 2;
  const pAvailH = baseLong - marginTopSingle - footerH;
  const lAvailW = baseLong - marginX * 2;
  const lAvailH = baseShort - marginTopSingle - footerH;

  const fitsPortrait = contentW <= pAvailW && contentH <= pAvailH;
  const fitsLandscape = contentW <= lAvailW && contentH <= lAvailH;

  if (fitsPortrait || fitsLandscape) {
    const orientation: 'portrait' | 'landscape' =
      fitsLandscape && (!fitsPortrait || contentW >= contentH) ? 'landscape' : 'portrait';
    const pageW = orientation === 'landscape' ? baseLong : baseShort;
    const pageH = orientation === 'landscape' ? baseShort : baseLong;
    const availW = pageW - marginX * 2;
    const availH = pageH - marginTopSingle - footerH;

    const doc = new jsPDF({
      orientation,
      unit: 'mm',
      format: unit === 'in' ? 'letter' : 'a4',
    });

    // Header bar
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageW, 13, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(255, 255, 255);
    doc.text(`FORMMETAL — ${title}`, marginX, 8.3);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(`1:1 ACTUAL SIZE (${sheetName})`, pageW - marginX, 8.3, { align: 'right' });

    // Spec lines
    doc.setFont('courier', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(51, 65, 85);
    specLines.forEach((line, i) => {
      doc.text(line, marginX, 18.5 + i * 4.2);
    });

    // Center 1:1 drawing in available area
    const originX = marginX + (availW - contentW) / 2;
    const originY = marginTopSingle + (availH - contentH) / 2;

    drawContent(doc, originX, originY, 1.0);

    drawCalibrationFooter(
      doc,
      pageW,
      pageH,
      marginX,
      unit,
      `Single-Sheet 1:1 Template | Drawing Bounds: ${contentW.toFixed(1)} × ${contentH.toFixed(1)} mm`
    );

    doc.save(filename);
    return;
  }

  // Multi-page 1:1 tiling on A4 / Letter with exact 10mm glue/tape overlap bands
  const tileHeaderH = 18;
  const tileFooterH = 38;
  const tileMarginX = 14;
  const overlapMm = Math.max(0, Math.min(25, opts.overlapMm ?? 10));

  const layout = computeTileGridLayout({
    contentWidthMm: contentW,
    contentHeightMm: contentH,
    unit,
    overlapMm,
    marginXMm: tileMarginX,
    singleHeaderHMm: marginTopSingle,
    tileHeaderHMm: tileHeaderH,
    footerHMm: tileFooterH,
  });

  const {
    orientation,
    pageW,
    pageH,
    tileW,
    tileH,
    stepW,
    stepH,
    cols,
    rows,
    totalTiles,
  } = layout;

  // If very large (>24 standard tiles), generate a 1:1 Wide-Format / Plotter custom PDF sheet
  if (totalTiles > 24) {
    const customW = contentW + 36;
    const customH = contentH + marginTopSingle + footerH + 10;
    const customOrient: 'portrait' | 'landscape' = customW >= customH ? 'landscape' : 'portrait';
    const doc = new jsPDF({
      orientation: customOrient,
      unit: 'mm',
      format: [customW, customH],
    });

    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, customW, 13, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(255, 255, 255);
    doc.text(`FORMMETAL — ${title}`, 18, 8.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      '1:1 WIDE-FORMAT PLOTTER SHEET (USE ACROBAT "POSTER" MODE FOR DESKTOP PRINTERS)',
      customW - 18,
      8.5,
      { align: 'right' }
    );

    doc.setFont('courier', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    specLines.forEach((line, i) => {
      doc.text(line, 18, 18.5 + i * 4.2);
    });

    drawContent(doc, 18, marginTopSingle + 4, 1.0);
    drawCalibrationFooter(
      doc,
      customW,
      customH,
      18,
      unit,
      `Wide-Format 1:1 Sheet (${customW.toFixed(0)} × ${customH.toFixed(0)} mm) | Bounds: ${contentW.toFixed(1)} × ${contentH.toFixed(1)} mm`
    );

    doc.save(filename);
    return;
  }

  // Standard Multi-Page Tiled 1:1 PDF:
  // Page 1 = Overview & Tile Map (scaled to fit), Pages 2..N = Exact 1:1 Tiles with overlap bands
  const doc = new jsPDF({
    orientation,
    unit: 'mm',
    format: unit === 'in' ? 'letter' : 'a4',
  });

  // --- PAGE 1: OVERVIEW & TILE ASSEMBLY MAP ---
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 13, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(255, 255, 255);
  doc.text(`FORMMETAL — ${title}`, marginX, 8.3);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `OVERVIEW & ${cols}×${rows} TILE MAP (${totalTiles} × 1:1 SHEETS · ${overlapMm}mm OVERLAP)`,
    pageW - marginX,
    8.3,
    { align: 'right' }
  );

  doc.setFont('courier', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(51, 65, 85);
  specLines.forEach((line, i) => {
    doc.text(line, marginX, 18.5 + i * 4.2);
  });

  const ovAvailW = pageW - marginX * 2;
  const ovAvailH = pageH - marginTopSingle - 26;
  const gridTotalW = (cols - 1) * stepW + tileW;
  const gridTotalH = (rows - 1) * stepH + tileH;
  const ovScale = Math.min(ovAvailW / gridTotalW, ovAvailH / gridTotalH, 1.0);
  const ovOriginX = marginX + (ovAvailW - gridTotalW * ovScale) / 2;
  const ovOriginY = marginTopSingle + (ovAvailH - gridTotalH * ovScale) / 2;

  // Draw scaled part preview
  drawContent(doc, ovOriginX, ovOriginY, ovScale);

  // Overlay tile grid boundaries on overview page
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tx = ovOriginX + c * stepW * ovScale;
      const ty = ovOriginY + r * stepH * ovScale;
      const tw = tileW * ovScale;
      const th = tileH * ovScale;
      doc.setDrawColor(14, 165, 233);
      doc.setLineWidth(0.25);
      doc.setLineDashPattern([2, 1.5], 0);
      doc.rect(tx, ty, tw, th, 'S');
      doc.setLineDashPattern([], 0);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(2, 132, 199);
      doc.text(`R${r + 1}-C${c + 1}`, tx + 2, ty + 4.5);
    }
  }

  // Overview footer note
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Page 1 is scaled ${(ovScale * 100).toFixed(0)}% for assembly reference. Print Pages 2–${totalTiles + 1} at 100% (Actual Size) on ${sheetName}, align ${overlapMm}mm tape overlap seams & crosshairs.`,
    marginX,
    pageH - 10
  );

  // --- PAGES 2..N: EXACT 1:1 TILES WITH OVERLAP GLUE BANDS ---
  let tileIdx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      tileIdx += 1;
      doc.addPage(unit === 'in' ? 'letter' : 'a4', orientation);

      // Compact tile header
      doc.setFillColor(241, 245, 249);
      doc.rect(0, 0, pageW, 11.5, 'F');
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.25);
      doc.line(0, 11.5, pageW, 11.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(`${title}  |  1:1 ACTUAL SIZE`, tileMarginX, 7.5);

      doc.setFont('courier', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(29, 78, 216);
      doc.text(
        `TILE R${r + 1}-C${c + 1} (${tileIdx}/${totalTiles}) · ${overlapMm}mm OVERLAP`,
        pageW - tileMarginX,
        7.5,
        { align: 'right' }
      );

      const vpX = tileMarginX;
      const vpY = tileHeaderH;

      // Dashed tile outer border
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.2);
      doc.setLineDashPattern([3, 2], 0);
      doc.rect(vpX, vpY, tileW, tileH, 'S');
      doc.setLineDashPattern([], 0);

      // Overlap glue/tape seam bands on shared neighbor edges
      const halfOv = overlapMm * 0.5;
      doc.setDrawColor(14, 165, 233);
      doc.setLineWidth(0.22);
      doc.setLineDashPattern([1.8, 1.4], 0);
      if (overlapMm > 0) {
        if (c > 0) {
          doc.line(vpX + halfOv, vpY, vpX + halfOv, vpY + tileH);
          drawRegistrationMark(doc, vpX + halfOv, vpY + tileH * 0.25);
          drawRegistrationMark(doc, vpX + halfOv, vpY + tileH * 0.75);
        }
        if (c < cols - 1) {
          doc.line(vpX + tileW - halfOv, vpY, vpX + tileW - halfOv, vpY + tileH);
          drawRegistrationMark(doc, vpX + tileW - halfOv, vpY + tileH * 0.25);
          drawRegistrationMark(doc, vpX + tileW - halfOv, vpY + tileH * 0.75);
        }
        if (r > 0) {
          doc.line(vpX, vpY + halfOv, vpX + tileW, vpY + halfOv);
          drawRegistrationMark(doc, vpX + tileW * 0.25, vpY + halfOv);
          drawRegistrationMark(doc, vpX + tileW * 0.75, vpY + halfOv);
        }
        if (r < rows - 1) {
          doc.line(vpX, vpY + tileH - halfOv, vpX + tileW, vpY + tileH - halfOv);
          drawRegistrationMark(doc, vpX + tileW * 0.25, vpY + tileH - halfOv);
          drawRegistrationMark(doc, vpX + tileW * 0.75, vpY + tileH - halfOv);
        }
      }
      doc.setLineDashPattern([], 0);

      // Directional neighbor join labels outside viewport margins
      doc.setFont('courier', 'bold');
      doc.setFontSize(6.8);
      doc.setTextColor(2, 132, 199);
      if (c > 0) {
        doc.text(`← JOIN R${r + 1}-C${c}`, vpX + 1.5, vpY - 1.6);
      }
      if (c < cols - 1) {
        doc.text(`JOIN R${r + 1}-C${c + 2} →`, vpX + tileW - 1.5, vpY - 1.6, { align: 'right' });
      }
      if (r > 0) {
        doc.text(`↑ JOIN R${r}-C${c + 1}`, vpX + tileW * 0.5, vpY - 1.6, { align: 'center' });
      }
      if (r < rows - 1) {
        doc.text(`↓ JOIN R${r + 2}-C${c + 1}`, vpX + tileW * 0.5, vpY + tileH + 3.4, { align: 'center' });
      }

      // Corner alignment crosshairs for taping tiles accurately
      drawRegistrationMark(doc, vpX, vpY);
      drawRegistrationMark(doc, vpX + tileW, vpY);
      drawRegistrationMark(doc, vpX, vpY + tileH);
      drawRegistrationMark(doc, vpX + tileW, vpY + tileH);

      // Clip to tile viewport and draw exact 1:1 vectors shifted by overlap step offset
      doc.saveGraphicsState();
      doc.rect(vpX, vpY, tileW, tileH);
      doc.clip();
      doc.discardPath();

      drawContent(doc, vpX - c * stepW, vpY - r * stepH, 1.0);

      doc.restoreGraphicsState();

      drawCalibrationFooter(
        doc,
        pageW,
        pageH,
        tileMarginX,
        unit,
        `Tile R${r + 1}-C${c + 1} of ${rows}×${cols} (${sheetName}) | Overlap ${overlapMm}mm · Align cyan seam lines & crosshairs`
      );
    }
  }

  doc.save(filename);
}

// ============================================================================
// 1. PLATE & SHEET ROLLING TEMPLATE PDF (1:1 OR FIT-TO-PAGE)
// ============================================================================

export function exportRollingTemplatePDF(
  input: PlateRollInput,
  result: PlateRollResult,
  unit: UnitSystem,
  mode: TemplatePdfMode = '1to1'
) {
  const blankWMm = toMm(result.blankWidth, unit);
  const blankHMm = toMm(result.blankHeight, unit);
  const padMm = 6;

  const titleLabel =
    input.profileType === 'cone'
      ? `CONICAL REDUCER (${result.majorOD.toFixed(1)} -> ${result.minorOD.toFixed(1)} ${unit})`
      : input.profileType === 'cylinder'
        ? `ROLLED CYLINDER (${result.majorOD.toFixed(1)} ${unit} OD x ${input.length.toFixed(1)} ${unit})`
        : `ROLLED ${input.sweepAngleDeg} DEG ARC SHELL (${result.majorOD.toFixed(1)} ${unit} OD)`;

  const specLines = [
    `Shear Blank: ${result.blankWidth.toFixed(2)} x ${result.blankHeight.toFixed(2)} ${unit}  |  Plate T: ${input.thickness.toFixed(2)} ${unit}  |  Net Arc: ${result.targetNeutralArcLength.toFixed(2)} ${unit}  |  K: ${result.effectiveKFactor.toFixed(3)}`,
    `Over-Roll Target ID: ${result.overRollTargetID.toFixed(2)} ${unit}  |  Springback: ${result.springbackAngleDeg.toFixed(1)} deg  |  Roll Force: ${result.requiredBendingForceKN.toFixed(1)} kN`,
  ];
  if (input.profileType === 'cone' && result.coneLayout) {
    specLines.push(
      `Cone Trammel: R1=${result.coneLayout.neutralR1.toFixed(2)} ${unit}  |  R2=${result.coneLayout.neutralR2.toFixed(2)} ${unit}  |  Slant=${result.coneLayout.slantHeight.toFixed(2)} ${unit}  |  Angle=${result.coneLayout.sectorAngleDeg.toFixed(2)} deg`
    );
  }

  const suffix = mode === 'fit-page' ? 'fit-to-page' : '1to1-template';

  generateTemplatePDF({
    filename: `rolled-${input.profileType}-${suffix}.pdf`,
    title: `${mode === 'fit-page' ? 'FLAT TEMPLATE' : '1:1 FLAT TEMPLATE'} — ${titleLabel}`,
    specLines,
    unit,
    mode,
    contentWidthMm: blankWMm + padMm * 2,
    contentHeightMm: blankHMm + padMm * 2,
    drawContent: (doc, originX, originY, scale) => {
      const ox = originX + padMm * scale;
      const oy = originY + padMm * scale;

      if (input.profileType === 'cone' && result.coneLayout) {
        const cone = result.coneLayout;
        const pts = input.includePrebendTrim && cone.trimPts ? cone.trimPts : cone.flatPts;
        let minX = Infinity;
        for (const p of pts) {
          if (p.x < minX) minX = p.x;
        }
        const toPdf = (p: { x: number; y: number }) => ({
          x: ox + toMm(p.x - minX, unit) * scale,
          y: oy + (blankHMm - toMm(p.y, unit)) * scale,
        });

        // Bounding stock rectangle
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.25);
        doc.setLineDashPattern([3, 2], 0);
        doc.rect(ox, oy, blankWMm * scale, blankHMm * scale, 'S');
        doc.setLineDashPattern([], 0);

        // Main cut polygon
        doc.setFillColor(239, 246, 255);
        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(0.45);
        drawPolygon(doc, pts.map(toPdf), 'FD');

        // Net trim target polygon when pre-bend tabs enabled
        if (input.includePrebendTrim && cone.trimPts) {
          doc.setDrawColor(217, 119, 6);
          doc.setLineWidth(0.35);
          doc.setLineDashPattern([3, 2], 0);
          drawPolygon(doc, cone.flatPts.map(toPdf), 'S');
          doc.setLineDashPattern([], 0);
        }

        // Radial roll guide scribes across net fan (25%, 50%, 75%)
        const halfCount = Math.floor(cone.flatPts.length / 2);
        if (halfCount > 4) {
          doc.setDrawColor(37, 99, 235);
          doc.setLineWidth(0.3);
          doc.setLineDashPattern([3, 2], 0);
          for (const frac of [0.25, 0.5, 0.75]) {
            const iOuter = Math.round(frac * (halfCount - 1));
            const iInner = cone.flatPts.length - 1 - iOuter;
            const pOut = cone.flatPts[iOuter];
            const pIn = cone.flatPts[iInner];
            if (pOut && pIn) {
              const a = toPdf(pIn);
              const b = toPdf(pOut);
              doc.line(a.x, a.y, b.x, b.y);
            }
          }
          doc.setLineDashPattern([], 0);
        }
      } else {
        const cutWMm = toMm(result.cutWidthWithTrim, unit);
        const trimOffMm = input.includePrebendTrim ? toMm(result.flatSpotPerEdge, unit) : 0;
        const arcMm = toMm(result.targetNeutralArcLength, unit);

        // Main blank rectangle
        doc.setFillColor(239, 246, 255);
        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(0.45);
        doc.rect(ox, oy, cutWMm * scale, blankHMm * scale, 'FD');

        // Roll angle scribe lines (25%, 50%, 75%)
        doc.setDrawColor(37, 99, 235);
        doc.setLineWidth(0.3);
        doc.setLineDashPattern([3, 2], 0);
        for (const f of [0.25, 0.5, 0.75]) {
          const sx = ox + (trimOffMm + arcMm * f) * scale;
          const deg = Math.round(
            (input.profileType === 'cylinder' ? 360 : input.sweepAngleDeg) * f
          );
          doc.line(sx, oy, sx, oy + blankHMm * scale);
          doc.setFont('courier', 'bold');
          doc.setFontSize(Math.max(6, 7.5 * Math.min(1, scale * 1.4)));
          doc.setTextColor(29, 78, 216);
          doc.text(`${deg} deg`, sx, oy - 1.5, { align: 'center' });
        }

        // Pre-bend sacrificial flat trim lines
        if (input.includePrebendTrim && trimOffMm > 0) {
          doc.setDrawColor(217, 119, 6);
          doc.setLineWidth(0.35);
          doc.setLineDashPattern([2.5, 1.5], 0);
          const lx = ox + trimOffMm * scale;
          const rx = ox + (cutWMm - trimOffMm) * scale;
          doc.line(lx, oy, lx, oy + blankHMm * scale);
          doc.line(rx, oy, rx, oy + blankHMm * scale);
        }
        doc.setLineDashPattern([], 0);
      }
    },
  });
}

// ============================================================================
// 2. JAW SHRINKER / STRETCHER TEMPLATE PDF (1:1 OR FIT-TO-PAGE)
// ============================================================================

export function exportShrinkStretchTemplatePDF(
  input: ShrinkStretchInput,
  result: ShrinkStretchResult,
  unit: UnitSystem,
  mode: TemplatePdfMode = '1to1'
) {
  const stripWMm = toMm(result.flatStripCutLength, unit);
  const stripHMm = toMm(result.flatStripWidth, unit);
  const sweepWMm = toMm(result.formedBoundingWidth, unit);
  const sweepHMm = toMm(result.formedBoundingHeight, unit);
  const gapY = 16;
  const labelH = 7;

  const contentWMm = Math.max(stripWMm, sweepWMm) + 6;
  const contentHMm = labelH + stripHMm + gapY + labelH + sweepHMm + 6;

  const modeTitle =
    input.mode === 's-curve'
      ? `S-CURVE REVERSE (${result.primaryZone.heelRadius.toFixed(0)}/${result.secondaryZone?.heelRadius.toFixed(0) ?? ''} ${unit})`
      : `${input.mode.toUpperCase()} FLANGE (R${result.primaryZone.heelRadius.toFixed(0)} ${unit} x ${input.sweepAngleDeg} deg)`;

  const specLines = [
    `Pre-Bend Strip: ${result.flatStripCutLength.toFixed(2)} x ${result.flatStripWidth.toFixed(2)} ${unit}  |  T: ${input.thickness.toFixed(2)} ${unit}  |  Flange: ${input.flangeWidth}  |  Web: ${input.webHeight} ${unit}`,
    `Edge dL: ${result.totalEdgeDeltaLength.toFixed(2)} ${unit} (${result.maxAbsEdgeStrainPct.toFixed(1)}%)  |  Over-Curve Target R: ${result.primaryZone.overCurveHeelRadius.toFixed(1)} ${unit}  |  ${result.recommendedPasses} Passes (~${result.totalEstimatedHits} hits @ ${result.hitPitch.toFixed(1)} ${unit})`,
  ];

  const suffix = mode === 'fit-page' ? 'fit-to-page' : '1to1-template';

  generateTemplatePDF({
    filename: `shrink-stretch-${input.mode}-${suffix}.pdf`,
    title: `${mode === 'fit-page' ? 'SHRINKER / STRETCHER SHEET' : '1:1 SHRINKER / STRETCHER TEMPLATE'} — ${modeTitle}`,
    specLines,
    unit,
    mode,
    contentWidthMm: contentWMm,
    contentHeightMm: contentHMm,
    drawContent: (doc, originX, originY, scale) => {
      const ox = originX + 3 * scale;
      const stripTop = originY + labelH * scale;

      // 1. Pre-bend flat strip label
      doc.setFont('courier', 'bold');
      doc.setFontSize(Math.max(6, 7.5 * Math.min(1, scale * 1.4)));
      doc.setTextColor(15, 23, 42);
      doc.text(
        `1. PRE-BEND FLAT STRIP (${result.flatStripCutLength.toFixed(1)} x ${result.flatStripWidth.toFixed(1)} ${unit}) — Red=Shrink / Green=Stretch Bite Marks`,
        ox,
        stripTop - 2 * scale
      );

      // Flat strip rect
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.45);
      doc.rect(ox, stripTop, stripWMm * scale, stripHMm * scale, 'FD');

      // Bend lines
      doc.setDrawColor(37, 99, 235);
      doc.setLineWidth(0.3);
      doc.setLineDashPattern([3, 2], 0);
      for (const yOff of result.bendLineOffsets) {
        const y = stripTop + (stripHMm - toMm(yOff, unit)) * scale;
        doc.line(ox, y, ox + stripWMm * scale, y);
      }

      // Trim lines
      const trimMm = toMm(input.trimAllowancePerEnd, unit);
      if (trimMm > 0) {
        doc.setDrawColor(217, 119, 6);
        doc.setLineWidth(0.3);
        doc.setLineDashPattern([2, 1.5], 0);
        doc.line(ox + trimMm * scale, stripTop, ox + trimMm * scale, stripTop + stripHMm * scale);
        doc.line(
          ox + (stripWMm - trimMm) * scale,
          stripTop,
          ox + (stripWMm - trimMm) * scale,
          stripTop + stripHMm * scale
        );
      }
      doc.setLineDashPattern([], 0);

      // Jaw hit bite ticks
      const tickHMm = Math.min(stripHMm * 0.35, toMm(input.jawBiteDepth, unit));
      doc.setLineWidth(0.25);
      for (const m of result.hitMarkPositions) {
        const x = ox + toMm(m.x, unit) * scale;
        const yBot = stripTop + stripHMm * scale;
        if (m.action === 'shrink') {
          doc.setDrawColor(220, 38, 38);
        } else {
          doc.setDrawColor(5, 150, 105);
        }
        doc.line(x, yBot - tickHMm * scale, x, yBot);
      }

      // 2. Formed sweep verification arch
      const sweepTop = stripTop + (stripHMm + gapY + labelH) * scale;
      doc.setFont('courier', 'bold');
      doc.setFontSize(Math.max(6, 7.5 * Math.min(1, scale * 1.4)));
      doc.setTextColor(15, 23, 42);
      doc.text(
        `2. FORMED SWEEP CHECK ARCH (Heel R=${result.primaryZone.heelRadius.toFixed(1)} ${unit} | Chord=${result.formedChordLength.toFixed(1)} ${unit})`,
        ox,
        sweepTop - 2 * scale
      );

      const toSweepPdf = (p: { x: number; y: number }) => ({
        x: ox + toMm(p.x, unit) * scale,
        y: sweepTop + (sweepHMm - toMm(p.y, unit)) * scale,
      });

      const archPts = [...result.formedHeelPts, ...result.formedEdgePts.slice().reverse()].map(
        toSweepPdf
      );
      doc.setFillColor(219, 234, 254);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.45);
      drawPolygon(doc, archPts, 'FD');

      // Highlight heel line in blue
      doc.setDrawColor(37, 99, 235);
      doc.setLineWidth(0.55);
      drawPolyline(doc, result.formedHeelPts.map(toSweepPdf));
    },
  });
}

// ============================================================================
// 3. PANEL FORMING (BEAD ROLL / DIMPLE DIE / JOGGLE) TEMPLATE PDF
// ============================================================================

export function exportPanelFormingTemplatePDF(
  input: PanelFormingInput,
  result: PanelFormingResult,
  unit: UnitSystem,
  mode: TemplatePdfMode = '1to1'
) {
  const wMm = Math.max(10, toMm(result.cutWidth, unit));
  const lMm = Math.max(10, toMm(result.cutLength, unit));

  const specLines = [
    `Pre-Form Shear Blank: ${result.cutWidth.toFixed(2)} x ${result.cutLength.toFixed(2)} ${unit}  |  Finished Target: ${result.finishedWidth.toFixed(2)} x ${result.finishedLength.toFixed(2)} ${unit}`,
    `Mode: ${input.mode.toUpperCase()}  |  Plate Thickness: ${input.thickness.toFixed(2)} ${unit}  |  Part Mass: ${formatMass(result.partMassKg, unit, 2)}`,
  ];

  const suffix = mode === 'fit-page' ? 'fit-to-page' : '1to1-template';

  generateTemplatePDF({
    filename: `panel-${input.mode}-${suffix}.pdf`,
    title: `${mode === 'fit-page' ? 'PANEL FORMING DRAWING' : '1:1 PANEL FORMING TEMPLATE'} (${input.mode.toUpperCase()})`,
    specLines,
    unit,
    mode,
    contentWidthMm: wMm + 4,
    contentHeightMm: lMm + 4,
    drawContent: (doc, originX, originY, scale) => {
      const ox = originX + 2 * scale;
      const oy = originY + 2 * scale;

      // Outer pre-form blank rectangle
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.5);
      doc.rect(ox, oy, wMm * scale, lMm * scale, 'FD');

      if (input.mode === 'bead-roll') {
        const scaleX = result.cutWidth / Math.max(1e-6, result.finishedWidth);
        for (const b of result.beads) {
          const cx = ox + toMm(b.centerX * scaleX, unit) * scale;
          const hw = toMm(input.beadWidth * 0.5, unit) * scale;
          const y1 = oy + toMm(b.startY, unit) * scale;
          const y2 = oy + toMm(b.endY, unit) * scale;

          doc.setFillColor(186, 230, 253);
          doc.setDrawColor(2, 132, 199);
          doc.setLineWidth(0.3);
          doc.setLineDashPattern([], 0);
          doc.rect(cx - hw, y1, hw * 2, y2 - y1, 'FD');

          doc.setDrawColor(29, 78, 216);
          doc.setLineWidth(0.4);
          doc.setLineDashPattern([3.5, 2], 0);
          doc.line(cx, y1, cx, y2);
        }
        doc.setLineDashPattern([], 0);
      } else if (input.mode === 'dimple-die') {
        for (const d of result.dimples) {
          const cx = ox + toMm(d.x, unit) * scale;
          const cy = oy + toMm(d.y, unit) * scale;
          const bellR = toMm(d.bellDia * 0.5, unit) * scale;
          const pilotR = toMm(d.pilotDia * 0.5, unit) * scale;
          const cr = Math.max(2 * scale, pilotR * 0.5);

          // Outer dimple flare bell OD (dashed blue)
          doc.setFillColor(219, 234, 254);
          doc.setDrawColor(37, 99, 235);
          doc.setLineWidth(0.3);
          doc.setLineDashPattern([2.5, 1.5], 0);
          doc.circle(cx, cy, bellR, 'FD');

          // Pilot punch hole (solid black)
          doc.setLineDashPattern([], 0);
          doc.setFillColor(255, 255, 255);
          doc.setDrawColor(15, 23, 42);
          doc.setLineWidth(0.45);
          doc.circle(cx, cy, pilotR, 'FD');

          // Red center crosshair
          doc.setDrawColor(220, 38, 38);
          doc.setLineWidth(0.25);
          doc.line(cx - cr, cy, cx + cr, cy);
          doc.line(cx, cy - cr, cx, cy + cr);
        }
      } else {
        // Joggle step lines & plug weld holes
        const x1 = ox + toMm(input.joggleLapWidth, unit) * scale;
        const x2 = x1 + toMm(input.joggleRampLength + result.joggleExtraStrip, unit) * scale;
        doc.setDrawColor(37, 99, 235);
        doc.setLineWidth(0.45);
        doc.setLineDashPattern([3.5, 2], 0);
        doc.line(x1, oy, x1, oy + lMm * scale);
        doc.line(x2, oy, x2, oy + lMm * scale);
        doc.setLineDashPattern([], 0);

        for (const p of result.plugHoles) {
          const cx = ox + toMm(p.x, unit) * scale;
          const cy = oy + toMm(p.y, unit) * scale;
          const r = toMm(p.dia * 0.5, unit) * scale;
          doc.setFillColor(255, 255, 255);
          doc.setDrawColor(220, 38, 38);
          doc.setLineWidth(0.4);
          doc.circle(cx, cy, r, 'FD');
        }
      }
    },
  });
}

// ============================================================================
// 4. BRACKET & GUSSET DESIGNER TEMPLATE PDF (1:1 OR FIT-TO-PAGE)
// ============================================================================

export function exportBracketTemplatePDF(
  input: BracketDesignInput,
  result: BracketDesignResult,
  unit: UnitSystem,
  mode: TemplatePdfMode = '1to1'
) {
  const wMm = Math.max(8, toMm(result.flatBlankWidth, unit));
  const hMm = Math.max(8, toMm(result.flatBlankHeight, unit));

  const specLines = [
    `Flat Blank: ${result.flatBlankWidth.toFixed(2)} x ${result.flatBlankHeight.toFixed(2)} ${unit}  |  Plate T: ${input.thickness.toFixed(2)} ${unit}  |  Qty: ${input.quantity}  |  Unit Mass: ${formatMass(result.partMassKg, unit, 3)}`,
    `K-Factor: ${result.effectiveKFactor.toFixed(3)}  |  Bend Allowance: ${result.bendAllowance.toFixed(2)} ${unit}  |  Single-Bolt Tear-Out: ${result.singleBoltTearoutKN.toFixed(1)} kN`,
  ];

  const suffix = mode === 'fit-page' ? 'fit-to-page' : '1to1-template';

  generateTemplatePDF({
    filename: `bracket-${input.bracketType}-${suffix}.pdf`,
    title: `${mode === 'fit-page' ? 'BRACKET & GUSSET DRAWING' : '1:1 BRACKET & GUSSET TEMPLATE'} (${input.bracketType.toUpperCase()})`,
    specLines,
    unit,
    mode,
    contentWidthMm: wMm + 4,
    contentHeightMm: hMm + 4,
    drawContent: (doc, originX, originY, scale) => {
      const ox = originX + 2 * scale;
      const oy = originY + 2 * scale;

      const toPdf = (p: { x: number; y: number }) => ({
        x: ox + toMm(p.x, unit) * scale,
        y: oy + (hMm - toMm(p.y, unit)) * scale,
      });

      // Outer cut polygon
      doc.setFillColor(241, 245, 249);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.5);
      doc.setLineDashPattern([], 0);
      drawPolygon(doc, result.flatOutlinePts.map(toPdf), 'FD');

      // Bend lines (dashed blue)
      if (result.bendLines.length > 0) {
        doc.setDrawColor(37, 99, 235);
        doc.setLineWidth(0.45);
        doc.setLineDashPattern([3.5, 1.8], 0);
        for (const b of result.bendLines) {
          const p1 = toPdf({ x: b.x1, y: b.y1 });
          const p2 = toPdf({ x: b.x2, y: b.y2 });
          doc.line(p1.x, p1.y, p2.x, p2.y);
        }
        doc.setLineDashPattern([], 0);
      }

      // Mounting & lightening holes with center crosshairs
      for (const hole of result.flatHoles) {
        const c = toPdf({ x: hole.x, y: hole.y });
        const r = toMm(hole.dia * 0.5, unit) * scale;
        const cr = Math.min(r * 0.7, 3 * scale);

        doc.setFillColor(255, 255, 255);
        if (hole.kind === 'lightening') {
          doc.setDrawColor(37, 99, 235);
        } else {
          doc.setDrawColor(15, 23, 42);
        }
        doc.setLineWidth(0.45);
        doc.circle(c.x, c.y, r, 'FD');

        // Red center crosshair
        doc.setDrawColor(220, 38, 38);
        doc.setLineWidth(0.25);
        doc.line(c.x - cr, c.y, c.x + cr, c.y);
        doc.line(c.x, c.y - cr, c.x, c.y + cr);
      }
    },
  });
}

// ============================================================================
// 5. SHEET METAL BENDING — 1:1 & FIT-TO-PAGE TEMPLATE PDF
// ============================================================================

export function exportSheetFlatTemplatePDF(
  input: SheetBendInput,
  result: SheetBendResult,
  unit: UnitSystem,
  mode: TemplatePdfMode = '1to1'
) {
  const blankWMm = Math.max(10, toMm(result.totalFlatLength, unit));
  const blankHMm = Math.max(10, toMm(input.bendWidth, unit));
  const topLabelPad = 10;

  const suffix = mode === 'fit-page' ? '-fit-page' : '-1to1';

  generateTemplatePDF({
    filename: `sheet-flat-pattern-${result.bends.length}bends${suffix}.pdf`,
    title: 'SHEET METAL FLAT BLANK TEMPLATE',
    unit,
    mode,
    specLines: [
      `FLAT BLANK: ${result.totalFlatLength.toFixed(2)} × ${input.bendWidth.toFixed(2)} ${unit}  |  THICKNESS: ${input.thickness} ${unit}  |  K-FACTOR: ${result.effectiveKFactor.toFixed(3)}`,
      `BENDS: ${result.bends.length}  |  FORMED ENVELOPE: ${result.totalFormedEnvelopeWidth.toFixed(1)} × ${result.totalFormedEnvelopeHeight.toFixed(1)} ${unit}  |  REF: ${input.dimensionRef.toUpperCase()}`,
    ],
    contentWidthMm: blankWMm,
    contentHeightMm: blankHMm + topLabelPad,
    drawContent: (doc, ox, oy, scale) => {
      const y0 = oy + topLabelPad * scale;
      const w = blankWMm * scale;
      const h = blankHMm * scale;

      // Blank background
      doc.setFillColor(248, 250, 252);
      doc.rect(ox, y0, w, h, 'F');

      // Shaded bend zones + dashed centerlines + labels
      result.bends.forEach((b, idx) => {
        const xs = ox + toMm(b.bendLineStart, unit) * scale;
        const xe = ox + toMm(b.bendLineEnd, unit) * scale;
        const xc = ox + toMm(b.bendLineCenter, unit) * scale;

        if (xe > xs) {
          doc.setFillColor(b.direction === 'up' ? 219 : 254, b.direction === 'up' ? 234 : 243, b.direction === 'up' ? 254 : 199);
          doc.rect(xs, y0, xe - xs, h, 'F');
        }

        // Bend zone edges
        doc.setDrawColor(148, 163, 184);
        doc.setLineWidth(0.2);
        doc.setLineDashPattern([1.2, 1.2], 0);
        doc.line(xs, y0, xs, y0 + h);
        doc.line(xe, y0, xe, y0 + h);

        // Bend centerline
        if (b.direction === 'up') {
          doc.setDrawColor(37, 99, 235);
        } else {
          doc.setDrawColor(217, 119, 6);
        }
        doc.setLineWidth(0.45);
        doc.setLineDashPattern([3.5, 1.8], 0);
        doc.line(xc, y0, xc, y0 + h);
        doc.setLineDashPattern([], 0);

        doc.setFont('courier', 'bold');
        doc.setFontSize(Math.max(5.5, Math.min(8, 7.5 * scale)));
        doc.setTextColor(b.direction === 'up' ? 29 : 180, b.direction === 'up' ? 78 : 83, b.direction === 'up' ? 216 : 9);
        doc.text(
          `B${idx + 1} ${b.bendAngleDeg.toFixed(0)}° ${b.direction.toUpperCase()}`,
          xc,
          y0 - 2.2 * scale,
          { align: 'center' }
        );
      });

      // Outer flat blank perimeter
      doc.setLineDashPattern([], 0);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.6);
      doc.rect(ox, y0, w, h, 'S');
    },
  });
}

// ============================================================================
// 6. JOINT PROFILING / FISHMOUTH COPE WRAP — 1:1 & FIT-TO-PAGE TEMPLATE PDF
// ============================================================================

export function exportJointTemplatePDF(
  input: JointProfileInput,
  result: JointProfileResult,
  unit: UnitSystem,
  mode: TemplatePdfMode = '1to1'
) {
  const collarMm = 38;
  const topLabelPad = 8;
  const perimMm = Math.max(15, toMm(result.branchPerimeter, unit));
  const spanAMm = toMm(result.cutDepthSpan, unit);
  const hAMm = collarMm + spanAMm;
  const dual = Boolean(result.dualEndEnabled && result.endBResult);
  const endB = result.endBResult;
  const gapBetweenMm = 26;
  const hBMm = dual && endB ? collarMm + toMm(endB.cutDepthSpan, unit) : 0;
  const totalHMm = topLabelPad + hAMm + (dual ? gapBetweenMm + hBMm : 0);

  const suffix = mode === 'fit-page' ? '-fit-page' : '-1to1';

  generateTemplatePDF({
    filename: `joint-${dual ? 'dual-' : ''}cope-template-${input.branch.shape}-${input.intersectionAngleDeg}deg${suffix}.pdf`,
    title: dual ? 'DUAL-END PIPE COPE WRAP TEMPLATE' : 'PIPE COPE WRAP-AROUND TEMPLATE',
    unit,
    mode,
    specLines: [
      `BRANCH: ${input.branch.shape.toUpperCase()} ${input.branch.height}×${input.branch.width} (t=${input.branch.wallThickness} ${unit}) -> MAIN: ${input.main.shape.toUpperCase()} ${input.main.height}×${input.main.width} ${unit}`,
      dual
        ? `END A: ${input.intersectionAngleDeg}°  |  END B: ${input.endB?.intersectionAngleDeg ?? input.intersectionAngleDeg}° (CLOCK ${input.endBRotationDeg ?? 0}°)  |  TIP-TO-TIP: ${(result.tipToTipLength ?? 0).toFixed(2)} ${unit}  |  PERIM: ${result.branchPerimeter.toFixed(2)} ${unit}`
        : `ANGLE: ${input.intersectionAngleDeg}°  |  OFFSET: ${input.lateralOffset} ${unit}  |  PERIMETER: ${result.branchPerimeter.toFixed(2)} ${unit}  |  WRAP & ALIGN 0° SEAM`,
    ],
    contentWidthMm: perimMm,
    contentHeightMm: totalHMm,
    drawContent: (doc, ox, oy, scale) => {
      const topYA = oy + topLabelPad * scale;
      const maxCutYA = topYA + hAMm * scale;
      const w = perimMm * scale;
      const botAll = dual ? maxCutYA + (gapBetweenMm + hBMm) * scale : maxCutYA;

      // Quarter-turn alignment lines (0, 90, 180, 270, 360 deg)
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.22);
      doc.setLineDashPattern([2, 2], 0);
      [0, 0.25, 0.5, 0.75, 1.0].forEach((frac) => {
        const x = ox + frac * w;
        doc.line(x, topYA, x, botAll);
        doc.setFont('courier', 'bold');
        doc.setFontSize(Math.max(5.5, Math.min(8, 7.2 * scale)));
        doc.setTextColor(51, 65, 85);
        doc.text(`${Math.round(frac * 360)}°`, x, topYA - 2 * scale, { align: 'center' });
      });
      doc.setLineDashPattern([], 0);

      // End A bounding collar
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.3);
      doc.rect(ox, topYA, w, hAMm * scale, 'S');

      // End A inner wall (dashed amber)
      const innerAPts = result.samples.map((s) => ({
        x: ox + toMm(s.perimeterPos, unit) * scale,
        y: maxCutYA - toMm(s.zInner - result.minZOuter, unit) * scale,
      }));
      doc.setDrawColor(217, 119, 6);
      doc.setLineWidth(0.35);
      doc.setLineDashPattern([2.5, 1.5], 0);
      drawPolyline(doc, innerAPts);

      // End A outer cut line (solid dark)
      const outerAPts = result.samples.map((s) => ({
        x: ox + toMm(s.perimeterPos, unit) * scale,
        y: maxCutYA - toMm(s.zOuter - result.minZOuter, unit) * scale,
      }));
      doc.setLineDashPattern([], 0);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.65);
      drawPolyline(doc, outerAPts);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(Math.max(6, Math.min(8.5, 7.5 * scale)));
      doc.setTextColor(15, 23, 42);
      doc.text(`END A (${input.intersectionAngleDeg}°)`, ox + 3 * scale, topYA + 5 * scale);

      if (dual && endB) {
        const topYB = maxCutYA + gapBetweenMm * scale;
        const botYB = topYB + hBMm * scale;

        doc.setDrawColor(148, 163, 184);
        doc.setLineWidth(0.3);
        doc.rect(ox, topYB, w, hBMm * scale, 'S');

        const innerBPts = endB.samples.map((s) => ({
          x: ox + toMm(s.perimeterPos, unit) * scale,
          y: topYB + toMm(s.zInner - endB.minZOuter, unit) * scale,
        }));
        doc.setDrawColor(217, 119, 6);
        doc.setLineWidth(0.35);
        doc.setLineDashPattern([2.5, 1.5], 0);
        drawPolyline(doc, innerBPts);

        const outerBPts = endB.samples.map((s) => ({
          x: ox + toMm(s.perimeterPos, unit) * scale,
          y: topYB + toMm(s.zOuter - endB.minZOuter, unit) * scale,
        }));
        doc.setLineDashPattern([], 0);
        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(0.65);
        drawPolyline(doc, outerBPts);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(Math.max(6, Math.min(8.5, 7.5 * scale)));
        doc.setTextColor(15, 23, 42);
        doc.text(
          `END B (${input.endB?.intersectionAngleDeg ?? input.intersectionAngleDeg}° · CLOCK ${input.endBRotationDeg ?? 0}°)`,
          ox + 3 * scale,
          botYB - 3 * scale
        );
      }
    },
  });
}

// ============================================================================
// 7. TUBE BENDING — FIT-TO-PAGE 2D ORTHOGRAPHIC DRAWING & BEND SCHEDULE PDF
// ============================================================================

export function exportTubeRoutingPDF(
  input: TubeBendInput,
  result: TubeBendResult,
  unit: UnitSystem
) {
  const sheetName = unit === 'in' ? 'US Letter' : 'A4';
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: unit === 'in' ? 'letter' : 'a4',
  });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const marginX = 12;

  // Header bar
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 13, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(255, 255, 255);
  doc.text('FORMMETAL — TUBE BENDING & ROUTING WORKSHOP DRAWING', marginX, 8.3);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(`FIT TO ${sheetName.toUpperCase()}`, pageW - marginX, 8.3, { align: 'right' });

  // Specs
  doc.setFont('courier', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `SECTION: ${input.shape.toUpperCase()} Ø${input.outerDiameter} × ${input.wallThickness} ${unit}  |  CLR: ${input.centerlineRadius} ${unit} (${result.clrOverDRatio.toFixed(2)}D)  |  TOTAL CUT LEN: ${result.totalCutLength.toFixed(2)} ${unit}`,
    marginX,
    18.5
  );
  doc.text(
    `BENDS: ${result.bends.length}  |  METHOD: ${result.fabMethod.toUpperCase()}  |  OUTER WALL THINNING: ${result.outerWallThinningPct.toFixed(1)}%  |  MANDREL: ${result.mandrelRecommendation}`,
    marginX,
    22.7
  );

  // Compute 2D projections (XY Plan + XZ Elevation)
  const pts = result.centerline3D;
  if (pts.length >= 2) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const p of pts) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }

    const rTube = Math.max(0.5, input.outerDiameter * 0.5);
    const spanX = Math.max(input.outerDiameter * 4, maxX - minX) + rTube * 2;
    const spanY = Math.max(input.outerDiameter * 3, maxY - minY) + rTube * 2;
    const spanZ = Math.max(input.outerDiameter * 3, maxZ - minZ) + rTube * 2;

    const frameX = marginX;
    const frameY = 26;
    const frameW = pageW - marginX * 2;
    const frameH = pageH - frameY - 24;
    const halfH = (frameH - 6) / 2;

    const drawViewBox = (
      title: string,
      vx: number,
      vy: number,
      vw: number,
      vh: number,
      projPts: Array<{ x: number; y: number }>,
      uMin: number,
      uSpan: number,
      vMin: number,
      vSpan: number
    ) => {
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.25);
      doc.rect(vx, vy, vw, vh, 'S');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      doc.text(title, vx + 3, vy + 5);

      const pad = 8;
      const sc = Math.min((vw - pad * 2) / Math.max(1, uSpan), (vh - pad * 2 - 4) / Math.max(1, vSpan));
      const drawnW = uSpan * sc;
      const drawnH = vSpan * sc;
      const ox = vx + (vw - drawnW) / 2;
      const oy = vy + 4 + (vh - 4 - drawnH) / 2;

      const mapped = projPts.map((p) => ({
        x: ox + (p.x - uMin + rTube) * sc,
        y: oy + drawnH - (p.y - vMin + rTube) * sc,
      }));

      // Outer tube wall stroke + dashed centerline
      const strokeW = Math.max(0.8, Math.min(6, input.outerDiameter * sc));
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(strokeW);
      doc.setLineDashPattern([], 0);
      drawPolyline(doc, mapped);

      doc.setDrawColor(248, 250, 252);
      doc.setLineWidth(Math.max(0.3, strokeW - 0.7));
      drawPolyline(doc, mapped);

      doc.setDrawColor(37, 99, 235);
      doc.setLineWidth(0.25);
      doc.setLineDashPattern([2.5, 1.5], 0);
      drawPolyline(doc, mapped);
      doc.setLineDashPattern([], 0);

      // Start & End markers
      const p0 = mapped[0];
      const pLast = mapped[mapped.length - 1];
      doc.setFillColor(22, 163, 74);
      doc.circle(p0.x, p0.y, 1.3, 'F');
      doc.setFillColor(220, 38, 38);
      doc.circle(pLast.x, pLast.y, 1.3, 'F');
    };

    drawViewBox(
      'TOP PLAN VIEW (X–Y)',
      frameX,
      frameY,
      frameW,
      halfH,
      pts.map((p) => ({ x: p.x, y: p.y })),
      minX,
      spanX,
      minY,
      spanY
    );
    drawViewBox(
      'FRONT ELEVATION VIEW (X–Z)',
      frameX,
      frameY + halfH + 6,
      frameW,
      halfH,
      pts.map((p) => ({ x: p.x, y: p.z })),
      minX,
      spanX,
      minZ,
      spanZ
    );

    const overallScaleMm = Math.min(
      (frameW - 16) / Math.max(1, toMm(spanX, unit)),
      (halfH - 20) / Math.max(1, toMm(Math.max(spanY, spanZ), unit))
    );
    drawScaledFooter(
      doc,
      pageW,
      pageH,
      marginX,
      unit,
      overallScaleMm,
      sheetName,
      toMm(spanX, unit),
      toMm(spanY, unit)
    );
  }

  // Page 2: Bend / Weld Cut Schedule Table
  doc.addPage(unit === 'in' ? 'letter' : 'a4', 'landscape');
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 13, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(255, 255, 255);
  doc.text('FORMMETAL — TUBE BEND & MARKING SCHEDULE', marginX, 8.3);

  if (result.fabMethod === 'preformed-weld' && result.preformedPlan) {
    autoTable(doc, {
      startY: 18,
      margin: { left: marginX, right: marginX },
      head: [[`Item`, `Stock #`, `Angle (°)`, `CLR (${unit})`, `Extrados Arc`, `Intrados Arc`, `Chord`, `Start Mark`, `End Mark`]],
      body: result.preformedPlan.bendCuts.map((c) => [
        c.subIndex > 1 ? `B${c.bendIndex + 1}.${c.subIndex}` : `B${c.bendIndex + 1}`,
        `#${c.stockUnitIndex}`,
        c.bendAngleDeg.toFixed(1),
        c.clr.toFixed(2),
        c.extradosArc.toFixed(2),
        c.intradosArc.toFixed(2),
        c.chordLength.toFixed(2),
        c.extradosStartMark.toFixed(2),
        c.extradosEndMark.toFixed(2),
      ]),
      styles: { fontSize: 8.5, cellPadding: 2.5 },
      headStyles: { fillColor: [30, 41, 59] },
    });
  } else {
    autoTable(doc, {
      startY: 18,
      margin: { left: marginX, right: marginX },
      head: [[`Bend #`, `Angle (°)`, `Rotation (°)`, `CLR (${unit})`, `SOB Mark (${unit})`, `EOB Mark (${unit})`, `Die Mark (${unit})`, `Arc Len (${unit})`, `Springback (°)`, `Overbend (°)`]],
      body: result.bends.map((b) => [
        `B${b.index + 1}`,
        b.bendAngleDeg.toFixed(1),
        b.rotationDeg.toFixed(1),
        b.clr.toFixed(2),
        b.sobPosition.toFixed(2),
        b.eobPosition.toFixed(2),
        b.dieMarkPosition.toFixed(2),
        b.arcLength.toFixed(2),
        `+${b.springbackDeg.toFixed(1)}`,
        b.overbendAngleDeg.toFixed(1),
      ]),
      styles: { fontSize: 8.5, cellPadding: 2.5 },
      headStyles: { fillColor: [30, 41, 59] },
    });
  }

  doc.save(`tube-routing-drawing-${input.shape}-${result.bends.length}bends.pdf`);
}

// ============================================================================
// 8. ROLLCAGE & CHASSIS ASSEMBLY — FIT-TO-PAGE 3-VIEW DRAWING & CUT LIST PDF
// ============================================================================

export function exportCageAssemblyPDF(
  input: CageAssemblyInput,
  result: CageAssemblyResult,
  unit: UnitSystem
) {
  const sheetName = unit === 'in' ? 'US Letter' : 'A4';
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: unit === 'in' ? 'letter' : 'a4',
  });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const marginX = 12;

  // Header bar
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 13, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(255, 255, 255);
  doc.text(`FORMMETAL — ${input.projectName.toUpperCase()} (3-VIEW ORTHOGRAPHIC)`, marginX, 8.3);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(`FIT TO ${sheetName.toUpperCase()}`, pageW - marginX, 8.3, { align: 'right' });

  doc.setFont('courier', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `STANDARD: ${input.ruleStandard.toUpperCase()}  |  MEMBERS: ${result.members.length}  |  BENDS: ${result.totalBends}  |  CUT STOCK: ${result.totalCutStockLength.toFixed(1)} ${unit} (${result.totalSticksNeeded} STICKS)`,
    marginX,
    18.5
  );
  doc.text(
    `TOTAL WEIGHT: ${formatMass(result.totalWeightKg, unit)}  |  COPED ENDS: ${result.totalCopedEnds}  |  WELD NODES: ${result.totalWeldNodes}  |  WASTE: ${result.overallWastePct.toFixed(1)}%`,
    marginX,
    22.7
  );

  // Bounds of all 3D points
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const m of result.members) {
    for (const p of m.points3D) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }
  }

  if (isFinite(minX)) {
    const spanX = Math.max(100, maxX - minX);
    const spanY = Math.max(100, maxY - minY);
    const spanZ = Math.max(100, maxZ - minZ);

    const frameX = marginX;
    const frameY = 26;
    const frameW = pageW - marginX * 2;
    const frameH = pageH - frameY - 24;

    const leftW = frameW * 0.62;
    const rightW = frameW - leftW - 5;
    const topH = (frameH - 5) * 0.5;
    const botH = frameH - 5 - topH;

    // Shared uniform scale across all 3 orthographic views
    const sc = Math.min(
      (leftW - 14) / spanX,
      (topH - 14) / spanZ,
      (botH - 14) / spanY,
      (rightW - 14) / spanY
    );

    const drawOrthoBox = (
      title: string,
      bx: number,
      by: number,
      bw: number,
      bh: number,
      uMin: number,
      uSpan: number,
      vMin: number,
      vSpan: number,
      project: (p: { x: number; y: number; z: number }) => { u: number; v: number }
    ) => {
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.25);
      doc.rect(bx, by, bw, bh, 'S');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.2);
      doc.setTextColor(71, 85, 105);
      doc.text(title, bx + 2.8, by + 4.8);

      const drawnW = uSpan * sc;
      const drawnH = vSpan * sc;
      const ox = bx + (bw - drawnW) / 2;
      const oy = by + 4 + (bh - 4 - drawnH) / 2;

      for (const m of result.members) {
        if (m.points3D.length < 2) continue;
        const pts2d = m.points3D.map((p) => {
          const uv = project(p);
          return {
            x: ox + (uv.u - uMin) * sc,
            y: oy + drawnH - (uv.v - vMin) * sc,
          };
        });
        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(Math.max(0.45, Math.min(1.6, m.spec.outerDiameter * sc * 0.9)));
        doc.setLineDashPattern([], 0);
        drawPolyline(doc, pts2d);
      }
    };

    drawOrthoBox('SIDE ELEVATION (X–Z)', frameX, frameY, leftW, topH, minX, spanX, minZ, spanZ, (p) => ({ u: p.x, v: p.z }));
    drawOrthoBox('TOP PLAN (X–Y)', frameX, frameY + topH + 5, leftW, botH, minX, spanX, minY, spanY, (p) => ({ u: p.x, v: p.y }));
    drawOrthoBox('FRONT VIEW (Y–Z)', frameX + leftW + 5, frameY, rightW, frameH, minY, spanY, minZ, spanZ, (p) => ({ u: p.y, v: p.z }));

    const scaleMm = sc / toMm(1, unit);
    drawScaledFooter(
      doc,
      pageW,
      pageH,
      marginX,
      unit,
      scaleMm,
      sheetName,
      toMm(spanX, unit),
      toMm(spanZ, unit)
    );
  }

  // Page 2+: Master Tube Cut List
  doc.addPage(unit === 'in' ? 'letter' : 'a4', 'landscape');
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 13, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(255, 255, 255);
  doc.text(`FORMMETAL — ${input.projectName.toUpperCase()} MASTER CUT LIST`, marginX, 8.3);

  autoTable(doc, {
    startY: 18,
    margin: { left: marginX, right: marginX },
    head: [[`Code`, `Member Name`, `OD × Wall (${unit})`, `Cut Length (${unit})`, `CL Length (${unit})`, `Bends`, `Weight`, `Stock Stick`]],
    body: result.members.map((m) => [
      m.spec.code,
      m.spec.name,
      `${m.spec.outerDiameter} × ${m.spec.wallThickness}`,
      m.cutLength.toFixed(2),
      m.centerlineLength.toFixed(2),
      String(m.bends.length),
      formatMass(m.weightKg, unit),
      m.assignedStickId ?? '—',
    ]),
    styles: { fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: [30, 41, 59] },
  });

  const slug = input.projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'rollcage';
  doc.save(`${slug}-3view-drawing.pdf`);
}

// ============================================================================
// 9. TOOL MAKING & DIES — FIT-TO-PAGE BLUEPRINT + BOM + MACHINING OPS PDF
// ============================================================================

async function rasterizeSvgToPngDataUrl(
  svgString: string,
  targetWidthPx = 2200
): Promise<{ dataUrl: string; width: number; height: number } | null> {
  return new Promise((resolve) => {
    try {
      const vbMatch = svgString.match(/viewBox="([^"]+)"/);
      let aspect = 16 / 10;
      if (vbMatch) {
        const parts = vbMatch[1].trim().split(/[\s,]+/).map(Number);
        if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
          aspect = parts[2] / parts[3];
        }
      }
      const w = targetWidthPx;
      const h = Math.max(400, Math.round(w / aspect));
      const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            URL.revokeObjectURL(url);
            resolve(null);
            return;
          }
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/png');
          URL.revokeObjectURL(url);
          resolve({ dataUrl, width: w, height: h });
        } catch {
          URL.revokeObjectURL(url);
          resolve(null);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      img.src = url;
    } catch {
      resolve(null);
    }
  });
}

export async function exportToolMakingPDF(
  input: ToolMakingInput,
  result: ToolMakingResult,
  unit: UnitSystem
) {
  const sheetName = unit === 'in' ? 'US Letter' : 'A4';
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: unit === 'in' ? 'letter' : 'a4',
  });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const marginX = 12;

  const toolTitle = input.toolId.replace(/-/g, ' ').toUpperCase();

  // Page 1: Blueprint Drawing
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 13, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(255, 255, 255);
  doc.text(`FORMMETAL TOOL MAKING — ${toolTitle} BLUEPRINT`, marginX, 8.3);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(`FIT TO ${sheetName.toUpperCase()}`, pageW - marginX, 8.3, { align: 'right' });

  doc.setFont('courier', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `FINISHED MASS: ${formatMass(result.totalFinishedMassKg, unit)}  |  RAW STOCK: ${formatMass(result.totalRawStockMassKg, unit)}  |  BOM ITEMS: ${result.bom.length}  |  OPS: ${result.machiningOps.length}`,
    marginX,
    18.5
  );
  doc.text(
    `WORKING STEEL HEAT TREAT: ${result.heatTreatJaw.targetHrc} (${result.heatTreatJaw.quenchMedium})  |  HOUSING: ${result.heatTreatHousing.targetHrc}`,
    marginX,
    22.7
  );

  const svgStr = buildToolMakingBlueprintSVGString(input, result, unit);
  const rendered = await rasterizeSvgToPngDataUrl(svgStr, 2200);

  const frameX = marginX;
  const frameY = 26;
  const frameW = pageW - marginX * 2;
  const frameH = pageH - frameY - 14;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  doc.rect(frameX, frameY, frameW, frameH, 'S');

  if (rendered) {
    const imgAspect = rendered.width / rendered.height;
    let drawW = frameW - 4;
    let drawH = drawW / imgAspect;
    if (drawH > frameH - 4) {
      drawH = frameH - 4;
      drawW = drawH * imgAspect;
    }
    const imgX = frameX + (frameW - drawW) / 2;
    const imgY = frameY + (frameH - drawH) / 2;
    doc.addImage(rendered.dataUrl, 'PNG', imgX, imgY, drawW, drawH);
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Scaled proportionally to fit ${sheetName} paper. Follow printed callouts & BOM tolerances for CNC/manual machining.`,
    marginX,
    pageH - 6
  );

  // Page 2: Bill of Materials & Machining Operations
  doc.addPage(unit === 'in' ? 'letter' : 'a4', 'landscape');
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 13, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(255, 255, 255);
  doc.text(`FORMMETAL TOOL MAKING — ${toolTitle} BOM & MACHINING PLAN`, marginX, 8.3);

  autoTable(doc, {
    startY: 18,
    margin: { left: marginX, right: marginX },
    head: [['#', 'Part Name', 'Qty', 'Material', 'Raw Stock', 'Finished Size', 'Tolerance', 'Notes']],
    body: result.bom.map((item) => [
      String(item.itemNo),
      item.partName,
      String(item.qty),
      item.material,
      item.rawStockSize,
      item.finishedSize,
      item.toleranceSpec,
      item.notes,
    ]),
    styles: { fontSize: 7.5, cellPadding: 2 },
    headStyles: { fillColor: [30, 41, 59] },
  });

  const afterBomY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 90;

  // Broaching Pass-by-Pass Shim Schedule if present
  let nextTableY = afterBomY + 8;
  if (result.broachSummary && result.broachSummary.passes.length > 0) {
    autoTable(doc, {
      startY: nextTableY,
      margin: { left: marginX, right: marginX },
      head: [['Pass', 'Stage', 'Shim Added', 'Shim Stack', 'Cut / Pass', `Caliper Check (${unit})`, 'Est. Force']],
      body: result.broachSummary.passes.map((p) => [
        `#${p.passNumber}`,
        p.label,
        p.shimAdded === 0 ? '—' : `+${p.shimAdded} ${unit}`,
        p.shimStackLabel,
        `${p.cutDepthThisPass} ${unit}`,
        `${p.caliperCheckDim} ${unit}`,
        `${p.passForceKN} kN (${p.passForceTons}T)`,
      ]),
      styles: { fontSize: 7.5, cellPadding: 2 },
      headStyles: { fillColor: [180, 83, 9] },
    });
    nextTableY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? nextTableY + 40) + 8;
  }

  autoTable(doc, {
    startY: nextTableY,
    margin: { left: marginX, right: marginX },
    head: [['Op', 'Operation', 'Machine', 'Workholding', 'Datum / Tolerance', 'Instruction']],
    body: result.machiningOps.map((op) => [
      op.opNumber,
      op.operation,
      op.machine,
      op.workholding,
      op.datumAndTolerance,
      op.instruction,
    ]),
    styles: { fontSize: 7.5, cellPadding: 2 },
    headStyles: { fillColor: [37, 99, 235] },
  });

  // Heat-treatment recipe table
  const afterOpsY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 150;
  autoTable(doc, {
    startY: afterOpsY + 8,
    margin: { left: marginX, right: marginX },
    head: [['Component', 'Alloy', 'Target HRC', 'Preheat', 'Austenitize', 'Quench', 'Temper Schedule']],
    body: [
      [
        'Working Die / Jaw',
        result.heatTreatJaw.alloyName,
        result.heatTreatJaw.targetHrc,
        result.heatTreatJaw.preheatC,
        result.heatTreatJaw.austenitizeC,
        result.heatTreatJaw.quenchMedium,
        result.heatTreatJaw.temperSchedule,
      ],
      [
        'Housing / Frame',
        result.heatTreatHousing.alloyName,
        result.heatTreatHousing.targetHrc,
        result.heatTreatHousing.preheatC,
        result.heatTreatHousing.austenitizeC,
        result.heatTreatHousing.quenchMedium,
        result.heatTreatHousing.temperSchedule,
      ],
    ],
    styles: { fontSize: 7.4, cellPadding: 2 },
    headStyles: { fillColor: [15, 23, 42] },
  });

  doc.save(`formmetal-toolmaking-${input.toolId}-shop-sheet.pdf`);
}

// ============================================================================
// 10. ROLLCAGE & CHASSIS STEP-BY-STEP ASSEMBLY WORKBOOK PDF
// ============================================================================

export async function exportCageWorkbookPDF(
  input: CageAssemblyInput,
  result: CageAssemblyResult,
  unit: UnitSystem
) {
  const isImp = unit === 'in';
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: isImp ? 'letter' : 'a4',
  });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const marginX = 12;
  const contentW = pageW - marginX * 2;

  // Page 1: Cover Summary + Stock Stick Nesting
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 15, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text(`FORMMETAL — ${input.projectName.toUpperCase()} BUILD WORKBOOK`, marginX, 9.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(`${input.ruleStandard.toUpperCase()} · ${isImp ? 'IMPERIAL (in / lb)' : 'METRIC (mm / kg)'}`, pageW - marginX, 9.5, { align: 'right' });

  doc.setFont('courier', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `MEMBERS: ${result.members.length}  |  BENDS: ${result.totalBends}  |  CUT STOCK: ${result.totalCutStockLength.toFixed(1)} ${unit} (${result.totalSticksNeeded} STICKS)  |  TOTAL WEIGHT: ${formatMass(result.totalWeightKg, unit, 1)}  |  WASTE: ${result.overallWastePct.toFixed(1)}%`,
    marginX,
    21
  );

  // Stock Stick Nesting Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Stock Stick Cutting & Nesting Plan', marginX, 28);

  autoTable(doc, {
    startY: 30,
    margin: { left: marginX, right: marginX },
    head: [['Stick ID', `Section (${unit})`, 'Material', `Used / Stock (${unit})`, `Drop (${unit})`, 'Waste %', 'Cut Sequence']],
    body: result.sticks.map((st) => [
      st.stickId,
      `${st.outerDiameter.toFixed(2)} × ${st.wallThickness.toFixed(2)}`,
      st.materialName,
      `${st.usedLength.toFixed(1)} / ${st.stockLength.toFixed(0)}`,
      st.remainingDrop.toFixed(1),
      `${st.wastePct.toFixed(1)}%`,
      st.cuts.map((c) => `${c.memberCode} (${c.cutLength.toFixed(0)})`).join(', '),
    ]),
    styles: { fontSize: 7.8, cellPadding: 2.2 },
    headStyles: { fillColor: [30, 41, 59] },
  });

  // Step-by-Step Assembly Pages
  for (const step of result.steps) {
    doc.addPage(isImp ? 'letter' : 'a4', 'landscape');

    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageW, 14, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(255, 255, 255);
    doc.text(
      `STEP ${String(step.stepNumber).padStart(2, '0')} — ${step.title.toUpperCase()}`,
      marginX,
      9
    );
    doc.setFont('courier', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `[ ] TACKED & VERIFIED  |  +${formatMass(step.stepWeightKg, unit, 1)} (CUMULATIVE ${formatMass(step.cumulativeWeightKg, unit, 1)})`,
      pageW - marginX,
      9,
      { align: 'right' }
    );

    // Left panel: Isometric step SVG rasterized cleanly
    const svg = buildStepIsometricSvgString(result, step, 560, 320);
    const img = await rasterizeSvgToPngDataUrl(svg, 1120);
    const diagW = 92;
    const diagH = 54;
    const diagX = marginX;
    const diagY = 19;

    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.25);
    doc.rect(diagX, diagY, diagW, diagH, 'S');
    if (img) {
      doc.addImage(img.dataUrl, 'PNG', diagX + 1, diagY + 1, diagW - 2, diagH - 2);
    }

    // Tack & Weld notes to the right of the diagram
    const noteX = diagX + diagW + 5;
    const noteW = contentW - diagW - 5;

    doc.setFillColor(239, 246, 255);
    doc.setDrawColor(191, 219, 254);
    doc.roundedRect(noteX, diagY, noteW, 25, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(30, 58, 138);
    doc.text('TACK SEQUENCE:', noteX + 3, diagY + 5.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    const tackLines = doc.splitTextToSize(step.tackNote, noteW - 6) as string[];
    tackLines.slice(0, 4).forEach((ln, i) => doc.text(ln, noteX + 3, diagY + 10.5 + i * 3.8));

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(noteX, diagY + 29, noteW, 25, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `WELD CHECK (${step.weldNodes.join(', ') || 'FRAME'}):`,
      noteX + 3,
      diagY + 34.5
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(51, 65, 85);
    const weldLines = doc.splitTextToSize(step.weldNote, noteW - 6) as string[];
    weldLines.slice(0, 4).forEach((ln, i) => doc.text(ln, noteX + 3, diagY + 39.5 + i * 3.8));

    // Step Member Table below diagram & notes
    autoTable(doc, {
      startY: diagY + diagH + 6,
      margin: { left: marginX, right: marginX },
      head: [['ID', 'Tube & Stick', `Cut Len (${unit})`, 'Bend Schedule (Pull / SOB)', 'Coping & Clocking']],
      body: step.members.map((m) => {
        const bendTxt =
          m.bends.length > 0
            ? m.bends
                .map(
                  (b, i) =>
                    `B${i + 1}: ${b.bendAngleDeg.toFixed(1)}° (Pull ${b.overbendAngleDeg.toFixed(1)}° · SOB ${b.sobPosition.toFixed(1)})`
                )
                .join('\n')
            : 'Straight — no bends';
        const copeTxt = [
          m.startCope
            ? `Start: ${m.startCope.targetMemberCode} @ ${m.startCope.intersectionAngleDeg.toFixed(1)}°`
            : m.startPlateMiter
              ? `Start: Plate Miter ${m.startPlateMiter.miterAngleDeg.toFixed(1)}°`
              : 'Start: Square',
          m.endCope
            ? `End: ${m.endCope.targetMemberCode} @ ${m.endCope.intersectionAngleDeg.toFixed(1)}°`
            : m.endPlateMiter
              ? `End: Plate Miter ${m.endPlateMiter.miterAngleDeg.toFixed(1)}°`
              : 'End: Square',
          (m.startCope || m.startPlateMiter) &&
          (m.endCope || m.endPlateMiter) &&
          m.spec.kind === 'straight'
            ? `Twist: ${m.endBRotationDeg.toFixed(1)}°`
            : '',
        ]
          .filter(Boolean)
          .join(' · ');

        return [
          m.spec.code,
          `${m.spec.name}\n${m.spec.outerDiameter.toFixed(2)}×${m.spec.wallThickness.toFixed(2)} ${unit} · Stick ${m.assignedStickId ?? '-'}`,
          m.cutLength.toFixed(1),
          bendTxt,
          copeTxt,
        ];
      }),
      styles: { fontSize: 7.6, cellPadding: 2.1 },
      headStyles: { fillColor: [30, 41, 59] },
    });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `${input.projectName} — FormMetal Build Workbook`,
      marginX,
      pageH - 6
    );
  }

  const slug = input.projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'rollcage';
  doc.save(`${slug}-build-workbook.pdf`);
}

// ============================================================================
// 11. NESTED FLAT PART 1:1 TILED TEMPLATE PDF
// ============================================================================

export function exportNestedPartTemplatePDF(
  part: SheetNestPart,
  unit: UnitSystem,
  mode: TemplatePdfMode = '1to1'
) {
  const wMm = Math.max(10, part.widthMm);
  const hMm = Math.max(10, part.heightMm);
  const padMm = 4;
  const slug = part.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 36) || 'nested-part';

  generateTemplatePDF({
    filename: `${slug}-${mode === 'fit-page' ? 'fit-page' : '1to1-template'}.pdf`,
    title: `1:1 FLAT PART TEMPLATE — ${part.name.toUpperCase()}`,
    unit,
    mode,
    specLines: [
      `PART: ${part.name} (${part.sourceTool})  |  BOUNDS: ${wMm.toFixed(1)} × ${hMm.toFixed(1)} mm  |  THICK: ${part.thicknessMm.toFixed(2)} mm`,
      `MATERIAL: ${part.materialLabel}  |  QTY: ${part.qty}  |  HOLES: ${part.holes.length}  |  BEND LINES: ${part.bendLines.length}`,
    ],
    contentWidthMm: wMm + padMm * 2,
    contentHeightMm: hMm + padMm * 2,
    drawContent: (doc, originX, originY, scale) => {
      const ox = originX + padMm * scale;
      const oy = originY + padMm * scale;
      const toPdf = (p: { x: number; y: number }) => ({
        x: ox + p.x * scale,
        y: oy + (hMm - p.y) * scale,
      });

      if (part.outerOutline.length >= 3) {
        doc.setFillColor(241, 245, 249);
        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(0.5);
        doc.setLineDashPattern([], 0);
        drawPolygon(doc, part.outerOutline.map(toPdf), 'FD');
      } else {
        doc.setFillColor(241, 245, 249);
        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(0.5);
        doc.rect(ox, oy, wMm * scale, hMm * scale, 'FD');
      }

      if (part.bendLines.length > 0) {
        doc.setDrawColor(37, 99, 235);
        doc.setLineWidth(0.45);
        doc.setLineDashPattern([3.5, 1.8], 0);
        part.bendLines.forEach((b) => {
          const p1 = toPdf(b.from);
          const p2 = toPdf(b.to);
          doc.line(p1.x, p1.y, p2.x, p2.y);
        });
        doc.setLineDashPattern([], 0);
      }

      part.holes.forEach((h) => {
        const c = toPdf({ x: h.x, y: h.y });
        const r = Math.max(0.5, h.diaMm * 0.5) * scale;
        const cr = Math.min(r * 0.75, 3 * scale);
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(0.45);
        doc.circle(c.x, c.y, r, 'FD');
        doc.setDrawColor(220, 38, 38);
        doc.setLineWidth(0.25);
        doc.line(c.x - cr, c.y, c.x + cr, c.y);
        doc.line(c.x, c.y - cr, c.x, c.y + cr);
      });
    },
  });
}



