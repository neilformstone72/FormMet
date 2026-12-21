import { UnitSystem, WorkspaceTab } from '../types/engineering';
import { VerifiedEquationItem } from './equationsCatalog';

export type CleverCategoryId =
  | 'sheet-forming'
  | 'tube-exhaust'
  | 'machining-layout'
  | 'welding-fixtures'
  | 'chassis-alignment';

export type CleverCalculatorId =
  | 'kerf-bend'
  | 'bump-form'
  | 'paper-wrap'
  | 'thermal-fit'
  | 'caster-toe'
  | 'diagonal-square';

export interface CleverTechniqueItem {
  id: string;
  title: string;
  category: CleverCategoryId;
  replacesMachine: string;
  commonTools: string[];
  summary: string;
  steps: string[];
  proTips: string[];
  safetyNote: string;
  typicalAccuracy: string;
  calculatorId?: CleverCalculatorId;
  relatedTab?: WorkspaceTab;
  relatedTabLabel?: string;
}

export const CLEVER_CATEGORY_META: Record<
  CleverCategoryId,
  { label: string; shortLabel: string; description: string }
> = {
  'sheet-forming': {
    label: 'Sheet Metal Forming',
    shortLabel: 'Sheet Metal',
    description: 'Bending, curving, shrinking, and stiffening sheet/plate without heavy brakes or rolls.',
  },
  'tube-exhaust': {
    label: 'Tube, Cage & Exhaust',
    shortLabel: 'Tube & Exhaust',
    description: 'Indexing, bending, phasing, and coping tube accurately with hand tools and saws.',
  },
  'machining-layout': {
    label: 'Machining, Holes & Layout',
    shortLabel: 'Machining & Layout',
    description: 'Press-fit assembly, lapping, pattern transfer, and concentric sizing without a machine shop.',
  },
  'welding-fixtures': {
    label: 'Welding, Distortion & Jigs',
    shortLabel: 'Welding & Jigs',
    description: 'Backing bars, distortion control, exhaust purging, and repeatable fixture boards.',
  },
  'chassis-alignment': {
    label: 'Chassis & Alignment',
    shortLabel: 'Chassis & Align',
    description: 'Pro-grade alignment, frame squaring, datum projection, and floor leveling with basic tools.',
  },
};

