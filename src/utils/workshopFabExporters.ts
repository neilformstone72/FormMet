import {
  ACadVersion,
  CadDocument,
  Color,
  DxfWriter,
  Layer,
  Line,
  LwPolyline,
  LwPolylineVertex,
  TextEntity,
  UnitsType,
  XY,
  XYZ,
} from '@node-projects/acad-ts';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from './engineeringRefMath';
import { fmtMass } from './raceRallyRefMath';
import {
  drawPolygon,
  generateTemplatePDF,
  TemplatePdfMode,
} from './templatePdfExporters';
import { loadSheetNestConfig } from './workshopBridge';
import { calculateSheetNesting } from './sheetNestingMath';
import { exportSheetNestPDF } from './sheetNestingExporters';
import {
  calculateChassisGusset,
  calculateJobQuote,
  calculateSquareToRound,
  calculateStockCutOptimizer,
  calculateWishboneJig,
  ChassisGussetInput,
  ChassisGussetResult,
  JobQuoteInput,
  JobQuoteResult,
  SquareToRoundInput,
  SquareToRoundResult,
  StockCutOptimizerInput,
  StockCutOptimizerResult,
  WishboneJigInput,
  WishboneJigResult,
  WorkshopFabState,
  WorkshopFabToolId,
} from './workshopFabMath';

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ============================================================================
// 26. 1D STOCK CUT-LIST & LRA BENDER SHEET PDF
// ============================================================================

export function exportStockCutLraPDF(
  input: StockCutOptimizerInput,
  result: StockCutOptimizerResult,
  unit: UnitSystem
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 12;

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('FORMMETAL — 1D TUBE STOCK NESTING & LRA BEND SHEET', margin, 9.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `${input.materialName} · Ø${fmtLen(input.tubeOdMm, unit, 1, 2)} × ${fmtLen(input.tubeWallMm, unit, 2, 3)} wall · Stock Stick ${fmtLen(input.stockLengthMm, unit, 0, 1)}`,
    margin,
    16
  );

  let y = 28;

  // Summary table
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8.2 },
    head: [['Sticks to Order', 'Total Cut Length', 'Utilization %', 'Saw Kerf / End Trim', 'Net / Purchased Mass']],
    body: [[
      `${result.sticksNeeded} × ${fmtLen(input.stockLengthMm, unit, 0, 1)}`,
      fmtLen(result.totalRequiredMm, unit, 0, 1),
      `${result.overallUtilizationPct}%`,
      `${input.sawKerfMm} / ${input.endTrimMm} mm`,
      `${fmtMass(result.requiredMassKg, unit, 2)} / ${fmtMass(result.purchasedMassKg, unit, 2)}`,
    ]],
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

  // Stick Nesting Breakdown
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'striped',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8 },
    head: [['Stick #', 'Cut Pieces Nested', 'Used', 'Offcut', 'Yield %']],
    body: result.sticks.map((s) => [
      `Stick #${s.stickIndex}`,
      s.pieces.map((p) => `${p.label} (${fmtLen(p.lengthMm, unit, 0, 1)})`).join('  +  '),
      fmtLen(s.usedMm, unit, 0, 1),
      fmtLen(s.offcutMm, unit, 0, 1),
      `${s.utilizationPct}%`,
    ]),
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

  // LRA Bender Schedule
  if (result.lraRows.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      theme: 'grid',
      headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 8.5 },
      bodyStyles: { fontSize: 8 },
      head: [['Bend #', 'Straight Before', 'Start Mark', 'Center Mark', 'Target Angle', `Pull Angle (+${input.springbackPct}%)`, 'Rotation (Clock)']],
      body: result.lraRows.map((b) => [
        `#${b.bendNo}`,
        fmtLen(b.straightBeforeMm, unit, 1, 2),
        fmtLen(b.bendStartMarkMm, unit, 1, 2),
        fmtLen(b.bendCenterMarkMm, unit, 1, 2),
        `${b.targetAngleDeg}°`,
        `${b.overbendAngleDeg}°`,
        `${b.rotationDeg}°`,
      ]),
    });
  }

  doc.save(`formmetal-stock-cut-lra-${Math.round(input.tubeOdMm)}mm.pdf`);
}

// ============================================================================
// 27. WISHBONE / A-ARM JIG BOARD DXF & PDF
// ============================================================================

