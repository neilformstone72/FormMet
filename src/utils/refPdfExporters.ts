import { UnitSystem } from '../types/engineering';
import { fmtLen, PcdInput, PcdResult } from './engineeringRefMath';
import { ConeInput, ConeResult } from './raceRallyExtendedMath';
import {
  BrakeBellInput,
  BrakeBellResult,
  CornerNotchInput,
  CornerNotchResult,
  DrySumpTankInput,
  DrySumpTankResult,
  FloatingBobbinInput,
  FloatingBobbinResult,
  PieCutInput,
  PieCutResult,
  RadialAdapterInput,
  RadialAdapterResult,
  SurgeTankInput,
  SurgeTankResult,
} from './raceRallyExtendedMath2';
import {
  drawPolygon,
  drawPolyline,
  generateTemplatePDF,
  TemplatePdfMode,
} from './templatePdfExporters';

// ============================================================================
// 1. PCD BOLT CIRCLE TEMPLATE PDF (1:1 & FIT-TO-PAGE)
// ============================================================================

export function exportPcdPatternPDF(
  input: PcdInput,
  result: PcdResult,
  unit: UnitSystem,
  mode: TemplatePdfMode = '1to1'
) {
  const pcdR = result.radiusMm;
  const holeR = Math.max(1, input.holeDiaMm * 0.5);
  const pad = Math.max(14, holeR * 2 + 8);
  const contentSpan = (pcdR + pad) * 2;
  const suffix = mode === 'fit-page' ? '-fit-page' : '-1to1';

  generateTemplatePDF({
    filename: `formmetal-pcd-${result.holes.length}x-${Math.round(input.pcdMm)}mm${suffix}.pdf`,
    title: 'BOLT CIRCLE (PCD) DRILLING TEMPLATE',
    unit,
    mode,
    specLines: [
      `PCD: Ø${fmtLen(input.pcdMm, unit, 2, 3)}  |  HOLES: ${result.holes.length}× Ø${fmtLen(input.holeDiaMm, unit, 2, 3)}  |  STEP: ${result.stepAngleDeg.toFixed(2)}°  |  START: ${input.startAngleDeg}°`,
      `ADJACENT CHORD: ${fmtLen(result.chordMm, unit, 3, 4)}  |  EDGE WEB LIGAMENT: ${fmtLen(result.edgeLigamentMm, unit, 2, 3)}`,
    ],
    contentWidthMm: contentSpan,
    contentHeightMm: contentSpan,
    drawContent: (doc, ox, oy, scale) => {
      const cx = ox + (contentSpan / 2) * scale;
      const cy = oy + (contentSpan / 2) * scale;
      const rPcd = pcdR * scale;
      const rHole = holeR * scale;

      // Center crosshairs
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.25);
      doc.setLineDashPattern([3, 2], 0);
      doc.line(cx - rPcd * 1.18, cy, cx + rPcd * 1.18, cy);
      doc.line(cx, cy - rPcd * 1.18, cx, cy + rPcd * 1.18);

      // PCD pitch circle
      doc.setDrawColor(37, 99, 235);
      doc.setLineWidth(0.35);
      doc.setLineDashPattern([4, 2], 0);
      doc.circle(cx, cy, rPcd, 'S');
      doc.setLineDashPattern([], 0);

      // Center datum punch mark
      doc.setDrawColor(220, 38, 38);
      doc.setLineWidth(0.35);
      doc.circle(cx, cy, 1.8 * Math.min(1.2, Math.max(0.6, scale)), 'S');

      // Bolt holes
      for (const h of result.holes) {
        const hx = cx + (h.xMm - input.centerXMm) * scale;
        const hy = cy - (h.yMm - input.centerYMm) * scale;
        const cr = Math.max(1.5, rHole * 0.65);

        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(0.5);
        doc.circle(hx, hy, rHole, 'FD');

        doc.setDrawColor(220, 38, 38);
        doc.setLineWidth(0.22);
        doc.line(hx - cr, hy, hx + cr, hy);
        doc.line(hx, hy - cr, hx, hy + cr);

        doc.setFont('courier', 'bold');
        doc.setFontSize(Math.max(5.5, Math.min(8, 7 * scale)));
        doc.setTextColor(30, 41, 59);
        doc.text(`H${h.index}`, hx + rHole + 1.5, hy - 0.8);
      }
    },
  });
}

// ============================================================================
// 2. CONICAL SHEET METAL / EXHAUST TRANSITION WRAPPER PDF (1:1 & FIT-TO-PAGE)
// ============================================================================

export function exportConeWrapperPDF(
  input: ConeInput,
  result: ConeResult,
  unit: UnitSystem,
  mode: TemplatePdfMode = '1to1'
) {
  const allPts = [...result.cutArcOuterPoints, ...result.cutArcInnerPoints];
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of allPts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const spanX = Math.max(10, maxX - minX);
  const spanY = Math.max(10, maxY - minY);
  const suffix = mode === 'fit-page' ? '-fit-page' : '-1to1';

  generateTemplatePDF({
    filename: `formmetal-cone-${Math.round(result.bigDiaMm)}x${Math.round(result.smallDiaMm)}mm${suffix}.pdf`,
    title: 'CONICAL TRANSITION FLAT PATTERN TEMPLATE',
    unit,
    mode,
    specLines: [
      `CONE: Ø${fmtLen(result.bigDiaMm, unit, 1, 2)} -> Ø${fmtLen(result.smallDiaMm, unit, 1, 2)} × H ${fmtLen(result.heightMm, unit, 1, 2)}  |  THICKNESS: ${fmtLen(input.thicknessMm, unit, 2, 3)}`,
      `TRAMMEL R1: ${fmtLen(result.apexLargeRadiusMm, unit, 1, 2)}  |  R2: ${fmtLen(result.apexSmallRadiusMm, unit, 1, 2)}  |  SECTOR: ${result.sectorAngleDeg.toFixed(2)}°  |  CHORD: ${fmtLen(result.flatChordLargeMm, unit, 1, 2)}`,
    ],
    contentWidthMm: spanX,
    contentHeightMm: spanY,
    drawContent: (doc, ox, oy, scale) => {
      const mapPt = (pt: [number, number]) => ({
        x: ox + (pt[0] - minX) * scale,
        y: oy + (maxY - pt[1]) * scale,
      });

      const closedContour = [
        ...result.cutArcOuterPoints.map(mapPt),
        ...result.cutArcInnerPoints.slice().reverse().map(mapPt),
      ];

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.6);
      doc.setLineDashPattern([], 0);
      drawPolygon(doc, closedContour, 'FD');

      // Centerline along X=0
      const cx = ox + (0 - minX) * scale;
      doc.setDrawColor(37, 99, 235);
      doc.setLineWidth(0.3);
      doc.setLineDashPattern([3, 2], 0);
      doc.line(cx, oy, cx, oy + spanY * scale);
      doc.setLineDashPattern([], 0);
    },
  });
}

