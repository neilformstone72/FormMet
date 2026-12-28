import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  BracketDesignInput,
  BracketDesignResult,
  CageAssemblyInput,
  CageAssemblyResult,
  JointProfileInput,
  JointProfileResult,
  PlateRollInput,
  PlateRollResult,
  SheetBendInput,
  SheetBendResult,
  TubeBendInput,
  TubeBendResult,
  UnitSystem,
} from '../types/engineering';
import { analyzePressBrakeSequence } from './pressBrakeSequence';
import { CarProfile } from './carProfileStorage';
import { SavedProjectRecord } from './projectStorage';
import { drawPolygon, drawPolyline, toMm } from './templatePdfExporters';
import { convertMassFromKg, formatMass, massUnitLabel } from './units';

export interface WorkshopPacketSections {
  coverAndVehicleSpec: boolean;
  cageCutListAndNesting: boolean;
  tubeBendChart: boolean;
  jointCopeWrap: boolean;
  bracketDrawing: boolean;
  sheetAndRolling: boolean;
  signOffChecklist: boolean;
}

export const DEFAULT_WORKSHOP_PACKET_SECTIONS: WorkshopPacketSections = {
  coverAndVehicleSpec: true,
  cageCutListAndNesting: true,
  tubeBendChart: true,
  jointCopeWrap: true,
  bracketDrawing: true,
  sheetAndRolling: true,
  signOffChecklist: true,
};

export interface WorkshopBuildPacketPayload {
  carProfile?: CarProfile;
  linkedProjects?: SavedProjectRecord[];
  unit: UnitSystem;
  cageInput?: CageAssemblyInput;
  cageResult?: CageAssemblyResult;
  tubeInput?: TubeBendInput;
  tubeResult?: TubeBendResult;
  jointInput?: JointProfileInput;
  jointResult?: JointProfileResult;
  bracketInput?: BracketDesignInput;
  bracketResult?: BracketDesignResult;
  sheetInput?: SheetBendInput;
  sheetResult?: SheetBendResult;
  rollingInput?: PlateRollInput;
  rollingResult?: PlateRollResult;
}

function getLastTableY(doc: jsPDF, fallback: number): number {
  const last = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
  return typeof last?.finalY === 'number' ? last.finalY : fallback;
}

function slugifyPacket(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'workshop-build'
  );
}

function drawPageHeader(
  doc: jsPDF,
  sectionLabel: string,
  carName: string,
  chassisNo: string,
  unit: UnitSystem
) {
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 12;

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 16, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text(`FORMMETAL WORKSHOP BUILD PACKET  |  ${sectionLabel.toUpperCase()}`, margin, 7.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `${carName}${chassisNo ? `  ·  Chassis / Job: ${chassisNo}` : ''}`,
    margin,
    12.6
  );

  doc.setFont('courier', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `UNITS: ${unit.toUpperCase()}  |  ${new Date().toISOString().slice(0, 10)}`,
    pageW - margin,
    7.2,
    { align: 'right' }
  );
}

function drawScaleBar(
  doc: jsPDF,
  x: number,
  y: number,
  scale: number,
  unit: UnitSystem
) {
  const candidates =
    unit === 'in'
      ? [0.25, 0.5, 1, 2, 4, 6, 12, 24]
      : [5, 10, 20, 25, 50, 100, 200, 250, 500];
  let chosen = candidates[0];
  let bestDiff = Infinity;
  for (const c of candidates) {
    const printedMm = toMm(c, unit) * scale;
    if (printedMm >= 14 && printedMm <= 50) {
      const diff = Math.abs(printedMm - 30);
      if (diff < bestDiff) {
        bestDiff = diff;
        chosen = c;
      }
    }
  }
  const barMm = Math.min(54, Math.max(12, toMm(chosen, unit) * scale));
  doc.setLineDashPattern([], 0);
  doc.setFillColor(37, 99, 235);
  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(0.28);
  doc.rect(x, y, barMm * 0.5, 2.0, 'FD');
  doc.setFillColor(255, 255, 255);
  doc.rect(x + barMm * 0.5, y, barMm * 0.5, 2.0, 'FD');

  doc.setFont('courier', 'bold');
  doc.setFontSize(6.6);
  doc.setTextColor(15, 23, 42);
  doc.text('0', x, y - 1.0);
  doc.text(`${chosen} ${unit}`, x + barMm, y - 1.0, { align: 'right' });

  const ratioLabel =
    Math.abs(scale - 1) < 0.01
      ? 'SCALE 1:1'
      : scale < 1
        ? `SCALE 1:${(1 / scale).toFixed(2)}`
        : `SCALE ${scale.toFixed(2)}:1`;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(71, 85, 105);
  doc.text(ratioLabel, x + barMm + 4, y + 1.7);
}

/**
 * Pure multi-page Printable Workshop Build Packet PDF builder.
 * Combines a Car Profile's vehicle spec, Rollcage cut lists & bar-stock nesting,
 * Tube bend charts & orthographic routing, Joint cope wrap templates, Bracket drawings,
 * Sheet Metal & Plate Rolling layouts, and a shop-floor sign-off checklist into one PDF.
 */