export function exportWishboneJigDXF(
  input: WishboneJigInput,
  result: WishboneJigResult,
  unit: UnitSystem
) {
  const doc = new CadDocument(ACadVersion.AC1015, true);
  if (doc.header) {
    doc.header.insUnits = unit === 'in' ? UnitsType.Inches : UnitsType.Millimeters;
    doc.header.measurementUnits = unit === 'in' ? 0 : 1;
    doc.header.lastSavedBy = 'FormMetal Wishbone & Link Jig Designer';
  }

  const centerLayer = new Layer('TUBE_CENTERLINES');
  centerLayer.color = new Color(4);
  doc.layers?.add(centerLayer);

  const tubeLayer = new Layer('TUBE_CUT_OUTLINES');
  tubeLayer.color = new Color(3);
  doc.layers?.add(tubeLayer);

  const pinLayer = new Layer('JIG_PIN_HOLES');
  pinLayer.color = new Color(1);
  doc.layers?.add(pinLayer);

  const textLayer = new Layer('ANNOTATIONS');
  textLayer.color = new Color(7);
  doc.layers?.add(textLayer);

  const sc = unit === 'in' ? 1 / 25.4 : 1;
  const s = (mm: number) => Number((mm * sc).toFixed(4));

  const addCircle = (cx: number, cy: number, r: number, layer: Layer) => {
    const poly = new LwPolyline();
    poly.layer = layer;
    poly.isClosed = true;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      poly.vertices.push(new LwPolylineVertex(new XY(cx + Math.cos(a) * r, cy + Math.sin(a) * r)));
    }
    doc.entities?.add(poly);
  };

  const addTubeRect = (
    start: { x: number; y: number },
    end: { x: number; y: number },
    odMm: number
  ) => {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const len = Math.hypot(dx, dy);
    if (len < 1) return;
    const nx = (-dy / len) * (odMm / 2);
    const ny = (dx / len) * (odMm / 2);
    const poly = new LwPolyline();
    poly.layer = tubeLayer;
    poly.isClosed = true;
    poly.vertices.push(
      new LwPolylineVertex(new XY(s(start.x + nx), s(start.y + ny))),
      new LwPolylineVertex(new XY(s(end.x + nx), s(end.y + ny))),
      new LwPolylineVertex(new XY(s(end.x - nx), s(end.y - ny))),
      new LwPolylineVertex(new XY(s(start.x - nx), s(start.y - ny)))
    );
    doc.entities?.add(poly);
  };

  // Pin holes (at exact bolt diameter)
  const pinR = s(input.boltDiaMm / 2);
  addCircle(s(result.pinA.x), s(result.pinA.y), pinR, pinLayer);
  addCircle(s(result.pinApex.x), s(result.pinApex.y), pinR, pinLayer);

  const lineA = new Line(
    new XYZ(s(result.pinA.x), s(result.pinA.y), 0),
    new XYZ(s(result.pinApex.x), s(result.pinApex.y), 0)
  );
  lineA.layer = centerLayer;
  doc.entities?.add(lineA);
  addTubeRect(result.frontTubeStart, result.frontTubeEnd, input.tubeOdMm);

  if (input.mode === 'a-arm-wishbone') {
    addCircle(s(result.pinB.x), s(result.pinB.y), pinR, pinLayer);
    const lineB = new Line(
      new XYZ(s(result.pinB.x), s(result.pinB.y), 0),
      new XYZ(s(result.pinApex.x), s(result.pinApex.y), 0)
    );
    lineB.layer = centerLayer;
    doc.entities?.add(lineB);
    addTubeRect(result.rearTubeStart, result.rearTubeEnd, input.tubeOdMm);

    const baseLine = new Line(
      new XYZ(s(result.pinA.x), s(result.pinA.y), 0),
      new XYZ(s(result.pinB.x), s(result.pinB.y), 0)
    );
    baseLine.layer = textLayer;
    doc.entities?.add(baseLine);
  }

  const label = new TextEntity(
    `FORMMETAL ${input.mode === 'a-arm-wishbone' ? 'WISHBONE JIG' : '4-LINK JIG'}: FRONT CUT ${result.frontLegCutLenMm}mm${input.mode === 'a-arm-wishbone' ? ` · REAR CUT ${result.rearLegCutLenMm}mm · APEX ${result.apexIncludedAngleDeg} DEG` : ''} · DEDUCT ${result.innerTotalDeductMm}+${result.outerTotalDeductMm}mm`
  );
  label.insertPoint = new XYZ(s(result.pinA.x), s(-28), 0);
  label.height = s(5.5);
  label.layer = textLayer;
  doc.entities?.add(label);

  const chunks: string[] = [];
  DxfWriter.writeToStream({ write(c: string) { chunks.push(c); } }, doc, false);
  triggerDownload(
    `formmetal-${input.mode}-jig.dxf`,
    chunks.join(''),
    'application/dxf;charset=utf-8'
  );
}

