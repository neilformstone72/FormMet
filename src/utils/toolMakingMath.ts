import {
  BroachPassStep,
  BroachWorkpieceAlloy,
  HeatTreatSpec,
  JawFrameStandard,
  JawMaterialId,
  MachiningStepSpec,
  ToolBillItem,
  ToolMakingInput,
  ToolMakingResult,
  ToolMakingToolId,
  TSlotClampStyle,
  TSlotTableStandard,
  TSlotWorkpieceAlloy,
  TSlotWorkpieceShape,
  UnitSystem,
} from '../types/engineering';

export interface ToolCatalogEntry {
  id: ToolMakingToolId;
  name: string;
  shortName: string;
  category: string;
  summary: string;
  status: 'active';
}

export const TOOL_MAKING_CATALOG: ToolCatalogEntry[] = [
  {
    id: 'shrinker-stretcher-jaws',
    name: 'Shrinker & Stretcher Jaws',
    shortName: 'Shrink / Stretch Jaws',
    category: 'Edge Gathering & Expanding',
    summary:
      'Split-wedge cartridge jaws with angled housings, return springs, and heat-treated working faces.',
    status: 'active',
  },
  {
    id: 'joggling-dies',
    name: 'Joggling Dies (Step Lap Offset)',
    shortName: 'Joggling Dies',
    category: 'Flush Lap Flange Step',
    summary:
      'Drop-in upper & lower stepped offset dies for the same frame cartridge to joggle straight or curved flanges.',
    status: 'active',
  },
  {
    id: 'bead-forming-dies',
    name: 'Bead Forming Dies (Swage / Rib)',
    shortName: 'Bead Forming Dies',
    category: 'Panel Stiffening & Flutes',
    summary:
      'Drop-in male punch & female channel swaging dies with alignment guide pins for the same frame cartridge.',
    status: 'active',
  },
  {
    id: 'broaching-guide',
    name: 'Broaching & Shim Pass Guide',
    shortName: 'Broaching Guide',
    category: 'Square, Hex & Keyway Holes',
    summary:
      'Square & hex hole pilot drill sizing, corner diagonal checks, keyway sagitta caliper targets, and shim pass schedules.',
    status: 'active',
  },
  {
    id: 't-slot-clamps',
    name: 'T-Slot Clamps & Toe Dogs',
    shortName: 'T-Slot Clamps',
    category: 'Awkward-Work Mill Holding',
    summary:
      'Low-profile swivel toe dogs, eccentric hex-cam edge clamps, articulating V-jaw straps & matched T-nuts for odd shapes.',
    status: 'active',
  },
];

export interface TSlotTableSpec {
  id: TSlotTableStandard;
  label: string;
  throatAMm: number;
  pocketBMm: number;
  landCMm: number;
  depthHMm: number;
  studDiaMm: number;
  threadLabel: string;
  defaultTorqueNm: number;
}

export const TSLOT_TABLE_STANDARDS: Record<TSlotTableStandard, TSlotTableSpec> = {
  'din650-10mm': {
    id: 'din650-10mm',
    label: '10 mm DIN 650 (Mini-Mill / M8)',
    throatAMm: 10.0,
    pocketBMm: 16.0,
    landCMm: 7.0,
    depthHMm: 16.0,
    studDiaMm: 8.0,
    threadLabel: 'M8 × 1.25',
    defaultTorqueNm: 24,
  },
  'din650-12mm-bport': {
    id: 'din650-12mm-bport',
    label: '5/8" / 12.7 mm Bridgeport (1/2"-13)',
    throatAMm: 12.7,
    pocketBMm: 20.6,
    landCMm: 8.5,
    depthHMm: 19.5,
    studDiaMm: 12.7,
    threadLabel: '1/2"-13 UNC (or M10)',
    defaultTorqueNm: 62,
  },
  'din650-14mm': {
    id: 'din650-14mm',
    label: '14 mm DIN 650 (Bridgeport / M12)',
    throatAMm: 14.0,
    pocketBMm: 23.0,
    landCMm: 9.0,
    depthHMm: 23.0,
    studDiaMm: 12.0,
    threadLabel: 'M12 × 1.75',
    defaultTorqueNm: 68,
  },
  'din650-16mm': {
    id: 'din650-16mm',
    label: '16 mm DIN 650 (Medium VMC / M14)',
    throatAMm: 16.0,
    pocketBMm: 26.0,
    landCMm: 11.0,
    depthHMm: 26.0,
    studDiaMm: 14.0,
    threadLabel: 'M14 × 2.0',
    defaultTorqueNm: 105,
  },
  'din650-18mm': {
    id: 'din650-18mm',
    label: '18 mm DIN 650 (Heavy Knee Mill / M16)',
    throatAMm: 18.0,
    pocketBMm: 30.0,
    landCMm: 12.0,
    depthHMm: 28.0,
    studDiaMm: 16.0,
    threadLabel: 'M16 × 2.0',
    defaultTorqueNm: 155,
  },
  'custom-tslot': {
    id: 'custom-tslot',
    label: 'Custom Table T-Slot Dimensions',
    throatAMm: 14.0,
    pocketBMm: 23.0,
    landCMm: 9.0,
    depthHMm: 23.0,
    studDiaMm: 12.0,
    threadLabel: 'M12 × 1.75',
    defaultTorqueNm: 65,
  },
};

export const TSLOT_WORKPIECE_SPECS: Record<
  TSlotWorkpieceAlloy,
  { label: string; frictionCoeff: number; marRiskNote: string }
> = {
  'mild-steel': {
    label: 'Mild Steel / Weldments',
    frictionCoeff: 0.24,
    marRiskNote: 'Serrated O1 jaw bites firmly; clean mill scale before clamping.',
  },
  'chromoly-4140': {
    label: '4130 / 4140 Tube & Forgings',
    frictionCoeff: 0.23,
    marRiskNote: 'Use articulating 120° V-jaw or bronze shim on thin-wall 4130 tubing to prevent ovaling.',
  },
  'aluminum-6061': {
    label: '6061-T6 / Cast Aluminum',
    frictionCoeff: 0.27,
    marRiskNote: 'High friction bite, but sharp steel teeth mark soft aluminum — use brass jaw pad on finished faces.',
  },
  'cast-iron': {
    label: 'Grey / Ductile Cast Iron',
    frictionCoeff: 0.22,
    marRiskNote: 'Draft-angled castings require swivel toe or spherical washer so clamp never point-loads an edge.',
  },
  'stainless-304': {
    label: '304 / 316 Stainless Steel',
    frictionCoeff: 0.19,
    marRiskNote: 'Lower surface friction — tighten to full rated torque and seat against a fixed T-slot stop dog.',
  },
};

export function getTSlotStandardPresetDims(
  std: TSlotTableStandard,
  unit: UnitSystem
): Pick<
  ToolMakingInput,
  | 'tslotWidthA'
  | 'tslotPocketWidthB'
  | 'tslotLandHeightC'
  | 'tslotTotalDepthH'
  | 'tslotStudDia'
  | 'tslotTorqueNm'
> {
  const spec = TSLOT_TABLE_STANDARDS[std] ?? TSLOT_TABLE_STANDARDS['din650-14mm'];
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number, dec = unit === 'in' ? 3 : 2) => Number((mm * s).toFixed(dec));
  return {
    tslotWidthA: r(spec.throatAMm),
    tslotPocketWidthB: r(spec.pocketBMm),
    tslotLandHeightC: r(spec.landCMm),
    tslotTotalDepthH: r(spec.depthHMm),
    tslotStudDia: r(spec.studDiaMm),
    tslotTorqueNm: spec.defaultTorqueNm,
  };
}

export const BROACH_WORKPIECE_SPECS: Record<
  BroachWorkpieceAlloy,
  { label: string; shearMPa: number; speedNote: string }
> = {
  'mild-steel': {
    label: 'Mild / 1018 / EN3 Steel',
    shearMPa: 310,
    speedNote: 'Heavy sulfurized cutting oil; inspect chips every pass.',
  },
  'chromoly-4140': {
    label: '4140 / 4130 Annealed Chromoly',
    shearMPa: 430,
    speedNote: 'EP sulfur cutting oil; check press tonnage & keep stroke plumb.',
  },
  'stainless-304': {
    label: '304 Stainless Steel',
    shearMPa: 460,
    speedNote: 'Work-hardens fast — use slow steady ram feed and flood EP lube.',
  },
  'aluminum-6061': {
    label: '6061-T6 / 7075 Aluminum',
    shearMPa: 205,
    speedNote: 'WD-40 or kerosene lube prevents galling on broach lands.',
  },
  'brass-c360': {
    label: 'C360 Brass / SAE 660 Bronze',
    shearMPa: 220,
    speedNote: 'Dry or light oil; minimal chip load springback.',
  },
};

const FRACTIONAL_DRILLS_64TH: Array<{ label: string; mm: number }> = (() => {
  const list: Array<{ label: string; mm: number }> = [];
  for (let n = 4; n <= 96; n++) {
    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
    const g = gcd(n, 64);
    const num = n / g;
    const den = 64 / g;
    const whole = Math.floor(num / den);
    const rem = num % den;
    const frac = rem === 0 ? `${whole}"` : whole > 0 ? `${whole}-${rem}/${den}"` : `${rem}/${den}"`;
    list.push({ label: frac, mm: (n / 64) * 25.4 });
  }
  return list;
})();

function findNearestMetricDrill(targetMm: number): string {
  // Standard 0.1 mm increments up to 13 mm, 0.25/0.5 mm above
  const snapped =
    targetMm <= 13
      ? Math.round(targetMm * 10) / 10
      : Math.round(targetMm * 4) / 4;
  return `${snapped.toFixed(targetMm <= 13 ? 1 : 2)} mm`;
}

function findNearestFractionalDrill(targetMm: number): string {
  let best = FRACTIONAL_DRILLS_64TH[0];
  let bestDiff = Infinity;
  for (const d of FRACTIONAL_DRILLS_64TH) {
    const diff = Math.abs(d.mm - targetMm);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = d;
    }
  }
  return `${best.label} (${best.mm.toFixed(2)} mm)`;
}

export function getRecommendedDinKeywayForBore(
  boreMm: number
): { widthMm: number; depthMm: number; broachSeries: string } {
  if (boreMm <= 8) return { widthMm: 2, depthMm: 1.0, broachSeries: 'Series A (2 mm)' };
  if (boreMm <= 10) return { widthMm: 3, depthMm: 1.4, broachSeries: 'Series A (3 mm)' };
  if (boreMm <= 12) return { widthMm: 4, depthMm: 1.8, broachSeries: 'Series B (4 mm)' };
  if (boreMm <= 17) return { widthMm: 5, depthMm: 2.3, broachSeries: 'Series B (5 mm)' };
  if (boreMm <= 22) return { widthMm: 6, depthMm: 2.8, broachSeries: 'Series C (6 mm)' };
  if (boreMm <= 30) return { widthMm: 8, depthMm: 3.3, broachSeries: 'Series C (8 mm)' };
  if (boreMm <= 38) return { widthMm: 10, depthMm: 3.3, broachSeries: 'Series D (10 mm)' };
  if (boreMm <= 44) return { widthMm: 12, depthMm: 3.3, broachSeries: 'Series D (12 mm)' };
  return { widthMm: 14, depthMm: 3.8, broachSeries: 'Series D/E (14 mm)' };
}

interface JawMaterialInfo {
  id: JawMaterialId;
  label: string;
  shortLabel: string;
  densityKgM3: number;
  machinabilityNote: string;
  heatTreat: HeatTreatSpec;
}

export const JAW_MATERIAL_SPECS: Record<JawMaterialId, JawMaterialInfo> = {
  'o1-tool-steel': {
    id: 'o1-tool-steel',
    label: 'O1 Oil-Hardening Tool Steel',
    shortLabel: 'O1 Tool Steel',
    densityKgM3: 7850,
    machinabilityNote: 'Free-machining annealed (~212 HB); easy home-shop oil hardening.',
    heatTreat: {
      alloyName: 'AISI O1 (1.2510)',
      targetHrc: '58–60 HRC',
      preheatC: '650°C (soak 15 min)',
      austenitizeC: '790–815°C (soak 15 min per 25 mm)',
      quenchMedium: 'Warm agitated oil (50–65°C) until hand-warm',
      temperSchedule: 'Double temper 205°C × 1 hr each, air cool between cycles',
      distortionNote:
        'Leave +0.15 mm grind/lap stock on precision faces; cut teeth/radii prior to hardening.',
    },
  },
  'd2-tool-steel': {
    id: 'd2-tool-steel',
    label: 'D2 High-Wear Air-Hardening Tool Steel',
    shortLabel: 'D2 Tool Steel',
    densityKgM3: 7700,
    machinabilityNote: 'High carbide abrasion resistance; requires carbide tooling & foil heat-treat.',
    heatTreat: {
      alloyName: 'AISI D2 (1.2379)',
      targetHrc: '60–62 HRC',
      preheatC: '650°C → 815°C step preheat',
      austenitizeC: '1010–1025°C in stainless foil packet with paper getter',
      quenchMedium: 'Still air or aluminum quench plates to ≤ 50°C',
      temperSchedule: 'Double temper 220°C × 2 hr each (for maximum wear life)',
      distortionNote:
        'Ultra-low dimensional movement (< 0.03 mm); ideal for serrated jaws & step dies.',
    },
  },
  'chromoly-4140': {
    id: 'chromoly-4140',
    label: '4140 Chromoly (Pre-Hard / Q&T)',
    shortLabel: '4140 Alloy',
    densityKgM3: 7850,
    machinabilityNote: 'Tough shock-resistant body; can be used pre-hard (30 HRC) for aluminum.',
    heatTreat: {
      alloyName: 'AISI 4140 (1.7225)',
      targetHrc: '46–50 HRC (or 28–32 HRC pre-hard)',
      preheatC: '540°C optional stress relief',
      austenitizeC: '845°C (soak 20 min)',
      quenchMedium: 'Warm oil quench to 50°C',
      temperSchedule: 'Single or double temper 340–370°C × 1.5 hr',
      distortionNote:
        'Tougher than O1/D2 against shock chipping; preferred for housing forks, clevises & bead dies.',
    },
  },
  'bronze-sae660': {
    id: 'bronze-sae660',
    label: 'SAE 660 Bearing Bronze (Non-Marring)',
    shortLabel: 'SAE 660 Bronze',
    densityKgM3: 8930,
    machinabilityNote: 'Self-lubricating sliding wedge or aluminum forming die; zero steel galling.',
    heatTreat: {
      alloyName: 'SAE 660 / C93200 Leaded Tin Bronze',
      targetHrc: '65 HRB (As-Cast)',
      preheatC: 'None required',
      austenitizeC: 'Do NOT heat treat (use as machined)',
      quenchMedium: 'N/A',
      temperSchedule: 'None — stress-free as supplied',
      distortionNote:
        'Machines to finished size in one setup; ideal non-marring bead & aluminum forming face.',
    },
  },
};

