// ============================================================================
// MULTI-PART 2D SHEET NESTING EXPORTERS (COMBINED CNC DXF & LAYOUT PDF)
// ============================================================================

import { jsPDF } from 'jspdf';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from './engineeringRefMath';
import { SheetNestConfig } from './workshopBridge';
import { SheetNestingResult } from './sheetNestingMath';
import { CAM_DXF_LAYER_NAMES, NESTING_CAM_DXF_HEADER_LAYERS } from './dxfLayers';
import { buildAiBytesFromDxfString, triggerAiDownload } from './vectorAiExporter';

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

export function buildSheetNestDXFString(
  config: SheetNestConfig,
  result: SheetNestingResult,
  onlySheetIndex?: number
): string {
  let entities = '';
  const sheetW = config.sheetWidthMm;
  const sheetH = config.sheetHeightMm;
  const compMode = result.kerfCompensationMode;
  const targetSheets = onlySheetIndex
    ? result.sheets.filter((s) => s.sheetIndex === onlySheetIndex)
    : result.sheets;

  targetSheets.forEach((sheet, idx) => {
    const offsetX = onlySheetIndex ? 0 : idx * (sheetW + 150);

    // Outer raw sheet perimeter (dimension / stock boundary reference)
    entities += dxfClosedPolyline(
      [
        { x: offsetX, y: 0 },
        { x: offsetX + sheetW, y: 0 },
        { x: offsetX + sheetW, y: sheetH },
        { x: offsetX, y: sheetH },
      ],
      CAM_DXF_LAYER_NAMES.DIMENSIONS
    );

    const compLabel =
      compMode === 'centerline-offset'
        ? `KERF COMP +${(config.kerfMm / 2).toFixed(2)}mm TOOLPATH`
        : `CONTROLLER G41/G42 (NOMINAL)`;

    entities += dxfText(
      offsetX + 10,
      sheetH + 18,
      16,
      `SHEET #${sheet.sheetIndex} (${sheetW}x${sheetH}mm · ${sheet.utilizationPct}% USED · ${compLabel} · ${sheet.pierceCount} PIERCES · ${(sheet.cutLengthMm / 1000).toFixed(2)}m CUT)`,
      CAM_DXF_LAYER_NAMES.TEXT
    );

    for (const part of sheet.placedParts) {
      const cutPoly = (
        part.compensatedOutline.length >= 3 ? part.compensatedOutline : part.outerOutline
      ).map((p) => ({
        x: p.x + offsetX,
        y: p.y,
      }));
      entities += dxfClosedPolyline(cutPoly, CAM_DXF_LAYER_NAMES.GEOMETRY);

      // When toolpath kerf compensation is baked into 0_GEOMETRY, also emit nominal reference silhouette
      if (compMode === 'centerline-offset' && config.kerfMm > 0) {
        const nomPoly = part.outerOutline.map((p) => ({
          x: p.x + offsetX,
          y: p.y,
        }));
        entities += dxfClosedPolyline(nomPoly, CAM_DXF_LAYER_NAMES.NOMINAL_REF);
      }

      for (const h of part.holes) {
        const cutDia = compMode === 'centerline-offset' ? h.compensatedDiaMm : h.diaMm;
        entities += dxfCircle(h.x + offsetX, h.y, cutDia / 2, CAM_DXF_LAYER_NAMES.GEOMETRY);
        if (compMode === 'centerline-offset' && config.kerfMm > 0) {
          entities += dxfCircle(h.x + offsetX, h.y, h.diaMm / 2, CAM_DXF_LAYER_NAMES.NOMINAL_REF);
        }
      }

      for (const li of part.leadIns) {
        entities += dxfLine(
          li.from.x + offsetX,
          li.from.y,
          li.to.x + offsetX,
          li.to.y,
          CAM_DXF_LAYER_NAMES.LEAD_INS
        );
      }

      for (const b of part.bendLines) {
        entities += dxfLine(
          b.from.x + offsetX,
          b.from.y,
          b.to.x + offsetX,
          b.to.y,
          CAM_DXF_LAYER_NAMES.CENTERLINES
        );
      }

      entities += dxfText(
        offsetX + part.x + 6,
        part.y + Math.max(6, part.placedHeightMm * 0.45),
        Math.max(4, Math.min(10, Math.min(part.placedWidthMm, part.placedHeightMm) * 0.14)),
        `${part.name} #${part.instanceIndex}`,
        CAM_DXF_LAYER_NAMES.TEXT
      );
    }
  });

  return (
    dxfHeader(NESTING_CAM_DXF_HEADER_LAYERS) +
    entities +
    `0\nENDSEC\n0\nEOF\n`
  );
}

