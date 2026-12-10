import {
  ACadVersion,
  CadDocument,
  Color,
  DwgWriter,
  DxfWriter,
  Face3D,
  Layer,
  Line,
  LwPolyline,
  LwPolylineVertex,
  Polyline3D,
  TextEntity,
  UnitsType,
  XY,
  XYZ,
} from '@node-projects/acad-ts';
import {
  BracketDesignInput,
  BracketDesignResult,
  CageAssemblyInput,
  CageAssemblyResult,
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
  TubeBendInput,
  TubeBendResult,
  TubeSweepStation,
  UnitSystem,
} from '../types/engineering';
import { sampleCrossSection } from './jointProfileMath';

export type CadFormat = 'dxf' | 'dwg';
export type CadDimension = '2d' | '3d';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

const DEG2RAD = Math.PI / 180;

function sanitizeCadText(text: string): string {
  return text
    .replace(/°/g, ' deg')
    .replace(/×/g, 'x')
    .replace(/—|–/g, '-')
    .replace(/·/g, '|')
    .replace(/[^\x20-\x7E]/g, ' ');
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'formmet-export'
  );
}

function createCadDocument(unit: UnitSystem, projectTitle?: string): CadDocument {
  const doc = new CadDocument(ACadVersion.AC1015, true);
  if (doc.header) {
    doc.header.insUnits = unit === 'in' ? UnitsType.Inches : UnitsType.Millimeters;
    doc.header.measurementUnits = unit === 'in' ? 0 : 1;
    doc.header.lastSavedBy = 'FormMet Fabrication Engineering Suite';
    if (projectTitle) {
      doc.header.projectName = sanitizeCadText(projectTitle);
    }
  }
  return doc;
}

