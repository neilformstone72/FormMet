import { describe, expect, it } from 'vitest';
import {
  Arc,
  CadDocument,
  Circle,
  Line,
  LwPolyline,
  LwPolylineVertex,
  TextEntity,
  XY,
  XYZ,
} from '@node-projects/acad-ts';
import { createStandardCamDxfLayers, CAM_DXF_LAYER_NAMES } from '../dxfLayers';
import {
  buildAiBytesFromCadDocument,
  buildAiBytesFromDxfString,
} from '../vectorAiExporter';
import { calculateSheetBend } from '../sheetBendMath';
import { calculateBracketDesign, createDefaultBracketInput } from '../bracketDesignMath';
import { buildBracketCadDocument, buildSheetCadDocument, serializeCadDocument } from '../cadExporter';
import { calculateToolMaking, createDefaultToolMakingInput } from '../toolMakingMath';
import { buildToolMakingAIBytes } from '../toolMakingExporters';
import { createDefaultSheetNestConfig } from '../workshopBridge';
import { calculateSheetNesting } from '../sheetNestingMath';
import { buildSheetNestAIBytes } from '../sheetNestingExporters';

function decodePdf(bytes: Uint8Array): string {
  return new TextDecoder('latin1').decode(bytes);
}

function assertValidLayeredAiPdf(bytes: Uint8Array, expectedLayers: string[]) {
  expect(bytes.byteLength).toBeGreaterThan(300);
  const text = decodePdf(bytes);

  // Header & EOF
  expect(text.startsWith('%PDF-1.6\n')).toBe(true);
  expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
  expect(text).not.toContain('NaN');
  expect(text).not.toContain('Infinity');

  // MediaBox & ArtBox
  expect(text).toMatch(/\/MediaBox \[0 0 \d+(\.\d+)? \d+(\.\d+)?\]/);
  expect(text).toMatch(/\/ArtBox \[0 0 \d+(\.\d+)? \d+(\.\d+)?\]/);

  // Optional Content Groups (layers)
  expect(text).toContain('/OCProperties');
  expect(text).toContain('/OCGs');
  expect(text).toContain('/Type /OCG');
  for (const layer of expectedLayers) {
    expect(text).toContain(`/Name (${layer})`);
  }

  // Byte-exact xref verification
  const startxrefMatch = text.match(/startxref\n(\d+)\n%%EOF/);
  expect(startxrefMatch).not.toBeNull();
  const xrefPos = Number(startxrefMatch![1]);
  expect(text.slice(xrefPos, xrefPos + 4)).toBe('xref');

  const xrefLines = text.slice(xrefPos).split('\n');
  const entryLines = xrefLines.filter((l) => /^\d{10} \d{5} [fn]\s*$/.test(l));
  expect(entryLines.length).toBeGreaterThan(6);

  // Verify every 'n' entry points to exact `${id} 0 obj` byte offset in the PDF
  entryLines.forEach((line, idx) => {
    if (line.endsWith('f ') || line.endsWith('f')) {
      expect(idx).toBe(0);
    } else {
      const off = Number(line.slice(0, 10));
      const slice = new TextDecoder('latin1').decode(bytes.subarray(off, off + 20));
      expect(slice.startsWith(`${idx} 0 obj\n`)).toBe(true);
    }
  });
}