export const CLEVER_TECHNIQUES_CATALOG: CleverTechniqueItem[] = [
  {
    id: 'kerf-bend-plate',
    title: 'Kerf-Bending / Stitch-Slotting Heavy Plate',
    category: 'sheet-forming',
    replacesMachine: 'Hydraulic Press Brake (20–50 Ton)',
    commonTools: [
      'Angle grinder with 1.0–1.6 mm slitting disc (or plasma/jigsaw)',
      'Steel straightedge & scribe',
      'Bench vise / G-clamps & lever bar',
      'MIG or TIG welder for stitch weld-back',
    ],
    summary:
      'Cut intermittent slots directly along the bend centerline leaving small intact metal bridges so thick 3–6 mm steel plate folds accurately by hand along a crisp hinge line.',
    steps: [
      'Calculate the exact bend-line position (accounting for K-factor bend allowance) and scribe it cleanly across the plate.',
      'Lay out alternating cut slots and uncut bridges along the scribed line (keep bridge width ≥ 1.0× plate thickness so tabs fold rather than tear).',
      'Clamp a straightedge along the line and cut the slots completely through the plate, stopping cleanly at each bridge.',
      'Clamp one flange to the bench edge and fold the plate to the target angle using a digital angle cube.',
      'Check squareness, tack both ends first, then fully weld-fill the kerf slots from the outside (and inside if accessible) using alternating stitches to control pull.',
    ],
    proTips: [
      'Leaving 20–30% intact bridge length reduces plastic bending torque by 70–80% while keeping the two halves self-aligned.',
      'For an extra-crisp outside corner on thick plate, bevel the outer edge of the slots slightly before folding so the weld achieves 100% root penetration.',
    ],
    safetyNote:
      'Always wear a full face shield with thin slitting discs. Never rely on un-welded or partial-penetration kerf bends for primary suspension mounts, steering arms, or safety-critical load paths.',
    typicalAccuracy: '±0.5° angle, ±0.5 mm leg position',
    calculatorId: 'kerf-bend',
    relatedTab: 'sheet',
    relatedTabLabel: 'Sheet Bending',
  },
  {
    id: 'angle-iron-vise-folder',
    title: 'Twin Angle-Iron & Bar-Clamp Bench Folder',
    category: 'sheet-forming',
    replacesMachine: 'Box & Pan Finger Brake',
    commonTools: [
      '2× heavy 50×50×6 mm structural steel angle irons',
      '2× heavy-duty G-clamps or bench vise',
      'Dead-blow mallet & hardwood forming block',
    ],
    summary:
      'Sandwich thin sheet (0.8–2.0 mm steel or up to 3.0 mm 5052 aluminium) between two rigid lengths of angle iron to form clean, straight long flanges without oil-canning.',
    steps: [
      'Dress the folding edge of the top angle iron with a file to match the alloy minimum inside bend radius (e.g., 1.5–2.0×T for 5052 aluminium, 1.0×T for mild steel).',
      'Clamp the sheet tightly between the two angle irons with the scribed bend tangent aligned to the radiused edge.',
      'Use a third length of angle iron or hardwood block pressed across the entire protruding flange to lift the fold evenly from end to end.',
      'Work progressively from center outward in 15° increments rather than hammering one corner to 90° immediately.',
      'Finish the heel crisply by tapping along the bend line through a hardwood strip with a dead-blow mallet.',
    ],
    proTips: [
      'Cut notches into the upper clamping angle to create DIY "fingers" for folding the final sides of a four-sided box or tray.',
      'Bolt two alignment pins through the ends of the angle irons so they never shift under hammer blows.',
    ],
    safetyNote:
      'Keep clamping force high—if the sheet slips mid-bend, the radius drifts and creates a tapered flange.',
    typicalAccuracy: '±1.0° angle, ±0.8 mm flange width',
    relatedTab: 'sheet',
    relatedTabLabel: 'Sheet Bending',
  },
  {
    id: 'bump-forming-radii',
    title: 'Bump-Forming (Step-Bending) Large Radii',
    category: 'sheet-forming',
    replacesMachine: 'Powered 3-Roll Plate Slip Rolls',
    commonTools: [
      'Basic press brake or hydraulic shop-press brake attachment',
      'Fine marker & steel scale',
      'Cardboard or 1:1 printed radius check template',
    ],
    summary:
      'Approximate any smooth circular arc—wheel tubs, intake plenums, or tank ends—by making a calculated series of small, evenly spaced shallow hits.',
    steps: [
      'Compute the neutral flat arc length, number of hits, hit pitch, and angle per hit using the Bump-Forming Calculator.',
      'Scribe the start tangent, end tangent, and every hit center line across the flat blank.',
      'Set the press ram stop conservatively for the first hit, bend every line from one end to the other, and compare against a cardboard radius template.',
      'Adjust the ram stop slightly deeper if under-curved and repeat a uniform second pass across all marks until the template seats flush.',
    ],
    proTips: [
      'Keep the flat mark pitch ≤ half the V-die opening width so the previous facet does not drop into the die opening and distort.',
      'Keeping outside sagitta deviation below 0.25 mm produces a curve that looks smoothly rolled to the naked eye.',
    ],
    safetyNote:
      'Support long overhanging panels during each hit so the part weight does not kink the sheet across the V-die shoulder.',
    typicalAccuracy: '±0.2–0.5 mm radial contour',
    calculatorId: 'bump-form',
    relatedTab: 'rolling',
    relatedTabLabel: 'Metal Rolling',
  },
  {
    id: 'sandbag-hardwood-buck',
    title: 'Shotbag, Hardwood Buck & Tear-Drop Mallet Forming',
    category: 'sheet-forming',
    replacesMachine: 'English Wheel / Power Hammer',
    commonTools: [
      'Leather shotbag (filled with lead shot or dry play sand)',
      'Hickory bossing mallet (domed face)',
      'Flat body hammer & dolly (for planishing)',
      'MDF or hardwood station buck template',
    ],
    summary:
      'Form compound double-curved panels (trans tunnels, headlight buckets, blister flares) by stretching the interior on a yielding bag and planishing smooth over a steel dolly.',
    steps: [
      'Build a quick cardboard or MDF contour gauge of the target cross-section in two axes.',
      'Strike the center region of the blank on the shotbag using overlapping concentric rings—the bag gives locally to stretch the metal smoothly.',
      'Frequently offer the panel up to the station buck to see high and low spots before over-stretching.',
      'Once rough crown is reached, switch to a smooth steel dolly held behind the panel and lightly tap with a flat planishing hammer (hammer-on-dolly) to erase mallet marks.',
    ],
    proTips: [
      'Use 1050/3003-O dead-soft aluminium or 1.0 mm CR4/DC01 deep-draw mild steel—6061-T6 cracks quickly unless annealed with an oxy-acetylene soot coat.',
      'Draw a 25 mm grid on the panel in Sharpie so you can visually track strike overlap and crown symmetry.',
    ],
    safetyNote:
      'Wear ear protection—planishing steel panels on a dolly easily exceeds 100 dB.',
    typicalAccuracy: '±1.0 mm compound contour',
    relatedTab: 'panel-forming',
    relatedTabLabel: 'Panel Forming',
  },
  {
    id: 'hammerform-tucking-fork',
    title: 'MDF/Hardwood Hammerform + Shrinking Tucking Fork',
    category: 'sheet-forming',
    replacesMachine: 'Mechanical Shrinker/Stretcher & Hydraulic Stamping Press',
    commonTools: [
      '18–25 mm MDF, birch ply, or mild steel form block',
      'Tucking fork (2 short bars welded parallel with a 4–6 mm gap)',
      'Body hammer & steel bench edge',
      'Clamps or locator dowels',
    ],
    summary:
      'Fold tight curved flanges around convex edges (bulkhead stiffeners, aero endplates, rib flanges) without a mechanical shrinker by deliberately creating neat tucks and collapsing them flat.',
    steps: [
      'Cut two matching wooden/MDF form plates with the exact inside radius dressed onto the forming edge.',
      'Sandwich the sheet blank between the form blocks with alignment bolts through lightening holes or clamping ears.',
      'Fold the flange down slightly (~20–30°) until waves naturally want to bunch up along the convex edge.',
      'Twist neat, controlled pleats (tucks) with the tucking fork, then hammer each pleat down from the heel toward the outer edge against the steel/hardwood form to compress and thicken the metal.',
    ],
    proTips: [
      'Never hammer straight down on the top of a tall wrinkle—trap the edges of the tuck and work progressively from the bend root outward so it thickens instead of folding over into a cold shut.',
      'For aluminium, soap-mark and anneal if the flange work-hardens before reaching 90°.',
    ],
    safetyNote:
      'Deburr sheet edges completely before hand-guiding near a tucking fork to avoid deep lacerations.',
    typicalAccuracy: '±0.5 mm flange contour',
    relatedTab: 'shrink-stretch',
    relatedTabLabel: 'Shrink & Stretch',
  },
  {
    id: 'socket-bolt-dimple-flare',
    title: 'Socket + High-Tensile Bolt + Thrust Washer Dimple Flare',
    category: 'sheet-forming',
    replacesMachine: 'Hydraulic Punch Press & Shop Press',
    commonTools: [
      'M12–M16 Grade 10.9/12.9 bolt & flange nut (lubed with EP grease/moly)',
      'Hardened thrust washers',
      'Impact sockets or flared tube reducer dies',
      'Step drill or hole saw',
    ],
    summary:
      'Pull rigid structural stiffening dimples or clean flared holes into sheet gussets and bulkhead panels right on the car using draw-bolt mechanical advantage.',
    steps: [
      'Drill and thoroughly deburr the pilot hole—any burr or nick at the hole perimeter becomes a tear-initiation crack during flaring.',
      'Grease the bolt threads and thrust washer face heavily with moly/EP grease to cut friction losses in half.',
      'Stack the chamfered male socket/die on one side and a larger female receiver socket on the opposite side centered on the hole.',
      'Draw the bolt up smoothly with a ratchet or impact wrench until the flare seats against the receiver shoulder.',
    ],
    proTips: [
      'Polish the pilot hole edge with 320-grit emery cloth wrapped around a dowel—this alone doubles safe hoop elongation in 5052/6061 aluminium.',
      'Keep bolt center-to-edge clearance ≥ 1.5× finished flare diameter to prevent buckling the panel edge.',
    ],
    safetyNote:
      'Never use low-grade (4.6) all-thread rod; tensile snap under load can eject washers violently. Use Grade 10.9/12.9 hardware and keep clear of the bolt axis.',
    typicalAccuracy: '±0.3 mm concentric flare',
    relatedTab: 'panel-forming',
    relatedTabLabel: 'Panel Forming',
  },
  {
    id: 'paper-wrap-indexing',
    title: 'Paper-Wrap Circumference Indexing Strip (1:1 Print)',
    category: 'tube-exhaust',
    replacesMachine: 'Rotary Indexing Head / CNC Tube Laser',
    commonTools: [
      'Standard desktop printer (100% scale) or paper strip + steel ruler',
      'Masking tape & fine-tip permanent marker',
      'Automatic centre punch',
    ],
    summary:
      'Divide any pipe, driveshaft, pulley, or tube into exact angular segments (4, 6, 8, 12, 36 divisions) by wrapping a strip cut to π·(D + t_paper) around the OD.',
    steps: [
      'Measure the exact tube outer diameter D with vernier calipers and enter D and desired division count N in the Paper-Wrap Calculator.',
      'Print the 1:1 Indexing Strip PDF at 100% scale (verify the 100.0 mm check bar with calipers) or lay out the exact pitch ticks on a strip of thin card.',
      'Wrap the strip tightly around the tube until the 0° line meets the N-th mark seamlessly on the overlap tab, and secure with tape.',
      'Transfer every tick mark onto the tube with a scribe or centre punch, then use a length of straight angle iron seated along the tube to project longitudinal axial lines.',
    ],
    proTips: [
      'Accounting for paper thickness (0.10 mm for 80 gsm paper adds 0.31 mm to circumference!) eliminates cumulative wrap gap error.',
      'Double-check opposite punch marks with calipers using the exact chord formula c = D·sin(π/N) shown in the calculator.',
    ],
    safetyNote:
      'Verify printer scaling with calipers on the printed 100.0 mm bar before marking expensive stainless or titanium tubing.',
    typicalAccuracy: '±0.2° angular indexing',
    calculatorId: 'paper-wrap',
    relatedTab: 'joint',
    relatedTabLabel: 'Joint Profiling',
  },
  {
    id: 'sand-pack-tube-bending',
    title: 'Kiln-Dried Sand Packing + Form Block Tube Bending',
    category: 'tube-exhaust',
    replacesMachine: 'Hydraulic Mandrel Rotary-Draw Bender',
    commonTools: [
      '100% dry kiln-dried silica sand (oven-baked to remove moisture)',
      'Hardwood tapered end plugs & rubber mallet',
      'MDF/steel radius form block clamped to bench',
      'Propane/oxy-fuel torch (for annealed copper/brass/steel if needed)',
    ],
    summary:
      'Prevent thin-wall tubing from collapsing or kinking during tight bends by packing it rock-solid with bone-dry incompressible sand to act as a granular internal mandrel.',
    steps: [
      'Drive a tight hardwood plug into one end of the tube and bake the sand in an oven (or pan) at 120 °C until completely moisture-free.',
      'Fill the tube in small increments while vibrating/tapping the outside wall continuously with a wooden mallet until the sand level refuses to settle further.',
      'Drive the second hardwood plug in tightly to pre-compress the sand column—if you hear any rattle when shaking the tube, it is not packed tight enough.',
      'Pull the tube smoothly around a grooved radius form block (apply heat ONLY if required by alloy, keeping heat strictly away from wood plugs).',
    ],
    proTips: [
      'A random-orbit sander (without sandpaper) pressed against the outside of the tube vibrates sand into near-solid density in 30 seconds.',
      'Works remarkably well for custom intake plumbing, copper oil/water hardlines, and tight-radius decorative rails.',
    ],
    safetyNote:
      'CRITICAL: Any trapped moisture turns instantly to high-pressure steam when heated and can launch end plugs like projectiles! Never weld-cap both ends—use vented wood plugs and 100% bone-dry sand.',
    typicalAccuracy: '±1.5° bend, <8% ovality',
    relatedTab: 'tube',
    relatedTabLabel: 'Tube Bending',
  },
  {
    id: 'pie-cut-exhaust-elbows',
    title: 'Mitered Pie-Cut Exhaust & Charge-Pipe Elbows',
    category: 'tube-exhaust',
    replacesMachine: 'Mandrel Tube Bender + Full Die Set',
    commonTools: [
      'Portable bandsaw on bench stand (or abrasive chop saw)',
      'Digital angle cube',
      'Stop-block clamping jig & deburring tool',
      'TIG welder',
    ],
    summary:
      'Build tight-radius 1.0D–1.5D stainless, titanium, or aluminium elbows in any diameter using straight tubing sliced at repeating half-angles (e.g., 4.5° or 7.5°) and flipped 180° per cut.',
    steps: [
      'Set the saw miter fence to α/2 (e.g., 7.5° for 15° slices, giving 6 slices for a smooth 90° bend) and verify on scrap with a digital angle cube.',
      'Index a longitudinal reference line along the straight tube using a piece of angle iron so alternating 180° flips stay dead-planar.',
      'Cut each slice against a repeatable length stop, rotating the tube exactly 180° between consecutive cuts.',
      'De-burr inside and outside cleanly, wipe with acetone, and tack-assemble on a flat plate—rotating any joint lets you create compound 3D sweeps.',
    ],
    proTips: [
      'Use FormMetal’s Tube Bending → Pie-Cut mode to get exact intrados/extrados lengths, saw kerf consumption, and clocking offsets.',
      'Keep slices under 15° each for smooth exhaust flow and minimal elliptical step at straight-to-pie transitions.',
    ],
    safetyNote:
      'Use a dedicated stainless-only blade and deburr tool on 304/321 stainless and titanium to avoid carbon-steel contamination and weld porosity.',
    typicalAccuracy: '±0.5° sweep, exact custom CLR',
    relatedTab: 'tube',
    relatedTabLabel: 'Tube Bending',
  },
  {
    id: 'angle-iron-tube-phasing',
    title: 'Magnetic Angle Cube + Bench V-Block 3D Tube Phasing',
    category: 'tube-exhaust',
    replacesMachine: 'CNC Bend-Plane Indexing Protractor',
    commonTools: [
      'Magnetic digital angle cube (0.1° resolution)',
      'Straight piece of steel angle iron (V-block)',
      'Hose clamp + flat steel tab (for non-magnetic stainless/alloy)',
    ],
    summary:
      'Clock multi-plane rollcage hoops, exhaust runners, and chassis tubes to exact compound rotation angles between bends without an expensive indexing chuck.',
    steps: [
      'Zero the digital angle cube directly on the bender die table or straight leg before removing the tube from Bend #1.',
      'For non-magnetic aluminium or stainless tubing, strap a small flat mild-steel strip to the straight section with a worm-drive hose clamp to hold the cube.',
      'Advance the tube to the Bend #2 Start-of-Bend mark and roll the tube until the digital cube reads the exact required plane rotation angle.',
      'Lock the clamp block and re-verify the readout before pulling the bend—clamp tightening can roll the tube by 1–2°.',
    ],
    proTips: [
      'Always zero the cube in the same plane and orientation (facing the operator) so axis sign errors cannot flip a left-hand bend into a right-hand mirror.',
    ],
    safetyNote:
      'Remove the digital angle cube before applying heavy hydraulic pull in case the tube shifts or snaps back.',
    typicalAccuracy: '±0.2° bend plane phasing',
    relatedTab: 'tube',
    relatedTabLabel: 'Tube Bending',
  },
  {
    id: 'wrap-template-hand-notching',
    title: '1:1 Wrap Template + Angle Grinder / Hole-Saw Tube Coping',
    category: 'tube-exhaust',
    replacesMachine: 'Vertical Milling Machine & Indexing Rotary Table',
    commonTools: [
      'FormMetal 1:1 Joint Profiling PDF wrap template',
      'Angle grinder with 1 mm slitting disc + 40-grit flap disc (or drill-press hole saw)',
      'Fine permanent marker & half-round file',
    ],
    summary:
      'Achieve zero-gap TIG-ready fishmouth saddles on compound-angle rollcage and spaceframe intersections using a printed paper wrap instead of a milling machine.',
    steps: [
      'Generate and print the exact 1:1 Joint Profile wrap template in FormMetal (verify the 100.0 mm scale check bar).',
      'Wrap the template tightly around the branch tube aligned to the clocking datum line and trace the saddle contour with a fine marker or centre punch.',
      'Rough-cut 2 mm proud of the line with a slitting disc (or hole saw if angle ≥ 45°), then dress right up to the inner wall contour with a flap disc or carbide burr.',
      'Test-fit on the main tube and back-bevel the internal wall thickness where steep acute angles cause inner-wall interference.',
    ],
    proTips: [
      'Keep the sharp feather-edge tips intact during grinding, then blunt only the last 0.5 mm tip radius so it does not melt back during TIG tacking.',
    ],
    safetyNote:
      'Clamp short tubes securely in a vise—never hold a short brace by hand while grinding or hole-sawing.',
    typicalAccuracy: '±0.3 mm saddle fitment',
    relatedTab: 'joint',
    relatedTabLabel: 'Joint Profiling',
  },
  {
    id: 'thermal-shrink-fit',
    title: 'Domestic Freezer + Workshop Oven Thermal Shrink-Fit',
    category: 'machining-layout',
    replacesMachine: '20-Ton Hydraulic Arbor Press',
    commonTools: [
      'Domestic freezer (-18 °C) or dry ice (-78.5 °C)',
      'Dedicated workshop toaster oven / hot plate / induction heater',
      'IR thermometer or Tempilstik crayon',
      'Welding gloves & brass alignment drift',
    ],
    summary:
      'Drop wheel bearings, valve guides, cylinder liners, and ring gears cleanly into interference-fit bores with zero scoring or galling by exploiting differential thermal expansion.',
    steps: [
      'Measure the exact bore ID and shaft/bearing OD with micrometers to determine the real diametral interference δ.',
      'Run the Thermal Shrink-Fit Calculator to confirm you will achieve ≥ 25–40 µm net slip clearance without exceeding alloy temper or bearing stabilization limits.',
      'Chill the inner part in a sealed zip-lock bag in the freezer for 2+ hours (bag prevents frost condensation) while evenly heating the outer housing to the target temperature.',
      'Verify housing temperature with an IR thermometer (on matte/taped spot—shiny aluminium reads falsely low!), then drop the cold part straight in on the first attempt and seat squarely against the shoulder.',
    ],
    proTips: [
      'Aluminium housings expand twice as fast as steel (23.1 vs 11.7 µm/m·K), so even a gentle 100 °C heat on an alloy upright opens a 75 mm bearing bore by 0.14 mm!',
      'Have a brass drift and hammer staged within arm’s reach in case the part grabs 1 mm shy of the shoulder as temperatures equalize.',
    ],
    safetyNote:
      'NEVER heat standard rolling-element bearings above 120 °C (SKF limit) or 6061/7075-T6 aluminium above 150 °C. Always use a dedicated workshop oven—never a food oven.',
    typicalAccuracy: 'Zero-score concentric seating',
    calculatorId: 'thermal-fit',
  },
  {
    id: 'drill-press-file-lathe',
    title: 'Drill-Press / Cordless-Drill "Poor Man’s Lathe"',
    category: 'machining-layout',
    replacesMachine: 'Benchtop Metal Lathe',
    commonTools: [
      'Pillar drill press (or clamped cordless drill)',
      'Fine mill file, hacksaw blade, & strips of 120–600 grit emery cloth',
      'Vernier calipers & cutting oil',
    ],
    summary:
      'Turn down bolt shanks, custom spacer sleeves, brass bushings, dowel tapers, and chamfered pins concentrically to ±0.03 mm using a drill chuck and flat file.',
    steps: [
      'Chuck the round bar, bolt, or bushing stub (mounted on an expandable bolt arbor) with minimum stick-out to prevent runout and whip.',
      'Run at moderate speed (600–1200 RPM) and hold a sharp single-cut mill file flat and steady across the spinning diameter, letting the file cut evenly without rocking.',
      'Stop frequently to measure diameter at top and bottom with calipers so you keep the cylinder parallel rather than tapered.',
      'Finish the final 0.05 mm to exact slip/press dimension using a strip of emery cloth pulled gently around the back side like a shoeshine rag.',
    ],
    proTips: [
      'To turn a hollow spacer bushing concentrically, clamp it tightly onto a threaded bolt with two nuts and washers, then chuck the bolt shank.',
      'Chalk the file teeth when turning aluminium to stop chip pinning and surface galling.',
    ],
    safetyNote:
      'NEVER wrap emery cloth around your fingers or wear loose sleeves/gloves near a spinning chuck—hold the emery strip by its loose fingertips only so it pulls free if caught.',
    typicalAccuracy: '±0.03 mm OD concentricity',
    relatedTab: 'drilling',
    relatedTabLabel: 'Drilling',
  },
  {
    id: 'masking-tape-rubbing-transfer',
    title: 'Masking-Tape Rubbing, Spray-Paint & Transfer-Bolt Pattern Cloning',
    category: 'machining-layout',
    replacesMachine: 'CMM / Optical Comparator / CNC Digitizer',
    commonTools: [
      'Wide masking tape or cardstock + dirty thumb / graphite pencil',
      'Short sacrificial bolt ground to a 60° point on its head/tip',
      'Misting spray paint or layout blue',
    ],
    summary:
      'Lift exact bolt patterns, bellhousing dowels, exhaust flange ports, and irregular mounting profiles directly off an engine block or chassis with sub-millimeter repeatability.',
    steps: [
      'Clean the mating flange face dry and apply overlapping strips of wide masking tape tightly across the entire footprint.',
      'Rub a greasy finger, brass hammer edge, or graphite side of a pencil across every edge and bolt hole—sharp crisp outlines appear immediately.',
      'Alternatively, for blind threaded holes, thread a short headless grub screw ground to a centered point 1 mm proud of each hole, press the blank plate squarely onto the points, and strike once with a mallet to dimple every hole center.',
      'Peel the tape onto card stock or transfer directly onto sheet metal, centre-punch intersections, and verify critical center-to-center spans with calipers.',
    ],
    proTips: [
      'Cross-check diagonal distances between the furthest holes with calipers after transferring—tape can stretch by 0.5% if peeled aggressively.',
    ],
    safetyNote:
      'Remove all homemade pointed transfer studs from the engine block immediately after dimpling so none are left behind.',
    typicalAccuracy: '±0.2–0.4 mm hole position',
    relatedTab: 'brackets',
    relatedTabLabel: 'Brackets & Gussets',
  },
  {
    id: 'concentric-pilot-enlargement',
    title: 'Step-Drill + Sacrificial Pilot-Plug Concentric Hole Enlarging',
    category: 'machining-layout',
    replacesMachine: 'Milling Machine Boring Head / Annular Mag-Drill',
    commonTools: [
      'TiN/Cobalt step drill bit (unibit)',
      'Hole saw + nested inner hole saw (double-saw trick!)',
      'Cutting fluid & deburring tool',
    ],
    summary:
      'Enlarge an already-drilled hole concentrically without the hole saw wandering across the panel by stacking the original-size hole saw inside the new larger hole saw on the same arbor.',
    steps: [
      'Remove the standard pilot drill from a long-thread hole-saw arbor if enlarging an existing hole that is bigger than 6 mm.',
      'Thread the smaller hole saw (matching the existing hole diameter) onto the arbor FIRST, then thread the target larger hole saw behind it so the smaller saw acts as a rigid concentric pilot plug.',
      'For sheet under 3 mm, a multi-flute step drill cuts rounder, chatter-free holes than twist drills which tend to drill triangular lobes in thin metal.',
      'Run slowly with generous cutting oil and back thin sheet with a scrap block of hardwood to eliminate breakout burrs.',
    ],
    proTips: [
      'If two hole saws cannot stack on your arbor, hole-saw the target diameter through a scrap piece of 12 mm plywood, clamp the plywood cleanly over the workpiece aligned to the hole, and use the plywood as a drill bushing guide!',
    ],
    safetyNote:
      'Hole saws in hand drills produce severe wrist-kickback torque when breaking through—always use the auxiliary side handle and brace against a solid stop.',
    typicalAccuracy: '±0.2 mm concentricity',
    relatedTab: 'drilling',
    relatedTabLabel: 'Drilling',
  },
  {
    id: 'float-glass-surface-lapping',
    title: 'Thick Float-Glass + Wet/Dry Abrasive Precision Lapping',
    category: 'machining-layout',
    replacesMachine: 'Surface Grinder / Cast-Iron Surface Plate',
    commonTools: [
      '10–12 mm tempered float glass offcut (or flat granite tile)',
      'Wet/dry silicon-carbide paper (180, 320, 600, 1000 grit)',
      'Spray adhesive or water surface tension + Permanent marker',
    ],
    summary:
      'True warped thermostat housings, carb flanges, intake manifolds, and shim blocks dead-flat to under 0.02 mm using float glass (which is formed molten on liquid tin and naturally optically flat).',
    steps: [
      'Lay the thick float glass on a firm, flat workbench with a thin rubber mat underneath so it cannot rock or flex.',
      'Bond wet/dry abrasive sheet flat to the glass (or wet the glass so capillary water tension holds the paper dead flat) and color the entire mating flange face with Sharpie marker.',
      'Draw the part gently in a figure-8 motion using light, even downward pressure—rotate the part 90° every 10 strokes to avoid directional taper.',
      'Inspect the marker witness marks: high spots go shiny immediately while low spots stay inked. Stop as soon as the final low spot clears.',
    ],
    proTips: [
      'Check flatness periodically with a precision straightedge and 0.04 mm (0.0015") feeler gauge.',
      'Wash thoroughly in hot soapy water after lapping aluminium or engine covers—embedded silicon-carbide grit destroys bearings!',
    ],
    safetyNote:
      'Tape the sharp perimeter edges of glass offcuts with gaffer tape and never place glass over a stray bolt or swarf chip that can crack it under load.',
    typicalAccuracy: '≤ 0.02 mm flatness',
    relatedTab: 'tool-making',
    relatedTabLabel: 'Tool Making',
  },
  {
    id: 'copper-chill-bar-backing',
    title: 'Copper / Heavy Aluminium Chill-Bar Weld Backing',
    category: 'welding-fixtures',
    replacesMachine: 'Pulse-TIG / Automated Seam Backing Rig',
    commonTools: [
      'Flattened copper plumbing pipe or 6–12 mm copper/aluminium flat bar',
      'Locking C-clamps or welding magnets',
    ],
    summary:
      'Clamp a solid bar of copper or thick aluminium behind butt-weld gaps or blow-through holes in thin body steel—molten steel will not fuse to copper, letting you fill holes flush with zero burn-through.',
    steps: [
      'Clean the steel repair zone bright and flatten a section of thick-wall copper pipe (or use solid copper busbar) smooth on the contact face.',
      'Clamp the copper firmly behind the butt seam or rust-hole patch so there is zero air gap.',
      'Weld directly against the copper backing—the copper acts as both a heat sink (drastically reducing panel warpage) and a non-stick mold for the back of the weld puddle.',
      'Unclamp once cool; the weld lifts clean off the copper leaving an almost flat back-bead requiring minimal grinding.',
    ],
    proTips: [
      'Keep a small scrap of copper clamped to a pair of old locking pliers as a dedicated one-handed "hole-plugging spoon" for filling unwanted trim and firewall holes.',
      'Never use copper backing on stainless steel intended for high-temperature structural service if you arc directly onto the copper—copper pickup causes hot cracking in austenitic stainless.',
    ],
    safetyNote:
      'Copper conducts heat rapidly—hold clamping tools with insulated welding gloves, never bare fingers.',
    typicalAccuracy: 'Flush back-bead, ~50% less warp',
    relatedTab: 'welding',
    relatedTabLabel: 'Welding',
  },
  {
    id: 'pre-bow-distortion-control',
    title: 'Pre-Bow / Shim Pre-Setting + Balanced Skip-Stitch Welding',
    category: 'welding-fixtures',
    replacesMachine: 'Hydraulic Straightening Press / Heavy Cast Welding Table',
    commonTools: [
      'Steel feeler shims / welding wire spacers',
      'Rigid box-section strongback beam & G-clamps',
      'Straightedge & feeler gauges',
    ],
    summary:
      'Instead of fighting weld shrinkage afterwards, deliberately clamp a thin shim under the joint so the weld cools flat—and alternate short stitches symmetrically to cancel angular pull.',
    steps: [
      'For a fillet weld on one side of a flange or bracket, preset the joint 1–2° away from the weld side (or shim 0.5–1.0 mm under the center of a long seam clamped to a rigid box-section strongback).',
      'Place heavy tacks at both ends first, then subdivide the seam by tacking the midpoint, then quarter-points.',
      'Weld in short 25–40 mm back-step segments alternating opposite sides of the neutral axis so thermal contraction forces balance each other.',
      'Leave the assembly clamped to the strongback until completely cool to the touch before releasing.',
    ],
    proTips: [
      'When welding a long butt seam on thin bodywork, place a tack every 50 mm, planish each cooled tack lightly with hammer-and-dolly to stretch the shrunk weld metal back to original length, then bisect the gaps.',
    ],
    safetyNote:
      'Stored spring energy in heavily clamped strongbacks can release sharply when unclamped—ease clamps progressively from ends toward center.',
    typicalAccuracy: '±0.3 mm flatness on long weldments',
    relatedTab: 'welding',
    relatedTabLabel: 'Welding',
  },
  {
    id: 'mdf-threaded-rod-jig',
    title: 'MDF / Plywood + Threaded-Rod Wishbone & Subframe Jig Board',
    category: 'welding-fixtures',
    replacesMachine: 'CNC Modular Welding Fixture Table (Siegmund/CertiFlat)',
    commonTools: [
      '18–25 mm MDF or birch plywood sheet (bonded to a flat steel/timber torsion frame)',
      '1:1 printed CAD/FormMetal plot taped directly to the board',
      'Threaded rod, steel pipe standoffs, & fender washers',
    ],
    summary:
      'Build repeatable left- and right-hand A-arms, panhard brackets, and exhaust headers by bolting vertical steel standoffs straight through a 1:1 layout sheet mounted on a rigid MDF board.',
    steps: [
      'Export and print the 1:1 jig layout from FormMetal (or draft exact pickup coordinates directly onto the board using a steel framing square).',
      'Drill perpendicular bolt holes at every bush sleeve, rose-joint bung, and ball-joint center.',
      'Elevate the weldment 50–80 mm above the wood using steel tube standoffs and large washers on threaded rod so welding heat stays well clear of the MDF.',
      'Tack the entire assembly solidly in the jig, verify diagonal measurements, then unbolt and finish-weld in the open to preserve the jig for the mirror-image opposite side.',
    ],
    proTips: [
      'Build mirror-image left and right wishbones on the exact same jig by simply flipping the board over (through-drilled holes transfer symmetrically!) or elevating symmetrically.',
      'Slip a strip of aluminium foil or thin sheet steel onto the board below heavy weld joints to prevent spatter scorching.',
    ],
    safetyNote:
      'Keep a spray water bottle nearby and inspect MDF edges after tacking—smoldering MDF dust can ignite minutes after welding stops.',
    typicalAccuracy: '±0.4 mm pickup repeatability',
    relatedTab: 'fab-tools',
    relatedTabLabel: 'Jigs & Shrouds',
  },
  {
    id: 'foil-dam-back-purge',
    title: 'Aluminium-Foil Tape Dams + Dual-Flowmeter Stainless Back-Purge',
    category: 'welding-fixtures',
    replacesMachine: 'Commercial Inflatable Purge Bladders & Oxygen Monitor',
    commonTools: [
      'Heavy-duty aluminium foil tape (HVAC tape)',
      'Dual-output argon flowmeter (or Y-splitter with secondary flowmeter)',
      'Stainless wool diffuser stuffed onto purge hose tip',
      'Pin / scribe for small vent holes',
    ],
    summary:
      'Achieve clean, sugar-free, full-penetration internal TIG roots on stainless and titanium headers/exhausts without spending hundreds on silicone purge plug kits.',
    steps: [
      'Seal both ends of the tube assembly tightly with heavy aluminium foil tape (never let adhesive touch the hot weld zone itself).',
      'Push the secondary argon purge hose through the lower end dam with a loose ball of clean stainless wool rubber-banded to the hose tip (diffuses laminar flow instead of creating turbulent air pockets).',
      'Poke a single 3–4 mm exit vent hole at the highest point of the opposite foil dam (argon is denser than air and pushes oxygen upward out the vent).',
      'Flush at 8–10 L/min for 4–6 volume changes, then drop to a gentle 2–4 L/min maintenance flow during welding so internal pressure does not blow out the molten root.',
    ],
    proTips: [
      'For a quick single-joint purge on long pipes, crumple two balls of aluminium foil as internal baffles 150 mm either side of the weld to shrink purge volume and save argon.',
      'Remember to remove internal foil dams before final closure!',
    ],
    safetyNote:
      'Argon is an odorless asphyxiant that displaces oxygen in low spaces—weld in a ventilated area and never lean directly inside large purged tanks.',
    typicalAccuracy: 'Zero-sugaring aerospace-grade root',
    relatedTab: 'welding',
    relatedTabLabel: 'Welding',
  },
  {
    id: 'string-box-caster-sweep',
    title: 'String-Box Parallel Alignment + ±20° Digital Cube Caster Sweep',
    category: 'chassis-alignment',
    replacesMachine: '4-Wheel Optical / Laser Alignment Rack',
    commonTools: [
      '4× jack stands + high-visibility mason line (fishing line)',
      'Steel rule (0.5 mm graduations) & magnetic digital angle cube',
      '2× pairs of greased vinyl floor tiles / trash bags under front tires (DIY slip plates)',
    ],
    summary:
      'Measure and set camber, total toe, thrust angle, and exact KPI-cancelled caster in your home garage to race-team precision—often tighter than quick-lube shop racks.',
    steps: [
      'Place two greased plastic bags or vinyl tiles under each front tire so suspension bushings relax and steering sweeps freely without tire scrub.',
      'String two parallel lines down both flanks at hub height, making sure front and rear string-to-hub-center distances are equal left-to-right (accounting for track-width difference front vs rear!).',
      'Measure from the string to the front and rear rim lip edges on each wheel; enter into the String-Box Toe Calculator for exact toe in degrees and mm.',
      'For caster, steer the wheel outward by exactly 20° (checked on a floor protractor or string angle), record camber γ_out, steer inward by 20°, record camber γ_in, and plug into the Caster Calculator.',
    ],
    proTips: [
      'Always bounce the car and roll it 1 meter forward/back (or use greased slip plates) after lowering off jacks—tires binding laterally can skew camber by 1°+.',
      'Measure rim-to-string at the exact same horizontal diameter (3 o’clock and 9 o’clock) on a non-bent lip.',
    ],
    safetyNote:
      'Chock rear wheels and verify tie-rod locknuts and jam-nuts are paint-marked and torqued before test-driving.',
    typicalAccuracy: '±0.05° toe, ±0.1° camber/caster',
    calculatorId: 'caster-toe',
    relatedTab: 'suspension',
    relatedTabLabel: 'Suspension',
  },
  {
    id: 'diagonal-square-water-level',
    title: 'Dual-Diagonal Frame Squaring + Clear Water-Tube Manometer Level',
    category: 'chassis-alignment',
    replacesMachine: 'Optical Builder’s Transit / Rotary Laser Level & Surface Bed',
    commonTools: [
      'Class-I steel tape measure',
      '10 m of clear 8–10 mm vinyl tubing filled with food-colored water',
      'Shims (sheet steel offcuts / linoleum tiles)',
    ],
    summary:
      'Gravity makes a clear water-filled hose an uncalibrated, zero-drift precision level across an entire garage floor—combined with exact diagonal math to square chassis jigs dead-true.',
    steps: [
      'Fill the clear vinyl tube with water plus a few drops of food coloring and a tiny drop of dish soap (reduces meniscus stick); flush out every single air bubble.',
      'Hold one end against a fixed reference height at Corner #1 (e.g., Front-Left scale pad) and walk the other end to Corners #2, #3, and #4—where the meniscus sits is identically level to ±0.3 mm over 10 meters!',
      'Shim all four scale pads or chassis jack stands until every corner matches the water datum.',
      'For plan-view frame squaring, measure both diagonals D1 and D2 of the chassis rails and enter them in the Diagonal Squaring Calculator to get exact angular skew and pull distance.',
    ],
    proTips: [
      'Always compare both diagonals AND verify opposite rail lengths—equal diagonals only guarantee a rectangle if opposite sides are equal (an isosceles trapezoid also has equal diagonals!).',
    ],
    safetyNote:
      'Keep water tube ends raised above mid-height when walking between stands so water does not siphon out onto the shop floor.',
    typicalAccuracy: '±0.3 mm floor level, ±0.5 mm diagonal square',
    calculatorId: 'diagonal-square',
    relatedTab: 'cage',
    relatedTabLabel: 'Cage Assembly',
  },
  {
    id: 'plumb-bob-floor-datum',
    title: 'Plumb-Bob Drop + Masking-Tape Floor Datum Projection',
    category: 'chassis-alignment',
    replacesMachine: '3D Coordinate Measuring Arm (Faro Arm) / Chassis Table',
    commonTools: [
      'Pointed brass plumb bob on braided string',
      'Wide masking tape stuck to workshop floor',
      'Fine pen, chalk line, & long steel straightedge',
    ],
    summary:
      'Project 3D chassis suspension pickups, diff flange centerlines, and engine mounts straight down onto a flat floor datum so you can verify symmetry, wheelbase, and axle squareness in 2D.',
    steps: [
      'Level the car/chassis on 4 stands using the water-tube manometer so the chassis datum plane is horizontal.',
      'Stick patches of masking tape on the floor underneath every key pickup point (front/rear hub centers, subframe mounts, diff nose, gearbox tail).',
      'Drop the plumb bob from each symmetrical left/right chassis feature and mark the exact tip point on the floor tape.',
      'Snap a centerline chalk line bisecting the front and rear chassis midpoints, then measure left vs right perpendicular offsets and diagonal wheelbases directly on the floor.',
    ],
    proTips: [
      'Dampen plumb-bob swing in 2 seconds by resting a finger lightly under the bob tip or dipping the tip into a small cup of water on the tape.',
    ],
    safetyNote:
      'Verify jack stands are solidly locked and chassis is stable before working underneath to drop plumb lines.',
    typicalAccuracy: '±0.5–1.0 mm 3D chassis symmetry',
    relatedTab: 'cage',
    relatedTabLabel: 'Cage Assembly',
  },
];