export function exportWishboneJigPDF(
  input: WishboneJigInput,
  result: WishboneJigResult,
  unit: UnitSystem,
  mode: TemplatePdfMode = '1to1'
) {
  const minX = Math.min(result.pinA.x, result.pinB.x, result.pinApex.x) - 32;
  const maxX = Math.max(result.pinA.x, result.pinB.x, result.pinApex.x) + 32;
  const minY = -32;
  const maxY = result.pinApex.y + 38;
  const contentW = Math.max(120, maxX - minX);
  const contentH = Math.max(120, maxY - minY);
  const suffix = mode === 'fit-page' ? '-fit-page' : '-1to1';

  generateTemplatePDF({
    filename: `formmetal-${input.mode}-jig${suffix}.pdf`,
    title: input.mode === 'a-arm-wishbone' ? 'WISHBONE / A-ARM JIG BOARD LAYOUT' : 'STRAIGHT 4-LINK / PANHARD JIG LAYOUT',
    unit,
    mode,
    specLines: [
      `INNER SPREAD: ${fmtLen(input.innerPivotSpreadMm, unit, 1, 2)}  |  REACH: ${fmtLen(input.armReachLengthMm, unit, 1, 2)}  |  DEDUCT: ${fmtLen(result.innerTotalDeductMm, unit, 1, 2)} INNER + ${fmtLen(result.outerTotalDeductMm, unit, 1, 2)} OUTER`,
      `FRONT CUT: ${fmtLen(result.frontLegCutLenMm, unit, 1, 2)}${input.mode === 'a-arm-wishbone' ? `  |  REAR CUT: ${fmtLen(result.rearLegCutLenMm, unit, 1, 2)}  |  APEX: ${result.apexIncludedAngleDeg}° (MITER ${result.apexMiterCutDeg}°)` : ''}  |  TUBE Ø${fmtLen(input.tubeOdMm, unit, 1, 2)}`,
    ],
    contentWidthMm: contentW,
    contentHeightMm: contentH,
    drawContent: (doc, originX, originY, scale) => {
      const mapX = (x: number) => originX + x * scale;
      const mapY = (y: number) => originY + y * scale;
      const mx = (x: number) => mapX(x - minX);
      const my = (y: number) => mapY(maxY - y);
      const pinR = (input.boltDiaMm / 2) * scale;

      const drawTubeBody = (
        start: { x: number; y: number },
        end: { x: number; y: number }
      ) => {
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const len = Math.hypot(dx, dy);
        if (len < 1) return;
        const nx = (-dy / len) * (input.tubeOdMm / 2);
        const ny = (dx / len) * (input.tubeOdMm / 2);
        const pts = [
          { x: mx(start.x + nx), y: my(start.y + ny) },
          { x: mx(end.x + nx), y: my(end.y + ny) },
          { x: mx(end.x - nx), y: my(end.y - ny) },
          { x: mx(start.x - nx), y: my(start.y - ny) },
        ];
        doc.setFillColor(219, 234, 254);
        doc.setDrawColor(29, 78, 216);
        doc.setLineWidth(0.5);
        drawPolygon(doc, pts, 'FD');
      };

      // Inner pivot datum line
      if (input.mode === 'a-arm-wishbone') {
        doc.setDrawColor(148, 163, 184);
        doc.setLineWidth(0.35);
        doc.setLineDashPattern([3, 2], 0);
        doc.line(mx(result.pinA.x), my(result.pinA.y), mx(result.pinB.x), my(result.pinB.y));
        doc.setLineDashPattern([], 0);
      }

      // Physical cut-tube bodies between weld faces
      drawTubeBody(result.frontTubeStart, result.frontTubeEnd);
      if (input.mode === 'a-arm-wishbone') {
        drawTubeBody(result.rearTubeStart, result.rearTubeEnd);
      }

      // Tube centerlines (pin-to-pin)
      doc.setDrawColor(30, 58, 138);
      doc.setLineWidth(0.6);
      doc.setLineDashPattern([2, 1.5], 0);
      doc.line(mx(result.pinA.x), my(result.pinA.y), mx(result.pinApex.x), my(result.pinApex.y));
      if (input.mode === 'a-arm-wishbone') {
        doc.line(mx(result.pinB.x), my(result.pinB.y), mx(result.pinApex.x), my(result.pinApex.y));
      }
      doc.setLineDashPattern([], 0);

      // Jig pin drill targets with crosshairs
      const pins =
        input.mode === 'a-arm-wishbone'
          ? [
              { label: `PIN A (${result.pinA.x}, 0)`, p: result.pinA },
              { label: `PIN B (${result.pinB.x}, 0)`, p: result.pinB },
              { label: `APEX (${result.pinApex.x}, ${result.pinApex.y})`, p: result.pinApex },
            ]
          : [
              { label: `PIN A (${result.pinA.x}, 0)`, p: result.pinA },
              { label: `PIN B (${result.pinApex.x}, ${result.pinApex.y})`, p: result.pinApex },
            ];

      for (const item of pins) {
        const cx = mx(item.p.x);
        const cy = my(item.p.y);
        doc.setDrawColor(220, 38, 38);
        doc.setLineWidth(0.5);
        doc.circle(cx, cy, Math.max(1.5, pinR), 'S');
        doc.line(cx - pinR - 4, cy, cx + pinR + 4, cy);
        doc.line(cx, cy - pinR - 4, cx, cy + pinR + 4);
        doc.setFont('courier', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(15, 23, 42);
        doc.text(item.label, cx + pinR + 3, cy - 2);
      }
    },
  });
}

export function exportWishboneShopTicketPDF(
  input: WishboneJigInput,
  result: WishboneJigResult,
  unit: UnitSystem
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const isAArm = input.mode === 'a-arm-wishbone';
  const alloyLabel =
    input.material === '4130-chromoly'
      ? '4130 Chromoly Seamless'
      : input.material === 't45-steel'
      ? 'T45 Carbon-Mn Seamless'
      : 'CDS Mild Steel';

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(
    isAArm ? 'FORMMETAL SHOP CUT TICKET — WISHBONE / A-ARM' : 'FORMMETAL SHOP CUT TICKET — 4-LINK / PANHARD ROD',
    14,
    10
  );
  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `TUBE: ${fmtLen(input.tubeOdMm, unit, 1, 2)} OD x ${fmtLen(input.tubeWallMm, unit, 1, 2)} WALL (${alloyLabel})  |  PIN BORE Ø${fmtLen(input.boltDiaMm, unit, 1, 2)}`,
    14,
    17
  );

  // Spec KPI boxes
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.rect(14, 27, 43, 18, 'FD');
  doc.rect(60, 27, 43, 18, 'FD');
  doc.rect(106, 27, 43, 18, 'FD');
  doc.rect(152, 27, 44, 18, 'FD');

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.text('FRONT SAW CUT', 17, 32);
  doc.text(isAArm ? 'REAR SAW CUT' : 'TOTAL DEDUCT', 63, 32);
  doc.text('OUTER NOTCH / MITER', 109, 32);
  doc.text('CLOCKING TWIST', 155, 32);

  doc.setTextColor(15, 23, 42);
  doc.setFont('courier', 'bold');
  doc.setFontSize(10.5);
  doc.text(fmtLen(result.frontLegCutLenMm, unit, 1, 2), 17, 40);
  doc.text(
    isAArm
      ? fmtLen(result.rearLegCutLenMm, unit, 1, 2)
      : fmtLen(result.innerTotalDeductMm + result.outerTotalDeductMm, unit, 1, 2),
    63,
    40
  );
  doc.text(`${result.outerCupMiterDeg}° from sq.`, 109, 40);
  doc.text(`${result.endToEndTwistDeg}°`, 155, 40);

  // Leg Cut & Notcher Schedule
  autoTable(doc, {
    startY: 50,
    head: [
      [
        'Member',
        'Pin-to-Pin C-C',
        'Inner Deduct',
        'Outer Deduct',
        'Exact Saw Cut',
        'Inner / Outer Cut & Notch',
        'Clocking Twist',
      ],
    ],
    body: [
      [
        isAArm ? 'Front Arm Leg' : 'Link Tube Body',
        fmtLen(result.frontLegCenterLenMm, unit, 1, 2),
        fmtLen(result.innerTotalDeductMm, unit, 1, 2),
        fmtLen(result.outerTotalDeductMm, unit, 1, 2),
        fmtLen(result.frontLegCutLenMm, unit, 1, 2),
        `${result.frontInnerNotchDeg}° Bung / ${result.outerCupMiterDeg}° Notch`,
        `${result.endToEndTwistDeg}°`,
      ],
      ...(isAArm
        ? [
            [
              'Rear Arm Leg',
              fmtLen(result.rearLegCenterLenMm, unit, 1, 2),
              fmtLen(result.innerTotalDeductMm, unit, 1, 2),
              fmtLen(result.outerTotalDeductMm, unit, 1, 2),
              fmtLen(result.rearLegCutLenMm, unit, 1, 2),
              `${result.rearInnerNotchDeg}° Bung / ${result.outerCupMiterDeg}° Notch`,
              `${result.endToEndTwistDeg}°`,
            ],
          ]
        : []),
    ],
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [30, 58, 138] },
  });

  // Itemized Hardware Deductions Table
  const yAfterCut = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 95;
  autoTable(doc, {
    startY: yAfterCut + 6,
    head: [['Hardware Stack Item', 'Inner Pivot End', 'Outer Ball / Cup End']],
    body: [
      [
        'Bearing / Eye Center-to-Shoulder',
        fmtLen(input.innerRoseJointCenterMm ?? 28, unit, 1, 2),
        fmtLen(input.outerJointCenterMm ?? result.outerTotalDeductMm, unit, 1, 2),
      ],
      [
        'Jam / Locknut Thickness',
        fmtLen(input.innerLocknutMm ?? 7.9, unit, 1, 2),
        input.outerEndType === 'rose-joint' ? fmtLen(input.outerLocknutMm ?? 7.9, unit, 1, 2) : '— (Welded Cup)',
      ],
      [
        'Adjuster Thread Exposure Gap',
        fmtLen(input.innerThreadAdjustMm ?? 3, unit, 1, 2),
        input.outerEndType === 'rose-joint' ? fmtLen(input.outerThreadAdjustMm ?? 3, unit, 1, 2) : '—',
      ],
      [
        'Weld Bung Hex Collar',
        fmtLen(input.innerWeldBungCollarMm ?? 9.5, unit, 1, 2),
        input.outerEndType === 'rose-joint' ? fmtLen(input.outerWeldBungCollarMm ?? 9.5, unit, 1, 2) : '—',
      ],
      [
        'TOTAL END DEDUCTION',
        fmtLen(result.innerTotalDeductMm, unit, 1, 2),
        fmtLen(result.outerTotalDeductMm, unit, 1, 2),
      ],
    ],
    styles: { fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: [51, 65, 85] },
  });

  // Jig Pin & Setup Checklist Box
  const yAfterHw = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 155;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.rect(14, yAfterHw + 6, 182, 42, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('JIG BOARD PIN COORDINATES & WELDING SETUP NOTES', 18, yAfterHw + 13);
  doc.setFont('courier', 'normal');
  doc.setFontSize(8);
  doc.text(`• Pin A (Front Inner): (${result.pinA.x}, ${result.pinA.y}) mm`, 18, yAfterHw + 20);
  if (isAArm) {
    doc.text(`• Pin B (Rear Inner):  (${result.pinB.x}, ${result.pinB.y}) mm`, 18, yAfterHw + 26);
  }
  doc.text(`• Outer / Apex Pin:    (${result.pinApex.x}, ${result.pinApex.y}) mm`, 18, yAfterHw + (isAArm ? 32 : 26));
  doc.text(
    `• Thread Engagement:   ${input.threadEngagementMm} mm (Min 1.5x bolt Ø = ${result.recommendedMinThreadEngagementMm} mm — ${result.threadEngagementOk ? 'PASS' : 'CHECK'})`,
    18,
    yAfterHw + (isAArm ? 38 : 32)
  );
  doc.text(
    `• Est. Arm Weight:     ${fmtMass(result.estimatedArmMassKg, unit, 2)}  |  Notcher Setup: ${result.notcherSetupLabel}`,
    18,
    yAfterHw + 44
  );

  doc.save(`formmetal-${input.mode}-shop-ticket.pdf`);
}

