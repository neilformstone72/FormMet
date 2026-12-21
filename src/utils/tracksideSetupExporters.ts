import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { UnitSystem } from '../types/engineering';
import { CarProfile } from './carProfileStorage';
import {
  BumpSteerInput,
  BumpSteerResult,
  CornerWeightSetupInput,
  CornerWeightSetupResult,
  createDefaultScrutineeringPack,
  ScrutineeringPackState,
  SetupSessionRecord,
} from './tracksideSetupMath';
import { safeStorageSetJson } from './safeStorage';
import {
  createDefaultMsukNcrAuditInput,
  MsukNcrAuditInput,
  MsukNcrAuditReport,
} from './msukNcrCompliance';

const SETUP_STORE_KEY = 'formmet.tracksideSetupLogs.v1';
const SCRUTINEERING_STORAGE_KEY = 'formmet.scrutineeringPack.v1';

export function loadSetupLogsForCar(carId: string): SetupSessionRecord[] {
  try {
    const raw = window.localStorage.getItem(SETUP_STORE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((r: SetupSessionRecord) => r.carId === carId);
  } catch {
    return [];
  }
}

export function saveSetupLogRecord(rec: SetupSessionRecord): void {
  try {
    const raw = window.localStorage.getItem(SETUP_STORE_KEY);
    const parsed: SetupSessionRecord[] = raw ? JSON.parse(raw) : [];
    const next = [rec, ...(Array.isArray(parsed) ? parsed : [])].slice(0, 60);
    safeStorageSetJson(SETUP_STORE_KEY, next, 'trackside setup logs');
  } catch {
    // Ignore storage errors
  }
}

export function deleteSetupLogRecord(recId: string): void {
  try {
    const raw = window.localStorage.getItem(SETUP_STORE_KEY);
    const parsed: SetupSessionRecord[] = raw ? JSON.parse(raw) : [];
    const next = (Array.isArray(parsed) ? parsed : []).filter((r) => r.id !== recId);
    safeStorageSetJson(SETUP_STORE_KEY, next, 'trackside setup logs');
  } catch {
    // Ignore
  }
}

export function exportTracksideSetupSheetPDF(
  car: CarProfile,
  input: CornerWeightSetupInput,
  result: CornerWeightSetupResult
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(`TRACKSIDE CORNER-WEIGHT & ALIGNMENT SHEET`, 14, 10);
  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `${car.name} (${car.chassisNo})  |  ${input.circuitOrEvent} · ${input.sessionName}  |  ${input.trackTempC}°C`,
    14,
    17
  );

  const targetCross = Math.max(40, Math.min(60, input.targetCrossWeightPct ?? 50.0));

  autoTable(doc, {
    startY: 28,
    head: [['Corner', 'Scale Weight (kg)', '% of Total', `Perch Adj. (${targetCross.toFixed(1)}% Cross)`, 'Ride Height', 'Static Camber']],
    body: [
      [
        'Front Left (FL)',
        `${input.flKg.toFixed(1)} kg`,
        `${((input.flKg / Math.max(1, result.totalMassKg)) * 100).toFixed(1)}%`,
        `${result.perchTurnsToBalance.fl >= 0 ? '+' : ''}${result.perchTurnsToBalance.fl} turns`,
        `${input.frontRideHeightMm} mm`,
        `${input.frontCamberDeg}°`,
      ],
      [
        'Front Right (FR)',
        `${input.frKg.toFixed(1)} kg`,
        `${((input.frKg / Math.max(1, result.totalMassKg)) * 100).toFixed(1)}%`,
        `${result.perchTurnsToBalance.fr >= 0 ? '+' : ''}${result.perchTurnsToBalance.fr} turns`,
        `${input.frontRideHeightMm} mm`,
        `${input.frontCamberDeg}°`,
      ],
      [
        'Rear Left (RL)',
        `${input.rlKg.toFixed(1)} kg`,
        `${((input.rlKg / Math.max(1, result.totalMassKg)) * 100).toFixed(1)}%`,
        `${result.perchTurnsToBalance.rl >= 0 ? '+' : ''}${result.perchTurnsToBalance.rl} turns`,
        `${input.rearRideHeightMm} mm`,
        `${input.rearCamberDeg}°`,
      ],
      [
        'Rear Right (RR)',
        `${input.rrKg.toFixed(1)} kg`,
        `${((input.rrKg / Math.max(1, result.totalMassKg)) * 100).toFixed(1)}%`,
        `${result.perchTurnsToBalance.rr >= 0 ? '+' : ''}${result.perchTurnsToBalance.rr} turns`,
        `${input.rearRideHeightMm} mm`,
        `${input.rearCamberDeg}°`,
      ],
    ],
    styles: { fontSize: 8.5, cellPadding: 2.3 },
    headStyles: { fillColor: [30, 58, 138] },
  });

  const y1 = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 85;
  autoTable(doc, {
    startY: y1 + 6,
    head: [['Chassis Balance Parameter', 'Measured / Spec', 'Alignment & Springs', 'Value']],
    body: [
      ['Total Scaled Weight', `${result.totalMassKg} kg (${input.driverIncludedKg} kg driver, ${input.fuelLitres}L)`, 'Front Total Toe', `${input.frontToeMm} mm`],
      ['Front / Rear Split', `${result.frontPct}% F / ${result.rearPct}% R`, 'Rear Total Toe', `${input.rearToeMm} mm`],
      ['Left / Right Split', `${result.leftPct}% L / ${result.rightPct}% R`, 'Front Caster', `${input.casterDeg}°`],
      [`Cross Weight (Target ${targetCross.toFixed(1)}%)`, `${result.crossWeightPct}% (Wedge ${result.wedgeKg >= 0 ? '+' : ''}${result.wedgeKg} kg)`, 'Springs (F / R)', `${input.frontSpringNmm} / ${input.rearSpringNmm} N/mm`],
      ['Front / Rear ARB', `${input.frontArbSetting} / ${input.rearArbSetting}`, 'Perch Pitch', `${input.perchThreadPitchMm} mm/turn`],
    ],
    styles: { fontSize: 8.5, cellPadding: 2.2 },
    headStyles: { fillColor: [51, 65, 85] },
  });

  const y2 = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 150;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('ENGINEER / PADDOCK SETUP NOTES:', 14, y2 + 10);
  doc.setFont('helvetica', 'normal');
  doc.text(doc.splitTextToSize(input.notes || '—', 180), 14, y2 + 16);

  doc.save(`formmetal-setup-sheet-${car.chassisNo || 'car'}.pdf`);
}

