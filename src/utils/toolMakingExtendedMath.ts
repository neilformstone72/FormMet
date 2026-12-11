import {
  ExtendedMachineSummary,
  ExtendedToolMakingId,
  HeatTreatSpec,
  MachiningStepSpec,
  ToolBillItem,
  ToolMakingInput,
  ToolMakingResult,
  ToolMakingToolId,
  UnitSystem,
} from '../types/engineering';

export type ExtParamUnitKind =
  | 'length'
  | 'mass'
  | 'angle'
  | 'rpm'
  | 'ton'
  | 'hp'
  | 'psi'
  | 'ratio'
  | 'none';

export interface ExtendedParamField {
  key: string;
  label: string;
  type: 'number' | 'select';
  unitKind: ExtParamUnitKind;
  defaultMmOrVal: number | string;
  min?: number;
  max?: number;
  step?: number;
  options?: Array<{ value: string; label: string }>;
  helpText?: string;
}

export interface ExtendedToolPreset {
  id: string;
  label: string;
  paramsMm: Record<string, number | string>;
}

export interface ExtendedToolCatalogDef {
  id: ExtendedToolMakingId;
  name: string;
  shortName: string;
  category: string;
  summary: string;
  status: 'active';
}

export const EXTENDED_TOOL_CATALOG: ExtendedToolCatalogDef[] = [
  {
    id: 'belt-grinder-2x72',
    name: '2×72 Belt Grinder Chassis',
    shortName: '2×72 Belt Grinder',
    category: 'Abrasive Stock Removal',
    summary:
      'Laser-cut plate frame, 2" tracking & platen wheel stack, SFPM belt speed calculator, tension arm & NEMA/IEC motor mount.',
    status: 'active',
  },
  {
    id: 'press-brake-kit',
    name: 'Shop Press Brake Conversion Kit',
    shortName: 'Press Brake Kit',
    category: 'Hydraulic Press Forming',
    summary:
      'Spring-guided gooseneck punch & multi-V bottom die conversion for 12–50T shop presses with air-bend tonnage & beam stress.',
    status: 'active',
  },
  {
    id: 'bead-roller-frame',
    name: 'Manual Bead Roller Frame',
    shortName: 'Bead Roller Frame',
    category: 'Deep-Throat Panel Swaging',
    summary:
      'Gusseted deep-throat C-plate frame with geared hand crank, bronze-bushed drive shafts & throat deflection audit.',
    status: 'active',
  },
  {
    id: 'dimple-die-set',
    name: 'Dimple Die & Flare Punch Set',
    shortName: 'Dimple Die Set',
    category: 'Lightening Hole Flaring',
    summary:
      'Matched CNC-turned male/female flared lightening dies with press tonnage, radial edge thinning % & draw-bolt FOS.',
    status: 'active',
  },
  {
    id: 'slip-roll',
    name: '3-Roll Sheet Metal Slip Roll',
    shortName: 'Slip Roll',
    category: 'Cylinder & Cone Rolling',
    summary:
      'Asymmetric pinch-roll bender with swing-out top roll latch, roll crown/deflection check & geared hand drive.',
    status: 'active',
  },
  {
    id: 'planishing-hammer',
    name: 'Planishing Hammer C-Frame',
    shortName: 'Planishing Hammer',
    category: 'High-Speed Panel Smoothing',
    summary:
      'Heavy-wall RHS C-frame with pneumatic/mechanical upper hammer head, interchangeable crowned anvils & throat flex audit.',
    status: 'active',
  },
  {
    id: 'rotary-draw-bender',
    name: 'Rotary Draw Tube Bender Frame',
    shortName: 'Rotary Tube Bender',
    category: 'Chassis & Roll-Cage Bending',
    summary:
      'Twin-plate JD2-style arm frame with main pivot pin double-shear check, degree ring & manual ratchet or hydraulic ram.',
    status: 'active',
  },
  {
    id: 'h-frame-press',
    name: 'H-Frame Hydraulic Shop Press',
    shortName: 'H-Frame Press',
    category: '12–50T Heavy Pressing',
    summary:
      'Twin C-channel upright frame & movable bolster bed with 4-pin double-shear FOS, beam bow check & ram mounting plate.',
    status: 'active',
  },
  {
    id: 'weld-positioner',
    name: 'Weld Rotary Positioner / Rotisserie',
    shortName: 'Weld Positioner',
    category: 'Rotary Welding & Chassis Jig',
    summary:
      'Tilting worm-geared weld turntable or counterbalanced chassis rotisserie sized by CG overturning torque & weld IPM.',
    status: 'active',
  },
  {
    id: 'bench-lever-shear',
    name: 'Benchtop Compound Lever Shear',
    shortName: 'Lever Plate Shear',
    category: 'Manual Plate & Bar Cutting',
    summary:
      'Twin-plate throat frame with hardened D2/O1 shear blades, compound linkage mechanical advantage & operator pull check.',
    status: 'active',
  },
  {
    id: 'fixture-welding-table',
    name: 'Modular Fixture & Welding Table',
    shortName: 'Fixture Table',
    category: 'Torsion-Box Layout Bench',
    summary:
      'Laser-cut tab-and-slot ribbed torsion box with 16 mm or 5/8" hole grid, flatness deflection check & clamp pin schedule.',
    status: 'active',
  },
  {
    id: 'lathe-ball-turner',
    name: 'Lathe Ball-Turning Attachment',
    shortName: 'Lathe Ball Turner',
    category: 'Spherical Lathe Tooling',
    summary:
      'Cross-slide mounted rotary toolpost with bronze pivot sleeve, swinging boring arm & sphere-radius setup geometry.',
    status: 'active',
  },
  {
    id: 'axle-narrowing-jig',
    name: 'Live-Axle Narrowing & Alignment Jig',
    shortName: 'Axle Narrowing Jig',
    category: 'Drivetrain & Axle Welding',
    summary:
      'Precision ground full-length alignment bar, CNC carrier & wheel-bearing centering pucks, pinion-angle indexing & bar-sag audit.',
    status: 'active',
  },
  {
    id: 'louvre-press-frame',
    name: 'Deep-Throat Louvre Press Frame',
    shortName: 'Louvre Press Frame',
    category: 'Bonnet & Panel Louvering',
    summary:
      'Gusseted deep-throat C-frame for full-width car bonnets with 6–12T hydraulic punch head, throat flex check & shear/form die geometry.',
    status: 'active',
  },
];

const EXTENDED_ID_SET = new Set<string>(EXTENDED_TOOL_CATALOG.map((t) => t.id));

export function isExtendedToolId(id: ToolMakingToolId): id is ExtendedToolMakingId {
  return EXTENDED_ID_SET.has(id);
}

export const EXTENDED_TOOL_PARAM_SCHEMAS: Record<ExtendedToolMakingId, ExtendedParamField[]> = {
  'belt-grinder-2x72': [
    {
      key: 'workArmMode',
      label: 'Tooling Arm Attachment',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'flat-platen',
      options: [
        { value: 'flat-platen', label: 'Flat Platen (2×8" Ceramic Glass)' },
        { value: 'contact-wheel', label: 'Large Serrated Contact Wheel' },
        { value: 'small-wheel', label: 'Small Radius Wheel Fork' },
      ],
    },
    { key: 'motorHp', label: 'Motor Power (HP)', type: 'number', unitKind: 'hp', defaultMmOrVal: 2.0, min: 0.75, max: 5, step: 0.25 },
    { key: 'motorRpm', label: 'Motor Speed (RPM)', type: 'number', unitKind: 'rpm', defaultMmOrVal: 3450, min: 1400, max: 3600, step: 50 },
    { key: 'driveWheelDia', label: 'Drive Wheel OD', type: 'number', unitKind: 'length', defaultMmOrVal: 127, min: 76, max: 205, step: 2 },
    { key: 'contactWheelDia', label: 'Contact / Platen Wheel OD', type: 'number', unitKind: 'length', defaultMmOrVal: 50.8, min: 25, max: 305, step: 2 },
    { key: 'platenHeight', label: 'Flat Platen Height', type: 'number', unitKind: 'length', defaultMmOrVal: 203, min: 120, max: 280, step: 5 },
    { key: 'framePlateThick', label: 'Chassis Plate Thickness', type: 'number', unitKind: 'length', defaultMmOrVal: 12, min: 6, max: 20, step: 1 },
  ],
  'press-brake-kit': [
    {
      key: 'punchStyle',
      label: 'Upper Punch Profile',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'gooseneck',
      options: [
        { value: 'gooseneck', label: 'Gooseneck Return-Flange Punch' },
        { value: 'straight-acute', label: 'Straight 85° Heavy Wedge Punch' },
      ],
    },
    {
      key: 'sheetAlloy',
      label: 'Target Workpiece Alloy',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'mild-steel',
      options: [
        { value: 'mild-steel', label: 'Mild Steel (A36 / 1018)' },
        { value: 'aluminum-5052', label: 'Aluminum 5052-H32' },
        { value: 'stainless-304', label: '304 Stainless Steel' },
      ],
    },
    { key: 'pressTons', label: 'Shop Press Rating (US Tons)', type: 'number', unitKind: 'ton', defaultMmOrVal: 20, min: 10, max: 60, step: 2 },
    { key: 'bendWidth', label: 'Max Bend Width', type: 'number', unitKind: 'length', defaultMmOrVal: 450, min: 150, max: 900, step: 10 },
    { key: 'sheetThick', label: 'Max Sheet Thickness', type: 'number', unitKind: 'length', defaultMmOrVal: 4.8, min: 1.0, max: 12.7, step: 0.2 },
    { key: 'vOpening', label: 'Bottom V-Die Opening', type: 'number', unitKind: 'length', defaultMmOrVal: 38, min: 10, max: 100, step: 2 },
    { key: 'guidePostDia', label: 'Guide Post Diameter', type: 'number', unitKind: 'length', defaultMmOrVal: 25, min: 16, max: 40, step: 1 },
  ],
  'bead-roller-frame': [
    {
      key: 'driveStyle',
      label: 'Drive Architecture',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'spur-gear-crank',
      options: [
        { value: 'spur-gear-crank', label: 'Meshing Spur Gears + Handwheel' },
        { value: 'chain-reduction', label: '2:1 Chain Reduction + Foot Motor Ready' },
      ],
    },
    {
      key: 'sheetAlloy',
      label: 'Target Sheet Material',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'mild-steel',
      options: [
        { value: 'mild-steel', label: 'Mild Steel (18–16 ga)' },
        { value: 'aluminum-3003', label: 'Aluminum 3003 / 5052' },
      ],
    },
    { key: 'throatDepth', label: 'Throat Depth', type: 'number', unitKind: 'length', defaultMmOrVal: 610, min: 300, max: 1050, step: 15 },
    { key: 'maxSheetThick', label: 'Max Sheet Gauge', type: 'number', unitKind: 'length', defaultMmOrVal: 1.5, min: 0.6, max: 3.0, step: 0.1 },
    { key: 'shaftDia', label: 'Drive Shaft Diameter', type: 'number', unitKind: 'length', defaultMmOrVal: 22, min: 18, max: 35, step: 1 },
    { key: 'plateThick', label: 'Frame Side Plate Thickness', type: 'number', unitKind: 'length', defaultMmOrVal: 16, min: 10, max: 25, step: 1 },
    { key: 'dieOD', label: 'Bead Roll Die OD', type: 'number', unitKind: 'length', defaultMmOrVal: 60, min: 45, max: 85, step: 2 },
  ],
  'dimple-die-set': [
    {
      key: 'dieStyle',
      label: 'Die Operation Type',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'flared-hole-dimple',
      options: [
        { value: 'flared-hole-dimple', label: 'Pre-Drilled Hole Flare Die' },
        { value: 'punch-and-flare', label: 'Combination Knockout Punch + Flare' },
      ],
    },
    {
      key: 'driveMethod',
      label: 'Actuation Method',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'hydraulic-press',
      options: [
        { value: 'hydraulic-press', label: 'Hydraulic Shop Press / Arbor Press' },
        { value: 'draw-bolt-manual', label: 'Center Grade-10.9 Draw Bolt + Thrust Bearing' },
      ],
    },
    {
      key: 'sheetAlloy',
      label: 'Sheet Alloy',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'mild-steel',
      options: [
        { value: 'mild-steel', label: 'Mild Steel (1018 / CR)' },
        { value: 'aluminum-5052', label: 'Aluminum 5052-H32' },
        { value: 'stainless-304', label: '304 Stainless Steel' },
      ],
    },
    { key: 'holeDia', label: 'Nominal Pilot Hole OD', type: 'number', unitKind: 'length', defaultMmOrVal: 50.8, min: 16, max: 127, step: 1 },
    { key: 'sheetThick', label: 'Sheet Thickness', type: 'number', unitKind: 'length', defaultMmOrVal: 2.0, min: 0.8, max: 5.0, step: 0.2 },
    { key: 'flareAngleDeg', label: 'Cone Flare Angle (deg)', type: 'number', unitKind: 'angle', defaultMmOrVal: 40, min: 30, max: 50, step: 1 },
    { key: 'flareDepth', label: 'Flange Flare Depth', type: 'number', unitKind: 'length', defaultMmOrVal: 6.5, min: 3.0, max: 14.0, step: 0.5 },
  ],
  'slip-roll': [
    {
      key: 'sheetAlloy',
      label: 'Target Sheet Alloy',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'mild-steel',
      options: [
        { value: 'mild-steel', label: 'Mild Steel Sheet' },
        { value: 'aluminum-5052', label: 'Aluminum 5052' },
        { value: 'stainless-304', label: '304 Stainless' },
      ],
    },
    { key: 'rollWidth', label: 'Working Roll Width', type: 'number', unitKind: 'length', defaultMmOrVal: 610, min: 300, max: 1300, step: 20 },
    { key: 'sheetThick', label: 'Max Sheet Thickness', type: 'number', unitKind: 'length', defaultMmOrVal: 1.6, min: 0.6, max: 4.0, step: 0.1 },
    { key: 'rollDia', label: 'Roll Diameter (All 3 Rolls)', type: 'number', unitKind: 'length', defaultMmOrVal: 50, min: 30, max: 95, step: 2 },
    { key: 'targetCylDia', label: 'Target Cylinder OD', type: 'number', unitKind: 'length', defaultMmOrVal: 180, min: 60, max: 800, step: 10 },
    { key: 'gearRatio', label: 'Hand-Crank Gear Ratio', type: 'number', unitKind: 'ratio', defaultMmOrVal: 3.0, min: 1.0, max: 6.0, step: 0.5 },
  ],
  'planishing-hammer': [
    {
      key: 'hammerDrive',
      label: 'Hammer Head Type',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'pneumatic-air-head',
      options: [
        { value: 'pneumatic-air-head', label: 'Pneumatic Air-Hammer Head (Foot Pedal)' },
        { value: 'mechanical-eccentric', label: 'Electric Motor Eccentric Reciprocator' },
      ],
    },
    { key: 'throatDepth', label: 'Throat Depth', type: 'number', unitKind: 'length', defaultMmOrVal: 610, min: 350, max: 950, step: 15 },
    { key: 'throatHeight', label: 'Throat Vertical Clearance', type: 'number', unitKind: 'length', defaultMmOrVal: 460, min: 280, max: 700, step: 15 },
    { key: 'spineSize', label: 'Spine RHS Box Size', type: 'number', unitKind: 'length', defaultMmOrVal: 100, min: 65, max: 150, step: 5 },
    { key: 'spineWall', label: 'Spine Wall Thickness', type: 'number', unitKind: 'length', defaultMmOrVal: 6.0, min: 3.2, max: 12.0, step: 0.5 },
    { key: 'airPsi', label: 'Operating Air Pressure (PSI)', type: 'number', unitKind: 'psi', defaultMmOrVal: 90, min: 45, max: 120, step: 5 },
    { key: 'anvilCrownR', label: 'Primary Lower Anvil Crown R', type: 'number', unitKind: 'length', defaultMmOrVal: 150, min: 50, max: 600, step: 10 },
  ],
  'rotary-draw-bender': [
    {
      key: 'driveMode',
      label: 'Bending Actuation',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'manual-ratchet-lever',
      options: [
        { value: 'manual-ratchet-lever', label: 'Manual Ratchet Degree Arm + Cheater Bar' },
        { value: 'hydraulic-ram-10t', label: 'Air-Over-Hydraulic 10-Ton Ram Conversion' },
      ],
    },
    {
      key: 'tubeAlloy',
      label: 'Tube Material',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'erw-mild-steel',
      options: [
        { value: 'erw-mild-steel', label: 'DOM / ERW Mild Steel' },
        { value: 'chromoly-4130', label: '4130 Chromoly Cage Tube' },
        { value: 'aluminum-6061', label: '6061-T6 Aluminum Tube' },
      ],
    },
    { key: 'tubeOD', label: 'Max Tube OD', type: 'number', unitKind: 'length', defaultMmOrVal: 44.5, min: 19, max: 63.5, step: 1 },
    { key: 'tubeWall', label: 'Tube Wall Thickness', type: 'number', unitKind: 'length', defaultMmOrVal: 3.0, min: 1.2, max: 6.0, step: 0.2 },
    { key: 'clr', label: 'Die Centerline Radius (CLR)', type: 'number', unitKind: 'length', defaultMmOrVal: 140, min: 65, max: 260, step: 5 },
    { key: 'armPlateThick', label: 'Main Swing Arm Plate Thickness', type: 'number', unitKind: 'length', defaultMmOrVal: 16, min: 10, max: 25, step: 1 },
    { key: 'pivotPinDia', label: 'Main Center Pivot Pin Dia', type: 'number', unitKind: 'length', defaultMmOrVal: 25.4, min: 19, max: 40, step: 1 },
  ],
  'h-frame-press': [
    {
      key: 'ramStyle',
      label: 'Hydraulic Ram Configuration',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'air-hydraulic-cyl',
      options: [
        { value: 'air-hydraulic-cyl', label: 'Fixed Top Cylinder + Hand/Air Pump' },
        { value: 'bottle-jack-spring', label: 'Spring-Return Sliding Bottle Jack Carriage' },
      ],
    },
    { key: 'pressTons', label: 'Rated Press Tonnage (US Tons)', type: 'number', unitKind: 'ton', defaultMmOrVal: 20, min: 10, max: 60, step: 2 },
    { key: 'insideWidth', label: 'Clear Width Between Uprights', type: 'number', unitKind: 'length', defaultMmOrVal: 600, min: 380, max: 1100, step: 20 },
    { key: 'uprightSize', label: 'Upright C-Channel Height', type: 'number', unitKind: 'length', defaultMmOrVal: 100, min: 75, max: 200, step: 5 },
    { key: 'bolsterHeight', label: 'Bolster C-Channel Height', type: 'number', unitKind: 'length', defaultMmOrVal: 125, min: 80, max: 230, step: 5 },
    { key: 'bolsterPinDia', label: 'Bolster Support Pin Dia (×2)', type: 'number', unitKind: 'length', defaultMmOrVal: 25.4, min: 16, max: 45, step: 1 },
    { key: 'ramStroke', label: 'Hydraulic Ram Stroke', type: 'number', unitKind: 'length', defaultMmOrVal: 160, min: 100, max: 300, step: 10 },
  ],
  'weld-positioner': [
    {
      key: 'posMode',
      label: 'Machine Architecture',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'bench-turntable',
      options: [
        { value: 'bench-turntable', label: 'Tilting Worm-Geared Weld Turntable' },
        { value: 'chassis-rotisserie', label: 'Counterbalanced Chassis / Frame Rotisserie' },
      ],
    },
    { key: 'loadMassKg', label: 'Max Workpiece Weight', type: 'number', unitKind: 'mass', defaultMmOrVal: 65, min: 10, max: 900, step: 5 },
    { key: 'cgOffset', label: 'Workpiece CG Offset from Axis', type: 'number', unitKind: 'length', defaultMmOrVal: 120, min: 25, max: 450, step: 10 },
    { key: 'tableDia', label: 'Faceplate / Chuck Diameter', type: 'number', unitKind: 'length', defaultMmOrVal: 300, min: 150, max: 600, step: 15 },
    { key: 'targetRpm', label: 'Rotary Weld Speed (RPM)', type: 'number', unitKind: 'rpm', defaultMmOrVal: 2.5, min: 0.3, max: 12, step: 0.1 },
    { key: 'gearRatio', label: 'Worm Reduction Ratio (:1)', type: 'number', unitKind: 'ratio', defaultMmOrVal: 60, min: 20, max: 100, step: 5 },
    { key: 'spindleDia', label: 'Main Spindle Shaft Dia', type: 'number', unitKind: 'length', defaultMmOrVal: 35, min: 20, max: 70, step: 2 },
  ],
  'bench-lever-shear': [
    {
      key: 'bladeSteel',
      label: 'Shear Blade Tool Steel',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'd2-tool-steel',
      options: [
        { value: 'd2-tool-steel', label: 'D2 Air-Hardening Tool Steel (60 HRC)' },
        { value: 'o1-tool-steel', label: 'O1 Oil-Hardening Tool Steel (58 HRC)' },
      ],
    },
    { key: 'maxPlateThick', label: 'Max Mild Steel Plate Thickness', type: 'number', unitKind: 'length', defaultMmOrVal: 5.0, min: 1.6, max: 10.0, step: 0.5 },
    { key: 'bladeLength', label: 'Cutting Blade Length', type: 'number', unitKind: 'length', defaultMmOrVal: 200, min: 120, max: 350, step: 10 },
    { key: 'handleLen', label: 'Operating Lever Length', type: 'number', unitKind: 'length', defaultMmOrVal: 820, min: 450, max: 1400, step: 20 },
    { key: 'linkageRatio', label: 'Compound Linkage / Gear Ratio', type: 'number', unitKind: 'ratio', defaultMmOrVal: 11.0, min: 2.0, max: 24.0, step: 0.5 },
    { key: 'rakeAngleDeg', label: 'Upper Blade Rake Angle (deg)', type: 'number', unitKind: 'angle', defaultMmOrVal: 9, min: 4, max: 16, step: 0.5 },
    { key: 'pivotBoltDia', label: 'Main Pivot Bolt Diameter', type: 'number', unitKind: 'length', defaultMmOrVal: 20, min: 12, max: 32, step: 1 },
  ],
  'fixture-welding-table': [
    {
      key: 'holeGrid',
      label: 'Fixture Bore & Grid Standard',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: '16mm-50grid',
      options: [
        { value: '16mm-50grid', label: 'System 16 (Ø16 mm on 50 mm Grid)' },
        { value: '16mm-100grid', label: 'System 16 Economy (Ø16 mm on 100 mm Grid)' },
        { value: '5-8in-2in-grid', label: 'Imperial 5/8" (Ø15.88 mm on 2" Grid)' },
      ],
    },
    { key: 'tableLength', label: 'Table Length', type: 'number', unitKind: 'length', defaultMmOrVal: 1200, min: 600, max: 2400, step: 50 },
    { key: 'tableWidth', label: 'Table Width', type: 'number', unitKind: 'length', defaultMmOrVal: 800, min: 450, max: 1500, step: 50 },
    { key: 'topPlateThick', label: 'Top Plate Thickness', type: 'number', unitKind: 'length', defaultMmOrVal: 10, min: 6, max: 20, step: 1 },
    { key: 'ribDepth', label: 'Torsion Box Rib Depth', type: 'number', unitKind: 'length', defaultMmOrVal: 100, min: 60, max: 180, step: 10 },
    { key: 'ribSpacing', label: 'Internal Rib Bay Pitch', type: 'number', unitKind: 'length', defaultMmOrVal: 200, min: 100, max: 350, step: 25 },
    { key: 'loadMassKg', label: 'Max Workpiece Load', type: 'number', unitKind: 'mass', defaultMmOrVal: 450, min: 100, max: 2500, step: 50 },
  ],
  'lathe-ball-turner': [
    {
      key: 'mountStyle',
      label: 'Lathe Saddle Mount',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'compound-post',
      options: [
        { value: 'compound-post', label: 'Replaces Compound Slide (Central Spigot)' },
        { value: 'cross-slide-tslot', label: 'Direct Cross-Slide T-Slot Base Plate' },
      ],
    },
    {
      key: 'toolbitType',
      label: 'Cutting Insert / Toolbit',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'ccmt-carbide-insert',
      options: [
        { value: 'ccmt-carbide-insert', label: 'CCMT06 / DCMT Positive Carbide Insert' },
        { value: 'hss-3-8-bit', label: '3/8" (10 mm) Hand-Ground HSS Square Bit' },
      ],
    },
    { key: 'centerHeight', label: 'Lathe Center Height Above Slide', type: 'number', unitKind: 'length', defaultMmOrVal: 68, min: 35, max: 140, step: 1 },
    { key: 'maxBallDia', label: 'Max Sphere Diameter Capacity', type: 'number', unitKind: 'length', defaultMmOrVal: 50, min: 16, max: 110, step: 2 },
    { key: 'pivotDia', label: 'Rotary Pivot Shaft Dia', type: 'number', unitKind: 'length', defaultMmOrVal: 25, min: 16, max: 45, step: 1 },
    { key: 'armThick', label: 'Swinging Tool Arm Thickness', type: 'number', unitKind: 'length', defaultMmOrVal: 16, min: 10, max: 28, step: 1 },
    { key: 'handleLen', label: 'Sweep Handle Length', type: 'number', unitKind: 'length', defaultMmOrVal: 180, min: 110, max: 300, step: 10 },
  ],
  'axle-narrowing-jig': [
    {
      key: 'axleFamily',
      label: 'Differential / Axle Housing Family',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'ford-9',
      options: [
        { value: 'ford-9', label: 'Ford 9" (3.062" / 3.250" Carrier Journal)' },
        { value: 'atlas-english', label: 'Ford Atlas / English Rally Axle' },
        { value: 'gm-12-bolt', label: 'GM 10-Bolt / 12-Bolt Muscle Axle' },
        { value: 'dana-44-60', label: 'Dana 44 / 60 Heavy 4×4 & Drag Axle' },
      ],
    },
    {
      key: 'baseRailSection',
      label: 'Jig Base Spine Beam',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: '120x60-rhs',
      options: [
        { value: '100x50-rhs', label: '100×50×5 mm RHS Light Bench Spine' },
        { value: '120x60-rhs', label: '120×60×6 mm RHS Pro Shop Spine' },
        { value: '150x75-ibeam', label: '150×75 Heavy PFC / I-Beam Spine' },
      ],
    },
    { key: 'flangeWidth', label: 'Target Housing Flange-to-Flange Width', type: 'number', unitKind: 'length', defaultMmOrVal: 1350, min: 950, max: 1850, step: 10 },
    { key: 'barDia', label: 'Ground Alignment Bar OD', type: 'number', unitKind: 'length', defaultMmOrVal: 38.1, min: 25.4, max: 60, step: 2 },
    { key: 'carrierBoreDia', label: 'Diff Carrier Bearing Journal OD', type: 'number', unitKind: 'length', defaultMmOrVal: 77.8, min: 55, max: 105, step: 0.5 },
    { key: 'endBearingOd', label: 'Axle-End Bearing Housing Bore', type: 'number', unitKind: 'length', defaultMmOrVal: 80.0, min: 58, max: 105, step: 0.5 },
    { key: 'tubeOd', label: 'Axle Tube Outer Diameter', type: 'number', unitKind: 'length', defaultMmOrVal: 76.2, min: 55, max: 102, step: 1 },
  ],
  'louvre-press-frame': [
    {
      key: 'driveStyle',
      label: 'Punch Ram Drive Unit',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'air-hyd-8t',
      options: [
        { value: 'air-hyd-8t', label: '8-Ton Air-Over-Hydraulic Foot Ram (Fast)' },
        { value: 'bottle-jack-12t', label: '12-Ton Inverted Hydraulic Ram + Return Springs' },
        { value: 'manual-lever', label: 'Heavy Manual Compound Toggle Lever' },
      ],
    },
    {
      key: 'sheetAlloy',
      label: 'Primary Bonnet / Panel Material',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'mild-steel',
      options: [
        { value: 'mild-steel', label: 'Mild Steel (18–16 ga CR4)' },
        { value: 'aluminum-3003', label: 'Aluminum 3003 / 5052 Coachbuilding' },
        { value: 'stainless-304', label: '304 Stainless Sheet' },
      ],
    },
    { key: 'throatDepth', label: 'C-Frame Throat Depth (Half-Bonnet Reach)', type: 'number', unitKind: 'length', defaultMmOrVal: 760, min: 450, max: 1250, step: 25 },
    { key: 'louvreWidth', label: 'Max Louvre Die Width', type: 'number', unitKind: 'length', defaultMmOrVal: 76.2, min: 38, max: 127, step: 2 },
    { key: 'maxSheetThick', label: 'Max Sheet Thickness', type: 'number', unitKind: 'length', defaultMmOrVal: 1.5, min: 0.8, max: 2.5, step: 0.1 },
    { key: 'spineDepth', label: 'C-Frame Spine Section Depth', type: 'number', unitKind: 'length', defaultMmOrVal: 200, min: 140, max: 320, step: 10 },
    { key: 'plateThick', label: 'Twin C-Plate / Web Thickness', type: 'number', unitKind: 'length', defaultMmOrVal: 16, min: 10, max: 25, step: 1 },
  ],
};

