import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  CageAssemblyInput,
  CageAssemblyResult,
  ComputedCageMember,
  UnitSystem,
} from '../types/engineering';
import { ESCORT_HARNESS_ANCHOR_SPEC } from './escortCockpit3d';
import { convertMassFromKg, formatMass, massUnitLabel } from './units';

function getLastTableY(doc: jsPDF, fallback: number): number {
  const anyDoc = doc as unknown as { lastAutoTable?: { finalY?: number } };
  return typeof anyDoc.lastAutoTable?.finalY === 'number'
    ? anyDoc.lastAutoTable.finalY
    : fallback;
}

function formatEndPrep(
  member: ComputedCageMember,
  end: 'start' | 'end',
  unit: UnitSystem,
  shortDec: number
): string {
  const cope = end === 'start' ? member.startCope : member.endCope;
  const plateMiter = end === 'start' ? member.startPlateMiter : member.endPlateMiter;

  if (cope) {
    return `${cope.targetMemberCode} @ ${cope.intersectionAngleDeg.toFixed(1)}° (Clk ${cope.dihedralClockDeg.toFixed(0)}°, D ${cope.cutDepthSpan.toFixed(shortDec)} ${unit})`;
  }
  if (plateMiter) {
    return `Plate ${plateMiter.miterAngleDeg.toFixed(1)}° (+${plateMiter.cutAllowance.toFixed(shortDec)} ${unit})`;
  }
  return 'Square / Open';
}

