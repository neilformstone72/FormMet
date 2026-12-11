import {
  ACadVersion,
  CadDocument,
  Color,
  DxfWriter,
  Layer,
  Line,
  LwPolyline,
  LwPolylineVertex,
  TextEntity,
  UnitsType,
  XY,
  XYZ,
} from '@node-projects/acad-ts';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from './engineeringRefMath';
import { fmtMass, fmtSpeed } from './raceRallyRefMath';
import {
  BrakeBellInput,
  BrakeBellResult,
  BrakeThermalResult,
  calculateBrakeBellsAndBrackets,
  calculateBrakeThermal,
  calculateCornerNotches,
  calculateDamperDyno,
  calculateDrySumpTank,
  calculateFloatingBobbinSpecs,
  calculatePieCutsAndMerges,
  calculateRadialCaliperAdapter,
  calculateSurgeTanks,
  CornerNotchInput,
  CornerNotchResult,
  DamperDynoResult,
  DrySumpTankInput,
  DrySumpTankResult,
  Extended2State,
  Extended2ToolId,
  FloatingBobbinInput,
  FloatingBobbinResult,
  PieCutInput,
  PieCutResult,
  RadialAdapterInput,
  RadialAdapterResult,
  SurgeTankInput,
  SurgeTankResult,
} from './raceRallyExtendedMath2';

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ============================================================================
// 1. EXPORT PIE-CUT UNWRAPPED FLAT DXF WRAPPER
// ============================================================================

export function exportPieCutDXF(input: PieCutInput, result: PieCutResult, unit: UnitSystem) {
  const doc = new CadDocument(ACadVersion.AC1015, true);
  if (doc.header) {
    doc.header.insUnits = unit === 'in' ? UnitsType.Inches : UnitsType.Millimeters;
    doc.header.measurementUnits = unit === 'in' ? 0 : 1;
    doc.header.lastSavedBy = 'FormMetal Exhaust Pie-Cut Generator';
  }

  const cutLayer = new Layer('CUT_CONTOUR');
  cutLayer.color = new Color(3); // Cyan
  doc.layers?.add(cutLayer);

  const centerLayer = new Layer('CENTERLINE');
  centerLayer.color = new Color(1); // Red
  doc.layers?.add(centerLayer);

  const textLayer = new Layer('ANNOTATIONS');
  textLayer.color = new Color(7); // White
  doc.layers?.add(textLayer);

  const scale = unit === 'in' ? 1 / 25.4 : 1;
  const s = (mm: number) => Number((mm * scale).toFixed(4));

  const seg = result.segments.find((x) => !x.isEndSegment) ?? result.segments[0];
  const halfLen = seg ? seg.centerLengthMm / 2 : 20;

  // Unrolled wrapper perimeter for 1 full pie segment
  const topPoly = new LwPolyline();
  topPoly.layer = cutLayer;
  for (const pt of result.wrapperPoints) {
    topPoly.vertices.push(new LwPolylineVertex(new XY(s(pt[0]), s(halfLen + pt[1]))));
  }
  doc.entities?.add(topPoly);

  const botPoly = new LwPolyline();
  botPoly.layer = cutLayer;
  for (const pt of result.wrapperPoints) {
    botPoly.vertices.push(new LwPolylineVertex(new XY(s(pt[0]), s(-halfLen - pt[1]))));
  }
  doc.entities?.add(botPoly);

  // Left & right edge lines
  const leftEdge = new Line(
    new XYZ(0, s(-halfLen - result.wrapperPoints[0][1]), 0),
    new XYZ(0, s(halfLen + result.wrapperPoints[0][1]), 0)
  );
  leftEdge.layer = cutLayer;
  doc.entities?.add(leftEdge);

  const lastIdx = result.wrapperPoints.length - 1;
  const cX = s(result.circumferenceMm);
  const rightEdge = new Line(
    new XYZ(cX, s(-halfLen - result.wrapperPoints[lastIdx][1]), 0),
    new XYZ(cX, s(halfLen + result.wrapperPoints[lastIdx][1]), 0)
  );
  rightEdge.layer = cutLayer;
  doc.entities?.add(rightEdge);

  // Center seam line
  const ctrLine = new Line(new XYZ(0, 0, 0), new XYZ(cX, 0, 0));
  ctrLine.layer = centerLayer;
  doc.entities?.add(ctrLine);

  // Text Entity
  const title = new TextEntity(
    `PIE-CUT WRAPPER: Ø${fmtLen(input.tubeOdMm, unit, 1, 2)} · ANGLE ${result.cutAnglePerSegmentDeg.toFixed(1)}° · CLR ${fmtLen(input.bendRadiusClrMm, unit, 1, 2)} (${input.numCuts} CUTS)`
  );
  title.insertPoint = new XYZ(0, s(halfLen * 2 + 10), 0);
  title.height = Math.max(s(3.5), s(input.tubeOdMm * 0.05));
  title.layer = textLayer;
  doc.entities?.add(title);

  const chunks: string[] = [];
  DxfWriter.writeToStream({ write(c: string) { chunks.push(c); } }, doc, false);
  triggerDownload(
    `formmetal-piecut-${Math.round(input.tubeOdMm)}mm-${input.numCuts}cuts.dxf`,
    chunks.join(''),
    'application/dxf;charset=utf-8'
  );
}

// ============================================================================
// 1B. EXPORT EXHAUST MERGE COLLECTOR MITER WRAP DXF
// ============================================================================

export function exportMergeCollectorDXF(input: PieCutInput, result: PieCutResult, unit: UnitSystem) {
  const mc = result.mergeCollector;
  const doc = new CadDocument(ACadVersion.AC1015, true);
  if (doc.header) {
    doc.header.insUnits = unit === 'in' ? UnitsType.Inches : UnitsType.Millimeters;
    doc.header.measurementUnits = unit === 'in' ? 0 : 1;
    doc.header.lastSavedBy = 'FormMetal Exhaust Merge Collector Generator';
  }

  const cutLayer = new Layer('CUT_CONTOUR');
  cutLayer.color = new Color(3); // Cyan
  doc.layers?.add(cutLayer);

  const refLayer = new Layer('REFERENCE_LINES');
  refLayer.color = new Color(1); // Red
  doc.layers?.add(refLayer);

  const textLayer = new Layer('ANNOTATIONS');
  textLayer.color = new Color(7);
  doc.layers?.add(textLayer);

  const scale = unit === 'in' ? 1 / 25.4 : 1;
  const s = (mm: number) => Number((mm * scale).toFixed(4));

  const circ = mc.primaryCircumferenceMm;
  const maxH = mc.collarHeightMm + mc.mergeCutBackMaxMm;

  // Closed wrap contour: top square collar at y=maxH down to merge miter cut curve y = maxH - yCut
  const poly = new LwPolyline();
  poly.layer = cutLayer;
  poly.isClosed = true;
  poly.vertices.push(new LwPolylineVertex(new XY(0, s(maxH))));
  poly.vertices.push(new LwPolylineVertex(new XY(s(circ), s(maxH))));
  for (let i = mc.mergeWrapPoints.length - 1; i >= 0; i--) {
    const [x, yCut] = mc.mergeWrapPoints[i];
    poly.vertices.push(new LwPolylineVertex(new XY(s(x), s(maxH - yCut))));
  }
  doc.entities?.add(poly);

  // Quarter reference lines (0° Inner Apex, 90°, 180° Outer Spine, 270°)
  for (const frac of [0.25, 0.5, 0.75]) {
    const lx = s(circ * frac);
    const l = new Line(new XYZ(lx, 0, 0), new XYZ(lx, s(maxH), 0));
    l.layer = refLayer;
    doc.entities?.add(l);
  }

  const label = new TextEntity(
    `MERGE COLLECTOR ${mc.layout.toUpperCase()} (${mc.pipesPerMerge}-PIPE) | PRIMARY OD ${fmtLen(mc.primaryOdMm, unit, 1, 2)} | HALF-ANGLE ${mc.mergeHalfAngleDeg}° | CHOKE ID ${fmtLen(mc.chokeIdMm, unit, 1, 2)}`
  );
  label.insertPoint = new XYZ(0, s(maxH + 8), 0);
  label.height = Math.max(s(3.2), s(mc.primaryOdMm * 0.08));
  label.layer = textLayer;
  doc.entities?.add(label);

  const chunks: string[] = [];
  DxfWriter.writeToStream({ write(c: string) { chunks.push(c); } }, doc, false);
  triggerDownload(
    `formmetal-merge-collector-${mc.layout}-${Math.round(mc.primaryOdMm)}mm.dxf`,
    chunks.join(''),
    'application/dxf;charset=utf-8'
  );
}

// ============================================================================
// 2. EXPORT CORNER NOTCH TRAY FLAT BLANK DXF
// ============================================================================

