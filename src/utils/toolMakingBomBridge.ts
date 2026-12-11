import {
  ToolBillItem,
  ToolMakingInput,
  ToolMakingResult,
  UnitSystem,
} from '../types/engineering';
import { SheetNestPart } from './workshopBridge';
import { QuoteLineItem } from './workshopFabMath';

export interface Extracted1DCutItem {
  label: string;
  lengthMm: number;
  qty: number;
  stockSection: string;
}

const HARDWARE_EXCLUDE_RE =
  /\b(bolt|nut|washer|spring|bearing|bushing|bush|castor|caster|jack|switch|microswitch|oil|grease|damper|dashpot|pin|clip|chain|sprocket|belt|pulley|motor)\b/i;

const LINEAR_INCLUDE_RE =
  /\b(rhs|shs|box|channel|tube|dom|cds|pipe|bar|shaft|rod|angle|rail|spine|crossbar|mast|leg|arm|beam|handle|screw|spindle|post|frame|column|slider|tie)\b/i;

const PLATE_INCLUDE_RE =
  /\b(plate|cheek|gusset|flange|baseplate|base plate|tray|bed|bracket|jaw|die|block|web|platen|housing|table|tab|pad|disc|disk|mount)\b/i;

function parseUnitMultiplier(snippet: string, fallbackUnit: UnitSystem): number {
  if (/(?:\bin\b|")/i.test(snippet)) return 25.4;
  if (/\bmm\b/i.test(snippet)) return 1;
  return fallbackUnit === 'in' ? 25.4 : 1;
}

function parseFirstThicknessMm(text: string): number {
  const mmPlate = text.match(/(\d+(?:\.\d+)?)\s*mm\s*(?:ms|mild|plate|steel|o1|d2|4140|alu|6061|s275|s355|c-plate)/i);
  if (mmPlate) return Math.max(1, Math.min(80, Number(mmPlate[1])));
  const rhsMatch = text.match(/\d+(?:\.\d+)?\s*[×x]\s*\d+(?:\.\d+)?\s*[×x]\s*(\d+(?:\.\d+)?)/i);
  if (rhsMatch) return Math.max(1, Math.min(25, Number(rhsMatch[1])));
  return 8;
}

export function extractToolBom1DCuts(
  _input: ToolMakingInput,
  result: ToolMakingResult,
  unit: UnitSystem
): Extracted1DCutItem[] {
  const cuts: Extracted1DCutItem[] = [];

  for (const row of result.bom) {
    const combined = `${row.partName} ${row.material} ${row.rawStockSize}`;
    const isLinear = LINEAR_INCLUDE_RE.test(combined);
    const isHardwareOnly = HARDWARE_EXCLUDE_RE.test(row.partName) && !isLinear;
    if (!isLinear || isHardwareOnly) continue;

    // Look for explicit "N× <length> mm" or "<length> mm" in rawStockSize or finishedSize
    const source = `${row.rawStockSize} | ${row.finishedSize}`;
    const mult = parseUnitMultiplier(source, unit);

    // Pattern 1: "2× 1380 mm" or "2x 480"
    const countLenMatch = row.rawStockSize.match(
      /(\d+)\s*[×x]\s*(?:Ø\s*\d+(?:\.\d+)?\s*[×x]\s*)?(\d+(?:\.\d+)?)\s*(?:mm|in|")?/i
    );
    let lengthMm = 0;
    let qty = Math.max(1, row.qty);

    if (countLenMatch) {
      const a = Number(countLenMatch[1]);
      const b = Number(countLenMatch[2]);
      // Distinguish "2× 480 mm" (count x length) vs "1200 × 600 mm" (W x L plate)
      if (a <= 12 && b >= 40) {
        qty = Math.max(row.qty, a);
        lengthMm = Math.round(b * mult);
      } else if (Math.max(a, b) >= 80) {
        lengthMm = Math.round(Math.max(a, b) * mult);
      }
    }

    if (lengthMm <= 0) {
      // Pattern 2: single explicit length with mm/in unit e.g. "L=650 mm" or "1250 mm"
      const singleMatches = [...row.rawStockSize.matchAll(/(\d+(?:\.\d+)?)\s*(mm|in|")/gi)];
      if (singleMatches.length > 0) {
        const vals = singleMatches.map((m) =>
          Math.round(Number(m[1]) * (m[2].toLowerCase() === 'mm' ? 1 : 25.4))
        );
        const reasonable = vals.filter((v) => v >= 50 && v <= 6000);
        if (reasonable.length > 0) {
          lengthMm = Math.max(...reasonable);
        }
      }
    }

    if (lengthMm >= 50 && lengthMm <= 6000) {
      cuts.push({
        label: row.partName.slice(0, 44),
        lengthMm,
        qty,
        stockSection: row.material.split('+')[0].trim(),
      });
    }
  }

  return cuts;
}

export function extractToolBom2DPlates(
  input: ToolMakingInput,
  result: ToolMakingResult,
  unit: UnitSystem
): Array<Omit<SheetNestPart, 'id'>> {
  const parts: Array<Omit<SheetNestPart, 'id'>> = [];

  for (const row of result.bom) {
    const combined = `${row.partName} ${row.material} ${row.rawStockSize}`;
    if (!PLATE_INCLUDE_RE.test(combined)) continue;

    // Strip optional leading quantity multiplier such as "2× 241 mm × 268 mm"
    const countMatch = row.rawStockSize.match(/^\s*(\d+)\s*[×x]\s*(.+)$/i);
    let sourceForDims = row.rawStockSize;
    let qty = Math.max(1, row.qty);
    if (countMatch && Number(countMatch[1]) <= 20) {
      qty = Math.max(row.qty, Number(countMatch[1]));
      sourceForDims = countMatch[2];
    }

    // Match 2D rectangular blank: W [mm/in] × H [mm/in]
    const rectMatch = sourceForDims.match(
      /(\d+(?:\.\d+)?)\s*(mm|in|")?\s*[×x]\s*(\d+(?:\.\d+)?)\s*(mm|in|")?/i
    );
    if (!rectMatch) continue;

    const unitToken = rectMatch[4] || rectMatch[2] || sourceForDims;
    const mult = parseUnitMultiplier(unitToken, unit);
    const wMm = Math.round(Number(rectMatch[1]) * mult);
    const hMm = Math.round(Number(rectMatch[3]) * mult);
    if (wMm < 20 || hMm < 20 || wMm > 3000 || hMm > 3000) continue;

    const thicknessMm = parseFirstThicknessMm(`${row.material} ${row.rawStockSize}`);

    parts.push({
      sourceTool: `Tool Making (${input.toolId})`,
      name: row.partName.slice(0, 40),
      qty,
      widthMm: wMm,
      heightMm: hMm,
      thicknessMm,
      materialLabel: row.material.slice(0, 36),
      outerOutline: [
        { x: 0, y: 0 },
        { x: wMm, y: 0 },
        { x: wMm, y: hMm },
        { x: 0, y: hMm },
      ],
      holes: [],
      bendLines: [],
    });
  }

  return parts;
}

export function buildQuoteItemsFromToolBom(
  result: ToolMakingResult
): Array<Omit<QuoteLineItem, 'id'>> {
  return result.bom.map((row) => {
    const combined = `${row.partName} ${row.material} ${row.rawStockSize}`;
    let category: QuoteLineItem['category'] = 'billet-bar';
    if (HARDWARE_EXCLUDE_RE.test(row.partName) && !LINEAR_INCLUDE_RE.test(combined)) {
      category = 'hardware-an';
    } else if (PLATE_INCLUDE_RE.test(combined)) {
      category = 'sheet-plate';
    } else if (/\b(rhs|shs|box|tube|cds|dom|pipe|channel)\b/i.test(combined)) {
      category = 'tube-stock';
    }
    return {
      category,
      description: `${row.partName} (${row.material} · ${row.rawStockSize})`.slice(0, 88),
      qty: Math.max(1, row.qty),
      unitCost: 0,
      unitLabel: 'ea',
      unitWeightKg: 0,
    };
  });
}

interface DualEquivRule {
  pattern: RegExp;
  usFromMetric: string;
  ukFromImperial: string;
}

const DUAL_EQUIV_RULES: DualEquivRule[] = [
  { pattern: /\b100\s*[×x]\s*100\s*[×x]\s*[56]\b/i, usFromMetric: '4"×4"×3/16"–1/4" HSS', ukFromImperial: '100×100×5/6 mm SHS' },
  { pattern: /\b100\s*[×x]\s*50\s*[×x]\s*[456]\b/i, usFromMetric: '4"×2"×3/16" HSS/Chan', ukFromImperial: '100×50×5 mm RHS' },
  { pattern: /\b80\s*[×x]\s*80\s*[×x]\s*[45]\b/i, usFromMetric: '3"×3"×3/16" HSS', ukFromImperial: '80×80×5 mm SHS' },
  { pattern: /\b80\s*[×x]\s*40\s*[×x]\s*[45]\b/i, usFromMetric: '3"×1-1/2"×3/16" HSS', ukFromImperial: '80×40×5 mm RHS' },
  { pattern: /\b60\s*[×x]\s*60\s*[×x]\s*[45]\b/i, usFromMetric: '2-1/2"×2-1/2"×3/16" HSS', ukFromImperial: '60×60×4 mm SHS' },
  { pattern: /\b50\s*[×x]\s*50\s*[×x]\s*[345]\b/i, usFromMetric: '2"×2"×3/16" HSS', ukFromImperial: '50×50×4 mm SHS' },
  { pattern: /\b40\s*[×x]\s*40\s*[×x]\s*[34]\b/i, usFromMetric: '1-1/2"×1-1/2"×1/8" HSS', ukFromImperial: '40×40×3 mm SHS' },
  { pattern: /\b30\s*[×x]\s*30\b/i, usFromMetric: '1-1/4"×1-1/4" SQ', ukFromImperial: '30×30 mm SQ' },
  { pattern: /\b25\s*[×x]\s*25\b/i, usFromMetric: '1"×1" SQ', ukFromImperial: '25×25 mm SQ' },
  { pattern: /\b12\s*mm\b/i, usFromMetric: '1/2" (0.50") plate/bar', ukFromImperial: '12 mm (1/2")' },
  { pattern: /\b10\s*mm\b/i, usFromMetric: '3/8" (0.375") plate', ukFromImperial: '10 mm (3/8")' },
  { pattern: /\b8\s*mm\b/i, usFromMetric: '5/16" (0.313") plate', ukFromImperial: '8 mm (5/16")' },
  { pattern: /\b6\s*mm\b/i, usFromMetric: '1/4" (0.250") plate', ukFromImperial: '6 mm (1/4")' },
  { pattern: /\b5\s*mm\b/i, usFromMetric: '3/16" (0.188") plate', ukFromImperial: '5 mm (3/16")' },
  { pattern: /\b3\s*mm\b/i, usFromMetric: '1/8" / 11 ga sheet', ukFromImperial: '3 mm' },
  { pattern: /Ø\s*25(?:\.4)?\b/i, usFromMetric: 'Ø1" shaft/bar', ukFromImperial: 'Ø25 / Ø25.4 mm' },
  { pattern: /Ø\s*20\b/i, usFromMetric: 'Ø3/4"–13/16" bar', ukFromImperial: 'Ø20 mm' },
  { pattern: /Ø\s*16\b/i, usFromMetric: 'Ø5/8" pin/bar', ukFromImperial: 'Ø16 mm' },
  { pattern: /\bM20\b/i, usFromMetric: '3/4"-10 UNC / Acme', ukFromImperial: 'M20' },
  { pattern: /\bM16\b/i, usFromMetric: '5/8"-11 UNC', ukFromImperial: 'M16' },
  { pattern: /\bM12\b/i, usFromMetric: '1/2"-13 UNC', ukFromImperial: 'M12' },
];

export function formatDualStockEquivalent(
  row: ToolBillItem,
  unit: UnitSystem
): string | null {
  const haystack = `${row.material} ${row.rawStockSize}`;
  const matches: string[] = [];

  for (const rule of DUAL_EQUIV_RULES) {
    if (rule.pattern.test(haystack)) {
      const label = unit === 'in' ? rule.ukFromImperial : rule.usFromMetric;
      if (!matches.includes(label)) {
        matches.push(label);
      }
      if (matches.length >= 2) break;
    }
  }

  if (matches.length === 0) return null;
  return `${unit === 'in' ? 'UK/Metric equiv' : 'US equiv'}: ${matches.join(' · ')}`;
}
