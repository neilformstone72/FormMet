import {
  CageAssemblyInput,
  CageAssemblyResult,
  UnitSystem,
} from '../types/engineering';
import {
  CAM_DXF_LAYER_COLORS,
  CAM_DXF_LAYER_NAMES,
  STANDARD_CAM_DXF_HEADER_LAYERS,
} from './dxfLayers';
import {
  VehicleClearanceReport,
  VehicleWireframeModel,
} from './vehicleWireframes';
import { buildZipBytes } from './zipArchive';

export interface DxfAuditBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
}

export interface DxfAuditReport {
  passed: boolean;
  insunitsCode: number | null;
  expectedInsunits: number;
  unitMatch: boolean;
  hasEof: boolean;
  balancedSections: boolean;
  entityCount: number;
  zeroLengthLines: number;
  layersFound: string[];
  missingStandardLayers: string[];
  layerCounts: Record<string, number>;
  entityTypeCounts: Record<string, number>;
  bounds: DxfAuditBounds | null;
  issues: string[];
  warnings: string[];
}

/**
 * Exact group-code parser and CAM/CAD quality auditor for ASCII DXF content.
 * Validates EOF, balanced SECTION/ENDSEC, $INSUNITS, standard CAM layer coverage,
 * degenerate zero-length LINE entities, and overall bounding box.
 */
