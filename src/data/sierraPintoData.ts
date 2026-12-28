// ============================================================================
// HAYNES FORD SIERRA SERVICE & REPAIR MANUAL — VERIFIED SOHC "PINTO" &
// AVAILABLE GEARBOX SERVICE DATA (ISBN 1 85960 090 5 · Haynes Publishing 1996)
//
// IMPORTANT SOURCE LIMITATION:
// Although the Table of Contents (p. 3) lists Chapters 6 (Clutch),
// 7A (Manual gearbox), 7B (Automatic transmission), 8 (Propellor shaft), and
// 9 (Final drive and driveshafts), those chapters are ABSENT from this PDF
// scan (PDF p. 178 ends at 5•24 and p. 179 jumps straight to 10•1 Brakes).
// No gearbox gear ratios, internal clearances, shaft torques, or clutch
// dimensions are included below.
// ============================================================================

export const SIERRA_HAYNES_PDF_SRC =
  '/assets/aistudio/Haynes_Ford_Sierra_Service_And_Repair_Manual_a16ec6c8.pdf';

export const SIERRA_HAYNES_METADATA = {
  title: 'Haynes Ford Sierra Service & Repair Manual',
  publisher: 'Haynes Publishing',
  year: 1996,
  isbn: '1 85960 090 5',
  pdfPages: 340,
  pdfSrc: SIERRA_HAYNES_PDF_SRC,
  missingChapters: [
    'Chapter 6 — Clutch',
    'Chapter 7A — Manual gearbox',
    'Chapter 7B — Automatic transmission',
    'Chapter 8 — Propellor shaft',
    'Chapter 9 — Final drive and driveshafts',
  ],
  gapNote:
    'Uploaded PDF ends Chapter 5 at page 5•24 (PDF p. 178) and jumps directly to Chapter 10 Brakes at 10•1 (PDF p. 179). Only lubricant specs, oil capacities, filler-hole oil levels, and plug torques from 0•17, 1•2, 1•3, and 1•14 are present for gearboxes.',
} as const;

export const SIERRA_KEY_PDF_PAGES: Array<{ label: string; manualRef: string; pdfPage: string }> = [
  { label: 'Lubricants & Fluids', manualRef: '0•17', pdfPage: 'p. 17' },
  { label: 'Service Specs, Capacities & Plug Torques', manualRef: '1•1–1•3', pdfPage: 'pp. 19–21' },
  { label: 'Gearbox Oil-Level Check (Below Filler)', manualRef: '1•14', pdfPage: 'p. 32' },
  { label: 'SOHC "Pinto" Engine Specs & Clearances', manualRef: '2A•1–2A•7', pdfPage: 'pp. 41–47' },
  { label: 'Weber 32/36 DGAV Carburettor Jetting', manualRef: '4A•1–4A•2', pdfPage: 'pp. 129–130' },
  { label: 'Ignition Timing, Plugs & Unleaded Head IDs', manualRef: '5•1–5•2, 5•18', pdfPage: 'pp. 155–156, 172' },
];

export interface PintoEngineVariant {
  id: string;
  displacementLabel: string;
  engineCodes: string;
  fuelSystemNote: string;
  boreMm: number;
  strokeMm: number;
  printedCc: number;
  compressionRatio: string;
  powerKw: number;
  powerRpm: number;
  torqueNm: number;
  torqueRpm: number;
  maxContinuousRpm: number;
  compressionBar: string;
  valveTiming: {
    ioBtdc: number;
    icAbdc: number;
    eoBbdc: number;
    ecAtdc: number;
  };
  sourceRef: string;
}

