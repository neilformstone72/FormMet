import {
  FastenerGradeId,
  FastenerGradeSpec,
  FastenerLubeCondition,
  FastenerMatrixRow,
  FastenerSizeSpec,
  FastenerThreadCoarseness,
  FastenerTorqueInput,
  FastenerTorqueResult,
  FastenerUnitStandard,
  MotorsportTorquePreset,
  TorqueStageStep,
} from '../types/engineering';

const PI = Math.PI;

function metricStressArea(dMm: number, pitchMm: number): number {
  const ds = dMm - 0.938194 * pitchMm;
  return (PI / 4) * ds * ds;
}

function imperialStressAreaMm2(dIn: number, tpi: number): number {
  const dsIn = dIn - 0.9743 / tpi;
  const areaIn2 = 0.785398 * dsIn * dsIn;
  return areaIn2 * 645.16;
}

export const FASTENER_SIZES: FastenerSizeSpec[] = [
  // Metric Coarse (ISO 261)
  {
    id: 'm5-0.8',
    standard: 'metric',
    coarseness: 'coarse',
    designation: 'M5 × 0.8',
    nominalDiaMm: 5,
    pitchMm: 0.8,
    stressAreaMm2: metricStressArea(5, 0.8),
    hexAcrossFlatsLabel: '8 mm',
    hexAcrossFlatsMm: 8,
    allenSocketLabel: '4 mm',
    tapDrillLabel: '4.2 mm',
    clearanceHoleMm: 5.5,
  },
  {
    id: 'm6-1.0',
    standard: 'metric',
    coarseness: 'coarse',
    designation: 'M6 × 1.0',
    nominalDiaMm: 6,
    pitchMm: 1.0,
    stressAreaMm2: metricStressArea(6, 1.0),
    hexAcrossFlatsLabel: '10 mm',
    hexAcrossFlatsMm: 10,
    allenSocketLabel: '5 mm',
    tapDrillLabel: '5.0 mm',
    clearanceHoleMm: 6.6,
  },
  {
    id: 'm8-1.25',
    standard: 'metric',
    coarseness: 'coarse',
    designation: 'M8 × 1.25',
    nominalDiaMm: 8,
    pitchMm: 1.25,
    stressAreaMm2: metricStressArea(8, 1.25),
    hexAcrossFlatsLabel: '13 mm',
    hexAcrossFlatsMm: 13,
    allenSocketLabel: '6 mm',
    tapDrillLabel: '6.8 mm',
    clearanceHoleMm: 9.0,
  },
  {
    id: 'm10-1.5',
    standard: 'metric',
    coarseness: 'coarse',
    designation: 'M10 × 1.5',
    nominalDiaMm: 10,
    pitchMm: 1.5,
    stressAreaMm2: metricStressArea(10, 1.5),
    hexAcrossFlatsLabel: '16 / 17 mm',
    hexAcrossFlatsMm: 16,
    allenSocketLabel: '8 mm',
    tapDrillLabel: '8.5 mm',
    clearanceHoleMm: 11.0,
  },
  {
    id: 'm12-1.75',
    standard: 'metric',
    coarseness: 'coarse',
    designation: 'M12 × 1.75',
    nominalDiaMm: 12,
    pitchMm: 1.75,
    stressAreaMm2: metricStressArea(12, 1.75),
    hexAcrossFlatsLabel: '18 / 19 mm',
    hexAcrossFlatsMm: 18,
    allenSocketLabel: '10 mm',
    tapDrillLabel: '10.2 mm',
    clearanceHoleMm: 13.5,
  },
  {
    id: 'm14-2.0',
    standard: 'metric',
    coarseness: 'coarse',
    designation: 'M14 × 2.0',
    nominalDiaMm: 14,
    pitchMm: 2.0,
    stressAreaMm2: metricStressArea(14, 2.0),
    hexAcrossFlatsLabel: '21 / 22 mm',
    hexAcrossFlatsMm: 21,
    allenSocketLabel: '12 mm',
    tapDrillLabel: '12.0 mm',
    clearanceHoleMm: 15.5,
  },
  {
    id: 'm16-2.0',
    standard: 'metric',
    coarseness: 'coarse',
    designation: 'M16 × 2.0',
    nominalDiaMm: 16,
    pitchMm: 2.0,
    stressAreaMm2: metricStressArea(16, 2.0),
    hexAcrossFlatsLabel: '24 mm',
    hexAcrossFlatsMm: 24,
    allenSocketLabel: '14 mm',
    tapDrillLabel: '14.0 mm',
    clearanceHoleMm: 17.5,
  },
  {
    id: 'm18-2.5',
    standard: 'metric',
    coarseness: 'coarse',
    designation: 'M18 × 2.5',
    nominalDiaMm: 18,
    pitchMm: 2.5,
    stressAreaMm2: metricStressArea(18, 2.5),
    hexAcrossFlatsLabel: '27 mm',
    hexAcrossFlatsMm: 27,
    allenSocketLabel: '14 mm',
    tapDrillLabel: '15.5 mm',
    clearanceHoleMm: 20.0,
  },
  {
    id: 'm20-2.5',
    standard: 'metric',
    coarseness: 'coarse',
    designation: 'M20 × 2.5',
    nominalDiaMm: 20,
    pitchMm: 2.5,
    stressAreaMm2: metricStressArea(20, 2.5),
    hexAcrossFlatsLabel: '30 mm',
    hexAcrossFlatsMm: 30,
    allenSocketLabel: '17 mm',
    tapDrillLabel: '17.5 mm',
    clearanceHoleMm: 22.0,
  },
  {
    id: 'm24-3.0',
    standard: 'metric',
    coarseness: 'coarse',
    designation: 'M24 × 3.0',
    nominalDiaMm: 24,
    pitchMm: 3.0,
    stressAreaMm2: metricStressArea(24, 3.0),
    hexAcrossFlatsLabel: '36 mm',
    hexAcrossFlatsMm: 36,
    allenSocketLabel: '19 mm',
    tapDrillLabel: '21.0 mm',
    clearanceHoleMm: 26.0,
  },

  // Metric Fine (Automotive / Motorsport Chassis & Engine)
  {
    id: 'm8-1.0',
    standard: 'metric',
    coarseness: 'fine',
    designation: 'M8 × 1.0 Fine',
    nominalDiaMm: 8,
    pitchMm: 1.0,
    stressAreaMm2: metricStressArea(8, 1.0),
    hexAcrossFlatsLabel: '13 mm',
    hexAcrossFlatsMm: 13,
    allenSocketLabel: '6 mm',
    tapDrillLabel: '7.0 mm',
    clearanceHoleMm: 9.0,
  },
  {
    id: 'm10-1.25',
    standard: 'metric',
    coarseness: 'fine',
    designation: 'M10 × 1.25 Fine',
    nominalDiaMm: 10,
    pitchMm: 1.25,
    stressAreaMm2: metricStressArea(10, 1.25),
    hexAcrossFlatsLabel: '14 / 17 mm',
    hexAcrossFlatsMm: 16,
    allenSocketLabel: '8 mm',
    tapDrillLabel: '8.8 mm',
    clearanceHoleMm: 11.0,
  },
  {
    id: 'm10-1.0',
    standard: 'metric',
    coarseness: 'fine',
    designation: 'M10 × 1.0 Ex-Fine',
    nominalDiaMm: 10,
    pitchMm: 1.0,
    stressAreaMm2: metricStressArea(10, 1.0),
    hexAcrossFlatsLabel: '14 / 17 mm',
    hexAcrossFlatsMm: 16,
    allenSocketLabel: '8 mm',
    tapDrillLabel: '9.0 mm',
    clearanceHoleMm: 11.0,
  },
  {
    id: 'm12-1.5',
    standard: 'metric',
    coarseness: 'fine',
    designation: 'M12 × 1.5 Fine',
    nominalDiaMm: 12,
    pitchMm: 1.5,
    stressAreaMm2: metricStressArea(12, 1.5),
    hexAcrossFlatsLabel: '17 / 19 mm',
    hexAcrossFlatsMm: 18,
    allenSocketLabel: '10 mm',
    tapDrillLabel: '10.5 mm',
    clearanceHoleMm: 13.5,
  },
  {
    id: 'm12-1.25',
    standard: 'metric',
    coarseness: 'fine',
    designation: 'M12 × 1.25 Ex-Fine',
    nominalDiaMm: 12,
    pitchMm: 1.25,
    stressAreaMm2: metricStressArea(12, 1.25),
    hexAcrossFlatsLabel: '17 / 19 mm',
    hexAcrossFlatsMm: 18,
    allenSocketLabel: '10 mm',
    tapDrillLabel: '10.8 mm',
    clearanceHoleMm: 13.5,
  },
  {
    id: 'm14-1.5',
    standard: 'metric',
    coarseness: 'fine',
    designation: 'M14 × 1.5 Fine',
    nominalDiaMm: 14,
    pitchMm: 1.5,
    stressAreaMm2: metricStressArea(14, 1.5),
    hexAcrossFlatsLabel: '21 / 22 mm',
    hexAcrossFlatsMm: 21,
    allenSocketLabel: '12 mm',
    tapDrillLabel: '12.5 mm',
    clearanceHoleMm: 15.5,
  },
  {
    id: 'm16-1.5',
    standard: 'metric',
    coarseness: 'fine',
    designation: 'M16 × 1.5 Fine',
    nominalDiaMm: 16,
    pitchMm: 1.5,
    stressAreaMm2: metricStressArea(16, 1.5),
    hexAcrossFlatsLabel: '24 mm',
    hexAcrossFlatsMm: 24,
    allenSocketLabel: '14 mm',
    tapDrillLabel: '14.5 mm',
    clearanceHoleMm: 17.5,
  },
  {
    id: 'm18-1.5',
    standard: 'metric',
    coarseness: 'fine',
    designation: 'M18 × 1.5 Fine',
    nominalDiaMm: 18,
    pitchMm: 1.5,
    stressAreaMm2: metricStressArea(18, 1.5),
    hexAcrossFlatsLabel: '27 mm',
    hexAcrossFlatsMm: 27,
    allenSocketLabel: '14 mm',
    tapDrillLabel: '16.5 mm',
    clearanceHoleMm: 20.0,
  },
  {
    id: 'm20-1.5',
    standard: 'metric',
    coarseness: 'fine',
    designation: 'M20 × 1.5 Fine',
    nominalDiaMm: 20,
    pitchMm: 1.5,
    stressAreaMm2: metricStressArea(20, 1.5),
    hexAcrossFlatsLabel: '30 mm',
    hexAcrossFlatsMm: 30,
    allenSocketLabel: '17 mm',
    tapDrillLabel: '18.5 mm',
    clearanceHoleMm: 22.0,
  },
  {
    id: 'm22-1.5',
    standard: 'metric',
    coarseness: 'fine',
    designation: 'M22 × 1.5 Hub/Axle',
    nominalDiaMm: 22,
    pitchMm: 1.5,
    stressAreaMm2: metricStressArea(22, 1.5),
    hexAcrossFlatsLabel: '32 / 34 mm',
    hexAcrossFlatsMm: 32,
    allenSocketLabel: '17 mm',
    tapDrillLabel: '20.5 mm',
    clearanceHoleMm: 24.0,
  },

  // Imperial UNC (Coarse)
  {
    id: '1/4-20',
    standard: 'imperial',
    coarseness: 'coarse',
    designation: '1/4"-20 UNC',
    nominalDiaMm: 6.35,
    pitchMm: 25.4 / 20,
    tpi: 20,
    stressAreaMm2: imperialStressAreaMm2(0.25, 20),
    hexAcrossFlatsLabel: '7/16"',
    hexAcrossFlatsMm: 11.11,
    allenSocketLabel: '3/16"',
    tapDrillLabel: '#7 (0.201")',
    clearanceHoleMm: 7.0,
  },
  {
    id: '5/16-18',
    standard: 'imperial',
    coarseness: 'coarse',
    designation: '5/16"-18 UNC',
    nominalDiaMm: 7.9375,
    pitchMm: 25.4 / 18,
    tpi: 18,
    stressAreaMm2: imperialStressAreaMm2(0.3125, 18),
    hexAcrossFlatsLabel: '1/2"',
    hexAcrossFlatsMm: 12.7,
    allenSocketLabel: '1/4"',
    tapDrillLabel: 'F (0.257")',
    clearanceHoleMm: 8.7,
  },
  {
    id: '3/8-16',
    standard: 'imperial',
    coarseness: 'coarse',
    designation: '3/8"-16 UNC',
    nominalDiaMm: 9.525,
    pitchMm: 25.4 / 16,
    tpi: 16,
    stressAreaMm2: imperialStressAreaMm2(0.375, 16),
    hexAcrossFlatsLabel: '9/16"',
    hexAcrossFlatsMm: 14.29,
    allenSocketLabel: '5/16"',
    tapDrillLabel: '5/16" (0.3125")',
    clearanceHoleMm: 10.3,
  },
  {
    id: '7/16-14',
    standard: 'imperial',
    coarseness: 'coarse',
    designation: '7/16"-14 UNC',
    nominalDiaMm: 11.1125,
    pitchMm: 25.4 / 14,
    tpi: 14,
    stressAreaMm2: imperialStressAreaMm2(0.4375, 14),
    hexAcrossFlatsLabel: '5/8"',
    hexAcrossFlatsMm: 15.88,
    allenSocketLabel: '3/8"',
    tapDrillLabel: 'U (0.368")',
    clearanceHoleMm: 11.9,
  },
  {
    id: '1/2-13',
    standard: 'imperial',
    coarseness: 'coarse',
    designation: '1/2"-13 UNC',
    nominalDiaMm: 12.7,
    pitchMm: 25.4 / 13,
    tpi: 13,
    stressAreaMm2: imperialStressAreaMm2(0.5, 13),
    hexAcrossFlatsLabel: '3/4"',
    hexAcrossFlatsMm: 19.05,
    allenSocketLabel: '3/8"',
    tapDrillLabel: '27/64" (0.422")',
    clearanceHoleMm: 13.9,
  },
  {
    id: '5/8-11',
    standard: 'imperial',
    coarseness: 'coarse',
    designation: '5/8"-11 UNC',
    nominalDiaMm: 15.875,
    pitchMm: 25.4 / 11,
    tpi: 11,
    stressAreaMm2: imperialStressAreaMm2(0.625, 11),
    hexAcrossFlatsLabel: '15/16"',
    hexAcrossFlatsMm: 23.81,
    allenSocketLabel: '1/2"',
    tapDrillLabel: '17/32" (0.531")',
    clearanceHoleMm: 17.1,
  },
  {
    id: '3/4-10',
    standard: 'imperial',
    coarseness: 'coarse',
    designation: '3/4"-10 UNC',
    nominalDiaMm: 19.05,
    pitchMm: 25.4 / 10,
    tpi: 10,
    stressAreaMm2: imperialStressAreaMm2(0.75, 10),
    hexAcrossFlatsLabel: '1-1/8"',
    hexAcrossFlatsMm: 28.58,
    allenSocketLabel: '5/8"',
    tapDrillLabel: '21/32" (0.656")',
    clearanceHoleMm: 20.6,
  },

  // Imperial UNF (Fine / AN / Chassis)
  {
    id: '1/4-28',
    standard: 'imperial',
    coarseness: 'fine',
    designation: '1/4"-28 UNF',
    nominalDiaMm: 6.35,
    pitchMm: 25.4 / 28,
    tpi: 28,
    stressAreaMm2: imperialStressAreaMm2(0.25, 28),
    hexAcrossFlatsLabel: '7/16"',
    hexAcrossFlatsMm: 11.11,
    allenSocketLabel: '3/16"',
    tapDrillLabel: '#3 (0.213")',
    clearanceHoleMm: 7.0,
  },
  {
    id: '5/16-24',
    standard: 'imperial',
    coarseness: 'fine',
    designation: '5/16"-24 UNF',
    nominalDiaMm: 7.9375,
    pitchMm: 25.4 / 24,
    tpi: 24,
    stressAreaMm2: imperialStressAreaMm2(0.3125, 24),
    hexAcrossFlatsLabel: '1/2"',
    hexAcrossFlatsMm: 12.7,
    allenSocketLabel: '1/4"',
    tapDrillLabel: 'I (0.272")',
    clearanceHoleMm: 8.7,
  },
  {
    id: '3/8-24',
    standard: 'imperial',
    coarseness: 'fine',
    designation: '3/8"-24 UNF',
    nominalDiaMm: 9.525,
    pitchMm: 25.4 / 24,
    tpi: 24,
    stressAreaMm2: imperialStressAreaMm2(0.375, 24),
    hexAcrossFlatsLabel: '9/16"',
    hexAcrossFlatsMm: 14.29,
    allenSocketLabel: '5/16"',
    tapDrillLabel: 'Q (0.332")',
    clearanceHoleMm: 10.3,
  },
  {
    id: '7/16-20',
    standard: 'imperial',
    coarseness: 'fine',
    designation: '7/16"-20 UNF',
    nominalDiaMm: 11.1125,
    pitchMm: 25.4 / 20,
    tpi: 20,
    stressAreaMm2: imperialStressAreaMm2(0.4375, 20),
    hexAcrossFlatsLabel: '5/8"',
    hexAcrossFlatsMm: 15.88,
    allenSocketLabel: '3/8"',
    tapDrillLabel: '25/64" (0.391")',
    clearanceHoleMm: 11.9,
  },
  {
    id: '1/2-20',
    standard: 'imperial',
    coarseness: 'fine',
    designation: '1/2"-20 UNF',
    nominalDiaMm: 12.7,
    pitchMm: 25.4 / 20,
    tpi: 20,
    stressAreaMm2: imperialStressAreaMm2(0.5, 20),
    hexAcrossFlatsLabel: '3/4"',
    hexAcrossFlatsMm: 19.05,
    allenSocketLabel: '3/8"',
    tapDrillLabel: '29/64" (0.453")',
    clearanceHoleMm: 13.9,
  },
  {
    id: '9/16-18',
    standard: 'imperial',
    coarseness: 'fine',
    designation: '9/16"-18 UNF',
    nominalDiaMm: 14.2875,
    pitchMm: 25.4 / 18,
    tpi: 18,
    stressAreaMm2: imperialStressAreaMm2(0.5625, 18),
    hexAcrossFlatsLabel: '13/16"',
    hexAcrossFlatsMm: 20.64,
    allenSocketLabel: '7/16"',
    tapDrillLabel: '33/64" (0.516")',
    clearanceHoleMm: 15.5,
  },
  {
    id: '5/8-18',
    standard: 'imperial',
    coarseness: 'fine',
    designation: '5/8"-18 UNF',
    nominalDiaMm: 15.875,
    pitchMm: 25.4 / 18,
    tpi: 18,
    stressAreaMm2: imperialStressAreaMm2(0.625, 18),
    hexAcrossFlatsLabel: '15/16"',
    hexAcrossFlatsMm: 23.81,
    allenSocketLabel: '1/2"',
    tapDrillLabel: '37/64" (0.578")',
    clearanceHoleMm: 17.1,
  },
  {
    id: '3/4-16',
    standard: 'imperial',
    coarseness: 'fine',
    designation: '3/4"-16 UNF',
    nominalDiaMm: 19.05,
    pitchMm: 25.4 / 16,
    tpi: 16,
    stressAreaMm2: imperialStressAreaMm2(0.75, 16),
    hexAcrossFlatsLabel: '1-1/8"',
    hexAcrossFlatsMm: 28.58,
    allenSocketLabel: '5/8"',
    tapDrillLabel: '11/16" (0.688")',
    clearanceHoleMm: 20.6,
  },
];

