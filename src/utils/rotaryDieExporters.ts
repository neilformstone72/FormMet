import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { UnitSystem } from '../types/engineering';
import { RotaryDieCompleteAnalysis } from './rotaryDieSpringbackMath';

export function buildRotaryDieSetupCardPdf(
  analysis: RotaryDieCompleteAnalysis,
  unit: UnitSystem
): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const s = unit === 'in' ? 1 / 25.4 : 1;
  const uLabel = unit === 'in' ? 'in' : 'mm';
  const fmt = (mm: number, d = unit === 'in' ? 2 : 1) => (mm * s).toFixed(d);

  // Header Bar
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, 210, 24, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('ROTARY-DRAW TUBE BENDER DIE & SPRINGBACK SETUP CARD', 14, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184); // slate-400
  doc.text(
    `Die: ${analysis.dieProfileName ?? 'Custom Die'} · Alloy: ${analysis.materialName} · Printed ${new Date().toLocaleDateString()}`,
    14,
    18
  );

  // Section 1: Die & Section Specifications Block
  autoTable(doc, {
    startY: 28,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2, textColor: [30, 41, 59] },
    headStyles: { fillColor: [30, 58, 138], textColor: [255, 255, 255], fontStyle: 'bold' },
    head: [['PARAMETER', 'VALUE', 'PARAMETER', 'VALUE']],
    body: [
      [
        'Tube Outer Diameter (Do)',
        `${fmt(analysis.section.odMm, 3)} ${uLabel}`,
        'Centerline Radius (CLR)',
        `${fmt(analysis.die.clrMm)} ${uLabel} (${analysis.die.clrOverDRatio}×D)`,
      ],
      [
        'Tube Wall Thickness (t)',
        `${fmt(analysis.section.wallMm, 3)} ${uLabel}`,
        'Die Blank Outer Diameter',
        `${fmt(analysis.die.dieBlankOdMm)} ${uLabel}`,
      ],
      [
        'Tube Inner Diameter (Di)',
        `${fmt(analysis.section.idMm, 3)} ${uLabel}`,
        'Die Groove Radius / Depth',
        `R${fmt(analysis.die.grooveRadiusMm)} / ${fmt(analysis.die.grooveDepthMm)} ${uLabel}`,
      ],
      [
        'Wall Factor (Do / t)',
        `${analysis.section.wallFactor.toFixed(1)} (${analysis.section.wallFactor > 20 ? 'Thin-Wall' : 'Standard'})`,
        'Min Clamp Straight Grip',
        `${fmt(analysis.die.minClampLengthMm)} ${uLabel} (≥ 2.5×D)`,
      ],
      [
        'Plastic Section Modulus (Zp)',
        `${(analysis.section.plasticSectionModulusMm3 * (unit === 'in' ? Math.pow(s, 3) : 1)).toFixed(unit === 'in' ? 3 : 0)} ${uLabel}³`,
        'Pressure Die Slide Length',
        `${fmt(analysis.die.minPressureDieLengthMm)} ${uLabel}`,
      ],
      [
        'Material Yield Strength (σy)',
        `${analysis.yieldMPa} MPa (${Math.round(analysis.yieldMPa * 0.145038)} ksi)`,
        'Elastic Modulus (E)',
        `${analysis.elasticModulusGPa} GPa (${(analysis.elasticModulusGPa * 145.038).toFixed(0)} ksi)`,
      ],
    ],
  });

  // Section 2: Mandrel & Wiper Tooling Selection Matrix
  let lastY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('INTERNAL MANDREL & WIPER TOOLING REQUIREMENTS', 14, lastY);

  autoTable(doc, {
    startY: lastY + 2,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2, textColor: [30, 41, 59] },
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold' },
    head: [['TOOLING ELEMENT', 'RECOMMENDED SPECIFICATION', 'SHOP SETUP GUIDELINE']],
    body: [
      [
        'Bend Severity Index (S)',
        `S = ${analysis.mandrelWiper.severityIndex} (${analysis.mandrelWiper.mandrelType.toUpperCase()})`,
        analysis.mandrelWiper.severityIndex < 15
          ? 'Low wrinkle risk — mandrel-free rotary draw permitted.'
          : analysis.mandrelWiper.severityIndex < 35
            ? 'Moderate severity — plug or single ball mandrel recommended.'
            : 'Severe thin-wall draw — multi-ball mandrel + wiper die required.',
      ],
      [
        'Mandrel Body & Balls',
        `${analysis.mandrelWiper.ballCount} Ball(s) · Shank Ø${fmt(analysis.mandrelWiper.mandrelShankDiaMm, 3)} ${uLabel} · Ball Ø${fmt(analysis.mandrelWiper.mandrelBallDiaMm, 3)} ${uLabel}`,
        `Pitch: ${fmt(analysis.mandrelWiper.ballPitchMm)} ${uLabel} · Projection: +${fmt(analysis.mandrelWiper.mandrelNoseProjectionMm, 3)} ${uLabel} past SOB tangent.`,
      ],
      [
        'Wiper Die Tooling',
        analysis.mandrelWiper.wiperRequired ? 'MANDATORY WIPER DIE' : 'Not required for this CLR/D',
        analysis.mandrelWiper.wiperRequired
          ? `${analysis.mandrelWiper.recommendedWiperMaterial} · Rake ${analysis.mandrelWiper.wiperRakeAngleDeg}° · Setback ${fmt(analysis.mandrelWiper.wiperSetbackMm, 2)} ${uLabel}.`
          : 'Zero wiper die required; standard pressure die clamp gives clean extrados.',
      ],
      [
        'Wall Thinning / Thickening',
        `Extrados: -${analysis.springback.extradosThinningPct}% · Intrados: +${analysis.springback.intradosThickeningPct}%`,
        `Natural Ovalization: ~${analysis.springback.estimatedOvalizationPct}% (without mandrel).`,
      ],
    ],
  });

  // Section 3: Springback Physics & Angle Compensation Chart
  lastY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `ANGLE-BY-ANGLE OVERBEND & SPRINGBACK CHART (Ks=${analysis.springback.effectiveKs.toFixed(4)}, Slack=${analysis.springback.slackOffsetDeg > 0 ? '+' : ''}${analysis.springback.slackOffsetDeg}°)` ,
    14,
    lastY
  );

  autoTable(doc, {
    startY: lastY + 2,
    theme: 'striped',
    styles: { fontSize: 8, cellPadding: 2, textColor: [30, 41, 59] },
    headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255], fontStyle: 'bold' },
    head: [
      [
        'TARGET ANGLE',
        'PULL / DIAL SETTING',
        'SPRINGBACK DROP',
        'RELAXED RADIUS',
        'CLR GROWTH',
        'LOADED ARC',
        'CHORD (SOB-EOB)',
      ],
    ],
    body: analysis.angleTable.map((row) => [
      `${row.targetAngleDeg.toFixed(0)}°`,
      `${row.overbendAngleDeg.toFixed(1)}°`,
      `-${row.springbackDropDeg.toFixed(1)}°`,
      `${fmt(row.relaxedRadiusMm)} ${uLabel}`,
      `+${fmt(row.relaxedRadiusMm - analysis.die.clrMm)} ${uLabel}`,
      `${fmt(row.loadedArcLengthMm)} ${uLabel}`,
      `${fmt(row.chordLengthMm)} ${uLabel}`,
    ]),
  });

  // Footer notes & signoff
  lastY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'FormMet Fabrication Engineering · Verified solid mechanics elastic-plastic springback model [Δκ = Mp / (EI)]. Test scrap coupons before production bending.',
    14,
    Math.min(285, lastY)
  );

  return doc;
}

