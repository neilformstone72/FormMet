import {
  CageAssemblyInput,
  CageAssemblyResult,
  JointProfileInput,
  JointProfileResult,
  SheetBendInput,
  SheetBendResult,
  TubeBendResult,
  UnitSystem,
} from '../types/engineering';
import { buildStepIsometricSvgString } from './cageStepDiagram';
import { convertMassFromKg, formatMass, massUnitLabel } from './units';

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Generate a 1:1 physical-scale SVG wrap-around cope template for Joint Profiling.
 */
export function exportJointTemplateSVG(
  input: JointProfileInput,
  result: JointProfileResult,
  unit: UnitSystem
) {
  const margin = unit === 'in' ? 0.5 : 15;
  const collarHeight = unit === 'in' ? 1.5 : 40;
  const unitAttr = unit === 'in' ? 'in' : 'mm';
  const strokeMain = unit === 'in' ? 0.02 : 0.45;
  const strokeThin = unit === 'in' ? 0.012 : 0.25;
  const fontSize = unit === 'in' ? 0.14 : 3.5;

  if (result.dualEndEnabled && result.endBResult) {
    const endB = result.endBResult;
    const calSize = unit === 'in' ? 1.0 : 25;
    const gapBetween = unit === 'in' ? 1.2 : 32;
    const width = Math.max(result.branchPerimeter, calSize * 3) + margin * 2;
    const hA = collarHeight + result.cutDepthSpan;
    const hB = collarHeight + endB.cutDepthSpan;
    const height = margin * 2 + hA + gapBetween + hB + (unit === 'in' ? 0.8 : 20);

    const topYA = margin;
    const maxCutYA = topYA + hA;
    const outerA = result.samples
      .map((s, idx) => {
        const x = margin + s.perimeterPos;
        const y = maxCutYA - (s.zOuter - result.minZOuter);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(3)} ${y.toFixed(3)}`;
      })
      .join(' ');
    const innerA = result.samples
      .map((s, idx) => {
        const x = margin + s.perimeterPos;
        const y = maxCutYA - (s.zInner - result.minZOuter);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(3)} ${y.toFixed(3)}`;
      })
      .join(' ');

    // End B inverted so square reference collar is at bottom, facing End A, sharing continuous 0 deg seam X-axis!
    const topYB = maxCutYA + gapBetween;
    const botYB = topYB + hB;
    const outerB = endB.samples
      .map((s, idx) => {
        const x = margin + s.perimeterPos;
        const y = topYB + (s.zOuter - endB.minZOuter);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(3)} ${y.toFixed(3)}`;
      })
      .join(' ');
    const innerB = endB.samples
      .map((s, idx) => {
        const x = margin + s.perimeterPos;
        const y = topYB + (s.zInner - endB.minZOuter);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(3)} ${y.toFixed(3)}`;
      })
      .join(' ');

    const quarterTicks = [0, 0.25, 0.5, 0.75, 1.0].map((frac) => {
      const x = margin + frac * result.branchPerimeter;
      const deg = Math.round(frac * 360);
      return `
        <line x1="${x.toFixed(3)}" y1="${topYA}" x2="${x.toFixed(3)}" y2="${botYB.toFixed(3)}" stroke="#cbd5e1" stroke-width="${strokeThin}" stroke-dasharray="${unit === 'in' ? '0.08,0.06' : '2,2'}"/>
        <text x="${x.toFixed(3)}" y="${(topYA - (unit === 'in' ? 0.1 : 2)).toFixed(3)}" font-family="monospace" font-size="${fontSize}" text-anchor="middle" fill="#334155">${deg}°</text>
      `;
    });

    const calX = margin;
    const calY = botYB + (unit === 'in' ? 0.2 : 5);
    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width.toFixed(3)}${unitAttr}" height="${height.toFixed(3)}${unitAttr}" viewBox="0 0 ${width.toFixed(3)} ${height.toFixed(3)}">
  <rect x="0" y="0" width="${width.toFixed(3)}" height="${height.toFixed(3)}" fill="#ffffff"/>
  ${quarterTicks.join('\n')}
  <rect x="${margin}" y="${topYA}" width="${result.branchPerimeter.toFixed(3)}" height="${hA.toFixed(3)}" fill="none" stroke="#94a3b8" stroke-width="${strokeThin}"/>
  <path d="${innerA}" fill="none" stroke="#d97706" stroke-width="${strokeThin}" stroke-dasharray="${unit === 'in' ? '0.08,0.06' : '2,1.5'}"/>
  <path d="${outerA}" fill="none" stroke="#0f172a" stroke-width="${strokeMain}"/>
  <text x="${margin + (unit === 'in' ? 0.1 : 3)}" y="${(topYA + fontSize * 1.4).toFixed(3)}" font-family="monospace" font-size="${fontSize}" fill="#0f172a">END A (${input.intersectionAngleDeg}°)</text>

  <rect x="${margin}" y="${topYB.toFixed(3)}" width="${result.branchPerimeter.toFixed(3)}" height="${hB.toFixed(3)}" fill="none" stroke="#94a3b8" stroke-width="${strokeThin}"/>
  <path d="${innerB}" fill="none" stroke="#d97706" stroke-width="${strokeThin}" stroke-dasharray="${unit === 'in' ? '0.08,0.06' : '2,1.5'}"/>
  <path d="${outerB}" fill="none" stroke="#0f172a" stroke-width="${strokeMain}"/>
  <text x="${margin + (unit === 'in' ? 0.1 : 3)}" y="${(botYB - fontSize * 0.6).toFixed(3)}" font-family="monospace" font-size="${fontSize}" fill="#0f172a">END B (${(input.endB?.intersectionAngleDeg ?? input.intersectionAngleDeg)}° · Clock ${(input.endBRotationDeg ?? 0)}°)</text>

  <rect x="${calX.toFixed(3)}" y="${calY.toFixed(3)}" width="${calSize}" height="${calSize}" fill="none" stroke="#2563eb" stroke-width="${strokeThin}"/>
  <text x="${(calX + calSize * 1.25).toFixed(3)}" y="${(calY + calSize * 0.62).toFixed(3)}" font-family="monospace" font-size="${fontSize}" fill="#1e40af">1:1 CHECK ${calSize}${unit} | Tip-to-Tip: ${(result.tipToTipLength ?? 0).toFixed(2)}${unit} | CL-to-CL: ${(result.centerToCenterLength ?? 0).toFixed(2)}${unit} | Align 0° scribe</text>