export const FASTENER_GRADES: FastenerGradeSpec[] = [
  {
    id: '4.6',
    standard: 'metric',
    label: 'Class 4.6 (Mild Steel)',
    shortLabel: '4.6',
    proofMPa: 225,
    yieldMPa: 240,
    utsMPa: 400,
    headMarking: 'Stamped "4.6"',
    typicalUse: 'Non-structural trim, guards, light brackets',
    defaultTargetUtilPct: 80,
  },
  {
    id: '8.8',
    standard: 'metric',
    label: 'Class 8.8 (Medium Carbon Q&T)',
    shortLabel: '8.8',
    proofMPa: 580,
    yieldMPa: 640,
    utsMPa: 800,
    headMarking: 'Stamped "8.8"',
    typicalUse: 'General chassis brackets, cage footplates, body mounts',
    defaultTargetUtilPct: 88,
  },
  {
    id: '10.9',
    standard: 'metric',
    label: 'Class 10.9 (Alloy Steel High-Tensile)',
    shortLabel: '10.9',
    proofMPa: 830,
    yieldMPa: 940,
    utsMPa: 1040,
    headMarking: 'Stamped "10.9"',
    typicalUse: 'Suspension clevises, 4-link, bellhousing, engine mounts',
    defaultTargetUtilPct: 90,
  },
  {
    id: '12.9',
    standard: 'metric',
    label: 'Class 12.9 (Alloy Ultra-High Tensile)',
    shortLabel: '12.9',
    proofMPa: 970,
    yieldMPa: 1100,
    utsMPa: 1220,
    headMarking: 'Stamped "12.9" (SHCS)',
    typicalUse: 'Driveshaft flanges, flywheels, caliper mounts, hub carriers',
    defaultTargetUtilPct: 90,
  },
  {
    id: 'a2-70',
    standard: 'metric',
    label: 'A2-70 / 304 Stainless',
    shortLabel: 'A2-70',
    proofMPa: 410,
    yieldMPa: 450,
    utsMPa: 700,
    headMarking: 'Stamped "A2-70"',
    typicalUse: 'Corrosion-resistant covers, mudflaps, exhaust hangers',
    defaultTargetUtilPct: 68,
  },
  {
    id: 'a4-80',
    standard: 'metric',
    label: 'A4-80 / 316 High-Strength SS',
    shortLabel: 'A4-80',
    proofMPa: 540,
    yieldMPa: 600,
    utsMPa: 800,
    headMarking: 'Stamped "A4-80"',
    typicalUse: 'Marine/underbody mounts, exhaust & turbo hardware',
    defaultTargetUtilPct: 68,
  },

  // Imperial SAE / ARP
  {
    id: 'gr5',
    standard: 'imperial',
    label: 'SAE Grade 5 (3 Radial Lines)',
    shortLabel: 'Gr 5',
    proofMPa: 586,
    yieldMPa: 634,
    utsMPa: 827,
    headMarking: '3 Radial Lines',
    typicalUse: 'General fabrication, light brackets, body mounts',
    defaultTargetUtilPct: 88,
  },
  {
    id: 'gr8',
    standard: 'imperial',
    label: 'SAE Grade 8 (6 Radial Lines)',
    shortLabel: 'Gr 8',
    proofMPa: 827,
    yieldMPa: 896,
    utsMPa: 1034,
    headMarking: '6 Radial Lines',
    typicalUse: '4-link brackets, suspension arms, rollcage & harness mounts',
    defaultTargetUtilPct: 90,
  },
  {
    id: 'arp-8740',
    standard: 'imperial',
    label: 'ARP 8740 Chrome-Moly (180 ksi)',
    shortLabel: 'ARP 8740',
    proofMPa: 1034,
    yieldMPa: 1103,
    utsMPa: 1241,
    headMarking: 'ARP 12-pt / Hex',
    typicalUse: 'High Performance head studs, main studs, flywheel & rod bolts',
    defaultTargetUtilPct: 82,
  },
  {
    id: 'arp-2000',
    standard: 'imperial',
    label: 'ARP2000 Alloy (220 ksi)',
    shortLabel: 'ARP2000',
    proofMPa: 1276,
    yieldMPa: 1344,
    utsMPa: 1517,
    headMarking: 'ARP2000',
    typicalUse: 'Motorsport con-rod bolts, boosted head studs, diff carriers',
    defaultTargetUtilPct: 82,
  },
  {
    id: 'ss-316',
    standard: 'imperial',
    label: '18-8 / 316 Stainless (AN/Trim)',
    shortLabel: 'SS 316',
    proofMPa: 380,
    yieldMPa: 414,
    utsMPa: 586,
    headMarking: 'Smooth / 316',
    typicalUse: 'Firewall, fluid clamps, non-structural stainless trim',
    defaultTargetUtilPct: 68,
  },
];

