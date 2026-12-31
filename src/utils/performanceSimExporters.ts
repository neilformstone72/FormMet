import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { UnitSystem } from '../types/engineering';
import type { PerformanceSimInput, PerformanceSimResult } from './performanceSimMath';
import { formatLapTime, type LapSimResult } from './lapTimeSimMath';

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

export function buildPerformanceSimCsvString(
  inputA: PerformanceSimInput,
  resA: PerformanceSimResult,
  unit: UnitSystem,
  options?: {
    activeCarName?: string;
    setupALabel?: string;
    setupBLabel?: string;
    inputB?: PerformanceSimInput;
    resB?: PerformanceSimResult;
    lapA?: LapSimResult;
    lapB?: LapSimResult;
  }
): string {
  const isImp = unit === 'in';
  const spdUnit = isImp ? 'mph' : 'km/h';
  const lblA = options?.setupALabel || 'Setup A';
  const lblB = options?.setupBLabel || 'Setup B';
  const hasB = Boolean(options?.inputB && options?.resB);
  const fmtSec = (v: number | null) => (v === null ? 'N/A' : `${v.toFixed(2)} s`);

  const lines: string[] = [
    'FormMetal Vehicle Performance Simulator Spec Sheet (Approximate Calculated Figures)',
    `Vehicle,${options?.activeCarName || 'Active Vehicle'}`,
    `Primary Setup,${lblA}${hasB ? `,Comparison Setup,${lblB}` : ''}`,
    '',
    hasB ? `Metric,${lblA},${lblB},Delta (B - A)` : `Metric,${lblA}`,
    hasB
      ? `Running Mass (kg),${resA.runningMassKg},${options!.resB!.runningMassKg},${options!.resB!.runningMassKg - resA.runningMassKg}`
      : `Running Mass (kg),${resA.runningMassKg}`,
    hasB
      ? `Peak Engine Power (hp),${resA.peakEngineHp.toFixed(1)},${options!.resB!.peakEngineHp.toFixed(1)},${(options!.resB!.peakEngineHp - resA.peakEngineHp).toFixed(1)}`
      : `Peak Engine Power (hp),${resA.peakEngineHp.toFixed(1)}`,
    hasB
      ? `Power-to-Weight (hp/tonne),${resA.powerToWeightHpPerTonne.toFixed(1)},${options!.resB!.powerToWeightHpPerTonne.toFixed(1)},${(options!.resB!.powerToWeightHpPerTonne - resA.powerToWeightHpPerTonne).toFixed(1)}`
      : `Power-to-Weight (hp/tonne),${resA.powerToWeightHpPerTonne.toFixed(1)}`,
    hasB
      ? `0-60 mph,${fmtSec(resA.zeroTo60MphSec)},${fmtSec(options!.resB!.zeroTo60MphSec)},${resA.zeroTo60MphSec !== null && options!.resB!.zeroTo60MphSec !== null ? (options!.resB!.zeroTo60MphSec - resA.zeroTo60MphSec).toFixed(2) + ' s' : ''}`
      : `0-60 mph,${fmtSec(resA.zeroTo60MphSec)}`,
    hasB
      ? `0-100 km/h,${fmtSec(resA.zeroTo100KmhSec)},${fmtSec(options!.resB!.zeroTo100KmhSec)},${resA.zeroTo100KmhSec !== null && options!.resB!.zeroTo100KmhSec !== null ? (options!.resB!.zeroTo100KmhSec - resA.zeroTo100KmhSec).toFixed(2) + ' s' : ''}`
      : `0-100 km/h,${fmtSec(resA.zeroTo100KmhSec)}`,
    hasB
      ? `0-100 mph,${fmtSec(resA.zeroTo100MphSec)},${fmtSec(options!.resB!.zeroTo100MphSec)},${resA.zeroTo100MphSec !== null && options!.resB!.zeroTo100MphSec !== null ? (options!.resB!.zeroTo100MphSec - resA.zeroTo100MphSec).toFixed(2) + ' s' : ''}`
      : `0-100 mph,${fmtSec(resA.zeroTo100MphSec)}`,
    hasB
      ? `1/4 Mile ET,${fmtSec(resA.quarterMileTimeSec)},${fmtSec(options!.resB!.quarterMileTimeSec)},${resA.quarterMileTimeSec !== null && options!.resB!.quarterMileTimeSec !== null ? (options!.resB!.quarterMileTimeSec - resA.quarterMileTimeSec).toFixed(2) + ' s' : ''}`
      : `1/4 Mile ET,${fmtSec(resA.quarterMileTimeSec)}`,
    hasB
      ? `Top Speed (${spdUnit}),${(isImp ? resA.topSpeedMph : resA.topSpeedKmh).toFixed(1)},${(isImp ? options!.resB!.topSpeedMph : options!.resB!.topSpeedKmh).toFixed(1)},${((isImp ? options!.resB!.topSpeedMph : options!.resB!.topSpeedKmh) - (isImp ? resA.topSpeedMph : resA.topSpeedKmh)).toFixed(1)}`
      : `Top Speed (${spdUnit}),${(isImp ? resA.topSpeedMph : resA.topSpeedKmh).toFixed(1)}`,
    hasB
      ? `Mechanical Cornering G (50 km/h),${resA.mechCorneringG.toFixed(2)},${options!.resB!.mechCorneringG.toFixed(2)},${(options!.resB!.mechCorneringG - resA.mechCorneringG).toFixed(2)}`
      : `Mechanical Cornering G (50 km/h),${resA.mechCorneringG.toFixed(2)}`,
    hasB
      ? `Aero Cornering G (100 mph),${resA.aeroCorneringGAt100Mph.toFixed(2)},${options!.resB!.aeroCorneringGAt100Mph.toFixed(2)},${(options!.resB!.aeroCorneringGAt100Mph - resA.aeroCorneringGAt100Mph).toFixed(2)}`
      : `Aero Cornering G (100 mph),${resA.aeroCorneringGAt100Mph.toFixed(2)}`,
    hasB
      ? `60-0 mph Braking (${isImp ? 'ft' : 'm'}),${(isImp ? resA.braking60To0Ft : resA.braking60To0M).toFixed(1)},${(isImp ? options!.resB!.braking60To0Ft : options!.resB!.braking60To0M).toFixed(1)},${((isImp ? options!.resB!.braking60To0Ft : options!.resB!.braking60To0M) - (isImp ? resA.braking60To0Ft : resA.braking60To0M)).toFixed(1)}`
      : `60-0 mph Braking (${isImp ? 'ft' : 'm'}),${(isImp ? resA.braking60To0Ft : resA.braking60To0M).toFixed(1)}`,
  ];

  if (options?.lapA) {
    lines.push(
      hasB && options.lapB
        ? `Estimated Lap (${options.lapA.trackName}),${formatLapTime(options.lapA.totalLapTimeSec)},${formatLapTime(options.lapB.totalLapTimeSec)},${(options.lapB.totalLapTimeSec - options.lapA.totalLapTimeSec).toFixed(2)} s`
        : `Estimated Lap (${options.lapA.trackName}),${formatLapTime(options.lapA.totalLapTimeSec)}`
    );
  }

  lines.push(
    '',
    `Per-Gear Splits (${lblA} · Final Drive ${inputA.drivetrain.finalDrive.toFixed(2)}:1)`,
    `Gear,Ratio,Eff Mass (kg),Start (${spdUnit}),End (${spdUnit}),Duration (s),Peak G,Traction`,
    ...resA.gearSplits.map((g) =>
      [
        `G${g.gear}`,
        g.ratio.toFixed(3),
        Math.round(g.effectiveMassKg),
        (isImp ? g.startSpeedMph : g.startSpeedKmh).toFixed(1),
        (isImp ? g.endSpeedMph : g.endSpeedKmh).toFixed(1),
        g.durationSec.toFixed(2),
        g.peakAccelG.toFixed(2),
        g.wasTractionLimited ? 'Grip-Limited' : 'Hooked',
      ].join(',')
    ),
    '',
    `Steady-State Corner Speed vs Radius (${lblA})`,
    `Corner Type,Radius (m),Max Lat G,Speed (${spdUnit}),Limiting Axle`,
    ...resA.cornerRadiusTable.map((c) =>
      [
        `"${c.label}"`,
        c.radiusM,
        c.maxLatG.toFixed(2),
        (isImp ? c.maxSpeedMph : c.maxSpeedKmh).toFixed(1),
        c.limitingAxle,
      ].join(',')
    )
  );

  return lines.join('\n');
}

