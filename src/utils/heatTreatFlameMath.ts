import { UnitSystem } from '../types/engineering';
import { VerifiedEquationItem } from './equationsCatalog';

// ============================================================================
// PART A: HEAT-TREATMENT, QUENCH MEDIUM, OXIDE TEMPER & ALUMINIUM ANNEAL GUIDE
// ============================================================================

export type HeatTreatAlloyId =
  | 'o1-tool'
  | 'silver-steel'
  | '4140-en19'
  | '1095-en42'
  | 'd2-air'
  | 'mild-case'
  | 'alu-6061-5052';

export interface OxideTemperStop {
  tempC: number;
  colourName: string;
  hex: string;
  typicalUse: string;
}

export const OXIDE_TEMPER_COLOURS: OxideTemperStop[] = [
  { tempC: 205, colourName: 'Pale Straw', hex: '#fef3c7', typicalUse: 'Scribers, lathe bits, cold chisels edge' },
  { tempC: 225, colourName: 'Medium / Wheat Straw', hex: '#fde68a', typicalUse: 'Paper/sheet punches, taps, reamers, shear blades' },
  { tempC: 245, colourName: 'Golden Brown', hex: '#f59e0b', typicalUse: 'Twist drills, wood chisels, dimple dies' },
  { tempC: 265, colourName: 'Purple-Bronze', hex: '#a855f7', typicalUse: 'Heavy press punches, drift pins, bending dies' },
  { tempC: 285, colourName: 'Violet / Dark Purple', hex: '#7e22ce', typicalUse: 'Cold chisels, heavy screwdrivers, hammers' },
  { tempC: 300, colourName: 'Cornflower Blue', hex: '#2563eb', typicalUse: 'Springs, circlips, spanners, tough shafts' },
  { tempC: 325, colourName: 'Pale Blue / Grey', hex: '#64748b', typicalUse: 'Maximum shock toughness (springs/axles)' },
];

export interface HeatTreatAlloySpec {
  id: HeatTreatAlloyId;
  name: string;
  standards: string;
  category: 'tool-steel' | 'alloy-steel' | 'case-harden' | 'aluminium';
  austenitizeTempRangeC: string;
  flameColourCue: string;
  quenchMedium: string;
  asQuenchedHrc: string;
  solidusOrDangerC: number;
  soakRule: string;
  // Linear/piecewise temper points: [tempC, approxHrc]
  temperCurve: Array<[number, number]>;
  temperNote: string;
  shopWarnings: string[];
}

