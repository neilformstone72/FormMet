import {
  WeldBaseMaterialId,
  WeldFillerDiaMm,
  WeldingBaseMaterialSpec,
  WeldingFillerSpec,
  WeldingInput,
  WeldingResult,
  WeldJointType,
  WeldPosition,
  WeldReferenceRow,
  WeldTungstenDiaMm,
  WeldWireRodAlloyId,
} from '../types/engineering';

export const WELD_BASE_MATERIALS: WeldingBaseMaterialSpec[] = [
  {
    id: 'mild-steel',
    label: 'Mild / Carbon Steel (CR4 / S275 / DOM / CDS)',
    shortLabel: 'Mild Steel',
    typicalSpecs: 'Sheet 0.8–3 mm, DOM / CDS rollcage tube, structural brackets',
    recommendedFillers: ['er70s-6', 'er70s-2', 'ercusi-a'],
    defaultFiller: 'er70s-6',
    migGasMix: '75% Ar / 25% CO2 (or 80/20 Argoshield Light)',
    migSprayGasMix: '90% Ar / 10% CO2 (or 92/8 for spray)',
    tigGasMix: '100% Pure Argon',
    polarityTig: 'DCEN',
    postFlowFactor: 1.0,
    preheatNote: 'No preheat below 12 mm; remove mill scale & oil 25 mm back from weld.',
  },
  {
    id: 'chromoly-4130',
    label: '4130 Chromoly / T45 / 25CrMo4 Alloy Steel',
    shortLabel: '4130 / T45',
    typicalSpecs: 'FIA/SFI rollcages, wishbones, suspension clevises (1.2–3.2 mm)',
    recommendedFillers: ['er70s-2', 'er80s-d2', 'er70s-6'],
    defaultFiller: 'er70s-2',
    migGasMix: '75% Ar / 25% CO2 (TIG strongly preferred on 4130)',
    migSprayGasMix: '90% Ar / 10% CO2',
    tigGasMix: '100% Pure Argon',
    polarityTig: 'DCEN',
    postFlowFactor: 1.25,
    preheatNote: 'Avoid rapid quench; preheat 120–150 °C if wall >= 3.2 mm or high restraint. ER70S-2 preserves ductility in thin tube.',
  },
  {
    id: 'stainless-304',
    label: 'Stainless Steel (304 / 304L / 316L / 321)',
    shortLabel: 'Stainless 304/316',
    typicalSpecs: 'Exhaust manifolds, collector cones, coolant pipes, heat shields',
    recommendedFillers: ['er308l', 'er316l'],
    defaultFiller: 'er308l',
    migGasMix: '90% He / 7.5% Ar / 2.5% CO2 (Tri-Mix) or 98% Ar / 2% O2',
    migSprayGasMix: '98% Ar / 2% O2 (or 98% Ar / 2% CO2)',
    tigGasMix: '100% Pure Argon (+ Argon back-purge on exhausts)',
    polarityTig: 'DCEN',
    postFlowFactor: 1.4,
    preheatNote: 'Keep interpass < 150 °C to avoid carbide precipitation; use purge dam & extended post-flow for straw/silver color.',
  },
  {
    id: 'aluminum-6061',
    label: 'Aluminum Alloy (5052 / 6061-T6 / 3003)',
    shortLabel: 'Aluminum 6061/5052',
    typicalSpecs: '5052/1050 panels, 6061 swirl pots, radiators, intercooler piping',
    recommendedFillers: ['er4043', 'er5356'],
    defaultFiller: 'er4043',
    migGasMix: '100% Pure Argon (spool gun or push-pull Teflon liner)',
    migSprayGasMix: '100% Pure Argon (Spray / Pulse)',
    tigGasMix: '100% Pure Argon (AC High-Freq)',
    polarityTig: 'AC',
    postFlowFactor: 1.3,
    preheatNote: 'Dedicated stainless wire brush + acetone degrease immediately before welding; > 6 mm benefits from 100 °C preheat.',
  },
  {
    id: 'sheet-bronze-braze',
    label: 'Thin Auto Body / Galvanized Sheet (MIG/TIG Braze)',
    shortLabel: 'CuSi3 Braze',
    typicalSpecs: '0.8–1.5 mm classic shell panels, roof skins, zinc-coated patches',
    recommendedFillers: ['ercusi-a', 'er70s-6'],
    defaultFiller: 'ercusi-a',
    migGasMix: '100% Pure Argon (or 98% Ar / 2% O2 for Pulse Si-Bronze)',
    migSprayGasMix: '100% Pure Argon',
    tigGasMix: '100% Pure Argon',
    polarityTig: 'DCEN',
    postFlowFactor: 1.1,
    preheatNote: 'Low-heat capillary braze (~980 °C melt) preserves zinc coating and drastically lowers panel distortion.',
  },
];

