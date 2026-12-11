import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from './engineeringRefMath';
import { fmtSpeed } from './raceRallyRefMath';
import {
  TransmissionSetupConfig,
  TransmissionSetupResult,
} from './transmissionMath';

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

export function exportTransmissionCSV(
  setup: TransmissionSetupConfig,
  result: TransmissionSetupResult,
  unit: UnitSystem,
  compareSetup?: TransmissionSetupConfig,
  compareResult?: TransmissionSetupResult
) {
  const spdUnit = unit === 'in' ? 'mph' : 'km/h';
  const lines: string[] = [
    'FormMetal Transmission & Final Drive Gear Ratio Setup',
    `Setup,${setup.label}`,
    `Final Drive,${setup.finalDrive.toFixed(3)}:1`,
    `Drop Gear,${setup.dropGearRatio.toFixed(3)}:1`,
    `Tire,${setup.tireWidthMm}/${setup.tireAspectPct}R${setup.rimDiaIn},Rolling Dia,${fmtLen(result.tireDiaMm, unit, 1, 2)},Rolling Circ,${(result.tireCircMm / 1000).toFixed(3)} m`,
    `Redline RPM,${setup.redlineRpm},Powerband Floor RPM,${setup.powerbandFloorRpm},Peak Torque Nm,${setup.peakTorqueNm},Peak Est Engine HP,${result.peakEngineHp.toFixed(1)},Peak Wheel HP,${result.peakWheelHp.toFixed(1)},Aero-Limited Vmax (${spdUnit}),${(unit === 'in' ? result.aeroLimitedTopSpeedMph : result.aeroLimitedTopSpeedKmh).toFixed(1)}`,
    '',
    `Gear,Ratio,Overall Ratio,Shift RPM,Optimal Shift RPM,Speed @ Shift (${spdUnit}),Speed @ Redline (km/h),Speed @ Redline (mph),RPM After Upshift,RPM Drop,Drop %,Peak Wheel Torque (Nm),Peak Tractive Force (N)`,
    ...result.rows.map((r) =>
      [
        `G${r.gear}`,
        r.ratio.toFixed(3),
        r.overallRatio.toFixed(3),
        r.chosenShiftRpm,
        r.optimalShiftRpm,
        (unit === 'in' ? r.speedAtShiftMph : r.speedAtShiftKmh).toFixed(1),
        r.speedAtRedlineKmh.toFixed(1),
        r.speedAtRedlineMph.toFixed(1),
        r.rpmAfterUpshift ?? 'Top Gear',
        r.rpmDrop ?? '',
        r.rpmDropPct !== null ? `${r.rpmDropPct.toFixed(1)}%` : '',
        Math.round(r.peakWheelTorqueNm),
        Math.round(r.peakTractiveForceN),
      ].join(',')
    ),
    '',
    `Corner / Straight,Target Speed (${spdUnit}),Best Gear,RPM @ Corner,% Shift RPM,Status`,
    ...result.circuitCornerEvaluations.map((c) =>
      [
        `"${c.name}"`,
        (unit === 'in' ? c.speedKmh * 0.621371 : c.speedKmh).toFixed(1),
        `G${c.recommendedGear}`,
        c.rpmAtCorner,
        `${c.rpmPctOfShift.toFixed(0)}%`,
        `"${c.statusLabel}"`,
      ].join(',')
    ),
  ];

  if (compareSetup && compareResult) {
    lines.push(
      '',
      `Comparison Setup,${compareSetup.label}`,
      `Final Drive,${compareSetup.finalDrive.toFixed(3)}:1`,
      `Gear,Ratio,Overall Ratio,Shift RPM,Speed @ Shift (${spdUnit}),Speed @ Redline (km/h),Speed @ Redline (mph),RPM After Upshift`,
      ...compareResult.rows.map((r) =>
        [
          `G${r.gear}`,
          r.ratio.toFixed(3),
          r.overallRatio.toFixed(3),
          r.chosenShiftRpm,
          (unit === 'in' ? r.speedAtShiftMph : r.speedAtShiftKmh).toFixed(1),
          r.speedAtRedlineKmh.toFixed(1),
          r.speedAtRedlineMph.toFixed(1),
          r.rpmAfterUpshift ?? 'Top Gear',
        ].join(',')
      )
    );
  }

  triggerDownload(
    `formmetal-transmission-${setup.finalDrive.toFixed(2)}diff.csv`,
    lines.join('\n'),
    'text/csv;charset=utf-8'
  );
}