export function exportCornerNotchPanDXF(input: CornerNotchInput, result: CornerNotchResult, unit: UnitSystem) {
  const doc = new CadDocument(ACadVersion.AC1015, true);
  if (doc.header) {
    doc.header.insUnits = unit === 'in' ? UnitsType.Inches : UnitsType.Millimeters;
    doc.header.measurementUnits = unit === 'in' ? 0 : 1;
    doc.header.lastSavedBy = 'FormMetal Corner Notch Pan Blank';
  }

  const cutLayer = new Layer('CUT_CONTOUR');
  cutLayer.color = new Color(3);
  doc.layers?.add(cutLayer);

  const bendLayer = new Layer('BEND_LINES');
  bendLayer.color = new Color(1); // Red dashed
  doc.layers?.add(bendLayer);

  const textLayer = new Layer('ANNOTATIONS');
  textLayer.color = new Color(7);
  doc.layers?.add(textLayer);

  const scale = unit === 'in' ? 1 / 25.4 : 1;
  const s = (mm: number) => Number((mm * scale).toFixed(4));

  // Outer cutting contour
  const poly = new LwPolyline();
  poly.layer = cutLayer;
  poly.isClosed = true;
  for (const pt of result.contourVertices) {
    poly.vertices.push(new LwPolylineVertex(new XY(s(pt[0]), s(pt[1]))));
  }
  doc.entities?.add(poly);

  // Bend lines
  for (const b of result.bendLines) {
    const l = new Line(new XYZ(s(b.x1), s(b.y1), 0), new XYZ(s(b.x2), s(b.y2), 0));
    l.layer = bendLayer;
    doc.entities?.add(l);
  }

  // Annotation
  const desc = new TextEntity(
    `TRAY FLAT BLANK: ${fmtLen(input.boxLengthMm, unit, 0, 1)} × ${fmtLen(input.boxWidthMm, unit, 0, 1)} × H ${fmtLen(input.flangeHeightMm, unit, 0, 1)} (T=${fmtLen(input.sheetThicknessMm, unit, 2, 3)})`
  );
  desc.insertPoint = new XYZ(s(result.bendLineX1Mm + 10), s(result.bendLineY1Mm + 15), 0);
  desc.height = Math.max(s(3.5), s(result.flatBlankWidthMm * 0.025));
  desc.layer = textLayer;
  doc.entities?.add(desc);

  const chunks: string[] = [];
  DxfWriter.writeToStream({ write(c: string) { chunks.push(c); } }, doc, false);
  triggerDownload(
    `formmetal-tray-${Math.round(input.boxLengthMm)}x${Math.round(input.boxWidthMm)}mm.dxf`,
    chunks.join(''),
    'application/dxf;charset=utf-8'
  );
}

// ============================================================================
// 3. EXPORT SURGE TANK WRAPPER DXF
// ============================================================================

export function exportSurgeTankDXF(input: SurgeTankInput, result: SurgeTankResult, unit: UnitSystem) {
  const doc = new CadDocument(ACadVersion.AC1015, true);
  if (doc.header) {
    doc.header.insUnits = unit === 'in' ? UnitsType.Inches : UnitsType.Millimeters;
    doc.header.measurementUnits = unit === 'in' ? 0 : 1;
    doc.header.lastSavedBy = 'FormMetal Surge Tank Sizer';
  }

  const cutLayer = new Layer('CUT_CONTOUR');
  cutLayer.color = new Color(3);
  doc.layers?.add(cutLayer);

  const portLayer = new Layer('PORT_CUTS');
  portLayer.color = new Color(1);
  doc.layers?.add(portLayer);

  const textLayer = new Layer('ANNOTATIONS');
  textLayer.color = new Color(7);
  doc.layers?.add(textLayer);

  const scale = unit === 'in' ? 1 / 25.4 : 1;
  const s = (mm: number) => Number((mm * scale).toFixed(4));

  const bw = s(result.blankSheetWidthMm);
  const bh = s(result.blankSheetHeightMm);

  // Rectangle outer sheet
  const poly = new LwPolyline();
  poly.layer = cutLayer;
  poly.isClosed = true;
  poly.vertices.push(new LwPolylineVertex(new XY(0, 0)));
  poly.vertices.push(new LwPolylineVertex(new XY(bw, 0)));
  poly.vertices.push(new LwPolylineVertex(new XY(bw, bh)));
  poly.vertices.push(new LwPolylineVertex(new XY(0, bh)));
  doc.entities?.add(poly);

  // Draw 3 port hole cutouts (Feed, Return, Vent)
  const addCircle = (cx: number, cy: number, r: number) => {
    const cPoly = new LwPolyline();
    cPoly.layer = portLayer;
    cPoly.isClosed = true;
    const segs = 32;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      cPoly.vertices.push(new LwPolylineVertex(new XY(cx + Math.cos(a) * r, cy + Math.sin(a) * r)));
    }
    doc.entities?.add(cPoly);
  };

  const portR = s(8); // approx 16mm hole for AN-8 bung
  addCircle(bw * 0.25, bh * 0.18, portR);
  addCircle(bw * 0.50, bh * 0.82, portR);
  addCircle(bw * 0.75, bh * 0.50, portR);

  const desc = new TextEntity(
    `SURGE TANK WRAPPER: ${result.usableVolumeLiters}L USABLE (${result.fullThrottleBufferSeconds}s WOT BUFFER @ ${input.engineHp} HP)`
  );
  desc.insertPoint = new XYZ(bw * 0.1, bh * 0.92, 0);
  desc.height = Math.max(s(3.5), s(result.blankSheetHeightMm * 0.03));
  desc.layer = textLayer;
  doc.entities?.add(desc);

  const chunks: string[] = [];
  DxfWriter.writeToStream({ write(c: string) { chunks.push(c); } }, doc, false);
  triggerDownload(
    `formmetal-surgetank-${result.usableVolumeLiters}L.dxf`,
    chunks.join(''),
    'application/dxf;charset=utf-8'
  );
}

// ============================================================================
// 4. EXPORT WILWOOD BRAKE BELL & CALIPER BRACKET DXF
// ============================================================================

export function exportBrakeBellAndBracketDXF(input: BrakeBellInput, result: BrakeBellResult, unit: UnitSystem) {
  const doc = new CadDocument(ACadVersion.AC1015, true);
  if (doc.header) {
    doc.header.insUnits = unit === 'in' ? UnitsType.Inches : UnitsType.Millimeters;
    doc.header.measurementUnits = unit === 'in' ? 0 : 1;
    doc.header.lastSavedBy = 'FormMetal Wilwood Brake Bell & Bracket Designer';
  }

  const bellLayer = new Layer('BRAKE_BELL_FACE');
  bellLayer.color = new Color(3); // Cyan
  doc.layers?.add(bellLayer);

  const holesLayer = new Layer('BOLT_HOLES');
  holesLayer.color = new Color(1); // Red
  doc.layers?.add(holesLayer);

  const bracketLayer = new Layer('CALIPER_BRACKET');
  bracketLayer.color = new Color(2); // Yellow
  doc.layers?.add(bracketLayer);

  const textLayer = new Layer('ANNOTATIONS');
  textLayer.color = new Color(7); // White
  doc.layers?.add(textLayer);

  const scale = unit === 'in' ? 1 / 25.4 : 1;
  const s = (mm: number) => Number((mm * scale).toFixed(4));

  const addCircle = (cx: number, cy: number, r: number, layer: Layer, segs = 36) => {
    const cPoly = new LwPolyline();
    cPoly.layer = layer;
    cPoly.isClosed = true;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      cPoly.vertices.push(new LwPolylineVertex(new XY(cx + Math.cos(a) * r, cy + Math.sin(a) * r)));
    }
    doc.entities?.add(cPoly);
  };

  // Center at (0, 0)
  const bellR = s(result.bellOutsideDiaMm / 2);
  const spigotR = s(input.hubSpigotDiaMm / 2);
  const hubPcdR = s(input.hubPcdMm / 2);
  const rotorPcdR = s(result.rotor.boltPcdMm / 2);
  const studHoleR = s((input.hubStudHoleDiaMm || 12.5) / 2);
  const rotorHoleR = s(result.rotor.boltHoleDiaMm / 2);

  // 1. Bell Face Profile
  addCircle(0, 0, bellR, bellLayer, 64);
  addCircle(0, 0, spigotR, bellLayer, 48);

  // Hub Stud Holes
  const nStuds = Math.max(3, input.hubNumStuds || 4);
  for (let i = 0; i < nStuds; i++) {
    const a = (i / nStuds) * Math.PI * 2;
    addCircle(Math.cos(a) * hubPcdR, Math.sin(a) * hubPcdR, studHoleR, holesLayer, 24);
  }

  // Rotor Mounting Holes
  const nRotorBolts = result.rotor.numBolts;
  for (let i = 0; i < nRotorBolts; i++) {
    const a = (i / nRotorBolts) * Math.PI * 2 + Math.PI / nRotorBolts; // offset from studs
    addCircle(Math.cos(a) * rotorPcdR, Math.sin(a) * rotorPcdR, rotorHoleR, holesLayer, 24);
  }

  // 2. Caliper Bracket 2D Outline (drawn to the right of the bell)
  const brkX = bellR * 1.5;
  const brkY = 0;
  const brkWidth = s(result.bracketCaliperCentersMm + 45);
  const brkHeight = s(result.bracketRadialHeightMm + 40);

  const brkPoly = new LwPolyline();
  brkPoly.layer = bracketLayer;
  brkPoly.isClosed = true;
  brkPoly.vertices.push(new LwPolylineVertex(new XY(brkX - brkWidth / 2, brkY - brkHeight / 2)));
  brkPoly.vertices.push(new LwPolylineVertex(new XY(brkX + brkWidth / 2, brkY - brkHeight / 2)));
  brkPoly.vertices.push(new LwPolylineVertex(new XY(brkX + brkWidth / 2, brkY + brkHeight / 2)));
  brkPoly.vertices.push(new LwPolylineVertex(new XY(brkX - brkWidth / 2, brkY + brkHeight / 2)));
  doc.entities?.add(brkPoly);

  // Caliper Mounting Holes on Bracket
  const calpHalf = s(result.bracketCaliperCentersMm / 2);
  const calpY = brkY + brkHeight / 2 - s(18);
  addCircle(brkX - calpHalf, calpY, s(result.caliper.mountBoltDiaMm / 2), holesLayer, 24);
  addCircle(brkX + calpHalf, calpY, s(result.caliper.mountBoltDiaMm / 2), holesLayer, 24);

  // Knuckle Mounting Holes on Bracket
  const knukHalf = s(result.bracketKnuckleCentersMm / 2);
  const knukY = brkY - brkHeight / 2 + s(18);
  addCircle(brkX - knukHalf, knukY, s((input.knuckleBoltDiaMm || 10) / 2), holesLayer, 24);
  addCircle(brkX + knukHalf, knukY, s((input.knuckleBoltDiaMm || 10) / 2), holesLayer, 24);

  // Annotations
  const text1 = new TextEntity(
    `FORMMETAL WILWOOD BELL: ${result.rotor.name} ON HUB PCD ${input.hubPcdMm}mm (Z-OFFSET ${input.rotorCenterOffsetFromHubMm}mm)`
  );
  text1.insertPoint = new XYZ(-bellR, -bellR * 1.25, 0);
  text1.height = Math.max(s(4), bellR * 0.05);
  text1.layer = textLayer;
  doc.entities?.add(text1);

  const text2 = new TextEntity(
    `CALIPER BRACKET: ${result.caliper.name} TO UPRIGHT (${result.bracketKnuckleCentersMm}mm CENTERS)`
  );
  text2.insertPoint = new XYZ(brkX - brkWidth / 2, -brkHeight * 0.8, 0);
  text2.height = Math.max(s(3.5), brkHeight * 0.05);
  text2.layer = textLayer;
  doc.entities?.add(text2);

  const chunks: string[] = [];
  DxfWriter.writeToStream({ write(c: string) { chunks.push(c); } }, doc, false);
  triggerDownload(
    `formmetal-wilwood-bell-${Math.round(result.rotor.diaMm)}mm-bracket.dxf`,
    chunks.join(''),
    'application/dxf;charset=utf-8'
  );
}

