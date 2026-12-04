import {
  JointProfileInput,
  SheetBendInput,
  TubeBendInput,
  UnitSystem,
} from '../types/engineering';

export interface EscortSheetSample {
  id: string;
  label: string;
  sectionRef: string;
  description: string;
  build: (unit: UnitSystem) => SheetBendInput;
}

export interface EscortTubeSample {
  id: string;
  label: string;
  sectionRef: string;
  description: string;
  build: (unit: UnitSystem) => TubeBendInput;
}

export interface EscortJointSample {
  id: string;
  label: string;
  sectionRef: string;
  description: string;
  build: (unit: UnitSystem) => JointProfileInput;
}

const scaleFromMm = (unit: UnitSystem) => (mm: number, dec = unit === 'in' ? 3 : 2) =>
  Number((mm * (unit === 'in' ? 1 / 25.4 : 1)).toFixed(dec));

export const ESCORT_SHEET_SAMPLES: EscortSheetSample[] = [
  {
    id: 'escort-sump-guard',
    label: 'Works 3/8" Dural Sump Guard',
    sectionRef: 'Sec 10.2 (p. 93–94)',
    description:
      '22½" wide × 3/8" (9.5 mm) Works Duralumin skid plate with front ski nose turn-up and rear cradle tail drop.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        materialId: 'alu-6061-t6',
        customUtsMPa: 310,
        customYieldMPa: 276,
        customModulusGPa: 68.9,
        thickness: r(9.53),
        insideRadius: r(25.4, unit === 'in' ? 2 : 1),
        bendWidth: r(571.5, unit === 'in' ? 2 : 1),
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.43,
        vDieOpening: r(95.25, unit === 'in' ? 2 : 1),
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'sg-f1', length: r(292.1, unit === 'in' ? 2 : 1), bendAngle: 14, direction: 'up' },
          { id: 'sg-f2', length: r(330.2, unit === 'in' ? 2 : 1), bendAngle: 14, direction: 'up' },
        ],
      };
    },
  },
  {
    id: 'escort-4link-cover',
    label: '4-Link Inside Arm Cover (Top-Hat)',
    sectionRef: 'Sec 5.11 Fig. 2',
    description:
      '16 SWG mild steel cockpit top-hat enclosure (19½" long, 5" deep × 2" wide) sealing the upper 4-link arm.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        materialId: 'mild-steel-a36',
        customUtsMPa: 400,
        customYieldMPa: 250,
        customModulusGPa: 200,
        thickness: r(1.63),
        insideRadius: r(2.0),
        bendWidth: r(495.3, unit === 'in' ? 2 : 1),
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.42,
        vDieOpening: r(14.0, unit === 'in' ? 2 : 1),
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'lc-f1', length: r(19.05, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'lc-f2', length: r(127.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'down' },
          { id: 'lc-f3', length: r(50.8, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'down' },
          { id: 'lc-f4', length: r(127.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'lc-f5', length: r(19.05, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
        ],
      };
    },
  },
  {
    id: 'escort-4link-bracket',
    label: '4-Link Forward Cockpit Box Bracket',
    sectionRef: 'Sec 5.11 Fig. 3',
    description:
      '14 SWG mild steel 4-link chassis side bracket (133° & 120° ramp bends, 52 mm double-sheared channel width).',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        materialId: 'mild-steel-a36',
        customUtsMPa: 400,
        customYieldMPa: 250,
        customModulusGPa: 200,
        thickness: r(2.03),
        insideRadius: r(2.5),
        bendWidth: r(52.0, unit === 'in' ? 2 : 1),
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.42,
        vDieOpening: r(16.0, unit === 'in' ? 2 : 1),
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'fb-f1', length: r(38.1, unit === 'in' ? 2 : 1), bendAngle: 47, direction: 'up' },
          { id: 'fb-f2', length: r(116.8, unit === 'in' ? 2 : 1), bendAngle: 60, direction: 'up' },
          { id: 'fb-f3', length: r(157.5, unit === 'in' ? 2 : 1), bendAngle: 73, direction: 'up' },
          { id: 'fb-f4', length: r(110.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
        ],
      };
    },
  },
  {
    id: 'escort-arch-plate',
    label: '6"×6" Rear Arch & Hoop Foot Plate',
    sectionRef: 'Sec 2.3b / FIA Art. 253',
    description:
      '3.2 mm (1/8") FIA reinforcement mounting plate formed to sit flush across the rear inner wheel-arch contour.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        materialId: 'mild-steel-a36',
        customUtsMPa: 400,
        customYieldMPa: 250,
        customModulusGPa: 200,
        thickness: r(3.18),
        insideRadius: r(4.0),
        bendWidth: r(152.4, unit === 'in' ? 2 : 1),
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.42,
        vDieOpening: r(25.4, unit === 'in' ? 2 : 1),
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'ap-f1', length: r(101.6, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'ap-f2', length: r(50.8, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
        ],
      };
    },
  },
  {
    id: 'escort-5link-axle-bracket',
    label: '5-Link Axle Casing Twin-Hole Bracket',
    sectionRef: 'Sec 5.11 Fig. 4 (5-Link)',
    description:
      '4.0 mm (8 SWG) mild steel double-shear U-saddle (52 mm inner width, 5" bolt spacing) welded onto the Atlas/English axle tubes for upper & lower 4-link arms.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        materialId: 'mild-steel-a36',
        customUtsMPa: 400,
        customYieldMPa: 250,
        customModulusGPa: 200,
        thickness: r(4.0),
        insideRadius: r(5.0),
        bendWidth: r(178.0, unit === 'in' ? 2 : 1),
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.42,
        vDieOpening: r(32.0, unit === 'in' ? 2 : 1),
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'ab5-f1', length: r(68.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'ab5-f2', length: r(60.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'ab5-f3', length: r(68.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
        ],
      };
    },
  },
  {
    id: 'escort-panhard-tower',
    label: '5th-Link Panhard Bodyshell Drop Tower',
    sectionRef: 'Sec 5.13 (5-Link Chassis Mount)',
    description:
      '3.0 mm (10 SWG) mild steel 145 mm deep U-channel drop tower welded to the rear chassis longitudinal rail with 1/2" UNF lateral Panhard clevis.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        materialId: 'mild-steel-a36',
        customUtsMPa: 400,
        customYieldMPa: 250,
        customModulusGPa: 200,
        thickness: r(3.0),
        insideRadius: r(4.0),
        bendWidth: r(145.0, unit === 'in' ? 2 : 1),
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.42,
        vDieOpening: r(24.0, unit === 'in' ? 2 : 1),
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'pt5-f1', length: r(58.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'pt5-f2', length: r(58.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'pt5-f3', length: r(58.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
        ],
      };
    },
  },
  {
    id: 'escort-shock-turret',
    label: 'Rear Shock Absorber Tower / Turret Box',
    sectionRef: 'Sec 5.4 (RS Turret Kit)',
    description:
      '2.0 mm (14 SWG) mild steel 460 mm tall coilover turret box with 16 mm weld-in return lip cut into the rear inner wheelarch above the axle centerline.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        materialId: 'mild-steel-a36',
        customUtsMPa: 400,
        customYieldMPa: 250,
        customModulusGPa: 200,
        thickness: r(2.03),
        insideRadius: r(2.5),
        bendWidth: r(460.0, unit === 'in' ? 2 : 1),
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.42,
        vDieOpening: r(16.0, unit === 'in' ? 2 : 1),
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'st-f1', length: r(16.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'down' },
          { id: 'st-f2', length: r(110.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'st-f3', length: r(108.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'st-f4', length: r(110.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'down' },
          { id: 'st-f5', length: r(16.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'down' },
        ],
      };
    },
  },
  {
    id: 'escort-axle-damper-clevis',
    label: 'Works Lower Shock → Axle U-Clevis',
    sectionRef: 'Sec 5.6 (Axle Damper Bracket)',
    description:
      '4.0 mm mild steel double-shear U-bracket (46 mm inner jaw for 1/2" spherical damper eye) welded beneath/behind the Atlas axle tube.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        materialId: 'mild-steel-a36',
        customUtsMPa: 400,
        customYieldMPa: 250,
        customModulusGPa: 200,
        thickness: r(4.0),
        insideRadius: r(5.0),
        bendWidth: r(64.0, unit === 'in' ? 2 : 1),
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.42,
        vDieOpening: r(32.0, unit === 'in' ? 2 : 1),
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'dc-f1', length: r(52.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'dc-f2', length: r(54.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'dc-f3', length: r(52.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
        ],
      };
    },
  },
  {
    id: 'escort-bulkhead-gusset',
    label: 'Chassis Rail → Bulkhead Flitch Gusset',
    sectionRef: 'Sec 1.1 (Shell Prep)',
    description:
      '1.63 mm (16 SWG) mild steel stepped gusset plate reinforcing the weak junction where the front chassis longitudinal meets the bulkhead toe-board.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        materialId: 'mild-steel-a36',
        customUtsMPa: 400,
        customYieldMPa: 250,
        customModulusGPa: 200,
        thickness: r(1.63),
        insideRadius: r(2.0),
        bendWidth: r(165.0, unit === 'in' ? 2 : 1),
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.42,
        vDieOpening: r(14.0, unit === 'in' ? 2 : 1),
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'bg-f1', length: r(28.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'bg-f2', length: r(138.0, unit === 'in' ? 2 : 1), bendAngle: 72, direction: 'up' },
          { id: 'bg-f3', length: r(32.0, unit === 'in' ? 2 : 1), bendAngle: 72, direction: 'up' },
        ],
      };
    },
  },
  {
    id: 'escort-wcxm-engine-bracket',
    label: 'World Cup Crossmember Engine Tower',
    sectionRef: 'Sec 3.1 / 4.2 (WCXM Mount)',
    description:
      '3.0 mm (10 SWG) mild steel heavy-duty boxed upright bracket on the Group 4 front crossmember carrying rubber/poly Pinto/BDA engine mounts.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        materialId: 'mild-steel-a36',
        customUtsMPa: 400,
        customYieldMPa: 250,
        customModulusGPa: 200,
        thickness: r(3.0),
        insideRadius: r(4.0),
        bendWidth: r(76.2, unit === 'in' ? 2 : 1),
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.42,
        vDieOpening: r(24.0, unit === 'in' ? 2 : 1),
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'wx-f1', length: r(62.0, unit === 'in' ? 2 : 1), bendAngle: 78, direction: 'up' },
          { id: 'wx-f2', length: r(56.0, unit === 'in' ? 2 : 1), bendAngle: 78, direction: 'up' },
          { id: 'wx-f3', length: r(62.0, unit === 'in' ? 2 : 1), bendAngle: 78, direction: 'up' },
        ],
      };
    },
  },
  {
    id: 'escort-seat-l-bracket',
    label: 'Seat Rail 2½" L-Bracket & Footrest Plate',
    sectionRef: 'Sec 2.6 / 2.8 (Cockpit Brackets)',
    description:
      '1.63 mm (16 SWG) × 2½" (63.5 mm) competition L-angle bracket & sill floor doubler replacing standard weak captive seat nuts.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        materialId: 'mild-steel-a36',
        customUtsMPa: 400,
        customYieldMPa: 250,
        customModulusGPa: 200,
        thickness: r(1.63),
        insideRadius: r(2.0),
        bendWidth: r(355.0, unit === 'in' ? 2 : 1),
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.42,
        vDieOpening: r(14.0, unit === 'in' ? 2 : 1),
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'sl-f1', length: r(25.4, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'sl-f2', length: r(63.5, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
        ],
      };
    },
  },
  {
    id: 'escort-compression-strut-bracket',
    label: 'Front Compression Strut Bodyshell Bracket',
    sectionRef: 'Sec 3.2 (Group 4 Front Suspension)',
    description:
      '3.0 mm (10 SWG) mild steel heavy-duty U-bracket welded to the front chassis rails/valance for adjustable TCA compression/tension struts.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        materialId: 'mild-steel-a36',
        customUtsMPa: 400,
        customYieldMPa: 250,
        customModulusGPa: 200,
        thickness: r(3.0),
        insideRadius: r(4.0),
        bendWidth: r(85.0, unit === 'in' ? 2 : 1),
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.42,
        vDieOpening: r(24.0, unit === 'in' ? 2 : 1),
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'cs-f1', length: r(48.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'cs-f2', length: r(50.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'cs-f3', length: r(48.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
        ],
      };
    },
  },
  {
    id: 'escort-strut-top-doubler',
    label: 'Front Strut Turret Top Doubler Plate',
    sectionRef: 'Sec 1.2 / 1.7 (Front Inner Wing)',
    description:
      '3.0 mm (1/8") mild steel stepped reinforcing ring welded over front inner wing turret tops to prevent mushrooming on severe rally jumps.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        materialId: 'mild-steel-a36',
        customUtsMPa: 400,
        customYieldMPa: 250,
        customModulusGPa: 200,
        thickness: r(3.0),
        insideRadius: r(4.0),
        bendWidth: r(140.0, unit === 'in' ? 2 : 1),
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.42,
        vDieOpening: r(24.0, unit === 'in' ? 2 : 1),
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'sd-f1', length: r(32.0, unit === 'in' ? 2 : 1), bendAngle: 72, direction: 'up' },
          { id: 'sd-f2', length: r(110.0, unit === 'in' ? 2 : 1), bendAngle: 72, direction: 'up' },
        ],
      };
    },
  },
  {
    id: 'escort-gearbox-crossmember',
    label: 'Gearbox Tunnel Mounting Saddle & Hanger',
    sectionRef: 'Sec 4.3 (Transmission Mounting)',
    description:
      '2.5 mm mild steel formed channel bracket bridging the central transmission tunnel to support Type-9/ZF competition gearbox mounts.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        materialId: 'mild-steel-a36',
        customUtsMPa: 400,
        customYieldMPa: 250,
        customModulusGPa: 200,
        thickness: r(2.5),
        insideRadius: r(3.0),
        bendWidth: r(240.0, unit === 'in' ? 2 : 1),
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.42,
        vDieOpening: r(20.0, unit === 'in' ? 2 : 1),
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'gb-f1', length: r(45.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'gb-f2', length: r(120.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'gb-f3', length: r(45.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
        ],
      };
    },
  },
  {
    id: 'escort-watts-bracket',
    label: 'Watts Linkage Bodyshell Drop Tower (5-Link Alt)',
    sectionRef: 'Sec 5.12 (Watts Linkage Kit)',
    description:
      '3.0 mm (10 SWG) mild steel chassis drop bracket for the twin lateral reaction links of the Group 4 Watts linkage rear axle system.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        materialId: 'mild-steel-a36',
        customUtsMPa: 400,
        customYieldMPa: 250,
        customModulusGPa: 200,
        thickness: r(3.0),
        insideRadius: r(4.0),
        bendWidth: r(152.4, unit === 'in' ? 2 : 1),
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.42,
        vDieOpening: r(24.0, unit === 'in' ? 2 : 1),
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'wt-f1', length: r(50.8, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'wt-f2', length: r(63.5, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'wt-f3', length: r(50.8, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
        ],
      };
    },
  },
];