function getLayer(doc: CadDocument, name: string, aciColor: number): Layer {
  const safeName = sanitizeCadText(name).replace(/[<>/\\":;?*|=`,]/g, '_');
  const existing = doc.layers?.tryGetValue(safeName);
  if (existing) return existing;
  const layer = new Layer(safeName);
  layer.color = new Color(aciColor);
  doc.layers?.add(layer);
  return layer;
}

function addLine2D(
  doc: CadDocument,
  layer: Layer,
  x1: number,
  y1: number,
  x2: number,
  y2: number
) {
  if (!isFinite(x1 + y1 + x2 + y2)) return;
  if (Math.hypot(x2 - x1, y2 - y1) < 1e-6) return;
  const ent = new Line(new XYZ(x1, y1, 0), new XYZ(x2, y2, 0));
  ent.layer = layer;
  doc.entities?.add(ent);
}

function addLine3D(doc: CadDocument, layer: Layer, a: Vec3, b: Vec3) {
  if (!isFinite(a.x + a.y + a.z + b.x + b.y + b.z)) return;
  if (Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) < 1e-6) return;
  const ent = new Line(new XYZ(a.x, a.y, a.z), new XYZ(b.x, b.y, b.z));
  ent.layer = layer;
  doc.entities?.add(ent);
}

function addLwPolyline(
  doc: CadDocument,
  layer: Layer,
  pts: Array<{ x: number; y: number }>,
  closed = false
) {
  if (pts.length < 2) return;
  const poly = new LwPolyline();
  poly.layer = layer;
  poly.isClosed = closed;
  for (const p of pts) {
    if (!isFinite(p.x) || !isFinite(p.y)) continue;
    poly.vertices.push(new LwPolylineVertex(new XY(p.x, p.y)));
  }
  if (poly.vertices.length >= 2) {
    doc.entities?.add(poly);
  }
}

function addPolyline3D(
  doc: CadDocument,
  layer: Layer,
  pts: Vec3[],
  closed = false
) {
  const valid = pts.filter((p) => isFinite(p.x) && isFinite(p.y) && isFinite(p.z));
  if (valid.length < 2) return;
  const poly = new Polyline3D(valid.map((p) => new XYZ(p.x, p.y, p.z)));
  poly.layer = layer;
  poly.isClosed = closed;
  doc.entities?.add(poly);
}

function addFace3D(
  doc: CadDocument,
  layer: Layer,
  p0: Vec3,
  p1: Vec3,
  p2: Vec3,
  p3: Vec3
) {
  const vals = [p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z];
  if (!vals.every(isFinite)) return;
  const face = new Face3D();
  face.layer = layer;
  face.firstCorner = new XYZ(p0.x, p0.y, p0.z);
  face.secondCorner = new XYZ(p1.x, p1.y, p1.z);
  face.thirdCorner = new XYZ(p2.x, p2.y, p2.z);
  face.fourthCorner = new XYZ(p3.x, p3.y, p3.z);
  doc.entities?.add(face);
}

function addBox3D(
  doc: CadDocument,
  layer: Layer,
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number
) {
  const c000 = { x: minX, y: minY, z: minZ };
  const c100 = { x: maxX, y: minY, z: minZ };
  const c110 = { x: maxX, y: maxY, z: minZ };
  const c010 = { x: minX, y: maxY, z: minZ };
  const c001 = { x: minX, y: minY, z: maxZ };
  const c101 = { x: maxX, y: minY, z: maxZ };
  const c111 = { x: maxX, y: maxY, z: maxZ };
  const c011 = { x: minX, y: maxY, z: maxZ };

  addFace3D(doc, layer, c000, c010, c110, c100); // bottom
  addFace3D(doc, layer, c001, c101, c111, c011); // top
  addFace3D(doc, layer, c000, c100, c101, c001); // front (-Y)
  addFace3D(doc, layer, c100, c110, c111, c101); // right (+X)
  addFace3D(doc, layer, c110, c010, c011, c111); // back (+Y)
  addFace3D(doc, layer, c010, c000, c001, c011); // left (-X)
}

function addText(
  doc: CadDocument,
  layer: Layer,
  text: string,
  x: number,
  y: number,
  z: number,
  height: number
) {
  if (!isFinite(x + y + z + height) || height <= 0) return;
  const clean = sanitizeCadText(text).trim();
  if (!clean) return;
  const ent = new TextEntity(clean);
  ent.layer = layer;
  ent.insertPoint = new XYZ(x, y, z);
  ent.height = height;
  doc.entities?.add(ent);
}

export function serializeCadDocument(doc: CadDocument, format: CadFormat): Uint8Array | string {
  if (format === 'dwg') {
    return DwgWriter.writeToBuffer(doc);
  }
  const chunks: string[] = [];
  DxfWriter.writeToStream(
    {
      write(chunk: string) {
        chunks.push(chunk);
      },
    },
    doc,
    false
  );
  return chunks.join('');
}

function triggerCadDownload(filename: string, payload: Uint8Array | string, format: CadFormat) {
  const blob =
    typeof payload === 'string'
      ? new Blob([payload], { type: 'application/dxf;charset=utf-8' })
      : new Blob([payload as BlobPart], {
          type: format === 'dwg' ? 'application/acad' : 'application/dxf',
        });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}

// ============================================================================
// 1. SHEET BENDING (2D FLAT + FORMED SECTION, 3D EXTRUDED SHEET SOLID)
// ============================================================================

export function buildSheetCadDocument(
  input: SheetBendInput,
  result: SheetBendResult,
  unit: UnitSystem,
  dimension: CadDimension
): CadDocument {
  const doc = createCadDocument(unit, 'Sheet Bending Pattern');
  const txtH = Math.max(unit === 'in' ? 0.12 : 3.0, Math.min(result.totalFlatLength, input.bendWidth) * 0.035);

  if (dimension === '2d') {
    const lOuter = getLayer(doc, 'OUTER_PROFILE', 7);
    const lBendUp = getLayer(doc, 'BEND_UP', 5);
    const lBendDown = getLayer(doc, 'BEND_DOWN', 30);
    const lBendZone = getLayer(doc, 'BEND_ZONE', 8);
    const lFormed = getLayer(doc, 'FORMED_PROFILE', 4);
    const lNeutral = getLayer(doc, 'FORMED_NEUTRAL_AXIS', 2);
    const lNote = getLayer(doc, 'ANNOTATIONS', 3);

    const blankW = result.totalFlatLength;
    const blankH = input.bendWidth;

    // 1:1 Flat Blank Outer Perimeter
    addLwPolyline(
      doc,
      lOuter,
      [
        { x: 0, y: 0 },
        { x: blankW, y: 0 },
        { x: blankW, y: blankH },
        { x: 0, y: blankH },
      ],
      true
    );

    for (const b of result.bends) {
      const layer = b.direction === 'up' ? lBendUp : lBendDown;
      addLine2D(doc, layer, b.bendLineCenter, 0, b.bendLineCenter, blankH);
      addLine2D(doc, lBendZone, b.bendLineStart, 0, b.bendLineStart, blankH);
      addLine2D(doc, lBendZone, b.bendLineEnd, 0, b.bendLineEnd, blankH);
      addText(
        doc,
        lNote,
        `B${b.index + 1} ${b.direction.toUpperCase()} ${b.bendAngleDeg.toFixed(0)} deg`,
        b.bendLineCenter,
        blankH + txtH * 0.6,
        0,
        txtH * 0.85
      );
    }

    addText(
      doc,
      lNote,
      `FLAT BLANK: ${blankW.toFixed(2)} x ${blankH.toFixed(2)} ${unit} | T=${input.thickness}${unit} | K=${result.effectiveKFactor.toFixed(3)}`,
      0,
      blankH + txtH * 2.2,
      0,
      txtH
    );

    // Formed Side Profile positioned cleanly below the flat blank
    if (result.formedOuterProfile.length >= 2 && result.formedInnerProfile.length === result.formedOuterProfile.length) {
      let minX = Infinity;
      let maxY = -Infinity;
      for (const p of [...result.formedOuterProfile, ...result.formedInnerProfile]) {
        if (p.x < minX) minX = p.x;
        if (p.y > maxY) maxY = p.y;
      }
      const gap = Math.max(txtH * 4, blankH * 0.25);
      const offX = -minX;
      const offY = -gap - maxY;

      const formedClosed = [
        ...result.formedOuterProfile.map((p) => ({ x: p.x + offX, y: p.y + offY })),
        ...result.formedInnerProfile
          .slice()
          .reverse()
          .map((p) => ({ x: p.x + offX, y: p.y + offY })),
      ];
      addLwPolyline(doc, lFormed, formedClosed, true);
      addLwPolyline(
        doc,
        lNeutral,
        result.formedNeutralProfile.map((p) => ({ x: p.x + offX, y: p.y + offY })),
        false
      );
      addText(
        doc,
        lNote,
        `FORMED CROSS-SECTION (${input.dimensionRef.toUpperCase()} REF | ENVELOPE ${result.totalFormedEnvelopeWidth.toFixed(1)} x ${result.totalFormedEnvelopeHeight.toFixed(1)} ${unit})`,
        0,
        offY + maxY + txtH * 0.8,
        0,
        txtH * 0.9
      );
    }

    return doc;
  }

  // 3D Extruded Formed Sheet Metal Solid
  const lSolid = getLayer(doc, 'FORMED_SURFACE_3D', 4);
  const lEdges = getLayer(doc, 'FORMED_EDGES_3D', 7);
  const lNeutral = getLayer(doc, 'NEUTRAL_AXIS_3D', 2);

  const outer = result.formedOuterProfile;
  const inner = result.formedInnerProfile;
  const w = input.bendWidth;

  if (outer.length >= 2 && inner.length === outer.length) {
    // Map profile (x, y) -> 3D (x, y_width, z_height)
    for (let i = 0; i < outer.length - 1; i++) {
      const o0 = outer[i];
      const o1 = outer[i + 1];
      const n0 = inner[i];
      const n1 = inner[i + 1];

      // Outer & inner skins extruded along Y = [0, w]
      addFace3D(
        doc,
        lSolid,
        { x: o0.x, y: 0, z: o0.y },
        { x: o1.x, y: 0, z: o1.y },
        { x: o1.x, y: w, z: o1.y },
        { x: o0.x, y: w, z: o0.y }
      );
      addFace3D(
        doc,
        lSolid,
        { x: n0.x, y: 0, z: n0.y },
        { x: n0.x, y: w, z: n0.y },
        { x: n1.x, y: w, z: n1.y },
        { x: n1.x, y: 0, z: n1.y }
      );

      // Front (Y=0) & Back (Y=w) thickness ribbon walls
      addFace3D(
        doc,
        lSolid,
        { x: o0.x, y: 0, z: o0.y },
        { x: o1.x, y: 0, z: o1.y },
        { x: n1.x, y: 0, z: n1.y },
        { x: n0.x, y: 0, z: n0.y }
      );
      addFace3D(
        doc,
        lSolid,
        { x: o0.x, y: w, z: o0.y },
        { x: n0.x, y: w, z: n0.y },
        { x: n1.x, y: w, z: n1.y },
        { x: o1.x, y: w, z: o1.y }
      );
    }

    // Start & End flange cut thickness caps
    const oFirst = outer[0];
    const nFirst = inner[0];
    addFace3D(
      doc,
      lSolid,
      { x: oFirst.x, y: 0, z: oFirst.y },
      { x: oFirst.x, y: w, z: oFirst.y },
      { x: nFirst.x, y: w, z: nFirst.y },
      { x: nFirst.x, y: 0, z: nFirst.y }
    );
    const oLast = outer[outer.length - 1];
    const nLast = inner[inner.length - 1];
    addFace3D(
      doc,
      lSolid,
      { x: oLast.x, y: 0, z: oLast.y },
      { x: nLast.x, y: 0, z: nLast.y },
      { x: nLast.x, y: w, z: nLast.y },
      { x: oLast.x, y: w, z: oLast.y }
    );

    // Crisp wireframe boundary loops at Y=0 and Y=w
    const closedFront = [
      ...outer.map((p) => ({ x: p.x, y: 0, z: p.y })),
      ...inner.slice().reverse().map((p) => ({ x: p.x, y: 0, z: p.y })),
    ];
    const closedBack = closedFront.map((p) => ({ x: p.x, y: w, z: p.z }));
    addPolyline3D(doc, lEdges, closedFront, true);
    addPolyline3D(doc, lEdges, closedBack, true);

    addPolyline3D(
      doc,
      lNeutral,
      result.formedNeutralProfile.map((p) => ({ x: p.x, y: w * 0.5, z: p.y })),
      false
    );
  }

  return doc;
}

export function exportSheetCAD(
  input: SheetBendInput,
  result: SheetBendResult,
  unit: UnitSystem,
  dimension: CadDimension,
  format: CadFormat
) {
  const doc = buildSheetCadDocument(input, result, unit, dimension);
  const payload = serializeCadDocument(doc, format);
  const name =
    dimension === '2d'
      ? `sheet-flat-and-profile-2d.${format}`
      : `sheet-formed-3d.${format}`;
  triggerCadDownload(name, payload, format);
}

// ============================================================================
// 2. TUBE BENDING (2D MULTI-VIEW PLAN/ELEVATION, 3D SWEPT TUBE SOLID)
// ============================================================================

function getStationProfileRing(
  st: TubeSweepStation,
  shape: 'round' | 'square' | 'rectangular',
  height: number,
  widthPerp: number,
  radialSegments = 20
): Vec3[] {
  const rU = Math.max(0.05, height * 0.5);
  const rV = shape === 'rectangular' ? Math.max(0.05, widthPerp * 0.5) : rU;

  if (shape === 'round') {
    const ring: Vec3[] = [];
    for (let i = 0; i < radialSegments; i++) {
      const a = (i / radialSegments) * Math.PI * 2;
      const c = Math.cos(a) * rU;
      const s = Math.sin(a) * rU;
      ring.push({
        x: st.pos.x + st.secU.x * c + st.secV.x * s,
        y: st.pos.y + st.secU.y * c + st.secV.y * s,
        z: st.pos.z + st.secU.z * c + st.secV.z * s,
      });
    }
    return ring;
  }

  // Square / Rectangular 4 corners with intermediate chamfer/corner smoothness
  const corners = [
    { u: rU, v: rV },
    { u: -rU, v: rV },
    { u: -rU, v: -rV },
    { u: rU, v: -rV },
  ];
  return corners.map((c) => ({
    x: st.pos.x + st.secU.x * c.u + st.secV.x * c.v,
    y: st.pos.y + st.secU.y * c.u + st.secV.y * c.v,
    z: st.pos.z + st.secU.z * c.u + st.secV.z * c.v,
  }));
}

export function buildTubeCadDocument(
  input: TubeBendInput,
  result: TubeBendResult,
  unit: UnitSystem,
  dimension: CadDimension
): CadDocument {
  const doc = createCadDocument(unit, 'Tube Bending Routing');

  if (dimension === '2d') {
    const lTop = getLayer(doc, 'TOP_PLAN_XY', 4);
    const lElev = getLayer(doc, 'ELEVATION_XZ', 5);
    const lCenter = getLayer(doc, 'CENTERLINE_2D', 2);
    const lMarks = getLayer(doc, 'SOB_EOB_MARKS', 3);
    const lNote = getLayer(doc, 'ANNOTATIONS', 7);

    const pts = result.centerline3D;
    if (pts.length >= 2) {
      let minX = Infinity,
        maxX = -Infinity,
        minY = Infinity,
        maxY = -Infinity,
        minZ = Infinity,
        maxZ = -Infinity;
      for (const p of pts) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
        if (p.z < minZ) minZ = p.z;
        if (p.z > maxZ) maxZ = p.z;
      }

      const spanX = Math.max(input.outerDiameter * 4, maxX - minX);
      const spanY = Math.max(input.outerDiameter * 3, maxY - minY);
      const spanZ = Math.max(input.outerDiameter * 3, maxZ - minZ);
      const txtH = Math.max(unit === 'in' ? 0.14 : 3.5, Math.max(spanX, spanY) * 0.024);
      const halfOD = input.outerDiameter * 0.5;
      const halfPerp = (input.shape === 'rectangular' ? input.widthPerp : input.outerDiameter) * 0.5;
      const envR = Math.max(halfOD, halfPerp);

      // View 1: Top Plan (X vs Y) shifted so origin at (0, 0)
      const topOx = -minX;
      const topOy = -minY;
      const topCL = pts.map((p) => ({ x: p.x + topOx, y: p.y + topOy }));
      addLwPolyline(doc, lCenter, topCL, false);

      // Build offset envelope boundaries in 2D
      const buildOffsetEdges = (
        poly: Array<{ x: number; y: number }>,
        r: number
      ) => {
        const left: Array<{ x: number; y: number }> = [];
        const right: Array<{ x: number; y: number }> = [];
        for (let i = 0; i < poly.length; i++) {
          const prev = poly[Math.max(0, i - 1)];
          const next = poly[Math.min(poly.length - 1, i + 1)];
          const dx = next.x - prev.x;
          const dy = next.y - prev.y;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len;
          const ny = dx / len;
          left.push({ x: poly[i].x + nx * r, y: poly[i].y + ny * r });
          right.push({ x: poly[i].x - nx * r, y: poly[i].y - ny * r });
        }
        return { left, right };
      };

      const topEnv = buildOffsetEdges(topCL, envR);
      addLwPolyline(doc, lTop, topEnv.left, false);
      addLwPolyline(doc, lTop, topEnv.right, false);
      addLine2D(doc, lTop, topEnv.left[0].x, topEnv.left[0].y, topEnv.right[0].x, topEnv.right[0].y);
      addLine2D(
        doc,
        lTop,
        topEnv.left[topEnv.left.length - 1].x,
        topEnv.left[topEnv.left.length - 1].y,
        topEnv.right[topEnv.right.length - 1].x,
        topEnv.right[topEnv.right.length - 1].y
      );
      addText(
        doc,
        lNote,
        `TOP PLAN (XY) | CUT LEN ${result.totalCutLength.toFixed(2)} ${unit} | ${input.shape.toUpperCase()} ${input.outerDiameter}x${input.wallThickness}${unit}`,
        0,
        spanY + envR + txtH * 1.4,
        0,
        txtH
      );

      // View 2: Front Elevation (X vs Z) cleanly stacked below Top Plan
      const elevOx = -minX;
      const elevOy = -(spanZ + envR * 2 + txtH * 6) - maxZ;
      const elevCL = pts.map((p) => ({ x: p.x + elevOx, y: p.z + elevOy }));
      addLwPolyline(doc, lCenter, elevCL, false);
      const elevEnv = buildOffsetEdges(elevCL, envR);
      addLwPolyline(doc, lElev, elevEnv.left, false);
      addLwPolyline(doc, lElev, elevEnv.right, false);
      addLine2D(
        doc,
        lElev,
        elevEnv.left[0].x,
        elevEnv.left[0].y,
        elevEnv.right[0].x,
        elevEnv.right[0].y
      );
      addLine2D(
        doc,
        lElev,
        elevEnv.left[elevEnv.left.length - 1].x,
        elevEnv.left[elevEnv.left.length - 1].y,
        elevEnv.right[elevEnv.right.length - 1].x,
        elevEnv.right[elevEnv.right.length - 1].y
      );
      addText(
        doc,
        lNote,
        `FRONT ELEVATION (XZ) | ${result.bends.length} BENDS | CLR ${input.centerlineRadius}${unit}`,
        0,
        elevOy + maxZ + envR + txtH * 1.2,
        0,
        txtH
      );

      // Bend SOB/EOB station tick lines along straight cut layout strip below elevation
      const stripY = elevOy + minZ - envR - txtH * 5;
      const cutL = Math.max(0.1, result.totalCutLength);
      addLwPolyline(
        doc,
        lMarks,
        [
          { x: 0, y: stripY },
          { x: cutL, y: stripY },
          { x: cutL, y: stripY - envR * 1.6 },
          { x: 0, y: stripY - envR * 1.6 },
        ],
        true
      );
      addText(
        doc,
        lNote,
        `STRAIGHT MARKING LAYOUT (0.0 TO ${cutL.toFixed(2)} ${unit})`,
        0,
        stripY + txtH * 0.8,
        0,
        txtH * 0.9
      );
      for (const b of result.bends) {
        addLine2D(doc, lMarks, b.sobPosition, stripY, b.sobPosition, stripY - envR * 1.6);
        addLine2D(doc, lMarks, b.eobPosition, stripY, b.eobPosition, stripY - envR * 1.6);
        addText(
          doc,
          lNote,
          `B${b.index + 1} ${b.bendAngleDeg.toFixed(0)}deg SOB=${b.sobPosition.toFixed(1)}`,
          b.sobPosition,
          stripY - envR * 1.6 - txtH * 1.2,
          0,
          txtH * 0.75
        );
      }
    }

    return doc;
  }

  // 3D Swept Tube Solid + Centerline + SOB/EOB Rings
  const lCenter = getLayer(doc, 'CENTERLINE_3D', 2);
  const lTube = getLayer(doc, 'TUBE_SOLID_3D', 4);
  const lRings = getLayer(doc, 'SOB_EOB_RINGS_3D', 3);
  const lSeams = getLayer(doc, 'WELD_SEAMS_3D', 30);

  addPolyline3D(doc, lCenter, result.centerline3D, false);

  const stations = result.sweepStations;
  if (stations.length >= 2) {
    const radialSegs = input.shape === 'round' ? 20 : 4;
    const rings = stations.map((st) =>
      getStationProfileRing(st, input.shape, input.outerDiameter, input.widthPerp, radialSegs)
    );

    for (let i = 0; i < rings.length - 1; i++) {
      const r0 = rings[i];
      const r1 = rings[i + 1];
      const n = r0.length;
      for (let j = 0; j < n; j++) {
        const jNext = (j + 1) % n;
        addFace3D(doc, lTube, r0[j], r0[jNext], r1[jNext], r1[j]);
      }

      if (stations[i].isBend !== stations[i + 1].isBend) {
        addPolyline3D(doc, lRings, r0, true);
      }
    }

    // End cap boundary loops + SOB/EOB start/end rings
    addPolyline3D(doc, lRings, rings[0], true);
    addPolyline3D(doc, lRings, rings[rings.length - 1], true);

    const cadWeldSeams =
      result.preformedPlan?.weldSeamStations ??
      result.pieCutPlan?.weldSeamStations ??
      [];
    for (const seamSt of cadWeldSeams) {
      const seamRing = getStationProfileRing(
        seamSt,
        input.shape,
        input.outerDiameter * 1.02,
        input.widthPerp * 1.02,
        radialSegs
      );
      addPolyline3D(doc, lSeams, seamRing, true);
    }
  }

  return doc;
}

