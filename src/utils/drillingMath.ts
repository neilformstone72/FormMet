import {
  DrillBitSpec,
  DrillBitType,
  DrillCoolantType,
  DrillMaterialId,
  DrillMaterialSpec,
  DrillReferenceRow,
  DrillSpeedInput,
  DrillSpeedResult,
} from '../types/engineering';

export const DRILL_MATERIALS: DrillMaterialSpec[] = [
  {
    id: 'mild-steel',
    label: 'Mild / 1018 / A36 Carbon Steel',
    shortLabel: 'Mild Steel',
    baseSfmHss: 90,
    vcMinMMin: 24,
    vcMaxMMin: 32,
    feedMultiplier: 1.0,
    pointAngleDeg: 118,
    recommendedCoolant: 'cutting-oil',
    coolantNote: 'Sulfurized dark cutting oil or soluble flood coolant; avoid dry high-RPM heating.',
    chipNote: 'Look for continuous curling ribbons; dusty squealing chips mean RPM is too high or feed too light.',
  },
  {
    id: 'chromoly-4130',
    label: '4130 / 4140 Chromoly Steel',
    shortLabel: '4130 Chromoly',
    baseSfmHss: 65,
    vcMinMMin: 16,
    vcMaxMMin: 24,
    feedMultiplier: 0.85,
    pointAngleDeg: 135,
    recommendedCoolant: 'cutting-oil',
    coolantNote: 'Heavy EP sulfurized cutting oil; never let a drill rub dry on normalized 4130 tube.',
    chipNote: '135° split-point cobalt prevents walking on curved tube; maintain steady downward pressure.',
  },
  {
    id: 'stainless-304',
    label: '304 / 316 Austenitic Stainless Steel',
    shortLabel: '304 Stainless',
    baseSfmHss: 38,
    vcMinMMin: 9,
    vcMaxMMin: 15,
    feedMultiplier: 0.78,
    pointAngleDeg: 135,
    recommendedCoolant: 'cutting-oil',
    coolantNote: 'Generous EP sulfur/chlorinated tapping oil; slow spindle + heavy continuous chip keeps below work-hardened layer.',
    chipNote: 'CRITICAL: Do not peck lightly or dwell at bottom — 304 work-hardens instantly if the lip rubs without cutting!',
  },
  {
    id: 'cast-iron',
    label: 'Grey / Ductile Cast Iron',
    shortLabel: 'Cast Iron',
    baseSfmHss: 80,
    vcMinMMin: 21,
    vcMaxMMin: 28,
    feedMultiplier: 1.05,
    pointAngleDeg: 118,
    recommendedCoolant: 'dry',
    coolantNote: 'Drill DRY (or compressed air blast). Oil mixes with graphite dust into abrasive grinding paste.',
    chipNote: 'Produces short powdery/flaky chips; clear flutes often on deep holes.',
  },
  {
    id: 'aluminum-6061',
    label: '6061-T6 / 7075 / Cast Aluminum',
    shortLabel: 'Aluminum 6061',
    baseSfmHss: 260,
    vcMinMMin: 65,
    vcMaxMMin: 95,
    feedMultiplier: 1.2,
    pointAngleDeg: 118,
    recommendedCoolant: 'kerosene-wd40',
    coolantNote: 'WD-40, kerosene, or mist coolant stops aluminum chip welding/galling in flutes.',
    chipNote: 'Fast spindle & brisk feed; clear gummy stringers frequently before flutes pack.',
  },
  {
    id: 'brass-bronze',
    label: 'Brass / SAE 660 Bronze / Copper',
    shortLabel: 'Brass / Bronze',
    baseSfmHss: 180,
    vcMinMMin: 45,
    vcMaxMMin: 65,
    feedMultiplier: 1.0,
    pointAngleDeg: 118,
    recommendedCoolant: 'dry',
    coolantNote: 'Usually drilled dry or with light mist. Clamp part tightly!',
    chipNote: 'SAFETY: Standard sharp spiral flutes grab/hog into brass on breakthrough — stone a 0° flat land on cutting lips!',
  },
  {
    id: 'titanium-gr5',
    label: 'Titanium Grade 5 (Ti-6Al-4V)',
    shortLabel: 'Titanium Gr5',
    baseSfmHss: 28,
    vcMinMMin: 7,
    vcMaxMMin: 11,
    feedMultiplier: 0.65,
    pointAngleDeg: 135,
    recommendedCoolant: 'cutting-oil',
    coolantNote: 'Heavy EP oil or high-pressure flood coolant mandatory; low thermal conductivity overheats tips fast.',
    chipNote: 'M35/M42 cobalt 135° split-point only. Keep slow RPM and uninterrupted firm feed.',
  },
  {
    id: 'plastics-acrylic',
    label: 'Delrin / Acetal / Polycarbonate / Acrylic',
    shortLabel: 'Plastics / Acrylic',
    baseSfmHss: 150,
    vcMinMMin: 35,
    vcMaxMMin: 55,
    feedMultiplier: 0.9,
    pointAngleDeg: 90,
    recommendedCoolant: 'dry',
    coolantNote: 'Dry or soapy water mist to prevent thermal melting/gumming on flutes.',
    chipNote: 'Zero-rake 60°–90° point angle prevents grabbing & cracking brittle acrylic on breakthrough.',
  },
];

