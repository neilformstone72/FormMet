import {
  MaterialSpec,
  SheetToolingProfile,
  TubeToolingProfile,
} from '../types/engineering';

export const MATERIAL_DATABASE: MaterialSpec[] = [
  {
    id: 'mild-steel-a36',
    name: 'Mild Steel (A36 / 1018)',
    category: 'Carbon Steel',
    grade: 'ASTM A36 / S235JR',
    utsMPa: 400,
    yieldMPa: 250,
    elasticModulusGPa: 200,
    defaultKFactorAir: 0.42,
    defaultKFactorBottom: 0.44,
    defaultKFactorCoin: 0.48,
    minBendRadiusMultiplier: 1.0,
    springbackFactor: 1.0,
    densityKgM3: 7850,
  },
  {
    id: 'body-steel-cr4',
    name: 'Auto Body Steel (CR4 / DC04 / 1008 Deep-Draw)',
    category: 'Carbon Steel',
    grade: 'EN 10130 DC04 / AISI 1008 AKDQ',
    utsMPa: 310,
    yieldMPa: 180,
    elasticModulusGPa: 205,
    defaultKFactorAir: 0.40,
    defaultKFactorBottom: 0.43,
    defaultKFactorCoin: 0.47,
    minBendRadiusMultiplier: 0.6,
    springbackFactor: 0.78,
    densityKgM3: 7850,
  },
  {
    id: 'cds-e355',
    name: 'CDS Steel (E355 / St52 — FIA Art. 253)',
    category: 'Carbon Steel',
    grade: 'EN 10305-1 E355 / DIN 2391 St52',
    utsMPa: 490,
    yieldMPa: 355,
    elasticModulusGPa: 210,
    defaultKFactorAir: 0.43,
    defaultKFactorBottom: 0.45,
    defaultKFactorCoin: 0.48,
    minBendRadiusMultiplier: 1.5,
    springbackFactor: 1.25,
    densityKgM3: 7850,
  },
  {
    id: 't45-bs4-tube',
    name: 'T45 Motorsport Tube (BS4 T45 / Mn-Mo)',
    category: 'Alloy Steel',
    grade: 'BS4 T45 / 15CDV6 Class',
    utsMPa: 700,
    yieldMPa: 620,
    elasticModulusGPa: 207,
    defaultKFactorAir: 0.45,
    defaultKFactorBottom: 0.46,
    defaultKFactorCoin: 0.49,
    minBendRadiusMultiplier: 2.2,
    springbackFactor: 2.0,
    densityKgM3: 7850,
  },
  {
    id: 'stainless-304',
    name: 'Stainless Steel 304',
    category: 'Stainless Steel',
    grade: 'AISI 304 / 1.4301',
    utsMPa: 580,
    yieldMPa: 290,
    elasticModulusGPa: 193,
    defaultKFactorAir: 0.45,
    defaultKFactorBottom: 0.46,
    defaultKFactorCoin: 0.49,
    minBendRadiusMultiplier: 1.5,
    springbackFactor: 1.65,
    densityKgM3: 8000,
  },
  {
    id: 'stainless-316',
    name: 'Stainless Steel 316L',
    category: 'Stainless Steel',
    grade: 'AISI 316L / 1.4404',
    utsMPa: 560,
    yieldMPa: 270,
    elasticModulusGPa: 193,
    defaultKFactorAir: 0.45,
    defaultKFactorBottom: 0.46,
    defaultKFactorCoin: 0.49,
    minBendRadiusMultiplier: 1.5,
    springbackFactor: 1.55,
    densityKgM3: 8000,
  },
  {
    id: 'stainless-321',
    name: 'Stainless Steel 321 (Turbo Header / High-Temp)',
    category: 'Stainless Steel',
    grade: 'AISI 321 / 1.4541 (Ti-Stabilized)',
    utsMPa: 600,
    yieldMPa: 240,
    elasticModulusGPa: 193,
    defaultKFactorAir: 0.44,
    defaultKFactorBottom: 0.46,
    defaultKFactorCoin: 0.49,
    minBendRadiusMultiplier: 1.5,
    springbackFactor: 1.6,
    densityKgM3: 8000,
  },
  {
    id: 'alu-3003-h14',
    name: 'Aluminum 3003-H14 (Coachbuilding / English Wheel)',
    category: 'Aluminum',
    grade: 'AA 3003-H14 / 1100-O Forming',
    utsMPa: 150,
    yieldMPa: 145,
    elasticModulusGPa: 68.9,
    defaultKFactorAir: 0.39,
    defaultKFactorBottom: 0.41,
    defaultKFactorCoin: 0.45,
    minBendRadiusMultiplier: 0.5,
    springbackFactor: 1.05,
    densityKgM3: 2730,
  },
  {
    id: 'alu-5052-h32',
    name: 'Aluminum 5052-H32',
    category: 'Aluminum',
    grade: 'AA 5052-H32',
    utsMPa: 228,
    yieldMPa: 193,
    elasticModulusGPa: 70.3,
    defaultKFactorAir: 0.40,
    defaultKFactorBottom: 0.42,
    defaultKFactorCoin: 0.46,
    minBendRadiusMultiplier: 1.0,
    springbackFactor: 1.35,
    densityKgM3: 2680,
  },
  {
    id: 'alu-6061-t6',
    name: 'Aluminum 6061-T6',
    category: 'Aluminum',
    grade: 'AA 6061-T6',
    utsMPa: 310,
    yieldMPa: 276,
    elasticModulusGPa: 68.9,
    defaultKFactorAir: 0.43,
    defaultKFactorBottom: 0.45,
    defaultKFactorCoin: 0.48,
    minBendRadiusMultiplier: 2.5,
    springbackFactor: 1.9,
    densityKgM3: 2700,
  },
  {
    id: 'alu-7075-t6',
    name: 'Aluminum 7075-T6 (Billet Uprights & Brake Bells)',
    category: 'Aluminum',
    grade: 'AA 7075-T651 Aerospace Billet',
    utsMPa: 572,
    yieldMPa: 503,
    elasticModulusGPa: 71.7,
    defaultKFactorAir: 0.46,
    defaultKFactorBottom: 0.47,
    defaultKFactorCoin: 0.49,
    minBendRadiusMultiplier: 4.0,
    springbackFactor: 2.6,
    densityKgM3: 2810,
  },
  {
    id: 'chromoly-4130',
    name: '4130 Chromoly (Normalized)',
    category: 'Alloy Steel',
    grade: 'AISI 4130',
    utsMPa: 670,
    yieldMPa: 460,
    elasticModulusGPa: 205,
    defaultKFactorAir: 0.44,
    defaultKFactorBottom: 0.46,
    defaultKFactorCoin: 0.49,
    minBendRadiusMultiplier: 2.0,
    springbackFactor: 1.85,
    densityKgM3: 7850,
  },
  {
    id: 'titanium-gr2',
    name: 'Titanium Grade 2 (CP Exhaust & Heatshields)',
    category: 'Titanium',
    grade: 'ASTM B265 Grade 2 CP-Ti',
    utsMPa: 345,
    yieldMPa: 275,
    elasticModulusGPa: 105,
    defaultKFactorAir: 0.44,
    defaultKFactorBottom: 0.46,
    defaultKFactorCoin: 0.48,
    minBendRadiusMultiplier: 2.0,
    springbackFactor: 2.35,
    densityKgM3: 4510,
  },
  {
    id: 'titanium-gr5',
    name: 'Titanium Grade 5 (Ti-6Al-4V Structural / Billet)',
    category: 'Titanium',
    grade: 'AMS 4911 / Ti-6Al-4V',
    utsMPa: 950,
    yieldMPa: 880,
    elasticModulusGPa: 114,
    defaultKFactorAir: 0.46,
    defaultKFactorBottom: 0.48,
    defaultKFactorCoin: 0.49,
    minBendRadiusMultiplier: 4.5,
    springbackFactor: 3.1,
    densityKgM3: 4430,
  },
  {
    id: 'copper-c110',
    name: 'Copper C110 (Soft/Half-Hard)',
    category: 'Copper & Brass',
    grade: 'UNS C11000',
    utsMPa: 250,
    yieldMPa: 180,
    elasticModulusGPa: 117,
    defaultKFactorAir: 0.38,
    defaultKFactorBottom: 0.41,
    defaultKFactorCoin: 0.46,
    minBendRadiusMultiplier: 0.8,
    springbackFactor: 0.9,
    densityKgM3: 8940,
  },
  {
    id: 'brass-c260',
    name: 'Cartridge Brass C260',
    category: 'Copper & Brass',
    grade: 'UNS C26000',
    utsMPa: 340,
    yieldMPa: 210,
    elasticModulusGPa: 110,
    defaultKFactorAir: 0.40,
    defaultKFactorBottom: 0.42,
    defaultKFactorCoin: 0.47,
    minBendRadiusMultiplier: 1.0,
    springbackFactor: 1.15,
    densityKgM3: 8530,
  },
];

