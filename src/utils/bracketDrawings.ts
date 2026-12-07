import {
  CageAssemblyInput,
  CageAssemblyResult,
  EscortFrontLocateType,
  EscortRearLinkageType,
  EscortRearSpringType,
  SheetBendInput,
  TubeBendInput,
  UnitSystem,
} from '../types/engineering';
import { ESCORT_SHEET_SAMPLES, ESCORT_TUBE_SAMPLES } from '../data/escortSamples';
import { BUILD_GUIDE_PACKS } from '../data/buildGuideSamples';

export type DrawingCategory =
  | 'all'
  | 'rear-linkage'
  | 'suspension-struts'
  | 'chassis-cage'
  | 'skid-plates';

export type DrawingTheme = 'blueprint' | 'shop';

export interface DrawingDimensionRow {
  label: string;
  value: string;
}

export interface FabricationDrawingSpec {
  id: string;
  partNumber: string;
  title: string;
  subtitle: string;
  category: Exclude<DrawingCategory, 'all'>;
  manualRef: string;
  material: string;
  qtyPerCar: string;
  linkageTag?: EscortRearLinkageType | 'both';
  rearSpringTag?: EscortRearSpringType | 'all' | 'turreted';
  frontLocateTag?: EscortFrontLocateType | 'both';
  toleranceNote: string;
  fastenersAndHardware: string;
  fabricationNotes: string[];
  dimensionsTable: DrawingDimensionRow[];
  sheetBuilder?: (unit: UnitSystem) => SheetBendInput;
  tubeBuilder?: (unit: UnitSystem) => TubeBendInput;
  /** Custom parametric multi-view drawing primitives */
  kind:
    | '4link-axle-bracket'
    | '4link-cockpit-box'
    | '4link-inside-cover'
    | '4link-radius-rod'
    | 'slipper-roller-box'
    | 'anti-tramp-brackets'
    | 'leaf-hanger-shackle'
    | 'watts-bellcrank'
    | 'watts-diff-cover'
    | 'watts-chassis-tower'
    | 'watts-lateral-rod'
    | 'panhard-body-tower'
    | 'panhard-axle-clevis'
    | 'panhard-rod'
    | 'rear-shock-turret'
    | 'lower-damper-clevis'
    | 'front-strut-brace'
    | 'strut-top-doubler'
    | 'atlas-axle-brace'
    | 'works-sump-guard'
    | 'sump-guard-cradle'
    | 'cage-plinth-plate'
    | 'compression-strut-bracket'
    | 'arb-double-width-bracket'
    | 'wcxm-engine-tower'
    | 'wcxm-assembly'
    | 'ap-brake-assembly'
    | 'bulkhead-flitch-gusset'
    | 'seat-rail-l-bracket'
    | 'generic-bracket';
  /** Generic fallback geometry parameters in mm for non-Escort templates */
  genericParams?: {
    lengthMm: number;
    widthMm: number;
    heightMm: number;
    thicknessMm: number;
    flangesMm: number[];
    bendAngles: number[];
    holeDiaMm?: number;
  };
}

const fmt = (mm: number, unit: UnitSystem, dec?: number): string => {
  if (unit === 'in') {
    const d = dec ?? 2;
    return `${(mm / 25.4).toFixed(d)}"`;
  }
  const d = dec ?? (Math.abs(mm - Math.round(mm)) < 0.08 ? 0 : 1);
  return `${mm.toFixed(d)} mm`;
};

const fmtDual = (mm: number, unit: UnitSystem): string => {
  if (unit === 'in') {
    return `${(mm / 25.4).toFixed(2)}" (${mm.toFixed(1)} mm)`;
  }
  return `${mm.toFixed(1)} mm (${(mm / 25.4).toFixed(2)}")`;
};

const scaleFromMm = (unit: UnitSystem) => (mm: number, dec = unit === 'in' ? 3 : 2) =>
  Number((mm * (unit === 'in' ? 1 / 25.4 : 1)).toFixed(dec));

function findSheetBuilder(id: string): ((unit: UnitSystem) => SheetBendInput) | undefined {
  const esc = ESCORT_SHEET_SAMPLES.find((s) => s.id === id);
  if (esc) return esc.build;
  for (const pack of BUILD_GUIDE_PACKS) {
    const found = pack.sheetSamples.find((s) => s.id === id);
    if (found) return found.build;
  }
  return undefined;
}

function findTubeBuilder(id: string): ((unit: UnitSystem) => TubeBendInput) | undefined {
  const esc = ESCORT_TUBE_SAMPLES.find((s) => s.id === id);
  if (esc) return esc.build;
  for (const pack of BUILD_GUIDE_PACKS) {
    const found = pack.tubeSamples.find((s) => s.id === id);
    if (found) return found.build;
  }
  return undefined;
}

/**
 * Returns full list of custom engineering fabrication drawings for the active template.
 */