export function exportTubeCAD(
  input: TubeBendInput,
  result: TubeBendResult,
  unit: UnitSystem,
  dimension: CadDimension,
  format: CadFormat
) {
  const doc = buildTubeCadDocument(input, result, unit, dimension);
  const payload = serializeCadDocument(doc, format);
  const name =
    dimension === '2d'
      ? `tube-routing-2d-views.${format}`
      : `tube-routing-3d-solid.${format}`;
  triggerCadDownload(name, payload, format);
}

// ============================================================================
// 3. JOINT PROFILING (2D WRAP COPE TEMPLATE, 3D INTERSECTED ASSEMBLY)
// ============================================================================

export function buildJointCadDocument(
  input: JointProfileInput,
  result: JointProfileResult,
  unit: UnitSystem,
  dimension: CadDimension
): CadDocument {
  const doc = createCadDocument(unit, 'Joint Cope Profile');

  if (dimension === '2d') {
    const lOuter = getLayer(doc, result.dualEndEnabled ? 'END_A_OUTER_CUT' : 'OUTER_CUT', 4);
    const lInner = getLayer(doc, result.dualEndEnabled ? 'END_A_INNER_WALL' : 'INNER_WALL', 30);
    const lPrep = getLayer(doc, 'WELD_PREP_OUTER', 3);
    const lRef = getLayer(doc, 'REFERENCE_WRAP', 8);
    const lTicks = getLayer(doc, 'QUARTER_TICKS', 2);
    const lNote = getLayer(doc, 'ANNOTATIONS', 7);

    const baseZ = result.minZOuter;
    const outerPts = result.samples.map((s) => ({
      x: s.perimeterPos,
      y: s.zOuter - baseZ,
    }));
    const innerPts = result.samples.map((s) => ({
      x: s.perimeterPos,
      y: s.zInner - baseZ,
    }));

    addLwPolyline(doc, lOuter, outerPts, false);
    addLwPolyline(doc, lInner, innerPts, false);
    if (input.cutMode === 'weld-prep') {
      addLwPolyline(
        doc,
        lPrep,
        result.samples.map((s) => ({ x: s.perimeterPos, y: s.zPrepOuter - baseZ })),
        false
      );
    }

    const txtH = Math.max(unit === 'in' ? 0.12 : 3.0, result.branchPerimeter * 0.028);
    let maxYRef = result.cutDepthSpan + (unit === 'in' ? 0.8 : 20);

    if (result.dualEndEnabled && result.endBResult) {
      const tipLen =
        result.tipToTipLength ?? Math.max(input.branchLength, unit === 'in' ? 6 : 150);
      maxYRef = tipLen;
      const endB = result.endBResult;
      const lOuterB = getLayer(doc, 'END_B_OUTER_CUT', 5);
      const lInnerB = getLayer(doc, 'END_B_INNER_WALL', 6);
      const lScribe = getLayer(doc, 'SCRIBE_0_DEG', 3);

      addLwPolyline(
        doc,
        lOuterB,
        endB.samples.map((s) => ({
          x: s.perimeterPos,
          y: tipLen - (s.zOuter - endB.minZOuter),
        })),
        false
      );
      addLwPolyline(
        doc,
        lInnerB,
        endB.samples.map((s) => ({
          x: s.perimeterPos,
          y: tipLen - (s.zInner - endB.minZOuter),
        })),
        false
      );
      addLine2D(
        doc,
        lScribe,
        0,
        result.samples[0].zOuter - baseZ,
        0,
        tipLen - (endB.samples[0].zOuter - endB.minZOuter)
      );
      addLine2D(
        doc,
        lScribe,
        result.branchPerimeter,
        result.samples[result.samples.length - 1].zOuter - baseZ,
        result.branchPerimeter,
        tipLen - (endB.samples[endB.samples.length - 1].zOuter - endB.minZOuter)
      );
      addText(
        doc,
        lNote,
        `DUAL-END COPE WRAP | TIP-TO-TIP ${(result.tipToTipLength ?? 0).toFixed(2)} ${unit} | CLOCK ${(input.endBRotationDeg ?? 0).toFixed(0)} deg`,
        0,
        tipLen + txtH * 1.4,
        0,
        txtH
      );
    } else {
      addLwPolyline(
        doc,
        lRef,
        [
          { x: 0, y: result.samples[0].zOuter - baseZ },
          { x: 0, y: maxYRef },
          { x: result.branchPerimeter, y: maxYRef },
          {
            x: result.branchPerimeter,
            y: result.samples[result.samples.length - 1].zOuter - baseZ,
          },
        ],
        false
      );
      addText(
        doc,
        lNote,
        `1:1 COPE WRAP | ${input.branch.shape.toUpperCase()} ${input.branch.height}x${input.branch.width}${unit} -> ${input.main.shape.toUpperCase()} ${input.main.height}x${input.main.width}${unit} | ${input.intersectionAngleDeg} deg`,
        0,
        maxYRef + txtH * 0.8,
        0,
        txtH
      );
    }

    for (const frac of [0, 0.25, 0.5, 0.75, 1]) {
      const x = frac * result.branchPerimeter;
      addLine2D(doc, lTicks, x, 0, x, maxYRef);
      addText(doc, lNote, `${Math.round(frac * 360)} deg`, x, -txtH * 1.2, 0, txtH * 0.75);
    }

    return doc;
  }

  // 3D Intersected Main + Branch (+ Dual End B) Solid Surface Assembly
  const lMain = getLayer(doc, 'MAIN_TUBE_3D', 8);
  const lBranch = getLayer(doc, 'BRANCH_TUBE_3D', 4);
  const lSaddleOuter = getLayer(doc, 'SADDLE_OUTER_3D', 5);
  const lSaddleInner = getLayer(doc, 'SADDLE_INNER_3D', 30);
  const lCenter = getLayer(doc, 'CENTERLINES_3D', 2);

  const dualActive = Boolean(result.dualEndEnabled && result.endBResult && input.endB);
  const maxDim = Math.max(
    input.main.height,
    input.main.width,
    input.branch.height,
    input.branch.width,
    unit === 'in' ? 1.0 : 25
  );
  const mainHalfLen = Math.max(maxDim * 1.45, input.mainLength * 0.5);

  // 1. Main Tube / Flat Plate A along X
  if (input.main.shape === 'flat') {
    const pw = maxDim * 1.4;
    const pt = Math.max(input.main.height * 0.25, unit === 'in' ? 0.12 : 3);
    addBox3D(doc, lMain, -mainHalfLen, -pw, -pt, mainHalfLen, pw, 0);
  } else {
    const mainSamples = sampleCrossSection(input.main, 40).points;
    const phiM = input.main.clockingDeg * DEG2RAD;
    const cm = Math.cos(phiM);
    const sm = Math.sin(phiM);
    for (let i = 0; i < mainSamples.length - 1; i++) {
      const s0 = mainSamples[i];
      const s1 = mainSamples[i + 1];
      const y0 = s0.v * cm - s0.u * sm;
      const z0 = s0.v * sm + s0.u * cm;
      const y1 = s1.v * cm - s1.u * sm;
      const z1 = s1.v * sm + s1.u * cm;
      addFace3D(
        doc,
        lMain,
        { x: -mainHalfLen, y: y0, z: z0 },
        { x: mainHalfLen, y: y0, z: z0 },
        { x: mainHalfLen, y: y1, z: z1 },
        { x: -mainHalfLen, y: y1, z: z1 }
      );
    }
  }

  // 2. Branch frame vectors (matching JointProfilingWorkspace & jointProfileMath)
  const alphaRad = input.intersectionAngleDeg * DEG2RAD;
  const wVec = { x: Math.cos(alphaRad), y: 0, z: Math.sin(alphaRad) };
  const topZ = Math.max(result.maxZOuter + maxDim * 1.15, input.branchLength);
  const u0 = { x: -Math.sin(alphaRad), y: 0, z: Math.cos(alphaRad) };
  const v0 = { x: 0, y: 1, z: 0 };
  const phiB = input.branch.clockingDeg * DEG2RAD;
  const cb = Math.cos(phiB);
  const sb = Math.sin(phiB);
  const uVec = {
    x: cb * u0.x + sb * v0.x,
    y: cb * u0.y + sb * v0.y,
    z: cb * u0.z + sb * v0.z,
  };
  const vVec = {
    x: -sb * u0.x + cb * v0.x,
    y: -sb * u0.y + cb * v0.y,
    z: -sb * u0.z + cb * v0.z,
  };

  const endBSamples = dualActive ? result.endBResult!.samples : null;
  const lcc = dualActive ? result.centerToCenterLength ?? topZ + maxDim : topZ;

  const getEndBOuter3D = (sIdx: number): Vec3 => {
    const sbSample = endBSamples![sIdx];
    const zPos = lcc - sbSample.zOuter;
    return {
      x: sbSample.uOuter * uVec.x + sbSample.vOuter * vVec.x + zPos * wVec.x,
      y: input.lateralOffset + sbSample.uOuter * uVec.y + sbSample.vOuter * vVec.y,
      z: sbSample.uOuter * uVec.z + sbSample.vOuter * vVec.z + zPos * wVec.z,
    };
  };

  const getEndBInner3D = (sIdx: number): Vec3 => {
    const sbSample = endBSamples![sIdx];
    const zPos = lcc - sbSample.zInner;
    return {
      x: sbSample.uInner * uVec.x + sbSample.vInner * vVec.x + zPos * wVec.x,
      y: input.lateralOffset + sbSample.uInner * uVec.y + sbSample.vInner * vVec.y,
      z: sbSample.uInner * uVec.z + sbSample.vInner * vVec.z + zPos * wVec.z,
    };
  };

  // Optional Main B in Dual-End Mode
  if (dualActive && input.endB) {
    const endB = input.endB;
    const endBRotRad = (input.endBRotationDeg ?? 0) * DEG2RAD;
    const cr = Math.cos(endBRotRad);
    const sr = Math.sin(endBRotRad);
    const uARot = {
      x: cr * uVec.x - sr * vVec.x,
      y: cr * uVec.y - sr * vVec.y,
      z: cr * uVec.z - sr * vVec.z,
    };
    const vARot = {
      x: sr * uVec.x + cr * vVec.x,
      y: sr * uVec.y + cr * vVec.y,
      z: sr * uVec.z + cr * vVec.z,
    };

    const alphaBRad = endB.intersectionAngleDeg * DEG2RAD;
    const caB = Math.cos(alphaBRad);
    const saB = Math.sin(alphaBRad);
    const xMainB = {
      x: -caB * wVec.x - saB * uARot.x,
      y: -caB * wVec.y - saB * uARot.y,
      z: -caB * wVec.z - saB * uARot.z,
    };
    const yMainB = { x: -vARot.x, y: -vARot.y, z: -vARot.z };
    const zMainB = {
      x: -saB * wVec.x + caB * uARot.x,
      y: -saB * wVec.y + caB * uARot.y,
      z: -saB * wVec.z + caB * uARot.z,
    };
    const mainBCenter = {
      x: lcc * wVec.x - endB.lateralOffset * yMainB.x,
      y: input.lateralOffset + lcc * wVec.y - endB.lateralOffset * yMainB.y,
      z: lcc * wVec.z - endB.lateralOffset * yMainB.z,
    };
    const toWorldB = (lx: number, ly: number, lz: number): Vec3 => ({
      x: mainBCenter.x + lx * xMainB.x + ly * yMainB.x + lz * zMainB.x,
      y: mainBCenter.y + lx * xMainB.y + ly * yMainB.y + lz * zMainB.y,
      z: mainBCenter.z + lx * xMainB.z + ly * yMainB.z + lz * zMainB.z,
    });

    if (endB.main.shape === 'flat') {
      const pw = maxDim * 1.25;
      const pt = Math.max(endB.main.height * 0.25, unit === 'in' ? 0.12 : 3);
      const p000 = toWorldB(-mainHalfLen, -pw, 0);
      const p100 = toWorldB(mainHalfLen, -pw, 0);
      const p110 = toWorldB(mainHalfLen, pw, 0);
      const p010 = toWorldB(-mainHalfLen, pw, 0);
      const p001 = toWorldB(-mainHalfLen, -pw, -pt);
      const p101 = toWorldB(mainHalfLen, -pw, -pt);
      const p111 = toWorldB(mainHalfLen, pw, -pt);
      const p011 = toWorldB(-mainHalfLen, pw, -pt);
      addFace3D(doc, lMain, p000, p100, p110, p010);
      addFace3D(doc, lMain, p001, p011, p111, p101);
      addFace3D(doc, lMain, p000, p100, p101, p001);
      addFace3D(doc, lMain, p110, p010, p011, p111);
    } else {
      const mainBSamples = sampleCrossSection(endB.main, 36).points;
      const phiMB = endB.main.clockingDeg * DEG2RAD;
      const cmB = Math.cos(phiMB);
      const smB = Math.sin(phiMB);
      for (let i = 0; i < mainBSamples.length - 1; i++) {
        const s0 = mainBSamples[i];
        const s1 = mainBSamples[i + 1];
        const y0 = s0.v * cmB - s0.u * smB;
        const z0 = s0.v * smB + s0.u * cmB;
        const y1 = s1.v * cmB - s1.u * smB;
        const z1 = s1.v * smB + s1.u * cmB;
        addFace3D(
          doc,
          lMain,
          toWorldB(-mainHalfLen, y0, z0),
          toWorldB(mainHalfLen, y0, z0),
          toWorldB(mainHalfLen, y1, z1),
          toWorldB(-mainHalfLen, y1, z1)
        );
      }
    }

    addLine3D(
      doc,
      lCenter,
      toWorldB(-mainHalfLen * 1.1, 0, 0),
      toWorldB(mainHalfLen * 1.1, 0, 0)
    );
  }

  // 3. Branch Outer Surface Mesh + Saddle Cut Curves
  const step = 3;
  for (let i = 0; i < result.samples.length - 1; i += step) {
    const idxB = Math.min(result.samples.length - 1, i + step);
    const a = result.samples[i];
    const b = result.samples[idxB];
    const topA = endBSamples
      ? getEndBOuter3D(i)
      : {
          x: a.uOuter * uVec.x + a.vOuter * vVec.x + topZ * wVec.x,
          y: input.lateralOffset + a.uOuter * uVec.y + a.vOuter * vVec.y,
          z: a.uOuter * uVec.z + a.vOuter * vVec.z + topZ * wVec.z,
        };
    const topB = endBSamples
      ? getEndBOuter3D(idxB)
      : {
          x: b.uOuter * uVec.x + b.vOuter * vVec.x + topZ * wVec.x,
          y: input.lateralOffset + b.uOuter * uVec.y + b.vOuter * vVec.y,
          z: b.uOuter * uVec.z + b.vOuter * vVec.z + topZ * wVec.z,
        };
    addFace3D(doc, lBranch, a.point3DOuter, b.point3DOuter, topB, topA);
  }

  addPolyline3D(
    doc,
    lSaddleOuter,
    result.samples.map((s) => s.point3DOuter),
    true
  );
  addPolyline3D(
    doc,
    lSaddleInner,
    result.samples.map((s) => s.point3DInner),
    true
  );

  if (endBSamples) {
    addPolyline3D(
      doc,
      lSaddleOuter,
      endBSamples.map((_, i) => getEndBOuter3D(i)),
      true
    );
    addPolyline3D(
      doc,
      lSaddleInner,
      endBSamples.map((_, i) => getEndBInner3D(i)),
      true
    );
    addLine3D(doc, lCenter, result.samples[0].point3DOuter, getEndBOuter3D(0));
  }

  // Main & Branch centerlines
  addLine3D(doc, lCenter, { x: -mainHalfLen * 1.1, y: 0, z: 0 }, { x: mainHalfLen * 1.1, y: 0, z: 0 });
  addLine3D(
    doc,
    lCenter,
    { x: 0, y: input.lateralOffset, z: 0 },
    {
      x: (dualActive ? lcc : topZ) * wVec.x,
      y: input.lateralOffset,
      z: (dualActive ? lcc : topZ) * wVec.z,
    }
  );

  return doc;
}