export const STANDARD_TUBE_PRESETS = [
  {
    label: '1.00" × 0.065" Round (25.4 × 1.65 mm)',
    labelMm: '25.4 × 1.65 mm Round',
    labelIn: '1.000" × 0.065" Round',
    shape: 'round' as const,
    height: 25.4,
    width: 25.4,
    wall: 1.65,
    radius: 0,
  },
  {
    label: '1.50" × 0.095" Round (38.1 × 2.41 mm)',
    labelMm: '38.1 × 2.41 mm Round',
    labelIn: '1.500" × 0.095" Round',
    shape: 'round' as const,
    height: 38.1,
    width: 38.1,
    wall: 2.41,
    radius: 0,
  },
  {
    label: '40.0 × 2.0 mm FIA Bracing CDS (1.575" × 0.079")',
    labelMm: '40.0 × 2.0 mm FIA Bracing (CDS)',
    labelIn: '1.575" × 0.079" FIA Bracing (CDS)',
    shape: 'round' as const,
    height: 40.0,
    width: 40.0,
    wall: 2.0,
    radius: 0,
  },
  {
    label: '1.75" × 0.120" DOM Roll Cage (44.45 × 3.05 mm)',
    labelMm: '44.45 × 3.05 mm DOM Roll Cage',
    labelIn: '1.750" × 0.120" DOM Roll Cage',
    shape: 'round' as const,
    height: 44.45,
    width: 44.45,
    wall: 3.05,
    radius: 0,
  },
  {
    label: '45.0 × 2.5 mm FIA Main Hoop CDS (1.772" × 0.098")',
    labelMm: '45.0 × 2.5 mm FIA Main Hoop (CDS)',
    labelIn: '1.772" × 0.098" FIA Main Hoop (CDS)',
    shape: 'round' as const,
    height: 45.0,
    width: 45.0,
    wall: 2.5,
    radius: 0,
  },
  {
    label: '2.00" × 0.120" Round (50.8 × 3.05 mm)',
    labelMm: '50.8 × 3.05 mm Round',
    labelIn: '2.000" × 0.120" Round',
    shape: 'round' as const,
    height: 50.8,
    width: 50.8,
    wall: 3.05,
    radius: 0,
  },
  {
    label: '2" Sch 40 Pipe (60.3 × 3.91 mm)',
    labelMm: '60.3 × 3.91 mm Pipe (DN50)',
    labelIn: '2" Sch 40 Pipe (2.375" × 0.154")',
    shape: 'round' as const,
    height: 60.3,
    width: 60.3,
    wall: 3.91,
    radius: 0,
  },
  {
    label: '3" Sch 40 Pipe (88.9 × 5.49 mm)',
    labelMm: '88.9 × 5.49 mm Pipe (DN80)',
    labelIn: '3" Sch 40 Pipe (3.500" × 0.216")',
    shape: 'round' as const,
    height: 88.9,
    width: 88.9,
    wall: 5.49,
    radius: 0,
  },
  {
    label: '50 × 50 × 3.0 mm Square RHS',
    labelMm: '50 × 50 × 3.0 mm Square RHS',
    labelIn: '1.969" × 1.969" × 0.118" Square RHS',
    shape: 'square' as const,
    height: 50,
    width: 50,
    wall: 3.0,
    radius: 6.0,
  },
  {
    label: '80 × 40 × 3.0 mm Rectangular RHS',
    labelMm: '80 × 40 × 3.0 mm Rectangular RHS',
    labelIn: '3.150" × 1.575" × 0.118" Rect RHS',
    shape: 'rectangular' as const,
    height: 80,
    width: 40,
    wall: 3.0,
    radius: 6.0,
  },
  {
    label: '60 × 32 × 2.0 mm Elliptical / Oval',
    labelMm: '60 × 32 × 2.0 mm Elliptical / Oval',
    labelIn: '2.362" × 1.260" × 0.079" Elliptical',
    shape: 'oval' as const,
    height: 60,
    width: 32,
    wall: 2.0,
    radius: 0,
  },
];