export function getJawFramePresetDims(
  standard: JawFrameStandard,
  unit: UnitSystem
): Pick<
  ToolMakingInput,
  | 'cartridgeWidth'
  | 'cartridgeDepth'
  | 'cartridgeHeight'
  | 'jawBiteWidth'
  | 'jawBiteDepth'
  | 'wedgeRampAngleDeg'
  | 'verticalStroke'
  | 'targetSheetThickness'
  | 'partingGap'
  | 'serrationPitch'
  | 'serrationDepth'
  | 'drivePinDia'
  | 'springPocketDia'
  | 'joggleOffsetDepth'
  | 'joggleRampLength'
  | 'joggleLapWidth'
  | 'joggleEdgeRadius'
  | 'beadWidth'
  | 'beadDepth'
  | 'beadCornerRadius'
  | 'beadLeadCrownRadius'
> {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number, dec = unit === 'in' ? 3 : 2) => Number((mm * s).toFixed(dec));

  if (standard === 'heavy-cast-48') {
    return {
      cartridgeWidth: r(48.0, unit === 'in' ? 3 : 1),
      cartridgeDepth: r(28.0, unit === 'in' ? 3 : 1),
      cartridgeHeight: r(58.0, unit === 'in' ? 3 : 1),
      jawBiteWidth: r(26.0, unit === 'in' ? 3 : 1),
      jawBiteDepth: r(25.0, unit === 'in' ? 3 : 1),
      wedgeRampAngleDeg: 26,
      verticalStroke: r(3.2, unit === 'in' ? 3 : 2),
      targetSheetThickness: r(1.5, unit === 'in' ? 3 : 2),
      partingGap: r(0.8, unit === 'in' ? 3 : 2),
      serrationPitch: r(1.4, unit === 'in' ? 3 : 2),
      serrationDepth: r(0.45, unit === 'in' ? 3 : 2),
      drivePinDia: r(12.7, unit === 'in' ? 3 : 2),
      springPocketDia: r(8.5, unit === 'in' ? 3 : 2),
      joggleOffsetDepth: r(1.5, unit === 'in' ? 3 : 2),
      joggleRampLength: r(6.0, unit === 'in' ? 3 : 1),
      joggleLapWidth: r(18.0, unit === 'in' ? 3 : 1),
      joggleEdgeRadius: r(1.8, unit === 'in' ? 3 : 2),
      beadWidth: r(10.0, unit === 'in' ? 3 : 1),
      beadDepth: r(3.5, unit === 'in' ? 3 : 2),
      beadCornerRadius: r(2.0, unit === 'in' ? 3 : 2),
      beadLeadCrownRadius: r(2.5, unit === 'in' ? 3 : 2),
    };
  }

  if (standard === 'custom-cartridge') {
    return {
      cartridgeWidth: r(42.0, unit === 'in' ? 3 : 1),
      cartridgeDepth: r(25.0, unit === 'in' ? 3 : 1),
      cartridgeHeight: r(50.0, unit === 'in' ? 3 : 1),
      jawBiteWidth: r(22.0, unit === 'in' ? 3 : 1),
      jawBiteDepth: r(22.0, unit === 'in' ? 3 : 1),
      wedgeRampAngleDeg: 28,
      verticalStroke: r(2.8, unit === 'in' ? 3 : 2),
      targetSheetThickness: r(1.2, unit === 'in' ? 3 : 2),
      partingGap: r(0.7, unit === 'in' ? 3 : 2),
      serrationPitch: r(1.25, unit === 'in' ? 3 : 2),
      serrationDepth: r(0.4, unit === 'in' ? 3 : 2),
      drivePinDia: r(10.0, unit === 'in' ? 3 : 2),
      springPocketDia: r(7.0, unit === 'in' ? 3 : 2),
      joggleOffsetDepth: r(1.2, unit === 'in' ? 3 : 2),
      joggleRampLength: r(5.0, unit === 'in' ? 3 : 1),
      joggleLapWidth: r(15.0, unit === 'in' ? 3 : 1),
      joggleEdgeRadius: r(1.5, unit === 'in' ? 3 : 2),
      beadWidth: r(8.5, unit === 'in' ? 3 : 1),
      beadDepth: r(3.0, unit === 'in' ? 3 : 2),
      beadCornerRadius: r(1.6, unit === 'in' ? 3 : 2),
      beadLeadCrownRadius: r(2.0, unit === 'in' ? 3 : 2),
    };
  }

  // lancaster-standard (Lancaster / Eastwood / Woodward 18ga pattern)
  return {
    cartridgeWidth: r(38.0, unit === 'in' ? 3 : 1),
    cartridgeDepth: r(22.2, unit === 'in' ? 3 : 1),
    cartridgeHeight: r(46.0, unit === 'in' ? 3 : 1),
    jawBiteWidth: r(19.5, unit === 'in' ? 3 : 1),
    jawBiteDepth: r(20.0, unit === 'in' ? 3 : 1),
    wedgeRampAngleDeg: 28,
    verticalStroke: r(2.5, unit === 'in' ? 3 : 2),
    targetSheetThickness: r(1.2, unit === 'in' ? 3 : 2),
    partingGap: r(0.6, unit === 'in' ? 3 : 2),
    serrationPitch: r(1.2, unit === 'in' ? 3 : 2),
    serrationDepth: r(0.38, unit === 'in' ? 3 : 2),
    drivePinDia: r(9.52, unit === 'in' ? 3 : 2),
    springPocketDia: r(6.5, unit === 'in' ? 3 : 2),
    joggleOffsetDepth: r(1.2, unit === 'in' ? 3 : 2),
    joggleRampLength: r(4.5, unit === 'in' ? 3 : 1),
    joggleLapWidth: r(14.0, unit === 'in' ? 3 : 1),
    joggleEdgeRadius: r(1.5, unit === 'in' ? 3 : 2),
    beadWidth: r(8.0, unit === 'in' ? 3 : 1),
    beadDepth: r(2.6, unit === 'in' ? 3 : 2),
    beadCornerRadius: r(1.5, unit === 'in' ? 3 : 2),
    beadLeadCrownRadius: r(2.0, unit === 'in' ? 3 : 2),
  };
}

export function createDefaultToolMakingInput(unit: UnitSystem): ToolMakingInput {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number, dec = unit === 'in' ? 3 : 2) => Number((mm * s).toFixed(dec));
  return {
    toolId: 'shrinker-stretcher-jaws',
    jawAction: 'shrink',
    frameStandard: 'lancaster-standard',
    faceStyle: 'serrated-steel',
    materialId: 'o1-tool-steel',
    housingMaterialId: 'chromoly-4140',
    joggleStyle: 'straight-lap',
    beadProfileType: 'round-rib',
    ...getJawFramePresetDims('lancaster-standard', unit),
    broachType: 'square-hole',
    broachFlatSize: r(12.7, unit === 'in' ? 3 : 2), // 1/2" / 12.7mm square
    squarePilotMode: 'commercial-relieved',
    broachPilotOverride: 0,
    broachBoreDia: r(25.4, unit === 'in' ? 3 : 1),
    broachKeyWidth: r(6.0, unit === 'in' ? 3 : 1),
    broachKeyDepth: r(2.8, unit === 'in' ? 3 : 2),
    broachBossLength: r(25.0, unit === 'in' ? 3 : 1),
    broachHubOD: r(42.0, unit === 'in' ? 3 : 1),
    broachShimThickness: r(1.0, unit === 'in' ? 3 : 2),
    broachToothPitch: r(6.5, unit === 'in' ? 3 : 1),
    broachRisePerTooth: r(0.05, unit === 'in' ? 4 : 3),
    broachWorkAlloy: 'mild-steel',
    tslotClampStyle: 'swivel-toe-dog',
    tslotTableStandard: 'din650-14mm',
    ...getTSlotStandardPresetDims('din650-14mm', unit),
    tslotReachArmA: r(24.0, unit === 'in' ? 3 : 1),
    tslotHeelArmB: r(38.0, unit === 'in' ? 3 : 1),
    tslotBodyLength: r(82.0, unit === 'in' ? 3 : 1),
    tslotBodyWidth: r(28.0, unit === 'in' ? 3 : 1),
    tslotWorkpieceHeight: r(24.0, unit === 'in' ? 3 : 1),
    tslotWorkpieceShape: 'tapered-wedge-casting',
    tslotWorkpieceAlloy: 'mild-steel',
  };
}

export function convertToolMakingInputUnits(
  prev: ToolMakingInput,
  nextUnit: UnitSystem
): ToolMakingInput {
  const factor = nextUnit === 'in' ? 1 / 25.4 : 25.4;
  const dec = nextUnit === 'in' ? 3 : 2;
  const c = (v: number) => Number((v * factor).toFixed(dec));
  return {
    ...prev,
    cartridgeWidth: c(prev.cartridgeWidth),
    cartridgeDepth: c(prev.cartridgeDepth),
    cartridgeHeight: c(prev.cartridgeHeight),
    jawBiteWidth: c(prev.jawBiteWidth),
    jawBiteDepth: c(prev.jawBiteDepth),
    verticalStroke: c(prev.verticalStroke),
    targetSheetThickness: c(prev.targetSheetThickness),
    partingGap: c(prev.partingGap),
    serrationPitch: c(prev.serrationPitch),
    serrationDepth: c(prev.serrationDepth),
    drivePinDia: c(prev.drivePinDia),
    springPocketDia: c(prev.springPocketDia),
    joggleOffsetDepth: c(prev.joggleOffsetDepth),
    joggleRampLength: c(prev.joggleRampLength),
    joggleLapWidth: c(prev.joggleLapWidth),
    joggleEdgeRadius: c(prev.joggleEdgeRadius),
    beadWidth: c(prev.beadWidth),
    beadDepth: c(prev.beadDepth),
    beadCornerRadius: c(prev.beadCornerRadius),
    beadLeadCrownRadius: c(prev.beadLeadCrownRadius),
    broachFlatSize: prev.broachFlatSize !== undefined ? c(prev.broachFlatSize) : undefined,
    broachPilotOverride:
      prev.broachPilotOverride && prev.broachPilotOverride > 0
        ? c(prev.broachPilotOverride)
        : 0,
    broachBoreDia: prev.broachBoreDia !== undefined ? c(prev.broachBoreDia) : undefined,
    broachKeyWidth: prev.broachKeyWidth !== undefined ? c(prev.broachKeyWidth) : undefined,
    broachKeyDepth: prev.broachKeyDepth !== undefined ? c(prev.broachKeyDepth) : undefined,
    broachBossLength: prev.broachBossLength !== undefined ? c(prev.broachBossLength) : undefined,
    broachHubOD: prev.broachHubOD !== undefined ? c(prev.broachHubOD) : undefined,
    broachShimThickness:
      prev.broachShimThickness !== undefined ? c(prev.broachShimThickness) : undefined,
    broachToothPitch: prev.broachToothPitch !== undefined ? c(prev.broachToothPitch) : undefined,
    broachRisePerTooth:
      prev.broachRisePerTooth !== undefined
        ? Number((prev.broachRisePerTooth * factor).toFixed(nextUnit === 'in' ? 4 : 3))
        : undefined,
    tslotWidthA: prev.tslotWidthA !== undefined ? c(prev.tslotWidthA) : undefined,
    tslotPocketWidthB: prev.tslotPocketWidthB !== undefined ? c(prev.tslotPocketWidthB) : undefined,
    tslotLandHeightC: prev.tslotLandHeightC !== undefined ? c(prev.tslotLandHeightC) : undefined,
    tslotTotalDepthH: prev.tslotTotalDepthH !== undefined ? c(prev.tslotTotalDepthH) : undefined,
    tslotStudDia: prev.tslotStudDia !== undefined ? c(prev.tslotStudDia) : undefined,
    tslotReachArmA: prev.tslotReachArmA !== undefined ? c(prev.tslotReachArmA) : undefined,
    tslotHeelArmB: prev.tslotHeelArmB !== undefined ? c(prev.tslotHeelArmB) : undefined,
    tslotBodyLength: prev.tslotBodyLength !== undefined ? c(prev.tslotBodyLength) : undefined,
    tslotBodyWidth: prev.tslotBodyWidth !== undefined ? c(prev.tslotBodyWidth) : undefined,
    tslotWorkpieceHeight:
      prev.tslotWorkpieceHeight !== undefined ? c(prev.tslotWorkpieceHeight) : undefined,
  };
}