export function getFabricationDrawingsForAssembly(
  input: CageAssemblyInput,
  result: CageAssemblyResult,
  unit: UnitSystem
): FabricationDrawingSpec[] {
  const toMm = (v: number) => (unit === 'in' ? v * 25.4 : v);

  if (input.templateId === 'escort-gr4') {
    const rearSpring: EscortRearSpringType = input.escortRearSpring ?? 'coilover-4link';
    const linkage: EscortRearLinkageType =
      rearSpring === 'coilover-4link' && input.escortRearLinkage === 'leaf-only'
        ? '5-link-panhard'
        : input.escortRearLinkage ?? '5-link-panhard';
    const frontLocate: EscortFrontLocateType = input.escortFrontLocate ?? 'compression-strut';
    // Measure live strut-top span STL -> STR from the current model
    const stl = input.nodes.find((n) => n.id === 'STL');
    const str = input.nodes.find((n) => n.id === 'STR');
    const liveStrutSpanMm =
      stl && str
        ? toMm(Math.hypot(stl.x - str.x, stl.y - str.y, stl.z - str.z))
        : 998;

    const allEscort: FabricationDrawingSpec[] = [
      // 1. 4-Link Axle Casing Twin-Hole Bracket
      {
        id: 'dwg-4link-axle-bracket',
        partNumber: '905-511-04',
        title: '4-Link Axle Casing Twin-Hole Bracket',
        subtitle: 'Heavy-duty double-shear Atlas/English axle tube saddle (LH/RH)',
        category: 'rear-linkage',
        manualRef: 'Ford Escort Rally Prep Sec 5.11, Fig. 4',
        material: '8 SWG (4.0 mm / 0.157") Mild Steel Plate (BS 1449 CR4 / A36)',
        qtyPerCar: '2 Assemblies (LH & RH)',
        linkageTag: 'both',
        rearSpringTag: 'coilover-4link',
        toleranceNote: 'Pin hole concentricity ±0.2 mm across cheek pair; Ø64 mm saddle fit ±0.3 mm',
        fastenersAndHardware: '2× 1/2" UNF × 3" Grade 8 / AN8 bolts, Nyloc nuts & machined aluminum spacers',
        fabricationNotes: [
          'Fold from single 4.0 mm blank on 5.0 mm inside radius punch to form 52.0 mm internal jaw width (60.0 mm OD).',
          'Ream or drill upper & lower 1/2" UNF (12.7 mm) link pin bores at exact 5.00" (127.0 mm) vertical pitch for HD Chrome-Moly rod ends.',
          'Profile Ø64.0 mm semicircular rear cutout to hug the Atlas Group 4 axle tube square to the pinion flange datum.',
          'Stitch-weld fully around tube saddle before stress-relieving; avoid warping cheek jaw width.',
        ],
        dimensionsTable: [
          { label: 'Jaw Width (ID / OD)', value: `${fmt(52, unit)} ID / ${fmt(60, unit)} OD` },
          { label: 'Plate Thickness', value: fmtDual(4.0, unit) },
          { label: 'Overall Bracket Height', value: fmtDual(178, unit) },
          { label: 'Cheek Depth Fore-Aft', value: fmtDual(68, unit) },
          { label: 'Pin-to-Pin Vertical Pitch', value: fmtDual(127.0, unit) },
          { label: 'Axle Tube Cutout Bore', value: fmtDual(64.0, unit) },
        ],
        sheetBuilder: findSheetBuilder('escort-5link-axle-bracket'),
        kind: '4link-axle-bracket',
      },
      // 2. 4-Link Forward Cockpit Box Bracket
      {
        id: 'dwg-4link-cockpit-box',
        partNumber: '905-511-03',
        title: '4-Link Forward Cockpit Box Bracket',
        subtitle: 'Stepped twin-pin chassis pickup channel welded inside floorplan',
        category: 'rear-linkage',
        manualRef: 'Ford Escort Rally Prep Sec 5.11, Fig. 3',
        material: '14 SWG (2.03 mm / 0.080") Mild Steel Sheet',
        qtyPerCar: '2 Assemblies (LH & RH)',
        linkageTag: 'both',
        rearSpringTag: 'coilover-4link',
        toleranceNote: 'Vertical pin pitch 127.0 ± 0.25 mm; 52.0 mm jaw parallel ±0.5°',
        fastenersAndHardware: '2× 1/2" UNF Grade 8 / AN8 clevis bolts; 16 SWG top-hat cockpit seal cover',
        fabricationNotes: [
          'Press-brake U-channel to 52.0 mm inside jaw width (56.1 mm OD), then form ramped side cheeks (133° / 120° / 107° profile).',
          'Drill twin 1/2" UNF (Ø12.7 mm) link pin bores at 5.00" (127.0 mm) center spacing for HD Chrome-Moly Rose joints.',
          'Tack onto chassis longitudinal & floor pan datum so both 4-link arms sit horizontal (±2°) at normal rally ride height.',
          'Seam-weld perimeter inside & underside directly into rail/heelboard box step to eliminate flex under 300+ bhp launch loads.',
        ],
        dimensionsTable: [
          { label: 'Channel Inside Width', value: fmtDual(52.0, unit) },
          { label: 'Material Gauge', value: `14 SWG (${fmt(2.03, unit)})` },
          { label: 'Box Height / Length', value: `${fmt(157.5, unit)} × ${fmt(155, unit)}` },
          { label: 'Pin Vertical Pitch', value: fmtDual(127.0, unit) },
          { label: 'Ramp Flange Bends', value: '133° / 120° / 90°' },
        ],
        sheetBuilder: findSheetBuilder('escort-4link-bracket'),
        kind: '4link-cockpit-box',
      },
      // 3. 4-Link Inside Cockpit Arm Cover
      {
        id: 'dwg-4link-inside-cover',
        partNumber: '905-511-02',
        title: '4-Link Inside Cockpit Arm Cover (Top-Hat)',
        subtitle: 'Folded top-hat fire/gravel tunnel sealing upper 4-link pockets',
        category: 'rear-linkage',
        manualRef: 'Ford Escort Rally Prep Sec 5.11, Fig. 2',
        material: '16 SWG (1.63 mm / 0.064") Mild Steel Sheet',
        qtyPerCar: '2 Covers (LH & RH)',
        linkageTag: 'both',
        rearSpringTag: 'coilover-4link',
        toleranceNote: 'Overall ±1.0 mm; trim rear face on car to seat flush against rear seat bulkhead',
        fastenersAndHardware: 'Continuous MIG stitch / seam weld + seam sealer to floor pan',
        fabricationNotes: [
          'Fold 5-flange top-hat profile: 3/4" (19.05 mm) weld lip, 5" (127 mm) web, 2" (50.8 mm) crown, 5" web, 3/4" lip.',
          'Trial-fit over Sec 5.11 Fig. 3 forward box and notch rear end to suit seat heel-board.',
          'Check full bump travel of upper 23¼" 4-link bar inside pocket before welding closed.',
        ],
        dimensionsTable: [
          { label: 'Overall Length', value: fmtDual(495.3, unit) },
          { label: 'Internal Pocket', value: `${fmt(50.8, unit)} W × ${fmt(127.0, unit)} H` },
          { label: 'Floor Weld Flanges', value: `2 × ${fmtDual(19.05, unit)}` },
          { label: 'Blank Width × Gauge', value: `${fmt(342.9, unit)} × 16 SWG (${fmt(1.63, unit)})` },
        ],
        sheetBuilder: findSheetBuilder('escort-4link-cover'),
        kind: '4link-inside-cover',
      },
      // 4. 23¼" 4-Link Radius Arm Assembly
      {
        id: 'dwg-4link-radius-rod',
        partNumber: '905-511-01',
        title: '23¼" 4-Link Radius Arm & 1/2" HD Rose Joint Assembly',
        subtitle: '1" upper & heavy-duty 1⅛" lower parallel trailing links (4 required per car)',
        category: 'rear-linkage',
        manualRef: 'Ford Escort Rally Prep Sec 5.11 (300+ bhp Spec)',
        material: 'Upper: 1.00"×10ga (25.4×3.25 mm) CDS · Lower: 1⅛"×10ga (28.58×3.25 mm) CDS + 1/2" UNF Inserts',
        qtyPerCar: '4 Complete Arms (2 Upper, 2 HD Lower)',
        linkageTag: 'both',
        rearSpringTag: 'coilover-4link',
        toleranceNote: 'Installed pin-to-pin 590.5 ± 1.0 mm (23.25"); LH/RH threads for in-situ adjustment',
        fastenersAndHardware: '8× Heavy-duty 1/2"×1/2" UNF Chrome-Moly Teflon-lined Rose joints + jam nuts + high-misalignment spacers',
        fabricationNotes: [
          'Cut 1"×10ga CDS for upper arms and upgraded 1⅛" (28.58 mm) × 10ga (3.25 mm wall) CDS for compression-loaded lower arms.',
          'TIG weld machined 1/2" UNF weld-in tube inserts (one RH thread, one LH thread per arm) with 360° chamfered root pass.',
          'Assemble with anti-seize and set baseline center-to-center length to 23¼" (590.5 mm) at ride height.',
          'Parallel upper & lower lengths keep pinion nose angle constant (~0° change) throughout 160 mm suspension travel.',
        ],
        dimensionsTable: [
          { label: 'Center-to-Center Length', value: fmtDual(590.55, unit) },
          { label: 'Upper Tube Section', value: `${fmt(25.4, unit)} OD × ${fmt(3.25, unit)} wall CDS` },
          { label: 'Lower Tube Section (HD)', value: `${fmt(28.58, unit)} OD × ${fmt(3.25, unit)} wall CDS` },
          { label: 'Rod End Threads', value: '1/2" UNF Chrome-Moly (RH/LH)' },
          { label: 'Spacer Stack Width', value: `${fmt(52.0, unit)} total (to match jaw)` },
        ],
        kind: '4link-radius-rod',
      },
      // 4b. Competition Slipper Leaf Rear Roller Box (Rally Slipper Spec)
      {
        id: 'dwg-slipper-roller-box',
        partNumber: '905-514-01',
        title: 'Competition Slipper Leaf Rear Roller Box & Cross-Rollers',
        subtitle: 'Welded chassis box with twin phosphor-bronze rollers replacing rear shackles',
        category: 'rear-linkage',
        manualRef: 'Ford Escort Rally Prep (Slipper Leaf Spec)',
        material: '8 SWG (4.0 mm) Mild Steel Box + Ø22 mm Bronze/Delrin Rollers',
        qtyPerCar: '2 Boxes + 4 Cross-Rollers (LH & RH @ ±450 mm)',
        linkageTag: 'both',
        rearSpringTag: 'slipper-leaf',
        toleranceNote: 'Inner box width 66.0 mm (clearing 60 mm leaf width); rollers parallel ±0.3°',
        fastenersAndHardware: '4× Ø12.7 mm hardened cross-pins + circlips + front hanger 1/2" UNF bolt',
        fabricationNotes: [
          'Fold 4.0 mm mild steel channel (82 / 74 / 82 mm, 140 mm long) and weld flush under ±450 mm rear longitudinal rail.',
          'Bore twin Ø12.7 mm cross-pin holes spaced vertically to trap the upturned 2-leaf parabolic slipper tail.',
          'Grease bronze/Delrin rollers lightly so the flat slipper leaf slides freely fore-aft without shackle lateral sway.',
        ],
        dimensionsTable: [
          { label: 'Box Length × Internal Jaw', value: `${fmt(140, unit)} × ${fmt(66, unit)} ID` },
          { label: 'Plate Thickness', value: `8 SWG (${fmt(4.0, unit)})` },
          { label: 'Cross-Roller Diameter', value: `Ø${fmt(22, unit)} Bronze / Delrin` },
          { label: 'Leaf Spring Width', value: fmtDual(60.0, unit) },
        ],
        kind: 'slipper-roller-box',
      },
      // 4c. Anti-Tramp Bar Brackets & 20½" CDS Bars (Rally Slipper Spec)
      {
        id: 'dwg-anti-tramp-brackets',
        partNumber: '905-514-02',
        title: 'Group 4 Anti-Tramp Bar Brackets & 20½" CDS Rods',
        subtitle: 'Twin forward axle-windup reaction rods with 1/2" Rose joints (TR1 / TR2)',
        category: 'rear-linkage',
        manualRef: 'Ford Escort Rally Prep (Slipper Anti-Tramp Spec)',
        material: '1.00" × 12 SWG (25.4 × 2.64 mm) CDS + 4.0 mm Clevis Brackets',
        qtyPerCar: '2 Complete Bars + 4 Weld-On Clevises (LH & RH)',
        linkageTag: 'both',
        rearSpringTag: 'slipper-leaf',
        toleranceNote: 'Installed pin-to-pin 520.0 ± 1.0 mm (20½"); clevis jaw 44.0 mm ID',
        fastenersAndHardware: '4× 1/2" UNF PTFE Rose joints (2 LH, 2 RH) + Gr.8 clevis bolts + Nyloc nuts',
        fabricationNotes: [
          'Weld 4.0 mm forward double-shear brackets onto ±450 mm chassis rails 495 mm ahead of rear axle.',
          'Weld lower axle clevises directly beneath/ahead of Atlas leaf saddle plates.',
          'Adjust Rose-joint turnbuckles so bars hold neutral zero-preload at rally ride height, preventing leaf S-windup under launch & braking.',
        ],
        dimensionsTable: [
          { label: 'Pin-to-Pin Length', value: fmtDual(520.0, unit) },
          { label: 'Tube Section', value: `${fmt(25.4, unit)} OD × ${fmt(2.64, unit)} wall CDS` },
          { label: 'Bracket Wall / Jaw', value: `${fmt(4.0, unit)} / ${fmt(44, unit)} ID` },
        ],
        kind: 'anti-tramp-brackets',
      },
      // 4d. Standard Escort Leaf Spring Front Hanger, Rear Shackle & U-Bolt Plate
      {
        id: 'dwg-leaf-hanger-shackle',
        partNumber: '905-515-01',
        title: 'Standard Escort Leaf Front Hanger, Shackle Plates & U-Bolt Mount',
        subtitle: 'Multi-leaf semi-elliptic chassis mounts & under-axle inclined shock pin plate',
        category: 'rear-linkage',
        manualRef: 'Ford Escort Mk1/Mk2 Standard / RS2000 Spec',
        material: '3.0 mm Front Hanger / 5.0 mm Shackle Plates / 8.0 mm Axle Clamp Plate',
        qtyPerCar: '2 Front Hangers + 4 Shackle Plates + 2 Lower U-Bolt Plates',
        linkageTag: 'both',
        rearSpringTag: 'standard-leaf',
        toleranceNote: 'Shackle pin pitch 80.0 ± 0.3 mm; leaf spring rail centers ±450.0 mm',
        fastenersAndHardware: '4× M12 U-bolts, 6× PU/rubber eye bushes, 2× 1/2" front pins + 4× shackle pins',
        fabricationNotes: [
          'Mount 3.0 mm front fixed hanger bracket at ±450 mm under rear rail kick-up ahead of leaf pack.',
          'Assemble 5.0 mm twin-plate swinging rear shackle (80 mm pin pitch) from rear frame rail tube to rear rolled spring eye.',
          'Clamp 4-leaf semi-elliptic pack beneath Atlas casing using 8.0 mm lower saddle plate with integrated M12 inclined shock pin stud.',
        ],
        dimensionsTable: [
          { label: 'Shackle Pin Pitch', value: fmtDual(80.0, unit) },
          { label: 'Shackle Plate Gauge', value: fmtDual(5.0, unit) },
          { label: 'U-Bolt Clamp Plate', value: `${fmt(134, unit)} × ${fmt(96, unit)} × ${fmt(8.0, unit)}` },
          { label: 'Leaf Spring Width', value: fmtDual(60.0, unit) },
        ],
        kind: 'leaf-hanger-shackle',
      },
      // 5. 6-LINK WATTS: Billet/Profiled Bellcrank Rocker
      {
        id: 'dwg-watts-bellcrank',
        partNumber: '905-512-02',
        title: '6-Link Watts Linkage Bellcrank Rocker Arm',
        subtitle: 'Central Atlas diff-mounted equalizing rocker (136 mm throw)',
        category: 'rear-linkage',
        manualRef: 'Ford Escort Rally Prep Sec 5.12 (Watts Kit)',
        material: '12.0 mm (0.472") EN16 / 4140 Profiled Steel or 7075-T6 Alloy',
        qtyPerCar: '1 Rocker Assembly + Twin Angular Contact Bearings',
        linkageTag: '6-link-watts',
        toleranceNote: 'Pivot bore Ø25.00 H7; top & bottom pin bores symmetrical 68.00 ± 0.10 mm',
        fastenersAndHardware: '1× M16 / 5/8" UNF high-tensile center pivot bolt + 2× 7/16" UNF top/bottom Rose joint bolts',
        fabricationNotes: [
          'CNC profile or mill 12.0 mm EN16/4140 blank with central Ø44 mm bearing boss and tapered dogbone arms.',
          'Press-fit sealed twin-row ball bearing or bronze/needle bush assembly into center bore.',
          'Upper & lower link bores sit strictly collinear at ±68.0 mm (5.35" / 136.0 mm total pin-to-pin throw).',
          'Verify rocker stands vertical at static rally ride height so axle moves purely vertically with zero lateral arc.',
        ],
        dimensionsTable: [
          { label: 'Pin-to-Pin Throw', value: fmtDual(136.0, unit) },
          { label: 'Half-Throw (Center to Eye)', value: fmtDual(68.0, unit) },
          { label: 'Overall Rocker Length', value: fmtDual(174.0, unit) },
          { label: 'Plate Thickness', value: fmtDual(12.0, unit) },
          { label: 'Center Pivot Bore', value: `${fmt(25.0, unit)} (Bearing OD ${fmt(42, unit)})` },
          { label: 'Link End Bores', value: '2× 7/16" UNF (Ø11.2 mm)' },
        ],
        kind: 'watts-bellcrank',
      },
      // 6. 6-LINK WATTS: Diff Cover & Twin-Shear Pivot Bracket
      {
        id: 'dwg-watts-diff-cover',
        partNumber: '905-512-01',
        title: '6-Link Watts Atlas Diff Cover & Pivot Saddle',
        subtitle: 'Reinforced 5.0 mm rear diff cover with forward gusseted bearing carrier (360° rocker clearance)',
        category: 'rear-linkage',
        manualRef: 'Ford Escort Rally Prep Sec 5.12 (Watts Kit)',
        material: '5.0 mm Mild Steel Plate + Ø44 mm EN8 Turned Bearing Housing',
        qtyPerCar: '1 Assembly',
        linkageTag: '6-link-watts',
        toleranceNote: 'Pivot bolt axis perpendicular to axle centerline ±0.3°; oil-tight continuous weld',
        fastenersAndHardware: '3/4" UNF high-tensile center spindle bolt, thrust washer, M8 perimeter cover bolts & filler plug',
        fabricationNotes: [
          'Form 5.0 mm rear diff cover dome/saddle to clear the Atlas 4HA/Group 4 crownwheel with minimum 12 mm internal oil clearance.',
          'Weld dual 5.0 mm vertical gussets forward of the rocker plane supporting a Ø44 mm bearing carrier housing so the bellcrank pivots freely through 360° without cheek interference.',
          'Mount the rocker arm aft of the thrust washer with double-shear 24 mm end forks aligned to WL1/WL2 Rose joints.',
        ],
        dimensionsTable: [
          { label: 'Cover Plate Gauge', value: fmtDual(5.0, unit) },
          { label: 'Flange Footprint', value: `${fmt(215, unit)} × ${fmt(195, unit)}` },
          { label: 'Pivot Rearward Offset', value: fmtDual(155, unit) },
          { label: 'Rocker End Fork Jaw', value: fmtDual(24, unit) },
          { label: 'Center Pivot Spindle', value: '3/4" UNF (Ø19.0 mm)' },
        ],
        kind: 'watts-diff-cover',
      },
      // 7. 6-LINK WATTS: LH/RH Bodyshell Drop Towers
      {
        id: 'dwg-watts-chassis-tower',
        partNumber: '905-512-03',
        title: '6-Link Watts Linkage Chassis Drop Towers (LH & RH)',
        subtitle: 'Handed rear chassis rail drop brackets at ±450 mm lateral span',
        category: 'rear-linkage',
        manualRef: 'Ford Escort Rally Prep Sec 5.12 (Watts Kit)',
        material: '10 SWG (3.0 mm / 0.118") Mild Steel Plate',
        qtyPerCar: '1 Pair (LH High / RH Low)',
        linkageTag: '6-link-watts',
        toleranceNote: 'LH/RH pin heights offset ±68 mm symmetric about static rocker pivot Z; jaw 44 ± 0.3 mm',
        fastenersAndHardware: '2× 7/16" UNF Grade 8 clevis bolts + top/bottom crush tubes inside chassis rails',
        fabricationNotes: [
          'Fold 3.0 mm C-channel tower (50.8 × 63.5 × 50.8 mm, 152.4 mm drop) and add triangular gusset webs to chassis rail.',
          'Mount LH tower at +450 mm lateral with pin bore matching upper rocker eye (Z_axle + 68 mm).',
          'Mount RH tower at −450 mm lateral with pin bore matching lower rocker eye (Z_axle − 68 mm) so both rods sit level.',
        ],
        dimensionsTable: [
          { label: 'Tower Length / Drop', value: fmtDual(152.4, unit) },
          { label: 'U-Channel Section', value: `${fmt(50.8, unit)} × ${fmt(63.5, unit)} × ${fmt(50.8, unit)}` },
          { label: 'Wall Thickness', value: `10 SWG (${fmt(3.0, unit)})` },
          { label: 'Lateral Rail Span', value: `±${fmt(450, unit)} (${fmt(900, unit)} C-C)` },
          { label: 'Vertical Pin Offset', value: `LH +${fmt(68, unit)} / RH -${fmt(68, unit)}` },
        ],
        sheetBuilder: findSheetBuilder('escort-watts-bracket'),
        kind: 'watts-chassis-tower',
      },
      // 8. 6-LINK WATTS: Twin 17¾" Lateral Watts Rods
      {
        id: 'dwg-watts-lateral-rod',
        partNumber: '905-512-04',
        title: '6-Link Watts Equal-Length Lateral Rods (Pair)',
        subtitle: 'Twin 17¾" (450 mm) push/pull lateral locating bars',
        category: 'rear-linkage',
        manualRef: 'Ford Escort Rally Prep Sec 5.12 (Watts Kit)',
        material: '1.00" × 12 SWG (25.4 × 2.64 mm) CDS E355 + 7/16" UNF Inserts',
        qtyPerCar: '2 Equal-Length Rods (Upper LH & Lower RH)',
        linkageTag: '6-link-watts',
        toleranceNote: 'Upper & lower rod lengths matched within ±0.5 mm at 450.0 mm center-to-center',
        fastenersAndHardware: '4× 7/16" UNF Rose joints (2 LH, 2 RH) + jam nuts + stainless misalignment cones',
        fabricationNotes: [
          'Set both upper (LH) and lower (RH) lateral rods to equal 450.0 mm (17.72") eye-to-eye length.',
          'Ensure both rods sit level within ±1° when chassis rests at rally curb ride height.',
          'Adjust turnbuckle bodies slightly to center the axle symmetrically inside the bubble/RS arches.',
        ],
        dimensionsTable: [
          { label: 'Eye-to-Eye Length', value: fmtDual(450.0, unit) },
          { label: 'Tube Section', value: `${fmt(25.4, unit)} OD × ${fmt(2.64, unit)} wall CDS` },
          { label: 'Rod End Size', value: '7/16" UNF Spherical Rose' },
        ],
        kind: 'watts-lateral-rod',
      },
      // 9. 5-LINK PANHARD: Bodyshell Drop Tower
      {
        id: 'dwg-panhard-body-tower',
        partNumber: '905-513-01',
        title: '5th-Link Panhard Rod Bodyshell Drop Tower',
        subtitle: '145 mm gusseted rear chassis rail drop tower for lateral locator',
        category: 'rear-linkage',
        manualRef: 'Ford Escort Rally Prep Sec 5.13',
        material: '10 SWG (3.0 mm / 0.118") Mild Steel Plate',
        qtyPerCar: '1 Assembly (LH Rear Rail)',
        linkageTag: '5-link-panhard',
        toleranceNote: 'Jaw width 52.0 ± 0.3 mm; drop height set so 28¼" rod sits horizontal at ride height',
        fastenersAndHardware: '1× 1/2" UNF × 3" Grade 8 bolt, Nyloc nut, internal rail reinforcement sleeve',
        fabricationNotes: [
          'Fold 3.0 mm U-channel (58 × 58 × 58 mm, 145 mm deep) and add diagonal 3.0 mm side brace to rear boot floor rail.',
          'Drill multiple height adjustment holes at 20 mm increments on 1/2" (12.7 mm) centers for roll-center tuning.',
          'Weld 16 SWG boot floor stiffener gusset across top of rail so lateral cornering loads transfer into C-pillar bay.',
        ],
        dimensionsTable: [
          { label: 'Drop Tower Length', value: fmtDual(145, unit) },
          { label: 'U-Channel Profile', value: `${fmt(58, unit)} × ${fmt(58, unit)} × ${fmt(58, unit)}` },
          { label: 'Plate Thickness', value: `10 SWG (${fmt(3.0, unit)})` },
          { label: 'Pivot Bolt Bore', value: '1/2" UNF (Ø12.7 mm)' },
        ],
        sheetBuilder: findSheetBuilder('escort-panhard-tower'),
        kind: 'panhard-body-tower',
      },
      // 10. 5-LINK PANHARD: Axle Clevis Saddle
      {
        id: 'dwg-panhard-axle-clevis',
        partNumber: '905-513-02',
        title: '5th-Link Panhard Rod Axle Clevis Bracket',
        subtitle: 'Double-shear Atlas axle casing clevis inboard of RH 4-link bracket',
        category: 'rear-linkage',
        manualRef: 'Ford Escort Rally Prep Sec 5.13',
        material: '8 SWG (4.0 mm / 0.157") Mild Steel Plate',
        qtyPerCar: '1 Assembly (RH Axle Tube)',
        linkageTag: '5-link-panhard',
        toleranceNote: '50.0 mm internal jaw; mounted inboard of RH 4-link at -265 mm, clear of outboard ±539 mm coilovers',
        fastenersAndHardware: '1× 1/2" UNF Grade 8 clevis bolt + steel misalignment spacers',
        fabricationNotes: [
          'Fold 4.0 mm U-clevis (54 × 54 × 54 mm) and notch forward cheeks to Ø64.0 mm Atlas tube radius.',
          'Locate inboard of RH 4-link bracket (-265 mm) and aft of axle tube to clear both the diff dome and outboard coilover.',
          'Fully stitch-weld to rear face of axle tube without overheating hub bearing journal.',
        ],
        dimensionsTable: [
          { label: 'Axle Offset (C-C)', value: fmtDual(155, unit) },
          { label: 'Folded Profile', value: `${fmt(54, unit)} × ${fmt(54, unit)} × ${fmt(54, unit)}` },
          { label: 'Plate Thickness', value: `8 SWG (${fmt(4.0, unit)})` },
          { label: 'Axle Tube Saddle', value: fmtDual(64.0, unit) },
        ],
        kind: 'panhard-axle-clevis',
      },
      // 11. 5-LINK PANHARD: 28¼" Panhard Rod
      {
        id: 'dwg-panhard-rod',
        partNumber: '905-513-03',
        title: '28¼" (715 mm) 5th-Link Panhard Rod Assembly',
        subtitle: 'Lateral locating bar spanning LH rail tower to RH axle clevis',
        category: 'rear-linkage',
        manualRef: 'Ford Escort Rally Prep Sec 5.13',
        material: '1.00" × 12 SWG (25.4 × 2.64 mm) CDS E355 + 1/2" UNF Inserts',
        qtyPerCar: '1 Complete Rod Assembly',
        linkageTag: '5-link-panhard',
        toleranceNote: 'Installed pin-to-pin 715.0 ± 1.5 mm (28.15"); horizontal ±1.5° at static ride height',
        fastenersAndHardware: '2× 1/2" UNF heavy-duty Rose joints (1 LH, 1 RH) + jam nuts + dust boots',
        fabricationNotes: [
          'Machine LH and RH 1/2" UNF weld-in inserts into 1" × 12ga CDS tube so axle centering can be dialed on the car.',
          'Keep rod level (28¼" / 715 mm) clearing diff dome, 4-link arms, and outboard ±539 mm coilovers.',
        ],
        dimensionsTable: [
          { label: 'Eye-to-Eye Length', value: fmtDual(715.0, unit) },
          { label: 'Tube Section', value: `${fmt(25.4, unit)} OD × ${fmt(2.64, unit)} wall CDS` },
          { label: 'Rod End Size', value: '1/2" UNF Spherical Rose' },
        ],
        kind: 'panhard-rod',
      },
      // 12. Rear Coilover Shock Absorber Turret Box
      {
        id: 'dwg-rear-shock-turret',
        partNumber: '905-504-01',
        title: 'Rear Coilover Shock Absorber Turret Box & Cap',
        subtitle: 'Group 4 round/square-top wheelarch damper tower (pair)',
        category: 'suspension-struts',
        manualRef: 'Ford Escort Rally Prep Sec 5.4 (RS Turret Kit)',
        material: '14 SWG (2.03 mm) Mild Steel Box + 1/8" (3.2 mm) Top Cap',
        qtyPerCar: '2 Complete Turrets (LH & RH)',
        linkageTag: 'both',
        rearSpringTag: 'turreted',
        toleranceNote: 'Vertical plumb 0° fore-aft, 4°–6° inward cant matching damper axis; cap center Ø12.5 mm',
        fastenersAndHardware: '2× M12 / 1/2" UNF coilover top pins, twin elastomer donut bushes, cupped washers & Nyloc stiffnuts',
        fabricationNotes: [
          'Fold 5-flange 460 mm tall turret body (16 / 110 / 108 / 110 / 16 mm) from 14 SWG sheet.',
          'Trim bottom flange arc to suit inner wheelarch profile directly above the Atlas axle centerline.',
          'Weld 3.2 mm (1/8") heavy top cap plate flush inside crown and assemble twin upper/lower elastomer donuts + crush sleeve so piston shaft pivots without binding.',
          'Seam-weld to inner arch, chassis rail, and rear firewall brace (or tie directly to rear cage downbars).',
        ],
        dimensionsTable: [
          { label: 'Overall Tower Height', value: fmtDual(460, unit) },
          { label: 'Tower Section', value: `${fmt(110, unit)} × ${fmt(108, unit)} (+${fmt(16, unit)} lips)` },
          { label: 'Body / Top Cap Gauge', value: `${fmt(2.03, unit)} / ${fmt(3.2, unit)}` },
          { label: 'Top Mounting Bore', value: `${fmt(12.5, unit)} (1/2" Pin + Bush)` },
        ],
        sheetBuilder: findSheetBuilder('escort-shock-turret'),
        kind: 'rear-shock-turret',
      },
      // 13. Works Lower Damper -> Axle U-Clevis
      {
        id: 'dwg-lower-damper-clevis',
        partNumber: '905-506-01',
        title: 'Works Lower Damper → Atlas Axle U-Clevis',
        subtitle: 'Double-shear lower Bilstein damper mount welded to axle casing',
        category: 'suspension-struts',
        manualRef: 'Ford Escort Rally Prep Sec 5.6',
        material: '8 SWG (4.0 mm / 0.157") Mild Steel Plate',
        qtyPerCar: '2 Clevises (LH & RH)',
        linkageTag: 'both',
        rearSpringTag: 'turreted',
        toleranceNote: 'Inner jaw 46.0 ± 0.3 mm (for 1/2" Bilstein spherical Rose-joint + misalignment spacers)',
        fastenersAndHardware: '2× 1/2" UNF × 3" Grade 8 bolts + spherical monoball + nitrile seals + billet spacers + Nyloc nuts',
        fabricationNotes: [
          'Fold 4.0 mm plate into 46 mm inner jaw U-channel (52 / 54 / 52 mm flanges × 64 mm wide).',
          'Notch U-saddle base radially to hug Ø64 mm Atlas axle tube angled rearward/vertical along damper line.',
          'Fit spherical monoball bearing + misalignment spacers inside lower damper eye so damper articulates freely across full ±80 mm bump/droop without binding.',
        ],
        dimensionsTable: [
          { label: 'Inner Jaw Width', value: fmtDual(46.0, unit) },
          { label: 'Plate Thickness', value: `8 SWG (${fmt(4.0, unit)})` },
          { label: 'Cheek Length / Width', value: `${fmt(52, unit)} × ${fmt(64, unit)}` },
          { label: 'Damper Eye Bolt', value: '1/2" UNF (Ø12.7 mm)' },
        ],
        sheetBuilder: findSheetBuilder('escort-axle-damper-clevis'),
        kind: 'lower-damper-clevis',
      },
      // 14. Front 1" Twin-Cam / BDA Strut Tower Brace
      {
        id: 'dwg-front-strut-brace',
        partNumber: '905-107-01',
        title: 'Front 1" CDS Twin-Cam / BDA Strut Tower Cross-Brace',
        subtitle: 'Removable double-swept front strut tower brace + end clevises',
        category: 'suspension-struts',
        manualRef: 'Ford Escort Rally Prep Sec 1.7',
        material: '1.00" × 0.095" (25.4 × 2.41 mm) CDS E355 + 4 mm Clevis Lugs',
        qtyPerCar: '1 Brace Assembly',
        linkageTag: 'both',
        toleranceNote: `Span ${fmt(liveStrutSpanMm, unit)} (matches STL–STR); cam cover clearance ≥ 25 mm`,
        fastenersAndHardware: '2× M10×1.5 Grade 10.9 clevis bolts + 6× M8 turret top studs',
        fabricationNotes: [
          'Bend 1.00" × 0.095" CDS tube at 2 × 18° sweeps on 3.00" (76.2 mm) CLR die to raise/offset bar clear of BDA/Pinto cam cover.',
          'Trim outer legs to exact STL–STR chassis turret centerline span and weld twin 4 mm double-shear clevis end tangs or 3-bolt rings.',
          'Bolt through Sec 1.2 3.0 mm turret top doubler rings using M10 shear bolts.',
        ],
        dimensionsTable: [
          { label: 'Live Chassis Span (STL–STR)', value: fmtDual(liveStrutSpanMm, unit) },
          { label: 'Tube Section & CLR', value: `${fmt(25.4, unit)} × ${fmt(2.41, unit)} @ ${fmt(76.2, unit)} CLR` },
          { label: 'Bend Angles', value: '2 × 18° (BDA Clearance Sweep)' },
          { label: 'Clevis Pivot Bolts', value: '2× M10 × 1.5 Gr. 10.9' },
        ],
        tubeBuilder: findTubeBuilder('escort-strut-brace'),
        kind: 'front-strut-brace',
      },
      // 15. Front Strut Turret Top Doubler Ring
      {
        id: 'dwg-strut-top-doubler',
        partNumber: '905-102-01',
        title: 'Front Strut Turret Top Doubler Ring & Wing Lip',
        subtitle: '3.0 mm anti-mushrooming inner-wing top reinforcement',
        category: 'suspension-struts',
        manualRef: 'Ford Escort Rally Prep Sec 1.2 & 1.7',
        material: '10 SWG (3.0 mm / 1/8") Mild Steel Plate',
        qtyPerCar: '2 Rings (LH & RH)',
        linkageTag: 'both',
        toleranceNote: 'Center cutout Ø88 mm; 3-bolt top mount PCD Ø114.3 mm (4.50")',
        fastenersAndHardware: '6× M8×30 Gr. 10.9 top mount bolts + alloy eccentric/concentric camber top mounts',
        fabricationNotes: [
          'Cut annular Ø136 mm OD × Ø88 mm ID plate from 3.0 mm steel with 72° outer wing return flange.',
          'Drill 3× Ø9.0 mm holes equally spaced on 4.50" (114.3 mm) PCD (plus eccentric camber slots if specified).',
          'Rosette & perimeter seam-weld onto top of standard or Group 4 pressed strut tower.',
        ],
        dimensionsTable: [
          { label: 'Outer Ring / Inner Bore', value: `Ø${fmt(136, unit)} OD / Ø${fmt(88, unit)} ID` },
          { label: '3-Bolt Top Mount PCD', value: `3× Ø${fmt(9, unit)} on Ø${fmt(114.3, unit)} PCD` },
          { label: 'Plate Thickness', value: fmtDual(3.0, unit) },
        ],
        sheetBuilder: findSheetBuilder('escort-strut-top-doubler'),
        kind: 'strut-top-doubler',
      },
      // 16. Atlas Axle Underslung Truss Brace
      {
        id: 'dwg-atlas-axle-brace',
        partNumber: '905-602-01',
        title: 'Atlas Axle Underslung Truss Stiffening Brace',
        subtitle: '1¼" CDS tubular truss preventing axle housing flex under heavy jumps',
        category: 'suspension-struts',
        manualRef: 'Ford Escort Rally Prep Sec 6.2 (p. 49)',
        material: '1.25" × 14 SWG (31.75 × 2.03 mm) CDS E355',
        qtyPerCar: '1 Truss Tube + Diff Cradle Saddle',
        linkageTag: 'both',
        toleranceNote: 'Overall span 1120 mm; central diff nose drop 105 ± 1.5 mm',
        fastenersAndHardware: '2× 4.0 mm tube-end weld saddles + 5.0 mm central diff nose cradle web',
        fabricationNotes: [
          'Bend 31.75 × 2.03 mm CDS tube on 80 mm CLR die: 22° down, 260 mm leg, 44° crown bend (180° clocked), 260 mm leg, 22° return.',
          'Cope both ends to fit the outer spring/4-link saddles on the Atlas axle casing.',
          'Stitch-weld vertical 5.0 mm saddle plate from truss apex up onto underside of cast diff nose to pre-load housing.',
        ],
        dimensionsTable: [
          { label: 'Tube Section', value: `${fmt(31.75, unit)} OD × ${fmt(2.03, unit)} wall CDS` },
          { label: 'Span / Diff Drop', value: `${fmt(1120, unit)} span / ${fmt(105, unit)} drop` },
          { label: 'Bend Sequence', value: '22° (260) → 44° (260) → 22°' },
          { label: 'Die CLR', value: fmtDual(80.0, unit) },
        ],
        tubeBuilder: findTubeBuilder('escort-axle-brace'),
        kind: 'atlas-axle-brace',
      },
      // 16b. Group 4 AP Racing Front 4-Pot & Rear 2-Pot Brake Assembly
      {
        id: 'dwg-gr4-ap-brakes',
        partNumber: '905-701-00',
        title: 'AP Racing Group 4 Front 4-Pot & Rear 2-Pot Brake Assemblies',
        subtitle: 'Ø267×21 mm vented front (CP2361) & Ø240×10 mm solid Atlas rear (CP2383)',
        category: 'suspension-struts',
        manualRef: 'Ford Escort Rally Prep Sec 7.1–7.4',
        material: 'Cast Iron Rotors + 6082-T6 Alloy Bells + Anodized Alloy AP Calipers',
        qtyPerCar: '2 Front + 2 Rear Assemblies',
        linkageTag: 'both',
        toleranceNote: 'Rotor axial runout ≤ 0.08 mm; caliper centerline offset ±0.25 mm',
        fastenersAndHardware: '24× M6/1/4" UNF bell bobbins, 16× 4×108 mm wheel studs, 4× M12 Gr. 10.9 caliper bolts',
        fabricationNotes: [
          'Front Forest (13" Minilite wheel): Ø267.0 × 21.0 mm (10.5") vented rotor on machined alloy mounting bell with AP Racing CP2361 4-pot caliper (4× Ø41.3 mm pistons).',
          'Front Tarmac (15" wheel option): Ø285 × 25.4 mm or Ø295 × 28 mm vented rotor with radial-mount AP CP2270/CP5040 caliper.',
          'Rear Atlas Disc Conversion: Ø240.0 × 10.0 mm solid/grooved rotor on alloy spigot hat with AP Racing CP2383 2-pot caliper (2× Ø38.1 mm pistons).',
          'Weld 8.0 mm profiled steel caliper mounting bracket onto Atlas axle casing collar, clocked clear of coilover damper.',
        ],
        dimensionsTable: [
          { label: 'Front Vented Rotor', value: `Ø${fmt(267, unit)} × ${fmt(21, unit)} (13" Forest)` },
          { label: 'Front Caliper', value: 'AP CP2361 4-Pot (4× Ø41.3 mm)' },
          { label: 'Rear Atlas Rotor', value: `Ø${fmt(240, unit)} × ${fmt(10, unit)} Solid` },
          { label: 'Rear Caliper', value: 'AP CP2383 2-Pot (2× Ø38.1 mm)' },
          { label: 'Hub Stud Pattern', value: `4× ${fmt(108, unit)} PCD (M12×1.5)` },
        ],
        kind: 'ap-brake-assembly',
      },
      // 17. Works 3/8" Dural Sump Guard
      {
        id: 'dwg-works-sump-guard',
        partNumber: '905-1002-01',
        title: 'Works 3/8" (9.5 mm) Duralumin Sump Guard',
        subtitle: 'Boreham Works under-engine skid plate with 14° ski nose & tapered tail',
        category: 'skid-plates',
        manualRef: 'Ford Escort Rally Prep Sec 10.2 (p. 93–94)',
        material: '3/8" (9.53 mm) 6061-T6 / HE30TF Duralumin Plate',
        qtyPerCar: '1 Sump Guard Plate',
        linkageTag: 'both',
        toleranceNote: 'Cold/warm bend on ≥ 25 mm inside radius punch to prevent Dural outer-fiber cracking',
        fastenersAndHardware: '4× M10×35 countersunk Allen bolts into welded cradle nuts + recessed alloy washers',
        fabricationNotes: [
          'Shear 22½" × 24½" (571.5 × 622.3 mm) blank from 3/8" 6061-T6 / Dural plate.',
          'Trim rear corners on 6" (152 mm) radii tapering to 12" (304.8 mm) tail width to hug tunnel clearance.',
          'Form 14° front ski nose turn-up (292 mm front leg) using generous R25.4 mm punch radius; anneal bend line if brittle.',
          'Countersink M10 mounting holes 90° flush so gravel rocks cannot shear bolt heads.',
        ],
        dimensionsTable: [
          { label: 'Front Width × Length', value: `${fmt(571.5, unit)} × ${fmt(622.3, unit)}` },
          { label: 'Rear Taper Width', value: fmtDual(304.8, unit) },
          { label: 'Plate Thickness', value: `3/8" (${fmt(9.53, unit)}) Dural` },
          { label: 'Ski Nose Turn-Up', value: `14° @ R${fmt(25.4, unit)} inside` },
        ],
        sheetBuilder: findSheetBuilder('escort-sump-guard'),
        kind: 'works-sump-guard',
      },
      // 18. Works Sump Guard Square-Tube Cradles
      {
        id: 'dwg-sump-cradle',
        partNumber: '905-1002-02',
        title: 'Works Sump Guard Front & Rear 1⅛" Square Cradles',
        subtitle: 'Tubular chassis mount frames carrying the 3/8" Dural skid plate',
        category: 'skid-plates',
        manualRef: 'Ford Escort Rally Prep Sec 10.2 (p. 94)',
        material: '1⅛" × 14 SWG (28.58 × 2.03 mm) Square Mild Steel RHS',
        qtyPerCar: '1 Front Cradle + 1 Rear Cradle',
        linkageTag: 'both',
        toleranceNote: 'Bolt centers matched to sump guard plate ±0.5 mm; captive M10 weld-nuts inside tube',
        fastenersAndHardware: 'M10 heavy captive nuts welded into 5 mm boss plates + side rail clamp plates',
        fabricationNotes: [
          'Front cradle: 22¼" (565 mm) wide 1⅛" square crossbar welded across front chassis legs.',
          'Rear cradle: 1⅛" square tube bent 2 × 50° on 72 mm CLR with 12" (304.8 mm) horizontal lower pad and angled legs up to WCXM.',
          'Drill M10 clearance through cradle and weld thick tapped bosses on top face so skid plate removes in 60 seconds.',
        ],
        dimensionsTable: [
          { label: 'Section Size', value: `1⅛" Sq (${fmt(28.58, unit)}) × ${fmt(2.03, unit)}` },
          { label: 'Front Span', value: fmtDual(565.2, unit) },
          { label: 'Rear Drop Width', value: fmtDual(304.8, unit) },
          { label: 'Rear Leg Angles', value: '2 × 50° @ 72 mm CLR' },
        ],
        tubeBuilder: findTubeBuilder('escort-sump-cradle'),
        kind: 'sump-guard-cradle',
      },
      // 19. 6"x6" FIA Rollcage Plinth & Wheel-Arch Plates
      {
        id: 'dwg-cage-plinth-plate',
        partNumber: '905-203-01',
        title: '6"×6"×1/8" FIA Rollcage Base & Arch Plinth Plates',
        subtitle: 'Floor, sill-step & rear inner-arch load-spreading boxes (6× set)',
        category: 'chassis-cage',
        manualRef: 'Ford Escort Rally Prep Sec 2.3a/b & FIA Art. 253.8.3.2.6',
        material: '1/8" (3.18 mm) Mild Steel Plate (≥ 120 cm² FIA spec)',
        qtyPerCar: '6 Plates (ML, MR, FL, FR, RL, RR)',
        linkageTag: 'both',
        toleranceNote: 'Corner radius R25.4 mm (1") required on open perimeter edges to avoid stress risers',
        fastenersAndHardware: '4× M8 Grade 8.8 hex bolts + Nylocs + matching 3 mm under-floor backing plates per foot',
        fabricationNotes: [
          'Shear 6" × 6" (152.4 × 152.4 mm) blanks from 3.18 mm steel (area = 232 cm², exceeding 120 cm² FIA minimum).',
          'Radius all four corners to 1.00" (25.4 mm) and fold 90° L-step (101.6 / 50.8 mm) for sill/arch contours.',
          'Weld 45 mm / 40 mm cage tube foot centrally, then rosette-weld + bolt with 4× M8 8.8 bolts to shell.',
        ],
        dimensionsTable: [
          { label: 'Plate Footprint', value: `${fmt(152.4, unit)} × ${fmt(152.4, unit)} (232 cm²)` },
          { label: 'Thickness & Corner R', value: `${fmt(3.18, unit)} (1/8") · R${fmt(25.4, unit)}` },
          { label: 'Bolt Pattern', value: '4× Ø8.5 mm on 112 mm sq' },
        ],
        sheetBuilder: findSheetBuilder('escort-arch-plate'),
        kind: 'cage-plinth-plate',
      },
      // 20. Front Compression Strut Bodyshell Bracket
      {
        id: 'dwg-compression-strut-bracket',
        partNumber: '905-302-01',
        title: 'Group 4 Compression Strut Bodyshell U-Bracket',
        subtitle: 'Heavy-duty chassis rail bracket for anti-dive TCA tension struts',
        category: 'chassis-cage',
        manualRef: 'Ford Escort Rally Prep Sec 3.2',
        material: '10 SWG (3.0 mm) Mild Steel Plate',
        qtyPerCar: '2 Brackets (LH & RH)',
        linkageTag: 'both',
        frontLocateTag: 'compression-strut',
        toleranceNote: 'Jaw width 44.0 ± 0.3 mm for 1/2" spherical rod end',
        fastenersAndHardware: '2× 1/2" UNF Grade 8 bolts + steel misalignment spacers',
        fabricationNotes: [
          'Fold 3.0 mm U-channel (48 / 50 / 48 mm flanges × 85 mm wide) and gusset onto front chassis longitudinal rail.',
          'Align bore centerline for zero bind across full front strut droop/bump stroke.',
        ],
        dimensionsTable: [
          { label: 'Profile', value: `${fmt(48, unit)} × ${fmt(50, unit)} × ${fmt(48, unit)}` },
          { label: 'Width × Thickness', value: `${fmt(85, unit)} × ${fmt(3.0, unit)}` },
          { label: 'Strut Eye Bore', value: '1/2" UNF (Ø12.7 mm)' },
        ],
        sheetBuilder: findSheetBuilder('escort-compression-strut-bracket'),
        kind: 'compression-strut-bracket',
      },
      // 20b. Forward-Mounted Double-Width & Anti-Dive Front ARB Bracketry
      {
        id: 'dwg-arb-double-width-bracket',
        partNumber: '905-302-02',
        title: 'Double-Width & Anti-Dive Front ARB Bracket Assembly',
        subtitle: '47 mm dropped anti-dive spacer blocks, twin poly D-bush U-clamps & Ø24 mm Gr.4 bar',
        category: 'suspension-struts',
        manualRef: 'Ford Escort Rally Prep Sec 3.2 (Works ARB Spec)',
        material: '4.0 mm (8 SWG) Mild Steel Drop Blocks & U-Clamps + Shore 85A Poly Bushes',
        qtyPerCar: '2 Rail Mount Assemblies (LH & RH) + 1× Ø24 mm Spring-Steel Bar',
        linkageTag: 'both',
        frontLocateTag: 'double-width-arb',
        toleranceNote: 'Rail mount C-C 760.0 ± 0.5 mm (±380 mm); twin clamp bore Ø24.0 +0.2/-0.0 mm',
        fastenersAndHardware: '8× M10 Gr. 10.9 chassis rail bolts + 8× M10 U-clamp studs/Nylocs + 4× billet locking collars + twin TCA poly eyes',
        fabricationNotes: [
          'Bolt or seam-weld boxed 47 mm anti-dive spacer drop blocks beneath both ±380 mm front chassis rails 345 mm ahead of front axle.',
          'Position ARB centerline 50 mm lower than outer TCA eye so forward braking tension creates positive anti-dive pitch resistance.',
          'Fit two side-by-side 32 mm polyurethane D-bushes per rail inside the 108 mm double-width saddle & 4.0 mm twin steel U-clamps.',
          'Pin billet alloy locking collars immediately inboard & outboard (±54 mm from rail C/L) to eliminate lateral bar float under cornering.',
        ],
        dimensionsTable: [
          { label: 'Forward Bar Position', value: `${fmt(345, unit)} ahead of F/Axle` },
          { label: 'Anti-Dive Drop Offset', value: `${fmt(47, unit)} below rail (${fmt(50, unit)} below TCA eye)` },
          { label: 'Double-Width Saddle', value: `${fmt(108, unit)} W × ${fmt(78, unit)} L` },
          { label: 'Twin Poly D-Bush Spacing', value: `2× ${fmt(32, unit)} @ ${fmt(54, unit)} C-C` },
          { label: 'Spring-Steel Bar Dia.', value: fmtDual(24.0, unit) },
        ],
        kind: 'arb-double-width-bracket',
      },
      // 21a. World Cup Crossmember (WCXM) & Unibody Chassis Rail Assembly
      {
        id: 'dwg-wcxm-assembly',
        partNumber: '905-301-00',
        title: 'World Cup Crossmember (WCXM) & Chassis Rail Mounts',
        subtitle: 'Dropped heavy-duty front crossmember bolted under ±380 mm unibody chassis rails',
        category: 'chassis-cage',
        manualRef: 'Ford Escort Rally Prep Sec 3.1 & 4.2',
        material: '4.0 mm (8 SWG) Boxed Pressed Steel Beam + 62×74 mm Unibody Rails',
        qtyPerCar: '1 Complete Crossmember Assembly',
        linkageTag: 'both',
        toleranceNote: 'Rail bolt centers 760.0 ± 0.5 mm C-C; TCA pickup span 580.0 ± 0.3 mm C-C',
        fastenersAndHardware: '8× 7/16" UNF (or M10) Gr. 10.9 chassis rail bolts + 2× 1/2" UNF TCA pivot pins + engine through-bolts',
        fabricationNotes: [
          'Unibody engine-bay box rails (62 × 74 mm) sit at ±380 mm (760 mm C-C) with crush sleeves at WCXM 4-bolt saddle pads.',
          'Dropped center beam (92 × 54 mm boxed section) clears wet/dry-sump BDA & Pinto crossflows and sits 45 mm above the Works Sump Guard.',
          'Double-shear lower Track Control Arm (TCA) clevis ears sit inboard at ±290 mm (580 mm C-C) with 1/2" / M12 rose-joint or rubber bush pivot bores.',
          'Boxed WCXM engine mount towers sit at ±245 mm (490 mm C-C) canted inward at 14° to carry twin competition mount bushes.',
        ],
        dimensionsTable: [
          { label: 'Chassis Rail Span (C-C)', value: `±${fmt(380, unit)} (${fmt(760, unit)} C-C)` },
          { label: 'Unibody Rail Section', value: `${fmt(62, unit)} W × ${fmt(74, unit)} H` },
          { label: 'Lower TCA Pivot Span', value: `±${fmt(290, unit)} (${fmt(580, unit)} C-C)` },
          { label: 'Engine Tower Span', value: `±${fmt(245, unit)} (${fmt(490, unit)} C-C)` },
          { label: 'Rail Pad Bolt Pattern', value: `4×/side (${fmt(84, unit)} × ${fmt(44, unit)})` },
        ],
        kind: 'wcxm-assembly',
      },
      // 21. WCXM World Cup Crossmember Engine Tower
      {
        id: 'dwg-wcxm-engine-tower',
        partNumber: '905-301-01',
        title: 'World Cup Crossmember Engine Tower Bracket',
        subtitle: 'Boxed upright saddle carrying BDA/Pinto competition mounts',
        category: 'chassis-cage',
        manualRef: 'Ford Escort Rally Prep Sec 3.1 & 4.2',
        material: '10 SWG (3.0 mm) Mild Steel Plate',
        qtyPerCar: '2 Towers (LH & RH)',
        linkageTag: 'both',
        toleranceNote: 'Bush crush-tube spacing 50.0 ± 0.2 mm; 78° tapered cheek fold',
        fastenersAndHardware: '2× 7/16" UNF × 3½" through-bolts + competition WCXM poly/rubber mount bushes',
        fabricationNotes: [
          'Fold 3.0 mm plate at 78° / 78° (62 / 56 / 62 mm legs × 76.2 mm base) and weld closed end webs.',
          'Ream 7/16" mount through-bolt bore perpendicular to crossmember beam.',
        ],
        dimensionsTable: [
          { label: 'Channel Flanges', value: `${fmt(62, unit)} / ${fmt(56, unit)} / ${fmt(62, unit)} @ 78°` },
          { label: 'Width × Thickness', value: `${fmt(76.2, unit)} × ${fmt(3.0, unit)}` },
        ],
        sheetBuilder: findSheetBuilder('escort-wcxm-engine-bracket'),
        kind: 'wcxm-engine-tower',
      },
      // 22. Front Chassis Rail -> Bulkhead Flitch Gusset
      {
        id: 'dwg-bulkhead-flitch-gusset',
        partNumber: '905-101-01',
        title: 'Front Chassis Rail → Bulkhead Flitch Gusset',
        subtitle: 'Shell-prep stiffener tying front longitudinal heel to firewall toe-board',
        category: 'chassis-cage',
        manualRef: 'Ford Escort Rally Prep Sec 1.1',
        material: '16 SWG (1.63 mm) Mild Steel Sheet',
        qtyPerCar: '2 Gussets (LH & RH)',
        linkageTag: 'both',
        toleranceNote: 'General fabrication ±1.0 mm; trim to shell panel contour before plug-welding',
        fastenersAndHardware: '10× Ø8 mm plug-weld holes + continuous seam weld at toe-board corner',
        fabricationNotes: [
          'Fold 1.63 mm sheet (28 / 138 / 32 mm flanges at 90° / 72°) and punch 8 mm rosette plug-weld holes along lips.',
          'Clean factory underseal completely before fitting onto front rail-to-bulkhead junction.',
        ],
        dimensionsTable: [
          { label: 'Length × Gauge', value: `${fmt(165, unit)} × ${fmt(1.63, unit)} (16 SWG)` },
          { label: 'Flanges & Bends', value: `${fmt(28, unit)} / ${fmt(138, unit)} / ${fmt(32, unit)} (90° / 72°)` },
        ],
        sheetBuilder: findSheetBuilder('escort-bulkhead-gusset'),
        kind: 'bulkhead-flitch-gusset',
      },
      // 23. Seat Rail 2½" L-Bracket & Footrest Plate
      {
        id: 'dwg-seat-rail-l-bracket',
        partNumber: '905-206-01',
        title: 'Competition Seat Rail 2½"×1" L-Brackets & Sill Ties',
        subtitle: 'FIA seat mount floor/tunnel reinforcement rails (set of 4)',
        category: 'chassis-cage',
        manualRef: 'Ford Escort Rally Prep Sec 2.6 & 2.8',
        material: '16 SWG (1.63 mm) or 3.0 mm FIA Weld-In Tube/Plate',
        qtyPerCar: '4 Brackets (Driver & Co-Driver)',
        linkageTag: 'both',
        toleranceNote: 'Slide-rail hole pitch 290 mm / 345 mm per FIA/Sparco/Recaro seat mounts',
        fastenersAndHardware: 'M8 Grade 10.9 socket cap screws + welded captive spreader plates under floor',
        fabricationNotes: [
          'Fold 90° L-angle (25.4 × 63.5 mm × 355 mm long) and weld end boxing caps.',
          'Pair with 35×35 mm ERW/CDS weld-in seat crossbars per current FIA Art. 253.16 for stage rallying.',
        ],
        dimensionsTable: [
          { label: 'Length × Leg Profile', value: `${fmt(355, unit)} × (${fmt(25.4, unit)} × ${fmt(63.5, unit)})` },
          { label: 'Thickness', value: `16 SWG (${fmt(1.63, unit)})` },
        ],
        sheetBuilder: findSheetBuilder('escort-seat-l-bracket'),
        kind: 'seat-rail-l-bracket',
      },
    ];

    // Order the active rear linkage, rear spring & front TCA location drawings cleanly
    return allEscort.filter(
      (d) =>
        (d.linkageTag === 'both' || d.linkageTag === linkage || !d.linkageTag) &&
        (!d.rearSpringTag ||
          d.rearSpringTag === 'all' ||
          d.rearSpringTag === rearSpring ||
          (d.rearSpringTag === 'turreted' && rearSpring !== 'standard-leaf')) &&
        (d.frontLocateTag === 'both' || d.frontLocateTag === frontLocate || !d.frontLocateTag)
    );
  }

  // Non-Escort templates: map fabricatedPanels + key template tubes into proper blueprint sheets
  const drawings: FabricationDrawingSpec[] = [];
  if (result.fabricatedPanels && result.fabricatedPanels.length > 0) {
    result.fabricatedPanels.forEach((p, idx) => {
      const cat: DrawingSpecCategory = p.name.toLowerCase().includes('sump') || p.name.toLowerCase().includes('shroud')
        ? 'skid-plates'
        : p.name.toLowerCase().includes('turret') || p.name.toLowerCase().includes('wishbone')
          ? 'suspension-struts'
          : 'chassis-cage';
      drawings.push({
        id: `dwg-${p.id}`,
        partNumber: `FM-${(idx + 1).toString().padStart(3, '0')}`,
        title: p.name,
        subtitle: `${input.projectName} — Formed sheet/plate fabrication detail`,
        category: cat,
        manualRef: input.ruleStandard.toUpperCase(),
        material: `${p.thicknessMm.toFixed(1)} mm (${p.materialId})`,
        qtyPerCar: 'Per Assembly BOM',
        toleranceNote: 'Linear ±0.5 mm · Bend angles ±0.5°',
        fastenersAndHardware: 'De-burr all edges; stitch or rosette weld per chassis manual',
        fabricationNotes: [p.notes],
        dimensionsTable: [
          { label: 'Flat Blank', value: `${fmt(p.flatLengthMm, unit)} × ${fmt(p.widthMm, unit)}` },
          { label: 'Thickness', value: fmtDual(p.thicknessMm, unit) },
          {
            label: 'Brake Flanges',
            value:
              p.bendsCount > 0
                ? p.flangesMm.map((fl) => fmt(fl, unit)).join(' / ')
                : 'Flat profile',
          },
        ],
        sheetBuilder:
          p.bendsCount > 0
            ? () => {
                const r = scaleFromMm(unit);
                return {
                  materialId: p.materialId,
                  customUtsMPa: 350,
                  customYieldMPa: 240,
                  customModulusGPa: 200,
                  thickness: r(p.thicknessMm),
                  insideRadius: r(p.thicknessMm * 1.25),
                  bendWidth: r(p.flatLengthMm, unit === 'in' ? 2 : 1),
                  process: 'air',
                  kFactorMode: 'auto',
                  manualKFactor: 0.42,
                  vDieOpening: r(p.thicknessMm * 8, unit === 'in' ? 2 : 1),
                  autoVDie: true,
                  dimensionRef: 'outside',
                  flanges: p.flangesMm.map((fl, fIdx) => ({
                    id: `${p.id}-f${fIdx}`,
                    length: r(fl, unit === 'in' ? 2 : 1),
                    bendAngle: p.bendAngles[fIdx] ?? 90,
                    direction: 'up' as const,
                  })),
                };
              }
            : undefined,
        kind: 'generic-bracket',
        genericParams: {
          lengthMm: p.flatLengthMm,
          widthMm: p.widthMm,
          heightMm: p.flangesMm[0] ?? 50,
          thicknessMm: p.thicknessMm,
          flangesMm: p.flangesMm,
          bendAngles: p.bendAngles,
          holeDiaMm: 8.5,
        },
      });
    });
  }

  return drawings;
}

