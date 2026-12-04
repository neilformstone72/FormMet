import {
  CageTemplateId,
  JointProfileInput,
  SheetBendInput,
  TubeBendInput,
  UnitSystem,
} from '../types/engineering';
import {
  ESCORT_JOINT_SAMPLES,
  ESCORT_SHEET_SAMPLES,
  ESCORT_TUBE_SAMPLES,
} from './escortSamples';

export interface GuideSheetSample {
  id: string;
  guideId: BuildGuideId;
  guideLabel: string;
  label: string;
  sectionRef: string;
  description: string;
  build: (unit: UnitSystem) => SheetBendInput;
}

export interface GuideTubeSample {
  id: string;
  guideId: BuildGuideId;
  guideLabel: string;
  label: string;
  sectionRef: string;
  description: string;
  build: (unit: UnitSystem) => TubeBendInput;
}

export interface GuideJointSample {
  id: string;
  guideId: BuildGuideId;
  guideLabel: string;
  label: string;
  sectionRef: string;
  description: string;
  build: (unit: UnitSystem) => JointProfileInput;
}

export type BuildGuideId =
  | 'peugeot-205-pts'
  | 'spec-miata'
  | 'haynes-roadster'
  | 'escort-gr4';

export interface BuildGuidePack {
  id: BuildGuideId;
  shortName: string;
  title: string;
  subtitle: string;
  sourceRef: string;
  cageTemplateId: CageTemplateId;
  cageTitle: string;
  cageDescription: string;
  cageHighlights: string[];
  accentColor: 'blue' | 'red' | 'emerald' | 'amber';
  sheetSamples: GuideSheetSample[];
  tubeSamples: GuideTubeSample[];
  jointSamples: GuideJointSample[];
}

const scaleFromMm =
  (unit: UnitSystem) =>
  (mm: number, dec = unit === 'in' ? 3 : 2) =>
    Number((mm * (unit === 'in' ? 1 / 25.4 : 1)).toFixed(dec));

// ============================================================================
// 1. PEUGEOT 205 GTI / RALLYE — PEUGEOT TALBOT SPORT (PTS) GROUP A
// ============================================================================

const PEUGEOT_SHEET_SAMPLES: GuideSheetSample[] = [
  {
    id: 'p205-pts-sump-guard',
    guideId: 'peugeot-205-pts',
    guideLabel: 'Peugeot 205 PTS',
    label: 'PTS 5 mm Works Alloy Sump Guard',
    sectionRef: 'PTS Gr.A / FIA A-5213',
    description:
      '520 mm wide × 5.0 mm 6061-T6 alloy skid plate with 18° nose ski turn-up and 12° rear subframe kick-up.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        materialId: 'alu-6061-t6',
        customUtsMPa: 310,
        customYieldMPa: 276,
        customModulusGPa: 68.9,
        thickness: r(5.0),
        insideRadius: r(12.5, unit === 'in' ? 2 : 1),
        bendWidth: r(520.0, unit === 'in' ? 2 : 1),
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.43,
        vDieOpening: r(50.0, unit === 'in' ? 2 : 1),
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'p205-sg1', length: r(165.0, unit === 'in' ? 2 : 1), bendAngle: 18, direction: 'up' },
          { id: 'p205-sg2', length: r(340.0, unit === 'in' ? 2 : 1), bendAngle: 12, direction: 'up' },
          { id: 'p205-sg3', length: r(135.0, unit === 'in' ? 2 : 1), bendAngle: 12, direction: 'up' },
        ],
      };
    },
  },
  {
    id: 'p205-subframe-gusset',
    guideId: 'peugeot-205-pts',
    guideLabel: 'Peugeot 205 PTS',
    label: 'Group A Front Subframe Wishbone Gusset',
    sectionRef: 'PTS Chassis Reinforcement',
    description:
      '3.0 mm mild steel C-channel doubler boxing the lower XU wishbone pivot pocket on the 205 front cradle.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        materialId: 'mild-steel-a36',
        customUtsMPa: 400,
        customYieldMPa: 250,
        customModulusGPa: 200,
        thickness: r(3.0),
        insideRadius: r(4.0),
        bendWidth: r(185.0, unit === 'in' ? 2 : 1),
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.42,
        vDieOpening: r(24.0, unit === 'in' ? 2 : 1),
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'p205-sub1', length: r(42.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'p205-sub2', length: r(64.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'p205-sub3', length: r(42.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
        ],
      };
    },
  },
  {
    id: 'p205-strut-top-plate',
    guideId: 'peugeot-205-pts',
    guideLabel: 'Peugeot 205 PTS',
    label: 'Front Strut Turret FIA Reinforcing Ring',
    sectionRef: 'PTS Gr.A Turret Spec',
    description:
      '3.0 mm E355/mild steel stepped turret reinforcing bracket matching the inner wing-to-firewall lip.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        materialId: 'mild-steel-a36',
        customUtsMPa: 400,
        customYieldMPa: 250,
        customModulusGPa: 200,
        thickness: r(3.0),
        insideRadius: r(3.5),
        bendWidth: r(140.0, unit === 'in' ? 2 : 1),
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.42,
        vDieOpening: r(24.0, unit === 'in' ? 2 : 1),
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'p205-st1', length: r(35.0, unit === 'in' ? 2 : 1), bendAngle: 68, direction: 'up' },
          { id: 'p205-st2', length: r(115.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'down' },
          { id: 'p205-st3', length: r(38.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'down' },
        ],
      };
    },
  },
];