</svg>`;

    triggerDownload(
      `joint-dual-cope-template-${input.branch.shape}-${input.intersectionAngleDeg}deg.svg`,
      svg,
      'image/svg+xml;charset=utf-8'
    );
    return;
  }

  const width = result.branchPerimeter + margin * 2;
  const height = result.cutDepthSpan + collarHeight + margin * 2;

  const baseZ = result.minZOuter;
  const topY = margin;
  const maxCutY = topY + collarHeight + result.cutDepthSpan;

  const outerPath = result.samples
    .map((s, idx) => {
      const x = margin + s.perimeterPos;
      const offsetFromTip = s.zOuter - baseZ;
      const y = maxCutY - offsetFromTip;
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(3)} ${y.toFixed(3)}`;
    })
    .join(' ');

  const innerPath = result.samples
    .map((s, idx) => {
      const x = margin + s.perimeterPos;
      const offsetFromTip = s.zInner - baseZ;
      const y = maxCutY - offsetFromTip;
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(3)} ${y.toFixed(3)}`;
    })
    .join(' ');

  const quarterTicks = [0, 0.25, 0.5, 0.75, 1.0].map((frac) => {
    const x = margin + frac * result.branchPerimeter;
    const deg = Math.round(frac * 360);
    return `
      <line x1="${x.toFixed(3)}" y1="${topY}" x2="${x.toFixed(3)}" y2="${maxCutY.toFixed(3)}" stroke="#94a3b8" stroke-width="0.25" stroke-dasharray="2,2"/>
      <text x="${x.toFixed(3)}" y="${(topY - 2).toFixed(3)}" font-family="monospace" font-size="${unit === 'in' ? 0.14 : 3.5}" text-anchor="middle" fill="#334155">${deg}°</text>
    `;
  });

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width.toFixed(3)}${unitAttr}" height="${height.toFixed(3)}${unitAttr}" viewBox="0 0 ${width.toFixed(3)} ${height.toFixed(3)}">
  <rect x="0" y="0" width="${width.toFixed(3)}" height="${height.toFixed(3)}" fill="#ffffff"/>
  <rect x="${margin}" y="${topY}" width="${result.branchPerimeter.toFixed(3)}" height="${(collarHeight + result.cutDepthSpan).toFixed(3)}" fill="none" stroke="#cbd5e1" stroke-width="${strokeThin}"/>
  ${quarterTicks.join('\n')}
  <path d="${innerPath}" fill="none" stroke="#d97706" stroke-width="${strokeThin}" stroke-dasharray="${unit === 'in' ? '0.08,0.06' : '2,1.5'}"/>
  <path d="${outerPath}" fill="none" stroke="#0f172a" stroke-width="${strokeMain}"/>
  <text x="${margin}" y="${(height - margin * 0.35).toFixed(3)}" font-family="monospace" font-size="${fontSize}" fill="#0f172a">
    FormMet 1:1 Cope Template | Branch: ${input.branch.shape.toUpperCase()} ${input.branch.height}x${input.branch.width} (${input.branch.wallThickness}${unit}) -> Main: ${input.main.shape.toUpperCase()} ${input.main.height}x${input.main.width} | Angle: ${input.intersectionAngleDeg}° | Perim: ${result.branchPerimeter.toFixed(2)}${unit}
  </text>
</svg>`;

  triggerDownload(
    `joint-cope-template-${input.branch.shape}-${input.intersectionAngleDeg}deg.svg`,
    svg,
    'image/svg+xml;charset=utf-8'
  );
}