export function exportRotaryDieSetupCardPDF(
  analysis: RotaryDieCompleteAnalysis,
  unit: UnitSystem
): void {
  const doc = buildRotaryDieSetupCardPdf(analysis, unit);
  const cleanName = (analysis.dieProfileName ?? 'Rotary-Die').replace(/[^a-zA-Z0-9_-]/g, '-');
  doc.save(`${cleanName}-Setup-Card.pdf`);
}

export function exportRotaryDieSetupCSV(
  analysis: RotaryDieCompleteAnalysis,
  unit: UnitSystem
): void {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const uLabel = unit === 'in' ? 'in' : 'mm';
  const fmt = (mm: number, d = unit === 'in' ? 3 : 2) => (mm * s).toFixed(d);

  const lines: string[] = [
    '# FormMet Rotary-Draw Tube Bender Die Setup & Springback Compensation Card',
    `# Die: ${analysis.dieProfileName ?? 'Custom Die'}`,
    `# Material: ${analysis.materialName} (Yield: ${analysis.yieldMPa} MPa, Modulus: ${analysis.elasticModulusGPa} GPa)`,
    `# Tube: ${fmt(analysis.section.odMm)} OD x ${fmt(analysis.section.wallMm)} Wall ${uLabel}`,
    `# Die Centerline Radius: ${fmt(analysis.die.clrMm)} ${uLabel} (${analysis.die.clrOverDRatio}xD)`,
    `# Die Blank Diameter: ${fmt(analysis.die.dieBlankOdMm)} ${uLabel}`,
    `# Min Clamp Grip: ${fmt(analysis.die.minClampLengthMm)} ${uLabel}`,
    `# Springback Factor Ks: ${analysis.springback.effectiveKs}`,
    `# Machine Slack Offset: ${analysis.springback.slackOffsetDeg} deg`,
    `# Extrados Thinning: ${analysis.springback.extradosThinningPct}%`,
    `# Intrados Thickening: ${analysis.springback.intradosThickeningPct}%`,
    '',
    'TargetAngleDeg,OverbendPullAngleDeg,SpringbackDropDeg,RelaxedRadius,ClrGrowth,LoadedArcLength,ChordSobEob',
  ];

  for (const row of analysis.angleTable) {
    lines.push(
      [
        row.targetAngleDeg.toFixed(1),
        row.overbendAngleDeg.toFixed(1),
        row.springbackDropDeg.toFixed(1),
        fmt(row.relaxedRadiusMm),
        fmt(row.relaxedRadiusMm - analysis.die.clrMm),
        fmt(row.loadedArcLengthMm),
        fmt(row.chordLengthMm),
      ].join(',')
    );
  }

  const csvContent = lines.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const cleanName = (analysis.dieProfileName ?? 'Rotary-Die').replace(/[^a-zA-Z0-9_-]/g, '-');
  a.download = `${cleanName}-Springback-Chart.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
