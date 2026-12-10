import {
  BracketDesignInput,
  BracketDesignResult,
  CageAssemblyInput,
  CageAssemblyResult,
  DrillReferenceRow,
  DrillSpeedInput,
  DrillSpeedResult,
  FastenerMatrixRow,
  FastenerTorqueInput,
  FastenerTorqueResult,
  JointProfileInput,
  JointProfileResult,
  PanelFormingInput,
  PanelFormingResult,
  PlateRollInput,
  PlateRollResult,
  SheetBendInput,
  SheetBendResult,
  ShrinkStretchInput,
  ShrinkStretchResult,
  SuspensionAnalysisInput,
  SuspensionAnalysisResult,
  TubeBendResult,
  UnitSystem,
  WeldReferenceRow,
  WeldingInput,
  WeldingResult,
  WireGaugeMatrixRow,
  WireSpecInput,
  WireSpecResult,
} from '../types/engineering';
import {
  exportBracketCAD,
  exportCageCAD,
  exportJointCAD,
  exportPanelFormingCAD,
  exportRollingCAD,
  exportSheetCAD,
  exportShrinkStretchCAD,
  exportTubeCAD,
} from './cadExporter';
import { buildStepIsometricSvgString } from './cageStepDiagram';
import { convertMassFromKg, formatMass, massUnitLabel } from './units';

export {
  exportBracketCAD,
  exportCageCAD,
  exportJointCAD,
  exportPanelFormingCAD,
  exportRollingCAD,
  exportSheetCAD,
  exportShrinkStretchCAD,
  exportTubeCAD,
};
export type { CadDimension, CadFormat } from './cadExporter';
export {
  buildSuspensionPartsList,
  exportSuspensionPartsPDF,
} from './suspensionPartsList';
export type {
  SuspensionHardwareItem,
  SuspensionPartCategory,
  SuspensionPartsListSummary,
} from './suspensionPartsList';
export {
  buildToolMakingBlueprintSVGString,
  exportToolMakingBlueprintSVG,
  exportToolMakingCSV,
  exportToolMakingDXF,
  exportToolMakingSheetHTML,
} from './toolMakingExporters';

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
 * Export Joint Profile unwrapped curve as AutoCAD DXF (POLYLINE + INSUNITS + Layers).
 */