/**
 * Export Joint Profile unwrapped curve as AutoCAD DXF (POLYLINE).
 */
export function exportJointDXF(
  input: JointProfileInput,
  result: JointProfileResult
) {
  const baseZ = result.minZOuter;
  const lines: string[] = [
    '0', 'SECTION',
    '2', 'HEADER',
    '0', 'ENDSEC',
    '0', 'SECTION',
    '2', 'ENTITIES',
  ];

  const addPolyline = (pts: Array<{ x: number; y: number }>, layer: string, closed = false) => {
    lines.push('0', 'LWPOLYLINE', '8', layer, '90', String(pts.length), '70', closed ? '1' : '0');
    for (const p of pts) {
      lines.push('10', p.x.toFixed(4), '20', p.y.toFixed(4));
    }
  };

  const outerPts = result.samples.map((s) => ({
    x: s.perimeterPos,
    y: s.zOuter - baseZ,
  }));
  const innerPts = result.samples.map((s) => ({
    x: s.perimeterPos,
    y: s.zInner - baseZ,
  }));

  addPolyline(outerPts, result.dualEndEnabled ? 'END_A_OUTER_CUT' : 'OUTER_CUT', false);
  addPolyline(innerPts, result.dualEndEnabled ? 'END_A_INNER_WALL' : 'INNER_WALL', false);

  if (result.dualEndEnabled && result.endBResult) {
    const tipLen = result.tipToTipLength ?? Math.max(input.branchLength, 150);
    const endB = result.endBResult;
    const outerBPts = endB.samples.map((s) => ({
      x: s.perimeterPos,
      y: tipLen - (s.zOuter - endB.minZOuter),
    }));
    const innerBPts = endB.samples.map((s) => ({
      x: s.perimeterPos,
      y: tipLen - (s.zInner - endB.minZOuter),
    }));
    addPolyline(outerBPts, 'END_B_OUTER_CUT', false);
    addPolyline(innerBPts, 'END_B_INNER_WALL', false);
    addPolyline(
      [
        { x: 0, y: result.samples[0].zOuter - baseZ },
        { x: 0, y: tipLen - (endB.samples[0].zOuter - endB.minZOuter) },
      ],
      'SCRIBE_0_DEG',
      false
    );
  } else {
    const topY = result.cutDepthSpan + 20;
    addPolyline(
      [
        { x: 0, y: result.samples[0].zOuter - baseZ },
        { x: 0, y: topY },
        { x: result.branchPerimeter, y: topY },
        { x: result.branchPerimeter, y: result.samples[result.samples.length - 1].zOuter - baseZ },
      ],
      'REFERENCE_WRAP',
      false
    );
  }

  lines.push('0', 'ENDSEC', '0', 'EOF');
  triggerDownload(
    result.dualEndEnabled
      ? `joint-dual-cope-${input.branch.shape}-${input.intersectionAngleDeg}deg.dxf`
      : `joint-cope-${input.branch.shape}-${input.intersectionAngleDeg}deg.dxf`,
    lines.join('\n'),
    'application/dxf'
  );
}

/**
 * Export Joint Profile circumferential offset table as CSV.
 */