export function buildCageShopCutSheetPdfDoc(
  input: CageAssemblyInput,
  result: CageAssemblyResult,
  unit: UnitSystem
): jsPDF {
  // A4 Landscape (297 x 210 mm) for wide shop-floor cut/cope/bend tables
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 10;
  const contentW = pageW - margin * 2;
  const dec = unit === 'in' ? 3 : 1;
  const shortDec = unit === 'in' ? 2 : 1;

  const drawPageHeader = (subtitle: string): number => {
    doc.setFillColor(15, 23, 42);
    doc.rect(margin, margin, contentW, 11, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(255, 255, 255);
    doc.text(
      `SHOP FABRICATION CUT, COPE & BEND SHEET — ${input.projectName || 'Rollcage Assembly'}`,
      margin + 3,
      margin + 6.8
    );

    doc.setFont('courier', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(203, 213, 225);
    doc.text(subtitle, pageW - margin - 3, margin + 6.8, { align: 'right' });

    return margin + 14;
  };

  // ============================================================================
  // PAGE 1: MASTER SAW-CUT & END-PREP (COPE / MITER) SCHEDULE
  // ============================================================================
  let y = drawPageHeader(
    `STD: ${input.ruleStandard.toUpperCase()}  |  UNITS: ${unit.toUpperCase()}`
  );

  // Shop specification summary strip
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  doc.rect(margin, y, contentW, 13, 'FD');

  doc.setFont('courier', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `MEMBERS: ${result.members.length}   |   STICKS: ${result.totalSticksNeeded} × ${input.stockStickLength.toFixed(0)} ${unit}   |   TOTAL CUT STOCK: ${result.totalCutStockLength.toFixed(1)} ${unit}   |   WASTE: ${result.overallWastePct.toFixed(1)}%   |   MASS: ${formatMass(result.totalWeightKg, unit, 1)}`,
    margin + 3,
    y + 5
  );

  doc.setFont('courier', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `SAW KERF: ${input.sawKerf.toFixed(dec)} ${unit}   |   WELD GAP: ${input.weldGap.toFixed(dec)} ${unit}   |   TOTAL BENDS: ${result.totalBends}   |   COPED ENDS: ${result.totalCopedEnds}   |   MAX AUDIT GAP: ${result.maxJointGapMm.toFixed(1)} mm   |   CG: (${result.centerOfGravity.x.toFixed(0)}, ${result.centerOfGravity.y.toFixed(0)}, ${result.centerOfGravity.z.toFixed(0)}) ${unit}`,
    margin + 3,
    y + 10.2
  );
  y += 16;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin, bottom: 13 },
    theme: 'grid',
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: 255,
      fontSize: 6.9,
      fontStyle: 'bold',
      cellPadding: 1.5,
    },
    bodyStyles: {
      fontSize: 6.6,
      textColor: [15, 23, 42],
      cellPadding: 1.4,
      valign: 'middle',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    tableWidth: contentW,
    columnStyles: {
      0: { cellWidth: 9, halign: 'center', font: 'courier' },
      1: { cellWidth: 9, halign: 'center', font: 'courier', fontStyle: 'bold' },
      2: { cellWidth: 13, font: 'courier', fontStyle: 'bold' },
      3: { cellWidth: 36 },
      4: { cellWidth: 21, font: 'courier' },
      5: { cellWidth: 16, halign: 'right', font: 'courier' },
      6: { cellWidth: 17, halign: 'right', font: 'courier', fontStyle: 'bold' },
      7: { cellWidth: 13, halign: 'center', font: 'courier' },
      8: { font: 'courier' },
      9: { font: 'courier' },
      10: { cellWidth: 15, halign: 'right', font: 'courier' },
      11: { cellWidth: 17, halign: 'right', font: 'courier' },
    },
    head: [
      [
        'Chk',
        'Stp',
        'Code',
        'Member Name',
        `OD×Wall (${unit})`,
        `CL (${unit})`,
        `Cut (${unit})`,
        'Stick',
        'End A Cope / Plate Miter',
        'End B Cope / Plate Miter',
        'A→B Tw.',
        `Mass (${massUnitLabel(unit)})`,
      ],
    ],
    body: result.members.map((m) => [
      '[ ]',
      String(m.spec.stepOrder),
      m.spec.code,
      m.spec.name,
      `${m.spec.outerDiameter.toFixed(shortDec)}×${m.spec.wallThickness.toFixed(dec)}`,
      m.centerlineLength.toFixed(shortDec),
      m.cutLength.toFixed(shortDec),
      m.assignedStickId ?? '-',
      formatEndPrep(m, 'start', unit, shortDec),
      formatEndPrep(m, 'end', unit, shortDec),
      m.startCope && m.endCope ? `${m.endBRotationDeg.toFixed(1)}°` : '—',
      convertMassFromKg(m.weightKg, unit).toFixed(2),
    ]),
  });

  // ============================================================================
  // PAGE 2: ROTARY-DRAW BEND OPERATOR SCHEDULE (SOB / DIE / EOB / PULL / ROT)
  // ============================================================================
  doc.addPage();
  y = drawPageHeader('ROTARY-DRAW BENDER SETUP & MARKING TABLE');

  const bentMembers = result.members.filter((m) => m.bends.length > 0);
  const straightCount = result.members.length - bentMembers.length;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `Bent Members: ${bentMembers.length} (${result.totalBends} total bends)   ·   Straight Cut Members: ${straightCount}`,
    margin,
    y + 3
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Measure SOB (Start of Bend) & Die Mark from End A along neutral centerline. Pull Angle = Target Angle + calculated springback compensation.',
    margin,
    y + 7.5
  );
  y += 11;

  if (bentMembers.length > 0) {
    const bendRows: string[][] = [];
    for (const m of bentMembers) {
      m.bends.forEach((b, idx) => {
        bendRows.push([
          '[ ]',
          m.spec.code,
          m.spec.name,
          `${m.spec.outerDiameter.toFixed(shortDec)}×${m.spec.wallThickness.toFixed(dec)}`,
          m.cutLength.toFixed(shortDec),
          `B${idx + 1}/${m.bends.length}`,
          b.sobPosition.toFixed(shortDec),
          b.dieMarkPosition.toFixed(shortDec),
          b.eobPosition.toFixed(shortDec),
          `${b.bendAngleDeg.toFixed(1)}°`,
          `+${b.springbackDeg.toFixed(1)}°`,
          `${b.overbendAngleDeg.toFixed(1)}°`,
          b.clr.toFixed(shortDec),
          b.arcLength.toFixed(shortDec),
          `${b.rotationDeg.toFixed(1)}°`,
        ]);
      });
    }

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin, bottom: 13 },
      theme: 'grid',
      headStyles: {
        fillColor: [30, 58, 138],
        textColor: 255,
        fontSize: 6.8,
        fontStyle: 'bold',
        cellPadding: 1.5,
      },
      bodyStyles: {
        fontSize: 6.8,
        textColor: [15, 23, 42],
        cellPadding: 1.5,
        font: 'courier',
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      tableWidth: contentW,
      columnStyles: {
        0: { halign: 'center' },
        1: { fontStyle: 'bold' },
        2: { font: 'helvetica' },
        4: { halign: 'right' },
        5: { halign: 'center' },
        6: { halign: 'right', fontStyle: 'bold' },
        7: { halign: 'right' },
        8: { halign: 'right' },
        9: { halign: 'right' },
        10: { halign: 'right' },
        11: { halign: 'right', fontStyle: 'bold', textColor: [30, 64, 175] },
        12: { halign: 'right' },
        13: { halign: 'right' },
        14: { halign: 'right' },
      },
      head: [
        [
          'Chk',
          'Code',
          'Member',
          `OD×Wall`,
          `Cut (${unit})`,
          'Bend',
          `SOB (${unit})`,
          `Die (${unit})`,
          `EOB (${unit})`,
          'Target',
          'SprBk',
          'Pull °',
          `CLR (${unit})`,
          `Arc (${unit})`,
          'Plane Rot.',
        ],
      ],
      body: bendRows,
    });
  } else {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(
      'All members in this assembly are straight-cut tubes (0 rotary-draw bends required).',
      margin,
      y + 5
    );
  }

  // ============================================================================
  // PAGE 3: BAR-STOCK STICK NESTING CUT MAP & FABRICATION HARDWARE CALLOUTS
  // ============================================================================
  doc.addPage();
  y = drawPageHeader('BAR-STOCK STICK NESTING MAP & SCRUTINEERING CALLOUTS');

  const palette: Array<[number, number, number]> = [
    [37, 99, 235],
    [15, 118, 110],
    [79, 70, 229],
    [2, 132, 199],
    [51, 65, 85],
  ];

  for (const st of result.sticks) {
    if (y > pageH - 36) {
      doc.addPage();
      y = drawPageHeader('BAR-STOCK STICK NESTING MAP (CONT.)');
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `${st.stickId} — ${st.outerDiameter.toFixed(shortDec)}×${st.wallThickness.toFixed(dec)} ${unit} (${st.materialName})`,
      margin,
      y + 3
    );

    doc.setFont('courier', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Used ${st.usedLength.toFixed(1)} / ${st.stockLength.toFixed(0)} ${unit} · Kerf ${st.kerfLoss.toFixed(1)} ${unit} · Drop ${st.remainingDrop.toFixed(1)} ${unit} (${st.wastePct.toFixed(1)}% waste)`,
      pageW - margin,
      y + 3,
      { align: 'right' }
    );

    const barY = y + 4.5;
    const barH = 8.5;
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.25);
    doc.rect(margin, barY, contentW, barH, 'FD');

    st.cuts.forEach((c, idx) => {
      const xStart = margin + (c.startPos / Math.max(1, st.stockLength)) * contentW;
      const segW = Math.max(1.4, (c.cutLength / Math.max(1, st.stockLength)) * contentW);
      const col = palette[idx % palette.length];
      doc.setFillColor(col[0], col[1], col[2]);
      doc.setDrawColor(255, 255, 255);
      doc.setLineWidth(0.25);
      doc.rect(xStart, barY + 0.5, segW, barH - 1.0, 'FD');

      if (segW >= 12) {
        doc.setFont('courier', 'bold');
        doc.setFontSize(6.4);
        doc.setTextColor(255, 255, 255);
        doc.text(
          segW >= 24 ? `${c.memberCode} (${c.cutLength.toFixed(0)})` : c.memberCode,
          xStart + segW * 0.5,
          barY + 5.4,
          { align: 'center' }
        );
      }
    });

    y += 16;
  }

  // Fabrication & Scrutineering Hardware Callout Box
  if (y > pageH - 54) {
    doc.addPage();
    y = drawPageHeader('FABRICATION & SCRUTINEERING HARDWARE CALLOUTS');
  } else {
    y += 4;
  }

  const passCount = result.ruleChecks.filter((r) => r.status === 'pass').length;
  const warnCount = result.ruleChecks.filter((r) => r.status === 'warn').length;
  const failCount = result.ruleChecks.filter((r) => r.status === 'fail').length;

  const callouts: Array<[string, string]> = [
    [
      'Rule & Weld Audit',
      `${input.ruleStandard.toUpperCase()} checks: ${passCount} PASS, ${warnCount} WARN, ${failCount} FAIL · Weld joints: ${result.weldJoints.length} (Max gap ${result.maxJointGapMm.toFixed(1)} mm, ${result.weldGapAlertCount} alerts).`,
    ],
    [
      'Mounting Footplates',
      'FIA App. J Art. 253.8.3.2.6 / MSUK NCR: Minimum 120 cm² × 3.0 mm steel reinforcement plates at main & front hoop legs (min 3× M8 Grade 8.8+ bolts if bolted); min 60 cm² × 3.0 mm at rear stay feet.',
    ],
  ];

  if (input.templateId === 'escort-gr4') {
    const h = ESCORT_HARNESS_ANCHOR_SPEC;
    const crotchAreaCm2 = (h.crotchPlateSizeMm * h.crotchPlateSizeMm) / 100;
    const lapAreaCm2 = (h.lapPlateSizeMm * h.lapPlateSizeMm) / 100;
    callouts.push([
      'Escort 6-Pt Harness Plates',
      `FIA 8853-2016 / MSUK NCR Ch. 7 App. 7: Independent floorpan crotch plates ${h.crotchPlateSizeMm}×${h.crotchPlateSizeMm}×${h.crotchPlateThickMm} mm (${crotchAreaCm2.toFixed(2)} cm² ≥ 40 cm², ±${h.crotchFloorAnchorHalfSpacingMm} mm C-to-C) & lap plates ${h.lapPlateSizeMm}×${h.lapPlateSizeMm}×${h.lapPlateThickMm} mm (${lapAreaCm2.toFixed(2)} cm²) with 7/16" UNF eyebolts. Shoulder straps wrap M2 at ±${h.shoulderBarHalfSpacingMm} mm (20.1° FHR convergence, -10° to -11° down).`,
    ]);
    const hasDoorBar = input.members.some((m) =>
      m.name.toLowerCase().includes('door')
    );
    if (hasDoorBar) {
      callouts.push([
        'Door-Bar Joints',
        'For welded door bars, full-circumference TIG/MIG weld to A-pillar & main hoop legs. If fitted as demountable bolt-in bars for fast-road ingress, use FIA Art. 253.8.3.2.4 approved double-shear clevis/sleeve joints with min Grade 10.9 M10 hardware.',
      ]);
    }
  }

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin, bottom: 13 },
    theme: 'grid',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: 255,
      fontSize: 7.4,
      fontStyle: 'bold',
    },
    bodyStyles: {
      fontSize: 7.1,
      textColor: [15, 23, 42],
      cellPadding: 2.0,
    },
    columnStyles: {
      0: { cellWidth: 44, fontStyle: 'bold', fillColor: [241, 245, 249] },
    },
    head: [['Shop / Scrutineering Item', 'Fabrication & Compliance Specification']],
    body: callouts,
  });

  // Page numbers footer across all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('courier', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `FormMetal Shop Cut, Cope & Bend Sheet  |  Verify all dimensions & tubing certifications prior to welding`,
      margin,
      pageH - 5
    );
    doc.text(`Page ${p} / ${totalPages}`, pageW - margin, pageH - 5, { align: 'right' });
  }

  return doc;
}

export function exportCageShopCutSheetPDF(
  input: CageAssemblyInput,
  result: CageAssemblyResult,
  unit: UnitSystem
): void {
  const doc = buildCageShopCutSheetPdfDoc(input, result, unit);
  const safeName =
    (input.projectName || 'Rollcage')
      .trim()
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'Rollcage';
  doc.save(`${safeName}-Shop-Cut-Cope-Bend-Sheet.pdf`);
}