export const HEAT_TREAT_ALLOYS: HeatTreatAlloySpec[] = [
  {
    id: 'o1-tool',
    name: 'O1 Tool Steel (Oil-Hardening)',
    standards: 'AISI O1 · 1.2510 · BS 4659 BO1 (Gauge Plate)',
    category: 'tool-steel',
    austenitizeTempRangeC: '790 – 820 °C',
    flameColourCue: 'Medium Cherry Red (just loses magnetism; check with magnet)',
    quenchMedium: 'Pre-warmed oil (50–65 °C rapeseed/canola or quench oil) — plunge edge-on, figure-8 agitate',
    asQuenchedHrc: '63 – 65 HRC',
    solidusOrDangerC: 1420,
    soakRule: 'Preheat gently, hold 5–10 min at cherry red per 25 mm section before oil quench; temper IMMEDIATELY while still hand-warm (~50 °C)',
    temperCurve: [
      [175, 62],
      [205, 61],
      [230, 59],
      [260, 57],
      [290, 55],
      [315, 53],
    ],
    temperNote: 'Double 1-hour cycles at target oven temperature give maximum stability for press dies & punches.',
    shopWarnings: [
      'NEVER water-quench O1 — high manganese/tungsten oil-hardening alloy will micro-crack or shatter.',
      'Never leave as-quenched O1 overnight without tempering; retained austenite stresses can crack it sitting on the bench.',
    ],
  },
  {
    id: 'silver-steel',
    name: 'Silver Steel / Drill Rod',
    standards: 'BS 1407 · 1.2210 (115CrV3) · W1 Equivalent',
    category: 'tool-steel',
    austenitizeTempRangeC: '770 – 795 °C',
    flameColourCue: 'Cherry Red (non-magnetic on Alnico magnet)',
    quenchMedium: 'Clean water (thick bars) OR warm oil (thin punches/knife edges < 6 mm to avoid warp)',
    asQuenchedHrc: '64 – 66 HRC',
    solidusOrDangerC: 1420,
    soakRule: 'Heat slowly to bright cherry; quench vertically straight down for round punches/broaches',
    temperCurve: [
      [180, 63],
      [205, 62],
      [225, 60],
      [250, 58],
      [275, 55],
      [300, 52],
    ],
    temperNote: '225 °C (Medium Straw) is the sweet spot for homemade sheet-metal paper/steel punches & D-bit reamers.',
    shopWarnings: [
      'Do NOT overheat past 830 °C (bright orange) — coarse grain causes brittle punch tips.',
      'Polish bright with emery cloth after quenching so you can read true oxide temper colours.',
    ],
  },
  {
    id: '4140-en19',
    name: '4140 / EN19 Chromoly (High-Tensile)',
    standards: 'AISI 4140 · EN19 · 42CrMo4 (1.7225)',
    category: 'alloy-steel',
    austenitizeTempRangeC: '840 – 870 °C',
    flameColourCue: 'Bright Cherry-Orange (well past non-magnetic)',
    quenchMedium: 'Warm agitated oil ONLY (never water)',
    asQuenchedHrc: '54 – 58 HRC',
    solidusOrDangerC: 1416,
    soakRule: 'Equalize thoroughly; higher temper (450–580 °C) yields tough axles, suspension pins & press arbors',
    temperCurve: [
      [205, 54],
      [315, 49],
      [425, 44],
      [500, 39],
      [560, 33],
      [620, 27],
    ],
    temperNote: 'Notice 4140 toughness lives ABOVE normal oxide colours (425–560 °C = 33–44 HRC for suspension bolts/pins).',
    shopWarnings: [
      'Avoid the 260–370 °C blue-brittle embrittlement temper zone if using 4140 for impact pins.',
      'After TIG/MIG welding 4140 over 6 mm thick, stress-relieve at 580–620 °C.',
    ],
  },
  {
    id: '1095-en42',
    name: '1095 / EN42 High-Carbon Spring Steel',
    standards: 'AISI 1095 · BS 970 EN42J · C100S',
    category: 'tool-steel',
    austenitizeTempRangeC: '790 – 815 °C',
    flameColourCue: 'Cherry Red (non-magnetic)',
    quenchMedium: 'Fast parks/warm canola oil (or brine for thick flat bars)',
    asQuenchedHrc: '64 – 66 HRC',
    solidusOrDangerC: 1400,
    soakRule: 'Minimal soak (1–3 min max) — decarburizes quickly in open torch flame',
    temperCurve: [
      [180, 62],
      [215, 60],
      [250, 56],
      [295, 50],
      [325, 46],
      [400, 42],
    ],
    temperNote: '300 °C Cornflower Blue (~48–50 HRC) is classic clock/leaf spring temper.',
    shopWarnings: [
      'Low hardenability: quench must drop below 550 °C in under ~1 second.',
    ],
  },
  {
    id: 'd2-air',
    name: 'D2 High-Chrome Die Steel (Air-Hardening)',
    standards: 'AISI D2 · 1.2379 · BS BD2',
    category: 'tool-steel',
    austenitizeTempRangeC: '1010 – 1030 °C (Kiln Required)',
    flameColourCue: 'Bright Yellow-Orange (1020 °C — wrap in stainless foil)',
    quenchMedium: 'Still Air Cool (or plate-quench between thick aluminium slabs)',
    asQuenchedHrc: '61 – 63 HRC',
    solidusOrDangerC: 1420,
    soakRule: 'Must be kiln-soaked 20–30 min in 309 stainless tool wrap; torch hardening is unsuitable for D2',
    temperCurve: [
      [205, 61],
      [260, 59],
      [315, 58],
      [425, 57],
      [510, 58],
      [560, 52],
    ],
    temperNote: 'Shows secondary hardening bump near 500–520 °C for blanking dies.',
    shopWarnings: [
      'Torch heating cannot hold 1020 °C evenly for 25 min without severe decarb — use O1 or Silver Steel for torch hardening.',
    ],
  },
  {
    id: 'mild-case',
    name: 'Mild Steel Surface Case-Harden',
    standards: 'EN3B / 1018 / S275 + Carbonizing Compound',
    category: 'case-harden',
    austenitizeTempRangeC: '870 – 900 °C',
    flameColourCue: 'Bright Red-Orange',
    quenchMedium: 'Clean cold water immediately after red-hot compound soak',
    asQuenchedHrc: '58 – 62 HRC (0.1–0.2 mm skin only)',
    solidusOrDangerC: 1500,
    soakRule: 'Heat cherry red, roll in carbonizing powder (wait bubbling stops), reheat to 880 °C for 3–5 min, quench in water',
    temperCurve: [
      [150, 60],
      [200, 58],
      [250, 56],
      [300, 53],
    ],
    temperNote: 'Gives file-hard wear skin over a soft ductile mild-steel core (great for shop clamps, dogs & bushes).',
    shopWarnings: [
      'Do NOT regrind deeply after case hardening — the hard carbon case is only ~0.15 mm deep.',
    ],
  },
  {
    id: 'alu-6061-5052',
    name: '6061-T6 / 5052 Aluminium Annealing (Soot-Burn)',
    standards: 'AA 6061-T6 / 5052-H32 → O-Temper',
    category: 'aluminium',
    austenitizeTempRangeC: '380 – 415 °C (NO Glow Cue!)',
    flameColourCue: 'ZERO visible red glow — aluminium melts cleanly at 582–650 °C BEFORE glowing!',
    quenchMedium: 'Slow Still-Air Cool (do NOT water-quench if softening 5052/6061)',
    asQuenchedHrc: 'Soft O-Temper (~30 HB)',
    solidusOrDangerC: 582,
    soakRule: '1) Coat bend zone black using pure acetylene-only sooty flame. 2) Feather-adjust to soft neutral flame & heat evenly until black soot JUST burns cleanly silver (~400 °C). 3) Air cool.',
    temperCurve: [
      [340, 38],
      [380, 32],
      [415, 30],
    ],
    temperNote: 'Soap-streak or black Sharpie marker also turns brown/vanishes near 400 °C as a thermal indicator.',
    shopWarnings: [
      'DANGER: 6061 solidus starts at 582 °C — aluminum collapses into a puddle with NO red colour warning!',
      'Form annealed 6061 within ~1–2 hours (or freeze) before natural room-temp aging stiffens it slightly.',
    ],
  },
];

