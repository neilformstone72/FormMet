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
  {
    id: 'chassis-datum-table',
    name: 'Car-Length Chassis Datum Table / Frame Jig',
    shortName: 'Chassis Datum Table',
    category: 'Full-Chassis Frame Jig',
    summary:
      'Twin heavy RHS main rails with leveling jack-screw feet, sliding cross-bridges, adjustable datum towers & rail-deflection audit.',
    status: 'active',
  },
  {
    id: 'universal-compact-bender',
    name: 'Benchtop Universal Compact Bender (Hossfeld-Style)',
    shortName: 'Compact Bar Bender',
    category: 'Flat Bar, Rod & Bracket Bending',
    summary:
      'Heavy-plate pivot pedestal, interchangeable round/acute bending dies, telescoping leverage arm & human hand-pull audit.',
    status: 'active',
  },
  {
    id: 'engine-run-stand',
    name: 'Universal Engine Run-In & Test Stand',
    shortName: 'Engine Run Stand',
    category: 'Engine Bench-Firing & Testing',
    summary:
      'Rolling RHS frame with sliding motor-mount towers, radiator cradle, battery/gauge control mast & CG tip-stability margin.',
    status: 'active',
  },
  {
    id: 'vehicle-rotisserie',
    name: 'Universal Vehicle Bodyshell Rotisserie',
    shortName: 'Vehicle Rotisserie',
    category: '360° Restoration & Chassis Spit',
    summary:
      'MK2 Escort–baseline rolling twin-mast car rotisserie with hydraulic lift jacks, telescoping tie-beam, CG balance leadscrew & 360° swing check.',
    status: 'active',
  },
  {
    id: 'power-hacksaw',
    name: 'Commercial-Blade Mechanical Power Hacksaw',
    shortName: 'Power Hacksaw',
    category: 'Automatic Bar & Tube Cold Sawing',
    summary:
      'Prismatic-guide reciprocating bow saw sized for standard UK/US 12", 14" & 18" (300/350/450 mm) commercial bimetal blades with return lift & dashpot feed.',
    status: 'active',
  },
  {
    id: 'mini-lathe',
    name: 'DIY Benchtop Mini Lathe (Drill / Dremel / DC Drive)',
    shortName: 'DIY Mini Lathe',
    category: 'Budget Benchtop Turning',
    summary:
      'Low-cost home-built metal/brass/plastic bench lathe using a 43 mm corded drill, Dremel rotary tool, or salvaged treadmill motor, pillow-block spindle & SBR/skate-bearing ways.',
    status: 'active',
  },
  {
    id: 'mini-mill',
    name: 'DIY Benchtop Mini Milling Machine (Router / Drill / ER11)',
    shortName: 'DIY Mini Mill',
    category: 'Budget Benchtop Milling',
    summary:
      'Compact benchtop vertical mill using a 65 mm trim router, 43 mm drill, Dremel rotary tool, or 500 W ER11 spindle on a sand-filled RHS/PFC column & cross-slide/SBR16 XY table.',
    status: 'active',
  },
  {
    id: 'benchtop-vertical-mill',
    name: 'Welded Benchtop Vertical Mill (Zero-Lathe · HE30 Alu)',
    shortName: 'Welded Vertical Mill',
    category: 'Zero-Lathe Welded Mill',
    summary:
      'Zero-lathe welded SHS column vertical mill sized for a DAEDALUS 600 W Ø55 mm ER11 brushless spindle, twin SBR20 rails, Tr12×2 Z-screw & HE30 (6082-T6) aluminium cutting physics.',
    status: 'active',
  },
  {
    id: 'fixed-bridge-cnc-mill',
    name: 'Fixed-Bridge CNC Mill (2.2 kW ER20 / 400 W ER16)',
    shortName: 'Fixed-Bridge CNC Mill',
    category: 'CNC Bridge Milling',
    summary:
      'Blank-sheet dual-column fixed-bridge (moving-table) CNC mill sized around a 2.2 kW 220 V 400 Hz ER20 air-cooled spindle (with 400 W 48 V ER16 Ø55.6 mm, 600 W ER11 & 800 W options), HGR20/25 profile rails, SFU1605/1610/2005 ballscrews, beam deflection & critical speed maths.',
    status: 'active',
  },
  {
    id: 'tube-beader',
    name: 'Hand-Crank Hardline Tube Beader',
    shortName: 'Hardline Tube Beader',
    category: 'Tube End Retention Beading',
    summary:
      'Vise- or bench-mounted geared rotary tube beader with cantilevered 4140 grooved mandrel, sliding upper convex bead wheel, depth stop collar & mandrel bending FOS.',
    status: 'active',
  },
  {
    id: 'sheet-punch-crimper',
    name: 'Hand-Lever Sheet Punch & Flange Crimper (Roper Whitney Style)',
    shortName: 'Sheet Punch & Crimper',
    category: 'Hole Punching & Lap Joggling',
    summary:
      'Compound-lever twin-plate C-frame portable/bench tool with quick-change O1/D2 round punches & dies plus stepped lap-flange crimping jaws.',
    status: 'active',
  },
  {
    id: 'matched-bending-seamers',
    name: 'Matched Compound-Lever Hand Seamers & Panel Pliers',
    shortName: 'Matched Hand Seamers',
    category: 'In-Situ Thin-Gauge Folding & Hems',
    summary:
      'CNC-plasma-cut compound twin-pivot parallel hand seamers with bolt-on non-marring brass/Delrin jaws in matched straight, 45°/90° tight-access & narrow curved-lip sets.',
    status: 'active',
  },
  {
    id: 'panel-slappers-dollies',
    name: 'Coachbuilding Panel-Beating Slappers, Spoons & Dollies',
    shortName: 'Slappers & Dollies',
    category: 'Planishing, Crown Forming & Shrinking',
    summary:
      'Spring-steel planishing & cross-scored shrinking slappers paired with CNC-profiled heel, toe & curved comma dollies sized for soft aluminium & thin steel skins.',
    status: 'active',
  },
  {
    id: 'cleco-edge-pliers',
    name: 'Compound Cleco & Edge-Grip Bodywork Pliers',
    shortName: 'Cleco & Edge Pliers',
    category: 'Panel Pinning & Skin Alignment',
    summary:
      'Low-effort compound-lever Cleco fastener & edge-clamp pliers with CNC-plasma cheek plates, ergonomic plunger fork & 45° tight-access head for rapid skin trial-fitting.',
    status: 'active',
  },
  {
    id: 'fluting-shrinking-pliers',
    name: 'Sheet-Metal Fluting & Curved-Flange Shrinking Pliers',
    shortName: 'Fluting Pliers',
    category: 'Curved Flange Gathering & Tucking',
    summary:
      'Compound-lever dual-anvil fluting pliers with interchangeable brass/steel noses for gathering curved wheel-arch, bulkhead & lightening-hole flanges without tearing.',
    status: 'active',
  },
  {
    id: 'tube-saddle-protractor',
    name: 'Tube Centerline Saddle Protractor & Clocking Clamp',
    shortName: 'Tube Saddle Protractor',
    category: 'Tube Layout & Clocking Gauge',
    summary:
      'Self-centering V-saddle wrap clamp with 360° engraved dial, digital cube datum flat & sliding centerline scriber for roll cages & multi-bend headers.',
    status: 'active',
  },
  {
    id: 'connector-pin-tool',
    name: 'Deutsch & Superseal Complete Crimp, Strip & Pin Service Kit',
    shortName: 'Deutsch / Superseal Kit',
    category: 'Motorsport Wiring & Terminal Tooling',
    summary:
      'Complete harness tooling kit: 4-indent solid contact crimper (IWD/AF8), open-barrel F-crimp + seal jaw tool, stepped wire stripper, DT wedge hooks, HD/AS split sleeves (Sz 20–8), Superseal 1.5/2.8 twin-lance forks, seal/plug pusher & Delrin bench vice.',
    status: 'active',
  },
  {
    id: 'cardboard-cad-template',
    name: 'CAD Template Maker',
    shortName: 'CAD Template Maker',
    category: 'CAD Layout & Fabrication Templates',
    summary:
      'Rapid geometric layout & polygon template generator for custom brackets, gussets, and firewall mockups.',
    status: 'active',
  },
];

export const CARTRIDGE_C_FRAME_TOOL_DEF: ExtendedToolCatalogDef = {
  id: 'cartridge-c-frame',
  name: 'Cartridge C-Frame Press / Holder',
  shortName: 'Cartridge C-Frame',
  category: 'Shrinker / Joggle / Bead Frame',
  summary:
    'Twin-plate C-frame machine & compound toggle drive built to hold drop-in Shrinker/Stretcher Jaws, Joggling Dies & Bead Forming Dies.',
  status: 'active',
};

const EXTENDED_ID_SET = new Set<string>([
  CARTRIDGE_C_FRAME_TOOL_DEF.id,
  ...EXTENDED_TOOL_CATALOG.map((t) => t.id),
]);

export function isExtendedToolId(id: ToolMakingToolId): id is ExtendedToolMakingId {
  return EXTENDED_ID_SET.has(id);
}

export const EXTENDED_TOOL_PARAM_SCHEMAS: Record<ExtendedToolMakingId, ExtendedParamField[]> = {
  'cartridge-c-frame': [
    {
      key: 'cartridgeStd',
      label: 'Matched Cartridge Envelope',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'lancaster-standard',
      options: [
        { value: 'lancaster-standard', label: 'Lancaster / Eastwood 38×22.2 mm (Ø9.52 mm Pin)' },
        { value: 'heavy-cast-48', label: 'Heavy-Duty 48×28 mm (Ø12.7 mm Pin)' },
        { value: 'custom-cartridge', label: 'Custom Mid-Frame 42×25 mm (Ø10.0 mm Pin)' },
      ],
    },
    {
      key: 'driveStyle',
      label: 'Actuation Linkage Style',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'hand-lever',
      options: [
        { value: 'hand-lever', label: 'Benchtop Compound Hand Lever' },
        { value: 'foot-pedal', label: 'Floor Stand + Foot-Pedal Linkage (Hands-Free)' },
      ],
    },
    { key: 'throatDepth', label: 'Usable Throat Depth', type: 'number', unitKind: 'length', defaultMmOrVal: 115, min: 75, max: 240, step: 5 },
    { key: 'plateThick', label: 'Twin Cheek Plate Thickness (Each)', type: 'number', unitKind: 'length', defaultMmOrVal: 12, min: 8, max: 22, step: 1 },
    { key: 'handleLen', label: 'Lever / Pedal Arm Length', type: 'number', unitKind: 'length', defaultMmOrVal: 460, min: 300, max: 720, step: 10 },
    { key: 'targetRamTons', label: 'Design Ram Force (US Tons)', type: 'number', unitKind: 'ton', defaultMmOrVal: 1.8, min: 0.8, max: 4.0, step: 0.1 },
  ],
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
  'chassis-datum-table': [
    {
      key: 'railSection',
      label: 'Main Longitudinal Rail Section',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: '150x100x6',
      options: [
        { value: '120x80x5', label: '120×80×5 mm RHS (Kit Car / Spaceframe)' },
        { value: '150x100x6', label: '150×100×6 mm RHS (Hot Rod / Pro Street)' },
        { value: '200x100x8', label: '200×100×8 mm RHS (Heavy Unibody / 4×4)' },
      ],
    },
    { key: 'tableLength', label: 'Overall Jig Table Length', type: 'number', unitKind: 'length', defaultMmOrVal: 3600, min: 2400, max: 5200, step: 100 },
    { key: 'railSpacing', label: 'Main Rail Center-to-Center Width', type: 'number', unitKind: 'length', defaultMmOrVal: 1100, min: 750, max: 1550, step: 50 },
    { key: 'workHeight', label: 'Datum Surface Working Height', type: 'number', unitKind: 'length', defaultMmOrVal: 760, min: 550, max: 1000, step: 20 },
    { key: 'chassisLoadKg', label: 'Design Chassis / Shell Mass', type: 'number', unitKind: 'mass', defaultMmOrVal: 550, min: 150, max: 1800, step: 50 },
    { key: 'legPairs', label: 'Leveling Jack-Screw Leg Pairs', type: 'number', unitKind: 'none', defaultMmOrVal: 3, min: 2, max: 5, step: 1 },
  ],
  'universal-compact-bender': [
    {
      key: 'stockProfile',
      label: 'Primary Workpiece Stock',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'flat-bar-mild',
      options: [
        { value: 'flat-bar-mild', label: 'Mild Steel Flat Bar (Brackets & Straps)' },
        { value: 'round-rod-mild', label: 'Solid Mild Steel Rod (Hangers & Stays)' },
        { value: 'flat-bar-stainless', label: '304 Stainless Flat Bar (Exhaust Hangers)' },
      ],
    },
    { key: 'maxBarWidth', label: 'Max Flat Bar Width', type: 'number', unitKind: 'length', defaultMmOrVal: 50, min: 20, max: 100, step: 5 },
    { key: 'maxBarThick', label: 'Max Stock Thickness / Rod Dia', type: 'number', unitKind: 'length', defaultMmOrVal: 8, min: 3, max: 16, step: 1 },
    { key: 'dieRadius', label: 'Forming Die Radius', type: 'number', unitKind: 'length', defaultMmOrVal: 25, min: 12, max: 65, step: 2 },
    { key: 'handleLen', label: 'Telescoping Leverage Handle Length', type: 'number', unitKind: 'length', defaultMmOrVal: 1100, min: 600, max: 1600, step: 50 },
    { key: 'pivotPinDia', label: 'Main Hardened Pivot Pin OD', type: 'number', unitKind: 'length', defaultMmOrVal: 32, min: 20, max: 50, step: 2 },
  ],
  'engine-run-stand': [
    {
      key: 'engineClass',
      label: 'Target Engine Family',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'v8-iron-sb',
      options: [
        { value: 'inline-4-alloy', label: 'Inline-4 / K-Series / Cosworth (~150 kg)' },
        { value: 'inline-6-jz', label: 'Inline-6 / 2JZ / BMW M50 (~230 kg)' },
        { value: 'v8-iron-sb', label: 'Small-Block / LS V8 (~270 kg)' },
        { value: 'v8-big-block', label: 'Big-Block V8 / Diesel (~380 kg)' },
      ],
    },
    { key: 'standLength', label: 'Frame Rail Length', type: 'number', unitKind: 'length', defaultMmOrVal: 1150, min: 850, max: 1600, step: 50 },
    { key: 'standWidth', label: 'Castor Track Width', type: 'number', unitKind: 'length', defaultMmOrVal: 760, min: 600, max: 1050, step: 20 },
    { key: 'engineMassKg', label: 'Wet Engine + Bellhousing Mass', type: 'number', unitKind: 'mass', defaultMmOrVal: 270, min: 100, max: 550, step: 10 },
    { key: 'crankHeight', label: 'Crank Centerline Height', type: 'number', unitKind: 'length', defaultMmOrVal: 680, min: 520, max: 880, step: 20 },
    { key: 'peakTorqueNm', label: 'Throttle-Blip Reaction Torque (Nm)', type: 'number', unitKind: 'none', defaultMmOrVal: 520, min: 150, max: 1100, step: 20 },
  ],
  'vehicle-rotisserie': [
    {
      key: 'balanceDrive',
      label: 'Pivot Indexing & Lift Drive',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'manual-pin-jack',
      options: [
        { value: 'manual-pin-jack', label: '3T/8T Long-Ram Jacks + 12-Pos 30° Lock Pin' },
        { value: 'worm-gear-crank', label: 'Long-Ram Jacks + Self-Locking Worm Crank' },
      ],
    },
    { key: 'bodyLength', label: 'Bodyshell Mount-to-Mount Length', type: 'number', unitKind: 'length', defaultMmOrVal: 3980, min: 2600, max: 5600, step: 50 },
    { key: 'bodyWidth', label: 'Bodyshell Overall Width', type: 'number', unitKind: 'length', defaultMmOrVal: 1570, min: 1200, max: 2150, step: 20 },
    { key: 'bodyHeight', label: 'Bodyshell Height (Sills to Roof)', type: 'number', unitKind: 'length', defaultMmOrVal: 1080, min: 820, max: 1450, step: 20 },
    { key: 'shellMassKg', label: 'Bare Shell / Rollcage Mass', type: 'number', unitKind: 'mass', defaultMmOrVal: 290, min: 140, max: 750, step: 10 },
    { key: 'cgHeightAboveRails', label: 'Shell CG Height Above Rail Datum', type: 'number', unitKind: 'length', defaultMmOrVal: 380, min: 220, max: 620, step: 10 },
    { key: 'mountWidthSpan', label: 'Bumper / Rail Bracket Span', type: 'number', unitKind: 'length', defaultMmOrVal: 820, min: 550, max: 1250, step: 20 },
  ],
  'power-hacksaw': [
    {
      key: 'bladeStandard',
      label: 'Commercial Blade Size (UK / USA)',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: '14x1-350x25',
      options: [
        { value: '12x1-300x25', label: '12" × 1" × .050" (300×25×1.25 mm) — Bench Standard' },
        { value: '14x1-350x25', label: '14" × 1" × .050" (350×25×1.25 mm) — Popular UK/US' },
        { value: '14x1.25-350x32', label: '14" × 1-1/4" × .062" (350×32×1.60 mm) — Heavy' },
        { value: '18x1.25-450x32', label: '18" × 1-1/4" × .062" (450×32×1.60 mm) — Industrial' },
      ],
    },
    {
      key: 'driveMethod',
      label: 'Crank & Reduction Drive',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'v-belt-crank',
      options: [
        { value: 'v-belt-crank', label: '3-Step V-Belt Countershaft + Return Lift Cam' },
        { value: 'worm-gear-crank', label: 'Worm Gearbox + Connecting-Rod Crank' },
      ],
    },
    { key: 'maxStockDia', label: 'Max Round / Square Cut Capacity', type: 'number', unitKind: 'length', defaultMmOrVal: 135, min: 75, max: 220, step: 5 },
    { key: 'strokeLength', label: 'Reciprocating Crank Stroke', type: 'number', unitKind: 'length', defaultMmOrVal: 115, min: 80, max: 165, step: 5 },
    { key: 'motorHp', label: 'Drive Motor Power (HP)', type: 'number', unitKind: 'none', defaultMmOrVal: 0.75, min: 0.33, max: 2.0, step: 0.25 },
    { key: 'strokesPerMin', label: 'Cutting Speed (Strokes / Min)', type: 'number', unitKind: 'none', defaultMmOrVal: 75, min: 45, max: 130, step: 5 },
    { key: 'bladeTpi', label: 'Target Blade Pitch (TPI)', type: 'number', unitKind: 'none', defaultMmOrVal: 10, min: 4, max: 18, step: 2 },
  ],
  'mini-lathe': [
    {
      key: 'headstockDrive',
      label: 'Headstock Power Unit (Common / Cheap)',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'corded-drill-43mm',
      options: [
        { value: 'corded-drill-43mm', label: '43 mm Euro-Neck Corded Drill + Coupled Pillow-Block Spindle' },
        { value: 'rotary-dremel-micro', label: 'Dremel / Rotary Tool (Ø19 mm Neck) Micro-Lathe' },
        { value: 'treadmill-dc-belt', label: 'Salvaged Treadmill / Washing-Machine DC Motor + 3-Step Belt' },
      ],
    },
    {
      key: 'bedWayStyle',
      label: 'Bed Ways & Carriage Slide',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'twin-sbr-rails',
      options: [
        { value: 'twin-sbr-rails', label: 'Twin SBR16/SBR20 Supported Linear Rails on Channel Bed' },
        { value: 'angle-iron-skate', label: 'Angle-Iron Ways + 608 Skate Bearing Carriage (Ultra-Cheap)' },
        { value: 'ground-shaft-bush', label: 'Twin Ø20 mm Chrome Shafts + LM20UU Linear Bearings' },
      ],
    },
    { key: 'swingOverBed', label: 'Swing Over Bed (2 × Center Height)', type: 'number', unitKind: 'length', defaultMmOrVal: 140, min: 70, max: 240, step: 10 },
    { key: 'betweenCenters', label: 'Distance Between Centers', type: 'number', unitKind: 'length', defaultMmOrVal: 300, min: 140, max: 600, step: 20 },
    { key: 'chuckDia', label: 'Chuck / Collet Nose OD', type: 'number', unitKind: 'length', defaultMmOrVal: 80, min: 30, max: 125, step: 5 },
    { key: 'leadscrewPitch', label: 'Feed Leadscrew Pitch (M10/M12/Tr12)', type: 'number', unitKind: 'length', defaultMmOrVal: 1.75, min: 1.0, max: 4.0, step: 0.25 },
    { key: 'spindleRpm', label: 'Operating Spindle Speed (RPM)', type: 'number', unitKind: 'rpm', defaultMmOrVal: 1100, min: 250, max: 6000, step: 50 },
  ],
  'mini-mill': [
    {
      key: 'spindleHead',
      label: 'Spindle Powerhead (Common / Cheap)',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'palm-router-65mm',
      options: [
        { value: 'palm-router-65mm', label: '65 mm Trim / Palm Router (710 W · 10k–30k RPM Alu/Plastic)' },
        { value: 'corded-drill-43mm', label: '43 mm Euro-Neck Drill + Aux Bearing ER16 Quill (Low-RPM)' },
        { value: 'dremel-rotary-19mm', label: 'Dremel / Rotary Tool (Ø19 mm Neck · Micro-Mill)' },
        { value: 'bldc-er11-500w', label: '500 W Air-Cooled ER11 Spindle (Ø52 mm Clamp · Quiet)' },
      ],
    },
    {
      key: 'tableArchitecture',
      label: 'XY Compound Table Style',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'cross-vise-upgrade',
      options: [
        { value: 'cross-vise-upgrade', label: 'Bolt-On Cast Cross-Slide Vise / BG-6300 XY Table (Easiest)' },
        { value: 'diy-sbr16-xy', label: 'DIY Twin SBR16 Linear Rail XY Stage + M12 Leadscrews' },
        { value: 'angle-skate-xy', label: 'Ultra-Budget Angle-Iron & 608 Skate Bearing XY Table' },
      ],
    },
    {
      key: 'columnSection',
      label: 'Vertical Column Structure',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: '80x80-rhs-concrete',
      options: [
        { value: '80x80-rhs-concrete', label: '80×80×5 mm Steel RHS (Sand / Concrete Filled · Rigid)' },
        { value: '100x50-pfc-bolt', label: '100×50 Steel PFC Channel + Bolted Gussets (No Welder)' },
        { value: '2080-alu-extrusion', label: '40×80 / 80×80 V-Slot Aluminum Extrusion (Bolt-Together)' },
      ],
    },
    { key: 'xTravel', label: 'X-Axis Table Travel (Left/Right)', type: 'number', unitKind: 'length', defaultMmOrVal: 200, min: 100, max: 400, step: 10 },
    { key: 'yTravel', label: 'Y-Axis Table Travel (Front/Back)', type: 'number', unitKind: 'length', defaultMmOrVal: 110, min: 60, max: 220, step: 10 },
    { key: 'zTravel', label: 'Z-Axis Head Vertical Travel', type: 'number', unitKind: 'length', defaultMmOrVal: 150, min: 70, max: 280, step: 10 },
    { key: 'maxEndmillDia', label: 'Target Endmill Diameter', type: 'number', unitKind: 'length', defaultMmOrVal: 6.0, min: 2.0, max: 12.0, step: 0.5 },
  ],
  'benchtop-vertical-mill': [
    {
      key: 'spindleType',
      label: 'Spindle Package & Mount Clamp',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'daedalus-600w-er11',
      options: [
        { value: 'daedalus-600w-er11', label: 'DAEDALUS 600 W Brushless ER11 (Ø55 mm Clamp · 3k–12k RPM · 48 V)' },
        { value: 'bldc-400w-er16', label: '400 W 3-Wire BLDC ER16 (Ø55.6 mm / 2-3/16" · 0–12k RPM · 48 V · Mach3 + LCD)' },
        { value: 'vfd-800w-er16', label: '800 W Air-Cooled 3-Phase VFD ER16 (Ø65 mm Clamp · 6k–24k RPM)' },
        { value: 'trim-router-65mm', label: 'Corded Variable-Speed Trim Router (Ø65 mm Clamp · 10k–30k RPM)' },
        { value: 'drill-er20-cartridge', label: 'Decoupled Drill + Isolated ER20 Angular-Contact Quill (Ø65 · 400–2k RPM)' },
      ],
    },
    {
      key: 'workpieceAlloy',
      label: 'Target Workpiece Material',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'he30-6082t6',
      options: [
        { value: 'he30-6082t6', label: 'HE30 / EN AW-6082-T6 Structural Aluminium (Kc = 800 N/mm²)' },
        { value: 'alu-6061t6', label: '6061-T6 Machining Aluminium (Kc = 750 N/mm²)' },
        { value: 'brass-cz121', label: 'Free-Machining Brass CZ121 / C360 (Kc = 650 N/mm²)' },
        { value: 'delrin-acetal', label: 'Delrin / POM Acetal Engineering Plastic (Kc = 280 N/mm²)' },
        { value: 'mild-steel', label: 'Mild Steel EN3B / 1018 (Kc = 2100 N/mm² · Low-RPM Spindle Only)' },
      ],
    },
    { key: 'columnSize', label: 'Welded SHS Column Width (Square)', type: 'number', unitKind: 'length', defaultMmOrVal: 80, min: 60, max: 120, step: 10 },
    { key: 'columnWall', label: 'SHS Column Wall Thickness', type: 'number', unitKind: 'length', defaultMmOrVal: 6, min: 3, max: 10, step: 1 },
    { key: 'columnHeight', label: 'Column Height Above Baseplate', type: 'number', unitKind: 'length', defaultMmOrVal: 480, min: 360, max: 650, step: 20 },
    { key: 'throatReach', label: 'Throat Reach (Column Face to Cutter)', type: 'number', unitKind: 'length', defaultMmOrVal: 140, min: 100, max: 220, step: 10 },
    { key: 'baseWidth', label: 'Steel Baseplate Width', type: 'number', unitKind: 'length', defaultMmOrVal: 300, min: 240, max: 450, step: 20 },
    { key: 'baseDepth', label: 'Steel Baseplate Depth', type: 'number', unitKind: 'length', defaultMmOrVal: 320, min: 250, max: 480, step: 20 },
    { key: 'baseThick', label: 'Steel Baseplate Thickness', type: 'number', unitKind: 'length', defaultMmOrVal: 12, min: 10, max: 25, step: 2 },
    { key: 'zTravel', label: 'Z-Axis Carriage Vertical Stroke', type: 'number', unitKind: 'length', defaultMmOrVal: 160, min: 100, max: 260, step: 10 },
    { key: 'zLeadPitch', label: 'Z Leadscrew Pitch (Tr12×2 / SFU1204)', type: 'number', unitKind: 'length', defaultMmOrVal: 2.0, min: 1.5, max: 5.0, step: 0.5 },
    { key: 'xyLeadPitch', label: 'X-Y Table Leadscrew Pitch (Handwheel)', type: 'number', unitKind: 'length', defaultMmOrVal: 2.0, min: 1.0, max: 4.0, step: 0.5 },
    { key: 'spindleRpm', label: 'Operating Spindle Speed (RPM)', type: 'number', unitKind: 'rpm', defaultMmOrVal: 9000, min: 400, max: 24000, step: 250 },
    { key: 'cutterDia', label: 'End Mill Cutter Diameter', type: 'number', unitKind: 'length', defaultMmOrVal: 6.0, min: 2.0, max: 10.0, step: 0.5 },
    { key: 'fluteCount', label: 'Cutter Flute Count (z)', type: 'number', unitKind: 'none', defaultMmOrVal: 1, min: 1, max: 4, step: 1 },
    { key: 'docMm', label: 'Axial Depth of Cut (ap)', type: 'number', unitKind: 'length', defaultMmOrVal: 1.0, min: 0.2, max: 4.0, step: 0.2 },
    { key: 'stepoverMm', label: 'Radial Stepover / Width (ae)', type: 'number', unitKind: 'length', defaultMmOrVal: 2.0, min: 0.5, max: 10.0, step: 0.5 },
    { key: 'targetFeedMmMin', label: 'Manual Feed Rate (Vf · mm/min)', type: 'number', unitKind: 'none', defaultMmOrVal: 220, min: 30, max: 600, step: 10 },
  ],
  'fixed-bridge-cnc-mill': [
    {
      key: 'spindlePackage',
      label: 'Spindle Package & Mount',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'rattmmotor-2200w-er20-round',
      options: [
        { value: 'rattmmotor-2200w-er20-round', label: 'RATTMMOTOR 2.2 kW ER20 Air-Cooled · Ø80 Round (10k–24k RPM · 400 Hz)' },
        { value: 'rattmmotor-2200w-er20-square', label: 'RATTMMOTOR 2.2 kW ER20 Air-Cooled · Square Flange (10k–24k RPM · 400 Hz)' },
        { value: 'bldc-400w-er16', label: '400 W 48 V 3-Wire BLDC ER16 · Ø55.6 mm (2-3/16" · 0–12k · Mach3 + LCD)' },
        { value: 'daedalus-600w-er11', label: 'DAEDALUS 600 W 48 V Hall BLDC ER11 · Ø55.0 mm (3k–12k RPM)' },
        { value: 'vfd-800w-er16', label: '800 W 220 V VFD ER16 · Ø65.0 mm (6k–24k RPM · 400 Hz)' },
      ],
    },
    {
      key: 'workpieceAlloy',
      label: 'Target Workpiece Material',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'he30-6082t6',
      options: [
        { value: 'he30-6082t6', label: 'HE30 / EN AW-6082-T6 Aluminium (Kc = 800 N/mm²)' },
        { value: 'alu-6061t6', label: '6061-T6 Aluminium (Kc = 750 N/mm²)' },
        { value: 'brass-cz121', label: 'Brass CZ121 / C360 (Kc = 650 N/mm²)' },
        { value: 'delrin-acetal', label: 'Delrin / POM Acetal (Kc = 280 N/mm²)' },
        { value: 'hardwood-oak', label: 'Hardwood / Birch Ply (Kc = 90 N/mm²)' },
        { value: 'mild-steel', label: 'Mild Steel EN3B / 1018 (Kc = 2100 N/mm² · Low-RPM Only)' },
      ],
    },
    {
      key: 'bridgeSection',
      label: 'Fixed Bridge Beam Section',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: '120x120x8',
      options: [
        { value: '100x100x6', label: '100×100×6 SHS (Compact / 400 W–800 W)' },
        { value: '120x120x8', label: '120×120×8 SHS (2.2 kW Standard)' },
        { value: '150x100x8', label: '150×100×8 RHS (Heavy Span / High Z Rigidity)' },
      ],
    },
    {
      key: 'railSeries',
      label: 'Profile Linear Guide Series',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'hgr20',
      options: [
        { value: 'hgr20', label: 'HGR20 + HGH20CA (Preloaded Z0/Z1)' },
        { value: 'hgr25', label: 'HGR25 + HGH25CA (Heavy Duty)' },
      ],
    },
    {
      key: 'screwSpec',
      label: 'Ballscrew Specification (BK–BF)',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'sfu1605',
      options: [
        { value: 'sfu1605', label: 'SFU1605 (Ø16 · 5 mm pitch · High Thrust)' },
        { value: 'sfu1610', label: 'SFU1610 (Ø16 · 10 mm pitch · Fast Rapids)' },
        { value: 'sfu2005', label: 'SFU2005 (Ø20 · 5 mm pitch · High Critical RPM)' },
      ],
    },
    { key: 'xTravel', label: 'X-Axis Travel (Across Bridge)', type: 'number', unitKind: 'length', defaultMmOrVal: 400, min: 250, max: 650, step: 25 },
    { key: 'yTravel', label: 'Y-Axis Travel (Moving Table)', type: 'number', unitKind: 'length', defaultMmOrVal: 300, min: 200, max: 500, step: 25 },
    { key: 'zTravel', label: 'Z-Axis Travel (Spindle Stroke)', type: 'number', unitKind: 'length', defaultMmOrVal: 130, min: 80, max: 200, step: 10 },
    { key: 'columnSize', label: 'Upright Column SHS Width', type: 'number', unitKind: 'length', defaultMmOrVal: 120, min: 100, max: 150, step: 10 },
    { key: 'columnWall', label: 'Upright Column Wall Thickness', type: 'number', unitKind: 'length', defaultMmOrVal: 8, min: 6, max: 10, step: 1 },
    { key: 'spindleRpm', label: 'Operating Spindle Speed (RPM)', type: 'number', unitKind: 'rpm', defaultMmOrVal: 14000, min: 1000, max: 24000, step: 500 },
    { key: 'cutterDia', label: 'End Mill Diameter (ER20 up to 13 mm)', type: 'number', unitKind: 'length', defaultMmOrVal: 8.0, min: 2.0, max: 13.0, step: 0.5 },
    { key: 'fluteCount', label: 'Cutter Flute Count (z)', type: 'number', unitKind: 'none', defaultMmOrVal: 1, min: 1, max: 4, step: 1 },
    { key: 'docMm', label: 'Axial Depth of Cut (ap)', type: 'number', unitKind: 'length', defaultMmOrVal: 1.5, min: 0.2, max: 6.0, step: 0.2 },
    { key: 'stepoverMm', label: 'Radial Stepover (ae)', type: 'number', unitKind: 'length', defaultMmOrVal: 2.5, min: 0.5, max: 13.0, step: 0.5 },
    { key: 'targetFeedMmMin', label: 'CNC Feed Rate (Vf · mm/min)', type: 'number', unitKind: 'none', defaultMmOrVal: 600, min: 100, max: 3500, step: 50 },
  ],
  'tube-beader': [
    {
      key: 'pipeAlloy',
      label: 'Target Tubing Alloy',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'alu-6061',
      options: [
        { value: 'alu-6061', label: '6061-T6 / 5052 Aluminum Boost & Coolant Pipe' },
        { value: 'cunifer-steel', label: 'Mild Steel / CuNiFer Fuel & Brake Hardline' },
        { value: 'ss-304', label: '304 Stainless Exhaust & Coolant Tube' },
      ],
    },
    {
      key: 'mountStyle',
      label: 'Frame Mounting Style',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'vise-grip-tang',
      options: [
        { value: 'vise-grip-tang', label: 'Bench Vise Clamp Tang (Portable)' },
        { value: 'bench-flange', label: 'Bolt-Down Bench Flange Plate (4× M10)' },
      ],
    },
    { key: 'minTubeOdMm', label: 'Minimum Tube OD (Sets Mandrel Dia)', type: 'number', unitKind: 'length', defaultMmOrVal: 15.88, min: 9.5, max: 76.2, step: 0.5 },
    { key: 'maxTubeOdMm', label: 'Maximum Tube OD (Sets Throat)', type: 'number', unitKind: 'length', defaultMmOrVal: 76.2, min: 12.7, max: 114.3, step: 1.0 },
    { key: 'wallThickMm', label: 'Tube Wall Thickness', type: 'number', unitKind: 'length', defaultMmOrVal: 1.6, min: 0.7, max: 3.2, step: 0.1 },
    { key: 'beadHeightMm', label: 'Target Bead Crown Height', type: 'number', unitKind: 'length', defaultMmOrVal: 1.8, min: 0.8, max: 3.2, step: 0.1 },
    { key: 'beadOffsetMm', label: 'Tube-End to Bead Setback', type: 'number', unitKind: 'length', defaultMmOrVal: 10.0, min: 5.0, max: 25.0, step: 0.5 },
    { key: 'crankHandleLen', label: 'Hand-Crank Radius', type: 'number', unitKind: 'length', defaultMmOrVal: 145, min: 90, max: 240, step: 5 },
  ],
  'sheet-punch-crimper': [
    {
      key: 'toolMode',
      label: 'Tool Head Configuration',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'combo-punch-crimper',
      options: [
        { value: 'combo-punch-crimper', label: 'Combo Round Hole Punch + Lap Flange Crimper Heads' },
        { value: 'deep-throat-punch', label: 'Whitney-Style Deep-Throat Hole Punch Only' },
        { value: 'rotary-flange-crimper', label: 'Dedicated Body-Panel Lap Flange Joggler' },
      ],
    },
    {
      key: 'sheetAlloy',
      label: 'Target Sheet Material',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'mild-steel',
      options: [
        { value: 'mild-steel', label: 'Mild Steel (CR4 / 1018 — 400 MPa UTS)' },
        { value: 'alu-5052', label: '5052-H32 / 6061 Aluminum (240 MPa UTS)' },
        { value: 'ss-304', label: '304 Stainless Sheet (620 MPa UTS)' },
      ],
    },
    { key: 'maxHoleDiaMm', label: 'Max Round Punch Diameter', type: 'number', unitKind: 'length', defaultMmOrVal: 8.5, min: 3.2, max: 19.0, step: 0.5 },
    { key: 'maxSheetThickMm', label: 'Max Sheet Thickness', type: 'number', unitKind: 'length', defaultMmOrVal: 1.6, min: 0.8, max: 3.2, step: 0.1 },
    { key: 'throatDepthMm', label: 'Throat Reach Depth', type: 'number', unitKind: 'length', defaultMmOrVal: 52, min: 25, max: 115, step: 2 },
    { key: 'flangeStepWidthMm', label: 'Lap-Flange Joggle Width', type: 'number', unitKind: 'length', defaultMmOrVal: 13.0, min: 8.0, max: 22.0, step: 0.5 },
    { key: 'leverLengthMm', label: 'Hand-Lever Length', type: 'number', unitKind: 'length', defaultMmOrVal: 250, min: 175, max: 420, step: 5 },
    { key: 'punchClearancePct', label: 'Die Clearance (% of Sheet t)', type: 'number', unitKind: 'none', defaultMmOrVal: 10, min: 5, max: 18, step: 1 },
  ],
  'matched-bending-seamers': [
    {
      key: 'setConfig',
      label: 'Matched Plier / Seamer Set',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: '3pc-tight-access-set',
      options: [
        { value: '3pc-tight-access-set', label: '3-Piece Bodywork Set (Straight Wide + 45° Offset + Narrow Curve)' },
        { value: 'twin-matched-straight-pair', label: 'Matched Twin Pair (2× Identical Wide Straight Seamers)' },
        { value: 'tight-90-wheelarch-pair', label: 'Tight Spaceframe & Wheel-Arch Pair (Narrow + 90° Offset)' },
        { value: 'single-straight-seamer', label: 'Single Compound Straight Hand Seamer' },
      ],
    },
    {
      key: 'sheetAlloy',
      label: 'Primary Thin-Gauge Sheet',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'alu-5052',
      options: [
        { value: 'alu-5052', label: '5052-H32 Aluminium Bodywork (200 MPa Yield)' },
        { value: 'alu-1050', label: '1050-O Soft Coachbuilding Alloy (105 MPa Yield)' },
        { value: 'mild-steel', label: 'CR4 / DC01 Mild Steel Panel (250 MPa Yield)' },
        { value: 'ss-304', label: '304 Stainless Trim / Heatshield (310 MPa Yield)' },
      ],
    },
    {
      key: 'jawLinerMode',
      label: 'Jaw Face / Non-Marring Liner',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'brass-nonmar',
      options: [
        { value: 'brass-nonmar', label: 'Bolt-On C360 Brass Faces (Non-Marring, Crisp Edge)' },
        { value: 'delrin-pad', label: 'Bolt-On Delrin / Acetal Inserts (Polished Alloy)' },
        { value: 'ground-steel', label: 'Ground 4140 Chamfered Steel (Heavy Edge Grip)' },
      ],
    },
    { key: 'jawWidthMm', label: 'Primary Jaw Width', type: 'number', unitKind: 'length', defaultMmOrVal: 75, min: 25, max: 150, step: 5 },
    { key: 'jawDepthMm', label: 'Jaw Throat Depth', type: 'number', unitKind: 'length', defaultMmOrVal: 28, min: 15, max: 45, step: 1 },
    { key: 'maxSheetThickMm', label: 'Target Sheet Gauge (t)', type: 'number', unitKind: 'length', defaultMmOrVal: 1.2, min: 0.6, max: 2.0, step: 0.1 },
    { key: 'jawNoseRadiusMm', label: 'Jaw Bend Nose Radius', type: 'number', unitKind: 'length', defaultMmOrVal: 1.5, min: 0.5, max: 3.5, step: 0.25 },
    { key: 'handleLengthMm', label: 'Compact Handle Length', type: 'number', unitKind: 'length', defaultMmOrVal: 145, min: 110, max: 210, step: 5 },
  ],
  'panel-slappers-dollies': [
    {
      key: 'kitConfig',
      label: 'Coachbuilding Slapper & Dolly Kit',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'complete-coachbuilding-kit',
      options: [
        { value: 'complete-coachbuilding-kit', label: 'Complete Kit (Smooth + Shrinking Slappers + Heel/Toe/Comma Dollies)' },
        { value: 'slapper-pair-only', label: 'Matched Slapper Pair (Smooth Planishing + Cross-Scored Shrinking)' },
        { value: 'dolly-trio-only', label: '3-Piece Crowned Dolly Set (Heel, Toe & Curved Comma)' },
      ],
    },
    {
      key: 'panelAlloy',
      label: 'Target Bodywork Sheet',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'alu-1050',
      options: [
        { value: 'alu-1050', label: '1050-O Soft Coachbuilding Aluminium (105 MPa Yield)' },
        { value: 'alu-5052', label: '5052-H32 Marine/Bodywork Aluminium (200 MPa Yield)' },
        { value: 'mild-steel', label: 'CR4 / DC01 Thin Steel Skin (250 MPa Yield)' },
      ],
    },
    {
      key: 'dollyMaterial',
      label: 'Dolly Face Alloy & Finish',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: '4140-polished',
      options: [
        { value: '4140-polished', label: 'Mirror-Polished 4140 Chromoly (52 HRC, Zero-Mark Planishing)' },
        { value: '1018-case-hardened', label: 'Case-Hardened Mild Steel (Budget DIY Forge/Grind)' },
        { value: '6061-nonmar', label: '6061-T6 Soft Alloy Dolly (Delicate 1050-O Skins)' },
      ],
    },
    { key: 'slapperLengthMm', label: 'Slapper Blade Length', type: 'number', unitKind: 'length', defaultMmOrVal: 280, min: 210, max: 360, step: 10 },
    { key: 'slapperWidthMm', label: 'Slapper Face Width', type: 'number', unitKind: 'length', defaultMmOrVal: 48, min: 32, max: 65, step: 2 },
    { key: 'slapperThickMm', label: 'Spring Leaf Thickness', type: 'number', unitKind: 'length', defaultMmOrVal: 3.2, min: 2.2, max: 5.0, step: 0.2 },
    { key: 'dollyBodyWidthMm', label: 'Primary Dolly Block Width', type: 'number', unitKind: 'length', defaultMmOrVal: 68, min: 48, max: 95, step: 2 },
    { key: 'dollyCrownRadiusMm', label: 'Dolly Working Crown Radius', type: 'number', unitKind: 'length', defaultMmOrVal: 110, min: 45, max: 260, step: 5 },
  ],
  'cleco-edge-pliers': [
    {
      key: 'plierStyle',
      label: 'Cleco & Edge-Clamp Plier Style',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'matched-cleco-edge-pair',
      options: [
        { value: 'matched-cleco-edge-pair', label: 'Matched Pair (Standard Cleco Plunger + Deep Edge-Grip Pliers)' },
        { value: 'angled-45-tight-access', label: '45° Cranked Tight-Access Cleco Pliers' },
        { value: 'straight-cleco-pliers', label: 'Straight Ergonomic Cleco Plunger Pliers' },
      ],
    },
    {
      key: 'clecoSize',
      label: 'Primary Cleco / Clamp Family',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: '1-8-copper',
      options: [
        { value: '1-8-copper', label: '1/8" (Ø3.2 mm #30 Copper) Cleco Fastener' },
        { value: '5-32-black', label: '5/32" (Ø4.0 mm #20 Black) Cleco Fastener' },
        { value: '3-16-brass', label: '3/16" (Ø4.8 mm #10 Brass) Cleco Fastener' },
        { value: '3-32-silver', label: '3/32" (Ø2.4 mm #40 Silver) Cleco Fastener' },
        { value: 'edge-clamp-50', label: 'Deep-Reach Edge-Grip Cleco Clamps (25–50 mm)' },
      ],
    },
    {
      key: 'jawFinish',
      label: 'Fork & Collar Tip Material',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'case-hardened-steel',
      options: [
        { value: 'case-hardened-steel', label: 'Case-Hardened Steel Fork & Cup (Long Life)' },
        { value: 'brass-bush-fork', label: 'Brass-Lined Collar Fork (Scratch-Free Painted/Alu Skins)' },
      ],
    },
    { key: 'handleLengthMm', label: 'Grip Handle Length', type: 'number', unitKind: 'length', defaultMmOrVal: 125, min: 95, max: 175, step: 5 },
    { key: 'throatDepthMm', label: 'Fork Reach / Throat Depth', type: 'number', unitKind: 'length', defaultMmOrVal: 26, min: 18, max: 52, step: 2 },
    { key: 'plungerStrokeMm', label: 'Required Plunger Travel', type: 'number', unitKind: 'length', defaultMmOrVal: 8.5, min: 6.0, max: 12.0, step: 0.5 },
    { key: 'pinDiaMm', label: '4140 Pivot Pin Diameter', type: 'number', unitKind: 'length', defaultMmOrVal: 6, min: 5, max: 8, step: 1 },
  ],
  'fluting-shrinking-pliers': [
    {
      key: 'fluterSet',
      label: 'Fluting Plier Configuration',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'matched-fluter-pair',
      options: [
        { value: 'matched-fluter-pair', label: 'Matched Pair (12 mm Narrow Tight-Curve + 22 mm Sweep Fluter)' },
        { value: 'narrow-rib-fluter', label: 'Single Narrow 12 mm Rib & Lightening-Hole Fluter' },
        { value: 'deep-arch-fluter', label: 'Deep-Throat Wheel-Arch Return Flange Fluter' },
      ],
    },
    {
      key: 'sheetAlloy',
      label: 'Target Sheet Alloy',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'alu-1050',
      options: [
        { value: 'alu-1050', label: '1050-O Soft Coachbuilding Aluminium (105 MPa Yield)' },
        { value: 'alu-5052', label: '5052-H32 Aluminium Bodywork (200 MPa Yield)' },
        { value: 'mild-steel', label: 'CR4 / DC01 Mild Steel Flange (250 MPa Yield)' },
      ],
    },
    {
      key: 'jawMaterial',
      label: 'Forming Blade & Anvil Material',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'brass-c360',
      options: [
        { value: 'brass-c360', label: 'Bolt-On C360 Brass Nose & Twin Anvils (Non-Marring)' },
        { value: '4140-polished', label: 'Mirror-Polished 4140 Steel Nose & Anvils (Steel Flanges)' },
      ],
    },
    { key: 'flangeHeightMm', label: 'Target Flange Height', type: 'number', unitKind: 'length', defaultMmOrVal: 18, min: 8, max: 32, step: 1 },
    { key: 'curveRadiusMm', label: 'Flange Curve Radius (R)', type: 'number', unitKind: 'length', defaultMmOrVal: 160, min: 55, max: 600, step: 10 },
    { key: 'sheetThickMm', label: 'Sheet Thickness (t)', type: 'number', unitKind: 'length', defaultMmOrVal: 1.2, min: 0.6, max: 1.8, step: 0.1 },
    { key: 'flutePitchMm', label: 'Flute Anvil Pitch (P)', type: 'number', unitKind: 'length', defaultMmOrVal: 16, min: 10, max: 28, step: 1 },
    { key: 'handleLengthMm', label: 'Compound Handle Length', type: 'number', unitKind: 'length', defaultMmOrVal: 140, min: 110, max: 195, step: 5 },
  ],
  'tube-saddle-protractor': [
    {
      key: 'clampStyle',
      label: 'V-Saddle Tube Clamping Method',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'chain-strap-vise',
      options: [
        { value: 'chain-strap-vise', label: 'Quick-Release Nylon/Chain Strap (Steel / Alu / SS)' },
        { value: 'twin-v-thumbscrew', label: 'Opposed Brass-Tipped Yoke Thumbscrew Clamp' },
        { value: 'magnetic-v-pod', label: 'Twin N52 Neodymium Magnet V-Pod (Carbon/4130 Steel)' },
      ],
    },
    {
      key: 'dialType',
      label: 'Angle Readout & Datum Interface',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'engraved-vernier-inclinometer',
      options: [
        { value: 'engraved-vernier-inclinometer', label: '360° Laser Dial + Magnetic Digital Cube Pad' },
        { value: 'bubble-pendulum-dial', label: '360° Rotating Dial + Gravity Vial Pointer' },
      ],
    },
    { key: 'minTubeOdMm', label: 'Minimum Tube OD', type: 'number', unitKind: 'length', defaultMmOrVal: 22.2, min: 12.7, max: 50.8, step: 0.5 },
    { key: 'maxTubeOdMm', label: 'Maximum Tube OD', type: 'number', unitKind: 'length', defaultMmOrVal: 63.5, min: 25.4, max: 101.6, step: 1.0 },
    { key: 'vAngleDeg', label: 'V-Saddle Included Angle (deg)', type: 'number', unitKind: 'angle', defaultMmOrVal: 90, min: 60, max: 120, step: 5 },
    { key: 'dialRingDiaMm', label: 'Protractor Dial Ring OD', type: 'number', unitKind: 'length', defaultMmOrVal: 96, min: 64, max: 140, step: 4 },
    { key: 'scribeReachMm', label: 'Centerline Scriber Arm Reach', type: 'number', unitKind: 'length', defaultMmOrVal: 85, min: 40, max: 160, step: 5 },
    { key: 'clockTargetDeg', label: 'Target Clock / Offset Angle (deg)', type: 'number', unitKind: 'angle', defaultMmOrVal: 45, min: 0, max: 180, step: 1 },
  ],
  'connector-pin-tool': [
    {
      key: 'connectorFamily',
      label: 'Connector Series Coverage',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'combo-deutsch-superseal',
      options: [
        { value: 'combo-deutsch-superseal', label: 'Complete Kit: Deutsch (DT/DTM/DTP/HD) + TE Superseal 1.5/2.8' },
        { value: 'deutsch-dt-dtm-dtp', label: 'Deutsch Rectangular (DT / DTM / DTP) Solid + Stamped Kit' },
        { value: 'deutsch-hd-autosport', label: 'Deutsch Cylindrical (HD10 / HDP20 / HD30 / AS) Heavy Kit' },
        { value: 'te-superseal-jpt', label: 'TE AMP Superseal 1.5 / 2.8, JPT & Weather Pack Seal Kit' },
      ],
    },
    {
      key: 'contactGauge',
      label: 'Primary Contact & Cavity Gauge',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'sz20-sz16-sz12',
      options: [
        { value: 'sz20-sz16-sz12', label: 'Master Multi-Size (Sz 20 / Sz 16 / Sz 12 + SS 1.5/2.8)' },
        { value: 'sz20-dtm', label: 'Deutsch Size 20 (DTM) & Superseal 1.5 (22–18 AWG)' },
        { value: 'sz16-dt', label: 'Deutsch Size 16 (DT Standard · 20–14 AWG)' },
        { value: 'sz12-dtp', label: 'Deutsch Size 12 (DTP Power · 14–12 AWG)' },
        { value: 'sz8-hd', label: 'Deutsch Size 8 (HD High-Current · 10–8 AWG)' },
      ],
    },
    {
      key: 'wireAwg',
      label: 'Target Conductor Wire Gauge',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: '16-awg',
      options: [
        { value: '22-awg', label: '22 AWG (0.35 mm² · Signal / Sensor)' },
        { value: '20-awg', label: '20 AWG (0.50 mm² · DTM / Superseal 1.5)' },
        { value: '18-awg', label: '18 AWG (0.75–0.85 mm² · Standard EFI)' },
        { value: '16-awg', label: '16 AWG (1.25–1.50 mm² · DT / SS 1.5–2.8)' },
        { value: '14-awg', label: '14 AWG (2.0–2.5 mm² · DT / DTP Relay)' },
        { value: '12-awg', label: '12 AWG (3.5–4.0 mm² · DTP / Fan Power)' },
        { value: '8-awg', label: '8 AWG (8.5–10.0 mm² · HD High-Current)' },
      ],
    },
    {
      key: 'handleStyle',
      label: 'Kit Architecture & Bench Fixture',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'bench-fixture-combo',
      options: [
        { value: 'bench-fixture-combo', label: 'Master Bench Kit (4-Indent + F-Crimp, Stripper, Drivers & Delrin Vice)' },
        { value: 'double-end-knurled', label: 'Portable Field Kit (Crimpers, Stripper, Drivers & Go/No-Go Plate)' },
      ],
    },
    { key: 'crimperLeverLenMm', label: 'Ratcheting Crimper Handle Length', type: 'number', unitKind: 'length', defaultMmOrVal: 195, min: 155, max: 270, step: 5 },
    { key: 'bladeReachMm', label: 'Working Tip / Sleeve Reach', type: 'number', unitKind: 'length', defaultMmOrVal: 22.0, min: 14.0, max: 38.0, step: 1.0 },
    { key: 'tipClearanceMm', label: 'Radial Sleeve / Blade Fit Clearance', type: 'number', unitKind: 'length', defaultMmOrVal: 0.15, min: 0.05, max: 0.35, step: 0.02 },
    { key: 'handleDiaMm', label: 'Driver Knurled Handle OD', type: 'number', unitKind: 'length', defaultMmOrVal: 12.5, min: 8.0, max: 19.0, step: 0.5 },
    { key: 'handleLengthMm', label: 'Driver Body Length', type: 'number', unitKind: 'length', defaultMmOrVal: 115, min: 80, max: 160, step: 5 },
    { key: 'benchCavityCount', label: 'Bench Block Connector Pockets', type: 'number', unitKind: 'none', defaultMmOrVal: 4, min: 2, max: 8, step: 1 },
  ],
  'cardboard-cad-template': [
    {
      key: 'boxSource',
      label: 'Certified Aerospace Cardboard Grade',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'amazon-prime-bflute',
      options: [
        { value: 'amazon-prime-bflute', label: 'Amazon Prime Box (B-Flute Kraft · High-Rigidity)' },
        { value: 'pizza-box-eflute', label: 'Friday Pizza Box (E-Flute · Pre-Lubed Pepperoni)' },
        { value: 'cereal-box-chipboard', label: 'Cereal Box Chipboard (Thin Shim & Gasket Stock)' },
        { value: 'fridge-doublewall', label: 'Refrigerator Box (Double-Wall Widebody Grade)' },
      ],
    },
    {
      key: 'scissorType',
      label: 'Precision CNC Cutting Instrument',
      type: 'select',
      unitKind: 'none',
      defaultMmOrVal: 'kitchen-shears',
      options: [
        { value: 'kitchen-shears', label: 'Borrowed Kitchen Scissors (Don\'t Tell Partner)' },
        { value: 'orange-craft-scissors', label: 'Orange-Handled Desk Scissors (Mildly Blunt)' },
        { value: 'tin-snips', label: 'Heavy Offset Aviation Snips (Overkill)' },
      ],
    },
    { key: 'octagonFlatMm', label: 'Octagon Flat-to-Flat Width', type: 'number', unitKind: 'length', defaultMmOrVal: 200, min: 80, max: 450, step: 10 },
    { key: 'cardboardThickMm', label: 'Corrugated Board Thickness', type: 'number', unitKind: 'length', defaultMmOrVal: 3.5, min: 0.6, max: 8.0, step: 0.5 },
    { key: 'scissorBladeLenMm', label: 'Scissor Blade Length', type: 'number', unitKind: 'length', defaultMmOrVal: 95, min: 55, max: 145, step: 5 },
    { key: 'sharpieJitterMm', label: 'Coffee-Hand Sharpie Tolerance (±)', type: 'number', unitKind: 'length', defaultMmOrVal: 2.5, min: 0.5, max: 6.0, step: 0.5 },
  ],
};

export const EXTENDED_TOOL_PRESETS: Record<ExtendedToolMakingId, ExtendedToolPreset[]> = {
  'cartridge-c-frame': [
    {
      id: 'cframe-lancaster-bench',
      label: 'Lancaster 38mm Bench Hand Lever',
      paramsMm: { cartridgeStd: 'lancaster-standard', driveStyle: 'hand-lever', throatDepth: 115, plateThick: 12, handleLen: 460, targetRamTons: 1.8 },
    },
    {
      id: 'cframe-lancaster-pedal',
      label: 'Lancaster 38mm Floor Foot-Pedal',
      paramsMm: { cartridgeStd: 'lancaster-standard', driveStyle: 'foot-pedal', throatDepth: 140, plateThick: 12, handleLen: 520, targetRamTons: 2.0 },
    },
    {
      id: 'cframe-heavy-48mm',
      label: 'Heavy 48mm Deep-Throat Frame',
      paramsMm: { cartridgeStd: 'heavy-cast-48', driveStyle: 'hand-lever', throatDepth: 185, plateThick: 16, handleLen: 580, targetRamTons: 2.8 },
    },
    {
      id: 'cframe-custom-42mm',
      label: 'Custom 42mm Compact Holder',
      paramsMm: { cartridgeStd: 'custom-cartridge', driveStyle: 'hand-lever', throatDepth: 110, plateThick: 12, handleLen: 440, targetRamTons: 1.9 },
    },
  ],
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
  'chassis-datum-table': [
    {
      id: 'table-spaceframe-3m',
      label: 'Kit Car / Locost 3.0m Jig Table',
      paramsMm: { railSection: '120x80x5', tableLength: 3000, railSpacing: 950, workHeight: 740, chassisLoadKg: 350, legPairs: 3 },
    },
    {
      id: 'table-hotrod-36m',
      label: 'Hot Rod / Classic 3.6m Frame Jig',
      paramsMm: { railSection: '150x100x6', tableLength: 3600, railSpacing: 1100, workHeight: 760, chassisLoadKg: 550, legPairs: 3 },
    },
    {
      id: 'table-unibody-46m',
      label: 'Pro Unibody 4.6m Heavy Jig',
      paramsMm: { railSection: '200x100x8', tableLength: 4600, railSpacing: 1300, workHeight: 780, chassisLoadKg: 1100, legPairs: 4 },
    },
  ],
  'universal-compact-bender': [
    {
      id: 'bender-bracket-50x8',
      label: '50×8 mm Bracket & Tab Bender',
      paramsMm: { stockProfile: 'flat-bar-mild', maxBarWidth: 50, maxBarThick: 8, dieRadius: 25, handleLen: 1100, pivotPinDia: 32 },
    },
    {
      id: 'bender-hanger-12rod',
      label: '12 mm Exhaust Hanger Rod Bender',
      paramsMm: { stockProfile: 'round-rod-mild', maxBarWidth: 25, maxBarThick: 12, dieRadius: 22, handleLen: 950, pivotPinDia: 28 },
    },
    {
      id: 'bender-heavy-75x10',
      label: '75×10 mm Heavy Chassis Strap',
      paramsMm: { stockProfile: 'flat-bar-mild', maxBarWidth: 75, maxBarThick: 10, dieRadius: 32, handleLen: 1450, pivotPinDia: 40 },
    },
  ],
  'engine-run-stand': [
    {
      id: 'runstand-4cyl-6cyl',
      label: '4-Cyl / 6-Cyl Swap Test Stand',
      paramsMm: { engineClass: 'inline-6-jz', standLength: 1050, standWidth: 720, engineMassKg: 220, crankHeight: 650, peakTorqueNm: 420 },
    },
    {
      id: 'runstand-v8-ls',
      label: 'Small-Block / LS V8 Run Stand',
      paramsMm: { engineClass: 'v8-iron-sb', standLength: 1150, standWidth: 760, engineMassKg: 270, crankHeight: 680, peakTorqueNm: 540 },
    },
    {
      id: 'runstand-bigblock',
      label: 'Big-Block V8 Heavy Test Stand',
      paramsMm: { engineClass: 'v8-big-block', standLength: 1350, standWidth: 880, engineMassKg: 380, crankHeight: 700, peakTorqueNm: 760 },
    },
  ],
  'vehicle-rotisserie': [
    {
      id: 'rotisserie-mk2-escort',
      label: 'Ford Escort MK1/MK2 Bare Shell',
      paramsMm: { balanceDrive: 'manual-pin-jack', bodyLength: 3980, bodyWidth: 1570, bodyHeight: 1080, shellMassKg: 290, cgHeightAboveRails: 380, mountWidthSpan: 820 },
    },
    {
      id: 'rotisserie-compact-hatch',
      label: 'Mini / Compact Hatch / MG',
      paramsMm: { balanceDrive: 'manual-pin-jack', bodyLength: 3150, bodyWidth: 1410, bodyHeight: 970, shellMassKg: 210, cgHeightAboveRails: 340, mountWidthSpan: 720 },
    },
    {
      id: 'rotisserie-mid-coupe',
      label: 'E30 / S13 / Mustang Coupe',
      paramsMm: { balanceDrive: 'worm-gear-crank', bodyLength: 4480, bodyWidth: 1720, bodyHeight: 1120, shellMassKg: 410, cgHeightAboveRails: 410, mountWidthSpan: 920 },
    },
    {
      id: 'rotisserie-fullsize',
      label: 'Full-Size Muscle / Pickup Cab',
      paramsMm: { balanceDrive: 'worm-gear-crank', bodyLength: 5100, bodyWidth: 1940, bodyHeight: 1260, shellMassKg: 580, cgHeightAboveRails: 460, mountWidthSpan: 1040 },
    },
  ],
  'power-hacksaw': [
    {
      id: 'hacksaw-14-workshop',
      label: '14"×1" (350×25 mm) UK/US Shop Saw',
      paramsMm: { bladeStandard: '14x1-350x25', driveMethod: 'v-belt-crank', maxStockDia: 135, strokeLength: 115, motorHp: 0.75, strokesPerMin: 75, bladeTpi: 10 },
    },
    {
      id: 'hacksaw-12-compact',
      label: '12"×1" (300×25 mm) Compact Benchtop',
      paramsMm: { bladeStandard: '12x1-300x25', driveMethod: 'v-belt-crank', maxStockDia: 100, strokeLength: 95, motorHp: 0.5, strokesPerMin: 80, bladeTpi: 14 },
    },
    {
      id: 'hacksaw-14-heavy',
      label: '14"×1-1/4" (350×32 mm) Heavy Duty',
      paramsMm: { bladeStandard: '14x1.25-350x32', driveMethod: 'v-belt-crank', maxStockDia: 150, strokeLength: 125, motorHp: 1.0, strokesPerMin: 70, bladeTpi: 6 },
    },
    {
      id: 'hacksaw-18-industrial',
      label: '18"×1-1/4" (450×32 mm) Industrial 2HP',
      paramsMm: { bladeStandard: '18x1.25-450x32', driveMethod: 'worm-gear-crank', maxStockDia: 200, strokeLength: 150, motorHp: 2.0, strokesPerMin: 65, bladeTpi: 6 },
    },
  ],
  'mini-lathe': [
    {
      id: 'lathe-drill-sbr16',
      label: '43mm Corded Drill + SBR16 (140×300)',
      paramsMm: { headstockDrive: 'corded-drill-43mm', bedWayStyle: 'twin-sbr-rails', swingOverBed: 140, betweenCenters: 300, chuckDia: 80, leadscrewPitch: 1.75, spindleRpm: 1100 },
    },
    {
      id: 'lathe-dremel-micro',
      label: 'Dremel / Rotary Micro-Lathe (80×180)',
      paramsMm: { headstockDrive: 'rotary-dremel-micro', bedWayStyle: 'ground-shaft-bush', swingOverBed: 80, betweenCenters: 180, chuckDia: 35, leadscrewPitch: 1.25, spindleRpm: 4500 },
    },
    {
      id: 'lathe-skate-budget',
      label: 'Ultra-Budget Angle & Skate Bearings (130×280)',
      paramsMm: { headstockDrive: 'corded-drill-43mm', bedWayStyle: 'angle-iron-skate', swingOverBed: 130, betweenCenters: 280, chuckDia: 65, leadscrewPitch: 1.5, spindleRpm: 900 },
    },
    {
      id: 'lathe-dc-metal',
      label: 'Salvaged DC Motor + K11-80 Metal (180×420)',
      paramsMm: { headstockDrive: 'treadmill-dc-belt', bedWayStyle: 'twin-sbr-rails', swingOverBed: 180, betweenCenters: 420, chuckDia: 100, leadscrewPitch: 2.0, spindleRpm: 750 },
    },
  ],
  'mini-mill': [
    {
      id: 'mill-router-sbr16',
      label: '65mm Trim Router + SBR16 Alu Mill',
      paramsMm: { spindleHead: 'palm-router-65mm', tableArchitecture: 'diy-sbr16-xy', columnSection: '80x80-rhs-concrete', xTravel: 200, yTravel: 110, zTravel: 150, maxEndmillDia: 6.0 },
    },
    {
      id: 'mill-drill-bg6300',
      label: '43mm Drill + Bolt-On Cross-Slide Budget',
      paramsMm: { spindleHead: 'corded-drill-43mm', tableArchitecture: 'cross-vise-upgrade', columnSection: '100x50-pfc-bolt', xTravel: 180, yTravel: 90, zTravel: 140, maxEndmillDia: 8.0 },
    },
    {
      id: 'mill-dremel-micro',
      label: 'Dremel Desktop Micro-Mill (Bolt-Together)',
      paramsMm: { spindleHead: 'dremel-rotary-19mm', tableArchitecture: 'cross-vise-upgrade', columnSection: '2080-alu-extrusion', xTravel: 120, yTravel: 75, zTravel: 90, maxEndmillDia: 3.0 },
    },
    {
      id: 'mill-er11-concrete',
      label: '500W ER11 Spindle + Concrete RHS Rigid',
      paramsMm: { spindleHead: 'bldc-er11-500w', tableArchitecture: 'diy-sbr16-xy', columnSection: '80x80-rhs-concrete', xTravel: 240, yTravel: 130, zTravel: 180, maxEndmillDia: 6.0 },
    },
  ],
  'benchtop-vertical-mill': [
    {
      id: 'bvm-daedalus-he30',
      label: 'DAEDALUS 600W ER11 · HE30 Alu (Default)',
      paramsMm: {
        spindleType: 'daedalus-600w-er11',
        workpieceAlloy: 'he30-6082t6',
        columnSize: 80,
        columnWall: 6,
        columnHeight: 480,
        throatReach: 140,
        baseWidth: 300,
        baseDepth: 320,
        baseThick: 12,
        zTravel: 160,
        zLeadPitch: 2.0,
        xyLeadPitch: 2.0,
        spindleRpm: 9000,
        cutterDia: 6.0,
        fluteCount: 1,
        docMm: 1.0,
        stepoverMm: 2.0,
        targetFeedMmMin: 220,
      },
    },
    {
      id: 'bvm-vfd-800w-he30',
      label: '800W VFD ER16 · Heavy 100 SHS HE30',
      paramsMm: {
        spindleType: 'vfd-800w-er16',
        workpieceAlloy: 'he30-6082t6',
        columnSize: 100,
        columnWall: 6,
        columnHeight: 520,
        throatReach: 160,
        baseWidth: 340,
        baseDepth: 360,
        baseThick: 16,
        zTravel: 180,
        zLeadPitch: 4.0,
        xyLeadPitch: 2.0,
        spindleRpm: 10000,
        cutterDia: 8.0,
        fluteCount: 1,
        docMm: 1.2,
        stepoverMm: 2.5,
        targetFeedMmMin: 260,
      },
    },
    {
      id: 'bvm-router-65mm-alu',
      label: '65mm Corded Trim Router · 6061 / Delrin',
      paramsMm: {
        spindleType: 'trim-router-65mm',
        workpieceAlloy: 'alu-6061t6',
        columnSize: 80,
        columnWall: 5,
        columnHeight: 460,
        throatReach: 140,
        baseWidth: 300,
        baseDepth: 300,
        baseThick: 12,
        zTravel: 150,
        zLeadPitch: 2.0,
        xyLeadPitch: 2.0,
        spindleRpm: 12000,
        cutterDia: 6.0,
        fluteCount: 1,
        docMm: 0.6,
        stepoverMm: 1.5,
        targetFeedMmMin: 240,
      },
    },
    {
      id: 'bvm-drill-er20-steel',
      label: 'Decoupled Drill + ER20 Quill · Mild Steel',
      paramsMm: {
        spindleType: 'drill-er20-cartridge',
        workpieceAlloy: 'mild-steel',
        columnSize: 100,
        columnWall: 6,
        columnHeight: 500,
        throatReach: 140,
        baseWidth: 340,
        baseDepth: 350,
        baseThick: 16,
        zTravel: 160,
        zLeadPitch: 2.0,
        xyLeadPitch: 2.0,
        spindleRpm: 1200,
        cutterDia: 6.0,
        fluteCount: 2,
        docMm: 0.4,
        stepoverMm: 1.5,
        targetFeedMmMin: 60,
      },
    },
    {
      id: 'bvm-bldc-400w-er16-he30',
      label: '400W 48V ER16 (Ø55.6 mm) · HE30 Alu · Mach3/LCD',
      paramsMm: {
        spindleType: 'bldc-400w-er16',
        workpieceAlloy: 'he30-6082t6',
        columnSize: 80,
        columnWall: 6,
        columnHeight: 480,
        throatReach: 140,
        baseWidth: 300,
        baseDepth: 320,
        baseThick: 12,
        zTravel: 160,
        zLeadPitch: 2.0,
        xyLeadPitch: 2.0,
        spindleRpm: 9000,
        cutterDia: 6.0,
        fluteCount: 1,
        docMm: 0.8,
        stepoverMm: 2.0,
        targetFeedMmMin: 180,
      },
    },
  ],
  'fixed-bridge-cnc-mill': [
    {
      id: 'fb-2200w-alu-400x300',
      label: '2.2 kW ER20 Round · 400×300×130 HE30 Alu (Default)',
      paramsMm: {
        spindlePackage: 'rattmmotor-2200w-er20-round',
        workpieceAlloy: 'he30-6082t6',
        bridgeSection: '120x120x8',
        railSeries: 'hgr20',
        screwSpec: 'sfu1605',
        xTravel: 400,
        yTravel: 300,
        zTravel: 130,
        columnSize: 120,
        columnWall: 8,
        spindleRpm: 14000,
        cutterDia: 8.0,
        fluteCount: 1,
        docMm: 1.5,
        stepoverMm: 2.5,
        targetFeedMmMin: 600,
      },
    },
    {
      id: 'fb-2200w-square-heavy',
      label: '2.2 kW ER20 Square · 500×400×150 · 150×100 Beam',
      paramsMm: {
        spindlePackage: 'rattmmotor-2200w-er20-square',
        workpieceAlloy: 'alu-6061t6',
        bridgeSection: '150x100x8',
        railSeries: 'hgr25',
        screwSpec: 'sfu2005',
        xTravel: 500,
        yTravel: 400,
        zTravel: 150,
        columnSize: 140,
        columnWall: 8,
        spindleRpm: 16000,
        cutterDia: 10.0,
        fluteCount: 2,
        docMm: 2.0,
        stepoverMm: 3.0,
        targetFeedMmMin: 1100,
      },
    },
    {
      id: 'fb-400w-er16-compact',
      label: '400 W 48 V ER16 (Ø55.6) · 300×250×110 · Mach3/LCD',
      paramsMm: {
        spindlePackage: 'bldc-400w-er16',
        workpieceAlloy: 'he30-6082t6',
        bridgeSection: '100x100x6',
        railSeries: 'hgr20',
        screwSpec: 'sfu1605',
        xTravel: 300,
        yTravel: 250,
        zTravel: 110,
        columnSize: 100,
        columnWall: 6,
        spindleRpm: 9000,
        cutterDia: 6.0,
        fluteCount: 1,
        docMm: 1.0,
        stepoverMm: 2.0,
        targetFeedMmMin: 300,
      },
    },
  ],
  'tube-beader': [
    {
      id: 'beader-intercooler',
      label: 'Intercooler & Boost Pipe (5/8"–4" Alu)',
      paramsMm: { pipeAlloy: 'alu-6061', mountStyle: 'vise-grip-tang', minTubeOdMm: 15.88, maxTubeOdMm: 101.6, wallThickMm: 1.6, beadHeightMm: 2.0, beadOffsetMm: 12.0, crankHandleLen: 150 },
    },
    {
      id: 'beader-coolant',
      label: 'Coolant & AN-12 Hardline (1/2"–2" Alu)',
      paramsMm: { pipeAlloy: 'alu-6061', mountStyle: 'vise-grip-tang', minTubeOdMm: 12.7, maxTubeOdMm: 50.8, wallThickMm: 1.6, beadHeightMm: 1.5, beadOffsetMm: 9.0, crankHandleLen: 135 },
    },
    {
      id: 'beader-fuel-brake',
      label: 'Fuel & Brake Line (3/8"–1" CuNiFer)',
      paramsMm: { pipeAlloy: 'cunifer-steel', mountStyle: 'vise-grip-tang', minTubeOdMm: 9.5, maxTubeOdMm: 25.4, wallThickMm: 0.9, beadHeightMm: 1.0, beadOffsetMm: 6.5, crankHandleLen: 115 },
    },
    {
      id: 'beader-stainless-pro',
      label: 'Heavy 304 Stainless (3/4"–3" Bench)',
      paramsMm: { pipeAlloy: 'ss-304', mountStyle: 'bench-flange', minTubeOdMm: 19.05, maxTubeOdMm: 76.2, wallThickMm: 1.6, beadHeightMm: 1.6, beadOffsetMm: 11.0, crankHandleLen: 185 },
    },
  ],
  'sheet-punch-crimper': [
    {
      id: 'punch-bodywork-combo',
      label: '16ga Panel Punch & Flange Crimper (Combo)',
      paramsMm: { toolMode: 'combo-punch-crimper', sheetAlloy: 'mild-steel', maxHoleDiaMm: 8.5, maxSheetThickMm: 1.6, throatDepthMm: 52, flangeStepWidthMm: 13.0, leverLengthMm: 250, punchClearancePct: 10 },
    },
    {
      id: 'punch-whitney-heavy',
      label: 'Whitney No.20 Heavy (1/2" in 1/8" MS)',
      paramsMm: { toolMode: 'deep-throat-punch', sheetAlloy: 'mild-steel', maxHoleDiaMm: 12.7, maxSheetThickMm: 3.2, throatDepthMm: 65, flangeStepWidthMm: 14.0, leverLengthMm: 380, punchClearancePct: 12 },
    },
    {
      id: 'punch-aviation-cleco',
      label: 'Aero / Motorsport Rivet & Cleco (Alu)',
      paramsMm: { toolMode: 'deep-throat-punch', sheetAlloy: 'alu-5052', maxHoleDiaMm: 6.5, maxSheetThickMm: 1.6, throatDepthMm: 85, flangeStepWidthMm: 12.0, leverLengthMm: 210, punchClearancePct: 8 },
    },
    {
      id: 'crimper-patch-joggler',
      label: 'Patch-Panel Lap Flange Joggler (16ga)',
      paramsMm: { toolMode: 'rotary-flange-crimper', sheetAlloy: 'mild-steel', maxHoleDiaMm: 6.5, maxSheetThickMm: 1.5, throatDepthMm: 42, flangeStepWidthMm: 15.0, leverLengthMm: 240, punchClearancePct: 10 },
    },
  ],
  'matched-bending-seamers': [
    {
      id: 'seamer-coachbuilding-3pc',
      label: '3-Pc Matched Bodywork Set (75mm + 45° + 30mm, 1.2mm Alu)',
      paramsMm: { setConfig: '3pc-tight-access-set', sheetAlloy: 'alu-5052', jawLinerMode: 'brass-nonmar', jawWidthMm: 75, jawDepthMm: 28, maxSheetThickMm: 1.2, jawNoseRadiusMm: 1.5, handleLengthMm: 145 },
    },
    {
      id: 'seamer-twin-straight-pair',
      label: 'Matched Twin Pair (2× 75mm Straight Seamers, 1.0mm MS)',
      paramsMm: { setConfig: 'twin-matched-straight-pair', sheetAlloy: 'mild-steel', jawLinerMode: 'brass-nonmar', jawWidthMm: 75, jawDepthMm: 30, maxSheetThickMm: 1.0, jawNoseRadiusMm: 1.5, handleLengthMm: 150 },
    },
    {
      id: 'seamer-tight-90-wheelarch',
      label: 'Tight Spaceframe & Wheel-Arch Pair (32mm + 90° Offset)',
      paramsMm: { setConfig: 'tight-90-wheelarch-pair', sheetAlloy: 'alu-1050', jawLinerMode: 'delrin-pad', jawWidthMm: 65, jawDepthMm: 24, maxSheetThickMm: 1.5, jawNoseRadiusMm: 1.5, handleLengthMm: 130 },
    },
    {
      id: 'seamer-heavy-16ga-tabs',
      label: '16ga (1.6mm) Bulkhead & Bracket Seamer',
      paramsMm: { setConfig: '3pc-tight-access-set', sheetAlloy: 'mild-steel', jawLinerMode: 'ground-steel', jawWidthMm: 60, jawDepthMm: 25, maxSheetThickMm: 1.6, jawNoseRadiusMm: 2.0, handleLengthMm: 175 },
    },
  ],
  'panel-slappers-dollies': [
    {
      id: 'slapper-rs200-alu',
      label: 'RS200 Alu Bodywork Kit (280mm Slappers + 68mm Dollies)',
      paramsMm: { kitConfig: 'complete-coachbuilding-kit', panelAlloy: 'alu-1050', dollyMaterial: '4140-polished', slapperLengthMm: 280, slapperWidthMm: 48, slapperThickMm: 3.2, dollyBodyWidthMm: 68, dollyCrownRadiusMm: 110 },
    },
    {
      id: 'slapper-shrinking-pair',
      label: 'Matched Smooth + Shrinking Slapper Pair',
      paramsMm: { kitConfig: 'slapper-pair-only', panelAlloy: 'alu-5052', dollyMaterial: '4140-polished', slapperLengthMm: 290, slapperWidthMm: 44, slapperThickMm: 3.4, dollyBodyWidthMm: 68, dollyCrownRadiusMm: 95 },
    },
    {
      id: 'slapper-steel-crown',
      label: 'CR4 Steel Skin Crown & Heel Planishing Kit',
      paramsMm: { kitConfig: 'complete-coachbuilding-kit', panelAlloy: 'mild-steel', dollyMaterial: '4140-polished', slapperLengthMm: 310, slapperWidthMm: 52, slapperThickMm: 4.0, dollyBodyWidthMm: 76, dollyCrownRadiusMm: 85 },
    },
    {
      id: 'dolly-tight-arch-trio',
      label: 'Tight Wheel-Arch Non-Marring 6061 Dolly Trio',
      paramsMm: { kitConfig: 'dolly-trio-only', panelAlloy: 'alu-1050', dollyMaterial: '6061-nonmar', slapperLengthMm: 250, slapperWidthMm: 40, slapperThickMm: 3.0, dollyBodyWidthMm: 74, dollyCrownRadiusMm: 60 },
    },
  ],
  'cleco-edge-pliers': [
    {
      id: 'cleco-matched-pair',
      label: 'Matched Cleco + Edge-Grip Pair (1/8" Copper)',
      paramsMm: { plierStyle: 'matched-cleco-edge-pair', clecoSize: '1-8-copper', jawFinish: 'case-hardened-steel', handleLengthMm: 125, throatDepthMm: 26, plungerStrokeMm: 8.5, pinDiaMm: 6 },
    },
    {
      id: 'cleco-tight-45-arch',
      label: '45° Tight-Access Wheel-Arch Pliers (5/32" Black)',
      paramsMm: { plierStyle: 'angled-45-tight-access', clecoSize: '5-32-black', jawFinish: 'brass-bush-fork', handleLengthMm: 130, throatDepthMm: 24, plungerStrokeMm: 9.0, pinDiaMm: 6 },
    },
    {
      id: 'cleco-heavy-edge-clamp',
      label: 'Deep-Reach Edge-Grip Clamp Pliers (50mm Throat)',
      paramsMm: { plierStyle: 'matched-cleco-edge-pair', clecoSize: 'edge-clamp-50', jawFinish: 'case-hardened-steel', handleLengthMm: 150, throatDepthMm: 44, plungerStrokeMm: 10.5, pinDiaMm: 7 },
    },
    {
      id: 'cleco-compact-skin',
      label: 'Compact 3/32" Silver Aero Skin Pliers',
      paramsMm: { plierStyle: 'straight-cleco-pliers', clecoSize: '3-32-silver', jawFinish: 'brass-bush-fork', handleLengthMm: 110, throatDepthMm: 20, plungerStrokeMm: 7.5, pinDiaMm: 5 },
    },
  ],
  'fluting-shrinking-pliers': [
    {
      id: 'fluter-rs200-matched-pair',
      label: 'RS200 Matched Pair (12mm + 22mm, 1.2mm 1050 Alu)',
      paramsMm: { fluterSet: 'matched-fluter-pair', sheetAlloy: 'alu-1050', jawMaterial: 'brass-c360', flangeHeightMm: 18, curveRadiusMm: 160, sheetThickMm: 1.2, flutePitchMm: 16, handleLengthMm: 140 },
    },
    {
      id: 'fluter-tight-rib-1050',
      label: 'Tight Bulkhead & Rib Lightening-Hole Fluter (R75)',
      paramsMm: { fluterSet: 'narrow-rib-fluter', sheetAlloy: 'alu-1050', jawMaterial: 'brass-c360', flangeHeightMm: 14, curveRadiusMm: 75, sheetThickMm: 1.0, flutePitchMm: 12, handleLengthMm: 130 },
    },
    {
      id: 'fluter-wheelarch-5052',
      label: 'Deep-Throat Wheel-Arch Flange Fluter (1.5mm 5052)',
      paramsMm: { fluterSet: 'deep-arch-fluter', sheetAlloy: 'alu-5052', jawMaterial: 'brass-c360', flangeHeightMm: 22, curveRadiusMm: 240, sheetThickMm: 1.5, flutePitchMm: 20, handleLengthMm: 155 },
    },
    {
      id: 'fluter-steel-gusset',
      label: 'CR4 Steel Curved Gusset Fluter (1.2mm Steel)',
      paramsMm: { fluterSet: 'matched-fluter-pair', sheetAlloy: 'mild-steel', jawMaterial: '4140-polished', flangeHeightMm: 16, curveRadiusMm: 140, sheetThickMm: 1.2, flutePitchMm: 16, handleLengthMm: 165 },
    },
  ],
  'tube-saddle-protractor': [
    {
      id: 'protractor-rollcage',
      label: 'Roll Cage & Chassis (1"–2" 4130 Steel)',
      paramsMm: { clampStyle: 'magnetic-v-pod', dialType: 'engraved-vernier-inclinometer', minTubeOdMm: 25.4, maxTubeOdMm: 50.8, vAngleDeg: 90, dialRingDiaMm: 98, scribeReachMm: 90, clockTargetDeg: 35 },
    },
    {
      id: 'protractor-exhaust',
      label: 'Exhaust & Turbo Headers (1.25"–3.5" SS)',
      paramsMm: { clampStyle: 'chain-strap-vise', dialType: 'engraved-vernier-inclinometer', minTubeOdMm: 31.8, maxTubeOdMm: 88.9, vAngleDeg: 100, dialRingDiaMm: 108, scribeReachMm: 100, clockTargetDeg: 60 },
    },
    {
      id: 'protractor-compact-moto',
      label: 'Moto / Kart / Buggy (1/2"–1.5" Tube)',
      paramsMm: { clampStyle: 'twin-v-thumbscrew', dialType: 'bubble-pendulum-dial', minTubeOdMm: 12.7, maxTubeOdMm: 38.1, vAngleDeg: 90, dialRingDiaMm: 76, scribeReachMm: 65, clockTargetDeg: 90 },
    },
    {
      id: 'protractor-wide-fabrication',
      label: 'Universal Shop Range (3/4"–4" Saddle)',
      paramsMm: { clampStyle: 'chain-strap-vise', dialType: 'engraved-vernier-inclinometer', minTubeOdMm: 19.05, maxTubeOdMm: 101.6, vAngleDeg: 110, dialRingDiaMm: 116, scribeReachMm: 110, clockTargetDeg: 45 },
    },
  ],
  'connector-pin-tool': [
    {
      id: 'conn-motorsport-master',
      label: 'Master Harness Kit (4-Indent + F-Crimp + Strip + Depin)',
      paramsMm: { connectorFamily: 'combo-deutsch-superseal', contactGauge: 'sz20-sz16-sz12', wireAwg: '16-awg', handleStyle: 'bench-fixture-combo', crimperLeverLenMm: 195, bladeReachMm: 22.0, tipClearanceMm: 0.15, handleDiaMm: 12.5, handleLengthMm: 115, benchCavityCount: 4 },
    },
    {
      id: 'conn-deutsch-dt-bench',
      label: 'Deutsch DT/DTM Solid 4-Indent + Wedge Vice Kit',
      paramsMm: { connectorFamily: 'deutsch-dt-dtm-dtp', contactGauge: 'sz16-dt', wireAwg: '16-awg', handleStyle: 'bench-fixture-combo', crimperLeverLenMm: 200, bladeReachMm: 20.0, tipClearanceMm: 0.14, handleDiaMm: 13.0, handleLengthMm: 120, benchCavityCount: 6 },
    },
    {
      id: 'conn-hd-autosport',
      label: 'Deutsch HD / HDP20 / AS Heavy Crimp & Sleeves',
      paramsMm: { connectorFamily: 'deutsch-hd-autosport', contactGauge: 'sz12-dtp', wireAwg: '12-awg', handleStyle: 'double-end-knurled', crimperLeverLenMm: 235, bladeReachMm: 26.0, tipClearanceMm: 0.16, handleDiaMm: 14.0, handleLengthMm: 125, benchCavityCount: 3 },
    },
    {
      id: 'conn-superseal-efi',
      label: 'TE Superseal 1.5/2.8 Open-Barrel F-Crimp & EFI Kit',
      paramsMm: { connectorFamily: 'te-superseal-jpt', contactGauge: 'sz20-dtm', wireAwg: '18-awg', handleStyle: 'bench-fixture-combo', crimperLeverLenMm: 185, bladeReachMm: 19.0, tipClearanceMm: 0.12, handleDiaMm: 11.5, handleLengthMm: 110, benchCavityCount: 4 },
    },
  ],
  'cardboard-cad-template': [
    {
      id: 'cardboard-prime-octagon',
      label: 'Amazon Prime Box Octagon (200 mm · Kitchen Shears)',
      paramsMm: { boxSource: 'amazon-prime-bflute', scissorType: 'kitchen-shears', octagonFlatMm: 200, cardboardThickMm: 3.5, scissorBladeLenMm: 95, sharpieJitterMm: 2.5 },
    },
    {
      id: 'cardboard-pizza-gusset',
      label: 'Friday Pizza Box Octagon (160 mm · E-Flute)',
      paramsMm: { boxSource: 'pizza-box-eflute', scissorType: 'orange-craft-scissors', octagonFlatMm: 160, cardboardThickMm: 2.0, scissorBladeLenMm: 85, sharpieJitterMm: 3.0 },
    },
    {
      id: 'cardboard-cereal-shim',
      label: 'Cereal Box Gasket Template (110 mm · Desk Scissors)',
      paramsMm: { boxSource: 'cereal-box-chipboard', scissorType: 'orange-craft-scissors', octagonFlatMm: 110, cardboardThickMm: 0.8, scissorBladeLenMm: 75, sharpieJitterMm: 1.5 },
    },
    {
      id: 'cardboard-fridge-widebody',
      label: 'Fridge Box Widebody Template (380 mm · Heavy Snips)',
      paramsMm: { boxSource: 'fridge-doublewall', scissorType: 'tin-snips', octagonFlatMm: 380, cardboardThickMm: 7.0, scissorBladeLenMm: 120, sharpieJitterMm: 4.0 },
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
  // 0. CARTRIDGE C-FRAME PRESS / HOLDER (TOOL 01 FOR TOOLS 02–04)
  // =========================================================================
  if (toolId === 'cartridge-c-frame') {
    const cartridgeStd = pStr.cartridgeStd ?? 'lancaster-standard';
    const driveStyle = pStr.driveStyle ?? 'hand-lever';
    const throat = Math.max(75, pNum.throatDepth);
    const plateT = Math.max(8, pNum.plateThick);
    const handleL = Math.max(300, pNum.handleLen);
    const ramTons = Math.max(0.8, pNum.targetRamTons);

    // Exact match to Tools 02, 03, and 04 Cartridge Standards
    const cartW = cartridgeStd === 'heavy-cast-48' ? 48.0 : cartridgeStd === 'custom-cartridge' ? 42.0 : 38.0;
    const cartD = cartridgeStd === 'heavy-cast-48' ? 28.0 : cartridgeStd === 'custom-cartridge' ? 25.0 : 22.2;
    const cartH = cartridgeStd === 'heavy-cast-48' ? 58.0 : cartridgeStd === 'custom-cartridge' ? 50.0 : 46.0;
    const pinDia = cartridgeStd === 'heavy-cast-48' ? 12.7 : cartridgeStd === 'custom-cartridge' ? 10.0 : 9.52;
    const cartStroke = cartridgeStd === 'heavy-cast-48' ? 3.2 : cartridgeStd === 'custom-cartridge' ? 2.8 : 2.5;
    const clevisGap = Number((cartD + 0.4).toFixed(1));

    const ramForceKN = ramTons * 8.896;
    const ramForceN = ramForceKN * 1000;
    // Compound rocker toggle: short eccentric/rocker throw ~28-32 mm with 1.25 cam gain
    const rockerArmMm = cartridgeStd === 'heavy-cast-48' ? 32 : 28;
    const mechAdvantage = Number(((handleL / rockerArmMm) * 1.15).toFixed(1));
    const operatorPullN = Math.round(ramForceN / mechAdvantage);
    const operatorPullKg = Number((operatorPullN / 9.81).toFixed(1));

    // Twin-plate C-frame structural spine & bending deflection under ram load
    const spineDepth = Math.round(Math.max(82, throat * 0.48 + ramTons * 12));
    const jawLegDepth = Math.round(Math.max(58, cartW * 1.15 + 16));
    const frameHeight = Math.round(cartH * 2 + jawLegDepth * 1.7 + 34);
    const frameDepth = Math.round(throat + spineDepth + cartW * 0.7);

    // Bending stress & jaw-tip spread of twin C-plates (I = 2 * plateT * spineDepth^3 / 12)
    const armToSpineCenter = throat + spineDepth * 0.5;
    const momentNmm = ramForceN * armToSpineCenter;
    const iSpine = (2 * plateT * Math.pow(spineDepth, 3)) / 12;
    const bendingMpa = (momentNmm * (spineDepth * 0.5)) / iSpine;
    const directTensionMpa = ramForceN / (2 * plateT * spineDepth);
    const spineStressMpa = Number((bendingMpa + directTensionMpa).toFixed(1));

    const beamSpanH = cartH * 2 + 24;
    const iJaw = (2 * plateT * Math.pow(jawLegDepth, 3)) / 12;
    const throatFlexMm = Number(
      (
        (ramForceN * armToSpineCenter * beamSpanH * throat) / (205000 * iSpine) +
        (2 * ramForceN * Math.pow(throat, 3)) / (3 * 205000 * iJaw)
      ).toFixed(2)
    );

    // Quick-change clevis pin double-shear check across twin cheek plates
    const pinAreaMm2 = Math.PI * Math.pow(pinDia * 0.5, 2);
    const pinShearMpa = ramForceN / (2 * pinAreaMm2);
    const pinShearFos = Number((520 / Math.max(1, pinShearMpa)).toFixed(2)); // 4140 pin ~520 MPa shear strength

    const frameMassKg = Number(
      ((2 * (frameHeight * frameDepth - throat * (cartH * 2 + 12)) * plateT * 7.85e-6) +
        (driveStyle === 'foot-pedal' ? 14.5 : 4.2)).toFixed(1)
    );

    if (throatFlexMm > 0.45) {
      warnings.push(
        `Estimated throat spread (${throatFlexMm} mm) at ${fmtL(throat, 0)} throat can soften crisp joggle steps; thicken cheek plates or weld an external spine flange.`
      );
    }
    if (operatorPullN > (driveStyle === 'foot-pedal' ? 320 : 220)) {
      warnings.push(
        `Operator ${driveStyle === 'foot-pedal' ? 'pedal' : 'hand'} force (${operatorPullN} N / ${operatorPullKg} kgf) is heavy; lengthen the lever arm beyond ${fmtL(handleL, 0)}.`
      );
    }
    if (pinShearFos < 2.2) {
      warnings.push(
        `Clevis pin double-shear FOS is ${pinShearFos}× on Ø${fmtL(pinDia, 2)} pin; use hardened 4140 dowel/hitch pins rather than mild steel bolts.`
      );
    }

    const stdLabel =
      cartridgeStd === 'heavy-cast-48'
        ? 'Heavy-Duty 48×28 mm'
        : cartridgeStd === 'custom-cartridge'
          ? 'Custom 42×25 mm'
          : 'Lancaster / Eastwood 38×22.2 mm';

    const summary: ExtendedMachineSummary = {
      toolId,
      title: 'Cartridge C-Frame Press / Holder',
      shortTitle: 'Cartridge C-Frame',
      subtitle: `${stdLabel} · ${fmtL(throat, 0)} Throat · ${mechAdvantage}:1 Toggle · ${ramTons.toFixed(1)}T`,
      viewportTitle: `Cartridge C-Frame Press (${stdLabel} · ${fmtL(throat, 0)} Throat)`,
      viewportSubMeta: `· Slot ${fmtL(clevisGap, 1)} × Ø${fmtL(pinDia, 2)} Pin · ${mechAdvantage}:1 Lever`,
      exportSummary: `${stdLabel} · Throat ${fmtL(throat, 0)} · Pin Ø${fmtL(pinDia, 2)} · ${ramTons.toFixed(1)}T`,
      slug: `cartridge-c-frame-${cartridgeStd}-${Math.round(throat)}mm`,
      diagramTitle: 'CARTRIDGE C-FRAME PRESS — TWIN CHEEK THROAT & COMPOUND TOGGLE DRIVE',
      diagramSubtitle: 'Side Elevation: Twin C-Plates, Quick-Pin Cartridge Throat & Compound Lever (left) · Front Section: Clevis Slot Width & Double-Shear Pins (right)',
      specCardTitle: 'Cartridge Receiver Fit, C-Frame Stiffness & Toggle Force Audit',
      shopNote:
        'Machine or shim the internal spine spacers to Cartridge Depth + 0.4 mm so Shrinker/Stretcher Jaws, Joggling Dies & Bead Dies (Tools 02–04) slide smoothly between the twin C-plates with zero side-play.',
      kpis: [
        { label: 'Matched Cartridge', value: `${fmtL(cartW, 1)} × ${fmtL(clevisGap, 1)}`, subtext: `Fits Tools 02–04 · Ø${fmtL(pinDia, 2)} pin`, accent: 'blue' },
        { label: 'Compound Leverage', value: `${mechAdvantage}:1`, subtext: `Input ${operatorPullN} N (${operatorPullKg} kgf) → ${ramForceKN.toFixed(1)} kN`, accent: operatorPullN <= 220 ? 'emerald' : 'amber' },
        { label: 'Throat Deflection', value: fmtL(throatFlexMm, 2), subtext: `Spine ${fmtL(spineDepth, 0)} · ${spineStressMpa} MPa`, accent: throatFlexMm <= 0.4 ? 'emerald' : 'amber' },
        { label: 'Pin Double-Shear FOS', value: `${pinShearFos}×`, subtext: `4140 Quick-Pins · Stroke ${fmtL(cartStroke, 1)}`, accent: pinShearFos >= 2.2 ? 'emerald' : 'amber' },
      ],
      specs: [
        { label: 'Cartridge Pocket Envelope', value: `${fmtL(cartW, 1)} Wide × ${fmtL(clevisGap, 1)} Clevis Slot (${stdLabel})`, highlight: 'blue' },
        { label: 'Twin C-Frame Side Plates', value: `2× ${fmtL(plateT, 0)} Steel Plate · ${fmtL(frameDepth, 0)} D × ${fmtL(frameHeight, 0)} H` },
        { label: 'Actuation & Toggle Drive', value: `${driveStyle === 'foot-pedal' ? 'Floor Foot-Pedal + Vertical Pushrod' : 'Benchtop Compound Hand Lever'} (${fmtL(handleL, 0)} Arm)`, highlight: 'emerald' },
        { label: 'Quick-Change Drive Pins (×2)', value: `Ø${fmtL(pinDia, 2)} Hardened 4140 Clevis/Hitch Pins (Top Ram & Lower Anvil)` },
        { label: 'Throat & Daylight Clearance', value: `${fmtL(throat, 0)} Usable Throat × ${fmtL(cartH * 2 + 8, 0)} Die Stack Height` },
        { label: 'Return Mechanism', value: `Heavy External Tension/Compression Return Spring + Adjustable Stop Bolt` },
      ],
      metrics: {
        cartridgeStd,
        driveStyle,
        throat,
        plateT,
        handleL,
        ramTons,
        cartW,
        cartD,
        cartH,
        pinDia,
        clevisGap,
        spineDepth,
        jawLegDepth,
        frameHeight,
        frameDepth,
        mechAdvantage,
        operatorPullN,
        throatFlexMm,
        pinShearFos,
      },
    };

    const bom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName: 'Twin C-Frame Side Cheek Plates (Laser / Plasma Cut)',
        qty: 2,
        material: 'Mild Steel / S275 Plate',
        rawStockSize: `2× ${fmtL(frameDepth, 0)} × ${fmtL(frameHeight, 0)} × ${fmtL(plateT, 0)}`,
        finishedSize: `${fmtL(throat, 0)} throat · ${fmtL(spineDepth, 0)} spine · Coaxial Ø${fmtL(pinDia, 2)} bores`,
        toleranceSpec: 'Clamp & ream pin bores together as matched pair',
        notes: 'Drill/ream both C-plates bolted together so upper & lower cartridge pins stay dead square',
      },
      {
        itemNo: 2,
        partName: 'Internal Spine Spacer Blocks & Throat Backing Flange',
        qty: 1,
        material: '1018 / Mild Steel Flat Bar',
        rawStockSize: `${fmtL(clevisGap, 2)} Wide × ${fmtL(spineDepth, 0)} × ${fmtL(frameHeight, 0)}`,
        finishedSize: `Precision ${fmtL(clevisGap, 1)} gap between twin C-plates (Cartridge D + 0.4 mm)`,
        toleranceSpec: '+0.3 / +0.5 mm over cartridge depth',
        notes: 'Check fit with a gauge block equal to cartridge depth before finish-welding perimeter',
      },
      {
        itemNo: 3,
        partName: driveStyle === 'foot-pedal' ? 'Rocker Cam, Vertical Pushrod & Floor Foot-Pedal' : 'Compound Rocker Cam & Benchtop Lever Handle',
        qty: 1,
        material: '4140 Cam Block + Ø22 mm Steel Tube Handle',
        rawStockSize: `${fmtL(clevisGap - 0.5, 1)} Thick Rocker + ${fmtL(handleL, 0)} Lever Arm`,
        finishedSize: `${mechAdvantage}:1 mechanical advantage · Upper ram plunger guided in slot`,
        toleranceSpec: 'Bronze pivot bushing · Grease fitting on main cam pin',
        notes: driveStyle === 'foot-pedal' ? 'Floor pedal frees both hands to feed curved wing/arch panels' : 'Rotate handle socket for bench-front or side-pull ergonomics',
      },
      {
        itemNo: 4,
        partName: 'Quick-Release Cartridge Drive Pins & Return Spring',
        qty: 2,
        material: '4140 Hardened Ground Pins + Music-Wire Return Spring',
        rawStockSize: `2× Ø${fmtL(pinDia, 2)} × ${fmtL(plateT * 2 + clevisGap + 14, 0)} + Ø24 mm Coil Spring`,
        finishedSize: 'Drop-in quick swap between Shrinker/Stretcher, Joggle & Bead Dies',
        toleranceSpec: '0.03–0.05 mm sliding clearance in cartridge tangs',
        notes: 'Retain with R-clips or ball-detent hitch pins for 10-second die swaps',
      },
      {
        itemNo: 5,
        partName: driveStyle === 'foot-pedal' ? 'Welded Floor Pedestal Stand & Bolt-Down Base' : 'Heavy Bench Mounting Baseplate (4× Ø13 mm Holes)',
        qty: 1,
        material: driveStyle === 'foot-pedal' ? '60×60×4 RHS Column + 10 mm Base' : '10 mm Mild Steel Plate',
        rawStockSize: driveStyle === 'foot-pedal' ? '920 mm Column + 380×380 mm Footplate' : `${fmtL(frameDepth + 40, 0)} × 150 × 10 mm`,
        finishedSize: 'Rigid zero-rock bench or floor mount',
        toleranceSpec: 'Flat bottom seating',
        notes: 'Bolt solidly to heavy bench or floor—2-ton toggle pull easily tips an unbolted unit',
      },
    ];

    const machiningOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'Match-Drill & Ream Twin C-Frame Side Plates',
        machine: 'Bridgeport / Drill Press + Reamer',
        workholding: 'Clamp both plates together with toolmaker clamps',
        datumAndTolerance: `Ø${fmtL(pinDia, 2)} H7 cartridge bores · Coaxial ±0.03 mm`,
        instruction: `Spot, drill, and ream the lower anvil pin bore, upper ram guide slot/rocker pivot, and handle pivot through BOTH plates clamped together before welding.`,
      },
      {
        opNumber: 'OP 20',
        operation: 'Weld Spine Spacers Using Precision Gauge Shim',
        machine: 'TIG / MIG Welder + Surface Plate',
        workholding: `Insert ${fmtL(clevisGap, 2)} spacer gauge between plates`,
        datumAndTolerance: `Internal slot = ${fmtL(clevisGap, 1)} ± 0.15 mm`,
        instruction: `Tack-weld around the spine and lower jaw while clamping against a ${fmtL(clevisGap, 2)} spacer block so weld shrinkage never pinches the cartridge slot.`,
      },
      {
        opNumber: 'OP 30',
        operation: 'Machine Rocker Toggle Cam, Ram Plunger & Lever Linkage',
        machine: 'Mill / Lathe',
        workholding: 'Machine vise',
        datumAndTolerance: 'Bronze-bushed cam pivot · Zero side play',
        instruction: `Radius the hardened 4140 rocker nose bearing on the upper cartridge plunger so vertical stroke (${fmtL(cartStroke, 1)}) stays axial without side-loading the cartridge.`,
      },
      {
        opNumber: 'OP 40',
        operation: 'Trial-Fit Tools 02, 03 & 04 Cartridges + Adjust Stroke Stop',
        machine: 'Assembly Bench',
        workholding: 'Bolted to bench/floor',
        datumAndTolerance: 'Smooth drop-in swap · Crisp return spring snap',
        instruction: `Test-pin Shrinker/Stretcher Jaws, Joggling Dies, and Bead Dies; adjust the handle stop bolt so jaws open ~${fmtL(cartStroke, 1)} at rest and bottom cleanly on 18ga sheet.`,
      },
    ];

    return makeBaseResult(
      toolId,
      summary,
      bom,
      machiningOps,
      warnings,
      frameMassKg,
      STANDARD_STRUCTURAL_HT,
      `Slot ${fmtL(clevisGap, 1)} (+0.4 mm)`,
      `Ø${fmtL(pinDia, 2)} 4140 Quick-Pin`,
      ramForceKN
    );
  }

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

  if (toolId === 'louvre-press-frame') {
    const driveStyle = pStr.driveStyle;
    const sheetAlloy = pStr.sheetAlloy;
    const throat = Math.max(450, pNum.throatDepth);
    const louvreW = Math.max(38, pNum.louvreWidth);
    const maxT = Math.max(0.8, pNum.maxSheetThick);
    const spineD = Math.max(140, pNum.spineDepth);
    const plateT = Math.max(10, pNum.plateThick);

    const shearMpa =
      sheetAlloy === 'stainless-304' ? 460 : sheetAlloy === 'aluminum-3003' ? 140 : 320;
    const reqForceN = louvreW * maxT * shearMpa * (0.72 + 0.36);
    const reqForceKn = Number((reqForceN / 1000).toFixed(1));
    const reqUsTons = Number((reqForceKn / 8.8964).toFixed(1));
    const ramRatingTons = driveStyle === 'bottle-jack-12t' ? 12 : driveStyle === 'air-hyd-8t' ? 8 : 5;
    const ramRatingN = ramRatingTons * 8896.4;

    const designForceN = Math.max(reqForceN * 1.4, ramRatingN * 0.65);
    const bendingMomentNmm = designForceN * throat;
    const flangeW = 100;
    const flangeT = Math.max(12, plateT);
    const I_box =
      (flangeW * Math.pow(spineD, 3) - (flangeW - 2 * plateT) * Math.pow(Math.max(40, spineD - 2 * flangeT), 3)) / 12;
    const sectionModMm3 = I_box / (spineD / 2);
    const spineStressMpa = Math.round(bendingMomentNmm / Math.max(1, sectionModMm3));
    const spineFos = Number((250 / Math.max(1, spineStressMpa)).toFixed(2));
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

  // =========================================================================
  // 15. CAR-LENGTH CHASSIS DATUM TABLE / FRAME JIG
  // =========================================================================
  if (toolId === 'chassis-datum-table') {
    const railSection = pStr.railSection || '150x100x6';
    const length = Math.max(2400, pNum.tableLength);
    const width = Math.max(750, pNum.railSpacing);
    const workH = Math.max(550, pNum.workHeight);
    const loadKg = Math.max(150, pNum.chassisLoadKg);
    const legPairs = Math.max(2, Math.round(pNum.legPairs || 3));

    const [railH, railW, railT] =
      railSection === '200x100x8'
        ? [200, 100, 8]
        : railSection === '150x100x6'
          ? [150, 100, 6]
          : [120, 80, 5];

    const I_rail =
      (railW * Math.pow(railH, 3) - (railW - 2 * railT) * Math.pow(railH - 2 * railT, 3)) / 12;
    const baySpanMm = length / Math.max(1, legPairs - 1);
    const loadPerRailN = (loadKg * 9.81) / 2;
    // Uniformly distributed load deflection per bay: 5 w L^4 / (384 E I) approximated by point-mid worst case FL^3/(48EI) * 0.65
    const midBayDeflMm = Number(
      ((0.65 * loadPerRailN * Math.pow(baySpanMm, 3)) / (48 * 205000 * I_rail)).toFixed(3)
    );
    const railAreaMm2 = railW * railH - (railW - 2 * railT) * (railH - 2 * railT);
    const tableMassKg = Number(
      (
        (2 * length * railAreaMm2 + 5 * width * 1600 + legPairs * 2 * workH * 1400) *
        7.85e-6 +
        38
      ).toFixed(1)
    );
    const loadPerFootKg = Math.round((loadKg + tableMassKg) / (legPairs * 2));

    if (midBayDeflMm > 0.35) {
      warnings.push(
        `Mid-bay rail deflection (${midBayDeflMm} mm) exceeds ±0.35 mm chassis datum budget — add an extra leveling leg pair or step up to 200×100×8 RHS.`
      );
    }

    const summary: ExtendedMachineSummary = {
      toolId: 'chassis-datum-table',
      title: 'Car-Length Chassis Datum Table / Frame Jig',
      shortTitle: 'Chassis Datum Table',
      subtitle: `${fmtL(length, 0)} × ${fmtL(width, 0)} · ${railH}×${railW}×${railT} RHS · ${legPairs * 2} Leveling Feet`,
      viewportTitle: `Chassis Datum Table (${fmtL(length, 0)} × ${fmtL(width, 0)})`,
      viewportSubMeta: `· ${railH}×${railW}×${railT} RHS · Sag ${midBayDeflMm} mm · ${legPairs * 2} Jack Feet`,
      exportSummary: `${fmtL(length, 0)} × ${fmtL(width, 0)} · ${railSection} · Defl ${midBayDeflMm} mm`,
      slug: `chassis-datum-table-${Math.round(length)}mm`,
      diagramTitle: 'CAR-LENGTH CHASSIS DATUM TABLE — TWIN RHS RAILS & DATUM TOWERS',
      diagramSubtitle: 'Side Elevation: Twin RHS Spine, Leveling Jack-Screw Legs & Sliding Datum Towers (left) · End Section: Cross-Bridge & Centerline Datum (right)',
      specCardTitle: 'Rail Flatness Deflection, Leg Loads & Datum Calibration',
      shopNote: 'Level all jack-screw feet using a rotating laser level or clear water-tube level until all four corners and center bays read within ±0.25 mm BEFORE tacking a single chassis rail.',
      kpis: [
        { label: 'Mid-Bay Rail Sag', value: `${midBayDeflMm} mm`, subtext: `Bay span ${fmtL(baySpanMm, 0)} @ ${fmtM(loadKg)}`, accent: midBayDeflMm <= 0.3 ? 'emerald' : 'amber' },
        { label: 'Datum Footprint', value: `${fmtL(length, 0)}`, subtext: `Width ${fmtL(width, 0)} · H ${fmtL(workH, 0)}`, accent: 'blue' },
        { label: 'Foot Load (Each)', value: fmtM(loadPerFootKg), subtext: `${legPairs * 2}× M24 Levelling Screws`, accent: 'emerald' },
        { label: 'Total Jig Mass', value: fmtM(tableMassKg), subtext: `${railH}×${railW}×${railT} mm RHS`, accent: 'slate' },
      ],
      specs: [
        { label: 'Twin Main Rails (×2)', value: `${railH}×${railW}×${railT} mm Structural RHS × ${fmtL(length, 0)}`, highlight: 'blue' },
        { label: 'Leveling Jack-Screw Legs', value: `${legPairs * 2}× 80×80×5 RHS Legs w/ M24 Threaded Pads + Retractable Castors`, highlight: 'emerald' },
        { label: 'Sliding Cross-Bridges (×4)', value: `100×50×5 RHS Bridges w/ Saddle Clamps & Laser Centerline Scribe` },
        { label: 'Adjustable Datum Towers (×8)', value: `50×50×4 Telescoping Posts w/ M16 Fine-Height Collars & Chassis Brackets` },
        { label: 'Datum Flatness Budget', value: `±0.25 mm Across Diagonal Water/Laser Level Reference` },
        { label: 'Centerline Reference', value: 'Taut 0.5 mm Piano Wire Stretched Between End-Rail Datum Notches' },
      ],
      metrics: { length, width, workH, loadKg, legPairs, railH, railW, railT, midBayDeflMm, baySpanMm },
    };

    const bom: ToolBillItem[] = [
      { itemNo: 1, partName: 'Twin Longitudinal Main Datum Rails', qty: 2, material: 'S355 / A500 Grade C RHS', rawStockSize: `${railH}×${railW}×${railT} mm × ${fmtL(length, 0)}`, finishedSize: 'Milled/ground top datum pads or verified straight ±0.5 mm/m', toleranceSpec: 'Coplanar within 0.25 mm', notes: 'Check steel mill straightness with taut string before cutting' },
      { itemNo: 2, partName: 'Fixed End Cross-Members & Diagonal Corner Braces', qty: 4, material: '100×50×5 mm RHS', rawStockSize: `${fmtL(width - railW, 0)} × 4 pcs`, finishedSize: 'Square welded ladder base checked by X-diagonals', toleranceSpec: 'Diagonals equal within 1.0 mm', notes: 'Scribe permanent 0.0 mm vehicle centerline on front & rear crossbars' },
      { itemNo: 3, partName: 'Leveling Legs & M24 Heavy Jack-Screw Feet', qty: legPairs * 2, material: '80×80×5 RHS + M24 Threaded Rod', rawStockSize: `${fmtL(workH - railH, 0)} Legs + 12 mm Foot Plates`, finishedSize: '60 mm leveling stroke to compensate for uneven shop floor', toleranceSpec: 'Lock-nuts prevent vibration creep', notes: 'Add bolt-on 250 kg swivel castors beside jack feet for easy moving' },
      { itemNo: 4, partName: 'Sliding Cross-Bridges w/ Clamp Saddles', qty: 4, material: '100×50×5 RHS + 10 mm Saddle Plates', rawStockSize: `${fmtL(width + 180, 0)} × 4 pcs`, finishedSize: 'Slide anywhere along rails for axle/bulkhead stations', toleranceSpec: 'Zero rock on top rail datum', notes: 'Lock down with twin M12 T-bolts underneath main rails' },
      { itemNo: 5, partName: 'Telescoping Chassis Datum Towers & Pickup Plates', qty: 8, material: '50×50×4 + 40×40×4 RHS + 8 mm Plate', rawStockSize: '350 mm Outer / 450 mm Inner Telescoping', finishedSize: 'Bolts directly to suspension mounts, sill seams or chassis rails', toleranceSpec: 'Engraved mm height scale', notes: 'Holds frame dead rigid against weld shrinkage distortion' },
    ];

    const ops: MachiningStepSpec[] = [
      { opNumber: 'OP 10', operation: 'Inspect Main RHS Rails for Mill Bow & Mark Top Datum Faces', machine: 'Laser Level / Taut Piano Wire', workholding: 'Sawhorses', datumAndTolerance: 'Crown upward < 0.5 mm', instruction: 'Sight both main rails and orient any slight mill crown identically before cross-member welding.' },
      { opNumber: 'OP 20', operation: 'Tack-Weld Ladder Frame, Check X-Diagonals & Stitch-Weld', machine: 'MIG Welder', workholding: 'Shop floor stands', datumAndTolerance: 'Diagonals equal ≤ 1.0 mm', instruction: 'Alternate welds top/bottom and left/right so the rails do not banana during cooling.' },
      { opNumber: 'OP 30', operation: 'Fabricate Jack-Screw Feet, Sliding Cross-Bridges & Datum Towers', machine: 'Band Saw + Drill Press + MIG', workholding: 'Welding table', datumAndTolerance: 'Saddles clear main rails by +1 mm', instruction: 'Weld M24 coupling nuts inside bottom leg plates and fit locking handles.' },
      { opNumber: 'OP 40', operation: 'Laser-Level Table & Scribe Permanent 100 mm Station Grid', machine: 'Laser Level + Center Punch', workholding: 'Shop floor final position', datumAndTolerance: 'All datum points ±0.25 mm', instruction: 'Level every jack foot, stretch centerline piano wire, and stamp 100 mm longitudinal station marks along both rails.' },
    ];

    return makeBaseResult(
      'chassis-datum-table',
      summary,
      bom,
      ops,
      warnings,
      tableMassKg,
      STANDARD_STRUCTURAL_HT,
      '±0.25 mm Laser Datum',
      `Bay Sag ${midBayDeflMm} mm`,
      Number(((loadKg * 9.81) / 1000).toFixed(1))
    );
  }

  // =========================================================================
  // 16. BENCHTOP UNIVERSAL COMPACT BENDER (HOSSFELD-STYLE)
  // =========================================================================
  if (toolId === 'universal-compact-bender') {
    const stockProfile = pStr.stockProfile || 'flat-bar-mild';
    const barW = Math.max(15, pNum.maxBarWidth);
    const barT = Math.max(3, pNum.maxBarThick);
    const dieR = Math.max(12, pNum.dieRadius);
    const handleL = Math.max(600, pNum.handleLen);
    const pinDia = Math.max(20, pNum.pivotPinDia);

    const yieldMpa = stockProfile === 'flat-bar-stainless' ? 320 : 265;
    // Plastic section modulus Z_p (mm^3): flat bar = b*t^2 / 4; solid round rod = d^3 / 6
    const ZpMm3 =
      stockProfile === 'round-rod-mild'
        ? Math.pow(barT, 3) / 6
        : (barW * barT * barT) / 4;
    // Plastic bending moment M_p (N·m) with 1.25× strain-hardening & friction factor
    const bendMomentNm = Number(((ZpMm3 * yieldMpa * 1.25) / 1000).toFixed(1));
    const handPullN = Math.round((bendMomentNm * 1000) / handleL);
    const handPullKgf = Number((handPullN / 9.81).toFixed(1));
    // Shear load on main center pivot pin (die reaction arm ≈ dieR + barT + 18 mm)
    const reactionArmMm = dieR + barT + 18;
    const pinForceN = (bendMomentNm * 1000) / reactionArmMm;
    const pinAreaMm2 = Math.PI * Math.pow(pinDia / 2, 2);
    const pinShearMpa = Math.round(pinForceN / pinAreaMm2);
    const pinFos = Number((380 / Math.max(1, pinShearMpa)).toFixed(2)); // 4140 shear yield ~380 MPa
    const benderMassKg = Number((18 + (pinDia * pinDia * 0.008) + (handleL * 0.004)).toFixed(1));

    if (handPullN > 420) {
      warnings.push(
        `Required handle pull is ${handPullN} N (${handPullKgf} kgf) — hard for one person. Extend telescoping handle to ≥ ${Math.ceil((bendMomentNm * 1000) / 340)} mm or heat thick stock.`
      );
    }
    if (pinFos < 2.2) {
      warnings.push(
        `Main pivot pin shear FOS is ${pinFos}× (${pinShearMpa} MPa) — step up 4140 pivot pin to Ø${Math.ceil(pinDia + 6)} mm.`
      );
    }

    const summary: ExtendedMachineSummary = {
      toolId: 'universal-compact-bender',
      title: 'Benchtop Universal Compact Bender (Hossfeld-Style)',
      shortTitle: 'Compact Bar Bender',
      subtitle: `${stockProfile === 'round-rod-mild' ? `Ø${fmtL(barT, 1)} Rod` : `${fmtL(barW, 0)}×${fmtL(barT, 1)} Flat`} · R${fmtL(dieR, 0)} Die · ${handPullN} N Pull`,
      viewportTitle: `Universal Compact Bender (Handle ${fmtL(handleL, 0)} · Pin Ø${fmtL(pinDia, 0)})`,
      viewportSubMeta: `· Moment ${bendMomentNm} Nm · Pull ${handPullN} N (${handPullKgf} kgf) · Pin FOS ${pinFos}×`,
      exportSummary: `Cap ${fmtL(barW, 0)}×${fmtL(barT, 1)} · Moment ${bendMomentNm} Nm · Pull ${handPullN} N`,
      slug: `universal-compact-bender-${Math.round(barW)}x${Math.round(barT)}mm`,
      diagramTitle: 'BENCHTOP UNIVERSAL COMPACT BENDER — PIVOT DIE & SWING ARM',
      diagramSubtitle: 'Plan View: Main Center Pivot, Stop Block, Forming Die & Leverage Swing Arm (left) · Side Elevation: Pedestal Plate & Pin Stack (right)',
      specCardTitle: 'Bending Torque, Operator Pull Force & Pivot Shear Audit',
      shopNote: 'Mount the base plate to a heavy concrete-anchored pedestal or weld a 50×50 receiver hitch stub underneath so you can swing the 1.1 m leverage bar 180° around a clear floor radius.',
      kpis: [
        { label: 'Bending Torque', value: `${bendMomentNm} Nm`, subtext: `${stockProfile.replace(/-/g, ' ')}`, accent: 'blue' },
        { label: 'Operator Pull', value: `${handPullN} N`, subtext: `${handPullKgf} kgf on ${fmtL(handleL, 0)} bar`, accent: handPullN <= 380 ? 'emerald' : 'amber' },
        { label: 'Pivot Pin FOS', value: `${pinFos}×`, subtext: `Ø${fmtL(pinDia, 0)} 4140 (${pinShearMpa} MPa)`, accent: pinFos >= 2.5 ? 'emerald' : 'amber' },
        { label: 'Bender Mass', value: fmtM(benderMassKg), subtext: `Die R${fmtL(dieR, 0)} · 0–180° Sweep`, accent: 'slate' },
      ],
      specs: [
        { label: 'Bending Capacity', value: stockProfile === 'round-rod-mild' ? `Up to Ø${fmtL(barT, 1)} Solid Round Bar Cold` : `Up to ${fmtL(barW, 0)} × ${fmtL(barT, 1)} Flat Bar Cold`, highlight: 'blue' },
        { label: 'Main Center Pivot Pin', value: `Ø${fmtL(pinDia, 0)} × 140 mm 4140 Pre-Hard Pressed into 20 mm Base Plate`, highlight: 'emerald' },
        { label: 'Interchangeable Round Dies', value: `Turned 4140 / Mild Dies (R${fmtL(dieR, 0)}, R${fmtL(dieR * 1.5, 0)}, Sharp 90° Nose)` },
        { label: 'Swing Arm & Roller Follower', value: `Twin 16 mm Laser Plates w/ Hardened Needle-Bearing Pressure Roller` },
        { label: 'Adjustable Stop & Degree Ring', value: `0–180° Laser-Etched Protractor + Positive Repeatable Angle Stop Pin` },
        { label: 'Telescoping Leverage Handle', value: `${fmtL(handleL, 0)} Heavy-Wall 38×5 mm Tube Sliding Inside Swing Socket` },
      ],
      metrics: { barW, barT, dieR, handleL, pinDia, bendMomentNm, handPullN, pinFos, stockProfile },
    };

    const bom: ToolBillItem[] = [
      { itemNo: 1, partName: 'Heavy Pedestal Base & Stop-Pin Quadrant Plate', qty: 1, material: '20 mm S275 / A36 Steel Plate', rawStockSize: '260 × 260 × 20 mm', finishedSize: `Bored Ø${fmtL(pinDia, 0)} H7 + 5°/15° stop-pin hole arc`, toleranceSpec: 'Perpendicular bore ≤ 0.05 mm', notes: 'Weld 4× gussets onto a 100×100 floor pedestal or bench overhang' },
      { itemNo: 2, partName: 'Twin Swing-Arm Plates & Handle Receiver Socket', qty: 2, material: '16 mm Laser Steel Plate + 45×5 Tube', rawStockSize: '320 × 95 × 16 mm × 2', finishedSize: 'Straddles forming die with zero vertical flex', toleranceSpec: 'Matched bore centers ±0.05 mm', notes: 'Space upper and lower swing arms with 40 mm welded spacer blocks' },
      { itemNo: 3, partName: 'Main Hardened Center Pivot Pin & Follower Pin', qty: 2, material: '4140 Pre-Hard Shafting', rawStockSize: `Ø${fmtL(pinDia, 0)} × 150 mm + Ø22 × 110 mm`, finishedSize: 'Slip-fit interchangeable die arbor + bronze-bushed roller pin', toleranceSpec: 'g6 ground finish', notes: 'Cross-drill grease groove on main pivot pin' },
      { itemNo: 4, partName: `Interchangeable Forming Die Set (R${fmtL(dieR, 0)} + Acute Bracket Die)`, qty: 3, material: '4140 / 1045 Steel Rounds', rawStockSize: `Ø${fmtL(dieR * 2 + 12, 0)} × 60 mm`, finishedSize: 'Smooth radiused face + optional round-rod groove', toleranceSpec: 'Bore H7 on center pivot', notes: 'Add a sharp-angle wedge block for crisp chassis bracket bends' },
      { itemNo: 5, partName: 'Telescoping Leverage Handle & Adjustable Back-Stop Block', qty: 1, material: '38×5 mm CDS Tube + 20 mm Cam Block', rawStockSize: `${fmtL(handleL, 0)} Handle + M16 Stop Bolt`, finishedSize: 'Quick-lock cam clamps workpiece flush against die', toleranceSpec: 'Zero slip under full pull', notes: 'Knurl or grip-tape outer 300 mm of handle' },
    ];

    const ops: MachiningStepSpec[] = [
      { opNumber: 'OP 10', operation: 'Laser-Cut Base Quadrant & Matched Twin Swing-Arm Plates', machine: 'CNC Laser / Mill', workholding: 'Flat plate', datumAndTolerance: 'Ream pivot bores stacked together', instruction: 'Stack both swing arm plates and ream pivot & follower holes together so the arm sweeps completely flat.' },
      { opNumber: 'OP 20', operation: 'Turn Center Pivot, Follower Roller & Interchangeable Radius Dies', machine: 'Engine Lathe', workholding: '3-jaw chuck', datumAndTolerance: 'H7/g6 slip fit on dies', instruction: 'Turn radius dies with 2 mm chamfered bottom edge and optional half-round rod grooves.' },
      { opNumber: 'OP 30', operation: 'Weld Pedestal Mount, Handle Socket & Cam Back-Stop', machine: 'MIG Welder', workholding: 'Fixture table', datumAndTolerance: 'Pivot perpendicular to base', instruction: 'Insert dummy pivot pin while welding socket and pedestal gussets to prevent bore distortion.' },
      { opNumber: 'OP 40', operation: 'Calibrate 90° / 135° Degree Stop & Test-Bend Bracket Scrap', machine: 'Bench Test', workholding: 'Pedestal bolted to floor', datumAndTolerance: 'Repeatable bend angle ±0.5°', instruction: 'Bend 50×6 mm mild steel flat bar to 90°, note springback (~3°), and mark repeatable stop-pin index holes.' },
    ];

    return makeBaseResult(
      'universal-compact-bender',
      summary,
      bom,
      ops,
      warnings,
      benderMassKg,
      TOOL_STEEL_DIE_HT,
      `Ø${fmtL(pinDia, 0)} H7/g6`,
      `Pull ${handPullN} N`,
      Number((pinForceN / 1000).toFixed(1))
    );
  }

  // =========================================================================
  // 17. UNIVERSAL ENGINE RUN-IN & TEST STAND
  // =========================================================================
  if (toolId === 'engine-run-stand') {
    const engineClass = pStr.engineClass;
    const standL = Math.max(800, pNum.standLength);
    const standW = Math.max(550, pNum.standWidth);
    const engMass = Math.max(80, pNum.engineMassKg);
    const crankH = Math.max(450, pNum.crankHeight);
    const blipTorque = Math.max(100, pNum.peakTorqueNm);

    const cgHeightMm = crankH + 140;
    const standMassKg = Number(((standL * 2 + standW * 3 + 2200) / 1000 * 6.8 + 18).toFixed(1));
    const totalMassKg = engMass + standMassKg;
    const rightingMomentNm = totalMassKg * 9.81 * (standW / 2000) * 0.88;
    const rollStabilityFos = Number((rightingMomentNm / Math.max(50, blipTorque)).toFixed(2));
    const staticTipAngleDeg = Number(((Math.atan((standW * 0.5) / cgHeightMm) * 180) / Math.PI).toFixed(1));
    const castorLoadEachKg = Math.round((totalMassKg * 1.25) / 4);
    const railStressMpa = Number((((engMass * 9.81 * (standL * 0.25)) / 42000)).toFixed(1));

    if (rollStabilityFos < 1.8) {
      warnings.push(
        `Throttle-blip roll stability (${rollStabilityFos}×) is narrow against ${blipTorque} Nm snap torque; widen castor track beyond ${fmtL(standW + 100, 0)} or bolt-anchor the front outriggers.`
      );
    }

    const rSummary: ExtendedMachineSummary = {
      toolId: 'engine-run-stand',
      title: 'Universal Engine Run-In & Test Stand',
      shortTitle: 'Engine Run Stand',
      subtitle: `${fmtM(engMass)} Engine · ${fmtL(standL, 0)} × ${fmtL(standW, 0)} Track · Roll FOS ${rollStabilityFos}×`,
      viewportTitle: `Universal Engine Run-In Stand (${fmtM(engMass)} · Track ${fmtL(standW, 0)})`,
      viewportSubMeta: `· Blip Roll FOS ${rollStabilityFos}× · Tip ∠ ${staticTipAngleDeg}° · ${fmtM(castorLoadEachKg)}/Castor`,
      exportSummary: `${fmtL(standL, 0)} × ${fmtL(standW, 0)} · ${fmtM(engMass)} · Roll FOS ${rollStabilityFos}×`,
      slug: `engine-run-stand-${Math.round(engMass)}kg`,
      diagramTitle: 'UNIVERSAL ENGINE RUN-IN & TEST STAND — SLIDING MOUNTS & RADIATOR CRADLE',
      diagramSubtitle: 'Side Elevation: Sliding Mount Towers, Front Radiator Cradle & Rear Control Mast (left) · Front View: Track Stability & CG Envelope (right)',
      specCardTitle: 'Throttle-Blip Roll Stability, Rail Stress & Castor Load Audit',
      shopNote: 'Always lock all 4 swivel/brake castors AND engage rubber isolation bobbins under the engine mounts—never rev a high-torque V8 on unlocked wheels or un-braced narrow stands.',
      kpis: [
        { label: 'Blip Roll Stability', value: `${rollStabilityFos}×`, subtext: `Vs ${blipTorque} Nm snap torque`, accent: rollStabilityFos >= 2.0 ? 'emerald' : 'amber' },
        { label: 'Static Tip Angle', value: `${staticTipAngleDeg}°`, subtext: `CG H ~${fmtL(cgHeightMm, 0)}`, accent: staticTipAngleDeg >= 28 ? 'emerald' : 'amber' },
        { label: 'Castor Load Each', value: fmtM(castorLoadEachKg), subtext: `Use ≥ ${fmtM(castorLoadEachKg * 2)} rated locks`, accent: 'blue' },
        { label: 'Stand Steel Mass', value: fmtM(standMassKg), subtext: `60×60×4 RHS · ${railStressMpa} MPa`, accent: 'slate' },
      ],
      specs: [
        { label: 'Main Rolling Chassis', value: `60×60×4 mm RHS Perimeter (${fmtL(standL, 0)} L × ${fmtL(standW, 0)} W)`, highlight: 'blue' },
        { label: 'Sliding Motor-Mount Towers (×4)', value: `70×70×4 Outer Clamping Sleeves + Poly Bobbins (Fits ${engineClass.replace(/-/g, ' ')})`, highlight: 'emerald' },
        { label: 'Front Radiator & Fan Cradle', value: `Removable 30×30 RHS Hoop w/ Rubber Isolators & Overflow Catch Bracket` },
        { label: 'Rear Control & Gauge Mast', value: `Oil Pressure, Coolant Temp, Tach, Ignition Toggle, Starter Push & Kill Switch` },
        { label: 'Battery & Fuel Cell Tray', value: `Low-Mounted Battery Box + Isolated 5 L Gravity/EFI Test Fuel Tank Tray` },
        { label: 'Castors & Floor Locks', value: `4× Ø125 mm Polyurethane Total-Lock Swivel Castors (Rated ≥ ${fmtM(castorLoadEachKg * 2)} ea)` },
      ],
      metrics: { standL, standW, engMass, crankH, blipTorque, rollStabilityFos, staticTipAngleDeg, standMassKg, engineClass },
    };

    const rBom: ToolBillItem[] = [
      { itemNo: 1, partName: 'Twin Main Frame Rails & 3× Cross-Members', qty: 1, material: '60×60×4 mm Structural RHS', rawStockSize: `${fmtL(standL * 2 + standW * 3, 0)} Total Cut`, finishedSize: `${fmtL(standL, 0)} × ${fmtL(standW, 0)} Flat Welded Base`, toleranceSpec: 'Square within 1.5 mm', notes: 'Leave open inner channels so mount towers slide full length' },
      { itemNo: 2, partName: '4× Sliding Engine & Bellhousing Mount Towers', qty: 4, material: '70×70×4 RHS Sleeves + 50×50 Arms', rawStockSize: '4× 160 mm Sleeves + 4× 320 mm Uprights', finishedSize: '3-axis adjustable (fore/aft, width, height) w/ M12 pinch bolts', toleranceSpec: 'Positive lock under vibration', notes: 'Fit polyurethane chassis bushes to damp high-RPM buzz' },
      { itemNo: 3, partName: 'Front Radiator Hoop & Electric Fan Shroud Frame', qty: 1, material: '30×30×3 mm RHS', rawStockSize: '650 × 520 mm Removable Frame', finishedSize: 'Drops into front twin sockets for easy engine hoisting', toleranceSpec: 'Clearance for crank fan/pulley', notes: 'Wire thermostatic fan switch through 40A relay' },
      { itemNo: 4, partName: 'Rear Instrument Panel & Master Kill-Switch Mast', qty: 1, material: '40×40×3 RHS + 2 mm Alloy Dash Plate', rawStockSize: '950 mm Mast + 360×180 mm Panel', finishedSize: 'Mechanical oil pressure, water temp, voltmeter, FIA kill switch', toleranceSpec: 'Clear of flywheel / bellhousing', notes: 'Keep fuel cell on opposite side from exhaust headers!' },
      { itemNo: 5, partName: '4× Total-Lock Castors, Battery Tray & Drip Pan', qty: 1, material: 'Ø125 mm Heavy Poly Castors + 1.5 mm Tray', rawStockSize: `4× ${fmtM(Math.max(150, castorLoadEachKg * 2))} Castors + Folded Pan`, finishedSize: 'Removable galvanized oil drip pan underneath sump', toleranceSpec: 'Brake locks both wheel & swivel', notes: 'Add bolt-down stabilizer feet if breaking in high-HP big blocks' },
    ];

    const rOps: MachiningStepSpec[] = [
      { opNumber: 'OP 10', operation: 'Cut & Miter 60×60×4 RHS Base Frame & Weld Castor Pads', machine: 'Band Saw + MIG Welder', workholding: 'Welding table', datumAndTolerance: 'All 4 castor pads coplanar', instruction: 'Weld 8 mm castor mounting plates with gussets at outer corners for maximum track stability.' },
      { opNumber: 'OP 20', operation: 'Fabricate 4× Sliding Mount Sleeves & Adjustable Motor Arms', machine: 'MIG Welder + Drill Press', workholding: 'Test-fit on 60×60 rail', datumAndTolerance: 'Smooth slide, zero rock when clamped', instruction: 'Weld M12 nuts onto sleeve sides for dual pinch bolts and add slotted engine-mount ears.' },
      { opNumber: 'OP 30', operation: 'Build Removable Radiator Cradle, Battery Tray & Gauge Mast', machine: 'MIG / TIG + Hole Saws', workholding: 'Bench vise', datumAndTolerance: 'Radiator frame lifts out cleanly', instruction: 'Position battery low between the rails to lower CG and route heavy 35 mm² starter cable cleanly.' },
      { opNumber: 'OP 40', operation: 'Pre-Run Safety Check: Oil Prime, Kill Switch & Castor Lock', machine: 'Assembly Bench', workholding: 'Locked floor castors', datumAndTolerance: 'Zero fuel/oil leaks; immediate kill', instruction: 'Verify master kill switch cuts ignition AND electric fuel pump before first crank.' },
    ];

    return makeBaseResult(
      'engine-run-stand',
      rSummary,
      rBom,
      rOps,
      warnings,
      standMassKg,
      STANDARD_STRUCTURAL_HT,
      `Roll FOS ${rollStabilityFos}×`,
      `Tip ∠ ${staticTipAngleDeg}°`,
      Number(((engMass * 9.81) / 1000).toFixed(1))
    );
  }

  // =========================================================================
  // 17. UNIVERSAL VEHICLE BODYSHELL ROTISSERIE (MK2 ESCORT BASELINE + GENERIC)
  // =========================================================================
  if (toolId === 'vehicle-rotisserie') {
    const balanceDrive = pStr.balanceDrive ?? 'manual-pin-jack';
    const bodyL = Math.max(2400, pNum.bodyLength);
    const bodyW = Math.max(1200, pNum.bodyWidth);
    const bodyH = Math.max(820, pNum.bodyHeight);
    const shellMass = Math.max(120, pNum.shellMassKg);
    const cgH = Math.max(200, Math.min(bodyH * 0.75, pNum.cgHeightAboveRails));
    const mountSpan = Math.max(500, pNum.mountWidthSpan);

    // Exact 360° bodyshell swing radius from balanced CG axis
    const lowerCornerR = Math.hypot(bodyW * 0.5, cgH);
    const upperCornerR = Math.hypot(bodyW * 0.5, bodyH - cgH);
    const maxSwingR = Math.round(Math.max(lowerCornerR, upperCornerR));
    const floorClearanceMm = 115;
    const pivotHeightMm = Math.round(maxSwingR + floorClearanceMm);
    const mastHeightMm = Math.round(pivotHeightMm + 120);
    const standTrackW = Math.max(1060, Math.round(bodyW * 0.76));
    const outriggerFootLen = 1040;
    const tieBeamMinMm = Math.max(2400, Math.round(bodyL - 400));
    const tieBeamMaxMm = Math.round(bodyL + 1100);

    // Cantilever pivot spindle sizing (auto-steps up for heavy shells)
    const spindleOD = shellMass > 450 ? 63.5 : 50.8;
    const spindleWall = shellMass > 450 ? 6.3 : 5.0;
    const spindleID = spindleOD - 2 * spindleWall;
    const overhangMm = 340;
    const endLoadN = (shellMass * 9.81 * 0.5) * 1.35;
    const pivotMomentNmm = endLoadN * overhangMm;
    const zSpindle = (Math.PI * (Math.pow(spindleOD, 4) - Math.pow(spindleID, 4))) / (32 * spindleOD);
    const pivotStressMpa = pivotMomentNmm / zSpindle;
    const pivotFos = Number((355 / Math.max(1, pivotStressMpa)).toFixed(2));

    const cgDropArmRangeMm = Math.max(460, Math.round(cgH + 140));
    const imbalancePer50mmNm = Math.round(shellMass * 9.81 * 0.05);
    const totalMachineMassKg = Number((108 + (standTrackW / 1000) * 18 + (bodyL / 1000) * 12).toFixed(1));
    const castorLoadEachKg = Math.round((shellMass + totalMachineMassKg) / 6);

    if (pivotFos < 2.2) {
      warnings.push(
        `Pivot spindle bending FOS (${pivotFos}×) under ${fmtM(shellMass)} shell load is tight; use solid Ø${fmtL(spindleOD, 1)} 4140 bar or step up outer sleeve to 76.2×6.3 DOM.`
      );
    }
    if (standTrackW < maxSwingR * 0.95) {
      warnings.push(
        `Widen outrigger H-bases to ≥ ${fmtL(maxSwingR * 1.02, 0)} so side tipping stability stays wide when a caged or asymmetric shell swings past 90°.`
      );
    }

    const vSummary: ExtendedMachineSummary = {
      toolId: 'vehicle-rotisserie',
      title: 'Universal Vehicle Bodyshell Rotisserie',
      shortTitle: 'Vehicle Rotisserie',
      subtitle: `${fmtL(bodyL, 0)} × ${fmtL(bodyW, 0)} Body · ${fmtM(shellMass)} · Swing Ø${fmtL(maxSwingR * 2, 0)}`,
      viewportTitle: `Vehicle Bodyshell Rotisserie (${fmtL(bodyL, 0)} × ${fmtL(bodyW, 0)} · ${fmtM(shellMass)})`,
      viewportSubMeta: `· Pivot H ${fmtL(pivotHeightMm, 0)} · Swing R${fmtL(maxSwingR, 0)} · Spindle Ø${fmtL(spindleOD, 1)} (FOS ${pivotFos}×)`,
      exportSummary: `${fmtL(bodyL, 0)}×${fmtL(bodyW, 0)} · ${fmtM(shellMass)} · Pivot H ${fmtL(pivotHeightMm, 0)}`,
      slug: `vehicle-rotisserie-${Math.round(bodyL)}mm-${Math.round(shellMass)}kg`,
      diagramTitle: 'UNIVERSAL VEHICLE ROTISSERIE — MK2 ESCORT BASELINE & SCALABLE CHASSIS SPIT',
      diagramSubtitle: 'Side Elevation: Twin Hydraulic Lift Stands, Telescoping Tie-Spine & CG Drop-Arms (left) · End View: 360° Roof/Sill Swing Circle & H-Base (right)',
      specCardTitle: '360° Swing Clearance, CG Balance Screw & Pivot Spindle Audit',
      shopNote:
        'Set the vertical CG balance screw to match Shell CG Height (~380 mm above rails on an Escort MK2 bare shell) BEFORE pulling the index pin—a properly balanced bodyshell rotates effortlessly with one hand.',
      kpis: [
        { label: 'Min 360° Pivot Height', value: fmtL(pivotHeightMm, 0), subtext: `Swing R${fmtL(maxSwingR, 0)} + ${fmtL(floorClearanceMm, 0)} floor clear`, accent: 'blue' },
        { label: 'Pivot Spindle FOS', value: `${pivotFos}×`, subtext: `Ø${fmtL(spindleOD, 1)}×${spindleWall} DOM · ${(endLoadN / 1000).toFixed(1)} kN/end`, accent: pivotFos >= 2.2 ? 'emerald' : 'amber' },
        { label: 'CG Screw & Imbalance', value: `${fmtL(cgDropArmRangeMm, 0)} Travel`, subtext: `${imbalancePer50mmNm} Nm per 50 mm CG miss`, accent: 'slate' },
        { label: 'Outrigger & Tie Span', value: `${fmtL(standTrackW, 0)} W`, subtext: `Tie ${fmtL(tieBeamMinMm, 0)}–${fmtL(tieBeamMaxMm, 0)} · ${fmtM(castorLoadEachKg)}/castor`, accent: 'emerald' },
      ],
      specs: [
        { label: 'Target Bodyshell Envelope', value: `${fmtL(bodyL, 0)} L × ${fmtL(bodyW, 0)} W × ${fmtL(bodyH, 0)} H (${fmtM(shellMass)})`, highlight: 'blue' },
        { label: 'Telescoping Main Tie-Beam', value: `60×60×4 & 50×50×4 mm RHS (${fmtL(tieBeamMinMm, 0)}–${fmtL(tieBeamMaxMm, 0)} Adjustable)` },
        { label: 'Lift Masts & Hydraulic Jacks', value: `80×80×5 Outer + 70×70×5 Slider · 2× 3T/8T Long-Ram Jacks` },
        { label: 'Pivot & Indexing Mechanism', value: balanceDrive === 'worm-gear-crank' ? `Ø${fmtL(spindleOD, 1)} Spindle + 40:1 Self-Locking Worm Crank` : `Ø${fmtL(spindleOD, 1)} Heavy DOM Spindle + 12-Hole 30° Lock Pin`, highlight: 'emerald' },
        { label: 'CG Balance & Mount Crossbar', value: `50×50×4 Drop-Arm + M20 Acme Screw · ${fmtL(mountSpan, 0)} Universal Rail Brackets` },
        { label: 'Rolling Base Outriggers', value: `2× ${fmtL(standTrackW, 0)} × ${fmtL(outriggerFootLen, 0)} H-Bases + 6× Ø125 mm Total-Lock Castors` },
      ],
      metrics: {
        balanceDrive,
        bodyL,
        bodyW,
        bodyH,
        shellMass,
        cgH,
        mountSpan,
        maxSwingR,
        pivotHeightMm,
        mastHeightMm,
        standTrackW,
        spindleOD,
        pivotFos,
        cgDropArmRangeMm,
        totalMachineMassKg,
      },
    };

    const vBom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName: 'Front & Rear Rolling H-Base Stands + 6× Total-Lock Castors',
        qty: 2,
        material: '70×70×4 mm RHS + 8 mm Gussets + Ø125 mm Poly Castors',
        rawStockSize: `2× ${fmtL(standTrackW, 0)} Crossbars + 4× ${fmtL(outriggerFootLen, 0)} Legs`,
        finishedSize: `Wide ${fmtL(standTrackW, 0)} stable stance · ${fmtM(castorLoadEachKg)}/castor static`,
        toleranceSpec: 'Coplanar castor pads · Locking swivel + wheel brakes',
        notes: 'Use 6× Ø125 mm phenolic/polyurethane castors so one person rolls the shell cleanly',
      },
      {
        itemNo: 2,
        partName: 'Telescoping Vertical Masts & 2× Long-Ram Hydraulic Jacks',
        qty: 2,
        material: '80×80×5 + 70×70×5 RHS + 2× 3T/8T Long-Ram Jacks',
        rawStockSize: `2× ${fmtL(mastHeightMm - 200, 0)} Outer + ${fmtL(mastHeightMm - 250, 0)} Inner + Safety Pins`,
        finishedSize: `Lifts pivot axis up to ${fmtL(pivotHeightMm + 100, 0)} with Ø16 mm safety lock pins`,
        toleranceSpec: 'Drill safety pin holes every 50 mm—never rely solely on jack seals',
        notes: 'Bolt long-ram jacks to rear mast clevis tabs for smooth one-man height raising',
      },
      {
        itemNo: 3,
        partName: balanceDrive === 'worm-gear-crank' ? 'Heavy DOM Pivot Spindles + 40:1 Worm Gearbox Crank' : 'Heavy DOM Pivot Spindles + 12-Hole 30° Index Plates',
        qty: 2,
        material: `Ø${fmtL(spindleOD, 1)}×${spindleWall} CDS/DOM Tube + 10 mm Index Discs`,
        rawStockSize: `2× 480 mm Spindles + Outer Sleeve Housings + Ø260 mm Discs`,
        finishedSize: `FOS ${pivotFos}× bending margin · Grease nipples on pivot sleeves`,
        toleranceSpec: 'Bronze or Delrin thrust rings between housing & plate',
        notes: '12-hole (30°) index plate lets you lock sills/floorpan at ideal TIG/MIG angles',
      },
      {
        itemNo: 4,
        partName: 'Vertical CG Balance Drop-Arms & M20 Acme Screws',
        qty: 2,
        material: '60×60×4 & 50×50×4 mm RHS + M20 Acme Leadscrews',
        rawStockSize: `2× ${fmtL(cgDropArmRangeMm, 0)} Slider Tubes + 2× M20 Screws`,
        finishedSize: `Centers rotation axis onto true shell CG (~${fmtL(cgH, 0)} above rails)`,
        toleranceSpec: 'Weld captured M20 nut block cleanly at top of slider',
        notes: 'Adjust equally front & rear until the shell stays balanced at 90° unpinned',
      },
      {
        itemNo: 5,
        partName: 'Universal Adjustable Bumper / Chassis-Rail Crossbars & Brackets',
        qty: 2,
        material: '50×50×4 RHS + 8 mm Laser-Cut Slotted Mounting Brackets',
        rawStockSize: `2× ${fmtL(mountSpan + 360, 0)} Crossbars + 4× 40×40 Slider Sleeves`,
        finishedSize: `Fits MK2 Escort bumper irons (${fmtL(760, 0)}–${fmtL(860, 0)}) up to ${fmtL(mountSpan + 250, 0)}`,
        toleranceSpec: 'Grade 8.8/10.9 M12 clamp bolts on all mount sliders',
        notes: 'Tie MK2 Escort front chassis rails & rear bumper/spring mounts rigidly with triangulated plates',
      },
      {
        itemNo: 6,
        partName: 'Center Telescoping Floor Tie-Spine (Anti-Splay Link)',
        qty: 1,
        material: '60×60×4 + 50×50×4 mm RHS',
        rawStockSize: `${fmtL(tieBeamMaxMm, 0)} Total Telescoping Sections`,
        finishedSize: `Locks front & rear stands from ${fmtL(tieBeamMinMm, 0)} to ${fmtL(tieBeamMaxMm, 0)}`,
        toleranceSpec: 'Ø14 mm hitch pins every 150 mm along inner bar',
        notes: 'Must stay pinned when jacking or rolling the shell to prevent stand splay',
      },
    ];

    const vOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'Fabricate Front & Rear Rolling H-Bases & Telescoping Tie-Spine',
        machine: 'Bandsaw + MIG Welder',
        workholding: 'Flat workshop floor / jig table',
        datumAndTolerance: `Track ${fmtL(standTrackW, 0)} × ${fmtL(outriggerFootLen, 0)} · Square ±2 mm`,
        instruction: `Weld both H-bases with gusseted castor pads and weld receiver sockets for the ${fmtL(tieBeamMinMm, 0)}–${fmtL(tieBeamMaxMm, 0)} telescoping center tie-beam.`,
      },
      {
        opNumber: 'OP 20',
        operation: 'Build Telescoping Lift Masts, Safety Pin Holes & Hydraulic Jack Tabs',
        machine: 'Drill Press / Mag Drill + Welder',
        workholding: 'Square to H-base with 10 mm corner gussets',
        datumAndTolerance: `Plumb within 0.2° · Ø16 mm lock pins every 50 mm`,
        instruction: `Drill matching safety pin holes along both ${fmtL(mastHeightMm - 200, 0)} masts, weld 10 mm diagonal mast braces, and mount the 3T/8T long-ram jack clevises.`,
      },
      {
        opNumber: 'OP 30',
        operation: 'Turn Pivot Spindles, Weld Index Discs & Assemble CG Drop-Arms',
        machine: 'Lathe / Drill Press + Index Divider',
        workholding: 'V-blocks on welding bench',
        datumAndTolerance: `Pivot axes coaxial · 12-hole 30° index pattern`,
        instruction: `Fit the Ø${fmtL(spindleOD, 1)} DOM spindles inside greased outer sleeves, weld the 30° index plates, and assemble the M20 Acme CG balance sliders.`,
      },
      {
        opNumber: 'OP 40',
        operation: 'Mount MK2 Escort / Target Shell, Balance CG & Verify Swing Clearance',
        machine: 'Assembly Bay',
        workholding: 'Chocked castors + safety pins engaged',
        datumAndTolerance: `≥ ${fmtL(floorClearanceMm, 0)} roof-to-floor clearance @ 180°`,
        instruction: `Bolt the front & rear adjustable arms to the chassis rails/bumper irons, jack evenly to ${fmtL(pivotHeightMm, 0)}, insert safety pins, and crank the CG screws until the shell balances neutrally.`,
      },
    ];

    return makeBaseResult(
      'vehicle-rotisserie',
      vSummary,
      vBom,
      vOps,
      warnings,
      totalMachineMassKg,
      STANDARD_STRUCTURAL_HT,
      `Pivot H ${fmtL(pivotHeightMm, 0)} (Clear +${fmtL(floorClearanceMm, 0)})`,
      `Ø${fmtL(spindleOD, 1)} DOM · FOS ${pivotFos}×`,
      Number((shellMass * 9.81 / 1000).toFixed(1))
    );
  }

  // =========================================================================
  // 19. DIY BENCHTOP MINI LATHE (DRILL / DREMEL / SALVAGED DC MOTOR)
  // =========================================================================
  if (toolId === 'mini-lathe') {
    const drive = pStr.headstockDrive ?? 'corded-drill-43mm';
    const ways = pStr.bedWayStyle ?? 'twin-sbr-rails';
    const swingMm = Math.max(70, pNum.swingOverBed);
    const centersMm = Math.max(140, pNum.betweenCenters);
    const chuckDia = Math.max(30, Math.min(swingMm * 0.85, pNum.chuckDia));
    const leadPitchMm = Math.max(1.0, pNum.leadscrewPitch);
    const rpm = Math.max(200, pNum.spindleRpm);

    const centerH = Number((swingMm * 0.5).toFixed(1));
    const swingOverCrossSlide = Number((swingMm * 0.58).toFixed(1));
    const headstockLen = drive === 'rotary-dremel-micro' ? 115 : drive === 'treadmill-dc-belt' ? 175 : 155;
    const tailstockLen = drive === 'rotary-dremel-micro' ? 75 : 110;
    const bedLengthMm = Math.round(centersMm + headstockLen + tailstockLen);
    const bedWidthMm = Math.round(Math.max(95, swingMm * 0.82));
    const spindleShaftDia = drive === 'rotary-dremel-micro' ? 12 : drive === 'treadmill-dc-belt' ? 25 : 20;
    const clampBoreDia = drive === 'rotary-dremel-micro' ? 19.0 : drive === 'corded-drill-43mm' ? 43.0 : 0;
    const dialGradMm = Number((leadPitchMm / 20).toFixed(3));
    const refWorkDia = drive === 'rotary-dremel-micro' ? 12 : 25;
    const surfaceSpeedMMin = Number(((Math.PI * refWorkDia * rpm) / 1000).toFixed(1));
    const cuttingLoadN = drive === 'rotary-dremel-micro' ? 65 : drive === 'treadmill-dc-belt' ? 320 : 210;
    const bedI = ways === 'angle-iron-skate' ? 320000 : ways === 'ground-shaft-bush' ? 480000 : 860000;
    const bedDeflMm = Number(((cuttingLoadN * Math.pow(centersMm, 3)) / (48 * 205000 * bedI)).toFixed(3));
    const estCostLow = drive === 'rotary-dremel-micro' ? 45 : ways === 'angle-iron-skate' ? 55 : drive === 'treadmill-dc-belt' ? 120 : 85;
    const estCostHigh = drive === 'rotary-dremel-micro' ? 90 : ways === 'angle-iron-skate' ? 95 : drive === 'treadmill-dc-belt' ? 210 : 150;
    const massKg = Number(
      (
        (drive === 'rotary-dremel-micro' ? 6.5 : 14.5) +
        (bedLengthMm / 550) * (ways === 'twin-sbr-rails' ? 12 : 7.5) +
        (chuckDia / 80) * 2.2
      ).toFixed(1)
    );

    const driveLabel =
      drive === 'rotary-dremel-micro'
        ? 'Dremel / Rotary Tool (Ø19 mm)'
        : drive === 'treadmill-dc-belt'
          ? 'Salvaged DC Motor + 3-Step Belt'
          : '43 mm Corded Drill + Pillow-Block Spindle';
    const waysLabel =
      ways === 'angle-iron-skate'
        ? '40×40 Angle Iron + 608 Skate Bearings'
        : ways === 'ground-shaft-bush'
          ? 'Twin Ø20 Chrome Shafts + LM20UU'
          : 'Twin SBR16 Supported Linear Rails';

    if (drive === 'corded-drill-43mm') {
      warnings.push(
        'Do NOT mount the workpiece directly in the power drill chuck for metal turning — couple the drill shaft via a flexible spider/hose coupler to an independent twin-6204 pillow-block spindle so radial cutting loads never destroy the drill bearings.'
      );
    } else if (drive === 'rotary-dremel-micro') {
      warnings.push(
        'Dremel / rotary tools spin at high RPM with low low-speed torque — use a speed dial or external PWM/SCR controller, keep stock ≤ Ø15 mm (brass, Delrin, hardwood, light aluminum), and take fine ≤ 0.15 mm finishing passes.'
      );
    }
    if (surfaceSpeedMMin > 75 && drive !== 'rotary-dremel-micro') {
      warnings.push(
        `Surface speed on Ø${refWorkDia} mm stock is ${surfaceSpeedMMin} m/min (${rpm} RPM) — great for brass, 6061 aluminum & Delrin, but drop below 650 RPM (~50 m/min) or add a 2:1 pulley stage before turning mild steel.`
      );
    }
    if (chuckDia > swingMm * 0.72) {
      warnings.push(
        `Chuck OD (Ø${fmtL(chuckDia, 0)}) is large for ${fmtL(swingMm, 0)} swing; verify chuck jaws clear the carriage saddle when fully extended.`
      );
    }
    if (ways === 'angle-iron-skate') {
      warnings.push(
        'Preload the 608ZZ skate bearings against the 40×40 angle-iron ways using eccentric M8 bolts/slots and keep depths of cut light (≤ 0.25 mm in aluminum/brass) to avoid chatter.'
      );
    }

    const lSummary: ExtendedMachineSummary = {
      toolId: 'mini-lathe',
      title: 'DIY Benchtop Mini Lathe (Budget Off-the-Shelf Build)',
      shortTitle: 'DIY Mini Lathe',
      subtitle: `${fmtL(swingMm, 0)}×${fmtL(centersMm, 0)} · ${driveLabel} · Est. £${estCostLow}–£${estCostHigh}`,
      viewportTitle: `DIY Benchtop Mini Lathe (${fmtL(swingMm, 0)} Swing × ${fmtL(centersMm, 0)} Centers)`,
      viewportSubMeta: `· ${driveLabel} · ${waysLabel} · Chuck Ø${fmtL(chuckDia, 0)}`,
      exportSummary: `${fmtL(swingMm, 0)}×${fmtL(centersMm, 0)} · ${driveLabel} · Pitch ${fmtL(leadPitchMm, 2)}`,
      slug: `diy-mini-lathe-${Math.round(swingMm)}x${Math.round(centersMm)}`,
      diagramTitle: 'DIY BENCHTOP MINI LATHE — COMMON HARDWARE HEADSTOCK, WAYS & COMPOUND CARRIAGE',
      diagramSubtitle: 'Front Elevation: Coupled Powerhead, Twin-Bearing Spindle, Ways, Carriage & Live Tailstock (left) · End Section: Center Height & Slide Alignment (right)',
      specCardTitle: 'Spindle Isolation, Surface Speed, Leadscrew Dial & Cost Audit',
      shopNote:
        'Pack the hollow 100×50 PFC/RHS bed with dry sharp sand or epoxy-gravel mix before bolting down the rails — tripling bed mass eliminates chatter on light aluminum and brass cuts without needing cast iron.',
      kpis: [
        { label: 'Swing × Between Centers', value: `${fmtL(swingMm, 0)} × ${fmtL(centersMm, 0)}`, subtext: `Center H ${fmtL(centerH, 1)} · Cross-slide ${fmtL(swingOverCrossSlide, 0)}`, accent: 'blue' },
        { label: 'Surface Speed (Ø' + refWorkDia + ' mm)', value: `${surfaceSpeedMMin} m/min`, subtext: `${rpm} RPM · ${surfaceSpeedMMin <= 55 ? 'Steel/Alu/Brass OK' : 'Best for Alu/Brass/Plastic'}`, accent: surfaceSpeedMMin <= 75 ? 'emerald' : 'amber' },
        { label: 'Handwheel Dial Resolution', value: `${fmtL(dialGradMm, 3)}/div`, subtext: `20-div dial on ${fmtL(leadPitchMm, 2)} pitch rod`, accent: 'slate' },
        { label: 'Est. Parts Budget & Mass', value: `£${estCostLow}–£${estCostHigh}`, subtext: `~${fmtM(massKg)} · Bed defl ${fmtL(bedDeflMm, 3)}`, accent: 'emerald' },
      ],
      specs: [
        { label: 'Headstock Power Unit', value: driveLabel, highlight: 'blue' },
        { label: 'Isolated Spindle & Chuck', value: `Ø${fmtL(spindleShaftDia, 0)} Ground Shaft in 2× ${spindleShaftDia >= 20 ? 'UCP204 / 6204' : '6001ZZ'} Bearings + Ø${fmtL(chuckDia, 0)} ${chuckDia <= 40 ? 'ER11/B12' : 'K11 3-Jaw'} Chuck`, highlight: 'emerald' },
        { label: 'Bed Ways & Carriage', value: `${waysLabel} on ${fmtL(bedLengthMm, 0)} × ${fmtL(bedWidthMm, 0)} Welded/Bolted Steel Channel` },
        { label: 'Z & X Feed Leadscrews', value: `Standard M10/M12 (${fmtL(leadPitchMm, 2)} pitch) or Tr12×2 Rod + Split Brass/Delrin Anti-Backlash Nut` },
        { label: 'Toolpost & Bit Size', value: `DIY Bolted QCTP / 4-Way Block for ${drive === 'rotary-dremel-micro' ? '6 mm' : '8–10 mm'} HSS or CCMT06 Inserts` },
        { label: 'DIY Live Tailstock', value: `M12 Quill + Pressed 608ZZ Bearing + Ground 60° Conical Bolt Center (Shimmed to ${fmtL(centerH, 1)})` },
      ],
      metrics: {
        headstockDrive: drive,
        bedWayStyle: ways,
        swingMm,
        centersMm,
        centerH,
        chuckDia,
        leadPitchMm,
        rpm,
        bedLengthMm,
        bedWidthMm,
        spindleShaftDia,
        clampBoreDia,
        bedDeflMm,
        massKg,
      },
    };

    const lBom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName: 'Heavy Channel / RHS Lathe Bed + End Feet (Sand/Epoxy-Granite Damped)',
        qty: 1,
        material: '100×50×5 mm Steel PFC Channel or 80×40 RHS + 8 mm Base Plate',
        rawStockSize: `${fmtL(bedLengthMm, 0)} × ${fmtL(bedWidthMm, 0)} Overall`,
        finishedSize: `Shimmed flat ≤ 0.1 mm along rail lands; bolt-down tabs`,
        toleranceSpec: 'Rail mounting faces coplanar within 0.1 mm',
        notes: 'Filling the channel underside with concrete/epoxy-sand deadens vibration dramatically',
      },
      {
        itemNo: 2,
        partName:
          ways === 'angle-iron-skate'
            ? '40×40×5 mm Angle-Iron Ways + 12× 608ZZ Skate Bearings'
            : ways === 'ground-shaft-bush'
              ? 'Twin Ø20 mm Hard-Chrome Shafts + 4× SK20 Supports + 4× LM20UU Blocks'
              : 'Twin SBR16 Supported Linear Rails + 4× SBR16UU Bearing Blocks',
        qty: 1,
        material: 'Off-the-Shelf Linear Motion / Hardware Parts',
        rawStockSize: `2× ${fmtL(bedLengthMm - 80, 0)} Long Ways`,
        finishedSize: 'Zero-play carriage travel over full length between centers',
        toleranceSpec: 'Parallel within 0.05 mm over bed length',
        notes: 'SBR16 rails (~£30/pair) bolt straight down with M5/M6 screws — no scraping needed',
      },
      {
        itemNo: 3,
        partName:
          drive === 'rotary-dremel-micro'
            ? 'Split Ø19 mm Dremel / Rotary Tool Clamp + Aux ER11 Bearing Nose'
            : drive === 'treadmill-dc-belt'
              ? 'Salvaged DC Motor + PWM Speed Controller + 3-Step V-Belt Pulleys'
              : 'Split Ø43 mm Euro-Neck Drill Collar + Flexible Spider Coupling',
        qty: 1,
        material: '12 mm Aluminum/Steel Clamp Plate + Cheap Jaw/Hose Coupler',
        rawStockSize:
          clampBoreDia > 0
            ? `110 × 90 × 16 mm Plate (Bore Ø${clampBoreDia.toFixed(1)} mm Split)`
            : 'Motor Mount Plate + 3-Step Pulleys + A-Section Belt',
        finishedSize: 'Isolates power tool bearings from axial & radial turning thrust',
        toleranceSpec: 'Coaxial with spindle tail ±0.2 mm (absorbed by spider coupler)',
        notes: 'Works with any standard corded drill (Bosch/Makita/DeWalt/generic 43 mm Euro collar)',
      },
      {
        itemNo: 4,
        partName: `Independent Twin-Bearing Spindle + Ø${fmtL(chuckDia, 0)} Chuck`,
        qty: 1,
        material: `2× ${spindleShaftDia >= 20 ? 'UCP204 / 6204-2RS' : '6001-2RS'} Bearings + Ø${spindleShaftDia} Ground Bar + K11/B16 Chuck`,
        rawStockSize: `Ø${spindleShaftDia} × 165 mm Shaft + Adapter Backplate`,
        finishedSize: `Center height ${fmtL(centerH, 1)} above bed · Locking collar for thrust preload`,
        toleranceSpec: 'Spindle nose runout ≤ 0.04 mm (skim backplate in place once running!)',
        notes: 'Pro trick: face & turn the chuck register spigot USING the lathe itself once the spindle spins',
      },
      {
        itemNo: 5,
        partName: 'Carriage Saddle, Cross-Slide, Leadscrews & Bolted Toolpost',
        qty: 1,
        material: '10 mm Steel/Alu Plates + MGN12/Cross-Slide Vise + M12 Threaded Rod + Brass Nuts',
        rawStockSize: `Saddle ${fmtL(bedWidthMm + 25, 0)} × 130 × 10 mm + 8–10 mm HSS Tool Holder`,
        finishedSize: `Cross travel ${fmtL(swingMm * 0.55, 0)} · Z leadscrew pitch ${fmtL(leadPitchMm, 2)}`,
        toleranceSpec: 'Tool bit tip set dead on spindle center height using thin feeler shims',
        notes: 'A cheap £25 cross-slide vise top bolted onto the Z-saddle makes an instant zero-machining cross-slide!',
      },
      {
        itemNo: 6,
        partName: 'DIY Sliding Tailstock with 608ZZ Bearing Live Center',
        qty: 1,
        material: '50×50 RHS + M12 Threaded Quill + 2× 608ZZ Bearings + Ground M10 60° Bolt',
        rawStockSize: `Height ${fmtL(centerH, 1)} · 45 mm Quill Stroke`,
        finishedSize: 'Cam-lock or T-bolt bed clamp + lateral alignment set screws',
        toleranceSpec: 'Live center point coaxial with headstock within ±0.1 mm',
        notes: 'Turn/grind the 60° cone tip while spinning the bolt in the headstock chuck first!',
      },
    ];

    const lOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'Prepare Bed Channel, Fill with Sand/Epoxy & Bolt Parallel Ways',
        machine: 'Angle Grinder + Drill Press / Hand Drill',
        workholding: 'Flat bench or thick MDF/glass reference surface',
        datumAndTolerance: 'Way parallelism ≤ 0.08 mm over full length',
        instruction: `Cut the ${fmtL(bedLengthMm, 0)} steel bed channel, mount the ${waysLabel}, and dial-indicate or feeler-gauge both rails dead parallel before locking bolts.`,
      },
      {
        opNumber: 'OP 20',
        operation: 'Mount Twin Pillow-Block Spindle & Split Powerhead Clamp',
        machine: 'Drill Press + Tap Set + Hole Saw',
        workholding: 'Shim bearing pedestals to match exact center height',
        datumAndTolerance: `Spindle axis parallel to ways within 0.05 mm over 150 mm`,
        instruction: `Bolt the two spindle bearing blocks down first, connect the ${driveLabel} through a flexible spider coupler, and test-spin under no load for smooth vibration-free running.`,
      },
      {
        opNumber: 'OP 30',
        operation: 'Build Z-Carriage, Bolt Cross-Slide & Skim-True Chuck Backplate',
        machine: 'This Lathe (Self-Truing!) + Hand Tools',
        workholding: 'HSS toolbit clamped in toolpost at center height',
        datumAndTolerance: 'Chuck register runout ≤ 0.03 mm TIR',
        instruction: 'Install the carriage, leadscrew, and cross-slide, then take a 0.1 mm truing pass across the chuck adapter face using the lathe itself before bolting on the 3-jaw chuck.',
      },
      {
        opNumber: 'OP 40',
        operation: 'Align DIY Live Tailstock & Run Two-Collar Test Bar',
        machine: 'Assembly Bench + Caliper / Micrometer',
        workholding: 'Test bar of Ø20 mm aluminum gripped in chuck',
        datumAndTolerance: 'Taper < 0.05 mm over 100 mm test cut',
        instruction: 'Take a light skim cut across a protruding aluminum rod, shim the headstock/tailstock until front and rear diameters match, and mark your 20-division handwheel dials.',
      },
    ];

    return makeBaseResult(
      'mini-lathe',
      lSummary,
      lBom,
      lOps,
      warnings,
      massKg,
      STANDARD_STRUCTURAL_HT,
      `Center H ${fmtL(centerH, 1)} · ${waysLabel}`,
      `${driveLabel} (${rpm} RPM)`,
      Number((cuttingLoadN / 1000).toFixed(2))
    );
  }

  // =========================================================================
  // 20. DIY BENCHTOP MINI MILLING MACHINE (ROUTER / DRILL / DREMEL / ER11)
  // =========================================================================
  if (toolId === 'mini-mill') {
    const spindle = pStr.spindleHead ?? 'palm-router-65mm';
    const tableArch = pStr.tableArchitecture ?? 'cross-vise-upgrade';
    const colSec = pStr.columnSection ?? '80x80-rhs-concrete';
    const xTrav = Math.max(90, pNum.xTravel);
    const yTrav = Math.max(55, pNum.yTravel);
    const zTrav = Math.max(65, pNum.zTravel);
    const cutterDia = Math.max(1.5, pNum.maxEndmillDia);

    const clampDiaMm =
      spindle === 'palm-router-65mm'
        ? 65.0
        : spindle === 'corded-drill-43mm'
          ? 43.0
          : spindle === 'dremel-rotary-19mm'
            ? 19.5
            : 52.0;
    const spindleRpmBand =
      spindle === 'palm-router-65mm'
        ? '10,000–30,000 RPM'
        : spindle === 'corded-drill-43mm'
          ? '400–2,500 RPM'
          : spindle === 'dremel-rotary-19mm'
            ? '8,000–32,000 RPM'
            : '3,000–12,000 RPM';
    const spindlePowerW =
      spindle === 'palm-router-65mm'
        ? 710
        : spindle === 'corded-drill-43mm'
          ? 750
          : spindle === 'dremel-rotary-19mm'
            ? 175
            : 500;
    const spindleLabel =
      spindle === 'palm-router-65mm'
        ? '65 mm Trim Router (710 W)'
        : spindle === 'corded-drill-43mm'
          ? '43 mm Drill + Aux ER16 Quill'
          : spindle === 'dremel-rotary-19mm'
            ? 'Dremel / Rotary Tool (Ø19.5 mm)'
            : '500 W ER11 Brushless Spindle (Ø52 mm)';
    const tableLabel =
      tableArch === 'cross-vise-upgrade'
        ? 'Bolt-On Cast Cross-Slide / BG-6300 XY Table'
        : tableArch === 'angle-skate-xy'
          ? 'Angle-Iron & 608 Skate Bearing XY Stage'
          : 'Twin SBR16 Supported Rail XY Table';
    const colLabel =
      colSec === '100x50-pfc-bolt'
        ? '100×50 Steel PFC Channel (Bolted Gussets)'
        : colSec === '2080-alu-extrusion'
          ? '40×80 V-Slot Aluminum Extrusion'
          : '80×80×5 mm Steel RHS (Sand/Concrete Filled)';

    const throatReachMm = Math.round(yTrav * 0.55 + 88);
    const colHeightMm = Math.round(zTrav + 275);
    const baseWidthMm = Math.round(xTrav + 150);
    const baseDepthMm = Math.round(throatReachMm + 210);
    const radialCutN =
      spindle === 'dremel-rotary-19mm'
        ? 45
        : spindle === 'palm-router-65mm'
          ? Math.round(75 + cutterDia * 14)
          : Math.round(110 + cutterDia * 20);
    // Column bending stiffness EI (N·mm²)
    const colEI =
      colSec === '2080-alu-extrusion'
        ? 69000 * 620000
        : colSec === '100x50-pfc-bolt'
          ? 205000 * 1450000
          : 205000 * 1680000 * 1.25; // RHS + concrete/sand core damping
    const colDeflMm = Number(
      (((radialCutN * Math.pow(colHeightMm * 0.68, 3)) / (3 * colEI)) +
        (radialCutN * throatReachMm * Math.pow(colHeightMm * 0.68, 2)) / (2 * colEI)).toFixed(3)
    );
    const recDocAluMm =
      spindle === 'dremel-rotary-19mm'
        ? 0.25
        : spindle === 'palm-router-65mm'
          ? 0.5
          : spindle === 'bldc-er11-500w'
            ? 0.8
            : 1.2;
    const estCostLow =
      spindle === 'dremel-rotary-19mm'
        ? 65
        : tableArch === 'angle-skate-xy'
          ? 75
          : tableArch === 'cross-vise-upgrade'
            ? 95
            : 135;
    const estCostHigh =
      spindle === 'dremel-rotary-19mm'
        ? 120
        : tableArch === 'angle-skate-xy'
          ? 135
          : tableArch === 'cross-vise-upgrade'
            ? 165
            : 230;
    const massKg = Number(
      (
        (colSec === '2080-alu-extrusion' ? 9.5 : 22.0) +
        (tableArch === 'cross-vise-upgrade' ? 8.5 : 10.5) +
        (xTrav / 200) * 4.5
      ).toFixed(1)
    );

    if (spindle === 'palm-router-65mm' || spindle === 'dremel-rotary-19mm') {
      warnings.push(
        `High-RPM powerhead (${spindleRpmBand}) is ideal for 6061 aluminum (use single-flute O-flute carbide + WD-40 mist & shallow ${recDocAluMm} mm DOC), brass, Delrin & wood — do NOT cut mild steel at >10,000 RPM or endmills will instantly burn.`
      );
    }
    if (spindle === 'corded-drill-43mm') {
      warnings.push(
        'Standard Jacobs taper drill chucks can vibrate loose under lateral milling forces! Fit a threaded/drawbar ER16 C20 collet extension supported in a lower twin-6204 auxiliary bearing collar bolted beneath the drill clamp.'
      );
    }
    if (colSec === '2080-alu-extrusion' && cutterDia > 4.0) {
      warnings.push(
        `Aluminum extrusion column flexes ${fmtL(colDeflMm, 3)} under Ø${fmtL(cutterDia, 1)} cutting load; add twin 6 mm steel rear gusset plates or switch to sand-filled 80×80 RHS for clean aluminum slotting.`
      );
    }
    if (tableArch === 'cross-vise-upgrade') {
      warnings.push(
        'Cheap BG-6300 / cast cross-slide tables ship with loose plastic/steel gibs — replace/lap the gib strip, add brass thrust washers on both leadscrews, and lock the unused axis gib screw during every milling pass.'
      );
    }

    const mSummary: ExtendedMachineSummary = {
      toolId: 'mini-mill',
      title: 'DIY Benchtop Mini Milling Machine (Common Power-Tool Head)',
      shortTitle: 'DIY Mini Mill',
      subtitle: `${fmtL(xTrav, 0)}×${fmtL(yTrav, 0)}×${fmtL(zTrav, 0)} Travel · ${spindleLabel} · Est. £${estCostLow}–£${estCostHigh}`,
      viewportTitle: `DIY Benchtop Mini Mill (${fmtL(xTrav, 0)}×${fmtL(yTrav, 0)}×${fmtL(zTrav, 0)} · ${spindleLabel})`,
      viewportSubMeta: `· Clamp Ø${fmtL(clampDiaMm, 1)} · ${colLabel} · Flex ${fmtL(colDeflMm, 3)}`,
      exportSummary: `${fmtL(xTrav, 0)}×${fmtL(yTrav, 0)}×${fmtL(zTrav, 0)} · ${spindleLabel} · Ø${clampDiaMm} Clamp`,
      slug: `diy-mini-mill-${Math.round(xTrav)}x${Math.round(yTrav)}x${Math.round(zTrav)}`,
      diagramTitle: 'DIY BENCHTOP MINI MILL — RIGID COLUMN, Z-LEADSCREW & COMMON POWER-TOOL SPINDLE',
      diagramSubtitle: 'Side Elevation: Base Plate, Gusseted Column, Z-Rails, Split Spindle Clamp & XY Table (left) · Front Elevation: Tramming Geometry & XY Handwheels (right)',
      specCardTitle: 'Spindle Speed Window, Column Stiffness, Tramming & Cost Audit',
      shopNote:
        'Always tram the column square to the XY table before cutting: chuck a bent 6 mm rod or dial indicator into the spindle, sweep a 120 mm circle across the table, and slip brass/soda-can shims under the column flange until X & Y tilt < 0.05 mm.',
      kpis: [
        { label: 'Work Envelope (X × Y × Z)', value: `${fmtL(xTrav, 0)}×${fmtL(yTrav, 0)}×${fmtL(zTrav, 0)}`, subtext: `Throat ${fmtL(throatReachMm, 0)} · Col H ${fmtL(colHeightMm, 0)}`, accent: 'blue' },
        { label: 'Spindle Clamp & Speed', value: `Ø${clampDiaMm.toFixed(1)} mm`, subtext: `${spindleRpmBand} (${spindlePowerW} W)`, accent: 'emerald' },
        { label: 'Column Flex & Rec. DOC', value: fmtL(colDeflMm, 3), subtext: `At ${radialCutN} N · Alu DOC ${fmtL(recDocAluMm, 2)} (Ø${fmtL(cutterDia, 1)})`, accent: colDeflMm <= 0.12 ? 'emerald' : 'amber' },
        { label: 'Est. Parts Budget & Mass', value: `£${estCostLow}–£${estCostHigh}`, subtext: `~${fmtM(massKg)} · ${tableArch === 'cross-vise-upgrade' ? 'Bolt-on XY' : 'DIY rail XY'}`, accent: 'slate' },
      ],
      specs: [
        { label: 'Spindle Powerhead & Collar', value: `${spindleLabel} in Split Ø${clampDiaMm.toFixed(1)} mm Billet/Plate Clamp`, highlight: 'blue' },
        { label: 'Column & Base Rigidity', value: `${colLabel} (${fmtL(colHeightMm, 0)} Tall) + Twin 10 mm Gussets on ${fmtL(baseWidthMm, 0)}×${fmtL(baseDepthMm, 0)} Base`, highlight: 'emerald' },
        { label: 'Z-Axis Fine Feed Drive', value: `Twin SBR16 / MGN12 Z-Rails + M12×1.75 or Tr12×2 Leadscrew + 608 Thrust Bearing + Top Handwheel` },
        { label: 'XY Compound Table', value: `${tableLabel} (${fmtL(xTrav, 0)} X × ${fmtL(yTrav, 0)} Y Travel + Mini Drill Vise)` },
        { label: 'Best Workpiece Alloys', value: spindle === 'corded-drill-43mm' ? '6061 Aluminum, Brass, Bronze, Plastics & Light Mild Steel Slotting' : '6061/7075 Aluminum (1-Flute Carbide + Mist), Brass, Delrin, Acrylic & Carbon' },
        { label: 'Zero-Welder Option', value: 'All column brackets, gussets & spindle clamps can be cut with a jigsaw/grinder and M10 bolted' },
      ],
      metrics: {
        spindleHead: spindle,
        tableArchitecture: tableArch,
        columnSection: colSec,
        xTrav,
        yTrav,
        zTrav,
        cutterDia,
        clampDiaMm,
        throatReachMm,
        colHeightMm,
        baseWidthMm,
        baseDepthMm,
        colDeflMm,
        recDocAluMm,
        massKg,
      },
    };

    const mBom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName: `Base Plate & ${colLabel} + Twin Rear/Side Gussets`,
        qty: 1,
        material:
          colSec === '2080-alu-extrusion'
            ? '40×80 Extrusion + 12 mm Base Plate + Corner Brackets'
            : '12 mm Mild Steel Base Plate + 80×80×5 RHS / 100×50 PFC + 10 mm Gussets',
        rawStockSize: `Base ${fmtL(baseWidthMm, 0)} × ${fmtL(baseDepthMm, 0)} × 12 mm · Column ${fmtL(colHeightMm, 0)}`,
        finishedSize: 'Shimmable 4-bolt column flange for X/Y tramming',
        toleranceSpec: 'Column square to base within ±0.05 mm / 120 mm sweep',
        notes: 'Pack RHS column with dry sand/epoxy-gravel to kill router/endmill harmonic chatter',
      },
      {
        itemNo: 2,
        partName: 'Z-Axis Linear Slide, Backing Plate & Fine-Feed Leadscrew',
        qty: 1,
        material: '2× SBR16/MGN12 Rails + 4× Blocks + M12/Tr12 Rod + Brass Nut + Handwheel',
        rawStockSize: `Rails ${fmtL(zTrav + 120, 0)} Long · Z-Carriage Plate 140 × 120 × 10 mm`,
        finishedSize: `${fmtL(zTrav, 0)} smooth plunge travel with zero quill wobble + side gib lock screw`,
        toleranceSpec: 'Zero radial play; 20-division top Z-dial',
        notes: 'Always lock the Z-carriage clamp screw during horizontal X/Y slotting passes',
      },
      {
        itemNo: 3,
        partName: `Split Ø${clampDiaMm.toFixed(1)} mm Spindle Clamp Bracket + ${spindleLabel}`,
        qty: 1,
        material: '16–20 mm Aluminum/Steel Plate (or Commercial Ø65/Ø52/Ø43 Cast Mount)',
        rawStockSize: `110 × 95 × 20 mm Split Pinch Block (Bore Ø${clampDiaMm.toFixed(1)} mm + M8 Pinch Bolt)`,
        finishedSize: `Throat reach ${fmtL(throatReachMm, 0)} from column face to cutter center`,
        toleranceSpec: 'Spindle vertical axis parallel to Z-rails within 0.05 mm',
        notes:
          spindle === 'corded-drill-43mm'
            ? 'Add a second lower Ø42 mm bearing block housing 2× 6204 bearings around an ER16 C20 arbor!'
            : 'Commercial Ø65 mm (trim router) & Ø52 mm (ER11 spindle) cast clamps cost ~£12 online',
      },
      {
        itemNo: 4,
        partName: tableLabel,
        qty: 1,
        material:
          tableArch === 'cross-vise-upgrade'
            ? 'BG-6300 Aluminum/Cast Cross Table or 4" Cast Cross-Slide Vise'
            : tableArch === 'angle-skate-xy'
              ? '40×40 Angle Iron + 16× 608ZZ Skate Bearings + M10 Leadscrews'
              : '4× SBR16 Rails + 8× Blocks + 12 mm T-Slot/Drilled Grid Plate + Tr12 Leadscrews',
        rawStockSize: `X Travel ${fmtL(xTrav, 0)} · Y Travel ${fmtL(yTrav, 0)}`,
        finishedSize: 'Tuned brass gibs, axis lock thumbscrews & graduated handwheels',
        toleranceSpec: 'Table flatness ≤ 0.08 mm · X/Y orthogonality ≤ 0.1°',
        notes: 'Drill & tap an M6 25 mm grid on a DIY steel/alu table if you do not have T-slots',
      },
      {
        itemNo: 5,
        partName: 'Low-Profile Drill-Press / Screwless Mini Mill Vise & Clamps',
        qty: 1,
        material: '50–75 mm Ground Toolmaker Vise or Bolt-Down Step Clamps',
        rawStockSize: '63 mm Jaw Width · 50 mm Max Opening',
        finishedSize: 'Keeps work low to the table for maximum Z clearance',
        toleranceSpec: 'Fixed jaw indicated parallel to X-travel ≤ 0.03 mm',
        notes: 'Also compatible with FormMet Tool 21 (T-Slot Clamps & Toe Dogs)',
      },
      {
        itemNo: 6,
        partName: 'Collets, Single-Flute Carbide Endmills & Mist Bottle',
        qty: 1,
        material: '6 mm / 1/4" / 3.175 mm Collets + 1-Flute & 2-Flute Carbide Cutters',
        rawStockSize: `Ø2, Ø3, Ø4, Ø${cutterDia} mm Stub-Length Endmills`,
        finishedSize: 'Shortest flute projection possible to maximize stiffness',
        toleranceSpec: 'Always use climb/conventional light passes with WD-40/alcohol mist on aluminum',
        notes: 'Single-flute "O-flute" carbide endmills prevent chip welding in aluminum on high-RPM routers!',
      },
    ];

    const mOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'Fabricate Base Plate, Fill Column & Bolt/Weld Square Gussets',
        machine: 'Angle Grinder + Drill Press / MIG Welder (Optional)',
        workholding: 'Engineer square clamped to base plate',
        datumAndTolerance: 'Column within ±0.3° before final shimming',
        instruction: `Cut the ${fmtL(baseWidthMm, 0)}×${fmtL(baseDepthMm, 0)} base plate, fill the ${colLabel} with dry sand/concrete if hollow, and mount twin side/rear gussets.`,
      },
      {
        opNumber: 'OP 20',
        operation: 'Mount Z-Axis Rails, Carriage Plate & Top Fine-Feed Leadscrew',
        machine: 'Drill Press + Tap Set',
        workholding: 'Straightedge along column front face',
        datumAndTolerance: 'Z-rails parallel ≤ 0.05 mm; zero binding over stroke',
        instruction: `Bolt the twin Z linear rails straight along the column front, mount the Z-carriage plate, and fit the M12/Tr12 vertical leadscrew with thrust bearing and top handwheel.`,
      },
      {
        opNumber: 'OP 30',
        operation: `Fit Split Ø${clampDiaMm.toFixed(1)} mm Spindle Mount & Bolt Down XY Table`,
        machine: 'Drill Press / Jigsaw + Bench Tools',
        workholding: 'Center spindle over XY mid-travel point',
        datumAndTolerance: `Throat reach ${fmtL(throatReachMm, 0)} centered on Y-travel`,
        instruction: `Mount the ${spindleLabel} into the split Ø${clampDiaMm.toFixed(1)} mm clamp, bolt the ${tableLabel} onto the base, and add brass gib/lock screws to eliminate backlash.`,
      },
      {
        opNumber: 'OP 40',
        operation: 'Tram Spindle Square to Table & Cut Calibration Pocket',
        machine: 'This Mill + Dial Indicator / Bent-Rod Tram Gauge',
        workholding: 'Scrap 6061 aluminum test block in mini vise',
        datumAndTolerance: 'Tram error ≤ 0.05 mm over Ø120 mm sweep',
        instruction: `Sweep the table in X and Y, shim the column base flange until dead square, then run a ${fmtL(recDocAluMm, 2)} DOC test slot in 6061 aluminum with WD-40 mist.`,
      },
    ];

    return makeBaseResult(
      'mini-mill',
      mSummary,
      mBom,
      mOps,
      warnings,
      massKg,
      STANDARD_STRUCTURAL_HT,
      `Clamp Ø${clampDiaMm.toFixed(1)} mm · ${spindleRpmBand}`,
      `Flex ${fmtL(colDeflMm, 3)} · DOC ${fmtL(recDocAluMm, 2)}`,
      Number((radialCutN / 1000).toFixed(2))
    );
  }

  // =========================================================================
  // 17A-2. WELDED BENCHTOP VERTICAL MILL (ZERO-LATHE · DAEDALUS 600W · HE30)
  // =========================================================================
  if (toolId === 'benchtop-vertical-mill') {
    const spindleType = pStr.spindleType ?? 'daedalus-600w-er11';
    const workpieceAlloy = pStr.workpieceAlloy ?? 'he30-6082t6';
    const colSize = Math.max(50, pNum.columnSize);
    const colWall = Math.max(3, Math.min(colSize * 0.25, pNum.columnWall));
    const colHeight = Math.max(320, pNum.columnHeight);
    const throatReach = Math.max(90, pNum.throatReach);
    const baseWidth = Math.max(220, pNum.baseWidth);
    const baseDepth = Math.max(240, pNum.baseDepth);
    const baseThick = Math.max(8, pNum.baseThick);
    const zTravel = Math.max(90, pNum.zTravel);
    const zLeadPitch = Math.max(1.0, pNum.zLeadPitch);
    const xyLeadPitch = Math.max(0.5, pNum.xyLeadPitch);
    const spindleRpm = Math.max(300, pNum.spindleRpm);
    const cutterDia = Math.max(1.5, pNum.cutterDia);
    const fluteCount = Math.max(1, Math.round(pNum.fluteCount));
    const docMm = Math.max(0.1, pNum.docMm);
    const stepoverMm = Math.max(0.2, Math.min(cutterDia, pNum.stepoverMm));
    const feedMmMin = Math.max(15, pNum.targetFeedMmMin);

    const spindleMeta =
      spindleType === 'bldc-400w-er16'
        ? {
            label: '400 W 3-Wire BLDC ER16 (48 V · Mach3 + LCD)',
            clampDiaMm: 55.6,
            colletSpec: 'ER16 (1–10 mm) · LCD Real-Time RPM Readout',
            powerW: 400,
            minRpm: 0,
            maxRpm: 12000,
            spindleMassKg: 2.1,
            psuNote: '48 V DC ≥10 A PSU (8.33 A @ 400 W) · 3-wire sensorless BLDC driver + LCD readout · Mach3 compatible after driver upgrade (verify exact OD vs 2-3/16" = 55.56 mm before boring clamp)',
          }
        : spindleType === 'vfd-800w-er16'
          ? {
              label: '800 W Air-Cooled 3-Phase VFD ER16',
              clampDiaMm: 65,
              colletSpec: 'ER16 (1–10 mm)',
              powerW: 800,
              minRpm: 6000,
              maxRpm: 24000,
              spindleMassKg: 3.1,
              psuNote: 'Single-phase 230 V → 3-phase VFD inverter (program 400 Hz base & min freq 100 Hz)',
            }
          : spindleType === 'trim-router-65mm'
            ? {
                label: 'Corded Variable-Speed Trim Router',
                clampDiaMm: 65,
                colletSpec: '6 mm / 1/4" Router Collet',
                powerW: 710,
                minRpm: 10000,
                maxRpm: 30000,
                spindleMassKg: 1.9,
                psuNote: '230 V corded mains via NVR E-stop switch; expect higher brush noise & runout than ER11/ER16 BLDC',
              }
            : spindleType === 'drill-er20-cartridge'
              ? {
                  label: 'Decoupled Drill + ER20 Angular-Contact Quill',
                  clampDiaMm: 65,
                  colletSpec: 'ER20 (1–13 mm)',
                  powerW: 750,
                  minRpm: 400,
                  maxRpm: 2000,
                  spindleMassKg: 4.0,
                  psuNote: 'Lovejoy spider coupling isolates drill chuck bearings from radial milling loads',
                }
              : {
                  label: 'DAEDALUS 600 W Brushless ER11 (48 V)',
                  clampDiaMm: 55,
                  colletSpec: 'Integral ER11 Rotor (13 Collets 1–7 mm)',
                  powerW: 600,
                  minRpm: 3000,
                  maxRpm: 12000,
                  spindleMassKg: 2.3,
                  psuNote: 'S-600W-48 PSU (48 V / 12.5 A) + WS55-220S 14 A Hall BLDC driver + LCD RPM readout',
                };

    const alloyMeta =
      workpieceAlloy === 'alu-6061t6'
        ? { label: '6061-T6 Aluminium', kc: 750, vcMin: 120, vcMax: 320, isAlu: true, isSteel: false }
        : workpieceAlloy === 'brass-cz121'
          ? { label: 'Brass CZ121 / C360', kc: 650, vcMin: 80, vcMax: 220, isAlu: false, isSteel: false }
          : workpieceAlloy === 'delrin-acetal'
            ? { label: 'Delrin / POM Acetal', kc: 280, vcMin: 150, vcMax: 450, isAlu: false, isSteel: false }
            : workpieceAlloy === 'mild-steel'
              ? { label: 'Mild Steel EN3B / 1018', kc: 2100, vcMin: 20, vcMax: 65, isAlu: false, isSteel: true }
              : { label: 'HE30 / EN AW-6082-T6 Aluminium', kc: 800, vcMin: 110, vcMax: 300, isAlu: true, isSteel: false };

    // 1. EXACT SHS COLUMN GEOMETRY & STIFFNESS VS. Ø25×2 MM DRILL-STAND PIPE
    const E_STEEL_MPA = 205000; // N/mm²
    const colInner = Math.max(0, colSize - 2 * colWall);
    const colI_mm4 = (Math.pow(colSize, 4) - Math.pow(colInner, 4)) / 12;
    const drillStandI_mm4 = (Math.PI * (Math.pow(25, 4) - Math.pow(21, 4))) / 64; // 9628.196 mm⁴
    const stiffnessVsDrillStand = Number((colI_mm4 / drillStandI_mm4).toFixed(1));
    const colEI = E_STEEL_MPA * colI_mm4; // N·mm²

    // 2. EXACT METAL-CUTTING PHYSICS (SANDVIK / ALTINTAS)
    const vcMMin = Number(((Math.PI * cutterDia * spindleRpm) / 1000).toFixed(1));
    const chipLoadMm = Number((feedMmMin / (spindleRpm * fluteCount)).toFixed(4));
    const manualCrankRpm = Number((feedMmMin / xyLeadPitch).toFixed(1));
    const manualCrankHz = Number((manualCrankRpm / 60).toFixed(2));
    const mrrMm3Min = Number((docMm * stepoverMm * feedMmMin).toFixed(1));
    const netCutPowerW = Number(((mrrMm3Min * alloyMeta.kc) / 60000).toFixed(1));
    const elecSpindlePowerW = Number((netCutPowerW / 0.85).toFixed(1));
    const powerUtilPct = Number(((elecSpindlePowerW / spindleMeta.powerW) * 100).toFixed(1));

    // Peak instantaneous chip thickness h_max & peak tangential / resultant lateral load
    const aeRatio = Math.min(1, stepoverMm / cutterDia);
    const engageRad = Math.acos(Math.max(-1, Math.min(1, 1 - 2 * aeRatio)));
    const hMaxMm = stepoverMm >= cutterDia * 0.5 ? chipLoadMm : chipLoadMm * Math.sin(engageRad);
    const peakFtN = Number((alloyMeta.kc * docMm * hMaxMm).toFixed(1));
    // Resultant lateral force = sqrt(Ft^2 + Fr^2) with Fr ≈ 0.4 * Ft
    const peakLateralN = Number((peakFtN * Math.hypot(1, 0.4)).toFixed(1));

    // 3. EXACT CANTILEVER COLUMN + THROAT MOMENT DEFLECTION
    // Side + rear triangular gussets (NEVER welded to front rail mounting face!)
    const gussetHeightMm = Math.round(colHeight * 0.35);
    const gussetBaseMm = Math.round(Math.min(colHeight * 0.25, Math.max(95, (baseWidth - colSize) * 0.42)));
    const cutElevationMm = colHeight * 0.65;
    const effCantileverMm = Math.max(100, cutElevationMm - 0.65 * gussetHeightMm);
    const deflAtLoad = (forceN: number, Lmm: number): number =>
      (forceN * Math.pow(Lmm, 3)) / (3 * colEI) +
      (forceN * throatReach * Math.pow(Lmm, 2)) / (2 * colEI);

    const colDeflActiveCutMm = Number(deflAtLoad(peakLateralN, effCantileverMm).toFixed(4));
    const colDefl100NGussetMm = Number(deflAtLoad(100, effCantileverMm).toFixed(4));
    const colDefl100NFullMm = Number(deflAtLoad(100, cutElevationMm).toFixed(4));
    const drillStandDefl100NMm = Number(
      ((100 * Math.pow(cutElevationMm, 3)) / (3 * E_STEEL_MPA * drillStandI_mm4) +
        (100 * throatReach * Math.pow(cutElevationMm, 2)) / (2 * E_STEEL_MPA * drillStandI_mm4)).toFixed(3)
    );

    // 4. Z-CARRIAGE PLATE, RAIL SPACING & DEPTH DIAL RESOLUTION
    const sbrRailLenMm = Math.round(Math.min(colHeight - 50, Math.max(300, zTravel + 170)));
    const carriageW = Math.max(140, colSize + 60);
    const carriageH = 150;
    const carriageT = 12;
    const zDialDivisions = zLeadPitch >= 3.5 ? 40 : 20;
    const zDialResMm = Number((zLeadPitch / zDialDivisions).toFixed(3));
    const railCenterSpacingMm = Math.max(60, colSize - 16);

    // 5. EXACT STEEL & HARDWARE MASS BREAKDOWN (ρ_steel = 7.85 g/cm³ = 7.85e-6 kg/mm³)
    const RHO_STEEL = 7.85e-6;
    const baseMassKg = baseWidth * baseDepth * baseThick * RHO_STEEL;
    const colAreaMm2 = colSize * colSize - colInner * colInner;
    const colMassKg = colAreaMm2 * colHeight * RHO_STEEL;
    const gussetThickMm = 8;
    const gussetsMassKg = 3 * (0.5 * gussetBaseMm * gussetHeightMm * gussetThickMm) * RHO_STEEL;
    const carriageMassKg = carriageW * carriageH * carriageT * RHO_STEEL;
    const topCapMassKg = (colSize + 24) * (colSize + 60) * 10 * RHO_STEEL;
    const structuralSteelKg = Number(
      (baseMassKg + colMassKg + gussetsMassKg + carriageMassKg + topCapMassKg).toFixed(1)
    );
    const sbrHardwareKg = 3.2;
    const xyTableKg = 9.5;
    const totalMassKg = Number(
      (structuralSteelKg + sbrHardwareKg + xyTableKg + spindleMeta.spindleMassKg).toFixed(1)
    );

    // 6. SMART ENGINEERING & SAFETY WARNINGS
    if (spindleType === 'daedalus-600w-er11') {
      warnings.push(
        'UK 230 V SAFETY: Before first power-on, verify the recessed 110 V / 220 V slide switch on the side of the DAEDALUS S-600W-48 PSU is set to 220 V, and enclose the open screw terminals in a grounded box with an E-stop.'
      );
    }
    if (spindleType === 'bldc-400w-er16') {
      warnings.push(
        '400 W 3-WIRE BLDC FIT & TORQUE: Measure the actual body OD with calipers before boring the split clamp (2-3/16" = 55.56 mm, which is 0.56 mm over standard Ø55 mm clamps). Rated torque at 12,000 RPM is 0.318 N·m (8.33 A @ 48 V); sensorless 3-wire BLDC torque drops sharply below ~3,000 RPM.'
      );
    }
    if (alloyMeta.isAlu) {
      warnings.push(
        'HE30 / Aluminium Tooling Rule: Use UNCOATED polished 1-flute O-flute solid carbide end mills (or ZrN/DLC) with WD-40 or IPA mist — NEVER use TiAlN/AlTiN coated cutters in aluminium or chips will immediately friction-weld to the flutes.'
      );
    }
    if (chipLoadMm < 0.012) {
      warnings.push(
        `Chip load fz = ${chipLoadMm.toFixed(4)} mm/tooth is below 0.012 mm/tooth (rubbing threshold) — cutter will burnish and weld chips instead of shearing. Use a 1-flute cutter, lower RPM, or raise manual feed.`
      );
    }
    if (manualCrankRpm > 160) {
      warnings.push(
        `Manual X-Y handwheel requires ${manualCrankRpm.toFixed(0)} rev/min (${manualCrankHz.toFixed(2)} turns/sec) on a ${xyLeadPitch.toFixed(1)} mm pitch screw — too fast for steady hand-cranking. Reduce RPM or drop to a 1-flute end mill.`
      );
    }
    if (alloyMeta.isSteel && (spindleRpm > 2500 || spindleType !== 'drill-er20-cartridge')) {
      warnings.push(
        `Mild steel surface speed Vc = ${vcMMin} m/min at ${spindleRpm} RPM is far above the safe 20–65 m/min window for this spindle — end mills will instantly glow and burn. Switch to the Decoupled Drill + ER20 Cartridge preset (400–2,000 RPM).`
      );
    }
    if (spindleRpm < spindleMeta.minRpm || spindleRpm > spindleMeta.maxRpm) {
      warnings.push(
        `Selected ${spindleRpm} RPM is outside the ${spindleMeta.label} speed band (${spindleMeta.minRpm.toLocaleString()}–${spindleMeta.maxRpm.toLocaleString()} RPM).`
      );
    }
    if (powerUtilPct > 70) {
      warnings.push(
        `Estimated spindle electrical load (${elecSpindlePowerW} W, ${powerUtilPct}% of ${spindleMeta.powerW} W) is high for a light benchtop spindle — reduce axial DOC (ap) or radial stepover (ae).`
      );
    }
    if (colSize < 70 || colWall < 5) {
      warnings.push(
        `Column ${colSize}×${colSize}×${colWall} mm SHS is light for milling HE30; step up to 80×80×6 mm SHS for 169.5× drill-stand stiffness.`
      );
    }

    const summary: ExtendedMachineSummary = {
      toolId: 'benchtop-vertical-mill',
      title: 'Welded Benchtop Vertical Mill (Zero-Lathe · SHS + SBR20)',
      shortTitle: 'Welded Vertical Mill',
      subtitle: `${colSize}×${colSize}×${colWall} SHS Column · ${spindleMeta.label} · ${alloyMeta.label}`,
      viewportTitle: `Welded Benchtop Vertical Mill (${colSize}×${colSize}×${colWall} SHS · Ø${spindleMeta.clampDiaMm} mm ${spindleMeta.label})`,
      viewportSubMeta: `· I = ${(colI_mm4 / 1e6).toFixed(2)}×10⁶ mm⁴ (${stiffnessVsDrillStand}× Drill Stand) · ${alloyMeta.label}`,
      exportSummary: `${colSize}×${colSize}×${colWall} SHS · Base ${baseWidth}×${baseDepth}×${baseThick} · Clamp Ø${spindleMeta.clampDiaMm} · SBR20 · Tr12×${zLeadPitch}`,
      slug: `welded-vertical-mill-${Math.round(colSize)}shs-er11`,
      diagramTitle: 'WELDED BENCHTOP VERTICAL MILL — ZERO-LATHE SHS COLUMN, SBR20 Z-SLIDE & DAEDALUS SPINDLE',
      diagramSubtitle:
        'Side Elevation: Baseplate, Side/Rear Gussets Only (Unwelded Front Rail Face), SBR20 Rails, Split Clamp & X-Y Table (left) · Front Elevation: Twin SBR20 Spacing, Tramming Shims & Handwheels (right)',
      specCardTitle: 'SHS Rigidity, HE30 Cutting Physics, Manual Crank-Speed & Tramming Audit',
      shopNote:
        'Zero-Lathe Golden Rule: Weld ONLY the side and rear triangular gussets plus side/rear base seams using balanced stitch welds — NEVER weld across the front face of the SHS column so the SBR20 rails bolt flat without distortion. Lock the positive Z-carriage clamp bolt before every horizontal X-Y milling pass.',
      kpis: [
        {
          label: 'SHS Stiffness vs. Drill Stand',
          value: `${stiffnessVsDrillStand}×`,
          subtext: `I = ${Math.round(colI_mm4).toLocaleString()} mm⁴ · 100 N flex ${fmtL(colDefl100NGussetMm, 4)}`,
          accent: stiffnessVsDrillStand >= 100 ? 'emerald' : 'amber',
        },
        {
          label: 'Cutting Speed & Chip Load',
          value: `${vcMMin} m/min`,
          subtext: `fz = ${chipLoadMm.toFixed(4)} mm/t · ${spindleRpm.toLocaleString()} RPM (${fluteCount}F Ø${fmtL(cutterDia, 1)})`,
          accent: chipLoadMm >= 0.012 && vcMMin >= alloyMeta.vcMin * 0.7 && vcMMin <= alloyMeta.vcMax * 1.15 ? 'emerald' : 'amber',
        },
        {
          label: 'Manual X-Y Crank Speed',
          value: `${manualCrankRpm} RPM`,
          subtext: `${manualCrankHz} turns/sec @ ${feedMmMin} mm/min (${xyLeadPitch.toFixed(1)} mm pitch)`,
          accent: manualCrankRpm <= 160 ? 'blue' : 'amber',
        },
        {
          label: 'Cut Power & Machine Mass',
          value: `${netCutPowerW} W`,
          subtext: `Peak F = ${peakLateralN} N (${powerUtilPct}% of ${spindleMeta.powerW} W) · ~${fmtM(totalMassKg)}`,
          accent: 'slate',
        },
      ],
      specs: [
        {
          label: 'Spindle & Included Mount',
          value: `${spindleMeta.label} · Ø${spindleMeta.clampDiaMm} mm 4-Bolt Split Clamp · ${spindleMeta.colletSpec}`,
          highlight: 'blue',
        },
        {
          label: 'Column Cantilever Rigidity',
          value: `${colSize}×${colSize}×${colWall} mm SHS (I = ${Math.round(colI_mm4).toLocaleString()} mm⁴) · 100 N Flex: ${fmtL(colDefl100NGussetMm, 4)} gusseted / ${fmtL(colDefl100NFullMm, 4)} un-gusseted (vs ${fmtL(drillStandDefl100NMm, 3)} on Ø25×2 pipe)`,
          highlight: 'emerald',
        },
        {
          label: 'Active Cut Physics (Sandvik/Altintas)',
          value: `${alloyMeta.label} (Kc=${alloyMeta.kc}) · ap ${fmtL(docMm, 2)} × ae ${fmtL(stepoverMm, 2)} · MRR ${mrrMm3Min} mm³/min · Peak Ft ${peakFtN} N · Active Flex ${fmtL(colDeflActiveCutMm, 4)}`,
        },
        {
          label: 'Z-Axis Rails, Leadscrew & Depth Dial',
          value: `2× SBR20 (${fmtL(sbrRailLenMm, 0)} long) + 4× SBR20UU + Tr12×${zLeadPitch.toFixed(1)} Leadscrew · ${zDialDivisions}-div dial = ${zDialResMm.toFixed(3)} mm/mark + positive M8 Z-lock`,
        },
        {
          label: 'Baseplate, Gussets & Steel Mass',
          value: `${fmtL(baseWidth, 0)}×${fmtL(baseDepth, 0)}×${fmtL(baseThick, 0)} Baseplate + 3× 8 mm Gussets (${gussetBaseMm}×${gussetHeightMm} mm) · Structural steel ${fmtM(structuralSteelKg)} (Total ${fmtM(totalMassKg)})`,
        },
        {
          label: 'Power Supply & Electrical',
          value: spindleMeta.psuNote,
        },
      ],
      metrics: {
        spindleType,
        workpieceAlloy,
        colSize,
        colWall,
        colHeight,
        throatReach,
        baseWidth,
        baseDepth,
        baseThick,
        zTravel,
        zLeadPitch,
        xyLeadPitch,
        spindleRpm,
        cutterDia,
        fluteCount,
        docMm,
        stepoverMm,
        feedMmMin,
        clampDiaMm: spindleMeta.clampDiaMm,
        spindlePowerW: spindleMeta.powerW,
        colI_mm4: Math.round(colI_mm4),
        stiffnessVsDrillStand,
        vcMMin,
        chipLoadMm,
        manualCrankRpm,
        manualCrankHz,
        mrrMm3Min,
        netCutPowerW,
        elecSpindlePowerW,
        powerUtilPct,
        peakFtN,
        peakLateralN,
        colDeflActiveCutMm,
        colDefl100NGussetMm,
        colDefl100NFullMm,
        drillStandDefl100NMm,
        gussetHeightMm,
        gussetBaseMm,
        sbrRailLenMm,
        carriageW,
        carriageH,
        carriageT,
        railCenterSpacingMm,
        zDialDivisions,
        zDialResMm,
        structuralSteelKg,
        totalMassKg,
      },
    };

    const bom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName: 'Heavy Mild-Steel Baseplate (Zero-Lathe Datum)',
        qty: 1,
        material: 'S275 / EN3B Bright or Hot-Rolled Steel Plate',
        rawStockSize: `${fmtL(baseWidth, 0)} × ${fmtL(baseDepth, 0)} × ${fmtL(baseThick, 0)}`,
        finishedSize: '4× M10 bench hold-down holes + 4× M8 X-Y table mounting holes',
        toleranceSpec: 'Flat within 0.15 mm; check with straightedge before welding',
        notes: `Mass ${fmtM(baseMassKg)} — stitch-weld column from sides & rear only to prevent bowing`,
      },
      {
        itemNo: 2,
        partName: `Welded Square Hollow Section Column (${colSize}×${colSize}×${colWall} SHS)`,
        qty: 1,
        material: `S355J2H Structural SHS (${colSize}×${colSize}×${colWall} mm)`,
        rawStockSize: `${colSize} × ${colSize} × ${colWall} mm × ${fmtL(colHeight, 0)} Long`,
        finishedSize: 'Square-cut ends, side/rear base welds, clean unwelded front face for SBR20 rails',
        toleranceSpec: `I = ${Math.round(colI_mm4).toLocaleString()} mm⁴ (${stiffnessVsDrillStand}× drill-stand pipe)`,
        notes: 'Optional: pour dry kiln-dried sand + sealed top cap to damp high-RPM harmonic chatter',
      },
      {
        itemNo: 3,
        partName: 'Column Triangular Stiffening Gussets (2× Side + 1× Rear)',
        qty: 3,
        material: '8 mm Mild Steel Plate (Laser/Plasma or Angle-Grinder Cut)',
        rawStockSize: `${gussetBaseMm} × ${gussetHeightMm} × 8 mm Right-Angle Triangles (15 mm corner weld relief)`,
        finishedSize: 'Welded to left, right & rear column faces ONLY (front rail face stays 100% clear)',
        toleranceSpec: 'Balanced alternate stitch welds (30 mm run / 50 mm skip) to hold 90.0°',
        notes: 'Printable 1:1 template included in DXF & Blueprint export',
      },
      {
        itemNo: 4,
        partName: 'Z-Axis Supported Linear Rails & Bearing Blocks (SBR20)',
        qty: 1,
        material: '2× SBR20 Supported Ground Rails + 4× SBR20UU Open Linear Blocks',
        rawStockSize: `Rail Length ${fmtL(sbrRailLenMm, 0)} · Center Spacing ${railCenterSpacingMm} mm`,
        finishedSize: `Smooth ${fmtL(zTravel, 0)} plunge stroke directly on un-machined welded SHS`,
        toleranceSpec: 'Bolted with M6 socket cap screws; self-aligns without machined rail shoulders',
        notes: 'Chosen over HGR20 profile rails because SBR20 tolerates welded SHS flatness without binding',
      },
      {
        itemNo: 5,
        partName: 'Z-Carriage Backing Plate, 4-Corner Tram Shims & Positive Z-Lock',
        qty: 1,
        material: `${carriageT} mm Mild Steel Plate + Brass Shim Pack + M8 Brass-Tipped Lock Bolt`,
        rawStockSize: `${carriageW} × ${carriageH} × ${carriageT} mm (16× M6 SBR20UU holes + 4× M6/M8 clamp holes)`,
        finishedSize: `Positions cutter centerline at ${fmtL(throatReach, 0)} throat reach`,
        toleranceSpec: '4-corner brass shim tramming ≤ 0.03 mm over Ø120 mm float-glass sweep',
        notes: 'Lock the side M8 Z-carriage clamp bolt against the column gib strip during every horizontal pass',
      },
      {
        itemNo: 6,
        partName: `Z-Axis Fine Depth Leadscrew (Tr12×${zLeadPitch.toFixed(1)}) + Top Thrust Bearing & Dial`,
        qty: 1,
        material: `Tr12×${zLeadPitch.toFixed(1)} Trapezoidal Screw + Flanged Bronze Nut + 51101 Thrust Bearing + ${zDialDivisions}-Div Handwheel`,
        rawStockSize: `Length ${fmtL(colHeight + 45, 0)} · Top Cap Plate ${colSize + 24} × ${colSize + 60} × 10 mm`,
        finishedSize: `${zDialResMm.toFixed(3)} mm/division repeatable plunge depth (zero backlash under head weight)`,
        toleranceSpec: 'Lock-collar preload on 51101 thrust bearing eliminates axial play',
        notes: 'Zero lathe work: use off-the-shelf 12 mm shaft collars + flanged bronze nut bolted under carriage',
      },
      {
        itemNo: 7,
        partName: `${spindleMeta.label} + Ø${spindleMeta.clampDiaMm} mm Clamp & PSU Box`,
        qty: 1,
        material: `${spindleMeta.label} (${spindleMeta.powerW} W · ${spindleMeta.colletSpec}) + Grounded Enclosure + E-Stop`,
        rawStockSize: `Included 4-bolt machined Ø${spindleMeta.clampDiaMm} mm aluminium split clamp + ${spindleMeta.psuNote}`,
        finishedSize: 'Rigid 4-bolt mounting to Z-carriage plate via 4-corner tramming shims',
        toleranceSpec: 'Runout ≤ 0.02 mm at ER collet nose; PSU selector verified 220 V (UK)',
        notes: 'Add a 10 mm steel/alu riser spacer behind the clamp if needed to hit exact throat reach',
      },
      {
        itemNo: 8,
        partName: 'Cast-Iron X-Y Compound Cross-Slide Table, Mini Vise & HE30 Cutters',
        qty: 1,
        material: 'Cast-Iron Dovetail X-Y Table (e.g. Warco/Siege/Axyr 310×90 or 450×170) + 1-Flute Uncoated Carbide',
        rawStockSize: `X-Y Leadscrew Pitch ${xyLeadPitch.toFixed(1)} mm · Uncoated 1-Flute O-Flute Ø3, Ø4, Ø${cutterDia} mm Carbide`,
        finishedSize: 'Tuned dovetail gibs + axis lock screws + 50–75 mm low-profile toolmaker vise',
        toleranceSpec: 'Fixed vise jaw indicated parallel to X-axis within ≤ 0.03 mm',
        notes: 'Always lock the unused axis gib screw + Z-lock bolt and apply WD-40/IPA mist on HE30 aluminium',
      },
    ];

    const ops: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'Cut Baseplate, SHS Column & 3 Triangular Gussets (Zero-Lathe)',
        machine: 'Angle Grinder / Bandsaw + Engineer Square',
        workholding: 'Flat bench / welding table with 4× F-clamps',
        datumAndTolerance: 'Column bottom cut square within ±0.3° before tacking',
        instruction: `Cut the ${fmtL(baseWidth, 0)}×${fmtL(baseDepth, 0)}×${fmtL(baseThick, 0)} baseplate, ${fmtL(colHeight, 0)} of ${colSize}×${colSize}×${colWall} SHS, and 3× 8 mm gussets (${gussetBaseMm}×${gussetHeightMm} mm) using the 1:1 printable template. Chamfer weld edges on the side & rear faces only.`,
      },
      {
        opNumber: 'OP 20',
        operation: 'Tack Square & Balanced Stitch-Weld Sides & Rear ONLY',
        machine: 'MIG / MMA Welder + Magnetic / Machinist Squares',
        workholding: 'Clamp baseplate flat to heavy beam to prevent heat bow',
        datumAndTolerance: 'Front rail mounting face 100% weld-free & flat ≤ 0.10 mm',
        instruction: `Tack the column square to the baseplate on the rear and both sides, fit the 2 side gussets and 1 rear gusset, and stitch-weld alternately (left → right → rear, cooling between runs). Do NOT run any weld bead across the front face of the column.`,
      },
      {
        opNumber: 'OP 30',
        operation: 'Drill & Bolt Twin SBR20 Rails, Z-Carriage Plate & Tr12 Leadscrew',
        machine: 'Pillar Drill / Hand Drill + M6/M8 Tap Set',
        workholding: '1:1 printed drill template taped onto front column face & carriage plate',
        datumAndTolerance: `Rail spacing ${railCenterSpacingMm} mm parallel ≤ 0.05 mm; zero binding over ${fmtL(zTravel, 0)}`,
        instruction: `Bolt the master SBR20 rail straight up the column front, mount the 4× SBR20UU blocks onto the ${carriageW}×${carriageH}×${carriageT} mm steel Z-carriage plate, then let the carriage self-align the second rail before tightening. Fit the top bearing cap, 51101 thrust bearing, Tr12×${zLeadPitch.toFixed(1)} screw, bronze nut, ${zDialDivisions}-division handwheel (${zDialResMm.toFixed(3)} mm/div), and positive M8 Z-lock bolt.`,
      },
      {
        opNumber: 'OP 40',
        operation: `Mount Ø${spindleMeta.clampDiaMm} mm Clamp, Wire PSU Safely & Bolt X-Y Table`,
        machine: 'Bench Tools + Multimeter',
        workholding: 'Center X-Y table mid-travel under spindle throat centerline',
        datumAndTolerance: `Throat reach ${fmtL(throatReach, 0)} centered over Y-travel`,
        instruction: `Bolt the Ø${spindleMeta.clampDiaMm} mm split clamp onto the Z-carriage plate (leaving space for 4-corner brass tram shims), bolt the cast-iron X-Y table to the baseplate, verify the PSU 220 V selector switch, wire inside a grounded enclosure with an E-stop, and test 3,000–12,000 RPM on the LCD readout.`,
      },
      {
        opNumber: 'OP 50',
        operation: 'Float-Glass Dial-Indicator Tramming & HE30 Calibration Cut',
        machine: 'This Mill + Dial Test Indicator (DTI) + Float Glass Sheet',
        workholding: '6 mm float glass clamped on X-Y table; scrap HE30 bar in vise',
        datumAndTolerance: 'Tram error ≤ 0.03 mm across Ø120 mm sweep in both X and Y',
        instruction: `Chuck a bent 6 mm rod holding a DTI in the ER collet, sweep a Ø120 mm circle across a sheet of float glass on the table, and slip brass/feeler shims behind the 4 corners of the spindle clamp until X & Y tilt < 0.03 mm. Lock Z, mist with WD-40, and run a test slot in HE30 at ${spindleRpm.toLocaleString()} RPM, ap ${fmtL(docMm, 2)}, ae ${fmtL(stepoverMm, 2)}, cranking X at ${manualCrankHz} turns/sec (${manualCrankRpm} RPM).`,
      },
    ];

    return makeBaseResult(
      'benchtop-vertical-mill',
      summary,
      bom,
      ops,
      warnings,
      totalMassKg,
      STANDARD_STRUCTURAL_HT,
      `${colSize}×${colSize}×${colWall} SHS (${stiffnessVsDrillStand}× Rigid) · Ø${spindleMeta.clampDiaMm} mm`,
      `Vc ${vcMMin} m/min · fz ${chipLoadMm.toFixed(3)} · Crank ${manualCrankRpm} RPM`,
      Number((peakLateralN / 1000).toFixed(3))
    );
  }

  // =========================================================================
  // 17A-3. FIXED-BRIDGE CNC MILL (2.2 kW ER20 / 400 W ER16 · HGR20 + SFU1605)
  // =========================================================================
  if (toolId === 'fixed-bridge-cnc-mill') {
    const spindlePkg = pStr.spindlePackage ?? 'rattmmotor-2200w-er20-round';
    const workpieceAlloy = pStr.workpieceAlloy ?? 'he30-6082t6';
    const bridgeSection = pStr.bridgeSection ?? '120x120x8';
    const railSeries = pStr.railSeries ?? 'hgr20';
    const screwSpec = pStr.screwSpec ?? 'sfu1605';
    const xTravel = Math.max(200, pNum.xTravel || 400);
    const yTravel = Math.max(180, pNum.yTravel || 300);
    const zTravel = Math.max(80, pNum.zTravel || 130);
    const colSize = Math.max(80, pNum.columnSize || 120);
    const colWall = Math.max(5, Math.min(colSize * 0.2, pNum.columnWall || 8));
    const spindleRpm = Math.max(1000, pNum.spindleRpm || 14000);
    const cutterDia = Math.max(2.0, pNum.cutterDia || 8.0);
    const fluteCount = Math.max(1, Math.round(pNum.fluteCount || 1));
    const docMm = Math.max(0.1, pNum.docMm || 1.5);
    const stepoverMm = Math.max(0.2, Math.min(cutterDia, pNum.stepoverMm || 2.5));
    const feedMmMin = Math.max(60, pNum.targetFeedMmMin || 600);

    const spindleMeta =
      spindlePkg === 'rattmmotor-2200w-er20-square'
        ? {
            label: 'RATTMMOTOR 2.2 kW ER20 Air-Cooled (Square Flange)',
            mountStyle: 'square-flange' as const,
            clampDiaMm: 80,
            colletSpec: 'ER20 (1–13 mm) · 4 Bearings',
            maxColletMm: 13,
            powerW: 2200,
            minRpm: 10000,
            maxRpm: 24000,
            massKg: 4.8,
            currentLabel: '6–8 A @ 220 V 3Φ (verify nameplate)',
            driveNote: '2.2 kW 230 V 1Φ → 3Φ VFD (400 Hz max) · Aviation plug 1→U, 2→V, 3→W, 4→GND (shielded CY cable)',
          }
        : spindlePkg === 'bldc-400w-er16'
          ? {
              label: '400 W 48 V 3-Wire BLDC ER16 (Mach3 + LCD)',
              mountStyle: 'round-clamp' as const,
              clampDiaMm: 55.6,
              colletSpec: 'ER16 (1–10 mm) · LCD Readout',
              maxColletMm: 10,
              powerW: 400,
              minRpm: 0,
              maxRpm: 12000,
              massKg: 2.1,
              currentLabel: '8.33 A @ 48 V DC (≥10 A PSU)',
              driveNote: '48 V DC ≥10 A PSU · 3-wire sensorless BLDC driver + LCD RPM readout · Mach3 PWM compatible after driver upgrade',
            }
          : spindlePkg === 'daedalus-600w-er11'
            ? {
                label: 'DAEDALUS 600 W 48 V Hall BLDC ER11',
                mountStyle: 'round-clamp' as const,
                clampDiaMm: 55.0,
                colletSpec: 'ER11 (1–7 mm)',
                maxColletMm: 7,
                powerW: 600,
                minRpm: 3000,
                maxRpm: 12000,
                massKg: 2.3,
                currentLabel: '12.5 A @ 48 V DC',
                driveNote: 'S-600W-48 PSU (verify 220 V selector!) + WS55-220S 14 A Hall BLDC controller',
              }
            : spindlePkg === 'vfd-800w-er16'
              ? {
                  label: '800 W 220 V Air-Cooled VFD ER16',
                  mountStyle: 'round-clamp' as const,
                  clampDiaMm: 65.0,
                  colletSpec: 'ER16 (1–10 mm)',
                  maxColletMm: 10,
                  powerW: 800,
                  minRpm: 6000,
                  maxRpm: 24000,
                  massKg: 3.1,
                  currentLabel: '4–5 A @ 220 V 3Φ',
                  driveNote: '0.8–1.5 kW 230 V 1Φ → 3Φ VFD (400 Hz base, 100 Hz min floor)',
                }
              : {
                  label: 'RATTMMOTOR 2.2 kW ER20 Air-Cooled (Ø80 Round)',
                  mountStyle: 'round-clamp' as const,
                  clampDiaMm: 80,
                  colletSpec: 'ER20 (1–13 mm) · 4 Bearings',
                  maxColletMm: 13,
                  powerW: 2200,
                  minRpm: 10000,
                  maxRpm: 24000,
                  massKg: 4.7,
                  currentLabel: '6–8 A @ 220 V 3Φ (verify nameplate)',
                  driveNote: '2.2 kW 230 V 1Φ → 3Φ VFD (400 Hz max) · Aviation plug 1→U, 2→V, 3→W, 4→GND (shielded CY cable)',
                };

    const alloyMeta =
      workpieceAlloy === 'alu-6061t6'
        ? { label: '6061-T6 Aluminium', kc: 750, vcMin: 120, vcMax: 320, isAlu: true, isSteel: false }
        : workpieceAlloy === 'brass-cz121'
          ? { label: 'Brass CZ121 / C360', kc: 650, vcMin: 80, vcMax: 220, isAlu: false, isSteel: false }
          : workpieceAlloy === 'delrin-acetal'
            ? { label: 'Delrin / POM Acetal', kc: 280, vcMin: 150, vcMax: 450, isAlu: false, isSteel: false }
            : workpieceAlloy === 'hardwood-oak'
              ? { label: 'Hardwood (Oak / Birch Ply)', kc: 90, vcMin: 200, vcMax: 900, isAlu: false, isSteel: false }
              : workpieceAlloy === 'mild-steel'
                ? { label: 'Mild Steel EN3B / 1018', kc: 2100, vcMin: 20, vcMax: 65, isAlu: false, isSteel: true }
                : { label: 'HE30 / EN AW-6082-T6 Aluminium', kc: 800, vcMin: 110, vcMax: 300, isAlu: true, isSteel: false };

    const ratedTorqueNm = Number(((9549 * (spindleMeta.powerW / 1000)) / spindleMeta.maxRpm).toFixed(3));

    // 1. EXACT FIXED-BRIDGE & DUAL-COLUMN STIFFNESS (Euler-Bernoulli Fixed-Fixed Beam)
    const E_STEEL_MPA = 205000;
    const bridgeDims =
      bridgeSection === '150x100x8'
        ? { label: '150×100×8 RHS', h: 150, b: 100, t: 8 }
        : bridgeSection === '100x100x6'
          ? { label: '100×100×6 SHS', h: 100, b: 100, t: 6 }
          : { label: '120×120×8 SHS', h: 120, b: 120, t: 8 };
    const bInnerH = bridgeDims.h - 2 * bridgeDims.t;
    const bInnerB = bridgeDims.b - 2 * bridgeDims.t;
    // I about vertical axis (resisting Y cutting force) and horizontal axis (resisting Z plunge)
    const bridgeIY_mm4 = (bridgeDims.h * Math.pow(bridgeDims.b, 3) - bInnerH * Math.pow(bInnerB, 3)) / 12;
    const bridgeIZ_mm4 = (bridgeDims.b * Math.pow(bridgeDims.h, 3) - bInnerB * Math.pow(bInnerH, 3)) / 12;

    const colInner = Math.max(0, colSize - 2 * colWall);
    const colI_mm4 = (Math.pow(colSize, 4) - Math.pow(colInner, 4)) / 12;

    const tableW = xTravel + 140;
    const tableD = yTravel + 140;
    const bridgeSpanMm = Math.max(tableW + 120, xTravel + 260);
    const clearanceUnderBridgeMm = zTravel + 115;
    const columnHeightMm = clearanceUnderBridgeMm + bridgeDims.h + 100;
    const baseFrameW = bridgeSpanMm + 2 * colSize + 40;
    const baseFrameD = yTravel + tableD + 120;

    // 2. EXACT CUTTING PHYSICS (Sandvik / Altintas)
    const vcMMin = Number(((Math.PI * cutterDia * spindleRpm) / 1000).toFixed(1));
    const chipLoadMm = Number((feedMmMin / (spindleRpm * fluteCount)).toFixed(4));
    const mrrMm3Min = Number((docMm * stepoverMm * feedMmMin).toFixed(1));
    const netCutPowerW = Number(((mrrMm3Min * alloyMeta.kc) / 60000).toFixed(1));
    const elecSpindlePowerW = Number((netCutPowerW / 0.85).toFixed(1));
    const powerUtilPct = Number(((elecSpindlePowerW / spindleMeta.powerW) * 100).toFixed(1));

    const aeRatio = Math.min(1, stepoverMm / cutterDia);
    const engageRad = Math.acos(Math.max(-1, Math.min(1, 1 - 2 * aeRatio)));
    const hMaxMm = stepoverMm >= cutterDia * 0.5 ? chipLoadMm : chipLoadMm * Math.sin(engageRad);
    const peakFtN = Number((alloyMeta.kc * docMm * hMaxMm).toFixed(1));
    const peakLateralN = Number((peakFtN * Math.hypot(1, 0.4)).toFixed(1));

    // Fixed-fixed midspan bridge deflection: δ = F * L³ / (192 * E * I)
    const bridgeDefl100NMm = Number(
      ((100 * Math.pow(bridgeSpanMm, 3)) / (192 * E_STEEL_MPA * bridgeIY_mm4)).toFixed(5)
    );
    const bridgeDeflActiveMm = Number(
      ((peakLateralN * Math.pow(bridgeSpanMm, 3)) / (192 * E_STEEL_MPA * bridgeIY_mm4)).toFixed(5)
    );
    // Twin columns share horizontal load F/2 each
    const colEffH = clearanceUnderBridgeMm + bridgeDims.h * 0.5;
    const colDefl100NMm = Number(
      (((50 * Math.pow(colEffH, 3)) / (12 * E_STEEL_MPA * colI_mm4))).toFixed(5)
    );
    const totalFrameFlex100NMm = Number((bridgeDefl100NMm + colDefl100NMm).toFixed(5));

    // 3. EXACT HIWIN/THK BALLSCREW CRITICAL SPEED & STEPPER TORQUE
    const screwMeta =
      screwSpec === 'sfu2005'
        ? { label: 'SFU2005 (Ø20 · 5 mm pitch)', diaMm: 20, rootDiaMm: 17.5, pitchMm: 5.0 }
        : screwSpec === 'sfu1610'
          ? { label: 'SFU1610 (Ø16 · 10 mm pitch)', diaMm: 16, rootDiaMm: 13.5, pitchMm: 10.0 }
          : { label: 'SFU1605 (Ø16 · 5 mm pitch)', diaMm: 16, rootDiaMm: 13.5, pitchMm: 5.0 };
    const xScrewLenMm = bridgeSpanMm + 110;
    const yScrewLenMm = baseFrameD - 60;
    const zScrewLenMm = zTravel + 190;
    const maxUnsuppLenMm = Math.max(xScrewLenMm - 60, yScrewLenMm - 60);
    // BK–BF (fixed–supported) factor fa = 15.1; Nc = (fa * d_r / L²) * 10⁷ (RPM)
    const criticalRpm = Math.round(((15.1 * screwMeta.rootDiaMm) / (maxUnsuppLenMm * maxUnsuppLenMm)) * 1e7);
    const maxSafeRapidMmMin = Math.round(criticalRpm * 0.8 * screwMeta.pitchMm);
    // Axial thrust torque margin (cutting + friction ~ 250 N nominal, η = 0.90)
    const axialDesignLoadN = Math.max(250, peakLateralN * 1.5 + 120);
    const stepperTorqueReqNm = Number(
      ((axialDesignLoadN * screwMeta.pitchMm) / (2 * Math.PI * 0.9 * 1000)).toFixed(3)
    );
    const recStepperNm = stepperTorqueReqNm > 0.45 ? 'NEMA 24 · 3.0 N·m' : 'NEMA 23 · 2.2 N·m';

    const railLabel = railSeries === 'hgr25' ? 'HGR25 + HGH25CA' : 'HGR20 + HGH20CA';
    const xRailLenMm = bridgeSpanMm + 20;
    const yRailLenMm = baseFrameD - 90;
    const zRailLenMm = zTravel + 185;
    const zPlateW = Math.max(150, spindleMeta.clampDiaMm + 70);
    const zPlateH = zTravel + 135;

    // 4. EXACT MATERIAL MASS (Steel ρ=7.85e-6 kg/mm³, 6082-T6 Alu ρ=2.70e-6 kg/mm³)
    const RHO_STEEL = 7.85e-6;
    const RHO_ALU = 2.70e-6;
    const baseSideMassKg = 2 * ((80 * 80 - 68 * 68) * baseFrameD) * RHO_STEEL;
    const baseCrossMassKg = 3 * ((80 * 80 - 68 * 68) * (baseFrameW - 160)) * RHO_STEEL;
    const colMassKg = 2 * ((colSize * colSize - colInner * colInner) * columnHeightMm) * RHO_STEEL;
    const bridgeMassKg = (bridgeDims.h * bridgeDims.b - bInnerH * bInnerB) * bridgeSpanMm * RHO_STEEL;
    const gussetsMassKg = 4 * (0.5 * 140 * 180 * 10) * RHO_STEEL;
    const saddlePlateKg = (tableW - 40) * (tableD - 40) * 16 * RHO_STEEL;
    const structuralSteelKg = Number(
      (baseSideMassKg + baseCrossMassKg + colMassKg + bridgeMassKg + gussetsMassKg + saddlePlateKg).toFixed(1)
    );
    const aluTableKg = tableW * tableD * 20 * RHO_ALU;
    const zAluPlatesKg = 2 * (zPlateW * 180 * 16) * RHO_ALU;
    const hardwareKg = railSeries === 'hgr25' ? 18.5 : 13.5;
    const totalMassKg = Number(
      (structuralSteelKg + aluTableKg + zAluPlatesKg + hardwareKg + spindleMeta.massKg).toFixed(1)
    );

    // 5. SMART ENGINEERING & SAFETY WARNINGS
    if (spindlePkg.startsWith('rattmmotor-2200w')) {
      warnings.push(
        `VERIFY SPINDLE DIMENSIONS BEFORE MACHINING: RATTMMOTOR sells multiple 2.2 kW ER20 air-cooled variants. Confirm exact housing shape (${spindleMeta.mountStyle === 'round-clamp' ? 'Ø80 mm round' : 'square-flange bolt pattern'}), length, and nameplate amps (${spindleMeta.currentLabel}) before cutting the Z-mount or programming the VFD.`
      );
    }
    if (spindlePkg === 'bldc-400w-er16') {
      warnings.push(
        '400 W 3-WIRE BLDC CHECK: Measure actual body OD with calipers (2-3/16" = 55.56 mm) before boring the split clamp. Expect softer low-RPM torque below ~3,000 RPM on a 3-wire sensorless driver.'
      );
    }
    if (cutterDia > spindleMeta.maxColletMm) {
      warnings.push(
        `Cutter diameter Ø${cutterDia.toFixed(1)} mm exceeds ${spindleMeta.colletSpec} max shank capacity (Ø${spindleMeta.maxColletMm} mm). Choose a smaller end mill or switch to an ER20 spindle.`
      );
    }
    if (alloyMeta.isSteel && spindleMeta.minRpm >= 6000) {
      warnings.push(
        `Mild steel safe Vc is 20–65 m/min — at ${spindleRpm.toLocaleString()} RPM, Ø${cutterDia} mm runs at ${vcMMin} m/min and will immediately burn end mills. Use a low-RPM belt/geared head for steel.`
      );
    }
    if (alloyMeta.isAlu) {
      warnings.push(
        'Aluminium Tooling Rule: Use uncoated polished 1-flute or 2-flute O-flute solid carbide end mills (or ZrN) with IPA/air mist — never TiAlN/AlTiN coatings.'
      );
    }
    if (chipLoadMm < 0.012) {
      warnings.push(
        `Chip load fz = ${chipLoadMm.toFixed(4)} mm/t is below 0.012 mm/t (rubbing threshold) — raise feed rate, drop flute count, or lower RPM.`
      );
    }
    if (powerUtilPct > 75) {
      warnings.push(
        `Estimated spindle electrical load (${elecSpindlePowerW} W, ${powerUtilPct}% of ${spindleMeta.powerW} W) leaves low margin — reduce DOC (ap) or stepover (ae).`
      );
    }

    const summary: ExtendedMachineSummary = {
      toolId: 'fixed-bridge-cnc-mill',
      title: `Fixed-Bridge CNC Mill (${xTravel}×${yTravel}×${zTravel} mm · ${spindleMeta.powerW} W)`,
      shortTitle: 'Fixed-Bridge CNC Mill',
      subtitle: `${spindleMeta.label} · ${bridgeDims.label} Bridge · ${railLabel} · ${screwMeta.label}`,
      viewportTitle: `Fixed-Bridge CNC Mill (${xTravel}×${yTravel}×${zTravel} · ${bridgeDims.label})`,
      viewportSubMeta: `· Span ${bridgeSpanMm} mm · ${spindleMeta.powerW} W (${ratedTorqueNm} N·m) · ${alloyMeta.label}`,
      exportSummary: `${xTravel}×${yTravel}×${zTravel} · Bridge ${bridgeDims.label} (span ${bridgeSpanMm}) · ${railLabel} · ${screwMeta.label} · ${spindleMeta.powerW} W`,
      slug: `fixed-bridge-cnc-${Math.round(xTravel)}x${Math.round(yTravel)}-${spindleMeta.powerW}w`,
      diagramTitle: 'FIXED-BRIDGE MOVING-TABLE CNC MILL — DUAL-COLUMN PORTAL, HGR20/25 & BALLSCREWS',
      diagramSubtitle:
        'Front Elevation: Fixed Bridge Beam, Dual Columns, X-Axis Rails & Z-Head (left) · Side Elevation: Moving Y-Table, Throat Clearance & Gussets (right)',
      specCardTitle: 'Bridge Stiffness, Ballscrew Critical Speed, Spindle Torque & Cutting Physics',
      shopNote:
        'Align master Y-axis profile rail to a precision straightedge first, level the fixed bridge on epoxy/jacking bolts before final torquing, and use 4-corner brass shim tramming on float glass until X/Y indicator sweep ≤ 0.02 mm over Ø120 mm.',
      kpis: [
        {
          label: 'Bridge Deflection @ 100 N',
          value: `${(totalFrameFlex100NMm * 1000).toFixed(2)} µm`,
          subtext: `Bridge ${(bridgeDefl100NMm * 1000).toFixed(2)} µm + Cols ${(colDefl100NMm * 1000).toFixed(2)} µm (span ${bridgeSpanMm} mm)`,
          accent: totalFrameFlex100NMm < 0.005 ? 'emerald' : 'amber',
        },
        {
          label: 'Spindle Power & Torque',
          value: `${ratedTorqueNm} N·m`,
          subtext: `${spindleMeta.powerW} W @ ${spindleMeta.maxRpm.toLocaleString()} RPM · ${powerUtilPct}% load`,
          accent: powerUtilPct <= 75 ? 'blue' : 'amber',
        },
        {
          label: 'Screw Whip-Safe Rapid',
          value: `${(maxSafeRapidMmMin / 1000).toFixed(1)} m/min`,
          subtext: `Nc = ${criticalRpm.toLocaleString()} RPM · ${stepperTorqueReqNm} N·m req (${recStepperNm})`,
          accent: 'emerald',
        },
        {
          label: 'Cut Physics & Mass',
          value: `${vcMMin} m/min`,
          subtext: `fz ${chipLoadMm.toFixed(4)} mm/t · MRR ${Math.round(mrrMm3Min)} mm³/min · ~${fmtM(totalMassKg)}`,
          accent: chipLoadMm >= 0.012 ? 'slate' : 'amber',
        },
      ],
      specs: [
        {
          label: 'Spindle Package & Electrical',
          value: `${spindleMeta.label} · ${spindleMeta.colletSpec} · ${spindleMeta.currentLabel}`,
          highlight: 'blue',
        },
        {
          label: 'Fixed-Bridge Beam & Columns',
          value: `${bridgeDims.label} (Iy=${(bridgeIY_mm4 / 1e6).toFixed(2)}×10⁶, Iz=${(bridgeIZ_mm4 / 1e6).toFixed(2)}×10⁶ mm⁴) on 2× ${colSize}×${colSize}×${colWall} SHS (I=${(colI_mm4 / 1e6).toFixed(2)}×10⁶ mm⁴)`,
          highlight: 'emerald',
        },
        {
          label: 'Work Envelope & Overall Footprint',
          value: `${xTravel} × ${yTravel} × ${zTravel} mm travel · Table ${tableW}×${tableD}×20 (6082-T6) · Frame ${baseFrameW}×${baseFrameD}×${columnHeightMm} mm`,
        },
        {
          label: 'Linear Rails & Ballscrews',
          value: `${railLabel} (X ${xRailLenMm} / Y ${yRailLenMm} / Z ${zRailLenMm} mm) · ${screwMeta.label} BK–BF (Nc=${criticalRpm} RPM)`,
        },
        {
          label: 'Active Cut Load (Sandvik/Altintas)',
          value: `${alloyMeta.label} (Kc=${alloyMeta.kc}) · ap ${docMm} × ae ${stepoverMm} @ ${feedMmMin} mm/min · Ft=${peakFtN} N · Active flex ${(bridgeDeflActiveMm * 1000).toFixed(2)} µm`,
        },
        {
          label: 'VFD / Driver Wiring Note',
          value: spindleMeta.driveNote,
        },
      ],
      metrics: {
        spindlePkg,
        mountStyle: spindleMeta.mountStyle,
        clampDiaMm: spindleMeta.clampDiaMm,
        spindlePowerW: spindleMeta.powerW,
        ratedTorqueNm,
        xTravel,
        yTravel,
        zTravel,
        tableW,
        tableD,
        bridgeSpanMm,
        clearanceUnderBridgeMm,
        columnHeightMm,
        baseFrameW,
        baseFrameD,
        colSize,
        colWall,
        bridgeH: bridgeDims.h,
        bridgeB: bridgeDims.b,
        bridgeIY_mm4: Math.round(bridgeIY_mm4),
        bridgeIZ_mm4: Math.round(bridgeIZ_mm4),
        colI_mm4: Math.round(colI_mm4),
        bridgeDefl100NMm,
        bridgeDeflActiveMm,
        colDefl100NMm,
        totalFrameFlex100NMm,
        vcMMin,
        chipLoadMm,
        mrrMm3Min,
        netCutPowerW,
        peakLateralN,
        criticalRpm,
        maxSafeRapidMmMin,
        stepperTorqueReqNm,
        cutterDia,
        xRailLenMm,
        yRailLenMm,
        zRailLenMm,
        xScrewLenMm,
        yScrewLenMm,
        zScrewLenMm,
        zPlateW,
        zPlateH,
        structuralSteelKg,
        totalMassKg,
      },
    };

    const bom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName: 'Welded Heavy Base Bed Frame (80×80×6 SHS)',
        qty: 1,
        material: 'S355J2H Structural SHS (80×80×6 mm)',
        rawStockSize: `2× ${baseFrameD} mm + 3× ${baseFrameW - 160} mm (Overall ${baseFrameW}×${baseFrameD} mm)`,
        finishedSize: 'Machined or epoxy-leveled Y-rail pads + 4× adjustable levelling feet',
        toleranceSpec: 'Top rail datum coplanar ≤ 0.05 mm',
        notes: `Base steel mass ${fmtM(baseSideMassKg + baseCrossMassKg)} — stress-relieve or sand-fill tubes for vibration damping`,
      },
      {
        itemNo: 2,
        partName: `Dual Fixed-Bridge Upright Columns (${colSize}×${colSize}×${colWall} SHS) + 4× Gussets`,
        qty: 2,
        material: `S355J2H SHS + 4× 10 mm Plate Gussets (140×180 mm)`,
        rawStockSize: `2× ${columnHeightMm} mm columns + 4× 140×180×10 mm gussets`,
        finishedSize: `Symmetric dual-column portal carrying ${bridgeSpanMm} mm clear span`,
        toleranceSpec: 'Square to Y-rail datum ≤ 0.05 mm over Z travel',
        notes: `Dual-column mass ${fmtM(colMassKg + gussetsMassKg)}`,
      },
      {
        itemNo: 3,
        partName: `Fixed Bridge Beam (${bridgeDims.label})`,
        qty: 1,
        material: `S355J2H Structural ${bridgeDims.label} (Epoxy-granite / dry-sand fill optional)`,
        rawStockSize: `${bridgeSpanMm} mm clear span (bolted to upright mounting plates)`,
        finishedSize: `Twin front ${railSeries.toUpperCase()} rails + central ${screwMeta.label} pocket`,
        toleranceSpec: `Iy = ${(bridgeIY_mm4 / 1e6).toFixed(2)}×10⁶ mm⁴ · Midspan 100 N flex = ${(bridgeDefl100NMm * 1000).toFixed(2)} µm`,
        notes: `Beam mass ${fmtM(bridgeMassKg)} — jacking bolts allow precision X-squareness adjustment`,
      },
      {
        itemNo: 4,
        partName: `Moving Table Saddle (Steel) + 6082-T6 Fixture Plate`,
        qty: 1,
        material: `16 mm Steel Sub-plate + 20 mm EN AW-6082-T6 Jig Plate`,
        rawStockSize: `Sub-plate ${tableW - 40}×${tableD - 40}×16 · Top plate ${tableW}×${tableD}×20 mm`,
        finishedSize: 'M8 grid (50 mm pitch) + Ø8 H7 dowel pins (face-skimmed in place once running)',
        toleranceSpec: 'Tram & skim cut flat ≤ 0.02 mm across full travel',
        notes: `Combined mass ${fmtM(saddlePlateKg + aluTableKg)}`,
      },
      {
        itemNo: 5,
        partName: `Profile Linear Guide Rails (${railLabel})`,
        qty: 1,
        material: 'Hardened & Ground Square Profile Rails + Preloaded Blocks (12 blocks total)',
        rawStockSize: `2× X (${xRailLenMm}) + 2× Y (${yRailLenMm}) + 2× Z (${zRailLenMm}) mm`,
        finishedSize: `4× carriage blocks per axis for ${xTravel}×${yTravel}×${zTravel} mm travel`,
        toleranceSpec: 'Zero backlash Z0/Z1 preload recommended for aluminium milling',
        notes: 'Far stiffer in pitch/roll than round-supported SBR20 for a 2.2 kW spindle head',
      },
      {
        itemNo: 6,
        partName: `Ballscrew Assemblies (${screwMeta.label}) + BK/BF Bearings`,
        qty: 3,
        material: 'Rolled C7 Ground-End Ballscrews + Anti-Backlash Nut + BK/BF Supports',
        rawStockSize: `X=${xScrewLenMm} mm · Y=${yScrewLenMm} mm · Z=${zScrewLenMm} mm`,
        finishedSize: `Critical speed ${criticalRpm.toLocaleString()} RPM · Safe rapid ${(maxSafeRapidMmMin / 1000).toFixed(1)} m/min`,
        toleranceSpec: 'Axial end-play ≤ 0.015 mm using angular-contact BK bearing block',
        notes: `Recommended drives: 3× ${recStepperNm} + closed-loop drivers (DM556 / CL57T) + Mach3/LinuxCNC/GRBL`,
      },
      {
        itemNo: 7,
        partName: `Z-Axis Saddle & Spindle Plate (${zPlateW}×${zPlateH}×16 mm 6082-T6)`,
        qty: 1,
        material: 'EN AW-6082-T6 Tooling Plate + 4-corner Brass Tram Shims',
        rawStockSize: `${zPlateW}×${zPlateH}×16 mm front spindle plate + ${zPlateW}×180×16 mm X-carriage`,
        finishedSize:
          spindleMeta.mountStyle === 'round-clamp'
            ? `Ø${spindleMeta.clampDiaMm} mm machined split clamp (verify OD before boring!)`
            : 'Square-flange bolt pattern plate (verify hole centers off spindle drawing!)',
        toleranceSpec: 'Perpendicularity ≤ 0.02 mm across Ø120 mm float-glass sweep',
        notes: 'Add a 60 N gas strut if Z-stepper drops under power-off holding loss',
      },
      {
        itemNo: 8,
        partName: `${spindleMeta.label} + Drive / Control Enclosure`,
        qty: 1,
        material: `${spindleMeta.label} (${spindleMeta.colletSpec})`,
        rawStockSize: `${spindleMeta.currentLabel} · Mass ~${fmtM(spindleMeta.massKg)}`,
        finishedSize: 'Grounded steel enclosure + E-stop + shielded motor cable + limit switches',
        toleranceSpec: 'Spindle runout ≤ 0.01 mm at collet taper',
        notes: spindleMeta.driveNote,
      },
    ];

    const ops: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'Weld & Flatten Base Bed Frame (80×80×6 SHS)',
        machine: 'MIG/TIG Welder + Precision Level / Straightedge',
        workholding: 'Flat welding table with alternate stitch welds',
        datumAndTolerance: 'Top Y-rail mounting pads flat & coplanar ≤ 0.05 mm',
        instruction: `Cut and stitch-weld the ${baseFrameW}×${baseFrameD} mm bed frame from 80×80×6 SHS. Either surface-grind the rail pads or pour a self-levelling epoxy strip before bolting down the Y-axis ${railSeries.toUpperCase()} rails.`,
      },
      {
        opNumber: 'OP 20',
        operation: `Erect Dual ${colSize}×${colSize}×${colWall} Columns & ${bridgeDims.label} Fixed Bridge`,
        machine: 'Bench Tools + Granite Square + Dial Indicator',
        workholding: 'Bolted column feet with jacking screws for tramming',
        datumAndTolerance: `Clear span ${bridgeSpanMm} mm; X-axis square to Y-axis ≤ 0.04 mm / 300 mm`,
        instruction: `Bolt both uprights and 4× 10 mm gussets to the base bed, mount the ${bridgeDims.label} bridge beam on top, and sweep an accurate machinist square between X and Y travel until locked within 0.04 mm.`,
      },
      {
        opNumber: 'OP 30',
        operation: `Fit ${railLabel} Linear Rails & ${screwMeta.label} Ballscrews`,
        machine: 'Hand Drill / Tap + Dial Test Indicator',
        workholding: 'Indicator sled riding master rail',
        datumAndTolerance: 'Rail parallelism ≤ 0.02 mm; zero binding across full travel',
        instruction: `Tighten each master rail against a datum edge, align its partner rail with a DTI on the carriage, then shim the BK/BF ballscrew blocks so screws run dead parallel with zero axial play.`,
      },
      {
        opNumber: 'OP 40',
        operation: `Mount Z-Axis Plates, ${spindleMeta.label} & Wire Safety Enclosure`,
        machine: 'Mill/Drill + Multimeter',
        workholding: 'Verify spindle OD / flange bolt pattern before drilling!',
        datumAndTolerance: 'Float-glass tram sweep ≤ 0.02 mm across Ø120 mm',
        instruction: `${spindleMeta.driveNote}. Ground the spindle body & chassis earth solidly, wire E-stop + inductive home/limit switches, and verify rotation direction (CW looking down at cutter!) before cutting.`,
      },
      {
        opNumber: 'OP 50',
        operation: 'Skim-Face Fixture Plate & Run Aluminium Calibration Pocket',
        machine: 'This CNC Mill',
        workholding: 'Bolt 6082-T6 plate to steel saddle',
        datumAndTolerance: 'Flatness ≤ 0.02 mm; circular pocket roundness ≤ 0.03 mm',
        instruction: `Skim-face the ${tableW}×${tableD} mm fixture plate flat using the mill itself, then cut a 50 mm square/circle test pocket in ${alloyMeta.label} at ${spindleRpm.toLocaleString()} RPM, ap ${docMm} mm, ae ${stepoverMm} mm, ${feedMmMin} mm/min (${chipLoadMm.toFixed(4)} mm/tooth).`,
      },
    ];

    return makeBaseResult(
      'fixed-bridge-cnc-mill',
      summary,
      bom,
      ops,
      warnings,
      totalMassKg,
      STANDARD_STRUCTURAL_HT,
      `${xTravel}×${yTravel}×${zTravel} · ${bridgeDims.label} (${(totalFrameFlex100NMm * 1000).toFixed(1)} µm/100N)`,
      `${spindleMeta.powerW} W · Nc ${criticalRpm} RPM · ${feedMmMin} mm/min`,
      Number((peakLateralN / 1000).toFixed(3))
    );
  }

  // =========================================================================
  // 17B. HAND-CRANK HARDLINE TUBE BEADER
  // =========================================================================
  if (toolId === 'tube-beader') {
    const pipeAlloy = pStr.pipeAlloy ?? 'alu-6061';
    const mountStyle = pStr.mountStyle ?? 'vise-grip-tang';
    const minTubeOd = Math.max(9.5, pNum.minTubeOdMm);
    const maxTubeOd = Math.max(minTubeOd + 6, pNum.maxTubeOdMm);
    const wallThick = Math.max(0.7, pNum.wallThickMm);
    const beadHeight = Math.max(0.8, pNum.beadHeightMm);
    const beadOffset = Math.max(5.0, pNum.beadOffsetMm);
    const crankLen = Math.max(90, pNum.crankHandleLen);

    const alloyMeta: Record<string, { label: string; flowMpa: number }> = {
      'alu-6061': { label: '6061-T6 / 5052 Aluminum', flowMpa: 185 },
      'cunifer-steel': { label: 'Mild Steel / CuNiFer', flowMpa: 310 },
      'ss-304': { label: '304 Stainless Steel', flowMpa: 480 },
    };
    const alloy = alloyMeta[pipeAlloy] ?? alloyMeta['alu-6061'];

    const minTubeId = Math.max(4.5, Number((minTubeOd - 2 * wallThick).toFixed(2)));
    const mandrelDia = Number(Math.min(24, Math.max(5.5, minTubeId - beadHeight - 1.5)).toFixed(1));
    const anvilGrooveDia = Number(Math.min(28, Math.max(mandrelDia + 0.5, minTubeId - 1.1)).toFixed(1));
    const beadRollDia = Number(Math.max(24, Math.min(44, Math.max(26, maxTubeOd * 0.36))).toFixed(1));
    const beadGrooveW = Number((beadHeight * 2.4 + 0.8).toFixed(1));
    const throatClearH = Math.round(maxTubeOd + 18);

    // Contact patch & cold-rolling pinch force
    const arcLenMm = Math.max(5.5, Math.min(13.5, 2 * Math.sqrt(beadRollDia * 0.5 * beadHeight)));
    const pinchForceN = Math.round(alloy.flowMpa * wallThick * arcLenMm * 0.72);
    const gearMod = pinchForceN > 4500 ? 2.0 : 1.5;
    const gearTeeth = 16;
    const gearPitchDia = gearMod * gearTeeth;
    const gearCenterDist = gearPitchDia;
    const upperShaftDia = Math.max(12, Math.min(18, Math.round(gearPitchDia * 0.5)));

    // Torque & crank rim pull
    const beadTorqueNm = Number((((pinchForceN * 0.14) * (beadRollDia * 0.5)) / 1000).toFixed(1));
    const crankPullN = Math.round((beadTorqueNm * 1000) / crankLen);

    // Cantilevered lower mandrel bending stress (4140 QT 650 MPa yield)
    const cantileverArmMm = beadOffset + 14;
    const mandrelStressMpa = Math.round((pinchForceN * cantileverArmMm * 32) / (Math.PI * Math.pow(mandrelDia, 3)));
    const mandrelFos = Number((650 / Math.max(1, mandrelStressMpa)).toFixed(2));

    // Twin laser-cut C-cheek plates deflection
    const plateT = pinchForceN > 4800 ? 10 : 8;
    const cheekSpineW = Math.round(Math.max(38, throatClearH * 0.42));
    const frameClearDeflMm = Number(
      ((pinchForceN * Math.pow(throatClearH + 35, 3)) / (2 * 3 * 205000 * ((plateT * Math.pow(cheekSpineW, 3)) / 12))).toFixed(3)
    );
    const frameH = Math.round(throatClearH + 92);
    const frameW = Math.round(cheekSpineW + 78);
    const massKg = Number((2.2 + (frameH * frameW * plateT * 2 * 7.85e-6) + (mountStyle === 'bench-flange' ? 1.4 : 0.6)).toFixed(1));

    if (minTubeId < 6.8) {
      warnings.push(
        `Minimum tube ID (${fmtL(minTubeId, 2)}) limits cantilevered mandrel root to Ø${fmtL(mandrelDia, 1)}; take 3–4 gradual half-turn pinch passes or support the tube externally on 3/8" hardlines.`
      );
    }
    if (mandrelFos < 1.8) {
      warnings.push(
        `Cantilevered mandrel bending FOS is ${mandrelFos}× under ${pinchForceN} N pinch force; reduce bead setback or switch mandrel bar to heat-treated 4140 / S7 (≥ 42 HRC).`
      );
    }
    if (crankPullN > 220) {
      warnings.push(
        `Estimated hand-crank pull (${crankPullN} N) is high for single-pass ${alloy.label} beading; lengthen crank arm to ≥ ${fmtL(Math.ceil((beadTorqueNm * 1000) / 180 / 5) * 5, 0)} or take lighter incremental screw turns.`
      );
    }

    const tbSummary: ExtendedMachineSummary = {
      toolId: 'tube-beader',
      title: 'Hand-Crank Hardline Tube Beader',
      shortTitle: 'Hardline Tube Beader',
      subtitle: `${alloy.label} · Ø${fmtL(minTubeOd, 1)}–${fmtL(maxTubeOd, 1)} · Bead ${fmtL(beadHeight, 1)}`,
      viewportTitle: `Hardline Tube Beader (${fmtL(minTubeOd, 1)}–${fmtL(maxTubeOd, 1)} Cap)`,
      viewportSubMeta: `· Mandrel Ø${fmtL(mandrelDia, 1)} · ${beadGrooveW} mm Groove · M${gearMod} 16T/16T Gears · Mandrel FOS ${mandrelFos}×`,
      exportSummary: `Ø${fmtL(minTubeOd, 1)}–${fmtL(maxTubeOd, 1)} · Mandrel Ø${fmtL(mandrelDia, 1)} · Bead ${fmtL(beadHeight, 1)}`,
      slug: `tube-beader-${Math.round(minTubeOd)}-${Math.round(maxTubeOd)}mm`,
      diagramTitle: 'HAND-CRANK HARDLINE TUBE BEADER — CANTILEVER MANDREL & SYNCHRONIZED GEAR DRIVE',
      diagramSubtitle: 'Front C-Throat View: Lower Grooved Mandrel, Upper Sliding Bead Wheel & Depth Stop Collar (left) · Side View: Mod-1.5/2.0 Gears & Vise Mount (right)',
      specCardTitle: 'Mandrel Sizing, Cold-Roll Pinch Load & Gear Drive Audit',
      shopNote:
        'Deburr and chamfer inside of tubing before sliding over lower mandrel; snug the upper M12 star knob 1/4-turn per full crank revolution so bead forms cleanly without thinning or galling.',
      kpis: [
        { label: 'Tube OD Range', value: `${fmtL(minTubeOd, 1)}–${fmtL(maxTubeOd, 1)}`, subtext: `Wall ${fmtL(wallThick, 2)} · Throat ${fmtL(throatClearH, 0)}`, accent: 'blue' },
        { label: '4140 Mandrel Dia', value: `Ø${fmtL(mandrelDia, 1)}`, subtext: `Min ID ${fmtL(minTubeId, 1)} · FOS ${mandrelFos}×`, accent: mandrelFos >= 1.8 ? 'emerald' : 'amber' },
        { label: 'Rolling Pinch Load', value: `${(pinchForceN / 1000).toFixed(2)} kN`, subtext: `Bead ${fmtL(beadHeight, 1)} × ${fmtL(beadGrooveW, 1)} · ${beadTorqueNm} Nm`, accent: 'slate' },
        { label: 'Crank Rim Pull', value: `${crankPullN} N`, subtext: `Arm ${fmtL(crankLen, 0)} · M${gearMod} ${gearTeeth}T:${gearTeeth}T`, accent: crankPullN <= 220 ? 'emerald' : 'amber' },
      ],
      specs: [
        { label: 'Lower Cantilevered Mandrel & Sleeve', value: `4140 QT Ø${fmtL(mandrelDia, 1)} Shaft + Ø${fmtL(anvilGrooveDia, 1)} Grooved Anvil (${fmtL(beadGrooveW, 1)} W × ${fmtL(beadHeight, 1)} D)`, highlight: 'blue' },
        { label: 'Upper Convex Bead Wheel', value: `O1/4140 Hardened Wheel Ø${fmtL(beadRollDia, 1)} × R${(beadGrooveW * 0.48).toFixed(1)} mm Crown on Bronze-Bushed Slide` },
        { label: 'Synchronized Gear & Crank Drive', value: `${gearTeeth}T / ${gearTeeth}T Spur Gears (Mod ${gearMod}, C-C ${fmtL(gearCenterDist, 1)}) + ${fmtL(crankLen, 0)} Crank`, highlight: 'emerald' },
        { label: 'Adjustable Tube-End Depth Stop', value: `Clamp-On Brass Collar (Setback ${fmtL(beadOffset, 1)} · Range 5–25 mm)` },
        { label: 'Twin C-Frame Cheek Plates', value: `2× ${plateT} mm Mild/4140 Laser Plates · Throat Flex ${fmtL(frameClearDeflMm, 3)}` },
        { label: 'Workholding Mount', value: mountStyle === 'bench-flange' ? `4× M10 Bolted Bench Flange Plate (${fmtL(frameW + 40, 0)} Footprint)` : `Heavy 16 mm Bench-Vise Clamp Tang (Fits 4"–6" Vise Jaws)` },
      ],
      metrics: {
        pipeAlloy,
        mountStyle,
        minTubeOd,
        maxTubeOd,
        wallThick,
        beadHeight,
        beadOffset,
        crankLen,
        mandrelDia,
        anvilGrooveDia,
        beadRollDia,
        beadGrooveW,
        throatClearH,
        plateT,
        gearMod,
        gearTeeth,
        gearCenterDist,
        upperShaftDia,
        pinchForceN,
        crankPullN,
        mandrelFos,
        frameW,
        frameH,
      },
    };

    const tbBom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName: 'Twin Laser-Cut C-Throat Cheek Plates & Spine Spacers',
        qty: 2,
        material: `${plateT} mm A36 / S275 Steel Plate + 20 mm Spacer Blocks`,
        rawStockSize: `2× ${fmtL(frameW, 0)} × ${fmtL(frameH, 0)} × ${plateT} mm`,
        finishedSize: `Open throat ${fmtL(throatClearH, 0)} H · Twin bronze-bushed gear bores`,
        toleranceSpec: 'Slide pocket parallel ≤ 0.08 mm; gear centers ±0.1 mm',
        notes: 'Bolt or stitch-weld 20 mm rear spine spacers so upper sliding block can be shimmed for zero play',
      },
      {
        itemNo: 2,
        partName: 'Cantilevered Lower 4140 Mandrel Shaft & Grooved Anvil Sleeve',
        qty: 1,
        material: '4140 Pre-Hard (28–32 HRC) + Optional Heat-Treated Grooved Sleeves',
        rawStockSize: `Ø${fmtL(Math.max(25, anvilGrooveDia + 4), 0)} × ${fmtL(145, 0)} Bar`,
        finishedSize: `Ø${fmtL(mandrelDia, 1)} mandrel nose w/ ${fmtL(beadGrooveW, 1)} × ${fmtL(beadHeight, 1)} annular groove`,
        toleranceSpec: 'Mandrel runout ≤ 0.03 mm TIR; polished radius transitions',
        notes: 'Turn smooth lead-in chamfer and radiused groove shoulders so inside of pipe does not gall',
      },
      {
        itemNo: 3,
        partName: 'Sliding Upper Yoke Block, M12 Clamp Screw & Convex Bead Roller',
        qty: 1,
        material: 'O1 / 4140 Hardened Convex Wheel + Brass/Steel Slide Block + M12 Star Knob',
        rawStockSize: `Ø${fmtL(beadRollDia + 4, 0)} × ${fmtL(24, 0)} Disc + 45×40×20 Slide`,
        finishedSize: `Ø${fmtL(beadRollDia, 1)} convex wheel centered over lower groove on Ø${upperShaftDia} mm pin`,
        toleranceSpec: 'Wheel-to-groove axial alignment ±0.15 mm',
        notes: 'Machine needle-roller or Oilite bronze bore in convex wheel for smooth rotation under pinch load',
      },
      {
        itemNo: 4,
        partName: `Synchronized ${gearTeeth}T:${gearTeeth}T Spur Gear Pair & Hand-Crank Handle`,
        qty: 1,
        material: `Mod-${gearMod} C45 Steel Spur Gears + ${fmtL(crankLen, 0)} Laser Crank + Revolving Grip`,
        rawStockSize: `2× Ø${fmtL(gearPitchDia + 6, 0)} × 14 mm Gears + 10 mm Arm`,
        finishedSize: `Center-to-center ${fmtL(gearCenterDist, 1)} keyed to upper/lower drive shafts`,
        toleranceSpec: 'Backlash 0.12–0.20 mm across full upper slide travel',
        notes: 'Driving both upper bead wheel and lower mandrel prevents tube slip on polished stainless & aluminum',
      },
      {
        itemNo: 5,
        partName: mountStyle === 'bench-flange' ? 'Bolt-Down Bench Flange & Adjustable Tube Depth Stop' : 'Bench-Vise Clamp Tang & Adjustable Tube Depth Stop',
        qty: 1,
        material: '16 mm Steel Tang / 10 mm Baseplate + Brass Knurled Depth Collar',
        rawStockSize: mountStyle === 'bench-flange' ? `140 × 120 × 10 mm Flange` : `110 × 55 × 16 mm Vise Tang`,
        finishedSize: `Locks bead setback at ${fmtL(beadOffset, 1)} (5–25 mm adjustable)`,
        toleranceSpec: 'Collar face square to mandrel axis ≤ 0.1 mm',
        notes: 'Brass depth collar prevents marring square-cut pipe ends during bead forming',
      },
    ];

    const tbOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'Laser/Plasma Cut Cheek Plates, Vise Tang & Crank Arm',
        machine: 'CNC Laser/Plasma + Drill/Mill',
        workholding: 'Stack-clamped cheek pair',
        datumAndTolerance: `Gear & slide bores ±0.10 mm; throat ${fmtL(throatClearH, 0)}`,
        instruction: 'Clamp both cheek plates together and ream the lower mandrel bushing bore and upper gear clearance slot in one setup.',
      },
      {
        opNumber: 'OP 20',
        operation: 'Turn Lower Cantilevered Mandrel & Stepped Grooved Anvil',
        machine: 'Center Lathe',
        workholding: 'Collet / between centers',
        datumAndTolerance: `Mandrel Ø${fmtL(mandrelDia, 1)} · Groove ${fmtL(beadGrooveW, 1)} × ${fmtL(beadHeight, 1)}`,
        instruction: 'Turn the cantilevered nose diameter, plunge and polish the radiused bead groove, and cut the rear keyway for the drive spur gear.',
      },
      {
        opNumber: 'OP 30',
        operation: 'Turn Convex Upper Bead Wheel & Fit Bronze-Bushed Slide Block',
        machine: 'Lathe + Mill',
        workholding: '3-jaw chuck + mill vise',
        datumAndTolerance: `Upper wheel Ø${fmtL(beadRollDia, 1)} · Crown R${(beadGrooveW * 0.48).toFixed(1)} mm`,
        instruction: 'Form-turn the convex bead profile to mate smoothly inside the lower groove with room for double wall thickness, harden to 56 HRC, and temper.',
      },
      {
        opNumber: 'OP 40',
        operation: 'Assemble Synchronized Gears, Depth Stop & Test-Bead Sample Pipe',
        machine: 'Assembly Bench / Vise',
        workholding: 'Clamp tang in 5" bench vise',
        datumAndTolerance: `Bead crown ${fmtL(beadHeight, 1)} @ ${fmtL(beadOffset, 1)} setback`,
        instruction: `Slide test ${alloy.label} tube over mandrel against depth collar, snug upper M12 knob incrementally, and verify smooth 360° annular bead.`,
      },
    ];

    return makeBaseResult(
      'tube-beader',
      tbSummary,
      tbBom,
      tbOps,
      warnings,
      massKg,
      TOOL_STEEL_DIE_HT,
      `Mandrel Ø${fmtL(mandrelDia, 1)} · Groove ${fmtL(beadGrooveW, 1)}`,
      `M${gearMod} ${gearTeeth}T:${gearTeeth}T · FOS ${mandrelFos}×`,
      Number((pinchForceN / 1000).toFixed(2))
    );
  }

  // =========================================================================
  // 17C. HAND-LEVER SHEET PUNCH & FLANGE CRIMPER (ROPER WHITNEY STYLE)
  // =========================================================================
  if (toolId === 'sheet-punch-crimper') {
    const toolMode = pStr.toolMode ?? 'combo-punch-crimper';
    const sheetAlloy = pStr.sheetAlloy ?? 'mild-steel';
    const maxHoleDia = Math.max(3.2, pNum.maxHoleDiaMm);
    const maxThick = Math.max(0.8, pNum.maxSheetThickMm);
    const throat = Math.max(25, pNum.throatDepthMm);
    const flangeStepW = Math.max(8, pNum.flangeStepWidthMm);
    const leverLen = Math.max(175, pNum.leverLengthMm);
    const clrPct = Math.max(5, Math.min(20, pNum.punchClearancePct));

    const sheetSpecs: Record<string, { label: string; shearMpa: number; yieldMpa: number }> = {
      'mild-steel': { label: 'Mild Steel (CR4 / 1018)', shearMpa: 310, yieldMpa: 250 },
      'alu-5052': { label: '5052-H32 / 6061 Aluminum', shearMpa: 175, yieldMpa: 195 },
      'ss-304': { label: '304 Stainless Sheet', shearMpa: 465, yieldMpa: 310 },
    };
    const mat = sheetSpecs[sheetAlloy] ?? sheetSpecs['mild-steel'];

    // Punching & flange crimping kinematics
    const dieBoreMm = Number((maxHoleDia + (maxThick * clrPct) / 100).toFixed(3));
    const radialClrMm = Number((((dieBoreMm - maxHoleDia) * 0.5)).toFixed(3));
    const punchForceN = Math.round(Math.PI * maxHoleDia * maxThick * mat.shearMpa * 1.1);

    const crimpJawWidth = 22; // standard stepped joggle bite width per squeeze
    const joggleOffsetMm = Number((maxThick * 1.05).toFixed(2));
    const crimpForceN = Math.round((2 * crimpJawWidth * maxThick * maxThick * mat.yieldMpa) / Math.max(4, flangeStepW * 0.45) + 520);
    const peakRamForceN = toolMode === 'rotary-flange-crimper' ? crimpForceN : Math.max(punchForceN, crimpForceN);

    // Compound eccentric / cam toggle mechanical advantage
    const camEccentricMm = 6.2; // 12.4 mm full punch/crimp stroke across ~110 deg handle swing
    const mechAdv = Number(Math.max(11, Math.min(32, (leverLen / camEccentricMm) * 0.42)).toFixed(1));
    const gripForceN = Math.round(peakRamForceN / mechAdv);

    // Twin laser-cut C-frame cheek plates + pivot pin double-shear audit
    const cPlateT = peakRamForceN > 14000 ? 14 : peakRamForceN > 8500 ? 10 : 8;
    const spineDepth = Math.round(Math.max(38, throat * 0.68));
    const throatGapH = 26;
    const pivotPinDia = peakRamForceN > 13000 ? 12 : 10;
    const pinArea = (Math.PI * pivotPinDia * pivotPinDia) / 4;
    const pinShearMpa = Math.round(peakRamForceN / (2 * pinArea));
    const pinFos = Number((415 / Math.max(1, pinShearMpa)).toFixed(2)); // 4140 QT shear yield ~415 MPa

    const cheekInertia = (2 * cPlateT * Math.pow(spineDepth, 3)) / 12;
    const throatDeflMm = Number(((peakRamForceN * Math.pow(throat + spineDepth * 0.45, 3)) / (3 * 205000 * cheekInertia)).toFixed(3));
    const bodyL = Math.round(throat + spineDepth + 46);
    const bodyH = Math.round(throatGapH + 92);
    const massKg = Number((1.4 + bodyL * bodyH * cPlateT * 2 * 7.85e-6 + (leverLen / 250) * 0.9).toFixed(1));

    if (gripForceN > 280) {
      warnings.push(
        `Handle squeeze force (${gripForceN} N) exceeds comfortable single-hand grip (240 N); extend lever length to ≥ ${fmtL(Math.ceil(((peakRamForceN / 220) * camEccentricMm) / 0.42 / 10) * 10, 0)} or mount lower tang in bench vise.`
      );
    }
    if (throatDeflMm > 0.25) {
      warnings.push(
        `C-throat opening deflection under ${(peakRamForceN / 1000).toFixed(1)} kN is ${fmtL(throatDeflMm, 3)}; shorten throat depth or step cheek plates to ${cPlateT + 2} mm to prevent punch edge chipping.`
      );
    }
    if (sheetAlloy === 'ss-304' && clrPct < 8) {
      warnings.push(
        `Die clearance (${clrPct}%) is tight for 304 Stainless; increase die bore clearance to 12–15% of sheet thickness to prevent galling and slug wedging.`
      );
    }

    const modeTag =
      toolMode === 'rotary-flange-crimper'
        ? 'Lap Flange Joggler'
        : toolMode === 'deep-throat-punch'
          ? 'Whitney Deep-Throat Punch'
          : 'Combo Punch & Flange Crimper';

    const spSummary: ExtendedMachineSummary = {
      toolId: 'sheet-punch-crimper',
      title: 'Hand-Lever Sheet Punch & Flange Crimper (Roper Whitney Style)',
      shortTitle: 'Sheet Punch & Crimper',
      subtitle: `${modeTag} · ${mat.label} · Ø${fmtL(maxHoleDia, 1)} in ${fmtL(maxThick, 1)} · Reach ${fmtL(throat, 0)}`,
      viewportTitle: `${modeTag} (Ø${fmtL(maxHoleDia, 1)} × ${fmtL(maxThick, 1)} · ${fmtL(throat, 0)} Throat)`,
      viewportSubMeta: `· ${(peakRamForceN / 1000).toFixed(1)} kN Ram · ${mechAdv}:1 Lever (${gripForceN} N Grip) · Pin FOS ${pinFos}×`,
      exportSummary: `Ø${fmtL(maxHoleDia, 1)} Punch / ${fmtL(flangeStepW, 1)} Joggle · ${fmtL(throat, 0)} Throat`,
      slug: `sheet-punch-crimper-${Math.round(maxHoleDia)}mm-${Math.round(throat)}reach`,
      diagramTitle: 'ROPER WHITNEY STYLE HAND-LEVER SHEET PUNCH & LAP-FLANGE CRIMPER',
      diagramSubtitle: 'Side Elevation: Twin C-Plate Throat, Compound Cam Toggle & Quick-Swap Punch/Crimper Head (left) · Die Clearance & Joggle Step Detail (right)',
      specCardTitle: 'Shear Tonnage, Die Clearance & Compound Lever Audit',
      shopNote:
        'Grind a slight 2° roof-shear angle onto larger round punches (≥ 10 mm) to cut peak hand-squeeze load by 30%, and use the threaded stripper foot to keep thin sheet flat on the upstroke.',
      kpis: [
        { label: 'Peak Ram Shear Load', value: `${(peakRamForceN / 1000).toFixed(2)} kN`, subtext: `${(peakRamForceN / 8896).toFixed(2)} US Tons · ${mat.label.split(' ')[0]}`, accent: 'blue' },
        { label: 'Hand Squeeze Force', value: `${gripForceN} N`, subtext: `${mechAdv}:1 Cam Toggle · ${fmtL(leverLen, 0)} Arm`, accent: gripForceN <= 280 ? 'emerald' : 'amber' },
        { label: 'Die Bore & Clearance', value: `Ø${fmtL(dieBoreMm, 2)}`, subtext: `${clrPct}% (${fmtL(radialClrMm, 3)}/side) · Joggle ${fmtL(joggleOffsetMm, 2)}`, accent: 'slate' },
        { label: 'Pin & Throat Stiffness', value: `${pinFos}× Pin FOS`, subtext: `Ø${pivotPinDia} 4140 · Flex ${fmtL(throatDeflMm, 3)}`, accent: throatDeflMm <= 0.25 ? 'emerald' : 'amber' },
      ],
      specs: [
        { label: 'Punch & Die Sizing', value: `Punch Ø${fmtL(maxHoleDia, 2)} / Die Ø${fmtL(dieBoreMm, 3)} (${clrPct}% Clearance · O1/D2 @ 58 HRC)`, highlight: 'blue' },
        { label: 'Lap-Flange Crimper Head', value: `Stepped Joggle Jaw (${fmtL(flangeStepW, 1)} Reach × ${fmtL(joggleOffsetMm, 2)} Flush Step · ${crimpForceN} N)` },
        { label: 'Compound Cam-Toggle Linkage', value: `Dual-Lever Eccentric Cam (${(camEccentricMm * 2).toFixed(1)} mm Stroke · ${mechAdv}:1 Mech Advantage)`, highlight: 'emerald' },
        { label: 'Twin C-Frame Body Plates', value: `2× ${cPlateT} mm Laser Plates · ${fmtL(throat, 0)} Throat Reach × ${fmtL(spineDepth, 0)} Spine` },
        { label: 'Hardened Pivot & Stripper', value: `Ø${pivotPinDia} mm 4140 Double-Shear Pins + Adjustable Height Sheet Stripper` },
        { label: 'Base & Grip Option', value: `Hand-Held Ergonomic Grips + Vise-Clamp Heel Tang for Heavy ${fmtL(maxThick, 1)} Plate` },
      ],
      metrics: {
        toolMode,
        sheetAlloy,
        maxHoleDia,
        maxThick,
        throat,
        flangeStepW,
        leverLen,
        clrPct,
        dieBoreMm,
        joggleOffsetMm,
        punchForceN,
        crimpForceN,
        peakRamForceN,
        mechAdv,
        gripForceN,
        cPlateT,
        spineDepth,
        pivotPinDia,
        pinFos,
        throatDeflMm,
        bodyL,
        bodyH,
      },
    };

    const spBom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName: 'Twin Laser-Cut C-Throat Frame Plates & Spine Filler Block',
        qty: 2,
        material: `${cPlateT} mm 4140 / Mild Steel Plate + 18 mm Spine Spacer`,
        rawStockSize: `2× ${fmtL(bodyL, 0)} × ${fmtL(bodyH, 0)} × ${cPlateT} mm`,
        finishedSize: `Throat ${fmtL(throat, 0)} × ${fmtL(throatGapH, 0)} opening w/ vise-heel tang`,
        toleranceSpec: 'Ram guide bore & lower die pocket coaxial ≤ 0.05 mm',
        notes: 'Line-ream ram guide and lower die pocket together with plates bolted on spacer block',
      },
      {
        itemNo: 2,
        partName: 'Compound Cam-Toggle Upper & Lower Forged/Cut Lever Handles',
        qty: 1,
        material: `2× 10 mm Lever Plates + Ø${pivotPinDia} 4140 Eccentric Cam Link + Rubber Grips`,
        rawStockSize: `${fmtL(leverLen, 0)} Handle Plates + Ø24 4140 Cam`,
        finishedSize: `${mechAdv}:1 mechanical advantage over 12.4 mm full ram stroke`,
        toleranceSpec: 'Cam-follower roller & pivot holes reamed H7',
        notes: 'Offset eccentric cam delivers maximum mechanical force at bottom 3 mm of cut/crimp',
      },
      {
        itemNo: 3,
        partName: 'Quick-Change O1/D2 Round Punch & Cleared Bottom Die Set',
        qty: 1,
        material: 'O1 / D2 Tool Steel (58–60 HRC)',
        rawStockSize: `Ø${fmtL(Math.max(18, maxHoleDia + 8), 0)} × 65 mm Rod`,
        finishedSize: `Punch Ø${fmtL(maxHoleDia, 2)} w/ center pip · Die Ø${fmtL(dieBoreMm, 3)} (2° relief taper)`,
        toleranceSpec: `Die clearance ${clrPct}% (${fmtL(radialClrMm, 3)} radial) + 2° tapered slug drop`,
        notes: 'Include interchangeable 3.2, 4.8, 6.5, 8.5 & 10 mm punches with matching lower dies',
      },
      {
        itemNo: 4,
        partName: 'Stepped Lap-Flange Crimping (Joggle) Jaw Pair',
        qty: 1,
        material: '4140 / O1 Tool Steel (54–56 HRC)',
        rawStockSize: `2× 34 × 24 × 22 mm Blocks`,
        finishedSize: `Stepped ${fmtL(flangeStepW, 1)} lap land × ${fmtL(joggleOffsetMm, 2)} offset step`,
        toleranceSpec: 'Step transition radius R1.5 mm so mild/alu sheet does not crack',
        notes: 'Drop-in interchangeable with punch/die set using a single quick-release retainer screw',
      },
      {
        itemNo: 5,
        partName: 'Threaded Sheet Stripper Foot, Depth Gauge & Return Spring',
        qty: 1,
        material: '1018 Steel Stripper + Knurled Brass Depth Stop + Torsion Spring',
        rawStockSize: `6 mm Stripper Plate + M8 Thumbscrew + Spring`,
        finishedSize: `Adjustable edge-distance gauge (6–${fmtL(throat, 0)})`,
        toleranceSpec: 'Punch tip clears stripper slot by 0.4 mm',
        notes: 'Stripper holds sheet down cleanly while retracting punch and guarantees repeatable hole line-up',
      },
    ];

    const spOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'Cut Twin C-Frame Plates, Spine Block & Compound Lever Arms',
        machine: 'CNC Laser/Plasma + Mill',
        workholding: 'Stack-clamped on dowel pins',
        datumAndTolerance: `Throat ${fmtL(throat, 0)} · Pin bores Ø${pivotPinDia} H7`,
        instruction: 'Stack-clamp the C-plates and handle links, drill and ream all Ø10/12 mm pivot bores, and fit the 18 mm spine spacer.',
      },
      {
        opNumber: 'OP 20',
        operation: 'Machine Eccentric Cam Shaft, Ram Plunger & Keyed Retainer',
        machine: 'Lathe + Mill',
        workholding: '4-jaw chuck (eccentric offset)',
        datumAndTolerance: `Eccentric throw ${camEccentricMm.toFixed(1)} mm (12.4 mm stroke)`,
        instruction: `Turn the hardened 4140 eccentric cam lobe and slotted plunger ram with quick-change cross-pin for swapping punch vs. crimper jaws.`,
      },
      {
        opNumber: 'OP 30',
        operation: 'Turn & Heat-Treat O1/D2 Punches, Cleared Dies & Stepped Joggler Jaws',
        machine: 'Lathe + Surface/Cylindrical Grinder',
        workholding: 'ER32 collet chuck',
        datumAndTolerance: `Punch Ø${fmtL(maxHoleDia, 2)} · Die Ø${fmtL(dieBoreMm, 3)} (${clrPct}%)`,
        instruction: 'Turn center-pip punch tip and 2° slug-drop taper in bottom die, harden in oil, double-temper to 58 HRC, and finish-lap bore.',
      },
      {
        opNumber: 'OP 40',
        operation: 'Assemble Stripper, Edge Gauge & Test-Punch / Joggle Sample Sheet',
        machine: 'Assembly Bench',
        workholding: 'Hand-held or vise tang',
        datumAndTolerance: `Burr-free Ø${fmtL(maxHoleDia, 1)} slug drop · ${fmtL(joggleOffsetMm, 2)} flush lap`,
        instruction: `Test-punch ${mat.label} coupon and inspect slug shear band; swap in stepped crimper jaws and verify flush panel lap alignment.`,
      },
    ];

    return makeBaseResult(
      'sheet-punch-crimper',
      spSummary,
      spBom,
      spOps,
      warnings,
      massKg,
      TOOL_STEEL_DIE_HT,
      `Punch Ø${fmtL(maxHoleDia, 2)} / Die Ø${fmtL(dieBoreMm, 3)} (${clrPct}%)`,
      `${mechAdv}:1 Toggle · Pin FOS ${pinFos}×`,
      Number((peakRamForceN / 1000).toFixed(2))
    );
  }

  // =========================================================================
  // 17C-2. MATCHED COMPOUND-LEVER HAND SEAMERS & PANEL PLIERS
  // =========================================================================
  if (toolId === 'matched-bending-seamers') {
    const setConfig = pStr.setConfig ?? '3pc-tight-access-set';
    const sheetAlloy = pStr.sheetAlloy ?? 'alu-5052';
    const jawLinerMode = pStr.jawLinerMode ?? 'brass-nonmar';
    const jawWidth = Math.max(25, Math.min(150, pNum.jawWidthMm));
    const jawDepth = Math.max(15, Math.min(45, pNum.jawDepthMm));
    const maxThick = Math.max(0.6, Math.min(2.0, pNum.maxSheetThickMm));
    const jawNoseR = Math.max(0.5, Math.min(3.5, pNum.jawNoseRadiusMm));
    const handleLen = Math.max(110, Math.min(210, pNum.handleLengthMm));

    const alloyMap: Record<
      string,
      { label: string; yieldMpa: number; modulusMpa: number; minRadMult: number }
    > = {
      'alu-5052': { label: '5052-H32 Aluminium', yieldMpa: 200, modulusMpa: 70000, minRadMult: 1.0 },
      'alu-1050': { label: '1050-O Coachbuilding Alu', yieldMpa: 105, modulusMpa: 70000, minRadMult: 0.5 },
      'mild-steel': { label: 'CR4 / DC01 Mild Steel', yieldMpa: 250, modulusMpa: 205000, minRadMult: 1.0 },
      'ss-304': { label: '304 Stainless Sheet', yieldMpa: 310, modulusMpa: 193000, minRadMult: 1.5 },
    };
    const mat = alloyMap[sheetAlloy] ?? alloyMap['alu-5052'];

    const linerMap: Record<string, { label: string; mu: number; matSpec: string }> = {
      'brass-nonmar': { label: 'C360 Brass Non-Marring', mu: 0.28, matSpec: '4 mm C360 / CZ121 Brass Inserts' },
      'delrin-pad': { label: 'Delrin / Acetal Inserts', mu: 0.24, matSpec: '4 mm Black Delrin Acetal Pads' },
      'ground-steel': { label: 'Ground 4140 Steel Faces', mu: 0.3, matSpec: '4 mm Ground 4140 (42 HRC)' },
    };
    const liner = linerMap[jawLinerMode] ?? linerMap['brass-nonmar'];

    const narrowJawW = Math.max(24, Math.min(40, Math.round(jawWidth * 0.42)));
    const toolCount =
      setConfig === '3pc-tight-access-set'
        ? 3
        : setConfig === 'twin-matched-straight-pair' || setConfig === 'tight-90-wheelarch-pair'
          ? 2
          : 1;

    // Exact plastic hinge bending moment across jaw width: M_p = 1.35 * sigma_y * b * t^2 / 4
    const bendMomentNmm = Math.round((1.35 * mat.yieldMpa * jawWidth * maxThick * maxThick) / 4);
    const flangeArmMm = Math.max(8, Math.min(18, jawDepth * 0.65));
    const foldForceN = Math.round(bendMomentNmm / flangeArmMm);
    const clampForceN = Math.round((foldForceN * 1.6) / liner.mu + 320);

    // Compound twin-pivot parallel-jaw linkage (9 mm eccentric toggle pitch + 1.32 guide ratio)
    const togglePitchMm = 9.0;
    const mechAdv = Number(
      Math.max(6.5, Math.min(16.0, ((handleLen * 0.78) / togglePitchMm) * 0.88)).toFixed(1)
    );
    const handGripN = Math.round(clampForceN / mechAdv);
    const wristTorqueNm = Number((bendMomentNmm / 1000).toFixed(2));

    // Analytical 90 deg elastic springback recovery angle
    const springbackDeg = Number(
      Math.max(
        1.2,
        Math.min(
          12.0,
          ((3 * mat.yieldMpa * (jawNoseR + maxThick * 0.5)) / (mat.modulusMpa * maxThick)) * 90
        )
      ).toFixed(1)
    );
    const minSafeNoseR = Number((mat.minRadMult * maxThick).toFixed(2));

    // CNC Plasma layered plate stack + 4140 pivot pins
    const cheekPlateT = clampForceN > 2600 ? 5 : 4;
    const carrierT = 6;
    const pinDia = clampForceN > 2800 ? 8 : 6;
    const pinAreaMm2 = (Math.PI * pinDia * pinDia) / 4;
    const pinShearMpa = Math.round((clampForceN * 1.45) / (2 * pinAreaMm2));
    const pinFos = Number((415 / Math.max(1, pinShearMpa)).toFixed(2));
    const overallLenMm = Math.round(handleLen + jawDepth + 44);
    const massPerToolKg = Number(
      (0.24 + (jawWidth / 75) * 0.14 + (handleLen / 145) * 0.12 * (cheekPlateT / 4)).toFixed(2)
    );
    const totalSetMassKg = Number((massPerToolKg * toolCount).toFixed(2));

    if (jawNoseR < minSafeNoseR) {
      warnings.push(
        `Jaw nose radius (${fmtL(jawNoseR, 2)}) is tighter than the minimum ${mat.minRadMult.toFixed(1)}×t (${fmtL(minSafeNoseR, 2)}) bend radius for ${mat.label}; increase nose radius to prevent outer-skin hairline cracking.`
      );
    }
    if (handGripN > 240) {
      warnings.push(
        `Required single-hand clamping grip (${handGripN} N) is high across a ${fmtL(jawWidth, 0)} wide ${fmtL(maxThick, 1)} fold; narrow jaw width to ≤ ${fmtL(Math.round(jawWidth * 0.72), 0)} or extend handle length to ≥ ${fmtL(Math.min(210, Math.round(handleLen * 1.2)), 0)}.`
      );
    }
    if (wristTorqueNm > 14) {
      warnings.push(
        `Peak wrist folding torque (${wristTorqueNm} N·m) is heavy for single-hand overhead work; use a matched twin pair for two-handed flange walking or work in lighter progressive passes.`
      );
    }

    const setTitleTag =
      setConfig === '3pc-tight-access-set'
        ? `3-Pc Set (${fmtL(jawWidth, 0)} Str + 45° + ${fmtL(narrowJawW, 0)} Narrow)`
        : setConfig === 'twin-matched-straight-pair'
          ? `Matched Twin Pair (2× ${fmtL(jawWidth, 0)} Straight)`
          : setConfig === 'tight-90-wheelarch-pair'
            ? `Wheel-Arch Pair (${fmtL(narrowJawW, 0)} Narrow + 90° Offset)`
            : `Single Straight (${fmtL(jawWidth, 0)})`;

    const msSummary: ExtendedMachineSummary = {
      toolId: 'matched-bending-seamers',
      title: 'Matched Compound-Lever Hand Seamers & Panel Pliers',
      shortTitle: 'Matched Hand Seamers',
      subtitle: `${setTitleTag} · ${mat.label} ${fmtL(maxThick, 1)} · ${liner.label}`,
      viewportTitle: `${setTitleTag} · ${fmtL(maxThick, 1)} ${mat.label.split(' ')[0]}`,
      viewportSubMeta: `· ${mechAdv}:1 Compound Parallel Jaw · Grip ${handGripN} N · Fold ${wristTorqueNm} N·m · R${fmtL(jawNoseR, 2)}`,
      exportSummary: `${setTitleTag} · ${cheekPlateT} mm Plasma Plates · ${fmtL(jawDepth, 0)} Depth`,
      slug: `matched-hand-seamers-${setConfig}-${Math.round(jawWidth)}w`,
      diagramTitle: 'COMPOUND-LEVER PARALLEL HAND SEAMERS — TIGHT-ACCESS BODYWORK SET',
      diagramSubtitle:
        'Side Kinematics: 4-Bar Twin-Pivot Parallel Jaw Action & Bolt-On Brass/Delrin Insert (left) · Matched Straight, 45° Offset & Narrow Wheel-Arch Set (right)',
      specCardTitle: 'Thin-Gauge Folding Torque, Parallel Clamping & Compound Linkage Audit',
      shopNote:
        'Fold long bodywork flanges in two or three gentle 30° passes with a matched pair rather than one full 90° pull—this keeps thin aluminium flat between jaws and cuts edge oil-canning.',
      kpis: [
        {
          label: 'Parallel Clamp & Grip',
          value: `${handGripN} N Grip`,
          subtext: `${clampForceN} N Jaw Force · ${mechAdv}:1 Compound`,
          accent: handGripN <= 220 ? 'emerald' : 'amber',
        },
        {
          label: 'Thin-Gauge Fold Load',
          value: `${wristTorqueNm} N·m`,
          subtext: `${foldForceN} N @ ${fmtL(flangeArmMm, 0)} Arm · ${fmtL(maxThick, 1)} ${mat.label.split(' ')[0]}`,
          accent: 'blue',
        },
        {
          label: 'Springback & Nose Radius',
          value: `+${springbackDeg}° Overbend`,
          subtext: `Nose R${fmtL(jawNoseR, 2)} (Min R${fmtL(minSafeNoseR, 2)})`,
          accent: jawNoseR >= minSafeNoseR ? 'emerald' : 'amber',
        },
        {
          label: 'Matched Set & Pin FOS',
          value: `${toolCount}× Tools (${totalSetMassKg} kg)`,
          subtext: `${cheekPlateT} mm Plasma Plates · Ø${pinDia} Pin ${pinFos}× FOS`,
          accent: 'slate',
        },
      ],
      specs: [
        {
          label: 'Matched Seamer Configuration',
          value: `${setTitleTag} (${overallLenMm} mm Overall Length)`,
          highlight: 'blue',
        },
        {
          label: 'Compound 4-Bar Parallel Linkage',
          value: `Twin-Pivot Toggle (${mechAdv}:1 Advantage · 0° Jaw Pinch across ${fmtL(maxThick, 1)})`,
          highlight: 'emerald',
        },
        {
          label: 'Interchangeable Jaw Inserts',
          value: `${liner.matSpec} · Depth Witness Ticks (5–${fmtL(jawDepth, 0)}) · Nose R${fmtL(jawNoseR, 2)}`,
        },
        {
          label: 'CNC Plasma Cheek & Jaw Blanks',
          value: `2× ${cheekPlateT} mm Side Links + ${carrierT} mm Jaw Carriers per Tool (Fits 600×600 Table)`,
        },
        {
          label: 'Springback & Cheek Relief',
          value: `3.5° Cheek Under-Relief Angle (Compensates +${springbackDeg}° Elastic Recovery)`,
        },
        {
          label: 'Hardened Dowel Pivots & Return',
          value: `4× Ø${pinDia} mm 4140 Shoulder Pins per Tool (FOS ${pinFos}×) + Torsion Return Spring`,
        },
      ],
      metrics: {
        setConfig,
        sheetAlloy,
        jawLinerMode,
        jawWidth,
        narrowJawW,
        jawDepth,
        maxThick,
        jawNoseR,
        minSafeNoseR,
        handleLen,
        overallLenMm,
        toolCount,
        bendMomentNmm,
        foldForceN,
        clampForceN,
        mechAdv,
        handGripN,
        wristTorqueNm,
        springbackDeg,
        cheekPlateT,
        carrierT,
        pinDia,
        pinFos,
        massPerToolKg,
      },
    };

    const msBom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName: `CNC-Plasma Cut Compound Cheek Links & Handle Arms (${toolCount}× Tool Set)`,
        qty: toolCount * 4,
        material: `${cheekPlateT} mm CR4 Mild Steel or 4140 Plate`,
        rawStockSize: `Fits 400 × 300 × ${cheekPlateT} mm Sheet Nest`,
        finishedSize: `Matched Straight, 45°/90° Offset & Narrow Link Geometry (${handleLen} mm handles)`,
        toleranceSpec: 'Ream Ø' + pinDia + ' mm H7 pivot bores after CNC plasma cutting',
        notes: 'Nest all cheek plates and handles onto one offcut sheet on the 600×600 plasma table',
      },
      {
        itemNo: 2,
        partName: 'Stepped Steel Jaw Carrier Heads & 3.5° Relief Cheeks',
        qty: toolCount * 2,
        material: `${carrierT} mm Mild Steel / 4140 Plate`,
        rawStockSize: `${fmtL(jawWidth, 0)} / ${fmtL(narrowJawW, 0)} × ${fmtL(jawDepth + 24, 0)} × ${carrierT} mm`,
        finishedSize: `Width ${fmtL(jawWidth, 0)} (Narrow ${fmtL(narrowJawW, 0)}) × Depth ${fmtL(jawDepth, 0)}`,
        toleranceSpec: 'Jaw mating flats coplanar ≤ 0.04 mm; 3.5° springback relief ground on outer cheek',
        notes: 'Scribe 5, 10, 15, 20, 25 mm depth ticks across top jaw face for quick flange indexing',
      },
      {
        itemNo: 3,
        partName: `Bolt-On Non-Marring Jaw Faces (${liner.label})`,
        qty: toolCount * 2,
        material: liner.matSpec,
        rawStockSize: `${fmtL(jawWidth, 0)} × ${fmtL(jawDepth, 0)} × 4 mm Strips`,
        finishedSize: `Countersunk M4 screws + Nose Radius R${fmtL(jawNoseR, 2)}`,
        toleranceSpec: `Radius edge smooth-polished (≥ R${fmtL(minSafeNoseR, 2)}) for zero aluminium galling`,
        notes: 'Keep spare brass/Delrin jaw faces on hand—swap in 2 minutes when worn or switching alloys',
      },
      {
        itemNo: 4,
        partName: '4140 Hardened Dowel Pivot Pins, Circlips & Return Springs',
        qty: toolCount * 4,
        material: `Ø${pinDia} mm 4140 Ground Dowels / M${pinDia} Shoulder Bolts + Spring Wire`,
        rawStockSize: `Ø${pinDia} × 22 mm Pins + Ø1.2 mm Music Wire Spring`,
        finishedSize: `Double-shear pin FOS ${pinFos}× with brass thrust washers`,
        toleranceSpec: 'Sliding running clearance 0.02 mm with thin PTFE/bronze shim washers',
        notes: 'Thin 0.2 mm shim washers eliminate side-play while keeping compound action effortless',
      },
      {
        itemNo: 5,
        partName: 'Dipped Vinyl / Textured Heat-Shrink Comfort Handle Sleeves',
        qty: toolCount * 2,
        material: 'Dual-Layer Plastisol Dip or Adhesive-Lined Grips',
        rawStockSize: `${Math.round(handleLen * 0.72)} mm Grip Length`,
        finishedSize: 'Color-coded grips (e.g. Blue=Straight, Amber=45° Offset, Red=Narrow Curve)',
        toleranceSpec: 'Edge-radius handle tangs R2.5 mm before dipping',
        notes: 'Color-coding lets you grab the exact jaw angle instantly while holding a panel in place',
      },
    ];

    const msOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'CNC Plasma Cut Cheek Links, Handles & Jaw Carrier Blanks',
        machine: '600×600 CNC Plasma Table',
        workholding: 'Water-tray slat bed',
        datumAndTolerance: `${cheekPlateT} mm Cheek & ${carrierT} mm Jaw Plates (dross dressed clean)`,
        instruction:
          'Cut the nested matched set blanks with undersized Ø' +
          (pinDia - 1) +
          ' mm pilot pierce holes so final reaming lands squarely on true center.',
      },
      {
        opNumber: 'OP 20',
        operation: 'Stack-Drill, Ream Pivot Bores & Grind 3.5° Springback Cheek Relief',
        machine: 'Drill Press / Mill + Belt Grinder',
        workholding: 'Toolmaker clamp stack',
        datumAndTolerance: `Ø${pinDia} mm H7 bores · Jaw nose R${fmtL(jawNoseR, 2)}`,
        instruction:
          'Clamp matching left/right cheek plates together, ream all 4-bar pivot holes in one pass, and grind the 3.5° outer cheek relief.',
      },
      {
        opNumber: 'OP 30',
        operation: 'Machine & Countersink Bolt-On Brass/Delrin Non-Marring Jaw Faces',
        machine: 'Mill / Drill + Deburr Wheel',
        workholding: 'Machinist vise',
        datumAndTolerance: `Coplanar clamp faces ≤ 0.04 mm · Scribed depth ticks every 5 mm`,
        instruction: `Drill and countersink M4 flush screws into ${liner.label} strips, polish the working bend radius to R${fmtL(jawNoseR, 2)}, and scribe depth marks.`,
      },
      {
        opNumber: 'OP 40',
        operation: 'Assemble Compound Linkage, Dip Grips & Test-Fold Thin-Gauge Coupon',
        machine: 'Assembly Bench',
        workholding: 'Soft bench vise',
        datumAndTolerance: `0° parallel jaw bite on ${fmtL(maxThick, 1)} ${mat.label}`,
        instruction: `Fit Ø${pinDia} pins with shim washers and torsion spring; test-fold a ${fmtL(maxThick, 1)} flange coupon to verify +${springbackDeg}° springback and zero witness marks.`,
      },
    ];

    return makeBaseResult(
      'matched-bending-seamers',
      msSummary,
      msBom,
      msOps,
      warnings,
      totalSetMassKg,
      TOOL_STEEL_DIE_HT,
      `${setTitleTag} · ${liner.label}`,
      `${mechAdv}:1 Parallel · Grip ${handGripN} N`,
      Number((clampForceN / 1000).toFixed(2))
    );
  }

  // =========================================================================
  // 17C-3. COACHBUILDING PANEL-BEATING SLAPPERS, SPOONS & DOLLIES
  // =========================================================================
  if (toolId === 'panel-slappers-dollies') {
    const kitConfig = pStr.kitConfig ?? 'complete-coachbuilding-kit';
    const panelAlloy = pStr.panelAlloy ?? 'alu-1050';
    const dollyMaterial = pStr.dollyMaterial ?? '4140-polished';
    const slapperLen = Math.max(210, Math.min(360, pNum.slapperLengthMm));
    const slapperW = Math.max(32, Math.min(65, pNum.slapperWidthMm));
    const slapperT = Math.max(2.2, Math.min(5.0, pNum.slapperThickMm));
    const dollyW = Math.max(48, Math.min(95, pNum.dollyBodyWidthMm));
    const crownR = Math.max(45, Math.min(260, pNum.dollyCrownRadiusMm));

    const alloyMap: Record<string, { label: string; yieldMpa: number }> = {
      'alu-1050': { label: '1050-O Coachbuilding Alu', yieldMpa: 105 },
      'alu-5052': { label: '5052-H32 Aluminium', yieldMpa: 200 },
      'mild-steel': { label: 'CR4 Mild Steel Skin', yieldMpa: 250 },
    };
    const mat = alloyMap[panelAlloy] ?? alloyMap['alu-1050'];

    const dollySpecMap: Record<string, { label: string; rhoGcm3: number; hrcSpec: string }> = {
      '4140-polished': { label: '4140 Chromoly (52 HRC)', rhoGcm3: 7.85, hrcSpec: '50–54 HRC Mirror Ra ≤ 0.2 µm' },
      '1018-case-hardened': { label: '1018 Case-Hardened', rhoGcm3: 7.85, hrcSpec: '56 HRC Case / Tough Core' },
      '6061-nonmar': { label: '6061-T6 Non-Marring Alu', rhoGcm3: 2.7, hrcSpec: '95 HB Anodized / Mirror Buffed' },
    };
    const dSpec = dollySpecMap[dollyMaterial] ?? dollySpecMap['4140-polished'];

    // Spring leaf mechanics (5160 / EN45 spring steel: E = 207,000 MPa, rho = 7850 kg/m^3)
    const leafI = (slapperW * Math.pow(slapperT, 3)) / 12; // mm^4
    const leafEI = 207000 * leafI; // N·mm^2
    const whipSpanMm = slapperLen * 0.72;
    const areaMm2 = slapperW * slapperT;
    const modalWhipHz = Number(
      (
        (Math.pow(1.875, 2) / (2 * Math.PI * Math.pow(whipSpanMm / 1000, 2))) *
        Math.sqrt((207e9 * (leafI * 1e-12)) / (7850 * (areaMm2 * 1e-6)))
      ).toFixed(1)
    );
    const bladeMassKg = 7.85e-6 * slapperLen * slapperW * slapperT;
    const effImpactMassKg = Number((0.24 * bladeMassKg + 0.14).toFixed(2));
    const slapperMassEachKg = Number((bladeMassKg + 0.22).toFixed(2));

    // Contoured Heel Dolly geometry & inertia ratio (L = 1.28 * W, H = 0.68 * W, fill factor 0.78)
    const dollyL = Math.round(dollyW * 1.28);
    const dollyH = Math.round(dollyW * 0.68);
    const dollyVolCm3 = (0.78 * dollyW * dollyL * dollyH) / 1000;
    const primaryDollyKg = Number(((dollyVolCm3 * dSpec.rhoGcm3) / 1000).toFixed(2));
    const inertiaRatio = Number((primaryDollyKg / Math.max(0.1, effImpactMassKg)).toFixed(2));

    const slapperCount = kitConfig === 'dolly-trio-only' ? 0 : 2;
    const dollyCount = kitConfig === 'slapper-pair-only' ? 0 : 3;
    const totalKitMassKg = Number(
      (slapperCount * slapperMassEachKg + dollyCount * primaryDollyKg * 0.85).toFixed(2)
    );

    // Impact kinetic energy at controlled 2.8 m/s planishing slap
    const slapEnergyJ = Number((0.5 * effImpactMassKg * 2.8 * 2.8).toFixed(2));

    if (dollyCount > 0 && inertiaRatio < 2.2) {
      warnings.push(
        `Dolly-to-slapper inertia ratio (${inertiaRatio}:1) is below 2.2:1; increase dolly width above ${fmtL(Math.round(dollyW * 1.18), 0)} or choose 4140 steel so the dolly rebounds cleanly without hand sting.`
      );
    }
    if (modalWhipHz < 28) {
      warnings.push(
        `Leaf spring blade whip frequency (${modalWhipHz} Hz) is quite soft for controlled planishing; shorten blade length below ${fmtL(Math.round(slapperLen * 0.88), 0)} or step leaf thickness up by 0.4 mm.`
      );
    }

    const kitLabel =
      kitConfig === 'complete-coachbuilding-kit'
        ? `5-Pc Kit (2× Slappers + 3× Dollies)`
        : kitConfig === 'slapper-pair-only'
          ? `2-Pc Matched Slapper Pair`
          : `3-Pc Crowned Dolly Trio`;

    const psSummary: ExtendedMachineSummary = {
      toolId: 'panel-slappers-dollies',
      title: 'Coachbuilding Panel-Beating Slappers, Spoons & Dollies',
      shortTitle: 'Slappers & Dollies',
      subtitle: `${kitLabel} · ${mat.label} · ${dSpec.label}`,
      viewportTitle: `${kitLabel} · R${fmtL(crownR, 0)} Crown`,
      viewportSubMeta: `· ${fmtL(slapperLen, 0)}×${fmtL(slapperW, 0)}×${fmtL(slapperT, 1)} Leaf · ${modalWhipHz} Hz Whip · Dolly ${primaryDollyKg} kg (${inertiaRatio}:1)`,
      exportSummary: `${kitLabel} · Dolly ${dollyL}×${dollyW}×${dollyH} mm · ${dSpec.label}`,
      slug: `panel-slappers-dollies-${kitConfig}`,
      diagramTitle: 'COACHBUILDING SLAPPERS, SPOONS & CROWNED DOLLIES — RS200 SKIN SET',
      diagramSubtitle:
        'Smooth & Cross-Scored Spring-Steel Slappers (left) · Contoured Heel, Toe & Curved Comma Dolly Profiles (right)',
      specCardTitle: 'Spring-Leaf Flexural Whip, Dolly Inertia Ratio & Crown Planishing Audit',
      shopNote:
        'Hold the dolly lightly against the underside just off-center from high spots ("off-dolly planishing") when leveling 1050-O aluminium—hitting directly over the crown stretches thin alloy rapidly.',
      kpis: [
        {
          label: 'Dolly Inertia & Mass',
          value: `${primaryDollyKg} kg (${inertiaRatio}:1)`,
          subtext: `${dSpec.label} · ${dollyL}×${dollyW}×${dollyH} mm`,
          accent: inertiaRatio >= 2.2 ? 'emerald' : 'amber',
        },
        {
          label: 'Leaf Spring Whip Mode',
          value: `${modalWhipHz} Hz`,
          subtext: `${fmtL(slapperLen, 0)}×${fmtL(slapperW, 0)}×${fmtL(slapperT, 1)} · ${slapEnergyJ} J/strike`,
          accent: modalWhipHz >= 28 ? 'blue' : 'amber',
        },
        {
          label: 'Working Crown & Faces',
          value: `R${fmtL(crownR, 0)} Crown`,
          subtext: `${dSpec.hrcSpec}`,
          accent: 'emerald',
        },
        {
          label: 'Complete Kit Mass',
          value: `${totalKitMassKg} kg`,
          subtext: `${slapperCount}× Slappers · ${dollyCount}× Dollies`,
          accent: 'slate',
        },
      ],
      specs: [
        {
          label: 'Matched Coachbuilding Kit',
          value: `${kitLabel} (${mat.label})`,
          highlight: 'blue',
        },
        {
          label: 'Spring-Steel Slappers (Smooth + Shrinking)',
          value: `5160 / EN45 Leaf (${fmtL(slapperLen, 0)} × ${fmtL(slapperW, 0)} × ${fmtL(slapperT, 1)} mm · EI ${(leafEI / 1e6).toFixed(2)} N·m²)`,
          highlight: 'emerald',
        },
        {
          label: 'CNC-Profiled Dolly Geometry',
          value: `Heel (${dollyL}×${dollyW}×${dollyH} mm), Low Toe & Curved Comma · Crown R${fmtL(crownR, 0)}`,
        },
        {
          label: 'Inertia & Rebound Mechanics',
          value: `Eff. Strike ${effImpactMassKg} kg vs Dolly ${primaryDollyKg} kg (${inertiaRatio}:1 Inertia Ratio)`,
        },
        {
          label: 'Surface Finish & Shrinking Texture',
          value: `Mirror Buffed Ra ≤ 0.2 µm Planisher + 1.5 mm Pitch Cross-Scored Shrinker`,
        },
      ],
      metrics: {
        kitConfig,
        dollyMaterial,
        slapperLen,
        slapperW,
        slapperT,
        dollyW,
        dollyL,
        dollyH,
        crownR,
        modalWhipHz,
        primaryDollyKg,
        effImpactMassKg,
        inertiaRatio,
        slapperCount,
        dollyCount,
      },
    };

    const psBom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName: '5160 / EN45 Spring-Steel Planishing Slapper Blade (Smooth Mirror Face)',
        qty: Math.max(1, slapperCount > 0 ? 1 : 0),
        material: '5160 / EN45 Spring Steel (48–52 HRC)',
        rawStockSize: `${fmtL(slapperLen + 20, 0)} × ${fmtL(slapperW, 0)} × ${fmtL(slapperT, 1)} Bar`,
        finishedSize: `${fmtL(slapperLen, 0)} Cranked Leaf · Radiused Edges R2.0 mm`,
        toleranceSpec: 'No sharp edge burrs; mirror buff lower striking face to Ra ≤ 0.2 µm',
        notes: 'Forged/bent 18° wrist-clearance crank near handle keeps knuckles clear of body panels',
      },
      {
        itemNo: 2,
        partName: 'Cross-Scored Shrinking Slapper Blade (Waffle / Rasp Face)',
        qty: Math.max(1, slapperCount > 1 ? 1 : 0),
        material: '5160 Spring Steel or Welded Bastard-File Face',
        rawStockSize: `${fmtL(slapperLen + 20, 0)} × ${fmtL(slapperW - 4, 0)} × ${fmtL(slapperT, 1)} Bar`,
        finishedSize: `1.5 mm pitch cross-scored pad on front 90 mm working zone`,
        toleranceSpec: 'Round tooth crests lightly with Scotch-Brite for aluminium (prevents deep gouging)',
        notes: 'Gathers stretched high spots cleanly before finishing with the smooth slapper',
      },
      {
        itemNo: 3,
        partName: 'CNC-Profiled Heel, Toe & Curved Comma Dolly Trio',
        qty: Math.max(1, dollyCount),
        material: dSpec.label,
        rawStockSize: `${dollyL} × ${dollyW} × ${dollyH} mm Block/Billet`,
        finishedSize: `Primary Crown R${fmtL(crownR, 0)} · Edge Radii R6 / R14 / R25 mm`,
        toleranceSpec: dSpec.hrcSpec,
        notes: 'Nested CNC plasma silhouettes from 40–50 mm billet or stacked laminated plates',
      },
      {
        itemNo: 4,
        partName: 'Ash / Walnut Slapper Grip Scales & Brass Compression Rivets',
        qty: Math.max(2, slapperCount * 2),
        material: 'Kiln-Dried Ash/Walnut + Ø5 mm Brass Loveless/Corby Rivets',
        rawStockSize: `2× 130 × ${fmtL(slapperW - 6, 0)} × 10 mm Scales per Slapper`,
        finishedSize: 'Contoured oval palm swell + Boiled Linseed Oil finish',
        toleranceSpec: 'Flush tang edges (zero proud metal step)',
        notes: 'Wood scales isolate hand vibration during long RS200 panel planishing sessions',
      },
      {
        itemNo: 5,
        partName: 'Flap-Wheel, Sisal & Green Rouge Mirror Polishing Kit',
        qty: 1,
        material: '240/400/800 Grit Belts + Sisal Buff + Green Dialux',
        rawStockSize: 'Consumable Finish Pack',
        finishedSize: 'Ra ≤ 0.2 µm zero-witness mirror surface across dollies & smooth slapper',
        toleranceSpec: 'Zero pitting or cross-scratches on working crowns',
        notes: 'Every micro-scratch on a dolly transfers directly into 1050-O aluminium skins',
      },
    ];

    const psOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'CNC Plasma / Bandsaw Slapper Leaves & Dolly Silhouettes',
        machine: '600×600 CNC Plasma + Bandsaw',
        workholding: 'Slat table / Vise',
        datumAndTolerance: `Slapper ${fmtL(slapperLen, 0)}×${fmtL(slapperW, 0)} · Dolly ${dollyL}×${dollyW}`,
        instruction: 'Cut the curved comma, heel, and toe dolly blanks plus slapper leaf tangs with generous grind allowance on working faces.',
      },
      {
        opNumber: 'OP 20',
        operation: 'Crank-Bend Spring Leaves, Score Shrinker & Shape Dolly Crowns',
        machine: 'Oxy-Torch / Forge + 2×72 Belt Grinder',
        workholding: 'Bench vise + magnetic chuck',
        datumAndTolerance: `18° handle crank · Dolly crown R${fmtL(crownR, 0)}`,
        instruction: 'Hot-form the 18° wrist crank in the slapper tangs, cross-score the shrinking face, and blend dolly crowns smoothly on a slack belt.',
      },
      {
        opNumber: 'OP 30',
        operation: 'Heat-Treat, Double-Temper & Mirror-Buff Working Surfaces',
        machine: 'Heat-Treat Kiln + Polishing Buffer',
        workholding: 'Hand fixture / Welding gloves',
        datumAndTolerance: `${dSpec.hrcSpec} · Spring 48–52 HRC`,
        instruction: 'Quench and temper to spring/dolly target hardness, progress grits from 240 to 1200, and buff to a true mirror finish.',
      },
      {
        opNumber: 'OP 40',
        operation: 'Rivet Wood Handle Scales & Test-Planish 1050-O Aluminium Coupon',
        machine: 'Assembly Bench + Shot Bag',
        workholding: 'Hardwood/leather shot bag',
        datumAndTolerance: `Zero witness marks · ${inertiaRatio}:1 clean rebound`,
        instruction: 'Epoxy and rivet grip scales flush; run an off-dolly planishing pass over a shot-bagged dome to verify zero edge dig-in.',
      },
    ];

    return makeBaseResult(
      'panel-slappers-dollies',
      psSummary,
      psBom,
      psOps,
      warnings,
      totalKitMassKg,
      TOOL_STEEL_DIE_HT,
      `${kitLabel} · ${dSpec.label}`,
      `Whip ${modalWhipHz} Hz · Dolly Ratio ${inertiaRatio}:1`,
      Number((slapEnergyJ / 10).toFixed(2))
    );
  }

  // =========================================================================
  // 17C-4. COMPOUND CLECO & EDGE-GRIP BODYWORK PLIERS
  // =========================================================================
  if (toolId === 'cleco-edge-pliers') {
    const plierStyle = pStr.plierStyle ?? 'matched-cleco-edge-pair';
    const clecoSize = pStr.clecoSize ?? '1-8-copper';
    const jawFinish = pStr.jawFinish ?? 'case-hardened-steel';
    const handleLen = Math.max(95, Math.min(175, pNum.handleLengthMm));
    const throatDepth = Math.max(18, Math.min(52, pNum.throatDepthMm));
    const plungerStroke = Math.max(6.0, Math.min(12.0, pNum.plungerStrokeMm));
    const pinDia = Math.max(5, Math.min(8, pNum.pinDiaMm));

    const clecoSpecMap: Record<
      string,
      { label: string; springForceN: number; forkSlotMm: number; collarPocketMm: number }
    > = {
      '3-32-silver': { label: '3/32" (#40 Silver)', springForceN: 115, forkSlotMm: 5.4, collarPocketMm: 16.5 },
      '1-8-copper': { label: '1/8" (#30 Copper)', springForceN: 145, forkSlotMm: 6.2, collarPocketMm: 18.0 },
      '5-32-black': { label: '5/32" (#20 Black)', springForceN: 185, forkSlotMm: 6.4, collarPocketMm: 18.5 },
      '3-16-brass': { label: '3/16" (#10 Brass)', springForceN: 225, forkSlotMm: 7.0, collarPocketMm: 19.5 },
      'edge-clamp-50': { label: 'Edge-Grip Clamps', springForceN: 265, forkSlotMm: 7.6, collarPocketMm: 22.5 },
    };
    const cSpec = clecoSpecMap[clecoSize] ?? clecoSpecMap['1-8-copper'];

    const toolCount = plierStyle === 'matched-cleco-edge-pair' ? 2 : 1;
    const forkArmMm = Math.max(22, throatDepth * 0.92);
    const mechAdv = Number(Math.max(2.6, Math.min(5.2, ((handleLen * 0.72) / forkArmMm) * 1.25)).toFixed(2));
    const handSqueezeN = Math.round(cSpec.springForceN / mechAdv);

    // Required handle spread to deliver full plunger travel
    const handleTipTravelMm = Number((plungerStroke * mechAdv).toFixed(1));
    const handleSpanOpenMm = Math.round(42 + handleTipTravelMm);

    // 4140 pivot pin double shear FOS
    const pinAreaMm2 = (Math.PI * pinDia * pinDia) / 4;
    const pinShearMpa = Math.round((cSpec.springForceN * 1.45) / (2 * pinAreaMm2));
    const pinFos = Number((415 / Math.max(1, pinShearMpa)).toFixed(1));

    const cheekPlateT = cSpec.springForceN >= 220 ? 5 : 4;
    const massEachKg = Number((0.18 + (handleLen / 125) * 0.08 * (cheekPlateT / 4)).toFixed(2));
    const totalMassKg = Number((massEachKg * toolCount).toFixed(2));

    if (handSqueezeN > 95) {
      warnings.push(
        `Single-hand squeeze load (${handSqueezeN} N) is high for repetitive panel clecoing; extend handle length above ${fmtL(Math.round(handleLen * 1.18), 0)} or shorten fork throat to ≤ ${fmtL(Math.round(throatDepth * 0.8), 0)}.`
      );
    }
    if (handleSpanOpenMm > 96) {
      warnings.push(
        `Open handle span (${handleSpanOpenMm} mm) is wide for one-handed palm grip; reduce plunger travel slightly or tune linkage ratio.`
      );
    }

    const styleTitle =
      plierStyle === 'matched-cleco-edge-pair'
        ? `Matched Pair (Std + Edge-Grip)`
        : plierStyle === 'angled-45-tight-access'
          ? `45° Tight-Access Pliers`
          : `Straight Ergonomic Pliers`;

    const cpSummary: ExtendedMachineSummary = {
      toolId: 'cleco-edge-pliers',
      title: 'Compound Cleco & Edge-Grip Bodywork Pliers',
      shortTitle: 'Cleco & Edge Pliers',
      subtitle: `${styleTitle} · ${cSpec.label} · ${jawFinish === 'brass-bush-fork' ? 'Brass-Lined Fork' : 'Hardened Steel Fork'}`,
      viewportTitle: `${styleTitle} · ${cSpec.label}`,
      viewportSubMeta: `· ${mechAdv}:1 Compound · Hand Grip ${handSqueezeN} N · Stroke ${fmtL(plungerStroke, 1)} · Open ${handleSpanOpenMm} mm`,
      exportSummary: `${styleTitle} · ${cheekPlateT} mm Plasma Cheeks · Fork Slot ${cSpec.forkSlotMm} mm`,
      slug: `cleco-edge-pliers-${plierStyle}`,
      diagramTitle: 'COMPOUND CLECO & EDGE-GRIP PLIERS — RAPID BODYWORK PINNING SET',
      diagramSubtitle:
        'Side Kinematics: Compound Plunger Cup & Fork Capture (left) · Straight, 45° Cranked & Edge-Grip Nose Profiles (right)',
      specCardTitle: 'Cleco Spring Compression, Ergonomic Hand Load & Fork Geometry Audit',
      shopNote:
        'Keep the plunger cup recessed 1.5 mm so the Cleco top head never slips sideways under full spring load, and add a light torsion return spring between handles.',
      kpis: [
        {
          label: 'Hand Squeeze Effort',
          value: `${handSqueezeN} N Grip`,
          subtext: `${cSpec.springForceN} N Cleco Load · ${mechAdv}:1 Ratio`,
          accent: handSqueezeN <= 85 ? 'emerald' : 'amber',
        },
        {
          label: 'Plunger Stroke & Span',
          value: `${fmtL(plungerStroke, 1)} Stroke`,
          subtext: `Open Palm Span ${handleSpanOpenMm} mm`,
          accent: handleSpanOpenMm <= 92 ? 'blue' : 'amber',
        },
        {
          label: 'Fork & Collar Seat',
          value: `${cSpec.forkSlotMm} mm Slot`,
          subtext: `Collar Seat Ø${cSpec.collarPocketMm} mm · Throat ${fmtL(throatDepth, 0)}`,
          accent: 'emerald',
        },
        {
          label: 'Set & Pivot Pin FOS',
          value: `${toolCount}× Tools (${totalMassKg} kg)`,
          subtext: `${cheekPlateT} mm Plasma Plates · Ø${pinDia} Pin ${pinFos}× FOS`,
          accent: 'slate',
        },
      ],
      specs: [
        {
          label: 'Cleco Plier Configuration',
          value: `${styleTitle} (${cSpec.label})`,
          highlight: 'blue',
        },
        {
          label: 'Compound Plunger Linkage',
          value: `${mechAdv}:1 Advantage · ${handSqueezeN} N Squeeze for ${cSpec.springForceN} N Spring Load`,
          highlight: 'emerald',
        },
        {
          label: 'Fork Slot & Recessed Cup Geometry',
          value: `Neck Slot ${cSpec.forkSlotMm} mm · Ø${cSpec.collarPocketMm} mm Seat · ${jawFinish === 'brass-bush-fork' ? 'C360 Brass Bush' : 'Hardened 4140'}`,
        },
        {
          label: 'CNC Plasma Plate & Pin Hardware',
          value: `2× ${cheekPlateT} mm Cheek Links + Ø${pinDia} mm H7 Dowel Pins (FOS ${pinFos}×)`,
        },
      ],
      metrics: {
        plierStyle,
        clecoSize,
        jawFinish,
        handleLen,
        throatDepth,
        plungerStroke,
        pinDia,
        cheekPlateT,
        forkSlotMm: cSpec.forkSlotMm,
        collarPocketMm: cSpec.collarPocketMm,
        springForceN: cSpec.springForceN,
        mechAdv,
        handSqueezeN,
        handleSpanOpenMm,
        pinFos,
        toolCount,
      },
    };

    const cpBom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName: `CNC-Plasma Cut Compound Plier Handle & Cheek Blanks (${toolCount}× Tool Set)`,
        qty: toolCount * 4,
        material: `${cheekPlateT} mm CR4 Mild Steel or 4140 Plate`,
        rawStockSize: `260 × 180 × ${cheekPlateT} mm Nest Sheet`,
        finishedSize: `${fmtL(handleLen, 0)} Handle Arms + Compound Pivot Links`,
        toleranceSpec: `Ream Ø${pinDia} mm H7 pivot bores after CNC plasma cutting`,
        notes: 'Cut straight and 45° offset head pairs on the same 600×600 plasma sheet',
      },
      {
        itemNo: 2,
        partName: 'U-Fork Cleco Collar Cradle & Recessed Plunger Cup',
        qty: toolCount * 2,
        material: jawFinish === 'brass-bush-fork' ? '4140 Carrier + C360 Brass Collar Insert' : '4140 Case-Hardened Steel',
        rawStockSize: `2× 35 × ${fmtL(throatDepth + 16, 0)} × 6 mm Stock`,
        finishedSize: `${cSpec.forkSlotMm} mm U-slot · Ø${cSpec.collarPocketMm} mm counterbored cup`,
        toleranceSpec: '1.5 mm deep cup pocket centers plunger stem positively',
        notes: 'Stepped U-fork captures both standard skin Clecos and edge-grip clamp shoulders',
      },
      {
        itemNo: 3,
        partName: 'Hardened 4140 Dowel Pivot Pins & Return Torsion Spring',
        qty: toolCount * 3,
        material: `Ø${pinDia} mm 4140 Dowels + Ø1.2 mm Music Wire Spring`,
        rawStockSize: `Ø${pinDia} × 18 mm Pins + Torsion Coil`,
        finishedSize: `Double-shear pin FOS ${pinFos}×`,
        toleranceSpec: 'H7/g6 smooth pivot action with zero fork side-slop',
        notes: 'Torsion spring automatically returns jaws open for single-handed Cleco loading',
      },
      {
        itemNo: 4,
        partName: 'Dual-Layer Plastisol / Textured Grip Sleeves',
        qty: toolCount * 2,
        material: 'Non-Slip Vinyl Dip or Adhesive Heat-Shrink',
        rawStockSize: `${Math.round(handleLen * 0.72)} mm Sleeves`,
        finishedSize: `Ergonomic ${handleSpanOpenMm} mm max open palm reach`,
        toleranceSpec: 'Radius handle tangs R2.5 mm before dipping',
        notes: 'Use bright orange/blue grips so Cleco pliers stand out on the workshop bench',
      },
      {
        itemNo: 5,
        partName: 'Matched Cleco Storage Rail / Bench Magnetic Tray',
        qty: 1,
        material: '1.5 mm Aluminium Angle + N52 Magnet Strip',
        rawStockSize: '200 × 35 × 25 mm Channel',
        finishedSize: `Holds 25× ${cSpec.label} Clecos + Pliers`,
        toleranceSpec: 'Deburred edges',
        notes: 'Keeps pliers and fasteners together right at the RS200 buck or welding table',
      },
    ];

    const cpOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'CNC Plasma Cut Cheek Links, Handle Tangs & Fork Blanks',
        machine: '600×600 CNC Plasma Table',
        workholding: 'Water-tray slat bed',
        datumAndTolerance: `${cheekPlateT} mm Plate · Pilot holes Ø${pinDia - 1} mm`,
        instruction: 'Cut the nested straight/45°/edge-grip blanks cleanly and dress dross edges flat.',
      },
      {
        opNumber: 'OP 20',
        operation: 'Mill U-Fork Slot, Recessed Plunger Cup & Ream Pivot Bores',
        machine: 'Mill / Drill Press',
        workholding: 'Machine vise',
        datumAndTolerance: `Slot ${cSpec.forkSlotMm} mm · Cup Ø${cSpec.collarPocketMm} mm · Bores Ø${pinDia} H7`,
        instruction: 'Endmill the fork capture slot, counterbore the 1.5 mm deep plunger cup pocket, and stack-ream all pivot bores.',
      },
      {
        opNumber: 'OP 30',
        operation: 'Harden / Fit Brass Fork Pads & Radius Handle Edges',
        machine: 'Torch + Belt Grinder',
        workholding: 'Pliers / Vise',
        datumAndTolerance: 'Smooth burr-free fork seat',
        instruction: 'Case-harden steel forks or braze/screw brass inserts, and radius handle grips R2.5 mm.',
      },
      {
        opNumber: 'OP 40',
        operation: 'Pin Compound Linkage, Fit Torsion Spring & Test Clecos',
        machine: 'Assembly Bench',
        workholding: 'Soft vise',
        datumAndTolerance: `Full ${fmtL(plungerStroke, 1)} travel @ ${handSqueezeN} N grip`,
        instruction: `Assemble Ø${pinDia} dowel pins and spring; cycle 10× ${cSpec.label} fasteners through twin 1.2 mm coupons to verify smooth release.`,
      },
    ];

    return makeBaseResult(
      'cleco-edge-pliers',
      cpSummary,
      cpBom,
      cpOps,
      warnings,
      totalMassKg,
      TOOL_STEEL_DIE_HT,
      `${styleTitle} · ${cSpec.label}`,
      `${mechAdv}:1 Ratio · ${handSqueezeN} N Squeeze`,
      Number((cSpec.springForceN / 1000).toFixed(2))
    );
  }

  // =========================================================================
  // 17C-5. SHEET-METAL FLUTING & CURVED-FLANGE SHRINKING PLIERS
  // =========================================================================
  if (toolId === 'fluting-shrinking-pliers') {
    const fluterSet = pStr.fluterSet ?? 'matched-fluter-pair';
    const sheetAlloy = pStr.sheetAlloy ?? 'alu-1050';
    const jawMaterial = pStr.jawMaterial ?? 'brass-c360';
    const flangeH = Math.max(8, Math.min(32, pNum.flangeHeightMm));
    const curveR = Math.max(55, Math.min(600, pNum.curveRadiusMm));
    const sheetT = Math.max(0.6, Math.min(1.8, pNum.sheetThickMm));
    const flutePitch = Math.max(10, Math.min(28, pNum.flutePitchMm));
    const handleLen = Math.max(110, Math.min(195, pNum.handleLengthMm));

    const alloyMap: Record<string, { label: string; yieldMpa: number; minRadMult: number }> = {
      'alu-1050': { label: '1050-O Coachbuilding Alu', yieldMpa: 105, minRadMult: 0.5 },
      'alu-5052': { label: '5052-H32 Aluminium', yieldMpa: 200, minRadMult: 1.0 },
      'mild-steel': { label: 'CR4 Mild Steel Flange', yieldMpa: 250, minRadMult: 1.0 },
    };
    const mat = alloyMap[sheetAlloy] ?? alloyMap['alu-1050'];

    const toolCount = fluterSet === 'matched-fluter-pair' ? 2 : 1;
    const jawThroatMm = fluterSet === 'deep-arch-fluter' ? Math.max(30, flangeH + 10) : Math.max(22, flangeH + 6);

    // Exact curved flange arc-length strain & parabolic tuck depth:
    // Strain = h_f / R_c ; Excess arc per flute pitch = P * (h_f / R_c)
    const flangeStrainPct = Number(((flangeH / curveR) * 100).toFixed(2));
    const shrinkPerFluteMm = Number((flutePitch * (flangeH / curveR)).toFixed(2));
    // From parabolic arc excess dL = 8 * d^2 / (3 * P) => d = sqrt(3 * P * dL / 8)
    const fluteDepthMm = Number(Math.sqrt((3 * flutePitch * shrinkPerFluteMm) / 8).toFixed(2));
    const flutesPer300Mm = Math.max(4, Math.round(300 / flutePitch));

    // Plastic bending moment across flange height h_f to press one central flute crimp
    const bendMomentNmm = Math.round((1.35 * mat.yieldMpa * flangeH * sheetT * sheetT) / 4);
    const nosePressForceN = Math.round((4 * bendMomentNmm) / flutePitch + 180);

    // Compound 4-bar linkage advantage
    const mechAdv = Number(Math.max(7.0, Math.min(14.0, ((handleLen * 0.76) / 10.5) * 0.9)).toFixed(1));
    const handGripN = Math.round(nosePressForceN / mechAdv);

    // Safe nose radius >= max(1.8, minRadMult * t)
    const bladeNoseR = Number(Math.max(1.8, mat.minRadMult * sheetT * 1.4).toFixed(2));

    // 4140 pivot pins (Ø6 mm) double-shear check
    const pinDia = nosePressForceN > 2400 ? 7 : 6;
    const pinAreaMm2 = (Math.PI * pinDia * pinDia) / 4;
    const pinShearMpa = Math.round((nosePressForceN * 1.45) / (2 * pinAreaMm2));
    const pinFos = Number((415 / Math.max(1, pinShearMpa)).toFixed(1));

    const cheekPlateT = nosePressForceN > 2200 ? 5 : 4;
    const massEachKg = Number((0.26 + (handleLen / 140) * 0.12 * (cheekPlateT / 4)).toFixed(2));
    const totalMassKg = Number((massEachKg * toolCount).toFixed(2));

    if (fluteDepthMm > flutePitch * 0.42) {
      warnings.push(
        `Required single-flute tuck depth (${fmtL(fluteDepthMm, 2)}) exceeds 42% of anvil pitch (${fmtL(flutePitch, 0)}); form smaller progressive flutes closer together or pre-stretch/shrink gradually to avoid edge splitting.`
      );
    }
    if (handGripN > 220) {
      warnings.push(
        `Required hand squeeze (${handGripN} N) is heavy for repeated fluting on ${fmtL(sheetT, 1)} ${mat.label}; reduce flute pitch slightly or extend handles to ≥ ${fmtL(Math.min(195, Math.round(handleLen * 1.2)), 0)}.`
      );
    }

    const setTitle =
      fluterSet === 'matched-fluter-pair'
        ? `Matched Pair (12 & 22 mm)`
        : fluterSet === 'narrow-rib-fluter'
          ? `Narrow 12 mm Rib Fluter`
          : `Deep-Throat Wheel-Arch Fluter`;

    const fpSummary: ExtendedMachineSummary = {
      toolId: 'fluting-shrinking-pliers',
      title: 'Sheet-Metal Fluting & Curved-Flange Shrinking Pliers',
      shortTitle: 'Fluting Pliers',
      subtitle: `${setTitle} · ${mat.label} ${fmtL(sheetT, 1)} · ${jawMaterial === 'brass-c360' ? 'C360 Brass Faces' : '4140 Polished Faces'}`,
      viewportTitle: `${setTitle} · R${fmtL(curveR, 0)} Sweep`,
      viewportSubMeta: `· Tuck Depth ${fmtL(fluteDepthMm, 2)} @ Pitch ${fmtL(flutePitch, 0)} · ${mechAdv}:1 Compound · Grip ${handGripN} N`,
      exportSummary: `${setTitle} · ${cheekPlateT} mm Plasma Cheeks · Pitch ${flutePitch} mm`,
      slug: `fluting-shrinking-pliers-${fluterSet}`,
      diagramTitle: 'COMPOUND FLUTING & SHRINKING PLIERS — CURVED FLANGE GATHERING SET',
      diagramSubtitle:
        'Side Kinematics: Dual-Anvil Posts & Central Nose Blade (left) · Curved Flange Shrink Geometry & Matched Narrow/Wide Heads (right)',
      specCardTitle: 'Curved Flange Arc Strain, Parabolic Tuck Depth & Compound Leverage Audit',
      shopNote:
        'Always crimp flutes stopping 3–4 mm short of the bend line corner so the skin contour stays completely smooth without dimpling the visible outer radius.',
      kpis: [
        {
          label: 'Arc Shrink & Flute Tuck',
          value: `${fmtL(fluteDepthMm, 2)} Tuck`,
          subtext: `${shrinkPerFluteMm} mm shrink/flute · ${flangeStrainPct}% strain`,
          accent: fluteDepthMm <= flutePitch * 0.42 ? 'emerald' : 'amber',
        },
        {
          label: 'Compound Press & Grip',
          value: `${handGripN} N Grip`,
          subtext: `${nosePressForceN} N Blade Force · ${mechAdv}:1 Ratio`,
          accent: handGripN <= 210 ? 'blue' : 'amber',
        },
        {
          label: 'Flute Spacing & Nose R',
          value: `${flutesPer300Mm}× / 300 mm`,
          subtext: `Pitch ${fmtL(flutePitch, 0)} · Nose R${fmtL(bladeNoseR, 2)}`,
          accent: 'emerald',
        },
        {
          label: 'Matched Set & Pin FOS',
          value: `${toolCount}× Tools (${totalMassKg} kg)`,
          subtext: `${cheekPlateT} mm Plasma Plates · Ø${pinDia} Pin ${pinFos}× FOS`,
          accent: 'slate',
        },
      ],
      specs: [
        {
          label: 'Fluting Plier Configuration',
          value: `${setTitle} (${jawMaterial === 'brass-c360' ? 'Bolt-On C360 Brass' : 'Mirror 4140 Steel'})`,
          highlight: 'blue',
        },
        {
          label: 'Curved Flange Geometric Shrinkage',
          value: `Flange ${fmtL(flangeH, 0)} @ R${fmtL(curveR, 0)} → ${shrinkPerFluteMm} mm/flute (${fmtL(fluteDepthMm, 2)} tuck depth)`,
          highlight: 'emerald',
        },
        {
          label: 'Twin-Post Anvil & Central Forming Nose',
          value: `Span ${fmtL(flutePitch, 0)} · Nose R${fmtL(bladeNoseR, 2)} · Throat ${fmtL(jawThroatMm, 0)}`,
        },
        {
          label: 'CNC Plasma Cheek Links & Dowel Pins',
          value: `2× ${cheekPlateT} mm Links + Ø${pinDia} mm H7 Dowels (FOS ${pinFos}×)`,
        },
      ],
      metrics: {
        fluterSet,
        sheetAlloy,
        jawMaterial,
        flangeH,
        curveR,
        sheetT,
        flutePitch,
        handleLen,
        jawThroatMm,
        flangeStrainPct,
        shrinkPerFluteMm,
        fluteDepthMm,
        flutesPer300Mm,
        nosePressForceN,
        mechAdv,
        handGripN,
        bladeNoseR,
        pinDia,
        pinFos,
        cheekPlateT,
        toolCount,
      },
    };

    const fpBom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName: `CNC-Plasma Cut Compound Cheek Links & Handle Tangs (${toolCount}× Tool Set)`,
        qty: toolCount * 4,
        material: `${cheekPlateT} mm CR4 Mild Steel or 4140 Plate`,
        rawStockSize: `280 × 200 × ${cheekPlateT} mm Sheet Nest`,
        finishedSize: `${fmtL(handleLen, 0)} Handle Arms + 4-Bar Linkage Plates`,
        toleranceSpec: `Ream Ø${pinDia} mm H7 pivot bores after cutting`,
        notes: 'Uses same compound handle architecture as matched hand seamers for consistent ergonomics',
      },
      {
        itemNo: 2,
        partName: 'Twin-Post Curved Anvil Carrier & Single Central Nose Blade',
        qty: toolCount * 2,
        material: jawMaterial === 'brass-c360' ? 'C360 Brass Anvil/Blade on Steel Carrier' : '4140 Polished Steel',
        rawStockSize: `2× ${fmtL(flutePitch + 12, 0)} × ${fmtL(jawThroatMm + 16, 0)} × 12 mm`,
        finishedSize: `Anvil Pitch ${fmtL(flutePitch, 0)} · Central Blade Nose R${fmtL(bladeNoseR, 2)}`,
        toleranceSpec: 'Mirror polish R-tips smooth so soft 1050-O aluminium never galls or tears',
        notes: 'Includes narrow 12 mm pitch head for tight bulkhead holes and 22 mm head for arch sweeps',
      },
      {
        itemNo: 3,
        partName: 'Adjustable Flange-Depth Witness Stop Bar',
        qty: toolCount,
        material: '1018 Steel Strip + M4 Brass Thumbscrew',
        rawStockSize: `25 × 12 × 3 mm`,
        finishedSize: `Stops flute 3–4 mm clear of main panel bend corner`,
        toleranceSpec: 'Positive depth repeat ±0.3 mm',
        notes: 'Prevents accidentally squeezing right into the outer panel skin radius',
      },
      {
        itemNo: 4,
        partName: '4140 Hardened Dowel Pivot Pins & Return Torsion Spring',
        qty: toolCount * 4,
        material: `Ø${pinDia} mm 4140 Ground Dowels + Ø1.2 mm Spring Wire`,
        rawStockSize: `Ø${pinDia} × 22 mm Pins`,
        finishedSize: `Double-shear pin FOS ${pinFos}×`,
        toleranceSpec: 'Zero lateral jaw twist under peak crimp load',
        notes: 'Fit 0.2 mm bronze thrust shims on either side of the nose blade',
      },
      {
        itemNo: 5,
        partName: 'Dipped Comfort Grips',
        qty: toolCount * 2,
        material: 'Plastisol Dip / Heavy Heat-Shrink',
        rawStockSize: `${Math.round(handleLen * 0.72)} mm Sleeves`,
        finishedSize: 'Textured non-slip handles',
        toleranceSpec: 'R2.5 mm chamfered tang edges',
        notes: 'Color-code narrow vs wide fluter heads for quick grab during wheel-arch fitting',
      },
    ];

    const fpOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'CNC Plasma Cut Cheek Links, Handle Arms & Jaw Carriers',
        machine: '600×600 CNC Plasma Table',
        workholding: 'Water-tray slat bed',
        datumAndTolerance: `${cheekPlateT} mm Links · Pilot holes Ø${pinDia - 1} mm`,
        instruction: 'Cut nested cheek links and handles cleanly; ream all 4-bar pivot bores stack-clamped.',
      },
      {
        opNumber: 'OP 20',
        operation: 'Turn & Polish Twin Cylindrical Anvil Posts & Central Nose Blade',
        machine: 'Lathe + Mill',
        workholding: 'Collet / Vise',
        datumAndTolerance: `Anvil Pitch ${fmtL(flutePitch, 0)} · Nose R${fmtL(bladeNoseR, 2)}`,
        instruction: 'Turn twin Ø6/8 mm brass or hardened 4140 anvil posts and grind the matching central forming blade nose smooth.',
      },
      {
        opNumber: 'OP 30',
        operation: 'Assemble Compound Linkage, Depth Stop & Return Spring',
        machine: 'Assembly Bench',
        workholding: 'Soft vise',
        datumAndTolerance: `Central blade aligned dead mid-span (${fmtL(flutePitch / 2, 1)} each side)`,
        instruction: 'Shim the central nose blade dead-center between the twin anvil posts and fit the 3 mm corner-clearance depth stop.',
      },
      {
        opNumber: 'OP 40',
        operation: 'Test-Flute Curved Flange Coupon on Target Sweep Radius',
        machine: 'Bench / Hand',
        workholding: 'Hand-held over buck',
        datumAndTolerance: `${fmtL(fluteDepthMm, 2)} tuck depth · Zero outer-skin dimpling`,
        instruction: `Crimp ${flutesPer300Mm} evenly spaced flutes along a 300 mm ${mat.label} flange and verify smooth fit against a R${fmtL(curveR, 0)} template.`,
      },
    ];

    return makeBaseResult(
      'fluting-shrinking-pliers',
      fpSummary,
      fpBom,
      fpOps,
      warnings,
      totalMassKg,
      TOOL_STEEL_DIE_HT,
      `${setTitle} · R${fmtL(curveR, 0)} Flange`,
      `Tuck ${fmtL(fluteDepthMm, 2)} @ ${handGripN} N Grip`,
      Number((nosePressForceN / 1000).toFixed(2))
    );
  }

  // =========================================================================
  // 17D. TUBE CENTERLINE SADDLE PROTRACTOR & CLOCKING CLAMP
  // =========================================================================
  if (toolId === 'tube-saddle-protractor') {
    const clampStyle = pStr.clampStyle ?? 'chain-strap-vise';
    const dialType = pStr.dialType ?? 'engraved-vernier-inclinometer';
    const minTubeOd = Math.max(12.0, pNum.minTubeOdMm);
    const maxTubeOd = Math.max(minTubeOd + 6, pNum.maxTubeOdMm);
    const vAngleDeg = Math.max(60, Math.min(120, pNum.vAngleDeg));
    const dialDia = Math.max(60, pNum.dialRingDiaMm);
    const scribeReach = Math.max(40, pNum.scribeReachMm);
    const clockTargetDeg = Math.max(0, Math.min(180, pNum.clockTargetDeg));

    const halfVRad = (vAngleDeg * Math.PI) / 360;
    const sinHalfV = Math.sin(halfVRad);
    const cosHalfV = Math.cos(halfVRad);

    // Self-centering V-saddle geometry
    const minCenterHeightFromApex = Number((minTubeOd / (2 * sinHalfV)).toFixed(2));
    const maxCenterHeightFromApex = Number((maxTubeOd / (2 * sinHalfV)).toFixed(2));
    const centerShiftTravelMm = Number((maxCenterHeightFromApex - minCenterHeightFromApex).toFixed(2));
    const saddleMouthW = Number((maxTubeOd * cosHalfV * 1.18).toFixed(1));
    const apexReliefSlotW = Number(Math.max(4.0, Math.min(minTubeOd * 0.42, 12.0)).toFixed(1));
    const minContactWidth = Number((minTubeOd * cosHalfV).toFixed(1));

    // Protractor scale & circumferential wrap-arc lookup
    const degTickSpacingMm = Number(((Math.PI * dialDia) / 360).toFixed(3));
    const maxTubeCircMm = Number((Math.PI * maxTubeOd).toFixed(1));
    const targetWrapArcMaxMm = Number(((maxTubeCircMm * clockTargetDeg) / 360).toFixed(2));
    const targetWrapArcMinMm = Number((((Math.PI * minTubeOd) * clockTargetDeg) / 360).toFixed(2));
    const saddleBodyLen = Math.round(Math.max(76, dialDia * 0.85));
    const saddleBodyW = Math.round(Math.max(saddleMouthW + 22, dialDia * 0.72));
    const saddlePlateT = 6;
    const massKg = Number((0.42 + (saddleBodyLen * saddleBodyW * 0.00018) + (dialDia / 96) * 0.25).toFixed(2));

    if (apexReliefSlotW >= minContactWidth * 0.9) {
      warnings.push(
        `Apex relief slot (${fmtL(apexReliefSlotW, 1)}) approaches minimum tube tangent span (${fmtL(minContactWidth, 1)}); narrow relief slot to ≤ 4 mm so small Ø${fmtL(minTubeOd, 1)} tube seats firmly on both V flanks.`
      );
    }
    if (degTickSpacingMm < 0.62) {
      warnings.push(
        `Degree tick spacing (${degTickSpacingMm} mm/deg) on Ø${fmtL(dialDia, 0)} dial is tight for shop visibility; increase dial OD to ≥ ${fmtL(Math.ceil((0.7 * 360) / Math.PI / 4) * 4, 0)} for crisp 1° graduation.`
      );
    }
    if (clampStyle === 'magnetic-v-pod' && maxTubeOd >= 76) {
      warnings.push(
        `Magnetic V-pod works only on carbon/4130 steel; for 304 stainless exhaust or aluminum boost tubes, switch to the Quick-Release Strap Saddle.`
      );
    }

    const ptSummary: ExtendedMachineSummary = {
      toolId: 'tube-saddle-protractor',
      title: 'Tube Centerline Saddle Protractor & Clocking Clamp',
      shortTitle: 'Tube Saddle Protractor',
      subtitle: `${vAngleDeg}° V-Saddle · Ø${fmtL(minTubeOd, 1)}–${fmtL(maxTubeOd, 1)} · Dial Ø${fmtL(dialDia, 0)} (${clockTargetDeg}° Ref)`,
      viewportTitle: `Tube Saddle Protractor (Ø${fmtL(minTubeOd, 1)}–${fmtL(maxTubeOd, 1)} · ${vAngleDeg}° V)`,
      viewportSubMeta: `· ΔCenter ${fmtL(centerShiftTravelMm, 1)} · ${degTickSpacingMm} mm/deg Scale · ${clockTargetDeg}° Arc ${fmtL(targetWrapArcMaxMm, 1)}`,
      exportSummary: `Ø${fmtL(minTubeOd, 1)}–${fmtL(maxTubeOd, 1)} · ${vAngleDeg}° V-Saddle · Ø${fmtL(dialDia, 0)} Dial`,
      slug: `tube-saddle-protractor-${Math.round(minTubeOd)}-${Math.round(maxTubeOd)}mm`,
      diagramTitle: 'TUBE CENTERLINE SADDLE PROTRACTOR — SELF-CENTERING V-DATUM & 360° CLOCKING DIAL',
      diagramSubtitle: 'End Elevation: Self-Centering V-Saddle Apex, Clamp Mechanism & Rotating 360° Protractor (left) · Side View: Sliding Centerline Scriber & Inclinometer Pad (right)',
      specCardTitle: 'Self-Centering V-Geometry, Graduation & Wrap-Arc Audit',
      shopNote:
        'Zero the digital inclinometer cube on the machined top flat of the V-saddle before unclamping from Bend 1, then rotate tube until Bend 2 / Notch B reads exact clocking target angle.',
      kpis: [
        { label: 'Self-Center Tube Range', value: `${fmtL(minTubeOd, 1)}–${fmtL(maxTubeOd, 1)}`, subtext: `${vAngleDeg}° V-Saddle · Mouth ${fmtL(saddleMouthW, 1)}`, accent: 'blue' },
        { label: '1° Tick Resolution', value: `${degTickSpacingMm} mm/deg`, subtext: `Dial Ø${fmtL(dialDia, 0)} · ±0.5° Vernier`, accent: degTickSpacingMm >= 0.62 ? 'emerald' : 'amber' },
        { label: `${clockTargetDeg}° Clock Wrap Arc`, value: `${fmtL(targetWrapArcMaxMm, 1)}`, subtext: `@ Ø${fmtL(maxTubeOd, 1)} (${fmtL(targetWrapArcMinMm, 1)} @ min OD)`, accent: 'slate' },
        { label: 'Centerline Slide Travel', value: `${fmtL(centerShiftTravelMm, 1)}`, subtext: `Scribe Reach ${fmtL(scribeReach, 0)} · ${massKg} kg`, accent: 'emerald' },
      ],
      specs: [
        { label: 'Self-Centering V-Saddle Frame', value: `Twin ${vAngleDeg}° CNC Aluminum/Steel V-Cheeks (${fmtL(saddleMouthW, 1)} Mouth · ${fmtL(apexReliefSlotW, 1)} Apex Slot)`, highlight: 'blue' },
        { label: '360° Protractor & Pointer', value: `Laser-Etched Ø${fmtL(dialDia, 0)} Aluminum Ring (${degTickSpacingMm} mm/deg) + Zero-Play Vernier Pointer`, highlight: 'emerald' },
        { label: 'Workpiece Clamping System', value: clampStyle === 'magnetic-v-pod' ? 'Dual 18 kg N52 Neodymium V-Magnets (Non-Marring Carbon/4130)' : clampStyle === 'twin-v-thumbscrew' ? 'Pivoting Yoke Frame + Brass-Tipped M8 Thumbscrew' : 'Quick-Cam Nylon/Roller Strap + Urethane Saddle Pads' },
        { label: 'Centerline Scriber & Notch Arm', value: `Slotted ${fmtL(scribeReach, 0)} Stainless Rule + Replaceable Carbide Scriber Tip` },
        { label: 'Datum & Level Interface', value: dialType === 'engraved-vernier-inclinometer' ? 'Machined 65×22 mm Steel Top Flat (Fits Magnetic Digital Cube)' : 'Dual-Axis Rotating Gravity Vial + Knurled Lock Knob' },
        { label: 'V-Apex Geometry Check', value: `Tube CL Offset ${fmtL(minCenterHeightFromApex, 1)} to ${fmtL(maxCenterHeightFromApex, 1)} from V-Apex (Exact Coaxial Datum)` },
      ],
      metrics: {
        clampStyle,
        dialType,
        minTubeOd,
        maxTubeOd,
        vAngleDeg,
        dialDia,
        scribeReach,
        clockTargetDeg,
        saddleMouthW,
        apexReliefSlotW,
        centerShiftTravelMm,
        degTickSpacingMm,
        targetWrapArcMaxMm,
        saddleBodyLen,
        saddleBodyW,
        saddlePlateT,
      },
    };

    const ptBom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName: 'Twin Self-Centering V-Saddle Cheek Plates & Top Datum Bar',
        qty: 2,
        material: `6 mm 6061-T6 Aluminum / Mild Steel Plates + 22×65 mm Steel Top Pad`,
        rawStockSize: `2× ${fmtL(saddleBodyW, 0)} × ${fmtL(saddleBodyLen * 0.72, 0)} × 6 mm`,
        finishedSize: `${vAngleDeg}° V-notch (${fmtL(saddleMouthW, 1)} mouth) aligned coaxial to centerline slot`,
        toleranceSpec: 'V-flanks symmetric to centerline datum slot ≤ 0.05 mm',
        notes: 'Laser-etch central alignment notch right above the V-apex so you can sight chalk/scribe marks directly',
      },
      {
        itemNo: 2,
        partName: '360° Rotating Protractor Dial Plate & Knurled Friction Ring',
        qty: 1,
        material: '3 mm Anodized Aluminum / Stainless Ring + Brass Lock Thumbscrew',
        rawStockSize: `Ø${fmtL(dialDia + 6, 0)} × 3 mm Disc`,
        finishedSize: `Ø${fmtL(dialDia, 0)} graduated 0°–180°–0° & 0°–360° (${degTickSpacingMm} mm/deg)`,
        toleranceSpec: 'Runout on center pivot boss ≤ 0.05 mm',
        notes: 'Use rotary laser/etching or print a 1:1 laminated vinyl degree ring bonded to aluminum disc',
      },
      {
        itemNo: 3,
        partName: 'Adjustable Centerline Scriber Arm & Carbide Tip Holder',
        qty: 1,
        material: `15×4 mm Stainless Bar + Hardened Carbide Scribe Pin + M5 Lock Knob`,
        rawStockSize: `${fmtL(scribeReach + 35, 0)} × 15 × 4 mm Bar`,
        finishedSize: `Slots over ${fmtL(centerShiftTravelMm + 18, 0)} vertical range to track tube OD centerline`,
        toleranceSpec: 'Zero side-play in guide slot (glide fit ±0.03 mm)',
        notes: 'Allows scribing exact 0°, 90°, and 180° axial centerlines directly down the side of any clamped tube',
      },
      {
        itemNo: 4,
        partName: clampStyle === 'magnetic-v-pod' ? 'Twin N52 Magnet Pockets & Brass Retention Pins' : clampStyle === 'twin-v-thumbscrew' ? 'Swinging U-Yoke & Brass-Tipped M8 Clamp Screw' : 'Cam-Buckle Nylon Strap & Saddle Guide Slots',
        qty: 1,
        material: clampStyle === 'magnetic-v-pod' ? '2× Ø20×6 mm N52 Magnets' : 'Steel/Aluminum Yoke + Brass Tip / 25 mm Cam Strap',
        rawStockSize: clampStyle === 'magnetic-v-pod' ? '2× Ø20 mm Discs' : '300 mm Strap or M8×80 Screw',
        finishedSize: `Locks securely onto Ø${fmtL(minTubeOd, 1)}–${fmtL(maxTubeOd, 1)} tube without slip`,
        toleranceSpec: 'Non-marring contact faces on polished exhaust & chromoly tubing',
        notes: 'Strap mode grips aluminum, titanium, and 304SS effortlessly; magnet mode snaps onto steel cages instantly',
      },
      {
        itemNo: 5,
        partName: dialType === 'engraved-vernier-inclinometer' ? 'Machined Ferrous Top Flat (Digital Cube Seat)' : 'Gravity Vial Pointer Needle & Pivot Bearing',
        qty: 1,
        material: '1018 Steel Datum Bar (22×65×8 mm) + 608ZZ / Bronze Dial Bearing',
        rawStockSize: '65 × 22 × 8 mm Precision Flat',
        finishedSize: 'Parallel to V-bisector within 0.05° across entire OD span',
        toleranceSpec: 'Machined flat square to V-saddle cheeks ≤ 0.05 mm',
        notes: 'Provides an instant magnetic dock for standard 50×50 mm digital angle cubes',
      },
    ];

    const ptOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'Cut Twin V-Saddle Cheek Plates & Sighting Datum Slots',
        machine: 'CNC Laser / Waterjet / Mill',
        workholding: 'Pair-clamped blank',
        datumAndTolerance: `${vAngleDeg}° V-angle ±0.1°; centerline notch ≤ 0.05 mm`,
        instruction: 'Cut both V-saddle plates together in one clamping so left and right V-flanks are dead-symmetric about the centerline plane.',
      },
      {
        opNumber: 'OP 20',
        operation: 'Machine Steel Top Inclinometer Flat & Dial Pivot Boss',
        machine: 'Milling Machine + Lathe',
        workholding: 'Mill vise on parallels',
        datumAndTolerance: 'Top flat perpendicular to V-bisector ≤ 0.05°',
        instruction: 'Mill the steel top bar square and bolt/pin it between the V-cheeks while verifying symmetry on a precision ground reference pin.',
      },
      {
        opNumber: 'OP 30',
        operation: 'Engrave 360° Protractor Ring, Fit Vernier & Carbide Scriber Arm',
        machine: 'Rotary Table / Laser Engraver',
        workholding: 'Mandrel arbor',
        datumAndTolerance: `Ø${fmtL(dialDia, 0)} dial · ${degTickSpacingMm} mm/deg ticks`,
        instruction: 'Engrave 1° and 5°/10° major ticks around the 360° ring, fit the friction lock knob, and lap the sliding centerline scriber arm.',
      },
      {
        opNumber: 'OP 40',
        operation: 'Calibrate Zero Reference on Ground Bar & Test Clocking Transfer',
        machine: 'Inspection Surface Plate',
        workholding: 'Ø25 / Ø50 mm test tubes',
        datumAndTolerance: `Repeatable clocking ≤ ±0.25° across Ø${fmtL(minTubeOd, 1)}–${fmtL(maxTubeOd, 1)}`,
        instruction: `Clamp onto a ${fmtL(maxTubeOd, 1)} tube, zero dial/digital cube, scribe a 0° axial line, rotate ${clockTargetDeg}°, and verify wrap-arc (${fmtL(targetWrapArcMaxMm, 1)}) with a flexible tape.`,
      },
    ];

    return makeBaseResult(
      'tube-saddle-protractor',
      ptSummary,
      ptBom,
      ptOps,
      warnings,
      massKg,
      STANDARD_STRUCTURAL_HT,
      `V-${vAngleDeg}° · ΔCL ${fmtL(centerShiftTravelMm, 1)}`,
      `Dial Ø${fmtL(dialDia, 0)} (${degTickSpacingMm} mm/deg)`,
      0.5
    );
  }

  // =========================================================================
  // 17E. DEUTSCH & TE SUPERSEAL COMPLETE CRIMP, STRIP & PIN SERVICE KIT
  // =========================================================================
  if (toolId === 'connector-pin-tool') {
    const family = pStr.connectorFamily ?? 'combo-deutsch-superseal';
    const gauge = pStr.contactGauge ?? 'sz20-sz16-sz12';
    const wireAwg = pStr.wireAwg ?? '16-awg';
    const handleStyle = pStr.handleStyle ?? 'bench-fixture-combo';
    const crimperLeverLen = Math.max(155, Math.min(270, pNum.crimperLeverLenMm || 195));
    const bladeReach = Math.max(14.0, pNum.bladeReachMm);
    const tipClr = Math.max(0.05, Math.min(0.35, pNum.tipClearanceMm));
    const handleDia = Math.max(8.0, pNum.handleDiaMm);
    const handleLen = Math.max(80, pNum.handleLengthMm);
    const cavityCount = Math.max(2, Math.min(8, Math.round(pNum.benchCavityCount)));

    const gaugeSpecs: Record<
      string,
      { label: string; pinDia: number; barrelDia: number; barrelId: number; wall: number; bladeW: number; bladeT: number; wireMax: number; stripDeutsch: number; stripSuperseal: number; plugPinDia: number }
    > = {
      'sz20-dtm': { label: 'Size 20 (DTM) / SS 1.5', pinDia: 1.02, barrelDia: 1.95, barrelId: 1.18, wall: 0.28, bladeW: 1.5, bladeT: 0.50, wireMax: 2.3, stripDeutsch: 4.5, stripSuperseal: 4.0, plugPinDia: 2.0 },
      'sz16-dt': { label: 'Size 16 (DT Std)', pinDia: 1.59, barrelDia: 2.60, barrelId: 1.72, wall: 0.36, bladeW: 2.0, bladeT: 0.65, wireMax: 3.3, stripDeutsch: 5.5, stripSuperseal: 4.0, plugPinDia: 2.6 },
      'sz12-dtp': { label: 'Size 12 (DTP Power)', pinDia: 2.39, barrelDia: 3.55, barrelId: 2.52, wall: 0.44, bladeW: 2.5, bladeT: 0.75, wireMax: 4.5, stripDeutsch: 6.4, stripSuperseal: 4.8, plugPinDia: 3.6 },
      'sz8-hd': { label: 'Size 8 (HD High-Current)', pinDia: 3.61, barrelDia: 5.15, barrelId: 4.05, wall: 0.55, bladeW: 3.2, bladeT: 0.90, wireMax: 6.2, stripDeutsch: 9.5, stripSuperseal: 5.5, plugPinDia: 5.0 },
      'sz20-sz16-sz12': { label: 'Multi-Size (Sz 20/16/12 + SS 1.5/2.8)', pinDia: 1.59, barrelDia: 2.60, barrelId: 1.72, wall: 0.36, bladeW: 2.0, bladeT: 0.65, wireMax: 3.4, stripDeutsch: 5.5, stripSuperseal: 4.0, plugPinDia: 2.6 },
    };
    const gs = gaugeSpecs[gauge] ?? gaugeSpecs['sz20-sz16-sz12'];

    const wireSpecs: Record<
      string,
      { label: string; csaMm2: number; bareDia: number; insulDia: number; sealOd: number; fCrimpCondH: number; fCrimpCondW: number; fCrimpInsuH: number; fCrimpInsuW: number; pullMinN: number; turretPos: number }
    > = {
      '22-awg': { label: '22 AWG (0.35 mm²)', csaMm2: 0.35, bareDia: 0.76, insulDia: 1.45, sealOd: 2.15, fCrimpCondH: 1.05, fCrimpCondW: 1.60, fCrimpInsuH: 2.10, fCrimpInsuW: 2.45, pullMinN: 53, turretPos: 2 },
      '20-awg': { label: '20 AWG (0.50 mm²)', csaMm2: 0.50, bareDia: 0.94, insulDia: 1.70, sealOd: 2.35, fCrimpCondH: 1.15, fCrimpCondW: 1.75, fCrimpInsuH: 2.25, fCrimpInsuW: 2.65, pullMinN: 85, turretPos: 3 },
      '18-awg': { label: '18 AWG (0.85 mm²)', csaMm2: 0.85, bareDia: 1.18, insulDia: 2.10, sealOd: 2.65, fCrimpCondH: 1.32, fCrimpCondW: 2.05, fCrimpInsuH: 2.55, fCrimpInsuW: 2.95, pullMinN: 135, turretPos: 4 },
      '16-awg': { label: '16 AWG (1.25–1.5 mm²)', csaMm2: 1.35, bareDia: 1.48, insulDia: 2.45, sealOd: 2.95, fCrimpCondH: 1.48, fCrimpCondW: 2.25, fCrimpInsuH: 2.85, fCrimpInsuW: 3.30, pullMinN: 220, turretPos: 5 },
      '14-awg': { label: '14 AWG (2.0–2.5 mm²)', csaMm2: 2.10, bareDia: 1.84, insulDia: 2.95, sealOd: 3.35, fCrimpCondH: 1.72, fCrimpCondW: 2.55, fCrimpInsuH: 3.20, fCrimpInsuW: 3.65, pullMinN: 310, turretPos: 6 },
      '12-awg': { label: '12 AWG (3.5–4.0 mm²)', csaMm2: 3.50, bareDia: 2.35, insulDia: 3.65, sealOd: 4.10, fCrimpCondH: 2.15, fCrimpCondW: 3.10, fCrimpInsuH: 3.85, fCrimpInsuW: 4.25, pullMinN: 445, turretPos: 7 },
      '8-awg': { label: '8 AWG (8.5–10.0 mm²)', csaMm2: 8.50, bareDia: 3.70, insulDia: 5.50, sealOd: 5.90, fCrimpCondH: 3.25, fCrimpCondW: 4.60, fCrimpInsuH: 5.30, fCrimpInsuW: 5.80, pullMinN: 710, turretPos: 8 },
    };
    const ws = wireSpecs[wireAwg] ?? wireSpecs['16-awg'];

    // 1) Wire stripper nick-free notch & axial strip lengths
    const stripBladeBoreMm = Number((ws.bareDia + 0.08).toFixed(2));
    const stripLenDeutschMm = gs.stripDeutsch;
    const stripLenSupersealMm = gs.stripSuperseal;

    // 2) 4-Indent / 8-Impression solid-barrel crimper (IWD / AF8 style)
    const indentClosureMm = Number(Math.max(ws.bareDia * 1.15, gs.barrelDia * 0.68).toFixed(2));
    const indentDepthMm = Number(((gs.barrelDia - indentClosureMm) * 0.5).toFixed(2));
    const crimperMechAdv = Number(((crimperLeverLen / 22.0) * 1.65).toFixed(1)); // compound toggle cam
    const indentJawForceN = Math.round(gs.barrelDia * 540 + ws.csaMm2 * 190);
    const handGripForceN = Math.round(indentJawForceN / crimperMechAdv);

    // 3) Open-barrel F-crimp + silicone wire-seal progressive die (IWC-1424A/B style)
    const fCrimpCondH = ws.fCrimpCondH;
    const fCrimpCondW = ws.fCrimpCondW;
    const fCrimpInsuH = ws.fCrimpInsuH;
    const fCrimpInsuW = ws.fCrimpInsuW;
    const fCrimpGoTolMm = 0.05;

    // 4) Extraction sleeves, DT wedge hooks, Superseal forks & wire-seal / plug pusher
    const sleeveIdMm = Number((gs.barrelDia + tipClr).toFixed(2));
    const sleeveOdMm = Number((sleeveIdMm + 2 * gs.wall).toFixed(2));
    const supersealProbeW = 1.05;
    const supersealProbeT = 0.48;
    const jptForkOuterW = 3.85;
    const jptForkSlotW = 1.65;
    const wedgeHookTipW = Number((gs.bladeW * 0.9).toFixed(2));
    const pusherSlotW = Number((Math.max(gs.wireMax, ws.insulDia) + 0.35).toFixed(2));
    const cavityPlugPinDia = gs.plugPinDia;

    // 5) Spring-steel blade buckling & hook strength
    const bladeI = (gs.bladeW * Math.pow(gs.bladeT, 3)) / 12;
    const bladeEulerN = Math.round((2.04 * Math.PI * Math.PI * 205000 * bladeI) / Math.pow(bladeReach, 2));
    const bladeBuckleFos = Number((bladeEulerN / 30).toFixed(2));
    const wedgeHookMaxN = Math.round((1250 * ((gs.bladeW * Math.pow(gs.bladeT, 2)) / 6)) / Math.max(8, bladeReach * 0.55));

    const hasBenchBlock = handleStyle === 'bench-fixture-combo';
    const blockL = hasBenchBlock ? Math.round(cavityCount * 34 + 54) : 145;
    const blockW = hasBenchBlock ? 58 : 42;
    const blockH = hasBenchBlock ? 26 : 5;
    // Complete kit mass: 2 ratcheting crimpers + stripper + 2 drivers + blades/sleeves + Delrin block
    const massKg = Number(
      (
        0.58 +
        (crimperLeverLen / 195) * 0.24 +
        handleDia * handleDia * handleLen * 2.1e-6 +
        (hasBenchBlock ? blockL * blockW * blockH * 1.42e-6 : 0.08)
      ).toFixed(2)
    );

    if (ws.bareDia > gs.barrelId * 0.96) {
      warnings.push(
        `Wire ${ws.label} bare OD (Ø${fmtL(ws.bareDia, 2)}) approaches or exceeds ${gs.label} contact barrel ID (Ø${fmtL(gs.barrelId, 2)}); step up to next contact size.`
      );
    }
    if (handGripForceN > 190) {
      warnings.push(
        `4-Indent jaw closure (${indentJawForceN} N) requires ${handGripForceN} N grip on ${fmtL(crimperLeverLen, 0)} handle; lengthen handles to ≥ ${fmtL(230, 0)} for effortless single-hand ratcheting.`
      );
    }
    if (bladeReach > 28 && bladeBuckleFos < 1.5) {
      warnings.push(
        `Blade reach (${fmtL(bladeReach, 1)}) lowers Euler buckling FOS to ${bladeBuckleFos}× on ${fmtL(gs.bladeT, 2)} spring blade; trim reach to ≤ ${fmtL(24, 0)} or harden 1095/O1 to 52 HRC.`
      );
    }
    if (tipClr < 0.08) {
      warnings.push(
        `Sleeve radial clearance (${fmtL(tipClr, 2)}) is very tight and may bind inside silicone cavity seals; open clearance to 0.12–0.18 mm.`
      );
    }
    if (tipClr > 0.28) {
      warnings.push(
        `Excessive clearance (${fmtL(tipClr, 2)}) increases sleeve OD to Ø${fmtL(sleeveOdMm, 2)} and may fail to depress Deutsch internal retention tines cleanly.`
      );
    }

    const famLabel =
      family === 'deutsch-dt-dtm-dtp'
        ? 'Deutsch DT/DTM/DTP'
        : family === 'deutsch-hd-autosport'
          ? 'Deutsch HD/Autosport'
          : family === 'te-superseal-jpt'
            ? 'TE Superseal 1.5/2.8'
            : 'Deutsch + TE Superseal Master';

    const cpSummary: ExtendedMachineSummary = {
      toolId: 'connector-pin-tool',
      title: 'Deutsch & Superseal Complete Crimp, Strip & Pin Service Kit',
      shortTitle: 'Deutsch / Superseal Kit',
      subtitle: `${famLabel} · ${gs.label} · ${ws.label} · 4-Indent Ø${fmtL(indentClosureMm, 2)} · F-Crimp ${fmtL(fCrimpCondH, 2)}×${fmtL(fCrimpCondW, 2)}`,
      viewportTitle: `${famLabel} Complete Harness Kit (4-Indent + F-Crimp + Strip + Depin)`,
      viewportSubMeta: `· Strip ${fmtL(stripLenDeutschMm, 1)}/${fmtL(stripLenSupersealMm, 1)} · 4-Indent Ø${fmtL(indentClosureMm, 2)} · Sleeve Ø${fmtL(sleeveIdMm, 2)}/${fmtL(sleeveOdMm, 2)}`,
      exportSummary: `${famLabel} · 4-Indent Ø${fmtL(indentClosureMm, 2)} · F-Crimp ${fmtL(fCrimpCondH, 2)} · Sleeve Ø${fmtL(sleeveOdMm, 2)}`,
      slug: `deutsch-superseal-master-kit-${gauge}-${wireAwg}`,
      diagramTitle: 'DEUTSCH & TE SUPERSEAL COMPLETE HARNESS TOOLING — CRIMP, STRIP, SEAL & EXTRACT',
      diagramSubtitle: '4-Indent Solid Crimper, Progressive Open-Barrel F-Crimper & Stepped Wire Stripper (left) · Red/Blue Depin Drivers, Split Sleeves & Delrin Bench Block (right)',
      specCardTitle: 'Wire Prep, 4-Indent & F-Crimp Compression, Pull-Test & Release Sleeve Audit',
      shopNote:
        'Strip nick-free to exact inspection-hole depth, verify 4-indent or F-crimp height on the go/no-go plate & pull-test to target N before pinning; always push the wire forward before releasing locking fingers.',
      kpis: [
        { label: '4-Indent Solid Crimper', value: `Ø${fmtL(indentClosureMm, 2)}`, subtext: `Turret #${ws.turretPos} · ${indentJawForceN} N (${handGripForceN} N hand)`, accent: 'blue' },
        { label: 'Open-Barrel F-Crimper', value: `${fmtL(fCrimpCondH, 2)}×${fmtL(fCrimpCondW, 2)}`, subtext: `Seal Wing ${fmtL(fCrimpInsuH, 2)}×${fmtL(fCrimpInsuW, 2)} · Pull ≥${ws.pullMinN} N`, accent: 'emerald' },
        { label: 'Stripper & Seal Pusher', value: `${fmtL(stripLenDeutschMm, 1)} / ${fmtL(stripLenSupersealMm, 1)}`, subtext: `Notch Ø${fmtL(stripBladeBoreMm, 2)} · Pusher ${fmtL(pusherSlotW, 1)}`, accent: 'slate' },
        { label: 'Deutsch / SS Extraction', value: `Ø${fmtL(sleeveIdMm, 2)} / Ø${fmtL(sleeveOdMm, 2)}`, subtext: `Blade ${fmtL(gs.bladeW, 1)}×${fmtL(gs.bladeT, 2)} · FOS ${bladeBuckleFos}×`, accent: bladeBuckleFos >= 1.5 ? 'emerald' : 'amber' },
      ],
      specs: [
        { label: '4-Indent / 8-Impression Solid Crimper', value: `4× Radial O1/D2 Indenters (58–62 HRC): Closure Ø${fmtL(indentClosureMm, 2)} (${fmtL(indentDepthMm, 2)} depth) · ${crimperMechAdv}:1 Toggle`, highlight: 'blue' },
        { label: 'Open-Barrel F-Crimp & Seal Jaw', value: `Wire-EDM Progressive B-Crimp ${fmtL(fCrimpCondH, 2)}×${fmtL(fCrimpCondW, 2)} + Silicone Seal Wing ${fmtL(fCrimpInsuH, 2)}×${fmtL(fCrimpInsuW, 2)} (±${fmtL(fCrimpGoTolMm, 2)})`, highlight: 'emerald' },
        { label: 'Stepped Wire Stripper & Gauge', value: `Nick-Free Ø${fmtL(stripBladeBoreMm, 2)} V-Blade + Axial Stop: ${fmtL(stripLenDeutschMm, 1)} (Deutsch) / ${fmtL(stripLenSupersealMm, 1)} (Superseal)` },
        { label: 'DT Wedge Hook & TE Superseal Tips', value: `90° Hook (${fmtL(wedgeHookTipW, 1)}) + DT Finger (${fmtL(gs.bladeW, 1)}×${fmtL(gs.bladeT, 2)}) + SS1.5 (${supersealProbeW}×${supersealProbeT}) + JPT Fork (${jptForkOuterW})` },
        { label: 'HD/AS Split Sleeves & Seal/Plug Pusher', value: `17-7PH Sleeves ID Ø${fmtL(sleeveIdMm, 2)}/OD Ø${fmtL(sleeveOdMm, 2)} · ${fmtL(pusherSlotW, 1)} Seal Pusher + Ø${fmtL(cavityPlugPinDia, 1)} Cavity Plug Pin` },
        { label: 'Bench Holding Vice & Go/No-Go Block', value: hasBenchBlock ? `${blockL}×${blockW}×${blockH} mm Delrin Vice (${cavityCount} Pockets + Crimp Go/No-Go Slots + ${ws.pullMinN} N Pull Loop)` : `Go/No-Go Gauge Plate (${blockL}×${blockW} mm) + Pull-Test Lug (${ws.pullMinN} N)` },
      ],
      metrics: {
        family,
        gauge,
        wireAwg,
        handleStyle,
        crimperLeverLen,
        crimperMechAdv,
        indentClosureMm,
        indentDepthMm,
        indentJawForceN,
        handGripForceN,
        turretPos: ws.turretPos,
        fCrimpCondH,
        fCrimpCondW,
        fCrimpInsuH,
        fCrimpInsuW,
        pullMinN: ws.pullMinN,
        stripBladeBoreMm,
        stripLenDeutschMm,
        stripLenSupersealMm,
        cavityPlugPinDia,
        bladeReach,
        tipClr,
        handleDia,
        handleLen,
        cavityCount,
        sleeveIdMm,
        sleeveOdMm,
        bladeW: gs.bladeW,
        bladeT: gs.bladeT,
        pusherSlotW,
        bladeBuckleFos,
        wedgeHookMaxN,
        blockL,
        blockW,
        blockH,
      },
    };

    const cpBom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName: '4-Indent / 8-Impression Solid Contact Ratchet Crimper (IWD/AF8)',
        qty: 1,
        material: '4140 Laser Frame + D2/O1 Indenter Pins (60 HRC) + 8-Pos Brass Turret',
        rawStockSize: `2× ${Math.round(crimperLeverLen + 25)}×38×4 mm Plate + 4× Ø6 D2`,
        finishedSize: `Ø${fmtL(indentClosureMm, 2)} min closure · ${crimperMechAdv}:1 toggle · ${fmtL(crimperLeverLen, 0)} handles`,
        toleranceSpec: '4-way radial concentricity ±0.025 mm; 8-step depth turret',
        notes: `Crimps solid Deutsch Sz 20/16/12/8 pins & sockets (${ws.pullMinN} N tensile pull spec)`,
      },
      {
        itemNo: 2,
        partName: 'Open-Barrel F-Crimp & Silicone Wire-Seal Ratchet Crimper (IWC-1424)',
        qty: 1,
        material: '1045 Handle Frame + Wire-EDM Cr12MoV / D2 Progressive Jaw Pair',
        rawStockSize: `2× ${Math.round(crimperLeverLen + 15)}×35×3.5 mm + 38×26×8 mm D2 Jaw`,
        finishedSize: `Cond B-Crimp ${fmtL(fCrimpCondH, 2)}×${fmtL(fCrimpCondW, 2)} + Seal O-Crimp ${fmtL(fCrimpInsuH, 2)}×${fmtL(fCrimpInsuW, 2)}`,
        toleranceSpec: `Wire-EDM jaw cavities ±${fmtL(fCrimpGoTolMm, 2)}; dual-step 2.8/3.2 mm anvil`,
        notes: 'Simultaneously rolls copper strands and folds Superseal/stamped silicone seal wings',
      },
      {
        itemNo: 3,
        partName: 'Precision Nick-Free Wire Stripper & Adjustable Axial Strip-Stop',
        qty: 1,
        material: '1095 / O1 Ground V-Notch Blades (56 HRC) + 6061 Sliding Stop Bar',
        rawStockSize: `2× 165×22×3 mm Ground Flat + Ø5×55 mm Stop Rod`,
        finishedSize: `Ø${fmtL(stripBladeBoreMm, 2)} primary V-notch (22–8 AWG range) + ${fmtL(stripLenDeutschMm, 1)}/${fmtL(stripLenSupersealMm, 1)} stop`,
        toleranceSpec: 'Zero-gap precision ground blade overlap (no copper strand nicking)',
        notes: 'Ensures exact exposed conductor length so rear silicone seals grip clean jacket',
      },
      {
        itemNo: 4,
        partName: 'Red & Blue Anodized Double-End Drivers + Seal & Cavity-Plug Pusher',
        qty: 2,
        material: '6061-T6 Hex Bar + Brass ER8/Grub Collets + Brass Cavity Plug Pin',
        rawStockSize: `2× Ø${fmtL(handleDia + 2, 0)} × ${fmtL(handleLen, 0)} Hex/Round`,
        finishedSize: `Ø${fmtL(handleDia, 1)} × ${fmtL(handleLen, 0)} · ${fmtL(pusherSlotW, 1)} seal pusher + Ø${fmtL(cavityPlugPinDia, 1)} plug pin`,
        toleranceSpec: 'Tip collet bore Ø4.00 H7 concentric ≤ 0.03 mm',
        notes: 'Red = Deutsch DT/HD driver; Blue = Superseal driver + slotted rear seal seater',
      },
      {
        itemNo: 5,
        partName: 'Spring-Steel DT Wedge Hook, Locking-Finger Blades & Superseal Forks',
        qty: 4,
        material: '1095 / O1 Spring-Tempered Tool Steel (50–52 HRC)',
        rawStockSize: `4× 35×6×1.0 mm Feeler / Spring Stock`,
        finishedSize: `90° Hook (${fmtL(wedgeHookTipW, 1)}), DT (${fmtL(gs.bladeW, 1)}×${fmtL(gs.bladeT, 2)}), SS1.5 (${supersealProbeW}×${supersealProbeT}), JPT Fork (${jptForkOuterW})`,
        toleranceSpec: `Reach ${fmtL(bladeReach, 1)}; radius edges R0.15 mm to protect housing plastic`,
        notes: 'Covers DT/DTM/DTP wedge extraction, finger release & Superseal 1.5/2.8 twin-lance barbs',
      },
      {
        itemNo: 6,
        partName: 'Deutsch HD10/HDP20/Autosport Concentric Split Extraction Sleeves',
        qty: 4,
        material: '17-7PH Stainless Hypodermic Tube / Spring Sleeve',
        rawStockSize: `Sz 20 (Ø2.55), Sz 16 (Ø${fmtL(sleeveOdMm, 2)}), Sz 12 (Ø4.52), Sz 8 (Ø6.44) × 45 mm`,
        finishedSize: `Primary ID Ø${fmtL(sleeveIdMm, 2)} / OD Ø${fmtL(sleeveOdMm, 2)} · 120° wire-exit side slot`,
        toleranceSpec: `ID/OD concentric ±0.03 mm; micro-chamfered leading lip`,
        notes: 'Slit longitudinally with 0.5 mm diamond disc and polish inner edge burr-free',
      },
      {
        itemNo: 7,
        partName: hasBenchBlock ? `Delrin ${cavityCount}-Pocket Bench Vice + Go/No-Go Crimp & Pull Gauge` : 'Laser-Cut Go/No-Go Crimp Height, Strip & Sleeve Gauge Plate',
        qty: 1,
        material: hasBenchBlock ? 'Black Acetal (Delrin) + 3 mm Steel Go/No-Go Gauge Insert' : '3 mm Hardened Stainless / Brushed Aluminum Plate',
        rawStockSize: hasBenchBlock ? `${blockL} × ${blockW} × ${blockH} mm Delrin + Gauge Strip` : `${blockL} × ${blockW} × 3 mm Plate`,
        finishedSize: `${cavityCount} connector pockets + ${fmtL(fCrimpCondH, 2)} Go/No-Go slot + ${ws.pullMinN} N pull loop`,
        toleranceSpec: `Gauge slots ±0.03 mm; housing cradle slip-fit +0.25 mm`,
        notes: 'Holds housings upright for pinning while verifying crimp height, strip length & pull strength',
      },
    ];

    const cpOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'Cut 4-Indent & F-Crimp Ratchet Frames, Wire-EDM Progressive Jaws & Turret',
        machine: 'Wire EDM / CNC Mill + Surface Grinder',
        workholding: 'Precision fixture plate & magnetic chuck',
        datumAndTolerance: `4-indent closure Ø${fmtL(indentClosureMm, 2)}; F-crimp ${fmtL(fCrimpCondH, 2)}×${fmtL(fCrimpCondW, 2)} (±0.03 mm)`,
        instruction: 'Wire-EDM progressive B/O-crimp cavities in Cr12MoV/D2 jaws, grind 4 radial D2 indenters, heat-treat to 60 HRC, and assemble ratchet toggles.',
      },
      {
        opNumber: 'OP 20',
        operation: 'Grind Nick-Free Stepped Wire Stripper Jaws & Calibrate Axial Length Stop',
        machine: 'Surface Grinder + Lathe',
        workholding: 'Sine vise & collet chuck',
        datumAndTolerance: `Blade overlap ≤ 0.02 mm; stop ${fmtL(stripLenDeutschMm, 1)} / ${fmtL(stripLenSupersealMm, 1)}`,
        instruction: 'Form-grind stepped V-notches (Ø0.75–3.80 mm), spring-temper to 56 HRC, and fit adjustable strip-stop collar.',
      },
      {
        opNumber: 'OP 30',
        operation: 'Turn Knurled Red/Blue Driver Bodies, Seal Pusher & Grind Spring Extraction Tips',
        machine: 'Center Lathe + Surface Grinder',
        workholding: 'ER32 collet chuck & magnetic fixture',
        datumAndTolerance: `Collet Ø4.00 H7; pusher ${fmtL(pusherSlotW, 1)}; blade ${fmtL(gs.bladeW, 1)}×${fmtL(gs.bladeT, 2)}`,
        instruction: 'Turn knurled hex grips, slotted rear seal pusher & Ø' + fmtL(cavityPlugPinDia, 1) + ' plug pin; grind & blue-temper DT hooks and Superseal forks.',
      },
      {
        opNumber: 'OP 40',
        operation: 'Ream & Slit Concentric 17-7PH Extraction Sleeves (Sz 20 / 16 / 12 / 8)',
        machine: 'Lathe + Dremel Slitting Jig',
        workholding: 'Pin chuck / V-block',
        datumAndTolerance: `Primary sleeve ID Ø${fmtL(sleeveIdMm, 2)} / OD Ø${fmtL(sleeveOdMm, 2)} (±0.03 mm)`,
        instruction: 'Ream stainless sleeves to exact ID/OD, slit 120° wire-pass slot, and polish leading chamfer burr-free.',
      },
      {
        opNumber: 'OP 50',
        operation: hasBenchBlock ? 'CNC Pocket Delrin Vice Block, Mill Go/No-Go Crimp Slots & Pull-Test' : 'Engrave Go/No-Go Crimp & Strip Gauge Plate and Pull-Test Contacts',
        machine: 'CNC Mill + Force Gauge',
        workholding: 'Toe-clamped Delrin / stainless blank',
        datumAndTolerance: `Crimp Go/No-Go ±0.03 mm; tensile pull ≥ ${ws.pullMinN} N`,
        instruction: 'Machine connector pockets & crimp-height gauge slots, then verify strip, 4-indent/F-crimp pull force, seal seating, and clean pin extraction.',
      },
    ];

    return makeBaseResult(
      'connector-pin-tool',
      cpSummary,
      cpBom,
      cpOps,
      warnings,
      massKg,
      TOOL_STEEL_DIE_HT,
      `4-Indent Ø${fmtL(indentClosureMm, 2)} · F-Crimp ${fmtL(fCrimpCondH, 2)} · Sleeve Ø${fmtL(sleeveIdMm, 2)}/${fmtL(sleeveOdMm, 2)}`,
      `Strip ${fmtL(stripLenDeutschMm, 1)}/${fmtL(stripLenSupersealMm, 1)} · Pull ≥${ws.pullMinN} N · Buckle FOS ${bladeBuckleFos}×`,
      0.03
    );
  }

  // =========================================================================
  // 17F. CARDBOARD CAD TEMPLATE MAKER ("JOKE" OCTAGON & SCISSORS)
  // =========================================================================
  if (toolId === 'cardboard-cad-template') {
    const boxSource = pStr.boxSource ?? 'amazon-prime-bflute';
    const scissorType = pStr.scissorType ?? 'kitchen-shears';
    const flatMm = Math.max(80, Math.min(450, pNum.octagonFlatMm || 200));
    const boardThick = Math.max(0.5, Math.min(8.0, pNum.cardboardThickMm || 3.5));
    const scissorLen = Math.max(55, Math.min(145, pNum.scissorBladeLenMm || 95));
    const jitter = Math.max(0.5, Math.min(6.0, pNum.sharpieJitterMm || 2.5));

    // Exact regular octagon math inside a flatMm x flatMm square blank
    const sideLenMm = Number((flatMm * (Math.SQRT2 - 1)).toFixed(1));
    const cornerCutLegMm = Number(((flatMm - sideLenMm) * 0.5).toFixed(1));
    const acrossCornersMm = Number((flatMm / Math.cos(Math.PI / 8)).toFixed(1));
    const octagonAreaCm2 = Number(((2 * (1 + Math.SQRT2) * sideLenMm * sideLenMm) / 100).toFixed(1));
    const snipsPerCorner = Math.max(1, Math.ceil(sideLenMm / (scissorLen * 0.65)));
    const scissorForceN = Math.round(10 + boardThick * 7.5);
    const cardboardMassG = Math.round((octagonAreaCm2 / 10000) * (boardThick * 210));
    const massKg = Number((0.12 + cardboardMassG / 1000).toFixed(2));

    const boxLabel =
      boxSource === 'pizza-box-eflute'
        ? 'Pizza Box E-Flute'
        : boxSource === 'cereal-box-chipboard'
          ? 'Cereal Box Chipboard'
          : boxSource === 'fridge-doublewall'
            ? 'Fridge Double-Wall'
            : 'Amazon Prime B-Flute';
    const scissorLabel =
      scissorType === 'orange-craft-scissors'
        ? 'Orange Desk Scissors'
        : scissorType === 'tin-snips'
          ? 'Offset Aviation Snips'
          : 'Kitchen Shears';

    if (boardThick > 4.5 && scissorType === 'orange-craft-scissors') {
      warnings.push(
        `Corrugated thickness (${fmtL(boardThick, 1)}) may fold the hinge screw on desk scissors; upgrade to kitchen shears or tin snips.`
      );
    }
    if (jitter > 3.5) {
      warnings.push(
        `Sharpie jitter ±${fmtL(jitter, 1)} detected — switch to decaf before transferring octagon lines onto 3 mm steel plate.`
      );
    }

    const cbSummary: ExtendedMachineSummary = {
      toolId: 'cardboard-cad-template',
      title: 'CAD Template Maker',
      shortTitle: 'CAD Template Maker',
      subtitle: `${boxLabel} · ${fmtL(flatMm, 0)} Octagon (Side ${fmtL(sideLenMm, 1)}) · ${scissorLabel} · Tol ±${fmtL(jitter, 1)}`,
      viewportTitle: `Cardboard Assisted Design (${fmtL(flatMm, 0)} Octagon + ${scissorLabel})`,
      viewportSubMeta: `· ${fmtL(boardThick, 1)} Kraft · Corner Cut ${fmtL(cornerCutLegMm, 1)}×45° · ±${fmtL(jitter, 1)} Sharpie Tol`,
      exportSummary: `${boxLabel} · ${fmtL(flatMm, 0)} Octagon · Side ${fmtL(sideLenMm, 1)}`,
      slug: `cardboard-cad-octagon-${Math.round(flatMm)}`,
      diagramTitle: 'CARDBOARD ASSISTED DESIGN (CAD) — OCTAGON SHEARING & SHARPIE WITNESS LAYOUT',
      diagramSubtitle: 'Square Cardboard Blank, 4× 45° Corner Snips & Scissor Path (left) · Corrugated Flute Cross-Section & Engineering Rigor (right)',
      specCardTitle: 'Cardboard Octagon Geometry, Scissor Shear & Coffee-Jitter Audit',
      shopNote:
        'Measure zero times, cut four corners off a square box with borrowed kitchen scissors, hold it up to the chassis, squint approvingly, and declare it "mint."',
      kpis: [
        { label: 'Octagon Flat-to-Flat', value: `${fmtL(flatMm, 0)}`, subtext: `Side ${fmtL(sideLenMm, 1)} · Corner Ø${fmtL(acrossCornersMm, 1)}`, accent: 'blue' },
        { label: '4× 45° Corner Trim', value: `${fmtL(cornerCutLegMm, 1)} leg`, subtext: `${snipsPerCorner} scissor snip(s)/corner · ${octagonAreaCm2} cm²`, accent: 'emerald' },
        { label: 'Scissor Shear Force', value: `${scissorForceN} N`, subtext: `${fmtL(scissorLen, 0)} blades · ${fmtL(boardThick, 1)} flute`, accent: 'slate' },
        { label: 'Sharpie Tolerance', value: `±${fmtL(jitter, 1)}`, subtext: `${boxLabel} (~${cardboardMassG} g)`, accent: jitter <= 3.5 ? 'emerald' : 'amber' },
      ],
      specs: [
        { label: 'Certified CAD Substrate', value: `${boxLabel} (${fmtL(flatMm, 0)}×${fmtL(flatMm, 0)}×${fmtL(boardThick, 1)} blank)`, highlight: 'blue' },
        { label: 'Precision Octagon Math', value: `Flat ${fmtL(flatMm, 0)} · Edge ${fmtL(sideLenMm, 1)} · 45° Triangle Leg ${fmtL(cornerCutLegMm, 1)}`, highlight: 'emerald' },
        { label: 'Cutting Tool Kinematics', value: `${scissorLabel} (${fmtL(scissorLen, 0)} stainless blades · ${scissorForceN} N thumb pinch)` },
        { label: 'Surface Finish & Coating', value: 'Matte Kraft Brown w/ Optional Packing-Tape Lamination & Pizza Grease' },
        { label: 'Transfer & Fixturing', value: 'Black Chisel-Tip Sharpie + 2 Strips Masking Tape ("Eyeball Certified")' },
        { label: 'Design Revision Control', value: 'Write "(c) BOM — FINAL_V3" in Sharpie directly on cardboard face' },
      ],
      metrics: {
        boxSource,
        scissorType,
        flatMm,
        sideLenMm,
        cornerCutLegMm,
        acrossCornersMm,
        boardThick,
        scissorLen,
        jitter,
        octagonAreaCm2,
        scissorForceN,
      },
    };

    const cbBom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName: `Flattened ${boxLabel} Square Blank`,
        qty: 1,
        material: 'Recycled Kraft Corrugated Fiberboard (0.04 HRC)',
        rawStockSize: `${Math.round(flatMm + 25)} × ${Math.round(flatMm + 25)} × ${fmtL(boardThick, 1)} Box Flap`,
        finishedSize: `Regular ${fmtL(flatMm, 0)} Octagon (${fmtL(sideLenMm, 1)} per side)`,
        toleranceSpec: `±${fmtL(jitter, 1)} Sharpie line width`,
        notes: 'Avoid folding creases unless intentionally modeling a bend brake flange',
      },
      {
        itemNo: 2,
        partName: scissorLabel,
        qty: 1,
        material: '420 Stainless Blades + Orange/Red Molded Plastic Loops',
        rawStockSize: `${Math.round(scissorLen * 2.1)} mm Overall Length`,
        finishedSize: `${fmtL(scissorLen, 0)} bevelled blades w/ M4 center pivot screw`,
        toleranceSpec: 'Zero blade splay on corrugated corners',
        notes: 'Quietly return to kitchen drawer and wipe off masking tape residue before dinner',
      },
      {
        itemNo: 3,
        partName: 'Chisel-Tip Permanent Marker (Sharpie)',
        qty: 1,
        material: 'Black Alcohol Ink + Plastic Barrel',
        rawStockSize: '138 × Ø12 mm',
        finishedSize: '2.0 mm Witness Line Layout Stylus',
        toleranceSpec: 'Cap left off max 4 minutes',
        notes: 'Used to trace octagon corners and write torque specs directly on the template',
      },
      {
        itemNo: 4,
        partName: '24 mm Masking Tape Test-Fit Straps',
        qty: 2,
        material: 'Crepe Paper Pressure-Sensitive Adhesive',
        rawStockSize: '2× 120 × 24 mm Strips',
        finishedSize: 'Temporary 6-DOF Magnetic-Free Fixture',
        toleranceSpec: 'Holds template to firewall long enough for a photo',
        notes: 'Replace with CLECOs once transferred to actual aluminum or mild steel',
      },
      {
        itemNo: 5,
        partName: '45° Triangular Corner Offcuts (Scrap)',
        qty: 4,
        material: 'Snipped Corrugated Cardboard',
        rawStockSize: `4× ${fmtL(cornerCutLegMm, 1)} × ${fmtL(cornerCutLegMm, 1)} Right Triangles`,
        finishedSize: 'Workshop floor confetti / coffee coasters',
        toleranceSpec: 'Sweep under workbench',
        notes: 'Keep 1 triangle as an instant 45° gusset angle gauge',
      },
    ];

    const cbOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'Deconstruct Delivery Box & Cut Square Rough Blank',
        machine: 'Box Knife / Teeth',
        workholding: 'Garage floor + knee',
        datumAndTolerance: `${fmtL(flatMm, 0)}×${fmtL(flatMm, 0)} square (±"close enough")`,
        instruction: `Flatten the ${boxLabel} and rough-trim a ${fmtL(flatMm, 0)} square panel free of heavy shipping labels.`,
      },
      {
        opNumber: 'OP 20',
        operation: 'Scribe Regular Octagon Corner Chamfer Lines',
        machine: 'Sharpie + Steel Rule (or Cereal Box Edge)',
        workholding: 'Coffee mug paperweight',
        datumAndTolerance: `Corner leg ${fmtL(cornerCutLegMm, 1)} at 45° (±${fmtL(jitter, 1)})`,
        instruction: `Mark ${fmtL(cornerCutLegMm, 1)} inward from all 4 corners along each edge and connect the diagonal lines.`,
      },
      {
        opNumber: 'OP 30',
        operation: 'Shear 4 Corners into Octagon Using Scissors',
        machine: scissorLabel,
        workholding: 'Left hand grip',
        datumAndTolerance: `Edge ${fmtL(sideLenMm, 1)}; ${snipsPerCorner} smooth scissor stroke(s) per corner`,
        instruction: 'Open scissors wide, align blade heel on the Sharpie line, and snip all 4 corners cleanly into an 8-sided octagon.',
      },
      {
        opNumber: 'OP 40',
        operation: 'Tape Template to Project, Squint & Approve',
        machine: 'Human Mk.1 Eyeball',
        workholding: '2× Masking tape strips',
        datumAndTolerance: 'Looks mint from 2 meters away',
        instruction: 'Test-fit the cardboard octagon in position; trim 1 mm off any tight edge with scissors before cutting real steel.',
      },
    ];

    return makeBaseResult(
      'cardboard-cad-template',
      cbSummary,
      cbBom,
      cbOps,
      warnings,
      massKg,
      STANDARD_STRUCTURAL_HT,
      `${fmtL(flatMm, 0)} Octagon · Side ${fmtL(sideLenMm, 1)} · Corner ${fmtL(cornerCutLegMm, 1)}`,
      `${scissorLabel} · ${scissorForceN} N Shear · ±${fmtL(jitter, 1)} Tol`,
      jitter
    );
  }

  // =========================================================================
  // 18. COMMERCIAL-BLADE MECHANICAL POWER HACKSAW (UK & USA BLADE STANDARDS)
  // =========================================================================
  const bladeStandard = pStr.bladeStandard ?? '14x1-350x25';
  const driveMethod = pStr.driveMethod ?? 'v-belt-crank';
  const maxStockDia = Math.max(70, pNum.maxStockDia);
  const strokeLength = Math.max(75, pNum.strokeLength);
  const motorHp = Math.max(0.33, pNum.motorHp);
  const strokesPerMin = Math.max(40, pNum.strokesPerMin);
  const bladeTpi = Math.max(4, pNum.bladeTpi);

  const bladeSpecs: Record<string, { labelUs: string; labelUk: string; nomPinMm: number; widthMm: number; thickMm: number; pinDiaMm: number; tensionN: number }> = {
    '12x1-300x25': { labelUs: '12" × 1" × .050"', labelUk: '300 × 25 × 1.25 mm', nomPinMm: 300, widthMm: 25.4, thickMm: 1.25, pinDiaMm: 6.5, tensionN: 3600 },
    '14x1-350x25': { labelUs: '14" × 1" × .050"', labelUk: '350 × 25 × 1.25 mm', nomPinMm: 350, widthMm: 25.4, thickMm: 1.25, pinDiaMm: 6.5, tensionN: 4200 },
    '14x1.25-350x32': { labelUs: '14" × 1-1/4" × .062"', labelUk: '350 × 32 × 1.60 mm', nomPinMm: 350, widthMm: 31.8, thickMm: 1.60, pinDiaMm: 8.5, tensionN: 5400 },
    '18x1.25-450x32': { labelUs: '18" × 1-1/4" × .062"', labelUk: '450 × 32 × 1.60 mm', nomPinMm: 450, widthMm: 31.8, thickMm: 1.60, pinDiaMm: 8.5, tensionN: 6200 },
  };
  const bSpec = bladeSpecs[bladeStandard] ?? bladeSpecs['14x1-350x25'];
  const pinSlotAdjustMm = 18; // accommodates both exact inch (12"/14"/18" = 304.8/355.6/457.2) & metric (300/350/450 mm)
  const guideBarDiaMm = bSpec.nomPinMm >= 400 ? 25 : 20;
  const bowSpineH = bSpec.nomPinMm >= 400 ? 80 : 60;
  const bowSpineW = 40;
  const bowSpineWall = 5;
  const bowClearThroatMm = Math.round(maxStockDia + 45);
  const bladeClearMarginMm = Math.round(bSpec.nomPinMm - (maxStockDia + strokeLength));

  // Cutting speed & tooth engagement check
  const avgCutSpeedMMin = Number(((2 * strokeLength * strokesPerMin) / 1000).toFixed(1));
  const avgCutSpeedSfm = Math.round(avgCutSpeedMMin * 3.2808);
  const motorWatts = motorHp * 745.7;
  const pulleyRatio = Number((1425 / strokesPerMin).toFixed(1));
  // Effective cutting pull at blade teeth & crank torque
  const crankForceN = Math.round((motorWatts * 0.78) / Math.max(0.08, (avgCutSpeedMMin / 60)));
  const bowMomentNmm = bSpec.tensionN * bowClearThroatMm;
  const bowZ = ((bowSpineW * Math.pow(bowSpineH, 3)) - ((bowSpineW - 2 * bowSpineWall) * Math.pow(bowSpineH - 2 * bowSpineWall, 3))) / (6 * bowSpineH);
  const bowStressMpa = Math.round(bowMomentNmm / Math.max(1, bowZ) + bSpec.tensionN / (bowSpineW * bowSpineH - (bowSpineW - 2 * bowSpineWall) * (bowSpineH - 2 * bowSpineWall)));
  const bowFos = Number((250 / Math.max(1, bowStressMpa)).toFixed(2));
  const sawFootL = Math.round(bSpec.nomPinMm + strokeLength + 340);
  const sawFootW = Math.round(maxStockDia + 290);
  const sawMassKg = Number((46 + (bSpec.nomPinMm / 350) * 28 + (maxStockDia / 135) * 16).toFixed(1));

  if (bladeClearMarginMm < 24) {
    warnings.push(
      `Blade length (${fmtL(bSpec.nomPinMm, 0)}) vs Stock (${fmtL(maxStockDia, 0)}) + Stroke (${fmtL(strokeLength, 0)}) leaves only ${bladeClearMarginMm} mm margin; reduce stroke or switch to a 14"/18" blade so clamps clear the vise.`
    );
  }
  if (avgCutSpeedMMin > 34) {
    warnings.push(
      `Surface speed is ${avgCutSpeedMMin} m/min (${avgCutSpeedSfm} SFM). Drop step-pulley speed to ≤ 75 SPM (~18–26 m/min) for mild & stainless steel with HSS bimetal blades.`
    );
  }
  if (bowFos < 2.0) {
    warnings.push(
      `Saw bow compression/bending FOS (${bowFos}×) under ${bSpec.tensionN} N blade tension is tight; increase overarm box section depth or reduce throat height.`
    );
  }

  const hSummary: ExtendedMachineSummary = {
    toolId: 'power-hacksaw',
    title: 'Commercial-Blade Mechanical Power Hacksaw',
    shortTitle: 'Power Hacksaw',
    subtitle: `${bSpec.labelUs} / ${bSpec.labelUk} · ${fmtL(maxStockDia, 0)} Cap · ${avgCutSpeedMMin} m/min`,
    viewportTitle: `Power Hacksaw (${bSpec.labelUs} / ${bSpec.labelUk} · ${fmtL(maxStockDia, 0)} Cap)`,
    viewportSubMeta: `· Stroke ${fmtL(strokeLength, 0)} @ ${strokesPerMin} SPM · Tension ${bSpec.tensionN} N · Bow FOS ${bowFos}×`,
    exportSummary: `${bSpec.labelUk} (${bSpec.labelUs}) · Cap Ø${fmtL(maxStockDia, 0)} · ${strokesPerMin} SPM`,
    slug: `power-hacksaw-${bSpec.nomPinMm}mm-${Math.round(maxStockDia)}cap`,
    diagramTitle: 'COMMERCIAL-BLADE POWER HACKSAW — UK/US UNIVERSAL BLADE CHUCKS & PRISMATIC BOW',
    diagramSubtitle: 'Side Elevation: Welded Bed, 0–45° Mitre Vise, Prismatic Trunnion Bow & Return Lift Crank (left) · Blade Chuck & UK/US Pin Travel (right)',
    specCardTitle: 'UK/US Blade Compatibility, Surface Speed & Bow Tension Audit',
    shopNote:
      'Use standard HSS M42 Bimetal power hacksaw blades (Starrett Redstripe, Bahco Sandflex, Eclipse, Lenox): always keep ≥ 3 teeth engaged in thin-wall tube (14–18 TPI) and drop to 6–10 TPI for solid bar.',
    kpis: [
      { label: 'Commercial Blade Fit', value: bSpec.labelUs, subtext: `UK ${bSpec.labelUk} · ±${pinSlotAdjustMm} mm slot`, accent: 'blue' },
      { label: 'Cutting Surface Speed', value: `${avgCutSpeedMMin} m/min`, subtext: `${avgCutSpeedSfm} SFM (${strokesPerMin} SPM · ${bladeTpi} TPI)`, accent: avgCutSpeedMMin <= 34 ? 'emerald' : 'amber' },
      { label: 'Bow Spine Tension FOS', value: `${bowFos}×`, subtext: `${bSpec.tensionN} N preload · ${bowSpineH}×${bowSpineW}×${bowSpineWall} RHS`, accent: bowFos >= 2.0 ? 'emerald' : 'amber' },
      { label: 'Reduction & Cut Thrust', value: `${pulleyRatio}:1 Drive`, subtext: `${motorHp} HP · ~${crankForceN} N peak stroke`, accent: 'slate' },
    ],
    specs: [
      { label: 'Supported Commercial Blades', value: `${bSpec.labelUs} (US) & ${bSpec.labelUk} (UK) — Ø${bSpec.pinDiaMm} mm Stepped Pins`, highlight: 'blue' },
      { label: 'Reciprocating Guide & Bow', value: `Twin Ø${fmtL(guideBarDiaMm, 0)} Hard Chrome Shafts + Linear Bronze Bushes (${bowSpineH}×${bowSpineW} Bow)` },
      { label: 'Capacity & Stroke Clearance', value: `Ø${fmtL(maxStockDia, 0)} @ 90° · ${fmtL(strokeLength, 0)} Stroke (${bladeClearMarginMm} mm Clamp Margin)`, highlight: 'emerald' },
      { label: 'Drive & Return-Stroke Lift', value: driveMethod === 'worm-gear-crank' ? `Worm Gearbox (${pulleyRatio}:1) + Eccentric Relief Cam + Limit Microswitch` : `3-Step V-Belt Countershaft (${pulleyRatio}:1) + Eccentric Relief Cam + Auto Shutoff` },
      { label: 'Feed Control & Counterweight', value: `Hydraulic Damper Dashpot + Sliding 4 kg Cast Weight (Prevents Tooth Slam)` },
      { label: 'Mitre Vise & Machine Bed', value: `0°–45° Swivel Jaw Vise + ${fmtL(sawFootL, 0)}×${fmtL(sawFootW, 0)} Welded RHS/Chip-Pan Bed` },
    ],
    metrics: {
      bladeStandard,
      driveMethod,
      nomPinMm: bSpec.nomPinMm,
      bladeWidthMm: bSpec.widthMm,
      bladeThickMm: bSpec.thickMm,
      pinDiaMm: bSpec.pinDiaMm,
      maxStockDia,
      strokeLength,
      strokesPerMin,
      avgCutSpeedMMin,
      bowSpineH,
      bowClearThroatMm,
      bowFos,
      sawFootL,
      sawFootW,
      sawMassKg,
    },
  };

  const hBom: ToolBillItem[] = [
    {
      itemNo: 1,
      partName: 'Welded Channel/RHS Base Bed, Chip Tray & Swivel Mitre Vise',
      qty: 1,
      material: '100×50×5 mm Channel / RHS + 12 mm Vise Plates + ACME Screw',
      rawStockSize: `${fmtL(sawFootL, 0)} × ${fmtL(sawFootW, 0)} Footprint`,
      finishedSize: `0°–45° quick-pivot vise opening to ${fmtL(maxStockDia + 10, 0)} w/ microswitch stop`,
      toleranceSpec: 'Vise bed flat & perpendicular to blade travel ≤ 0.2 mm',
      notes: 'Weld end-of-cut limit switch bracket under the rear trunnion so saw shuts off automatically',
    },
    {
      itemNo: 2,
      partName: 'Trunnion Pivot Yoke & Twin Prismatic Guide Shafts',
      qty: 1,
      material: `10 mm Laser-Cut Trunnion Plates + 2× Ø${fmtL(guideBarDiaMm, 0)} Induction Chrome Shafts`,
      rawStockSize: `2× Ø${fmtL(guideBarDiaMm, 0)} × ${fmtL(bSpec.nomPinMm + strokeLength + 180, 0)} Ground Bars`,
      finishedSize: '4× Oilite bronze bushings pressed into bow guide block',
      toleranceSpec: 'Parallel within 0.05 mm across full stroke',
      notes: 'Twin cylindrical shafts prevent blade twist far better than single flat slideways',
    },
    {
      itemNo: 3,
      partName: 'Deep-Throat Reciprocating Saw Bow & UK/US Universal Blade Chucks',
      qty: 1,
      material: `${bowSpineH}×${bowSpineW}×${bowSpineWall} RHS Spine + 12 mm Slotted Tangs + M14 Tension Screw`,
      rawStockSize: `Span ${fmtL(bSpec.nomPinMm, 0)} ±${pinSlotAdjustMm} mm + Ø${bSpec.pinDiaMm}/6.5 Stepped Pins`,
      finishedSize: `Accepts BOTH US (${bSpec.labelUs}) & UK (${bSpec.labelUk}) commercial blades`,
      toleranceSpec: 'Front & rear blade slots coplanar to ±0.15 mm',
      notes: 'Offset blade pins slightly or supply reversible 6.5 mm / 8.5 mm dowel pins to cover all brands',
    },
    {
      itemNo: 4,
      partName: driveMethod === 'worm-gear-crank' ? 'Worm Gearbox, Crank Disc & Return-Lift Cam' : '2-Stage 3-Step V-Belt Countershaft, Bull Crank & Return Lift Cam',
      qty: 1,
      material: `${motorHp} HP TEFC Motor + Ø220 mm Crank Wheel + Bronze Connecting Rod`,
      rawStockSize: `3-Step Pulleys + Ø25 Shaft + Pillows + ${pulleyRatio}:1 Reduction`,
      finishedSize: `${strokesPerMin} SPM (${avgCutSpeedMMin} m/min) w/ ${fmtL(strokeLength, 0)} adjustable crank slot`,
      toleranceSpec: 'Slot crank pin from 80–165 mm stroke for different stock diameters',
      notes: 'Include a simple cam lobe on the crank shaft or pivoted dashpot to unload teeth on return stroke',
    },
    {
      itemNo: 5,
      partName: 'Hydraulic Feed Damper Dashpot & Sliding Cast Counterweight',
      qty: 1,
      material: 'Modified Hydraulic Door/Trailer Damper + 4 kg Sliding Bar Weight',
      rawStockSize: '180 mm Stroke Oil Damper w/ Needle Valve + 30×30 Bar',
      finishedSize: 'Cushions bow descent onto round tube & regulates tooth bite pressure',
      toleranceSpec: 'Check-valve bypass allows free rapid lifting by hand',
      notes: 'Never let a power hacksaw drop unchecked onto thin-wall tubing—dashpot saves teeth!',
    },
  ];

  const hOps: MachiningStepSpec[] = [
    {
      opNumber: 'OP 10',
      operation: 'Fabricate Base Bed, Chip Tray & 0°–45° Swivel Mitre Vise',
      machine: 'Bandsaw + MIG Welder + Mill',
      workholding: 'Flat welding bench',
      datumAndTolerance: 'Vise bed datum flat within 0.2 mm',
      instruction: `Weld the ${fmtL(sawFootL, 0)}×${fmtL(sawFootW, 0)} RHS frame, fit the swivel jaw pivot and M18 ACME vise screw, and mount the auto-shutoff microswitch.`,
    },
    {
      opNumber: 'OP 20',
      operation: 'Bore Trunnion Hinge, Press Bronze Bushes & Fit Prismatic Guide Bars',
      machine: 'Milling Machine / Line Borer',
      workholding: 'Pair-clamped trunnion plates',
      datumAndTolerance: `Guide shafts parallel ≤ 0.05 mm; bow clearance ${fmtL(bowClearThroatMm, 0)}`,
      instruction: `Line-ream the trunnion pivot and guide-bar bores together so the reciprocating bow glides with zero bind.`,
    },
    {
      opNumber: 'OP 30',
      operation: 'Machine Universal UK/US Blade Chucks, Stepped Pins & Tension Drawbar',
      machine: 'Lathe + Mill',
      workholding: 'Collet / 4-jaw chuck',
      datumAndTolerance: `Slot width ${(bSpec.thickMm + 0.35).toFixed(2)} mm · ±${pinSlotAdjustMm} mm travel`,
      instruction: `Slit both front & rear blade tangs for ${bSpec.thickMm} mm blades and turn stepped 6.5 / 8.5 mm hardened pins to suit both UK metric and US inch blades.`,
    },
    {
      opNumber: 'OP 40',
      operation: 'Assemble V-Belt Crank Drive, Return-Lift Cam & Test-Cut Bar Stock',
      machine: 'Assembly Bench',
      workholding: 'Vise clamped on test bar',
      datumAndTolerance: `${strokesPerMin} SPM (${avgCutSpeedMMin} m/min); squareness ≤ 0.25 mm/100 mm`,
      instruction: `Tension the ${bSpec.labelUs} blade to ~${bSpec.tensionN} N, set dashpot feed rate, verify auto-shutoff at bottom of cut, and check cut squareness.`,
    },
  ];

  return makeBaseResult(
    'power-hacksaw',
    hSummary,
    hBom,
    hOps,
    warnings,
    sawMassKg,
    STANDARD_STRUCTURAL_HT,
    `${bSpec.labelUs} / ${bSpec.labelUk}`,
    `${avgCutSpeedMMin} m/min (${strokesPerMin} SPM)`,
    Number((bSpec.tensionN / 1000).toFixed(1))
  );
}