export const EXTENDED_TOOL_PRESETS: Record<ExtendedToolMakingId, ExtendedToolPreset[]> = {
  'belt-grinder-2x72': [
    {
      id: 'grinder-2hp-platen',
      label: '2 HP 3450 RPM Flat Platen',
      paramsMm: { workArmMode: 'flat-platen', motorHp: 2, motorRpm: 3450, driveWheelDia: 127, contactWheelDia: 50.8, platenHeight: 203, framePlateThick: 12 },
    },
    {
      id: 'grinder-3hp-contact',
      label: '3 HP 10" Contact Wheel',
      paramsMm: { workArmMode: 'contact-wheel', motorHp: 3, motorRpm: 3450, driveWheelDia: 152, contactWheelDia: 254, platenHeight: 203, framePlateThick: 16 },
    },
  ],
  'press-brake-kit': [
    {
      id: 'brake-20t-450',
      label: '20-Ton 450mm Gooseneck',
      paramsMm: { punchStyle: 'gooseneck', sheetAlloy: 'mild-steel', pressTons: 20, bendWidth: 450, sheetThick: 4.8, vOpening: 38, guidePostDia: 25 },
    },
    {
      id: 'brake-50t-600',
      label: '50-Ton 600mm Heavy Plate',
      paramsMm: { punchStyle: 'straight-acute', sheetAlloy: 'mild-steel', pressTons: 50, bendWidth: 600, sheetThick: 8.0, vOpening: 64, guidePostDia: 32 },
    },
  ],
  'bead-roller-frame': [
    {
      id: 'bead-24in',
      label: '24" (610mm) Shop Frame',
      paramsMm: { driveStyle: 'spur-gear-crank', sheetAlloy: 'mild-steel', throatDepth: 610, maxSheetThick: 1.5, shaftDia: 22, plateThick: 16, dieOD: 60 },
    },
    {
      id: 'bead-36in-hd',
      label: '36" (915mm) Deep-Throat HD',
      paramsMm: { driveStyle: 'chain-reduction', sheetAlloy: 'mild-steel', throatDepth: 915, maxSheetThick: 1.8, shaftDia: 25, plateThick: 20, dieOD: 65 },
    },
  ],
  'dimple-die-set': [
    {
      id: 'dimple-2in-press',
      label: '2" (50.8mm) Press Dimple',
      paramsMm: { dieStyle: 'flared-hole-dimple', driveMethod: 'hydraulic-press', sheetAlloy: 'mild-steel', holeDia: 50.8, sheetThick: 2.0, flareAngleDeg: 40, flareDepth: 6.5 },
    },
    {
      id: 'dimple-1-5in-bolt',
      label: '1.5" (38mm) Draw-Bolt Alu',
      paramsMm: { dieStyle: 'punch-and-flare', driveMethod: 'draw-bolt-manual', sheetAlloy: 'aluminum-5052', holeDia: 38.1, sheetThick: 2.5, flareAngleDeg: 45, flareDepth: 5.5 },
    },
  ],
  'slip-roll': [
    {
      id: 'slip-24in-16ga',
      label: '24" (610mm) 16ga Bench',
      paramsMm: { sheetAlloy: 'mild-steel', rollWidth: 610, sheetThick: 1.6, rollDia: 50, targetCylDia: 180, gearRatio: 3.0 },
    },
    {
      id: 'slip-48in-hd',
      label: '48" (1220mm) Floor HD',
      paramsMm: { sheetAlloy: 'mild-steel', rollWidth: 1220, sheetThick: 2.0, rollDia: 75, targetCylDia: 300, gearRatio: 4.5 },
    },
  ],
  'planishing-hammer': [
    {
      id: 'planish-24in-air',
      label: '24" Pneumatic Benchtop',
      paramsMm: { hammerDrive: 'pneumatic-air-head', throatDepth: 610, throatHeight: 460, spineSize: 100, spineWall: 6, airPsi: 90, anvilCrownR: 150 },
    },
    {
      id: 'planish-32in-floor',
      label: '32" Floor Deep-Throat',
      paramsMm: { hammerDrive: 'mechanical-eccentric', throatDepth: 810, throatHeight: 560, spineSize: 125, spineWall: 8, airPsi: 95, anvilCrownR: 250 },
    },
  ],
  'rotary-draw-bender': [
    {
      id: 'bender-1-75-cage',
      label: '1.75" Roll-Cage Ratchet',
      paramsMm: { driveMode: 'manual-ratchet-lever', tubeAlloy: 'erw-mild-steel', tubeOD: 44.5, tubeWall: 3.0, clr: 140, armPlateThick: 16, pivotPinDia: 25.4 },
    },
    {
      id: 'bender-2in-hyd',
      label: '2" Chromoly Hydraulic 10T',
      paramsMm: { driveMode: 'hydraulic-ram-10t', tubeAlloy: 'chromoly-4130', tubeOD: 50.8, tubeWall: 3.2, clr: 165, armPlateThick: 19, pivotPinDia: 31.8 },
    },
  ],
  'h-frame-press': [
    {
      id: 'press-20t-shop',
      label: '20-Ton Standard Shop Press',
      paramsMm: { ramStyle: 'air-hydraulic-cyl', pressTons: 20, insideWidth: 600, uprightSize: 100, bolsterHeight: 125, bolsterPinDia: 25.4, ramStroke: 160 },
    },
    {
      id: 'press-50t-hd',
      label: '50-Ton Wide Fabrication Press',
      paramsMm: { ramStyle: 'air-hydraulic-cyl', pressTons: 50, insideWidth: 850, uprightSize: 150, bolsterHeight: 180, bolsterPinDia: 35, ramStroke: 220 },
    },
  ],
  'weld-positioner': [
    {
      id: 'pos-turntable-65',
      label: '65 kg Tilting TIG Turntable',
      paramsMm: { posMode: 'bench-turntable', loadMassKg: 65, cgOffset: 120, tableDia: 300, targetRpm: 2.5, gearRatio: 60, spindleDia: 35 },
    },
    {
      id: 'pos-rotisserie-600',
      label: '600 kg Chassis Rotisserie',
      paramsMm: { posMode: 'chassis-rotisserie', loadMassKg: 600, cgOffset: 220, tableDia: 450, targetRpm: 0.6, gearRatio: 80, spindleDia: 55 },
    },
  ],
  'bench-lever-shear': [
    {
      id: 'shear-160mm-3mm',
      label: '160mm (6") 3mm Bench Sheet Shear',
      paramsMm: { bladeSteel: 'o1-tool-steel', maxPlateThick: 3.0, bladeLength: 160, handleLen: 650, linkageRatio: 6.0, rakeAngleDeg: 9, pivotBoltDia: 16 },
    },
    {
      id: 'shear-200mm-5mm',
      label: '200mm (8") 5mm Plate Shear',
      paramsMm: { bladeSteel: 'd2-tool-steel', maxPlateThick: 5.0, bladeLength: 200, handleLen: 820, linkageRatio: 11.0, rakeAngleDeg: 9, pivotBoltDia: 20 },
    },
    {
      id: 'shear-300mm-6mm',
      label: '300mm (12") Heavy Floor Shear',
      paramsMm: { bladeSteel: 'd2-tool-steel', maxPlateThick: 6.5, bladeLength: 300, handleLen: 1150, linkageRatio: 18.0, rakeAngleDeg: 9, pivotBoltDia: 24 },
    },
  ],
  'fixture-welding-table': [
    {
      id: 'table-1200x800',
      label: '1200×800 System-16 Bench',
      paramsMm: { holeGrid: '16mm-50grid', tableLength: 1200, tableWidth: 800, topPlateThick: 10, ribDepth: 100, ribSpacing: 200, loadMassKg: 450 },
    },
    {
      id: 'table-4x8-imp',
      label: '4×8 ft (2400×1200) 5/8" HD',
      paramsMm: { holeGrid: '5-8in-2in-grid', tableLength: 2400, tableWidth: 1200, topPlateThick: 16, ribDepth: 150, ribSpacing: 250, loadMassKg: 1500 },
    },
  ],
  'lathe-ball-turner': [
    {
      id: 'ball-mini-lathe',
      label: '10×22 / 12×36 Compound Mount',
      paramsMm: { mountStyle: 'compound-post', toolbitType: 'ccmt-carbide-insert', centerHeight: 68, maxBallDia: 50, pivotDia: 25, armThick: 16, handleLen: 180 },
    },
    {
      id: 'ball-heavy-lathe',
      label: '14×40 Heavy Cross-Slide Mount',
      paramsMm: { mountStyle: 'cross-slide-tslot', toolbitType: 'hss-3-8-bit', centerHeight: 95, maxBallDia: 85, pivotDia: 35, armThick: 22, handleLen: 240 },
    },
  ],
  'axle-narrowing-jig': [
    {
      id: 'axle-escort-atlas',
      label: 'Ford Atlas / English Rally (1270mm)',
      paramsMm: { axleFamily: 'atlas-english', baseRailSection: '100x50-rhs', flangeWidth: 1270, barDia: 38.1, carrierBoreDia: 68.0, endBearingOd: 72.0, tubeOd: 63.5 },
    },
    {
      id: 'axle-ford9-street',
      label: 'Ford 9" Narrowed Street/Drag (1350mm)',
      paramsMm: { axleFamily: 'ford-9', baseRailSection: '120x60-rhs', flangeWidth: 1350, barDia: 38.1, carrierBoreDia: 77.8, endBearingOd: 80.0, tubeOd: 76.2 },
    },
    {
      id: 'axle-dana60-hd',
      label: 'Dana 44 / 60 Heavy 4×4 (1550mm)',
      paramsMm: { axleFamily: 'dana-44-60', baseRailSection: '150x75-ibeam', flangeWidth: 1550, barDia: 50.8, carrierBoreDia: 88.9, endBearingOd: 88.9, tubeOd: 88.9 },
    },
  ],
  'louvre-press-frame': [
    {
      id: 'louvre-30in-8t',
      label: '30" (760mm) Bonnet Air-Hyd 8T',
      paramsMm: { driveStyle: 'air-hyd-8t', sheetAlloy: 'mild-steel', throatDepth: 760, louvreWidth: 76.2, maxSheetThick: 1.5, spineDepth: 200, plateThick: 16 },
    },
    {
      id: 'louvre-42in-12t',
      label: '42" (1065mm) Deep-Throat Pro 12T',
      paramsMm: { driveStyle: 'bottle-jack-12t', sheetAlloy: 'mild-steel', throatDepth: 1065, louvreWidth: 101.6, maxSheetThick: 1.6, spineDepth: 250, plateThick: 20 },
    },
    {
      id: 'louvre-24in-alu',
      label: '24" (610mm) Alloy Coachbuilder',
      paramsMm: { driveStyle: 'air-hyd-8t', sheetAlloy: 'aluminum-3003', throatDepth: 610, louvreWidth: 76.2, maxSheetThick: 2.0, spineDepth: 170, plateThick: 12 },
    },
  ],
};

export function getDefaultExtendedParams(
  toolId: ExtendedToolMakingId,
  unit: UnitSystem
): Record<string, number | string> {
  const schema = EXTENDED_TOOL_PARAM_SCHEMAS[toolId];
  const out: Record<string, number | string> = {};
  for (const field of schema) {
    if (field.type === 'select' || typeof field.defaultMmOrVal === 'string') {
      out[field.key] = field.defaultMmOrVal;
    } else {
      out[field.key] = convertParamFromMm(field.defaultMmOrVal, field.unitKind, unit);
    }
  }
  return out;
}

export function convertParamFromMm(
  valMm: number,
  kind: ExtParamUnitKind,
  unit: UnitSystem
): number {
  if (kind === 'length') {
    const v = unit === 'in' ? valMm / 25.4 : valMm;
    return Number(v.toFixed(unit === 'in' ? 3 : 1));
  }
  if (kind === 'mass') {
    const v = unit === 'in' ? valMm * 2.20462 : valMm;
    return Number(v.toFixed(0));
  }
  return valMm;
}

export function convertParamToMm(
  val: number,
  kind: ExtParamUnitKind,
  unit: UnitSystem
): number {
  if (kind === 'length') return unit === 'in' ? val * 25.4 : val;
  if (kind === 'mass') return unit === 'in' ? val / 2.20462 : val;
  return val;
}

export function convertExtendedParamsUnits(
  toolId: ToolMakingToolId,
  extParams: Record<string, number | string> | undefined,
  nextUnit: UnitSystem
): Record<string, number | string> | undefined {
  if (!extParams || !isExtendedToolId(toolId)) return extParams;
  const schema = EXTENDED_TOOL_PARAM_SCHEMAS[toolId];
  const prevUnit: UnitSystem = nextUnit === 'in' ? 'mm' : 'in';
  const next: Record<string, number | string> = { ...extParams };
  for (const field of schema) {
    if (field.type === 'number' && typeof next[field.key] === 'number') {
      const valMm = convertParamToMm(next[field.key] as number, field.unitKind, prevUnit);
      next[field.key] = convertParamFromMm(valMm, field.unitKind, nextUnit);
    }
  }
  return next;
}

export function getExtendedPresetParamsInUnit(
  toolId: ExtendedToolMakingId,
  presetId: string,
  unit: UnitSystem
): Record<string, number | string> {
  const presets = EXTENDED_TOOL_PRESETS[toolId];
  const preset = presets.find((p) => p.id === presetId) ?? presets[0];
  const schema = EXTENDED_TOOL_PARAM_SCHEMAS[toolId];
  const out: Record<string, number | string> = {};
  for (const f of schema) {
    const raw = preset.paramsMm[f.key] ?? f.defaultMmOrVal;
    if (f.type === 'select' || typeof raw === 'string') {
      out[f.key] = raw;
    } else {
      out[f.key] = convertParamFromMm(raw, f.unitKind, unit);
    }
  }
  return out;
}

const STANDARD_STRUCTURAL_HT: HeatTreatSpec = {
  alloyName: 'Mild Steel (A36 / S275) Frame + 4140 Pre-Hard Shafts',
  targetHrc: '28–32 HRC (Shafts/Pins) · As-Welded Frame',
  preheatC: '150 °C on plate > 16 mm before MIG/TIG welding',
  austenitizeC: 'N/A (4140 TG&P supplied pre-hardened)',
  quenchMedium: 'Still air cool after tack-balanced welding',
  temperSchedule: 'Stress-relieve or line-bore bearing housings after final welding',
  distortionNote: 'Stitch-weld alternating sides with dummy alignment shafts installed.',
};

const TOOL_STEEL_DIE_HT: HeatTreatSpec = {
  alloyName: '4140 Pre-Hard or D2 / O1 Tool Steel Dies',
  targetHrc: '56–60 HRC (Working Edges & Cones)',
  preheatC: '650 °C (soak 20 min)',
  austenitizeC: '815 °C (O1) / 1010 °C (D2)',
  quenchMedium: 'Warm Oil (O1) or Forced Air (D2)',
  temperSchedule: 'Double temper 2× 2 hr @ 205 °C',
  distortionNote: 'Leave 0.25 mm grind allowance on bores and locating shanks before hardening.',
};

function makeBaseResult(
  toolId: ExtendedToolMakingId,
  summary: ExtendedMachineSummary,
  bom: ToolBillItem[],
  machiningOps: MachiningStepSpec[],
  warnings: string[],
  massKg: number,
  heatTreat: HeatTreatSpec,
  slidingFitClearance: string,
  pinFitSpec: string,
  forceKN = 0
): ToolMakingResult {
  return {
    toolId,
    cartridgeCount: 1,
    totalSlidingBlocks: 0,
    housingBlockWidth: 0,
    housingBlockHeight: 0,
    housingBlockDepth: 0,
    jawHalfWidth: 0,
    jawHalfHeight: 0,
    jawHalfDepth: 0,
    wedgeRampRun: 0,
    wedgeRampRise: 0,
    wedgeSlopeRatio: 0,
    mechanicalAdvantage: 1,
    horizontalSlidePerStroke: 0,
    recommendedRamForceKN: Number(forceKN.toFixed(1)),
    recommendedRamForceTons: Number((forceKN / 8.896).toFixed(1)),
    effectiveJawClampKN: Number(forceKN.toFixed(1)),
    serrationToothCountPerHalf: 0,
    springWireDia: 0,
    springFreeLength: 0,
    springSolidLength: 0,
    springCompressionTravel: 0,
    springBindClearance: 0,
    slidingFitClearance,
    pinFitSpec,
    joggleHorizontalClearance: 0,
    joggleTransitionAngleDeg: 0,
    joggleArcAllowance: 0,
    beadFemaleWidth: 0,
    beadFemaleDepth: 0,
    beadDrawStrainPct: 0,
    beadGuidePinDia: 0,
    extendedSummary: summary,
    totalFinishedMassKg: Number(massKg.toFixed(1)),
    totalRawStockMassKg: Number((massKg * 1.18).toFixed(1)),
    heatTreatJaw: heatTreat,
    heatTreatHousing: STANDARD_STRUCTURAL_HT,
    bom,
    machiningOps,
    warnings,
  };
}