export const PINTO_ENGINE_VARIANTS: PintoEngineVariant[] = [
  {
    id: 'pinto-13-jct',
    displacementLabel: '1.3 SOHC',
    engineCodes: 'JCT',
    fuelSystemNote: 'Carburettor',
    boreMm: 79.02,
    strokeMm: 66.0,
    printedCc: 1294,
    compressionRatio: '9.0:1',
    powerKw: 44,
    powerRpm: 5700,
    torqueNm: 98,
    torqueRpm: 3100,
    maxContinuousRpm: 5800,
    compressionBar: '11–13',
    valveTiming: { ioBtdc: 22, icAbdc: 54, eoBbdc: 64, ecAtdc: 12 },
    sourceRef: '2A•1–2A•3',
  },
  {
    id: 'pinto-16-lcs',
    displacementLabel: '1.6 SOHC',
    engineCodes: 'LCS / LCT',
    fuelSystemNote: 'Carburettor (short-stroke)',
    boreMm: 87.67,
    strokeMm: 66.0,
    printedCc: 1593,
    compressionRatio: '9.2:1',
    powerKw: 55,
    powerRpm: 5300,
    torqueNm: 120,
    torqueRpm: 2900,
    maxContinuousRpm: 5800,
    compressionBar: '11–13',
    valveTiming: { ioBtdc: 22, icAbdc: 54, eoBbdc: 64, ecAtdc: 12 },
    sourceRef: '2A•1–2A•3',
  },
  {
    id: 'pinto-16-lsd',
    displacementLabel: '1.6 SOHC E-max',
    engineCodes: 'LSD / LSE',
    fuelSystemNote: 'Carburettor (long-stroke)',
    boreMm: 81.32,
    strokeMm: 76.95,
    printedCc: 1597,
    compressionRatio: '9.5:1',
    powerKw: 55,
    powerRpm: 4900,
    torqueNm: 123,
    torqueRpm: 2900,
    maxContinuousRpm: 5950,
    compressionBar: '11–13',
    valveTiming: { ioBtdc: 22, icAbdc: 54, eoBbdc: 64, ecAtdc: 12 },
    sourceRef: '2A•1–2A•3',
  },
  {
    id: 'pinto-18-reb',
    displacementLabel: '1.8 SOHC',
    engineCodes: 'REB / RED',
    fuelSystemNote: 'Carburettor',
    boreMm: 86.2,
    strokeMm: 76.95,
    printedCc: 1796,
    compressionRatio: '9.5:1',
    powerKw: 66,
    powerRpm: 5400,
    torqueNm: 140,
    torqueRpm: 3500,
    maxContinuousRpm: 5850,
    compressionBar: '11–13',
    valveTiming: { ioBtdc: 24, icAbdc: 64, eoBbdc: 70, ecAtdc: 18 },
    sourceRef: '2A•1–2A•3',
  },
  {
    id: 'pinto-20-nes',
    displacementLabel: '2.0 SOHC',
    engineCodes: 'NES / NET',
    fuelSystemNote: 'Carburettor',
    boreMm: 90.82,
    strokeMm: 76.95,
    printedCc: 1993,
    compressionRatio: '9.2:1',
    powerKw: 77,
    powerRpm: 5200,
    torqueNm: 157,
    torqueRpm: 4000,
    maxContinuousRpm: 5850, // NET: 5800 rpm (noted in UI)
    compressionBar: '11–13',
    valveTiming: { ioBtdc: 24, icAbdc: 64, eoBbdc: 70, ecAtdc: 18 },
    sourceRef: '2A•1–2A•3',
  },
  {
    id: 'pinto-20-nrb',
    displacementLabel: '2.0 SOHC EFI',
    engineCodes: 'NRB / N4A',
    fuelSystemNote: 'Electronic fuel injection',
    boreMm: 90.82,
    strokeMm: 76.95,
    printedCc: 1993,
    compressionRatio: '9.2:1',
    powerKw: 85,
    powerRpm: 5500,
    torqueNm: 160,
    torqueRpm: 4000,
    maxContinuousRpm: 6050,
    compressionBar: '11–13',
    valveTiming: { ioBtdc: 24, icAbdc: 64, eoBbdc: 70, ecAtdc: 18 },
    sourceRef: '2A•1–2A•3',
  },
  {
    id: 'pinto-20-nae',
    displacementLabel: '2.0 SOHC P100',
    engineCodes: 'NAE',
    fuelSystemNote: 'Low-compression',
    boreMm: 90.82,
    strokeMm: 76.95,
    printedCc: 1993,
    compressionRatio: '8.2:1',
    powerKw: 57,
    powerRpm: 4500,
    torqueNm: 143,
    torqueRpm: 2800,
    maxContinuousRpm: 5800,
    compressionBar: '10–12',
    valveTiming: { ioBtdc: 18, icAbdc: 58, eoBbdc: 70, ecAtdc: 6 },
    sourceRef: '2A•1–2A•3',
  },
];