export function exportJointCAD(
  input: JointProfileInput,
  result: JointProfileResult,
  unit: UnitSystem,
  dimension: CadDimension,
  format: CadFormat
) {
  const doc = buildJointCadDocument(input, result, unit, dimension);
  const payload = serializeCadDocument(doc, format);
  const base = result.dualEndEnabled
    ? `joint-dual-cope-${input.branch.shape}-${input.intersectionAngleDeg}deg`
    : `joint-cope-${input.branch.shape}-${input.intersectionAngleDeg}deg`;
  triggerCadDownload(`${base}-${dimension}.${format}`, payload, format);
}

// ============================================================================
// 4. ROLLCAGE & CHASSIS BUILDER (2D 3-VIEW + FLAT PANELS, 3D SPACEFRAME)
// ============================================================================

function computeSegmentBasis(dir: Vec3): { u: Vec3; v: Vec3 } {
  const lenD = Math.hypot(dir.x, dir.y, dir.z) || 1;
  const dx = dir.x / lenD;
  const dy = dir.y / lenD;
  const dz = dir.z / lenD;
  const ref = Math.abs(dz) < 0.9 ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 };
  // u = normalize(dir x ref)
  let ux = dy * ref.z - dz * ref.y;
  let uy = dz * ref.x - dx * ref.z;
  let uz = dx * ref.y - dy * ref.x;
  const lu = Math.hypot(ux, uy, uz) || 1;
  ux /= lu;
  uy /= lu;
  uz /= lu;
  // v = normalize(dir x u)
  let vx = dy * uz - dz * uy;
  let vy = dz * ux - dx * uz;
  let vz = dx * uy - dy * ux;
  const lv = Math.hypot(vx, vy, vz) || 1;
  vx /= lv;
  vy /= lv;
  vz /= lv;
  return { u: { x: ux, y: uy, z: uz }, v: { x: vx, y: vy, z: vz } };
}

