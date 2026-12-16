// ============================================================================
// CNC PLASMA / FIBER LASER / WATERJET G-CODE POST-PROCESSOR & TOOLPATH GENERATOR
// ============================================================================
// Supports Mach3/Mach4, LinuxCNC, GRBL/FluidNC, Torchmate, Hypertherm Edge,
// G41/G42 controller kerf compensation, automatic CCW hole / CW perimeter swirl,
// Initial Height Sensing (IHS touch-off G28.1/G31), pierce dwell, and lead-ins.
// ============================================================================

import { FlatPoint2D } from './workshopFabMath';
import { NestedSheetResult, PlacedSheetHole, PlacedSheetPart } from './sheetNestingMath';
import { UnitSystem } from '../types/engineering';

export type CncDialect =
  | 'mach3-4'
  | 'linuxcnc'
  | 'grbl'
  | 'torchmate'
  | 'hypertherm'
  | 'generic';

export type CncProcessType = 'plasma' | 'laser' | 'waterjet';

export interface CncGcodeConfig {
  dialect: CncDialect;
  processType: CncProcessType;
  kerfMode: 'cam-offset' | 'g41-controller' | 'centerline';
  kerfWidthMm: number;
  safeZMm: number;
  pierceHeightMm: number;
  cutHeightMm: number;
  pierceDelaySec: number;
  cuttingFeedRateMmMin: number;
  rapidFeedRateMmMin: number;
  plungeFeedRateMmMin: number;
  enableIhs: boolean;
  leadInType: 'linear-tangent' | 'linear-45deg' | 'arc-quarter' | 'none';
  leadInLengthMm: number;
  leadOutLengthMm: number;
  unit: UnitSystem;
  autoSwirlDirection: boolean; // CW outer, CCW hole for plasma
  materialName?: string;
  materialThicknessMm?: number;
}

export interface CncToolpathSegment {
  type: 'rapid' | 'lead-in' | 'cut' | 'lead-out' | 'pierce';
  x1: number;
  y1: number;
  z1: number;
  x2: number;
  y2: number;
  z2: number;
  feedMmMin?: number;
  isArc?: boolean;
  arcI?: number;
  arcJ?: number;
  clockwise?: boolean;
  kind?: 'hole' | 'outer' | 'rapid';
  partName?: string;
}

export interface CncGcodeOutput {
  gcode: string;
  linesCount: number;
  totalRapidDistanceMm: number;
  totalCutDistanceMm: number;
  totalPierceCount: number;
  torchOnTimeMinutes: number;
  rapidTimeMinutes: number;
  totalJobTimeMinutes: number;
  toolpaths: CncToolpathSegment[];
  warnings: string[];
}

export const CNC_DIALECT_PRESETS: Record<
  CncDialect,
  {
    name: string;
    description: string;
    fileExtension: string;
    torchOnCommand: string;
    torchOffCommand: string;
    ihsCommand: (pierceZMm: number, isInch: boolean) => string[];
  }
