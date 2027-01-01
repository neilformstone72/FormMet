import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  ESCORT_MK2_DATUM_TABLE,
  ESCORT_MK2_MAGNUM_PANELS,
  ESCORT_MK2_SECTION_44_9,
  getEscortMk2JigCheckDiagonals,
  getEscortMk2StrutTowerGeometry,
} from '../data/escortMk2ChassisData';

/**
 * Generates an A4 printable Ford Escort Mk2 ('75+) Shell & Jig Measurement Reference PDF.
 * Dimensions strictly follow Ford Workshop Manual Section 44-9 (Nov 1974), paired with
 * Magnum Classic Ford Replacement Panels Vol. 1 part numbers.
 */
export function buildEscortMk2JigCheckPDF(): jsPDF {
  const s = ESCORT_MK2_SECTION_44_9;
  const strut = getEscortMk2StrutTowerGeometry();
  const diagonals = getEscortMk2JigCheckDiagonals();

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth(); // 210 mm
  const margin = 12;

  // Header band
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('FORMMETAL — ESCORT Mk2 SHELL & JIG CHECK SHEET', margin, 10);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(`${s.sourceTitle}  ·  Magnum Classic Ford Panels Vol. 1`, margin, 16.5);
  doc.setFont('courier', 'normal');
  doc.setFontSize(7.5);
  doc.text(`DATE: ${new Date().toISOString().slice(0, 10)}  |  UNITS: MM`, pageW - margin, 10, {
    align: 'right',
  });
  doc.text('SHELL ID: ________________', pageW - margin, 16.5, { align: 'right' });

  let y = 30;

  // Vector schematic box: Plan view (left) + Section A-A strut geometry (right)
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, y, pageW - margin * 2, 54, 1.5, 1.5, 'FD');

  // Plan schematic ("Seen from below" simplified datum rails)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(30, 41, 59);
  doc.text('PLAN DATUM SCHEMATIC (NOT TO SCALE)', margin + 4, y + 6);

  const px0 = margin + 12;
  const pxEnd = margin + 114;
  const pMidY = y + 30;
  // Centerline
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.2);
  doc.setLineDashPattern([1.5, 1.5], 0);
  doc.line(px0 - 4, pMidY, pxEnd + 4, pMidY);
  doc.setLineDashPattern([], 0);

  // Left & right longitudinal rail polylines
  doc.setDrawColor(2, 132, 199);
  doc.setLineWidth(0.8);
  for (const sign of [-1, 1]) {
    doc.line(px0, pMidY + sign * 8, px0 + 30, pMidY + sign * 8);
    doc.line(px0 + 30, pMidY + sign * 8, px0 + 44, pMidY + sign * 13);
    doc.line(px0 + 44, pMidY + sign * 13, px0 + 70, pMidY + sign * 13);
    doc.line(px0 + 70, pMidY + sign * 13, px0 + 82, pMidY + sign * 10.5);
    doc.line(px0 + 82, pMidY + sign * 10.5, pxEnd, pMidY + sign * 10.5);
  }
  // Datum markers
  doc.setFillColor(217, 119, 6);
  for (const [dx, dy] of [
    [px0, pMidY - 8],
    [px0, pMidY + 8],
    [px0 + 70, pMidY - 13],
    [px0 + 70, pMidY + 13],
    [pxEnd, pMidY - 10.5],
    [pxEnd, pMidY + 10.5],
  ]) {
    doc.circle(dx, dy, 1.1, 'F');
  }
  doc.setFont('courier', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(15, 23, 42);
  doc.text('615.4 / 654.4', px0 - 3, pMidY + 18);
  doc.text('1029.6 ±2.5', px0 + 61, pMidY - 15.5);
  doc.text('862.0 ±2.5', pxEnd - 12, pMidY + 16);
  doc.text('2248.25 ±3.5*', px0 + 25, pMidY + 21);
  doc.text('1154.95 ±2.5*', px0 + 76, pMidY + 21);

  // Section A-A (Strut Tower Geometry) on right
  const sxMid = pageW - margin - 34;
  const syBase = y + 44;
  const syTop = y + 14;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(30, 41, 59);
  doc.text('SECTION A-A (STRUTS)', sxMid - 18, y + 6);

  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.25);
  doc.line(sxMid - 28, syBase, sxMid + 28, syBase); // Datum O line
  doc.setDrawColor(8, 145, 178);
  doc.setLineWidth(0.8);
  doc.line(sxMid - 20, syBase, sxMid - 15, syTop);
  doc.line(sxMid + 20, syBase, sxMid + 15, syTop);
  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(0.4);
  doc.line(sxMid - 15, syTop, sxMid + 15, syTop);
  doc.setFont('courier', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(15, 23, 42);
  doc.text(`${strut.topWidthMm.toFixed(1)} ±0`, sxMid - 7, syTop - 2);
  doc.text("9°15'", sxMid - 24, syTop + 12);
  doc.text("9°15'", sxMid + 17, syTop + 12);
  doc.text(`${strut.heightAboveDatumOMm.toFixed(2)} ±3.0`, sxMid - 10, syTop + 16);
  doc.text(`O-proj: ${strut.projectedWidthAtDatumOMm.toFixed(1)} mm`, sxMid - 13, syBase + 4.5);

  y += 60;

  // Table 1: Factory Frame Dimensions (Section 44-9)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('1. Factory Frame Dimensions & Tolerances (Section 44-9)', margin, y);
  y += 2;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Datum Dimension', 'View', 'Nominal', 'Tol (±)', 'Measured', 'OK']],
    body: ESCORT_MK2_DATUM_TABLE.map((row) => [
      `${row.label}${row.binderConfirmed ? ' *' : ''}${row.note ? ` (${row.note})` : ''}`,
      row.view === 'section-a-a' ? 'Sec A-A' : row.view === 'plan' ? 'Plan' : 'Side',
      row.unit === 'deg'
        ? `${row.valueMm.toFixed(2)}°`
        : `${row.valueMm.toFixed(row.valueMm % 1 === 0 ? 1 : 2)} mm`,
      row.unit === 'deg' ? '—' : `±${row.toleranceMm.toFixed(1)}`,
      '',
      '[  ]',
    ]),
    theme: 'grid',
    styles: { fontSize: 7.4, cellPadding: 1.5, textColor: [30, 41, 59] },
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 7.5 },
    columnStyles: {
      1: { cellWidth: 16, halign: 'center' },
      2: { cellWidth: 22, halign: 'right' },
      3: { cellWidth: 14, halign: 'center' },
      4: { cellWidth: 22 },
      5: { cellWidth: 11, halign: 'center' },
    },
  });

  // @ts-expect-error jspdf-autotable attaches lastAutoTable to doc
  y = (doc.lastAutoTable?.finalY ?? y + 60) + 6;

  // Table 2: Calculated Cross-Diagonals for Twist Check
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('2. Calculated Cross-Diagonals (Shell Twist Check)', margin, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Derived mathematically from Section 44-9 nominal X/Y/Z coordinates (not printed in manual). LH->RH and RH->LH must agree <= 3 mm.',
    margin,
    y + 3.8
  );

  autoTable(doc, {
    startY: y + 5.5,
    margin: { left: margin, right: margin },
    head: [['Diagonal Pair (Mirror Both Sides)', 'Type', 'Nominal (calc)', 'LH -> RH', 'RH -> LH']],
    body: diagonals.map((d) => [
      `${d.label}\n${d.note}`,
      d.plane,
      `${d.nominalMm.toFixed(1)} mm`,
      '',
      '',
    ]),
    theme: 'grid',
    styles: { fontSize: 7.2, cellPadding: 1.5, textColor: [30, 41, 59] },
    headStyles: { fillColor: [8, 145, 178], textColor: [255, 255, 255], fontSize: 7.4 },
    columnStyles: {
      1: { cellWidth: 18, halign: 'center' },
      2: { cellWidth: 24, halign: 'right' },
      3: { cellWidth: 20 },
      4: { cellWidth: 20 },
    },
  });

  // Page 2: Magnum Classic Ford Panel Cross-Reference
  doc.addPage();
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 18, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text('3. Magnum Classic Ford — Escort Mk2 Panel Reference', margin, 11);

  autoTable(doc, {
    startY: 24,
    margin: { left: margin, right: margin },
    head: [['Magnum Part No.', 'Panel Description', 'Shell Zone', 'Brochure Pg', 'Check']],
    body: ESCORT_MK2_MAGNUM_PANELS.map((p) => [
      p.partNumber,
      p.name,
      p.zone,
      p.brochurePage ? `p.${p.brochurePage}` : 'Online',
      '[  ]',
    ]),
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2, textColor: [30, 41, 59] },
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 8 },
    columnStyles: {
      0: { cellWidth: 34, font: 'courier', fontStyle: 'bold' },
      2: { cellWidth: 24, halign: 'center' },
      3: { cellWidth: 22, halign: 'center' },
      4: { cellWidth: 13, halign: 'center' },
    },
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    '* Dimensions marked with * (2248.25, 946.2, 1154.95 mm) were confirmed from the printed Ford Escort \'75+ manual binder copy (Nov 1974).',
    margin,
    doc.internal.pageSize.getHeight() - 12
  );
  doc.text(
    'Note: Magnum Classic Ford brochure provides panel profiles and part numbers only (no millimetre CAD tolerances).',
    margin,
    doc.internal.pageSize.getHeight() - 8
  );

  return doc;
}

export function exportEscortMk2JigCheckPDF(): void {
  const doc = buildEscortMk2JigCheckPDF();
  doc.save(`escort-mk2-jig-check-section-44-9.pdf`);
}