export const LUBE_COEFFICIENTS: Record<
  FastenerLubeCondition,
  {
    label: string;
    shortLabel: string;
    muThread: number;
    muUnderhead: number;
    note: string;
  }
> = {
  'dry-zinc': {
    label: 'Dry / Unlubricated (Clean Zinc / Black Oxide)',
    shortLabel: 'Dry / Zinc',
    muThread: 0.16,
    muUnderhead: 0.16,
    note: 'Higher friction scatter (±25%); verify threads are burr-free and clean.',
  },
  'lightly-oiled': {
    label: 'Lightly Oiled (30W Engine Oil / DIN Standard)',
    shortLabel: 'Lightly Oiled',
    muThread: 0.135,
    muUnderhead: 0.135,
    note: 'Standard DIN/ISO & OEM assembly condition; consistent clamp load.',
  },
  'moly-arp': {
    label: 'Moly Assembly Lube / ARP Ultra-Torque',
    shortLabel: 'Moly / ARP',
    muThread: 0.105,
    muUnderhead: 0.105,
    note: 'Low friction (~25–30% less torque for equal preload). Never use dry torque specs with Moly!',
  },
  'anti-seize': {
    label: 'Anti-Seize Compound (Nickel / Copper)',
    shortLabel: 'Anti-Seize',
    muThread: 0.115,
    muUnderhead: 0.115,
    note: 'Mandatory on stainless steel (A2/A4) and exhaust/turbo fasteners to prevent thread galling.',
  },
  threadlocker: {
    label: 'Liquid Threadlocker (Loctite 242/271 Wet)',
    shortLabel: 'Threadlocker',
    muThread: 0.14,
    muUnderhead: 0.145,
    note: 'Acts as mild lubricant while wet; torque immediately before anaerobic cure begins.',
  },
};