type DrawingSpecCategory = Exclude<DrawingCategory, 'all'>;

// ============================================================================
// ORTHOGRAPHIC CAD SVG BLUEPRINT RENDERER (MULTI-VIEW + TITLE BLOCK)
// ============================================================================

interface Palette {
  bg: string;
  gridMinor: string;
  gridMajor: string;
  border: string;
  ink: string;
  inkMuted: string;
  dim: string;
  center: string;
  hidden: string;
  fillLight: string;
  fillAccent: string;
  titleBg: string;
  bend: string;
}

function getPalette(theme: DrawingTheme): Palette {
  if (theme === 'blueprint') {
    return {
      bg: '#0a1930',
      gridMinor: 'rgba(125, 211, 252, 0.08)',
      gridMajor: 'rgba(125, 211, 252, 0.16)',
      border: '#93c5fd',
      ink: '#f8fafc',
      inkMuted: '#94a3b8',
      dim: '#38bdf8',
      center: '#f43f5e',
      hidden: '#60a5fa',
      fillLight: 'rgba(56, 189, 248, 0.10)',
      fillAccent: 'rgba(251, 191, 36, 0.14)',
      titleBg: '#0f2342',
      bend: '#fbbf24',
    };
  }
  return {
    bg: '#ffffff',
    gridMinor: 'rgba(148, 163, 184, 0.15)',
    gridMajor: 'rgba(148, 163, 184, 0.30)',
    border: '#1e293b',
    ink: '#0f172a',
    inkMuted: '#475569',
    dim: '#0369a1',
    center: '#dc2626',
    hidden: '#64748b',
    fillLight: 'rgba(226, 232, 240, 0.55)',
    fillAccent: 'rgba(254, 243, 199, 0.65)',
    titleBg: '#f8fafc',
    bend: '#d97706',
  };
}

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function svgDimH(
  x1: number,
  x2: number,
  yObj1: number,
  yObj2: number,
  yDim: number,
  label: string,
  p: Palette
): string {
  const dir = yDim < Math.min(yObj1, yObj2) ? -1 : 1;
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const midX = (minX + maxX) * 0.5;
  const textY = yDim - 5;
  return `
    <g stroke="${p.dim}" stroke-width="0.9" fill="none">
      <line x1="${x1}" y1="${yObj1 + dir * 3}" x2="${x1}" y2="${yDim + dir * 5}" opacity="0.75"/>
      <line x1="${x2}" y1="${yObj2 + dir * 3}" x2="${x2}" y2="${yDim + dir * 5}" opacity="0.75"/>
      <line x1="${minX}" y1="${yDim}" x2="${maxX}" y2="${yDim}"/>
      <polygon points="${minX},${yDim} ${minX + 6},${yDim - 2.3} ${minX + 6},${yDim + 2.3}" fill="${p.dim}"/>
      <polygon points="${maxX},${yDim} ${maxX - 6},${yDim - 2.3} ${maxX - 6},${yDim + 2.3}" fill="${p.dim}"/>
    </g>
    <rect x="${midX - label.length * 3.4 - 4}" y="${textY - 9}" width="${label.length * 6.8 + 8}" height="12" fill="${p.bg}" opacity="0.9"/>
    <text x="${midX}" y="${textY}" text-anchor="middle" font-size="10" font-weight="600" fill="${p.dim}">${esc(label)}</text>
  `;
}