export function exportJointCSV(
  input: JointProfileInput,
  result: JointProfileResult,
  unit: UnitSystem
) {
  const baseZ = result.minZOuter;
  if (result.dualEndEnabled && result.endBResult) {
    const endB = result.endBResult;
    const header = `Index,Clocking_Deg,Perimeter_${unit},EndA_Outer_${unit},EndA_Inner_${unit},EndA_Bevel_Deg,EndB_Outer_${unit},EndB_Inner_${unit},EndB_Bevel_Deg`;
    const rows = result.samples.map((s, i) => {
      const sb = endB.samples[i] ?? s;
      return [
        s.index,
        s.angleDeg.toFixed(1),
        s.perimeterPos.toFixed(3),
        (s.zOuter - baseZ).toFixed(3),
        (s.zInner - baseZ).toFixed(3),
        s.bevelAngleDeg.toFixed(2),
        (sb.zOuter - endB.minZOuter).toFixed(3),
        (sb.zInner - endB.minZOuter).toFixed(3),
        sb.bevelAngleDeg.toFixed(2),
      ].join(',');
    });
    triggerDownload(
      `joint-dual-coordinates-${input.branch.shape}-${input.intersectionAngleDeg}deg.csv`,
      [
        `# Tip-to-Tip Length (${unit}),${(result.tipToTipLength ?? 0).toFixed(3)}`,
        `# Center-to-Center Length (${unit}),${(result.centerToCenterLength ?? 0).toFixed(3)}`,
        `# End B Clocking (deg),${(input.endBRotationDeg ?? 0).toFixed(1)}`,
        header,
        ...rows,
      ].join('\n'),
      'text/csv;charset=utf-8'
    );
    return;
  }

  const header = `Index,Clocking_Deg,Perimeter_${unit},Outer_Cut_Offset_${unit},Inner_Cut_Offset_${unit},Wall_Bevel_Deg,Dihedral_Deg,On_Main_Surface`;
  const rows = result.samples.map((s) =>
    [
      s.index,
      s.angleDeg.toFixed(1),
      s.perimeterPos.toFixed(3),
      (s.zOuter - baseZ).toFixed(3),
      (s.zInner - baseZ).toFixed(3),
      s.bevelAngleDeg.toFixed(2),
      s.dihedralDeg.toFixed(2),
      s.hitMain ? 'YES' : 'OVERHANG',
    ].join(',')
  );
  triggerDownload(
    `joint-coordinates-${input.branch.shape}-${input.intersectionAngleDeg}deg.csv`,
    [header, ...rows].join('\n'),
    'text/csv;charset=utf-8'
  );
}

/**
 * Export Sheet Metal Flat Pattern as 1:1 SVG.
 */