// ============================================================================
// 3. EXHAUST PIE-CUT WRAPPER PDF (1:1 & FIT-TO-PAGE)
// ============================================================================

export function exportPieCutPDF(
  input: PieCutInput,
  result: PieCutResult,
  unit: UnitSystem,
  mode: TemplatePdfMode = '1to1'
) {
  const seg = result.segments.find((x) => !x.isEndSegment) ?? result.segments[0];
  const halfLen = seg ? seg.centerLengthMm / 2 : 20;
  let maxHalfY = halfLen;
  for (const [, y] of result.wrapperPoints) {
    const absY = Math.abs(halfLen + y);
    if (absY > maxHalfY) maxHalfY = absY;
  }
  const contentW = Math.max(15, result.circumferenceMm);
  const contentH = Math.max(15, maxHalfY * 2);
  const suffix = mode === 'fit-page' ? '-fit-page' : '-1to1';

  generateTemplatePDF({
    filename: `formmetal-piecut-${Math.round(input.tubeOdMm)}mm-${input.numCuts}cuts${suffix}.pdf`,
    title: 'EXHAUST PIE-CUT WRAPPER TEMPLATE',
    unit,
    mode,
    specLines: [
      `TUBE OD: Ø${fmtLen(input.tubeOdMm, unit, 1, 2)} (CIRC ${fmtLen(result.circumferenceMm, unit, 1, 2)})  |  TOTAL BEND: ${input.totalBendAngleDeg}°  |  CLR: ${fmtLen(input.bendRadiusClrMm, unit, 1, 2)}`,
      `CUTS: ${input.numCuts}  |  SEGMENT ANGLE: ${result.cutAnglePerSegmentDeg.toFixed(2)}°  |  MITER HALF-ANGLE: ${result.miterHalfAngleDeg.toFixed(2)}°`,
    ],
    contentWidthMm: contentW,
    contentHeightMm: contentH,
    drawContent: (doc, ox, oy, scale) => {
      const midY = oy + (contentH / 2) * scale;

      const topPts = result.wrapperPoints.map(([x, y]) => ({
        x: ox + x * scale,
        y: midY - (halfLen + y) * scale,
      }));
      const botPts = result.wrapperPoints.map(([x, y]) => ({
        x: ox + x * scale,
        y: midY + (halfLen + y) * scale,
      }));

      const closed = [...topPts, ...botPts.slice().reverse()];
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.6);
      doc.setLineDashPattern([], 0);
      drawPolygon(doc, closed, 'FD');

      // Center seam line & quarter ticks
      doc.setDrawColor(220, 38, 38);
      doc.setLineWidth(0.35);
      doc.setLineDashPattern([3, 2], 0);
      doc.line(ox, midY, ox + contentW * scale, midY);

      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.22);
      [0.25, 0.5, 0.75].forEach((f) => {
        const x = ox + contentW * f * scale;
        doc.line(x, oy, x, oy + contentH * scale);
      });
      doc.setLineDashPattern([], 0);
    },
  });
}

// ============================================================================
// 3B. EXHAUST MERGE COLLECTOR PRIMARY MITER WRAP PDF (1:1 & FIT-TO-PAGE)
// ============================================================================

export function exportMergeCollectorPDF(
  input: PieCutInput,
  result: PieCutResult,
  unit: UnitSystem,
  mode: TemplatePdfMode = '1to1'
) {
  const mc = result.mergeCollector;
  const contentW = Math.max(20, mc.primaryCircumferenceMm);
  const contentH = Math.max(25, mc.collarHeightMm + mc.mergeCutBackMaxMm);
  const suffix = mode === 'fit-page' ? '-fit-page' : '-1to1';

  generateTemplatePDF({
    filename: `formmetal-merge-collector-${mc.layout}-${Math.round(mc.primaryOdMm)}mm${suffix}.pdf`,
    title: `EXHAUST MERGE COLLECTOR (${mc.layout.toUpperCase()}) MITER WRAP TEMPLATE`,
    unit,
    mode,
    specLines: [
      `LAYOUT: ${mc.layout.toUpperCase()} (${mc.pipesPerMerge} PIPES/MERGE)  |  PRIMARY OD: Ø${fmtLen(mc.primaryOdMm, unit, 1, 2)} (CIRC ${fmtLen(mc.primaryCircumferenceMm, unit, 1, 2)})  |  HALF-ANGLE: ${mc.mergeHalfAngleDeg}° (${mc.includedConeAngleDeg}° CONE)`,
      `TUNED LENGTH: ${fmtLen(mc.primaryLengthMm, unit, 0, 1)}${mc.secondaryLengthMm > 0 ? ` + SEC ${fmtLen(mc.secondaryLengthMm, unit, 0, 1)}` : ''} @ ${input.targetPeakTorqueRpm ?? 6000} RPM  |  CHOKE ID: Ø${fmtLen(mc.chokeIdMm, unit, 1, 2)}  |  EXIT: Ø${fmtLen(mc.diffuserExitOdMm, unit, 1, 2)}`,
      `SAW ROTATION: ${mc.pipeRotationStepDeg > 0 ? `${mc.pipeRotationStepDeg}° BETWEEN 2 CUTS` : 'SINGLE BISECTING CUT'}  |  PAIRING: ${mc.pairingLabel}`,
    ],
    contentWidthMm: contentW,
    contentHeightMm: contentH + 10,
    drawContent: (doc, ox, oy, scale) => {
      // Closed polygon: Square upstream collar at top (y = oy) down to exact 3D merge miter curve
      const topLeft = { x: ox, y: oy };
      const topRight = { x: ox + contentW * scale, y: oy };
      const curvePts = mc.mergeWrapPoints
        .slice()
        .reverse()
        .map(([x, yCut]) => ({
          x: ox + x * scale,
          y: oy + yCut * scale,
        }));

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.65);
      doc.setLineDashPattern([], 0);
      drawPolygon(doc, [topLeft, topRight, ...curvePts], 'FD');

      // Deepest notch collar baseline
      const collarY = oy + mc.collarHeightMm * scale;
      doc.setDrawColor(37, 99, 235);
      doc.setLineWidth(0.3);
      doc.setLineDashPattern([3, 2], 0);
      doc.line(ox, collarY, ox + contentW * scale, collarY);

      // Circumferential clock ticks (0° Inner Apex, 90°, 180° Outer Spine, 270°, 360°)
      const ticks: Array<{ frac: number; label: string }> = [
        { frac: 0, label: '0° INNER APEX' },
        { frac: 0.25, label: '90°' },
        { frac: 0.5, label: '180° OUTER SPINE' },
        { frac: 0.75, label: '270°' },
        { frac: 1.0, label: '360°' },
      ];
      const fs = Math.max(5.5, Math.min(7.5, 6.5 * scale));
      doc.setFont('courier', 'bold');
      doc.setFontSize(fs);
      for (const t of ticks) {
        const tx = ox + contentW * t.frac * scale;
        doc.setDrawColor(148, 163, 184);
        doc.setLineWidth(0.25);
        doc.line(tx, oy, tx, oy + contentH * scale);
        doc.setTextColor(30, 41, 59);
        doc.text(t.label, tx, oy + (contentH + 5.5) * scale, {
          align: t.frac === 0 ? 'left' : t.frac === 1 ? 'right' : 'center',
        });
      }
      doc.setLineDashPattern([], 0);
    },
  });
}