// ============================================================================
// 28. SQUARE-TO-ROUND TRANSITION DXF & 1:1 / FIT PDF
// ============================================================================

export function exportSquareToRoundDXF(
  input: SquareToRoundInput,
  result: SquareToRoundResult,
  unit: UnitSystem
) {
  const doc = new CadDocument(ACadVersion.AC1015, true);
  if (doc.header) {
    doc.header.insUnits = unit === 'in' ? UnitsType.Inches : UnitsType.Millimeters;
    doc.header.measurementUnits = unit === 'in' ? 0 : 1;
    doc.header.lastSavedBy = 'FormMetal Square-to-Round Transition Generator';
  }

  const cutLayer = new Layer('CUT_OUTLINE');
  cutLayer.color = new Color(4); // Cyan
  doc.layers?.add(cutLayer);

  const bendLayer = new Layer('BEND_LINES');
  bendLayer.color = new Color(2); // Yellow
  doc.layers?.add(bendLayer);

  const textLayer = new Layer('ANNOTATIONS');
  textLayer.color = new Color(7);
  doc.layers?.add(textLayer);

  const sc = unit === 'in' ? 1 / 25.4 : 1;
  const s = (mm: number) => Number((mm * sc).toFixed(4));

  const poly = new LwPolyline();
  poly.layer = cutLayer;
  poly.isClosed = true;
  for (const p of result.outerOutline) {
    poly.vertices.push(new LwPolylineVertex(new XY(s(p.x), s(p.y))));
  }
  doc.entities?.add(poly);

  for (const b of result.bendLines) {
    const ln = new Line(
      new XYZ(s(b.from.x), s(b.from.y), 0),
      new XYZ(s(b.to.x), s(b.to.y), 0)
    );
    ln.layer = bendLayer;
    doc.entities?.add(ln);
  }

  const note = new TextEntity(
    `FORMMETAL SQUARE-TO-ROUND: ${input.rectLengthMm}x${input.rectWidthMm} -> D${input.roundDiaMm} H${input.heightMm}mm · CUT ${result.piecesToCut}x (${input.thicknessMm}mm ${input.material.toUpperCase()}) · BEND ~${result.maxFoldAngleDeg} DEG/LINE`
  );
  note.insertPoint = new XYZ(0, s(result.blankHeightMm + 10), 0);
  note.height = Math.max(s(4.5), s(result.blankHeightMm * 0.03));
  note.layer = textLayer;
  doc.entities?.add(note);

  const chunks: string[] = [];
  DxfWriter.writeToStream({ write(c: string) { chunks.push(c); } }, doc, false);
  triggerDownload(
    `formmetal-square-to-round-${Math.round(input.rectLengthMm)}x${Math.round(input.rectWidthMm)}-to-${Math.round(input.roundDiaMm)}mm.dxf`,
    chunks.join(''),
    'application/dxf;charset=utf-8'
  );
}