describe('vectorAiExporter (1:1 layered Adobe Illustrator .ai)', () => {
  it('exports exact 1:1 physical pt dimensions in mm and inches with byte-accurate xref', () => {
    const docMm = new CadDocument();
    const layers = createStandardCamDxfLayers(docMm);
    const rect = new LwPolyline();
    rect.layer = layers.geometry;
    rect.isClosed = true;
    // 100mm x 50mm rectangle + 12mm margin on each side -> 124mm x 74mm
    rect.vertices.push(
      new LwPolylineVertex(new XY(0, 0)),
      new LwPolylineVertex(new XY(100, 0)),
      new LwPolylineVertex(new XY(100, 50)),
      new LwPolylineVertex(new XY(0, 50))
    );
    docMm.entities?.add(rect);

    const cl = new Line(new XYZ(0, 25, 0), new XYZ(100, 25, 0));
    cl.layer = layers.centerlines;
    docMm.entities?.add(cl);

    const hole = new Circle(new XYZ(50, 25, 0), 5);
    hole.layer = layers.geometry;
    docMm.entities?.add(hole);

    const arc = new Arc(new XYZ(50, 25, 0), 12, 0, Math.PI / 2);
    arc.layer = layers.dimensions;
    docMm.entities?.add(arc);

    const txt = new TextEntity('100x50mm TEST');
    txt.insertPoint = new XYZ(10, 10, 0);
    txt.height = 4;
    txt.layer = layers.text;
    docMm.entities?.add(txt);

    const bytesMm = buildAiBytesFromCadDocument(docMm, 'mm', 'Test Plate');
    assertValidLayeredAiPdf(bytesMm, [
      CAM_DXF_LAYER_NAMES.GEOMETRY,
      CAM_DXF_LAYER_NAMES.CENTERLINES,
      CAM_DXF_LAYER_NAMES.DIMENSIONS,
      CAM_DXF_LAYER_NAMES.TEXT,
    ]);

    const pdfMm = decodePdf(bytesMm);
    const mbMm = pdfMm.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
    expect(mbMm).not.toBeNull();
    // 124mm * 72 / 25.4 = 351.4961 pt, 74mm * 72 / 25.4 = 209.7638 pt
    expect(Number(mbMm![1])).toBeCloseTo((100 + 24) * (72 / 25.4), 1);
    expect(Number(mbMm![2])).toBeCloseTo((50 + 24) * (72 / 25.4), 1);
    expect(pdfMm).toContain('(100x50mm TEST) Tj');
    expect(pdfMm).toContain('[4 2] 0 d'); // dashed centerline

    // Now verify inches (10 in x 4 in + 0.5 in margins = 11 in x 5 in -> 792 x 360 pt)
    const docIn = new CadDocument();
    const layersIn = createStandardCamDxfLayers(docIn);
    const rectIn = new LwPolyline();
    rectIn.layer = layersIn.geometry;
    rectIn.isClosed = true;
    rectIn.vertices.push(
      new LwPolylineVertex(new XY(0, 0)),
      new LwPolylineVertex(new XY(10, 0)),
      new LwPolylineVertex(new XY(10, 4)),
      new LwPolylineVertex(new XY(0, 4))
    );
    docIn.entities?.add(rectIn);

    const bytesIn = buildAiBytesFromCadDocument(docIn, 'in', 'Inch Plate');
    assertValidLayeredAiPdf(bytesIn, [CAM_DXF_LAYER_NAMES.GEOMETRY]);
    const mbIn = decodePdf(bytesIn).match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
    expect(Number(mbIn![1])).toBeCloseTo(11 * 72, 1);
    expect(Number(mbIn![2])).toBeCloseTo(5 * 72, 1);
  });

  it('supports bulge arcs in LwPolyline and PDF 1.6 /UserUnit for oversized parts (> 5080mm)', () => {
    const doc = new CadDocument();
    const layers = createStandardCamDxfLayers(doc);
    const v1 = new LwPolylineVertex(new XY(0, 0));
    v1.bulge = 1; // 180 deg semicircle
    const v2 = new LwPolylineVertex(new XY(6000, 0));
    const poly = new LwPolyline([v1, v2]);
    poly.layer = layers.geometry;
    poly.isClosed = false;
    doc.entities?.add(poly);

    const bytes = buildAiBytesFromCadDocument(doc, 'mm', 'Giant Beam');
    assertValidLayeredAiPdf(bytes, [CAM_DXF_LAYER_NAMES.GEOMETRY]);
    const pdf = decodePdf(bytes);
    expect(pdf).toContain('/UserUnit ');
    expect(pdf).toContain(' c\n'); // cubic Bezier curve from bulge
  });

  it('produces valid layered .ai payloads for Sheet, Bracket, ToolMaking, and SheetNesting', () => {
    const sheetIn = {
      materialId: 'mild-steel-a36' as const,
      customUtsMPa: 400,
      customYieldMPa: 250,
      customModulusGPa: 200,
      thickness: 2,
      insideRadius: 2.5,
      bendWidth: 120,
      process: 'air' as const,
      kFactorMode: 'auto' as const,
      manualKFactor: 0.42,
      vDieOpening: 16,
      autoVDie: true,
      dimensionRef: 'outside' as const,
      flanges: [
        { id: 'f1', length: 30, bendAngle: 90, direction: 'up' as const },
        { id: 'f2', length: 60, bendAngle: 90, direction: 'up' as const },
      ],
    };
    const sheetRes = calculateSheetBend(sheetIn, 'mm');
    const sheetAi = serializeCadDocument(
      buildSheetCadDocument(sheetIn, sheetRes, 'mm', '2d'),
      'ai'
    ) as Uint8Array;
    assertValidLayeredAiPdf(sheetAi, [
      CAM_DXF_LAYER_NAMES.GEOMETRY,
      CAM_DXF_LAYER_NAMES.CENTERLINES,
      CAM_DXF_LAYER_NAMES.TEXT,
    ]);

    const bracketIn = createDefaultBracketInput('mm');
    const bracketRes = calculateBracketDesign(bracketIn, 'mm');
    const bracketAi = serializeCadDocument(
      buildBracketCadDocument(bracketIn, bracketRes, 'mm', '2d'),
      'ai'
    ) as Uint8Array;
    assertValidLayeredAiPdf(bracketAi, [
      CAM_DXF_LAYER_NAMES.GEOMETRY,
      CAM_DXF_LAYER_NAMES.CENTERLINES,
      CAM_DXF_LAYER_NAMES.TEXT,
    ]);

    const toolIn = createDefaultToolMakingInput('mm');
    const toolRes = calculateToolMaking(toolIn, 'mm');
    const toolAi = buildToolMakingAIBytes(toolIn, toolRes, 'mm');
    assertValidLayeredAiPdf(toolAi, [
      CAM_DXF_LAYER_NAMES.GEOMETRY,
      CAM_DXF_LAYER_NAMES.TEXT,
    ]);

    const broachIn = { ...toolIn, toolId: 'broaching-guide' as const };
    const broachRes = calculateToolMaking(broachIn, 'mm');
    const broachAi = buildToolMakingAIBytes(broachIn, broachRes, 'mm');
    assertValidLayeredAiPdf(broachAi, [
      CAM_DXF_LAYER_NAMES.GEOMETRY,
      CAM_DXF_LAYER_NAMES.CENTERLINES,
      CAM_DXF_LAYER_NAMES.TEXT,
    ]);

    const nestCfg = createDefaultSheetNestConfig();
    const nestRes = calculateSheetNesting(nestCfg);
    const nestAi = buildSheetNestAIBytes(nestCfg, nestRes);
    assertValidLayeredAiPdf(nestAi, [
      CAM_DXF_LAYER_NAMES.GEOMETRY,
      CAM_DXF_LAYER_NAMES.DIMENSIONS,
      CAM_DXF_LAYER_NAMES.TEXT,
    ]);
  });

  it('parses raw DXF LWPOLYLINE, ARC, CIRCLE, and TEXT into clean .ai bytes', () => {
    const sampleDxf = [
      '0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC',
      '0', 'SECTION', '2', 'ENTITIES',
      '0', 'LWPOLYLINE', '8', '0_GEOMETRY', '70', '1',
      '10', '0', '20', '0', '10', '80', '20', '0', '10', '80', '20', '40', '10', '0', '20', '40',
      '0', 'CIRCLE', '8', '0_GEOMETRY', '10', '40', '20', '20', '40', '6',
      '0', 'ARC', '8', '1_CENTERLINES', '10', '40', '20', '20', '40', '12', '50', '0', '51', '180',
      '0', 'TEXT', '8', '3_TEXT', '10', '5', '20', '5', '40', '3.5', '1', 'DXF PART',
      '0', 'ENDSEC', '0', 'EOF',
    ].join('\n');

    const bytes = buildAiBytesFromDxfString(sampleDxf, 'mm', 'Raw DXF Test');
    assertValidLayeredAiPdf(bytes, [
      CAM_DXF_LAYER_NAMES.GEOMETRY,
      CAM_DXF_LAYER_NAMES.CENTERLINES,
      CAM_DXF_LAYER_NAMES.TEXT,
    ]);
    expect(decodePdf(bytes)).toContain('(DXF PART) Tj');
  });
});