export interface PreformedBendPreset {
  id:
    | 'elbow-90-lr'
    | 'elbow-90-sr'
    | 'elbow-45-lr'
    | 'return-180-lr'
    | 'jbend-90-2d'
    | 'ubend-180-2d'
    | 'donut-360-15d'
    | 'donut-360-10d';
  label: string;
  labelMm: string;
  labelIn: string;
  stockAngleDeg: number;
  clrMultiplierD: number;
  defaultLegMm: number;
  notes: string;
}

export const PREFORMED_BEND_PRESETS: PreformedBendPreset[] = [
  {
    id: 'elbow-90-lr',
    label: '90° Long Radius Elbow (1.5×D)',
    labelMm: '90° Long Radius Elbow (1.5×D)',
    labelIn: '90° Long Radius Elbow (1.5×D)',
    stockAngleDeg: 90,
    clrMultiplierD: 1.5,
    defaultLegMm: 0,
    notes: 'ASME B16.9 / Sanitary 1.5D butt-weld 90° elbow',
  },
  {
    id: 'elbow-90-sr',
    label: '90° Short Radius Elbow (1.0×D)',
    labelMm: '90° Short Radius Elbow (1.0×D)',
    labelIn: '90° Short Radius Elbow (1.0×D)',
    stockAngleDeg: 90,
    clrMultiplierD: 1.0,
    defaultLegMm: 0,
    notes: 'Compact 1.0D tight-radius butt-weld 90° elbow',
  },
  {
    id: 'elbow-45-lr',
    label: '45° Long Radius Elbow (1.5×D)',
    labelMm: '45° Long Radius Elbow (1.5×D)',
    labelIn: '45° Long Radius Elbow (1.5×D)',
    stockAngleDeg: 45,
    clrMultiplierD: 1.5,
    defaultLegMm: 0,
    notes: 'Standard 45° 1.5D butt-weld elbow',
  },
  {
    id: 'return-180-lr',
    label: '180° Long Radius Return (1.5×D)',
    labelMm: '180° Long Radius Return (1.5×D)',
    labelIn: '180° Long Radius Return (1.5×D)',
    stockAngleDeg: 180,
    clrMultiplierD: 1.5,
    defaultLegMm: 0,
    notes: '180° butt-weld return (can be sliced into multiple bends)',
  },
  {
    id: 'jbend-90-2d',
    label: '90° Mandrel J-Bend (2.0×D + 6" legs)',
    labelMm: '90° Mandrel J-Bend (2.0×D + 150 mm legs)',
    labelIn: '90° Mandrel J-Bend (2.0×D + 6" legs)',
    stockAngleDeg: 90,
    clrMultiplierD: 2.0,
    defaultLegMm: 152.4,
    notes: 'Commercial automotive/exhaust mandrel J-bend with straight legs',
  },
  {
    id: 'ubend-180-2d',
    label: '180° Mandrel U-Bend (2.0×D + 6" legs)',
    labelMm: '180° Mandrel U-Bend (2.0×D + 150 mm legs)',
    labelIn: '180° Mandrel U-Bend (2.0×D + 6" legs)',
    stockAngleDeg: 180,
    clrMultiplierD: 2.0,
    defaultLegMm: 152.4,
    notes: 'Commercial 180° mandrel U-bend with straight tangent legs',
  },
  {
    id: 'donut-360-15d',
    label: '360° Mandrel Donut (1.5×D)',
    labelMm: '360° Mandrel Donut (1.5×D)',
    labelIn: '360° Mandrel Donut (1.5×D)',
    stockAngleDeg: 360,
    clrMultiplierD: 1.5,
    defaultLegMm: 0,
    notes: 'Full 360° welded/seamless mandrel donut for multi-angle slicing',
  },
  {
    id: 'donut-360-10d',
    label: '360° Tight Mandrel Donut (1.0×D)',
    labelMm: '360° Tight Mandrel Donut (1.0×D)',
    labelIn: '360° Tight Mandrel Donut (1.0×D)',
    stockAngleDeg: 360,
    clrMultiplierD: 1.0,
    defaultLegMm: 0,
    notes: 'Tight 1.0D full 360° donut for compact headers & tight routing',
  },
];