export function buildWorkshopBuildPacketPdf(
  payload: WorkshopBuildPacketPayload,
  sections: WorkshopPacketSections = DEFAULT_WORKSHOP_PACKET_SECTIONS
): jsPDF {
  const {
    carProfile,
    linkedProjects = [],
    unit,
    cageInput,
    cageResult,
    tubeInput,
    tubeResult,
    jointInput,
    jointResult,
    bracketInput,
    bracketResult,
    sheetInput,
    sheetResult,
    rollingInput,
    rollingResult,
  } = payload;

  const format = unit === 'in' ? 'letter' : 'a4';
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 12;
  const contentW = pageW - margin * 2;
  const dec = unit === 'in' ? 3 : 2;
  const shortDec = unit === 'in' ? 2 : 1;

  const carName = carProfile?.name?.trim() || cageInput?.projectName?.trim() || 'FormMetal Workshop Job';
  const chassisNo = carProfile?.chassisNo?.trim() || '';

  let hasStarted = false;
  const startSectionPage = (sectionTitle: string) => {
    if (hasStarted) {
      doc.addPage(format, 'portrait');
    }
    hasStarted = true;
    drawPageHeader(doc, sectionTitle, carName, chassisNo, unit);
    return 22;
  };

  // Build dynamic contents manifest for the cover sheet
  const includedManifest: Array<[string, string]> = [];
  if (sections.coverAndVehicleSpec) {
    includedManifest.push(['Vehicle Build Specification', `${carName} · Chassis, Hubs, Brakes & Drivetrain`]);
  }
  if (sections.cageCutListAndNesting && cageInput && cageResult) {
    includedManifest.push([
      'Rollcage / Chassis Cut List & Nesting',
      `${cageResult.members.length} members · ${cageResult.totalSticksNeeded} sticks · ${formatMass(cageResult.totalWeightKg, unit, 1)}`,
    ]);
  }
  if (sections.tubeBendChart && tubeInput && tubeResult) {
    includedManifest.push([
      'Tube Bend Charts & Routing Sketch',
      `${tubeResult.fabMethod.toUpperCase()} · Cut ${tubeResult.totalCutLength.toFixed(shortDec)} ${unit} · ${tubeResult.bends.length} bends`,
    ]);
  }
  if (sections.jointCopeWrap && jointInput && jointResult) {
    includedManifest.push([
      'Tube Notching / Joint Cope Wrap',
      `${jointInput.branch.shape.toUpperCase()} -> ${jointInput.main.shape.toUpperCase()} @ ${jointInput.intersectionAngleDeg}°${jointResult.dualEndEnabled ? ' (Dual-End)' : ''}`,
    ]);
  }
  if (sections.bracketDrawing && bracketInput && bracketResult) {
    includedManifest.push([
      'Bracket & Gusset Shop Drawing',
      `${bracketInput.bracketType.toUpperCase()} · ${bracketResult.flatBlankWidth.toFixed(shortDec)} × ${bracketResult.flatBlankHeight.toFixed(shortDec)} ${unit} (Qty ${bracketInput.quantity})`,
    ]);
  }
  if (sections.sheetAndRolling && ((sheetInput && sheetResult) || (rollingInput && rollingResult))) {
    includedManifest.push([
      'Sheet Metal & Plate Rolling Blanks',
      [
        sheetInput && sheetResult
          ? `Sheet ${sheetResult.totalFlatLength.toFixed(shortDec)} × ${sheetInput.bendWidth.toFixed(shortDec)} ${unit}`
          : '',
        rollingInput && rollingResult
          ? `Roll ${rollingInput.profileType} (${rollingResult.blankWidth.toFixed(shortDec)} × ${rollingResult.blankHeight.toFixed(shortDec)} ${unit})`
          : '',
      ]
        .filter(Boolean)
        .join('  |  '),
    ]);
  }
  if (sections.signOffChecklist) {
    includedManifest.push(['Workshop Fabrication & Tech Sign-Off', 'Dimensional QA, weld checks & scrutineering checklist']);
  }

  // ==========================================================================
  // SECTION 1: COVER SHEET & VEHICLE BUILD SPECIFICATION
  // ==========================================================================
  if (sections.coverAndVehicleSpec) {
    let y = startSectionPage('Cover & Vehicle Specification');

    // Hero title banner card
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.35);
    doc.roundedRect(margin, y, contentW, 20, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    doc.text(carName, margin + 4, y + 7.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    const subtitleParts = [
      carProfile?.classOrSeries || 'Motorsport & Custom Fabrication Build Packet',
      carProfile?.customerOrDriver ? `Driver / Owner: ${carProfile.customerOrDriver}` : '',
      chassisNo ? `Chassis: ${chassisNo}` : '',
    ].filter(Boolean);
    doc.text(subtitleParts.join('  ·  '), margin + 4, y + 13.5);

    doc.setFont('courier', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(37, 99, 235);
    doc.text(`${includedManifest.length} SHOP SECTIONS BUNDLED`, pageW - margin - 4, y + 7.5, {
      align: 'right',
    });

    y += 24;

    if (carProfile) {
      const hpPerTonne = Math.round(
        (carProfile.targetHp / Math.max(1, carProfile.vehicleMassKg)) * 1000
      );
      const frontKg = Math.round(carProfile.vehicleMassKg * (carProfile.staticFrontPct / 100));
      const rearKg = Math.round(carProfile.vehicleMassKg - frontKg);

      const gap = 3;
      const cardW = (contentW - gap * 3) / 4;
      const cardH = 18;
      const kpis = [
        {
          label: 'RACE MASS',
          val: formatMass(carProfile.vehicleMassKg, unit, 0),
          sub: `${carProfile.staticFrontPct}% F (${frontKg} kg) / ${100 - carProfile.staticFrontPct}% R`,
        },
        {
          label: 'POWER-TO-WEIGHT',
          val: `${hpPerTonne} HP/t`,
          sub: `${carProfile.targetHp} HP · ${carProfile.engineTorqueNm} Nm`,
        },
        {
          label: 'WHEELBASE / TRACK',
          val: `${carProfile.wheelbaseMm} mm`,
          sub: `F ${carProfile.frontTrackMm} / R ${carProfile.rearTrackMm} mm`,
        },
        {
          label: 'HUB PCD & BRAKES',
          val: `${carProfile.hubNumStuds}×${carProfile.hubPcdMm} · ${carProfile.wheelRimDiaIn}"`,
          sub: `Discs Ø${carProfile.frontDiscDiaMm}F / Ø${carProfile.rearDiscDiaMm}R`,
        },
      ];

      kpis.forEach((k, idx) => {
        const kx = margin + idx * (cardW + gap);
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.3);
        doc.roundedRect(kx, y, cardW, cardH, 1.2, 1.2, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.3);
        doc.setTextColor(100, 116, 139);
        doc.text(k.label, kx + 2.5, y + 4.8);

        doc.setFont('courier', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(15, 23, 42);
        doc.text(k.val, kx + 2.5, y + 10.8);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.8);
        doc.setTextColor(71, 85, 105);
        doc.text(k.sub, kx + 2.5, y + 15.5);
      });

      y += cardH + 5;

      autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin },
        theme: 'grid',
        headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 8, fontStyle: 'bold' },
        bodyStyles: { fontSize: 7.8, textColor: [15, 23, 42], cellPadding: 2.0 },
        tableWidth: 'auto',
        columnStyles: {
          0: { fontStyle: 'bold', cellWidth: 38, fillColor: [248, 250, 252] },
          1: { cellWidth: 'auto' },
          2: { fontStyle: 'bold', cellWidth: 38, fillColor: [248, 250, 252] },
          3: { cellWidth: 'auto' },
        },
        head: [[{ content: 'Vehicle Engineering Reference', colSpan: 4 }]],
        body: [
          ['Drivetrain / Final Drive', `${carProfile.driveType.toUpperCase()} · ${carProfile.finalDrive.toFixed(2)}:1`, 'Engine Spec', `${carProfile.engineDisplacementCc} cc (${carProfile.cylinders}-cyl) · ${carProfile.firingOrder}`],
          ['Corner Weights (Est.)', `FL/FR ~${Math.round(frontKg / 2)} kg · RL/RR ~${Math.round(rearKg / 2)} kg`, 'CG Height', `${carProfile.cgHeightMm} mm`],
          ['Wheel Barrel / Spoke', `ID Ø${carProfile.wheelBarrelInnerDiaMm} mm · Spoke ${carProfile.wheelSpokeXClearanceMm} mm`, 'Hub Spigot / Flange', `Ø${carProfile.hubSpigotDiaMm} / Ø${carProfile.hubFlangeDiaMm} mm (Stud Ø${carProfile.hubStudHoleDiaMm})`],
          ['Upright Lug Centers', `${carProfile.knuckleLugsCentersMm} mm (M${carProfile.knuckleBoltDiaMm} @ R${carProfile.knuckleRadiusFromAxleMm})`, 'Brake Bias / Decel', `${carProfile.frontBrakeBiasPct}% Front @ ${carProfile.targetDecelG.toFixed(2)} g`],
          ...(carProfile.lastQuoteSummary
            ? [[
                'Attached Shop Quote',
                `${carProfile.lastQuoteSummary.quoteRef} · ${carProfile.lastQuoteSummary.jobTitle}`,
                'Quoted Total',
                `${carProfile.lastQuoteSummary.currency}${carProfile.lastQuoteSummary.grandTotal.toFixed(2)} (${carProfile.lastQuoteSummary.itemCount} items)`,
              ]]
            : []),
        ],
      });
      y = getLastTableY(doc, y + 40) + 6;
    }

    // Packet Contents Index
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8, fontStyle: 'bold' },
      bodyStyles: { fontSize: 7.8, textColor: [15, 23, 42], cellPadding: 2.2 },
      columnStyles: {
        0: { cellWidth: 12, halign: 'center', fontStyle: 'bold', font: 'courier' },
        1: { cellWidth: 64, fontStyle: 'bold' },
      },
      head: [['#', 'Packet Section', 'Included Shop-Floor Data']],
      body: includedManifest.map(([sec, desc], idx) => [String(idx + 1).padStart(2, '0'), sec, desc]),
    });
    y = getLastTableY(doc, y + 40) + 6;

    // Linked saved projects for this Car Profile
    if (linkedProjects.length > 0 && y < pageH - 42) {
      autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin },
        theme: 'grid',
        headStyles: { fillColor: [51, 65, 85], textColor: 255, fontSize: 7.8, fontStyle: 'bold' },
        bodyStyles: { fontSize: 7.5, textColor: [15, 23, 42], cellPadding: 1.8 },
        head: [['Linked Car Projects', 'Primary Workspace', 'Units', 'Last Updated']],
        body: linkedProjects.slice(0, 10).map((p) => [
          p.name,
          p.activeTab.toUpperCase(),
          p.unit.toUpperCase(),
          p.updatedAt.slice(0, 10),
        ]),
      });
    }
  }

  // ==========================================================================
  // SECTION 2: ROLLCAGE / CHASSIS MASTER CUT LIST & BAR-STOCK NESTING
  // ==========================================================================
  if (sections.cageCutListAndNesting && cageInput && cageResult) {
    let y = startSectionPage('Master Cut List & Bar-Stock Nesting');

    // Summary line
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`${cageInput.projectName}  (${cageInput.ruleStandard.toUpperCase()})`, margin, y + 3);

    doc.setFont('courier', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Members: ${cageResult.members.length}  |  Sticks Required: ${cageResult.totalSticksNeeded}  |  Total Cut Stock: ${cageResult.totalCutStockLength.toFixed(1)} ${unit}  |  Assembly Mass: ${formatMass(cageResult.totalWeightKg, unit, 1)}`,
      margin,
      y + 8
    );
    y += 12;

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin, bottom: 16 },
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 7.2, fontStyle: 'bold' },
      bodyStyles: { fontSize: 7.0, textColor: [15, 23, 42], cellPadding: 1.6 },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center', font: 'courier', fontStyle: 'bold' },
        1: { cellWidth: 15, font: 'courier', fontStyle: 'bold' },
        2: { cellWidth: 36 },
        3: { cellWidth: 22, font: 'courier' },
        4: { cellWidth: 18, halign: 'right', font: 'courier', fontStyle: 'bold' },
        5: { cellWidth: 15, font: 'courier', halign: 'center' },
      },
      head: [['Step', 'Code', 'Member', `OD×Wall (${unit})`, `Cut (${unit})`, 'Stick', 'Bends & Coping']],
      body: cageResult.members.map((m) => {
        const bendStr =
          m.bends.length > 0
            ? m.bends
                .map((b, i) => `B${i + 1}:${b.bendAngleDeg.toFixed(0)}°(Pull ${b.overbendAngleDeg.toFixed(1)}°)`)
                .join(', ')
            : 'Straight';
        const copeParts: string[] = [];
        if (m.startCope) copeParts.push(`A:${m.startCope.targetMemberCode}@${m.startCope.intersectionAngleDeg.toFixed(0)}°`);
        if (m.endCope) copeParts.push(`B:${m.endCope.targetMemberCode}@${m.endCope.intersectionAngleDeg.toFixed(0)}°`);
        return [
          String(m.spec.stepOrder),
          m.spec.code,
          m.spec.name,
          `${m.spec.outerDiameter.toFixed(shortDec)}×${m.spec.wallThickness.toFixed(dec)}`,
          m.cutLength.toFixed(shortDec),
          m.assignedStickId ?? '-',
          [bendStr, ...copeParts].join(' · '),
        ];
      }),
    });

    y = getLastTableY(doc, y + 60) + 6;

    // Rotary-Draw Bend Setup Table for every bent cage member
    const bentCageMembers = cageResult.members.filter((m) => m.bends.length > 0);
    if (bentCageMembers.length > 0) {
      if (y > pageH - 46) {
        y = startSectionPage('Rotary-Draw Bend Operator Schedule');
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text('Rotary-Draw Bend Schedule (SOB / Die / EOB from End A)', margin, y);
      y += 3.5;

      const bendBody: string[][] = [];
      for (const m of bentCageMembers) {
        m.bends.forEach((b, idx) => {
          bendBody.push([
            m.spec.code,
            `B${idx + 1}/${m.bends.length}`,
            b.sobPosition.toFixed(shortDec),
            b.dieMarkPosition.toFixed(shortDec),
            b.eobPosition.toFixed(shortDec),
            `${b.bendAngleDeg.toFixed(1)}°`,
            `${b.overbendAngleDeg.toFixed(1)}°`,
            b.clr.toFixed(shortDec),
            `${b.rotationDeg.toFixed(1)}°`,
          ]);
        });
      }

      autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin, bottom: 16 },
        theme: 'grid',
        headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 6.9, fontStyle: 'bold' },
        bodyStyles: { fontSize: 6.8, textColor: [15, 23, 42], font: 'courier', cellPadding: 1.5 },
        head: [
          [
            'Code',
            'Bend',
            `SOB (${unit})`,
            `Die (${unit})`,
            `EOB (${unit})`,
            'Target',
            'Pull °',
            `CLR (${unit})`,
            'Plane Rot.',
          ],
        ],
        body: bendBody,
      });
      y = getLastTableY(doc, y + 36) + 6;
    }

    // Bar-stock stick nesting visual bars
    if (cageResult.sticks.length > 0) {
      if (y > pageH - 42) {
        y = startSectionPage('Bar-Stock Stick Nesting Plan');
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text('Bar-Stock Nesting & Saw Cut Sequence', margin, y);
      y += 4.5;

      const palette: Array<[number, number, number]> = [
        [37, 99, 235],
        [15, 118, 110],
        [79, 70, 229],
        [2, 132, 199],
        [51, 65, 85],
      ];

      for (const st of cageResult.sticks) {
        if (y > pageH - 28) {
          y = startSectionPage('Bar-Stock Stick Nesting Plan (Cont.)');
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.4);
        doc.setTextColor(15, 23, 42);
        doc.text(
          `${st.stickId} — ${st.outerDiameter.toFixed(shortDec)}×${st.wallThickness.toFixed(dec)} ${unit} (${st.materialName})`,
          margin,
          y + 3
        );
        doc.setFont('courier', 'normal');
        doc.setFontSize(7.0);
        doc.setTextColor(71, 85, 105);
        doc.text(
          `Used ${st.usedLength.toFixed(1)} / ${st.stockLength.toFixed(0)} ${unit} · Drop ${st.remainingDrop.toFixed(1)} ${unit} (${st.wastePct.toFixed(1)}% waste)`,
          pageW - margin,
          y + 3,
          { align: 'right' }
        );

        const barY = y + 4.5;
        const barH = 7.5;
        doc.setFillColor(241, 245, 249);
        doc.setDrawColor(148, 163, 184);
        doc.setLineWidth(0.25);
        doc.rect(margin, barY, contentW, barH, 'FD');

        st.cuts.forEach((c, idx) => {
          const xStart = margin + (c.startPos / Math.max(1, st.stockLength)) * contentW;
          const segW = Math.max(1.2, (c.cutLength / Math.max(1, st.stockLength)) * contentW);
          const col = palette[idx % palette.length];
          doc.setFillColor(col[0], col[1], col[2]);
          doc.setDrawColor(255, 255, 255);
          doc.setLineWidth(0.25);
          doc.rect(xStart, barY + 0.5, segW, barH - 1.0, 'FD');

          if (segW >= 14) {
            doc.setFont('courier', 'bold');
            doc.setFontSize(6.2);
            doc.setTextColor(255, 255, 255);
            doc.text(
              segW >= 24 ? `${c.memberCode} (${c.cutLength.toFixed(0)})` : c.memberCode,
              xStart + segW * 0.5,
              barY + 4.8,
              { align: 'center' }
            );
          }
        });

        y += 15;
      }
    }

    // Optional fabricated floor plates / panels
    if (cageResult.fabricatedPanels && cageResult.fabricatedPanels.length > 0) {
      if (y > pageH - 40) {
        y = startSectionPage('Chassis Plate & Floor Panels');
      }
      const scaleFromMm = unit === 'in' ? 1 / 25.4 : 1;
      autoTable(doc, {
        startY: y + 2,
        margin: { left: margin, right: margin, bottom: 16 },
        theme: 'grid',
        headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 7.4, fontStyle: 'bold' },
        bodyStyles: { fontSize: 7.2, textColor: [15, 23, 42], cellPadding: 1.8 },
        head: [['Fabricated Plate / Panel', `T (${unit})`, `Flat L×W (${unit})`, 'Bends', `Mass (${massUnitLabel(unit)})`, 'Notes']],
        body: cageResult.fabricatedPanels.map((p) => [
          p.name,
          (p.thicknessMm * scaleFromMm).toFixed(dec),
          `${(p.flatLengthMm * scaleFromMm).toFixed(shortDec)} × ${(p.widthMm * scaleFromMm).toFixed(shortDec)}`,
          String(p.bendsCount),
          convertMassFromKg(p.weightKg, unit).toFixed(2),
          p.notes,
        ]),
      });
    }
  }

  // ==========================================================================
  // SECTION 3: TUBE BEND CHARTS & ORTHOGRAPHIC ROUTING
  // ==========================================================================
  if (sections.tubeBendChart && tubeInput && tubeResult) {
    let y = startSectionPage('Tube Bend Charts & Routing');

    doc.setFont('courier', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(51, 65, 85);
    doc.text(
      `SECTION: ${tubeInput.shape.toUpperCase()} ${tubeInput.outerDiameter.toFixed(dec)}${tubeInput.shape === 'rectangular' ? `×${tubeInput.widthPerp.toFixed(dec)}` : ''} × ${tubeInput.wallThickness.toFixed(dec)} ${unit}  |  CLR: ${tubeInput.centerlineRadius.toFixed(shortDec)} ${unit}  |  CUT LEN: ${tubeResult.totalCutLength.toFixed(shortDec)} ${unit}`,
      margin,
      y + 3
    );
    doc.setFont('courier', 'normal');
    doc.text(
      `METHOD: ${tubeResult.fabMethod.toUpperCase()}  |  D/T: ${tubeResult.dOverTRatio.toFixed(1)}  |  CLR/D: ${tubeResult.clrOverDRatio.toFixed(2)}  |  OUTER WALL THIN: ${tubeResult.outerWallThinningPct.toFixed(1)}%  |  WRINKLE: ${tubeResult.wrinkleRisk.toUpperCase()}`,
      margin,
      y + 7.5
    );
    y += 11;

    // 2D Plan (X-Y) & Elevation (X-Z) Centerline Routing Sketch Box
    const boxH = 56;
    const halfW = (contentW - 4) * 0.5;
    const drawOrthoView = (
      bx: number,
      by: number,
      bw: number,
      bh: number,
      title: string,
      pts: Array<{ u: number; v: number }>
    ) => {
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.25);
      doc.rect(bx, by, bw, bh, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.2);
      doc.setTextColor(51, 65, 85);
      doc.text(title, bx + 2.5, by + 4.5);

      if (pts.length < 2) return;
      let minU = Infinity,
        maxU = -Infinity,
        minV = Infinity,
        maxV = -Infinity;
      for (const p of pts) {
        if (p.u < minU) minU = p.u;
        if (p.u > maxU) maxU = p.u;
        if (p.v < minV) minV = p.v;
        if (p.v > maxV) maxV = p.v;
      }
      const spanU = Math.max(1e-3, maxU - minU);
      const spanV = Math.max(1e-3, maxV - minV);
      const pad = 7;
      const sc = Math.min((bw - pad * 2) / spanU, (bh - pad * 2 - 4) / spanV);
      const ox = bx + (bw - spanU * sc) * 0.5;
      const oy = by + 5 + (bh - 5 - spanV * sc) * 0.5;

      const mapped = pts.map((p) => ({
        x: ox + (p.u - minU) * sc,
        y: oy + (maxV - p.v) * sc,
      }));

      // Thick outer tube stroke + crisp blue centerline
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(Math.max(1.2, Math.min(3.5, tubeInput.outerDiameter * sc)));
      drawPolyline(doc, mapped);

      doc.setDrawColor(37, 99, 235);
      doc.setLineWidth(0.45);
      drawPolyline(doc, mapped);

      // Start (green) & End (red) markers
      doc.setFillColor(22, 163, 74);
      doc.circle(mapped[0].x, mapped[0].y, 1.1, 'F');
      doc.setFillColor(220, 38, 38);
      doc.circle(mapped[mapped.length - 1].x, mapped[mapped.length - 1].y, 1.1, 'F');
    };

    const cl = tubeResult.centerline3D;
    drawOrthoView(
      margin,
      y,
      halfW,
      boxH,
      'PLAN VIEW (X–Y)',
      cl.map((p) => ({ u: p.x, v: p.y }))
    );
    drawOrthoView(
      margin + halfW + 4,
      y,
      halfW,
      boxH,
      'ELEVATION VIEW (X–Z)',
      cl.map((p) => ({ u: p.x, v: p.z }))
    );
    y += boxH + 5;

    // Bend / Cut Schedule Table per fabrication mode
    if (tubeResult.fabMethod === 'pie-cut' && tubeResult.pieCutPlan) {
      autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin, bottom: 16 },
        theme: 'grid',
        headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 7.4, fontStyle: 'bold' },
        bodyStyles: { fontSize: 7.2, font: 'courier', textColor: [15, 23, 42], cellPadding: 1.8 },
        head: [['Bend', 'Angle', 'Slices', 'Saw Miter', 'Flip', 'Twist/Jnt', `L_out (${unit})`, `L_cl (${unit})`, `L_in (${unit})`]],
        body: tubeResult.pieCutPlan.bends.map((bp) => [
          `B${bp.bendIndex + 1}`,
          `${bp.bendAngleDeg.toFixed(1)}°`,
          `${bp.pieceCount}`,
          `${bp.sawMiterAngleDeg.toFixed(2)}°`,
          `${bp.cutFlipRotationDeg.toFixed(0)}°`,
          `${bp.segmentTwistDeg.toFixed(1)}°`,
          bp.outerLength.toFixed(dec),
          bp.centerlineLength.toFixed(dec),
          bp.innerLength.toFixed(dec),
        ]),
      });
    } else if (tubeResult.fabMethod === 'preformed-weld' && tubeResult.preformedPlan) {
      autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin, bottom: 16 },
        theme: 'grid',
        headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 7.4, fontStyle: 'bold' },
        bodyStyles: { fontSize: 7.2, font: 'courier', textColor: [15, 23, 42], cellPadding: 1.8 },
        head: [['Cut', 'Stock #', 'Angle', `CLR (${unit})`, `Extrados Arc`, `Intrados Arc`, `Chord`, `Ext Start -> End`]],
        body: tubeResult.preformedPlan.bendCuts.map((c) => [
          c.subIndex > 1 ? `B${c.bendIndex + 1}.${c.subIndex}` : `B${c.bendIndex + 1}`,
          `#${c.stockUnitIndex}`,
          `${c.bendAngleDeg.toFixed(1)}°`,
          c.clr.toFixed(shortDec),
          c.extradosArc.toFixed(shortDec),
          c.intradosArc.toFixed(shortDec),
          c.chordLength.toFixed(shortDec),
          `${c.extradosStartMark.toFixed(shortDec)} -> ${c.extradosEndMark.toFixed(shortDec)}`,
        ]),
      });
    } else {
      autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin, bottom: 16 },
        theme: 'grid',
        headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 6.8, fontStyle: 'bold', cellPadding: 1.4 },
        bodyStyles: { fontSize: 6.8, font: 'courier', textColor: [15, 23, 42], cellPadding: 1.4 },
        head: [['Bend', 'Target °', 'Pull °', 'Rot °', `CLR (${unit})`, `Arc (${unit})`, `SOB (${unit})`, `EOB (${unit})`, 'Die Index']],
        body: tubeResult.bends.map((b) => [
          `B${b.index + 1}`,
          `${b.bendAngleDeg.toFixed(1)}°`,
          `${b.overbendAngleDeg.toFixed(1)}°`,
          `${b.rotationDeg.toFixed(1)}°`,
          b.clr.toFixed(shortDec),
          b.arcLength.toFixed(shortDec),
          b.sobPosition.toFixed(shortDec),
          b.eobPosition.toFixed(shortDec),
          b.dieMarkPosition.toFixed(shortDec),
        ]),
      });
    }

    y = getLastTableY(doc, y + 40) + 6;

    // Also include Rollcage bent tube summary table if cage has bent members
    if (cageResult) {
      const bentCageRows: string[][] = [];
      for (const m of cageResult.members) {
        m.bends.forEach((b, idx) => {
          bentCageRows.push([
            m.spec.code,
            `B${idx + 1}`,
            `${m.spec.outerDiameter.toFixed(shortDec)}×${m.spec.wallThickness.toFixed(dec)}`,
            `${b.bendAngleDeg.toFixed(1)}°`,
            `${b.overbendAngleDeg.toFixed(1)}°`,
            `${b.rotationDeg.toFixed(0)}°`,
            b.sobPosition.toFixed(shortDec),
            b.eobPosition.toFixed(shortDec),
          ]);
        });
      }
      if (bentCageRows.length > 0) {
        if (y > pageH - 48) {
          y = startSectionPage('Rollcage Bent Members Schedule');
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.8);
        doc.setTextColor(15, 23, 42);
        doc.text('Rollcage / Chassis Bent Tube Schedule', margin, y);
        autoTable(doc, {
          startY: y + 3,
          margin: { left: margin, right: margin, bottom: 16 },
          theme: 'grid',
          headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 7.2, fontStyle: 'bold' },
          bodyStyles: { fontSize: 7.0, font: 'courier', textColor: [15, 23, 42], cellPadding: 1.6 },
          head: [['Tube', 'Bend', `OD×Wall`, 'Target °', 'Pull °', 'Rot °', `SOB (${unit})`, `EOB (${unit})`]],
          body: bentCageRows,
        });
      }
    }
  }

  // ==========================================================================
  // SECTION 4: TUBE NOTCHING / JOINT COPE WRAP TEMPLATE
  // ==========================================================================
  if (sections.jointCopeWrap && jointInput && jointResult) {
    let y = startSectionPage('Tube Notching / Joint Cope Wrap');

    const dual = Boolean(jointResult.dualEndEnabled && jointResult.endBResult);
    const endB = jointResult.endBResult;

    doc.setFont('courier', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(51, 65, 85);
    doc.text(
      `BRANCH: ${jointInput.branch.shape.toUpperCase()} ${jointInput.branch.height}×${jointInput.branch.width} (t=${jointInput.branch.wallThickness} ${unit})  ->  MAIN: ${jointInput.main.shape.toUpperCase()} ${jointInput.main.height}×${jointInput.main.width} ${unit}`,
      margin,
      y + 3
    );
    doc.setFont('courier', 'normal');
    doc.text(
      dual
        ? `END A: ${jointInput.intersectionAngleDeg}°  |  END B: ${jointInput.endB?.intersectionAngleDeg ?? jointInput.intersectionAngleDeg}° (Clock ${jointInput.endBRotationDeg ?? 0}°)  |  TIP-TO-TIP: ${(jointResult.tipToTipLength ?? 0).toFixed(shortDec)} ${unit}  |  PERIM: ${jointResult.branchPerimeter.toFixed(shortDec)} ${unit}`
        : `ANGLE: ${jointInput.intersectionAngleDeg}°  |  OFFSET: ${jointInput.lateralOffset} ${unit}  |  ROOT GAP: ${jointInput.rootGap} ${unit}  |  PERIMETER: ${jointResult.branchPerimeter.toFixed(shortDec)} ${unit}`,
      margin,
      y + 7.5
    );
    y += 11;

    // Scaled wrap-around vector drawing frame
    const frameH = dual ? 92 : 66;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.rect(margin, y, contentW, frameH, 'FD');

    const collarMm = 28;
    const perimMm = Math.max(15, toMm(jointResult.branchPerimeter, unit));
    const spanAMm = toMm(jointResult.cutDepthSpan, unit);
    const hAMm = collarMm + spanAMm;
    const gapMm = 18;
    const hBMm = dual && endB ? collarMm + toMm(endB.cutDepthSpan, unit) : 0;
    const totalHMm = hAMm + (dual ? gapMm + hBMm : 0);

    const drawPadX = 10;
    const drawPadTop = 10;
    const drawPadBot = 12;
    const scale = Math.min(
      (contentW - drawPadX * 2) / perimMm,
      (frameH - drawPadTop - drawPadBot) / Math.max(10, totalHMm),
      1.0
    );

    const ox = margin + (contentW - perimMm * scale) * 0.5;
    const topYA = y + drawPadTop + (frameH - drawPadTop - drawPadBot - totalHMm * scale) * 0.5;
    const maxCutYA = topYA + hAMm * scale;
    const w = perimMm * scale;
    const botAll = dual ? maxCutYA + (gapMm + hBMm) * scale : maxCutYA;

    // Quarter-turn alignment guides
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.2);
    doc.setLineDashPattern([2, 1.5], 0);
    [0, 0.25, 0.5, 0.75, 1.0].forEach((frac) => {
      const gx = ox + frac * w;
      doc.line(gx, topYA, gx, botAll);
      doc.setFont('courier', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(71, 85, 105);
      doc.text(`${Math.round(frac * 360)}°`, gx, topYA - 2, { align: 'center' });
    });
    doc.setLineDashPattern([], 0);

    // End A box + curves
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.25);
    doc.rect(ox, topYA, w, hAMm * scale, 'S');

    const innerAPts = jointResult.samples.map((s) => ({
      x: ox + toMm(s.perimeterPos, unit) * scale,
      y: maxCutYA - toMm(s.zInner - jointResult.minZOuter, unit) * scale,
    }));
    doc.setDrawColor(217, 119, 6);
    doc.setLineWidth(0.32);
    doc.setLineDashPattern([2.2, 1.4], 0);
    drawPolyline(doc, innerAPts);

    const outerAPts = jointResult.samples.map((s) => ({
      x: ox + toMm(s.perimeterPos, unit) * scale,
      y: maxCutYA - toMm(s.zOuter - jointResult.minZOuter, unit) * scale,
    }));
    doc.setLineDashPattern([], 0);
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.55);
    drawPolyline(doc, outerAPts);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(15, 23, 42);
    doc.text(`END A (${jointInput.intersectionAngleDeg}°)`, ox + 2, topYA + 4.5);

    if (dual && endB) {
      const topYB = maxCutYA + gapMm * scale;
      const botYB = topYB + hBMm * scale;
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.25);
      doc.rect(ox, topYB, w, hBMm * scale, 'S');

      const innerBPts = endB.samples.map((s) => ({
        x: ox + toMm(s.perimeterPos, unit) * scale,
        y: topYB + toMm(s.zInner - endB.minZOuter, unit) * scale,
      }));
      doc.setDrawColor(217, 119, 6);
      doc.setLineWidth(0.32);
      doc.setLineDashPattern([2.2, 1.4], 0);
      drawPolyline(doc, innerBPts);

      const outerBPts = endB.samples.map((s) => ({
        x: ox + toMm(s.perimeterPos, unit) * scale,
        y: topYB + toMm(s.zOuter - endB.minZOuter, unit) * scale,
      }));
      doc.setLineDashPattern([], 0);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.55);
      drawPolyline(doc, outerBPts);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.8);
      doc.setTextColor(15, 23, 42);
      doc.text(
        `END B (${jointInput.endB?.intersectionAngleDeg ?? jointInput.intersectionAngleDeg}° · Clock ${jointInput.endBRotationDeg ?? 0}°)`,
        ox + 2,
        botYB - 2.2
      );
    }

    drawScaleBar(doc, margin + 4, y + frameH - 5.5, scale, unit);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'Solid = Outer Wall Cut Line  |  Dashed Amber = Inner Wall  |  Use 1:1 Wrap PDF for direct paper wrap',
      pageW - margin - 4,
      y + frameH - 3.8,
      { align: 'right' }
    );

    y += frameH + 5;

    // 12-station circumferential offset coordinate table (every 30 deg)
    const step = Math.max(1, Math.round(jointResult.samples.length / 12));
    const sampledRows: string[][] = [];
    for (let i = 0; i < jointResult.samples.length; i += step) {
      const s = jointResult.samples[i];
      const sb = dual && endB ? endB.samples[i] : undefined;
      if (dual && endB && sb) {
        sampledRows.push([
          `${s.angleDeg.toFixed(0)}°`,
          s.perimeterPos.toFixed(shortDec),
          (s.zOuter - jointResult.minZOuter).toFixed(dec),
          (s.zInner - jointResult.minZOuter).toFixed(dec),
          `${s.bevelAngleDeg.toFixed(1)}°`,
          (sb.zOuter - endB.minZOuter).toFixed(dec),
          `${sb.bevelAngleDeg.toFixed(1)}°`,
        ]);
      } else {
        sampledRows.push([
          `${s.angleDeg.toFixed(0)}°`,
          s.perimeterPos.toFixed(shortDec),
          (s.zOuter - jointResult.minZOuter).toFixed(dec),
          (s.zInner - jointResult.minZOuter).toFixed(dec),
          `${s.bevelAngleDeg.toFixed(1)}°`,
          `${s.dihedralDeg.toFixed(1)}°`,
        ]);
      }
    }

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin, bottom: 16 },
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 7.2, fontStyle: 'bold' },
      bodyStyles: { fontSize: 7.0, font: 'courier', textColor: [15, 23, 42], cellPadding: 1.6 },
      head: dual
        ? [['Clock °', `Perim (${unit})`, `End A Out`, `End A In`, 'Bevel A', `End B Out`, 'Bevel B']]
        : [['Clock °', `Perim (${unit})`, `Outer Offset (${unit})`, `Inner Offset (${unit})`, 'Wall Bevel', 'Dihedral']],
      body: sampledRows,
    });
  }

  // ==========================================================================
  // SECTION 5: BRACKET & GUSSET SHOP DRAWING
  // ==========================================================================
  if (sections.bracketDrawing && bracketInput && bracketResult) {
    let y = startSectionPage('Bracket & Gusset Shop Drawing');

    doc.setFont('courier', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(51, 65, 85);
    doc.text(
      `TYPE: ${bracketInput.bracketType.toUpperCase()}  |  FLAT BLANK: ${bracketResult.flatBlankWidth.toFixed(dec)} × ${bracketResult.flatBlankHeight.toFixed(dec)} ${unit}  |  PLATE T: ${bracketInput.thickness.toFixed(dec)} ${unit}  |  QTY: ${bracketInput.quantity}`,
      margin,
      y + 3
    );
    doc.setFont('courier', 'normal');
    doc.text(
      `K-FACTOR: ${bracketResult.effectiveKFactor.toFixed(3)}  |  BEND ALLOWANCE: ${bracketResult.bendAllowance.toFixed(dec)} ${unit}  |  BOLT TEAR-OUT: ${bracketResult.singleBoltTearoutKN.toFixed(1)} kN  |  MASS: ${formatMass(bracketResult.partMassKg, unit, 3)} ea`,
      margin,
      y + 7.5
    );
    y += 11;

    // Vector flat drawing box
    const boxH = 92;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.rect(margin, y, contentW, boxH, 'FD');

    const wMm = Math.max(8, toMm(bracketResult.flatBlankWidth, unit));
    const hMm = Math.max(8, toMm(bracketResult.flatBlankHeight, unit));
    const pad = 12;
    const scale = Math.min((contentW - pad * 2) / wMm, (boxH - pad * 2 - 6) / hMm, 1.0);
    const ox = margin + (contentW - wMm * scale) * 0.5;
    const oy = y + 8 + (boxH - 18 - hMm * scale) * 0.5;

    const toPdf = (p: { x: number; y: number }) => ({
      x: ox + toMm(p.x, unit) * scale,
      y: oy + (hMm - toMm(p.y, unit)) * scale,
    });

    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.5);
    doc.setLineDashPattern([], 0);
    drawPolygon(doc, bracketResult.flatOutlinePts.map(toPdf), 'FD');

    // Bend lines
    if (bracketResult.bendLines.length > 0) {
      doc.setDrawColor(37, 99, 235);
      doc.setLineWidth(0.45);
      doc.setLineDashPattern([3.2, 1.6], 0);
      for (const b of bracketResult.bendLines) {
        const p1 = toPdf({ x: b.x1, y: b.y1 });
        const p2 = toPdf({ x: b.x2, y: b.y2 });
        doc.line(p1.x, p1.y, p2.x, p2.y);
      }
      doc.setLineDashPattern([], 0);
    }

    // Bolt & lightening holes
    for (const h of bracketResult.flatHoles) {
      const c = toPdf({ x: h.x, y: h.y });
      const r = toMm(h.dia * 0.5, unit) * scale;
      const cr = Math.min(Math.max(1.5, r * 0.7), 3.2);
      doc.setFillColor(255, 255, 255);
      if (h.kind === 'lightening') {
        doc.setDrawColor(37, 99, 235);
      } else {
        doc.setDrawColor(15, 23, 42);
      }
      doc.setLineWidth(0.4);
      doc.circle(c.x, c.y, r, 'FD');

      doc.setDrawColor(220, 38, 38);
      doc.setLineWidth(0.22);
      doc.line(c.x - cr, c.y, c.x + cr, c.y);
      doc.line(c.x, c.y - cr, c.x, c.y + cr);
    }

    drawScaleBar(doc, margin + 4, y + boxH - 5.5, scale, unit);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Holes: ${bracketResult.flatHoles.length}  |  Bend Lines: ${bracketResult.bendLines.length}  |  Red Crosshairs = Drill Centers`,
      pageW - margin - 4,
      y + boxH - 3.8,
      { align: 'right' }
    );

    y += boxH + 6;

    // Hole Coordinate & Fabrication Spec Table
    if (bracketResult.flatHoles.length > 0) {
      autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin, bottom: 16 },
        theme: 'grid',
        headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 7.4, fontStyle: 'bold' },
        bodyStyles: { fontSize: 7.2, font: 'courier', textColor: [15, 23, 42], cellPadding: 1.8 },
        head: [['Hole #', 'Feature Type', `Center X (${unit})`, `Center Y (${unit})`, `Diameter (${unit})`]],
        body: bracketResult.flatHoles.map((h, i) => [
          `H${i + 1}`,
          h.kind.toUpperCase(),
          h.x.toFixed(dec),
          h.y.toFixed(dec),
          h.dia.toFixed(dec),
        ]),
      });
    }
  }

  // ==========================================================================
  // SECTION 6: SHEET METAL FLAT PATTERN & PLATE ROLLING BLANKS
  // ==========================================================================
  if (sections.sheetAndRolling && ((sheetInput && sheetResult) || (rollingInput && rollingResult))) {
    let y = startSectionPage('Sheet Metal & Plate Rolling Blanks');

    if (sheetInput && sheetResult) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.2);
      doc.setTextColor(15, 23, 42);
      doc.text('A. Sheet Metal Flat Pattern & Press Brake Schedule', margin, y + 2.5);
      doc.setFont('courier', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      doc.text(
        `Blank: ${sheetResult.totalFlatLength.toFixed(dec)} × ${sheetInput.bendWidth.toFixed(shortDec)} ${unit}  |  T: ${sheetInput.thickness.toFixed(dec)} ${unit}  |  V-Die: ${sheetResult.usedVDie.toFixed(shortDec)} ${unit}  |  Tonnage: ${sheetResult.totalTonnageKN.toFixed(1)} kN`,
        margin,
        y + 7
      );
      y += 10;

      // Vector flat blank diagram
      const boxH = 44;
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.28);
      doc.rect(margin, y, contentW, boxH, 'FD');

      const bwMm = Math.max(10, toMm(sheetResult.totalFlatLength, unit));
      const bhMm = Math.max(10, toMm(sheetInput.bendWidth, unit));
      const sc = Math.min((contentW - 18) / bwMm, (boxH - 18) / bhMm, 1.0);
      const ox = margin + (contentW - bwMm * sc) * 0.5;
      const oy = y + 8 + (boxH - 18 - bhMm * sc) * 0.5;
      const rw = bwMm * sc;
      const rh = bhMm * sc;

      doc.setFillColor(248, 250, 252);
      doc.rect(ox, oy, rw, rh, 'F');

      sheetResult.bends.forEach((b, idx) => {
        const xs = ox + toMm(b.bendLineStart, unit) * sc;
        const xe = ox + toMm(b.bendLineEnd, unit) * sc;
        const xc = ox + toMm(b.bendLineCenter, unit) * sc;
        if (xe > xs) {
          doc.setFillColor(b.direction === 'up' ? 219 : 254, b.direction === 'up' ? 234 : 243, b.direction === 'up' ? 254 : 199);
          doc.rect(xs, oy, xe - xs, rh, 'F');
        }
        doc.setDrawColor(b.direction === 'up' ? 37 : 217, b.direction === 'up' ? 99 : 119, b.direction === 'up' ? 235 : 6);
        doc.setLineWidth(0.4);
        doc.setLineDashPattern([2.5, 1.5], 0);
        doc.line(xc, oy, xc, oy + rh);
        doc.setLineDashPattern([], 0);
        doc.setFont('courier', 'bold');
        doc.setFontSize(6.2);
        doc.setTextColor(b.direction === 'up' ? 29 : 180, b.direction === 'up' ? 78 : 83, b.direction === 'up' ? 216 : 9);
        doc.text(`B${idx + 1} ${b.bendAngleDeg.toFixed(0)}°`, xc, oy - 1.5, { align: 'center' });
      });

      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.5);
      doc.rect(ox, oy, rw, rh, 'S');
      drawScaleBar(doc, margin + 4, y + boxH - 4.8, sc, unit);

      y += boxH + 4;

      if (sheetResult.bends.length > 0) {
        autoTable(doc, {
          startY: y,
          margin: { left: margin, right: margin, bottom: 16 },
          theme: 'grid',
          headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 6.8, fontStyle: 'bold', cellPadding: 1.3 },
          bodyStyles: { fontSize: 6.8, font: 'courier', textColor: [15, 23, 42], cellPadding: 1.3 },
          head: [['Bend', 'Dir', 'Angle', 'Pull °', `Ri (${unit})`, 'K', `BA (${unit})`, `BD (${unit})`, `CL (${unit})`]],
          body: sheetResult.bends.map((b, i) => [
            `B${i + 1}`,
            b.direction.toUpperCase(),
            `${b.bendAngleDeg.toFixed(1)}°`,
            `${b.overbendTargetDeg.toFixed(1)}°`,
            b.insideRadius.toFixed(dec),
            b.kFactor.toFixed(3),
            b.bendAllowance.toFixed(dec),
            b.bendDeduction.toFixed(dec),
            b.bendLineCenter.toFixed(shortDec),
          ]),
        });
        y = getLastTableY(doc, y + 30) + 6;

        // Press-Brake Bend Sequence & Tooling Clearance Schedule
        const seqAnalysis = analyzePressBrakeSequence(
          sheetInput,
          sheetResult,
          unit,
          sheetInput.pressBrakeTooling
        );
        if (seqAnalysis.optimalSequence && seqAnalysis.optimalSequence.steps.length > 0) {
          if (y > pageH - 46) {
            y = startSectionPage('Press-Brake Bend Sequence');
          }
          const opt = seqAnalysis.optimalSequence;
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8.2);
          doc.setTextColor(15, 23, 42);
          doc.text(
            `Press-Brake Bend Sequence (${seqAnalysis.tooling.name}): ${opt.orderLabel}  [${opt.feasible ? 'PASS' : 'COLLISION CHECK'}]`,
            margin,
            y + 2
          );
          y += 4.5;
          autoTable(doc, {
            startY: y,
            margin: { left: margin, right: margin, bottom: 16 },
            theme: 'grid',
            headStyles: { fillColor: [30, 41, 59], textColor: 255, fontSize: 6.5, fontStyle: 'bold', cellPadding: 1.2 },
            bodyStyles: { fontSize: 6.5, font: 'courier', textColor: [15, 23, 42], cellPadding: 1.2 },
            head: [['Hit', 'Bend', 'Operator Handling / Flip', 'BG Stop', 'Clearance / Status']],
            body: opt.steps.map((st) => [
              `#${st.stepNumber}`,
              `${st.bendLabel} (${st.bendAngleDeg.toFixed(0)}° ${st.direction.toUpperCase()})`,
              st.operatorInstruction,
              st.backgaugeStopMm !== null
                ? `${(unit === 'in' ? st.backgaugeStopMm / 25.4 : st.backgaugeStopMm).toFixed(shortDec)} ${unit}${st.backgaugeReachable ? '' : ' (Chk)'}`
                : 'Scribe',
              st.collides
                ? `CLASH: ${st.collisionSummary}`
                : `CLEAR (${(unit === 'in' ? st.minClearanceMm / 25.4 : st.minClearanceMm).toFixed(shortDec)} ${unit})`,
            ]),
          });
          y = getLastTableY(doc, y + 26) + 7;
        }
      }
    }

    if (rollingInput && rollingResult) {
      if (y > pageH - 86) {
        y = startSectionPage('Plate Rolling Blank & Setup');
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.2);
      doc.setTextColor(15, 23, 42);
      doc.text(
        `B. Plate Rolling Blank Development (${rollingInput.profileType.toUpperCase()})`,
        margin,
        y + 2.5
      );
      doc.setFont('courier', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      doc.text(
        `Shear Blank: ${rollingResult.blankWidth.toFixed(shortDec)} × ${rollingResult.blankHeight.toFixed(shortDec)} ${unit}  |  T: ${rollingInput.thickness.toFixed(dec)} ${unit}  |  Over-Roll ID: ${rollingResult.overRollTargetID.toFixed(shortDec)} ${unit}  |  Roll Force: ${rollingResult.requiredBendingForceKN.toFixed(1)} kN`,
        margin,
        y + 7
      );
      y += 10;

      const boxH = 56;
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.28);
      doc.rect(margin, y, contentW, boxH, 'FD');

      const rwMm = Math.max(10, toMm(rollingResult.blankWidth, unit));
      const rhMm = Math.max(10, toMm(rollingResult.blankHeight, unit));
      const sc = Math.min((contentW - 18) / rwMm, (boxH - 18) / rhMm, 1.0);
      const ox = margin + (contentW - rwMm * sc) * 0.5;
      const oy = y + 6 + (boxH - 16 - rhMm * sc) * 0.5;

      if (rollingInput.profileType === 'cone' && rollingResult.coneLayout) {
        const cone = rollingResult.coneLayout;
        const pts = rollingInput.includePrebendTrim && cone.trimPts ? cone.trimPts : cone.flatPts;
        let minX = Infinity;
        for (const p of pts) if (p.x < minX) minX = p.x;
        const toPdf = (p: { x: number; y: number }) => ({
          x: ox + toMm(p.x - minX, unit) * sc,
          y: oy + (rhMm - toMm(p.y, unit)) * sc,
        });
        doc.setFillColor(239, 246, 255);
        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(0.45);
        drawPolygon(doc, pts.map(toPdf), 'FD');
      } else {
        doc.setFillColor(239, 246, 255);
        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(0.45);
        doc.rect(ox, oy, rwMm * sc, rhMm * sc, 'FD');

        doc.setDrawColor(37, 99, 235);
        doc.setLineWidth(0.28);
        doc.setLineDashPattern([2.5, 1.5], 0);
        for (const f of [0.25, 0.5, 0.75]) {
          const sx = ox + rwMm * sc * f;
          doc.line(sx, oy, sx, oy + rhMm * sc);
        }
        doc.setLineDashPattern([], 0);
      }

      drawScaleBar(doc, margin + 4, y + boxH - 4.8, sc, unit);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `Major OD ${rollingResult.majorOD.toFixed(shortDec)} ${unit}${rollingInput.profileType === 'cone' ? ` -> Minor OD ${rollingResult.minorOD.toFixed(shortDec)} ${unit}` : ''}  |  K=${rollingResult.effectiveKFactor.toFixed(3)}  |  Springback ${rollingResult.springbackAngleDeg.toFixed(1)}°`,
        pageW - margin - 4,
        y + boxH - 3.6,
        { align: 'right' }
      );
    }
  }

  // ==========================================================================
  // SECTION 7: WORKSHOP FABRICATION & SCRUTINEERING SIGN-OFF CHECKLIST
  // ==========================================================================
  if (sections.signOffChecklist) {
    let y = startSectionPage('Workshop Sign-Off & Scrutineering');

    const checklistRows: Array<[string, string, string]> = [
      ['[  ]', 'Material Certs & Wall Thickness', 'Verify tube OD/wall & plate thickness with micrometer before cutting.'],
      ['[  ]', 'Cut-List & Bar-Stock Saw Cuts', 'Confirm stick cut lengths, kerf allowance, and member ID markings.'],
      ['[  ]', 'Bend Angles & Springback Check', 'Check first-article bend angle and plane rotation with digital protractor.'],
      ['[  ]', 'Tube Notching & Root Gap Fit-Up', 'Zero daylight gaps > 1.0 mm on structural rollcage copes; deburr & degrease.'],
      ['[  ]', 'Bracket Hole Centers & Edge Dist', 'Verify bolt PCD, ≥ 1.5×D edge distance, and zero burr before welding.'],
      ['[  ]', 'Full-Perimeter Weld Penetration', '360° structural welds on rollcage nodes; inspect for undercut or porosity.'],
      ['[  ]', 'Fastener Torque & Witness Paint', 'Torque all chassis, brake, and suspension hardware to ISO 898-1 & paint-mark.'],
      ['[  ]', 'Wheel / Caliper & Lock Clearance', 'Confirm ≥ 3 mm wheel barrel & ≥ 2 mm spoke clearance at full bump & steering lock.'],
      ['[  ]', 'FIA Kill Switch & Safety Checks', 'Verify 6-pole isolator cuts ignition + dumps alternator; harness angles verified.'],
    ];

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8, fontStyle: 'bold' },
      bodyStyles: { fontSize: 8, textColor: [15, 23, 42], cellPadding: 2.6 },
      columnStyles: {
        0: { cellWidth: 12, halign: 'center', font: 'courier', fontStyle: 'bold' },
        1: { cellWidth: 54, fontStyle: 'bold' },
      },
      head: [['Done', 'Verification Gate', 'Shop-Floor Acceptance Criteria']],
      body: checklistRows,
    });

    y = getLastTableY(doc, y + 90) + 8;

    // Build Notes Box
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    const notesText = carProfile?.notes?.trim() || 'Workshop Notes / Revisions:';
    const noteLines = doc.splitTextToSize(notesText, contentW - 8);
    const boxH = Math.max(36, noteLines.length * 4.6 + 12);
    doc.roundedRect(margin, y, contentW, boxH, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(30, 58, 138);
    doc.text('WORKSHOP BUILD NOTES & REVISION LOG', margin + 4, y + 6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(30, 41, 59);
    doc.text(noteLines, margin + 4, y + 11.5);

    // Sign-off signature lines
    const signY = Math.max(y + boxH + 14, pageH - 42);
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.3);
    doc.line(margin, signY, pageW - margin, signY);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.setTextColor(51, 65, 85);
    doc.text('LEAD FABRICATOR / WELDER:', margin, signY + 7);
    doc.line(margin + 44, signY + 7, margin + 104, signY + 7);
    doc.text('DATE:', margin + 108, signY + 7);
    doc.line(margin + 119, signY + 7, pageW - margin, signY + 7);

    doc.text('INSPECTION / SCRUTINEER:', margin, signY + 16);
    doc.line(margin + 44, signY + 16, margin + 104, signY + 16);
    doc.text('DATE:', margin + 108, signY + 16);
    doc.line(margin + 119, signY + 16, pageW - margin, signY + 16);
  }

  // Fallback page if user toggled every section off
  if (!hasStarted) {
    startSectionPage('Workshop Build Packet');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    doc.text('Select at least one workshop section to include in the Build Packet.', margin, 32);
  }

  // Stamp consistent footers + "Page X of Y" on every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.line(margin, pageH - 11, pageW - margin, pageH - 11);

    doc.setFont('courier', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `FormMetal Workshop Build Packet · ${carName} · Verify all dimensions & motorsport regulations physically before cutting`,
      margin,
      pageH - 6.8
    );
    doc.setFont('courier', 'bold');
    doc.text(`PAGE ${p} / ${totalPages}`, pageW - margin, pageH - 6.8, { align: 'right' });
  }

  return doc;
}

export function exportWorkshopBuildPacketPDF(
  payload: WorkshopBuildPacketPayload,
  sections: WorkshopPacketSections = DEFAULT_WORKSHOP_PACKET_SECTIONS
): { filename: string; pageCount: number } {
  const doc = buildWorkshopBuildPacketPdf(payload, sections);
  const slug = slugifyPacket(
    payload.carProfile?.name || payload.cageInput?.projectName || 'workshop-build'
  );
  const filename = `formmetal-workshop-packet-${slug}.pdf`;
  doc.save(filename);
  return { filename, pageCount: doc.getNumberOfPages() };
}