export interface TemperSolverResult {
  alloy: HeatTreatAlloySpec;
  targetTempC: number;
  estimatedHrc: number;
  nearestOxideColour: OxideTemperStop | null;
  safetyMarginToSolidusC: number;
}

export function evaluateHeatTreatTemper(
  alloyId: HeatTreatAlloyId,
  targetTempC: number
): TemperSolverResult {
  const alloy =
    HEAT_TREAT_ALLOYS.find((a) => a.id === alloyId) ?? HEAT_TREAT_ALLOYS[0];
  const curve = alloy.temperCurve;
  const clampedT = Math.max(
    curve[0][0],
    Math.min(curve[curve.length - 1][0], targetTempC)
  );

  // Piecewise linear interpolation along verified alloy temper curve
  let estHrc = curve[0][1];
  for (let i = 0; i < curve.length - 1; i++) {
    const [t0, h0] = curve[i];
    const [t1, h1] = curve[i + 1];
    if (clampedT >= t0 && clampedT <= t1) {
      const frac = (clampedT - t0) / Math.max(1, t1 - t0);
      estHrc = h0 + frac * (h1 - h0);
      break;
    }
  }

  let nearestOxideColour: OxideTemperStop | null = null;
  if (alloy.category !== 'aluminium' && clampedT <= 350) {
    nearestOxideColour = OXIDE_TEMPER_COLOURS.reduce((best, cur) =>
      Math.abs(cur.tempC - clampedT) < Math.abs(best.tempC - clampedT) ? cur : best
    );
  }

  return {
    alloy,
    targetTempC: Math.round(clampedT),
    estimatedHrc: Number(estHrc.toFixed(1)),
    nearestOxideColour,
    safetyMarginToSolidusC: alloy.solidusOrDangerC - Math.round(clampedT),
  };
}

// ============================================================================
// PART B: OXY-FUEL FLAME-STRAIGHTENING TRIANGLE HEAT WEDGE CALCULATOR
// ============================================================================

export type FlameBendGeometry = 'three-point-bow' | 'cantilever-arm';