const PEUGEOT_TUBE_SAMPLES: GuideTubeSample[] = [
  {
    id: 'p205-main-hoop',
    guideId: 'peugeot-205-pts',
    guideLabel: 'Peugeot 205 PTS',
    label: '205 PTS 45×2.5 mm Main Rollbar Hoop',
    sectionRef: 'FIA Art. 253 / Form A-5213',
    description:
      '45 × 2.5 mm EN 10305 E355 CDS main hoop tailored for 205 3-door B-pillars (2 × 80° bends, 135 mm CLR).',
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
          { id: 'p205-mh1', straightBefore: r(875, unit === 'in' ? 2 : 0), bendAngle: 80, rotationDeg: 0 },
          { id: 'p205-mh2', straightBefore: r(725, unit === 'in' ? 2 : 0), bendAngle: 80, rotationDeg: 0 },
        ],
        trailingStraight: r(875, unit === 'in' ? 2 : 0),
        fabMethod: 'rotary-draw',
        minClampStraight: r(100, unit === 'in' ? 2 : 0),
        dieStartOffset: 0,
        springbackScale: 1.0,
        baseSpringbackOffsetDeg: 0.6,
      };
    },
  },
  {
    id: 'p205-sump-crossbar',
    guideId: 'peugeot-205-pts',
    guideLabel: 'Peugeot 205 PTS',
    label: 'PTS 38 mm Front Sump Guard Transverse Bar',
    sectionRef: 'PTS Gr.A Skid Mount',
    description:
      '38.0 × 2.5 mm CDS forward transverse mount bar cradling the XU sump and bolting into the front chassis legs.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      const od = r(38.0);
      return {
        materialId: 'cds-e355',
        shape: 'round',
        outerDiameter: od,
        widthPerp: od,
        wallThickness: r(2.5),
        centerlineRadius: r(114.0, unit === 'in' ? 2 : 1),
        mandrelType: 'none',
        bends: [
          { id: 'p205-sc1', straightBefore: r(185, unit === 'in' ? 2 : 0), bendAngle: 52, rotationDeg: 0 },
          { id: 'p205-sc2', straightBefore: r(410, unit === 'in' ? 2 : 0), bendAngle: 52, rotationDeg: 0 },
        ],
        trailingStraight: r(185, unit === 'in' ? 2 : 0),
        fabMethod: 'rotary-draw',
        minClampStraight: r(90, unit === 'in' ? 2 : 0),
        dieStartOffset: 0,
        springbackScale: 1.0,
      };
    },
  },
  {
    id: 'p205-strut-brace',
    guideId: 'peugeot-205-pts',
    guideLabel: 'Peugeot 205 PTS',
    label: '205 Group A Front Upper Strut Brace',
    sectionRef: 'PTS XU5/XU9 Clearance',
    description:
      '38.1 × 2.0 mm CDS McPherson strut brace with shallow 16° rear-swept offsets clearing the XU9 inlet plenum.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      const od = r(38.1);
      return {
        materialId: 'cds-e355',
        shape: 'round',
        outerDiameter: od,
        widthPerp: od,
        wallThickness: r(2.0),
        centerlineRadius: r(114.3, unit === 'in' ? 2 : 1),
        mandrelType: 'none',
        bends: [
          { id: 'p205-sb1', straightBefore: r(165, unit === 'in' ? 2 : 0), bendAngle: 16, rotationDeg: 0 },
          { id: 'p205-sb2', straightBefore: r(630, unit === 'in' ? 2 : 0), bendAngle: 16, rotationDeg: 0 },
        ],
        trailingStraight: r(165, unit === 'in' ? 2 : 0),
        fabMethod: 'rotary-draw',
        minClampStraight: r(85, unit === 'in' ? 2 : 0),
        dieStartOffset: 0,
        springbackScale: 1.0,
      };
    },
  },
];

