import {
  Arc,
  CadDocument,
  Circle,
  Face3D,
  Line,
  LwPolyline,
  Polyline3D,
  TextEntity,
} from '@node-projects/acad-ts';
import { UnitSystem } from '../types/engineering';
import { CAM_DXF_LAYER_NAMES } from './dxfLayers';

interface Pt2D {
  x: number;
  y: number;
}

interface PolylineOp {
  kind: 'polyline';
  layer: string;
  points: Pt2D[];
  closed: boolean;
  bulges?: number[];
}

interface CircleOp {
  kind: 'circle';
  layer: string;
  cx: number;
  cy: number;
  r: number;
}

interface ArcOp {
  kind: 'arc';
  layer: string;
  cx: number;
  cy: number;
  r: number;
  startRad: number;
  endRad: number;
}

interface TextOp {
  kind: 'text';
  layer: string;
  x: number;
  y: number;
  height: number;
  text: string;
  rotationRad: number;
}

type VectorOp = PolylineOp | CircleOp | ArcOp | TextOp;

const KAPPA = 0.5522847498307936;
const DEG2RAD = Math.PI / 180;

function sanitizeAsciiText(input: string): string {
  return input
    .replace(/°/g, ' deg')
    .replace(/×/g, 'x')
    .replace(/—|–/g, '-')
    .replace(/·/g, '|')
    .replace(/%%[dD]/g, ' deg')
    .replace(/%%[cC]/g, 'Dia ')
    .replace(/%%[pP]/g, '+/-')
    .replace(/[^\x20-\x7E]/g, ' ');
}