function addMiteredSegmentMesh3D(
  doc: CadDocument,
  layer: Layer,
  pA: Vec3,
  pB: Vec3,
  radius: number,
  isSquare: boolean,
  clipStartZ: number | null,
  clipEndZ: number | null
) {
  const dx = pB.x - pA.x;
  const dy = pB.y - pA.y;
  const dz = pB.z - pA.z;
  const segLen = Math.hypot(dx, dy, dz);
  if (segLen < 1e-4) return;
  const dir = { x: dx / segLen, y: dy / segLen, z: dz / segLen };
  const { u, v } = computeSegmentBasis(dir);
  const sides = isSquare ? 4 : 14;

  const ringPts = (center: Vec3, isStart: boolean, isEnd: boolean): Vec3[] => {
    const out: Vec3[] = [];
    for (let i = 0; i < sides; i++) {
      const ang = isSquare
        ? ((i + 0.5) / 4) * Math.PI * 2
        : (i / sides) * Math.PI * 2;
      const scale = isSquare ? radius * Math.SQRT2 : radius;
      const c = Math.cos(ang) * scale;
      const s = Math.sin(ang) * scale;
      let px = center.x + u.x * c + v.x * s;
      let py = center.y + u.y * c + v.y * s;
      let pz = center.z + u.z * c + v.z * s;

      if (isStart && clipStartZ !== null && Math.abs(dir.z) > 0.12) {
        const t = (clipStartZ - pz) / dir.z;
        px += dir.x * t;
        py += dir.y * t;
        pz = clipStartZ;
      } else if (isEnd && clipEndZ !== null && Math.abs(dir.z) > 0.12) {
        const t = (clipEndZ - pz) / dir.z;
        px += dir.x * t;
        py += dir.y * t;
        pz = clipEndZ;
      }
      out.push({ x: px, y: py, z: pz });
    }
    return out;
  };

  const rA = ringPts(pA, true, false);
  const rB = ringPts(pB, false, true);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    addFace3D(doc, layer, rA[i], rA[j], rB[j], rB[i]);
  }
}

export function buildCageCadDocument(
  input: CageAssemblyInput,
  result: CageAssemblyResult,
  unit: UnitSystem,
  dimension: CadDimension
): CadDocument {
  const doc = createCadDocument(unit, input.projectName);
  const scaleMmToUnit = unit === 'in' ? 1 / 25.4 : 1;

  if (dimension === '2d') {
    const lSide = getLayer(doc, 'CAGE_SIDE_XZ', 4);
    const lTop = getLayer(doc, 'CAGE_TOP_XY', 5);
    const lFront = getLayer(doc, 'CAGE_FRONT_YZ', 3);
    const lCenter = getLayer(doc, 'CENTERLINES_2D', 2);
    const lPlates = getLayer(doc, 'PLATES_2D', 30);
    const lPanels = getLayer(doc, 'FABRICATED_PANELS_2D', 6);
    const lNote = getLayer(doc, 'ANNOTATIONS', 7);

    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity,
      minZ = Infinity,
      maxZ = -Infinity;
    for (const m of result.members) {
      for (const p of m.points3D) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
        if (p.z < minZ) minZ = p.z;
        if (p.z > maxZ) maxZ = p.z;
      }
    }
    if (!isFinite(minX)) return doc;

    const spanX = Math.max(unit === 'in' ? 20 : 500, maxX - minX);
    const spanY = Math.max(unit === 'in' ? 20 : 500, maxY - minY);
    const spanZ = Math.max(unit === 'in' ? 20 : 500, maxZ - minZ);
    const gap = Math.max(unit === 'in' ? 10 : 250, Math.min(spanX, spanY) * 0.25);
    const txtH = Math.max(unit === 'in' ? 1.0 : 25, spanX * 0.016);

    const draw2DTubeOutline = (
      layer: Layer,
      pts: Array<{ x: number; y: number }>,
      radius: number
    ) => {
      if (pts.length < 2) return;
      addLwPolyline(doc, lCenter, pts, false);
      const left: Array<{ x: number; y: number }> = [];
      const right: Array<{ x: number; y: number }> = [];
      for (let i = 0; i < pts.length; i++) {
        const p0 = pts[Math.max(0, i - 1)];
        const p1 = pts[Math.min(pts.length - 1, i + 1)];
        const dx = p1.x - p0.x;
        const dy = p1.y - p0.y;
        const l = Math.hypot(dx, dy);
        if (l < 1e-4) {
          left.push(pts[i]);
          right.push(pts[i]);
          continue;
        }
        const nx = (-dy / l) * radius;
        const ny = (dx / l) * radius;
        left.push({ x: pts[i].x + nx, y: pts[i].y + ny });
        right.push({ x: pts[i].x - nx, y: pts[i].y - ny });
      }
      addLwPolyline(doc, layer, left, false);
      addLwPolyline(doc, layer, right, false);
    };

    // 1. Side Elevation (X, Z) shifted so min=(0,0)
    const sideOx = -minX;
    const sideOy = -minZ;
    addText(
      doc,
      lNote,
      `SIDE ELEVATION (X-Z) | ${input.projectName} | ${input.ruleStandard.toUpperCase()}`,
      0,
      spanZ + txtH * 2,
      0,
      txtH
    );

    // 2. Top Plan (X, Y) positioned cleanly below Side Elevation
    const topOx = -minX;
    const topOy = -gap - maxY;
    addText(doc, lNote, 'TOP PLAN (X-Y)', 0, topOy + maxY + txtH * 1.6, 0, txtH);

    // 3. Front Elevation (Y, Z) positioned cleanly to the right of Side Elevation
    const frontOx = spanX + gap - minY;
    const frontOy = -minZ;
    addText(
      doc,
      lNote,
      'FRONT VIEW (Y-Z)',
      frontOx + minY,
      spanZ + txtH * 2,
      0,
      txtH
    );

    for (const m of result.members) {
      if (m.points3D.length < 2) continue;
      const r = m.spec.outerDiameter * 0.5;
      draw2DTubeOutline(
        lSide,
        m.points3D.map((p) => ({ x: p.x + sideOx, y: p.z + sideOy })),
        r
      );
      draw2DTubeOutline(
        lTop,
        m.points3D.map((p) => ({ x: p.x + topOx, y: p.y + topOy })),
        r
      );
      draw2DTubeOutline(
        lFront,
        m.points3D.map((p) => ({ x: p.y + frontOx, y: p.z + frontOy })),
        r
      );

      if (!input.kitSpec) {
        const ends = [
          { pt: m.points3D[0], miter: m.startPlateMiter },
          { pt: m.points3D[m.points3D.length - 1], miter: m.endPlateMiter },
        ];
        for (const e of ends) {
          if (!e.miter) continue;
          const ps = Math.max(e.miter.plateSizeMm * scaleMmToUnit, r * 4.2);
          const pt = (unit === 'in' ? 8 / 25.4 : 8);
          addLwPolyline(
            doc,
            lPlates,
            [
              { x: e.pt.x + sideOx - ps * 0.5, y: e.pt.z + sideOy - pt },
              { x: e.pt.x + sideOx + ps * 0.5, y: e.pt.z + sideOy - pt },
              { x: e.pt.x + sideOx + ps * 0.5, y: e.pt.z + sideOy },
              { x: e.pt.x + sideOx - ps * 0.5, y: e.pt.z + sideOy },
            ],
            true
          );
          addLwPolyline(
            doc,
            lPlates,
            [
              { x: e.pt.x + topOx - ps * 0.5, y: e.pt.y + topOy - ps * 0.5 },
              { x: e.pt.x + topOx + ps * 0.5, y: e.pt.y + topOy - ps * 0.5 },
              { x: e.pt.x + topOx + ps * 0.5, y: e.pt.y + topOy + ps * 0.5 },
              { x: e.pt.x + topOx - ps * 0.5, y: e.pt.y + topOy + ps * 0.5 },
            ],
            true
          );
        }
      }
    }

    // 4. Flat sheet-metal panels & mounting plate blanks below Top Plan
    if (result.fabricatedPanels && result.fabricatedPanels.length > 0) {
      let curX = 0;
      const baseTopY = topOy + minY - gap;
      addText(
        doc,
        lNote,
        'FABRICATED SHEET / PLATE FLAT BLANKS (1:1 CUTTING LAYOUT)',
        0,
        baseTopY + txtH * 1.4,
        0,
        txtH
      );
      for (const panel of result.fabricatedPanels) {
        const w = panel.flatLengthMm * scaleMmToUnit;
        const h = panel.widthMm * scaleMmToUnit;
        const t = panel.thicknessMm * scaleMmToUnit;
        addLwPolyline(
          doc,
          lPanels,
          [
            { x: curX, y: baseTopY - h },
            { x: curX + w, y: baseTopY - h },
            { x: curX + w, y: baseTopY },
            { x: curX, y: baseTopY },
          ],
          true
        );
        if (panel.bendsCount > 0) {
          for (let b = 1; b <= panel.bendsCount; b++) {
            const bx = curX + (w * b) / (panel.bendsCount + 1);
            addLine2D(doc, lPlates, bx, baseTopY - h, bx, baseTopY);
          }
        }
        addText(
          doc,
          lNote,
          `${panel.name} (${w.toFixed(1)}x${h.toFixed(1)}x${t.toFixed(2)} ${unit})`,
          curX,
          baseTopY - h - txtH * 1.2,
          0,
          txtH * 0.7
        );
        curX += w + gap * 0.45;
      }
    }

    return doc;
  }

  // 3D Full Rollcage / Tubular Chassis CAD Spaceframe
  const lCenter = getLayer(doc, 'CENTERLINES_3D', 2);
  const lPrimary = getLayer(doc, 'PRIMARY_TUBES_3D', 4);
  const lSecondary = getLayer(doc, 'SECONDARY_TUBES_3D', 5);
  const lRhs = getLayer(doc, 'CHASSIS_RHS_3D', 3);
  const lPlates = getLayer(doc, 'MOUNTING_PLATES_3D', 30);
  const lPanels = getLayer(doc, 'PANELS_3D', 8);

  const isEscortPrep = result.members.some((m) => m.spec.id === 'es22');
  const plateThick = unit === 'in' ? 8 / 25.4 : 8;

  for (const m of result.members) {
    if (m.points3D.length < 2) continue;
    addPolyline3D(doc, lCenter, m.points3D, false);

    const isSquare = m.spec.shape === 'square';
    const tubeLayer = isSquare
      ? lRhs
      : m.spec.role === 'hoop' || m.spec.role === 'pillar' || m.spec.role === 'rear-strut'
        ? lPrimary
        : lSecondary;
    const radius = m.spec.outerDiameter * 0.5;

    for (let i = 0; i < m.points3D.length - 1; i++) {
      const clipStartZ =
        !input.kitSpec && i === 0 && m.startPlateMiter ? m.points3D[0].z : null;
      const clipEndZ =
        !input.kitSpec && i === m.points3D.length - 2 && m.endPlateMiter
          ? m.points3D[m.points3D.length - 1].z
          : null;
      addMiteredSegmentMesh3D(
        doc,
        tubeLayer,
        m.points3D[i],
        m.points3D[i + 1],
        radius,
        isSquare,
        clipStartZ,
        clipEndZ
      );
    }

    if (!input.kitSpec) {
      const endConfigs = [
        {
          pt: m.points3D[0],
          miter: m.startPlateMiter,
          coped: Boolean(m.startCope || m.spec.copeStart),
        },
        {
          pt: m.points3D[m.points3D.length - 1],
          miter: m.endPlateMiter,
          coped: Boolean(m.endCope || m.spec.copeEnd),
        },
      ];
      for (const cfg of endConfigs) {
        if (!cfg.miter && (cfg.coped || cfg.pt.z > (unit === 'in' ? 0.35 : 8))) continue;
        const ps = Math.max(
          (cfg.miter?.plateSizeMm ?? m.spec.outerDiameter * 2.2 * (unit === 'in' ? 25.4 : 1)) *
            scaleMmToUnit,
          radius * 4.4
        );
        addBox3D(
          doc,
          lPlates,
          cfg.pt.x - ps * 0.5,
          cfg.pt.y - ps * 0.5,
          cfg.pt.z - plateThick,
          cfg.pt.x + ps * 0.5,
          cfg.pt.y + ps * 0.5,
          cfg.pt.z
        );
      }
    }
  }

  // Optional 3D Escort sump guard & rear axle reference
  if (isEscortPrep && !input.kitSpec) {
    const nodeById = new Map(input.nodes.map((n) => [n.id, n]));
    const sgC = nodeById.get('SGC_BL');
    const sgR = nodeById.get('SGR_BL');
    const axL = nodeById.get('AX_LL');
    const axR = nodeById.get('AX_LR');
    if (sgC && sgR) {
      const gw = 380 * scaleMmToUnit;
      const gt = 10 * scaleMmToUnit;
      const zMid = (sgC.z + sgR.z) * 0.5 - 12 * scaleMmToUnit;
      addBox3D(
        doc,
        lPanels,
        Math.min(sgC.x, sgR.x) - 180 * scaleMmToUnit,
        -gw * 0.5,
        zMid - gt * 0.5,
        Math.max(sgC.x, sgR.x) + 210 * scaleMmToUnit,
        gw * 0.5,
        zMid + gt * 0.5
      );
    }
    if (axL && axR) {
      addMiteredSegmentMesh3D(
        doc,
        lPanels,
        { x: axL.x, y: axL.y, z: axL.z },
        { x: axR.x, y: axR.y, z: axR.z },
        32 * scaleMmToUnit,
        false,
        null,
        null
      );
    }
  }

  // Optional 3D Locost Chassis floor pan & tunnel plates when kitSpec is active
  if (input.kitSpec) {
    const nodeById = new Map(input.nodes.map((n) => [n.id, n]));
    const rbl = nodeById.get('RBL');
    const rbr = nodeById.get('RBR');
    const mbl = nodeById.get('MBL');
    const mbr = nodeById.get('MBR');
    const sbl = nodeById.get('SBL');
    const sbr = nodeById.get('SBR');
    const ebl = nodeById.get('EBL');
    const ebr = nodeById.get('EBR');
    if (mbl && mbr && sbl && sbr) {
      addFace3D(doc, lPanels, mbr, mbl, sbl, sbr);
    }
    if (rbl && rbr && mbl && mbr) {
      addFace3D(doc, lPanels, rbr, rbl, mbl, mbr);
    }
    if (sbl && sbr && ebl && ebr) {
      addFace3D(doc, lPanels, sbr, sbl, ebl, ebr);
    }
  }

  return doc;
}