export interface PintoTorqueSpec {
  id: string;
  component: string;
  applicability: string;
  torqueNm: string;
  notes?: string;
  sourceRef: string;
}

export const PINTO_TORQUE_SPECS: PintoTorqueSpec[] = [
  {
    id: 'main-caps',
    component: 'Main bearing cap bolts',
    applicability: 'All SOHC Pinto',
    torqueNm: '88–102 Nm',
    notes: '65–75 lbf ft',
    sourceRef: '2A•3 / 2A•7',
  },
  {
    id: 'big-ends',
    component: 'Big-end bearing cap nuts',
    applicability: 'All SOHC Pinto',
    torqueNm: '40–47 Nm',
    notes: '30–35 lbf ft',
    sourceRef: '2A•3 / 2A•7',
  },
  {
    id: 'flywheel',
    component: 'Flywheel bolts',
    applicability: 'All SOHC Pinto',
    torqueNm: '64–70 Nm',
    notes: '47–52 lbf ft',
    sourceRef: '2A•3 / 2A•7',
  },
  {
    id: 'crank-pulley-88',
    component: 'Crankshaft pulley bolt (Class 8.8)',
    applicability: 'Carb SOHC',
    torqueNm: '55–60 Nm',
    sourceRef: '2A•3 / 2A•7',
  },
  {
    id: 'crank-pulley-109',
    component: 'Crankshaft pulley bolt (Class 10.9)',
    applicability: 'Carb SOHC & 1987+ EFI',
    torqueNm: '100–115 Nm',
    sourceRef: '2A•3 / 2A•7',
  },
  {
    id: 'crank-pulley-efi-pre87',
    component: 'Crankshaft pulley bolt (EFI pre-1987)',
    applicability: '2.0 EFI pre-1987',
    torqueNm: '115–130 Nm',
    sourceRef: '2A•3 / 2A•7',
  },
  {
    id: 'cam-aux-sprocket',
    component: 'Camshaft & auxiliary shaft sprocket bolts',
    applicability: 'All SOHC Pinto',
    torqueNm: '45–50 Nm',
    sourceRef: '2A•3 / 2A•7',
  },
  {
    id: 'head-splined',
    component: 'Cylinder head bolts (splined)',
    applicability: 'Pre-1984',
    torqueNm: '40–55 → 50–70 → 73–83 → 95–115 Nm',
    notes: 'Stg 3 after 20 min; Stg 4 after 15 min @ 1000 rpm',
    sourceRef: '2A•3 / 2A•7',
  },
  {
    id: 'head-torx',
    component: 'Cylinder head bolts (Torx T55)',
    applicability: '1984 onwards',
    torqueNm: '35–40 → 70–75 Nm → +90°',
    notes: 'Wait 5 min before final +90° angle stage',
    sourceRef: '2A•3 / 2A•7',
  },
  {
    id: 'sump-bolts',
    component: 'Sump bolts',
    applicability: 'All SOHC Pinto',
    torqueNm: '1–2 → 6–8 → 8–10 Nm',
    notes: 'Stg 3 after 20 min run',
    sourceRef: '2A•3 / 2A•7',
  },
  {
    id: 'sump-drain',
    component: 'Sump drain plug',
    applicability: 'All SOHC Pinto',
    torqueNm: '21–28 Nm',
    sourceRef: '2A•3 / 2A•7',
  },
  {
    id: 'valve-locknut-7',
    component: 'Valve adjuster ball-pin locknut (7 mm)',
    applicability: 'SOHC 7 mm thread',
    torqueNm: '45–50 Nm',
    sourceRef: '2A•3 / 2A•7',
  },
  {
    id: 'valve-locknut-8',
    component: 'Valve adjuster ball-pin locknut (8 mm)',
    applicability: 'SOHC 8 mm thread',
    torqueNm: '50–55 Nm',
    sourceRef: '2A•3 / 2A•7',
  },
  {
    id: 'oil-pump',
    component: 'Oil pump mounting bolts',
    applicability: 'All SOHC Pinto',
    torqueNm: '17–21 Nm',
    sourceRef: '2A•3 / 2A•7',
  },
  {
    id: 'oil-pump-cover',
    component: 'Oil pump cover bolts',
    applicability: 'All SOHC Pinto',
    torqueNm: '9–13 Nm',
    sourceRef: '2A•3 / 2A•7',
  },
  {
    id: 'spark-plugs',
    component: 'Spark plugs',
    applicability: 'All SOHC Pinto',
    torqueNm: '20–28 Nm',
    sourceRef: '2A•3 / 2A•7',
  },
];