export interface SawKerfPreset {
  id: string;
  label: string;
  labelMm: string;
  labelIn: string;
  kerfMm: number;
  kerfIn: number;
  description: string;
  descMm: string;
  descIn: string;
}

export const SAW_KERF_PRESETS: SawKerfPreset[] = [
  {
    id: 'thin-disc',
    label: '1.0 mm Disc',
    labelMm: '1.0 mm Disc',
    labelIn: '0.040" Disc',
    kerfMm: 1.0,
    kerfIn: 0.04,
    description: 'Thin 1.0 mm cut-off wheel',
    descMm: 'Thin 1.0 mm angle grinder / cut-off wheel',
    descIn: 'Thin 0.040" angle grinder / cut-off wheel',
  },
  {
    id: 'bandsaw',
    label: 'Bandsaw',
    labelMm: '1.6 mm Band',
    labelIn: '1/16" Band',
    kerfMm: 1.6,
    kerfIn: 0.063,
    description: 'Horizontal / portable bandsaw blade',
    descMm: 'Horizontal / portable bandsaw blade (1.6 mm)',
    descIn: 'Horizontal / portable bandsaw blade (1/16" / 0.063")',
  },
  {
    id: 'cold-saw',
    label: 'Cold Saw',
    labelMm: '2.0 mm Cold',
    labelIn: '0.080" Cold',
    kerfMm: 2.0,
    kerfIn: 0.079,
    description: 'HSS / carbide circular cold saw blade',
    descMm: 'HSS / carbide circular cold saw blade (2.0 mm)',
    descIn: 'HSS / carbide circular cold saw blade (0.079")',
  },
  {
    id: 'abrasive-3-32',
    label: 'Chop 2.4 mm',
    labelMm: '2.4 mm Chop',
    labelIn: '3/32" Chop',
    kerfMm: 2.4,
    kerfIn: 0.094,
    description: 'Abrasive chop saw disc',
    descMm: 'Abrasive chop saw disc (2.4 mm)',
    descIn: 'Abrasive chop saw 3/32" disc (0.094")',
  },
  {
    id: 'abrasive-1-8',
    label: 'Chop 3.2 mm',
    labelMm: '3.2 mm Chop',
    labelIn: '1/8" Chop',
    kerfMm: 3.2,
    kerfIn: 0.125,
    description: 'Heavy abrasive chop saw disc',
    descMm: 'Heavy abrasive chop saw disc (3.2 mm)',
    descIn: 'Heavy abrasive chop saw 1/8" disc (0.125")',
  },
];

