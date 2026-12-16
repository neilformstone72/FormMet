import { BendProcess } from '../types/engineering';
import type { CncDialect, CncProcessType } from './cncGcodePostProcessor';
import { safeStorageGetJson, safeStorageSetJson } from './safeStorage';

export type ShopKFactorMode = 'auto' | 'manual';

export const SHOP_MACHINE_LIBRARY_KEY = 'formmet.shopMachineLibrary.v1';
export const SHOP_MACHINE_LIBRARY_EVENT = 'formmet:shop-machines-updated';

export interface ShopPressBrakeProfile {
  id: string;
  name: string;
  machineModel: string;
  maxTonnageKN: number;
  maxBendLengthMm: number;
  process: BendProcess;
  vDieOpeningMm: number;
  punchRadiusMm: number;
  materialId?: string;
  kFactorMode: ShopKFactorMode;
  measuredKFactor: number;
  springbackScale: number;
  lastCalibratedAt?: string;
  notes?: string;
}

export interface ShopRotaryBenderProfile {
  id: string;
  name: string;
  manufacturer: string;
  tubeOdMm: number;
  wallThicknessMm: number;
  clrMm: number;
  minClampStraightMm: number;
  mandrelType: 'none' | 'plug' | 'ball';
  materialId?: string;
  springbackScale: number;
  slackOffsetDeg: number;
  lastCalibratedAt?: string;
  notes?: string;
}

export interface ShopCncCutChartEntry {
  id: string;
  materialLabel: string;
  thicknessMm: number;
  kerfWidthMm: number;
  cuttingFeedRateMmMin: number;
  pierceHeightMm: number;
  cutHeightMm: number;
  pierceDelaySec: number;
  leadInLengthMm: number;
  leadOutLengthMm: number;
  ampsOrWatts?: string;
}

export interface ShopCncTableProfile {
  id: string;
  name: string;
  processType: CncProcessType;
  dialect: CncDialect;
  tableWidthMm: number;
  tableHeightMm: number;
  enableIhs: boolean;
  autoSwirlDirection: boolean;
  smallHoleEnabled: boolean;
  smallHoleMaxDiaMm: number;
  smallHoleFeedPct: number;
  smallHoleThcInhibit: boolean;
  thcOffCode: string;
  thcOnCode: string;
  cutCharts: ShopCncCutChartEntry[];
  notes?: string;
}

export interface ShopSheetRemnant {
  id: string;
  label: string;
  materialLabel: string;
  thicknessMm: number;
  widthMm: number;
  heightMm: number;
  savedAt: string;
  sourceNote?: string;
}

export interface ShopMachineLibrary {
  version: 1;
  pressBrakes: ShopPressBrakeProfile[];
  rotaryBenders: ShopRotaryBenderProfile[];
  cncTables: ShopCncTableProfile[];
  remnants: ShopSheetRemnant[];
}