// ============================================================================
// 4. CORNER NOTCH BOX & PAN FLAT BLANK PDF (1:1 & FIT-TO-PAGE)
// ============================================================================

export function exportCornerNotchPanPDF(
  input: CornerNotchInput,
  result: CornerNotchResult,
  unit: UnitSystem,
  mode: TemplatePdfMode = '1to1'
) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of result.contourVertices) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const spanX = Math.max(10, maxX - minX);
  const spanY = Math.max(10, maxY - minY);
  const suffix = mode === 'fit-page' ? '-fit-page' : '-1to1';

  generateTemplatePDF({
    filename: `formmetal-tray-${Math.round(input.boxLengthMm)}x${Math.round(input.boxWidthMm)}mm${suffix}.pdf`,
    title: 'BOX & PAN CORNER NOTCH FLAT BLANK',
    unit,
    mode,
    specLines: [
      `BOX INSIDE: ${fmtLen(input.boxLengthMm, unit, 0, 1)} × ${fmtLen(input.boxWidthMm, unit, 0, 1)} × H ${fmtLen(input.flangeHeightMm, unit, 0, 1)}  |  T: ${fmtLen(input.sheetThicknessMm, unit, 2, 3)}  |  STYLE: ${input.notchStyle.toUpperCase()}`,
      `FLAT BLANK: ${fmtLen(result.flatBlankLengthMm, unit, 1, 2)} × ${fmtLen(result.flatBlankWidthMm, unit, 1, 2)}  |  BA: ${fmtLen(result.bendAllowanceMm, unit, 2, 3)}  |  BD: ${fmtLen(result.bendDeductionMm, unit, 2, 3)}`,
    ],
    contentWidthMm: spanX,
    contentHeightMm: spanY,
    drawContent: (doc, ox, oy, scale) => {
      const mapPt = (x: number, y: number) => ({
        x: ox + (x - minX) * scale,
        y: oy + (maxY - y) * scale,
      });

      const polyPts = result.contourVertices.map(([x, y]) => mapPt(x, y));
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.6);
      doc.setLineDashPattern([], 0);
      drawPolygon(doc, polyPts, 'FD');

      // Bend lines
      doc.setDrawColor(37, 99, 235);
      doc.setLineWidth(0.45);
      doc.setLineDashPattern([3.5, 1.8], 0);
      for (const b of result.bendLines) {
        const p1 = mapPt(b.x1, b.y1);
        const p2 = mapPt(b.x2, b.y2);
        doc.line(p1.x, p1.y, p2.x, p2.y);
      }
      doc.setLineDashPattern([], 0);
    },
  });
}

// ============================================================================
// 5. FUEL SURGE TANK / SWIRL POT WRAPPER PDF (1:1 & FIT-TO-PAGE)
// ============================================================================

export function exportSurgeTankPDF(
  input: SurgeTankInput,
  result: SurgeTankResult,
  unit: UnitSystem,
  mode: TemplatePdfMode = '1to1'
) {
  const bw = Math.max(20, result.blankSheetWidthMm);
  const bh = Math.max(20, result.blankSheetHeightMm);
  const suffix = mode === 'fit-page' ? '-fit-page' : '-1to1';

  generateTemplatePDF({
    filename: `formmetal-surgetank-${result.usableVolumeLiters}L${suffix}.pdf`,
    title: 'FUEL SURGE TANK / SWIRL POT WRAPPER',
    unit,
    mode,
    specLines: [
      `SHEET BLANK: ${fmtLen(bw, unit, 1, 2)} × ${fmtLen(bh, unit, 1, 2)}  |  USABLE VOLUME: ${result.usableVolumeLiters} L  |  WOT BUFFER: ${result.fullThrottleBufferSeconds} s @ ${input.engineHp} HP`,
      `PORTS: FEED ${result.recommendedOutletAn}  |  RETURN ${result.recommendedInletAn}  |  VENT ${result.recommendedVentAn}  |  EST MASS: ${result.tankMassKg} kg`,
    ],
    contentWidthMm: bw,
    contentHeightMm: bh,
    drawContent: (doc, ox, oy, scale) => {
      const w = bw * scale;
      const h = bh * scale;

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.6);
      doc.setLineDashPattern([], 0);
      doc.rect(ox, oy, w, h, 'FD');

      const ports = [
        { x: bw * 0.25, y: bh * 0.18, r: 8, label: `OUTLET ${result.recommendedOutletAn}` },
        { x: bw * 0.5, y: bh * 0.82, r: 8, label: `VENT ${result.recommendedVentAn}` },
        { x: bw * 0.75, y: bh * 0.5, r: 8, label: `RETURN ${result.recommendedInletAn}` },
      ];

      for (const p of ports) {
        const px = ox + p.x * scale;
        const py = oy + (bh - p.y) * scale;
        const pr = p.r * scale;
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(220, 38, 38);
        doc.setLineWidth(0.45);
        doc.circle(px, py, pr, 'FD');

        const cr = Math.max(2, pr * 0.7);
        doc.setLineWidth(0.22);
        doc.line(px - cr, py, px + cr, py);
        doc.line(px, py - cr, px, py + cr);

        doc.setFont('courier', 'bold');
        doc.setFontSize(Math.max(5.5, Math.min(8, 7 * scale)));
        doc.setTextColor(30, 41, 59);
        doc.text(p.label, px, py - pr - 2, { align: 'center' });
      }
    },
  });
}

// ============================================================================
// 6. BILLET BRAKE BELL & CALIPER BRACKET PDF (1:1 & FIT-TO-PAGE)
// ============================================================================