function escapePdfString(value: string): string {
  const clean = sanitizeAsciiText(value);
  return clean
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function fmtNum(v: number): string {
  if (!Number.isFinite(v)) return '0';
  const rounded = Math.abs(v) < 1e-7 ? 0 : v;
  return rounded.toFixed(4).replace(/\.?0+$/, '');
}

function classifyLayerStyle(layerName: string): {
  strokeRgb: string;
  fillRgb: string;
  lineWidthPt: number;
  dashArray?: string;
} {
  const upper = layerName.toUpperCase();
  if (
    upper.includes('CENTER') ||
    upper.includes('BEND') ||
    upper.includes('FOLD') ||
    upper.includes('AXIS') ||
    upper.includes('SCRIBE') ||
    upper.includes('PCD') ||
    upper.includes('NEUTRAL') ||
    upper.includes('GUIDE')
  ) {
    return {
      strokeRgb: '0.145 0.388 0.922',
      fillRgb: '0.145 0.388 0.922',
      lineWidthPt: 0.35,
      dashArray: '[4 2] 0',
    };
  }
  if (
    upper.includes('DIM') ||
    upper.includes('BORDER') ||
    upper.includes('SHEET') ||
    upper.includes('STOCK') ||
    upper.includes('CALIPER') ||
    upper.includes('REF')
  ) {
    return {
      strokeRgb: '0.851 0.467 0.024',
      fillRgb: '0.851 0.467 0.024',
      lineWidthPt: 0.35,
    };
  }
  if (
    upper.includes('TEXT') ||
    upper.includes('LABEL') ||
    upper.includes('NOTE') ||
    upper.includes('ANNOT')
  ) {
    return {
      strokeRgb: '0.059 0.090 0.165',
      fillRgb: '0.059 0.090 0.165',
      lineWidthPt: 0.35,
    };
  }
  if (upper.includes('HOLE') || upper.includes('BORE')) {
    return {
      strokeRgb: '0.863 0.149 0.149',
      fillRgb: '0.863 0.149 0.149',
      lineWidthPt: 0.45,
    };
  }
  return {
    strokeRgb: '0 0 0',
    fillRgb: '0 0 0',
    lineWidthPt: 0.5,
  };
}

function getArcFromBulge(
  p1: Pt2D,
  p2: Pt2D,
  bulge: number
): { cx: number; cy: number; r: number; startRad: number; sweepRad: number } | null {
  if (!Number.isFinite(bulge) || Math.abs(bulge) < 1e-6) return null;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const chord = Math.hypot(dx, dy);
  if (chord < 1e-7) return null;

  const theta = 4 * Math.atan(Math.abs(bulge));
  const sinHalf = Math.sin(theta / 2);
  if (Math.abs(sinHalf) < 1e-7) return null;

  const r = chord / (2 * sinHalf);
  const sagitta = (Math.abs(bulge) * chord) / 2;
  const d = r - sagitta;
  const midX = (p1.x + p2.x) * 0.5;
  const midY = (p1.y + p2.y) * 0.5;
  const nx = -dy / chord;
  const ny = dx / chord;
  const sign = bulge >= 0 ? 1 : -1;
  // When theta > pi, center is on opposite side
  const centerSide = theta > Math.PI ? -sign : sign;
  const distFromMid = Math.abs(d) * centerSide;
  const cx = midX + nx * distFromMid;
  const cy = midY + ny * distFromMid;
  const startRad = Math.atan2(p1.y - cy, p1.x - cx);
  const sweepRad = bulge >= 0 ? theta : -theta;
  return { cx, cy, r, startRad, sweepRad };
}

function emitCubicArcSegments(
  lines: string[],
  cx: number,
  cy: number,
  r: number,
  startRad: number,
  sweepRad: number,
  tx: (x: number) => number,
  ty: (y: number) => number,
  scale: number,
  emitInitialMove: boolean
) {
  const segCount = Math.max(1, Math.ceil(Math.abs(sweepRad) / (Math.PI / 2)));
  const delta = sweepRad / segCount;
  const alpha = (4 / 3) * Math.tan(delta / 4);

  if (emitInitialMove) {
    const sx = cx + r * Math.cos(startRad);
    const sy = cy + r * Math.sin(startRad);
    lines.push(`${fmtNum(tx(sx))} ${fmtNum(ty(sy))} m`);
  }

  for (let i = 0; i < segCount; i++) {
    const a1 = startRad + i * delta;
    const a2 = a1 + delta;
    const cos1 = Math.cos(a1);
    const sin1 = Math.sin(a1);
    const cos2 = Math.cos(a2);
    const sin2 = Math.sin(a2);

    const p1x = cx + r * (cos1 - alpha * sin1);
    const p1y = cy + r * (sin1 + alpha * cos1);
    const p2x = cx + r * (cos2 + alpha * sin2);
    const p2y = cy + r * (sin2 - alpha * cos2);
    const p3x = cx + r * cos2;
    const p3y = cy + r * sin2;

    if (!Number.isFinite(scale)) continue;
    lines.push(
      `${fmtNum(tx(p1x))} ${fmtNum(ty(p1y))} ${fmtNum(tx(p2x))} ${fmtNum(ty(p2y))} ${fmtNum(
        tx(p3x)
      )} ${fmtNum(ty(p3y))} c`
    );
  }
}

function buildPdfBytesFromOps(
  ops: VectorOp[],
  unit: UnitSystem,
  title: string
): Uint8Array {
  // 1. Compute bounding box across all valid ops
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const includePt = (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };

  for (const op of ops) {
    if (op.kind === 'polyline') {
      for (const p of op.points) includePt(p.x, p.y);
    } else if (op.kind === 'circle') {
      includePt(op.cx - op.r, op.cy - op.r);
      includePt(op.cx + op.r, op.cy + op.r);
    } else if (op.kind === 'arc') {
      includePt(op.cx - op.r, op.cy - op.r);
      includePt(op.cx + op.r, op.cy + op.r);
    } else if (op.kind === 'text') {
      includePt(op.x, op.y - op.height * 0.25);
      const estW = Math.max(op.height, op.text.length * op.height * 0.6);
      includePt(op.x + estW, op.y + op.height * 1.1);
    }
  }

  if (!Number.isFinite(minX) || !Number.isFinite(minY)) {
    minX = 0;
    minY = 0;
    maxX = unit === 'in' ? 4 : 100;
    maxY = unit === 'in' ? 4 : 100;
  }

  const spanX = Math.max(unit === 'in' ? 0.5 : 10, maxX - minX);
  const spanY = Math.max(unit === 'in' ? 0.5 : 10, maxY - minY);
  const marginUnit = unit === 'in' ? 0.5 : 12;
  const ptPerUnit = unit === 'in' ? 72 : 72 / 25.4;

  const rawWidthPt = (spanX + marginUnit * 2) * ptPerUnit;
  const rawHeightPt = (spanY + marginUnit * 2) * ptPerUnit;
  const maxRawPt = Math.max(rawWidthPt, rawHeightPt);

  // Standard PDF MediaBox max is 14,400 pt (200 in). Use PDF 1.6 /UserUnit above 14,400 pt so 1:1 physical scale is preserved.
  const userUnit = maxRawPt > 14400 ? Math.ceil(maxRawPt / 12000) : 1;
  const scale = ptPerUnit / userUnit;
  const widthPt = rawWidthPt / userUnit;
  const heightPt = rawHeightPt / userUnit;

  const tx = (x: number) => (x - minX + marginUnit) * scale;
  const ty = (y: number) => (y - minY + marginUnit) * scale;

  // 2. Group ops by layer in canonical order
  const canonicalOrder: string[] = [
    CAM_DXF_LAYER_NAMES.GEOMETRY,
    CAM_DXF_LAYER_NAMES.CENTERLINES,
    CAM_DXF_LAYER_NAMES.DIMENSIONS,
    CAM_DXF_LAYER_NAMES.TEXT,
  ];
  const opsByLayer = new Map<string, VectorOp[]>();
  for (const op of ops) {
    const layer = op.layer || CAM_DXF_LAYER_NAMES.GEOMETRY;
    const arr = opsByLayer.get(layer);
    if (arr) {
      arr.push(op);
    } else {
      opsByLayer.set(layer, [op]);
    }
  }
  if (opsByLayer.size === 0) {
    opsByLayer.set(CAM_DXF_LAYER_NAMES.GEOMETRY, []);
  }

  const layerNames = Array.from(opsByLayer.keys()).sort((a, b) => {
    const ia = canonicalOrder.indexOf(a);
    const ib = canonicalOrder.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  });

  // 3. Build content stream wrapped in PDF Optional Content Groups (/OC /L0 BDC ... EMC)
  const streamLines: string[] = ['1 J', '1 j'];

  layerNames.forEach((layerName, layerIdx) => {
    const tag = `L${layerIdx}`;
    const layerOps = opsByLayer.get(layerName) ?? [];
    if (layerOps.length === 0) return;

    const style = classifyLayerStyle(layerName);
    streamLines.push(`/OC /${tag} BDC`);
    streamLines.push('q');
    streamLines.push(`${fmtNum(style.lineWidthPt / userUnit)} w`);
    streamLines.push(`${style.strokeRgb} RG`);
    streamLines.push(`${style.fillRgb} rg`);
    if (style.dashArray) {
      streamLines.push(`${style.dashArray} d`);
    } else {
      streamLines.push('[] 0 d');
    }

    for (const op of layerOps) {
      if (op.kind === 'polyline') {
        if (op.points.length < 2) continue;
        streamLines.push(`${fmtNum(tx(op.points[0].x))} ${fmtNum(ty(op.points[0].y))} m`);
        const segTotal = op.closed ? op.points.length : op.points.length - 1;
        for (let i = 0; i < segTotal; i++) {
          const p1 = op.points[i];
          const p2 = op.points[(i + 1) % op.points.length];
          const bulge = op.bulges?.[i] ?? 0;
          const arc = Math.abs(bulge) > 1e-6 ? getArcFromBulge(p1, p2, bulge) : null;
          if (arc) {
            emitCubicArcSegments(
              streamLines,
              arc.cx,
              arc.cy,
              arc.r,
              arc.startRad,
              arc.sweepRad,
              tx,
              ty,
              scale,
              false
            );
          } else if (i < op.points.length - 1) {
            streamLines.push(`${fmtNum(tx(p2.x))} ${fmtNum(ty(p2.y))} l`);
          }
        }
        streamLines.push(op.closed ? 's' : 'S');
      } else if (op.kind === 'circle') {
        if (!Number.isFinite(op.r) || op.r <= 0) continue;
        const cx = tx(op.cx);
        const cy = ty(op.cy);
        const rPt = op.r * scale;
        const k = rPt * KAPPA;
        streamLines.push(`${fmtNum(cx + rPt)} ${fmtNum(cy)} m`);
        streamLines.push(
          `${fmtNum(cx + rPt)} ${fmtNum(cy + k)} ${fmtNum(cx + k)} ${fmtNum(cy + rPt)} ${fmtNum(
            cx
          )} ${fmtNum(cy + rPt)} c`
        );
        streamLines.push(
          `${fmtNum(cx - k)} ${fmtNum(cy + rPt)} ${fmtNum(cx - rPt)} ${fmtNum(cy + k)} ${fmtNum(
            cx - rPt
          )} ${fmtNum(cy)} c`
        );
        streamLines.push(
          `${fmtNum(cx - rPt)} ${fmtNum(cy - k)} ${fmtNum(cx - k)} ${fmtNum(cy - rPt)} ${fmtNum(
            cx
          )} ${fmtNum(cy - rPt)} c`
        );
        streamLines.push(
          `${fmtNum(cx + k)} ${fmtNum(cy - rPt)} ${fmtNum(cx + rPt)} ${fmtNum(cy - k)} ${fmtNum(
            cx + rPt
          )} ${fmtNum(cy)} c`
        );
        streamLines.push('s');
      } else if (op.kind === 'arc') {
        if (!Number.isFinite(op.r) || op.r <= 0) continue;
        let sweep = op.endRad - op.startRad;
        if (sweep <= 0) sweep += Math.PI * 2;
        emitCubicArcSegments(
          streamLines,
          op.cx,
          op.cy,
          op.r,
          op.startRad,
          sweep,
          tx,
          ty,
          scale,
          true
        );
        streamLines.push('S');
      } else if (op.kind === 'text') {
        const clean = sanitizeAsciiText(op.text).trim();
        if (!clean) continue;
        const fontPt = Math.max(1.5 / userUnit, op.height * scale);
        const px = tx(op.x);
        const py = ty(op.y);
        streamLines.push('BT');
        streamLines.push(`/F1 ${fmtNum(fontPt)} Tf`);
        if (Math.abs(op.rotationRad) > 1e-4) {
          const c = Math.cos(op.rotationRad);
          const s = Math.sin(op.rotationRad);
          streamLines.push(
            `${fmtNum(c)} ${fmtNum(s)} ${fmtNum(-s)} ${fmtNum(c)} ${fmtNum(px)} ${fmtNum(py)} Tm`
          );
        } else {
          streamLines.push(`1 0 0 1 ${fmtNum(px)} ${fmtNum(py)} Tm`);
        }
        streamLines.push(`(${escapePdfString(clean)}) Tj`);
        streamLines.push('ET');
      }
    }

    streamLines.push('Q');
    streamLines.push('EMC');
  });

  const streamContent = streamLines.join('\n') + '\n';

  // 4. Assemble PDF objects with exact UTF-8/ASCII byte offsets for xref
  // Object IDs:
  // 1: Catalog
  // 2: Pages
  // 3: Page
  // 4: Font (/F1 Helvetica)
  // 5: Info
  // 6: Content Stream
  // 7..(6 + L): OCG layers
  const firstOcgId = 7;
  const ocgRefs = layerNames.map((_, i) => `${firstOcgId + i} 0 R`).join(' ');
  const propEntries = layerNames
    .map((_, i) => `/L${i} ${firstOcgId + i} 0 R`)
    .join(' ');
  const userUnitEntry = userUnit > 1 ? ` /UserUnit ${userUnit}` : '';
  const boxStr = `[0 0 ${fmtNum(widthPt)} ${fmtNum(heightPt)}]`;

  const objects: Array<{ id: number; body: string }> = [
    {
      id: 1,
      body:
        `<< /Type /Catalog /Pages 2 0 R ` +
        `/OCProperties << /OCGs [${ocgRefs}] /D << /BaseState /ON /Order [${ocgRefs}] >> >> >>`,
    },
    {
      id: 2,
      body: `<< /Type /Pages /Kids [3 0 R] /Count 1 >>`,
    },
    {
      id: 3,
      body:
        `<< /Type /Page /Parent 2 0 R /MediaBox ${boxStr} /ArtBox ${boxStr} /CropBox ${boxStr}` +
        `${userUnitEntry} /Resources << /Font << /F1 4 0 R >> /Properties << ${propEntries} >> >> /Contents 6 0 R >>`,
    },
    {
      id: 4,
      body: `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>`,
    },
    {
      id: 5,
      body: `<< /Title (${escapePdfString(title)}) /Creator (FormMet Fabrication Engineering Suite) /Producer (FormMet Adobe Illustrator 1:1 Vector Exporter) >>`,
    },
    {
      id: 6,
      body: `<< /Length ${streamContent.length} >>\nstream\n${streamContent}endstream`,
    },
    ...layerNames.map((name, idx) => ({
      id: firstOcgId + idx,
      body: `<< /Type /OCG /Name (${escapePdfString(name)}) >>`,
    })),
  ];

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let offset = 0;

  const pushStr = (s: string) => {
    const bytes = encoder.encode(s);
    chunks.push(bytes);
    offset += bytes.byteLength;
  };

  pushStr('%PDF-1.6\n%\xE2\xE3\xCF\xD3\n');

  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets[obj.id] = offset;
    pushStr(`${obj.id} 0 obj\n${obj.body}\nendobj\n`);
  }

  const xrefOffset = offset;
  const totalCount = objects.length + 1;
  pushStr(`xref\n0 ${totalCount}\n`);
  pushStr('0000000000 65535 f \n');
  for (let id = 1; id <= objects.length; id++) {
    const padded = String(offsets[id]).padStart(10, '0');
    pushStr(`${padded} 00000 n \n`);
  }
  pushStr(
    `trailer\n<< /Size ${totalCount} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  const out = new Uint8Array(offset);
  let cursor = 0;
  for (const chunk of chunks) {
    out.set(chunk, cursor);
    cursor += chunk.byteLength;
  }
  return out;
}

/**
 * Converts an in-memory CadDocument (2D blank or projected 3D wireframe/faces)
 * into a 1:1 physical-scale PDF-compatible Adobe Illustrator (.ai) file with
 * native Optional Content Group layers.
 */
export function buildAiBytesFromCadDocument(
  doc: CadDocument,
  unit: UnitSystem,
  title = 'FormMet Fabrication Pattern'
): Uint8Array {
  const ops: VectorOp[] = [];
  const entities = doc.entities ? Array.from(doc.entities) : [];

  for (const ent of entities) {
    const layer = ent.layer?.name || CAM_DXF_LAYER_NAMES.GEOMETRY;
    if (ent instanceof Line) {
      ops.push({
        kind: 'polyline',
        layer,
        points: [
          { x: ent.startPoint.x, y: ent.startPoint.y },
          { x: ent.endPoint.x, y: ent.endPoint.y },
        ],
        closed: false,
      });
    } else if (ent instanceof LwPolyline) {
      const pts: Pt2D[] = [];
      const bulges: number[] = [];
      for (const v of ent.vertices) {
        if (!Number.isFinite(v.location.x) || !Number.isFinite(v.location.y)) continue;
        pts.push({ x: v.location.x, y: v.location.y });
        bulges.push(Number.isFinite(v.bulge) ? v.bulge : 0);
      }
      if (pts.length >= 2) {
        ops.push({
          kind: 'polyline',
          layer,
          points: pts,
          closed: ent.isClosed,
          bulges,
        });
      }
    } else if (ent instanceof Polyline3D) {
      const rawPts = ent.getPoints ? ent.getPoints(16) : [];
      const pts = rawPts
        .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
        .map((p) => ({ x: p.x, y: p.y }));
      if (pts.length >= 2) {
        ops.push({
          kind: 'polyline',
          layer,
          points: pts,
          closed: ent.isClosed,
        });
      }
    } else if (ent instanceof Arc) {
      ops.push({
        kind: 'arc',
        layer,
        cx: ent.center.x,
        cy: ent.center.y,
        r: ent.radius,
        startRad: ent.startAngle,
        endRad: ent.endAngle,
      });
    } else if (ent instanceof Circle) {
      ops.push({
        kind: 'circle',
        layer,
        cx: ent.center.x,
        cy: ent.center.y,
        r: ent.radius,
      });
    } else if (ent instanceof TextEntity) {
      ops.push({
        kind: 'text',
        layer,
        x: ent.insertPoint.x,
        y: ent.insertPoint.y,
        height: ent.height || (unit === 'in' ? 0.14 : 3.5),
        text: ent.value || '',
        rotationRad: ent.rotation || 0,
      });
    } else if (ent instanceof Face3D) {
      const corners = [
        ent.firstCorner,
        ent.secondCorner,
        ent.thirdCorner,
        ent.fourthCorner,
      ].filter((c) => Number.isFinite(c.x) && Number.isFinite(c.y));
      if (corners.length >= 3) {
        ops.push({
          kind: 'polyline',
          layer,
          points: corners.map((c) => ({ x: c.x, y: c.y })),
          closed: true,
        });
      }
    }
  }

  return buildPdfBytesFromOps(ops, unit, title);
}

/**
 * Parses an ASCII DXF string (LINE, LWPOLYLINE, POLYLINE/VERTEX, CIRCLE, ARC, TEXT/MTEXT)
 * and emits a 1:1 physical-scale layered Adobe Illustrator (.ai) file.
 */
export function buildAiBytesFromDxfString(
  dxf: string,
  unit: UnitSystem,
  title = 'FormMet CAD Export'
): Uint8Array {
  const lines = dxf.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const pairs: Array<{ code: number; value: string }> = [];
  for (let i = 0; i + 1 < lines.length; i += 2) {
    const code = Number.parseInt(lines[i].trim(), 10);
    if (!Number.isFinite(code)) continue;
    pairs.push({ code, value: lines[i + 1].trim() });
  }

  let effectiveUnit: UnitSystem = unit;
  let inHeader = false;
  let headerVar = '';
  let inEntities = false;

  const ops: VectorOp[] = [];
  let curType = '';
  let curLayer: string = CAM_DXF_LAYER_NAMES.GEOMETRY;
  let x1 = 0;
  let y1 = 0;
  let x2 = 0;
  let y2 = 0;
  let r = 0;
  let startDeg = 0;
  let endDeg = 360;
  let textVal = '';
  let textH = unit === 'in' ? 0.14 : 3.5;
  let textRotDeg = 0;
  let polyFlags = 0;
  let polyPts: Pt2D[] = [];
  let polyBulges: number[] = [];
  let inLegacyPolyline = false;
  let legacyPolyLayer: string = CAM_DXF_LAYER_NAMES.GEOMETRY;
  let legacyPolyClosed = false;
  let legacyPolyPts: Pt2D[] = [];
  let legacyPolyBulges: number[] = [];

  const flushEntity = () => {
    if (!curType) return;
    if (curType === 'LINE') {
      ops.push({
        kind: 'polyline',
        layer: curLayer,
        points: [
          { x: x1, y: y1 },
          { x: x2, y: y2 },
        ],
        closed: false,
      });
    } else if (curType === 'LWPOLYLINE') {
      if (polyPts.length >= 2) {
        ops.push({
          kind: 'polyline',
          layer: curLayer,
          points: polyPts,
          closed: (polyFlags & 1) === 1,
          bulges: polyBulges,
        });
      }
    } else if (curType === 'CIRCLE') {
      ops.push({ kind: 'circle', layer: curLayer, cx: x1, cy: y1, r });
    } else if (curType === 'ARC') {
      ops.push({
        kind: 'arc',
        layer: curLayer,
        cx: x1,
        cy: y1,
        r,
        startRad: startDeg * DEG2RAD,
        endRad: endDeg * DEG2RAD,
      });
    } else if (curType === 'TEXT' || curType === 'MTEXT') {
      const cleaned = textVal
        .replace(/\\P/g, ' ')
        .replace(/\{|\}/g, '')
        .replace(/\\[A-Za-z][^;]*;/g, '');
      ops.push({
        kind: 'text',
        layer: curLayer,
        x: x1,
        y: y1,
        height: textH,
        text: cleaned,
        rotationRad: textRotDeg * DEG2RAD,
      });
    } else if (curType === 'VERTEX' && inLegacyPolyline) {
      legacyPolyPts.push({ x: x1, y: y1 });
      legacyPolyBulges.push(polyBulges[0] ?? 0);
    }
    curType = '';
  };

  for (let i = 0; i < pairs.length; i++) {
    const { code, value } = pairs[i];

    if (code === 0 && value === 'SECTION') {
      const next = pairs[i + 1];
      if (next && next.code === 2) {
        inHeader = next.value === 'HEADER';
        inEntities = next.value === 'ENTITIES';
        i++;
      }
      continue;
    }
    if (code === 0 && value === 'ENDSEC') {
      flushEntity();
      inHeader = false;
      inEntities = false;
      continue;
    }

    if (inHeader) {
      if (code === 9) {
        headerVar = value;
      } else if (headerVar === '$INSUNITS' && code === 70) {
        const ins = Number.parseInt(value, 10);
        if (ins === 1) effectiveUnit = 'in';
        else if (ins === 4) effectiveUnit = 'mm';
      }
      continue;
    }

    if (!inEntities) continue;

    if (code === 0) {
      flushEntity();
      if (value === 'POLYLINE') {
        inLegacyPolyline = true;
        legacyPolyLayer = CAM_DXF_LAYER_NAMES.GEOMETRY;
        legacyPolyClosed = false;
        legacyPolyPts = [];
        legacyPolyBulges = [];
        curType = 'POLYLINE';
      } else if (value === 'SEQEND') {
        if (inLegacyPolyline && legacyPolyPts.length >= 2) {
          ops.push({
            kind: 'polyline',
            layer: legacyPolyLayer,
            points: legacyPolyPts,
            closed: legacyPolyClosed,
            bulges: legacyPolyBulges,
          });
        }
        inLegacyPolyline = false;
        curType = '';
      } else {
        curType = value;
      }
      curLayer = CAM_DXF_LAYER_NAMES.GEOMETRY;
      x1 = 0;
      y1 = 0;
      x2 = 0;
      y2 = 0;
      r = 0;
      startDeg = 0;
      endDeg = 360;
      textVal = '';
      textH = effectiveUnit === 'in' ? 0.14 : 3.5;
      textRotDeg = 0;
      polyFlags = 0;
      polyPts = [];
      polyBulges = [];
      continue;
    }

    if (curType === 'POLYLINE') {
      if (code === 8 && value) legacyPolyLayer = value;
      else if (code === 70) legacyPolyClosed = (Number.parseInt(value, 10) & 1) === 1;
      continue;
    }

    if (code === 8 && value) {
      curLayer = value;
    } else if (curType === 'LWPOLYLINE') {
      if (code === 70) {
        polyFlags = Number.parseInt(value, 10) || 0;
      } else if (code === 10) {
        polyPts.push({ x: Number.parseFloat(value) || 0, y: 0 });
        polyBulges.push(0);
      } else if (code === 20 && polyPts.length > 0) {
        polyPts[polyPts.length - 1].y = Number.parseFloat(value) || 0;
      } else if (code === 42 && polyBulges.length > 0) {
        polyBulges[polyBulges.length - 1] = Number.parseFloat(value) || 0;
      }
    } else {
      const num = Number.parseFloat(value);
      switch (code) {
        case 10:
          x1 = Number.isFinite(num) ? num : 0;
          break;
        case 20:
          y1 = Number.isFinite(num) ? num : 0;
          break;
        case 11:
          x2 = Number.isFinite(num) ? num : 0;
          break;
        case 21:
          y2 = Number.isFinite(num) ? num : 0;
          break;
        case 40:
          if (curType === 'TEXT' || curType === 'MTEXT') {
            textH = Number.isFinite(num) && num > 0 ? num : textH;
          } else {
            r = Number.isFinite(num) ? num : 0;
          }
          break;
        case 42:
          if (curType === 'VERTEX') {
            polyBulges[0] = Number.isFinite(num) ? num : 0;
          }
          break;
        case 50:
          if (curType === 'TEXT' || curType === 'MTEXT') {
            textRotDeg = Number.isFinite(num) ? num : 0;
          } else {
            startDeg = Number.isFinite(num) ? num : 0;
          }
          break;
        case 51:
          endDeg = Number.isFinite(num) ? num : 360;
          break;
        case 1:
          textVal += value;
          break;
        case 3:
          if (curType === 'MTEXT') textVal += value;
          break;
      }
    }
  }

  flushEntity();
  return buildPdfBytesFromOps(ops, effectiveUnit, title);
}

export function triggerAiDownload(filename: string, bytes: Uint8Array): void {
  const safeName = filename.toLowerCase().endsWith('.ai') ? filename : `${filename}.ai`;
  const blob = new Blob([bytes as BlobPart], { type: 'application/postscript' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}

export function exportDxfStringAsAi(
  dxf: string,
  filename: string,
  unit: UnitSystem,
  title?: string
): void {
  const bytes = buildAiBytesFromDxfString(dxf, unit, title);
  triggerAiDownload(filename, bytes);
}