export function exportSquareToRoundPDF(
  input: SquareToRoundInput,
  result: SquareToRoundResult,
  unit: UnitSystem,
  mode: TemplatePdfMode = '1to1'
) {
  const suffix = mode === 'fit-page' ? '-fit-page' : '-1to1';
  generateTemplatePDF({
    filename: `formmetal-square-to-round-${Math.round(input.rectLengthMm)}x${Math.round(input.rectWidthMm)}-to-${Math.round(input.roundDiaMm)}mm${suffix}.pdf`,
    title: `SQUARE-TO-ROUND FLAT PATTERN (${result.piecesToCut}× ${input.splitTwoHalves ? 'HALF-SHELL' : 'FULL WRAP'})`,
    unit,
    mode,
    specLines: [
      `BASE: ${fmtLen(input.rectLengthMm, unit, 1, 2)} × ${fmtLen(input.rectWidthMm, unit, 1, 2)}  |  ROUND COLLAR: Ø${fmtLen(input.roundDiaMm, unit, 1, 2)}  |  HEIGHT: ${fmtLen(input.heightMm, unit, 1, 2)}`,
      `BLANK: ${fmtLen(result.blankWidthMm, unit, 1, 2)} × ${fmtLen(result.blankHeightMm, unit, 1, 2)}  |  GAUGE: ${fmtLen(input.thicknessMm, unit, 2, 3)}  |  BEND STEP: ~${result.maxFoldAngleDeg}°/LINE${input.seamAllowanceMm > 0 ? `  |  SEAM TAB: +${fmtLen(input.seamAllowanceMm, unit, 1, 2)}` : ''}`,
    ],
    contentWidthMm: Math.max(40, result.blankWidthMm),
    contentHeightMm: Math.max(40, result.blankHeightMm),
    drawContent: (doc, originX, originY, scale) => {
      const mapX = (x: number) => originX + x * scale;
      const mapY = (y: number) => originY + y * scale;
      const pts = result.outerOutline.map((p) => ({
        x: mapX(p.x),
        y: mapY(result.blankHeightMm - p.y),
      }));
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.65);
      drawPolygon(doc, pts, 'FD');

      for (const b of result.bendLines) {
        doc.setDrawColor(b.isCornerSeam ? 37 : 217, b.isCornerSeam ? 99 : 119, b.isCornerSeam ? 235 : 6);
        doc.setLineWidth(b.isCornerSeam ? 0.45 : 0.3);
        doc.setLineDashPattern([2.5, 1.8], 0);
        doc.line(
          mapX(b.from.x),
          mapY(result.blankHeightMm - b.from.y),
          mapX(b.to.x),
          mapY(result.blankHeightMm - b.to.y)
        );
      }
      doc.setLineDashPattern([], 0);
    },
  });
}

// ============================================================================
// 29. CHASSIS GUSSET & DIMPLE-DIE DXF & 1:1 / FIT PDF
// ============================================================================