export function exportBumpSteerCSV(
  input: BumpSteerInput,
  result: BumpSteerResult
) {
  const lines = [
    '# FormMetal Bump Steer & Tie-Rod Shim Sweep',
    `Current_Shim_mm,${input.shimThicknessMm},Optimal_Shim_mm,${result.optimalShimMm},Current_Excursion_mm,${result.totalExcursionMm},Optimal_Excursion_mm,${result.optimalExcursionMm}`,
    'Travel_mm,Current_Toe_deg,Current_Toe_Rim_mm,Optimal_Shimmed_Toe_deg',
    ...result.points.map((p) => `${p.travelMm},${p.toeDeg},${p.toeMmOnRim},${p.optToeDeg}`),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `formmetal-bump-steer-shim-${result.optimalShimMm}mm.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportBumpSteerPDF(
  input: BumpSteerInput,
  result: BumpSteerResult,
  unit: UnitSystem
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('BUMP STEER & TIE-ROD SHIM ANALYSIS SHEET', 14, 10);
  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `OPT SHIM: ${result.optimalShimMm >= 0 ? '+' : ''}${result.optimalShimMm} mm  |  EXCURSION: ${result.totalExcursionMm} -> ${result.optimalExcursionMm} mm (-${result.improvementPct}%)  |  ${unit.toUpperCase()}`,
    14,
    17
  );

  autoTable(doc, {
    startY: 28,
    head: [['Geometry Pivot / Link', 'Y / Radius (mm)', 'Z Height (mm)']],
    body: [
      ['LCA Inner Pivot', `${input.lcaInnerYMm}`, `${input.lcaInnerZMm}`],
      ['LCA Outer Ball Joint', `${input.lcaOuterYMm}`, `${input.lcaOuterZMm}`],
      ['UCA Inner Pivot', `${input.ucaInnerYMm}`, `${input.ucaInnerZMm}`],
      ['UCA Outer Ball Joint', `${input.ucaOuterYMm}`, `${input.ucaOuterZMm}`],
      ['Steering Rack Inner Joint', `${input.rackInnerYMm}`, `${input.rackInnerZMm}`],
      ['Outer Tie-Rod / Steering Arm', `${input.outerTieRodYMm} (Arm ${input.steeringArmRadiusMm})`, `${input.outerTieRodZBaseMm} + ${input.shimThicknessMm} shim`],
    ],
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [30, 58, 138] },
  });

  const y1 = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 90;
  autoTable(doc, {
    startY: y1 + 6,
    head: [['Wheel Travel (mm)', 'Current Toe (°)', 'Toe at Ø400 Rim (mm)', 'With Optimal Shim (°)']],
    body: result.points.map((p) => [
      `${p.travelMm >= 0 ? '+' : ''}${p.travelMm}`,
      `${p.toeDeg >= 0 ? '+' : ''}${p.toeDeg.toFixed(2)}°`,
      `${p.toeMmOnRim >= 0 ? '+' : ''}${p.toeMmOnRim.toFixed(2)}`,
      `${p.optToeDeg >= 0 ? '+' : ''}${p.optToeDeg.toFixed(2)}°`,
    ]),
    styles: { fontSize: 8, cellPadding: 1.8 },
    headStyles: { fillColor: [51, 65, 85] },
  });

  const y2 = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 220;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(doc.splitTextToSize(`Recommendation: ${result.directionHint}`, 182), 14, Math.min(280, y2 + 8));
  doc.save(`formmetal-bump-steer-${result.optimalShimMm}mm.pdf`);
}

export function loadScrutineeringPack(carId: string): ScrutineeringPackState {
  const def = createDefaultScrutineeringPack(carId);
  try {
    const raw = window.localStorage.getItem(SCRUTINEERING_STORAGE_KEY);
    if (!raw) return def;
    const map = JSON.parse(raw) as Record<string, ScrutineeringPackState>;
    if (map && map[carId]) return { ...def, ...map[carId] };
    return def;
  } catch {
    return def;
  }
}

export function saveScrutineeringPack(pack: ScrutineeringPackState): void {
  try {
    const raw = window.localStorage.getItem(SCRUTINEERING_STORAGE_KEY);
    const map: Record<string, ScrutineeringPackState> = raw ? JSON.parse(raw) : {};
    map[pack.carId] = pack;
    safeStorageSetJson(SCRUTINEERING_STORAGE_KEY, map, 'scrutineering sign-off pack');
  } catch {
    // Ignore storage errors
  }
}

export function exportScrutineeringSignOffPDF(
  car: CarProfile,
  pack: ScrutineeringPackState,
  unit: UnitSystem
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('TORQUE WITNESS & PRE-EVENT SCRUTINEERING SIGN-OFF', 14, 10);
  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `${car.name} (${car.chassisNo})  |  ${pack.eventTitle}  |  HARNESS EXP: ${pack.harnessExpiryYear}  |  EXT: ${pack.extinguisherServiceDate}`,
    14,
    17
  );

  autoTable(doc, {
    startY: 28,
    head: [['Critical Fastener Assembly', 'Bolt Size / Grade', 'Condition', `Spec (${unit === 'in' ? 'ft-lb' : 'Nm'})`, 'Witness Paint', 'Verified By']],
    body: pack.torqueItems.map((t) => [
      t.fastener,
      t.boltSize || '—',
      t.torqueCondition || 'Dry',
      unit === 'in' ? `${(t.specTorqueNm * 0.73756).toFixed(0)} ft-lb` : `${t.specTorqueNm} Nm`,
      t.witnessPainted ? 'PAINTED / OK' : '[   ] PENDING',
      t.verifiedBy || '________',
    ]),
    styles: { fontSize: 7.8, cellPadding: 1.9 },
    headStyles: { fillColor: [30, 58, 138] },
  });

  const y1 = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 110;
  autoTable(doc, {
    startY: y1 + 6,
    head: [['Scrutineering Item', 'Reg', 'Status', 'Inspection Note']],
    body: pack.safetyItems.map((s) => [
      s.item,
      s.regulation,
      s.status.toUpperCase(),
      s.note,
    ]),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [51, 65, 85] },
  });

  const y2 = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 220;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(`Chief Mechanic / Driver Sign-Off: ${pack.inspectorName}    Signature: _____________________    Date: _____________`, 14, Math.min(280, y2 + 12));

  doc.save(`formmetal-scrutineering-${car.chassisNo || 'car'}.pdf`);
}

const MSUK_NCR_STORAGE_KEY = 'formmet.msukNcr2026.v1';

export function loadMsukNcrAudit(car: CarProfile): MsukNcrAuditInput {
  const def = createDefaultMsukNcrAuditInput(car.engineDisplacementCc || 1998, car.name);
  try {
    const raw = window.localStorage.getItem(MSUK_NCR_STORAGE_KEY);
    if (!raw) return def;
    const map = JSON.parse(raw) as Record<string, MsukNcrAuditInput>;
    if (map && map[car.id]) {
      return { ...def, ...map[car.id], vehicleName: map[car.id].vehicleName || car.name };
    }
    return def;
  } catch {
    return def;
  }
}

export function saveMsukNcrAudit(carId: string, input: MsukNcrAuditInput): void {
  try {
    const raw = window.localStorage.getItem(MSUK_NCR_STORAGE_KEY);
    const map: Record<string, MsukNcrAuditInput> = raw ? JSON.parse(raw) : {};
    map[carId] = input;
    safeStorageSetJson(MSUK_NCR_STORAGE_KEY, map, 'MSUK NCR 2026 compliance audit');
  } catch {
    // Ignore storage errors
  }
}

export function buildMsukNcr2026Pdf(
  car: CarProfile,
  auditInput: MsukNcrAuditInput,
  report: MsukNcrAuditReport
): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.text('MOTORSPORT UK NCR 2026 EDITION 5 — SCRUTINEERING AUDIT', 14, 10);
  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `${auditInput.vehicleName || car.name} (${car.chassisNo || 'N/A'})  |  ${report.discipline.toUpperCase()}  |  ${auditInput.engineCapacityCc} cc  |  FHR: ${auditInput.fhrInUse ? 'YES' : 'NO'}`,
    14,
    16.5
  );
  doc.text(
    `VERDICT: ${report.overallVerdict}   (${report.passCount} PASS / ${report.warnCount} ADVISORY / ${report.failCount} FAIL)`,
    14,
    21.5
  );

  autoTable(doc, {
    startY: 29,
    head: [['Clause / Ch.7 Ref', 'Compliance Requirement', 'Measured / Fitted Spec', 'Status']],
    body: report.clauses.map((c) => [
      `${c.section}\n${c.clauseRef}`,
      `${c.title}\nReq: ${c.requirement}`,
      `${c.measured}\n${c.detail}`,
      c.status.toUpperCase(),
    ]),
    margin: { left: 12, right: 12 },
    tableWidth: 'auto',
    styles: { fontSize: 7.4, cellPadding: 1.8, overflow: 'linebreak' },
    headStyles: { fillColor: [30, 58, 138] },
    columnStyles: {
      0: { cellWidth: 36, font: 'courier', fontSize: 6.8 },
      1: { cellWidth: 52 },
      2: { cellWidth: 'auto' },
      3: { cellWidth: 20, halign: 'center', fontStyle: 'bold' },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 3) {
        const val = String(data.cell.raw ?? '');
        if (val === 'PASS') data.cell.styles.textColor = [5, 150, 105];
        else if (val === 'WARN') data.cell.styles.textColor = [180, 83, 9];
        else if (val === 'FAIL') data.cell.styles.textColor = [220, 38, 38];
      }
    },
  });

  const yFinal = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 255;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    `Reference: Motorsport UK NCR 2026 Edition 5 Chapter 7 (App.3 ROPS, App.4/Tech, App.5 Electrical, App.6 Fire, App.7 Seats/Harnesses). Verify event/championship SRs.`,
    14,
    Math.min(282, yFinal + 8)
  );
  return doc;
}

export function exportMsukNcr2026PDF(
  car: CarProfile,
  auditInput: MsukNcrAuditInput,
  report: MsukNcrAuditReport
): void {
  const doc = buildMsukNcr2026Pdf(car, auditInput, report);
  doc.save(`formmetal-msuk-ncr2026-${car.chassisNo || 'audit'}.pdf`);
}