export const DRILL_BIT_TYPES: DrillBitSpec[] = [
  {
    id: 'twist-hss',
    label: 'Standard HSS Twist Drill (118°)',
    shortLabel: 'HSS Twist',
    sfmMultiplier: 1.0,
    feedMultiplier: 1.0,
    maxRecommendedRpm: 4500,
    notes: 'Versatile workshop bit; easy to resharpen on bench grinder.',
  },
  {
    id: 'cobalt-m35',
    label: 'M35 / M42 Cobalt Twist (135° Split)',
    shortLabel: 'Cobalt 135°',
    sfmMultiplier: 1.2,
    feedMultiplier: 1.0,
    maxRecommendedRpm: 4800,
    notes: 'Red-hardness resists stainless/4130 heat; split point self-centers without walking.',
  },
  {
    id: 'tin-coated',
    label: 'TiN / TiAlN Coated HSS',
    shortLabel: 'TiN Coated HSS',
    sfmMultiplier: 1.25,
    feedMultiplier: 1.05,
    maxRecommendedRpm: 5000,
    notes: 'Gold/bronze coating lowers friction and chip welding in steel & aluminum.',
  },
  {
    id: 'solid-carbide',
    label: 'Solid Carbide Twist Drill',
    shortLabel: 'Solid Carbide',
    sfmMultiplier: 2.35,
    feedMultiplier: 1.1,
    maxRecommendedRpm: 12000,
    notes: 'Requires rigid mill/CNC spindle & tight chuck runout (<0.02 mm); brittle in hand drills!',
  },
  {
    id: 'step-drill',
    label: 'Step Drill / Unibit (Sheet Metal)',
    shortLabel: 'Step Drill',
    sfmMultiplier: 0.78,
    feedMultiplier: 0.75,
    maxRecommendedRpm: 1800,
    notes: 'Zero-grab straight flute for thin sheet (<3 mm); use cutting wax/oil at moderate speed.',
  },
  {
    id: 'hole-saw',
    label: 'Bi-Metal Hole Saw (Tube Notcher / Panel)',
    shortLabel: 'Bi-Metal Hole Saw',
    sfmMultiplier: 0.62,
    feedMultiplier: 0.55,
    maxRecommendedRpm: 1200,
    notes: 'Multiple coarse teeth generate heat rapidly — stay on lowest drill press pulley & use cutting oil!',
  },
  {
    id: 'annular-rotacut',
    label: 'Annular Cutter / Rotabroach',
    shortLabel: 'Annular Cutter',
    sfmMultiplier: 0.9,
    feedMultiplier: 0.9,
    maxRecommendedRpm: 1600,
    notes: 'Cuts only outer ring — 3× faster than twist drills in thick plate with rigid arbor.',
  },
  {
    id: 'spade-countersink',
    label: '82° / 90° Countersink / Zero-Flute',
    shortLabel: 'Countersink',
    sfmMultiplier: 0.45,
    feedMultiplier: 0.65,
    maxRecommendedRpm: 900,
    notes: 'Run VERY slow (typically 200–450 RPM) with firm feed to eliminate polygonal chatter!',
  },
];