const PEUGEOT_JOINT_SAMPLES: GuideJointSample[] = [
  {
    id: 'p205-rear-backstay-miter',
    guideId: 'peugeot-205-pts',
    guideLabel: 'Peugeot 205 PTS',
    label: '205 Rear Backstay → Hatch Arch Plate Miter',
    sectionRef: 'PTS Gr.A / FIA Art. 253',
    description:
      '40 × 2.0 mm rear backstay mitered at 51° (39° from vertical) to land flush onto the 120 cm² rear arch plate.',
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
          height: r(120.0, unit === 'in' ? 2 : 1),
          width: r(105.0, unit === 'in' ? 2 : 1),
          wallThickness: r(3.0),
          cornerRadius: 0,
          clockingDeg: 0,
        },
        intersectionAngleDeg: 51,
        lateralOffset: 0,
        rootGap: 0,
        cutMode: 'miter',
        weldBevelDeg: 0,
        rootLand: r(1.0),
        branchLength: r(180, unit === 'in' ? 2 : 0),
        mainLength: r(150, unit === 'in' ? 2 : 0),
        dualEndEnabled: false,
        endBRotationDeg: 0,
        overallLength: r(480, unit === 'in' ? 2 : 0),
        lengthRef: 'center-to-center',
      };
    },
  },
  {
    id: 'p205-door-xbar',
    guideId: 'peugeot-205-pts',
    guideLabel: 'Peugeot 205 PTS',
    label: '205 Door X-Bar Compound Cope',
    sectionRef: 'FIA Drawing 253-9',
    description:
      '40 × 2.0 mm upper door X-bar saddled between 45 mm front lateral leg and 45 mm main rollbar upright.',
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
        intersectionAngleDeg: 58,
        lateralOffset: 0,
        rootGap: r(0.8),
        cutMode: 'saddle',
        weldBevelDeg: 30,
        rootLand: r(1.0),
        branchLength: r(160, unit === 'in' ? 2 : 0),
        mainLength: r(200, unit === 'in' ? 2 : 0),
        dualEndEnabled: true,
        endBRotationDeg: 14,
        overallLength: r(885, unit === 'in' ? 2 : 0),
        lengthRef: 'center-to-center',
        endB: {
          main: {
            shape: 'round',
            height: r(45.0),
            width: r(45.0),
            wallThickness: r(2.5),
            cornerRadius: 0,
            clockingDeg: 0,
          },
          intersectionAngleDeg: 56,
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
    id: 'p205-subframe-tie',
    guideId: 'peugeot-205-pts',
    guideLabel: 'Peugeot 205 PTS',
    label: 'Lower Subframe Tie → Guard Bar Saddle',
    sectionRef: 'PTS Gr.A Front Cradle',
    description:
      '31.75 × 2.0 mm lower wishbone tie bar coped at 90° onto the 38 mm sump guard transverse mount.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        branch: {
          shape: 'round',
          height: r(31.75),
          width: r(31.75),
          wallThickness: r(2.0),
          cornerRadius: 0,
          clockingDeg: 0,
        },
        main: {
          shape: 'round',
          height: r(38.0),
          width: r(38.0),
          wallThickness: r(2.5),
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
        mainLength: r(180, unit === 'in' ? 2 : 0),
        dualEndEnabled: false,
        endBRotationDeg: 0,
        overallLength: r(320, unit === 'in' ? 2 : 0),
        lengthRef: 'center-to-center',
      };
    },
  },
];

// ============================================================================
// 2. SPEC MIATA (NA / NB) — SCCA GCR §9.4 / NASA CCR §15.6
// ============================================================================

const MIATA_SHEET_SAMPLES: GuideSheetSample[] = [
  {
    id: 'miata-sill-plinth',
    guideId: 'spec-miata',
    guideLabel: 'Spec Miata (SCCA/NASA)',
    label: 'NA/NB Sill Step Plinth Plate (6"×6"×.080")',
    sectionRef: 'SCCA GCR §9.4.E',
    description:
      '2.03 mm (0.080") mild steel floor-to-sill stepped mounting plate wrapping the Miata rocker flange under the main hoop.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        materialId: 'mild-steel-a36',
        customUtsMPa: 400,
        customYieldMPa: 250,
        customModulusGPa: 200,
        thickness: r(2.03),
        insideRadius: r(2.5),
        bendWidth: r(152.4, unit === 'in' ? 2 : 1),
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.42,
        vDieOpening: r(16.0, unit === 'in' ? 2 : 1),
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'sm-p1', length: r(76.2, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'sm-p2', length: r(76.2, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
        ],
      };
    },
  },
  {
    id: 'miata-rad-diverter',
    guideId: 'spec-miata',
    guideLabel: 'Spec Miata (SCCA/NASA)',
    label: 'NA/NB Alloy Radiator Air-Diverter Shroud',
    sectionRef: 'Spec Miata Cooling Duct',
    description:
      '1.25 mm (0.050") 5052-H32 aluminum upper nose-to-core-support air diverter tray preventing high-speed bypass.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        materialId: 'alu-5052-h32',
        customUtsMPa: 228,
        customYieldMPa: 193,
        customModulusGPa: 70.3,
        thickness: r(1.27),
        insideRadius: r(2.0),
        bendWidth: r(635.0, unit === 'in' ? 2 : 1),
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.4,
        vDieOpening: r(10.0, unit === 'in' ? 2 : 1),
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'sm-r1', length: r(25.4, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'down' },
          { id: 'sm-r2', length: r(165.0, unit === 'in' ? 2 : 1), bendAngle: 28, direction: 'down' },
          { id: 'sm-r3', length: r(50.8, unit === 'in' ? 2 : 1), bendAngle: 28, direction: 'down' },
        ],
      };
    },
  },
  {
    id: 'miata-seat-bracket',
    guideId: 'spec-miata',
    guideLabel: 'Spec Miata (SCCA/NASA)',
    label: 'Low-Mount Race Seat Side Rail Bracket',
    sectionRef: 'SCCA GCR §9.3.19 Seat Mount',
    description:
      '3.18 mm (1/8") mild steel stepped floor-pan adapter dropping an aluminum containment seat onto Miata floor humps.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        materialId: 'mild-steel-a36',
        customUtsMPa: 400,
        customYieldMPa: 250,
        customModulusGPa: 200,
        thickness: r(3.18),
        insideRadius: r(4.0),
        bendWidth: r(380.0, unit === 'in' ? 2 : 1),
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.42,
        vDieOpening: r(25.4, unit === 'in' ? 2 : 1),
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'sm-s1', length: r(38.1, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'sm-s2', length: r(57.2, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'down' },
          { id: 'sm-s3', length: r(44.5, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'down' },
        ],
      };
    },
  },
];

