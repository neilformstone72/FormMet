import {
  CageAssemblyInput,
  CageDimensions,
  CageMemberSpec,
  CageNode,
  CageRuleStandard,
  CageTemplateId,
  CageTubeGroupSpec,
  EscortRearLinkageType,
  EscortRearSpringType,
  EscortStrutBraceType,
  LocostKitSpec,
  UnitSystem,
} from '../types/engineering';

export interface CageTemplateMeta {
  id: CageTemplateId;
  label: string;
  subtitle: string;
  defaultRule: CageRuleStandard;
}

export const CAGE_TEMPLATE_LIST: CageTemplateMeta[] = [
  {
    id: 'scca-6pt',
    label: '6-Point Track / SCCA-NASA Cage (USA)',
    subtitle: 'Main hoop, front halo, A-pillars, rear struts, harness & X-door bars (4130 / DOM)',
    defaultRule: 'scca',
  },
  {
    id: 'fia-6pt',
    label: '6-Point International / FIA App. J (Art. 253)',
    subtitle: '45×2.5 mm CDS main rollbar, lateral front hoops, roof diagonal, A-pillar struts & X-bars',
    defaultRule: 'fia-appj',
  },
  {
    id: 'peugeot-205-pts',
    label: 'Peugeot 205 GTI/Rallye PTS Group A (Rally)',
    subtitle: '45×2.5 mm FIA Art. 253 12-pt cage, A-pillar struts, front turret brace, subframe tie & sump guard bar',
    defaultRule: 'fia-appj',
  },
  {
    id: 'spec-miata',
    label: 'Spec Miata NA/NB (SCCA / NASA Track)',
    subtitle: '1.50"×0.095" DOM cage with bowed NASCAR door bars, vertical tie struts & package-shelf backstays',
    defaultRule: 'scca',
  },
  {
    id: 'haynes-roadster',
    label: 'Haynes Roadster IRS Kit Car (Chris Gibbs)',
    subtitle: '25×25 & 19×19 mm square frame, 45 mm rollbar, Sierra IRS diff/wishbones, drivetrain & alloy skins',
    defaultRule: 'custom',
  },
  {
    id: 'escort-gr4',
    label: 'Ford Escort Mk1/Mk2 Group 4 Rally Prep (Manual)',
    subtitle: '14-pt FIA cage, 1" strut brace, 23¼" 4-link + 36½" Panhard, axle brace & Works guard cradle',
    defaultRule: 'fia-appj',
  },
  {
    id: 'street-4pt',
    label: '4-Point Street / Drift Half-Cage',
    subtitle: 'Main hoop, diagonal, harness bar, rear struts & shock crossbar',
    defaultRule: 'fia-appj',
  },
  {
    id: 'offroad-buggy',
    label: 'Off-Road Tube Buggy / Ultra4 Frame',
    subtitle: 'Rocker rails, B-hoop, swept A-pillars, stinger & rear shock cage',
    defaultRule: 'ultra4',
  },
  {
    id: 'locost-chassis',
    label: 'Locost Seven Book Kit Car (Full Car)',
    subtitle: 'Ron Champion 1" square chassis, wishbones, drivetrain, alloy skins & bodywork',
    defaultRule: 'custom',
  },
  {
    id: 'rs200-spaceframe',
    label: 'RS200-Inspired Mid-Engine Spaceframe (Path 1)',
    subtitle: 'Transverse FWD donor mid-rear RWD · 2,530 mm WB, 45×2.5 FIA cell, twin-wishbone subframes & IVA bulkhead',
    defaultRule: 'fia-appj',
  },
];

export function createDefaultCageDimensions(unit: UnitSystem): CageDimensions {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number) => Number((mm * s).toFixed(unit === 'in' ? 2 : 0));
  return {
    width: r(1340),
    roofWidth: r(1120),
    height: r(1120),
    cabinLength: r(960),
    frontLength: r(520),
    rearLength: r(780),
    windshieldRakeDeg: 28,
    harnessHeight: r(480),
  };
}

export function createDefaultPrimarySpec(unit: UnitSystem): CageTubeGroupSpec {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const dec = unit === 'in' ? 3 : 2;
  return {
    outerDiameter: Number((44.45 * s).toFixed(dec)), // 1.75"
    wallThickness: Number((3.05 * s).toFixed(dec)), // 0.120"
    materialId: 'chromoly-4130',
    toolingProfileId: 'jd2-175-550-4130',
  };
}

export function createDefaultSecondarySpec(unit: UnitSystem): CageTubeGroupSpec {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const dec = unit === 'in' ? 3 : 2;
  return {
    outerDiameter: Number((38.1 * s).toFixed(dec)), // 1.50"
    wallThickness: Number((2.41 * s).toFixed(dec)), // 0.095"
    materialId: 'chromoly-4130',
    toolingProfileId: 'protools-150-450',
  };
}

export function createDefaultFiaPrimarySpec(unit: UnitSystem): CageTubeGroupSpec {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const dec = unit === 'in' ? 3 : 2;
  return {
    outerDiameter: Number((45.0 * s).toFixed(dec)), // 45.0 mm (1.772") FIA Art. 253 Main Rollbar
    wallThickness: Number((2.5 * s).toFixed(dec)), // 2.50 mm (0.098")
    materialId: 'cds-e355',
    toolingProfileId: 'fia-45-135',
  };
}

export function createDefaultFiaSecondarySpec(unit: UnitSystem): CageTubeGroupSpec {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const dec = unit === 'in' ? 3 : 2;
  return {
    outerDiameter: Number((40.0 * s).toFixed(dec)), // 40.0 mm (1.575") FIA Art. 253 Bracing
    wallThickness: Number((2.0 * s).toFixed(dec)), // 2.00 mm (0.079")
    materialId: 'cds-e355',
    toolingProfileId: 'fia-40-120',
  };
}

export function createDefaultLocostDimensions(unit: UnitSystem): CageDimensions {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number) => Number((mm * s).toFixed(unit === 'in' ? 2 : 0));
  return {
    width: r(1067), // 42.0" authentic Ron Champion Book chassis width
    roofWidth: r(940), // 37.0" driver roll hoop width
    height: r(980), // 38.6" main roll hoop height above bottom rails
    cabinLength: r(1040), // 41.0" cockpit span (rear bulkhead -> scuttle)
    frontLength: r(1220), // 48.0" engine bay + nose frame
    rearLength: r(560), // 22.0" rear tail / fuel tank bay
    windshieldRakeDeg: 22,
    harnessHeight: r(406), // 16.0" upper body tub height
  };
}

export function createDefaultLocostKitSpec(unit: UnitSystem): LocostKitSpec {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number) => Number((mm * s).toFixed(unit === 'in' ? 2 : 0));
  return {
    enginePreset: 'ford-zetec-t9',
    rearAxleType: 'live-axle',
    frontTrack: r(1327), // 52.25" Escort Mk2 track
    rearTrack: r(1270), // 50.0" Escort live axle track
    rideHeight: r(115), // 4.5" road clearance
    wheelDiameterIn: 14,
    tireWidthMm: 195,
    bodyColor: '#14532d', // Classic British Racing Green
    hoodStyle: 'open',
    screenStyle: 'full-windscreen',
    showSuspension: true,
    showDrivetrain: true,
    showAlloySkins: true,
    showBodywork: true,
    showWheels: true,
  };
}

export function createDefaultLocostSquareSpec(unit: UnitSystem): CageTubeGroupSpec {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const dec = unit === 'in' ? 3 : 2;
  return {
    outerDiameter: Number((25.4 * s).toFixed(dec)), // 1.00" × 1.00" RHS
    wallThickness: Number((1.65 * s).toFixed(dec)), // 16 ga (0.065")
    materialId: 'mild-steel-a36',
    toolingProfileId: undefined,
  };
}

export function createDefaultEscortDimensions(unit: UnitSystem): CageDimensions {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number) => Number((mm * s).toFixed(unit === 'in' ? 2 : 0));
  return {
    width: r(1280), // Escort floor rail-to-rail sill width
    roofWidth: r(1060), // Escort roof skin width
    height: r(1120), // Main hoop height above sill datum
    cabinLength: r(1000), // B-pillar (X=0) to A-pillar firewall footplate (X=+1000 mm)
    frontLength: r(900), // Front inner-wing & McPherson strut bay
    rearLength: r(1000), // B-pillar (X=0) to rear axle & turret center (X=-1000 mm)
    windshieldRakeDeg: 36,
    harnessHeight: r(665),
  };
}

export function createDefaultPeugeot205Dimensions(unit: UnitSystem): CageDimensions {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number) => Number((mm * s).toFixed(unit === 'in' ? 2 : 0));
  return {
    width: r(1290), // 205 3-door sill floor plinth width
    roofWidth: r(1040), // 205 roof skin width
    height: r(1085), // Main hoop height above floor datum
    cabinLength: r(890), // B-pillar to A-pillar floor span
    frontLength: r(760), // Front XU strut tower & subframe bay
    rearLength: r(650), // Rear hatch wheel-arch & torsion beam bay
    windshieldRakeDeg: 33,
    harnessHeight: r(500),
  };
}

export function createDefaultSpecMiataDimensions(unit: UnitSystem): CageDimensions {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number) => Number((mm * s).toFixed(unit === 'in' ? 2 : 0));
  return {
    width: r(1240), // NA/NB rocker sill width
    roofWidth: r(1020), // Spec Miata hardtop roof envelope
    height: r(995), // Low-roof Miata main roll hoop height
    cabinLength: r(850), // B-pillar to firewall footplate span
    frontLength: r(580), // Front firewall footwell extension
    rearLength: r(640), // Rear package shelf / shock tower plinth bay
    windshieldRakeDeg: 36,
    harnessHeight: r(435),
  };
}

export function createDefaultMiataDomSpec(unit: UnitSystem): CageTubeGroupSpec {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const dec = unit === 'in' ? 3 : 2;
  return {
    outerDiameter: Number((38.1 * s).toFixed(dec)), // 1.500" DOM (SCCA GCR < 2,500 lb)
    wallThickness: Number((2.41 * s).toFixed(dec)), // 0.095" wall
    materialId: 'cds-e355', // Equivalent high-strength 1020/E355 DOM steel
    toolingProfileId: 'protools-150-450',
  };
}

export function createDefaultHaynesDimensions(unit: UnitSystem): CageDimensions {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number) => Number((mm * s).toFixed(unit === 'in' ? 2 : 0));
  return {
    width: r(1070), // Chris Gibbs Haynes 42.1" chassis width
    roofWidth: r(950), // Haynes IVA/MSA driver roll hoop width
    height: r(1010), // Main roll hoop height above bottom rails
    cabinLength: r(1060), // Cockpit span (rear bulkhead -> scuttle)
    frontLength: r(1240), // Engine bay + nose frame
    rearLength: r(610), // 24" Sierra IRS diff & tank bay
    windshieldRakeDeg: 22,
    harnessHeight: r(420), // Upper belt side rail height
  };
}

export function createDefaultHaynesSquareSpec(unit: UnitSystem): CageTubeGroupSpec {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const dec = unit === 'in' ? 3 : 2;
  return {
    outerDiameter: Number((25.0 * s).toFixed(dec)), // 25 × 25 mm SHS
    wallThickness: Number((2.0 * s).toFixed(dec)), // 2.0 mm wall
    materialId: 'mild-steel-a36',
    toolingProfileId: undefined,
  };
}

export function createDefaultHaynesKitSpec(unit: UnitSystem): LocostKitSpec {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number) => Number((mm * s).toFixed(unit === 'in' ? 2 : 0));
  return {
    enginePreset: 'ford-zetec-t9',
    rearAxleType: 'irs-diff', // Ford Sierra 7" / 7.5" IRS Differential
    frontTrack: r(1380), // Sierra front upright track
    rearTrack: r(1390), // Sierra IRS hub track
    rideHeight: r(115),
    wheelDiameterIn: 15,
    tireWidthMm: 205,
    bodyColor: '#0369a1', // Cobalt / Sierra Blue
    hoodStyle: 'alloy-louvered',
    screenStyle: 'full-windscreen',
    showSuspension: true,
    showDrivetrain: true,
    showAlloySkins: true,
    showBodywork: true,
    showWheels: true,
  };
}

export function createDefaultRs200Dimensions(unit: UnitSystem): CageDimensions {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number) => Number((mm * s).toFixed(unit === 'in' ? 2 : 0));
  return {
    width: r(1360), // Outer side-pod / rocker sill width (inside 1763 mm flared Group-B body)
    roofWidth: r(1040), // ROPS main hoop roof span
    height: r(1150), // Hoop height above z=0 datum (1150 + 51 skin + 120 ride height = 1,321 mm exact FISA B-280 height)
    cabinLength: r(1120), // Rear fire bulkhead (x=0) to front pedal/scuttle bulkhead (x=1120)
    frontLength: r(820), // Front radiator/crash & double-wishbone subframe extension
    rearLength: r(1180), // Mid-engine transverse cradle & rear shock bay behind firewall
    windshieldRakeDeg: 38, // Group-B raked windscreen pillar angle
    harnessHeight: r(480), // Cockpit belt-line & harness bar height
  };
}

export function createDefaultRs200SquareSpec(unit: UnitSystem): CageTubeGroupSpec {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const dec = unit === 'in' ? 3 : 2;
  return {
    outerDiameter: Number((25.4 * s).toFixed(dec)), // 25.4 × 2.0 mm RHS / spaceframe bay diagonals
    wallThickness: Number((2.0 * s).toFixed(dec)),
    materialId: 'cds-e355',
    toolingProfileId: undefined,
  };
}

export function buildEscortRearLinkageItems(
  axleX: number,
  axleZ: number,
  unit: UnitSystem,
  linkage: EscortRearLinkageType
): {
  nodes: CageNode[];
  members: CageMemberSpec[];
} {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const roundVal = (v: number) => Number(v.toFixed(unit === 'in' ? 2 : 1));
  const tube1InOd = roundVal(25.4 * s);
  const cds12gaWall = roundVal(2.64 * s);

  if (linkage === '6-link-watts') {
    // Sit 155 mm aft of axle centerline so rocker & rods clear the Ø212 mm Atlas diff dome (-106 mm) and rear shock turrets
    const wattsX = roundVal(axleX - 155 * s);
    const towerY = roundVal(450 * s);
    const pivotThrow = roundVal(68 * s); // 136 mm pin-to-pin bellcrank throw
    return {
      nodes: [
        { id: 'WL_CH_L', label: 'WL_CH_L', x: wattsX, y: towerY, z: roundVal(axleZ + pivotThrow), note: 'Watts chassis drop tower L (Sec 5.12)' },
        { id: 'WL_CH_R', label: 'WL_CH_R', x: wattsX, y: -towerY, z: roundVal(axleZ - pivotThrow), note: 'Watts chassis drop tower R (Sec 5.12)' },
        { id: 'WL_PIV', label: 'WL_PIV', x: wattsX, y: 0, z: axleZ, note: 'Atlas diff cover Watts bellcrank pivot' },
        { id: 'WL_TOP', label: 'WL_TOP', x: wattsX, y: 0, z: roundVal(axleZ + pivotThrow), note: 'Watts bellcrank upper Rose pin (+68 mm)' },
        { id: 'WL_BOT', label: 'WL_BOT', x: wattsX, y: 0, z: roundVal(axleZ - pivotThrow), note: 'Watts bellcrank lower Rose pin (-68 mm)' },
      ],
      members: [
        {
          id: 'wl1',
          code: 'WL1',
          name: 'Watts Linkage Upper Rod L (17¾" / 1"×12ga CDS — Sec 5.12)',
          role: 'suspension',
          kind: 'straight',
          nodeIds: ['WL_CH_L', 'WL_TOP'],
          outerDiameter: tube1InOd,
          wallThickness: cds12gaWall,
          materialId: 'cds-e355',
          clr: roundVal(tube1InOd * 3),
          stepOrder: 4,
          copeStart: false,
          copeEnd: false,
        },
        {
          id: 'wl2',
          code: 'WL2',
          name: 'Watts Linkage Lower Rod R (17¾" / 1"×12ga CDS — Sec 5.12)',
          role: 'suspension',
          kind: 'straight',
          nodeIds: ['WL_CH_R', 'WL_BOT'],
          outerDiameter: tube1InOd,
          wallThickness: cds12gaWall,
          materialId: 'cds-e355',
          clr: roundVal(tube1InOd * 3),
          stepOrder: 4,
          copeStart: false,
          copeEnd: false,
        },
      ],
    };
  }

  if (linkage === 'leaf-only') {
    return {
      nodes: [],
      members: [],
    };
  }

  // Place Panhard rod 155 mm aft of axle centerline to clear the Atlas differential housing;
  // body tower sits centered under LH rear chassis rail (y = +450 mm) and axle clevis sits inboard of RH 4-link at -265 mm (715 mm / 28¼" rod), clearing the outboard ±539 mm coilover turrets
  const panhardX = roundVal(axleX - 155 * s);
  const bodyRailY = roundVal(450 * s);
  const axleClevisY = roundVal(-265 * s);
  return {
    nodes: [
      { id: 'PR_CH', label: 'PR_CH', x: panhardX, y: bodyRailY, z: roundVal(axleZ + 12 * s), note: 'Panhard body drop tower on LH rail (28¼" rod)' },
      { id: 'PR_AX', label: 'PR_AX', x: panhardX, y: axleClevisY, z: roundVal(axleZ + 4 * s), note: 'Panhard axle Rose-joint clevis inboard of RH 4-link' },
    ],
    members: [
      {
        id: 'es20',
        code: 'PR1',
        name: 'Works Panhard Rod (28¼" × 1" Steel — Sec 5.13)',
        role: 'suspension',
        kind: 'straight',
        nodeIds: ['PR_CH', 'PR_AX'],
        outerDiameter: tube1InOd,
        wallThickness: cds12gaWall,
        materialId: 'cds-e355',
        clr: roundVal(tube1InOd * 3),
        stepOrder: 4,
        copeStart: false,
        copeEnd: false,
      },
    ],
  };
}

export function buildEscortRearSpringItems(
  axleX: number,
  axleZ: number,
  halfWidth: number,
  unit: UnitSystem,
  rearSpring: EscortRearSpringType
): {
  nodes: CageNode[];
  members: CageMemberSpec[];
} {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const roundVal = (v: number) => Number(v.toFixed(unit === 'in' ? 2 : 1));
  const tube1InOd = roundVal(25.4 * s);
  const tube1_125InOd = roundVal(28.58 * s);
  const cds12gaWall = roundVal(2.64 * s);
  const cds10gaWall = roundVal(3.25 * s);

  if (rearSpring === 'standard-leaf' || rearSpring === 'chapman-irs') {
    return { nodes: [], members: [] };
  }

  if (rearSpring === 'slipper-leaf') {
    const trampY = roundVal(450 * s);
    const axTrX = roundVal(axleX - 24 * s);
    const axTrZ = roundVal(axleZ - 58 * s);
    const chTrX = roundVal(axleX + 495 * s);
    const chTrZ = roundVal(axleZ - 85 * s);

    return {
      nodes: [
        { id: 'TR_AX_L', label: 'TR_AX_L', x: axTrX, y: trampY, z: axTrZ, note: 'Slipper axle U-bolt anti-tramp clevis L' },
        { id: 'TR_AX_R', label: 'TR_AX_R', x: axTrX, y: -trampY, z: axTrZ, note: 'Slipper axle U-bolt anti-tramp clevis R' },
        { id: 'TR_CH_L', label: 'TR_CH_L', x: chTrX, y: trampY, z: chTrZ, note: 'Chassis rail anti-tramp forward bracket L' },
        { id: 'TR_CH_R', label: 'TR_CH_R', x: chTrX, y: -trampY, z: chTrZ, note: 'Chassis rail anti-tramp forward bracket R' },
      ],
      members: [
        {
          id: 'es24',
          code: 'TR1',
          name: 'Rally Slipper Anti-Tramp Bar L (20½" × 1"×12ga CDS)',
          role: 'suspension',
          kind: 'straight',
          nodeIds: ['TR_CH_L', 'TR_AX_L'],
          outerDiameter: tube1InOd,
          wallThickness: cds12gaWall,
          materialId: 'cds-e355',
          clr: roundVal(tube1InOd * 3),
          stepOrder: 4,
          stepTitle: 'Stage 4: Rally Slipper Springs, Anti-Tramp Bars, Locator & Works Guard',
          tackInstruction:
            'Weld rear slipper roller boxes under ±450 mm chassis rails, seat anti-tramp forward brackets cleanly ahead of spring hangers, and verify axle wrap control.',
          copeStart: false,
          copeEnd: false,
        },
        {
          id: 'es25',
          code: 'TR2',
          name: 'Rally Slipper Anti-Tramp Bar R (20½" × 1"×12ga CDS)',
          role: 'suspension',
          kind: 'straight',
          nodeIds: ['TR_CH_R', 'TR_AX_R'],
          outerDiameter: tube1InOd,
          wallThickness: cds12gaWall,
          materialId: 'cds-e355',
          clr: roundVal(tube1InOd * 3),
          stepOrder: 4,
          copeStart: false,
          copeEnd: false,
        },
      ],
    };
  }

  // Default: Gr.4 23¼" Long-Arm 4-Link
  const linkLen = roundVal(620 * s);
  const axlePickY = roundVal(halfWidth * 0.58);
  const axLL = { x: axleX, y: axlePickY, z: roundVal(axleZ - 38 * s) };
  const axLR = { x: axleX, y: -axlePickY, z: roundVal(axleZ - 38 * s) };
  const axUL = { x: axleX, y: axlePickY, z: roundVal(axleZ + 89 * s) };
  const axUR = { x: axleX, y: -axlePickY, z: roundVal(axleZ + 89 * s) };
  const lkLL = { x: roundVal(axleX + linkLen), y: axlePickY, z: roundVal(axleZ - 50 * s) };
  const lkLR = { x: roundVal(axleX + linkLen), y: -axlePickY, z: roundVal(axleZ - 50 * s) };
  const lkUL = { x: roundVal(axleX + linkLen), y: axlePickY, z: roundVal(axleZ + 77 * s) };
  const lkUR = { x: roundVal(axleX + linkLen), y: -axlePickY, z: roundVal(axleZ + 77 * s) };

  return {
    nodes: [
      { id: 'AX_LL', label: 'AX_LL', ...axLL, note: 'Atlas axle 4-link bracket lower L' },
      { id: 'AX_LR', label: 'AX_LR', ...axLR, note: 'Atlas axle 4-link bracket lower R' },
      { id: 'AX_UL', label: 'AX_UL', ...axUL, note: 'Atlas axle 4-link bracket upper L (5" ctr)' },
      { id: 'AX_UR', label: 'AX_UR', ...axUR, note: 'Atlas axle 4-link bracket upper R (5" ctr)' },
      { id: 'LK_LL', label: 'LK_LL', ...lkLL, note: '4-link floor box lower L (23¼" forward)' },
      { id: 'LK_LR', label: 'LK_LR', ...lkLR, note: '4-link floor box lower R (23¼" forward)' },
      { id: 'LK_UL', label: 'LK_UL', ...lkUL, note: '4-link cockpit box upper L (Sec 5.11)' },
      { id: 'LK_UR', label: 'LK_UR', ...lkUR, note: '4-link cockpit box upper R (Sec 5.11)' },
    ],
    members: [
      {
        id: 'es16',
        code: 'L1',
        name: '4-Link Radius Arm Upper L (23¼" / 1"×10ga CDS — 1/2" Rose)',
        role: 'suspension',
        kind: 'straight',
        nodeIds: ['LK_UL', 'AX_UL'],
        outerDiameter: tube1InOd,
        wallThickness: cds10gaWall,
        materialId: 'cds-e355',
        clr: roundVal(tube1InOd * 3),
        stepOrder: 4,
        stepTitle: 'Stage 4: Group 4 4-Link Arms, Panhard, Axle Brace & Works Guard',
        tackInstruction:
          'TIG 1/2" UNF Chrome-Moly Rose inserts into 1" upper & 1⅛" lower 23¼" CDS arms; check cross-diagonals for zero axle skew (p.46) and bend 1⅛" sq guard cradles.',
        copeStart: false,
        copeEnd: false,
      },
      {
        id: 'es17',
        code: 'L2',
        name: '4-Link Radius Arm Lower L (23¼" / 1⅛"×10ga CDS — 1/2" Rose)',
        role: 'suspension',
        kind: 'straight',
        nodeIds: ['LK_LL', 'AX_LL'],
        outerDiameter: tube1_125InOd,
        wallThickness: cds10gaWall,
        materialId: 'cds-e355',
        clr: roundVal(tube1_125InOd * 3),
        stepOrder: 4,
        copeStart: false,
        copeEnd: false,
      },
      {
        id: 'es18',
        code: 'L3',
        name: '4-Link Radius Arm Upper R (23¼" / 1"×10ga CDS — 1/2" Rose)',
        role: 'suspension',
        kind: 'straight',
        nodeIds: ['LK_UR', 'AX_UR'],
        outerDiameter: tube1InOd,
        wallThickness: cds10gaWall,
        materialId: 'cds-e355',
        clr: roundVal(tube1InOd * 3),
        stepOrder: 4,
        copeStart: false,
        copeEnd: false,
      },
      {
        id: 'es19',
        code: 'L4',
        name: '4-Link Radius Arm Lower R (23¼" / 1⅛"×10ga CDS — 1/2" Rose)',
        role: 'suspension',
        kind: 'straight',
        nodeIds: ['LK_LR', 'AX_LR'],
        outerDiameter: tube1_125InOd,
        wallThickness: cds10gaWall,
        materialId: 'cds-e355',
        clr: roundVal(tube1_125InOd * 3),
        stepOrder: 4,
        copeStart: false,
        copeEnd: false,
      },
    ],
  };
}