export function exportBrakeBellAndBracketPDF(
  input: BrakeBellInput,
  result: BrakeBellResult,
  unit: UnitSystem,
  mode: TemplatePdfMode = '1to1'
) {
  const bellR = result.bellOutsideDiaMm / 2;
  const brkW = result.bracketCaliperCentersMm + 45;
  const brkH = result.bracketRadialHeightMm + 40;
  const gap = 25;

  const contentW = result.bellOutsideDiaMm + gap + brkW;
  const contentH = Math.max(result.bellOutsideDiaMm, brkH) + 12;
  const suffix = mode === 'fit-page' ? '-fit-page' : '-1to1';

  generateTemplatePDF({
    filename: `formmetal-brake-bell-${Math.round(result.rotor.diaMm)}mm-bracket${suffix}.pdf`,
    title: 'BILLET BRAKE BELL & CALIPER BRACKET TEMPLATE',
    unit,
    mode,
    specLines: [
      `ROTOR: ${result.rotor.name} (Ø${result.rotor.diaMm}×${result.rotor.thicknessMm} mm, ${result.rotor.numBolts}× PCD ${result.rotor.boltPcdMm} mm)  |  HUB PCD: ${input.hubNumStuds}×${input.hubPcdMm} mm`,
      `CALIPER: ${result.caliper.name} (${result.caliper.mountCentersMm} mm)  |  BELL Z-OFFSET: ${input.rotorCenterOffsetFromHubMm} mm  |  BELL H: ${result.bellOverallHeightMm} mm  |  BRACKET T: ${result.bracketThicknessMm} mm`,
    ],
    contentWidthMm: contentW,
    contentHeightMm: contentH,
    drawContent: (doc, ox, oy, scale) => {
      const bellCx = ox + bellR * scale;
      const midY = oy + (contentH / 2) * scale;

      const spigotR = (input.hubSpigotDiaMm / 2) * scale;
      const hubPcdR = (input.hubPcdMm / 2) * scale;
      const rotorPcdR = (result.rotor.boltPcdMm / 2) * scale;
      const studHoleR = ((input.hubStudHoleDiaMm || 12.5) / 2) * scale;
      const rotorHoleR = (result.rotor.boltHoleDiaMm / 2) * scale;

      // Bell outer & spigot circles
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.6);
      doc.setLineDashPattern([], 0);
      doc.circle(bellCx, midY, bellR * scale, 'FD');

      doc.setFillColor(255, 255, 255);
      doc.circle(bellCx, midY, spigotR, 'FD');

      // Reference PCD rings
      doc.setDrawColor(37, 99, 235);
      doc.setLineWidth(0.25);
      doc.setLineDashPattern([3, 2], 0);
      doc.circle(bellCx, midY, hubPcdR, 'S');
      doc.circle(bellCx, midY, rotorPcdR, 'S');
      doc.line(bellCx - bellR * scale, midY, bellCx + bellR * scale, midY);
      doc.line(bellCx, midY - bellR * scale, bellCx, midY + bellR * scale);
      doc.setLineDashPattern([], 0);

      // Hub stud holes
      const nStuds = Math.max(3, input.hubNumStuds || 4);
      for (let i = 0; i < nStuds; i++) {
        const a = (i / nStuds) * Math.PI * 2;
        const hx = bellCx + Math.cos(a) * hubPcdR;
        const hy = midY - Math.sin(a) * hubPcdR;
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(220, 38, 38);
        doc.setLineWidth(0.4);
        doc.circle(hx, hy, studHoleR, 'FD');
      }

      // Rotor mount holes
      const nRotor = result.rotor.numBolts;
      for (let i = 0; i < nRotor; i++) {
        const a = (i / nRotor) * Math.PI * 2 + Math.PI / nRotor;
        const hx = bellCx + Math.cos(a) * rotorPcdR;
        const hy = midY - Math.sin(a) * rotorPcdR;
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(0.4);
        doc.circle(hx, hy, rotorHoleR, 'FD');
      }

      // Caliper bracket rectangle to the right
      const brkCx = ox + (result.bellOutsideDiaMm + gap + brkW / 2) * scale;
      const bw = brkW * scale;
      const bh = brkH * scale;
      doc.setFillColor(254, 249, 195);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.6);
      doc.rect(brkCx - bw / 2, midY - bh / 2, bw, bh, 'FD');

      const calpHalf = (result.bracketCaliperCentersMm / 2) * scale;
      const calpY = midY - bh / 2 + 18 * scale;
      const calpR = (result.caliper.mountBoltDiaMm / 2) * scale;

      const knukHalf = (result.bracketKnuckleCentersMm / 2) * scale;
      const knukY = midY + bh / 2 - 18 * scale;
      const knukR = ((input.knuckleBoltDiaMm || 10) / 2) * scale;

      const drawHole = (x: number, y: number, r: number) => {
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(220, 38, 38);
        doc.setLineWidth(0.45);
        doc.circle(x, y, r, 'FD');
        const cr = Math.max(1.5, r * 0.7);
        doc.setLineWidth(0.2);
        doc.line(x - cr, y, x + cr, y);
        doc.line(x, y - cr, x, y + cr);
      };

      drawHole(brkCx - calpHalf, calpY, calpR);
      drawHole(brkCx + calpHalf, calpY, calpR);
      drawHole(brkCx - knukHalf, knukY, knukR);
      drawHole(brkCx + knukHalf, knukY, knukR);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(Math.max(5.5, Math.min(8, 7 * scale)));
      doc.setTextColor(15, 23, 42);
      doc.text('BELL FACE', bellCx, oy + 4, { align: 'center' });
      doc.text('CALIPER BRACKET', brkCx, oy + 4, { align: 'center' });
    },
  });
}

// ============================================================================
// 6B. 1:1 PRINTABLE WHEEL-CLEARANCE FITMENT GAUGE PDF (AP / BREMBO STYLE)
// ============================================================================