export interface FlameStraighteningInput {
  geometry: FlameBendGeometry;
  spanOrArmMm: number; // Full support span L (for 3-point bow) OR lever distance L from heat wedge to tip
  bowOffsetMm: number; // Measured deflection delta at center (3-point) or tip (cantilever)
  sectionDepthMm: number; // Total member height H (e.g., 100 mm I-beam or 60 mm RHS)
  wedgeDepthRatioPct: number; // Typically 65%..80% of section depth (leave 20-35% cold hinge spine)
  peakHeatTempC: 550 | 625 | 650; // Dull red target (never exceed 650C on Q&T steel)
  maxSingleWedgeBaseMm: number; // Max single V-wedge base width before splitting (typically 25–30 mm)
}

export interface FlameStraighteningResult {
  kinkAngleDeg: number;
  kinkAngleRad: number;
  wedgeDepthMm: number;
  coldHingeSpineMm: number;
  thermalUpsetStrain: number; // Restrained thermal plastic strain ~ alpha * dT * yieldEff
  requiredBaseUpsetMm: number;
  totalWedgeBaseWidthMm: number;
  recommendedWedgeCount: number;
  singleWedgeBaseWidthMm: number;
  wedgeApexAngleDeg: number;
  wedgeSpacingMm: number;
  procedureSteps: string[];
  warnings: string[];
  equations: VerifiedEquationItem[];
}

export function createDefaultFlameStraighteningInput(): FlameStraighteningInput {
  return {
    geometry: 'three-point-bow',
    spanOrArmMm: 1200,
    bowOffsetMm: 12,
    sectionDepthMm: 80,
    wedgeDepthRatioPct: 75,
    peakHeatTempC: 625,
    maxSingleWedgeBaseMm: 28,
  };
}