export function exportCageCAD(
  input: CageAssemblyInput,
  result: CageAssemblyResult,
  unit: UnitSystem,
  dimension: CadDimension,
  format: CadFormat
) {
  const doc = buildCageCadDocument(input, result, unit, dimension);
  const payload = serializeCadDocument(doc, format);
  const slug = slugify(input.projectName);
  const name =
    dimension === '2d'
      ? `${slug}-2d-views-and-plates.${format}`
      : `${slug}-3d-spaceframe.${format}`;
  triggerCadDownload(name, payload, format);
}

// ============================================================================
// 5. PLATE & SHEET ROLLING (2D FLAT BLANK / CONE FAN, 3D ROLLED SHELL)
// ============================================================================

export function buildRollingCadDocument(
  input: PlateRollInput,
  result: PlateRollResult,
  unit: UnitSystem,
  dimension: CadDimension
): CadDocument {
  const doc = createCadDocument(unit, `Plate Rolling - ${input.profileType.toUpperCase()}`);
  const txtH = Math.max(
    unit === 'in' ? 0.14 : 3.5,
    Math.min(result.blankWidth, result.blankHeight) * 0.03
  );

  if (dimension === '2d') {
    const lOuter = getLayer(doc, 'CUT_OUTER', 7);
    const lTrim = getLayer(doc, 'PREBEND_TRIM', 30);
    const lScribe = getLayer(doc, 'ROLL_SCRIBE', 5);
    const lSection = getLayer(doc, 'ROLLED_CROSS_SECTION', 4);
    const lNote = getLayer(doc, 'ANNOTATIONS', 3);

    if (input.profileType === 'cone' && result.coneLayout) {
      const cone = result.coneLayout;
      const pts = input.includePrebendTrim && cone.trimPts ? cone.trimPts : cone.flatPts;
      let minX = Infinity;
      for (const p of pts) {
        if (p.x < minX) minX = p.x;
      }
      const offX = -minX;
      addLwPolyline(
        doc,
        lOuter,
        pts.map((p) => ({ x: p.x + offX, y: p.y })),
        true
      );
      if (input.includePrebendTrim && cone.trimPts) {
        addLwPolyline(
          doc,
          lTrim,
          cone.flatPts.map((p) => ({ x: p.x + offX, y: p.y })),
          true
        );
      }
      // Radial roll scribe lines across the net cone fan (25%, 50%, 75%)
      const halfCount = Math.floor(cone.flatPts.length / 2);
      if (halfCount > 4) {
        for (const frac of [0.25, 0.5, 0.75]) {
          const iOuter = Math.round(frac * (halfCount - 1));
          const iInner = cone.flatPts.length - 1 - iOuter;
          const pOut = cone.flatPts[iOuter];
          const pIn = cone.flatPts[iInner];
          if (pOut && pIn) {
            addLine2D(
              doc,
              lScribe,
              pIn.x + offX,
              pIn.y,
              pOut.x + offX,
              pOut.y
            );
          }
        }
      }
      addText(
        doc,
        lNote,
        `CONE FLAT TEMPLATE: OD ${result.majorOD.toFixed(2)} -> ${result.minorOD.toFixed(2)} ${unit} | R1=${cone.neutralR1.toFixed(2)} | R2=${cone.neutralR2.toFixed(2)} | Sector ${cone.sectorAngleDeg.toFixed(2)} deg | Chord ${cone.chordWidth.toFixed(2)} ${unit}`,
        0,
        result.blankHeight + txtH * 1.4,
        0,
        txtH
      );
    } else {
      const blankW = result.cutWidthWithTrim;
      const blankH = result.blankHeight;
      addLwPolyline(
        doc,
        lOuter,
        [
          { x: 0, y: 0 },
          { x: blankW, y: 0 },
          { x: blankW, y: blankH },
          { x: 0, y: blankH },
        ],
        true
      );

      // Quarter-arc scribe lines along net rolled circumference
      const trimOff = input.includePrebendTrim ? result.flatSpotPerEdge : 0;
      if (input.includePrebendTrim) {
        addLine2D(doc, lTrim, trimOff, 0, trimOff, blankH);
        addLine2D(doc, lTrim, blankW - trimOff, 0, blankW - trimOff, blankH);
      }
      for (const frac of [0.25, 0.5, 0.75]) {
        const sx = trimOff + result.targetNeutralArcLength * frac;
        addLine2D(doc, lScribe, sx, 0, sx, blankH);
      }
      addText(
        doc,
        lNote,
        `ROLLED BLANK: ${blankW.toFixed(2)} x ${blankH.toFixed(2)} ${unit} | T=${input.thickness}${unit} | OD=${result.majorOD.toFixed(2)} | ID=${result.majorID.toFixed(2)} | K=${result.effectiveKFactor.toFixed(3)}`,
        0,
        blankH + txtH * 1.4,
        0,
        txtH
      );
    }

    // Rolled end-view cross section below flat blank
    if (result.crossSectionOuter.length >= 2 && result.crossSectionInner.length >= 2) {
      const rOut = result.majorOD * 0.5;
      const cx = rOut;
      const cy = -rOut - Math.max(txtH * 4, result.blankHeight * 0.25);
      const poly = [
        ...result.crossSectionOuter.map((p) => ({ x: p.x + cx, y: p.y + cy })),
        ...result.crossSectionInner
          .slice()
          .reverse()
          .map((p) => ({ x: p.x + cx, y: p.y + cy })),
      ];
      addLwPolyline(doc, lSection, poly, input.profileType !== 'cylinder');
      addText(
        doc,
        lNote,
        `ROLLED CROSS SECTION (OVER-ROLL TARGET ID ${result.overRollTargetID.toFixed(2)} ${unit})`,
        0,
        cy + rOut + txtH * 0.9,
        0,
        txtH * 0.9
      );
    }
    return doc;
  }

  // 3D Rolled Shell Solid (Face3D outer wall, inner wall, and end caps)
  const lOut3d = getLayer(doc, 'ROLLED_OUTER_WALL', 7);
  const lIn3d = getLayer(doc, 'ROLLED_INNER_WALL', 4);
  const lCap3d = getLayer(doc, 'ROLLED_END_CAPS', 3);

  const sweepDeg =
    input.profileType === 'cylinder'
      ? 360
      : Math.min(360, Math.max(15, input.sweepAngleDeg));
  const gapAngleRad =
    input.weldRootGap > 0
      ? Math.min(0.35, input.weldRootGap / Math.max(0.5, result.majorMeanD * 0.5))
      : 0;
  const effRad = Math.max(0.15, sweepDeg * DEG2RAD - gapAngleRad);
  const startRad = Math.PI * 0.5 + (Math.PI * 2 - effRad) * 0.5;
  const steps = 64;

  const rOutMajor = result.majorOD * 0.5;
  const rInMajor = result.majorID * 0.5;
  const rOutMinor = input.profileType === 'cone' ? result.minorOD * 0.5 : rOutMajor;
  const rInMinor = input.profileType === 'cone' ? result.minorID * 0.5 : rInMajor;
  const len = input.length;

  for (let i = 0; i < steps; i++) {
    const a0 = startRad + (i / steps) * effRad;
    const a1 = startRad + ((i + 1) / steps) * effRad;
    const c0 = Math.cos(a0);
    const s0 = Math.sin(a0);
    const c1 = Math.cos(a1);
    const s1 = Math.sin(a1);

    // Outer wall along Z = 0..len
    addFace3D(
      doc,
      lOut3d,
      { x: rOutMajor * c0, y: rOutMajor * s0, z: 0 },
      { x: rOutMajor * c1, y: rOutMajor * s1, z: 0 },
      { x: rOutMinor * c1, y: rOutMinor * s1, z: len },
      { x: rOutMinor * c0, y: rOutMinor * s0, z: len }
    );
    // Inner wall
    addFace3D(
      doc,
      lIn3d,
      { x: rInMajor * c1, y: rInMajor * s1, z: 0 },
      { x: rInMajor * c0, y: rInMajor * s0, z: 0 },
      { x: rInMinor * c0, y: rInMinor * s0, z: len },
      { x: rInMinor * c1, y: rInMinor * s1, z: len }
    );
    // End ring faces at z=0 and z=len
    addFace3D(
      doc,
      lCap3d,
      { x: rInMajor * c0, y: rInMajor * s0, z: 0 },
      { x: rInMajor * c1, y: rInMajor * s1, z: 0 },
      { x: rOutMajor * c1, y: rOutMajor * s1, z: 0 },
      { x: rOutMajor * c0, y: rOutMajor * s0, z: 0 }
    );
    addFace3D(
      doc,
      lCap3d,
      { x: rOutMinor * c0, y: rOutMinor * s0, z: len },
      { x: rOutMinor * c1, y: rOutMinor * s1, z: len },
      { x: rInMinor * c1, y: rInMinor * s1, z: len },
      { x: rInMinor * c0, y: rInMinor * s0, z: len }
    );
  }

  return doc;
}