// ============================================================================
// 1. KERF-BEND / STITCH-SLOT CALCULATOR (Exact Solid Mechanics)
// ============================================================================

export interface KerfBendInput {
  bendLengthMm: number;
  thicknessMm: number;
  yieldMPa: number;
  slotLengthMm: number;
  bridgeWidthMm: number;
  kerfWidthMm: number;
  leverArmMm: number;
}

export interface KerfBendResult {
  slotCount: number;
  pitchMm: number;
  actualEndBridgeMm: number;
  totalCutLengthMm: number;
  intactBridgeLengthMm: number;
  intactFraction: number;
  torqueReductionPct: number;
  fullPlasticMomentNm: number;
  slottedPlasticMomentNm: number;
  fullHandForceN: number;
  slottedHandForceN: number;
  slottedHandForceKgf: number;
  weldFillVolumeMm3: number;
  slotPositionsMm: Array<{ startMm: number; endMm: number }>;
  warnings: string[];
}

export function calculateKerfBendLayout(input: KerfBendInput): KerfBendResult {
  const L = Math.max(10, input.bendLengthMm);
  const T = Math.max(0.5, input.thicknessMm);
  const sy = Math.max(50, input.yieldMPa);
  const s = Math.max(2, input.slotLengthMm);
  const b = Math.max(1, input.bridgeWidthMm);
  const k = Math.max(0.2, input.kerfWidthMm);
  const lever = Math.max(10, input.leverArmMm);

  const pitchMm = s + b;
  const availInterior = Math.max(0, L - 2 * b);
  const slotCount = availInterior >= s ? Math.floor((availInterior + b) / pitchMm) : 0;

  const totalCutLengthMm = slotCount * s;
  const intactBridgeLengthMm = Math.max(0, L - totalCutLengthMm);
  const interiorBridges = Math.max(0, slotCount - 1);
  const actualEndBridgeMm =
    slotCount > 0 ? (L - totalCutLengthMm - interiorBridges * b) / 2 : L / 2;

  const intactFraction = L > 0 ? intactBridgeLengthMm / L : 1;
  const torqueReductionPct = (1 - intactFraction) * 100;

  // Exact rectangular section plastic hinge moment: M_p = (sigma_y * width * T^2) / 4
  // With width, T in mm and sigma_y in MPa (N/mm^2), result is N*mm -> /1000 = N*m
  const fullPlasticMomentNm = (sy * L * T * T) / 4000;
  const slottedPlasticMomentNm = (sy * intactBridgeLengthMm * T * T) / 4000;

  const fullHandForceN = (fullPlasticMomentNm * 1000) / lever;
  const slottedHandForceN = (slottedPlasticMomentNm * 1000) / lever;
  const slottedHandForceKgf = slottedHandForceN / 9.80665;
  const weldFillVolumeMm3 = totalCutLengthMm * k * T;

  const slotPositionsMm: Array<{ startMm: number; endMm: number }> = [];
  let cursor = actualEndBridgeMm;
  for (let i = 0; i < slotCount; i++) {
    slotPositionsMm.push({ startMm: cursor, endMm: cursor + s });
    cursor += pitchMm;
  }

  const warnings: string[] = [];
  if (slotCount === 0) {
    warnings.push(
      'Bend length is too short to fit a slot with the chosen slot length and end bridge width.'
    );
  }
  if (b < T) {
    warnings.push(
      `Bridge width (${b.toFixed(1)} mm) is narrower than plate thickness (${T.toFixed(1)} mm) — risk of tearing instead of hinging cleanly.`
    );
  }
  if (intactFraction < 0.12 && slotCount > 0) {
    warnings.push(
      'Less than 12% intact bridge remaining — parts may separate or lose alignment during folding.'
    );
  }
  if (slottedHandForceKgf > 45) {
    warnings.push(
      `Required fold pull (${slottedHandForceKgf.toFixed(1)} kgf at ${lever.toFixed(0)} mm lever) is high for bare-hand bending — clamp a longer lever bar or reduce bridge fraction.`
    );
  }

  return {
    slotCount,
    pitchMm,
    actualEndBridgeMm,
    totalCutLengthMm,
    intactBridgeLengthMm,
    intactFraction,
    torqueReductionPct,
    fullPlasticMomentNm,
    slottedPlasticMomentNm,
    fullHandForceN,
    slottedHandForceN,
    slottedHandForceKgf,
    weldFillVolumeMm3,
    slotPositionsMm,
    warnings,
  };
}