export function switchEscortRearSetup(
  nodes: CageNode[],
  members: CageMemberSpec[],
  rearSpring: EscortRearSpringType,
  linkage: EscortRearLinkageType,
  unit: UnitSystem,
  dims: CageDimensions
): {
  nodes: CageNode[];
  members: CageMemberSpec[];
  escortRearSpring: EscortRearSpringType;
  escortRearLinkage: EscortRearLinkageType;
} {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const roundVal = (v: number) => Number(v.toFixed(unit === 'in' ? 2 : 1));
  const axRef = nodes.find((n) => n.id === 'AXB_L');
  const axleX = axRef ? axRef.x : roundVal(-dims.rearLength);
  const axleZ = axRef ? axRef.z : roundVal(175 * s);
  const halfWidth = dims.width * 0.5;

  const effectiveLinkage: EscortRearLinkageType =
    rearSpring === 'chapman-irs'
      ? 'leaf-only'
      : rearSpring === 'coilover-4link' && linkage === 'leaf-only'
        ? '5-link-panhard'
        : linkage;

  const rearSwapNodeIds = new Set([
    'AX_LL',
    'AX_LR',
    'AX_UL',
    'AX_UR',
    'LK_LL',
    'LK_LR',
    'LK_UL',
    'LK_UR',
    'TR_AX_L',
    'TR_AX_R',
    'TR_CH_L',
    'TR_CH_R',
    'PR_CH',
    'PR_AX',
    'WL_CH_L',
    'WL_CH_R',
    'WL_PIV',
    'WL_TOP',
    'WL_BOT',
  ]);
  const rearSwapMemberIds = new Set([
    'es16',
    'es17',
    'es18',
    'es19',
    'es20',
    'es24',
    'es25',
    'wl1',
    'wl2',
  ]);

  const filteredNodes = nodes.filter((n) => !rearSwapNodeIds.has(n.id));
  const filteredMembers = members.filter((m) => !rearSwapMemberIds.has(m.id));
  const springItems = buildEscortRearSpringItems(
    axleX,
    axleZ,
    halfWidth,
    unit,
    rearSpring
  );
  const lateralItems = buildEscortRearLinkageItems(
    axleX,
    axleZ,
    unit,
    effectiveLinkage
  );

  const axIdx = filteredNodes.findIndex((n) => n.id === 'AXB_L');
  const nextNodes =
    axIdx >= 0
      ? [
          ...filteredNodes.slice(0, axIdx),
          ...springItems.nodes,
          ...lateralItems.nodes,
          ...filteredNodes.slice(axIdx),
        ]
      : [...filteredNodes, ...springItems.nodes, ...lateralItems.nodes];

  const axBraceIdx = filteredMembers.findIndex((m) => m.id === 'es21');
  const nextMembers =
    axBraceIdx >= 0
      ? [
          ...filteredMembers.slice(0, axBraceIdx),
          ...springItems.members,
          ...lateralItems.members,
          ...filteredMembers.slice(axBraceIdx),
        ]
      : [...filteredMembers, ...springItems.members, ...lateralItems.members];

  return {
    nodes: nextNodes,
    members: nextMembers,
    escortRearSpring: rearSpring,
    escortRearLinkage: effectiveLinkage,
  };
}

export function switchEscortRearLinkage(
  nodes: CageNode[],
  members: CageMemberSpec[],
  linkage: EscortRearLinkageType,
  unit: UnitSystem,
  dims: CageDimensions,
  rearSpring: EscortRearSpringType = 'coilover-4link'
): { nodes: CageNode[]; members: CageMemberSpec[] } {
  const switched = switchEscortRearSetup(
    nodes,
    members,
    rearSpring,
    linkage,
    unit,
    dims
  );
  return { nodes: switched.nodes, members: switched.members };
}

export function buildEscortStrutBraceItems(
  frontAxleX: number,
  unit: UnitSystem,
  braceType: EscortStrutBraceType = 'straight'
): { nodes: CageNode[]; members: CageMemberSpec[] } {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const roundVal = (v: number) => Number(v.toFixed(unit === 'in' ? 2 : 1));
  const tube1InOd = roundVal(25.4 * s);
  const cds12gaWall = roundVal(2.41 * s);
  const clr3d = roundVal(tube1InOd * 3);

  if (braceType !== 'octagon') {
    return {
      nodes: [],
      members: [
        {
          id: 'es15',
          code: 'SB1',
          name: 'Front Strut Tower Brace (1"×12ga CDS — Sec 1.7)',
          role: 'suspension',
          kind: 'straight',
          nodeIds: ['STL', 'STR'],
          outerDiameter: tube1InOd,
          wallThickness: cds12gaWall,
          materialId: 'cds-e355',
          clr: clr3d,
          stepOrder: 3,
          copeStart: false,
          copeEnd: false,
        },
      ],
    };
  }

  // Regular octagon centred above the engine bay at (frontAxleX, 0, zTop = 656 mm):
  // Apothem a = 175.0 mm -> side = 2 * a * tan(22.5°) = 144.97 mm (~145.0 mm), half-side = 72.49 mm (~72.5 mm).
  // Every corner bend is exact 45.0°; inner clear opening = 350.0 - 25.4 = 324.6 mm (X & Y).
  // Tube top = 656.0 + 12.7 = 668.7 mm (17.3 mm under +686 mm Escort bonnet crown).
  // Tube bottom = 656.0 - 12.7 = 643.3 mm (+79.0 mm higher than straight SB1 bottom +564.3 mm).
  const apothemMm = 175.0;
  const halfSideMm = apothemMm * Math.tan(Math.PI / 8); // 72.4874 mm
  const a = roundVal(apothemMm * s);
  const hs = roundVal(halfSideMm * s);
  const zTop = roundVal(656.0 * s);

  const nodes: CageNode[] = [
    { id: 'OCT_ML', label: 'OCT_ML', x: frontAxleX, y: a, z: zTop, note: 'Octagon strut brace weld seam L (mid-flat)' },
    { id: 'OCT_MR', label: 'OCT_MR', x: frontAxleX, y: -a, z: zTop, note: 'Octagon strut brace weld seam R (mid-flat)' },
    { id: 'OCT1', label: 'OCT1', x: roundVal(frontAxleX + a), y: hs, z: zTop, note: 'Octagon brace front-left corner (45° bend)' },
    { id: 'OCT2', label: 'OCT2', x: roundVal(frontAxleX + a), y: -hs, z: zTop, note: 'Octagon brace front-right corner (45° bend)' },
    { id: 'OCT3', label: 'OCT3', x: roundVal(frontAxleX + hs), y: -a, z: zTop, note: 'Octagon brace mid-front-right corner (45° bend)' },
    { id: 'OCT4', label: 'OCT4', x: roundVal(frontAxleX - hs), y: -a, z: zTop, note: 'Octagon brace mid-rear-right corner (45° bend)' },
    { id: 'OCT5', label: 'OCT5', x: roundVal(frontAxleX - a), y: -hs, z: zTop, note: 'Octagon brace rear-right corner (45° bend)' },
    { id: 'OCT6', label: 'OCT6', x: roundVal(frontAxleX - a), y: hs, z: zTop, note: 'Octagon brace rear-left corner (45° bend)' },
    { id: 'OCT7', label: 'OCT7', x: roundVal(frontAxleX - hs), y: a, z: zTop, note: 'Octagon brace mid-rear-left corner (45° bend)' },
    { id: 'OCT8', label: 'OCT8', x: roundVal(frontAxleX + hs), y: a, z: zTop, note: 'Octagon brace mid-front-left corner (45° bend)' },
  ];

  const members: CageMemberSpec[] = [
    {
      id: 'es15',
      code: 'SB1',
      name: 'Octagon Strut Brace — Front Half (4×45° bends, 1"×12ga CDS)',
      role: 'suspension',
      kind: 'bent',
      nodeIds: ['OCT_ML', 'OCT8', 'OCT1', 'OCT2', 'OCT3', 'OCT_MR'],
      outerDiameter: tube1InOd,
      wallThickness: cds12gaWall,
      materialId: 'cds-e355',
      clr: clr3d,
      stepOrder: 3,
      copeStart: false,
      copeEnd: false,
    },
    {
      id: 'es15_r',
      code: 'SB1_R',
      name: 'Octagon Strut Brace — Rear Half (4×45° bends, 1"×12ga CDS)',
      role: 'suspension',
      kind: 'bent',
      nodeIds: ['OCT_MR', 'OCT4', 'OCT5', 'OCT6', 'OCT7', 'OCT_ML'],
      outerDiameter: tube1InOd,
      wallThickness: cds12gaWall,
      materialId: 'cds-e355',
      clr: clr3d,
      stepOrder: 3,
      copeStart: false,
      copeEnd: false,
    },
    {
      id: 'es15_l1',
      code: 'SB1_L1',
      name: 'Octagon Brace Front-Left Riser Leg (1"×12ga CDS)',
      role: 'suspension',
      kind: 'straight',
      nodeIds: ['STL', 'OCT8'],
      outerDiameter: tube1InOd,
      wallThickness: cds12gaWall,
      materialId: 'cds-e355',
      clr: clr3d,
      stepOrder: 3,
      copeStart: false,
      copeEnd: true,
    },
    {
      id: 'es15_l2',
      code: 'SB1_L2',
      name: 'Octagon Brace Rear-Left Riser Leg (1"×12ga CDS)',
      role: 'suspension',
      kind: 'straight',
      nodeIds: ['STL', 'OCT7'],
      outerDiameter: tube1InOd,
      wallThickness: cds12gaWall,
      materialId: 'cds-e355',
      clr: clr3d,
      stepOrder: 3,
      copeStart: false,
      copeEnd: true,
    },
    {
      id: 'es15_r1',
      code: 'SB1_R1',
      name: 'Octagon Brace Front-Right Riser Leg (1"×12ga CDS)',
      role: 'suspension',
      kind: 'straight',
      nodeIds: ['STR', 'OCT3'],
      outerDiameter: tube1InOd,
      wallThickness: cds12gaWall,
      materialId: 'cds-e355',
      clr: clr3d,
      stepOrder: 3,
      copeStart: false,
      copeEnd: true,
    },
    {
      id: 'es15_r2',
      code: 'SB1_R2',
      name: 'Octagon Brace Rear-Right Riser Leg (1"×12ga CDS)',
      role: 'suspension',
      kind: 'straight',
      nodeIds: ['STR', 'OCT4'],
      outerDiameter: tube1InOd,
      wallThickness: cds12gaWall,
      materialId: 'cds-e355',
      clr: clr3d,
      stepOrder: 3,
      copeStart: false,
      copeEnd: true,
    },
  ];

  return { nodes, members };
}

export function switchEscortStrutBrace(
  nodes: CageNode[],
  members: CageMemberSpec[],
  braceType: EscortStrutBraceType,
  unit: UnitSystem,
  dims: CageDimensions
): { nodes: CageNode[]; members: CageMemberSpec[]; escortStrutBrace: EscortStrutBraceType } {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const roundVal = (v: number) => Number(v.toFixed(unit === 'in' ? 2 : 1));
  const stl = nodes.find((n) => n.id === 'STL');
  const str = nodes.find((n) => n.id === 'STR');
  const frontAxleX =
    stl && str
      ? roundVal((stl.x + str.x) * 0.5)
      : roundVal(-dims.rearLength + 2400 * s);

  const isOctNode = (id: string) => id.startsWith('OCT');
  const isBraceMember = (id: string) => id === 'es15' || id.startsWith('es15_');

  const braceItems = buildEscortStrutBraceItems(frontAxleX, unit, braceType);

  const filteredNodes = nodes.filter((n) => !isOctNode(n.id));
  const strIdx = filteredNodes.findIndex((n) => n.id === 'STR');
  const nextNodes =
    strIdx >= 0
      ? [
          ...filteredNodes.slice(0, strIdx + 1),
          ...braceItems.nodes,
          ...filteredNodes.slice(strIdx + 1),
        ]
      : [...filteredNodes, ...braceItems.nodes];

  const firstBraceIdx = members.findIndex((m) => isBraceMember(m.id));
  const filteredMembers = members.filter((m) => !isBraceMember(m.id));
  const nextMembers =
    firstBraceIdx >= 0
      ? [
          ...filteredMembers.slice(0, Math.min(firstBraceIdx, filteredMembers.length)),
          ...braceItems.members,
          ...filteredMembers.slice(Math.min(firstBraceIdx, filteredMembers.length)),
        ]
      : [...filteredMembers, ...braceItems.members];

  return {
    nodes: nextNodes,
    members: nextMembers,
    escortStrutBrace: braceType,
  };
}