export function exportBrakeWheelFitmentGaugePDF(
  input: BrakeBellInput,
  result: BrakeBellResult,
  unit: UnitSystem,
  mode: TemplatePdfMode = '1to1'
) {
  const zOffset = Math.max(15, input.rotorCenterOffsetFromHubMm || 36);
  const hubT = Math.max(5.0, input.bellHubFlangeThicknessMm || 7.0);
  const rotorT = Math.max(5.0, input.bellRotorFlangeThicknessMm || 7.0);
  const wallT = Math.max(3.5, input.bellWallThicknessMm || 4.5);
  const spokeX = Math.max(20, input.wheelSpokeXClearanceMm || 48);

  const rimDia = input.wheelRimDiaIn || 15;
  const barrelId =
    !input.wheelBarrelInnerDiaMm || input.wheelBarrelInnerDiaMm < Math.round(rimDia * 25.4 - 38)
      ? Math.round(rimDia * 25.4 - 28)
      : input.wheelBarrelInnerDiaMm;

  const rSpigot = Math.max(20, (input.hubSpigotDiaMm || 63.5) / 2);
  const rHubFlange = Math.max(rSpigot + 15, (input.hubFlangeDiaMm || 142) / 2);
  const rBellIn = result.bellInsideDiaMm / 2;
  const rBellOut = result.bellOutsideDiaMm / 2;
  const rRotorOut = result.rotor.diaMm / 2;
  const rRotorIn = Math.max(rBellOut - 6, rRotorOut - (result.caliper.padRadialDepthMm || 46));
  const rCalOut = result.caliperOuterRadiusMm;
  const rBarrel = barrelId / 2;

  // Axial X coordinates (mm): Hub Mounting Face = 0; Negative = Outboard (Spokes); Positive = Inboard (Upright)
  const xRotorL = zOffset - result.rotor.thicknessMm / 2;
  const xRotorR = zOffset + result.rotor.thicknessMm / 2;
  const xCalOut = zOffset - result.caliper.outerCaliperBodyClearanceMm;
  const xCalIn = zOffset + result.caliper.innerCaliperBodyClearanceMm;
  const safetyClearMm = 3.0;
  const xEnvOut = Math.min(-2, xCalOut - safetyClearMm);
  const xEnvIn = xCalIn + safetyClearMm;

  const minXMm = Math.min(-spokeX - 10, xEnvOut - 12);
  const maxXMm = Math.max(xEnvIn + 14, xRotorR + 30);
  const maxRMm = Math.max(rBarrel + 10, rCalOut + 18);

  const contentW = maxXMm - minXMm;
  const contentH = maxRMm + 14; // +14mm below axle CL for labels
  const suffix = mode === 'fit-page' ? '-fit-page' : '-1to1';

  generateTemplatePDF({
    filename: `formmetal-wheel-fitment-gauge-${Math.round(result.rotor.diaMm)}mm-${result.caliper.id}${suffix}.pdf`,
    title: '1:1 WHEEL-CLEARANCE FITMENT GAUGE (CUT-OUT PROFILE)',
    unit,
    mode,
    specLines: [
      `ROTOR: ${result.rotor.name}  |  CALIPER: ${result.caliper.name}`,
      `MAX CALIPER R: ${rCalOut.toFixed(1)} mm (Ø${(rCalOut * 2).toFixed(1)} mm)  |  OUTBOARD PROTRUSION: ${result.caliperOuterFaceFromHubMm >= 0 ? '+' : ''}${result.caliperOuterFaceFromHubMm.toFixed(1)} mm FROM HUB FACE`,
      `BARREL GAP: ${result.wheelBarrelClearanceMm.toFixed(1)} mm (${result.wheelBarrelStatus})  |  SPOKE GAP: ${result.spokeClearanceMm.toFixed(1)} mm (${result.spokeStatus})`,
    ],
    contentWidthMm: contentW,
    contentHeightMm: contentH,
    drawContent: (doc, ox, oy, scale) => {
      // Map physical (axialX mm, radialR mm) -> PDF (x, y)
      const pt = (axialX: number, radialR: number) => ({
        x: ox + (axialX - minXMm) * scale,
        y: oy + (maxRMm - radialR) * scale,
      });

      const clY = pt(0, 0).y;
      const hubX = pt(0, 0).x;

      // 1. Axle Centerline (R = 0)
      doc.setDrawColor(100, 116, 139);
      doc.setLineWidth(0.35);
      doc.setLineDashPattern([5, 2, 1.2, 2], 0);
      doc.line(pt(minXMm, 0).x, clY, pt(maxXMm, 0).x, clY);
      doc.setLineDashPattern([], 0);

      // 2. Wheel Barrel Inner Radius reference line (top)
      const barrelY = pt(0, rBarrel).y;
      doc.setDrawColor(71, 85, 105);
      doc.setLineWidth(0.6);
      doc.setLineDashPattern([4, 2], 0);
      doc.line(pt(-spokeX, rBarrel).x, barrelY, pt(maxXMm - 4, rBarrel).x, barrelY);
      doc.setLineDashPattern([], 0);

      // 3. Wheel Spoke Rear Face reference line
      const spkX = pt(-spokeX, 0).x;
      doc.setDrawColor(217, 119, 6);
      doc.setLineWidth(0.5);
      doc.setLineDashPattern([3, 2], 0);
      doc.line(spkX, pt(-spokeX, rBarrel).y, spkX, pt(-spokeX, rHubFlange * 0.7).y);
      doc.line(spkX, pt(-spokeX, rHubFlange * 0.7).y, hubX, pt(0, rSpigot).y);
      doc.setLineDashPattern([], 0);

      // 4. Hub Mounting Face datum line (X = 0)
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.75);
      doc.line(hubX, pt(0, 0).y, hubX, pt(0, rHubFlange + 10).y);

      // 5. Billet Bell Cross-Section (Blue fill)
      const bellWallOutR = rBellIn + wallT;
      const bellPoly = [
        pt(0, rSpigot),
        pt(0, rHubFlange),
        pt(hubT, rHubFlange),
        pt(hubT, bellWallOutR),
        pt(xRotorL - rotorT, bellWallOutR),
        pt(xRotorL - rotorT, rBellOut),
        pt(xRotorL, rBellOut),
        pt(xRotorL, rBellIn),
        pt(hubT, rBellIn),
        pt(hubT, rSpigot),
      ];
      doc.setFillColor(219, 234, 254);
      doc.setDrawColor(37, 99, 235);
      doc.setLineWidth(0.45);
      drawPolygon(doc, bellPoly, 'FD');

      // 6. Rotor Friction Disc Ring (Slate fill)
      const rTopLeft = pt(xRotorL, rRotorOut);
      const rBotRight = pt(xRotorR, rRotorIn);
      doc.setFillColor(226, 232, 240);
      doc.setDrawColor(51, 65, 85);
      doc.setLineWidth(0.5);
      doc.rect(rTopLeft.x, rTopLeft.y, rBotRight.x - rTopLeft.x, rBotRight.y - rTopLeft.y, 'FD');
      // Rotor vent centerline
      doc.setDrawColor(100, 116, 139);
      doc.setLineWidth(0.25);
      doc.setLineDashPattern([2, 1.5], 0);
      doc.line(pt(zOffset, rRotorOut - 2).x, pt(zOffset, rRotorOut - 2).y, pt(zOffset, rRotorIn + 2).x, pt(zOffset, rRotorIn + 2).y);
      doc.setLineDashPattern([], 0);

      // 7. Caliper Body Envelope (Light Red fill)
      const rCalInner = Math.max(rBellOut + 2, rRotorIn - 6);
      const cTopLeft = pt(xCalOut, rCalOut);
      const cBotRight = pt(xCalIn, rCalInner);
      doc.setFillColor(254, 226, 226);
      doc.setDrawColor(220, 38, 38);
      doc.setLineWidth(0.55);
      doc.rect(cTopLeft.x, cTopLeft.y, cBotRight.x - cTopLeft.x, cBotRight.y - cTopLeft.y, 'FD');

      // 8. +3.0 mm Minimum Clearance Cut-Out Gauge Profile (Bold Dashed Red Cut Line)
      const envProfile = [
        pt(0, 0),
        pt(0, Math.min(rHubFlange, rCalInner - 2)),
        pt(xCalOut - safetyClearMm, Math.min(rHubFlange, rCalInner - 2)),
        pt(xCalOut - safetyClearMm, rCalOut + safetyClearMm),
        pt(xCalIn + safetyClearMm, rCalOut + safetyClearMm),
        pt(xCalIn + safetyClearMm, 0),
      ];
      doc.setDrawColor(220, 38, 38);
      doc.setLineWidth(0.8);
      doc.setLineDashPattern([3.5, 1.8], 0);
      drawPolyline(doc, [...envProfile, envProfile[0]]);
      doc.setLineDashPattern([], 0);

      // 9. Annotations & Dimension Labels
      const fs = Math.max(5.5, Math.min(7.5, 6.8 * scale));
      doc.setFont('courier', 'bold');
      doc.setFontSize(fs);

      doc.setTextColor(15, 23, 42);
      doc.text('HUB FACE (X=0)', hubX + 1.5, pt(0, rHubFlange + 8).y);
      doc.text('AXLE CENTERLINE (R=0) — ALIGN TO WHEEL CENTERBORE', pt(minXMm + 4, 0).x, clY + 4.5);

      doc.setTextColor(71, 85, 105);
      doc.text(
        `RIM BARREL ID Ø${barrelId}mm (R=${rBarrel.toFixed(1)})`,
        pt(-spokeX + 2, rBarrel).x,
        barrelY - 2
      );

      doc.setTextColor(180, 83, 9);
      doc.text(`SPOKE -${spokeX.toFixed(0)}mm`, spkX + 1.5, pt(-spokeX, rBarrel - 8).y);

      doc.setTextColor(185, 28, 28);
      const calLabelX = (cTopLeft.x + cBotRight.x) / 2;
      const calLabelY = (cTopLeft.y + cBotRight.y) / 2;
      doc.text(
        result.caliper.brand === 'ap-racing' ? 'AP RACING' : result.caliper.brand.toUpperCase(),
        calLabelX,
        calLabelY - 2,
        { align: 'center' }
      );
      doc.text(`R=${rCalOut.toFixed(1)}mm`, calLabelX, calLabelY + 3.5, { align: 'center' });
      doc.text(
        'CUT ON RED DASHED LINE (+3mm MIN CLEARANCE)',
        pt(xCalOut - safetyClearMm, rCalOut + safetyClearMm).x,
        pt(0, rCalOut + safetyClearMm).y - 2.2
      );

      doc.setTextColor(37, 99, 235);
      doc.text(`BELL Z=${zOffset}mm`, pt(hubT + 2, rBellIn + 8).x, pt(0, rBellIn + 8).y);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(Math.max(5.5, Math.min(7, 6.2 * scale)));
      doc.setTextColor(51, 65, 85);
      doc.text(
        'INSTRUCTIONS: 1) Verify 25mm/1" box  2) Glue to card  3) Cut along bold red dashed profile (+3mm clearance)  4) Place X=0 edge flat on wheel hub pad & R=0 on axle center.',
        pt(minXMm + 2, 0).x,
        clY + 9.5
      );
    },
  });
}