function svgDimV(
  y1: number,
  y2: number,
  xObj1: number,
  xObj2: number,
  xDim: number,
  label: string,
  p: Palette
): string {
  const dir = xDim < Math.min(xObj1, xObj2) ? -1 : 1;
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);
  const midY = (minY + maxY) * 0.5;
  return `
    <g stroke="${p.dim}" stroke-width="0.9" fill="none">
      <line x1="${xObj1 + dir * 3}" y1="${y1}" x2="${xDim + dir * 5}" y2="${y1}" opacity="0.75"/>
      <line x1="${xObj2 + dir * 3}" y1="${y2}" x2="${xDim + dir * 5}" y2="${y2}" opacity="0.75"/>
      <line x1="${xDim}" y1="${minY}" x2="${xDim}" y2="${maxY}"/>
      <polygon points="${xDim},${minY} ${xDim - 2.3},${minY + 6} ${xDim + 2.3},${minY + 6}" fill="${p.dim}"/>
      <polygon points="${xDim},${maxY} ${xDim - 2.3},${maxY - 6} ${xDim + 2.3},${maxY - 6}" fill="${p.dim}"/>
    </g>
    <g transform="translate(${xDim - 5}, ${midY}) rotate(-90)">
      <rect x="${-label.length * 3.4 - 4}" y="-9" width="${label.length * 6.8 + 8}" height="12" fill="${p.bg}" opacity="0.9"/>
      <text x="0" y="0" text-anchor="middle" font-size="10" font-weight="600" fill="${p.dim}">${esc(label)}</text>
    </g>
  `;
}

function svgLeader(
  xTarget: number,
  yTarget: number,
  xElbow: number,
  yElbow: number,
  xEnd: number,
  label: string,
  p: Palette
): string {
  const anchor = xEnd >= xElbow ? 'start' : 'end';
  const tx = xEnd >= xElbow ? xEnd + 4 : xEnd - 4;
  return `
    <g stroke="${p.dim}" stroke-width="0.9" fill="none">
      <polyline points="${xTarget},${yTarget} ${xElbow},${yElbow} ${xEnd},${yElbow}"/>
      <circle cx="${xTarget}" cy="${yTarget}" r="2" fill="${p.dim}"/>
    </g>
    <text x="${tx}" y="${yElbow + 3.5}" text-anchor="${anchor}" font-size="9.5" font-weight="600" fill="${p.dim}">${esc(label)}</text>
  `;
}

function svgCenterCross(cx: number, cy: number, r: number, p: Palette): string {
  return `
    <g stroke="${p.center}" stroke-width="0.75" stroke-dasharray="6 2 1.5 2">
      <line x1="${cx - r}" y1="${cy}" x2="${cx + r}" y2="${cy}"/>
      <line x1="${cx}" y1="${cy - r}" x2="${cx}" y2="${cy + r}"/>
    </g>
  `;
}

function svgViewLabel(x: number, y: number, title: string, p: Palette): string {
  return `<text x="${x}" y="${y}" font-size="10.5" font-weight="700" letter-spacing="0.06em" fill="${p.ink}">${esc(title)}</text>
  <line x1="${x}" y1="${y + 3}" x2="${x + title.length * 6.2}" y2="${y + 3}" stroke="${p.border}" stroke-width="0.9" opacity="0.7"/>`;
}