export interface PintoClearanceSpec {
  id: string;
  parameter: string;
  group: 'Valvetrain' | 'Bottom End' | 'Rings & Pistons' | 'Oil Pump';
  value: string;
  applicability: string;
  anomalyFlag?: string;
  sourceRef: string;
}

export const PINTO_CLEARANCE_SPECS: PintoClearanceSpec[] = [
  {
    id: 'valve-lash-in',
    parameter: 'Inlet valve clearance (cold)',
    group: 'Valvetrain',
    value: '0.20 ± 0.03 mm (0.008 ± 0.001 in)',
    applicability: 'All SOHC',
    sourceRef: '2A•2',
  },
  {
    id: 'valve-lash-ex',
    parameter: 'Exhaust valve clearance (cold)',
    group: 'Valvetrain',
    value: '0.25 ± 0.03 mm (0.010 ± 0.001 in)',
    applicability: 'All SOHC',
    sourceRef: '2A•2',
  },
  {
    id: 'valve-seat',
    parameter: 'Valve seat angle / width',
    group: 'Valvetrain',
    value: "44°30'–45°00' / 1.5–2.0 mm",
    applicability: 'All SOHC',
    sourceRef: '2A•2',
  },
  {
    id: 'valve-guide',
    parameter: 'Valve guide bore (std)',
    group: 'Valvetrain',
    value: '8.063–8.088 mm',
    applicability: 'All SOHC',
    sourceRef: '2A•2',
  },
  {
    id: 'valve-stem-in',
    parameter: 'Inlet valve stem Ø',
    group: 'Valvetrain',
    value: '8.025–8.043 mm',
    applicability: 'All SOHC',
    sourceRef: '2A•2',
  },
  {
    id: 'valve-stem-ex',
    parameter: 'Exhaust valve stem Ø',
    group: 'Valvetrain',
    value: '7.999–8.017 mm',
    applicability: 'All SOHC',
    sourceRef: '2A•2',
  },
  {
    id: 'valve-spring',
    parameter: 'Valve spring free length',
    group: 'Valvetrain',
    value: '47.00 mm',
    applicability: 'All SOHC',
    sourceRef: '2A•2',
  },
  {
    id: 'cam-endfloat',
    parameter: 'Camshaft endfloat',
    group: 'Valvetrain',
    value: '0.104–0.204 mm (LSD: 0.090–0.170 mm)',
    applicability: 'All SOHC',
    sourceRef: '2A•2',
  },
  {
    id: 'cam-journals',
    parameter: 'Camshaft journal Ø (F / C / R)',
    group: 'Valvetrain',
    value: '41.987–42.013 / 44.607–44.633 / 44.987–45.013 mm',
    applicability: 'All SOHC',
    sourceRef: '2A•2',
  },
  {
    id: 'crank-endfloat',
    parameter: 'Crankshaft endfloat',
    group: 'Bottom End',
    value: '0.08–0.28 mm',
    applicability: 'All SOHC',
    sourceRef: '2A•2',
  },
  {
    id: 'main-clearance',
    parameter: 'Main bearing clearance',
    group: 'Bottom End',
    value: '0.010–0.064 mm',
    applicability: 'All SOHC',
    sourceRef: '2A•2',
  },
  {
    id: 'main-journal',
    parameter: 'Main journal Ø (std)',
    group: 'Bottom End',
    value: '56.970–56.990 mm (u/s: 0.25 / 0.50 / 0.75 / 1.00)',
    applicability: 'All SOHC',
    sourceRef: '2A•2',
  },
  {
    id: 'big-end-clearance',
    parameter: 'Big-end bearing clearance',
    group: 'Bottom End',
    value: '0.006–0.060 mm',
    applicability: 'All SOHC',
    sourceRef: '2A•2',
  },
  {
    id: 'big-end-journal',
    parameter: 'Big-end journal Ø (std)',
    group: 'Bottom End',
    value: '51.980–52.000 mm',
    applicability: 'All SOHC',
    sourceRef: '2A•2',
  },
  {
    id: 'aux-endfloat',
    parameter: 'Auxiliary shaft endfloat',
    group: 'Bottom End',
    value: '0.050–0.204 mm',
    applicability: 'All SOHC',
    sourceRef: '2A•2',
  },
  {
    id: 'ring-gap-20-post85',
    parameter: 'Piston ring end gap — Top / Centre',
    group: 'Rings & Pistons',
    value: '0.400–0.600 mm',
    applicability: '2.0 SOHC (1985 onwards)',
    sourceRef: '2A•7',
  },
  {
    id: 'ring-gap-other',
    parameter: 'Piston ring end gap — Top / Centre',
    group: 'Rings & Pistons',
    value: '0.300–0.500 mm',
    applicability: '1.3 / 1.6 / 1.8 SOHC',
    sourceRef: '2A•7',
  },
  {
    id: 'ring-gap-20-pre85',
    parameter: 'Piston ring end gap — Top / Centre (printed)',
    group: 'Rings & Pistons',
    value: '0.038–0.048 mm',
    applicability: '2.0 SOHC (pre-1985)',
    anomalyFlag:
      'Printed literally as 0.038–0.048 mm on p. 2A•7 — likely a Haynes decimal typo vs 0.38–0.48 mm / 1985+ 0.400–0.600 mm. Verify against Ford factory spec before gapping rings.',
    sourceRef: '2A•7',
  },
  {
    id: 'ring-gap-oil',
    parameter: 'Piston ring end gap — Oil control',
    group: 'Rings & Pistons',
    value: '0.400–1.400 mm',
    applicability: 'All SOHC',
    sourceRef: '2A•7',
  },
  {
    id: 'oil-pump-outer',
    parameter: 'Oil pump outer rotor-to-body',
    group: 'Oil Pump',
    value: '0.153–0.304 mm',
    applicability: 'All SOHC',
    sourceRef: '2A•2',
  },
  {
    id: 'oil-pump-inner',
    parameter: 'Oil pump inner-to-outer rotor',
    group: 'Oil Pump',
    value: '0.050–0.200 mm',
    applicability: 'All SOHC',
    sourceRef: '2A•2',
  },
  {
    id: 'oil-pump-endfloat',
    parameter: 'Oil pump rotor endfloat',
    group: 'Oil Pump',
    value: '0.039–0.104 mm',
    applicability: 'All SOHC',
    sourceRef: '2A•2',
  },
];