const MIATA_TUBE_SAMPLES: GuideTubeSample[] = [
  {
    id: 'miata-main-hoop',
    guideId: 'spec-miata',
    guideLabel: 'Spec Miata (SCCA/NASA)',
    label: 'Spec Miata 1.50"×0.095" Main Roll Hoop',
    sectionRef: 'SCCA GCR §9.4 (<2,500 lb DOM)',
    description:
      '1.500" × 0.095" (38.1 × 2.41 mm) DOM main hoop on Pro-Tools 4.5" CLR die contoured tightly inside an NA/NB hardtop.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      const od = r(38.1);
      return {
        materialId: 'cds-e355',
        shape: 'round',
        outerDiameter: od,
        widthPerp: od,
        wallThickness: r(2.41),
        centerlineRadius: r(114.3, unit === 'in' ? 2 : 1),
        mandrelType: 'none',
        toolingProfileId: 'protools-150-450',
        bends: [
          { id: 'sm-mh1', straightBefore: r(800, unit === 'in' ? 2 : 0), bendAngle: 78, rotationDeg: 0 },
          { id: 'sm-mh2', straightBefore: r(705, unit === 'in' ? 2 : 0), bendAngle: 78, rotationDeg: 0 },
        ],
        trailingStraight: r(800, unit === 'in' ? 2 : 0),
        fabMethod: 'rotary-draw',
        minClampStraight: r(88.9, unit === 'in' ? 2 : 0),
        dieStartOffset: 0,
        springbackScale: 1.05,
        baseSpringbackOffsetDeg: 0.4,
      };
    },
  },
  {
    id: 'miata-nascar-door-bar',
    guideId: 'spec-miata',
    guideLabel: 'Spec Miata (SCCA/NASA)',
    label: 'Bowed NASCAR Driver Door Bar (1.50" DOM)',
    sectionRef: 'Spec Miata Curved Side Bar',
    description:
      'Dual-bend outward-bowed NASCAR door bar (25° entry + 25° return) maximizing driver elbow clearance inside gutted Miata doors.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      const od = r(38.1);
      return {
        materialId: 'cds-e355',
        shape: 'round',
        outerDiameter: od,
        widthPerp: od,
        wallThickness: r(2.41),
        centerlineRadius: r(114.3, unit === 'in' ? 2 : 1),
        mandrelType: 'none',
        toolingProfileId: 'protools-150-450',
        bends: [
          { id: 'sm-nb1', straightBefore: r(195, unit === 'in' ? 2 : 0), bendAngle: 25, rotationDeg: 0 },
          { id: 'sm-nb2', straightBefore: r(430, unit === 'in' ? 2 : 0), bendAngle: 25, rotationDeg: 0 },
        ],
        trailingStraight: r(195, unit === 'in' ? 2 : 0),
        fabMethod: 'rotary-draw',
        minClampStraight: r(88.9, unit === 'in' ? 2 : 0),
        dieStartOffset: 0,
        springbackScale: 1.05,
        baseSpringbackOffsetDeg: 0.4,
      };
    },
  },
  {
    id: 'miata-front-halo',
    guideId: 'spec-miata',
    guideLabel: 'Spec Miata (SCCA/NASA)',
    label: 'Spec Miata Hardtop Roof Halo (1.50" DOM)',
    sectionRef: 'SCCA §9.4.B Header Halo',
    description:
      'Continuous 1.50" × 0.095" DOM windshield halo hugging the upper Miata hardtop perimeter (2 × 84° front corner bends).',
    build: (unit) => {
      const r = scaleFromMm(unit);
      const od = r(38.1);
      return {
        materialId: 'cds-e355',
        shape: 'round',
        outerDiameter: od,
        widthPerp: od,
        wallThickness: r(2.41),
        centerlineRadius: r(114.3, unit === 'in' ? 2 : 1),
        mandrelType: 'none',
        toolingProfileId: 'protools-150-450',
        bends: [
          { id: 'sm-fh1', straightBefore: r(460, unit === 'in' ? 2 : 0), bendAngle: 84, rotationDeg: 0 },
          { id: 'sm-fh2', straightBefore: r(690, unit === 'in' ? 2 : 0), bendAngle: 84, rotationDeg: 0 },
        ],
        trailingStraight: r(460, unit === 'in' ? 2 : 0),
        fabMethod: 'rotary-draw',
        minClampStraight: r(88.9, unit === 'in' ? 2 : 0),
        dieStartOffset: 0,
        springbackScale: 1.05,
        baseSpringbackOffsetDeg: 0.4,
      };
    },
  },
];