> = {
  'mach3-4': {
    name: 'Mach3 / Mach4 Industrial CNC',
    description: 'Standard M03 torch fire with G04 P<sec> dwell, G28.1 probe IHS, and M05 torch off.',
    fileExtension: '.tap',
    torchOnCommand: 'M03',
    torchOffCommand: 'M05',
    ihsCommand: (pierceZMm, isInch) => {
      const zScale = isInch ? 1 / 25.4 : 1;
      const dec = isInch ? 4 : 2;
      const probeZ = (0.5 * zScale).toFixed(dec);
      const probeFeed = Math.round(500 * zScale);
      const switchOffset = (-1.5 * zScale).toFixed(dec);
      const pierceZ = (pierceZMm * zScale).toFixed(dec);
      return [
        `G28.1 Z${probeZ} F${probeFeed} (Ohmic / switch touch-off)`,
        `G92 Z${switchOffset} (Switch overtravel offset)`,
        `G00 Z${pierceZ} (Move to pierce height)`,
      ];
    },
  },
  linuxcnc: {
    name: 'LinuxCNC (EMC2 / Mesa)',
    description: 'G64 continuous motion path blending, M03 spindle/torch pin, and G04 dwell.',
    fileExtension: '.ngc',
    torchOnCommand: 'M03 S1000',
    torchOffCommand: 'M05',
    ihsCommand: (pierceZMm, isInch) => {
      const zScale = isInch ? 1 / 25.4 : 1;
      const dec = isInch ? 4 : 2;
      const probeDepth = (-10.0 * zScale).toFixed(isInch ? 3 : 1);
      const probeFeed = Math.round(400 * zScale);
      const pierceZ = (pierceZMm * zScale).toFixed(dec);
      return [
        `G38.2 Z${probeDepth} F${probeFeed} (Straight probe touch-off)`,
        'G92 Z0.0',
        `G00 Z${pierceZ} (Move to pierce height)`,
      ];
    },
  },
  grbl: {
    name: 'GRBL / FluidNC Laser & Plasma',
    description: 'Lightweight motion controller with M03/M04 dynamic laser or relay trigger and G04 P<sec>.',
    fileExtension: '.gcode',
    torchOnCommand: 'M03 S1000',
    torchOffCommand: 'M05 S0',
    ihsCommand: () => [],
  },
  torchmate: {
    name: 'Torchmate / Lincoln Electric CAD',
    description: 'Dedicated plasma motion controller with Arc-OK voltage sensing and M50/M51.',
    fileExtension: '.cnc',
    torchOnCommand: 'M50 (Torch Fire)',
    torchOffCommand: 'M51 (Torch Extinguish)',
    ihsCommand: (pierceZMm, isInch) => {
      const zScale = isInch ? 1 / 25.4 : 1;
      const dec = isInch ? 4 : 2;
      const probeDepth = (-15.0 * zScale).toFixed(isInch ? 3 : 1);
      const probeFeed = Math.round(600 * zScale);
      const pierceZ = (pierceZMm * zScale).toFixed(dec);
      return [
        `G31 Z${probeDepth} F${probeFeed} (Lifter touch)`,
        'G92 Z0',
        `G00 Z${pierceZ} (Move to pierce height)`,
      ];
    },
  },
  hypertherm: {
    name: 'Hypertherm Edge Connect / Phoenix',
    description: 'Automated Powermax/XPR plasma protocol with THC cut voltage hold & Pierce Shield Protect.',
    fileExtension: '.nc',
    torchOnCommand: 'M07 (Plasma Gas & Pilot Arc)',
    torchOffCommand: 'M08 (Plasma Off & Shield Purge)',
    ihsCommand: (pierceZMm, isInch) => {
      const zScale = isInch ? 1 / 25.4 : 1;
      const dec = isInch ? 4 : 2;
      const probeFeed = Math.round(500 * zScale);
      const pierceZ = (pierceZMm * zScale).toFixed(dec);
      return [
        `G28.1 Z0.0 F${probeFeed}`,
        `G00 Z${pierceZ} (Move to pierce height)`,
      ];
    },
  },
  generic: {
    name: 'Generic ISO 6983 G-code',
    description: 'Universal standard Fanuc/Haas compatible RS-274D motion code.',
    fileExtension: '.nc',
    torchOnCommand: 'M03',
    torchOffCommand: 'M05',
    ihsCommand: () => [],
  },
};

export function createDefaultCncGcodeConfig(
  process: CncProcessType = 'plasma',
  unit: UnitSystem = 'mm'
): CncGcodeConfig {
  const isPlasma = process === 'plasma';
  return {
    dialect: isPlasma ? 'mach3-4' : 'grbl',
    processType: process,
    kerfMode: 'cam-offset',
    kerfWidthMm: isPlasma ? 1.4 : 0.2,
    safeZMm: 25.0,
    pierceHeightMm: isPlasma ? 3.5 : 1.0,
    cutHeightMm: isPlasma ? 1.5 : 0.8,
    pierceDelaySec: isPlasma ? 0.6 : 0.1,
    cuttingFeedRateMmMin: isPlasma ? 2200 : 1200,
    rapidFeedRateMmMin: 8000,
    plungeFeedRateMmMin: 600,
    enableIhs: isPlasma,
    leadInType: 'linear-tangent',
    leadInLengthMm: isPlasma ? 4.0 : 1.5,
    leadOutLengthMm: isPlasma ? 1.5 : 0.5,
    unit,
    autoSwirlDirection: isPlasma,
    materialName: 'Mild Steel A36',
    materialThicknessMm: 3.0,
  };
}