// ============================================================================
// 2. BUMP-FORMING / STEP-BENDING CALCULATOR (Exact Circular Chord Geometry)
// ============================================================================

export interface BumpFormingInput {
  insideRadiusMm: number;
  thicknessMm: number;
  kFactor: number;
  totalBendAngleDeg: number;
  hitCount: number;
}

export interface BumpFormingResult {
  neutralRadiusMm: number;
  outsideRadiusMm: number;
  anglePerHitDeg: number;
  flatArcLengthMm: number;
  flatMarkPitchMm: number;
  insideChordStepMm: number;
  outsideChordStepMm: number;
  outsideSagittaErrorMm: number;
  recommendedMaxVDieMm: number;
  minVDieForThicknessMm: number;
  hitMarksMm: Array<{ hitNumber: number; posFromStartMm: number; cumulativeAngleDeg: number }>;
  warnings: string[];
}

export function calculateBumpFormingLayout(input: BumpFormingInput): BumpFormingResult {
  const Ri = Math.max(5, input.insideRadiusMm);
  const T = Math.max(0.3, input.thicknessMm);
  const K = Math.min(0.5, Math.max(0.3, input.kFactor));
  const thetaDeg = Math.min(360, Math.max(5, input.totalBendAngleDeg));
  const N = Math.max(2, Math.min(180, Math.round(input.hitCount)));

  const Rn = Ri + K * T;
  const Ro = Ri + T;
  const thetaRad = (thetaDeg * Math.PI) / 180;
  const dThetaDeg = thetaDeg / N;
  const dThetaRad = thetaRad / N;

  const flatArcLengthMm = Rn * thetaRad;
  const flatMarkPitchMm = flatArcLengthMm / N;
  const insideChordStepMm = 2 * Ri * Math.sin(dThetaRad / 2);
  const outsideChordStepMm = 2 * Ro * Math.sin(dThetaRad / 2);
  const outsideSagittaErrorMm = Ro * (1 - Math.cos(dThetaRad / 2));

  // Geometric V-die constraint: V >= 6T (minimum forming) and ideally V >= 2 * flatMarkPitchMm
  // Wait: in bump forming, the pitch MUST be <= V/2? Actually: if pitch is LESS than V/2, the
  // adjacent crease sits inside the V-opening and slides slightly; standard press-brake practice
  // keeps V-die >= 2 * pitch (or 6T-8T min) so the sheet spans smoothly, OR tighter V = 2 * pitch.
  // Let's report exact minVDieForThicknessMm = 6 * T and recommendedMaxVDieMm = 2 * flatMarkPitchMm cleanly.
  const minVDieForThicknessMm = 6 * T;
  const recommendedMaxVDieMm = 2 * flatMarkPitchMm;

  const hitMarksMm: Array<{
    hitNumber: number;
    posFromStartMm: number;
    cumulativeAngleDeg: number;
  }> = [];
  for (let i = 1; i <= N; i++) {
    hitMarksMm.push({
      hitNumber: i,
      posFromStartMm: (i - 0.5) * flatMarkPitchMm,
      cumulativeAngleDeg: i * dThetaDeg,
    });
  }

  const warnings: string[] = [];
  if (outsideSagittaErrorMm > 0.5) {
    warnings.push(
      `Facet sagitta error is ${outsideSagittaErrorMm.toFixed(2)} mm — visible flat polygons will show. Increase hit count for a smoother radius.`
    );
  }
  if (dThetaDeg > 15) {
    warnings.push(
      `Angle per bump (${dThetaDeg.toFixed(1)}°) exceeds 15° — increase hits so the curve flows smoothly instead of kinking.`
    );
  }
  if (flatMarkPitchMm < 3 * T) {
    warnings.push(
      `Mark pitch (${flatMarkPitchMm.toFixed(1)} mm) is tighter than 3×T (${(3 * T).toFixed(1)} mm) — very tight hits may overlap on a wide V-die.`
    );
  }

  return {
    neutralRadiusMm: Rn,
    outsideRadiusMm: Ro,
    anglePerHitDeg: dThetaDeg,
    flatArcLengthMm,
    flatMarkPitchMm,
    insideChordStepMm,
    outsideChordStepMm,
    outsideSagittaErrorMm,
    recommendedMaxVDieMm,
    minVDieForThicknessMm,
    hitMarksMm,
    warnings,
  };
}