export function exportChassisGussetDXF(
  input: ChassisGussetInput,
  result: ChassisGussetResult,
  unit: UnitSystem
) {
  const doc = new CadDocument(ACadVersion.AC1015, true);
  if (doc.header) {
    doc.header.insUnits = unit === 'in' ? UnitsType.Inches : UnitsType.Millimeters;
    doc.header.measurementUnits = unit === 'in' ? 0 : 1;
    doc.header.lastSavedBy = 'FormMetal Chassis Gusset & Dimple-Die Designer';
  }

  const cutLayer = new Layer('CUT_OUTLINE');
  cutLayer.color = new Color(4);
  doc.layers?.add(cutLayer);

  const holeLayer = new Layer('DIMPLE_PILOT_HOLES');
  holeLayer.color = new Color(3);
  doc.layers?.add(holeLayer);

  const bendLayer = new Layer('BEND_LINES');
  bendLayer.color = new Color(2);
  doc.layers?.add(bendLayer);

  const textLayer = new Layer('ANNOTATIONS');
  textLayer.color = new Color(7);
  doc.layers?.add(textLayer);

  const sc = unit === 'in' ? 1 / 25.4 : 1;
  const s = (mm: number) => Number((mm * sc).toFixed(4));

  const poly = new LwPolyline();
  poly.layer = cutLayer;
  poly.isClosed = true;
  for (const p of result.outline) {
    poly.vertices.push(new LwPolylineVertex(new XY(s(p.x), s(p.y))));
  }
  doc.entities?.add(poly);

  for (const h of result.holes) {
    const cPoly = new LwPolyline();
    cPoly.layer = holeLayer;
    cPoly.isClosed = true;
    const r = s(h.diaMm / 2);
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      cPoly.vertices.push(new LwPolylineVertex(new XY(s(h.x) + Math.cos(a) * r, s(h.y) + Math.sin(a) * r)));
    }
    doc.entities?.add(cPoly);
  }

  if (result.bendLine) {
    const ln = new Line(
      new XYZ(s(result.bendLine.from.x), s(result.bendLine.from.y), 0),
      new XYZ(s(result.bendLine.to.x), s(result.bendLine.to.y), 0)
    );
    ln.layer = bendLayer;
    doc.entities?.add(ln);
  }

  const lbl = new TextEntity(
    `FORMMETAL CHASSIS GUSSET: ${input.legAMm}x${input.legBMm}mm (${input.includedAngleDeg} DEG) · ${result.holes.length}x D${input.dimpleHoleDiaMm}mm DIMPLE HOLES · ${input.thicknessMm}mm ${input.material.toUpperCase()}`
  );
  lbl.insertPoint = new XYZ(0, s(result.blankHeightMm + 8), 0);
  lbl.height = s(4);
  lbl.layer = textLayer;
  doc.entities?.add(lbl);

  const chunks: string[] = [];
  DxfWriter.writeToStream({ write(c: string) { chunks.push(c); } }, doc, false);
  triggerDownload(
    `formmetal-chassis-gusset-${Math.round(input.legAMm)}x${Math.round(input.legBMm)}mm.dxf`,
    chunks.join(''),
    'application/dxf;charset=utf-8'
  );
}

export function exportChassisGussetPDF(
  input: ChassisGussetInput,
  result: ChassisGussetResult,
  unit: UnitSystem,
  mode: TemplatePdfMode = '1to1'
) {
  const suffix = mode === 'fit-page' ? '-fit-page' : '-1to1';
  generateTemplatePDF({
    filename: `formmetal-chassis-gusset-${Math.round(input.legAMm)}x${Math.round(input.legBMm)}mm${suffix}.pdf`,
    title: 'CHASSIS GUSSET & DIMPLE-DIE TEMPLATE',
    unit,
    mode,
    specLines: [
      `LEGS: ${fmtLen(input.legAMm, unit, 1, 2)} × ${fmtLen(input.legBMm, unit, 1, 2)} (${input.includedAngleDeg}°)  |  CORNER RELIEF: ${fmtLen(input.cornerReliefMm, unit, 1, 2)}  |  GAUGE: ${fmtLen(input.thicknessMm, unit, 2, 3)}${input.addStiffeningFlange ? `  |  90° FLANGE: ${fmtLen(input.flangeWidthMm, unit, 1, 2)}` : ''}`,
      `DIMPLE HOLES: ${result.holes.length}× Ø${fmtLen(input.dimpleHoleDiaMm, unit, 1, 2)}  |  EDGE MARGIN: ${fmtLen(result.minEdgeClearanceMm, unit, 1, 2)}  |  NET WEIGHT: ${result.finalMassGrams} g (-${result.weightSavedPct.toFixed(1)}%)`,
    ],
    contentWidthMm: Math.max(40, result.blankWidthMm),
    contentHeightMm: Math.max(40, result.blankHeightMm),
    drawContent: (doc, originX, originY, scale) => {
      const mapX = (x: number) => originX + x * scale;
      const mapY = (y: number) => originY + y * scale;
      const pts = result.outline.map((p) => ({
        x: mapX(p.x),
        y: mapY(result.blankHeightMm - p.y),
      }));
      doc.setFillColor(241, 245, 249);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.65);
      drawPolygon(doc, pts, 'FD');

      if (result.bendLine) {
        doc.setDrawColor(217, 119, 6);
        doc.setLineWidth(0.45);
        doc.setLineDashPattern([3, 2], 0);
        doc.line(
          mapX(result.bendLine.from.x),
          mapY(result.blankHeightMm - result.bendLine.from.y),
          mapX(result.bendLine.to.x),
          mapY(result.blankHeightMm - result.bendLine.to.y)
        );
        doc.setLineDashPattern([], 0);
      }

      for (const h of result.holes) {
        const cx = mapX(h.x);
        const cy = mapY(result.blankHeightMm - h.y);
        // Outer flare guide ring
        doc.setDrawColor(148, 163, 184);
        doc.setLineWidth(0.3);
        doc.setLineDashPattern([1.5, 1.5], 0);
        doc.circle(cx, cy, (h.flareOdMm / 2) * scale, 'S');
        doc.setLineDashPattern([], 0);
        // Pilot cut circle
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(220, 38, 38);
        doc.setLineWidth(0.5);
        doc.circle(cx, cy, (h.diaMm / 2) * scale, 'FD');
        // Center cross
        doc.line(cx - 3, cy, cx + 3, cy);
        doc.line(cx, cy - 3, cx, cy + 3);
      }
    },
  });
}

