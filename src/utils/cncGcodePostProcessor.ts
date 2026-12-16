// ============================================================================
// CNC PLASMA / FIBER LASER / WATERJET G-CODE POST-PROCESSOR & TOOLPATH GENERATOR
// ============================================================================
// Supports Mach3/Mach4, LinuxCNC, GRBL/FluidNC, Torchmate, Hypertherm Edge,
// G41/G42 controller kerf compensation, automatic CCW hole / CW perimeter swirl,
// Initial Height Sensing (IHS touch-off G28.1/G31), pierce dwell, lead-ins,
// small-hole feed slowdown & THC inhibit, micro-tabs/bridges, and common-line cutting.
// ============================================================================

import { FlatPoint2D } from './workshopFabMath';
import { NestedSheetResult } from './sheetNestingMath';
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
  // Shop-Floor Features (#3)
  smallHoleEnabled?: boolean;
  smallHoleMaxDiaMm?: number; // Holes <= this dia cut slower with THC inhibited
  smallHoleFeedPct?: number; // Percentage of cuttingFeedRateMmMin (e.g. 60%)
  smallHoleThcInhibit?: boolean;
  thcOffCode?: string;
  thcOnCode?: string;
  microTabsEnabled?: boolean;
  microTabWidthMm?: number; // Uncut bridge width (e.g. 2.5 mm)
  microTabMaxPartDimMm?: number; // Tab parts whose max(W,H) <= this (0 = all parts)
  microTabCount?: 1 | 2;
  commonLineCutting?: boolean; // Deduplicate shared colinear outer edges between adjacent parts
}

export interface CncToolpathSegment {
  type: 'rapid' | 'lead-in' | 'cut' | 'lead-out' | 'pierce' | 'tab';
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
  kind?: 'hole' | 'outer' | 'rapid' | 'tab';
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
  smallHolesSlowedCount: number;
  microTabsInsertedCount: number;
  commonLineEdgesMerged: number;
  commonLineSavedCutMm: number;
}

export const CNC_DIALECT_PRESETS: Record<
  CncDialect,
  {
    name: string;
    description: string;
    fileExtension: string;
    torchOnCommand: string;
    torchOffCommand: string;
    defaultThcOffCommand: string;
    defaultThcOnCommand: string;
    ihsCommand: (pierceZMm: number, isInch: boolean) => string[];
  }