// ============================================================================
// 4B. EXPORT FLOATING BOBBIN DRIVE & TAB CNC DXF
// ============================================================================

export function exportFloatingBobbinDXF(
  input: FloatingBobbinInput,
  result: FloatingBobbinResult,
  unit: UnitSystem
) {
  const doc = new CadDocument(ACadVersion.AC1015, true);
  if (doc.header) {
    doc.header.insUnits = unit === 'in' ? UnitsType.Inches : UnitsType.Millimeters;
    doc.header.measurementUnits = unit === 'in' ? 0 : 1;
    doc.header.lastSavedBy = 'FormMetal Floating Rotor Bobbin Specifier';
  }

  const slotLayer = new Layer('ROTOR_SLOT');
  slotLayer.color = new Color(4); // Cyan
  doc.layers?.add(slotLayer);

  const bellLayer = new Layer('BELL_HOLE');
  bellLayer.color = new Color(3); // Green
  doc.layers?.add(bellLayer);

  const sectionLayer = new Layer('BOBBIN_SECTION');
  sectionLayer.color = new Color(6); // Magenta
  doc.layers?.add(sectionLayer);

  const textLayer = new Layer('ANNOTATIONS');
  textLayer.color = new Color(7); // White
  doc.layers?.add(textLayer);

  const scale = unit === 'in' ? 1 / 25.4 : 1;
  const s = (mm: number) => Number((mm * scale).toFixed(4));

  const addCircle = (cx: number, cy: number, r: number, layer: Layer, segs = 32) => {
    const cPoly = new LwPolyline();
    cPoly.layer = layer;
    cPoly.isClosed = true;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      cPoly.vertices.push(new LwPolylineVertex(new XY(cx + Math.cos(a) * r, cy + Math.sin(a) * r)));
    }
    doc.entities?.add(cPoly);
  };

  // 1. Rotor Tab with Elongated Radial Slot (Drawn centered at X=0, Y=0)
  const tabW = s(result.preset.driveLugWidthMm + 16);
  const tabH = s(result.recommendedRadialSlotLengthMm + 20);

  const tabOutline = new LwPolyline();
  tabOutline.layer = slotLayer;
  tabOutline.isClosed = true;
  tabOutline.vertices.push(new LwPolylineVertex(new XY(-tabW / 2, -tabH / 2)));
  tabOutline.vertices.push(new LwPolylineVertex(new XY(tabW / 2, -tabH / 2)));
  tabOutline.vertices.push(new LwPolylineVertex(new XY(tabW / 2, tabH / 2)));
  tabOutline.vertices.push(new LwPolylineVertex(new XY(-tabW / 2, tabH / 2)));
  doc.entities?.add(tabOutline);

  // Elongated Slot (caps at top and bottom, straight edges left and right)
  const slotW = s(result.preset.bobbinDiaMm);
  const slotR = slotW / 2;
  const slotHalfTravel = s((result.recommendedRadialSlotLengthMm - result.preset.bobbinDiaMm) / 2);

  const slotPoly = new LwPolyline();
  slotPoly.layer = slotLayer;
  slotPoly.isClosed = true;
  // Top semicircle
  const segs = 16;
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI;
    slotPoly.vertices.push(new LwPolylineVertex(new XY(Math.cos(a) * slotR, slotHalfTravel + Math.sin(a) * slotR)));
  }
  // Bottom semicircle
  for (let i = 0; i <= segs; i++) {
    const a = Math.PI + (i / segs) * Math.PI;
    slotPoly.vertices.push(new LwPolylineVertex(new XY(Math.cos(a) * slotR, -slotHalfTravel + Math.sin(a) * slotR)));
  }
  doc.entities?.add(slotPoly);

  // 2. Bell Tab Round Reamed Hole (Drawn to the right at X = tabW * 1.5)
  const bellX = tabW * 1.5;
  const bellOutline = new LwPolyline();
  bellOutline.layer = bellLayer;
  bellOutline.isClosed = true;
  bellOutline.vertices.push(new LwPolylineVertex(new XY(bellX - tabW / 2, -tabH / 2)));
  bellOutline.vertices.push(new LwPolylineVertex(new XY(bellX + tabW / 2, -tabH / 2)));
  bellOutline.vertices.push(new LwPolylineVertex(new XY(bellX + tabW / 2, tabH / 2)));
  bellOutline.vertices.push(new LwPolylineVertex(new XY(bellX - tabW / 2, tabH / 2)));
  doc.entities?.add(bellOutline);

  addCircle(bellX, 0, s(result.bellHoleDiaMm / 2), bellLayer, 36);

  // 3. Bobbin Side Cross-Section Elevation (Drawn below)
  const secY = -tabH * 1.2;
  const bHeadR = s(result.preset.bobbinFlangeDiaMm / 2);
  const bBodyR = s(result.preset.bobbinDiaMm / 2);
  const bBoltR = s(result.preset.boltDiaMm / 2);
  const tRotor = s(input.rotorTabThicknessMm || 6.35);
  const tBell = s(input.bellTabThicknessMm || 6.35);
  const tHead = s(2.5);

  const bobbinSecPoly = new LwPolyline();
  bobbinSecPoly.layer = sectionLayer;
  bobbinSecPoly.isClosed = true;
  bobbinSecPoly.vertices.push(new LwPolylineVertex(new XY(-bHeadR, secY)));
  bobbinSecPoly.vertices.push(new LwPolylineVertex(new XY(bHeadR, secY)));
  bobbinSecPoly.vertices.push(new LwPolylineVertex(new XY(bHeadR, secY - tHead)));
  bobbinSecPoly.vertices.push(new LwPolylineVertex(new XY(bBodyR, secY - tHead)));
  bobbinSecPoly.vertices.push(new LwPolylineVertex(new XY(bBodyR, secY - tHead - tRotor - tBell)));
  bobbinSecPoly.vertices.push(new LwPolylineVertex(new XY(-bBodyR, secY - tHead - tRotor - tBell)));
  bobbinSecPoly.vertices.push(new LwPolylineVertex(new XY(-bBodyR, secY - tHead)));
  bobbinSecPoly.vertices.push(new LwPolylineVertex(new XY(-bHeadR, secY - tHead)));
  doc.entities?.add(bobbinSecPoly);

  // Central bolt hole in bobbin
  const boltLineLeft = new Line(new XYZ(-bBoltR, secY, 0), new XYZ(-bBoltR, secY - tHead - tRotor - tBell - s(4), 0));
  boltLineLeft.layer = sectionLayer;
  doc.entities?.add(boltLineLeft);
  const boltLineRight = new Line(new XYZ(bBoltR, secY, 0), new XYZ(bBoltR, secY - tHead - tRotor - tBell - s(4), 0));
  boltLineRight.layer = sectionLayer;
  doc.entities?.add(boltLineRight);

  // Text Annotations
  const textTitle = new TextEntity(
    `FORMMETAL FLOATING BOBBIN: ${result.preset.name} · DISC Ø${input.rotorDiaMm}mm (PCD Ø${input.rotorMountPcdMm}mm)`
  );
  textTitle.insertPoint = new XYZ(-tabW / 2, tabH / 2 + s(6), 0);
  textTitle.height = Math.max(s(3.5), tabH * 0.08);
  textTitle.layer = textLayer;
  doc.entities?.add(textTitle);

  const textSpecs = new TextEntity(
    `ROTOR TAB SLOT: Width ${result.slotWidthToleranceMm} · Length ${result.slotLengthToleranceMm} · Radial Travel ${result.rotorSlotClearanceMm}mm`
  );
  textSpecs.insertPoint = new XYZ(-tabW / 2, tabH / 2 + s(1), 0);
  textSpecs.height = Math.max(s(2.8), tabH * 0.06);
  textSpecs.layer = textLayer;
  doc.entities?.add(textSpecs);

  const textTorque = new TextEntity(
    `FASTENER TORQUE: ${result.recommendedTorqueNm} Nm (${result.recommendedHardware})`
  );
  textTorque.insertPoint = new XYZ(-tabW / 2, secY - tHead - tRotor - tBell - s(8), 0);
  textTorque.height = Math.max(s(2.8), tabH * 0.06);
  textTorque.layer = textLayer;
  doc.entities?.add(textTorque);

  const chunks: string[] = [];
  DxfWriter.writeToStream({ write(c: string) { chunks.push(c); } }, doc, false);
  triggerDownload(
    `formmetal-floating-bobbin-${result.preset.id}-${input.rotorMountPcdMm}pcd.dxf`,
    chunks.join(''),
    'application/dxf;charset=utf-8'
  );
}