export function exportJointDXF(
  input: JointProfileInput,
  result: JointProfileResult,
  unit: UnitSystem = 'mm'
) {
  exportJointCAD(input, result, unit, '2d', 'dxf');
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
 * Export Sheet Metal Flat Pattern as AutoCAD DXF (with $INSUNITS, bend zones & formed profile).
 */
export function exportSheetFlatDXF(
  input: SheetBendInput,
  result: SheetBendResult,
  unit: UnitSystem = 'mm'
) {
  exportSheetCAD(input, result, unit, '2d', 'dxf');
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

  if (result.fabMethod === 'pie-cut' && result.pieCutPlan) {
    const plan = result.pieCutPlan;
    const lines: string[] = [
      `# FormMet Pie-Cut (Mitered Slice) Fabrication Schedule (${unit})`,
      `# Style: ${plan.cutStyle} | Pie Slices: ${plan.totalPiePieces} | Saw Cuts: ${plan.totalSawCuts} | Weld Joints: ${plan.totalWeldJoints} | Raw Tube: ${plan.totalRawTubeLength.toFixed(3)} ${unit}`,
      '',
      `Section,Bend,Bend_Angle_Deg,Segments_N,Physical_Pieces,Angle_Per_Seg_Deg,Saw_Miter_Angle_Deg,Saw_Flip_Deg,Plane_Rotation_Deg,Twist_Per_Joint_Deg,CLR_${unit},Long_L_out_${unit},Centerline_L_cl_${unit},Short_L_in_${unit},Stock_With_Kerf_${unit}`,
    ];
    for (const bp of plan.bends) {
      lines.push(
        [
          'PIE_BEND',
          `B${bp.bendIndex + 1}`,
          bp.bendAngleDeg.toFixed(2),
          bp.segmentCount,
          bp.pieceCount,
          bp.anglePerSegmentDeg.toFixed(2),
          bp.sawMiterAngleDeg.toFixed(2),
          bp.cutFlipRotationDeg.toFixed(0),
          bp.planeRotationDeg.toFixed(1),
          bp.segmentTwistDeg.toFixed(1),
          bp.clr.toFixed(3),
          bp.outerLength.toFixed(3),
          bp.centerlineLength.toFixed(3),
          bp.innerLength.toFixed(3),
          bp.stockConsumedLength.toFixed(3),
        ].join(',')
      );
    }
    lines.push('');
    lines.push(
      `Section,Seq,Piece_ID,Kind,Start_Miter_Deg,End_Miter_Deg,Long_L_out_${unit},Centerline_L_cl_${unit},Short_L_in_${unit},Joint_Rotation_Deg,Cumulative_Clocking_Deg,Tape_Offset_${unit},Note`
    );
    for (const piece of plan.assemblyPieces) {
      lines.push(
        [
          'ASSEMBLY_PIECE',
          piece.seqNo,
          piece.pieceId,
          piece.kind,
          piece.startCutAngleDeg.toFixed(2),
          piece.endCutAngleDeg.toFixed(2),
          piece.outerLength.toFixed(3),
          piece.centerlineLength.toFixed(3),
          piece.innerLength.toFixed(3),
          piece.assemblyRotationDeg.toFixed(1),
          piece.cumulativeClockingDeg.toFixed(1),
          piece.circumferentialOffset.toFixed(3),
          `"${piece.note.replace(/"/g, '""')}"`,
        ].join(',')
      );
    }
    triggerDownload(
      'tube-pie-cut-schedule.csv',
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
      : m.startPlateMiter
        ? `Plate Miter ${m.startPlateMiter.miterAngleDeg.toFixed(1)}deg (+${m.startPlateMiter.cutAllowance.toFixed(1)}${unit})`
        : 'Square/Bracket';
    const copeB = m.endCope
      ? `${m.endCope.targetMemberCode} ${m.endCope.intersectionAngleDeg.toFixed(1)}deg (Span ${m.endCope.cutDepthSpan.toFixed(1)}${unit})`
      : m.endPlateMiter
        ? `Plate Miter ${m.endPlateMiter.miterAngleDeg.toFixed(1)}deg (+${m.endPlateMiter.cutAllowance.toFixed(1)}${unit})`
        : 'Square/Bracket';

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

  if (result.fabricatedPanels && result.fabricatedPanels.length > 0) {
    const s = unit === 'in' ? 1 / 25.4 : 1;
    lines.push('');
    lines.push(
      `Plate_Panel_Name,Thickness_${unit},Flat_Length_${unit},Flat_Width_${unit},Bends,Weight_${mUnit},Notes`
    );
    for (const p of result.fabricatedPanels) {
      lines.push(
        [
          `"${p.name.replace(/"/g, '""')}"`,
          (p.thicknessMm * s).toFixed(3),
          (p.flatLengthMm * s).toFixed(2),
          (p.widthMm * s).toFixed(2),
          p.bendsCount,
          convertMassFromKg(p.weightKg, unit).toFixed(2),
          `"${p.notes.replace(/"/g, '""')}"`,
        ].join(',')
      );
    }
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
              : m.startPlateMiter
                ? `Start: Plate Miter ${m.startPlateMiter.miterAngleDeg.toFixed(1)}° (+${m.startPlateMiter.cutAllowance.toFixed(1)} ${unit})`
                : 'Start: Square/Bracket',
            m.endCope
              ? `End: ${m.endCope.targetMemberCode} @ ${m.endCope.intersectionAngleDeg.toFixed(1)}°`
              : m.endPlateMiter
                ? `End: Plate Miter ${m.endPlateMiter.miterAngleDeg.toFixed(1)}° (+${m.endPlateMiter.cutAllowance.toFixed(1)} ${unit})`
                : 'End: Square/Bracket',
            (m.startCope || m.startPlateMiter) &&
            (m.endCope || m.endPlateMiter) &&
            m.spec.kind === 'straight'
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

/**
 * Build physical-scale 1:1 Flat Material Template SVG markup for Metal Rolling.
 */
function buildRollingFlatTemplateSvgMarkup(
  input: PlateRollInput,
  result: PlateRollResult,
  unit: UnitSystem
): { svg: string; blankW: number; blankH: number } {
  const margin = unit === 'in' ? 0.5 : 14;
  const calSize = unit === 'in' ? 1.0 : 25;
  const blankW = result.blankWidth;
  const blankH = result.blankHeight;
  const footerH = unit === 'in' ? 1.45 : 38;
  const svgW = Math.max(blankW, calSize * 3.5) + margin * 2;
  const svgH = blankH + margin * 2 + footerH;
  const unitAttr = unit === 'in' ? 'in' : 'mm';
  const strokeMain = unit === 'in' ? 0.02 : 0.45;
  const strokeDash = unit === 'in' ? 0.013 : 0.3;
  const strokeThin = unit === 'in' ? 0.01 : 0.22;
  const fontSize = unit === 'in' ? 0.14 : 3.6;
  const smallFont = unit === 'in' ? 0.11 : 2.9;

  let bodySvg = '';
  if (input.profileType === 'cone' && result.coneLayout) {
    const cone = result.coneLayout;
    const pts = input.includePrebendTrim && cone.trimPts ? cone.trimPts : cone.flatPts;
    let minX = Infinity;
    for (const p of pts) {
      if (p.x < minX) minX = p.x;
    }
    const offX = margin - minX;
    const toSvg = (p: { x: number; y: number }) =>
      `${(p.x + offX).toFixed(3)},${(margin + blankH - p.y).toFixed(3)}`;

    // Bounding stock rectangle
    bodySvg += `<rect x="${margin}" y="${margin}" width="${blankW.toFixed(3)}" height="${blankH.toFixed(3)}" fill="none" stroke="#cbd5e1" stroke-width="${strokeThin}" stroke-dasharray="${unit === 'in' ? '0.12,0.08' : '3,2'}"/>`;

    // Main cut polygon
    bodySvg += `<polygon points="${pts.map(toSvg).join(' ')}" fill="#eff6ff" fill-opacity="0.35" stroke="#0f172a" stroke-width="${strokeMain}"/>`;

    // Net trim target polygon when sacrificial pre-bend tabs are enabled
    if (input.includePrebendTrim && cone.trimPts) {
      bodySvg += `<polygon points="${cone.flatPts.map(toSvg).join(' ')}" fill="none" stroke="#d97706" stroke-width="${strokeDash}" stroke-dasharray="${unit === 'in' ? '0.1,0.06' : '3,2'}"/>`;
    }

    // Radial roll guide scribes across net fan (25%, 50%, 75%)
    const halfCount = Math.floor(cone.flatPts.length / 2);
    if (halfCount > 4) {
      for (const frac of [0.25, 0.5, 0.75]) {
        const iOuter = Math.round(frac * (halfCount - 1));
        const iInner = cone.flatPts.length - 1 - iOuter;
        const pOut = cone.flatPts[iOuter];
        const pIn = cone.flatPts[iInner];
        if (pOut && pIn) {
          const x1 = pIn.x + offX;
          const y1 = margin + blankH - pIn.y;
          const x2 = pOut.x + offX;
          const y2 = margin + blankH - pOut.y;
          bodySvg += `<line x1="${x1.toFixed(3)}" y1="${y1.toFixed(3)}" x2="${x2.toFixed(3)}" y2="${y2.toFixed(3)}" stroke="#2563eb" stroke-width="${strokeDash}" stroke-dasharray="${unit === 'in' ? '0.1,0.06' : '3,2'}"/>`;
        }
      }
    }
  } else {
    const cutW = result.cutWidthWithTrim;
    const trimOff = input.includePrebendTrim ? result.flatSpotPerEdge : 0;
    const scribes = [0.25, 0.5, 0.75]
      .map((f) => {
        const sx = margin + trimOff + result.targetNeutralArcLength * f;
        const deg = Math.round((input.profileType === 'cylinder' ? 360 : input.sweepAngleDeg) * f);
        return `
          <line x1="${sx.toFixed(3)}" y1="${margin}" x2="${sx.toFixed(3)}" y2="${(margin + blankH).toFixed(3)}" stroke="#2563eb" stroke-width="${strokeDash}" stroke-dasharray="${unit === 'in' ? '0.1,0.06' : '3,2'}"/>
          <text x="${sx.toFixed(3)}" y="${(margin - smallFont * 0.45).toFixed(3)}" font-family="monospace" font-size="${smallFont}" text-anchor="middle" fill="#1d4ed8">${deg}°</text>
        `;
      })
      .join('\n');
    const trimLines = input.includePrebendTrim
      ? `<line x1="${(margin + trimOff).toFixed(3)}" y1="${margin}" x2="${(margin + trimOff).toFixed(3)}" y2="${(margin + blankH).toFixed(3)}" stroke="#d97706" stroke-width="${strokeDash}" stroke-dasharray="${unit === 'in' ? '0.08,0.06' : '2.5,1.5'}"/>
         <line x1="${(margin + cutW - trimOff).toFixed(3)}" y1="${margin}" x2="${(margin + cutW - trimOff).toFixed(3)}" y2="${(margin + blankH).toFixed(3)}" stroke="#d97706" stroke-width="${strokeDash}" stroke-dasharray="${unit === 'in' ? '0.08,0.06' : '2.5,1.5'}"/>`
      : '';
    bodySvg = `
      ${scribes}
      ${trimLines}
      <rect x="${margin}" y="${margin}" width="${cutW.toFixed(3)}" height="${blankH.toFixed(3)}" fill="#eff6ff" fill-opacity="0.3" stroke="#0f172a" stroke-width="${strokeMain}"/>
    `;
  }

  const calY = margin + blankH + (unit === 'in' ? 0.25 : 7);
  const coneSummary =
    input.profileType === 'cone' && result.coneLayout
      ? ` | Cone R1=${result.coneLayout.neutralR1.toFixed(2)} R2=${result.coneLayout.neutralR2.toFixed(2)} Sector=${result.coneLayout.sectorAngleDeg.toFixed(1)}° Chord=${result.coneLayout.chordWidth.toFixed(2)}`
      : '';

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${svgW.toFixed(3)}${unitAttr}" height="${svgH.toFixed(3)}${unitAttr}" viewBox="0 0 ${svgW.toFixed(3)} ${svgH.toFixed(3)}">
  <rect x="0" y="0" width="${svgW.toFixed(3)}" height="${svgH.toFixed(3)}" fill="#ffffff"/>
  ${bodySvg}
  <rect x="${margin}" y="${calY.toFixed(3)}" width="${calSize}" height="${calSize}" fill="none" stroke="#2563eb" stroke-width="${strokeThin}"/>
  <text x="${(margin + calSize * 1.25).toFixed(3)}" y="${(calY + calSize * 0.42).toFixed(3)}" font-family="monospace" font-size="${fontSize}" font-weight="bold" fill="#0f172a">
    1:1 CHECK ${calSize}${unit} × ${calSize}${unit} | Blank: ${blankW.toFixed(2)} × ${blankH.toFixed(2)} ${unit}
  </text>
  <text x="${(margin + calSize * 1.25).toFixed(3)}" y="${(calY + calSize * 0.85).toFixed(3)}" font-family="monospace" font-size="${smallFont}" fill="#334155">
    T=${input.thickness}${unit} | OD=${result.majorOD.toFixed(2)}${input.profileType === 'cone' ? `->${result.minorOD.toFixed(2)}` : ''}${unit} | K=${result.effectiveKFactor.toFixed(3)} | Over-Roll ID=${result.overRollTargetID.toFixed(2)}${unit}${coneSummary}
  </text>
</svg>`;

  return { svg, blankW, blankH };
}

/**
 * Export Metal Rolling 1:1 Flat Blank Pattern as SVG (Rectangular blank or Conical fan).
 */
export function exportRollingFlatSVG(
  input: PlateRollInput,
  result: PlateRollResult,
  unit: UnitSystem
) {
  const { svg } = buildRollingFlatTemplateSvgMarkup(input, result, unit);
  triggerDownload(
    `rolled-${input.profileType}-flat-template.svg`,
    svg,
    'image/svg+xml;charset=utf-8'
  );
}

/**
 * Export a printable 1:1 HTML/PDF Flat Material Template & Rolling Setup Sheet.
 */
export function exportRollingTemplateHTML(
  input: PlateRollInput,
  result: PlateRollResult,
  unit: UnitSystem
) {
  const { svg, blankW, blankH } = buildRollingFlatTemplateSvgMarkup(input, result, unit);
  const inlineSvg = svg.replace(/^<\?xml[^>]*>\s*/i, '');
  const titleLabel =
    input.profileType === 'cone'
      ? `Conical Reducer (${result.majorOD.toFixed(1)} → ${result.minorOD.toFixed(1)} ${unit})`
      : input.profileType === 'cylinder'
        ? `Rolled Tube (${result.majorOD.toFixed(1)} ${unit} OD × ${input.length.toFixed(1)} ${unit})`
        : `Rolled ${input.sweepAngleDeg}° Arc Shell (${result.majorOD.toFixed(1)} ${unit} OD)`;

  const coneBlock =
    input.profileType === 'cone' && result.coneLayout
      ? `<div style="margin-top:10px;padding:10px;border:1px solid #bfdbfe;background:#eff6ff;border-radius:6px;font-family:monospace;font-size:12px;">
          <strong>CONICAL TRAMMEL LAYOUT:</strong>
          Inner Arc R1 = ${result.coneLayout.neutralR1.toFixed(2)} ${unit} ·
          Outer Arc R2 = ${result.coneLayout.neutralR2.toFixed(2)} ${unit} ·
          Slant S = ${result.coneLayout.slantHeight.toFixed(2)} ${unit} ·
          Included Angle θ = ${result.coneLayout.sectorAngleDeg.toFixed(2)}° ·
          Chord = ${result.coneLayout.chordWidth.toFixed(2)} ${unit}
        </div>`
      : '';

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>FormMet 1:1 Flat Template — ${titleLabel}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color:#0f172a; margin:0; padding:20px; background:#f8fafc; }
    .sheet { max-width: 1100px; margin: 0 auto; background:#fff; padding:20px; border:1px solid #cbd5e1; border-radius:8px; }
    .template-wrap { margin-top:14px; overflow:auto; border:1px solid #e2e8f0; padding:8px; background:#fff; }
    .template-wrap svg { display:block; max-width:100%; height:auto; }
    @media print {
      body { background:#fff; padding:0; }
      .sheet { border:none; padding:0; max-width:none; }
      .no-print { display:none; }
      .template-wrap { border:none; padding:0; overflow:visible; }
      .template-wrap svg { max-width:none !important; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="no-print" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #e2e8f0;">
      <div style="font-size:13px;color:#334155;">
        <strong>Print Tip:</strong> Set printer scale to <strong>100% (Actual Size)</strong> and verify the blue calibration square measures ${unit === 'in' ? '1.000 in' : '25.0 mm'}.
      </div>
      <button onclick="window.print()" style="padding:8px 14px;background:#2563eb;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Print / Save 1:1 PDF</button>
    </div>
    <h1 style="margin:0;font-size:18px;">FormMet 1:1 Flat Material Template — ${titleLabel}</h1>
    <div style="margin-top:6px;font-family:monospace;font-size:12px;color:#334155;">
      Shear Blank: ${blankW.toFixed(2)} × ${blankH.toFixed(2)} ${unit} ·
      Plate T: ${input.thickness.toFixed(2)} ${unit} ·
      Net Arc: ${result.targetNeutralArcLength.toFixed(2)} ${unit} ·
      K-Factor: ${result.effectiveKFactor.toFixed(3)} ·
      Over-Roll Target ID: ${result.overRollTargetID.toFixed(2)} ${unit} ·
      Roll Force: ${result.requiredBendingForceKN.toFixed(1)} kN
    </div>
    ${coneBlock}
    <div class="template-wrap">
      ${inlineSvg}
    </div>
  </div>
</body>
</html>`;

  triggerDownload(
    `rolled-${input.profileType}-1to1-template.html`,
    html,
    'text/html;charset=utf-8'
  );
}

/**
 * Export Plate & Sheet Rolling Job Setup Sheet CSV.
 */
export function exportRollingCSV(
  input: PlateRollInput,
  result: PlateRollResult,
  unit: UnitSystem
) {
  const rows: string[] = [
    `FormMet Plate & Sheet Rolling Job Sheet (${unit})`,
    `Profile_Type,${input.profileType}`,
    `Diameter_Reference,${input.diameterRef.toUpperCase()}`,
    `Plate_Thickness_${unit},${input.thickness.toFixed(3)}`,
    `Tube_or_Cone_Length_${unit},${input.length.toFixed(2)}`,
    `Major_OD_${unit},${result.majorOD.toFixed(3)}`,
    `Major_ID_${unit},${result.majorID.toFixed(3)}`,
    `Major_Neutral_Dia_${unit},${result.majorNeutralD.toFixed(3)}`,
    ...(input.profileType === 'cone'
      ? [
          `Minor_OD_${unit},${result.minorOD.toFixed(3)}`,
          `Minor_ID_${unit},${result.minorID.toFixed(3)}`,
          `Cone_Slant_Height_${unit},${(result.coneLayout?.slantHeight ?? 0).toFixed(3)}`,
          `Cone_Inner_Radius_R1_${unit},${(result.coneLayout?.neutralR1 ?? 0).toFixed(3)}`,
          `Cone_Outer_Radius_R2_${unit},${(result.coneLayout?.neutralR2 ?? 0).toFixed(3)}`,
          `Cone_Flat_Sector_Angle_Deg,${(result.coneLayout?.sectorAngleDeg ?? 0).toFixed(2)}`,
        ]
      : []),
    `Sweep_Angle_Deg,${input.profileType === 'cylinder' ? 360 : input.sweepAngleDeg}`,
    `Weld_Root_Gap_${unit},${input.weldRootGap.toFixed(3)}`,
    `Effective_K_Factor,${result.effectiveKFactor.toFixed(3)}`,
    `Net_Neutral_Arc_Length_${unit},${result.targetNeutralArcLength.toFixed(3)}`,
    `Flat_Blank_Shear_Width_${unit},${result.blankWidth.toFixed(3)}`,
    `Flat_Blank_Shear_Height_${unit},${result.blankHeight.toFixed(3)}`,
    `Prebend_Flat_Per_Edge_${unit},${result.flatSpotPerEdge.toFixed(3)}`,
    `Prebend_Trim_Included,${input.includePrebendTrim ? 'YES' : 'NO'}`,
    `Over_Roll_Target_OD_${unit},${result.overRollTargetOD.toFixed(3)}`,
    `Over_Roll_Target_ID_${unit},${result.overRollTargetID.toFixed(3)}`,
    `Springback_Recovery_Deg,${result.springbackAngleDeg.toFixed(2)}`,
    `Required_Roll_Force_kN,${result.requiredBendingForceKN.toFixed(2)}`,
    `Required_Roll_Torque_Nm,${result.requiredTorqueNm.toFixed(1)}`,
    `Blank_Mass_${massUnitLabel(unit)},${convertMassFromKg(result.partMassKg, unit).toFixed(3)}`,
  ];

  triggerDownload(
    `plate-rolling-setup-${input.profileType}.csv`,
    rows.join('\n'),
    'text/csv;charset=utf-8'
  );
}

/**
 * Build physical-scale 1:1 Pre-Bend Flat Strip + Formed Curve Verification SVG markup for Jaw Shrinker/Stretcher.
 */
function buildShrinkStretchSvgMarkup(
  input: ShrinkStretchInput,
  result: ShrinkStretchResult,
  unit: UnitSystem
): { svg: string } {
  const margin = unit === 'in' ? 0.5 : 14;
  const calSize = unit === 'in' ? 1.0 : 25;
  const gapY = unit === 'in' ? 0.75 : 20;
  const stripW = result.flatStripCutLength;
  const stripH = result.flatStripWidth;
  const sweepW = result.formedBoundingWidth;
  const sweepH = result.formedBoundingHeight;
  const footerH = unit === 'in' ? 1.45 : 38;

  const contentW = Math.max(stripW, sweepW, calSize * 4);
  const svgW = contentW + margin * 2;
  const svgH = margin * 2 + stripH + gapY + sweepH + footerH;

  const unitAttr = unit === 'in' ? 'in' : 'mm';
  const strokeMain = unit === 'in' ? 0.02 : 0.45;
  const strokeDash = unit === 'in' ? 0.013 : 0.3;
  const strokeThin = unit === 'in' ? 0.01 : 0.22;
  const fontSize = unit === 'in' ? 0.14 : 3.6;
  const smallFont = unit === 'in' ? 0.11 : 2.8;

  const trim = input.trimAllowancePerEnd;
  const bendLines = result.bendLineOffsets
    .map((yOff) => {
      const y = margin + stripH - yOff;
      return `<line x1="${margin}" y1="${y.toFixed(3)}" x2="${(margin + stripW).toFixed(3)}" y2="${y.toFixed(3)}" stroke="#2563eb" stroke-width="${strokeDash}" stroke-dasharray="${unit === 'in' ? '0.12,0.06' : '3,2'}"/>`;
    })
    .join('\n');

  const trimLines =
    trim > 0
      ? `<line x1="${(margin + trim).toFixed(3)}" y1="${margin}" x2="${(margin + trim).toFixed(3)}" y2="${(margin + stripH).toFixed(3)}" stroke="#d97706" stroke-width="${strokeDash}" stroke-dasharray="${unit === 'in' ? '0.08,0.05' : '2,1.5'}"/>
         <line x1="${(margin + stripW - trim).toFixed(3)}" y1="${margin}" x2="${(margin + stripW - trim).toFixed(3)}" y2="${(margin + stripH).toFixed(3)}" stroke="#d97706" stroke-width="${strokeDash}" stroke-dasharray="${unit === 'in' ? '0.08,0.05' : '2,1.5'}"/>`
      : '';

  const tickH = Math.min(stripH * 0.35, input.jawBiteDepth);
  const hitTicks = result.hitMarkPositions
    .map((m) => {
      const x = margin + m.x;
      const yBot = margin + stripH;
      const color = m.action === 'shrink' ? '#dc2626' : '#059669';
      return `<line x1="${x.toFixed(3)}" y1="${(yBot - tickH).toFixed(3)}" x2="${x.toFixed(3)}" y2="${yBot.toFixed(3)}" stroke="${color}" stroke-width="${strokeThin}"/>`;
    })
    .join('\n');

  // 1:1 Formed Curve Verification Arch below strip
  const sweepTop = margin + stripH + gapY;
  const toSweepSvg = (p: { x: number; y: number }) =>
    `${(margin + p.x).toFixed(3)},${(sweepTop + sweepH - p.y).toFixed(3)}`;
  const sweepPoly = [...result.formedHeelPts, ...result.formedEdgePts.slice().reverse()]
    .map(toSweepSvg)
    .join(' ');
  const heelPath = result.formedHeelPts
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toSweepSvg(p)}`)
    .join(' ');

  const calY = sweepTop + sweepH + (unit === 'in' ? 0.3 : 8);

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${svgW.toFixed(3)}${unitAttr}" height="${svgH.toFixed(3)}${unitAttr}" viewBox="0 0 ${svgW.toFixed(3)} ${svgH.toFixed(3)}">
  <rect x="0" y="0" width="${svgW.toFixed(3)}" height="${svgH.toFixed(3)}" fill="#ffffff"/>
  <text x="${margin}" y="${(margin - smallFont * 0.6).toFixed(3)}" font-family="monospace" font-size="${smallFont}" fill="#0f172a">
    1. PRE-BEND FLAT STRIP (${stripW.toFixed(2)} x ${stripH.toFixed(2)} ${unit}) — Red=Shrink / Green=Stretch Bite Marks (${result.hitPitch.toFixed(1)}${unit} pitch)
  </text>
  <rect x="${margin}" y="${margin}" width="${stripW.toFixed(3)}" height="${stripH.toFixed(3)}" fill="#f8fafc" stroke="#0f172a" stroke-width="${strokeMain}"/>
  ${bendLines}
  ${trimLines}
  ${hitTicks}

  <text x="${margin}" y="${(sweepTop - smallFont * 0.6).toFixed(3)}" font-family="monospace" font-size="${smallFont}" fill="#0f172a">
    2. 1:1 FORMED SWEEP CHECK ARCH (Heel R=${result.primaryZone.heelRadius.toFixed(1)}${unit} | Sweep ${input.sweepAngleDeg}° | Chord ${result.formedChordLength.toFixed(1)}${unit})
  </text>
  <polygon points="${sweepPoly}" fill="#dbeafe" fill-opacity="0.45" stroke="#0f172a" stroke-width="${strokeMain}" stroke-linejoin="round"/>
  <path d="${heelPath}" fill="none" stroke="#2563eb" stroke-width="${strokeMain * 1.15}"/>

  <rect x="${margin}" y="${calY.toFixed(3)}" width="${calSize}" height="${calSize}" fill="none" stroke="#2563eb" stroke-width="${strokeThin}"/>
  <text x="${(margin + calSize * 1.25).toFixed(3)}" y="${(calY + calSize * 0.42).toFixed(3)}" font-family="monospace" font-size="${fontSize}" font-weight="bold" fill="#0f172a">
    1:1 CHECK ${calSize}${unit} × ${calSize}${unit} | Mode: ${input.mode.toUpperCase()} (${input.sectionType.toUpperCase()})
  </text>
  <text x="${(margin + calSize * 1.25).toFixed(3)}" y="${(calY + calSize * 0.85).toFixed(3)}" font-family="monospace" font-size="${smallFont}" fill="#334155">
    T=${input.thickness}${unit} | Flange=${input.flangeWidth}${unit} | Web=${input.webHeight}${unit} | Edge ΔL=${result.totalEdgeDeltaLength.toFixed(2)}${unit} (${result.maxAbsEdgeStrainPct.toFixed(1)}%) | ${result.recommendedPasses} Passes (~${result.totalEstimatedHits} Jaw Hits)
  </text>
</svg>`;

  return { svg };
}

export function exportShrinkStretchFlatSVG(
  input: ShrinkStretchInput,
  result: ShrinkStretchResult,
  unit: UnitSystem
) {
  const { svg } = buildShrinkStretchSvgMarkup(input, result, unit);
  triggerDownload(
    `shrink-stretch-${input.mode}-1to1-template.svg`,
    svg,
    'image/svg+xml;charset=utf-8'
  );
}

export function exportShrinkStretchTemplateHTML(
  input: ShrinkStretchInput,
  result: ShrinkStretchResult,
  unit: UnitSystem
) {
  const { svg } = buildShrinkStretchSvgMarkup(input, result, unit);
  const inlineSvg = svg.replace(/^<\?xml[^>]*>\s*/i, '');
  const modeTitle =
    input.mode === 's-curve'
      ? `S-Curve Reverse (${result.primaryZone.heelRadius.toFixed(0)}/${result.secondaryZone?.heelRadius.toFixed(0) ?? ''} ${unit})`
      : `${input.mode === 'shrink' ? 'Shrink' : 'Stretch'} Flange (R${result.primaryZone.heelRadius.toFixed(0)} ${unit} × ${input.sweepAngleDeg}°)`;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>FormMet 1:1 Shrinker/Stretcher Template — ${modeTitle}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color:#0f172a; margin:0; padding:20px; background:#f8fafc; }
    .sheet { max-width: 1120px; margin: 0 auto; background:#fff; padding:20px; border:1px solid #cbd5e1; border-radius:8px; }
    .template-wrap { margin-top:14px; overflow:auto; border:1px solid #e2e8f0; padding:8px; background:#fff; }
    .template-wrap svg { display:block; max-width:100%; height:auto; }
    @media print {
      body { background:#fff; padding:0; }
      .sheet { border:none; padding:0; max-width:none; }
      .no-print { display:none; }
      .template-wrap { border:none; padding:0; overflow:visible; }
      .template-wrap svg { max-width:none !important; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="no-print" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #e2e8f0;">
      <div style="font-size:13px;color:#334155;">
        <strong>Print Tip:</strong> Set printer scale to <strong>100% (Actual Size)</strong> and verify the blue calibration square measures ${unit === 'in' ? '1.000 in' : '25.0 mm'}.
      </div>
      <button onclick="window.print()" style="padding:8px 14px;background:#2563eb;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Print / Save 1:1 PDF</button>
    </div>
    <h1 style="margin:0;font-size:18px;">FormMet 1:1 Shrinker / Stretcher Template — ${modeTitle}</h1>
    <div style="margin-top:6px;font-family:monospace;font-size:12px;color:#334155;">
      Pre-Bend Flat Strip: ${result.flatStripCutLength.toFixed(2)} × ${result.flatStripWidth.toFixed(2)} ${unit} ·
      T: ${input.thickness.toFixed(2)} ${unit} ·
      Edge ΔL: ${result.totalEdgeDeltaLength.toFixed(2)} ${unit} (${result.maxAbsEdgeStrainPct.toFixed(1)}%) ·
      Over-Curve Target R: ${result.primaryZone.overCurveHeelRadius.toFixed(1)} ${unit} ·
      Passes: ${result.recommendedPasses} (~${result.totalEstimatedHits} jaw bites @ ${result.hitPitch.toFixed(1)} ${unit})
    </div>
    <div class="template-wrap">
      ${inlineSvg}
    </div>
  </div>
</body>
</html>`;

  triggerDownload(
    `shrink-stretch-${input.mode}-1to1-template.html`,
    html,
    'text/html;charset=utf-8'
  );
}

export function exportShrinkStretchCSV(
  input: ShrinkStretchInput,
  result: ShrinkStretchResult,
  unit: UnitSystem
) {
  const rows: string[] = [
    `FormMet Jaw Shrinker & Stretcher Setup Sheet (${unit})`,
    `Forming_Mode,${input.mode}`,
    `Section_Profile,${input.sectionType}`,
    `Sheet_Thickness_${unit},${input.thickness.toFixed(3)}`,
    `Horizontal_Flange_Width_${unit},${input.flangeWidth.toFixed(2)}`,
    `Standing_Web_Height_${unit},${input.webHeight.toFixed(2)}`,
    `Brake_Inside_Radius_${unit},${input.insideRadius.toFixed(3)}`,
    `K_Factor,${result.effectiveKFactor.toFixed(3)}`,
    `PreBend_Flat_Strip_Width_${unit},${result.flatStripWidth.toFixed(3)}`,
    `PreBend_Flat_Strip_Cut_Length_${unit},${result.flatStripCutLength.toFixed(3)}`,
    `Trim_Allowance_Per_End_${unit},${input.trimAllowancePerEnd.toFixed(2)}`,
    `Primary_Heel_Radius_${unit},${result.primaryZone.heelRadius.toFixed(2)}`,
    `Primary_Edge_Radius_${unit},${result.primaryZone.edgeRadius.toFixed(2)}`,
    `Primary_Sweep_Deg,${result.primaryZone.sweepAngleDeg.toFixed(1)}`,
    `Primary_Edge_Delta_${unit},${result.primaryZone.edgeDeltaLength.toFixed(3)}`,
    `Primary_Edge_Strain_Pct,${result.primaryZone.edgeStrainPct.toFixed(2)}`,
    `Over_Curve_Target_Radius_${unit},${result.primaryZone.overCurveHeelRadius.toFixed(2)}`,
    ...(result.secondaryZone
      ? [
          `Secondary_Heel_Radius_${unit},${result.secondaryZone.heelRadius.toFixed(2)}`,
          `Secondary_Sweep_Deg,${result.secondaryZone.sweepAngleDeg.toFixed(1)}`,
          `Secondary_Edge_Delta_${unit},${result.secondaryZone.edgeDeltaLength.toFixed(3)}`,
          `Secondary_Edge_Strain_Pct,${result.secondaryZone.edgeStrainPct.toFixed(2)}`,
        ]
      : []),
    `Formed_Chord_${unit},${result.formedChordLength.toFixed(2)}`,
    `Formed_Sagitta_${unit},${result.formedSagitta.toFixed(2)}`,
    `Recommended_Passes,${result.recommendedPasses}`,
    `Estimated_Jaw_Hits,${result.totalEstimatedHits}`,
    `Jaw_Step_Pitch_${unit},${result.hitPitch.toFixed(2)}`,
    `Estimated_Jaw_Force_kN,${result.estimatedJawForceKN.toFixed(2)}`,
    `Blank_Mass_${massUnitLabel(unit)},${convertMassFromKg(result.partMassKg, unit).toFixed(3)}`,
  ];

  triggerDownload(
    `shrink-stretch-setup-${input.mode}.csv`,
    rows.join('\n'),
    'text/csv;charset=utf-8'
  );
}

// ============================================================================
// PANEL FORMING (BEAD ROLL / DIMPLE DIE / JOGGLE) EXPORTERS
// ============================================================================

function buildPanelFormingSvgMarkup(
  input: PanelFormingInput,
  result: PanelFormingResult,
  unit: UnitSystem
): { svg: string } {
  const w = Math.max(10, result.cutWidth);
  const l = Math.max(10, result.cutLength);
  const margin = unit === 'in' ? 0.5 : 14;
  const calSize = unit === 'in' ? 1.0 : 25.0;
  const headerH = unit === 'in' ? 0.45 : 12;
  const calGap = unit === 'in' ? 0.45 : 12;
  const svgW = Math.max(w, unit === 'in' ? 6.5 : 180) + margin * 2;
  const svgH = margin * 2 + headerH + l + calGap + calSize + (unit === 'in' ? 0.4 : 10);
  const unitAttr = unit === 'in' ? 'in' : 'mm';
  const strokeMain = unit === 'in' ? 0.025 : 0.65;
  const strokeThin = unit === 'in' ? 0.015 : 0.4;
  const fontSize = unit === 'in' ? 0.16 : 4.2;
  const smallFont = unit === 'in' ? 0.12 : 3.2;

  const topY = margin + headerH;
  let innerFeatures = '';

  if (input.mode === 'bead-roll') {
    const scaleX = w / Math.max(1e-6, result.finishedWidth);
    innerFeatures = result.beads
      .map((b) => {
        const cx = margin + b.centerX * scaleX;
        const hw = input.beadWidth * 0.5;
        const y1 = topY + b.startY;
        const y2 = topY + b.endY;
        return `<rect x="${(cx - hw).toFixed(3)}" y="${y1.toFixed(3)}" width="${(hw * 2).toFixed(3)}" height="${(y2 - y1).toFixed(3)}" fill="#bae6fd" fill-opacity="0.45" stroke="#0284c7" stroke-width="${strokeThin}"/>
                <line x1="${cx.toFixed(3)}" y1="${y1.toFixed(3)}" x2="${cx.toFixed(3)}" y2="${y2.toFixed(3)}" stroke="#1d4ed8" stroke-width="${strokeMain}" stroke-dasharray="${unit === 'in' ? '0.16,0.08' : '4,2'}"/>`;
      })
      .join('\n');
  } else if (input.mode === 'dimple-die') {
    innerFeatures = result.dimples
      .map((d) => {
        const cx = margin + d.x;
        const cy = topY + d.y;
        const cr = d.pilotDia * 0.25;
        return `<circle cx="${cx.toFixed(3)}" cy="${cy.toFixed(3)}" r="${(d.bellDia * 0.5).toFixed(3)}" fill="#dbeafe" fill-opacity="0.35" stroke="#2563eb" stroke-width="${strokeThin}" stroke-dasharray="${unit === 'in' ? '0.12,0.06' : '3,1.5'}"/>
                <circle cx="${cx.toFixed(3)}" cy="${cy.toFixed(3)}" r="${(d.pilotDia * 0.5).toFixed(3)}" fill="#ffffff" stroke="#0f172a" stroke-width="${strokeMain}"/>
                <line x1="${(cx - cr).toFixed(3)}" y1="${cy.toFixed(3)}" x2="${(cx + cr).toFixed(3)}" y2="${cy.toFixed(3)}" stroke="#dc2626" stroke-width="${strokeThin}"/>
                <line x1="${cx.toFixed(3)}" y1="${(cy - cr).toFixed(3)}" x2="${cx.toFixed(3)}" y2="${(cy + cr).toFixed(3)}" stroke="#dc2626" stroke-width="${strokeThin}"/>`;
      })
      .join('\n');
  } else {
    const x1 = margin + input.joggleLapWidth;
    const x2 = x1 + input.joggleRampLength + result.joggleExtraStrip;
    const stepLines = `<line x1="${x1.toFixed(3)}" y1="${topY}" x2="${x1.toFixed(3)}" y2="${(topY + l).toFixed(3)}" stroke="#2563eb" stroke-width="${strokeMain}" stroke-dasharray="${unit === 'in' ? '0.16,0.08' : '4,2'}"/>
      <line x1="${x2.toFixed(3)}" y1="${topY}" x2="${x2.toFixed(3)}" y2="${(topY + l).toFixed(3)}" stroke="#2563eb" stroke-width="${strokeMain}" stroke-dasharray="${unit === 'in' ? '0.16,0.08' : '4,2'}"/>`;
    const plugs = result.plugHoles
      .map(
        (p) =>
          `<circle cx="${(margin + p.x).toFixed(3)}" cy="${(topY + p.y).toFixed(3)}" r="${(p.dia * 0.5).toFixed(3)}" fill="#ffffff" stroke="#dc2626" stroke-width="${strokeMain}"/>`
      )
      .join('\n');
    innerFeatures = stepLines + '\n' + plugs;
  }

  const calY = topY + l + calGap;
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${svgW.toFixed(3)}${unitAttr}" height="${svgH.toFixed(3)}${unitAttr}" viewBox="0 0 ${svgW.toFixed(3)} ${svgH.toFixed(3)}">
  <rect x="0" y="0" width="${svgW.toFixed(3)}" height="${svgH.toFixed(3)}" fill="#ffffff"/>
  <text x="${margin}" y="${(margin + fontSize).toFixed(3)}" font-family="monospace" font-size="${fontSize}" font-weight="bold" fill="#0f172a">
    PANEL BLANK (${input.mode.toUpperCase()}): ${w.toFixed(2)} x ${l.toFixed(2)} ${unit} | T=${input.thickness.toFixed(2)}${unit}
  </text>
  <rect x="${margin}" y="${topY.toFixed(3)}" width="${w.toFixed(3)}" height="${l.toFixed(3)}" fill="#f8fafc" stroke="#0f172a" stroke-width="${strokeMain}"/>
  ${innerFeatures}
  <rect x="${margin}" y="${calY.toFixed(3)}" width="${calSize}" height="${calSize}" fill="none" stroke="#2563eb" stroke-width="${strokeThin}"/>
  <text x="${(margin + calSize * 1.25).toFixed(3)}" y="${(calY + calSize * 0.48).toFixed(3)}" font-family="monospace" font-size="${smallFont}" font-weight="bold" fill="#0f172a">
    1:1 SCALE CHECK (${calSize}${unit} x ${calSize}${unit}) | Finished: ${result.finishedWidth.toFixed(1)} x ${result.finishedLength.toFixed(1)} ${unit}
  </text>
</svg>`;
  return { svg };
}

export function exportPanelFormingFlatSVG(
  input: PanelFormingInput,
  result: PanelFormingResult,
  unit: UnitSystem
) {
  const { svg } = buildPanelFormingSvgMarkup(input, result, unit);
  triggerDownload(
    `panel-${input.mode}-1to1-template.svg`,
    svg,
    'image/svg+xml;charset=utf-8'
  );
}

export function exportPanelFormingTemplateHTML(
  input: PanelFormingInput,
  result: PanelFormingResult,
  unit: UnitSystem
) {
  const { svg } = buildPanelFormingSvgMarkup(input, result, unit);
  const inlineSvg = svg.replace(/^<\?xml[^>]*>\s*/i, '');
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>FormMet 1:1 Panel Forming Template — ${input.mode}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color:#0f172a; margin:0; padding:20px; background:#f8fafc; }
    .sheet { max-width: 1120px; margin: 0 auto; background:#fff; padding:20px; border:1px solid #cbd5e1; border-radius:8px; }
    .template-wrap { margin-top:14px; overflow:auto; border:1px solid #e2e8f0; padding:8px; background:#fff; }
    .template-wrap svg { display:block; max-width:100%; height:auto; }
    @media print {
      body { background:#fff; padding:0; }
      .sheet { border:none; padding:0; max-width:none; }
      .no-print { display:none; }
      .template-wrap { border:none; padding:0; overflow:visible; }
      .template-wrap svg { max-width:none !important; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="no-print" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #e2e8f0;">
      <div style="font-size:13px;color:#334155;">
        <strong>Print Tip:</strong> Set printer scale to <strong>100% (Actual Size)</strong> and verify the blue calibration square measures ${unit === 'in' ? '1.000 in' : '25.0 mm'}.
      </div>
      <button onclick="window.print()" style="padding:8px 14px;background:#2563eb;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Print / Save 1:1 PDF</button>
    </div>
    <h1 style="margin:0;font-size:18px;">FormMet 1:1 Panel Forming Template (${input.mode.toUpperCase()})</h1>
    <div style="margin-top:6px;font-family:monospace;font-size:12px;color:#334155;">
      Pre-Form Shear Blank: ${result.cutWidth.toFixed(2)} × ${result.cutLength.toFixed(2)} ${unit} ·
      Finished Target: ${result.finishedWidth.toFixed(2)} × ${result.finishedLength.toFixed(2)} ${unit} ·
      Thickness: ${input.thickness.toFixed(2)} ${unit} ·
      Mass: ${formatMass(result.partMassKg, unit, 2)}
    </div>
    <div class="template-wrap">${inlineSvg}</div>
  </div>
</body>
</html>`;
  triggerDownload(
    `panel-${input.mode}-1to1-template.html`,
    html,
    'text/html;charset=utf-8'
  );
}

export function exportPanelFormingCSV(
  input: PanelFormingInput,
  result: PanelFormingResult,
  unit: UnitSystem
) {
  const rows = [
    `FormMet Panel Forming Setup Sheet (${unit})`,
    `Mode,${input.mode}`,
    `Thickness_${unit},${input.thickness.toFixed(3)}`,
    `PreForm_Shear_Width_${unit},${result.cutWidth.toFixed(3)}`,
    `PreForm_Shear_Length_${unit},${result.cutLength.toFixed(3)}`,
    `Finished_Width_${unit},${result.finishedWidth.toFixed(3)}`,
    `Finished_Length_${unit},${result.finishedLength.toFixed(3)}`,
    `Width_Allowance_${unit},${result.widthAllowance.toFixed(3)}`,
    `Bead_Stiffness_Gain_x,${result.stiffnessMultiplier.toFixed(2)}`,
    `Equivalent_Flat_Thickness_${unit},${result.equivalentFlatThickness.toFixed(3)}`,
    `Dimple_Bell_OD_${unit},${result.dimpleBellDia.toFixed(3)}`,
    `Dimple_Hoop_Strain_Pct,${result.dimpleHoopStrainPct.toFixed(1)}`,
    `Dimple_Press_Tons_US,${result.dimplePressTons.toFixed(2)}`,
    `Joggle_Step_Angle_Deg,${result.joggleStepAngleDeg.toFixed(1)}`,
    `Plug_Weld_Hole_Dia_${unit},${result.plugHoleDia.toFixed(2)}`,
    `Part_Mass_${massUnitLabel(unit)},${convertMassFromKg(result.partMassKg, unit).toFixed(3)}`,
  ];
  triggerDownload(
    `panel-forming-${input.mode}.csv`,
    rows.join('\n'),
    'text/csv;charset=utf-8'
  );
}

// ============================================================================
// BRACKET & GUSSET DESIGNER EXPORTERS
// ============================================================================

function buildBracketSvgMarkup(
  input: BracketDesignInput,
  result: BracketDesignResult,
  unit: UnitSystem
): { svg: string } {
  const w = Math.max(8, result.flatBlankWidth);
  const h = Math.max(8, result.flatBlankHeight);
  const margin = unit === 'in' ? 0.45 : 12;
  const calSize = unit === 'in' ? 1.0 : 25.0;
  const headerH = unit === 'in' ? 0.4 : 11;
  const calGap = unit === 'in' ? 0.35 : 10;
  const svgW = Math.max(w, unit === 'in' ? 4.5 : 120) + margin * 2;
  const svgH = margin * 2 + headerH + h + calGap + calSize + (unit === 'in' ? 0.35 : 9);
  const unitAttr = unit === 'in' ? 'in' : 'mm';
  const strokeMain = unit === 'in' ? 0.022 : 0.55;
  const strokeThin = unit === 'in' ? 0.014 : 0.35;
  const fontSize = unit === 'in' ? 0.14 : 3.6;
  const smallFont = unit === 'in' ? 0.11 : 2.8;

  const topY = margin + headerH;
  const toSvg = (p: { x: number; y: number }) =>
    `${(margin + p.x).toFixed(3)},${(topY + (h - p.y)).toFixed(3)}`;

  const polyPts = result.flatOutlinePts.map(toSvg).join(' ');
  const holesMarkup = result.flatHoles
    .map((hole) => {
      const cx = margin + hole.x;
      const cy = topY + (h - hole.y);
      const r = hole.dia * 0.5;
      const cr = Math.min(r * 0.7, unit === 'in' ? 0.12 : 3);
      return `<circle cx="${cx.toFixed(3)}" cy="${cy.toFixed(3)}" r="${r.toFixed(3)}" fill="#ffffff" stroke="${hole.kind === 'lightening' ? '#2563eb' : '#0f172a'}" stroke-width="${strokeMain}"/>
              <line x1="${(cx - cr).toFixed(3)}" y1="${cy.toFixed(3)}" x2="${(cx + cr).toFixed(3)}" y2="${cy.toFixed(3)}" stroke="#dc2626" stroke-width="${strokeThin}"/>
              <line x1="${cx.toFixed(3)}" y1="${(cy - cr).toFixed(3)}" x2="${cx.toFixed(3)}" y2="${(cy + cr).toFixed(3)}" stroke="#dc2626" stroke-width="${strokeThin}"/>`;
    })
    .join('\n');

  const bendMarkup = result.bendLines
    .map(
      (b) =>
        `<line x1="${(margin + b.x1).toFixed(3)}" y1="${(topY + (h - b.y1)).toFixed(3)}" x2="${(margin + b.x2).toFixed(3)}" y2="${(topY + (h - b.y2)).toFixed(3)}" stroke="#2563eb" stroke-width="${strokeMain}" stroke-dasharray="${unit === 'in' ? '0.14,0.07' : '3.5,1.8'}"/>`
    )
    .join('\n');

  const calY = topY + h + calGap;
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${svgW.toFixed(3)}${unitAttr}" height="${svgH.toFixed(3)}${unitAttr}" viewBox="0 0 ${svgW.toFixed(3)} ${svgH.toFixed(3)}">
  <rect x="0" y="0" width="${svgW.toFixed(3)}" height="${svgH.toFixed(3)}" fill="#ffffff"/>
  <text x="${margin}" y="${(margin + fontSize).toFixed(3)}" font-family="monospace" font-size="${fontSize}" font-weight="bold" fill="#0f172a">
    BRACKET (${input.bracketType.toUpperCase()}): ${w.toFixed(2)} x ${h.toFixed(2)} ${unit} | T=${input.thickness.toFixed(2)}${unit} | QTY=${input.quantity}
  </text>
  <polygon points="${polyPts}" fill="#f1f5f9" stroke="#0f172a" stroke-width="${strokeMain}" stroke-linejoin="round"/>
  ${bendMarkup}
  ${holesMarkup}
  <rect x="${margin}" y="${calY.toFixed(3)}" width="${calSize}" height="${calSize}" fill="none" stroke="#2563eb" stroke-width="${strokeThin}"/>
  <text x="${(margin + calSize * 1.25).toFixed(3)}" y="${(calY + calSize * 0.48).toFixed(3)}" font-family="monospace" font-size="${smallFont}" font-weight="bold" fill="#0f172a">
    1:1 CHECK (${calSize}${unit}) | K=${result.effectiveKFactor.toFixed(3)} | BA=${result.bendAllowance.toFixed(2)}${unit}
  </text>
</svg>`;
  return { svg };
}

export function exportBracketFlatSVG(
  input: BracketDesignInput,
  result: BracketDesignResult,
  unit: UnitSystem
) {
  const { svg } = buildBracketSvgMarkup(input, result, unit);
  triggerDownload(
    `bracket-${input.bracketType}-1to1-template.svg`,
    svg,
    'image/svg+xml;charset=utf-8'
  );
}

export function exportBracketTemplateHTML(
  input: BracketDesignInput,
  result: BracketDesignResult,
  unit: UnitSystem
) {
  const { svg } = buildBracketSvgMarkup(input, result, unit);
  const inlineSvg = svg.replace(/^<\?xml[^>]*>\s*/i, '');
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>FormMet 1:1 Bracket Template — ${input.bracketType}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color:#0f172a; margin:0; padding:20px; background:#f8fafc; }
    .sheet { max-width: 1120px; margin: 0 auto; background:#fff; padding:20px; border:1px solid #cbd5e1; border-radius:8px; }
    .template-wrap { margin-top:14px; overflow:auto; border:1px solid #e2e8f0; padding:8px; background:#fff; }
    .template-wrap svg { display:block; max-width:100%; height:auto; }
    @media print {
      body { background:#fff; padding:0; }
      .sheet { border:none; padding:0; max-width:none; }
      .no-print { display:none; }
      .template-wrap { border:none; padding:0; overflow:visible; }
      .template-wrap svg { max-width:none !important; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="no-print" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #e2e8f0;">
      <div style="font-size:13px;color:#334155;">
        <strong>Print Tip:</strong> Set printer scale to <strong>100% (Actual Size)</strong> and verify the blue calibration square measures ${unit === 'in' ? '1.000 in' : '25.0 mm'}.
      </div>
      <button onclick="window.print()" style="padding:8px 14px;background:#2563eb;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Print / Save 1:1 PDF</button>
    </div>
    <h1 style="margin:0;font-size:18px;">FormMet 1:1 Bracket &amp; Gusset Template (${input.bracketType.toUpperCase()})</h1>
    <div style="margin-top:6px;font-family:monospace;font-size:12px;color:#334155;">
      Flat Blank: ${result.flatBlankWidth.toFixed(2)} × ${result.flatBlankHeight.toFixed(2)} ${unit} ·
      Plate T: ${input.thickness.toFixed(2)} ${unit} ·
      Qty: ${input.quantity} ·
      Single-Bolt Tear-Out: ${result.singleBoltTearoutKN.toFixed(1)} kN ·
      Unit Mass: ${formatMass(result.partMassKg, unit, 3)}
    </div>
    <div class="template-wrap">${inlineSvg}</div>
  </div>
</body>
</html>`;
  triggerDownload(
    `bracket-${input.bracketType}-1to1-template.html`,
    html,
    'text/html;charset=utf-8'
  );
}

export function exportBracketCSV(
  input: BracketDesignInput,
  result: BracketDesignResult,
  unit: UnitSystem
) {
  const rows = [
    `FormMet Bracket & Gusset Cut Sheet (${unit})`,
    `Bracket_Type,${input.bracketType}`,
    `Plate_Thickness_${unit},${input.thickness.toFixed(3)}`,
    `Quantity,${input.quantity}`,
    `Flat_Blank_Width_${unit},${result.flatBlankWidth.toFixed(3)}`,
    `Flat_Blank_Height_${unit},${result.flatBlankHeight.toFixed(3)}`,
    `K_Factor,${result.effectiveKFactor.toFixed(3)}`,
    `Bend_Allowance_90deg_${unit},${result.bendAllowance.toFixed(3)}`,
    `Bend_Deduction_90deg_${unit},${result.bendDeduction.toFixed(3)}`,
    `Bolt_Hole_Dia_${unit},${input.boltHoleDia.toFixed(3)}`,
    `Min_Bolt_Edge_Margin_${unit},${result.minBoltEdgeMargin.toFixed(3)}`,
    `Edge_Margin_Ratio_D,${result.edgeMarginRatio.toFixed(2)}`,
    `Single_Bolt_Tearout_kN,${result.singleBoltTearoutKN.toFixed(1)}`,
    `Ear_Yield_Capacity_kN,${result.earBendingCapacityKN.toFixed(1)}`,
    `Press_Brake_Force_kN,${result.pressBrakeForceKN.toFixed(1)}`,
    `Unit_Mass_${massUnitLabel(unit)},${convertMassFromKg(result.partMassKg, unit).toFixed(3)}`,
    `Batch_Mass_${massUnitLabel(unit)},${convertMassFromKg(result.totalBatchMassKg, unit).toFixed(3)}`,
  ];
  triggerDownload(
    `bracket-${input.bracketType}-cut-sheet.csv`,
    rows.join('\n'),
    'text/csv;charset=utf-8'
  );
}

export function exportTorqueMatrixCSV(
  input: FastenerTorqueInput,
  matrix: FastenerMatrixRow[],
  lubeLabel: string
) {
  const gradeHeaders =
    matrix[0]?.cells.map((c) => `${c.gradeLabel}_Nm,${c.gradeLabel}_lbft,${c.gradeLabel}_Clamp_kN,${c.gradeLabel}_Snug_Nm,${c.gradeLabel}_Angle_deg`) ?? [];
  const header = [
    'Size',
    'Pitch_mm',
    'Hex_AF',
    'Allen_Socket',
    'Tap_Drill',
    ...gradeHeaders,
  ].join(',');

  const lines = matrix.map((row) => {
    const cellCols = row.cells.flatMap((c) => [
      c.torqueNm.toString(),
      c.torqueLbFt.toString(),
      c.clampLoadKN.toString(),
      c.snugNm.toString(),
      `${c.angleDeg}`,
    ]);
    return [
      `"${row.size.designation}"`,
      row.size.pitchMm.toFixed(2),
      `"${row.size.hexAcrossFlatsLabel}"`,
      `"${row.size.allenSocketLabel}"`,
      `"${row.size.tapDrillLabel}"`,
      ...cellCols,
    ].join(',');
  });

  const rows = [
    `FormMet Fastener Torque & Angle Reference (${input.standard.toUpperCase()} ${input.coarseness.toUpperCase()})`,
    `Lubrication,"${lubeLabel}"`,
    `Assumed_Grip_Length_mm,${input.gripLengthMm.toFixed(1)}`,
    header,
    ...lines,
  ];
  triggerDownload(
    `torque-spec-${input.standard}-${input.coarseness}-${input.lube}.csv`,
    rows.join('\n'),
    'text/csv;charset=utf-8'
  );
}

export function exportTorqueShopCardHTML(
  input: FastenerTorqueInput,
  result: FastenerTorqueResult,
  matrix: FastenerMatrixRow[]
) {
  const gradeCols = matrix[0]?.cells ?? [];
  const stageRows = result.stages
    .map(
      (s) => `
      <tr>
        <td style="font-weight:600;">${s.title}</td>
        <td style="font-family:monospace;font-weight:700;color:#1d4ed8;">${
          s.actionType === 'torque'
            ? `${s.torqueNm} N·m (${s.torqueLbFt} lb-ft)`
            : s.actionType === 'angle'
              ? `+${s.angleDeg}° (${s.hexFlats} hex flats)`
              : 'Witness Mark Check'
        }</td>
        <td>${s.instruction}</td>
      </tr>`
    )
    .join('');

  const matrixRows = matrix
    .map(
      (row) => `
      <tr>
        <td style="font-weight:600;white-space:nowrap;">${row.size.designation}</td>
        <td style="font-family:monospace;">${row.size.hexAcrossFlatsLabel}</td>
        <td style="font-family:monospace;">${row.size.tapDrillLabel}</td>
        ${row.cells
          .map(
            (c) =>
              `<td style="font-family:monospace;text-align:right;"><strong>${c.torqueNm}</strong> N·m<br/><span style="color:#64748b;font-size:10px;">${c.torqueLbFt} lb-ft · +${c.angleDeg}°</span></td>`
          )
          .join('')}
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>FormMet Fastener Torque &amp; Angle Card — ${result.size.designation}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color:#0f172a; margin:0; padding:24px; background:#f8fafc; }
    .sheet { max-width: 1050px; margin:0 auto; background:#fff; padding:22px; border:1px solid #cbd5e1; border-radius:8px; }
    table { width:100%; border-collapse:collapse; font-size:12px; margin-top:10px; }
    th, td { border:1px solid #cbd5e1; padding:6px 8px; text-align:left; vertical-align:top; }
    th { background:#f1f5f9; font-weight:600; }
    @media print {
      body { background:#fff; padding:0; }
      .sheet { border:none; padding:0; max-width:none; }
      .no-print { display:none; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="no-print" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #e2e8f0;">
      <div style="font-size:13px;color:#334155;">Workshop Torque &amp; Angle Reference Card</div>
      <button onclick="window.print()" style="padding:8px 14px;background:#2563eb;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Print / Save PDF</button>
    </div>
    <h1 style="margin:0;font-size:18px;">FormMet Fastener Torque &amp; Angle Sheet — ${result.size.designation} (${result.grade.shortLabel})</h1>
    <p style="margin:4px 0 12px;font-size:12px;color:#475569;">
      Condition: <strong>${result.lubeLabel}</strong> (&mu; = ${result.muThread.toFixed(3)}) ·
      Final Torque: <strong>${result.finalTorqueNm} N·m / ${result.finalTorqueLbFt} lb-ft</strong> ·
      Clamp Load: <strong>${result.clampLoadKN} kN (${result.clampLoadLbf.toLocaleString()} lbf)</strong> ·
      Angle Turn from ${result.snugTorqueNm} N·m Snug: <strong>+${result.turnAngleDeg}° (${result.hexFlatsEquiv} hex flats)</strong>
    </p>
    <h2 style="font-size:14px;margin:14px 0 6px;">Tightening Sequence (${input.method === 'torque-angle' ? 'Torque + Angle' : 'Multi-Stage Torque'})</h2>
    <table>
      <thead><tr><th>Stage</th><th>Target Spec</th><th>Workshop Procedure</th></tr></thead>
      <tbody>${stageRows}</tbody>
    </table>
    <h2 style="font-size:14px;margin:18px 0 6px;">Quick Reference Matrix — ${input.standard.toUpperCase()} ${input.coarseness.toUpperCase()} (${result.lubeLabel})</h2>
    <table>
      <thead>
        <tr>
          <th>Thread Size</th>
          <th>Hex Wrench</th>
          <th>Tap Drill</th>
          ${gradeCols.map((g) => `<th style="text-align:right;">${g.gradeLabel}</th>`).join('')}
        </tr>
      </thead>
      <tbody>${matrixRows}</tbody>
    </table>
  </div>
</body>
</html>`;
  triggerDownload(
    `torque-card-${result.size.id}-${result.grade.id}.html`,
    html,
    'text/html;charset=utf-8'
  );
}

export function exportWeldingTableCSV(
  input: WeldingInput,
  result: WeldingResult,
  rows: WeldReferenceRow[]
) {
  const processLabel = input.process.toUpperCase();
  const header = [
    'Gauge',
    'Thickness_mm',
    'Thickness_in',
    'Typical_Application',
    'Filler_Dia_mm',
    'Filler_Dia_in',
    ...(input.process === 'tig' ? ['Tungsten_mm', 'Tungsten_in'] : []),
    'Amps_Min',
    'Amps_Max',
    ...(input.process === 'mig'
      ? ['Volts_Min', 'Volts_Max', 'WFS_m_per_min', 'WFS_IPM']
      : ['Mode_Polarity']),
    'Shielding_Gas',
    'Flow_L_per_min',
    'Flow_CFH',
    'Pre_Flow_sec',
    'Post_Flow_sec',
  ].join(',');

  const lines = rows.map((r) =>
    [
      `"${r.gaugeLabel}"`,
      r.thicknessMm.toFixed(1),
      `"${r.thicknessInLabel}"`,
      `"${r.typicalApp}"`,
      r.fillerMm.toFixed(1),
      `"${r.fillerInLabel}"`,
      ...(input.process === 'tig' ? [r.tungstenMm.toFixed(1), `"${r.tungstenInLabel}"`] : []),
      r.ampsMin,
      r.ampsMax,
      ...(input.process === 'mig'
        ? [
            r.migVoltsMin.toFixed(1),
            r.migVoltsMax.toFixed(1),
            `"${r.wireFeedMpmMin.toFixed(1)}-${r.wireFeedMpmMax.toFixed(1)}"`,
            `"${r.wireFeedIpmMin}-${r.wireFeedIpmMax}"`,
          ]
        : [`"${r.transferOrPolarity}"`]),
      `"${r.gasMix}"`,
      r.gasFlowLpm.toFixed(1),
      r.gasFlowCfh,
      r.preFlowSec.toFixed(1),
      r.postFlowSec.toFixed(1),
    ].join(',')
  );

  const csv = [
    `FormMet ${processLabel} Welding Settings Reference (${result.materialSpec.label})`,
    `Active_Filler,"${result.fillerSpec.label}"`,
    `Active_Thickness_mm,${input.thicknessMm.toFixed(1)}`,
    header,
    ...lines,
  ].join('\n');

  triggerDownload(
    `welding-${input.process}-${input.baseMaterial}-${input.fillerAlloy}.csv`,
    csv,
    'text/csv;charset=utf-8'
  );
}

export function exportWeldingShopCardHTML(
  input: WeldingInput,
  result: WeldingResult,
  rows: WeldReferenceRow[]
) {
  const processLabel = input.process === 'mig' ? 'MIG (GMAW)' : 'TIG (GTAW)';
  const tableRows = rows
    .map(
      (r) => `
      <tr>
        <td style="font-weight:600;white-space:nowrap;">${r.gaugeLabel} (${r.thicknessMm.toFixed(1)} mm / ${r.thicknessInLabel})</td>
        <td>${r.typicalApp}</td>
        <td style="font-family:monospace;white-space:nowrap;">${r.fillerMm.toFixed(1)} mm (${r.fillerInLabel})</td>
        ${
          input.process === 'tig'
            ? `<td style="font-family:monospace;white-space:nowrap;">${r.tungstenMm.toFixed(1)} mm (${r.tungstenInLabel})</td>`
            : ''
        }
        <td style="font-family:monospace;text-align:right;white-space:nowrap;">${r.ampsMin}–${r.ampsMax} A</td>
        ${
          input.process === 'mig'
            ? `<td style="font-family:monospace;text-align:right;white-space:nowrap;">${r.migVoltsMin.toFixed(1)}–${r.migVoltsMax.toFixed(1)} V</td>
               <td style="font-family:monospace;text-align:right;white-space:nowrap;">${r.wireFeedMpmMin.toFixed(1)}–${r.wireFeedMpmMax.toFixed(1)} m/min<br/><span style="color:#64748b;font-size:10px;">${r.wireFeedIpmMin}–${r.wireFeedIpmMax} IPM</span></td>`
            : `<td style="font-family:monospace;white-space:nowrap;">${r.transferOrPolarity}</td>`
        }
        <td>${r.gasMix}</td>
        <td style="font-family:monospace;text-align:right;white-space:nowrap;">${r.gasFlowLpm.toFixed(1)} L/min (${r.gasFlowCfh} CFH)</td>
        <td style="font-family:monospace;text-align:right;white-space:nowrap;">${r.preFlowSec.toFixed(1)}s / ${r.postFlowSec.toFixed(1)}s</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>FormMet ${processLabel} Welding Settings Chart — ${result.materialSpec.shortLabel}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color:#0f172a; margin:0; padding:24px; background:#f8fafc; }
    .sheet { max-width: 1120px; margin:0 auto; background:#fff; padding:22px; border:1px solid #cbd5e1; border-radius:8px; }
    table { width:100%; border-collapse:collapse; font-size:12px; margin-top:10px; }
    th, td { border:1px solid #cbd5e1; padding:6px 8px; text-align:left; vertical-align:top; }
    th { background:#f1f5f9; font-weight:600; }
    @media print {
      body { background:#fff; padding:0; }
      .sheet { border:none; padding:0; max-width:none; }
      .no-print { display:none; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="no-print" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #e2e8f0;">
      <div style="font-size:13px;color:#334155;">Workshop ${processLabel} Parameter Chart</div>
      <button onclick="window.print()" style="padding:8px 14px;background:#2563eb;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Print / Save PDF</button>
    </div>
    <h1 style="margin:0;font-size:18px;">FormMet ${processLabel} Setup Sheet — ${result.materialSpec.label}</h1>
    <p style="margin:6px 0 12px;font-size:12px;color:#334155;">
      Active Setup (${input.thicknessMm.toFixed(1)} mm): <strong>${result.fillerSpec.label}</strong> (${result.effectiveFillerMm} mm / ${result.fillerImperialLabel}) ·
      <strong>${result.ampsMin}–${result.ampsMax} A</strong> ·
      ${
        input.process === 'mig'
          ? `<strong>${result.migVoltsTarget.toFixed(1)} V</strong> · Wire Feed <strong>${result.wireFeedMpmTarget} m/min (${result.wireFeedIpmTarget} IPM)</strong> · `
          : `Polarity <strong>${result.polarityLabel}</strong> · Tungsten <strong>${result.effectiveTungstenMm} mm (${result.tungstenColorBand})</strong> · `
      }
      Gas: <strong>${result.shieldingGasMix}</strong> @ <strong>${result.gasFlowLpmTarget} L/min (${result.gasFlowCfhTarget} CFH)</strong> ·
      Pre/Post Flow: <strong>${result.preFlowSec}s / ${result.postFlowSec}s</strong>
    </p>
    <table>
      <thead>
        <tr>
          <th>Thickness</th>
          <th>Typical Joint</th>
          <th>${input.process === 'mig' ? 'Wire Size' : 'Filler Rod'}</th>
          ${input.process === 'tig' ? '<th>Tungsten</th>' : ''}
          <th style="text-align:right;">Amps</th>
          ${
            input.process === 'mig'
              ? '<th style="text-align:right;">Volts</th><th style="text-align:right;">Wire Feed</th>'
              : '<th>Polarity / Mode</th>'
          }
          <th>Shielding Gas</th>
          <th style="text-align:right;">Flow Rate</th>
          <th style="text-align:right;">Pre / Post</th>
        </tr>
      </thead>
      <tbody>${tableRows}</tbody>
    </table>
  </div>
</body>
</html>`;

  triggerDownload(
    `welding-chart-${input.process}-${input.baseMaterial}.html`,
    html,
    'text/html;charset=utf-8'
  );
}

export function exportDrillingTableCSV(
  input: DrillSpeedInput,
  result: DrillSpeedResult,
  rows: DrillReferenceRow[]
) {
  const header = [
    'Diameter_mm',
    'Imperial_Size',
    'Application_Tap_Clearance',
    'SFM',
    'Vc_m_per_min',
    'Ideal_RPM',
    'Pulley_RPM',
    'Feed_mm_per_rev',
    'Feed_Rate_mm_per_min',
    'Pilot_Drill_mm',
  ].join(',');

  const lines = rows.map((r) =>
    [
      r.diaMm.toFixed(2),
      `"${r.imperialLabel}"`,
      `"${r.tapOrClearanceNote}"`,
      r.sfm,
      r.vcMMin.toFixed(1),
      r.idealRpm,
      r.pulleyRpm,
      r.feedPerRevMm.toFixed(3),
      r.feedRateMmMin,
      r.pilotMm !== null ? r.pilotMm.toFixed(1) : 'None',
    ].join(',')
  );

  const csv = [
    `FormMet Drill Press Speed & Feed Reference (${result.materialSpec.label})`,
    `Active_Bit_Type,"${result.bitSpec.label}"`,
    `Active_Diameter_mm,${input.drillDiaMm.toFixed(2)}`,
    `Recommended_RPM,${result.recommendedRpm}`,
    `Pulley_Step,${result.pulleyStepIndex}_of_12 (${result.nearestPulleyRpm}_RPM)`,
    `Coolant,"${result.effectiveCoolantLabel}"`,
    header,
    ...lines,
  ].join('\n');

  triggerDownload(
    `drill-speeds-${input.materialId}-${input.bitType}.csv`,
    csv,
    'text/csv;charset=utf-8'
  );
}

export function exportDrillingShopCardHTML(
  input: DrillSpeedInput,
  result: DrillSpeedResult,
  rows: DrillReferenceRow[]
) {
  const tableRows = rows
    .map(
      (r) => `
      <tr>
        <td style="font-family:monospace;font-weight:600;white-space:nowrap;">${r.diaMm.toFixed(2)} mm (${r.imperialLabel})</td>
        <td>${r.tapOrClearanceNote}</td>
        <td style="font-family:monospace;text-align:right;white-space:nowrap;">${r.sfm} SFM (${r.vcMMin.toFixed(1)} m/min)</td>
        <td style="font-family:monospace;text-align:right;white-space:nowrap;">${r.idealRpm} RPM</td>
        <td style="font-family:monospace;text-align:right;white-space:nowrap;font-weight:700;color:#1d4ed8;">${r.pulleyRpm} RPM</td>
        <td style="font-family:monospace;text-align:right;white-space:nowrap;">${r.feedPerRevMm.toFixed(3)} mm/rev</td>
        <td style="font-family:monospace;text-align:right;white-space:nowrap;">${r.feedRateMmMin} mm/min</td>
        <td style="font-family:monospace;text-align:right;white-space:nowrap;">${r.pilotMm !== null ? `Ø${r.pilotMm.toFixed(1)} mm` : '—'}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>FormMet Drill Press Speed &amp; Feed Chart — ${result.materialSpec.shortLabel}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color:#0f172a; margin:0; padding:24px; background:#f8fafc; }
    .sheet { max-width: 1120px; margin:0 auto; background:#fff; padding:22px; border:1px solid #cbd5e1; border-radius:8px; }
    table { width:100%; border-collapse:collapse; font-size:12px; margin-top:10px; }
    th, td { border:1px solid #cbd5e1; padding:6px 8px; text-align:left; vertical-align:top; }
    th { background:#f1f5f9; font-weight:600; }
    @media print {
      body { background:#fff; padding:0; }
      .sheet { border:none; padding:0; max-width:none; }
      .no-print { display:none; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="no-print" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #e2e8f0;">
      <div style="font-size:13px;color:#334155;">Workshop Drill Press Speed, Pulley &amp; Feed Chart</div>
      <button onclick="window.print()" style="padding:8px 14px;background:#2563eb;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Print / Save PDF</button>
    </div>
    <h1 style="margin:0;font-size:18px;">FormMet Drilling Speed &amp; Feed Chart — ${result.materialSpec.label}</h1>
    <p style="margin:6px 0 12px;font-size:12px;color:#334155;">
      Active Setup (Ø${input.drillDiaMm.toFixed(1)} mm · ${result.bitSpec.label}):
      Target <strong>${result.recommendedRpm} RPM</strong> (Ideal ${result.idealRpm} RPM · Pulley Step #${result.pulleyStepIndex}/12) ·
      Cutting Speed <strong>${result.effectiveSfm} SFM (${result.effectiveVcMMin} m/min)</strong> ·
      Feed <strong>${result.feedRateMmMin} mm/min (${result.feedRateIpm} IPM)</strong> ·
      Point: <strong>${result.pointAngleLabel}</strong> ·
      Coolant: <strong>${result.effectiveCoolantLabel}</strong>
      ${result.pilotRecommended ? ` · Pilot: <strong>Ø${result.pilotDiaLabel}</strong>` : ''}
    </p>
    <table>
      <thead>
        <tr>
          <th>Diameter</th>
          <th>Tap / Clearance Application</th>
          <th style="text-align:right;">Surface Speed</th>
          <th style="text-align:right;">Ideal RPM</th>
          <th style="text-align:right;">Pulley RPM</th>
          <th style="text-align:right;">Chip Load</th>
          <th style="text-align:right;">Feed Rate</th>
          <th style="text-align:right;">Pilot Drill</th>
        </tr>
      </thead>
      <tbody>${tableRows}</tbody>
    </table>
  </div>
</body>
</html>`;

  triggerDownload(
    `drill-chart-${input.materialId}-${input.bitType}.html`,
    html,
    'text/html;charset=utf-8'
  );
}

export function exportWiringTableCSV(
  input: WireSpecInput,
  result: WireSpecResult,
  matrixRows: WireGaugeMatrixRow[]
) {
  const header = [
    'AWG',
    'Metric_mm2',
    'Actual_Area_mm2',
    'Stranding',
    'Nominal_OD_mm',
    'Derated_Ampacity_A',
    'Voltage_Drop_V',
    'Voltage_Drop_Pct',
    'Max_OneWay_Length_m',
    'Deutsch_Terminal',
    'Passes_Current_And_Drop',
  ].join(',');

  const lines = matrixRows.map((r) =>
    [
      `"${r.gauge.awgLabel}"`,
      r.gauge.metricMm2.toFixed(2),
      r.gauge.actualAreaMm2.toFixed(3),
      `"${r.gauge.stranding}"`,
      r.gauge.nominalOdMm.toFixed(2),
      r.deratedAmpacityA.toFixed(1),
      r.voltageDropV.toFixed(3),
      r.voltageDropPct.toFixed(2),
      r.maxLengthForDropM.toFixed(2),
      `"${r.gauge.deutschContact}"`,
      r.passesCurrentAndDrop ? 'PASS' : 'UNDERSIZED',
    ].join(',')
  );

  const csv = [
    `FormMet Automotive & Motorsport Cable Spec (${result.circuitSpec.label})`,
    `Recommended_Gauge,"${result.recommendedGauge.awgLabel} (${result.recommendedGauge.metricMm2} mm2)"`,
    `Shielding,"${result.shieldRequirementLabel}"`,
    `Wire_Standard,"${result.effectiveStandardLabel} (${result.effectiveTempRatingC}C)"`,
    `System_Voltage_V,${input.systemVoltageV}`,
    `Load_Current_A,${input.loadCurrentA}`,
    `One_Way_Length_m,${input.oneWayLengthM}`,
    `Loop_Length_m,${result.loopLengthM}`,
    `Recommended_Fuse_A,${result.recommendedFuseA}`,
    `Grounding_Rule,"${result.shieldTerminationRule.replace(/"/g, '""')}"`,
    header,
    ...lines,
  ].join('\n');

  triggerDownload(
    `wire-spec-${input.circuitId}-${result.recommendedGauge.id}.csv`,
    csv,
    'text/csv;charset=utf-8'
  );
}

export function exportWiringShopCardHTML(
  input: WireSpecInput,
  result: WireSpecResult,
  matrixRows: WireGaugeMatrixRow[]
) {
  const tableRows = matrixRows
    .map(
      (r) => `
      <tr style="${r.isRecommended ? 'background:#eff6ff;font-weight:700;' : ''}">
        <td style="font-family:monospace;white-space:nowrap;">${r.gauge.awgLabel} (${r.gauge.metricMm2.toFixed(2)} mm²)</td>
        <td style="font-family:monospace;white-space:nowrap;">${r.gauge.stranding}</td>
        <td style="font-family:monospace;text-align:right;white-space:nowrap;">${r.gauge.nominalOdMm.toFixed(2)} mm</td>
        <td style="font-family:monospace;text-align:right;white-space:nowrap;">${r.deratedAmpacityA.toFixed(1)} A</td>
        <td style="font-family:monospace;text-align:right;white-space:nowrap;">${r.voltageDropV.toFixed(3)} V (${r.voltageDropPct.toFixed(2)}%)</td>
        <td style="font-family:monospace;text-align:right;white-space:nowrap;">${r.maxLengthForDropM.toFixed(2)} m</td>
        <td>${r.gauge.deutschContact}</td>
        <td style="font-family:monospace;text-align:center;">${r.isRecommended ? 'RECOMMENDED' : r.passesCurrentAndDrop ? 'OK' : 'NO'}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>FormMet Cable &amp; Sensor Spec — ${result.circuitSpec.shortLabel}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color:#0f172a; margin:0; padding:24px; background:#f8fafc; }
    .sheet { max-width: 1120px; margin:0 auto; background:#fff; padding:22px; border:1px solid #cbd5e1; border-radius:8px; }
    table { width:100%; border-collapse:collapse; font-size:12px; margin-top:12px; }
    th, td { border:1px solid #cbd5e1; padding:6px 8px; text-align:left; vertical-align:top; }
    th { background:#f1f5f9; font-weight:600; }
    @media print {
      body { background:#fff; padding:0; }
      .sheet { border:none; padding:0; max-width:none; }
      .no-print { display:none; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="no-print" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #e2e8f0;">
      <div style="font-size:13px;color:#334155;">Workshop Harness Cable &amp; Sensor Specification Sheet</div>
      <button onclick="window.print()" style="padding:8px 14px;background:#2563eb;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Print / Save PDF</button>
    </div>
    <h1 style="margin:0;font-size:18px;">FormMet Cable &amp; Sensor Specification — ${result.circuitSpec.label}</h1>
    <p style="margin:6px 0 8px;font-size:12px;color:#334155;">
      Selected Gauge: <strong>${result.recommendedGauge.awgLabel} (${result.recommendedGauge.metricMm2} mm²)</strong> ·
      Standard: <strong>${result.effectiveStandardLabel} (${result.effectiveTempRatingC}°C)</strong> ·
      Shielding: <strong>${result.shieldRequirementLabel}</strong> ·
      Circuit: <strong>${input.systemVoltageV}V / ${input.loadCurrentA}A / ${input.oneWayLengthM}m (Loop ${result.loopLengthM}m)</strong> ·
      Drop: <strong>${result.actualVoltageDropV} V (${result.actualVoltageDropPct}%)</strong> ·
      Fuse: <strong>${result.recommendedFuseA} A</strong>
    </p>
    <p style="margin:0 0 10px;padding:8px 10px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;font-size:12px;">
      <strong>Shield &amp; Grounding Rule:</strong> ${result.shieldTerminationRule}<br/>
      <strong>Loom / Sleeve:</strong> ${result.sleeveSpec} · <strong>Contacts:</strong> ${result.connectorFamily}
    </p>
    <table>
      <thead>
        <tr>
          <th>Gauge (AWG / mm²)</th>
          <th>Stranding</th>
          <th style="text-align:right;">Nom. OD</th>
          <th style="text-align:right;">Derated Ampacity</th>
          <th style="text-align:right;">Drop @ ${input.loadCurrentA}A</th>
          <th style="text-align:right;">Max 1-Way Run</th>
          <th>Recommended Contact / Lug</th>
          <th style="text-align:center;">Status</th>
        </tr>
      </thead>
      <tbody>${tableRows}</tbody>
    </table>
  </div>
</body>
</html>`;

  triggerDownload(
    `wiring-chart-${input.circuitId}.html`,
    html,
    'text/html;charset=utf-8'
  );
}

export function exportSuspensionCSV(
  input: SuspensionAnalysisInput,
  result: SuspensionAnalysisResult
) {
  const header = [
    'Wheel_Travel_mm',
    'Bump_Steer_deg',
    'Bump_Steer_mm_per_m',
    'Camber_Change_deg',
    'Front_Roll_Center_Z_mm',
    'Rear_Pinion_Delta_deg',
    'Panhard_Lateral_Shift_mm',
    'Joint_Angle_deg',
    'Shock_Remaining_mm',
    'Coil_Bind_Clearance_mm',
    'Binding_Status',
  ].join(',');

  const lines = result.sweep.map((pt) =>
    [
      pt.wheelTravelMm,
      pt.bumpSteerDeg.toFixed(3),
      pt.bumpSteerMmPerM.toFixed(1),
      pt.camberChangeDeg.toFixed(2),
      pt.frontRollCenterZMm.toFixed(1),
      pt.rearPinionAngleDeltaDeg.toFixed(2),
      pt.panhardLateralShiftMm.toFixed(2),
      pt.jointAngleDeg.toFixed(1),
      pt.shockRemainingStrokeMm.toFixed(1),
      pt.coilBindClearanceMm.toFixed(1),
      pt.bindingRisk ? 'BIND_RISK' : 'CLEAR',
    ].join(',')
  );

  const csv = [
    `FormMet Suspension Kinematics & Dynamics Report (${input.presetName})`,
    `Drive,${input.driveType.toUpperCase()},Mass_kg,${input.vehicleMassKg},Wheelbase_mm,${input.wheelbaseMm},CG_Height_mm,${input.cgHeightMm}`,
    `Front_Arch,${input.frontArch},Bump_Steer_Slope_deg_per_25mm,${result.bumpSteerSlopeDegPer25Mm},Ideal_Rack_Z_mm,${result.idealTieRodInnerZMm},TieRod_Error_mm,${result.tieRodHeightErrorMm}`,
    `Camber_Gain_deg_per_25mm,${result.camberGainDegPer25Mm},Front_RC_Z_mm,${result.staticFrontRollCenterZMm},Front_AntiDive_pct,${result.frontAntiDivePct}`,
    `Rear_Arch,${input.rearArch},Lateral_Locate,${input.rearLateralLocate},AntiSquat_pct,${result.antiSquatPct},Behavior,"${result.antiSquatBehaviorLabel}"`,
    `Tramp_Risk_Score,${result.trampRiskScore},Tramp_Risk,"${result.trampRiskLabel}",Pinion_Windup_deg,${result.pinionWindupDeg},Pinion_Travel_Swing_deg,${result.pinionTravelSwingDeg}`,
    `Accel_Rear_Pitch_mm,${result.rearAccelPitchMm},Brake_Front_Dive_mm,${result.frontBrakeDiveMm},Damper_Margin_mm,${result.damperStrokeMarginMm},Coil_Bind_Margin_mm,${result.coilBindMarginMm}`,
    header,
    ...lines,
  ].join('\n');

  triggerDownload(
    `suspension-kinematics-${sanitizeSlug(input.presetName)}.csv`,
    csv,
    'text/csv;charset=utf-8'
  );
}

export function exportSuspensionReportHTML(
  input: SuspensionAnalysisInput,
  result: SuspensionAnalysisResult
) {
  const rows = result.sweep
    .map(
      (pt) => `
      <tr style="${pt.bindingRisk ? 'background:#fef2f2;' : pt.wheelTravelMm === 0 ? 'background:#eff6ff;font-weight:600;' : ''}">
        <td style="font-family:monospace;text-align:right;">${pt.wheelTravelMm > 0 ? `+${pt.wheelTravelMm}` : pt.wheelTravelMm} mm</td>
        <td style="font-family:monospace;text-align:right;">${pt.bumpSteerDeg >= 0 ? '+' : ''}${pt.bumpSteerDeg.toFixed(3)}°</td>
        <td style="font-family:monospace;text-align:right;">${pt.bumpSteerMmPerM >= 0 ? '+' : ''}${pt.bumpSteerMmPerM.toFixed(1)} mm/m</td>
        <td style="font-family:monospace;text-align:right;">${pt.camberChangeDeg >= 0 ? '+' : ''}${pt.camberChangeDeg.toFixed(2)}°</td>
        <td style="font-family:monospace;text-align:right;">${pt.frontRollCenterZMm.toFixed(1)} mm</td>
        <td style="font-family:monospace;text-align:right;">${pt.rearPinionAngleDeltaDeg >= 0 ? '+' : ''}${pt.rearPinionAngleDeltaDeg.toFixed(2)}°</td>
        <td style="font-family:monospace;text-align:right;">${pt.panhardLateralShiftMm.toFixed(2)} mm</td>
        <td style="font-family:monospace;text-align:right;">${pt.jointAngleDeg.toFixed(1)}°</td>
        <td style="font-family:monospace;text-align:right;">${pt.shockRemainingStrokeMm.toFixed(1)} mm</td>
        <td style="font-family:monospace;text-align:right;">${pt.coilBindClearanceMm.toFixed(1)} mm</td>
        <td style="font-family:monospace;text-align:center;">${pt.bindingRisk ? 'BIND RISK' : 'CLEAR'}</td>
      </tr>`
    )
    .join('');

  const recs = result.setupRecommendations.map((r) => `<li>${r}</li>`).join('');
  const warns = result.warnings.map((w) => `<li style="color:#92400e;">${w}</li>`).join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>FormMet Suspension Setup &amp; Kinematics Sheet — ${input.presetName}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color:#0f172a; margin:0; padding:24px; background:#f8fafc; }
    .sheet { max-width: 1180px; margin:0 auto; background:#fff; padding:22px; border:1px solid #cbd5e1; border-radius:8px; }
    .kpi-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; margin:14px 0; }
    .kpi { border:1px solid #cbd5e1; border-radius:6px; padding:10px; background:#f8fafc; }
    .kpi-label { font-size:11px; color:#475569; margin-bottom:4px; }
    .kpi-val { font-size:16px; font-weight:700; font-family:monospace; }
    table { width:100%; border-collapse:collapse; font-size:11.5px; margin-top:12px; }
    th, td { border:1px solid #cbd5e1; padding:5px 7px; }
    th { background:#f1f5f9; font-weight:600; text-align:right; }
    th:first-child, th:last-child { text-align:center; }
    @media print {
      body { background:#fff; padding:0; }
      .sheet { border:none; padding:0; max-width:none; }
      .no-print { display:none; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="no-print" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #e2e8f0;">
      <div style="font-size:13px;color:#334155;">Chassis Suspension Kinematics, Bump Steer &amp; Squat/Dive Setup Sheet</div>
      <button onclick="window.print()" style="padding:8px 14px;background:#2563eb;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Print / Save PDF</button>
    </div>
    <h1 style="margin:0;font-size:18px;">FormMet Suspension Setup Sheet — ${input.presetName}</h1>
    <p style="margin:6px 0 10px;font-size:12px;color:#334155;">
      ${input.driveType.toUpperCase()} · ${input.vehicleMassKg} kg · WB ${input.wheelbaseMm} mm · CG Z ${input.cgHeightMm} mm ·
      Front: <strong>${input.frontArch}</strong> · Rear: <strong>${input.rearArch}</strong> (${input.rearLateralLocate})
    </p>
    <div class="kpi-grid">
      <div class="kpi">
        <div class="kpi-label">Bump Steer &amp; Ideal Rack Z</div>
        <div class="kpi-val">${result.bumpSteerSlopeDegPer25Mm}°/25mm (Rack ${result.idealTieRodInnerZMm} mm)</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Anti-Squat &amp; Launch Pitch</div>
        <div class="kpi-val">${result.antiSquatPct}% (${result.rearAccelPitchMm} mm)</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Axle Tramp &amp; Pinion Windup</div>
        <div class="kpi-val">${result.trampRiskLabel} (${result.pinionWindupDeg}°)</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Travel Margins (Shock / Coil)</div>
        <div class="kpi-val">${result.damperStrokeMarginMm} mm / ${result.coilBindMarginMm} mm</div>
      </div>
    </div>
    ${warns ? `<div style="margin:10px 0;padding:8px 12px;background:#fffbeb;border:1px solid #fcd34d;border-radius:6px;font-size:12px;"><strong>Engineering Warnings:</strong><ul style="margin:4px 0 0 18px;">${warns}</ul></div>` : ''}
    <div style="margin:10px 0;padding:8px 12px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;font-size:12px;">
      <strong>Setup Guidance:</strong><ul style="margin:4px 0 0 18px;">${recs}</ul>
    </div>
    <table>
      <thead>
        <tr>
          <th>Travel</th>
          <th>Bump Steer</th>
          <th>Toe mm/m</th>
          <th>Camber Δ</th>
          <th>Front RC Z</th>
          <th>Pinion Δ</th>
          <th>Panhard Scrub</th>
          <th>Joint Angle</th>
          <th>Shock Rem.</th>
          <th>Coil Clear</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  </div>
</body>
</html>`;

  triggerDownload(
    `suspension-setup-${sanitizeSlug(input.presetName)}.html`,
    html,
    'text/html;charset=utf-8'
  );
}

function sanitizeSlug(str: string): string {
  return (
    str
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'chassis'
  );
}