const MIATA_JOINT_SAMPLES: GuideJointSample[] = [
  {
    id: 'miata-nascar-to-apillar',
    guideId: 'spec-miata',
    guideLabel: 'Spec Miata (SCCA/NASA)',
    label: 'NASCAR Door Bar → A-Pillar Compound Cope',
    sectionRef: 'Spec Miata Door Entry',
    description:
      '1.50" DOM bowed NASCAR door bar coped at 66° onto the swept 1.50" A-pillar downbar with 18° dihedral twist to B-hoop.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        branch: {
          shape: 'round',
          height: r(38.1),
          width: r(38.1),
          wallThickness: r(2.41),
          cornerRadius: 0,
          clockingDeg: 0,
        },
        main: {
          shape: 'round',
          height: r(38.1),
          width: r(38.1),
          wallThickness: r(2.41),
          cornerRadius: 0,
          clockingDeg: 0,
        },
        intersectionAngleDeg: 66,
        lateralOffset: 0,
        rootGap: r(0.8),
        cutMode: 'saddle',
        weldBevelDeg: 30,
        rootLand: r(1.0),
        branchLength: r(150, unit === 'in' ? 2 : 0),
        mainLength: r(190, unit === 'in' ? 2 : 0),
        dualEndEnabled: true,
        endBRotationDeg: 18,
        overallLength: r(880, unit === 'in' ? 2 : 0),
        lengthRef: 'center-to-center',
        endB: {
          main: {
            shape: 'round',
            height: r(38.1),
            width: r(38.1),
            wallThickness: r(2.41),
            cornerRadius: 0,
            clockingDeg: 0,
          },
          intersectionAngleDeg: 82,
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
    id: 'miata-rear-shelf-miter',
    guideId: 'spec-miata',
    guideLabel: 'Spec Miata (SCCA/NASA)',
    label: 'Rear Stay → Package-Shelf Plate Miter',
    sectionRef: 'NA/NB Rear Deck Plinth',
    description:
      '1.50" × 0.095" DOM rear stay mitered at 49° (41° slope) to land cleanly onto the Miata rear shock-well package shelf.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        branch: {
          shape: 'round',
          height: r(38.1),
          width: r(38.1),
          wallThickness: r(2.41),
          cornerRadius: 0,
          clockingDeg: 0,
        },
        main: {
          shape: 'flat',
          height: r(152.4, unit === 'in' ? 2 : 1),
          width: r(152.4, unit === 'in' ? 2 : 1),
          wallThickness: r(2.03),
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
        mainLength: r(150, unit === 'in' ? 2 : 0),
        dualEndEnabled: false,
        endBRotationDeg: 0,
        overallLength: r(450, unit === 'in' ? 2 : 0),
        lengthRef: 'center-to-center',
      };
    },
  },
  {
    id: 'miata-harness-bar',
    guideId: 'spec-miata',
    guideLabel: 'Spec Miata (SCCA/NASA)',
    label: 'Shoulder Harness Crossbar → Main Hoop Cope',
    sectionRef: 'SCCA §9.4.C Belt Bar',
    description:
      'Equal-diameter 1.50" × 0.095" DOM T-saddle coped onto both Main Hoop uprights at shoulder pass-through height.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        branch: {
          shape: 'round',
          height: r(38.1),
          width: r(38.1),
          wallThickness: r(2.41),
          cornerRadius: 0,
          clockingDeg: 0,
        },
        main: {
          shape: 'round',
          height: r(38.1),
          width: r(38.1),
          wallThickness: r(2.41),
          cornerRadius: 0,
          clockingDeg: 0,
        },
        intersectionAngleDeg: 84,
        lateralOffset: 0,
        rootGap: r(0.8),
        cutMode: 'saddle',
        weldBevelDeg: 30,
        rootLand: r(1.0),
        branchLength: r(150, unit === 'in' ? 2 : 0),
        mainLength: r(180, unit === 'in' ? 2 : 0),
        dualEndEnabled: true,
        endBRotationDeg: 0,
        overallLength: r(1140, unit === 'in' ? 2 : 0),
        lengthRef: 'center-to-center',
        endB: {
          main: {
            shape: 'round',
            height: r(38.1),
            width: r(38.1),
            wallThickness: r(2.41),
            cornerRadius: 0,
            clockingDeg: 0,
          },
          intersectionAngleDeg: 84,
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

// ============================================================================
// 3. HAYNES ROADSTER (CHRIS GIBBS) — SIERRA IRS SPACEFRAME
// ============================================================================

const HAYNES_SHEET_SAMPLES: GuideSheetSample[] = [
  {
    id: 'haynes-tunnel-cover',
    guideId: 'haynes-roadster',
    guideLabel: 'Haynes Roadster (IRS)',
    label: 'Type-9 / MT75 Tunnel U-Channel Cover',
    sectionRef: 'Chris Gibbs Ch. 5',
    description:
      '1.2 mm 5052-H32 aluminum 3-sided structural tunnel cover folded to box the 230 mm wide × 295 mm tall Haynes tunnel.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        materialId: 'alu-5052-h32',
        customUtsMPa: 228,
        customYieldMPa: 193,
        customModulusGPa: 70.3,
        thickness: r(1.2),
        insideRadius: r(2.0),
        bendWidth: r(1060.0, unit === 'in' ? 2 : 1),
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.4,
        vDieOpening: r(10.0, unit === 'in' ? 2 : 1),
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'hr-t1', length: r(295.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'hr-t2', length: r(230.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'hr-t3', length: r(295.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
        ],
      };
    },
  },
  {
    id: 'haynes-firewall-bulkhead',
    guideId: 'haynes-roadster',
    guideLabel: 'Haynes Roadster (IRS)',
    label: 'Scuttle & Engine Bay Alloy Firewall',
    sectionRef: 'Chris Gibbs Ch. 16',
    description:
      '1.6 mm (16ga) 5052-H32 aluminum firewall panel with 20 mm folded perimeter rivet flanges sealing the cockpit.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        materialId: 'alu-5052-h32',
        customUtsMPa: 228,
        customYieldMPa: 193,
        customModulusGPa: 70.3,
        thickness: r(1.6),
        insideRadius: r(2.0),
        bendWidth: r(1070.0, unit === 'in' ? 2 : 1),
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.4,
        vDieOpening: r(14.0, unit === 'in' ? 2 : 1),
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'hr-fw1', length: r(20.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'hr-fw2', length: r(420.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'hr-fw3', length: r(20.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
        ],
      };
    },
  },
  {
    id: 'haynes-diff-bracket',
    guideId: 'haynes-roadster',
    guideLabel: 'Haynes Roadster (IRS)',
    label: 'Sierra 7" IRS Diff Top Carrier Bracket',
    sectionRef: 'Chris Gibbs Ch. 4 (IRS Bay)',
    description:
      '4.0 mm mild steel heavy-duty U-saddle mounting the twin upper ears of the Ford Sierra 7"/7.5" IRS differential.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        materialId: 'mild-steel-a36',
        customUtsMPa: 400,
        customYieldMPa: 250,
        customModulusGPa: 200,
        thickness: r(4.0),
        insideRadius: r(5.0),
        bendWidth: r(75.0, unit === 'in' ? 2 : 1),
        process: 'air',
        kFactorMode: 'auto',
        manualKFactor: 0.42,
        vDieOpening: r(32.0, unit === 'in' ? 2 : 1),
        autoVDie: true,
        dimensionRef: 'outside',
        flanges: [
          { id: 'hr-d1', length: r(52.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'hr-d2', length: r(112.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
          { id: 'hr-d3', length: r(52.0, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
        ],
      };
    },
  },
];

const HAYNES_TUBE_SAMPLES: GuideTubeSample[] = [
  {
    id: 'haynes-roll-hoop',
    guideId: 'haynes-roadster',
    guideLabel: 'Haynes Roadster (IRS)',
    label: 'Haynes IVA/MSA Main Roll Hoop (45×2.5 mm)',
    sectionRef: 'Chris Gibbs Ch. 4 / IVA',
    description:
      '45.0 × 2.5 mm CDS tall roadster rollover bar spanning across the 950 mm rear bulkhead belt rails (2 × 85° bends).',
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
          { id: 'hr-rh1', straightBefore: r(585, unit === 'in' ? 2 : 0), bendAngle: 85, rotationDeg: 0 },
          { id: 'hr-rh2', straightBefore: r(740, unit === 'in' ? 2 : 0), bendAngle: 85, rotationDeg: 0 },
        ],
        trailingStraight: r(585, unit === 'in' ? 2 : 0),
        fabMethod: 'rotary-draw',
        minClampStraight: r(100, unit === 'in' ? 2 : 0),
        dieStartOffset: 0,
        springbackScale: 1.0,
        baseSpringbackOffsetDeg: 0.6,
      };
    },
  },
  {
    id: 'haynes-lower-rail',
    guideId: 'haynes-roadster',
    guideLabel: 'Haynes Roadster (IRS)',
    label: '25×25 mm Lower Perimeter Rail Nose Taper',
    sectionRef: 'Chris Gibbs Ch. 3',
    description:
      '25 × 25 × 2.0 mm square mild steel bottom chassis rail tapering 13.5° inward from scuttle bulkhead to front nose cone.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      const sz = r(25.0);
      return {
        materialId: 'mild-steel-a36',
        shape: 'square',
        outerDiameter: sz,
        widthPerp: sz,
        wallThickness: r(2.0),
        centerlineRadius: r(65.0, unit === 'in' ? 2 : 1),
        mandrelType: 'none',
        bends: [
          { id: 'hr-lr1', straightBefore: r(610, unit === 'in' ? 2 : 0), bendAngle: 1.5, rotationDeg: 0 },
          { id: 'hr-lr2', straightBefore: r(1060, unit === 'in' ? 2 : 0), bendAngle: 13.5, rotationDeg: 0 },
        ],
        trailingStraight: r(1240, unit === 'in' ? 2 : 0),
        fabMethod: 'rotary-draw',
        minClampStraight: r(75, unit === 'in' ? 2 : 0),
        dieStartOffset: 0,
        springbackScale: 1.0,
      };
    },
  },
  {
    id: 'haynes-scuttle-hoop',
    guideId: 'haynes-roadster',
    guideLabel: 'Haynes Roadster (IRS)',
    label: '25×25 mm Arched Scuttle Cowl Hoop',
    sectionRef: 'Chris Gibbs Ch. 3 / Fig. 3.12',
    description:
      '25 × 25 × 2.0 mm square mild steel upper dash/scuttle arch carrying the windscreen base and bonnet hinge lip.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      const sz = r(25.0);
      return {
        materialId: 'mild-steel-a36',
        shape: 'square',
        outerDiameter: sz,
        widthPerp: sz,
        wallThickness: r(2.0),
        centerlineRadius: r(70.0, unit === 'in' ? 2 : 1),
        mandrelType: 'none',
        bends: [
          { id: 'hr-sh1', straightBefore: r(185, unit === 'in' ? 2 : 0), bendAngle: 44, rotationDeg: 0 },
          { id: 'hr-sh2', straightBefore: r(690, unit === 'in' ? 2 : 0), bendAngle: 44, rotationDeg: 0 },
        ],
        trailingStraight: r(185, unit === 'in' ? 2 : 0),
        fabMethod: 'rotary-draw',
        minClampStraight: r(70, unit === 'in' ? 2 : 0),
        dieStartOffset: 0,
        springbackScale: 1.0,
      };
    },
  },
];