export function auditDxfContent(
  dxfText: string,
  expectedUnit: UnitSystem
): DxfAuditReport {
  const lines = dxfText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const pairs: Array<[number, string]> = [];
  for (let i = 0; i + 1 < lines.length; i += 2) {
    const code = Number.parseInt(lines[i].trim(), 10);
    if (Number.isNaN(code)) continue;
    pairs.push([code, lines[i + 1].trim()]);
  }

  let sectionDepth = 0;
  let balancedSections = true;
  let hasEof = false;
  let insunitsCode: number | null = null;
  let currentSection = '';
  let readingInsunits = false;

  const layersDefined = new Set<string>();
  const layerCounts: Record<string, number> = {};
  const entityTypeCounts: Record<string, number> = {};
  let entityCount = 0;
  let zeroLengthLines = 0;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const expandBounds = (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };

  // Track active entity inside ENTITIES section
  let activeType = '';
  let activeLayer = '0';
  let x1: number | null = null;
  let y1: number | null = null;
  let z1: number | null = null;
  let x2: number | null = null;
  let y2: number | null = null;
  let z2: number | null = null;

  const flushEntity = () => {
    if (!activeType) return;
    entityCount++;
    entityTypeCounts[activeType] = (entityTypeCounts[activeType] ?? 0) + 1;
    layerCounts[activeLayer] = (layerCounts[activeLayer] ?? 0) + 1;
    layersDefined.add(activeLayer);

    if (activeType === 'LINE' && x1 !== null && y1 !== null && x2 !== null && y2 !== null) {
      expandBounds(x1, y1);
      expandBounds(x2, y2);
      const dz = (z2 ?? 0) - (z1 ?? 0);
      const len = Math.hypot(x2 - x1, y2 - y1, dz);
      if (len < 1e-4) zeroLengthLines++;
    } else if (x1 !== null && y1 !== null) {
      expandBounds(x1, y1);
    }

    activeType = '';
    activeLayer = '0';
    x1 = y1 = z1 = x2 = y2 = z2 = null;
  };

  for (let i = 0; i < pairs.length; i++) {
    const [code, val] = pairs[i];

    if (code === 0 && val === 'EOF') {
      if (currentSection === 'ENTITIES') flushEntity();
      hasEof = true;
      break;
    }

    if (code === 0 && val === 'SECTION') {
      sectionDepth++;
      const next = pairs[i + 1];
      if (next && next[0] === 2) {
        currentSection = next[1];
      }
      continue;
    }

    if (code === 0 && val === 'ENDSEC') {
      if (currentSection === 'ENTITIES') flushEntity();
      sectionDepth--;
      if (sectionDepth < 0) balancedSections = false;
      currentSection = '';
      readingInsunits = false;
      continue;
    }

    if (currentSection === 'HEADER') {
      if (code === 9) {
        readingInsunits = val === '$INSUNITS';
      } else if (readingInsunits && code === 70) {
        const parsed = Number.parseInt(val, 10);
        if (!Number.isNaN(parsed)) insunitsCode = parsed;
        readingInsunits = false;
      }
    } else if (currentSection === 'TABLES') {
      if (code === 2 && val && val !== 'LAYER' && pairs[i - 1]?.[0] === 0 && pairs[i - 1]?.[1] === 'LAYER') {
        layersDefined.add(val);
      } else if (code === 2 && val && i > 0) {
        // Handle standard LAYER entry where 0/LAYER precedes 2/<layerName>
        let j = i - 1;
        while (j >= 0 && pairs[j][0] !== 0) j--;
        if (j >= 0 && pairs[j][1] === 'LAYER') {
          layersDefined.add(val);
        }
      }
    } else if (currentSection === 'ENTITIES') {
      if (code === 0) {
        flushEntity();
        activeType = val;
        activeLayer = '0';
        continue;
      }
      if (code === 8) activeLayer = val || '0';
      else if (code === 10) {
        const n = Number.parseFloat(val);
        if (Number.isFinite(n) && x1 === null) {
          x1 = n;
        }
      } else if (code === 20) {
        const n = Number.parseFloat(val);
        if (Number.isFinite(n)) {
          if (y1 === null) y1 = n;
        }
      } else if (code === 30) {
        const n = Number.parseFloat(val);
        if (Number.isFinite(n)) z1 = n;
      } else if (code === 11) {
        const n = Number.parseFloat(val);
        if (Number.isFinite(n)) x2 = n;
      } else if (code === 21) {
        const n = Number.parseFloat(val);
        if (Number.isFinite(n)) y2 = n;
      } else if (code === 31) {
        const n = Number.parseFloat(val);
        if (Number.isFinite(n)) z2 = n;
      }
    }
  }

  if (sectionDepth !== 0) balancedSections = false;

  const expectedInsunits = expectedUnit === 'in' ? 1 : 4;
  const unitMatch = insunitsCode === expectedInsunits;
  const layersFound = Array.from(layersDefined).sort();
  const missingStandardLayers = STANDARD_CAM_DXF_HEADER_LAYERS.map((l) => l.name).filter(
    (name) => !layersDefined.has(name)
  );

  const issues: string[] = [];
  const warnings: string[] = [];

  if (!hasEof) issues.push('Missing terminating 0/EOF marker.');
  if (!balancedSections) issues.push('Unbalanced SECTION / ENDSEC blocks detected.');
  if (entityCount === 0) issues.push('No drawing entities found in ENTITIES section.');
  if (zeroLengthLines > 0) {
    issues.push(`${zeroLengthLines} zero-length degenerate LINE segment(s) detected.`);
  }
  if (insunitsCode === null) {
    warnings.push(`Missing $INSUNITS header (expected ${expectedInsunits} for ${expectedUnit}).`);
  } else if (!unitMatch) {
    issues.push(
      `$INSUNITS mismatch: file specifies ${insunitsCode}, expected ${expectedInsunits} (${expectedUnit}).`
    );
  }
  if (missingStandardLayers.length > 0) {
    warnings.push(`Missing standard CAM layer(s): ${missingStandardLayers.join(', ')}.`);
  }

  const bounds: DxfAuditBounds | null =
    Number.isFinite(minX) && Number.isFinite(maxX) && Number.isFinite(minY) && Number.isFinite(maxY)
      ? {
          minX,
          maxX,
          minY,
          maxY,
          width: maxX - minX,
          height: maxY - minY,
        }
      : null;

  return {
    passed: issues.length === 0,
    insunitsCode,
    expectedInsunits,
    unitMatch,
    hasEof,
    balancedSections,
    entityCount,
    zeroLengthLines,
    layersFound,
    missingStandardLayers,
    layerCounts,
    entityTypeCounts,
    bounds,
    issues,
    warnings,
  };
}

function fmtNum(v: number): string {
  return Number.isFinite(v) ? v.toFixed(3) : '0.000';
}