> = {
  'mach3-4': {
    name: 'Mach3 / Mach4 Industrial CNC',
    description: 'Standard M03 torch fire with G04 P<sec> dwell, G28.1 probe IHS, M62/M63 THC hold, and M05 torch off.',
    fileExtension: '.tap',
    torchOnCommand: 'M03',
    torchOffCommand: 'M05',
    defaultThcOffCommand: 'M62 P1 (THC Inhibit - Small Hole)',
    defaultThcOnCommand: 'M63 P1 (THC Enable)',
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
    name: 'LinuxCNC (EMC2 / Mesa / QtPlasmaC)',
    description: 'G64 continuous motion path blending, M03 spindle/torch pin, M62/M63 P0 THC hold, and G04 dwell.',
    fileExtension: '.ngc',
    torchOnCommand: 'M03 S1000',
    torchOffCommand: 'M05',
    defaultThcOffCommand: 'M62 P0 (THC Inhibit - Small Hole)',
    defaultThcOnCommand: 'M63 P0 (THC Enable)',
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
    defaultThcOffCommand: '(THC Inhibit - Small Hole)',
    defaultThcOnCommand: '(THC Enable)',
    ihsCommand: () => [],
  },
  torchmate: {
    name: 'Torchmate / Lincoln Electric CAD',
    description: 'Dedicated plasma motion controller with Arc-OK voltage sensing, M20/M21 THC hold, and M50/M51.',
    fileExtension: '.cnc',
    torchOnCommand: 'M50 (Torch Fire)',
    torchOffCommand: 'M51 (Torch Extinguish)',
    defaultThcOffCommand: 'M20 (THC Disable - Small Hole)',
    defaultThcOnCommand: 'M21 (THC Enable)',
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
    description: 'Automated Powermax/XPR plasma protocol with M50/M51 THC hold & Pierce Shield Protect.',
    fileExtension: '.nc',
    torchOnCommand: 'M07 (Plasma Gas & Pilot Arc)',
    torchOffCommand: 'M08 (Plasma Off & Shield Purge)',
    defaultThcOffCommand: 'M50 (THC Hold - Small Hole)',
    defaultThcOnCommand: 'M51 (THC Resume)',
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
    defaultThcOffCommand: '(THC Hold - Small Hole)',
    defaultThcOnCommand: '(THC Resume)',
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
    smallHoleEnabled: isPlasma,
    smallHoleMaxDiaMm: 25.0,
    smallHoleFeedPct: 60,
    smallHoleThcInhibit: isPlasma,
    microTabsEnabled: false,
    microTabWidthMm: 2.5,
    microTabMaxPartDimMm: 180,
    microTabCount: 1,
    commonLineCutting: false,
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
  const isCurrentlyCW = currentArea < 0;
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
  return { x: dy / len, y: -dx / len };
}

interface CutSegmentRecord {
  p1: FlatPoint2D;
  p2: FlatPoint2D;
}

/**
 * Checks whether segment (a1 -> a2) is already covered by a previously cut colinear segment
 * within the common-line tolerance (<= kerf + 0.6 mm perpendicular, >= 90% overlap).
 */
function isCoveredByPreviouslyCutEdge(
  a1: FlatPoint2D,
  a2: FlatPoint2D,
  prevSegments: CutSegmentRecord[],
  maxPerpDistMm: number
): boolean {
  const adx = a2.x - a1.x;
  const ady = a2.y - a1.y;
  const alen = Math.hypot(adx, ady);
  if (alen < 10) return false;
  const ux = adx / alen;
  const uy = ady / alen;

  for (const prev of prevSegments) {
    const bdx = prev.p2.x - prev.p1.x;
    const bdy = prev.p2.y - prev.p1.y;
    const blen = Math.hypot(bdx, bdy);
    if (blen < 10) continue;
    // Parallel check
    const cross = Math.abs(ux * (bdy / blen) - uy * (bdx / blen));
    if (cross > 0.015) continue;
    // Perpendicular distance
    const perp = Math.abs((prev.p1.x - a1.x) * -uy + (prev.p1.y - a1.y) * ux);
    if (perp > maxPerpDistMm) continue;
    // Projection overlap along a1 -> a2
    const p1 = (prev.p1.x - a1.x) * ux + (prev.p1.y - a1.y) * uy;
    const p2 = (prev.p2.x - a1.x) * ux + (prev.p2.y - a1.y) * uy;
    const ovStart = Math.max(0, Math.min(p1, p2));
    const ovEnd = Math.min(alen, Math.max(p1, p2));
    if (ovEnd - ovStart >= alen * 0.9) {
      return true;
    }
  }
  return false;
}

/**
 * Post-processes a nested sheet into production-grade CNC G-code with lead-ins,
 * piercing order, IHS, small-hole slowdown & THC inhibit, micro-tabs, common-line cutting,
 * and full cycle-time statistics.
 */
export function generateCncGcode(
  sheet: NestedSheetResult,
  config: CncGcodeConfig,
  sheetIndex = 0
): CncGcodeOutput {
  const dialectInfo = CNC_DIALECT_PRESETS[config.dialect] ?? CNC_DIALECT_PRESETS.generic;
  const isInch = config.unit === 'in';
  const scale = isInch ? 1 / 25.4 : 1;
  const unitCode = isInch ? 'G20' : 'G21';
  const fmt = (valMm: number) => (valMm * scale).toFixed(isInch ? 4 : 3);
  const fmtFeed = (feedMmMin: number) =>
    Math.max(1, Math.round(isInch ? feedMmMin / 25.4 : feedMmMin)).toString();
  const useControllerKerf = config.kerfMode === 'g41-controller';

  const smallHoleEnabled = config.smallHoleEnabled ?? config.processType === 'plasma';
  const smallHoleMaxDiaMm = Math.max(1, config.smallHoleMaxDiaMm ?? 25.0);
  const smallHoleFeedPct = Math.min(100, Math.max(20, config.smallHoleFeedPct ?? 60));
  const smallHoleThcInhibit = config.smallHoleThcInhibit ?? config.processType === 'plasma';
  const thcOffCmd = (config.thcOffCode?.trim() || dialectInfo.defaultThcOffCommand).trim();
  const thcOnCmd = (config.thcOnCode?.trim() || dialectInfo.defaultThcOnCommand).trim();

  const microTabsEnabled = Boolean(config.microTabsEnabled);
  const microTabWidthMm = Math.max(0.5, Math.min(12, config.microTabWidthMm ?? 2.5));
  const microTabMaxPartDimMm = Math.max(0, config.microTabMaxPartDimMm ?? 180);
  const microTabCount: 1 | 2 = config.microTabCount === 2 ? 2 : 1;

  const commonLineCutting = Boolean(config.commonLineCutting);

  const lines: string[] = [];
  const toolpaths: CncToolpathSegment[] = [];
  const warnings: string[] = [];
  const committedOuterEdges: CutSegmentRecord[] = [];

  let curX = 0;
  let curY = 0;
  let curZ = config.safeZMm;

  let totalRapidDistMm = 0;
  let totalCutDistMm = 0;
  let totalPierceCount = 0;
  let torchOnTimeSec = 0;
  let smallHolesSlowedCount = 0;
  let microTabsInsertedCount = 0;
  let commonLineEdgesMerged = 0;
  let commonLineSavedCutMm = 0;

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
  lines.push(
    `( FEED: ${config.cuttingFeedRateMmMin} mm/min [${fmtFeed(config.cuttingFeedRateMmMin)} ${isInch ? 'IPM' : 'mm/min'}] )`
  );
  if (smallHoleEnabled) {
    lines.push(
      `( SMALL-HOLE RULES: DIA <= ${smallHoleMaxDiaMm} mm @ ${smallHoleFeedPct}% FEED${smallHoleThcInhibit ? ' + THC INHIBIT' : ''} )`
    );
  }
  if (microTabsEnabled) {
    lines.push(
      `( MICRO-TABS: ${microTabCount}x ${microTabWidthMm.toFixed(1)} mm BRIDGE${microTabMaxPartDimMm > 0 ? ` ON PARTS <= ${microTabMaxPartDimMm} mm` : ' ON ALL PARTS'} )`
    );
  }
  if (commonLineCutting) {
    lines.push(`( COMMON-LINE CUTTING: ENABLED [TOL <= ${(config.kerfWidthMm + 0.6).toFixed(2)} mm] )`);
  }
  lines.push(`( GENERATED: ${new Date().toISOString()} )`);
  lines.push(`(=============================================================)`);
  lines.push(unitCode);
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
      const programmedHoleDia =
        config.kerfMode === 'cam-offset' ? (hole.compensatedDiaMm ?? hole.diaMm) : hole.diaMm;
      const holeR = Math.max(0.5, programmedHoleDia * 0.5);
      const holeCx = hole.x;
      const holeCy = hole.y;

      const isSmallHole = smallHoleEnabled && hole.diaMm <= smallHoleMaxDiaMm;
      const holeFeedMmMin = isSmallHole
        ? Math.max(50, config.cuttingFeedRateMmMin * (smallHoleFeedPct / 100))
        : config.cuttingFeedRateMmMin;
      if (isSmallHole) {
        smallHolesSlowedCount++;
      }

      const startX = holeCx + holeR;
      const startY = holeCy;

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
      if (isSmallHole && smallHoleThcInhibit && thcOffCmd) {
        lines.push(thcOffCmd);
      }
      executePierce(
        'hole',
        `${part.name} Hole #${hIdx + 1}${isSmallHole ? ` [SMALL DIA ${hole.diaMm.toFixed(1)}mm @ ${smallHoleFeedPct}%]` : ''}`
      );

      const compHolePrefix = useControllerKerf ? 'G41 ' : '';

      if (effectiveLeadInLen > 1e-3) {
        if (config.leadInType === 'arc-quarter') {
          const arcLeadDist = Math.PI * 0.5 * effectiveLeadInLen;
          totalCutDistMm += arcLeadDist;
          torchOnTimeSec += (arcLeadDist / holeFeedMmMin) * 60;
          lines.push(
            `${compHolePrefix}G03 X${fmt(startX)} Y${fmt(startY)} I${fmt(0)} J${fmt(effectiveLeadInLen)} F${fmtFeed(holeFeedMmMin)} (Quarter-arc lead-in to hole)`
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
            feedMmMin: holeFeedMmMin,
            kind: 'hole',
            partName: part.name,
          });
        } else {
          const linLeadDist = Math.hypot(startX - pierceX, startY - pierceY);
          totalCutDistMm += linLeadDist;
          torchOnTimeSec += (linLeadDist / holeFeedMmMin) * 60;
          lines.push(
            `${compHolePrefix}G01 X${fmt(startX)} Y${fmt(startY)} F${fmtFeed(holeFeedMmMin)} (Lead-in to perimeter)`
          );
          toolpaths.push({
            type: 'lead-in',
            x1: pierceX,
            y1: pierceY,
            z1: curZ,
            x2: startX,
            y2: startY,
            z2: curZ,
            feedMmMin: holeFeedMmMin,
            kind: 'hole',
            partName: part.name,
          });
        }
        curX = startX;
        curY = startY;
      } else if (useControllerKerf) {
        lines.push('G41 (Enable left kerf compensation)');
      }

      lines.push(
        `G03 X${fmt(startX)} Y${fmt(startY)} I${fmt(-holeR)} J0.000 F${fmtFeed(holeFeedMmMin)} (Full 360 CCW hole)`
      );
      const holeCircumference = 2 * Math.PI * holeR;
      totalCutDistMm += holeCircumference;
      torchOnTimeSec += (holeCircumference / holeFeedMmMin) * 60;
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
        feedMmMin: holeFeedMmMin,
        kind: 'hole',
        partName: part.name,
      });

      const holeLeadOutLen = Math.min(holeR * 0.3, config.leadOutLengthMm);
      const leadOutX = holeCx + holeR - holeLeadOutLen;
      const cancelCompPrefix = useControllerKerf ? 'G40 ' : '';
      if (holeLeadOutLen > 1e-3 || useControllerKerf) {
        totalCutDistMm += holeLeadOutLen;
        torchOnTimeSec += (holeLeadOutLen / holeFeedMmMin) * 60;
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
      if (isSmallHole && smallHoleThcInhibit && thcOnCmd) {
        lines.push(thcOnCmd);
      }
    }

    // 2. Outer Perimeter Cut
    const rawOutline =
      config.kerfMode === 'cam-offset' && part.compensatedOutline && part.compensatedOutline.length >= 3
        ? part.compensatedOutline
        : part.outerOutline;

    if (rawOutline && rawOutline.length >= 3) {
      const wantCW = config.autoSwirlDirection && config.processType === 'plasma';
      const outline = orientPolygon(rawOutline, wantCW);

      // Check whether micro-tabs apply to this part
      const partMaxDim = Math.max(part.placedWidthMm, part.placedHeightMm);
      const applyTabsToPart =
        microTabsEnabled && (microTabMaxPartDimMm === 0 || partMaxDim <= microTabMaxPartDimMm);

      // Build ordered edges around polygon; prefer starting on a non-common-line longest edge
      const commonLineTol = config.kerfWidthMm + 0.6;
      let bestEdgeIdx = 0;
      let bestScore = -1;
      for (let i = 0; i < outline.length; i++) {
        const p1 = outline[i];
        const p2 = outline[(i + 1) % outline.length];
        const len = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        const isShared =
          commonLineCutting &&
          isCoveredByPreviouslyCutEdge(p1, p2, committedOuterEdges, commonLineTol);
        const score = (isShared ? 0 : 10000) + len;
        if (score > bestScore) {
          bestScore = score;
          bestEdgeIdx = i;
        }
      }

      const edgeP1 = outline[bestEdgeIdx];
      const edgeP2 = outline[(bestEdgeIdx + 1) % outline.length];
      const edgeLen = Math.max(1e-6, Math.hypot(edgeP2.x - edgeP1.x, edgeP2.y - edgeP1.y));
      const edgeTx = (edgeP2.x - edgeP1.x) / edgeLen;
      const edgeTy = (edgeP2.y - edgeP1.y) / edgeLen;

      const entryPt: FlatPoint2D = {
        x: (edgeP1.x + edgeP2.x) * 0.5,
        y: (edgeP1.y + edgeP2.y) * 0.5,
      };

      const edgeNormal = getRightHandNormal(edgeP1, edgeP2);
      const scrapDirSign = wantCW ? -1 : 1;
      const outNx = edgeNormal.x * scrapDirSign;
      const outNy = edgeNormal.y * scrapDirSign;

      // Build ordered segments around perimeter starting and ending at entryPt
      const rawSegments: Array<{ from: FlatPoint2D; to: FlatPoint2D; isFinal: boolean }> = [];
      const N = outline.length;
      let prevPt = entryPt;
      for (let k = 1; k <= N; k++) {
        const vIdx = (bestEdgeIdx + k) % N;
        const nextPt = outline[vIdx];
        rawSegments.push({ from: prevPt, to: nextPt, isFinal: false });
        prevPt = nextPt;
      }
      rawSegments.push({ from: prevPt, to: entryPt, isFinal: true });

      // Mark which segments are already cut via common-line cutting
      const segsWithClc = rawSegments.map((seg) => {
        const len = Math.hypot(seg.to.x - seg.from.x, seg.to.y - seg.from.y);
        const skipClc =
          commonLineCutting &&
          len >= 10 &&
          isCoveredByPreviouslyCutEdge(seg.from, seg.to, committedOuterEdges, commonLineTol);
        return { ...seg, len, skipClc };
      });

      // Pick a mid-perimeter edge for the 2nd micro-tab (if microTabCount === 2)
      let secondTabSegIdx = -1;
      if (applyTabsToPart && microTabCount === 2) {
        const targetIdx = Math.floor(segsWithClc.length / 2);
        let bestMidDist = Infinity;
        segsWithClc.forEach((s, idx) => {
          if (s.isFinal || s.skipClc || s.len < microTabWidthMm * 4) return;
          const d = Math.abs(idx - targetIdx);
          if (d < bestMidDist) {
            bestMidDist = d;
            secondTabSegIdx = idx;
          }
        });
      }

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

      const compOuterCode = wantCW ? 'G41' : 'G42';
      const compOuterPrefix = useControllerKerf ? `${compOuterCode} ` : '';
      let torchActive = false;

      const startOuterAtEntry = () => {
        rapidTo(piercePt.x, piercePt.y);
        executePierce('outer', `${part.name} Outer Boundary`);
        torchActive = true;
        if (outerLeadInLen > 1e-3) {
          if (config.leadInType === 'arc-quarter') {
            const arcCx = entryPt.x + outNx * outerLeadInLen;
            const arcCy = entryPt.y + outNy * outerLeadInLen;
            const arcI = arcCx - piercePt.x;
            const arcJ = arcCy - piercePt.y;
            const arcG = wantCW ? 'G02' : 'G03';
            const arcDist = Math.PI * 0.5 * outerLeadInLen;
            totalCutDistMm += arcDist;
            torchOnTimeSec += (arcDist / config.cuttingFeedRateMmMin) * 60;
            lines.push(
              `${compOuterPrefix}${arcG} X${fmt(entryPt.x)} Y${fmt(entryPt.y)} I${fmt(arcI)} J${fmt(arcJ)} F${fmtFeed(config.cuttingFeedRateMmMin)} (Quarter-arc lead-in to perimeter)`
            );
            toolpaths.push({
              type: 'lead-in',
              x1: piercePt.x,
              y1: pierceYOr(piercePt),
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
      };

      const emitCutMove = (toPt: FlatPoint2D, comment?: string) => {
        const segDist = Math.hypot(toPt.x - curX, toPt.y - curY);
        if (segDist <= 0.001) return;
        totalCutDistMm += segDist;
        torchOnTimeSec += (segDist / config.cuttingFeedRateMmMin) * 60;
        lines.push(
          `G01 X${fmt(toPt.x)} Y${fmt(toPt.y)} F${fmtFeed(config.cuttingFeedRateMmMin)}${comment ? ` (${comment})` : ''}`
        );
        toolpaths.push({
          type: 'cut',
          x1: curX,
          y1: curY,
          z1: curZ,
          x2: toPt.x,
          y2: toPt.y,
          z2: curZ,
          feedMmMin: config.cuttingFeedRateMmMin,
          kind: 'outer',
          partName: part.name,
        });
        committedOuterEdges.push({ p1: { x: curX, y: curY }, p2: { x: toPt.x, y: toPt.y } });
        curX = toPt.x;
        curY = toPt.y;
      };

      let finalEndTabApplied = false;

      for (let sIdx = 0; sIdx < segsWithClc.length; sIdx++) {
        const seg = segsWithClc[sIdx];
        if (seg.len <= 0.001) continue;

        if (seg.skipClc) {
          // Common-line edge already cut by a neighbor part!
          commonLineEdgesMerged++;
          commonLineSavedCutMm += seg.len;
          if (torchActive) {
            if (useControllerKerf) lines.push('G40 (Cancel comp before common-line skip)');
            executeTorchOff();
            torchActive = false;
          }
          lines.push(
            `( Common-line shared edge skipped: ${seg.len.toFixed(1)} mm already cut by neighbor )`
          );
          rapidTo(seg.to.x, seg.to.y);
          continue;
        }

        // Start torch if not yet active
        if (!torchActive) {
          if (sIdx === 0) {
            startOuterAtEntry();
          } else {
            rapidTo(seg.from.x, seg.from.y);
            executePierce('outer', `${part.name} Resume Perimeter`);
            torchActive = true;
            if (useControllerKerf) lines.push(`${compOuterCode} (Re-enable kerf comp)`);
          }
        }

        // Case A: Mid-perimeter 2nd micro-tab bridge
        if (sIdx === secondTabSegIdx && seg.len >= microTabWidthMm * 3) {
          const ux = (seg.to.x - seg.from.x) / seg.len;
          const uy = (seg.to.y - seg.from.y) / seg.len;
          const halfSpan = (seg.len - microTabWidthMm) * 0.5;
          const tabStart: FlatPoint2D = {
            x: seg.from.x + ux * halfSpan,
            y: seg.from.y + uy * halfSpan,
          };
          const tabEnd: FlatPoint2D = {
            x: tabStart.x + ux * microTabWidthMm,
            y: tabStart.y + uy * microTabWidthMm,
          };
          emitCutMove(tabStart, `Stop for ${microTabWidthMm.toFixed(1)} mm micro-tab`);
          if (useControllerKerf) lines.push('G40');
          executeTorchOff();
          torchActive = false;

          microTabsInsertedCount++;
          lines.push(`( Micro-tab bridge #2: ${microTabWidthMm.toFixed(1)} mm uncut )`);
          toolpaths.push({
            type: 'tab',
            x1: tabStart.x,
            y1: tabStart.y,
            z1: curZ,
            x2: tabEnd.x,
            y2: tabEnd.y,
            z2: curZ,
            kind: 'tab',
            partName: part.name,
          });
          rapidTo(tabEnd.x, tabEnd.y);
          executePierce('outer', `${part.name} Post-Tab Resume`);
          torchActive = true;
          if (useControllerKerf) lines.push(`${compOuterCode}`);
          emitCutMove(seg.to);
          continue;
        }

        // Case B: Final closing edge with 1st micro-tab (stop tabWidthMm short of entryPt -> zero extra pierces!)
        if (seg.isFinal && applyTabsToPart && seg.len > microTabWidthMm + 1.0) {
          const ux = (seg.to.x - seg.from.x) / seg.len;
          const uy = (seg.to.y - seg.from.y) / seg.len;
          const stopPt: FlatPoint2D = {
            x: seg.to.x - ux * microTabWidthMm,
            y: seg.to.y - uy * microTabWidthMm,
          };
          emitCutMove(stopPt, `Micro-tab stop ${microTabWidthMm.toFixed(1)} mm before close`);
          microTabsInsertedCount++;
          finalEndTabApplied = true;
          toolpaths.push({
            type: 'tab',
            x1: stopPt.x,
            y1: stopPt.y,
            z1: curZ,
            x2: seg.to.x,
            y2: seg.to.y,
            z2: curZ,
            kind: 'tab',
            partName: part.name,
          });
          continue;
        }

        emitCutMove(seg.to);
      }

      // Lead-out into scrap (suppress if final micro-tab applied so we don't sever the bridge)
      if (torchActive) {
        const leadOutLen = finalEndTabApplied ? 0 : config.leadOutLengthMm;
        const leadOutPt: FlatPoint2D = {
          x: curX + outNx * leadOutLen,
          y: curY + outNy * leadOutLen,
        };
        const cancelOuterPrefix = useControllerKerf ? 'G40 ' : '';
        if (leadOutLen > 1e-3 || useControllerKerf) {
          if (leadOutLen > 1e-3) {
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
          } else {
            lines.push('G40 (Cancel controller kerf compensation)');
          }
        }
        executeTorchOff();
      }
    }
  }

  // Program End Footer
  lines.push(`(=============================================================)`);
  lines.push(`( JOB SUMMARY )`);
  lines.push(`( TOTAL PIERCES: ${totalPierceCount} )`);
  lines.push(
    `( TOTAL CUT DISTANCE: ${totalCutDistMm.toFixed(1)} mm [${fmt(totalCutDistMm)} ${isInch ? 'in' : 'mm'}] )`
  );
  lines.push(`( TOTAL RAPID DISTANCE: ${totalRapidDistMm.toFixed(1)} mm )`);
  if (smallHolesSlowedCount > 0) {
    lines.push(`( SMALL HOLES SLOWED: ${smallHolesSlowedCount} @ ${smallHoleFeedPct}% FEED )`);
  }
  if (microTabsInsertedCount > 0) {
    lines.push(`( MICRO-TABS INSERTED: ${microTabsInsertedCount} x ${microTabWidthMm.toFixed(1)} mm )`);
  }
  if (commonLineEdgesMerged > 0) {
    lines.push(
      `( COMMON-LINE MERGED: ${commonLineEdgesMerged} EDGES / ${commonLineSavedCutMm.toFixed(1)} mm SAVED )`
    );
  }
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
    smallHolesSlowedCount,
    microTabsInsertedCount,
    commonLineEdgesMerged,
    commonLineSavedCutMm: Number(commonLineSavedCutMm.toFixed(1)),
  };
}

function pierceYOr(pt: FlatPoint2D): number {
  return pt.y;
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