export function exportTransmissionPDF(
  setup: TransmissionSetupConfig,
  result: TransmissionSetupResult,
  unit: UnitSystem,
  vehicleMassKg: number,
  activeCarName?: string,
  compareSetup?: TransmissionSetupConfig,
  compareResult?: TransmissionSetupResult
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('FORMMETAL · TRANSMISSION & SHIFT CURVE SETUP SHEET', 14, 11.5);
  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `${activeCarName ? `VEHICLE: ${activeCarName}  ·  ` : ''}FINAL DRIVE: ${setup.finalDrive.toFixed(2)}:1  ·  TIRE: ${setup.tireWidthMm}/${setup.tireAspectPct}R${setup.rimDiaIn}  ·  REDLINE: ${setup.redlineRpm} RPM`,
    14,
    18.5
  );

  // KPI strip
  const boxY = 29;
  const boxW = (pageW - 28 - 9) / 4;
  const kpis = [
    {
      label: 'AERO / GEAR VMAX',
      val: fmtSpeed(result.aeroLimitedTopSpeedKmh, unit, 1),
      sub: result.isGearLimitedVmax
        ? `Gear-limited @ ${setup.redlineRpm} RPM`
        : `Aero-limited (Gear ${fmtSpeed(result.topSpeedKmh, unit, 0)})`,
    },
    {
      label: 'WHEEL / ENGINE POWER',
      val: `${Math.round(result.peakWheelHp)} WHP`,
      sub: `${result.peakEngineHp.toFixed(0)} crank HP · ${setup.drivetrainLossPct}% loss`,
    },
    {
      label: 'AVG SHIFT DROP',
      val: `${result.avgRpmDropPct.toFixed(1)}%`,
      sub: `Max drop ${result.maxShiftDropRpm} RPM`,
    },
    {
      label: 'TOP GEAR CRUISE',
      val: `${unit === 'in' ? `${result.rpmAt70MphTopGear} @ 70 mph` : `${result.rpmAt100KmhTopGear} @ 100 km/h`}`,
      sub: `Mass ${vehicleMassKg} kg · Drop ${setup.dropGearRatio.toFixed(2)}:1`,
    },
  ];

  kpis.forEach((k, idx) => {
    const x = 14 + idx * (boxW + 3);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(x, boxY, boxW, 18, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(k.label, x + 2.5, boxY + 4.8);
    doc.setFont('courier', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(k.val, x + 2.5, boxY + 11.2);
    doc.setFont('courier', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(71, 85, 105);
    doc.text(k.sub, x + 2.5, boxY + 15.8);
  });

  // Vector Sawtooth Chart
  const chartX = 14;
  const chartY = 53;
  const chartW = pageW - 28;
  const chartH = 62;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.rect(chartX, chartY, chartW, chartH, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('Speed-in-Gear Sawtooth & Shift Drop Envelope', chartX + 3, chartY + 5.5);

  const plotL = chartX + 16;
  const plotR = chartX + chartW - 8;
  const plotT = chartY + 10;
  const plotB = chartY + chartH - 9;
  const maxSpd = Math.max(120, result.topSpeedKmh, compareResult?.topSpeedKmh ?? 0) * 1.06;
  const maxRpm = Math.max(setup.redlineRpm, compareSetup?.redlineRpm ?? 0) * 1.06;

  const mapX = (kmh: number) => plotL + (kmh / maxSpd) * (plotR - plotL);
  const mapY = (rpm: number) => plotB - (rpm / maxRpm) * (plotB - plotT);

  // Powerband floor shading
  const floorY = mapY(setup.powerbandFloorRpm);
  const redY = mapY(setup.redlineRpm);
  doc.setFillColor(239, 246, 255);
  doc.rect(plotL, redY, plotR - plotL, Math.max(0, floorY - redY), 'F');

  // Axes
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.35);
  doc.line(plotL, plotB, plotR, plotB);
  doc.line(plotL, plotT, plotL, plotB);

  // Redline dashed
  doc.setDrawColor(220, 38, 38);
  doc.setLineDashPattern([2, 1.5], 0);
  doc.line(plotL, redY, plotR, redY);
  doc.setLineDashPattern([], 0);

  // Setup B comparison overlay if active
  if (compareResult && compareSetup) {
    doc.setDrawColor(13, 148, 136);
    doc.setLineWidth(0.45);
    doc.setLineDashPattern([2, 1.5], 0);
    compareResult.rows.forEach((row, idx) => {
      const startSpd =
        idx === 0
          ? row.speedAtShiftKmh * 0.35
          : compareResult.rows[idx - 1].speedAtShiftKmh;
      const startRpm =
        idx === 0
          ? row.chosenShiftRpm * 0.35
          : compareResult.rows[idx - 1].rpmAfterUpshift ?? 4000;
      doc.line(
        mapX(startSpd),
        mapY(startRpm),
        mapX(row.speedAtShiftKmh),
        mapY(row.chosenShiftRpm)
      );
      if (row.rpmAfterUpshift !== null) {
        doc.line(
          mapX(row.speedAtShiftKmh),
          mapY(row.chosenShiftRpm),
          mapX(row.speedAtShiftKmh),
          mapY(row.rpmAfterUpshift)
        );
      }
    });
    doc.setLineDashPattern([], 0);
  }

  // Setup A trace
  result.rows.forEach((row, idx) => {
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.25);
    doc.setLineDashPattern([1.2, 1.2], 0);
    doc.line(plotL, plotB, mapX(row.speedAtRedlineKmh), mapY(setup.redlineRpm));
    doc.setLineDashPattern([], 0);

    const startSpd =
      idx === 0
        ? row.speedAtShiftKmh * 0.35
        : result.rows[idx - 1].speedAtShiftKmh;
    const startRpm =
      idx === 0
        ? row.chosenShiftRpm * 0.35
        : result.rows[idx - 1].rpmAfterUpshift ?? 4000;

    doc.setDrawColor(37, 99, 235);
    doc.setLineWidth(0.75);
    doc.line(
      mapX(startSpd),
      mapY(startRpm),
      mapX(row.speedAtShiftKmh),
      mapY(row.chosenShiftRpm)
    );
    if (row.rpmAfterUpshift !== null) {
      doc.setDrawColor(234, 88, 12);
      doc.setLineWidth(0.45);
      doc.line(
        mapX(row.speedAtShiftKmh),
        mapY(row.chosenShiftRpm),
        mapX(row.speedAtShiftKmh),
        mapY(row.rpmAfterUpshift)
      );
    }

    doc.setFont('courier', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(30, 64, 175);
    doc.text(`G${row.gear}`, mapX(row.speedAtRedlineKmh), mapY(setup.redlineRpm) - 1.5, {
      align: 'center',
    });
  });

  doc.setFont('courier', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  doc.text(`Road Speed (${unit === 'in' ? 'mph' : 'km/h'})`, (plotL + plotR) / 2, chartY + chartH - 2.5, {
    align: 'center',
  });
  doc.text(`${setup.redlineRpm}`, plotL - 2, redY + 1, { align: 'right' });
  doc.text(`${setup.powerbandFloorRpm}`, plotL - 2, floorY + 1, { align: 'right' });

  // Shift Table
  autoTable(doc, {
    startY: chartY + chartH + 6,
    margin: { left: 14, right: 14 },
    head: [
      [
        'Gear',
        'Ratio',
        'Overall',
        'Shift RPM',
        'Optimal RPM',
        `Shift (${unit === 'in' ? 'mph' : 'km/h'})`,
        'Redline km/h / mph',
        'Landed RPM',
        'Wheel Force',
      ],
    ],
    body: result.rows.map((r) => [
      `Gear ${r.gear}`,
      `${r.ratio.toFixed(3)}:1`,
      `${r.overallRatio.toFixed(2)}:1`,
      `${r.chosenShiftRpm}`,
      r.gear === result.rows.length ? 'Redline' : `${r.optimalShiftRpm}`,
      fmtSpeed(r.speedAtShiftKmh, unit, 1),
      `${r.speedAtRedlineKmh.toFixed(1)} / ${r.speedAtRedlineMph.toFixed(1)}`,
      r.rpmAfterUpshift !== null ? `${r.rpmAfterUpshift} (-${r.rpmDrop})` : 'Top Gear',
      `${Math.round(r.peakTractiveForceN)} N`,
    ]),
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 7.5 },
    bodyStyles: { font: 'courier', fontSize: 7.5, textColor: [30, 41, 59] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  doc.save(`formmetal-transmission-${setup.finalDrive.toFixed(2)}diff.pdf`);
}