// ============================================================================
// 7. FLOATING ROTOR BOBBIN DRIVE & TAB TEMPLATE PDF (1:1 & FIT-TO-PAGE)
// ============================================================================

export function exportFloatingBobbinPDF(
  input: FloatingBobbinInput,
  result: FloatingBobbinResult,
  unit: UnitSystem,
  mode: TemplatePdfMode = '1to1'
) {
  const tabW = result.preset.driveLugWidthMm + 16;
  const tabH = result.recommendedRadialSlotLengthMm + 20;
  const gapX = tabW * 0.5;
  const bHeadD = result.preset.bobbinFlangeDiaMm;
  const tHead = 2.5;
  const tRotor = input.rotorTabThicknessMm || 6.35;
  const tBell = input.bellTabThicknessMm || 6.35;
  const secH = tHead + tRotor + tBell + 6;
  const gapY = 14;

  const contentW = Math.max(tabW * 2 + gapX, bHeadD + 20);
  const contentH = tabH + gapY + secH + 10;
  const suffix = mode === 'fit-page' ? '-fit-page' : '-1to1';

  generateTemplatePDF({
    filename: `formmetal-floating-bobbin-${result.preset.id}-${input.rotorMountPcdMm}pcd${suffix}.pdf`,
    title: 'FLOATING ROTOR BOBBIN & TAB SLOT TEMPLATE',
    unit,
    mode,
    specLines: [
      `BOBBIN: ${result.preset.name} (Ø${result.preset.bobbinDiaMm} mm)  |  ROTOR Ø${input.rotorDiaMm} mm  |  PCD Ø${input.rotorMountPcdMm} mm  |  QTY: ${input.numBobbins}`,
      `SLOT W: ${result.slotWidthToleranceMm}  |  SLOT L: ${result.slotLengthToleranceMm}  |  FLOAT: ${result.axialFloatMm} mm  |  TORQUE: ${result.recommendedTorqueNm} Nm`,
    ],
    contentWidthMm: contentW,
    contentHeightMm: contentH,
    drawContent: (doc, ox, oy, scale) => {
      const topY = oy + 8 * scale;
      const tab1Cx = ox + (tabW / 2) * scale;
      const tabCy = topY + (tabH / 2) * scale;

      // 1. Rotor tab outline
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.55);
      doc.rect(ox, topY, tabW * scale, tabH * scale, 'FD');

      // Elongated slot polygon
      const slotR = (result.preset.bobbinDiaMm / 2) * scale;
      const slotHalfTravel = ((result.recommendedRadialSlotLengthMm - result.preset.bobbinDiaMm) / 2) * scale;
      const slotPts: Array<{ x: number; y: number }> = [];
      const segs = 16;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI;
        slotPts.push({ x: tab1Cx + Math.cos(a) * slotR, y: tabCy - slotHalfTravel - Math.sin(a) * slotR });
      }
      for (let i = 0; i <= segs; i++) {
        const a = Math.PI + (i / segs) * Math.PI;
        slotPts.push({ x: tab1Cx + Math.cos(a) * slotR, y: tabCy + slotHalfTravel - Math.sin(a) * slotR });
      }
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(37, 99, 235);
      doc.setLineWidth(0.5);
      drawPolygon(doc, slotPts, 'FD');

      // 2. Bell tab reamed hole
      const tab2X = ox + (tabW + gapX) * scale;
      const tab2Cx = tab2X + (tabW / 2) * scale;
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.55);
      doc.rect(tab2X, topY, tabW * scale, tabH * scale, 'FD');

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(22, 163, 74);
      doc.setLineWidth(0.5);
      doc.circle(tab2Cx, tabCy, (result.bellHoleDiaMm / 2) * scale, 'FD');

      // 3. Bobbin side cross-section
      const secTopY = topY + (tabH + gapY) * scale;
      const secCx = ox + (contentW / 2) * scale;
      const bHeadR = (result.preset.bobbinFlangeDiaMm / 2) * scale;
      const bBodyR = (result.preset.bobbinDiaMm / 2) * scale;
      const bBoltR = (result.preset.boltDiaMm / 2) * scale;
      const hHead = tHead * scale;
      const hStack = (tRotor + tBell) * scale;

      const secPts = [
        { x: secCx - bHeadR, y: secTopY },
        { x: secCx + bHeadR, y: secTopY },
        { x: secCx + bHeadR, y: secTopY + hHead },
        { x: secCx + bBodyR, y: secTopY + hHead },
        { x: secCx + bBodyR, y: secTopY + hHead + hStack },
        { x: secCx - bBodyR, y: secTopY + hHead + hStack },
        { x: secCx - bBodyR, y: secTopY + hHead },
        { x: secCx - bHeadR, y: secTopY + hHead },
      ];
      doc.setFillColor(241, 245, 249);
      doc.setDrawColor(124, 58, 237);
      doc.setLineWidth(0.5);
      drawPolygon(doc, secPts, 'FD');

      // Central bolt bore dashed lines
      doc.setDrawColor(100, 116, 139);
      doc.setLineWidth(0.3);
      doc.setLineDashPattern([2, 1.5], 0);
      doc.line(secCx - bBoltR, secTopY, secCx - bBoltR, secTopY + hHead + hStack);
      doc.line(secCx + bBoltR, secTopY, secCx + bBoltR, secTopY + hHead + hStack);
      doc.setLineDashPattern([], 0);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(Math.max(5.5, Math.min(8, 7 * scale)));
      doc.setTextColor(15, 23, 42);
      doc.text('ROTOR SLOT', tab1Cx, topY - 2, { align: 'center' });
      doc.text('BELL HOLE', tab2Cx, topY - 2, { align: 'center' });
      doc.text('BOBBIN SECTION', secCx, secTopY - 2, { align: 'center' });
    },
  });
}

