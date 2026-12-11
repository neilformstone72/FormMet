import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from './engineeringRefMath';
import { fmtMass } from './raceRallyRefMath';
import { CarProfile } from './carProfileStorage';

export function exportCarProfileSpecPDF(car: CarProfile, unit: UnitSystem): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 12;

  // Header band
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(`FORMMETAL VEHICLE BUILD SPEC SHEET`, margin, 10);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `${car.name}${car.classOrSeries ? `  ·  ${car.classOrSeries}` : ''}`,
    margin,
    16.5
  );
  doc.setFont('courier', 'normal');
  doc.setFontSize(8);
  doc.text(
    `DATE: ${new Date().toISOString().slice(0, 10)}  |  UNITS: ${unit.toUpperCase()}`,
    pageW - margin,
    10,
    { align: 'right' }
  );
  if (car.chassisNo) {
    doc.text(`CHASSIS / JOB: ${car.chassisNo}`, pageW - margin, 16.5, { align: 'right' });
  }

  let y = 30;

  // Derived performance metrics
  const hpPerTonne = Math.round((car.targetHp / Math.max(1, car.vehicleMassKg)) * 1000);
  const frontKg = Math.round(car.vehicleMassKg * (car.staticFrontPct / 100));
  const rearKg = Math.round(car.vehicleMassKg - frontKg);
  const flTarget = Math.round(frontKg / 2);
  const rlTarget = Math.round(rearKg / 2);
  const wheelbaseTrackRatio = (car.wheelbaseMm / Math.max(1, (car.frontTrackMm + car.rearTrackMm) / 2)).toFixed(2);
  const fuelLabel =
    car.fuelType === 'e85'
      ? 'E85 Ethanol'
      : car.fuelType === 'petrol-turbo'
        ? 'Petrol (Forced Induction)'
        : 'Petrol (Naturally Aspirated)';

  // 4 KPI Summary Cards
  const cardGap = 3.5;
  const cardW = (pageW - margin * 2 - cardGap * 3) / 4;
  const cardH = 19;
  const kpis = [
    {
      label: 'CURB / RACE MASS',
      value: fmtMass(car.vehicleMassKg, unit, 0),
      sub: `${car.staticFrontPct}% F / ${100 - car.staticFrontPct}% R`,
    },
    {
      label: 'POWER-TO-WEIGHT',
      value: `${hpPerTonne} HP/t`,
      sub: `${car.targetHp} HP · ${car.engineTorqueNm} Nm`,
    },
    {
      label: 'WHEELBASE / TRACK',
      value: fmtLen(car.wheelbaseMm, unit, 0, 1),
      sub: `F ${fmtLen(car.frontTrackMm, unit, 0, 1)} · R ${fmtLen(car.rearTrackMm, unit, 0, 1)}`,
    },
    {
      label: 'WHEELS & HUB PCD',
      value: `${car.wheelRimDiaIn}" · ${car.hubNumStuds}×${car.hubPcdMm}`,
      sub: `Spigot Ø${car.hubSpigotDiaMm} mm`,
    },
  ];

  kpis.forEach((k, idx) => {
    const x = margin + idx * (cardW + cardGap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.35);
    doc.roundedRect(x, y, cardW, cardH, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(k.label, x + 2.5, y + 5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(k.value, x + 2.5, y + 11.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(71, 85, 105);
    doc.text(k.sub, x + 2.5, y + 16.5);
  });

  y += cardH + 6;

  // Section 1: Job Identity & Chassis Geometry
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 8.5, fontStyle: 'bold' },
    bodyStyles: { fontSize: 8.2, textColor: [15, 23, 42], cellPadding: 2.2 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 42, fillColor: [248, 250, 252] },
      1: { cellWidth: 51 },
      2: { fontStyle: 'bold', cellWidth: 42, fillColor: [248, 250, 252] },
      3: { cellWidth: 51 },
    },
    head: [['1. Vehicle Job & Chassis Geometry', '', '', '']],
    body: [
      ['Customer / Driver', car.customerOrDriver || '—', 'Class / Series', car.classOrSeries || '—'],
      ['Chassis / Job No.', car.chassisNo || '—', 'Drivetrain Layout', car.driveType.toUpperCase()],
      ['Total Race Mass', fmtMass(car.vehicleMassKg, unit, 0), 'Static Front / Rear', `${car.staticFrontPct}% / ${100 - car.staticFrontPct}% (${fmtMass(frontKg, unit, 0)} / ${fmtMass(rearKg, unit, 0)})`],
      ['Target Corner Wts', `FL/FR ~${fmtMass(flTarget, unit, 0)} · RL/RR ~${fmtMass(rlTarget, unit, 0)}`, 'CG Height (Est.)', fmtLen(car.cgHeightMm, unit, 0, 1)],
      ['Wheelbase', fmtLen(car.wheelbaseMm, unit, 0, 1), 'WB / Avg Track', `${wheelbaseTrackRatio}:1`],
      ['Front Track', fmtLen(car.frontTrackMm, unit, 0, 1), 'Rear Track', fmtLen(car.rearTrackMm, unit, 0, 1)],
    ],
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

  // Section 2: Wheels, Hubs, Uprights & Brakes
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 8.5, fontStyle: 'bold' },
    bodyStyles: { fontSize: 8.2, textColor: [15, 23, 42], cellPadding: 2.2 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 42, fillColor: [248, 250, 252] },
      1: { cellWidth: 51 },
      2: { fontStyle: 'bold', cellWidth: 42, fillColor: [248, 250, 252] },
      3: { cellWidth: 51 },
    },
    head: [['2. Wheels, Hubs, Uprights & Brake Envelope', '', '', '']],
    body: [
      ['Wheel Rim Size', `${car.wheelRimDiaIn}" dia`, 'Tire Size / Radius', `${car.tireWidthMm}/${car.tireAspectPct}R${car.wheelRimDiaIn} (R ${fmtLen(car.tireRadiusMm, unit, 0, 1)})`],
      ['Rim Barrel Inner ID', `Ø${fmtLen(car.wheelBarrelInnerDiaMm, unit, 0, 1)}`, 'Spoke X Clearance', fmtLen(car.wheelSpokeXClearanceMm, unit, 1, 2)],
      ['Hub Bolt Circle', `${car.hubNumStuds} × Ø${car.hubPcdMm} mm`, 'Hub Spigot / Flange', `Ø${car.hubSpigotDiaMm} / Ø${car.hubFlangeDiaMm} mm`],
      ['Stud Hole Dia.', `Ø${car.hubStudHoleDiaMm} mm`, 'Upright Lug Centers', `${car.knuckleLugsCentersMm} mm (M${car.knuckleBoltDiaMm} @ R${car.knuckleRadiusFromAxleMm})`],
      ['Front / Rear Discs', `Ø${fmtLen(car.frontDiscDiaMm, unit, 0, 1)} / Ø${fmtLen(car.rearDiscDiaMm, unit, 0, 1)}`, 'Brake Bias / Decel', `${car.frontBrakeBiasPct}% Front @ ${car.targetDecelG.toFixed(2)} g`],
    ],
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

  // Section 3: Engine & Drivetrain
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 8.5, fontStyle: 'bold' },
    bodyStyles: { fontSize: 8.2, textColor: [15, 23, 42], cellPadding: 2.2 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 42, fillColor: [248, 250, 252] },
      1: { cellWidth: 51 },
      2: { fontStyle: 'bold', cellWidth: 42, fillColor: [248, 250, 252] },
      3: { cellWidth: 51 },
    },
    head: [['3. Engine, Exhaust & Drivetrain', '', '', '']],
    body: [
      ['Displacement', `${car.engineDisplacementCc} cc (${car.cylinders}-cyl)`, 'Fuel Specification', fuelLabel],
      ['Target Power / Torque', `${car.targetHp} HP / ${car.engineTorqueNm} Nm`, 'Specific Output', `${Math.round((car.targetHp / Math.max(500, car.engineDisplacementCc)) * 1000)} HP/L`],
      ['Peak Torque / Redline', `${car.peakTorqueRpm} / ${car.redlineRpm} RPM`, 'Firing Order', car.firingOrder],
      ['Final Drive (CWP)', `${car.finalDrive.toFixed(2)}:1`, 'Dry-Sump / Catch Min', car.engineDisplacementCc > 2000 ? '≥ 3.0 L FIA Catch Can' : '≥ 2.0 L FIA Catch Can'],
    ],
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

  // Section 4: Build Notes
  if (car.notes?.trim()) {
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    const noteLines = doc.splitTextToSize(car.notes.trim(), pageW - margin * 2 - 6);
    const boxH = Math.max(18, noteLines.length * 4.5 + 9);
    doc.roundedRect(margin, y, pageW - margin * 2, boxH, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 58, 138);
    doc.text('4. WORKSHOP BUILD & SETUP NOTES', margin + 3, y + 5.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(30, 41, 59);
    doc.text(noteLines, margin + 3, y + 10.5);
    y += boxH + 6;
  }

  // Sign-off footer block
  const signY = Math.max(y + 4, pageH - 30);
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);
  doc.line(margin, signY, pageW - margin, signY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('FABRICATOR / BUILDER SIGN-OFF:', margin, signY + 5.5);
  doc.line(margin + 48, signY + 5.5, margin + 102, signY + 5.5);
  doc.text('TECH / SCRUTINEER CHECK:', margin + 108, signY + 5.5);
  doc.line(margin + 148, signY + 5.5, pageW - margin, signY + 5.5);

  doc.setFont('courier', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Generated by FormMetal — Verify all dimensions, clearances, and motorsport regulations physically on the vehicle before fabrication.',
    margin,
    pageH - 8
  );

  const slug =
    car.name
      .trim()
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'vehicle';
  doc.save(`formmetal-build-spec-${slug}.pdf`);
}