export const DEFAULT_TOOLING_PROFILES: TubeToolingProfile[] = [
  {
    id: 'jd2-175-550',
    name: 'JD2 Model 32 — 1.75" × 5.5" CLR (DOM)',
    clrMm: 139.7,
    minClampStraightMm: 101.6,
    dieStartOffsetMm: 0,
    mandrelType: 'none',
    springbackScale: 1.0,
    baseOffsetDeg: 0.5,
    materialId: 'mild-steel-a36',
    notes: 'Standard 4" clamp dead-leg on 1.75" DOM mild steel die',
  },
  {
    id: 'jd2-175-550-4130',
    name: 'JD2 Model 32 — 1.75" × 5.5" CLR (4130 Chromoly)',
    clrMm: 139.7,
    minClampStraightMm: 101.6,
    dieStartOffsetMm: 0,
    mandrelType: 'none',
    springbackScale: 1.12,
    baseOffsetDeg: 0.8,
    materialId: 'chromoly-4130',
    notes: 'Calibrated springback curve for 4130 normalized chromoly',
  },
  {
    id: 'protools-150-450',
    name: 'Pro-Tools 105HD — 1.50" × 4.5" CLR',
    clrMm: 114.3,
    minClampStraightMm: 88.9,
    dieStartOffsetMm: 0,
    mandrelType: 'none',
    springbackScale: 1.05,
    baseOffsetDeg: 0.4,
    materialId: 'chromoly-4130',
    notes: '3.5" clamp grip · 3.0×D draw die',
  },
  {
    id: 'baileigh-200-600',
    name: 'Baileigh RDB — 2.00" × 6.0" CLR',
    clrMm: 152.4,
    minClampStraightMm: 114.3,
    dieStartOffsetMm: 0,
    mandrelType: 'plug',
    springbackScale: 1.0,
    baseOffsetDeg: 0.3,
    materialId: 'mild-steel-a36',
    notes: '4.5" clamp block · rotary draw',
  },
  {
    id: 'mandrel-15d-44',
    name: 'CNC Mandrel Die — 1.75" × 1.5D Tight',
    clrMm: 66.68,
    minClampStraightMm: 76.2,
    dieStartOffsetMm: 0,
    mandrelType: 'ball',
    springbackScale: 0.85,
    baseOffsetDeg: 0.2,
    materialId: 'stainless-304',
    notes: 'Tight 1.5D mandrel die with ball mandrel & wiper',
  },
  {
    id: 'fia-45-135',
    name: 'FIA Art. 253 Die — 45.0 mm × 135 mm CLR (3×D)',
    clrMm: 135.0,
    minClampStraightMm: 100.0,
    dieStartOffsetMm: 0,
    mandrelType: 'none',
    springbackScale: 1.0,
    baseOffsetDeg: 0.6,
    materialId: 'cds-e355',
    notes: 'European metric 45 mm × 3.0×D main rollbar rotary-draw die for E355 CDS',
  },
  {
    id: 'fia-40-120',
    name: 'FIA Art. 253 Die — 40.0 mm × 120 mm CLR (3×D)',
    clrMm: 120.0,
    minClampStraightMm: 90.0,
    dieStartOffsetMm: 0,
    mandrelType: 'none',
    springbackScale: 1.0,
    baseOffsetDeg: 0.5,
    materialId: 'cds-e355',
    notes: 'European metric 40 mm × 3.0×D bracing/diagonal die for E355 CDS',
  },
];