export function buildSheetNestAIBytes(
  config: SheetNestConfig,
  result: SheetNestingResult,
  onlySheetIndex?: number
): Uint8Array {
  const dxf = buildSheetNestDXFString(config, result, onlySheetIndex);
  return buildAiBytesFromDxfString(
    dxf,
    'mm',
    `FormMet Sheet Nesting (${config.sheetWidthMm}x${config.sheetHeightMm}mm)`
  );
}

export function exportSheetNestDXF(
  config: SheetNestConfig,
  result: SheetNestingResult,
  onlySheetIndex?: number
): void {
  const dxf = buildSheetNestDXFString(config, result, onlySheetIndex);
  const suffix = onlySheetIndex ? `-Sheet${onlySheetIndex}` : '-AllSheets';
  downloadTextFile(
    `FormMetal-Nested-Sheet-${config.sheetWidthMm}x${config.sheetHeightMm}${suffix}.dxf`,
    dxf
  );
}

export function exportSheetNestAI(
  config: SheetNestConfig,
  result: SheetNestingResult,
  onlySheetIndex?: number
): void {
  const bytes = buildSheetNestAIBytes(config, result, onlySheetIndex);
  const suffix = onlySheetIndex ? `-Sheet${onlySheetIndex}` : '-AllSheets';
  triggerAiDownload(
    `FormMetal-Nested-Sheet-${config.sheetWidthMm}x${config.sheetHeightMm}${suffix}.ai`,
    bytes
  );
}

export function buildSheetNestPdf(
  config: SheetNestConfig,
  result: SheetNestingResult,
  unit: UnitSystem
): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const sheetW = config.sheetWidthMm;
  const sheetH = config.sheetHeightMm;
  const compLabel =
    result.kerfCompensationMode === 'centerline-offset'
      ? `Toolpath +${(config.kerfMm / 2).toFixed(2)}mm`
      : 'Controller G41/G42';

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
    doc.setFontSize(8.2);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `Sheet: ${fmtLen(sheetW, unit, 0, 1)} × ${fmtLen(sheetH, unit, 0, 1)} · ${config.materialLabel} · Kerf ${config.kerfMm}mm (${compLabel}) · Yield ${sheet.utilizationPct}%`,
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
      const pts = part.compensatedOutline.length >= 3 ? part.compensatedOutline : part.outerOutline;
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
        const dia = result.kerfCompensationMode === 'centerline-offset' ? h.compensatedDiaMm : h.diaMm;
        doc.circle(
          mapX + h.x * sc,
          mapY + (sheetH - h.y) * sc,
          Math.max(0.4, (dia / 2) * sc),
          'S'
        );
      }
      doc.setDrawColor(192, 38, 211);
      for (const li of part.leadIns) {
        doc.line(
          mapX + li.from.x * sc,
          mapY + (sheetH - li.from.y) * sc,
          mapX + li.to.x * sc,
          mapY + (sheetH - li.to.y) * sc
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
      if (y > 245) return;
      doc.text(`${count}× ${name.slice(0, 34)}`, colX, y);
      y += 4.8;
    });

    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.text(`Sheet #${sheet.sheetIndex} & Job CAM Stats:`, colX, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.text(`Sheet Pierces: ${sheet.pierceCount}`, colX, y);
    y += 4.5;
    doc.text(`Sheet Cut Path: ${(sheet.cutLengthMm / 1000).toFixed(2)} m`, colX, y);
    y += 4.5;
    doc.text(`Total Sheets: ${result.totalSheetsNeeded}`, colX, y);
    y += 4.5;
    doc.text(`Total Parts: ${result.totalPartsPlaced}`, colX, y);
    y += 4.5;
    doc.text(`Net Mass: ${result.totalNetMassKg} kg`, colX, y);
    y += 4.5;
    doc.text(`Overall Yield: ${result.overallUtilizationPct}%`, colX, y);
    y += 4.5;
    doc.text(`Total Cut: ${(result.totalCutLengthMm / 1000).toFixed(2)} m`, colX, y);
    y += 4.5;
    doc.text(`Run Time @ ${result.cuttingSpeedMmMin}mm/m: ${result.estimatedCutMinutes} min`, colX, y);
  });

  return doc;
}

export function exportSheetNestPDF(
  config: SheetNestConfig,
  result: SheetNestingResult,
  unit: UnitSystem
): void {
  const doc = buildSheetNestPdf(config, result, unit);
  doc.save(`FormMetal-Sheet-Nest-${config.sheetWidthMm}x${config.sheetHeightMm}.pdf`);
}
