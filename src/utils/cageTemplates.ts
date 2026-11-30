import {
  CageAssemblyInput,
  CageDimensions,
  CageMemberSpec,
  CageNode,
  CageRuleStandard,
  CageTemplateId,
  CageTubeGroupSpec,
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

export function buildCageGeometryFromTemplate(
  templateId: CageTemplateId,
  dims: CageDimensions,
  primary: CageTubeGroupSpec,
  secondary: CageTubeGroupSpec,
  unit: UnitSystem,
  primaryClrMm = 139.7,
  secondaryClrMm = 114.3,
  kitSpec?: LocostKitSpec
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

    const nodes: CageNode[] = [
      { id: 'ML', label: 'ML', x: ml.x, y: ml.y, z: ml.z, note: 'Driver floor box' },
      { id: 'MR', label: 'MR', x: mr.x, y: mr.y, z: mr.z, note: 'Passenger floor box' },
      { id: 'TML', label: 'TML', x: tml.x, y: tml.y, z: tml.z, note: 'Main hoop shoulder L' },
      { id: 'TMR', label: 'TMR', x: tmr.x, y: tmr.y, z: tmr.z, note: 'Main hoop shoulder R' },
      { id: 'HML', label: 'HML', x: hml.x, y: hml.y, z: hml.z, note: 'Harness bar node L' },
      { id: 'HMR', label: 'HMR', x: hmr.x, y: hmr.y, z: hmr.z, note: 'Harness bar node R' },
      { id: 'RL', label: 'RL', x: rl.x, y: rl.y, z: rl.z, note: 'Rear shock tower L' },
      { id: 'RR', label: 'RR', x: rr.x, y: rr.y, z: rr.z, note: 'Rear shock tower R' },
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
        nodeIds: ['RL', 'RR'],
        outerDiameter: secondary.outerDiameter,
        wallThickness: secondary.wallThickness,
        materialId: secondary.materialId,
        clr: sClr,
        stepOrder: 4,
        stepTitle: 'Lock Rear Bay Crossbar & Diagonal',
        tackInstruction:
          'Tie rear strut feet together and final-weld all structural joints in alternating quadrants.',
        copeStart: true,
        copeEnd: true,
      },
      {
        id: 'm7',
        code: 'M7',
        name: 'Rear Bay Diagonal',
        role: 'brace',
        kind: 'straight',
        nodeIds: ['HML', 'RR'],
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
        nodeIds: ['TML', 'RR'],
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
      nodeIds: ['HML', 'RR'],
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
  const dims = createDefaultCageDimensions(unit);
  const primarySpec = createDefaultPrimarySpec(unit);
  const secondarySpec = createDefaultSecondarySpec(unit);
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const dec = unit === 'in' ? 3 : 2;
  const built = buildCageGeometryFromTemplate(
    'scca-6pt',
    dims,
    primarySpec,
    secondarySpec,
    unit
  );

  return {
    templateId: 'scca-6pt',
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
  };
}