export function calculateToolMaking(
  input: ToolMakingInput,
  unit: UnitSystem
): ToolMakingResult {
  const toMm = unit === 'in' ? 25.4 : 1;
  const fromMm = unit === 'in' ? 1 / 25.4 : 1;
  const dec = unit === 'in' ? 3 : 2;
  const rnd = (val: number, d = dec) => Number(val.toFixed(d));
  const fmtDim = (mmVal: number, decimals = unit === 'in' ? 3 : 1) =>
    `${(mmVal * fromMm).toFixed(decimals)}${unit}`;

  const W_mm = Math.max(24, input.cartridgeWidth * toMm);
  const D_mm = Math.max(12, input.cartridgeDepth * toMm);
  const H_mm = Math.max(28, input.cartridgeHeight * toMm);
  const biteW_mm = Math.min(W_mm - 4, Math.max(10, input.jawBiteWidth * toMm));
  const biteD_mm = Math.min(D_mm, Math.max(10, input.jawBiteDepth * toMm));
  const thetaDeg = Math.min(38, Math.max(18, input.wedgeRampAngleDeg));
  const thetaRad = (thetaDeg * Math.PI) / 180;
  const stroke_mm = Math.max(0.5, input.verticalStroke * toMm);
  const sheetT_mm = Math.max(0.4, input.targetSheetThickness * toMm);
  const gap_mm = Math.max(0.25, input.partingGap * toMm);
  const pitch_mm = Math.max(0.6, input.serrationPitch * toMm);
  const toothD_mm = Math.max(0.15, input.serrationDepth * toMm);
  const pinDia_mm = Math.max(4, input.drivePinDia * toMm);
  const springDia_mm = Math.max(3, input.springPocketDia * toMm);

  const jawMat = JAW_MATERIAL_SPECS[input.materialId];
  const housingMat = JAW_MATERIAL_SPECS[input.housingMaterialId];

  // Shared solid die block geometry helpers
  const solidDieHeightMm = H_mm * 0.47;
  const guidePinDiaMm = Math.max(4.0, Math.min(6.0, W_mm * 0.13));

  // Joggle geometry
  const joggleDepthMm = Math.max(0.5, input.joggleOffsetDepth * toMm);
  const joggleRampMm = Math.max(2.0, input.joggleRampLength * toMm);
  const joggleLapMm = Math.max(6.0, Math.min(W_mm - joggleRampMm - 6, input.joggleLapWidth * toMm));
  const joggleRadMm = Math.max(0.4, input.joggleEdgeRadius * toMm);
  const joggleHorizontalClearanceMm = sheetT_mm + 0.15;
  const joggleTransitionAngleDeg =
    (Math.atan2(joggleDepthMm, joggleRampMm) * 180) / Math.PI;
  const joggleArcAllowanceMm =
    Math.hypot(joggleRampMm, joggleDepthMm) - joggleRampMm;

  // Bead forming geometry
  const beadW_mm = Math.max(4.0, Math.min(W_mm - 12, input.beadWidth * toMm));
  const beadD_mm = Math.max(1.0, input.beadDepth * toMm);
  const beadCornerR_mm = Math.max(0.5, input.beadCornerRadius * toMm);
  const beadLeadR_mm = Math.max(0.5, input.beadLeadCrownRadius * toMm);
  const beadClearancePerSideMm = sheetT_mm + 0.14;
  const beadFemaleWidthMm = beadW_mm + 2 * beadClearancePerSideMm;
  const beadFemaleDepthMm = beadD_mm + 0.25;
  // Draw arc vs chord strain across bead
  const beadProfileLengthMm =
    input.beadProfileType === 'round-rib'
      ? Math.PI * Math.sqrt(((beadW_mm * 0.5) ** 2 + beadD_mm ** 2) * 0.5)
      : beadW_mm - 2 * beadD_mm * 0.35 + 2 * Math.hypot(beadD_mm * 0.45, beadD_mm);
  const beadDrawStrainPct = Math.max(
    0,
    ((beadProfileLengthMm - beadFemaleWidthMm) / Math.max(4, beadFemaleWidthMm)) * 100
  );

  // =========================================================================
  // BRANCH 0: BROACHING & SHIM PASS GUIDE (SQUARE / HEX / KEYWAY)
  // =========================================================================
  if (input.toolId === 'broaching-guide') {
    const warnings: string[] = [];
    const bType = input.broachType ?? 'square-hole';
    const flatMm = Math.max(3.0, (input.broachFlatSize ?? (unit === 'in' ? 0.5 : 12.7)) * toMm);
    const pilotMode = input.squarePilotMode ?? 'commercial-relieved';
    const manualPilotMm =
      (input.broachPilotOverride ?? 0) > 0 ? (input.broachPilotOverride ?? 0) * toMm : 0;
    const boreMm = Math.max(5.0, (input.broachBoreDia ?? (unit === 'in' ? 1.0 : 25.4)) * toMm);
    const keyWidthMm = Math.max(2.0, (input.broachKeyWidth ?? (unit === 'in' ? 0.25 : 6.0)) * toMm);
    const keyDepthMm = Math.max(0.8, (input.broachKeyDepth ?? (unit === 'in' ? 0.125 : 2.8)) * toMm);
    const bossLenMm = Math.max(4.0, (input.broachBossLength ?? (unit === 'in' ? 1.0 : 25.0)) * toMm);
    const hubOdMm = Math.max(10.0, (input.broachHubOD ?? (unit === 'in' ? 1.75 : 42.0)) * toMm);
    const shimThickMm = Math.max(0.25, (input.broachShimThickness ?? (unit === 'in' ? 0.04 : 1.0)) * toMm);
    const pitchMm = Math.max(2.5, (input.broachToothPitch ?? (unit === 'in' ? 0.25 : 6.5)) * toMm);
    const risePerToothMm = Math.max(0.015, (input.broachRisePerTooth ?? (unit === 'in' ? 0.002 : 0.05)) * toMm);
    const alloySpec = BROACH_WORKPIECE_SPECS[input.broachWorkAlloy ?? 'mild-steel'];

    const activeTeeth = Math.max(2, Math.floor(bossLenMm / pitchMm));
    if (bossLenMm < pitchMm * 2) {
      warnings.push(
        `Part thickness (${fmtDim(bossLenMm, 1)}) engages fewer than 2 broach teeth at ${fmtDim(pitchMm, 1)} pitch; stack two parts or brace against a sacrificial backing collar to avoid tooth chatter.`
      );
    }

    let diagonalMm = flatMm * Math.SQRT2;
    let recPilotMm = flatMm;
    let cornerCutDepthMm = 0;
    let leadChamferMm = 0;
    let minHubWallMm = 0;
    let sagittaMm = 0;
    let caliperFinalMm = 0;
    let bushingLabel = '';
    const passes: BroachPassStep[] = [];

    if (bType === 'square-hole') {
      diagonalMm = flatMm * Math.SQRT2;
      const autoPilotMm =
        pilotMode === 'precision-full-flat'
          ? flatMm + Math.min(0.18, Math.max(0.06, flatMm * 0.008))
          : flatMm * 1.032; // Classic Hassay Savage / DuMont commercial ~3% oversized pilot
      recPilotMm = manualPilotMm > 0 ? manualPilotMm : autoPilotMm;
      cornerCutDepthMm = Math.max(0, (diagonalMm - recPilotMm) * 0.5);
      leadChamferMm = diagonalMm + 0.8;
      minHubWallMm = (hubOdMm - diagonalMm) * 0.5;
      bushingLabel = `Piloted to Ø${fmtDim(recPilotMm, 2)} bore`;

      if (recPilotMm < flatMm - 0.01) {
        warnings.push(
          `Pilot drill (${fmtDim(recPilotMm, 2)}) is smaller than the square A/F flat size (${fmtDim(flatMm, 2)}). Broach will cut all 4 full flat walls at once — expect extreme press load and galling.`
        );
      }
      if (recPilotMm >= diagonalMm - 0.3) {
        warnings.push(
          `Pilot drill (${fmtDim(recPilotMm, 2)}) approaches corner diagonal (${fmtDim(diagonalMm, 2)}); corner engagement may be too shallow for drive torque.`
        );
      }
      if (minHubWallMm < flatMm * 0.25) {
        warnings.push(
          `Remaining hub wall at square corners is thin (${fmtDim(minHubWallMm, 2)}). Increase hub OD to ≥ ${fmtDim(diagonalMm + flatMm * 0.6, 1)} to prevent splitting.`
        );
      }

      // Shim / Multi-Pass progression (Base Pass + Shim Step Schedule for stepped corner broaching or adjustable shimmed pass)
      const baseCutMm = Math.min(cornerCutDepthMm, Math.max(shimThickMm, cornerCutDepthMm * 0.45));
      const remainingCornerMm = Math.max(0, cornerCutDepthMm - baseCutMm);
      const shimStepsCount =
        remainingCornerMm > 0.05 ? Math.ceil(remainingCornerMm / shimThickMm) : 0;
      const totalPasses = 1 + shimStepsCount;

      let cumDepth = 0;
      let cumShim = 0;
      for (let p = 1; p <= totalPasses; p++) {
        const isFirst = p === 1;
        const cutThis = isFirst
          ? baseCutMm
          : p === totalPasses
            ? Math.max(0.05, cornerCutDepthMm - cumDepth)
            : Math.min(shimThickMm, cornerCutDepthMm - cumDepth);
        const shimAdd = isFirst ? 0 : cutThis;
        cumShim += shimAdd;
        cumDepth += cutThis;

        // Cutting perimeter: 4 corners * average chord engaged * activeTeeth
        const cornerArcWidth = Math.max(0.8, 2 * Math.sqrt(Math.max(0.1, recPilotMm * cumDepth)) * 0.55);
        const forceKN =
          0.001 * (4 * cornerArcWidth * risePerToothMm * activeTeeth * alloySpec.shearMPa * 1.25);
        const calCheck = recPilotMm + 2 * cumDepth;

        passes.push({
          passNumber: p,
          label: isFirst ? 'Pass 1 (Pilot Alignment / Initial Cut)' : `Pass ${p} (+Shim Step)`,
          shimAdded: rnd(shimAdd * fromMm, dec),
          cumulativeShim: rnd(cumShim * fromMm, dec),
          cutDepthThisPass: rnd(cutThis * fromMm, dec),
          cumulativeDepth: rnd(cumDepth * fromMm, dec),
          caliperCheckDim: rnd(calCheck * fromMm, dec),
          passForceKN: Number(forceKN.toFixed(1)),
          passForceTons: Number((forceKN * 0.1124).toFixed(2)),
          shimStackLabel:
            isFirst
              ? 'No Shim (0)'
              : `${(cumShim * fromMm).toFixed(dec)} ${unit}`,
        });
      }
      caliperFinalMm = diagonalMm;
    } else if (bType === 'hex-hole') {
      diagonalMm = flatMm * (2 / Math.sqrt(3)); // 1.1547 * A/F
      const autoPilotMm =
        pilotMode === 'precision-full-flat'
          ? flatMm + 0.08
          : flatMm * 1.022;
      recPilotMm = manualPilotMm > 0 ? manualPilotMm : autoPilotMm;
      cornerCutDepthMm = Math.max(0, (diagonalMm - recPilotMm) * 0.5);
      leadChamferMm = diagonalMm + 0.6;
      minHubWallMm = (hubOdMm - diagonalMm) * 0.5;
      bushingLabel = `Piloted to Ø${fmtDim(recPilotMm, 2)} bore`;

      if (recPilotMm < flatMm - 0.01) {
        warnings.push(
          `Pilot drill (${fmtDim(recPilotMm, 2)}) is smaller than hex A/F (${fmtDim(flatMm, 2)}); broach will bind.`
        );
      }

      const baseCutMm = Math.min(cornerCutDepthMm, Math.max(shimThickMm * 0.8, cornerCutDepthMm * 0.5));
      const remMm = Math.max(0, cornerCutDepthMm - baseCutMm);
      const steps = remMm > 0.05 ? Math.ceil(remMm / shimThickMm) : 0;
      const totalPasses = 1 + steps;
      let cumD = 0;
      let cumShim = 0;
      for (let p = 1; p <= totalPasses; p++) {
        const isFirst = p === 1;
        const cutThis = isFirst
          ? baseCutMm
          : p === totalPasses
            ? Math.max(0.05, cornerCutDepthMm - cumD)
            : Math.min(shimThickMm, cornerCutDepthMm - cumD);
        const shimAdd = isFirst ? 0 : cutThis;
        cumShim += shimAdd;
        cumD += cutThis;
        const forceKN =
          0.001 * (6 * (flatMm * 0.28) * risePerToothMm * activeTeeth * alloySpec.shearMPa * 1.2);
        passes.push({
          passNumber: p,
          label: isFirst ? 'Pass 1 (Initial Hex Lead)' : `Pass ${p} (+Shim Step)`,
          shimAdded: rnd(shimAdd * fromMm, dec),
          cumulativeShim: rnd(cumShim * fromMm, dec),
          cutDepthThisPass: rnd(cutThis * fromMm, dec),
          cumulativeDepth: rnd(cumD * fromMm, dec),
          caliperCheckDim: rnd((recPilotMm + 2 * cumD) * fromMm, dec),
          passForceKN: Number(forceKN.toFixed(1)),
          passForceTons: Number((forceKN * 0.1124).toFixed(2)),
          shimStackLabel: isFirst ? 'No Shim (0)' : `${(cumShim * fromMm).toFixed(dec)} ${unit}`,
        });
      }
      caliperFinalMm = diagonalMm;
    } else {
      // KEYWAY BROACH WITH SLOTTED BUSHING & SHIM STACK
      const radiusMm = boreMm * 0.5;
      const halfKey = Math.min(radiusMm - 0.2, keyWidthMm * 0.5);
      sagittaMm = radiusMm - Math.sqrt(Math.max(0, radiusMm * radiusMm - halfKey * halfKey));
      // Broach travels from bore side-corner (R - sagitta) up to crest + keyDepth (R + keyDepth)
      const totalBroachCutFromCornerMm = sagittaMm + keyDepthMm;
      caliperFinalMm = boreMm + keyDepthMm;
      diagonalMm = boreMm + keyDepthMm;
      recPilotMm = boreMm;
      cornerCutDepthMm = keyDepthMm;
      leadChamferMm = boreMm + 1.0;
      minHubWallMm = (hubOdMm - boreMm) * 0.5 - keyDepthMm;
      bushingLabel = `Slotted Bushing Ø${fmtDim(boreMm, 2)} × ${fmtDim(keyWidthMm, 2)} slot`;

      if (keyWidthMm >= boreMm * 0.45) {
        warnings.push(
          `Keyway width (${fmtDim(keyWidthMm, 2)}) exceeds 45% of bore Ø (${fmtDim(boreMm, 1)}); verify standard DIN/ANSI key selection.`
        );
      }
      if (minHubWallMm < keyDepthMm * 1.5) {
        warnings.push(
          `Remaining hub wall above keyway roof is thin (${fmtDim(minHubWallMm, 2)}); increase hub OD to avoid radial fracture under torque.`
        );
      }

      // Base tooth stroke capacity (~1.35 mm standard push broach first pass, scaled by broach size)
      const firstPassCutMm = Math.min(totalBroachCutFromCornerMm, Math.max(1.0, keyWidthMm * 0.28));
      const remainingKeyCutMm = Math.max(0, totalBroachCutFromCornerMm - firstPassCutMm);
      const shimSteps =
        remainingKeyCutMm > 0.04 ? Math.ceil(remainingKeyCutMm / shimThickMm) : 0;
      const totalPasses = 1 + shimSteps;

      let cumDepthFromCorner = 0;
      let cumShim = 0;
      for (let p = 1; p <= totalPasses; p++) {
        const isFirst = p === 1;
        const cutThis = isFirst
          ? firstPassCutMm
          : p === totalPasses
            ? Math.max(0.05, totalBroachCutFromCornerMm - cumDepthFromCorner)
            : Math.min(shimThickMm, totalBroachCutFromCornerMm - cumDepthFromCorner);
        const shimAdd = isFirst ? 0 : cutThis;
        cumShim += shimAdd;
        cumDepthFromCorner += cutThis;

        // Opposite bore wall to keyway roof caliper check:
        // At cumDepthFromCorner above side corner: M = (D - sagitta) + cumDepthFromCorner
        const calM = boreMm - sagittaMm + cumDepthFromCorner;
        const forceKN =
          0.001 * (keyWidthMm * risePerToothMm * activeTeeth * alloySpec.shearMPa * 1.3);

        passes.push({
          passNumber: p,
          label: isFirst ? 'Pass 1 (No Shim)' : `Pass ${p} (+${(shimAdd * fromMm).toFixed(dec)} ${unit} shim)`,
          shimAdded: rnd(shimAdd * fromMm, dec),
          cumulativeShim: rnd(cumShim * fromMm, dec),
          cutDepthThisPass: rnd(cutThis * fromMm, dec),
          cumulativeDepth: rnd(cumDepthFromCorner * fromMm, dec),
          caliperCheckDim: rnd(calM * fromMm, dec),
          passForceKN: Number(forceKN.toFixed(1)),
          passForceTons: Number((forceKN * 0.1124).toFixed(2)),
          shimStackLabel:
            isFirst ? 'No Shim (0)' : `Total ${(cumShim * fromMm).toFixed(dec)} ${unit}`,
        });
      }
    }

    const peakForceKN = passes.reduce((m, p) => Math.max(m, p.passForceKN), 0);
    const peakForceTons = Number((peakForceKN * 0.1124).toFixed(2));
    const metricBit = findNearestMetricDrill(recPilotMm);
    const fracBit = findNearestFractionalDrill(recPilotMm);

    const bom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName:
          bType === 'keyway'
            ? `Keyway Push Broach (${fmtDim(keyWidthMm, 2)} wide)`
            : bType === 'hex-hole'
              ? `Hex Push Broach (${fmtDim(flatMm, 2)} A/F)`
              : `Square Hole Push Broach (${fmtDim(flatMm, 2)} A/F)`,
        qty: 1,
        material: 'M2 / T15 HSS (63–65 HRC)',
        rawStockSize: `Boss Cut L = ${fmtDim(bossLenMm, 1)}`,
        finishedSize:
          bType === 'keyway'
            ? `${fmtDim(keyWidthMm, 2)} × ${fmtDim(keyDepthMm, 2)} depth`
            : `${fmtDim(flatMm, 2)} A/F (Diag ${fmtDim(diagonalMm, 2)})`,
        toleranceSpec: 'H7 / ±0.02 mm profile',
        notes: 'Check teeth clean of chips before each stroke; press strictly plumb.',
      },
      {
        itemNo: 2,
        partName:
          bType === 'keyway'
            ? `Slotted Guide Bushing (${fmtDim(boreMm, 2)} Bore)`
            : `Pilot Guide Collar / Drill (${metricBit})`,
        qty: 1,
        material: '4140 / Case-Hardened Tool Steel',
        rawStockSize: `OD ${fmtDim(hubOdMm, 1)} × L ${fmtDim(bossLenMm, 1)}`,
        finishedSize: `Pilot Ø${fmtDim(recPilotMm, 2)} (${fracBit})`,
        toleranceSpec: `Lead chamfer Ø${fmtDim(leadChamferMm, 1)} × 45°`,
        notes: 'Ream or precision-drill pilot square to press bed.',
      },
      {
        itemNo: 3,
        partName: `Hardened Shim Pack (${fmtDim(shimThickMm, 2)} steps)`,
        qty: Math.max(1, passes.length - 1),
        material: 'Blue Tempered Spring Steel (1095)',
        rawStockSize: `Thickness ${fmtDim(shimThickMm, 2)} per shim`,
        finishedSize: `Max Stack ${passes[passes.length - 1]?.shimStackLabel ?? '0'}`,
        toleranceSpec: '±0.01 mm ground flatness',
        notes:
          bType === 'keyway'
            ? 'Slide shims behind broach back inside bushing slot between passes.'
            : 'Used for stepped corner-broach passes or height adjustment.',
      },
      {
        itemNo: 4,
        partName: 'Sulfurized EP Broaching Cutting Oil',
        qty: 1,
        material: 'Heavy Threading / Broaching Oil',
        rawStockSize: 'Flood tooth gullets each pass',
        finishedSize: `${alloySpec.label}`,
        toleranceSpec: `Peak ${peakForceKN} kN (${peakForceTons} Tons)`,
        notes: alloySpec.speedNote,
      },
    ];

    const machiningOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: `Drill & Ream Pilot Bore (${metricBit} / ${fracBit})`,
        machine: 'Lathe / Vertical Mill / Drill Press',
        workholding: 'Collet chuck or precision vise on parallels',
        datumAndTolerance: `Ø${fmtDim(recPilotMm, 2)} (+0.03 / -0.00 mm) · Lead chamfer Ø${fmtDim(leadChamferMm, 1)}`,
        instruction:
          bType === 'keyway'
            ? `Bore or ream hub ID cleanly to Ø${fmtDim(boreMm, 2)} and break the top entry corner with a light 45° chamfer.`
            : `Spot and drill pilot hole to Ø${fmtDim(recPilotMm, 2)} (${metricBit} or ${fracBit}), then cut a 45° entry chamfer slightly larger than corner diagonal Ø${fmtDim(leadChamferMm, 1)} so the broach starts square without chip tearing.`,
      },
      {
        opNumber: 'OP 20',
        operation: 'Set Up Bushing & Plumb Alignment on Arbor Press',
        machine: 'Arbor Press or Hydraulic Shop Press',
        workholding: 'Parallel press plate with drop-through clearance hole',
        datumAndTolerance: `Arbor ram square within 0.05 mm over broach length`,
        instruction: `Ensure the press bed opening cleanly clears the exit of the ${bType === 'keyway' ? 'keyway broach + bushing' : 'broach diagonal ' + fmtDim(diagonalMm, 1)}. Place a brass/aluminum catch tray below.`,
      },
      {
        opNumber: 'OP 30',
        operation: `Pass 1 — Initial Cut (No Shim) & Flood Lube`,
        machine: 'Arbor Press',
        workholding: 'Flood tooth gullets with heavy cutting oil',
        datumAndTolerance: `Pass 1 load ≈ ${passes[0]?.passForceKN ?? 0} kN (${passes[0]?.passForceTons ?? 0} Tons)`,
        instruction: `Push broach smoothly through the ${fmtDim(bossLenMm, 1)} bore in one steady stroke without stopping mid-cut. Wipe all chips from gullets after exit.`,
      },
      {
        opNumber: 'OP 40',
        operation: `Incremental Shim Passes (${Math.max(0, passes.length - 1)} stepped pass${passes.length - 1 === 1 ? '' : 'es'})`,
        machine: 'Arbor Press + Ground Shim Pack',
        workholding: `Step size ${fmtDim(shimThickMm, 2)} per pass`,
        datumAndTolerance: `Final Target Check: ${rnd(caliperFinalMm * fromMm, dec)} ${unit}`,
        instruction:
          passes.length > 1
            ? `Insert ${fmtDim(shimThickMm, 2)} shim(s) between each subsequent pass up to total stack ${passes[passes.length - 1].shimStackLabel}. Check caliper dimension ${rnd(caliperFinalMm * fromMm, dec)} ${unit} after final pass.`
            : `Single full-form stroke reaches target dimension ${rnd(caliperFinalMm * fromMm, dec)} ${unit}.`,
      },
      {
        opNumber: 'OP 50',
        operation: 'Deburr Exit Face & Gauge Fit',
        machine: 'Bench / Pin & Key Gauge',
        workholding: 'Hand deburr / file',
        datumAndTolerance: `${bType === 'keyway' ? `Bore-to-Roof M = ${rnd((boreMm + keyDepthMm) * fromMm, dec)} ${unit}` : `A/F = ${fmtDim(flatMm, 2)} · Diag = ${fmtDim(diagonalMm, 2)}`}`,
        instruction: `Lightly stone/chamfer the exit burr on the bottom face and verify snug sliding fit with the mating shaft key or square bar.`,
      },
    ];

    return {
      toolId: input.toolId,
      cartridgeCount: 1,
      totalSlidingBlocks: 0,
      housingBlockWidth: rnd(hubOdMm * fromMm),
      housingBlockHeight: rnd(bossLenMm * fromMm),
      housingBlockDepth: rnd(hubOdMm * fromMm),
      jawHalfWidth: rnd(flatMm * fromMm),
      jawHalfHeight: rnd(bossLenMm * fromMm),
      jawHalfDepth: rnd(recPilotMm * fromMm),
      wedgeRampRun: 0,
      wedgeRampRise: 0,
      wedgeSlopeRatio: 0,
      mechanicalAdvantage: 1,
      horizontalSlidePerStroke: 0,
      recommendedRamForceKN: peakForceKN,
      recommendedRamForceTons: peakForceTons,
      effectiveJawClampKN: peakForceKN,
      serrationToothCountPerHalf: activeTeeth,
      springWireDia: 0,
      springFreeLength: 0,
      springSolidLength: 0,
      springCompressionTravel: 0,
      springBindClearance: 0,
      slidingFitClearance: bushingLabel,
      pinFitSpec: `Pilot ${metricBit}`,
      joggleHorizontalClearance: 0,
      joggleTransitionAngleDeg: 0,
      joggleArcAllowance: 0,
      beadFemaleWidth: 0,
      beadFemaleDepth: 0,
      beadDrawStrainPct: 0,
      beadGuidePinDia: 0,
      broachSummary: {
        broachType: bType,
        flatSize: rnd(flatMm * fromMm, dec),
        diagonalSize: rnd(diagonalMm * fromMm, dec),
        recommendedPilotDia: rnd(recPilotMm * fromMm, dec),
        nearestMetricDrill: metricBit,
        nearestFractionalDrill: fracBit,
        cornerCutDepth: rnd(cornerCutDepthMm * fromMm, dec),
        leadChamferDia: rnd(leadChamferMm * fromMm, dec),
        minHubWallAtCorner: rnd(minHubWallMm * fromMm, dec),
        chordSagittaDrop: rnd(sagittaMm * fromMm, dec),
        caliperBoreToKeyRoof: rnd((boreMm + keyDepthMm) * fromMm, dec),
        activeTeethEngaged: activeTeeth,
        totalPasses: passes.length,
        recommendedBaseCutPerPass: rnd((passes[0]?.cutDepthThisPass ?? 0), dec),
        peakArborForceKN: peakForceKN,
        peakArborForceTons: peakForceTons,
        bushingSizeLabel: bushingLabel,
        passes,
      },
      totalFinishedMassKg: Number(
        ((((Math.PI * (hubOdMm * 0.5) ** 2 - Math.PI * (recPilotMm * 0.5) ** 2) * bossLenMm) / 1e9) * 7850).toFixed(3)
      ),
      totalRawStockMassKg: Number(
        (((Math.PI * (hubOdMm * 0.5) ** 2 * bossLenMm) / 1e9) * 7850).toFixed(3)
      ),
      heatTreatJaw: {
        alloyName: 'M2 / T15 High Speed Steel (Broach)',
        targetHrc: '63–65 HRC',
        preheatC: 'Commercial pre-ground HSS',
        austenitizeC: 'N/A (supplied hardened)',
        quenchMedium: 'N/A',
        temperSchedule: 'Do not regrind gullet heat-affected zone dry',
        distortionNote: alloySpec.speedNote,
      },
      heatTreatHousing: housingMat.heatTreat,
      bom,
      machiningOps,
      warnings,
    };
  }

  // =========================================================================
  // BRANCH 0B: T-SLOT AWKWARD-WORK CLAMPS, TOE DOGS & T-NUTS
  // =========================================================================
  if (input.toolId === 't-slot-clamps') {
    const warnings: string[] = [];
    const clampStyle: TSlotClampStyle = input.tslotClampStyle ?? 'swivel-toe-dog';
    const stdId: TSlotTableStandard = input.tslotTableStandard ?? 'din650-14mm';
    const stdSpec = TSLOT_TABLE_STANDARDS[stdId] ?? TSLOT_TABLE_STANDARDS['din650-14mm'];

    const slotAMm = Math.max(6, (input.tslotWidthA ?? stdSpec.throatAMm * fromMm) * toMm);
    const slotBMm = Math.max(slotAMm + 3, (input.tslotPocketWidthB ?? stdSpec.pocketBMm * fromMm) * toMm);
    const slotCMm = Math.max(4, (input.tslotLandHeightC ?? stdSpec.landCMm * fromMm) * toMm);
    const slotHMm = Math.max(slotCMm + 5, (input.tslotTotalDepthH ?? stdSpec.depthHMm * fromMm) * toMm);
    const studDiaMm = Math.max(5, (input.tslotStudDia ?? stdSpec.studDiaMm * fromMm) * toMm);

    const reachAMm = Math.max(10, (input.tslotReachArmA ?? 24 * fromMm) * toMm);
    const heelBMm = Math.max(12, (input.tslotHeelArmB ?? 38 * fromMm) * toMm);
    const bodyLenMm = Math.max(reachAMm + heelBMm + 14, (input.tslotBodyLength ?? 82 * fromMm) * toMm);
    const bodyWidthMm = Math.max(slotAMm + 10, (input.tslotBodyWidth ?? 28 * fromMm) * toMm);
    const workHeightMm = Math.max(8, (input.tslotWorkpieceHeight ?? 24 * fromMm) * toMm);
    const workShape: TSlotWorkpieceShape = input.tslotWorkpieceShape ?? 'tapered-wedge-casting';
    const workAlloy: TSlotWorkpieceAlloy = input.tslotWorkpieceAlloy ?? 'mild-steel';
    const workSpec = TSLOT_WORKPIECE_SPECS[workAlloy];

    const torqueNm = Math.max(10, input.tslotTorqueNm ?? stdSpec.defaultTorqueNm);
    const torqueFtLb = Number((torqueNm * 0.73756).toFixed(1));

    // Machined T-Nut sizing with real table shoulder & bed clearance
    const tnutNeckWidthMm = Math.max(4, slotAMm - 0.35);
    const tnutWingWidthMm = Math.max(slotAMm + 2, slotBMm - 0.8);
    const undercutHeightMm = Math.max(3, slotHMm - slotCMm);
    const tnutTotalHeightMm = Math.max(6, slotHMm - 1.0); // 1.0mm below table deck!
    const tnutWingHeightMm = Math.max(2.5, undercutHeightMm - 0.9);
    const tnutShoulderClearanceMm = Math.max(0.3, undercutHeightMm - tnutWingHeightMm);
    const tnutLengthMm = Math.max(22, Math.round(studDiaMm * 2.1));
    const minThreadEngagementMm = Math.max(studDiaMm * 1.15, tnutTotalHeightMm - 1.5);

    // Validation checks for T-Nut & Stud fitment
    if (studDiaMm >= tnutNeckWidthMm - 0.8) {
      warnings.push(
        `Stud Ø${fmtDim(studDiaMm, 2)} leaves thin thread wall in ${fmtDim(tnutNeckWidthMm, 2)} T-nut neck. Drop one thread size (e.g. M10 in 12mm slot) or check neck shear.`
      );
    }
    if (reachAMm > heelBMm * 1.15 && clampStyle === 'articulating-v-strap') {
      warnings.push(
        `Front reach arm A (${fmtDim(reachAMm, 1)}) exceeds rear heel B (${fmtDim(heelBMm, 1)}), dropping mechanical leverage below 47%. Move T-nut closer to the workpiece!`
      );
    }

    // Torque -> Stud Axial Preload: T = K * d * F (K = 0.18 lightly oiled blackened stud)
    const nutFactorK = 0.18;
    const studAxialTensionKN = Math.min(
      85,
      Math.max(2.5, torqueNm / (nutFactorK * (studDiaMm / 1000)) / 1000)
    );

    // Clamp-Style Force Transfer Physics
    let downwardToeAngleDeg = 7.0;
    let leverageRatio = 0.61;
    let noseClampForceKN = 0;
    let horizontalEdgeBiteKN = 0;
    let verticalPulldownForceKN = 0;

    if (clampStyle === 'swivel-toe-dog') {
      downwardToeAngleDeg = 7.5;
      const rampAngleRad = (18 * Math.PI) / 180;
      leverageRatio = Number((1 / Math.tan(rampAngleRad) * 0.42).toFixed(2)); // ~1.29x wedge edge gain
      horizontalEdgeBiteKN = studAxialTensionKN * leverageRatio * 0.78;
      verticalPulldownForceKN =
        horizontalEdgeBiteKN * Math.sin((downwardToeAngleDeg * Math.PI) / 180) +
        studAxialTensionKN * 0.25;
      noseClampForceKN = Math.hypot(horizontalEdgeBiteKN, verticalPulldownForceKN);
    } else if (clampStyle === 'eccentric-cam-edge') {
      downwardToeAngleDeg = 5.0;
      leverageRatio = 1.45; // 1.4mm cam lobe rise over 120deg hex turn
      const camRadialKN = Math.min(studAxialTensionKN * 1.45, (torqueNm / 0.011) * 0.34 / 1000);
      horizontalEdgeBiteKN = camRadialKN;
      verticalPulldownForceKN = camRadialKN * Math.sin((downwardToeAngleDeg * Math.PI) / 180) + 0.6;
      noseClampForceKN = Math.hypot(horizontalEdgeBiteKN, verticalPulldownForceKN);
    } else if (clampStyle === 'articulating-v-strap') {
      downwardToeAngleDeg = 3.5;
      leverageRatio = Number((heelBMm / (reachAMm + heelBMm)).toFixed(2));
      noseClampForceKN = studAxialTensionKN * leverageRatio;
      verticalPulldownForceKN = noseClampForceKN * 0.94;
      horizontalEdgeBiteKN = noseClampForceKN * 0.36;
    } else {
      // step-finger-wedge
      downwardToeAngleDeg = 6.0;
      leverageRatio = 1.55; // 30° cone screw spreading split serrated side jaws
      horizontalEdgeBiteKN = studAxialTensionKN * leverageRatio * 0.55;
      verticalPulldownForceKN =
        horizontalEdgeBiteKN * Math.sin((downwardToeAngleDeg * Math.PI) / 180) + 0.4;
      noseClampForceKN = Math.hypot(horizontalEdgeBiteKN, verticalPulldownForceKN);
    }

    const safeCuttingResistanceKN =
      horizontalEdgeBiteKN * 0.72 + verticalPulldownForceKN * workSpec.frictionCoeff;
    const referenceMillCutKN = 3.2; // typical manual Bridgeport roughing endmill cut load
    const safetyFactorVsCut = Number((safeCuttingResistanceKN / referenceMillCutKN).toFixed(2));

    if (safetyFactorVsCut < 1.5) {
      warnings.push(
        `Lateral cut resistance (${safeCuttingResistanceKN.toFixed(1)} kN) gives low safety margin (${safetyFactorVsCut}×) for roughing cuts. Increase torque, pair two clamps, or butt part against a solid T-slot stop block.`
      );
    }
    if (workShape === 'round-tube-bar' && clampStyle === 'step-finger-wedge') {
      warnings.push(
        `Flat split wedge jaws make only two tangent point contacts on round tube — switch to Articulating V-Jaw Strap or cut a 120° V-notch into the wedge jaw faces.`
      );
    }

    const bodyThickMm = Math.max(18, Math.round(studDiaMm * 1.75));
    const clampMassKg = Number(
      (((bodyLenMm * bodyWidthMm * bodyThickMm * 0.72) / 1e9) * 7850).toFixed(3)
    );
    const tnutMassKg = Number(
      (((tnutLengthMm * tnutWingWidthMm * tnutTotalHeightMm * 0.65) / 1e9) * 7850).toFixed(3)
    );

    const antiLiftNote =
      clampStyle === 'articulating-v-strap'
        ? `Keep strap level or heel ≤ ${fmtDim(1.5, 1)} higher than nose (Step Heel H = ${fmtDim(workHeightMm, 1)}); never clamp uphill.`
        : `${downwardToeAngleDeg.toFixed(1)}° downward-canted serrations convert horizontal bite (${horizontalEdgeBiteKN.toFixed(1)} kN) into ${verticalPulldownForceKN.toFixed(1)} kN pull-down against parallels.`;

    const bom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName:
          clampStyle === 'swivel-toe-dog'
            ? 'Slotted Toe Clamp Body (18° Wedge Ramp)'
            : clampStyle === 'eccentric-cam-edge'
              ? 'T-Slot Eccentric Cam Riser Base'
              : clampStyle === 'articulating-v-strap'
                ? 'Gooseneck Slotted Strap Beam'
                : 'Split Wedge Clamp Body (30° Cone Bore)',
        qty: 1,
        material: housingMat.shortLabel,
        rawStockSize: `${fmtDim(bodyLenMm + 4, 0)} × ${fmtDim(bodyWidthMm + 3, 0)} × ${fmtDim(bodyThickMm + 3, 0)}`,
        finishedSize: `${fmtDim(bodyLenMm, 1)} × ${fmtDim(bodyWidthMm, 1)} × ${fmtDim(bodyThickMm, 1)}`,
        toleranceSpec: `Slot ${fmtDim(studDiaMm + 1.0, 2)} wide`,
        notes: 'Black oxide or Q&T to 42–46 HRC for shock & thread toughness.',
      },
      {
        itemNo: 2,
        partName:
          clampStyle === 'swivel-toe-dog'
            ? '7° Serrated Swivel Toe Jaw + Brass Pivot'
            : clampStyle === 'eccentric-cam-edge'
              ? 'Offset Hex Eccentric Cam Puck (1.4mm Throw)'
              : clampStyle === 'articulating-v-strap'
                ? 'Self-Aligning 120° V-Nose Rocker Pad'
                : 'Twin Outward-Biting Serrated Wedge Fingers',
        qty: clampStyle === 'step-finger-wedge' ? 2 : 1,
        material: jawMat.shortLabel,
        rawStockSize: `${fmtDim(bodyWidthMm + 4, 0)} × ${fmtDim(bodyWidthMm * 0.9, 0)} × ${fmtDim(18, 0)}`,
        finishedSize: `Matches ${fmtDim(bodyWidthMm, 1)} width`,
        toleranceSpec: `${downwardToeAngleDeg}° face / 0.05 mm pivot fit`,
        notes: `Hardened to ${jawMat.heatTreat.targetHrc}; add brass shim pad for aluminum.`,
      },
      {
        itemNo: 3,
        partName: `Machined T-Nut (${stdSpec.threadLabel})`,
        qty: 2,
        material: '4140 Chromoly (Q&T 42–46 HRC)',
        rawStockSize: `${fmtDim(tnutLengthMm + 4, 0)} × ${fmtDim(slotBMm + 2, 0)} × ${fmtDim(slotHMm + 2, 0)}`,
        finishedSize: `${fmtDim(tnutLengthMm, 1)}L × ${fmtDim(tnutWingWidthMm, 2)}W × ${fmtDim(tnutTotalHeightMm, 2)}H`,
        toleranceSpec: `Neck ${fmtDim(tnutNeckWidthMm, 2)} (-0.15 mm)`,
        notes: 'CRITICAL: Leave bottom 1.5 threads un-tapped/staked so stud cannot jack T-nut through cast-iron table!',
      },
      {
        itemNo: 4,
        partName:
          clampStyle === 'articulating-v-strap'
            ? 'Step-Block / Adjustable Heel Support'
            : 'Opposing Solid T-Slot Backstop Dog',
        qty: 1,
        material: '4140 / 1045 Steel',
        rawStockSize: `${fmtDim(42, 0)} × ${fmtDim(bodyWidthMm + 2, 0)} × ${fmtDim(workHeightMm + 4, 0)}`,
        finishedSize: `${fmtDim(workHeightMm, 1)} H`,
        toleranceSpec: 'Parallel within 0.03 mm',
        notes: 'Absorbs lateral cutter force so clamp only has to hold against fixed datum.',
      },
      {
        itemNo: 5,
        partName: `Class 10.9 / Grade 8 Clamp Stud, Spherical Washer & Flange Nut`,
        qty: 2,
        material: 'Alloy Steel (Black Oxide)',
        rawStockSize: `${stdSpec.threadLabel} × ${fmtDim(workHeightMm + bodyThickMm + slotHMm, 0)}L`,
        finishedSize: stdSpec.threadLabel,
        toleranceSpec: 'Min engagement ' + fmtDim(minThreadEngagementMm, 1),
        notes: 'Spherical washer pair eliminates stud bending on tilted straps.',
      },
    ];

    const machiningOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'Mill Matched Table T-Nuts to Undercut Clearances',
        machine: 'Vertical Mill + Side/Dovetail or T-Slot Cutter',
        workholding: 'Machinist vise on parallels',
        datumAndTolerance: `Neck ${fmtDim(tnutNeckWidthMm, 2)} · Total H ${fmtDim(tnutTotalHeightMm, 2)} (1.0mm under deck)`,
        instruction: `Square blank to ${fmtDim(tnutWingWidthMm, 2)} × ${fmtDim(tnutTotalHeightMm, 2)} × ${fmtDim(tnutLengthMm, 1)}. Step-mill shoulders leaving wing thickness ${fmtDim(tnutWingHeightMm, 2)} and neck ${fmtDim(tnutNeckWidthMm, 2)}. Drill & tap ${stdSpec.threadLabel}, leaving the bottom 1.5 threads incomplete/staked as a stud stop.`,
      },
      {
        opNumber: 'OP 20',
        operation: 'Machine Clamp Body, Clearance Slot & Angled Ramp',
        machine: 'Vertical Mill (Manual / CNC)',
        workholding: 'Precision vise + angle sine bar / tilt head',
        datumAndTolerance: `Slot ${fmtDim(studDiaMm + 1.0, 2)} wide × ${fmtDim(bodyLenMm, 1)}L`,
        instruction:
          clampStyle === 'eccentric-cam-edge'
            ? `Mill stepped T-slot locator key (${fmtDim(tnutNeckWidthMm, 2)}) on bottom of riser base. Bore counterbored off-center cam journal and broach/mill 17mm or 19mm external hex onto the eccentric cam puck (1.4mm radial offset).`
            : `Plunge and mill ${fmtDim(studDiaMm + 1.0, 2)} elongated T-bolt slot. Tilt head to ${downwardToeAngleDeg}° / 18° wedge angle to cut mating ramp and drill pivot dowel bore Ø${fmtDim(Math.max(5, studDiaMm * 0.5), 2)} H7.`,
      },
      {
        opNumber: 'OP 30',
        operation:
          clampStyle === 'articulating-v-strap'
            ? 'Cut 120° Self-Aligning V-Jaw Cradle & Rocker Radius'
            : 'Cut 7° Downward-Biting Jaw Serrations (45° Dovetail / V-Mill)',
        machine: 'Vertical Mill + 60° or 90° Double-Angle Cutter',
        workholding: 'Tilted sine vise at ' + downwardToeAngleDeg + '°',
        datumAndTolerance: `Pitch ${fmtDim(1.5, 2)} · Depth ${fmtDim(0.6, 2)}`,
        instruction:
          clampStyle === 'articulating-v-strap'
            ? `Mill 120° V-groove across the hardened swivel nose pad so round tubing & uneven castings seat at two crisp tangent lines, then machine spherical rocker seat under the pivot pin.`
            : `Tilt jaw block ${downwardToeAngleDeg}° and step-cut horizontal bite serrations so every tooth drives the workpiece downward onto parallels as the clamp tightens.`,
      },
      {
        opNumber: 'OP 40',
        operation: 'Heat Treat T-Nuts (42–46 HRC) & Jaw Faces (' + jawMat.heatTreat.targetHrc + ')',
        machine: 'Heat-Treat Kiln & Agitated Oil Quench',
        workholding: 'Wire basket / stainless foil',
        datumAndTolerance: `T-Nut 42–46 HRC (tough) · Jaw ${jawMat.heatTreat.targetHrc}`,
        instruction: `Austenitize and quench per ${jawMat.heatTreat.alloyName} schedule; temper immediately. Chase T-nut threads with a plug tap after temper (do not clear the bottom safety stop thread!).`,
      },
      {
        opNumber: 'OP 50',
        operation: 'Test Fit in Table Slot & Torque Verification',
        machine: 'Mill Table Inspection',
        workholding: 'Direct T-slot assembly',
        datumAndTolerance: `Zero rock · Tightens cleanly at ${torqueNm} Nm (${torqueFtLb} ft·lb)`,
        instruction: `Slide T-nut down the mill slot by hand to confirm smooth travel with no drag. Seat awkward workpiece against Opposing Backstop Dog and tighten to ${torqueNm} Nm to verify zero part lift.`,
      },
    ];

    return {
      toolId: input.toolId,
      cartridgeCount: 1,
      totalSlidingBlocks: clampStyle === 'step-finger-wedge' ? 2 : 1,
      housingBlockWidth: rnd(bodyLenMm * fromMm),
      housingBlockHeight: rnd(bodyThickMm * fromMm),
      housingBlockDepth: rnd(bodyWidthMm * fromMm),
      jawHalfWidth: rnd(tnutWingWidthMm * fromMm),
      jawHalfHeight: rnd(tnutTotalHeightMm * fromMm),
      jawHalfDepth: rnd(tnutLengthMm * fromMm),
      wedgeRampRun: rnd(reachAMm * fromMm),
      wedgeRampRise: rnd(heelBMm * fromMm),
      wedgeSlopeRatio: leverageRatio,
      mechanicalAdvantage: leverageRatio,
      horizontalSlidePerStroke: rnd(1.4 * fromMm),
      recommendedRamForceKN: Number(noseClampForceKN.toFixed(2)),
      recommendedRamForceTons: Number((noseClampForceKN * 0.1124).toFixed(2)),
      effectiveJawClampKN: Number(horizontalEdgeBiteKN.toFixed(2)),
      serrationToothCountPerHalf: 6,
      springWireDia: 0,
      springFreeLength: 0,
      springSolidLength: 0,
      springCompressionTravel: 0,
      springBindClearance: 0,
      slidingFitClearance: `Neck ${fmtDim(tnutNeckWidthMm, 2)} in ${fmtDim(slotAMm, 2)} slot`,
      pinFitSpec: `${stdSpec.threadLabel} · ${torqueNm} Nm`,
      joggleHorizontalClearance: 0,
      joggleTransitionAngleDeg: downwardToeAngleDeg,
      joggleArcAllowance: 0,
      beadFemaleWidth: 0,
      beadFemaleDepth: 0,
      beadDrawStrainPct: 0,
      beadGuidePinDia: 0,
      tslotSummary: {
        clampStyle,
        tableStandardLabel: stdSpec.label,
        slotThroatA: rnd(slotAMm * fromMm, dec),
        slotUndercutWidthB: rnd(slotBMm * fromMm, dec),
        slotLandHeightC: rnd(slotCMm * fromMm, dec),
        slotTotalDepthH: rnd(slotHMm * fromMm, dec),
        tnutNeckWidth: rnd(tnutNeckWidthMm * fromMm, dec),
        tnutWingWidth: rnd(tnutWingWidthMm * fromMm, dec),
        tnutWingHeight: rnd(tnutWingHeightMm * fromMm, dec),
        tnutTotalHeight: rnd(tnutTotalHeightMm * fromMm, dec),
        tnutLength: rnd(tnutLengthMm * fromMm, dec),
        tnutShoulderClearance: rnd(tnutShoulderClearanceMm * fromMm, dec),
        studThreadLabel: stdSpec.threadLabel,
        minThreadEngagement: rnd(minThreadEngagementMm * fromMm, dec),
        leverageRatio,
        studAxialTensionKN: Number(studAxialTensionKN.toFixed(1)),
        noseClampForceKN: Number(noseClampForceKN.toFixed(1)),
        horizontalEdgeBiteKN: Number(horizontalEdgeBiteKN.toFixed(1)),
        verticalPulldownForceKN: Number(verticalPulldownForceKN.toFixed(1)),
        downwardToeAngleDeg,
        recommendedTighteningTorqueNm: torqueNm,
        recommendedTighteningTorqueFtLb: torqueFtLb,
        safeCuttingResistanceKN: Number(safeCuttingResistanceKN.toFixed(1)),
        safetyFactorVsCut,
        recommendedStepHeelHeight: rnd(workHeightMm * fromMm, dec),
        antiLiftCheckNote: antiLiftNote,
        marProtectionNote: workSpec.marRiskNote,
      },
      totalFinishedMassKg: Number((clampMassKg + tnutMassKg * 2).toFixed(3)),
      totalRawStockMassKg: Number(((clampMassKg + tnutMassKg * 2) * 1.38).toFixed(3)),
      heatTreatJaw: jawMat.heatTreat,
      heatTreatHousing: JAW_MATERIAL_SPECS['chromoly-4140'].heatTreat,
      bom,
      machiningOps,
      warnings,
    };
  }

  // =========================================================================
  // BRANCH 1: JOGGLING DIES FOR SHRINKER / STRETCHER CARTRIDGE
  // =========================================================================
  if (input.toolId === 'joggling-dies') {
    const warnings: string[] = [];
    const joggleRamForceKN =
      0.001 * (D_mm * sheetT_mm * 420 * 2.2) +
      0.001 * (D_mm * joggleDepthMm * 180);
    const joggleRamForceTons = joggleRamForceKN * 0.1124;

    if (joggleTransitionAngleDeg > 48) {
      warnings.push(
        `Steep joggle ramp (${joggleTransitionAngleDeg.toFixed(1)}°) risks shearing or cracking ${fmtDim(sheetT_mm, 2)} sheet; increase ramp length to ≥ ${fmtDim(joggleDepthMm * 1.6, 1)}.`
      );
    }
    if (joggleRadMm < sheetT_mm * 0.9) {
      warnings.push(
        `Die step corner radius (${fmtDim(joggleRadMm, 2)}) is tighter than 0.9× sheet thickness; increase to ≥ ${fmtDim(sheetT_mm, 2)} to avoid crack lines.`
      );
    }
    if (joggleDepthMm < sheetT_mm * 0.85) {
      warnings.push(
        `Joggle depth (${fmtDim(joggleDepthMm, 2)}) is shallower than target sheet gauge (${fmtDim(sheetT_mm, 2)}), so mated lap panels won't sit completely flush.`
      );
    }
    if (W_mm < joggleLapMm + joggleRampMm + 12) {
      warnings.push(
        `Cartridge width (${fmtDim(W_mm)}) is tight for ${fmtDim(joggleLapMm)} lap + guide pin clearance; reduce lap width or choose the Heavy 48 mm cartridge.`
      );
    }

    const singleDieVolM3 = (W_mm * D_mm * solidDieHeightMm * 0.85) / 1e9;
    const totalFinishedMassKg = 2 * singleDieVolM3 * jawMat.densityKgM3;
    const totalRawStockMassKg =
      2 * (((W_mm + 4) * (D_mm + 4) * (solidDieHeightMm + 4)) / 1e9) * jawMat.densityKgM3;

    const bom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName: 'Upper Stepped Joggle Punch Die (Clevis Mounted)',
        qty: 1,
        material: jawMat.shortLabel,
        rawStockSize: `${fmtDim(W_mm + 4)} × ${fmtDim(D_mm + 4)} × ${fmtDim(solidDieHeightMm + 4)}`,
        finishedSize: `${fmtDim(W_mm)} × ${fmtDim(D_mm)} × ${fmtDim(solidDieHeightMm)}`,
        toleranceSpec: `Step ${fmtDim(joggleDepthMm, 2)} ±0.03 mm · R${fmtDim(joggleRadMm, 2)}`,
        notes:
          input.joggleStyle === 'curved-flange-walk'
            ? 'Relieved 1.5 mm nose crown front/back for walking curved door/arch flanges'
            : 'Full-width crisp step face for straight patch & sill lap joints',
      },
      {
        itemNo: 2,
        partName: 'Lower Mating Joggle Anvil Die (Clevis Mounted)',
        qty: 1,
        material: jawMat.shortLabel,
        rawStockSize: `${fmtDim(W_mm + 4)} × ${fmtDim(D_mm + 4)} × ${fmtDim(solidDieHeightMm + 4)}`,
        finishedSize: `${fmtDim(W_mm)} × ${fmtDim(D_mm)} × ${fmtDim(solidDieHeightMm)}`,
        toleranceSpec: `Step gap ${fmtDim(joggleHorizontalClearanceMm, 2)} (T + relief)`,
        notes: 'Offset step face matched to upper punch minus horizontal sheet clearance',
      },
      {
        itemNo: 3,
        partName: 'Hardened Alignment Guide Pin & Bronze Bushing Set',
        qty: 2,
        material: 'Hardened O1 Dowel + SAE 660 Bush',
        rawStockSize: `Ø${fmtDim(guidePinDiaMm, 2)} × ${fmtDim(solidDieHeightMm * 0.9, 1)}`,
        finishedSize: 'Press-fit lower die, slip-fit upper die',
        toleranceSpec: 'H7 / g6 anti-twist alignment',
        notes: 'Prevents die jaws rotating relative to each other on clevis pin',
      },
      {
        itemNo: 4,
        partName: 'Main Ram / Anvil Drive Pins (Shared Frame Pins)',
        qty: 2,
        material: '4140 / 12.9 Socket Shoulder Pin',
        rawStockSize: `Ø${fmtDim(pinDia_mm, 2)} × ${fmtDim(D_mm + 16, 1)}`,
        finishedSize: `Ø${fmtDim(pinDia_mm, 2)} clevis bore`,
        toleranceSpec: 'H7 slip-fit in cartridge tang',
        notes: 'Reuses existing shrinker/stretcher cartridge frame pins',
      },
    ];

    const machiningOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'Square Upper & Lower Die Blanks',
        machine: 'Bandsaw + Vertical Mill',
        workholding: 'Mill vise on ground parallels',
        datumAndTolerance: `Envelope ${fmtDim(W_mm)} × ${fmtDim(D_mm)} ±0.03 mm`,
        instruction: `Cut two matching blanks (${jawMat.shortLabel}) with +0.5 mm cleanup allowance and square all 6 faces.`,
      },
      {
        opNumber: 'OP 20',
        operation: 'Machine Frame Mounting Tangs & Cross-Pin Bores',
        machine: 'Vertical Mill / 3-Axis CNC',
        workholding: 'Mill vise against fixed stop',
        datumAndTolerance: `Ø${fmtDim(pinDia_mm, 2)} H7 bore centered on tang`,
        instruction: `Step-mill clevis fork tangs identically to your shrinker/stretcher housings so dies drop straight into the machine throat, then drill & ream Ø${fmtDim(pinDia_mm, 2)}.`,
      },
      {
        opNumber: 'OP 30',
        operation: 'Match-Ream Anti-Rotation Guide Pin Bores',
        machine: 'Vertical Mill',
        workholding: 'Clamp upper & lower dies face-to-face in vise',
        datumAndTolerance: `Ø${fmtDim(guidePinDiaMm, 2)} H7 coaxial within 0.015 mm`,
        instruction: `Stack both dies aligned, spot/drill/ream the rear corner Ø${fmtDim(guidePinDiaMm, 2)} alignment dowel bore through the lower die and into the upper die pocket.`,
      },
      {
        opNumber: 'OP 40',
        operation: `Mill ${fmtDim(joggleDepthMm, 2)} Step Profile & ${joggleTransitionAngleDeg.toFixed(0)}° Ramp`,
        machine: 'Vertical Mill + Corner-Rounding Endmill',
        workholding: 'Mill vise on parallels',
        datumAndTolerance: `Step height ${fmtDim(joggleDepthMm, 2)} ±0.02 mm · Ramp ${fmtDim(joggleRampMm, 1)}`,
        instruction: `Mill the ${fmtDim(joggleLapMm)} lap shelf ${fmtDim(joggleDepthMm, 2)} deep on both upper and lower faces, leaving ${fmtDim(joggleHorizontalClearanceMm, 2)} horizontal transition clearance. Blend step corners to R${fmtDim(joggleRadMm, 2)}.`,
      },
      {
        opNumber: 'OP 50',
        operation: 'Lead-In Relief & Heat Treatment',
        machine: 'Surface Grinder / Kiln + Oil Quench',
        workholding: 'Foil wrap or anti-scale coating',
        datumAndTolerance: `${jawMat.heatTreat.targetHrc} · polished step radii`,
        instruction: `${input.joggleStyle === 'curved-flange-walk' ? 'Crown front/back edges slightly to prevent witness marks while walking curved flanges. ' : ''}${jawMat.heatTreat.austenitizeC} → ${jawMat.heatTreat.quenchMedium} → ${jawMat.heatTreat.temperSchedule}. Polish step transitions to 600 grit.`,
      },
    ];

    return {
      toolId: input.toolId,
      cartridgeCount: 1,
      totalSlidingBlocks: 0,
      housingBlockWidth: rnd(W_mm * fromMm),
      housingBlockHeight: rnd(solidDieHeightMm * fromMm),
      housingBlockDepth: rnd(D_mm * fromMm),
      jawHalfWidth: rnd(joggleLapMm * fromMm),
      jawHalfHeight: rnd(solidDieHeightMm * fromMm),
      jawHalfDepth: rnd(D_mm * fromMm),
      wedgeRampRun: rnd(joggleRampMm * fromMm),
      wedgeRampRise: rnd(joggleDepthMm * fromMm),
      wedgeSlopeRatio: Number((joggleDepthMm / joggleRampMm).toFixed(3)),
      mechanicalAdvantage: 1.0,
      horizontalSlidePerStroke: 0,
      recommendedRamForceKN: Number(joggleRamForceKN.toFixed(1)),
      recommendedRamForceTons: Number(joggleRamForceTons.toFixed(2)),
      effectiveJawClampKN: Number(joggleRamForceKN.toFixed(1)),
      serrationToothCountPerHalf: 0,
      springWireDia: 0,
      springFreeLength: 0,
      springSolidLength: 0,
      springCompressionTravel: 0,
      springBindClearance: 0,
      slidingFitClearance: 'Rigid Guide Pin (H7/g6)',
      pinFitSpec: `Ø${fmtDim(pinDia_mm, 2)} H7`,
      joggleHorizontalClearance: rnd(joggleHorizontalClearanceMm * fromMm, dec),
      joggleTransitionAngleDeg: Number(joggleTransitionAngleDeg.toFixed(1)),
      joggleArcAllowance: rnd(joggleArcAllowanceMm * fromMm, unit === 'in' ? 4 : 2),
      beadFemaleWidth: 0,
      beadFemaleDepth: 0,
      beadDrawStrainPct: 0,
      beadGuidePinDia: rnd(guidePinDiaMm * fromMm, dec),
      totalFinishedMassKg: Number(totalFinishedMassKg.toFixed(3)),
      totalRawStockMassKg: Number(totalRawStockMassKg.toFixed(3)),
      heatTreatJaw: jawMat.heatTreat,
      heatTreatHousing: jawMat.heatTreat,
      bom,
      machiningOps,
      warnings,
    };
  }

  // =========================================================================
  // BRANCH 2: BEAD FORMING DIES FOR SHRINKER / STRETCHER CARTRIDGE
  // =========================================================================
  if (input.toolId === 'bead-forming-dies') {
    const warnings: string[] = [];
    const beadRamForceKN =
      0.001 * (D_mm * sheetT_mm * 390 * 2.5) +
      0.001 * (beadW_mm * beadD_mm * 140);
    const beadRamForceTons = beadRamForceKN * 0.1124;

    if (beadFemaleWidthMm > W_mm - guidePinDiaMm * 2 - 4) {
      warnings.push(
        `Female channel width (${fmtDim(beadFemaleWidthMm, 1)}) encroaches on rear guide pins inside ${fmtDim(W_mm)} cartridge; narrow bead width or select Heavy 48 mm cartridge.`
      );
    }
    if (beadDrawStrainPct > 28) {
      warnings.push(
        `High bead stretch (${beadDrawStrainPct.toFixed(1)}%) for a single-hit bite; shallow bead depth or widen bead profile to avoid edge splitting in steel.`
      );
    }
    if (beadCornerR_mm < sheetT_mm * 1.0) {
      warnings.push(
        `Female shoulder radius (${fmtDim(beadCornerR_mm, 2)}) should be ≥ 1.0× sheet thickness (${fmtDim(sheetT_mm, 2)}) to let sheet draw into the cavity without galling.`
      );
    }

    const singleDieVolM3 = (W_mm * D_mm * solidDieHeightMm * 0.84) / 1e9;
    const totalFinishedMassKg = 2 * singleDieVolM3 * jawMat.densityKgM3;
    const totalRawStockMassKg =
      2 * (((W_mm + 4) * (D_mm + 4) * (solidDieHeightMm + 4)) / 1e9) * jawMat.densityKgM3;

    const profileTitle =
      input.beadProfileType === 'round-rib'
        ? 'Semi-Round Stiffening Rib'
        : input.beadProfileType === 'flat-top-hat'
          ? 'Trapezoidal Flat-Top Channel'
          : 'Tapered Edge Flute / Louver';

    const bom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName: `Upper Male Bead Punch Die (${profileTitle})`,
        qty: 1,
        material: jawMat.shortLabel,
        rawStockSize: `${fmtDim(W_mm + 4)} × ${fmtDim(D_mm + 4)} × ${fmtDim(solidDieHeightMm + 4)}`,
        finishedSize: `${fmtDim(W_mm)} × ${fmtDim(D_mm)} × ${fmtDim(solidDieHeightMm)}`,
        toleranceSpec: `Nose W ${fmtDim(beadW_mm, 1)} × H ${fmtDim(beadD_mm, 2)}`,
        notes: `Front/back lead-in crown R${fmtDim(beadLeadR_mm, 1)} for smooth continuous walking bites`,
      },
      {
        itemNo: 2,
        partName: `Lower Female Bead Channel Die (${profileTitle})`,
        qty: 1,
        material: jawMat.shortLabel,
        rawStockSize: `${fmtDim(W_mm + 4)} × ${fmtDim(D_mm + 4)} × ${fmtDim(solidDieHeightMm + 4)}`,
        finishedSize: `${fmtDim(W_mm)} × ${fmtDim(D_mm)} × ${fmtDim(solidDieHeightMm)}`,
        toleranceSpec: `Cavity ${fmtDim(beadFemaleWidthMm, 2)} × ${fmtDim(beadFemaleDepthMm, 2)} (R${fmtDim(beadCornerR_mm, 2)} shoulders)`,
        notes: `Clearance ${fmtDim(beadClearancePerSideMm, 2)}/side prevents pinching on ${fmtDim(sheetT_mm, 2)} sheet`,
      },
      {
        itemNo: 3,
        partName: 'Precision Alignment Guide Dowels + Return Springs',
        qty: 2,
        material: 'Hardened O1 Pins + Music Wire Springs',
        rawStockSize: `Ø${fmtDim(guidePinDiaMm, 2)} × ${fmtDim(solidDieHeightMm * 0.9, 1)}`,
        finishedSize: 'Outboard corner guide bores',
        toleranceSpec: 'H7 / g6 slip alignment',
        notes: 'Keeps male punch dead-centered over female channel during every bite',
      },
      {
        itemNo: 4,
        partName: 'Main Ram / Anvil Drive Pins (Shared Frame Pins)',
        qty: 2,
        material: '4140 / 12.9 Socket Shoulder Pin',
        rawStockSize: `Ø${fmtDim(pinDia_mm, 2)} × ${fmtDim(D_mm + 16, 1)}`,
        finishedSize: `Ø${fmtDim(pinDia_mm, 2)} clevis bore`,
        toleranceSpec: 'H7 slip-fit in cartridge tang',
        notes: 'Reuses existing shrinker/stretcher cartridge frame pins',
      },
    ];

    const machiningOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'Prep Square Die Blocks & Clevis Tangs',
        machine: 'Bandsaw + Vertical Mill',
        workholding: 'Mill vise on parallels',
        datumAndTolerance: `Envelope ${fmtDim(W_mm)} × ${fmtDim(D_mm)} · Ø${fmtDim(pinDia_mm, 2)} H7 bore`,
        instruction: `Square blanks and mill identical clevis mounting tangs & Ø${fmtDim(pinDia_mm, 2)} pin bores to drop directly into your shrinker/stretcher frame.`,
      },
      {
        opNumber: 'OP 20',
        operation: 'Drill & Ream Coaxial Alignment Guide Pin Bores',
        machine: 'Vertical Mill',
        workholding: 'Clamp upper & lower dies centered together',
        datumAndTolerance: `Ø${fmtDim(guidePinDiaMm, 2)} H7 coaxial within 0.015 mm`,
        instruction: `Match-ream two outboard Ø${fmtDim(guidePinDiaMm, 2)} alignment holes in the rear corners so the bead punch always enters the female channel centered.`,
      },
      {
        opNumber: 'OP 30',
        operation: `Mill Female Bead Channel (${fmtDim(beadFemaleWidthMm, 2)} wide)`,
        machine: 'Vertical Mill (Ball Endmill / Taper Mill)',
        workholding: 'Mill vise aligned to centerline datum',
        datumAndTolerance: `Width ${fmtDim(beadFemaleWidthMm, 2)} × Depth ${fmtDim(beadFemaleDepthMm, 2)}`,
        instruction: `Cut the lower female channel centered in X. Break both upper channel entry lips with a R${fmtDim(beadCornerR_mm, 2)} corner-rounding cutter so sheet draws smoothly without scoring.`,
      },
      {
        opNumber: 'OP 40',
        operation: `Machine Upper Male Bead Nose (${fmtDim(beadW_mm, 1)} wide)`,
        machine: 'Vertical Mill + Form Fly-Cutter / Ball Mill',
        workholding: 'Mill vise on centerline datum',
        datumAndTolerance: `Centered within ±0.03 mm of guide bores`,
        instruction: `Step back the upper die shoulders leaving the ${fmtDim(beadW_mm, 1)} × ${fmtDim(beadD_mm, 2)} ${profileTitle} punch proud on centerline. Blend the entry/exit ends longitudinally with a R${fmtDim(beadLeadR_mm, 1)} crown so step-walking leaves zero overlap ridges.`,
      },
      {
        opNumber: 'OP 50',
        operation: 'Heat Treat & Polish Forming Faces',
        machine: 'Kiln + Quench + 600-Grit Abrasive Stone',
        workholding: 'Foil packet (D2) or anti-scale (O1)',
        datumAndTolerance: `${jawMat.heatTreat.targetHrc} · Mirror draw shoulders`,
        instruction: `${jawMat.heatTreat.austenitizeC} → ${jawMat.heatTreat.quenchMedium} → ${jawMat.heatTreat.temperSchedule}. Polish the female draw shoulders and male crown to a mirror finish before assembling guide dowels.`,
      },
    ];

    return {
      toolId: input.toolId,
      cartridgeCount: 1,
      totalSlidingBlocks: 0,
      housingBlockWidth: rnd(W_mm * fromMm),
      housingBlockHeight: rnd(solidDieHeightMm * fromMm),
      housingBlockDepth: rnd(D_mm * fromMm),
      jawHalfWidth: rnd(beadW_mm * fromMm),
      jawHalfHeight: rnd(solidDieHeightMm * fromMm),
      jawHalfDepth: rnd(D_mm * fromMm),
      wedgeRampRun: rnd(beadFemaleWidthMm * fromMm),
      wedgeRampRise: rnd(beadD_mm * fromMm),
      wedgeSlopeRatio: Number((beadD_mm / beadW_mm).toFixed(3)),
      mechanicalAdvantage: 1.0,
      horizontalSlidePerStroke: 0,
      recommendedRamForceKN: Number(beadRamForceKN.toFixed(1)),
      recommendedRamForceTons: Number(beadRamForceTons.toFixed(2)),
      effectiveJawClampKN: Number(beadRamForceKN.toFixed(1)),
      serrationToothCountPerHalf: 0,
      springWireDia: 0,
      springFreeLength: 0,
      springSolidLength: 0,
      springCompressionTravel: 0,
      springBindClearance: 0,
      slidingFitClearance: 'Rigid Guide Pin (H7/g6)',
      pinFitSpec: `Ø${fmtDim(pinDia_mm, 2)} H7`,
      joggleHorizontalClearance: rnd(beadClearancePerSideMm * fromMm, dec),
      joggleTransitionAngleDeg: 0,
      joggleArcAllowance: 0,
      beadFemaleWidth: rnd(beadFemaleWidthMm * fromMm, dec),
      beadFemaleDepth: rnd(beadFemaleDepthMm * fromMm, dec),
      beadDrawStrainPct: Number(beadDrawStrainPct.toFixed(1)),
      beadGuidePinDia: rnd(guidePinDiaMm * fromMm, dec),
      totalFinishedMassKg: Number(totalFinishedMassKg.toFixed(3)),
      totalRawStockMassKg: Number(totalRawStockMassKg.toFixed(3)),
      heatTreatJaw: jawMat.heatTreat,
      heatTreatHousing: jawMat.heatTreat,
      bom,
      machiningOps,
      warnings,
    };
  }

  // =========================================================================
  // BRANCH 3: SHRINKER & STRETCHER JAWS (SPLIT-WEDGE CARTRIDGE)
  // =========================================================================
  const cartridgeCount = input.jawAction === 'paired-set' ? 2 : 1;
  const totalSlidingBlocks = cartridgeCount * 4;

  const housingBlockHeightMm = H_mm * 0.44;
  const jawHalfWidthMm = (W_mm - gap_mm - 3.0) * 0.46;
  const jawHalfHeightMm = H_mm * 0.24;
  const jawHalfDepthMm = biteD_mm;

  const wedgeRampRunMm = jawHalfWidthMm;
  const wedgeSlopeRatio = Math.tan(thetaRad);
  const wedgeRampRiseMm = wedgeRampRunMm * wedgeSlopeRatio;

  const effectiveVerticalDriveMm = stroke_mm * 0.5;
  const horizontalSlidePerHalfMm = effectiveVerticalDriveMm * wedgeSlopeRatio;
  const mechanicalAdvantage = 1 / Math.max(0.25, wedgeSlopeRatio);

  const contactAreaMm2 = biteW_mm * Math.min(biteD_mm, 12);
  const targetFlowStressMPa = sheetT_mm > 1.2 ? 360 : 280;
  const recommendedRamForceKN =
    0.001 * (biteW_mm * sheetT_mm * targetFlowStressMPa * (1 + wedgeSlopeRatio * 0.35));
  const recommendedRamForceTons = recommendedRamForceKN * 0.1124;
  const effectiveJawClampKN = recommendedRamForceKN * (1 / (1 + 0.15 * mechanicalAdvantage));

  const serrationToothCountPerHalf =
    input.faceStyle === 'serrated-steel'
      ? Math.max(3, Math.floor((jawHalfWidthMm - 1.2) / pitch_mm))
      : 0;

  const springPocketCountPerCartridge = input.jawAction === 'stretch' ? 4 : 2;
  const springWireDiaMm = Math.max(0.65, Math.min(1.4, springDia_mm * 0.14));
  const springFreeLengthMm =
    input.jawAction === 'stretch'
      ? Math.max(10, (W_mm - 2 * jawHalfWidthMm) * 0.5 + 8)
      : Math.max(12, jawHalfWidthMm * 0.85);
  const springCompressionTravelMm =
    horizontalSlidePerHalfMm * (input.jawAction === 'stretch' ? 1.0 : 2.0);
  const activeCoils = Math.max(5, Math.floor((springFreeLengthMm * 0.45) / springWireDiaMm));
  const springSolidLengthMm = (activeCoils + 2) * springWireDiaMm;
  const compressedLengthMm = springFreeLengthMm - springCompressionTravelMm - 2.0;
  const springBindClearanceMm = compressedLengthMm - springSolidLengthMm;

  const singleHousingVolM3 = (W_mm * D_mm * housingBlockHeightMm * 0.72) / 1e9;
  const singleJawVolM3 = (jawHalfWidthMm * jawHalfDepthMm * jawHalfHeightMm * 0.78) / 1e9;

  const finishedMassOneCartridgeKg =
    2 * singleHousingVolM3 * housingMat.densityKgM3 +
    4 * singleJawVolM3 * jawMat.densityKgM3;
  const totalFinishedMassKg = finishedMassOneCartridgeKg * cartridgeCount;

  const rawHousingVolM3 = ((W_mm + 4) * (D_mm + 3) * (housingBlockHeightMm + 4)) / 1e9;
  const rawJawBarVolM3 =
    ((jawHalfWidthMm * 2 + 10) * (jawHalfDepthMm + 3) * (jawHalfHeightMm + 4)) / 1e9;
  const totalRawStockMassKg =
    cartridgeCount *
    (2 * rawHousingVolM3 * housingMat.densityKgM3 + 2 * rawJawBarVolM3 * jawMat.densityKgM3);

  const warnings: string[] = [];
  if (thetaDeg < 22) {
    warnings.push(
      `Shallow wedge angle (${thetaDeg}° from vertical) reduces horizontal gather/stretch stroke per press cycle and increases wedge binding risk.`
    );
  }
  if (thetaDeg > 33) {
    warnings.push(
      `Steep wedge angle (${thetaDeg}° from vertical) reduces clamping force ratio and can allow sheet slip before upset.`
    );
  }
  if (springBindClearanceMm < 1.0) {
    warnings.push(
      `Return spring pocket bind margin is tight (${fmtDim(springBindClearanceMm, 2)}). Increase pocket diameter/depth or reduce stroke.`
    );
  }
  if (input.faceStyle === 'serrated-steel' && input.materialId === 'bronze-sae660') {
    warnings.push(
      'Fine serrated teeth on SAE 660 bronze wear rapidly on steel sheet. Use Smooth Radius faces for bronze or switch to O1/D2 for serrated steel jaws.'
    );
  }
  if (input.faceStyle === 'polyurethane-95a' && sheetT_mm > 1.25) {
    warnings.push(
      '95A polyurethane pads are rated up to ~1.2 mm (18ga) aluminum or light mild steel; heavier gauges will shear the elastomer face.'
    );
  }
  if (jawHalfDepthMm < 10) {
    warnings.push(
      'Jaw bite depth is under 10 mm; narrow working face may limit flange engagement.'
    );
  }
  if (contactAreaMm2 < 100) {
    warnings.push(
      'Small jaw contact footprint concentrates stress; verify cartridge pin shear strength.'
    );
  }

  const isPaired = input.jawAction === 'paired-set';
  const bom: ToolBillItem[] = [
    {
      itemNo: 1,
      partName: isPaired
        ? 'Upper & Lower Cartridge Housings (Shrink + Stretch)'
        : `Upper & Lower Cartridge Housings (${input.jawAction === 'shrink' ? 'Shrinker' : 'Stretcher'})`,
      qty: 2 * cartridgeCount,
      material: housingMat.shortLabel,
      rawStockSize: `${fmtDim(W_mm + 4)} × ${fmtDim(D_mm + 3)} × ${fmtDim(housingBlockHeightMm + 4)}`,
      finishedSize: `${fmtDim(W_mm)} × ${fmtDim(D_mm)} × ${fmtDim(housingBlockHeightMm)}`,
      toleranceSpec: '±0.05 mm body / ±0.15° ramp',
      notes: 'Clevis tang thickness matched to frame fork + H7 cross-pin bore',
    },
    {
      itemNo: 2,
      partName: 'Split Sliding Jaw Blocks (Left & Right Halves)',
      qty: totalSlidingBlocks,
      material: jawMat.shortLabel,
      rawStockSize: `${fmtDim(jawHalfWidthMm * 2 + 8)} × ${fmtDim(jawHalfDepthMm + 3)} × ${fmtDim(jawHalfHeightMm + 3)} (cut 2× per bar)`,
      finishedSize: `${fmtDim(jawHalfWidthMm)} × ${fmtDim(jawHalfDepthMm)} × ${fmtDim(jawHalfHeightMm)}`,
      toleranceSpec: '0.02–0.04 mm slide clearance',
      notes:
        input.faceStyle === 'serrated-steel'
          ? `${serrationToothCountPerHalf} teeth @ ${fmtDim(pitch_mm, 2)} pitch, ${fmtDim(toothD_mm, 2)} deep`
          : input.faceStyle === 'polyurethane-95a'
            ? 'Recessed 3.0 mm pocket for bonded 95A urethane insert'
            : 'Ground smooth face with R0.6 mm non-marring lead-in',
    },
    {
      itemNo: 3,
      partName: 'Compression Return Springs (Music Wire ASTM A228)',
      qty: springPocketCountPerCartridge * cartridgeCount,
      material: 'Spring Steel (Music Wire)',
      rawStockSize: `OD ${fmtDim(springDia_mm - 0.5, 2)} × Wire ${fmtDim(springWireDiaMm, 2)} × Free ${fmtDim(springFreeLengthMm, 1)}`,
      finishedSize: `Fits Ø${fmtDim(springDia_mm, 2)} pocket`,
      toleranceSpec: `Solid ht ≤ ${fmtDim(springSolidLengthMm, 1)}`,
      notes:
        input.jawAction === 'stretch'
          ? 'Installed in outboard retaining pockets (pulls halves together)'
          : 'Installed in center parting pockets (pushes halves apart)',
    },
    {
      itemNo: 4,
      partName: 'Hardened Retaining Roll / Dowel Pins',
      qty: 4 * cartridgeCount,
      material: 'Alloy Spring Steel (DIN 1481 / ISO 8752)',
      rawStockSize: `Ø${fmtDim(Math.max(3, springDia_mm * 0.45), 2)} × ${fmtDim(D_mm - 2, 1)}`,
      finishedSize: 'Press-fit in housing cheek walls',
      toleranceSpec: 'H7 / m6 housing cheek fit',
      notes: 'Retains sliding jaw halves inside wedge pocket via slotted relief',
    },
    {
      itemNo: 5,
      partName: 'Main Ram / Anvil Drive Pins',
      qty: 2 * cartridgeCount,
      material: '4140 / 12.9 Socket Shoulder Pin',
      rawStockSize: `Ø${fmtDim(pinDia_mm, 2)} × ${fmtDim(D_mm + 16, 1)}`,
      finishedSize: `Ø${fmtDim(pinDia_mm, 2)} clevis bore`,
      toleranceSpec: 'H7 slip-fit in cartridge tang',
      notes: 'Grease lightly with MoS2 assembly paste before installation',
    },
  ];

  if (input.faceStyle === 'polyurethane-95a') {
    bom.push({
      itemNo: 6,
      partName: '95A Polyurethane Grip Face Pads',
      qty: totalSlidingBlocks,
      material: '95A Shore Cast Urethane',
      rawStockSize: `${fmtDim(jawHalfWidthMm, 1)} × ${fmtDim(jawHalfDepthMm, 1)} × ${fmtDim(4.0, 1)}`,
      finishedSize: 'Bonded / pinned 1.0 mm proud of carrier pocket',
      toleranceSpec: '±0.10 mm flush trim',
      notes: 'Use 3M DP420 or cyanoacrylate + 2 mm blind alignment pins',
    });
  }

  const faceNote =
    input.faceStyle === 'serrated-steel'
      ? `Single-point fly-cut or index-mill ${serrationToothCountPerHalf} serrations per jaw half at ${fmtDim(pitch_mm, 2)} pitch × ${fmtDim(toothD_mm, 2)} deep, canted 15° toward ${input.jawAction === 'stretch' ? 'outer edges (pull grip)' : 'centerline (gather grip)'}.`
      : input.faceStyle === 'polyurethane-95a'
        ? `End-mill a 3.0 mm deep recessed pocket leaving a 1.5 mm front containment rim on each jaw face to key the 95A urethane pad.`
        : `Finish-mill working face square, then hand-stone a smooth R0.6 mm radius along leading & parting edges so aluminum skin never scores.`;

  const machiningOps: MachiningStepSpec[] = [
    {
      opNumber: 'OP 10',
      operation: 'Saw & Square Bar Stock Blanks',
      machine: 'Horizontal Bandsaw + Vertical Mill',
      workholding: 'Precision Kurt-style mill vise + parallels',
      datumAndTolerance: 'All 6 faces perpendicular within 0.02 mm / 25 mm',
      instruction: `Cut ${2 * cartridgeCount} housing blanks (${housingMat.shortLabel}) and ${2 * cartridgeCount} double-length jaw blanks (${jawMat.shortLabel}) with +0.5 mm stock. Fly-cut and finish-square to final outer envelope (${fmtDim(W_mm)} × ${fmtDim(D_mm)}).`,
    },
    {
      opNumber: 'OP 20',
      operation: 'Machine Clevis / Drive Tang & Pin Bores',
      machine: 'Vertical Mill / CNC 3-Axis',
      workholding: 'Mill vise against fixed stop',
      datumAndTolerance: `Ø${fmtDim(pinDia_mm, 2)} H7 (+0.015 / -0.000)`,
      instruction: `Step-mill top & bottom mounting tangs to match your machine fork slot width, then spot, drill, and ream the Ø${fmtDim(pinDia_mm, 2)} drive pin bores cleanly on centerline.`,
    },
    {
      opNumber: 'OP 30',
      operation: `Mill ${thetaDeg}° V-Wedge Pocket in Housings`,
      machine: 'Vertical Mill + Sine Vise / Tilting Angle Plate',
      workholding: `Set housing at ${thetaDeg}° from vertical datum`,
      datumAndTolerance: `Ramp angle ${thetaDeg}° ±0.15° (matched pair symmetry)`,
      instruction:
        input.jawAction === 'shrink'
          ? `Mill converging /\\ V-ramps into the housing face so closing the cartridge forces both jaw blocks inward toward centerline.`
          : input.jawAction === 'stretch'
            ? `Mill diverging \\/ V-ramps into the housing face so closing the cartridge forces both jaw blocks outward apart from centerline.`
            : `Machine one upper/lower housing pair with converging /\\ Shrink ramps and the second pair with diverging \\/ Stretch ramps.`,
    },
    {
      opNumber: 'OP 40',
      operation: `Cut Matching ${thetaDeg}° Back Slope on Jaw Blanks`,
      machine: 'Vertical Mill + Sine Vise',
      workholding: 'Same sine setup as OP 30 to guarantee identical angle',
      datumAndTolerance: 'Blue-check contact ≥ 85% across full ramp face',
      instruction: `Machine the jaw blank backs to match the housing wedge angle before splitting. Cut a shallow 0.4 mm oil/grease retention groove across the sliding back face.`,
    },
    {
      opNumber: 'OP 50',
      operation: 'Working Face Profile (Serrations / Smooth / Pocket)',
      machine: 'Vertical Mill / Surface Grinder',
      workholding: 'Mill vise on parallels',
      datumAndTolerance: 'Coplanar jaw faces within 0.02 mm across pair',
      instruction: faceNote,
    },
    {
      opNumber: 'OP 60',
      operation: 'Slitting Saw Split & Return Spring Pockets',
      machine: 'Vertical Mill + Arbors / Drills',
      workholding: 'Vise clamping full jaw width cleanly',
      datumAndTolerance: `Center parting gap ${fmtDim(gap_mm, 2)} + Ø${fmtDim(springDia_mm, 2)} pocket`,
      instruction: `Part each full jaw blank into Left & Right halves using a thin slitting saw (adjust width for ${fmtDim(gap_mm, 2)} parting clearance). Spot and drill blind Ø${fmtDim(springDia_mm, 2)} spring pockets and retaining pin clearance slots.`,
    },
    {
      opNumber: 'OP 70',
      operation: 'Heat Treat, Temper & Final Lapping',
      machine: 'Kiln / Torch + Oil Quench + Surface Plate',
      workholding: 'Stainless foil wrap (D2) or anti-scale coating (O1)',
      datumAndTolerance: `${jawMat.heatTreat.targetHrc} · final lap 600-grit`,
      instruction: `${jawMat.heatTreat.austenitizeC} → ${jawMat.heatTreat.quenchMedium} → ${jawMat.heatTreat.temperSchedule}. Stone/lap sliding wedge backs on granite plate with 400–600 grit SiC paper and assemble with molybdenum disulfide grease.`,
    },
  ];

  return {
    toolId: input.toolId,
    cartridgeCount,
    totalSlidingBlocks,
    housingBlockWidth: rnd(W_mm * fromMm),
    housingBlockHeight: rnd(housingBlockHeightMm * fromMm),
    housingBlockDepth: rnd(D_mm * fromMm),
    jawHalfWidth: rnd(jawHalfWidthMm * fromMm),
    jawHalfHeight: rnd(jawHalfHeightMm * fromMm),
    jawHalfDepth: rnd(jawHalfDepthMm * fromMm),
    wedgeRampRun: rnd(wedgeRampRunMm * fromMm),
    wedgeRampRise: rnd(wedgeRampRiseMm * fromMm),
    wedgeSlopeRatio: Number(wedgeSlopeRatio.toFixed(3)),
    mechanicalAdvantage: Number(mechanicalAdvantage.toFixed(2)),
    horizontalSlidePerStroke: rnd(horizontalSlidePerHalfMm * fromMm, unit === 'in' ? 4 : 2),
    recommendedRamForceKN: Number(recommendedRamForceKN.toFixed(1)),
    recommendedRamForceTons: Number(recommendedRamForceTons.toFixed(2)),
    effectiveJawClampKN: Number(effectiveJawClampKN.toFixed(1)),
    serrationToothCountPerHalf,
    springWireDia: rnd(springWireDiaMm * fromMm, unit === 'in' ? 3 : 2),
    springFreeLength: rnd(springFreeLengthMm * fromMm, unit === 'in' ? 3 : 1),
    springSolidLength: rnd(springSolidLengthMm * fromMm, unit === 'in' ? 3 : 1),
    springCompressionTravel: rnd(springCompressionTravelMm * fromMm, unit === 'in' ? 4 : 2),
    springBindClearance: rnd(springBindClearanceMm * fromMm, unit === 'in' ? 3 : 2),
    slidingFitClearance: unit === 'in' ? '0.0008"–0.0015" (H7/g6)' : '0.02–0.04 mm (H7/g6)',
    pinFitSpec: `Ø${fmtDim(pinDia_mm, 2)} H7`,
    joggleHorizontalClearance: 0,
    joggleTransitionAngleDeg: 0,
    joggleArcAllowance: 0,
    beadFemaleWidth: 0,
    beadFemaleDepth: 0,
    beadDrawStrainPct: 0,
    beadGuidePinDia: 0,
    totalFinishedMassKg: Number(totalFinishedMassKg.toFixed(3)),
    totalRawStockMassKg: Number(totalRawStockMassKg.toFixed(3)),
    heatTreatJaw: jawMat.heatTreat,
    heatTreatHousing: housingMat.heatTreat,
    bom,
    machiningOps,
    warnings,
  };
}