export const WELD_FILLER_ALLOYS: WeldingFillerSpec[] = [
  {
    id: 'er70s-6',
    awsClass: 'AWS A5.18 ER70S-6',
    label: 'ER70S-6 (High-Silicon Mild Steel)',
    compatibleMaterials: ['mild-steel', 'chromoly-4130', 'sheet-bronze-braze'],
    tensileMPa: 485,
    migDensityFactor: 1.0,
    tigNote: 'Smooth puddle wetting over minor mill scale; great general fabrication rod.',
    migNote: 'Industry standard MIG wire for bodywork, chassis brackets, and DOM cage tubes.',
  },
  {
    id: 'er70s-2',
    awsClass: 'AWS A5.18 ER70S-2',
    label: 'ER70S-2 (Triple-Deoxidized — 4130 & Clean Mild)',
    compatibleMaterials: ['chromoly-4130', 'mild-steel'],
    tensileMPa: 485,
    migDensityFactor: 1.0,
    tigNote: 'Preferred FIA/NHRA TIG rod for 4130 chromoly & T45 cages — ductile root passes without cracking.',
    migNote: 'Clean triple-deoxidized wire for high-integrity mild/alloy joints.',
  },
  {
    id: 'er80s-d2',
    awsClass: 'AWS A5.28 ER80S-D2',
    label: 'ER80S-D2 (High-Strength 80 ksi Alloy)',
    compatibleMaterials: ['chromoly-4130', 'mild-steel'],
    tensileMPa: 550,
    migDensityFactor: 1.0,
    tigNote: 'Use on heavy-wall 4130 suspension arms or heat-treated brackets needing higher weld metal UTS.',
    migNote: 'High-strength MIG wire for heavy chassis gussets & axle brackets.',
  },
  {
    id: 'er308l',
    awsClass: 'AWS A5.9 ER308L',
    label: 'ER308L (Low-Carbon 304/304L Stainless)',
    compatibleMaterials: ['stainless-304'],
    tensileMPa: 580,
    migDensityFactor: 1.04,
    tigNote: 'Low-carbon 0.03% max resists intergranular corrosion on exhaust systems & 304 brackets.',
    migNote: 'Pairs with 98% Ar / 2% O2 or Tri-Mix; keep stickout crisp and travel steady.',
  },
  {
    id: 'er316l',
    awsClass: 'AWS A5.9 ER316L',
    label: 'ER316L (Molybdenum 316 / High-Temp Exhaust)',
    compatibleMaterials: ['stainless-304'],
    tensileMPa: 570,
    migDensityFactor: 1.04,
    tigNote: 'Molybdenum content improves pitting & hot-exhaust creep resistance (turbo manifolds).',
    migNote: 'Use for 316L marine/coolant fittings & high-temperature stainless flanges.',
  },
  {
    id: 'er4043',
    awsClass: 'AWS A5.10 ER4043',
    label: 'ER4043 (5% Silicon Aluminum — Fluid Puddle)',
    compatibleMaterials: ['aluminum-6061'],
    tensileMPa: 185,
    migDensityFactor: 1.24,
    tigNote: 'Flows effortlessly with lower crack sensitivity on 6061-T6, cast manifolds & radiator tanks.',
    migNote: 'Softer wire — requires U-groove rollers, low tension, and spool/push-pull gun.',
  },
  {
    id: 'er5356',
    awsClass: 'AWS A5.10 ER5356',
    label: 'ER5356 (5% Magnesium Aluminum — High Shear)',
    compatibleMaterials: ['aluminum-6061'],
    tensileMPa: 260,
    migDensityFactor: 1.18,
    tigNote: 'Stronger shear strength for 5052/5083 brackets & anodizes color-matched (4043 turns dark gray).',
    migNote: 'Stiffer column strength feeds slightly easier than 4043 through spool guns.',
  },
  {
    id: 'ercusi-a',
    awsClass: 'AWS A5.7 ERCuSi-A',
    label: 'ERCuSi-A (Silicon Bronze MIG/TIG Brazing)',
    compatibleMaterials: ['sheet-bronze-braze', 'mild-steel'],
    tensileMPa: 350,
    migDensityFactor: 1.15,
    tigNote: 'Clean golden capillary braze on classic bodywork & dissimilar steel-to-copper/brass.',
    migNote: 'Requires 100% Argon (never C25!); reduces sheet-metal warping by ~40% vs ER70S-6.',
  },
];

export const MIG_WIRE_SIZES: Array<{ mm: WeldFillerDiaMm; label: string }> = [
  { mm: 0.6, label: '0.6 mm (.023")' },
  { mm: 0.8, label: '0.8 mm (.030")' },
  { mm: 0.9, label: '0.9 mm (.035")' },
  { mm: 1.0, label: '1.0 mm (.040")' },
  { mm: 1.2, label: '1.2 mm (.045")' },
];