export function createDefaultTorqueInput(
  standard: FastenerUnitStandard = 'metric'
): FastenerTorqueInput {
  if (standard === 'imperial') {
    return {
      standard: 'imperial',
      coarseness: 'fine',
      sizeId: '3/8-24',
      gradeId: 'gr8',
      lube: 'lightly-oiled',
      method: 'multi-stage-torque',
      targetUtilPct: 90,
      gripLengthMm: 25,
    };
  }
  return {
    standard: 'metric',
    coarseness: 'coarse',
    sizeId: 'm10-1.5',
    gradeId: '10.9',
    lube: 'lightly-oiled',
    method: 'multi-stage-torque',
    targetUtilPct: 90,
    gripLengthMm: 25,
  };
}

export function getSizesForFilter(
  standard: FastenerUnitStandard,
  coarseness: FastenerThreadCoarseness
): FastenerSizeSpec[] {
  return FASTENER_SIZES.filter(
    (s) => s.standard === standard && s.coarseness === coarseness
  );
}

export function getGradesForStandard(
  standard: FastenerUnitStandard
): FastenerGradeSpec[] {
  return FASTENER_GRADES.filter((g) => g.standard === standard);
}

function roundTorqueNm(nm: number): number {
  if (nm < 10) return Number(nm.toFixed(1));
  if (nm < 50) return Number(nm.toFixed(1));
  return Math.round(nm);
}