export const ESCORT_TUBE_SAMPLES: EscortTubeSample[] = [
  {
    id: 'escort-main-hoop',
    label: 'Escort 14-Pt Main Rollbar Hoop',
    sectionRef: 'Sec 2.3 / FIA Art. 253',
    description:
      '45 × 2.5 mm EN 10305 E355 CDS main roll hoop (2 × 79° top bends on 135 mm CLR 3×D die).',
    build: (unit) => {
      const r = scaleFromMm(unit);
      const od = r(45.0);
      return {
        materialId: 'cds-e355',
        shape: 'round',
        outerDiameter: od,
        widthPerp: od,
        wallThickness: r(2.5),
        centerlineRadius: r(135.0, unit === 'in' ? 2 : 1),
        mandrelType: 'none',
        toolingProfileId: 'fia-45-135',
        bends: [
          { id: 'emh-1', straightBefore: r(870, unit === 'in' ? 2 : 0), bendAngle: 79, rotationDeg: 0 },
          { id: 'emh-2', straightBefore: r(720, unit === 'in' ? 2 : 0), bendAngle: 79, rotationDeg: 0 },
        ],
        trailingStraight: r(870, unit === 'in' ? 2 : 0),
        fabMethod: 'rotary-draw',
        minClampStraight: r(100, unit === 'in' ? 2 : 0),
        dieStartOffset: 0,
        springbackScale: 1.0,
        baseSpringbackOffsetDeg: 0.6,
      };
    },
  },
  {
    id: 'escort-sump-cradle',
    label: 'Works Sump Guard Rear Cradle',
    sectionRef: 'Sec 10.2 (p. 94)',
    description:
      '1⅛" square mild steel rear sump shield crossmember cradle (12" center drop with dual 50° angled gusset legs).',
    build: (unit) => {
      const r = scaleFromMm(unit);
      const sz = r(28.58);
      return {
        materialId: 'mild-steel-a36',
        shape: 'square',
        outerDiameter: sz,
        widthPerp: sz,
        wallThickness: r(2.03),
        centerlineRadius: r(72.0, unit === 'in' ? 2 : 1),
        mandrelType: 'none',
        bends: [
          { id: 'esc-1', straightBefore: r(310, unit === 'in' ? 2 : 0), bendAngle: 50, rotationDeg: 0 },
          { id: 'esc-2', straightBefore: r(304.8, unit === 'in' ? 2 : 0), bendAngle: 50, rotationDeg: 0 },
        ],
        trailingStraight: r(310, unit === 'in' ? 2 : 0),
        fabMethod: 'rotary-draw',
        minClampStraight: r(75, unit === 'in' ? 2 : 0),
        dieStartOffset: 0,
        springbackScale: 1.0,
      };
    },
  },
  {
    id: 'escort-axle-brace',
    label: 'Atlas Axle Underslung Truss Brace',
    sectionRef: 'Sec 6.2 (p. 49)',
    description:
      '1¼" × 14ga CDS underslung rear axle stiffening tube dropping cleanly around the Atlas differential nose.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      const od = r(31.75);
      return {
        materialId: 'cds-e355',
        shape: 'round',
        outerDiameter: od,
        widthPerp: od,
        wallThickness: r(2.03),
        centerlineRadius: r(80.0, unit === 'in' ? 2 : 1),
        mandrelType: 'none',
        bends: [
          { id: 'eab-1', straightBefore: r(320, unit === 'in' ? 2 : 0), bendAngle: 22, rotationDeg: 0 },
          { id: 'eab-2', straightBefore: r(260, unit === 'in' ? 2 : 0), bendAngle: 44, rotationDeg: 180 },
          { id: 'eab-3', straightBefore: r(260, unit === 'in' ? 2 : 0), bendAngle: 22, rotationDeg: 180 },
        ],
        trailingStraight: r(320, unit === 'in' ? 2 : 0),
        fabMethod: 'rotary-draw',
        minClampStraight: r(75, unit === 'in' ? 2 : 0),
        dieStartOffset: 0,
        springbackScale: 1.0,
      };
    },
  },
  {
    id: 'escort-strut-brace',
    label: 'Front 1" Strut Tower Cross-Brace',
    sectionRef: 'Sec 1.7 (Twin-Cam)',
    description:
      '1" × 0.095" CDS strut top cross-brace with shallow 18° sweeps clearing the BDA/Twin-Cam cam cover.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      const od = r(25.4);
      return {
        materialId: 'cds-e355',
        shape: 'round',
        outerDiameter: od,
        widthPerp: od,
        wallThickness: r(2.41),
        centerlineRadius: r(76.2, unit === 'in' ? 2 : 1),
        mandrelType: 'none',
        bends: [
          { id: 'esb-1', straightBefore: r(150, unit === 'in' ? 2 : 0), bendAngle: 18, rotationDeg: 0 },
          { id: 'esb-2', straightBefore: r(640, unit === 'in' ? 2 : 0), bendAngle: 18, rotationDeg: 0 },
        ],
        trailingStraight: r(150, unit === 'in' ? 2 : 0),
        fabMethod: 'rotary-draw',
        minClampStraight: r(65, unit === 'in' ? 2 : 0),
        dieStartOffset: 0,
        springbackScale: 1.0,
      };
    },
  },
];