// ============================================================================
// 3. PAPER-WRAP CIRCUMFERENCE INDEXING CALCULATOR + 1:1 PRINTABLE STRIP PDF
// ============================================================================

export interface PaperWrapInput {
  outerDiameterMm: number;
  paperThicknessMm: number;
  divisions: number;
  stripWidthMm: number;
}

export interface PaperWrapResult {
  outerDiameterMm: number;
  paperThicknessMm: number;
  divisions: number;
  stripWidthMm: number;
  bareCircumferenceMm: number;
  effectiveCircumferenceMm: number;
  paperCorrectionMm: number;
  divisionPitchMm: number;
  angleStepDeg: number;
  caliperCheckChordMm: number;
  ticks: Array<{ index: number; angleDeg: number; positionMm: number }>;
}

export function calculatePaperWrapIndexing(input: PaperWrapInput): PaperWrapResult {
  const D = Math.max(5, input.outerDiameterMm);
  const tp = Math.max(0, Math.min(1.0, input.paperThicknessMm));
  const N = Math.max(2, Math.min(72, Math.round(input.divisions)));
  const stripWidthMm = Math.max(15, Math.min(80, input.stripWidthMm));

  const bareCircumferenceMm = Math.PI * D;
  const effectiveCircumferenceMm = Math.PI * (D + tp);
  const paperCorrectionMm = effectiveCircumferenceMm - bareCircumferenceMm;
  const divisionPitchMm = effectiveCircumferenceMm / N;
  const angleStepDeg = 360 / N;
  const caliperCheckChordMm = D * Math.sin(Math.PI / N);

  const ticks: Array<{ index: number; angleDeg: number; positionMm: number }> = [];
  for (let i = 0; i <= N; i++) {
    ticks.push({
      index: i,
      angleDeg: i * angleStepDeg,
      positionMm: i * divisionPitchMm,
    });
  }

  return {
    outerDiameterMm: D,
    paperThicknessMm: tp,
    divisions: N,
    stripWidthMm,
    bareCircumferenceMm,
    effectiveCircumferenceMm,
    paperCorrectionMm,
    divisionPitchMm,
    angleStepDeg,
    caliperCheckChordMm,
    ticks,
  };
}