// ============================================================================
// 4C. EXPORT RADIAL CALIPER OFFSET ADAPTER PLATE CNC DXF
// ============================================================================

export function exportRadialCaliperAdapterDXF(
  input: RadialAdapterInput,
  result: RadialAdapterResult,
  unit: UnitSystem
) {
  const doc = new CadDocument(ACadVersion.AC1015, true);
  if (doc.header) {
    doc.header.insUnits = unit === 'in' ? UnitsType.Inches : UnitsType.Millimeters;
    doc.header.measurementUnits = unit === 'in' ? 0 : 1;
    doc.header.lastSavedBy = 'FormMetal Radial Caliper Adapter Designer';
  }

  const contourLayer = new Layer('BRACKET_CONTOUR');
  contourLayer.color = new Color(4); // Cyan
  doc.layers?.add(contourLayer);

  const holesLayer = new Layer('MOUNTING_HOLES');
  holesLayer.color = new Color(3); // Green
  doc.layers?.add(holesLayer);

  const pocketLayer = new Layer('LIGHTENING_POCKET');
  pocketLayer.color = new Color(2); // Yellow
  doc.layers?.add(pocketLayer);

  const textLayer = new Layer('ANNOTATIONS');
  textLayer.color = new Color(7); // White
  doc.layers?.add(textLayer);

  const scale = unit === 'in' ? 1 / 25.4 : 1;
  const s = (mm: number) => Number((mm * scale).toFixed(4));

  const addCircle = (cx: number, cy: number, r: number, layer: Layer, segs = 36) => {
    const cPoly = new LwPolyline();
    cPoly.layer = layer;
    cPoly.isClosed = true;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      cPoly.vertices.push(new LwPolylineVertex(new XY(cx + Math.cos(a) * r, cy + Math.sin(a) * r)));
    }
    doc.entities?.add(cPoly);
  };

  const w = s(result.bracketWidthMm);
  const h = s(result.bracketHeightMm);
  const rCorner = s(12);

  // Outer CNC bracket contour with corner fillets
  const contourPoly = new LwPolyline();
  contourPoly.layer = contourLayer;
  contourPoly.isClosed = true;
  contourPoly.vertices.push(new LwPolylineVertex(new XY(-w / 2 + rCorner, -h / 2)));
  contourPoly.vertices.push(new LwPolylineVertex(new XY(w / 2 - rCorner, -h / 2)));
  contourPoly.vertices.push(new LwPolylineVertex(new XY(w / 2, -h / 2 + rCorner)));
  contourPoly.vertices.push(new LwPolylineVertex(new XY(w / 2, h / 2 - rCorner)));
  contourPoly.vertices.push(new LwPolylineVertex(new XY(w / 2 - rCorner, h / 2)));
  contourPoly.vertices.push(new LwPolylineVertex(new XY(-w / 2 + rCorner, h / 2)));
  contourPoly.vertices.push(new LwPolylineVertex(new XY(-w / 2, h / 2 - rCorner)));
  contourPoly.vertices.push(new LwPolylineVertex(new XY(-w / 2, -h / 2 + rCorner)));
  doc.entities?.add(contourPoly);

  // Caliper Radial Mounting Holes (top edge)
  const calpHalf = s(result.caliper.radialCentersMm / 2);
  const calpY = h / 2 - s(18);
  addCircle(-calpHalf, calpY, s(result.caliper.studDiaMm / 2), holesLayer, 32);
  addCircle(calpHalf, calpY, s(result.caliper.studDiaMm / 2), holesLayer, 32);

  // Knuckle Mounting Holes (bottom edge)
  const knukHalf = s((input.knuckleLugsCentersMm || 82.55) / 2);
  const knukY = -h / 2 + s(18);
  const dKnukHole = s((input.knuckleBoltDiaMm || 10) / 2);
  addCircle(-knukHalf, knukY, dKnukHole, holesLayer, 32);
  addCircle(knukHalf, knukY, dKnukHole, holesLayer, 32);

  // Counterbore circles for DIN 912 socket cap screws if enabled
  if (input.allowCounterboreHardware) {
    const cbRadius = s(Math.max(16, (input.knuckleBoltDiaMm || 10) * 1.8) / 2);
    addCircle(-knukHalf, knukY, cbRadius, holesLayer, 32);
    addCircle(knukHalf, knukY, cbRadius, holesLayer, 32);
  }

  // Central Lightening Pocket
  const pocketW = s(Math.max(20, Math.min(result.caliper.radialCentersMm, input.knuckleLugsCentersMm) - 30));
  const pocketH = s(Math.max(15, Math.abs(calpY - knukY) - 36));
  if (pocketW > s(15) && pocketH > s(10)) {
    const pocketPoly = new LwPolyline();
    pocketPoly.layer = pocketLayer;
    pocketPoly.isClosed = true;
    const pR = s(6);
    pocketPoly.vertices.push(new LwPolylineVertex(new XY(-pocketW / 2 + pR, -pocketH / 2)));
    pocketPoly.vertices.push(new LwPolylineVertex(new XY(pocketW / 2 - pR, -pocketH / 2)));
    pocketPoly.vertices.push(new LwPolylineVertex(new XY(pocketW / 2, -pocketH / 2 + pR)));
    pocketPoly.vertices.push(new LwPolylineVertex(new XY(pocketW / 2, pocketH / 2 - pR)));
    pocketPoly.vertices.push(new LwPolylineVertex(new XY(pocketW / 2 - pR, pocketH / 2)));
    pocketPoly.vertices.push(new LwPolylineVertex(new XY(-pocketW / 2 + pR, pocketH / 2)));
    pocketPoly.vertices.push(new LwPolylineVertex(new XY(-pocketW / 2, pocketH / 2 - pR)));
    pocketPoly.vertices.push(new LwPolylineVertex(new XY(-pocketW / 2, -pocketH / 2 + pR)));
    doc.entities?.add(pocketPoly);
  }

  // Annotations
  const text1 = new TextEntity(
    `FORMMETAL RADIAL CALIPER ADAPTER: ${result.caliper.name} (${result.caliper.radialCentersMm}mm) TO KNUCKLE (${input.knuckleLugsCentersMm}mm)`
  );
  text1.insertPoint = new XYZ(-w / 2, h / 2 + s(6), 0);
  text1.height = Math.max(s(3.5), h * 0.05);
  text1.layer = textLayer;
  doc.entities?.add(text1);

  const text2 = new TextEntity(
    `RADIAL LIFT: ${result.radialLiftMm}mm · THICKNESS: ${result.adapterThicknessMm}mm (${input.bracketMaterial.toUpperCase()}) · FoS: ${result.safetyFactor}`
  );
  text2.insertPoint = new XYZ(-w / 2, -h / 2 - s(6), 0);
  text2.height = Math.max(s(3.0), h * 0.045);
  text2.layer = textLayer;
  doc.entities?.add(text2);

  const chunks: string[] = [];
  DxfWriter.writeToStream({ write(c: string) { chunks.push(c); } }, doc, false);
  triggerDownload(
    `formmetal-radial-caliper-adapter-${result.caliper.radialCentersMm}mm.dxf`,
    chunks.join(''),
    'application/dxf;charset=utf-8'
  );
}

// ============================================================================
// 5. EXTENDED 2 CSV EXPORTER
// ============================================================================