export function renderFabricationDrawingSvg(
  drawing: FabricationDrawingSpec,
  unit: UnitSystem,
  theme: DrawingTheme = 'blueprint',
  liveStrutSpanMm = 998
): string {
  const p = getPalette(theme);
  const W = 960;
  const H = 620;

  let viewsBody = '';

  switch (drawing.kind) {
    case '4link-axle-bracket': {
      // VIEW 1: Side Cheek Profile (twin pin bores + Ø64 axle cutout)
      viewsBody += svgViewLabel(42, 46, 'SIDE ELEVATION (8 SWG / 4.0 MM CHEEK)', p);
      // Cheek outline centered at x=165, y=180
      const bx = 128;
      const by = 82;
      const bw = 72;
      const bh = 186;
      viewsBody += `
        <path d="M ${bx},${by} L ${bx + bw - 14},${by} L ${bx + bw},${by + 16} L ${bx + bw},${by + 60}
                 A 34 34 0 0 0 ${bx + bw},${by + 128}
                 L ${bx + bw},${by + bh - 16} L ${bx + bw - 14},${by + bh} L ${bx},${by + bh} Z"
              fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <circle cx="${bx + 24}" cy="${by + 30}" r="6.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${bx + 24}" cy="${by + 156}" r="6.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        ${svgCenterCross(bx + 24, by + 30, 14, p)}
        ${svgCenterCross(bx + 24, by + 156, 14, p)}
        <!-- Dashed Atlas axle tube -->
        <circle cx="${bx + bw + 4}" cy="${by + 94}" r="33" fill="none" stroke="${p.hidden}" stroke-width="1.1" stroke-dasharray="5 3"/>
        ${svgCenterCross(bx + bw + 4, by + 94, 40, p)}
        ${svgDimV(by, by + bh, bx, bx, bx - 32, fmt(178, unit), p)}
        ${svgDimV(by + 30, by + 156, bx + 24, bx + 24, bx - 12, fmt(127, unit), p)}
        ${svgDimH(bx, bx + bw, by, by, by - 16, fmt(68, unit), p)}
        ${svgLeader(bx + 24, by + 30, bx + 46, by + 14, bx + 95, '2× Ø12.7 (1/2" UNF)', p)}
        ${svgLeader(bx + bw - 18, by + 94, bx + bw + 26, by + 56, bx + bw + 56, `Ø${fmt(64, unit)} ATLAS SADDLE`, p)}
      `;

      // VIEW 2: Front U-Saddle Elevation (52 ID / 60 OD)
      viewsBody += svgViewLabel(495, 46, 'FRONT U-JAW SECTION (DOUBLE SHEAR)', p);
      const ux = 585;
      const uy = 86;
      const uw = 64;
      const uh = 178;
      viewsBody += `
        <rect x="${ux}" y="${uy}" width="7" height="${uh}" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.6"/>
        <rect x="${ux + uw - 7}" y="${uy}" width="7" height="${uh}" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.6"/>
        <rect x="${ux + 7}" y="${uy + 40}" width="${uw - 14}" height="${uh - 80}" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.4"/>
        <!-- Pin axes -->
        <line x1="${ux - 14}" y1="${uy + 26}" x2="${ux + uw + 14}" y2="${uy + 26}" stroke="${p.center}" stroke-width="0.9" stroke-dasharray="8 2 2 2"/>
        <line x1="${ux - 14}" y1="${uy + uh - 26}" x2="${ux + uw + 14}" y2="${uy + uh - 26}" stroke="${p.center}" stroke-width="0.9" stroke-dasharray="8 2 2 2"/>
        ${svgDimH(ux + 7, ux + uw - 7, uy, uy, uy - 16, `${fmt(52, unit)} ID`, p)}
        ${svgDimH(ux, ux + uw, uy + uh, uy + uh, uy + uh + 20, `${fmt(60, unit)} OD`, p)}
        ${svgLeader(ux + uw - 3, uy + 15, ux + uw + 28, uy + 15, ux + uw + 52, `${fmt(4.0, unit)} WALL`, p)}
      `;

      // VIEW 3: Flat Blank Development
      viewsBody += svgViewLabel(42, 326, 'FLAT BLANK DEVELOPMENT (BEFORE FOLDING)', p);
      const fx = 72;
      const fy = 365;
      const fw = 360;
      const fh = 128;
      viewsBody += `
        <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.7"/>
        <line x1="${fx + 128}" y1="${fy}" x2="${fx + 128}" y2="${fy + fh}" stroke="${p.bend}" stroke-width="1.2" stroke-dasharray="7 3"/>
        <line x1="${fx + 232}" y1="${fy}" x2="${fx + 232}" y2="${fy + fh}" stroke="${p.bend}" stroke-width="1.2" stroke-dasharray="7 3"/>
        <circle cx="${fx + 42}" cy="${fy + 30}" r="5.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.4"/>
        <circle cx="${fx + 42}" cy="${fy + fh - 30}" r="5.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.4"/>
        <circle cx="${fx + fw - 42}" cy="${fy + 30}" r="5.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.4"/>
        <circle cx="${fx + fw - 42}" cy="${fy + fh - 30}" r="5.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.4"/>
        <text x="${fx + 128}" y="${fy - 5}" text-anchor="middle" font-size="9" fill="${p.bend}">BEND 90° UP (R5)</text>
        <text x="${fx + 232}" y="${fy - 5}" text-anchor="middle" font-size="9" fill="${p.bend}">BEND 90° UP (R5)</text>
        ${svgDimH(fx, fx + 128, fy + fh, fy + fh, fy + fh + 20, fmt(68, unit), p)}
        ${svgDimH(fx + 128, fx + 232, fy + fh, fy + fh, fy + fh + 20, fmt(60, unit), p)}
        ${svgDimH(fx + 232, fx + fw, fy + fh, fy + fh, fy + fh + 20, fmt(68, unit), p)}
        ${svgDimH(fx, fx + fw, fy + fh, fy + fh, fy + fh + 42, `TOTAL BLANK ${fmt(186, unit)} × ${fmt(178, unit)}`, p)}
      `;
      break;
    }

    case '4link-cockpit-box': {
      viewsBody += svgViewLabel(42, 46, 'SIDE PROFILE — SEC 5.11 FIG. 3 BOX BRACKET', p);
      const sx = 95;
      const sy = 88;
      // Sloped trapezoidal box welded to floor
      viewsBody += `
        <polygon points="${sx},${sy + 18} ${sx + 58},${sy} ${sx + 175},${sy + 48} ${sx + 175},${sy + 172} ${sx},${sy + 172}"
                 fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <circle cx="${sx + 48}" cy="${sy + 32}" r="6" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${sx + 48}" cy="${sy + 148}" r="6" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        ${svgCenterCross(sx + 48, sy + 32, 13, p)}
        ${svgCenterCross(sx + 48, sy + 148, 13, p)}
        <line x1="${sx - 20}" y1="${sy + 172}" x2="${sx + 215}" y2="${sy + 172}" stroke="${p.hidden}" stroke-width="1.2" stroke-dasharray="5 3"/>
        <text x="${sx + 188}" y="${sy + 167}" font-size="9" fill="${p.inkMuted}">FLOOR DATUM</text>
        ${svgDimV(sy + 32, sy + 148, sx + 48, sx + 48, sx - 25, fmt(127, unit), p)}
        ${svgDimV(sy, sy + 172, sx, sx, sx - 46, fmt(157.5, unit), p)}
        ${svgDimH(sx, sx + 175, sy + 172, sy + 172, sy + 196, fmt(155, unit), p)}
        ${svgLeader(sx + 115, sy + 24, sx + 145, sy + 6, sx + 185, '133° / 120° RAMP WEB', p)}
      `;

      viewsBody += svgViewLabel(495, 46, 'PLAN & CHANNEL WIDTH (52 MM JAW)', p);
      const px = 545;
      const py = 95;
      viewsBody += `
        <rect x="${px}" y="${py}" width="220" height="72" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <rect x="${px}" y="${py + 8}" width="220" height="56" fill="none" stroke="${p.ink}" stroke-width="1.1"/>
        <line x1="${px - 15}" y1="${py + 36}" x2="${px + 235}" y2="${py + 36}" stroke="${p.center}" stroke-width="0.9" stroke-dasharray="8 2 2 2"/>
        ${svgDimV(py + 8, py + 64, px + 220, px + 220, px + 248, `${fmt(52, unit)} ID`, p)}
        ${svgDimH(px, px + 220, py, py, py - 18, `SPAN ${fmt(155, unit)} (5.0" PIN PITCH)`, p)}
      `;

      viewsBody += svgViewLabel(42, 326, 'FLAT BLANK & BEND SEQUENCE (14 SWG / 2.03 MM)', p);
      const bx = 75;
      const by = 372;
      viewsBody += `
        <rect x="${bx}" y="${by}" width="375" height="92" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.7"/>
        <line x1="${bx + 52}" y1="${by}" x2="${bx + 52}" y2="${by + 92}" stroke="${p.bend}" stroke-width="1.2" stroke-dasharray="6 3"/>
        <line x1="${bx + 150}" y1="${by}" x2="${bx + 150}" y2="${by + 92}" stroke="${p.bend}" stroke-width="1.2" stroke-dasharray="6 3"/>
        <line x1="${bx + 276}" y1="${by}" x2="${bx + 276}" y2="${by + 92}" stroke="${p.bend}" stroke-width="1.2" stroke-dasharray="6 3"/>
        ${svgDimH(bx, bx + 52, by + 92, by + 92, by + 114, fmt(38.1, unit), p)}
        ${svgDimH(bx + 52, bx + 150, by + 92, by + 92, by + 114, fmt(116.8, unit), p)}
        ${svgDimH(bx + 150, bx + 276, by + 92, by + 92, by + 114, fmt(157.5, unit), p)}
        ${svgDimH(bx + 276, bx + 375, by + 92, by + 92, by + 114, fmt(110.0, unit), p)}
        ${svgDimV(by, by + 92, bx, bx, bx - 22, fmt(52, unit), p)}
      `;
      break;
    }

    case '4link-inside-cover': {
      viewsBody += svgViewLabel(42, 46, 'END SECTION — TOP-HAT TUNNEL (16 SWG)', p);
      const ex = 115;
      const ey = 92;
      viewsBody += `
        <polyline points="${ex},${ey + 168} ${ex + 32},${ey + 168} ${ex + 32},${ey + 18} ${ex + 118},${ey + 18} ${ex + 118},${ey + 168} ${ex + 150},${ey + 168}"
                  fill="none" stroke="${p.ink}" stroke-width="3.0"/>
        <line x1="${ex - 20}" y1="${ey + 172}" x2="${ex + 170}" y2="${ey + 172}" stroke="${p.hidden}" stroke-width="1.1" stroke-dasharray="5 3"/>
        ${svgDimH(ex + 32, ex + 118, ey + 18, ey + 18, ey - 4, fmt(50.8, unit), p)}
        ${svgDimV(ey + 18, ey + 168, ex + 32, ex, ex - 22, fmt(127, unit), p)}
        ${svgDimH(ex, ex + 32, ey + 168, ey + 168, ey + 190, fmt(19.05, unit), p)}
      `;

      viewsBody += svgViewLabel(495, 46, 'SIDE ELEVATION (19½" / 495.3 MM LENGTH)', p);
      const sx = 505;
      const sy = 102;
      viewsBody += `
        <rect x="${sx}" y="${sy}" width="375" height="128" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <line x1="${sx}" y1="${sy + 116}" x2="${sx + 375}" y2="${sy + 116}" stroke="${p.ink}" stroke-width="1.2"/>
        ${svgDimH(sx, sx + 375, sy, sy, sy - 18, `OVERALL ${fmt(495.3, unit)}`, p)}
        ${svgDimV(sy, sy + 128, sx + 375, sx + 375, sx + 398, fmt(127, unit), p)}
      `;

      viewsBody += svgViewLabel(42, 326, 'FLAT BLANK (342.9 × 495.3 MM)', p);
      const fx = 68;
      const fy = 368;
      viewsBody += `
        <rect x="${fx}" y="${fy}" width="370" height="132" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.7"/>
        <line x1="${fx}" y1="${fy + 16}" x2="${fx + 370}" y2="${fy + 16}" stroke="${p.bend}" stroke-width="1.1" stroke-dasharray="6 3"/>
        <line x1="${fx}" y1="${fy + 52}" x2="${fx + 370}" y2="${fy + 52}" stroke="${p.bend}" stroke-width="1.1" stroke-dasharray="6 3"/>
        <line x1="${fx}" y1="${fy + 80}" x2="${fx + 370}" y2="${fy + 80}" stroke="${p.bend}" stroke-width="1.1" stroke-dasharray="6 3"/>
        <line x1="${fx}" y1="${fy + 116}" x2="${fx + 370}" y2="${fy + 116}" stroke="${p.bend}" stroke-width="1.1" stroke-dasharray="6 3"/>
        ${svgDimV(fy, fy + 132, fx + 370, fx + 370, fx + 392, fmt(342.9, unit), p)}
        ${svgDimH(fx, fx + 370, fy + 132, fy + 132, fy + 154, fmt(495.3, unit), p)}
      `;
      break;
    }

    case '4link-radius-rod':
    case 'watts-lateral-rod':
    case 'panhard-rod': {
      const spanMm =
        drawing.kind === '4link-radius-rod'
          ? 590.55
          : drawing.kind === 'watts-lateral-rod'
            ? 450.0
            : 715.0;
      const wallLabel = drawing.kind === '4link-radius-rod' ? '10 SWG (3.25 mm)' : '12 SWG (2.64 mm)';
      const roseLabel = drawing.kind === 'watts-lateral-rod' ? '7/16" UNF' : '1/2" UNF HD';
      const tubeOdLabel =
        drawing.kind === '4link-radius-rod'
          ? `Ø${fmt(25.4, unit)} UPP / Ø${fmt(28.58, unit)} LWR`
          : `Ø${fmt(25.4, unit)}`;
      viewsBody += svgViewLabel(42, 46, `FRONT ASSEMBLY — ROSE-JOINTED LINK ROD (${fmt(spanMm, unit)} C-C)`, p);
      const lx = 110;
      const rx = 820;
      const cy = 170;
      viewsBody += `
        <!-- Centerline -->
        <line x1="${lx - 40}" y1="${cy}" x2="${rx + 40}" y2="${cy}" stroke="${p.center}" stroke-width="0.9" stroke-dasharray="10 3 2 3"/>
        <!-- Main CDS Tube -->
        <rect x="${lx + 65}" y="${cy - 14}" width="${rx - lx - 130}" height="28" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <!-- Weld-in threaded inserts + jam nuts -->
        <rect x="${lx + 42}" y="${cy - 13}" width="23" height="26" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.5"/>
        <rect x="${rx - 65}" y="${cy - 13}" width="23" height="26" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.5"/>
        <rect x="${lx + 24}" y="${cy - 8}" width="18" height="16" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.4"/>
        <rect x="${rx - 42}" y="${cy - 8}" width="18" height="16" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.4"/>
        <!-- Rose Joint Eyes -->
        <circle cx="${lx}" cy="${cy}" r="22" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <circle cx="${lx}" cy="${cy}" r="9" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${rx}" cy="${cy}" r="22" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <circle cx="${rx}" cy="${cy}" r="9" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        ${svgCenterCross(lx, cy, 28, p)}
        ${svgCenterCross(rx, cy, 28, p)}
        ${svgDimH(lx, rx, cy - 22, cy - 22, cy - 52, `PIN-TO-PIN C-C ${fmt(spanMm, unit)}`, p)}
        ${svgDimH(lx + 65, rx - 65, cy + 14, cy + 14, cy + 48, `CDS TUBE LENGTH ${fmt(spanMm - 104, unit)}`, p)}
        ${svgLeader(lx, cy - 16, lx + 26, cy - 82, lx + 70, `${roseLabel} RH ROSE + JAM NUT`, p)}
        ${svgLeader(rx, cy - 16, rx - 26, cy - 82, rx - 70, `${roseLabel} LH ROSE + JAM NUT`, p)}
        ${svgLeader(465, cy - 14, 490, cy - 75, 535, `${tubeOdLabel} × ${wallLabel} CDS E355`, p)}
      `;

      viewsBody += svgViewLabel(42, 326, 'THREADED INSERT & HIGH-MISALIGNMENT SPACER DETAIL', p);
      viewsBody += `
        <rect x="95" y="382" width="160" height="44" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.7"/>
        <rect x="255" y="388" width="55" height="32" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.5"/>
        <line x1="75" y1="404" x2="345" y2="404" stroke="${p.center}" stroke-width="0.9" stroke-dasharray="8 2 2 2"/>
        ${svgDimH(95, 255, 382, 382, 362, 'WELD-IN BUNG (TIG 360°)', p)}
        ${svgDimV(382, 426, 95, 95, 68, drawing.kind === '4link-radius-rod' ? `${fmt(25.4, unit)}/${fmt(28.58, unit)}` : `Ø${fmt(25.4, unit)}`, p)}
      `;
      break;
    }

    case 'watts-bellcrank': {
      viewsBody += svgViewLabel(42, 46, 'FRONT ELEVATION — 12 MM WATTS BELLCRANK ROCKER', p);
      const cx = 240;
      const cy = 185;
      const halfThrowPx = 92; // represents 68 mm (total 136 mm)
      viewsBody += `
        <!-- Profiled dogbone / diamond rocker outline -->
        <path d="M ${cx - 19},${cy - halfThrowPx}
                 A 19 19 0 0 1 ${cx + 19},${cy - halfThrowPx}
                 L ${cx + 30},${cy - 18}
                 A 32 32 0 0 1 ${cx + 30},${cy + 18}
                 L ${cx + 19},${cy + halfThrowPx}
                 A 19 19 0 0 1 ${cx - 19},${cy + halfThrowPx}
                 L ${cx - 30},${cy + 18}
                 A 32 32 0 0 1 ${cx - 30},${cy - 18} Z"
              fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.9"/>
        <!-- Center bearing & circlip -->
        <circle cx="${cx}" cy="${cy}" r="22" fill="none" stroke="${p.ink}" stroke-width="1.3"/>
        <circle cx="${cx}" cy="${cy}" r="11" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.7"/>
        <!-- Top & bottom link bores -->
        <circle cx="${cx}" cy="${cy - halfThrowPx}" r="7.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.6"/>
        <circle cx="${cx}" cy="${cy + halfThrowPx}" r="7.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.6"/>
        ${svgCenterCross(cx, cy, 42, p)}
        ${svgCenterCross(cx, cy - halfThrowPx, 24, p)}
        ${svgCenterCross(cx, cy + halfThrowPx, 24, p)}
        ${svgDimV(cy - halfThrowPx, cy + halfThrowPx, cx - 20, cx - 20, cx - 64, `THROW ${fmt(136, unit)}`, p)}
        ${svgDimV(cy - halfThrowPx, cy, cx - 20, cx - 20, cx - 40, fmt(68, unit), p)}
        ${svgDimV(cy - halfThrowPx - 19, cy + halfThrowPx + 19, cx + 22, cx + 22, cx + 72, `OAL ${fmt(174, unit)}`, p)}
        ${svgLeader(cx + 18, cy - 8, cx + 82, cy - 42, cx + 135, `BEARING Ø${fmt(42, unit)} / BORE Ø${fmt(25, unit)}`, p)}
        ${svgLeader(cx + 8, cy - halfThrowPx, cx + 65, cy - halfThrowPx - 20, cx + 115, '2× 7/16" UNF EYES', p)}
      `;

      viewsBody += svgViewLabel(530, 46, 'SIDE SECTION (12.0 MM EN16 / 4140 BILLET)', p);
      const sx = 640;
      const sy = 76;
      viewsBody += `
        <rect x="${sx}" y="${sy}" width="24" height="218" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <rect x="${sx - 8}" y="${sy + 82}" width="40" height="54" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.6"/>
        <line x1="${sx - 24}" y1="${sy + 109}" x2="${sx + 48}" y2="${sy + 109}" stroke="${p.center}" stroke-width="0.9" stroke-dasharray="8 2 2 2"/>
        ${svgDimH(sx, sx + 24, sy, sy, sy - 16, fmt(12, unit), p)}
        ${svgDimH(sx - 8, sx + 32, sy + 136, sy + 136, sy + 162, `HUB ${fmt(28, unit)}`, p)}
      `;

      viewsBody += svgViewLabel(42, 336, 'KINEMATIC GEOMETRY (ZERO LATERAL ARC AT RIDE HEIGHT)', p);
      viewsBody += `
        <line x1="100" y1="420" x2="390" y2="420" stroke="${p.center}" stroke-width="0.9" stroke-dasharray="8 3"/>
        <line x1="85" y1="382" x2="245" y2="382" stroke="${p.ink}" stroke-width="2.4"/>
        <line x1="245" y1="458" x2="405" y2="458" stroke="${p.ink}" stroke-width="2.4"/>
        <line x1="245" y1="382" x2="245" y2="458" stroke="${p.bend}" stroke-width="3.2"/>
        <circle cx="245" cy="420" r="6" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.6"/>
        <circle cx="85" cy="382" r="5" fill="${p.dim}"/>
        <circle cx="405" cy="458" r="5" fill="${p.dim}"/>
        <text x="90" y="370" font-size="9.5" fill="${p.ink}">LH TOWER (+${fmt(450, unit)})</text>
        <text x="335" y="476" font-size="9.5" fill="${p.ink}">RH TOWER (-${fmt(450, unit)})</text>
      `;
      break;
    }

    case 'watts-diff-cover': {
      viewsBody += svgViewLabel(42, 46, 'REAR VIEW — ATLAS DIFF COVER & PIVOT HOUSING', p);
      const dx = 185;
      const dy = 175;
      viewsBody += `
        <!-- Hexagonal/round 10-bolt Atlas diff cover flange -->
        <circle cx="${dx}" cy="${dy}" r="88" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <circle cx="${dx}" cy="${dy}" r="66" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.4"/>
        <!-- Vertical twin-shear pivot cheeks -->
        <rect x="${dx - 22}" y="${dy - 36}" width="7" height="72" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.6"/>
        <rect x="${dx + 15}" y="${dy - 36}" width="7" height="72" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.6"/>
        <circle cx="${dx}" cy="${dy}" r="8" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.6"/>
        ${svgCenterCross(dx, dy, 96, p)}
        ${svgDimH(dx - 88, dx + 88, dy, dy, dy - 104, `COVER Ø${fmt(195, unit)}`, p)}
        ${svgLeader(dx + 18, dy, dx + 75, dy - 74, dx + 125, '5/8" UNF PIVOT IN 30 MM JAW', p)}
      `;

      viewsBody += svgViewLabel(495, 46, 'SIDE SECTION — PIVOT OFFSET FROM DIFF FLANGE', p);
      const sx = 560;
      const sy = 95;
      viewsBody += `
        <rect x="${sx}" y="${sy}" width="12" height="165" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.7"/>
        <path d="M ${sx + 12},${sy + 18} L ${sx + 82},${sy + 42} L ${sx + 82},${sy + 122} L ${sx + 12},${sy + 148} Z"
              fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.6"/>
        <rect x="${sx + 68}" y="${sy + 54}" width="44" height="56" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.6"/>
        <circle cx="${sx + 92}" cy="${sy + 82}" r="7" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        ${svgDimH(sx, sx + 92, sy + 82, sy + 82, sy + 190, `PIVOT OFFSET ${fmt(115, unit)}`, p)}
      `;
      break;
    }

    case 'watts-chassis-tower':
    case 'panhard-body-tower': {
      const isWatts = drawing.kind === 'watts-chassis-tower';
      const hMm = isWatts ? 152.4 : 145;
      const wMm = isWatts ? 63.5 : 58;
      viewsBody += svgViewLabel(42, 46, `SIDE ELEVATION — ${isWatts ? 'WATTS' : 'PANHARD'} RAIL DROP TOWER`, p);
      const tx = 140;
      const ty = 86;
      viewsBody += `
        <!-- Chassis rail datum -->
        <rect x="${tx - 45}" y="${ty}" width="210" height="44" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.4" stroke-dasharray="6 3"/>
        <text x="${tx + 75}" y="${ty + 25}" font-size="9.5" fill="${p.inkMuted}">REAR CHASSIS RAIL</text>
        <!-- Drop tower -->
        <path d="M ${tx},${ty + 28} L ${tx + 68},${ty + 28} L ${tx + 68},${ty + 142} L ${tx + 54},${ty + 172} L ${tx + 14},${ty + 172} L ${tx},${ty + 142} Z"
              fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <circle cx="${tx + 34}" cy="${ty + 148}" r="7" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.6"/>
        ${
          !isWatts
            ? `<circle cx="${tx + 34}" cy="${ty + 124}" r="7" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.3"/>
               <circle cx="${tx + 34}" cy="${ty + 100}" r="7" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.3"/>`
            : ''
        }
        ${svgCenterCross(tx + 34, ty + 148, 16, p)}
        ${svgDimV(ty + 28, ty + 172, tx, tx, tx - 35, `DROP ${fmt(hMm, unit)}`, p)}
        ${svgDimH(tx, tx + 68, ty + 172, ty + 172, ty + 196, fmt(wMm, unit), p)}
        ${svgLeader(tx + 34, ty + 148, tx + 88, ty + 128, tx + 135, isWatts ? '7/16" UNF ROSE PIN' : '3× 1/2" UNF ROLL-CENTER HOLES', p)}
      `;

      viewsBody += svgViewLabel(495, 46, 'END SECTION (3.0 MM U-CHANNEL + GUSSET)', p);
      const ex = 585;
      const ey = 96;
      viewsBody += `
        <rect x="${ex}" y="${ey}" width="8" height="145" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.6"/>
        <rect x="${ex + 56}" y="${ey}" width="8" height="145" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.6"/>
        <rect x="${ex}" y="${ey}" width="64" height="10" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.6"/>
        ${svgDimH(ex + 8, ex + 56, ey + 145, ey + 145, ey + 168, `JAW ${fmt(44, unit)} ID`, p)}
      `;

      viewsBody += svgViewLabel(42, 336, 'FLAT BLANK DEVELOPMENT (10 SWG / 3.0 MM)', p);
      const bx = 95;
      const by = 374;
      viewsBody += `
        <rect x="${bx}" y="${by}" width="265" height="128" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.7"/>
        <line x1="${bx + 82}" y1="${by}" x2="${bx + 82}" y2="${by + 128}" stroke="${p.bend}" stroke-width="1.1" stroke-dasharray="6 3"/>
        <line x1="${bx + 183}" y1="${by}" x2="${bx + 183}" y2="${by + 128}" stroke="${p.bend}" stroke-width="1.1" stroke-dasharray="6 3"/>
        ${svgDimH(bx, bx + 265, by + 128, by + 128, by + 150, `BLANK ${fmt(isWatts ? 165 : 174, unit)} × ${fmt(hMm, unit)}`, p)}
      `;
      break;
    }

    case 'panhard-axle-clevis':
    case 'lower-damper-clevis': {
      const isPanhard = drawing.kind === 'panhard-axle-clevis';
      const jawMm = isPanhard ? 50 : 46;
      viewsBody += svgViewLabel(42, 46, `SIDE VIEW — ${isPanhard ? 'PANHARD AXLE CLEVIS' : 'LOWER DAMPER CLEVIS'}`, p);
      const cx = 155;
      const cy = 115;
      viewsBody += `
        <path d="M ${cx},${cy} L ${cx + 76},${cy} L ${cx + 76},${cy + 120}
                 A 38 38 0 0 0 ${cx},${cy + 120} Z"
              fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <circle cx="${cx + 38}" cy="${cy + 26}" r="7.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.6"/>
        <circle cx="${cx + 38}" cy="${cy + 124}" r="36" fill="none" stroke="${p.hidden}" stroke-width="1.1" stroke-dasharray="5 3"/>
        ${svgCenterCross(cx + 38, cy + 26, 15, p)}
        ${svgDimV(cy, cy + 120, cx, cx, cx - 28, fmt(isPanhard ? 78 : 52, unit), p)}
        ${svgLeader(cx + 38, cy + 26, cx + 92, cy + 14, cx + 135, '1/2" UNF CLEVIS BORE', p)}
      `;

      viewsBody += svgViewLabel(495, 46, 'FRONT U-JAW PROFILE (8 SWG / 4.0 MM)', p);
      const fx = 585;
      const fy = 105;
      viewsBody += `
        <rect x="${fx}" y="${fy}" width="7" height="122" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.6"/>
        <rect x="${fx + 56}" y="${fy}" width="7" height="122" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.6"/>
        <rect x="${fx}" y="${fy + 88}" width="63" height="10" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.6"/>
        ${svgDimH(fx + 7, fx + 56, fy, fy, fy - 18, `JAW ${fmt(jawMm, unit)} ID`, p)}
      `;
      break;
    }

    case 'rear-shock-turret': {
      viewsBody += svgViewLabel(42, 46, 'FRONT ELEVATION — REAR COILOVER TURRET BOX (460 MM)', p);
      const rx = 140;
      const ry = 76;
      viewsBody += `
        <!-- Tapered 460mm turret body + side weld lips -->
        <polygon points="${rx + 18},${ry} ${rx + 102},${ry} ${rx + 114},${ry + 205} ${rx + 6},${ry + 205}"
                 fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <rect x="${rx + 18}" y="${ry - 8}" width="84" height="8" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.6"/>
        <line x1="${rx + 6}" y1="${ry + 12}" x2="${rx + 6}" y2="${ry + 205}" stroke="${p.ink}" stroke-width="1.3"/>
        <line x1="${rx + 114}" y1="${ry + 12}" x2="${rx + 114}" y2="${ry + 205}" stroke="${p.ink}" stroke-width="1.3"/>
        <!-- Lightening & inspection hole -->
        <circle cx="${rx + 60}" cy="${ry + 145}" r="18" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.4"/>
        ${svgCenterCross(rx + 60, ry + 4, 20, p)}
        ${svgDimV(ry, ry + 205, rx, rx, rx - 32, fmt(460, unit), p)}
        ${svgDimH(rx + 18, rx + 102, ry - 8, ry - 8, ry - 24, `TOP ${fmt(110, unit)}`, p)}
        ${svgLeader(rx + 60, ry - 8, rx + 118, ry - 20, rx + 155, '3.2 MM TOP CAP (Ø12.5 PIN)', p)}
      `;

      viewsBody += svgViewLabel(495, 46, 'PLAN TOP VIEW & RETURN FLANGES', p);
      const px = 575;
      const py = 110;
      viewsBody += `
        <rect x="${px}" y="${py}" width="110" height="110" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <rect x="${px - 16}" y="${py + 12}" width="16" height="86" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.4"/>
        <rect x="${px + 110}" y="${py + 12}" width="16" height="86" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.4"/>
        <circle cx="${px + 55}" cy="${py + 55}" r="8" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.6"/>
        ${svgCenterCross(px + 55, py + 55, 24, p)}
        ${svgDimH(px, px + 110, py, py, py - 18, fmt(110, unit), p)}
        ${svgDimV(py, py + 110, px + 126, px + 126, px + 152, fmt(108, unit), p)}
        ${svgLeader(px - 8, py + 55, px - 36, py + 25, px - 68, `${fmt(16, unit)} LIP`, p)}
      `;

      viewsBody += svgViewLabel(42, 336, 'FLAT BLANK DEVELOPMENT (14 SWG / 2.03 MM)', p);
      const bx = 68;
      const by = 374;
      viewsBody += `
        <rect x="${bx}" y="${by}" width="380" height="118" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.7"/>
        ${[22, 134, 246, 358]
          .map(
            (dx) =>
              `<line x1="${bx + dx}" y1="${by}" x2="${bx + dx}" y2="${by + 118}" stroke="${p.bend}" stroke-width="1.1" stroke-dasharray="6 3"/>`
          )
          .join('')}
        ${svgDimH(bx, bx + 380, by + 118, by + 118, by + 140, `360 × ${fmt(460, unit)} SHEET`, p)}
      `;
      break;
    }

    case 'front-strut-brace': {
      viewsBody += svgViewLabel(42, 46, 'PLAN / FRONT BEND GEOMETRY — 1" CDS STRUT BRACE', p);
      const lx = 95;
      const rx = 835;
      const cy = 195;
      viewsBody += `
        <polyline points="${lx},${cy} ${lx + 115},${cy} ${lx + 165},${cy - 42} ${rx - 165},${cy - 42} ${rx - 115},${cy} ${rx},${cy}"
                  fill="none" stroke="${p.ink}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
        <polyline points="${lx},${cy} ${lx + 115},${cy} ${lx + 165},${cy - 42} ${rx - 165},${cy - 42} ${rx - 115},${cy} ${rx},${cy}"
                  fill="none" stroke="${p.bg}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="${lx}" cy="${cy}" r="7" fill="${p.dim}"/>
        <circle cx="${rx}" cy="${cy}" r="7" fill="${p.dim}"/>
        ${svgDimH(lx, rx, cy, cy, cy + 44, `STL → STR SPAN ${fmt(liveStrutSpanMm, unit)}`, p)}
        ${svgDimV(cy - 42, cy, rx - 165, rx, rx + 26, `CLEARANCE ${fmt(48, unit)}`, p)}
        ${svgLeader(lx + 145, cy - 22, lx + 175, cy - 82, lx + 235, '2 × 18° @ 76.2 MM CLR (TWIN-CAM / BDA CLEARANCE)', p)}
      `;

      viewsBody += svgViewLabel(42, 336, 'END CLEVIS & TURRET STUD MOUNT DETAIL', p);
      viewsBody += `
        <rect x="95" y="392" width="120" height="24" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.6"/>
        <rect x="215" y="384" width="38" height="40" rx="6" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.6"/>
        <circle cx="236" cy="404" r="6" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        ${svgLeader(236, 404, 275, 374, 310, 'M10 GR. 10.9 CLEVIS BOLT', p)}
      `;
      break;
    }

    case 'strut-top-doubler': {
      viewsBody += svgViewLabel(42, 46, 'PLAN VIEW — FRONT STRUT TOP DOUBLER RING (3.0 MM)', p);
      const cx = 225;
      const cy = 185;
      viewsBody += `
        <circle cx="${cx}" cy="${cy}" r="94" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <circle cx="${cx}" cy="${cy}" r="56" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.8"/>
        <circle cx="${cx}" cy="${cy}" r="78" fill="none" stroke="${p.center}" stroke-width="0.9" stroke-dasharray="6 3"/>
        ${[0, 120, 240]
          .map((deg) => {
            const rad = ((deg - 90) * Math.PI) / 180;
            const hx = cx + Math.cos(rad) * 78;
            const hy = cy + Math.sin(rad) * 78;
            return `<circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="6" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>`;
          })
          .join('')}
        ${svgCenterCross(cx, cy, 106, p)}
        ${svgDimH(cx - 94, cx + 94, cy, cy, cy - 114, `OD Ø${fmt(136, unit)}`, p)}
        ${svgDimH(cx - 56, cx + 56, cy, cy, cy + 114, `BORE Ø${fmt(88, unit)}`, p)}
        ${svgLeader(cx, cy - 78, cx + 65, cy - 102, cx + 118, `3× Ø9 ON Ø${fmt(114.3, unit)} PCD`, p)}
      `;
      break;
    }

    case 'atlas-axle-brace': {
      viewsBody += svgViewLabel(42, 46, 'FRONT ELEVATION — ATLAS AXLE UNDERSLUNG TRUSS (1¼" CDS)', p);
      const lx = 85;
      const rx = 835;
      const cy = 135;
      viewsBody += `
        <!-- Atlas axle centerline datum -->
        <rect x="${lx}" y="${cy - 18}" width="${rx - lx}" height="36" fill="${p.fillAccent}" stroke="${p.hidden}" stroke-width="1.2" stroke-dasharray="6 3"/>
        <circle cx="460" cy="${cy}" r="52" fill="${p.fillAccent}" stroke="${p.hidden}" stroke-width="1.2" stroke-dasharray="6 3"/>
        <!-- Truss tube -->
        <polyline points="${lx + 24},${cy + 14} ${lx + 225},${cy + 14} ${lx + 365},${cy + 88} ${rx - 365},${cy + 88} ${rx - 225},${cy + 14} ${rx - 24},${cy + 14}"
                  fill="none" stroke="${p.ink}" stroke-width="10" stroke-linejoin="round"/>
        <polyline points="${lx + 24},${cy + 14} ${lx + 225},${cy + 14} ${lx + 365},${cy + 88} ${rx - 365},${cy + 88} ${rx - 225},${cy + 14} ${rx - 24},${cy + 14}"
                  fill="none" stroke="${p.bg}" stroke-width="5.5" stroke-linejoin="round"/>
        <!-- Diff nose weld saddle -->
        <rect x="435" y="${cy + 34}" width="50" height="52" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.5"/>
        ${svgDimH(lx + 24, rx - 24, cy + 14, cy + 14, cy + 124, `OVERALL SPAN ${fmt(1120, unit)}`, p)}
        ${svgDimV(cy, cy + 88, rx - 365, rx - 365, rx + 20, `DROP ${fmt(105, unit)}`, p)}
        ${svgLeader(lx + 225, cy + 14, lx + 245, cy - 42, lx + 295, '22° / 44° / 22° ON 80 MM CLR', p)}
      `;
      break;
    }

    case 'works-sump-guard': {
      viewsBody += svgViewLabel(42, 46, 'PLAN VIEW — WORKS 3/8" (9.5 MM) DURAL SUMP GUARD', p);
      const sx = 95;
      const sy = 88;
      viewsBody += `
        <!-- Tapered skid plate plan -->
        <polygon points="${sx},${sy} ${sx + 275},${sy} ${sx + 275},${sy + 140} ${sx + 218},${sy + 210} ${sx + 57},${sy + 210} ${sx},${sy + 140}"
                 fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <line x1="${sx}" y1="${sy + 86}" x2="${sx + 275}" y2="${sy + 86}" stroke="${p.bend}" stroke-width="1.3" stroke-dasharray="7 3"/>
        <text x="${sx + 137}" y="${sy + 81}" text-anchor="middle" font-size="9" fill="${p.bend}">14° SKI NOSE BEND LINE (R25.4 MM)</text>
        <!-- 4× M10 countersunk holes -->
        <circle cx="${sx + 28}" cy="${sy + 28}" r="5.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${sx + 247}" cy="${sy + 28}" r="5.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${sx + 76}" cy="${sy + 190}" r="5.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${sx + 199}" cy="${sy + 190}" r="5.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        ${svgDimH(sx, sx + 275, sy, sy, sy - 18, `FRONT ${fmt(571.5, unit)} (22½")`, p)}
        ${svgDimH(sx + 57, sx + 218, sy + 210, sy + 210, sy + 234, `TAIL ${fmt(304.8, unit)} (12")`, p)}
        ${svgDimV(sy, sy + 210, sx, sx, sx - 28, `OAL ${fmt(622.3, unit)} (24½")`, p)}
      `;

      viewsBody += svgViewLabel(495, 46, 'SIDE SKI PROFILE (3/8" 6061-T6 DURAL)', p);
      const px = 525;
      const py = 185;
      viewsBody += `
        <polyline points="${px},${py - 28} ${px + 135},${py} ${px + 335},${py}"
                  fill="none" stroke="${p.ink}" stroke-width="7.5" stroke-linejoin="round"/>
        <polyline points="${px},${py - 28} ${px + 135},${py} ${px + 335},${py}"
                  fill="none" stroke="${p.fillLight}" stroke-width="4" stroke-linejoin="round"/>
        ${svgDimH(px, px + 135, py, py, py + 32, fmt(292, unit), p)}
        ${svgDimH(px + 135, px + 335, py, py, py + 32, fmt(330, unit), p)}
        ${svgLeader(px + 65, py - 15, px + 95, py - 58, px + 145, '14° SKI NOSE (WARM BEND R25.4)', p)}
      `;
      break;
    }

    case 'sump-guard-cradle': {
      viewsBody += svgViewLabel(42, 46, 'FRONT ELEVATION — REAR 1⅛" SQ CRADLE FRAME', p);
      const lx = 110;
      const rx = 430;
      const ty = 98;
      viewsBody += `
        <polyline points="${lx},${ty} ${lx + 75},${ty + 110} ${rx - 75},${ty + 110} ${rx},${ty}"
                  fill="none" stroke="${p.ink}" stroke-width="9" stroke-linejoin="round"/>
        <polyline points="${lx},${ty} ${lx + 75},${ty + 110} ${rx - 75},${ty + 110} ${rx},${ty}"
                  fill="none" stroke="${p.bg}" stroke-width="4.5" stroke-linejoin="round"/>
        ${svgDimH(lx + 75, rx - 75, ty + 110, ty + 110, ty + 145, `PAD WIDTH ${fmt(304.8, unit)} (12")`, p)}
        ${svgDimH(lx, rx, ty, ty, ty - 22, `SPAN ${fmt(565.2, unit)} (22¼")`, p)}
        ${svgLeader(lx + 38, ty + 55, lx + 82, ty + 20, lx + 135, '50° LEG BENDS @ 72 MM CLR', p)}
      `;
      break;
    }

    case 'cage-plinth-plate': {
      viewsBody += svgViewLabel(42, 46, 'PLAN VIEW — 6"×6"×1/8" FIA CAGE PLINTH PLATE', p);
      const px = 140;
      const py = 86;
      viewsBody += `
        <rect x="${px}" y="${py}" width="176" height="176" rx="26" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <circle cx="${px + 28}" cy="${py + 28}" r="5.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${px + 148}" cy="${py + 28}" r="5.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${px + 28}" cy="${py + 148}" r="5.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${px + 148}" cy="${py + 148}" r="5.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${px + 88}" cy="${py + 88}" r="26" fill="none" stroke="${p.hidden}" stroke-width="1.4" stroke-dasharray="5 3"/>
        ${svgCenterCross(px + 88, py + 88, 96, p)}
        ${svgDimH(px, px + 176, py, py, py - 18, `6.00" (${fmt(152.4, unit)})`, p)}
        ${svgDimV(py, py + 176, px, px, px - 26, `6.00" (${fmt(152.4, unit)})`, p)}
        ${svgLeader(px + 168, py + 8, px + 195, py - 14, px + 228, `R${fmt(25.4, unit)} (1") CORNERS`, p)}
      `;

      viewsBody += svgViewLabel(495, 46, 'SILL / ARCH L-STEP OPTION (FIA 232 CM²)', p);
      viewsBody += `
        <polyline points="565,105 565,245 685,245" fill="none" stroke="${p.ink}" stroke-width="4.5" stroke-linejoin="round"/>
        ${svgDimV(105, 245, 565, 565, 535, fmt(101.6, unit), p)}
        ${svgDimH(565, 685, 245, 245, 272, fmt(50.8, unit), p)}
      `;
      break;
    }

    case 'wcxm-assembly': {
      viewsBody += svgViewLabel(42, 46, 'FRONT ELEVATION — WORLD CUP CROSSMEMBER & CHASSIS RAILS', p);
      const cx = 460;
      const railY = 104;
      const railOffset = 230; // ±380 mm scaled
      const kneeOffset = 164; // ±270 mm
      const engOffset = 148; // ±245 mm
      const tcaOffset = 176; // ±290 mm
      const beamTopY = 190;
      const beamBotY = 230;
      viewsBody += `
        <!-- Unibody 62×74 mm Chassis Rails (Sectioned) -->
        <rect x="${cx - railOffset - 22}" y="${railY}" width="44" height="54" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.8"/>
        <rect x="${cx + railOffset - 22}" y="${railY}" width="44" height="54" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.8"/>
        <!-- 4-Bolt WCXM Rail Saddle Pads -->
        <rect x="${cx - railOffset - 32}" y="${railY + 54}" width="64" height="8" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.5"/>
        <rect x="${cx + railOffset - 32}" y="${railY + 54}" width="64" height="8" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.5"/>
        <!-- Dropped WCXM Crossmember Beam -->
        <polygon points="${cx - railOffset - 22},${railY + 62} ${cx - kneeOffset},${beamTopY} ${cx + kneeOffset},${beamTopY} ${cx + railOffset + 22},${railY + 62} ${cx + railOffset + 22},${railY + 96} ${cx + kneeOffset},${beamBotY} ${cx - kneeOffset},${beamBotY} ${cx - railOffset - 22},${railY + 96}"
                 fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <!-- Twin Angled WCXM Engine Mount Towers -->
        <polygon points="${cx - engOffset - 24},${beamTopY} ${cx - engOffset + 20},${beamTopY} ${cx - engOffset + 4},${beamTopY - 62} ${cx - engOffset - 20},${beamTopY - 62}"
                 fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.6"/>
        <polygon points="${cx + engOffset - 20},${beamTopY} ${cx + engOffset + 24},${beamTopY} ${cx + engOffset + 20},${beamTopY - 62} ${cx + engOffset - 4},${beamTopY - 62}"
                 fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.6"/>
        <circle cx="${cx - engOffset - 8}" cy="${beamTopY - 46}" r="5.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${cx + engOffset + 8}" cy="${beamTopY - 46}" r="5.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <!-- Double-Shear Lower TCA Clevis Ears -->
        <rect x="${cx - tcaOffset - 16}" y="${beamBotY - 8}" width="32" height="32" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.6"/>
        <rect x="${cx + tcaOffset - 16}" y="${beamBotY - 8}" width="32" height="32" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.6"/>
        <circle cx="${cx - tcaOffset}" cy="${beamBotY + 12}" r="5.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${cx + tcaOffset}" cy="${beamBotY + 12}" r="5.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <!-- Track Control Arms (Phantom outward reference) -->
        <line x1="${cx - tcaOffset}" y1="${beamBotY + 12}" x2="${cx - 340}" y2="${beamBotY - 26}" stroke="${p.hidden}" stroke-width="4" stroke-dasharray="7 3"/>
        <line x1="${cx + tcaOffset}" y1="${beamBotY + 12}" x2="${cx + 340}" y2="${beamBotY - 26}" stroke="${p.hidden}" stroke-width="4" stroke-dasharray="7 3"/>
        <!-- Centerline & Dimensions -->
        <line x1="${cx}" y1="${railY - 18}" x2="${cx}" y2="${beamBotY + 55}" stroke="${p.center}" stroke-width="0.9" stroke-dasharray="8 3 2 3"/>
        ${svgDimH(cx - railOffset, cx + railOffset, railY, railY, railY - 22, `CHASSIS RAIL SPAN ${fmt(760, unit)} (±${fmt(380, unit)})`, p)}
        ${svgDimH(cx - tcaOffset, cx + tcaOffset, beamBotY + 12, beamBotY + 12, beamBotY + 46, `TCA CLEVIS SPAN ${fmt(580, unit)} (±${fmt(290, unit)})`, p)}
        ${svgDimH(cx - engOffset - 8, cx + engOffset + 8, beamTopY - 46, beamTopY - 46, railY + 26, `ENGINE TOWERS ${fmt(490, unit)}`, p)}
        ${svgLeader(cx - railOffset + 22, railY + 24, cx - railOffset - 50, railY + 24, cx - railOffset - 78, `${fmt(62, unit)}×${fmt(74, unit)} RAIL`, p)}
        ${svgLeader(cx + tcaOffset + 12, beamBotY + 16, cx + tcaOffset + 45, beamBotY + 34, cx + tcaOffset + 78, '1/2" TCA PIVOT', p)}
      `;

      viewsBody += svgViewLabel(42, 336, 'RAIL SADDLE BOLT PATTERN (UNDER CHASSIS RAIL)', p);
      const px = 115;
      const py = 395;
      viewsBody += `
        <rect x="${px}" y="${py}" width="165" height="96" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <line x1="${px}" y1="${py + 48}" x2="${px + 165}" y2="${py + 48}" stroke="${p.center}" stroke-width="0.8" stroke-dasharray="6 3"/>
        <circle cx="${px + 34}" cy="${py + 22}" r="6" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${px + 131}" cy="${py + 22}" r="6" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${px + 34}" cy="${py + 74}" r="6" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${px + 131}" cy="${py + 74}" r="6" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        ${svgDimH(px + 34, px + 131, py + 74, py + 74, py + 118, fmt(84, unit), p)}
        ${svgDimV(py + 22, py + 74, px, px, px - 28, fmt(44, unit), p)}
        ${svgLeader(px + 131, py + 22, px + 185, py - 4, px + 220, '4× M10 / 7/16" PER SIDE', p)}
      `;
      break;
    }

    case 'ap-brake-assembly': {
      viewsBody += svgViewLabel(42, 46, 'FRONT Ø267×21 MM VENTED ROTOR + AP CP2361 4-POT', p);
      const fx = 225;
      const fy = 178;
      viewsBody += `
        <!-- Front Ø267 mm rotor & Ø164 mm alloy bell -->
        <circle cx="${fx}" cy="${fy}" r="96" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <circle cx="${fx}" cy="${fy}" r="58" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${fx}" cy="${fy}" r="24" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.4"/>
        <!-- 4x108 mm wheel studs & 12 bell bobbins -->
        ${[0, 90, 180, 270]
          .map((deg) => {
            const rad = ((deg + 45) * Math.PI) / 180;
            return `<circle cx="${(fx + Math.cos(rad) * 38).toFixed(1)}" cy="${(fy + Math.sin(rad) * 38).toFixed(1)}" r="4.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.4"/>`;
          })
          .join('')}
        ${Array.from({ length: 12 })
          .map((_, k) => {
            const rad = (k / 12) * Math.PI * 2;
            return `<circle cx="${(fx + Math.cos(rad) * 51).toFixed(1)}" cy="${(fy + Math.sin(rad) * 51).toFixed(1)}" r="2.4" fill="${p.dim}"/>`;
          })
          .join('')}
        <!-- Trailing AP Racing CP2361 4-pot caliper arc -->
        <path d="M ${fx - 102} ${fy - 44} L ${fx - 64} ${fy - 54} L ${fx - 54} ${fy + 42} L ${fx - 98} ${fy + 52} Z"
              fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.8"/>
        ${svgCenterCross(fx, fy, 108, p)}
        ${svgDimH(fx - 96, fx + 96, fy, fy, fy - 114, `FRONT ROTOR Ø${fmt(267, unit)} × ${fmt(21, unit)}`, p)}
        ${svgLeader(fx - 82, fy - 12, fx - 120, fy - 76, fx - 155, 'AP CP2361 4-POT', p)}
      `;

      viewsBody += svgViewLabel(495, 46, 'REAR Ø240×10 MM ATLAS ROTOR + AP CP2383 2-POT', p);
      const rx = 685;
      const ry = 178;
      viewsBody += `
        <circle cx="${rx}" cy="${ry}" r="84" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <circle cx="${rx}" cy="${ry}" r="50" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${rx}" cy="${ry}" r="22" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.4"/>
        <!-- AP CP2383 2-pot caliper + 8 mm weld-on Atlas axle bracket -->
        <path d="M ${rx + 50} ${ry - 56} L ${rx + 90} ${ry - 34} L ${rx + 84} ${ry + 28} L ${rx + 46} ${ry + 12} Z"
              fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.8"/>
        ${svgCenterCross(rx, ry, 96, p)}
        ${svgDimH(rx - 84, rx + 84, ry, ry, ry - 114, `REAR ROTOR Ø${fmt(240, unit)} × ${fmt(10, unit)}`, p)}
        ${svgLeader(rx + 78, ry - 26, rx + 112, ry - 66, rx + 135, 'AP CP2383 2-POT', p)}
      `;

      viewsBody += svgViewLabel(42, 336, 'VENTED ROTOR CROSS-SECTION & HUB OFFSET', p);
      viewsBody += `
        <rect x="115" y="380" width="16" height="120" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.6"/>
        <rect x="142" y="380" width="16" height="120" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.6"/>
        <rect x="131" y="394" width="11" height="92" fill="${p.fillAccent}" stroke="${p.hidden}" stroke-width="1"/>
        <polyline points="158,415 215,415 215,465 158,465" fill="none" stroke="${p.ink}" stroke-width="2"/>
        ${svgDimH(115, 158, 500, 500, 526, `${fmt(21, unit)} VENTED`, p)}
        ${svgDimH(115, 215, 380, 380, 360, `4× ${fmt(108, unit)} PCD BELL`, p)}
      `;
      break;
    }

    case 'arb-double-width-bracket': {
      viewsBody += svgViewLabel(42, 46, 'SIDE ELEVATION — ANTI-DIVE DROP BLOCK & TWIN U-CLAMP', p);
      const ax = 155;
      const railY = 82;
      viewsBody += `
        <!-- Front longitudinal chassis rail (62×74 mm) -->
        <rect x="${ax - 68}" y="${railY}" width="215" height="44" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.5" stroke-dasharray="6 3"/>
        <text x="${ax + 45}" y="${railY + 25}" font-size="9" fill="${p.inkMuted}">±380 CHASSIS RAIL</text>
        <!-- Top spreader & 47 mm anti-dive spacer block -->
        <rect x="${ax - 44}" y="${railY + 44}" width="88" height="7" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.6"/>
        <polygon points="${ax - 36},${railY + 51} ${ax + 36},${railY + 51} ${ax + 28},${railY + 104} ${ax - 28},${railY + 104}"
                 fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <!-- Double-width saddle plate -->
        <rect x="${ax - 46}" y="${railY + 104}" width="92" height="7" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.6"/>
        <!-- Poly D-bush + Ø24 mm ARB bar + U-clamp strap -->
        <rect x="${ax - 22}" y="${railY + 111}" width="44" height="30" rx="5" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.5"/>
        <path d="M ${ax - 38} ${railY + 111} L ${ax - 22} ${railY + 111} L ${ax - 22} ${railY + 128} A 22 22 0 0 0 ${ax + 22} ${railY + 128} L ${ax + 22} ${railY + 111} L ${ax + 38} ${railY + 111}"
              fill="none" stroke="${p.ink}" stroke-width="4" stroke-linejoin="round"/>
        <circle cx="${ax}" cy="${railY + 128}" r="14" fill="${p.bg}" stroke="${p.ink}" stroke-width="2"/>
        <!-- Forward-to-rear anti-dive tension arm reference -->
        <line x1="${ax}" y1="${railY + 128}" x2="${ax + 190}" y2="${railY + 78}" stroke="${p.hidden}" stroke-width="3.5" stroke-dasharray="7 3"/>
        ${svgCenterCross(ax, railY + 128, 22, p)}
        ${svgDimV(railY + 44, railY + 128, ax - 46, ax - 46, ax - 76, `DROP ${fmt(47, unit)}`, p)}
        ${svgLeader(ax + 12, railY + 120, ax + 58, railY + 150, ax + 96, `Ø${fmt(24, unit)} SPRING-STEEL ARB`, p)}
        ${svgLeader(ax + 165, railY + 84, ax + 195, railY + 56, ax + 222, 'ANTI-DIVE RISE TO TCA', p)}
      `;

      viewsBody += svgViewLabel(495, 46, 'FRONT VIEW — 108 MM DOUBLE-WIDTH TWIN POLY CLAMPS', p);
      const fx = 685;
      const fy = 86;
      viewsBody += `
        <!-- Rail cross section -->
        <rect x="${fx - 46}" y="${fy}" width="92" height="44" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.6"/>
        <!-- Anti-dive drop block & 108 mm double-width saddle -->
        <rect x="${fx - 76}" y="${fy + 44}" width="152" height="52" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <rect x="${fx - 82}" y="${fy + 96}" width="164" height="8" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.6"/>
        <!-- Ø24 mm ARB bar passing horizontally -->
        <rect x="${fx - 128}" y="${fy + 114}" width="256" height="22" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.8"/>
        <!-- Twin side-by-side U-clamps & poly bushes -->
        <rect x="${fx - 64}" y="${fy + 104}" width="48" height="40" rx="3" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <rect x="${fx + 16}" y="${fy + 104}" width="48" height="40" rx="3" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <!-- Billet lateral locking collars -->
        <rect x="${fx - 94}" y="${fy + 108}" width="16" height="34" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.6"/>
        <rect x="${fx + 78}" y="${fy + 108}" width="16" height="34" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.6"/>
        ${svgDimH(fx - 82, fx + 82, fy + 96, fy + 96, fy + 168, `DOUBLE-WIDTH ${fmt(108, unit)}`, p)}
        ${svgDimH(fx - 40, fx + 40, fy + 144, fy + 144, fy + 188, `TWIN CLAMPS ${fmt(54, unit)} C-C`, p)}
        ${svgLeader(fx - 86, fy + 108, fx - 118, fy + 82, fx - 142, 'LOCK COLLARS', p)}
      `;

      viewsBody += svgViewLabel(42, 336, 'CLAMP SADDLE & ANTI-DIVE BLOCK BOLT PATTERN', p);
      const px = 110;
      const py = 382;
      viewsBody += `
        <rect x="${px}" y="${py}" width="220" height="110" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <!-- 4x rail M10 holes -->
        <circle cx="${px + 72}" cy="${py + 24}" r="5.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${px + 148}" cy="${py + 24}" r="5.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${px + 72}" cy="${py + 86}" r="5.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${px + 148}" cy="${py + 86}" r="5.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <!-- 4x twin U-clamp stud holes -->
        <circle cx="${px + 34}" cy="${py + 20}" r="5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${px + 34}" cy="${py + 90}" r="5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${px + 186}" cy="${py + 20}" r="5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${px + 186}" cy="${py + 90}" r="5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <line x1="${px}" y1="${py + 55}" x2="${px + 220}" y2="${py + 55}" stroke="${p.center}" stroke-width="0.9" stroke-dasharray="8 3 2 3"/>
        ${svgDimH(px, px + 220, py + 110, py + 110, py + 132, `${fmt(108, unit)} SADDLE WIDTH`, p)}
        ${svgDimV(py, py + 110, px, px, px - 28, fmt(78, unit), p)}
      `;
      break;
    }

    case 'slipper-roller-box': {
      viewsBody += svgViewLabel(42, 46, 'SIDE ELEVATION — SLIPPER ROLLER BOX & TWIN BRONZE ROLLERS', p);
      const bx = 110;
      const by = 92;
      viewsBody += `
        <rect x="${bx - 35}" y="${by}" width="255" height="40" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.5" stroke-dasharray="6 3"/>
        <text x="${bx + 90}" y="${by + 24}" font-size="9" fill="${p.inkMuted}">REAR CHASSIS RAIL (±450 MM)</text>
        <rect x="${bx}" y="${by + 40}" width="186" height="110" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <!-- Twin bronze cross-rollers -->
        <circle cx="${bx + 68}" cy="${by + 68}" r="14" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.7"/>
        <circle cx="${bx + 68}" cy="${by + 68}" r="5.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.4"/>
        <circle cx="${bx + 118}" cy="${by + 122}" r="14" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.7"/>
        <circle cx="${bx + 118}" cy="${by + 122}" r="5.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.4"/>
        <!-- Upturned slipper leaf tail sliding between rollers -->
        <path d="M ${bx + 235},${by + 116} L ${bx + 100},${by + 102} Q ${bx + 62},${by + 98} ${bx + 36},${by + 74}"
              fill="none" stroke="${p.ink}" stroke-width="7.5" stroke-linecap="round"/>
        ${svgDimH(bx, bx + 186, by + 150, by + 150, by + 174, `BOX ${fmt(140, unit)}`, p)}
        ${svgDimV(by + 40, by + 150, bx, bx, bx - 28, fmt(82, unit), p)}
        ${svgLeader(bx + 68, by + 68, bx + 20, by + 24, bx - 10, 'Ø22 BRONZE ROLLER', p)}
      `;

      viewsBody += svgViewLabel(495, 46, 'END CHANNEL SECTION (66 MM ID FOR 60 MM LEAF)', p);
      const ex = 585;
      const ey = 104;
      viewsBody += `
        <rect x="${ex}" y="${ey}" width="8" height="120" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.6"/>
        <rect x="${ex + 76}" y="${ey}" width="8" height="120" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.6"/>
        <rect x="${ex}" y="${ey}" width="84" height="8" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.6"/>
        <rect x="${ex + 12}" y="${ey + 24}" width="60" height="22" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.5"/>
        ${svgDimH(ex + 8, ex + 76, ey + 120, ey + 120, ey + 144, `${fmt(66, unit)} ID (${fmt(60, unit)} LEAF)`, p)}
      `;
      break;
    }

    case 'anti-tramp-brackets': {
      viewsBody += svgViewLabel(42, 46, 'SIDE ASSEMBLY — 20½" ANTI-TRAMP BAR (TR1 / TR2)', p);
      const lx = 115;
      const rx = 770;
      const cy = 170;
      viewsBody += `
        <line x1="${lx - 30}" y1="${cy}" x2="${rx + 30}" y2="${cy}" stroke="${p.center}" stroke-width="0.9" stroke-dasharray="10 3 2 3"/>
        <rect x="${lx + 52}" y="${cy - 12}" width="${rx - lx - 104}" height="24" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <circle cx="${lx}" cy="${cy}" r="18" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <circle cx="${lx}" cy="${cy}" r="7.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${rx}" cy="${cy}" r="18" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <circle cx="${rx}" cy="${cy}" r="7.5" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        ${svgCenterCross(lx, cy, 24, p)}
        ${svgCenterCross(rx, cy, 24, p)}
        ${svgDimH(lx, rx, cy - 18, cy - 18, cy - 48, `PIN-TO-PIN ${fmt(520, unit)} (20½")`, p)}
        ${svgLeader(442, cy - 12, 470, cy - 64, 515, `Ø${fmt(25.4, unit)} × ${fmt(2.64, unit)} CDS E355`, p)}
        ${svgLeader(lx, cy - 14, lx + 26, cy - 64, lx + 65, '1/2" UNF ROSE + CHASSIS CLEVIS', p)}
      `;
      break;
    }

    case 'leaf-hanger-shackle': {
      viewsBody += svgViewLabel(42, 46, 'SIDE VIEW — REAR SWINGING SHACKLE (80 MM PIN PITCH)', p);
      const sx = 175;
      const sy = 96;
      viewsBody += `
        <rect x="${sx - 35}" y="${sy}" width="110" height="36" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.5" stroke-dasharray="6 3"/>
        <rect x="${sx - 18}" y="${sy + 26}" width="36" height="128" rx="16" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <circle cx="${sx}" cy="${sy + 44}" r="7" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.6"/>
        <circle cx="${sx}" cy="${sy + 136}" r="7" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.6"/>
        ${svgCenterCross(sx, sy + 44, 15, p)}
        ${svgCenterCross(sx, sy + 136, 15, p)}
        ${svgDimV(sy + 44, sy + 136, sx - 18, sx - 18, sx - 44, `PITCH ${fmt(80, unit)}`, p)}
        ${svgLeader(sx + 18, sy + 90, sx + 58, sy + 72, sx + 96, '2× 5.0 MM SHACKLE PLATES', p)}
      `;

      viewsBody += svgViewLabel(495, 46, 'AXLE U-BOLT PLATE & INCLINED SHOCK PIN STUD', p);
      const ux = 565;
      const uy = 112;
      viewsBody += `
        <rect x="${ux}" y="${uy}" width="175" height="96" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        <circle cx="${ux + 28}" cy="${uy + 20}" r="6" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${ux + 147}" cy="${uy + 20}" r="6" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${ux + 28}" cy="${uy + 76}" r="6" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${ux + 147}" cy="${uy + 76}" r="6" fill="${p.bg}" stroke="${p.ink}" stroke-width="1.5"/>
        <circle cx="${ux + 87}" cy="${uy + 48}" r="5.5" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.4"/>
        <rect x="${ux + 175}" y="${uy + 36}" width="32" height="24" fill="${p.fillAccent}" stroke="${p.ink}" stroke-width="1.6"/>
        ${svgDimH(ux, ux + 175, uy, uy, uy - 20, `${fmt(134, unit)} × ${fmt(8, unit)} PLATE`, p)}
        ${svgLeader(ux + 191, uy + 36, ux + 218, uy + 14, ux + 245, 'M12 SHOCK STUD', p)}
      `;
      break;
    }

    default: {
      // Generically accurate orthographic U-channel / L-bracket / flat plate projection
      const gp = drawing.genericParams ?? {
        lengthMm: 165,
        widthMm: 148,
        heightMm: 56,
        thicknessMm: 3.0,
        flangesMm: [50, 56, 50],
        bendAngles: [90, 90],
      };
      const isL = gp.flangesMm.length === 2;
      const isFlat = gp.flangesMm.length <= 1;
      viewsBody += svgViewLabel(42, 46, 'PROFILE / SECTION VIEW', p);
      const ox = 140;
      const oy = 110;
      if (isFlat) {
        viewsBody += `
          <rect x="${ox}" y="${oy}" width="210" height="135" rx="8" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
          ${svgDimH(ox, ox + 210, oy, oy, oy - 20, fmt(gp.lengthMm, unit), p)}
          ${svgDimV(oy, oy + 135, ox, ox, ox - 28, fmt(gp.widthMm, unit), p)}
        `;
      } else if (isL) {
        viewsBody += `
          <polyline points="${ox},${oy} ${ox},${oy + 140} ${ox + 160},${oy + 140}" fill="none" stroke="${p.ink}" stroke-width="4.5" stroke-linejoin="round"/>
          ${svgDimV(oy, oy + 140, ox, ox, ox - 28, fmt(gp.flangesMm[1] ?? 64, unit), p)}
          ${svgDimH(ox, ox + 160, oy + 140, oy + 140, oy + 166, fmt(gp.flangesMm[0] ?? 28, unit), p)}
        `;
      } else {
        viewsBody += `
          <polyline points="${ox},${oy + 120} ${ox},${oy} ${ox + 128},${oy} ${ox + 128},${oy + 120}" fill="none" stroke="${p.ink}" stroke-width="4.5" stroke-linejoin="round"/>
          ${svgDimH(ox, ox + 128, oy, oy, oy - 20, fmt(gp.flangesMm[1] ?? 56, unit), p)}
          ${svgDimV(oy, oy + 120, ox, ox, ox - 28, fmt(gp.flangesMm[0] ?? 50, unit), p)}
        `;
      }

      viewsBody += svgViewLabel(495, 46, 'ELEVATION & LENGTH VIEW', p);
      viewsBody += `
        <rect x="520" y="110" width="290" height="118" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.8"/>
        ${svgDimH(520, 810, 110, 110, 88, `LENGTH ${fmt(gp.lengthMm, unit)}`, p)}
        ${svgDimV(110, 228, 810, 810, 838, `${fmt(gp.thicknessMm, unit)} THK`, p)}
      `;

      viewsBody += svgViewLabel(42, 336, 'FLAT BLANK & BEND LINES', p);
      viewsBody += `
        <rect x="85" y="372" width="320" height="125" fill="${p.fillLight}" stroke="${p.ink}" stroke-width="1.7"/>
        ${
          gp.bendAngles.length > 0
            ? gp.bendAngles
                .map((_, bIdx) => {
                  const bx = 85 + ((bIdx + 1) / (gp.bendAngles.length + 1)) * 320;
                  return `<line x1="${bx.toFixed(1)}" y1="372" x2="${bx.toFixed(1)}" y2="497" stroke="${p.bend}" stroke-width="1.2" stroke-dasharray="6 3"/>`;
                })
                .join('')
            : ''
        }
        ${svgDimH(85, 405, 497, 497, 520, `BLANK ${fmt(gp.lengthMm, unit)} × ${fmt(gp.widthMm, unit)}`, p)}
      `;
      break;
    }
  }

  // Engineering Title Block (Bottom Right quadrant: x=505..940, y=418..602)
  const tbX = 505;
  const tbY = 418;
  const tbW = 435;
  const tbH = 184;

  const titleBlock = `
    <g>
      <rect x="${tbX}" y="${tbY}" width="${tbW}" height="${tbH}" fill="${p.titleBg}" stroke="${p.border}" stroke-width="1.6"/>
      <line x1="${tbX}" y1="${tbY + 38}" x2="${tbX + tbW}" y2="${tbY + 38}" stroke="${p.border}" stroke-width="1"/>
      <line x1="${tbX}" y1="${tbY + 84}" x2="${tbX + tbW}" y2="${tbY + 84}" stroke="${p.border}" stroke-width="1"/>
      <line x1="${tbX}" y1="${tbY + 132}" x2="${tbX + tbW}" y2="${tbY + 132}" stroke="${p.border}" stroke-width="1"/>
      <line x1="${tbX + 275}" y1="${tbY + 84}" x2="${tbX + 275}" y2="${tbY + tbH}" stroke="${p.border}" stroke-width="1"/>

      <text x="${tbX + 12}" y="${tbY + 15}" font-size="9" fill="${p.inkMuted}">PART NUMBER · MANUAL REFERENCE</text>
      <text x="${tbX + 12}" y="${tbY + 30}" font-size="11.5" font-weight="700" fill="${p.dim}">${esc(drawing.partNumber)}  —  ${esc(drawing.manualRef)}</text>

      <text x="${tbX + 12}" y="${tbY + 53}" font-size="9" fill="${p.inkMuted}">COMPONENT TITLE</text>
      <text x="${tbX + 12}" y="${tbY + 71}" font-size="12.5" font-weight="700" fill="${p.ink}">${esc(drawing.title.slice(0, 52))}</text>

      <text x="${tbX + 12}" y="${tbY + 99}" font-size="9" fill="${p.inkMuted}">MATERIAL &amp; GAUGE SPECIFICATION</text>
      <text x="${tbX + 12}" y="${tbY + 116}" font-size="10.5" font-weight="600" fill="${p.ink}">${esc(drawing.material.slice(0, 40))}</text>

      <text x="${tbX + 286}" y="${tbY + 99}" font-size="9" fill="${p.inkMuted}">QTY / VEHICLE</text>
      <text x="${tbX + 286}" y="${tbY + 116}" font-size="10.5" font-weight="600" fill="${p.ink}">${esc(drawing.qtyPerCar.slice(0, 22))}</text>

      <text x="${tbX + 12}" y="${tbY + 147}" font-size="9" fill="${p.inkMuted}">GENERAL TOLERANCES</text>
      <text x="${tbX + 12}" y="${tbY + 164}" font-size="9.5" fill="${p.ink}">${esc(drawing.toleranceNote.slice(0, 42))}</text>

      <text x="${tbX + 286}" y="${tbY + 147}" font-size="9" fill="${p.inkMuted}">UNITS · PROJECTION</text>
      <text x="${tbX + 286}" y="${tbY + 164}" font-size="10.5" font-weight="700" fill="${p.ink}">${unit === 'in' ? 'INCHES' : 'MILLIMETERS'} · ISO-E</text>
    </g>
  `;

  // Technical drafting border & subtle micro-grid
  const gridLines: string[] = [];
  for (let gx = 40; gx < W - 20; gx += 20) {
    const isMaj = gx % 100 === 0;
    gridLines.push(
      `<line x1="${gx}" y1="20" x2="${gx}" y2="${H - 20}" stroke="${isMaj ? p.gridMajor : p.gridMinor}" stroke-width="0.7"/>`
    );
  }
  for (let gy = 20; gy < H - 20; gy += 20) {
    const isMaj = gy % 100 === 0;
    gridLines.push(
      `<line x1="20" y1="${gy}" x2="${W - 20}" y2="${gy}" stroke="${isMaj ? p.gridMajor : p.gridMinor}" stroke-width="0.7"/>`
    );
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" style="font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; background:${p.bg}; width:100%; height:auto;">
    <rect x="0" y="0" width="${W}" height="${H}" fill="${p.bg}"/>
    ${gridLines.join('\n')}
    <!-- Outer Drawing Border -->
    <rect x="14" y="14" width="${W - 28}" height="${H - 28}" fill="none" stroke="${p.border}" stroke-width="1.8"/>
    <rect x="20" y="20" width="${W - 40}" height="${H - 40}" fill="none" stroke="${p.border}" stroke-width="0.8"/>
    <!-- Zone Labels -->
    ${['1', '2', '3', '4', '5', '6']
      .map(
        (n, i) =>
          `<text x="${95 + i * 150}" y="19" text-anchor="middle" font-size="8" fill="${p.inkMuted}">${n}</text>`
      )
      .join('')}
    ${['A', 'B', 'C', 'D']
      .map(
        (l, i) =>
          `<text x="17" y="${95 + i * 145}" text-anchor="middle" font-size="8" fill="${p.inkMuted}">${l}</text>`
      )
      .join('')}
    ${viewsBody}
    ${titleBlock}
  </svg>`;
}