export const ESCORT_JOINT_SAMPLES: EscortJointSample[] = [
  {
    id: 'escort-rear-plate-miter',
    label: 'Rear Arch Leg → 6"×6" Plate Miter',
    sectionRef: 'Sec 2.3b (FIA Arch Foot)',
    description:
      '40 × 2.0 mm rear downbar miter-cut at 49° (41° slope) to weld razor-flush onto the 6"×6" wheel-arch plate.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        branch: {
          shape: 'round',
          height: r(40.0),
          width: r(40.0),
          wallThickness: r(2.0),
          cornerRadius: 0,
          clockingDeg: 0,
        },
        main: {
          shape: 'flat',
          height: r(152.4, unit === 'in' ? 2 : 1),
          width: r(152.4, unit === 'in' ? 2 : 1),
          wallThickness: r(3.2),
          cornerRadius: 0,
          clockingDeg: 0,
        },
        intersectionAngleDeg: 49,
        lateralOffset: 0,
        rootGap: 0,
        cutMode: 'miter',
        weldBevelDeg: 0,
        rootLand: r(1.0),
        branchLength: r(180, unit === 'in' ? 2 : 0),
        mainLength: r(180, unit === 'in' ? 2 : 0),
        dualEndEnabled: false,
        endBRotationDeg: 0,
        overallLength: r(450, unit === 'in' ? 2 : 0),
        lengthRef: 'center-to-center',
      };
    },
  },
  {
    id: 'escort-rear-diagonal',
    label: 'Rear X-Diagonal Compound Cope',
    sectionRef: 'Sec 2.3 (Rear Cage Bay)',
    description:
      '40 × 2.0 mm rear bay diagonal braced from 45 mm main hoop top corner to 40 mm rear downbar junction.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        branch: {
          shape: 'round',
          height: r(40.0),
          width: r(40.0),
          wallThickness: r(2.0),
          cornerRadius: 0,
          clockingDeg: 0,
        },
        main: {
          shape: 'round',
          height: r(45.0),
          width: r(45.0),
          wallThickness: r(2.5),
          cornerRadius: 0,
          clockingDeg: 0,
        },
        intersectionAngleDeg: 52,
        lateralOffset: 0,
        rootGap: r(0.8),
        cutMode: 'saddle',
        weldBevelDeg: 30,
        rootLand: r(1.0),
        branchLength: r(160, unit === 'in' ? 2 : 0),
        mainLength: r(200, unit === 'in' ? 2 : 0),
        dualEndEnabled: true,
        endBRotationDeg: 0,
        overallLength: r(820, unit === 'in' ? 2 : 0),
        lengthRef: 'center-to-center',
        endB: {
          main: {
            shape: 'round',
            height: r(40.0),
            width: r(40.0),
            wallThickness: r(2.0),
            cornerRadius: 0,
            clockingDeg: 0,
          },
          intersectionAngleDeg: 38,
          lateralOffset: 0,
          rootGap: r(0.8),
          cutMode: 'saddle',
          weldBevelDeg: 30,
          rootLand: r(1.0),
        },
      };
    },
  },
  {
    id: 'escort-4link-arm',
    label: '23¼" 4-Link Arm → Bush Eye',
    sectionRef: 'Sec 5.11 (4-Link Suspension)',
    description:
      '1" heavy-wall CDS radius rod (23¼" center-to-center) saddled at both ends onto 1⅛" forged eye tubes.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        branch: {
          shape: 'round',
          height: r(25.4),
          width: r(25.4),
          wallThickness: r(3.25),
          cornerRadius: 0,
          clockingDeg: 0,
        },
        main: {
          shape: 'round',
          height: r(28.58),
          width: r(28.58),
          wallThickness: r(3.2),
          cornerRadius: 0,
          clockingDeg: 0,
        },
        intersectionAngleDeg: 90,
        lateralOffset: 0,
        rootGap: r(0.8),
        cutMode: 'saddle',
        weldBevelDeg: 30,
        rootLand: r(1.0),
        branchLength: r(140, unit === 'in' ? 2 : 0),
        mainLength: r(120, unit === 'in' ? 2 : 0),
        dualEndEnabled: true,
        endBRotationDeg: 0,
        overallLength: r(590.55, unit === 'in' ? 2 : 1),
        lengthRef: 'center-to-center',
        endB: {
          main: {
            shape: 'round',
            height: r(28.58),
            width: r(28.58),
            wallThickness: r(3.2),
            cornerRadius: 0,
            clockingDeg: 0,
          },
          intersectionAngleDeg: 90,
          lateralOffset: 0,
          rootGap: r(0.8),
          cutMode: 'saddle',
          weldBevelDeg: 30,
          rootLand: r(1.0),
        },
      };
    },
  },
  {
    id: 'escort-panhard-rod',
    label: '28¼" Panhard Rod → Axle Eye',
    sectionRef: 'Sec 5.13 (Panhard Locator)',
    description:
      '1" CDS lateral Panhard rod (28¼" center-to-center, inboard of RH 4-link) coped cleanly onto 1¼" chassis/axle pivot tubes.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        branch: {
          shape: 'round',
          height: r(25.4),
          width: r(25.4),
          wallThickness: r(3.25),
          cornerRadius: 0,
          clockingDeg: 0,
        },
        main: {
          shape: 'round',
          height: r(31.75),
          width: r(31.75),
          wallThickness: r(3.2),
          cornerRadius: 0,
          clockingDeg: 0,
        },
        intersectionAngleDeg: 90,
        lateralOffset: 0,
        rootGap: r(0.8),
        cutMode: 'saddle',
        weldBevelDeg: 30,
        rootLand: r(1.0),
        branchLength: r(140, unit === 'in' ? 2 : 0),
        mainLength: r(140, unit === 'in' ? 2 : 0),
        dualEndEnabled: true,
        endBRotationDeg: 0,
        overallLength: r(715.0, unit === 'in' ? 2 : 1),
        lengthRef: 'center-to-center',
        endB: {
          main: {
            shape: 'round',
            height: r(31.75),
            width: r(31.75),
            wallThickness: r(3.2),
            cornerRadius: 0,
            clockingDeg: 0,
          },
          intersectionAngleDeg: 90,
          lateralOffset: 0,
          rootGap: r(0.8),
          cutMode: 'saddle',
          weldBevelDeg: 30,
          rootLand: r(1.0),
        },
      };
    },
  },
];