function dxfLine(layer: string, x1: number, y1: number, x2: number, y2: number): string[] {
  if (Math.hypot(x2 - x1, y2 - y1) < 1e-3) return [];
  return [
    '0',
    'LINE',
    '8',
    layer,
    '10',
    fmtNum(x1),
    '20',
    fmtNum(y1),
    '30',
    '0.000',
    '11',
    fmtNum(x2),
    '21',
    fmtNum(y2),
    '31',
    '0.000',
  ];
}

function dxfText(layer: string, x: number, y: number, height: number, text: string): string[] {
  return [
    '0',
    'TEXT',
    '8',
    layer,
    '10',
    fmtNum(x),
    '20',
    fmtNum(y),
    '30',
    '0.000',
    '40',
    fmtNum(height),
    '1',
    text.replace(/[\r\n]+/g, ' '),
  ];
}

/**
 * Generates an audited, CAM-layered 3-view orthographic DXF (Side X-Z, Plan X-Y, Front Y-Z)
 * for the active roll cage / spaceframe assembly.
 */
export function buildCageOrthographicDxf(
  cageResult: CageAssemblyResult,
  unit: UnitSystem,
  projectName: string,
  vehicleName: string
): string {
  const insunits = unit === 'in' ? 1 : 4;
  const scaleLabel = unit === 'in' ? 'in' : 'mm';
  const textH = unit === 'in' ? 2.2 : 55;
  const gap = unit === 'in' ? 24 : 600;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const m of cageResult.members) {
    for (const p of m.points3D) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }
  }
  if (!Number.isFinite(minX)) {
    minX = 0;
    maxX = unit === 'in' ? 60 : 1500;
    minY = unit === 'in' ? -25 : -650;
    maxY = unit === 'in' ? 25 : 650;
    minZ = 0;
    maxZ = unit === 'in' ? 45 : 1150;
  }

  const lenX = maxX - minX;
  const widY = maxY - minY;
  const hgtZ = maxZ - minZ;

  // View offsets
  const sideOx = -minX;
  const sideOy = -minZ;
  const planOx = -minX;
  const planOy = hgtZ + gap - minY;
  const frontOx = lenX + gap - minY;
  const frontOy = -minZ;

  const out: string[] = [
    '0',
    'SECTION',
    '2',
    'HEADER',
    '9',
    '$ACADVER',
    '1',
    'AC1015',
    '9',
    '$INSUNITS',
    '70',
    String(insunits),
    '0',
    'ENDSEC',
    '0',
    'SECTION',
    '2',
    'TABLES',
    '0',
    'TABLE',
    '2',
    'LAYER',
    '70',
    String(STANDARD_CAM_DXF_HEADER_LAYERS.length),
  ];

  for (const layer of STANDARD_CAM_DXF_HEADER_LAYERS) {
    out.push(
      '0',
      'LAYER',
      '2',
      layer.name,
      '70',
      '0',
      '62',
      String(layer.color),
      '6',
      'CONTINUOUS'
    );
  }
  out.push('0', 'ENDTAB', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES');

  const geoLayer = CAM_DXF_LAYER_NAMES.GEOMETRY;
  const clLayer = CAM_DXF_LAYER_NAMES.CENTERLINES;
  const dimLayer = CAM_DXF_LAYER_NAMES.DIMENSIONS;
  const txtLayer = CAM_DXF_LAYER_NAMES.TEXT;
  void CAM_DXF_LAYER_COLORS;

  for (const m of cageResult.members) {
    const isPrimary =
      m.spec.role === 'hoop' ||
      m.spec.outerDiameter >= (unit === 'in' ? 1.65 : 42);
    const targetLayer = isPrimary ? geoLayer : clLayer;
    for (let i = 0; i < m.points3D.length - 1; i++) {
      const a = m.points3D[i];
      const b = m.points3D[i + 1];
      // Side (X, Z)
      out.push(...dxfLine(targetLayer, sideOx + a.x, sideOy + a.z, sideOx + b.x, sideOy + b.z));
      // Plan (X, Y)
      out.push(...dxfLine(targetLayer, planOx + a.x, planOy + a.y, planOx + b.x, planOy + b.y));
      // Front (Y, Z)
      out.push(...dxfLine(targetLayer, frontOx + a.y, frontOy + a.z, frontOx + b.y, frontOy + b.z));
    }
  }

  // Overall datum dimension boxes & centerline crosshairs
  out.push(...dxfLine(dimLayer, 0, -textH * 2.2, lenX, -textH * 2.2));
  out.push(...dxfLine(dimLayer, 0, -textH * 1.4, 0, -textH * 3.0));
  out.push(...dxfLine(dimLayer, lenX, -textH * 1.4, lenX, -textH * 3.0));
  out.push(...dxfLine(dimLayer, -textH * 2.2, 0, -textH * 2.2, hgtZ));
  out.push(...dxfLine(clLayer, 0, planOy, lenX, planOy));
  out.push(...dxfLine(clLayer, frontOx, 0, frontOx, hgtZ));

  // View labels & overall bounds
  out.push(
    ...dxfText(txtLayer, 0, hgtZ + textH * 1.2, textH, `SIDE ELEVATION (X-Z) - ${lenX.toFixed(1)} x ${hgtZ.toFixed(1)} ${scaleLabel}`),
    ...dxfText(txtLayer, 0, planOy + maxY + textH * 1.2, textH, `PLAN VIEW (X-Y) - ${lenX.toFixed(1)} x ${widY.toFixed(1)} ${scaleLabel}`),
    ...dxfText(txtLayer, frontOx + minY, hgtZ + textH * 1.2, textH, `FRONT VIEW (Y-Z) - ${widY.toFixed(1)} x ${hgtZ.toFixed(1)} ${scaleLabel}`),
    ...dxfText(txtLayer, 0, -textH * 4.5, textH * 0.9, `${projectName} | ${vehicleName} | ${cageResult.members.length} tubes | ${scaleLabel}`),
    ...dxfText(txtLayer, lenX * 0.35, -textH * 1.7, textH * 0.75, `L = ${lenX.toFixed(1)} ${scaleLabel}`),
    ...dxfText(txtLayer, -textH * 6.5, hgtZ * 0.5, textH * 0.75, `H = ${hgtZ.toFixed(1)}`)
  );

  out.push('0', 'ENDSEC', '0', 'EOF', '');
  return out.join('\n');
}