// ============================================================================
// 30. CUSTOMER JOB QUOTE & MATERIAL ORDER PDF
// ============================================================================

export function exportJobQuotePDF(
  input: JobQuoteInput,
  result: JobQuoteResult,
  unit: UnitSystem
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 12;
  const cur = input.currency;

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('FABRICATION ESTIMATE & MATERIAL ORDER', margin, 10);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(`${input.jobTitle}  ·  Customer: ${input.customerName || '—'}`, margin, 17);
  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  doc.text(`REF: ${input.quoteRef || 'EST-001'}  |  ${new Date().toISOString().slice(0, 10)}`, pageW - margin, 10, {
    align: 'right',
  });

  autoTable(doc, {
    startY: 30,
    margin: { left: margin, right: margin },
    theme: 'grid',
    headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8.2 },
    head: [['Category', 'Description', 'Qty', 'Unit Cost', 'Est. Mass', 'Line Total']],
    body: input.items.map((it) => [
      it.category.replace('-', ' ').toUpperCase(),
      it.description,
      `${it.qty} ${it.unitLabel}`,
      `${cur}${it.unitCost.toFixed(2)}`,
      it.unitWeightKg > 0 ? fmtMass(it.qty * it.unitWeightKg, unit, 1) : '—',
      `${cur}${(it.qty * it.unitCost).toFixed(2)}`,
    ]),
  });

  const y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
  const isCharity = Boolean(input.charityMode);
  const summaryRows: Array<[string, string]> = [
    ['Raw Materials & Hardware', `${cur}${result.materialsCostRaw.toFixed(2)}`],
    [`Materials (+${input.materialMarkupPct}% Markup)`, `${cur}${result.materialsWithMarkup.toFixed(2)}`],
    [`Shop Labour (${result.totalLabourHours} hrs)`, `${cur}${result.labourSubtotal.toFixed(2)}`],
    ['Commercial Subtotal (Ex. Tax)', `${cur}${result.subtotalExTax.toFixed(2)}`],
  ];
  if (isCharity) {
    summaryRows.push(
      [
        `Donated Labour Sponsorship (-${input.donatedLabourPct ?? 100}%)`,
        `-${cur}${result.donatedLabourAmount.toFixed(2)}`,
      ],
      ['Net Subtotal After Sponsorship', `${cur}${result.netSubtotalExTax.toFixed(2)}`],
      [`VAT / Tax (${input.taxPct}%)`, `${cur}${result.netTaxAmount.toFixed(2)}`],
      [
        `NET PAYABLE (${input.charityName?.trim() || 'CHARITY PROCEEDS'})`,
        `${cur}${result.netGrandTotal.toFixed(2)}`,
      ]
    );
  } else {
    summaryRows.push(
      [`VAT / Tax (${input.taxPct}%)`, `${cur}${result.taxAmount.toFixed(2)}`],
      ['GRAND TOTAL ESTIMATE', `${cur}${result.grandTotal.toFixed(2)}`]
    );
  }
  summaryRows.push(['Total Estimated Mass', fmtMass(result.totalWeightKg, unit, 2)]);

  autoTable(doc, {
    startY: y,
    margin: { left: pageW - 108, right: margin },
    theme: 'grid',
    bodyStyles: { fontSize: 8.6 },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [248, 250, 252] },
      1: { halign: 'right', font: 'courier' },
    },
    body: summaryRows,
  });

  const endY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  if (input.notes?.trim()) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 58, 138);
    doc.text('NOTES & TERMS:', margin, endY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(30, 41, 59);
    const lines = doc.splitTextToSize(input.notes.trim(), pageW - margin * 2);
    doc.text(lines, margin, endY + 5);
  }

  const slug = (input.quoteRef || 'quote').replace(/[^a-zA-Z0-9._-]+/g, '-');
  doc.save(`formmetal-quote-${slug}.pdf`);
}

// ============================================================================
// CSV & SHOP CARD PDF DISPATCH FOR REFS 26–30
// ============================================================================