export function exportRollingCAD(
  input: PlateRollInput,
  result: PlateRollResult,
  unit: UnitSystem,
  dimension: CadDimension,
  format: CadFormat
) {
  const doc = buildRollingCadDocument(input, result, unit, dimension);
  const payload = serializeCadDocument(doc, format);
  const name =
    dimension === '2d'
      ? `rolled-${input.profileType}-flat-blank.${format}`
      : `rolled-${input.profileType}-3d-shell.${format}`;
  triggerCadDownload(name, payload, format);
}

// ============================================================================
// 6. JAW SHRINKER / STRETCHER (2D FLAT STRIP + SWEEP CHECK, 3D CURVED SECTION)
// ============================================================================

export function buildShrinkStretchCadDocument(
  input: ShrinkStretchInput,
  result: ShrinkStretchResult,
  unit: UnitSystem,
  dimension: CadDimension
): CadDocument {
  const doc = createCadDocument(unit, `Jaw Shrinker Stretcher - ${input.mode.toUpperCase()}`);
  const txtH = Math.max(
    unit === 'in' ? 0.14 : 3.5,
    Math.min(result.flatStripCutLength, result.formedBoundingHeight + 40) * 0.028
  );

  if (dimension === '2d') {
    const lStrip = getLayer(doc, 'FLAT_STRIP_OUTER', 7);
    const lBend = getLayer(doc, 'BRAKE_BEND_LINES', 2);
    const lTrim = getLayer(doc, 'END_TRIM_ALLOWANCE', 30);
    const lShrink = getLayer(doc, 'JAW_SHRINK_MARKS', 1);
    const lStretch = getLayer(doc, 'JAW_STRETCH_MARKS', 3);
    const lSweep = getLayer(doc, 'FORMED_SWEEP_CHECK', 4);
    const lNote = getLayer(doc, 'ANNOTATIONS', 5);

    const len = result.flatStripCutLength;
    const wid = result.flatStripWidth;
    const trim = input.trimAllowancePerEnd;

    // 1. Pre-bend Flat Strip Blank at Y = 0..wid
    addLwPolyline(
      doc,
      lStrip,
      [
        { x: 0, y: 0 },
        { x: len, y: 0 },
        { x: len, y: wid },
        { x: 0, y: wid },
      ],
      true
    );

    // Brake bend lines along strip length
    for (const yOff of result.bendLineOffsets) {
      addLine2D(doc, lBend, 0, yOff, len, yOff);
    }

    // Optional trim lines
    if (trim > 0) {
      addLine2D(doc, lTrim, trim, 0, trim, wid);
      addLine2D(doc, lTrim, len - trim, 0, len - trim, wid);
    }

    // Jaw bite pitch tick marks along flange edge (Y = 0..jawBiteDepth)
    const tickH = Math.min(wid * 0.35, input.jawBiteDepth);
    for (const m of result.hitMarkPositions) {
      addLine2D(
        doc,
        m.action === 'shrink' ? lShrink : lStretch,
        m.x,
        0,
        m.x,
        tickH
      );
    }

    addText(
      doc,
      lNote,
      `PRE-BEND FLAT STRIP: ${len.toFixed(2)} x ${wid.toFixed(2)} ${unit} | T=${input.thickness}${unit} | ${input.sectionType.toUpperCase()} | ${result.totalEstimatedHits} JAW HITS (${result.recommendedPasses} PASSES)`,
      0,
      wid + txtH * 1.4,
      0,
      txtH
    );

    // 2. 1:1 Formed Curve Verification Pattern below flat strip
    const yOffSweep = -result.formedBoundingHeight - Math.max(txtH * 4, wid * 1.2);
    const closedArch = [
      ...result.formedHeelPts.map((p) => ({ x: p.x, y: p.y + yOffSweep })),
      ...result.formedEdgePts
        .slice()
        .reverse()
        .map((p) => ({ x: p.x, y: p.y + yOffSweep })),
    ];
    addLwPolyline(doc, lSweep, closedArch, true);
    addText(
      doc,
      lNote,
      `1:1 FORMED CURVE CHECK: R_HEEL=${result.primaryZone.heelRadius.toFixed(1)}${unit} | SWEEP ${input.sweepAngleDeg} deg | CHORD=${result.formedChordLength.toFixed(1)}${unit} | EDGE DELTA=${result.totalEdgeDeltaLength.toFixed(2)}${unit}`,
      0,
      yOffSweep + result.formedBoundingHeight + txtH * 1.0,
      0,
      txtH * 0.9
    );

    return doc;
  }

  // 3D Swept Curved L-Angle / U-Channel Shell
  const lFlange = getLayer(doc, 'CURVED_FLANGE_3D', 4);
  const lWeb = getLayer(doc, 'STANDING_WEB_3D', 5);
  const t = input.thickness;
  const hw = input.webHeight;
  const heelPts = result.formedHeelPts;
  const edgePts = result.formedEdgePts;

  for (let i = 0; i < heelPts.length - 1; i++) {
    const h0 = heelPts[i];
    const h1 = heelPts[i + 1];
    const e0 = edgePts[i];
    const e1 = edgePts[i + 1];

    // Horizontal lower flange (z = 0 and z = t)
    addFace3D(
      doc,
      lFlange,
      { x: h0.x, y: h0.y, z: 0 },
      { x: h1.x, y: h1.y, z: 0 },
      { x: e1.x, y: e1.y, z: 0 },
      { x: e0.x, y: e0.y, z: 0 }
    );
    addFace3D(
      doc,
      lFlange,
      { x: h0.x, y: h0.y, z: t },
      { x: e0.x, y: e0.y, z: t },
      { x: e1.x, y: e1.y, z: t },
      { x: h1.x, y: h1.y, z: t }
    );
    // Outer flange lip rim
    addFace3D(
      doc,
      lFlange,
      { x: e0.x, y: e0.y, z: 0 },
      { x: e1.x, y: e1.y, z: 0 },
      { x: e1.x, y: e1.y, z: t },
      { x: e0.x, y: e0.y, z: t }
    );

    // Standing vertical web along heel (z = 0..hw)
    addFace3D(
      doc,
      lWeb,
      { x: h0.x, y: h0.y, z: 0 },
      { x: h1.x, y: h1.y, z: 0 },
      { x: h1.x, y: h1.y, z: hw },
      { x: h0.x, y: h0.y, z: hw }
    );

    // Optional top flange for U-Channel
    if (input.sectionType === 'u-channel') {
      addFace3D(
        doc,
        lFlange,
        { x: h0.x, y: h0.y, z: hw },
        { x: h1.x, y: h1.y, z: hw },
        { x: e1.x, y: e1.y, z: hw },
        { x: e0.x, y: e0.y, z: hw }
      );
      addFace3D(
        doc,
        lFlange,
        { x: e0.x, y: e0.y, z: hw - t },
        { x: e1.x, y: e1.y, z: hw - t },
        { x: e1.x, y: e1.y, z: hw },
        { x: e0.x, y: e0.y, z: hw }
      );
    }
  }

  return doc;
}

export function exportShrinkStretchCAD(
  input: ShrinkStretchInput,
  result: ShrinkStretchResult,
  unit: UnitSystem,
  dimension: CadDimension,
  format: CadFormat
) {
  const doc = buildShrinkStretchCadDocument(input, result, unit, dimension);
  const payload = serializeCadDocument(doc, format);
  const name =
    dimension === '2d'
      ? `shrink-stretch-${input.mode}-flat-and-sweep.${format}`
      : `shrink-stretch-${input.mode}-3d-section.${format}`;
  triggerCadDownload(name, payload, format);
}