export const TIG_FILLER_SIZES: Array<{ mm: WeldFillerDiaMm; label: string }> = [
  { mm: 1.0, label: '1.0 mm (0.040")' },
  { mm: 1.6, label: '1.6 mm (1/16")' },
  { mm: 2.4, label: '2.4 mm (3/32")' },
  { mm: 3.2, label: '3.2 mm (1/8")' },
];

export const TIG_TUNGSTEN_SIZES: Array<{ mm: WeldTungstenDiaMm; label: string }> = [
  { mm: 1.0, label: '1.0 mm (0.040")' },
  { mm: 1.6, label: '1.6 mm (1/16")' },
  { mm: 2.4, label: '2.4 mm (3/32")' },
  { mm: 3.2, label: '3.2 mm (1/8")' },
];

export const WELD_THICKNESS_TABLE_STEPS: Array<{
  mm: number;
  inLabel: string;
  gaugeLabel: string;
  typicalApp: string;
}> = [
  { mm: 0.8, inLabel: '0.031"', gaugeLabel: '22 ga', typicalApp: 'Classic wing / outer skin' },
  { mm: 1.0, inLabel: '0.039"', gaugeLabel: '20 ga', typicalApp: 'Door skin / floor repair patch' },
  { mm: 1.2, inLabel: '0.047"', gaugeLabel: '18 ga', typicalApp: 'Sill, inner arch, exhaust skin' },
  { mm: 1.5, inLabel: '0.059"', gaugeLabel: '16 ga', typicalApp: '1.5 mm bulkhead, exhaust tube' },
  { mm: 2.0, inLabel: '0.079"', gaugeLabel: '14 ga', typicalApp: 'Box gusset, chassis rail, 2 mm cage tube' },
  { mm: 2.5, inLabel: '0.098"', gaugeLabel: '12 ga', typicalApp: 'Main hoop 2.5 mm DOM/CDS, skid plate' },
  { mm: 3.0, inLabel: '0.118"', gaugeLabel: '11 ga / 1/8"', typicalApp: 'Rollcage footplate (FIA 3 mm), clevis ear' },
  { mm: 4.0, inLabel: '0.157"', gaugeLabel: '5/32"', typicalApp: 'Linkage bracket, axle saddle, tower mount' },
  { mm: 5.0, inLabel: '0.197"', gaugeLabel: '3/16"', typicalApp: 'Heavy suspension tab, diff bracket' },
  { mm: 6.0, inLabel: '0.236"', gaugeLabel: '1/4"', typicalApp: 'Tow eye, heavy structural plate' },
  { mm: 8.0, inLabel: '0.315"', gaugeLabel: '5/16"', typicalApp: 'Press frame, heavy jig base' },
  { mm: 10.0, inLabel: '0.394"', gaugeLabel: '3/8"', typicalApp: 'Heavy gusset / multi-pass plate' },
];

export interface WeldingPreset {
  id: string;
  label: string;
  subtitle: string;
  input: Partial<WeldingInput>;
}