export const DEFAULT_SHEET_TOOLING_PROFILES: SheetToolingProfile[] = [
  {
    id: 'brake-v16-mild',
    name: '88° Acute Punch + V16 Die (2mm Mild Steel)',
    process: 'air',
    vDieOpeningMm: 16,
    insideRadiusMm: 2.5,
    kFactorMode: 'auto',
    manualKFactor: 0.42,
    springbackScale: 1.0,
    materialId: 'mild-steel-a36',
    notes: 'Standard 8×T air-bend setup for 14ga–12ga mild steel',
  },
  {
    id: 'brake-v12-ss304',
    name: '86° Goose-Neck + V12 Die (304 Stainless)',
    process: 'air',
    vDieOpeningMm: 12,
    insideRadiusMm: 2.0,
    kFactorMode: 'auto',
    manualKFactor: 0.45,
    springbackScale: 1.18,
    materialId: 'stainless-304',
    notes: 'Higher springback compensation for 1.5–2.0 mm 304 SS',
  },
  {
    id: 'brake-v20-alu5052',
    name: 'R3.0 Radius Punch + V20 Die (5052-H32 Alu)',
    process: 'air',
    vDieOpeningMm: 20,
    insideRadiusMm: 3.0,
    kFactorMode: 'auto',
    manualKFactor: 0.40,
    springbackScale: 0.95,
    materialId: 'alu-5052-h32',
    notes: 'Generous radius prevents outer-fiber cracking in aluminum',
  },
  {
    id: 'folder-leaf-2mm',
    name: 'Box & Pan Folder — 2.0mm Leaf Apron',
    process: 'folder',
    vDieOpeningMm: 16,
    insideRadiusMm: 2.5,
    kFactorMode: 'auto',
    manualKFactor: 0.41,
    springbackScale: 1.08,
    materialId: 'mild-steel-a36',
    notes: 'Cantilever nose-bar folding with empirical springback offset',
  },
];