// ============================================================================
// 8. RADIAL CALIPER OFFSET ADAPTER PLATE PDF (1:1 & FIT-TO-PAGE)
// ============================================================================

export function exportRadialCaliperAdapterPDF(
  input: RadialAdapterInput,
  result: RadialAdapterResult,
  unit: UnitSystem,
  mode: TemplatePdfMode = '1to1'
) {
  const wMm = Math.max(20, result.bracketWidthMm);
  const hMm = Math.max(20, result.bracketHeightMm);
  const suffix = mode === 'fit-page' ? '-fit-page' : '-1to1';

  generateTemplatePDF({
    filename: `formmetal-radial-caliper-adapter-${result.caliper.radialCentersMm}mm${suffix}.pdf`,
    title: 'RADIAL CALIPER OFFSET ADAPTER PLATE',
    unit,
    mode,
    specLines: [
      `CALIPER: ${result.caliper.name} (${result.caliper.radialCentersMm} mm) -> KNUCKLE: ${input.knuckleLugsCentersMm} mm  |  ROTOR: Ø${input.targetRotorDiaMm} mm`,
      `RADIAL LIFT: ${result.radialLiftMm} mm  |  PLATE T: ${result.adapterThicknessMm} mm (${input.bracketMaterial.toUpperCase()})  |  FoS: ${result.safetyFactor} (${result.status})`,
    ],
    contentWidthMm: wMm,
    contentHeightMm: hMm,
    drawContent: (doc, ox, oy, scale) => {
      const cx = ox + (wMm / 2) * scale;
      const cy = oy + (hMm / 2) * scale;
      const w = wMm * scale;
      const h = hMm * scale;
      const rC = Math.min(12 * scale, w * 0.2, h * 0.2);

      // Outer chamfered/filleted contour
      const contour = [
        { x: cx - w / 2 + rC, y: cy - h / 2 },
        { x: cx + w / 2 - rC, y: cy - h / 2 },
        { x: cx + w / 2, y: cy - h / 2 + rC },
        { x: cx + w / 2, y: cy + h / 2 - rC },
        { x: cx + w / 2 - rC, y: cy + h / 2 },
        { x: cx - w / 2 + rC, y: cy + h / 2 },
        { x: cx - w / 2, y: cy + h / 2 - rC },
        { x: cx - w / 2, y: cy - h / 2 + rC },
      ];
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.6);
      doc.setLineDashPattern([], 0);
      drawPolygon(doc, contour, 'FD');

      // Caliper radial holes (top)
      const calpHalf = (result.caliper.radialCentersMm / 2) * scale;
      const calpY = cy - h / 2 + 18 * scale;
      const calpR = (result.caliper.studDiaMm / 2) * scale;

      // Knuckle holes (bottom)
      const knukHalf = ((input.knuckleLugsCentersMm || 82.55) / 2) * scale;
      const knukY = cy + h / 2 - 18 * scale;
      const knukR = ((input.knuckleBoltDiaMm || 10) / 2) * scale;

      // Lightening pocket
      const pocketWMm = Math.max(0, Math.min(result.caliper.radialCentersMm, input.knuckleLugsCentersMm) - 30);
      const pocketHMm = Math.max(0, result.bracketHeightMm - 72);
      if (pocketWMm > 15 && pocketHMm > 10) {
        const pw = pocketWMm * scale;
        const ph = pocketHMm * scale;
        const pr = Math.min(6 * scale, pw * 0.2, ph * 0.2);
        const pocket = [
          { x: cx - pw / 2 + pr, y: cy - ph / 2 },
          { x: cx + pw / 2 - pr, y: cy - ph / 2 },
          { x: cx + pw / 2, y: cy - ph / 2 + pr },
          { x: cx + pw / 2, y: cy + ph / 2 - pr },
          { x: cx + pw / 2 - pr, y: cy + ph / 2 },
          { x: cx - pw / 2 + pr, y: cy + ph / 2 },
          { x: cx - pw / 2, y: cy + ph / 2 - pr },
          { x: cx - pw / 2, y: cy - ph / 2 + pr },
        ];
        doc.setDrawColor(37, 99, 235);
        doc.setLineWidth(0.35);
        doc.setLineDashPattern([3, 1.8], 0);
        drawPolygon(doc, pocket, 'S');
        doc.setLineDashPattern([], 0);
      }

      const drawHole = (x: number, y: number, r: number, cbR?: number) => {
        if (cbR) {
          doc.setDrawColor(100, 116, 139);
          doc.setLineWidth(0.25);
          doc.setLineDashPattern([2, 1.5], 0);
          doc.circle(x, y, cbR, 'S');
          doc.setLineDashPattern([], 0);
        }
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(0.5);
        doc.circle(x, y, r, 'FD');
        const cr = Math.max(1.5, r * 0.7);
        doc.setDrawColor(220, 38, 38);
        doc.setLineWidth(0.22);
        doc.line(x - cr, y, x + cr, y);
        doc.line(x, y - cr, x, y + cr);
      };

      const cbR = input.allowCounterboreHardware
        ? (Math.max(16, (input.knuckleBoltDiaMm || 10) * 1.8) / 2) * scale
        : undefined;

      drawHole(cx - calpHalf, calpY, calpR);
      drawHole(cx + calpHalf, calpY, calpR);
      drawHole(cx - knukHalf, knukY, knukR, cbR);
      drawHole(cx + knukHalf, knukY, knukR, cbR);
    },
  });
}