export const WELDING_PRESETS: WeldingPreset[] = [
  {
    id: 'body-mig',
    label: '20ga Body Patch (MIG)',
    subtitle: '1.0 mm steel · 0.6 mm ER70S-6 · C25',
    input: {
      process: 'mig',
      baseMaterial: 'mild-steel',
      fillerAlloy: 'er70s-6',
      thicknessMm: 1.0,
      autoFillerSize: true,
      jointType: 'butt',
      position: 'flat-1g',
      migTransferMode: 'short-circuit',
      cupOrNozzleSize: 5,
    },
  },
  {
    id: 'cusi3-braze',
    label: 'Si-Bronze Panel Braze',
    subtitle: '0.9 mm sheet · CuSi3 · 100% Ar',
    input: {
      process: 'mig',
      baseMaterial: 'sheet-bronze-braze',
      fillerAlloy: 'ercusi-a',
      thicknessMm: 0.9,
      autoFillerSize: true,
      jointType: 'lap',
      position: 'horizontal-2f',
      migTransferMode: 'pulse',
      cupOrNozzleSize: 5,
    },
  },
  {
    id: 'cage-mig',
    label: 'Rollcage Gusset / Plate (MIG)',
    subtitle: '3.0 mm CDS/plate · 0.8 mm ER70S-6',
    input: {
      process: 'mig',
      baseMaterial: 'mild-steel',
      fillerAlloy: 'er70s-6',
      thicknessMm: 3.0,
      autoFillerSize: true,
      jointType: 'fillet-t',
      position: 'horizontal-2f',
      migTransferMode: 'auto',
      cupOrNozzleSize: 6,
    },
  },
  {
    id: 'chromoly-tig',
    label: '4130 Rollcage Tube (TIG)',
    subtitle: '1.6 mm wall · ER70S-2 · 1.6 mm Lanthanated',
    input: {
      process: 'tig',
      baseMaterial: 'chromoly-4130',
      fillerAlloy: 'er70s-2',
      thicknessMm: 1.6,
      autoFillerSize: true,
      jointType: 'tube-cope',
      position: 'flat-1g',
      tigPulseMode: 'manual-pedal',
      cupOrNozzleSize: 8,
      useGasLens: true,
    },
  },
  {
    id: 'exhaust-tig',
    label: '304 Stainless Exhaust (TIG)',
    subtitle: '1.5 mm wall · ER308L · Pulse + Gas Lens',
    input: {
      process: 'tig',
      baseMaterial: 'stainless-304',
      fillerAlloy: 'er308l',
      thicknessMm: 1.5,
      autoFillerSize: true,
      jointType: 'butt',
      position: 'flat-1g',
      tigPulseMode: 'low-freq-pulse',
      cupOrNozzleSize: 10,
      useGasLens: true,
    },
  },
  {
    id: 'alloy-tig',
    label: '6061 Alloy Bracket (AC TIG)',
    subtitle: '3.0 mm plate · ER4043 · 120 Hz AC',
    input: {
      process: 'tig',
      baseMaterial: 'aluminum-6061',
      fillerAlloy: 'er4043',
      thicknessMm: 3.0,
      autoFillerSize: true,
      jointType: 'fillet-t',
      position: 'flat-1g',
      tigPulseMode: 'manual-pedal',
      cupOrNozzleSize: 7,
      useGasLens: true,
    },
  },
];

export function createDefaultWeldingInput(): WeldingInput {
  return {
    process: 'mig',
    baseMaterial: 'mild-steel',
    fillerAlloy: 'er70s-6',
    thicknessMm: 2.0,
    autoFillerSize: true,
    fillerSizeMm: 0.8,
    tungstenDiaMm: 1.6,
    jointType: 'fillet-t',
    position: 'flat-1g',
    migTransferMode: 'auto',
    tigPulseMode: 'manual-pedal',
    cupOrNozzleSize: 7,
    useGasLens: true,
    draftyShop: false,
  };
}

export function getBaseMaterialSpec(id: WeldBaseMaterialId): WeldingBaseMaterialSpec {
  return WELD_BASE_MATERIALS.find((m) => m.id === id) ?? WELD_BASE_MATERIALS[0];
}

export function getFillerSpec(id: WeldWireRodAlloyId): WeldingFillerSpec {
  return WELD_FILLER_ALLOYS.find((f) => f.id === id) ?? WELD_FILLER_ALLOYS[0];
}

export function formatFillerImperial(mm: WeldFillerDiaMm): string {
  switch (mm) {
    case 0.6:
      return '.023"';
    case 0.8:
      return '.030"';
    case 0.9:
      return '.035"';
    case 1.0:
      return '.040"';
    case 1.2:
      return '.045"';
    case 1.6:
      return '1/16" (.063")';
    case 2.4:
      return '3/32" (.094")';
    case 3.2:
      return '1/8" (.125")';
  }
}

export function formatTungstenImperial(mm: WeldTungstenDiaMm): string {
  switch (mm) {
    case 1.0:
      return '.040"';
    case 1.6:
      return '1/16"';
    case 2.4:
      return '3/32"';
    case 3.2:
      return '1/8"';
  }
}

export function recommendMigWireSize(
  thicknessMm: number,
  material: WeldBaseMaterialId
): WeldFillerDiaMm {
  if (material === 'aluminum-6061') {
    if (thicknessMm < 2.2) return 0.8;
    if (thicknessMm < 5.0) return 1.0;
    return 1.2;
  }
  if (material === 'sheet-bronze-braze') {
    return thicknessMm <= 1.2 ? 0.8 : 1.0;
  }
  if (thicknessMm <= 1.2) return 0.6;
  if (thicknessMm <= 3.5) return 0.8;
  if (thicknessMm <= 6.0) return 0.9;
  if (thicknessMm <= 8.5) return 1.0;
  return 1.2;
}

export function recommendTigSizes(
  thicknessMm: number,
  material: WeldBaseMaterialId
): { fillerMm: WeldFillerDiaMm; tungstenMm: WeldTungstenDiaMm } {
  if (material === 'aluminum-6061') {
    if (thicknessMm <= 1.6) return { fillerMm: 1.6, tungstenMm: 1.6 };
    if (thicknessMm <= 3.5) return { fillerMm: 2.4, tungstenMm: 2.4 };
    if (thicknessMm <= 6.5) return { fillerMm: 3.2, tungstenMm: 2.4 };
    return { fillerMm: 3.2, tungstenMm: 3.2 };
  }
  if (thicknessMm <= 1.2) return { fillerMm: 1.0, tungstenMm: 1.6 };
  if (thicknessMm <= 2.6) return { fillerMm: 1.6, tungstenMm: 1.6 };
  if (thicknessMm <= 5.5) return { fillerMm: 2.4, tungstenMm: 2.4 };
  return { fillerMm: 3.2, tungstenMm: 3.2 };
}