export function exportWorkshopFabCSV(
  activeTool: WorkshopFabToolId,
  state: WorkshopFabState,
  unit: UnitSystem
) {
  const lines: string[] = [];
  if (activeTool === 'stock-cut-optimizer') {
    const r = calculateStockCutOptimizer(state.stockCut);
    lines.push('# FormMetal 1D Tube Stock Nesting & LRA Cut List');
    lines.push('Stick_No,Piece_Label,Length_mm,Stick_Used_mm,Stick_Offcut_mm');
    for (const s of r.sticks) {
      for (const p of s.pieces) {
        lines.push([s.stickIndex, `"${p.label}"`, p.lengthMm, s.usedMm, s.offcutMm].join(','));
      }
    }
    triggerDownload(`formmetal-stock-cut-list.csv`, lines.join('\n'), 'text/csv;charset=utf-8');
  } else if (activeTool === 'wishbone-jig') {
    const r = calculateWishboneJig(state.wishbone);
    lines.push('# FormMetal Wishbone / 4-Link Jig Coordinates');
    lines.push('Parameter,Value');
    lines.push(`Pin_A_XY,"${r.pinA.x}, ${r.pinA.y}"`);
    lines.push(`Pin_B_XY,"${r.pinB.x}, ${r.pinB.y}"`);
    lines.push(`Pin_Apex_XY,"${r.pinApex.x}, ${r.pinApex.y}"`);
    lines.push(`Front_Leg_Cut_mm,${r.frontLegCutLenMm}`);
    lines.push(`Rear_Leg_Cut_mm,${r.rearLegCutLenMm}`);
    lines.push(`Apex_Included_Deg,${r.apexIncludedAngleDeg}`);
    triggerDownload(`formmetal-wishbone-jig.csv`, lines.join('\n'), 'text/csv;charset=utf-8');
  } else if (activeTool === 'square-to-round') {
    const r = calculateSquareToRound(state.squareToRound);
    lines.push('# FormMetal Square-to-Round Flat Pattern Outline Coordinates');
    lines.push('Point_Index,X_mm,Y_mm');
    r.outerOutline.forEach((p, idx) => lines.push(`${idx + 1},${p.x},${p.y}`));
    triggerDownload(`formmetal-square-to-round-coords.csv`, lines.join('\n'), 'text/csv;charset=utf-8');
  } else if (activeTool === 'chassis-gusset') {
    const r = calculateChassisGusset(state.gusset);
    lines.push('# FormMetal Chassis Gusset & Dimple-Die Spec');
    lines.push('Hole_No,Center_X_mm,Center_Y_mm,Pilot_Dia_mm,Flare_OD_mm');
    r.holes.forEach((h, i) => lines.push(`${i + 1},${h.x},${h.y},${h.diaMm},${h.flareOdMm}`));
    triggerDownload(`formmetal-chassis-gusset.csv`, lines.join('\n'), 'text/csv;charset=utf-8');
  } else if (activeTool === 'sheet-nesting') {
    const cfg = loadSheetNestConfig();
    const r = calculateSheetNesting(cfg);
    lines.push('# FormMetal Multi-Part 2D Sheet Nesting Schedule');
    lines.push('Sheet_Index,Part_Name,Source,X_mm,Y_mm,Width_mm,Height_mm,Rotated_90');
    for (const s of r.sheets) {
      for (const p of s.placedParts) {
        lines.push([s.sheetIndex, `"${p.name}"`, `"${p.sourceTool}"`, p.x, p.y, p.placedWidthMm, p.placedHeightMm, p.rotated90 ? 'YES' : 'NO'].join(','));
      }
    }
    triggerDownload(`formmetal-sheet-nesting.csv`, lines.join('\n'), 'text/csv;charset=utf-8');
  } else {
    const r = calculateJobQuote(state.jobQuote);
    lines.push('# FormMetal Material Order & Job Quote');
    lines.push(`# Quote_Ref,${state.jobQuote.quoteRef},Job,"${state.jobQuote.jobTitle}",Customer,"${state.jobQuote.customerName}"`);
    lines.push('Category,Description,Qty,Unit,Unit_Cost,Unit_Weight_Kg,Line_Total');
    for (const it of state.jobQuote.items) {
      lines.push(
        [
          it.category,
          `"${it.description}"`,
          it.qty,
          it.unitLabel,
          it.unitCost.toFixed(2),
          it.unitWeightKg.toFixed(2),
          (it.qty * it.unitCost).toFixed(2),
        ].join(',')
      );
    }
    lines.push(`,,,Materials_With_Markup,,,${r.materialsWithMarkup.toFixed(2)}`);
    lines.push(`,,,Shop_Labour,,,${r.labourSubtotal.toFixed(2)}`);
    lines.push(`,,,Commercial_Subtotal_Ex_Tax,,,${r.subtotalExTax.toFixed(2)}`);
    if (state.jobQuote.charityMode) {
      lines.push(
        `,,,"Donated_Labour_Charity (-${state.jobQuote.donatedLabourPct ?? 100}% · ${state.jobQuote.charityName || 'Charity'})",,,-${r.donatedLabourAmount.toFixed(2)}`
      );
      lines.push(`,,,Net_Subtotal_Ex_Tax,,,${r.netSubtotalExTax.toFixed(2)}`);
      lines.push(`,,,Tax,,,${r.netTaxAmount.toFixed(2)}`);
      lines.push(`,,,Net_Charity_Payable,,,${r.netGrandTotal.toFixed(2)}`);
    } else {
      lines.push(`,,,Tax,,,${r.taxAmount.toFixed(2)}`);
      lines.push(`,,,Grand_Total,,,${r.grandTotal.toFixed(2)}`);
    }
    const slug = (state.jobQuote.quoteRef || 'quote').replace(/[^a-zA-Z0-9._-]+/g, '-');
    triggerDownload(`formmetal-job-quote-${slug}-${unit}.csv`, lines.join('\n'), 'text/csv;charset=utf-8');
  }
}

export function exportWorkshopFabShopCardPDF(
  activeTool: WorkshopFabToolId,
  state: WorkshopFabState,
  unit: UnitSystem
) {
  if (activeTool === 'stock-cut-optimizer') {
    const r = calculateStockCutOptimizer(state.stockCut);
    exportStockCutLraPDF(state.stockCut, r, unit);
  } else if (activeTool === 'wishbone-jig') {
    const r = calculateWishboneJig(state.wishbone);
    exportWishboneJigPDF(state.wishbone, r, unit, 'fit-page');
  } else if (activeTool === 'square-to-round') {
    const r = calculateSquareToRound(state.squareToRound);
    exportSquareToRoundPDF(state.squareToRound, r, unit, 'fit-page');
  } else if (activeTool === 'chassis-gusset') {
    const r = calculateChassisGusset(state.gusset);
    exportChassisGussetPDF(state.gusset, r, unit, 'fit-page');
  } else if (activeTool === 'sheet-nesting') {
    const cfg = loadSheetNestConfig();
    const r = calculateSheetNesting(cfg);
    exportSheetNestPDF(cfg, r, unit);
  } else {
    const r = calculateJobQuote(state.jobQuote);
    exportJobQuotePDF(state.jobQuote, r, unit);
  }
}