function csvCell(val: string | number | undefined): string {
  const s = val === undefined ? '' : String(val);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function buildCageCutListCsv(
  cageResult: CageAssemblyResult,
  unit: UnitSystem
): string {
  const header = [
    'Code',
    'Name',
    'Role',
    'Shape',
    `OD_${unit}`,
    `Wall_${unit}`,
    `Centerline_${unit}`,
    `CutLength_${unit}`,
    'BendCount',
    'StartCopeDeg',
    'EndCopeDeg',
    'EndClockingDeg',
    'WeightKg',
    'StepOrder',
  ].join(',');

  const rows = cageResult.members.map((m) =>
    [
      csvCell(m.spec.code),
      csvCell(m.spec.name),
      csvCell(m.spec.role),
      csvCell(m.spec.shape ?? 'round'),
      m.spec.outerDiameter.toFixed(2),
      m.spec.wallThickness.toFixed(2),
      m.centerlineLength.toFixed(1),
      m.cutLength.toFixed(1),
      m.bends.length,
      m.startCope ? m.startCope.intersectionAngleDeg.toFixed(1) : '',
      m.endCope ? m.endCope.intersectionAngleDeg.toFixed(1) : '',
      m.endBRotationDeg.toFixed(1),
      m.weightKg.toFixed(2),
      m.spec.stepOrder,
    ].join(',')
  );

  return [header, ...rows].join('\n');
}

export function formatDxfAuditText(
  report: DxfAuditReport,
  projectName: string,
  vehicleName: string
): string {
  const lines = [
    `DXF LAYER & GEOMETRY AUDIT REPORT`,
    `Project: ${projectName}`,
    `Vehicle: ${vehicleName}`,
    `Status: ${report.passed ? 'PASS' : 'FAIL'}`,
    `EOF Marker: ${report.hasEof ? 'OK' : 'MISSING'}`,
    `Balanced Sections: ${report.balancedSections ? 'OK' : 'UNBALANCED'}`,
    `$INSUNITS Code: ${report.insunitsCode ?? 'MISSING'} (expected ${report.expectedInsunits})`,
    `Total Entities: ${report.entityCount}`,
    `Zero-Length Lines: ${report.zeroLengthLines}`,
    `Layers Present: ${report.layersFound.join(', ') || 'None'}`,
    `Missing Standard Layers: ${report.missingStandardLayers.join(', ') || 'None'}`,
  ];
  if (report.bounds) {
    lines.push(
      `Bounds Width: ${report.bounds.width.toFixed(2)}`,
      `Bounds Height: ${report.bounds.height.toFixed(2)}`
    );
  }
  if (report.issues.length > 0) {
    lines.push('', 'ISSUES:');
    for (const iss of report.issues) lines.push(`- ${iss}`);
  }
  if (report.warnings.length > 0) {
    lines.push('', 'WARNINGS:');
    for (const w of report.warnings) lines.push(`- ${w}`);
  }
  return lines.join('\n');
}

export interface UnifiedStudioPacketResult {
  filename: string;
  zipBytes: Uint8Array;
  audit: DxfAuditReport;
  fileCount: number;
}

export function buildUnifiedStudioPacketZip(opts: {
  cageInput: CageAssemblyInput;
  cageResult: CageAssemblyResult;
  unit: UnitSystem;
  vehicleModel: VehicleWireframeModel;
  vehicleName: string;
  clearanceReport: VehicleClearanceReport;
}): UnifiedStudioPacketResult {
  const { cageInput, cageResult, unit, vehicleModel, vehicleName, clearanceReport } = opts;
  const projectName = cageInput.projectName || 'Cage Assembly';
  const dxf = buildCageOrthographicDxf(cageResult, unit, projectName, vehicleName);
  const audit = auditDxfContent(dxf, unit);
  const auditTxt = formatDxfAuditText(audit, projectName, vehicleName);
  const cutListCsv = buildCageCutListCsv(cageResult, unit);

  const clrHeader = 'Zone,TargetTube,ClearanceMm,ClearanceIn,Status,Note';
  const clrRows = clearanceReport.zones.map((z) =>
    [
      csvCell(z.zone),
      csvCell(z.targetTube),
      z.clearanceMm.toFixed(1),
      z.clearanceIn.toFixed(2),
      csvCell(z.status.toUpperCase()),
      csvCell(z.note),
    ].join(',')
  );
  const clrCsv = [clrHeader, ...clrRows].join('\n');

  const readme = [
    `${projectName} — Unified Build & Audit Packet`,
    `Vehicle Profile: ${vehicleName} (${vehicleModel})`,
    `Units: ${unit}`,
    `Tube Count: ${cageResult.members.length}`,
    `Clearance Overall: ${clearanceReport.overallStatus.toUpperCase()} (min ${clearanceReport.minClearanceMm.toFixed(1)} mm)`,
    `DXF Audit Status: ${audit.passed ? 'PASS' : 'FAIL'} (${audit.entityCount} entities, ${audit.zeroLengthLines} degenerate)`,
    '',
    'Files Included:',
    '1. 01_cage_orthographic_views.dxf  — 3-view CAD layout on standard 0_GEOMETRY / 1_CENTERLINES / 2_DIMENSIONS / 3_TEXT layers',
    '2. 02_dxf_audit_report.txt         — Verified layer, unit, EOF, section, and bounds audit report',
    '3. 03_cage_cut_list.csv            — Tube-by-tube cut lengths, bend counts, cope angles, clocking & weights',
    '4. 04_clearance_audit.csv          — Body-to-cage zone clearance audit report',
  ].join('\n');

  const entries = [
    { name: '01_cage_orthographic_views.dxf', data: dxf },
    { name: '02_dxf_audit_report.txt', data: auditTxt },
    { name: '03_cage_cut_list.csv', data: cutListCsv },
    { name: '04_clearance_audit.csv', data: clrCsv },
    { name: 'README.txt', data: readme },
  ];

  const safeSlug = projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'studio';
  return {
    filename: `${safeSlug}-${vehicleModel}-build-packet.zip`,
    zipBytes: buildZipBytes(entries),
    audit,
    fileCount: entries.length,
  };
}