function getJointFactor(joint: WeldJointType): number {
  switch (joint) {
    case 'butt':
      return 0.96;
    case 'outside-corner':
      return 0.92;
    case 'lap':
      return 1.04;
    case 'fillet-t':
      return 1.08;
    case 'tube-cope':
      return 1.03;
  }
}

function getPositionFactor(pos: WeldPosition): { ampsMult: number; wfsMult: number; note: string } {
  switch (pos) {
    case 'flat-1g':
      return { ampsMult: 1.0, wfsMult: 1.0, note: 'Flat 1G/1F' };
    case 'horizontal-2f':
      return { ampsMult: 0.96, wfsMult: 0.96, note: 'Horizontal 2F — bias arc toward bottom plate' };
    case 'vertical-up-3f':
      return { ampsMult: 0.88, wfsMult: 0.87, note: 'Vertical-Up 3F — reduced heat/WFS to prevent puddle sag' };
    case 'overhead-4f':
      return { ampsMult: 0.86, wfsMult: 0.86, note: 'Overhead 4F — tight arc length & crisp puddle freeze' };
  }
}

/**
 * Compute amperage, voltage, wire feed speed (m/min & IPM), shielding gas mix/flow (L/min & CFH),
 * and pre/post gas flow timing for MIG (GMAW) and TIG (GTAW).
 */