// ============================================================================
// 9. BAFFLED DRY-SUMP OIL TANK & CATCH CAN TEMPLATE PDF (1:1 & FIT-TO-PAGE)
// ============================================================================

export function exportDrySumpTankPDF(
  input: DrySumpTankInput,
  result: DrySumpTankResult,
  unit: UnitSystem,
  mode: TemplatePdfMode = '1to1'
) {
  const bw = Math.max(50, result.blankSheetWidthMm);
  const bh = Math.max(60, result.blankSheetHeightMm);
  const gap = 25;
  const baffleD = result.bafflePlateOdMm;
  const capD = result.endCapDiaMm;
  const rightColW = Math.max(baffleD, capD);
  const rightColH = baffleD + gap + capD;

  const contentW = bw + gap + rightColW;
  const contentH = Math.max(bh, rightColH) + 8;
  const suffix = mode === 'fit-page' ? '-fit-page' : '-1to1';

  generateTemplatePDF({
    filename: `formmetal-${input.mode}-${result.grossVolumeLiters}L${suffix}.pdf`,
    title:
      input.mode === 'dry-sump-tank'
        ? 'BAFFLED DRY-SUMP OIL TANK — WRAPPER & BAFFLE TEMPLATE'
        : 'CRANKCASE BREATHER CATCH CAN — WRAPPER & BAFFLE TEMPLATE',
    unit,
    mode,
    specLines: [
      `SHELL BLANK: ${fmtLen(bw, unit, 1, 2)} × ${fmtLen(bh, unit, 1, 2)} (T=${fmtLen(input.wallThicknessMm, unit, 2, 3)})  |  TANK Ø${fmtLen(input.tankDiaMm, unit, 1, 2)} × H ${fmtLen(input.tankHeightMm, unit, 0, 1)}`,
      `VOLUME: ${result.grossVolumeLiters} L GROSS (${result.usableOilVolumeLiters} L USABLE)  |  BAFFLES: ${input.numBaffles}× Ø${fmtLen(baffleD, unit, 1, 2)} (CHIMNEY Ø${fmtLen(result.baffleCenterChimneyDiaMm, unit, 1, 2)})`,
      `PORTS: INLET ${input.scavengeInletAn}  |  FEED ${input.feedOutletAn}  |  VENT ${input.breatherVentAn}  |  DRY ${result.dryMassKg} kg / WET ${result.wetMassKg} kg`,
    ],
    contentWidthMm: contentW,
    contentHeightMm: contentH,
    drawContent: (doc, ox, oy, scale) => {
      // 1. Rolled shell wrapper rectangle
      const w = bw * scale;
      const h = bh * scale;
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.6);
      doc.setLineDashPattern([], 0);
      doc.rect(ox, oy, w, h, 'FD');

      // Port cutout holes on wrapper
      const ports = [
        { x: bw * 0.22, y: bh * 0.84, r: 11, label: `TANGENTIAL ${input.scavengeInletAn}` },
        { x: bw * 0.5, y: bh * 0.9, r: 9.5, label: `VENT ${input.breatherVentAn}` },
        { x: bw * 0.78, y: bh * 0.1, r: 11, label: `FEED ${input.feedOutletAn}` },
        { x: bw * 0.5, y: bh * 0.65, r: 5.5, label: 'SIGHT TOP' },
        { x: bw * 0.5, y: bh * 0.22, r: 5.5, label: 'SIGHT BOT' },
      ];
      const fs = Math.max(5.5, Math.min(7.5, 6.5 * scale));
      doc.setFont('courier', 'bold');
      doc.setFontSize(fs);

      for (const p of ports) {
        const px = ox + p.x * scale;
        const py = oy + (bh - p.y) * scale;
        const pr = p.r * scale;
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(220, 38, 38);
        doc.setLineWidth(0.45);
        doc.circle(px, py, pr, 'FD');
        const cr = Math.max(1.5, pr * 0.7);
        doc.setLineWidth(0.2);
        doc.line(px - cr, py, px + cr, py);
        doc.line(px, py - cr, px, py + cr);
        doc.setTextColor(30, 41, 59);
        doc.text(p.label, px, py - pr - 1.8, { align: 'center' });
      }

      // Baffle elevation dashed scribe lines across wrapper
      doc.setDrawColor(37, 99, 235);
      doc.setLineWidth(0.3);
      doc.setLineDashPattern([3, 2], 0);
      for (let i = 1; i <= input.numBaffles; i++) {
        const frac = 0.25 + (i / (input.numBaffles + 1)) * 0.55;
        const by = oy + (1 - frac) * h;
        doc.line(ox, by, ox + w, by);
      }
      doc.setLineDashPattern([], 0);

      // 2. De-aeration baffle plate disc (right top)
      const rightCx = ox + (bw + gap + rightColW / 2) * scale;
      const bR = (baffleD / 2) * scale;
      const bCy = oy + bR + 4 * scale;
      const cR = (result.baffleCenterChimneyDiaMm / 2) * scale;
      const holeOrbitR = (bR + cR) / 2;
      const pR = (result.bafflePerfHoleDiaMm / 2) * scale;

      doc.setFillColor(239, 246, 255);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.6);
      doc.circle(rightCx, bCy, bR, 'FD');

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(37, 99, 235);
      doc.setLineWidth(0.45);
      doc.circle(rightCx, bCy, cR, 'FD');

      for (let i = 0; i < result.bafflePerfHoleCount; i++) {
        const a = (i / result.bafflePerfHoleCount) * Math.PI * 2;
        doc.circle(rightCx + Math.cos(a) * holeOrbitR, bCy + Math.sin(a) * holeOrbitR, pR, 'FD');
      }

      doc.setTextColor(15, 23, 42);
      doc.text(`BAFFLE PLATE (×${input.numBaffles})`, rightCx, oy + 2.5, { align: 'center' });

      // 3. End cap disc (right bottom)
      const capR = (capD / 2) * scale;
      const capCy = bCy + bR + gap * scale + capR;
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.6);
      doc.circle(rightCx, capCy, capR, 'FD');
      doc.text('END CAP (×2)', rightCx, capCy + 2, { align: 'center' });
    },
  });
}