export function calculateFastenerTorque(
  input: FastenerTorqueInput
): FastenerTorqueResult {
  const sizes = getSizesForFilter(input.standard, input.coarseness);
  const size =
    sizes.find((s) => s.id === input.sizeId) ??
    FASTENER_SIZES.find((s) => s.id === input.sizeId) ??
    sizes[0] ??
    FASTENER_SIZES[0];

  const grades = getGradesForStandard(input.standard);
  const grade =
    grades.find((g) => g.id === input.gradeId) ?? grades[0] ?? FASTENER_GRADES[0];

  const lubeSpec = LUBE_COEFFICIENTS[input.lube];
  const muG = lubeSpec.muThread;
  const muK = lubeSpec.muUnderhead;

  // VDI 2230 / ISO 16047 Geometry
  const d = size.nominalDiaMm;
  const P = size.pitchMm;
  const d2 = d - 0.649519 * P; // Pitch diameter
  const dh = size.clearanceHoleMm;
  const dw = size.hexAcrossFlatsMm;
  const dKm = (dw + dh) / 2;

  // Equivalent tensile stress diameter
  const As = size.stressAreaMm2;
  const ds = Math.sqrt((4 * As) / PI);

  // Thread torque lever arm per unit force (mm)
  const threadLeverMm = 0.159155 * P + 0.57735 * d2 * muG;
  // Bearing friction lever arm per unit force (mm)
  const headLeverMm = (dKm / 2) * muK;
  const totalLeverMm = threadLeverMm + headLeverMm;

  // Nut factor K (T = K * D * F)
  const nutFactorK = totalLeverMm / d;

  // Combined tensile + torsional von Mises shear factor during wrenching
  const kTau = (4 * threadLeverMm) / ds;
  const vonMisesFactor = Math.sqrt(1 + 3 * kTau * kTau);

  const util = Math.max(40, Math.min(100, input.targetUtilPct)) / 100;

  // In Torque+Angle, angle stage relieves peak torsional twist factor slightly and targets axial clamp directly
  const effectiveYieldReduction =
    input.method === 'torque-angle' ? 1 + (vonMisesFactor - 1) * 0.55 : vonMisesFactor;

  const axialStressMPa = (grade.yieldMPa * util) / effectiveYieldReduction;
  const clampLoadN = axialStressMPa * As;
  const clampLoadKN = clampLoadN / 1000;
  const clampLoadLbf = clampLoadN * 0.224809;

  // Proof & full yield loads
  const proofLoadKN = (grade.proofMPa * As) / 1000;
  const yieldLoadKN = (grade.yieldMPa * As) / 1000;

  // Tightening torque (N*m) = F(N) * totalLever(mm) / 1000
  const finalTorqueNmRaw = (clampLoadN * totalLeverMm) / 1000;
  const finalTorqueNm = roundTorqueNm(finalTorqueNmRaw);
  const finalTorqueLbFt = Number((finalTorqueNmRaw * 0.737562).toFixed(1));
  const finalTorqueLbIn = Math.round(finalTorqueNmRaw * 8.85075);
  const finalTorqueKgfM = Number((finalTorqueNmRaw / 9.80665).toFixed(2));

  // Max safe torque (100% von Mises yield)
  const maxClampN = (grade.yieldMPa * As) / vonMisesFactor;
  const maxSafeTorqueNm = roundTorqueNm((maxClampN * totalLeverMm) / 1000);

  // Snug torque (35% of target clamp for Torque+Angle seating, 40% for Stage 1)
  const snugFraction = input.method === 'torque-angle' ? 0.35 : 0.4;
  const snugTorqueNmRaw = finalTorqueNmRaw * snugFraction;
  const snugTorqueNm = roundTorqueNm(snugTorqueNmRaw);
  const snugTorqueLbFt = Number((snugTorqueNmRaw * 0.737562).toFixed(1));
  const snugTorqueLbIn = Math.round(snugTorqueNmRaw * 8.85075);

  // Elastic bolt stretch & required turn angle from snug to target preload
  const E_bolt = 205000; // Steel MPa (stainless ~193000)
  const E_eff =
    grade.id === 'a2-70' || grade.id === 'a4-80' || grade.id === 'ss-316'
      ? 193000
      : E_bolt;
  const gripMm = Math.max(d * 0.8, Math.min(250, input.gripLengthMm || d * 2.5));
  // Effective stretch length includes thread & head compliance (~0.8*d)
  const lEffMm = gripMm + 0.8 * d;
  const boltCompliance = lEffMm / (E_eff * As); // mm/N
  // Clamped steel joint compliance (~25% of bolt compliance for typical stiff steel flange)
  const jointCompliance = boltCompliance * 0.3;

  const deltaForceN = clampLoadN * (1 - snugFraction);
  const boltStretchMm = clampLoadN * boltCompliance;
  const boltStretchIn = boltStretchMm / 25.4;

  const deltaTotalAxialMm = deltaForceN * (boltCompliance + jointCompliance);
  // Raw elastic turn angle + empirical bedding/seating compensation (+15 deg)
  const rawAngleDeg = (deltaTotalAxialMm / P) * 360 + 15;
  // Round to nearest practical 5 degrees
  const turnAngleDeg = Math.max(
    25,
    Math.min(180, Math.round(rawAngleDeg / 5) * 5)
  );
  const hexFlatsEquiv = Number((turnAngleDeg / 60).toFixed(2));

  // Minimum thread engagement depth (1.0xD steel, 1.8xD aluminum)
  const minSteelEngageMm = Number((d * 1.0).toFixed(1));
  const minAluminumEngageMm = Number((d * 1.8).toFixed(1));

  // Build tightening stages
  const stages: TorqueStageStep[] = [];
  if (input.method === 'torque-angle') {
    const step1Nm = snugTorqueNm;
    const step1LbFt = snugTorqueLbFt;
    const step1LbIn = snugTorqueLbIn;
    if (turnAngleDeg > 90) {
      const halfAngle = Math.round(turnAngleDeg / 2 / 5) * 5;
      const remAngle = turnAngleDeg - halfAngle;
      stages.push(
        {
          stepNumber: 1,
          title: 'Stage 1 — Seat & Snug',
          actionType: 'torque',
          torqueNm: step1Nm,
          torqueLbFt: step1LbFt,
          torqueLbIn: step1LbIn,
          instruction: `Run fasteners down by hand, then torque in star/cross sequence to ${step1Nm} N·m (${step1LbFt} lb-ft) to seat flanges flat.`,
        },
        {
          stepNumber: 2,
          title: 'Stage 2 — First Angle Pass',
          actionType: 'angle',
          angleDeg: halfAngle,
          hexFlats: Number((halfAngle / 60).toFixed(2)),
          instruction: `Paint witness mark at 12 o'clock on each bolt head. Turn +${halfAngle}° (${(halfAngle / 60).toFixed(1)} hex flats) in cross sequence.`,
        },
        {
          stepNumber: 3,
          title: 'Stage 3 — Final Angle Pass',
          actionType: 'angle',
          angleDeg: remAngle,
          hexFlats: Number((remAngle / 60).toFixed(2)),
          instruction: `Complete final +${remAngle}° turn (total +${turnAngleDeg}° from snug) in one smooth continuous sweep. Do not check with a torque wrench afterward.`,
        }
      );
    } else {
      stages.push(
        {
          stepNumber: 1,
          title: 'Stage 1 — Seat & Snug',
          actionType: 'torque',
          torqueNm: step1Nm,
          torqueLbFt: step1LbFt,
          torqueLbIn: step1LbIn,
          instruction: `Seat mating faces flush in cross/inside-out order to ${step1Nm} N·m (${step1LbFt} lb-ft).`,
        },
        {
          stepNumber: 2,
          title: 'Stage 2 — Calibrated Angle Turn',
          actionType: 'angle',
          angleDeg: turnAngleDeg,
          hexFlats: hexFlatsEquiv,
          instruction: `Mark head & flange with paint pen, then turn +${turnAngleDeg}° (${hexFlatsEquiv} hex flats) in one smooth pull to achieve ${clampLoadKN.toFixed(1)} kN preload.`,
        },
        {
          stepNumber: 3,
          title: 'Stage 3 — Witness Verify',
          actionType: 'check',
          instruction: `Confirm all paint marks rotated uniformly by ${turnAngleDeg}° (~${boltStretchMm.toFixed(3)} mm elastic bolt stretch).`,
        }
      );
    }
  } else {
    const s1Nm = roundTorqueNm(finalTorqueNmRaw * 0.4);
    const s1LbFt = Number((s1Nm * 0.737562).toFixed(1));
    const s1LbIn = Math.round(s1Nm * 8.85075);

    const s2Nm = roundTorqueNm(finalTorqueNmRaw * 0.75);
    const s2LbFt = Number((s2Nm * 0.737562).toFixed(1));
    const s2LbIn = Math.round(s2Nm * 8.85075);

    stages.push(
      {
        stepNumber: 1,
        title: 'Stage 1 — 40% Snug Seating',
        actionType: 'torque',
        torqueNm: s1Nm,
        torqueLbFt: s1LbFt,
        torqueLbIn: s1LbIn,
        instruction: `Tighten in crisp cross/inside-out sequence to ${s1Nm} N·m (${s1LbFt} lb-ft) to draw plates together evenly.`,
      },
      {
        stepNumber: 2,
        title: 'Stage 2 — 75% Preload',
        actionType: 'torque',
        torqueNm: s2Nm,
        torqueLbFt: s2LbFt,
        torqueLbIn: s2LbIn,
        instruction: `Pull in cross sequence to ${s2Nm} N·m (${s2LbFt} lb-ft). Ensure bolt/nut moves smoothly without stick-slip.`,
      },
      {
        stepNumber: 3,
        title: 'Stage 3 — 100% Final Torque',
        actionType: 'torque',
        torqueNm: finalTorqueNm,
        torqueLbFt: finalTorqueLbFt,
        torqueLbIn: finalTorqueLbIn,
        instruction: `Final pass to ${finalTorqueNm} N·m (${finalTorqueLbFt} lb-ft), then do one verification pass at the same setting and apply tamper-seal paint.`,
      }
    );
  }

  // Engineering warnings
  const warnings: string[] = [];
  if (
    (grade.id === 'a2-70' || grade.id === 'a4-80' || grade.id === 'ss-316') &&
    input.lube !== 'anti-seize' &&
    input.lube !== 'moly-arp'
  ) {
    warnings.push(
      `Stainless steel (${grade.shortLabel}) galls/seizes readily without anti-seize or moly paste. Switch lube condition to Anti-Seize and torque slowly.`
    );
  }
  if (input.lube === 'moly-arp') {
    warnings.push(
      `Moly/ARP lube lowers friction to μ=${muG.toFixed(3)}. Torque is ~25–30% lower than dry spec—do NOT apply dry torque tables with moly lube or bolts will stretch/snap.`
    );
  }
  if (grade.id === '12.9' && input.lube === 'dry-zinc') {
    warnings.push(
      `Class 12.9 fasteners should never be acid-pickled or electro-zinc plated unless baked for hydrogen embrittlement relief; use black-oxide/oiled or Geomet finish.`
    );
  }
  if (input.targetUtilPct >= 95 && input.method === 'torque-angle') {
    warnings.push(
      `At ${input.targetUtilPct}% utilization in Torque+Angle mode, bolts approach or enter Torque-to-Yield (TTY). Inspect thread pitch/necking or replace after single use.`
    );
  }
  if (d >= 10 && input.method === 'multi-stage-torque') {
    warnings.push(
      `For M10+ / 3/8"+ structural suspension & drivetrain joints, consider switching to Torque + Angle (+${turnAngleDeg}° from ${snugTorqueNm} N·m snug) to halve clamp-load scatter.`
    );
  }

  return {
    size,
    grade,
    lubeLabel: lubeSpec.label,
    muThread: muG,
    muUnderhead: muK,
    nutFactorK: Number(nutFactorK.toFixed(3)),
    finalTorqueNm,
    finalTorqueLbFt,
    finalTorqueLbIn,
    finalTorqueKgfM,
    snugTorqueNm,
    snugTorqueLbFt,
    snugTorqueLbIn,
    clampLoadKN: Number(clampLoadKN.toFixed(2)),
    clampLoadLbf: Math.round(clampLoadLbf),
    proofLoadKN: Number(proofLoadKN.toFixed(2)),
    yieldLoadKN: Number(yieldLoadKN.toFixed(2)),
    maxSafeTorqueNm,
    turnAngleDeg,
    hexFlatsEquiv,
    boltStretchMm: Number(boltStretchMm.toFixed(3)),
    boltStretchIn: Number(boltStretchIn.toFixed(4)),
    minAluminumEngageMm,
    minSteelEngageMm,
    stages,
    warnings,
  };
}