export function calculateWeldingSettings(input: WeldingInput): WeldingResult {
  const mat = getBaseMaterialSpec(input.baseMaterial);
  const filler = getFillerSpec(input.fillerAlloy);
  const t = Math.max(0.5, Math.min(12.0, input.thicknessMm));
  const jointFactor = getJointFactor(input.jointType);
  const pos = getPositionFactor(input.position);

  const tigAuto = recommendTigSizes(t, mat.id);
  const effectiveFillerMm: WeldFillerDiaMm = input.autoFillerSize
    ? input.process === 'mig'
      ? recommendMigWireSize(t, mat.id)
      : tigAuto.fillerMm
    : input.fillerSizeMm;

  const effectiveTungstenMm: WeldTungstenDiaMm = input.autoFillerSize
    ? tigAuto.tungstenMm
    : input.tungstenDiaMm;

  // Base current curve vs thickness (A): smooth shop empirical curve from 0.8 mm -> 10 mm
  let baseAmps: number;
  if (mat.id === 'aluminum-6061') {
    baseAmps = 28 + t * 39;
  } else if (mat.id === 'stainless-304') {
    baseAmps = 18 + t * 31;
  } else if (mat.id === 'sheet-bronze-braze') {
    baseAmps = 20 + t * 25;
  } else {
    baseAmps = 20 + t * 36;
  }

  const adjustedAmps = baseAmps * jointFactor * pos.ampsMult;
  const ampsTarget = Math.round(adjustedAmps / 5) * 5;
  const spread = Math.max(8, Math.round(adjustedAmps * 0.12));
  const ampsMin = Math.max(15, Math.round((adjustedAmps - spread) / 5) * 5);
  const ampsMax = Math.round((adjustedAmps + spread) / 5) * 5;

  // MIG Transfer mode resolution
  const isAlum = mat.id === 'aluminum-6061';
  const isBraze = mat.id === 'sheet-bronze-braze' || filler.id === 'ercusi-a';
  let activeTransferMode: WeldingResult['activeTransferMode'] = 'Short-Circuit';
  if (isBraze) {
    activeTransferMode = 'MIG Brazing';
  } else if (input.migTransferMode === 'pulse' || (input.migTransferMode === 'auto' && isAlum)) {
    activeTransferMode = isAlum ? 'Spray' : 'Synergic Pulse';
    if (input.migTransferMode === 'pulse') activeTransferMode = 'Synergic Pulse';
  } else if (
    input.migTransferMode === 'spray' ||
    (input.migTransferMode === 'auto' && t >= 4.5 && input.position === 'flat-1g')
  ) {
    activeTransferMode = 'Spray';
  }

  // MIG Voltage (V)
  let baseVolts =
    activeTransferMode === 'Spray'
      ? 22.5 + Math.min(8.5, t * 0.85)
      : activeTransferMode === 'Synergic Pulse'
        ? 17.8 + Math.min(8.0, t * 0.9)
        : activeTransferMode === 'MIG Brazing'
          ? 14.5 + Math.min(4.5, t * 1.1)
          : 15.0 + Math.min(7.8, t * 1.15);

  if (mat.id === 'aluminum-6061') baseVolts += 1.6;
  if (mat.id === 'stainless-304') baseVolts -= 0.4;
  if (input.position === 'vertical-up-3f' || input.position === 'overhead-4f') baseVolts -= 0.7;

  const migVoltsTarget = Number(baseVolts.toFixed(1));
  const migVoltsMin = Number(Math.max(13.5, baseVolts - 0.8).toFixed(1));
  const migVoltsMax = Number((baseVolts + 0.9).toFixed(1));

  // Wire Feed Speed (IPM & m/min): derived from Amps / wire cross-sectional area (A = 0.7854 * d^2)
  // Empirical steel coefficient: WFS (m/min) ≈ Amps / (36 * d^2) for 0.8mm; scaled by filler density/melt
  const d = effectiveFillerMm;
  const diaAreaScale = Math.pow(0.8 / Math.max(0.6, d), 1.65);
  let baseWfsMpm = (adjustedAmps / 21.5) * diaAreaScale * filler.migDensityFactor * pos.wfsMult;
  if (isAlum) baseWfsMpm *= 1.32; // Aluminum melts & feeds ~30-45% faster per amp
  if (activeTransferMode === 'Spray') baseWfsMpm *= 1.12;
  if (activeTransferMode === 'MIG Brazing') baseWfsMpm *= 0.92;

  const wireFeedMpmTarget = Number(Math.max(1.8, baseWfsMpm).toFixed(1));
  const wireFeedMpmMin = Number(Math.max(1.5, baseWfsMpm * 0.88).toFixed(1));
  const wireFeedMpmMax = Number((baseWfsMpm * 1.12).toFixed(1));

  const mpmToIpm = (m: number) => Math.round(m * 39.3701);
  const wireFeedIpmTarget = mpmToIpm(wireFeedMpmTarget);
  const wireFeedIpmMin = mpmToIpm(wireFeedMpmMin);
  const wireFeedIpmMax = mpmToIpm(wireFeedMpmMax);

  const migStickoutMm =
    activeTransferMode === 'Spray' || isAlum ? 16 : t <= 1.5 ? 9 : 12;
  const migStickoutIn = Number((migStickoutMm / 25.4).toFixed(2));

  const migDriveRoll = isAlum
    ? `U-Groove (${d} mm / ${formatFillerImperial(d)}) — low tension`
    : `V-Groove (${d} mm / ${formatFillerImperial(d)})`;

  const migInductanceLabel =
    t <= 1.5
      ? 'High / Soft (70–85%)'
      : activeTransferMode === 'Spray'
        ? 'Low / Crisp (20–35%)'
        : 'Medium (45–55%)';

  // TIG Polarity, Tungsten & AC settings
  const polarityLabel =
    input.process === 'mig'
      ? 'DCEP (Torch + / Work Clamp -)'
      : mat.polarityTig === 'AC'
        ? 'AC (High-Freq Start)'
        : 'DCEN (Torch - / Work Clamp +)';

  const tungstenTypeLabel =
    mat.id === 'aluminum-6061'
      ? '2% Lanthanated (WL20 Blue) or 0.8% Zirconiated (WZ8 White)'
      : '2% Lanthanated (WL20 Blue) or 2% Thoriated (WT20 Red)';
  const tungstenColorBand = mat.id === 'aluminum-6061' ? 'Blue / White' : 'Blue / Red';
  const tungstenPrepNote =
    mat.id === 'aluminum-6061'
      ? 'Grind 30–40° truncated cone with ~0.5 mm flat tip (inverter AC holds taper; transformer AC forms a slight ball).'
      : 'Grind lengthwise 20–30° sharp point with micro-blunt tip (0.2 mm) for crisp arc start & narrow bead.';

  const tigAcBalanceEnPct =
    mat.polarityTig === 'AC' ? (t <= 2.0 ? 72 : t <= 5.0 ? 68 : 65) : null;
  const tigAcFreqHz =
    mat.polarityTig === 'AC' ? (t <= 1.6 ? 160 : t <= 3.5 ? 120 : 90) : null;

  const tigPulseSpec =
    input.tigPulseMode === 'off'
      ? 'Steady Current (No Pulse)'
      : input.tigPulseMode === 'manual-pedal'
        ? 'Foot Pedal Control (Feather 40–100% Amps)'
        : input.tigPulseMode === 'low-freq-pulse'
          ? `Low-Freq Pulse: 1.5–2.5 Hz · 45% Peak Time · ${Math.round(ampsTarget * 0.35)} A Background`
          : `High-Freq Pulse: 120–250 Hz · 50% Peak Time · ${Math.round(ampsTarget * 0.45)} A Background`;

  // Shielding Gas Mixture
  const shieldingGasMix =
    input.process === 'tig'
      ? mat.tigGasMix
      : activeTransferMode === 'Spray'
        ? mat.migSprayGasMix
        : mat.migGasMix;

  // Gas Flow Rate (CFH & L/min) scaled by Cup/Nozzle size, process, and draft environment
  const cup = Math.max(5, Math.min(12, Math.round(input.cupOrNozzleSize)));
  let cfhTarget: number;
  if (input.process === 'tig') {
    // Gas lens allows crisp laminar curtain (~1.5–2.0 CFH per cup #); standard collet needs more
    const factor = input.useGasLens ? 1.85 : 2.25;
    cfhTarget = Math.max(10, cup * factor);
    if (mat.id === 'aluminum-6061') cfhTarget += 3;
  } else {
    cfhTarget = activeTransferMode === 'Spray' ? 32 : t <= 1.5 ? 20 : 25;
    if (isAlum) cfhTarget += 6;
  }
  if (input.draftyShop) cfhTarget *= 1.2;

  const gasFlowCfhTarget = Math.round(cfhTarget);
  const gasFlowCfhMin = Math.max(8, Math.round(cfhTarget - 3));
  const gasFlowCfhMax = Math.round(cfhTarget + 4);

  const cfhToLpm = (cfh: number) => Number((cfh * 0.471947).toFixed(1));
  const gasFlowLpmTarget = cfhToLpm(gasFlowCfhTarget);
  const gasFlowLpmMin = cfhToLpm(gasFlowCfhMin);
  const gasFlowLpmMax = cfhToLpm(gasFlowCfhMax);

  // Pre-Flow & Post-Flow Gas Timing (seconds)
  const preFlowSec =
    input.process === 'tig'
      ? Number((mat.id === 'stainless-304' || mat.id === 'aluminum-6061' ? 0.5 : 0.3).toFixed(1))
      : Number((isAlum || isBraze ? 0.4 : 0.2).toFixed(1));

  let rawPostFlow =
    input.process === 'tig'
      ? Math.max(4.0, (ampsTarget / 14) * mat.postFlowFactor)
      : Math.max(0.8, (ampsTarget / 95) * mat.postFlowFactor);

  if (input.draftyShop) {
    rawPostFlow += input.process === 'tig' ? 1.5 : 0.4;
  }
  const postFlowSec = Number(rawPostFlow.toFixed(1));

  const cupNozzleLabel =
    input.process === 'tig'
      ? `#${cup} Cup (${(cup * 1.5875).toFixed(1)} mm bore) · ${input.useGasLens ? 'Gas Lens' : 'Standard Collet'}`
      : `${cup <= 5 ? '1/2" (12.7 mm)' : cup <= 7 ? '5/8" (15.9 mm)' : '3/4" (19.0 mm)'} Nozzle Bore`;

  const tigMaxStickoutMm = Number(
    ((cup * 1.5875) * (input.useGasLens ? 1.15 : 0.8)).toFixed(1)
  );

  // Travel speed estimate (mm/min)
  const travelSpeedMmMin =
    input.process === 'mig'
      ? Math.round(Math.max(160, 420 - t * 24))
      : Math.round(Math.max(75, 195 - t * 11));

  // Setup notes & warnings
  const setupNotes: string[] = [
    mat.preheatNote,
    input.process === 'mig' ? filler.migNote : filler.tigNote,
    `Position: ${pos.note}. Maintain 10–15° push angle (MIG pull only on thick flux-free heavy fillets; push for aluminum & Si-bronze).`,
    `Post-Gas Hold: Hold torch stationary over weld crater for full ${postFlowSec}s post-flow after arc stops to prevent crater porosity and ${input.process === 'tig' ? 'blue/black tungsten oxidation' : 'hot weld oxidation'}.`,
  ];

  const warnings: string[] = [];
  if (!filler.compatibleMaterials.includes(mat.id)) {
    warnings.push(
      `Selected filler (${filler.awsClass}) is not standard for ${mat.shortLabel}. Consider switching to ${mat.defaultFiller.toUpperCase()}.`
    );
  }
  if (input.process === 'mig' && mat.id === 'chromoly-4130') {
    warnings.push(
      '4130 Chromoly rollcages & suspension links should be TIG welded where regulations require; MIG-welded 4130 cools faster and risks brittle HAZ cracking.'
    );
  }
  if (input.process === 'mig' && activeTransferMode === 'Spray' && t < 3.2) {
    warnings.push(
      'Spray transfer exceeds burn-through threshold below 3.2 mm (1/8") plate. Use Short-Circuit or Synergic Pulse instead.'
    );
  }
  if (input.process === 'mig' && activeTransferMode === 'Spray' && input.position !== 'flat-1g') {
    warnings.push(
      'Conventional Spray transfer is fluid and suited only to Flat (1G/1F) and Horizontal fillets — switch to Pulse or Short-Circuit for Vertical/Overhead.'
    );
  }
  if (input.process === 'tig' && ampsTarget > effectiveTungstenMm * 95) {
    warnings.push(
      `${ampsTarget} A nears max capacity for ${effectiveTungstenMm} mm tungsten — step up to ${effectiveTungstenMm === 1.6 ? '2.4 mm (3/32")' : '3.2 mm (1/8")'} tungsten to prevent tip melting.`
    );
  }
  if (input.process === 'tig' && cup >= 9 && gasFlowCfhTarget < 16) {
    warnings.push(
      `Cup #${cup} needs at least 16–22 CFH (7.5–10 L/min) to fill the wide bore cleanly.`
    );
  }

  return {
    process: input.process,
    materialSpec: mat,
    fillerSpec: filler,
    effectiveFillerMm,
    fillerImperialLabel: formatFillerImperial(effectiveFillerMm),
    effectiveTungstenMm,
    tungstenImperialLabel: formatTungstenImperial(effectiveTungstenMm),
    tungstenTypeLabel,
    tungstenColorBand,
    tungstenPrepNote,
    ampsMin,
    ampsMax,
    ampsTarget,
    migVoltsMin,
    migVoltsMax,
    migVoltsTarget,
    wireFeedMpmMin,
    wireFeedMpmMax,
    wireFeedMpmTarget,
    wireFeedIpmMin,
    wireFeedIpmMax,
    wireFeedIpmTarget,
    activeTransferMode,
    migDriveRoll,
    migInductanceLabel,
    migStickoutMm,
    migStickoutIn,
    polarityLabel,
    tigAcBalanceEnPct,
    tigAcFreqHz,
    tigPulseSpec,
    tigMaxStickoutMm,
    shieldingGasMix,
    gasFlowLpmMin,
    gasFlowLpmMax,
    gasFlowLpmTarget,
    gasFlowCfhMin,
    gasFlowCfhMax,
    gasFlowCfhTarget,
    preFlowSec,
    postFlowSec,
    cupNozzleLabel,
    travelSpeedMmMin,
    heatInputNote:
      t <= 1.5
        ? 'Thin-gauge zone: use stitch/tack sequence (25 mm intervals) or TIG pulse to control warping.'
        : t >= 5.0
          ? 'Heavy section: bevel 30–37.5° V-groove with 1.5 mm root land for full penetration.'
          : 'Single-pass full-penetration range on properly gapped butt/fillet joints.',
    setupNotes,
    warnings,
  };
}