const HAYNES_JOINT_SAMPLES: GuideJointSample[] = [
  {
    id: 'haynes-square-diagonal',
    guideId: 'haynes-roadster',
    guideLabel: 'Haynes Roadster (IRS)',
    label: '19×19 mm Side Diagonal → 25×25 mm Rail Miter',
    sectionRef: 'Chris Gibbs Ch. 3 Cockpit Bay',
    description:
      '19 × 19 × 1.6 mm square side diagonal coped between 25 × 25 × 2.0 mm lower floor rail and upper belt rail.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        branch: {
          shape: 'square',
          height: r(19.0),
          width: r(19.0),
          wallThickness: r(1.6),
          cornerRadius: r(2.5),
          clockingDeg: 0,
        },
        main: {
          shape: 'square',
          height: r(25.0),
          width: r(25.0),
          wallThickness: r(2.0),
          cornerRadius: r(3.0),
          clockingDeg: 0,
        },
        intersectionAngleDeg: 24,
        lateralOffset: 0,
        rootGap: r(0.6),
        cutMode: 'saddle',
        weldBevelDeg: 30,
        rootLand: r(0.8),
        branchLength: r(140, unit === 'in' ? 2 : 0),
        mainLength: r(180, unit === 'in' ? 2 : 0),
        dualEndEnabled: true,
        endBRotationDeg: 0,
        overallLength: r(1140, unit === 'in' ? 2 : 0),
        lengthRef: 'center-to-center',
        endB: {
          main: {
            shape: 'square',
            height: r(25.0),
            width: r(25.0),
            wallThickness: r(2.0),
            cornerRadius: r(3.0),
            clockingDeg: 0,
          },
          intersectionAngleDeg: 24,
          lateralOffset: 0,
          rootGap: r(0.6),
          cutMode: 'saddle',
          weldBevelDeg: 30,
          rootLand: r(0.8),
        },
      };
    },
  },
  {
    id: 'haynes-rollhoop-to-rail',
    guideId: 'haynes-roadster',
    guideLabel: 'Haynes Roadster (IRS)',
    label: '45 mm Round Rollbar → 25×25 Square Rail Cope',
    sectionRef: 'Chris Gibbs Ch. 4 Rollover Mount',
    description:
      '45 × 2.5 mm round CDS main rollbar foot coped/stepped across the 25 × 25 mm upper rear bulkhead box section.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        branch: {
          shape: 'round',
          height: r(45.0),
          width: r(45.0),
          wallThickness: r(2.5),
          cornerRadius: 0,
          clockingDeg: 0,
        },
        main: {
          shape: 'square',
          height: r(25.0),
          width: r(25.0),
          wallThickness: r(2.0),
          cornerRadius: r(3.0),
          clockingDeg: 0,
        },
        intersectionAngleDeg: 85,
        lateralOffset: 0,
        rootGap: r(0.8),
        cutMode: 'saddle',
        weldBevelDeg: 30,
        rootLand: r(1.0),
        branchLength: r(160, unit === 'in' ? 2 : 0),
        mainLength: r(180, unit === 'in' ? 2 : 0),
        dualEndEnabled: false,
        endBRotationDeg: 0,
        overallLength: r(450, unit === 'in' ? 2 : 0),
        lengthRef: 'center-to-center',
      };
    },
  },
  {
    id: 'haynes-irs-wishbone',
    guideId: 'haynes-roadster',
    guideLabel: 'Haynes Roadster (IRS)',
    label: 'Sierra IRS Wishbone → Crush Tube Saddle',
    sectionRef: 'Chris Gibbs Ch. 9–10 (IRS)',
    description:
      '19.05 × 2.0 mm (3/4") CDS rear IRS wishbone leg saddled at 64° onto a 25.4 mm inner poly-bush crush housing.',
    build: (unit) => {
      const r = scaleFromMm(unit);
      return {
        branch: {
          shape: 'round',
          height: r(19.05),
          width: r(19.05),
          wallThickness: r(2.0),
          cornerRadius: 0,
          clockingDeg: 0,
        },
        main: {
          shape: 'round',
          height: r(25.4),
          width: r(25.4),
          wallThickness: r(2.5),
          cornerRadius: 0,
          clockingDeg: 0,
        },
        intersectionAngleDeg: 64,
        lateralOffset: 0,
        rootGap: r(0.6),
        cutMode: 'saddle',
        weldBevelDeg: 30,
        rootLand: r(0.8),
        branchLength: r(130, unit === 'in' ? 2 : 0),
        mainLength: r(110, unit === 'in' ? 2 : 0),
        dualEndEnabled: true,
        endBRotationDeg: 0,
        overallLength: r(345, unit === 'in' ? 2 : 0),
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
          intersectionAngleDeg: 78,
          lateralOffset: 0,
          rootGap: r(0.6),
          cutMode: 'saddle',
          weldBevelDeg: 30,
          rootLand: r(0.8),
        },
      };
    },
  },
];