function addCirclePoly2D(
  doc: CadDocument,
  layer: Layer,
  cx: number,
  cy: number,
  diameter: number,
  segs = 36
) {
  const r = diameter * 0.5;
  if (r <= 1e-4) return;
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
  }
  addLwPolyline(doc, layer, pts, true);
}

// ============================================================================
// 7. PANEL FORMING (BEAD ROLL / DIMPLE DIE / JOGGLE & PLUG WELD)
// ============================================================================

export function buildPanelFormingCadDocument(
  input: PanelFormingInput,
  result: PanelFormingResult,
  unit: UnitSystem,
  dimension: CadDimension
): CadDocument {
  const doc = createCadDocument(unit, `Panel Forming - ${input.mode.toUpperCase()}`);
  const w = result.cutWidth;
  const l = result.cutLength;
  const t = input.thickness;
  const txtH = Math.max(unit === 'in' ? 0.14 : 3.5, Math.min(w, l) * 0.032);

  if (dimension === '2d') {
    const lCut = getLayer(doc, 'PANEL_CUT_OUTER', 7);
    const lBead = getLayer(doc, 'BEAD_CENTERLINES', 4);
    const lBeadEdge = getLayer(doc, 'BEAD_WIDTH_ZONE', 5);
    const lHoles = getLayer(doc, 'PILOT_AND_PLUG_HOLES', 1);
    const lBell = getLayer(doc, 'DIMPLE_FLARE_BELL', 3);
    const lBend = getLayer(doc, 'JOGGLE_BEND_LINES', 2);
    const lNote = getLayer(doc, 'ANNOTATIONS', 8);

    addLwPolyline(
      doc,
      lCut,
      [
        { x: 0, y: 0 },
        { x: w, y: 0 },
        { x: w, y: l },
        { x: 0, y: l },
      ],
      true
    );

    if (input.mode === 'bead-roll') {
      const scaleX = w / Math.max(1e-6, result.finishedWidth);
      for (const b of result.beads) {
        const cx = b.centerX * scaleX;
        addLine2D(doc, lBead, cx, b.startY, cx, b.endY);
        const hw = input.beadWidth * 0.5;
        addLine2D(doc, lBeadEdge, cx - hw, b.startY, cx - hw, b.endY);
        addLine2D(doc, lBeadEdge, cx + hw, b.startY, cx + hw, b.endY);
      }
      addText(
        doc,
        lNote,
        `PRE-BEAD SHEAR BLANK: ${w.toFixed(2)} x ${l.toFixed(2)} ${unit} (TARGET FINISHED ${result.finishedWidth.toFixed(1)} ${unit} | PULL ALLOWANCE +${result.totalBeadPull.toFixed(2)} ${unit})`,
        0,
        l + txtH * 1.4,
        0,
        txtH
      );
    } else if (input.mode === 'dimple-die') {
      for (const d of result.dimples) {
        addCirclePoly2D(doc, lHoles, d.x, d.y, d.pilotDia, 36);
        addCirclePoly2D(doc, lBell, d.x, d.y, d.bellDia, 40);
        addLine2D(doc, lBead, d.x - d.pilotDia * 0.2, d.y, d.x + d.pilotDia * 0.2, d.y);
        addLine2D(doc, lBead, d.x, d.y - d.pilotDia * 0.2, d.x, d.y + d.pilotDia * 0.2);
      }
      addText(
        doc,
        lNote,
        `DIMPLE PANEL: ${w.toFixed(1)} x ${l.toFixed(1)} ${unit} | ${result.dimples.length}x PILOT ${input.dimpleHoleDia.toFixed(2)}${unit} -> BELL ${result.dimpleBellDia.toFixed(2)}${unit} (${result.dimplePressTons.toFixed(1)}T)`,
        0,
        l + txtH * 1.4,
        0,
        txtH
      );
    } else {
      const xStepStart = input.joggleLapWidth;
      const xStepEnd = input.joggleLapWidth + input.joggleRampLength + result.joggleExtraStrip;
      addLine2D(doc, lBend, xStepStart, 0, xStepStart, l);
      addLine2D(doc, lBend, xStepEnd, 0, xStepEnd, l);
      for (const p of result.plugHoles) {
        addCirclePoly2D(doc, lHoles, p.x, p.y, p.dia, 28);
      }
      addText(
        doc,
        lNote,
        `JOGGLE & PLUG-WELD PANEL: ${w.toFixed(2)} x ${l.toFixed(2)} ${unit} | STEP=${input.joggleDepth.toFixed(2)}${unit} | PLUG DIA=${result.plugHoleDia.toFixed(2)}${unit}`,
        0,
        l + txtH * 1.4,
        0,
        txtH
      );
    }
    return doc;
  }

  // 3D Formed Panel Mesh
  const lSurf = getLayer(doc, 'PANEL_3D_SURFACE', 4);
  const ptsBot = result.crossSectionBottomPts;
  const ptsTop = result.crossSectionTopPts;
  if (ptsBot.length >= 2 && ptsTop.length === ptsBot.length) {
    for (let i = 0; i < ptsBot.length - 1; i++) {
      const b0 = ptsBot[i];
      const b1 = ptsBot[i + 1];
      const t0 = ptsTop[i];
      const t1 = ptsTop[i + 1];
      addFace3D(
        doc,
        lSurf,
        { x: b0.x, y: 0, z: b0.y },
        { x: b1.x, y: 0, z: b1.y },
        { x: b1.x, y: l, z: b1.y },
        { x: b0.x, y: l, z: b0.y }
      );
      addFace3D(
        doc,
        lSurf,
        { x: t0.x, y: 0, z: t0.y },
        { x: t0.x, y: l, z: t0.y },
        { x: t1.x, y: l, z: t1.y },
        { x: t1.x, y: 0, z: t1.y }
      );
    }
  } else {
    addBox3D(doc, lSurf, 0, 0, 0, w, l, t);
  }
  return doc;
}

export function exportPanelFormingCAD(
  input: PanelFormingInput,
  result: PanelFormingResult,
  unit: UnitSystem,
  dimension: CadDimension,
  format: CadFormat
) {
  const doc = buildPanelFormingCadDocument(input, result, unit, dimension);
  const payload = serializeCadDocument(doc, format);
  const name =
    dimension === '2d'
      ? `panel-${input.mode}-flat-blank.${format}`
      : `panel-${input.mode}-3d-section.${format}`;
  triggerCadDownload(name, payload, format);
}

// ============================================================================
// 8. BRACKET & GUSSET DESIGNER (2D LASER/PLASMA BLANK & 3D BRACKET)
// ============================================================================

export function buildBracketCadDocument(
  input: BracketDesignInput,
  result: BracketDesignResult,
  unit: UnitSystem,
  dimension: CadDimension
): CadDocument {
  const doc = createCadDocument(unit, `Bracket - ${input.bracketType.toUpperCase()}`);
  const txtH = Math.max(
    unit === 'in' ? 0.1 : 2.5,
    Math.min(result.flatBlankWidth, result.flatBlankHeight) * 0.045
  );

  if (dimension === '2d') {
    const lCut = getLayer(doc, 'CUT_OUTER', 7);
    const lHoles = getLayer(doc, 'HOLES', 1);
    const lBend = getLayer(doc, 'BEND_LINES', 2);
    const lMark = getLayer(doc, 'CENTER_MARKS', 3);
    const lNote = getLayer(doc, 'ANNOTATIONS', 5);

    addLwPolyline(doc, lCut, result.flatOutlinePts, true);

    for (const h of result.flatHoles) {
      addCirclePoly2D(doc, lHoles, h.x, h.y, h.dia, 36);
      const rMark = h.dia * 0.25;
      addLine2D(doc, lMark, h.x - rMark, h.y, h.x + rMark, h.y);
      addLine2D(doc, lMark, h.x, h.y - rMark, h.x, h.y + rMark);
    }

    for (const b of result.bendLines) {
      addLine2D(doc, lBend, b.x1, b.y1, b.x2, b.y2);
      addText(
        doc,
        lNote,
        b.label,
        (b.x1 + b.x2) * 0.5,
        Math.max(b.y1, b.y2) + txtH * 0.8,
        0,
        txtH * 0.75
      );
    }

    addText(
      doc,
      lNote,
      `FLAT BLANK: ${result.flatBlankWidth.toFixed(2)} x ${result.flatBlankHeight.toFixed(2)} ${unit} | T=${input.thickness}${unit} | QTY=${input.quantity} | K=${result.effectiveKFactor.toFixed(3)}`,
      0,
      result.flatBlankHeight + txtH * 2.2,
      0,
      txtH
    );

    return doc;
  }

  // 3D Extruded Bracket / Formed Section
  const lPart = getLayer(doc, 'BRACKET_3D', 4);
  const t = input.thickness;
  if (input.bracketType === 'l-bracket' || input.bracketType === 'clevis-u') {
    const w = input.width;
    const pts = result.formedOutlinePts;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      addFace3D(
        doc,
        lPart,
        { x: a.x, y: 0, z: a.y },
        { x: b.x, y: 0, z: b.y },
        { x: b.x, y: w, z: b.y },
        { x: a.x, y: w, z: a.y }
      );
    }
    addPolyline3D(
      doc,
      lPart,
      pts.map((p) => ({ x: p.x, y: 0, z: p.y })),
      true
    );
    addPolyline3D(
      doc,
      lPart,
      pts.map((p) => ({ x: p.x, y: w, z: p.y })),
      true
    );
  } else {
    const pts = result.flatOutlinePts;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      addFace3D(
        doc,
        lPart,
        { x: a.x, y: a.y, z: 0 },
        { x: b.x, y: b.y, z: 0 },
        { x: b.x, y: b.y, z: t },
        { x: a.x, y: a.y, z: t }
      );
    }
    addPolyline3D(
      doc,
      lPart,
      pts.map((p) => ({ x: p.x, y: p.y, z: 0 })),
      true
    );
    addPolyline3D(
      doc,
      lPart,
      pts.map((p) => ({ x: p.x, y: p.y, z: t })),
      true
    );
  }
  return doc;
}

export function exportBracketCAD(
  input: BracketDesignInput,
  result: BracketDesignResult,
  unit: UnitSystem,
  dimension: CadDimension,
  format: CadFormat
) {
  const doc = buildBracketCadDocument(input, result, unit, dimension);
  const payload = serializeCadDocument(doc, format);
  const name =
    dimension === '2d'
      ? `bracket-${input.bracketType}-flat-blank.${format}`
      : `bracket-${input.bracketType}-3d.${format}`;
  triggerCadDownload(name, payload, format);
}