/**
 * Calculates polygon signed area to determine vertex winding order (CW vs CCW).
 */
function getPolygonSignedArea(pts: FlatPoint2D[]): number {
  let area2 = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area2 += a.x * b.y - b.x * a.y;
  }
  return area2 * 0.5;
}

/**
 * Ensures points are arranged in specified winding order (CW for negative Cartesian area, CCW for positive).
 */
function orientPolygon(pts: FlatPoint2D[], wantClockwise: boolean): FlatPoint2D[] {
  if (pts.length < 3) return [...pts];
  const currentArea = getPolygonSignedArea(pts);
  const isCurrentlyCW = currentArea < 0; // standard screen/cartesian right-hand
  if ((wantClockwise && !isCurrentlyCW) || (!wantClockwise && isCurrentlyCW)) {
    return [...pts].reverse();
  }
  return [...pts];
}

/**
 * Computes unit normal vector from edge segment (P1 -> P2), pointing to the right of the direction vector.
 */
function getRightHandNormal(p1: FlatPoint2D, p2: FlatPoint2D): FlatPoint2D {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.max(1e-6, Math.hypot(dx, dy));
  // Rotating vector (dx, dy) 90 deg clockwise gives (dy, -dx)
  return { x: dy / len, y: -dx / len };
}

/**
 * Post-processes a nested sheet into production-grade CNC G-code with lead-ins,
 * piercing order, IHS, and full statistics.
 */