// ============================================================================
// 4. FORD ESCORT MK1/MK2 GROUP 4 (WRAPPED INTO UNIFIED PACK)
// ============================================================================

const ESCORT_SHEET_WRAPPED: GuideSheetSample[] = ESCORT_SHEET_SAMPLES.map((s) => ({
  ...s,
  guideId: 'escort-gr4',
  guideLabel: 'Ford Escort Gr.4',
}));

const ESCORT_TUBE_WRAPPED: GuideTubeSample[] = ESCORT_TUBE_SAMPLES.map((s) => ({
  ...s,
  guideId: 'escort-gr4',
  guideLabel: 'Ford Escort Gr.4',
}));

const ESCORT_JOINT_WRAPPED: GuideJointSample[] = ESCORT_JOINT_SAMPLES.map((s) => ({
  ...s,
  guideId: 'escort-gr4',
  guideLabel: 'Ford Escort Gr.4',
}));

export const BUILD_GUIDE_PACKS: BuildGuidePack[] = [
  {
    id: 'peugeot-205-pts',
    shortName: 'Peugeot 205 PTS',
    title: 'Peugeot 205 GTI / Rallye — PTS Group A Rally Prep',
    subtitle: 'Peugeot Talbot Sport build specs & FIA Homologation A-5213 cage/skid/brace pack',
    sourceRef: 'PTS Gr.A Manual / A-5213',
    cageTemplateId: 'peugeot-205-pts',
    cageTitle: 'Peugeot 205 PTS Group A Rally Cage & Braces (12-Pt FIA)',
    cageDescription:
      '45×2.5 mm CDS FIA Art. 253 cage with Art. 253.8.2.6 windscreen struts, crossed door bars, rear arch stays, XU upper strut tower brace, lower wishbone anti-dive tie & 38 mm sump guard crossbar.',
    cageHighlights: ['45×2.5 / 40×2.0 CDS', 'FIA Art. 253 Pass', '5 mm PTS Sump Guard'],
    accentColor: 'blue',
    sheetSamples: PEUGEOT_SHEET_SAMPLES,
    tubeSamples: PEUGEOT_TUBE_SAMPLES,
    jointSamples: PEUGEOT_JOINT_SAMPLES,
  },
  {
    id: 'spec-miata',
    shortName: 'Spec Miata NA/NB',
    title: 'Spec Miata (NA / NB) — SCCA GCR & NASA CCR Cage Pack',
    subtitle: '1.500"×0.095" DOM (<2,500 lb bracket) with bowed NASCAR door bars & package-shelf plinths',
    sourceRef: 'SCCA GCR §9.4 / NASA §15.6',
    cageTemplateId: 'spec-miata',
    cageTitle: 'Spec Miata (NA/NB) SCCA / NASA Track Rollcage',
    cageDescription:
      'Tight hardtop-contoured 1.500"×0.095" DOM cage featuring twin outward-bowed NASCAR door bars with vertical tie struts, front halo, A-pillar downbars, dash bar & rear package-shelf stays.',
    cageHighlights: ['1.50"×0.095" DOM', 'Bowed NASCAR Door Bars', 'SCCA / NASA Audit'],
    accentColor: 'red',
    sheetSamples: MIATA_SHEET_SAMPLES,
    tubeSamples: MIATA_TUBE_SAMPLES,
    jointSamples: MIATA_JOINT_SAMPLES,
  },
  {
    id: 'haynes-roadster',
    shortName: 'Haynes Roadster IRS',
    title: 'Haynes Roadster (Chris Gibbs) — Sierra IRS Kit Car',
    subtitle: '25×25 & 19×19 mm square spaceframe, Sierra IRS diff & double wishbones + 5052 alloy panels',
    sourceRef: 'Chris Gibbs Haynes Manual',
    cageTemplateId: 'haynes-roadster',
    cageTitle: 'Haynes Roadster Sierra IRS Spaceframe (Full Car)',
    cageDescription:
      'Full 3D spaceframe built from 25×25×2.0 mm and 19×19×1.6 mm square RHS, 45×2.5 mm CDS main rollbar, Sierra IRS differential cradle, front & rear double wishbones, drivetrain & folded alloy skins.',
    cageHighlights: ['25×25 & 19×19 SHS', 'Sierra IRS Wishbones', 'Full 3D Car & BOM'],
    accentColor: 'emerald',
    sheetSamples: HAYNES_SHEET_SAMPLES,
    tubeSamples: HAYNES_TUBE_SAMPLES,
    jointSamples: HAYNES_JOINT_SAMPLES,
  },
  {
    id: 'escort-gr4',
    shortName: 'Ford Escort Gr.4',
    title: 'Ford Escort Mk1 / Mk2 Group 4 Rally Preparation',
    subtitle: 'Boreham Works Rally Preparation Manual drawings, assemblies & cut lists',
    sourceRef: 'Sec 2.3 · 5.11 · 6.2 · 10.2',
    cageTemplateId: 'escort-gr4',
    cageTitle: 'Ford Escort Mk1 / Mk2 Group 4 Rally Prep (Manual)',
    cageDescription:
      '14-point FIA App. J 45×2.5 mm CDS safety cage with rear arch mounting plates, Twin-Cam 1" strut brace, 23¼" 4-link + 36½" Panhard rear axle geometry, Atlas axle truss & Works 3/8" dural sump guard.',
    cageHighlights: ['14-Pt FIA Cage', '23¼" 4-Link + Panhard', 'Works 3/8" Sump Guard'],
    accentColor: 'amber',
    sheetSamples: ESCORT_SHEET_WRAPPED,
    tubeSamples: ESCORT_TUBE_WRAPPED,
    jointSamples: ESCORT_JOINT_WRAPPED,
  },
];

export const ALL_GUIDE_SHEET_SAMPLES: GuideSheetSample[] = BUILD_GUIDE_PACKS.flatMap(
  (g) => g.sheetSamples
);
export const ALL_GUIDE_TUBE_SAMPLES: GuideTubeSample[] = BUILD_GUIDE_PACKS.flatMap(
  (g) => g.tubeSamples
);
export const ALL_GUIDE_JOINT_SAMPLES: GuideJointSample[] = BUILD_GUIDE_PACKS.flatMap(
  (g) => g.jointSamples
);