export function exportPerformanceSimCSV(
  inputA: PerformanceSimInput,
  resA: PerformanceSimResult,
  unit: UnitSystem,
  options?: Parameters<typeof buildPerformanceSimCsvString>[3]
) {
  const csv = buildPerformanceSimCsvString(inputA, resA, unit, options);
  const slug = (options?.activeCarName || 'vehicle')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  triggerDownload(
    `formmetal-performance-${slug || 'sim'}.csv`,
    csv,
    'text/csv;charset=utf-8'
  );
}

export function exportPerformanceSimPDF(
  inputA: PerformanceSimInput,
  resA: PerformanceSimResult,
  unit: UnitSystem,
  options?: {
    activeCarName?: string;
    setupALabel?: string;
    setupBLabel?: string;
    inputB?: PerformanceSimInput;
    resB?: PerformanceSimResult;
    lapA?: LapSimResult;
    lapB?: LapSimResult;
  }
) {
  const isImp = unit === 'in';
  const spdUnit = isImp ? 'mph' : 'km/h';
  const lblA = options?.setupALabel || 'Setup A';
  const lblB = options?.setupBLabel || 'Setup B';
  const hasB = Boolean(options?.inputB && options?.resB);
  const fmtSec = (v: number | null) => (v === null ? '—' : `${v.toFixed(2)} s`);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.text('FORMMETAL · VEHICLE PERFORMANCE & LAP-TIME SPEC SHEET', 14, 11.5);
  doc.setFont('courier', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `${options?.activeCarName ? `VEHICLE: ${options.activeCarName}  ·  ` : ''}MASS: ${resA.runningMassKg} kg  ·  POWER: ${Math.round(resA.peakEngineHp)} HP  ·  DRIVE: ${inputA.driveType.toUpperCase()}  ·  MU: ${inputA.tireMuPeak.toFixed(2)}`,
    14,
    18.5
  );

  // KPI strip
  const boxY = 29;
  const boxW = (pageW - 28 - 9) / 4;
  const kpis = [
    {
      label: '0–60 MPH / 0–100',
      val: `${fmtSec(resA.zeroTo60MphSec)}`,
      sub: `0–100 mph: ${fmtSec(resA.zeroTo100MphSec)}`,
    },
    {
      label: 'TOP SPEED (VMAX)',
      val: isImp ? `${resA.topSpeedMph.toFixed(1)} mph` : `${resA.topSpeedKmh.toFixed(1)} km/h`,
      sub: resA.topSpeedLimiter === 'gear-redline' ? 'Gear / Redline Limited' : 'Aero / Power Limited',
    },
    {
      label: 'CORNERING G',
      val: `${resA.mechCorneringG.toFixed(2)} G`,
      sub: `@100 mph: ${resA.aeroCorneringGAt100Mph.toFixed(2)} G (${resA.corneringBalanceAt50Kmh})`,
    },
    {
      label: '1/4 MILE & BRAKE',
      val: `${fmtSec(resA.quarterMileTimeSec)}`,
      sub: `60–0: ${isImp ? `${resA.braking60To0Ft.toFixed(0)} ft` : `${resA.braking60To0M.toFixed(1)} m`}`,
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

  // Summary Table (with Setup B if compared)
  const summaryRows: string[][] = [
    [
      '0–60 mph / 0–100 km/h',
      `${fmtSec(resA.zeroTo60MphSec)} / ${fmtSec(resA.zeroTo100KmhSec)}`,
      ...(hasB
        ? [
            `${fmtSec(options!.resB!.zeroTo60MphSec)} / ${fmtSec(options!.resB!.zeroTo100KmhSec)}`,
            resA.zeroTo60MphSec !== null && options!.resB!.zeroTo60MphSec !== null
              ? `${options!.resB!.zeroTo60MphSec - resA.zeroTo60MphSec >= 0 ? '+' : ''}${(options!.resB!.zeroTo60MphSec - resA.zeroTo60MphSec).toFixed(2)} s`
              : '—',
          ]
        : []),
    ],
    [
      '0–100 mph / 60–100 mph',
      `${fmtSec(resA.zeroTo100MphSec)} / ${fmtSec(resA.sixtyTo100MphSec)}`,
      ...(hasB
        ? [
            `${fmtSec(options!.resB!.zeroTo100MphSec)} / ${fmtSec(options!.resB!.sixtyTo100MphSec)}`,
            resA.zeroTo100MphSec !== null && options!.resB!.zeroTo100MphSec !== null
              ? `${options!.resB!.zeroTo100MphSec - resA.zeroTo100MphSec >= 0 ? '+' : ''}${(options!.resB!.zeroTo100MphSec - resA.zeroTo100MphSec).toFixed(2)} s`
              : '—',
          ]
        : []),
    ],
    [
      '1/4 Mile ET & Trap',
      `${fmtSec(resA.quarterMileTimeSec)} @ ${resA.quarterMileTrapMph ? (isImp ? resA.quarterMileTrapMph.toFixed(1) : resA.quarterMileTrapKmh!.toFixed(1)) + ' ' + spdUnit : '—'}`,
      ...(hasB
        ? [
            `${fmtSec(options!.resB!.quarterMileTimeSec)} @ ${options!.resB!.quarterMileTrapMph ? (isImp ? options!.resB!.quarterMileTrapMph.toFixed(1) : options!.resB!.quarterMileTrapKmh!.toFixed(1)) + ' ' + spdUnit : '—'}`,
            resA.quarterMileTimeSec !== null && options!.resB!.quarterMileTimeSec !== null
              ? `${options!.resB!.quarterMileTimeSec - resA.quarterMileTimeSec >= 0 ? '+' : ''}${(options!.resB!.quarterMileTimeSec - resA.quarterMileTimeSec).toFixed(2)} s`
              : '—',
          ]
        : []),
    ],
    [
      `Top Speed (${spdUnit})`,
      `${(isImp ? resA.topSpeedMph : resA.topSpeedKmh).toFixed(1)} (${resA.topSpeedLimiter === 'gear-redline' ? 'Gear' : 'Aero'})`,
      ...(hasB
        ? [
            `${(isImp ? options!.resB!.topSpeedMph : options!.resB!.topSpeedKmh).toFixed(1)} (${options!.resB!.topSpeedLimiter === 'gear-redline' ? 'Gear' : 'Aero'})`,
            `${(isImp ? options!.resB!.topSpeedMph - resA.topSpeedMph : options!.resB!.topSpeedKmh - resA.topSpeedKmh) >= 0 ? '+' : ''}${(isImp ? options!.resB!.topSpeedMph - resA.topSpeedMph : options!.resB!.topSpeedKmh - resA.topSpeedKmh).toFixed(1)}`,
          ]
        : []),
    ],
    [
      'Cornering G (50 km/h / 100 mph)',
      `${resA.mechCorneringG.toFixed(2)} G / ${resA.aeroCorneringGAt100Mph.toFixed(2)} G`,
      ...(hasB
        ? [
            `${options!.resB!.mechCorneringG.toFixed(2)} G / ${options!.resB!.aeroCorneringGAt100Mph.toFixed(2)} G`,
            `${options!.resB!.mechCorneringG - resA.mechCorneringG >= 0 ? '+' : ''}${(options!.resB!.mechCorneringG - resA.mechCorneringG).toFixed(2)} G`,
          ]
        : []),
    ],
    [
      '60–0 mph Braking & Peak G',
      `${isImp ? `${resA.braking60To0Ft.toFixed(0)} ft` : `${resA.braking60To0M.toFixed(1)} m`} (${resA.peakBrakingG.toFixed(2)} G)`,
      ...(hasB
        ? [
            `${isImp ? `${options!.resB!.braking60To0Ft.toFixed(0)} ft` : `${options!.resB!.braking60To0M.toFixed(1)} m`} (${options!.resB!.peakBrakingG.toFixed(2)} G)`,
            `${(isImp ? options!.resB!.braking60To0Ft - resA.braking60To0Ft : options!.resB!.braking60To0M - resA.braking60To0M) >= 0 ? '+' : ''}${(isImp ? options!.resB!.braking60To0Ft - resA.braking60To0Ft : options!.resB!.braking60To0M - resA.braking60To0M).toFixed(1)}`,
          ]
        : []),
    ],
  ];

  if (options?.lapA) {
    summaryRows.push([
      `Est. Lap (${options.lapA.trackName})`,
      `${formatLapTime(options.lapA.totalLapTimeSec)} (Avg ${(isImp ? options.lapA.avgSpeedMph : options.lapA.avgSpeedKmh).toFixed(1)} ${spdUnit})`,
      ...(hasB && options.lapB
        ? [
            `${formatLapTime(options.lapB.totalLapTimeSec)}`,
            `${options.lapB.totalLapTimeSec - options.lapA.totalLapTimeSec >= 0 ? '+' : ''}${(options.lapB.totalLapTimeSec - options.lapA.totalLapTimeSec).toFixed(2)} s`,
          ]
        : []),
    ]);
  }

  autoTable(doc, {
    startY: 52,
    head: [hasB ? ['Performance Metric', lblA, lblB, 'Delta (B − A)'] : ['Performance Metric', lblA]],
    body: summaryRows,
    styles: { fontSize: 8.5, cellPadding: 2.2 },
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 14, right: 14 },
  });

  // Per-Gear Splits Table
  const afterSummaryY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 115;
  autoTable(doc, {
    startY: afterSummaryY + 7,
    head: [['Gear', 'Ratio', 'Eff. Mass', `Speed Band (${spdUnit})`, 'Duration', 'Peak G', 'Traction']],
    body: resA.gearSplits.map((g) => [
      `G${g.gear}`,
      g.ratio.toFixed(3),
      `${Math.round(g.effectiveMassKg)} kg`,
      `${(isImp ? g.startSpeedMph : g.startSpeedKmh).toFixed(0)}–${(isImp ? g.endSpeedMph : g.endSpeedKmh).toFixed(0)}`,
      `${g.durationSec.toFixed(2)} s`,
      `${g.peakAccelG.toFixed(2)} G`,
      g.wasTractionLimited ? 'Grip-Limited' : 'Hooked',
    ]),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [30, 41, 59], textColor: 255 },
    margin: { left: 14, right: 14 },
  });

  // Corner Radius Table
  const afterGearsY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 180;
  autoTable(doc, {
    startY: afterGearsY + 7,
    head: [['Corner Type', 'Radius', 'Max Lat G', `Corner Speed (${spdUnit})`, 'Aero Load', 'Balance']],
    body: resA.cornerRadiusTable.map((c) => [
      c.label,
      `${c.radiusM} m`,
      `${c.maxLatG.toFixed(2)} G`,
      `${(isImp ? c.maxSpeedMph : c.maxSpeedKmh).toFixed(1)} ${spdUnit}`,
      `${(c.aeroDownforceN / 9.80665).toFixed(0)} kg`,
      c.limitingAxle === 'front' ? 'Front (US)' : c.limitingAxle === 'rear' ? 'Rear (OS)' : 'Neutral',
    ]),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [30, 41, 59], textColor: 255 },
    margin: { left: 14, right: 14 },
  });

  // Footer disclaimer
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Approximate calculated figures from first-principles ODE & 4-wheel lateral load transfer. Actual track times vary with surface grip, tyre temp & driver technique.',
    14,
    288
  );

  const slug = (options?.activeCarName || 'vehicle')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  doc.save(`formmetal-performance-${slug || 'sim'}.pdf`);
}