export const CAGE_STICK_PRESETS: Array<{
  id: string;
  system: 'mm' | 'in';
  shortLabel: string;
  label: string;
  lengthMm: number;
}> = [
  { id: '3m', system: 'mm', shortLabel: '3.0 m', label: '3.0 m Stick (3000 mm)', lengthMm: 3000 },
  { id: '4m', system: 'mm', shortLabel: '4.0 m', label: '4.0 m Stick (4000 mm)', lengthMm: 4000 },
  { id: '6m', system: 'mm', shortLabel: '6.0 m', label: '6.0 m Stick (6000 mm)', lengthMm: 6000 },
  { id: '7.5m', system: 'mm', shortLabel: '7.5 m', label: '7.5 m Stick (7500 mm)', lengthMm: 7500 },
  { id: '10ft', system: 'in', shortLabel: '10 ft', label: '10 ft Stick (120 in)', lengthMm: 3048 },
  { id: '12ft', system: 'in', shortLabel: '12 ft', label: '12 ft Stick (144 in)', lengthMm: 3657.6 },
  { id: '20ft', system: 'in', shortLabel: '20 ft', label: '20 ft Stick (240 in)', lengthMm: 6096 },
  { id: '24ft', system: 'in', shortLabel: '24 ft', label: '24 ft Stick (288 in)', lengthMm: 7315.2 },
];

const TUBE_PROFILE_DISPLAY_MM: Record<string, string> = {
  'jd2-175-550': 'JD2 Model 32 — 44.5 × 140 mm CLR (DOM)',
  'jd2-175-550-4130': 'JD2 Model 32 — 44.5 × 140 mm CLR (4130 Chromoly)',
  'protools-150-450': 'Pro-Tools 105HD — 38.1 × 114 mm CLR',
  'baileigh-200-600': 'Baileigh RDB — 50.8 × 152 mm CLR',
  'mandrel-15d-44': 'CNC Mandrel Die — 44.5 × 1.5D Tight',
  'fia-45-135': 'FIA Metric Die — 45.0 × 135 mm CLR (3×D)',
  'fia-40-120': 'FIA Metric Die — 40.0 × 120 mm CLR (3×D)',
};