export function exportSheetFlatSVG(
  input: SheetBendInput,
  result: SheetBendResult,
  unit: UnitSystem
) {
  const margin = unit === 'in' ? 0.5 : 15;
  const blankW = result.totalFlatLength;
  const blankH = input.bendWidth;
  const svgW = blankW + margin * 2;
  const svgH = blankH + margin * 2 + (unit === 'in' ? 0.5 : 15);
  const unitAttr = unit === 'in' ? 'in' : 'mm';
  const strokeMain = unit === 'in' ? 0.02 : 0.4;
  const strokeDash = unit === 'in' ? 0.015 : 0.3;
  const fontSize = unit === 'in' ? 0.16 : 4;

  const bendLines = result.bends
    .map((b, idx) => {
      const xc = margin + b.bendLineCenter;
      const xs = margin + b.bendLineStart;
      const xe = margin + b.bendLineEnd;
      return `
        <rect x="${xs.toFixed(3)}" y="${margin}" width="${(xe - xs).toFixed(3)}" height="${blankH.toFixed(3)}" fill="#dbeafe" fill-opacity="0.4"/>
        <line x1="${xc.toFixed(3)}" y1="${margin}" x2="${xc.toFixed(3)}" y2="${(margin + blankH).toFixed(3)}" stroke="#2563eb" stroke-width="${strokeDash}" stroke-dasharray="${unit === 'in' ? '0.1,0.06' : '3,2'}"/>
        <text x="${xc.toFixed(3)}" y="${(margin - 2).toFixed(3)}" font-family="monospace" font-size="${fontSize}" text-anchor="middle" fill="#1d4ed8">B${idx + 1} ${b.bendAngleDeg}° ${b.direction.toUpperCase()}</text>
      `;
    })
    .join('\n');

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${svgW.toFixed(3)}${unitAttr}" height="${svgH.toFixed(3)}${unitAttr}" viewBox="0 0 ${svgW.toFixed(3)} ${svgH.toFixed(3)}">
  <rect x="0" y="0" width="${svgW.toFixed(3)}" height="${svgH.toFixed(3)}" fill="#ffffff"/>
  ${bendLines}
  <rect x="${margin}" y="${margin}" width="${blankW.toFixed(3)}" height="${blankH.toFixed(3)}" fill="none" stroke="#0f172a" stroke-width="${strokeMain}"/>
  <text x="${margin}" y="${(svgH - margin * 0.3).toFixed(3)}" font-family="monospace" font-size="${fontSize}" fill="#0f172a">
    Flat Blank: ${blankW.toFixed(3)} x ${blankH.toFixed(3)} ${unit} | T=${input.thickness}${unit} | K=${result.effectiveKFactor.toFixed(3)} | Bends=${result.bends.length}
  </text>
</svg>`;

  triggerDownload(`sheet-flat-pattern.svg`, svg, 'image/svg+xml;charset=utf-8');
}

/**
 * Export Sheet Metal Flat Pattern as AutoCAD DXF.
 */
export function exportSheetFlatDXF(
  input: SheetBendInput,
  result: SheetBendResult
) {
  const blankW = result.totalFlatLength;
  const blankH = input.bendWidth;
  const lines: string[] = [
    '0', 'SECTION', '2', 'HEADER', '0', 'ENDSEC',
    '0', 'SECTION', '2', 'ENTITIES',
    // Outer blank contour
    '0', 'LWPOLYLINE', '8', 'OUTER_PROFILE', '90', '4', '70', '1',
    '10', '0', '20', '0',
    '10', blankW.toFixed(4), '20', '0',
    '10', blankW.toFixed(4), '20', blankH.toFixed(4),
    '10', '0', '20', blankH.toFixed(4),
  ];

  // Bend centerlines
  for (const b of result.bends) {
    lines.push(
      '0', 'LINE',
      '8', b.direction === 'up' ? 'BEND_UP' : 'BEND_DOWN',
      '10', b.bendLineCenter.toFixed(4), '20', '0', '30', '0',
      '11', b.bendLineCenter.toFixed(4), '21', blankH.toFixed(4), '31', '0'
    );
  }

  lines.push('0', 'ENDSEC', '0', 'EOF');
  triggerDownload('sheet-flat-pattern.dxf', lines.join('\n'), 'application/dxf');
}

/**
 * Export Tube Bending cut-mark schedule CSV.
 */
export function exportTubeCSV(result: TubeBendResult, unit: UnitSystem) {
  if (result.fabMethod === 'preformed-weld' && result.preformedPlan) {
    const plan = result.preformedPlan;
    const lines: string[] = [
      `# FormMet Pre-Formed Bend Cut & Weld Schedule (${unit})`,
      `# Stock: ${plan.stockLabel} | Stock Qty: ${plan.stockUnitsNeeded} | Weld Joints: ${plan.totalWeldJoints} | Saw Cuts: ${plan.totalSawCuts}`,
      '',
      `Section,Item,Stock_Unit,Cut_Angle_Deg,CLR_${unit},Extrados_Arc_${unit},Intrados_Arc_${unit},Centerline_Arc_${unit},Chord_${unit},Extrados_Start_Mark_${unit},Extrados_End_Mark_${unit},Notes`,
    ];
    for (const c of plan.bendCuts) {
      const label =
        c.subIndex > 1 ? `B${c.bendIndex + 1}.${c.subIndex}` : `B${c.bendIndex + 1}`;
      lines.push(
        [
          'BEND_CUT',
          label,
          `#${c.stockUnitIndex}`,
          c.bendAngleDeg.toFixed(1),
          c.clr.toFixed(3),
          c.extradosArc.toFixed(3),
          c.intradosArc.toFixed(3),
          c.centerlineArc.toFixed(3),
          c.chordLength.toFixed(3),
          c.extradosStartMark.toFixed(3),
          c.extradosEndMark.toFixed(3),
          `Sweep ${c.stockStartDeg.toFixed(1)}-${c.stockEndDeg.toFixed(1)} deg`,
        ].join(',')
      );
    }
    lines.push('');
    lines.push(
      `Section,Spool_ID,Design_Length_${unit},Saw_Cut_Length_${unit},Weld_Ends,Weld_Gap_${unit},Notes`
    );
    for (const s of plan.straightCuts) {
      lines.push(
        [
          'STRAIGHT_SPOOL',
          s.id,
          s.designLength.toFixed(3),
          s.cutLength.toFixed(3),
          s.weldEnds,
          plan.weldGap.toFixed(3),
          s.sourceNote,
        ].join(',')
      );
    }
    triggerDownload(
      'tube-preformed-weld-cutlist.csv',
      lines.join('\n'),
      'text/csv;charset=utf-8'
    );
    return;
  }

  const header = `Bend_Index,Bend_Angle_Deg,Overbend_Target_Deg,Plane_Rotation_Deg,CLR_${unit},Arc_Length_${unit},Tangent_${unit},Gain_${unit},SOB_Mark_${unit},EOB_Mark_${unit},Die_Index_Mark_${unit}`;
  const rows = result.bends.map((b) =>
    [
      b.index + 1,
      b.bendAngleDeg.toFixed(2),
      b.overbendAngleDeg.toFixed(2),
      b.rotationDeg.toFixed(1),
      b.clr.toFixed(3),
      b.arcLength.toFixed(3),
      b.tangentLength.toFixed(3),
      b.bendGain.toFixed(3),
      b.sobPosition.toFixed(3),
      b.eobPosition.toFixed(3),
      b.dieMarkPosition.toFixed(3),
    ].join(',')
  );

  const lines = [header, ...rows];
  if (result.fixedStockResult) {
    const fs = result.fixedStockResult;
    lines.push('');
    lines.push(
      `# Fixed-Stock Bend-in-the-Middle (${unit}),Stock_Length=${fs.stockLength.toFixed(3)},Left_Leg=${fs.leftLeg.toFixed(3)},Right_Leg=${fs.rightLeg.toFixed(3)}`
    );
    lines.push(
      `Bend_Index,SOB_From_Left_${unit},EOB_From_Left_${unit},SOB_From_Right_${unit},EOB_From_Right_${unit},Die_Mark_From_Left_${unit}`
    );
    for (const m of fs.marks) {
      lines.push(
        [
          m.index + 1,
          m.sobFromLeft.toFixed(3),
          m.eobFromLeft.toFixed(3),
          m.sobFromRight.toFixed(3),
          m.eobFromRight.toFixed(3),
          m.dieMarkFromLeft.toFixed(3),
        ].join(',')
      );
    }
  }

  triggerDownload(
    'tube-bend-schedule.csv',
    lines.join('\n'),
    'text/csv;charset=utf-8'
  );
}