export function buildFastenerComparisonMatrix(
  standard: FastenerUnitStandard,
  coarseness: FastenerThreadCoarseness,
  lube: FastenerLubeCondition,
  gripLengthMm: number
): FastenerMatrixRow[] {
  const sizes = getSizesForFilter(standard, coarseness);
  const grades =
    standard === 'metric'
      ? (['8.8', '10.9', '12.9', 'a4-80'] as FastenerGradeId[])
      : (['gr5', 'gr8', 'arp-8740', 'arp-2000'] as FastenerGradeId[]);

  return sizes.map((size) => ({
    size,
    cells: grades.map((gradeId) => {
      const gradeSpec = FASTENER_GRADES.find((g) => g.id === gradeId)!;
      const res = calculateFastenerTorque({
        standard,
        coarseness,
        sizeId: size.id,
        gradeId,
        lube,
        method: 'multi-stage-torque',
        targetUtilPct: gradeSpec.defaultTargetUtilPct,
        gripLengthMm,
      });
      return {
        gradeId,
        gradeLabel: gradeSpec.shortLabel,
        torqueNm: res.finalTorqueNm,
        torqueLbFt: res.finalTorqueLbFt,
        torqueLbIn: res.finalTorqueLbIn,
        clampLoadKN: res.clampLoadKN,
        snugNm: res.snugTorqueNm,
        angleDeg: res.turnAngleDeg,
      };
    }),
  }));
}