export function generateCncGcode(
  sheet: NestedSheetResult,
  config: CncGcodeConfig,
  sheetIndex = 0
): CncGcodeOutput {
  const dialectInfo = CNC_DIALECT_PRESETS[config.dialect] ?? CNC_DIALECT_PRESETS.generic;
  const isInch = config.unit === 'in';
  const scale = isInch ? 1 / 25.4 : 1;
  const unitCode = isInch ? 'G20' : 'G21'; // G20 = inches, G21 = mm
  const fmt = (valMm: number) => (valMm * scale).toFixed(isInch ? 4 : 3);
  const fmtFeed = (feedMmMin: number) =>
    Math.max(1, Math.round(isInch ? feedMmMin / 25.4 : feedMmMin)).toString();
  const useControllerKerf = config.kerfMode === 'g41-controller';

  const lines: string[] = [];
  const toolpaths: CncToolpathSegment[] = [];
  const warnings: string[] = [];

  let curX = 0;
  let curY = 0;
  let curZ = config.safeZMm;

  let totalRapidDistMm = 0;
  let totalCutDistMm = 0;
  let totalPierceCount = 0;
  let torchOnTimeSec = 0;

  // Header & Safety Blocks
  lines.push(`(=============================================================)`);
  lines.push(`( PROGRAM: FORMMETAL CNC POST-PROCESSOR )`);
  lines.push(`( CONTROLLER: ${dialectInfo.name.toUpperCase()} )`);
  lines.push(`( PROCESS: ${config.processType.toUpperCase()} CUTTING )`);
  lines.push(`( SHEET #${sheetIndex + 1} - ${sheet.placedParts.length} PARTS PLACED )`);
  if (config.materialName) {
    lines.push(
      `( MATERIAL: ${config.materialName} · THICKNESS: ${config.materialThicknessMm ?? 3} mm )`
    );
  }
  lines.push(`( KERF COMPENSATION: ${config.kerfMode.toUpperCase()} [${config.kerfWidthMm} mm] )`);
  lines.push(`( FEED: ${config.cuttingFeedRateMmMin} mm/min [${fmtFeed(config.cuttingFeedRateMmMin)} ${isInch ? 'IPM' : 'mm/min'}] )`);
  lines.push(`( GENERATED: ${new Date().toISOString()} )`);
  lines.push(`(=============================================================)`);
  lines.push(unitCode); // Units
  lines.push('G90 G40 G80 G49 (Absolute programming, cancel radius comp, cancel cycles)');
  if (config.dialect === 'linuxcnc') {
    lines.push(
      isInch
        ? 'G64 P0.008 Q0.004 (Path blending tolerance)'
        : 'G64 P0.20 Q0.10 (Path blending tolerance)'
    );
  }
  lines.push(`G00 Z${fmt(config.safeZMm)} (Retract to safe transit plane)`);
  lines.push('');

  // Helper to record rapid traverse
  const rapidTo = (xMm: number, yMm: number) => {
    const dist = Math.hypot(xMm - curX, yMm - curY);
    totalRapidDistMm += dist;
    lines.push(`G00 X${fmt(xMm)} Y${fmt(yMm)}`);
    toolpaths.push({
      type: 'rapid',
      x1: curX,
      y1: curY,
      z1: curZ,
      x2: xMm,
      y2: yMm,
      z2: curZ,
      kind: 'rapid',
    });
    curX = xMm;
    curY = yMm;
  };

  // Helper for torch ignition, IHS touch-off to pierce height, dwell, and plunge to cut height
  const executePierce = (kind: 'hole' | 'outer', partName: string) => {
    totalPierceCount++;
    torchOnTimeSec += config.pierceDelaySec;

    lines.push(`( --- Pierce #${totalPierceCount}: ${partName} [${kind.toUpperCase()}] --- )`);
    if (config.enableIhs && dialectInfo.ihsCommand) {
      const ihsLines = dialectInfo.ihsCommand(config.pierceHeightMm, isInch);
      ihsLines.forEach((cmd) => lines.push(cmd));
      if (ihsLines.length > 0) {
        curZ = config.pierceHeightMm;
      } else if (config.pierceHeightMm !== curZ) {
        lines.push(`G00 Z${fmt(config.pierceHeightMm)} (Pierce height)`);
        curZ = config.pierceHeightMm;
      }
    } else {
      if (config.pierceHeightMm !== curZ) {
        lines.push(`G00 Z${fmt(config.pierceHeightMm)} (Pierce height)`);
        curZ = config.pierceHeightMm;
      }
    }

    lines.push(dialectInfo.torchOnCommand);
    if (config.pierceDelaySec > 0) {
      // ISO RS-274D, Mach3/4, LinuxCNC, GRBL v1.1/FluidNC, Torchmate, and Hypertherm all use seconds for G04 P
      const delayVal = config.pierceDelaySec.toFixed(2);
      lines.push(`G04 P${delayVal} (Pierce dwell ${config.pierceDelaySec}s)`);
    }

    if (Math.abs(config.cutHeightMm - curZ) > 1e-4) {
      lines.push(
        `G01 Z${fmt(config.cutHeightMm)} F${fmtFeed(config.plungeFeedRateMmMin)} (Plunge to cut height)`
      );
      curZ = config.cutHeightMm;
    }
  };

  // Helper for torch extinction & safe retract
  const executeTorchOff = () => {
    lines.push(dialectInfo.torchOffCommand);
    lines.push(`G00 Z${fmt(config.safeZMm)} (Retract to safe Z)`);
    curZ = config.safeZMm;
    lines.push('');
  };

  // Process all placed parts: CRITICAL RULE - cut internal holes first, then outer perimeters!
  for (let pIdx = 0; pIdx < sheet.placedParts.length; pIdx++) {
    const part = sheet.placedParts[pIdx];
    lines.push(`(*************************************************************)`);
    lines.push(`( PART #${pIdx + 1}: ${part.name.toUpperCase()} )`);
    lines.push(`(*************************************************************)`);

    // 1. Internal Holes (Must be cut first while plate remains rigid)
    for (let hIdx = 0; hIdx < part.holes.length; hIdx++) {
      const hole = part.holes[hIdx];
      // Only use CAM-precompensated hole diameter when kerfMode === 'cam-offset';
      // in 'g41-controller' or 'centerline' mode, program the nominal CAD diameter.
      const programmedHoleDia =
        config.kerfMode === 'cam-offset' ? (hole.compensatedDiaMm ?? hole.diaMm) : hole.diaMm;
      const holeR = Math.max(0.5, programmedHoleDia * 0.5);
      const holeCx = hole.x;
      const holeCy = hole.y;

      // Internal hole swirl direction for plasma: CCW (G03) so square cut edge is on keeper part
      // Start point at right 3 o'clock position (holeCx + holeR, holeCy)
      const startX = holeCx + holeR;
      const startY = holeCy;

      // Lead-in: pierce inside the scrap hole at center or offset
      const effectiveLeadInLen =
        config.leadInType === 'none' ? 0 : Math.min(holeR * 0.7, config.leadInLengthMm);
      const pierceX =
        config.leadInType === 'arc-quarter'
          ? holeCx + holeR - effectiveLeadInLen
          : config.leadInType === 'linear-45deg'
            ? startX - effectiveLeadInLen * Math.SQRT1_2
            : startX - effectiveLeadInLen;
      const pierceY =
        config.leadInType === 'arc-quarter'
          ? holeCy - effectiveLeadInLen
          : config.leadInType === 'linear-45deg'
            ? startY - effectiveLeadInLen * Math.SQRT1_2
            : startY;

      rapidTo(pierceX, pierceY);
      executePierce('hole', `${part.name} Hole #${hIdx + 1}`);

      const compHolePrefix = useControllerKerf ? 'G41 ' : '';

      if (effectiveLeadInLen > 1e-3) {
        if (config.leadInType === 'arc-quarter') {
          const arcLeadDist = (Math.PI * 0.5) * effectiveLeadInLen;
          totalCutDistMm += arcLeadDist;
          torchOnTimeSec += (arcLeadDist / config.cuttingFeedRateMmMin) * 60;
          lines.push(
            `${compHolePrefix}G03 X${fmt(startX)} Y${fmt(startY)} I${fmt(0)} J${fmt(effectiveLeadInLen)} F${fmtFeed(config.cuttingFeedRateMmMin)} (Quarter-arc lead-in to hole)`
          );
          toolpaths.push({
            type: 'lead-in',
            x1: pierceX,
            y1: pierceY,
            z1: curZ,
            x2: startX,
            y2: startY,
            z2: curZ,
            isArc: true,
            arcI: 0,
            arcJ: effectiveLeadInLen,
            clockwise: false,
            feedMmMin: config.cuttingFeedRateMmMin,
            kind: 'hole',
            partName: part.name,
          });
        } else {
          const linLeadDist = Math.hypot(startX - pierceX, startY - pierceY);
          totalCutDistMm += linLeadDist;
          torchOnTimeSec += (linLeadDist / config.cuttingFeedRateMmMin) * 60;
          lines.push(
            `${compHolePrefix}G01 X${fmt(startX)} Y${fmt(startY)} F${fmtFeed(config.cuttingFeedRateMmMin)} (Lead-in to perimeter)`
          );
          toolpaths.push({
            type: 'lead-in',
            x1: pierceX,
            y1: pierceY,
            z1: curZ,
            x2: startX,
            y2: startY,
            z2: curZ,
            feedMmMin: config.cuttingFeedRateMmMin,
            kind: 'hole',
            partName: part.name,
          });
        }
        curX = startX;
        curY = startY;
      } else if (useControllerKerf) {
        lines.push('G41 (Enable left kerf compensation)');
      }

      // Full CCW circle: G03 with I offset of -holeR
      lines.push(
        `G03 X${fmt(startX)} Y${fmt(startY)} I${fmt(-holeR)} J0.000 F${fmtFeed(config.cuttingFeedRateMmMin)} (Full 360 CCW hole)`
      );
      const holeCircumference = 2 * Math.PI * holeR;
      totalCutDistMm += holeCircumference;
      torchOnTimeSec += (holeCircumference / config.cuttingFeedRateMmMin) * 60;
      toolpaths.push({
        type: 'cut',
        x1: startX,
        y1: startY,
        z1: curZ,
        x2: startX,
        y2: startY,
        z2: curZ,
        isArc: true,
        arcI: -holeR,
        arcJ: 0,
        clockwise: false,
        feedMmMin: config.cuttingFeedRateMmMin,
        kind: 'hole',
        partName: part.name,
      });

      // Small lead-out into hole scrap (cancel G40 if controller kerf active)
      const holeLeadOutLen = Math.min(holeR * 0.3, config.leadOutLengthMm);
      const leadOutX = holeCx + holeR - holeLeadOutLen;
      const cancelCompPrefix = useControllerKerf ? 'G40 ' : '';
      if (holeLeadOutLen > 1e-3 || useControllerKerf) {
        totalCutDistMm += holeLeadOutLen;
        torchOnTimeSec += (holeLeadOutLen / config.cuttingFeedRateMmMin) * 60;
        lines.push(`${cancelCompPrefix}G01 X${fmt(leadOutX)} Y${fmt(startY)} (Lead-out scrap overlap)`);
        toolpaths.push({
          type: 'lead-out',
          x1: startX,
          y1: startY,
          z1: curZ,
          x2: leadOutX,
          y2: startY,
          z2: curZ,
          kind: 'hole',
          partName: part.name,
        });
        curX = leadOutX;
        curY = startY;
      }

      executeTorchOff();
    }

    // 2. Outer Perimeter Cut
    const rawOutline =
      config.kerfMode === 'cam-offset' && part.compensatedOutline && part.compensatedOutline.length >= 3
        ? part.compensatedOutline
        : part.outerOutline;

    if (rawOutline && rawOutline.length >= 3) {
      // Swirl rule for plasma: Clockwise (CW) for outer perimeter
      const wantCW = config.autoSwirlDirection && config.processType === 'plasma';
      const outline = orientPolygon(rawOutline, wantCW);

      // Find longest edge for cleanest lead-in
      let bestEdgeIdx = 0;
      let maxEdgeLen = 0;
      for (let i = 0; i < outline.length; i++) {
        const p1 = outline[i];
        const p2 = outline[(i + 1) % outline.length];
        const len = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        if (len > maxEdgeLen) {
          maxEdgeLen = len;
          bestEdgeIdx = i;
        }
      }

      // Re-order outline array so it starts midway along the best edge
      const edgeP1 = outline[bestEdgeIdx];
      const edgeP2 = outline[(bestEdgeIdx + 1) % outline.length];
      const edgeLen = Math.max(1e-6, Math.hypot(edgeP2.x - edgeP1.x, edgeP2.y - edgeP1.y));
      const edgeTx = (edgeP2.x - edgeP1.x) / edgeLen;
      const edgeTy = (edgeP2.y - edgeP1.y) / edgeLen;

      const entryPt: FlatPoint2D = {
        x: (edgeP1.x + edgeP2.x) * 0.5,
        y: (edgeP1.y + edgeP2.y) * 0.5,
      };

      // Normal pointing outward into skeleton/scrap
      const edgeNormal = getRightHandNormal(edgeP1, edgeP2);
      // For CW polygon, right-hand normal points inward (left of path is outward)
      const scrapDirSign = wantCW ? -1 : 1;
      const outNx = edgeNormal.x * scrapDirSign;
      const outNy = edgeNormal.y * scrapDirSign;

      const outerLeadInLen = config.leadInType === 'none' ? 0 : config.leadInLengthMm;
      let piercePt: FlatPoint2D;
      if (config.leadInType === 'linear-45deg') {
        piercePt = {
          x: entryPt.x + (outNx - edgeTx) * outerLeadInLen * Math.SQRT1_2,
          y: entryPt.y + (outNy - edgeTy) * outerLeadInLen * Math.SQRT1_2,
        };
      } else if (config.leadInType === 'arc-quarter') {
        piercePt = {
          x: entryPt.x + (outNx - edgeTx) * outerLeadInLen,
          y: entryPt.y + (outNy - edgeTy) * outerLeadInLen,
        };
      } else {
        piercePt = {
          x: entryPt.x + outNx * outerLeadInLen,
          y: entryPt.y + outNy * outerLeadInLen,
        };
      }

      rapidTo(piercePt.x, piercePt.y);
      executePierce('outer', `${part.name} Outer Boundary`);

      // Controller kerf side: CW outer has scrap on LEFT (G41); CCW outer has scrap on RIGHT (G42)
      const compOuterCode = wantCW ? 'G41' : 'G42';
      const compOuterPrefix = useControllerKerf ? `${compOuterCode} ` : '';

      // Lead-in to perimeter entry point
      if (outerLeadInLen > 1e-3) {
        if (config.leadInType === 'arc-quarter') {
          // Center of quarter-circle sits at entryPt + outN * R
          const arcCx = entryPt.x + outNx * outerLeadInLen;
          const arcCy = entryPt.y + outNy * outerLeadInLen;
          const arcI = arcCx - piercePt.x;
          const arcJ = arcCy - piercePt.y;
          const arcG = wantCW ? 'G02' : 'G03';
          const arcDist = (Math.PI * 0.5) * outerLeadInLen;
          totalCutDistMm += arcDist;
          torchOnTimeSec += (arcDist / config.cuttingFeedRateMmMin) * 60;
          lines.push(
            `${compOuterPrefix}${arcG} X${fmt(entryPt.x)} Y${fmt(entryPt.y)} I${fmt(arcI)} J${fmt(arcJ)} F${fmtFeed(config.cuttingFeedRateMmMin)} (Quarter-arc lead-in to perimeter)`
          );
          toolpaths.push({
            type: 'lead-in',
            x1: piercePt.x,
            y1: piercePt.y,
            z1: curZ,
            x2: entryPt.x,
            y2: entryPt.y,
            z2: curZ,
            isArc: true,
            arcI,
            arcJ,
            clockwise: wantCW,
            feedMmMin: config.cuttingFeedRateMmMin,
            kind: 'outer',
            partName: part.name,
          });
        } else {
          const linLeadDist = Math.hypot(entryPt.x - piercePt.x, entryPt.y - piercePt.y);
          totalCutDistMm += linLeadDist;
          torchOnTimeSec += (linLeadDist / config.cuttingFeedRateMmMin) * 60;
          lines.push(
            `${compOuterPrefix}G01 X${fmt(entryPt.x)} Y${fmt(entryPt.y)} F${fmtFeed(config.cuttingFeedRateMmMin)} (Lead-in to perimeter)`
          );
          toolpaths.push({
            type: 'lead-in',
            x1: piercePt.x,
            y1: piercePt.y,
            z1: curZ,
            x2: entryPt.x,
            y2: entryPt.y,
            z2: curZ,
            feedMmMin: config.cuttingFeedRateMmMin,
            kind: 'outer',
            partName: part.name,
          });
        }
        curX = entryPt.x;
        curY = entryPt.y;
      } else if (useControllerKerf) {
        lines.push(`${compOuterCode} (Enable controller kerf compensation)`);
      }

      // Traverse vertices from (bestEdgeIdx + 1) around to bestEdgeIdx, then back to entryPt
      const fullPathPts: FlatPoint2D[] = [];
      const N = outline.length;
      for (let k = 1; k <= N; k++) {
        const vIdx = (bestEdgeIdx + k) % N;
        fullPathPts.push(outline[vIdx]);
      }
      fullPathPts.push(entryPt); // Close loop back to mid-edge entry

      for (const pt of fullPathPts) {
        const segDist = Math.hypot(pt.x - curX, pt.y - curY);
        if (segDist > 0.001) {
          totalCutDistMm += segDist;
          torchOnTimeSec += (segDist / config.cuttingFeedRateMmMin) * 60;
          lines.push(`G01 X${fmt(pt.x)} Y${fmt(pt.y)} F${fmtFeed(config.cuttingFeedRateMmMin)}`);
          toolpaths.push({
            type: 'cut',
            x1: curX,
            y1: curY,
            z1: curZ,
            x2: pt.x,
            y2: pt.y,
            z2: curZ,
            feedMmMin: config.cuttingFeedRateMmMin,
            kind: 'outer',
            partName: part.name,
          });
          curX = pt.x;
          curY = pt.y;
        }
      }

      // Small lead-out into scrap (cancel G40 if controller kerf active)
      const leadOutLen = config.leadOutLengthMm;
      const leadOutPt: FlatPoint2D = {
        x: entryPt.x + outNx * leadOutLen,
        y: entryPt.y + outNy * leadOutLen,
      };
      const cancelOuterPrefix = useControllerKerf ? 'G40 ' : '';
      if (leadOutLen > 1e-3 || useControllerKerf) {
        totalCutDistMm += leadOutLen;
        torchOnTimeSec += (leadOutLen / config.cuttingFeedRateMmMin) * 60;
        lines.push(`${cancelOuterPrefix}G01 X${fmt(leadOutPt.x)} Y${fmt(leadOutPt.y)} (Lead-out overlap)`);
        toolpaths.push({
          type: 'lead-out',
          x1: curX,
          y1: curY,
          z1: curZ,
          x2: leadOutPt.x,
          y2: leadOutPt.y,
          z2: curZ,
          kind: 'outer',
          partName: part.name,
        });
        curX = leadOutPt.x;
        curY = leadOutPt.y;
      }

      executeTorchOff();
    }
  }

  // Program End Footer
  lines.push(`(=============================================================)`);
  lines.push(`( JOB SUMMARY )`);
  lines.push(`( TOTAL PIERCES: ${totalPierceCount} )`);
  lines.push(`( TOTAL CUT DISTANCE: ${totalCutDistMm.toFixed(1)} mm [${fmt(totalCutDistMm)} ${isInch ? 'in' : 'mm'}] )`);
  lines.push(`( TOTAL RAPID DISTANCE: ${totalRapidDistMm.toFixed(1)} mm )`);
  lines.push(`(=============================================================)`);
  lines.push('G00 Z' + fmt(config.safeZMm) + ' (Safe parking height)');
  lines.push('G00 X0.000 Y0.000 (Return to Sheet Datum X0 Y0)');
  lines.push('M30 (End of Program)');

  const rapidTimeSec = (totalRapidDistMm / config.rapidFeedRateMmMin) * 60;
  const totalJobTimeMinutes = Number(((torchOnTimeSec + rapidTimeSec) / 60).toFixed(2));
  const torchOnTimeMinutes = Number((torchOnTimeSec / 60).toFixed(2));
  const rapidTimeMinutes = Number((rapidTimeSec / 60).toFixed(2));

  if (totalPierceCount === 0) {
    warnings.push('No cutting contours were placed on this sheet.');
  }

  return {
    gcode: lines.join('\n'),
    linesCount: lines.length,
    totalRapidDistanceMm: Number(totalRapidDistMm.toFixed(1)),
    totalCutDistanceMm: Number(totalCutDistMm.toFixed(1)),
    totalPierceCount,
    torchOnTimeMinutes,
    rapidTimeMinutes,
    totalJobTimeMinutes,
    toolpaths,
    warnings,
  };
}

/**
 * Triggers a browser text download of the generated G-code file with correct dialect extension.
 */
export function downloadCncGcode(
  gcode: string,
  filename: string,
  dialect: CncDialect
): void {
  const ext = CNC_DIALECT_PRESETS[dialect]?.fileExtension ?? '.nc';
  const cleanName = filename.endsWith(ext) ? filename : `${filename}${ext}`;
  const blob = new Blob([gcode], { type: 'text/plain;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = cleanName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