const TUBE_PROFILE_DISPLAY_IN: Record<string, string> = {
  'jd2-175-550': 'JD2 Model 32 — 1.75" × 5.5" CLR (DOM)',
  'jd2-175-550-4130': 'JD2 Model 32 — 1.75" × 5.5" CLR (4130 Chromoly)',
  'protools-150-450': 'Pro-Tools 105HD — 1.50" × 4.5" CLR',
  'baileigh-200-600': 'Baileigh RDB — 2.00" × 6.0" CLR',
  'mandrel-15d-44': 'CNC Mandrel Die — 1.75" × 1.5D Tight',
  'fia-45-135': 'FIA Metric Die — 1.772" × 5.31" CLR (3×D)',
  'fia-40-120': 'FIA Metric Die — 1.575" × 4.72" CLR (3×D)',
};

export function formatTubeToolingName(
  profile: TubeToolingProfile,
  unit: 'mm' | 'in'
): string {
  if (unit === 'mm' && TUBE_PROFILE_DISPLAY_MM[profile.id]) {
    return TUBE_PROFILE_DISPLAY_MM[profile.id];
  }
  if (unit === 'in' && TUBE_PROFILE_DISPLAY_IN[profile.id]) {
    return TUBE_PROFILE_DISPLAY_IN[profile.id];
  }
  return profile.name;
}

const SHEET_PROFILE_DISPLAY_MM: Record<string, string> = {
  'brake-v16-mild': '88° Acute Punch + V16 Die (2.0 mm Mild Steel)',
  'brake-v12-ss304': '86° Goose-Neck + V12 Die (304 Stainless)',
  'brake-v20-alu5052': 'R3.0 Radius Punch + V20 Die (5052-H32 Alu)',
  'folder-leaf-2mm': 'Box & Pan Folder — 2.0 mm Leaf Apron',
};

const SHEET_PROFILE_DISPLAY_IN: Record<string, string> = {
  'brake-v16-mild': '88° Acute Punch + 0.630" V-Die (14ga Mild Steel)',
  'brake-v12-ss304': '86° Goose-Neck + 0.472" V-Die (304 Stainless)',
  'brake-v20-alu5052': 'R0.118" Punch + 0.787" V-Die (5052-H32 Alu)',
  'folder-leaf-2mm': 'Box & Pan Folder — 0.079" Leaf Apron',
};

export function formatSheetToolingName(
  profile: SheetToolingProfile,
  unit: 'mm' | 'in'
): string {
  if (unit === 'mm' && SHEET_PROFILE_DISPLAY_MM[profile.id]) {
    return SHEET_PROFILE_DISPLAY_MM[profile.id];
  }
  if (unit === 'in' && SHEET_PROFILE_DISPLAY_IN[profile.id]) {
    return SHEET_PROFILE_DISPLAY_IN[profile.id];
  }
  return profile.name;
}

export function mergeTubeToolingProfiles(stored: unknown): TubeToolingProfile[] {
  if (!Array.isArray(stored) || stored.length === 0) {
    return DEFAULT_TOOLING_PROFILES;
  }
  const valid = stored.filter(
    (p): p is TubeToolingProfile =>
      Boolean(p && typeof p === 'object' && typeof (p as TubeToolingProfile).id === 'string')
  );
  if (valid.length === 0) return DEFAULT_TOOLING_PROFILES;
  const existingIds = new Set(valid.map((p) => p.id));
  const missingDefaults = DEFAULT_TOOLING_PROFILES.filter((d) => !existingIds.has(d.id));
  return missingDefaults.length > 0 ? [...valid, ...missingDefaults] : valid;
}

export function getMaterialById(id: string): MaterialSpec {
  return MATERIAL_DATABASE.find((m) => m.id === id) ?? MATERIAL_DATABASE[0];
}