export function createDefaultShopMachineLibrary(): ShopMachineLibrary {
  return {
    version: 1,
    pressBrakes: [
      {
        id: 'pb-50t-v16',
        name: 'Shop 50T Brake · V16 Die (2 mm Steel)',
        machineModel: '50T / 2000 mm Hydraulic Press Brake',
        maxTonnageKN: 500,
        maxBendLengthMm: 2000,
        process: 'air',
        vDieOpeningMm: 16,
        punchRadiusMm: 2.0,
        materialId: 'mild-steel-a36',
        kFactorMode: 'manual',
        measuredKFactor: 0.38,
        springbackScale: 1.0,
        notes: 'Reference 8T air-bend setup for 2.0 mm mild steel. Update K & springback after test coupon.',
      },
      {
        id: 'pb-50t-v24',
        name: 'Shop 50T Brake · V24 Die (3 mm Plate)',
        machineModel: '50T / 2000 mm Hydraulic Press Brake',
        maxTonnageKN: 500,
        maxBendLengthMm: 2000,
        process: 'air',
        vDieOpeningMm: 24,
        punchRadiusMm: 3.0,
        materialId: 'mild-steel-a36',
        kFactorMode: 'manual',
        measuredKFactor: 0.39,
        springbackScale: 1.0,
        notes: 'Reference 8T air-bend setup for 3.0 mm chassis brackets & gussets.',
      },
      {
        id: 'pb-folder-alu',
        name: 'Box & Pan Folder · 1.5–2 mm 5052 Alu',
        machineModel: '1250 mm Manual Box & Pan Folder',
        maxTonnageKN: 120,
        maxBendLengthMm: 1250,
        process: 'folder',
        vDieOpeningMm: 12,
        punchRadiusMm: 2.5,
        materialId: 'aluminum-5052',
        kFactorMode: 'manual',
        measuredKFactor: 0.41,
        springbackScale: 1.05,
        notes: 'Soft leaf nose radius for bulkhead panels and ducting.',
      },
    ],
    rotaryBenders: [
      {
        id: 'rb-jd2-175-55',
        name: 'JD2 Model 32 · 1-3/4" (44.45 mm) × 5.5" CLR',
        manufacturer: 'JD2',
        tubeOdMm: 44.45,
        wallThicknessMm: 2.6,
        clrMm: 139.7,
        minClampStraightMm: 115,
        mandrelType: 'none',
        materialId: 'mild-steel-cds',
        springbackScale: 1.0,
        slackOffsetDeg: 0.0,
        notes: 'Standard MSUK / FIA main hoop die. Run 2 test pulls to lock empirical springback scale & slack.',
      },
      {
        id: 'rb-jd2-150-45',
        name: 'JD2 Model 32 · 1-1/2" (38.1 mm) × 4.5" CLR',
        manufacturer: 'JD2',
        tubeOdMm: 38.1,
        wallThicknessMm: 2.41,
        clrMm: 114.3,
        minClampStraightMm: 100,
        mandrelType: 'none',
        materialId: 'chromoly-4130',
        springbackScale: 1.0,
        slackOffsetDeg: 0.0,
        notes: 'Secondary rollcage / door bar die. Calibrate per tube batch.',
      },
      {
        id: 'rb-baileigh-45-150',
        name: 'Baileigh RDB-150 · 45 mm × 150 mm CLR',
        manufacturer: 'Baileigh',
        tubeOdMm: 45.0,
        wallThicknessMm: 2.5,
        clrMm: 150.0,
        minClampStraightMm: 120,
        mandrelType: 'none',
        materialId: 't45-steel',
        springbackScale: 1.0,
        slackOffsetDeg: 0.0,
        notes: 'Metric 45×2.5 T45/CDS main hoop die.',
      },
    ],
    cncTables: [
      {
        id: 'cnc-plasma-45a',
        name: '45A Air Plasma Table (1250 × 2500 · Mach3/4)',
        processType: 'plasma',
        dialect: 'mach3-4',
        tableWidthMm: 1250,
        tableHeightMm: 2500,
        enableIhs: true,
        autoSwirlDirection: true,
        smallHoleEnabled: true,
        smallHoleMaxDiaMm: 25,
        smallHoleFeedPct: 60,
        smallHoleThcInhibit: true,
        thcOffCode: 'M62 P1 (THC Inhibit)',
        thcOnCode: 'M63 P1 (THC Enable)',
        notes: 'Starter reference cut chart for 45A air plasma. Tune kerf and feed to your actual torch manual.',
        cutCharts: [
          {
            id: 'cc-45a-ms-2',
            materialLabel: 'Mild Steel (A36 / S275)',
            thicknessMm: 2.0,
            kerfWidthMm: 1.3,
            cuttingFeedRateMmMin: 3600,
            pierceHeightMm: 3.5,
            cutHeightMm: 1.5,
            pierceDelaySec: 0.3,
            leadInLengthMm: 3.5,
            leadOutLengthMm: 1.5,
            ampsOrWatts: '45A Fine/Std',
          },
          {
            id: 'cc-45a-ms-3',
            materialLabel: 'Mild Steel (A36 / S275)',
            thicknessMm: 3.0,
            kerfWidthMm: 1.4,
            cuttingFeedRateMmMin: 2400,
            pierceHeightMm: 3.8,
            cutHeightMm: 1.5,
            pierceDelaySec: 0.5,
            leadInLengthMm: 4.0,
            leadOutLengthMm: 1.5,
            ampsOrWatts: '45A Std',
          },
          {
            id: 'cc-45a-ms-5',
            materialLabel: 'Mild Steel (A36 / S275)',
            thicknessMm: 5.0,
            kerfWidthMm: 1.5,
            cuttingFeedRateMmMin: 1550,
            pierceHeightMm: 3.8,
            cutHeightMm: 1.5,
            pierceDelaySec: 0.7,
            leadInLengthMm: 5.0,
            leadOutLengthMm: 2.0,
            ampsOrWatts: '45A Std',
          },
          {
            id: 'cc-45a-alu-3',
            materialLabel: 'Aluminum 5052 / 6061',
            thicknessMm: 3.0,
            kerfWidthMm: 1.6,
            cuttingFeedRateMmMin: 2900,
            pierceHeightMm: 3.8,
            cutHeightMm: 1.5,
            pierceDelaySec: 0.4,
            leadInLengthMm: 4.5,
            leadOutLengthMm: 1.5,
            ampsOrWatts: '45A Std',
          },
        ],
      },
      {
        id: 'cnc-laser-1500w',
        name: '1.5 kW Fiber Laser (1500 × 3000 · LinuxCNC)',
        processType: 'laser',
        dialect: 'linuxcnc',
        tableWidthMm: 1500,
        tableHeightMm: 3000,
        enableIhs: false,
        autoSwirlDirection: false,
        smallHoleEnabled: true,
        smallHoleMaxDiaMm: 14,
        smallHoleFeedPct: 75,
        smallHoleThcInhibit: false,
        thcOffCode: '',
        thcOnCode: '',
        notes: 'Reference N2/O2 fiber laser table profile.',
        cutCharts: [
          {
            id: 'cc-l15-ms-2',
            materialLabel: 'Mild Steel (A36 / S275)',
            thicknessMm: 2.0,
            kerfWidthMm: 0.18,
            cuttingFeedRateMmMin: 4200,
            pierceHeightMm: 1.2,
            cutHeightMm: 0.8,
            pierceDelaySec: 0.1,
            leadInLengthMm: 2.0,
            leadOutLengthMm: 0.5,
            ampsOrWatts: '1500W O2',
          },
          {
            id: 'cc-l15-ss-2',
            materialLabel: '304 Stainless Steel',
            thicknessMm: 2.0,
            kerfWidthMm: 0.2,
            cuttingFeedRateMmMin: 3600,
            pierceHeightMm: 1.2,
            cutHeightMm: 0.8,
            pierceDelaySec: 0.15,
            leadInLengthMm: 2.0,
            leadOutLengthMm: 0.5,
            ampsOrWatts: '1500W N2',
          },
        ],
      },
    ],
    remnants: [],
  };
}