/**
 * Export complete Rollcage / Tubular Chassis Master Cut List & Stick Nesting CSV.
 */
export function exportCageCutListCSV(
  input: CageAssemblyInput,
  result: CageAssemblyResult,
  unit: UnitSystem
) {
  const mUnit = massUnitLabel(unit);
  const lines: string[] = [
    `# FormMet Rollcage & Chassis Master Cut List (${unit === 'in' ? 'Imperial' : 'Metric'})`,
    `# Project: ${input.projectName} | Standard: ${input.ruleStandard.toUpperCase()} | Sticks Needed: ${result.totalSticksNeeded} | Total Weight: ${formatMass(result.totalWeightKg, unit, 2)}`,
    '',
    `Step,Code,Member_Name,Role,Type,OD_${unit},Wall_${unit},Cut_Length_${unit},Centerline_Length_${unit},Weight_${mUnit},Stick_ID,Tooling_Profile,Bends_Summary,Cope_Start,Cope_End,Twist_Deg`,
  ];

  for (const m of result.members) {
    const bendsSummary =
      m.bends.length > 0
        ? m.bends
            .map(
              (b, idx) =>
                `B${idx + 1}:${b.bendAngleDeg.toFixed(1)}deg(Pull ${b.overbendAngleDeg.toFixed(1)}deg @SOB ${b.sobPosition.toFixed(1)})`
            )
            .join(' | ')
        : 'Straight';
    const copeA = m.startCope
      ? `${m.startCope.targetMemberCode} ${m.startCope.intersectionAngleDeg.toFixed(1)}deg (Span ${m.startCope.cutDepthSpan.toFixed(1)}${unit})`
      : 'Square/Plate';
    const copeB = m.endCope
      ? `${m.endCope.targetMemberCode} ${m.endCope.intersectionAngleDeg.toFixed(1)}deg (Span ${m.endCope.cutDepthSpan.toFixed(1)}${unit})`
      : 'Square/Plate';

    lines.push(
      [
        m.spec.stepOrder,
        m.spec.code,
        `"${m.spec.name.replace(/"/g, '""')}"`,
        m.spec.role,
        m.spec.kind,
        m.spec.outerDiameter.toFixed(3),
        m.spec.wallThickness.toFixed(3),
        m.cutLength.toFixed(2),
        m.centerlineLength.toFixed(2),
        convertMassFromKg(m.weightKg, unit).toFixed(2),
        m.assignedStickId ?? '',
        `"${(m.toolingName ?? 'Default').replace(/"/g, '""')}"`,
        `"${bendsSummary}"`,
        `"${copeA}"`,
        `"${copeB}"`,
        m.endBRotationDeg.toFixed(1),
      ].join(',')
    );
  }

  lines.push('');
  lines.push(
    `Stick_ID,OD_${unit},Wall_${unit},Material,Stock_Length_${unit},Used_${unit},Kerf_Loss_${unit},Drop_${unit},Waste_Pct,Cuts_Sequence`
  );
  for (const st of result.sticks) {
    const seq = st.cuts
      .map((c) => `${c.memberCode}(${c.cutLength.toFixed(1)})`)
      .join(' -> ');
    lines.push(
      [
        st.stickId,
        st.outerDiameter.toFixed(3),
        st.wallThickness.toFixed(3),
        `"${st.materialName}"`,
        st.stockLength.toFixed(1),
        st.usedLength.toFixed(1),
        st.kerfLoss.toFixed(1),
        st.remainingDrop.toFixed(1),
        st.wastePct.toFixed(1),
        `"${seq}"`,
      ].join(',')
    );
  }

  const slug = input.projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  triggerDownload(
    `${slug || 'chassis'}-master-cutlist.csv`,
    lines.join('\n'),
    'text/csv;charset=utf-8'
  );
}