export function calculateExtendedToolMaking(
  input: ToolMakingInput,
  unit: UnitSystem
): ToolMakingResult {
  const toolId = input.toolId as ExtendedToolMakingId;
  const schema = EXTENDED_TOOL_PARAM_SCHEMAS[toolId];
  const fromMm = unit === 'in' ? 1 / 25.4 : 1;
  const dec = unit === 'in' ? 3 : 1;
  const fmtL = (mm: number, d = dec) => `${(mm * fromMm).toFixed(d)} ${unit}`;
  const fmtM = (kg: number) =>
    unit === 'in' ? `${(kg * 2.20462).toFixed(0)} lb` : `${kg.toFixed(0)} kg`;

  // Extract all parameters normalized to mm / kg / native units
  const pNum: Record<string, number> = {};
  const pStr: Record<string, string> = {};
  for (const field of schema) {
    const raw = input.extParams?.[field.key];
    if (field.type === 'select') {
      pStr[field.key] = typeof raw === 'string' ? raw : String(field.defaultMmOrVal);
    } else {
      const defVal = Number(field.defaultMmOrVal);
      if (typeof raw === 'number' && Number.isFinite(raw)) {
        pNum[field.key] = convertParamToMm(raw, field.unitKind, unit);
      } else {
        pNum[field.key] = defVal;
      }
    }
  }

  const warnings: string[] = [];

  // =========================================================================
  // 1. 2×72 BELT GRINDER CHASSIS
  // =========================================================================
  if (toolId === 'belt-grinder-2x72') {
    const mode = pStr.workArmMode;
    const hp = Math.max(0.5, pNum.motorHp);
    const rpm = Math.max(1000, pNum.motorRpm);
    const driveOD = Math.max(70, pNum.driveWheelDia);
    const contactOD = Math.max(25, pNum.contactWheelDia);
    const platenH = Math.max(120, pNum.platenHeight);
    const plateT = Math.max(6, pNum.framePlateThick);

    const beltSpeedMs = (Math.PI * (driveOD / 1000) * rpm) / 60;
    const beltSfpm = Math.round(beltSpeedMs * 196.85);
    const motorWatts = hp * 745.7;
    const driveTorqueNm = Number((motorWatts / ((2 * Math.PI * rpm) / 60)).toFixed(1));
    const beltPullN = Math.round(driveTorqueNm / (driveOD / 2000));
    const tensionSpringN = Math.max(160, Math.round(beltPullN * 1.8));
    const nominalBeltMm = 1828.8; // 72"
    const wheelReachMm = Math.round(
      Math.max(240, (nominalBeltMm - Math.PI * (driveOD * 0.5 + contactOD * 0.5) - platenH * 1.2) * 0.42)
    );
    const trackingTravelMm = 38;
    const massKg = Number(((plateT * 0.52 * 0.36 * 7850) / 1000 + hp * 11.5 + 14).toFixed(1));

    if (beltSfpm > 5600) {
      warnings.push(
        `Belt speed (${beltSfpm} SFPM) is very aggressive — great for ceramic belts on thick steel, but add a VFD so thin blades/aluminum don't overheat.`
      );
    }
    if (beltSfpm < 2200) {
      warnings.push(
        `Belt speed (${beltSfpm} SFPM) is slow for ceramic hogging belts; consider a Ø${fmtL(152, 1)} drive wheel or 3450 RPM motor.`
      );
    }

    const summary: ExtendedMachineSummary = {
      toolId,
      title: '2×72 Belt Grinder Chassis',
      shortTitle: '2×72 Belt Grinder',
      subtitle: `${hp} HP @ ${rpm} RPM · ${beltSfpm} SFPM · ${mode === 'flat-platen' ? 'Flat Platen' : mode === 'contact-wheel' ? 'Contact Wheel' : 'Small Wheel'}`,
      viewportTitle: `2×72 Belt Grinder (${mode === 'flat-platen' ? 'Flat Platen' : mode === 'contact-wheel' ? `Ø${fmtL(contactOD, 1)} Contact Wheel` : 'Small Wheel Fork'})`,
      viewportSubMeta: `· ${beltSfpm} SFPM (${beltSpeedMs.toFixed(1)} m/s) · ${hp} HP · Drive Ø${fmtL(driveOD, 1)} · Plate ${fmtL(plateT, 1)}`,
      exportSummary: `${beltSfpm} SFPM · ${hp} HP · Drive Ø${fmtL(driveOD, 1)}`,
      slug: `belt-grinder-2x72-${mode}`,
      diagramTitle: '2×72 BELT GRINDER CHASSIS, WHEEL STACK & BELT TRACKING GEOMETRY',
      diagramSubtitle: 'Side Belt Loop & Tension Arm Kinematics (left) · Wheel Alignment & Platen Assembly (right)',
      specCardTitle: 'Belt Speed, Tension Arm & Motor Mount Check',
      shopNote: 'Bond a 5 mm Pyroceram ceramic glass platen liner onto the steel platen with high-temp silicone + bottom steel ledge so the belt runs dead flat and cool.',
      kpis: [
        { label: 'Belt Surface Speed', value: `${beltSfpm} SFPM`, subtext: `${beltSpeedMs.toFixed(1)} m/s @ ${rpm} RPM`, accent: 'blue' },
        { label: 'Drive Torque / Pull', value: `${driveTorqueNm} Nm`, subtext: `Belt pull ${beltPullN} N · Tension ${tensionSpringN} N`, accent: 'slate' },
        { label: 'Tooling Arm Reach', value: fmtL(wheelReachMm, 0), subtext: `72" (1829 mm) belt · ±${fmtL(trackingTravelMm, 0)} slot`, accent: 'emerald' },
        { label: 'Chassis Weldment Mass', value: fmtM(massKg), subtext: `${fmtL(plateT, 1)} laser-cut plate + ${hp} HP`, accent: 'slate' },
      ],
      specs: [
        { label: 'Drive Wheel OD & Bore', value: `Ø${fmtL(driveOD, 1)} · Ø15.88 mm (5/8") Keyed`, highlight: 'blue' },
        { label: 'Tracking Crown Wheel', value: `Ø${fmtL(101.6, 1)} × 58 mm (1.5° Crown, 6204-2RS)` },
        { label: 'Tooling Arm Receiver', value: '50×50×5 mm RHS (40×40 Solid Bar Slide)', highlight: 'emerald' },
        { label: 'Motor Frame Pattern', value: hp >= 2 ? 'NEMA 56C Face Mount (or IEC 90 B5)' : 'NEMA 56C Face Mount' },
        { label: 'Tension Actuator', value: `${tensionSpringN} N Gas Strut or Die Spring` },
        { label: 'Platen / Wheel Spec', value: mode === 'flat-platen' ? `${fmtL(platenH, 0)} × 52 mm Platen + 2× Ø50.8 Idlers` : `Ø${fmtL(contactOD, 1)} × 52 mm 70A Rubber Wheel` },
      ],
      metrics: { beltSfpm, beltSpeedMs: Number(beltSpeedMs.toFixed(1)), driveOD, contactOD, platenH, plateT, wheelReachMm, mode, hp },
    };

    const bom: ToolBillItem[] = [
      { itemNo: 1, partName: 'Laser-Cut Main Chassis & Motor Faceplate', qty: 2, material: 'Mild Steel Plate', rawStockSize: `${fmtL(380, 0)} × ${fmtL(320, 0)} × ${fmtL(plateT, 1)}`, finishedSize: `NEMA 56C bore + tooling receiver slots`, toleranceSpec: '±0.2 mm laser / plasma clean', notes: 'Weld square to 50×50×5 RHS receiver tube' },
      { itemNo: 2, partName: 'Solid Tooling Arm & Tracking Pivot Arm', qty: 2, material: '1018 Cold-Rolled Bar', rawStockSize: `40 × 40 × ${fmtL(wheelReachMm + 160, 0)}`, finishedSize: 'Sliding fit in 50×50×5 RHS receiver', toleranceSpec: '0.25 mm shim/knob lock clearance', notes: 'Add M12 brass-tipped locking handles' },
      { itemNo: 3, partName: 'Machined 6061 Drive, Tracking & Platen Wheels', qty: 4, material: '6061-T6 Billet Alu', rawStockSize: `Drive Ø${fmtL(driveOD, 0)} + Track Ø102 + 2× Ø51`, finishedSize: '58 mm wide · 6204-2RS bearing pockets', toleranceSpec: 'H7 bearing press fit · 1.5° crown on tracker', notes: 'Broach 3/16" keyway on drive wheel hub' },
      { itemNo: 4, partName: 'Flat Platen Plate + Pyroceram Glass Liner', qty: 1, material: '1018 Steel + 5 mm Pyroceram', rawStockSize: `${fmtL(platenH, 0)} × 52 × 12 mm`, finishedSize: 'Slotted M10 angle-adjust ears + ledge', toleranceSpec: 'Flatness < 0.1 mm across platen face', notes: 'Always include steel bottom catch shelf under glass' },
      { itemNo: 5, partName: `${hp} HP TEFC Motor + Tension Gas Strut`, qty: 1, material: '3-Ph TEFC + VFD (optional)', rawStockSize: `${hp} HP ${rpm} RPM · ${tensionSpringN} N Strut`, finishedSize: `Belt speed ${beltSfpm} SFPM`, toleranceSpec: 'Coplanar wheel alignment ±0.3 mm', notes: 'Wire VFD inside dust-sealed NEMA 4X enclosure' },
    ];

    const machiningOps: MachiningStepSpec[] = [
      { opNumber: 'OP 10', operation: 'Cut & Assemble Main Chassis Plates + Tooling Receiver', machine: 'CNC Plasma/Laser + MIG', workholding: 'Flat welding table + 1-2-3 blocks', datumAndTolerance: 'Receiver square to motor face ±0.25°', instruction: `Bolt the NEMA 56C face holes, tack the ${fmtL(plateT, 1)} chassis plates to the 50×50 RHS receiver tube, and verify zero twist before final stitch welds.` },
      { opNumber: 'OP 20', operation: 'Turn Drive Wheel, Crowned Tracker & Idler Wheels', machine: 'Engine Lathe + Keyway Broach', workholding: '3-jaw chuck + arbor', datumAndTolerance: 'Bearing bores Ø47.00 H7 (6204-2RS)', instruction: `Turn drive wheel to Ø${fmtL(driveOD, 1)} with 0.5° light crown; turn tracking wheel Ø102 mm with 1.5° barrel crown so the 2" belt self-centers reliably.` },
      { opNumber: 'OP 30', operation: 'Build Pivoting Tracking Hinge & Tension Strut Mount', machine: 'Vertical Mill + Drill Press', workholding: 'Mill vise', datumAndTolerance: 'Hinge zero-play M12 shoulder bolt', instruction: `Install fine-thread M10 tracking knob behind the crowned wheel hinge and anchor the ${tensionSpringN} N tension strut for quick belt swaps.` },
      { opNumber: 'OP 40', operation: 'Coplanar Wheel Alignment & Test Run', machine: 'Bench Assembly', workholding: 'Straightedge across wheel faces', datumAndTolerance: 'All 4 wheel centerlines within ±0.3 mm', instruction: 'Lay a machined straightedge across drive, platen, and tracking wheels, shim axle spacers until dead coplanar, and test track a 120-grit belt by hand before powering on.' },
    ];

    return makeBaseResult(toolId, summary, bom, machiningOps, warnings, massKg, STANDARD_STRUCTURAL_HT, '6204-2RS H7 Press Fit', 'M12 Shoulder Pivot', beltPullN / 1000);
  }

  // =========================================================================
  // 2. SHOP PRESS BRAKE CONVERSION KIT
  // =========================================================================
  if (toolId === 'press-brake-kit') {
    const punchStyle = pStr.punchStyle;
    const alloy = pStr.sheetAlloy;
    const pressTons = Math.max(8, pNum.pressTons);
    const bendW = Math.max(120, pNum.bendWidth);
    const sheetT = Math.max(0.8, pNum.sheetThick);
    const vOpen = Math.max(sheetT * 5, pNum.vOpening);
    const postDia = Math.max(14, pNum.guidePostDia);

    const utsMpa = alloy === 'stainless-304' ? 620 : alloy === 'aluminum-5052' ? 230 : 410;
    const reqForceN = (1.33 * utsMpa * bendW * sheetT * sheetT) / vOpen;
    const reqForceKN = reqForceN / 1000;
    const reqTons = reqForceKN / 8.896;
    const utilPct = Math.round((reqTons / pressTons) * 100);
    const vRatio = Number((vOpen / sheetT).toFixed(1));
    const minFlangeMm = Number((vOpen * 0.7).toFixed(1));
    const insideBendR = Number((vOpen * 0.16).toFixed(1));
    const punchThickMm = Math.max(16, Math.round(sheetT * 3.5));
    const punchHeightMm = punchStyle === 'gooseneck' ? 125 : 95;
    // Deflection of upper punch beam across bendW
    const I_punch = (punchThickMm * Math.pow(punchHeightMm, 3)) / 12;
    const beamDeflMm = Number(((5 * reqForceN * Math.pow(bendW, 3)) / (384 * 205000 * I_punch)).toFixed(3));
    const massKg = Number(((bendW / 1000) * (punchThickMm * punchHeightMm * 2.1 + 75 * 55) * 7.85 / 1000 + 8).toFixed(1));

    if (utilPct > 85) {
      warnings.push(
        `Required bending force (${reqTons.toFixed(1)} US Tons) uses ${utilPct}% of your ${pressTons}T press; widen the V-die opening or reduce bend width.`
      );
    }
    if (vRatio < 6) {
      warnings.push(`V-die ratio (${vRatio}×T) is tighter than the 6×–8× rule and risks cracking or overloading the punch tip.`);
    }

    const summary: ExtendedMachineSummary = {
      toolId,
      title: 'Shop Press Brake Conversion Kit',
      shortTitle: 'Press Brake Kit',
      subtitle: `${pressTons}T Press · ${fmtL(bendW, 0)} × ${fmtL(sheetT, 2)} · V=${fmtL(vOpen, 1)} (${vRatio}×T)`,
      viewportTitle: `Press Brake Kit (${punchStyle === 'gooseneck' ? 'Gooseneck Punch' : 'Straight 85° Punch'} · ${fmtL(bendW, 0)})`,
      viewportSubMeta: `· Req ${reqTons.toFixed(1)}T / ${pressTons}T (${utilPct}%) · V-Die ${fmtL(vOpen, 1)} · Inside R ${fmtL(insideBendR, 1)}`,
      exportSummary: `${reqTons.toFixed(1)}T / ${pressTons}T · ${fmtL(bendW, 0)} × ${fmtL(sheetT, 2)}`,
      slug: `press-brake-kit-${punchStyle}`,
      diagramTitle: 'SHOP PRESS BRAKE CONVERSION — GOOSENECK PUNCH, V-DIE & GUIDE POSTS',
      diagramSubtitle: 'Front Elevation & Return Spring Guide Posts (left) · Cross-Section V-Die Air Bend (right)',
      specCardTitle: 'Air-Bend Tonnage, V-Die Ratio & Punch Rigidity',
      shopNote: 'Weld two 50×50×8 mm angle irons nose-to-nose inside a heavy channel base to build a distortion-free multi-V die without needing a massive shaper.',
      kpis: [
        { label: 'Required Bend Tonnage', value: `${reqTons.toFixed(1)} Tons`, subtext: `${reqForceKN.toFixed(1)} kN (${utilPct}% of ${pressTons}T press)`, accent: utilPct > 85 ? 'amber' : 'blue' },
        { label: 'V-Die Opening & Ratio', value: `${fmtL(vOpen, 1)}`, subtext: `${vRatio}×T · Min flange ${fmtL(minFlangeMm, 1)}`, accent: 'emerald' },
        { label: 'Natural Inside Radius', value: fmtL(insideBendR, 2), subtext: `Punch beam bow ${fmtL(beamDeflMm, 3)}`, accent: 'slate' },
        { label: 'Kit Assembly Mass', value: fmtM(massKg), subtext: `2× Ø${fmtL(postDia, 1)} spring guide posts`, accent: 'slate' },
      ],
      specs: [
        { label: 'Punch Blade Spec', value: `${fmtL(punchThickMm, 0)} × ${fmtL(punchHeightMm, 0)} × ${fmtL(bendW, 0)} 4140`, highlight: 'blue' },
        { label: 'Punch Tip Radius', value: `R${fmtL(Math.max(1.5, sheetT * 0.8), 1)} · 85° Included (Allows Overbend)` },
        { label: 'Bottom V-Die Opening', value: `${fmtL(vOpen, 1)} (85°–88° Angle) · Min Flange ${fmtL(minFlangeMm, 1)}`, highlight: 'emerald' },
        { label: 'Guide Post & Bushings', value: `2× Ø${fmtL(postDia, 1)} TG&P + Bronze Flanged Bushings` },
        { label: 'Return Die Springs', value: `2× Heavy Red Die Springs (Ø${fmtL(postDia + 18, 0)} × 150 mm)` },
        { label: 'Ram Coupling Cup', value: 'Ø52 mm ID Machined Collar + M10 Set Screw' },
      ],
      metrics: { reqTons: Number(reqTons.toFixed(1)), pressTons, bendW, sheetT, vOpen, postDia, punchStyle, insideBendR },
    };

    const bom: ToolBillItem[] = [
      { itemNo: 1, partName: `${punchStyle === 'gooseneck' ? 'Gooseneck' : 'Straight 85°'} Upper Punch Blade + Backing Spine`, qty: 1, material: '4140 Pre-Hard Plate', rawStockSize: `${fmtL(bendW + 20, 0)} × ${fmtL(punchHeightMm, 0)} × ${fmtL(punchThickMm, 0)}`, finishedSize: `85° tip R${fmtL(Math.max(1.5, sheetT * 0.8), 1)}`, toleranceSpec: 'Tip straightness ±0.15 mm', notes: 'Can be segmented into removable box-brake fingers' },
      { itemNo: 2, partName: 'Heavy Bottom V-Die & Backing Base Plate', qty: 1, material: '4140 Bar or Welded Angle-in-Channel', rawStockSize: `${fmtL(bendW + 90, 0)} × 100 × 55 mm`, finishedSize: `V-opening ${fmtL(vOpen, 1)} × 88°`, toleranceSpec: 'Centered directly below punch ±0.2 mm', notes: 'Relief-groove V apex 3 mm deep so sharp bends bottom cleanly' },
      { itemNo: 3, partName: 'Ground Guide Posts & Bronze Bushings', qty: 2, material: '1045 TG&P + SAE 660 Bronze', rawStockSize: `Ø${fmtL(postDia, 1)} × 280 mm`, finishedSize: 'Sliding H7/g6 fit in upper carrier', toleranceSpec: 'Parallel within 0.1 mm over stroke', notes: 'Prevents ram twist during off-center bends' },
      { itemNo: 4, partName: 'Heavy Compression Return Springs', qty: 2, material: 'Chrome-Silicon Die Spring', rawStockSize: `ID Ø${fmtL(postDia + 4, 0)} × 150 mm Free`, finishedSize: 'Auto-retracts punch off workpiece', toleranceSpec: 'Max 35% deflection', notes: 'Sleeve directly over guide posts' },
      { itemNo: 5, partName: 'Press Ram Receiver Cup & Fasteners', qty: 1, material: 'Mild Steel DOM Tube', rawStockSize: 'Ø65 OD × Ø52 ID × 55 mm', finishedSize: 'Welded centered on upper carrier bar', toleranceSpec: 'Slip fit onto hydraulic ram nose', notes: 'Add M10 lock bolt for safe ram retention' },
    ];

    const machiningOps: MachiningStepSpec[] = [
      { opNumber: 'OP 10', operation: 'Machine / Bevel Upper Punch & Relief-Cut Gooseneck', machine: 'Vertical Mill + CNC Plasma', workholding: 'Angled mill vise (42.5°)', datumAndTolerance: '85° tip symmetry ±0.15 mm', instruction: `Mill 42.5° chamfers on both sides of the ${fmtL(punchThickMm, 0)} 4140 blade and blend tip radius R${fmtL(Math.max(1.5, sheetT * 0.8), 1)}.` },
      { opNumber: 'OP 20', operation: 'Fabricate Bottom V-Die & Base Plate', machine: 'Vertical Mill / MIG Welder', workholding: 'Clamp punch into V-groove during tacking', datumAndTolerance: `V-opening ${fmtL(vOpen, 1)} ±0.2 mm`, instruction: 'Seat the upper punch inside the bottom V-die jaws while welding to the heavy base plate so upper and lower tooling self-align.' },
      { opNumber: 'OP 30', operation: 'Line-Bore Upper Carrier Bushings & Press Guide Posts', machine: 'Vertical Mill', workholding: 'Clamp upper and lower plates together', datumAndTolerance: 'Post center-to-center ±0.08 mm', instruction: `Bore both Ø${fmtL(postDia, 1)} post pockets through upper and lower bars clamped together so guide posts glide effortlessly.` },
      { opNumber: 'OP 40', operation: 'Install Return Springs & Test Bend Calibration', machine: 'Hydraulic Shop Press', workholding: 'Centered on bolster pins', datumAndTolerance: '90° test coupon ±1° springback', instruction: 'Test bend a narrow scrap strip first to verify zero binding and check springback allowance before full-width bends.' },
    ];

    return makeBaseResult(toolId, summary, bom, machiningOps, warnings, massKg, TOOL_STEEL_DIE_HT, 'H7/g6 Bronze Guide Bushings', `2× Ø${fmtL(postDia, 1)} Guide Posts`, reqForceKN);
  }

  // =========================================================================
  // 3. MANUAL BEAD ROLLER FRAME
  // =========================================================================
  if (toolId === 'bead-roller-frame') {
    const driveStyle = pStr.driveStyle;
    const alloy = pStr.sheetAlloy;
    const throat = Math.max(250, pNum.throatDepth);
    const maxT = Math.max(0.6, pNum.maxSheetThick);
    const shaftDia = Math.max(16, pNum.shaftDia);
    const plateT = Math.max(8, pNum.plateThick);
    const dieOD = Math.max(40, pNum.dieOD);

    const utsMpa = alloy === 'aluminum-3003' ? 160 : 380;
    const beadLoadN = Math.max(900, 1.4 * utsMpa * maxT * maxT * 2.2);
    const beadLoadKN = beadLoadN / 1000;
    // Gusseted C-frame spine beam (plate + 50×50×5 RHS upper/lower stiffener)
    const armH = 115;
    const I_arm = (plateT * Math.pow(armH, 3)) / 12 + 2 * 480000; // plate + welded RHS stiffener
    const throatFlexMm = Number(((2 * beadLoadN * Math.pow(throat, 3)) / (3 * 205000 * I_arm)).toFixed(2));
    const crankTorqueNm = Number(((beadLoadN * 0.22 * (dieOD / 2000)) * (driveStyle === 'chain-reduction' ? 0.55 : 1)).toFixed(1));
    const shaftBendingMpa = (beadLoadN * 55 * 32) / (Math.PI * Math.pow(shaftDia, 3));
    const shaftFos = Number((520 / Math.max(15, shaftBendingMpa)).toFixed(2));
    const massKg = Number(((plateT * (throat + 160) * 320 * 7850) / 1e9 + 15).toFixed(1));

    if (throatFlexMm > 1.8) {
      warnings.push(
        `Throat spread (${fmtL(throatFlexMm, 2)}) exceeds ideal crisp-bead limit; weld a 50×50×5 mm RHS spine along top & bottom edges of the C-plate.`
      );
    }

    const summary: ExtendedMachineSummary = {
      toolId,
      title: 'Manual Bead Roller Frame',
      shortTitle: 'Bead Roller Frame',
      subtitle: `${fmtL(throat, 0)} Throat · ${fmtL(maxT, 2)} ${alloy === 'aluminum-3003' ? 'Alu' : 'Steel'} · Ø${fmtL(shaftDia, 1)} Shafts`,
      viewportTitle: `Manual Bead Roller Frame (${fmtL(throat, 0)} Throat · ${driveStyle === 'spur-gear-crank' ? 'Geared Handwheel' : '2:1 Chain Drive'})`,
      viewportSubMeta: `· Shafts Ø${fmtL(shaftDia, 1)} @ ${fmtL(dieOD, 1)} c-c · Flex ${fmtL(throatFlexMm, 2)} · Crank ${crankTorqueNm} Nm`,
      exportSummary: `${fmtL(throat, 0)} Throat · Ø${fmtL(shaftDia, 1)} Shafts · Flex ${fmtL(throatFlexMm, 2)}`,
      slug: `bead-roller-frame-${Math.round(throat)}mm`,
      diagramTitle: 'DEEP-THROAT BEAD ROLLER FRAME, SHAFT BEARINGS & GEAR DRIVE',
      diagramSubtitle: 'Side C-Frame & Welded RHS Stiffening Spine (left) · Rear Meshing Gears & Die Axis (right)',
      specCardTitle: 'Throat Rigidity, Shaft Spacing & Gear Torque',
      shopNote: 'Add a 25 mm thick removable nose spacer block and bronze gib strip on the pivoting upper shaft housing so the dies never scissor sideways under heavy steel.',
      kpis: [
        { label: 'Throat Spread Deflection', value: fmtL(throatFlexMm, 2), subtext: `At ${beadLoadKN.toFixed(1)} kN bead load`, accent: throatFlexMm <= 1.5 ? 'emerald' : 'amber' },
        { label: 'Drive Shafts & Spacing', value: `Ø${fmtL(shaftDia, 1)}`, subtext: `Nominal c-c ${fmtL(dieOD, 1)} · FOS ${shaftFos}×`, accent: 'blue' },
        { label: 'Handwheel / Crank Torque', value: `${crankTorqueNm} Nm`, subtext: driveStyle === 'chain-reduction' ? '2:1 chain reduction' : '1:1 meshing Mod-2.5 gears', accent: 'slate' },
        { label: 'Stiffened Frame Mass', value: fmtM(massKg), subtext: `${fmtL(plateT, 1)} plate + RHS spine`, accent: 'slate' },
      ],
      specs: [
        { label: 'Main C-Frame Plate', value: `${fmtL(plateT, 1)} Mild Steel + 50×50×5 RHS Perimeter Truss`, highlight: 'blue' },
        { label: 'Upper & Lower Shafts', value: `2× Ø${fmtL(shaftDia, 1)} × ${fmtL(throat + 190, 0)} 4140 Keyed (6 mm Key)` },
        { label: 'Shaft Centerline Offset', value: `${fmtL(dieOD, 1)} Nominal (0 to +14 mm Screw Adjust)`, highlight: 'emerald' },
        { label: 'Shaft Bearings', value: '4× SAE 660 Oil-Impregnated Bronze Bushings + Zerks' },
        { label: 'Synchronizing Gears', value: driveStyle === 'chain-reduction' ? '2× 24T Mod-2.5 Gears + 2:1 #40 Chain Stage' : '2× 24T Mod-2.5 Meshing Steel Spur Gears' },
        { label: 'Die Compatibility', value: `Fits FormMet Bead Dies & Standard Ø${fmtL(shaftDia, 1)} Rolls` },
      ],
      metrics: { throat, maxT, shaftDia, plateT, dieOD, throatFlexMm, driveStyle },
    };

    const bom: ToolBillItem[] = [
      { itemNo: 1, partName: 'Deep-Throat C-Frame Side Plate + RHS Stiffening Spine', qty: 1, material: 'Mild Steel Plate + 50×50×5 RHS', rawStockSize: `${fmtL(throat + 180, 0)} × 340 × ${fmtL(plateT, 1)}`, finishedSize: `Throat ${fmtL(throat, 0)} × 140 mm jaw gap`, toleranceSpec: 'Flatness < 0.5 mm after welding', notes: 'Weld RHS truss along top, back, and bottom edges to eliminate twist' },
      { itemNo: 2, partName: 'Upper & Lower Keyed Drive Shafts', qty: 2, material: '4140 TG&P Ground Shafting', rawStockSize: `Ø${fmtL(shaftDia, 1)} × ${fmtL(throat + 195, 0)}`, finishedSize: 'M12 nose thread + 6 mm keyways both ends', toleranceSpec: 'h6 journal fit · Runout < 0.05 mm', notes: 'Cut generous keyway for quick bead-die swaps' },
      { itemNo: 3, partName: 'Bronze Bearing Blocks + Pivoting Upper Tension Block', qty: 4, material: '1018 Steel + SAE 660 Bronze', rawStockSize: '50 × 50 × 45 mm Blocks', finishedSize: `Bore Ø${fmtL(shaftDia, 1)} H7`, toleranceSpec: 'Line-bored coaxial ±0.08 mm', notes: 'Upper front block slides vertically under M16 T-handle screw' },
      { itemNo: 4, partName: 'Synchronized Spur Gears & Handwheel / Crank', qty: 1, material: '1045 Induction-Hardened Gears', rawStockSize: `2× 24T Mod-2.5 (PCD ${fmtL(dieOD, 1)}) + Ø380 Wheel`, finishedSize: 'Keyed to rear shaft tails', toleranceSpec: '0.15 mm backlash across adjustment range', notes: 'Larger Ø380 mm steering-style wheel improves feed control' },
      { itemNo: 5, partName: 'M16 Fine-Pitch Depth Adjust Screw & Quick-Release', qty: 1, material: '4140 Threaded Rod + Bronze Nut', rawStockSize: 'M16×1.5 × 130 mm + T-Bar', finishedSize: '14 mm vertical die engagement travel', toleranceSpec: 'Includes axial thrust washer', notes: 'Add dial index collar for repeatable multi-pass beads' },
    ];

    const machiningOps: MachiningStepSpec[] = [
      { opNumber: 'OP 10', operation: 'Cut C-Frame Plate & Stitch-Weld RHS Box Spine', machine: 'CNC Plasma + MIG Welder', workholding: 'Clamped flat to welding table', datumAndTolerance: 'Frame twist < 0.4 mm over throat', instruction: `Cut the ${fmtL(throat, 0)} C-plate and weld 50×50×5 RHS stiffeners around the outside perimeter in short alternating stitches.` },
      { opNumber: 'OP 20', operation: 'Bore Bronze Bearing Housings & Weld to Frame', machine: 'Engine Lathe + Vertical Mill', workholding: 'Line-up dummy shaft across front & rear', datumAndTolerance: `Shaft c-c ${fmtL(dieOD, 1)} ±0.1 mm`, instruction: 'Slide a ground dummy shaft through both front and rear bearing housings while welding them onto the C-frame so shafts sit dead coaxial.' },
      { opNumber: 'OP 30', operation: 'Machine Drive Shafts, Nose Threads & Keyways', machine: 'Engine Lathe + Vertical Mill', workholding: 'Between centers / collet block', datumAndTolerance: 'Keyway width 6.00 H9', instruction: `Turn die shoulders, thread noses M12×1.75 for die locknuts, and mill drive keyways on both Ø${fmtL(shaftDia, 1)} shafts.` },
      { opNumber: 'OP 40', operation: 'Fit Synchronizing Gears, Tension Screw & Depth Fence', machine: 'Bench Assembly', workholding: 'Mounted on heavy pedestal stand', datumAndTolerance: 'Zero axial play on lower shaft', instruction: 'Shim lower shaft with bronze thrust washers, mesh rear gears with 0.15 mm backlash, and install adjustable sheet edge-guide fence.' },
    ];

    return makeBaseResult(toolId, summary, bom, machiningOps, warnings, massKg, STANDARD_STRUCTURAL_HT, 'H7/g6 SAE 660 Bronze', `Ø${fmtL(shaftDia, 1)} 4140 Shafts`, beadLoadKN);
  }

  // =========================================================================
  // 4. DIMPLE DIE & FLARE PUNCH SET
  // =========================================================================
  if (toolId === 'dimple-die-set') {
    const dieStyle = pStr.dieStyle;
    const driveMethod = pStr.driveMethod;
    const alloy = pStr.sheetAlloy;
    const holeDia = Math.max(14, pNum.holeDia);
    const sheetT = Math.max(0.6, pNum.sheetThick);
    const angleDeg = Math.max(25, Math.min(55, pNum.flareAngleDeg));
    const depth = Math.max(2.5, pNum.flareDepth);

    const angleRad = (angleDeg * Math.PI) / 180;
    const flareOuterDia = Number((holeDia + (2 * depth) / Math.tan(angleRad)).toFixed(1));
    const dieBodyOD = Math.round(flareOuterDia + 22);
    const utsMpa = alloy === 'stainless-304' ? 620 : alloy === 'aluminum-5052' ? 230 : 410;
    // Hoop expansion + flange bending + optional shear knockout
    const flareForceN = Math.PI * holeDia * sheetT * utsMpa * (0.45 + 0.04 * (depth / sheetT));
    const punchKnockoutN = dieStyle === 'punch-and-flare' ? Math.PI * holeDia * sheetT * (utsMpa * 0.65) : 0;
    const peakForceKN = (flareForceN + punchKnockoutN) / 1000;
    const peakTons = peakForceKN / 8.896;
    const radialThinPct = Number((((flareOuterDia - holeDia) / holeDia) * 32).toFixed(1));
    const drawBoltDia = holeDia >= 45 ? 19.05 : 16; // 3/4"-16 or M16
    const drawBoltAreaMm2 = Math.PI * Math.pow(drawBoltDia * 0.82, 2) * 0.25;
    const drawBoltCapacityKN = (drawBoltAreaMm2 * 940) / 1000; // Grade 10.9 proof
    const boltFos = Number((drawBoltCapacityKN / Math.max(1, peakForceKN)).toFixed(2));
    const coneClearanceMm = Number((sheetT + 0.15).toFixed(2));
    const massKg = Number(((Math.PI * Math.pow(dieBodyOD / 2000, 2) * 0.072) * 7850).toFixed(2));

    if (driveMethod === 'draw-bolt-manual' && boltFos < 1.5) {
      warnings.push(
        `Draw-bolt safety factor (${boltFos}×) is low for ${peakTons.toFixed(1)}T load; switch to a hydraulic shop press or step up to a 1"-14 Grade B7 draw stud.`
      );
    }
    if (radialThinPct > 22) {
      warnings.push(
        `High edge hoop stretch (${radialThinPct}%) — deburr and polish the pilot hole edge thoroughly to prevent radial tearing during flaring.`
      );
    }

    const summary: ExtendedMachineSummary = {
      toolId,
      title: 'Dimple Die & Flare Punch Set',
      shortTitle: 'Dimple Die Set',
      subtitle: `Ø${fmtL(holeDia, 1)} Hole → Ø${fmtL(flareOuterDia, 1)} Flare @ ${angleDeg}° · ${peakTons.toFixed(1)}T`,
      viewportTitle: `Dimple Die Set (Ø${fmtL(holeDia, 1)} · ${angleDeg}° Flare · ${driveMethod === 'draw-bolt-manual' ? 'Draw Bolt' : 'Press Die'})`,
      viewportSubMeta: `· Outer Flare Ø${fmtL(flareOuterDia, 1)} · Force ${peakTons.toFixed(1)}T (${peakForceKN.toFixed(1)} kN) · Clear ${fmtL(coneClearanceMm, 2)}`,
      exportSummary: `Ø${fmtL(holeDia, 1)} Hole · ${angleDeg}° Flare · ${peakTons.toFixed(1)}T`,
      slug: `dimple-die-${Math.round(holeDia)}mm`,
      diagramTitle: 'CNC-TURNED DIMPLE DIE & FLARE PUNCH — MATCHED CONE GEOMETRY',
      diagramSubtitle: 'Cross-Section Male/Female Die Engagement (left) · Finished Lightening-Hole Profile (right)',
      specCardTitle: 'Forming Tonnage, Edge Thinning & Cone Clearance',
      shopNote: 'Always chamfer and sand the pre-drilled pilot hole smooth to 240 grit and brush heavy EP grease on the cone faces before pressing—micro-burrs trigger edge splits.',
      kpis: [
        { label: 'Required Forming Force', value: `${peakTons.toFixed(1)} Tons`, subtext: `${peakForceKN.toFixed(1)} kN (${dieStyle === 'punch-and-flare' ? 'punch + flare' : 'flare only'})`, accent: 'blue' },
        { label: 'Outer Flare & Die OD', value: `Ø${fmtL(flareOuterDia, 1)}`, subtext: `Die blank Ø${fmtL(dieBodyOD, 1)} · Depth ${fmtL(depth, 1)}`, accent: 'emerald' },
        { label: 'Cone Wall Clearance', value: fmtL(coneClearanceMm, 2), subtext: `Edge thinning ~${radialThinPct}%`, accent: radialThinPct > 22 ? 'amber' : 'slate' },
        { label: 'Draw Bolt / Heat Treat', value: driveMethod === 'draw-bolt-manual' ? `FOS ${boltFos}×` : '56–58 HRC', subtext: driveMethod === 'draw-bolt-manual' ? `Ø${fmtL(drawBoltDia, 1)} Gr 10.9 + thrust brg` : '4140 / O1 hardened pair', accent: 'slate' },
      ],
      specs: [
        { label: 'Male Pilot & Cone', value: `Pilot Ø${fmtL(holeDia - 0.25, 2)} · ${angleDeg}° Cone to Ø${fmtL(flareOuterDia, 1)}`, highlight: 'blue' },
        { label: 'Female Cavity & Shoulder', value: `Mouth Ø${fmtL(flareOuterDia + 2 * coneClearanceMm, 2)} · R${fmtL(sheetT * 1.5, 1)} Entry Fillet`, highlight: 'emerald' },
        { label: 'Die Height (Closed Stack)', value: `${fmtL(depth * 2 + 46, 0)} Overall (Flat Parallel Press Faces)` },
        { label: 'Center Draw Bore', value: `Ø${fmtL(drawBoltDia + 0.5, 1)} Thru-Hole + Needle Thrust Washer` },
        { label: 'Recommended Steel', value: '4140 Chromoly (Nitride/Oil Quench) or O1 Tool Steel' },
        { label: 'Lubrication Spec', value: 'Molybdenum Disulfide EP Paste on Both Cones' },
      ],
      metrics: { holeDia, flareOuterDia, dieBodyOD, depth, angleDeg, sheetT, peakTons: Number(peakTons.toFixed(1)), driveMethod },
    };

    const bom: ToolBillItem[] = [
      { itemNo: 1, partName: 'Male Flare Punch Die (Piloted)', qty: 1, material: '4140 Chromoly or O1 Steel', rawStockSize: `Ø${fmtL(dieBodyOD + 4, 0)} × 42 mm`, finishedSize: `Pilot Ø${fmtL(holeDia - 0.25, 2)} · ${angleDeg}° Cone`, toleranceSpec: 'Concentricity < 0.05 mm TIR', notes: 'Polish cone to 600 grit after heat treat to prevent galling' },
      { itemNo: 2, partName: 'Female Recessed Flare Die', qty: 1, material: '4140 Chromoly or O1 Steel', rawStockSize: `Ø${fmtL(dieBodyOD + 4, 0)} × 38 mm`, finishedSize: `Recess Ø${fmtL(flareOuterDia + 2 * coneClearanceMm, 2)} · ${angleDeg}°`, toleranceSpec: `Wall clearance ${fmtL(coneClearanceMm, 2)} uniform`, notes: 'Generous R3–R4 outer shoulder fillet prevents ring marks' },
      { itemNo: 3, partName: 'Hardened Draw Bolt + Needle Thrust Bearing', qty: 1, material: 'Grade 10.9 / B7 Stud + AXK Bearing', rawStockSize: `Ø${fmtL(drawBoltDia, 1)} Fine Thread × 130 mm`, finishedSize: `Proof capacity ${drawBoltCapacityKN.toFixed(0)} kN`, toleranceSpec: '2× Hardened thrust washers', notes: 'Allows on-vehicle flaring where a shop press cannot reach' },
      { itemNo: 4, partName: 'Hole-Saw / Bi-Metal Pilot Cutter Spec', qty: 1, material: 'Bi-Metal HSS or Annular Cutter', rawStockSize: `Nominal Ø${fmtL(holeDia, 1)}`, finishedSize: 'Deburr ID to 240 grit before pressing', toleranceSpec: 'Hole +0.0 / +0.4 mm', notes: 'Clean round pilot holes prevent radial edge splits' },
      { itemNo: 5, partName: 'Knurled OD Grip Band & Depth Witness Groove', qty: 2, material: 'Machined Feature', rawStockSize: 'On Male & Female ODs', finishedSize: 'Positive stop shoulder at full depth', toleranceSpec: '±0.1 mm axial stop', notes: 'Prevents over-coining sheet metal when bottomed' },
    ];

    const machiningOps: MachiningStepSpec[] = [
      { opNumber: 'OP 10', operation: 'Face, Drill Center Bore & Turn Male Pilot + Cone', machine: 'Engine Lathe (Compound Rest)', workholding: '3-jaw chuck + live center', datumAndTolerance: `Compound set to ${angleDeg}° ±0.25°`, instruction: `Turn OD to Ø${fmtL(dieBodyOD, 1)}, turn pilot step to Ø${fmtL(holeDia - 0.25, 2)}, and cut the ${angleDeg}° flare taper with compound rest.` },
      { opNumber: 'OP 20', operation: 'Bore Female Recess & Match-Turn Internal Cone', machine: 'Engine Lathe (Same Compound Setting)', workholding: '3-jaw chuck + boring bar', datumAndTolerance: `Clearance ${fmtL(coneClearanceMm, 2)} over sheet`, instruction: `Without changing the compound rest angle, bore the matching internal ${angleDeg}° cone and blend the mouth radius R${fmtL(sheetT * 1.5, 1)}.` },
      { opNumber: 'OP 30', operation: 'Heat-Treat & Polish Working Cone Faces', machine: 'Heat-Treat Kiln + Lathe Polishing', workholding: 'Oil quench + double temper 205 °C', datumAndTolerance: '56–58 HRC · 600-grit mirror finish', instruction: 'Harden and temper both dies, then spin-polish the cones with 400→600→1000 grit emery and oil.' },
      { opNumber: 'OP 40', operation: 'Test Flare Coupon & Inspect Edge Stretch', machine: 'Shop Press or Draw Bolt', workholding: 'Moly EP grease on cones', datumAndTolerance: 'Zero radial edge cracks', instruction: `Flare a test coupon of ${fmtL(sheetT, 2)} sheet and confirm crisp ${fmtL(depth, 1)} depth with smooth lip transitions.` },
    ];

    return makeBaseResult(toolId, summary, bom, machiningOps, warnings, massKg, TOOL_STEEL_DIE_HT, `Cone Clearance ${fmtL(coneClearanceMm, 2)}`, `Draw Stud Ø${fmtL(drawBoltDia, 1)}`, peakForceKN);
  }

  // =========================================================================
  // 5. 3-ROLL SHEET METAL SLIP ROLL
  // =========================================================================
  if (toolId === 'slip-roll') {
    const alloy = pStr.sheetAlloy;
    const width = Math.max(250, pNum.rollWidth);
    const sheetT = Math.max(0.5, pNum.sheetThick);
    const rollDia = Math.max(28, pNum.rollDia);
    const targetCyl = Math.max(rollDia * 1.3, pNum.targetCylDia);
    const gearRatio = Math.max(1, pNum.gearRatio);

    const sigmaY = alloy === 'stainless-304' ? 290 : alloy === 'aluminum-5052' ? 190 : 250;
    const minCylDia = Math.round(rollDia * 1.45);
    const bendMomentNmm = (sigmaY * width * sheetT * sheetT) / 4;
    const bendArmMm = rollDia * 0.85;
    const rollLoadN = (bendMomentNmm / bendArmMm) * 1.45;
    const rollLoadKN = rollLoadN / 1000;
    const I_roll = (Math.PI * Math.pow(rollDia, 4)) / 64;
    const rollDeflMm = Number(((5 * rollLoadN * Math.pow(width, 3)) / (384 * 205000 * I_roll)).toFixed(3));
    const crankTorqueNm = Number(((bendMomentNmm / 1000) * 1.35 / gearRatio).toFixed(1));
    const massKg = Number(((3 * Math.PI * Math.pow(rollDia / 2000, 2) * (width / 1000) * 7850) + 16).toFixed(1));

    if (rollDeflMm > 0.35) {
      warnings.push(
        `Center roll bow (${fmtL(rollDeflMm, 3)}) may cause slight barrel-shaping on full-width sheets; step up to Ø${fmtL(rollDia + 12, 0)} rolls or crown the upper roll +0.15 mm.`
      );
    }
    if (targetCyl < minCylDia) {
      warnings.push(
        `Target cylinder Ø${fmtL(targetCyl, 0)} is tighter than the minimum achievable Ø${fmtL(minCylDia, 0)} for Ø${fmtL(rollDia, 0)} rolls.`
      );
    }

    const summary: ExtendedMachineSummary = {
      toolId,
      title: '3-Roll Sheet Metal Slip Roll',
      shortTitle: 'Slip Roll',
      subtitle: `${fmtL(width, 0)} × ${fmtL(sheetT, 2)} · 3× Ø${fmtL(rollDia, 0)} Rolls · Swing-Out Latch`,
      viewportTitle: `3-Roll Slip Roll (${fmtL(width, 0)} Width · Ø${fmtL(rollDia, 0)} Rolls · Swing-Out Top)`,
      viewportSubMeta: `· Min Cyl Ø${fmtL(minCylDia, 0)} · Roll Bow ${fmtL(rollDeflMm, 3)} · ${gearRatio}:1 Geared Crank`,
      exportSummary: `${fmtL(width, 0)} × ${fmtL(sheetT, 2)} · Ø${fmtL(rollDia, 0)} Rolls`,
      slug: `slip-roll-${Math.round(width)}mm`,
      diagramTitle: 'ASYMMETRIC 3-ROLL SLIP ROLL — PINCH, REAR BEND & SWING-OUT LATCH',
      diagramSubtitle: 'End Profile Asymmetric Roll Triangle (left) · Front Elevation, Swing Latch & Gear Drive (right)',
      specCardTitle: 'Roll Bow Check, Min Cylinder & Swing-Out Latch',
      shopNote: 'Cut 3 wire-forming grooves (3 mm, 5 mm, 6 mm) on the right 40 mm of the lower and rear rolls so you can roll wired-edge buckets and round rod rings too.',
      kpis: [
        { label: 'Min Achievable Cylinder', value: `Ø${fmtL(minCylDia, 0)}`, subtext: `Target Ø${fmtL(targetCyl, 0)} · Swing-out top roll`, accent: 'blue' },
        { label: 'Center Roll Deflection', value: fmtL(rollDeflMm, 3), subtext: `Forming load ${rollLoadKN.toFixed(1)} kN`, accent: rollDeflMm <= 0.35 ? 'emerald' : 'amber' },
        { label: 'Geared Crank Torque', value: `${crankTorqueNm} Nm`, subtext: `${gearRatio}:1 reduction · Linked pinch rolls`, accent: 'slate' },
        { label: 'Machine Mass', value: fmtM(massKg), subtext: `3× Ø${fmtL(rollDia, 0)} × ${fmtL(width, 0)} 1045 rolls`, accent: 'slate' },
      ],
      specs: [
        { label: 'Upper Swing-Out Pinch Roll', value: `Ø${fmtL(rollDia, 1)} × ${fmtL(width, 0)} 1045 Ground + Latch Pivot`, highlight: 'blue' },
        { label: 'Lower Pinch & Rear Bend Rolls', value: `2× Ø${fmtL(rollDia, 1)} · Dual Thumbscrew Cam Adjusters`, highlight: 'emerald' },
        { label: 'Asymmetric Offset Geometry', value: `Rear bend roll inclined 32° for minimal flat lead-in` },
        { label: 'Wire Rolling Grooves', value: '3× Half-Round Grooves (Ø3, Ø5, Ø6.5 mm) on RH End' },
        { label: 'End Frame Cheek Plates', value: '2× 16 mm Laser-Cut Plates + Bottom Tie Channel' },
        { label: 'Drive Gear Train', value: `${gearRatio}:1 Hand-Crank Pinion → Coupled Pinch Gears` },
      ],
      metrics: { width, sheetT, rollDia, minCylDia, targetCyl, rollDeflMm, gearRatio },
    };

    const bom: ToolBillItem[] = [
      { itemNo: 1, partName: 'Precision Ground Upper, Lower & Rear Rolls', qty: 3, material: '1045 TG&P or 4140 Bar', rawStockSize: `Ø${fmtL(rollDia + 3, 0)} × ${fmtL(width + 110, 0)}`, finishedSize: `OD Ø${fmtL(rollDia, 1)} · Journals Ø${fmtL(rollDia * 0.48, 1)}`, toleranceSpec: 'TIR < 0.04 mm · Optional +0.1 mm crown', notes: 'Machine 3 wire grooves on RH end of lower/rear rolls' },
      { itemNo: 2, partName: 'LH & RH End Frame Cheek Plates + Swing-Out Latch', qty: 2, material: '16 mm Mild Steel Plate', rawStockSize: '260 × 220 × 16 mm', finishedSize: 'RH hinged top-roll latch + slotted rear roll track', toleranceSpec: 'Match-bored bearing centers ±0.1 mm', notes: 'RH top latch pivots up so closed cylinders slip straight off' },
      { itemNo: 3, partName: 'Bronze Journal Bushings & Eccentric Adjusters', qty: 6, material: 'SAE 660 Bronze + M12 Fine Screws', rawStockSize: `ID Ø${fmtL(rollDia * 0.48, 1)}`, finishedSize: 'Independent LH/RH screw adjust for cone rolling', toleranceSpec: 'H7/g6 smooth rotation', notes: 'Tilt rear roll slightly to roll tapered cones' },
      { itemNo: 4, partName: `${gearRatio}:1 Drive Spur Gear Set + Crank Handle`, qty: 1, material: '1045 Steel Spur Gears', rawStockSize: `2× Pitch Ø${fmtL(rollDia * 1.05, 0)} + Input Pinion`, finishedSize: 'Couples upper & lower pinch rolls in sync', toleranceSpec: 'Mod-2.5 · 0.15 mm backlash', notes: 'Upper gear disengages smoothly when top roll swings out' },
      { itemNo: 5, partName: 'Heavy Base Tie Channel & Bench Mounting Feet', qty: 1, material: '100×50×6 PFC Channel', rawStockSize: `${fmtL(width + 120, 0)} Long`, finishedSize: 'Zero-twist frame tie', toleranceSpec: 'Parallel cheek spacing ±0.2 mm', notes: 'Bolt squarely to heavy workbench or stand' },
    ];

    const machiningOps: MachiningStepSpec[] = [
      { opNumber: 'OP 10', operation: 'Turn Roll Journals, Keyways & Wire Grooves', machine: 'Engine Lathe', workholding: 'Between centers + steady rest', datumAndTolerance: 'Journal TIR < 0.04 mm', instruction: `Turn journals to Ø${fmtL(rollDia * 0.48, 1)} on all 3 rolls and cut 3 wire grooves at the right end of the lower and rear rolls.` },
      { opNumber: 'OP 20', operation: 'Match-Bore End Frames & Cut RH Swing-Out Latch', machine: 'Vertical Mill', workholding: 'Clamp LH & RH plates together', datumAndTolerance: 'Roll axes parallel ±0.1 mm', instruction: 'Bore lower pinch and inclined rear-roll slots together, then mill the pivoting RH top-roll latch pocket.' },
      { opNumber: 'OP 30', operation: 'Assemble Base Channel & Align Pinch Parallelism', machine: 'Bench + Feeler Gauges', workholding: 'Dummy sheet strip across full width', datumAndTolerance: 'Uniform pinch gap ±0.05 mm', instruction: 'Bolt end frames to the base tie channel and verify equal paper/feeler pinch tension at both ends of the rolls.' },
      { opNumber: 'OP 40', operation: 'Fit Gear Train, Crank & Cone-Rolling Index Marks', machine: 'Bench Assembly', workholding: 'Heavy bench mount', datumAndTolerance: 'Smooth latch release', instruction: 'Install the geared hand crank and stamp witness marks on the rear roll adjusters for repeatable cylinder diameters.' },
    ];

    return makeBaseResult(toolId, summary, bom, machiningOps, warnings, massKg, STANDARD_STRUCTURAL_HT, 'H7/g6 Bronze Journals', `Ø${fmtL(rollDia * 0.48, 1)} Journals`, rollLoadKN);
  }

  // =========================================================================
  // 6. PLANISHING HAMMER C-FRAME
  // =========================================================================
  if (toolId === 'planishing-hammer') {
    const drive = pStr.hammerDrive;
    const throat = Math.max(300, pNum.throatDepth);
    const height = Math.max(250, pNum.throatHeight);
    const spine = Math.max(60, pNum.spineSize);
    const wall = Math.max(3, pNum.spineWall);
    const psi = Math.max(40, pNum.airPsi);
    const crownR = Math.max(40, pNum.anvilCrownR);

    const bOut = spine;
    const hOut = spine * 1.5;
    const bIn = Math.max(10, bOut - 2 * wall);
    const hIn = Math.max(10, hOut - 2 * wall);
    const I_spine = (bOut * Math.pow(hOut, 3) - bIn * Math.pow(hIn, 3)) / 12;
    const dynamicImpactN = drive === 'pneumatic-air-head' ? psi * 42 : 3400;
    const tipFlexMm = Number((((dynamicImpactN * Math.pow(throat, 3)) / (3 * 205000 * I_spine)) * 1.45).toFixed(2));
    const bpm = drive === 'pneumatic-air-head' ? Math.round(2400 + (psi - 50) * 28) : 1800;
    const scfm = drive === 'pneumatic-air-head' ? Number((4.5 + (psi / 90) * 3.8).toFixed(1)) : 0;
    const frameMassKg = Number((((2 * throat + height + 250) / 1000) * ((bOut * hOut - bIn * hIn) / 1e6) * 7850 + 24).toFixed(1));

    if (tipFlexMm > 1.2) {
      warnings.push(
        `Dynamic C-frame bounce (${fmtL(tipFlexMm, 2)}) will rob impact energy; step up spine wall thickness or add 12 mm triangular throat gussets + dry sand fill inside the RHS.`
      );
    }

    const summary: ExtendedMachineSummary = {
      toolId,
      title: 'Planishing Hammer C-Frame',
      shortTitle: 'Planishing Hammer',
      subtitle: `${fmtL(throat, 0)} × ${fmtL(height, 0)} Throat · ${bpm} BPM · ${spine}×${Math.round(hOut)}×${wall} RHS`,
      viewportTitle: `Planishing Hammer (${fmtL(throat, 0)} Throat · ${drive === 'pneumatic-air-head' ? `${bpm} BPM Air Head` : 'Mechanical Head'})`,
      viewportSubMeta: `· Spine ${spine}×${Math.round(hOut)}×${wall} mm · Flex ${fmtL(tipFlexMm, 2)} · Anvil R${fmtL(crownR, 0)}`,
      exportSummary: `${fmtL(throat, 0)} Throat · ${bpm} BPM · Flex ${fmtL(tipFlexMm, 2)}`,
      slug: `planishing-hammer-${Math.round(throat)}mm`,
      diagramTitle: 'PLANISHING HAMMER C-FRAME, HAMMER HEAD & CROWNED ANVIL STACK',
      diagramSubtitle: 'Side RHS C-Frame, Gussets & Foot Pedal (left) · Lower Anvil Shank & Crown Radii Set (right)',
      specCardTitle: 'Impact Rigidity, BPM & Interchangeable Anvils',
      shopNote: 'Fill the vertical RHS spine cavity with kiln-dried silica sand or steel shot (welded shut with a fill plug) to deaden harmonic ringing by > 12 dB.',
      kpis: [
        { label: 'Hammer Cycle Rate', value: `${bpm} BPM`, subtext: drive === 'pneumatic-air-head' ? `${psi} PSI · ${scfm} SCFM air` : '0.75 HP eccentric drive', accent: 'blue' },
        { label: 'C-Frame Impact Flex', value: fmtL(tipFlexMm, 2), subtext: tipFlexMm <= 0.9 ? 'Rigid crisp planish' : 'Add throat gussets', accent: tipFlexMm <= 0.9 ? 'emerald' : 'amber' },
        { label: 'Anvil Crown & Shank', value: `R${fmtL(crownR, 0)}`, subtext: 'Ø25.4 mm (1") quick-swap shank', accent: 'slate' },
        { label: 'Weldment Mass', value: fmtM(frameMassKg), subtext: `${spine}×${Math.round(hOut)}×${wall} RHS + gussets`, accent: 'slate' },
      ],
      specs: [
        { label: 'Spine Box Section', value: `${spine} × ${Math.round(hOut)} × ${wall} mm Heavy-Wall RHS`, highlight: 'blue' },
        { label: 'Throat Envelope', value: `${fmtL(throat, 0)} Deep × ${fmtL(height, 0)} Vertical` },
        { label: 'Upper Hammer Die', value: 'Ø50 mm Flat Polished 4140 Face (58 HRC) + Retaining Spring', highlight: 'emerald' },
        { label: 'Lower Anvil Radius Set', value: `Flat, R75, R${Math.round(crownR)}, R300, R600 mm (Ø25.4 Shank)` },
        { label: 'Vertical Anvil Adjust', value: 'M24 Acme Height Screw + Air-Spring Preload' },
        { label: 'Acoustic Damping', value: 'Internal Sand / Shot Fill + Rubber Isolation Feet' },
      ],
      metrics: { throat, height, spine, wall, bpm, tipFlexMm, crownR, drive },
    };

    const bom: ToolBillItem[] = [
      { itemNo: 1, partName: 'Heavy-Wall RHS C-Frame Spine + Upper/Lower Arms', qty: 1, material: `${spine}×${Math.round(hOut)}×${wall} RHS Steel`, rawStockSize: `${fmtL(2 * throat + height + 300, 0)} Total`, finishedSize: `Throat ${fmtL(throat, 0)} × ${fmtL(height, 0)}`, toleranceSpec: 'Upper/lower coaxial within ±0.3 mm', notes: 'Miter-cut 45° corners and add 12 mm inner gusset plates' },
      { itemNo: 2, partName: drive === 'pneumatic-air-head' ? 'Pneumatic Air-Hammer Cylinder + Foot Valve' : 'Eccentric Reciprocating Motor Head', qty: 1, material: 'Hardened Pneumatic Head + Filter/Oiler', rawStockSize: `${bpm} BPM @ ${psi} PSI`, finishedSize: 'Clamped in split Ø44 mm upper nose collar', toleranceSpec: 'Coaxial with lower anvil', notes: 'Use inline FRL oiler + regulator to dial blow force' },
      { itemNo: 3, partName: 'Lower Anvil Receiver Sleeve & M24 Height Screw', qty: 1, material: '4140 Tube + Acme Screw', rawStockSize: 'Ø50 OD × Ø25.4 ID × 160 mm', finishedSize: 'Quick-release set screw + spring lift', toleranceSpec: 'Ø25.4 H7 anvil bore', notes: 'Allows instant swaps between crown radii' },
      { itemNo: 4, partName: 'Interchangeable Crowned Lower Anvil Set (×5)', qty: 5, material: '4140 Pre-Hard / O1 Hardened', rawStockSize: 'Ø65 × 65 mm Blanks', finishedSize: `Flat, R75, R${Math.round(crownR)}, R300, R600`, toleranceSpec: 'Mirror polish 1200 grit · 56 HRC', notes: 'Always match anvil crown to local panel curvature' },
      { itemNo: 5, partName: 'Heavy Pedestal Base + Foot-Pedal Guard', qty: 1, material: '10 mm Plate + 80×80 RHS', rawStockSize: '550 × 450 mm Footprint', finishedSize: 'Working anvil height 1050 mm', toleranceSpec: 'Bolt-down or rubber anti-vib pads', notes: 'Shrouded foot pedal prevents accidental actuation' },
    ];

    const machiningOps: MachiningStepSpec[] = [
      { opNumber: 'OP 10', operation: 'Miter-Cut & Weld Heavy RHS C-Frame with Gussets', machine: 'Bandsaw + MIG Welder', workholding: 'Clamped flat on fixture table', datumAndTolerance: 'Upper/lower axes coaxial ±0.3 mm', instruction: `Miter and weld the ${spine}×${Math.round(hOut)}×${wall} RHS C-frame, weld 12 mm corner gussets, and add a sand-fill plug on the spine.` },
      { opNumber: 'OP 20', operation: 'Bore Upper Hammer Clamp & Lower Anvil Sleeve', machine: 'Engine Lathe + Mill', workholding: '4-jaw chuck', datumAndTolerance: 'Anvil bore Ø25.40 H7', instruction: 'Turn both coaxial housings and align them with a single full-height alignment rod while tacking onto the C-frame tips.' },
      { opNumber: 'OP 30', operation: 'Turn & Polish Crowned Lower Anvil Set', machine: 'Engine Lathe (or Ball Turner!)', workholding: 'Collet / chuck', datumAndTolerance: '1200-grit mirror finish', instruction: `Turn spherical crowns (including R${fmtL(crownR, 0)}), oil-harden to 56 HRC, and polish completely free of tool marks.` },
      { opNumber: 'OP 40', operation: 'Plumb Air Regulator, Oiler & Foot Pedal', machine: 'Bench Assembly', workholding: 'Bolted to floor stand', datumAndTolerance: 'Zero air leaks @ 120 PSI', instruction: 'Mount inline pressure regulator within arm’s reach so you can feather blows smoothly from roughing to final planishing.' },
    ];

    return makeBaseResult(toolId, summary, bom, machiningOps, warnings, frameMassKg, TOOL_STEEL_DIE_HT, 'Ø25.4 H7 Anvil Socket', 'M24 Acme Height Screw', dynamicImpactN / 1000);
  }

  // =========================================================================
  // 7. ROTARY DRAW TUBE BENDER FRAME
  // =========================================================================
  if (toolId === 'rotary-draw-bender') {
    const driveMode = pStr.driveMode;
    const alloy = pStr.tubeAlloy;
    const od = Math.max(16, pNum.tubeOD);
    const wall = Math.max(1.0, Math.min(od * 0.35, pNum.tubeWall));
    const clr = Math.max(od * 2.2, pNum.clr);
    const plateT = Math.max(10, pNum.armPlateThick);
    const pinDia = Math.max(16, pNum.pivotPinDia);

    const sigmaY = alloy === 'chromoly-4130' ? 460 : alloy === 'aluminum-6061' ? 275 : 350;
    const ro = od * 0.5;
    const ri = Math.max(1, ro - wall);
    const zpMm3 = (4 / 3) * (Math.pow(ro, 3) - Math.pow(ri, 3));
    const bendTorqueNm = Number(((sigmaY * zpMm3 * 1.18) / 1000).toFixed(0));
    // Pin reaction force at CLR / arm geometry
    const pinReactionN = (bendTorqueNm * 1000) / Math.max(60, clr * 0.72);
    const pinReactionKN = pinReactionN / 1000;
    const pinArea = (Math.PI * pinDia * pinDia) / 4;
    const doubleShearMpa = pinReactionN / (2 * pinArea);
    const pinFos = Number((580 / Math.max(10, doubleShearMpa)).toFixed(2));
    const leverLenMm = 1150;
    const pullForceN = Math.round((bendTorqueNm * 1000) / leverLenMm);
    const hydForceTons = Number((pinReactionKN / 8.896).toFixed(1));
    const clrRatio = Number((clr / od).toFixed(2));
    const massKg = Number(((plateT * 460 * 240 * 2 * 7850) / 1e9 + 22).toFixed(1));

    if (pinFos < 2.0) {
      warnings.push(
        `Main pivot pin double-shear safety factor (${pinFos}×) is tight for Ø${fmtL(od, 1)} ${alloy}; upgrade main pivot pin to Ø${fmtL(pinDia + 6, 0)} 4140.`
      );
    }
    if (driveMode === 'manual-ratchet-lever' && pullForceN > 450) {
      warnings.push(
        `Manual lever pull (${pullForceN} N / ${Math.round(pullForceN * 0.225)} lbf) is heavy; bolt the pedestal firmly to concrete or choose the 10-Ton hydraulic ram conversion.`
      );
    }

    const summary: ExtendedMachineSummary = {
      toolId,
      title: 'Rotary Draw Tube Bender Frame',
      shortTitle: 'Rotary Tube Bender',
      subtitle: `Up to Ø${fmtL(od, 1)} × ${fmtL(wall, 1)} · CLR ${fmtL(clr, 0)} (${clrRatio}D) · ${driveMode === 'hydraulic-ram-10t' ? '10T Hydraulic' : 'Manual Ratchet'}`,
      viewportTitle: `Rotary Draw Tube Bender (${driveMode === 'hydraulic-ram-10t' ? '10T Hydraulic Ram' : 'Manual Ratchet Arm'} · CLR ${fmtL(clr, 0)})`,
      viewportSubMeta: `· Torque ${bendTorqueNm} Nm · Pivot Pin Ø${fmtL(pinDia, 1)} (FOS ${pinFos}×) · Plates 2× ${fmtL(plateT, 0)}`,
      exportSummary: `Ø${fmtL(od, 1)}×${fmtL(wall, 1)} · ${bendTorqueNm} Nm · Pin FOS ${pinFos}×`,
      slug: `rotary-draw-bender-${Math.round(od)}mm`,
      diagramTitle: 'ROTARY DRAW TUBE BENDER — TWIN SWING ARMS, PIVOT PIN & DEGREE RING',
      diagramSubtitle: 'Top Plan View: Main Die, Follow Bar & Ratchet Arc (left) · Side Stacked Arms & Pins (right)',
      specCardTitle: 'Bending Torque, Pin Double-Shear & Actuation Check',
      shopNote: 'Ream all main and index pin holes through both top & bottom swing arms clamped together so the hardened 4140 pins drop in by hand with zero slop.',
      kpis: [
        { label: 'Tube Bending Torque', value: `${bendTorqueNm} Nm`, subtext: `Ø${fmtL(od, 1)}×${fmtL(wall, 1)} @ ${clrRatio}D CLR`, accent: 'blue' },
        { label: 'Main Pivot Pin Shear', value: `FOS ${pinFos}×`, subtext: `Ø${fmtL(pinDia, 1)} 4140 · Load ${pinReactionKN.toFixed(1)} kN`, accent: pinFos >= 2.0 ? 'emerald' : 'amber' },
        { label: driveMode === 'hydraulic-ram-10t' ? 'Hydraulic Ram Force' : 'Manual Lever Pull', value: driveMode === 'hydraulic-ram-10t' ? `${hydForceTons} Tons` : `${pullForceN} N`, subtext: driveMode === 'hydraulic-ram-10t' ? 'Fits 8T/10T long-ram jack' : `${Math.round(pullForceN * 0.225)} lbf on 1.15m bar`, accent: 'slate' },
        { label: 'Frame Assembly Mass', value: fmtM(massKg), subtext: `2× ${fmtL(plateT, 0)} laser-cut arms + pedestal`, accent: 'slate' },
      ],
      specs: [
        { label: 'Main & Secondary Swing Arms', value: `4× ${fmtL(plateT, 0)} Laser-Cut Mild/4140 Steel Plates`, highlight: 'blue' },
        { label: 'Main Center Pivot Pin', value: `Ø${fmtL(pinDia, 1)} × 150 mm 4140 (Double Shear FOS ${pinFos}×)`, highlight: 'emerald' },
        { label: 'Ratchet Index Arc Holes', value: '6× Ø19 mm Index Holes @ 22.5° Pitch (0°–180° Capability)' },
        { label: 'Degree Indicator Ring', value: 'Laser-Etched 0°–180° Pointer Mounted on Main Pivot' },
        { label: 'Die Compatibility', value: `Accepts Standard 1" Pivot CLR ${fmtL(clr, 0)} Rotary Die + Follow Bar` },
        { label: 'Pedestal Mount', value: '100×100×6 mm Floor Post (4× M16 Concrete Anchors)' },
      ],
      metrics: { od, wall, clr, plateT, pinDia, bendTorqueNm, pinFos, driveMode },
    };

    const bom: ToolBillItem[] = [
      { itemNo: 1, partName: 'Upper & Lower Main Swing Arms (Twin Plate)', qty: 2, material: 'Mild Steel / 4140 Plate', rawStockSize: `420 × 150 × ${fmtL(plateT, 0)}`, finishedSize: `Main bore Ø${fmtL(pinDia, 1)} + 6× Ø19 ratchet holes`, toleranceSpec: 'Match-reamed clamped together ±0.08 mm', notes: 'Stack spacing 68 mm for standard rotary draw dies' },
      { itemNo: 2, partName: 'Secondary Drive Arm & Anti-Springback Dog', qty: 2, material: 'Mild Steel Plate', rawStockSize: `340 × 120 × ${fmtL(plateT, 0)}`, finishedSize: 'Holds ratchet pawls / hydraulic clevis', toleranceSpec: '±0.15 mm pin alignment', notes: 'Allows multi-stroke bends past 180°' },
      { itemNo: 3, partName: 'Hardened Main Pivot Pin + Die Drive Pins', qty: 4, material: '4140 Pre-Hard Ground Pin', rawStockSize: `Main Ø${fmtL(pinDia, 1)} + 3× Ø19 mm`, finishedSize: 'T-handle pull pins with lynch clips', toleranceSpec: 'Sliding h6 fit', notes: 'Never use mild steel bolts as bending pivot pins' },
      { itemNo: 4, partName: 'Laser-Cut 0°–180° Degree Ring & Pointer', qty: 1, material: '3 mm Stainless / Alu', rawStockSize: 'Ø210 mm Ring', finishedSize: '1° engraved ticks + zero-adjust slot', toleranceSpec: '±0.5° repeatable angle', notes: 'Zero pointer once tube contacts follow bar' },
      { itemNo: 5, partName: driveMode === 'hydraulic-ram-10t' ? '8T/10T Air-Hydraulic Long Ram + Clevis' : '1150 mm Telescoping Handle + Heavy Stand', qty: 1, material: 'DOM Tube / Hydraulic Cylinder', rawStockSize: '100×100×6 Stand + Actuator', finishedSize: 'Bolts to shop slab or mobile base', toleranceSpec: '4× M16 anchors for manual mode', notes: 'Hydraulic conversion makes bender completely portable' },
    ];

    const machiningOps: MachiningStepSpec[] = [
      { opNumber: 'OP 10', operation: 'Laser/Plasma Cut All Swing Arms & Stack Spacers', machine: 'CNC Laser / Plasma', workholding: 'Nest on single sheet', datumAndTolerance: 'Leave 1 mm bore stock for reaming', instruction: `Cut both main arms and drive arms from ${fmtL(plateT, 0)} plate with undersize pilot holes.` },
      { opNumber: 'OP 20', operation: 'Clamp-Stack & Line-Ream All Pivot & Index Bores', machine: 'Vertical Mill / Radial Drill', workholding: 'Clamp upper & lower arms together', datumAndTolerance: `Main Ø${fmtL(pinDia, 1)} H7 · Index Ø19 H8`, instruction: 'Bore and ream every matching hole through both plates in a single clamping so pins drop smoothly.' },
      { opNumber: 'OP 30', operation: 'Weld Stand Head, Spacer Blocks & Anti-Springback Pawl', machine: 'MIG Welder', workholding: 'Dummy pins installed during tacking', datumAndTolerance: 'Die gap parallel ±0.2 mm', instruction: 'Assemble with dummy pins and 68 mm spacer blocks before welding the base pedestal mount.' },
      { opNumber: 'OP 40', operation: 'Calibrate Degree Ring & Lubricate Follow Bar', machine: 'Bench Assembly', workholding: 'Floor anchored or hydraulic cart', datumAndTolerance: 'Repeatability ±0.5°', instruction: 'Coat follow bar & die groove with high-pressure bending lube and record springback angle on a test tube.' },
    ];

    return makeBaseResult(toolId, summary, bom, machiningOps, warnings, massKg, STANDARD_STRUCTURAL_HT, 'H7/h6 Reamed Pivot Bores', `Ø${fmtL(pinDia, 1)} 4140 Main Pin`, pinReactionKN);
  }

  // =========================================================================
  // 8. H-FRAME HYDRAULIC SHOP PRESS (12–50 TON)
  // =========================================================================
  if (toolId === 'h-frame-press') {
    const ramStyle = pStr.ramStyle;
    const tons = Math.max(10, pNum.pressTons);
    const width = Math.max(350, pNum.insideWidth);
    const uprightH = Math.max(70, pNum.uprightSize);
    const bolsterH = Math.max(75, pNum.bolsterHeight);
    const pinDia = Math.max(14, pNum.bolsterPinDia);
    const stroke = Math.max(90, pNum.ramStroke);

    const forceKN = tons * 8.896;
    const forceN = forceKN * 1000;
    // 2× C-channel bolster beams carrying center point load F over span (width + uprightH)
    const spanMm = width + uprightH * 0.7;
    const flangeW = bolsterH * 0.45;
    const webT = Math.max(6, bolsterH * 0.065);
    const flangeT = Math.max(8, bolsterH * 0.09);
    // Approximate Ixx of single PFC channel, ×2 for twin bolster
    const I_one = (flangeW * Math.pow(bolsterH, 3) - (flangeW - webT) * Math.pow(bolsterH - 2 * flangeT, 3)) / 12;
    const I_twin = 2 * I_one;
    const momentNmm = (forceN * spanMm) / 4;
    const bolsterStressMpa = (momentNmm * (bolsterH * 0.5)) / I_twin;
    const bolsterFos = Number((275 / Math.max(10, bolsterStressMpa)).toFixed(2));
    const bolsterDeflMm = Number(((forceN * Math.pow(spanMm, 3)) / (48 * 205000 * I_twin)).toFixed(2));
    // 2 bolster pins in double shear = 4 shear planes!
    const pinArea = (Math.PI * pinDia * pinDia) / 4;
    const pinShearMpa = forceN / (4 * pinArea);
    const pinFos = Number((460 / Math.max(10, pinShearMpa)).toFixed(2));
    const massKg = Number(((tons * 4.2) + (width / 1000) * 65 + 48).toFixed(1));

    if (pinFos < 2.2) {
      warnings.push(
        `Bolster pin shear safety factor (${pinFos}×) is below recommended 2.5× press standard; increase bolster pins to Ø${fmtL(pinDia + 5, 0)} 4140.`
      );
    }
    if (bolsterFos < 1.8) {
      warnings.push(
        `Bolster C-channel bending safety factor (${bolsterFos}×) is low for ${tons}T over ${fmtL(width, 0)} span; increase bolster channel height to ${fmtL(bolsterH + 25, 0)}.`
      );
    }

    const summary: ExtendedMachineSummary = {
      toolId,
      title: 'H-Frame Hydraulic Shop Press',
      shortTitle: 'H-Frame Press',
      subtitle: `${tons}-Ton Capacity · ${fmtL(width, 0)} Clear Width · Bolster FOS ${bolsterFos}× · Pin FOS ${pinFos}×`,
      viewportTitle: `H-Frame Hydraulic Press (${tons}-Ton · ${fmtL(width, 0)} Width · ${ramStyle === 'bottle-jack-spring' ? 'Spring Carriage' : 'Top Cylinder'})`,
      viewportSubMeta: `· Bolster ${fmtL(bolsterH, 0)} PFC (FOS ${bolsterFos}×) · Pins Ø${fmtL(pinDia, 1)} (FOS ${pinFos}×) · Stroke ${fmtL(stroke, 0)}`,
      exportSummary: `${tons}T Press · ${fmtL(width, 0)} Wide · Pin FOS ${pinFos}×`,
      slug: `h-frame-press-${Math.round(tons)}ton`,
      diagramTitle: 'H-FRAME HYDRAULIC SHOP PRESS — COLUMNS, BOLSTER BEAM & PIN SHEAR',
      diagramSubtitle: 'Front Elevation & Bed Pin Pitch (left) · Side Twin-Channel Bolster & Foot Gussets (right)',
      specCardTitle: 'Bolster Bending, Pin Double-Shear & Frame Audit',
      shopNote: 'Always machine solid 1045/4140 bolster support pins—never use cast iron arbor plates or ungraded threaded bolts under a 20–50 ton hydraulic ram.',
      kpis: [
        { label: 'Rated Hydraulic Force', value: `${tons} Tons`, subtext: `${forceKN.toFixed(0)} kN · Stroke ${fmtL(stroke, 0)}`, accent: 'blue' },
        { label: 'Bolster Beam Safety', value: `FOS ${bolsterFos}×`, subtext: `2× ${fmtL(bolsterH, 0)} PFC · Bow ${fmtL(bolsterDeflMm, 2)}`, accent: bolsterFos >= 1.8 ? 'emerald' : 'amber' },
        { label: 'Bolster Pin Shear (×4)', value: `FOS ${pinFos}×`, subtext: `2× Ø${fmtL(pinDia, 1)} 4140 double shear`, accent: pinFos >= 2.2 ? 'emerald' : 'amber' },
        { label: 'Total Frame Mass', value: fmtM(massKg), subtext: `2× ${fmtL(uprightH, 0)} PFC columns`, accent: 'slate' },
      ],
      specs: [
        { label: 'Upright Columns (×2)', value: `${fmtL(uprightH, 0)} Structural PFC × 1750 mm Tall (100 mm Pin Pitch)`, highlight: 'blue' },
        { label: 'Movable Bolster Bed (×2)', value: `2× ${fmtL(bolsterH, 0)} PFC Back-to-Back · 14 mm Spacer Gussets`, highlight: 'emerald' },
        { label: 'Crown Header Beam (×2)', value: `2× ${fmtL(bolsterH, 0)} PFC Bolted with 8× M16 Grade 10.9` },
        { label: 'Bolster Pins (×2)', value: `Ø${fmtL(pinDia, 1)} × 240 mm 4140 Pre-Hard + Retaining Clips` },
        { label: 'Arbor Press Plates (×2)', value: '25 mm Flame-Cut Mild/4140 Notched Heel Blocks (Never Cast!)' },
        { label: 'Hydraulic System', value: ramStyle === 'bottle-jack-spring' ? `${tons}T Bottle Jack on Sliding Spring Carriage` : `${tons}T Single-Acting Hollow Ram + Hand/Air Pump` },
      ],
      metrics: { tons, width, uprightH, bolsterH, pinDia, stroke, bolsterFos, pinFos, ramStyle },
    };

    const bom: ToolBillItem[] = [
      { itemNo: 1, partName: 'Upright C-Channel Columns (Drilled)', qty: 2, material: `${Math.round(uprightH)} mm Structural PFC`, rawStockSize: `${fmtL(uprightH, 0)} PFC × 1750 mm`, finishedSize: `8× Pairs Ø${fmtL(pinDia + 1, 1)} pin holes @ 100 mm pitch`, toleranceSpec: 'Match-drilled clamped together ±0.2 mm', notes: 'Reinforce pin holes with 8 mm welded doubler strips above 30T' },
      { itemNo: 2, partName: 'Twin Bolster Bed & Upper Crown Beams', qty: 4, material: `${Math.round(bolsterH)} mm Structural PFC`, rawStockSize: `${fmtL(bolsterH, 0)} PFC × ${fmtL(width + uprightH * 2 + 80, 0)}`, finishedSize: `Clear width ${fmtL(width, 0)} · Stress ${bolsterStressMpa.toFixed(0)} MPa`, toleranceSpec: 'Parallel within 0.5 mm', notes: 'Use Grade 10.9 bolts at crown so ram carriage can be serviced' },
      { itemNo: 3, partName: '4140 Hardened Bolster Support Pins', qty: 2, material: '4140 Pre-Hard Round Bar', rawStockSize: `Ø${fmtL(pinDia, 1)} × 250 mm`, finishedSize: `4-plane shear FOS ${pinFos}×`, toleranceSpec: 'Chamfer ends + cross-drill for R-clips', notes: 'Inspect pins yearly for any bending' },
      { itemNo: 4, partName: 'Base Feet, Gussets & Optional Bed Winch', qty: 2, material: '100×50 PFC + 10 mm Gussets', rawStockSize: '650 mm Deep Feet × 2', finishedSize: 'Anti-tip stance with floor anchor tabs', toleranceSpec: 'Frame plumb ±1 mm', notes: 'Add small boat winch for lifting heavy 30–50T bolster beds' },
      { itemNo: 5, partName: `${tons}-Ton Hydraulic Cylinder + Pressure Gauge`, qty: 1, material: 'Industrial Hydraulic Ram', rawStockSize: `${tons}T · ${fmtL(stroke, 0)} Stroke`, finishedSize: 'Sliding top carriage with glycerine gauge', toleranceSpec: 'PSI + Tonnage dual-scale gauge', notes: 'Always install a tonnage gauge to avoid overloading tooling' },
    ];

    const machiningOps: MachiningStepSpec[] = [
      { opNumber: 'OP 10', operation: 'Match-Drill All Bed Pin Holes Through Both Uprights', machine: 'Mag Drill / Vertical Mill', workholding: 'Clamp both PFC columns flange-to-flange', datumAndTolerance: 'Hole pitch 100.0 ±0.2 mm', instruction: `Drill all 8 bed height stations (Ø${fmtL(pinDia + 1, 1)}) through both clamped uprights simultaneously so the bolster sits dead level.` },
      { opNumber: 'OP 20', operation: 'Fabricate Twin Crown Header & Sliding Ram Plate', machine: 'MIG Welder + Drill Press', workholding: 'Machinist square on level floor', datumAndTolerance: 'Ram axis plumb ±0.3°', instruction: 'Bolt the twin upper crown channels using M16 Grade 10.9 hardware and weld the 20 mm ram mounting plate dead square.' },
      { opNumber: 'OP 30', operation: 'Weld Twin Bolster Channels & Base Anti-Tip Feet', machine: 'MIG Welder', workholding: 'Spacer plates matching upright web gap', datumAndTolerance: '3 mm running clearance on columns', instruction: 'Weld bolster end spacer blocks so the bed slides freely up and down without racking.' },
      { opNumber: 'OP 40', operation: 'Install Hydraulic Ram, Pressure Gauge & Test Load', machine: 'Shop Floor Assembly', workholding: 'Steel arbor plates centered on bolster', datumAndTolerance: 'Hold rated pressure 2 min zero leak', instruction: 'Bleed hydraulic circuit, mount dual-scale tonnage gauge, and proof-test against a heavy steel block.' },
    ];

    return makeBaseResult(toolId, summary, bom, machiningOps, warnings, massKg, STANDARD_STRUCTURAL_HT, '3 mm Bolster Slide Clear', `2× Ø${fmtL(pinDia, 1)} 4140 Pins`, forceKN);
  }

  // =========================================================================
  // 9. WELD ROTARY POSITIONER / CHASSIS ROTISSERIE
  // =========================================================================
  if (toolId === 'weld-positioner') {
    const mode = pStr.posMode;
    const massLoadKg = Math.max(5, pNum.loadMassKg);
    const cgOffset = Math.max(15, pNum.cgOffset);
    const tableDia = Math.max(120, pNum.tableDia);
    const rpm = Math.max(0.1, pNum.targetRpm);
    const gearRatio = Math.max(10, pNum.gearRatio);
    const spindleDia = Math.max(16, pNum.spindleDia);

    const overturnTorqueNm = Number(((massLoadKg * 9.81 * (cgOffset / 1000)) * 1.25).toFixed(1));
    const weldSpeedMmMin = Math.round(Math.PI * tableDia * 0.65 * rpm);
    const weldSpeedIpm = Number((weldSpeedMmMin / 25.4).toFixed(1));
    const motorTorqueNm = Number((overturnTorqueNm / (gearRatio * 0.62)).toFixed(2));
    const motorWatts = Math.max(60, Math.round(overturnTorqueNm * ((2 * Math.PI * rpm) / 60) / 0.55));
    const spindleBendingMpa = (overturnTorqueNm * 1000 * 32) / (Math.PI * Math.pow(spindleDia, 3));
    const spindleFos = Number((520 / Math.max(10, spindleBendingMpa)).toFixed(2));
    const groundAmps = massLoadKg > 200 ? 500 : 300;
    const machineMassKg = Number((mode === 'chassis-rotisserie' ? 95 + massLoadKg * 0.08 : 28 + tableDia * 0.06).toFixed(1));

    if (spindleFos < 2.0) {
      warnings.push(
        `Main spindle bending safety factor (${spindleFos}×) is marginal under ${overturnTorqueNm} Nm overturning torque; step up spindle to Ø${fmtL(spindleDia + 10, 0)} 4140.`
      );
    }

    const summary: ExtendedMachineSummary = {
      toolId,
      title: 'Weld Rotary Positioner / Rotisserie',
      shortTitle: 'Weld Positioner',
      subtitle: `${fmtM(massLoadKg)} @ ${fmtL(cgOffset, 0)} CG · ${overturnTorqueNm} Nm · ${weldSpeedMmMin} mm/min`,
      viewportTitle: `${mode === 'chassis-rotisserie' ? 'Chassis Rotisserie' : 'Tilting Weld Turntable'} (${fmtM(massLoadKg)} · ${gearRatio}:1 Worm)`,
      viewportSubMeta: `· Torque ${overturnTorqueNm} Nm · ${rpm} RPM (${weldSpeedIpm} IPM) · Spindle Ø${fmtL(spindleDia, 1)} (FOS ${spindleFos}×)`,
      exportSummary: `${fmtM(massLoadKg)} · ${overturnTorqueNm} Nm · ${rpm} RPM`,
      slug: `weld-positioner-${mode}`,
      diagramTitle: 'WELD ROTARY POSITIONER — TILT TABLE, WORM GEAR & GROUNDING BRUSH',
      diagramSubtitle: 'Side Elevation: 0°–90° Tilt Cradle & Worm Reducer (left) · Faceplate Radial Slots (right)',
      specCardTitle: 'Overturning Torque, Weld Travel Speed & Ground Brush',
      shopNote: 'NEVER pass welding ground current through tapered roller bearings—arc pitting ruins races in minutes. Install a spring-loaded copper-graphite brush directly onto a brass slip ring on the spindle.',
      kpis: [
        { label: 'Overturning Torque', value: `${overturnTorqueNm} Nm`, subtext: `${fmtM(massLoadKg)} @ ${fmtL(cgOffset, 0)} offset`, accent: 'blue' },
        { label: 'Weld Travel Speed', value: `${weldSpeedMmMin} mm/min`, subtext: `${weldSpeedIpm} IPM @ ${rpm} RPM`, accent: 'emerald' },
        { label: 'Spindle Bending FOS', value: `${spindleFos}×`, subtext: `Ø${fmtL(spindleDia, 1)} 4140 · ${gearRatio}:1 worm`, accent: spindleFos >= 2.0 ? 'emerald' : 'amber' },
        { label: 'Drive & Ground Brush', value: `${motorWatts}W / ${groundAmps}A`, subtext: `Self-locking worm · ${fmtM(machineMassKg)} frame`, accent: 'slate' },
      ],
      specs: [
        { label: 'Slotted Weld Faceplate', value: `Ø${fmtL(tableDia, 0)} × 14 mm Plate (6× Radial M12 Slots + Chuck Bolt Circle)`, highlight: 'blue' },
        { label: 'Main Spindle & Bearings', value: `Ø${fmtL(spindleDia, 1)} 4140 Hollow/Solid + Dual 30207 Tapered Rollers`, highlight: 'emerald' },
        { label: 'Worm Gear Reducer', value: `NMRV050/063 ${gearRatio}:1 Self-Locking · ${motorTorqueNm} Nm Input` },
        { label: 'Tilt Quadrant Range', value: mode === 'chassis-rotisserie' ? '360° Indexable + Hydraulic Lift Jacks' : '0°–90° Tilting Cradle with Locking Handwheel' },
        { label: 'Weld Ground Slip Ring', value: `${groundAmps}A Copper-Graphite Brush on Brass Spindle Collar` },
        { label: 'Speed Control', value: '0–10V Foot-Pedal PWM / VFD + Forward/Reverse Toggle' },
      ],
      metrics: { mode, massLoadKg, cgOffset, tableDia, rpm, gearRatio, spindleDia, overturnTorqueNm },
    };

    const bom: ToolBillItem[] = [
      { itemNo: 1, partName: 'Laser-Cut Slotted Faceplate / Mounting Head', qty: 1, material: '14 mm Mild Steel Plate', rawStockSize: `Ø${fmtL(tableDia + 10, 0)} × 14 mm`, finishedSize: `Ø${fmtL(tableDia, 0)} with 6× radial 13 mm slots`, toleranceSpec: 'Face runout < 0.15 mm TIR', notes: 'Drill 3-jaw weld chuck pattern centered on spindle' },
      { itemNo: 2, partName: '4140 Main Spindle + Tapered Roller Bearing Housing', qty: 1, material: '4140 Bar + DOM Housing + 2× Tapered Brgs', rawStockSize: `Ø${fmtL(spindleDia, 1)} × 240 mm`, finishedSize: `Preloaded dual tapered bearings · FOS ${spindleFos}×`, toleranceSpec: 'H7 bearing cups · Zero axial play', notes: 'Cross-pin or key directly into hollow worm gearbox bore' },
      { itemNo: 3, partName: `${gearRatio}:1 Worm Gearbox + ${motorWatts}W DC/AC Variable Motor`, qty: 1, material: 'NMRV Worm Reducer + PWM/VFD', rawStockSize: `${gearRatio}:1 Ratio · ${motorWatts}W`, finishedSize: `Output 0.2–${(rpm * 2).toFixed(1)} RPM`, toleranceSpec: 'Self-locking worm prevents back-driving', notes: 'Add foot pedal start/stop for hands-free TIG starts' },
      { itemNo: 4, partName: '0°–90° Tilting Cradle & Heavy Box Base', qty: 1, material: '10 mm Plate + 60×60×5 RHS', rawStockSize: '420 × 360 mm Footprint', finishedSize: 'Indexed tilt quadrant every 15°', toleranceSpec: 'Low CG prevents tipping @ 90°', notes: 'Weld HF-shielded control box cleanly to rear of base' },
      { itemNo: 5, partName: `${groundAmps}A Brass Slip Ring & Copper-Graphite Ground Brush`, qty: 1, material: 'C360 Brass + Copper-Carbon Brush', rawStockSize: `ID Ø${fmtL(spindleDia, 1)} Brass Collar`, finishedSize: 'Spring-loaded brush holder + Dinse lug', toleranceSpec: 'Full 360° low-resistance weld return', notes: 'Protects bearings & gearbox from arc-pitting damage' },
    ];

    const machiningOps: MachiningStepSpec[] = [
      { opNumber: 'OP 10', operation: 'Turn Main Spindle, Faceplate Spigot & Bearing Housing', machine: 'Engine Lathe', workholding: '3-jaw chuck + live center', datumAndTolerance: 'Faceplate TIR < 0.15 mm', instruction: `Turn spindle to Ø${fmtL(spindleDia, 1)}, step bearing shoulders, and skim the weld faceplate flat after welding to the flange hub.` },
      { opNumber: 'OP 20', operation: 'Fabricate 0°–90° Tilt Cradle & Weighted Base Frame', machine: 'CNC Plasma + MIG Welder', workholding: 'Flat table', datumAndTolerance: 'Tilt trunnion coaxial ±0.2 mm', instruction: 'Cut twin 10 mm trunnion side plates with 0°–90° locking arc slots and weld cleanly to the heavy base.' },
      { opNumber: 'OP 30', operation: 'Mount Worm Gearbox, Motor & Brass Grounding Slip Ring', machine: 'Bench Assembly', workholding: 'Alignment shims', datumAndTolerance: 'Zero coupling bind', instruction: 'Press the brass slip ring onto the spindle behind the rear bearing and fit the spring-loaded copper-graphite ground brush.' },
      { opNumber: 'OP 40', operation: 'Wire Foot-Pedal Speed Control & Verify High-Freq Isolation', machine: 'Electrical Bench', workholding: 'Shielded cable + ferrite chokes', datumAndTolerance: 'Smooth 0.3–10 RPM under load', instruction: 'Add ferrite chokes on PWM/VFD leads so TIG high-frequency start arcs never glitch the speed controller.' },
    ];

    return makeBaseResult(toolId, summary, bom, machiningOps, warnings, machineMassKg, STANDARD_STRUCTURAL_HT, 'Preloaded Tapered Rollers', `Ø${fmtL(spindleDia, 1)} 4140 Spindle`, (massLoadKg * 9.81) / 1000);
  }

  // =========================================================================
  // 10. BENCHTOP COMPOUND LEVER PLATE SHEAR
  // =========================================================================
  if (toolId === 'bench-lever-shear') {
    const bladeSteel = pStr.bladeSteel;
    const maxT = Math.max(1.2, pNum.maxPlateThick);
    const bladeL = Math.max(100, pNum.bladeLength);
    const handleL = Math.max(400, pNum.handleLen);
    const linkRatio = Math.max(1.0, pNum.linkageRatio);
    const rakeDeg = Math.max(4, Math.min(18, pNum.rakeAngleDeg));
    const pivotDia = Math.max(10, pNum.pivotBoltDia);

    const shearStrengthMpa = 310; // mild steel shear
    const rakeRad = (rakeDeg * Math.PI) / 180;
    // Progressive scissor shearing force: F = (0.5 * tau * t^2 / tan(rake)) * 0.90 (fracture penetration + dull/friction factor)
    // plus small initial-bite edge crush term (1.2 * t * tau)
    const shearForceN =
      ((0.5 * shearStrengthMpa * maxT * maxT) / Math.tan(rakeRad)) * 0.9 +
      shearStrengthMpa * maxT * 1.2;
    const shearForceKN = shearForceN / 1000;
    const bladeMidArmMm = bladeL * 0.52;
    const linkageEfficiency = 0.88; // bronze-bushed toggle / geared-sector friction efficiency
    const totalMechAdv = Number(((handleL / bladeMidArmMm) * linkRatio).toFixed(1));
    const effectiveMechAdv = totalMechAdv * linkageEfficiency;
    const handlePullN = Math.round(shearForceN / Math.max(1, effectiveMechAdv));
    const handlePullKg = Number((handlePullN / 9.81).toFixed(1));
    const recommendedLinkRatio = Number(
      ((shearForceN / (320 * linkageEfficiency)) / (handleL / bladeMidArmMm)).toFixed(1)
    );
    const linkageArchitecture =
      linkRatio > 8
        ? `Geared Pinion-Quadrant + Compound Link (${linkRatio}:1)`
        : `Dual-Stage Toggle Compound Linkage (${linkRatio}:1)`;
    const bladeClearanceMm = Number((maxT * 0.07).toFixed(2));
    const pivotArea = (Math.PI * pivotDia * pivotDia) / 4;
    const pivotFos = Number((580 / Math.max(10, shearForceN / (2 * pivotArea))).toFixed(2));
    const massKg = Number(((bladeL * 0.095) + (maxT * 2.4) + 12).toFixed(1));

    if (handlePullN > 360) {
      warnings.push(
        `Handle pull (${handlePullN} N / ${Math.round(handlePullN * 0.225)} lbf / ${handlePullKg} kgf) exceeds comfortable one-person pull (~320 N / 72 lbf) for ${fmtL(maxT, 1)} steel; increase linkage ratio to ~${recommendedLinkRatio}:1 or lengthen the lever.`
      );
    }

    const summary: ExtendedMachineSummary = {
      toolId,
      title: 'Benchtop Compound Lever Shear',
      shortTitle: 'Lever Plate Shear',
      subtitle: `${fmtL(maxT, 1)} Mild Steel · ${fmtL(bladeL, 0)} ${bladeSteel === 'd2-tool-steel' ? 'D2' : 'O1'} Blades · ${totalMechAdv}:1 MA`,
      viewportTitle: `Compound Lever Plate Shear (${fmtL(bladeL, 0)} Blade · ${totalMechAdv}:1 Leverage)`,
      viewportSubMeta: `· Shear ${shearForceKN.toFixed(1)} kN · Pull ${handlePullN} N (${handlePullKg} kgf) · Clear ${fmtL(bladeClearanceMm, 2)} · Rake ${rakeDeg}°`,
      exportSummary: `${fmtL(maxT, 1)} Plate · ${fmtL(bladeL, 0)} Blade · ${totalMechAdv}:1 MA`,
      slug: `lever-shear-${Math.round(bladeL)}mm`,
      diagramTitle: 'COMPOUND LEVER PLATE SHEAR — LINKAGE, RAKE BLADES & THROAT FRAME',
      diagramSubtitle: 'Side Elevation & Compound Linkage Ratio (left) · Blade Clearance & Anti-Lift Hold-Down (right)',
      specCardTitle: 'Progressive Shear Force, Linkage MA & Blade Clearance',
      shopNote: 'Always include an adjustable nose hold-down foot right beside the cutting line—without it, plate tips upward as the blade bites and causes sloppy burred edges.',
      kpis: [
        { label: 'Progressive Shear Load', value: `${shearForceKN.toFixed(1)} kN`, subtext: `${fmtL(maxT, 1)} steel @ ${rakeDeg}° rake`, accent: 'blue' },
        { label: 'Compound Advantage', value: `${totalMechAdv}:1`, subtext: `Pull ${handlePullN} N (${Math.round(handlePullN * 0.225)} lbf · ${handlePullKg} kgf)`, accent: handlePullN <= 360 ? 'emerald' : 'amber' },
        { label: 'Blade Gap Clearance', value: fmtL(bladeClearanceMm, 2), subtext: `7% of ${fmtL(maxT, 1)} · Pivot FOS ${pivotFos}×`, accent: 'slate' },
        { label: 'Shear Assembly Mass', value: fmtM(massKg), subtext: `Twin 16 mm plates + ${bladeSteel === 'd2-tool-steel' ? 'D2' : 'O1'}`, accent: 'slate' },
      ],
      specs: [
        { label: 'Hardened Shear Blades (×2)', value: `${fmtL(bladeL, 0)} × 45 × 12 mm ${bladeSteel === 'd2-tool-steel' ? 'D2 (60 HRC)' : 'O1 (58 HRC)'}`, highlight: 'blue' },
        { label: 'Compound Drive Stage', value: `${linkageArchitecture} · 88% Eff. (${handlePullN} N / ${handlePullKg} kgf pull)`, highlight: handlePullN <= 360 ? 'emerald' : 'amber' },
        { label: 'Cutting Edge Geometry', value: `88° Edge Relief (2° Clearance) · ${rakeDeg}° Scissor Rake` },
        { label: 'Blade-to-Blade Clearance', value: `${fmtL(bladeClearanceMm, 2)} (Shimmable via Bronze Pivot Thrust Washer)` },
        { label: 'Main Pivot & Toggle Pins', value: `Ø${fmtL(pivotDia, 1)} 4140 Main Pin (FOS ${pivotFos}×) + 2× Ø16 Linkage Pins` },
        { label: 'Twin Cheek Plate Frame', value: '2× 16 mm Slotted Throat Plates + M12 Quick-Adjust Hold-Down Foot' },
      ],
      metrics: { maxT, bladeL, handleL, linkRatio, rakeDeg, pivotDia, totalMechAdv, handlePullN },
    };

    const bom: ToolBillItem[] = [
      { itemNo: 1, partName: 'Twin Offset Throat Frame Plates + Base Foot', qty: 2, material: '16 mm Mild Steel Plate', rawStockSize: `${fmtL(bladeL + 140, 0)} × 240 × 16 mm`, finishedSize: 'Slotted throat lets long sheets pass cleanly', toleranceSpec: 'Parallel blade seats ±0.1 mm', notes: 'Offset rear leg so sheared drop clears smoothly' },
      { itemNo: 2, partName: 'Upper & Lower Hardened Shear Blades', qty: 2, material: bladeSteel === 'd2-tool-steel' ? 'D2 Tool Steel' : 'O1 Tool Steel', rawStockSize: `${fmtL(bladeL + 6, 0)} × 48 × 14 mm`, finishedSize: `${fmtL(bladeL, 0)} × 45 × 12 mm · 2° relief`, toleranceSpec: 'Surface-ground flat ±0.02 mm · 58–60 HRC', notes: 'Countersink 3× M10 Grade 12.9 mounting screws flush' },
      { itemNo: 3, partName: linkRatio > 8 ? 'Upper Carrier Arm, Gear Quadrant & Pinion Links' : 'Upper Blade Carrier Arm & Compound Links', qty: 3, material: '16 mm 4140 / Mild Steel', rawStockSize: `${linkageArchitecture}`, finishedSize: `Total mechanical advantage ${totalMechAdv}:1 (88% eff.)`, toleranceSpec: 'Reamed Ø16–20 H7 pin bores + bronze bushes', notes: 'Add counterbalance spring so lever stays safely upright' },
      { itemNo: 4, partName: 'Main Pivot Bolt, Bronze Shim & Toggle Pins', qty: 4, material: '4140 Pre-Hard + Bronze Thrust', rawStockSize: `Main Ø${fmtL(pivotDia, 1)} + 3× Ø16 mm`, finishedSize: `Pivot FOS ${pivotFos}×`, toleranceSpec: 'Fine locknut sets blade kiss clearance', notes: 'Zero-play main pivot is the secret to burr-free cuts' },
      { itemNo: 5, partName: `${fmtL(handleL, 0)} Operating Lever & Hold-Down Foot`, qty: 1, material: 'Ø32×4 DOM Tube + M12 Clamp', rawStockSize: `${fmtL(handleL, 0)} Handle + Knurled Grip`, finishedSize: 'Removable lever for compact bench storage', toleranceSpec: 'Positive safety catch hook', notes: 'Always latch lever handle when shear is unattended' },
    ];

    const machiningOps: MachiningStepSpec[] = [
      { opNumber: 'OP 10', operation: 'Mill Blade Seats & Ream Frame / Linkage Pivot Bores', machine: 'Vertical Mill', workholding: 'Mill vise + parallels', datumAndTolerance: 'Blade seat square ±0.05 mm', instruction: 'Machine flat recessed pockets for both lower and upper shear blades so cutting loads bear on solid shoulders, not screw threads.' },
      { opNumber: 'OP 20', operation: 'Machine, Heat-Treat & Surface-Grind Shear Blades', machine: 'Mill + Heat Treat + Surface Grinder', workholding: 'Magnetic chuck', datumAndTolerance: 'Flatness 0.02 mm · 58–60 HRC', instruction: `Mill 2° relief angle on the ${bladeSteel === 'd2-tool-steel' ? 'D2' : 'O1'} blades, harden & double temper, then surface-grind cutting faces razor sharp.` },
      { opNumber: 'OP 30', operation: 'Assemble Compound Linkage & Dial Blade Clearance', machine: 'Bench Assembly', workholding: 'Feeler gauges', datumAndTolerance: `Gap ${fmtL(bladeClearanceMm, 2)} along full stroke`, instruction: 'Tighten the main pivot locknut against the bronze thrust washer until the blades cleanly slice copy paper without binding.' },
      { opNumber: 'OP 40', operation: 'Fit Adjustable Nose Hold-Down & Lever Safety Catch', machine: 'Bench Assembly', workholding: 'Bolted to heavy fab bench', datumAndTolerance: 'Zero sheet lift on 5 mm test cut', instruction: 'Install the M12 hold-down foot right next to the cutting line and test shear strips across full blade length.' },
    ];

    return makeBaseResult(toolId, summary, bom, machiningOps, warnings, massKg, TOOL_STEEL_DIE_HT, `Blade Gap ${fmtL(bladeClearanceMm, 2)}`, `Ø${fmtL(pivotDia, 1)} 4140 Pivot`, shearForceKN);
  }

  // =========================================================================
  // 11. MODULAR FIXTURE & WELDING TABLE (TORSION BOX)
  // =========================================================================
  if (toolId === 'fixture-welding-table') {
    const holeGrid = pStr.holeGrid;
    const length = Math.max(500, pNum.tableLength);
    const width = Math.max(400, pNum.tableWidth);
    const topT = Math.max(6, pNum.topPlateThick);
    const ribD = Math.max(50, pNum.ribDepth);
    const ribPitch = Math.max(100, pNum.ribSpacing);
    const loadKg = Math.max(50, pNum.loadMassKg);

    const pitchMm = holeGrid === '16mm-50grid' ? 50 : holeGrid === '16mm-100grid' ? 100 : 50.8;
    const boreDiaMm = holeGrid === '5-8in-2in-grid' ? 15.88 : 16.0;
    const cols = Math.max(4, Math.floor((length - 60) / pitchMm) + 1);
    const rows = Math.max(4, Math.floor((width - 60) / pitchMm) + 1);
    const holeCount = cols * rows;
    const longRibs = Math.max(3, Math.floor(width / ribPitch) + 1);
    const crossRibs = Math.max(4, Math.floor(length / ribPitch) + 1);
    const ribT = Math.max(6, Math.min(10, topT * 0.75));
    // Composite torsion-box moment of inertia (top plate + ribs acting as T-beams across length)
    const I_rib = (ribT * Math.pow(ribD, 3)) / 12 + ribT * ribD * Math.pow(ribD * 0.5, 2);
    const I_box = longRibs * I_rib + (width * Math.pow(topT, 3)) / 12;
    const loadN = loadKg * 9.81;
    const deflMm = Number(((loadN * Math.pow(length * 0.85, 3)) / (48 * 205000 * I_box)).toFixed(3));
    const topMassKg = (length * width * topT * 7850) / 1e9;
    const ribMassKg = ((longRibs * length + crossRibs * width) * ribD * ribT * 7850) / 1e9;
    const totalMassKg = Number((topMassKg + ribMassKg + 38).toFixed(1));

    if (deflMm > 0.25) {
      warnings.push(
        `Mid-span table deflection (${fmtL(deflMm, 3)}) exceeds precision jig threshold (0.20 mm); deepen internal torsion ribs to ${fmtL(ribD + 30, 0)} or add a center leg pair.`
      );
    }

    const summary: ExtendedMachineSummary = {
      toolId,
      title: 'Modular Fixture & Welding Table',
      shortTitle: 'Fixture Table',
      subtitle: `${fmtL(length, 0)} × ${fmtL(width, 0)} · ${holeCount} Holes (Ø${boreDiaMm} mm) · Bow ${fmtL(deflMm, 3)}`,
      viewportTitle: `Modular Fixture Welding Table (${fmtL(length, 0)} × ${fmtL(width, 0)} · ${holeCount} Bores)`,
      viewportSubMeta: `· Top ${fmtL(topT, 1)} + ${fmtL(ribD, 0)} Ribs · Defl ${fmtL(deflMm, 3)} @ ${fmtM(loadKg)} · ${fmtM(totalMassKg)}`,
      exportSummary: `${fmtL(length, 0)}×${fmtL(width, 0)} · ${holeCount} Holes · Bow ${fmtL(deflMm, 3)}`,
      slug: `fixture-table-${Math.round(length)}x${Math.round(width)}`,
      diagramTitle: 'LASER-CUT TORSION-BOX FIXTURE TABLE — HOLE GRID & TAB-AND-SLOT RIBS',
      diagramSubtitle: 'Plan View: Precision Fixture Bore Grid & Side Skirts (left) · Underside Ribbed Torsion Box (right)',
      specCardTitle: 'Torsion-Box Flatness, Grid Density & Clamp Kit',
      shopNote: 'Use laser-cut 25 mm plug-weld tabs spaced every 200 mm and tack the entire egg-crate rib grid completely BEFORE stitch-welding—never lay continuous beads on a fixture table top.',
      kpis: [
        { label: 'Fixture Hole Matrix', value: `${holeCount} Holes`, subtext: `${cols}×${rows} grid · Ø${boreDiaMm} mm @ ${fmtL(pitchMm, 1)}`, accent: 'blue' },
        { label: 'Mid-Span Flatness Bow', value: fmtL(deflMm, 3), subtext: `Under ${fmtM(loadKg)} center load`, accent: deflMm <= 0.2 ? 'emerald' : 'amber' },
        { label: 'Torsion Box Egg-Crate', value: `${longRibs}×${crossRibs} Ribs`, subtext: `${fmtL(ribD, 0)} deep × ${fmtL(ribT, 0)} tab-and-slot`, accent: 'slate' },
        { label: 'Total Table Mass', value: fmtM(totalMassKg), subtext: `${fmtL(topT, 1)} top + ribs + 4× legs`, accent: 'slate' },
      ],
      specs: [
        { label: 'Laser-Cut Top Plate', value: `${fmtL(length, 0)} × ${fmtL(width, 0)} × ${fmtL(topT, 1)} P&O Mild Steel`, highlight: 'blue' },
        { label: 'Bore Standard & Ream', value: `Ø${boreDiaMm} mm (+0.05/+0.15) · Countersunk 1 mm Lead Chamfer`, highlight: 'emerald' },
        { label: 'Egg-Crate Internal Ribs', value: `${longRibs} Long × ${crossRibs} Cross (${fmtL(ribD, 0)} × ${fmtL(ribT, 0)} Interlocking)` },
        { label: 'Perimeter Side Aprons', value: `${fmtL(ribD + topT, 0)} Deep with Single Row Ø${boreDiaMm} Side Bores` },
        { label: 'Heavy Legs & Levelers', value: '4× 80×80×5 RHS Legs + M20 Swivel Leveling Feet (or Locking Casters)' },
        { label: 'Starter Modular Clamps', value: `4× Ø${boreDiaMm} Inserta F-Clamps · 6× Eccentric Stops · 2× 90° Squares` },
      ],
      metrics: { length, width, topT, ribD, ribPitch, holeCount, cols, rows, boreDiaMm, deflMm },
    };

    const bom: ToolBillItem[] = [
      { itemNo: 1, partName: 'CNC Laser-Cut Perforated Top Plate', qty: 1, material: 'Pickled & Oiled Mild Steel', rawStockSize: `${fmtL(length, 0)} × ${fmtL(width, 0)} × ${fmtL(topT, 1)}`, finishedSize: `${holeCount}× Ø${boreDiaMm} mm holes + rib tab slots`, toleranceSpec: 'Grid pitch ±0.15 mm · Flatness ±0.25 mm', notes: 'Specify fiber-laser N2 clean cut so pins drop in without heavy reaming' },
      { itemNo: 2, partName: 'Interlocking Tab-and-Slot Torsion Box Ribs', qty: longRibs + crossRibs, material: 'Mild Steel Plate', rawStockSize: `${fmtL(ribD, 0)} × ${fmtL(ribT, 0)} Strips`, finishedSize: `${longRibs} longitudinal + ${crossRibs} transverse half-lap`, toleranceSpec: 'Slot clearance +0.25 mm', notes: 'Cross-slotted egg-crate pulls top plate dead flat when clamped' },
      { itemNo: 3, partName: 'Perimeter Side Aprons (With Side Fixture Holes)', qty: 4, material: 'Mild Steel Plate', rawStockSize: `${fmtL(ribD + topT, 0)} × ${fmtL(topT, 1)}`, finishedSize: `Full perimeter box with Ø${boreDiaMm} bores`, toleranceSpec: 'Square corners ±0.25 mm', notes: 'Allows clamping tall frames off the table edge' },
      { itemNo: 4, partName: '80×80×5 RHS Legs & M20 Heavy Leveling Feet', qty: 4, material: 'Structural RHS + M20 Studs', rawStockSize: '80×80×5 × 820 mm × 4', finishedSize: 'Working bench height 900 mm adjustable', toleranceSpec: '10 mm top bolt flange pads', notes: 'Bolt legs to corner gusset pads for easy shop transport' },
      { itemNo: 5, partName: 'Modular Fixture Pin, Stop & Clamp Starter Kit', qty: 12, material: '1045 / 4140 Turned Pins', rawStockSize: `Ø${boreDiaMm} mm Shank Tools`, finishedSize: '4× F-clamps, 6× stops, 2× 90° gusset squares', toleranceSpec: 'Pin OD -0.05 mm slip fit', notes: 'Treat table top with anti-spatter dry spray or light oil' },
    ];

    const machiningOps: MachiningStepSpec[] = [
      { opNumber: 'OP 10', operation: 'Fiber-Laser Cut Top Plate, Egg-Crate Ribs & Side Aprons', machine: 'CNC Fiber Laser', workholding: 'Flat prime P&O sheet', datumAndTolerance: `Ø${boreDiaMm} +0.05/+0.15 mm`, instruction: 'Request nitrogen-cut pierce optimization and etch 100 mm coordinate lines lightly onto the top surface.' },
      { opNumber: 'OP 20', operation: 'Assemble Egg-Crate Torsion Box Upside Down', machine: 'Shop Assembly + Clamps', workholding: 'Level shimmed sawhorses', datumAndTolerance: 'Flatness checked with 1.5m straightedge', instruction: 'Lay the top plate face-down, interlock all tab-and-slot ribs, and pull every tab tightly seated with bar clamps.' },
      { opNumber: 'OP 30', operation: 'Balanced Low-Heat Stitch Welding of Ribs & Plug Slots', machine: 'MIG Welder', workholding: 'Check straightedge every 10 tacks', datumAndTolerance: 'Final flatness < 0.3 mm across diagonal', instruction: 'Tack all joints first, then alternate short 25 mm welds across opposite quadrants so thermal shrinkage stays balanced.' },
      { opNumber: 'OP 40', operation: 'Chamfer Fixture Bores, Flush-Grind Tabs & Bolt Legs', machine: 'Die Grinder + Flap Disc', workholding: 'Flip table upright onto legs', datumAndTolerance: 'Zero proud weld tabs', instruction: 'Flush-grind top tab plugs with a backing-pad disc, lightly countersink all bores, and level the 4 M20 feet with a machinist level.' },
    ];

    return makeBaseResult(toolId, summary, bom, machiningOps, warnings, totalMassKg, STANDARD_STRUCTURAL_HT, `Ø${boreDiaMm} Slip-Fit Pins`, `${longRibs}×${crossRibs} Tab-Slot Grid`, loadN / 1000);
  }

  // =========================================================================
  // 12. LATHE BALL-TURNING ATTACHMENT
  // =========================================================================
  if (toolId === 'lathe-ball-turner') {
    const mountStyle = pStr.mountStyle;
    const toolbitType = pStr.toolbitType;
    const centerH = Math.max(30, pNum.centerHeight);
    const maxBall = Math.max(14, pNum.maxBallDia);
    const pivotDia = Math.max(14, pNum.pivotDia);
    const armT = Math.max(10, pNum.armThick);
    const handleL = Math.max(100, pNum.handleLen);

    const maxRadius = maxBall * 0.5;
    const basePlateH = Math.min(20, Math.max(12, Math.round(centerH * 0.24)));
    const riserToTipH = Number((centerH - basePlateH).toFixed(1));
    const armSwingClearance = Number((maxRadius + 16).toFixed(1));
    const cuttingForceN = 280;
    const I_arm = (armT * Math.pow(armT * 1.6, 3)) / 12;
    const tipFlexUm = Math.round(((cuttingForceN * Math.pow(armSwingClearance, 3)) / (3 * 205000 * I_arm)) * 1000);
    const steelRpm = Math.round((28 * 1000) / (Math.PI * maxBall));
    const aluRpm = Math.round((95 * 1000) / (Math.PI * maxBall));
    const massKg = Number(((basePlateH * 110 * 95 + pivotDia * pivotDia * 75 + armT * armSwingClearance * 36) * 7850 / 1e9 + 1.2).toFixed(1));

    if (riserToTipH < 20) {
      warnings.push(
        `Tight vertical clearance (${fmtL(riserToTipH, 1)}) between cross-slide and spindle centerline; keep base plate slim (${fmtL(basePlateH, 1)}) so the toolbit reaches center height cleanly.`
      );
    }

    const summary: ExtendedMachineSummary = {
      toolId: 'lathe-ball-turner',
      title: 'Lathe Ball-Turning Attachment',
      shortTitle: 'Lathe Ball Turner',
      subtitle: `Up to Ø${fmtL(maxBall, 1)} Sphere · Center H ${fmtL(centerH, 1)} · ${toolbitType === 'ccmt-carbide-insert' ? 'CCMT Carbide' : 'HSS Bit'}`,
      viewportTitle: `Lathe Ball-Turning Attachment (Max Ø${fmtL(maxBall, 1)} · ${mountStyle === 'compound-post' ? 'Compound Spigot' : 'Cross-Slide T-Slot'})`,
      viewportSubMeta: `· Center H ${fmtL(centerH, 1)} · Pivot Ø${fmtL(pivotDia, 1)} Bronze · Tip Flex ${tipFlexUm} µm`,
      exportSummary: `Max Ø${fmtL(maxBall, 1)} Sphere · Center H ${fmtL(centerH, 1)}`,
      slug: `lathe-ball-turner-${Math.round(maxBall)}mm`,
      diagramTitle: 'LATHE BALL-TURNING ATTACHMENT — PIVOT AXIS & SPHERE RADIUS SETUP',
      diagramSubtitle: 'Side Elevation: Centerline Alignment & Bronze Pivot (left) · Plan View: Swinging Arc & Radius Gauge (right)',
      specCardTitle: 'Center Height, Radius Geometry & Rigidity Check',
      shopNote: 'Align the rotary pivot axis dead under the lathe spindle axis by touching a test dial indicator to a dead center in the headstock—even 0.2 mm X-error turns eggs instead of true spheres.',
      kpis: [
        { label: 'Max Sphere Capacity', value: `Ø${fmtL(maxBall, 1)}`, subtext: `Swing radius R${fmtL(maxRadius, 1)} + neck clear`, accent: 'blue' },
        { label: 'Center Height Stack', value: fmtL(centerH, 1), subtext: `Base ${fmtL(basePlateH, 1)} + tool riser ${fmtL(riserToTipH, 1)}`, accent: 'emerald' },
        { label: 'Tool Arm Chatter Flex', value: `${tipFlexUm} µm`, subtext: `Pivot Ø${fmtL(pivotDia, 1)} SAE 660 bronze`, accent: tipFlexUm <= 45 ? 'emerald' : 'amber' },
        { label: 'Finish Cutting RPM', value: `${steelRpm} / ${aluRpm}`, subtext: `Steel / Aluminum · Mass ${fmtM(massKg)}`, accent: 'slate' },
      ],
      specs: [
        { label: 'Base Mount Architecture', value: mountStyle === 'compound-post' ? `Spigot-Mounted Replacing Compound Slide (${fmtL(basePlateH, 1)} Thick)` : `Direct Cross-Slide T-Slot Base Plate (${fmtL(basePlateH, 1)} Thick)`, highlight: 'blue' },
        { label: 'Rotary Pivot & Preload', value: `Ø${fmtL(pivotDia, 1)} 4140 Shaft + SAE 660 Bronze Sleeve + Wave Washer`, highlight: 'emerald' },
        { label: 'Adjustable Tool Arm', value: `${fmtL(armT, 1)} × 34 mm Slotted Arm (Micrometer Depth Stop)` },
        { label: 'Cutting Toolbit Spec', value: toolbitType === 'ccmt-carbide-insert' ? 'CCMT060204 Positive Rake Carbide on 10 mm Holder' : '3/8" (10 mm) Hand-Ground High-Rake HSS Bit' },
        { label: 'Radius Calibration Formula', value: `Set Tip-to-Pivot Distance = Target Sphere OD ÷ 2 (Max ${fmtL(maxRadius, 1)})` },
        { label: 'Sweep Handle', value: `${fmtL(handleL, 0)} Knurled Steel Lever (180° Smooth Arc Sweep)` },
      ],
      metrics: { centerH, maxBall, pivotDia, armT, handleL, basePlateH, riserToTipH, mountStyle, toolbitType },
    };

    const bom: ToolBillItem[] = [
      { itemNo: 1, partName: 'Cross-Slide / Compound Base Block', qty: 1, material: '1018 Mild Steel / Cast Iron', rawStockSize: `115 × 95 × ${fmtL(basePlateH + 4, 0)}`, finishedSize: `Bore Ø${fmtL(pivotDia + 6, 1)} H7 for bronze sleeve`, toleranceSpec: 'Top/bottom parallel ±0.02 mm', notes: 'Machine bottom spigot or T-nut slots to match your exact lathe' },
      { itemNo: 2, partName: 'Rotary Pivot Turret & SAE 660 Bronze Bushing', qty: 2, material: '4140 Shaft + SAE 660 Bronze', rawStockSize: `Shaft Ø${fmtL(pivotDia + 16, 0)} × 65 mm`, finishedSize: `Journal Ø${fmtL(pivotDia, 1)} g6 + Belleville preload`, toleranceSpec: 'Zero radial play · Smooth hand sweep', notes: 'Bottom M12 locknut + thrust washer eliminates vertical chatter' },
      { itemNo: 3, partName: 'Slotted Toolholder Swing Arm & Gib Lock', qty: 1, material: '4140 Pre-Hard Bar', rawStockSize: `${fmtL(armSwingClearance + 45, 0)} × 38 × ${fmtL(armT, 0)}`, finishedSize: 'Dovetail or precision slot for radius slide', toleranceSpec: 'Tool tip height = exact lathe centerline ±0.05 mm', notes: 'Add M8 fine-pitch micrometer feed screw to dial diameter in 0.05 mm steps' },
      { itemNo: 4, partName: toolbitType === 'ccmt-carbide-insert' ? '10 mm CCMT Insert Boring Post' : '10 mm (3/8") HSS Toolbit Clamp Post', qty: 1, material: '4140 Steel + Carbide/HSS', rawStockSize: '24 × 24 × 55 mm', finishedSize: `Places tip at ${fmtL(centerH, 1)} above cross-slide`, toleranceSpec: 'Positive 7° rake for low cutting force', notes: 'Use sharp positive-rake inserts so manual sweep feels effortless' },
      { itemNo: 5, partName: `${fmtL(handleL, 0)} Knurled Sweep Handle & Depth Collar`, qty: 1, material: '1018 Steel Bar', rawStockSize: `Ø14 × ${fmtL(handleL, 0)}`, finishedSize: 'M10 threaded into turret body', toleranceSpec: 'Clears tailstock & chuck jaws', notes: 'Angle handle 15° upward for comfortable knuckle clearance' },
    ];

    const machiningOps: MachiningStepSpec[] = [
      { opNumber: 'OP 10', operation: 'Square Base Block & Bore Bronze Pivot Housing', machine: 'Vertical Mill + Boring Head', workholding: 'Precision mill vise', datumAndTolerance: 'Bore perpendicular ±0.02 mm', instruction: `Mill base plate to ${fmtL(basePlateH, 1)} thick, cut cross-slide mounting features, and bore the bronze bushing pocket dead vertical.` },
      { opNumber: 'OP 20', operation: 'Turn 4140 Pivot Turret & Lap Fit into Bronze Sleeve', machine: 'Engine Lathe', workholding: '3-jaw chuck', datumAndTolerance: 'Running clearance 0.015–0.025 mm', instruction: `Turn pivot shaft to Ø${fmtL(pivotDia, 1)} for a silky zero-play hand-turning fit inside the pressed SAE 660 bronze bushing.` },
      { opNumber: 'OP 30', operation: 'Mill Toolholder Arm, Radius Slot & Toolbit Height', machine: 'Vertical Mill', workholding: 'Machinist parallels', datumAndTolerance: `Tip exactly at ${fmtL(centerH, 1)} centerline`, instruction: 'Mount base on your lathe, scribe exact spindle center height with a headstock dead center, and mill tool seat to that exact elevation.' },
      { opNumber: 'OP 40', operation: 'Zero Pivot Axis to Spindle & Turn Calibration Sphere', machine: 'Engine Lathe', workholding: '3-jaw chuck + 25 mm aluminum bar', datumAndTolerance: 'Sphericity < 0.04 mm', instruction: 'Zero cross-slide so pivot centerline sits dead beneath the spindle axis, take light 0.25 mm passes, and check diameter with a micrometer in 3 axes.' },
    ];

    return makeBaseResult(
      'lathe-ball-turner',
      summary,
      bom,
      machiningOps,
      warnings,
      massKg,
      STANDARD_STRUCTURAL_HT,
      '0.02 mm Lapped Bronze Pivot',
      `Ø${fmtL(pivotDia, 1)} 4140 Turret`,
      cuttingForceN / 1000
    );
  }

  // =========================================================================
  // 13. LIVE-AXLE NARROWING & ALIGNMENT JIG
  // =========================================================================
  if (toolId === 'axle-narrowing-jig') {
    const axleFamily = pStr.axleFamily;
    const baseRailSection = pStr.baseRailSection;
    const flangeW = Math.max(950, pNum.flangeWidth);
    const barDia = Math.max(25.4, pNum.barDia);
    const carrierBore = Math.max(55, pNum.carrierBoreDia);
    const endBearing = Math.max(58, pNum.endBearingOd);
    const tubeOd = Math.max(55, pNum.tubeOd);

    const barLen = Math.round(flangeW + 320); // Extends past both outer towers
    const baseBeamLen = Math.round(flangeW + 240);

    // Self-weight simply-supported sag of precision ground solid 4140 alignment bar across half-span (center carrier to outer end tower)
    // Using half-span L_half = flangeW * 0.44 (since carrier pucks support center)
    const halfSpanMm = flangeW * 0.44;
    const barAreaMm2 = Math.PI * Math.pow(barDia / 2, 2);
    const barIMm4 = (Math.PI * Math.pow(barDia, 4)) / 64;
    const wPerMm = (barAreaMm2 * 7.85e-6) * 9.81; // N/mm
    // Distributed self-weight max deflection of bar segment between carrier puck and outer flange puck: 5 w L^4 / (384 E I)
    const barSagMm = Number(((5 * wPerMm * Math.pow(halfSpanMm, 4)) / (384 * 205000 * barIMm4)).toFixed(3));
    const fullSpanSagMm = Number(((5 * wPerMm * Math.pow(flangeW, 4)) / (384 * 205000 * barIMm4)).toFixed(3));
    const barMassKg = Number(((barAreaMm2 * barLen * 7.85e-6)).toFixed(1));
    const beamKgPerM = baseRailSection === '150x75-ibeam' ? 18.0 : baseRailSection === '120x60-rhs' ? 14.5 : 10.6;
    const totalMassKg = Number((barMassKg + (baseBeamLen / 1000) * beamKgPerM + 14.5).toFixed(1));

    const puckClearanceMm = 0.03; // H7/g6 precision sliding fit
    const concentricityTolMm = Number((barSagMm + puckClearanceMm).toFixed(3));

    if (barSagMm > 0.08) {
      warnings.push(
        `Alignment bar half-span sag is ${barSagMm} mm (target ≤ 0.08 mm). Step up ground bar diameter from Ø${fmtL(barDia, 1)} to Ø50.8 mm (2") TGP shafting.`
      );
    }
    if (barDia > Math.min(carrierBore, endBearing) - 14) {
      warnings.push(
        `Bar OD (Ø${fmtL(barDia, 1)}) leaves thin puck wall (< 7 mm radial wall) inside Ø${fmtL(Math.min(carrierBore, endBearing), 1)} bore — reduce bar OD or check bearing housing step.`
      );
    }

    const familyLabel =
      axleFamily === 'ford-9'
        ? 'Ford 9" Housing'
        : axleFamily === 'atlas-english'
        ? 'Ford Atlas / English'
        : axleFamily === 'gm-12-bolt'
        ? 'GM 10/12-Bolt'
        : 'Dana 44 / 60';

    const summary: ExtendedMachineSummary = {
      toolId: 'axle-narrowing-jig',
      title: 'Live-Axle Narrowing & Alignment Jig',
      shortTitle: 'Axle Narrowing Jig',
      subtitle: `${familyLabel} · ${fmtL(flangeW, 0)} Flange-to-Flange · Ø${fmtL(barDia, 1)} Ground Bar`,
      viewportTitle: `Live-Axle Narrowing & Alignment Jig (${familyLabel} · ${fmtL(flangeW, 0)})`,
      viewportSubMeta: `· Bar Ø${fmtL(barDia, 1)} × ${fmtL(barLen, 0)} · Carrier Ø${fmtL(carrierBore, 1)} · Sag ${barSagMm} mm`,
      exportSummary: `${familyLabel} · Span ${fmtL(flangeW, 0)} · Bar Ø${fmtL(barDia, 1)}`,
      slug: `axle-narrowing-jig-${Math.round(flangeW)}mm`,
      diagramTitle: 'LIVE-AXLE NARROWING & ALIGNMENT JIG — COAXIAL BAR & PUCK STACK',
      diagramSubtitle: 'Front Elevation: Center Carrier Pucks, Sliding Flange Towers & Ground Bar (left) · End Section: V-Cradle & Pinion Indexing (right)',
      specCardTitle: 'Alignment Bar Rigidity, Puck Fits & Welding Sequence',
      shopNote: 'Always weld axle housing ends in 4 opposing 25 mm stitches (12 → 6 → 3 → 9 o’clock) and test-slide the ground alignment bar after EVERY weld pass—if the bar binds, peen or apply a brief opposite-side chill pass before continuing.',
      kpis: [
        { label: 'Alignment Bar Spec', value: `Ø${fmtL(barDia, 1)}`, subtext: `Length ${fmtL(barLen, 0)} · ${fmtM(barMassKg)} TGP`, accent: 'blue' },
        { label: 'Half-Span Bar Sag', value: `${barSagMm} mm`, subtext: `Full unsupported ${fullSpanSagMm} mm`, accent: barSagMm <= 0.08 ? 'emerald' : 'amber' },
        { label: 'Coaxiality Budget', value: `±${concentricityTolMm} mm`, subtext: `H7/g6 puck bore (+0.03 mm)`, accent: 'emerald' },
        { label: 'Jig Assembly Mass', value: fmtM(totalMassKg), subtext: `Tube Ø${fmtL(tubeOd, 1)} · Base ${fmtL(baseBeamLen, 0)}`, accent: 'slate' },
      ],
      specs: [
        { label: 'Precision Alignment Bar', value: `Ø${fmtL(barDia, 1)} × ${fmtL(barLen, 0)} Turned, Ground & Polished (TGP) 4140`, highlight: 'blue' },
        { label: 'Carrier Centering Pucks (×2)', value: `Stepped OD Ø${fmtL(carrierBore, 1)} (-0.02 mm) · Bore Ø${fmtL(barDia, 1)} H7`, highlight: 'emerald' },
        { label: 'Housing-End Bearing Pucks (×2)', value: `Stepped OD Ø${fmtL(endBearing, 1)} (-0.02 mm) · Bore Ø${fmtL(barDia, 1)} H7` },
        { label: 'Base Rail & Sliding Towers', value: `${baseRailSection.toUpperCase()} × ${fmtL(baseBeamLen, 0)} with 2× Locking End Towers & Center Cradle` },
        { label: 'Pinion Angle Protractor', value: 'Bolt-On Diff Flange Datum Plate for Digital Inclinometer (±0.1°)' },
        { label: 'Target Housing Width', value: `${fmtL(flangeW, 0)} Flange-to-Flange (Axle Tube OD Ø${fmtL(tubeOd, 1)})` },
      ],
      metrics: { flangeW, barDia, barLen, carrierBore, endBearing, tubeOd, baseBeamLen, barSagMm, axleFamily, baseRailSection },
    };

    const bom: ToolBillItem[] = [
      { itemNo: 1, partName: 'Full-Length Precision Ground Alignment Bar', qty: 1, material: '4140 TGP (Turned, Ground & Polished)', rawStockSize: `Ø${fmtL(barDia, 1)} × ${fmtL(barLen, 0)}`, finishedSize: 'Straightness ≤ 0.05 mm/m · Chamfer ends', toleranceSpec: 'OD -0.000 / -0.025 mm (g6)', notes: 'Do NOT weld near bar without anti-spatter sleeve & leather wrap' },
      { itemNo: 2, partName: `Diff Carrier Centering Pucks (${familyLabel})`, qty: 2, material: '6061-T6 Billet or 1018 Steel', rawStockSize: `Ø${fmtL(carrierBore + 10, 0)} × 45 mm`, finishedSize: `OD Ø${fmtL(carrierBore, 1)} / Bore Ø${fmtL(barDia, 1)} H7`, toleranceSpec: 'Concentricity < 0.015 mm TIR', notes: 'Turn both OD and ID in one chucking so bearing axis is dead true' },
      { itemNo: 3, partName: 'Axle Housing-End Bearing Pucks (Flange Ends)', qty: 2, material: '6061-T6 Billet or 1018 Steel', rawStockSize: `Ø${fmtL(endBearing + 10, 0)} × 55 mm`, finishedSize: `OD Ø${fmtL(endBearing, 1)} / Bore Ø${fmtL(barDia, 1)} H7`, toleranceSpec: 'Concentricity < 0.015 mm TIR', notes: 'Add M10 lock-collar screw + brass tip to hold flange spacing during tacking' },
      { itemNo: 4, partName: 'Jig Spine Rail & 2× Sliding V-Block End Towers', qty: 1, material: `${baseRailSection.toUpperCase()} + 10 mm Plate`, rawStockSize: `${fmtL(baseBeamLen, 0)} Spine + 10 mm Gussets`, finishedSize: 'Adjustable width 800–1750 mm with M12 lock bolts', toleranceSpec: 'Supports housing at ergonomic 950 mm weld height', notes: 'Mount on locking castors or bolt directly to your fixture table' },
      { itemNo: 5, partName: 'Center Diff Cradle & Pinion-Angle Indexing Bracket', qty: 1, material: '10 mm Mild Steel Laser Plate', rawStockSize: '260 × 220 × 10 mm', finishedSize: 'Rotates housing 360° & locks pinion angle', toleranceSpec: 'Flat datum pad for digital angle finder', notes: 'Allows setting 4-link brackets & spring perches in the same setup' },
    ];

    const machiningOps: MachiningStepSpec[] = [
      { opNumber: 'OP 10', operation: 'Turn & Bore Carrier and End-Bearing Pucks in Single Chucking', machine: 'Engine Lathe', workholding: '3-jaw chuck + boring bar', datumAndTolerance: 'TIR ≤ 0.015 mm; bore H7 slip fit', instruction: `Bore all 4 pucks to a smooth hand-push fit on the Ø${fmtL(barDia, 1)} TGP bar, then finish-turn the bearing ODs without removing from chuck (or on a ground mandrel).` },
      { opNumber: 'OP 20', operation: 'Fabricate Spine Beam, Sliding End Towers & Diff Cradle', machine: 'MIG Welder + Drill Press', workholding: 'Flat welding table', datumAndTolerance: 'Towers slide freely with zero bind', instruction: 'Weld end-tower carriages with M12 jacking bolts so the axle assembly can be leveled and rotated 360° while welding.' },
      { opNumber: 'OP 30', operation: 'Cut Axle Tubes Square, Chamfer 35° & Assemble on Bar', machine: 'Cold Saw / Lathe + Angle Grinder', workholding: 'Jig bar + 4 pucks', datumAndTolerance: `Flange-to-flange ${fmtL(flangeW, 0)} ±0.5 mm`, instruction: 'Slide carrier pucks into main bearing caps, bolt caps to spec, thread alignment bar through, mount housing ends on outer pucks, and verify exact width.' },
      { opNumber: 'OP 40', operation: 'Balanced Quadrant Welding & Live Bar-Slide Verification', machine: 'TIG / MIG Welder', workholding: 'Live-Axle Jig', datumAndTolerance: 'Bar slides out by hand when cool', instruction: 'Tack at 12, 6, 3, 9 o’clock, check bar freedom, then weld 30 mm opposing stitches rotating 180° each pass until sealed.' },
    ];

    return makeBaseResult(
      'axle-narrowing-jig',
      summary,
      bom,
      machiningOps,
      warnings,
      totalMassKg,
      STANDARD_STRUCTURAL_HT,
      `Ø${fmtL(barDia, 1)} H7/g6 Pucks`,
      `Sag ${barSagMm} mm (½-Span)`,
      2.5
    );
  }

  // =========================================================================
  // 14. DEEP-THROAT LOUVRE PRESS FRAME
  // =========================================================================
  const driveStyle = pStr.driveStyle;
  const sheetAlloy = pStr.sheetAlloy;
  const throat = Math.max(450, pNum.throatDepth);
  const louvreW = Math.max(38, pNum.louvreWidth);
  const maxT = Math.max(0.8, pNum.maxSheetThick);
  const spineD = Math.max(140, pNum.spineDepth);
  const plateT = Math.max(10, pNum.plateThick);

  const shearMpa =
    sheetAlloy === 'stainless-304' ? 460 : sheetAlloy === 'aluminum-3003' ? 140 : 320;
  // Combined progressive shear + stretch-form dome punch force
  const reqForceN = louvreW * maxT * shearMpa * (0.72 + 0.36);
  const reqForceKn = Number((reqForceN / 1000).toFixed(1));
  const reqUsTons = Number((reqForceKn / 8.8964).toFixed(1));
  const ramRatingTons = driveStyle === 'bottle-jack-12t' ? 12 : driveStyle === 'air-hyd-8t' ? 8 : 5;
  const ramRatingN = ramRatingTons * 8896.4;

  // Boxed twin-plate C-frame spine (twin plates spaced 90 mm apart with 12 mm top/bottom flanges)
  const designForceN = Math.max(reqForceN * 1.4, ramRatingN * 0.65);
  const bendingMomentNmm = designForceN * throat;
  const flangeW = 100;
  const flangeT = Math.max(12, plateT);
  const I_box =
    (flangeW * Math.pow(spineD, 3) - (flangeW - 2 * plateT) * Math.pow(Math.max(40, spineD - 2 * flangeT), 3)) / 12;
  const sectionModMm3 = I_box / (spineD / 2);
  const spineStressMpa = Math.round(bendingMomentNmm / Math.max(1, sectionModMm3));
  const spineFos = Number((250 / Math.max(1, spineStressMpa)).toFixed(2));
  // Combined top + bottom cantilever jaw opening deflection (2 * F * L^3 / (3 E I))
  const jawOpenFlexMm = Number(((2 * reqForceN * Math.pow(throat, 3)) / (3 * 205000 * I_box)).toFixed(2));
  const frameMassKg = Number(
    (((2 * throat + 520) * (2 * plateT * spineD + 2 * flangeW * flangeT) * 7.85e-6) + 28).toFixed(1)
  );

  if (reqUsTons > ramRatingTons * 0.85) {
    warnings.push(
      `Punch load (${reqUsTons} US Tons) exceeds 85% of ${ramRatingTons}-Ton ram rating — upgrade to 12-Ton hydraulic drive or reduce die width.`
    );
  }
  if (jawOpenFlexMm > 1.8) {
    warnings.push(
      `Throat jaw spring deflection (${jawOpenFlexMm} mm) is high — die shear clearance will open unevenly. Increase spine depth above ${fmtL(spineD + 40, 0)} or add corner knee gussets.`
    );
  }
  if (spineFos < 2.0) {
    warnings.push(
      `C-frame bending FOS (${spineFos}× at ${spineStressMpa} MPa) is below 2.0× fatigue target — thicken flanges or deepen spine section.`
    );
  }

  const lSummary: ExtendedMachineSummary = {
    toolId: 'louvre-press-frame',
    title: 'Deep-Throat Louvre Press Frame',
    shortTitle: 'Louvre Press Frame',
    subtitle: `${fmtL(throat, 0)} Throat · ${fmtL(louvreW, 1)} Die · ${ramRatingTons}-Ton ${driveStyle === 'air-hyd-8t' ? 'Air-Hyd' : driveStyle === 'bottle-jack-12t' ? 'Hydraulic' : 'Manual'}`,
    viewportTitle: `Deep-Throat Louvre Press Frame (${fmtL(throat, 0)} Throat · ${ramRatingTons}T)`,
    viewportSubMeta: `· Req ${reqUsTons}T (${reqForceKn} kN) · Jaw Flex ${jawOpenFlexMm} mm · Spine FOS ${spineFos}×`,
    exportSummary: `Throat ${fmtL(throat, 0)} · Die ${fmtL(louvreW, 1)} · ${reqUsTons}T / ${ramRatingTons}T`,
    slug: `louvre-press-${Math.round(throat)}mm`,
    diagramTitle: 'DEEP-THROAT LOUVRE PRESS FRAME — BOXED C-SPINE & DIE ALIGNMENT',
    diagramSubtitle: 'Side Elevation: Twin-Plate Boxed C-Frame, Ram & Stripper Guide (left) · Die Cross-Section: Shear Edge & Dome Clearance (right)',
    specCardTitle: 'Punch Tonnage, Throat Deflection & C-Frame Stress Audit',
    shopNote: 'Keep punch-to-die shear blade clearance to 8–10% of sheet thickness (~0.12 mm for 1.2 mm steel) and guide the upper ram on twin hardened linear posts so throat flex never kisses the hardened D2 shear edge.',
    kpis: [
      { label: 'Punch Force Req.', value: `${reqUsTons} T`, subtext: `${reqForceKn} kN vs ${ramRatingTons}T ram`, accent: reqUsTons <= ramRatingTons * 0.85 ? 'emerald' : 'amber' },
      { label: 'Throat Jaw Flex', value: `${jawOpenFlexMm} mm`, subtext: `At ${fmtL(throat, 0)} deep reach`, accent: jawOpenFlexMm <= 1.6 ? 'emerald' : 'amber' },
      { label: 'C-Spine Bending FOS', value: `${spineFos}×`, subtext: `${spineStressMpa} MPa (A36 250 MPa)`, accent: spineFos >= 2.2 ? 'blue' : 'amber' },
      { label: 'Frame Build Mass', value: fmtM(frameMassKg), subtext: `Box ${fmtL(spineD, 0)} × ${fmtL(plateT, 0)} Twin Plate`, accent: 'slate' },
    ],
    specs: [
      { label: 'Throat Reach & Capacity', value: `${fmtL(throat, 0)} Clear Throat (Reaches center of ${fmtL(throat * 2, 0)} wide bonnet)`, highlight: 'blue' },
      { label: 'Boxed C-Frame Construction', value: `Twin ${fmtL(plateT, 0)} Laser Side Plates + ${fmtL(flangeW, 0)}×${fmtL(flangeT, 0)} Flanges (${fmtL(spineD, 0)} Deep)`, highlight: 'emerald' },
      { label: 'Ram Drive & Return', value: driveStyle === 'air-hyd-8t' ? '8T Air-Over-Hydraulic Foot Pedal Ram + Dual Return Springs' : driveStyle === 'bottle-jack-12t' ? '12T Hydraulic Cylinder + Guided Twin-Post Die Shoe' : 'Manual Compound Toggle Lever Head' },
      { label: 'Die Clearance & Material', value: `D2 / O1 Hardened 58–60 HRC · Shear Gap ${(maxT * 0.09).toFixed(2)} mm (${sheetAlloy})` },
      { label: 'Sheet Support & Indexing', value: 'Adjustable Back-Gauge Fence + Laser Crosshair Center-Mark Pointer' },
      { label: 'Recommended Stand', value: 'Pedestal Floor Stand w/ Bolt-Down Base & Removable Bonnet Side Wings' },
    ],
    metrics: { throat, louvreW, maxT, spineD, plateT, reqUsTons, reqForceKn, jawOpenFlexMm, spineFos, driveStyle, sheetAlloy },
  };

  const lBom: ToolBillItem[] = [
    { itemNo: 1, partName: 'Twin Deep-Throat C-Frame Side Plates', qty: 2, material: 'S275 / A36 Mild Steel Plate', rawStockSize: `${fmtL(throat + spineD + 90, 0)} × ${fmtL(spineD * 2 + 260, 0)} × ${fmtL(plateT, 0)}`, finishedSize: `Internal R65 knee fillets · ${fmtL(throat, 0)} throat`, toleranceSpec: 'Laser-cut matched pair ±0.2 mm', notes: 'Large R65 inner throat radii eliminate weld/fatigue stress risers' },
    { itemNo: 2, partName: 'Top, Bottom & Spine Perimeter Flange Wraps', qty: 4, material: 'Mild Steel Flat Bar', rawStockSize: `${fmtL(flangeW, 0)} × ${fmtL(flangeT, 0)} × ${fmtL(throat + spineD, 0)}`, finishedSize: 'Box-welded continuous perimeter around twin plates', toleranceSpec: 'Full-penetration V-groove welds at throat knees', notes: 'Triples bending stiffness compared to open flat plate' },
    { itemNo: 3, partName: 'Upper & Lower Die Bolster Plates + Twin Ø25 Guide Posts', qty: 1, material: '4140 Pre-Hard + Ground Thomson Shafts', rawStockSize: '200 × 150 × 25 mm Plates + 2× Ø25 Posts', finishedSize: 'Bronze-bushed anti-rotation die shoe', toleranceSpec: 'Parallel within 0.05 mm across die face', notes: 'Prevents male louvre punch from twisting into female shear blade' },
    { itemNo: 4, partName: `Matched ${fmtL(louvreW, 1)} Male/Female Louvre Punch & Die Set`, qty: 1, material: 'D2 / O1 Tool Steel (58–60 HRC)', rawStockSize: `${fmtL(louvreW + 40, 0)} × 65 × 45 mm Blocks`, finishedSize: `Shear blade + crowned forming dome (${fmtL(louvreW, 1)})`, toleranceSpec: `Blade clearance ${(maxT * 0.09).toFixed(2)} mm`, notes: 'Polish forming dome to 600 grit mirror to eliminate aluminum galling' },
    { itemNo: 5, partName: `${ramRatingTons}-Ton Ram Assembly, Return Springs & Adjustable Fence`, qty: 1, material: 'Hydraulic Cylinder + 50×50 RHS Stand', rawStockSize: '150 mm Stroke Ram + Foot Air Valve', finishedSize: 'Hands-free foot operation so both hands steer bonnet', toleranceSpec: 'Positive depth stop collar for identical dome height', notes: 'Add inexpensive red line-laser module above die to hit scribe marks fast' },
  ];

  const lOps: MachiningStepSpec[] = [
    { opNumber: 'OP 10', operation: 'Laser-Cut Twin C-Frame Side Plates & Internal Baffle Ribs', machine: 'CNC Fiber Laser / Plasma', workholding: 'Flat prime plate', datumAndTolerance: 'Matched pair ±0.2 mm', instruction: 'Cut both C-plates with generous R65 inside throat radii and tab-and-slot internal bulkhead spacers.' },
    { opNumber: 'OP 20', operation: 'Box-Weld C-Frame Spine & Stress-Check Throat Squareness', machine: 'MIG Welder + Welding Table', workholding: 'Clamped flat on fixture table', datumAndTolerance: 'Upper/lower jaw faces parallel within 0.5 mm', instruction: 'Stitch-weld outer perimeter flange wraps alternating left/right sides so the deep throat stays dead straight.' },
    { opNumber: 'OP 30', operation: 'Machine Die Bolsters & Line-Bore Twin Ø25 Guide Post Shoe', machine: 'Vertical Mill', workholding: 'Bolted pair in mill vise', datumAndTolerance: 'Post centers ±0.03 mm', instruction: 'Stack upper and lower die shoes together, drill and ream twin guide post bores in one setup for effortless binding-free stroke.' },
    { opNumber: 'OP 40', operation: 'Heat-Treat Louvre Dies, Shim Shear Gap & Test-Punch Scrap', machine: 'Heat Treat + Surface Grinder', workholding: 'Magnetic chuck', datumAndTolerance: `Uniform ${(maxT * 0.09).toFixed(2)} mm shear gap`, instruction: 'Harden D2 dies to 59 HRC, set mechanical stroke stop collar, and test-punch 5 consecutive louvres on 1.2 mm scrap checking burr-free shear.' },
  ];

  return makeBaseResult(
    'louvre-press-frame',
    lSummary,
    lBom,
    lOps,
    warnings,
    frameMassKg,
    STANDARD_STRUCTURAL_HT,
    `${(maxT * 0.09).toFixed(2)} mm Shear Gap`,
    `Throat Flex ${jawOpenFlexMm} mm`,
    reqForceKn
  );
}