export function loadShopMachineLibrary(): ShopMachineLibrary {
  const stored = safeStorageGetJson<ShopMachineLibrary>(SHOP_MACHINE_LIBRARY_KEY);
  if (
    stored &&
    stored.version === 1 &&
    Array.isArray(stored.pressBrakes) &&
    Array.isArray(stored.rotaryBenders) &&
    Array.isArray(stored.cncTables)
  ) {
    return {
      version: 1,
      pressBrakes: stored.pressBrakes,
      rotaryBenders: stored.rotaryBenders,
      cncTables: stored.cncTables,
      remnants: Array.isArray(stored.remnants) ? stored.remnants : [],
    };
  }
  return createDefaultShopMachineLibrary();
}

export function saveShopMachineLibrary(lib: ShopMachineLibrary): void {
  safeStorageSetJson(SHOP_MACHINE_LIBRARY_KEY, lib, 'shop machine library');
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SHOP_MACHINE_LIBRARY_EVENT));
  }
}

export function addShopSheetRemnant(
  remnant: Omit<ShopSheetRemnant, 'id' | 'savedAt'>
): ShopMachineLibrary {
  const lib = loadShopMachineLibrary();
  const entry: ShopSheetRemnant = {
    ...remnant,
    id: `rem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    savedAt: new Date().toISOString().slice(0, 10),
  };
  const next: ShopMachineLibrary = {
    ...lib,
    remnants: [entry, ...lib.remnants].slice(0, 40),
  };
  saveShopMachineLibrary(next);
  return next;
}

export function upsertShopPressBrakeProfile(
  profile: ShopPressBrakeProfile
): ShopMachineLibrary {
  const lib = loadShopMachineLibrary();
  const exists = lib.pressBrakes.some((p) => p.id === profile.id);
  const next: ShopMachineLibrary = {
    ...lib,
    pressBrakes: exists
      ? lib.pressBrakes.map((p) => (p.id === profile.id ? profile : p))
      : [profile, ...lib.pressBrakes],
  };
  saveShopMachineLibrary(next);
  return next;
}

export function upsertShopRotaryBenderProfile(
  profile: ShopRotaryBenderProfile
): ShopMachineLibrary {
  const lib = loadShopMachineLibrary();
  const exists = lib.rotaryBenders.some((p) => p.id === profile.id);
  const next: ShopMachineLibrary = {
    ...lib,
    rotaryBenders: exists
      ? lib.rotaryBenders.map((p) => (p.id === profile.id ? profile : p))
      : [profile, ...lib.rotaryBenders],
  };
  saveShopMachineLibrary(next);
  return next;
}

/**
 * Finds the closest cut-chart entry in a CNC table profile for a given material and thickness.
 */
export function findBestCutChartEntry(
  table: ShopCncTableProfile,
  materialLabel: string,
  thicknessMm: number
): ShopCncCutChartEntry | null {
  if (!table.cutCharts.length) return null;
  const matLower = materialLabel.toLowerCase();
  const wantsAlu = matLower.includes('alu') || matLower.includes('5052') || matLower.includes('6061');
  const wantsSs = matLower.includes('stainless') || matLower.includes('304') || matLower.includes('316');

  const scored = table.cutCharts.map((entry) => {
    const eLower = entry.materialLabel.toLowerCase();
    const isAlu = eLower.includes('alu') || eLower.includes('5052') || eLower.includes('6061');
    const isSs = eLower.includes('stainless') || eLower.includes('304') || eLower.includes('316');
    const alloyMatch = (wantsAlu && isAlu) || (wantsSs && isSs) || (!wantsAlu && !wantsSs && !isAlu && !isSs);
    const thickDiff = Math.abs(entry.thicknessMm - thicknessMm);
    return { entry, score: (alloyMatch ? 0 : 100) + thickDiff };
  });

  scored.sort((a, b) => a.score - b.score);
  return scored[0]?.entry ?? null;
}

export function exportShopMachineLibraryJson(lib: ShopMachineLibrary): void {
  const blob = new Blob([JSON.stringify(lib, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `formmetal-shop-machines-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseShopMachineLibraryJson(raw: string): ShopMachineLibrary | null {
  try {
    const parsed = JSON.parse(raw) as Partial<ShopMachineLibrary>;
    if (
      parsed &&
      Array.isArray(parsed.pressBrakes) &&
      Array.isArray(parsed.rotaryBenders) &&
      Array.isArray(parsed.cncTables)
    ) {
      return {
        version: 1,
        pressBrakes: parsed.pressBrakes,
        rotaryBenders: parsed.rotaryBenders,
        cncTables: parsed.cncTables,
        remnants: Array.isArray(parsed.remnants) ? parsed.remnants : [],
      };
    }
    return null;
  } catch {
    return null;
  }
}