export interface DrillQuickPreset {
  id: string;
  label: string;
  subtitle: string;
  input: Partial<DrillSpeedInput>;
}

export const DRILL_PRESETS: DrillQuickPreset[] = [
  {
    id: 'cage-hole-saw',
    label: 'Rollcage Tube Hole Saw (1-1/2")',
    subtitle: '38.1 mm Bi-Metal Saw · 4130 Chromoly',
    input: {
      materialId: 'chromoly-4130',
      bitType: 'hole-saw',
      machineType: 'bench-drill-press',
      drillDiaMm: 38.1,
      holeDepthMm: 3.0,
      coolantMode: 'cutting-oil',
    },
  },
  {
    id: 'm10-tap-steel',
    label: 'M10 × 1.5 Tap Drill (8.5 mm)',
    subtitle: '8.5 mm HSS · Mild Steel Bracket',
    input: {
      materialId: 'mild-steel',
      bitType: 'twist-hss',
      machineType: 'bench-drill-press',
      drillDiaMm: 8.5,
      holeDepthMm: 10.0,
      coolantMode: 'cutting-oil',
    },
  },
  {
    id: 'stainless-cobalt',
    label: 'Stainless M8 Tap (6.8 mm Cobalt)',
    subtitle: '6.8 mm M35 Cobalt · 304 Stainless',
    input: {
      materialId: 'stainless-304',
      bitType: 'cobalt-m35',
      machineType: 'bench-drill-press',
      drillDiaMm: 6.8,
      holeDepthMm: 8.0,
      coolantMode: 'cutting-oil',
    },
  },
  {
    id: 'alu-step-drill',
    label: 'Aluminum Bulkhead Step Drill (20 mm)',
    subtitle: '20 mm Step Bit · 6061-T6 Sheet',
    input: {
      materialId: 'aluminum-6061',
      bitType: 'step-drill',
      machineType: 'bench-drill-press',
      drillDiaMm: 20.0,
      holeDepthMm: 2.0,
      coolantMode: 'kerosene-wd40',
    },
  },
  {
    id: 'plate-rotabroach',
    label: 'Chassis Plate 16 mm Annular Cutter',
    subtitle: '16.0 mm Rotabroach · 8 mm Mild Steel',
    input: {
      materialId: 'mild-steel',
      bitType: 'annular-rotacut',
      machineType: 'bench-drill-press',
      drillDiaMm: 16.0,
      holeDepthMm: 8.0,
      coolantMode: 'cutting-oil',
    },
  },
  {
    id: 'cast-iron-dry',
    label: 'Cast Iron Bearing Housing (12 mm Dry)',
    subtitle: '12.0 mm HSS · Cast Iron (No Oil)',
    input: {
      materialId: 'cast-iron',
      bitType: 'twist-hss',
      machineType: 'knee-mill',
      drillDiaMm: 12.0,
      holeDepthMm: 25.0,
      coolantMode: 'dry',
    },
  },
];

