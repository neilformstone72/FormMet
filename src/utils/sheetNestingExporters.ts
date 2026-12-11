// ============================================================================
// MULTI-PART 2D SHEET NESTING EXPORTERS (COMBINED CNC DXF & LAYOUT PDF)
// ============================================================================

import { jsPDF } from 'jspdf';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from './engineeringRefMath';
import { SheetNestConfig } from './workshopBridge';
import { SheetNestingResult } from './sheetNestingMath';

function downloadTextFile(filename: string, content: string, mime = 'application/dxf') {
  const blob = new Blob([content], { type: `${mime};charset=utf-8;` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function dxfHeader(layers: Array<{ name: string; color: number }>): string {
  const layerEntries = layers
    .map(
      (l) =>
        `0\nLAYER\n2\n${l.name}\n70\n0\n62\n${l.color}\n6\nCONTINUOUS\n`
    )
    .join('');
  return (
    `0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n` +
    `0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLAYER\n70\n${layers.length}\n` +
    layerEntries +
    `0\nENDTAB\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n`
  );
}

function dxfClosedPolyline(pts: Array<{ x: number; y: number }>, layer: string): string {
  if (pts.length < 2) return '';
  let out = `0\nPOLYLINE\n8\n${layer}\n66\n1\n70\n1\n`;
  for (const p of pts) {
    out += `0\nVERTEX\n8\n${layer}\n10\n${p.x.toFixed(3)}\n20\n${p.y.toFixed(3)}\n30\n0.0\n`;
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

function dxfText(x: number, y: number, height: number, text: string, layer: string): string {
  return `0\nTEXT\n8\n${layer}\n10\n${x.toFixed(3)}\n20\n${y.toFixed(3)}\n30\n0.0\n40\n${height.toFixed(2)}\n1\n${text}\n`;
}

export function exportSheetNestDXF(
  config: SheetNestConfig,
  result: SheetNestingResult,
  onlySheetIndex?: number
): void {
  let entities = '';
  const sheetW = config.sheetWidthMm;
  const sheetH = config.sheetHeightMm;
  const targetSheets = onlySheetIndex
    ? result.sheets.filter((s) => s.sheetIndex === onlySheetIndex)
    : result.sheets;

  targetSheets.forEach((sheet, idx) => {
    const offsetX = onlySheetIndex ? 0 : idx * (sheetW + 150);

    // Outer raw sheet perimeter
    entities += dxfClosedPolyline(
      [
        { x: offsetX, y: 0 },
        { x: offsetX + sheetW, y: 0 },
        { x: offsetX + sheetW, y: sheetH },
        { x: offsetX, y: sheetH },
      ],
      'SHEET_BORDER'
    );
    entities += dxfText(
      offsetX + 10,
      sheetH + 18,
      18,
      `SHEET #${sheet.sheetIndex} (${sheetW}x${sheetH}mm - ${sheet.utilizationPct}% USED)`,
      'PART_LABELS'
    );

    for (const part of sheet.placedParts) {
      const shiftedOutline = part.outerOutline.map((p) => ({
        x: p.x + offsetX,
        y: p.y,
      }));
      entities += dxfClosedPolyline(shiftedOutline, 'CUT_OUTER');

      for (const h of part.holes) {
        entities += dxfCircle(h.x + offsetX, h.y, h.diaMm / 2, 'CUT_HOLES');
      }

      for (const b of part.bendLines) {
        entities += dxfLine(
          b.from.x + offsetX,
          b.from.y,
          b.to.x + offsetX,
          b.to.y,
          'BEND_LINES'
        );
      }

      entities += dxfText(
        offsetX + part.x + 6,
        part.y + Math.max(6, part.placedHeightMm * 0.45),
        Math.max(4, Math.min(10, Math.min(part.placedWidthMm, part.placedHeightMm) * 0.14)),
        `${part.name} #${part.instanceIndex}`,
        'PART_LABELS'
      );
    }
  });

  const dxf =
    dxfHeader([
      { name: 'CUT_OUTER', color: 7 },
      { name: 'CUT_HOLES', color: 1 },
      { name: 'BEND_LINES', color: 3 },
      { name: 'SHEET_BORDER', color: 8 },
      { name: 'PART_LABELS', color: 5 },
    ]) +
    entities +
    `0\nENDSEC\n0\nEOF\n`;

  const suffix = onlySheetIndex ? `-Sheet${onlySheetIndex}` : '-AllSheets';
  downloadTextFile(
    `FormMetal-Nested-Sheet-${config.sheetWidthMm}x${config.sheetHeightMm}${suffix}.dxf`,
    dxf
  );
}

export function exportSheetNestPDF(
  config: SheetNestConfig,
  result: SheetNestingResult,
  unit: UnitSystem
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const sheetW = config.sheetWidthMm;
  const sheetH = config.sheetHeightMm;

  result.sheets.forEach((sheet, idx) => {
    if (idx > 0) doc.addPage();

    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 210, 22, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text(
      `FormMetal Multi-Part Sheet Nesting — Sheet #${sheet.sheetIndex} of ${result.sheets.length}`,
      14,
      10
    );
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `Sheet: ${fmtLen(sheetW, unit, 0, 1)} × ${fmtLen(sheetH, unit, 0, 1)} · Material: ${config.materialLabel} · Kerf: ${config.kerfMm}mm · Utilization: ${sheet.utilizationPct}%`,
      14,
      17
    );

    // Draw scaled sheet map
    const mapX = 14;
    const mapY = 30;
    const mapMaxW = 115;
    const mapMaxH = 195;
    const sc = Math.min(mapMaxW / sheetW, mapMaxH / sheetH);
    const drawW = sheetW * sc;
    const drawH = sheetH * sc;

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.5);
    doc.rect(mapX, mapY, drawW, drawH, 'FD');

    // Edge margin inner box
    const mSc = config.edgeMarginMm * sc;
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.2);
    doc.rect(mapX + mSc, mapY + mSc, Math.max(1, drawW - mSc * 2), Math.max(1, drawH - mSc * 2), 'S');

    // Draw placed parts
    for (const part of sheet.placedParts) {
      const pts = part.outerOutline;
      if (pts.length >= 2) {
        doc.setDrawColor(30, 64, 175);
        doc.setLineWidth(0.35);
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % pts.length];
          doc.line(
            mapX + a.x * sc,
            mapY + (sheetH - a.y) * sc,
            mapX + b.x * sc,
            mapY + (sheetH - b.y) * sc
          );
        }
      }
      doc.setDrawColor(220, 38, 38);
      for (const h of part.holes) {
        doc.circle(
          mapX + h.x * sc,
          mapY + (sheetH - h.y) * sc,
          Math.max(0.4, (h.diaMm / 2) * sc),
          'S'
        );
      }
      doc.setDrawColor(217, 119, 6);
      for (const b of part.bendLines) {
        doc.line(
          mapX + b.from.x * sc,
          mapY + (sheetH - b.from.y) * sc,
          mapX + b.to.x * sc,
          mapY + (sheetH - b.to.y) * sc
        );
      }
    }

    // Right column part summary table
    const colX = mapX + drawW + 8;
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.text(`Placed Parts (${sheet.placedParts.length})`, colX, 34);

    let y = 41;
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    const grouped = new Map<string, number>();
    for (const p of sheet.placedParts) {
      grouped.set(p.name, (grouped.get(p.name) ?? 0) + 1);
    }
    Array.from(grouped.entries()).forEach(([name, count]) => {
      if (y > 265) return;
      doc.text(`${count}× ${name.slice(0, 34)}`, colX, y);
      y += 5;
    });

    y += 6;
    doc.setFont('helvetica', 'bold');
    doc.text(`Overall Job Stats:`, colX, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.text(`Total Sheets: ${result.totalSheetsNeeded}`, colX, y);
    y += 4.5;
    doc.text(`Total Parts: ${result.totalPartsPlaced}`, colX, y);
    y += 4.5;
    doc.text(`Net Mass: ${result.totalNetMassKg} kg`, colX, y);
    y += 4.5;
    doc.text(`Yield: ${result.overallUtilizationPct}%`, colX, y);
  });

  doc.save(`FormMetal-Sheet-Nest-${config.sheetWidthMm}x${config.sheetHeightMm}.pdf`);
}