export const PINTO_SERVICE_AND_FUEL_SPECS = {
  architecture: '4-cyl inline SOHC · firing order 1-3-4-2 · 5 main bearings · belt-driven cam & aux shaft',
  engineOil: '3.75 L w/ filter (3.25 L w/o) · SAE 10W/30–20W/50 API SG/CD+ · Champion C102 filter',
  cooling: '8.0 L (inc. heater) · Ford SSM-97 B-9103-A · thermostat opens 85–89°C (full open 88°C)',
  sparkPlugs: 'Champion RF7YCC / RF7YC · 0.7 mm gap',
  ignitionTiming: [
    { variant: '2.0 carb (pre-1985)', leaded: '8° BTDC', unleaded: '4° BTDC', ref: '5•2' },
    { variant: '2.0 carb (1985+)', leaded: '10° BTDC', unleaded: '6° BTDC', ref: '5•2' },
    { variant: '2.0 EFI', leaded: '12° BTDC', unleaded: '8° BTDC', ref: '5•2' },
  ],
  weber3236Dgav: {
    applicability: 'Pre-1985 2.0 SOHC (manual gearbox)',
    venturi: '26 / 27 mm',
    idleJet: '45 / 45',
    mainJet: '130 / 130',
    airCorrector: '165 / 120',
    emulsionTube: 'F66 / F66',
    sourceRef: '4A•1–4A•2',
  },
  unleadedHeadIds: [
    { engine: '1.6 SOHC', codes: 'M, MM, N, NN, S, SS', location: 'Stamped next to No. 4 spark plug', ref: '5•18' },
    { engine: '2.0 SOHC', codes: 'L, P, PP, R, RR', location: 'Stamped next to No. 4 spark plug', ref: '5•18' },
  ],
} as const;