export const COMMON_DRILL_DIAMETERS: Array<{
  diaMm: number;
  imperialLabel: string;
  tapOrClearanceNote: string;
}> = [
  { diaMm: 2.5, imperialLabel: '#39 / 3/32"', tapOrClearanceNote: 'M3 × 0.5 Tap Drill' },
  { diaMm: 3.2, imperialLabel: '1/8" (0.125")', tapOrClearanceNote: '1/8" Rivet / #6 Clearance' },
  { diaMm: 3.3, imperialLabel: '#30 (0.129")', tapOrClearanceNote: 'M4 × 0.7 Tap Drill' },
  { diaMm: 4.2, imperialLabel: '#19 (0.166")', tapOrClearanceNote: 'M5 × 0.8 Tap Drill' },
  { diaMm: 4.8, imperialLabel: '3/16" (0.188")', tapOrClearanceNote: '3/16" Rivet / #10 Clear' },
  { diaMm: 5.0, imperialLabel: '#9 (0.197")', tapOrClearanceNote: 'M6 × 1.0 Tap Drill' },
  { diaMm: 6.35, imperialLabel: '1/4" (0.250")', tapOrClearanceNote: '1/4" (AN4) Bolt Close Fit' },
  { diaMm: 6.8, imperialLabel: 'H (0.268")', tapOrClearanceNote: 'M8 × 1.25 Tap Drill' },
  { diaMm: 8.0, imperialLabel: '5/16" (0.315")', tapOrClearanceNote: 'M8 Close / 3/8"-16 Tap' },
  { diaMm: 8.5, imperialLabel: 'Q (0.335")', tapOrClearanceNote: 'M10 × 1.5 Tap Drill' },
  { diaMm: 9.52, imperialLabel: '3/8" (0.375")', tapOrClearanceNote: '3/8" (AN6) Bolt Close Fit' },
  { diaMm: 10.2, imperialLabel: 'Y (0.402")', tapOrClearanceNote: 'M12 × 1.75 Tap Drill' },
  { diaMm: 11.11, imperialLabel: '7/16" (0.438")', tapOrClearanceNote: '7/16" (AN7) Bolt Close Fit' },
  { diaMm: 12.7, imperialLabel: '1/2" (0.500")', tapOrClearanceNote: '1/2" Bolt / AN8 Chassis' },
  { diaMm: 14.0, imperialLabel: '35/64" (0.551")', tapOrClearanceNote: 'M16 × 2.0 Tap / M14 Bolt' },
  { diaMm: 16.0, imperialLabel: '5/8" (0.625")', tapOrClearanceNote: 'M16 / 5/8" Suspension Pin' },
  { diaMm: 19.05, imperialLabel: '3/4" (0.750")', tapOrClearanceNote: '3/4" Heim / Link Boss' },
  { diaMm: 22.22, imperialLabel: '7/8" (0.875")', tapOrClearanceNote: '7/8" Rod End / Bulkhead' },
  { diaMm: 25.4, imperialLabel: '1" (1.000")', tapOrClearanceNote: '1" Tube / Bung Bore' },
  { diaMm: 31.75, imperialLabel: '1-1/4" (1.250")', tapOrClearanceNote: '1-1/4" Tube Hole Saw' },
  { diaMm: 38.1, imperialLabel: '1-1/2" (1.500")', tapOrClearanceNote: '1-1/2" Rollcage Hole Saw' },
  { diaMm: 44.45, imperialLabel: '1-3/4" (1.750")', tapOrClearanceNote: '1-3/4" Main Hoop Hole Saw' },
  { diaMm: 50.8, imperialLabel: '2" (2.000")', tapOrClearanceNote: '2" Exhaust / Chassis Saw' },
];

export function createDefaultDrillInput(): DrillSpeedInput {
  return {
    materialId: 'mild-steel',
    bitType: 'twist-hss',
    machineType: 'bench-drill-press',
    drillDiaMm: 10.0,
    holeDepthMm: 12.0,
    coolantMode: 'auto',
    machineMinRpm: 220,
    machineMaxRpm: 3100,
  };
}

export function getDrillMaterialSpec(id: DrillMaterialId): DrillMaterialSpec {
  return DRILL_MATERIALS.find((m) => m.id === id) ?? DRILL_MATERIALS[0];
}

export function getDrillBitSpec(id: DrillBitType): DrillBitSpec {
  return DRILL_BIT_TYPES.find((b) => b.id === id) ?? DRILL_BIT_TYPES[0];
}