export function exportExtended2TableCSV(activeTool: Extended2ToolId, state: Extended2State, unit: UnitSystem) {
  const lines: string[] = [];
  let filename = `formmetal-${activeTool}.csv`;

  if (activeTool === 'pie-cuts-merges') {
    const r = calculatePieCutsAndMerges(state.pieCuts);
    filename = `formmetal-piecuts-${Math.round(state.pieCuts.tubeOdMm)}mm.csv`;
    lines.push('# FormMetal Exhaust Pie-Cut & Merge Collector Sizer');
    lines.push('Parameter,Value,Unit');
    lines.push(`Tube_OD,"${fmtLen(state.pieCuts.tubeOdMm, unit, 1, 2)}",${unit}`);
    lines.push(`Wall_Thickness,"${fmtLen(state.pieCuts.wallThicknessMm, unit, 2, 3)}",${unit}`);
    lines.push(`Bend_Angle,"${state.pieCuts.totalBendAngleDeg}",deg`);
    lines.push(`Bend_Radius_CLR,"${fmtLen(state.pieCuts.bendRadiusClrMm, unit, 1, 2)}",${unit}`);
    lines.push(`Number_of_Cuts,"${state.pieCuts.numCuts}",count`);
    lines.push(`Miter_Half_Angle,"${r.miterHalfAngleDeg.toFixed(2)}",deg`);
    lines.push(`Cut_Angle_Per_Segment,"${r.cutAnglePerSegmentDeg.toFixed(2)}",deg`);
    lines.push(`Total_Segments,"${r.totalSegments}",count`);
    lines.push(`Circumference,"${fmtLen(r.circumferenceMm, unit, 1, 2)}",${unit}`);
    lines.push(`Total_Part_Weight,"${fmtMass(r.totalWeightKg, unit, 2)}",${unit === 'in' ? 'lb' : 'kg'}`);
    lines.push('');
    lines.push('Segment_Index,Is_End_Half,Angle_Deg,Center_Length,Inside_Length,Outside_Length');
    for (const seg of r.segments) {
      lines.push([seg.segmentIndex, seg.isEndSegment ? 'Yes' : 'No', seg.angleDeg.toFixed(2), fmtLen(seg.centerLengthMm, unit, 1, 2), fmtLen(seg.insideLengthMm, unit, 1, 2), fmtLen(seg.outsideLengthMm, unit, 1, 2)].join(','));
    }
  } else if (activeTool === 'corner-notches') {
    const r = calculateCornerNotches(state.cornerNotches);
    filename = `formmetal-corner-notches-${Math.round(state.cornerNotches.boxLengthMm)}x${Math.round(state.cornerNotches.boxWidthMm)}mm.csv`;
    lines.push('# FormMetal Corner Notches & Folded Tray Blank Generator');
    lines.push('Parameter,Value,Unit');
    lines.push(`Inside_Box_Length,"${fmtLen(state.cornerNotches.boxLengthMm, unit, 1, 2)}",${unit}`);
    lines.push(`Inside_Box_Width,"${fmtLen(state.cornerNotches.boxWidthMm, unit, 1, 2)}",${unit}`);
    lines.push(`Flange_Height,"${fmtLen(state.cornerNotches.flangeHeightMm, unit, 1, 2)}",${unit}`);
    lines.push(`Sheet_Thickness,"${fmtLen(state.cornerNotches.sheetThicknessMm, unit, 2, 3)}",${unit}`);
    lines.push(`Notch_Style,"${state.cornerNotches.notchStyle}",text`);
    lines.push(`Bend_Allowance_BA,"${fmtLen(r.bendAllowanceMm, unit, 2, 3)}",${unit}`);
    lines.push(`Bend_Deduction_BD,"${fmtLen(r.bendDeductionMm, unit, 2, 3)}",${unit}`);
    lines.push(`Setback,"${fmtLen(r.setbackMm, unit, 2, 3)}",${unit}`);
    lines.push(`Flat_Blank_Length,"${fmtLen(r.flatBlankLengthMm, unit, 1, 2)}",${unit}`);
    lines.push(`Flat_Blank_Width,"${fmtLen(r.flatBlankWidthMm, unit, 1, 2)}",${unit}`);
    lines.push(`Corner_Cutout_Size,"${fmtLen(r.cornerCutoutSizeMm, unit, 1, 2)}",${unit}`);
    lines.push(`Part_Mass,"${fmtMass(r.partMassKg, unit, 2)}",${unit === 'in' ? 'lb' : 'kg'}`);
  } else if (activeTool === 'brake-thermal') {
    const r = calculateBrakeThermal(state.brakeThermal);
    filename = `formmetal-brake-thermal-${Math.round(state.brakeThermal.initialSpeedKmh)}kmh.csv`;
    lines.push('# FormMetal Brake Rotor Thermal Energy & Stopping Distance');
    lines.push('Metric,Value,Unit');
    lines.push(`Kinetic_Energy_Total,"${r.kineticEnergyTotalKJ}",kJ`);
    lines.push(`Front_Energy_Per_Rotor,"${r.frontEnergyPerRotorKJ}",kJ`);
    lines.push(`Rear_Energy_Per_Rotor,"${r.rearEnergyPerRotorKJ}",kJ`);
    lines.push(`Single_Stop_Temp_Rise_Front,"${r.singleStopTempRiseFrontC}",deg C`);
    lines.push(`Estimated_Final_Rotor_Temp,"${r.finalRotorTempFrontC}",deg C`);
    lines.push(`Stopping_Distance,"${fmtLen(r.stoppingDistanceMeters * 1000, unit, 1, 2)}",${unit === 'in' ? 'ft' : 'm'}`);
    lines.push(`Stopping_Time,"${r.stoppingTimeSeconds}",sec`);
    lines.push(`Peak_Braking_Power,"${r.peakBrakingPowerHp}",HP`);
    lines.push(`Thermal_Status,"${r.thermalStatus}",text`);
  } else if (activeTool === 'damper-dyno') {
    const r = calculateDamperDyno(state.damperDyno);
    filename = 'formmetal-damper-dyno-curves.csv';
    lines.push('# FormMetal Damper Valving & Shock Dyno Curves');
    lines.push('Velocity_in_s,Velocity_mm_s,Rebound_Force_N,Rebound_Force_lbf,Bump_Force_N,Bump_Force_lbf');
    for (const p of r.points) {
      lines.push([p.velocityInSec, p.velocityMmSec, p.reboundForceN, p.reboundForceLbf, p.bumpForceN, p.bumpForceLbf].join(','));
    }
  } else if (activeTool === 'surge-tanks') {
    const r = calculateSurgeTanks(state.surgeTanks);
    filename = `formmetal-surgetank-${r.usableVolumeLiters}L.csv`;
    lines.push('# FormMetal Fuel Surge Tanks & Swirl Pot Sizer');
    lines.push('Parameter,Value,Unit');
    lines.push(`Gross_Volume_Liters,"${r.grossVolumeLiters}",L`);
    lines.push(`Usable_Reserve_Volume,"${r.usableVolumeLiters}",L`);
    lines.push(`Full_Throttle_Buffer,"${r.fullThrottleBufferSeconds}",seconds`);
    lines.push(`Fuel_Consumption_WOT,"${r.fuelConsumptionLph}",LPH`);
    lines.push(`Centrifugal_Separation,"${r.centrifugalSeparationG}",g`);
    lines.push(`Rec_Inlet_AN,"${r.recommendedInletAn}",text`);
    lines.push(`Rec_Outlet_AN,"${r.recommendedOutletAn}",text`);
    lines.push(`Blank_Sheet_Size,"${r.blankSheetWidthMm} x ${r.blankSheetHeightMm}",mm`);
  } else if (activeTool === 'floating-bobbins') {
    const r = calculateFloatingBobbinSpecs(state.floatingBobbins);
    filename = `formmetal-floating-bobbins-${r.preset.id}.csv`;
    lines.push('# FormMetal Floating Rotor Bobbin Drive & Thermal Float Specifier');
    lines.push('Parameter,Value,Unit');
    lines.push(`Selected_Bobbin_Preset,"${r.preset.name}",text`);
    lines.push(`Bobbin_Drive_Dia,"${r.preset.bobbinDiaMm}",mm`);
    lines.push(`Rotor_Mount_PCD,"${inputMountPcd(state.floatingBobbins.rotorMountPcdMm)}",mm`);
    lines.push(`Number_of_Bobbins,"${state.floatingBobbins.numBobbins}",count`);
    lines.push(`Peak_Operating_Temp,"${state.floatingBobbins.peakOperatingTempC}",deg C`);
    lines.push(`Thermal_Radial_Expansion,"${r.thermalRadialExpansionMm}",mm`);
    lines.push(`Recommended_Slot_Length,"${r.recommendedRadialSlotLengthMm}",mm`);
    lines.push(`Slot_Width_Tolerance,"${r.slotWidthToleranceMm}",mm`);
    lines.push(`Axial_Float_Gap,"${r.axialFloatMm}",mm`);
    lines.push(`Force_Per_Bobbin,"${r.forcePerBobbinN}",N`);
    lines.push(`Bell_Tab_Bearing_Stress,"${r.bellTabBearingStressMpa}",MPa`);
    lines.push(`Bolt_Shear_Stress,"${r.boltShearStressMpa}",MPa`);
    lines.push(`Bearing_Safety_Factor,"${r.bearingSafetyFactor}",ratio`);
    lines.push(`Recommended_Torque,"${r.recommendedTorqueNm}",Nm`);
  } else if (activeTool === 'radial-caliper-adapters') {
    const r = calculateRadialCaliperAdapter(state.radialAdapters);
    filename = `formmetal-radial-caliper-adapter-${r.caliper.radialCentersMm}mm.csv`;
    lines.push('# FormMetal Radial Caliper Offset Adapter Plates');
    lines.push('Parameter,Value,Unit');
    lines.push(`Selected_Caliper,"${r.caliper.name}",text`);
    lines.push(`Caliper_Radial_Centers,"${r.caliper.radialCentersMm}",mm`);
    lines.push(`Knuckle_Lugs_Centers,"${state.radialAdapters.knuckleLugsCentersMm}",mm`);
    lines.push(`Target_Rotor_Dia,"${state.radialAdapters.targetRotorDiaMm}",mm`);
    lines.push(`Radial_Lift_Standoff,"${r.radialLiftMm}",mm`);
    lines.push(`Adapter_Thickness,"${r.adapterThicknessMm}",mm`);
    lines.push(`Bracket_Dimensions,"${r.bracketWidthMm} x ${r.bracketHeightMm}",mm`);
    lines.push(`Bracket_Machined_Mass,"${r.bracketMachinedMassKg}",kg`);
    lines.push(`Bending_Moment,"${r.bendingMomentNm}",Nm`);
    lines.push(`Von_Mises_Stress,"${r.vonMisesStressMpa}",MPa`);
    lines.push(`Safety_Factor,"${r.safetyFactor}",ratio`);
    lines.push(`Structural_Status,"${r.status}",text`);
  } else if (activeTool === 'dry-sump-oil-tank') {
    const r = calculateDrySumpTank(state.drySumpTank);
    filename = `formmetal-${state.drySumpTank.mode}-${r.grossVolumeLiters}L.csv`;
    lines.push('# FormMetal Baffled Dry-Sump Oil Tank & Catch Can Designer');
    lines.push('Parameter,Value,Unit');
    lines.push(`Mode,"${state.drySumpTank.mode}",text`);
    lines.push(`Engine_Displacement,"${state.drySumpTank.engineDisplacementCc}",cc`);
    lines.push(`Tank_OD_x_Height,"${state.drySumpTank.tankDiaMm} x ${state.drySumpTank.tankHeightMm}",mm`);
    lines.push(`Gross_Volume,"${r.grossVolumeLiters}",L`);
    lines.push(`Usable_Oil_Volume,"${r.usableOilVolumeLiters}",L`);
    lines.push(`Aspect_Ratio_H_D,"${r.aspectRatioHD}",ratio`);
    lines.push(`Scavenge_Entry_Velocity,"${r.scavengeEntryVelocityMps}",m/s`);
    lines.push(`Deaeration_Residence,"${r.deaerationResidenceSec}",sec`);
    lines.push(`Baffle_Plate_OD,"${r.bafflePlateOdMm}",mm`);
    lines.push(`Baffle_Center_Chimney_Dia,"${r.baffleCenterChimneyDiaMm}",mm`);
    lines.push(`Flat_Wrapper_Blank,"${r.blankSheetWidthMm} x ${r.blankSheetHeightMm}",mm`);
    lines.push(`Dry_Mass,"${r.dryMassKg}",kg`);
    lines.push(`Wet_Mass,"${r.wetMassKg}",kg`);
    lines.push(`Status,"${r.statusLabel}",text`);
  } else {
    const r = calculateBrakeBellsAndBrackets(state.brakeBells);
    filename = `formmetal-wilwood-bell-${Math.round(r.rotor.diaMm)}mm.csv`;
    lines.push('# FormMetal Wilwood Brake Disc Bells & Caliper Mounting Bracket');
    lines.push('Parameter,Value,Unit');
    lines.push(`Selected_Rotor,"${r.rotor.name}",text`);
    lines.push(`Rotor_Dia,"${r.rotor.diaMm}",mm`);
    lines.push(`Rotor_Thickness,"${r.rotor.thicknessMm}",mm`);
    lines.push(`Rotor_Bolt_PCD,"${r.rotor.boltPcdMm}",mm (${r.rotor.numBolts} bolts)`);
    lines.push(`Selected_Caliper,"${r.caliper.name}",text`);
    lines.push(`Caliper_Mount_Type,"${r.caliper.mountType}",text`);
    lines.push(`Caliper_Mount_Centers,"${r.caliper.mountCentersMm}",mm`);
    lines.push(`Bell_Z_Offset,"${state.brakeBells.rotorCenterOffsetFromHubMm}",mm`);
    lines.push(`Bell_Overall_Height,"${r.bellOverallHeightMm}",mm`);
    lines.push(`Bell_Inside_Depth,"${r.bellInsideDepthMm}",mm`);
    lines.push(`Bell_Inside_Dia,"${r.bellInsideDiaMm}",mm`);
    lines.push(`Bell_Mass,"${r.bellMassKg}",kg`);
    lines.push(`Wheel_Barrel_Clearance,"${r.wheelBarrelClearanceMm}",mm (${r.wheelBarrelStatus})`);
    lines.push(`Wheel_Spoke_Clearance,"${r.spokeClearanceMm}",mm (${r.spokeStatus})`);
    lines.push(`Bracket_Radial_Height,"${r.bracketRadialHeightMm}",mm`);
    lines.push(`Bracket_Thickness,"${r.bracketThicknessMm}",mm`);
  }

  triggerDownload(filename, lines.join('\n'), 'text/csv;charset=utf-8');
}

