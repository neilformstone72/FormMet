import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from './engineeringRefMath';
import {
  createHeaderRunnerPreset,
  HeaderRunnerConfig,
  HeaderRunnerResult,
} from './headerRunnerMath';

export const HEADER_RUNNER_STORAGE_KEY = 'formmet.headerRunner.v1';

export function loadHeaderRunnerConfig(): HeaderRunnerConfig {
  const def = createHeaderRunnerPreset('ford-bdg-4cyl');
  try {
    const raw = window.localStorage.getItem(HEADER_RUNNER_STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.runners) && parsed.runners.length > 0) {
      return { ...def, ...parsed };
    }
    return def;
  } catch {
    return def;
  }
}

export function saveHeaderRunnerConfig(cfg: HeaderRunnerConfig): void {
  try {
    window.localStorage.setItem(HEADER_RUNNER_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage quota errors
  }
}

export function exportHeaderRunnerCSV(
  config: HeaderRunnerConfig,
  result: HeaderRunnerResult
) {
  const lines = [
    `# FormMetal Equal-Length Header Runner Build Schedule — ${config.presetName}`,
    `# Tube OD=${config.tubeOdMm}mm Wall=${config.tubeWallMm}mm Alloy=${config.alloy} Target=${config.targetLengthMm}mm (+/-${config.toleranceMm}mm)`,
    'Cylinder,Step,Segment_Type,Length_or_Arc_mm,Bend_Deg,Clock_Twist_Deg,Pie_Slices,Shop_Cut_Note,Total_Runner_mm,Delta_Target_mm',
  ];
  for (const r of result.runners) {
    for (const s of r.segments) {
      lines.push(
        [
          `"${r.label}"`,
          s.stepNo,
          s.type,
          s.arcOrStraightLenMm,
          s.bendAngleDeg,
          s.clockingTwistDeg,
          s.pieSlices,
          `"${s.cutAnglesLabel}"`,
          r.centerlineLengthMm,
          r.deltaTargetMm,
        ].join(',')
      );
    }
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `formmetal-header-runners.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportHeaderRunnerPDF(
  config: HeaderRunnerConfig,
  result: HeaderRunnerResult,
  unit: UnitSystem
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(`EQUAL-LENGTH HEADER BUILD SHEET — ${config.presetName.toUpperCase()}`, 14, 10);
  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `TUBE Ø${fmtLen(config.tubeOdMm, unit, 1, 2)} x ${fmtLen(config.tubeWallMm, unit, 1, 2)} (${config.alloy.toUpperCase()})  |  TARGET ${fmtLen(config.targetLengthMm, unit, 0, 1)} ±${config.toleranceMm}mm  |  SPREAD ${result.spreadMm}mm`,
    14,
    17
  );

  autoTable(doc, {
    startY: 28,
    head: [['Cylinder', 'Centerline Len', 'Δ Target', 'Status', 'Mandrel Bends', 'Pie Slices', 'Est. Mass']],
    body: result.runners.map((r) => [
      r.label,
      fmtLen(r.centerlineLengthMm, unit, 1, 2),
      `${r.deltaTargetMm >= 0 ? '+' : ''}${r.deltaTargetMm} mm`,
      r.withinTolerance ? 'EQUAL PASS' : 'ADJUST',
      String(r.totalMandrelBends),
      String(r.totalPieSlices),
      `${r.estimatedMassGrams} g`,
    ]),
    styles: { fontSize: 8.5, cellPadding: 2.3 },
    headStyles: { fillColor: [30, 58, 138] },
  });

  const afterSummaryY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 85;
  const stepRows: string[][] = [];
  for (const r of result.runners) {
    for (const s of r.segments) {
      stepRows.push([
        r.label,
        `#${s.stepNo}`,
        s.type === 'straight' ? 'Straight' : s.type === 'mandrel-bend' ? 'Mandrel' : 'Pie-Cut',
        `${s.arcOrStraightLenMm} mm`,
        s.bendAngleDeg > 0 ? `${s.bendAngleDeg}°` : '—',
        `${s.clockingTwistDeg}°`,
        s.cutAnglesLabel,
      ]);
    }
  }

  autoTable(doc, {
    startY: afterSummaryY + 6,
    head: [['Runner', 'Step', 'Type', 'Cut / Arc', 'Angle', 'Clocking', 'Workshop Setup / Pie-Cut Spec']],
    body: stepRows,
    styles: { fontSize: 7.5, cellPadding: 1.8 },
    headStyles: { fillColor: [51, 65, 85] },
  });

  doc.save('formmetal-equal-length-header-build.pdf');
}