function buildPulleyLadder(minRpm: number, maxRpm: number): number[] {
  const lo = Math.max(60, Math.min(minRpm, maxRpm - 100));
  const hi = Math.max(lo + 200, maxRpm);
  const steps = 12;
  const ratio = Math.pow(hi / lo, 1 / (steps - 1));
  const ladder: number[] = [];
  for (let i = 0; i < steps; i++) {
    const raw = lo * Math.pow(ratio, i);
    const rounded = raw < 400 ? Math.round(raw / 10) * 10 : Math.round(raw / 25) * 25;
    ladder.push(rounded);
  }
  return ladder;
}

function formatNearestImperialFraction(mm: number): string {
  const sixteenths = Math.round((mm / 25.4) * 64);
  if (sixteenths <= 0) return `${(mm / 25.4).toFixed(3)}"`;
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const g = gcd(sixteenths, 64);
  const num = sixteenths / g;
  const den = 64 / g;
  const whole = Math.floor(num / den);
  const rem = num % den;
  const frac = rem === 0 ? `${whole}"` : whole > 0 ? `${whole}-${rem}/${den}"` : `${rem}/${den}"`;
  return `${frac} (${(mm / 25.4).toFixed(3)}")`;
}

export function calculateDrillSpeed(input: DrillSpeedInput): DrillSpeedResult {
  const mat = getDrillMaterialSpec(input.materialId);
  const bit = getDrillBitSpec(input.bitType);
  const diaMm = Math.max(0.8, Math.min(110, input.drillDiaMm));
  const depthMm = Math.max(0.5, Math.min(200, input.holeDepthMm));

  const coolantChoice: Exclude<DrillCoolantType, 'auto'> =
    input.coolantMode === 'auto' ? mat.recommendedCoolant : input.coolantMode;

  const machineMult =
    input.machineType === 'hand-drill'
      ? 0.78
      : input.machineType === 'cnc-machining-center'
        ? 1.15
        : input.machineType === 'knee-mill'
          ? 1.05
          : 1.0;

  // Dry cuts in steel/stainless/4130 need ~25% speed reduction to survive heat
  const dryPenalty =
    coolantChoice === 'dry' &&
    (mat.id === 'mild-steel' ||
      mat.id === 'chromoly-4130' ||
      mat.id === 'stainless-304' ||
      mat.id === 'titanium-gr5')
      ? 0.72
      : 1.0;

  const effectiveSfm = Math.round(mat.baseSfmHss * bit.sfmMultiplier * machineMult * dryPenalty);
  const effectiveVcMMin = Number((effectiveSfm * 0.3048).toFixed(1));

  // Core Cutting Formula: RPM = (Vc * 1000) / (pi * D_mm)
  const rawIdealRpm = (effectiveVcMMin * 1000) / (Math.PI * diaMm);
  const cappedIdealRpm = Math.round(Math.min(bit.maxRecommendedRpm, rawIdealRpm));
  const idealRpm = Math.max(45, cappedIdealRpm);
  const safeRpmMin = Math.max(40, Math.round(idealRpm * 0.8));
  const safeRpmMax = Math.round(idealRpm * 1.15);

  const pulleyLadderRpms = buildPulleyLadder(input.machineMinRpm, input.machineMaxRpm);
  // Find nearest pulley step (preferring slightly slower if between steps on hard alloys)
  let bestIdx = 0;
  let bestScore = Infinity;
  for (let i = 0; i < pulleyLadderRpms.length; i++) {
    const pRpm = pulleyLadderRpms[i];
    const diff = Math.abs(pRpm - idealRpm);
    // Slight preference to not overspeed above safeRpmMax
    const penalty = pRpm > safeRpmMax ? (pRpm - idealRpm) * 1.35 : diff;
    if (penalty < bestScore) {
      bestScore = penalty;
      bestIdx = i;
    }
  }
  const nearestPulleyRpm = pulleyLadderRpms[bestIdx];
  const recommendedRpm =
    input.machineType === 'bench-drill-press'
      ? nearestPulleyRpm
      : Math.max(input.machineMinRpm, Math.min(input.machineMaxRpm, idealRpm));

  // Feed per revolution scales empirically with diameter: ~0.015 * D^0.75 (mm/rev)
  const baseFpr =
    diaMm <= 3
      ? 0.045
      : diaMm <= 6
        ? 0.085
        : diaMm <= 10
          ? 0.13
          : diaMm <= 14
            ? 0.18
            : diaMm <= 20
              ? 0.23
              : 0.27;
  const feedPerRevMm = Number(
    Math.max(0.025, baseFpr * mat.feedMultiplier * bit.feedMultiplier).toFixed(3)
  );
  const feedPerRevIn = Number((feedPerRevMm / 25.4).toFixed(4));
  const feedRateMmMin = Math.round(recommendedRpm * feedPerRevMm);
  const feedRateIpm = Number((feedRateMmMin / 25.4).toFixed(2));

  // Peck & L/D aspect ratio check
  const aspectRatioLD = Number((depthMm / diaMm).toFixed(2));
  const peckRequired =
    aspectRatioLD >= 2.8 &&
    bit.id !== 'hole-saw' &&
    bit.id !== 'step-drill' &&
    bit.id !== 'spade-countersink';
  const initialPeckMm = Number(Math.min(depthMm, Math.max(diaMm * 1.2, 4)).toFixed(1));
  const subsequentPeckMm = Number(Math.min(depthMm, Math.max(diaMm * 0.6, 2)).toFixed(1));

  // Pilot hole rule: only needed when bit dia >= 10 mm and NOT hole saw / step drill / countersink
  const pilotRecommended =
    diaMm >= 10 &&
    (bit.id === 'twist-hss' || bit.id === 'cobalt-m35' || bit.id === 'tin-coated');
  const rawPilotMm = diaMm * 0.38; // Match chisel edge web width (~35-42% D)
  const pilotDiaMm = Number((Math.round(rawPilotMm * 2) / 2).toFixed(1));
  const pilotDiaLabel = `${pilotDiaMm.toFixed(1)} mm (${formatNearestImperialFraction(pilotDiaMm).split(' ')[0]})`;

  const coolantNames: Record<Exclude<DrillCoolantType, 'auto'>, string> = {
    'cutting-oil': 'Sulfurized Dark Cutting Oil',
    'flood-mist': 'Water-Soluble Flood / Air Mist',
    'kerosene-wd40': 'WD-40 / Kerosene / Wax Lube',
    dry: 'Dry Cut (No Oil — Air Clear)',
  };

  const pointAngleLabel =
    mat.id === 'brass-bronze' || mat.id === 'plastics-acrylic'
      ? `${mat.pointAngleDeg}° (Zero-Rake Honed Land)`
      : bit.id === 'cobalt-m35' || mat.pointAngleDeg === 135
        ? '135° Split Point (Self-Centering)'
        : `${mat.pointAngleDeg}° Standard Point`;

  // Approximate Thrust (N) and Torque (Nm) for manual press rigidity awareness
  const specificForceMPa =
    mat.id === 'stainless-304' || mat.id === 'titanium-gr5'
      ? 2100
      : mat.id === 'chromoly-4130'
        ? 1750
        : mat.id === 'mild-steel'
          ? 1450
          : mat.id === 'cast-iron'
            ? 1100
            : 650;
  const estThrustN =
    bit.id === 'hole-saw' || bit.id === 'annular-rotacut'
      ? Math.round(0.32 * specificForceMPa * Math.min(18, diaMm) * feedPerRevMm)
      : Math.round(0.55 * specificForceMPa * diaMm * feedPerRevMm);
  const estTorqueNm = Number(
    ((specificForceMPa * feedPerRevMm * Math.pow(Math.min(28, diaMm), 2)) / 8000).toFixed(1)
  );

  const warnings: string[] = [];
  if (input.machineType === 'bench-drill-press' && nearestPulleyRpm > safeRpmMax * 1.15) {
    warnings.push(
      `Lowest drill press pulley (${nearestPulleyRpm} RPM) is faster than ideal for Ø${diaMm.toFixed(1)} mm ${bit.shortLabel} in ${mat.shortLabel} (ideal ${idealRpm} RPM). Use light interrupted strokes with heavy cutting oil so teeth don't burn.`
    );
  }
  if (bit.id === 'solid-carbide' && (input.machineType === 'hand-drill' || input.machineType === 'bench-drill-press')) {
    warnings.push(
      `Solid carbide drills shatter easily from quill play or hand deflection. Use Cobalt M35/M42 for drill presses & hand drills.`
    );
  }
  if (mat.id === 'brass-bronze' && bit.id !== 'step-drill') {
    warnings.push(
      `Brass & bronze grab standard spiral drill flutes violently on breakthrough — hone a small 0° flat on the lip edges or clamp the part solidly in a vise.`
    );
  }
  if (mat.id === 'stainless-304' && coolantChoice === 'dry') {
    warnings.push(
      `Drilling 304 stainless dry causes rapid tip overheating and instant work-hardening. Apply EP cutting oil and keep heavy feed.`
    );
  }
  if (mat.id === 'cast-iron' && coolantChoice === 'cutting-oil') {
    warnings.push(
      `Cast iron should be drilled DRY — oil turns cast-iron graphite dust into an abrasive lapping slurry.`
    );
  }
  if (aspectRatioLD > 5.0) {
    warnings.push(
      `Deep hole aspect ratio L/D = ${aspectRatioLD}×. Retract bit fully every ${subsequentPeckMm} mm to clear packed chips and prevent flute snap.`
    );
  }

  const shopTips: string[] = [
    mat.coolantNote,
    mat.chipNote,
    bit.notes,
    pilotRecommended
      ? `Pre-drill Ø${pilotDiaLabel} pilot (matches web width — avoid oversized pilots that snag outer cutting corners).`
      : `No pilot needed below Ø10 mm unless surface is curved; use a sharp center punch or 135° split point.`,
  ];

  return {
    materialSpec: mat,
    bitSpec: bit,
    effectiveSfm,
    effectiveVcMMin,
    idealRpm,
    safeRpmMin,
    safeRpmMax,
    recommendedRpm,
    nearestPulleyRpm,
    pulleyStepIndex: bestIdx + 1,
    pulleyLadderRpms,
    feedPerRevMm,
    feedPerRevIn,
    feedRateMmMin,
    feedRateIpm,
    aspectRatioLD,
    peckRequired,
    initialPeckMm,
    subsequentPeckMm,
    pilotRecommended,
    pilotDiaMm,
    pilotDiaLabel,
    effectiveCoolantLabel: coolantNames[coolantChoice],
    pointAngleLabel,
    estTorqueNm,
    estThrustN,
    warnings,
    shopTips,
  };
}

export function buildDrillReferenceTable(input: DrillSpeedInput): DrillReferenceRow[] {
  return COMMON_DRILL_DIAMETERS.filter((item) => {
    if (input.bitType === 'hole-saw') return item.diaMm >= 16;
    if (input.bitType === 'step-drill') return item.diaMm >= 4 && item.diaMm <= 32;
    return item.diaMm <= 25.4;
  }).map((item) => {
    const res = calculateDrillSpeed({
      ...input,
      drillDiaMm: item.diaMm,
    });
    return {
      id: `d-${item.diaMm}`,
      diaMm: item.diaMm,
      imperialLabel: item.imperialLabel,
      tapOrClearanceNote: item.tapOrClearanceNote,
      sfm: res.effectiveSfm,
      vcMMin: res.effectiveVcMMin,
      idealRpm: res.idealRpm,
      pulleyRpm: res.nearestPulleyRpm,
      feedPerRevMm: res.feedPerRevMm,
      feedRateMmMin: res.feedRateMmMin,
      pilotMm: res.pilotRecommended ? res.pilotDiaMm : null,
    };
  });
}