function inputMountPcd(val: number): number {
  return val || 222.25;
}

// ============================================================================
// 6. EXTENDED 2 SHOP CARD HTML EXPORTER
// ============================================================================

export function exportExtended2ShopCardHTML(activeTool: Extended2ToolId, state: Extended2State, unit: UnitSystem) {
  let heading = 'FormMetal Engineering Card';
  let bodyHtml = '';

  if (activeTool === 'pie-cuts-merges') {
    const r = calculatePieCutsAndMerges(state.pieCuts);
    heading = `Exhaust Pie-Cut Generator — Ø${fmtLen(state.pieCuts.tubeOdMm, unit, 1, 2)} · ${state.pieCuts.totalBendAngleDeg}° Bend (${state.pieCuts.numCuts} Cuts)`;
    bodyHtml = `<div class="grid">
      <div class="card"><strong>Cut Miter Angles</strong><br/>Miter Half-Angle: <strong>${r.miterHalfAngleDeg.toFixed(2)}°</strong><br/>Wedge Included Angle: <strong>${r.cutAnglePerSegmentDeg.toFixed(2)}°</strong></div>
      <div class="card"><strong>Segment Centerline Length</strong><br/>Center L: <strong>${fmtLen(r.segments[1]?.centerLengthMm || 20, unit, 1, 2)}</strong><br/>Inside L: ${fmtLen(r.segments[1]?.insideLengthMm || 15, unit, 1, 2)} · Out L: ${fmtLen(r.segments[1]?.outsideLengthMm || 25, unit, 1, 2)}</div>
      <div class="card"><strong>Bend Radius &amp; Segments</strong><br/>CLR: ${fmtLen(state.pieCuts.bendRadiusClrMm, unit, 1, 2)} (${(state.pieCuts.bendRadiusClrMm / state.pieCuts.tubeOdMm).toFixed(2)}D)<br/>Total Segments: <strong>${r.totalSegments}</strong> (${state.pieCuts.useHalfCutEnds ? 'Square Cut Ends' : 'Raw'})</div>
      <div class="card"><strong>Weight &amp; Material</strong><br/>${fmtMass(r.totalWeightKg, unit, 2)} (${state.pieCuts.material.toUpperCase()})<br/>Total Arc Length: ${fmtLen(r.centerArcLengthTotalMm, unit, 0, 1)}</div>
    </div>
    <table><thead><tr><th>Seg #</th><th>Type</th><th>Angle</th><th>Center L</th><th>Inside L</th><th>Outside L</th></tr></thead><tbody>
      ${r.segments.map((s) => `<tr><td><strong>#${s.segmentIndex}</strong></td><td>${s.isEndSegment ? 'Half-End' : 'Full Wedge'}</td><td>${s.angleDeg.toFixed(2)}°</td><td>${fmtLen(s.centerLengthMm, unit, 1, 2)}</td><td>${fmtLen(s.insideLengthMm, unit, 1, 2)}</td><td>${fmtLen(s.outsideLengthMm, unit, 1, 2)}</td></tr>`).join('')}
    </tbody></table>`;
  } else if (activeTool === 'corner-notches') {
    const r = calculateCornerNotches(state.cornerNotches);
    heading = `Sheet Metal Corner Notches — ${fmtLen(state.cornerNotches.boxLengthMm, unit, 0, 1)} × ${fmtLen(state.cornerNotches.boxWidthMm, unit, 0, 1)} × H ${fmtLen(state.cornerNotches.flangeHeightMm, unit, 0, 1)}`;
    bodyHtml = `<div class="grid">
      <div class="card"><strong>Flat Blank Dimensions</strong><br/>Blank: <strong>${fmtLen(r.flatBlankLengthMm, unit, 1, 2)} × ${fmtLen(r.flatBlankWidthMm, unit, 1, 2)}</strong><br/>Part Mass: ${fmtMass(r.partMassKg, unit, 2)}</div>
      <div class="card"><strong>Corner Cutout Size</strong><br/>Square / Miter Cut: <strong>${fmtLen(r.cornerCutoutSizeMm, unit, 1, 2)}</strong><br/>Relief Hole Ø: ${fmtLen(state.cornerNotches.reliefHoleDiaMm, unit, 1, 2)}</div>
      <div class="card"><strong>Bend Calculations (90°)</strong><br/>BA = ${fmtLen(r.bendAllowanceMm, unit, 2, 3)} · BD = ${fmtLen(r.bendDeductionMm, unit, 2, 3)}<br/>Setback SB = ${fmtLen(r.setbackMm, unit, 2, 3)}</div>
      <div class="card"><strong>Bending Sequence</strong><br/>1. Bend short flanges first.<br/>2. Fold long sides to lock corners.</div>
    </div>`;
  } else if (activeTool === 'brake-thermal') {
    const r = calculateBrakeThermal(state.brakeThermal);
    heading = `Brake Rotor Thermal Load — Stop from ${fmtSpeed(state.brakeThermal.initialSpeedKmh, unit, 0)}`;
    bodyHtml = `<div class="grid">
      <div class="card"><strong>Total Kinetic Energy</strong><br/><span style="font-size:16px;font-weight:bold;color:#2563eb;">${r.kineticEnergyTotalKJ} kJ</span><br/>Front Rotor: ${r.frontEnergyPerRotorKJ} kJ · Rear: ${r.rearEnergyPerRotorKJ} kJ</div>
      <div class="card"><strong>Rotor Temperature Rise</strong><br/>Single Stop Rise: <strong>+${r.singleStopTempRiseFrontC}°C</strong><br/>Peak Temp: <strong style="color:${r.finalRotorTempFrontC > 600 ? '#dc2626' : '#2563eb'}">${r.finalRotorTempFrontC}°C</strong> (${r.thermalStatus})</div>
      <div class="card"><strong>Stopping Distance (@ ${state.brakeThermal.decelerationG}g)</strong><br/>Distance: <strong>${r.stoppingDistanceMeters} m (${r.stoppingDistanceFeet} ft)</strong><br/>Stopping Time: ${r.stoppingTimeSeconds} s</div>
      <div class="card"><strong>Peak Braking Power</strong><br/><strong>${r.peakBrakingPowerHp} HP</strong> (${r.peakBrakingPowerKw} kW)</div>
    </div>
    <div style="margin-top:10px;padding:8px;border:1px solid #cbd5e1;background:#f8fafc;font-size:11px;">
      <strong>Thermal Verdict:</strong> ${r.verdictNote}
    </div>`;
  } else if (activeTool === 'damper-dyno') {
    const r = calculateDamperDyno(state.damperDyno);
    heading = `Damper Valving & Shock Dyno Curves — ${r.naturalFrequencyHz} Hz Natural Freq`;
    bodyHtml = `<div class="grid">
      <div class="card"><strong>Chassis Natural Frequency</strong><br/>Ride Freq: <strong>${r.naturalFrequencyHz} Hz</strong><br/>Critical Damping: ${r.criticalDampingDamperNsM} N·s/m</div>
      <div class="card"><strong>Target Damping Ratios</strong><br/>Rebound: <strong>${state.damperDyno.reboundDampingRatioPct}%</strong> (C_reb = ${r.lowSpeedReboundCoeffNsM} N·s/m)<br/>Bump: <strong>${state.damperDyno.bumpDampingRatioPct}%</strong> (C_bump = ${r.lowSpeedBumpCoeffNsM} N·s/m)</div>
    </div>
    <table><thead><tr><th>Velocity (in/s)</th><th>Velocity (mm/s)</th><th>Rebound (N)</th><th>Rebound (lbf)</th><th>Bump (N)</th><th>Bump (lbf)</th></tr></thead><tbody>
      ${r.points.map((p) => `<tr><td>${p.velocityInSec} in/s</td><td>${p.velocityMmSec} mm/s</td><td><strong>${p.reboundForceN} N</strong></td><td>${p.reboundForceLbf} lbf</td><td><strong>${p.bumpForceN} N</strong></td><td>${p.bumpForceLbf} lbf</td></tr>`).join('')}
    </tbody></table>`;
  } else if (activeTool === 'surge-tanks') {
    const r = calculateSurgeTanks(state.surgeTanks);
    heading = `Fuel Surge Tank & Swirl Pot — ${r.usableVolumeLiters}L Usable Reserve`;
    bodyHtml = `<div class="grid">
      <div class="card"><strong>Usable Fuel Buffer</strong><br/><span style="font-size:18px;font-weight:bold;color:#2563eb;">${r.fullThrottleBufferSeconds} Seconds</span><br/>Full throttle continuous supply before cavitation</div>
      <div class="card"><strong>Volume &amp; Flow Demand</strong><br/>Volume: ${r.usableVolumeLiters} L (${r.grossVolumeUsGal} gal)<br/>Engine WOT Flow: ${r.fuelConsumptionLph} LPH (${r.fuelConsumptionLpm} L/min)</div>
      <div class="card"><strong>Plumbing AN Sizing</strong><br/>Feed: ${r.recommendedOutletAn}<br/>Return: ${r.recommendedInletAn} · Vent: ${r.recommendedVentAn}</div>
      <div class="card"><strong>Sheet Blank (Alu 5052)</strong><br/>Size: ${r.blankSheetWidthMm} × ${r.blankSheetHeightMm} mm<br/>Weight: ${r.tankMassKg} kg</div>
    </div>`;
  } else if (activeTool === 'floating-bobbins') {
    const r = calculateFloatingBobbinSpecs(state.floatingBobbins);
    heading = `Floating Rotor Bobbins — ${r.preset.name} (PCD Ø${state.floatingBobbins.rotorMountPcdMm}mm)`;
    bodyHtml = `<div class="grid">
      <div class="card"><strong>Thermal Radial Expansion</strong><br/>Disc Growth at ${state.floatingBobbins.peakOperatingTempC}°C: <span style="font-size:16px;font-weight:bold;color:#2563eb;">+${r.thermalRadialExpansionMm} mm</span><br/>Min Slot Travel Required: <strong>${r.rotorSlotClearanceMm} mm</strong></div>
      <div class="card"><strong>Rotor Tab CNC Slot Spec</strong><br/>Slot Width: <strong>${r.slotWidthToleranceMm}</strong><br/>Slot Length: <strong>${r.slotLengthToleranceMm}</strong> · Axial Float: ${r.axialFloatMm} mm</div>
      <div class="card"><strong>Mechanical Load &amp; Safety</strong><br/>Force per Bobbin: <strong>${r.forcePerBobbinN} N</strong><br/>Tab Bearing FoS: <strong style="color:${r.bearingSafetyFactor < 2 ? '#dc2626' : '#16a34a'}">${r.bearingSafetyFactor}</strong> · Bolt FoS: ${r.boltSafetyFactor}</div>
      <div class="card"><strong>Fastener Torque &amp; Specs</strong><br/>${r.recommendedHardware}<br/>Tightening Torque: <strong>${r.recommendedTorqueNm} Nm</strong></div>
    </div>
    ${r.notes.length > 0 ? `<div style="margin-top:10px;padding:8px;border:1px solid #cbd5e1;background:#f8fafc;font-size:11px;"><strong>Motorsport Assembly Notes:</strong><br/>${r.notes.join('<br/>')}</div>` : ''}`;
  } else if (activeTool === 'radial-caliper-adapters') {
    const r = calculateRadialCaliperAdapter(state.radialAdapters);
    heading = `Radial Caliper Adapter — ${r.caliper.name} to ${state.radialAdapters.knuckleLugsCentersMm}mm Knuckle`;
    bodyHtml = `<div class="grid">
      <div class="card"><strong>Radial Lift &amp; Plate Thickness</strong><br/>Radial Standoff Lift: <strong>${r.radialLiftMm} mm</strong><br/>Plate Thickness: <strong>${r.adapterThicknessMm} mm</strong> (${state.radialAdapters.bracketMaterial.toUpperCase()})</div>
      <div class="card"><strong>Structural Stress &amp; FoS</strong><br/>Von Mises Stress: <strong>${r.vonMisesStressMpa} MPa</strong><br/>Safety Factor: <strong style="color:${r.safetyFactor < 3 ? '#dc2626' : '#16a34a'}">${r.safetyFactor}</strong> (${r.status})</div>
      <div class="card"><strong>Billet CNC Blank &amp; Weight</strong><br/>Envelope: ${r.bracketWidthMm} × ${r.bracketHeightMm} mm<br/>Machined Mass: <strong>${r.bracketMachinedMassKg} kg</strong> (Raw Block: ${r.bracketBlankMassKg} kg)</div>
      <div class="card"><strong>Fastener Specs</strong><br/>Knuckle: ${r.knuckleHardware}<br/>Caliper: ${r.caliperStudHardware}</div>
    </div>
    ${r.notes.length > 0 ? `<div style="margin-top:10px;padding:8px;border:1px solid #cbd5e1;background:#f8fafc;font-size:11px;"><strong>Engineering Notes:</strong><br/>${r.notes.join('<br/>')}</div>` : ''}`;
  } else if (activeTool === 'dry-sump-oil-tank') {
    const r = calculateDrySumpTank(state.drySumpTank);
    heading = `${state.drySumpTank.mode === 'dry-sump-tank' ? 'Dry-Sump Oil Tank' : 'Crankcase Breather Catch Can'} — ${r.grossVolumeLiters}L`;
    bodyHtml = `<div class="grid">
      <div class="card"><strong>Volume</strong><br/>Gross: <strong>${r.grossVolumeLiters} L</strong> · Usable: <strong>${r.usableOilVolumeLiters} L</strong></div>
      <div class="card"><strong>Flat Wrapper Blank</strong><br/>${r.blankSheetWidthMm} × ${r.blankSheetHeightMm} mm · Baffle Ø${r.bafflePlateOdMm} mm</div>
    </div>`;
  } else {
    const r = calculateBrakeBellsAndBrackets(state.brakeBells);
    heading = `Wilwood Brake Bell & Bracket — ${r.rotor.name}`;
    bodyHtml = `<div class="grid">
      <div class="card"><strong>Selected Wilwood Rotor</strong><br/>${r.rotor.name}<br/>PCD: ${r.rotor.boltPcdMm} mm (${r.rotor.numBolts} bolts)</div>
      <div class="card"><strong>Bell Machining Dimensions</strong><br/>Total Dish Depth: <strong>${r.bellOverallHeightMm} mm</strong><br/>Inside Depth: ${r.bellInsideDepthMm} mm · ID: Ø${r.bellInsideDiaMm} mm</div>
      <div class="card"><strong>Packaging Clearances</strong><br/>Wheel Barrel Clearance: <strong style="color:${r.wheelBarrelClearanceMm < 15 ? '#dc2626' : '#16a34a'}">${r.wheelBarrelClearanceMm} mm</strong> (${r.wheelBarrelStatus})<br/>Wheel Spoke Clearance: <strong style="color:${r.spokeClearanceMm < 4 ? '#dc2626' : '#16a34a'}">${r.spokeClearanceMm} mm</strong> (${r.spokeStatus})</div>
      <div class="card"><strong>Caliper Bracket Spec</strong><br/>Caliper: ${r.caliper.name}<br/>Standoff Radial Height: <strong>${r.bracketRadialHeightMm} mm</strong> · Thickness: ${r.bracketThicknessMm} mm</div>
    </div>
    ${r.notes.length > 0 ? `<div style="margin-top:10px;padding:8px;border:1px solid #cbd5e1;background:#fef2f2;font-size:11px;"><strong>Clearance Warnings:</strong><br/>${r.notes.join('<br/>')}</div>` : ''}`;
  }

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8"/>
<title>FormMetal — ${heading}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 24px; line-height: 1.45; }
  h1 { font-size: 18px; margin: 0 0 12px; }
  .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-bottom: 14px; }
  .card { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; font-size: 12px; background: #f8fafc; }
  table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
  th, td { border: 1px solid #cbd5e1; padding: 5px 8px; text-align: left; }
  th { background: #f1f5f9; }
  @media print { body { margin: 10mm; } }
</style>
</head>
<body>
  <h1>FormMetal Engineering Card — ${heading}</h1>
  ${bodyHtml}
  <script>window.onload = () => window.print();</script>
</body>
</html>`;

  triggerDownload(`formmetal-${activeTool}-card.html`, html, 'text/html;charset=utf-8');
}

// ============================================================================
// 7. EXPORT BAFFLED DRY-SUMP OIL TANK / CATCH CAN FLAT WRAPPER & BAFFLES DXF
// ============================================================================

export function exportDrySumpTankDXF(
  input: DrySumpTankInput,
  result: DrySumpTankResult,
  unit: UnitSystem
) {
  const doc = new CadDocument(ACadVersion.AC1015, true);
  if (doc.header) {
    doc.header.insUnits = unit === 'in' ? UnitsType.Inches : UnitsType.Millimeters;
    doc.header.measurementUnits = unit === 'in' ? 0 : 1;
    doc.header.lastSavedBy = 'FormMetal Dry-Sump Oil Tank & Catch Can Designer';
  }

  const cutLayer = new Layer('CUT_OUTLINE');
  cutLayer.color = new Color(4); // Cyan
  doc.layers?.add(cutLayer);

  const portLayer = new Layer('PORT_CUTOUTS');
  portLayer.color = new Color(3); // Green
  doc.layers?.add(portLayer);

  const etchLayer = new Layer('BAFFLE_LAYOUT_LINES');
  etchLayer.color = new Color(2); // Yellow
  doc.layers?.add(etchLayer);

  const textLayer = new Layer('ANNOTATIONS');
  textLayer.color = new Color(7); // White
  doc.layers?.add(textLayer);

  const scale = unit === 'in' ? 1 / 25.4 : 1;
  const s = (mm: number) => Number((mm * scale).toFixed(4));

  const addCircle = (cx: number, cy: number, r: number, layer: Layer, segs = 48) => {
    const poly = new LwPolyline();
    poly.layer = layer;
    poly.isClosed = true;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      poly.vertices.push(new LwPolylineVertex(new XY(cx + Math.cos(a) * r, cy + Math.sin(a) * r)));
    }
    doc.entities?.add(poly);
  };

  // 1. Flat rolled shell wrapper rectangle: origin at (0, 0)
  const W = s(result.blankSheetWidthMm);
  const H = s(result.blankSheetHeightMm);
  const shellRect = new LwPolyline();
  shellRect.layer = cutLayer;
  shellRect.isClosed = true;
  shellRect.vertices.push(new LwPolylineVertex(new XY(0, 0)));
  shellRect.vertices.push(new LwPolylineVertex(new XY(W, 0)));
  shellRect.vertices.push(new LwPolylineVertex(new XY(W, H)));
  shellRect.vertices.push(new LwPolylineVertex(new XY(0, H)));
  doc.entities?.add(shellRect);

  // Horizontal baffle weld-line etch references across the rolled wrapper
  const oilH = s(result.oilColumnHeightMm);
  const nBaf = Math.max(1, input.numBaffles);
  for (let i = 0; i < nBaf; i++) {
    const by = oilH * (0.28 + (i / Math.max(1, nBaf)) * 0.58);
    const bLine = new Line(new XYZ(0, by, 0), new XYZ(W, by, 0));
    bLine.layer = etchLayer;
    doc.entities?.add(bLine);
  }

  // Port boss cutouts along the rolled shell
  const anWeldBossDiaMm = (an: string) =>
    an === 'AN-16' ? 28 : an === 'AN-12' ? 24 : an === 'AN-10' ? 20 : 16;

  // Tangential scavenge / breather inlet in upper headspace
  const inletY = H - s(Math.max(38, result.blankSheetHeightMm * 0.16));
  addCircle(W * 0.25, inletY, s(anWeldBossDiaMm(input.scavengeInletAn) / 2), portLayer, 36);

  // Bottom feed / drain outlet near base
  const feedY = s(Math.max(26, result.blankSheetHeightMm * 0.08));
  addCircle(W * 0.5, feedY, s(anWeldBossDiaMm(input.feedOutletAn) / 2), portLayer, 36);

  // Sight glass top & bottom ports (1/8" NPT -> 12mm boss hole)
  addCircle(W * 0.78, oilH * 0.92, s(6), portLayer, 24);
  addCircle(W * 0.78, s(Math.max(28, result.blankSheetHeightMm * 0.12)), s(6), portLayer, 24);

  // 2. Perforated de-aeration baffle disc (placed to the right of the shell blank)
  const gap = s(30);
  const baffleR = s(result.bafflePlateOdMm / 2);
  const bCx = W + gap + baffleR;
  const bCy = H - baffleR;
  addCircle(bCx, bCy, baffleR, cutLayer, 64);

  // Center vent chimney cutout in baffle disc
  const chimneyR = s(result.baffleCenterChimneyDiaMm / 2);
  addCircle(bCx, bCy, chimneyR, portLayer, 40);

  // Ring of de-aeration drainage perforations
  const perfCount = Math.max(8, result.bafflePerfHoleCount);
  const perfHoleR = s(result.bafflePerfHoleDiaMm / 2);
  const perfRingR = (baffleR + chimneyR) * 0.52;
  for (let i = 0; i < perfCount; i++) {
    const a = (i / perfCount) * Math.PI * 2;
    addCircle(bCx + Math.cos(a) * perfRingR, bCy + Math.sin(a) * perfRingR, perfHoleR, portLayer, 20);
  }

  // 3. Top / Bottom End Cap disc (below baffle disc)
  const capR = s(result.endCapDiaMm / 2);
  const cCx = W + gap + capR;
  const cCy = Math.max(capR, bCy - baffleR - gap - capR);
  addCircle(cCx, cCy, capR, cutLayer, 64);
  // Top breather / filler port on cap
  addCircle(cCx, cCy, s(anWeldBossDiaMm(input.breatherVentAn) / 2), portLayer, 32);

  // Annotations
  const titleText = new TextEntity(
    `FORMMETAL ${input.mode === 'dry-sump-tank' ? 'DRY-SUMP OIL TANK' : 'CRANKCASE CATCH CAN'}: BLANK ${result.blankSheetWidthMm} x ${result.blankSheetHeightMm} mm (WALL ${input.wallThicknessMm}mm ${input.material.toUpperCase()})`
  );
  titleText.insertPoint = new XYZ(0, H + s(12), 0);
  titleText.height = Math.max(s(5), H * 0.025);
  titleText.layer = textLayer;
  doc.entities?.add(titleText);

  const baffleText = new TextEntity(
    `CUT ${input.numBaffles}x BAFFLE DISC OD ${result.bafflePlateOdMm}mm (CHIMNEY ${result.baffleCenterChimneyDiaMm}mm, ${perfCount}x D${result.bafflePerfHoleDiaMm}mm HOLES) + 2x END CAP OD ${result.endCapDiaMm}mm`
  );
  baffleText.insertPoint = new XYZ(0, -s(14), 0);
  baffleText.height = Math.max(s(4.2), H * 0.02);
  baffleText.layer = textLayer;
  doc.entities?.add(baffleText);

  const chunks: string[] = [];
  DxfWriter.writeToStream({ write(c: string) { chunks.push(c); } }, doc, false);
  triggerDownload(
    `formmetal-${input.mode}-${Math.round(input.tankDiaMm)}x${Math.round(input.tankHeightMm)}mm.dxf`,
    chunks.join(''),
    'application/dxf;charset=utf-8'
  );
}