export const MOTORSPORT_TORQUE_PRESETS: MotorsportTorquePreset[] = [
  {
    id: 'head-tty-m11-109',
    category: 'engine',
    title: 'Cylinder Head Bolts — M11 / M12 Torque-to-Yield (TTY)',
    fastenerDesc: 'M12 × 1.5 / M11 × 2.0 (OEM / Multi-Layer Steel Gasket)',
    gradeLabel: 'Class 10.9 TTY',
    lubeNote: 'Light clean engine oil on threads & underhead washer',
    pattern: 'Inside-out spiral (center pair out to corners)',
    stages: [
      { label: 'Stage 1', spec: '30 N·m (22 lb-ft)' },
      { label: 'Stage 2', spec: '60 N·m (44 lb-ft)' },
      { label: 'Stage 3', spec: '+90° Turn' },
      { label: 'Stage 4', spec: '+90° Turn' },
    ],
    shopNote:
      'Blow blind head-bolt holes dry with compressed air first—trapped oil hydraulic-locks and cracks blocks. Single-use TTY bolts must be replaced after removal.',
    reusable: false,
    linkedQuery: {
      standard: 'metric',
      coarseness: 'fine',
      sizeId: 'm12-1.5',
      gradeId: '10.9',
      lube: 'lightly-oiled',
      method: 'torque-angle',
      targetUtilPct: 95,
      gripLengthMm: 75,
    },
  },
  {
    id: 'head-arp2000',
    category: 'engine',
    title: 'Cylinder Head Studs — ARP 2000 / 8740 (7/16" or M11)',
    fastenerDesc: '7/16"-20 UNF or M11 × 1.25 Stud & 12-pt Nut',
    gradeLabel: 'ARP2000 (220 ksi)',
    lubeNote: 'ARP Ultra-Torque Moly on nut threads & hardened washer face',
    pattern: 'Inside-out spiral in 3 equal steps',
    stages: [
      { label: 'Stage 1', spec: '38 N·m (28 lb-ft)' },
      { label: 'Stage 2', spec: '75 N·m (55 lb-ft)' },
      { label: 'Stage 3', spec: '108 N·m (80 lb-ft)' },
    ],
    shopNote:
      'Screw studs hand-tight ONLY into block (never bottom-jam with Allen key). Cycle-torque 3× on new studs to burnish nut/washer surfaces for repeatable preload.',
    reusable: true,
    linkedQuery: {
      standard: 'imperial',
      coarseness: 'fine',
      sizeId: '7/16-20',
      gradeId: 'arp-2000',
      lube: 'moly-arp',
      method: 'multi-stage-torque',
      targetUtilPct: 82,
      gripLengthMm: 75,
    },
  },
  {
    id: 'conrod-38-arp',
    category: 'engine',
    title: 'Connecting Rod Cap Bolts — 3/8"-24 UNF / M10 High-RPM',
    fastenerDesc: '3/8"-24 UNF 12-pt Cap Screw',
    gradeLabel: 'ARP2000 / 12.9',
    lubeNote: 'ARP Ultra-Torque Moly under head & threads',
    pattern: 'Alternate cap bolts evenly to seat dowels',
    stages: [
      { label: 'Stage 1', spec: '27 N·m (20 lb-ft) snug' },
      { label: 'Stage 2', spec: '61–68 N·m (45–50 lb-ft) OR +55°' },
      { label: 'Stretch Target', spec: '0.0055"–0.0062" (0.14–0.16 mm)' },
    ],
    shopNote:
      'Always measure bolt stretch with a rod bolt stretch gauge when accessible—stretch is 5× more accurate than a torque wrench alone.',
    reusable: true,
    linkedQuery: {
      standard: 'imperial',
      coarseness: 'fine',
      sizeId: '3/8-24',
      gradeId: 'arp-2000',
      lube: 'moly-arp',
      method: 'torque-angle',
      targetUtilPct: 84,
      gripLengthMm: 32,
    },
  },
  {
    id: 'main-caps-m10-109',
    category: 'engine',
    title: 'Main Bearing Cap Bolts — M10 × 1.5 / 7/16" Cross-Bolted',
    fastenerDesc: 'M10 × 1.5 (Class 10.9 / 12.9)',
    gradeLabel: 'Class 10.9',
    lubeNote: 'Light engine oil on threads & cap seat',
    pattern: 'Center main cap outward; inner bolts before outer',
    stages: [
      { label: 'Stage 1', spec: '25 N·m (18 lb-ft)' },
      { label: 'Stage 2', spec: '50 N·m (37 lb-ft)' },
      { label: 'Stage 3', spec: '+60° (1 Hex Flat)' },
    ],
    shopNote:
      'Tap caps down gently with a dead-blow mallet before Stage 1 so locating dowels/registers never bind.',
    reusable: false,
    linkedQuery: {
      standard: 'metric',
      coarseness: 'coarse',
      sizeId: 'm10-1.5',
      gradeId: '10.9',
      lube: 'lightly-oiled',
      method: 'torque-angle',
      targetUtilPct: 92,
      gripLengthMm: 55,
    },
  },
  {
    id: 'flywheel-m10-129',
    category: 'drivetrain',
    title: 'Flywheel to Crankshaft Bolts — M10 × 1.0 / 7/16"-20',
    fastenerDesc: 'M10 × 1.0 Extra-Fine / 7/16"-20 Low-Head',
    gradeLabel: 'Class 12.9 / ARP 8740',
    lubeNote: 'Loctite 242/271 on clean, degreased crank threads (moly under head if flanged)',
    pattern: 'Strict star / criss-cross pattern',
    stages: [
      { label: 'Stage 1', spec: '30 N·m (22 lb-ft)' },
      { label: 'Stage 2', spec: '65 N·m (48 lb-ft)' },
      { label: 'Stage 3', spec: '90–98 N·m (66–72 lb-ft) or +45°' },
    ],
    shopNote:
      'Brake-clean crank holes thoroughly so threadlocker cures reliably—oil inside crank flange holes defeats Loctite.',
    reusable: false,
    linkedQuery: {
      standard: 'metric',
      coarseness: 'fine',
      sizeId: 'm10-1.0',
      gradeId: '12.9',
      lube: 'threadlocker',
      method: 'multi-stage-torque',
      targetUtilPct: 90,
      gripLengthMm: 18,
    },
  },
  {
    id: 'clevis-4link-m12',
    category: 'chassis',
    title: '4-Link / Suspension Clevis & Rose Joint — M12 / 1/2" UNF',
    fastenerDesc: 'M12 × 1.5 Fine or 1/2"-20 UNF (With Nyloc / Jet Nut)',
    gradeLabel: 'Class 10.9 / SAE Gr 8',
    lubeNote: 'Dry or light oil on shank; account for Nyloc drag torque (+5–8 N·m)',
    pattern: 'Torque at ride height (or verify spherical bearing is un-bound)',
    stages: [
      { label: 'Stage 1', spec: '45 N·m (33 lb-ft) Snug' },
      { label: 'Stage 2', spec: '90 N·m (66 lb-ft)' },
      { label: 'Stage 3', spec: '115–125 N·m (85–92 lb-ft) + Paint Mark' },
    ],
    shopNote:
      'Use an unthreaded grip shoulder through clevis ears & misalignment spacers—never let threads bear against bracket holes. Add Nyloc prevailing drag (~6 N·m) when reading wrench.',
    reusable: true,
    linkedQuery: {
      standard: 'metric',
      coarseness: 'fine',
      sizeId: 'm12-1.5',
      gradeId: '10.9',
      lube: 'lightly-oiled',
      method: 'multi-stage-torque',
      targetUtilPct: 88,
      gripLengthMm: 38,
    },
  },
  {
    id: 'cage-footplate-m8-m10',
    category: 'chassis',
    title: 'Rollcage Bolt-In Footplate Hardware — M8 / M10 FIA/MSA',
    fastenerDesc: 'M8 × 1.25 (Min 3 bolts/foot) or M10 × 1.5 Grade 8.8+',
    gradeLabel: 'Class 8.8 / 10.9 Min',
    lubeNote: 'Dry zinc + Nyloc or serrated flange nut + backing plate',
    pattern: 'Even criss-cross to draw sill/floor spreader plates tight',
    stages: [
      { label: 'M8 8.8 Final', spec: '25 N·m (18 lb-ft) — Stage 1: 12 → Final: 25 N·m' },
      { label: 'M10 8.8 Final', spec: '49 N·m (36 lb-ft) — Stage 1: 22 → Final: 49 N·m' },
      { label: 'M10 10.9 Final', spec: '72 N·m (53 lb-ft) — Stage 1: 35 → Final: 72 N·m' },
    ],
    shopNote:
      'FIA App J / MSUK Blue Book requires min M8 Grade 8.8 (3+ bolts per footplate) with 3 mm steel reinforcement backing plates.',
    reusable: true,
    linkedQuery: {
      standard: 'metric',
      coarseness: 'coarse',
      sizeId: 'm8-1.25',
      gradeId: '8.8',
      lube: 'dry-zinc',
      method: 'multi-stage-torque',
      targetUtilPct: 88,
      gripLengthMm: 10,
    },
  },
  {
    id: 'hub-axle-m22',
    category: 'wheels',
    title: 'Front/Rear Hub & Driveshaft Stake Nut — M22 × 1.5',
    fastenerDesc: 'M22 × 1.5 Fine Pitch Flange / Stake Nut',
    gradeLabel: 'Class 10.9 Nut',
    lubeNote: 'Light oil on nut flange face & threads (verify OEM dry vs oiled spec)',
    pattern: 'Torque on ground / hub locked, then spin bearing & re-check',
    stages: [
      { label: 'Stage 1', spec: '100 N·m (74 lb-ft) Seat Bearing' },
      { label: 'Stage 2', spec: '200 N·m (148 lb-ft)' },
      { label: 'Stage 3', spec: '+45° to +60° Turn + Stake Collar' },
    ],
    shopNote:
      'Never use an impact gun for final tightening on tapered-roller or angular-contact wheel bearings—torque smoothly with a long breaker/torque wrench.',
    reusable: false,
    linkedQuery: {
      standard: 'metric',
      coarseness: 'fine',
      sizeId: 'm22-1.5',
      gradeId: '10.9',
      lube: 'lightly-oiled',
      method: 'torque-angle',
      targetUtilPct: 85,
      gripLengthMm: 35,
    },
  },
  {
    id: 'wheel-lugs-m12',
    category: 'wheels',
    title: 'Wheel Lug Nuts / Studs — M12 × 1.5 & M14 × 1.5',
    fastenerDesc: 'M12 × 1.5 (Escort/Rally) or M14 × 1.5 (Heavy/Track)',
    gradeLabel: 'Class 10.9 Stud / Nut',
    lubeNote: 'Clean DRY cone/ball seat (no oil/anti-seize on wheel lug taper!)',
    pattern: '4-lug cross / 5-lug star pattern in two stages',
    stages: [
      { label: 'Stage 1 (All)', spec: '50 N·m (37 lb-ft) Seat Taper' },
      { label: 'M12 Final', spec: '105–120 N·m (77–88 lb-ft)' },
      { label: 'M14 Final', spec: '135–155 N·m (100–114 lb-ft)' },
    ],
    shopNote:
      'Lubricating wheel lug tapers causes up to +40% bolt tension and stretches studs or cracks alloy seats. Re-torque cold after first 50 km / heat cycle.',
    reusable: true,
    linkedQuery: {
      standard: 'metric',
      coarseness: 'fine',
      sizeId: 'm12-1.5',
      gradeId: '10.9',
      lube: 'dry-zinc',
      method: 'multi-stage-torque',
      targetUtilPct: 85,
      gripLengthMm: 22,
    },
  },
];