/**
 * Generate full shop quick-reference parameter table across common sheet gauges & plate walls
 * for the selected process, base metal, and filler alloy.
 */
export function buildWeldReferenceTable(input: WeldingInput): WeldReferenceRow[] {
  return WELD_THICKNESS_TABLE_STEPS.map((step) => {
    const rowRes = calculateWeldingSettings({
      ...input,
      thicknessMm: step.mm,
      autoFillerSize: true,
    });
    return {
      id: `t-${step.mm}`,
      thicknessMm: step.mm,
      thicknessInLabel: step.inLabel,
      gaugeLabel: step.gaugeLabel,
      typicalApp: step.typicalApp,
      fillerMm: rowRes.effectiveFillerMm,
      fillerInLabel: rowRes.fillerImperialLabel,
      tungstenMm: rowRes.effectiveTungstenMm,
      tungstenInLabel: rowRes.tungstenImperialLabel,
      ampsMin: rowRes.ampsMin,
      ampsMax: rowRes.ampsMax,
      migVoltsMin: rowRes.migVoltsMin,
      migVoltsMax: rowRes.migVoltsMax,
      wireFeedMpmMin: rowRes.wireFeedMpmMin,
      wireFeedMpmMax: rowRes.wireFeedMpmMax,
      wireFeedIpmMin: rowRes.wireFeedIpmMin,
      wireFeedIpmMax: rowRes.wireFeedIpmMax,
      transferOrPolarity:
        input.process === 'mig'
          ? rowRes.activeTransferMode
          : rowRes.materialSpec.polarityTig === 'AC'
            ? `AC (${rowRes.tigAcFreqHz} Hz)`
            : 'DCEN',
      gasMix: rowRes.shieldingGasMix,
      gasFlowLpm: rowRes.gasFlowLpmTarget,
      gasFlowCfh: rowRes.gasFlowCfhTarget,
      preFlowSec: rowRes.preFlowSec,
      postFlowSec: rowRes.postFlowSec,
    };
  });
}