export function buildCageGeometryFromTemplate(
  templateId: CageTemplateId,
  dims: CageDimensions,
  primary: CageTubeGroupSpec,
  secondary: CageTubeGroupSpec,
  unit: UnitSystem,
  primaryClrMm = 139.7,
  secondaryClrMm = 114.3,
  kitSpec?: LocostKitSpec,
  escortRearLinkage: EscortRearLinkageType = '5-link-panhard',
  escortRearSpring: EscortRearSpringType = 'coilover-4link',
  escortStrutBrace: EscortStrutBraceType = 'straight'
): {
  nodes: CageNode[];
  members: CageMemberSpec[];
  ruleStandard: CageRuleStandard;
  projectName: string;
  kitSpec?: LocostKitSpec;
} {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const roundVal = (v: number) => Number(v.toFixed(unit === 'in' ? 2 : 1));
  const pClr = roundVal(primaryClrMm * s);
  const sClr = roundVal(secondaryClrMm * s);

  const W2 = dims.width * 0.5;
  const RW2 = Math.min(W2, dims.roofWidth * 0.5);
  const H = dims.height;
  const L = dims.cabinLength;
  const FL = dims.frontLength;
  const RL = dims.rearLength;
  const HH = Math.min(H * 0.78, Math.max(dims.harnessHeight, H * 0.2));
  const rakeRad = (Math.min(55, Math.max(5, dims.windshieldRakeDeg)) * Math.PI) / 180;
  const aTopX = Math.max(L * 0.3, L - H * Math.tan(rakeRad) * 0.48);

  const lerpPt = (
    a: { x: number; y: number; z: number },
    b: { x: number; y: number; z: number },
    t: number
  ) => ({
    x: roundVal(a.x + (b.x - a.x) * t),
    y: roundVal(a.y + (b.y - a.y) * t),
    z: roundVal(a.z + (b.z - a.z) * t),
  });

  if (templateId === 'street-4pt') {
    const ml = { x: 0, y: roundVal(W2), z: 0 };
    const mr = { x: 0, y: roundVal(-W2), z: 0 };
    const tml = { x: roundVal(-45 * s), y: roundVal(RW2), z: roundVal(H) };
    const tmr = { x: roundVal(-45 * s), y: roundVal(-RW2), z: roundVal(H) };
    const hFrac = HH / Math.max(1, H);
    const hml = lerpPt(ml, tml, hFrac);
    const hmr = lerpPt(mr, tmr, hFrac);
    const rlx = roundVal(-RL);
    const rlz = roundVal(H * 0.24);
    const rl = { x: rlx, y: roundVal(W2 * 0.84), z: rlz };
    const rr = { x: rlx, y: roundVal(-W2 * 0.84), z: rlz };
    const rld = lerpPt(tml, rl, 0.87);
    const rrd = lerpPt(tmr, rr, 0.87);

    const nodes: CageNode[] = [
      { id: 'ML', label: 'ML', x: ml.x, y: ml.y, z: ml.z, note: 'Driver floor box' },
      { id: 'MR', label: 'MR', x: mr.x, y: mr.y, z: mr.z, note: 'Passenger floor box' },
      { id: 'TML', label: 'TML', x: tml.x, y: tml.y, z: tml.z, note: 'Main hoop shoulder L' },
      { id: 'TMR', label: 'TMR', x: tmr.x, y: tmr.y, z: tmr.z, note: 'Main hoop shoulder R' },
      { id: 'HML', label: 'HML', x: hml.x, y: hml.y, z: hml.z, note: 'Harness bar node L' },
      { id: 'HMR', label: 'HMR', x: hmr.x, y: hmr.y, z: hmr.z, note: 'Harness bar node R' },
      { id: 'RL', label: 'RL', x: rl.x, y: rl.y, z: rl.z, note: 'Rear shock tower plate L' },
      { id: 'RR', label: 'RR', x: rr.x, y: rr.y, z: rr.z, note: 'Rear shock tower plate R' },
      { id: 'RLD', label: 'RLD', x: rld.x, y: rld.y, z: rld.z, note: 'Rear downbar cross node L (above plate)' },
      { id: 'RRD', label: 'RRD', x: rrd.x, y: rrd.y, z: rrd.z, note: 'Rear downbar diagonal node R (above plate)' },
    ];

    const members: CageMemberSpec[] = [
      {
        id: 'm1',
        code: 'M1',
        name: 'Main Roll Hoop',
        role: 'hoop',
        kind: 'bent',
        nodeIds: ['ML', 'TML', 'TMR', 'MR'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        toolingProfileId: primary.toolingProfileId,
        stepOrder: 1,
        stepTitle: 'Bend & Tack Main Roll Hoop',
        tackInstruction:
          'Verify hoop symmetry across floor plates and set B-pillar lean back before tacking feet.',
        copeStart: false,
        copeEnd: false,
      },
      {
        id: 'm2',
        code: 'M2',
        name: 'Harness Crossbar',
        role: 'harness',
        kind: 'straight',
        nodeIds: ['HML', 'HMR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 2,
        stepTitle: 'Fit Harness Bar & Hoop Diagonal',
        tackInstruction:
          'Align 0° scribe line horizontally; tack-weld ends alternately to prevent pulling Main Hoop legs inward.',
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'm3',
        code: 'M3',
        name: 'Main Hoop Diagonal',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['TML', 'MR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 2,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'm4',
        code: 'M4',
        name: 'Rear Downbar (Left)',
        role: 'rear-strut',
        kind: 'straight',
        nodeIds: ['TML', 'RL'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 3,
        stepTitle: 'Cope & Tack Rear Downbars',
        tackInstruction:
          'Set rear shock-tower landing boxes, verify main hoop plumb, and tack both rear struts.',
        copeStart: true,
        copeEnd: false,
      },
      {
        id: 'm5',
        code: 'M5',
        name: 'Rear Downbar (Right)',
        role: 'rear-strut',
        kind: 'straight',
        nodeIds: ['TMR', 'RR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 3,
        copeStart: true,
        copeEnd: false,
      },
      {
        id: 'm6',
        code: 'M6',
        name: 'Rear Tower Crossbar',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['RLD', 'RRD'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 4,
        stepTitle: 'Lock Rear Bay Crossbar & Diagonal',
        tackInstruction:
          'Cope crossbar and diagonal onto rear downbars cleanly above shock-tower plates; final-weld in alternating quadrants.',
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'm7',
        code: 'M7',
        name: 'Rear Bay Diagonal',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['HML', 'RRD'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 4,
        copeStart: true,
        copeEnd: true,
      },
    ];

    return {
      nodes,
      members,
      ruleStandard: 'fia-appj',
      projectName: '4-Point Street / Drift Half-Cage',
    };
  }

  if (templateId === 'offroad-buggy') {
    const halfW = roundVal(W2);
    const halfRW = roundVal(RW2);
    const mrlPt = { x: 0, y: halfW, z: 0 };
    const mrrPt = { x: 0, y: -halfW, z: 0 };
    const tmlPt = { x: roundVal(-50 * s), y: halfRW, z: roundVal(H) };
    const tmrPt = { x: roundVal(-50 * s), y: -halfRW, z: roundVal(H) };
    const hFrac = HH / Math.max(1, H);
    const hmlPt = lerpPt(mrlPt, tmlPt, hFrac);
    const hmrPt = lerpPt(mrrPt, tmrPt, hFrac);
    const nodes: CageNode[] = [
      { id: 'RRL', label: 'RRL', x: roundVal(-RL), y: roundVal(halfW * 0.85), z: roundVal(H * 0.14) },
      { id: 'RRR', label: 'RRR', x: roundVal(-RL), y: roundVal(-halfW * 0.85), z: roundVal(H * 0.14) },
      { id: 'MRL', label: 'MRL', x: mrlPt.x, y: mrlPt.y, z: mrlPt.z },
      { id: 'MRR', label: 'MRR', x: mrrPt.x, y: mrrPt.y, z: mrrPt.z },
      { id: 'FRL', label: 'FRL', x: roundVal(L), y: roundVal(halfW * 0.88), z: roundVal(H * 0.08) },
      { id: 'FRR', label: 'FRR', x: roundVal(L), y: roundVal(-halfW * 0.88), z: roundVal(H * 0.08) },
      { id: 'FBL', label: 'FBL', x: roundVal(L + FL), y: roundVal(halfW * 0.62), z: roundVal(H * 0.34) },
      { id: 'FBR', label: 'FBR', x: roundVal(L + FL), y: roundVal(-halfW * 0.62), z: roundVal(H * 0.34) },
      { id: 'TML', label: 'TML', x: tmlPt.x, y: tmlPt.y, z: tmlPt.z },
      { id: 'TMR', label: 'TMR', x: tmrPt.x, y: tmrPt.y, z: tmrPt.z },
      { id: 'FTL', label: 'FTL', x: roundVal(aTopX), y: roundVal(halfRW * 0.92), z: roundVal(H * 0.96) },
      { id: 'FTR', label: 'FTR', x: roundVal(aTopX), y: roundVal(-halfRW * 0.92), z: roundVal(H * 0.96) },
      { id: 'HML', label: 'HML', x: hmlPt.x, y: hmlPt.y, z: hmlPt.z },
      { id: 'HMR', label: 'HMR', x: hmrPt.x, y: hmrPt.y, z: hmrPt.z },
      { id: 'RUL', label: 'RUL', x: roundVal(-RL * 0.72), y: roundVal(halfRW * 0.86), z: roundVal(H * 0.72) },
      { id: 'RUR', label: 'RUR', x: roundVal(-RL * 0.72), y: roundVal(-halfRW * 0.86), z: roundVal(H * 0.72) },
    ];

    const members: CageMemberSpec[] = [
      {
        id: 'ob1',
        code: 'M1',
        name: 'Left Rocker Skid Rail',
        role: 'chassis-rail',
        kind: 'bent',
        nodeIds: ['RRL', 'MRL', 'FRL'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        toolingProfileId: primary.toolingProfileId,
        stepOrder: 1,
        stepTitle: 'Jig Lower Rocker Skid Rails & Crossmembers',
        tackInstruction:
          'Clamp both bent rocker rails flat onto chassis table at datum Z=0 before adding cross-tubes.',
        copeStart: false,
        copeEnd: false,
      },
      {
        id: 'ob2',
        code: 'M2',
        name: 'Right Rocker Skid Rail',
        role: 'chassis-rail',
        kind: 'bent',
        nodeIds: ['RRR', 'MRR', 'FRR'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        toolingProfileId: primary.toolingProfileId,
        stepOrder: 1,
        copeStart: false,
        copeEnd: false,
      },
      {
        id: 'ob3',
        code: 'M3',
        name: 'Main Belly Crossmember',
        role: 'chassis-rail',
        kind: 'straight',
        nodeIds: ['MRL', 'MRR'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        stepOrder: 1,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'ob4',
        code: 'M4',
        name: 'Front Bulkhead Crossmember',
        role: 'chassis-rail',
        kind: 'straight',
        nodeIds: ['FRL', 'FRR'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        stepOrder: 1,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'ob5',
        code: 'M5',
        name: 'Main B-Pillar Hoop',
        role: 'hoop',
        kind: 'bent',
        nodeIds: ['MRL', 'TML', 'TMR', 'MRR'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        toolingProfileId: primary.toolingProfileId,
        stepOrder: 2,
        stepTitle: 'Erect Main B-Hoop, Harness Bar & Diagonal',
        tackInstruction:
          'Cope both B-hoop feet onto rocker rails, square diagonally, and tack harness bar.',
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'ob6',
        code: 'M6',
        name: 'Harness Crossbar',
        role: 'harness',
        kind: 'straight',
        nodeIds: ['HML', 'HMR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 2,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'ob7',
        code: 'M7',
        name: 'B-Hoop Diagonal',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['TML', 'MRR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 2,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'ob8',
        code: 'M8',
        name: 'Left A-Pillar & Roof Rail',
        role: 'pillar',
        kind: 'bent',
        nodeIds: ['FRL', 'FTL', 'TML'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        toolingProfileId: primary.toolingProfileId,
        stepOrder: 3,
        stepTitle: 'Fit Continuous A-Pillars & Roof Structure',
        tackInstruction:
          'Tack A-pillars to front rocker nodes and B-hoop shoulders, then lock windshield header & roof V.',
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'ob9',
        code: 'M9',
        name: 'Right A-Pillar & Roof Rail',
        role: 'pillar',
        kind: 'bent',
        nodeIds: ['FRR', 'FTR', 'TMR'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        toolingProfileId: primary.toolingProfileId,
        stepOrder: 3,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'ob10',
        code: 'M10',
        name: 'Windshield Header Bar',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['FTL', 'FTR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 3,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'ob11',
        code: 'M11',
        name: 'Roof Diagonal',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['TML', 'FTR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 3,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'ob12',
        code: 'M12',
        name: 'Left Front Engine Hoop',
        role: 'chassis-rail',
        kind: 'bent',
        nodeIds: ['FTL', 'FBL', 'FRL'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        toolingProfileId: secondary.toolingProfileId,
        stepOrder: 4,
        stepTitle: 'Build Front Shock / Grille Bay',
        tackInstruction:
          'Align shock-mount nose bars to front axle centerline before locking upper grille bar.',
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'ob13',
        code: 'M13',
        name: 'Right Front Engine Hoop',
        role: 'chassis-rail',
        kind: 'bent',
        nodeIds: ['FTR', 'FBR', 'FRR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        toolingProfileId: secondary.toolingProfileId,
        stepOrder: 4,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'ob14',
        code: 'M14',
        name: 'Front Grille Crossbar',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['FBL', 'FBR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 4,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'ob15',
        code: 'M15',
        name: 'Left Rear Downbar',
        role: 'rear-strut',
        kind: 'bent',
        nodeIds: ['TML', 'RUL', 'RRL'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        toolingProfileId: primary.toolingProfileId,
        stepOrder: 5,
        stepTitle: 'Complete Rear Shock Cage & Door Bars',
        tackInstruction:
          'Cope rear bars onto B-hoop and rear rocker tips, then finish door bars and rear crossbar.',
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'ob16',
        code: 'M16',
        name: 'Right Rear Downbar',
        role: 'rear-strut',
        kind: 'bent',
        nodeIds: ['TMR', 'RUR', 'RRR'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        toolingProfileId: primary.toolingProfileId,
        stepOrder: 5,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'ob17',
        code: 'M17',
        name: 'Left Door Sill Bar',
        role: 'door-bar',
        kind: 'straight',
        nodeIds: ['FRL', 'HML'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 5,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'ob18',
        code: 'M18',
        name: 'Right Door Sill Bar',
        role: 'door-bar',
        kind: 'straight',
        nodeIds: ['FRR', 'HMR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 5,
        copeStart: true,
        copeEnd: true,
      },
    ];

    return {
      nodes,
      members,
      ruleStandard: 'ultra4',
      projectName: 'Off-Road Ultra4 Tube Buggy Chassis',
    };
  }

  if (templateId === 'locost-chassis') {
    const activeKit = kitSpec ?? createDefaultLocostKitSpec(unit);
    const hw = roundVal(W2);
    const fw = roundVal(W2 * 0.48); // Tapered nose (~20" wide)
    const rw = roundVal(W2 * 0.88); // Slight rear tail taper
    const tubH = roundVal(Math.min(H * 0.65, Math.max(dims.harnessHeight, 240 * s)));
    const rollH = roundVal(Math.max(tubH + 260 * s, H));
    const tunHW = roundVal(115 * s); // 230 mm (9") transmission tunnel width
    const tunH = roundVal(tubH * 0.72);
    const noseUpperH = roundVal(tubH * 0.84);
    const scuttlePeakZ = roundVal(tubH + 135 * s);

    // Lower & upper base corners at R (-RL), M (0), S (L), F (L+FL)
    const rbl = { x: roundVal(-RL), y: rw, z: 0 };
    const rbr = { x: roundVal(-RL), y: -rw, z: 0 };
    const mbl = { x: 0, y: hw, z: 0 };
    const mbr = { x: 0, y: -hw, z: 0 };
    const sbl = { x: roundVal(L), y: hw, z: 0 };
    const sbr = { x: roundVal(L), y: -hw, z: 0 };
    const fbl = { x: roundVal(L + FL), y: fw, z: 0 };
    const fbr = { x: roundVal(L + FL), y: -fw, z: 0 };

    const rul = { x: roundVal(-RL), y: rw, z: tubH };
    const rur = { x: roundVal(-RL), y: -rw, z: tubH };
    const mul = { x: 0, y: hw, z: tubH };
    const mur = { x: 0, y: -hw, z: tubH };
    const sul = { x: roundVal(L), y: hw, z: tubH };
    const sur = { x: roundVal(L), y: -hw, z: tubH };
    const ful = { x: roundVal(L + FL), y: fw, z: noseUpperH };
    const fur = { x: roundVal(L + FL), y: -fw, z: noseUpperH };

    // Engine-bay / front suspension bulkhead E placed collinearly along S->F rail (t = 0.62)
    const ebl = lerpPt(sbl, fbl, 0.62);
    const ebr = lerpPt(sbr, fbr, 0.62);
    const eul = lerpPt(sul, ful, 0.62);
    const eur = lerpPt(sur, fur, 0.62);

    // Front wishbone inner pickup brackets collinearly along S->F rail
    const flwF = lerpPt(sbl, fbl, 0.91);
    const flwR = lerpPt(sbl, fbl, 0.56);
    const frwF = lerpPt(sbr, fbr, 0.91);
    const frwR = lerpPt(sbr, fbr, 0.56);

    const fuwF = lerpPt(sul, ful, 0.89);
    const fuwR = lerpPt(sul, ful, 0.58);
    const fuwrF = lerpPt(sur, fur, 0.89);
    const fuwrR = lerpPt(sur, fur, 0.58);

    // Front hub/upright ball-joint coordinates derived directly from activeKit.frontTrack
    const frontAxleX = roundVal(L + FL * 0.82);
    const ft2 = roundVal(activeKit.frontTrack * 0.5);
    const flBj = {
      x: frontAxleX,
      y: roundVal(Math.max(hw * 0.65, ft2 - 120 * s)),
      z: roundVal(28 * s),
    };
    const frBj = { x: flBj.x, y: -flBj.y, z: flBj.z };
    const fulBj = {
      x: roundVal(frontAxleX - 18 * s), // Authentic caster trail
      y: roundVal(Math.max(hw * 0.6, ft2 - 142 * s)),
      z: roundVal(tubH * 0.72),
    };
    const furBj = { x: fulBj.x, y: -fulBj.y, z: fulBj.z };

    // Rear axle / hub coordinates derived directly from activeKit.rearTrack
    const rearAxleX = roundVal(-RL * 0.44);
    const rt2 = roundVal(activeKit.rearTrack * 0.5);
    const axleBrkY = roundVal(hw * 0.88);
    const rearHubY = roundVal(Math.max(hw * 0.7, rt2 - 115 * s));

    // Main Roll Hoop & Harness bar nodes
    const tml = { x: roundVal(-28 * s), y: roundVal(RW2), z: rollH };
    const tmr = { x: roundVal(-28 * s), y: roundVal(-RW2), z: rollH };
    const hml = lerpPt(mul, tml, 0.28);
    const hmr = lerpPt(mur, tmr, 0.28);

    // Scuttle arched hoop corners
    const scul = { x: roundVal(L), y: roundVal(hw * 0.72), z: scuttlePeakZ };
    const scur = { x: roundVal(L), y: roundVal(-hw * 0.72), z: scuttlePeakZ };

    // Transmission tunnel lower/upper nodes at M (0) & S (L)
    const tblR = { x: 0, y: tunHW, z: 0 };
    const tbrR = { x: 0, y: -tunHW, z: 0 };
    const tblF = { x: roundVal(L), y: tunHW, z: 0 };
    const tbrF = { x: roundVal(L), y: -tunHW, z: 0 };
    const tulR = { x: 0, y: tunHW, z: tunH };
    const turR = { x: 0, y: -tunHW, z: tunH };
    const tulF = { x: roundVal(L), y: tunHW, z: tunH };
    const turF = { x: roundVal(L), y: -tunHW, z: tunH };

    // Rear suspension pickup points
    const raxLL = { x: rearAxleX, y: axleBrkY, z: roundVal(65 * s) };
    const raxLR = { x: rearAxleX, y: -axleBrkY, z: roundVal(65 * s) };
    const raxUL = { x: rearAxleX, y: axleBrkY, z: roundVal(tubH * 0.74) };
    const raxUR = { x: rearAxleX, y: -axleBrkY, z: roundVal(tubH * 0.74) };
    const raxPR = { x: rearAxleX, y: roundVal(-hw * 0.65), z: roundVal(95 * s) };
    const rhLL = { x: rearAxleX, y: rearHubY, z: roundVal(65 * s) };
    const rhLR = { x: rearAxleX, y: -rearHubY, z: roundVal(65 * s) };
    const rhUL = { x: rearAxleX, y: roundVal(rearHubY - 20 * s), z: roundVal(tubH * 0.72) };
    const rhUR = { x: rearAxleX, y: -roundVal(rearHubY - 20 * s), z: roundVal(tubH * 0.72) };

    const r4LF = lerpPt(rbl, mbl, 0.85);
    const r4LR = lerpPt(rbl, mbl, 0.18);
    const r4RF = lerpPt(rbr, mbr, 0.85);
    const r4RR = lerpPt(rbr, mbr, 0.18);
    const r4ULF = lerpPt(rul, mul, 0.85);
    const r4ULR = lerpPt(rul, mul, 0.18);
    const r4URF = lerpPt(rur, mur, 0.85);
    const r4URR = lerpPt(rur, mur, 0.18);

    const nodes: CageNode[] = [
      { id: 'RBL', label: 'RBL', ...rbl, note: 'Rear tail lower L' },
      { id: 'RBR', label: 'RBR', ...rbr, note: 'Rear tail lower R' },
      { id: 'MBL', label: 'MBL', ...mbl, note: 'Rear bulkhead lower L' },
      { id: 'MBR', label: 'MBR', ...mbr, note: 'Rear bulkhead lower R' },
      { id: 'SBL', label: 'SBL', ...sbl, note: 'Scuttle bulkhead lower L' },
      { id: 'SBR', label: 'SBR', ...sbr, note: 'Scuttle bulkhead lower R' },
      { id: 'EBL', label: 'EBL', ...ebl, note: 'Front shock bay lower L' },
      { id: 'EBR', label: 'EBR', ...ebr, note: 'Front shock bay lower R' },
      { id: 'FBL', label: 'FBL', ...fbl, note: 'Nose lower corner L' },
      { id: 'FBR', label: 'FBR', ...fbr, note: 'Nose lower corner R' },
      { id: 'RUL', label: 'RUL', ...rul, note: 'Rear tail upper L' },
      { id: 'RUR', label: 'RUR', ...rur, note: 'Rear tail upper R' },
      { id: 'MUL', label: 'MUL', ...mul, note: 'Rear bulkhead upper L' },
      { id: 'MUR', label: 'MUR', ...mur, note: 'Rear bulkhead upper R' },
      { id: 'SUL', label: 'SUL', ...sul, note: 'Scuttle upper L' },
      { id: 'SUR', label: 'SUR', ...sur, note: 'Scuttle upper R' },
      { id: 'EUL', label: 'EUL', ...eul, note: 'Front shock bay upper L' },
      { id: 'EUR', label: 'EUR', ...eur, note: 'Front shock bay upper R' },
      { id: 'FUL', label: 'FUL', ...ful, note: 'Nose upper corner L' },
      { id: 'FUR', label: 'FUR', ...fur, note: 'Nose upper corner R' },
      { id: 'SCUL', label: 'SCUL', ...scul, note: 'Scuttle hoop shoulder L' },
      { id: 'SCUR', label: 'SCUR', ...scur, note: 'Scuttle hoop shoulder R' },
      { id: 'TML', label: 'TML', ...tml, note: 'Main roll hoop top L' },
      { id: 'TMR', label: 'TMR', ...tmr, note: 'Main roll hoop top R' },
      { id: 'HML', label: 'HML', ...hml, note: 'Harness bar mount L' },
      { id: 'HMR', label: 'HMR', ...hmr, note: 'Harness bar mount R' },
      { id: 'TBL_R', label: 'TBL_R', ...tblR, note: 'Tunnel floor rear L' },
      { id: 'TBR_R', label: 'TBR_R', ...tbrR, note: 'Tunnel floor rear R' },
      { id: 'TBL_F', label: 'TBL_F', ...tblF, note: 'Tunnel floor front L' },
      { id: 'TBR_F', label: 'TBR_F', ...tbrF, note: 'Tunnel floor front R' },
      { id: 'TUL_R', label: 'TUL_R', ...tulR, note: 'Tunnel top rear L' },
      { id: 'TUR_R', label: 'TUR_R', ...turR, note: 'Tunnel top rear R' },
      { id: 'TUL_F', label: 'TUL_F', ...tulF, note: 'Tunnel top front L' },
      { id: 'TUR_F', label: 'TUR_F', ...turF, note: 'Tunnel top front R' },
      // Front suspension pickups & outer ball joints
      { id: 'FLW_F', label: 'FLW_F', ...flwF, note: 'Front L lower arm fwd pivot' },
      { id: 'FLW_R', label: 'FLW_R', ...flwR, note: 'Front L lower arm aft pivot' },
      { id: 'FRW_F', label: 'FRW_F', ...frwF, note: 'Front R lower arm fwd pivot' },
      { id: 'FRW_R', label: 'FRW_R', ...frwR, note: 'Front R lower arm aft pivot' },
      { id: 'FUW_F', label: 'FUW_F', ...fuwF, note: 'Front L upper arm fwd pivot' },
      { id: 'FUW_R', label: 'FUW_R', ...fuwR, note: 'Front L upper arm aft pivot' },
      { id: 'FUWR_F', label: 'FUWR_F', ...fuwrF, note: 'Front R upper arm fwd pivot' },
      { id: 'FUWR_R', label: 'FUWR_R', ...fuwrR, note: 'Front R upper arm aft pivot' },
      { id: 'FL_BJ', label: 'FL_BJ', ...flBj, note: 'Front L lower ball joint' },
      { id: 'FR_BJ', label: 'FR_BJ', ...frBj, note: 'Front R lower ball joint' },
      { id: 'FUL_BJ', label: 'FUL_BJ', ...fulBj, note: 'Front L upper ball joint' },
      { id: 'FUR_BJ', label: 'FUR_BJ', ...furBj, note: 'Front R upper ball joint' },
    ];

    if (activeKit.rearAxleType === 'live-axle') {
      nodes.push(
        { id: 'RAX_LL', label: 'RAX_LL', ...raxLL, note: 'Live axle lower bracket L' },
        { id: 'RAX_LR', label: 'RAX_LR', ...raxLR, note: 'Live axle lower bracket R' },
        { id: 'RAX_UL', label: 'RAX_UL', ...raxUL, note: 'Live axle upper bracket L' },
        { id: 'RAX_UR', label: 'RAX_UR', ...raxUR, note: 'Live axle upper bracket R' },
        { id: 'RAX_PR', label: 'RAX_PR', ...raxPR, note: 'Live axle Panhard mount' }
      );
    } else {
      nodes.push(
        { id: 'R4_LF', label: 'R4_LF', ...r4LF, note: 'Rear L lower wishbone fwd' },
        { id: 'R4_LR', label: 'R4_LR', ...r4LR, note: 'Rear L lower wishbone aft' },
        { id: 'R4_RF', label: 'R4_RF', ...r4RF, note: 'Rear R lower wishbone fwd' },
        { id: 'R4_RR', label: 'R4_RR', ...r4RR, note: 'Rear R lower wishbone aft' },
        { id: 'R4_ULF', label: 'R4_ULF', ...r4ULF, note: 'Rear L upper wishbone fwd' },
        { id: 'R4_ULR', label: 'R4_ULR', ...r4ULR, note: 'Rear L upper wishbone aft' },
        { id: 'R4_URF', label: 'R4_URF', ...r4URF, note: 'Rear R upper wishbone fwd' },
        { id: 'R4_URR', label: 'R4_URR', ...r4URR, note: 'Rear R upper wishbone aft' },
        { id: 'RH_LL', label: 'RH_LL', ...rhLL, note: 'Rear L upright lower pivot' },
        { id: 'RH_LR', label: 'RH_LR', ...rhLR, note: 'Rear R upright lower pivot' },
        { id: 'RH_UL', label: 'RH_UL', ...rhUL, note: 'Rear L upright upper pivot' },
        { id: 'RH_UR', label: 'RH_UR', ...rhUR, note: 'Rear R upright upper pivot' }
      );
    }

    // 1" x 1" x 16ga square mild steel for chassis spaceframe; 3/4" round DOM for suspension arms
    const suspOd = roundVal(19.05 * s);
    const suspWall = roundVal(1.65 * s);
    const sqOd = secondary.outerDiameter;
    const sqWall = secondary.wallThickness;
    const sqMat = secondary.materialId;

    const sqRail = (
      id: string,
      code: string,
      name: string,
      nodeIds: string[],
      stepOrder: number,
      copeStart = true,
      copeEnd = true,
      role: CageMemberSpec['role'] = 'chassis-rail',
      stepTitle?: string,
      tackInstruction?: string
    ): CageMemberSpec => ({
      id,
      code,
      name,
      role,
      shape: 'square',
      kind: nodeIds.length >= 3 ? 'bent' : 'straight',
      nodeIds,
      outerDiameter: sqOd,
      wallThickness: sqWall,
      materialId: sqMat,
      clr: roundVal(Math.max(sqOd * 2.2, 55 * s)),
      stepOrder,
      stepTitle,
      tackInstruction,
      copeStart,
      copeEnd,
    });

    const suspArm = (
      id: string,
      code: string,
      name: string,
      nodeIds: [string, string],
      stepTitle?: string,
      tackInstruction?: string
    ): CageMemberSpec => ({
      id,
      code,
      name,
      role: 'suspension',
      shape: 'round',
      kind: 'straight',
      nodeIds,
      outerDiameter: suspOd,
      wallThickness: suspWall,
      materialId: 'chromoly-4130',
      clr: roundVal(suspOd * 3),
      stepOrder: 5,
      stepTitle,
      tackInstruction,
      copeStart: true,
      copeEnd: false,
    });

    const members: CageMemberSpec[] = [
      // Step 1: Lower Perimeter & Transmission Tunnel Floor
      sqRail(
        'lc1',
        'M1',
        'Lower Left Chassis Rail',
        ['RBL', 'MBL', 'SBL', 'FBL'],
        1,
        false,
        false,
        'chassis-rail',
        'Jig Lower Spaceframe Table & Tunnel Floor',
        'Clamp M1/M2 flat to build table; square R, M, S, E, and F crossmembers before adding tunnel floor rails.'
      ),
      sqRail('lc2', 'M2', 'Lower Right Chassis Rail', ['RBR', 'MBR', 'SBR', 'FBR'], 1, false, false),
      sqRail('lc3', 'M3', 'Rear Tail Lower Crossmember', ['RBL', 'RBR'], 1),
      sqRail('lc4', 'M4', 'Rear Bulkhead Lower Crossmember', ['MBL', 'MBR'], 1),
      sqRail('lc5', 'M5', 'Scuttle Lower Crossmember', ['SBL', 'SBR'], 1),
      sqRail('lc6', 'M6', 'Front Suspension Lower Cross', ['EBL', 'EBR'], 1),
      sqRail('lc7', 'M7', 'Nose Lower Crossmember', ['FBL', 'FBR'], 1),
      sqRail('lc8', 'M8', 'Tunnel Floor Rail (Left)', ['TBL_R', 'TBL_F'], 1),
      sqRail('lc9', 'M9', 'Tunnel Floor Rail (Right)', ['TBR_R', 'TBR_F'], 1),

      // Step 2: Upper Belt Rails, Vertical Posts & Scuttle Hoop
      sqRail(
        'lc20',
        'M10',
        'Upper Left Belt Rail',
        ['RUL', 'MUL', 'SUL', 'FUL'],
        2,
        false,
        false,
        'chassis-rail',
        'Erect Vertical Uprights, Belt Rails & Scuttle Hoop',
        'Plumb all 10 vertical uprights square to table datum; land M10/M11 belt rails and Scuttle Arch M14.'
      ),
      sqRail('lc21', 'M11', 'Upper Right Belt Rail', ['RUR', 'MUR', 'SUR', 'FUR'], 2, false, false),
      sqRail('lc10', 'P1', 'Rear Tail Post (Left)', ['RBL', 'RUL'], 2, true, true, 'brace'),
      sqRail('lc11', 'P2', 'Rear Tail Post (Right)', ['RBR', 'RUR'], 2, true, true, 'brace'),
      sqRail('lc12', 'P3', 'Rear Bulkhead Post (Left)', ['MBL', 'MUL'], 2, true, true, 'brace'),
      sqRail('lc13', 'P4', 'Rear Bulkhead Post (Right)', ['MBR', 'MUR'], 2, true, true, 'brace'),
      sqRail('lc14', 'P5', 'Scuttle Post (Left)', ['SBL', 'SUL'], 2, true, true, 'brace'),
      sqRail('lc15', 'P6', 'Scuttle Post (Right)', ['SBR', 'SUR'], 2, true, true, 'brace'),
      sqRail('lc16', 'P7', 'Front Shock Post (Left)', ['EBL', 'EUL'], 2, true, true, 'brace'),
      sqRail('lc17', 'P8', 'Front Shock Post (Right)', ['EBR', 'EUR'], 2, true, true, 'brace'),
      sqRail('lc18', 'P9', 'Nose Post (Left)', ['FBL', 'FUL'], 2, true, true, 'brace'),
      sqRail('lc19', 'P10', 'Nose Post (Right)', ['FBR', 'FUR'], 2, true, true, 'brace'),
      sqRail('lc22', 'M12', 'Rear Tail Upper Crossbar', ['RUL', 'RUR'], 2, true, true, 'brace'),
      sqRail('lc23', 'M13', 'Rear Bulkhead Upper Crossbar', ['MUL', 'MUR'], 2, true, true, 'brace'),
      sqRail('lc24', 'M14', 'Scuttle Dash Cowl Hoop', ['SUL', 'SCUL', 'SCUR', 'SUR'], 2, true, true, 'pillar'),
      sqRail('lc25', 'M15', 'Dash Crossbar', ['SUL', 'SUR'], 2, true, true, 'brace'),
      sqRail('lc26', 'M16', 'Front Shock Upper Cross', ['EUL', 'EUR'], 2, true, true, 'brace'),
      sqRail('lc27', 'M17', 'Nose Upper Crossbar', ['FUL', 'FUR'], 2, true, true, 'brace'),

      // Step 3: Transmission Tunnel & Spaceframe Diagonals
      sqRail(
        'lc30',
        'T3',
        'Tunnel Rear Hoop',
        ['TBL_R', 'TUL_R', 'TUR_R', 'TBR_R'],
        3,
        true,
        true,
        'brace',
        'Build Transmission Tunnel & Spaceframe Diagonals',
        'Stand up tunnel arches T3/T4, fit top tunnel rails T1/T2, then triangulate all side and bay diagonals.'
      ),
      sqRail('lc31', 'T4', 'Tunnel Front Hoop', ['TBL_F', 'TUL_F', 'TUR_F', 'TBR_F'], 3, true, true, 'brace'),
      sqRail('lc28', 'T1', 'Tunnel Top Rail (Left)', ['TUL_R', 'TUL_F'], 3, true, true, 'brace'),
      sqRail('lc29', 'T2', 'Tunnel Top Rail (Right)', ['TUR_R', 'TUR_F'], 3, true, true, 'brace'),
      sqRail('lc32', 'D1', 'Cockpit Side Diagonal (Left)', ['MBL', 'SUL'], 3, true, true, 'door-bar'),
      sqRail('lc33', 'D2', 'Cockpit Side Diagonal (Right)', ['MBR', 'SUR'], 3, true, true, 'door-bar'),
      sqRail('lc34', 'D3', 'Engine Bay Diagonal (Left)', ['SUL', 'EBL'], 3, true, true, 'brace'),
      sqRail('lc35', 'D4', 'Engine Bay Diagonal (Right)', ['SUR', 'EBR'], 3, true, true, 'brace'),
      sqRail('lc36', 'D5', 'Front Nose Diagonal (Left)', ['EUL', 'FBL'], 3, true, true, 'brace'),
      sqRail('lc37', 'D6', 'Front Nose Diagonal (Right)', ['EUR', 'FBR'], 3, true, true, 'brace'),
      sqRail('lc38', 'D7', 'Rear Bay Diagonal (Left)', ['MBL', 'RUL'], 3, true, true, 'brace'),
      sqRail('lc39', 'D8', 'Rear Bay Diagonal (Right)', ['MBR', 'RUR'], 3, true, true, 'brace'),

      // Step 4: Main Roll Hoop, Diagonal, Rear Stays & Harness Bar (Round DOM)
      {
        id: 'lc40',
        code: 'H1',
        name: 'Main Driver Roll Hoop',
        role: 'hoop',
        shape: 'round',
        kind: 'bent',
        nodeIds: ['MUL', 'TML', 'TMR', 'MUR'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        toolingProfileId: primary.toolingProfileId,
        stepOrder: 4,
        stepTitle: 'Fit Main Roll Hoop, Diagonal & Rear Stays',
        tackInstruction:
          'Cope round main roll hoop feet onto upper belt rails above rear bulkhead; triangulate diagonal, harness bar & stays.',
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'lc41',
        code: 'H2',
        name: 'Roll Hoop Diagonal',
        role: 'brace',
        shape: 'round',
        kind: 'straight',
        nodeIds: ['TML', 'MUR'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        stepOrder: 4,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'lc42',
        code: 'H3',
        name: 'Roll Hoop Rear Stay (Left)',
        role: 'rear-strut',
        shape: 'round',
        kind: 'straight',
        nodeIds: ['TML', 'RUL'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        stepOrder: 4,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'lc43',
        code: 'H4',
        name: 'Roll Hoop Rear Stay (Right)',
        role: 'rear-strut',
        shape: 'round',
        kind: 'straight',
        nodeIds: ['TMR', 'RUR'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        stepOrder: 4,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'lc44',
        code: 'H5',
        name: 'Shoulder Harness Bar',
        role: 'harness',
        shape: 'round',
        kind: 'straight',
        nodeIds: ['HML', 'HMR'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        stepOrder: 4,
        copeStart: true,
        copeEnd: true,
      },

      // Step 5: Fabricated Tubular Suspension Wishbones
      suspArm(
        'lc45',
        'S1',
        'Front Left Lower Wishbone (Fwd Leg)',
        ['FLW_F', 'FL_BJ'],
        'Fabricate Front Double Wishbones & Rear Links',
        'Jig wishbone legs flat with ball-joint sleeves at outer apex; tack bushings onto chassis pickup tabs.'
      ),
      suspArm('lc46', 'S2', 'Front Left Lower Wishbone (Aft Leg)', ['FLW_R', 'FL_BJ']),
      suspArm('lc47', 'S3', 'Front Left Upper Wishbone (Fwd Leg)', ['FUW_F', 'FUL_BJ']),
      suspArm('lc48', 'S4', 'Front Left Upper Wishbone (Aft Leg)', ['FUW_R', 'FUL_BJ']),
      suspArm('lc49', 'S5', 'Front Right Lower Wishbone (Fwd Leg)', ['FRW_F', 'FR_BJ']),
      suspArm('lc50', 'S6', 'Front Right Lower Wishbone (Aft Leg)', ['FRW_R', 'FR_BJ']),
      suspArm('lc51', 'S7', 'Front Right Upper Wishbone (Fwd Leg)', ['FUWR_F', 'FUR_BJ']),
      suspArm('lc52', 'S8', 'Front Right Upper Wishbone (Aft Leg)', ['FUWR_R', 'FUR_BJ']),
    ];

    if (activeKit.rearAxleType === 'live-axle') {
      members.push(
        suspArm('lc53', 'S9', 'Rear 4-Link Lower Arm (Left)', ['MBL', 'RAX_LL']),
        suspArm('lc54', 'S10', 'Rear 4-Link Upper Arm (Left)', ['MUL', 'RAX_UL']),
        suspArm('lc55', 'S11', 'Rear 4-Link Lower Arm (Right)', ['MBR', 'RAX_LR']),
        suspArm('lc56', 'S12', 'Rear 4-Link Upper Arm (Right)', ['MUR', 'RAX_UR']),
        suspArm('lc57', 'S13', 'Rear Axle Panhard Rod', ['RBL', 'RAX_PR'])
      );
    } else {
      members.push(
        suspArm('lc53', 'S9', 'Rear IRS Lower Wishbone L (Fwd)', ['R4_LF', 'RH_LL']),
        suspArm('lc54', 'S10', 'Rear IRS Lower Wishbone L (Aft)', ['R4_LR', 'RH_LL']),
        suspArm('lc55', 'S11', 'Rear IRS Upper Wishbone L (Fwd)', ['R4_ULF', 'RH_UL']),
        suspArm('lc56', 'S12', 'Rear IRS Upper Wishbone L (Aft)', ['R4_ULR', 'RH_UL']),
        suspArm('lc57', 'S13', 'Rear IRS Lower Wishbone R (Fwd)', ['R4_RF', 'RH_LR']),
        suspArm('lc58', 'S14', 'Rear IRS Lower Wishbone R (Aft)', ['R4_RR', 'RH_LR']),
        suspArm('lc59', 'S15', 'Rear IRS Upper Wishbone R (Fwd)', ['R4_URF', 'RH_UR']),
        suspArm('lc60', 'S16', 'Rear IRS Upper Wishbone R (Aft)', ['R4_URR', 'RH_UR'])
      );
    }

    return {
      nodes,
      members,
      ruleStandard: 'custom',
      projectName: 'Locost Seven Book Kit Car (Full Car)',
      kitSpec: activeKit,
    };
  }

  if (templateId === 'rs200-spaceframe') {
    // RS200-Inspired Mid-Engine Spaceframe — Path 1 (Transverse FWD Donor Engine+Box Mounted Mid-Rear RWD)
    // Official RS200 baseline: 2,530 mm wheelbase, 1,502 mm front track, 1,497 mm rear track, ~4,000 × 1,760 × 1,320 mm envelope
    const hw = roundVal(W2); // Outer rocker/side-pod half-width (~680 mm)
    const tubW = roundVal(Math.max(460 * s, W2 * 0.76)); // Inner safety-cell tub (~517 mm -> 1,034 mm wide)
    const subW = roundVal(Math.min(tubW * 0.72, 320 * s)); // Front/rear wishbone & transverse cradle bay (±320 mm -> 640 mm clear)
    const noseW = roundVal(275 * s); // Front radiator core / crash beam half-width
    const beltZ = roundVal(Math.min(H * 0.48, Math.max(HH, 440 * s))); // 480 mm beltline
    const cowlZ = roundVal(Math.min(H * 0.62, beltZ + 185 * s)); // 665 mm scuttle cowl
    const noseZ = roundVal(385 * s); // Front crash core top
    const rearTowerZ = roundVal(beltZ + 145 * s); // 625 mm rear coilover/cradle top
    const tunW = roundVal(115 * s); // 230 mm structural central backbone tunnel (linkage + alloy water pipes)
    const tunH = roundVal(240 * s);

    // Exact 2,530 mm wheelbase anchor points relative to x = 0 (rear cockpit firewall / main roll hoop)
    const frontAxleX = roundVal(L + Math.min(FL - 180 * s, 430 * s)); // 1550 mm
    const rearAxleX = roundVal(frontAxleX - 2530 * s); // -980 mm -> WB = 2530 mm exact
    const frontTipX = roundVal(L + FL); // 1940 mm front crash beam
    const rearTipX = roundVal(-RL); // -1180 mm rear crash/diffuser loop

    // 1. Central Cockpit Safety-Cell Tub & Crushable Side-Pod Sills (x = 0 .. L)
    const mblIn = { x: 0, y: tubW, z: 0 };
    const mbrIn = { x: 0, y: -tubW, z: 0 };
    const sblIn = { x: roundVal(L), y: tubW, z: 0 };
    const sbrIn = { x: roundVal(L), y: -tubW, z: 0 };
    const mulIn = { x: 0, y: tubW, z: beltZ };
    const murIn = { x: 0, y: -tubW, z: beltZ };
    const sulIn = { x: roundVal(L), y: tubW, z: beltZ };
    const surIn = { x: roundVal(L), y: -tubW, z: beltZ };

    // Outer side-pod / FIA door-bar rocker sills (x = 0 .. L)
    const mblOut = { x: 0, y: hw, z: 0 };
    const mbrOut = { x: 0, y: -hw, z: 0 };
    const sblOut = { x: roundVal(L), y: hw, z: 0 };
    const sbrOut = { x: roundVal(L), y: -hw, z: 0 };
    const mulOut = { x: 0, y: hw, z: roundVal(beltZ * 0.72) };
    const murOut = { x: 0, y: -hw, z: roundVal(beltZ * 0.72) };
    const sulOut = { x: roundVal(L), y: hw, z: roundVal(beltZ * 0.72) };
    const surOut = { x: roundVal(L), y: -hw, z: roundVal(beltZ * 0.72) };

    // Scuttle dash hoop & pedal bulkhead top corners
    const scul = { x: roundVal(L - 40 * s), y: roundVal(tubW * 0.88), z: cowlZ };
    const scur = { x: roundVal(L - 40 * s), y: -roundVal(tubW * 0.88), z: cowlZ };

    // Structural Central Backbone Tunnel (M = 0 -> S = L)
    const tblR = { x: 0, y: tunW, z: 0 };
    const tbrR = { x: 0, y: -tunW, z: 0 };
    const tblF = { x: roundVal(L), y: tunW, z: 0 };
    const tbrF = { x: roundVal(L), y: -tunW, z: 0 };
    const tulR = { x: 0, y: tunW, z: tunH };
    const turR = { x: 0, y: -tunW, z: tunH };
    const tulF = { x: roundVal(L), y: tunW, z: tunH };
    const turF = { x: roundVal(L), y: -tunW, z: tunH };

    // 2. ROPS Main Safety Cell (45×2.5 mm FIA CDS)
    const tml = { x: roundVal(-35 * s), y: roundVal(RW2), z: roundVal(H) };
    const tmr = { x: roundVal(-35 * s), y: -roundVal(RW2), z: roundVal(H) };
    const hml = lerpPt(mulIn, tml, 0.25);
    const hmr = lerpPt(murIn, tmr, 0.25);
    const roofRise = Math.max(200 * s, H - cowlZ);
    const roofRun = Math.min(L * 0.45, Math.tan(rakeRad) * roofRise);
    const roofFrontX = roundVal(L - Math.max(260 * s, roofRun));
    const fulRoof = { x: roofFrontX, y: roundVal(RW2 * 0.94), z: roundVal(H - 22 * s) };
    const furRoof = { x: roofFrontX, y: -roundVal(RW2 * 0.94), z: roundVal(H - 22 * s) };
    const mdlOut = lerpPt(mblOut, mulOut, 0.35);
    const mdrOut = lerpPt(mbrOut, murOut, 0.35);
    const sdlOut = lerpPt(sblOut, sulOut, 0.35);
    const sdrOut = lerpPt(sbrOut, surOut, 0.35);

    // 3. Bolt-On Front Radiator & Double-Wishbone Subframe (x = L .. frontTipX)
    const fsbl = { x: roundVal(L), y: subW, z: 0 };
    const fsbr = { x: roundVal(L), y: -subW, z: 0 };
    const fsul = { x: roundVal(L), y: subW, z: cowlZ };
    const fsur = { x: roundVal(L), y: -subW, z: cowlZ };
    const febl = { x: frontAxleX, y: subW, z: 0 };
    const febr = { x: frontAxleX, y: -subW, z: 0 };
    const feul = { x: frontAxleX, y: subW, z: roundVal(cowlZ * 0.78) };
    const feur = { x: frontAxleX, y: -subW, z: roundVal(cowlZ * 0.78) };
    const fnbl = { x: frontTipX, y: noseW, z: roundVal(45 * s) };
    const fnbr = { x: frontTipX, y: -noseW, z: roundVal(45 * s) };
    const fnul = { x: frontTipX, y: noseW, z: noseZ };
    const fnur = { x: frontTipX, y: -noseW, z: noseZ };

    // Front wishbone inner pivots (along front subframe rails)
    const flwF = lerpPt(febl, fnbl, 0.32);
    const flwR = lerpPt(fsbl, febl, 0.56);
    const frwF = lerpPt(febr, fnbr, 0.32);
    const frwR = lerpPt(fsbr, febr, 0.56);
    const fuwF = lerpPt(feul, fnul, 0.28);
    const fuwR = lerpPt(fsul, feul, 0.62);
    const fuwrF = lerpPt(feur, fnur, 0.28);
    const fuwrR = lerpPt(fsur, feur, 0.62);

    // Front outer ball joints -> exact 1,502 mm front track (y = ±751 mm wheel center)
    const ft2 = roundVal(751 * s);
    const flBj = { x: frontAxleX, y: roundVal(ft2 - 115 * s), z: roundVal(115 * s) };
    const frBj = { x: frontAxleX, y: -roundVal(ft2 - 115 * s), z: roundVal(115 * s) };
    const fulBj = { x: roundVal(frontAxleX - 20 * s), y: roundVal(ft2 - 135 * s), z: roundVal(365 * s) };
    const furBj = { x: roundVal(frontAxleX - 20 * s), y: -roundVal(ft2 - 135 * s), z: roundVal(365 * s) };

    // 4. Rear Mid-Engine Transverse Cradle & Rear Shock Towers (x = 0 .. rearTipX)
    const rcbl = { x: 0, y: subW, z: 0 };
    const rcbr = { x: 0, y: -subW, z: 0 };
    const rcul = { x: 0, y: subW, z: rearTowerZ };
    const rcur = { x: 0, y: -subW, z: rearTowerZ };
    const rebl = { x: rearAxleX, y: subW, z: 0 };
    const rebr = { x: rearAxleX, y: -subW, z: 0 };
    const reul = { x: rearAxleX, y: subW, z: rearTowerZ };
    const reur = { x: rearAxleX, y: -subW, z: rearTowerZ };
    const rrbl = { x: rearTipX, y: subW, z: roundVal(55 * s) };
    const rrbr = { x: rearTipX, y: -subW, z: roundVal(55 * s) };
    const rrul = { x: rearTipX, y: subW, z: roundVal(rearTowerZ * 0.86) };
    const rrur = { x: rearTipX, y: -subW, z: roundVal(rearTowerZ * 0.86) };

    // Rear wishbone inner pivots & locked toe-control link chassis clevis
    const rlwF = lerpPt(rcbl, rebl, 0.72);
    const rlwR = lerpPt(rebl, rrbl, 0.65);
    const rlwRF = lerpPt(rcbr, rebr, 0.72);
    const rlwRR = lerpPt(rebr, rrbr, 0.65);
    const ruwF = lerpPt(rcul, reul, 0.74);
    const ruwR = lerpPt(reul, rrul, 0.62);
    const ruwRF = lerpPt(rcur, reur, 0.74);
    const ruwRR = lerpPt(reur, rrur, 0.62);

    // Rear outer upright pivots -> exact 1,497 mm rear track (y = ±748.5 mm wheel center)
    const rt2 = roundVal(748.5 * s);
    const rhLL = { x: rearAxleX, y: roundVal(rt2 - 115 * s), z: roundVal(120 * s) };
    const rhLR = { x: rearAxleX, y: -roundVal(rt2 - 115 * s), z: roundVal(120 * s) };
    const rhUL = { x: rearAxleX, y: roundVal(rt2 - 135 * s), z: roundVal(375 * s) };
    const rhUR = { x: rearAxleX, y: -roundVal(rt2 - 135 * s), z: roundVal(375 * s) };

    // Path 1 Locked Rear Toe-Control Tie-Rods (clamping donor front upright steering arms)
    const rToeChL = { x: roundVal(rearAxleX - 140 * s), y: roundVal(subW - 15 * s), z: roundVal(165 * s) };
    const rToeChR = { x: roundVal(rearAxleX - 140 * s), y: -roundVal(subW - 15 * s), z: roundVal(165 * s) };
    const rToeHubL = { x: roundVal(rearAxleX - 135 * s), y: roundVal(rt2 - 135 * s), z: roundVal(165 * s) };
    const rToeHubR = { x: roundVal(rearAxleX - 135 * s), y: -roundVal(rt2 - 135 * s), z: roundVal(165 * s) };

    const nodes: CageNode[] = [
      // Cockpit tub inner & outer corners
      { id: 'MBL_IN', label: 'MBL_IN', ...mblIn, note: 'Rear fire bulkhead inner lower L' },
      { id: 'MBR_IN', label: 'MBR_IN', ...mbrIn, note: 'Rear fire bulkhead inner lower R' },
      { id: 'SBL_IN', label: 'SBL_IN', ...sblIn, note: 'Front footbox bulkhead inner lower L' },
      { id: 'SBR_IN', label: 'SBR_IN', ...sbrIn, note: 'Front footbox bulkhead inner lower R' },
      { id: 'MUL_IN', label: 'MUL_IN', ...mulIn, note: 'Rear fire bulkhead inner belt L' },
      { id: 'MUR_IN', label: 'MUR_IN', ...murIn, note: 'Rear fire bulkhead inner belt R' },
      { id: 'SUL_IN', label: 'SUL_IN', ...sulIn, note: 'Front scuttle inner belt L' },
      { id: 'SUR_IN', label: 'SUR_IN', ...surIn, note: 'Front scuttle inner belt R' },
      { id: 'MBL_OUT', label: 'MBL_OUT', ...mblOut, note: 'Outer side-pod rocker rear L' },
      { id: 'MBR_OUT', label: 'MBR_OUT', ...mbrOut, note: 'Outer side-pod rocker rear R' },
      { id: 'SBL_OUT', label: 'SBL_OUT', ...sblOut, note: 'Outer side-pod rocker front L' },
      { id: 'SBR_OUT', label: 'SBR_OUT', ...sbrOut, note: 'Outer side-pod rocker front R' },
      { id: 'MUL_OUT', label: 'MUL_OUT', ...mulOut, note: 'Outer side-pod upper sill rear L' },
      { id: 'MUR_OUT', label: 'MUR_OUT', ...murOut, note: 'Outer side-pod upper sill rear R' },
      { id: 'SUL_OUT', label: 'SUL_OUT', ...sulOut, note: 'Outer side-pod upper sill front L' },
      { id: 'SUR_OUT', label: 'SUR_OUT', ...surOut, note: 'Outer side-pod upper sill front R' },
      { id: 'SCUL', label: 'SCUL', ...scul, note: 'Scuttle dash arch L' },
      { id: 'SCUR', label: 'SCUR', ...scur, note: 'Scuttle dash arch R' },
      // Backbone tunnel
      { id: 'TBL_R', label: 'TBL_R', ...tblR, note: 'Backbone tunnel floor rear L' },
      { id: 'TBR_R', label: 'TBR_R', ...tbrR, note: 'Backbone tunnel floor rear R' },
      { id: 'TBL_F', label: 'TBL_F', ...tblF, note: 'Backbone tunnel floor front L' },
      { id: 'TBR_F', label: 'TBR_F', ...tbrF, note: 'Backbone tunnel floor front R' },
      { id: 'TUL_R', label: 'TUL_R', ...tulR, note: 'Backbone tunnel top rear L' },
      { id: 'TUR_R', label: 'TUR_R', ...turR, note: 'Backbone tunnel top rear R' },
      { id: 'TUL_F', label: 'TUL_F', ...tulF, note: 'Backbone tunnel top front L' },
      { id: 'TUR_F', label: 'TUR_F', ...turF, note: 'Backbone tunnel top front R' },
      // ROPS Safety Cell
      { id: 'TML', label: 'TML', ...tml, note: 'Main hoop roof corner L' },
      { id: 'TMR', label: 'TMR', ...tmr, note: 'Main hoop roof corner R' },
      { id: 'HML', label: 'HML', ...hml, note: 'Harness crossbar boss L' },
      { id: 'HMR', label: 'HMR', ...hmr, note: 'Harness crossbar boss R' },
      { id: 'FUL_R', label: 'FUL_R', ...fulRoof, note: 'Windscreen header corner L' },
      { id: 'FUR_R', label: 'FUR_R', ...furRoof, note: 'Windscreen header corner R' },
      { id: 'MDL_OUT', label: 'MDL_OUT', ...mdlOut, note: 'Outer sill X-door bar lower rear L' },
      { id: 'MDR_OUT', label: 'MDR_OUT', ...mdrOut, note: 'Outer sill X-door bar lower rear R' },
      { id: 'SDL_OUT', label: 'SDL_OUT', ...sdlOut, note: 'Outer sill X-door bar lower front L' },
      { id: 'SDR_OUT', label: 'SDR_OUT', ...sdrOut, note: 'Outer sill X-door bar lower front R' },
      // Front subframe & shock towers
      { id: 'FSBL', label: 'FSBL', ...fsbl, note: 'Front subframe bulkhead lower L' },
      { id: 'FSBR', label: 'FSBR', ...fsbr, note: 'Front subframe bulkhead lower R' },
      { id: 'FSUL', label: 'FSUL', ...fsul, note: 'Front subframe bulkhead upper L' },
      { id: 'FSUR', label: 'FSUR', ...fsur, note: 'Front subframe bulkhead upper R' },
      { id: 'FEBL', label: 'FEBL', ...febl, note: 'Front axle rail lower L' },
      { id: 'FEBR', label: 'FEBR', ...febr, note: 'Front axle rail lower R' },
      { id: 'FEUL', label: 'FEUL', ...feul, note: 'Front shock tower top L' },
      { id: 'FEUR', label: 'FEUR', ...feur, note: 'Front shock tower top R' },
      { id: 'FNBL', label: 'FNBL', ...fnbl, note: 'Front crash core lower L' },
      { id: 'FNBR', label: 'FNBR', ...fnbr, note: 'Front crash core lower R' },
      { id: 'FNUL', label: 'FNUL', ...fnul, note: 'Front crash core upper L' },
      { id: 'FNUR', label: 'FNUR', ...fnur, note: 'Front crash core upper R' },
      // Rear mid-engine cradle & shock towers
      { id: 'RCBL', label: 'RCBL', ...rcbl, note: 'Rear engine cradle bulkhead lower L' },
      { id: 'RCBR', label: 'RCBR', ...rcbr, note: 'Rear engine cradle bulkhead lower R' },
      { id: 'RCUL', label: 'RCUL', ...rcul, note: 'Rear engine cradle bulkhead upper L' },
      { id: 'RCUR', label: 'RCUR', ...rcur, note: 'Rear engine cradle bulkhead upper R' },
      { id: 'REBL', label: 'REBL', ...rebl, note: 'Rear axle bay lower L' },
      { id: 'REBR', label: 'REBR', ...rebr, note: 'Rear axle bay lower R' },
      { id: 'REUL', label: 'REUL', ...reul, note: 'Rear coilover turret top L' },
      { id: 'REUR', label: 'REUR', ...reur, note: 'Rear coilover turret top R' },
      { id: 'RRBL', label: 'RRBL', ...rrbl, note: 'Rear tail crash beam lower L' },
      { id: 'RRBR', label: 'RRBR', ...rrbr, note: 'Rear tail crash beam lower R' },
      { id: 'RRUL', label: 'RRUL', ...rrul, note: 'Rear tail crash beam upper L' },
      { id: 'RRUR', label: 'RRUR', ...rrur, note: 'Rear tail crash beam upper R' },
      // Front wishbones (1,502 mm track)
      { id: 'FLW_F', label: 'FLW_F', ...flwF, note: 'Front L lower arm fwd pivot' },
      { id: 'FLW_R', label: 'FLW_R', ...flwR, note: 'Front L lower arm aft pivot' },
      { id: 'FRW_F', label: 'FRW_F', ...frwF, note: 'Front R lower arm fwd pivot' },
      { id: 'FRW_R', label: 'FRW_R', ...frwR, note: 'Front R lower arm aft pivot' },
      { id: 'FUW_F', label: 'FUW_F', ...fuwF, note: 'Front L upper arm fwd pivot' },
      { id: 'FUW_R', label: 'FUW_R', ...fuwR, note: 'Front L upper arm aft pivot' },
      { id: 'FUWR_F', label: 'FUWR_F', ...fuwrF, note: 'Front R upper arm fwd pivot' },
      { id: 'FUWR_R', label: 'FUWR_R', ...fuwrR, note: 'Front R upper arm aft pivot' },
      { id: 'FL_BJ', label: 'FL_BJ', ...flBj, note: 'Front L lower ball joint' },
      { id: 'FR_BJ', label: 'FR_BJ', ...frBj, note: 'Front R lower ball joint' },
      { id: 'FUL_BJ', label: 'FUL_BJ', ...fulBj, note: 'Front L upper ball joint' },
      { id: 'FUR_BJ', label: 'FUR_BJ', ...furBj, note: 'Front R upper ball joint' },
      // Rear wishbones + Path-1 locked toe links (1,497 mm track)
      { id: 'RLW_F', label: 'RLW_F', ...rlwF, note: 'Rear L lower arm fwd pivot' },
      { id: 'RLW_R', label: 'RLW_R', ...rlwR, note: 'Rear L lower arm aft pivot' },
      { id: 'RLW_RF', label: 'RLW_RF', ...rlwRF, note: 'Rear R lower arm fwd pivot' },
      { id: 'RLW_RR', label: 'RLW_RR', ...rlwRR, note: 'Rear R lower arm aft pivot' },
      { id: 'RUW_F', label: 'RUW_F', ...ruwF, note: 'Rear L upper arm fwd pivot' },
      { id: 'RUW_R', label: 'RUW_R', ...ruwR, note: 'Rear L upper arm aft pivot' },
      { id: 'RUW_RF', label: 'RUW_RF', ...ruwRF, note: 'Rear R upper arm fwd pivot' },
      { id: 'RUW_RR', label: 'RUW_RR', ...ruwRR, note: 'Rear R upper arm aft pivot' },
      { id: 'RH_LL', label: 'RH_LL', ...rhLL, note: 'Rear L upright lower pivot' },
      { id: 'RH_LR', label: 'RH_LR', ...rhLR, note: 'Rear R upright lower pivot' },
      { id: 'RH_UL', label: 'RH_UL', ...rhUL, note: 'Rear L upright upper pivot' },
      { id: 'RH_UR', label: 'RH_UR', ...rhUR, note: 'Rear R upright upper pivot' },
      { id: 'RTOE_CL', label: 'RTOE_CL', ...rToeChL, note: 'Path-1 locked toe clevis L' },
      { id: 'RTOE_CR', label: 'RTOE_CR', ...rToeChR, note: 'Path-1 locked toe clevis R' },
      { id: 'RTOE_HL', label: 'RTOE_HL', ...rToeHubL, note: 'Rear upright steering arm L' },
      { id: 'RTOE_HR', label: 'RTOE_HR', ...rToeHubR, note: 'Rear upright steering arm R' },
    ];

    const sqOd = secondary.outerDiameter;
    const sqWall = secondary.wallThickness;
    const sqMat = secondary.materialId;
    const sClrUse = roundVal(Math.max(sqOd * 2.4, 65 * s));
    const suspOd = roundVal(19.05 * s);
    const suspWall = roundVal(1.65 * s);

    const frameRail = (
      id: string,
      code: string,
      name: string,
      nodeIds: string[],
      stepOrder: number,
      shape: 'square' | 'round' = 'square',
      role: CageMemberSpec['role'] = 'chassis-rail',
      copeStart = true,
      copeEnd = true,
      stepTitle?: string,
      tackInstruction?: string
    ): CageMemberSpec => ({
      id,
      code,
      name,
      role,
      shape,
      kind: nodeIds.length >= 3 ? 'bent' : 'straight',
      nodeIds,
      outerDiameter: shape === 'round' ? primary.outerDiameter : sqOd,
      wallThickness: shape === 'round' ? primary.wallThickness : sqWall,
      materialId: shape === 'round' ? primary.materialId : sqMat,
      clr: shape === 'round' ? pClr : sClrUse,
      toolingProfileId: shape === 'round' ? primary.toolingProfileId : undefined,
      stepOrder,
      stepTitle,
      tackInstruction,
      copeStart,
      copeEnd,
    });

    const suspArm = (
      id: string,
      code: string,
      name: string,
      nodeIds: [string, string],
      stepTitle?: string,
      tackInstruction?: string
    ): CageMemberSpec => ({
      id,
      code,
      name,
      role: 'suspension',
      shape: 'round',
      kind: 'straight',
      nodeIds,
      outerDiameter: suspOd,
      wallThickness: suspWall,
      materialId: 'chromoly-4130',
      clr: roundVal(suspOd * 3),
      stepOrder: 5,
      stepTitle,
      tackInstruction,
      copeStart: true,
      copeEnd: false,
    });

    const members: CageMemberSpec[] = [
      // Step 1: Central Cockpit Safety-Cell Tub, Backbone Tunnel & Crushable Side-Pod Sills
      frameRail(
        'rs1',
        'TB1',
        'Cockpit Inner Floor Rail (Left)',
        ['MBL_IN', 'SBL_IN'],
        1,
        'square',
        'chassis-rail',
        false,
        false,
        'Jig Central Cockpit Tub, Backbone Tunnel & Side-Pods',
        'Clamp TB1/TB2 and central backbone tunnel rails flat to build table; square fire bulkhead (x=0) and pedal bulkhead (x=L) before adding outboard side-pods.'
      ),
      frameRail('rs2', 'TB2', 'Cockpit Inner Floor Rail (Right)', ['MBR_IN', 'SBR_IN'], 1, 'square', 'chassis-rail', false, false),
      frameRail('rs3', 'TB3', 'Rear Fire Bulkhead Lower Crossbar', ['MBL_IN', 'MBR_IN'], 1),
      frameRail('rs4', 'TB4', 'Front Pedal Bulkhead Lower Crossbar', ['SBL_IN', 'SBR_IN'], 1),
      frameRail('rs5', 'TB5', 'Cockpit Inner Belt Rail (Left)', ['MUL_IN', 'SUL_IN'], 1, 'square', 'chassis-rail'),
      frameRail('rs6', 'TB6', 'Cockpit Inner Belt Rail (Right)', ['MUR_IN', 'SUR_IN'], 1, 'square', 'chassis-rail'),
      frameRail('rs7', 'TB7', 'Scuttle Dash Arch Hoop', ['SUL_IN', 'SCUL', 'SCUR', 'SUR_IN'], 1, 'square', 'pillar'),
      frameRail('rs8', 'TB8', 'Dash / Steering Support Crossbar', ['SUL_IN', 'SUR_IN'], 1, 'square', 'brace'),
      frameRail('rs9', 'TN1', 'Backbone Tunnel Floor Rail (Left)', ['TBL_R', 'TBL_F'], 1, 'square', 'chassis-rail'),
      frameRail('rs10', 'TN2', 'Backbone Tunnel Floor Rail (Right)', ['TBR_R', 'TBR_F'], 1, 'square', 'chassis-rail'),
      frameRail('rs11', 'TN3', 'Backbone Tunnel Top Rail (Left)', ['TUL_R', 'TUL_F'], 1, 'square', 'brace'),
      frameRail('rs12', 'TN4', 'Backbone Tunnel Top Rail (Right)', ['TUR_R', 'TUR_F'], 1, 'square', 'brace'),
      frameRail('rs13', 'TN5', 'Backbone Rear Hoop', ['TBL_R', 'TUL_R', 'TUR_R', 'TBR_R'], 1, 'square', 'brace'),
      frameRail('rs14', 'TN6', 'Backbone Front Hoop', ['TBL_F', 'TUL_F', 'TUR_F', 'TBR_F'], 1, 'square', 'brace'),
      frameRail('rs15', 'SP1', 'Side-Pod Outer Lower Rocker (Left)', ['MBL_OUT', 'SBL_OUT'], 1, 'square', 'chassis-rail'),
      frameRail('rs16', 'SP2', 'Side-Pod Outer Lower Rocker (Right)', ['MBR_OUT', 'SBR_OUT'], 1, 'square', 'chassis-rail'),
      frameRail('rs17', 'SP3', 'Side-Pod Outer Upper Sill (Left)', ['MUL_OUT', 'SUL_OUT'], 1, 'square', 'chassis-rail'),
      frameRail('rs18', 'SP4', 'Side-Pod Outer Upper Sill (Right)', ['MUR_OUT', 'SUR_OUT'], 1, 'square', 'chassis-rail'),
      frameRail('rs19', 'SP5', 'Side-Pod Rear Outrigger Frame (L)', ['MBL_IN', 'MBL_OUT', 'MUL_OUT', 'MUL_IN'], 1, 'square', 'brace'),
      frameRail('rs20', 'SP6', 'Side-Pod Rear Outrigger Frame (R)', ['MBR_IN', 'MBR_OUT', 'MUR_OUT', 'MUR_IN'], 1, 'square', 'brace'),
      frameRail('rs21', 'SP7', 'Side-Pod Front Outrigger Frame (L)', ['SBL_IN', 'SBL_OUT', 'SUL_OUT', 'SUL_IN'], 1, 'square', 'brace'),
      frameRail('rs22', 'SP8', 'Side-Pod Front Outrigger Frame (R)', ['SBR_IN', 'SBR_OUT', 'SUR_OUT', 'SUR_IN'], 1, 'square', 'brace'),

      // Step 2: ROPS 45×2.5 mm FIA Safety Cell & X-Door Bars
      frameRail(
        'rs23',
        'M1',
        'Main Fire-Bulkhead Roll Hoop (45×2.5 CDS)',
        ['MBL_IN', 'HML', 'TML', 'TMR', 'HMR', 'MBR_IN'],
        2,
        'round',
        'hoop',
        false,
        false,
        'Weld 45×2.5 mm FIA ROPS Safety Cell & Door X-Bars',
        'Stand M1 main hoop on rear bulkhead plinths; tack A-pillars (A1/A2), cantrails (H1/H2), windscreen header (W1), roof diagonal (R1), and outer-sill X-door bars.'
      ),
      frameRail('rs24', 'M2', 'Main Roll Hoop Diagonal', ['TML', 'HMR'], 2, 'round', 'brace'),
      frameRail('rs25', 'M3', 'Shoulder Harness Crossbar (IVA / FIA)', ['HML', 'HMR'], 2, 'round', 'harness'),
      frameRail('rs26', 'A1', 'Front A-Pillar Post (Left)', ['SUL_IN', 'FUL_R'], 2, 'round', 'pillar'),
      frameRail('rs27', 'A2', 'Front A-Pillar Post (Right)', ['SUR_IN', 'FUR_R'], 2, 'round', 'pillar'),
      frameRail('rs28', 'H1', 'Roof Cantrail (Left)', ['FUL_R', 'TML'], 2, 'round', 'pillar'),
      frameRail('rs29', 'H2', 'Roof Cantrail (Right)', ['FUR_R', 'TMR'], 2, 'round', 'pillar'),
      frameRail('rs30', 'W1', 'Windscreen Header Bar', ['FUL_R', 'FUR_R'], 2, 'round', 'pillar'),
      frameRail('rs31', 'R1', 'Roof Diagonal Brace', ['FUL_R', 'TMR'], 2, 'round', 'brace'),
      frameRail('rs32', 'D1', 'Side-Pod X-Door Bar Lower-Fwd (Left)', ['MDL_OUT', 'SUL_OUT'], 2, 'round', 'door-bar'),
      frameRail('rs33', 'D2', 'Side-Pod X-Door Bar Upper-Aft (Left)', ['MUL_OUT', 'SDL_OUT'], 2, 'round', 'door-bar'),
      frameRail('rs34', 'D3', 'Side-Pod X-Door Bar Lower-Fwd (Right)', ['MDR_OUT', 'SUR_OUT'], 2, 'round', 'door-bar'),
      frameRail('rs35', 'D4', 'Side-Pod X-Door Bar Upper-Aft (Right)', ['MUR_OUT', 'SDR_OUT'], 2, 'round', 'door-bar'),

      // Step 3: Bolt-On Front Radiator, Crash Structure & Double-Wishbone Subframe
      frameRail(
        'rs36',
        'F1',
        'Front Subframe Lower Rail (Left)',
        ['FSBL', 'FEBL', 'FNBL'],
        3,
        'square',
        'chassis-rail',
        true,
        true,
        'Fabricate Bolt-On Front Crash & Wishbone Subframe',
        'Jig front bay rails at ±320 mm pickup span; plumb front coilover shock towers at frontAxleX (WB = 2,530 mm) and triangulate crush nose.'
      ),
      frameRail('rs37', 'F2', 'Front Subframe Lower Rail (Right)', ['FSBR', 'FEBR', 'FNBR'], 3, 'square', 'chassis-rail'),
      frameRail('rs38', 'F3', 'Front Subframe Upper Rail (Left)', ['FSUL', 'FEUL', 'FNUL'], 3, 'square', 'chassis-rail'),
      frameRail('rs39', 'F4', 'Front Subframe Upper Rail (Right)', ['FSUR', 'FEUR', 'FNUR'], 3, 'square', 'chassis-rail'),
      frameRail('rs40', 'F5', 'Front Shock Tower Vertical Post (L)', ['FEBL', 'FEUL'], 3, 'square', 'brace'),
      frameRail('rs41', 'F6', 'Front Shock Tower Vertical Post (R)', ['FEBR', 'FEUR'], 3, 'square', 'brace'),
      frameRail('rs42', 'F7', 'Front Shock Tower Top Crossbar', ['FEUL', 'FEUR'], 3, 'square', 'brace'),
      frameRail('rs43', 'F8', 'Front Axle Lower Crossmember', ['FEBL', 'FEBR'], 3, 'square', 'brace'),
      frameRail('rs44', 'F9', 'Front Radiator Core Crash Loop', ['FNBL', 'FNUL', 'FNUR', 'FNBR'], 3, 'square', 'chassis-rail'),
      frameRail('rs45', 'F10', 'Front Nose Lower Crossbar', ['FNBL', 'FNBR'], 3, 'square', 'brace'),
      frameRail('rs46', 'F11', 'Front Bay Diagonal (Left)', ['FSUL', 'FEBL'], 3, 'square', 'brace'),
      frameRail('rs47', 'F12', 'Front Bay Diagonal (Right)', ['FSUR', 'FEBR'], 3, 'square', 'brace'),

      // Step 4: Rear Mid-Engine Transverse Cradle, Shock Towers & FIA Backstays
      frameRail(
        'rs48',
        'E1',
        'Rear Mid-Engine Lower Cradle Rail (Left)',
        ['RCBL', 'REBL', 'RRBL'],
        4,
        'square',
        'chassis-rail',
        true,
        true,
        'Build Rear Mid-Engine Cradle, Coilover Towers & Backstays',
        'Keep y = ±320 mm cradle rails square so the Path-1 transverse FWD engine+gearbox drops in cleanly; land main hoop backstays (B1/B2) directly on coilover tower tops.'
      ),
      frameRail('rs49', 'E2', 'Rear Mid-Engine Lower Cradle Rail (Right)', ['RCBR', 'REBR', 'RRBR'], 4, 'square', 'chassis-rail'),
      frameRail('rs50', 'E3', 'Rear Mid-Engine Upper Rail (Left)', ['RCUL', 'REUL', 'RRUL'], 4, 'square', 'chassis-rail'),
      frameRail('rs51', 'E4', 'Rear Mid-Engine Upper Rail (Right)', ['RCUR', 'REUR', 'RRUR'], 4, 'square', 'chassis-rail'),
      frameRail('rs52', 'E5', 'Rear Shock Tower Vertical Post (L)', ['REBL', 'REUL'], 4, 'square', 'brace'),
      frameRail('rs53', 'E6', 'Rear Shock Tower Vertical Post (R)', ['REBR', 'REUR'], 4, 'square', 'brace'),
      frameRail('rs54', 'E7', 'Rear Shock Tower Removable Brace', ['REUL', 'REUR'], 4, 'square', 'brace'),
      frameRail('rs55', 'E8', 'Rear Axle Cradle Crossmember', ['REBL', 'REBR'], 4, 'square', 'brace'),
      frameRail('rs56', 'E9', 'Rear Diffuser / Crash Hoop', ['RRBL', 'RRUL', 'RRUR', 'RRBR'], 4, 'square', 'chassis-rail'),
      frameRail('rs57', 'E10', 'Rear Tail Lower Crossmember', ['RRBL', 'RRBR'], 4, 'square', 'brace'),
      frameRail('rs58', 'E11', 'Rear Engine Bay Diagonal (Left)', ['RCUL', 'REBL'], 4, 'square', 'brace'),
      frameRail('rs59', 'E12', 'Rear Engine Bay Diagonal (Right)', ['RCUR', 'REBR'], 4, 'square', 'brace'),
      frameRail('rs60', 'B1', 'Roll Hoop Rear Backstay (Left)', ['TML', 'REUL'], 4, 'round', 'rear-strut'),
      frameRail('rs61', 'B2', 'Roll Hoop Rear Backstay (Right)', ['TMR', 'REUR'], 4, 'round', 'rear-strut'),
      frameRail('rs62', 'B3', 'Rear Backstay Diagonal Brace', ['TML', 'REUR'], 4, 'round', 'brace'),

      // Step 5: 4-Corner Tubular Double Wishbones & Path-1 Locked Rear Toe Links
      suspArm(
        'rs63',
        'S1',
        'Front Left Lower Wishbone (Fwd Leg)',
        ['FLW_F', 'FL_BJ'],
        'Fabricate Double Wishbones & Path-1 Locked Rear Toe Links',
        'Jig 19.05×1.65 mm 4130 arms to 1,502 mm front / 1,497 mm rear tracks; lock donor front-upright steering arms at rear with rigid toe-control tie-rods (S17/S18).'
      ),
      suspArm('rs64', 'S2', 'Front Left Lower Wishbone (Aft Leg)', ['FLW_R', 'FL_BJ']),
      suspArm('rs65', 'S3', 'Front Left Upper Wishbone (Fwd Leg)', ['FUW_F', 'FUL_BJ']),
      suspArm('rs66', 'S4', 'Front Left Upper Wishbone (Aft Leg)', ['FUW_R', 'FUL_BJ']),
      suspArm('rs67', 'S5', 'Front Right Lower Wishbone (Fwd Leg)', ['FRW_F', 'FR_BJ']),
      suspArm('rs68', 'S6', 'Front Right Lower Wishbone (Aft Leg)', ['FRW_R', 'FR_BJ']),
      suspArm('rs69', 'S7', 'Front Right Upper Wishbone (Fwd Leg)', ['FUWR_F', 'FUR_BJ']),
      suspArm('rs70', 'S8', 'Front Right Upper Wishbone (Aft Leg)', ['FUWR_R', 'FUR_BJ']),
      suspArm('rs71', 'S9', 'Rear Left Lower Wishbone (Fwd Leg)', ['RLW_F', 'RH_LL']),
      suspArm('rs72', 'S10', 'Rear Left Lower Wishbone (Aft Leg)', ['RLW_R', 'RH_LL']),
      suspArm('rs73', 'S11', 'Rear Left Upper Wishbone (Fwd Leg)', ['RUW_F', 'RH_UL']),
      suspArm('rs74', 'S12', 'Rear Left Upper Wishbone (Aft Leg)', ['RUW_R', 'RH_UL']),
      suspArm('rs75', 'S13', 'Rear Right Lower Wishbone (Fwd Leg)', ['RLW_RF', 'RH_LR']),
      suspArm('rs76', 'S14', 'Rear Right Lower Wishbone (Aft Leg)', ['RLW_RR', 'RH_LR']),
      suspArm('rs77', 'S15', 'Rear Right Upper Wishbone (Fwd Leg)', ['RUW_RF', 'RH_UR']),
      suspArm('rs78', 'S16', 'Rear Right Upper Wishbone (Aft Leg)', ['RUW_RR', 'RH_UR']),
      suspArm('rs79', 'S17', 'Path-1 Locked Rear Toe-Control Link (L)', ['RTOE_CL', 'RTOE_HL']),
      suspArm('rs80', 'S18', 'Path-1 Locked Rear Toe-Control Link (R)', ['RTOE_CR', 'RTOE_HR']),
    ];

    return {
      nodes,
      members,
      ruleStandard: 'fia-appj',
      projectName: 'RS200-Inspired Mid-Engine Spaceframe (Path 1)',
    };
  }

  if (templateId === 'fia-6pt') {
    // FIA Appendix J Art. 253 International 6-Point Rollcage (Drawing 253-1 / 253-9 / 253-15)
    const ml = { x: 0, y: roundVal(W2), z: 0 };
    const mr = { x: 0, y: roundVal(-W2), z: 0 };
    const tml = { x: roundVal(-45 * s), y: roundVal(RW2), z: roundVal(H) };
    const tmr = { x: roundVal(-45 * s), y: roundVal(-RW2), z: roundVal(H) };
    const hFrac = HH / Math.max(1, H);
    const hml = lerpPt(ml, tml, hFrac);
    const hmr = lerpPt(mr, tmr, hFrac);
    const mdl = lerpPt(ml, tml, 0.14);
    const mdr = lerpPt(mr, tmr, 0.14);

    const fl = { x: roundVal(L), y: roundVal(W2 * 0.96), z: 0 };
    const fr = { x: roundVal(L), y: roundVal(-W2 * 0.96), z: 0 };
    const ftl = { x: roundVal(aTopX), y: roundVal(RW2 * 0.94), z: roundVal(H * 0.96) };
    const ftr = { x: roundVal(aTopX), y: roundVal(-RW2 * 0.94), z: roundVal(H * 0.96) };
    const adl = {
      x: roundVal(L - 48 * s),
      y: roundVal(W2 * 0.95),
      z: roundVal(H * 0.54),
    };
    const adr = { x: adl.x, y: -adl.y, z: adl.z };
    const fdl = lerpPt(fl, adl, 0.48);
    const fdr = lerpPt(fr, adr, 0.48);
    const rgl = lerpPt(ftl, tml, 0.28);
    const rgr = lerpPt(ftr, tmr, 0.28);

    const rl = { x: roundVal(-RL), y: roundVal(W2 * 0.84), z: roundVal(H * 0.24) };
    const rr = { x: roundVal(-RL), y: roundVal(-W2 * 0.84), z: roundVal(H * 0.24) };
    const rrd = lerpPt(tmr, rr, 0.87);

    const nodes: CageNode[] = [
      { id: 'ML', label: 'ML', ...ml, note: 'Main rollbar footplate L (120 cm²)' },
      { id: 'MR', label: 'MR', ...mr, note: 'Main rollbar footplate R (120 cm²)' },
      { id: 'TML', label: 'TML', ...tml, note: 'Main rollbar shoulder L' },
      { id: 'TMR', label: 'TMR', ...tmr, note: 'Main rollbar shoulder R' },
      { id: 'HML', label: 'HML', ...hml, note: 'Harness / X-bar upper L' },
      { id: 'HMR', label: 'HMR', ...hmr, note: 'Harness / X-bar upper R' },
      { id: 'MDL', label: 'MDL', ...mdl, note: 'Door X-bar lower rear L' },
      { id: 'MDR', label: 'MDR', ...mdr, note: 'Door X-bar lower rear R' },
      { id: 'FL', label: 'FL', ...fl, note: 'Front rollbar footplate L' },
      { id: 'FR', label: 'FR', ...fr, note: 'Front rollbar footplate R' },
      { id: 'FDL', label: 'FDL', ...fdl, note: 'Door X-bar lower front L' },
      { id: 'FDR', label: 'FDR', ...fdr, note: 'Door X-bar lower front R' },
      { id: 'ADL', label: 'ADL', ...adl, note: 'A-pillar knee & dash bar L' },
      { id: 'ADR', label: 'ADR', ...adr, note: 'A-pillar knee & dash bar R' },
      { id: 'FTL', label: 'FTL', ...ftl, note: 'Header corner L' },
      { id: 'FTR', label: 'FTR', ...ftr, note: 'Header corner R' },
      { id: 'RGL', label: 'RGL', ...rgl, note: 'Art. 253.8.2.6 A-pillar strut roof node L' },
      { id: 'RGR', label: 'RGR', ...rgr, note: 'Art. 253.8.2.6 A-pillar strut roof node R' },
      { id: 'RL', label: 'RL', ...rl, note: 'Rear backstay footplate L' },
      { id: 'RR', label: 'RR', ...rr, note: 'Rear backstay footplate R' },
      { id: 'RRD', label: 'RRD', ...rrd, note: 'Rear diagonal cope node R (clear of plate)' },
    ];

    const members: CageMemberSpec[] = [
      {
        id: 'fia1',
        code: 'M1',
        name: 'FIA Main Rollbar (Art. 253.8.1)',
        role: 'hoop',
        kind: 'bent',
        nodeIds: ['ML', 'TML', 'TMR', 'MR'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        toolingProfileId: primary.toolingProfileId,
        stepOrder: 1,
        stepTitle: 'Bend & Plumb Continuous FIA Main Rollbar',
        tackInstruction:
          'Verify continuous 45×2.5 mm CDS hoop (CLR ≥ 3×D, ovalization ≤ 10%) on 120 cm² × 3 mm mounting plates.',
        copeStart: false,
        copeEnd: false,
      },
      {
        id: 'fia2',
        code: 'M2',
        name: 'Harness Bar',
        role: 'harness',
        kind: 'straight',
        nodeIds: ['HML', 'HMR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 2,
        stepTitle: 'Tack Main Rollbar Diagonal & Harness Bar',
        tackInstruction:
          'Install Art. 253.8.2.1 main hoop diagonal and harness bar at 0°–20° below shoulder level.',
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'fia3',
        code: 'M3',
        name: 'Main Rollbar Diagonal (Art. 253.8.2.1)',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['TML', 'MR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 2,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'fia4',
        code: 'M4',
        name: 'Front Lateral Half-Cage (Left)',
        role: 'pillar',
        kind: 'bent',
        nodeIds: ['FL', 'ADL', 'FTL', 'TML'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        toolingProfileId: primary.toolingProfileId,
        stepOrder: 3,
        stepTitle: 'Fit Lateral Front Rollbars, Header & Roof Diagonal',
        tackInstruction:
          'Align FIA Drawing 253-1 lateral front bars onto main rollbar shoulders; lock windshield header and roof diagonal.',
        copeStart: false,
        copeEnd: true,
      },
      {
        id: 'fia5',
        code: 'M5',
        name: 'Front Lateral Half-Cage (Right)',
        role: 'pillar',
        kind: 'bent',
        nodeIds: ['FR', 'ADR', 'FTR', 'TMR'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        toolingProfileId: primary.toolingProfileId,
        stepOrder: 3,
        copeStart: false,
        copeEnd: true,
      },
      {
        id: 'fia6',
        code: 'M6',
        name: 'Windshield Header Crossbar',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['FTL', 'FTR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 3,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'fia7',
        code: 'M7',
        name: 'Roof Reinforcement Diagonal (Art. 253.8.2.2)',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['FTL', 'TMR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 3,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'fia8',
        code: 'M8',
        name: 'Dash Crossbar',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['ADL', 'ADR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 3,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'fia9',
        code: 'M9',
        name: 'Rear Backstay (Left — ≥30°)',
        role: 'rear-strut',
        kind: 'straight',
        nodeIds: ['TML', 'RL'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 4,
        stepTitle: 'Fit Backstays, Rear Diagonal & A-Pillar Struts',
        tackInstruction:
          'Verify rear backstays slope ≥30° from vertical; fit rear diagonal and Art. 253.8.2.6 windscreen pillar struts.',
        copeStart: true,
        copeEnd: false,
      },
      {
        id: 'fia10',
        code: 'M10',
        name: 'Rear Backstay (Right — ≥30°)',
        role: 'rear-strut',
        kind: 'straight',
        nodeIds: ['TMR', 'RR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 4,
        copeStart: true,
        copeEnd: false,
      },
      {
        id: 'fia11',
        code: 'M11',
        name: 'Rear Backstay Diagonal',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['TML', 'RRD'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 4,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'fia12',
        code: 'G1',
        name: 'A-Pillar Windscreen Strut L (Art. 253.8.2.6)',
        role: 'gusset',
        kind: 'straight',
        nodeIds: ['FDL', 'RGL'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 4,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'fia13',
        code: 'G2',
        name: 'A-Pillar Windscreen Strut R (Art. 253.8.2.6)',
        role: 'gusset',
        kind: 'straight',
        nodeIds: ['FDR', 'RGR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 4,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'fia14',
        code: 'M12',
        name: 'FIA Crossed Door Bar Upper L',
        role: 'door-bar',
        kind: 'straight',
        nodeIds: ['FDL', 'HML'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 5,
        stepTitle: 'Install FIA Drawing 253-9 Crossed Door Bars',
        tackInstruction:
          'Fit twin crossed door bars with gusset plates at the intersection; complete 360° TIG/MIG welds onto chassis plinths.',
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'fia15',
        code: 'M13',
        name: 'FIA Crossed Door Bar Lower L',
        role: 'door-bar',
        kind: 'straight',
        nodeIds: ['ADL', 'MDL'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 5,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'fia16',
        code: 'M14',
        name: 'FIA Crossed Door Bar Upper R',
        role: 'door-bar',
        kind: 'straight',
        nodeIds: ['FDR', 'HMR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 5,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'fia17',
        code: 'M15',
        name: 'FIA Crossed Door Bar Lower R',
        role: 'door-bar',
        kind: 'straight',
        nodeIds: ['ADR', 'MDR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 5,
        copeStart: true,
        copeEnd: true,
      },
    ];

    return {
      nodes,
      members,
      ruleStandard: 'fia-appj',
      projectName: 'FIA Appendix J (Art. 253) 6-Point Roll Cage',
    };
  }

  if (templateId === 'escort-gr4') {
    // Ford Escort Mk1 / Mk2 Group 4 Rally Preparation Manual (Charles Reynolds / Boreham Works)
    // Footplates seated flush on top of cabin floorpan (z = +43 mm, spanning +29..+43 mm) and strictly
    // inside both Mk1 (±655 mm) / Mk2 (±670 mm) floorpans & behind bulkhead (+1,000 mm) for 152×152 mm plinths.
    const floorZ = roundVal(43 * s);
    const footY = roundVal(Math.min(W2, 578 * s));
    const frontFootX = roundVal(Math.min(L, 920 * s));

    const ml = { x: 0, y: footY, z: floorZ };
    const mr = { x: 0, y: -footY, z: floorZ };
    const tml = { x: roundVal(-45 * s), y: roundVal(RW2), z: roundVal(H) };
    const tmr = { x: roundVal(-45 * s), y: roundVal(-RW2), z: roundVal(H) };
    // Preserve exact FIA harness bar height z = HH collinear along raised ML -> TML legs
    const hFrac = Math.max(0, Math.min(1, (HH - floorZ) / Math.max(1, H - floorZ)));
    const hml = lerpPt(ml, tml, hFrac);
    const hmr = lerpPt(mr, tmr, hFrac);
    const dblR = lerpPt(ml, tml, 0.43);
    const dbrR = lerpPt(mr, tmr, 0.43);
    const mdl = lerpPt(ml, tml, 0.14);
    const mdr = lerpPt(mr, tmr, 0.14);

    const frontFootY = roundVal(Math.min(W2 * 0.96, 578 * s));
    const fl = { x: frontFootX, y: frontFootY, z: floorZ };
    const fr = { x: frontFootX, y: -frontFootY, z: floorZ };
    const ftl = { x: roundVal(aTopX), y: roundVal(RW2 * 0.94), z: roundVal(H * 0.96) };
    const ftr = { x: roundVal(aTopX), y: roundVal(-RW2 * 0.94), z: roundVal(H * 0.96) };
    const adl = {
      x: roundVal(frontFootX - 10 * s),
      y: frontFootY,
      z: roundVal(H * 0.54),
    };
    const adr = { x: adl.x, y: -adl.y, z: adl.z };
    const fdl = lerpPt(fl, adl, 0.5);
    const fdr = lerpPt(fr, adr, 0.5);

    // Rear Wheel-Arch / Turret Top Mounting Plates (Sec 2.3b / 2.4) aligned directly over rear axle (X = -RL)
    const axleX = roundVal(-RL);
    const frontAxleX = roundVal(axleX + 2400 * s); // Exact 2,400 mm UK Escort Mk2 wheelbase
    const rl = { x: axleX, y: roundVal(W2 * 0.82), z: roundVal(H * 0.50) };
    const rr = { x: axleX, y: roundVal(-W2 * 0.82), z: roundVal(H * 0.50) };
    const rld = lerpPt(tml, rl, 0.86);
    const rrd = lerpPt(tmr, rr, 0.86);

    // Sec 1.7 / Ford Section 44-9 (Sec A-A) Front Strut Brace aligned directly over front axle:
    // Exact factory strut top centre-to-centre span = 910.0 ± 0 mm (±455.0 mm); tower tilt 9°15' (9.25°).
    // Brace height remains at H * 0.515 (~577 mm above sill) to preserve bonnet & engine cam-cover clearance.
    const stl = { x: frontAxleX, y: roundVal(455.0 * s), z: roundVal(H * 0.515) };
    const str = { x: frontAxleX, y: roundVal(-455.0 * s), z: roundVal(H * 0.515) };
    const strutBraceItems = buildEscortStrutBraceItems(frontAxleX, unit, escortStrutBrace);

    // Sec 5.11–5.13 Group 4 23¼" Long-Arm 4-Link + 36½" Works Panhard Rod + Sec 6.2 Axle Brace
    // Wheel center is 310 mm above road; sill datum (z=0) is 135 mm above road -> axle centerline = 175 mm above sill
    const axleZ = roundVal(175 * s);
    const effectiveLinkage: EscortRearLinkageType =
      escortRearSpring === 'chapman-irs'
        ? 'leaf-only'
        : escortRearSpring === 'coilover-4link' && escortRearLinkage === 'leaf-only'
          ? '5-link-panhard'
          : escortRearLinkage;
    const rearSpringItems = buildEscortRearSpringItems(
      axleX,
      axleZ,
      W2,
      unit,
      escortRearSpring
    );
    const rearLateralItems = buildEscortRearLinkageItems(
      axleX,
      axleZ,
      unit,
      effectiveLinkage
    );

    const axbL = { x: axleX, y: roundVal(W2 * 0.76), z: axleZ };
    const axbD = { x: axleX, y: 0, z: roundVal(axleZ - 105 * s) }; // Diff dropout below centerline
    const axbR = { x: axleX, y: roundVal(-W2 * 0.76), z: axleZ };

    // Sec 10.2 Boreham Works Sump Guard Tube Cradles (1⅛" sq tube, p.94) straddling WCXM / sump
    const sgCX = roundVal(frontAxleX + 180 * s);
    const sgRX = roundVal(L + 110 * s);
    const sgHalfTop = roundVal(385 * s);
    const sgHalfBot = roundVal(282 * s); // 22.25" bottom width
    const sgRearBot = roundVal(152.4 * s); // 12.0" rear tail width
    const sgZTop = roundVal(105 * s);
    const sgZBot = roundVal(-45 * s);
    const sgcTL = { x: sgCX, y: sgHalfTop, z: sgZTop };
    const sgcBL = { x: sgCX, y: sgHalfBot, z: sgZBot };
    const sgcBR = { x: sgCX, y: -sgHalfBot, z: sgZBot };
    const sgcTR = { x: sgCX, y: -sgHalfTop, z: sgZTop };
    const sgrTL = { x: sgRX, y: roundVal(310 * s), z: sgZTop };
    const sgrBL = { x: sgRX, y: sgRearBot, z: sgZBot };
    const sgrBR = { x: sgRX, y: -sgRearBot, z: sgZBot };
    const sgrTR = { x: sgRX, y: -roundVal(310 * s), z: sgZTop };

    const nodes: CageNode[] = [
      { id: 'ML', label: 'ML', ...ml, note: 'Main hoop floor plinth L (2mm/1/8" plate)' },
      { id: 'MR', label: 'MR', ...mr, note: 'Main hoop floor plinth R (2mm/1/8" plate)' },
      { id: 'TML', label: 'TML', ...tml, note: 'Main rollbar shoulder L' },
      { id: 'TMR', label: 'TMR', ...tmr, note: 'Main rollbar shoulder R' },
      { id: 'HML', label: 'HML', ...hml, note: 'Harness bar node L (Main Hoop 0°–20° below shoulders)' },
      { id: 'HMR', label: 'HMR', ...hmr, note: 'Harness bar node R (Main Hoop 0°–20° below shoulders)' },
      { id: 'DBL_R', label: 'DBL_R', ...dblR, note: 'Door bar rear node L (Main Hoop mid-door)' },
      { id: 'DBR_R', label: 'DBR_R', ...dbrR, note: 'Door bar rear node R (Main Hoop mid-door)' },
      { id: 'MDL', label: 'MDL', ...mdl, note: 'Door bar lower rear L' },
      { id: 'MDR', label: 'MDR', ...mdr, note: 'Door bar lower rear R' },
      { id: 'FL', label: 'FL', ...fl, note: 'Front A-pillar floor plate L' },
      { id: 'FR', label: 'FR', ...fr, note: 'Front A-pillar floor plate R' },
      { id: 'FDL', label: 'FDL', ...fdl, note: 'Door bar front L' },
      { id: 'FDR', label: 'FDR', ...fdr, note: 'Door bar front R' },
      { id: 'ADL', label: 'ADL', ...adl, note: 'Dash & screen-pillar bracket L' },
      { id: 'ADR', label: 'ADR', ...adr, note: 'Dash & screen-pillar bracket R' },
      { id: 'FTL', label: 'FTL', ...ftl, note: 'Screen header corner L' },
      { id: 'FTR', label: 'FTR', ...ftr, note: 'Screen header corner R' },
      { id: 'RL', label: 'RL', ...rl, note: 'Wheel-arch 6"×6" reinf. plate L (Sec 2.3b)' },
      { id: 'RR', label: 'RR', ...rr, note: 'Wheel-arch 6"×6" reinf. plate R (Sec 2.3b)' },
      { id: 'RLD', label: 'RLD', ...rld, note: 'Rear turret crossbar node L (above plate)' },
      { id: 'RRD', label: 'RRD', ...rrd, note: 'Rear turret crossbar & diagonal node R' },
      { id: 'STL', label: 'STL', ...stl, note: "Front strut top L (Ford Sec 44-9 A-A: 910 mm span · 9°15' tilt)" },
      { id: 'STR', label: 'STR', ...str, note: "Front strut top R (Ford Sec 44-9 A-A: 910 mm span · 9°15' tilt)" },
      ...strutBraceItems.nodes,
      ...rearSpringItems.nodes,
      ...rearLateralItems.nodes,
      { id: 'AXB_L', label: 'AXB_L', ...axbL, note: 'Axle casing spring-seat weld L' },
      { id: 'AXB_D', label: 'AXB_D', ...axbD, note: 'Underslung diff brace apex (Sec 6.2)' },
      { id: 'AXB_R', label: 'AXB_R', ...axbR, note: 'Axle casing spring-seat weld R' },
      { id: 'SGC_TL', label: 'SGC_TL', ...sgcTL, note: 'Works guard centre chassis lug L' },
      { id: 'SGC_BL', label: 'SGC_BL', ...sgcBL, note: 'Works guard centre cradle corner L (22¼")' },
      { id: 'SGC_BR', label: 'SGC_BR', ...sgcBR, note: 'Works guard centre cradle corner R' },
      { id: 'SGC_TR', label: 'SGC_TR', ...sgcTR, note: 'Works guard centre chassis lug R' },
      { id: 'SGR_TL', label: 'SGR_TL', ...sgrTL, note: 'Works guard rear chassis lug L' },
      { id: 'SGR_BL', label: 'SGR_BL', ...sgrBL, note: 'Works guard rear cradle corner L (12")' },
      { id: 'SGR_BR', label: 'SGR_BR', ...sgrBR, note: 'Works guard rear cradle corner R' },
      { id: 'SGR_TR', label: 'SGR_TR', ...sgrTR, note: 'Works guard rear chassis lug R' },
    ];

    const tube1InOd = roundVal(25.4 * s);
    const cds12gaWall = roundVal(2.64 * s);
    const axleTubeOd = roundVal(31.75 * s); // 1¼" × 14ga Sec 6.2
    const axleTubeWall = roundVal(2.03 * s);
    const sgSqOd = roundVal(28.58 * s); // 1⅛" Sq Tube Sec 10.2
    const sgSqWall = roundVal(2.03 * s);

    const members: CageMemberSpec[] = [
      {
        id: 'es1',
        code: 'M1',
        name: 'Escort 14-Pt Main Rollbar Hoop',
        role: 'hoop',
        kind: 'bent',
        nodeIds: ['ML', 'TML', 'TMR', 'MR'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        toolingProfileId: primary.toolingProfileId,
        stepOrder: 1,
        stepTitle: 'Stage 1: Fit 14-Point Main Rollbar, Diagonal & Harness Bar',
        tackInstruction:
          'Dry-fit Main Hoop onto 2 mm / 1/8" floor plinth plates (Sec 2.3a) before drilling 3–4 × M8 mounting holes; sleeve & fit removable diagonal.',
        copeStart: false,
        copeEnd: false,
      },
      {
        id: 'es2',
        code: 'M2',
        name: 'Harness Crossbar (w/ Webbing Locator Collars)',
        role: 'harness',
        kind: 'straight',
        nodeIds: ['HML', 'HMR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 1,
        tackInstruction:
          'Weld to Main Hoop uprights 0°–20° (ideal -5° to -15°) below shoulder slots with lateral webbing locator collars; never mount on rear stays.',
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'es3',
        code: 'M3',
        name: 'Main Hoop Diagonal (Sleeved Finis 9052652)',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['TML', 'MR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 1,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'es4',
        code: 'M4',
        name: 'Screen Pillar & Front Leg (Left)',
        role: 'pillar',
        kind: 'bent',
        nodeIds: ['FL', 'ADL', 'FTL', 'TML'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        toolingProfileId: primary.toolingProfileId,
        stepOrder: 2,
        stepTitle: 'Stage 2: Fit Screen Pillars, Roof Diagonal & Door Bars',
        tackInstruction:
          'Bolt screen tags to A-pillars via 1"×2"×3/16" captive nut plates (Sec 2.4); miter front feet flush onto floor plates and add door bars.',
        copeStart: false,
        copeEnd: true,
      },
      {
        id: 'es5',
        code: 'M5',
        name: 'Screen Pillar & Front Leg (Right)',
        role: 'pillar',
        kind: 'bent',
        nodeIds: ['FR', 'ADR', 'FTR', 'TMR'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        toolingProfileId: primary.toolingProfileId,
        stepOrder: 2,
        copeStart: false,
        copeEnd: true,
      },
      {
        id: 'es6',
        code: 'M6',
        name: 'Windshield Header Crossbar',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['FTL', 'FTR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 2,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'es7',
        code: 'M7',
        name: 'Roof Reinforcement Diagonal (Art. 253)',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['FTL', 'TMR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 2,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'es8',
        code: 'M8',
        name: 'Dash Crossbar',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['ADL', 'ADR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 2,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'es9',
        code: 'M9',
        name: 'Door Bar (Left)',
        role: 'door-bar',
        kind: 'straight',
        nodeIds: ['FDL', 'DBL_R'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 2,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'es10',
        code: 'M10',
        name: 'Door Bar (Right)',
        role: 'door-bar',
        kind: 'straight',
        nodeIds: ['FDR', 'DBR_R'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 2,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'es11',
        code: 'M11',
        name: 'Rear Wheel-Arch Leg (Left — Sec 2.3b)',
        role: 'rear-strut',
        kind: 'straight',
        nodeIds: ['TML', 'RL'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 3,
        stepTitle: 'Stage 3: Rear Wheel-Arch Legs, Cross-Brace, Diagonal & Strut Brace',
        tackInstruction:
          'Miter-cut rear legs flush onto 6"×6"×1/8" wheel-arch reinforcing plates; cope turret crossbar & rear diagonal onto legs above plates; shim Front Strut Brace at zero preload.',
        copeStart: true,
        copeEnd: false,
      },
      {
        id: 'es12',
        code: 'M12',
        name: 'Rear Wheel-Arch Leg (Right — Sec 2.3b)',
        role: 'rear-strut',
        kind: 'straight',
        nodeIds: ['TMR', 'RR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 3,
        copeStart: true,
        copeEnd: false,
      },
      {
        id: 'es13',
        code: 'M13',
        name: 'Rear Turret Tie Crossbar',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['RLD', 'RRD'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 3,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'es14',
        code: 'M14',
        name: 'Rear Bay Diagonal Cross',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['TML', 'RRD'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 3,
        copeStart: true,
        copeEnd: true,
      },
      ...strutBraceItems.members,
      ...rearSpringItems.members,
      ...rearLateralItems.members,
      {
        id: 'es21',
        code: 'AX1',
        name: 'Rear Axle Underslung Brace (1¼"×14ga — Sec 6.2)',
        role: 'suspension',
        kind: 'bent',
        nodeIds: ['AXB_L', 'AXB_D', 'AXB_R'],
        outerDiameter: axleTubeOd,
        wallThickness: axleTubeWall,
        materialId: 'cds-e355',
        clr: roundVal(axleTubeOd * 2.5),
        stepOrder: 4,
        copeStart: false,
        copeEnd: false,
      },
      {
        id: 'es22',
        code: 'SG1',
        name: 'Works Guard Centre Cradle (1⅛" Sq, 22¼" — Sec 10.2)',
        role: 'chassis-rail',
        shape: 'square',
        kind: 'bent',
        nodeIds: ['SGC_TL', 'SGC_BL', 'SGC_BR', 'SGC_TR'],
        outerDiameter: sgSqOd,
        wallThickness: sgSqWall,
        materialId: 'mild-steel-a36',
        clr: roundVal(sgSqOd * 2.5),
        stepOrder: 4,
        copeStart: false,
        copeEnd: false,
      },
      {
        id: 'es23',
        code: 'SG2',
        name: 'Works Guard Rear Cradle (1⅛" Sq, 12" Tail — Sec 10.2)',
        role: 'chassis-rail',
        shape: 'square',
        kind: 'bent',
        nodeIds: ['SGR_TL', 'SGR_BL', 'SGR_BR', 'SGR_TR'],
        outerDiameter: sgSqOd,
        wallThickness: sgSqWall,
        materialId: 'mild-steel-a36',
        clr: roundVal(sgSqOd * 2.5),
        stepOrder: 4,
        copeStart: false,
        copeEnd: false,
      },
    ];

    return {
      nodes,
      members,
      ruleStandard: 'fia-appj',
      projectName: 'Ford Escort Mk1/Mk2 Group 4 Rally Prep',
    };
  }

  if (templateId === 'peugeot-205-pts') {
    // Peugeot 205 GTI / Rallye — Peugeot Talbot Sport (PTS) Group A Build Manual / Form A-5213
    const ml = { x: 0, y: roundVal(W2), z: 0 };
    const mr = { x: 0, y: roundVal(-W2), z: 0 };
    const tml = { x: roundVal(-45 * s), y: roundVal(RW2), z: roundVal(H) };
    const tmr = { x: roundVal(-45 * s), y: roundVal(-RW2), z: roundVal(H) };
    const hFrac = HH / Math.max(1, H);
    const hml = lerpPt(ml, tml, hFrac);
    const hmr = lerpPt(mr, tmr, hFrac);
    const mdl = lerpPt(ml, tml, 0.14);
    const mdr = lerpPt(mr, tmr, 0.14);

    const fl = { x: roundVal(L), y: roundVal(W2 * 0.95), z: 0 };
    const fr = { x: roundVal(L), y: roundVal(-W2 * 0.95), z: 0 };
    const ftl = { x: roundVal(aTopX), y: roundVal(RW2 * 0.94), z: roundVal(H * 0.96) };
    const ftr = { x: roundVal(aTopX), y: roundVal(-RW2 * 0.94), z: roundVal(H * 0.96) };
    const adl = {
      x: roundVal(L - 44 * s),
      y: roundVal(W2 * 0.94),
      z: roundVal(H * 0.54),
    };
    const adr = { x: adl.x, y: -adl.y, z: adl.z };
    const fdl = lerpPt(fl, adl, 0.48);
    const fdr = lerpPt(fr, adr, 0.48);
    const rgl = lerpPt(ftl, tml, 0.28);
    const rgr = lerpPt(ftr, tmr, 0.28);

    const rl = { x: roundVal(-RL), y: roundVal(W2 * 0.84), z: roundVal(H * 0.24) };
    const rr = { x: roundVal(-RL), y: roundVal(-W2 * 0.84), z: roundVal(H * 0.24) };
    const rld = lerpPt(tml, rl, 0.85);
    const rrd = lerpPt(tmr, rr, 0.85);

    // PTS Front Engine Bay: Upper Strut Tower Brace (seated below 575 mm 205 bonnet), Lower Wishbone Anti-Dive Brace, Sump Guard Transverse Bar
    const stl = { x: roundVal(L + FL * 0.58), y: roundVal(W2 * 0.76), z: roundVal(H * 0.455) };
    const str = { x: roundVal(L + FL * 0.58), y: roundVal(-W2 * 0.76), z: roundVal(H * 0.455) };
    const sbl = { x: roundVal(L + FL * 0.56), y: roundVal(W2 * 0.62), z: roundVal(65 * s) };
    const sbr = { x: roundVal(L + FL * 0.56), y: roundVal(-W2 * 0.62), z: roundVal(65 * s) };
    const sgfL = { x: roundVal(L + FL * 0.78), y: roundVal(W2 * 0.56), z: roundVal(35 * s) };
    const sgfR = { x: roundVal(L + FL * 0.78), y: roundVal(-W2 * 0.56), z: roundVal(35 * s) };

    const nodes: CageNode[] = [
      { id: 'ML', label: 'ML', ...ml, note: 'Main hoop sill plinth L (120 cm² × 3 mm)' },
      { id: 'MR', label: 'MR', ...mr, note: 'Main hoop sill plinth R (120 cm² × 3 mm)' },
      { id: 'TML', label: 'TML', ...tml, note: 'Main rollbar shoulder L' },
      { id: 'TMR', label: 'TMR', ...tmr, note: 'Main rollbar shoulder R' },
      { id: 'HML', label: 'HML', ...hml, note: 'Harness / upper door X-bar node L' },
      { id: 'HMR', label: 'HMR', ...hmr, note: 'Harness / upper door X-bar node R' },
      { id: 'MDL', label: 'MDL', ...mdl, note: 'Lower door X-bar rear node L' },
      { id: 'MDR', label: 'MDR', ...mdr, note: 'Lower door X-bar rear node R' },
      { id: 'FL', label: 'FL', ...fl, note: 'A-pillar footplate L' },
      { id: 'FR', label: 'FR', ...fr, note: 'A-pillar footplate R' },
      { id: 'FDL', label: 'FDL', ...fdl, note: 'A-pillar strut & door X-bar node L' },
      { id: 'FDR', label: 'FDR', ...fdr, note: 'A-pillar strut & door X-bar node R' },
      { id: 'ADL', label: 'ADL', ...adl, note: 'Dash crossbar corner L' },
      { id: 'ADR', label: 'ADR', ...adr, note: 'Dash crossbar corner R' },
      { id: 'FTL', label: 'FTL', ...ftl, note: 'Screen header corner L' },
      { id: 'FTR', label: 'FTR', ...ftr, note: 'Screen header corner R' },
      { id: 'RGL', label: 'RGL', ...rgl, note: 'Art. 253.8.2.6 windscreen strut roof node L' },
      { id: 'RGR', label: 'RGR', ...rgr, note: 'Art. 253.8.2.6 windscreen strut roof node R' },
      { id: 'RL', label: 'RL', ...rl, note: 'Rear hatch wheel-arch plate L' },
      { id: 'RR', label: 'RR', ...rr, note: 'Rear hatch wheel-arch plate R' },
      { id: 'RLD', label: 'RLD', ...rld, note: 'Rear crossbar junction L (above arch plate)' },
      { id: 'RRD', label: 'RRD', ...rrd, note: 'Rear crossbar & diagonal junction R' },
      { id: 'STL', label: 'STL', ...stl, note: 'PTS McPherson strut top L' },
      { id: 'STR', label: 'STR', ...str, note: 'PTS McPherson strut top R' },
      { id: 'SBL', label: 'SBL', ...sbl, note: 'Front subframe lower wishbone tie L' },
      { id: 'SBR', label: 'SBR', ...sbr, note: 'Front subframe lower wishbone tie R' },
      { id: 'SGF_L', label: 'SGF_L', ...sgfL, note: 'PTS 38 mm sump guard front lug L' },
      { id: 'SGF_R', label: 'SGF_R', ...sgfR, note: 'PTS 38 mm sump guard front lug R' },
    ];

    const strutOd = roundVal(38.1 * s);
    const strutWall = roundVal(2.0 * s);
    const tieOd = roundVal(31.75 * s);
    const guardBarOd = roundVal(38.0 * s);
    const guardBarWall = roundVal(2.5 * s);

    const members: CageMemberSpec[] = [
      {
        id: 'p205-1',
        code: 'M1',
        name: 'PTS 45×2.5 mm Main Rollbar Hoop',
        role: 'hoop',
        kind: 'bent',
        nodeIds: ['ML', 'TML', 'TMR', 'MR'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        toolingProfileId: primary.toolingProfileId,
        stepOrder: 1,
        stepTitle: 'Stage 1: Bend & Tack Main Rollbar, Harness Bar & Diagonal',
        tackInstruction:
          'Weld 120 cm² × 3 mm FIA sill plinth boxes at B-pillars; plumb Main Hoop and tack diagonal + harness bar evenly.',
        copeStart: false,
        copeEnd: false,
      },
      {
        id: 'p205-2',
        code: 'M2',
        name: 'Harness Crossbar',
        role: 'harness',
        kind: 'straight',
        nodeIds: ['HML', 'HMR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 1,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'p205-3',
        code: 'M3',
        name: 'Main Hoop Diagonal (Art. 253.8.2.1)',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['TML', 'MR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 1,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'p205-4',
        code: 'M4',
        name: 'Front Lateral Rollbar (Left)',
        role: 'pillar',
        kind: 'bent',
        nodeIds: ['FL', 'ADL', 'FTL', 'TML'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        toolingProfileId: primary.toolingProfileId,
        stepOrder: 2,
        stepTitle: 'Stage 2: Fit Lateral Front Legs, Roof Diagonal & Dash Bar',
        tackInstruction:
          'Hug A-pillar inner skin tight to roof lining; miter front feet onto floor plinths and lock header + roof diagonal.',
        copeStart: false,
        copeEnd: true,
      },
      {
        id: 'p205-5',
        code: 'M5',
        name: 'Front Lateral Rollbar (Right)',
        role: 'pillar',
        kind: 'bent',
        nodeIds: ['FR', 'ADR', 'FTR', 'TMR'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        toolingProfileId: primary.toolingProfileId,
        stepOrder: 2,
        copeStart: false,
        copeEnd: true,
      },
      {
        id: 'p205-6',
        code: 'M6',
        name: 'Windshield Header Crossbar',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['FTL', 'FTR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 2,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'p205-7',
        code: 'M7',
        name: 'Roof Reinforcement Diagonal (Art. 253.8.2.2)',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['FTL', 'TMR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 2,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'p205-8',
        code: 'M8',
        name: 'Dash Crossbar',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['ADL', 'ADR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 2,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'p205-9',
        code: 'M9',
        name: 'Rear Hatch Backstay (Left — ≥35°)',
        role: 'rear-strut',
        kind: 'straight',
        nodeIds: ['TML', 'RL'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 3,
        stepTitle: 'Stage 3: Rear Hatch Backstays, Cross-Brace & Windscreen Struts',
        tackInstruction:
          'Miter rear backstays flush onto 120 cm² wheel-arch plates above rear torsion beam mounts; fit Art. 253.8.2.6 A-pillar struts.',
        copeStart: true,
        copeEnd: false,
      },
      {
        id: 'p205-10',
        code: 'M10',
        name: 'Rear Hatch Backstay (Right — ≥35°)',
        role: 'rear-strut',
        kind: 'straight',
        nodeIds: ['TMR', 'RR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 3,
        copeStart: true,
        copeEnd: false,
      },
      {
        id: 'p205-11',
        code: 'M11',
        name: 'Rear Arch Tie Crossbar',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['RLD', 'RRD'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 3,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'p205-12',
        code: 'M12',
        name: 'Rear Bay Diagonal Brace',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['TML', 'RRD'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 3,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'p205-g1',
        code: 'G1',
        name: 'A-Pillar Windscreen Strut L (Art. 253.8.2.6)',
        role: 'gusset',
        kind: 'straight',
        nodeIds: ['FDL', 'RGL'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 3,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'p205-g2',
        code: 'G2',
        name: 'A-Pillar Windscreen Strut R (Art. 253.8.2.6)',
        role: 'gusset',
        kind: 'straight',
        nodeIds: ['FDR', 'RGR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 3,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'p205-13',
        code: 'M13',
        name: 'PTS Crossed Door Bar Upper L',
        role: 'door-bar',
        kind: 'straight',
        nodeIds: ['FDL', 'HML'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 4,
        stepTitle: 'Stage 4: Door X-Bars, Strut Braces & PTS Sump Guard Bar',
        tackInstruction:
          'Install Drawing 253-9 crossed door bars; torque Group A upper strut brace and weld 38 mm front sump guard bar across lower frame legs.',
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'p205-14',
        code: 'M14',
        name: 'PTS Crossed Door Bar Lower L',
        role: 'door-bar',
        kind: 'straight',
        nodeIds: ['ADL', 'MDL'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 4,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'p205-15',
        code: 'M15',
        name: 'PTS Crossed Door Bar Upper R',
        role: 'door-bar',
        kind: 'straight',
        nodeIds: ['FDR', 'HMR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 4,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'p205-16',
        code: 'M16',
        name: 'PTS Crossed Door Bar Lower R',
        role: 'door-bar',
        kind: 'straight',
        nodeIds: ['ADR', 'MDR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 4,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'p205-sb1',
        code: 'SB1',
        name: 'Group A Front Upper Strut Tower Brace (38.1×2.0 CDS)',
        role: 'suspension',
        kind: 'straight',
        nodeIds: ['STL', 'STR'],
        outerDiameter: strutOd,
        wallThickness: strutWall,
        materialId: 'cds-e355',
        clr: roundVal(strutOd * 3),
        stepOrder: 4,
        copeStart: false,
        copeEnd: false,
      },
      {
        id: 'p205-sb2',
        code: 'SB2',
        name: 'PTS Lower Subframe Wishbone Brace (31.8×2.0 CDS)',
        role: 'suspension',
        kind: 'straight',
        nodeIds: ['SBL', 'SBR'],
        outerDiameter: tieOd,
        wallThickness: strutWall,
        materialId: 'cds-e355',
        clr: roundVal(tieOd * 3),
        stepOrder: 4,
        copeStart: false,
        copeEnd: false,
      },
      {
        id: 'p205-sg1',
        code: 'SG1',
        name: 'PTS Front Sump Guard Transverse Bar (38×2.5 CDS)',
        role: 'chassis-rail',
        kind: 'straight',
        nodeIds: ['SGF_L', 'SGF_R'],
        outerDiameter: guardBarOd,
        wallThickness: guardBarWall,
        materialId: 'cds-e355',
        clr: roundVal(guardBarOd * 3),
        stepOrder: 4,
        copeStart: false,
        copeEnd: false,
      },
    ];

    return {
      nodes,
      members,
      ruleStandard: 'fia-appj',
      projectName: 'Peugeot 205 GTI/Rallye PTS Group A',
    };
  }

  if (templateId === 'spec-miata') {
    // Spec Miata NA / NB — SCCA GCR §9.4 / NASA CCR §15.6 (1.500" × 0.095" DOM)
    const ml = { x: 0, y: roundVal(W2), z: 0 };
    const mr = { x: 0, y: roundVal(-W2), z: 0 };
    const tml = { x: roundVal(-42 * s), y: roundVal(RW2), z: roundVal(H) };
    const tmr = { x: roundVal(-42 * s), y: roundVal(-RW2), z: roundVal(H) };
    const hFrac = HH / Math.max(1, H);
    const hml = lerpPt(ml, tml, hFrac);
    const hmr = lerpPt(mr, tmr, hFrac);
    const mdl = lerpPt(ml, tml, 0.14);
    const mdr = lerpPt(mr, tmr, 0.14);

    const fl = { x: roundVal(L), y: roundVal(W2 * 0.96), z: 0 };
    const fr = { x: roundVal(L), y: roundVal(-W2 * 0.96), z: 0 };
    const ftl = { x: roundVal(aTopX), y: roundVal(RW2 * 0.93), z: roundVal(H * 0.96) };
    const ftr = { x: roundVal(aTopX), y: roundVal(-RW2 * 0.93), z: roundVal(H * 0.96) };
    const adl = lerpPt(fl, ftl, 0.54);
    const adr = lerpPt(fr, ftr, 0.54);

    const fdl = lerpPt(fl, ftl, 0.43);
    const fdr = lerpPt(fr, ftr, 0.43);
    const fdlB = lerpPt(fl, ftl, 0.21);
    const fdrB = lerpPt(fr, ftr, 0.21);

    // Outward-bowed NASCAR door bar corners (+95 mm outward into gutted NA/NB door skin)
    const bulgeY = roundVal(95 * s);
    const bulgeLowY = roundVal(88 * s);
    const dblF = { ...lerpPt(fdl, hml, 0.22), y: roundVal(W2 + bulgeY) };
    const dblR = { ...lerpPt(fdl, hml, 0.78), y: roundVal(W2 + bulgeY) };
    const dbrF = { ...lerpPt(fdr, hmr, 0.22), y: roundVal(-(W2 + bulgeY)) };
    const dbrR = { ...lerpPt(fdr, hmr, 0.78), y: roundVal(-(W2 + bulgeY)) };
    const dblC = lerpPt(dblF, dblR, 0.5);
    const dbrC = lerpPt(dbrF, dbrR, 0.5);

    const dblbF = { ...lerpPt(fdlB, mdl, 0.22), y: roundVal(W2 + bulgeLowY) };
    const dblbR = { ...lerpPt(fdlB, mdl, 0.78), y: roundVal(W2 + bulgeLowY) };
    const dbrbF = { ...lerpPt(fdrB, mdr, 0.22), y: roundVal(-(W2 + bulgeLowY)) };
    const dbrbR = { ...lerpPt(fdrB, mdr, 0.78), y: roundVal(-(W2 + bulgeLowY)) };
    const dblbC = lerpPt(dblbF, dblbR, 0.5);
    const dbrbC = lerpPt(dbrbF, dbrbR, 0.5);

    const rl = { x: roundVal(-RL), y: roundVal(W2 * 0.84), z: roundVal(H * 0.25) };
    const rr = { x: roundVal(-RL), y: roundVal(-W2 * 0.84), z: roundVal(H * 0.25) };
    const rld = lerpPt(tml, rl, 0.85);
    const rrd = lerpPt(tmr, rr, 0.85);

    const nodes: CageNode[] = [
      { id: 'ML', label: 'ML', ...ml, note: 'Main hoop sill plinth L (6"×6"×.080")' },
      { id: 'MR', label: 'MR', ...mr, note: 'Main hoop sill plinth R (6"×6"×.080")' },
      { id: 'TML', label: 'TML', ...tml, note: 'Main hoop hardtop shoulder L' },
      { id: 'TMR', label: 'TMR', ...tmr, note: 'Main hoop hardtop shoulder R' },
      { id: 'HML', label: 'HML', ...hml, note: 'Harness & upper NASCAR bar rear L' },
      { id: 'HMR', label: 'HMR', ...hmr, note: 'Harness & upper NASCAR bar rear R' },
      { id: 'MDL', label: 'MDL', ...mdl, note: 'Lower NASCAR door bar rear L' },
      { id: 'MDR', label: 'MDR', ...mdr, note: 'Lower NASCAR door bar rear R' },
      { id: 'FL', label: 'FL', ...fl, note: 'Front firewall footplate L' },
      { id: 'FR', label: 'FR', ...fr, note: 'Front firewall footplate R' },
      { id: 'ADL', label: 'ADL', ...adl, note: 'Dash crossbar node L' },
      { id: 'ADR', label: 'ADR', ...adr, note: 'Dash crossbar node R' },
      { id: 'FTL', label: 'FTL', ...ftl, note: 'Roof halo corner L' },
      { id: 'FTR', label: 'FTR', ...ftr, note: 'Roof halo corner R' },
      { id: 'FDL', label: 'FDL', ...fdl, note: 'Upper NASCAR bar A-pillar node L' },
      { id: 'FDR', label: 'FDR', ...fdr, note: 'Upper NASCAR bar A-pillar node R' },
      { id: 'FDL_B', label: 'FDL_B', ...fdlB, note: 'Lower NASCAR bar A-pillar node L' },
      { id: 'FDR_B', label: 'FDR_B', ...fdrB, note: 'Lower NASCAR bar A-pillar node R' },
      { id: 'DBL_F', label: 'DBL_F', ...dblF, note: 'Driver NASCAR bar fwd bend apex' },
      { id: 'DBL_R', label: 'DBL_R', ...dblR, note: 'Driver NASCAR bar aft bend apex' },
      { id: 'DBR_F', label: 'DBR_F', ...dbrF, note: 'Passenger NASCAR bar fwd bend apex' },
      { id: 'DBR_R', label: 'DBR_R', ...dbrR, note: 'Passenger NASCAR bar aft bend apex' },
      { id: 'DBLB_F', label: 'DBLB_F', ...dblbF, note: 'Driver lower NASCAR fwd bend' },
      { id: 'DBLB_R', label: 'DBLB_R', ...dblbR, note: 'Driver lower NASCAR aft bend' },
      { id: 'DBRB_F', label: 'DBRB_F', ...dbrbF, note: 'Passenger lower NASCAR fwd bend' },
      { id: 'DBRB_R', label: 'DBRB_R', ...dbrbR, note: 'Passenger lower NASCAR aft bend' },
      { id: 'DBL_C', label: 'DBL_C', ...dblC, note: 'Driver NASCAR vertical tie top' },
      { id: 'DBLB_C', label: 'DBLB_C', ...dblbC, note: 'Driver NASCAR vertical tie bottom' },
      { id: 'DBR_C', label: 'DBR_C', ...dbrC, note: 'Passenger NASCAR vertical tie top' },
      { id: 'DBRB_C', label: 'DBRB_C', ...dbrbC, note: 'Passenger NASCAR vertical tie bottom' },
      { id: 'RL', label: 'RL', ...rl, note: 'Package-shelf rear deck plate L' },
      { id: 'RR', label: 'RR', ...rr, note: 'Package-shelf rear deck plate R' },
      { id: 'RLD', label: 'RLD', ...rld, note: 'Rear deck crossbar node L' },
      { id: 'RRD', label: 'RRD', ...rrd, note: 'Rear deck crossbar node R' },
    ];

    const members: CageMemberSpec[] = [
      {
        id: 'sm1',
        code: 'M1',
        name: 'Main Roll Hoop (1.50"×0.095" DOM)',
        role: 'hoop',
        kind: 'bent',
        nodeIds: ['ML', 'TML', 'TMR', 'MR'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        toolingProfileId: primary.toolingProfileId,
        stepOrder: 1,
        stepTitle: 'Stage 1: Bend & Tack Main Hoop Tight Inside Hardtop',
        tackInstruction:
          'Test-fit hardtop clearance (min 10 mm air gap); clamp Main Hoop onto 6"×6" sill plinth plates before tacking.',
        copeStart: false,
        copeEnd: false,
      },
      {
        id: 'sm2',
        code: 'M2',
        name: 'Shoulder Harness Crossbar',
        role: 'harness',
        kind: 'straight',
        nodeIds: ['HML', 'HMR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 2,
        stepTitle: 'Stage 2: Tack Harness Bar & Main Hoop Diagonal',
        tackInstruction:
          'Locate harness bar cleanly for 0°–20° seat shoulder belt angle and balance tacks across Main Hoop diagonal.',
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'sm3',
        code: 'M3',
        name: 'Main Hoop Diagonal',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['TML', 'MR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 2,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'sm4',
        code: 'M4',
        name: 'Front Roof Halo',
        role: 'hoop',
        kind: 'bent',
        nodeIds: ['TML', 'FTL', 'FTR', 'TMR'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        toolingProfileId: primary.toolingProfileId,
        stepOrder: 3,
        stepTitle: 'Stage 3: Fit Front Roof Halo, A-Pillars, Dash & Roof Brace',
        tackInstruction:
          'Tuck Halo tight to windshield header; drop-weld top roof seams before locking A-pillars & dash bar.',
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'sm5',
        code: 'M5',
        name: 'A-Pillar Downbar (Left)',
        role: 'pillar',
        kind: 'straight',
        nodeIds: ['FL', 'FTL'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        stepOrder: 3,
        copeStart: false,
        copeEnd: true,
      },
      {
        id: 'sm6',
        code: 'M6',
        name: 'A-Pillar Downbar (Right)',
        role: 'pillar',
        kind: 'straight',
        nodeIds: ['FR', 'FTR'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        stepOrder: 3,
        copeStart: false,
        copeEnd: true,
      },
      {
        id: 'sm7',
        code: 'M7',
        name: 'Dash Crossbar',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['ADL', 'ADR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 3,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'sm8',
        code: 'M8',
        name: 'Roof Reinforcement Diagonal',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['TML', 'FTR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 3,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'sm9',
        code: 'M9',
        name: 'Rear Package-Shelf Backstay (Left)',
        role: 'rear-strut',
        kind: 'straight',
        nodeIds: ['TML', 'RL'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 4,
        stepTitle: 'Stage 4: Rear Package-Shelf Backstays & Cross-Brace',
        tackInstruction:
          'Miter rear stays flush onto NA/NB package-shelf plates clear of fuel filler hose; lock rear crossbar.',
        copeStart: true,
        copeEnd: false,
      },
      {
        id: 'sm10',
        code: 'M10',
        name: 'Rear Package-Shelf Backstay (Right)',
        role: 'rear-strut',
        kind: 'straight',
        nodeIds: ['TMR', 'RR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 4,
        copeStart: true,
        copeEnd: false,
      },
      {
        id: 'sm11',
        code: 'M11',
        name: 'Rear Shelf Crossbar',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['RLD', 'RRD'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 4,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'sm12',
        code: 'D1',
        name: 'Driver Upper Bowed NASCAR Door Bar',
        role: 'door-bar',
        kind: 'bent',
        nodeIds: ['FDL', 'DBL_F', 'DBL_R', 'HML'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        toolingProfileId: secondary.toolingProfileId,
        stepOrder: 5,
        stepTitle: 'Stage 5: Fit Bowed NASCAR Door Bars & Vertical Tie Struts',
        tackInstruction:
          'Check gutted door skin closure over bowed NASCAR bars; cope vertical tie struts between upper & lower bars and final-weld.',
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'sm13',
        code: 'D2',
        name: 'Driver Lower Bowed NASCAR Door Bar',
        role: 'door-bar',
        kind: 'bent',
        nodeIds: ['FDL_B', 'DBLB_F', 'DBLB_R', 'MDL'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        toolingProfileId: secondary.toolingProfileId,
        stepOrder: 5,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'sm14',
        code: 'D3',
        name: 'Passenger Upper Bowed NASCAR Door Bar',
        role: 'door-bar',
        kind: 'bent',
        nodeIds: ['FDR', 'DBR_F', 'DBR_R', 'HMR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        toolingProfileId: secondary.toolingProfileId,
        stepOrder: 5,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'sm15',
        code: 'D4',
        name: 'Passenger Lower Bowed NASCAR Door Bar',
        role: 'door-bar',
        kind: 'bent',
        nodeIds: ['FDR_B', 'DBRB_F', 'DBRB_R', 'MDR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        toolingProfileId: secondary.toolingProfileId,
        stepOrder: 5,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'sm16',
        code: 'DT1',
        name: 'Driver NASCAR Vertical Tie Strut',
        role: 'door-bar',
        kind: 'straight',
        nodeIds: ['DBL_C', 'DBLB_C'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 6,
        stepTitle: 'Stage 6: Lock NASCAR Door Bar Vertical Ties',
        tackInstruction:
          'Square vertical tie struts across center spans of upper & lower NASCAR door bars and complete 360° root welds.',
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'sm17',
        code: 'DT2',
        name: 'Passenger NASCAR Vertical Tie Strut',
        role: 'door-bar',
        kind: 'straight',
        nodeIds: ['DBR_C', 'DBRB_C'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 6,
        copeStart: true,
        copeEnd: true,
      },
    ];

    return {
      nodes,
      members,
      ruleStandard: 'scca',
      projectName: 'Spec Miata (NA/NB) SCCA / NASA Rollcage',
    };
  }

  if (templateId === 'haynes-roadster') {
    // Haynes Roadster (Chris Gibbs — "Build Your Own Sports Car: On a Budget")
    const activeKit = kitSpec ?? createDefaultHaynesKitSpec(unit);
    const hw = roundVal(W2);
    const fw = roundVal(W2 * 0.49);
    const rw = roundVal(W2 * 0.90);
    const tubH = roundVal(Math.min(H * 0.65, Math.max(dims.harnessHeight, 250 * s)));
    const rollH = roundVal(Math.max(tubH + 260 * s, H));
    const tunHW = roundVal(115 * s); // 230 mm Sierra Type-9 tunnel width
    const tunH = roundVal(tubH * 0.70);
    const noseUpperH = roundVal(tubH * 0.85);
    const scuttlePeakZ = roundVal(tubH + 135 * s);

    const rbl = { x: roundVal(-RL), y: rw, z: 0 };
    const rbr = { x: roundVal(-RL), y: -rw, z: 0 };
    const mbl = { x: 0, y: hw, z: 0 };
    const mbr = { x: 0, y: -hw, z: 0 };
    const sbl = { x: roundVal(L), y: hw, z: 0 };
    const sbr = { x: roundVal(L), y: -hw, z: 0 };
    const fbl = { x: roundVal(L + FL), y: fw, z: 0 };
    const fbr = { x: roundVal(L + FL), y: -fw, z: 0 };

    const rul = { x: roundVal(-RL), y: rw, z: tubH };
    const rur = { x: roundVal(-RL), y: -rw, z: tubH };
    const mul = { x: 0, y: hw, z: tubH };
    const mur = { x: 0, y: -hw, z: tubH };
    const sul = { x: roundVal(L), y: hw, z: tubH };
    const sur = { x: roundVal(L), y: -hw, z: tubH };
    const ful = { x: roundVal(L + FL), y: fw, z: noseUpperH };
    const fur = { x: roundVal(L + FL), y: -fw, z: noseUpperH };

    const ebl = lerpPt(sbl, fbl, 0.62);
    const ebr = lerpPt(sbr, fbr, 0.62);
    const eul = lerpPt(sul, ful, 0.62);
    const eur = lerpPt(sur, fur, 0.62);

    // Front wishbone inner pickup brackets
    const flwF = lerpPt(sbl, fbl, 0.91);
    const flwR = lerpPt(sbl, fbl, 0.56);
    const frwF = lerpPt(sbr, fbr, 0.91);
    const frwR = lerpPt(sbr, fbr, 0.56);
    const fuwF = lerpPt(sul, ful, 0.89);
    const fuwR = lerpPt(sul, ful, 0.58);
    const fuwrF = lerpPt(sur, fur, 0.89);
    const fuwrR = lerpPt(sur, fur, 0.58);

    const frontAxleX = roundVal(L + FL * 0.82);
    const ft2 = roundVal(activeKit.frontTrack * 0.5);
    const flBj = {
      x: frontAxleX,
      y: roundVal(Math.max(hw * 0.65, ft2 - 122 * s)),
      z: roundVal(28 * s),
    };
    const frBj = { x: flBj.x, y: -flBj.y, z: flBj.z };
    const fulBj = {
      x: roundVal(frontAxleX - 18 * s),
      y: roundVal(Math.max(hw * 0.6, ft2 - 144 * s)),
      z: roundVal(tubH * 0.72),
    };
    const furBj = { x: fulBj.x, y: -fulBj.y, z: fulBj.z };

    // Haynes Sierra 7" IRS Diff Cradle & Double-Wishbone Pickups
    const rearAxleX = roundVal(-RL * 0.44);
    const rt2 = roundVal(activeKit.rearTrack * 0.5);
    const rearHubY = roundVal(Math.max(hw * 0.72, rt2 - 115 * s));
    const diffY = roundVal(140 * s);
    const diffBL = { x: roundVal(-RL * 0.64), y: diffY, z: 0 };
    const diffBR = { x: roundVal(-RL * 0.64), y: -diffY, z: 0 };
    const diffUL = { x: roundVal(-RL * 0.64), y: diffY, z: tubH };
    const diffUR = { x: roundVal(-RL * 0.64), y: -diffY, z: tubH };
    const diffFL = { x: roundVal(-RL * 0.16), y: diffY, z: 0 };
    const diffFR = { x: roundVal(-RL * 0.16), y: -diffY, z: 0 };
    const diffFUL = { x: roundVal(-RL * 0.16), y: diffY, z: tubH };
    const diffFUR = { x: roundVal(-RL * 0.16), y: -diffY, z: tubH };

    const r4LF = lerpPt(rbl, mbl, 0.84);
    const r4LR = lerpPt(rbl, mbl, 0.22);
    const r4RF = lerpPt(rbr, mbr, 0.84);
    const r4RR = lerpPt(rbr, mbr, 0.22);
    const r4ULF = lerpPt(rul, mul, 0.84);
    const r4ULR = lerpPt(rul, mul, 0.22);
    const r4URF = lerpPt(rur, mur, 0.84);
    const r4URR = lerpPt(rur, mur, 0.22);
    const rhLL = { x: rearAxleX, y: rearHubY, z: roundVal(65 * s) };
    const rhLR = { x: rearAxleX, y: -rearHubY, z: roundVal(65 * s) };
    const rhUL = { x: rearAxleX, y: roundVal(rearHubY - 22 * s), z: roundVal(tubH * 0.72) };
    const rhUR = { x: rearAxleX, y: -roundVal(rearHubY - 22 * s), z: roundVal(tubH * 0.72) };

    const tml = { x: roundVal(-28 * s), y: roundVal(RW2), z: rollH };
    const tmr = { x: roundVal(-28 * s), y: roundVal(-RW2), z: rollH };
    const hml = lerpPt(mul, tml, 0.28);
    const hmr = lerpPt(mur, tmr, 0.28);
    const scul = { x: roundVal(L), y: roundVal(hw * 0.72), z: scuttlePeakZ };
    const scur = { x: roundVal(L), y: roundVal(-hw * 0.72), z: scuttlePeakZ };

    const tblR = { x: 0, y: tunHW, z: 0 };
    const tbrR = { x: 0, y: -tunHW, z: 0 };
    const tblF = { x: roundVal(L), y: tunHW, z: 0 };
    const tbrF = { x: roundVal(L), y: -tunHW, z: 0 };
    const tulR = { x: 0, y: tunHW, z: tunH };
    const turR = { x: 0, y: -tunHW, z: tunH };
    const tulF = { x: roundVal(L), y: tunHW, z: tunH };
    const turF = { x: roundVal(L), y: -tunHW, z: tunH };

    const nodes: CageNode[] = [
      { id: 'RBL', label: 'RBL', ...rbl, note: 'Rear tail lower L' },
      { id: 'RBR', label: 'RBR', ...rbr, note: 'Rear tail lower R' },
      { id: 'MBL', label: 'MBL', ...mbl, note: 'Rear bulkhead lower L' },
      { id: 'MBR', label: 'MBR', ...mbr, note: 'Rear bulkhead lower R' },
      { id: 'SBL', label: 'SBL', ...sbl, note: 'Scuttle bulkhead lower L' },
      { id: 'SBR', label: 'SBR', ...sbr, note: 'Scuttle bulkhead lower R' },
      { id: 'EBL', label: 'EBL', ...ebl, note: 'Front shock bay lower L' },
      { id: 'EBR', label: 'EBR', ...ebr, note: 'Front shock bay lower R' },
      { id: 'FBL', label: 'FBL', ...fbl, note: 'Nose lower corner L' },
      { id: 'FBR', label: 'FBR', ...fbr, note: 'Nose lower corner R' },
      { id: 'RUL', label: 'RUL', ...rul, note: 'Rear tail upper L' },
      { id: 'RUR', label: 'RUR', ...rur, note: 'Rear tail upper R' },
      { id: 'MUL', label: 'MUL', ...mul, note: 'Rear bulkhead upper L' },
      { id: 'MUR', label: 'MUR', ...mur, note: 'Rear bulkhead upper R' },
      { id: 'SUL', label: 'SUL', ...sul, note: 'Scuttle upper L' },
      { id: 'SUR', label: 'SUR', ...sur, note: 'Scuttle upper R' },
      { id: 'EUL', label: 'EUL', ...eul, note: 'Front shock bay upper L' },
      { id: 'EUR', label: 'EUR', ...eur, note: 'Front shock bay upper R' },
      { id: 'FUL', label: 'FUL', ...ful, note: 'Nose upper corner L' },
      { id: 'FUR', label: 'FUR', ...fur, note: 'Nose upper corner R' },
      { id: 'SCUL', label: 'SCUL', ...scul, note: 'Scuttle hoop shoulder L' },
      { id: 'SCUR', label: 'SCUR', ...scur, note: 'Scuttle hoop shoulder R' },
      { id: 'TML', label: 'TML', ...tml, note: 'Main rollbar top L' },
      { id: 'TMR', label: 'TMR', ...tmr, note: 'Main rollbar top R' },
      { id: 'HML', label: 'HML', ...hml, note: 'Harness bar mount L' },
      { id: 'HMR', label: 'HMR', ...hmr, note: 'Harness bar mount R' },
      { id: 'TBL_R', label: 'TBL_R', ...tblR, note: 'Tunnel floor rear L' },
      { id: 'TBR_R', label: 'TBR_R', ...tbrR, note: 'Tunnel floor rear R' },
      { id: 'TBL_F', label: 'TBL_F', ...tblF, note: 'Tunnel floor front L' },
      { id: 'TBR_F', label: 'TBR_F', ...tbrF, note: 'Tunnel floor front R' },
      { id: 'TUL_R', label: 'TUL_R', ...tulR, note: 'Tunnel top rear L' },
      { id: 'TUR_R', label: 'TUR_R', ...turR, note: 'Tunnel top rear R' },
      { id: 'TUL_F', label: 'TUL_F', ...tulF, note: 'Tunnel top front L' },
      { id: 'TUR_F', label: 'TUR_F', ...turF, note: 'Tunnel top front R' },
      { id: 'DIFF_BL', label: 'DIFF_BL', ...diffBL, note: 'Sierra IRS diff cradle aft lower L' },
      { id: 'DIFF_BR', label: 'DIFF_BR', ...diffBR, note: 'Sierra IRS diff cradle aft lower R' },
      { id: 'DIFF_UL', label: 'DIFF_UL', ...diffUL, note: 'Sierra IRS diff top mount L' },
      { id: 'DIFF_UR', label: 'DIFF_UR', ...diffUR, note: 'Sierra IRS diff top mount R' },
      { id: 'DIFF_FL', label: 'DIFF_FL', ...diffFL, note: 'Sierra IRS diff cradle fwd lower L' },
      { id: 'DIFF_FR', label: 'DIFF_FR', ...diffFR, note: 'Sierra IRS diff cradle fwd lower R' },
      { id: 'DIFF_FUL', label: 'DIFF_FUL', ...diffFUL, note: 'Sierra IRS diff cradle fwd upper L' },
      { id: 'DIFF_FUR', label: 'DIFF_FUR', ...diffFUR, note: 'Sierra IRS diff cradle fwd upper R' },
      { id: 'FLW_F', label: 'FLW_F', ...flwF, note: 'Front L lower wishbone fwd' },
      { id: 'FLW_R', label: 'FLW_R', ...flwR, note: 'Front L lower wishbone aft' },
      { id: 'FRW_F', label: 'FRW_F', ...frwF, note: 'Front R lower wishbone fwd' },
      { id: 'FRW_R', label: 'FRW_R', ...frwR, note: 'Front R lower wishbone aft' },
      { id: 'FUW_F', label: 'FUW_F', ...fuwF, note: 'Front L upper wishbone fwd' },
      { id: 'FUW_R', label: 'FUW_R', ...fuwR, note: 'Front L upper wishbone aft' },
      { id: 'FUWR_F', label: 'FUWR_F', ...fuwrF, note: 'Front R upper wishbone fwd' },
      { id: 'FUWR_R', label: 'FUWR_R', ...fuwrR, note: 'Front R upper wishbone aft' },
      { id: 'FL_BJ', label: 'FL_BJ', ...flBj, note: 'Front L lower ball joint' },
      { id: 'FR_BJ', label: 'FR_BJ', ...frBj, note: 'Front R lower ball joint' },
      { id: 'FUL_BJ', label: 'FUL_BJ', ...fulBj, note: 'Front L upper ball joint' },
      { id: 'FUR_BJ', label: 'FUR_BJ', ...furBj, note: 'Front R upper ball joint' },
      { id: 'R4_LF', label: 'R4_LF', ...r4LF, note: 'Sierra IRS lower wishbone L fwd' },
      { id: 'R4_LR', label: 'R4_LR', ...r4LR, note: 'Sierra IRS lower wishbone L aft' },
      { id: 'R4_RF', label: 'R4_RF', ...r4RF, note: 'Sierra IRS lower wishbone R fwd' },
      { id: 'R4_RR', label: 'R4_RR', ...r4RR, note: 'Sierra IRS lower wishbone R aft' },
      { id: 'R4_ULF', label: 'R4_ULF', ...r4ULF, note: 'Sierra IRS upper wishbone L fwd' },
      { id: 'R4_ULR', label: 'R4_ULR', ...r4ULR, note: 'Sierra IRS upper wishbone L aft' },
      { id: 'R4_URF', label: 'R4_URF', ...r4URF, note: 'Sierra IRS upper wishbone R fwd' },
      { id: 'R4_URR', label: 'R4_URR', ...r4URR, note: 'Sierra IRS upper wishbone R aft' },
      { id: 'RH_LL', label: 'RH_LL', ...rhLL, note: 'Sierra IRS rear upright lower L' },
      { id: 'RH_LR', label: 'RH_LR', ...rhLR, note: 'Sierra IRS rear upright lower R' },
      { id: 'RH_UL', label: 'RH_UL', ...rhUL, note: 'Sierra IRS rear upright upper L' },
      { id: 'RH_UR', label: 'RH_UR', ...rhUR, note: 'Sierra IRS rear upright upper R' },
    ];

    const sqOd = secondary.outerDiameter; // 25x25x2.0 mm
    const sqWall = secondary.wallThickness;
    const sqMat = secondary.materialId;
    const brOd = Number((sqOd * 0.76).toFixed(unit === 'in' ? 3 : 2)); // 19x19x1.6 mm diagonals & tunnel
    const brWall = Number((sqWall * 0.8).toFixed(unit === 'in' ? 3 : 2));
    const suspOd = roundVal(19.05 * s);
    const suspWall = roundVal(2.0 * s);

    const sqRail = (
      id: string,
      code: string,
      name: string,
      nodeIds: string[],
      stepOrder: number,
      copeStart = true,
      copeEnd = true,
      role: CageMemberSpec['role'] = 'chassis-rail',
      useLight19 = false,
      stepTitle?: string,
      tackInstruction?: string
    ): CageMemberSpec => {
      const d = useLight19 ? brOd : sqOd;
      const w = useLight19 ? brWall : sqWall;
      return {
        id,
        code,
        name,
        role,
        shape: 'square',
        kind: nodeIds.length >= 3 ? 'bent' : 'straight',
        nodeIds,
        outerDiameter: d,
        wallThickness: w,
        materialId: sqMat,
        clr: roundVal(Math.max(d * 2.2, 55 * s)),
        stepOrder,
        stepTitle,
        tackInstruction,
        copeStart,
        copeEnd,
      };
    };

    const suspArm = (
      id: string,
      code: string,
      name: string,
      nodeIds: [string, string],
      stepTitle?: string,
      tackInstruction?: string
    ): CageMemberSpec => ({
      id,
      code,
      name,
      role: 'suspension',
      shape: 'round',
      kind: 'straight',
      nodeIds,
      outerDiameter: suspOd,
      wallThickness: suspWall,
      materialId: 'cds-e355',
      clr: roundVal(suspOd * 3),
      stepOrder: 5,
      stepTitle,
      tackInstruction,
      copeStart: true,
      copeEnd: false,
    });

    const members: CageMemberSpec[] = [
      // Step 1: 25×25 Lower Perimeter & Sierra IRS Diff Cradle
      sqRail(
        'hr1',
        'M1',
        'Lower Left Rail (25×25 SHS)',
        ['RBL', 'MBL', 'SBL', 'FBL'],
        1,
        false,
        false,
        'chassis-rail',
        false,
        'Stage 1: Jig 25×25 Lower Spaceframe Table & Sierra Diff Subframe',
        'Clamp M1/M2 flat onto build table; square crossmembers and mount Sierra 7" IRS diff cradle rails.'
      ),
      sqRail('hr2', 'M2', 'Lower Right Rail (25×25 SHS)', ['RBR', 'MBR', 'SBR', 'FBR'], 1, false, false),
      sqRail('hr3', 'M3', 'Rear Tail Lower Cross', ['RBL', 'RBR'], 1),
      sqRail('hr4', 'M4', 'Rear Bulkhead Lower Cross', ['MBL', 'MBR'], 1),
      sqRail('hr5', 'M5', 'Scuttle Lower Cross', ['SBL', 'SBR'], 1),
      sqRail('hr6', 'M6', 'Front Shock Lower Cross', ['EBL', 'EBR'], 1),
      sqRail('hr7', 'M7', 'Nose Lower Cross', ['FBL', 'FBR'], 1),
      sqRail('hr8', 'M8', 'Tunnel Floor Rail L (25×25)', ['TBL_R', 'TBL_F'], 1),
      sqRail('hr9', 'M9', 'Tunnel Floor Rail R (25×25)', ['TBR_R', 'TBR_F'], 1),
      sqRail('hr10', 'DF1', 'Sierra IRS Diff Carrier Cross Aft', ['DIFF_BL', 'DIFF_BR'], 1),
      sqRail('hr11', 'DF2', 'Sierra IRS Diff Carrier Cross Fwd', ['DIFF_FL', 'DIFF_FR'], 1),

      // Step 2: Vertical Posts, Belt Rails, Scuttle & Upper Sierra Diff Cradle
      sqRail(
        'hr20',
        'M10',
        'Upper Left Belt Rail (25×25 SHS)',
        ['RUL', 'MUL', 'SUL', 'FUL'],
        2,
        false,
        false,
        'chassis-rail',
        false,
        'Stage 2: Erect Uprights, Upper Belt Rails, Scuttle & Sierra Diff Cage',
        'Plumb vertical 25×25 uprights, tack upper belt rails and Scuttle Arch M14, and box the Sierra IRS diff bay.'
      ),
      sqRail('hr21', 'M11', 'Upper Right Belt Rail (25×25 SHS)', ['RUR', 'MUR', 'SUR', 'FUR'], 2, false, false),
      sqRail('hr22', 'P1', 'Rear Tail Post L', ['RBL', 'RUL'], 2, true, true, 'brace'),
      sqRail('hr23', 'P2', 'Rear Tail Post R', ['RBR', 'RUR'], 2, true, true, 'brace'),
      sqRail('hr24', 'P3', 'Rear Bulkhead Post L', ['MBL', 'MUL'], 2, true, true, 'brace'),
      sqRail('hr25', 'P4', 'Rear Bulkhead Post R', ['MBR', 'MUR'], 2, true, true, 'brace'),
      sqRail('hr26', 'P5', 'Scuttle Post L', ['SBL', 'SUL'], 2, true, true, 'brace'),
      sqRail('hr27', 'P6', 'Scuttle Post R', ['SBR', 'SUR'], 2, true, true, 'brace'),
      sqRail('hr28', 'P7', 'Front Shock Post L', ['EBL', 'EUL'], 2, true, true, 'brace'),
      sqRail('hr29', 'P8', 'Front Shock Post R', ['EBR', 'EUR'], 2, true, true, 'brace'),
      sqRail('hr30', 'P9', 'Nose Post L', ['FBL', 'FUL'], 2, true, true, 'brace'),
      sqRail('hr31', 'P10', 'Nose Post R', ['FBR', 'FUR'], 2, true, true, 'brace'),
      sqRail('hr32', 'M12', 'Rear Tail Upper Cross', ['RUL', 'RUR'], 2, true, true, 'brace'),
      sqRail('hr33', 'M13', 'Rear Bulkhead Upper Cross', ['MUL', 'MUR'], 2, true, true, 'brace'),
      sqRail('hr34', 'M14', 'Scuttle Cowl Arch', ['SUL', 'SCUL', 'SCUR', 'SUR'], 2, true, true, 'pillar'),
      sqRail('hr35', 'M15', 'Dash Crossbar', ['SUL', 'SUR'], 2, true, true, 'brace'),
      sqRail('hr36', 'M16', 'Front Shock Upper Cross', ['EUL', 'EUR'], 2, true, true, 'brace'),
      sqRail('hr37', 'M17', 'Nose Upper Cross', ['FUL', 'FUR'], 2, true, true, 'brace'),
      sqRail('hr38', 'DF3', 'Sierra IRS Diff Top Cross', ['DIFF_UL', 'DIFF_UR'], 2, true, true, 'brace'),
      sqRail('hr39', 'DF4', 'Sierra IRS Diff Post Aft L', ['DIFF_BL', 'DIFF_UL'], 2, true, true, 'brace'),
      sqRail('hr41', 'DF6', 'Sierra IRS Diff Post Fwd L', ['DIFF_FL', 'DIFF_FUL'], 2, true, true, 'brace'),
      sqRail('hr42', 'DF7', 'Sierra IRS Diff Post Fwd R', ['DIFF_FR', 'DIFF_FUR'], 2, true, true, 'brace'),
      sqRail('hr43', 'DF8', 'Sierra IRS Diff Fwd Top Cross', ['DIFF_FUL', 'DIFF_FUR'], 2, true, true, 'brace'),
      sqRail('hr44', 'DF9', 'Sierra IRS Diff Top Longitudinal L', ['DIFF_FUL', 'DIFF_UL'], 2, true, true, 'brace'),
      sqRail('hr45', 'DF10', 'Sierra IRS Diff Top Longitudinal R', ['DIFF_FUR', 'DIFF_UR'], 2, true, true, 'brace'),

      // Step 3: 19×19 mm Tunnel & Spaceframe Diagonals
      sqRail(
        'hr50',
        'T3',
        'Tunnel Rear Hoop (19×19 SHS)',
        ['TBL_R', 'TUL_R', 'TUR_R', 'TBR_R'],
        3,
        true,
        true,
        'brace',
        true,
        'Stage 3: Triangulate 19×19 Tunnel & Spaceframe Side Diagonals',
        'Weld 19×19×1.6 mm transmission tunnel arches and all side diagonals before dropping the Sierra diff.'
      ),
      sqRail('hr51', 'T4', 'Tunnel Front Hoop (19×19 SHS)', ['TBL_F', 'TUL_F', 'TUR_F', 'TBR_F'], 3, true, true, 'brace', true),
      sqRail('hr52', 'T1', 'Tunnel Top Rail L (19×19 SHS)', ['TUL_R', 'TUL_F'], 3, true, true, 'brace', true),
      sqRail('hr53', 'T2', 'Tunnel Top Rail R (19×19 SHS)', ['TUR_R', 'TUR_F'], 3, true, true, 'brace', true),
      sqRail('hr54', 'D1', 'Cockpit Diagonal L (19×19)', ['MBL', 'SUL'], 3, true, true, 'door-bar', true),
      sqRail('hr55', 'D2', 'Cockpit Diagonal R (19×19)', ['MBR', 'SUR'], 3, true, true, 'door-bar', true),
      sqRail('hr56', 'D3', 'Engine Bay Diagonal L (19×19)', ['SUL', 'EBL'], 3, true, true, 'brace', true),
      sqRail('hr57', 'D4', 'Engine Bay Diagonal R (19×19)', ['SUR', 'EBR'], 3, true, true, 'brace', true),
      sqRail('hr58', 'D5', 'Front Nose Diagonal L (19×19)', ['EUL', 'FBL'], 3, true, true, 'brace', true),
      sqRail('hr59', 'D6', 'Front Nose Diagonal R (19×19)', ['EUR', 'FBR'], 3, true, true, 'brace', true),
      sqRail('hr60', 'D7', 'Rear IRS Bay Diagonal L (19×19)', ['MBL', 'RUL'], 3, true, true, 'brace', true),
      sqRail('hr61', 'D8', 'Rear IRS Bay Diagonal R (19×19)', ['MBR', 'RUR'], 3, true, true, 'brace', true),

      // Step 4: Main Roll Hoop, Diagonal, Rear Stays & Harness Bar (45×2.5 CDS)
      {
        id: 'hr70',
        code: 'H1',
        name: 'Haynes Main Rollover Hoop',
        role: 'hoop',
        shape: 'round',
        kind: 'bent',
        nodeIds: ['MUL', 'TML', 'TMR', 'MUR'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        toolingProfileId: primary.toolingProfileId,
        stepOrder: 4,
        stepTitle: 'Stage 4: Fit Round Main Roll Hoop, Diagonal & Rear Stays',
        tackInstruction:
          'Cope 45×2.5 mm rollbar feet onto 25×25 rear bulkhead rails; triangulate backstays onto rear corners and add harness bar.',
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'hr71',
        code: 'H2',
        name: 'Roll Hoop Diagonal',
        role: 'brace',
        shape: 'round',
        kind: 'straight',
        nodeIds: ['TML', 'MUR'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        stepOrder: 4,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'hr72',
        code: 'H3',
        name: 'Roll Hoop Rear Stay (Left)',
        role: 'rear-strut',
        shape: 'round',
        kind: 'straight',
        nodeIds: ['TML', 'RUL'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        stepOrder: 4,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'hr73',
        code: 'H4',
        name: 'Roll Hoop Rear Stay (Right)',
        role: 'rear-strut',
        shape: 'round',
        kind: 'straight',
        nodeIds: ['TMR', 'RUR'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        stepOrder: 4,
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'hr74',
        code: 'H5',
        name: 'Shoulder Harness Crossbar',
        role: 'harness',
        shape: 'round',
        kind: 'straight',
        nodeIds: ['HML', 'HMR'],
        outerDiameter: primary.outerDiameter,
        wallThickness: primary.wallThickness,
        materialId: primary.materialId,
        clr: pClr,
        stepOrder: 4,
        copeStart: true,
        copeEnd: true,
      },

      // Step 5: Front & Sierra IRS Rear Double Wishbones
      suspArm(
        'hr80',
        'S1',
        'Front L Lower Wishbone (Fwd)',
        ['FLW_F', 'FL_BJ'],
        'Stage 5: Fabricate Front & Sierra IRS Double Wishbones',
        'Jig 19 mm CDS wishbone legs with poly-bush crush tubes; assemble Sierra uprights, hubs, halfshafts & 7" IRS diff.'
      ),
      suspArm('hr81', 'S2', 'Front L Lower Wishbone (Aft)', ['FLW_R', 'FL_BJ']),
      suspArm('hr82', 'S3', 'Front L Upper Wishbone (Fwd)', ['FUW_F', 'FUL_BJ']),
      suspArm('hr83', 'S4', 'Front L Upper Wishbone (Aft)', ['FUW_R', 'FUL_BJ']),
      suspArm('hr84', 'S5', 'Front R Lower Wishbone (Fwd)', ['FRW_F', 'FR_BJ']),
      suspArm('hr85', 'S6', 'Front R Lower Wishbone (Aft)', ['FRW_R', 'FR_BJ']),
      suspArm('hr86', 'S7', 'Front R Upper Wishbone (Fwd)', ['FUWR_F', 'FUR_BJ']),
      suspArm('hr87', 'S8', 'Front R Upper Wishbone (Aft)', ['FUWR_R', 'FUR_BJ']),
      suspArm('hr88', 'S9', 'Sierra IRS Lower Wishbone L (Fwd)', ['R4_LF', 'RH_LL']),
      suspArm('hr89', 'S10', 'Sierra IRS Lower Wishbone L (Aft)', ['R4_LR', 'RH_LL']),
      suspArm('hr90', 'S11', 'Sierra IRS Upper Wishbone L (Fwd)', ['R4_ULF', 'RH_UL']),
      suspArm('hr91', 'S12', 'Sierra IRS Upper Wishbone L (Aft)', ['R4_ULR', 'RH_UL']),
      suspArm('hr92', 'S13', 'Sierra IRS Lower Wishbone R (Fwd)', ['R4_RF', 'RH_LR']),
      suspArm('hr93', 'S14', 'Sierra IRS Lower Wishbone R (Aft)', ['R4_RR', 'RH_LR']),
      suspArm('hr94', 'S15', 'Sierra IRS Upper Wishbone R (Fwd)', ['R4_URF', 'RH_UR']),
      suspArm('hr95', 'S16', 'Sierra IRS Upper Wishbone R (Aft)', ['R4_URR', 'RH_UR']),
    ];

    return {
      nodes,
      members,
      ruleStandard: 'custom',
      projectName: 'Haynes Roadster IRS Kit Car (Chris Gibbs)',
      kitSpec: activeKit,
    };
  }

  // Default: scca-6pt (6-Point Track / SCCA-NASA Roll Cage)
  const ml = { x: 0, y: roundVal(W2), z: 0 };
  const mr = { x: 0, y: roundVal(-W2), z: 0 };
  const tml = { x: roundVal(-45 * s), y: roundVal(RW2), z: roundVal(H) };
  const tmr = { x: roundVal(-45 * s), y: roundVal(-RW2), z: roundVal(H) };
  const hFrac = HH / Math.max(1, H);
  const hml = lerpPt(ml, tml, hFrac);
  const hmr = lerpPt(mr, tmr, hFrac);

  const fl = { x: roundVal(L), y: roundVal(W2 * 0.96), z: 0 };
  const fr = { x: roundVal(L), y: roundVal(-W2 * 0.96), z: 0 };
  const ftl = { x: roundVal(aTopX), y: roundVal(RW2 * 0.94), z: roundVal(H * 0.96) };
  const ftr = { x: roundVal(aTopX), y: roundVal(-RW2 * 0.94), z: roundVal(H * 0.96) };
  const adl = lerpPt(fl, ftl, 0.56);
  const adr = lerpPt(fr, ftr, 0.56);
  const fdl = lerpPt(fl, ftl, 0.25);
  const fdr = lerpPt(fr, ftr, 0.25);
  const mdl = lerpPt(ml, tml, 0.14);
  const mdr = lerpPt(mr, tmr, 0.14);

  const rl = { x: roundVal(-RL), y: roundVal(W2 * 0.84), z: roundVal(H * 0.24) };
  const rr = { x: roundVal(-RL), y: roundVal(-W2 * 0.84), z: roundVal(H * 0.24) };
  const rrd = lerpPt(tmr, rr, 0.87);

  const nodes: CageNode[] = [
    { id: 'ML', label: 'ML', x: ml.x, y: ml.y, z: ml.z, note: 'Main hoop floor box L' },
    { id: 'MR', label: 'MR', x: mr.x, y: mr.y, z: mr.z, note: 'Main hoop floor box R' },
    { id: 'TML', label: 'TML', x: tml.x, y: tml.y, z: tml.z, note: 'Main hoop shoulder L' },
    { id: 'TMR', label: 'TMR', x: tmr.x, y: tmr.y, z: tmr.z, note: 'Main hoop shoulder R' },
    { id: 'HML', label: 'HML', x: hml.x, y: hml.y, z: hml.z, note: 'Harness / door upper L' },
    { id: 'HMR', label: 'HMR', x: hmr.x, y: hmr.y, z: hmr.z, note: 'Harness / door upper R' },
    { id: 'MDL', label: 'MDL', x: mdl.x, y: mdl.y, z: mdl.z, note: 'Door lower rear L' },
    { id: 'MDR', label: 'MDR', x: mdr.x, y: mdr.y, z: mdr.z, note: 'Door lower rear R' },
    { id: 'FL', label: 'FL', x: fl.x, y: fl.y, z: fl.z, note: 'A-pillar floor box L' },
    { id: 'FR', label: 'FR', x: fr.x, y: fr.y, z: fr.z, note: 'A-pillar floor box R' },
    { id: 'FDL', label: 'FDL', x: fdl.x, y: fdl.y, z: fdl.z, note: 'Door lower front L' },
    { id: 'FDR', label: 'FDR', x: fdr.x, y: fdr.y, z: fdr.z, note: 'Door lower front R' },
    { id: 'ADL', label: 'ADL', x: adl.x, y: adl.y, z: adl.z, note: 'Dash bar node L' },
    { id: 'ADR', label: 'ADR', x: adr.x, y: adr.y, z: adr.z, note: 'Dash bar node R' },
    { id: 'FTL', label: 'FTL', x: ftl.x, y: ftl.y, z: ftl.z, note: 'Halo front corner L' },
    { id: 'FTR', label: 'FTR', x: ftr.x, y: ftr.y, z: ftr.z, note: 'Halo front corner R' },
    { id: 'RL', label: 'RL', x: rl.x, y: rl.y, z: rl.z, note: 'Rear strut box L' },
    { id: 'RR', label: 'RR', x: rr.x, y: rr.y, z: rr.z, note: 'Rear strut box R' },
    { id: 'RRD', label: 'RRD', x: rrd.x, y: rrd.y, z: rrd.z, note: 'Rear diagonal cope node R (clear of plate)' },
  ];

  const members: CageMemberSpec[] = [
    {
      id: 'm1',
      code: 'M1',
      name: 'Main Roll Hoop',
      role: 'hoop',
      kind: 'bent',
      nodeIds: ['ML', 'TML', 'TMR', 'MR'],
      outerDiameter: primary.outerDiameter,
      wallThickness: primary.wallThickness,
      materialId: primary.materialId,
      clr: pClr,
      toolingProfileId: primary.toolingProfileId,
      stepOrder: 1,
      stepTitle: 'Bend & Plumb Main Roll Hoop',
      tackInstruction:
        'Test-fit Main Hoop onto floor plinth boxes, verify lateral symmetry, and tack lightly so hoop can drop later for roof welding.',
      copeStart: false,
      copeEnd: false,
    },
    {
      id: 'm2',
      code: 'M2',
      name: 'Harness Crossbar',
      role: 'harness',
      kind: 'straight',
      nodeIds: ['HML', 'HMR'],
      outerDiameter: secondary.outerDiameter,
      wallThickness: secondary.wallThickness,
      materialId: secondary.materialId,
      clr: sClr,
      stepOrder: 2,
      stepTitle: 'Tack Harness Bar & Main Hoop Diagonal',
      tackInstruction:
        'Set harness bar height to shoulder belt spec (0°–20° below shoulders) and tack opposite ends evenly.',
      copeStart: true,
      copeEnd: true,
    },
    {
      id: 'm3',
      code: 'M3',
      name: 'Main Hoop Diagonal',
      role: 'brace',
      kind: 'straight',
      nodeIds: ['TML', 'MR'],
      outerDiameter: secondary.outerDiameter,
      wallThickness: secondary.wallThickness,
      materialId: secondary.materialId,
      clr: sClr,
      stepOrder: 2,
      copeStart: true,
      copeEnd: true,
    },
    {
      id: 'm4',
      code: 'M4',
      name: 'Front Roof Halo',
      role: 'hoop',
      kind: 'bent',
      nodeIds: ['TML', 'FTL', 'FTR', 'TMR'],
      outerDiameter: primary.outerDiameter,
      wallThickness: primary.wallThickness,
      materialId: primary.materialId,
      clr: pClr,
      toolingProfileId: primary.toolingProfileId,
      stepOrder: 3,
      stepTitle: 'Fit Front Roof Halo, A-Pillars & Dash Bar',
      tackInstruction:
        'Support Halo level against windshield header, tack to Main Hoop shoulders, then slip A-pillars up into halo corners.',
      copeStart: true,
      copeEnd: true,
    },
    {
      id: 'm5',
      code: 'M5',
      name: 'A-Pillar Downbar (Left)',
      role: 'pillar',
      kind: 'straight',
      nodeIds: ['FL', 'FTL'],
      outerDiameter: primary.outerDiameter,
      wallThickness: primary.wallThickness,
      materialId: primary.materialId,
      clr: pClr,
      stepOrder: 3,
      copeStart: false,
      copeEnd: true,
    },
    {
      id: 'm6',
      code: 'M6',
      name: 'A-Pillar Downbar (Right)',
      role: 'pillar',
      kind: 'straight',
      nodeIds: ['FR', 'FTR'],
      outerDiameter: primary.outerDiameter,
      wallThickness: primary.wallThickness,
      materialId: primary.materialId,
      clr: pClr,
      stepOrder: 3,
      copeStart: false,
      copeEnd: true,
    },
    {
      id: 'm7',
      code: 'M7',
      name: 'Dash Crossbar',
      role: 'brace',
      kind: 'straight',
      nodeIds: ['ADL', 'ADR'],
      outerDiameter: secondary.outerDiameter,
      wallThickness: secondary.wallThickness,
      materialId: secondary.materialId,
      clr: sClr,
      stepOrder: 3,
      copeStart: true,
      copeEnd: true,
    },
    {
      id: 'm8',
      code: 'M8',
      name: 'Rear Downbar (Left)',
      role: 'rear-strut',
      kind: 'straight',
      nodeIds: ['TML', 'RL'],
      outerDiameter: secondary.outerDiameter,
      wallThickness: secondary.wallThickness,
      materialId: secondary.materialId,
      clr: sClr,
      stepOrder: 4,
      stepTitle: 'Install Rear Downbars, Rear Diagonal & Roof Brace',
      tackInstruction:
        'Weld top roof halo joints while dropped through floor cutouts if applicable, then lock rear struts and roof diagonal.',
      copeStart: true,
      copeEnd: false,
    },
    {
      id: 'm9',
      code: 'M9',
      name: 'Rear Downbar (Right)',
      role: 'rear-strut',
      kind: 'straight',
      nodeIds: ['TMR', 'RR'],
      outerDiameter: secondary.outerDiameter,
      wallThickness: secondary.wallThickness,
      materialId: secondary.materialId,
      clr: sClr,
      stepOrder: 4,
      copeStart: true,
      copeEnd: false,
    },
    {
      id: 'm10',
      code: 'M10',
      name: 'Roof Diagonal',
      role: 'brace',
      kind: 'straight',
      nodeIds: ['TML', 'FTR'],
      outerDiameter: secondary.outerDiameter,
      wallThickness: secondary.wallThickness,
      materialId: secondary.materialId,
      clr: sClr,
      stepOrder: 4,
      copeStart: true,
      copeEnd: true,
    },
    {
      id: 'm11',
      code: 'M11',
      name: 'Rear Bay Diagonal',
      role: 'brace',
      kind: 'straight',
      nodeIds: ['HML', 'RRD'],
      outerDiameter: secondary.outerDiameter,
      wallThickness: secondary.wallThickness,
      materialId: secondary.materialId,
      clr: sClr,
      stepOrder: 4,
      copeStart: true,
      copeEnd: true,
    },
    {
      id: 'm12',
      code: 'M12',
      name: 'Door Upper Bar (Left)',
      role: 'door-bar',
      kind: 'straight',
      nodeIds: ['FDL', 'HML'],
      outerDiameter: secondary.outerDiameter,
      wallThickness: secondary.wallThickness,
      materialId: secondary.materialId,
      clr: sClr,
      stepOrder: 5,
      stepTitle: 'Fit Left & Right Door X-Bars & Final Weld',
      tackInstruction:
        'Verify seat/elbow clearance before tacking upper door bars; finish lower X-bars and weld all floor boxes.',
      copeStart: true,
      copeEnd: true,
    },
    {
      id: 'm13',
      code: 'M13',
      name: 'Door Lower Bar (Left)',
      role: 'door-bar',
      kind: 'straight',
      nodeIds: ['ADL', 'MDL'],
      outerDiameter: secondary.outerDiameter,
      wallThickness: secondary.wallThickness,
      materialId: secondary.materialId,
      clr: sClr,
      stepOrder: 5,
      copeStart: true,
      copeEnd: true,
    },
    {
      id: 'm14',
      code: 'M14',
      name: 'Door Upper Bar (Right)',
      role: 'door-bar',
      kind: 'straight',
      nodeIds: ['FDR', 'HMR'],
      outerDiameter: secondary.outerDiameter,
      wallThickness: secondary.wallThickness,
      materialId: secondary.materialId,
      clr: sClr,
      stepOrder: 5,
      copeStart: true,
      copeEnd: true,
    },
    {
      id: 'm15',
      code: 'M15',
      name: 'Door Lower Bar (Right)',
      role: 'door-bar',
      kind: 'straight',
      nodeIds: ['ADR', 'MDR'],
      outerDiameter: secondary.outerDiameter,
      wallThickness: secondary.wallThickness,
      materialId: secondary.materialId,
      clr: sClr,
      stepOrder: 5,
      copeStart: true,
      copeEnd: true,
    },
  ];

  return {
    nodes,
    members,
    ruleStandard: 'scca',
    projectName: '6-Point Track / SCCA Roll Cage',
  };
}

export function createDefaultCageInput(unit: UnitSystem): CageAssemblyInput {
  const dims = createDefaultEscortDimensions(unit);
  const primarySpec = createDefaultFiaPrimarySpec(unit);
  const secondarySpec = createDefaultFiaSecondarySpec(unit);
  const built = buildCageGeometryFromTemplate(
    'escort-gr4',
    dims,
    primarySpec,
    secondarySpec,
    unit
  );

  return {
    templateId: 'escort-gr4',
    projectName: built.projectName,
    ruleStandard: built.ruleStandard,
    primarySpec,
    secondarySpec,
    stockStickLength: unit === 'in' ? 240 : 6000,
    sawKerf: unit === 'in' ? 0.094 : 2.4,
    weldGap: unit === 'in' ? 0.04 : 1.0,
    dimensions: dims,
    nodes: built.nodes,
    members: built.members,
    escortRearSpring: 'coilover-4link',
    escortRearLinkage: '5-link-panhard',
    escortFrontLocate: 'compression-strut',
    escortStrutBrace: 'straight',
    escortEnginePreset: 'ford-bda-zf',
    escortGearboxOption: 'matched-default',
  };
}

/**
 * Migrates legacy saved `escort-gr4` projects whose floor feet (ML/MR/FL/FR) were
 * placed below/outside the cabin floorpan (e.g. z = 0, |y| = 640, x = 1000 mm)
 * onto the top of the +43 mm floorpan strictly inside both Mk1/Mk2 sills and behind
 * the +1,000 mm bulkhead, while keeping collinear hoop/door nodes aligned.
 */
export function migrateLegacyEscortGr4FloorNodes(
  cage: CageAssemblyInput,
  unit: UnitSystem
): { changed: boolean; nodes: CageNode[] } {
  if (cage.templateId !== 'escort-gr4') {
    return { changed: false, nodes: cage.nodes };
  }
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const roundVal = (v: number) => Number(v.toFixed(unit === 'in' ? 2 : 1));
  const lerp = (
    a: { x: number; y: number; z: number },
    b: { x: number; y: number; z: number },
    t: number
  ) => ({
    x: roundVal(a.x + (b.x - a.x) * t),
    y: roundVal(a.y + (b.y - a.y) * t),
    z: roundVal(a.z + (b.z - a.z) * t),
  });

  const needsFix = cage.nodes.some(
    (n) =>
      ((n.id === 'ML' || n.id === 'MR') && (n.z < 40 * s || Math.abs(n.y) > 580 * s)) ||
      ((n.id === 'FL' || n.id === 'FR') &&
        (n.z < 40 * s || Math.abs(n.y) > 580 * s || n.x > 925 * s))
  );
  if (!needsFix) {
    return { changed: false, nodes: cage.nodes };
  }

  const W2 = (cage.dimensions?.width ?? 1280 * s) * 0.5;
  const RW2 = Math.min(W2, (cage.dimensions?.roofWidth ?? 1080 * s) * 0.5);
  const H = cage.dimensions?.height ?? 1120 * s;
  const L = cage.dimensions?.cabinLength ?? 1000 * s;
  const HH = Math.min(H * 0.78, Math.max(cage.dimensions?.harnessHeight ?? 665 * s, H * 0.2));

  const floorZ = roundVal(43 * s);
  const footY = roundVal(Math.min(W2, 578 * s));
  const frontFootX = roundVal(Math.min(L, 920 * s));
  const frontFootY = roundVal(Math.min(W2 * 0.96, 578 * s));

  const ml = { x: 0, y: footY, z: floorZ };
  const mr = { x: 0, y: -footY, z: floorZ };
  const tmlNode = cage.nodes.find((n) => n.id === 'TML');
  const tmrNode = cage.nodes.find((n) => n.id === 'TMR');
  const tml = tmlNode
    ? { x: tmlNode.x, y: tmlNode.y, z: tmlNode.z }
    : { x: roundVal(-45 * s), y: roundVal(RW2), z: roundVal(H) };
  const tmr = tmrNode
    ? { x: tmrNode.x, y: tmrNode.y, z: tmrNode.z }
    : { x: roundVal(-45 * s), y: roundVal(-RW2), z: roundVal(H) };

  const hFrac = Math.max(0, Math.min(1, (HH - floorZ) / Math.max(1, H - floorZ)));
  const hml = lerp(ml, tml, hFrac);
  const hmr = lerp(mr, tmr, hFrac);
  const dblR = lerp(ml, tml, 0.43);
  const dbrR = lerp(mr, tmr, 0.43);
  const mdl = lerp(ml, tml, 0.14);
  const mdr = lerp(mr, tmr, 0.14);

  const fl = { x: frontFootX, y: frontFootY, z: floorZ };
  const fr = { x: frontFootX, y: -frontFootY, z: floorZ };
  const adl = { x: roundVal(frontFootX - 10 * s), y: frontFootY, z: roundVal(H * 0.54) };
  const adr = { x: adl.x, y: -adl.y, z: adl.z };
  const fdl = lerp(fl, adl, 0.5);
  const fdr = lerp(fr, adr, 0.5);

  const remap = new Map<string, { x: number; y: number; z: number }>([
    ['ML', ml],
    ['MR', mr],
    ['HML', hml],
    ['HMR', hmr],
    ['DBL_R', dblR],
    ['DBR_R', dbrR],
    ['MDL', mdl],
    ['MDR', mdr],
    ['FL', fl],
    ['FR', fr],
    ['ADL', adl],
    ['ADR', adr],
    ['FDL', fdl],
    ['FDR', fdr],
  ]);

  return {
    changed: true,
    nodes: cage.nodes.map((n) => {
      const target = remap.get(n.id);
      return target ? { ...n, x: target.x, y: target.y, z: target.z } : n;
    }),
  };
}