export function exportPaperWrapIndexingPdf(result: PaperWrapResult, unit: UnitSystem): void {
  const overlapTabMm = 20;
  const totalStripLengthMm = result.effectiveCircumferenceMm + overlapTabMm;
  const stripH = result.stripWidthMm;
  const padY = 8;

  const fmtVal = (mm: number) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(3)} in` : `${mm.toFixed(2)} mm`;

  void import('./templatePdfExporters').then(({ generateTemplatePDF }) => {
    generateTemplatePDF({
      filename: `paper-wrap-index-OD${result.outerDiameterMm.toFixed(1)}mm-${result.divisions}div.pdf`,
      title: `1:1 PAPER-WRAP INDEXING STRIP — OD ${fmtVal(result.outerDiameterMm)} × ${result.divisions} DIVISIONS`,
    specLines: [
      `Target OD: ${fmtVal(result.outerDiameterMm)} | Paper Thickness: ${result.paperThicknessMm.toFixed(2)} mm | Wrap Length C = pi*(D+t): ${fmtVal(result.effectiveCircumferenceMm)}`,
      `Divisions: ${result.divisions} (${result.angleStepDeg.toFixed(2)} deg/step) | Pitch: ${fmtVal(result.divisionPitchMm)} | Caliper Chord Check: ${fmtVal(result.caliperCheckChordMm)}`,
      `Instructions: Cut cleanly along outer black rectangle. Wrap tightly around tube and align 0 deg edge onto the 360 deg join line over the shaded overlap tab.`,
    ],
    unit,
    mode: '1to1',
    contentWidthMm: totalStripLengthMm,
    contentHeightMm: stripH + padY * 2,
    overlapMm: 10,
    drawContent: (doc, originX, originY, scale) => {
      const s = scale;
      const sx = originX;
      const sy = originY + padY * s;
      const circW = result.effectiveCircumferenceMm * s;
      const tabW = overlapTabMm * s;
      const h = stripH * s;

      // Shaded overlap glue/tape tab beyond 360 deg
      doc.setFillColor(241, 245, 249);
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.25);
      doc.rect(sx + circW, sy, tabW, h, 'FD');

      // Diagonal hatch in overlap tab
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.15);
      for (let d = 3; d < overlapTabMm + stripH; d += 4) {
        const x1 = Math.max(0, d - stripH);
        const y1 = Math.min(stripH, d);
        const x2 = Math.min(overlapTabMm, d);
        const y2 = Math.max(0, d - overlapTabMm);
        doc.line(sx + circW + x1 * s, sy + y1 * s, sx + circW + x2 * s, sy + y2 * s);
      }

      // Main cut perimeter rectangle
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.4);
      doc.rect(sx, sy, circW + tabW, h, 'S');

      // 360° join seam line (blue dashed)
      doc.setDrawColor(37, 99, 235);
      doc.setLineWidth(0.45);
      doc.setLineDashPattern([2, 1.5], 0);
      doc.line(sx + circW, sy - 2 * s, sx + circW, sy + h + 2 * s);
      doc.setLineDashPattern([], 0);

      // Center longitudinal datum line
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.18);
      doc.line(sx, sy + h / 2, sx + circW, sy + h / 2);

      // Draw every division tick
      const labelEvery = result.divisions > 36 ? 3 : result.divisions > 24 ? 2 : 1;
      for (const tick of result.ticks) {
        const tx = sx + tick.positionMm * s;
        const isMajor = tick.index === 0 || tick.index === result.divisions || tick.index % labelEvery === 0;
        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(isMajor ? 0.35 : 0.2);

        // Top and bottom transfer notches so user can mark from either edge of the strip
        doc.line(tx, sy, tx, sy + (isMajor ? h * 0.34 : h * 0.22));
        doc.line(tx, sy + h, tx, sy + h - (isMajor ? h * 0.34 : h * 0.22));

        if (isMajor) {
          doc.setFont('courier', 'bold');
          doc.setFontSize(Math.max(5.5, Math.min(7.5, 7 * s)));
          doc.setTextColor(15, 23, 42);
          const angLabel =
            Number.isInteger(tick.angleDeg) ? `${tick.angleDeg}°` : `${tick.angleDeg.toFixed(1)}°`;
          doc.text(angLabel, tx, sy + h / 2 + 1.2 * s, {
            align: tick.index === 0 ? 'left' : tick.index === result.divisions ? 'right' : 'center',
          });
        }
      }

      // Overlap tab label
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(71, 85, 105);
      doc.text('OVERLAP', sx + circW + tabW / 2, sy + h / 2 - 1, { align: 'center' });
      doc.text('TAPE TAB', sx + circW + tabW / 2, sy + h / 2 + 3, { align: 'center' });
    },
  });
  });
}

// ============================================================================
// 4. FREEZER + OVEN THERMAL SHRINK-FIT CALCULATOR (ASM Handbook Linear CTE)
// ============================================================================

export type ShrinkFitAlloyId =
  | 'carbon-steel'
  | 'bearing-steel'
  | 'stainless-304'
  | 'cast-iron'
  | 'aluminium-6061'
  | 'bronze'
  | 'titanium-gr5';

export interface ShrinkFitAlloySpec {
  id: ShrinkFitAlloyId;
  name: string;
  ctePerK: number; // Linear CTE in 10^-6 K^-1 (mean 20–200 °C, ASM Handbook)
  maxSafeHeatC: number;
  heatLimitNote: string;
}

export const SHRINK_FIT_ALLOYS: Record<ShrinkFitAlloyId, ShrinkFitAlloySpec> = {
  'carbon-steel': {
    id: 'carbon-steel',
    name: 'Carbon / Alloy Steel (1018, 4140, EN24)',
    ctePerK: 11.7e-6,
    maxSafeHeatC: 180,
    heatLimitNote: 'Keep ≤ 180 °C on quenched & tempered steels to avoid temper softening.',
  },
  'bearing-steel': {
    id: 'bearing-steel',
    name: 'Bearing Steel (52100 / 100Cr6)',
    ctePerK: 11.5e-6,
    maxSafeHeatC: 120,
    heatLimitNote: 'SKF/Timken limit: never heat standard rolling bearings above 120 °C.',
  },
  'stainless-304': {
    id: 'stainless-304',
    name: 'Austenitic Stainless (304 / 316)',
    ctePerK: 17.3e-6,
    maxSafeHeatC: 300,
    heatLimitNote: 'Safe up to 300 °C; beware galling if assembly clearance is marginal.',
  },
  'cast-iron': {
    id: 'cast-iron',
    name: 'Cast Iron (Grey / Ductile)',
    ctePerK: 10.8e-6,
    maxSafeHeatC: 250,
    heatLimitNote: 'Heat evenly and slowly to avoid thermal shock cracking.',
  },
  'aluminium-6061': {
    id: 'aluminium-6061',
    name: 'Aluminium Alloy (6061-T6 / 7075-T6 / Cast)',
    ctePerK: 23.1e-6,
    maxSafeHeatC: 150,
    heatLimitNote: 'Do not exceed 150 °C on T6 precipitation-hardened alloys (over-aging starts ~160 °C).',
  },
  bronze: {
    id: 'bronze',
    name: 'Phosphor / Aluminium Bronze (Bushings)',
    ctePerK: 18.0e-6,
    maxSafeHeatC: 250,
    heatLimitNote: 'High CTE makes chilling bronze bushings/guides very effective.',
  },
  'titanium-gr5': {
    id: 'titanium-gr5',
    name: 'Titanium (Grade 5 Ti-6Al-4V)',
    ctePerK: 8.6e-6,
    maxSafeHeatC: 300,
    heatLimitNote: 'Low CTE — requires larger ΔT than steel or aluminium.',
  },
};

export interface ThermalShrinkFitInput {
  nominalDiameterMm: number;
  interferenceMm: number; // Positive diametral interference (shaft OD - bore ID)
  housingAlloyId: ShrinkFitAlloyId;
  shaftAlloyId: ShrinkFitAlloyId;
  ambientTempC: number;
  housingTempC: number;
  shaftTempC: number;
  targetSlipClearanceMm: number; // Default 0.025 mm (25 µm)
}

export interface ThermalShrinkFitResult {
  housingAlloy: ShrinkFitAlloySpec;
  shaftAlloy: ShrinkFitAlloySpec;
  housingExpansionMm: number;
  shaftContractionMm: number;
  totalThermalGainMm: number;
  netAssemblyClearanceMm: number;
  requiredHousingTempC: number;
  willDropIn: boolean;
  warnings: string[];
}

export function calculateThermalShrinkFit(input: ThermalShrinkFitInput): ThermalShrinkFitResult {
  const D = Math.max(5, input.nominalDiameterMm);
  const deltaInt = Math.max(0, input.interferenceMm);
  const T0 = input.ambientTempC;
  const Th = input.housingTempC;
  const Ts = input.shaftTempC;
  const targetSlip = Math.max(0.005, input.targetSlipClearanceMm);

  const housingAlloy = SHRINK_FIT_ALLOYS[input.housingAlloyId];
  const shaftAlloy = SHRINK_FIT_ALLOYS[input.shaftAlloyId];

  const housingExpansionMm = housingAlloy.ctePerK * D * (Th - T0);
  const shaftContractionMm = shaftAlloy.ctePerK * D * (T0 - Ts);
  const totalThermalGainMm = housingExpansionMm + shaftContractionMm;
  const netAssemblyClearanceMm = totalThermalGainMm - deltaInt;

  const requiredHousingTempC =
    T0 + (deltaInt + targetSlip - shaftContractionMm) / (housingAlloy.ctePerK * D);

  const willDropIn = netAssemblyClearanceMm >= 0.01;
  const warnings: string[] = [];

  if (Th > housingAlloy.maxSafeHeatC) {
    warnings.push(
      `Housing temperature (${Th.toFixed(0)} °C) exceeds safe limit (${housingAlloy.maxSafeHeatC} °C) for ${housingAlloy.name}. ${housingAlloy.heatLimitNote}`
    );
  }
  if (netAssemblyClearanceMm <= 0) {
    warnings.push(
      `Insufficient thermal clearance — still short by ${(Math.abs(netAssemblyClearanceMm) * 1000).toFixed(1)} µm! Raise housing to ${requiredHousingTempC.toFixed(0)} °C or use dry ice (-78.5 °C) on the inner part.`
    );
  } else if (netAssemblyClearanceMm < 0.02) {
    warnings.push(
      `Tight drop-in margin (${(netAssemblyClearanceMm * 1000).toFixed(1)} µm). Part risks seizing mid-bore if slightly cocked—aim for ≥ 25 µm.`
    );
  }

  return {
    housingAlloy,
    shaftAlloy,
    housingExpansionMm,
    shaftContractionMm,
    totalThermalGainMm,
    netAssemblyClearanceMm,
    requiredHousingTempC,
    willDropIn,
    warnings,
  };
}

// ============================================================================
// 5. ±θ STEERING SWEEP CASTER & STRING-BOX TOE CALCULATOR (Exact 3D Kinematics)
// ============================================================================

export interface CasterStringToeInput {
  sweepAngleDeg: number; // Standard ±20°
  camberTurnedOutDeg: number; // Camber with front of wheel turned OUTWARD (+θ, more positive)
  camberTurnedInDeg: number; // Camber with front of wheel turned INWARD (-θ, more negative)
  rimMeasurementSpanMm: number; // Rim lip outer diameter where string distances are measured
  tireOuterDiameterMm: number;
  stringToFrontRimMm: number; // Distance from string to front edge of rim lip
  stringToRearRimMm: number; // Distance from string to rear edge of rim lip
}

export interface CasterStringToeResult {
  exactSweepMultiplier: number; // 1 / (2 * sin(theta))
  camberSwingDeg: number; // camberOut - camberIn
  exactCasterDeg: number; // arcsin((sin(camberOut) - sin(camberIn)) / (2 * sin(theta)))
  linearApproxCasterDeg: number; // (camberOut - camberIn) / (2 * sin(theta))
  rimToeDeltaMm: number; // + = Toe-In, - = Toe-Out
  wheelToeAngleDeg: number;
  wheelToeArcMin: number;
  wheelToeAtTireOdMm: number;
  symmetricTotalToeDeg: number;
  symmetricTotalToeAtTireMm: number;
  toeDirection: 'Toe-In' | 'Toe-Out' | 'Zero Toe';
  warnings: string[];
}

export function calculateCasterAndStringToe(
  input: CasterStringToeInput
): CasterStringToeResult {
  const thetaDeg = Math.min(40, Math.max(5, input.sweepAngleDeg));
  const thetaRad = (thetaDeg * Math.PI) / 180;
  const sinTheta = Math.sin(thetaRad);
  const exactSweepMultiplier = 1 / (2 * sinTheta);

  const gOutRad = (input.camberTurnedOutDeg * Math.PI) / 180;
  const gInRad = (input.camberTurnedInDeg * Math.PI) / 180;
  const camberSwingDeg = input.camberTurnedOutDeg - input.camberTurnedInDeg;

  const sinCasterRaw = (Math.sin(gOutRad) - Math.sin(gInRad)) / (2 * sinTheta);
  const sinCasterClamped = Math.max(-1, Math.min(1, sinCasterRaw));
  const exactCasterDeg = (Math.asin(sinCasterClamped) * 180) / Math.PI;
  const linearApproxCasterDeg = camberSwingDeg * exactSweepMultiplier;

  const rimSpan = Math.max(100, input.rimMeasurementSpanMm);
  const tireOd = Math.max(rimSpan, input.tireOuterDiameterMm);

  // Positive delta = front of rim is further inward from parallel string than rear = TOE-IN
  const rimToeDeltaMm = input.stringToFrontRimMm - input.stringToRearRimMm;
  const ratio = Math.max(-0.999, Math.min(0.999, rimToeDeltaMm / rimSpan));
  const wheelToeRad = Math.asin(ratio);
  const wheelToeAngleDeg = (wheelToeRad * 180) / Math.PI;
  const wheelToeArcMin = wheelToeAngleDeg * 60;
  const wheelToeAtTireOdMm = tireOd * Math.sin(wheelToeRad);

  const symmetricTotalToeDeg = wheelToeAngleDeg * 2;
  const symmetricTotalToeAtTireMm = wheelToeAtTireOdMm * 2;

  const toeDirection: 'Toe-In' | 'Toe-Out' | 'Zero Toe' =
    Math.abs(rimToeDeltaMm) < 0.05 ? 'Zero Toe' : rimToeDeltaMm > 0 ? 'Toe-In' : 'Toe-Out';

  const warnings: string[] = [];
  if (Math.abs(sinCasterRaw) > 1) {
    warnings.push(
      'Camber swing exceeds physically possible geometry for this sweep angle — re-check sign convention (+camber = top outward, -camber = top inward).'
    );
  }
  if (exactCasterDeg < 0) {
    warnings.push(
      'Calculated caster is negative — verify that Camber Outward (front of tire steered away from car) and Camber Inward (steered toward engine bay) were not swapped.'
    );
  }

  return {
    exactSweepMultiplier,
    camberSwingDeg,
    exactCasterDeg,
    linearApproxCasterDeg,
    rimToeDeltaMm,
    wheelToeAngleDeg,
    wheelToeArcMin,
    wheelToeAtTireOdMm,
    symmetricTotalToeDeg,
    symmetricTotalToeAtTireMm,
    toeDirection,
    warnings,
  };
}

// ============================================================================
// 6. 3-4-5 / DUAL-DIAGONAL FRAME SQUARING CALCULATOR (Exact Law of Cosines)
// ============================================================================

export interface DiagonalSquaringInput {
  lengthMm: number;
  widthMm: number;
  measuredDiag1Mm: number;
  measuredDiag2Mm: number;
}

export interface DiagonalSquaringResult {
  targetSquareDiagonalMm: number;
  diagonalDeltaMm: number;
  cornerAngle1Deg: number;
  angularSkewDeg: number;
  lateralRackOffsetMm: number; // Exact parallelogram shear e = |D1^2 - D2^2| / (4 * W)
  parallelogramResidualMm: number; // sqrt((D1^2 + D2^2)/2) - sqrt(L^2 + W^2)
  isSquareWithin1Mm: boolean;
  warnings: string[];
}

export function calculateDiagonalSquaring(
  input: DiagonalSquaringInput
): DiagonalSquaringResult {
  const L = Math.max(10, input.lengthMm);
  const W = Math.max(10, input.widthMm);
  const D1 = Math.max(10, input.measuredDiag1Mm);
  const D2 = Math.max(10, input.measuredDiag2Mm);

  const targetSquareDiagonalMm = Math.hypot(L, W);
  const diagonalDeltaMm = Math.abs(D1 - D2);

  // Law of cosines for corner opposite D1: D1^2 = L^2 + W^2 - 2*L*W*cos(phi1)
  const cosPhi1 = Math.max(-1, Math.min(1, (L * L + W * W - D1 * D1) / (2 * L * W)));
  const cornerAngle1Deg = (Math.acos(cosPhi1) * 180) / Math.PI;
  const angularSkewDeg = Math.abs(cornerAngle1Deg - 90);

  // Exact parallelogram racking identity: D1^2 - D2^2 = 4 * W * e
  const lateralRackOffsetMm = Math.abs(D1 * D1 - D2 * D2) / (4 * W);

  // Parallelogram law check: D1^2 + D2^2 must equal 2*(L^2 + W^2) if opposite rails are equal
  const rmsDiagonalMm = Math.sqrt((D1 * D1 + D2 * D2) / 2);
  const parallelogramResidualMm = rmsDiagonalMm - targetSquareDiagonalMm;
  const isSquareWithin1Mm =
    diagonalDeltaMm <= 1.0 && Math.abs(parallelogramResidualMm) <= 1.5;

  const warnings: string[] = [];
  if (Math.abs(parallelogramResidualMm) > 2.0) {
    warnings.push(
      `Parallelogram consistency error (${parallelogramResidualMm > 0 ? '+' : ''}${parallelogramResidualMm.toFixed(1)} mm) — opposite rails are not equal length or L/W differs from actual frame. Re-measure rail lengths before pulling diagonals.`
    );
  }
  if (diagonalDeltaMm > 1.0) {
    warnings.push(
      `Frame is out of square by ${diagonalDeltaMm.toFixed(1)} mm across diagonals (≈ ${angularSkewDeg.toFixed(2)}° skew). Pull the longer diagonal inward by ${(diagonalDeltaMm / 2).toFixed(1)} mm (lateral rack ≈ ${lateralRackOffsetMm.toFixed(1)} mm).`
    );
  }

  return {
    targetSquareDiagonalMm,
    diagonalDeltaMm,
    cornerAngle1Deg,
    angularSkewDeg,
    lateralRackOffsetMm,
    parallelogramResidualMm,
    isSquareWithin1Mm,
    warnings,
  };
}

// ============================================================================
// LIVE EQUATIONS VERIFIER CATALOG BUILDER
// ============================================================================

export function buildCleverTechniqueEquations(params: {
  activeCalc: CleverCalculatorId;
  kerfInput: KerfBendInput;
  kerfResult: KerfBendResult;
  bumpInput: BumpFormingInput;
  bumpResult: BumpFormingResult;
  wrapInput: PaperWrapInput;
  wrapResult: PaperWrapResult;
  shrinkInput: ThermalShrinkFitInput;
  shrinkResult: ThermalShrinkFitResult;
  casterInput: CasterStringToeInput;
  casterResult: CasterStringToeResult;
  diagInput: DiagonalSquaringInput;
  diagResult: DiagonalSquaringResult;
}): VerifiedEquationItem[] {
  const { activeCalc } = params;

  if (activeCalc === 'kerf-bend') {
    const { kerfInput: ki, kerfResult: kr } = params;
    return [
      {
        id: 'clever-kerf-mp',
        name: 'Slotted Plate Plastic Hinge Moment',
        classification: 'analytical',
        formula: 'M_p = (σ_y · L_intact · T²) / 4',
        substitution: `(${ki.yieldMPa} MPa · ${kr.intactBridgeLengthMm.toFixed(1)} mm · ${ki.thicknessMm}² mm²) / 4000`,
        resultDisplay: `${kr.slottedPlasticMomentNm.toFixed(1)} N·m (vs ${kr.fullPlasticMomentNm.toFixed(1)} N·m solid)`,
        standard: 'Solid Mechanics — Rectangular Section Plastic Hinge Bending',
      },
      {
        id: 'clever-kerf-reduction',
        name: 'Bending Torque Reduction',
        classification: 'analytical',
        formula: 'Reduction = (1 − L_intact / L_total) × 100%',
        substitution: `(1 − ${kr.intactBridgeLengthMm.toFixed(1)} / ${ki.bendLengthMm.toFixed(1)}) × 100%`,
        resultDisplay: `${kr.torqueReductionPct.toFixed(1)}% easier (${kr.slottedHandForceKgf.toFixed(1)} kgf pull)`,
        standard: 'Exact Net-Section Width Ratio Across Bend Axis',
      },
    ];
  }

  if (activeCalc === 'bump-form') {
    const { bumpInput: bi, bumpResult: br } = params;
    return [
      {
        id: 'clever-bump-pitch',
        name: 'Flat-Blank Neutral Mark Pitch',
        classification: 'analytical',
        formula: 'p_flat = (R_i + K·T) · (θ_rad / N)',
        substitution: `(${bi.insideRadiusMm} + ${bi.kFactor}·${bi.thicknessMm}) · (${bi.totalBendAngleDeg}°·π/180) / ${bi.hitCount}`,
        resultDisplay: `${br.flatMarkPitchMm.toFixed(2)} mm / hit (${br.anglePerHitDeg.toFixed(2)}°/hit)`,
        standard: 'DIN 6935 Neutral-Axis Arc Subdivision',
      },
      {
        id: 'clever-bump-sagitta',
        name: 'Outside Facet Sagitta Deviation',
        classification: 'analytical',
        formula: 'h_o = (R_i + T) · (1 − cos(Δθ / 2))',
        substitution: `${br.outsideRadiusMm.toFixed(1)} · (1 − cos(${(br.anglePerHitDeg / 2).toFixed(2)}°))`,
        resultDisplay: `${br.outsideSagittaErrorMm.toFixed(3)} mm max flatness error`,
        standard: 'Exact Circular-Arc Chord Geometry',
      },
    ];
  }

  if (activeCalc === 'paper-wrap') {
    const { wrapInput: wi, wrapResult: wr } = params;
    return [
      {
        id: 'clever-wrap-circ',
        name: 'Paper-Thickness-Compensated Wrap Length',
        classification: 'analytical',
        formula: 'C_wrap = π · (D + t_paper)',
        substitution: `π · (${wi.outerDiameterMm.toFixed(2)} + ${wi.paperThicknessMm.toFixed(2)})`,
        resultDisplay: `${wr.effectiveCircumferenceMm.toFixed(2)} mm (+${wr.paperCorrectionMm.toFixed(2)} mm paper corr.)`,
        standard: 'Neutral-Surface Cylindrical Wrap Geometry',
      },
      {
        id: 'clever-wrap-chord',
        name: 'Adjacent-Division Caliper Verification Chord',
        classification: 'analytical',
        formula: 'c = D · sin(π / N)',
        substitution: `${wi.outerDiameterMm.toFixed(2)} · sin(180° / ${wi.divisions})`,
        resultDisplay: `${wr.caliperCheckChordMm.toFixed(2)} mm across adjacent punch marks`,
        standard: 'Exact Regular-Polygon Inscribed Chord Formula',
      },
    ];
  }

  if (activeCalc === 'thermal-fit') {
    const { shrinkInput: si, shrinkResult: sr } = params;
    return [
      {
        id: 'clever-thermal-gain',
        name: 'Differential Thermal Diametral Gain',
        classification: 'analytical',
        formula: 'ΔD_total = α_h·D·(T_h − T_0) + α_s·D·(T_0 − T_s)',
        substitution: `(${(sr.housingAlloy.ctePerK * 1e6).toFixed(1)}e-6·${si.nominalDiameterMm}·${(si.housingTempC - si.ambientTempC).toFixed(0)}) + (${(sr.shaftAlloy.ctePerK * 1e6).toFixed(1)}e-6·${si.nominalDiameterMm}·${(si.ambientTempC - si.shaftTempC).toFixed(0)})`,
        resultDisplay: `${(sr.totalThermalGainMm * 1000).toFixed(1)} µm total (${(sr.netAssemblyClearanceMm * 1000).toFixed(1)} µm net slip)`,
        standard: 'Linear Thermal Expansion — ASM Handbook Vol. 2 Mean CTEs',
      },
      {
        id: 'clever-thermal-treq',
        name: 'Required Housing Temperature for Target Slip',
        classification: 'analytical',
        formula: 'T_h,req = T_0 + (δ_int + c_target − ΔD_s) / (α_h · D)',
        substitution: `${si.ambientTempC} + (${(si.interferenceMm * 1000).toFixed(0)} + ${(si.targetSlipClearanceMm * 1000).toFixed(0)} − ${(sr.shaftContractionMm * 1000).toFixed(1)}) µm / (${(sr.housingAlloy.ctePerK * si.nominalDiameterMm * 1000).toFixed(3)} µm/K)`,
        resultDisplay: `${sr.requiredHousingTempC.toFixed(1)} °C`,
        standard: 'Exact Inverse Thermal Expansion + SKF/ASM Temper Limits',
      },
    ];
  }

  if (activeCalc === 'caster-toe') {
    const { casterInput: ci, casterResult: cr } = params;
    return [
      {
        id: 'clever-caster-exact',
        name: 'Exact KPI-Cancelling ±θ Sweep Caster',
        classification: 'analytical',
        formula: 'τ = arcsin( (sin γ_out − sin γ_in) / (2 · sin θ) )',
        substitution: `arcsin( (sin(${ci.camberTurnedOutDeg}°) − sin(${ci.camberTurnedInDeg}°)) / (2 · sin(${ci.sweepAngleDeg}°)) )`,
        resultDisplay: `${cr.exactCasterDeg.toFixed(2)}° (multiplier 1/(2·sin ${ci.sweepAngleDeg}°) = ${cr.exactSweepMultiplier.toFixed(4)}×)`,
        standard: '3D Rodrigues Steering-Axis Kinematics (Milliken & Milliken)',
      },
      {
        id: 'clever-string-toe',
        name: 'String-Box Exact Wheel Toe Angle',
        classification: 'analytical',
        formula: 'α = arcsin( (d_front − d_rear) / D_rim )',
        substitution: `arcsin( (${ci.stringToFrontRimMm.toFixed(1)} − ${ci.stringToRearRimMm.toFixed(1)}) / ${ci.rimMeasurementSpanMm.toFixed(1)} )`,
        resultDisplay: `${cr.wheelToeAngleDeg.toFixed(3)}° (${cr.wheelToeAtTireOdMm.toFixed(2)} mm at tire OD · ${cr.toeDirection})`,
        standard: 'Exact Trigonometry — Parallel Datum String Reference',
      },
    ];
  }

  const { diagInput: di, diagResult: dr } = params;
  return [
    {
      id: 'clever-diag-target',
      name: 'Exact Square Frame Diagonal',
      classification: 'analytical',
      formula: 'D_square = √(L² + W²)',
      substitution: `√(${di.lengthMm.toFixed(1)}² + ${di.widthMm.toFixed(1)}²)`,
      resultDisplay: `${dr.targetSquareDiagonalMm.toFixed(2)} mm`,
      standard: 'Euclidean Right-Triangle Geometry (Pythagorean Theorem)',
    },
    {
      id: 'clever-diag-rack',
      name: 'Exact Corner Angle & Parallelogram Rack Offset',
      classification: 'analytical',
      formula: 'φ = arccos((L²+W²−D₁²)/(2LW)),   e_rack = |D₁² − D₂²| / (4W)',
      substitution: `e_rack = |${di.measuredDiag1Mm.toFixed(1)}² − ${di.measuredDiag2Mm.toFixed(1)}²| / (4 · ${di.widthMm.toFixed(1)})`,
      resultDisplay: `Corner ${dr.cornerAngle1Deg.toFixed(2)}° (skew ${dr.angularSkewDeg.toFixed(2)}°) · Rack ${dr.lateralRackOffsetMm.toFixed(2)} mm`,
      standard: 'Law of Cosines & Parallelogram Diagonal Identity',
    },
  ];
}