export interface SierraGearboxServiceSpec {
  id: string;
  unit: string;
  oilSpec: string;
  capacityL: string;
  oilLevelBelowFiller: string;
  plugTorqueNm: string;
  sourceRef: string;
}

export const SIERRA_GEARBOX_SERVICE_SPECS: SierraGearboxServiceSpec[] = [
  {
    id: 'gb-a1-a2',
    unit: '4-speed Type A1 / A2',
    oilSpec: 'SAE 80EP (SQM-2C 9008-A)',
    capacityL: '0.98 L',
    oilLevelBelowFiller: '0–5.0 mm below filler hole',
    plugTorqueNm: '33–41 Nm',
    sourceRef: '0•17 / 1•2 / 1•3 / 1•14',
  },
  {
    id: 'gb-b',
    unit: '4-speed Type B',
    oilSpec: 'SAE 80EP (SQM-2C 9008-A)',
    capacityL: '1.46 L',
    oilLevelBelowFiller: '0–5.0 mm below filler hole',
    plugTorqueNm: '33–41 Nm',
    sourceRef: '0•17 / 1•2 / 1•3 / 1•14',
  },
  {
    id: 'gb-c',
    unit: '4-speed Type C',
    oilSpec: 'SAE 80EP (SQM-2C 9008-A)',
    capacityL: '1.25 L',
    oilLevelBelowFiller: '0–5.0 mm below filler hole',
    plugTorqueNm: '33–41 Nm',
    sourceRef: '0•17 / 1•2 / 1•3 / 1•14',
  },
  {
    id: 'gb-type-n',
    unit: '5-speed Type N / Type 9',
    oilSpec: 'SAE 80EP (ESD-M2C 175-A)',
    capacityL: '1.90 L (to 1987) / 1.25 L (1987+)',
    oilLevelBelowFiller:
      'Pre-Apr 1984 (E6): level w/ bottom · May 1984–Apr 1985 (EC–FP): 20.0–25.0 mm · 1985+: 0–5.0 mm',
    plugTorqueNm: '33–41 Nm',
    sourceRef: '0•17 / 1•2 / 1•3 / 1•14',
  },
  {
    id: 'gb-mt75',
    unit: '5-speed MT75',
    oilSpec: 'Ford ESD-M2C 186-A',
    capacityL: '1.2 L',
    oilLevelBelowFiller: '0–5.0 mm below filler hole',
    plugTorqueNm: '29–41 Nm (filler & drain)',
    sourceRef: '0•17 / 1•2 / 1•3 / 1•14',
  },
  {
    id: 'final-drive',
    unit: 'Final drive (diff)',
    oilSpec: 'SAE 90EP (SQM-2C 9002-AA / 9003-AA)',
    capacityL: '0.9 L (0.8 L 1.3/1.6 hatch · 1.14 L P100)',
    oilLevelBelowFiller: 'Verify per casing (not tabulated separately in 1•14)',
    plugTorqueNm: '35–45 Nm (filler)',
    sourceRef: '0•17 / 1•2 / 1•3',
  },
];