/**
 * Export a standalone printable step-by-step Rollcage / Chassis Assembly Workbook (.html).
 */
export function exportCageWorkbookHTML(
  input: CageAssemblyInput,
  result: CageAssemblyResult,
  unit: UnitSystem
) {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const stickRows = result.sticks
    .map((st) => {
      const bars = st.cuts
        .map((c) => {
          const leftPct = (c.startPos / st.stockLength) * 100;
          const widthPct = (c.cutLength / st.stockLength) * 100;
          return `<div style="position:absolute;left:${leftPct.toFixed(2)}%;width:${widthPct.toFixed(2)}%;top:2px;bottom:2px;background:#2563eb;color:#fff;font-size:10px;font-family:monospace;display:flex;align-items:center;justify-content:center;overflow:hidden;border-radius:3px;border:1px solid #1d4ed8;">${esc(c.memberCode)} (${c.cutLength.toFixed(0)})</div>`;
        })
        .join('');
      return `
        <div style="margin-bottom:10px;border:1px solid #cbd5e1;border-radius:6px;padding:10px;background:#fff;">
          <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:6px;">
            <strong>${esc(st.stickId)} — ${st.outerDiameter.toFixed(2)}×${st.wallThickness.toFixed(2)} ${unit} (${esc(st.materialName)})</strong>
            <span style="font-family:monospace;color:#475569;">Used ${st.usedLength.toFixed(1)} / ${st.stockLength.toFixed(0)} ${unit} · Drop ${st.remainingDrop.toFixed(1)} ${unit} (${st.wastePct.toFixed(1)}% waste)</span>
          </div>
          <div style="position:relative;height:24px;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:4px;">
            ${bars}
          </div>
        </div>`;
    })
    .join('\n');

  const stepCards = result.steps
    .map((step) => {
      const svg = buildStepIsometricSvgString(result, step, 420, 230);
      const memberRows = step.members
        .map((m) => {
          const bendTxt =
            m.bends.length > 0
              ? m.bends
                  .map(
                    (b, i) =>
                      `B${i + 1}: ${b.bendAngleDeg.toFixed(1)}° (Pull <strong>${b.overbendAngleDeg.toFixed(1)}°</strong> · SOB ${b.sobPosition.toFixed(1)} ${unit})`
                  )
                  .join('<br/>')
              : 'Straight — no bends';
          const copeTxt = [
            m.startCope
              ? `Start: ${m.startCope.targetMemberCode} @ ${m.startCope.intersectionAngleDeg.toFixed(1)}°`
              : 'Start: Square/Plate',
            m.endCope
              ? `End: ${m.endCope.targetMemberCode} @ ${m.endCope.intersectionAngleDeg.toFixed(1)}°`
              : 'End: Square/Plate',
            m.startCope && m.endCope && m.spec.kind === 'straight'
              ? `Twist: ${m.endBRotationDeg.toFixed(1)}°`
              : '',
          ]
            .filter(Boolean)
            .join(' · ');

          return `
            <tr>
              <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;font-family:monospace;font-weight:700;">${esc(m.spec.code)}</td>
              <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;">${esc(m.spec.name)}<br/><span style="font-size:11px;color:#64748b;">${m.spec.outerDiameter.toFixed(2)}×${m.spec.wallThickness.toFixed(2)} ${unit} · Stick ${esc(m.assignedStickId ?? '-')}</span></td>
              <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;font-family:monospace;font-weight:700;">${m.cutLength.toFixed(1)} ${unit}</td>
              <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;font-size:11px;">${bendTxt}</td>
              <td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;font-size:11px;">${esc(copeTxt)}</td>
            </tr>`;
        })
        .join('\n');

      return `
        <section style="page-break-inside:avoid;border:1.5px solid #0f172a;border-radius:8px;padding:16px;margin-bottom:18px;background:#fff;">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #cbd5e1;padding-bottom:8px;margin-bottom:12px;">
            <div>
              <span style="display:inline-block;background:#0f172a;color:#fff;font-family:monospace;font-weight:700;font-size:13px;padding:3px 9px;border-radius:4px;margin-right:8px;">STEP ${String(step.stepNumber).padStart(2, '0')}</span>
              <strong style="font-size:16px;">${esc(step.title)}</strong>
            </div>
            <div style="font-family:monospace;font-size:12px;color:#475569;">[ &nbsp; ] Verified &amp; Tacked · +${formatMass(step.stepWeightKg, unit, 1)} (Total ${formatMass(step.cumulativeWeightKg, unit, 1)})</div>
          </div>
          <div style="display:grid;grid-template-columns:360px 1fr;gap:16px;align-items:start;">
            <div style="border:1px solid #e2e8f0;border-radius:6px;overflow:hidden;">${svg}</div>
            <div>
              <table style="width:100%;border-collapse:collapse;font-size:12px;text-align:left;margin-bottom:10px;">
                <thead>
                  <tr style="background:#f8fafc;color:#475569;border-bottom:1px solid #cbd5e1;">
                    <th style="padding:6px 8px;">ID</th>
                    <th style="padding:6px 8px;">Tube &amp; Stick</th>
                    <th style="padding:6px 8px;">Cut Len</th>
                    <th style="padding:6px 8px;">Bend Schedule</th>
                    <th style="padding:6px 8px;">Coping &amp; Clocking</th>
                  </tr>
                </thead>
                <tbody>${memberRows}</tbody>
              </table>
              <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:6px;padding:8px 10px;font-size:12px;color:#1e3a8a;margin-bottom:6px;">
                <strong>Tack Sequence:</strong> ${esc(step.tackNote)}
              </div>
              <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:8px 10px;font-size:12px;color:#334155;">
                <strong>Weld Check (${esc(step.weldNodes.join(', ') || 'Frame')}):</strong> ${esc(step.weldNote)}
              </div>
            </div>
          </div>
        </section>`;
    })
    .join('\n');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${esc(input.projectName)} — FormMet Build Workbook</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color:#0f172a; background:#f8fafc; margin:0; padding:24px; }
    .wrap { max-width: 1080px; margin: 0 auto; }
    @media print { body { background:#fff; padding:8px; } .no-print { display:none; } }
  </style>
</head>
<body>
  <div class="wrap">
    <header style="display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #0f172a;padding-bottom:12px;margin-bottom:18px;">
      <div>
        <div style="font-size:11px;font-family:monospace;color:#475569;">FORMMET CHASSIS &amp; ROLLCAGE ASSEMBLY WORKBOOK</div>
        <h1 style="margin:4px 0 0;font-size:24px;">${esc(input.projectName)}</h1>
      </div>
      <div style="text-align:right;font-family:monospace;font-size:12px;color:#334155;">
        <div>Rulebook: ${esc(input.ruleStandard.toUpperCase())} · System: ${unit === 'in' ? 'Imperial (in / lb)' : 'Metric (mm / kg)'}</div>
        <div>Total Cut: ${result.totalCutStockLength.toFixed(1)} ${unit} · Sticks: ${result.totalSticksNeeded} · Weight: ${formatMass(result.totalWeightKg, unit, 1)}</div>
      </div>
    </header>
    <div class="no-print" style="margin-bottom:14px;">
      <button onclick="window.print()" style="padding:8px 14px;background:#2563eb;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Print / Save as PDF Booklet</button>
    </div>
    <h2 style="font-size:15px;margin:0 0 10px;">Bar-Stock Cutting &amp; Nesting Plan</h2>
    ${stickRows}
    <h2 style="font-size:15px;margin:20px 0 10px;">Step-by-Step Assembly Sequence</h2>
    ${stepCards}
  </div>
</body>
</html>`;

  const slug = input.projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  triggerDownload(
    `${slug || 'chassis'}-assembly-workbook.html`,
    html,
    'text/html;charset=utf-8'
  );
}