export function calculateFlameStraightening(
  input: FlameStraighteningInput,
  unit: UnitSystem = 'mm'
): FlameStraighteningResult {
  const L = Math.max(50, input.spanOrArmMm);
  const delta = Math.max(0.2, input.bowOffsetMm);
  const H = Math.max(12, input.sectionDepthMm);
  const depthFrac = Math.max(0.4, Math.min(0.85, input.wedgeDepthRatioPct / 100));

  // Exact analytical deflection-to-kink geometry:
  // 3-point mid-span bow: half-span L/2 bends by theta/2 => tan(theta/2) = delta / (L/2) = 2*delta / L
  // Cantilever bend at distance L from tip: tan(theta) = delta / L
  const kinkAngleRad =
    input.geometry === 'three-point-bow'
      ? 2 * Math.atan((2 * delta) / L)
      : Math.atan(delta / L);
  const kinkAngleDeg = (kinkAngleRad * 180) / Math.PI;

  const wedgeDepthMm = H * depthFrac;
  const coldHingeSpineMm = H - wedgeDepthMm;

  // Constrained thermal upset mechanics for carbon steel (FHWA / Holt):
  // Coefficient alpha_Fe = 12.5e-6 / C; dT = T_heat - 20C
  // Roughly ~90% of expansion above ~150C converts to plastic thickening upset during constrained heat
  const alphaFe = 12.5e-6;
  const dT = Math.max(300, input.peakHeatTempC - 20);
  const thermalUpsetStrain = alphaFe * dT * 0.92; // ~0.00696 at 625C (0.70%)

  const requiredBaseUpsetMm = wedgeDepthMm * kinkAngleRad;
  const totalWedgeBaseWidthMm = requiredBaseUpsetMm / thermalUpsetStrain;

  const maxBase = Math.max(12, input.maxSingleWedgeBaseMm);
  const recommendedWedgeCount = Math.max(1, Math.ceil(totalWedgeBaseWidthMm / maxBase));
  const singleWedgeBaseWidthMm = totalWedgeBaseWidthMm / recommendedWedgeCount;
  const wedgeApexAngleDeg =
    (2 * Math.atan((singleWedgeBaseWidthMm / 2) / Math.max(1, wedgeDepthMm)) * 180) /
    Math.PI;
  const wedgeSpacingMm = Math.max(singleWedgeBaseWidthMm * 2.2, H * 0.75);

  const warnings: string[] = [];
  if (input.peakHeatTempC > 640) {
    warnings.push(
      `Peak temperature ${input.peakHeatTempC} °C approaches steel Ac1 transformation (~727 °C). Never exceed 620 °C on quenched & tempered steels (4140 / T45 / Hardox).`
    );
  }
  if (kinkAngleDeg > 6) {
    warnings.push(
      `Correction angle (${kinkAngleDeg.toFixed(1)}°) is severe — straighten partially in a hydraulic press first or run 2 sequential cool-down heat cycles per wedge.`
    );
  }
  if (wedgeApexAngleDeg > 28) {
    warnings.push(
      `Single wedge apex angle (${wedgeApexAngleDeg.toFixed(1)}°) is wide (>28°). Reduce max single wedge base width to force multiple narrow V-wedges.`
    );
  }

  const procedureSteps = [
    `1. Apply mild external jacking force PUSHING toward the desired straight direction BEFORE lighting the torch (never apply excessive jack force that buckles hot steel).`,
    `2. Chalk ${recommendedWedgeCount} V-wedge${recommendedWedgeCount > 1 ? 's' : ''}: base = ${singleWedgeBaseWidthMm.toFixed(1)} mm on the CONVEX (long/swollen) edge, tapering to a sharp apex ${wedgeDepthMm.toFixed(0)} mm deep (leaving ${coldHingeSpineMm.toFixed(0)} mm cold hinge spine untouched).`,
    `3. Heat with a single-orifice neutral rosebud/welding tip starting at the SHARP APEX first, sweeping zig-zag outward evenly to the wide BASE — bring each thin band to dull red (~${input.peakHeatTempC} °C) in one continuous pass.`,
    `4. Let cool completely to ambient in still air (or gentle air mist ONLY AFTER dull red colour vanishes) — pulling occurs DURING COOLING.`,
  ];

  const fmtL = (mm: number, dec = 1) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;

  const equations: VerifiedEquationItem[] = [
    {
      id: 'fs-kink-angle',
      name: 'Required Angular Correction & Wedge Base Upset',
      formula:
        input.geometry === 'three-point-bow'
          ? 'θ = 2 · arctan(2·δ / L)  ;  ΔU = H_wedge · θ'
          : 'θ = arctan(δ / L)  ;  ΔU = H_wedge · θ',
      substitution: `δ=${fmtL(delta)}, L=${fmtL(L, 0)}, H_wedge=${fmtL(wedgeDepthMm)}`,
      resultDisplay: `θ = ${kinkAngleDeg.toFixed(2)}° (${kinkAngleRad.toFixed(4)} rad) · Base upset ΔU = ${fmtL(requiredBaseUpsetMm, 2)}`,
      standard: 'Exact Beam Kink Kinematics',
      classification: 'analytical',
    },
    {
      id: 'fs-wedge-width',
      name: 'Constrained Thermal Upset V-Wedge Width',
      formula: 'W_total = ΔU / ε_th  ;  ε_th ≈ 0.92 · α_Fe · (T_peak − 20°C)',
      substitution: `T=${input.peakHeatTempC}°C → ε_th=${(thermalUpsetStrain * 100).toFixed(2)}%`,
      resultDisplay: `${recommendedWedgeCount} × (${fmtL(singleWedgeBaseWidthMm, 1)} base × ${fmtL(wedgeDepthMm, 1)} deep, apex ${wedgeApexAngleDeg.toFixed(1)}°)`,
      standard: 'FHWA / Holt Flame-Straightening Mechanics',
      classification: 'calibrated',
    },
  ];

  return {
    kinkAngleDeg: Number(kinkAngleDeg.toFixed(2)),
    kinkAngleRad: Number(kinkAngleRad.toFixed(5)),
    wedgeDepthMm: Number(wedgeDepthMm.toFixed(1)),
    coldHingeSpineMm: Number(coldHingeSpineMm.toFixed(1)),
    thermalUpsetStrain: Number(thermalUpsetStrain.toFixed(5)),
    requiredBaseUpsetMm: Number(requiredBaseUpsetMm.toFixed(2)),
    totalWedgeBaseWidthMm: Number(totalWedgeBaseWidthMm.toFixed(1)),
    recommendedWedgeCount,
    singleWedgeBaseWidthMm: Number(singleWedgeBaseWidthMm.toFixed(1)),
    wedgeApexAngleDeg: Number(wedgeApexAngleDeg.toFixed(1)),
    wedgeSpacingMm: Number(wedgeSpacingMm.toFixed(0)),
    procedureSteps,
    warnings,
    equations,
  };
}