export interface BghType9Spec {
  id: string;
  code: 'E2' | 'E6' | 'E7' | 'E8';
  tier: string;
  title: string;
  standardDutyRating: string;
  standardDutyPrice: string;
  heavyDutyRating: string;
  heavyDutyPrice: string;
  firstOptions: number[];
  second: number;
  third: number;
  fourth: number;
  fifthOptions: number[];
  notes?: string;
}

export const BGH_GEARTECH_SOURCE = {
  supplier: 'BGH Geartech',
  title: 'Type 9 Ford 5 Speed Sporting Gearboxes',
  subtitle: 'Very high specification third-generation helical gears for quiet, efficient performance',
  url: 'https://www.bghgeartech.co.uk/html/5_speed.html',
  standardDutyNote: 'Up to 1800cc · Needle bearing laygear',
  heavyDutyNote: 'Lubrication mods and Large Roller Race Laygear',
  terms: [
    'Exchange price list — all prices exclude packing, carriage & VAT',
    'Long or short input shafts throughout',
    'All gearboxes built to order (40% deposit)',
    'Surcharge against old unit to be returned: £625',
  ],
  hdSynchroNote:
    'E8 Heavy Duty Synchro design addresses baulk rings breaking on 3rd and 4th gears under harsh racing conditions; also suitable for road use.',
} as const;

export const BGH_TYPE9_SPORTING_SPECS: BghType9Spec[] = [
  {
    id: 'bgh-e2',
    code: 'E2',
    tier: 'Road',
    title: '2.0 Long 1st',
    standardDutyRating: '145 bhp / 145 lb-ft',
    standardDutyPrice: '£1,080',
    heavyDutyRating: '240 bhp / 200 lb-ft',
    heavyDutyPrice: '£1,335',
    firstOptions: [2.98],
    second: 1.97,
    third: 1.37,
    fourth: 1.0,
    fifthOptions: [0.82, 0.89],
    notes: '0.89 5th ratio £250 extra',
  },
  {
    id: 'bgh-e6',
    code: 'E6',
    tier: 'Road & Track',
    title: '2.8 Long 1st',
    standardDutyRating: '155 bhp / 155 lb-ft',
    standardDutyPrice: 'N/A',
    heavyDutyRating: '260 bhp / 220 lb-ft',
    heavyDutyPrice: '£1,890',
    firstOptions: [2.75],
    second: 1.81,
    third: 1.26,
    fourth: 1.0,
    fifthOptions: [0.825, 0.85, 0.87, 0.89],
  },
  {
    id: 'bgh-e7',
    code: 'E7',
    tier: 'Pro Road & Track',
    title: '2.8 Sporting Close',
    standardDutyRating: '—',
    standardDutyPrice: 'N/A',
    heavyDutyRating: '280 bhp / 250 lb-ft',
    heavyDutyPrice: '£2,090',
    firstOptions: [2.66, 2.75],
    second: 1.75,
    third: 1.26,
    fourth: 1.0,
    fifthOptions: [0.82, 0.84, 0.86, 0.89],
  },
  {
    id: 'bgh-e8',
    code: 'E8',
    tier: 'HD Synchro Pro Track & Road',
    title: '2.8 Sporting Close HD Synchro 3rd/4th',
    standardDutyRating: '—',
    standardDutyPrice: 'N/A',
    heavyDutyRating: '280 bhp / 250 lb-ft',
    heavyDutyPrice: '£2,465',
    firstOptions: [2.66, 2.75],
    second: 1.75,
    third: 1.26,
    fourth: 1.0,
    fifthOptions: [0.82, 0.84, 0.86, 0.89],
    notes: 'Heavy Duty Synchro 3rd/4th (baulk ring reinforcement) · suitable for track & road',
  },
];

export const ESCORT_RS2000_MEXICO_NOTES: string[] = [
  'Gearbox, bellhousing & clutch: The Escort Mk2 never had the Type-9 5-speed from the factory, but the Sierra Type-9 5-speed is a common upgrade/swap paired with the RS2000 cast-alloy bellhousing and associated clutch system (Sierra iron bellhousing is heavier and positions the starter differently).',
  'Sump & oil pick-up: Sierra front/mid-bowl sump does not clear the Escort Mk2 crossmember/rack — RS2000 alloy sump (or baffled Escort swap pan) and matching pick-up pipe are required.',
  'Engine mounts & exhaust manifold: Escort chassis-rail brackets and Escort RHD 4-2-1 exhaust header clearance differ from the Sierra bay.',
  'Carburation & ignition: Baseline Weber 32/36 DGAV jetting above is for a standard Sierra 2.0 manual; twin-choke RS2000 calibrations, twin 40/45 DCOEs, and Escort distributor/electronic ignition setups require their own specs.',
];

/**
 * Exact cylinder displacement formula: N * (pi / 4) * B^2 * S / 1000 (cc).
 * Allows checking Haynes' printed nominal cc directly against bore & stroke.
 */
export function getCalculatedDisplacementCc(
  boreMm: number,
  strokeMm: number,
  cylinders = 4
): number {
  return (cylinders * Math.PI * (boreMm / 2) * (boreMm / 2) * strokeMm) / 1000;
}

export function buildSierraPintoCsv(): string {
  const lines: string[] = [
    'Section,Item,Applicability,Value,Notes,Source_Ref',
    ...PINTO_ENGINE_VARIANTS.map(
      (v) =>
        `"Engine Variant","${v.displacementLabel} (${v.engineCodes})","${v.fuelSystemNote}","${v.boreMm}x${v.strokeMm} mm | Printed ${v.printedCc} cc (Calc ${getCalculatedDisplacementCc(v.boreMm, v.strokeMm).toFixed(1)} cc) | CR ${v.compressionRatio} | ${v.powerKw} kW @ ${v.powerRpm} | ${v.torqueNm} Nm @ ${v.torqueRpm}","Max cont ${v.maxContinuousRpm} rpm; IO ${v.valveTiming.ioBtdc} IC ${v.valveTiming.icAbdc} EO ${v.valveTiming.eoBbdc} EC ${v.valveTiming.ecAtdc}","${v.sourceRef}"`
    ),
    ...PINTO_TORQUE_SPECS.map(
      (t) =>
        `"Torque","${t.component}","${t.applicability}","${t.torqueNm}","${t.notes ?? ''}","${t.sourceRef}"`
    ),
    ...PINTO_CLEARANCE_SPECS.map(
      (c) =>
        `"Clearance (${c.group})","${c.parameter}","${c.applicability}","${c.value}","${c.anomalyFlag ?? ''}","${c.sourceRef}"`
    ),
    ...SIERRA_GEARBOX_SERVICE_SPECS.map(
      (g) =>
        `"Gearbox Service","${g.unit}","${g.oilSpec}","${g.capacityL} | Plug ${g.plugTorqueNm}","${g.oilLevelBelowFiller}","${g.sourceRef}"`
    ),
    ...BGH_TYPE9_SPORTING_SPECS.map(
      (b) =>
        `"BGH Type 9 Sporting","${b.code} ${b.title}","${b.tier} | Std ${b.standardDutyRating} (${b.standardDutyPrice}) | HD ${b.heavyDutyRating} (${b.heavyDutyPrice})","1st ${b.firstOptions.join('/')} | 2nd ${b.second} | 3rd ${b.third} | 4th ${b.fourth.toFixed(2)} | 5th ${b.fifthOptions.join('/')}","${b.notes ?? 'Excl. packing, carriage & VAT; £625 old unit surcharge; 40% deposit'}","BGH Geartech (${BGH_GEARTECH_SOURCE.url})"`
    ),
  ];
  return lines.join('\n');
}
